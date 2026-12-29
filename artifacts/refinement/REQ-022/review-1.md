# Adversarial review — REQ-022 Recording results — round 1
Verdict: **NOT READY** — 3 Blocker · 6 Major · 3 Minor · risk 3×3 = 9 (high: core write path, many inputs, state races)

## Findings
### F1 [Blocker] [Parity] AC1, AC2, AC3 — no API contract
**Quote:** "records a result with status ..., comment, elapsed, defects (comma list), version"; "each step can get its own status".
**Problem:** No body field names, response shapes, history order or check order for any of the five routes. Step results have no API form at all.
**Failure mode:** UI, REQ-132 reporter and tests each guess; no L3 oracle (TP §4.5).
**Fix:** new AC:
- `add_result_for_case` body: `status_id` (required), optional `comment`, `elapsed`, `defects`, `version`, `custom_step_results`. Returns **200** with the result `{ id, test_id, status_id, comment, elapsed, defects, version, custom_step_results, created_by, created_by_name, created_on }`; absent values are null.
- `custom_step_results`: list of `{ "status_id": 1|2|4|5|null }`, one entry per snapshot step, in step order; null = not set. Wrong length → "Step results must have one entry per step."; sent for a Text test → "custom_step_results is not used by the Text template.". Status only: no per-step comment in v1.
- `get_results_for_case` returns `{ offset, limit, size, _links, results }`, newest first (`id` descending). `get_test` returns one `get_tests` item. `get_statuses` returns the five `{ id, label }` in the REQ-030.AC3 envelope (or is added to its exception).
- Order of checks: role; run ID; case ID; object body; unknown field; `status_id`; comment; elapsed; defects; version; step results; completed project; closed run.

### F2 [Blocker] [Clarity] AC2 — "overall status defaults to the worst step status"
**Problem:** Undefined when only some steps are set (1 of 5 Passed gives Passed), when the tester picks another overall status, when a step changes after that pick, and with 0 steps. "Defaults" may or may not bind the API.
**Failure mode:** a test reads Passed with four steps never run.
**Fix (Q1 A):** "The default is the worst status among the set steps, except that Passed is the default only when every step is set; otherwise no status is chosen and the tester must pick one. The tester can pick any overall status; after that, step changes no longer alter it. With 0 steps there is no default. In the API `status_id` is always required and is not compared with the steps." One pure function in `packages/core`.

### F3 [Blocker] [State] AC5 — "opens the next untested test in the run"
**Problem:** No order, wrap, end state, or rule for values already typed and for steps. No behaviour when the save is refused.
**Failure mode:** "next" from test 5 never returns to skipped test 2; a typed comment is dropped; a step marked Failed is stored under Passed.
**Fix (Q2 A, Q3 A):** "Pass & Next (`result-pass-next`) records Passed with the typed comment, elapsed, defects and version, and every unset step Passed; it is disabled while any step is set to another status. It then opens the panel of the first Untested test after this one in run order (EPIC-C *Test*), continuing from the start of the run, using statuses read after the save. If none is left, it opens the Run page with 'No untested tests left.' (`role="status"`, `run-no-untested`). A refused or failed save stays on the panel, keeps the values and opens nothing."

### F4 [Major] [Inputs] AC1, AC4 — no formats, limits or messages
**Quote:** "elapsed, defects (comma list), version"; "a result with status Failed or Blocked and no comment is refused".
**Problem:** The refusal has no text, and neither the AC nor the intro gives one.
**Failure mode:** API and UI messages differ; unbounded text is stored.
**Fix (reuse the REQ-012 rules):**

| Field | Rule | Errors |
|---|---|---|
| status_id | 1, 2, 4, 5 | absent, 3 or other → "Status must be one of 1, 2, 4, 5." |
| comment | plain text, ≤ 10,000, not trimmed; blank after trimming is stored as null | "Comment is required for Failed and Blocked."; "Comment must be at most 10,000 characters."; "Comment must be text." |
| elapsed | REQ-012 estimate format, normalised (`90m` → `1h 30m`), ≤ 1000h | "Elapsed must look like 30s, 5m or 1h 30m"; "Elapsed must be at most 1000h." |
| defects | REQ-012 refs rule (trimmed, repeats dropped, ≤ 250 joined); text, not links | "Defects must be at most 250 characters."; "Defects must be text." |
| version | trimmed, ≤ 250, empty = null | "Version must be at most 250 characters."; "Version must be text." |

### F5 [Major] [Errors] AC6 to AC9 — bulk request undefined
**Problem:** Only atomicity is given (REQ-030.AC4). Missing: envelope, empty list, repeated `case_id`, size limit, response, and which error wins with two bad entries.
**Failure mode:** a repeated case stores two results, and its latest status depends on insert order.
**Fix:** "`add_results_for_cases` takes `{ "results": [ { "case_id", ...F1 fields } ] }` and returns **200** `{ "results": [...] }` in body order. Not a list or empty → 'Field :results must be a list with at least one result.'; an entry that is not an object → 'Each result must be a JSON object.'; a repeated `case_id` → 'Field :case_id must not contain the same ID twice.' Entries are checked in list order; the first failure decides, with the F4 messages. No count limit below the 1 MB body."

### F6 [Major] [Outputs] AC1, AC3, AC5 — the two pages are not specified
**Problem:** The intro gives URLs and titles only. Missing: labels, test IDs, the way in from the Run page (REQ-021's `test-row` has no link), content, empty, load-error and save-error states, and where a save goes. The Viewer history question is open.
**Failure mode:** Viewers cannot reach history; J4 has no selectors (NFR-3); a double click stores two results that can never be removed.
**Fix (Q4 A):** two new ACs:
- Test page: opened from the test's title on the Run page (`test-link`); shows snapshot, latest status, and one `result-row` per result (status label, author, time, comment, elapsed, defects, version, step statuses); "No results yet." (`results-empty`); "Could not load the test." (`test-error`); Add result (`result-add`) for `record_results` on an open run only.
- Panel: `result-form`, `result-status`, `result-comment`, `result-elapsed`, `result-defects`, `result-version`, `step-status` per step, `result-save`, `result-cancel`. Both save buttons are disabled while a request is pending. Add result returns to the Test page. A 400 shows inline (`result-<field>-error`); 403 → `forbidden-alert`; state error → `readonly-alert`; anything else → "Could not save the result." (`result-form-alert`); values are kept.

### F7 [Major] [State] AC7, AC8 — panel URL on a closed run or completed project
**Problem:** Both ACs cover the API only. The panel has its own URL, and REQ-021.AC7 solved the same case for Add run.
**Failure mode:** a bookmarked panel shows a working form that always fails.
**Fix:** "On a closed run or in a completed project, the panel URL shows a Tester, Lead or Admin no form, only `readonly-alert` with that state's message; Viewer still gets the forbidden page. Add result and Pass & Next are not rendered. When a result and `close_run` arrive together, either the result is stored before the close or it gets the *Closed run* error."

### F8 [Major] [Consistency] REQ-132.AC3 cannot satisfy these rules
**Quote:** "per-step results from `test.step`"; "`elapsed` (TCM format such as `1m 5s`)".
**Problem:** `test.step` counts will not match a case's snapshot steps, and a test under 1 s formats to an empty or `0s` elapsed, which the estimate format refuses. The batch is atomic.
**Failure mode:** one fast test, or one step mismatch, rejects the whole nightly report.
**Fix:** amend REQ-132.AC3: "elapsed is rounded up to at least 1s; step results are sent only when the case uses the Steps template and the counts match, otherwise the steps go into the comment."

### F9 [Major] [Data] AC3 — "latest status"
**Problem:** "Latest" has no key; `created_on` is in seconds, so two testers can tie. Nothing says the result and the test's status are written together, or who is recorded.
**Failure mode:** Run page and history disagree after near-simultaneous saves.
**Fix:** "The latest result is the one with the highest `id`. The result, the test's `status_id` and *Last activity* are written in one transaction. Each result stores its author and time. Simultaneous results on one test are both kept. No route edits or deletes a result."

### Minor
- F10 [Clarity] REQ-040.AC6 leaves the status colours to this story. Add: Passed = success, Failed = danger, Blocked and Retest = warning, Untested = plain text, always with the label.
- F11 [Consistency] REQ-008 lists this form but is not built. Add the REQ-021 wording: restore after a 401 is proven in REQ-008, out of scope here.
- F12 [Clarity] REQ-030.AC5 can be read as giving `get_statuses` no action. Reword so it is plainly `view`.

## Questions for a human
- **Q1** Only some steps have a status: what is the overall status? A: worst of those set, but Passed only when all are set; the tester can override. B: worst of those set, even if that is Passed. C: every step must be set before saving. **Rec: A.**
- **Q2** Where does Pass & Next go? A: next untested test in run order, wrapping to the start; when none is left, the Run page with a message. B: no wrap; the Run page after the last test. **Rec: A.**
- **Q3** What does Pass & Next do with typed values and steps? A: saves typed values, marks unset steps Passed, and is disabled if a step has another status. B: records a bare Passed and discards the form. **Rec: A.**
- **Q4** Where do Viewers read history? A: read-only Test page. B: expandable rows on the Run page. **Rec: A.**
- **Q5** Confirm the F4 limits and formats (same as case fields; defects are plain text, not links)? **Rec: confirm.**

## Test-design notes
| AC | Persona | Layer | Risk tier |
|---|---|---|---|
| 1, 4 | PER-003 | L1 validation, L3 storage | Standard |
| 2 | PER-003 | L1 default function, L4 in J4 | Standard |
| 3, 9, 10 | PER-003, PER-004 (reads) | L3 | Standard |
| 5 | PER-003 | L1 "next" function, component test, L4 in J4 | Standard |
| 6, 7, 8 | PER-001 to PER-004 | L3; component test for rendering | High (permissions) |

| Parameter | Classes | Boundaries |
|---|---|---|
| status | Passed · Blocked · Retest · Failed; invalid: 3, absent, unknown | none |
| comment | none · blank · text | 10,000 / 10,001 |
| elapsed | none · one unit · several units; invalid: wrong order, `0s` | 1000h / 1000h 1s |
| defects, version | none · one · several (defects) | 250 / 251 |
| steps | Text · 0 steps · none set · some set · all set | count ±1 |

Constraints: Failed or Blocked requires a comment; step results only with the Steps template.
Pairwise: yes, 2-way for status × comment × elapsed × defects × steps. Role × route × state (4 × 2 × 3 = 24): 3-way, which is the full table.
States: Untested → any of four → any of four, never back to Untested; open → closed ends writes.
Next: later test · wrap · only the current one left · none left · next one taken by another tester.

## Out-of-scope suggestions
- Per-step comments or actual results; defect links.

## What is solid
Role before state, project before run, append-only history, one activity update per bulk request, and results for deleted cases are clear and testable. Keep them.
