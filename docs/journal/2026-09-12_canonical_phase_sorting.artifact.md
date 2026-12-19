# Session: Canonical Phase Sorting & Builder Unification (2026-09-12)

Fixed a phase sorting bug where adding an intermediate phase (such as `Cold Retarding`) inside the recipe builders appended the new phase to the end of the collection rather than sorting it in its correct chronological order.

## 🛠️ Infrastructure & Data Lifecycles

### Shared Business Logic Layer
- **Unified Helpers:** Introduced `sortRecipePhases` and `createEmptyPhase` within `recipeUtils.ts` derived from canonical `PHASE_DEFINITIONS`. This prevents individual builders from suffering configuration drift.
- **Array Position Verification:** Added unit test coverage to `recipeUtils.test.ts` to validate proper insertion boundaries of out-of-order phases.

### Component Unification
- **The Lab Builder View:** Updated `handleConfirmPhases` and `onEditRecipe` inside `labHub.tsx` to sort the phases list consistently on configuration change or session initialization.
- **Recipe Tab View:** Refactored duplicate sorting routines within `recipe.tsx` to leverage the central sorting utility.
