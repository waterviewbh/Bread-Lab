# Session Journal: AGP Upgrade to 8.13.2 & Buildscript Configuration (2026-09-26)

## 🎯 Objectives
Resolve Play Store R8 / obfuscation issues by upgrading the Android Gradle Plugin (AGP) from `8.11.0` to `8.13.2` in a React Native / Expo project structure without breaking plugin dependencies or jumping to incompatible major versions (e.g., AGP 9.x).

## 🔬 Key Discoveries & Root Cause
- **React Native Plugin Abstraction**: React Native 0.81+ includes `@react-native/gradle-plugin` as a composite build (`includeBuild` in `android/settings.gradle`). The plugin bundles its own version catalog (`libs.versions.toml`), which locks the default AGP version to `8.11.0`.
- **Ephemeral Node Modules**: Directly modifying `node_modules/@react-native/gradle-plugin/gradle/libs.versions.toml` failed because Gradle cached the compiled included build in `android/.gradle/`. Furthermore, changes inside `node_modules` do not persist across `pnpm install` or clean builds.
- **Root Buildscript Precedence**: In Gradle's dependency resolution model, declaring an explicit version and `resolutionStrategy.force` inside the top-level `android/build.gradle` has highest precedence. This overrides the default version requested by `@react-native/gradle-plugin` in a clean, version-controlled manner.
- **Compatibility**: AGP 8.13.2 is fully supported by the project's installed Gradle Wrapper (`8.14.3`), avoiding the breaking DSL and API changes introduced in AGP 9.x.

## 🛠️ Changes Implemented
1. **Configured Top-Level `android/build.gradle`**:
   Added `resolutionStrategy.force 'com.android.tools.build:gradle:8.13.2'` and updated the buildscript dependency to `classpath('com.android.tools.build:gradle:8.13.2')`.
2. **Updated Sub-Workspace Configuration**:
   Applied the identical `8.13.2` explicit version and resolution force in `artifacts/sourdough/android/build.gradle`.
3. **Restored Package Defaults**:
   Reverted manual edits in `node_modules/@react-native/gradle-plugin/gradle/libs.versions.toml` back to standard `8.11.0`.

## ✅ Verification
- Triggered **Sync Project with Gradle Files** (`Ctrl+Shift+O` / Elephant icon) in Android Studio.
- Verified that Gradle successfully resolved AGP **8.13.2** across all root buildscripts without build script errors or plugin version conflicts.
