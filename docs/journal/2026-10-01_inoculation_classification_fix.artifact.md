# Session Journal: Sourdough Discard & Instant Starter Inoculation Classification Fix
**Date**: 2026-10-01
**Version**: 2.5.3
**GitHub Issue**: #60 ("Inoculation isn't displayed correctly on top-level recipe cards")

> [!IMPORTANT]
> **Model Continuity Record:**
> This fix preserves the established **Effective Inoculation** model ($1\text{ g instant yeast} = 28.5\text{ g starter equivalent}$) without modifying downstream fermentation prediction engines, duration lookup tables, or UI card rendering components.

---

## 1. Problem
- **0% Inoculation Display**: Hybrid sourdough/commercial yeast recipes—such as **Bayside 20** ($500\text{ g}$ flour, $350\text{ g}$ water, $206\text{ g}$ sourdough discard, $0.15\text{ g}$ instant starter)—displayed `Starter: 0%` on top-level recipe cards (`RecipeDeck.tsx`) instead of the expected effective inoculation percentage ($\approx 35\%$).
- **Fermentation Engine Misprediction**: Because `calculateRecipeMetrics()` evaluated inoculation at $0.03\%$, `estimateInoculationPercent()` routed the recipe to the lowest $10\%$ inoculation bucket in `bulkFermentEngine.ts`. This caused a $3.5$-hour duration overestimation at $75^\circ\text{F}$ ($7.0\text{ hours}$ predicted instead of $3.5\text{ hours}$).

---

## 2. Root Cause
- **Missing Preferment Keywords**: In `lib/recipeUtils.ts`, `parseIngredientsForMetrics()` matched preferment ingredients using a keyword list (`"starter"`, `"levain"`, `"leaven"`, `"preferment"`, `"poolish"`, `"biga"`). The keyword `"discard"` (and `"sourdough discard"`) was missing, causing $206\text{ g}$ of sourdough discard to be completely ignored during metric calculations.
- **Substring Match Priority Order Flaw**: In the parser's `if-else` chain, generic `"starter"` matching was evaluated *before* commercial `"yeast"` matching. When encountering `"0.15 g instant starter"`, the part matched `"starter"` first, adding $0.15\text{ g}$ as raw wet starter without converting it to its $28.5\times$ instant yeast starter equivalent.
- **Display Rounding**: With $0\text{ g}$ recognized discard and $0.15\text{ g}$ unconverted yeast over $500\text{ g}$ flour, `inoculationPct` calculated to $0.03\%$, which `Math.round()` rendered as `0%`.

---

## 3. Change

### Ingredient Parser Classifier Refinement ([recipeUtils.ts](file:///E:/Bread-Lab/artifacts/sourdough/lib/recipeUtils.ts))
- Re-ordered matching logic inside `parseIngredientsForMetrics()` so commercial yeast indicators (`"yeast"`, `"instant starter"`, `"saf"`, `"active dry"`) are evaluated prior to generic starter/preferment matching.
- Expanded preferment keywords to include `"discard"`, `"sponge"`, and `"mother"`.
- Kept commercial yeast heuristics conservative to prevent false matches on non-yeast ingredients containing `"instant"`.
- Maintained all existing yeast conversion factors ($28.5\times$ instant yeast, $22.8\times$ active dry yeast) and total flour calculations.

### Targeted Regression Test Coverage ([recipeUtils.test.ts](file:///E:/Bread-Lab/artifacts/sourdough/lib/__tests__/recipeUtils.test.ts))
- Added `correctly classifies sourdough discard as starter` test case ($206\text{ g sourdough discard} \rightarrow \text{totals.starter} = 206$).
- Added `correctly classifies instant starter as instant yeast` test case ($0.15\text{ g instant starter} \rightarrow \text{totals.yeast} = 0.15, \text{yeastType} = \text{"instant"}$).
- Added `calculates metrics for Bayside 20 hybrid recipe set` test case ($500\text{g}$ flour, $350\text{g}$ water, $206\text{g}$ discard, $0.15\text{g}$ instant starter, $10\text{g}$ salt $\rightarrow \text{totalFlourG} = 603, \text{inoculationPct} \approx 34.87\%$).

---

## 4. Verification

Executed complete workspace test suite sequentially (`npm test -- --runInBand`):

```bash
PASS  lib/__tests__/recipeUtils.test.ts
PASS  lib/__tests__/bulkFermentEngine.test.ts
PASS  lib/__tests__/validationHarness.test.ts
PASS  lib/__tests__/recipeMigration.test.ts
PASS  hooks/__tests__/useBulkFermentTimer.test.ts
PASS  hooks/__tests__/useActiveBakeTimer.test.ts
PASS  components/recipe/__tests__/PhaseCard.test.tsx
PASS  components/bench/__tests__/ActiveBakeSection.test.tsx

Test Suites: 8 passed, 8 total
Tests:       63 passed, 63 total
Snapshots:   0 total
Time:        7.682 s
```

### Confirmed Consumer Outputs:
1. **Recipe Deck Card (`RecipeDeck.tsx`)**: Displays `Starter: 35%` (`Math.round(34.87%)`).
2. **Bulk Fermentation Engine (`bulkFermentEngine.ts`)**: Inoculation percentage $34.87\%$ maps to the $30\%$ bucket ($\ge 25\%$), predicting a 3.5-hour bulk ferment at $75^\circ\text{F}$.
3. **Recipe Deltas (`recipeDiff.ts`)**: Calculates accurate relative inoculation deltas between master recipes and iterations.
