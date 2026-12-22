# Adversarial review: REQ-041 App shell and navigation, round 1
Verdict: **NOT READY**: 1 Blocker · 4 Major · 5 Minor · risk 2×3 = 6 (High for AC2's role rule, Standard otherwise)

## Findings
### F1 [Blocker] [TP] AC1, AC6, AC7: no layer this project allows can check them
**Quote:** AC1 "computed `background-color` `rgb(227, 238, 249)`"; AC6 "`document.documentElement.scrollWidth` is at most `clientWidth` … at the *Supported widths*" (1024/1440 px, Chrome and WebKit); AC7 "centred in a column of at most 480 px".
**Problem:** These are rendered-layout oracles. L1 (Vitest + jsdom, bindings §1) has no layout engine, so `scrollWidth` and `clientWidth` are 0 and widths are not computed. It also does not reliably resolve `var(--…)` from `tokens.css` into a computed `rgb()`. L4 is only for J1 to J5 (bindings §2). J1 covers just a Tester on `/projects`, so it never reaches `/admin/users` (Admin) or `/projects/:project_id`. The owner declined to touch the signed-off J1 cases for axe (EPIC-E Q7). So no permitted layer can run AC1, AC6 or AC7 in CI. REQ-040.AC4 and REQ-042.AC5 have the same gap: raise it at epic level.
**Failure mode:** The cases end up as one Claude in Chrome run with no regression test. Or someone writes an unapproved L4 spec. Either way, a later CSS change brings back horizontal scroll and nothing catches it.
**Fix:** Record one decision in the ticket, then state the layer in each AC. Options: (A) Vitest browser mode (Playwright provider, Chromium and WebKit) for component-level layout checks, counted as L1, with a note in bindings §1. (B) A new L4 journey "J6 app shell at supported widths" (human approval, bindings §2). (C) Accept the risk: run AC1, AC6 and AC7 once by Claude in Chrome and automate only the DOM and attribute parts at L1.
**Human question:** Where do rendered-layout checks live? (recommended: A, because it keeps them out of L4 and also covers REQ-040.AC4 and REQ-042.AC5)

### F2 [Major] [State] AC3 vs AC4: "Cases" cannot take the user back to the case list
**Quote:** AC3 "'Cases' is active on … `/projects/:project_id/cases/new`, `/cases/:case_id`, `/cases/:case_id/edit`"; AC4 "Selecting the active item keeps the page and adds no history entry."
**Problem:** On Add case, the Case page and Edit case, "Cases" is the active item. AC4 then says selecting it does nothing. That contradicts its route, `/projects/:project_id`.
**Failure mode:** One developer makes "Cases" a dead link on those three pages, and the user cannot get to the case list from the nav. Another navigates. The tests then pass or fail depending on which reading the tester took.
**Fix:** `AC4 … Selecting the active item when the current pathname equals its route keeps the page and adds no history entry. On Add case, the Case page and Edit case, selecting "Cases" navigates to /projects/:project_id (the page's own leave rules apply, for example unsaved work, REQ-008).`

### F3 [Major] [Consistency] The existing app-name link `nav-home` is not covered
**Quote:** Epic *`data-testid`s*: "Existing page roots and controls keep their `data-testid`s." AC2: the side nav "holds links … in this order" (Projects, project items, Users).
**Problem:** Today `Layout.tsx` renders `<Link data-testid="nav-home">{APP_NAME}</Link>` in the header. If it stays, AC2's exhaustive order is wrong. If it goes, the epic rule is broken. The epic's "Not in v1: a logo or branding" suggests it goes. No case or test references `nav-home` (checked in `artifacts/cases` and `apps/web/src`).
**Failure mode:** One developer keeps a stray link above "Projects", and the order and Tab-order tests (AC2, AC5) fail. Another deletes it and breaks the epic rule.
**Fix:** Add to AC2: `The header's app-name link (nav-home) is removed; "Projects" replaces it. No test refers to it.` (or say where it stays).
**Human question:** Remove the app-name link? (recommended: yes, no branding in v1)

### F4 [Major] [Clarity] AC6 has no named scroll container and no fixture
**Quote:** AC6 "content wider than `app-content` scrolls inside its own container, not the page."
**Problem:** "Its own container" is not named and has no `data-testid`. None of the three listed pages has content wider than about 1,200 px today, so the test has nothing to measure. The AC also does not say whether the side nav stays visible when the content scrolls vertically. If it does not, "Sign out" (AC8) scrolls off screen on a long Repository page.
**Failure mode:** The test passes trivially on narrow content. Wide tables later overflow the page, or `overflow:hidden` clips them silently.
**Fix:** `AC6 … app-content has overflow-x: auto; a test element 2000 px wide placed in app-content gives app-content.scrollWidth > clientWidth and the page none. The side nav is the full viewport height and stays in place while app-content scrolls vertically.`

### F5 [Major] [Clarity] AC7 names no element, and the no-shell DOM is undefined
**Quote:** AC7 "the content is centred in a column of at most 480 px on `--color-surface`"; AC1 "`side-nav` and `app-shell` are not in the DOM."
**Problem:** The column has no `data-testid`. "Centred" has no oracle. It is unclear whether `--color-surface` is the page background or the column's. Today `app-shell` and `<main>` wrap every route, Sign in included, so it is also unclear whether the no-shell states keep a `main` landmark (NFR-2) and where `title-band` sits (REQ-042.AC1 "first element of the page").
**Failure mode:** A test cannot find the column. Sign in loses its `main` landmark, so REQ-140's axe run (`region` rule) flags it.
**Fix:** `AC7 In a state without a shell the page is a main element (data-testid="app-content-plain") whose first child is title-band. Its width is min(480 px, viewport) and its left and right margins are equal (±1 px). body background is --color-surface.`

## Minor
- M1 AC5 "then the display name area": a `span` is not focusable. Write "then 'Sign out'". Also say whether the skip link is visible only when it has focus (the usual pattern).
- M2 AC2 Runs and Milestones have no route, so nothing in this REQ shows them. Name the pure filter `navItemsFor(role, pageRoutes, projectContext)` so L1 can test the rule with a fake `PAGE_ROUTES`. Otherwise, defer both entries to REQ-020 and REQ-021.
- M3 AC3 "The item whose route matches the current page" contradicts its own list ("Cases" on `/cases/:case_id`). Write "The active item is the one this list gives:".
- M4 AC8 "at the bottom of the side nav": pinned to the viewport bottom, or directly after the links? Also say whether `side-nav` is the column that contains both `nav[aria-label=Main]` and the user area, so Sign out is not inside the "Main" nav landmark.
- M5 AC2: say that the Repository and Add case render the project items at once, using `:project_id` from the URL, and remove them when the page becomes Not found or forbidden (*Screen states*). Today only the case page's wait is stated.

## Test-design notes
| AC | Persona | Layer | Parameters (classes) |
|---|---|---|---|
| AC2 | PER-001 to PER-004 | L1 (component, MemoryRouter, stubbed `/me`) | role: Admin · Lead · Tester · Viewer; context: top-level · project route · case page (loading, loaded); state: page · forbidden · Not found · load error (known user) · Loading |
| AC3 | PER-003, plus PER-001 on `/admin/users` | L1 (attributes and token classes); computed colours fall under F1 | route: the 6 rows plus forbidden, Not found, load error |
| AC4 | PER-003 | L1 (memory router history length, `navigate(-1)`) | item: inactive · active, same path · active, sub-page (F2) |
| AC5, AC8 | PER-001, PER-004 | L1 (user-event `tab()`) | role: Admin (has Users) · Viewer |
| AC1, AC6, AC7 | PER-001, PER-003 | blocked by F1 | width: 1024 · 1440; browser: Chrome · WebKit; page: 3 |

States: Loading → page | load error (no shell) → shell; known user → Auth-notice re-check → shell kept, or Sign in (no shell). Pairwise: AC2 has role × context × state. Tier High (it renders the REQ-002.AC1 control), so 3-way. With constraints (forbidden only on Add case and Edit for Viewer, `/admin/users` for non-Admin; no project items outside a REQ-042.AC2 page) the space is about 12 or fewer, so exhaustive. Generate with `scripts/pairwise.mjs`.

Risk: impact 2 (every page, and a permission-gated control) × likelihood 3 (retrofit of all pages across 7 states).

## Out-of-scope suggestions
- An `@a11y` landmark check (REQ-140) on the shell once F1 is decided.

## What is solid
The states are cited from *Screen states*, not restated. The nav source is one list tied to `PAGE_ROUTES` and `can`. Every control has a `data-testid`. The ticket's Major assumption holds: REQ-001-TC-058 and the REQ-006 J1 case target `current-user-name` and `sign-out` by `data-testid`, so moving them needs no case edit. The author can tick that assumption.
