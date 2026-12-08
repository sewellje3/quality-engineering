---
name: qa-test-design
description: Draft test cases from a requirement's acceptance criteria before any dev work starts, following docs/testing-principles.md — lowest layer that gives confidence (L1–L4), persona by ID, Given/When/Then, one condition per test, tool-generated pairwise for 3+ independent parameters. Use when a REQ has passed adversarial review, when asked to "write/draft/design test cases for REQ-xxx", or when a requirement changed and its cases must be updated. Produces artifacts/cases/REQ-xxx.cases.json and a coverage matrix.
---

# qa-test-design — test cases first, code second

The rules come from **[docs/testing-principles.md](../../../docs/testing-principles.md)** (TP), the
project owner's document. [docs/testing-principles-bindings.md](../../../docs/testing-principles-bindings.md)
says how TP applies to this stack (layers, journeys, personas, risk tiers, JSON fields). **Read the
digest first** ([docs/testing-principles-digest.md](../../../docs/testing-principles-digest.md)); open TP or the bindings only for a section you cite or a
point the digest does not cover. If this skill and TP disagree, TP wins: follow it and report the conflict.

Cases are written **from the requirement, before the feature exists** (TP §2.10). They are the
contract the developer builds to and the script the browser agent runs.

## Inputs
- The REQ, printed with `node scripts/req-slice.mjs REQ-xxx` (do not read whole `requirements/*.md` files), after it passed `qa-adversarial-review` (or with its open items
  listed in the ticket).
- The latest `artifacts/refinement/REQ-xxx/review-<n>.md`. Its *Test-design notes* list the
  parameters, classes, boundaries and states.
- `personas/tcm-personas.md`, and any existing `artifacts/cases/*.cases.json` (check for duplicates).

## Procedure (TP §7)
1. **Identify the behaviours** each AC introduces, including error and boundary behaviours. One
   behaviour → one case → one condition (TP §2.4, §6.3).
2. **Choose the layer** for each behaviour with TP §3.1. Ask in order and stop at the first yes:
   - L1: one function or class on its own, without touching a database, files or the network.
   - L2: the risk is in talking to something external, such as a query, serialization or contract.
   - L3: the behaviour runs across internal components and is reachable through the API.
   - L4: a critical journey from bindings §2 that only has value end to end.

   Write `why_layer` as one sentence on why no lower layer can cover it. An L4 case must name its
   journey (J1–J5) and is flagged for human approval if the journey is not on the list.
3. **Check existing cases** at the same or a lower layer. Extend rather than duplicate (TP §2.6,
   §7.4). A role rule enforced by the API is tested at L3; L4 only samples it.
4. **Pick the persona(s)** by ID from `personas/tcm-personas.md`. Do not define a persona inside a
   case. If none fits, propose a new one in the coverage notes for human approval (TP §5.1).
5. **Pairwise** when the behaviour depends on **3 or more independent parameters**, each with
   several meaningful values (TP §4.2):
   - Build the model from equivalence classes, not raw values (TP §4.4.2).
   - Record constraints (TP §4.4.3) and write the model to `artifacts/pairwise/<case-key>.model.json`.
   - Set the strength from the risk tier (bindings §4): 2-way standard, 3-way high, exhaustive
     when the space is about 12 combinations or fewer.
   - Generate the rows with `scripts/pairwise.mjs` (`qa-pairwise`). **Never pick rows by hand**
     (TP §4.4.4). If the rows cannot be generated yet, set `"rows": "pending generation"` and keep the
     case `draft`. Validate cases files against `schemas/test-case.schema.json`.
   - Add invalid values as separate negative cases, one invalid value per case (TP §4.4.5).
   - Each row's expected result comes from the business rule, not from observed behaviour (TP §4.5).

   For one parameter, use equivalence classes and boundaries instead. For a stateful flow, model
   the states (TP §4.2).
6. **Write each case** with the contract below, in Given/When/Then at every layer (TP §6.3):
   - **Given** is the persona plus the minimum starting state, one line each.
   - **When** is a single action.
   - **Then** gives observable outcomes for one condition, quoting exact text, counts and status codes.
7. **Self-review** against TP §7.1 (Definition of done for a test), then run
   `node scripts/ready-check.mjs REQ-xxx --report` and fix every structural problem it lists. At this
   stage only the sign-off lines should remain.

## Techniques by kind of rule
| Rule in the REQ | Technique | Minimum |
|---|---|---|
| Bounded field (length, count, date) | Boundary | min−1, min, max, max+1 (empty when optional) |
| Categories | Single (equivalence classes) | one valid case per class, one case per invalid class |
| Combined conditions with different outcomes | Decision table, or pairwise when there are 3+ independent parameters | one case per rule |
| Lifecycle | State transition | each allowed transition and each forbidden one |
| Role rule (REQ-002) | Pairwise 3-way (High risk) over persona × action × resource state, at L3 | allowed and forbidden: API 403 at L3, controls hidden at L1/L4 |
| Likely mistakes | Error guessing | 1–3 targeted cases |

## Case contract (bindings §6)
```json
{ "req": "REQ-021", "generated": "2026-12-02", "cases": [
  { "key": "REQ-021-TC-003",
    "title": "Rejects a run in 'selected cases' mode with no cases selected",
    "persona": "PER-002", "layer": "L3", "risk": "Standard",
    "refs": ["REQ-021", "REQ-021.AC3"], "technique": ["Boundary"],
    "why_layer": "The rule is enforced by add_run across validation and service; no UI is needed to observe it.",
    "scenario": {
      "given": ["PER-002 Test Lead with an API key", "project 'Demo' with at least one case"],
      "when": "POST /api/v2/add_run/{project_id} with include_all=false and case_ids=[]",
      "then": ["400 with { \"error\": \"Select at least one test case\" }", "get_runs for 'Demo' returns no new run"] },
    "automation": "planned", "status": "draft", "tcm_id": null },
  { "key": "REQ-021-TC-004",
    "title": "Lead creates a run from two selected cases (journey J3)",
    "persona": "PER-002", "layer": "L4", "risk": "Standard", "journey": "J3",
    "refs": ["REQ-021", "REQ-021.AC1", "REQ-021.AC2"], "technique": ["Single"],
    "why_layer": "J3 is a critical journey; L3 cases already cover the rules, this proves the UI path works end to end.",
    "scenario": {
      "given": ["PER-002 Test Lead signed in", "project 'Demo' with cases C1 and C2"],
      "when": "the Lead creates run 'Sprint 12' with only C1 and C2 selected",
      "then": ["run 'Sprint 12' shows 2 tests, both Untested"] },
    "steps": [
      { "action": "Open project 'Demo' and click 'Add Test Run'", "expected": "The Add Test Run form is shown" },
      { "action": "Enter name 'Sprint 12', choose 'Select specific cases', tick C1 and C2, click 'Add Run'",
        "expected": "Run 'Sprint 12' opens and lists 2 tests, both with status Untested" } ],
    "automation": "planned", "status": "draft", "tcm_id": null } ] }
```
- `key` is `REQ-xxx-TC-nnn`, numbered from 001 and never reused (see bindings, Deviations).
  Behaviour that no longer applies gets `"status": "retired"`, and needs human approval (bindings §7).
- `scenario` is required at every layer. `steps` are required for L4 and for any case the browser
  agent runs. Steps use exact labels and data from the REQ, one user action per step.
- Pairwise cases add `"pairwise": { "model": "artifacts/pairwise/<key>.model.json", "strength": 2,
  "rows": "artifacts/pairwise/<key>.pairs.json" }`.
- Add `do`/`check` ops only when the target is known: a `data-testid` named in a REQ, or present in the
  built app (NFR-3). Otherwise `qa-playwright-gen` adds them later.
- `risk` is `"Standard"` or `"High: <reason>"` from bindings §4. A High tier means 3-way pairwise
  where pairwise applies.

## Output
1. `artifacts/cases/REQ-xxx.cases.json`, as above.
2. `artifacts/cases/REQ-xxx.coverage.md`, containing:
   - an AC → case table;
   - the layer split (L1/L2/L3/L4), checked to be pyramid-shaped (TP §2.2);
   - the techniques used and the pairwise models;
   - each L4 case with its journey;
   - weakly covered ACs, and items needing human approval (new persona, new L4 journey, retired cases).

## When the requirement changes
Read the REQ diff. Update affected cases in place under the same key, add new keys for new ACs, and
retire cases for removed behaviour (human approval). Log each change in the ticket. Changed cases
need a new human sign-off, because the cases hash changes.
