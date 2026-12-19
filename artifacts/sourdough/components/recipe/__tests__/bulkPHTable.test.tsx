import React from "react";
import TestRenderer, { act } from "react-test-renderer";
import { ActivePhaseCard } from "../PhaseCard";
import type { BakePhase } from "@/lib/recipeTypes";

const colors = {
  card: "#fff", border: "#ddd", mutedForeground: "#888", foreground: "#111",
  background: "#fff", accent: "#a52", accentForeground: "#fff",
  primary: "#432", muted: "#eee",
};

it("shows a saved bulk check-in pH in the pH table column", () => {
  const phase: BakePhase = {
    key: "bulk_fermenting",
    name: "Bulk Fermenting",
    startedAt: 1000,
    completedAt: null,
    ingredients: [],
    instructions: [],
    readings: [{
      id: "reading-1",
      loggedAt: 61000,
      pH: "5.2",
      temp: "76",
      tempUnit: "F",
      note: "",
      volume: "1200",
      volume_ml: 1200,
      doughTemp: 76,
    }],
  };
  let tree!: TestRenderer.ReactTestRenderer;
  act(() => { tree = TestRenderer.create(
    <ActivePhaseCard
      phase={phase}
      colors={colors as any}
      elapsedMs={60000}
      scaleMultiplier={1}
      startVolumeInput=""
      onStartVolumeChange={jest.fn()}
      onStartVolumeCommit={jest.fn()}
      targetTempInput=""
      onTargetTempChange={jest.fn()}
      onTargetTempCommit={jest.fn()}
      onOpenEstimatorSettings={jest.fn()}
      copiedIngredientsKey={null}
      onCopyIngredients={jest.fn()}
      isSpecExpanded={false}
      onToggleSpec={jest.fn()}
      onToggleFold={jest.fn()}
      onLogReading={jest.fn()}
      onComplete={jest.fn()}
      onShareSpec={jest.fn()}
      onLayout={jest.fn()}
      sessionChecks={{}}
      onToggleLineCheck={jest.fn()}
    />
  ); });
  const matching = tree.root.findAll((node) => node.props.children === "5.2");
  expect(matching.length).toBeGreaterThan(0);
});
