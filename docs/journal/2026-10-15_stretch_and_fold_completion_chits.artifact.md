# Session Journal: Stretching & Folding Completion Chits & Version 2.5.5 Updates
**Date**: 2026-10-15
**Version**: 2.5.5

## Summary
Investigated and resolved recipe card UX issues regarding Stretching & Folding completion dots, implemented canonical formulation comparison and lineage version matching, established independent Master duplication, and resolved PostgREST schema cache duplication errors (`PGRST202`).

## Key Elements

### a) Problem
- Stretching & folding completion dots did not appear on completed recipe cards.
- Iterated recipe cards were cluttered with redundant status banners (`BENCH FORMULATION PENDING`, `Unadjusted Duplicate`, tuning CTAs).
- Duplicating recipes incorrectly joined original master recipe stacks.
- Remote RPC duplication caused `PGRST202` schema cache errors due to unapplied remote migrations.

### b) Root Cause
- **Missing Fold Tracker in Completed Phases**: Completed phases rendered via `DonePhaseCard`, which lacked the fold tracker UI present only in `ActivePhaseCard`.
- **Card UX Clutter**: Unadjusted iteration states exposed internal engineering flags and static tuning CTAs.
- **Lineage Stack Coupling**: The database `duplicate_recipe` RPC set `parent_recipe_id = target_id`, nesting duplicates under the parent stack.
- **PostgREST Schema Cache Mismatch**: The updated RPC signature with `make_independent` had not been executed against the remote/live Supabase instance.

### c) Change
- **Card UX**: Streamlined `RecipeDeck.tsx` by removing redundant pending banners/badges and replacing them with dynamic lineage-based version matching (`Matches Earlier Version: [label]`) using canonical recipe content comparison ([recipeCanonical.ts](file:///E:/Bread-Lab/artifacts/sourdough/lib/recipeCanonical.ts)).
- **Independent Duplication**: Refactored `api.recipes.duplicate` to perform direct Supabase table select + insert operations supporting `makeIndependent` (`parent_recipe_id = null`), bypassing PostgREST RPC cache issues entirely while creating standalone Master stacks.

### d) Verification
- Added robust unit test suite in [recipeCanonical.test.ts](file:///E:/Bread-Lab/artifacts/sourdough/lib/__tests__/recipeCanonical.test.ts) covering canonical equality and lineage version matching (6/6 tests passed).
- Verified stability across test suites (`recipeMigration.test.ts`, `candidateIsolation.test.ts`).
