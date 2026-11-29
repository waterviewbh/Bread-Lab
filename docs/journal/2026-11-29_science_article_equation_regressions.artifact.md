# Science Article Equation Regression Protection — Version 2.6.2

## Problem
The bulk fermentation science article displayed corrupted Unicode and equations with poor dark-theme contrast and horizontal clipping. After the color and layout corrections, regression coverage and the article's canonical identity still needed to be reconciled. The published Supabase row uses `bulk_thermodynamics`; the local fallback and seed had used `bulk_engine_physics`.

## Root Cause
MathJax SVG glyphs carried embedded `currentColor` values that did not inherit the intended React Native foreground color. The long blended-velocity equation exceeded the article width without deliberate operator-ending breaks. The remote article loader also had no path to the local fallback on a failed or missing lookup. Phase 6 tests exposed one further layout gap: the break scanner recognized LaTeX operator commands and ASCII minus, but not literal Unicode `−`, `×`, or `÷`.

## Change
The shared article renderer colorizes MathJax SVG for inline and enlarged equations and measures available width for centered, operator-ending lines. The canonical fallback key, internal slug, and repository seed now use `bulk_thermodynamics`. A successful remote lookup remains authoritative; a failed or missing lookup returns the local fallback only for that canonical slug. No Supabase row was changed.

Regression tests now exercise remote mapping and fallback identity, Unicode and formatting preservation, article and modal rendering, theme-aware SVG color, responsive sizing, and real MathJax core SVG generation. The break scanner recognizes literal `−`, `×`, and `÷`. The existing MathJax implementation and equation modal remain in place.

## Verification
The Alpha-5 focused command, run from `artifacts/sourdough`, was `pnpm.cmd exec jest components/log/__tests__/mathjaxEquation.test.ts components/log/__tests__/equationLayout.test.ts components/log/__tests__/equationSvgColor.test.ts components/log/__tests__/KnowledgeHubArticle.test.tsx lib/__tests__/scienceArticleIntegrity.test.ts --runInBand --watch=false`: 25 tests passed in 5 suites. The added real MathJax core cases cover short and long one-line equations, constrained multiline equations ending in `+`, `−`, `×`, and `÷`, mathematical content preservation, and absence of MathJax errors. `git diff --cached --check` passed. Direct Jest coverage of the `react-native-math-view` wrapper remains unavailable because its ESM dependency is not transformed by the current test setup; the core tests do not establish wrapper integration.

Earlier emulator checks on the published article showed legible light and dark equation glyphs, a one-line thermal equation, a centered multiline blended-velocity equation on normal and narrow portrait widths, and a usable enlarged modal with horizontal scrolling. Those checks used `bulk_thermodynamics`; an exact `bulk_engine_physics` device path was not verified before the canonical slug correction. No device matrix or project typecheck was rerun for Alpha-5. The earlier project typecheck failed on pre-existing errors, including the `MathjaxFactory` declaration mismatch.
