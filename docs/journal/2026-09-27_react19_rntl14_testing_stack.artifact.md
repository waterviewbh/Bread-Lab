# Journal: React 19 & RNTL v14 Testing Infrastructure Baseline (2026-09-27)

## Summary
Successfully corrected and verified the automated testing infrastructure for `@workspace/sourdough` on **React 19.1.0** and **React Native 0.81.5** (Expo SDK 54).

## Known-Good Baseline Stack

```text
React:                  19.1.0
React Native:           0.81.5
Expo SDK:               54.0.35
jest-expo:              54.0.18
@testing-library/rn:    14.0.1
react-test-renderer:    19.1.0
test-renderer:          1.3.0 (Official RNTL v14 React 19 concurrent renderer peer dependency)
Act Environment Flag:   IS_REACT_ACT_ENVIRONMENT = true
Polyfills:              0 ad-hoc timer polyfills
Passing Baseline:       7 / 7 Test Suites (49 / 49 Individual Tests PASS)
```

## Key Invariants & Architectural Lessons

1. **RNTL v14 `renderHook` is Async**:
   In RNTL v14 (React 19 concurrent root line), `renderHook` returns a `Promise`. Test callbacks MUST `await renderHook(...)`, `await rerender(...)`, and `await unmount()`.

2. **`test-renderer` Dependency Provenance**:
   Verified via `pnpm why test-renderer` that `test-renderer@1.3.0` is an explicit peer dependency of `@testing-library/react-native@14.0.1` required for React 19 concurrent root rendering.

3. **Minimal Jest Setup**:
   All ad-hoc `setTimeout` global overrides were removed from `jest.setup.js`. `jest-expo@54.0.18` provides native module asset stubs and mock setups natively.

4. **Zero Estimator Code Modifications**:
   The entire testing migration was achieved without touching production estimator code in `bulkFermentEngine.ts`.

5. **Input-Hardening Fuzz Test**:
   The fuzzing suite in `validationHarness.test.ts` serves as a numerical robustness and input-hardening guardrail (verifying no `NaN`/`Infinity`, bounded confidence scores, and valid diagnostic codes under noisy telemetry).
