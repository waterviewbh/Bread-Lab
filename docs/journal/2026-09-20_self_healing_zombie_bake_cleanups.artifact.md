# Session Journal: Self-Healing Active Bake Zombie Cleanups
**Date**: 2026-09-20

## Summary
Hardened the local storage abstraction module with edge-case synchronization defensive filters to handle complex network race conditions and offline-to-online tab state desynchronizations.

## Tasks Accomplished
- **Historical Cross-Identity Purging**: Upgraded the `loadAll()` routine in `recipeStorage.ts` to fetch both active and historical logs simultaneously. Any active bake session whose unique ID already resides within the history file is immediately recognized as a late asynchronous offline zombie duplicate and pruned automatically.
- **Defensive Multi-Surface Cleanup**: Enhanced `updateBakeOutcomeInHistory()` so that scoring an existing historical item guarantees an explicit active list scan, double-cleaning active storage even if the bake session was previously thought to be offline.
- **Transactional Mutex Integrity**: Wrapped all storage-cleaning lookups inside the concurrency `storageMutex` execution thread to prevent multi-tab writing collisions during high-frequency screen switches.

## Obstacles Overcome
- **Late Offline Synchronization Resurrection**: Discovered that when completing an iteration/log action while online, late taps on cached active view elements (like completion of remaining phases) accidentally pushed the session *back* into active storage. Because it was already recorded in history without an `overallScore` on the specific newly saved active array clone, standard filters missed it. Cross-checking explicit IDs fixed it flawlessly.

---

> [!TIP]
> **Data Integrity Insight**: When building offline-first systems, standard status-flag queries aren't enough. Cross-referencing immutable domain collection keys (like `ID` hashes) across active vs. archived collections guarantees clean state recovery.
