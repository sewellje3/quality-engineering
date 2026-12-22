---
req: REQ-042
title: Page title pattern
status: in-dev
round: 3
signoff_by: Jeff Sewell
signoff_at: 2026-12-22T20:37:39.142Z
req_hash: 1fa79566abcae769
cases_hash: 142dd186d099b77c
---

## Source
Chat 2026-12-21, owner option B (Jeff Sewell). Epic record `artifacts/refinement/EPIC-E/epic.md` (shared rules in the Epic E intro, `node scripts/req-slice.mjs EPIC-E`); its Decisions apply and are not reopened. Epic review 1 answered in epic.md.

## Assumptions
- [ ] **Minor** Assumption: titles Case C<id>, Edit case C<id>, Add case, forbidden "Not allowed", Not found "Page not found", pending "Loading".
- [ ] **Minor** Assumption: tab title equals the page title exactly, no app-name suffix.
- [ ] **Minor** Assumption: Users is top-level, no breadcrumb; project name for the breadcrumb comes from the API.
- [ ] **Minor** Assumption: the title component file is the only place that writes an h1 or document.title (AC7).

- [x] **Major** Assumption (confirmed: review-2 checked it against REQ-012 and the API, F6 and M6 applied): a case_id URL segment that is not a positive integer without leading zeros (`abc`, `007`) shows Page not found (it narrows the REQ-012 not-found rule for malformed IDs; no request is sent).
- [ ] **Minor** Assumption: the browser-run cases for REQ-042 are a bindings §7 item needing human approval at sign-off.

- [x] Accepted risk (owner 2026-12-21): WebKit layout is not verified in v1.

## Open questions
- [x] EPIC-E Q7 declined (no axe check in J1 for v1), see EPIC-E/epic.md Decisions.
- [x] **Blocker** Q: REQ-042-TC-004 contradicts REQ-042.AC3 and REQ-042-TC-005. On the Repository (`/projects/1`) the items are `Projects / <project name>`, so the project item is the last one: AC3 says it is not a link and has `aria-current="page"`, and TC-005 expects the same ("Demo" is a link "except where it is the last item"). TC-004 expects that second item, after load, to be a link "Demo" to `/projects/1`. No build can pass both. Proposed fix (cases only, AC3 unchanged; needs a new sign-off): in TC-004's second Then, replace "is a link \"Demo\" to /projects/1" with "is \"Demo\", not a link, with aria-current=\"page\"". (Raised at dev start, 2026-12-22; no code written.)

## Decisions
- 2026-12-22 Jeff Sewell (chat): approved amending REQ-042-TC-004 so the loaded project item on the Repository is "Demo", not a link, with aria-current="page" (AC3 unchanged), and re-signing.
- 2026-12-22 Jeff Sewell (chat): approved amending the pixel expectations of REQ-042-TC-027 (bottom border width) to the value Chrome snaps to whole device pixels; specified values unchanged.
- Owner decisions 2026-12-21 in EPIC-E/epic.md (palette, layout, widths, dark mode out, split, status pairs, header wording, project-scoped nav, colours-only scan, nav order, load error in the shell).
- 2026-12-21 Jeff Sewell: visual checks (computed colours, focus ring, no sideways scroll at 1024 and 1440, title wrapping) = agent browser-run cases in Claude in Chrome plus L1 tests on the CSS and source text; no new automated browser tests, no change to signed-off J1 or J2 cases; WebKit by hand. Browser-run cases are L4-style with steps, not journeys J1 to J5: a bindings §7 item for human approval at sign-off.
- 2026-12-21 Jeff Sewell: the "Cases" nav item goes to /projects/:project_id from Add case, Case page and Edit case; the app-name link nav-home is removed.
- 2026-12-21 Jeff Sewell: Delete buttons and role="status" success messages stay plain; error alerts use the danger pair; REQ-043 holds the element-to-token map.
- 2026-12-21 Jeff Sewell: case page title is "Case C<id>" (the case's own title stays as a sub-heading); a page whose own data fails to load shows "Something went wrong".
- 2026-12-21 Jeff Sewell: WebKit layout is NOT verified in v1; the owner accepts the risk (Chrome is browser-run; L1 tests are browser-independent). This replaces "WebKit checked by hand".
- 2026-12-21 Jeff Sewell: every "Add" action is primary: project-add, section-add and case-add (a Link styled as a primary button).
- 2026-12-21 Jeff Sewell: approved deviation: browser-run cases outside J1 to J5 are allowed for Epic E visual checks; recorded in docs/testing-principles-bindings.md Deviations and the digest (testing-principles.md untouched).

## Findings log
| Round | Finding | Author response |
|---|---|---|
| 1 | (no review yet) | intake; epic findings F1 to F8 and M1 to M4 answered in EPIC-E/epic.md |
| 1 | F1 [Major] what the h1 holds | fixed: AC1 moves the Completed badge after page-title and case-id and case-title into content; case title under an h2 (owner decision (4): Case C<id>) |
| 1 | F2 [Major] case page before load | fixed: AC3 breadcrumb Projects / Loading / Case C<id> until loaded; AC2 a case_id segment that is not a positive integer without leading zeros shows Page not found (assumption, see Assumptions) |
| 1 | F3 [Major] data failure title | fixed: new AC9 and a Screen states row, title Something went wrong (owner decision (4)) |
| 1 | F4 [Major] long name without spaces | fixed: AC5 covers 80 characters with spaces and 80 x W, overflow-wrap anywhere |
| 1 | F5 [Major] layer | fixed: *Verification*; AC1, AC4, AC5 name an L1 part and a browser-run part; no change to J2 (owner decision (1)) |
| 1 | M1 | fixed: AC7 also flags as=h1, aria-level 1, document[title], hand-built breadcrumb |
| 1 | M2 | fixed: AC4 index.html title is Loading |
| 1 | M3 | fixed: AC3 separator aria-hidden, not in an item |
| 1 | M4 | fixed: AC6 L1 parameter table is the AC2 table |
| 1 | M5 | fixed: the claim no text appears twice is dropped; AC2 says tests scope text to page-title, app-load-error or the status element |
| 2 | F6 [Major] malformed ID before role check | fixed: AC2 says the Page not found for a rejected segment comes after the page's role check, with no data request |
| 2 | M6 | fixed: AC2 uses positiveInteger, the API's function moved to packages/core (a dev note: this moves existing API code, no REQ text changes) |
| 2 | M7 | fixed: AC9 says a network error instead of no response |
| 2 | M8 | fixed: *Verification* gives the case fields (layer L4, persona, no journey, automation browser-run) |
| 2 | M9 | fixed: *Source scan* says REQ-042 creates and tests the walker and REQ-043.AC2 reuses it |
| 2 | owner (1) | fixed: WebKit not verified in v1 (accepted risk) |

## Sign-off
(written by `node scripts/ready-check.mjs REQ-042 --signoff "<name>"`)
