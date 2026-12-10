# Adversarial review — REQ-013 Search & filter — round 2
Verdict: **NOT READY** — 0 Blocker · 2 Major · 4 Minor · risk 2×3 = 6 (Standard)

## Previous findings
- B1 resolved (AC4, Q1 A) · B2 resolved (AC5, Q2 A) · M1 resolved · M2 resolved (AC3, Q3/Q4 A) · M3 resolved
- M4 resolved: `case-back` is the author's open question, and I accept option A below · M5 resolved (AC6)
- m1, m2, m3 and m4 resolved

## Major Assumptions: judgement
- `subtree_section_id`, which ANDs with `section_id`: **sound**. TestRail has no subtree param, so a new name is right.
- REQ-012-style 400 messages for bad values, with the ID message only for `subtree_section_id`: **sound**. The ID message stays for IDs, and the value messages match REQ-012.
- URL uses the API names, an invalid value is ignored per filter, text applies on Enter or after 300 ms: **sound**. See M7 and the test note.
- Refs match on the whole stored string, so "1, A" matches "A-1, A-10": **sound**. It follows from Q3, and the false hit is harmless.
- Simple Unicode folding, no normalisation, wildcards literal, not SQLite `LIKE`: **sound**. The oracle needs one more line (n2).

## New findings
### M6 [Major] [Errors] AC7 — "apply on Enter or 300 ms after the last keystroke"
**Problem:** Typing, Enter, a select change or a section click can each start a new fetch while an earlier one,
or its page 7 of 20, is still in flight. Nothing says which response wins.
**Failure mode:** A slow earlier response arrives last and shows results and a `cases-count` for filters that are no longer set.
This is a classic intermittent defect and a flaky-test source (TP §2.7).
**Fix:** `A change of any filter abandons the pages still being fetched for earlier values; only the responses for the current
values are shown, and cases-count is the total of the current values.`

### M7 [Major] [Inputs] AC3 "at most 250 characters" — no UI oracle
**Problem:** AC5 gives the API 400 for 251 characters, but AC1 and AC2 do not say what the UI does. It could cap the input
(maxlength), show an inline error, or send the request and show `cases-error` "Could not load test cases.".
The AC7 "ignored" rule covers URLs only. The 250/251 boundary therefore has no expected UI result (TP §4.5).
**Fix:** `filter-refs and case-search accept at most 250 characters (maxlength="250"; longer pasted text is cut to 250).`
Or name an inline message with a testid.

### n1 [Minor] [Inputs] AC5 "a param sent twice"
The text gives a message only for the three ID lists. Say what `refs`, `filter` or `subtree_section_id` sent twice returns.
Suggested fix: the first such param → 400 "Field <name> is sent more than once.", or the matching type message.

### n2 [Minor] [Clarity] AC3 "simple Unicode case folding"
Give the tester a concrete rule. `toLowerCase` differs from case folding for final sigma (ς/Σ) and for Turkish İ.
Fix: `compared after String.prototype.toLowerCase() of both sides`, or name the CaseFolding.txt simple ("C"+"S") mapping, then add one example each for ς and İ.

### n3 [Minor] [NFR] AC6 "finishes … in under 1 s"
Say where the clock starts. If it starts at a keystroke, the 300 ms debounce uses 30% of the budget.
Fix: `measured from Enter or the select change to the list or "No test cases match." being shown`.

### n4 [Minor] [Inputs] AC5 "An empty value (`priority_id=`) = not set" vs "entries trimmed … empty … invalid"
It is unclear whether `priority_id=%20` (blank after trimming) is "not set" or a 400. Fix: `a value that is empty after trimming = not set; an empty entry inside a list (1,,2) → 400`.

## Human questions
**Q5. Should `case-back` return to the filtered list?** AC7 says "`case-back` is not changed by this REQ (REQ-012.AC11): it returns to the section list without filters."
A Lead who filters, opens a case and then clicks `case-back` loses the filters. The browser Back button keeps them.
- A: leave it as written. Back restores the filters, `case-back` does not.
- B: change REQ-012.AC11 so that `case-back` returns to the previous list URL. REQ-012 would need a new sign-off.

Recommended: **A** for v1. It leaves signed-off REQ-012 unchanged and Back covers the flow. Revisit if users complain.

**Q6. Should the REQ-021 run-case picker reuse these filters?** It is listed as out of scope here.
- A: REQ-021 reuses the AC5 params in its own refinement round.
- B: add a picker AC to REQ-013 now.

Recommended: **A**. It keeps this story to one PR.

## Test-design notes (delta)
- In browser-run and component cases, apply text with **Enter** and wait on `cases-loading` disappearing or on `cases-count` text. Never wait out the 300 ms (TP §6.3, no sleeps).
- Matching cannot use SQLite `LIKE`, so the matcher is pure code at L1. L3 covers the `get_cases` params, the check order, paging and `_links.next`.
- New classes:
  - AC5 check order: `subtree_section_id` first, then priority, type, automation, refs, filter.
  - Param sent twice.
  - Blank after trimming.
  - Stale response (M6), tested with a delayed stub at the component level.
