# How this project applies the testing principles

Status: **accepted by the project owner (2026-12-02)**. Sections marked *Accepted* settle an open decision of
[testing-principles.md](testing-principles.md) §9. Changing one now needs the owner's approval.

[testing-principles.md](testing-principles.md) is the owner's document and the source of truth.
Do not edit it to fit the tooling. When this project departs from it, record the departure under
**Deviations** below. All `qa-*`, `req-*`, `sdlc-*` skills and the agents cite principles as
`TP §n` (for example `TP §3.1` for layer selection, `TP §2.4` for core principle 4).

## 1. Layers on this stack (TP §3)
| Layer | Here | Examples |
|---|---|---|
| L1 Unit | Vitest; pure logic in `packages/core`, React components with no network | `parseEstimate` boundaries, `rollupStatus` precedence, `can(role, action)`, JUnit name → case-id mapper, validators |
| L2 Integration / Contract | Vitest against one integration point: Drizzle repositories on SQLite, JUnit XML parsing from a file, API JSON serialization; contract tests for the TestRail-compatible API shape that `qa-tcm-sync` and the Playwright TCM reporter consume | repository queries, migrations, `_links` pagination shape |
| L3 API | Supertest against the Express app with real wiring and an in-memory SQLite database (the same engine as production) | every `/api/v2` endpoint 200/400/401/403, run snapshot immutability (REQ-021.AC5), bulk-result atomicity (REQ-030.AC4), lockout (REQ-004) |
| L4 E2E Journey | Playwright through the UI, **named critical journeys only** (§2) | J1–J6 |
| Exploratory | Human, unscripted sessions | usability, design, a11y judgement |

Claude in Chrome runs (`qa-browser-execution`) are **agent-executed checks**, not exploratory testing.
They run L4 journey cases, and they run new UI cases once before those cases are automated. Their
failures follow TP §2.9: each confirmed defect gets a regression test at the lowest suitable layer.

## 2. Critical journeys — the L4 list (TP §3.1, open decision 2) — *Accepted 2026-12-02*
| ID | Journey | Traces to |
|---|---|---|
| J1 | Sign in, see the dashboard, sign out | REQ-001, REQ-006 |
| J2 | Author a Steps-template test case | REQ-012 |
| J3 | Create a run from selected cases | REQ-021 |
| J4 | Execute a run: per-step results and Pass & Next | REQ-022 |
| J5 | Close a run and read its report | REQ-021.AC4, REQ-023 |

An agent may add an L4 case only for a journey on this list. A new journey needs human approval.

## 3. Personas (TP §5) — *Accepted 2026-12-02*
The library is [../personas/tcm-personas.md](../personas/tcm-personas.md) (PER-001 to PER-006).
It is adapted from the TP §5.2 starter set, because in this app behaviour changes with the REQ-002
role. Cases reference personas by ID. Only a human approves a new persona.
Build-time checks with no user (source scans, stylesheet-text checks) carry PER-003 as a nominal persona;
the field has no meaning for them (owner decision 2026-12-21, Epic E).

## 4. Risk tiers (TP §4.3, open decision 1) — *Accepted 2026-12-02*
- **High → 3-way:** permissions and security (REQ-001 sign-in, REQ-004 lockout, REQ-005 sessions, REQ-006 sign-out, REQ-002 roles,
  REQ-003 API keys), and data deletion (REQ-011.AC2, `delete_case`).
- **Standard → 2-way:** everything else.
- **Exhaustive:** when the full space has about 12 combinations or fewer.

## 5. Pairwise generation (TP §4.4)
`scripts/pairwise.mjs` (milestone M1) is the generator. It must support strength 2 and 3,
constraints, and seed rows. Models and generated rows are stored in
`artifacts/pairwise/<case-key>.model.json` and `.pairs.json`.

Run `node scripts/pairwise.mjs <model.json>` (skill `qa-pairwise`); `--check` fails when the rows are
missing or older than the model. A case whose rows are not generated yet stays `draft` with
`"rows": "pending generation"`. Rows are never picked by hand (TP §4.4.4). Negative values go in
one at a time, outside the generated rows (TP §4.4.5).

## 6. Test case contract and tooling mapping (TP §6, open decision 3) — *Accepted 2026-12-02*
JSON fields in `artifacts/cases/REQ-xxx.cases.json`, mapped to the TP §6.1 template:

| TP field | JSON | TestRail (app) | Playwright |
|---|---|---|---|
| ID | `key` `REQ-xxx-TC-nnn` (see Deviations) | `custom_key`, shown as `C<id>` | title prefix `C<id>` |
| Behaviour name | `title` | Title | test title |
| Persona | `persona` (`PER-00n`) | Preconditions, first line | `test.use({ role })` |
| Layer | `layer` (`L1`–`L4`, `exploratory`) | Type (custom field) | spec folder |
| Risk tier | `risk` (`Standard` or `High: <reason>`) | Priority (High → High/Critical) | tag `@high-risk` |
| Traces to | `refs` (REQ and AC ids) | References | annotation |
| Technique | `technique` | custom field | — |
| Why this layer | `why_layer` | Preconditions, note | — |
| Parameters, constraints, rows | `pairwise` `{ model, strength, rows }` (file paths) | Preconditions, link | parameterized test |
| Given / When / Then | `scenario` `{ given: [], when, then: [] }` | Given → Preconditions; When/Then → Text template (L1–L3) | `test.step` per Given/When/Then |
| Steps (L4 and agent-run only) | `steps` `[{ action, expected, do?, check? }]` | Steps template | Page Object calls |
| Automation | `automation` (`file::test name`, or `planned`) | Automation status | — |
| Status | `status` (`draft`, `automated`, `quarantined`, `retired`) | — | `test.fixme` when quarantined |

## 7. Agent autonomy (open decision 5) — *Accepted 2026-12-02*
- **Agents alone:** add or change L1–L3 cases and tests inside a signed-off REQ; extend existing
  tests instead of duplicating them; move coverage down a layer.
- **Human review (gate H2, or ad hoc):** a new persona, a new L4 case or journey, retiring or deleting
  a test, changing a risk tier, accepting a Major finding as a risk.
- Sign-off hashes the cases file (`scripts/ready-check.mjs`), so any later change to the cases
  needs a new sign-off.

## 8. Test data (open decision 4) and quality gates (open decision 6) — *Accepted 2026-12-02*
- Synthetic data only, created through the API and seed builders (REQ-114 of the E2E
  framework). There is no production data.
- Before dev: `node scripts/ready-check.mjs REQ-xxx` exits 0. Before merge: the `ci-ok` check
  (REQ-201.AC3). Flaky tests are detected per REQ-144 and quarantined the day they are found (TP §8).

## 9. Harnesses and lower environments (TP §3.2) — *Accepted 2026-12-04*
The app calls no third-party services, and CI v1 has no hosted environment (CI/CD requirements, out of
scope). Here the lower environment is a **throwaway Test Case Manager**: the app started locally or in a
CI job on a fresh SQLite database, with seeded test accounts and API keys (REQ-114). That running app is
the harness for the tools that talk to the TCM over HTTP:

| Integration | Stub or contract coverage (L2) | Lower-environment test through the harness |
|---|---|---|
| `qa-tcm-sync` → `/api/v2` | API JSON shape contract (§1) | Sync a small cases file twice; the second run changes nothing (idempotent by `custom_key`) |
| Playwright TCM reporter (REQ-132) | Same contract | Report a tiny suite with `TCM_REPORT=1`; statuses and step results land on the run. With the TCM stopped, the suite still passes and the payload is saved for resend (REQ-132.AC5) |
| JUnit import in CI (REQ-131) | JUnit XML parsing (§1) | Post a merged JUnit file to `import_junit/{run_id}`; unmapped tests are reported (REQ-031.AC2) |

- These tests run in their own CI stage, after the L1–L3 stages.
- Never point them at a shared or long-lived TCM. Credentials come from the `tcm` environment or
  Actions secrets (REQ-222.AC2).
- If the throwaway TCM fails to start, report an environment problem, not a product defect.
- Add a row when a new outside integration appears, such as a hosted preview per PR (CI/CD open item).

## Digest
[testing-principles-digest.md](testing-principles-digest.md) summarises TP and this file for agents,
to save tokens. It is derived, not a source: on conflict TP and this file win, and a change to either
updates the digest in the same commit.

## Deviations
| Principle | This project | Why |
|---|---|---|
| TP §6.1 ID `TC-<area>-<nnn>` | `REQ-xxx-TC-nnn` | Each case traces to one REQ, and `ready-check` maps keys to ACs. Accepted by the owner 2026-12-02. |
| TP §6.1 Markdown case | JSON with the same fields (§6) | Machine-readable for TCM sync, the Playwright generator and the browser agent. Markdown can be rendered from the JSON. |
| TP §3 "exploratory is human" | Agent Chrome runs are added beside it | They are scripted checks of written cases, not exploration (§1). |
| TP §3.1 / bindings §2 L4 only for journeys J1 to J5 | Epic E (look and feel, REQ-040 to REQ-049; extended from REQ-043 by the owner 2026-12-31) may have browser-run cases outside J1 to J5: written cases with steps (`layer` "L4", no journey, `automation` "browser-run") that the agent runs in Chrome for computed colours, focus ring, widths and title wrapping; not automated in CI. WebKit layout is not verified in v1 (accepted risk). | jsdom has no layout, a new journey or a change to J1/J2 would need a re-sign-off, and the owner chose agent runs. Accepted by the owner 2026-12-21; limited to Epic E visual checks. |
