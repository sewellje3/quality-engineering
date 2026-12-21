---
req: REQ-012
title: Test cases
status: in-dev
round: 2
signoff_by: Jeff Sewell
signoff_at: 2026-12-10T13:35:10.014Z
req_hash: b4cb1db828f74e2a
cases_hash: 5dbf020efa085917
---

## Source
Epic B story 3 of 6; epic record `artifacts/refinement/EPIC-B/epic.md` (shared rules in the Epic B intro, `node scripts/req-slice.mjs EPIC-B`; its Decisions are settled). Depends on REQ-010 and REQ-011 (both signed off 2026-12-09). Carried cases from REQ-010 (owner decision): `artifacts/refinement/REQ-012/carried-cases.json` (TC-030, last activity on case writes). Chat 2026-12-09.

## Assumptions
- [x] **Major** Assumption (confirmed 2026-12-09): integer IDs not fixed by the owner: template_id 1 Text / 2 Steps (default 1 Text), type_id 1–7 in the order Functional … Other, custom_automation_type 0 None / 1 Planned / 2 Automated (default 0). Priority 1–4 as in Q1. (F1, F2)
- [x] **Major** Assumption (rejected, superseded by Decision Q11: response returns the normalised string): the API request takes estimate as the Q2 string ("1h 30m") but the response returns seconds (integer or null), as review F1 proposed; the editor shows the normalised string. (F1, F2)
- [x] **Major** Assumption (confirmed 2026-12-09): update_case rejects a template_id other than the case own with 400 "Template can not be changed here." until REQ-014 ships the switch; REQ-014 then relaxes AC10. (F1; REQ-014 owns the switch)
- [x] **Major** Assumption (confirmed 2026-12-09): the repository page lists the cases directly in the selected section (not subsections); the selection is ?section_id=<id>, set by clicking section-name, default the first section in tree order; get_cases/{project_id} takes an optional section_id query. REQ-011 is not edited. (F3)
- [x] **Minor** Assumption (the empty custom_preconds → null part is Decision Q12 A; the rest is still open): refs are normalised (split on commas, trimmed, empty and exact duplicate entries dropped, joined with ", ", null when empty, at most 250 characters); text fields at most 10,000 characters, not trimmed, empty stored as null. (F2)
- [x] **Minor** Assumption: estimate integers are positive without leading zeros ("0m", "05m" invalid), "90m" valid, over 1000h gives "Estimate must be at most 1000h."; a request returns only the first failing check, in the order in AC5. (F2, Q2)
- [x] **Minor** Assumption: messages written by the author: "Field <name> is not accepted." (extra body field, section_id included), "<Field> must be one of …" lists, "Step <n> content is required.", "A case can have at most 100 steps.", "<field> is not used by the <Text|Steps> template.", "<Field> must be at most 10,000 characters.", "Refs must be at most 250 characters.". (F1, F2, F7)
- [x] **Minor** Assumption: an update_case that changes nothing returns 200, adds no history and does not change updated_on, but still sets last activity, because REQ-010.AC6 says "each case update". (F4, M2)
- [x] **Minor** Assumption: in a completed project the editor URLs show no form, only readonly-alert with the read-only message (F5 left the choice open). (F5)
- [x] **Minor** Assumption: history rows show user name, time YYYY-MM-DD HH:mm (browser time zone) and "<field>: <old> → <new>" with null as "(none)" and steps as "<n> steps"; Cancel returns to the case list on Add and the case page on Edit; after a delete the UI returns to the case section list; a delete that gets the not-valid-ID 400 shows case-delete-alert. (F3, F4, F6)
- [x] **Minor** Assumption: type-error messages written by the author: "Refs must be text.", "Preconditions must be text.", "Steps must be text.", "Expected Result must be text.", "Steps must be a list.", "Step <n> must be an object with text content and expected result."; checked before the length of the same field, and for the template fields in the order other-template field, custom_steps, custom_expected, custom_steps_separated (list, step shape, count over 100, blank content, lengths). (cases-1 m2)

## Open questions
- [x] **Major** Q: REQ-010.AC6 (signed off) cites "REQ-012.AC7" for last activity on case writes; that proof is now REQ-012.AC13 (AC7 is history). Change the cite in REQ-010? (options: A edit only that cite in REQ-010 and re-sign it; B leave REQ-010 and add the pointer only here, accepting a stale cite; recommended: A because a wrong AC number misleads whoever traces carried case TC-030)
- [x] **Major** Q: REQ-012 now has 12 live ACs (AC1, 2, 4, 5, 7–14), over the ~8 guideline, with two goals (author cases; read cases and history). Split? (options: A keep as one story, one PR for J2; B move AC7 history, AC11 case list and case page to a new REQ-016 (next free number) and keep authoring here; recommended: A, because the pages share testids and the editor and a split mid-refinement renumbers references, but B if the PR is judged too big)

## Decisions
- 2026-12-09 Jeff Sewell: Q1 API field encoding → A: TestRail field names with fixed integer IDs written into the REQ (e.g. `priority_id` 1–4, `type_id`, `template_id`, `custom_steps_separated`).
- 2026-12-09 Jeff Sewell: Q2 estimate grammar → A: units h, m, s; each a positive integer, at most once, in that order, single spaces between; stored as seconds; max 1000h.
- 2026-12-09 Jeff Sewell: Q3 case pages → A: read-only case page `/cases/:case_id` (`view`); Case editor at `/projects/:project_id/cases/new?section_id=` and `/cases/:case_id/edit` (`edit_cases_sections`).
- 2026-12-09 Jeff Sewell: Q4 history → A: new route `get_history_for_case/{case_id}` (`view`), added to the epic intro *Routes* and REQ-030, plus a history list on the case page with old and new values per field.
- 2026-12-09 Jeff Sewell: Q5 delete confirmation → A: "Delete case C<id> <title>? Its history is deleted too."; Cancel changes nothing.
- 2026-12-09 Jeff Sewell: Q6 text fields → A: plain text, always shown as text, never rendered as markup.
- 2026-12-09 Jeff Sewell: Q7 `update_case` → A: partial update (only sent fields change), `section_id` rejected (moving is REQ-015), last write wins.
- 2026-12-09 Jeff Sewell: Q8 zero steps → A: a Steps case may have 0 steps (0–100).
- 2026-12-09 Jeff Sewell: Q9 REQ-010.AC6 cite → A: cite changed to REQ-012.AC13 (orchestrator edit, that cite only); REQ-010 needs a new sign-off.
- 2026-12-09 Jeff Sewell: Q10 split → A: keep REQ-012 as one story.
- 2026-12-09 Jeff Sewell: Q11 estimate in responses (review-2 N1) → A: API returns the normalised string ("1h 30m") or null, as TestRail does; history old/new values use the same form.
- 2026-12-09 Jeff Sewell: assumption integer IDs (template_id, type_id, custom_automation_type) confirmed. Assumptions "template change rejected" and "section-only case list" not confirmed at first; both confirmed on follow-up the same day (reject with 400; selected section only).
- 2026-12-10 Jeff Sewell: Q12 (review-cases-1 C1) empty or absent `custom_preconds` → stored as null, same as the other text fields; author adds it to the Fields paragraph.
- 2026-12-10 Jeff Sewell: Q13 (review-cases-1) TC-027 and TC-060 (stored XSS) stay High risk, an exception to bindings §4 (High security limited to REQ-001–006); recorded in their why_layer.
- 2026-12-10 Jeff Sewell: all 7 Minor assumptions confirmed at Gate H2; new L4 case REQ-012-TC-061 (J2) approved; REQ-012-TC-041 flagged to retire when REQ-014 ships (retirement needs approval then).

## Findings log
| Round | Finding | Author response |
|---|---|---|
| 2 | F1 [Blocker] no API contract | fixed: AC10 (request fields, defaults, partial update, extra field incl. section_id → 400 "Field <name> is not accepted.", response shape, delete 200 {}, get_cases envelope and order, concurrency) with Q1 TestRail names and Q7 A; Fields paragraph lists IDs and defaults. Integer IDs, estimate-as-seconds and template_id rule are Assumptions. |
| 2 | F2 [Blocker] validation rules and messages | fixed: AC5 now holds every message (title, ids, estimate grammar per Q2, refs, 10,000-char texts), order of checks, inline testids case-<field>-error; Q6 A plain text stated in the intro paragraph. Wording of new messages is an Assumption. |
| 2 | F3 [Blocker] no editor route, case list, testids | fixed: AC11 (case list, case-row/case-id/case-title, cases-empty, case page /cases/:case_id, case-add/case-edit/case-delete) and new AC14 (editor routes per Q3 A, forbidden page for Viewer with no request, Not found for others, field and step testids, case-save, case-cancel). Section selection is an Assumption. |
| 2 | F4 [Blocker] history has no observable outcome | fixed: AC7 rewritten: entry shape, create vs update, no-change and refused add none, get_history_for_case newest first (Q4 A), case page rows case-history-row. New route added to the EPIC-B intro Routes and REQ-030 (logged in epic.md). |
| 2 | F5 [Major] order of checks, completed-project UI | fixed: AC9 adds the order role, IDs, body, completed and says no case controls and no form in a completed project (readonly-alert on editor URLs; Assumption). |
| 2 | F6 [Major] delete confirmation and after-state | fixed: new AC12 (Q5 A text, case-delete-confirm and -cancel, 200 {}, second delete and get_case → 400 not a valid ID, case_count -1, ID not reused, history removed, runs unchanged). Marked High risk. |
| 2 | F7 [Major] Steps template edges | fixed: AC2 (0–100 per Q8 A, blank content and 101st step messages, step-add hidden at 100, move buttons hidden at ends, other-template fields → 400). |
| 2 | F8 [Major] C<id> display | fixed: AC4 says id is an integer in the API and the UI shows C<id> in case-id on rows, case page and editor heading. |
| 2 | M1 [Minor] Repository page not cited | fixed: intro paragraph and AC11 cite *Repository page*. |
| 2 | M2 [Minor] last activity and case_count proof | fixed: new AC13 (add_case and update_case set last activity, delete does not; REQ-010.AC6) so carried TC-030 gets REQ-012.AC13; case_count proof in AC12. REQ-010.AC6 still cites REQ-012.AC7: see Open question. |
| 2 | M3 [Minor] case titles not unique | fixed in the EPIC-B intro *Names* (logged in epic.md); REQ-012 Fields cites it. |
| 2 | M4 [Minor] AC1 fields named | fixed: AC1 names Steps (custom_steps) and Expected Result (custom_expected), both optional. |
| 2 | self-check | self-check: 3 fixes (AC8 now points to AC14 for the editor; AC9 "section or case ID" for the 403-before-404 case; AC4 and AC11 agree on case-id placement); REQ-010.AC6 stale cite raised as a question |
| 2 | N1 [Major] estimate string in, seconds out | fixed per Decision Q11: AC10 response `estimate` is the normalised string or null; AC7 history old/new for estimate use the same form; AC5 says storage in seconds is internal; AC10 adds that the `get_case` estimate string is valid `update_case` input. |
| 2 | N2 [Major] list over 250 cases | fixed: AC11 "all of them (the UI fetches get_cases in pages of 250 until _links.next is null, so case 251 is listed)". |
| 2 | M5 [Minor] Viewer on editor URL in completed project | fixed: AC9 "shows Tester, Lead and Admin no form, only the Read-only alert; Viewer gets the forbidden page (AC14)". |
| 2 | M6 [Minor] new without or with foreign section_id | fixed: AC14 adds that on Add a missing section_id, or one not in that project, shows "Not found". |
| 2 | M7 [Minor] units of 60 or more, boundaries | fixed: AC5 allows and normalises ("1h 60m" → "2h", "90m" → "1h 30m"); "1000h" and "3600000s" valid, "1000h 1s" invalid. |
| 2 | M8 [Minor] template-change check order, step error testids | fixed: AC5 order starts with extra field and template change (AC10), then title; AC9 body check names both; AC2 names case-step-content-error (in the step-row) and case-steps-error. |
| 2 | M9 [Minor] history shows API names | fixed: AC7 shows Fields labels and value labels ("Priority: Medium → High"); the API keeps names and IDs. |
| 2 | self-check | self-check: 2 fixes (AC9 body-check wording now names the template-change check; AC10 round-trip sentence says the estimate string, not the whole case, is valid input because id and section_id are rejected as extra fields) |
| 2 | cases-1 C1 | fixed per Decision Q12 A: the Fields paragraph says custom_preconds "empty or absent is stored as null". |
| 2 | cases-1 m2 | fixed: AC5 adds type messages and their place in the check order (see the new Minor assumption). |

## Sign-off

- 2026-12-10 Jeff Sewell: re-signed after REQ-014 refinement (AC3, AC7, AC10, AC14 edited; TC-041 retired; TC-042, TC-017, TC-011 updated). See artifacts/refinement/REQ-014/ticket.md.
- 2026-12-10 Jeff Sewell: re-signed after REQ-015 refinement (AC7 and AC10 cross-reference REQ-015.AC1/AC2; no case changes). See artifacts/refinement/REQ-015/ticket.md.
