---
name: qa-pairwise
description: Build a pairwise (all-pairs / t-way) parameter model for a test case and generate its covering rows with scripts/pairwise.mjs — equivalence-class values, constraints, seed rows, strength from the risk tier (2-way standard, 3-way high, full when tiny). Use when a behaviour depends on 3 or more independent parameters, when qa-test-design reaches its pairwise step, when asked for "pairwise / combinatorial / all-pairs rows", or when a model changed and its rows must be regenerated or checked.
---

# qa-pairwise

Turns a parameter model into the smallest set of rows that covers every pair (or triple) of values.
Rules: [testing-principles.md](../../../docs/testing-principles.md) §4 (TP wins on conflict) and
[bindings](../../../docs/testing-principles-bindings.md) §4–5. Contract:
[schemas/param-model.schema.json](../../../schemas/param-model.schema.json).

## When not to use it
- Fewer than 3 independent parameters: use equivalence classes, boundaries or a decision table (TP §4.2).
- A stateful or sequential flow: model the states instead.
- Parameters that depend on each other: express the dependency as a constraint, or split the model.

## Steps
1. **Model.** Write `artifacts/pairwise/<case-key>.model.json`:
   - `parameters`: each value is an **equivalence class** (`specific-0`, `boundary-max`), never a raw
     list of inputs (TP §4.4.2). Only **valid** classes: invalid values become separate negative
     cases, one per case (TP §4.4.5).
   - `constraints` (TP §4.4.3), each `{ "if": {...}, "then": ..., "why": "..." }`:
     - `then` object (`{"os": "macOS"}`): rows matching `if` must also match `then`;
     - `then: "exclude"`: rows matching `if` are impossible;
     - `then: "expect_<outcome>"`: rows matching `if` are labelled with that expected outcome
       (for example `expect_forbidden`); nothing is removed.
   - `seeds`: rows that must appear, such as the happy path. A seed may name only some parameters.
   - `strength` from the case's `risk`: `Standard` → 2, `High: …` → 3; `"full"` when the whole
     space is about 12 combinations or fewer (bindings §4).
   - `refs`: the REQ/AC ids the model serves.
2. **Generate.** `node scripts/pairwise.mjs artifacts/pairwise/<case-key>.model.json`. It writes
   `<case-key>.pairs.json`, prints the rows as a table, and reports tuple coverage (must be 100%)
   and how many combinations the constraints removed. **Never edit or hand-pick rows** (TP §4.4.4):
   change the model and regenerate.
3. **Read the warnings.**
   - *More than one expected outcome* on a row: two negative conditions may mask each other.
     Add an `exclude` constraint that keeps them apart, and cover the combination in its own case
     if it matters.
   - *Space is tiny*: switch to `"strength": "full"`.
   - *Fewer than 3 parameters*: pairwise is the wrong technique (see above).
4. **Oracle.** Give each row its expected result from the business rule in the REQ, never from
   what the app does (TP §4.5). Rows with an `expect` label take that outcome.
5. **Link.** On the test case, set
   `"pairwise": { "model": "artifacts/pairwise/<key>.model.json", "strength": 2, "rows": "artifacts/pairwise/<key>.pairs.json" }`
   and add `"Pairwise"` to `technique`.
6. **Keep in step.** After any model change, rerun step 2. `node scripts/pairwise.mjs <model> --check`
   exits 1 when the rows are missing or stale; run it before review and sign-off.

## Output
- `<case-key>.model.json` and `<case-key>.pairs.json` in `artifacts/pairwise/`.
- A short note for the coverage file: parameters × values, strength and why, constraints and why,
  rows generated versus exhaustive, and any warnings and how they were handled.
