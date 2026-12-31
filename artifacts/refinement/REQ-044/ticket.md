---
req: REQ-044
title: Layout parts and the Users page
status: ready
round: 7
signoff_by: Jeff Sewell
signoff_at: 2026-12-31T21:26:50.312Z
req_hash: 5a40a7ad9e6620d0
cases_hash: 56c85ac0e1b54234
---

## Source
Chat 2026-12-30 (Jeff Sewell): improve the look and feel of every page. Mockup https://claude.ai/artifact/A42RKWTnzaRoVJMgps3Xzw.

## Assumptions
- [x] **Major** Assumption: two new scale tokens (heading 20px, line height 1.5), page title line height 1.25; 48px body rows; 40px controls.
- [x] **Major** Assumption: page actions may go in the title band (REQ-042 listed this as out of scope).
- [x] **Major** Assumption: the Epic E browser-run deviation (approved for REQ-040 to REQ-043 in the bindings) extends to REQ-044 to REQ-049; the bindings and digest are updated once confirmed.

## Open questions
None.

## Decisions
- 2026-12-31 Jeff Sewell (chat): "I sign off REQ-044", with its 35 cases (9 browser-run). Told that review-7 reads NOT READY and that the F39/F40 wording and the case fixes were not re-reviewed.
- 2026-12-31 Jeff Sewell (chat): "approve them as is", clarified as "Mockups, requirements win": the mockups (https://claude.ai/artifact/A42RKWTnzaRoVJMgps3Xzw) are approved as the look; where they differ from a requirement, the requirement stays as written.
- 2026-12-30 Jeff Sewell (chat): "Yes, merge and fix". The Users page moves from REQ-045 into REQ-044.
- 2026-12-31 Jeff Sewell (chat): "Yes, fix them", accepting the four recommended answers to review-5: (Q1) the browser-run deviation and the WebKit accepted risk extend to REQ-044 to REQ-049; (Q2) heading 20px, line height 1.5 (title 1.25), rows 48px, controls 40px; (Q3) page actions may sit in the title band; (Q4) case-form field errors use `field-error`, not the filled `alert`.

## Findings log
- review-1 F1 fixed: every AC names its L1 and browser-run part.
- review-1 F2 fixed: parts are components with fixture tests; Users page (AC8) added from REQ-045. Panel, form field, actions group and page actions are still checked in the browser by the first story that uses them.
- review-1 F3 fixed: AC2 names .app-content, the title band and page-body.
- review-1 F4 fixed: class actions (AC3).
- review-1 F5 fixed: table-scroll wrapper, focusable and named (AC5).
- review-1 F6 fixed: 40px limited to text, email, password and single select (AC6).
- review-1 F7 fixed: h2 and h3; page-title line height 1.25 (AC1).
- review-1 F8 fixed (AC7). F9 fixed: testids added to the Epic E list. F10 fixed: header row not counted (AC5). F11 fixed (AC1).
- self-check: 2 fixes (AC3 browser-run part, AC5 data-testid for the focusable wrapper).
- review-2 F12 fixed: each deferred check names its REQ (REQ-045.AC7, REQ-046.AC8 added).
- review-2 F13 fixed: every page and state under the shell has one page-body (AC2).
- review-2 F14 fixed: band changes scoped to .app-content; /signin checked (AC2).
- review-2 F15 fixed: long text and wide element are set in the page by the test (AC5, AC8).
- review-2 F16 fixed (AC7). F17 fixed: testid repeats, told apart by name (AC5).
- self-check: 1 fix (the 80-character title check moved to REQ-046; the Projects title is fixed text).
- review-3 F18 fixed: page-body is the direct parent of the page's blocks, tested on the case page (AC2).
- review-3 F19 fixed: select height run by REQ-048.AC8. F20 fixed: Not found and Not allowed added to the L1 part.
- self-check: 0 fixes (AC2, AC6).
- review-4 F21 fixed: direct children of page-body have margin 0, covered by the L1 stylesheet-text test (AC2).
- review-4 F22 fixed: a form or a named section counts as one block (AC2).
- self-check: 0 fixes (AC2).
- review-5 F23 fixed: bindings and digest now say REQ-040 to REQ-049.
- review-5 F24 fixed: AC5, AC8 and the Epic E *Supported widths* rule check app-content and the wrapper.
- review-5 F25, F26 fixed: margin rules for page-body, panel, form-field and filter bar; lone buttons and links wrapped in actions (AC2, AC4, AC6; REQ-045.AC7).
- review-5 F27 fixed: FormField errors are field-error (AC6). F28 fixed: the heading checks use the Test page's "Results" (AC2).
- review-5 F29 fixed: page-body is the existing root; block list and states named (AC2). F30 fixed: decisions above.
- review-5 F31 to F35 fixed (AC7, AC5, AC6, AC2, AC1).
- self-check: 0 fixes (AC1, AC2, AC4 to AC8).
- review-6 F36 fixed: forms and labelled sections in page-body space their own children (AC2); REQ-046 takes over the browser check.
- review-6 F37 fixed: a story may give a lone panel button a width (AC4). F38 fixed: REQ-048 depends on REQ-043.AC4.
- self-check: 0 fixes (AC2, AC4).
- review-7 F39 fixed: the browser check measures heading to case list as PER-004 (AC2); the REQ-046 takeover line is removed.
- review-7 F40 fixed: actions wraps lone buttons in page-body and in the columns AC2 makes. Both use the reviewer's wording.
- self-check: 0 fixes (AC2).
- review-cases-1 F41 to F48 fixed: TC-004, 007, 008, 011, 025, 026, 027, 029 updated; TC-034 and TC-035 added.
