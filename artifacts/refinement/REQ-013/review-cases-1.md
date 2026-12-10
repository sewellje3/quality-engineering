# Coverage review: REQ-013 Search & filter, cases round 1
Verdict: **NOT READY**: 0 Blocker · 7 Major · 5 Minor. Inputs: REQ-013 r3, ticket Decisions Q1–Q6, the confirmed assumptions, the orchestrator note, `REQ-013.cases.json` (36 cases), `REQ-013.coverage.md`, and the TC-027 model and pairs.

TC-027 oracle check: I recomputed all 15 rows from fixture F13 (AND of the set filters, scope, `toLowerCase` substring, ID 8 ∪ titles containing "c8", ordered by section P, Ch, Q and then id). **All 15 expected lists are correct.**

## Findings

### F1 [Major] [Oracle] TC-002, TC-026: the "é" row cannot fail
**Quote:** TC-002 `"é" → "Café É"`; TC-026 title `"Café É"`, filter `"é"`.
**Problem:** "Café" already contains a lowercase é, so a case-sensitive or ASCII-only matcher still matches. This is exactly the SQLite `LIKE`/`lower()` defect TC-026 says it guards against (TP §4.5, §7.1: the test must fail for the right reason).
**Fix:** TC-002 rows `"é" → "CAFÉ"` (match) and `"É" → "café"` (match). TC-026 title `"CAFÉ"` with filter `"é"` → returns "CAFÉ". The title must hold no lowercase é.

### F2 [Major] [Scope] AC4: no case proves the UI leaves `section_id` out once a filter is set
**Quote:** AC4 "With any filter set, the list shows the matching cases of the whole project"; AC5 "together with the existing `section_id` (direct cases) if both are sent" (AND).
**Problem:** The URL always holds `section_id` beside the filters (AC7). A UI that forwards it narrows the list to the direct cases of the selected section. The API ANDs as designed, so TC-027 passes, and TC-011, 016 and 021 never assert that `section_id` is absent.
**Fix:** new L1 case, PER-004: `Given ?section_id=<Ch>&filter=login (API mocked) · When the page renders · Then the get_cases request carries filter=login and no section_id`. Add a second row: choose P in filter-section → the request carries `subtree_section_id=<P>` and no `section_id`.

### F3 [Major] [URL] AC7: nothing checks that the controls write the URL
**Quote:** AC7 "The filters are kept in the URL query of the repository page under the API names of AC5 … beside `section_id`."
**Problem:** TC-019 and TC-020 go from URL to controls only. If choosing a filter never updates the query, a reload loses it, and every current case still passes.
**Fix:** new L1 case: `Given ?section_id=<P>, no filter · When High and Critical are chosen in filter-priority, Ch in filter-section and "login" + Enter in case-search · Then the URL query is section_id=<P>&priority_id=3,4&subtree_section_id=<Ch>&filter=login`. Use one row per control if one condition per test is wanted.

### F4 [Major] [Layer] AC5: "sent twice" is proven only at L1, against a multi-map
**Quote:** TC-007 Given "the filter-param validator … given the query as a multi-map".
**Problem:** The defect sits in the wiring. Express/qs turns `priority_id=1&priority_id=2` into `['1','2']`. `String()` of that is "1,2", a valid list, so the request gets 200 instead of 400. Calling `.split` on it throws a 500 instead. No L3 row sends a repeated list, `refs` or `filter` param; only `subtree_section_id` twice is covered (TC-031). TP §3.1: the risk is in talking to the parser.
**Fix:** add to TC-032 (L3) one row per param: `priority_id=1&priority_id=2` · `type_id=1&type_id=1` · `custom_automation_type=0&custom_automation_type=1` · `refs=a&refs=b` · `filter=a&filter=b` → 400 with the exact TC-007 messages.

### F5 [Major] [Paging] AC6: `_links.next` is checked for 2 of the 6 filter params
**Quote:** AC6 "`_links.next` carries every filter param"; TC-033 sends only `priority_id`, `filter`.
**Problem:** If the next link is built from a hard-coded list that drops `subtree_section_id`, `type_id`, `custom_automation_type` or `refs`, page 2 widens silently, and TC-033 still passes.
**Fix:** TC-033 When `get_cases/{Demo}?priority_id=3&type_id=1&custom_automation_type=0&refs=a-1&filter=login&subtree_section_id=<P>&limit=250`. Seed 251 cases that meet all six and 49 that each miss exactly one. Then: `_links.next` contains each of the six params with its value, plus offset=250 and limit=250; the followed link gives size 1 and `_links.next` null.

### F6 [Major] [Stale] AC7 M6: stale errors and Clear filters are not covered
**Quote:** AC7 "A change of any filter abandons the pages still being fetched …; only the responses for the current values are shown."
**Problem:** TC-022 and TC-023 hold back only successful responses. Two common defects pass them: a late **500** for the old values sets `cases-error` over good results (the catch handler does not check that the request is still current), and a late filtered page shows up after "Clear filters".
**Fix:** add to TC-022 two rows. Row 1: A (priority_id=3) answers 500 after B answers with 2 cases → the list shows B's 2 cases, cases-error is not rendered. Row 2: filter-clear is clicked while A is pending, then A answers with 7 → the REQ-012.AC11 list is shown, and neither cases-count nor A's rows are rendered.

### F7 [Major] [URL] AC7: an unknown or foreign `subtree_section_id` in the URL is not ignored by any case
**Quote:** AC7 "A URL value that AC5 would reject is ignored for that filter only"; TC-020 has only `subtree_section_id=abc`.
**Problem:** A UI that checks only "is an integer" sends `subtree_section_id=99999`. The API returns 400, and the page shows "Could not load test cases." instead of ignoring the value. A section that has been deleted, or that belongs to another project, behaves the same way.
**Fix:** TC-020 rows `?subtree_section_id=99999&priority_id=3` and `?subtree_section_id=<section of another project>&priority_id=3` → the request carries only priority_id=3, filter-section shows "All sections", and cases-error is not rendered. Add `?filter=a&filter=b&type_id=1` → only type_id=1.

## Minor
- **m1** TC-014 tests two conditions (loading while pending, then the error). Split it: TC-014a `cases-loading` while held; TC-014b 500 → alert text and the kept values (TP §6.3).
- **m2** TC-031's title says a repeated `subtree_section_id` gives the ID error "before the value checks". AC5 lists "`subtree_section_id` sent twice" *after* the list-value and refs/filter-twice checks, and no row tests that order. Retitle it ("… unknown, deleted, foreign or non-integer … before the value checks"). Add a row `subtree_section_id=<P>&subtree_section_id=<P>&priority_id=9` → "Priority must be one of 1, 2, 3, 4." per the AC5 text order.
- **m3** TC-001 lacks the `Number()`/`parseInt` traps. Add `"+12"`, `"1e1"`, `"0x0C"`, `"12.0"`, `"１２"` (fullwidth): each gives no ID ("digits only").
- **m4** Two steps cannot run as written. TC-021 row 4 ends at "advance 299 ms"; add "then 1 ms" to match its Then. TC-012 "mocked matching total 5000": `get_cases` has no total field, so state it as "20 mocked pages of 250 linked by `_links.next`".
- **m5** TC-026 (L2) leaves out the backslash. It is the usual `LIKE … ESCAPE '\'` character and the one most likely to break in SQL. Add a title `"path c:\tmp"` / `"c:tmp"` row with filter `"c:\tmp"` → returns only "path c:\tmp".

## Pairwise (TC-027)
The model is sound:
- Six independent parameters; scope is one parameter, so `section_id` and `subtree_section_id` cannot both be in a row; TC-030 covers them together.
- 2-way matches the Standard tier, and the rows are tool-generated with no constraints.
- **Dropping the no-match values is right.** A row whose expected result is empty cannot tell "filter works" from "returns nothing" (TP §4.5).
- Rows 6 and 12 do prove the ID match AND-ed with the other filters and the scope (C8 is excluded by priority and by scope).

Gap: TC-036 covers no-match for refs, filter and priority only. Optionally add `type_id` and `custom_automation_type` rows. Not a finding.

## NFR-1 browser timing (author's option A or B)
**Recommendation: A, accept for v1, recorded as a human Decision.** Reasons:
- L4 is limited to J1–J5 (bindings §2), and a timing assertion in a browser is a flake risk (TP §2.7).
- TC-035 bounds the server and TC-024 the paging logic.

The residual risk is real: rendering 5,000 rows in React, and the orchestrator's note to measure from the moment the debounce fires. No case covers either. Note in the Decision that REQ-021 (J3, which reuses these filters, Q6) is where a browser timing check would go, if one is wanted later. B needs a new journey, which is a human decision.

## What is solid
- The L1 parser, matcher and validator cases are exact. They use the AC5 messages and check order.
- Paging, stale-response and debounce cases use fake timers and held promises, not sleeps.
- The role × state matrix is exhaustive.
- The pyramid is a clean 25/1/10/0.
