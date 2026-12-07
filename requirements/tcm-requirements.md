# Requirements — Test Case Manager (`test-case-repo`)

A lightweight, TestRail-like test case management tool. These requirements are the **source
artifacts** the QA skills analyze. IDs (`REQ-xxx`) are used as `refs` on test cases and as GitHub
issue titles. Acceptance criteria (`AC`) are the testable statements.

Glossary: see [../docs/testrail-reference.md](../docs/testrail-reference.md).

---

## Epic A — Access

### REQ-001 Sign in
Users sign in with email + password; sessions last 8 hours.
- AC1 Valid credentials redirect to the Projects dashboard and show the user's name.
- AC2 Invalid credentials show "Invalid email or password" and do not reveal which field was wrong.
- AC3 Email is case-insensitive; password is case-sensitive.
- AC4 After 5 consecutive failures the account is locked for 15 minutes.
- AC5 Signing out ends the session; Back button does not show protected pages.

### REQ-002 Roles and permissions
Roles: Admin, Lead, Tester, Viewer.
| Action | Admin | Lead | Tester | Viewer |
|---|---|---|---|---|
| Manage projects & users | ✔ | ✖ | ✖ | ✖ |
| Create/edit milestones, create/close runs | ✔ | ✔ | ✖ | ✖ |
| Create/edit/delete cases & sections | ✔ | ✔ | ✔ | ✖ |
| Record results | ✔ | ✔ | ✔ | ✖ |
| View everything | ✔ | ✔ | ✔ | ✔ |
- AC1 UI hides controls the role cannot use.
- AC2 API returns **403** for forbidden actions regardless of UI.

### REQ-003 API keys
- AC1 Users generate a personal API key; API accepts `Authorization: Basic base64(email:apikey)`.
- AC2 Missing/invalid credentials → **401** with JSON error body.

## Epic B — Projects & repository

### REQ-010 Projects
- AC1 Admin creates a project with name (1–80 chars, unique, trimmed) and optional announcement.
- AC2 Projects list shows case count, active run count and last activity.
- AC3 Projects can be marked completed (read-only for cases and runs).

### REQ-011 Sections
- AC1 Sections nest to any depth; sibling names are unique.
- AC2 Deleting a section that contains cases requires confirmation and deletes child cases.
- AC3 Sections can be reordered by drag-and-drop or "Move up/down".

### REQ-012 Test cases
Fields: title (1–250 chars, required), section, template (**Text** | **Steps**), priority
(Low, Medium, High, Critical; default Medium), type (Functional, Regression, Smoke, Security,
Performance, Usability, Other; default Functional), refs (comma list), estimate (e.g. `30s`, `5m`,
`1h 30m`), preconditions, automation status (None, Planned, Automated).
- AC1 Text template: free-text Steps and Expected Result fields.
- AC2 Steps template: ordered list of steps, each with content (required) and expected result
  (optional); steps can be added, removed and reordered; max 100 steps.
- AC3 Switching template Steps→Text concatenates steps into the text fields (with confirmation).
- AC4 Case IDs are displayed as `C<id>` and are stable.
- AC5 Invalid estimate shows "Estimate must look like 30s, 5m or 1h 30m".
- AC6 Copy and move cases between sections.
- AC7 Every save creates a history entry (who, when, changed fields).

### REQ-013 Search & filter
- AC1 Filter cases by section (incl. children), priority, type, automation status, refs text.
- AC2 Filters combine with AND; result count is shown; empty result shows "No test cases match".
- AC3 Free-text search over title and ID (`C12` or `12`).

## Epic C — Execution

### REQ-020 Milestones
- AC1 Lead creates a milestone with name, optional description, start and due dates
  (due ≥ start).
- AC2 Milestone shows progress aggregated from its runs.
- AC3 Completed milestones cannot receive new runs.

### REQ-021 Test runs
- AC1 Lead creates a run with name, optional milestone, optional assignee, and case selection:
  **all cases** or **selected cases** (picker with filters from REQ-013).
- AC2 Creating a run snapshots each selected case as a **test** with status Untested.
- AC3 Selecting zero cases in "selected" mode is rejected: "Select at least one test case".
- AC4 Runs can be closed; closed runs are read-only and show a "Closed" badge.
- AC5 Editing a case after the run was created does not change the run's snapshot.

### REQ-022 Recording results
Statuses: Passed(1), Blocked(2), Untested(3), Retest(4), Failed(5).
- AC1 Tester records a result with status (required, not Untested), comment, elapsed, defects
  (comma list), version.
- AC2 For Steps-template tests, each step can get its own status; overall status defaults to
  the worst step status (Failed > Blocked > Retest > Passed).
- AC3 Results are append-only; the test shows the latest status and full history.
- AC4 Comment is required when status is Failed or Blocked.
- AC5 "Pass & Next" records Passed and opens the next untested test in the run.

### REQ-023 Run reporting
- AC1 Run page shows counts and percentages per status and a progress bar.
- AC2 Project dashboard shows active runs with pass rate and % complete.
- AC3 Export run results as CSV and JUnit XML.

## Epic D — API & automation

### REQ-030 REST API (TestRail-compatible subset)
Base path `/api/v2`. Endpoints: `get_projects`, `add_project`, `get_sections/{project_id}`,
`add_section/{project_id}`, `get_cases/{project_id}`, `get_case/{id}`, `add_case/{section_id}`,
`update_case/{id}`, `delete_case/{id}`, `get_milestones/{project_id}`,
`add_milestone/{project_id}`, `add_run/{project_id}`, `get_run/{id}`, `close_run/{id}`,
`get_tests/{run_id}`, `add_result_for_case/{run_id}/{case_id}`,
`add_results_for_cases/{run_id}`, `get_results_for_case/{run_id}/{case_id}`, `get_statuses`.
- AC1 JSON in/out; validation errors → **400** `{ "error": "<message>" }`.
- AC2 Unknown IDs → **400** with `"Field :<name> is not a valid ID."` (TestRail style).
- AC3 `get_*` list endpoints support `limit` (≤250) and `offset`, return `{ offset, limit, size, _links, <items> }`.
- AC4 Bulk result endpoint is atomic: any invalid entry rejects the whole request.

### REQ-031 Automation import
- AC1 `POST /api/v2/import_junit/{run_id}` maps `<testcase name="C123 ...">` to case 123 and
  records Passed/Failed/Blocked(skipped).
- AC2 Unmapped test cases are reported in the response, not silently dropped.

## Non-functional
- NFR-1 Pages load < 1 s with 5,000 cases (local SQLite).
- NFR-2 Keyboard accessible; all form fields have labels; WCAG 2.1 AA colour contrast.
- NFR-3 Every interactive element has a stable `data-testid` (enables generated Playwright tests).
- NFR-4 Supported browsers: Google Chrome (stable) and WebKit (latest). Firefox is not supported (owner decision 2026-12-07).
