# Session Journal: Isolated Bulk Estimators for Concurrent Bakes
**Date**: 2026-09-19

## Summary
Achieved full data isolation for the Bulk Ferment Estimator across concurrent active bakes. This session transitioned the estimator from a global standalone tool into a per-bake persistent feature, integrated directly into the Recipe Runner UI.

## Tasks Accomplished
- **Contextual Isolation**: Implemented `BulkEstimatorState` persistence within the `ActiveBake` model. Each loaf (Bake #1 vs. Bake #2) now maintains its own unique ingredients, baseline temperature, and volume settings.
- **Eager Recipe Seeding**: Integrated automatic recipe parsing at bake start. The app now pre-fills the estimator formula by scanning ingredient text for flour, water, starter, and yeast quantities.
- **Direct Interaction Model**: Moved the **Starting Volume** and **Initial Dough Temp** inputs directly onto the active Bulk Fermentation phase card. This allows bakers to trigger predictions without navigating into a modal.
- **Intelligent Yeast Detection**: Refined the parsing logic to automatically identify the yeast type (Instant, Active Dry, or Wild) from mixing phases, adjusting the PD engine's biological priors accordingly.
- **UI Resilience**:
    - Fixed a critical `TypeError` on the Bench tab caused by legacy data format collisions.
    - Resolved a layout clipping issue in the `ReadingModal` by implementing a sticky footer for the "Save Reading" action.
    - Hardened the `recipeStorage.ts` layer with unified migration and defensive initialization.

## Obstacles Overcome
- **Reference Errors**: Identified and fixed missing utility imports in `recipeStorage.ts` that were causing "loadAll remote failed" errors when switching tabs.
- **Data Collision**: Discovered that older bakes with string-based ingredient fields were causing crashes in the new array-based UI. Implemented a auto-migration shim in the storage layer.
- **Keyboard Clipping**: Addressed a semi-regular UI failure where the primary action button was obscured by the keyboard or system home indicator on various Android viewports.

## Next Steps
- [ ] Monitor the accuracy of the auto-parsed weights across complex multi-addition recipes.
- [ ] Evaluate if "Other Hydrators" (Milk, etc.) should be explicitly editable in the main phase card or remain in the advanced Settings modal.

---

> [!TIP]
> **UX Insight**: By bringing initial conditions (Temp/Volume) to the main screen, we've reduced the "tap cost" of starting a tracked bulk fermentation from 4 taps to 1.
