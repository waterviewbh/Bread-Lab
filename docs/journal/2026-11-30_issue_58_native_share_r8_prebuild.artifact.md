# Issue #58 — Native Share Receiver and R8 Prebuild Reproducibility

**Status:** Ready to close
**Session:** November 29–30, 2026
**Source commits:** Alpha-10 `0491441`; Alpha-11 `e06ef4e` and `62231bb`
**Review scope:** Alpha-10 / Alpha-11 implementation and release validation. Alpha-12 HEAD is outside this issue's verification scope.

## Problem

The Alpha-10 isolated verification showed that `expo-build-properties` generated both release switches as true, but a clean Expo Android Prebuild deleted the tracked `ShareReceiverActivity.kt` from the generated `android/` directory. The fresh release Gradle file selected `proguard-android.txt`, while the original ignored local Android project selected `proguard-android-optimize.txt`. The fresh app rules contained only Reanimated and TurboModule keep rules.

An Expo build from a clean checkout could therefore lack the native share integration and use a different ProGuard default than the local project.

## Root Cause

The receiver lived under Expo's regenerated `artifacts/sourdough/android/` tree, and its four companion Kotlin sources were available only in the ignored local native tree. The app config's `android.intentFilters` placed SEND on generated `MainActivity`; it did not generate the receiver activity, its theme, or the React Native package registration.

Expo SDK 54's generated app Gradle template used `getDefaultProguardFile("proguard-android.txt")`. The Alpha-10 build-properties options enabled minification and resource shrinking but did not change that default file.

## Change

A custom Expo config plugin at `artifacts/sourdough/plugins/withBreadLabAndroid.js` now copies five canonical Kotlin files from tracked `artifacts/sourdough/native/share/` into the generated package directory.

It:

- Adds one exported, no-history `ShareReceiverActivity` with a transparent theme and an `ACTION_SEND` / `DEFAULT` / `text/plain` filter.
- Registers `StagedShareBridgePackage` in `MainApplication`.
- Selects `proguard-android-optimize.txt` while retaining `proguard-rules.pro`.
- Keeps the native source files outside the generated Android directory so clean Prebuild can reproduce them.
- Removes the SEND filter from `MainActivity`.

The receiver's original tracked content was moved unchanged; its Git blob remained `d0435268616cee65e405944c178c34edef8dbdb0`.

The receiver continues to stage nonblank shared `EXTRA_TEXT` and optional `EXTRA_SUBJECT` in native preferences for the JavaScript bridge. It does not stage `ACTION_SEND_MULTIPLE` or URI payloads.

No new keep rules were added. The broader rules in the original ignored local `proguard-rules.pro` were not treated as authoritative without a demonstrated dependency requirement.

Alpha-11 initially committed the app config and deletion of the generated receiver at `e06ef4e`; the five canonical sources, plugin, and focused test were committed separately at `62231bb`.

## Prebuild Verification

In the disposable `E:\Bread-Lab-alpha10-r8-verify` worktree, frozen-lockfile installation passed with pnpm 9.15.9 and `expo-build-properties` 1.0.10.

`pnpm.cmd exec expo config --type prebuild --json` showed both release options as true.

`pnpm.cmd exec expo prebuild --platform android --clean --no-install` completed after the plugin changes. The generated:

- `android/gradle.properties` contained `android.enableMinifyInReleaseBuilds=true` and `android.enableShrinkResourcesInReleaseBuilds=true`.
- `android/app/build.gradle` applied those properties to `minifyEnabled` and `shrinkResources` and referenced both `proguard-android-optimize.txt` and `proguard-rules.pro`.
- Package directory contained all five Kotlin files; the receiver matched its canonical source by Git hash.
- Manifest contained one receiver activity and the intended SEND filter.
- `MainApplication.kt` registered the native package.

A second isolated `pnpm.cmd exec expo prebuild --platform android --no-install` completed while reusing `android/`.

`node --test plugins/withBreadLabAndroid.test.js` passed 4/4 tests for source copying, manifest and theme idempotence, package registration, and ProGuard selection. `git diff --check` passed in the original checkout.

The original checkout's ignored Android directory and seven pre-existing untracked paths were preserved. No release build, EAS build, commit, or push was performed by the implementing agent. The source files and plugin were later committed by the user.

## Independent Review

The implementation addresses the two identified reproducibility defects at the correct source-of-truth boundary.

The canonical native sources are tracked outside the generated Android project, and the custom config plugin restores the required native integration during Prebuild. This avoids depending on a developer's ignored local Android directory.

The plugin uses Expo config-plugin mods for the manifest, styles, MainApplication, app Gradle file, and native source placement. Its Gradle transformation expects a particular generated template expression and fails if that expression is absent. This is a reasonable fail-fast choice for the current SDK/template, though it should be revisited if Expo or the Android Gradle Plugin changes the generated template.

The decision not to copy broad keep rules from the ignored local project was appropriate. Keep rules should be justified by actual dependency or runtime requirements, not copied merely because they existed in a local build.

The implementation's share contract remains intentionally limited to `ACTION_SEND` with text payloads. `ACTION_SEND_MULTIPLE` and URI-based sharing are not part of this change.

## Release Validation

### EAS release artifact inspection

The generated Android build artifact archive showed:

- `android.enableMinifyInReleaseBuilds=true`
- `android.enableShrinkResourcesInReleaseBuilds=true`
- Release Gradle configuration consuming both settings.
- `proguard-android-optimize.txt` and `proguard-rules.pro` selected for the release build.

This confirmed that the Prebuild configuration reached the EAS-generated Android project.

### Production AAB inspection

The production AAB was inspected directly rather than relying only on Gradle configuration or task output.

The bundle contained:

- R8 compiler metadata identifying R8 8.11.18.
- R8 optimization metadata at `BUNDLE-METADATA/com.android.tools/r8.json`.
- A retained R8 mapping file.
- Metadata reporting code shrinking, obfuscation, and optimization enabled.
- A single DEX file measuring 7,139,292 bytes uncompressed (approximately 6.81 MiB).

The Gradle task execution profile did not list `:app:minifyReleaseWithR8` or an obvious resource-shrinking task. Considered in isolation, this was a concern. Direct AAB inspection resolved the R8 execution question: the bundle itself contains the compiler metadata and mapping output.

### Device validation

The production AAB was converted into an installable APK set with bundletool 1.18.3 and installed on the existing `Pixel_9_Pro_Prod` emulator.

Observed functional results:

- Application launched successfully.
- Navigation and general app interaction worked.
- A candidate recipe was created.
- The candidate was promoted.
- A shared recipe successfully arrived in Bread Lab as a candidate through the Android Share flow.

The user had also closed and reopened the app during this testing session. Persistence across that restart was not separately documented as a confirmed acceptance result.

The successful share test is important because it exercises the native Share Receiver path in an actual release build, not merely the generated manifest and source files.

### Google Play assessment

A subsequent EAS package was rebuilt after correcting `version.json`. That newer candidate was inspected in Google Play Console before publication to the internal testing track.

Play Console reported:

- **DEX code optimization:** High
- **Obfuscation:** 89%
- **R8 configuration:** Full Mode
- **Total uncompressed DEX size:** 7.14 MB
- **16 KB memory page size:** Supported
- Resource Shrinking and Resource Shrinking Optimized listed in the R8 configuration summary.
- Repackage Classes listed in the R8 configuration summary.
- An AGP 9.0 upgrade recommendation.

The optimization and shrinking percentage fields displayed dashes. The DEX size is below Google's 10 MB threshold for enforcing minimum optimization percentages, so those dashes are not evidence of a failed optimization.

The AGP 9.0 recommendation is informational and is not a blocker for this issue.

The Play Console assessment belongs to the newer `version.json`-corrected candidate. The earlier AAB inspection and this later Play assessment are separate pieces of evidence; they should not be represented as inspection of the same binary.

The candidate is being submitted to **Internal testing**, not Production. No public production rollout is authorized or required for this issue's acceptance.

## Remaining Limitations and Deferred Work

- `ACTION_SEND_MULTIPLE` and URI payload support remain outside the receiver's current contract.
- Persistence after application restart was not separately recorded as a completed acceptance test.
- AGP 9.0 upgrade is deferred as optional build-tool maintenance.
- No additional keep rules are justified by current evidence.
- Further resource-shrinking investigation is not required to close this issue. The release configuration and Play assessment provide sufficient evidence for the intended scope.

These are limitations or future considerations, not blockers to the central objectives of Issue #58.

## Acceptance and Closure

The central objectives are satisfied:

1. Clean Expo Prebuild reproducibly generates the native Share Receiver and its required bridge registration.
2. Release builds receive the intended R8 Full Mode configuration.
3. R8 execution, code shrinking, obfuscation, optimization, and mapping retention are confirmed from the actual release bundle.
4. The production release build launches and successfully receives a shared recipe as a candidate on the production emulator.
5. Google Play independently reports High DEX optimization, 89% obfuscation, and 16 KB page-size support for the newer release candidate.

**Recommendation: Close Issue #58.**

The implementation and verification objectives are complete. Internal testing may continue as release validation, but further testing, a production rollout, or an AGP upgrade is not a prerequisite for closing this issue.
