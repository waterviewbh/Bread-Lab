# Session Journal: Recipe Runner vs. Recipe Builder Phase Order Regression Fix (2026-10-15)

## 🛑 Problem
When duplicating and iterating recipes (e.g., duplicating "The Easiest Loaf of Bread You'll Ever Bake"), Recipe Builder displayed phases in the expected canonical chronological order with Unassigned Material ninth (last), whereas Recipe Runner presented them in an incorrect raw/unsorted array order (with Unassigned Material first and Baking third).

## 🔬 Root Cause
Recipe Builder explicitly normalized and sorted phases upon loading/editing using `sortRecipePhases`. However, Recipe Runner and recipe storage loaders (`startBake`, `handleStartBakeWithRecipe`, and `loadAll` in `recipeStorage.ts`) consumed stored `recipe.phases` or `bake.phases` raw and unsorted as originally persisted (e.g. from `api.recipes.duplicate`).

## 🛠️ Change
1. **Runner Initialization Sorting**: Updated `startBake` in [recipe.tsx](file:///E:/Bread-Lab/artifacts/sourdough/app/(tabs)/recipe.tsx) and `handleStartBakeWithRecipe` in [ActiveBakeSection.tsx](file:///E:/Bread-Lab/artifacts/sourdough/components/bench/ActiveBakeSection.tsx) to sort recipe phases using `sortRecipePhases(...)` before starting a bake.
2. **Storage Layer Self-Healing Sorting**: Updated `loadAll` in [recipeStorage.ts](file:///E:/Bread-Lab/artifacts/sourdough/lib/recipeStorage.ts) to automatically sort phases via `sortRecipePhases` when loading local bakes, mapping API recipes, and mapping API active bakes.
3. **Regression Tests**: Added a dedicated test suite in [phaseSortingRegression.test.ts](file:///E:/Bread-Lab/artifacts/sourdough/lib/__tests__/phaseSortingRegression.test.ts) covering a 9-phase recipe with all phases in arbitrary/unsorted order and asserting correct canonical sorting (Baking last among canonical phases, Unassigned Material ninth).

## ✅ Verification
- Ran Jest unit test suite including [phaseSortingRegression.test.ts](file:///E:/Bread-Lab/artifacts/sourdough/lib/__tests__/phaseSortingRegression.test.ts), [recipeUtils.test.ts](file:///E:/Bread-Lab/artifacts/sourdough/lib/__tests__/recipeUtils.test.ts), [recipeCanonical.test.ts](file:///E:/Bread-Lab/artifacts/sourdough/lib/__tests__/recipeCanonical.test.ts), and [recipeImport.test.ts](file:///E:/Bread-Lab/artifacts/sourdough/lib/__tests__/recipeImport.test.ts) (44/44 tests passed successfully).
- Verified that both Recipe Builder and Recipe Runner consistently produce identical canonical phase orders across duplicated, imported, and existing recipes.
