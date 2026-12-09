# Adversarial review — REQ-011 Sections — round 3
Verdict: **READY** — 0 Blocker · 0 Major · 1 Minor · risk 3×2 = 6 (High: AC2 deletion, AC4 permissions → 3-way)

## Previous findings
- N1 resolved (AC3 keyboard drag; owner decision) · N2 resolved (AC3 `after_id` = self) · N3 resolved (AC6 400 "Only name is accepted."; AC5 order names AC6) · N4 resolved (intro cites *Names* only)
- Assumptions: display_order 1-based, move defaults, bottom-edge drop, all settled by owner Decisions and reflected in AC3/AC6.

## New findings
- N5 [Minor] [Errors] AC6: a body that has an extra field and also an invalid name (e.g. `{ "name": "", "parent_id": 1 }`) has two possible 400 messages. Fix: `the extra-field check runs before the name rules`, so the expected result is "Only name is accepted.".

## Test-design notes (changes only)
- Position classes: add drop at bottom edge, and keyboard pick up / move / drop / Escape. Escape means no request is sent. Both are L1 component tests that check the `move_section` body.
- `update_section` body classes: name only · name + extra field · extra field only · empty body.
- display_order boundaries: first sibling = 1; after a delete or move the siblings are 1..n with no gaps.
