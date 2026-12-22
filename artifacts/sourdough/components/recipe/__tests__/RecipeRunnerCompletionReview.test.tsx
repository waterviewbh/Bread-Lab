import React from "react";
import { fireEvent, render, waitFor } from "@testing-library/react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { RecipeRunnerActiveView } from "../RecipeRunnerActiveView";
import { completeBakePhaseHandoff } from "@/lib/recipeStorage";
import { BAKE_HISTORY_KEY, BAKE_KEY, type ActiveBake } from "@/lib/recipeTypes";
import { getOwnerStorageKey } from "@/lib/storageUtils";

const mockPush = jest.fn();
jest.mock("expo-router", () => ({ useRouter: () => ({ push: mockPush }) }));
jest.mock("@/hooks/useColors", () => ({ useColors: () => ({
  background: "#fff", foreground: "#000", card: "#fff", border: "#ccc",
  primary: "#333", primaryForeground: "#fff", muted: "#eee",
  mutedForeground: "#666", accent: "#888", accentForeground: "#fff",
}) }));
jest.mock("@/components/AffiliateCarousel", () => () => null);
jest.mock("@/components/recipe/SegmentBar", () => ({ SegmentBar: () => null }));
jest.mock("@/components/SegmentedNotepad", () => () => null);
jest.mock("@/components/recipe/BulkEstimatorSettingsModal", () => ({ BulkEstimatorSettingsModal: () => null }));
jest.mock("@/components/recipe/PhaseHighlight", () => ({ PhaseHighlight: ({ children }: any) => children }));
jest.mock("@/components/recipe/PhaseCard", () => ({
  PendingPhaseCard: () => null,
  DonePhaseCard: () => null,
  ActivePhaseCard: ({ onComplete }: any) => {
    const React = require("react");
    const { Pressable, Text } = require("react-native");
    return React.createElement(Pressable, { onPress: onComplete }, React.createElement(Text, null, "Complete phase"));
  },
}));
jest.mock("expo-haptics", () => ({ impactAsync: jest.fn(), ImpactFeedbackStyle: { Light: 0 } }));

const bake: ActiveBake = {
  id: "runner-handoff", userId: "anonymous", recipeId: "recipe",
  recipeName: "Runner Loaf", startedAt: 1, status: "active",
  phases: [{ key: "baking", name: "Baking", startedAt: 1, ingredients: [], instructions: [], readings: [] }],
};

test("Recipe Runner completion hands off and Review & Log routes to that bake", async () => {
  mockPush.mockClear();
  await AsyncStorage.clear();
  await AsyncStorage.setItem(getOwnerStorageKey(BAKE_KEY, "anonymous"), JSON.stringify([bake]));
  const callbacks = { reportSyncStart: jest.fn(), reportSyncSuccess: jest.fn(), reportSyncFailure: jest.fn() };
  const props: any = {
    bake, elapsed: {}, scaleMultiplier: 1, refreshing: false, bakeNotes: "",
    overlayDraft: "", showNotesOverlay: false, activePhase: bake.phases[0],
    allDone: false, completedCount: 0, recipeStale: false,
    inoculationAnchorKey: null, inoculationPercent: null,
    expandedDone: new Set(), expandedRecipeInfo: new Set(), expandedPending: new Set(),
    recentlyCompletedKey: null, nextHighlightKey: null, copiedIngredientsKey: null,
    phaseStartVolumes: {}, phaseTargetTemps: {}, scrollRef: { current: null },
    phaseCardYOffsets: { current: {} }, phasesContainerY: { current: 0 },
    onCompletePhase: jest.fn(), onRefresh: jest.fn(), onAbandonBake: jest.fn(),
    onOpenNotesOverlay: jest.fn(), sessionChecks: {}, onToggleLineCheck: jest.fn(),
  };
  const view = await render(<RecipeRunnerActiveView {...props} />);
  fireEvent.press(view.getByText("Complete phase"));
  expect(props.onCompletePhase).toHaveBeenCalledWith("baking");
  const result = await completeBakePhaseHandoff(bake, "baking", callbacks);
  expect(result.handedOff).toBe(true);
  expect(JSON.parse((await AsyncStorage.getItem(getOwnerStorageKey(BAKE_KEY, "anonymous")))!)).toEqual([]);
  expect(JSON.parse((await AsyncStorage.getItem(getOwnerStorageKey(BAKE_HISTORY_KEY, "anonymous")))!)[0].id).toBe(bake.id);
  view.rerender(<RecipeRunnerActiveView {...props} bake={result.bake} activePhase={undefined} allDone completedCount={1} />);
  fireEvent.press(await waitFor(() => view.getByText("Review & Log")));
  expect(mockPush).toHaveBeenCalledWith({
    pathname: "/log", params: { section: "diagnostic", bakeId: bake.id },
  });
});
