import React from "react";
import { act, fireEvent, render } from "@testing-library/react-native";
import { KnowledgeHubArticle } from "../KnowledgeHubArticle";
import { useScienceArticle } from "@/hooks/useScienceArticle";
import { FALLBACK_ARTICLES } from "@/constants/scienceContents";

jest.mock("@/hooks/useScienceArticle", () => ({ useScienceArticle: jest.fn() }));
jest.mock("@/hooks/useColors", () => ({ useColors: () => ({ background: "#fff", foreground: "#123456", primary: "#777", border: "#aaa", accent: "#aaa" }) }));
jest.mock("react-native-math-view", () => ({ MathjaxFactory: () => ({ toSVG: (latex: string) => ({ svg: '<svg><g fill="currentColor" stroke="currentColor"/></svg>', size: { width: latex.length * 5, height: 20 } }) }) }));
jest.mock("react-native-svg", () => ({ SvgXml: (props: any) => require("react").createElement("SvgXml", props) }));

const article = FALLBACK_ARTICLES.bulk_engine_physics;

beforeEach(() => (useScienceArticle as jest.Mock).mockReturnValue({ data: article, isLoading: false }));

test("renders fallback-shaped article prose, markdown and equations with theme color", async () => {
  const view = await render(<KnowledgeHubArticle slug="bulk_engine_physics" onClose={jest.fn()} />);
  expect(view.getByText("Sourdough Bread Lab")).toBeTruthy();
  expect(view.getByText(/hr⁻¹/)).toBeTruthy();
  expect(view.getByText(/where α is close/)).toBeTruthy();
  const equation = view.getAllByTestId("equation-inline-svg-0")[0];
  expect(equation.props.xml).toContain('fill="#123456"');
});

test("renders a remote-shaped long equation in article and enlarged modal", async () => {
  (useScienceArticle as jest.Mock).mockReturnValue({ data: { ...article, slug: "bulk_thermodynamics" }, isLoading: false });
  const view = await render(<KnowledgeHubArticle slug="bulk_thermodynamics" onClose={jest.fn()} />);
  const equations = view.getAllByTestId("equation-enlarge");
  await act(async () => fireEvent(equations[1], "layout", { nativeEvent: { layout: { width: 300 } } }));
  expect(view.getAllByTestId("equation-inline-svg-0").length).toBeGreaterThan(0);
  await act(async () => fireEvent.press(equations[1]));
  expect(view.getByTestId("equation-modal-svg-0").props.xml).toContain('stroke="#123456"');
});
