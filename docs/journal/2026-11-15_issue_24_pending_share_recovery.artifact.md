# Session: Issue #24 Pending Share Recovery and Transition Guard

**Date:** November 15, 2026
**Version:** 2.6 (in progress)
**Status:** This focused improvement is verified; parent Issue #24 remains open.

## Problem

An Android shared recipe URL can be staged while offline but cannot yet be fetched into a Candidate. The native success toast said a Candidate had been added, and a failed ingestion replaced the visible saved Candidate list with an error or pending state. A workspace transition could otherwise overlook the native staging queue.

## Root Cause

Native staging is separate from AsyncStorage Candidate records. URL extraction needs network access, and `loadCandidates()` rejects when extraction fails. The Candidate screen treated that rejection as an empty list. The native receiver confirmed staging with wording that implied extraction was complete.

## Change

- The transition coordinator refuses both NLA Import and Proceed Without Importing while a native share remains staged. It checks again after outgoing sync and before local cleanup; a verified interrupted import retains its NLA source for retry.
- The Candidate screen shows a pending-share notice and Retry control **above** saved Candidates. A workspace-validated saved-only read keeps existing cards visible during a failed URL fetch.
- Expected offline extraction failure no longer raises repeated development error overlays. The native URL toast now says: “Recipe link saved. Open Bread Lab when online to process it.” The native receiver source was explicitly added to Git because the Android directory is otherwise ignored.
- A successful fetch uses the staged share ID, verifies persistence, then acknowledges native staging, so retry does not create a duplicate.

## Verification

- Baker-run NLA device checks: a plain-text share produced one Candidate, still one after Metro reload. An offline URL stayed staged; restoring access and refocusing or tapping Retry produced one Candidate without duplication. With three saved Candidates and another URL pending offline, the screen displayed the pending notice plus all three saved cards. Both **Import & Proceed** and **Proceed Without Importing** refused with “a shared recipe is still pending”; NLA still showed three saved Candidates and one pending share. After access returned, four saved Candidates appeared with no repeats. The earlier Rustic Candidate remained visible among the saved cards. The active Feed was present; no completed sign-in was tested.
- `pnpm.cmd exec jest --runInBand --silent lib/__tests__/candidateWorkspaceIntegrity.test.ts lib/__tests__/candidateShareFlow.test.ts lib/__tests__/transitionCoordinator.test.ts components/lab/__tests__/labHub.workspace.test.tsx` — 3 suites passed, 1 suite failed on a LabHub test timing error; 86 tests passed, 1 failed. The LabHub suite rerun alone passed 2/2 tests. Earlier focused transition run passed 3 suites, 70/70 tests.
- `git diff --check` and `git diff --cached --check` passed. IDE analysis found no diagnostics in the edited Candidate screen and storage files.
- The installed Android client still had the old native toast; the new toast needs a rebuilt client. The full native integration is not yet reproducible from a fresh checkout because related generated Android files remain Git ignored. No Maestro flow ran. A completed NLA-to-account transition after share processing remains outside this focused proof.
