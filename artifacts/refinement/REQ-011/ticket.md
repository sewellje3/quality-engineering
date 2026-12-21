---
req: REQ-011
title: Sections
status: in-dev
round: 3
signoff_by: Jeff Sewell
signoff_at: 2026-12-09T21:17:33.279Z
req_hash: 7a9fa8f1f332b5ee
cases_hash: e8828d9aa93131ae
---

## Source
Epic B story 2 of 6; epic record `artifacts/refinement/EPIC-B/epic.md` (shared rules in the Epic B intro, `node scripts/req-slice.mjs EPIC-B`; its Decisions are settled). Depends on REQ-010 (signed off 2026-12-09). Carried cases from REQ-010 (owner decision): `artifacts/refinement/REQ-011/carried-cases.json` (TC-029, case count over real cases; also needs REQ-012). Chat 2026-12-09.

## Assumptions
- [x] **Major** Assumption (confirmed, 1-based per Decision): `display_order` is the position among siblings from 1 without gaps, renumbered after a move or delete (AC6).
- [x] **Major** Assumption (confirmed): in `move_section` an absent `parent_id` keeps the current parent, and null or absent `after_id` means first place (AC3).
- [x] **Major** Assumption (confirmed, plus bottom edge = after the row): drag-and-drop drop zones: top edge of a row = before that row under its parent; body of a row = last child of that row; no drop on itself or its descendants (AC3). Q2 A fixed only "drag onto a section".
- [x] **Minor** Assumption (rejected by owner: 400 per Decision N3): `update_section` ignores fields other than `name` instead of returning 400 (AC6); now 400 "Only name is accepted.".
- [x] **Minor** Assumption: the confirmation text always says "subsections" and "cases", also for 1 or 0 (AC2); section writes do not change last activity (intro of REQ-011, from REQ-010.AC6 listing only case writes).
- [x] **Minor** Assumption: data-testids not given by the review (`section-name`, `project-link`, `data-depth`) are new names; the *Repository page* rule in the Epic B intro is new text from owner decision "repository page route A".

## Open questions
(none)

## Decisions
- Epic B Decisions apply (see EPIC-B/epic.md); REQ-002 decisions Q7, Q9 and Q12 A apply (cited in REQ-011).
- 2026-12-09 Jeff Sewell: review-1 Q1 → A: every section delete asks for confirmation, showing how many subsections and cases are deleted with it.
- 2026-12-09 Jeff Sewell: review-1 Q2 → A: a section can be moved under another parent, in the API (`move_section` with `parent_id`) and in the UI (drag onto a section); Move up/down stay within siblings.
- 2026-12-09 Jeff Sewell: repository page route → A: `/projects/:project_id`, defined once in the Epic B intro; the project's row in `/projects` links to it. Used by REQ-011, REQ-012, REQ-013.
- 2026-12-09 Jeff Sewell: review-2 display_order → 1-based: the first sibling is 1, no gaps, renumbered after a move or delete (TestRail-compatible).
- 2026-12-09 Jeff Sewell: review-2 move rules confirmed: absent `parent_id` keeps the current parent; null or absent `after_id` = first place; drop zones: top edge of a row = before it, bottom edge = after it, row body = last child; no drop onto itself or its descendants.
- 2026-12-09 Jeff Sewell: review-2 N1 → keyboard drag: with a section-row focused, Space picks it up, arrow keys move through the same drop positions, Space drops (same move_section call), Escape cancels with no request.
- 2026-12-09 Jeff Sewell: review-2 N3 → `update_section` with any field other than `name` returns 400 "Only name is accepted.".
- 2026-12-09 Jeff Sewell: H2 sign-off package approved; the two Minor assumptions (confirmation wording for 0/1 and no last-activity change on section writes; new testids section-name, project-link, data-depth) and the merge of carried REQ-010-TC-029 (same key, refs extended, origin in coverage.md) confirmed.

## Findings log
| Round | Finding | Author response |
|---|---|---|
| 1 | F1 [Blocker] move_section undefined | fixed per Q2 A: AC3 now defines `parent_id`/`after_id`, 200 with the section, the 400 messages (self or descendant, `after_id` not a child, `parent_id` other project/unknown, sibling clash), Move up/down rendering on first/last sibling, and drag-and-drop drop rules. Drop zones are an Assumption. |
| 1 | F2 [Major] no bodies, shapes, order, UI | fixed: AC6 (200 section shape, `{}` for delete, `get_sections` envelope and tree order, `update_section` name only) and AC7 (page `/projects/:project_id`, `section-row`, `sections-empty` "No sections yet.", testids). Page route comes from the Epic B intro *Repository page* (owner decision). Review's AC numbers AC6/AC7 kept. |
| 1 | F3 [Major] name messages, parent rules, double submit | fixed: AC1 gives the three name messages, `section-name-error`, `parent_id` and `project_id` errors, form stays open, Save disabled while pending, DB-enforced sibling uniqueness. |
| 1 | F4 [Major] delete confirmation and API | fixed per Q1 A: AC2 "Delete section <name>? This deletes <n> subsections and <m> cases." on every delete, whole subtree, Cancel sends nothing; API deletes at once, one transaction, `{}`, IDs then return the Identity 400, `case_count` drops by <m>. |
| 1 | F5 [Major] order of checks | fixed: AC5 appended "role (403, also for an ID that does not exist), IDs, body, completed project" and "no section controls for any role" in a completed project. AC5 number kept (cited by REQ-002, REQ-010). |
| 1 | M1 [Minor] depth bound | fixed: AC1 "depth is not limited, a tree 50 deep loads within NFR-1 ... computed without a fixed depth limit". |
| 1 | M2 [Minor] AC5 restated Read-only | fixed: AC5 cites *Read-only* and REQ-002, keeps only the writes list, order and Viewer rule. Also corrected the cite REQ-002.AC3 to REQ-002.AC2 (the 403 rule; the old text said AC3). |
| 1 | M3 [Minor] carried TC-029 | not a REQ change; for the test-design step: add `REQ-011.AC1` to TC-029's refs, keep it `planned` until REQ-012, add a REQ-011 case for the `case_count` drop after a cascade (AC2). I do not edit test cases. |
| 1 | Q1, Q2, repository page route | applied from Decisions (AC2, AC3, AC7; Epic B intro *Repository page*, logged in EPIC-B/epic.md). The intro changed: it touches REQ-011 (cites it), REQ-012 and REQ-013 (their pages), REQ-010 (not edited; the row link `project-link` is proven in REQ-011's cases). |
| 1 | self-check: 3 fixes (AC3 clash wording: moving within the same parent is not a self-clash; AC5 cite REQ-002.AC3 → AC2; AC4 control list aligned with AC1/AC3 testids and drag-and-drop) | |
| 2 | N1 [Major] keyboard path to another parent | fixed: AC3 appended "Drag-and-drop is keyboard operable: with a `section-row` focused, Space picks it up, arrow keys move through the same drop positions, Space drops (the same `move_section` call) and Escape cancels with no request." Bottom-edge drop zone (after the row) added to AC3. |
| 2 | N2 [Minor] after_id = section | fixed: AC3 `after_id` message also applies when `after_id` is the section itself. |
| 2 | N3 [Minor] update_section extra fields | fixed per owner decision: AC6 any field other than `name` → 400 "Only name is accepted."; AC5 body-check list now names AC6; display_order 1-based (AC6). |
| 2 | N4 [Minor] intro restated Names | fixed: intro cites *Names* only. |
| 2 | self-check: 1 fix (AC5 order of checks named only AC1 and AC3 body errors; now AC1, AC3 and AC6) | |
| 3 | N5 [Minor] order of the extra-field check | fixed: AC6 says the "Only name is accepted." check runs before the name checks (`{ "name": "", "parent_id": 1 }` returns it); AC5 body step adds "for `update_section` the AC6 extra-field check comes first". self-check: 0 further fixes. |

## Sign-off
(written by `node scripts/ready-check.mjs REQ-011 --signoff "<name>"`)
