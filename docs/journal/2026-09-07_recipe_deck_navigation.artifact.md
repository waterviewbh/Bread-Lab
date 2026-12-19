# Session Journal: Recipe Deck Navigation & UX Refinement
**Date**: 2026-09-07

## Summary
Implemented the "Overlapping Index Tabs" UX pattern for recipe iterations, replacing the legacy horizontal gallery. This shift focuses on ergonomic 1-tap switching and automated scientific comparison (Deltas) between formula versions.

## Tasks Accomplished
- **Pattern Implementation**: Created the `RecipeDeck` component featuring the "Rule of 3" visible tabs (Master, vN-1, Latest).
- **Scientific Delta Callouts**: Built an automated comparator that highlights differences in hydration, inoculation, salt, and fermentation timings relative to the Master formula.
- **Label Refinement**:
    - Implemented a "Name Cleaner" to strip redundant suffixes like `(Iterated)` or `(Iter Copy)` from card titles.
    - Simplified metadata chips to `ITERATION COPY` with correct pluralization logic.
    - Updated primary CTA to `Open Recipe ›`.
- **Constraint Compliance**: Ensured all tab labels fit on a single line by omitting dates from the flaps to prevent word-wrap.
- **Untouched State**: Designed a specific "Master Formula · Untouched" view for recipes without lineage.
- **Cleanup**: Deprecated the `IterationStack` horizontal gallery and unified the `RecipeBuilderListView`.
- **Documentation Standards**: Updated `README.md` and `docs/index.md` to formally record the "Session Wrap-up Protocol," ensuring all future agents maintain the project's long-term memory via journals and walkthroughs.

## Hurdles Overcome
- **Tab Layout Density**: Initial spec included dates on tabs, which risked word-wrapping on smaller devices. Switched to omitting dates on the flaps to maintain a clean, single-line horizontal row.
- **Name Redundancy**: Discovered that recipes created via duplication often carried multiple suffixes (e.g., `(Iterated) (Iter Copy)`). Solved this at the display layer with a regex-based cleaner to keep the UI elegant without mutating user data.

## Next Steps
- [ ] Monitor user feedback on the "Rule of 3" visible tab limit.
- [ ] Evaluate if a vertical "Archived Versions" drawer is needed for recipes with 5+ iterations.

---

> [!TIP]
> **UX Philosophy**: The Overlapping Index Tabs pattern reinforces the "Baker as Scientist" metaphor, making the experimental lineage of a recipe the central navigational element.
