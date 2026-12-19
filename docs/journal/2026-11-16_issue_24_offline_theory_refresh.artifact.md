# Session: Issue #24 Offline Theory Refresh Preservation

**Date:** 2026-11-16
**Status:** Focused code tests passed; device and remote recovery remain open. Parent Issue #24 remains open.

## Problem

The baker reported that Pasted Recipe 04 promoted into a local Theory while Luke's account was offline, then disappeared after connectivity returned and the app lost and regained focus. The Candidate did not return, and the baker found no Supabase row. Logcat recorded a remote `loadAll` failure while offline. This is a critical observed data-loss outcome; the exact on-device storage sequence was not captured.

## Root Cause

Current source confirmed that `recipeStorage.loadAll` treats the remote Recipe list as the entire account cache on a successful refresh. It overwrote the scoped local Recipe key with the mapped remote list. A locally promoted Theory without a confirmed remote row could be omitted and erased. The local list was read before the network request, so a Theory appended while that request was in flight could also be erased.

## Change

`loadAll` now re-reads the account Recipe store inside its existing storage mutex before writing remote results. It carries forward local, explicitly account-owned promoted Theories whose Candidate lineage is absent remotely, excluding intentional deletion tombstones. A remote row with conflicting owner or lineage blocks replacement. A failed or malformed local read stops the overwrite. This is a narrow preservation correction; it does not infer ownership for legacy or ownerless data and does not claim to restore the baker's already disappeared record.

## Verification

- `pnpm.cmd exec jest --runInBand --silent lib/__tests__/ownerScopedStorage.test.ts components/recipe/candidatePromotionRetry.test.tsx` — exit 0; 2 suites, 17 tests passed. The repository-path tests cover a remote list missing the local Theory and a Theory committed while refresh is in flight. Existing controller tests cover the promotion failure boundaries and retry.
- No emulator, app-data, deployed Supabase, or Maestro action was taken. The source correction has not been retested on the baker's device. Remote retry and the separate History/sign-out timing observations remain unverified.
