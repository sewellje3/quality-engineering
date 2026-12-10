# Adversarial review — REQ-012 Test cases — round 1
Verdict: **NOT READY** — 4 Blocker · 4 Major · 4 Minor · risk 3×3 = 9 (High: `delete_case` data deletion, AC8 permissions → 3-way)

## Findings
### F1 [Blocker] [Outputs/Parity] whole REQ — no API contract for case writes and reads
**Quote:** "Fields: title …, template (**Text** | **Steps**), priority …"; *Routes* lists `add_case/{section_id}`, `update_case/{case_id}`, `delete_case/{case_id}`, `get_case`, `get_cases`.
**Problem:** No body field names or value encoding (TestRail uses `template_id`, `priority_id`, `type_id`, `custom_steps_separated`; this text uses labels), no case shape returned by add/update/get, no `delete_case` response, no `get_cases` envelope or order, no `update_case` semantics (partial or full; may it change `section_id`, which would be a move outside REQ-015?). Default for template and automation status is not given (priority and type have one). REQ-011.AC6 and REQ-010.AC7 set all of these.
**Failure mode:** no oracle for any L3 case (TP §4.5); REQ-003.AC4 and REQ-015 build on `add_case` with nothing to assert; a `section_id` in `update_case` silently moves a case with no REQ-015 checks.
**Fix:** `- AC10 add_case/{section_id} (body title, optional template, priority, type, refs, estimate, preconditions, automation_status, and per template AC1/AC2 fields; defaults: template <Text>, priority Medium, type Functional, automation None) and update_case/{case_id} (same fields, all optional; an absent field is unchanged; a body with section_id or an unknown field → 400 { "error": "<msg>" }, nothing changed) return 200 with the case { id, section_id, project_id, title, template, priority, type, refs, estimate (seconds or null), preconditions, automation_status, steps | text fields, created_on, updated_on }. delete_case returns 200 {}. get_case returns the case; get_cases/{project_id} returns { offset, limit, size, _links, cases } (REQ-030.AC3) ordered by <section tree order, then id>. Save is disabled while pending; concurrent saves: last write wins, each with its own history entry.`
**Human question:** Q1, Q7.

### F2 [Blocker] [Inputs] AC5, fields — validation rules and messages missing for every field but estimate
**Quote:** AC5 "Invalid estimate shows "Estimate must look like 30s, 5m or 1h 30m""; "refs (comma list)", "preconditions".
**Problem:** Estimate grammar undefined ("90m", "1h30m", "1.5h", "0s", "2d", "30", max?). Title: no messages for blank/missing/non-string or over 250, no testid (*Names* gives only rules; REQ-011.AC1 gives the messages). No rule or message for an invalid template, priority, type or automation value; no max length or trimming for refs, preconditions, Text Steps/Expected; refs split rule ("A, ,B", duplicates). No statement whether content is plain text or Markdown/HTML: stored XSS in every text field.
**Failure mode:** no equivalence classes, so no boundary cases (TP §4.4); UI accepts "1h30m", API rejects it; `<script>` in preconditions runs for every Viewer.
**Fix:** `Errors are 400 { "error": "<message>" } and the same text inline in the Case editor (data-testid="case-<field>-error"); the form keeps its values and nothing is stored. Title (per Names): blank, missing or non-string → "Title is required."; over 250 → "Title must be at most 250 characters."; titles need not be unique. Estimate: <grammar per Q2>, stored as seconds, empty = none. Priority, type, template, automation status outside their lists → "<Field> must be one of …". Refs: split on commas, each trimmed, empty entries dropped, total ≤ 250 characters. Preconditions, Steps, Expected Result, step content and step expected: ≤ 10,000 characters each. All text is shown as text, never as HTML.`
**Human question:** Q2, Q6.

### F3 [Blocker] [Clarity/NFR] AC1, AC2, AC4, AC8 — no Case editor route, no case list, no testids
**Quote:** AC8 "the Case editor shows the REQ-002.AC3 forbidden page to Viewer"; REQ-002 *Restricted pages* "Each feature REQ gives its page's route (REQ-012 … set theirs in their own refinement)" and "proven per page in REQ-012".
**Problem:** No route for the editor (new and edit), so AC8 cannot be opened by URL; no rule for an unknown case ID there (forbidden page for Viewer before any request; "Not found" for others). Where Viewer reads a case is not said: if the only case page is the editor, Viewer cannot see a case at all. The *Repository page* intro says the page shows cases (REQ-012) but REQ-012 never says how (per selected section? all? `case-row`, `case-id` showing `C<id>`, `case-title`, empty state). No testids for Add case, Edit, Delete, fields, step add/remove/reorder, Save, Cancel (NFR-3). J2 (bindings §2) has nothing to script.
**Failure mode:** AC8's page check is unverifiable; J2 L4 case invents selectors; Viewer has no way to read cases.
**Fix:** `- AC11 The repository page (EPIC-B intro Repository page) lists the cases of the selected section (data-testid="case-row": case-id "C<id>", case-title), in the AC10 order; with none "No cases in this section." (cases-empty). The case page /cases/:case_id (view) shows every field read-only. The Case editor is /projects/:project_id/cases/new?section_id=<id> and /cases/:case_id/edit (edit_cases_sections): Viewer gets the forbidden page with no data request, also for an unknown ID; other roles with an unknown ID get "Not found". Controls: case-add, case-edit, case-delete, case-title-input, …, step-add, step-remove, step-move-up, step-move-down, case-save, case-cancel (Cancel stores nothing).`
**Human question:** Q3.

### F4 [Blocker] [Data/TP] AC7 — history has no observable outcome
**Quote:** AC7 "Every save creates a history entry (who, when, changed fields)."
**Problem:** No route or page shows history (*Routes* has none), so the only oracle is the database (TP §2.3: test through public interfaces). Undefined: is create a "save" (entry with all fields)? does a save with no change make an entry? "changed fields": names only, or old and new values? how are step changes recorded? is a rejected save (400, 403, read-only) an entry (it should not be)?
**Failure mode:** two builds both "pass" AC7; an L3 test reaches into tables and breaks on refactor.
**Fix (needs an epic intro *Routes* line, plus REQ-030):** `- AC7 add_case and every update_case that changes a field add one history entry { user_id, created_on, changes: [ { field, old, new } ] } (create: old null for each set field; steps as one field "steps"); a save with no change adds none; a refused request adds none. get_history_for_case/{case_id} (view) returns them newest first, and the case page shows them (data-testid="case-history-row"). delete_case removes them (Cascade and history).`
**Human question:** Q4.

### F5 [Major] [Roles/State] AC8, AC9 — order of checks and completed-project UI not stated
**Quote:** AC9 "by a Tester, Lead or Admin get the EPIC-B intro *Read-only* error".
**Problem:** REQ-011.AC5 states the order (role, IDs, body, completed); REQ-012 does not, so `add_case` with a blank title, or an unknown `case_id`, in a completed project has two plausible answers. The Case editor opened by URL in a completed project has no rule (form shown then `readonly-alert` on Save, or a read-only view?).
**Fix:** `Checks run in this order: role (403, also for an ID that does not exist), IDs (Identity and not found), body (F1/F2 errors), completed project. In a completed project no case controls are rendered for any role, and /cases/:id/edit shows <the case page read-only / the form, with Save getting readonly-alert>.`

### F6 [Major] [State/Data] Delete — no confirmation, response or after-state (High tier)
**Problem:** Nothing says whether Delete asks first, what it says, what Cancel does, what a second `delete_case` returns, or that `case_count` drops by 1 and the ID is never reused (cite *Identity*, *Cascade and history*; REQ-010.AC2 says the count over real cases is proven here).
**Fix:** `- AC12 Delete (case-delete) opens "Delete case C<id> <title>? Its history is deleted too." with case-delete-confirm and case-delete-cancel; Cancel sends no request. delete_case deletes at once and returns 200 {}; afterwards get_case and a second delete_case return 400 "Field :case_id is not a valid ID.", and the project's case_count drops by 1 (REQ-010.AC2).`
**Human question:** Q5.

### F7 [Major] [Inputs/State] AC1, AC2 — Steps template edges
**Quote:** AC2 "each with content (required) … max 100 steps".
**Problem:** 0 steps allowed? message for blank step content (after trim) and for a 101st step (UI hides step-add at 100, API 400?); reorder controls and keyboard (REQ-011.AC3 pattern); what happens to Text fields sent with template Steps and vice versa (ignored or 400). The last is a constraint for any pairwise model (TP §4.4.3).
**Fix:** `Steps: 0–100 (Q8); blank step content → "Step <n> content is required."; over 100 → "A case can have at most 100 steps." and step-add is not rendered at 100; fields of the other template in the body → 400 "<field> is not used by the <template> template."`
**Human question:** Q8.

### F8 [Major] [Consistency] AC4 — `C<id>` display has no place or API form
**Quote:** AC4 "Case IDs are displayed as `C<id>`".
**Problem:** Where (row, case page, editor title)? The API returns integer `id` (TestRail) — say so, since REQ-013.AC3 searches "C12" or "12". Covered by F3's `case-id`; keep AC4 as the rule: "`id` is an integer in the API; the UI shows C<id> in case-id".

## Minor
- M1 [Consistency] *Repository page* is not cited; add "on the repository page (EPIC-B intro *Repository page*)" to AC4/F3's AC11.
- M2 [Consistency] REQ-010.AC6 (last activity on add and update, not on delete) and REQ-010.AC2 (case count) say "proven in REQ-012", but no REQ-012 AC states them; add `- AC13 add_case and update_case set the project's last activity (REQ-010.AC6); delete_case does not.` so carried TC-030 has a REQ-012 ref.
- M3 [Epic intro] *Names* lists uniqueness for projects and sections only; add "case titles are not unique" to the intro so no story guesses.
- M4 [Clarity] AC1 "free-text Steps and Expected Result fields": say both optional, and name them (`custom_steps`, `custom_expected` or per Q1).

## Questions for a human
- **Q1 [Blocker]** API field encoding? A: TestRail names and fixed integer IDs written into the REQ (`priority_id` 1–4 Low…Critical, `type_id`, `template_id`, `custom_steps_separated`, `custom_preconds`, `custom_automation_type`) · B: plain names with label strings ("Medium"). Recommended A (REQ-030 is "TestRail-compatible").
- **Q2 [Blocker]** Estimate grammar? A: units h, m, s, each a positive integer at most once, in that order, single-space separated, stored as seconds, max 1000h · B: TestRail's full form (w, d, h, m, s, "1:30") · C: A without spaces too ("1h30m"). Recommended A.
- **Q3 [Blocker]** Case pages? A: case page `/cases/:case_id` (view) + Case editor `/projects/:project_id/cases/new?section_id=` and `/cases/:case_id/edit` (restricted) · B: editor only, Viewer reads cases in a panel on the repository page. Recommended A.
- **Q4 [Blocker]** History visible how? A: `get_history_for_case/{case_id}` (view, new route in epic *Routes*, REQ-030) + list on the case page, field-level old/new · B: UI only · C: stored, not shown in v1 (AC7 then L2 only). Recommended A.
- **Q5 [Major]** Confirm before delete? A: yes, F6 text · B: no. Recommended A (High tier, history lost).
- **Q6 [Major]** Text fields plain or Markdown? A: plain text, rendered as text · B: sanitized Markdown. Recommended A.
- **Q7 [Major]** `update_case` semantics? A: partial update, `section_id` rejected (move is REQ-015), last write wins · B: full replace · C: optimistic lock with 409. Recommended A.
- **Q8 [Major]** Can a Steps case have 0 steps? A: yes (draft) · B: at least 1. Recommended A.

## Test-design notes
| Parameter | Classes | Boundaries |
|---|---|---|
| title | valid · blank/whitespace · missing · non-string · padded | 1, 250, 251 after trim |
| estimate | none · s · m · h · h m · h m s · bad unit · no unit · decimal · negative · wrong order · zero | per Q2 max |
| template | Text · Steps · invalid | — |
| priority / type / automation | each value · absent (default) · invalid | — |
| steps | 0 · 1 · many · blank content · expected empty | 0, 1, 100, 101 |
| refs | empty · one · many · blank entries · padded | 250, 251 |
| role × project state × op × ID | Admin/Lead/Tester/Viewer × open/completed × add/update/delete × known/unknown | — |
- Estimate parser and field validators: L1 (`packages/core`), table-driven; API messages and 400 shape: L3, one per message.
- Valid create: pairwise 2-way over template × priority × type × automation × estimate class × refs class (Standard); constraint: Text fields only with Text, steps only with Steps. Negative values one at a time.
- Permissions/read-only: role × state × op × ID validity, 48 combos, High → 3-way (or exhaustive at L3, cheap); Viewer rows always 403 (constraint). Controls not rendered: L1 component tests per role; forbidden page by URL: L1 component (role mocked, no request sent).
- History, delete cascade, case_count, last activity: L3. Snapshot unchanged after edit (REQ-021.AC5) belongs to REQ-021.
- L4: J2 only (add case, Steps template, add 3 steps, reorder, save, reopen shows order and `C<id>`).
- States: case active → updated (n) → deleted (terminal, ID never reused); project open → completed (all writes read-only).
- Carried REQ-010-TC-030: keep the key; its When has three actions (TP §6.3) — split into add, update and delete cases, or make it one parameterized table.

## Out-of-scope suggestions
- Case versions/restore, bulk edit, attachments, custom fields.

## What is solid
AC8 and AC9 follow the REQ-011 pattern (role before state, Viewer 403 for a missing ID); the split and "Moved to" lines keep AC numbers stable; fields and defaults for priority and type are listed.
