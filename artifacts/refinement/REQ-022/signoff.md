# REQ-022 sign-off packet

## Cases (49)

| Key | Title | Persona | Layer | Technique |
|---|---|---|---|---|
| REQ-022-TC-001 | Result status must be 1, 2, 4 or 5 | PER-003 | L1 | Equivalence |
| REQ-022-TC-002 | Comment is kept untrimmed up to 10,000 characters, and blank means none | PER-003 | L1 | Boundary, Equivalence |
| REQ-022-TC-003 | A Failed or Blocked result needs a comment that is not blank | PER-003 | L1 | Decision table |
| REQ-022-TC-004 | Elapsed follows the estimate format, is normalised and is at most 1000h | PER-003 | L1 | Boundary, Equivalence |
| REQ-022-TC-005 | Defects are cleaned as a comma list of at most 250 characters | PER-003 | L1 | Boundary, Equivalence |
| REQ-022-TC-006 | Version is trimmed and at most 250 characters | PER-003 | L1 | Boundary, Equivalence |
| REQ-022-TC-007 | Step results need one valid entry per snapshot step, and none on a Text test | PER-003 | L1 | Equivalence, Boundary |
| REQ-022-TC-008 | With two faults in a result body the first check in the AC11 order decides | PER-003 | L1 | Decision table |
| REQ-022-TC-009 | The bulk body needs only a non-empty results list | PER-003 | L1 | Equivalence, Decision table |
| REQ-022-TC-010 | The default overall status is the worst step status, and Passed only when every step is Passed | PER-003 | L1 | Decision table |
| REQ-022-TC-011 | The only result and test routes are the six of the Epic C table, and none edits or deletes a result | PER-003 | L3 | Equivalence |
| REQ-022-TC-012 | The Test page shows the snapshot of a Steps test and of a Text test | PER-004 | L1 | Equivalence |
| REQ-022-TC-013 | The Test page lists every result, newest first, as plain text | PER-004 | L1 | Boundary, Equivalence |
| REQ-022-TC-014 | A test with no results shows "No results yet." | PER-004 | L1 | Equivalence |
| REQ-022-TC-015 | Both test pages show an alert and no way to record when data fails to load | PER-003 | L1 | Decision table |
| REQ-022-TC-016 | Unknown and malformed test IDs show the right page | PER-003 | L1 | Equivalence, Permission matrix |
| REQ-022-TC-017 | Add result is rendered only for roles that record, on a run that takes results | PER-003 | L1 | Decision table, Permission matrix |
| REQ-022-TC-018 | The panel URL shows the form, the read-only alert or the forbidden page, by role and state | PER-003 | L1 | Decision table, Permission matrix |
| REQ-022-TC-019 | Each status shows its label, with its colour class, wherever it appears | PER-004 | L1 | Equivalence |
| REQ-022-TC-020 | The test pages have their titles, breadcrumbs and active nav item, with "Loading" until names arrive | PER-003 | L1 | Equivalence, State transition |
| REQ-022-TC-021 | The panel opens with an empty form, and with step selects only for a Steps test | PER-003 | L1 | Equivalence |
| REQ-022-TC-022 | Status follows the steps until the tester picks one, then stays | PER-003 | L1 | State transition |
| REQ-022-TC-023 | Add result sends the form and opens the Test page | PER-003 | L1 | Equivalence |
| REQ-022-TC-024 | Cancel stores nothing and opens the Test page | PER-003 | L1 | Single |
| REQ-022-TC-025 | A double click stores one result | PER-003 | L1 | Error guessing |
| REQ-022-TC-026 | A failed save shows its message in the right place and keeps the values | PER-003 | L1 | Decision table |
| REQ-022-TC-027 | Pass & Next is disabled while a step or the picked status is not Passed | PER-003 | L1 | Decision table |
| REQ-022-TC-028 | Pass & Next records Passed with the typed values and every unset step Passed | PER-003 | L1 | Equivalence |
| REQ-022-TC-029 | Pass & Next opens the next Untested test in run order, wrapping to the start | PER-003 | L1 | State transition, Boundary |
| REQ-022-TC-030 | The panel that Pass & Next opens has an empty form | PER-003 | L1 | Error guessing |
| REQ-022-TC-031 | A Pass & Next save that fails stays on the panel | PER-003 | L1 | Equivalence |
| REQ-022-TC-032 | A failure while a result or a bulk is stored leaves nothing behind | PER-003 | L2 | Error guessing |
| REQ-022-TC-033 | Recording follows role first, then project state, then run state, on both routes | PER-003 | L3 | Pairwise, Permission matrix |
| REQ-022-TC-034 | A Viewer gets 403 whatever the IDs or the body are | PER-004 | L3 | Permission matrix, Error guessing |
| REQ-022-TC-035 | Every role reads a test, its results and the statuses | PER-004 | L3 | Permission matrix |
| REQ-022-TC-036 | Every valid combination of result fields is stored and returned in its normalised form | PER-003 | L3 | Pairwise |
| REQ-022-TC-037 | The test takes the status of its highest result ID, and earlier results stay as they were | PER-003 | L3 | State transition |
| REQ-022-TC-038 | get_results_for_case pages through 251 results, newest first | PER-004 | L3 | Boundary |
| REQ-022-TC-039 | get_test returns the test exactly as get_tests does | PER-004 | L3 | Equivalence |
| REQ-022-TC-040 | Unknown run, case and test IDs are refused | PER-003 | L3 | Equivalence |
| REQ-022-TC-041 | IDs and body are checked before the state | PER-003 | L3 | Decision table |
| REQ-022-TC-042 | Results are recorded from the snapshot after the case is changed or deleted | PER-003 | L3 | State transition |
| REQ-022-TC-043 | A bulk request stores one result per entry, in body order | PER-003 | L3 | Equivalence |
| REQ-022-TC-044 | One bad entry refuses the whole bulk request, and the first bad entry decides | PER-003 | L3 | Decision table |
| REQ-022-TC-045 | A bulk request stores 5,000 results | PER-003 | L3 | Boundary |
| REQ-022-TC-046 | A recorded result sets the project's last activity, and a refused one does not | PER-003 | L3 | Decision table |
| REQ-022-TC-047 | Results that race with each other or with a state change end in a consistent state | PER-003 | L3 | Error guessing, State transition |
| REQ-022-TC-048 | Tester records a failed step and sees it in the test's history (journey J4) | PER-003 | L4 | Single |
| REQ-022-TC-049 | Tester works through a run with Pass & Next (journey J4) | PER-003 | L4 | Single |

## AC coverage

| AC | L1 | L2 | L3 | L4 |
|---|---|---|---|---|
| AC1 record, fields | 001, 002, 004, 005, 006, 023 | | 036, 037 | 048 |
| AC2 step statuses, default | 007, 010, 022, 023 | | 036 | 048 |
| AC3 append-only, latest | 013 | 032 | 011, 036, 037, 047 | 048 |
| AC4 comment required | 003, 026 | | 044 | |
| AC5 Pass & Next | 027 to 031 | | | 049 |
| AC6 permissions | 016, 017, 018 | | 033, 034, 035 | |
| AC7 closed run | 026 | | 033, 041 | |
| AC8 completed project | 026 | | 033, 041 | |
| AC9 last activity | | 032 | 044, 046 | |
| AC10 deleted case | | | 042 | |
| AC11 API contract and order | 001 to 008, 023, 028 | | 011, 034 to 042 | |
| AC12 bulk | 009 | 032 | 041, 043, 044, 045, 047 | |
| AC13 Test page | 012 to 017, 019 | | | 048 |
| AC14 panel | 015, 016, 021, 023 to 026, 031 | | | 048, 049 |
| AC15 closed or completed, race | 017, 018 | | 047 | |
| AC16 badges, role classes | 017, 019, 021, 026 | | | 049 |
| AC17 routes, titles | 016, 020; REQ-042-TC-021 | | | |

## Layer split
L1 30 · L2 1 · L3 16 · L4 2: pyramid-shaped.


The developer writes all 47 L1, L2 and L3 cases as failing tests first.

## Assumptions
All nine confirmed 2026-12-28 (see ticket Decisions).

## Also changed
- REQ-132.AC3 and AC4 (Playwright reporter rules) and REQ-030.AC3 and AC5; see `git diff -- requirements/`.
- REQ-042-TC-021 gains the two test pages; REQ-042 needs a new sign-off.

## Requirement

<!-- REQ-022 from requirements/tcm-requirements.md -->
### REQ-022 Recording results
A Tester, Lead or Admin (PER-003, PER-002, PER-001) records the outcome of a test; every role
(PER-004 too) reads the history. Shared rules: EPIC-C intro *Test*, *Run and test IDs*, *Statuses*,
*Closed run*, *Result comment*, *Last activity*, *Routes and pages* and *Page titles and navigation*.
Fields of a result. Absent, null or empty means none and is stored as null, except `status_id`. All
text is plain text (never HTML, Markdown or links).

| Field | Rule | Errors (**400**) |
|---|---|---|
| `status_id` | required: 1, 2, 4 or 5 | absent or any other value → "Status must be one of 1, 2, 4, 5." |
| `comment` | not trimmed; at most 10,000 characters; blank after trimming = none | "Comment must be text.", "Comment must be at most 10,000 characters.", AC4 |
| `elapsed` | the `estimate` format, normalisation and 1000h maximum of REQ-012.AC5 (`90m` → `1h 30m`) | "Elapsed must look like 30s, 5m or 1h 30m", "Elapsed must be at most 1000h." |
| `defects` | comma list, cleaned as `refs` in REQ-012.AC5; at most 250 characters after that | "Defects must be text.", "Defects must be at most 250 characters." |
| `version` | trimmed; at most 250 characters | "Version must be text.", "Version must be at most 250 characters." |

- AC1 A Tester, Lead or Admin records a result for a test with the fields above, on the Test execution
  panel (AC14) or with the API (AC11, AC12). A test can take any number of results; no result sets it
  back to Untested.
- AC2 For Steps-template tests the panel gives each step its own status: none, Passed, Blocked, Retest
  or Failed. Until the tester picks the overall status, it is the worst status among the steps that have
  one (Failed > Blocked > Retest > Passed), except that it is Passed only when every step is Passed;
  otherwise none is chosen. The tester can pick any overall status, and later step changes do not alter
  it. With 0 steps there is no default. One pure function in `packages/core` computes the default.
- AC3 Results are append-only: no route or control edits or deletes one. Each stores its author and
  time. The test's status is that of its result with the highest `id`. The result, the test's status
  and *Last activity* are written in one transaction. Simultaneous results for one test are all kept.
- AC4 A Failed or Blocked result whose comment is none is refused with "Comment is required for Failed
  and Blocked." (EPIC-C *Result comment*).
- AC5 "Pass & Next" (on the panel) records Passed with the typed comment, elapsed, defects and version,
  and every step with no status as Passed. It is disabled while any step, or the overall status, is set
  to something other than Passed. It then opens the panel, with an empty form, of the next Untested test
  after this one in run order (EPIC-C *Test*), wrapping to the start of the run, using statuses read
  after the save. If none is left it opens the Run page with "No untested tests left."
  (`role="status"`, `run-no-untested`); if that read fails, it opens the Run page. A refused or failed
  save (AC14) stays on the panel, keeps the values and opens nothing.
- AC6 Permissions: Add result and Pass & Next are not rendered for Viewer, the Test execution panel
  shows the REQ-002.AC3 forbidden page to Viewer, and `add_result_for_case` and
  `add_results_for_cases` return 403 for Viewer, per REQ-002 `record_results`, whoever the test is
  assigned to (REQ-002 role rule).
- AC7 Read-only binds every role (REQ-002 intro "Read-only states", owner decisions Q7 and Q12 A): on
  a closed run of a project that is not completed, `add_result_for_case` and
  `add_results_for_cases` by a Tester, Lead or Admin get the EPIC-C *Closed run* error, not 403 and not a success, and record nothing; the same
  requests by a Viewer get the AC6 **403** (role before state).
- AC8 In a completed project, `add_result_for_case` and `add_results_for_cases` by a Tester, Lead or
  Admin get the EPIC-B intro *Read-only* error, not the AC7 error, and record nothing (the project's
  state is checked first); by a Viewer they get the AC6 **403**.
- AC9 A recorded result sets the project's `last_activity_on` (EPIC-C *Last activity*), once per bulk
  request; a refused request does not.
- AC10 A test whose case has been deleted takes a result like any other, from its snapshot (EPIC-C
  *Run and test IDs*).
- AC11 API. `add_result_for_case/{run_id}/{case_id}` takes `status_id` and optional `comment`,
  `elapsed`, `defects`, `version`, `custom_step_results`, and returns **200** with the result `{ id,
  test_id, status_id, comment, elapsed, defects, version, custom_step_results, created_by,
  created_by_name, created_on (unix seconds) }`; a field with none is null.
  `custom_step_results` is `[ { "status_id": 1, 2, 4, 5 or null } ]`, one entry per snapshot step in
  step order (null = no status); `status_id` of the result is not compared with it. An absent or null
  `custom_step_results` means none, on any template, and is stored as null; any other value is refused
  on a Text test, and `[]` is valid only for a Steps test with 0 steps. For a Steps test the panel
  always sends the full list, with null for a step with no status. Errors are **400**
  `{ "error": "<message>" }`, the first failing check deciding, and nothing is stored: run ID; case ID
  (EPIC-C *Run and test IDs*); "Request body must be a JSON object."; "Field <name> is not accepted."
  (first such field in body order); then the fields table from `status_id` to `version` (for comment:
  type, length, AC4); `custom_step_results` on a Text test → "custom_step_results is not used by the
  Text template."; not a list of the snapshot's step count → "Step results must have one entry per
  step."; an entry that is not exactly of the shape above → "Step status must be one of 1, 2, 4, 5.".
  The role check (AC6) comes before all of these, the state checks (AC8, then AC7) after them.
  `get_results_for_case/{run_id}/{case_id}` returns `{ offset, limit, size, _links, results }`
  (REQ-030.AC3), newest first (`id` descending). `get_test/{test_id}` returns one test as in
  `get_tests`. `get_statuses` returns `{ "statuses": [ { "id", "label" } ] }` with the five of EPIC-C
  *Statuses*, by `id`.
- AC12 Bulk. `add_results_for_cases/{run_id}` takes `{ "results": [ { "case_id", ...AC11 fields } ] }`
  and returns **200** `{ "results": [ ... ] }` in body order. It is all or nothing (REQ-030.AC4).
  After the run ID, a body that is not an object and an unknown body field (as in AC11): `results`
  absent, not a list or empty → "Field :results must be a list with at least one result.". Entries are
  then checked in list order, the first failure deciding: not an object → "Each result must be a JSON
  object."; unknown field; `case_id` (EPIC-C *Run and test IDs*); a `case_id` already in an earlier
  entry → "Field :case_id must not contain the same ID twice."; the AC11 field checks. There is no
  count limit below the 1 MB body limit (REQ-002).
- AC13 Test page `/tests/:test_id` (`view`, `test-page`), opened from the test's title on the Run page
  (`test-link`). It shows `test-case-id`, `test-title`, `test-section`, the latest status
  (`test-status`), the other snapshot fields as the case page shows them (REQ-012.AC11, same
  data-testids), and every result (all pages), newest first, one `result-row` each with
  `result-row-status`, `result-author`, `result-time` (`YYYY-MM-DD HH:mm`, browser time zone),
  `result-row-comment`, `result-row-elapsed`, `result-row-defects`, `result-row-version` ("-" when none)
  and one `result-row-step` "<n>. <status label or ->" per stored step result. With no results: "No
  results yet." (`results-empty`). If the test, its run, its project or its results fail to load:
  "Could not load the test." (`role="alert"`, `test-error`) and no `result-add`. "Add result" (`result-add`) opens the panel; it is rendered only for
  `record_results` on a run that takes results (AC7, AC8). A closed run shows `run-closed-badge`.
- AC14 Test execution panel `/tests/:test_id/execute` (`record_results`). It shows the snapshot as the
  Test page does and one form (`result-form`): "Status" (`result-status`, empty until AC2 or the tester
  chooses), "Comment" (`result-comment`), "Elapsed" (`result-elapsed`), "Defects" (`result-defects`),
  "Version" (`result-version`), for Steps tests one `step-status` select per step, "Add result"
  (`result-save`), "Pass & Next" (`result-pass-next`) and "Cancel" (`result-cancel`). Add result saves
  and opens the Test page; Cancel opens it and stores nothing. Both save buttons are disabled from a
  click until the save fails or the next page has loaded, so a double click stores one result. A save
  that gets a **400** for a field of the table shows its message inline (`result-<field>-error`, field
  name as in the table, `status` for `status_id`); the *Closed run* and *Read-only* errors show in
  `readonly-alert`; any other 400 shows its message, and any status other than 200, 400, 401 or 403 or a
  network error shows "Could not save the result.", in `result-form-alert`; a **403** shows
  `forbidden-alert`. The values are kept. A load failure shows the AC13 `test-error` and no form.
- AC15 On a closed run or in a completed project, the panel URL shows a Tester, Lead or Admin no form,
  only `readonly-alert` with the AC7 or AC8 message, and no role gets `result-add` or
  `result-pass-next`. A result that arrives together with `close_run` or with completing the project is
  either stored before it or refused with that state's error (EPIC-C *Closed run*). Viewer still gets
  the forbidden page (AC6).
- AC16 A status on the Run page, the Test page and in result rows is a REQ-040.AC6 badge with its label:
  Passed `success`, Failed `danger`, Blocked and Retest `warning`; Untested is plain text. `result-add`
  and `result-save` are `btn-primary`, `result-pass-next` is `btn`, and `result-<field>-error` is
  `field-error` (REQ-043.AC4).
- AC17 `PAGE_ROUTES` holds `/tests/:test_id` and `/tests/:test_id/execute`, and both pages have the
  titles, breadcrumbs and active item of EPIC-C *Page titles and navigation*.
- Depends on: REQ-021 (runs, closing a run), REQ-010 (completed project, for AC8), REQ-012 (field
  rules), REQ-040 (badges) · Out of scope: per-step comments or actual results, defect links, editing
  or deleting a result, restoring the panel form after a new sign-in (REQ-008 ships and proves it).

