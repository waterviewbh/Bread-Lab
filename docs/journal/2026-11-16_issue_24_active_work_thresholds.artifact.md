# Session: Issue #24 Active Work Transition Thresholds

**Date:** 2026-11-16
**Status:** Focused source and Jest verification complete; parent Issue #24 remains open.

## Problem

The agreed rule is that neither an unfinished Bake nor an unfinished Feed crosses an offline/account transition. Both require an informative warning. The source session remains recoverable if transition or sign-out fails. Existing same-device remote active Bake rows are removed only after exact owner and device checks and remote absence verification.

## Root Cause

Account sign-out synchronized active Bakes as in-progress remote rows. Its warning inspected only active Feed, and local cleanup preceded independent Supabase sign-out confirmation. Account quarantine could later restore active Bake rows. A fire-and-forget Bake upsert could race with sign-out reconciliation. On NLA departure, a failed credential write after purge could discard active work before the transition completed.

## Change

- The migration engine excludes active Bake from outgoing upload. The coordinator warns for either active type and retains the local original until departure is verified.
- Account sign-out uses a durable phase marker. It queries remote active Bakes by the exact account and this device, checks returned owner and device, deletes each, and confirms absence. Only then does it verify remote sign-out, quarantine finished data, remove local active Bake and Feed, clear credentials, and clear the marker. Recovery resumes the recorded phase after interruption.
- Account quarantine no longer revives active Bakes. Ordinary remote restoration requires the same device as well as the same owner and a started phase.
- Active Bake remote upserts share the transition mutex and reject stale workspace ownership, preventing a late write after reconciliation.
- NLA departure snapshots active Feed and Bake bytes before purge. A failed credential activation restores them. Startup recovery finishes a journaled purge, restores unfinished work into NLA, and verifies credential removal before clearing the snapshot.
- The warning copy explains that unfinished work will not carry into the next workspace after a successful transition.

## Verification

- `npx.cmd jest --runInBand --silent --testTimeout=15000 lib/__tests__/activeFeedTransition.test.ts lib/__tests__/transitionCoordinator.test.ts lib/__tests__/bulletproofImport.test.ts lib/__tests__/ownerScopedStorage.test.ts lib/__tests__/nlaTransition.test.ts lib/__tests__/nlaImport.test.ts components/__tests__/AuthModal.nla.test.tsx components/__tests__/AuthModal.workspaceChanged.test.tsx lib/__tests__/bakeLifecycle.test.ts components/log/__tests__/log.identity.test.tsx` — **10 suites, 222 tests passed**. This includes remote row owner/device refusal, sign-out retry, local preservation, and an in-flight upsert race.
- `pnpm.cmd exec tsc --noEmit --pretty false` — exit 1 with **174 project diagnostics**. No diagnostic points to the changed transition, migration, or warning lines.
- No emulator, Supabase, or Maestro run was performed. No user app data was modified. Existing remote rows on other devices or without verified owner/device provenance are not deleted.

## Remaining Issue #24 work

The full #88/#90 per-store accounting, Candidate promotion lineage, Feed key unification, deletion queue and ID-map retry proof, and A → NLA → B → NLA → A device/Supabase acceptance remain open. Older local active Bake copies from a pre-marker sign-out cannot be classified as stale from storage alone. Keep Issue #24 open.
