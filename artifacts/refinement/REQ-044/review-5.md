# Adversarial review — REQ-044 Layout parts and the Users page — round 5 (independent, full)
Verdict: **NOT READY** — 1 Blocker · 7 Major · 5 Minor · risk 2×3 = 6 (TP tier: Standard)

First review by someone other than the author. Findings were formed before reading reviews 1 to 4.
"Measured" = the AC's rules added to the app's real stylesheets (`main.tsx` import order) on a static
page in headless Chrome, 1024 px window; the app itself was not run.

## Previous findings
- F21 (margins) **not fully resolved**: see F25. F16 (empty `page-actions`) **partly resolved**: see F31.
- F15 (test data) resolved, but its check cannot fail: see F24.
- Other earlier findings: resolved.

## Findings
### F23 [Blocker] [TP] Every browser-run part — no approval covers this story
**Problem:** bindings *Deviations* allows browser-run cases outside J1 to J5 for "REQ-040 to REQ-043"; the digest adds "Nothing else may." All eight ACs rely on it. The ticket holds it as an open assumption. The recorded WebKit accepted risk also names only REQ-040 to REQ-043.
**Failure mode:** cases are written that the project's own rules forbid (a new L4 case needs a human, bindings §7). `ready-check` also fails while the three Major assumptions are open.
**Fix:** after approval, in the bindings row and the digest line: `REQ-040 to REQ-049`. Ticket Decision: `Browser-run deviation and WebKit accepted risk extended to REQ-044 to REQ-049.`
**Human question:** Q1.

### F24 [Major] [Clarity] AC5, AC8 — "the page has no horizontal scroll"
**Problem:** REQ-041.AC6 defines this as `document.documentElement.scrollWidth` at most `clientWidth`. `.app-content` has `overflow-x: auto`, so the document never scrolls sideways. Measured with a bare 2000px table and no wrapper: document 977/977, `app-content` 2038/722.
**Failure mode:** AC8 passes with `DataTable` broken or missing; the user scrolls the whole page sideways.
**Fix:** AC8: `…, app-content.scrollWidth is at most its clientWidth, and the table-scroll wrapper's scrollWidth is greater than its clientWidth.` AC5: `…the arrow keys change the focused wrapper's scrollLeft while app-content.scrollLeft stays 0.` REQ-045 to REQ-049 need the same oracle; best put once in the Epic E *Supported widths* rule.

### F25 [Major] [Clarity] AC2, AC4, AC6 — margins still add to the gaps
**Quote:** "The direct children of `page-body` have margin 0, so the gap alone spaces them."; AC4 "a gap of `--space-4` between children".
**Problem:** (a) `.filter-bar { margin-block: var(--space-4) }` has the same specificity as `.page-body > *` and `filterBar.css` is imported last, so it wins: measured 40px above and below, not 24px. The stylesheet-text test passes anyway. (b) Panel and FormField have no margin rule: two `<p>` in a panel measured 48px apart, not 16px; `field-error` is a `<p>` too. (c) A gap reaches direct children only: fields of a `<form>` inside a `Panel` measured 0px apart.
**Failure mode:** uneven spacing on the Repository, "Not allowed" (REQ-045.AC5) and Add project; REQ-045 finds it late and reshapes the part.
**Fix:** AC2: `.filter-bar loses its margin-block.` AC4: `Panel is a column; its direct children have margin 0. A form goes around the Panel, not inside it, so that its fields are the panel's children.` AC6: `The direct children of form-field have margin 0.` Add the three rules to the L1 parts.

### F26 [Major] [Clarity] AC2, AC4 — buttons and links stretch across the page
**Problem:** a flex or grid column stretches its children, and AC2's list of blocks has no button or link. Today these are direct children of a page root: `project-add`, `section-add`, `run-close`, `app-load-retry`, and the links on "Not found" and "Not allowed". Measured: "Add project" and "Back to projects" become 658px wide, the full column.
**Failure mode:** full-width buttons and click areas on five screens as soon as this ships; no check looks.
**Fix:** AC2 and AC4: `A button or link that is not inside another block is wrapped in actions, also when it is the only one, so it keeps its own width.` Browser-run part (PER-001): `on /projects "Add project" is narrower than 200px.` (REQ-045 moves the button; it then takes over the check.)

### F27 [Major] [Consistency] AC6 — `field-error` contradicts signed-off REQ-043.AC4
**Problem:** REQ-043.AC4 gives `field-error` to "exactly these inline field messages" and `alert` to every other `role="alert"`; AC5 tests it. The case editor's Title, Refs, Estimate, Template and other field errors are `alert` today (`CaseEditor.tsx` `errorFor`). REQ-048.AC5 moves them into `FormField`, which always shows `field-error`.
**Failure mode:** REQ-048 breaks a signed-off test, or `FormField` is bypassed for case errors.
**Fix:** AC6: `Every error shown by a FormField has class field-error, not alert; this extends the REQ-043.AC4 list. Its data-testid, text and role="alert" (where it has one today) are unchanged.`
**Human question:** Q4.

### F28 [Major] [Consistency] AC2 — the "History" check is undone by REQ-048
**Quote:** "on the case page the "History" `h2` is a direct child of it"; "the space above the "History" heading is 24px".
**Problem:** REQ-048.AC4 makes "History" a panel, so a heading inside it is no longer a direct child, and the space above it includes the panel's padding and border.
**Failure mode:** two signed-off cases fail on a correct REQ-048 build and need a new sign-off.
**Fix:** use the Test page (PER-003), where REQ-049.AC5 makes each result a panel but not the list: `on the Test page the "Results" h2 is a direct child of page-body` and `the space above "Results" is 24px`.

### F29 [Major] [Clarity] AC2 — which element is `page-body`, and in which states
**Problem:** (a) only "a form or a named `section`" may group content. "Named" is undefined (`aria-label` or `data-testid`?), and lists, `run-figures`, `filter-bar`, dialogs and the case editor's steps `div` are in no list. (b) The roots `not-found`, `forbidden`, `admin-users`, `case-page` must keep their `data-testid`; the text does not say they become `page-body`. (c) The load error and the loading and failed states of the case and Test pages have no root or a different one, and the L1 part omits them. The load error also renders without the shell from the same code.
**Failure mode:** a second wrapper returns (F18), or `page-body` is missing while loading or failed.
**Fix:** `The page's existing root element (for example admin-users, case-page, not-found) gets the class page-body and keeps its data-testid. Its children are the blocks: headings, paragraphs, lists, forms, tables, alerts, panels, dialogs, actions groups, the filter bar, the run figures, and a section with an aria-label.` L1: `also in the loading, load-failed and "Something went wrong" (known user) states. A state without a shell has no page-body.`

### F30 [Major] [Roles] Assumptions — two design choices nobody has confirmed
**Problem:** the sizes (AC1, AC5, AC6) and page actions in the title band (AC7) are open Major assumptions. AC7 reverses a signed-off REQ-042 *Out of scope* line, and REQ-045, 046, 048 and 049 all build on it.
**Failure mode:** a "no" after the build reworks five stories.
**Fix:** record the answers to Q2 and Q3 as Decisions and tick the assumptions.

### Minor
- F31 AC7: a page that passes `<>{canEdit && …}</>` gives a non-empty value, so an empty `page-actions` renders for a Viewer. Fix: `actions is a list of controls, not a fragment; false and null entries are dropped`; L1 zero cases: `undefined`, `[]`, `[false, null]`.
- F32 AC5: `th` text is centred by default (measured) over left-aligned cells; table width and border model are unstated. Fix: `width 100%, border-collapse: collapse, th text-align: left`, in the stylesheet-text test.
- F33 AC6: no link from label to control is stated (NFR-2), and most text inputs have no `type`, so `input[type='text']` misses them. Fix: `the label names the control (getByLabelText finds it); an input with no type counts as text`.
- F34 AC2: with a vertical scrollbar the band's right edge is 15px inside `app-content` (measured), and scrolling moves its top. Fix: `measured scrolled to the top, against the client area of app-content (scrollbar excluded)`.
- F35 AC1: adding rows to REQ-040-TC-004 changes a signed-off case. Fix: `the two new tokens are checked by a case of this REQ, with the REQ-040.AC2 token reader`.

## Missing acceptance criteria (proposed)
None; the fixes above extend existing ACs.

## Test-design notes
| AC | Persona | Layer | Classes and boundaries |
|---|---|---|---|
| AC1, AC2 | PER-003, PER-001 | L1 + browser-run | state: page · loading · load failed · Not found · Not allowed · load error; shell yes / no; widths 1024, 1440 |
| AC3, AC4 | PER-001 | L1 + browser-run (REQ-045) | controls 1 · 2 · too many for the line; panel child: `p` · heading · field |
| AC5, AC8 | PER-001; PER-002 forbidden | L1 + browser-run | table narrower / wider than wrapper; name 80, email 254 |
| AC6 | PER-001, PER-002 | L1 + browser-run (REQ-045, 048) | text (type / no type) · email · password · select · multiple · check box · textarea; error yes / no |
| AC7 | PER-002, PER-004 | L1 + browser-run (REQ-045, 046) | controls 0 (`undefined`, `[]`, all false) · 1 · 3; badge yes / no; title short · 80 |

No journey. Pairwise: no; one factor at a time is enough.

## Out-of-scope suggestions
None.

## What is solid
Token use, the 1.25 title line height, the Sign in band carve-out, the focusable named scroll wrapper, and an owner for each deferred browser check.

## Questions for a human
1. (F23) May browser-run cases, and the accepted WebKit risk, extend to REQ-044 to REQ-049? (recommended: yes)
2. (F30) Heading 20px, line height 1.5 (title 1.25), rows 48px, controls 40px: confirmed? (recommended: yes)
3. (F30) May page actions sit in the title band, reversing REQ-042's out-of-scope line? (recommended: yes; the layout stories rest on it)
4. (F27) May case-form field errors change from the filled red `alert` look to plain red text under the field? (recommended: yes, same as the other forms)
