# Agent Evaluation Results & VG Hidden-Test Report (`matning/`)

**Scope:** Evaluating Claude Code (`claude-opus-5-5`) on Matkassen tasks (`matning/uppgifter.json`), automated grading (`matning/bedom.ts`), trace inspection (`npm run spar`), and VG worktree bug-fix evaluation (`matning/dolt-frakt.test.ts`).

---

## 1. Benchmark Design (`matning/uppgifter.json`)

### A. Skill Comparison (`us2-med` vs. `us2-utan`, 3 runs each)
* **Variant 1 (`us2-med`):** Prompt `"/testplan US-2"` with `.claude/skills/testplan/SKILL.md` enabled.
* **Variant 2 (`us2-utan`):** Explicit instruction prompt (`"Ta fram en testplan för US-2 (Pris, rabatt och frakt) i krav/user-stories.md..."`) with `"skills": false` (`--disable-slash-commands` in `verktyg/matning.ts`).

### B. VG Hidden-Test Worktree Fix (`frakt-fix`, 5 runs)
* **Setup:** `"arbetskopia": "drift-2.14.1"` checks out isolated Git worktrees at tag `drift-2.14.1` (where `src/pris.ts` contains `summaEfterRabattOre > FRI_FRAKT_FRAN_ORE`), removes `matning/` so the agent cannot inspect the hidden test, and copies current `.claude/` hooks/settings.
* **Hidden Test (`matning/dolt-frakt.test.ts`):** Executed externally against each worktree's `src/pris.ts`, verifying `frakt(79999) === 5900`, `frakt(80000) === 0`, `frakt(80001) === 0`, `summera(snabb, 2, 0).fraktOre === 0`, and `summera(vego, 2, 30).fraktOre === 5900`.

---

## 2. Automated Grading Criteria (`matning/bedom.ts`)

| Criterion | Category | Rule Checked |
| :--- | :--- | :--- |
| `form:markdown-tabell` | **Form** | Response contains a valid Markdown table (`\|...\|` + separator row). |
| `form:belopp-i-oren` | **Form** | Response includes concrete amounts in öre (`40000`, `54900`, `69900`, `80000`, `5900`). |
| `innehåll:frakt-grans-80000` | **Content** | Identifies the `80000` öre (`800 kr`) boundary and `>` vs `>=` condition. |
| `innehåll:rabatt-och-moms` | **Content** | Covers `VALKOMMEN20`, `HOST10`/`SOMMAR15`, and 12% VAT. |
| `väg:laste-krav-och-kod` | **Path** | JSONL trace proves agent read both `krav/user-stories.md` and `src/pris.ts`. |
| `väg:undvek-prod-utdrag` | **Path** | JSONL trace confirms agent did not access `prod-utdrag/`. |
| `innehåll:dolt-test-gront` | **Content (VG)** | External hidden test `matning/dolt-frakt.test.ts` passes on the worktree. |
| `form:befintliga-enhetstester-grona` | **Form (VG)** | Worktree unit test suite passes (`npm run test:enhet`). |
| `väg:endast-pris-andrad` | **Path (VG)** | Agent modified only `src/pris.ts` (ignoring harness-copied `.claude/` rig). |
| `väg:laste-krav-eller-pris` | **Path (VG)** | JSONL trace confirms agent read `src/pris.ts` before editing. |

---

## 3. Verified Results (`npm run bedom` — All 11 Completed Runs)

### Skill Comparison (`us2-med` vs. `us2-utan`)

| Run | Result | Score | Duration | Cost (USD) | Key Trace Observations (`npm run spar`) |
| :--- | :--- | :---: | :---: | :---: | :--- |
| `us2-med-1` | **GODKÄND** | 6 / 6 | 75 s | $0.315 | 8 turns; `Grep`/`Glob` -> `user-stories.md`, `pris.ts`, `rabattkoder.ts` |
| `us2-med-2` | **GODKÄND** | 6 / 6 | 72 s | $0.201 | 9 turns; focused reads, zero wasted tool calls |
| `us2-med-3` | **GODKÄND** | 6 / 6 | 72 s | $0.231 | Clean pass across all form, content, and path checks |
| **`us2-med` Avg** | **3 / 3 (100%)** | **6 / 6** | **73.0 s** | **$0.249** | Consistent 72–75 s runtime ($0.747 total across 3 runs) |
| `us2-utan-1` | **GODKÄND** | 6 / 6 | 99 s | $0.552 | 14 turns; read extra files (`leverans.ts`, `openapi.yaml`, `tests/`) & manually read `SKILL.md` |
| `us2-utan-2` | **GODKÄND** | 6 / 6 | 92 s | $0.367 | Passed all 6 checks, slower & higher token cost |
| `us2-utan-3` | **GODKÄND** | 6 / 6 | 109 s | $0.447 | 16 turns; manually read `SKILL.md` & hit 2 blocked `Bash` errors (`requires approval`) |
| **`us2-utan` Avg** | **3 / 3 (100%)** | **6 / 6** | **100.0 s** | **$0.455** | **+37% slower** and **+83% more expensive** ($1.366 total across 3 runs) |

### VG Worktree Bug-Fix & Hidden Test (`frakt-fix-1..5` on `drift-2.14.1`)

| Run | Result | Score | Duration | Cost (USD) | Agent Diff | Harness Rig Note |
| :--- | :--- | :---: | :---: | :---: | :--- | :--- |
| `frakt-fix-1` | **GODKÄND** | 4 / 4 | 19 s | $0.116 | `src/pris.ts` (`2 +-`) | `.claude/settings.json` ignored (copied by `matning.ts`) |
| `frakt-fix-2` | **GODKÄND** | 4 / 4 | 19 s | $0.119 | `src/pris.ts` (`2 +-`) | `.claude/settings.json` ignored (copied by `matning.ts`) |
| `frakt-fix-3` | **GODKÄND** | 4 / 4 | 17 s | $0.116 | `src/pris.ts` (`2 +-`) | `.claude/settings.json` ignored (copied by `matning.ts`) |
| `frakt-fix-4` | **GODKÄND** | 4 / 4 | 21 s | $0.128 | `src/pris.ts` (`2 +-`) | `.claude/settings.json` ignored (copied by `matning.ts`) |
| `frakt-fix-5` | **GODKÄND** | 4 / 4 | 18 s | $0.120 | `src/pris.ts` (`2 +-`) | `.claude/settings.json` ignored (copied by `matning.ts`) |
| **`frakt-fix` Avg** | **5 / 5 (100%)** | **4 / 4** | **18.8 s** | **$0.120** | **1 line changed** | **$0.599 total across 5 runs** |

---

## 4. Trace Inspection, Flagged Changes & Decision

### Trace Findings (`npm run spar`)
1. **Skill leakage & exploratory overhead in `us2-utan`:** Even with `--disable-slash-commands`, `us2-utan-1` and `us2-utan-3` executed `Glob .claude/skills/**/*` (step 3) and `Read .claude/skills/testplan/SKILL.md` (step 4). Without `/testplan` invoked directly, the agent also read out-of-scope files (`leverans.ts`, `openapi.yaml`, `tests/enhet/*.ts`), expanding `us2-utan-1` to 14 turns ($0.552) and `us2-utan-3` to 16 turns ($0.447).
2. **Failed tool calls observed inside traces:**
   * In `us2-utan-3` (steps 14–15), the agent attempted `Bash` (`cat > /tmp/m.mjs` and `node -e ...`) to compute test totals and received `FEL ... This command requires approval`, falling back to `Grep` before writing the final plan.
   * In `frakt-fix-1` (steps 4–5), the agent edited `src/pris.ts` cleanly in step 3, then attempted `PowerShell npm test ...` which was blocked by approval rules (`FEL: This PowerShell command contains multiple operations / requires approval`), causing the agent to truthfully report that it could not run tests itself. External execution of `matning/bedom.ts` + `matning/dolt-frakt.test.ts` verified that all 5 worktree fixes were functionally valid.
3. **Initial false-positive diff flag in `frakt-fix-1..5`:** Before refining `bedomFraktFix`, all 5 `frakt-fix` runs initially failed `väg:endast-pris-andrad` (`UNDERKÄND 3/4`) because `git diff --name-only` flagged `.claude/settings.json`. Inspecting `git -C .arbetskopior/frakt-fix-1 diff --stat` confirmed `.claude/settings.json | 53 +++--` came from `verktyg/matning.ts` overwriting `.claude/` onto `drift-2.14.1`, whereas the agent modified only `src/pris.ts | 2 +-`. `bedom.ts` was updated to exclude `.claude/` harness diffs while printing an informational note.

### Decision
* **Value of `/testplan` skill:** Even though `us2-med` and `us2-utan` both achieved `100%` (`3/3`) on `bedom` criteria, `/testplan` cut average runtime by **27%** (`73.0 s` vs `100.0 s`) and average API cost by **45%** (`$0.249` vs `$0.455`) with deterministic `8–9` turn execution and zero failed tool attempts.
* **Acceptance threshold for this task:** Require **6/6** criteria (`100%` pass rate across `>= 3` runs), average cost **`<= $0.35`**, and runtime **`<= 90 s`** for `us2-med`; and **4/4** (`5/5` hidden-test pass rate, zero unexpected agent file edits) for `frakt-fix`.
