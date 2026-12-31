---
req: REQ-008
title: Restore unsaved work after re-sign-in
status: draft
round: 1
issue:
---
## Source
Split from REQ-005 by decision 2026-12-08 (Jeff Sewell, REQ-005 review-1 F6, Decision "AC count / unsaved work", option B: move REQ-005.AC8–AC10 to a new REQ-008, built after the first real create or edit form exists). Origin: REQ-001 Decision Q2 (2026-12-07, "unsaved work when the session expires mid-save" → kept and restored) and REQ-005 Decision "401 Not signed in on a save" (2026-12-08, option A: any 401 on a save keeps the unsaved work and redirects to Sign in with the return target). Decisions are recorded in artifacts/refinement/REQ-005/ticket.md. requirements/tcm-requirements.md (Epic A). No GitHub issue yet.

Moved: REQ-005.AC8 → REQ-008.AC1 (widened from "Session expired" to any 401 by the decision above), REQ-005.AC9 → REQ-008.AC2 (adds "by the return target or by navigation", REQ-005 review-1 F6), REQ-005.AC10 → REQ-008.AC3; the REQ-005 intro "Unsaved work" rule → REQ-008 intro.

2026-12-08 (REQ-005 split, Decision "split REQ-005 (16 ACs)"): the redirect to Sign in with the return target and `&reason=expired` moved to the new REQ-009; REQ-008.AC1 now cites REQ-009.AC7 and REQ-009.AC2 (were REQ-005.AC13 and REQ-005.AC2), and "Depends on" gains REQ-009 (redirect with the return target).

To carry into refinement (from REQ-024 review-2 F11, 2026-12-30): "Add run filters are not restored" (the ticks are).

## Assumptions
- [ ] **Major** Assumption (moved from the REQ-005 ticket, Decision Q2): "Unsaved work" is the field values of the create or edit form open when a save is rejected with 401 (Case editor including steps, result in the Test execution panel, Add run including case selection, Add user and the row role select of REQ-007, and the other create/edit forms). It is kept in the browser only, in that tab's `sessionStorage`, keyed by user id and page path (pathname + search, not the hash), and never sent to the server except by the user's own later save. It is restored only for the same user in the same tab, with the notice "Unsaved changes restored. Save to keep them." (`role="status"`, `data-testid="unsaved-restored"`), and is not saved automatically. It is deleted when restored, when a different user signs in in that tab (AC3), or when the tab is closed; it is not restored in another tab or browser (REQ-008 intro, AC1–AC3). Round 2 of REQ-005: widened from "Session expired" to either 401 body by Decision 2026-12-08.
- [ ] **Major** Assumption: When another tab's sign-in or sign-out moves this tab to `/projects` or `/signin` (REQ-009.AC8, was REQ-005.AC14; split 2026-12-08), the values of a form open in this tab are not kept: no save was rejected, so REQ-008.AC1 does not apply (REQ-005 review-1 F5 suggested keeping them under the old user's key).

## Open questions
- [ ] **Major** Q: How does each form come under REQ-008? (options: A — each REQ that ships a create or edit form (REQ-007, REQ-012, REQ-021, REQ-022 and later ones) gains one AC "a save rejected with 401 keeps and restores the form per REQ-008", and its cases prove it for that form / B — REQ-008 is a shared form mechanism, proven on every form that exists when REQ-008 is built; later forms are covered only if their own REQ says so; recommended: A, because REQ-005 review-1 F6 found that without an AC per form each later form must remember to opt in, and the oracle per form (which fields, which page path) lives in that form's REQ.)
- [ ] **Minor** Q: Risk tier of REQ-008. The kept values are another user's data if the key or the AC3 deletion fails, which is close to the High tier of docs/testing-principles-bindings.md §4 (permissions and security), but REQ-008 is not on that list. (options: A — High, 3-way / B — Standard, 2-way; recommended: A, because AC3 is a privacy rule between users; changing a risk tier needs a human, bindings §7.)

## Decisions

## Findings log
| Round | Finding | Author response |
|---|---|---|

## Sign-off
