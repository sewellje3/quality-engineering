# Adversarial review — REQ-011 Sections — round 2
Verdict: **NOT READY** — 0 Blocker · 1 Major · 3 Minor · risk 3×2 = 6 (High: AC2 deletion, AC4 permissions → 3-way)

## Previous findings
- F1 resolved (AC3; Q2 A) · F2 resolved (AC6, AC7, intro *Repository page*) · F3 resolved (AC1) · F4 resolved (AC2; Q1 A) · F5 resolved (AC5 order)
- M1 resolved · M2 resolved · M3 accepted as a test-design task (carried to the cases step)

## Assumptions (Major) — view for the owner
- **display_order 0-based, no gaps, renumbered (AC6):** agree with the contiguous renumbering. One option to weigh: TestRail's `display_order` starts at 1, so 1-based suits a TestRail-compatible API (REQ-030) better. Either value is testable.
- **move_section: absent `parent_id` = current parent; null/absent `after_id` = first place (AC3):** agree. Add the missing case from N2.
- **Drop zones (AC3):** agree, with one addition: the bottom edge of a row places the section after that row. Without it, no drop puts a section last among the top-level sections, so only Move down can. Keyboard use: see N1.

## New findings
### N1 [Major] [NFR] AC3 — moving to another parent works only by mouse
**Quote:** AC3 "Move up and Move down … stay within the siblings"; "Drag-and-drop calls `move_section` … on the body of another row makes it the last child of that row".
**Problem:** After Q2 A the only UI path to another parent is drag-and-drop. Move up/down can't do it. NFR-2 requires keyboard access.
**Failure mode:** A keyboard-only user can't move a section to another parent. The NFR-2 check fails, and the UI no longer matches the API's `parent_id`.
**Fix:** append to AC3: `Drag-and-drop is keyboard operable: with a section-row focused, Space picks it up, arrow keys move through the same drop positions, Space drops (the same move_section call) and Escape cancels with no request.` (An alternative is a "Move to…" control with a parent picker. That adds a control, so the keyboard version is preferred.)

## Minor
- N2 [Inputs] AC3 does not say what happens when `after_id` equals the section being moved. Fix: `after_id equal to section_id → 400 "Field :after_id is not a valid ID."`.
- N3 [Parity] AC6 "any other field in the body is ignored": `update_section` with `parent_id` returns 200 and moves nothing, so the caller thinks the section moved. *Routes* rejects extra fields on `update_project`. Fix: `any field other than name → 400 { "error": "Only name is accepted." }`, or keep the Minor assumption if the owner prefers.
- N4 [Consistency] The intro text "name (EPIC-B intro *Names*, 1–250 characters)" restates *Names*. Cite it only; AC1 keeps the messages.

## Test-design notes (changes only)
- Add to the position class: `after_id` = self (N2), and drop at top edge, bottom edge and body. Add to the keyboard path: pick up, move, drop, Escape (N1, L1 component test of the `move_section` body).
- `project-link` (intro *Repository page*) is proven in REQ-011's cases, as the log says.
