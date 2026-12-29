# Coverage review: REQ-022 test cases, round 1
Verdict: **NOT READY**: 0 Blocker · 3 Major · 5 Minor (49 cases, plus the REQ-042-TC-021 edit)

## Findings

### C1 [Major] [Permissions] TC-018: Viewer on the panel, data requests not checked
**Quote:** "Viewer, in all three states: the REQ-002.AC3 forbidden page, no result-save and no result-pass-next".
**Problem:** REQ-002.AC3 also says the page "sends none of its data requests", also for an ID that does not
exist, and leaves the proof for this page to REQ-022. Only TC-016 checks it, with `/tests/abc/execute`. No page
requests data for a malformed ID, so that row passes even when the role check comes after the load.
**Failure mode:** the panel loads `get_test` first and then shows the forbidden page (or "Not found" for ID 999)
to a Viewer. Every case still passes.
**Fix:** in TC-018 add "and no data request is sent" to the Viewer line. In TC-016 add the row `/tests/999/execute`
as PER-004: forbidden page, no data request.

### C2 [Major] [Coverage] TC-012: most snapshot fields are never checked
**Quote:** "(1) case-template reads "Steps", case-refs "-", and two case-step-row are shown".
**Problem:** AC13 shows "the other snapshot fields as the case page shows them (REQ-012.AC11, same data-testids)".
No case checks `case-priority`, `case-type`, `case-estimate`, `case-preconditions`, `case-automation` or
`case-step-content`. TC-021 only says "as on the Test page", so the panel has the same gap.
**Failure mode:** the tester executes a test whose preconditions are missing from the page, and no case fails.
**Fix:** give test 41 a value for each field and assert each one, for example priority "High", type "Smoke", estimate
"1h 30m", preconditions "Cart has one item", automation "Planned", and the content of both steps. Keep refs null for "-".
Give test 42 its own ID, title and section in Then: the first line now reads "C7" and "Checkout" for both rows.

### C3 [Major] [Atomicity] TC-032, TC-044, TC-047: bulk is all or nothing only for invalid input
**Problem:** AC12 and REQ-030.AC4 make bulk all or nothing, and AC3 requires one transaction. TC-044 has only
validation failures, which are found before any write. TC-032 injects a fault for one result only, and TC-047
races only a single result (AC15 also covers bulk).
**Failure mode:** the bulk route writes one transaction per entry. A database fault on entry 2, or a `close_run`
between entries, leaves half the batch stored. All 49 cases still pass.
**Fix:** TC-032: add the row "a bulk of two, the write of the second result fails": no result row, both tests
Untested, `last_activity_on` unchanged. TC-047: add the row "close_run, against a bulk of two": 400 closed-run
error, nothing stored.

### Minor
- **C4 TC-037, TC-047:** "PER-003 records Failed" and "another tester's Failed result" have no comment, so AC4 gives
  400, not the expected 200. Fix: add `comment "x"` to both.
- **C5 TC-011 layer:** REQ-002.AC10 calls the test that lists the app's registered routes L3, and the app has it in
  `apps/api/src/registry.int.test.ts`. "No request is needed" does not make it L1, since the app must be built.
  Fix: move it to L3 and correct the coverage table and split (L1 30, L3 16).
- **C6 TC-049:** the last step expects both tests "Passed", but its `check` only counts two `test-row`. A Run page
  showing stale statuses would pass the generated spec. Fix: add a check of `test-status` per row, or, if the ops can
  not address a row, list it under Weak spots.
- **C7 TC-036:** every value sent is already normalised, so a handler that stores the raw body passes. Fix: send
  "90m", " BUG-1 ,BUG-2" and " 1.2.0 ", and expect "1h 30m", "BUG-1, BUG-2" and "1.2.0".
- **C8 inexact data:** TC-013 checks `result-time` by format only; give a `created_on`, a time zone and the exact text.
  TC-017 and TC-018 do not say that the completed project's run is closed (as TC-033 does); without that, TC-018
  does not prove that the project message wins over the closed-run message.

## REQ-042-TC-021 edit
Correct. Both new rows match EPIC-C *Page titles and navigation* (title and breadcrumb parents), and nothing else in
the file changed. REQ-042 needs a new sign-off.

## What is solid
- The AC11 check order (TC-008, TC-041, TC-044), the Pass & Next table (TC-027, TC-029) and the default status (TC-010)
  match the requirement row by row.
- Both pairwise models are right: TC-033 has all 24 rows, TC-036 covers 131 of 131 pairs, and constraints are recorded.
- The split is pyramid-shaped, and both L4 cases belong to J4.

## Needs a human
- Sign-off of REQ-022, including the two new L4 cases (TC-048, TC-049), once C1 to C3 are fixed.
- New sign-off of REQ-042. There are no open business questions.
