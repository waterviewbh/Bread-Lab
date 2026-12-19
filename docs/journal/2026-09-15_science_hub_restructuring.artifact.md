# Session: Science Hub Restructuring & Scholarly Articles Integration (2026-09-15)

## 📋 Overview
Separated troubleshooting content from conceptual, scholarly mini-articles within the Log's **Resources** tab. This prevents type/schema confusion in the diagnostics workflow while establishing a formal, separate data tracking repository for scientific and mathematical fermentation models.

## 🛠️ Changes Implemented

### 1. Dedicated Data Repository
- **[NEW]** Created `constants/scienceContents.ts` to hold scholarly mini-articles separate from the defect/troubleshooting-oriented `DIAGNOSTIC_SCIENCE` objects.
- Defined specific interfaces: `EngineCorePrinciple` and `EngineScienceArticle`.
- Added the premier scientific deep dive: `The Physics of Bulk Fermentation: Thermal Mass & Rate Tracking` (`bulk_engine_physics`).

### 2. UI Reorganization & Naming Updates
- **[MODIFY]** Restructured `components/log/logManual.tsx` to handle two distinct sections:
  - Renamed the previous card to **"Troubleshooting Deep Dives"** with a descriptive caption focusing on bake defects and targeted single-variable interventions.
  - Added a new **"Science Deep Dives"** section focusing on biological, chemical, and mathematical physics models of fermentation.
  - Positioned both sections cleanly under the main **Science Hub** label.

### 3. Dual-Schema Viewer Architecture
- **[MODIFY]** Upgraded `components/log/KnowledgeHubArticle.tsx` to resolve articles dynamically from either `DIAGNOSTIC_SCIENCE` or `ENGINE_SCIENCE`.
- Introduced a type guard function (`isEngineScienceArticle`) to cleanly narrow parameters without TypeScript union type pollution.
- Configured dynamic theme badges: **"OUTCOME ANALYSIS"** for diagnostic articles and **"BREAD SCIENCE"** for scholarly articles.
- Implemented rich detail rendering for the science schema (italic summaries, core principle section cards, platform-agnostic monospace box styling for `mathematicalModel` formulas, and a bulleted section for further reading tracks).

## 🚀 Verification Results
- Performed static type checking and VFS layout validation across all edited components with 0 errors or warnings returned. All elements map cleanly.
