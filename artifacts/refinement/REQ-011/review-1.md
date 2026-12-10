# Adversarial review — REQ-011 Sections — round 1
Verdict: **NOT READY** — 1 Blocker · 4 Major · 3 Minor · risk 3×2 = 6 (High: AC2 data deletion, AC4 permissions → 3-way)

## Findings
### F1 [Blocker] [State] AC3 — what `move_section` may do, and what the UI may do
**Quote:** AC3 "Sections can be reordered by drag-and-drop or "Move up/down" (`move_section`)"; *Routes* "`move_section/{section_id}` (body `parent_id`, `after_id`)".
**Problem:** The body takes `parent_id` (reparent) but AC3 says only "reordered". Undefined: drag into another section, `after_id` null or not a child of `parent_id`, a parent that is the section or a descendant (cycle), a parent in another project, a sibling-name clash after the move (*Names*), Move up on the first sibling (epic per-story note).
**Failure mode:** a cycle orphans a subtree; UI and API differ (parity); a reparent creates a name clash.
**Fix:** `- AC3 move_section/{section_id} (body parent_id: a section ID of the same project or null for top level; after_id: a child of parent_id, or null for first place) puts the section and its subtree there and returns 200 with the section. Errors (400): parent_id is the section or one of its descendants → "A section can not be moved into itself or its subsections."; after_id not a child of parent_id → "Field :after_id is not a valid ID."; parent in another project → "Field :parent_id is not a valid ID."; a sibling with the same name → the AC1 clash message. Move up/down (section-move-up, section-move-down) swap with the previous/next sibling and are not rendered on the first/last sibling. Drag-and-drop calls move_section with the same body <and can / can not drop into another section>.`
**Human question:** Q2.

### F2 [Major] [Outputs/Parity] AC1–AC3 — no request bodies, response shapes, list order or UI
**Problem:** Nothing gives the `add_section` body (name, `parent_id`), the section shape, the `get_sections` envelope and order, what `update_section` may change, the `delete_section` response, the repository page route, its empty state or any data-testid (NFR-3). No REQ defines the page that shows the section tree. REQ-010 set all of these (AC1, AC2, AC7).
**Failure mode:** nesting and order are UI-only and not a journey (bindings §2), so AC1 and AC3 have no layer (TP §3.1).
**Fix:** `- AC6 add_section/{project_id} (body name, optional parent_id, null = top level; a new section goes last among its siblings), update_section (body name only) and move_section return 200 with the section { id, project_id, parent_id (or null), name, depth (0 = top level), display_order }; delete_section returns 200 {}. get_section returns it; get_sections returns { offset, limit, size, _links, sections } (REQ-030.AC3) in tree order: depth-first, siblings by display_order. - AC7 The project's repository page /projects/:project_id shows the tree (data-testid="section-row" per section, indented by depth) in the AC6 order; with no sections "No sections yet." (sections-empty). Controls: section-add, section-add-child (per row), section-edit, section-delete, section-move-up, section-move-down; form section-name-input, section-save, section-cancel (Cancel stores nothing).`

### F3 [Major] [Inputs/Errors] AC1 — name messages, parent rules and double submit
**Quote:** AC1 "names are unique among siblings per EPIC-B intro *Names*"; *Names* "Each API **400** message equals the UI inline message".
**Problem:** No message text, no place to show it, no rule for a missing or non-string name, an unknown `parent_id`, or two concurrent adds of the same name (REQ-010.AC1 gave all of these).
**Failure mode:** no oracle (TP §4.5); two quick adds create "Login" twice.
**Fix:** `Name errors are 400 { "error": "<message>" } and the same text inline (data-testid="section-name-error"); the form stays open with its values: blank, missing or non-string → "Name is required."; over 250 → "Name must be at most 250 characters."; sibling clash → "A section with this name already exists here.". An unknown or other-project parent_id → "Field :parent_id is not a valid ID.". Save is disabled while pending, and the database enforces sibling uniqueness (top-level sections included), so of two concurrent adds one gets the clash message.`

### F4 [Major] [State/Data] AC2 — when the confirmation appears, what it says, what the API does
**Quote:** AC2 "Deleting a section that contains cases requires confirmation, then deletes it with its subsections and cases".
**Problem:** "Contains cases" does not say whether cases in subsections count; an empty section with subsections has no rule (epic per-story note). No confirmation text, testids or Cancel rule. The API has no confirmation step, and the text does not say so. Atomicity is not stated.
**Failure mode:** a section whose cases sit in a child goes with no prompt; a partial delete leaves orphan cases still in `case_count`.
**Fix:** `- AC2 Delete (section-delete) opens "Delete section <name>? This deletes <n> subsections and <m> cases." with Confirm and Cancel (section-delete-confirm, section-delete-cancel), counting the whole subtree; Cancel sends no request. delete_section deletes at once (no confirmation in the API), in one transaction: the section, its subtree and their cases are gone or nothing is. Afterwards their IDs return the Identity 400, and the project's case_count drops by <m>; last activity is unchanged (REQ-010.AC6).`
**Human question:** Q1.

### F5 [Major] [Roles/State] AC4, AC5 — order of checks not stated for this REQ
**Quote:** AC5 "the same request by a Viewer gets the REQ-002.AC2 **403** (role before state)".
**Problem:** REQ-012.AC9 and REQ-015.AC6 add "also for a section ID that does not exist"; REQ-011 does not. The order of name/ID errors vs the read-only error (REQ-002 steps 3, 4) is not stated (REQ-010.AC3 states its own).
**Failure mode:** A Viewer learns which section IDs exist; tests for the completed project disagree on 400 message.
**Fix:** append to AC5: `Checks run in this order: role (403, also for an ID that does not exist), IDs, body (AC1, AC3 errors), completed project. In a completed project the tree shows no section controls for any role (*Read-only*).`

## Minor
- M1 [NFR] AC1 "any depth": name a tested bound, e.g. "depth is not limited; a tree 50 deep and 5,000 cases under NFR-1 loads in < 1 s", and say whether delete and tree queries are iterative.
- M2 [Consistency] AC5 restates the *Read-only* role/state rule in prose; cite *Read-only* and REQ-002 and keep only the REQ-011 writes list.
- M3 [Data] Carried TC-029 is supported only partly: REQ-011 ships the child section, REQ-012 ships `add_case` and `delete_case`. Add `REQ-011.AC1` to its refs, keep it `planned` until REQ-012, and add a REQ-011 case for F4's case_count drop after a cascade (cases created with a seed builder).

## Test-design notes
| Parameter | Classes | Boundaries |
|---|---|---|
| name | valid · blank/whitespace · missing/non-string · over max · sibling clash (case-insensitive) · same name under another parent (valid) | 1, 250, 251 after trim |
| parent | null (top level) · existing same project · unknown · other project · self/descendant (move only) | depth 0, 1, deep (M1) |
| position (move) | first (after_id null) · middle · last · after_id not a sibling | first/last sibling |
| subtree content (delete) | empty leaf · empty with subsections · cases direct · cases only in descendants | 0, 1 case |
| role | Admin · Lead · Tester (PER-003) · Viewer | — |
| project | open · completed | — |
States: section exists → deleted (terminal; ID not reused). Project open → completed (all writes refused).
Pairwise: AC2 delete is High → 3-way over role × subtree content × project state (exhaustive is 32 rows, so run all); constraint: Viewer → 403 whatever the rest. AC1/AC3 validation are single-parameter: classes + boundaries, one invalid value per case. Layers: rules L3 (Supertest), tree order and depth L1 (`packages/core`), confirmation text and Move up/down rendering L1 component; drag-and-drop L1 component checks the `move_section` body; no L4 (not in J1–J5).

## Human questions
- **Q1** (F4) AC2 "Deleting a section that contains cases requires confirmation". When is the confirmation shown? A: on every section delete, with subtree counts (recommended: one code path, and deleting an empty subtree also loses work); B: only when the section or any descendant has cases; C: only when the section itself has cases (as literally written).
- **Q2** (F1) AC3 "Sections can be reordered by drag-and-drop or "Move up/down" (`move_section`)". Can a section be moved under another parent? A: yes, in the API (`parent_id`) and by dragging onto a section in the UI; Move up/down stay within siblings (recommended: the route already takes `parent_id`, and API/UI parity holds); B: API only, the UI only reorders (parity gap, document it); C: no, `parent_id` must equal the current parent (400 otherwise).

## What is solid
Out of scope (not findings): section description, section history. Solid: role-before-state and the read-only scope are explicit (AC4, AC5) and cite the settled decisions; the cascade cites *Cascade and history* instead of restating it.
