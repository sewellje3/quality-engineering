# Coverage review — REQ-021 Test runs — test cases, round 1
Verdict: **NOT READY** — 0 Blocker · 6 Major · 5 Minor

Every AC has a case and no expected result contradicts the requirement. The Majors are input classes or fixtures that let a
likely defect pass. New keys start at 043. All fixes stay inside the REQ and add no L4 case.

## Findings
### F1 [Major] [Volume] AC9, AC2 — no case creates a large run
**Quote:** "There is no limit on the number of `case_ids` below the 1 MB body limit".
**Problem:** The largest `add_run` in any case has 4 cases. TC-039 (251) and TC-041 (5,000) only read; TC-041 seeds its run
with the seed builder, so it never calls `add_run`.
**Failure mode:** The app's SQLite (better-sqlite3 13.2.0) allows 32,766 bound variables per statement; I checked 32,767 and
it fails with "too many SQL variables". One multi-row insert of 5,000 tests with about 15 columns needs about 75,000, so
`add_run` returns 500 on a project of the size the REQ names, and every case still passes.
**Fix:** add

```json
{ "key": "REQ-021-TC-043",
  "title": "add_run stores a run of 5,000 cases, for all cases and for 5,000 case_ids",
  "section": "Execution/Test runs", "persona": "PER-002", "layer": "L3", "risk": "Standard",
  "refs": ["REQ-021", "REQ-021.AC2", "REQ-021.AC9"], "technique": ["Boundary"],
  "why_layer": "Statement limits of the real database show only when add_run writes at volume.",
  "scenario": {
    "given": ["PER-002 Lead signed in; open project \"Demo\" with 5,000 cases (seed builder); a fresh database per row",
      "rows: { \"name\": \"R\" } · { \"name\": \"R\", \"include_all\": false, \"case_ids\": [all 5,000 IDs] }"],
    "when": "add_run is sent with the row's body",
    "then": ["200 with the run", "the get_tests pages hold 5,000 tests, one per case, all with status_id 3"] },
  "automation": "planned", "status": "draft", "tcm_id": null }
```

### F2 [Major] [Fixture] TC-034 — the run has one case, so a changed order can not be seen
**Quote:** Given "Steps case C1 in section S1, and section S2"; row "move_section S1 after S2".
**Problem:** EPIC-C *Test*: tests are ordered "as their cases were at creation". With one test, no order can change.
REQ-015-TC-035 also has one test, so its move row has the same blind spot.
**Failure mode:** `get_tests` sorts by a join to the live sections. Moving a section or a case reorders existing runs, and
both cases pass.
**Fix:** in TC-034 replace the Given with
`"PER-003 Tester signed in; project \"Demo\" with sections S1, S2 in that order; C1 in S2, Steps case C2 in S1; open run R of all cases; get_run and get_tests of R recorded (order C2, C1); a fresh database per row"`,
and the When with
`"the row's request is sent: update_case C2 with a new title and steps · update_case C2 with template_id 1 (switch to Text) · delete_case C2 · update_section S1 with a new name · move_section S1 after S2 · delete_section S1 · move_cases_to_section S2 with [C2] · add_case to S1"`.
Extend the Then: `"..., in the same order"`. REQ-015-TC-035 (signed off) then needs no change.

### F3 [Major] [Missing negative] AC3, AC10 — "Selected cases" with nothing ticked is never submitted from the page
**Quote:** "both for 'selected cases' with none ticked …. The page shows that text (`run-selection-error`)".
**Problem:** TC-009 row 2 gets the AC3 text from a stub while C1 **is** ticked. TC-007 has no zero-tick row.
**Failure mode:** With no ticks the page omits `case_ids` and `include_all`, the API default (true) applies, and the Lead gets
a run of every case.
**Fix:** drop row 2 from TC-009 (its rows and its Then) and add

```json
{ "key": "REQ-021-TC-044",
  "title": "Add run with \"Selected cases\" and nothing ticked shows the selection error and creates no run",
  "section": "Execution/Test runs", "persona": "PER-002", "layer": "L1", "risk": "Standard",
  "refs": ["REQ-021", "REQ-021.AC3", "REQ-021.AC10", "REQ-021.AC14"], "technique": ["Boundary"],
  "why_layer": "Page behaviour with the API stubbed; a component test sees it and no server is needed.",
  "scenario": {
    "given": ["the Add run form with name \"R\", \"Selected cases\" chosen, its cases listed and none ticked",
      "add_run stubbed to return 400 \"Select at least one test case\" for include_all false with no case_ids, and 200 otherwise"],
    "when": "the Lead clicks \"Add run\"",
    "then": ["run-selection-error reads \"Select at least one test case\" and has class field-error",
      "no add_run request had include_all true or absent",
      "the page stays on the form with name \"R\" and \"Selected cases\" chosen"] },
  "automation": "planned", "status": "draft", "tcm_id": null }
```

### F4 [Major] [Missing negative] AC10, AC13 — Add run page of an unknown project, as a Lead
**Quote:** EPIC-B *Identity and not found*: "A page opened with an unknown ID shows 'Not found'".
**Problem:** TC-012 opens `/projects/999999/runs/new` only as Tester and Viewer. TC-017 covers Runs and Run, not Add run.
**Failure mode:** The form's own request, `get_assignable_users`, has no project ID and succeeds, so a Lead gets a working form
for a project that does not exist, with the breadcrumb stuck on "Loading".
**Fix:** add

```json
{ "key": "REQ-021-TC-045",
  "title": "The Add run page of an unknown project shows Not found to a Lead",
  "section": "Execution/Test runs", "persona": "PER-002", "layer": "L1", "risk": "Standard",
  "refs": ["REQ-021", "REQ-021.AC10", "REQ-021.AC13"], "technique": ["Equivalence"],
  "why_layer": "Page behaviour with the API stubbed; a component test sees it and no server is needed.",
  "scenario": {
    "given": ["get_project/999999 stubbed with 400 \"Field :project_id is not a valid ID.\"; get_assignable_users stubbed with 200"],
    "when": "PER-002 Lead opens /projects/999999/runs/new",
    "then": ["not-found is shown and page-title reads \"Page not found\"",
      "run-form, breadcrumb and nav-runs are not in the DOM"] },
  "automation": "planned", "status": "draft", "tcm_id": null }
```

### F5 [Major] [Input class] AC9 — explicit `assignedto_id: null` and `include_all: true` are never sent to the API
**Quote:** "integer or null; null or absent = no assignee"; "`include_all` (boolean, default true)".
**Problem:** TC-022 and TC-024 only omit them ("none = absent", "all = no include_all"). TC-007 lets the page send either form
to a stub.
**Failure mode:** The assignee check refuses null as "not one of them", so a page that sends null for "Unassigned" can not
create an unassigned run. Of the planned cases only J3 (L4) could catch it, and only if the page sends null (TP §2.1).
**Fix:** in TC-022 add the Given `"rows, body: { \"name\": \"  Sprint 12  \" } · { \"name\": \"  Sprint 12  \", \"include_all\": true, \"assignedto_id\": null }; a fresh database per row"`,
change the When to `"POST /api/v2/add_run/{Demo} is sent with the row's body"`, and start the Then with `"both rows: 200 with exactly …"`.
Retitle: "add_run with only a name, or with the defaults sent explicitly, makes an Untested test for every case, in section-tree order".

### F6 [Major] [Permissions] AC4, AC6 — a 403 on a confirmed close has no case
**Quote:** REQ-002 *UI response to a 403 on a save*: "when a save **or action** that the UI sent returns 403, the UI shows
'You do not have permission to do this.'".
**Problem:** TC-019 has only the two 400 rows. TC-009 covers the 403 for Add run only.
**Failure mode:** A Lead changed to Tester confirms the close, nothing visible happens, and they believe the run is closed.
**Fix:** in TC-019 add the row `403 "You are not allowed to perform this action."`, scope the two existing Then lines to the 400
rows, and add the Then `"403 row: forbidden-alert (role=\"alert\") reads \"You do not have permission to do this.\", the page stays on /runs/12 and run-closed-badge is not in the DOM"`.
Add the ref REQ-021.AC6 and set the risk to "High: permissions (bindings §4)".

### Minor
- **F7 order, AC9.** (a) TC-003 row 1 `{ bar, foo }` is also alphabetical, so it does not prove body order: use
  `{ foo: 1, bar: 1, name: "" }` → "Field foo is not accepted.". (b) "No case in the project" before `assignedto_id` is untested:
  add to TC-032 `Empty (open, no case) with { "name": "R", "assignedto_id": 999999 }` → "Select at least one test case".
- **F8 AC14.** No case checks that `run-add` is `btn-primary`; the coverage table's cases for AC14 do not include it. Add to
  TC-013 `expect_add_and_close` and `expect_add_only`: "run-add has class btn-primary".
- **F9 TC-039.** "The 251 tests are all different" passes with a wrong order across pages. Given: "251 cases over sections S1, S2,
  created alternately". Then: "the two pages together are all S1 tests by case ID, then all S2 tests by case ID".
- **F10 partial load.** TC-010 fails only a first request. Add the row "get_cases page 1 returns 250 cases and page 2 returns 500,
  \"Selected cases\" chosen", with the row 2 result, so a partial checklist can not be saved.
- **F11 TC-042.** The last step expects status Untested but has no check for it. Add checks on `test-status`, or drop the claim
  from the step. The two tick steps have no `do`, so the spec generator must add them (already in the coverage notes).

## Question for a human
- AC4 defines the page after a 400 on close, and REQ-002 after a 403. Nothing says what a 5xx or network failure on close shows.
  Recommended: close the dialog and show "Could not close the run." in an alert, matching AC10's "Could not add the run.". If
  accepted, the author adds it to AC4 and TC-019 gains two rows.

## Checked and accepted
- Pairwise: TC-024 (3-way, 38 generated rows) and TC-013 (12 of 12 valid rows) match their models, and each row's expected result
  follows AC6 and AC7.
- Layers: L3 (24) exceeds L1 (20), but 4 L3 cases are carried and I found none that can move down without losing its oracle. The one
  L4 case is J3.
- The four carried REQ-010 cases and the updated REQ-041 and REQ-042 cases agree with AC8 and AC13.
- `ready-check --report` lists only the ticket status and the missing sign-off.
