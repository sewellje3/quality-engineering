# Browser run 2026-12-28-REQ-022-1

**Result:** 2 cases, 2 Passed, 0 Failed, 0 Blocked (pass rate 100%).

## Environment
- Base URL: http://127.0.0.1:5273 (API through the same origin)
- App: C:/Users/Sewell/OneDrive/Documents/test-case-repo-req022, HEAD dc379e8 with uncommitted changes (the REQ-022 build)
- Browser: Google Chrome via Claude in Chrome
- Role: PER-003 Tester (seeded tester account)
- Cases: artifacts/cases/REQ-022.cases.json

## Test data
Created through the API with a seeded admin session on a database with no projects: project "QA J4 2026-12-28", section "Execution";
Steps case "Checkout" (2 steps: "Add item to cart" / "Item is in the cart", "Pay" / "Total is correct"); Text cases "Sign in" and "Sign out";
run "Sprint 12" (id 1, test 1) and run "Sprint 13" (id 2, tests 2 "Sign in" and 3 "Sign out"). The data is left in place.

## Sign in
![signed in as tester](evidence/_login-tester.jpg)

## REQ-022-TC-048: Tester records a failed step and sees it in the test's history (journey J4)
Status: **Passed**

| Step | Action | Expected | Actual | Status |
|---|---|---|---|---|
| 1 | Open the Run page of "Sprint 12" | One test is listed, "Checkout", with status Untested | At /runs/1 ("Sprint 12"): one test row, "Checkout", status "Untested". | Passed |
| 2 | Click the title "Checkout" | The Test page shows "No results yet." | Test page /tests/1 opened and shows "No results yet.". | Passed |
| 3 | Click "Add result" | The panel opens with two step status selects and an empty Status | Panel /tests/1/execute opened with "Step 1 status" and "Step 2 status" selects and an empty "Status". | Passed |
| 4 | Set the status of step 1 to "Passed" | Status is still empty | Step 1 status "Passed"; "Status" still empty. | Passed |
| 5 | Set the status of step 2 to "Failed" | Status changes to "Failed" and "Pass & Next" is disabled | Step 2 status "Failed"; "Status" changed to "Failed"; "Pass & Next" disabled. | Passed |
| 6 | Enter the comment "Total is wrong" | The Comment field reads "Total is wrong" | Comment field value "Total is wrong". | Passed |
| 7 | Click "Add result" | The Test page shows status "Failed" and one result: Failed, "Total is wrong", "1. Passed", "2. Failed" | Back at /tests/1: status "Failed"; exactly one result: "Failed", Tess Tester, comment "Total is wrong", steps "1. Passed", "2. Failed". | Passed |

![step 6](evidence/REQ-022-TC-048/step-06-passed.jpg)

![step 7 status](evidence/REQ-022-TC-048/step-07-passed-status.jpg)

![step 7 results](evidence/REQ-022-TC-048/step-07-passed-results.jpg)

## REQ-022-TC-049: Tester works through a run with Pass & Next (journey J4)
Status: **Passed**

| Step | Action | Expected | Actual | Status |
|---|---|---|---|---|
| 1 | Open the panel of "Sign out" | The panel shows "Sign out" and an empty form | At /tests/3/execute: title "Sign out", form shown with Status, Comment, Elapsed, Defects and Version all empty. | Passed |
| 2 | Click "Pass & Next" | The panel of "Sign in" opens (the run wraps to its start) | Panel /tests/2/execute opened, title "Sign in" (wrapped to the start of the run), form empty. | Passed |
| 3 | Click "Pass & Next" | The Run page "Sprint 13" shows "No untested tests left." and both tests with status "Passed" | At /runs/2, title "Sprint 13": "No untested tests left."; "Sign in" Passed, "Sign out" Passed (2 rows). | Passed |

![step 3](evidence/REQ-022-TC-049/step-03-passed.jpg)

## Notes
- TC-048 steps 4 and 5 have no `do` ops; the statuses were set on "Step 1 status" and "Step 2 status" by position.
- The `check` ops were judged by reading the elements with their data-testid values from the page. TC-049 step 3's `role: row, name: "Passed"` check was judged from the two test rows' status cells, not by running a role locator.
- Console: no errors captured during TC-049. Tracking was not running during TC-048.
- Preflight: unauthenticated GET /api/v2/get_statuses returned 401 (the route is guarded), not the 200 the skill names; the app answered and the run went ahead.
