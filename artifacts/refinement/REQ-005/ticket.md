---
req: REQ-005
title: Sessions and protected pages
status: draft
round: 1
issue:
---
## Source
split from REQ-001 (Decision Q1, 2026-12-07). Origin: review-1 F2, F3, F7 of artifacts/refinement/REQ-001/review-1.md; requirements/tcm-requirements.md (Epic A).
Moved in from REQ-001 by Decision Q3 (Jeff Sewell, 2026-12-07; REQ-001 review-3 F23, F29): REQ-005.AC11 (a token the sign-in request carried that matched no live session is still not signed in; was the last clause of REQ-001.AC12), AC12 (a successful sign-in ends a live session the request carried; was REQ-001.AC13), AC13 (any non-200 sign-in response leaves that session unchanged; new, review-3 F29), AC14 (signed-in user opening Sign in goes to the Projects dashboard; was REQ-001.AC14, so the ticked question below now applies to REQ-005.AC14). Their assumptions are still tracked in the REQ-001 ticket. REQ-005 now has 14 ACs, which bears on the open AC-count question below. Also added for review-3 F28: `GET /api/auth/me` has the same value types and values as REQ-001.AC3. REQ-005 now also depends on REQ-004 for AC13's 429 case.

## Assumptions
- [ ] **Major** Assumption: Session expiry boundary: a request at sign-in + 7:59:59 is authenticated; at or after + 8:00:00 it is not. Expiry is computed from an injectable clock (TP §6.3, no sleeps) (REQ-005.AC1). (REQ-001 F2, Decision 2)
- [ ] **Major** Assumption: On an expired session the UI redirects to Sign in and shows "Your session has expired. Please sign in again."; the API returns 401 `{ "error": "Session expired" }`; a request with no session cookie, or with a cookie of an unknown or signed-out session, returns 401 `{ "error": "Not signed in" }`. After signing in again the user returns to the page they were on (Decision 5 applied to expiry as well as deep links) (REQ-005.AC2, AC3). (REQ-001 F2, F3)
- [ ] **Major** Assumption: Session-authenticated endpoints are every `/api/` endpoint except `POST /api/auth/login`, when the request has no `Authorization` header; the web UI calls `/api/v2` with the session cookie, and a request with neither cookie nor API key gets 401 `{ "error": "Not signed in" }`, which is the JSON error body of REQ-003.AC2 for a missing credential. `GET /api/auth/me` → 200 with the user, or 401 (REQ-005 intro, AC3). (REQ-001 F4)
- [ ] **Major** Assumption: "This app's own pages" (Decision 5) means a return target, passed as `/signin?returnTo=<url-encoded path>`, that is a relative path starting with a single `/`, does not start with `//` or `/\`, is not under `/api/`, is not the Sign in page, and matches an app route. Anything else (absolute URL, `//host`, `/\host`, a scheme such as `javascript:`, an unknown route) is ignored and the user lands on the Projects dashboard. The target page's own rules still apply after sign-in (for example a Viewer returned to an Admin page gets that page's forbidden state, REQ-002) (REQ-005 intro, AC5, AC6). (REQ-001 F3)
- [ ] **Major** Assumption: Session cookie attributes: `HttpOnly`, `SameSite=Lax`, `Path=/`, `Secure` when served over HTTPS (REQ-005.AC7). (REQ-001 F7)
- [ ] **Major** Assumption (Decision Q2): "Unsaved work" is the field values of the create or edit form open when a save is rejected with 401 "Session expired" (Case editor including steps, result in the Test execution panel, Add run including case selection, and the other create/edit forms). It is kept in the browser only, in that tab's `sessionStorage`, keyed by user id and page path, and never sent to the server except by the user's own later save. It is restored only for the same user in the same tab, with the notice "Unsaved changes restored. Save to keep them." (`role="status"`), and is not saved automatically. It is deleted when restored, when a different user signs in in that tab (AC10), or when the tab is closed; it is not restored in another tab or browser (REQ-005 intro, AC8–AC10).
- [ ] **Minor** Assumption: Expiry is only noticed on the next page load or API request; a page left open shows no timer or warning before 8:00:00.

## Open questions
- [ ] **Minor** Q: REQ-005 has 10 ACs, above the ~8 guideline, because Decision Q2 added AC8–AC10 (unsaved-work recovery). Keep them here or move them to a new REQ-007 "Restore unsaved work after re-sign-in"? (options: A — keep in REQ-005, as Decision Q2 says / B — split into REQ-007, built after REQ-005; recommended: A, because Decision Q2 places it in REQ-005 and the three ACs are client-side and small; choose B if the PR for REQ-005 grows too large.)
- [x] **Minor** Q: What does a signed-in user see when opening the Sign in page by URL? (options: A — redirected to the Projects dashboard / B — Sign in page is shown and signing in replaces the session; recommended: A, because it avoids a second session and is what most apps do.) — decided, see Decisions (option A, copied from REQ-001). Applied in REQ-005.AC14 (moved by Decision Q3).
- [ ] **Minor** Q (seam from REQ-001 review-2 F21): Does the return target survive a failed sign-in, a validation error or a locked response? (options: A — yes: after a failed sign-in (REQ-001.AC4), a validation error (REQ-001.AC8–AC10) or a locked response (REQ-004.AC4) the Sign in URL keeps its `returnTo`, and the next successful sign-in follows REQ-005.AC5/AC6; add this as one AC in REQ-005 / B — no: the return target is dropped after any unsuccessful attempt; recommended: A, because otherwise a user who mistypes once lands on the dashboard instead of the page they asked for, and the rule is REQ-005's return-target rule, so it is stated once here.)

## Decisions
- 2026-12-07 Jeff Sewell: Q "how is the 8-hour session measured" (F2) → fixed lifetime: 8 hours from sign-in, regardless of activity. (copied from REQ-001)
- 2026-12-07 Jeff Sewell: Q "where does a user land after signing in from a link to an inner page" (F3/AC1) → the page they asked for (return to the requested page); otherwise the Projects dashboard. The return target must be restricted to this app's own pages (no open redirect). (copied from REQ-001)
- 2026-12-07 Jeff Sewell: Q1 "how to split REQ-001" (round 2) → option A: four REQs plus NFR-5. REQ-001 Sign in, REQ-004 Sign-in lockout, REQ-005 Sessions and protected pages, REQ-006 Sign out, NFR-5 credential and token handling. References to the lockout move from REQ-001.AC4 to REQ-004. Each new REQ is refined in its own ticket. (copied from REQ-001)
- 2026-12-07 Jeff Sewell: Q2 "unsaved work when the session expires mid-save" (round 2) → kept and restored: the UI keeps the unsaved form and restores it after the user signs in again (belongs to REQ-005). (copied from REQ-001)
- 2026-12-07 Jeff Sewell: round 2, Q "signed-in user opens Sign in" (F15) → redirect to the Projects dashboard; to switch accounts the user signs out first. (Also answers the same open question on REQ-005.) (copied from REQ-001)

## Findings log
| Round | Finding | Author response |
|---|---|---|

## Sign-off
