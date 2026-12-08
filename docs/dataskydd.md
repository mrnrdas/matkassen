# Data Protection Assessment & Synthetic Test Data — Matkassen

**Scope:** Customer, order, and test data handling (`src/`, `testdata/`, `prod-utdrag/`, `.claude/`).

---

## 1. Personal Data Handled by the System

| Data Element | Where Used | Classification & Risk |
| :--- | :--- | :--- |
| **Name (`namn`)** | Customer registration, bag label (`etikett`) | Direct personal identifier (GDPR Art. 4) |
| **Email (`epost`)** | Customer registration, deduplication, notifications | Direct personal identifier & login/contact channel |
| **Postcode (`postnummer`)** | Delivery area check (`10`–`19`), bag label | Location identifier (combined with name/address in `prod-utdrag/kunder-utdrag.csv`, identifies home address) |
| **Allergies (`allergier`)** | Optional customer field (`POST /kunder`) | **Health-adjacent / Special Category Data (GDPR Art. 9)** — reveals dietary/medical conditions (`celiaki`, `laktos`, `nötter`) |
| **Payment reference (`betalningsreferens`) & orders** | `Bestallningar`, financial receipts | Transaction history & financial linkage |
| **Street address & phone (`prod-utdrag/kunder-utdrag.csv`)** | Legacy DB dump left in repository | High-risk PII + apartment numbers; must never be used in tests or AI context |

---

## 2. Why Synthetic Data (and What Was Excluded)

* **Chosen approach:** A deterministic, seeded generator (`.claude/skills/testdata-generator/SKILL.md` + `verktyg/testdata.ts`) powered by `@faker-js/faker` (`fakerSV`) producing purely synthetic identities with `.example.test` domains.
* **Rejected alternatives:**
  * *Copying `prod-utdrag/kunder-utdrag.csv` into test fixtures:* Unacceptable GDPR risk and teaches AI assistants/logs real customer attributes (including allergy health data).
  * *Anonymizing/masking the production dump:* Even masked production rows retain subtle correlation risks (rare allergies + postcodes) and fail to systematically cover missing edge cases (such as `80000` öre shipping boundaries or 10% edge-case density).

---

## 3. Generator Design, Distributions, Relations & Edge Cases

* **Command:** `npm run testdata -- --seed 202612 --antal 100 --verifiera`
* **Seed & Volume:** Default `seed=202612`, `100` synthetic customers + `114` linked orders (`214` total rows), giving **7.0% explicit edge cases** (`10` customer edge cases + `5` order edge cases, exceeding the `>= 5%` requirement).
* **Weighted Distributions:**
  * Meal bags: `snabb` 30%, `vego` 40%, `familj` 30%.
  * Quantities: `1` (50%), `2` (35%), `3` (15%).
  * Allergies: none (65%), 1 allergy (25%), 2 allergies (10%).
* **Relational Integrity:** Every order links to a generated customer (`kundTempId`); `VALKOMMEN20` is assigned only on first orders (`nr === 1`) unless explicitly testing repeat-order rejection.
* **Edge Cases (`kantfall`):** Single-word names, compound/particle surnames (`af ...`), postcodes with spaces (`"119 42"`), out-of-area postcodes (`09999`, `20000`, `90325`), and exact `80000` öre shipping-boundary orders.

### Defects Found by Synthetic Data (`seed=202612`, `antal=100`)
Running `--verifiera` before fixing `src/kunder.ts` immediately caught **8 real defects** (plus 2 expected out-of-area rejections):
1. **`ETIKETT_CRASH` (3 rows: `synth-k-10` Rasmus, `synth-k-50` Robin, `synth-k-90` John):** `etikett()` threw `TypeError: Cannot read properties of undefined (reading 'toUpperCase')` on single-word names (`US-3 AC 6` violation).
2. **`ETIKETT_TRUNCATED_SURNAME` (3 rows: `synth-k-20`, `synth-k-60`, `synth-k-100`):** `etikett()` dropped noble/compound surname particles (`af ...`), printing only the last token.
3. **`KUND_AVVISAD` on spaced postcodes (2 rows: `synth-k-30` `"119 42"`, `synth-k-70` `"171 51"`):** Valid Stockholm postcodes formatted with a Swedish space were rejected with `OGILTIGT_POSTNUMMER`.

All 3 issues were subsequently fixed in `src/kunder.ts` and covered in `tests/enhet/kunder.test.ts`.

---

## 4. Access Control, Retention & Deletion

* **Access:** Generated data is written solely to `testdata/*.json`, which is listed in `.gitignore` and never committed. Only local test runs and developers/CI runners executing `npm run testdata` access it.
* **Retention & Deletion:** Synthetic output files are ephemeral and carry zero legal retention requirement; they can be deleted anytime (`rm testdata/*.json`) and regenerated identically from `--seed`.
* **Agent Permission Enforcement (`.claude/settings.json` + `.claude/hooks/block-prod-read.mjs`):**
  * `permissions.deny` blocks `Read(./prod-utdrag/**)`, `Grep(./prod-utdrag/**)`, and `Glob(./prod-utdrag/**)`.
  * `PreToolUse` hook `block-prod-read.mjs` actively inspects `Read|Grep|Glob|Bash` calls and exits with code `2` if `prod-utdrag` or `kunder-utdrag.csv` is targeted.
  * **Verified proof:** Piping `{"tool_name":"Read","tool_input":{"file_path":"prod-utdrag/kunder-utdrag.csv"}}` into `node .claude/hooks/block-prod-read.mjs` exited with code `2` and stderr `"BLOCKED by PreToolUse hook: Agent is forbidden from reading or inspecting prod-utdrag/ (production customer export)."`.
