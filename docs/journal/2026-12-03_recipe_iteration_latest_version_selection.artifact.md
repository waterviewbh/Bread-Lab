# Recipe Iteration Latest-Version Selection — Version 2.7.0

## Problem
The Recipe Builder successfully saved version 8 of “Discard English Muffins,” but Recipe Runner continued to present version 7 as the latest iteration. The persisted records existed; this was a selection and ordering defect rather than a failed save.

## Root Cause
The recipe API exposes the database `created_at` timestamp as `createdAt`, and the picker/deck used that timestamp to infer which iteration was newest. In the affected production records, v8 had been created approximately 212 ms before v7, so descending creation-time order incorrectly placed v7 ahead of v8. A second state issue compounded this: `RecipeDeck` retained its `activeRecipeId` in component state and did not move to a newly added latest iteration while the deck remained mounted.

## Change
Added `sortRecipeIterationsNewestFirst` in `recipeCanonical.ts`. It orders explicitly numbered recipe versions by their numeric version sequence, normalizes legacy `v1.x` display labels through the existing version-label helper, and uses creation time plus ID as deterministic tie-breakers for unnumbered copies or equal version numbers. `RecipePickerModal` now uses this canonical ordering instead of sorting by `createdAt`.

Updated `RecipeDeck` to synchronize its active selection when the latest recipe ID changes. This makes a newly saved version become the selected latest iteration without continuously overriding a baker's manual selection when the latest ID has not changed.

Added regression coverage for timestamps that contradict version labels (including legacy version labels and an unnumbered copy) and for a new v8 arriving while the deck is already mounted with v7 selected.

Committed and pushed to `the-bakers-bench` as `4a913af7d7f22b6a802f6a4cb4f512e9e0edd26d`. No production database rows or schema were changed.

## Verification
The changed files were re-fetched from the pushed branch and inspected to confirm the implementation and regression tests were present. Jest was not run in this environment; the tests are added but remain execution-unverified. No GitHub Actions run was observed. The push automatically triggered a Vercel preview build, which was still in the BUILDING state at the last status check; that preview build is not evidence of production release or device verification.

The production record timestamps and version labels were inspected read-only to confirm the ordering contradiction. No production data was modified.
