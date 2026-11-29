export interface EquationSvg {
  svg: string;
  size: { width: number; height: number };
}

/** Keep LaTeX commands and braced arguments intact when finding readable breaks. */
function breakOpportunities(formula: string): { end: number; depth: number }[] {
  const breaks: { end: number; depth: number }[] = [];
  let braces = 0;
  let depth = 0;
  for (let i = 0; i < formula.length; i++) {
    const char = formula[i];
    if (char === "{") { braces++; continue; }
    if (char === "}") { braces--; continue; }
    if (braces !== 0) continue;
    if (char === "(") { depth++; continue; }
    if (char === ")") { depth = Math.max(0, depth - 1); continue; }
    const command = ["\\times", "\\cdot", "\\div"].find(op => formula.startsWith(op, i));
    if (command) {
      breaks.push({ end: i + command.length, depth });
      i += command.length - 1;
    } else if ("=+-−×÷".includes(char) && i > 0 && i < formula.length - 1) {
      breaks.push({ end: i + 1, depth });
    }
  }
  return breaks;
}

export function equationBreaks(formula: string): number[] {
  return breakOpportunities(formula).map(opportunity => opportunity.end);
}

export function fitEquationScale(width: number, maxWidth: number, preferred = 1): number {
  return Math.min(preferred, maxWidth / width);
}

export function layoutEquation(
  formula: string,
  maxWidth: number,
  render: (latex: string) => EquationSvg
): EquationSvg[] {
  const full = render(formula);
  if (full.size.width <= maxWidth) return [full];

  const breaks = breakOpportunities(formula);
  const lines: EquationSvg[] = [];
  let start = 0;
  while (start < formula.length) {
    const remaining = formula.slice(start).trim();
    if (render(remaining).size.width <= maxWidth) {
      lines.push(render(remaining));
      break;
    }
    const candidates = breaks.filter(opportunity => opportunity.end > start && opportunity.end < formula.length);
    if (candidates.length === 0) {
      lines.push(render(remaining));
      break;
    }
    const outer = candidates.filter(opportunity => opportunity.depth === 0);
    if (outer.length === 0) {
      lines.push(render(remaining));
      break;
    }
    const fitting = outer.filter(opportunity => render(formula.slice(start, opportunity.end).trim()).size.width <= maxWidth);
    const end = (fitting.length ? fitting[fitting.length - 1] : outer[0]).end;
    lines.push(render(formula.slice(start, end).trim()));
    start = end;
  }
  return lines;
}
