# Test Strategy — Matkassen

**Scope:** Verification of the Matkassen meal-kit ordering service (`src/`, `public/`, `openapi.yaml`, `krav/user-stories.md`).  
**Baseline Suite Before Changes:** 29 active tests — 11 Unit (38%), 4 Integration (14%), 14 E2E (48%); 5 quarantined flaky tests in `tests/instabila/`; 46.43% mutation score on `src/pris.ts`.

---

## 1. Risk Matrix

Every risk is classified by **Probability** (1–3: Low/Medium/High), **Consequence** (1–3: Low/Medium/High), **Priority Score** (`P × C`), and **Origin** (**Agent** = found by static/code inspection vs. **Business** = found by domain, Swedish tax/calendar rules, or OpenAPI contract interpretation).

| ID | Risk Description | Prob. | Conseq. | Score | Origin | Target Level |
| :--- | :--- | :---: | :---: | :---: | :--- | :--- |
| **R-01** | **Weekly cutoff timezone mismatch (`src/leverans.ts`):** `bryttid()` uses Monday `00:00 UTC` instead of Sunday `23:59 Europe/Stockholm`, accepting orders 1–2 hours after the kitchen picklist is generated. | High (3) | High (3) | **9** | **Business** | Unit + Integration |
| **R-02** | **Free shipping boundary off-by-one (`src/pris.ts`):** `frakt()` checks `> 80000` instead of `>= 80000` (`US-2 AC 5`), overcharging customers 59 kr on 800.00 kr orders. | High (3) | Med (2) | **6** | **Agent** | Unit |
| **R-03** | **VAT calculation on gross total (`src/pris.ts`):** `momsDel()` computes 12% *on top* (`belopp * 12 / 100`) instead of extracting 12% VAT included in gross food prices (`belopp * 12 / 112`). | High (3) | Med (2) | **6** | **Business** | Unit |
| **R-04** | **Payment failure / partial order state (`src/bestallningar.ts`):** If `betaltjanst.debitera()` fails or throws `BETALTJANST_SVARAR_INTE`, an unpaid order must never be saved or appear on `/plocklista`. | Med (2) | High (3) | **6** | **Agent** | Unit + Integration |
| **R-05** | **Duplicate cancellation double-refund (`src/bestallningar.ts`):** Calling `DELETE /bestallningar/{id}` twice must not invoke `betaltjanst.aterbetala()` a second time (`US-4 AC 3`). | Med (2) | High (3) | **6** | **Agent** | Unit + Integration |
| **R-06** | **Single-word or compound customer names crash `etikett()` (`src/kunder.ts`):** Splitting on `' '` throws `TypeError` on single-word names (e.g., `"Björk"`) and truncates multi-word surnames; spaces in postcodes are rejected. | High (3) | Med (2) | **6** | **Business** | Unit |
| **R-07** | **Discount code rules & expiry (`src/rabattkoder.ts`):** `VALKOMMEN20` leaking to repeat customers (must ignore `AVBOKAD` orders when counting prior paid orders), expired `SOMMAR15` accepted, or case/whitespace failing. | Med (2) | Med (2) | **4** | **Agent** | Unit + Integration |
| **R-08** | **API contract status mismatch (`src/kunder.ts` vs. `openapi.yaml`):** Duplicate email throws HTTP `400` instead of contract-mandated `409` (`EPOST_FINNS`), breaking API clients. | High (3) | Low (1) | **3** | **Agent** | Integration |
| **R-09** | **Picklist integrity (`src/bestallningar.ts`):** `/plocklista?vecka=...` accidentally including `AVBOKAD` orders or orders from other weeks. | Low (1) | High (3) | **3** | **Business** | Unit + Integration |
| **R-10** | **End-to-end UI checkout & cancellation flow (`public/app.js`):** Frontend fails to chain `/kunder` -> `/bestallningar`, misformats öre, hides error banners, or breaks cancellation button. | Med (2) | High (3) | **6** | **Business** | E2E |
| **R-11** | **Scheduler vs. domain timezone / DST drift (added post-incident):** Scheduled jobs (`Europe/Stockholm`) and domain cutoffs diverging across CET/CEST DST transitions (`UTC+1` vs `UTC+2`). | Med (2) | High (3) | **6** | **Business** | Unit |

### What the Agent Found vs. What Only Business/Domain Review Found
* **Agent-identified risks (4 risks: `R-02`, `R-04`, `R-05`, `R-08`, plus `R-07`):** Code-level defects visible by comparing conditionals, error codes, and mocks against explicit literals (`> 80000` vs `>=`, `400` vs `409`, `avboka` early-return guard, weak mock-only `bestallningar.test.ts`).
* **Business/domain-only risks (5 risks: `R-01`, `R-03`, `R-06`, `R-09`, `R-10`):**
  * **Swedish VAT law (`R-03`):** Prices *include* 12% VAT (`priser inklusive 12 % moms`), so VAT is `12/112` of the gross price—an agent reading the existing E2E test asserting `72,96 kr` on `608,00 kr` treats the bug as expected behavior.
  * **Swedish calendar & kitchen operations (`R-01`):** Understanding that "Sunday 23:59" in `US-1` means `Europe/Stockholm` (CET/CEST) rather than UTC midnight.
  * **Real Swedish naming & postcode conventions (`R-06`):** Single-word mononyms, noble/compound surnames (`von Essen`), and `114 55` spacing.

---

## 2. Boundary Value Analysis

| Rule | Parameter | Invalid Below | Valid Lower Boundary | Valid Upper Boundary | Invalid Above |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Bag quantity (`US-1`, `US-2`) | `antal` | `0`, `-1`, `1.5` | **`1`** | **`3`** | `4` |
| Free shipping (`US-2 AC 5`) | `summaEfterRabattOre` | `79999` (59 kr) | **`80000`** (0 kr) | `209700` (0 kr) | — |
| Discount % (`pris.ts`) | `procent` | `-1` | **`0`** | **`100`** | `101` |
| Stockholm delivery area (`US-3`) | `postnummer` prefix | `09999` | **`10000`** | **`19999`** | `20000`, `1234`, `123456` |
| `SOMMAR15` expiry (`US-2 AC 4`) | `nu` (UTC) | — | **`2026-08-31T23:59:59.999Z`** | — | **`2026-09-01T00:00:00.000Z`** |
| `HOST10` expiry (`US-2 AC 4`) | `nu` (UTC) | — | **`2026-12-31T23:59:59.999Z`** | — | **`2027-01-01T00:00:00.000Z`** |
| Weekly cutoff (`US-1 AC 3`) | `nu` (`Europe/Stockholm`) | — | **Sun `23:59:59.999`** (CET/CEST) | — | **Mon `00:00:00.000`** (CET/CEST) |

---

## 3. Prioritized Test Cases

| ID | Risk | Level | Input / Scenario | Expected Result |
| :--- | :--- | :--- | :--- | :--- |
| **TC-01** `[BOUNDARY]` | R-01 | Unit | `arForeBryttid(new Date('2026-11-08T22:59:59.999Z'), '2026-W46')` vs `2026-11-08T23:00:00.000Z` (CET) | `true` at `22:59:59.999Z`; `false` at `23:00:00.000Z` |
| **TC-02** `[BOUNDARY]` | R-01 | Unit | Summer DST check: `2026-W25` around `2026-06-14T21:59:59.999Z` vs `22:00:00.000Z` (CEST = UTC+2) | `true` before `22:00Z`; `false` at/after `22:00Z` |
| **TC-03** `[BOUNDARY]` | R-02 | Unit | `frakt(79999)` and `frakt(80000)` | `5900` for `79999`; `0` for `80000` |
| **TC-04** | R-03 | Unit | `momsDel(60800)` and `summera(vego, 1, 0)` | `momsOre === Math.round((60800 * 12) / 112)` (`6514`) |
| **TC-05** `[BOUNDARY]` | R-02, R-07 | Unit | `delsumma(kasse, antal)` with `0, 1, 3, 4, 1.5` and all 3 `KASSAR` (`snabb`, `vego`, `familj`) | Throws `OGILTIGT_ANTAL` for `0, 4, 1.5`; exact prices `40000/54900/69900` |
| **TC-06** | R-04 | Unit | `Bestallningar.lagg()` when injected `betaltjanst.debitera` rejects with `BETALTJANST_SVARAR_INTE` | Rejects with `BETALTJANST_SVARAR_INTE`; order map & `plocklista` remain empty |
| **TC-07** | R-05 | Unit | `Bestallningar.avboka(id, nu)` called twice before cutoff | First sets `AVBOKAD` + calls `aterbetala` once; second keeps `AVBOKAD` with `aterbetala` call count still `1` |
| **TC-08** `[BOUNDARY]` | R-07 | Unit | `rabattprocent` for `VALKOMMEN20` (`tidigareBestallningar=0` vs `1`), `SOMMAR15` at `23:59:59.999Z` vs `+1ms` | `20` / throws `RABATTKOD_BARA_FORSTA`; `15` / throws `RABATTKOD_UTGANGEN` |
| **TC-09** `[BOUNDARY]` | R-06 | Unit | `registrera()` with postcodes `09999, 10000, 19999, 20000`; `etikett()` with `"Anna Svensson"`, `"Björk"`, `"Karl-Johan von Essen"` | `09999`/`20000` throw `UTANFOR_LEVERANSOMRADE`; `etikett` never throws `TypeError` |
| **TC-10** | R-08 | Integration | `POST /kunder` twice with same email (case-insensitive) | Second call returns HTTP `409` `{ fel: 'EPOST_FINNS' }` |
| **TC-11** | R-04 | Integration | `POST /bestallningar` with failing `betaltjanst` (`felandel: 1`) | HTTP `502` `{ fel: 'BETALTJANST_SVARAR_INTE' }`, `/plocklista` stays empty |
| **TC-12** | R-09 | Integration | Create 2 orders for `2026-W46` and 1 for `2026-W47`, cancel 1 of `2026-W46`, query `GET /plocklista?vecka=2026-W46` | Returns exactly 1 `BETALD` order for `2026-W46` |
| **TC-13** | R-05 | Integration | `DELETE /bestallningar/{id}` before cutoff, then again, plus after cutoff (`BRYTTID_PASSERAD`) | Returns `200 AVBOKAD` idempotently before cutoff; `409 BRYTTID_PASSERAD` after |
| **TC-14** | R-10 | E2E | Browser checkout happy path (`public/index.html`) | Receipt `#kvitto` visible with `Betald` status and formatted totals |
| **TC-15** | R-10 | E2E | Browser checkout + click `Avboka` | Receipt status updates to `Avbokad` |
| **TC-16** | R-10 | E2E | Browser validation error banner (`epost`, `postnummer`, `antal=4`, unknown code) + discount (`VALKOMMEN20`) | `#felmeddelande` displays exact Swedish error texts; receipt shows discount |

---

## 4. What We Do NOT Test & Why

| Excluded Area | Quantitative Justification & Rationale |
| :--- | :--- |
| **`src/server.ts` HTTP entrypoint** | 13 lines of declarative Node `http.createServer` + `listen()` wiring with zero branching logic. Testing it adds port-binding overhead without mitigating domain risk (already excluded from coverage in `vitest.config.ts`). |
| **Redundant arithmetic matrix in E2E (`tests/e2e/pris.spec.ts`)** | Currently accounts for **8 of 14 E2E tests (57% of E2E suite, ~2.6 s browser overhead)** verifying simple multiplication/shipping/VAT numbers already faster and more exhaustively covered in ~2 ms unit tests. Removing 8 redundant E2E tests shrinks E2E to **4–5 critical user flows** and rebalances the pyramid. |
| **Visual CSS styling (`public/stil.css`)** | 87 lines of static layout/color rules with zero business impact; DOM visibility and text assertions in Playwright E2E sufficiently prove usability. |
| **Node.js `IncomingMessage` / `URL` internals** | Standard Node 22 built-ins; only our JSON parse error wrapper (`OGILTIG_JSON`) and routing fallback (`404 SIDAN_SAKNAS`) are tested at the integration level. |
