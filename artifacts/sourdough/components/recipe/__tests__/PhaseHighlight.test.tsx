import React from "react";
import { Text } from "react-native";
import { fireEvent, render } from "@testing-library/react-native";
import { PhaseHighlight } from "../PhaseHighlight";

test("marks an unfinished phase and reports its outer list position", async () => {
  const onLayout = jest.fn();
  const view = await render(
    <PhaseHighlight active accentColor="#844b1d" onLayout={onLayout}>
      <Text>Autolyse</Text>
    </PhaseHighlight>
  );

  expect(view.getByText("OPEN PHASE — RETURN HERE")).toBeTruthy();
  fireEvent(view.getByText("Autolyse").parent!, "layout", {
    nativeEvent: { layout: { y: 420 } },
  });
  expect(onLayout).toHaveBeenCalledWith(expect.objectContaining({
    nativeEvent: expect.objectContaining({ layout: expect.objectContaining({ y: 420 }) }),
  }));
});
