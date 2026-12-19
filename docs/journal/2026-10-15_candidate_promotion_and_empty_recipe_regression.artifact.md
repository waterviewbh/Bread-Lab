# Session Journal: Candidate Promotion & Empty Recipe Duplication Regression Fix (2026-10-15)

## 🛑 Problem
Promoting a candidate resulted in two recipes appearing in the Recipe Builder list with the same name: one correct promoted recipe containing the expected ingredients and instructions, and one empty side-effect recipe with 0% hydration, 20% starter, and no phases.

## 🔬 Root Cause
1. **Unvalidated Recipe Saves:** Ordinary recipe saves in [labHub.tsx](file:///E:/Bread-Lab/artifacts/sourdough/components/lab/labHub.tsx) (`handleSaveRecipe`) lacked validation requiring a non-empty recipe name (`name: ""`, `phases: []`), allowing empty draft placeholder records to be persisted.
2. **Missing Storage Self-Healing Filters:** Local storage and retrieval helpers (`loadAll`, `writeRecipesLocal`, `appendRecipeLocal` in [recipeStorage.ts](file:///E:/Bread-Lab/artifacts/sourdough/lib/recipeStorage.ts)) did not defensively filter out uninitialized or blank placeholder records.

## 🛠️ Change
1. **Name Validation (`labHub.tsx`):** Added strict name validation to `handleSaveRecipe` blocking saves of empty recipe drafts.
2. **Storage Self-Healing (`recipeStorage.ts`):** Implemented defensive filtering across `loadAll`, `writeRecipesLocal`, and `appendRecipeLocal` to automatically strip empty/default records (`name` blank and `phases` empty).
3. **Automated Regression Testing (`unassignedMaterialPromotion.test.ts`):** Added test case #6 verifying that candidate promotion creates exactly one valid recipe and filters out empty side-effect placeholder records.

## ✅ Verification
- Executed Jest test suites including [unassignedMaterialPromotion.test.ts](file:///E:/Bread-Lab/artifacts/sourdough/lib/__tests__/unassignedMaterialPromotion.test.ts), [candidatePromotion.test.ts](file:///E:/Bread-Lab/artifacts/sourdough/lib/__tests__/candidatePromotion.test.ts), [phaseSortingRegression.test.ts](file:///E:/Bread-Lab/artifacts/sourdough/lib/__tests__/phaseSortingRegression.test.ts), and [recipeImport.test.ts](file:///E:/Bread-Lab/artifacts/sourdough/lib/__tests__/recipeImport.test.ts). All 27 tests passed successfully (`PASS`).
