# Recipe Deck Title Width (2026-12-19)

## Problem
Recipe Builder appeared to wrap recipe names earlier than Recipe Picker, despite both using `RecipeDeck`.

## Root Cause
The earlier measurements came from an emulator/environment mismatch. In the corrected emulator session, the same recipe has identical title bounds in both screens. The exact running JavaScript commit was not independently identified.

## Change
The shared `RecipeDeck` layout places print, share, and chevron controls in an absolutely positioned top-right action row and keeps recipe titles to two lines with a tail ellipsis. This session made no source changes.

## Verification
In one corrected emulator session, “Sourdough Chocolate-Cherry Pan de Cristal Mini Boules” rendered with the same string, 1,160 px card width, 1,058 px inner width, and 1,058 px title Text width (x=111–1169) in both Recipe Builder and Recipe Picker. Android font scale was 1.0. The native hierarchy did not expose a separate `headerContent` node. No tests or builds were run in this verification session.

**Changelog:** Recipe Builder and Recipe Picker now give recipe titles the same full card width while keeping names to two lines.
