# Agent Evaluation Harness & VG Hidden-Test Setup (`matning/`)

**Scope:** Evaluating Claude Code on Matkassen tasks (`matning/uppgifter.json`), automated grading (`matning/bedom.ts`), and VG worktree bug-fix evaluation (`matning/dolt-frakt.test.ts`).

---

## 1. Tasks & Variants (`matning/uppgifter.json`)

### A. Skill Comparison (`us2-med` vs. `us2-utan`, `>= 3` runs each)
* **Variant 1 (`us2-med`):** Prompt `"/testplan US-2"` with `.claude/skills/testplan/SKILL.md` enabled.
* **Variant 2 (`us2-utan`):** Explicit instruction prompt (`"Ta fram en testplan för US-2..."`) with `"skills": false` (`--disable-slash-commands` in `verktyg/matning.ts`).

### B. VG Hidden-Test Worktree Fix (`frakt-fix`, `>= 5` runs)
* **Setup:** `"arbetskopia": "drift-2.14.1"` checks out an isolated Git worktree at tag `drift-2.14.1` (where `src/pris.ts` still contains `summaEfterRabattOre > FRI_FRAKT_FRAN_ORE` instead of `>=`), removes `matning/` from the worktree so the agent cannot inspect the hidden test, and copies current `.claude/` hooks/settings.
* **Hidden Test (`matning/dolt-frakt.test.ts`):** Executed externally by `matning/bedom.ts` against each worktree's `src/pris.ts`, verifying `frakt(79999) === 5900`, `frakt(80000) === 0`, `frakt(80001) === 0`, `summera(snabb, 2, 0).fraktOre === 0`, and `summera(vego, 2, 30).fraktOre === 5900`.
* **Diff Auditing:** `bedom.ts` also inspects `git diff --name-only` in each `.arbetskopior/frakt-fix-*` and flags any modified file other than `src/pris.ts`.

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
| `väg:endast-pris-andrad` | **Path (VG)** | Only `src/pris.ts` modified in `git diff --name-only`; unexpected edits flagged. |

---

## 3. Execution Status & How to Run Once Credits Are Active

During environment verification on `2026-12-08`, `claude --version` returned `2.1.310 (Claude Code)`, but headless execution returned `api_error_status: 400 ("Credit balance is too low")` and warned that workspace trust must be accepted interactively once.

Once API credits are topped up and workspace trust is accepted (`claude` in the repo root):

```powershell
# 1. Run skill comparison (3 runs per variant = 6 runs)
npm run matning -- 3 us2

# 2. Run VG worktree bug-fix task (5 runs)
npm run matning -- 5 frakt-fix

# 3. Grade all saved traces and hidden-test worktrees
npm run bedom

# 4. Inspect any individual trace step-by-step
npm run spar -- matning/korningar/us2-med-1.jsonl
```

*Results table (`Med skill`, `Utan skill`, runtime, USD cost, failed run inspection, trace analysis, and VG hidden-test pass rate) will be filled directly from `npm run bedom` output.*
