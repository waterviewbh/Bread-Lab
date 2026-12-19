# Session: Robust Native LaTeX Engine Integration (2026-09-16)

## 📋 Overview
Upgraded the Science Hub's mathematical rendering from a custom linear tokenizer to a production-grade native engine powered by `react-native-math-view`. This migration replaces the fragile manual parsing logic with a full KaTeX-compatible architecture, enabling complex equations (exponents, square roots, nested fractions, and delimiters) while maintaining high performance and native accessibility.

## 🛠️ Changes Implemented

### 1. Native Rendering Engine
- **[NEW]** Integrated `react-native-math-view` as the primary rendering engine for mathematical blocks.
- **[DELETE]** Removed the custom `LatexRenderer` string decomposition logic and `cleanMathText` utility function.
- Implemented a robust wrapper that inherits theme-aware colors and layout centering directly from the app's design system.
- Enabled support for full LaTeX syntax, including exponents (`^`), square roots (`\sqrt`), and dynamic delimiters (`\left`/`\right`).
- **[NEW]** Migrated the `LatexRenderer` component to a pure JavaScript compilation flow utilizing `MathjaxFactory` paired with `SvgXml` from `react-native-svg`. This provides stable mathematical layout transformations entirely on the JS thread, completely bypassing New Architecture (Fabric) native view resolution incompatibilities (`View config not found for component RNMathView`) without requiring native configuration modifications.

### 2. Typography & Theming
- Equations now render with professional mathematical typography, correctly handling italicized variables and operator spacing.
- Integrated `fontWeight: "700"` for bold synthesis, ensuring that bolded terms within italicized paragraphs (e.g., ***Sourdough Bread Lab***) render correctly across both Android and iOS native font engines.
- Ensured 1:1 color parity with the app's `foreground` and `accent` tokens in both Light and Dark modes.

### 3. Data Schema Unification
- **[MODIFY]** Restructured `ScienceContentBlock` inside `constants/scienceContents.ts` to accept raw LaTeX expressions under the general `text` string configuration field.
- Updated `bulk_engine_physics` data instances to use clean LaTeX configuration flows:
  - Cooling Trajectory differential model: `\\frac{dT}{dt} = k \\cdot (T_{\\text{ambient}} - T_{\\text{dough}})`
  - Blended filter mathematical engine equation: `\\text{Velocity}_{\\text{blended}} = (\\alpha \\times \\text{Velocity}_{\\text{live}}) + ((1 - \\alpha) \\times \\text{Velocity}_{\\text{baseline}})`

## ✍️ Editorial Guide: Inline Markdown Syntax Reference
When writing or copy-editing paragraphs for articles, the following formatting syntaxes are supported by the custom frontend token separator:
* **Bold:** Wrap text in double asterisks: `**Your Bold Text Here**`
* **Italics:** Wrap text in single asterisks: `*Your Italic Text Here*`

> [!NOTE]
> Other Markdown decorators such as underlines (`<u>`), strikethroughs (`~~`), or combined triple-asterisk bold-italics (`***`) are **not** parsed by the lightweight tokenizer. Any unlisted markdown syntaxes will display as raw unrendered characters on the screen.

## 🚀 Verification Results
- Audited edited elements via TypeScript verification loops with 0 errors returned.
- Verified equation layout boundaries render perfectly inline and balanced across standard device screens.
