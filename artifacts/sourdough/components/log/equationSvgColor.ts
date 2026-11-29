/** Resolve MathJax SVG's currentColor tokens before passing XML to SvgXml. */
export function colorizeEquationSvg(svg: string, foreground: string): string {
  return svg.replace(/currentColor/g, foreground);
}
