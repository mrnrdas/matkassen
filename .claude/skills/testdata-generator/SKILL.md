---
name: testdata-generator
description: Generate deterministic, GDPR-safe synthetic customers and orders for Matkassen with realistic distributions, relational integrity, and >= 5% edge cases, or validate generated data against the domain model.
---

# Synthetic Test Data Generator Skill (`testdata-generator`)

Use this skill whenever you need realistic, reproducible test data for **Matkassen** without ever touching `prod-utdrag/`.

## Rules
1. **Never read or copy `prod-utdrag/`.** Always use the synthetic generator.
2. **Always pass a deterministic seed** (`--seed`) so every run is reproducible.
3. **Keep generated files gitignored:** write outputs only to `testdata/*.json`.
4. **Preserve >= 5% edge cases** (`kantfall`) covering single-word names, compound surnames, postcode spacing, shipping boundaries (`80000` öre), and discount rules.

## Commands
Generate 100 synthetic customers and linked orders with seed `202612`:
```bash
npm run testdata -- --seed 202612 --antal 100 --ut testdata/syntetisk-data.json
```

Run the generator and immediately validate all generated records against `Kundregister`, `etikett()`, and `Bestallningar` to surface domain defects:
```bash
npm run testdata -- --seed 202612 --antal 100 --verifiera
```

## Output Schema
The generated JSON contains:
- `meta`: `{ seed, antalKunder, antalBestallningar, antalKantfall, andelKantfallProcent }`
- `kunder`: Array of synthetic customer records (`tempId`, `namn`, `epost`, `postnummer`, `allergier`, `kantfall`)
- `bestallningar`: Array of orders linked to `kunder` via `kundTempId`, respecting order history rules for `VALKOMMEN20`
