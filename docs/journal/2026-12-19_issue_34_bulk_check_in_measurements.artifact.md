# Issue #34: Compact Bulk Check-In Measurements (2026-12-19)

## Problem
The Bulk Check-In form spread its measurements across separate rows, and its local temperature toggle could disagree with the global setting. The bulk readings table had a pH column, but the check-in form did not offer a pH input.

## Root Cause
The bulk form owned a local unit choice and did not capture pH. Its measurement fields were arranged as separate controls rather than equal-width fields in one row.

## Change
The bulk form now places Container Volume, Dough Temp, Ambient Temp, and pH in four equal-width columns with centered labels. The local °F/°C toggle was removed from bulk mode and is absent from generic Log Reading as well. Both save paths now use the current temperature unit from `PreferencesContext`; entered numeric values are not converted. The bulk form explains the temperature convention below the inputs. The optional pH input saves to the existing `Reading.pH` field, which the bulk readings table already displays. The estimator and temperature conversion logic were not changed.

## Verification
The user reviewed the four-input Check-In layout in a device screenshot and confirmed that the input looked good. Code tracing confirmed that both bulk reading save handlers append the reading, and `PhaseCard` renders `r.pH` in the pH table column. `pnpm.cmd exec jest --runInBand components/recipe/__tests__/bulkPHTable.test.tsx` passed (1/1 test). `pnpm.cmd exec jest --runInBand components/recipe/__tests__/ReadingModalTemperatureUnit.test.tsx` passed (5/5 tests), covering generic and bulk saves under °F and °C, unchanged entered values, reading-row unit display, and an older reading retaining its recorded unit after the preference changes. IDE analysis of `ReadingModal.tsx` and the new temperature-unit test reported no issues. `pnpm.cmd exec tsc -p tsconfig.json --noEmit --pretty false` failed on existing project errors; its output showed no errors in these two files. No device save-and-reopen proof was recorded.

## Changelog sentence
Bulk Check-In now presents four compact measurements, follows your global temperature preference, and records optional pH readings in the bulk table.
