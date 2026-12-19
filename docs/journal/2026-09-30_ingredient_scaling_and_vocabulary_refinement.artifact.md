# Session Journal: Ingredient Scaling Architecture & Vocabulary Refinement
**Date**: 2026-09-30
**Version**: 2.5.3
**GitHub Issue**: #59 ("Some ingredients don't scale")

> [!IMPORTANT]
> **MVP Scope Record:**
> Both requirements—**grammatical correctness across unit forms** and **fraction-preserving output**—exceeded the original narrow scope of GitHub issue #59 ("Some ingredients don't scale"). However, we explicitly considered both to be part of the minimum viable product of the ingredient-scaling feature, because knowingly shipping awkward grammar (e.g. `1 lbs`) or needlessly converting familiar recipe fractions into decimals (`1/2 cup` $\rightarrow$ `0.5 cup`) would leave the new scaling behavior incomplete.

---

## 1. Problem
- **Unscaled Ingredients**: Non-mass or count-based ingredients such as eggs (`1 egg`, `2 large eggs`) and butter in kitchen volume or count units (`1 stick butter`, `2 tbsp butter`, `1/2 cup butter`) did not scale when bakers adjusted yield scale multipliers ($0.5\times$ to $3\times$) in the Recipe Runner tracker.
- **Instruction Scaling Risk**: In `PhaseCard.tsx`, instruction lines were passing through `scalePhaseText()` with the active `scaleMultiplier`, posing a risk of accidentally scaling process parameters such as rest times, temperatures, or fold counts.
- **Decimal Pollution of Recipe Fractions**: Scaling fractional ingredients (e.g. `1/2 cup` $\times 2$, `1/4 tsp` $\times 2$, `¾ cup` $\times 2$) converted familiar recipe fractions into arbitrary floating-point decimals (`0.5`, `1.5`), altering conventional baking recipe notation.
- **Grammatical Inelegance**: Unit transitions at integer boundaries were inconsistent (e.g. `2 lbs` $\times 0.5$ produced `1 lbs` instead of `1 lb`).

---

## 2. Root Cause
- **Narrow Regex Pattern**: `scalePhaseText()` in `lib/recipeUtils.ts` relied on a regex (`MASS_VOLUME_RE`) that only matched numeric values followed by strict metric mass/volume suffixes `(g|kg|ml|l|oz|lbs)`. Egg counts, kitchen units (`stick`, `tbsp`, `cup`, `pinch`), slash fractions (`1/2`), and unicode fractions (`½`) were omitted from unit matching.
- **UI Boundary Leak**: In `components/recipe/PhaseCard.tsx`, `PendingPhaseCard`, `DonePhaseCard`, and `ActivePhaseCard` mapped over `visibleInstructions` passing `scaleMultiplier={scaleMultiplier}` to `CheckRow`, forcing instruction lines through `scalePhaseText()`.
- **Missing Fraction Preserver**: The scaling function converted parsed quantities directly to floats and formatted them with `parseFloat(scaled.toFixed(1)).toString()`, destroying fraction representation.
- **Incomplete Pluralization Dictionary**: Singular forms for unit abbreviations (e.g. `lbs` $\rightarrow$ `lb`) were missing, and pluralization did not distinguish proper fractions ($\le 1$) from mixed numbers ($> 1$).

---

## 3. Change

### UI Boundary Refactor ([PhaseCard.tsx](file:///E:/Bread-Lab/artifacts/sourdough/components/recipe/PhaseCard.tsx))
- Updated `PendingPhaseCard`, `DonePhaseCard`, and `ActivePhaseCard` to pass `scaleMultiplier={1}` for all `visibleInstructions`, enforcing that instruction lines are never scaled by yield multipliers.
- Reverted an unrelated comment change in `PhaseCard.tsx` back to `/* Dev Team Note: Fixed at 4 circles until dynamic fold spec is finalized */`.

### Centralized Ingredient Unit Vocabulary & Pluralization ([recipeUtils.ts](file:///E:/Bread-Lab/artifacts/sourdough/lib/recipeUtils.ts))
- Centralized `PLURALIZABLE_UNITS` covering imperial mass (`lb` $\leftrightarrow$ `lbs`, `pound` $\leftrightarrow$ `pounds`, `ounce` $\leftrightarrow$ `ounces`), item counts (`egg`, `large egg`, `yolk`, `white`), fat/dairy (`stick`, `slice`), kitchen volume (`cup`, `tablespoon`, `teaspoon`, `pinch`, `dash`, `clove`), and full word mass units (`gram`, `kilogram`, `milliliter`, `liter`).
- Fixed metric abbreviations (`g`, `kg`, `ml`, `l`, `oz`, `tbsp`, `tsp`) remain unchanging.
- Units transition to singular when scaled quantity $\le 1$ for proper fractions or integer 1 (`2 lbs` $\times 0.5 \rightarrow$ `1 lb`, `2 pounds` $\times 0.5 \rightarrow$ `1 pound`), and plural when $> 1$ or mixed numbers (`1 lb` $\times 2 \rightarrow$ `2 lbs`, `1 1/4 cups` $\times 2 \rightarrow$ `2 1/2 cups`).

### Fraction-Preserving Formatting ([recipeUtils.ts](file:///E:/Bread-Lab/artifacts/sourdough/lib/recipeUtils.ts))
- Implemented `parseQuantityInfo` and `formatQuantity`:
  - Fractional inputs (`1/3`, `3/4`, `½`, `¾`) scale into proper fractions (`1/2`, `3/8`), mixed numbers (`1 1/2`, `2 1/2`), or whole numbers (`1`).
  - Unrepresentable fraction fallback: if a fractional result cannot be mapped to a standard kitchen fraction ($\text{halves}, \text{thirds}, \text{quarters}, \text{sixths}, \text{eighths}$), e.g. `1/3 cup` $\times 1.25 = 0.4166...$, it falls back cleanly to a rounded decimal: `0.42 cups`.
  - Decimal inputs (`0.5 cup`) remain on the normal numeric path (`0.5 cup` $\times 2 \rightarrow$ `1 cup`).

### Unicode Escape Standardization ([recipeUtils.ts](file:///E:/Bread-Lab/artifacts/sourdough/lib/recipeUtils.ts) & [recipeUtils.test.ts](file:///E:/Bread-Lab/artifacts/sourdough/lib/__tests__/recipeUtils.test.ts))
- Replaced all raw unicode fraction literals in source tables, regexes, comments, and tests with explicit JS Unicode escape sequences (`\u00BD` for `½`, `\u2153` for `⅓`, `\u2154` for `⅔`, `\u00BC` for `¼`, `\u00BE` for `¾`, `\u2158` for `⅘`, `\u215C` for `⅜`, `\u215D` for `⅝`, etc.), eliminating codepage rendering artifacts (`┬╜`, `Γàô`).

---

## 4. Verification

Executed full Jest test suite across the project:

```bash
Test Suites: 8 passed, 8 total
Tests:       60 passed, 60 total
Snapshots:   0 total
Time:        7.759 s
```

### Edge-Case Regression Tests Verified:
1. **Representable Fraction Scaling:** `1/3 cup` $\times 1.5 \rightarrow$ `1/2 cup`
2. **Decimal Input Path:** `0.5 cup` $\times 2 \rightarrow$ `1 cup`
3. **Fraction Scaling Down to Proper Fraction:** `3/4 cup` $\times 0.5 \rightarrow$ `3/8 cup`
4. **Fraction Scaling Down to Whole Number:** `2 1/2 tbsp` $\times 0.4 \rightarrow$ `1 tbsp`
5. **Fraction Scaling into Mixed Number:** `1 1/4 cups` $\times 2 \rightarrow$ `2 1/2 cups`
6. **Unicode Fraction Scaling Down:** `\u00BE cup` ($\frac{3}{4}$) $\times 0.5 \rightarrow$ `\u215C cup` ($\frac{3}{8}$)
7. **Unicode Fraction to Whole Number:** `\u00BD cup` ($\frac{1}{2}$) $\times 2 \rightarrow$ `1 cup`
8. **Explicit Fraction Singular/Plural:** `3/4 cup` $\times 0.5 \rightarrow$ `3/8 cup`, `3/4 cup` $\times 2 \rightarrow$ `1 1/2 cups`, `\u00BE cup` $\times 0.5 \rightarrow$ `\u215C cup`, `\u00BE cup` $\times 2 \rightarrow$ `1\u00BD cups`
9. **Pluralization at Integer Boundary:** `1 lb` $\times 2 \rightarrow$ `2 lbs`, `2 lbs` $\times 0.5 \rightarrow$ `1 lb`, `1 pound` $\times 2 \rightarrow$ `2 pounds`, `2 pounds` $\times 0.5 \rightarrow$ `1 pound`
10. **Unchanging Abbreviations:** `2 oz` $\times 0.5 \rightarrow$ `1 oz`, `2 g` $\times 0.5 \rightarrow$ `1 g`, `2 tbsp` $\times 0.5 \rightarrow$ `1 tbsp`, `2 tsp` $\times 0.5 \rightarrow$ `1 tsp`
11. **Instruction Boundary & Unrepresentable Fallback:** `Mix for 10 minutes at 75F` remains unchanged at $2\times$; `1/3 cup` $\times 1.25 \rightarrow$ `0.42 cups`.
12. **Instruction Line in Component Test:** `PendingPhaseCard` instruction line containing ingredient-like text (`Fold in 2 eggs and mix for 3 minutes`) rendered at $2\times$ multiplier $\rightarrow$ **Unchanged**.
13. **Exact Multiplier 1 No-Op:** `scalePhaseText(text, 1)` returns original text unchanged.
