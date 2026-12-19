# Session Journal — Staging Authentication, Account Isolation, and Privilege Hardening (Issue #41)

**Date:** October 12, 2026
**Environment:** Bread Lab staging — Supabase project `qdcqaiojtzmwiwlsjppr`
**Status:** Claiming a win! All authentication blockers resolved, staging RLS hardening verified, cross-account isolation confirmed, and excess privileges revoked.

## a) Problem
1. **Staging Authentication & 42501 Errors**: Unauthenticated app startup and tab navigation (Analytics, Recipe Runner, Feed Planner) triggered `42501 permission denied` errors because client data layers queried hardened tables using the `anon` key.
2. **Candidate Promotion Schema Mismatch**: Promoting candidate recipes failed with `Could not find the 'overview' column of 'recipes' in the schema cache`.
3. **Auth Identity & Profile Provisioning**: Derived identification (`api.auth.identify`) suffered from domain mismatch (`@breadlab.user` vs `@breadlab.com`), missing session establishment during signup, and redundant client-side `public.users` upserts failing RLS race conditions.
4. **Excess Table Privileges**: `authenticated` role retained unnecessary `TRUNCATE`, `TRIGGER`, and `REFERENCES` privileges on personal tables.

## b) Root Cause
1. **Unauthenticated Query Leakage**: Storage and history layers (`recipeStorage.ts`, `history.tsx`) executed Supabase requests even when `token` was absent.
2. **Schema Incompleteness**: Baseline `schema.sql` lacked `overview` on `recipes` and `updated_at`/`in_progress` on `feed_sessions`.
3. **Session Timing & RLS**: Client-side `.upsert()` into `public.users` ran immediately after `signUp()` before active session context (`auth.uid()`) was fully established in the client request cycle.
4. **Over-Privileging**: Default Postgres grants included table-level DDL/maintenance privileges (`TRUNCATE`, `TRIGGER`, `REFERENCES`) alongside standard DML.

## c) Change
1. **Database Trigger**: Installed `handle_new_user()` trigger on `auth.users` with strict metadata validation (`first_name`, `starter_name`) to automatically provision `public.users` profiles securely (`SECURITY DEFINER`).
2. **Local-First Auth Guards**: Guarded `api.recipes.list`, `api.history.feed.list`, `api.history.bakes.list`, and `recipeStorage.loadAll` to skip remote Supabase calls entirely when unauthenticated (`token` is absent).
3. **Schema Alignment**: Updated baseline `schema.sql` and migrations `00010` & `00011` (`overview`, `updated_at`, `in_progress`, `affiliate_items` seed data).
4. **Error Classification & Regression Suite**: Refined `AuthModal.tsx` error classification (mapping existing account conflicts and incorrect keys correctly) and added 5 automated regression tests in `authError.test.ts`.
5. **Privilege Hardening**: Revoked unnecessary `TRUNCATE`, `TRIGGER`, and `REFERENCES` privileges from `authenticated` across all 5 personal-data tables.

## d) Verification
- **Automated Tests**: All 5 regression tests in `authError.test.ts` passed successfully (`PASS`).
- **Cross-Account Isolation**: Staging runtime verification confirmed that Padme querying Leia's specific recipe ID returns zero rows (`[]`) via RLS `auth.uid() = user_id`.
- **Privilege Inventory**: Verified via staging SQL Editor that all 7 public tables have RLS enabled and direct excess privileges removed.
- **UI Render**: Seeded `affiliate_items` in staging and verified successful carousel rendering in Feed Tracker and Recipe Runner.
