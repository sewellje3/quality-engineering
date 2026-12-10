# Adversarial review — REQ-010 Projects — round 1
Verdict: **NOT READY** — 0 Blocker · 6 Major · 4 Minor · risk 3×2 = 6 (High: AC4 permissions, AC3 is irreversible in v1)

## Findings
### F1 [Major] [Outputs/Parity] AC1, AC2, AC3, AC6 — no response shapes; list values UI-only
**Quote:** AC1 "creates a project … using `add_project`"; AC2 "The projects list shows … case count … active run count"; AC6 "shows last activity".
**Problem:** Nothing gives the body of `add_project`, `update_project`, `get_project` or `get_projects`. It does not say whether the case count, active run count and last activity are in the API. It does not say what the UI does after a save.
**Failure mode:** AC2 and AC6 can only be checked through the UI, and the projects list is not a journey (bindings §2), so they have no layer (TP §3.1). Each client invents its own field names.
**Fix:** `- AC7 add_project and update_project return 200 with the project; get_project returns it and get_projects returns {offset, limit, size, _links, projects} (REQ-030.AC3), ordered as AC2. A project is {id, name, announcement (string or null), is_completed, completed_on (unix seconds or null), created_on, case_count, active_run_count, last_activity_on}. The UI list shows the same values. After Add project the list shows the new row; after Complete project the row shows the Completed badge.`

### F2 [Major] [Inputs] AC1 — "an optional announcement"
**Problem:** The announcement has no type, maximum length, trimming rule or empty-versus-null rule. The text does not say where it is shown or how markup is treated (epic per-story note).
**Failure mode:** A 1 MB announcement passes, or "" and null differ between UI and API. Pasted `<script>` runs on the page where the announcement is shown.
**Fix:** `Announcement: optional plain text, 0–1,000 characters after trimming; empty after trimming is stored as null; over 1,000 returns 400 "Announcement must be at most 1,000 characters."; it is shown as text (never as HTML) on <page>, data-testid="project-announcement".`
**Human question:** Q4.

### F3 [Major] [Clarity/Errors] AC1 — name errors have no message text
**Quote:** *Names* "Each API **400** message equals the UI inline message", but neither REQ-010 nor the intro gives the message.
**Problem:** Empty name, a name over 80 characters and a duplicate (case-insensitive) each need an exact message, and the UI needs a place to show it (epic per-story note: duplicate-name message). Without them the tests have no oracle (TP §4.5).
**Fix:** `- AC1 … Errors (400 and UI inline, data-testid="project-name-error"): blank → "Name is required."; over 80 → "Name must be at most 80 characters."; clash → "A project with this name already exists." Missing or non-string name → "Name is required."`

### F4 [Major] [State] AC3 — completing is irreversible, with no confirmation and no rule for re-completing
**Quote:** AC3 "marks a project completed … the project is then read-only"; Out of scope "reopening".
**Problem:** In v1 nothing undoes a completion, yet the UI asks for no confirmation. The text also leaves open `update_project {is_completed: true}` on a project that is already completed. *Read-only* ("every write to it") implies the read-only 400, and the epic left this for this round to confirm.
**Failure mode:** One mis-click freezes a project for good. API clients that retry an idempotent "complete" get an error they don't expect.
**Fix:** `- AC3 … Complete project opens a confirmation "Complete project <name>? It becomes read-only and can not be reopened." (Confirm / Cancel; Cancel changes nothing). update_project with is_completed: true on a completed project returns the Read-only 400.`
**Human questions:** Q1, Q2.

### F5 [Major] [Data] AC6 — "last activity" is underspecified and can move backwards
**Quote:** AC6 "the latest of the project's creation, any case save (REQ-012.AC7) …".
**Problem:** The text does not say whether copy, move or case delete counts. If last activity is derived from case history, deleting the newest case removes its history (*Cascade and history*) and last activity goes back in time. The display format and time zone are also missing.
**Failure mode:** Two developers compute different values. Last activity drops after a delete. The UI shows UTC in one place and local time in another.
**Fix:** `Last activity is stored on the project (last_activity_on) and set to now on project creation and on each case add or update, including copy and move (REQ-015) <and delete, per Q3>; it never decreases. The list shows it as YYYY-MM-DD HH:mm in the browser's time zone, data-testid="project-last-activity".`
**Human question:** Q3.

### F6 [Major] [Outputs/NFR] AC2, AC4 — list order, empty state and data-testids are missing
**Quote:** AC4 "Add project and Complete project are not rendered"; AC2 "The projects list shows …".
**Problem:** REQ-002.AC1 proves "not rendered" through the `data-testid`, and AC4 names none. The text gives no list order, no empty state (no projects yet) and no word on where completed projects appear (epic per-story note: list order).
**Failure mode:** AC4's forbidden rows can't be asserted. List tests depend on insertion order.
**Fix:** `data-testids: projects page root "projects", "project-row" per project, "project-add", "project-complete", "project-case-count", "project-active-run-count", "project-last-activity". Order: <per Q5>. With no projects the page shows "No projects yet." (data-testid="projects-empty").`
**Human question:** Q5.

## Minor
- M1 [Clarity] AC5 shows a non-read-only message in "the alert of *Read-only*" (`readonly-alert`). Name its own alert instead, or say that AC5 reuses that testid on purpose.
- M2 [Errors] Double submit and races are unstated. Fix: "Add project is disabled while the save is pending; name uniqueness is enforced by the database, so a concurrent duplicate gets the F3 clash message; completing and `add_run` are serialised, so AC5 holds under concurrency."
- M3 [Consistency] The ticket assumption "/projects is the projects page" should become AC text. REQ-002.AC3 and *Identity* already link to `/projects`, so the assumption can be closed.
- M4 [Clarity] AC2 "case count": say that it counts the cases in all sections of the project, with deleted cases excluded.

## Test-design notes
| Parameter | Classes | Boundaries |
|---|---|---|
| name (AC1) | valid · blank/whitespace-only · too long · case-insensitive duplicate · duplicate after trim · missing/non-string | 0, 1, 80, 81 after trim; " A " vs "a" |
| announcement | absent · null · empty · text · too long · HTML/script | 0, 1000, 1001 (per Q4) |
| role (AC4) | Admin (PER-001) allowed · Lead/Tester/Viewer (PER-002–004) 403 | — |
| project state (AC3, AC5) | open, no runs · open with open run · open with only closed runs · completed | — |
| update_project body | `{is_completed:true}` · `false` · extra field · empty | — |
- Layers: L1 for name normalise/validate and the last-activity max rule. L3 (Supertest) for AC1, AC3–AC5 and, after F1, AC2 and AC6. No L4: no journey covers projects (a new one needs human approval). The UI "not rendered" checks are L1 component tests.
- Pairwise: AC4/AC3 role × endpoint × project state is High tier, but update_project gives 4 × 4 = 16 combinations and add_project 4, which is small enough to run exhaustively. Constraint: state is not a parameter of add_project. Role is checked before state (403 before the read-only error and before the AC5 400). Name is a single parameter, so it gets equivalence classes and boundaries, not pairwise.
- Risk: impact 3 (completing is permanent in v1 and freezes every write) × likelihood 2 (order of checks, case-insensitive uniqueness).

## Out-of-scope suggestions
- A `get_projects` filter `is_completed` (TestRail has one).

## What is solid
AC4 states the role rule and the 403 together and cites the action ID. AC5 gives an exact status, message and "changes nothing". The scope cuts (reopen, rename, delete) and the forward references to REQ-021 and REQ-022 are explicit.
