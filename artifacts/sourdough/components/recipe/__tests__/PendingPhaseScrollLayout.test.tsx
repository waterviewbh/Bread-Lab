import React from "react";
import { fireEvent, render } from "@testing-library/react-native";
import { PendingPhaseCard } from "../PhaseCard";

test("pending card reports the outer wrapper position in the phase list", async () => {
  const onLayout = jest.fn();
  const view = await render(
    <PendingPhaseCard
      phase={{ key: "autolyse", name: "Autolyse", ingredients: [], instructions: [] } as any}
      colors={{ card: "#fff", border: "#ddd", accent: "#844b1d", mutedForeground: "#777", background: "#fff", foreground: "#111" } as any}
      isNextHighlight={true}
      isExpanded={false}
      onToggleExpand={jest.fn()}
      onStart={jest.fn()}
      onLayout={onLayout}
      scaleMultiplier={1}
      sessionChecks={{}}
      onToggleLineCheck={jest.fn()}
    />
  );

  const wrapper = view.getByText("Autolyse").parent?.parent?.parent;
  expect(wrapper).toBeTruthy();
  fireEvent(wrapper!, "layout", { nativeEvent: { layout: { y: 440 } } });
  expect(onLayout).toHaveBeenCalledWith(440);
  expect(view.getByText("OPEN PHASE — RETURN HERE")).toBeTruthy();
});
