# Session: Candidate Loading with Missing Native Staged-Share Bridge (2026-12-05)

## Problem

On the Pixel 9 Pro Play Store build believed to be v2.6.1 zeta-14, Extract Candidate closed the paste modal but the Candidate list remained empty. Logcat reported that native staged-share peek was unavailable during startup and Candidate refresh.

## Root Cause

The reported v2.6.1 zeta-14 source snapshot expected `StagedShareBridgeModule.peekStagedShares` in JavaScript but preceded the Kotlin module and Expo config plugin. In the current source, the plugin copies the native share files and registers `StagedShareBridgePackage` in generated `MainApplication.kt`; the generated Android tree contains both. Separately, `loadCandidates()` rejected before reading persisted AsyncStorage Candidates when native peek was unavailable. The installed Play binary was not inspected directly, so its exact contents remain unverified.

## Change

Updated `artifacts/sourdough/lib/candidateStorage.ts` to report the specific missing-native-peek error and continue reading persisted Candidates for the captured workspace. Other staged-share, identity, and storage failures still reject. Added a focused regression test in `artifacts/sourdough/lib/__tests__/candidateWorkspaceIntegrity.test.ts`. No Candidate data, keys, native plugin, or extraction logic changed.

## Verification

`pnpm.cmd exec jest lib/__tests__/candidateWorkspaceIntegrity.test.ts --runInBand`: 42 tests passed, including the new persisted-Candidate fallback case. The existing plugin test covers source copying and registration, but its run did not return a result in this session. TypeScript, production AAB, R8 output, Pixel callability, and end-to-end Candidate insertion were not verified. A production build from source containing the native bridge and device validation remain open; nothing was published.
