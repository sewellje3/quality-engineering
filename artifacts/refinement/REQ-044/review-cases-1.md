# Adversarial review — REQ-044 test cases — round 1
Verdict: **NOT READY for sign-off** — 0 Blocker · 3 Major · 5 Minor (33 cases: 24 L1, 9 browser-run)

Checked against the current REQ-044 text, Epic E, TP §7.1 and the app's markup (read only). No case was run.

## Does the requirement block a case?
No. The F39 and F40 wording in AC2 is applied as proposed, is consistent with REQ-046, and can be tested. F36, F39 and F40 are resolved.

## Findings
### F41 [Major] [Consistency] TC-011 — three of its seven rows are undone by later stories
**Quote:** "the control's parent element has class actions".
**Problem:** `project-add` (REQ-045.AC2), `case-add` (REQ-046.AC2) and `run-close` (REQ-049.AC1) move to `page-actions`. Their parent then has class `page-actions`; AC7 does not give it class `actions`.
**Failure mode:** a signed-off case fails on three correct builds, each needing a new sign-off (same problem as F28 and F39).
**Fix:** test the rule, not the place. Then: `the control is shown; no button or link is a direct child of page-body, or of a form or labelled section that is a direct child of page-body`. Keep the seven rows.

### F42 [Major] [Coverage] AC2 — no case covers the buttons of the forms that become columns
**Problem:** AC2 now makes a form in `page-body` a column. In the app the buttons are direct children of these forms: `project-save` and `project-cancel`, `section-save` and `section-cancel`, `run-save` and `run-cancel`, `case-save` and `case-cancel`, and `result-save`, `result-pass-next` and `result-cancel`. TC-011 has no form row, and TC-017 only reads the stylesheet.
**Failure mode:** every one of these buttons becomes full width and they stack, on five forms, and all 33 cases pass.
**Fix:** add an L1 case (AC2, AC3): one row per form, Add project · Add section (top level) · Add run · Edit case · Add result. Then: `the form's buttons and its Cancel share one parent with class actions; none is a direct child of the form`.

### F43 [Major] [Coverage] TC-008 — "loading · load failed" names no page
**Problem:** the markup differs per page. The Case page, Add case, Edit case, Test page and Add result page render their loading and failed text with no root element; so does the read-only alert on Add case and Edit case. These are the states AC2 means by "a state with no single root". One row each lets a developer pick a page that already has a root, such as Users or Projects.
**Failure mode:** those five pages ship without `page-body` while loading or failed, and TC-008 passes.
**Fix:** give loading and load failed one row for each of: Case page · Add case · Edit case · Test page · Add result · Users (a page with a root). Add a row for Edit case in a completed project (`readonly-alert`). Add to Then: `the message of the state is a direct child of page-body` (loading, load failed and read-only rows). Personas: PER-002 for Add and Edit case, PER-003 for the others, PER-001 for Users.

### Minor
- F44 TC-007 — the block list has a literal "table", but a `DataTable` table sits in its `table-scroll` wrapper, so the Users row fails as written. "A root that had a data-testid keeps it" gives no expected values. Fix: `a table or its table-scroll wrapper`, and a testid column: `projects-dashboard`, `repository-page`, `case-editor` (Add, Edit), `case-page`, `runs-page`, `add-run-page`, `run-page`, `test-page`, `execute-page`, `admin-users`.
- F45 TC-004 — "the same as before this story" is not an expected value. Fix: `.app-content-plain declares padding: var(--space-5); .title-band declares margin calc(-1 * var(--space-5)) calc(-1 * var(--space-5)) var(--space-5) and padding var(--space-4) var(--space-5); .app-content .title-band has top and side margins calc(-1 * var(--space-6))`.
- F46 TC-029 — AC7 drops `false` and `null` entries, but no case mixes them with real controls. Fix: add the row `[Edit, false, Delete]`: exactly two controls, in that order.
- F47 TC-025, TC-026 — Sign in's field errors have no `role` today and AC6 keeps that. Fix: TC-026 gets a row without `role` (no `role` attribute rendered); TC-025 also checks that the input has no `aria-describedby`.
- F48 TC-027 — two conditions in one case (TP §2.4): the 40px height, and the field's gap, label weight and margins. Fix: move the second Then to its own case.

## Coverage summary
| AC | Result |
|---|---|
| AC1, AC3, AC5, AC8 | covered |
| AC2 | gaps F41 to F43 |
| AC4 | covered at L1; browser part in REQ-045 |
| AC6, AC7 | covered at L1 with F46, F47; browser parts in REQ-045, 046, 048 |

Layers: right, pyramid-shaped, no journey claimed; the browser-run cases fit the extended Epic E deviation. Pairwise: rightly not used. Personas: valid. The colours in TC-023 match the tokens.

## What is solid
TC-024 and TC-033 measure `app-content` and the wrapper, so they can fail. TC-015 and TC-016 measure spacing that the later stories keep.

## Questions for a human
None now. Sign-off will also approve the 9 browser-run cases (bindings §7).
