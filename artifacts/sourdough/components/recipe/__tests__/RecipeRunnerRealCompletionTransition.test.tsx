import React from "react";
import { act, fireEvent, render, waitFor } from "@testing-library/react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import RecipeScreen from "../../../app/(tabs)/recipe";
import { BAKE_HISTORY_KEY, BAKE_KEY, type ActiveBake } from "@/lib/recipeTypes";
import { getOwnerStorageKey } from "@/lib/storageUtils";
import * as recipeStorage from "@/lib/recipeStorage";
import { bakeReviewRoute } from "@/lib/bakeReview";

const mockPush = jest.fn();
jest.mock("expo-router", () => ({ useRouter: () => ({ push: mockPush }) }));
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

test("real Runner view retains A completion card while B remains active", async () => {
  const completed = makeBake("A");
  const other = makeBake("B");
  const initial = [completed, other];
  await AsyncStorage.setItem(activeKey, JSON.stringify(initial));
  jest.spyOn(recipeStorage, "loadAll").mockResolvedValue({ recipes: [], bakes: initial, bake: null } as any);

  const view = await render(<RecipeScreen />);
  fireEvent.press(await waitFor(() => view.getByText("Recipe Runner")));
  fireEvent.press((await waitFor(() => view.getAllByText("A")))[0]);
  const handoff = jest.spyOn(recipeStorage, "completeBakePhaseHandoff");
  fireEvent.press(await waitFor(() => view.getByText("Complete Phase")));

  await waitFor(async () => {
    const active = JSON.parse((await AsyncStorage.getItem(activeKey))!);
    const history = JSON.parse((await AsyncStorage.getItem(historyKey))!);
    expect(active).toEqual([other]);
    expect(history).toHaveLength(1);
    expect(history[0].id).toBe("A");
    expect(history[0].reviewStatus).toBe("awaiting_review");
  });
  expect(handoff).toHaveBeenCalledWith(expect.objectContaining({ id: "A" }), "baking", expect.any(Object));
  const result = await handoff.mock.results[0].value;
  expect(result.handedOff).toBe(true);
  expect(result.bake.id).toBe("A");
  expect(result.bake.phases[0].completedAt).toEqual(expect.any(Number));
  expect(view.getAllByText("New Bake").length).toBeGreaterThan(0);
  expect(view.getByText("Review & Log")).toBeTruthy();
  await act(async () => { await new Promise(resolve => setTimeout(resolve, 950)); });
  expect(view.getByText("Review & Log")).toBeTruthy();
  fireEvent.press(view.getByText("Review & Log"));
  expect(mockPush).toHaveBeenCalledWith(bakeReviewRoute("A"));

  fireEvent.press(view.getByText("B"));
  await waitFor(() => expect(view.queryByText("Review & Log")).toBeNull());
  expect(view.getByText("Complete Phase")).toBeTruthy();
});
