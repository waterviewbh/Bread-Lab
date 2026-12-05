import React from "react";
import type { ScrollView } from "react-native";
import { fireEvent, render } from "@testing-library/react-native";
import { RecipeRunnerActiveView } from "../RecipeRunnerActiveView";
import { nextPendingPhaseDestination } from "../runnerScroll";
import type { ActiveBake } from "@/lib/recipeTypes";

jest.mock("react-native-safe-area-context", () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
jest.mock("@expo/vector-icons", () => ({ Feather: "Feather", Ionicons: "Ionicons" }));
jest.mock("@/hooks/useColors", () => ({
  useColors: () => ({
    background: "#fff", card: "#fff", border: "#ddd", foreground: "#111",
    mutedForeground: "#777", muted: "#eee", primary: "#844b1d",
    primaryForeground: "#fff", accent: "#844b1d",
  }),
}));
jest.mock("@/components/YieldPill", () => ({ YieldPill: () => null }));
jest.mock("@/components/recipe/SegmentBar", () => ({ SegmentBar: () => null }));
jest.mock("@/components/AffiliateCarousel", () => () => null);
jest.mock("@/components/SegmentedNotepad", () => () => null);
jest.mock("../BulkEstimatorSettingsModal", () => ({ BulkEstimatorSettingsModal: () => null }));
jest.mock("expo-router", () => ({ useRouter: () => ({ push: jest.fn() }) }));
jest.mock("@/components/recipe/PhaseCard", () => {
  const React = require("react");
  const { Pressable, Text } = require("react-native");
  return {
    PendingPhaseCard: () => null,
    DonePhaseCard: () => null,
    ActivePhaseCard: ({ phase }: any) => React.createElement(
      Pressable, { testID: `phase-${phase.key}` },
      React.createElement(Text, null, phase.name),
    ),
  };
});

test("active unfinished phase measures at its outer list wrapper and receives the cue", async () => {
  const phases = [
    { key: "mixing", name: "Mixing", startedAt: 1, completedAt: 2 },
    { key: "bulk", name: "Bulk", startedAt: 3, completedAt: null },
  ] as ActiveBake["phases"];
  const bake = {
    id: "bake-1", recipeId: "recipe-1", recipeName: "Loaf",
    startedAt: 1, status: "active", phases,
  } as ActiveBake;
  const phaseCardYOffsets = { current: {} as Record<string, number> };
  const phasesContainerY = { current: 180 };
  const fn = jest.fn();
  const view = await render(<RecipeRunnerActiveView
    bake={bake} elapsed={{}} scaleMultiplier={1} refreshing={false}
    bakeNotes="" overlayDraft="" showNotesOverlay={false} activePhase={undefined}
    allDone={false} completedCount={1} recipeStale={false}
    inoculationAnchorKey={null} inoculationPercent={null}
    expandedDone={new Set()} expandedRecipeInfo={new Set()} expandedPending={new Set()}
    recentlyCompletedKey={null} nextHighlightKey="bulk" copiedIngredientsKey={null}
    phaseStartVolumes={{}} phaseTargetTemps={{}}
    scrollRef={React.createRef<ScrollView>() as React.RefObject<ScrollView>} phaseCardYOffsets={phaseCardYOffsets}
    phasesContainerY={phasesContainerY}
    onScaleChange={fn} onStartPhase={fn} onCompletePhase={fn}
    onToggleExpandDone={fn} onToggleExpandRecipeInfo={fn}
    onToggleExpandPending={fn} onOpenReadingModal={fn}
    onDeleteReading={fn} onIncrementFold={fn}
    onStartVolumeChange={fn} onStartVolumeCommit={fn}
    onTargetTempChange={fn} onTargetTempCommit={fn}
    onSaveEstimatorFormula={fn} onCopyIngredients={fn}
    onShareSpec={fn} onAbandonBake={fn} onPrint={fn}
    onSharePdf={fn} onOpenNotesOverlay={fn}
    onSaveNotesOverlay={fn} onCloseNotesOverlay={fn}
    onOverlayDraftChange={fn} onRefresh={fn}
    sessionChecks={{}} onToggleLineCheck={fn}
  />);

  fireEvent(view.getByTestId("phase-bulk").parent!, "layout", {
    nativeEvent: { layout: { y: 620 } },
  });
  expect(phaseCardYOffsets.current.bulk).toBe(620);
  expect(nextPendingPhaseDestination(phases, phaseCardYOffsets.current, phasesContainerY.current))
    .toEqual({ key: "bulk", y: 784 });
  expect(view.getByText("OPEN PHASE — RETURN HERE")).toBeTruthy();
});
