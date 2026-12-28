---
req: REQ-021
title: Test runs
status: done
round: 1
signoff_by: Jeff Sewell
signoff_at: 2026-12-28T16:28:58.680Z
req_hash: c7d95eb2fbbbfa85
cases_hash: df53649a0eeecdc7
---

## Source
Chat 2026-12-28: "build REQ-21". Epic C story; epic record `artifacts/refinement/EPIC-C/epic.md` (shared
rules in the Epic C intro, `node scripts/req-slice.mjs EPIC-C`; its Decisions are settled and not
reopened here). Epic reviews: `EPIC-C/epic-review-1.md`, `epic-review-2.md`. Cases carried from
REQ-010 (TC-026, 027, 028, 032): `carried-cases.json` in this folder. REQ-015-TC-035 also waits for
this story.

## Assumptions
- [x] **Major** Assumption: run names are 1–250 characters, not unique. (Confirmed 2026-12-28.)
- [x] **Major** Assumption: `add_run` includes all cases unless told otherwise, refuses unknown fields and sets no case limit. (Confirmed 2026-12-28.)
- [x] **Major** Assumption: "all cases" in an empty project is refused; cases added later do not join a run. (Confirmed 2026-12-28.)
- [x] **Major** Assumption: closing asks for confirmation. (Confirmed 2026-12-28.)
- [x] **Major** Assumption: open runs list first, newest first; assignees sort by name; tests follow section order. (Confirmed 2026-12-28.)
- [x] **Major** Assumption: the "Closed" badge uses the warning colour; "Add run" buttons are primary. (Confirmed 2026-12-28.)
- [x] **Major** Assumption: page addresses and titles are those of the Epic C intro. (Confirmed 2026-12-28.)
- [x] **Major** Assumption: REQ-021 stays one story with 14 ACs. (Confirmed 2026-12-28.)
- [x] **Major** Assumption: speed with 5,000 cases is checked as server time only. (Confirmed 2026-12-28.)

## Open questions
- [x] **Major** Follow-up (epic review 2, D1, cases edited and diff checked 2026-12-28): update the signed-off cases REQ-041-TC-004, 005, 006, 014 and REQ-042-TC-021 to add Runs and remove Milestones (approved 2026-12-28; owner of `artifacts/cases/` to edit). REQ-002, REQ-041 and REQ-042 then need a new sign-off.

## Decisions
- 2026-12-28 Jeff Sewell: closing a run fails with a server or network error → close the dialog and show "Could not close the run." as an alert (REQ-021.AC4).
- 2026-12-28 Jeff Sewell: REQ-021 rules filled in by the author → "Confirm all".
- 2026-12-28 Jeff Sewell: speed with 5,000 cases → server time only; browser drawing time is an accepted, unmeasured risk.
- 2026-12-28 Jeff Sewell: signed-off cases REQ-041-TC-004, 005, 006, 014 and REQ-042-TC-021 → update to add Runs and remove Milestones.

## Findings log
| Round | Finding | Author response |
|---|---|---|
| 1 | Owner decision 2026-12-28: a failed close had no behaviour | fixed: AC4 "closes the dialog and shows \"Could not close the run.\"" (`run-close-alert`); the page keeps showing the run as open. |

## Sign-off
(written by `node scripts/ready-check.mjs REQ-021 --signoff "<name>"`)
