---
req: REQ-022
title: Recording results
status: done
round: 3
signoff_by: Jeff Sewell
signoff_at: 2026-12-28T17:46:38.185Z
req_hash: 45526a705af94ec6
cases_hash: 4453b0c08a2d878e
---

## Source
Chat 2026-12-28: "Build REQ-022 (Recording results)". Epic C story; epic record
`artifacts/refinement/EPIC-C/epic.md` (shared rules in the Epic C intro; its Decisions are settled
and not reopened here). Epic reviews: `EPIC-C/epic-review-1.md`, `epic-review-2.md` (per-story notes).

## Assumptions
- [x] **Major** Assumption: field limits are those of case fields (review Q5, not asked): comment at most 10,000; elapsed like "1h 30m" up to 1000h; defects and version at most 250; defects are plain text, not links. (Confirmed 2026-12-28.)
- [x] **Major** Assumption: the new texts are "Comment is required for Failed and Blocked.", the other messages of the fields table and AC11/AC12, "No results yet.", "Could not load the test." and "Could not save the result.". (Confirmed 2026-12-28.)
- [x] **Major** Assumption: once the tester picks an overall status, later step changes do not alter it (part of review F2 not covered by the owner's answer). (Confirmed 2026-12-28.)
- [x] **Major** Assumption: Pass & Next is also disabled when the overall status is set to something other than Passed, not only a step. (Confirmed 2026-12-28.)
- [x] **Major** Assumption: step results carry a status only (no per-step comment in v1), are optional in the API, and are not compared with the overall `status_id`. (Confirmed 2026-12-28.)
- [x] **Major** Assumption: status colours are Passed success, Failed danger, Blocked and Retest warning, Untested plain text. (Confirmed 2026-12-28.)
- [x] **Major** Assumption: `add_results_for_cases` refuses a repeated `case_id` and has no count limit below the 1 MB body. (Confirmed 2026-12-28.)
- [x] **Major** Assumption: REQ-132 sends one result per case (worst status across browser projects), rounds elapsed up to at least 1s, cuts comment and version to the limits, and puts steps in the comment when they can not be sent as step results. (Confirmed 2026-12-28.)
- [x] **Major** Assumption: REQ-022 stays one story with 16 ACs (above the author skill's guide of about 8). (Confirmed 2026-12-28.)

## Open questions
- [x] **Major** Q (from epic.md): Where do Viewers read a test's history? (answered 2026-12-28)

## Decisions
- 2026-12-28 Jeff Sewell: the nine REQ-022 assumptions (field limits, messages, picked status sticks, Pass & Next disabling, status-only steps, colours, bulk refuses repeats, REQ-132 reporter rules, one story) → "Confirm all".
- 2026-12-28 Jeff Sewell: signed-off case REQ-042-TC-021 → update it to include /tests/:test_id and /tests/:test_id/execute; REQ-042 needs a new sign-off.
- 2026-12-28 Jeff Sewell: only some steps set → overall is the worst of the steps set, but defaults to Passed only when every step is set; otherwise the tester picks, and can always override.
- 2026-12-28 Jeff Sewell: Pass & Next → next untested test in run order, wrapping to the start; when none is left the Run page opens with "No untested tests left.".
- 2026-12-28 Jeff Sewell: Pass & Next with typed input → saves it and marks unset steps Passed; disabled if any step is marked other than Passed.
- 2026-12-28 Jeff Sewell: Viewers read history on a read-only Test page /tests/:test_id, linked from the Run page (also answers the epic.md open question).
- 2026-12-28: REQ-042-TC-021 updated in place with the /tests/:test_id and /tests/:test_id/execute rows (owner approval above). Nothing else in the signed REQ-042 cases changed; REQ-042 needs a new sign-off.

## Findings log
| Round | Finding | Author response |
|---|---|---|
| 1 | F1 | fixed: AC11 (bodies, result shape, `custom_step_results`, check order, history order, `get_test`, `get_statuses` as `{ "statuses": [...] }`, excepted in REQ-030.AC3). |
| 1 | F2 | fixed (owner decision; the sticky pick is an assumption): AC2; API `status_id` in AC11. |
| 1 | F3 | fixed (owner decisions; disabling on a non-Passed overall pick is an assumption): AC5. |
| 1 | F4 | assumption: fields table in the REQ preamble and AC4 text (Q5 not asked; recommended option adopted). |
| 1 | F5 | fixed: AC12. |
| 1 | F6 | fixed (owner decision on the Test page): AC13, AC14. |
| 1 | F7 | fixed: AC15. |
| 1 | F8 | fixed: REQ-132.AC3 (elapsed at least 1s, step results only when they match, cut to limits) and AC4 (one result per case, since a repeated `case_id` would also reject the batch). |
| 1 | F9 | fixed: AC3. |
| 1 | F10 | fixed: AC16. |
| 1 | F11 | fixed: Out of scope names REQ-008. |
| 1 | F12 | fixed: REQ-030.AC5 says `get_statuses` is `view`. |
| 1 | self-check | 3 fixes (AC11 comment check order; AC14 double click across Pass & Next; REQ-132.AC4 duplicate case IDs). |
| 2 | G1 | fixed: AC17 adds the two routes with their titles, breadcrumbs and active item. REQ-042-TC-021 update is approved (Decisions) and is the case owner's to make; REQ-042 then needs a new sign-off. |
| 2 | G2 | fixed: AC11 says absent or null = none on any template, `[]` only for a Steps test with 0 steps, and the panel sends the full list. |
| 2 | G3 | fixed: AC13 load failure covers the test, run, project and results, with no `result-add`. |
| 2 | G4 | fixed: AC16 role classes (REQ-043.AC4). |
| 2 | G5 | fixed: REQ-132.AC4 keeps each batch under the 1 MB body limit. |
| 2 | self-check | 0 fixes (AC11, AC13, AC16, AC17). REQ-022 now has 17 ACs. |

## Sign-off
(written by `node scripts/ready-check.mjs REQ-022 --signoff "<name>"`)
