import React from "react";
import { act, cleanup, fireEvent, render, waitFor } from "@testing-library/react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Alert } from "react-native";
import { ActiveBakeSection } from "../ActiveBakeSection";
import { BAKE_HISTORY_KEY, BAKE_KEY, type ActiveBake } from "@/lib/recipeTypes";
import { getOwnerStorageKey } from "@/lib/storageUtils";
import * as recipeStorage from "@/lib/recipeStorage";
import { bakeReviewRoute } from "@/lib/bakeReview";

const mockPush = jest.fn();
jest.mock("expo-router", () => {
  const React = require("react");
  return {
    useRouter: () => ({ push: mockPush }),
    useFocusEffect: (callback: () => void) => React.useEffect(callback, [callback]),
  };
});
jest.mock("@/hooks/useColors", () => ({ useColors: () => ({
  background: "#fff", foreground: "#000", card: "#fff", border: "#ccc",
  primary: "#333", primaryForeground: "#fff", muted: "#eee",
  mutedForeground: "#666", accent: "#888", accentForeground: "#fff",
}) }));
jest.mock("react-native-safe-area-context", () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
jest.mock("@/contexts/SyncContext", () => ({
  useSyncStatus: () => ({ reportSyncStart: jest.fn(), reportSyncSuccess: jest.fn(), reportSyncFailure: jest.fn() }),
}));
jest.mock("@/hooks/useActiveBakeTimer", () => ({ useActiveBakeTimer: () => ({}) }));
jest.mock("@/lib/useTransientShareIntent", () => ({
  useTransientShareIntent: () => ({ payload: null, dismiss: jest.fn() }),
}));
jest.mock("@/contexts/ShareCandidateContext", () => {
  const subscribeCandidatesChanged = () => () => {};
  return { useShareCandidate: () => ({ subscribeCandidatesChanged }) };
});
jest.mock("expo-haptics", () => ({
  notificationAsync: jest.fn(), impactAsync: jest.fn(), selectionAsync: jest.fn(),
  NotificationFeedbackType: { Success: 0 }, ImpactFeedbackStyle: { Light: 0, Medium: 1 },
}));
jest.mock("@/components/TourStep", () => ({
  TourStep: ({ children }: any) => children, CopilotView: ({ children }: any) => children,
}));
jest.mock("@/components/AffiliateCarousel", () => () => null);
jest.mock("@/components/recipe/SegmentBar", () => ({ SegmentBar: () => null }));
jest.mock("@/components/recipe/BulkEstimatorSettingsModal", () => ({ BulkEstimatorSettingsModal: () => null }));
jest.mock("@/components/recipe/PhaseHighlight", () => ({ PhaseHighlight: ({ children }: any) => children }));
jest.mock("@/components/recipe/RecipeBuilderListView", () => ({ RecipeBuilderListView: () => null }));
jest.mock("@/components/recipe/RecipeBuilderEditView", () => ({ RecipeBuilderEditView: () => null }));
jest.mock("@/components/recipe/RecipePickerModal", () => ({ RecipePickerModal: () => null }));
jest.mock("@/components/recipe/RecipeRunnerSetupView", () => ({ RecipeRunnerSetupView: () => null }));
jest.mock("@/components/recipe/ReadingModal", () => ({ ReadingModal: () => null }));
jest.mock("@/components/recipe/PhasePickerModal", () => ({ PhasePickerModal: () => null }));
jest.mock("@/components/recipe/BakerReviewModal", () => ({ BakerReviewModal: () => null }));
jest.mock("@/components/recipe/CandidateReviewController", () => ({
  CandidateReviewController: () => null,
}));
jest.mock("@/components/recipe/PasteCandidateModal", () => ({ PasteCandidateModal: () => null }));
jest.mock("@/components/recipe/TransientShareBanner", () => ({ TransientShareBanner: () => null }));
jest.mock("@/components/SegmentedNotepad", () => () => null);
jest.mock("@/components/AuthModal", () => () => null);
jest.mock("@/components/NudgeBanner", () => () => null);

const activeKey = getOwnerStorageKey(BAKE_KEY, "anonymous");
const historyKey = getOwnerStorageKey(BAKE_HISTORY_KEY, "anonymous");
const makeBake = (id: string): ActiveBake => ({
  id, userId: "anonymous", recipeId: "recipe", recipeName: id,
  startedAt: 100, status: "active", yieldValue: "1",
  phases: [{ key: "baking", name: "Baking", startedAt: 100, completedAt: null,
    ingredients: [], instructions: [], readings: [] }],
});

beforeEach(async () => {
  await AsyncStorage.clear();
  mockPush.mockClear();
});

afterEach(async () => {
  cleanup();
  await new Promise(resolve => setTimeout(resolve, 0));
  jest.restoreAllMocks();
});

async function renderCompletedBench(completedId: "A" | "B") {
  const completed = makeBake(completedId);
  const other = makeBake(completedId === "A" ? "B" : "A");
  const initial = completedId === "A" ? [completed, other] : [other, completed];
  await AsyncStorage.setItem(activeKey, JSON.stringify(initial));
  jest.spyOn(recipeStorage, "loadAll").mockImplementation(async () => ({
    recipes: [],
    bakes: JSON.parse((await AsyncStorage.getItem(activeKey)) ?? "[]"),
    bake: null,
  } as any));

  const view = await render(<ActiveBakeSection />);
  fireEvent.press((await waitFor(() => view.getAllByText(completedId)))[0]);
  fireEvent.press(await waitFor(() => view.getByText("Complete Phase")));

  await waitFor(async () => {
    expect(JSON.parse((await AsyncStorage.getItem(activeKey))!)).toEqual([other]);
    const history = JSON.parse((await AsyncStorage.getItem(historyKey))!);
    expect(history).toHaveLength(1);
    expect(history[0].id).toBe(completedId);
    expect(history[0].reviewStatus).toBe("awaiting_review");
    expect(view.getByText("Review & Log")).toBeTruthy();
  });
  return { view, completed, other };
}

test("completed A keeps its slot, remains selectable, and blocks a third bake", async () => {
  const { view, other } = await renderCompletedBench("A");
  expect(view.getAllByText("A").length).toBeGreaterThan(0);
  expect(view.getAllByText("B").length).toBeGreaterThan(0);
  expect(view.getByText("Review & Log")).toBeTruthy();
  fireEvent.press(view.getByText("Review & Log"));
  expect(mockPush).toHaveBeenCalledWith(bakeReviewRoute("A"));

  // Completed History data is read-only from the Runner.
  expect(view.queryByLabelText("Open bake notes")).toBeNull();
  expect(JSON.parse((await AsyncStorage.getItem(activeKey))!)).toEqual([other]);

  fireEvent.press(view.getAllByText("B")[0]);
  await waitFor(() => expect(view.getByText("Complete Phase")).toBeTruthy());
  expect(view.queryByText("Review & Log")).toBeNull();
  fireEvent.press(view.getAllByText("A")[0]);
  await waitFor(() => expect(view.getByText("Review & Log")).toBeTruthy());

  const alert = jest.spyOn(Alert, "alert").mockImplementation(() => {});
  const write = jest.spyOn(AsyncStorage, "setItem");
  write.mockClear();
  fireEvent.press(view.getAllByText("New Bake").at(-1)!);
  expect(alert).toHaveBeenCalledWith("Runner full", expect.stringContaining("Review & Log"));
  expect(write).not.toHaveBeenCalledWith(activeKey, expect.anything());
  expect(JSON.parse((await AsyncStorage.getItem(activeKey))!)).toEqual([other]);
  expect(JSON.parse((await AsyncStorage.getItem(historyKey))!)).toHaveLength(1);

  await act(async () => { fireEvent.press(view.getAllByText("B")[0]); });
  await waitFor(() => expect(view.getByText("Complete Phase")).toBeTruthy());
  fireEvent.press(view.getAllByText("New Bake").at(-1)!);
  const reset = alert.mock.calls.at(-1)![2]!.find(action => action.text === "Reset");
  await reset?.onPress?.();
  await waitFor(async () => expect(JSON.parse((await AsyncStorage.getItem(activeKey))!)).toEqual([]));
  expect(view.getByText("Review & Log")).toBeTruthy();
  expect(JSON.parse((await AsyncStorage.getItem(historyKey))!)).toHaveLength(1);
});

test("both completed bakes retain distinct slots and review IDs", async () => {
  const { view } = await renderCompletedBench("A");
  fireEvent.press(view.getAllByText("B")[0]);
  await waitFor(() => expect(view.getByText("Complete Phase")).toBeTruthy());
  fireEvent.press(view.getByText("Complete Phase"));
  await waitFor(async () => {
    const history = JSON.parse((await AsyncStorage.getItem(historyKey))!);
    expect(history.map((item: any) => item.id).sort()).toEqual(["A", "B"]);
    expect(JSON.parse((await AsyncStorage.getItem(activeKey))!)).toEqual([]);
    expect(view.getByText("Review & Log")).toBeTruthy();
  });
  fireEvent.press(view.getByText("Review & Log"));
  expect(mockPush).toHaveBeenLastCalledWith(bakeReviewRoute("B"));
  fireEvent.press(view.getAllByText("A")[0]);
  await waitFor(() => expect(view.getByText("Review & Log")).toBeTruthy());
  fireEvent.press(view.getByText("Review & Log"));
  expect(mockPush).toHaveBeenLastCalledWith(bakeReviewRoute("A"));
  expect(JSON.parse((await AsyncStorage.getItem(historyKey))!)).toHaveLength(2);
});
