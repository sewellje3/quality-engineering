---
req: REQ-015
title: Copy and move cases
status: in-dev
round: 2
signoff_by: Jeff Sewell
signoff_at: 2026-12-10T13:35:09.623Z
req_hash: e1d68fb016821048
cases_hash: ed9c8f94784794c9
---

## Source
Epic B story 5 of 6; epic record `artifacts/refinement/EPIC-B/epic.md` (shared rules in the Epic B intro, `node scripts/req-slice.mjs EPIC-B`; its Decisions are settled: E6 split this story from REQ-012.AC6, Q4 same project only). Depends on REQ-002, REQ-010, REQ-011, REQ-012 (signed off; REQ-012 re-signed 2026-12-10 with REQ-014). Chat 2026-12-10.

## Assumptions
- [ ] **Minor** Assumption (moved from the open Epic B assumption): the AC3 message is "Cases can only be copied or moved within one project."; copy keeps the source's field values and title unchanged (AC1); any invalid entry rejects the whole request (AC4, AC9, AC12).
- [x] **Major** Assumption (confirmed 2026-12-10): a move into a section the case is already in changes nothing for that case (no history entry, `updated_on` kept) and counts as a success (AC2, AC8); `last_activity_on` is set for it all the same (AC11, owner decision review-2 Q1).
- [x] **Major** Assumption (rejected, superseded by owner decision review-2 Q1): a move in which every case is already in the target leaves `last_activity_on` unchanged.
- [x] **Major** Assumption (confirmed 2026-12-10): copying into the source's own section is allowed (case titles are not unique, *Names*) (AC1).
- [x] **Major** Assumption (confirmed 2026-12-10): the move history entry stores the section IDs in `old` and `new` (the API keeps IDs) and the case page shows the section names at the time of viewing, "(deleted section)" if the old section was deleted later (AC2). It is the only history entry with the field `section_id`, which REQ-012.AC7's field list does not have; REQ-012.AC7 and AC10 get a one-line cross-reference (owner decision review-2 Q2).
- [ ] **Minor** Assumption: a repeated ID gets its own message "Field :case_ids must not contain the same ID twice." and a non-integer entry the "not a valid ID" message (AC9); the owner decided only that a repeat is a 400 (Q3).
- [ ] **Minor** Assumption: a body that is not a JSON object gets the "must be a non-empty list" 400 of AC9; the first failing `case_ids` entry in list order decides the message (AC10).
- [ ] **Minor** Assumption: the UI has no client-side limit of 250 and no select-all; ticking more than 250 cases and confirming shows the API's 400 in `cases-op-alert`. Ticks clear when another section is selected; the dialog's Confirm is disabled until an option is picked; with no other section Move shows "No other section to move to." (AC7).
- [ ] **Minor** Assumption: the success status line "<n> case(s) copied to|moved to <section name>." uses "1 case" and "n cases", and stays until the next copy or move or a section change (AC7).
- [ ] **Minor** Assumption: all cases of one request carry the same `now` timestamp (AC12).

## Open questions
None.

## Decisions
- 2026-12-10 Jeff Sewell: Q1 UI → B: bulk on the repository case list (checkbox per case, Copy and Move buttons, section-picker dialog); not on the case page.
- 2026-12-10 Jeff Sewell: Q2 response → A: 200 { "cases": [...] } in request order (copies carry their new IDs).
- 2026-12-10 Jeff Sewell: Q3 case_ids → A: at most 250 per request; a repeated ID rejects the whole request with 400.
- 2026-12-10 Jeff Sewell: Q4/Q5 history → A: a copy starts with one create entry by the copier (as add_case); a move adds one entry "Section: X → Y" and sets updated_on.

- 2026-12-10 Jeff Sewell: review-2 Q1 (N2) no-op move → A: every successful move sets last_activity_on (REQ-010.AC6, REQ-012.AC13); author assumption rejected, REQ-010 not edited.
- 2026-12-10 Jeff Sewell: review-2 Q2 (N1) → yes: add a one-line cross-reference to REQ-015.AC1/AC2 in REQ-012.AC7 (history) and AC10 (updated_on); REQ-012 to be re-signed.
- 2026-12-10 Jeff Sewell: Major assumptions B1 (move into own section: no-op success, last activity set), B2 (copy into own section allowed), B3 (move history stores section IDs, page shows current names or "(deleted section)") confirmed.
- 2026-12-10 Jeff Sewell: Gate H2 approved for REQ-015; REQ-012 re-sign-off approved (AC7/AC10 cross-references to REQ-015).
## Findings log
| Round | Finding | Author response |
|---|---|---|
| 1 | self-check | self-check: 7 fixes (AC1, AC2, AC5, AC6, AC9, AC10, AC12): role before body for AC5, case ID added to the AC6 Viewer 403, tick/controls hidden in completed project, 250 boundary (250 ok, 251 refused), non-object body, check order including repeats, ID order and timestamps. |
| 1 | F1 [Blocker] UI undefined | fixed (Q1 B): new AC7 defines `case-select`, `cases-copy`, `cases-move`, `cases-target-dialog`, `target-section-option`, `target-section-empty`, `cases-target-confirm`, `cases-target-cancel`, `cases-op-status`, `cases-op-alert` (and `readonly-alert` for the *Read-only* error), the status text after success, and the 400 behaviour. AC5 and AC6 name the controls that are not rendered. |
| 1 | F2 [Blocker] no response contract | fixed (Q2 A): AC8 "Both routes return **200** `{ "cases": [ ... ] }` ... in request order". |
| 1 | F3 [Major] `case_ids` rules | fixed (Q3 A): AC9 gives the extra-field, missing/empty/not-a-list, over-250, non-integer and repeated-ID messages. Repeat message is my wording (Assumption). |
| 1 | F4 [Major] copied fields, timestamps, history | fixed (Q4 A): AC1 lists every REQ-012 Fields value, title unchanged, steps in order, `created_on` = `updated_on` = now, one `add_case` history entry by the caller, source's history not copied. |
| 1 | F5 [Major] move history and updated_on | fixed (Q5 A): AC2 adds the `section_id` entry shown "Section: <old> → <new>", `updated_on` = now, and the already-in-target case unchanged; AC1 allows copy into the source's own section. Assumptions record both. |
| 1 | F6 [Major] order of checks and messages | fixed: AC10 gives the six-step order (role, section, body, entries, same project, completed); AC4 names `:section_id` and `:case_ids`; AC3 states the target project's rule for cases from several projects; AC7 intro text says cases may come from several sections. |
| 1 | F7 [Major] REQ-010.AC6 and AC2 proof | fixed: AC11 proves `last_activity_on` for copy and move and the `case_count` change. Deviation from the review's fix: a move that changes nothing does not set last activity (REQ-010.AC6 says "add or update"); recorded as an Assumption (Major). No sibling REQ edited. |
| 1 | F8 [Major] atomicity, ID order, runs | fixed: AC12 one transaction (a delete before commit gives the AC4 400 and nothing changes), copy IDs increase in `case_ids` order, runs, tests and snapshots unchanged. |
| 1 | M1 [Minor] 403 also for unknown IDs | fixed: AC5 "whatever the body is and also for a section or case ID that does not exist"; AC6 adds the case ID. |
| 1 | M2 [Minor] Depends on lacks REQ-002 | fixed: Depends on now lists REQ-002, REQ-010, REQ-011, REQ-012. |
| 1 | M3 [Minor] epic assumption into ticket | fixed: moved to Assumptions above; AC1 (title unchanged), AC3 (message), AC4/AC9/AC12 (whole request rejected) state it explicitly, so it is ticked in `epic.md`. |
| 2 | N1 [Major] AC2 vs REQ-012.AC7 and AC10 | fixed (owner decision review-2 Q2): REQ-012.AC7 now ends "Copy and move add entries as REQ-015.AC1 and AC2 define." and REQ-012.AC10 reads "changes only when `update_case` changes a field or a move changes the case's section (REQ-015.AC2)". **REQ-012 is edited and needs re-sign-off** (cases file unaffected per the review). |
| 2 | N2 [Major] AC11 no-op move | fixed (owner decision review-2 Q1 A): AC11 "A successful copy or move sets the project's `last_activity_on` to now (REQ-010.AC6), also a move in which every case is already in the target section (as REQ-012.AC13 ...)". My Major assumption is marked rejected (superseded). REQ-010 not edited. |
| 2 | N3 [Minor] duplicate-looking options | fixed: AC7 options show the name and `data-depth`, indented by depth as REQ-011.AC7. |
| 2 | N4 [Minor] 403 in the dialog | fixed: AC7 "A 400 or 403 keeps the dialog open and the ticks; ... a 403 shows the REQ-002 403 alert (`forbidden-alert`)". |
| 2 | N5 [Minor] completion in flight | fixed: AC12 "Completing the project (REQ-010.AC5) and copy or move are serialised; a request that commits after completion gets the *Read-only* error." |

## Sign-off

## Browser smoke check
2026-12-24, built-in browser, app branch `dev/REQ-015-copy-move-cases` (28b939c), local dev server, throwaway project "Smoke REQ-015 1798146430180". Not a full L4 run.

Passed (Admin unless noted):
- Copy/Move buttons disabled with nothing ticked; dialog titles "Copy 2 cases to…", "Move 1 case to…"; child section indented; Move does not offer the current section; Confirm disabled before a pick.
- Cancel keeps the ticks and sends no request.
- Copy of 2 cases to a child section: status line, ticks cleared, new cases C18, C19 in the target; C18 history has one create entry.
- Move of 1 case: status line, case leaves the list; history shows "Section: Source → Target".
- Target section deleted while the dialog is open: `cases-op-alert` "Field :section_id is not a valid ID.", dialog and ticks kept.
- Completed project (Admin) and Viewer: no checkboxes, no Copy/Move.

Observed, not required by AC7: Escape does not close the dialog; focus stays on the opening button; the dialog opens inline below the buttons and pushes the case list down.

Not checked: Lead and Tester, more than 250 cases, `readonly-alert` and `forbidden-alert` in the dialog, `target-section-empty`, keyboard-only use, narrow screens, WebKit.
