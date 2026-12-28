# Epic pass — EPIC-C Execution — round 2 (delta)
Verdict: **NOT READY** — 0 Blocker · 5 Major (4 new, C6 carried) · 4 Minor
**REQ-021 on its own: NOT READY** — 0 Blocker · 2 Major (D1, D2), plus unconfirmed assumptions (Q1).

## Previous findings
- C1 resolved (milestones withdrawn) · C2 resolved · C3 resolved · C4 resolved · C5 resolved
- C6 partly resolved: REQ-023.AC2 still names a "Project overview" that does not exist, and the intro table already
  assumes option A of both open questions (Q3, Q4). Does not block REQ-021.
- C7 resolved, but see D3 · C8 resolved · C9 resolved (owner split) · C10 resolved

## Findings
### D1 [Major] [Consistency] REQ-021.AC13 breaks signed-off, automated cases; nobody owns removing `nav-milestones`
**Quote:** AC13 "'Runs' is rendered on every page with a project context for every role".
**Problem:** these cases assert the nav without Runs, or with Milestones:
- REQ-041-TC-004: 32 rows, half of them with a Milestones route; the model and pairs files also carry it.
- REQ-041-TC-005: its given "Runs and Milestones list routes not in it" becomes false (its assertions still hold).
- REQ-041-TC-006: the nav is exactly Projects, Cases, Users. REQ-041-TC-014: Tab goes from Cases to Sign out.
- REQ-042-TC-021: the title table has no run rows, so new `PAGE_ROUTES` entries fail it.

The app's `navItems.ts` still has the Milestones entry, and no AC removes it.
**Failure mode:** the REQ-021 build turns signed-off cases red, and the developer edits them without approval.
**Fix:** AC13 add: "The Milestones entry (`nav-milestones`) is removed from `navItemsFor`." Update the five cases with
the REQ-041 and REQ-042 re-sign-off (TC-004 becomes 4 roles × 2 route lists × 2 contexts = 16 rows).

### D2 [Major] [Errors] REQ-021.AC10 — when the case list loads, and what the page does meanwhile
**Quote:** "If `get_assignable_users` or the case list fails to load ... `run-save` is disabled."
**Problem:** "All cases" is the default and does not need the list, which can be 20 requests for 5,000 cases. The text
does not say when it is fetched, what shows while it loads, or what a save that fails with a 5xx or network error does.
**Failure mode:** one developer blocks an all-cases run because the checklist failed; another does not.
**Fix:** "The case list is fetched when 'Selected cases' is first chosen; until all pages have arrived the page shows
`cases-loading` and `run-save` is disabled. If it fails, `run-load-error` shows and `run-save` is disabled only while
'Selected cases' is chosen. Switching the radio keeps the ticks. A save that fails with any other status or a network
error keeps the values and shows 'Could not add the run.' in `run-form-alert`."

### D3 [Major] [Consistency] Intro *Run and test IDs* contradicts REQ-031.AC2 (REQ-031, not REQ-021)
**Quote:** "In result routes and in `import_junit` ... a `case_id` with no test in the run returns **400**"; REQ-031.AC2
"Unmapped test cases are reported in the response".
**Failure mode:** one testcase that is not in the run rejects the whole CI import.
**Fix:** "...returns 400 in the result routes; `import_junit` reports it as unmapped (REQ-031.AC2) and records the rest."

### D4 [Major] [Consistency] Execution panel breadcrumb contradicts REQ-042.AC3 (REQ-022, not REQ-021)
**Problem:** the last item is "Add result" and the title "Add result T<test id>". REQ-042.AC3 (signed off) requires the
last item to be "the same text as `page-title`".
**Fix:** last breadcrumb item "Add result T<test id>".

### Minor
- D5 [Clarity] REQ-042.AC2 says "only the project name can be 'Loading'" and covers malformed `case_id` segments only.
  Intro add: "The run's name can also be 'Loading'. A `run_id` or `test_id` segment that `positiveInteger` rejects
  shows 'Page not found' with no data request."
- D6 [Parity] REQ-030.AC3 says every `get_*` list is paginated, but `get_assignable_users` returns only `{ users }`.
  Add to AC3: "except `get_assignable_users`".
- D7 [Inputs] REQ-021.AC9 has no error for a JSON body that is not an object. Add: "treated as an empty object, so
  'Name is required.'", or another message of the author's choice.
- D8 [NFR] The J3 example in `docs/architecture.md` uses `run-form`, which AC10 does not define. AC12 gives no
  `data-testid` for a test's case ID, title or status. Add `run-form`, `test-case-id`, `test-title`, `test-status`.

## Sign-offs to renew
`ready-check` now fails on the text hash for REQ-002, REQ-041 and REQ-042. REQ-010 to REQ-013, REQ-015 and REQ-043 still pass.

## Questions for a human
- **Q1** Confirm the REQ-021 assumptions in `epic.md` (names, pages and titles, `add_run` defaults, empty project,
  close confirmation, sort orders, badge colour, 14 ACs)? **Rec: confirm all.**
- **Q2** Accept that browser render time for 5,000 cases is not measured, for the REQ-021 checklist and Run page as well
  as REQ-024? A: accept, time the API only. B: require under 1 s in the browser. **Rec: A.**
- **Q3** (with REQ-023) Where do active runs appear? A: Runs page. B: new Overview page. C: projects dashboard. **Rec: A.**
- **Q4** (with REQ-022) Where do Viewers read history? A: read-only Test page. B: expandable rows on the Run page. **Rec: A.**
- **Q5** Approve changing the five signed-off cases in D1? **Rec: yes.**
