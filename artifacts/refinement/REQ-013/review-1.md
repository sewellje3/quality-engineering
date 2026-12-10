# Adversarial review — REQ-013 Search & filter — round 1
Verdict: **NOT READY** — 2 Blocker · 5 Major · 4 Minor · risk 2×3 = 6 (Standard tier)

Risk: impact 2 (a wrong filter hides cases from a Lead building a run or a Tester looking up a case, but no data is lost)
× likelihood 3 (SQL `LIKE` wildcards, Unicode case, pagination and the scope clash below are classic defect sources).

## Findings
### B1 [Blocker] [State] AC1 — "Filter cases by section (incl. children)"
**Problem:** REQ-012.AC11 (signed off) says the page "lists the cases directly in the selected section, not in its
subsections", and there is always a selected section (`?section_id`, else the first one in tree order). AC1 adds a
section filter that includes children, and AC3 adds search with no scope at all. The text does not say whether the
section filter is the selected section or a separate control, or whether search covers the selected section, its
subtree or the whole project. `get_cases?section_id` returns only "cases directly in that section". It has no subtree option.
**Failure mode:** a user searches `C12` while section A is selected and C12 is in section B, so they get "No test cases match"
for a case that exists. Developer and tester will each pick a different scope.
**Fix (once the human answers Q1):** `- AC4 Scope. With no filter and no search the list is REQ-012.AC11 (direct cases of
the selected section). When any filter or search is set, the list shows the matching cases of <scope per Q1>, in
REQ-012.AC10 order. Each row then also shows its section name (data-testid="case-section"). Clearing every filter
returns to REQ-012.AC11.`
**Human question:** Q1 below.

### B2 [Blocker] [Parity] AC1–AC3 — filters are UI-only or `get_cases` query params
**Problem:** No AC says where filtering happens. This choice decides pagination, NFR-1, API validation messages and
whether L3 tests exist at all. REQ-030 says the API is a "TestRail-compatible subset", and TestRail's `get_cases` takes
`priority_id`, `type_id`, `refs` and `filter` (title).
**Failure mode:** UI-only means the UI fetches 20 pages of 250 for 5,000 cases on each change, which puts NFR-1 at risk.
Server-side with no stated contract means invalid values (`priority_id=9`, `abc`) get unspecified responses.
**Fix (if Q2 = A):** `- AC5 get_cases/{project_id} accepts optional query params priority_id, type_id,
custom_automation_type (each a comma list of the REQ-012 Fields IDs), refs, filter (search text) and <subtree param per Q1>.
They combine with AND and are applied before offset/limit. A value outside the Fields IDs or not an integer → 400
"Field :<name> is not a valid ID."; filter or refs over 250 characters → 400 "<Name> must be at most 250 characters."`
**Human question:** Q2 below.

### M1 [Major] [Inputs] AC1 — "priority, type, automation status"
**Problem:** The AC does not say whether each filter is single- or multi-select, what the "any" default is, or which labels are used.
Without that the parameter classes cannot be listed (TP §4.4).
**Fix:** `Priority, Type and Automation are multi-selects (data-testid="filter-priority", "filter-type",
"filter-automation") with the REQ-012 Fields labels. None selected = no filter. Several values of one filter combine with OR, and different filters with AND.`

### M2 [Major] [Inputs] AC1 "refs text", AC3 "title and ID (`C12` or `12`)"
**Problem:** The text does not settle these points:
- whether matching is substring or exact entry;
- whether case matters;
- trimming;
- whether `12` also matches titles that contain "12";
- whether `12` matches C120 (prefix);
- invalid inputs: `C0`, `C-1`, `Cabc`, `c12`;
- `%`, `_` and `\` (SQLite `LIKE` wildcards);
- non-ASCII case (SQLite `LIKE` folds ASCII only).

Stored refs are "A-1, A-10", so a substring search for `A-1` hits both.
**Failure mode:** searching for `100%` matches every title, and `É` does not find `é`.
**Fix (once Q3 and Q4 are answered):** `Search and refs text are trimmed; empty = no filter. Title and refs match as case-insensitive substrings
(Unicode case folding); % _ \ match literally. Search text of the form C<n>, c<n> or <n> (n a positive integer) also
matches the case whose id equals n exactly (not a prefix): the result is title matches OR that case.`

### M3 [Major] [Outputs] AC2 — "result count is shown; empty result shows 'No test cases match'"
**Problem:** The text does not give the count's wording, whether it is the total across all pages or the rows on one page,
whether it shows when no filter is set, or any testids. It does not say which empty message wins when the section is empty
and a filter is set ("No cases in this section." from REQ-012.AC11 or "No test cases match"). No testid is given for any
control, so browser-run cases cannot be literal.
**Fix:** `A count "<n> cases" (data-testid="cases-count", "1 case" for one) shows the total matching cases across all pages.
With a filter or search set and no match: "No test cases match." (data-testid="cases-no-match"), not cases-empty.
Search input data-testid="case-search", filter-refs "filter-refs", "filter-clear" clears all filters.`

### M4 [Major] [State] (missing) — URL state, trigger and reload
**Problem:** The text does not say whether filters are kept in the URL (REQ-012.AC11 keeps `section_id` there), whether
they survive reload and Back, whether selecting another section clears them, or when the search runs (each keystroke or Enter).
It also does not say what a bad value in the URL does (`?priority_id=9`).
**Failure mode:** the user filters, opens a case, then uses `case-back` or Back and the filters are gone. Tests are flaky
because of a debounce (TP §6.3: no sleeps).
**Fix:** `Filters and search are kept in the URL query (same names as AC5). Reload and Back restore them, and clicking a
section-name keeps them. The search runs on Enter or after typing stops, and the list shows data-testid="cases-loading"
until results arrive. A URL value that is not valid is ignored (treated as no filter).`

### M5 [Major] [NFR] NFR-1 and pagination (REQ-030.AC3)
**Problem:** The text does not say whether `size` and `_links.next` carry the filter, and it gives no NFR-1 case for search.
The worst case is a filter that matches all 5,000 cases, or a `%`-style substring scan over them.
**Fix:** `With filters, get_cases pages over the matching cases only and _links.next keeps the filter params. The filtered
list (5,000 cases, filter matching all; and search matching none) renders within NFR-1 (< 1 s).`

### m1 [Minor] [Roles] Permissions and completed projects
REQ-002 says REQ-013 has no permission AC. That is right for a read feature only if no new route is added: filters
are params of `get_cases` (`view`, already in the registry). Say so: `Search and filter need only view (every role,
PER-ids incl. Viewer), add no route, and work the same in a completed project (EPIC-B intro *Read-only*).`

### m2 [Minor] [Consistency] Use the REQ-012 field names
"type", "automation status" and "refs text" should name `type_id`, `custom_automation_type` (None/Planned/Automated) and `refs`.

### m3 [Minor] [Clarity] Cite EPIC-B intro *Repository page*
The epic Decisions log (REQ-011 round 1) asked REQ-013 to cite *Repository page*. The page and route are not named.

### m4 [Minor] [Clarity] Out of scope
Add an Out of scope line so nobody builds these: sort, saved filters, search inside steps, preconditions or expected
results, filters on estimate, template or dates.

## Missing acceptance criteria (proposed)
AC4 scope (B1), AC5 API params (B2), M1 controls, M3 count and testids, M4 URL state, M5 pagination and NFR-1.

## Test-design notes
| Parameter | Classes | Boundaries |
|---|---|---|
| scope (Q1) | leaf section · parent with children · deep (50) · whole project · empty section | 0 cases, 251 cases (2nd page) |
| priority / type / automation | none · one value · several · all · invalid (9, abc) | first/last ID |
| refs | empty · whitespace · exact entry · substring of a longer entry (A-1 vs A-10) · other case · `%` `_` · no match · 251 chars | 250/251 |
| search | title substring · other case · non-ASCII case · `C12` · `c12` · `12` · `120` vs 12 · `C0` · `Cabc` · `%` · 251 chars | ID 1, max ID |

- Personas: every role. Viewer (read-only) and Tester are enough. Use the PER IDs from personas/tcm-personas.md.
- Layers:
  - L1: search-text parser (`C12` → id 12) and the refs/title matcher, in core.
  - L2: SQLite query with `LIKE` escaping and Unicode case.
  - L3: `get_cases` params, validation, paging and `_links.next` (if Q2 = A).
  - UI: component tests plus Chrome-run cases. No J1–J5 journey covers search, so an L4 case needs human approval.
- Pairwise: yes, 2-way over priority × type × automation × refs × search × scope.
  - Constraint: a single ID search ignores scope only if Q1 says so.
  - Negative values go outside the rows, one at a time.

## Out-of-scope suggestions
- Highlight the matched text. Keyboard shortcut to focus search.

## What is solid
The AC is short and in TestRail terms: filters combine with AND, there is a named empty message, and ID search accepts both `C12` and `12`.
Keep the AND rule and the dual ID form.
