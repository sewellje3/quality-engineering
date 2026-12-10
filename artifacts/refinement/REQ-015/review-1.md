# Adversarial review — REQ-015 Copy and move cases — round 1
Verdict: **NOT READY** — 2 Blocker · 6 Major · 3 Minor · risk 3×2 = 6 (Standard; AC5/AC6 role rows High → 3-way)

## Findings
### F1 [Blocker] [Parity] AC5: "Copy and Move are not rendered for Viewer"
**Problem:** No AC defines the UI. We don't know where Copy and Move appear (case page, case list), how cases are selected, how the target section is picked, the testids, whether there is a confirmation, or what the user sees afterwards. AC5 refers to controls that no AC defines.
**Failure mode:** Two builds would differ. The tester has no oracle for the UI, AC5's "not rendered" check has no element to look for, and *Read-only* "controls ... not rendered" is untestable.
**Fix (if Q1 = B):** `- AC7 UI. In the repository case list each case-row has a checkbox (data-testid="case-select"); with 1 or more selected, "Copy to…" (data-testid="cases-copy") and "Move to…" (data-testid="cases-move") open a dialog listing the project's sections in tree order (data-testid="target-section-option"; for Move, the selected section is not offered) with Confirm and Cancel ("cases-target-confirm", "cases-target-cancel"). Cancel sends no request. On success the dialog closes, the selection clears, the list reloads and a status line "<n> cases copied|moved to <section name>." (role="status", data-testid="cases-op-status") shows. A 400 shows its message in role="alert" data-testid="cases-op-alert" and keeps the dialog open.`

### F2 [Blocker] [Outputs] AC1/AC2: no response contract
**Problem:** Neither AC gives a status or body. AC1 doesn't say how the caller learns the new IDs.
**Failure mode:** L3 tests can't assert success, and API clients can't link copies to their sources.
**Fix (if Q2 = A):** `- AC8 Both routes return **200** { cases: [ <case per REQ-012.AC10> ] }, one per case_ids entry in request order (copy: the new cases; move: the moved cases with the new section_id).`

### F3 [Major] [Inputs] AC1: "body `case_ids`"
**Problem:** The text gives no rule for `case_ids` when it is missing, null, not a list, an empty list, holds non-integer entries (string "5", 1.5) or duplicates, is over a maximum count, or comes with extra body fields.
**Failure mode:** An empty list returns 200 and does nothing. A duplicate yields two copies on copy and an idempotent no-op on move, so the two routes disagree. A 10,000-ID body ties up the DB.
**Fix:** `- AC9 Body: only case_ids; another field → 400 "Field <name> is not accepted." (REQ-012.AC10 wording). case_ids missing, not a list or empty → 400 "Field :case_ids must be a non-empty list of case IDs."; more than 250 entries → 400 "At most 250 cases can be copied or moved at once."; an entry that is not an integer, or a repeated ID → 400 "Field :case_ids is not a valid ID.".` (max and duplicates: Q3)

### F4 [Major] [Data] AC1: "with the source's field values ... and new history"
**Problem:** The text doesn't say which fields are copied: title (unchanged? the epic assumption says so but it is not in the AC), template_id, priority, type, refs, estimate, preconds, automation, custom_steps / custom_expected / custom_steps_separated (Steps with 0 steps included). It doesn't say what `created_on` / `updated_on` are. "New history" can mean an empty history or one create entry.
**Failure mode:** One build copies the source's timestamps and another uses now. The copy can have no history entry, so the audit trail can't show who created it.
**Fix:** `AC1 … the new case has every REQ-012 Fields value of the source (title unchanged, steps list in order), section_id = target, created_on = updated_on = now, and one history entry exactly as REQ-012.AC7 add_case (user = caller, old null). The source's history is not copied.` (Q4)

### F5 [Major] [Data] AC2: "keeps each case's ID and history"
**Problem:** The text doesn't say whether a move adds a history entry (REQ-012.AC7's field list has no `section_id`) or whether `updated_on` changes. It doesn't cover a move into the section a case is already in, or a copy into the source's own section.
**Failure mode:** A move leaves no trace of who moved the case. A same-section move may write a spurious entry or bump `updated_on`.
**Fix (if Q5 = A):** `AC2 … each moved case gets one history entry { field: "section_id", old, new } shown as "Section: <old name> → <new name>", and updated_on = now; field values are unchanged. A case already in the target section is unchanged (no entry, updated_on kept) but counts as a success. Copying into the source's own section is allowed (titles are not unique).`

### F6 [Major] [Errors] AC3/AC4: check order and messages
**Problem:** REQ-012.AC9 gives an order, but REQ-015 doesn't. The text doesn't say which comes first: an unknown section, an unknown case, a bad body, cross-project, or the completed project. AC4 doesn't name the field in the message (`:section_id` or `:case_ids`). It also doesn't say whether cases from several projects with the target in one of them hit AC3, or whether cases from different source sections are allowed.
**Failure mode:** A completed target project combined with a foreign case returns the read-only error in one build and AC3 in another. Tests get an oracle that can't be pinned down.
**Fix:** `- AC10 Checks run in this order: role (403, also for unknown IDs), section_id (unknown or deleted → "Field :section_id is not a valid ID."), body (AC9), each case_ids entry in order (unknown or deleted → "Field :case_ids is not a valid ID."), same project (AC3: any case not in the target's project), completed project. Cases may come from several sections of the project.`

### F7 [Major] [Data] REQ-010.AC6 and REQ-010.AC2 have no proof here
**Problem:** REQ-010.AC6 says that last activity on copy and move "is proven in REQ-015", but no AC here proves it. Copy also changes `case_count` (REQ-010.AC2).
**Failure mode:** The proof promised by REQ-010.AC6 is never written, so no test fails if it breaks.
**Fix:** `- AC11 A successful copy or move sets the project's last_activity_on to now (REQ-010.AC6), also a move that changes nothing; a refused request does not. Copy raises case_count by n; move leaves it unchanged.`

### F8 [Major] [State] Atomicity, ID order, runs
**Problem:** AC4 covers only invalid entries. The text doesn't cover a case or section deleted mid-request, the order of new IDs (the list is sorted by `id`, REQ-012.AC10), or runs: a copy is not in any run, and a moved case's tests keep their snapshot (*Cascade and history*, REQ-021.AC5).
**Failure mode:** A partial copy after a concurrent delete. Copies listed in a random order.
**Fix:** `- AC12 Each request is one transaction: all cases are copied or moved, or none. New IDs follow case_ids order. Runs, their tests and snapshots are unchanged by copy and move.`

### M1 [Minor] [Roles] AC5
"return 403 for Viewer": add "also for an unknown section or case ID (REQ-002 order of checks)". At present only AC6 says this, and only for a completed project.

### M2 [Minor] [Consistency]
"Depends on" lacks REQ-002 (AC5 and AC6 cite it).

### M3 [Minor] [Consistency]
The open epic assumption (AC3 message, title unchanged, atomic) should be copied into the ticket's Assumptions so Gate H2 confirms it.

## Human questions
- **Q1** (F1) REQ-015.AC5 names "Copy and Move" controls, but no AC says where they are. Where do they live? A: on the case page, for one case at a time · B: on the case list, with checkbox multi-select and a section-picker dialog (fits the bulk `case_ids` API) · C: both. *Recommended: B.*
- **Q2** (F2) What do `copy_cases_to_section` and `move_cases_to_section` return on success? A: 200 with `{ cases: [...] }` in request order (callers learn the copies' IDs) · B: 200 `{}`, so callers re-read with `get_cases`. *Recommended: A.*
- **Q3** (F3) `case_ids` limits: what is the maximum number of IDs per request, and are repeated IDs rejected or deduplicated? A: max 250 (the page size), repeats → 400 · B: no max, repeats deduplicated. *Recommended: A.*
- **Q4** (F4) "copy creates a new case with … new history": does a copy start with one create entry (by the copier, like `add_case`) or with an empty history? A: one create entry · B: empty. *Recommended: A* (audit trail).
- **Q5** (F5) Does moving a case add a history entry and change `updated_on`? A: yes, one `section_id` entry ("Section: X → Y") and updated_on = now · B: no entry, updated_on kept. *Recommended: A* (who moved what is auditable).

## Test-design notes
| Parameter | Classes | Boundaries |
|---|---|---|
| operation | copy · move | – |
| case_ids | 1 · many · many from different sections · empty(inv) · non-list(inv) · non-integer(inv) · duplicate(inv) · unknown/deleted(inv) · other project(inv) · over max(inv) | 0, 1, 250, 251 |
| section_id | other section same project · source's own section · unknown/deleted(inv) · other project(inv) | – |
| template | Text · Steps 0 steps · Steps n steps | 0, 100 steps |
| role | Viewer · Tester · Lead · Admin | – |
| project state | open · completed | – |

- Layers: body validation as a pure function at L1. Copy, move, order of checks, history, last activity and atomicity at L3 (Supertest). Viewer not-rendered checks at L1 component level. No L4: no journey covers this (bindings §2), so an L4 case needs human approval.
- Pairwise: positive model operation × case_ids (1/many/multi-section) × target (other/same section) × template at 2-way. Role × state × operation is exhaustive (16 combinations, High for role). Negative values one at a time, outside the rows.

## Out-of-scope suggestions
- Copying or moving a whole section, and copying across projects (Q4 closed this).

## What is solid
The same-project rule (AC3), whole-request rejection (AC4) and AC6's role-before-state wording match REQ-012.AC9 and the epic Decisions. Keep them.
