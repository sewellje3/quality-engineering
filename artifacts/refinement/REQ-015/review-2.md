# Adversarial review — REQ-015 Copy and move cases — round 2
Verdict: **NOT READY** — 0 Blocker · 2 Major · 3 Minor · risk 3×2 = 6 (Standard; AC5/AC6 role rows High)

## Previous findings
- F1 resolved · F2 resolved · F3 resolved · F4 resolved · F5 resolved, but it introduced N1 · F6 resolved · F7 partly resolved (deviation, see N2) · F8 resolved · M1–M3 resolved

## Major assumptions (the ticket has 3 marked Major, not 4)
- Copying into the source's own section is allowed: **accepted** (fits *Names*: titles are not unique).
- The move entry stores IDs and the UI shows names at viewing time, with "(deleted section)": **accepted** for REQ-012.AC7's display rule (labels and names, never IDs). It does contradict REQ-012's "only" wording: see N1.
- A move where every case is already in the target leaves `last_activity_on` unchanged: **disputed → human**, see N2.

## Findings
### N1 [Major] [Consistency] AC2 vs signed-off REQ-012.AC10 and AC7
**Quote:** REQ-012.AC10: "`updated_on` … changes only when `update_case` changes a field". REQ-012.AC7: "`add_case`, and each `update_case` that changes at least one field, add one history entry".
**Problem:** REQ-015.AC1 and AC2 (owner decisions Q4/Q5) add two new sources of history entries (copy and move), and AC2 adds a new way for `updated_on` to change (a move). Both REQ-012 sentences are written as closed lists, and REQ-015's parenthesis "REQ-012.AC7 has none" doesn't override REQ-012.AC10's "only".
**Failure mode:** A developer or test-writer reading REQ-012 alone builds or asserts "move never touches updated_on" (an invariant the code may enforce). The two signed-off texts then give opposite oracles.
**Fix:** Make an orchestrator edit to REQ-012 (it needs re-sign-off, as with Q9 of REQ-012):
- AC10: `updated_on … changes only when update_case changes a field or a move changes the case's section (REQ-015.AC2)`
- AC7: append `Copy and move add entries as REQ-015.AC1 and AC2 define.`

Current REQ-012 cases are unaffected; none asserts anything about a move.

### N2 [Major] [Data] AC11: "a move in which every case is already in the target section … leave[s] it unchanged" (disputed → human)
**Problem:** Signed-off REQ-010.AC6 says last activity is set "on each case add or update, including copy and move". REQ-012.AC13 sets it even for "an `update_case` that changes nothing". The author's reason ("REQ-010.AC6 counts only add or update") skips the words "including copy and move", and the change departs from the REQ-012 precedent.
**Failure mode:** The REQ-010 oracle and the REQ-015 oracle disagree for the same request. That case is only reachable through the API, because the UI never offers the current section for Move.
**Fix (if Q1 = A):** `AC11 A successful copy or move sets the project's last_activity_on to now (REQ-010.AC6), also a move in which every case is already in the target section (as REQ-012.AC13 does for an update that changes nothing); a refused request leaves it unchanged.`
**Human question:** see Q1.

### N3 [Minor] [Outputs] AC7: "one option per section … showing the section's name"
Section names are unique only among siblings, so two "Login" options can look the same. Fix: `each option is indented by depth (data-depth, as REQ-011.AC7)`.

### N4 [Minor] [Errors] AC7: "A **400** keeps the dialog open"
Add how the dialog handles a 403 (for example, the user's role was changed to Viewer mid-session): `a 403 keeps the dialog and the ticks and shows the REQ-002 403 alert`.

### N5 [Minor] [State] AC12
AC12 covers concurrent deletes, but not a project being completed while a copy or move is in flight. Fix: `Completing the project (REQ-010.AC5) and copy or move are serialised; a request that commits after completion gets the Read-only error.`

## Human questions
- **Q1** (N2) REQ-015.AC11 says that a `move_cases_to_section` in which every case is already in the target section leaves the project's last activity unchanged. Signed-off REQ-010.AC6 says last activity is set on each case write "including copy and move", and REQ-012.AC13 sets it even for an update that changes nothing.
  - A: set it for every successful move, matching REQ-010.AC6 and REQ-012.AC13, with no sibling edit.
  - B: keep the author's text and edit REQ-010.AC6 to say "a move that changes a case's section" (needs REQ-010 re-sign-off).
  - *Recommended: A.*
- **Q2** (N1) May the orchestrator add the two one-line cross-references to signed-off REQ-012.AC7 and AC10, which needs REQ-012 re-sign-off? *Recommended: yes.* The alternative is a REQ-012 text that contradicts owner decisions Q4/Q5.

## Test-design notes (changes only)
- **New boundaries:** `case_ids` 0 / 1 / 250 / 251. A repeated ID. A non-integer entry ("5", 1.5, null). A non-object body.
- **AC10 order:** pairs of failures, one per adjacent step (role + bad section, section + bad body, body + bad entry, entry + foreign case, foreign case + completed project), at L3.
- **AC2 display:** "(deleted section)" and a renamed section (name at viewing time) are L1 formatter cases.
- **AC7 UI:** L1 component tests with a stubbed API: disabled states, dialog title count, Move excludes the current section, the "No other section to move to." empty state, Cancel keeps the ticks, the status line, the 400 alert and `readonly-alert`. No L4, because no journey covers this.
- **Pairwise (unchanged):** positive 2-way over operation × case_ids (1 / many / several sections) × target (other / own section) × template (Text / Steps with 0 / Steps with n). Role × state × operation is exhaustive.

## What is solid
AC8–AC12 give an exact oracle for each input class. AC10's six-step order matches REQ-012.AC9 and REQ-002. AC7 is fully addressable by testid.

## Round 2 fix check
Verdict: **READY**. 0 Blocker and 0 Major left; nothing new above Minor.
- N1 resolved: REQ-012.AC7 now has "Copy and move add entries as REQ-015.AC1 and AC2 define." and AC10 reads "changes only when `update_case` changes a field or a move changes the case's section (REQ-015.AC2)". These are cross-references only, with no other change to REQ-012, so REQ-012 needs re-sign-off. No REQ-012 case breaks. The cases that assert `updated_on` (unchanged on a no-op update, changed on a changing update, at ~lines 1321, 1330, 1351, 2049) and the history-diff case only exercise `update_case`/`add_case`, and none involves a move.
- N2 resolved per the owner's decision (Q1 A): AC11 sets last activity on every successful move, including a no-op move, and a refused request leaves it unchanged.
- N3 resolved: options carry `data-depth` and are indented. N4 resolved: a 403 keeps the dialog and the ticks and shows `forbidden-alert` (REQ-002 testid, confirmed). N5 resolved: AC12 serialises completion with copy and move.
- New text checked: nothing contradicts AC10's order or the epic *Read-only* rule.
