# Adversarial review — REQ-014 Template switch — round 2
Verdict: **NOT READY** — 0 Blocker · 1 Major · 4 Minor · risk 3×3 = 9 (High, Decision Q4: 3-way)

## Previous findings
- F1 resolved (merge format, example, null rules; AC4 length 400 per Q1) · F2 resolved (AC3 server merge per
  Q2; REQ-012.AC10/AC14 relaxed per Q3, write-time template rule) · F3 resolved · F4 resolved · F5 resolved
  (but see N1) · F6 resolved · m1–m5 resolved.

## Major assumptions
- A1 (rows stay editable, notice, server merges at save): accepted, follows from Q2.
- A2 (merged-length 400 after the completed-project check): accepted. It needs the stored list, and AC4 states the order.
- A3 (`custom_steps`/`custom_expected` in a switch body → "… is not used by the Steps template."): accepted.
  It matches the edited REQ-012.AC10 (template at write time) and REQ-012.AC2.
- A4 (`template_id` 3 etc. → "Template can not be changed here."): accepted. It matches REQ-012.AC10 and
  REQ-012-TC row "template_id 3 differs from the case's own".

## REQ-012 edits
AC3 pointer, AC10 exemption, the write-time template rule, AC14 and Out of scope are consistent with REQ-012.AC2,
AC5 order, AC7 and AC9. No other AC breaks. The one exception is N1, which concerns the signed-off cases file, not the text.

## Findings
### N1 [Major] [Parity] REQ-012.AC14 (edited) / REQ-014.AC6 — "on Edit of a Text case it is shown as text and not changeable"
**Problem:** Signed-off REQ-012-TC-017 asserts, for Edit, "the template is shown as the text \"Steps\" and
no element with testid case-template-input is in the DOM". After the edit, (a) a Steps case on Edit must
render `case-template-input`, so TC-017 now fails against a correct build. (b) REQ-014.AC6 says
"`case-template-input` is shown as text", which suggests the testid is present on a Text case, while TC-017
assumes it is absent. The ticket names only TC-041 for retirement and says `artifacts/cases` was not edited.
**Failure mode:** A correct build fails TC-017, or the dev renders a disabled select to satisfy REQ-014.AC6
and the TC-017 Text-case variant then fails. Either way, the REQ-012 re-sign-off goes ahead with a stale case.
**Fix:** In REQ-014.AC6 and REQ-012.AC14 write: `on Edit of a Text case the template is shown as the
text "Text" and case-template-input is not rendered`. In the Open-questions follow-ups add: "REQ-012-TC-017
(Edit row) changes. It asserts case-template-input with Text offered for a Steps case and no
case-template-input for a Text case. The REQ-012 cases file needs a new sign-off with the REQ-012 text."

### Minor
- m6 [Outputs] REQ-012.AC7 has one label "Steps" for `custom_steps`. A switch entry is the first to hold both
  that field and `custom_steps_separated`, so the UI shows two "Steps:" lines. Fix (REQ-014.AC5): "on the case
  page the step list's change reads "Step list: <n> steps → (none)"".
- m7 [Clarity] AC6 "the case does not change" is false when other fields are sent with the own template_id.
  Fix: "`template_id` equal to the case's own is not a switch and changes nothing by itself (REQ-012.AC7)".
- m8 [Data] AC5 "list → null": say old is the list stored before the request, not the list after the step
  edits in the same body (REQ-012.AC7 implies this). The edited list survives only as merged text.
- m9 [Clarity] AC1 dialog "<n> steps" with n = 0 or 1 ("the 1 steps"). Fix: "the <n> step(s)" or give the
  singular and the 0 wording. The same applies to REQ-012.AC7 "<n> steps".

## Human questions
None. N1 is a text fix plus the REQ-012 re-sign-off already planned under Q3.

## Test-design notes (updated for High tier)
| Parameter | Classes | Boundaries |
|---|---|---|
| step count (stored) | 0 · 1 · many · 100 | 0, 1, 100 |
| expected pattern | all null · first null · last null · all set | — |
| content shape | plain · multi-line · leading/trailing spaces · unicode · HTML-like | — |
| step edits in body | none · edited list (add/remove/reorder) | — |
| other field in body | none · title changed | — |
Constraints: count 0 → expected pattern "all null" and content shape n/a. Edited list → count is the
edited count. Run `node scripts/pairwise.mjs` at **3-way** (Q4) on those 5. Expected values come from the
merge rule and the example (TP §4.5).
Negatives, one at a time, outside the rows:
- merged Steps 10,000 (ok) / 10,001 → Steps message; merged Expected Result 10,001 → its message.
- both fields over → the Steps message (order).
- `\n` counted as 1.
- `custom_steps` in body; `template_id` 2 on Text; `template_id` 3 on Steps.
- stale `custom_steps_separated` on Text (AC7); blank step in edited list → "Step n content is required."
  before the merge.
- Viewer 403; completed project → *Read-only* before the length 400.
Layers:
- L1: merge function, all classes and boundaries.
- L3: `update_case` switch, response nulls, the history entry (fields, order, old = stored list),
  `updated_on`/`last_activity_on`, AC6, AC7, AC8, run snapshot unchanged.
- L1 component: select, dialog text and count, Confirm/notice, Cancel, re-choose Steps, inline errors.
- L4 only with human approval (J2 extension).
- Replace retired TC-041 with the L3 positive switch case and update TC-017 (N1).

## What is solid
The merge rule with its worked example is a real oracle. The server-side merge and the write-time template
check close the race. The check order against *Read-only* is explicit.

## Round 2 fix check (req-r2 → req-r3)
- N1 resolved: REQ-014.AC6 and REQ-012.AC14 both say a Text case on Edit shows the text "Text" with
  `case-template-input` not rendered, and a Steps case offers the switch. The ticket follow-ups name
  the TC-017 update and the REQ-012 cases re-sign-off.
- m6 resolved ("Step list: <n> steps → (none)") · m7 resolved · m8 resolved · m9 resolved (dialog "the steps
  (<n>)"; REQ-012.AC7 "1 step" / "0 steps").
- No new Blocker or Major. The REQ-012.AC7 pluralisation edit is consistent with REQ-014.AC5.

**Final verdict: READY** — 0 Blocker · 0 Major open · risk 3×3 = 9 (High, 3-way).
- m10 [Minor, found while updating REQ-012-TC-011] The label "Step list" for `custom_steps_separated` is
  given only in REQ-014.AC5. REQ-012.AC7 ("labels of Fields") names none. Fix while REQ-012 is open for
  re-sign-off: add to REQ-012.AC7 `the steps are labelled "Step list"`. This does not block.
