# Session: Issue #89 Establishing One Validated Local Identity Contract (2026-10-26)

## a) Problem
The local authentication accessors (`getStoredToken()` and `getStoredUser()`) independently read credentials without validating their relationship. `auth.ts` allowed persisting a token and profile whose IDs differed, and candidate storage independently used profile IDs with silent fallback to anonymous when absent or malformed.

## b) Root Cause
Split authority between local auth tokens and user profiles in AsyncStorage, combined with missing transactional validation across accessors and fallback mechanisms masking identity-integrity errors as NLA/anonymous.

## c) Change
- Strengthened `auth.ts` to enforce a strict validated local identity contract where both keys must be present, valid, non-blank, and `user.id === token`. Any integrity failure fails closed with an error.
- Updated `candidateStorage.ts` to use validated identity and remove fallback-to-anonymous on identity errors.
- Corrected `clearAuth()` verification to verify raw key absence directly.
- Updated `api.ts` read methods (`recipes.list`, feed/bake lists and active queries) to fail closed on identity errors instead of falling back to device-scoped reads.
- Added comprehensive unit tests in `authError.test.ts`, `apiOwnership.test.ts`, and `candidateIsolation.test.ts`.

## d) Verification
- Executed focused test suites: `npx jest authError candidateIsolation apiOwnership`.
- Test Suites: 3 passed, 3 total.
- Tests: 61 passed, 61 total.
