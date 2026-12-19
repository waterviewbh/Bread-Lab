import React from "react";
const TestRenderer = require("react-test-renderer");
const { act } = TestRenderer;
import { Pressable, TextInput } from "react-native";
import { ReadingModal } from "../ReadingModal";
import { ReadingRow } from "../ReadingRow";
import type { Reading } from "@/lib/recipeTypes";

jest.mock("react-native/Libraries/Modal/Modal", () => ({
  __esModule: true,
  default: ({ children }: { children: React.ReactNode }) => children,
}));

let mockPreferredTempUnit: "F" | "C" = "F";
jest.mock("@/contexts/PreferencesContext", () => ({
  usePreferences: () => ({ tempUnit: mockPreferredTempUnit }),
}));

const colors = {
  card: "#fff", border: "#ddd", mutedForeground: "#888", foreground: "#111",
  background: "#fff", accent: "#a52", accentForeground: "#fff",
  primary: "#432", primaryForeground: "#fff", muted: "#eee",
};

function saveReading(isBulkPhase: boolean, unit: "F" | "C"): Reading {
  mockPreferredTempUnit = unit;
  const onSave = jest.fn();
  let tree: any;
  act(() => {
    tree = TestRenderer.create(
      <ReadingModal
        visible phaseName={isBulkPhase ? "Bulk Fermenting" : "Mixing"}
        showVolumeField={false} isBulkPhase={isBulkPhase}
        onSave={onSave} onClose={jest.fn()}
      />
    );
  });
  const inputs = tree.root.findAllByType(TextInput);
  act(() => {
    if (isBulkPhase) {
      inputs.find((input: any) => input.props.accessibilityLabel === "Container Volume, required, milliliters")!.props.onChangeText("1200");
      inputs.find((input: any) => input.props.accessibilityLabel === `Dough Temp, degrees ${unit}`)!.props.onChangeText("23.5");
    } else {
      inputs.find((input: any) => input.props.placeholder === "e.g., 76")!.props.onChangeText("23.5");
    }
  });
  const save = tree.root.findAll((node: any) => typeof node.props.onPress === "function").at(-1);
  act(() => save!.props.onPress());
  expect(onSave).toHaveBeenCalledTimes(1);
  return onSave.mock.calls[0][0];
}

describe.each(["F", "C"] as const)("global temperature preference %s", (unit) => {
  it.each([false, true])("saves and displays the entered temperature in bulk mode %s", (isBulkPhase) => {
    const reading = saveReading(isBulkPhase, unit);
    expect(reading.temp).toBe("23.5");
    expect(reading.tempUnit).toBe(unit);
    let row: any;
    act(() => { row = TestRenderer.create(<ReadingRow reading={reading} colors={colors as any} />); });
    expect(row.root.findAll((node: any) => Array.isArray(node.props.children) && node.props.children.join("") === `23.5°${unit}`).length).toBeGreaterThan(0);
  });
});

it("keeps the unit stored on an older reading after the preference changes", () => {
  const reading = saveReading(false, "F");
  mockPreferredTempUnit = "C";
  let row: any;
  act(() => { row = TestRenderer.create(<ReadingRow reading={reading} colors={colors as any} />); });
  expect(row.root.findAll((node: any) => Array.isArray(node.props.children) && node.props.children.join("") === "23.5°F").length).toBeGreaterThan(0);
});
