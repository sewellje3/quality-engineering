---
req: EPIC-E
title: Look and feel
status: ready
round: 3
stories: [REQ-040, REQ-041, REQ-042, REQ-043]
---
## Source
Chat 2026-12-21, owner (Jeff Sewell): no story covers colours, spacing and layout; soft blue theme, titles on every page, kept simple; layout options were shown and the owner chose "option B". Text: `node scripts/req-slice.mjs EPIC-E`. Round 2 answers `epic-review-1.md`.

## Shared rules
Written as the Epic E intro in `requirements/tcm-requirements.md`: *Theme*, *Page pattern*, *App shell*, *Screen states* (table), *Project context*, *Header wording*, *Source scan*, *Contrast*, *Status is never colour alone*, *Supported widths*, *`data-testid`s*, and a "Not in v1" list (dark theme, user-selectable theme, collapsing or mobile nav, logo, animations).

## Story order
REQ-040 (tokens, contrast test, focus ring, badge), REQ-041 (shell and nav, retrofits the shell onto existing pages), REQ-042 (page title pattern, retrofits titles), REQ-043 (colour scan and colour retrofit of existing files; runs after REQ-041, placed last so it recolours the final chrome, REQ-042's title band included).

Existing pages retrofitted: Sign in, Projects, Repository, Add case, Case page (`/cases/:case_id`), Edit case, Users, and the forbidden, Not found and load-error states.

Signed-off siblings: none is edited (Decision "header wording"); `data-testid`s are kept. Existing tests that assert on layout position may change.

## Open questions
- [x] **Blocker** Q1 widths: answered, see Decisions.
- [x] **Major** Q2 dark mode: answered.
- [x] **Major** Q3 retrofit: answered (split, REQ-043).
- [x] **Major** Q4 status colours: answered.
- [x] **Major** Q5 name and Sign out: answered.
- [x] **Major** Q6 nav scope: answered.
- [x] **Minor** Q7 (declined, see Decisions): add an axe `color-contrast` check inside the existing J1 run (no new journey) so the rendered pages, not only `CONTRAST_PAIRS`, are checked? A change to the signed-off J1 L4 cases needs a human's approval (bindings §7). (options: A: no, REQ-043.AC3 plus the pair list is enough for v1; B: yes, add the check to J1; recommended: A because it touches signed-off cases and REQ-140 already covers accessibility in the e2e framework)

## Assumptions
- [ ] **Major** Assumption: the token file is `apps/web/src/theme/tokens.css`, CSS custom properties on `:root` (REQ-040); the scanner is `apps/web/src/theme/scan.ts`; the title component is `apps/web/src/components/TitleBand.tsx`.
- [x] **Major** Assumption: the signed-off J1 L4 cases find the display name and Sign out by `data-testid`, so moving them needs no new sign-off (confirmed by epic-review-2, F5).
- [ ] **Minor** Assumption: spacing 4/8/12/16/24/32/48 px, type sizes 14/16/28 px, title weight 600, system UI font stack with no font download, radii 4/8/999 px (REQ-040.AC2).
- [ ] **Minor** Assumption: colour tokens beyond the owner's palette: `--color-surface`, `--color-on-accent`, `--color-border` (`#4F6D8A`), the disabled pair (`#4F6D8A` on `#E3EEF9`, 4.60) and the three status pairs (success `#1E6B3A`/`#E6F4EA`, warning `#7A4B00`/`#FFF4DB`, danger `#9B1C1C`/`#FDECEC`).
- [ ] **Minor** Assumption: the 1 px title band hairline (`#C9DDF2` on `#F3F8FD`, 1.30:1) is decorative and exempt from the 3:1 non-text contrast; the focus ring and input borders are not.
- [ ] **Minor** Assumption: the side nav is 240 px wide and the no-shell column at most 480 px (REQ-041.AC1, AC7).
- [ ] **Minor** Assumption: the browser tab title equals the page title exactly, with no app name added (the owner said "matches the page title").
- [ ] **Minor** Assumption: titles of states no REQ names: forbidden page "Not allowed", Not found "Page not found" (differs from the existing content text "Not found" so a text query finds one element), pending "Loading", load error "Something went wrong" (owner), Edit case "Edit case C<id>", Add case "Add case", Case page "Case C<id>".
- [ ] **Minor** Assumption: the active item is shown by pill, accent text, `aria-current` and bold weight, so it is not colour alone.
- [ ] **Minor** Assumption: a "Skip to content" link is added for keyboard users (NFR-2, WCAG 2.4.1) as the first focusable element.
- [ ] **Minor** Assumption: the Users page `/admin/users` is a top-level page with no breadcrumb.
- [ ] **Minor** Assumption: the focus ring uses `:focus-visible` (REQ-040.AC5).
- [x] **Minor** Assumption: the "Completed" badge uses the success pair (REQ-043.AC5; confirmed by the owner).
- [ ] **Minor** Assumption: the global base styles are `apps/web/src/theme/base.css` (REQ-040.AC4); `CONTRAST_PAIRS` entries are tagged `text` or `non-text` (REQ-040.AC3).

## Decisions
- 2026-12-21 Jeff Sewell (chat): the app gets a soft blue theme, layout "option B", kept simple.
  - Layout: left side nav (pale blue `#E3EEF9`) with the current section highlighted (white pill, accent text); a title band (`#F3F8FD`, bottom hairline `#C9DDF2`) at the top of the content holding a breadcrumb line above a visible h1 page title; white content area below.
  - Palette: accent `#1F5E9E`; text `#1B3A57`; secondary text `#4F6D8A`.
  - Nav items: Cases, Runs, Milestones, and Projects and Users where the role allows; derived from existing REQs and roles, no new pages.
  - Every page follows the pattern: exactly one h1 page title in the title band, same place and style; breadcrumb on pages below the top level (for example Projects / Demo); browser tab title matches the page title; all colours come from named design tokens with no hard-coded hex outside the token file; WCAG 2.1 AA contrast (NFR-2) for every text and background pair in the token set.
  - Pre-sign-in pages (Sign in) have no side nav but still have the page title and the tab title.
- 2026-12-21 Jeff Sewell (chat): Q1 widths = 1024 px and 1440 px, nothing narrower (intro *Supported widths*).
- 2026-12-21 Jeff Sewell: Q2 dark mode = out (intro "Not in v1").
- 2026-12-21 Jeff Sewell: Q3 retrofit = split: REQ-040 is tokens and the contrast test only; REQ-041 is the shell (it also owns the content-area computed-colour check); new REQ-043 is the colour scan and the retrofit of existing pages, after REQ-041.
- 2026-12-21 Jeff Sewell: Q4 status colours = three semantic pairs (success, warning, danger), each with a text label; REQ-022 later maps its statuses to them.
- 2026-12-21 Jeff Sewell: Q5 display name and Sign out = bottom of the side nav; the word "header" in REQ-001, REQ-002, REQ-006 and REQ-009 is read as "the app shell" by this one Decision; those REQs are not edited and not signed off again; their `data-testid`s stay (intro *Header wording*).
- 2026-12-21 Jeff Sewell: Q6 nav = project-scoped: Cases, Runs, Milestones show only inside a project; outside a project only Projects and Users; the case page `/cases/:case_id` and Edit case count as inside the project, with the project in the breadcrumb and the project nav kept (intro *Project context*).
- 2026-12-21 Jeff Sewell: token rule = colours only, enforced by the scan; spacing, type and radius tokens are used but not scanned (intro *Theme*).
- 2026-12-21 Jeff Sewell: nav order = Projects, Cases, Runs, Milestones, Users.
- 2026-12-21 Jeff Sewell: a load error while signed in is shown inside the shell with the title "Something went wrong" (intro *Screen states*).

- 2026-12-21 Jeff Sewell: the forbidden, "Page not found" and load-error screens inside a project URL drop the project nav items and the breadcrumb; *Screen states* win over *Project context*: only Projects and (Admin) Users, nothing active, no breadcrumb.
- 2026-12-21 Jeff Sewell: the "Completed" badge uses the success pair, text label kept.
- 2026-12-21 Jeff Sewell: Q7 declined, no axe contrast check in J1 for v1.
- 2026-12-21 Jeff Sewell: *Header wording* also covers the step text of the signed-off cases ("Click Sign out in the header" is read as the app shell); no case is edited.

- 2026-12-21 Jeff Sewell: visual checks (computed colours, focus ring, no sideways scroll at 1024 and 1440, title wrapping) = agent browser-run cases in Claude in Chrome plus L1 tests on the CSS and source text; no new automated browser tests, no change to signed-off J1 or J2 cases; WebKit by hand. Browser-run cases are L4-style with steps, not journeys J1 to J5: a bindings §7 item for human approval at sign-off.
- 2026-12-21 Jeff Sewell: the "Cases" nav item goes to /projects/:project_id from Add case, Case page and Edit case; the app-name link nav-home is removed.
- 2026-12-21 Jeff Sewell: Delete buttons and role="status" success messages stay plain; error alerts use the danger pair; REQ-043 holds the element-to-token map.
- 2026-12-21 Jeff Sewell: case page title is "Case C<id>" (the case's own title stays as a sub-heading); a page whose own data fails to load shows "Something went wrong".
- 2026-12-21 Jeff Sewell: the intro rule on existing data-testids carves out nav-home (removed).
- 2026-12-21 Jeff Sewell: WebKit layout is NOT verified in v1; the owner accepts the risk (Chrome is browser-run; L1 tests are browser-independent). This replaces "WebKit checked by hand".
- 2026-12-21 Jeff Sewell: every "Add" action is primary: project-add, section-add and case-add (a Link styled as a primary button).
- 2026-12-21 Jeff Sewell: approved deviation: browser-run cases outside J1 to J5 are allowed for Epic E visual checks; recorded in docs/testing-principles-bindings.md Deviations and the digest (testing-principles.md untouched).
- 2026-12-21 Jeff Sewell: ACCEPTED RISK: WebKit (NFR-4) layout is not verified in v1 for REQ-040, REQ-041, REQ-042 and REQ-043; a WebKit-only layout defect can ship.

## Findings log
| Round | Finding | Author response |
|---|---|---|
| 1 | self-check (intake) | self-check: 4 fixes (REQ-040 contrast wording, ratios recomputed, Edit case nav, status rule stated once) |
| 2 | F1 [Blocker] Theme rule vs stories | fixed: intro *Theme* now says colours are tokens and scanned; scale tokens used not scanned; fixed layout sizes named in stories are neither (owner: colours only) |
| 2 | F2 [Major] case page in no story | fixed: REQ-042.AC2 row "Case page, /cases/:case_id, Case C<id>" (assumed), AC3 breadcrumb, REQ-041.AC3 "Cases" active, Story order retrofit list |
| 2 | F3 [Major] "page of a project" | fixed: intro *Project context*; REQ-041.AC2, AC3 and REQ-042.AC3 use it (Edit case and Case page have the project nav and breadcrumb) |
| 2 | F4 [Major] states and shell | fixed: intro *Screen states* table (pending, Sign in, page, forbidden, Not found, load error with and without a known user); REQ-041.AC1, AC7 and REQ-042.AC1, AC8 cite it |
| 2 | F5 [Major] "header" in signed-off REQs | fixed by Decision: intro *Header wording*; no sibling edited; assumption that J1 cases use `data-testid` added for the adversary to confirm; Q7 for the optional axe check |
| 2 | F6 [Major] REQ-040 too big, AC5 | fixed: split; REQ-040 = tokens, contrast test, focus ring, badge, AC4 body and primary button only; content-area check moved to REQ-041.AC1; scan and retrofit are REQ-043 |
| 2 | F7 [Major] scan files and literals | fixed: one intro rule *Source scan* (files, excluded files, what is checked in .css and .ts/.tsx, what counts as a hex, function or named colour); REQ-043.AC1 lists positive and negative inputs; REQ-042.AC7 reuses it |
| 2 | F8 [Major] token roles and rendered pairs | fixed: REQ-040.AC1 adds `--color-border`, disabled pair, inline error text on surface; AC3 adds the pairs (danger on surface 8.15, border, disabled); *Contrast* says text only on listed pairs, enforced by REQ-043.AC3 for one declaration block; axe check left as Q7 |
| 2 | M1 widths restated | fixed: REQ-041.AC6 and REQ-042.AC5 cite *Supported widths* |
| 2 | M2 hairline ratio | fixed: 1.30:1 on `#F3F8FD` in Assumptions |
| 2 | M3 nav order | fixed: owner decision Projects, Cases, Runs, Milestones, Users; REQ-041.AC2 |
| 2 | M4 "Not found" twice | fixed: title is "Page not found", content text stays "Not found" (REQ-042.AC2); no EPIC-B or REQ-012 test changes |
| 2 | note REQ-040.AC6 focus | fixed: `:focus-visible`, not on mouse click (REQ-040.AC5) |
| 2 | note REQ-040.AC7 badge | fixed: `tsc` `@ts-expect-error` check and a render test with `label=""` (REQ-040.AC6) |
| 2 | note REQ-041.AC5 tab order | fixed: nav items, then name and Sign out, then content |
| 2 | note REQ-042.AC1 band place | fixed: first element of `app-content`, or of the page where there is no shell |
| 2 | note REQ-042.AC3 Edit case | fixed: each breadcrumb spelled out per page |
| 2 | note REQ-042.AC2 Loading | fixed: IDs come from the URL; only the project name can be "Loading", title and breadcrumb change together |
| 3 | F9 [Major] Screen states vs Project context | fixed: owner decision; intro *Screen states* sentence "a row other than a page of REQ-042.AC2 overrides Project context"; load-error row says Projects and Users only; REQ-041.AC2 and REQ-042.AC3 cite it |
| 3 | M5 header in case step text | fixed: *Header wording* extended to the signed-off cases step text, no edits |
| 3 | M6 text vs non-text pairs | fixed: `CONTRAST_PAIRS` entries tagged text or non-text (REQ-040.AC3); REQ-043.AC3 accepts only text pairs |
| 3 | M7 Sign in title while pending | fixed: *Screen states* row: on Sign in, pending or no session shows "Sign in"; "Loading" is for every other route |
| 3 | M8 button check in REQ-040 | fixed: REQ-040.AC4 adds base styles (`base.css`) and checks the body colour only; the primary button check moved to REQ-043.AC4; REQ-040 stays one PR |
| 3 | notes REQ-043.AC2, REQ-042.AC7 | accepted: no `.css` file exists today so REQ-043.AC2 passes on day one and the work is AC4 to AC6; heading-role tests are checked in dev |
| 4 | story round 1 (REQ-040 to REQ-043 reviews) | shared parts moved into the intro: *Verification* (two-part checks), *Screen states* data-failure row, *Source scan* loopholes and ownership, nav-home carve-out, `side-nav-user` and `app-content-plain` testids; story findings answered in each ticket |
| 5 | story round 2 reviews (REQ-040 to REQ-043) | answered in each ticket; epic intro changed: *Verification* (Chrome browser-run, WebKit accepted risk, case fields), *Supported widths*, *Source scan* ownership; bindings Deviations row and digest line added |
