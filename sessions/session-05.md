# Session 05 — Arbete 5: Incident Analysis, Reproduction & Regression Fix

**Date:** 2026-12-08  
**Starting Commit:** `726800f` (`main`)

## Status
Completed Arbete 5: reconstructed the `2026-W46` incident timeline from `incident/*.jsonl`, evaluated 3 hypotheses (2 disproved, 1 confirmed), reproduced the bug with a failing unit test, fixed `bryttid()` in `src/leverans.ts`, updated `docs/teststrategi.md`, and wrote `docs/incident.md`.

## What Worked & Observed Evidence

1. **Incident Timeline & Hypotheses (`docs/incident.md`):**
   - Verified all 7 missing customers (`k-2118`, `k-2764`, `k-2033`, `k-2907`, `k-2450`, `k-2281`, `k-2615`) and their orders (`b-7458`, `b-7460`, `b-7462`, `b-7463`, `b-7464`, `b-7466`, `b-7467`) via `npm run logg`.
   - Disproved payment retry delay (requests started after `23:00:00Z`) and disproved early picklist execution (`jobb-plocklista-2026-W46` ran at exact `00:00 Europe/Stockholm` = `23:00:00Z` CET).
   - Confirmed `bryttid()` used Monday `00:00 UTC` instead of `Europe/Stockholm` midnight.

2. **Reproduction & Regression Test (`tests/enhet/leverans.test.ts`):**
   - Added unit regression test before fixing `src/leverans.ts` -> failed as expected (`expected true to be false` at `2026-11-08T23:00:00.000Z`).
   - Fixed `bryttid()` in `src/leverans.ts` using `Intl.DateTimeFormat` (`Europe/Stockholm`) to handle both CET (`UTC+1`) and CEST (`UTC+2`).
   - Re-verified: 35/35 unit tests (450 ms), 7/7 integration tests (546 ms), 4/4 E2E tests (3.7 s), `lint`, and `typecheck` all green.

3. **Risk Matrix Update:**
   - Added `R-11` (scheduler vs. domain timezone/DST drift) to `docs/teststrategi.md`.

## What Remains
- Arbete 6: Build `matning/` benchmark tasks, automated grader (`form`, `content`, `path`), VG hidden-test worktree task (`drift-2.14.1`), and `docs/matning.md` (and execute `npm run matning` once Claude Code API credits are topped up).
- Trigger and record a red CI run on GitHub Actions.
- Finalize `kursprojekt.html` template PDF and `inlamning` tag.

## Decisions
- Implemented `Europe/Stockholm` offset resolution with standard `Intl.DateTimeFormat` instead of adding a third-party timezone library, preserving the zero-runtime-dependency constraint.
