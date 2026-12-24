# Session: Completed Bake Handoff and Review Lifecycle

**Date:** 2026-12-22
**Status:** Focused lifecycle and Recipe Runner presentation tests pass; alpha-2 History handoff and review passed device testing, while the presentation correction and delayed cloud reconciliation await device verification.

## Problem

Recipe Runner saved its final-phase result only as an active bake. Its Review & Log action passed the bake ID to Diagnostic, which read History and could not find that record. The Bench completion path already archived to History. Separately, loading an explicitly empty active list treated it as missing local data and allowed remote active-bake recovery.

## Root Cause

The two final-phase handlers used different persistence sequences. `recipe.tsx` called the active-bake writer on completion, while `ActiveBakeSection.tsx` called `archiveBakeWithDiagnostics`. `loadAll()` set `localBakesFound` from array length, losing the distinction between `null` and serialized `[]`.

## Change

`completeBakePhaseHandoff` is the shared final-phase operation used by both handlers. For a completed bake it calls the idempotent History archive, which writes owner-scoped History before removing the active copy. New History records receive `reviewStatus: awaiting_review`. Recipe Runner retains a presentation-only copy for the completion card and Review & Log button. Both review entry buttons use one route contract; Diagnostic retrieves through shared owner-validated History lookup, and its save operation updates the existing record to `reviewed` only after verified persistence.

`loadAll()` now treats a non-null active storage value, including `[]`, as initialized. Remote recovery is skipped for an ID already in local History, before any active write. Active remote upserts also check History under the storage mutex so a delayed write cannot restore a handed-off bake. The owner-scoped History record remains authoritative locally, including while offline.

The November 19 journal's active-bake review model is superseded. Its ownership checks, exact-ID selection, cloud save verification, and failed-save retry principle remain valid.

## Verification

- `pnpm.cmd exec jest lib/__tests__/bakeLifecycle.test.ts components/bench/__tests__/bakeCompletionTransition.test.tsx components/log/__tests__/diagnosticHandoff.test.tsx lib/__tests__/diagnosticReviewPersistence.test.ts --runInBand --silent` from `artifacts/sourdough`: 4 suites, 25 tests passed.
- `pnpm.cmd exec tsc -p tsconfig.json --noEmit --pretty false` from `artifacts/sourdough`: failed with project-wide TypeScript errors. No new error was observed in the edited storage, Recipe Runner, or review route lines; existing errors include History, log, Bench ref typing, and other modules.
- `git diff --check`: passed before the final journal update.

No device, Maestro, build, or production cloud write was run. Automatic retry of a failed completed-bake cloud upsert and cross-device reconciliation were not verified. The focused tests establish local offline durability and guard against stale active recovery, not an end-to-end remote synchronization guarantee.

## Alpha-2 Device Follow-up: Recipe Runner Completion Presentation

### Problem

Device testing confirmed that a completed bake reached History and released its active slot, but Recipe Runner immediately displayed the other active bake. The completion card and Review & Log action were inaccessible from Runner.

### Root Cause

`recipe.tsx` retained the completed bake in transient `completedPresentation`, then selected the remaining active bake. Its derived `bake` value chose the selected active bake before the completed presentation. `RecipeRunnerActiveView` therefore received an unfinished bake and did not render its all-done card.

### Change

Recipe Runner now gives the transient completed presentation display priority immediately after handoff. Selecting an active bake through the two-slot selector or tapping New Bake clears that presentation. The active bake ID, timer sources, History handoff, review route, and persistence implementation were not changed. The presentation is not restored after a full screen unmount; History remains the durable review path.

### Verification

- `pnpm.cmd exec jest components/recipe/__tests__/RecipeRunnerCompletionSelection.test.tsx components/recipe/__tests__/RecipeRunnerCompletionSelectionSecondSlot.test.tsx components/recipe/__tests__/RecipeRunnerCompletionReview.test.tsx lib/__tests__/bakeLifecycle.test.ts components/bench/__tests__/bakeCompletionTransition.test.tsx components/log/__tests__/diagnosticHandoff.test.tsx lib/__tests__/diagnosticReviewPersistence.test.ts --runInBand --silent` from `artifacts/sourdough`: 7 suites, 30 tests passed. The two new screen tests exercise both completion slot orders, active storage and History identity, Review & Log routing, active-bake selection, and New Bake dismissal.
- `pnpm.cmd exec tsc -p tsconfig.json --noEmit --pretty false` from `artifacts/sourdough`: failed with 179 project-wide diagnostics; no diagnostics in `recipe.tsx` or the two new tests. The earlier run surfaced missing `completedAt` fields in the new fixtures, which were fixed before this final run. Existing unrelated TypeScript diagnostics remain.
- Device retest of this presentation fix was not run. The previous alpha-2 device test verified the History handoff and review save, not this corrected card selection.

## Alpha-4 Follow-up: Protect the Remaining Active Bake

### Problem

After alpha-3 gave the completed presentation display priority, its header New Bake button still invoked `resetBake()`. The selected `activeBakeId` could identify the other active bake, so confirming the reset could delete that bake.

### Root Cause

The header action used the active-bake reset path regardless of whether `bake` was a transient completed presentation. The reset filtered persistent active bakes by `activeBakeId`, while the displayed completion card belonged to another ID.

### Change

The confirmation prompt now distinguishes a completed presentation from an active bake. Confirming New Bake on the completion card only clears `completedPresentation`; it leaves the active list, selected ID, phase state, and storage untouched. With no completed presentation, the existing Reset action and storage behavior remain intact. The alpha-3 display priority, History ownership, handoff, and review persistence are unchanged.

### Verification

- `pnpm.cmd exec jest components/recipe/__tests__/RecipeRunnerCompletionSelection.test.tsx components/recipe/__tests__/RecipeRunnerCompletionSelectionSecondSlot.test.tsx components/recipe/__tests__/RecipeRunnerCompletionReview.test.tsx lib/__tests__/bakeLifecycle.test.ts components/bench/__tests__/bakeCompletionTransition.test.tsx components/log/__tests__/diagnosticHandoff.test.tsx lib/__tests__/diagnosticReviewPersistence.test.ts --runInBand --silent` from `artifacts/sourdough`: 7 suites, 30 tests passed. The parent-screen tests cover both slot orders, exact-ID review routing, active selection, completed-presentation New Bake with no active-storage write, and ordinary active-bake reset.
- `pnpm.cmd exec tsc -p tsconfig.json --noEmit --pretty false` from `artifacts/sourdough`: failed with the same 179 project-wide diagnostics observed before alpha-4; none points to the changed Recipe Runner screen or tests.
- Device execution of the alpha-4 New Bake protection was not run.
## Alpha-5 Investigation: Completion Presentation Disappearance

### Problem

A device report says Recipe Runner shows remaining bake B immediately after bake A's final-phase handoff, hiding A's completion card. This investigation sought the specific transition that replaces A.

### Root Cause

Not established. Current source gives `completedPresentation` priority over `activeBakeId`. The selector has no effect that selects a bake automatically; its callback runs from a press. The real-component reproduction did not show the reported automatic switch.

### Change

Added `RecipeRunnerRealCompletionTransition.test.tsx` as an investigation regression test. It mounts the real Recipe Runner parent, selector, active view, and phase card, with ancillary builder/modals and external hooks mocked. No production code or persistence logic was changed. Temporary ID-level logs in parent and child were removed after capturing the trace.

### Verification

- Trace with A and B initially active: `activeIds=[A,B]`, `activeBakeId=A`, no completed presentation, displayed bake A, child `allDone=false`. The selector callback fired for the explicit initial tap on A.
- Handoff returned A; next render had `activeIds=[B]`, `activeBakeId=B`, `completedPresentationId=A`, displayed bake A, and real child `allDone=true`. A's Review & Log action was visible. No selector callback fired during handoff or the subsequent render. The card remained visible after the 800 ms completion-highlight timer expired; tapping B deliberately removed it.
- The local active list held only B; History held one A record marked awaiting review. Review & Log routed to A's ID. The test did not perform Diagnostic save or remote reconciliation; existing lifecycle/review suites cover those operations separately.
- `pnpm.cmd exec jest components/recipe/__tests__/RecipeRunnerRealCompletionTransition.test.tsx components/recipe/__tests__/RecipeRunnerCompletionSelection.test.tsx components/recipe/__tests__/RecipeRunnerCompletionSelectionSecondSlot.test.tsx components/recipe/__tests__/RecipeRunnerCompletionReview.test.tsx lib/__tests__/bakeLifecycle.test.ts components/bench/__tests__/bakeCompletionTransition.test.tsx components/log/__tests__/diagnosticHandoff.test.tsx lib/__tests__/diagnosticReviewPersistence.test.ts --runInBand --silent`: 8 suites, 31 tests passed. After adding the 950 ms assertion, the real-component test alone passed again.
- `pnpm.cmd exec tsc -p tsconfig.json --noEmit --pretty false`: failed with 179 project-wide diagnostics, the prior baseline count; none in the investigation test or Recipe Runner screen.

The alpha-4 parent tests replace `RecipeRunnerActiveView`, and the earlier child test supplies completed props manually. They could not establish the parent-to-real-child transition. The new test covers that boundary for A completing with B active but does not reproduce the device-only switch. Device tracing must establish whether the selector callback, a screen remount, or another event clears the transient presentation before any correction is justified.

### Video evidence and Bench-path reproduction

The supplied frames show the Bench tab's `Feed Tracker / Recipe Runner` toggle, which `BenchHub` renders above `ActiveBakeSection`. Around 8 seconds, A's occupied selector slot becomes `New Bake`; the other bake B is shown with its unfinished phase. This is a different parent from `app/(tabs)/recipe.tsx`.

`ActiveBakeSection.handleCompletePhase` hands off A, removes it from `bakes`, and selects B. Unlike `recipe.tsx`, the Bench parent has no `completedPresentation` state. Its derived `bake` can only come from active `bakes`, so it immediately supplies B and `allDone=false` to the real `RecipeRunnerActiveView`. The child therefore has no condition under which it could render A's completion card. No selector callback is required for the switch.

`components/bench/__tests__/benchCompletionPresentation.test.tsx` mounts the real Bench parent, selector, phase card, and active view. It verifies A's owner-scoped active record is removed, B is unchanged, and one awaiting-review History record for A exists; then its assertion that Review & Log remains visible fails. The observed failure is `Received: null` for the button. This reproduces the video symptom without implicating History handoff or review persistence.

The narrow proposed correction is to give `ActiveBakeSection` a transient completed presentation independent of `activeBakeId`, display A immediately after a successful handoff, and dismiss it only on intentional active-slot selection or New Bake. The remaining active B must stay in storage. Header New Bake must dismiss the presentation without resetting B. Keep the failing real-component test and extend it for both slot orders and dismissal when implementation is authorized.

Verification after receiving the video: `pnpm.cmd exec jest components/bench/__tests__/benchCompletionPresentation.test.tsx --runInBand --silent` failed 1/1 at the expected Review & Log assertion, after assertions that B is shown and the History handoff succeeded. `pnpm.cmd exec tsc -p tsconfig.json --noEmit --pretty false` failed on the same 179 project-wide diagnostics, with none in the new test. This is a deliberate red regression test, not a new production failure introduced by this investigation.

## Alpha-5 Bench Completion Presentation Correction

### Problem

After a successful History handoff, Bench showed the remaining active bake and hid the just-completed bake's Review & Log card.

### Root Cause

`ActiveBakeSection` removed the completed bake from `bakes` and selected the remaining active ID. Its displayed bake was derived only from active `bakes`, so the real `RecipeRunnerActiveView` received an unfinished bake. Unlike the separate `recipe.tsx` parent, Bench had no transient completion presentation.

### Change

Bench now retains the handoff result in component-only `completedPresentation` state and gives it display priority. The selector and New Bake slot dismiss the presentation intentionally. The header New Bake confirmation dismisses only the presentation when one is shown, leaving the other active bake and storage intact; ordinary active-bake reset keeps its prior behavior. History remains the sole durable owner; the handoff, review route, and persistence operations were not changed.

### Verification

- `pnpm.cmd exec jest components/bench/__tests__/benchCompletionPresentation.test.tsx components/bench/__tests__/benchCompletionSecondSlot.test.tsx --runInBand --silent`: 2 suites, 2 tests passed. The real Bench parent, selector, phase card, and active view cover both slot orders, exact-ID Review & Log routing, active-bake preservation, intentional selection dismissal, header New Bake protection, ordinary reset, and one awaiting-review History record.
- `pnpm.cmd exec jest components/bench/__tests__/benchCompletionPresentation.test.tsx components/bench/__tests__/benchCompletionSecondSlot.test.tsx components/recipe/__tests__/RecipeRunnerRealCompletionTransition.test.tsx components/recipe/__tests__/RecipeRunnerCompletionSelection.test.tsx components/recipe/__tests__/RecipeRunnerCompletionSelectionSecondSlot.test.tsx components/recipe/__tests__/RecipeRunnerCompletionReview.test.tsx lib/__tests__/bakeLifecycle.test.ts components/bench/__tests__/bakeCompletionTransition.test.tsx components/log/__tests__/diagnosticHandoff.test.tsx lib/__tests__/diagnosticReviewPersistence.test.ts --runInBand --silent`: 10 suites, 33 tests passed.
- `pnpm.cmd exec tsc -p tsconfig.json --noEmit --pretty false`: failed with 179 diagnostics, matching the alpha-5 baseline count. The existing Bench scroll-ref type error remains; neither new test had a diagnostic.

No device retest was run for this presentation correction. The card is transient and is not restored after a full Bench remount; History remains the durable review path.

## Alpha-8: Two Runner Slots Remain Occupied Until Review

### Problem

The alpha-7 Bench selector listed only active storage. Final-phase handoff correctly removed the completed payload from that store, but its transient presentation appeared beneath the remaining active bake's selected tab. It also freed a slot before the baker reviewed the result. The product decision is that a completed, unreviewed bake keeps one of the two Runner slots. The earlier interpretation that History handoff releases capacity is superseded; History remains the sole durable owner of completed bake data.

### Root Cause

Slot identity was implicitly the index of an active-bake payload. That representation could not retain a completed session after handoff without duplicating the History record. `completedPresentation || activeBake` also disconnected the displayed bake from the selected tab.

### Change

Owner-scoped `BAKE_SLOTS_KEY` stores two bake IDs only. `loadRunnerSlots` resolves active IDs from active storage and completed, pending IDs from canonical owner-scoped History. Final-phase archive verifies the History record, retains or claims the same slot ID, then removes the active payload. The Bench selector and displayed Runner use this resolved slot list; completed content is read-only. A new bake claims a vacant slot, and a full Runner rejects a third bake. The Diagnostic save removes only the reviewed ID after its existing verified persistence succeeds; failed saves keep the slot. The standalone start path also checks shared capacity before saving a new bake. No completed payload is copied into active storage.

### Verification

- `pnpm.cmd exec jest components/bench/__tests__/benchCompletionPresentation.test.tsx components/bench/__tests__/benchCompletionSecondSlot.test.tsx components/bench/__tests__/bakeCompletionTransition.test.tsx components/recipe/__tests__/RecipeRunnerRealCompletionTransition.test.tsx components/recipe/__tests__/RecipeRunnerCompletionSelection.test.tsx components/recipe/__tests__/RecipeRunnerCompletionSelectionSecondSlot.test.tsx components/recipe/__tests__/RecipeRunnerCompletionReview.test.tsx lib/__tests__/bakeLifecycle.test.ts lib/__tests__/diagnosticReviewPersistence.test.ts components/log/__tests__/diagnosticHandoff.test.tsx --runInBand --silent` from `artifacts/sourdough`: 10 suites, 36 tests passed. Parent Bench tests cover both completion slot orders, two completed selections, exact review IDs, full capacity, and ordinary reset. Storage tests cover idempotent offline handoff, owner scoping, successful and failed review slot release, and reuse of the released slot.
- `pnpm.cmd exec jest lib/__tests__/historyEligibility.test.ts lib/__tests__/historyOwnership.test.ts --runInBand --silent`: 2 failed and 8 passed. The two failures predate alpha-8: an old active-only completed-bake History eligibility expectation, and a History ownership test with an incomplete auth-session mock.
- `pnpm.cmd exec tsc -p tsconfig.json --noEmit --pretty false`: failed with the existing 179 diagnostics. The existing Bench scroll-ref type error remains; no new diagnostics appeared in the changed files.
- `git diff --check`: passed.

No device run or remote reconciliation was performed. One-time migration fills vacant slots from owner-scoped pending History without displacing existing active work. If alpha-7 data already contains two active bakes plus additional pending History bakes, those older pending records remain reviewable from History, but cannot all appear in the two Runner slots at once. The standalone Recipe Runner retains its transient completion presentation; the shared capacity check prevents it from starting a third bake.

## Alpha-8 Follow-up (2026-12-23): Session Dates and Diagnostic Navigation

### Problem

History detail and Diagnostic Review displayed the bake start date without a label. History is ordered by completion time, so this could be mistaken for the completion date. A separate observation reported Diagnostic opening near the bottom from Bench but at the top from History.

### Root Cause

The displayed date came from `startedAt`; the screens did not show a final-phase completion date. History ordering uses `bakeHistoryTimestamp` (`completedAt ?? savedAt` for legacy records) and was not the cause of the label ambiguity.

The scroll observation is not conclusively reproduced. Both Bench and History call `bakeReviewRoute(id)`, which routes to `/log` with `section=diagnostic` and the exact `bakeId`. `LogHub` conditionally mounts `DiagnosticSection` for its diagnostic section. When switching from the History section, its History child unmounts and Diagnostic mounts. When an already mounted Diagnostic section receives a different `bakeId`, `loadHistory` selects the requested bake, but its unkeyed `ScrollView` has no offset reset. Retained scroll offset is therefore a plausible explanation only for a reused Diagnostic mount. The code alone does not establish whether the reported Bench navigation reused that mount; no navigation lifecycle trace or device reproduction was run. A future fix, if reproduced, should reset the scroll position when the selected bake ID changes, scoped to Diagnostic.

### Change

History detail and Diagnostic now show `Started on` from `startedAt` on the left and `Completed on` from the valid bake completion timestamp on the right, using the existing numeric locale date format. The hidden legacy History detail receives the same labels. The shared date helper rejects missing or invalid timestamps. When phases exist, it uses the final phase's completion timestamp even if a bake-level timestamp differs; records without phases may use their bake-level `completedAt`. It never substitutes `savedAt` or review time. No History ordering, navigation, scroll, or bake lifecycle logic changed.

### Verification

- `pnpm.cmd exec jest lib/__tests__/bakeSessionDates.test.ts components/log/__tests__/diagnosticHandoff.test.tsx components/log/__tests__/historySeededLoad.test.tsx lib/__tests__/bakeHistoryTimestamp.test.ts --runInBand --silent`: 4 suites, 15 tests passed after the corrective helper change. The screen tests use deliberately different start, completion, and save dates; the helper test also distinguishes final-phase time from a later bake-level timestamp.
- `pnpm.cmd exec jest components/bench/__tests__/benchCompletionPresentation.test.tsx components/bench/__tests__/benchCompletionSecondSlot.test.tsx components/bench/__tests__/bakeCompletionTransition.test.tsx lib/__tests__/bakeLifecycle.test.ts lib/__tests__/diagnosticReviewPersistence.test.ts components/log/__tests__/diagnosticHandoff.test.tsx components/log/__tests__/historySeededLoad.test.tsx lib/__tests__/historyEligibility.test.ts lib/__tests__/historyOwnership.test.ts --runInBand --silent`: 8 suites and 43 tests passed; 2 suites and 2 tests failed. Those are the previously documented active-only History eligibility expectation and incomplete auth-session mock, unchanged by this work.
- `pnpm.cmd exec tsc -p tsconfig.json --noEmit --pretty false`: failed with 179 diagnostics, matching the previous baseline count. No diagnostic points to the new helper, tests, or date-label lines.
- Scroll behavior was investigated from source only. No device navigation trace was run.