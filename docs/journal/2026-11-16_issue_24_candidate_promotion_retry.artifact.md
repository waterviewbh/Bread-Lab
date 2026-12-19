# Session: Issue #24 Candidate Promotion Retry and Lineage

**Date:** 2026-11-16
**Status:** Focused source and Jest verification passed; parent Issue #24 remains open.

## Problem

Candidate Review could create a fresh Theory ID on every retry. Remote upsert and Candidate removal errors were logged while the UI reported success. A retry could leave two Theories, and no durable Candidate-to-Theory lineage identified the source.

## Root Cause

`CandidateReviewController.handlePromote` generated a new UUID before each local append. `appendRecipeLocal` always prepended, and remote Recipe hydration discarded provenance from `recipe_data`. Cleanup was unverified. The transition inventory counted Candidate and Recipe stores, but could not repair this promotion lifecycle.

## Change

- Promotion uses the Candidate ID as its stable Theory ID and embeds `sourceCandidateId` in Recipe provenance. The Recipe append boundary accepts an existing ID only with matching owner and lineage, and rejects a second Theory for the same Candidate. Promotion reads back the local write. Existing unreadable Recipe storage blocks promotion without replacement.
- The controller reuses the persisted Theory on retry. Authenticated promotion upserts that same ID and provenance, then reads the remote Recipe back with matching owner and lineage. Remote failure or uncertain read-back retains the Candidate. Candidate removal is checked by read-back and its failure is surfaced; success is reported only after cleanup.
- The remote Recipe mapper and ordinary remote hydration preserve provenance. No legacy or ownerless Candidate is assigned an owner by this change.

## Verification

- `pnpm.cmd exec jest --runInBand --silent components/recipe/candidatePromotionRetry.test.tsx lib/__tests__/candidatePromotion.test.ts lib/__tests__/unassignedMaterialPromotion.test.ts lib/__tests__/transitionCoordinator.test.ts lib/__tests__/nlaTransition.test.ts lib/__tests__/nlaImport.test.ts` — exit 0; 6 suites, 109 tests passed. The new controller-path tests inject local read/write, remote upsert/read-back, and Candidate removal failure, then retry, plus NLA retry. They assert one Theory, stable ID and lineage, and Candidate retention until success.
- Earlier command with just the two existing Candidate suites: exit 0; 2 suites, 10 tests passed. Earlier new-test attempts failed on the test fixture and mock setup; these were corrected before the final green run.
- `pnpm.cmd exec tsc --noEmit --pretty false` — exit 1, 176 diagnostics before the final test typing correction. Two diagnostics were in the new test's mock spread signature and were corrected; the project's existing type diagnostics remain. A clean type-check is not claimed.
- No emulator, deployed Supabase, or Maestro run. The existing transition tests exercise the Import, Proceed Without Importing, Cancel, sign-out, and recovery code paths with mocks; they do not prove a full account cycle or remote persistence on a device.

## Remaining Issue #24 work

The per-store matrix still lists account Candidate continuity, legacy global Candidate disposition, complete #88/#90 inventory, deletion intent, and A → NLA → B → NLA → A runtime proof as open. Keep Issue #24 open.
