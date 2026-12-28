# REQ-021 sign-off packet

## Cases (49)

| Key | Title | Persona | Layer | Technique |
|---|---|---|---|---|
| REQ-021-TC-001 | Run name is trimmed and must be 1 to 250 characters | PER-002 | L1 | Boundary, Equivalence |
| REQ-021-TC-002 | Each invalid add_run body shape gives its exact message | PER-002 | L1 | Equivalence, Decision table |
| REQ-021-TC-003 | With two faults in the add_run body the first check in the AC9 order decides | PER-002 | L1 | Decision table |
| REQ-021-TC-004 | The Add run form opens with its defaults and does not fetch the case list | PER-002 | L1 | Single |
| REQ-021-TC-005 | Choosing "Selected cases" loads every page, then lists each case once under its section | PER-002 | L1 | Boundary, State transition |
| REQ-021-TC-006 | Ticks are counted and survive switching the radios | PER-002 | L1 | State transition |
| REQ-021-TC-007 | Add run sends the chosen name, assignee and selection, then opens the new run | PER-002 | L1 | Equivalence |
| REQ-021-TC-008 | A double click on Add run sends one request | PER-002 | L1 | Error guessing |
| REQ-021-TC-009 | A failed Add run save shows its message in the right place and keeps the values | PER-002 | L1 | Decision table |
| REQ-021-TC-010 | A failed load blocks Add run only when the form needs the data | PER-002 | L1 | Decision table |
| REQ-021-TC-011 | Cancel stores nothing and returns to the Runs page | PER-002 | L1 | Single |
| REQ-021-TC-012 | The Add run URL shows the forbidden page to Tester and Viewer, and only the read-only alert in a completed project | PER-004 | L1 | Permission matrix |
| REQ-021-TC-013 | Add run and Close run are rendered only for Lead and Admin, in an open project, and Close run only on an open run | PER-003 | L1 | Pairwise, Permission matrix |
| REQ-021-TC-014 | The Runs page lists every run in API order with its assignee and Closed badge | PER-004 | L1 | Boundary, Equivalence |
| REQ-021-TC-015 | The Runs page shows its empty and failed states | PER-004 | L1 | Equivalence |
| REQ-021-TC-016 | The Run page lists every test in API order with ID, snapshot title and status | PER-004 | L1 | Boundary |
| REQ-021-TC-017 | Unknown, malformed and failed runs show the right page | PER-003 | L1 | Decision table |
| REQ-021-TC-018 | Close run asks first; Cancel sends nothing and Confirm closes the run | PER-002 | L1 | State transition |
| REQ-021-TC-019 | A close that fails shows its message on the Run page | PER-002 | L1 | Decision table |
| REQ-021-TC-020 | Run pages have their breadcrumb and "Runs" as the active nav item, with "Loading" until names arrive | PER-002 | L1 | Equivalence, State transition |
| REQ-021-TC-021 | A failure while the tests are stored leaves no run behind | PER-002 | L2 | Error guessing |
| REQ-021-TC-022 | add_run with only a name, or with the defaults sent explicitly, makes an Untested test for every case, in section-tree order | PER-002 | L3 | Equivalence |
| REQ-021-TC-023 | Each test holds the full snapshot of its case | PER-002 | L3 | Equivalence |
| REQ-021-TC-024 | add_run follows role, project state, selection and assignee | PER-002 | L3 | Pairwise, Permission matrix |
| REQ-021-TC-025 | close_run follows role and state | PER-002 | L3 | State transition, Permission matrix |
| REQ-021-TC-026 | Tester and Viewer get 403 whatever the body or ID is | PER-004 | L3 | Permission matrix, Error guessing |
| REQ-021-TC-027 | Every role reads runs and tests | PER-004 | L3 | Permission matrix |
| REQ-021-TC-028 | get_assignable_users returns only ID and name of users who can record results, sorted by name | PER-002 | L3 | Equivalence |
| REQ-021-TC-029 | An assignee who can not be assigned is refused | PER-002 | L3 | Equivalence |
| REQ-021-TC-030 | A run with no case is refused | PER-002 | L3 | Boundary |
| REQ-021-TC-031 | One invalid case ID refuses the whole run, and the first bad entry decides | PER-002 | L3 | Equivalence, Decision table |
| REQ-021-TC-032 | add_run checks project ID, body, name, cases, assignee and project state in that order | PER-002 | L3 | Decision table |
| REQ-021-TC-033 | A selected case deleted before add_run commits refuses the run | PER-002 | L3 | Error guessing |
| REQ-021-TC-034 | Later changes to cases and sections leave the run and its tests unchanged | PER-003 | L3 | State transition |
| REQ-021-TC-035 | Two runs in one project may have the same name | PER-002 | L3 | Equivalence |
| REQ-021-TC-036 | A later role change leaves the run assigned | PER-004 | L3 | Error guessing |
| REQ-021-TC-037 | add_run and close_run update the active run count and last activity; refused ones do not | PER-002 | L3 | Decision table |
| REQ-021-TC-038 | get_runs lists open runs first, then closed, newest first, across pages | PER-004 | L3 | Boundary, Decision table |
| REQ-021-TC-039 | get_tests pages through a run of 251 tests | PER-004 | L3 | Boundary |
| REQ-021-TC-040 | Unknown run and project IDs are refused on the run routes | PER-002 | L3 | Equivalence |
| REQ-021-TC-041 | With 5,000 cases the checklist and Run page data are answered within 1 s (NFR-1) | PER-002 | L3 | Boundary |
| REQ-021-TC-042 | Lead creates a run from two selected cases (journey J3) | PER-002 | L4 | Single |
| REQ-021-TC-043 | add_run stores a run of 5,000 cases, for all cases and for 5,000 case_ids | PER-002 | L3 | Boundary |
| REQ-021-TC-044 | Add run with "Selected cases" and nothing ticked shows the selection error and creates no run | PER-002 | L1 | Boundary |
| REQ-021-TC-045 | The Add run page of an unknown project shows Not found to a Lead | PER-002 | L1 | Equivalence |
| REQ-010-TC-026 | Completing a project that has an open run is refused and changes nothing | PER-001 | L3 | State transition |
| REQ-010-TC-027 | A project whose runs are all closed can be completed | PER-001 | L3 | State transition |
| REQ-010-TC-028 | Completing a project and adding a run at the same time never leave a completed project with an open run | PER-001 | L3 | Error guessing |
| REQ-010-TC-032 | A Lead completing a project that has an open run gets the 403, not the open-run 400 | PER-002 | L3 | Permission matrix |

AC coverage and layer split: [REQ-021.coverage.md](../../cases/REQ-021.coverage.md). Full requirement: `node scripts/req-slice.mjs EPIC-C REQ-021`.
