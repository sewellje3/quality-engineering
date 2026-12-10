# Adversarial review — REQ-014 Template switch — round 1
Verdict: **NOT READY** — 2 Blocker · 4 Major · 5 Minor · risk 3×3 = 9 (high; tier: see Q4)

## Findings
### F1 [Blocker] [Inputs] AC1 — "concatenates the steps into the Text template's Steps and Expected Result fields"
**Problem:** No format. Unstated: content → Steps and expected → Expected Result (or both into Steps)?
Numbering ("1. ")? Separator? What a null `expected` gives (skipped, so numbers no longer line up, or an
empty numbered line)? 0 steps? What if the result is over the 10,000-character limit of `custom_steps` /
`custom_expected` (REQ-012.AC5)? 100 steps × 10,000 chars = 1,000,000 chars.
**Failure mode:** There is no oracle (TP §4.5). UI and server build different strings, or the server stores
text the REQ-012.AC5 limit forbids, or the switch fails with a message the user cannot fix.
**Fix:** `- AC1 … custom_steps is the steps' content, one per step, each "<n>. <content>" (n from 1),
joined by "\n"; custom_expected is "<n>. <expected>" for each step whose expected is not null, joined by
"\n" (n is the step's own number). 0 steps, or no expected result, gives null. Content and expected are
copied as they are, not trimmed. If either result is over 10,000 characters the switch is refused with
400 "Steps must be at most 10,000 characters." / "Expected Result must be at most 10,000 characters."
and nothing changes.` (Q1)

### F2 [Blocker] [Consistency] AC3 / REQ-012.AC10, AC14 — "The switch is saved only by `update_case`"
**Problem:** Signed-off REQ-012 forbids this: AC10 "`update_case` with a `template_id` other than the case's
own → 400 'Template can not be changed here.'" and AC14 "`case-template-input` … shown as text and not
changeable on Edit". REQ-014 does not say it relaxes them. It also does not give the request: is it `{template_id: 1}` with the
server converting the stored steps, or `{template_id: 1, custom_steps, custom_expected}` sent by the
client? REQ-012.AC2 rejects `custom_steps` "with template 2". Is that check made against the stored template or the sent one?
**Failure mode:** If the server converts, the user's unsaved step edits in the editor are lost. If the client
converts, the API has no switch rule and a direct API caller can send any text, or omit it and drop the steps
silently. Either way REQ-012 stays contradictory and REQ-012-TC-041 still asserts the 400.
**Fix:** Add `- AC4 API: update_case with template_id 1 on a Steps case converts the stored
custom_steps_separated per AC1 on the server; the body may also hold other REQ-012.AC10 fields, but
custom_steps, custom_expected or custom_steps_separated with it → 400 "<field> is not used when switching
template.". The UI sends the step edits it has first, in the same request, as … ` (or the client-built
variant, per Q2). State that REQ-012.AC10 keeps the 400 for 1 → 2 only and AC14 allows Steps → Text on Edit.
Editing REQ-012 is an orchestrator edit and needs a re-sign-off of REQ-012. Retiring TC-041 needs a human (bindings §7). (Q2, Q3)

### F3 [Major] [Outputs] AC1 — "after the user confirms"
**Problem:** No UI. The control is not named (is `case-template-input` enabled on Edit?). The confirmation text
and its Confirm/Cancel testids are not given. Is the switch stored on Confirm or on Save? If on Save, is
`case-cancel` after Confirm still "stores nothing"? Can the user edit the
concatenated text before Save? Are blank-content steps in the form (REQ-012.AC2 error) checked first?
**Failure mode:** The tester cannot write steps. Two builds differ: one saves on Confirm, the other on Save.
**Fix:** `- AC1a On Edit of a Steps case, case-template-input offers Text; choosing it opens
"Switch to Text? The <n> steps are merged into Steps and Expected Result and the step list is removed."
with Confirm (data-testid="template-switch-confirm") and Cancel ("template-switch-cancel"). Confirm
replaces the step rows with case-steps-input and case-expected-input filled per AC1 from the form's
current steps; nothing is stored until case-save; case-cancel stores nothing.`

### F4 [Major] [Data] AC1 — fate of `custom_steps_separated`, history, timestamps
**Problem:** Nothing says the step list is set to null (REQ-012.AC10: "the fields of the other template are
null") or what history records. Can the switch be undone?
**Failure mode:** Steps kept as hidden data, or lost with no history. A history entry with the wrong fields or order.
**Fix:** `- AC5 After the switch custom_steps_separated is null; the steps can only be seen in history.
One history entry (REQ-012.AC7) holds, in Fields order, template_id 2 → 1, custom_steps and
custom_expected null → text (when not null), custom_steps_separated <list> → null, and any other changed
field. updated_on and last_activity_on change (REQ-012.AC10, AC13). Tests already in runs keep their
snapshot (REQ-021.AC5).`

### F5 [Major] [Parity] Out of scope — "switching from Text to Steps"
**Problem:** Out of scope does not say how it behaves. Does the Text case's editor offer Steps? What does the API return?
**Failure mode:** UI offers Steps and the save fails, or API accepts 1 → 2 and stores an empty list.
**Fix:** `- AC6 On a Text case, case-template-input is shown as text (not changeable), and update_case
with template_id 2 still returns 400 "Template can not be changed here." (REQ-012.AC10).`

### F6 [Major] [Errors] AC1 — concurrency and same-template
**Problem:** Not covered: (a) user A switches while user B saves new steps. REQ-012.AC10 last write wins
field by field, so B's steps could land on a Text case. (b) `update_case {template_id: 2}` on a Steps case
(same template). (c) a Steps case whose stored list is empty.
**Failure mode:** A Text case with non-null `custom_steps_separated`, which REQ-012.AC10 forbids.
**Fix:** `- AC7 A save with custom_steps_separated on a case that is Text at write time → 400
"custom_steps_separated is not used by the Text template."; template_id equal to the case's own is not a
switch and changes nothing.` Say which check is made against the template stored at write time.

### Minor
- m1 [TP] No actor. Add "Tester, Lead and Admin (PER-003, PER-002, PER-001)" to AC1.
- m2 [Clarity] Intro "A case's template can be changed" overstates. Use "A Steps case can be switched to Text".
- m3 [Clarity] AC2: also say the select shows Steps again, the step rows and their unsaved edits stay, and no request is sent.
- m4 [Consistency] AC3: in a completed project the switch control is not rendered (*Read-only*). Cite the shared rule, not only REQ-012.AC9.
- m5 [Consistency] Epic Assumption "REQ-014.AC2 … leaves the case unchanged" is still open in epic.md. Confirm or close it in this round.

## Human questions
- **Q1** (F1) Format of AC1 "concatenates the steps into … Steps and Expected Result": A numbered
  `"<n>. <text>"` lines joined by "\n", expected only for steps that have one (recommended: keeps the pairing
  readable). B plain lines with no numbers. C TestRail-like: content and expected both into Steps. If the
  result is over 10,000 characters: A refuse with 400 (recommended: no silent loss). B truncate.
- **Q2** (F2) AC3 "saved only by `update_case`": who converts? A server converts the stored steps on
  `{template_id: 1}` (recommended: one oracle, API and UI agree; the UI sends its step edits in the same
  request). B client sends the text it built, and the server only checks lengths.
- **Q3** (F2) REQ-012.AC10 ("Template can not be changed here.") and AC14 ("not changeable on Edit") must be
  relaxed for 2 → 1. A edit REQ-012 (those two places and the AC5 order wording), re-sign REQ-012 and retire
  REQ-012-TC-041 (recommended). B leave REQ-012 and let REQ-014 override it, which leaves a stale contradiction.
- **Q4** (F4) The switch removes the step list for good. Does it count as data deletion, so High tier and
  3-way (bindings §4; changing a tier needs a human)? A yes, High (recommended: the loss can not be undone).
  B Standard.

## Test-design notes
| Parameter | Classes | Boundaries |
|---|---|---|
| step count | 0 · 1 · many · 100 | 0, 1, 100 |
| expected | all null · mixed · all set | first/last null |
| content | plain · multi-line · unicode · HTML-like (plain text, Q6) | — |
| merged length | ≤ limit · = 10,000 · > 10,000 | 10,000 / 10,001 |
| role | PER-001/002/003 allowed · PER-004 403 | — |
| project | active · completed | — |
States: Steps → Text (confirm → save); Text → Steps refused. Layers: L1 for the merge function (all
format classes, lengths). L3 for `update_case`: switch, history, nulls, 1 → 2 400, read-only, 403, race.
L1 component for the dialog and cancel. L4 only if a human adds it to J2. Pairwise: step count × expected ×
content (3 params) at 2-way, or 3-way if Q4 = A; role and project stay out of the rows (REQ-012 owns them, AC3).

## Out-of-scope suggestions
- Text → Steps by splitting lines (later story).

## What is solid
The story is small and cut cleanly from REQ-012 (E6). AC2 states the cancel path. AC3 reuses
REQ-012.AC8/AC9 for roles and read-only instead of restating them.
