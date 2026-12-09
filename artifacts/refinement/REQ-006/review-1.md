# Adversarial review — REQ-006 Sign out — round 1
Verdict: **NOT READY** — 1 Blocker · 4 Major · 4 Minor · risk 3×2 = 6 (High tier, bindings §4: sessions/security → 3-way where pairwise applies)

Risk reasoning: impact 3 (a sign-out that leaves the server session live keeps a shared computer
signed in, TP permissions/security); likelihood 2 (the route is new, the cookie-clearing and the
back/forward cache rules are easy to get half right, and the UI error paths are unspecified).

Build state checked in `../test-case-repo`: `POST /api/auth/logout` is listed in the registry as an
unguarded route but not mounted (`registry.int.test.ts:41`); sessions already carry `endedAt`
(`schema.ts:56`). No cross-tab notice exists in `apps/web/src`. REQ-009 has no cases file and its
ticket is `status: draft`.

## Findings

### F1 [Blocker] [Errors] AC1, AC2 — UI behaviour when the sign-out request does not return 204
**Problem:** AC2 says "After signing out, the user lands on the Sign in page", but only AC5's 204 is
specified. The ticket assumption and REQ-005 intro say logout with an expired session gets **401**
"Session expired" and with an ended/unknown/no cookie gets **401** "Not signed in". REQ-009.AC7 then
says any UI request answered 401 navigates to `/signin?returnTo=<current page>` (plus
`&reason=expired` for "Session expired"). So the 401 paths contradict the ticket's own assumption
that Sign in shows no message after sign-out, and put a return target on a deliberate sign-out.
5xx and network failure (or no response) are not covered at all.
**Failure mode:** (a) a user whose session expired clicks Sign out, lands on Sign in with "Your
session has expired" and a `returnTo`, and the next user of the computer is sent back to the
previous user's page; (b) on a 5xx the UI either does nothing (user thinks they are signed out but
the session is live) or navigates to Sign in anyway (same, worse: it looks like success).
**Fix:** add
`- AC6 If POST /api/auth/logout returns 401 (either body, REQ-005.AC2, AC3), the UI goes to /signin
with no returnTo and no reason, as after a 204; REQ-009.AC7 does not apply to the sign-out request.`
`- AC7 If POST /api/auth/logout returns any other status, or no response within 15 seconds, the user
stays on the page, which shows "Sign out failed. Try again." (role="alert", data-testid="sign-out-error"),
and the session is unchanged.`
**Human question:** see Q1.

### F2 [Major] [Outputs] AC5 — "a Set-Cookie header that clears the session cookie"
**Problem:** "clears" has no exact attributes. A browser deletes a cookie only when name, `Path`
(and domain) match; a `Set-Cookie: tcm_session=; Path=/api` clears nothing. Whether the 401 logout
responses also clear the cookie is unstated.
**Failure mode:** the server ends the session but the browser keeps the dead cookie; harmless for
access, but the next app load gets 401 and REQ-009.AC1 adds a `returnTo` to the page the previous
user was on. A test can't say pass/fail on "clears".
**Fix:** `- AC5 ... returns 204 with no body and exactly one Set-Cookie for tcm_session with an empty
value, Path=/, HttpOnly, SameSite=Lax, Expires=Thu, 01 Jan 1970 00:00:00 GMT (Max-Age=0 allowed in
addition), and Secure exactly when REQ-005.AC4 sets it. A 401 logout response sends no Set-Cookie.`
(or "also clears it", see Q2).
**Human question:** see Q2.

### F3 [Major] [State] AC1 — "invalidates this session"
**Problem:** "invalidates" is not a REQ-005 term. REQ-005 defines *ended* (never live again) and the
*carried session* (first `tcm_session` wins). AC1 does not say which session is ended when the
`Cookie` header holds two `tcm_session` values, nor what a second Sign out (double click, or
replayed request) gets.
**Failure mode:** the implementation ends every session matching any cookie, or the last one; or a
double click sends two requests and the UI handles the second's 401 through REQ-009.AC7 (see F1).
**Fix:** `- AC1 Selecting "Sign out" (data-testid="sign-out") sends POST /api/auth/logout, which ends
the carried session (REQ-005 intro "Carried session"; other tcm_session values in the header are
ignored and not ended). A later request with that token returns 401 { "error": "Not signed in" }
(REQ-005.AC3) or, for a page, redirects to Sign in (REQ-009.AC1). A second logout with the same token
returns that 401. The control is disabled while the request is in flight.`

### F4 [Major] [Consistency] AC3 and REQ-009.AC8 — other tabs; dependency on an unrefined REQ
**Problem:** AC3 covers "another browser" but not other tabs of the same browser profile, which
share the cookie and so are signed out too. REQ-009.AC8 says "when ... a sign-out completes in one
tab, every other open tab ... sends GET /api/auth/me again" — the sign-out tab must emit that notice,
and REQ-006 does not say so. Nothing names who proves AC8's sign-out half. Also REQ-006.AC1 and AC4
rely on REQ-009's redirect, but REQ-009 is still a draft with no cases.
**Failure mode:** REQ-006 ships without the notice; REQ-009.AC8's sign-out half is untested by
either ticket; other tabs keep showing the user's name and projects until their next request.
**Fix:** `- AC8 Signing out also signs out the user's other tabs in the same browser profile (same
session): the signing-out tab notifies them as REQ-009.AC8 defines, and each goes to /signin with no
return target.` and `Depends on: REQ-001, REQ-002, REQ-005, REQ-009 (built first)`.
**Human question:** see Q3.

### F5 [Major] [TP] AC4 — "renders no protected content ..., including from the back/forward cache"
**Problem:** No oracle for *when* "renders" is judged. On a bfcache restore the browser paints the
cached page before any script runs; only `Cache-Control: no-store` on the document (or a
`pageshow`/`persisted` re-check) prevents or follows it. "renders no protected content" read
literally means no frame ever shows it, which no test can observe reliably (TP §4.5, §2.7 flaky).
Also only observable at L4 (fine: J1 includes sign-out) but Playwright's WebKit is not Safari, so the
WebKit result says less than AC4 claims.
**Failure mode:** testers disagree on pass/fail; a test that samples the DOM right after Back is
flaky; developers pick a mechanism that passes in Chrome but not WebKit.
**Fix:** `- AC4 After signing out, pressing Back in Google Chrome or WebKit (NFR-4) leads to /signin
(with no return target): once the Sign in form (data-testid="signin-form") is visible, the page
contains no project names and no user name, and no request is sent with the old cookie that returns
data. Documents of protected pages are served with Cache-Control: no-store.`
**Human question:** see Q4.

### F6 [Minor] [Roles] whole REQ — actor and REQ-002
No persona or role is named. Add: "Sign out is shown in the header to every signed-in user
(PER-001–PER-004, all roles; `POST /api/auth/logout` needs no action ID, REQ-002 registry) and not on
the Sign in page." List REQ-002 in Depends on (the existing case TC-001 already asks for it).

### F7 [Minor] [Outputs] AC2 — "lands on the Sign in page"
Make it exact: "the URL is `/signin` with no `returnTo` or `reason`, the form is empty and no notice
is shown" (moves the ticket's Minor assumption into the text).

### F8 [Minor] [Clarity] AC1 — "Selecting"
State: no confirmation dialog; the button is reachable and operable by keyboard (NFR-2); unsaved work
on the page is discarded without a prompt (REQ-008 covers rejected saves only).

### F9 [Minor] [TP] cases file — REQ-006-TC-001 Given
Its Given says "REQ-006 must list REQ-002 in 'Depends on'": a requirement change belongs in a review
finding (F6), not in a test's precondition. Also, the ticket's open item requires three more L3 rows
(expired logout, 401 "Not signed in" classes, `Content-Length: 1048577`); the file has one case.

## Missing acceptance criteria (proposed)
- AC6 (401 on sign-out → plain `/signin`), AC7 (other failures → alert, stay), AC8 (other tabs) — see F1, F4.

## Test-design notes
| AC | Persona | Layer | Parameters / classes |
|---|---|---|---|
| AC1 server half | PER-001–004 (one per class suffices; role is not a factor: logout has no action ID) | L3 | carried session: live · two `tcm_session` (first live, second live) ; follow-up request: API (401 body) |
| AC1 page half | PER-004 | L4 (J1) | page redirect to Sign in |
| AC2 | PER-001 | L4 (J1) | URL exact |
| AC3 | PER-002, two cookie jars | L3 | session A ended, session B live → B authenticated |
| AC4 | PER-001 | L4 (J1), chrome + webkit | Back after sign-out; bfcache restore |
| AC5 | PER-003 | L3 | status, empty body, Set-Cookie attributes; HTTP vs HTTPS (Secure) |
| REQ-005 logout rows (ticket open item) | PER-003 | L3 | cookie: expired · none · unknown · ended → 401 bodies; Content-Length 1048576 / 1048577 (raw socket) |
| F1 UI paths | PER-004 | L1/L2 component (stubbed fetch) | logout response: 204 · 401 expired · 401 not signed in · 500 · timeout |

States: live → ended (sign-out); expired → expired (sign-out refused); ended → ended (second
sign-out 401). Pairwise: **no** — each area is one parameter (equivalence classes + boundaries,
TP §4.2); the High tier's 3-way does not apply because no 3 independent parameters exist.

## Out-of-scope suggestions
- "Sign out of all devices" (explicitly not this REQ; REQ-005 lists ending other sessions as out of scope).

## What is solid
The "this session only" decision is clear and testable (AC3), AC1 ties to REQ-005's exact 401 body,
and AC5 pins status and empty body. Keep these.

## Human questions
- **Q1 (F1, Blocker)** Sign-out request fails. Options: A) 401 of either kind → plain `/signin`, no
  notice; other errors/timeouts → stay with an alert, session unchanged; B) any failure → go to
  `/signin` anyway (client forgets the user); C) 401 follows REQ-009.AC7 (return target + expired
  notice). **Recommend A**: B shows "signed out" while the server session may be live; C sends the
  next person to the previous user's page.
- **Q2 (F2)** Does a 401 logout response clear the cookie? A) no, only 204 clears it; B) every logout
  response clears it. **Recommend B** for "Not signed in" and expired alike: the user asked to leave,
  and a dead cookie only produces a misleading `reason=expired` later; the session row stays expired
  as decided (clearing the cookie does not end it).
- **Q3 (F4)** Who proves REQ-009.AC8's sign-out half, and build order? A) REQ-006 ships the notice and
  its cases (cases go in the REQ that ships the behaviour, as REQ-002 Q11/Q12); REQ-009 built first;
  B) REQ-009 owns it and REQ-006 waits. **Recommend A.**
- **Q4 (F5)** Back after sign-out: is a momentary paint of the cached page acceptable if it is
  replaced by Sign in? A) yes, judge once Sign in is visible, plus `Cache-Control: no-store` on
  documents; B) no, nothing may ever paint (requires no-store and cannot be asserted reliably).
  **Recommend A.**
