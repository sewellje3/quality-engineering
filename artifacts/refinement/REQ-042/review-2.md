# Adversarial review: REQ-042 Page title pattern, round 2 (delta)
Verdict: **NOT READY**: 0 Blocker · 1 Major · 4 Minor

## Previous findings
- F1 resolved (AC1: the badge sits after `page-title`; `case-id` and `case-title` are in the content under an h2).
- F2 partly resolved: the breadcrumb before load is fixed (AC3). The malformed-ID rule added to AC2 conflicts with the rule that a page checks the role before the ID: see F6.
- F3 resolved (AC9 and a new *Screen states* row).
- F4 resolved (AC5: two name classes, `overflow-wrap: anywhere`).
- F5 resolved by owner decision (*Verification*: an L1 part plus a browser-run part; J2 unchanged).
- M1 to M5 resolved.

## Check of the author's malformed-ID assumption (`abc`, `007`)
- **REQ-012:** AC11 says "An unknown case ID shows 'Not found'". AC14 and EPIC-B *Identity and not found* say an unknown ID gets the 400 and the page shows "Not found".
- **Code:** in `test-case-repo/apps/api/src/ids.ts`, `positiveInteger` accepts only `/^[1-9]\d*$/` and safe integers. So `abc` and `007` already get 400 today, and CasePage renders `<NotFound />`.
- **Result:** the user already sees "Page not found" today, so this is a UI shortcut that changes nothing the user sees. Under REQ-012 it needs **no human decision**, with two conditions: it must not jump ahead of the role check (F6), and it must use the same test as the API (M6).

## Findings
### F6 [Major] [Contradiction] AC2: a malformed case ID before the role check
**Quote:** AC2 "A segment that is not a positive integer without leading zeros (`abc`, `007`) is not an assigned case ID: the page shows 'Page not found'".
**Problem:** Two signed-off REQs say the role check comes first. REQ-002 *Restricted pages*: "The page decides from the role, before it sends any data request, whether to show the forbidden page ..., so an ID in the URL that does not exist still gets the forbidden page". REQ-012.AC14: "Viewer gets the forbidden page with no data request, also for an unknown ID". AC2 gives a Viewer on `/cases/abc/edit` "Page not found". `CaseEditor.tsx` today checks `can()` before anything else.
**Failure mode:** A developer adds the ID check above the role check. A signed-off REQ-012 forbidden case (Viewer, unknown ID) then fails, or it passes only for well-formed IDs.
**Fix:** `... is not an assigned case ID: after the page's role check (REQ-002 Restricted pages; Edit case shows the forbidden page to a Viewer first), the page shows "Page not found" with no data request, and never a title such as "Case Cabc".` This also states the "no request" part of the assumption, which the text leaves out today.

## Minor
- M6 AC2: "positive integer without leading zeros" accepts `9007199254740993`, but the API's `positiveInteger` rejects it as unsafe. The title "Case C9007199254740993" then flashes before "Page not found". Fix: "valid by the same function the API uses (`positiveInteger`, moved to `packages/core`)".
- M7 AC9: "or with no response": page data requests have no timeout (the REQ-009.AC9 15-second limit is for `auth/me` only), so a hung request leaves the title "Loading" with no end. Fix: "a network error", or name a timeout.
- M8 *Verification*: "L4-style and not one of the journeys" doesn't give the value of the case-contract fields. Fix: say what to write in `layer` (L4), the journey (none) and `automation` (for example `"browser-run"`) for these cases, so ready-check and the coverage review can read them.
- M9 *Source scan*: "walking the tree is separate (REQ-043.AC2)" and "REQ-042 creates the file walker" say opposite things about which story owns, and tests, the walker. Fix: "REQ-042 creates and tests the walker; REQ-043.AC2 reuses it".

## Test-design notes (changes only)
- Case ID segment: valid · deleted (400 → Page not found) · `abc` · `007` · unsafe integer (M6) · Viewer on Edit with `abc` (forbidden, F6).
- AC9 phase adds: 5xx · network error. 400, 401 and 403 keep their own rows.
- Browser-run cases: AC1 computed styles, AC4 reload, AC5 at 1024 and 1440 px with the two name classes (4 combinations, all run).

## What is solid
AC1's L1 and browser-run split, the AC3 breadcrumb before load, and AC9 are clear and testable.
