# Incident Report — Paid Week-46 Bags Missing from Kitchen Picklist

**Incident Date:** Monday, 9 November 2026 (`2026-W46`)  
**Severity:** High (7 customers charged and confirmed, 0 bags packed for them)  
**Blameless Summary:** Seven orders placed between `00:03` and `00:57` Swedish local time (CET) were accepted and paid after the kitchen picklist job had already closed and printed at `00:00` CET because the order service enforced its cutoff in **UTC** instead of **`Europe/Stockholm`**.

---

## 1. Timeline (from `incident/*.jsonl` via `npm run logg`)

All timestamps in the logs are UTC. On 8–9 November 2026, Swedish winter time (CET) was **UTC+1**.

| UTC Timestamp | Local Time (CET) | Service | Correlation ID | Event & Key Details |
| :--- | :--- | :--- | :--- | :--- |
| `2026-11-08T22:41:07.000Z` | `23:41:07` | `order` | `drift` | `tjanst_startad` (`version="2.14.1"`, `"Snabbare utskrift av plocklistan"`) |
| `2026-11-08T22:59:13.858Z` | `23:59:13` | `order` | `req-be5648` | Last included order `b-7457` (`k-2499`) created for `2026-W46` |
| `2026-11-08T23:00:00.120Z` | `00:00:00` | `order` | `jobb-plocklista-2026-W46` | `plocklista_startad` (`schema="måndag 00:00 Europe/Stockholm"`) |
| `2026-11-08T23:00:00.480Z` | `00:00:00` | `order` | `jobb-plocklista-2026-W46` | `plocklista_skapad` (`antalBestallningar=44`, `sistaBestallning="b-7457"`) |
| `2026-11-08T23:00:00.900Z` | `00:00:00` | `order` | `jobb-plocklista-2026-W46` | `plocklista_skickad_till_kok` |
| `2026-11-08T23:03:41.000Z`–`23:03:45.395Z` | `00:03:41` | `api` / `betalning` / `order` / `avisering` | `req-52240d` | `k-2118` (`b-7458`, `familj x3`, `bet-30597`) passed `bryttid_kontroll` (`bryttid="2026-11-09T00:00:00.000Z"` -> `fore_bryttid`) & confirmed |
| `2026-11-08T23:11:09.000Z`–`23:11:11.012Z` | `00:11:09` | all 4 | `req-f83605` | `k-2764` (`b-7460`, `snabb x1`, `bet-30599`) accepted & confirmed |
| `2026-11-08T23:19:52.000Z`–`23:19:54.310Z` | `00:19:52` | all 4 | `req-fc962e` | `k-2033` (`b-7462`, `vego x1`, `bet-30601`) accepted & confirmed |
| `2026-11-08T23:27:30.000Z`–`23:27:32.632Z` | `00:27:30` | all 4 | `req-429882` | `k-2907` (`b-7463`, `vego x2`, `bet-30602`) accepted & confirmed |
| `2026-11-08T23:38:14.000Z`–`23:38:14.991Z` | `00:38:14` | all 4 | `req-9c8d0b` | `k-2450` (`b-7464`, `familj x3`, `bet-30603`) accepted & confirmed |
| `2026-11-08T23:46:03.000Z`–`23:46:04.745Z` | `00:46:03` | all 4 | `req-1e4146` | `k-2281` (`b-7466`, `vego x2`, `bet-30605`) accepted & confirmed |
| `2026-11-08T23:57:48.000Z`–`23:57:49.108Z` | `00:57:48` | all 4 | `req-303a45` | `k-2615` (`b-7467`, `snabb x1`, `bet-30606`) accepted & confirmed |
| `2026-11-09T00:04:17.007Z` | `01:04:17` | `order` | `req-38f553` | First request rejected with `resultat="efter_bryttid"` |
| `2026-11-09T06:00:12.000Z` | `07:00:12` | `order` | `kok` | `packning_startad` (`vecka="2026-W46"`, `antalBestallningar=44`) |

*(Note: `b-7459`, `b-7461`, and `b-7465` were placed during that same hour for week `2026-W47`, so they were unaffected.)*

---

## 2. Hypotheses & Evidence

### Hypothesis 1 (Disproved): Payment gateway retries delayed orders placed before midnight past cutoff
* **What could support it:** `betalning.jsonl` shows `req-52240d` (`k-2118`) failed `forsok=1` and succeeded on `forsok=2` ~3.3s later.
* **What refutes it:** `api.jsonl` shows `req-52240d` first arrived at `2026-11-08T23:03:41.000Z` (`00:03:41` CET)—already **after** midnight—and `k-2764` (`req-f83605`) succeeded on `forsok=1` in 524 ms at `23:11:09Z`. None of the 7 requests started before `23:00:00Z`.

### Hypothesis 2 (Disproved): Release `2.14.1` or the picklist job ran an hour too early
* **What could support it:** Service `order` restarted with `drift` release `2.14.1` (`"Snabbare utskrift av plocklistan"`) at `22:41:07Z`, just 19 minutes before `plocklista_startad`.
* **What refutes it:** `jobb-plocklista-2026-W46` ran on its documented schedule `"måndag 00:00 Europe/Stockholm"`, which in CET (`UTC+1`) is exactly `2026-11-08T23:00:00Z`, and cleanly included all 44 orders up to `b-7457` (`22:59:13.858Z`).

### Hypothesis 3 (Confirmed): `bryttid()` evaluated Monday `00:00 UTC` instead of `Europe/Stockholm` midnight
* **What confirms it:** Every `bryttid_kontroll` in `order.jsonl` logged `"bryttid":"2026-11-09T00:00:00.000Z"` (`01:00:00` CET). All 7 missing orders arrived strictly inside the 60-minute window `[23:00:00Z, 00:00:00Z)`, and the very next `W46` attempt at `2026-11-09T00:04:17.007Z` (`req-38f553`) returned `efter_bryttid`.
* **What refutes it:** Nothing; it explains 100% of the missing orders and the exact boundary.

---

## 3. Root Cause, Verification & Regression Test

* **Root Cause:** In `src/leverans.ts`, `bryttid(vecka)` returned `mandagIVecka(vecka)` directly (`Date.UTC(...)` at `00:00:00Z`), creating a 1-hour gap in winter (CET) and 2-hour gap in summer (CEST) relative to the kitchen picklist schedule (`00:00 Europe/Stockholm`).
* **Reproduction:** Before editing `src/leverans.ts`, a unit test calling `arForeBryttid(new Date('2026-11-08T23:00:00.000Z'), '2026-W46')` and `23:03:41.000Z` returned `true` instead of `false` (test failed as expected).
* **Fix & Regression Test:**
  * Regression test added at the **unit level** (`tests/enhet/leverans.test.ts` — lowest possible level, testing both CET winter `23:00Z` and CEST summer `22:00Z` DST boundaries).
  * Fixed `bryttid(vecka)` in `src/leverans.ts` using `Intl.DateTimeFormat` (`timeZone: 'Europe/Stockholm'`) so cutoff aligns precisely with Monday `00:00` local Swedish time year-round.
* **Risk Matrix Update (`docs/teststrategi.md`):** Marked `R-01` resolved with regression coverage and added `R-11` covering scheduler-vs-domain timezone/DST contract alignment.
* **Operational Follow-up (Blameless):** Reconcile the 7 affected `2026-W46` customers (`k-2118`, `k-2764`, `k-2033`, `k-2907`, `k-2450`, `k-2281`, `k-2615`) with refunds or rescheduled deliveries, and ensure picklist generation reads a snapshot locked at the exact same domain cutoff instant.
