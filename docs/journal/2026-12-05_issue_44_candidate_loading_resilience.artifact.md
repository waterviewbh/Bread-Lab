# Session: Issue #44 Candidate Loading Resilience (2026-12-05)

Part of the larger Issue #44 work; this entry records the Candidate-loading recovery completed in the 2.7.1 alpha-6 commit (`9b5397b`). It does not mark Issue #44 complete.

## Problem

A native staged-share failure could leave the Candidate list looking empty even when Candidates were already saved. In particular, a share could be verified in AsyncStorage and remain staged for retry when native acknowledgement failed, while the Lab Hub cleared the displayed list. The separate Recipe Candidates screen also cleared its list on ingestion errors.

## Root Cause

`loadCandidates()` already continued to persisted storage when native peek failed. Later ingestion errors still rejected. Lab Hub recovered from extraction failures, but its fallback read did not use the workspace identity captured for the original load; acknowledgement failures had no fallback. The Recipe Candidates screen treated these failures as an empty list. A stale fallback also needed to be prevented from displaying records after a workspace switch.

## Change

A typed acknowledgement error now distinguishes a failed native acknowledgement after a verified Candidate save. Lab Hub and the Recipe Candidates screen read saved Candidates using the captured workspace identity, verify that identity before displaying results, and show an actionable Retry warning when staged work remains pending. Failed storage reads retain an error state rather than showing “All caught up.” Ownership conflicts and stale-workspace failures are not treated as successful loads. The existing staged-share ID keeps retry idempotent; Candidate keys, ownership rules, extraction, and the native bridge were unchanged.

## Verification

`pnpm.cmd exec jest lib/__tests__/candidateWorkspaceIntegrity.test.ts components/lab/__tests__/labHub.workspace.test.tsx components/recipe/__tests__/RecipeCandidatesSubcard.test.tsx --runInBand --silent`: 3 suites, 55 tests passed. After the final typed-error assertion, `pnpm.cmd exec jest lib/__tests__/candidateWorkspaceIntegrity.test.ts --runInBand --silent`: 45 tests passed. Coverage includes missing native peek, acknowledgement after save, retry without a duplicate, storage-read failure, warning and empty-state behavior, and an older fallback completing after a workspace switch. `git diff --check` passed before the alpha-6 commit.

`pnpm.cmd exec tsc -p tsconfig.json --noEmit --pretty false` still failed with 173 diagnostics outside the changed files; the count was unchanged between the two runs in this session. No Android build or device verification was run under the assignment's build restriction. A rebuilt binary and device exercise of native availability, saved Candidate display, and retry remain open. The broader Issue #44 acceptance criteria were not evaluated here.
