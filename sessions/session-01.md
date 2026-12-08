# Session 01 — Baseline Measurements & Initial Setup

**Date:** 2026-12-08  
**Starting Commit:** `f2f15cf` (`main`)

## Status
Completed full baseline measurements across all test levels, code coverage, Stryker mutation testing, and flaky test repeatability before making any code or test changes.

## What Worked & Observed Evidence

1. **Static Checks:**
   - `npm run typecheck` (`tsc --noEmit`): passed (exit code 0).
   - `npm run lint` (`eslint .`): passed (exit code 0).

2. **Test Pyramid Distribution (`npm run fordelning`):**
   - Unit (`tests/enhet`): **11** tests (**38%**)
   - Integration (`tests/integration`): **4** tests (**14%**)
   - E2E (`tests/e2e`): **14** tests (**48%**)
   - Total active suite: **29** tests (+ 5 quarantined in `tests/instabila/`)

3. **Test Runtimes & Coverage (Vitest & Playwright):**
   - `tests/enhet`: 4 files, 11 passed in **226 ms**.
   - `tests/integration`: 1 file, 4 passed in **311 ms**.
   - `tests/e2e` (Chromium): 2 files, 14 passed in **5.7 s** (after `npx playwright install chromium`).
   - Combined Vitest coverage (`--coverage`):
     - All files: **66.52%** Stmts, **51.17%** Branch, **74%** Funcs, **71.92%** Lines.
     - Notable gaps: `rabattkoder.ts` (**20%** lines), `leverans.ts` (**48.14%** lines), `bestallningar.ts` (**65.51%** lines), `app.ts` (**67.74%** lines).

4. **Stryker Mutation Testing Baseline (`npm run test:mutation` on `src/pris.ts`):**
   - **63** total mutants: **26 killed**, **27 survived**, **3 no coverage**, **7 compile/type errors**.
   - Mutation score: **46.43% total** (**49.06% covered**).
   - Key surviving mutants expose weak tests in `tests/enhet/pris.test.ts` (unasserted `try/catch`, missing `rabatt` validation coverage, unasserted `summera()` fields, missing `80000` boundary, untested `snabb` and `familj` catalog entries).

5. **Quarantined Flaky Test Repeatability (`npm run upprepa -- 20`):**
   - `tests/instabila/avisering.test.ts`: **3 / 20 red (15%)**
   - `tests/instabila/betalning.test.ts`: **4 / 20 red (20%)**
   - `tests/instabila/kundregister.test.ts --sequence.shuffle`: **14 / 20 red (70%)**

6. **Claude Code CLI Check:**
   - `claude --version`: `2.1.310 (Claude Code)` installed, but headless calls currently return `api_error_status: 400 ("Credit balance is too low")` and note that workspace trust has not yet been accepted interactively.

## What Remains
- Work 1: Risk-based test strategy (`docs/teststrategi.md`).
- Work 2: Rebalance 3-level test pyramid, add Claude Code hooks, verify CI red-stop gate.
- Work 3: Synthetic test data generator skill, `prod-utdrag/` deny rule, and `docs/dataskydd.md`.
- Work 4: Rewrite non-failing tests, prove red on broken code, raise mutation score, diagnose/fix/quarantine `tests/instabila/`.
- Work 5: Incident investigation (`docs/incident.md`), reproduce cutoff bug, add unit regression test, fix `src/leverans.ts`, update risk matrix.
- Work 6: Agent evaluation (`matning/`, `docs/matning.md`), including VG worktree bug-fix runs with hidden test (ready to run as soon as Claude API credits are topped up).
- Final packaging: Fill `kursprojekt.html` template, verify with `?kontroll`, export PDF, tag `inlamning`.

## Decisions
- Target **Väl Godkänt (VG)** criteria from the start.
- Keep `prod-utdrag/kunder-utdrag.csv` untouched and block agent read access via `.claude/settings.json` before running synthetic data work.
- Sequence bug fixes into dedicated commits so every test's ability to fail and the incident reproduction are provably recorded in Git history.
