# REQ-024 Definition of Ready sign-off

## Requirement

### REQ-024 Run case picker filters
A Lead or Admin (PER-002, PER-001) narrows the "Selected cases" checklist of the Add run page
(REQ-021.AC10) with the REQ-013 filters, to pick the cases of a run from a large project. It uses the
`get_cases` query params of REQ-013.AC5 and adds no route and no action. "Set" and "no filter" are as
in REQ-013.
- AC1 With "Selected cases", once the first, unfiltered load has succeeded, the page shows the six
  REQ-013.AC1 controls with the same `data-testid`s, options, "Clear filters" and 250-character
  limits; with "All cases" they are not rendered. Switching to "All cases" and back keeps the applied
  filter values and the ticks, and the list matches the controls; text not yet applied is dropped. A
  run added with "All cases" has every case of the project, whatever the filters were.
- AC2 With a filter set, the checklist shows exactly the cases `get_cases` returns for those params
  (matching per REQ-013.AC3; the Section filter includes subsections, REQ-013.AC4), from all pages,
  each as in REQ-021.AC10. Only sections that contain a match, and their ancestors, have a heading, in
  tree order at their own depth; with no match there is no heading. The page also shows `cases-count`
  as in REQ-013.AC2 and, with none matching, "No test cases match." (`cases-no-match`). With no
  filter set, neither of the two is rendered, and "Clear filters" shows all cases again. This replaces
  the REQ-021.AC10 rule "lists every case of the project once" only while a filter is set; the rest of
  REQ-021.AC10 is unchanged.
- AC3 Applying a filter never changes what is ticked: a ticked case that a filter hides stays ticked
  and is part of the run, and showing it again shows it ticked. `run-selected-count` counts every
  ticked case. When a filter hides m ticked cases (m of 1 or more: ticked cases not in the loaded
  filtered list) it reads "<n> selected (<m> hidden by filters)"; with none hidden, and while a load
  is pending or has failed, it reads "<n> selected". When an unfiltered load completes (the first one
  or a later one, such as after "Clear filters"), ticks of cases that are not in it are removed and
  the count follows. A filtered load never removes a tick.
- AC4 The first, unfiltered load is REQ-021.AC10 unchanged (`cases-loading`, `run-load-error`,
  `run-save` disabled). After it has succeeded, each filter change and each click on "Clear filters"
  sends a new request, also when no filter is set; each such request reads the sections as well as the
  cases. The section options and headings change only when both the sections and the cases have
  loaded; after a failure the controls keep their options and values. While it is pending,
  `cases-loading` replaces the checklist; if it fails with any status other than 401, or with a network error, "Could not load test cases." (`role="alert"`,
  `cases-error`) replaces it, and `run-load-error` is not shown for it. In both states the controls
  with their values, the ticks and `run-selected-count` stay, and neither state disables `run-save`:
  "Add run" sends every ticked case. The next filter change or click on "Clear filters" sends the
  request again. A change of any filter abandons the responses for earlier values (as REQ-013.AC7).
  A save that fails (REQ-021.AC10) keeps the filter values as well as the ticks.
- AC5 Select changes apply at once; the text inputs apply on Enter or 300 ms after the last keystroke
  (as REQ-013.AC7). Neither Enter in a filter input nor "Clear filters" submits the run. The filters
  are not kept in the URL.
- AC6 Speed is REQ-013.AC6 (NFR-1), proven by REQ-013-TC-035 on the same `get_cases` params; this REQ
  adds no speed test. The browser's drawing time is not measured (accepted risk, as REQ-021.AC10).
- AC7 Tester and Viewer get the forbidden page (REQ-021.AC6), and in a completed project the page
  shows no form (REQ-021.AC7): no filter controls are rendered and no `get_cases` request is sent.
- Depends on: REQ-021, REQ-013 · Out of scope: select-all, saved filters, sort, filters in the URL,
  restoring the Add run form after a new sign-in (REQ-008 ships and proves it; the ticks are restored,
  the filters are not).


## Owner decisions

- 2026-12-30 Jeff Sewell: Q "ticked case hidden by a filter" → stays ticked and in the run; the count reads "<n> selected (<m> hidden by filters)".
- 2026-12-30 Jeff Sewell: Q "Add run while a filtered load is pending or failed" → enabled.
- 2026-12-30 Jeff Sewell: Q "select all shown" → not in REQ-024.
- 2026-12-30 Jeff Sewell: Q "filters in the URL" → no.
- 2026-12-30 Jeff Sewell (in chat): the four assumptions above → all confirmed.

## Confirmed assumptions

- [x] **Major** Assumption: with a filter set, only sections that contain a match, and their ancestors, have a heading, in tree order at their own depth; with no match there is none (AC2, review F3).
- [x] **Major** Assumption: switching to "All cases" and back keeps the applied filter values and the ticks; text typed but not yet applied is dropped (AC1, review F4).
- [x] **Major** Assumption: when an unfiltered load completes, the first one included, ticks of cases not in it (deleted meanwhile) are removed without a message; a filtered load never removes a tick. "Clear filters" sends a request even with no filter set, so it is the way out of "Field :case_ids is not a valid ID." (AC3, AC4, review F5).
- [x] **Major** Assumption: two details the author filled in: while a load is pending or has failed the count reads "<n> selected", without the hidden part (AC3); each new request reads the sections as well as the cases, so a section added meanwhile has its heading and option (AC4).

## Test cases (27, all L1, no L4, no pairwise, none retired)

| Key | Title | Persona | Layer | Technique |
|---|---|---|---|---|
| REQ-024-TC-001 | The filter controls appear only once the first, unfiltered load has succeeded | PER-002 | L1 | State transition |
| REQ-024-TC-002 | The six controls have the REQ-013 labels, options and limits, and start unset | PER-001 | L1 | Equivalence |
| REQ-024-TC-003 | Switching to "All cases" and back keeps applied filters and ticks and drops text not yet applied | PER-002 | L1 | State transition |
| REQ-024-TC-004 | A run added with "All cases" ignores the filters and the ticks | PER-002 | L1 | Error guessing |
| REQ-024-TC-005 | The set filters go out together as the REQ-013 get_cases params | PER-002 | L1 | Decision table |
| REQ-024-TC-006 | A filtered checklist has headings only for sections with a match and their ancestors | PER-002 | L1 | Decision table |
| REQ-024-TC-007 | The filtered checklist lists and counts the matches of every page | PER-002 | L1 | Boundary |
| REQ-024-TC-008 | "Clear filters" empties all six controls, lists every case again and keeps the ticks | PER-002 | L1 | State transition |
| REQ-024-TC-009 | The selected count says how many ticked cases the filter hides | PER-002 | L1 | Boundary |
| REQ-024-TC-010 | A case ticked under one filter is still ticked when a later filter shows it again | PER-002 | L1 | State transition |
| REQ-024-TC-011 | "Add run" sends every ticked case, hidden ones included, in every list state | PER-002 | L1 | Decision table, State transition |
| REQ-024-TC-012 | Only an unfiltered load removes the tick of a case deleted meanwhile | PER-002 | L1 | Decision table |
| REQ-024-TC-013 | While a later load is pending, filtered or not, the controls, ticks and count stay | PER-002 | L1 | State transition |
| REQ-024-TC-014 | A failed later load, filtered or not, shows its own error and keeps the controls, ticks and count | PER-002 | L1 | Decision table |
| REQ-024-TC-015 | A 401 on a filtered load is a sign-in matter, not a list failure | PER-002 | L1 | Error guessing |
| REQ-024-TC-016 | After a failed load the next filter change or "Clear filters" loads the list again | PER-002 | L1 | State transition |
| REQ-024-TC-017 | "Clear filters" with no filter set reads the cases and the sections again | PER-002 | L1 | Error guessing |
| REQ-024-TC-018 | The section options change only when both the sections and the cases have loaded | PER-002 | L1 | State transition |
| REQ-024-TC-019 | An answer for earlier filter values is never shown | PER-002 | L1 | State transition |
| REQ-024-TC-020 | A failed save keeps the filters, the filtered list and the ticks | PER-002 | L1 | Decision table |
| REQ-024-TC-021 | Selects apply at once; text applies on Enter or 300 ms after the last keystroke | PER-002 | L1 | Boundary |
| REQ-024-TC-022 | Neither Enter in a filter input nor "Clear filters" submits the run | PER-002 | L1 | Error guessing |
| REQ-024-TC-023 | The filters are neither written to the URL nor read from it | PER-002 | L1 | Error guessing |
| REQ-024-TC-024 | No filter controls and no get_cases request for Tester and Viewer, or in a completed project | PER-004 | L1 | Permission matrix |
| REQ-024-TC-025 | The checklist is filtered exactly when one of the six filters has a value | PER-002 | L1 | Equivalence |
| REQ-024-TC-026 | A late filtered answer after "Clear filters" changes neither the list nor the ticks | PER-002 | L1 | State transition |
| REQ-024-TC-027 | "Clear filters" drops text still waiting to be applied | PER-002 | L1 | Error guessing |

## Coverage

# REQ-024 Run case picker filters: test case coverage

Cases: [REQ-024.cases.json](REQ-024.cases.json), generated 2026-12-30 from the requirement after review-2 (F11 and F12 applied); updated for review-cases-1 (C1 to C8).
27 cases, all `draft` and `planned`. Short numbers are REQ-024 keys.

## AC → cases
| AC | L1 | Proven elsewhere |
|---|---|---|
| AC1 controls, radio round trip | 001, 002, 003, 004 |  |
| AC2 filtered list, headings, count | 005, 006, 007, 008, 025 | matching: REQ-013-TC-001 to 008, 026 and its L3 cases |
| AC3 ticks and selected count | 008, 009, 010, 011, 012, 013, 014, 026 |  |
| AC4 loading, failure, retry, stale answers, failed save | 001, 011, 013, 014, 015, 016, 017, 018, 019, 020, 026, 027 |  |
| AC5 triggers, no submit, no URL | 021, 022, 023, 027 |  |
| AC6 speed | 005 | REQ-013-TC-035 (L3) is the proof; 005 shows the page sends the same params |
| AC7 roles and completed project | 024 | REQ-021-TC-012 (forbidden page, read-only alert) |

## Layer split
L1 27 · L2 0 · L3 0 · L4 0. The story changes only the Add run page: no route, param or rule changes on the API, so
nothing new needs L2 or L3 (TP §2.6, §3.1).

## Techniques and pairwise
- No pairwise. The behaviour is a sequence (filter, load, tick, save), which TP §4.2 excludes, and the filter combinations are
  REQ-013's.
- TC-024 (role and project state) is High for permissions; its four rows are the forbidden states only. Everything else is Standard.
- The rest use Boundary, Decision table, State transition, Equivalence and Error guessing.

## L4
None. J3 stays REQ-021-TC-042, which does not use a filter; it still guards the unfiltered path.

## Weak spots
- TC-022 catches the predicted defect only if the test presses Enter as a user does (`userEvent`): a bare `fireEvent.keyDown`
  does not trigger the browser's implicit submit, so the test would pass with the defect in place.
- TC-011, 013 and 014 cover later loads both with and without a filter, because a page that tells the first load from later ones
  by "no filter set" would block `run-save` after "Clear filters".
- TC-017 needs a request count, not only the list: a cached answer would otherwise look right.
- AC6 has no speed test here by design. If the page stops sending the REQ-013 params, TC-005 fails.
- Nothing runs in a real browser: layout of the filter bar inside the form and the drawing time of 5,000 rows are not checked
  (drawing time is an accepted risk).

## Needs a human
Sign-off of REQ-024. No new persona, journey, L4 case, risk-tier change or retired case, and no signed-off case changes.
