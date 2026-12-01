# TestRail capability reference (research notes)

Source basis: testrail.com marketing page, TestRail support article titles/snippets surfaced by
search, and open-source API client docs (support.testrail.com blocks automated fetches, so details
below marked *(unverified)* come from third-party clients and should be checked before relying on
exact IDs).

## Entity model

| TestRail concept | What it is | Our app (`test-case-repo`) |
|---|---|---|
| Project | Top-level container | `projects` |
| Suite / suite mode | Single repository, single + baselines, or multiple suites | **Single repository mode only** (one implicit suite per project) |
| Section | Nested folder tree of cases | `sections` (parent_id, depth unlimited) |
| Case | Test case; uses a *template* | `cases` |
| Templates | Text, Steps, Exploratory Session, BDD (+ AI Evaluation on newer versions) | **Text** and **Steps** (Exploratory = stretch) |
| Case fields | Title, priority, type, refs, estimate, preconditions, steps/expected | Same, plus `automation_status` |
| Priority | Low / Medium / High / Critical | 1–4 |
| Type | Functional, Regression, Smoke & Sanity, Security, Performance, Usability, Other … | Same short list |
| References (refs) | Free-text links to requirements/issues (e.g. Jira keys) | `refs` (comma list, e.g. `REQ-012,#14`) |
| Milestone | Release/sprint target with due date, open/completed | `milestones` |
| Test run | An execution of a set of cases (`include_all` or explicit `case_ids`) | `runs` |
| Test | A case *instance* inside a run (snapshot of the case) | `tests` |
| Result | A status entry recorded against a test (status, comment, elapsed, defects, version, per-step results) | `results` (append-only history) |
| Test plan | Group of runs, optionally multiplied across *configurations* (browser × OS…) | **Stretch:** plans + configurations (pairwise-relevant!) |
| Statuses | Default: Passed (1), Blocked (2), Untested (3), Retest (4), Failed (5) *(IDs per API clients)* | Same IDs |

## Key workflows
1. Author cases in a section tree; choose template; add steps with expected results.
2. Link cases to requirements via `refs` (traceability).
3. Create a run from a milestone + all cases or a filtered selection; assign to a tester.
4. Execute: open each test, record status per step and overall, add comment/defect/elapsed.
5. Close the run (results become read-only).
6. Report: run progress (pass/fail/untested %), milestone progress, coverage by refs.
7. Automation: CI pushes results via API (`add_results_for_cases`), TestRail CLI (`trcli`) parses JUnit.

## API shape (v2, `index.php?/api/v2/<verb>_<entity>/<id>`)
Representative endpoints (names confirmed via API clients):
`get_projects`, `add_project`, `get_sections/{project_id}`, `add_section/{project_id}`,
`get_cases/{project_id}`, `get_case/{case_id}`, `add_case/{section_id}`, `update_case/{case_id}`,
`delete_case/{case_id}`, `get_milestones/{project_id}`, `add_milestone/{project_id}`,
`add_run/{project_id}` (body: `name`, `description`, `milestone_id`, `assignedto_id`,
`include_all`, `case_ids`), `get_run/{run_id}`, `close_run/{run_id}`, `get_tests/{run_id}`,
`add_result_for_case/{run_id}/{case_id}` (requires `status_id`),
`add_results_for_cases/{run_id}` (bulk; `results: [{case_id, status_id, …}]`),
`get_results_for_case/{run_id}/{case_id}`, `get_statuses`.
Cloud rate limit cited at 180 req/min (third-party source) — bulk endpoint preferred.

## Roles
Granular roles in TestRail; we model four: **Admin**, **Lead** (manage runs/milestones),
**Tester** (author cases, record results), **Viewer** (read-only).

## Reporting / AI (out of scope for MVP, noted for parity)
Dashboards, cross-project reports, requirement traceability, AI test-case generation from
requirements, AI script generation (Playwright/Selenium), AI prioritization. Our *agentic system*
in this repo plays the role of the AI features, externally.

## Sources
- https://www.testrail.com/
- https://support.testrail.com/hc/en-us/articles/14927678348052 (Test case templates)
- https://support.testrail.com/hc/en-us/articles/15758390538260 (add_run example)
- https://rubydoc.info/gems/testrail_api/TestRail/Client/Results
- https://tessl.io/registry/testland/test-management-sync/files/references/testrail.md
- https://github.com/api-evangelist/testrail
- https://github.com/gurock/trcli
