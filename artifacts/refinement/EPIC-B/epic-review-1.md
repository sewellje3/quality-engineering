# Epic pass — EPIC-B Projects & repository — round 1
Verdict: **NOT READY** — 0 Blocker · 6 Major · 2 Minor

The epic intro is empty (`## Epic B — Projects & repository` has no text). Every shared rule below
goes there as intro text.

## Findings
### E1 [Major] [Outputs] REQ-010.AC3 read-only error is undefined but used by three stories
REQ-011.AC5, REQ-012.AC9 and REQ-021.AC7 all assert "the REQ-010.AC3 read-only error". No status, body
or UI display is defined, so none of those cases has an oracle (TP §4.5). Intro text, using the
recommended answer to Q1:
`- *Completed project*: a project with is_completed true. Every write to it, or to its sections, cases or runs, by a role that has the action returns **400** { "error": "This project is completed and is read-only." } and changes nothing (REQ-002 order of checks, step 4). In the UI, a completed project shows a "Completed" badge (data-testid="project-completed-badge"), and controls for its writes are not rendered for any role. A save that still gets this error shows the message in an alert (role="alert", data-testid="readonly-alert") on the same page, keeps the form values and does not navigate (the same pattern as the REQ-002 403 alert).`

### E2 [Major] [Parity] Writes that have no API route
REQ-002's catalogue names "marking a project completed", "editing, reordering and deleting a section"
and "copying and moving cases". The REQ-002 route registry needs each one registered with one action ID.
REQ-030 lists none of them, and has no `get_project` or `get_section`. Without a route, the 403 and
read-only rows in REQ-010.AC4, REQ-011.AC4/AC5 and REQ-012.AC8/AC9 can't be written at L3.
Intro text (REQ-030's endpoint list must match it):
`- *Epic B routes* (under /api/v2; the UI calls them with its session): get_projects, get_project/{project_id}, add_project, update_project/{project_id} (is_completed: true only), get_sections/{project_id}, get_section/{section_id}, add_section/{project_id}, update_section/{section_id}, move_section/{section_id} (parent_id, after_id), delete_section/{section_id}, get_cases/{project_id}, get_case/{case_id}, add_case/{section_id}, update_case/{case_id}, delete_case/{case_id}, copy_cases_to_section/{section_id}, move_cases_to_section/{section_id} (body case_ids). Action IDs follow the REQ-002 catalogue.`

### E3 [Major] [State] What "completed" covers across epics
REQ-010.AC3 says "read-only for cases and runs". REQ-022.AC7 refuses results only on a *closed* run.
No story says what happens to a run that is still open in a completed project, to `add_milestone`
there, or whether the project can be reopened. REQ-002 "Not in v1" lists neither reopening nor
deleting a project. → Q2, Q3. Fix: add the answers to the E1 intro rule, and add any new write to
the "Read-only states" proof list in REQ-002.

### E4 [Major] [Errors] Identity and not-found are not defined
REQ-012.AC4 says "stable", but not whether IDs are reused after a delete, or whether move keeps the ID
and copy makes a new one. REQ-030.AC2 gives `Field :<name>` but no field names for path IDs. Pages for
an unknown project or case ID are not defined. Copy or move to another project is unstated (→ Q4).
Intro text:
`- *Identity*: project, section and case IDs are integers assigned once and never reused, also after a delete. Move keeps the case ID and its history; copy creates a new case with a new ID and new history. An unknown or deleted ID returns **400** "Field :<project_id|section_id|case_id|parent_id> is not a valid ID." (REQ-030.AC2), after the role check. A page opened with an unknown ID shows "Not found" (data-testid="not-found") with a link to /projects.`

### E5 [Major] [Consistency] Dependency order is incomplete, and REQ-010 depends forward on Epic C
- REQ-010.AC2 shows the "active run count" (REQ-021) and "last activity", and "last activity" is
  undefined (→ Q5).
- REQ-012 has a section field and copy/move between sections but no "Depends on: REQ-011".
- REQ-013 filters by section and searches cases but has no "Depends on" line.

Fix: add `Depends on: REQ-010, REQ-011` to REQ-012 and `Depends on: REQ-011, REQ-012` to REQ-013. In
REQ-010.AC2 add: "Active run count is 0 until REQ-021 ships; its cases, and the run and result part
of last activity, are in REQ-021 and REQ-022" (the same placement pattern as Q12 A).

### E6 [Major] [Consistency] REQ-012 is bigger than one PR
REQ-012 has 9 ACs plus 9 fields, two templates, template switching, the editor page, copy/move,
history, permission and read-only rows, and journey J2. Proposed split:
- **REQ-012** Case CRUD: fields, AC1, AC2, AC4, AC5, AC7, and AC8/AC9 for add, update and delete.
- **REQ-014** Template switch: AC3.
- **REQ-015** Copy and move: AC6, plus its AC8/AC9 rows.

J2 stays on REQ-012.

### E7 [Minor] [Inputs] Name rules differ between stories
REQ-010 says "1–80 chars, unique, trimmed". REQ-011 says only "sibling names are unique" (no length,
trim or case rule). REQ-012 gives the title as "1–250 chars" with no trim. Intro text:
`- *Names*: project names, section names and case titles are trimmed before validation and storage; length is counted after trimming; uniqueness (project names across all projects, section names among siblings) is case-insensitive. Lengths: project 1–80, section 1–250, case title 1–250. Each API 400 message equals the UI inline message.`

### E8 [Minor] [Data] Deletes, history and runs
REQ-011.AC2 cascades a section delete to its cases. REQ-012.AC7 keeps history for cases only.
REQ-021.AC5 implies a run keeps its snapshot of a case. No story says these fit together. Intro text:
`- *Deletes*: deleting a section deletes its child sections and all their cases. Deleted cases and their history are removed. Tests already in runs keep their snapshot (REQ-021.AC5), and runs are unchanged.`

## Human questions
- **Q1 (E1)** REQ-010.AC3 says "read-only for cases and runs". What status and message does a write
  to a completed project get?
  - A: **400** "This project is completed and is read-only." Recommended: it matches REQ-030.AC1 and
    the REQ-007 last-Admin precedent.
  - B: **409** with the same message.
  - (403 is excluded by Q7.)
- **Q2 (E3)** What happens to a project's open runs when the project is completed?
  - A: Completing is refused while open runs exist: 400 "Close all runs before completing the project".
    Recommended: no cascade, no hidden state.
  - B: Open runs are closed automatically.
  - C: Open runs stay open but are read-only, so results get the E1 error.
  Also: are milestones in a completed project read-only? (Recommended: yes.)
- **Q3 (E3)** Can a completed project be reopened, renamed or deleted in v1?
  - A: None of them. Add them to REQ-002 "Not in v1". Recommended.
  - B: Admin can reopen.
  - C: Admin can reopen, edit and delete.
- **Q4 (E4)** REQ-012.AC6 says "Copy and move cases between sections". May the target section be in
  another project?
  - A: Same project only; another project's section gets 400. Recommended.
  - B: Any project, refused if either project is completed.
- **Q5 (E5)** REQ-010.AC2 says "last activity". What counts?
  - A: The latest of project creation, any case save (REQ-012.AC7), run create or close, and result
    recorded. Recommended.
  - B: Case saves only.
  - C: Drop the column.
- **Q6 (E7)** Are project and section names unique case-insensitively?
  - A: Yes ("Login" and "login" clash). Recommended.
  - B: No, exact match only.

## Story order
1. REQ-010
2. REQ-011
3. REQ-012 (case CRUD)
4. REQ-014 (template switch)
5. REQ-015 (copy and move)
6. REQ-013

There are no cycles once E5's forward dependency is moved to REQ-021 and REQ-022.

## Per-story notes (not findings)
- REQ-010: what format and length the announcement has, and where it is shown; completing an
  already-completed project; the order of the projects list; the duplicate-name message.
- REQ-011: whether "contains cases" includes descendants' cases; whether deleting an empty section
  that has subsections asks for confirmation; whether drag can reparent or only reorder siblings; a
  depth limit under NFR-1; Move up on the first sibling.
- REQ-012: whether the section is required; the format and length of refs; the maximum estimate and
  how it is stored; what a Text→Steps switch does; the message for a 101st step; whether step edits
  count as "changed fields" in history.
- REQ-013: whether the filters are UI-only or also `get_cases` query params; whether refs match as a
  substring and whether case matters; whether `C12` is an exact or a prefix match; pagination with
  filters (REQ-030.AC3); NFR-1 at 5,000 cases.

## What is solid
The permission ACs all follow REQ-002 (named controls, action ID, role before state). The read-only
proofs sit in the stories that ship the writes, as Q12 A requires.
