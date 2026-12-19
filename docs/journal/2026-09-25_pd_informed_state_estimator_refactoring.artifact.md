# Session Journal: PD-Informed State Estimator Refactoring & Validation Harness
**Date**: 2026-09-25
**Version**: 2.5.1

## Summary
Refactored the sourdough bulk fermentation engine in `lib/bulkFermentEngine.ts` into a transparent, 8-layer **PD-Informed State Estimator** with historical thermal exposure integration, exact progress-space proportional/derivative rate scaling ($\epsilon_P, \epsilon_D$), phase-start target rise latching, and composite confidence quality scoring. Built a pure, re-usable **Validation Harness Module** (`lib/validationHarness.ts`), established a permanent 6-bake regression benchmark, and promoted the **2-Hour P-Memory Window** ($\epsilon_{P, 2\text{h}}$) to the production default.

## Tasks Accomplished

### 1. Core Engine Refactoring (`lib/bulkFermentEngine.ts` & `lib/recipeTypes.ts`)
- **8-Layer Pure Pipeline Architecture:** Refactored engine into 8 modular layers: Normalization, Normalized State, Thermal Exposure Integration, Observed Trend Estimation, P/D Rate Correction, Trajectory Integration (Newton Cooling), Confidence & Diagnostics, and State Payload Serialization.
- **Single Temperature Rate Source:** Eliminated $Q_{10}$ double-counting by anchoring thermal exposure directly to `DOUGHLAB_PRIOR_TABLE` rates ($r_{\text{table}}(T, \text{inoc}) = \frac{1}{D(T, \text{inoc})}$).
- **Exact Progress-Space Signals:** Defined dimensionless error signals $\epsilon_P = p_{\text{observed}} - p_{\text{expected}}$ and $\epsilon_D = \frac{r_{\text{obs}} - r_{\text{base}}}{r_{\text{base}}}$, scaling baseline rate via bounded multiplier $S_{\text{PD}} = \text{clamp}(1 + C(K_p \epsilon_P + K_d \epsilon_D), 0.33, 2.50)$.
- **Production Default Promotion:** Set `pMemoryHorizonMs = 7200000` (2 Hours) as the production default in `computeBulkFermentState`, while preserving `pMemoryHorizonMs = null` as an explicit full-history rollback/reference path.
- **Causal Volume Interpolation:** Implemented `getInterpolatedVolumeAt` and `computeWindowedDisagreement` over $[t_{\text{win\_start}}, t]$ with zero future leakage.

### 2. Automated Validation Harness (`lib/validationHarness.ts` & `lib/__tests__/validationHarness.test.ts`)
- **Pure Replay Evaluator:** Built `evaluateBakeSession` and `evaluateCorpus` to causally replay bake sessions observation-by-observation and calculate standardized benchmark metrics (Active Forecast MAE/MBE, Final Pre-Target MAE/MBE, Median Absolute Error, Milestone MAEs).
- **Multi-Estimator Comparison Engine:** Implemented `compareEstimators` for side-by-side comparison of current production default (H=2h) vs. full-history reference (H=null) vs. candidate estimators.
- **Permanent 6-Bake Regression Corpus:** Established permanent regression fixtures and verified 100% exact numerical match with benchmark metrics.
- **Regime Slicing:** Automatically aggregates performance across environmental and formulation regimes (cool vs warm, low/high inoc, fold events, early/late stage).

### 3. Diagnostic Audit & Controlled Counterfactual Replays
- **Stepwise Error Decomposition:** Proved that Bake 3's $+100.8 \text{ minute}$ late overestimation error at $t=7.0\text{h}$ under full-history P consisted of $+45.6 \text{ min}$ baseline duration mismatch at 66°F and $+55.2 \text{ min}$ coupled proportional rate penalty.
- **P-Memory Window Expiration:** Demonstrated that 2-hour P-memory reduces Bake 3 late overestimation error by **68.4 minutes** ($10.68\text{h} \to 9.54\text{h}$) as stale historical lag expires outside the window, while improving final pre-target MAE by **24.3%** ($23.9 \text{ min} \to 18.1 \text{ min}$).
- **Naive Baseline Benchmark:** Proved the full V2 estimator achieves a **56.2% error reduction** compared to static prior tables ($\text{MAE} = 23.1 \text{ min}$ vs $52.7 \text{ min}$).

### 4. Hierarchical Telemetry Specification (`telemetry_specification.artifact.md`)
- Formulated a 4-tier telemetry collection specification to guide future real-world data collection ($T_{\text{core}}$ vs $T_{\text{surface}}$, pre/post retard volume logs, container geometry, total dough mass, starter feed age/vitality, flour grain blend, pH trajectory, sensory scores).

## Obstacles Overcome
- **Stale Lag Memory Compounding:** Discovered that full-history P ($\epsilon_{P, \infty}$) retained historical lag memory long after current rate $r_{\text{obs}}$ recovered, causing $S_{\text{PD}}$ to over-damp baseline rate late in cool-temperature bakes. Implementing finite windowing over $H_P = 2.0 \text{ hours}$ allowed stale lag to expire cleanly as current rate recovered.
- **Target Volume Movement Distortion:** Separated target rise decisions (latched at start based on thermal momentum) from rate estimation, preventing mid-bake target shifts from corrupting velocity estimates.

## Verification
- **Test Suite Status:** 100% pass rate across 40 unit, integration, characterization, expiration, and validation harness test suites (`npm test`).
