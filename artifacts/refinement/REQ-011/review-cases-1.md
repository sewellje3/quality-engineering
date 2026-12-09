# Coverage review: REQ-011 Sections cases, round 1
Verdict: **NOT READY**: 0 Blocker · 3 Major · 4 Minor. Risk 3×2 = 6, High tier for the delete and permission cases.
Pairwise `--check` passes for TC-033 (32/32, exhaustive) and TC-034 (33 rows, 3-way, exclusion recorded).

## Known points
- **Carried REQ-010-TC-029:** acceptable. The key is kept and the origin is in coverage.md. It no longer appears in REQ-010.cases.json, so the key is not duplicated. It stays `planned` until REQ-012. The owner confirms it at sign-off.
- **NFR-1 at API level only (TC-041):** acceptable because the gap is recorded as weak coverage. Say whether "under 1 s" applies to each page or to all pages together (see m4).
- **Keyboard drag at L1 only:** acceptable, since there is no journey (bindings §2). One drop position is missing (m1).

## Findings
### C1 [Major] [Move] TC-037, TC-004: a lenient move passes every case
**Problem:** Every `after_id` in the move cases names the *last* sibling (B1 under B, C at top level, T2 in TC-004), or is null or absent. The only row with `parent_id` absent moves 'A', which is already top level, so "absent = current parent" can't be told apart from "absent = null". No case moves a section downward within its own parent to a middle position.
**Failure mode:** These implementations would all pass every case: (a) any non-null `after_id` appends the section last; (b) an absent `parent_id` is read as null; (c) the off-by-one where the target index is computed before the section is removed from its old place. Move up and Move down (TC-010 sends `after_id: A` for 'C') would then misplace sections in the API, and no case would catch it.
**Fix:** Add rows to TC-037, starting each from top-level A, B, C and 'B' > 'B1', 'B2', 'B3':
`move_section/{A} { after_id: B }` → B 1, A 2, C 3 (same parent, downward, middle) ·
`move_section/{C} { after_id: A }` → A 1, C 2, B 3 (upward, middle) ·
`move_section/{B3} { after_id: B1 }` (parent_id absent, B3 is a child) → 200 with parent_id B, B1 1, B3 2, B2 3.
Add the same "middle" and "downward within the parent" rows to TC-004 (L1).

### C2 [Major] [Order of checks] TC-034, TC-035: two of the AC5 order pairs are untested
**Quote:** AC5 "role (403, also for an ID that does not exist), IDs, body (...), completed project".
**Problem:** TC-034 sends only valid bodies, and TC-035 tests only body before state. Nothing tests role before body, or IDs before body.
**Failure mode:** A handler that validates the body before the guard or the ID lookup passes every case. A Viewer would then get "Name is required." instead of 403, which reveals validation rules to a role without the action.
**Fix:** Add a decision-table case at L3 (Standard):
PER-004 `add_section/{Demo} { name: '' }` → 403 ·
PER-003 `update_section/999999 { name: '' }` → 400 "Field :section_id is not a valid ID." ·
PER-003 `move_section/999999 { parent_id: 999999 }` → "Field :section_id is not a valid ID." ·
PER-001 in a completed project, `add_section/{Demo} { name: 'N', parent_id: 999999 }` → "Field :parent_id is not a valid ID.", not the read-only error.
**Human question (only if the author reads it differently):** Are `parent_id` and `after_id` checked at the AC5 "IDs" step (the *Identity* list names them), before name errors? Recommended: yes.

### C3 [Major] [Identity] No case checks that a deleted ID is never reused
**Quote:** EPIC-B *Identity*: "IDs are integers assigned once and never reused, also after a delete". AC2: "Afterwards their IDs return the ... 400".
**Problem:** No case adds a section after deleting the section with the highest ID.
**Failure mode:** In SQLite, `INTEGER PRIMARY KEY` without `AUTOINCREMENT` reuses the maximum rowid after it is deleted. The deleted ID would then resolve to the new section. AC2's 400 would silently stop holding, and a stale client would update or delete the wrong section. This is in the High tier (data deletion).
**Fix:** Add a row to TC-030 (or a new L3 case): delete the most recently created section 'Lockout', then `add_section { name: 'New' }` → its id is greater than Lockout's id, and `get_section/{Lockout}` still returns 400 "Field :section_id is not a valid ID.".

## Minor
- m1 TC-012: the keyboard drag never reaches a *body* drop, which is the other-parent path from review-2 N1. Add a row: arrow keys to the body of 'A', then Space → `{ parent_id: A, after_id: <last child> }`.
- m2 TC-033: the fixture holds only 'S', so over-deletion (all sections or all cases of the project) passes all 32 rows. Add a sibling 'Keep' with 1 case to the Given, and check in every `expect_deleted_200` row that it survives.
- m3 TC-038 / TC-034: `after_id` 999999 or deleted, and `update_section` or `move_section` on a *deleted* section ID (a soft-delete filter that was forgotten), are untested. Add the rows to TC-038 and TC-030.
- m4 TC-029: the race may never happen, because one Node process and the SQLite writer serialise the two requests, so the case can pass without testing anything. Assert instead that a unique-index violation is mapped to the clash 400 (insert the sibling between the check and the write through a seed hook), or mark the case as backed by TC-024. In TC-041, say "each page under 1 s".

## Test-design notes
The layer split (L1 23 · L2 2 · L3 17 · L4 0) is pyramid-shaped, and no case duplicates REQ-010. The cascade tier and the strength match bindings §4.
The cascade checks are TC-030 (siblings survive and are renumbered), TC-031 (other cases counted) and TC-025 (atomic). With C3 and m2, the High-tier delete is fully covered. The *Cascade and history* clause "runs keep their snapshot" can only be tested after REQ-021: note it in coverage.md as deferred.

## What is solid
Exact messages are given everywhere. The fault-injection case for atomicity (TC-025) is good. The L2 null-`parent_id` uniqueness case (TC-024) catches a real SQLite trap. The extra-field check is ordered first (TC-036), and TC-033 is exhaustive at 32 rows.
