# Epic pass — EPIC-C Execution — round 1
Verdict: **NOT READY** — 4 Blocker · 5 Major · 1 Minor

The epic intro is empty. Fixes marked *Intro* go there. The Epic B rules (*Read-only*, *Identity and not
found*, *Names*, *Cascade and history*) are settled; the Epic C intro should cite them and add only what follows.

## Findings

### C1 [Blocker] [Consistency] REQ-020 and REQ-021 depend on each other
**Quote:** REQ-020.AC2 "progress aggregated from its runs"; REQ-021 "Depends on: ... REQ-020 (completed milestone), for AC7".
**Problem:** REQ-020.AC2 needs runs (021), results (022) and the REQ-023 figures. REQ-021.AC1 and AC7 need
milestones. REQ-020 names no dependency on runs; REQ-023 has no "Depends on" line at all.
**Failure mode:** REQ-021 ships with ACs that cannot pass, or builds half of REQ-020 unreviewed.
**Fix (Q1 A):** order **REQ-021 → REQ-022 → REQ-023 → REQ-020**.
- REQ-021.AC1: drop "optional milestone". AC7: drop the `add_run` + completed-milestone clause and the REQ-020 dependency.
- REQ-020 gains: `add_run` accepts optional `milestone_id`, the Add run page gets the milestone picker, and the
  completed-milestone refusal (with role before state). Depends on REQ-010, REQ-021, REQ-022, REQ-023.
- REQ-023: Depends on REQ-021, REQ-022.
- REQ-002 "Read-only states" says the completed-milestone proof is in REQ-021.AC7: change to REQ-020 (needs re-sign-off).
- Until REQ-020 ships, `milestone_id` is an unknown body field. Do not write a case asserting its rejection:
  that case would have to be retired by a human later (same trap as REQ-012.AC10 / REQ-014).

### C2 [Blocker] [Roles] A Lead cannot see who to assign a run to
**Quote:** REQ-021.AC1 "A Lead or Admin creates a run with ... optional assignee".
**Problem:** The only user list is `GET /api/users`, Admin only (REQ-002.AC8, and *View scope*: "The users list is
`manage_projects_users`"). Nor is it said which roles can be assigned, or how other roles see the assignee's name.
**Failure mode:** the picker gets 403 for every Lead, or a developer opens `GET /api/users` and leaks emails and roles.
**Fix (Q2 A), Intro:** `*Assignee*: a run has at most one assignee, for the whole run (no per-test assignee in v1); it
grants no rights (REQ-002 Role). get_assignable_users (manage_milestones_runs) returns only { id, name } of users whose
role has record_results, ordered by name, then id. assignedto_id of any other user returns 400 "Field :assignedto_id is
not a valid ID." Run responses carry assignedto_id and assignedto_name, so every role sees the name. A later role change
leaves the assignment in place.`

### C3 [Blocker] [State] Closed run and completed milestone have no error, and their overlap is undefined
**Quote:** REQ-021.AC7 "status and message set when this REQ is refined"; REQ-020 "set when this REQ is refined".
**Problem:** REQ-020.AC3, REQ-021.AC4, REQ-022.AC7 and REQ-031.AC4 all assert these errors, so none has an oracle
(TP §4.5). Also unstated: completing a milestone with open runs, editing a completed one, reopening one (REQ-002
"Not in v1" lists only deleting), and closing a closed run.
**Failure mode:** results keep changing the progress of a "completed" milestone; two stories invent two messages.
**Fix (Q3 A), Intro:** `*Closed run*: close_run, add_result_for_case, add_results_for_cases and import_junit on a closed
run return 400 { "error": "This run is closed and is read-only." } and change nothing. *Completed milestone*: add_run
naming it, and editing or completing it, return 400 { "error": "This milestone is completed and is read-only." }.
Completing a milestone with an open run returns 400 { "error": "Close all runs of this milestone before completing it." }.
Reopening a milestone is not in v1. Order: role 403, IDs and body 400, completed project, closed run, completed
milestone. UI: badges "Closed" and "Completed"; write controls are not rendered for any role; a late save shows the
message in readonly-alert (EPIC-B Read-only). close_run, completing a project or milestone, add_run and result writes
are serialised: a write that commits after the state change gets the state's error.`

### C4 [Blocker] [Clarity] "Progress", "pass rate" and "% complete" are undefined and shared by two stories
**Quote:** REQ-020.AC2 "progress"; REQ-023.AC1 "percentages per status"; REQ-023.AC2 "pass rate and % complete".
**Problem:** Do Blocked and Retest count as complete? Is pass rate over all tests or executed tests? Rounding? Is a
milestone the sum of its tests or the average of its runs? "Active run" (023) vs "open"/"not closed" (REQ-010).
**Failure mode:** a run with 1 Passed of 100 reads 100% on one page and 1% on another.
**Fix (Q4 A), Intro:** `*Figures*: computed from each test's latest status. Status % = tests with that status / all
tests. Pass rate = Passed / all tests. % complete = (Passed + Failed + Blocked) / all tests. Whole percent, half up, each
rounded on its own (they may not add up to 100). Zero tests: 0%. A milestone's figures are over all tests of its open
and closed runs together, not an average of runs. "Active run" means a run that is not closed.` One function in
`packages/core` computes them (L1).

### C5 [Major] [Data] Results are addressed by case ID, but the case may be gone
**Quote:** `add_result_for_case/{run_id}/{case_id}` (REQ-030); EPIC-B *Identity* "An unknown or deleted ID returns 400";
EPIC-B *Cascade* "Tests already in runs keep their snapshot".
**Problem:** After a case is deleted, its test still exists but every result route keyed by its ID would return 400.
No story says what the snapshot holds either; REQ-022.AC2 needs the template and steps, REQ-023.AC3 needs title and case ID.
**Failure mode:** the test stays Untested forever, and the run can never reach 100%.
**Fix (Q5 A), Intro:** `*Test*: { id, run_id, case_id, status_id } plus a snapshot of the case's REQ-012 Fields and its
section name, taken in the add_run transaction. A case is in a run at most once. In result routes and import_junit,
case_id is looked up among the run's tests, not the case table, so a deleted case's test can still get results; a case
not in the run returns 400 "Field :case_id is not a valid ID." Recording uses the snapshot's template and steps.`

### C6 [Major] [Parity] Routes and pages that stories need but nobody defines
**Problem:**
- No route for listing runs, reading, editing or completing a milestone, or export. REQ-030 has only `get_run`,
  `get_milestones`, `add_milestone`.
- The run list, run page and "Project overview" (REQ-023.AC2) have no route or owner. No "Project overview" exists.
- REQ-022.AC3 shows "full history", but the Test execution panel is forbidden to Viewer, who has `view`.
- REQ-041.AC3 (signed off) makes "Cases" active on every page with a project context, so run pages would highlight "Cases".

**Failure mode:** 403 rows cannot be written at L3; "Runs" never appears in the nav; Viewers cannot read results.
**Fix (Q6, Q7), Intro:**

| Ships in | API routes (action) | Pages |
|---|---|---|
| REQ-021 | `get_runs/{project_id}`, `get_run/{run_id}`, `get_tests/{run_id}` (`view`); `get_assignable_users`, `add_run/{project_id}`, `close_run/{run_id}` (`manage_milestones_runs`) | Runs `/projects/:project_id/runs`; Add run `/projects/:project_id/runs/new`; Run `/runs/:run_id` with one `test-row` per test |
| REQ-022 | `get_statuses`, `get_results_for_case/{run_id}/{case_id}` (`view`); `add_result_for_case`, `add_results_for_cases` (`record_results`) | Test `/tests/:test_id` (`view`: snapshot, history); Test execution panel `/tests/:test_id/execute` (`record_results`) |
| REQ-023 | `export_run/{run_id}?format=csv` or `junit` (`view`) | figures on Run and Runs |
| REQ-020 | `get_milestones/{project_id}`, `get_milestone/{milestone_id}` (`view`); `add_milestone/{project_id}`, `update_milestone/{milestone_id}` (`manage_milestones_runs`) | Milestones `/projects/:project_id/milestones` |

`/projects/:project_id/runs` and `/milestones` are already the nav targets in the app (`navItems.ts`). Each story adds
its REQ-042.AC2 title rows; REQ-021 amends REQ-041.AC3 so "Runs" is active on run and test pages. REQ-030's list must match.

### C7 [Major] [Consistency] "Comment is required" contradicts automated results
**Quote:** REQ-022.AC4 "Comment is required when status is Failed or Blocked"; REQ-031.AC1 "records
Passed/Failed/Blocked(skipped)"; REQ-132.AC2 "skipped/fixme → 2 Blocked".
**Problem:** a skipped JUnit test normally has no message. REQ-022 does not say whether the rule binds the API.
**Failure mode:** with atomic bulk writes (REQ-030.AC4), one skipped test rejects a whole CI upload.
**Fix (Q8 A), Intro:** `*Result comment*: Failed and Blocked need a comment (not blank after trimming) in the UI and every
API route. import_junit supplies it: the failure or skip message, or "No message in the JUnit report." when there is none.`
REQ-132 must send the same kind of default for skipped tests.

### C8 [Major] [Data] Signed-off stories promise proofs that no Epic C AC carries
- REQ-010.AC6: a run created or closed (021) and a result recorded (022) set last activity. Neither story says so.
- REQ-010.AC2 and AC5: real active run count, open-run refusal, race (carried TC-026, 027, 028, 032). No AC in REQ-021.
- REQ-012.AC12, REQ-014, REQ-015.AC12 (TC-035): delete, template switch and move leave snapshots alone. REQ-021.AC5 says only "Editing".

**Failure mode:** `active_run_count` stays hard-coded at 0 and last activity ignores execution, with every AC green.
**Fix:**
- REQ-021 `- AC8 add_run and close_run set the project's last_activity_on to now and update active_run_count (REQ-010.AC2, AC6); a refused request changes neither. The REQ-010.AC5 refusal and its race with add_run are proven here.`
- REQ-021.AC5: "Editing, moving, deleting, or switching the template of a case, or deleting its section, does not change the run or its tests; a copy joins no run."
- REQ-022 `- AC9 A recorded result sets last_activity_on to now (once per bulk request); a refused one does not.`

### C9 [Major] [Consistency] REQ-021 is bigger than one PR
**Problem:** it holds the run and test model, snapshot, list, Add run and Run pages, a picker with six filters over 5,000
cases, close, and the inherited proofs. Which ticks survive a filter change is a design problem on its own.
**Fix (Q9 A):** REQ-021 keeps "all cases" and "selected cases" with a plain checklist by section, so J3 still works.
New **REQ-024 Run case picker filters** (ID is free) reuses the REQ-013 `get_cases` params and carries the REQ-013
accepted risk on 5,000-case render time. It ships any time after REQ-021. AC numbers in REQ-021 do not move.

### C10 [Minor] [Inputs] Run and milestone names have no rules
*Names* covers projects, sections and cases only. *Intro:* `Run and milestone names follow EPIC-B Names, 1–250
characters, not unique; errors "Name is required." and "Name must be at most 250 characters."` REQ-131 creates one run
per CI build, so uniqueness would only cause failures.

## If REQ-021 ships before REQ-020
Possible with the C1 edits. REQ-021 then needs: no milestone field or picker, no completed-milestone case, no "Milestones"
nav item, and only REQ-010 to REQ-013 as dependencies (all built). It still needs Q2, Q5, Q9, Q10 and the *Closed run*
half of C3. Q3, Q4, Q6, Q7 and Q8 can wait for their own stories. REQ-020 later adds a nullable milestone link; existing runs have none.

## Questions for a human
- **Q1** Build order? A: 021, 022, 023, 020, with the milestone link moved to 020. B: a cut-down 020 first, then 021. **Rec: A.**
- **Q2** Who can be assigned, and what does a Lead see? A: Admin, Lead and Tester; names only. B: also Viewer. C: no assignee in v1. **Rec: A.**
- **Q3** Milestone with open runs? A: refuse completing until they are closed; no reopening in v1. B: allow; open runs continue. **Rec: A** (matches Epic B Q2).
- **Q4** What counts as complete, and pass rate over what? A: Passed, Failed, Blocked; over all tests. B: all but Untested; over all tests. C: as A, but pass rate over completed tests. **Rec: A.**
- **Q5** Can results be recorded for a test whose case was deleted? A: yes. B: no, it stays as it was. **Rec: A.**
- **Q6** Where is REQ-023's "Project overview"? A: the project's Runs page. B: a new Overview page. C: the projects dashboard. **Rec: A.**
- **Q7** Where does a Viewer read a test's history? A: a read-only Test page, separate from the execution panel. B: expandable rows on the Run page. **Rec: A.**
- **Q8** Does the comment rule bind the API and imports? A: yes; the import fills a default. B: UI only. **Rec: A.**
- **Q9** Split REQ-021? A: picker filters become REQ-024. B: closing a run becomes REQ-024. C: one PR. **Rec: A.**
- **Q10** Can a run be edited after creation (name, assignee, cases)? No story or REQ-002 row covers it. A: not in v1; add to "Not in v1". B: name and assignee only. **Rec: A.**

## Per-story notes (not findings)
- REQ-021: "all cases" in a project with no cases is not covered by AC3; suggest the same refusal.
- REQ-021: AC4 names no actor and no confirmation, although closing cannot be undone.
- REQ-021: `include_all` is a snapshot; cases added later do not join the run (differs from TestRail).
- REQ-021, REQ-022: forms listed in REQ-008; agree there which story carries the restore proof.
- REQ-022: elapsed format, defects and version limits, step results over the API, and overall status when only some steps are set.
- REQ-022: AC5 needs an order for "next" and an end state when no Untested test is left.
- REQ-023: AC3 needs CSV columns, formula-injection escaping, and a JUnit mapping for Retest and Untested.
- REQ-023: no permission AC, although export is in the REQ-002 `view` row.
- REQ-020: AC1 does not say whether dates are required, their format, or whether due = start is offered in the UI.

## What is solid
Role-before-state is consistent in all three write stories, the completed-project error wins everywhere, results are
append-only, and snapshot immutability is its own AC. Keep these.
