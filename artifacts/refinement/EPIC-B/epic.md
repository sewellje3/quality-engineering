---
req: EPIC-B
title: Projects & repository
status: ready
round: 2
stories: [REQ-010, REQ-011, REQ-012, REQ-014, REQ-015, REQ-013]
---
## Source
Chat 2026-12-09: epic pass before refining the Epic B stories (sdlc-refine-ticket, *Epic pass*).

## Shared rules
Written as the Epic B intro in `requirements/tcm-requirements.md` (`node scripts/req-slice.mjs EPIC-B`): *Read-only* (E1, E3; Q1–Q3), *Names* (E7; Q6), *Identity and not found* (E4; Q4), *Routes* (E2), *Cascade and history* (E8). Not in the intro: last activity (REQ-010.AC6, Q5), same-project copy and move (REQ-015.AC3, Q4).

## Story order
REQ-010, REQ-011, REQ-012, REQ-014, REQ-015, REQ-013 (review order; REQ-010 no longer depends forward on Epic C).

## Open questions
- [x] **Major** Q: Is renaming a project, or deleting an uncompleted project, in v1? Q3 covers completed projects only, but E2's `update_project` takes `is_completed: true` only, so I wrote that no project can be renamed or deleted (REQ-002 "Not in v1" says "reopening, renaming or deleting a project"). (options: A: none in v1, as written; B: Admin can rename and delete an uncompleted project, which adds routes and ACs; recommended: A because the epic review lists no rename or delete route)

## Assumptions
- [x] **Major** Assumption: when a write meets a completed project and also a closed run or completed milestone, the completed-project error wins (stated in *Read-only*). With Q2 A a completed project has no open run, so `close_run` there (REQ-021.AC7) can only target an already closed run; REQ-021 and REQ-022 should be aligned in their rounds.
- [x] **Major** Assumption: no project can be renamed or deleted in v1 (see Open question).
- [ ] **Minor** Assumption: the projects page route is `/projects` (the *Not found* link); no REQ gives it yet.
- [x] **Minor** Assumption (now stated in REQ-015.AC1, AC3, AC4 and tracked in its ticket): REQ-015.AC3 message is "Cases can only be copied or moved within one project."; copy keeps the source's field values and title unchanged; any invalid entry rejects the whole request (as REQ-030.AC4 does for results).
- [x] **Minor** Assumption: REQ-014.AC2, cancelling the switch confirmation leaves the case unchanged.
- [ ] **Minor** Assumption: REQ-010.AC6 before REQ-021 ships, last activity is the later of project creation and the last case save.

## Decisions
- 2026-12-09 Jeff Sewell: Q1 read-only error → A: **400** `{ "error": "This project is completed and is read-only." }`.
- 2026-12-09 Jeff Sewell: Q2 open runs → A: completing is refused while the project has open runs, 400 "Close all runs before completing the project"; milestones in a completed project are read-only.
- 2026-12-09 Jeff Sewell: Q3 reopen/rename/delete a completed project → A: none in v1; add to REQ-002 "Not in v1".
- 2026-12-09 Jeff Sewell: Q4 copy/move target → A: same project only; a section in another project gets 400.
- 2026-12-09 Jeff Sewell: Q5 last activity → A: latest of project created, any case save (REQ-012.AC7), run created or closed, result recorded; run and result parts proven in REQ-021/REQ-022.
- 2026-12-09 Jeff Sewell: Q6 name uniqueness → A: case-insensitive, after trimming.
- 2026-12-09 Jeff Sewell: E6 split → A: REQ-012 (create/edit/delete, fields, history), REQ-014 (template switch, old AC3), REQ-015 (copy and move, old AC6).
- 2026-12-09 Jeff Sewell: Q7 rename or delete an uncompleted project → A: not in v1; REQ-002 "Not in v1" keeps "reopening, renaming or deleting a project".
- 2026-12-09 Jeff Sewell: assumption "completed-project error wins" confirmed: every write in a completed project, results and `import_junit` included, gets the project read-only error; REQ-022.AC7 and REQ-031.AC4 narrow to runs of projects that are not completed (N3).
- 2026-12-09 Jeff Sewell: round-2 fixes N1–N5 applied by the author without a third review; the orchestrator checks the diff against epic-review-2.md.

## Findings log
| Round | Finding | Author response |
|---|---|---|
| 1 | E1 [Major] read-only error undefined | fixed: intro *Read-only* (Q1 A): **400** `{ "error": "This project is completed and is read-only." }`, badge, alert, order of checks step 4. REQ-011.AC5, REQ-012.AC9, REQ-015.AC6 cite it; REQ-010 pointer rewritten. |
| 1 | E2 [Major] writes with no API route | fixed: intro *Routes* lists all 17 routes with action IDs (get_project, get_section added; completing is `update_project` with `is_completed: true`). REQ-030 endpoint list and AC5 updated to match. Touches REQ-030 (not signed off) and REQ-002 (signed off), see below. |
| 1 | E3 [Major] what "completed" covers | fixed: *Read-only* covers sections, cases, copy/move, milestones and runs (Q2: milestones read-only); new REQ-010.AC5 refuses completing with open runs, 400 "Close all runs before completing the project"; reopen/rename/delete not in v1 (Q3) added to REQ-002 "Not in v1"; REQ-002 "Read-only states" proof list now names REQ-015.AC6 and the REQ-012.AC9 scope. Milestone write proof is not yet in REQ-020 (its AC3 pointer still says REQ-021.AC7): deferred to the REQ-020 story round. |
| 1 | E4 [Major] identity and not-found | fixed: intro *Identity and not found* (IDs never reused, move keeps ID and history, copy new ID, 400 "Field :<name> is not a valid ID." after the role check, "Not found" page with link to /projects). REQ-012.AC4 cites it. Same-project rule (Q4 A) is REQ-015.AC3. |
| 1 | E5 [Major] dependency order | fixed: REQ-012 Depends on REQ-010, REQ-011; REQ-013 Depends on REQ-011, REQ-012; REQ-015 Depends on REQ-010, REQ-011, REQ-012. REQ-010.AC2 says the active run count is 0 until REQ-021 ships; REQ-010.AC6 (Q5 A) puts the run and result parts of last activity in REQ-021 and REQ-022. |
| 1 | E6 [Major] REQ-012 too big | fixed per owner decision: REQ-014 Template switch (old AC3, plus cancel AC2 and AC3 pointing at REQ-012.AC8/AC9) and REQ-015 Copy and move (old AC6 split into AC1-AC6, own permission and read-only ACs). 014 and 015 confirmed free with `--list`. REQ-012 keeps AC3 and AC6 as "Moved to" lines so REQ-012.AC4, AC7, AC8, AC9 keep their numbers (referenced in REQ-002, REQ-011, REQ-021). J2 stays on REQ-012. |
| 1 | E7 [Minor] name rules | fixed: intro *Names* (trim, length after trim, case-insensitive uniqueness per Q6, lengths 80/250/250, API message = UI inline message). REQ-010.AC1, REQ-011.AC1, REQ-012 fields cite it. |
| 1 | E8 [Minor] deletes, history, runs | fixed: intro *Cascade and history*; REQ-011.AC2 cites it. |
| 1 | Per-story notes (REQ-010, 011, 012, 013) | deferred to story round (none changed). Two of them partly settled by the fixes: REQ-012 "section required" is untouched; REQ-010 "completing an already-completed project" is covered only by the *Read-only* rule (the control is not rendered; the API returns the read-only error), confirm in the REQ-010 round. |
| 1 | self-check: 2 fixes (REQ-010 Out of scope line had stray text; *Read-only* ordering sentence when a write meets both a completed project and a closed run or milestone) | |
| 2 | N1 [Major] milestone read-only has no proof | fixed: REQ-020.AC5 added (the review said AC6, but REQ-020 has AC1–AC4, so it is AC5): "in a completed project, add_milestone, editing or completing a milestone by a Lead or Admin gets the EPIC-B intro *Read-only* error ... Tester or Viewer gets the REQ-002.AC2 403"; Depends on REQ-010. REQ-002 "Read-only states" proof list adds REQ-020.AC5. |
| 2 | N2 [Major] REQ-002 edits changed meaning | fixed: feature list now "REQ-010–REQ-012, REQ-015" (REQ-013 and REQ-014 have no permission AC); catalogue row "`add_case`, `update_case`, `delete_case` (REQ-012); copying and moving cases (REQ-015)". "Not in v1" line kept as decided (Q7 A, no rename or delete of any project). Log line corrected. REQ-002 is signed off and needs re-sign-off. |
| 2 | N3 [Minor] results in a completed project | fixed: *Read-only* list now names `add_result_for_case`, `add_results_for_cases`, `import_junit`. REQ-022.AC7 and REQ-031.AC4 narrowed to "a closed run of a project that is not completed"; new REQ-022.AC8 and REQ-031.AC5 prove the project error for results and `import_junit` (Viewer 403). REQ-002 proof list adds REQ-022.AC8 and REQ-031.AC5. |
| 2 | N4 [Minor] not-found message fields | fixed: *Identity* names `after_id` and `case_ids`; *Routes* gives `update_project` with any other body: 400 "Only is_completed: true is accepted." |
| 2 | N5 [Minor] message punctuation | fixed: REQ-010.AC5 message ends "Close all runs before completing the project." (Q2's text had no full stop). |
| 2 | E3 partly resolved | fixed through N1 and N3. |
| 2 | Q7 | answered (Decision Q7 A); REQ-010 Out of scope cites Q3 and Q7. |
| 2 | Per-story notes: REQ-014 out-of-scope wording | fixed: "Out of scope: switching from Text to Steps." |
| 2 | Per-story notes: REQ-010.AC6 delete as activity; REQ-015.AC1 history entry on copy | deferred to story round. |
| 2 | self-check: 2 fixes (REQ-022.AC7 and REQ-031.AC4 prose re-flowed after narrowing; REQ-020 AC3 pointer bullet reworded to name AC5) | |
| story REQ-011 round 1 | Owner decision 2026-12-09, repository page route A | fixed: new intro rule *Repository page* (`/projects/:project_id`, needs `view`; the project name in `project-row` links to it, data-testid="project-link"; unknown ID shows "Not found" per *Identity and not found*). Intro changed after epic status `ready`; no other rule changed. Stories it touches: REQ-011 (AC7 cites it; Depends on REQ-010 for the link), REQ-012 and REQ-013 (their pages are on this route; to cite it in their rounds), REQ-010 (not edited; the link is proven in REQ-011's cases). |
| story REQ-012 round 2 | Owner decision Q4 (history route) and review M3 | fixed: intro *Routes* adds `get_history_for_case/{case_id}` to `view` (REQ-002 catalogue `view` row already says every `get_*`, so REQ-002 text is unchanged); REQ-030 endpoint list adds `get_history_for_case` (AC5 mapping already covers `get_*`). Intro *Names* adds "Case titles are not unique: two cases, also in the same section, may have the same title." Signed-off siblings touched: REQ-002 (route registry gains one `view` route, no text change), REQ-010 and REQ-011 (cite *Names*; no AC meaning changes). REQ-010.AC6 cites "REQ-012.AC7" for last activity on case writes; that proof is now REQ-012.AC13 (AC7 is history): the cite is stale and fixing it edits signed-off REQ-010 (needs re-sign-off; not done by the author, owner to decide). REQ-011.AC7 `section-name` gains a click-to-select behaviour defined in REQ-012.AC11 (REQ-011 text not edited). |
| story REQ-012 round 2 note for REQ-014 | Assumption "template change rejected" (review-2) | note for the REQ-014 round (REQ-014 has no ticket yet): REQ-012.AC10 makes `update_case` return 400 "Template can not be changed here." for a `template_id` other than the case own. When REQ-014 ships the Steps to Text switch, AC10 must be relaxed and the REQ-012 case that asserts that 400 for Steps to Text must be retired, which needs a human (bindings §7). Text to Steps keeps the 400 (out of scope in REQ-014). |

### Touches outside Epic B (rounds 1 and 2)
- REQ-002 (signed off): round 1 edits, corrected in round 2 (see round-2 log; the round-1 line "No rule changed" was wrong for the feature list and the catalogue row, and "Not in v1" went beyond Q3 until Q7 A).
- REQ-030 (not signed off): endpoint list and AC5 action mapping extended with the Epic B routes (E2).
- REQ-002 (signed off), final state: feature list REQ-010–REQ-012, REQ-015; catalogue row split REQ-012 / REQ-015; "Not in v1" adds reopening, renaming or deleting a project (Q3, Q7); "Read-only states" proofs add REQ-015.AC6, REQ-020.AC5, REQ-022.AC8, REQ-031.AC5 and scope REQ-012.AC9 to add, update and delete case.
- REQ-020, REQ-022, REQ-031 (not signed off): REQ-020.AC5 added; REQ-022.AC7 and REQ-031.AC4 narrowed; REQ-022.AC8 and REQ-031.AC5 added.
- REQ-021 not edited (its AC7 `close_run` in a completed project stays as the *Read-only* rule says).

## Orchestrator check (round 2)
2026-12-09: diff checked against epic-review-2.md without a third review (owner decision). N1 REQ-020.AC5 present and in the REQ-002 proof list; N2 REQ-002 feature list and `edit_cases_sections` row corrected; N3 *Read-only* names result writes and `import_junit`, REQ-022.AC7 and REQ-031.AC4 narrowed, REQ-022.AC8 and REQ-031.AC5 added; N4 `after_id`, `case_ids` and the `update_project` body rule present; N5 full stop present. Epic status `ready`. REQ-002 text changed since its sign-off: it needs a new sign-off (`ready-check REQ-002` fails on the hash).
