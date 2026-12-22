# Adversarial review: REQ-041 App shell and navigation, round 2 (delta)
Verdict: **NOT READY**: 0 Blocker · 1 Major · 3 Minor · risk 2×3 = 6 (High for AC2's role rule, Standard otherwise)

## Previous findings
- F1 resolved: intro *Verification* gives each AC an L1 part and a browser-run part (owner decision).
- F2 resolved: AC4 sends "Cases" to `/projects/:project_id` when the path differs.
- F3 resolved: AC2 removes `nav-home`, and the *`data-testid`s* rule carries the exception.
- F4 resolved: `overflow-x: auto`, a 2000 px element added by a `do` step, and the side nav fixed at full height.
- F5 resolved: `app-content-plain` is a `main` with `title-band` first, plus width, equal margins and body background.
- M1 to M5 resolved.

## Findings
### F6 [Major] [NFR] *Verification* "WebKit (NFR-4) is checked by hand": no case, no person, no record
**Quote:** intro *Verification*: "WebKit (NFR-4) is checked by hand." *Supported widths*: "verified at … 1024 px and 1440 px, in Google Chrome and WebKit". REQ-041.AC1 and AC6 cite both.
**Problem:** Claude in Chrome runs only Chrome. For WebKit, the text names no case, no one to run it, and nowhere to record the result. The machine is Windows, so there is no Safari, and "by hand" must mean a Playwright WebKit window (`npx playwright open --browser webkit`). Nothing says so. As written, the WebKit half of AC1 and AC6 has no case, and coverage cannot show it was done.
**Failure mode:** The WebKit check is silently skipped. A WebKit-only layout defect, such as a sticky side nav or `margin-inline`, ships even though NFR-4 says WebKit is supported.
**Fix:** Pick one wording for *Verification*. (a) `WebKit: each browser-run case also has a twin case with layer exploratory, persona as the original, run by a person in Playwright's WebKit window (npx playwright open --browser webkit <url>) at both widths; the result is recorded in the case's run log before sign-off of the PR.` (b) `WebKit layout is not verified in v1 (risk accepted by <owner>, date).` In both cases, the REQ-041 browser-run case names the browser it runs in.
**Human question:** Is WebKit layout checked by a person and recorded, or is the risk accepted for v1? (recommended: (a). It is one short manual pass of the AC1/AC6/AC7 cases.)

## Minor
- M6 AC1 and AC6 say "the `side-nav` rule" and "the `app-content` rule", but a `data-testid` is not a CSS selector, and no stylesheet file exists today (REQ-043 notes). Name the file and selectors, for example `apps/web/src/shell/shell.css` with `.side-nav` and `.app-content`, so the stylesheet-text test has a fixed target.
- M7 AC6 "stays in place while `app-content` scrolls vertically": the browser-run part lists only the 2000 px element. Add a step: scroll `app-content` to its end, then check that `side-nav-user` is still inside the viewport.
- M8 The ticket has two Assumptions now settled by the text. Line 11 (J1 by `data-testid`) is confirmed in Depends on. Line 15 (sticky or fixed nav) is now AC6. Tick or delete both so `ready-check` does not show stale open items.

## Test-design notes (changes only)
- AC1, AC6, AC7: L1 covers the DOM and stylesheet text. One browser-run case per width covers 1024 and 1440 (persona PER-001 so `/admin/users` is reachable; PER-003 on `/projects/:project_id`), with WebKit per F6. Steps: `do` resize, `check` computed style, scroll widths, the 2000 px element, then scroll `app-content` (M7).
- AC2: `navItemsFor` is pure. The L1 parameterised table is role (4) × context (top-level · project route · case page loading or loaded) × state (page · forbidden · Not found · data failure · load error with known user). That is High tier and small enough to test exhaustively after constraints. The new "data failure" class removes the project items.
- AC4: add a row for "Cases" on Add case, the Case page and Edit case: it navigates and adds one history entry.

## What is solid
The two-part verification is stated once in the intro, and every AC names its L1 part and browser-run part. The project-item transitions (shown at once from the URL, removed on failure) are now explicit, so the L1 oracles are complete.
