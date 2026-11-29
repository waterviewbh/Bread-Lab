import React from "react";
import { act, fireEvent, render } from "@testing-library/react-native";
import { KnowledgeHubArticle } from "../KnowledgeHubArticle";
import { useScienceArticle } from "@/hooks/useScienceArticle";
import { FALLBACK_ARTICLES } from "@/constants/scienceContents";
import { ScienceArticle } from "@/lib/scienceArticles";

jest.mock("@/hooks/useScienceArticle", () => ({ useScienceArticle: jest.fn() }));
jest.mock("@/hooks/useColors", () => ({ useColors: () => ({ background: "#fff", foreground: "#123456", primary: "#777", border: "#aaa", accent: "#aaa" }) }));
jest.mock("react-native-math-view", () => ({ MathjaxFactory: () => ({ toSVG: (latex: string) => ({ svg: '<svg><g fill="currentColor" stroke="currentColor"/></svg>', size: { width: latex.length * 5, height: 20 } }) }) }));
jest.mock("react-native-svg", () => ({ SvgXml: (props: any) => require("react").createElement("SvgXml", props) }));

const fallback = FALLBACK_ARTICLES.bulk_thermodynamics;
const remoteArticle: ScienceArticle = {
  id: "635264e8-9cd0-43e4-9796-2216ff89fb10",
  slug: "bulk_thermodynamics",
  title: "Remote science article",
  blocks: [
    { type: "paragraph", text: "Remote α and hr⁻¹ with **bold** and *italic*." },
    { type: "equation", text: "\\frac{dT}{dt} = k \\cdot T" },
    { type: "equation", text: "\\text{Velocity}_{\\text{blended}} = (\\alpha \\times \\text{Velocity}_{\\text{live}}) + ((1 - \\alpha) \\times \\text{Velocity}_{\\text{baseline}})" },
  ],
  furtherStudyTopics: [],
};

beforeEach(() => (useScienceArticle as jest.Mock).mockReturnValue({ data: fallback, isLoading: false }));

test("renders canonical fallback prose, markdown and equations with theme color", async () => {
  const view = await render(<KnowledgeHubArticle slug="bulk_thermodynamics" onClose={jest.fn()} />);
  expect(view.getByText("Sourdough Bread Lab")).toBeTruthy();
  expect(view.getByText(/hr⁻¹/)).toBeTruthy();
  expect(view.getByText(/where α is close/)).toBeTruthy();
  const equation = view.getAllByTestId("equation-inline-svg-0")[0];
  expect(equation.props.xml).toContain('fill="#123456"');
});

test("renders remote content and enlarged long equation", async () => {
  (useScienceArticle as jest.Mock).mockReturnValue({ data: remoteArticle, isLoading: false });
  const view = await render(<KnowledgeHubArticle slug="bulk_thermodynamics" onClose={jest.fn()} />);
  expect(view.getByText("Remote science article")).toBeTruthy();
  expect(view.getByText(/Remote α and hr⁻¹/)).toBeTruthy();
  const equations = view.getAllByTestId("equation-enlarge");
  await act(async () => fireEvent(equations[1], "layout", { nativeEvent: { layout: { width: 300 } } }));
  expect(view.getAllByTestId("equation-inline-svg-0").length).toBeGreaterThan(0);
  await act(async () => fireEvent.press(equations[1]));
  expect(view.getByTestId("equation-modal-svg-0").props.xml).toContain('stroke="#123456"');
});
