# Session 07 — Template Completion, Layout Verification & Final Check

**Date:** 2026-12-08  
**Starting Commit:** `2e511b6` (`main`)

## Status
Completed filling Pages 4–9 of `kursprojekt.html` (gitignored per user preference) with verified repo metrics, file references, commit hashes, and VG team-adoption answers. Verified zero overflow across all 9 A4 pages and all template boxes.

## What Worked & Observed Evidence

1. **Full Test & Coverage Verification (`main`):**
   - `npm run fordelning`: **35 Unit (76%) · 7 Integration (15%) · 4 E2E (9%) · Total 46**.
   - `vitest run --coverage`: **42/42** Unit+Integration tests passed in **831 ms** (**96.34%** Stmts, **86.20%** Branch, **96.22%** Funcs, **98.12%** Lines).
   - `npm run test:e2e`: **4/4** Chromium tests passed in **3.6 s**.
   - `npm run test:mutation` (Session 04, `src/pris.ts`): **100.00%** (`64/64` killed, `0` survived).

2. **`kursprojekt.html` Layout Verification (Playwright Chromium):**
   - `kursprojekt.html?kontroll`: Pages 1–9 all report `ok` above footer.
   - Box fit check (`scrollHeight <= clientHeight`): `ALL_BOXES_FIT`.

## Remaining User Actions Before Final Submission Tag (`inlamning`)
1. Top up Anthropic API credits and trust `C:\YH\MOD-3\matkassen` in Claude Code, then run:
   - `npm run matning -- 3 us2`
   - `npm run matning -- 5 frakt-fix`
   - `npm run bedom` and `npm run spar -- matning/korningar/<file>.jsonl`
   - Copy the observed results into `docs/matning.md` and Page 9 of `kursprojekt.html`.
2. Push to `origin` and trigger one failing branch/PR to record a red CI stop on GitHub Actions (Page 5 box).
3. Export `kursprojekt.html` to PDF, update "Repo och tagg" on Page 4 to `inlamning`, then run `git tag inlamning && git push origin main --tags`.
