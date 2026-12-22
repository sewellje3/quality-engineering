# Adversarial review: REQ-042 Page title pattern, round 1
Verdict: **NOT READY**: 0 Blocker · 5 Major · 5 Minor · risk 2×3 = 6 (Standard)

Risk: impact 2 (every page and state changes, and the tests that find headings move with them; no data or permissions are touched) × likelihood 3 (7 pages and 6 states retrofitted, with async title sources). Tier Standard (bindings §4).

## Findings
### F1 [Major] [Outputs] AC1, AC2: what is in the h1 today
**Quote:** AC2 "Repository ... the project's name"; "Case page ... 'Case C<id>'"; AC4 "`document.title` is exactly the `page-title` text".
**Problem:** In `test-case-repo` the Repository `<h1>` holds the name and the "Completed" badge (`project-completed-badge`, EPIC-B *Read-only*, REQ-043.AC5). The case page `<h1>` holds `case-id` and `case-title` (REQ-012.AC11). AC1 moves page content to `h2`, but nothing says where these elements go.
**Failure mode:** If the badge stays inside `page-title`, the h1 text becomes "Demo Completed" and the tab title breaks AC4. Or the badge or the case title gets dropped, which breaks REQ-010 and REQ-012 cases that are already signed off.
**Fix:** `- AC1 (add) Elements that the h1 holds today move out of it: the "Completed" badge sits in title-band right after page-title, outside the h1; the case page shows case-id and case-title in its content under an h2. Their data-testids and texts are unchanged.`
**Human question:** Should the case page title be "Case C<id>" (shown at once, assumed) or "C<id> <case title>" (says more, but shows only after the case loads)? (recommended: "Case C<id>", with the case title kept as the content's h2)

### F2 [Major] [State] AC2, AC3: case pages before the case has loaded
**Quote:** AC2 "`<id>` is the case's ID from the URL, so these titles show at once"; AC3 "`<project name>` links to `/projects/:project_id` ... Until the project name is loaded the `<project name>` item ... shows 'Loading'". Intro *Project context*: "the project is the case's project, known once the case has loaded".
**Problem:** On `/cases/:case_id` and `/cases/:case_id/edit` the project ID is unknown until `get_case` answers. AC3 doesn't say whether the breadcrumb exists in that time, or what the project item's `href` is. REQ-041.AC2 leaves the project nav items out of the DOM in that time, so the two stories may disagree. Also, the REQ-009 matcher accepts `/cases/abc`, `/cases/007` and `/cases/a%20b`. Taking the title "from the URL" then gives "Case Cabc", "Case C007" (the case is C7) or a percent-decoded string, before the switch to "Page not found".
**Failure mode:** A breadcrumb link with `href="/projects/undefined"`. Two engineers handle the gap differently. A tab title flickers to "Case Cabc".
**Fix:** `- AC3 (add) On a case page, until the case has loaded, the breadcrumb is "Projects / Loading / <title>", where the "Loading" item is not a link; once the case has loaded it becomes the project link, as above.` `- AC2 (add) <id> is the case_id URL segment as React Router decodes it; a segment that is not a positive integer without leading zeros shows "Page not found" at once, without a request.` (Or state that the "Case Cabc" flash is accepted.)

### F3 [Major] [Errors] Page data failing to load has no title
**Quote:** AC2 "only the project name can be 'Loading'"; *Screen states* covers only the REQ-009.AC9 `auth/me` failure.
**Problem:** When `get_project` or `get_case` fails with 5xx or a network error, the app shows "Could not load the sections." (RepositoryPage) or "Could not load the case." (CasePage). No row of AC2 or of *Screen states* gives that state a title. Read literally, the Repository title and breadcrumb stay "Loading" for ever, and on a case page the project nav is never shown.
**Failure mode:** The title reads "Loading" while an error alert shows under it. The tab title says "Loading". No test can say what pass looks like.
**Fix:** `- AC9 When a page's own data request for its title source (get_project on the Repository and Add case, get_case on Case page and Edit case) fails with a status other than 400, 401 or 403, or with no response, the page title and tab title are "Something went wrong", there is no breadcrumb, and the side nav is as in the load-error row of Screen states; the page's existing alert text is unchanged.`
**Human question:** Is "Something went wrong" (the same as the owner's load-error title) right for a page whose data failed to load? (recommended: yes, one wording for every failure)

### F4 [Major] [Inputs] AC5: a long name with no spaces
**Quote:** AC5 "A long title (a project name of 80 characters, REQ-010) wraps inside the title band".
**Problem:** REQ-010 allows any 1–80 characters after trimming, so a name can have no break points. 80 × "W" at 28 px is about 1,600 px wide. The content area at 1024 px is 784 px (1024 − 240). Ordinary text wrapping does not break a single word, so only `overflow-wrap: anywhere` (or `break-word`) keeps it inside.
**Failure mode:** A test with "Lorem ipsum ..." passes, and a real 80-character name with no spaces scrolls the page sideways.
**Fix:** `- AC5 ... for each of: 80 characters with spaces, and 80 characters with no space (80 × "W"); the title and each breadcrumb-item break inside a word when needed (overflow-wrap: anywhere).`

### F5 [Major] [TP] AC1, AC4, AC5: the layer is not named
**Quote:** AC1 "font size `--font-size-title` (28 px) ... background `--color-band-bg`"; AC4 "after a reload"; AC5 "no horizontal page scroll at the *Supported widths*".
**Problem:** jsdom has no layout and does not resolve `var()` through stylesheets. So AC1's computed styles, AC4's reload and AC5's wrapping and scroll width can only be seen in a real browser. L4 is limited to J1–J5 (bindings §2, TP §3.1). J1 never opens a project, so the 80-character name (AC5) is not on any journey. REQ-041.AC6 has the same gap. This is a cross-story issue: settle it once.
**Failure mode:** Either the ACs are never verified, or someone adds Playwright specs outside a journey without approval.
**Fix:** Say for each AC how it is verified. AC1: an L1 check that the `.title-band` and `page-title` rules use the named tokens (CSS text), plus `getByRole('heading', {level: 1})` in each page's L1 test. AC4: L1 with a mocked router (navigate, rerender, title change), with reload covered by J1's existing reload step if it has one. AC5 and the rendered styles: one L4 step added to J2 (it opens a Repository page) at 1024 and 1440 px in Chrome and WebKit, using a project with an 80-character name.
**Human question:** May the J2 cases (signed off) gain a title-band step at both widths, or is AC5 a manual check for v1? A change to J2 needs your approval (bindings §7). (recommended: add it to J2, no new journey)

## Minor
- M1 AC7: the negative example "the text 'h1' in a string" exempts `<Text as="h1">` and `createElement(tag)` with `tag = "h1"`. Also not covered: `role="heading" aria-level={1}`, `document["title"] =`, and a hand-built `nav aria-label="Breadcrumb"`. Fix: also flag `as="h1"`, `aria-level={1}`/`"1"` and `document[` + `title`. The L1 page tests already assert exactly one level-1 heading, so the scan doesn't need to be perfect.
- M2 AC4: `apps/web/index.html` has `<title>Test Case Manager</title>`, which shows until React mounts and is outside the scan. Fix: "index.html's `<title>` is 'Loading'" (it matches the first Screen states row).
- M3 AC3: the text doesn't say whether the "/" separator is part of the `breadcrumb-item` text. Fix: "the separator is not inside any breadcrumb-item and is `aria-hidden`; each item's text is exactly its label".
- M4 AC6: "one entry per row of the AC2 table" can't be checked by a machine against a Markdown table. Fix: "the L1 test holds the AC2 table (route, title) as its parameter table". `PAGE_ROUTES` today has exactly these 7 patterns (`packages/core/src/return-target.ts`).
- M5 AC2: the claim "so no text appears twice" fails for the load error: the title "Something went wrong" is a prefix of the REQ-009.AC9 alert "Something went wrong. Try again.", and the title "Loading" sits next to the existing "Loading…" status. Fix: tests scope text to `page-title`, `app-load-error` or the status, or drop the claim.

## Test-design notes
Personas: PER-005 (Sign in, the Loading state, load error with no known user); PER-001 (Users page, Admin nav); PER-002 and PER-003 (project pages); PER-004 (the forbidden page on Add case and Edit case).
| Parameter | Classes | Boundaries |
|---|---|---|
| page or state | the 7 AC2 pages · Loading · forbidden · Page not found · load error with and without a known user · page data error (F3) | none |
| title source | static · from the URL (case ID) · async (project name) | the case ID: valid · not an integer · leading zero (F2) |
| project name | short · 80 with spaces · 80 with no space · HTML-like `<b>x</b>` (must render as text) · non-ASCII | 1 and 80 characters |
| async phase | pending · loaded · 400 → Page not found · 403 → Not allowed · 5xx or timeout (F3) | none |
| how the page is reached | direct load · in-app navigation · reload | none |
| width × browser (L4 only) | 1024, 1440 × Chrome, WebKit | none |
States: pending → loaded, title and breadcrumb switch together (AC3); pending → Page not found or Not allowed (the breadcrumb and project nav are removed). Pairwise: no. The page and the phase depend on each other and form an L1 state table. Width × browser × name class is 8 combinations, so run them all at L4 (≤ 12, bindings §4). Most cases are L1 (component render with mocked fetch), plus the AC6 and AC7 L1 tests.

## Out-of-scope suggestions
- An app-name suffix in the tab title ("Demo · TCM") would help users with many tabs. It is an assumption, not a gap.

## What is solid
The per-page title and breadcrumb tables, the bijection test between the registry and `PAGE_ROUTES` (AC6), and the scan with positive and negative inputs (AC7) are concrete and testable. Keep them.
