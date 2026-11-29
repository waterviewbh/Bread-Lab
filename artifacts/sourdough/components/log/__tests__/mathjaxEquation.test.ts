import { mathjax } from "mathjax-full/js/mathjax.js";
import { TeX } from "mathjax-full/js/input/tex.js";
import { AllPackages } from "mathjax-full/js/input/tex/AllPackages.js";
import { SVG } from "mathjax-full/js/output/svg.js";
import { liteAdaptor } from "mathjax-full/js/adaptors/liteAdaptor.js";
import { RegisterHTMLHandler } from "mathjax-full/js/handlers/html.js";
import { colorizeEquationSvg } from "../equationSvgColor";
import { layoutEquation } from "../equationLayout";

const adaptor = liteAdaptor();
RegisterHTMLHandler(adaptor);
const document = mathjax.document("", {
  InputJax: new TeX({ packages: AllPackages }),
  OutputJax: new SVG({ fontCache: "none" }),
});
const render = (latex: string) => {
  const xml = adaptor.outerHTML(document.convert(latex, { display: true }));
  const svg = xml.slice(xml.indexOf("<svg"));
  const width = Number(svg.match(/width="([\d.]+)ex"/)?.[1]) * 8;
  const height = Number(svg.match(/height="([\d.]+)ex"/)?.[1]) * 8;
  return { svg, size: { width, height }, latex };
};
const sourceLines = (lines: ReturnType<typeof layoutEquation>) =>
  lines.map(line => (line as ReturnType<typeof render>).latex);
const expectCleanSvg = (lines: ReturnType<typeof layoutEquation>) => {
  for (const line of lines) {
    expect(line.svg).toContain("<svg");
    expect(line.svg).not.toMatch(/merror|math-error/i);
    expect(Number.isFinite(line.size.width)).toBe(true);
    expect(line.size.width).toBeGreaterThan(0);
  }
};
const expectPreserved = (formula: string, lines: ReturnType<typeof layoutEquation>) => {
  expect(sourceLines(lines).join(" ").replace(/\s/g, "")).toBe(formula.replace(/\s/g, ""));
  expectCleanSvg(lines);
};

it("renders the short thermal fraction and subscripts on one line", () => {
  const formula = "\\frac{dT}{dt} = k \\cdot (T_{\\text{ambient}} - T_{\\text{dough}}),";
  const full = render(formula);
  const lines = layoutEquation(formula, full.size.width + 1, render);
  expect(lines).toHaveLength(1);
  expectPreserved(formula, lines);
});

const velocity = "\\text{Velocity}_{\\text{blended}} = (\\alpha \\times \\text{Velocity}_{\\text{live}}) + ((1 - \\alpha) \\times \\text{Velocity}_{\\text{baseline}}),";

it("keeps the long blended-velocity equation on one line when width is sufficient", () => {
  const full = render(velocity);
  const lines = layoutEquation(velocity, full.size.width + 1, render);
  expect(lines).toHaveLength(1);
  expectPreserved(velocity, lines);
});

it("renders blended velocity over multiple lines with + ending the preceding line", () => {
  const lines = layoutEquation(velocity, 300, render);
  expect(lines.length).toBeGreaterThan(1);
  expect(sourceLines(lines).slice(0, -1)).toContainEqual(expect.stringMatching(/\+$/));
  expectPreserved(velocity, lines);
  expect(colorizeEquationSvg(lines[0].svg, "#ffffff")).not.toContain("currentColor");
});

it.each(["−", "×", "÷"])("renders a multiline mathematical %s at the end of a line", operator => {
  const formula = `\\frac{\\alpha_1}{2} ${operator} \\beta^{2}`;
  const lines = layoutEquation(formula, render(formula).size.width / 2, render);
  expect(lines.length).toBeGreaterThan(1);
  expect(sourceLines(lines).slice(0, -1)).toContainEqual(expect.stringMatching(new RegExp(`${operator}$`)));
  expectPreserved(formula, lines);
});
