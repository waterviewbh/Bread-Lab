# Session: Diagnostic Review Persistence for a Flat-Cache Bake

**Date:** 2026-11-19
**Status:** Focused persistence, handoff, and NLA iteration tests passed; device review, production outcome, and synchronization remain unverified.

## Problem

Diagnostic repeatedly showed the August 14, 2026 `Test Loaf #2` bake (ID `1786703077164`) as unrated. The production row had `outcome = {}`. Its recipe row existed in production but had a different user and device owner and was absent from Recipe Builder. Separately, tapping **Review & Log** on a completed Recipe Runner bake opened Diagnostic with `No bakes found to evaluate.` despite passing that bake's ID through navigation. After the handoff change, **Iterate Anyway** could fail first because the selected bake was still in the active cache, then because cloud recipe duplication required an account in an NLA workspace.

## Root Cause

For the flat-cache bake, History loaded the bake into a flat local cache while review persistence searched only an owner-scoped cache; a missing ID returned success without saving. For the completed-bake handoff, Recipe Runner passed `bakeId` to LogHub and Diagnostic, but Diagnostic initially read only flat history and active-bake keys, while completed bakes may reside in owner-scoped history. Conversely, Diagnostic could select an owner-scoped active bake that review persistence could not yet find in either history cache. The iteration handler then always called cloud recipe duplication, which rejects a valid NLA workspace. The ordinary review path does not require a live recipe; iteration does.

## Change

Review persistence accepts an owner-matched bake from the flat cache, rejects unknown or mismatched IDs, awaits the cloud save, verifies the returned outcome fields, and updates the flat cache only after success. Diagnostic now loads owner-scoped history, owner-matched flat history, and owner-scoped active bakes. It deduplicates by bake ID and selects the requested `bakeId` before default selection. If the requested bake is absent or foreign-owned, it displays a specific unavailable-bake state instead of selecting another bake or showing the generic empty state. Review persistence now also accepts an owner-matched active bake whose phases are all complete. After a verified review save, it writes that bake and its outcome to owner-scoped history before removing the active copy; a failed save retains the active copy for retry. The iteration handler creates a new local recipe ID from the source recipe's phases for NLA and skips cloud duplication and upsert. Account iteration continues through its existing cloud path. Bake history, phases, observations, and recipe ownership are preserved.

## Verification

- `pnpm.cmd --dir artifacts/sourdough test -- --runInBand lib/__tests__/diagnosticReviewPersistence.test.ts` — original persistence suite: 1 suite, 4 tests passed.
- `pnpm.cmd exec jest components/log/__tests__/diagnosticHandoff.test.tsx lib/__tests__/diagnosticReviewPersistence.test.ts --runInBand --silent` from `artifacts/sourdough` — 2 suites, 8 tests passed. New tests cover requested-ID selection from owner-scoped history, owner-matched flat-cache review, active-bake timing, and a foreign-owned requested bake's failure state. The persistence suite covers cloud verification and preserving flat-cache bake data.
- `pnpm.cmd exec jest lib/__tests__/diagnosticReviewPersistence.test.ts components/log/__tests__/diagnosticHandoff.test.tsx --runInBand --silent` from `artifacts/sourdough` — 2 suites, 11 tests passed after the active-bake persistence fix. New cases cover promotion into history after verified save, retention after cloud failure, and rejection of foreign-owned or incomplete active bakes.
- `pnpm.cmd exec jest components/log/__tests__/diagnosticHandoff.test.tsx lib/__tests__/diagnosticReviewPersistence.test.ts --runInBand --silent` from `artifacts/sourdough` — 2 suites, 12 tests passed after the NLA iteration fix. The added UI test verifies local recipe creation with parent and phases and no cloud duplication or upsert.
- `git diff --check` — passed after the NLA iteration change.
- `pnpm.cmd --dir artifacts/sourdough typecheck` — failed with project-wide errors; no clean type-check claim. A later `pnpm.cmd exec tsc -p tsconfig.json --noEmit` from `artifacts/sourdough` also failed with project-wide errors.
- No build, deployment, device review, Maestro flow, or production write was run. The affected production bake has not yet been reviewed with the updated app; its cloud outcome and post-sync state remain open. The reported NLA iteration has not been repeated on a device.
