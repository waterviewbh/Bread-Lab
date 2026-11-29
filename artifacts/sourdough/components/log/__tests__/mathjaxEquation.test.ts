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
  return { svg, size: { width, height } };
};

it("renders the thermal fraction and subscripts on one line", () => {
  const formula = "\\frac{dT}{dt} = k \\cdot (T_{\\text{ambient}} - T_{\\text{dough}}),";
  const full = render(formula);
  expect(full.svg).toContain("<svg");
  expect(full.svg).not.toContain("merror");
  expect(layoutEquation(formula, full.size.width + 1, render)).toHaveLength(1);
});

it("renders real SVG for centered operator-ending velocity fragments", () => {
  const formula = "\\text{Velocity}_{\\text{blended}} = (\\alpha \\times \\text{Velocity}_{\\text{live}}) + ((1 - \\alpha) \\times \\text{Velocity}_{\\text{baseline}}),";
  const lines = layoutEquation(formula, 300, render);
  expect(lines.length).toBeGreaterThan(1);
  expect(lines.every(line => line.svg.includes("<svg") && !line.svg.includes("merror"))).toBe(true);
  expect(colorizeEquationSvg(lines[0].svg, "#ffffff")).not.toContain("currentColor");
});
