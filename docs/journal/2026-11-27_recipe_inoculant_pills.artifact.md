# Recipe Inoculant Identity Pills — Version 2.6.1

## Problem
Recipe Builder and Recipe Picker cards lacked a clear visual cue for the leavening ingredient named in a recipe. The existing Starter percentage is a calculator metric, including yeast-equivalent normalization, and cannot safely identify an inoculant for presentation. The first pill implementation also missed NLA-Loaf-003 because its saved ingredient says `90 g peak starter`; NLA-Loaf-002 intentionally contains no identifiable inoculant.

## Root Cause
The card had no independent presentation classifier. The initial conservative classifier recognized explicit sourdough terms but not `peak starter`, so it returned `null` and the shared pill rendered nothing. Generic yeast and calculator defaults could not be reused without making unsupported identity claims. The initial icon placeholders also lacked the supplied Stitch artwork. After SVG integration, the pill passed both fill props to every icon; CommercialYeastIcon did not consume fillDough, and PrefermentIcon did not consume fillSurface, allowing those unused values to reach the root Svg.

## Change
A presentation-only classifier now scans ingredient text across all phases, including legacy strings, string arrays, and CheckableLine arrays. It identifies explicit sourdough starter, instant or active dry commercial yeast, and their combination as hybrid. It recognizes a measured ingredient named exactly poolish, biga, or sponge as a preferment. Bare or generic terms, style or like descriptions, missing leavening, and conflicting evidence return no pill. The classifier does not read the displayed percentage or the calculator's yeast type.

RecipeDeck places the shared pill above the title on master and iteration cards. Recipe Picker inherits the same cards through RecipeDeck. The pill preserves the approved light palette and uses distinct dark colors. Four supplied Stitch SVG designs—WildYeastIcon, CommercialYeastIcon, HybridCultureIcon, and PrefermentIcon—are rendered with the existing react-native-svg dependency. The Recipe Builder Resources section now explains that a pill describes what the ingredient list specifies, and that no pill does not necessarily mean no leavening.

A follow-up pill cleanup now passes fillDough and fillSurface only to icons that consume them. CommercialYeastIcon receives fillSurface; PrefermentIcon receives fillDough; the wild and hybrid icons receive both. The Stitch paths and light/dark palettes are unchanged.

No inoculation calculation, yeast conversion ratio, Starter metric label, recipe persistence, or Bulk Fermentation Engine input changed.

## Verification
The saved Android recipes were inspected in the recipe editor. NLA-Loaf-003 lists `500 g flour`, `375 g water`, and `90 g peak starter`; it shows Sourdough Starter above the title. NLA-Loaf-002 lists `500 g flour`, `350 g water`, and `11 g salt`; it shows no pill. Both outcomes were observed on Recipe Builder cards and in Recipe Picker in light and dark modes. The sourdough SVG was visibly rendered on the emulator; commercial, hybrid, and preferment SVGs lacked corresponding saved recipes for live visual checks.

From `artifacts/sourdough`, `pnpm.cmd exec jest lib/__tests__/inoculantIdentity.test.ts components/recipe/__tests__/InoculantPill.test.tsx components/recipe/__tests__/RecipeDeckInoculant.test.tsx --runInBand` passed 43 tests across 3 suites after the SVG integration. `git diff --check` passed, and IDE analysis found no issues in the SVG, pill, or classifier files. The Resources copy was checked in the editor; no device run or automated test was performed specifically for that text-only change. No Maestro flow or full project build was run for this work.

After the fill-prop cleanup, `pnpm.cmd exec jest components/recipe/__tests__/InoculantPill.test.tsx --runInBand` passed 13 tests in 1 suite. The test asserts that CommercialYeastIcon receives no fillDough and PrefermentIcon receives no fillSurface. No device run or full build was repeated for this prop-only cleanup.

The SVG module was included in the subsequent zeta-5 commit. This fill-prop cleanup is uncommitted as of this update. Live verification of commercial, hybrid, and preferment pills remains open.
