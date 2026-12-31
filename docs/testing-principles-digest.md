# Testing principles: digest for agents

A short summary of [testing-principles.md](testing-principles.md) (TP, v0.1, the owner's document and
the source of truth) and [testing-principles-bindings.md](testing-principles-bindings.md) (how this
project applies it). It exists to save tokens: read this by default, and open the full TP or the
bindings only to check a section you cite or when this digest doesn't answer the question.
**On any conflict, TP and the bindings win.** When either one changes, update this digest in the same commit.

## Core principles (TP §2.1–2.10)
1. Lowest layer that gives confidence. 2. Many fast tests, few slow ones (pyramid, not inverted).
3. Test behaviour through public interfaces, not implementation. 4. One condition per test.
5. Cover combinations deliberately (pairwise), not exhaustively. 6. Every test has a cost: no duplicate
coverage; delete high-level tests made redundant lower down. 7. Flaky or slow suite = broken; quarantine
at once. 8. Test code is production code (Rule of Three before helpers). 9. Escaped bugs become tests at
the lowest suitable layer. 10. Tests are written with the code.

## Layers (TP §3, bindings §1–2)
| Layer | Scope | Here |
|---|---|---|
| L1 Unit | one function/class, no DB/files/network | Vitest, `packages/core`, components without network |
| L2 Integration/Contract | one integration point | Vitest: Drizzle on SQLite, JUnit parsing, API JSON shape contracts |
| L3 API | whole feature through the API, internals real, externals stubbed | Supertest + in-memory SQLite |
| L4 E2E Journey | real UI, critical journeys only | Playwright, journeys J1–J5 only |

- **Layer choice (TP §3.1):** ask in order, stop at first yes: one unit with no I/O → L1; risk in talking
  to something external → L2; feature behaviour across internal parts via API → L3; critical journey with
  value only end to end → L4.
- **Journeys (bindings §2):** J1 sign in/dashboard/sign out (REQ-001, 006) · J2 author Steps case
  (REQ-012) · J3 create run (REQ-021) · J4 execute run (REQ-022) · J5 close run + report (REQ-021.AC4,
  REQ-023). L4 only for these; a new journey needs human approval.
- **Doubles (TP §3.2):** stub what you don't own; contract tests keep stubs honest; lower-environment
  tests via a harness (here: a throwaway local TCM, bindings §9), few, in their own stage; env failure ≠ defect.
- Claude in Chrome runs are agent-executed checks of written cases, not exploratory testing.
- Deviation (owner 2026-12-21): Epic E visual checks (REQ-040 to REQ-049, extended 2026-12-31) may be browser-run cases outside J1 to J5 (`layer` "L4", no journey, `automation` "browser-run", Chrome only; WebKit layout not verified in v1). Nothing else may.

## Pairwise (TP §4, bindings §4–5)
- Use when **3+ independent parameters** with several meaningful values. Not for one parameter
  (equivalence classes + boundaries), sequential/stateful flows, or dependent parameters.
- **Strength:** Standard → 2-way. High → 3-way: permissions and security (REQ-001–006 incl. lockout,
  sessions, roles, API keys) and data deletion (REQ-011.AC2, `delete_case`). Exhaustive if ≤ ~12 combos.
  State tier and reason in `risk`.
- **Model (TP §4.4):** parameters → equivalence-class values → explicit constraints → generate with
  `node scripts/pairwise.mjs` (never hand-pick) → negative values one at a time, outside the rows →
  store model and rows (`artifacts/pairwise/<case-key>.model.json`, `.pairs.json`).
- Every row needs an expected result from the business rule, not from observed behaviour (TP §4.5).

## Personas (TP §5, bindings §3)
Library `personas/tcm-personas.md` (PER-001–006, by REQ-002 role). Reference by ID, never redefine.
Only a human approves a new persona. Build-time checks with no user carry PER-003 as a nominal persona.

## Test case pattern (TP §6, bindings §6)
JSON in `artifacts/cases/REQ-xxx.cases.json`: `key` `REQ-xxx-TC-nnn`, `title` (behaviour, not method),
`persona`, `layer`, `risk`, `refs` (REQ/AC ids), `technique`, `why_layer` (why no lower layer works),
`pairwise` {model, strength, rows}, `scenario` {given[], when, then[]}, `steps` [{action, expected,
do?, check?}] for L4 and browser-run cases, `automation`, `status` (draft/automated/quarantined/retired).
**Writing rules (TP §6.3):** minimal Given; one action in When; Then asserts observable results of one
condition; same G/W/T (Arrange/Act/Assert) at every layer; no logic in tests except parameterized
tables; independent and self-cleaning; no sleeps; no trivial-code tests; don't chase coverage %.

## Workflow and done (TP §7, §8)
Read change + requirement → list behaviours (incl. errors, boundaries) → pick layer (prefer L1) → check
for existing tests, extend or move down → persona → pairwise if 3+ params → write case, then test →
test fails for the right reason, then passes → self-review. A failing higher-level test with no failing
lower one means a lower-level test is missing.

## Autonomy, data, gates (bindings §7–8)
- Agents alone: add/change L1–L3 cases and tests inside a signed-off REQ; extend; move coverage down.
- Human: new persona, new L4 case or journey, retire/delete a test, change a risk tier, accept a Major
  as a risk. Any change to a signed-off cases file needs a new sign-off.
- Synthetic data only (API + seed builders). Before dev: `node scripts/ready-check.mjs REQ-xxx` exits 0.
  Before merge: `ci-ok`.
