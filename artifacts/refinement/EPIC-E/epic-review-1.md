# Adversarial review: EPIC-E Look and feel, epic pass, round 1
Verdict: **NOT READY**: 1 Blocker · 7 Major · 4 Minor (cross-story only; the open questions Q1 to Q6 in `epic.md` still apply)

## Findings
### F1 [Blocker] [Contradiction] Intro *Theme* vs REQ-040.AC3, REQ-041, REQ-042 and the owner's Decision
**Quote:** *Theme*: "The design tokens are the only place that holds a colour, a spacing, a type size or a radius value ... nothing else in the app writes such a value." Decision: "no hard-coded hex outside the token file".
**Problem:** The stories write such values themselves: REQ-041.AC1 has a side nav of `240 px`, REQ-041.AC7 a column of `480 px`, REQ-041.AC3 font weights `600`/`400`, REQ-040.AC6 an outline of `2 px` with a `2 px` offset, and REQ-042.AC1 a border of `1 px`. None of these is a token. REQ-040.AC3 lints colours only, so nothing enforces the wider rule. The owner decided on colours only.
**Failure mode:** If the dev follows the intro, he invents tokens that the AC1 and AC2 lists forbid ("the file has no other colour token"). If he follows the stories, the intro rule is broken from the first commit, and no tester can say whether it passes.
**Fix (intro text):** `*Theme*: a soft blue theme. Every colour value is a token in the token file (REQ-040.AC1) and nothing else in apps/web/src writes a colour (REQ-040.AC3). Spacing, type sizes and radii use the scale tokens of REQ-040.AC2. Fixed layout sizes that a story names (nav width, column width, outline and border widths) are written where the story says, are not tokens and are not linted.`
**Human question:** Is the "only in tokens" rule for colours only (the owner's words), or for spacing and type too? (recommended: colours enforced; scale tokens used but not linted)

### F2 [Major] [Missing page] The case page `/cases/:case_id` (REQ-012.AC11, `case-page`) is in no story
**Problem:** The retrofit list in the epic Story order leaves it out. So do the REQ-042.AC2 title table, the REQ-042.AC3 breadcrumbs and the REQ-041.AC3 active-item list. REQ-042.AC6 then fails by its own rule, because `PAGE_ROUTES` has a route with no `PAGE_TITLES` entry.
**Failure mode:** The registry test goes red on day one, or the dev makes up the title and breadcrumb himself.
**Fix:** Add a row to REQ-042.AC2: `Case page | /cases/:case_id | "C<id> <title>"` (or "Case C<id>"), with the breadcrumb `Projects / <project> / <that title>`. In REQ-041.AC3, say which nav item is active there. Add the page to the retrofit list in the Story order.

### F3 [Major] [Shared term] "Page of a project" means one thing in REQ-041 and another in REQ-042
**Quote:** REQ-041.AC2: "On a page of a project (`/projects/:project_id` and `/projects/:project_id/cases/new`)". REQ-041.AC3: "no item is active on `/cases/:case_id/edit`". REQ-042.AC3: Edit case breadcrumb "Projects, the project name (link ...), then Edit case C<id>".
**Problem:** On Edit case, the breadcrumb treats the page as belonging to a project (it loads the project's name), but the nav treats it as top level, with no Cases, Runs or Milestones items and no active item. The case page (F2) has the same split.
**Failure mode:** The user is on a page of project Demo, but the nav loses its project items and nothing is highlighted, which goes against the owner's "always shows where they are". The two stories get built against each other.
**Fix (intro text):** `*Project context*: a page has a project context when its route has :project_id or when it shows a case (its project from the case). On such a page the nav shows the project items and "Cases" is active; the breadcrumb starts Projects / <project>.` Then align REQ-041.AC2 and AC3 to it.

### F4 [Major] [States] Shell and title for each app state are not defined once, and REQ-041.AC1 contradicts AC7 when a known user exists
**Quote:** REQ-041.AC1: "Once the tab has a known user ... every page ... renders inside `app-shell`". REQ-041.AC7: "the REQ-009.AC9 load error render[s] without `app-shell`". REQ-009 *Known user*: "The tab keeps the known user's `id` in memory while an AC9 alert replaces the page."
**Problem:** The load error raised by an AC8 re-check has a known user, so AC1 says it gets the shell and AC7 says it does not. Nothing says what the screen shows while the first `GET /api/auth/me` is pending (no known user, no shell). REQ-042 says "every page has exactly one h1" but gives no title for that state.
**Failure mode:** Two builds that both pass review show different screens. The L1 test "exactly one h1" cannot be written for the pending state.
**Fix (intro text):** a table of states with shell and title for each: `pending first auth/me: no shell, title band "Loading"` · `known user, page: shell` · `AC9 alert (load or re-check): no shell, "Something went wrong"` · `Sign in: no shell`. Then REQ-041.AC1, REQ-041.AC7 and REQ-042.AC2 cite that table.

### F5 [Major] [Signed-off siblings] "Header" wording in REQ-001.AC2, REQ-002.AC1, AC3 and AC9, REQ-006, REQ-009.AC1
**Problem:** REQ-041.AC8 moves the name and Sign out into the side nav ("assumed"). The siblings are signed off and say "header" in seven places, for example REQ-002.AC3: "the header is shown as on any page". Journey J1 (sign in, dashboard, sign out) has signed-off L4 cases that find these controls by their place on the page. Bindings §7 and §8 say a change to a signed-off cases file needs a new sign-off.
**Failure mode:** REQ-041 merges and the signed-off REQ text no longer describes the app, or the J1 cases change without a new sign-off.
**Fix:** Close Q5. Then either edit the siblings' text to say "the app shell (REQ-041.AC8)" and get them signed off again in the same PR as REQ-041, or record a Decision that "header" means "the app shell". In both cases, list the J1 case files that need a new sign-off as a REQ-041 dependency.

### F6 [Major] [Size, order] REQ-040 is more than one PR, and AC5 tests an element from REQ-041
**Problem:** REQ-040 delivers the token file, the contrast test, the lint rule, the focus ring, the badge component, and a retrofit of every `.css`, `.ts` and `.tsx` file under `apps/web/src` (the work AC3 forces). REQ-041 then rewrites the same page chrome again, so the work is done twice. AC5 checks "the content area" `background-color`, but the content area (`app-content`) only arrives in REQ-041.
**Failure mode:** A huge diff that is hard to review. AC5 either cannot pass, or passes against an element that REQ-041 then replaces.
**Fix:** Split REQ-040 into REQ-040 (tokens, AC4 contrast test, AC6 focus ring, AC7 badge, with AC5 limited to the `body` colour and the primary button) and a retrofit story (the AC3 lint and the colour retrofit of existing files). Order the retrofit story after REQ-041 or merge it into REQ-041, because REQ-041 touches the same files. Move the content-area check to REQ-041.AC1.
**Human question:** Do we split REQ-040 as above? (recommended: yes; this also answers Q3 option A)

### F7 [Major] [Testability] The source-scan tests (REQ-040.AC3, REQ-042.AC7) have no exact file set and no exact match rule
**Quote:** AC3: "any `.css`, `.ts` or `.tsx` file under `apps/web/src` ... contains ... a CSS named colour". REQ-042.AC7: "a test finds no `<h1` or `document.title` outside it".
**Problem:** There are 148 CSS named colours, among them `tan`, `navy`, `gold`, `snow`, `linen` and `teal`. A plain word match fails on UI text and on identifiers. `#rgb` matches `#add` or `#fed` in a URL hash. Test files under `src` that assert `rgb(27, 58, 87)` fail the lint, and the scanner test fails on its own pattern strings. No input classes are given, so no oracle exists (TP §4.4, §4.5).
**Failure mode:** Either a false positive turns `ci` red, or the dev waters the rule down by hand and it stops catching real hex values.
**Fix (intro text, one shared rule for both):** `Source-scan tests read apps/web/src/**/*.{css,ts,tsx} except *.test.* files and the scanner itself. In .css files they check declaration values. In .ts/.tsx files they check string and template literals and style={} objects. A named colour counts only as a whole CSS value token. A hex colour counts only as a CSS value, not inside a URL.` Each story then lists at least one positive and one negative class.

### F8 [Major] [Contrast] The token roles are incomplete, and CONTRAST_PAIRS proves the list, not the rendered pages
**Problem:** The *Contrast* rule requires an input border of 3:1, but REQ-040.AC1 has no border token and says "no other colour token". Inline field errors (for example `project-name-error`, `case-title-error`) need a text colour on `--color-surface`, but `--color-danger-text` on surface is not in the AC4 list. Disabled Save (REQ-010.AC1) has no token. The AC4 test only checks the pairs someone declared. A page that puts `--color-text-secondary` on `--color-danger-bg` (4.73, passes today) or on any pair outside the list is never checked. The Decision asks for AA "for every text and background pair in the token set".
**Failure mode:** The dev picks a token for borders and errors with no rule, and a real low-contrast pair ships while AC4 is green.
**Fix:** In REQ-040.AC1, give each role a token: input border (for example `--color-border` = `--color-text-secondary`, 5.40 on surface), inline error text = `--color-danger-text` on surface (8.15, add it to AC4), and disabled state. Add to the *Contrast* intro rule: `a component sets text on a background only as a pair listed in CONTRAST_PAIRS`. Optionally add an axe `color-contrast` check inside the existing J1 run (no new journey; a human approves the change to the L4 cases).

## Minor
- M1: REQ-041.AC6 and REQ-042.AC5 restate "1024 px and 1440 px" instead of citing *Supported widths*. Fix: cite the rule, so that answering Q1 changes one line.
- M2: The epic.md Assumptions give the hairline as 1.39:1, but `#C9DDF2` on `#F3F8FD` computes to 1.30. Fix: correct the number and name the background it is measured against.
- M3: The Decision lists the nav as "Cases, Runs, Milestones, and Projects and Users". REQ-041.AC2 puts Projects first. Fix: have the owner confirm the order.
- M4: REQ-042.AC2 keeps the content text "Not found" under a title of "Not found", so the text appears twice. REQ-012 and EPIC-B tests that use `getByText('Not found')` then match two elements. Fix: point those tests at `page-title`, or change the content text.

## Per-story notes (not findings)
- REQ-040.AC6: the rule says "has keyboard focus", but it does not say whether the ring shows on mouse focus (`:focus-visible` or `:focus`).
- REQ-040.AC7: "a type error and renders nothing" needs two checks, a `tsc` `@ts-expect-error` and a runtime render with `""`. Name both.
- REQ-041.AC5: the Tab order is "nav items, then content", but AC8 puts Sign out in the nav, after the items. State where it falls in the order.
- REQ-042.AC1: the band is "the first element of `app-content`", but Sign in and the load error have no `app-content` (AC8). Say "the first element of `app-content`, or of the page where there is no shell".
- REQ-042.AC3: "Edit case: the same, then ..." can be read as including the "Add case" item. Spell out the breadcrumb: `Projects / <project> / Edit case C<id>`.
- REQ-042.AC2: on Edit case the case ID comes from the URL, so it is the project name that is still loading, not the ID. Say which value shows "Loading", and that the title and breadcrumb show it at the same time.

## What is solid
The contrast ratios in REQ-040.AC4 are right when computed with the WCAG formula. The `data-testid`s are listed once and the existing ones are kept. The registry test (REQ-042.AC6) gives later pages an enforced hook to follow the pattern.
