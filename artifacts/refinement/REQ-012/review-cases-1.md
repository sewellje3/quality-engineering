# Adversarial review — REQ-012 Test cases — test cases, round 1
Verdict: **NOT READY** — 0 Blocker · 3 Major · 5 Minor

Inputs: `req-r3.txt`, `ticket.md`, `REQ-012.cases.json` (62 cases), `REQ-012.coverage.md`, both pairwise
models (`pairwise.mjs --check`: both up to date). AC3 and AC6 are "Moved to" lines and need no cases.

## Findings
### C1 [Major] [Oracle] TC-006 — "'' is stored as null for custom_preconds"
**Problem:** REQ-012 says empty is stored as null only for `custom_steps`, `custom_expected` (AC1) and a
step's `expected` (AC2). For `custom_preconds` it says only "(text or null)" (AC10). The empty-to-null rule
comes from the ticket's **unconfirmed** Minor assumption ("text fields ... empty stored as null"), so this
expected result is not from the requirement (TP §4.5, §6.3).
**Failure mode:** A developer stores `''`. TC-006 then fails, and nobody knows whether the code or the test
is wrong. The rule also changes AC7: on create the changes are "the fields whose stored value is not
null", so a stored `''` would add a `custom_preconds` change to the create history (TC-010, TC-051).
**Fix (author, requirement):** in the Fields paragraph, after `custom_preconds` (preconditions), add
`(empty or absent is stored as null)`, and confirm the assumption in the ticket. Until then, take
`custom_preconds` out of TC-006's last Then line.
**Human question:** Is an empty `custom_preconds` stored as null? (recommended: yes, like AC1)

### C2 [Major] [Coverage] AC7, AC10 — "on update the changes are the fields whose value differs"; "updated_on ... changes only when update_case changes a field"
**Problem:** Only one no-change case uses a plain scalar (TC-044: the same title). TC-047 covers one more:
the estimate string sent back exactly as `get_case` returned it. No case sends a value that differs in
form but is equal after normalisation, and none sends a list equal to the stored one. Change detection
has to compare the normalised values, and the steps by deep equality.
**Failure mode:** The code compares the raw input `"90m"` with the stored `"1h 30m"`, or compares the
steps arrays by reference. Every Edit save then writes a history entry and bumps `updated_on` even
though nothing changed. No case catches it.
**Fix:** add an L3 case.
```json
{ "key": "REQ-012-TC-062", "title": "An update whose values equal the stored ones after normalisation adds no history entry",
  "persona": "PER-003", "layer": "L3", "risk": "Standard", "refs": ["REQ-012", "REQ-012.AC7", "REQ-012.AC10"],
  "technique": ["Equivalence", "Error guessing"],
  "why_layer": "Comparing the sent values with the stored ones happens in the wired handler; L1 TC-010 has only a plain scalar.",
  "scenario": { "given": ["PER-003 Tester signed in; a fresh database per row; at clock 1000 Steps case C2 with estimate \"1h 30m\", refs \"REQ-1, REQ-2\", steps [{content \"A\", expected null}] and 1 history entry; clock 2000"],
    "when": "update_case/{C2} is sent with the row's body: { \"estimate\": \"90m\" } · { \"refs\": \" REQ-1 ,REQ-2,REQ-1\" } · { \"custom_steps_separated\": [ { \"content\": \"A\" } ] }",
    "then": ["200; get_history_for_case C2 still has size 1", "updated_on is still 1000"] },
  "automation": "planned", "status": "draft", "tcm_id": null }
```

### C3 [Major] [Coverage] AC10 — "only a sent field changes"; AC5 — "null, absent or empty = none"
**Problem:** No case clears a field with `update_case`. The REQ defines the result: an estimate sent as
null or `""` means none, and an absent one stays unchanged. A PATCH that mixes up null and absent is a
classic defect.
**Failure mode:** `{ "estimate": null }` is treated as absent, so the user cannot clear the estimate, or
the history records no change.
**Fix:** add an L3 case.
```json
{ "key": "REQ-012-TC-063", "title": "update_case with null or empty clears a field and records the change",
  "persona": "PER-003", "layer": "L3", "risk": "Standard", "refs": ["REQ-012", "REQ-012.AC5", "REQ-012.AC7", "REQ-012.AC10"],
  "technique": ["Equivalence"],
  "why_layer": "Telling a null field from an absent one happens in the wired update handler; only the API shows it.",
  "scenario": { "given": ["PER-003 Tester signed in; a fresh database per row; Text case C1 with estimate \"5m\", refs \"REQ-1\" and custom_steps \"Open\""],
    "when": "update_case/{C1} is sent with the row's body: { \"estimate\": null } · { \"estimate\": \"\" } · { \"refs\": \" , \" } · { \"custom_steps\": \"\" }",
    "then": ["200 and get_case has that field null; the other fields are unchanged",
             "the newest history entry has exactly one change for that field with new null (estimate: { old \"5m\", new null })"] },
  "automation": "planned", "status": "draft", "tcm_id": null }
```

## Minor
- **m1 [Order] TC-009.** The rows do not say whether they are `add_case` or `update_case`. That matters:
  on update, `template_id` 3 differs from the case's own template, so "Template can not be changed here."
  wins over "Template must be one of 1, 2." (AC10: "this check comes right after the extra-field check").
  **Fix:** add "(add)" to the rows "blank title + template 3" and "template 3 + priority 5", "(update of a
  Text case)" to the first two rows, and one row: "update of a Text case with template_id 3 + blank title"
  → "Template can not be changed here.".
- **m2 [Requirement gap] AC5/AC2.** No message is stated for a non-string `refs`, `custom_preconds`,
  `custom_steps` or step `content`, or for a `custom_steps_separated` that is not an array (`"x"`, null on
  Steps). The cases rightly invent none, so these inputs are untested. **Fix (author):** add to AC5
  "`refs` and the text fields that are not a string or null → `<Field> must be text.`;
  `custom_steps_separated` that is not a list of objects → `Steps must be a list.`", or state the
  existing message that applies.
- **m3 [Pairwise] TC-057.** For `target_id` unknown, `project` cannot take effect: 999999 belongs to no
  project. That makes the two parameters dependent (TP §4.1), so the "completed + unknown" rows prove
  nothing about the order IDs → state. **Fix:** add a model note: "project is irrelevant when target_id is
  unknown; IDs-before-state is structural (the state needs the ID); the rows stay for the triple
  coverage of role × route × project".
- **m4 [Coverage] REQ-010-TC-030 (carried) vs AC13 "any refused request do not".** The case has only a
  400 body refusal. **Fix:** add two rows: "PER-004 Viewer `update_case/{C1}` { title: 'X' } (403) →
  still 1000", and "PER-003 `update_case` on a case of a completed project 'Done' (read-only 400) → Done's
  `last_activity_on` unchanged". Otherwise the carried case is correct: key kept, one request per row,
  and the no-change row matches AC13 and REQ-010.AC6.
- **m5 [Execution] TC-055, TC-061.** TC-055 sends its two saves one after the other, so it tests the
  partial update, not "concurrent saves". **Fix:** add a row that sends `{ "title": "Sign in" }` (Tester)
  and `{ "type_id": 2 }` (Lead) at the same time (`Promise.all`); both fields persist and there are 2
  entries. TC-061 S3's expected "Step controls are shown" and S7's "one history row by the Tester" are not
  literal. **Fix:** S3: "step-add is shown; case-steps-input and case-expected-input are not". S7: "one
  case-history-row whose case-history-user is PER-003's display name".

## Checked and sound
- Every live AC (1, 2, 4, 5, 7–14) has a case at the lowest layer that holds up, and the split is
  pyramid-shaped (L1 32 · L2 3 · L3 26 · L4 1). TC-061 is on J2 and needs human approval as a new L4 case.
- Messages, testids and orders match the REQ text: the 403 and forbidden-page texts match REQ-002;
  TC-049's tree order matches REQ-011.AC6 (depth first); and TC-011's timestamp works out
  (1765274400 = 2025-12-09 10:00 UTC → 12:00 in UTC+2).
- Estimate boundaries are covered on both sides (1000h / 3600000s / 1000h 1s / 3600001s); so are title
  250/251 after trimming, steps 0/100/101 and refs 250/251.
- Pairwise: TC-037 is 2-way, Standard, with correct template-content constraints. TC-057 is 3-way, High,
  and its outcome constraints follow the order role → IDs → state. Rows are tool-generated, and the
  negative cases sit outside the rows (TC-038, one invalid value per row).
- TC-041's retire flag and TC-042 staying are correct. No duplicate at the same layer was found.

## Questions only a human can answer
1. C1: is an empty `custom_preconds` stored as null? (recommended: yes)
2. TC-027 and TC-060 are tagged High (security: stored XSS), but bindings §4 limits High security to
   REQ-001–006. Confirm the tier (a tier change needs a human, bindings §7), or set them to Standard.
3. Approve the new L4 case TC-061 on J2.
