---
req: REQ-043
title: Colour scan and retrofit of existing pages
status: in-test
round: 3
signoff_by: Jeff Sewell
signoff_at: 2026-12-21T23:56:07.013Z
req_hash: 7e96a115c95e8784
cases_hash: 8a9fff46c4845e1c
---

## Source
Chat 2026-12-21, owner option B (Jeff Sewell). Epic record `artifacts/refinement/EPIC-E/epic.md` (shared rules in the Epic E intro, `node scripts/req-slice.mjs EPIC-E`); its Decisions apply and are not reopened. Epic review 1 answered in epic.md.

## Assumptions
- [x] **Major** Assumption: scanner path `apps/web/src/theme/scan.ts`; the scan reads style objects and css/style template literals in .ts/.tsx, declaration values in .css.
- [x] **Minor** Assumption: the Completed badge uses the success pair; a disabled Sign in uses the disabled pair.
- [x] **Minor** Assumption: size risk, the retrofit may need splitting if the diff is too big (decide in review).

- [x] **Major** Assumption: the primary buttons are checked against the code by the adversary (review 2); "Add" actions are primary by owner decision.
- [x] **Minor** Assumption: role classes live in `apps/web/src/theme/components.css`.
- [x] **Minor** Assumption: the browser-run cases for REQ-043 are a bindings §7 item needing human approval at sign-off.

## Open questions
- [x] EPIC-E Q7 declined (no axe check in J1 for v1), see EPIC-E/epic.md Decisions.

## Decisions
- 2026-12-21 Jeff Sewell: build-time checks carry PER-003 as nominal persona (bindings §3 and digest updated); confirmed all Assumptions at sign-off.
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
| 1 | F1 [Blocker] which tokens each element gets | fixed: AC4 element-to-token map with the six primary buttons by data-testid; AC5 render tests; owner decision (3) Delete and status plain, alerts danger |
| 1 | F2 [Major] layer | fixed: *Verification*; AC4 and AC5 are L1, AC6 and the browser part of AC7 are browser-run (Chrome; WebKit by hand); owner decision (1) |
| 1 | F3 [Major] scan loopholes | fixed: intro *Source scan* scans var() fallbacks, ends a declaration at ; or }, skips comments and strings, scans fill, stroke, color, stopColor, floodColor; AC1 inputs added; variables and constants listed as not detected |
| 1 | F4 [Major] pair check inputs | fixed: AC3 limited to single var(--color-*) values in one block or style object, other values skip, one-sided blocks unchecked, negative inputs added |
| 1 | M1 | fixed: AC1 inputs by file type, case, multi-token, !important, comment and string negatives |
| 1 | M2 | fixed: scan is a pure scan(path, text) (L1); the tree walk AC2 is L2 |
| 1 | M3 | fixed: AC7 names the pages (Projects dashboard, Repository, case page) and the Case editor for readonly-alert |
| 1 | M4 | fixed: AC4 says forbidden-alert is the 403 alert on a save |
| 1 | M5 | fixed: intro *Source scan* and Depends on say REQ-042 creates the walker and REQ-043 adds the colour rules |
| 2 | F5 [Major] alert and field-error overlap | fixed: AC4 field-error lists exactly six messages; alert is every other role=alert; AC5 follows |
| 2 | M6 | fixed: case-title-error removed; link-style Cancel (case-cancel) gets link |
| 2 | M7 | fixed: AC7 readonly-alert shows when Edit case of a completed project opens; no save |
| 2 | M8 | fixed: AC6 names case-delete (PER-002), project-link, section-drop-position, project-add (PER-001) |
| 2 | M9 | fixed by owner decision (2): primary list is signin-submit, project-add, section-add, project-save, section-save, case-save, app-load-retry and the case-add link; AC4 and AC5 updated |
| 2 | M10 | fixed: bindings Deviations row and digest line added |
| 2 | owner (1) | fixed: AC6 says Chrome only; WebKit by hand removed |
| 3 | case review (a) | fixed: AC4 map gets a row for `badge-success`, `badge-warning`, `badge-danger`; AC7 says the Completed badge is `badge-success` |
| 3 | case review F8 | fixed: AC6 says section-drop-position is shown during a keyboard move (Space on a focused section row), not a mouse drag |

## Sign-off
(written by `node scripts/ready-check.mjs REQ-043 --signoff "<name>"`)
