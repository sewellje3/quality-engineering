---
req: REQ-023
title: Run reporting
status: done
round: 2
signoff_by: Jeff Sewell
signoff_at: 2026-12-29T18:19:39.636Z
req_hash: 64a89fae43147626
cases_hash: 5f7163029a84b133
---

## Source
Chat 2026-12-29: "Lets work on REQ-023". Epic record: `artifacts/refinement/EPIC-C/epic.md`.

## Assumptions
- [x] **Major** Assumption: Run page figures (AC1) are texts "<label> <count> (<n>%)" in the order Passed, Failed, Blocked, Retest, Untested, above the tests, not badges; the bar is accent on the side-nav blue. The Runs page shows the same two texts in each row, under the column headers "Pass rate" and "Complete" where the rows are a table (AC2).
- [x] **Major** Assumption: CSV columns and formats (AC3, AC4): the ten headers; `tested_by` is the author's name (no email); `tested_on` is UTC ISO 8601; `elapsed` as stored; comments of Passed and Retest results are included in CSV; UTF-8 with BOM, CRLF. Tab and CR are escaped as well as the owner's =, +, -, @.
- [x] **Major** Assumption: JUnit layout (AC5): one suite named after the run, `classname` = section name, `time` in seconds; comments of Passed and Retest results are not in the JUnit file; characters XML 1.0 forbids become U+FFFD.
- [x] **Major** Assumption: export contract (AC6, AC7): filenames `run-<run_id>.csv`/`.xml`; "Field :format must be csv or junit." (case-sensitive; repeated refused; other query parameters ignored); buttons "Export CSV" and "Export JUnit" on the Run page only; "Could not export the run.".
- [x] **Major** Assumption: speed (AC10) is server time under 1 s for one run of 5,000 tests, each with two results with 100-character comments; a Runs page with many large runs and browser drawing time are not measured.
- [x] **Major** Assumption: REQ-023 stays one story with 10 ACs (above the author skill's guide of about 8); no split into figures and export.

## Open questions
- [x] **Major** Q: Where do active runs appear, given there is no "Project overview" page? (A: project Runs page, recommended; B: new Overview page; C: projects dashboard) Carried from EPIC-C.

## Decisions
- 2026-12-29 Jeff Sewell: the six REQ-023 assumptions and the sign-off of REQ-023 and REQ-021 → "Approve both".
- 2026-12-29 Jeff Sewell: active runs → the project Runs page; pass rate and % complete on every run, open or closed. No Overview page.
- 2026-12-29 Jeff Sewell: export → one row per test with its latest result; untested tests included with empty result fields.
- 2026-12-29 Jeff Sewell: JUnit → Blocked, Retest and Untested are all "skipped" (message: the comment for Blocked, else "Retest" / "Untested"); re-import of an export is out of scope.
- 2026-12-29 Jeff Sewell: CSV cells starting like a formula (=, +, -, @) are made safe with a leading apostrophe.
- 2026-12-29 Jeff Sewell: progress bar → one single-colour bar for % complete, with count and percentage per status as text.
- 2026-12-29 Jeff Sewell: rounding → 100% only when exactly all, 0% only when exactly none; otherwise 99% / 1% at the edges (changes EPIC-C *Figures*).
- 2026-12-29 Jeff Sewell: signed-off case REQ-021-TC-022 → may be updated to include the status counts in run responses; REQ-021 needs a new sign-off.

## Follow-ups outside this ticket
- REQ-021-TC-022: done 2026-12-29 (five count fields added). REQ-021 was signed off again on 2026-12-29. The edited case passes only once the build returns the counts, so its automated test changes in the same pull request as the REQ-023 build.

## Findings log
| Round | Finding | Author response |
|---|---|---|
| 1 | F1 | fixed (owner decision: Runs page, every run): AC2 "every `run-row`, open or closed, also shows 'Pass rate <n>%' and '<n>% complete'". The suggested column headers were not taken: REQ-021.AC11 defines rows, not a table. `docs/architecture.md` no longer lists a Project overview page. |
| 1 | F2 | fixed (owner decision: one row per test): AC3 header `case_id,title,section,status,comment,elapsed,defects,version,tested_by,tested_on`, latest result by highest `id`, empty for none; column details are an Assumption. |
| 1 | F3 | fixed (owner decision: all three as skipped): AC5; re-import is Out of scope, with its effect (Blocked) stated. |
| 1 | F4 | fixed: AC4 (CSV encoding, quoting, apostrophe escape per owner decision; tab and CR added, Assumption) and AC5 (XML escaping, U+FFFD). |
| 1 | F5 | fixed: AC6 (route, headers, filenames, errors) and AC7 (buttons, data request, failures); REQ-030.AC1 excepts the `export_run` 200 body. Contract details are an Assumption. |
| 1 | F6 | fixed: AC8 (every role; open, closed, completed project; export changes nothing). |
| 1 | F7 | fixed (owner approved the REQ-021-TC-022 change): five counts added to EPIC-C *Run*; AC9 (freshness), AC10 (speed, Assumption), AC1 and AC2 say where each page's figures come from. |
| 1 | F8 | fixed (owner decision: one bar for % complete, counts as text): AC1. |
| 1 | F9 | fixed (owner decision: never a false 100% or 0%): EPIC-C *Figures*. |
| 1 | F10 | fixed: actor and value sentence under the heading. |
| 1 | F11 | fixed: *Figures* says 0% with no tests is a function guard, L1 only. |
| 1 | F12 | fixed: Out of scope line. |
| 1 | out-of-scope suggestion | rejected for now: `import_junit` is not changed to skip "Untested"/"Retest"; the owner put re-import of an export out of scope. |
| 1 | self-check | 3 fixes (AC1 figures are not REQ-022.AC16 badges; AC7 buttons only once the run has loaded and the alert clears; AC5 tab, LF and CR in attributes). |
| 2 | F13 | fixed: AC2 "Where the rows are a table, the two new columns have the headers 'Pass rate' and 'Complete'." This replaces the round 1 F1 choice of no headers. |
| 2 | F14 | fixed: AC10 "each test with two results whose comments are 100 characters long". |

## Sign-off
