# Issue #64 Recipe Iteration Name Display — Version 2.6.1

## Problem
Recipe Builder Edit and the active Recipe Runner showed a recipe's base name without its iteration label, making recipes such as Bayside 20 v3 hard to distinguish.

## Root Cause
The Edit Name field used `editingRecipe.name`, and the Runner header used `bake.recipeName`. Neither display composed the recipe's existing `versionLabel` into the visible name.

## Change
Added a shared display helper that appends the stored `versionLabel` unless the name already ends with that suffix. Edit shows the composed name in its existing Name field and removes the displayed suffix before updating the canonical name. Runner obtains the label from the recipe whose ID matches `bake.recipeId`; the bake's stored name remains its base name. Runner Setup had no recipe identity display and was unchanged. No version assignment or recipe schema changed.

## Verification
The focused helper suite passed 8 tests. Delta-2 component tests passed 5 tests. Delta-3 screen tests rendered the actual RecipeScreen, verified Runner's recipe-ID lookup, and verified that Edit's save handler passed the base name and unchanged `versionLabel` separately to `writeRecipesLocal`. The final combined command from `artifacts/sourdough`, `pnpm.cmd exec jest components/recipe/__tests__/RecipeIdentityScreen.test.tsx components/recipe/__tests__/RecipeIdentityWorkflow.test.tsx --runInBand`, passed 7 tests across 2 suites. Storage writes and remote persistence were mocked; no device or Maestro run was performed. Issue #64 status was not changed.
