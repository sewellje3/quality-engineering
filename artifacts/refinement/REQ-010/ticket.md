---
req: REQ-010
title: Projects
status: in-dev
round: 2
signoff_by: Jeff Sewell
signoff_at: 2026-12-10T12:39:01.671Z
req_hash: 510d9932713f51aa
cases_hash: 2869864ed4b49e64
---

## Source
Epic B story 1 of 6; epic record `artifacts/refinement/EPIC-B/epic.md` (shared rules in the Epic B intro, `node scripts/req-slice.mjs EPIC-B`; its Decisions Q1–Q7 are settled). Chat 2026-12-09.

## Assumptions
- [x] (closed, M3) the projects page route `/projects` is now REQ-010 intro text (REQ-002.AC3 and *Identity* already link to it).
- [x] **Minor** Assumption: before REQ-021 ships, last activity is the later of project creation and the last case save (REQ-010.AC6; EPIC-B epic.md).
- [x] **Minor** Assumption: the Add project form and confirmation control testids (project-name-input, project-save, project-complete-confirm, project-complete-cancel, project-announcement-error, project-complete-alert) are new names chosen here; no other REQ uses them.
- [x] **Minor** Assumption: a name clash includes completed projects (names are unique across all projects, per *Names*).
- [x] **Minor** Assumption: a non-string, non-null announcement returns 400 "Announcement must be text." (AC8); whitespace-only, absent or null is stored as null with no error.

## Open questions

## Decisions
- Epic B Decisions Q1, Q2, Q3, Q5, Q6, Q7 apply (see EPIC-B/epic.md).
- 2026-12-09 Jeff Sewell: review-1 Q1 → A: completing asks for confirmation: "Complete project <name>? It becomes read-only and can not be reopened." with Confirm and Cancel; Cancel changes nothing.
- 2026-12-09 (orchestrator, settled by EPIC-B intro *Read-only*, not a new decision): review-1 Q2 → `update_project` with `is_completed: true` on an already completed project gets the read-only 400 "This project is completed and is read-only.".
- 2026-12-09 Jeff Sewell: review-1 Q3 → A: last activity is stored on the project; case add, update, copy and move update it, deletes do not; it never decreases.
- 2026-12-09 Jeff Sewell: review-1 Q4 → A: announcement is plain text, 0–1,000 chars after trimming, empty stored as null, always shown as text (never HTML), on the project's row in the projects list.
- 2026-12-09 Jeff Sewell: review-1 Q5 → A: open projects first, then completed (with the Completed badge), each group sorted by name case-insensitively; `get_projects` uses the same order.
- 2026-12-09 Jeff Sewell: review-cases-1 placement → A: cases that need later stories move to the REQ that ships the request (as Q12 A): TC-026–TC-028 (AC5) to REQ-021, TC-030 (AC6 case writes) to REQ-012, TC-029 (case count) to REQ-011/REQ-012; REQ-010.AC2/AC5/AC6 cite where they are proven. Kept until then in `artifacts/refinement/<REQ>/carried-cases.json`.
- 2026-12-09 (orchestrator, settled by owner decision 2026-12-08 in the REQ-001 intro, not a new decision): review-cases-1 C1 → the `/projects` page root is `data-testid="projects-dashboard"`.
- 2026-12-09 Jeff Sewell: H2 sign-off package approved; the four Minor assumptions (last-activity fallback before REQ-021, new form testids, name clash includes completed projects, "Announcement must be text." 400) confirmed.

## Findings log
| Round | Finding | Author response |
|---|---|---|
| 1 | F1 | fixed: new AC7 gives 200 bodies, project shape, get_projects envelope (REQ-030.AC3) and unknown-ID 400; AC2 and AC3 say the UI shows the same values and the row after add/complete. AC numbers kept stable (EPIC-B intro cites AC5). |
| 1 | F2 | fixed: new AC8, plain text 0–1,000 chars after trimming, empty stored as null, 400 "Announcement must be at most 1,000 characters.", shown as text on the row (project-announcement). Owner Q4. |
| 1 | F3 | fixed: AC1 gives the three name messages (blank/missing/non-string, over 80, clash) with project-name-error; no intro change needed. |
| 1 | F4 | fixed: AC3 adds the confirmation text with Confirm/Cancel and the read-only 400 on re-completing. Owner Q1, Q2 (intro *Read-only*). |
| 1 | F5 | fixed: AC6 stores last_activity_on, set on create and case add/update/copy/move, not on delete, never decreases, format YYYY-MM-DD HH:mm in browser time zone. Owner Q3. |
| 1 | F6 | fixed: testids added in AC1-AC3 and AC5; AC2 gives the order (open first, then completed, by name case-insensitive; owner Q5) and the empty state "No projects yet.". |
| 1 | M1 | fixed: AC5 uses its own alert data-testid="project-complete-alert", not readonly-alert. |
| 1 | M2 | fixed: AC1 (Save disabled while pending, DB-enforced uniqueness, clash message for concurrent duplicate) and AC5 (completing and add_run serialised). |
| 1 | M3 | fixed: /projects is in the REQ intro; assumption closed. |
| 1 | M4 | fixed: AC2 case count is all sections of the project, deleted cases excluded. |
| 1 | out-of-scope suggestion (is_completed filter) | rejected as scope; listed under Out of scope. |
| 1 | self-check | self-check: 6 fixes (AC1 completed-name clash made explicit; AC3 check order role, ID, body, completed, open run; AC4 403 before any 400; AC5 stays open after error; AC2/AC7 same order and unknown-ID error; AC6 REQ-021/022 parts kept) |
| 2 | N1 | fixed: intro and AC1 cite *Names* instead of restating length, uniqueness and case rules; AC1 keeps the three message texts. |
| 2 | N2 | fixed: AC1 adds project-announcement-input and project-cancel (Cancel closes the form, nothing stored). |
| 2 | N3 | fixed: AC7 `created_on (unix seconds)`; project-complete and project-announcement are once per project-row, tests scope to the row. |
| 2 | self-check | self-check: 0 fixes in the changed lines (AC1 and AC7 re-read; AC numbers unchanged). Reviewer note on `is_completed: false` on a completed project: AC3 already gives the *Routes* body 400 before the read-only error; left for the test case. |
| 2 (coverage) | C1 | fixed: page root is data-testid="projects-dashboard" (REQ-001 intro), replacing "projects". |
| 2 (coverage) | placement | fixed: AC5 says the open-run refusal is proven in REQ-021, AC6 the case-write part in REQ-012 (copy and move REQ-015), AC2 the case count over real cases in REQ-011 and REQ-012. AC numbers unchanged. |
| 2 (coverage) | self-check | self-check: 0 fixes in the changed lines (intro, AC2, AC5, AC6). |

## Sign-off
(written by `node scripts/ready-check.mjs REQ-010 --signoff "<name>"`)
