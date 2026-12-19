# Journal Entry: The Root-Level Versioning Ambush (2.5.0)
**Date:** September 18, 2026

## Objective
Diagnose and resolve the failure of EAS Cloud to acknowledge Version **2.5.0 (24)**, which resulted in builds being stuck on stale metadata (**2.4.0 / 23**) and ultimately led to a "0 supported devices" error in the Google Play Console due to version collisions and manifest synchronization loops.

## The Incident
Despite `version.json` and the subproject `app.config.js` being correctly updated to 2.5.0, EAS Cloud consistently evaluated the app configuration as 2.4.0. This caused the Play Store to reject new uploads because the version code was already in use by a previous release, obscuring the actual diagnostic data for SDK 36 compatibility.

## Root Cause Analysis
The failure was traced to a **monorepo configuration conflict** between the subproject and the workspace root.

### 1. Root-Level Override (`eas.json`)
The primary culprit was the **root-level `eas.json`**.
- **Subproject Config:** `artifacts/sourdough/eas.json` was correctly set to `"appVersionSource": "local"`.
- **Root Config:** The workspace root `eas.json` was hardcoded to **`"appVersionSource": "remote"`**.
- **Result:** When EAS Cloud triggered the build from the root context, the root configuration took precedence. It ignored the local `version.json` and reached out to Expo's remote database, which was still holding the "2.4.0 (23)" state from the previous day.

### 2. Path Resolution Fragility
The subproject `app.config.js` was using a relative `require('./version.json')`. While this worked in local dev, it became unreliable in the EAS Cloud execution environment depending on the working directory from which the build command was issued.

## Resolution & Prevention

### 1. Synchronized Version Source
The root `eas.json` has been updated to explicitly use **`local`** versioning.
```json
"cli": {
  "appVersionSource": "local"
}
```
This ensures that the local `version.json` is treated as the absolute single source of truth, regardless of the build context.

### 2. Absolute Path Resolution
Updated `artifacts/sourdough/app.config.js` to use `path.resolve` and `__dirname`. This guarantees that `version.json` is found correctly even if the build is executed from a different directory in the monorepo.
```javascript
const path = require('path');
const versionData = require(path.resolve(__dirname, './version.json'));
```

### 3. Git Hygiene
- Added `**/android/` and `**/ios/` to `.gitignore`.
- Untracked the auto-generated `android/` folder from the `the-bakers-bench` branch.
- This prevents stale native files from being sent to EAS, ensuring the cloud builder always generates a clean, synchronized native project.

## Lessons Learned
> [!CAUTION]
> In a monorepo, always assume the **Root Config** is the master. Subproject settings are secondary.
> Stale native folders tracked in Git are a silent killer of cloud-build synchronization. Always keep the native builds purely ephemeral in the repository.
