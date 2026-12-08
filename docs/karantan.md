# Flaky Test Diagnosis & Quarantine Log

## Diagnostic Summary (`npm run upprepa -- 20`)

| Test File | Baseline Failure Rate | Root Cause | Action Taken | After Rate |
| :--- | :---: | :--- | :--- | :---: |
| `tests/instabila/betalning.test.ts` | **4 / 20 red (20%)** | Instantiated `new SimuleradBetaltjanst()` with default `felandel: 0.15` (15% random failure). | **Fixed & moved** to `tests/enhet/betalning.test.ts` with explicit `felandel: 0` (success) and `felandel: 1` (`BETALTJANST_SVARAR_INTE`). | **0 / 20 (0%)** |
| `tests/instabila/kundregister.test.ts` | **14 / 20 red (70%)** (with `--sequence.shuffle`) | All 3 tests shared the global `standardregister` singleton and depended on sequential execution order (`register` -> `find` -> `antal() === 1`). | **Fixed & consolidated** into `tests/enhet/kunder.test.ts`, where each test constructs an isolated `new Kundregister()`. | **0 / 20 (0%)** |
| `tests/instabila/avisering.test.ts` | **3 / 20 red (15%)** | `Bestallningar.lagg()` triggers `void this.aviserare.skicka(...)` fire-and-forget while the test sleeps a fixed `120 ms` against `SimuleradAviserare`'s random `60–140 ms` delay. | **Quarantined** in `tests/instabila/avisering.test.ts` pending architectural decision on notification flush/awaitability (unit behavior already verified via spy in `tests/enhet/bestallningar.test.ts`). | Quarantined |

---

## Active Quarantine Register

| Test | Reason | Owner | Latest Action Date | Planned Resolution |
| :--- | :--- | :--- | :---: | :--- |
| `tests/instabila/avisering.test.ts` (`kunden får ett meddelande när beställningen är lagd`) | Race condition: `Bestallningar.lagg()` does not await `aviserare.skicka()`, and `SimuleradAviserare` delays randomly up to `140 ms` while the test waits `120 ms`. | Ranjan | `2026-12-20` | Either expose a deterministic `flush()` / `onSent` callback on `SimuleradAviserare` or replace the fixed `setTimeout` sleep with `vi.waitFor()` + injected `minstMs: 1, mestMs: 2`. |
