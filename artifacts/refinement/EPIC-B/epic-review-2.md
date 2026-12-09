# Epic pass — EPIC-B Projects & repository — round 2 (delta)
Verdict: **NOT READY** — 0 Blocker · 2 Major · 3 Minor

## Previous findings
- E1 resolved
- E2 resolved
- E3 partly resolved: *Read-only* makes milestone writes read-only, but no REQ proves it (see N1).
- E4 resolved
- E5 resolved
- E6 resolved
- E7 resolved
- E8 resolved

## Findings
### N1 [Major] [State] The new milestone read-only rule has no REQ that proves it (E3)
**Quote:** intro *Read-only* covers "`add_milestone`, editing or completing a milestone". REQ-002
"Read-only states" lists proofs only in "REQ-011.AC5 … REQ-012.AC9 … REQ-015.AC6 and REQ-021.AC7".
**Failure mode:** under Q12 A no REQ has cases for this rule, so `add_milestone` in a completed project
ships unchecked. The author's log defers it "to the REQ-020 story round".
**Fix:** REQ-020 is not signed off. Add it now:
`- AC6 Read-only binds every role (REQ-002 intro "Read-only states"): in a completed project, add_milestone, editing or completing a milestone by a Lead or Admin gets the EPIC-B intro *Read-only* error, not 403 and not a success, and changes nothing; the same request by a Tester or Viewer gets the REQ-002.AC2 403.`
Also add "REQ-020.AC6 (milestone writes)" to the REQ-002 "Read-only states" proof list.

### N2 [Major] [Consistency] Two REQ-002 edits change its meaning, but the log says "No rule changed"
REQ-002 is signed off, so it needs a new sign-off. Two edits are not neutral:
- **Feature REQ list:** "Each feature REQ (… REQ-010–REQ-015 …) has its own permission AC". REQ-013
  has no permission AC, and REQ-014.AC3 says "this REQ adds none". **Fix:** "REQ-010–REQ-012, REQ-015".
- **Catalogue row:** "`add_case`, `update_case`, `delete_case`, copying and moving cases (REQ-015)" now
  credits all case writes to REQ-015. **Fix:** "`add_case`, `update_case`, `delete_case` (REQ-012);
  copying and moving cases (REQ-015)".

"Not in v1" now includes "renaming or deleting a project", which goes beyond Q3 (Q3 covered completed
projects only) and is still the author's open question (Q7 below). Hold it until Q7 is answered, and
correct the log line.

### N3 [Minor] [Consistency] Results in a completed project
The precedence sentence ("the project's state is checked first") means every result write to a run
of a completed project gets the project error. But REQ-022.AC7 and REQ-031.AC4 promise the
REQ-021.AC4 closed-run error, and the *Read-only* list does not name results. **Fix:** add "results
(`add_result_for_case`, `add_results_for_cases`, `import_junit`)" to the list, and scope REQ-022.AC7
and REQ-031.AC4 to "a closed run of a project that is not completed" in their rounds.

### N4 [Minor] [Errors] Some request fields have no not-found message
*Identity* names `project_id|section_id|case_id|parent_id`, but `move_section` also takes `after_id`
and the copy and move routes take `case_ids`. **Fix:** add `after_id` and `case_ids` to the list. Also
define `update_project` with any body other than `is_completed: true`, for example: 400 "Only
is_completed: true is accepted."

### N5 [Minor] [Clarity] Message punctuation differs
REQ-010.AC5 "Close all runs before completing the project" has no full stop, but the other new
messages end with one. **Fix:** add the full stop.

## Human questions
- **Q7** The author's open question: REQ-002 "Not in v1" now says "reopening, renaming or deleting a
  project", but Q3 covered only *completed* projects. Can an Admin rename or delete a project that is
  not completed in v1?
  - A (recommended): no. Keep the line as written. No route exists for either, and REQ-010 stays one
    PR.
  - B: yes. This adds rename and delete routes, ACs, and a cascade rule for runs.

## Per-story notes (not findings)
- REQ-014: the out-of-scope line says Text→Steps is out of scope but also "decided in this REQ's
  refinement". Pick one.
- REQ-010.AC6: deleting a case removes its history, so last activity can move backwards. Say whether
  a delete counts as activity.
- REQ-015.AC1: say whether a copy writes a "created" history entry (REQ-012.AC7).
