# Coverage review: REQ-023 test cases, round 1
Verdict: **NOT READY**: 0 Blocker · 2 Major · 4 Minor (29 cases, plus the REQ-021-TC-022 edit)

## Findings

### C1 [Major] [Coverage] TC-001: the "never a false 100%" rule is not checked for % complete
**Quote:** "the Passed percentage is, in order: 0, 1, 1, 1, 13, 2, 33, 67, 99, 99, 99, 100, 0".
**Problem:** *Figures* applies the 99% / 1% edges to every figure. The edge rows check only the Passed percentage
(and TC-009 the pass rate and Failed). % complete is only ever expected as 0, 63, 75 or an exact 100 (TC-002, 009,
012, 029).
**Failure mode:** % complete is a sum of three counts, computed with plain rounding. A run with 1 of 200 tests left
shows "100% complete" and a full bar, which the owner ruled out on 2026-12-29. All 29 cases still pass.
**Fix:** in TC-001 Then, add "for every row, pass rate and % complete equal the Passed percentage". Add one mixed row:
Passed 100, Failed 50, Blocked 49, Untested 1 → 99% complete.

### C2 [Major] [Coverage] TC-022, TC-024: *Test* order is not told apart from case ID order
**Quote:** TC-022 "cases A "Sign in", B "Sign out" and C "Reset", all in section "Login""; TC-024 "a run of 251 tests".
**Problem:** AC3 and AC5 need *Test* order: section tree order, then case ID. TC-022 has one section, and TC-024 does
not name its sections. TC-003 and TC-006 test the writers, which keep the order they are given.
**Failure mode:** the export query sorts by `case_id`. In a project with several sections the file's order differs
from the Run page, and no case fails.
**Fix:** in TC-024, put the 251 cases in two sections so that a case with a higher ID comes first in tree order (as
REQ-021-TC-022 does: C3, C4, C2, C1). Expect the `case_id` order of the file to equal that of `get_tests`.

### Minor
- **C3 TC-026:** T1 Failed, T2 Blocked and T4 Failed have no comment, so REQ-022.AC4 refuses them with 400 and the
  counts can not be reached. Fix: add `comment "x"` to the three.
- **C4 TC-005:** Blocked and Retest have no elapsed here, nor in TC-006 or TC-022, so a writer that always gives a
  skipped testcase time 0 passes. AC5 takes `time` from the latest result whatever its status. Fix: give Blocked
  elapsed "2m" and expect 120.
- **C5 TC-011:** "get_tests 500" does not cover a failure of page 2, where figures from the first 250 tests could be
  shown. Fix: add the row "get_tests page 1 200, page 2 500": no figures, no bar, `run-error`.
- **C6 TC-027:** with one test it proves only that a status and its comment match. AC6 covers the whole run. Fix: use
  two tests and commit one bulk request that changes both; the file shows both old or both new results.

## REQ-021-TC-022 edit
Correct. The five names match *Run*, `untested_count` 4 matches the 4 tests in the same case, and nothing else in the
file changed. No other REQ-021 or REQ-022 case lists the exact fields of a run. `ready-check REQ-021` now fails on the
changed cases, as expected, until the new sign-off.

## What is solid
- The expected values were recomputed and are right: percentages, epoch time, CSV cells and commas, JUnit totals.
- TC-021 has all 24 rows, stronger than 3-way; every row has an expected result, and no role or state is refused, per AC8.
- TC-013 (byte order mark kept on save) and TC-022 (same clock, renamed and deleted cases) target likely defects.
- The split is a pyramid (19, 1, 8, 1). The one L4 case is J5. The contrast claim in TC-010 is true (REQ-040.AC3 holds the pair, 5.67).
- The missing download check in TC-029 is a known limit, listed under Weak spots.

## Needs a human
- Sign-off of REQ-023, including the L4 case TC-029, once C1 and C2 are fixed, and the six Major assumptions in the
  ticket confirmed.
- New sign-off of REQ-021. There are no new business questions.
