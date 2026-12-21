# Adversarial review: REQ-043 Colour scan and retrofit of existing pages, round 1
Verdict: **NOT READY**. 1 Blocker, 3 Major, 5 Minor. Risk 2×3 = 6, tier **Standard** (2-way where pairwise applies).
Risk reasoning: impact 2 (if the look is wrong or contrast fails, NFR-2 is broken but no data is lost). Likelihood 3: the app has no styles at all today (no `className`, no `.css` file), so every element gets new styling, and the ACs sample only a few of them.

## Findings
### F1 [Blocker] [Clarity] Intro, AC4: "moves every existing page file onto tokens", "the primary button"
**Problem:** `apps/web/src` has no stylesheet and no class today, so AC2 passes on day one (epic-review-2 note). The real work is styling every element, and no AC says which token each kind of element gets. "Primary button" is undefined: there are about 20 buttons (`project-save`, `case-save`, `section-save`, `app-load-retry`, the delete and move buttons, Cancel). There are at least 13 `role="alert"` elements, and AC4 names two of them (`app-load-error`, `project-name-error`, `section-name-error`, `case-step-content-error`, `project-announcement-error`, and the alerts on Users, Case editor, Case page and Repository). The `role="status"` messages, links and inputs get no colour at all.
**Failure mode:** The developer styles the five checked elements and the story passes. The other buttons, alerts and links stay browser-default (`#0000EE` links, grey buttons). Two developers would pick different "primary" buttons.
**Fix:** `- AC7 Existing elements use these tokens: primary button (signin-submit, project-add, project-save, section-save, case-save, app-load-retry) --color-on-accent on --color-accent; other buttons --color-text on --color-surface with a 1 px --color-border border; a disabled button the disabled pair; a link --color-accent; an input border --color-border; every role="alert" the danger pair; an inline field error --color-danger-text on surface; a role="status" message --color-text on surface; every "Completed" badge the success pair through the REQ-040.AC6 badge.` Then reduce AC4 to AC6 to sample checks of this table.
**Human question:** Do Delete buttons get the danger colours, or the plain button style? Do success messages (`role="status"`) get the success pair, or plain text? (Recommended: plain button and plain text for v1, "kept simple".)

### F2 [Major] [TP] AC4 to AC6: layer
**Problem:** Computed colours "in Google Chrome and WebKit" need a real browser. jsdom does not load stylesheets imported through Vite and does not reliably resolve `var()`. L4 is only for J1 to J5 (bindings §2), and "Add project", alerts and badges are not in the signed-off J1 cases. The story names no layer for AC4 to AC6. TP §3.1 requires one.
**Failure mode:** The case writer either adds L4 cases outside the journey list without approval (bindings §7), or writes jsdom tests that compare `var(--color-accent)` strings and prove nothing.
**Fix:** Split each check in two. (a) L1: a render test shows that the element has the role class (for example `btn-primary`), and a stylesheet parse test shows that the class declares the AC7 tokens. (b) One browser check per role class (computed RGB in Chrome and WebKit), run as a browser-run case. Either it stays agent-run, or a human approves it as an L4 "theme" check. The same question applies to REQ-040.AC4 and REQ-041.AC1.
**Human question:** Do the computed-colour checks become Playwright tests in Chrome and WebKit (a new L4 journey that needs your approval), or are they run once by Claude in Chrome (Chrome only), with lasting coverage at L1? (Recommended: L1 plus a one-off browser run. The WebKit check would then be manual.)

### F3 [Major] [Inputs] *Source scan* / AC1: loopholes against the owner rule "no hard-coded hex outside the token file"
**Problem:**
- (a) `color: var(--color-text, #1B3A57);` passes, because the whole token is `var(...)` and so is allowed.
- (b) JSX attributes such as `fill="#fff"` and `stroke="red"` on an SVG are not scanned.
- (c) In `.css`, "the text after `:` up to `;`" misses the last declaration of a block written without `;` (`.a { color: red }`). It also misreads selectors such as `a:hover{`.
- (d) A colour held in a constant (`const c = "#fff"; style={{ color: c }}`) cannot be seen.

**Failure mode:** Future pages ("they follow the scan") hard-code colours, and CI stays green.
**Fix:** In the intro *Source scan*, add these rules: a `var()` fallback is scanned too; a declaration ends at `;` or `}`, and the parser handles selectors and comments; JSX attributes `fill`, `stroke`, `color`, `stopColor` and `floodColor` are scanned. Add to AC1 these positive inputs: `color: var(--color-text, #1B3A57);`, `.a { color: red }`, `<path fill="#fff">`. Under Out of scope, add: "colours held in variables or constants are not detected". The intro wording "nothing else writes a colour" then needs "that the scan can see".

### F4 [Major] [Clarity] AC3: undefined inputs to the pair check
**Problem:** The AC does not say what happens when either value is `inherit`, `currentColor` or `transparent`, a fallback, or a `background` with more than one layer. It does not say whether a `style={{ color, background }}` object counts as a "declaration block". It also leaves unstated that a block setting only one of the two (the inherited case, the most common one) is not checked.
**Failure mode:** One build fails on `color: inherit; background: var(--color-nav-bg)` and another passes it. The test writer cannot write a single expected result for these inputs (TP §4.5).
**Fix:** `AC3 … applies to a .css declaration block and a style object in which both color and background(-color) are a single var(--color-*); any other value skips the check. A block that sets only one of them is not checked (accepted limit, EPIC-E Q7).` Add the negative inputs `color: inherit; background: var(--color-danger-bg);` (passes, skipped) and a positive style object.

## Minor
- M1 AC1: the file type of `color: navy;` and `background: rgb(0 0 0);` is not given. Say ".css" and add the same input as a style object. Add the positives `#FFF`/`NAVY` (case), `border: 1px solid #ccc;` (multi-token) and `color: red !important;`. Add the negatives `/* #fff */` (comment) and `content: "red";` (string).
- M2 AC1/AC2 layer: AC2 walks files on disk, and bindings §1 gives L1 no file I/O. Make the scanner a pure `scan(path, text)` (AC1, L1) and call the tree walk L2, or record the deviation.
- M3 AC5: `project-completed-badge` is rendered on Projects, Repository and Case page. Name which pages are checked, and say that it renders through the REQ-040.AC6 badge. `readonly-alert` lives on the Case editor; name the page and the data (a completed project, any persona).
- M4 AC4: `forbidden-alert` is the 403 alert on a save (`saves.tsx`), not the forbidden page. Say so, or testers will check REQ-002.AC3's page.
- M5 [Consistency] REQ-042.AC7 runs "a *Source scan* variant" before REQ-043 delivers `scan.ts`. State that REQ-042 creates the file walker and REQ-043 adds the colour rules, or the ownership of `scan.ts` is split across two PRs by accident.

## Test-design notes
| AC | Persona | Layer | Parameters / classes |
|---|---|---|---|
| AC1 | n/a (build check) | L1 | file type: css · tsx style object · tsx template literal · jsx attribute (F3) · excluded file (test, token file, scanner); literal: hex 3/4/6/8 · hex 5 or 7 digits (not a colour, passes) · function (11 names) · named (any case) · allowed keyword · var · var with fallback; context: declaration value · url() · href · JSX text · class · data-testid · comment · string |
| AC2 | n/a | L2 (M2) | the whole tree, single run |
| AC3 | n/a | L1 | color value: text-pair token · non-pair token · keyword; background: pair · non-text pair · keyword · multi-layer; container: css block · style object |
| AC4–AC6 | PER-001 (AC4 Add project), any PER-001..004 (alerts, AC6), any role on a completed project (AC5) | L1 + browser check (F2) | element role (from F1 table) × browser {Chrome, WebKit} × width {1024, 1440} (colour does not depend on width: drop it) |

Pairwise: AC1 has 3 independent parameters (file type × literal class × context), but several are constrained (for example url() and href occur only in some file types). Generate 2-way rows with the constraints, then add each negative input as a single case. AC4 to AC6: one parameter (role) × 2 browsers, run exhaustively. States: Sign in idle → in flight (disabled pair, AC6) → idle; project open → completed (badge, readonly-alert).

## Out-of-scope suggestions
- A rendered-page contrast scan (axe) was declined in Q7. Revisit it with REQ-140.

## What is solid
The positive and negative scan inputs are concrete and quoted. Every computed RGB matches its token (verified). The split from REQ-040 keeps the scan and the retrofit together. The non-text pairs are correctly excluded from AC3.
