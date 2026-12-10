# Coverage review — REQ-014 Template switch — cases round 1
Verdict: **NOT READY** — 0 Blocker · 3 Major · 5 Minor · tier High (Q4), 3-way

Scope: `artifacts/cases/REQ-014.cases.json` (25 cases), `REQ-014.coverage.md`, pairwise TC-014/TC-025,
REQ-012 case changes (TC-011, 017, 041 retired, 042) against the edited REQ-012 AC3/AC7/AC10/AC14.

## Checks run
- `pairwise.mjs --check`: both `REQ-014-TC-014.pairs.json` and `REQ-014-TC-025.pairs.json` up to date, exit 0.
  TC-014 model: 5 parameters, constraints sound (0 steps forces all_null/plain; 1 step excludes last_null).
  TC-025: 4×2×2 = 16, exhaustive, outcome order 403 → read-only → length → 200 matches REQ-012.AC9 and REQ-014.AC4.
- `ready-check REQ-014 --report`: every AC1–AC8 has a live case; no case-schema errors. Fails only on
  non-case items: 4 unticked Major Assumptions, no sign-off, and **ticket status "missing"**: `ticket.md`
  starts with a UTF-8 BOM and uses CRLF, so the front matter (`status: in-review`) is not parsed. Fix the
  encoding before `--signoff`, or it may fail to write the status. (REQ-012 report: text and cases hashes
  changed since sign-off, as expected.)

## Findings
### F1 [Major] [Boundary/Order] AC3 + AC4 — merged length of the *edited* list is never tested
**Quote:** AC3 "applies the step edits first … then merges the resulting list"; AC4 "If the merged `custom_steps` is over 10,000".
**Problem:** TC-004 is a pure function; TC-018 and TC-025 build the long text only from *stored* steps.
TC-014 sends edited lists but all stay short.
**Failure mode:** server checks the length of the stored list's merge (or skips the check on the edit
path); a sent list merging to 10,001 is stored, or a long stored list blocks a valid shortened edit.
**Fix:** add two rows to TC-018: stored 2 short steps + `custom_steps_separated` whose merge is 10,001
→ 400 "Steps must be at most 10,000 characters.", case still Steps with the 2 stored steps, no history;
stored steps whose merge is 10,001 + sent list of 1 short step → 200, `custom_steps` "1. <content>".

### F2 [Major] [State] AC7 — stale *switch with step edits* on a case already Text
**Quote:** AC7 "A request with `custom_steps_separated` for a case that is a Text case at write time … → **400**".
**Problem:** TC-023 sends only `custom_steps_separated`. The realistic race for this story is two users
switching, the second with edits: `{ template_id: 1, custom_steps_separated: [...] }` on a stored Text case.
**Failure mode:** the `template_id` 1 exemption is evaluated before the write-time template check, so
the second request re-merges its list over the first user's Text fields (silent overwrite, a second history entry).
**Fix:** add a row to TC-023: after PER-002's switch, PER-003 sends `{ "template_id": 1,
"custom_steps_separated": [ { "content": "A" } ] }` → 400 "custom_steps_separated is not used by the
Text template.", `custom_steps`/`custom_expected` still PER-002's merge, no new history entry.

### F3 [Major] [Boundary] AC4 — `custom_expected` at exactly 10,000 is never shown valid
**Quote:** AC4 "else if the merged `custom_expected` is over 10,000".
**Problem:** TC-004 and TC-018 have Steps 10,000 (valid) and 10,001, but Expected Result only at 10,001.
Both sides of each boundary are required (TP §4.4, skill coverage rule).
**Failure mode:** `>=` on the second field only (separate code path, separate message) passes every case.
**Fix:** TC-004 row: merged `custom_expected` exactly 10,000 (with one "\n"), `custom_steps` short → valid.
Optional same row in TC-018 → 200.

### m1 [Minor] TC-041 retirement — switch body with an invalid non-step field
TC-041 was the only case with `{ template_id: 1, title: "" }`; its meaning flipped and nothing replaces it.
Fix: TC-019 row `{ "template_id": 1, "title": "" }` → 400 "Title is required.", C2 still Steps with its steps, no history.

### m2 [Minor] Assumption 4 — `template_id` 3 on a Text case
TC-021 covers 3 on a Steps case only. Fix: second row in TC-021, Text case C1 `{ "template_id": 3 }` → 400 "Template can not be changed here.".

### m3 [Minor] AC1 — dialog count is "the steps in the form now", but form = stored in TC-005
Fix: TC-005 row with stored 2 steps and one row added via `step-add` (and one with a row removed) → "(3)" / "(1)".

### m4 [Minor] AC5 — "can not be undone" not tested on a *switched* case; TC-025 403 body not exact
Fix: TC-022 (or TC-013 follow-up) row: switch C2, then `{ "template_id": 2 }` → 400 "Template can not be
changed here.". TC-025 expect_403: write `{ "error": "You are not allowed to perform this action." }` literally (REQ-002.AC2), not "per REQ-002.AC2".

### m5 [Minor] TC-012 — no "0 steps" row for the AC7 empty-list switch
Fix: row `custom_steps_separated [] → null` → "Step list: 0 steps → (none)" (REQ-012.AC7 "0 steps").

## REQ-012 case changes
- TC-041 retired with `status: retired`, key kept, reason recorded (owner Q3): correct. Its
  template-change-before-title wiring moved to TC-042 (`{ template_id: 2, title: "" }` on a Text case): correct
  for REQ-012.AC5 order. Remaining gap from the retirement is m1 only.
- TC-017 Edit rows match REQ-012.AC14 as edited (Steps: select offers Text; Text: text "Text", no `case-template-input`).
- TC-011 "Step list" label and "1 step → 0 steps" match REQ-012.AC7 and REQ-014.AC5.
- Coverage table and layer split updated (64 live, L3 27). No issue.

## Test-design notes (gaps only)
| Parameter | Classes not yet hit | Where |
|---|---|---|
| merged length source | stored-long/edit-short, stored-short/edit-long | F1, TC-018 |
| stored template at write time × body | Text × {template_id 1 + list} | F2, TC-023 |
| custom_expected length | 10,000 | F3, TC-004 |

Deferred and acceptable: run snapshots (AC5, *Cascade and history*) to REQ-021, as in REQ-012; dialog keyboard (NFR-2).

## What is solid
Exact merge strings from the REQ example, verbatim copy and skipped numbering at L1; TC-015 pins
"old = stored list" with edits and title in Fields order; TC-025 proves read-only before length at L3;
no L4, pyramid sound, no duplication with REQ-012-TC-042/017.
