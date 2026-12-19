# Journal Entry: Android Build Stabilization (2.4.0)
**Date:** September 11, 2026

## Objective
Restore the "Bread Lab" (Sourdough) Android App Bundle (`.aab`) to a production-ready state, ensuring maximum device compatibility in the Google Play Console and resolving persistent IDE Code Analysis errors.

## Key Build & Compatibility Fixes

### 1. Hardware Feature Decoupling
To resolve the "0 supported devices" error in the Play Console, we explicitly declared that certain hardware components are optional. This ensures that devices like tablets or specialized phones without a camera, GPS, or microphone can still install the app.
- Added `<uses-feature>` for `android.hardware.camera`, `microphone`, and `location` with `android:required="false"`.

### 2. Forward SDK Alignment (API 36)
We synchronized the project with the native requirements of **Expo SDK 54** and **React Native 0.81**.
- **Compile & Target SDK:** Set both to **36** (Android 16).
- **Rationale:** Modern Android libraries (like `androidx.core` and `androidx.navigationevent`) now include AAR metadata that mandates compiling against SDK 36. This "Forward Only" strategy satisfies these requirements while keeping the app compatible with stable Android 14+ behavior.

### 3. Native Versioning Synchronization
Aligned the native Android build configuration with the project's single source of truth (`version.json`).
- Updated `versionCode` to **23**.
- Updated `versionName` to **2.4.0**.

### 4. Workspace & Lockfile Integrity
Corrected a version mismatch that was pulling in incompatible dependencies.
- Downgraded `expo-clipboard` to **~8.0.7** to match the Expo 54 environment.
- Performed a workspace-wide `pnpm install` to heal the `pnpm-lock.yaml` and ensure the dependency graph is consistent across all 9 internal projects.

## IDE Health & Resolution Improvements

### 5. Manifest Path & Class Resolution
Resolved "Unresolved class" and "Attribute not allowed" errors in the `AndroidManifest.xml` by improving how the IDE indexes the nested sub-project.
- Switched to **Fully Qualified Names (FQN)** for `MainApplication` and `MainActivity`.
- Ensured the `package` attribute and `namespace` are correctly synchronized to link the Android XML schemas.

### 6. IDE Path Consolidation
Cleaned up the internal `.idea/gradle.xml` to use consistent, project-root-relative paths. This prevents the IDE's validator from losing track of the Android SDK when navigating through directory junctions (like `E:/bl`).

### 7. Gradle Optimization
Modernized the build scripts to follow current Android best practices:
- Switched to `layout.buildDirectory` to replace deprecated properties.
- Updated `JavaCompile` blocks to use `.configureEach` for better configuration efficiency.
- Enabled `proguard-android-optimize.txt` for more efficient release builds.
