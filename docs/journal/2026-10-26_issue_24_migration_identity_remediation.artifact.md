# Session Journal: Issue #24 Migration Identity & Ownership Isolation Remediation

**Date**: October 26, 2026
**Author**: AI Agent & Senior Android Developer
**Branch**: `the-bakers-bench`

---

## 1. Problem
During manual testing of account switching (Account Padme), two primary regressions occurred:
1. The Theories list display count doubled from 8 to 16 with duplicate recipe rows on Supabase.
2. Eight migrated recipe rows acquired server timestamps (`2026-10-26 02:33 UTC`) matching the moment of migration rather than preserving original local creation dates.

---

## 2. Root Cause
1. **Local-Remote ID Remapping Duality**:
   - Ordinary sync (`upsertRecipeRemote()`) uploaded records using local IDs (`recipe.id`).
   - Migration (`migrateLocalDataToAccount()`) generated new random target UUIDs in Pass 1 when the migration ledger was missing or unlinked.
   - Supabase received both local IDs and newly generated target UUIDs, inserting two rows for the same recipe.
   - `recipeStorage.loadAll()` fetched all remote rows and replaced local storage, doubling `recipes.length` from 8 to 16.
2. **Timestamp Omission**:
   - `api.recipes.upsert()` omitted `created_at` from the insert payload, causing Postgres `DEFAULT NOW()` to assign current server time.
3. **Shared-Device Read Contamination**:
   - `ownerFilter()` used `.or(device_id.eq.${deviceId}, user_id.eq.${userId})`, allowing device-scoped orphan records to blend into authenticated user listings across account switches on shared devices.

---

## 3. Change

### Phase 1: Local Data Migration Hardening
- Replaced silent `catch {}` blocks in `migrate.ts` with safe diagnostic warnings.
- Added 9-key verification pass in `clearAllAppData()` (`storageUtils.ts`).

### Phase 2.1: Ownership Isolation
- Updated `ownerFilter()` in `api.ts` to filter **strictly by `user_id.eq.${userId}`** when authenticated.
- Enforced fail-closed session ownership guards in `resolveAndVerifyOwner()` and `api.recipes.duplicate()` in `api.ts`.
- Added 20 regression tests in `apiOwnership.test.ts`.

### Phase 2.2 Step 1: Recipe Creation Timestamp Preservation
- Updated `api.recipes.upsert()` in `api.ts`, `migrate.ts`, and `recipeStorage.ts` to format original `createdAt` timestamps into `created_at` ISO strings.

### Phase 2.2 Step 2: Migration Identity Preservation
- Updated Pass 1 in `migrate.ts` to **preserve existing record IDs by default** (`targetId = record.id`) when no explicit ledger mapping exists.
- Aligned ordinary sync and migration to target the exact same primary key in Postgres (`ON CONFLICT (id) DO UPDATE`).

---

## 4. Verification

Executed the full migration and ownership test suite:
```bash
npx jest lib/__tests__/bulletproofImport.test.ts lib/__tests__/apiOwnership.test.ts lib/__tests__/bakeLifecycle.test.ts lib/__tests__/recipeMigration.test.ts
```
- **Result**: All 4 test suites passed (24 tests total).
- **Documentation**: Documented as an open research item in [2026-10-26_issue_24_migration_and_identity_remediation.md](file:///E:/Bread-Lab/docs/research/2026-10-26_issue_24_migration_and_identity_remediation.md) and linked in [docs/index.md](file:///E:/Bread-Lab/docs/index.md).
