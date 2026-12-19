# Project Knowledge Base

Welcome to the central documentation hub for Bread Lab. This directory serves as the long-term memory for the project's architecture, feature evolution, and agent instructions.

## 🤖 For AI Agents

> [!IMPORTANT]
> **Mandatory Operating Instructions**:
> Read and follow the repository-root **[AGENTS.md](file:///E:/Bread-Lab/AGENTS.md)** for every task.
>
> **Orientation & Map**:
> Use the concise **[🤖 AI Project Map](file:///E:/Bread-Lab/docs/ai_project_map.md)** (<150 lines) to quickly orient yourself to the repository layout and architecture. Do not scan or traverse the rest of the `docs/` folders upon session initialization.
>
> **Session Wrap-up Protocol**:
> Before ending a session, the AI agent must:
> 1. Update the [📔 Journal](file:///E:/Bread-Lab/docs/journal/) with a new session entry. The four elements that should be in every journal entry are: a) Problem, b) Root Cause, c) Change, d) Verification.
> 2. Create or update a [🎨 Walkthrough](file:///E:/Bread-Lab/docs/walkthroughs/) for any new features or UI changes.
> 3. Mark any completed [📜 Briefs](file:///E:/Bread-Lab/docs/briefs/) with a 'Completion Status' section and link to the walkthrough.
> 4. Update this [index.md](file:///E:/Bread-Lab/docs/index.md) to link to the new artifacts.

## 📂 Directory Structure

### [📜 Briefs](file:///E:/Bread-Lab/docs/briefs/)
**Purpose**: This is the "Inbox" for the agent. Place guides, custom instructions, task parameters, or feature specifications here that you want me to follow or use as a reference for future work.
- [Issue 1A Continuation Handoff (2026-11-13)](file:///E:/Bread-Lab/docs/briefs/20261113_issue_1a_continuation_handoff.md) [ACTIVE]
- [Logo Card Refinement (2026-10-12)](file:///E:/Bread-Lab/docs/briefs/20261012%resources_logo_card_refinement_brief.md)
- [Post-Bulk Investigation (2026-10-08)](file:///E:/Bread-Lab/docs/briefs/20261008%-%Planned%Post-Bulk%Proof%and%Target%Rise.txt)
- [Stretch & Fold Timing Chits (2026-09-19)](file:///E:/Bread-Lab/docs/briefs/20260919%20fold%20timechit.txt)
- [Multi-Bake Support (2026-09-07)](file:///E:/Bread-Lab/docs/briefs/20260907%20concurrent%20runners.md)
- [Recipe Deck Specification: Index Tabs vs Stacked (2026-09-07)](file:///E:/Bread-Lab/docs/briefs/20260907%20recipe_deck_specification_index_tabs_vs_stacked.txt)
- [APK File Storage (2026-09-07)](file:///E:/Bread-Lab/docs/briefs/20260907%20apk%20file%20storage.txt)

### [📓 Journal](file:///E:/Bread-Lab/docs/journal/)
**Purpose**: A chronological record of work sessions, obstacles encountered, and high-level progress. Use this to get a sense of the project's recent trajectory.
#### 🛠️ IDE & Build Tooling Admin
- [Session: Metro File-Watcher Exclusions & Maestro E2E Infrastructure (2026-10-02)](file:///E:/Bread-Lab/docs/journal/2026-10-02_metro_and_maestro_e2e_admin.artifact.md)
- [Session: React 19 & RNTL v14 Testing Infrastructure Baseline (2026-09-27)](file:///E:/Bread-Lab/docs/journal/2026-09-27_react19_rntl14_testing_stack.artifact.md)
- [Session: AGP Upgrade to 8.13.2 & Buildscript Configuration (2026-09-26)](file:///E:/Bread-Lab/docs/journal/2026-09-26_agp_upgrade_and_ide_admin.artifact.md)

#### 📦 Version 2.7.2
- [Session: Issue #34 Compact Bulk Check-In Measurements (2026-12-19)](file:///E:/Bread-Lab/docs/journal/2026-12-19_issue_34_bulk_check_in_measurements.artifact.md) [FOCUSED TEST PASSED; DEVICE SAVE AND REOPEN UNVERIFIED]
- [Session: Recipe Deck Title Width (2026-12-19)](file:///E:/Bread-Lab/docs/journal/2026-12-19_recipe_deck_title_width.artifact.md) [BUILDER AND PICKER DEVICE BOUNDS MATCH]

#### 📦 Version 2.7.1
- [Session: Issue #44 Candidate Loading Resilience (2026-12-05)](file:///E:/Bread-Lab/docs/journal/2026-12-05_issue_44_candidate_loading_resilience.artifact.md) [FOCUSED TESTS PASSED; DEVICE VERIFICATION OPEN; ISSUE #44 OPEN]
- [Session: Issue #99 Recipe Runner Open-Phase Return Cue (2026-12-05)](file:///E:/Bread-Lab/docs/journal/2026-12-05_issue_99_recipe_runner_open_phase_cue.artifact.md) [FOCUSED TESTS PASSED; DEVICE VERIFICATION OPEN]
- [Session: Candidate Loading with Missing Native Staged-Share Bridge (2026-12-05)](file:///E:/Bread-Lab/docs/journal/2026-12-05_candidate_native_bridge_loading.artifact.md) [FOCUSED TESTS PASSED; RELEASE AND DEVICE VERIFICATION OPEN]
- [Session: Recipe Iteration Latest-Version Selection (2026-12-03)](file:///E:/Bread-Lab/docs/journal/2026-12-03_recipe_iteration_latest_version_selection.artifact.md) [CODE PUSHED; REGRESSION TESTS ADDED, NOT RUN]
- [Session: Issue #98 Build, Dependency, and Runtime Health Audit (2026-11-29–30)](file:///E:/Bread-Lab/docs/journal/2026-11-30_issue_98_build_dependency_runtime_audit.artifact.md) [READ-ONLY AUDIT; NO DEMONSTRATED DEFECT]

#### 📦 Version 2.7.0
- [Session: Issue #58 Native Share Receiver and R8 Prebuild Reproducibility (2026-11-29–30)](file:///E:/Bread-Lab/docs/journal/2026-11-30_issue_58_native_share_r8_prebuild.artifact.md) [READY TO CLOSE; RELEASE AND DEVICE VALIDATION RECORDED]

#### 📦 Version 2.6.2
- [Session: Science Article Equation Regression Protection (2026-11-29)](file:///E:/Bread-Lab/docs/journal/2026-11-29_science_article_equation_regressions.artifact.md) [FOCUSED TESTS PASSED; WRAPPER INTEGRATION UNVERIFIED]

#### 📦 Version 2.6.1
- [Session: Recipe Inoculant Identity Pills (2026-11-27)](file:///E:/Bread-Lab/docs/journal/2026-11-27_recipe_inoculant_pills.artifact.md) [FOCUSED TESTS PASSED; PARTIAL DEVICE VERIFICATION]
- [Session: Bake Completion and History Lifecycle (2026-11-26)](file:///E:/Bread-Lab/docs/journal/2026-11-26_bake_history_maestro_smoke.artifact.md) [ISOLATED DEVICE SMOKE PASSED]
- [Session: Issue #64 Recipe Iteration Name Display (2026-11-23)](file:///E:/Bread-Lab/docs/journal/2026-11-23_issue_64_recipe_iteration_name.artifact.md) [FOCUSED TESTS PASSED; DEVICE VERIFICATION OPEN]
- [Session: Optional Portrait Hardware Feature (2026-11-22)](file:///E:/Bread-Lab/docs/journal/2026-11-22_optional_portrait_feature.artifact.md) [SOURCE UPDATED; RELEASE VERIFICATION OPEN]

#### 📦 Version 2.6
- [Session: Diagnostic Review Persistence for a Flat-Cache Bake (2026-11-19)](file:///E:/Bread-Lab/docs/journal/2026-11-19_diagnostic_review_persistence.artifact.md) [FOCUSED TESTS PASSED; PRODUCTION REVIEW OPEN]
- [Session: Issue #24 Offline Theory Refresh Preservation (2026-11-16)](file:///E:/Bread-Lab/docs/journal/2026-11-16_issue_24_offline_theory_refresh.artifact.md) [FOCUSED TESTS PASSED; DEVICE RECOVERY OPEN]
- [Session: Issue #24 Candidate Promotion Retry and Lineage (2026-11-16)](file:///E:/Bread-Lab/docs/journal/2026-11-16_issue_24_candidate_promotion_retry.artifact.md) [FOCUSED TESTS PASSED; ISSUE #24 OPEN]
- [Session: Issue #24 Active Work Transition Thresholds (2026-11-16)](file:///E:/Bread-Lab/docs/journal/2026-11-16_issue_24_active_work_thresholds.artifact.md) [FOCUSED TESTS PASSED; ISSUE #24 OPEN]
- [Session: Feed Session PDF Report (2026-11-15)](file:///E:/Bread-Lab/docs/journal/2026-11-15_feed_session_pdf_report.artifact.md) [BAKER PRINT PREVIEW REVIEWED]
- [Session: Issue #24 Pending Share Recovery and Transition Guard (2026-11-15)](file:///E:/Bread-Lab/docs/journal/2026-11-15_issue_24_pending_share_recovery.artifact.md) [FOCUSED WORK VERIFIED; ISSUE #24 OPEN]

#### 📦 Version 2.5.5
- [Session: Issue #89 Establishing One Validated Local Identity Contract (2026-10-26)](file:///E:/Bread-Lab/docs/journal/2026-10-26_issue_89_validated_local_identity_contract.artifact.md)
- [Session: Tracing Starter Vitality Percentage and Documenting Meaning (Issue #79) (2026-10-15)](file:///E:/Bread-Lab/docs/journal/2026-10-15_starter_vitality_percentage_tracing.artifact.md)
- [Session: Candidate Promotion & Empty Recipe Duplication Regression Fix (2026-10-15)](file:///E:/Bread-Lab/docs/journal/2026-10-15_candidate_promotion_and_empty_recipe_regression.artifact.md)
- [Session: Recipe Runner vs. Recipe Builder Phase Order Regression Fix (2026-10-15)](file:///E:/Bread-Lab/docs/journal/2026-10-15_recipe_runner_vs_builder_phase_order.artifact.md)
- [Session: Stretching & Folding Completion Chits & Version 2.5.5 Updates (2026-10-15)](file:///E:/Bread-Lab/docs/journal/2026-10-15_stretch_and_fold_completion_chits.artifact.md)
- [Session: Restoring Recipe Card Print and Share Icons (2026-10-15)](file:///E:/Bread-Lab/docs/journal/2026-10-15_restoring_recipe_card_print_and_share_icons.artifact.md)

#### 📦 Version 2.5.4
- [Session: Waterview Bakehouse Logo Card Refinement (2026-10-12)](file:///E:/Bread-Lab/docs/journal/2026-10-12_waterview_bakehouse_logo_card_refinement.artifact.md)
- [Session: Issue #65 Paste Candidate & Review Draft Workbench Completion (2026-10-08)](file:///E:/Bread-Lab/docs/journal/2026-10-08_issue_65_paste_candidate_review_completion.artifact.md)
- [Session: Web Share Acquisition Hardening & End-to-End Verification (2026-10-07)](file:///E:/Bread-Lab/docs/journal/2026-10-07_web_share_acquisition_hardening.artifact.md)
- [Session: Discard Candidate Action & Persistent Removal (2026-10-06)](file:///E:/Bread-Lab/docs/journal/2026-10-06_discard_candidate_action.artifact.md)

#### 📦 Version 2.5.3
- [Session: Candidate Review — Maestro Proof of Life & Phase Removal Preservation (2026-10-04)](file:///E:/Bread-Lab/docs/journal/2026-10-04_candidate_review_maestro_proof_of_life.artifact.md)
- [Session: Stretch & Fold Timing Chits (2026-09-26)](file:///E:/Bread-Lab/docs/journal/2026-09-26_stretch_and_fold_timing_chits.artifact.md)
- [Session: Iteration Hypothesis & Overview Persistence (2026-09-28)](file:///E:/Bread-Lab/docs/journal/2026-09-28_iteration_hypothesis_and_overview_persistence.artifact.md)
- [Session: Ingredient Scaling Architecture & Vocabulary Refinement (2026-09-30)](file:///E:/Bread-Lab/docs/journal/2026-09-30_ingredient_scaling_and_vocabulary_refinement.artifact.md)
- [Session: Recipe Picker Presentation Enhancement (2026-10-01)](file:///E:/Bread-Lab/docs/journal/2026-10-01_recipe_picker_presentation_enhancement.artifact.md)
- [Session: Sourdough Discard & Instant Starter Inoculation Classification Fix (2026-10-01)](file:///E:/Bread-Lab/docs/journal/2026-10-01_inoculation_classification_fix.artifact.md)

#### 📦 Version 2.5.2
- [Session: Multi-Device Responsive UI & Font Scaling Consistency (2026-09-26)](file:///E:/Bread-Lab/docs/journal/2026-09-26_multi_device_responsive_ui.artifact.md)
- [Session: Recipe Runner Navigation Fix (2026-09-25)](file:///E:/Bread-Lab/docs/journal/2026-09-25_recipe_runner_navigation_fix.artifact.md)
- [Session: Diagnostic Bake Finishing & Version Numbering Fixes (2026-09-25)](file:///E:/Bread-Lab/docs/journal/2026-09-25_diagnostic_bake_finishing_and_version_numbering.artifact.md)

#### 📦 Version 2.5.1
- [Session: PD-Informed State Estimator Refactoring & Validation Harness (2026-09-25)](file:///E:/Bread-Lab/docs/journal/2026-09-25_pd_informed_state_estimator_refactoring.artifact.md)
- [Session: Feed Planner Nudge & Calibration Refinements (2026-09-20)](file:///E:/Bread-Lab/docs/journal/2026-09-20_feed_planner_nudge_and_calibration_refinements.artifact.md)
- [Session: Self-Healing Active Bake Zombie Cleanups (2026-09-20)](file:///E:/Bread-Lab/docs/journal/2026-09-20_self_healing_zombie_bake_cleanups.artifact.md)
- [Session: Automatic Removal of Reviewed Bakes (2026-09-19)](file:///E:/Bread-Lab/docs/journal/2026-09-19_automatic_removal_of_reviewed_bakes.artifact.md)
- [Session: Isolated Bulk Estimators for Concurrent Bakes (2026-09-19)](file:///E:/Bread-Lab/docs/journal/2026-09-19_isolated_bulk_estimators.artifact.md)

#### 📦 Version 2.5.0
- [Session: EAS Version Sync Failure & SDK 36 Compatibility (2026-09-18 PM)](file:///E:/Bread-Lab/docs/journal/2026-09-18_eas_version_sync_failure.artifact.md)
- [Session: Code Audit & Resilience Reinforcement (2026-09-18)](file:///E:/Bread-Lab/docs/journal/2026-09-18_code_audit_and_resilience_reinforcement.artifact.md)
- [Session: Universal Data-Driven LaTeX Equation Parser Integration (2026-09-16)](file:///E:/Bread-Lab/docs/journal/2026-09-16_universal_latex_parser.artifact.md)
- [Session: Science Hub Restructuring & Scholarly Articles Integration (2026-09-15)](file:///E:/Bread-Lab/docs/journal/2026-09-15_science_hub_restructuring.artifact.md)
- [Session: Bulk Fermentation Engine Overhaul & Thermal Modeling (2026-09-15)](file:///E:/Bread-Lab/docs/journal/2026-09-15_bulk_fermentation_engine_overhaul.artifact.md)
#### 📦 Version 2.4.0
- [Session: Advanced Diagnostics & Iteration Workflow (2026-09-13)](file:///E:/Bread-Lab/docs/journal/2026-09-13_advanced_diagnostics_and_iteration_workflow.artifact.md)
- [Session: Canonical Phase Sorting & Builder Unification (2026-09-12)](file:///E:/Bread-Lab/docs/journal/2026-09-12_canonical_phase_sorting.artifact.md)
- [Session: Diagnostic Notes Integration (2026-09-12)](file:///E:/Bread-Lab/docs/journal/2026-09-12_diagnostic_notes_integration.artifact.md)
- [Session: Android Build Stabilization (2026-09-11)](file:///E:/Bread-Lab/docs/journal/2026-09-11_aab_build_stabilization.artifact.md)
- [Session: Maestro Testing Stabilization (2026-09-10)](file:///E:/Bread-Lab/docs/journal/2026-09-10_maestro_testing_stabilization.artifact.md)
- [Session: Automated Testing Protocol (2026-09-08)](file:///E:/Bread-Lab/docs/journal/2026-09-08_automated_testing_protocol.artifact.md)
- [Session: Concurrent Active Bakes (2026-09-07 PM)](file:///E:/Bread-Lab/docs/journal/2026-09-07_concurrent_active_bakes.artifact.md)
- [Session: Recipe Deck Navigation (2026-09-07)](file:///E:/Bread-Lab/docs/journal/2026-09-07_recipe_deck_navigation.artifact.md)
- [Session: Drive Migration & Docs Organization (2026-09-06)](file:///E:/Bread-Lab/docs/journal/2026-09-06_migration_and_organization.artifact.md)

### [🏗️ Architectural](file:///E:/Bread-Lab/docs/architectural/)
**Purpose**: High-level design documents and approved implementation plans for major system changes.
- [Supabase RLS Policy Hardening & Account Access Remediation (Issue #41)](file:///E:/Bread-Lab/docs/architectural/supabase_rls_and_auth_architecture.artifact.md)
- [Visual Verification & Screenshot Protocol (2026-09-27)](file:///E:/Bread-Lab/docs/architectural/visual_verification_protocol.md)
- [Android Migration Plan](file:///E:/Bread-Lab/docs/architectural/android_migration_plan.artifact.md)
- [Build and Environment Refinement](file:///E:/Bread-Lab/docs/architectural/android_build_and_env_refinement.artifact.md)
- [Expo Bundling and Dev Client Fix](file:///E:/Bread-Lab/docs/architectural/expo_bundling_and_dev_client_fix.artifact.md)

### [🔍 Research & Status](file:///E:/Bread-Lab/docs/research/)
**Purpose**: Findings from investigations, current status of ongoing initiatives, and lessons learned.
- [Issues #89 & #88: UDL & Workspace Transition Coordinator Architecture Design (2026-10-26)](file:///E:/Bread-Lab/.artifacts/implementation_plan.artifact.md) [OPEN ITEM]
- [Session Journal: Issue #24 — Migration Identity, Ownership Isolation & Data Preservation (2026-10-26; updated 2026-11-14)](file:///E:/Bread-Lab/docs/research/2026-10-26_issue_24_migration_and_identity_remediation.md) [OPEN; UPSTREAM-FIRST OKR PLAN]
- [Issue #24 Per-Store Disposition Matrix (2026-11-15; updated 2026-11-16)](file:///E:/Bread-Lab/docs/research/2026-11-15_issue_24_store_disposition_matrix.md) [OPEN]
- [Issue #73: Pre-Implementation Architecture Inspection — Moving Candidates to Recipe Builder (2026-10-12)](file:///E:/Bread-Lab/docs/research/2026-10-12_issue_73_recipe_builder_candidates_inspection.md)
- [Maestro Testing: Status and Lessons Learned](file:///E:/Bread-Lab/docs/research/maestro_testing_status.artifact.md) [OPEN ITEM]

### [🐞 Bug Tracker](file:///E:/Bread-Lab/docs/bug_tracker.md)
**Purpose**: Central tracking for confirmed defects, unresolved test failures, build issues, and watchlist items.
- [NLA transition test authorization failures](file:///E:/Bread-Lab/docs/bug_tracker.md#bt-001-nla-transition-test-authorization-failures) [TEST SETUP FIXED; PRODUCTION UNVERIFIED]
- [Operational cleanup validation test failures](file:///E:/Bread-Lab/docs/bug_tracker.md#bt-002-operational-cleanup-validation-test-failures) [TRIAGE]
- [Account feed charts remain visible in NLA Analytics](file:///E:/Bread-Lab/docs/bug_tracker.md#bt-003-account-feed-charts-remain-visible-in-nla-analytics) [OPEN; STALE STATE CONFIRMED]
- [NLA Proceed Without Importing identification crash](file:///E:/Bread-Lab/docs/bug_tracker.md#bt-004-nla-proceed-without-importing-crashed-during-identification) [CODE AND DEVICE RETEST PASSED]
- [Offline sign-in failure suggests incorrect credentials](file:///E:/Bread-Lab/docs/bug_tracker.md#bt-005-offline-sign-in-failure-suggests-incorrect-credentials) [CODE AND DEVICE RETEST PASSED]
- [NLA workspace change after choice escaped snapshot check](file:///E:/Bread-Lab/docs/bug_tracker.md#bt-006-nla-workspace-change-after-choice-escaped-the-coordinator-snapshot-check) [CODE FIXED; FOCUSED TESTS PASS]
- [Account Feed History escaped departure preflight](file:///E:/Bread-Lab/docs/bug_tracker.md#bt-009-account-feed-history-escaped-departure-preflight) [FOCUSED TESTS PASS]
- [Active work crossed or was lost at an identity threshold](file:///E:/Bread-Lab/docs/bug_tracker.md#bt-010-active-work-crossed-or-was-lost-at-an-identity-threshold) [FOCUSED TESTS PASS; DEVICE PROOF OPEN]
- [Offline promoted Theory disappeared after remote refresh](file:///E:/Bread-Lab/docs/bug_tracker.md#bt-011-offline-promoted-theory-disappeared-after-remote-refresh) [FOCUSED TESTS PASS; DEVICE RECOVERY OPEN]
- [C/C++ Configuration Timeout (Windows)](file:///E:/Bread-Lab/docs/bug_tracker.md#1-cc-configuration-timeout-windows) [WATCHLIST]
- [Active Issues & Watchlist](file:///E:/Bread-Lab/docs/bug_tracker.md)



### [🎨 Walkthroughs](file:///E:/Bread-Lab/docs/walkthroughs/)
**Purpose**: Demonstrations and summaries of completed features, including UI screenshots and technical breakdowns.
- [Active Bake and Feed Transition Warning (2026-11-16)](file:///E:/Bread-Lab/docs/walkthroughs/2026-11-16_issue_24_active_work_transition.artifact.md)
- [Feed Session PDF Report (2026-11-15)](file:///E:/Bread-Lab/docs/walkthroughs/2026-11-15_feed_session_pdf_report.artifact.md)
- [Pending Share Candidate Recovery (2026-11-15)](file:///E:/Bread-Lab/docs/walkthroughs/2026-11-15_pending_share_candidate_recovery.artifact.md)
- [Waterview Bakehouse Logo Card Refinement (2026-10-12)](file:///E:/Bread-Lab/docs/walkthroughs/2026-10-12_waterview_bakehouse_logo_card_refinement.artifact.md)
- [Warm Web Share Acquisition Hardening & End-to-End Verification (2026-10-07)](file:///E:/Bread-Lab/docs/walkthroughs/2026-10-07_warm_web_share_acquisition_hardening.artifact.md)
- [Candidate Commit Unassigned Blocked Maestro Verification (2026-10-05)](file:///E:/Bread-Lab/docs/walkthroughs/2026-10-05_candidate_commit_unassigned_blocked_maestro_verification.artifact.md)
- [Candidate Commit Boundary & Recipe Persistence Protection (2026-10-05)](file:///E:/Bread-Lab/docs/walkthroughs/2026-10-05_candidate_commit_boundary_and_persistence_protection.artifact.md)
- [Candidate Inbox on Landing Page Workbench (2026-10-05)](file:///E:/Bread-Lab/docs/walkthroughs/2026-10-05_candidate_inbox_landing_page.artifact.md)
- [Candidate Review: Maestro Proof of Life & Phase Content Preservation (2026-10-04)](file:///E:/Bread-Lab/docs/walkthroughs/2026-10-04_candidate_review_maestro_proof_of_life.artifact.md)
- [Portable Recipe Import, Web Extraction & Baker Review Flow (2026-10-04)](file:///E:/Bread-Lab/docs/walkthroughs/2026-10-04_portable_recipe_import_acquisition.artifact.md)
- [Recipe Picker Presentation Enhancement (2026-10-01)](file:///E:/Bread-Lab/docs/walkthroughs/2026-10-01_recipe_picker_presentation_enhancement.artifact.md)
- [Ingredient Scaling Architecture & Vocabulary Refinement (2026-09-30)](file:///E:/Bread-Lab/docs/walkthroughs/2026-09-30_ingredient_scaling_architecture.artifact.md)
- [Multi-Device Responsive UI & Font Scaling (2026-09-26)](file:///E:/Bread-Lab/docs/walkthroughs/2026-09-26_multi_device_responsive_ui.artifact.md)
- [Recipe Runner Navigation Fix (2026-09-25)](file:///E:/Bread-Lab/docs/walkthroughs/2026-09-25_recipe_runner_navigation_fix.artifact.md)
- [Diagnostic Bake Finishing & Version Numbering (2026-09-25)](file:///E:/Bread-Lab/docs/walkthroughs/2026-09-25_diagnostic_bake_finishing_and_version_numbering.artifact.md)
- [PD-Informed State Estimator & Validation Harness (2026-09-25)](file:///E:/Bread-Lab/docs/walkthroughs/2026-09-25_pd_informed_state_estimator_refactoring.artifact.md)
- [Feed Planner Nudge & Calibration Refinements (2026-09-20)](file:///E:/Bread-Lab/docs/walkthroughs/2026-09-20_feed_planner_nudge_and_calibration_refinements.artifact.md)
- [Self-Healing Active Bake Zombie Cleanups (2026-09-20)](file:///E:/Bread-Lab/docs/walkthroughs/2026-09-20_self_healing_zombie_bake_cleanups.artifact.md)
- [Automatic Removal of Reviewed Bakes (2026-09-19)](file:///E:/Bread-Lab/docs/walkthroughs/2026-09-19_automatic_removal_of_reviewed_bakes.artifact.md)
- [Isolated Bulk Estimators for Concurrent Bakes (2026-09-19)](file:///E:/Bread-Lab/docs/walkthroughs/2026-09-19_isolated_bulk_estimators.artifact.md)
- [Android SDK 36 Device Compatibility & Versioning (2026-09-18 PM)](file:///E:/Bread-Lab/docs/walkthroughs/2026-09-18_android_sdk_36_device_compatibility.artifact.md)
- [Code Audit & Resilience Reinforcement (2026-09-18)](file:///E:/Bread-Lab/docs/walkthroughs/2026-09-18_code_audit_and_resilience_reinforcement.artifact.md)
- [Universal Data-Driven LaTeX Equation Parser (2026-09-16)](file:///E:/Bread-Lab/docs/walkthroughs/2026-09-16_universal_latex_parser.artifact.md)
- [Science Hub Restructuring & Scholarly Articles Integration (2026-09-15)](file:///E:/Bread-Lab/docs/walkthroughs/2026-09-15_science_hub_restructuring.artifact.md)
- [Advanced Diagnostics & Iteration Workflow (2026-09-13)](file:///E:/Bread-Lab/docs/walkthroughs/2026-09-13_advanced_diagnostics_and_iteration_workflow.artifact.md)
- [Diagnostic Notes Integration (2026-09-12)](file:///E:/Bread-Lab/docs/walkthroughs/diagnostic_notes_integration.artifact.md)
- [Android Build Stabilization (2026-09-11)](file:///E:/Bread-Lab/docs/walkthroughs/2026-09-11_aab_build_stabilization.artifact.md)
- [Diagnostic Stability & PDF Naming Improvements](file:///E:/Bread-Lab/docs/walkthroughs/diagnostic_stability.artifact.md)
- [Concurrent Active Bakes (2026-09-07)](file:///E:/Bread-Lab/docs/walkthroughs/2026-09-07_concurrent_active_bakes.artifact.md)
- [Recipe Deck Navigation & Label Refinement (2026-09-07)](file:///E:/Bread-Lab/docs/walkthroughs/2026-09-07_recipe_deck_navigation.artifact.md)
- [Android Migration & Play Store Compliance](file:///E:/Bread-Lab/docs/walkthroughs/android_migration.artifact.md)
- [Expo Bundling and Dev Client Fix](file:///E:/Bread-Lab/docs/walkthroughs/expo_bundling_and_dev_client_fix.artifact.md)
- [Universal JSON Card Architecture v1.2.0](file:///E:/Bread-Lab/docs/walkthroughs/Universal%20JSON%20Card%201.2.0%20Walkthrough.artifact.md)

---

> [!TIP]
> **Agent Workflow**: When starting a new complex task, I will look in `docs/briefs/` for any specific guidance you've provided before creating an implementation plan in `docs/architectural/`.
