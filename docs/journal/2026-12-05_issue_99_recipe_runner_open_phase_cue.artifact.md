# Session: Issue #99 Recipe Runner Open-Phase Return Cue (2026-12-05)

## Problem

Completing a phase could send the baker near the top of Recipe Runner without making the reason clear. An earlier unfinished phase, such as autolyse, could remain open and continue accumulating elapsed time.

## Root Cause

The completion handler intentionally scrolled to the first unfinished phase. A pending phase reported its `onLayout` position from inside `PhaseHighlight`, relative to the wrapper rather than the phase-list container. The scroll calculation treated that relative position as a list position, which could land near the top. The existing brief shadow glow marked only pending phases and was easy to miss; a started but unfinished phase received no cue.

## Change

Restored the return to the first unfinished phase in `artifacts/sourdough/app/(tabs)/recipe.tsx`. Moved pending-phase position reporting to the outer highlight wrapper and measured started phases at their outer wrapper in `RecipeRunnerActiveView.tsx`. Updated `PhaseHighlight.tsx` to pulse twice and briefly show “OPEN PHASE — RETURN HERE” for either kind of unfinished phase. Completion state, phase order, and progression rules were not changed.

Alpha-4 review found that `recipe.tsx` imported `runnerScroll` without including the module in the commit. The alpha-5 correction (`e68fbd5`) includes `components/recipe/runnerScroll.ts` and its tests. The production helper selects the first unfinished phase, adds the phase-list position to the outer card's measured position, and sends the resulting non-top destination to `scrollTo`. It makes no scroll request when that card has no measurement or the scroll view is unavailable. The helper, four Issue #99 test files, and the route change are tracked in alpha-5.

## Verification

- `pnpm.cmd exec jest components/recipe/__tests__/runnerScroll.test.ts --runInBand --silent`: 4/4 passed, including the actual scroll request and missing-measurement case.
- `pnpm.cmd exec jest components/recipe/__tests__/PendingPhaseScrollLayout.test.tsx components/recipe/__tests__/ActivePhaseScrollLayout.test.tsx components/recipe/__tests__/RecipeIdentityWorkflow.test.tsx --runInBand --silent`: 8/8 passed, covering outer-wrapper positions, phase order, and scroll-container ref continuity.
- `pnpm.cmd exec jest components/recipe/__tests__/PhaseHighlight.test.tsx --runInBand --silent`: 1/1 passed for the cue and wrapper layout callback.
- `pnpm.cmd exec tsc -p tsconfig.json --noEmit`: failed on the repository's existing diagnostic set; no Issue #99 file diagnostic was found in the final output.

`git ls-files` confirmed the new helper and four test files are tracked after alpha-5. Native scroll landing and pulse appearance were not checked on an Android device. Issue #99 remains pending device verification.
