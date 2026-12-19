# Journal: Candidate Review — Maestro Proof of Life & Phase Removal Preservation (2026-10-04)

## Problem
Issue #65 required establishing an automated E2E proof of life for the Candidate Review interaction using Maestro, verifying that a baker can perform phase management through the real app UI without network requests, web scraping, Android Share Intents (`ACTION_SEND`), or database persistence. Furthermore, removing a canonical phase during review needed to preserve its ingredients and instructions by transferring them into `"Unassigned Material"` (`UNCLASSIFIED_STAGING_KEY`) rather than destroying them.

## Root Cause
1. **Phase Removal Behavior**: `handleRemovePhase` previously filtered out the target phase entirely, losing its extracted ingredient and instruction lines.
2. **Component Prop Path Wiring**: `<RecipeBuilderListView>` contained `onLoadTestCandidate` prop logic, but `<LabHub>` (`components/lab/labHub.tsx`), which renders the active Recipe Builder screen, was not passing `onLoadTestCandidate` or rendering `BakerReviewModal`.
3. **Viewport Height Bounds**: `BakerReviewModal` forms with multiple phases exceed a single screen height on mobile devices, requiring targeted element-aware scrolling (`scrollUntilVisible`) to navigate between upper phases and lower unassigned staging content.

## Change
1. **Deterministic Test Fixture** ([`testCandidateFixture.ts`](file:///E:/Bread-Lab/artifacts/sourdough/constants/testCandidateFixture.ts)): Created `DETERMINISTIC_TEST_CANDIDATE` containing 2 canonical phases (`levain`, `main_dough`) and 1 unassigned phase (`UNCLASSIFIED_STAGING_KEY` / `"Unassigned Material"`).
2. **Phase Removal Content Transfer** ([`BakerReviewModal.tsx`](file:///E:/Bread-Lab/artifacts/sourdough/components/recipe/BakerReviewModal.tsx)): Updated `handleRemovePhase` to append removed ingredients and instructions to `UNCLASSIFIED_STAGING_KEY`.
3. **Prop Path Wiring** ([`labHub.tsx`](file:///E:/Bread-Lab/artifacts/sourdough/components/lab/labHub.tsx), [`RecipeBuilderListView.tsx`](file:///E:/Bread-Lab/artifacts/sourdough/components/recipe/RecipeBuilderListView.tsx)): Connected `handleLoadTestCandidateFixture` and `BakerReviewModal` in `<LabHub>`, rendering a amber `Test Candidate` button (`testID="load-test-candidate-btn"`).
4. **Fast RNTL / Jest Unit Test** ([`BakerReviewModal.test.tsx`](file:///E:/Bread-Lab/artifacts/sourdough/components/recipe/__tests__/BakerReviewModal.test.tsx)): Added test 6 verifying ingredient + instruction transfer upon phase removal.
5. **Maestro E2E Flow** ([`candidate_review_proof_of_life.yaml`](file:///E:/Bread-Lab/maestro/flows/candidate_review_proof_of_life.yaml)): Implemented an 18-step E2E flow using `scrollUntilVisible` to navigate top-to-bottom, remove `Main Dough Mix`, and verify both transferred ingredient (`"800g unbleached bread flour"`) and instruction (`"Autolyse flour and water for 45 minutes."`) appear under `"Unassigned Material"`.

## Verification
- **Jest Unit Test Suite**: Ran `npx jest` across all 15 test suites; 111/111 tests passed 100%.
- **Maestro E2E Flow**: Ran `maestro test maestro/flows/candidate_review_proof_of_life.yaml` on Pixel 9 Pro emulator; 18/18 steps passed 100% (Exit code: 0). Screenshots `candidate_initial` and `candidate_phase_removed` captured successfully.
