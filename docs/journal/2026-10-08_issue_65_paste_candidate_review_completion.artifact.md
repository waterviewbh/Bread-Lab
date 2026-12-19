# Session: Issue #65 Paste Candidate & Review Draft Workbench Completion (2026-10-08)

## Overview
This session marked the successful completion and final acceptance hardening of **Issue #65: Paste Candidate & Review Draft Workbench**, culminating in version **2.5.4**.

---

## 📋 Journal Record

### a) Problem
Bakers required a robust mechanism to import arbitrary external recipe text, blog posts, or AI chat transcripts into Bread Lab as reviewable work-in-progress draft candidates. Initial acceptance testing surfaced five critical operational hurdles:
1. **Save & Close Lifecycle**: Save & Close blocked bakers from exiting when unassigned material remained in the workbench, treating mutable draft work as invalid.
2. **Acquisition Provenance**: All acquired records (Android Shares and Paste inputs) were incorrectly lumped together as "Pasted" due to relying on URL presence as a provenance heuristic.
3. **Classifier Regressions**: Plain-text import misclassified specific natural language instructions (*“Once the dough has risen…”*, *“Bake until the focaccia…”*, *“Generously dust two lined brotforms...”*) as ingredients.
4. **Extract Candidate Double-Tap**: Pasting candidate text required a double-tap because the first tap dismissed the virtual keyboard rather than triggering extraction.
5. **RLS Promotion Error**: Promoting approved candidates to canonical recipes failed with database row-level security violations on the `recipes` table.
6. **Workbench Palette Harmony**: The Unassigned Material staging workbench introduced ad-hoc yellow/amber/red utility colors rather than aligning with the app's Stitch Artisan Hearth design system.

### b) Root Cause
- **Lifecycle Hook**: `BakerReviewModal` enforced strict commit validation on both Save & Close and Promote to Recipe.
- **Provenance Tracking**: `CandidateRecord` lacked an explicit origin property, forcing `formatCandidateSharedAt` to infer acquisition type from `sourceUrl`.
- **Classifier Heuristics**: Line parsing treated all lines in default mode as ingredients unless preceded by strict section headings.
- **Touch Sequencing**: Press events on Extract Candidate relied solely on standard `onPress` touch-up sequences which competed with virtual keyboard blur dismissal.
- **RLS Authorization**: `api.recipes.upsert()` passed `userId` from payload rather than reconciling against active Supabase session context (`auth.uid()`).
- **Styling Tokens**: Workbench elements in `BakerReviewModal.tsx` used hard-coded Tailwind-style hex codes rather than `useColors()` design tokens.

### c) Change
- **Lifecycle Decoupling**: Updated `BakerReviewModal.tsx` so that Save & Close successfully commits and persists mutable work-in-progress draft edits even with unassigned material remaining, keeping unassigned material blocking strictly on `Promote to Recipe`.
- **Authoritative Provenance**: Added explicit `acquisitionSource: 'share' | 'paste'` to `CandidateRecord`. Native shares and share context set `'share'`, while `PasteCandidateModal` sets `'paste'`.
- **Classifier Upgrades**: Enhanced `isInstructionLine()` in `recipeExtractor.ts` with clause and action-phrase rules covering observed regression examples while preserving positive test fixtures.
- **First-Tap Extraction**: Added `onPressIn` and an `isExtractingRef` idempotency guard to `PasteCandidateModal` to guarantee immediate first-tap execution without duplicate firing.
- **RLS-Compliant Upsert**: Updated `api.recipes.upsert()` in `api.ts` to resolve `user_id` from active Supabase session state (`auth.uid()`).
- **Visual Palette Reconciliation**: Re-mapped all workbench surfaces, outlines, badges, action bars, toss controls, and assignment buttons in `BakerReviewModal.tsx` to official Artisan Hearth theme tokens (`useColors()`), ensuring seamless visual harmony across normal and Toss-selection states that aligns perfectly with the app aesthetic.

### d) Verification
- **Automated Test Suites**:
  - `BakerReviewModal.test.tsx` (9/9 passed, including Save & Close persistence of unfinished drafts and Promote blocking).
  - `recipeExtractor.test.ts` (15/15 passed, including new classifier regression assertions).
  - Full project test suite verified successfully.
- **Acceptance Workflows**: Baker-validated both acquisition paths end-to-end: Android Share → Candidate → Review → Promote → Recipe, and Paste → Candidate → Review → Promote → Recipe. Also verified Save & Close persistence with unfinished material, acquisition labeling, first-tap paste extraction, phase assignment/editing, RLS-compliant recipe promotion, and flawless visual alignment of the workbench palette with the Stitch design system.
