import React from "react";
import { fireEvent, render, waitFor } from "@testing-library/react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Alert } from "react-native";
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
jest.mock("@/components/recipe/RecipeRunnerActiveView", () => ({
  RecipeRunnerActiveView: ({ bake, allDone, onCompletePhase, onAbandonBake }: any) => {
    const React = require("react");
    const { Pressable, Text, View } = require("react-native");
    const { bakeReviewRoute } = require("@/lib/bakeReview");
    return React.createElement(View, null,
      React.createElement(Text, { testID: "displayed-bake" }, bake.id),
      React.createElement(Pressable, { testID: "header-new-bake", onPress: onAbandonBake },
        React.createElement(Text, null, "Header New Bake")),
      allDone
        ? React.createElement(View, null,
            React.createElement(Text, null, "Bake complete"),
            React.createElement(Pressable, {
              onPress: () => mockPush(bakeReviewRoute(bake.id)),
            }, React.createElement(Text, null, "Review & Log")))
        : React.createElement(Pressable, {
            onPress: () => onCompletePhase(bake.phases[0].key),
          }, React.createElement(Text, null, "Complete phase")));
  },
}));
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

test("completing B presents it while A stays active", async () => {
  const completed = makeBake("B");
  const other = makeBake("A");
  const initial = [other, completed];
  await AsyncStorage.setItem(activeKey, JSON.stringify(initial));
  jest.spyOn(recipeStorage, "loadAll").mockResolvedValue({
    recipes: [], bakes: initial, bake: null,
  } as any);

  const view = await render(<RecipeScreen />);
  fireEvent.press(await waitFor(() => view.getByText("Recipe Runner")));
  fireEvent.press((await waitFor(() => view.getAllByText("B")))[0]);
  await waitFor(() => expect(view.getByTestId("displayed-bake").props.children).toBe("B"));
  fireEvent.press(view.getByText("Complete phase"));

  await waitFor(() => expect(view.getByText("Bake complete")).toBeTruthy());
  expect(view.getByTestId("displayed-bake").props.children).toBe("B");
  expect(JSON.parse((await AsyncStorage.getItem(activeKey))!)).toEqual([other]);
  const history = JSON.parse((await AsyncStorage.getItem(historyKey))!);
  expect(history).toHaveLength(1);
  expect(history[0].id).toBe("B");
  expect(history[0].reviewStatus).toBe("awaiting_review");

  fireEvent.press(view.getByText("Review & Log"));
  expect(mockPush).toHaveBeenCalledWith(bakeReviewRoute("B"));

  const activeWrites = jest.spyOn(AsyncStorage, "setItem");
  activeWrites.mockClear();
  const alert = jest.spyOn(Alert, "alert").mockImplementation((_title, _message, buttons) => {
    buttons?.find(button => button.text === "New Bake")?.onPress?.();
  });
  fireEvent.press(view.getByTestId("header-new-bake"));
  expect(alert).toHaveBeenCalledWith("New Bake?", "Dismiss this completion view? The bake remains in History.", expect.any(Array));
  await waitFor(() => expect(view.queryByText("Bake complete")).toBeNull());
  expect(view.getByTestId("displayed-bake").props.children).toBe("A");
  expect(JSON.parse((await AsyncStorage.getItem(activeKey))!)).toEqual([other]);
  expect(activeWrites.mock.calls.filter(([key]) => key === activeKey)).toHaveLength(0);
  expect(JSON.parse((await AsyncStorage.getItem(historyKey))!)).toHaveLength(1);

});
