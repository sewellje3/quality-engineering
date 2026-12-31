---
req: EPIC-C
title: Execution
status: in-review
round: 1
stories: [REQ-021, REQ-022, REQ-023, REQ-024]
---
## Source
Chat 2026-12-28: "build REQ-21"; epic pass before refining the Epic C stories.

## Shared rules
Written as the Epic C intro in `requirements/tcm-requirements.md` (`node scripts/req-slice.mjs EPIC-C`).

## Story order
REQ-021, REQ-022, REQ-023. REQ-024 (case picker filters) any time after REQ-021.

## Open questions
- [x] **Major** Q: Where do active runs appear, given there is no "Project overview" page? (A: project Runs page, recommended; B: new Overview page; C: projects dashboard) Ask with REQ-023. (answered 2026-12-29: the project Runs page, figures on every run, open or closed)
- [x] **Major** Q: Where do Viewers read a test's history? (A: read-only Test page, recommended; B: expandable rows on the Run page) Ask with REQ-022. (answered 2026-12-28: read-only Test page)

## Assumptions
- [x] **Major** Assumption: run names are 1–250 characters, not unique.
- [x] **Major** Assumption: pages and titles are those of the intro tables; a test is titled "Test T<test id>" and has its own `get_test/{test_id}` route; the export route is `export_run/{run_id}?format=csv|junit`.
- [x] **Major** Assumption: `add_run` defaults `include_all` to true, refuses `case_ids` sent with it, refuses unknown body fields, and has no case-count limit below the 1 MB body.
- [x] **Major** Assumption: "all cases" in a project with no cases is refused with "Select at least one test case"; cases added later do not join a run (differs from TestRail).
- [x] **Major** Assumption: closing a run asks for confirmation ("Close run <name>? It becomes read-only and can not be reopened.").
- [x] **Major** Assumption: assignee names sort case-insensitively, then by id; runs list open first, then closed, newest first; tests keep the section-tree order at creation.
- [x] **Major** Assumption: percentages are whole numbers, half up, each rounded on its own; zero tests gives 0%. (settled 2026-12-29 with a change: 100% only when exactly all, 0% only when exactly none, otherwise 99% / 1% at the edges; 0% for zero tests is a function guard)
- [x] **Major** Assumption: speed with 5,000 cases is checked as server time only; browser drawing time is an unmeasured accepted risk (REQ-021 checklist and Run page, REQ-024).
- [x] **Major** Assumption: REQ-024 keeps hidden ticks, has no select-all and does not put filters in the URL. (Ask with REQ-024.) (answered 2026-12-30, Jeff Sewell, decisions in the REQ-024 ticket)
- [x] **Major** Assumption: the "Closed" badge uses the warning colour pair; "Add run" buttons are primary.
- [ ] **Major** Assumption: a Playwright result that is Failed or Blocked with no message is sent with "No message in the Playwright run." (REQ-132.AC3).
- [x] **Major** Assumption: REQ-021 stays one story with 14 ACs (above the author skill's guide of about 8); only the filters were split off, as decided.

## Decisions
- 2026-12-28 Jeff Sewell: closing a run fails with a server or network error → close the dialog and show "Could not close the run." as an alert (REQ-021.AC4).
- 2026-12-28 Jeff Sewell: milestones → "i want to remove the milestone from the plan and adjust as needed". REQ-020 is retired and every dependency on it is removed (epic review Q1 and Q3 are moot).
- 2026-12-28 Jeff Sewell: run assignee → Admins, Leads and Testers; the run creator sees names only (no emails or roles). Viewers excluded.
- 2026-12-28 Jeff Sewell: REQ-021 split → REQ-021 ships a plain case checklist; picker filters become a new REQ-024.
- 2026-12-28 Jeff Sewell: editing a run (name, assignee, cases) → not in v1.
- 2026-12-28 Jeff Sewell: write to a closed run → 400 `{ "error": "This run is closed and is read-only." }`.
- 2026-12-28 Jeff Sewell: case deleted while in an open run → results can still be recorded from the run's snapshot.
- 2026-12-28 Jeff Sewell: progress → complete = Passed, Failed, Blocked (not Retest); pass rate = Passed / all tests.
- 2026-12-28 Jeff Sewell: comment required for Failed or Blocked applies to UI, API and imports; the JUnit import fills in the failure message or a default text.
- 2026-12-28 Jeff Sewell: REQ-021 rules filled in by the author → "Confirm all".
- 2026-12-28 Jeff Sewell: speed with 5,000 cases → server time only; browser drawing time is an accepted, unmeasured risk.
- 2026-12-28 Jeff Sewell: signed-off cases REQ-041-TC-004, 005, 006, 014 and REQ-042-TC-021 → update to add Runs and remove Milestones.
- 2026-12-29 Jeff Sewell (asked in REQ-023): active runs → the project Runs page; pass rate and % complete on every run. No Overview page.
- 2026-12-29 Jeff Sewell (asked in REQ-023): rounding → 100% only when exactly all, 0% only when exactly none (changes *Figures*).
- 2026-12-29 Jeff Sewell (asked in REQ-023): run responses carry status counts (changes *Run*); REQ-021-TC-022 may be updated.

## Signed-off stories touched after sign-off
- REQ-021: signed off again by Jeff Sewell on 2026-12-29. *Run* gained five count fields, and REQ-021-TC-022 was updated for them on 2026-12-29. Its requirement text is unchanged;
- REQ-022: no new sign-off needed. It cites neither *Run* nor *Figures*, and its text and cases are unchanged.

## Findings log
| Round | Finding | Author response |
|---|---|---|
| 1 | C1 | fixed: moot by owner decision. REQ-020 is "Withdrawn" (ID unused); milestone removed from REQ-021.AC1 and AC7, REQ-002, EPIC-B *Read-only*, REQ-030, EPIC-E *Project context*, REQ-041.AC2, REQ-042.AC6, REQ-110, REQ-114, architecture and personas. `manage_milestones_runs` keeps its name, noted in REQ-002 and the persona file. REQ-023 gains "Depends on: REQ-021, REQ-022". |
| 1 | C2 | fixed: intro *Assignee* (owner decision): `get_assignable_users` returns { id, name } of Admin, Lead, Tester; other IDs 400; runs carry `assignedto_name`. REQ-002 `view` row and REQ-030.AC5 except this route from "every get_*". |
| 1 | C3 | fixed: intro *Closed run* with "This run is closed and is read-only." (owner decision), order of checks, badge, serialisation; REQ-021.AC4, AC7, REQ-022.AC7, REQ-031.AC4 cite it. The completed-milestone half is moot. |
| 1 | C4 | fixed: intro *Figures* (owner decision for complete and pass rate; rounding is an Assumption); REQ-023.AC1, AC2 cite it. |
| 1 | C5 | fixed: intro *Test* and *Run and test IDs* (owner decision): snapshot fields and section name; result routes and `import_junit` look `case_id` up among the run's tests; REQ-022.AC10, REQ-031.AC1. |
| 1 | C6 | fixed: intro *Routes and pages* and *Page titles and navigation*; `get_test` added; REQ-030 lists the routes; REQ-041.AC3 and EPIC-E *Project context* make "Runs" active on run and test pages. Where active runs appear and where Viewers read history stay as the two open questions; REQ-023.AC2 is unchanged until then, and the Test page is the recommended option. |
| 1 | C7 | fixed: intro *Result comment* (owner decision); REQ-022.AC4, REQ-031.AC1, REQ-132.AC3. |
| 1 | C8 | fixed: REQ-021.AC8 (last activity, active run count, open-run refusal, role before state, race: carried REQ-010-TC-026, 027, 028, 032); REQ-021.AC5 (edit, move, delete, template switch, section changes, copy: REQ-015-TC-035); REQ-022.AC9; intro *Last activity* covers import. |
| 1 | C9 | fixed: filters split into REQ-024 (owner decision); REQ-021 keeps a plain checklist; AC1 to AC7 keep their numbers. |
| 1 | C10 | fixed: intro *Run names* (milestone names moot). |
| 1 | notes | REQ-021 notes applied: empty project (AC3), actor and confirmation (AC4), include_all snapshot (intro *Run*), restore proof stays in REQ-008 (Out of scope). REQ-022 and REQ-023 notes are left for their own refinement. |
| 1 | self-check | 6 fixes (REQ-021.AC4, AC10, AC11, AC12 load and save failures; AC14 numbered; architecture pairwise count). |
| 2 | D1 | fixed in the requirement: REQ-021.AC13 removes `nav-milestones` from `navItemsFor`. The five signed-off cases (REQ-041-TC-004, 005, 006, 014, REQ-042-TC-021) are not the author's to edit; pending with the case owner (REQ-021 ticket, Open questions). |
| 2 | D2 | fixed: REQ-021.AC10 says when the case list is fetched, `cases-loading`, what a list failure blocks, ticks kept across the radios, and "Could not add the run.". |
| 2 | D3 | fixed: intro *Run and test IDs* and REQ-031.AC1: `import_junit` reports a case with no test in the run as unmapped. |
| 2 | D4 | fixed: intro breadcrumb ends "Add result T<test id>". |
| 2 | D5 | fixed: intro: the run name can be "Loading"; a rejected `run_id` or `test_id` segment shows "Page not found". |
| 2 | D6 | fixed: REQ-030.AC3 excepts `get_assignable_users`. |
| 2 | D7 | fixed: REQ-021.AC9: "Request body must be a JSON object." (the REQ-001.AC14 wording). |
| 2 | D8 | fixed: REQ-021.AC10 `run-form` and field labels; AC12 `test-case-id`, `test-title`, `test-status`. |
| 2 | self-check | 1 fix (REQ-021.AC10, AC12: server-time limit for 5,000 cases, owner answer). |
