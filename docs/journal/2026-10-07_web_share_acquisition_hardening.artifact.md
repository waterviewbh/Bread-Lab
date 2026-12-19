## Session Journal: Web Share Acquisition Hardening & End-to-End Verification

**Date:** 2026-10-07  
**Version:** 2.5.4  
**Initiative:** Portable Recipe Import & Share Acquisition (Issue #65 / #65A)

### A. Problem

Android web-share acquisition was intermittently failing or failing to produce a visible Candidate after a recipe URL was shared from Chrome into Bread Lab.

Initial observations suggested that the problem might be related to Android Activity/AppState transitions during a warm share: the native `ShareReceiverActivity` could receive and stage the share while Bread Lab's JavaScript runtime was not yet fully active, and the subsequent acquisition could therefore occur during an unstable lifecycle transition.

A second concern was that staged-share ingestion and Candidate-state loading could overlap, creating an opportunity for concurrent operations to compete for the same staged data or produce inconsistent UI state.

### B. Root Cause

The investigation did not establish a single definitive root cause for the original intermittent acquisition failure.

The initial evidence suggested a lifecycle/timing interaction, but controlled testing subsequently showed that the production fetch path could both succeed and time out while Bread Lab was already in a stable active state. The original intermittent King Arthur Baking timeout could not be reproduced after native network instrumentation was installed, so its underlying network cause remains undetermined.

However, the investigation identified two genuine lifecycle/concurrency hazards in the existing implementation:

1. Staged native shares could be consumed before the JavaScript application had reached a stable `active` AppState.
2. Staged-share ingestion and Candidate reload operations were not explicitly serialized.

These represented legitimate opportunities for shares or resulting Candidate state to be lost or observed inconsistently, even though they cannot be conclusively identified as the cause of the original KAB timeout.

### C. Change

1. **AppState Active Guard and Ingestion Mutex — `lib/candidateStorage.ts`**
   - Require `AppState.currentState === 'active'` before consuming staged native shares.
   - Serialize the complete staged-share ingestion/acquisition/persistence operation with `AsyncMutex`.
   - Preserve the native staged receipt until the application is ready to process it.

2. **Foreground Transition Handling — `contexts/ShareCandidateContext.tsx`**
   - Added an AppState listener that reloads Candidate state when Bread Lab transitions into the foreground.
   - Ensures the Candidate UI is refreshed after returning from an Android share operation.

3. **Native Network Diagnostics — `MainApplication.kt`**
   - Added passive OkHttp `EventListener` instrumentation to record DNS, TCP, TLS, request, response, and call-completion milestones.
   - This instrumentation was added for diagnosis and verification; it does not alter networking behavior, timeouts, headers, retries, or acquisition logic.

### D. Verification

- **Automated tests:** All 18 test suites passed; 138/138 tests passed, including four lifecycle/concurrency tests covering the staged-share flow.

- **Controlled Android Sharesheet testing:** The complete production path was successfully exercised:
  
  `Chrome → Android Sharesheet → ShareReceiverActivity → native staging → JS acquisition → KAB → HTTP 200 → Candidate creation`

- **Native network tracing:** Successful KAB acquisitions demonstrated healthy DNS resolution, TCP connection, TLS 1.3 negotiation, HTTP/2 establishment, request transmission, HTTP 200 response, and call completion. Repeated requests also successfully reused the HTTP/2 connection.

- **Repeated real-share testing:** Multiple Chrome Sharesheet imports succeeded, including repeated acquisition of the same KAB recipe and acquisition of a different KAB recipe. This confirms that successful acquisition can proceed through the actual production share path.

- **Original intermittent failure:** The previously observed KAB timeout was not reproduced under the instrumented build. Because the failing run occurred before native tracing was installed, there is insufficient evidence to identify its underlying network cause.

**Outcome:** The identified lifecycle and concurrency hazards have been hardened, and the Android web-share acquisition path has been verified end-to-end under controlled conditions. The original intermittent network timeout remains an unresolved, non-reproducible observation rather than a proven root cause.