---
req: REQ-014
title: Template switch
status: in-test
round: 2
signoff_by: Jeff Sewell
signoff_at: 2026-12-10T13:11:29.594Z
req_hash: 7b506239c5e826a5
cases_hash: 61083976401d53d5
---

## Source
Epic B story 4 of 6; epic record `artifacts/refinement/EPIC-B/epic.md` (shared rules in the Epic B intro, `node scripts/req-slice.mjs EPIC-B`; its Decisions are settled, E6 split this story from REQ-012.AC3). Depends on REQ-012 (signed off 2026-12-10; its AC10 rejects a template change until this REQ ships). Chat 2026-12-10.

## Assumptions
- [x] **Major** Assumption (confirmed 2026-12-10): after Confirm the editor keeps the step rows (still editable) with a notice (`template-switch-notice`), and the merge happens on the server at save (Q2); the user cannot edit the merged text before saving, and choosing Steps again drops the pending switch. Needed because Q2 has the server merge, so the editor has no merged text to show.
- [x] **Major** Assumption (confirmed 2026-12-10): the merged-length 400 (AC4) is checked after the completed-project check (REQ-012.AC9 order: role, IDs, body, completed project), because it needs the stored case; so a completed project returns the *Read-only* error first.
- [x] **Major** Assumption (confirmed 2026-12-10): `custom_steps` or `custom_expected` in a switch body gets the existing REQ-012.AC2 message "<field> is not used by the Steps template.", because REQ-012.AC10 now checks the template fields against the template at write time. A step edit (`custom_steps_separated`) in the switch body is allowed and applied before the merge.
- [x] **Major** Assumption (confirmed 2026-12-10): `template_id` 3 or other invalid values on a Text or Steps case keep the REQ-012.AC10 "Template can not be changed here." (only 1 on a Steps case is exempt).
- [ ] **Minor** Assumption: a Steps case with an empty list switches fine and gives null Steps and Expected Result; step numbers in Expected Result keep the step's own number, so lines can skip numbers (as in F1 fix and Q1).
- [ ] **Minor** Assumption: the merged-length error shows inline in `case-template-error`; the stale-save error in `case-steps-error`; the old steps are visible only through the API history (the UI history shows "<n> steps", REQ-012.AC7).

## Open questions
None beyond Q1–Q4 (answered in Decisions). Follow-ups for the orchestrator, not questions: REQ-012 needs a new sign-off (AC3 pointer, AC10, AC14 and the Out of scope line were edited; AC5 text unchanged); REQ-012-TC-041 (asserts the 400 for any template change) is to be retired, owner-approved in Q3; REQ-012-TC-017 (Edit row) is to be updated: it asserts `case-template-input` with Text offered for a Steps case and the text "Text" with no `case-template-input` for a Text case (review-2 N1); the REQ-012 cases file needs a new sign-off with the REQ-012 text; `artifacts/cases` was not edited; REQ-012 case files and REQ-014 cases must follow the High tier (3-way) of Q4.

## Decisions
- 2026-12-10 Jeff Sewell: Major assumptions A1–A4 (editable steps + merge on save; read-only before length; Text fields in a switch body → "not used by the Steps template"; invalid template_id → "Template can not be changed here.") confirmed.
- 2026-12-10 Jeff Sewell: accepted risk: AC5 "tests already in runs keep their snapshot" is proven in REQ-021, as in REQ-012.
- 2026-12-10 Jeff Sewell: Gate H2 approved for REQ-014; REQ-012 re-sign-off approved (AC3/AC7/AC10/AC14 edits, TC-041 retired, TC-042/017/011 updated).
- 2026-12-10 Jeff Sewell: Q1 merge format → A: step n's content becomes line "n. <content>" in Steps; its expected (when present) becomes "n. <expected>" in Expected Result, lines joined by newline; if either merged field exceeds 10,000 characters the request is refused with 400 and nothing changes.
- 2026-12-10 Jeff Sewell: Q2 who merges → A: the server converts the stored steps on `update_case` with `{template_id: 1}` (plus any step edits sent in the same request).
- 2026-12-10 Jeff Sewell: Q3 REQ-012 conflict → A: edit REQ-012 AC10/AC14 (and the AC5 order wording if needed) so the block applies only to Text→Steps; REQ-012 needs a new sign-off; retire REQ-012-TC-041 (approved).
- 2026-12-10 Jeff Sewell: Q4 risk tier → A: High (irreversible loss of the step list), 3-way pairwise.
## Findings log
| Round | Finding | Author response |
|---|---|---|
| 2 | N1 [Major] TC-017 vs AC14/AC6 | fixed: REQ-012.AC14 and REQ-014.AC6 now say on Edit of a Text case the template is shown as the text "Text" and `case-template-input` is not rendered; TC-017 update added to the follow-ups (cases not edited) |
| 2 | m6 two "Steps:" history lines | fixed: REQ-014.AC5 "Step list: <n> steps → (none)" on the case page |
| 2 | m7 AC6 "does not change" | fixed: AC6 "is not a switch and changes nothing by itself (REQ-012.AC7 ...)" |
| 2 | m8 old list in history | fixed: AC5 old = the list stored before the request; the edited list survives only as merged text |
| 2 | m10 label of the step list | fixed: REQ-012.AC7 labels `custom_steps_separated` "Step list" in the case page history, matching REQ-014.AC5 |
| 2 | m9 "<n> steps" at 0 or 1 | fixed: dialog reads "the steps (<n>) are merged ..."; REQ-012.AC7 now "1 step" for one, "0 steps" for none |
| 2 | self-check | self-check: 6 fixes (AC1 dialog now says the merge is on save; AC4 order vs *Read-only*; AC3 body of other-template fields; AC6 invalid template_id; AC8 completed project hides the switch; REQ-012 intro/Out of scope pointers aligned) |
| 1 | F1 [Blocker] no merge format | fixed per Q1: intro defines the merge (`<n>. <content>` lines to Steps, `<n>. <expected>` only for steps with one, joined by "\n", not trimmed, 0 steps or none expected = null, worked example); AC4: merged Steps or Expected Result over 10,000 → 400 "Steps must be at most 10,000 characters." / "Expected Result must be at most 10,000 characters.", nothing changes |
| 1 | F2 [Blocker] conflict with REQ-012.AC10/AC14, request shape | fixed per Q2, Q3: AC3 request `{template_id: 1}` (plus step edits) converted by the server; REQ-012.AC10 now exempts `template_id` 1 on a Steps case and checks template fields against the template at write time; REQ-012.AC14 offers the switch on Edit of a Steps case; REQ-012.AC3 pointer and Out of scope updated. Needs new sign-off of REQ-012 and retiring REQ-012-TC-041 (owner-approved) |
| 1 | F3 [Major] no UI | fixed: AC1 names `case-template-input`, dialog text, `template-switch-confirm`/`-cancel`, notice `template-switch-notice`; saved on `case-save` only; `case-cancel` stores nothing; blank steps are validated at save (AC3) (assumption: rows stay editable, merged text not shown) |
| 1 | F4 [Major] steps, history, timestamps | fixed: AC5 steps null, one history entry in Fields order, `updated_on`, `last_activity_on`, run snapshots unchanged, not undoable |
| 1 | F5 [Major] Text to Steps parity | fixed: AC6 Text case select is text, `template_id` 2 still 400 "Template can not be changed here."; own-template id is a no-op with no history |
| 1 | F6 [Major] concurrency, same template, empty list | fixed: AC7 stale `custom_steps_separated` on a Text case at write time → 400 "custom_steps_separated is not used by the Text template."; merge uses the steps stored at write time; empty list valid; AC6 same-template no-op |
| 1 | m1 no actor | fixed: intro names Tester, Lead, Admin (PER-003, PER-002, PER-001) |
| 1 | m2 intro overstates | fixed: "can switch a Steps case to the Text template" |
| 1 | m3 cancel detail | fixed: AC2 select shows Steps again, rows and unsaved edits stay, no request |
| 1 | m4 read-only cite | fixed: AC8 cites EPIC-B intro *Read-only* and says the switch control is not rendered |
| 1 | m5 epic assumption open | fixed: new AC2 states "leaves the case, the step rows and the user's unsaved edits ... as they were" and sends no request, so the REQ-014.AC2 assumption in EPIC-B/epic.md is ticked |

## Sign-off

## Browser smoke check
- 2026-12-24, built-in browser, local app, PER-003: dialog text with the step count, Cancel, Confirm with notice, a step edit then Save, merged Steps and Expected Result, history entry, and Edit afterwards showing Text as plain text all behaved as REQ-014 says. Not checked: length error, completed project, Viewer (covered by L1/L3), WebKit.
