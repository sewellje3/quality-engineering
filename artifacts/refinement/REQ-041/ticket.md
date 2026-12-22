---
req: REQ-041
title: App shell and navigation
status: in-dev
round: 3
signoff_by: Jeff Sewell
signoff_at: 2026-12-22T20:24:52.229Z
req_hash: ada8189717b288f4
cases_hash: 2f4d5e3965d3bae6
---

## Source
Chat 2026-12-21, owner option B (Jeff Sewell). Epic record `artifacts/refinement/EPIC-E/epic.md` (shared rules in the Epic E intro, `node scripts/req-slice.mjs EPIC-E`); its Decisions apply and are not reopened. Epic review 1 answered in epic.md.

## Assumptions
- [x] **Major** Assumption: the J1 L4 cases find the display name and Sign out by data-testid (epic.md).
- [ ] **Minor** Assumption: side nav 240 px; no-shell column up to 480 px.
- [ ] **Minor** Assumption: a Skip to content link; Runs and Milestones appear only when REQ-020 and REQ-021 add their routes.

- [x] **Minor** Assumption: the side nav is `position: sticky` or fixed at full viewport height so the user area stays at the bottom.
- [ ] **Minor** Assumption: the browser-run cases for REQ-041 are a bindings §7 item (L4-style, not a journey) needing human approval at sign-off.

- [x] Accepted risk (owner 2026-12-21): WebKit layout is not verified in v1.

## Open questions
- [x] EPIC-E Q7 declined (no axe check in J1 for v1), see EPIC-E/epic.md Decisions.

## Decisions
- 2026-12-22 Jeff Sewell (chat): approved amending REQ-041-TC-021 (side-nav height within 1 px of window.innerHeight) and TC-022 (reload /projects instead of clicking an empty area before Tab).
- Owner decisions 2026-12-21 in EPIC-E/epic.md (palette, layout, widths, dark mode out, split, status pairs, header wording, project-scoped nav, colours-only scan, nav order, load error in the shell).
- 2026-12-21 Jeff Sewell: visual checks (computed colours, focus ring, no sideways scroll at 1024 and 1440, title wrapping) = agent browser-run cases in Claude in Chrome plus L1 tests on the CSS and source text; no new automated browser tests, no change to signed-off J1 or J2 cases; WebKit by hand. Browser-run cases are L4-style with steps, not journeys J1 to J5: a bindings §7 item for human approval at sign-off.
- 2026-12-21 Jeff Sewell: the "Cases" nav item goes to /projects/:project_id from Add case, Case page and Edit case; the app-name link nav-home is removed.
- 2026-12-21 Jeff Sewell: Delete buttons and role="status" success messages stay plain; error alerts use the danger pair; REQ-043 holds the element-to-token map.
- 2026-12-21 Jeff Sewell: case page title is "Case C<id>" (the case's own title stays as a sub-heading); a page whose own data fails to load shows "Something went wrong".
- 2026-12-21 Jeff Sewell: WebKit layout is NOT verified in v1; the owner accepts the risk (Chrome is browser-run; L1 tests are browser-independent). This replaces "WebKit checked by hand".
- 2026-12-21 Jeff Sewell: every "Add" action is primary: project-add, section-add and case-add (a Link styled as a primary button).
- 2026-12-21 Jeff Sewell: approved deviation: browser-run cases outside J1 to J5 are allowed for Epic E visual checks; recorded in docs/testing-principles-bindings.md Deviations and the digest (testing-principles.md untouched).

## Findings log
| Round | Finding | Author response |
|---|---|---|
| 1 | (no review yet) | intake; epic findings F1 to F8 and M1 to M4 answered in EPIC-E/epic.md |
| 1 | F1 [Blocker] no layer for AC1, AC6, AC7 | fixed: intro *Verification* (owner decision (1)); each AC has an L1 part and a browser-run part; bindings §7 note in Depends on |
| 1 | F2 [Major] Cases cannot go back | fixed: AC4 navigates to /projects/:project_id when the path differs (owner decision (2)) |
| 1 | F3 [Major] nav-home | fixed: AC2 removes nav-home; intro *data-testids* carve-out |
| 1 | F4 [Major] AC6 container and fixture | fixed: app-content overflow-x auto, 2000 px test element added by a do step, side nav full height and fixed while content scrolls |
| 1 | F5 [Major] AC7 element | fixed: app-content-plain main with title-band first, width and equal margins, body background |
| 1 | M1 | fixed: AC5 Tab goes to Sign out; skip link visible on focus only |
| 1 | M2 | fixed: navItemsFor(role, pageRoutes, projectContext) named in the intro of the story |
| 1 | M3 | fixed: AC3 begins The active item is the one this list gives |
| 1 | M4 | fixed: AC8 and AC2 define side-nav-user as the last child, outside the Main nav |
| 1 | M5 | fixed: AC2 says Repository and Add case show project items at once and remove them on forbidden, Not found or data failure |
| 2 | F6 [Major] WebKit has no case | fixed by owner decision (b): WebKit layout is not verified in v1, risk accepted 2026-12-21; *Verification* and *Supported widths* reworded; browser-run part runs in Chrome |
| 2 | M6 | fixed: AC1 names `apps/web/src/shell/shell.css` with classes .side-nav, .app-content, .app-content-plain; AC6 and AC7 cite them |
| 2 | M7 | fixed: AC6 browser-run adds a scroll-to-end step and a check that side-nav-user is in the viewport |
| 2 | M8 | fixed: the two settled Assumptions are ticked |
| 3 | case review (c) | fixed: AC6 browser-run steps are plain text steps, the schema has no viewport, scroll or computed-style operation |
| 3 | case review (d) | fixed: AC4 drops the REQ-008 leave-rules example |

## Sign-off
(written by `node scripts/ready-check.mjs REQ-041 --signoff "<name>"`)
