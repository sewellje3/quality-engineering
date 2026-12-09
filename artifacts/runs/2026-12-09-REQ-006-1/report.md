# REQ-006 Sign out: browser run 2026-12-09-REQ-006-1

**Environment:** http://localhost:5173 (web) and :3000 (API), test-case-repo branch `dev/REQ-006-sign-out`, commit d0a1c68. Claude in Chrome, Windows 10, own tab. Seeded tester account (PER-003). Dev server started and stopped by the tester; no app code changed.

## Summary
| Case | Status | Note |
|---|---|---|
| REQ-006-TC-021 | Passed (Chrome) | 3/3 steps. WebKit not run |
| REQ-006-TC-022 | Blocked | Step 1: "Signout Probe 6A" cannot be seeded (no project create route). Steps 2-3 Untested. WebKit not run |
| Exploratory AC8 (separate) | Observed OK | Second tab went to /signin |

Pass rate: 1 of 2 cases passed, 1 blocked, 0 failed as executed. A supplementary observation on AC5 (below) looks like a defect.

## REQ-006-TC-021
Login proof: ![login](evidence/_login-tester.png)
| Step | Expected | Actual | Status |
|---|---|---|---|
| 1 Open /projects as Tester | dashboard and Tester's name | projects-dashboard shown; name "Tess Tester" | Passed ![](evidence/REQ-006-TC-021/step-01-passed.png) |
| 2 Click Sign out | /signin exactly, signin-form visible, no notice | POST /api/auth/logout 204; URL `/signin`; form visible; no signin-expired; name gone | Passed ![](evidence/REQ-006-TC-021/step-02-passed.png) |
| 3 Open /projects | redirect to /signin?returnTo=%2Fprojects, no dashboard | exactly that | Passed ![](evidence/REQ-006-TC-021/step-03-passed.png) |

Caveat: in step 2 and 3 screenshots the Email/Password fields look filled. That is Chrome's password-manager autofill (inputs match `:-webkit-autofill`; their JS value length was 0 on the freshly loaded page). Empty fields are proven at L1 by TC-006 per the case text, so not judged here.

## REQ-006-TC-022: Blocked
Step 1 expected the dashboard to list "Signout Probe 6A". The dashboard lists nothing, and the API has no project create route (routes: /api/auth/*, /api/users, /api/health), so the Given "API seed builder" cannot be met. Blocked, per the skill. ![step 1](evidence/REQ-006-TC-022/step-01-blocked.png)

### Supplementary observation (NOT a case result; steps 2-3 were run without the probe project)
Clean repro in a fresh tab: sign in, history [/projects, /projects], Sign out (history [/projects, /signin], logout 204), then Back.
- Expected (AC5): once signin-form is visible, URL is /signin?returnTo=%2Fprojects; no user name in the page.
- Actual: the page stayed on `/projects`, showing the user name "Tess Tester" and the Projects heading, for at least 7.6 s; no signin-form; never redirected. Live `GET /api/auth/me` with `cache:no-store` returned 401 at the same time.
- Cause seen: the two `GET /api/auth/me` calls on that load show `responseStatus 200, transferSize 0` (served from the browser HTTP cache). `/api/auth/me` has no Cache-Control header (checked on the API and through the proxy; ETag only). Page documents do carry `no-store` (/, /projects, /nonexistent) and /signin carries `no-cache`, as AC5 requires, so the gap is the API response.
- An earlier attempt in a tab with older history showed another user's name ("Ada Admin") the same way after Back. Screenshot: supplementary-first-attempt-stale-admin-page.png (history in that tab predated my run, so treat as secondary).
- Not judged as a case failure because the case is Blocked at step 1. Recommend a human review it, and the case be given an exact seed path.
- Also noted: the Sign out action replaces the history entry (history length stays the same), so Back from a fresh sign-in -> sign-out has no protected page to return to; the case's Back step only has meaning when earlier entries exist.

![back shows signed-in page](evidence/REQ-006-TC-022/supplementary-step-03-back-shows-signed-in-page.png)

## Exploratory: two tabs, same user (REQ-006.AC8), separate from the cases
Tab A and tab B both signed in as the Tester (tab A showed "Tess Tester" after tab B signed in; tab A had previously shown another user and updated via the sign-in notice). Signing out in tab B: tab A moved to `/signin` (no returnTo, no expired notice, signin-form visible, no user name) without any action in tab A. Result: as expected. ![](evidence/exploratory-AC8/other-tab-after-signout-in-first-tab.png)

## Not run
- WebKit half of TC-022 (and TC-021 "chrome and webkit" projects): only Chrome is available. Recorded as not run, not passed.
- Console error check: the `read_console_messages` tool was not loaded, so no console review.
- Sign out button keyboard/double-click, 15 s timeout, 5xx paths: not in these cases.
- Notes: the very first visit to http://localhost:5173/ redirected to `/signin?returnTo=%2Fprojects&reason=expired` because Chrome held a stale cookie from an earlier session; sign-in worked normally after. The `.env` seed password was used only to sign in and is not recorded here.
