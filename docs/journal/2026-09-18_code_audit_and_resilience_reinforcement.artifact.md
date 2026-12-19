# Code Audit Journal & Maintenance Recommendations

## Audit Summary (2026-09-18)

The project has undergone a foundational audit and refactoring to address fragility in the startup sequence, local storage integrity, and mobile runtime boundaries.

### 1. Key Improvements
*   **Initialization Integrity:** A **Hydration Gate** was added to `_layout.tsx`, ensuring the splash screen only hides once critical local data (Preferences, Sync) has been successfully read from `AsyncStorage`.
*   **Defensive Parsing:** The `safeParse` utility now protects the app from crashes caused by corrupted storage data or unexpected schema changes. It includes type validation and shallow object merging.
*   **Write Safety:** A `storageMutex` was implemented to prevent race conditions during rapid, concurrent writes to `AsyncStorage` (e.g., rapid dough-fold logging).
*   **Schema Evolution:** An explicit **Migration Pipeline** was established, allowing the app to safely transform legacy data (e.g., Schema V1 -> V2) during the startup phase.
*   **Runtime Resilience:** Timers for fermentation and bakes were verified to use absolute timestamp deltas, ensuring they survive background suspension. Lifecycle cleanup blocks were reinforced to prevent memory leaks.

### 2. Verification Results
*   **Type Check:** High-level project type errors remain (pre-existing debt), but audit-specific regressions in `history.tsx` and `recipeStorage.ts` were identified and corrected.
*   **Migration Pass:** The pipeline successfully treats unversioned data as "Version 1", ensuring no data loss for established users.
*   **Timer Pass:** `useActiveBakeTimer` and `useBulkFermentTimer` correctly calculate deltas via `Date.now()`, making them immune to JS thread freezing.

---

## Ongoing Maintenance Recommendations

### A. Progressive Type Strictness
While `noImplicitAny` is ON, the codebase still heavily relies on `any` for complex data objects (especially in `recipeTypes.ts`).
*   **Recommendation:** Gradually replace `any` with Zod schemas or strict Interfaces. Use the `validate` callback in `safeParse` to enforce these shapes at the storage boundary.

### B. Linting Enforcement
The new `.eslintrc.js` configuration is active but needs automated enforcement in the CI pipeline.
*   **Recommendation:** Add a `lint` script to `package.json` and ensure it runs on every Pull Request to catch missing `useEffect` dependencies before they reach production.

### C. Storage Key Centralization
Storage keys are scattered across `recipeTypes.ts` and `storageUtils.ts`.
*   **Recommendation:** Migrate all hardcoded strings in `AsyncStorage` calls to the `APP_STORAGE_KEYS` object in `storageUtils.ts` to ensure the "Local Data Wipe" remains exhaustive.

### D. Offline-First Error UI
The app handles sync failures via toasts, but "Silent Failures" during initial hydration can still lead to a "Flash of Empty State".
*   **Recommendation:** Standardize the `isLoaded` skeleton pattern used in `ActiveBakeSection` across all top-level tabs.

---

### 3. Ongoing Maintenance & Audit Schedule

To prevent technical debt, race conditions, and schema drift from re-entering the codebase as Bread Lab grows, follow this recurring maintenance rhythm:

* **Continuous (Per Pull Request / Commit):**
  * Run `pnpm run typecheck` and `npx eslint .` to block missing `useEffect` dependencies, untyped state, or unsafe storage calls before merging.

* **Monthly / Feature Releases:**
  * Run recent Git Churn vs. Complexity analysis (`git log --since="90 days ago" --format=format: --name-only | sort | uniq -c | sort -rg | head -20`) to spot newly bloated context files or hooks in `artifacts/sourdough/`.

* **Major App Releases (e.g., Schema V2 -> V3):**
  * Run offline hydration and migration tests. Inject legacy JSON shapes into `lib/migrationPipeline.ts` to confirm non-destructive data transformation before submitting App Store bundles.

* **Quarterly / Dependencies & SDK Bumps:**
  * Audit Expo SDK updates, native module permissions (camera/storage), and `AppState` lifecycle handlers for deprecated APIs or unhandled OS suspension changes.
