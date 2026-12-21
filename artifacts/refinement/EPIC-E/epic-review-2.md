# Adversarial review: EPIC-E Look and feel, epic pass, round 2 (delta)
Verdict: **NOT READY**: 0 Blocker · 1 Major · 4 Minor

## Previous findings
- F1 resolved (*Theme*: colours tokenised and scanned; scale tokens used but not scanned; named layout sizes exempt).
- F2 resolved (Case page in the REQ-042.AC2 and AC3 tables, in REQ-041.AC3 and in the retrofit list).
- F3 resolved (*Project context*). Its interaction with *Screen states* is new: see F9.
- F4 resolved (*Screen states* table). For the precedence gap, see F9.
- F5 resolved by Decision. Assumption **confirmed**: the J1 L4 cases REQ-001-TC-058, REQ-006-TC-021 and REQ-006-TC-022 find the name and Sign out only by `data-testid` (`current-user-name`, `sign-out`). The L1 cases (REQ-001-TC-018, REQ-002-TC-005 to TC-008 and TC-011, REQ-006-TC-002 and TC-007, REQ-009-TC-013) use "header" only in their titles and prose. In `test-case-repo` no test queries a `<header>` or `banner` landmark, and only `Layout.tsx` renders `<header>`. No new sign-off is needed. For the prose, see M5.
- F6 resolved (split; REQ-043 last; content-area check is in REQ-041.AC1). For an overlap that is left, see M8.
- F7 resolved (*Source scan* defines the files, what is checked, and positive and negative inputs; REQ-042.AC7 reuses it).
- F8 resolved (border, disabled and error-on-surface roles; the REQ-043.AC3 pair scan; checking the rendered pages is left to Q7).
- M1 to M4 resolved. For M4, I checked the code: the existing tests use `toContain('Not found')`, which is case-sensitive, on the not-found element. The title "Page not found" does not collide as long as the content keeps the text "Not found". Note that `NotFound.tsx` holds that text in an `<h1>` today, so it becomes a non-heading element.

## Findings
### F9 [Major] [Contradiction] *Screen states* vs *Project context* on a project route
**Quote:** *Project context*: "a page has a project context when its route has `:project_id` or when it shows a case ... 'Cases' is the active item, and the breadcrumb starts 'Projects / <project name>'". *Screen states*: "No nav item is active in the states 'Loading', 'Not allowed', 'Page not found' and the two load errors". REQ-042.AC3: "every state of *Screen states* that is not a page of a project".
**Problem:** Some state rows happen on project routes. A Viewer opening `/projects/1/cases/new` gets the forbidden page (REQ-012.AC14). `/projects/999`, a bad `section_id`, or a deleted case gives "Not found" (REQ-011, REQ-012). A load error raised by a re-check can come on a case page. By its route, each of these has a project context, so "Cases" is active and there is a breadcrumb. By *Screen states*, nothing is active. For `/projects/999` the breadcrumb would need a project name that does not exist. *Screen states* also says "items for the known user's role" but does not say whether the project items are included.
**Failure mode:** REQ-041 and REQ-042 get built against different rules. The "Not found" page may show a breadcrumb stuck on "Loading", or a "Cases" link to a project that does not exist.
**Fix (intro text, append to *Screen states*):** `A state row other than "a page of REQ-042.AC2" overrides *Project context*: the side nav shows only "Projects" and, for an Admin, "Users"; no item is active; there is no breadcrumb.`
**Human question:** On the forbidden page, "Page not found" or a load error opened inside a project, should the nav drop the project items and the breadcrumb? (recommended: yes, the states win, because the project may not exist or may not be visible)

## Minor
- M5: The `action` and `expected` text of the J1 cases still says "in the header" (REQ-001-TC-058 step 4, REQ-006-TC-021 step 2: "Click 'Sign out' in the header"). A Claude in Chrome run reads that text. Fix: extend the *Header wording* Decision to say it also covers the prose of the signed-off cases, or reword them at their next sign-off.
- M6: REQ-043.AC3 accepts "a pair in `CONTRAST_PAIRS`", and that list now holds the 3:1 non-text pairs too (border, focus ring). So text set on a pair checked only at 3:1 would pass. Fix: tag each pair as `text` or `non-text` in `CONTRAST_PAIRS`, and have AC3 accept only `text` pairs.
- M7: The "Loading" row of *Screen states* cites REQ-009.AC10, which is Sign in while its own `auth/me` is pending. REQ-042.AC2 gives `/signin` the title "Sign in". Fix: say whether `/signin` shows "Loading" or "Sign in" while AC10 is pending (recommended: "Sign in", and drop AC10 from that row).
- M8: REQ-040.AC4 checks the "Add project" button's colours, but REQ-040 does not deliver a button style, and existing page colours belong to REQ-043. Fix: add to REQ-040 "global base styles (`body` text, the primary button class) in the theme folder", or move the button check to REQ-043.

## Per-story notes
- REQ-043.AC2: `apps/web/src` has no `.css` file and no colour literal today, so AC2 passes on day one. The real retrofit work is AC4 to AC6. This is fine, but size the story with that in mind.
- REQ-042.AC7: the existing `<h1>` in UsersPage, CaseEditor, CasePage, NotFound, ProjectsDashboard, RepositoryPage and SignInPage all move into the title band. Tests that find these by heading role should be checked during dev.

## What is solid
The *Source scan* gives positive and negative inputs for each class. The *Screen states* table is the right shared definition: F9 only needs it to say that it takes precedence.
