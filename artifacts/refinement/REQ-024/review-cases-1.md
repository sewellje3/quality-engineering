# Coverage review: REQ-024 test cases, round 1
Verdict: **NOT READY**: 0 Blocker · 3 Major · 5 Minor (24 cases, all L1)

The three Majors are fixed by extending existing cases. No requirement change is needed.

## Findings

### C1 [Major] [Coverage] TC-008, TC-010, TC-012: no case shows a hidden tick surviving "Clear filters"
**Quote:** AC3 "a ticked case that a filter hides stays ticked ... and showing it again shows it ticked".
**Problem:** TC-008 clears the filters with nothing ticked. TC-012 clears them, but its hidden tick (C3) belongs to a
deleted case and is expected to go. TC-010 shows a hidden tick again only through another filter.
**Failure mode:** the page removes ticks against the list it still holds, the old filtered one, when the filters are
cleared, or against a late answer for the old filter. Every hidden tick is lost without a message and the run lacks
those cases. All 24 cases pass, because TC-012 expects C3 to go.
**Fix:**
- TC-008 Given: add "C1 and C3 ticked before the filters were set". Then: add "C1 and C3 are ticked, C2 is not, and
  run-selected-count reads \"2 selected\"".
- TC-019: add a row with C1 and C3 ticked: "sign" sent and held back, then "Clear filters" answered with C1, C2 and C3,
  then "sign" answers 200 with C1 and C2. Then: all three cases listed, no cases-count, C1 and C3 ticked, "2 selected".
  This row needs its own When/Then text, or its own case.

### C2 [Major] [Coverage] TC-011, TC-013, TC-014, TC-016, TC-017: the pending and failed states are checked only with a filter set
**Quote:** AC4 "each filter change and each click on "Clear filters" sends a new request, also when no filter is set ...
neither state disables `run-save`".
**Problem:** the pending and failed rows of TC-011, 013 and 014 all have a filter. TC-016 row 3 has a failed unfiltered
reload, but only as a Given. TC-017 checks only the loaded result.
**Failure mode:** the page tells the first load from later ones by "no filter set". A pending or failed "Clear filters"
load then disables `run-save` (the shipped page disables it while the list is not loaded) and shows `run-load-error`.
Or the reload runs in the background: the old list stays, with no `cases-loading`. No case fails.
**Fix:**
- TC-013: make the action a row: select Priority High · "Clear filters" with search "sign" applied · "Clear filters"
  with no filter set. State the control values and the count before the action per row. Every row: `cases-loading`, no
  checkbox, "2 selected", `run-save` enabled.
- TC-014: add the rows "Clear filters" with no filter set, get_cases 500 · the same, page 1 returns 250 cases and page 2
  returns 500. Then: `cases-error`, no `run-load-error`, "2 selected" (no tick removed), `run-save` enabled. Limit
  "filter-section is on A" to the Section A rows.
- TC-011: add the rows "unfiltered reload still loading" and "unfiltered reload failed with 500".

### C3 [Major] [Coverage] TC-006, TC-007: what counts as a filter being "set" is not tested
**Quote:** TC-006 and TC-007 "a filter is applied".
**Problem:** headings, `cases-count` and tick removal all depend on "set" (REQ-013: "a value after trimming"). The cases do
not say which filter is used, and none covers blank text or removing the last value by hand.
**Failure mode:** (a) Automation status None has ID 0 and is read as not set: no count, and headings for every section.
(b) Three spaces and Enter count as set: "3 cases" shows and heading C goes. (c) Deselecting the last value keeps the count
and trimmed headings, because only "Clear filters" resets them.
**Fix:** add one L1 case, "The checklist is filtered exactly when one of the six filters has a value", technique
Equivalence. Rows:
- set: Priority High · Type Smoke · Automation status None · Section B · Refs "A-1" + Enter · search "reset" + Enter, each
  alone, with get_cases returning C3. Then: `cases-count` "1 case", heading B only, and the request has only that param
  (`custom_automation_type=0` for None).
- not set: "   " + Enter in case-search · "   " + Enter in filter-refs · Priority High selected, then deselected. Then: no
  `cases-count`, headings A, A1, A2, B, C; any request sent has no filter param.

### Minor
- **C4 TC-021:** text triggers are checked only on `case-search`, and Enter only at 0 ms, so a second request 300 ms after
  Enter passes. Fix: add filter-refs rows (Enter, 299 ms, 300 ms) and "row 2: no further request after 300 ms".
- **C5 TC-008 or TC-021:** no case clears text that is still waiting. A timer left running would filter again under an
  empty box. Fix: add a row: type "sign", click "Clear filters" within 300 ms, wait 300 ms: the box is empty, one
  request without filter params, none with `filter=sign`.
- **C6 TC-018:** only get_cases is ever held back. Fix: add the row "get_cases has answered 200, get_sections is held
  back": `cases-loading` stays, no checkbox, and the options are unchanged.
- **C7 TC-014:** AC4 says "any status other than 401", but 403 has no row, and the app gives 403 its own error type. Fix:
  add "get_cases 403" with the same Then.
- **C8 TC-024:** it can pass for the wrong reason: the controls are absent on any fresh page, because "All cases" is the
  default and get_cases waits for "Selected cases". Fix: add "every row: run-form and run-selection-specific are not in
  the DOM", so the controls can not be reached. The overlap with REQ-021-TC-012 is acceptable: AC7 needs a case here, and
  changing the signed-off one would need a new sign-off.

## Checked and accepted
- Every AC has a case. The allowed roles are in TC-002 (Admin) and the Lead cases; the forbidden ones in TC-024.
- L1 only is right: no route or rule changes, and REQ-013 proves the params at L3. No pairwise and no new L4 is right.
- Expected values match the text: the counts in TC-009, IDs 3,4 / 3 / 2 in TC-005, headings in TC-006.
- AC6 without a speed test follows the requirement (REQ-013-TC-035).

## What is solid
- TC-012 (filtered against unfiltered removal), TC-017 (request count against a cached answer), TC-019 (late error and
  late page 1) and TC-022 (Enter submits the form) target likely defects.
- The Weak spots note on `userEvent` in TC-022 should reach the developer.

## Needs a human
No new business question. Sign-off of REQ-024 after C1 to C3 are fixed.
