---
req: REQ-040
title: Design tokens and theme
status: in-dev
round: 3
signoff_by: Jeff Sewell
signoff_at: 2026-12-22T20:00:12.675Z
req_hash: 73b5aef9e3e12f46
cases_hash: 7d277682bbfe3dfc
---

## Source
Chat 2026-12-21, owner option B (Jeff Sewell). Epic record `artifacts/refinement/EPIC-E/epic.md` (shared rules in the Epic E intro, `node scripts/req-slice.mjs EPIC-E`); its Decisions apply and are not reopened. Epic review 1 answered in epic.md.

## Assumptions
- [x] **Major** Assumption: token file path `apps/web/src/theme/tokens.css` and list `CONTRAST_PAIRS` in `apps/web/src/theme`.
- [x] **Minor** Assumption: spacing, type and radius values of AC2.
- [x] **Minor** Assumption: the extra colour tokens (surface, on-accent, border, disabled pair, three status pairs) of AC1.
- [x] **Minor** Assumption: focus ring on `:focus-visible` (AC5).

- [x] **Minor** Assumption: the base styles file is `apps/web/src/theme/base.css`; the stylesheet-text tests read the CSS files as text.

- [x] Accepted risk (owner 2026-12-21): WebKit layout is not verified in v1.

## Open questions
- [x] EPIC-E Q7 declined (no axe check in J1 for v1), see EPIC-E/epic.md Decisions.

## Decisions
- 2026-12-22 Jeff Sewell (chat): approved amending the pixel expectations of REQ-040-TC-020, 021 and 023 (outline width and offset) to the value Chrome snaps to whole device pixels; specified values unchanged.
- 2026-12-21 Jeff Sewell: confirmed all Assumptions (token and base file paths, scale values, extra colour tokens, focus ring) at sign-off.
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
| 1 | F1 [Major] layer of AC4, AC5 | fixed: intro *Verification*; AC4 and AC5 each name an L1 part (stylesheet text) and a browser-run part; owner decision (1) |
| 1 | F2 [Major] focus-visible on mouse | fixed: AC5 rewritten (link, button, input, textarea, select, checkbox; text inputs show the ring on any focus; no outline none or 0 outside a focus-visible rule) |
| 1 | F3 [Major] contrast test oracle | fixed: AC3 gives the ratio fixtures (21.00, 4.54, 4.48), the text and non-text fixture pair, unrounded comparison, failure for an undefined token or a non-6-digit value |
| 1 | F4 [Major] badge props | fixed: AC6 defines label, status, data-testid, white-space-only label, tsc checks |
| 1 | M1 | fixed: AC1 case-insensitive 6-digit hex, Use column not tested |
| 1 | M2 | fixed: AC2 spells the font stack, px units, L1 test for no @font-face or font URL |
| 1 | M3 | fixed: AC4 uses any signed-in user (PER-003) |
| 1 | M4 | fixed: AC3 adds the focus ring on --color-danger-bg 5.83 (non-text) |
| 1 | Missing AC7 | fixed: folded into AC1 (L1 part) and AC2, so the story stays at six ACs |
| 2 | M5 | fixed: AC5 allows outline none or 0 only in a rule whose selector contains :not(:focus-visible); .css files and style objects are checked |
| 2 | M6 | fixed: AC3 no longer tests the 6-digit hex rule (parsed as in AC1) |
| 2 | M7 | fixed: AC6 data-testid is a required string set on the root element |
| 2 | owner (1) | fixed: *Verification* and *Supported widths* say WebKit is not verified in v1 (accepted risk) |
| 3 | case review (a) | fixed: AC6 badge class `badge-S` and rules using `--color-S-text` and `--color-S-bg`; AC2 font check uses the Source scan file set and also scans index.html for font links and @import |

## Sign-off
(written by `node scripts/ready-check.mjs REQ-040 --signoff "<name>"`)
