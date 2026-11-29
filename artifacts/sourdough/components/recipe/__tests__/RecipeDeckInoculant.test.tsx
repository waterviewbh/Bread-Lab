import React from "react";
import TestRenderer, { act } from "react-test-renderer";
import { Text } from "react-native";
import { RecipeDeck } from "../RecipeDeck";
import type { SavedRecipe } from "@/lib/recipeTypes";

jest.mock("@expo/vector-icons", () => ({ Feather: "Feather", Ionicons: "Ionicons" }));
jest.mock("@/hooks/useColors", () => ({
  useColors: () => ({
    card: "#ffffff", border: "#e1d8d4", primary: "#5d3a26",
    foreground: "#5d3a26", mutedForeground: "#8d7365",
    secondary: "#f1ebe8", secondaryForeground: "#8d7365",
    accent: "#8d7365", muted: "#e1d8d4",
  }),
}));

const recipe = (id: string, ingredients: string[], parentRecipeId?: string): SavedRecipe => ({
  id, name: id, createdAt: 1, parentRecipeId,
  phases: [{ key: "incorporating", name: "Incorporating", ingredients: ingredients.map(text => ({ id: text, text, checked: false })), instructions: [] }],
});

describe("RecipeDeck inoculant rendering", () => {
  it("shows peak starter on an untouched master above its title", () => {
    let tree!: TestRenderer.ReactTestRenderer;
    act(() => { tree = TestRenderer.create(<RecipeDeck master={recipe("NLA-Loaf-003", ["500 g flour", "375 g water", "90 g peak starter"])} iterations={[]} onSelect={jest.fn()} />); });
    const pill = tree.root.findByProps({ testID: "inoculant-pill" });
    expect(pill.findAllByType(Text).map(node => node.props.children)).toContain("Sourdough Starter");
  });

  it("keeps an inoculant-free iteration without a pill", () => {
    let tree!: TestRenderer.ReactTestRenderer;
    act(() => { tree = TestRenderer.create(<RecipeDeck master={recipe("Master", ["90 g peak starter"])} iterations={[recipe("NLA-Loaf-002", ["500 g flour", "350 g water", "11 g salt"], "Master")]} onSelect={jest.fn()} />); });
    expect(tree.root.findAllByProps({ testID: "inoculant-pill" })).toHaveLength(0);
  });

  it("shows a commercial yeast pill on an iteration", () => {
    let tree!: TestRenderer.ReactTestRenderer;
    act(() => { tree = TestRenderer.create(<RecipeDeck master={recipe("Master", ["90 g peak starter"])} iterations={[recipe("Iteration", ["2 g active dry yeast"], "Master")]} onSelect={jest.fn()} />); });
    const pill = tree.root.findByProps({ testID: "inoculant-pill" });
    expect(pill.findAllByType(Text).map(node => node.props.children)).toContain("Commercial Yeast");
  });
});
