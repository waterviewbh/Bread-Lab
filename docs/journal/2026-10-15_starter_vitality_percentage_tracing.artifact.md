# Issue #79 — Tracing Starter Vitality and Clarifying Its Current Role (v2.5.5)

**Date:** October 15, 2026
**Environment:** Bread Lab development and staging
**Status:** Investigation completed; documentation purpose clarified by subsequent code audit

## a) Problem

The investigation began with a question about the meaning of a starter vitality percentage displayed on the landing page. A reported value of 37% prompted questions about what the percentage measured, how it was calculated, and whether the associated advice accurately represented starter activity.

The underlying concern was transparency: bakers should be able to understand the meaning and limitations of the app's fermentation metrics without being misled by an opaque percentage or by interpretations that the calculation cannot substantiate.

During the investigation, the landing-page presentation evolved. The home screen no longer displays a 0–100% starter vitality score or its associated threshold-based recommendations. It now communicates a direct observation from the latest refresh, such as:

> Your last refresh showed a pH drop of 1.2 over 8.5 hours.

This change in presentation required a distinction between the retired home-screen metric and the underlying calculation, which remains in use elsewhere in the application.

## b) Root Cause and Investigation Findings

### Original percentage calculation

The original investigation traced the displayed percentage to the `WelcomeHub` component in `artifacts/sourdough/app/index.tsx`.

The calculation used the most recent feed session stored in local persistence under `sourdough_feed_history_v1`, retrieved through AsyncStorage.

The underlying acidification-velocity function is:

`computeSessionAcidVelocity(entry)`

It is implemented in `artifacts/sourdough/lib/analytics.ts`.

Acidification velocity is calculated as:

`Velocity = (startPH - endPH) / elapsedHrs`

The starting and ending pH values are derived from the available session data. The implementation can use an explicitly recorded initial pH, timestamped pH readings, or a marked peak reading, depending on which information is available. Elapsed time is derived from the relevant timestamps.

The former percentage score normalized this velocity against a reference rate:

`Vitality (%) = min(round(velocity × 333), 100)`

The normalization treated approximately 0.3 pH units per hour as 100% activity. A displayed score of 37% therefore corresponded to an acidification velocity of approximately 0.111 pH units per hour.

The former landing-page guidance interpreted the score using thresholds:
- Below 40%: the starter might need another feed to reach peak activity.
- 40–85%: the starter was presented as suitable for a long bulk fermentation.
- Above 85%: the starter was described as extremely active, with a warning to monitor proof times closely.

These thresholds and recommendations were part of the former presentation. They should not be treated as current landing-page behavior or as independently validated biological classifications.

### Subsequent code audit: what remains active

A subsequent audit established that the retirement of the percentage score from the landing page did **not** mean that the underlying acidification-velocity calculation had been retired.

The audit identified these active uses:

1. **Feed History reports:** `computeSessionAcidVelocity(entry)` is used in `artifacts/sourdough/app/(tabs)/history.tsx` to calculate and render acidification rate (ΔpH/hr) in exported Feed History PDF/HTML reports through `buildAcidVelocityHtml`.

2. **Lab analytics:** The function continues to provide the underlying calculation for the Lab's Vitality Analytics charts, including the Acidification Index and longitudinal pH/vitality curves in `PHChart.tsx` and `AcidificationChart.tsx`.

3. **Landing-page greeting:** The former percentage display and its threshold-based recommendations have been replaced by direct observations of the latest refresh, communicating measured pH change over elapsed time.

The important distinction is between the **underlying acidification-velocity metric**, which remains active, and the **0–100% normalized score and associated advice**, which are no longer displayed on the landing page.

## c) Changes and Documentation Decisions

The original Issue #79 work documented the calculation in the in-app Resources hub, in `artifacts/sourdough/constants/aboutContents.ts`, under:

**The Lab: Planning and Analytics → Starter Vitality Percentage (Activity Score)**

The entry describes the former percentage normalization, its interpretation, its limitations, and its relationship to the most recent feed session.

The subsequent audit confirmed that the calculation remains relevant to active reports and analytics. Therefore, the entry should not be removed solely because the landing page no longer displays a percentage.

However, its framing must not imply that:
- The landing page currently displays a 0–100% starter vitality score.
- The former threshold-based recommendations are still shown to bakers.
- The percentage is a direct measurement of yeast or bacterial population.
- The percentage is a lifetime average across previous feed sessions.

The documentation should instead explain that the percentage normalization is part of the underlying analytics model and distinguish it from the landing page's current, observation-based wording.

The landing page's present language—reporting a pH drop over an elapsed period—is the preferred description of what bakers currently see there.

## d) Verification and Current State

The original work reported successful TypeScript compilation and confirmed that the Resources content rendered in the in-app help accordion.

The subsequent code audit verified the continued use of `computeSessionAcidVelocity(entry)` in Feed History exports and Lab analytics, while confirming that the percentage normalization and threshold-based guidance are no longer used in the landing-page greeting.

The resulting state is:

| Element | Current status |
|---|---|
| Acidification-velocity calculation | Active |
| Acidification rate in Feed History exports | Active |
| Underlying calculations for Lab vitality/acidification analytics | Active |
| Landing-page 0–100% vitality score | Retired |
| Landing-page recommendations based on the former percentage thresholds | Retired |
| In-app documentation of the underlying metric | Still relevant, but must be framed accurately |

## e) Lessons and Future-Agent Guidance

This investigation illustrates why a UI change must not automatically be interpreted as removal of the underlying calculation.

When revisiting this functionality:

1. Trace the calculation's consumers before concluding that a metric is obsolete.
2. Distinguish the underlying scientific or analytical quantity from a derived presentation score.
3. Treat the former percentage thresholds as historical presentation logic unless their current use is independently verified.
4. Keep the in-app Resources entry aligned with active functionality and clearly distinguish the current landing-page experience from the historical percentage-based presentation.
5. Do not restore the percentage score to the landing page merely because the calculation remains in the analytics code.

**Final conclusion:** Issue #79 successfully traced the starter vitality calculation and documented its meaning. The later audit refined the documentation's purpose: the underlying acidification-velocity metric remains active in reports and analytics, while the former percentage score and its recommendations have been retired from the landing page. The documentation should preserve that distinction.
