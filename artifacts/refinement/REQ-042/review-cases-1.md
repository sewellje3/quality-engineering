# Adversarial coverage review: REQ-042 Page title pattern, cases round 1
Verdict: **NOT READY**: 0 Blocker · 4 Major · 5 Minor

Reviewed `artifacts/cases/REQ-042.cases.json` (30 cases) and `REQ-042.coverage.md` against REQ-042 (req-slice),
the EPIC-E intro, and the settled Decisions (browser-run L4 with no journey, WebKit risk accepted, J1 and J2 unchanged).
Layer split (26 L1, 4 browser-run) is pyramid-shaped and every browser-run case matches the deviation.

## Findings

### F1 [Major] [Coverage/Boundary] AC9: the status partition is half covered
**Quote:** AC9 "fails with a status other than 400, 401 or 403 ... A 400 shows "Page not found", a 403 the forbidden
page (REQ-002.AC5) and a 401 goes to Sign in (REQ-009.AC7)."
**Problem:** TC-014 tests 500, 503 and a network error. TC-015 tests 400 and 403. Two cases are missing: **401** (an
explicit clause with no case) and **404**, the class a developer is most likely to map to "Page not found" by
instinct. Unknown IDs return 400 (EPIC-B *Identity and not found*), so under AC9 a 404 means "Something went wrong".
The REQ-041 cases already encode the opposite oracle: `REQ-041.cases.json` lines 24, 160 and 225 say "/projects/999,
project request 404" gives "Page not found". Two signed-off suites would then disagree.
**Failure mode:** A 404 is mapped to "Page not found" and REQ-041's test passes while AC9 is broken. Or a 401 on
`get_case` shows "Something went wrong" instead of going to Sign in.
**Fix:**
- TC-014 `when`: add the row `· /projects/1 with get_project 404`. The existing Then covers it ("Something went wrong").
- TC-015 `when`: add the row `· /cases/7 with get_case 401`. Add to `then`: `"401 row: the app shows Sign in (URL /signin, page-title \"Sign in\"), not \"Something went wrong\""`.
- To the REQ-041 author (outside this file): change "404" to "400" in the three REQ-041 case rows.

### F2 [Major] [Coverage/State] AC8: the Sign in row with its own `GET /api/auth/me` pending has no case
**Quote:** *Screen states* "On Sign in: its own `GET /api/auth/me` pending (REQ-009.AC10), or no live session | no | "Sign in"".
**Problem:** TC-002 covers only the "no live session" half (a 401). TC-011 covers "pending" on /projects, where the title is "Loading".
**Failure mode:** A generic "auth pending gives Loading" branch also fires on /signin, so the user sees "Loading" in
place of "Sign in". No case fails.
**Fix:** Add a row to TC-002 (or create TC-031, PER-005, L1). `when`: `"/signin is rendered for each GET /api/auth/me outcome: pending (never resolves) · 401"`. `then` for both rows: `"one page-title \"Sign in\" in title-band inside app-content-plain; document.title \"Sign in\"; no page-title \"Loading\"; no side-nav"`.

### F3 [Major] [Wrong-reason pass] TC-025 and TC-026: the walker can skip subfolders and still pass
**Quote:** TC-025 fixture "a.tsx, b.ts, c.css, d.test.tsx, e.test.ts, theme/tokens.css, theme/scan.ts, f.md, g.json" → "exactly a.tsx, b.ts and c.css".
**Problem:** Every file the walker should include sits at the root. A non-recursive walker passes TC-025. TC-026 then
scans only the top-level files of `apps/web/src` and reports zero findings, so the AC7 gate passes while seeing almost nothing.
**Fix:**
- TC-025 `given`: add `pages/h.tsx, theme/x.css, a/b/i.ts, pages/h.test.tsx`. `then`: `"it returns exactly a.tsx, b.ts, c.css, pages/h.tsx, theme/x.css and a/b/i.ts"`.
- TC-026 `then`: add `"the walked list includes apps/web/src/components/TitleBand.tsx and the page component files of the AC2 routes"`. This proves the scan saw the real files.

### F4 [Major] [Wrong-reason pass] TC-029 and TC-030: text cut off with an ellipsis passes AC5
**Quote:** AC5 "A long title wraps inside the title band ... the title and each `breadcrumb-item` break inside a word when needed".
**Problem:** Take `white-space: nowrap; overflow: hidden; text-overflow: ellipsis` on `breadcrumb-item` (or on
`page-title` at 1440 px). The page scroll width stays within the viewport, the bounding boxes stay inside
`app-content`, and the text content is still the full name. Every check passes. Only `page-title` at 1024 px gets a
"more than one line" check. TC-018 only shows that `overflow-wrap: anywhere` is declared, and declaring it does not stop
a `nowrap` that overrides it.
**Fix:** In steps 2 and 3 of both cases, add this to `expected`: `"page-title and the project breadcrumb-item each have scrollWidth <= clientWidth (no hidden overflow) and computed text-overflow is not ellipsis"`. Add the same line to each `then`.

### M1 [Minor] [Coverage] AC1: "exactly one h1" is asserted on only 4 of 7 pages
TC-003 (Edit case) and TC-016 (Repository) check the title text only, and TC-005 never checks that the band is the first
element. Edit case is where an old form heading is most likely to survive. **Fix:** add this to the `then` of TC-003 and
TC-016: `"exactly one level-1 heading, page-title, inside title-band, the first element of app-content"`.

### M2 [Minor] [Layer] TC-024, TC-025 and TC-026 are labelled L1 but read files, or put the exclusion in two places
L1 means "no DB/files/network" (digest, Layers). TC-025 uses a temp folder and TC-026 reads the real tree. TC-024's
`*.test.tsx` row makes `scan()` exclude test paths too, although *Source scan* puts that exclusion in the walker's file set.
**Fix:** test the walker's filter as a pure function over a path list at L1, with the TC-025 fixture paths passed as
strings. Label the tree-reading gate in TC-026 `L2`, with why_layer "reads the source tree". Move the test-file row from
TC-024 to TC-025.

### M3 [Minor] [Flaky] TC-019 "waits for get_project to resolve"
With a mock that resolves at once, the "Loading" step may never render. **Fix:** in `given`, add `"get_project 1 is a promise the test resolves"`. Change `when` to `"the test clicks project-link 'Demo', reads the titles, then resolves get_project"`.

### M4 [Minor] [Duplicate, TP §2.6] Assertions already made elsewhere
- TC-007 asserts the titles "Projects" and "Users" again, which TC-001 already asserts.
- TC-015's "/projects/1 get_project 400" row repeats TC-012's Not found row.
- TC-016 asserts `document.title` "Demo" again, which TC-004 already asserts.

**Fix:** drop the TC-007 second Then, the TC-015 /projects/1 400 row and the TC-016 `document.title` clause.

### M5 [Minor] [Oracle] Expected results that are not exact
- TC-012 says "the content keeps its REQ-002.AC3 text". **Fix:** quote that text.
- TC-021's Then checks "breadcrumb parents equal its AC2 and AC3 row", but its parameter table has no parents column. **Fix:** add parents to each row (`/projects/:project_id` → Projects; `/projects/:project_id/cases/new` → Projects, project; `/cases/:case_id` and `/edit` → Projects, project; the others → none).
- TC-022 has no fixture whose breadcrumb parents differ. **Fix:** add `· entry '/cases/:case_id' with parents [Projects] only`.

## Notes (not findings)
- coverage.md "Gaps / Tooling" is out of date: `scripts/ready-check.mjs:122` and `schemas/test-case.schema.json:51-52` already exempt `automation: "browser-run"`. Delete that bullet.
- TC-028 and TC-029: the schema has no check op for the tab title, so the agent reads `document.title` by hand. Say so in step 2. Use a project name that cannot clash with seeded data, for example `Demo-<timestamp>`, so the link click has only one match.

## What is solid
Malformed IDs with role before ID (TC-008 to TC-010), checked against the real `positiveInteger` (it returns null).
TC-004 checks that title and breadcrumb change at the same time. The scan has positive and negative cases for every
AC7 form. The browser-run cases match the deviation exactly.
