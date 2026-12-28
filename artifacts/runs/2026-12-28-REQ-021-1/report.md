# REQ-021 browser run 2026-12-28-REQ-021-1

| Item | Passed | Failed | Blocked |
|---|---|---|---|
| Cases (REQ-021-TC-042) | 1 | 0 | 0 |
| Smoke checks (not written cases) | 5 | 0 | 0 |

Environment: web http://localhost:5173, API http://localhost:3000, test-case-repo branch dev/REQ-021-test-runs at 07aaecb plus uncommitted changes, Chrome (Claude in Chrome). Database: apps/api/tcm-e2e.db (existing local test database, migrated on start). Sign-in: seeded lead and admin accounts.

Data created for this run (left in the database): project "Demo" (run "Sprint 12", closed) and project "REQ-021 smoke nested 2026-12-28" (run "Nested run", closed; project completed).

![lead signed in](evidence/_login-lead.jpg)

## REQ-021-TC-042 Lead creates a run from two selected cases (J3): Passed

| # | Action | Expected | Actual | Status |
|---|---|---|---|---|
| 1 | Open the Runs page of project "Demo" | The page shows "No runs yet." | "No runs yet." (runs-empty) shown; title "Runs"; nav has nav-runs, no nav-milestones | Passed |
| 2 | Click "Add run" | The Add run form is shown with "All cases" chosen | run-form shown; "All cases" checked | Passed |
| 3 | Enter the name "Sprint 12" | The Name field reads "Sprint 12" | Name field value "Sprint 12" | Passed |
| 4 | Choose "Selected cases" | Three unticked cases are listed and "0 selected" is shown | C20 Sign in, C21 Sign out, C22 Reset password, all unticked; "0 selected" | Passed |
| 5 | Tick the case "Sign in" | "1 selected" is shown | "1 selected" | Passed |
| 6 | Tick the case "Sign out" | "2 selected" is shown | "2 selected" | Passed |
| 7 | Click "Add run" | The Run page titled "Sprint 12" opens and lists 2 tests, "Sign in" and "Sign out" | /runs/1, page-title "Sprint 12"; 2 test-rows: C20 Sign in Untested, C21 Sign out Untested | Passed |

![step 7](evidence/REQ-021-TC-042/step-07-passed.jpg)

Console errors: none.

## Smoke checks

### Close run dialog, Cancel: Passed

Dialog "Close run Sprint 12? It becomes read-only and can not be reopened." with Confirm and Cancel. Exact text shown, focus on Cancel. Cancel closed the dialog, the run stayed open, and the API log held 0 close_run requests.

![Close run dialog, Cancel](evidence/smoke-close-dialog.jpg)

### Close run, Confirm, Closed badge: Passed

One POST close_run/1 200. "Closed" badge (badge-warning) shown, no Close run button, also after reload. Runs page row "Sprint 12 / Unassigned / Closed". A second close_run through the API returned 400 "This run is closed and is read-only.".

![Close run, Confirm, Closed badge](evidence/smoke-closed-run.jpg)
![Close run, Confirm, Closed badge](evidence/smoke-closed-list.jpg)

### Nested "Selected cases" checklist: Passed

Sections in tree order Alpha, Alpha child, Alpha grandchild, Beta; each case listed once; headings indented 264/288/312/264 px. Saving with none ticked showed "Select at least one test case" (field-error) and kept the name. Ticks survived All cases then Selected cases ("2 selected"). Run with assignee Tess Tester listed only C24 Child case and C25 Grandchild case.

![Nested "Selected cases" checklist](evidence/smoke-nested-checklist.jpg)
![Nested "Selected cases" checklist](evidence/smoke-nested-run.jpg)

### Complete a project with an open run (Admin): Passed

Confirm gave "Close all runs before completing the project."; project stayed open with Active runs 1.

![Complete a project with an open run (Admin)](evidence/smoke-complete-refused.jpg)

### Complete after closing the run: Passed

Active runs went to 0; completion succeeded ("Completed" badge). Runs page had no Add run button; the Add run URL showed no form and "This project is completed and is read-only.".

![Complete after closing the run](evidence/smoke-complete-succeeded.jpg)
![Complete after closing the run](evidence/smoke-completed-add-run.jpg)

## Observations (not failures, no bugs filed)

- The refused-completion alert renders at the top of the Projects page. With the page scrolled to a lower row it was above the visible area (y = -239 px), so a user may not see it. This screen is REQ-010's.
- The Projects table is wider than the window when a project has a very long name, so it scrolls sideways (existing data).
- The "Select at least one test case" error stays on screen after ticking cases, until the next save.

## Not checked

Tester and Viewer permissions, close and load failure alerts, save-pending double click, 5,000-case timing, WebKit.
