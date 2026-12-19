# Optional Portrait Hardware Feature — Version 2.6.1

## Problem
Google Play Console flagged release 2.6.0 (30) because `android.hardware.screen.portrait` was required, restricting availability on devices without that feature.

## Root Cause
The uploaded bundle's manifest treated portrait hardware as required. The checked-in main manifest did not explicitly mark this feature optional; the exact source of the uploaded bundle's requirement has not been verified.

## Change
Declared `android.hardware.screen.portrait` with `android:required="false"` in the main Android manifest for the next build.

## Verification
Inspected the source manifest and confirmed the declaration is present. No build, merged-manifest inspection, device test, or Play Console upload was run. Verify the merged manifest in the next release bundle and confirm the warning clears after upload.
