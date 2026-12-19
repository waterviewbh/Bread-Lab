# Session: Bulk Fermentation Engine Overhaul & Thermal Modeling (2026-09-15)

Overhauled the Proportional-Derivative (PD) completion engine inside `bulkFermentEngine.ts` to solve step-function lookup cliffs, implement a proportional thermal prediction loop based on Newton's Law of Cooling, and integrate the missing recipe parsing metrics.

## 🛠️ Infrastructure & Mathematical Models

### 1. 2D Bilinear Table Interpolation
- **Cliff Removal:** Replaced the rigid discrete 10% | 20% | 30% inoculation columns and exact temperature rows from `DOUGHLAB_PRIOR_TABLE` with a continuous bilinear surface lookup (`interpolateExpectedDuration`).
- **Stability:** Eliminates a jarring 2.5-hour timeline drop when a recipe's inoculation moves slightly from 15% to 16%.

### 2. Newton's Law of Cooling Integration
- **Predictive Trajectory:** Added a forward-looking exponential temperature decay loop ($e^{-kt}$) with a default thermal inertia value $k = 0.4 \text{ hr}^{-1}$ modeling standard 1–2 kg home dough mass containers.
- **Dynamic Adaptability:** If an ambient room temperature is logged, the engine projects the future dough core temperature over 10-minute simulation intervals to continuously recalculate the remaining biological fermentation velocity rather than assuming temperature stays perfectly static.

### 3. Metric Regularization & Recipe Multipliers
- **Hydration Plateau:** Refactored the hydration scaling heuristic to cap its duration reduction at a maximum of $8\%$ (plateauing past $80\%$ hydration). This aligns with the physical reality where ultra-high hydration doughs leak gas and spread laterally rather than accelerating volumetric expansion infinitely.
- **Salt & Sugar Multipliers:** Wired up the previously unused fields from `recipeUtils.ts` into the prior calculation loop. Baseline duration scales linearly by $+10\%$ per $1\%$ salt delta from a $2.0\%$ baseline, and adds a $+15\%$ padding factor if osmotic enrichment sugars or fats are processed.

### 4. Verification
- All syntax, type constraints, and logical boundaries were validated with clean passing results and zero compilation or lint errors.
