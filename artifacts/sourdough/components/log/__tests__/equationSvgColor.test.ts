import { colorizeEquationSvg } from "../equationSvgColor";

describe("colorizeEquationSvg", () => {
  const svg = '<svg><g stroke="currentColor" fill="currentColor"><path d="M0 0"/></g></svg>';

  it.each(["#211207", "#F5EEE8"])("uses theme foreground %s for MathJax glyphs", foreground => {
    expect(colorizeEquationSvg(svg, foreground)).toBe(
      `<svg><g stroke="${foreground}" fill="${foreground}"><path d="M0 0"/></g></svg>`
    );
  });

  it("does not alter dimensions or explicit colors", () => {
    const input = '<svg width="12ex" height="2ex" viewBox="0 0 12 2"><g fill="#ff0000"/><g fill="currentColor"/></svg>';
    expect(colorizeEquationSvg(input, "#ffffff")).toBe(
      '<svg width="12ex" height="2ex" viewBox="0 0 12 2"><g fill="#ff0000"/><g fill="#ffffff"/></svg>'
    );
  });
});
