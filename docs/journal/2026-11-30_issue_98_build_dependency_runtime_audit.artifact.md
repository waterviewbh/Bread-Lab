# Issue #98 — Build, Dependency, and Runtime Health Audit

**Status:** Audit passes 1–6 recorded; no remediation authorized
**Session:** November 29–30, 2026
**Checkout examined:** `the-bakers-bench` at `8685d94f6aec905a6b37410a9c2ac584320a18ef` (2.7.0 alpha-12)

## Problem

The audit needed to separate deprecation notices, dependency placement, pnpm and EAS configuration, Metro/Expo warnings, and release-artifact evidence from demonstrated app or build defects. Pre-existing modified and untracked work had to remain untouched.

## Root Cause

No single application defect was established. The original npm debug log for `npx eas-cli@latest --version` selected `eas-cli@27.11.0` and recorded `http-call@5.3.0` through `@expo/plugin-warn-if-update-available`; `rimraf@2.4.5`, `glob@6.0.4`, and `inflight@1.0.6` followed the EAS CLI tooling path through `@expo/rudder-sdk-node → @expo/bunyan → bunyan → mv`. The app separately has `inflight@1.0.6` through `react-native → glob@7.2.3`. These notices alone establish neither a security advisory nor a runtime failure.

## Change

Documentation only: this entry consolidates the read-only findings. No source, configuration, dependency, asset, native project, build artifact, or Git state was changed during the audit.

- The supplied successful production EAS install for build `2e509482-779e-4d9c-be9c-0ac5ed7ea654` ran on Linux with pnpm 10.14.0 using `pnpm install --frozen-lockfile`. It installed 1,619 packages across nine workspace projects from an up-to-date lockfile.
- Root `.npmrc` intentionally uses `virtual-store-dir=E:/p` for Windows long paths. Windows treats it as an absolute drive path; POSIX treats it as relative. The Linux install succeeded; its actual virtual-store location was not recorded.
- Expo CLI's manifest asset resolver emits the generic asset warning after catching an error. The configured icon, splash, and favicon point to one existing readable PNG. The warning's original triggering conditions and user-visible effect were not established.
- Metro watches the workspace, searches app and root modules, blocklists non-source paths, and canonicalizes React-family imports on non-Windows platforms. Comments document a duplicate-React workaround and a Windows ESM-path exception. No current failure from either branch was reproduced.
- Several app `devDependencies` are imported by runtime source, including Expo Router, AsyncStorage, fonts, print/share modules, gestures, Reanimated, safe-area context, and SVG. The EAS install log does not itemize package inclusion or prove each module's presence in the final bundle. No missing-module failure was demonstrated.
- The app resolves its pinned `@expo/cli@54.0.23` locally; the root also contains `54.0.25`. This explains the observed version difference without demonstrating a defect.
- Issue #58 records direct R8 inspection and successful Share Receiver use from one AAB-derived emulator installation. Google Play assessed a later rebuilt candidate. No checksum in the available records links the EAS build, inspected AAB, emulator package, and Play candidate as one binary.

## Verification

The investigation used read-only source, lockfile, npm log, and prior build-record inspection. Initial and final Git status matched within each pass. No tests, installs, Prebuild, Metro runs, Gradle or EAS builds, uploads, or cache clearing were performed.

**Conclusion:** No production build, runtime dependency, Metro/Expo configuration, or artifact-integrity defect was demonstrated. Preserve current behavior. Material remaining evidence is the original manifest-warning log and response, package-level production bundle evidence if a missing module is suspected, and artifact checksums/build metadata if exact release provenance must be established. Any remediation requires a separate, bounded proposal and authorization.
