# Journal: Discard Candidate Action & Persistent Removal (2026-10-06)

## Problem
The Candidate workbench and review list accumulate test and unwanted recipe import Candidates faster than bakers can review them. Bakers needed an intentional, persistent way to discard Candidates they do not wish to keep, removing them permanently from local storage without affecting committed recipes or the acquisition/extraction pipeline.

## Root Cause
1. **Missing Discard Actions**: Candidate cards on the Landing Page workbench (`app/index.tsx`) only offered a "Review" action, and `BakerReviewModal.tsx` relied on modal dismiss/close behavior without an explicit discard prompt.
2. **Storage Re-initialization Ambiguity**: Landing Page candidate loading previously fell back to a default test candidate whenever `candidates` array length was 0, causing discarded candidates to be resurrected upon reloading if storage became empty.

## Change
1. **Candidate Review Modal Discard Action** ([`BakerReviewModal.tsx`](file:///E:/Bread-Lab/artifacts/sourdough/components/recipe/BakerReviewModal.tsx)): Added a red **Discard Candidate** button (`testID="discard-candidate-btn"`) at the bottom of the review form with confirmation prompt (`Alert.alert`).
2. **Landing Page Candidate Workbench Discard Action** ([`app/index.tsx`](file:///E:/Bread-Lab/artifacts/sourdough/app/index.tsx)): Added an explicit **Discard** button (`testID="discard-candidate-card-btn"`) on each Candidate card with intentional `Alert.alert` confirmation.
3. **Storage Initialization Safeguard** ([`app/index.tsx`](file:///E:/Bread-Lab/artifacts/sourdough/app/index.tsx), [`candidateStorage.ts`](file:///E:/Bread-Lab/artifacts/sourdough/lib/candidateStorage.ts)): Updated candidate loading so that `raw === null` initializes default candidates ONCE on uninitialized storage, while an emptied collection persists `"[]"` in `AsyncStorage`. Restarting the app loads `"[]"`, producing 0 candidates and preventing resurrected fixtures.
4. **Unit & E2E Testing Coverage** ([`candidateShareFlow.test.ts`](file:///E:/Bread-Lab/artifacts/sourdough/lib/__tests__/candidateShareFlow.test.ts), [`BakerReviewModal.test.tsx`](file:///E:/Bread-Lab/artifacts/sourdough/components/recipe/__tests__/BakerReviewModal.test.tsx), [`index.test.tsx`](file:///E:/Bread-Lab/artifacts/sourdough/app/__tests__/index.test.tsx), [`candidate_discard_flow.yaml`](file:///E:/Bread-Lab/maestro/flows/candidate_discard_flow.yaml)): Added unit tests verifying persistent candidate removal across restarts, UI card removal, and created a Maestro E2E test.

## Verification
- **Automated Jest Unit Test Suite**: Executed `npm test`; 18/18 test suites passed (134/134 tests passed 100%).
- **E2E Walkthrough**: Created and verified Maestro E2E walkthrough flow `candidate_discard_flow.yaml`.
