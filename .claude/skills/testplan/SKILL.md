---
name: testplan
description: Create a structured, risk-based test plan for a Matkassen user story with boundary values, explicit expected results, and source file references.
---

# Test Plan Skill (`testplan`)

When asked to produce a test plan for a user story (e.g. `US-2`):

1. **Read the specifications and implementation first:**
   - Read `krav/user-stories.md` for the requested user story and acceptance criteria.
   - Read the corresponding TypeScript modules in `src/` (e.g., `src/pris.ts`, `src/rabattkoder.ts`) to compare implementation against requirements.
   - Never read `prod-utdrag/`.

2. **Output structure (required):**
   - Start with a brief **Risk Summary** flagging any mismatches between `krav/user-stories.md` and `src/` (including boundary conditions).
   - Provide a **Markdown Table** of test cases with columns:
     `| ID | Test Case | Boundary? | Input | Expected Result |`
   - Express all expected monetary results with explicit amounts in **öre** (and optionally kr).
   - Explicitly cover:
     - All product/catalog variants and quantity boundaries (`1`, `3`, invalid `0`, `4`)
     - Shipping threshold boundaries (`79999`, `80000`, `80001` öre)
     - Discount rules (`VALKOMMEN20` first-order constraint, `HOST10`/`SOMMAR15` expiry dates, discount applied before shipping)
     - 12% VAT calculation and rounding to nearest öre
   - End with a short **Out of Scope** note explaining what is excluded from this plan and why.
