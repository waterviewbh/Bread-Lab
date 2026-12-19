# Journal: Maestro Testing Stabilization (2026-09-10)
**Date:** 2026-09-10
**Status:** Paused

## Summary
Focused on stabilizing the `recipe_creation.yaml` Maestro flow. Identified "coordinate drift" and Expo Dev Client quirks as the primary barriers to reliability.

## Activity Log
- **16:15**: Implemented "Passive Launch" strategy to bypass Expo Dev Client onboarding overlays.
- **16:20**: Discovered that Maestro was misidentifying the "Lab" tab vs. the "The Lab" Welcome Hub card. Updated launch subflow to be hub-aware.
- **16:35**: Identified that text-based selectors for placeholders (e.g., `tapOn: "1"`) were fragile. Injected `testID="yield-input"` into `YieldPill.tsx`.
- **16:45**: Encountered JS crashes/app resets during rapid typing. Implemented "Atomic Input" pattern and removed intermediate `hideKeyboard` steps.
- **19:10**: Observed that Maestro was accidentally clicking the 'X' (close) button because the Editor screen was still animating in.
- **19:12**: Applied a **Precision Fix**:
    - Injected `testID`s into `LabHub`, `RecipeBuilderListView`, and `RecipeBuilderEditView`.
    - Updated `recipe_creation.yaml` to use semantic IDs and added `waitForAnimationToEnd` to prevent coordinate drift.
- **19:15**: Paused task per user request.

## Current State
The precision fix is applied but **untested**. A full report and backlog of lessons learned has been added to `docs/research/maestro_testing_status.artifact.md`.
