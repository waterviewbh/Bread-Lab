import { equationBreaks, fitEquationScale, layoutEquation } from "../equationLayout";

const render = (latex: string) => ({ svg: latex, size: { width: latex.length * 10, height: 20 } });

it("keeps a short thermal equation on one centered renderable line", () => {
  const formula = "\\frac{dT}{dt} = k \\cdot (T_{\\text{ambient}} - T_{\\text{dough}}),";
  expect(layoutEquation(formula, 1000, render)).toEqual([render(formula)]);
});

it("breaks blended velocity at operator endings without losing mathematical content", () => {
  const formula = "\\text{Velocity}_{\\text{blended}} = (\\alpha \\times \\text{Velocity}_{\\text{live}}) + ((1 - \\alpha) \\times \\text{Velocity}_{\\text{baseline}}),";
  const lines = layoutEquation(formula, 290, render).map(line => line.svg);
  expect(lines.length).toBeGreaterThan(1);
  expect(lines[0]).toMatch(/=$/);
  expect(lines[1]).toMatch(/\+$/);
  expect(lines.slice(0, -1).every(line => /(?:=|\+|-|\\times|\\cdot|\\div)$/.test(line))).toBe(true);
  expect(lines.join(" ").replace(/\s/g, "")).toBe(formula.replace(/\s/g, ""));
});

it("does not split LaTeX commands or braced subscripts and fractions", () => {
  expect(equationBreaks("\\frac{a+b}{c-d} = \\text{x+y} + z")).toEqual([17, 30]);
});

it.each(["-", "\\times", "\\div"])("keeps %s at the end of the preceding line", operator => {
  const formula = `a ${operator} b`;
  const lines = layoutEquation(formula, 20, render).map(line => line.svg);
  expect(lines[0]).toBe(`a ${operator}`);
  expect(lines[1]).toBe("b");
});

it("fits a first break fragment wider than a narrow viewport", () => {
  const lines = layoutEquation("longVariable + next", 50, render);
  expect(lines[0].size.width).toBeGreaterThan(50);
  expect(lines[0].size.width * fitEquationScale(lines[0].size.width, 50)).toBeLessThanOrEqual(50);
  expect(fitEquationScale(100, 500, 1.5)).toBe(1.5);
});
