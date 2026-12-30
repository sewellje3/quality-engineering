# Adversarial review — REQ-024 Run case picker filters — round 1
Verdict: **NOT READY** — 1 Blocker · 4 Major · 5 Minor · risk 2×3 = 6 (high score, Standard tier)

Risk: a run's cases can not be changed after creation (EPIC-C *Run*), so a wrong selection means a
wrong run. Ticks, filters and in-flight requests are three interacting states. No permission or
deletion rule changes, so the TP tier is Standard.

## Findings
### F1 [Blocker] [State] AC4 vs REQ-021.AC10 — "a failed request shows … (`cases-error`)"
**Problem:** REQ-021.AC10 (signed off, built) says a failed case list shows `run-load-error` and
disables `run-save`, and that `run-save` is disabled until all pages have arrived. AC4 gives another
alert and is silent on `run-save`. It does not separate the first unfiltered load from a filtered
one, or say how to recover from a failure.
**Failure mode:** one developer reuses the REQ-021 rule and a failed search blocks a run whose ticks
are complete; another shows both alerts; a tester has no oracle for `run-save`.
**Fix:** replace AC4 with:
`- AC4 The first, unfiltered load is REQ-021.AC10 unchanged (cases-loading, run-load-error, run-save
disabled); the filter controls are rendered once it has succeeded. After that, each filter change and
"Clear filters" sends a new request. While it is pending cases-loading replaces the checklist; if it
fails, "Could not load test cases." (role="alert", cases-error) replaces it, and run-load-error is not
shown. In both states the controls with their values, the ticks and run-selected-count stay, and
run-save stays enabled. The next filter change or a click on "Clear filters", also with no filter set,
sends the request again. A change of any filter abandons the responses for earlier values (as
REQ-013.AC7).`
**Human question:** Q2.

### F2 [Major] [Consistency] AC3, AC5, Out of scope — unconfirmed epic assumption
**Problem:** `epic.md` still has `[ ] Major`: "keeps hidden ticks, has no select-all and does not put
filters in the URL. (Ask with REQ-024.)". The ticket's Assumptions section is empty, so
`ready-check REQ-024` would not see it. Hidden ticks are also the **opposite** of the built repository
list, where the same filters drop hidden ticks from the action (`CaseList.tsx`: "a filter never leaves
a hidden one in the request").
**Failure mode:** a Lead filters, sees 3 ticked rows, and creates a run of 40. The only hint is
"40 selected". Without select-all, "all Smoke cases" in a large project is hundreds of clicks.
**Fix:** copy the assumption into the ticket and get it answered. If hidden ticks are kept, add to AC3:
`When a filter hides ticked cases, run-selected-count reads "<n> selected (<m> hidden by filters)";
with none hidden it reads "<n> selected".` Here m counts ticked cases not in the loaded filtered list;
while it is loading or has failed, show "<n> selected" only.
**Human question:** Q1, Q3, Q4.

### F3 [Major] [Outputs] AC2 — "under their section as in REQ-021.AC10"
**Problem:** the built checklist renders a heading for **every** section, empty ones included. AC2
does not say whether sections with no match keep their heading, nor how a match in a nested section
shows its place.
**Failure mode:** a search with one match in 200 sections shows 199 empty headings, or the parents
vanish and two sections named "Login" can not be told apart. Both satisfy "exactly the cases".
**Fix:** add to AC2: `With a filter set, only sections that contain a match, and their ancestors, have
a heading, in tree order at their own depth; with no match there is no heading.`

### F4 [Major] [State] AC1 — "with 'All cases' they are not rendered"
**Problem:** REQ-021.AC10 keeps the ticks when the radios are switched. Nothing says what happens to
the filter values, or to text typed but not yet applied.
**Failure mode:** the controls unmount and come back empty while the list is still filtered (or the
reverse), so the controls and the list disagree.
**Fix:** add to AC1: `Switching to "All cases" and back keeps the applied filter values and the ticks,
and the list matches the controls; text not yet applied is dropped.`

### F5 [Major] [Errors] AC3 — "a ticked case that a filter hides stays ticked"
**Problem:** REQ-021 reads the list once. REQ-024 reads it again on every change, so a ticked case
that someone deletes meanwhile disappears from the page but stays ticked.
**Failure mode:** `add_run` returns "Field :case_ids is not a valid ID." every time; the user can not
see or untick the case, and a reload loses all the ticks.
**Fix:** add to AC3: `When an unfiltered load completes ("Clear filters"), ticks of cases that are not
in it are removed and the count follows. A filtered load never removes a tick.` "Clear filters" is
then the way out of that 400.

### Minor
- **F6 [Outputs] AC2:** `cases-count` (REQ-013.AC2) is neither included nor excluded. Fix: "With a
  filter set it also shows `cases-count` as in REQ-013.AC2; with none set neither is rendered."
- **F7 [TP] AC6:** the route is unchanged, and REQ-013-TC-035 already times match-all and match-none
  over 5,000 cases. A second test is duplicate coverage (TP §2.6). Fix: "Speed is REQ-013.AC6, proven
  by REQ-013-TC-035; this REQ adds no speed test."
- **F8 [Roles]:** no AC states the role or completed-project rule. Fix: one line, "Tester and Viewer
  (REQ-021.AC6) and a completed project (REQ-021.AC7) show no form, so no filter controls and no
  `get_cases` request."
- **F9 [Data] AC4:** state that a failed save (REQ-021.AC10) keeps the filter values as well as the
  ticks, and that REQ-008 restores the ticks but not the filters.
- **F10 [Consistency] AC2:** REQ-021.AC10 says the page "lists every case of the project once". Fix:
  "This replaces that rule only while a filter is set; the rest of REQ-021.AC10 is unchanged."

## Test-design notes
Persona: PER-002 (Lead) by default; PER-001 once for role parity. All new cases are L1 (web component
tests, stubbed API). Matching, combinations, validation and speed are proven in REQ-013 at L3: do not
repeat them. No new L4 case; J3 stays REQ-021-TC-042.

| AC | Parameter | Classes | Boundaries |
|---|---|---|---|
| 1 | selection radio | all (no controls) · selected · round trip with a filter set | — |
| 1 | text length | within · over (cut) | 250, 251 |
| 2 | matches | none · one · several sections · more than one page | 0, 1, 250, 251 |
| 2 | match location | root section · nested (ancestors have no match) | — |
| 3 | ticked cases | none · all visible · all hidden · both · deleted meanwhile | 0, 1 |
| 4 | request | first load / filtered × pending / ok / failed · late answer · failed on page 2 | — |
| 5 | trigger | select · Enter · pause · Clear with text pending | 299, 300 ms |

States: unfiltered → loading → listed / no match / failed → (change or Clear) loading.
Pairwise: no. The flow is sequential, and the filter combinations belong to REQ-013.

Predicted defects:
1. Enter in `case-search` submits the run: the reused `CaseFilterBar` text input does not prevent the
   default, and it now sits inside `run-form`. Assert that no `add_run` request is sent.
2. `case_ids` is built from the visible rows only, copying the `CaseList` rule.
3. A filter change unmounts the checklist and loses the ticks.
4. A filtered load drives `run-load-error` or disables `run-save` (F1).

## Out-of-scope suggestions
- Select-all for the filtered cases (Q3), as its own REQ if wanted.

## What is solid
Reuse of the REQ-013 params, matching and `data-testid`s with no new route; the explicit "Enter does
not submit the run"; abandoning late responses; ticks independent of the list. Keep these.
