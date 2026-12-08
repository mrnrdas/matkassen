# Session 03 — Arbete 3: Synthetic Test Data Skill, Privacy Assessment & Agent Deny Rules

**Date:** 2026-12-08  
**Starting Commit:** `6daa22c` (`main`)

## Status
Completed Arbete 3: implemented the seeded synthetic test data generator skill, blocked agent access to `prod-utdrag/`, documented the data protection assessment in `docs/dataskydd.md`, and fixed 3 defects discovered by the generated data.

## What Worked & Observed Evidence

1. **Agent Access Controls (`.claude/settings.json` + `.claude/hooks/block-prod-read.mjs`):**
   - Added `Read(./prod-utdrag/**)`, `Grep(./prod-utdrag/**)`, and `Glob(./prod-utdrag/**)` to `permissions.deny`.
   - Added `block-prod-read.mjs` to `PreToolUse` (`Read|Grep|Glob|Bash`).
   - Verified with simulated `Read` payload for `prod-utdrag/kunder-utdrag.csv` -> exited with code `2` and block message.

2. **Synthetic Data Generator Skill (`.claude/skills/testdata-generator/SKILL.md` & `verktyg/testdata.ts`):**
   - Command: `npm run testdata -- --seed 202612 --antal 100 --verifiera`
   - Produced `100` synthetic customers + `114` linked orders (`7 %` explicit edge cases, exceeding the `>= 5%` threshold) into gitignored `testdata/syntetisk-data.json`.

3. **Bugs Found by Synthetic Data & Fixed:**
   - Before fix: `--verifiera` surfaced 8 unintended defects (`ETIKETT_CRASH` on single-word names `Rasmus`/`Robin`/`John`, `ETIKETT_TRUNCATED_SURNAME` dropping `af ...` prefixes, and `OGILTIGT_POSTNUMMER` on valid spaced postcodes like `"119 42"`).
   - Fixed `src/kunder.ts` (`etikett()` handling single-word and multi-word surnames; `registrera()` normalizing postcode whitespace) and added unit coverage in `tests/enhet/kunder.test.ts` (32 unit tests passing in 437 ms).
   - After fix: `--verifiera` reports only the 2 intentional `UTANFOR_LEVERANSOMRADE` edge cases (`09999`, `20000`).

4. **Data Protection Assessment:**
   - Documented in `docs/dataskydd.md` (data inventory, GDPR Art. 9 allergy classification, rejection of prod/anonymized data, access, retention/deletion, and agent deny verification).

## What Remains
- Arbete 4: Mutation score verification (`npm run test:mutation`), explicit broken-code failure proof for rewritten tests, and diagnosing/fixing/quarantining `tests/instabila/`.
- Arbete 5: Incident analysis (`docs/incident.md`), cutoff bug reproduction, regression test, and `src/leverans.ts` fix.
- Arbete 6: Agent evaluation (`matning/`, `docs/matning.md`).
- Trigger and record a red CI run on GitHub Actions.

## Decisions
- Normalized whitespace in `Kundregister.registrera()` for `postnummer` rather than rejecting Swedish `XXX XX` formatting, matching real user input expectations while still enforcing 5-digit `10`–`19` delivery-area validation.
