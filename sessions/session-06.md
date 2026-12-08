# Session 06 — Arbete 6: Agent Evaluation Harness, Hidden Test & Grading Script

**Date:** 2026-12-08  
**Starting Commit:** `71f8b22` (`main`)

## Status
Completed the Arbete 6 infrastructure (skill, tasks, automated code grader, VG hidden test, and documentation); live execution via `npm run matning` is ready to run as soon as Claude Code API credits are topped up and workspace trust is accepted.

## What Worked & Observed Evidence

1. **Test Plan Skill (`.claude/skills/testplan/SKILL.md`):**
   - Created `/testplan` skill encoding structured risk summary, boundary-annotated Markdown table, öre-denominated expected values, discount/VAT rules, and out-of-scope note.

2. **Benchmark Tasks (`matning/uppgifter.json`):**
   - `us2-med` (`/testplan US-2`) vs. `us2-utan` (`skills: false`).
   - `frakt-fix` (`arbetskopia: "drift-2.14.1"`) for **Väl Godkänt (VG)** hidden-test evaluation (`>= 5` worktree bug-fix runs).

3. **Hidden Test & Automated Grader (`matning/dolt-frakt.test.ts`, `matning/bedom.ts`, `npm run bedom`):**
   - Verified `npx tsx matning/dolt-frakt.test.ts .` prints `DOLT TEST OK` on fixed `main`.
   - `matning/bedom.ts` scores all 3 criteria categories (`form`, `innehåll`, `väg`), executes the hidden test against each `.arbetskopior/frakt-fix-*` worktree, and flags unexpected `git diff` file edits.
   - `npm run lint` and `npm run typecheck` passed cleanly.

4. **Blocked Item (External Account/Trust Prerequisite):**
   - Running `npm run matning` requires Anthropic API credits (`claude -p` returned `api_error_status: 400: "Credit balance is too low"`) and interactive workspace trust in `C:\YH\MOD-3\matkassen`.

## What Remains
- Once Claude Code credits are topped up & workspace trusted:
  - Run `npm run matning -- 3 us2`
  - Run `npm run matning -- 5 frakt-fix`
  - Run `npm run bedom` and inspect a failed run / trace (`npm run spar`)
  - Record results in `docs/matning.md`
- Trigger and record a red CI run on GitHub Actions (`.github/workflows/test.yml`) via a temporary failing branch/PR.
- Fill `kursprojekt.html` Pages 4–9, verify with `?kontroll`, export PDF, and tag `inlamning`.
