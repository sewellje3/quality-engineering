# Run 2026-12-29-REQ-023-1: REQ-023 browser verification

| Passed | Failed | Blocked | Retest | Untested | Pass rate |
|---|---|---|---|---|---|
| 1 | 0 | 0 | 0 | 0 | 100% |

- Base URL: http://localhost:5173 (API http://localhost:3000)
- App: test-case-repo, branch dev/REQ-023-run-reporting, commit d687411
- Browser: Claude in Chrome
- Cases run: REQ-023-TC-029 (the only REQ-023 case with steps)
- Data: new project "QA REQ-023 J5 my9b26cw" (id 14), run "Sprint 12" (id 4), created through the API; no existing data deleted

## REQ-023-TC-029 (PER-002, L4, J5): Passed

![sign in](evidence/_login-lead.jpg)

| # | Action | Expected | Actual | Status |
|---|---|---|---|---|
| 1 | Open the Run page of "Sprint 12" | "Passed 2 (50%)", "Failed 1 (25%)", "Untested 1 (25%)", "Pass rate 50%", "75% complete" | Page text: "Passed 2 (50%)Failed 1 (25%)Blocked 0 (0%)Retest 0 (0%)Untested 1 (25%)" / "Pass rate 50%75% complete"; progress bar drawn to about three quarters | Passed |
| 2 | Click "Close run" | "Close run Sprint 12? It becomes read-only and can not be reopened." with Confirm and Cancel | Exact text shown with buttons "Confirm" and "Cancel" | Passed |
| 3 | Click "Confirm" | "Closed" badge shown, "Close run" gone, figures unchanged | "Closed" badge shown, no "Close run" button, figures identical to step 1; POST close_run/4 returned 200 | Passed |
| 4 | Click "Export CSV" | Browser downloads run-4.csv with a header and 4 rows; no alert | GET export_run/4?format=csv returned 200; no alert; D:\Downloads\run-4.csv (389 bytes) has a UTF-8 BOM, the header and 4 rows (C27 Passed, C28 Passed, C29 Failed "Failed in setup", C30 Untested), CRLF on every row including the last | Passed |

![step 1](evidence/REQ-023-TC-029/step-01-passed.jpg)

![step 4](evidence/REQ-023-TC-029/step-04-passed.jpg)

Downloaded file, copied to [evidence/REQ-023-TC-029/run-4.csv](evidence/REQ-023-TC-029/run-4.csv). Its content also matches the REQ-023.AC3 header and columns.

## Not covered by this run
- Export JUnit (AC5) was not clicked, and the Runs page figures (AC2) were not opened: no browser case has steps for them.
