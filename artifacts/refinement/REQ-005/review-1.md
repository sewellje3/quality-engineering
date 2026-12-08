# Adversarial review — REQ-005 Sessions and protected pages — round 1
Verdict: **NOT READY** — 0 Blocker · 8 Major · 5 Minor · risk 3×3 = 9 (High: permissions and security, bindings §4 → 3-way)

Risk reasoning: impact 3, because a session defect is an authentication bypass or an open redirect;
likelihood 3, because the rules span server, cookie, router and `sessionStorage`, and a stub that
already differs from the draft is in production code.

## Previous findings
None (round 1).

## Findings

### F1 [Major] [Consistency] AC11 vs AC2: what an expired session token returns after a sign-in
**Problem:** AC11: "A session token that a successful sign-in request carried and that matched no
live session … returns **401** `{ "error": "Not signed in" }`." An expired session is not live, so AC11
covers it. But AC2 says a request with an expired session returns "Session expired", and AC12 ends only
a *live* session, so nothing removes the expired one. Both ACs claim the same request.
**Failure mode:** the stub (`session.ts` `checkSession`) keeps expired rows and answers "Session
expired". A case built from AC11 with an expired token fails, and a case built from AC2 passes, for the
same request. The two engineers will disagree about which one is right.
**Fix:** widen AC12 and narrow AC11:
`- AC12 If a sign-in request carries the cookie of a session that was not ended (live or expired; the same or another user), a successful sign-in ends that session: a later request with the old token returns 401 { "error": "Not signed in" } (AC3).`
`- AC11 A session token that a successful sign-in request carried and that matched no session at all (unknown token, for example one planted by an attacker) is still not signed in afterwards: a later request with it returns 401 { "error": "Not signed in" }.`

### F2 [Major] [NFR] Return target: the validity rule can be bypassed with control characters, and the fragment is not specified
**Problem:** The return target is valid if it "does not start with `//` or `/\`". The string test is
not the same as what the browser does with the value. The WHATWG URL parser removes ASCII tab, LF and CR
anywhere in the input. So a decoded `/\t/evil.example` (`returnTo=%2F%09%2Fevil.example`) passes the
string test and then navigates to `//evil.example`. Other inputs are not classed at all: leading
whitespace, `%5C` and `%2F` decoded once or twice, and a `#fragment` (AC5 says "including its query
string" but says nothing about the hash).
**Failure mode:** open redirect, which Decision 2 forbids. A sign-in link with a valid-looking path
lands the user on an attacker's site.
**Fix:** state the rule by result, not by string prefix:
`Return target valid only if: it decodes once to a string with no ASCII control characters (U+0000–U+001F, U+007F) and no backslash; new URL(target, location.origin) has the app's origin; its pathname is not under /api/ and is not /signin; and its pathname matches a page route. After sign-in the UI navigates to the parsed pathname + search + hash (the hash is kept). The validator is a pure function in packages/core.`
Add `/%09/evil.example`, `/%5Cevil.example`, ` //evil.example` (leading space) and `%2F%2Fevil.example` to the AC6 examples.

### F3 [Major] [State] AC7: cookie lifetime and name are not stated, and that decides whether AC2 can be seen at all
**Problem:** AC7 lists `HttpOnly`, `SameSite=Lax`, `Path=/`, `Secure`. It says nothing about
`Expires`/`Max-Age` or the cookie name. If the cookie gets `Max-Age=28800`, the browser drops it at
8:00:00 and the next request carries no cookie. The server then answers "Not signed in" (AC3), and the
AC2 message "Your session has expired…" can never appear. If the cookie has no `Max-Age` (the stub's
choice), closing the browser may end the session before 8 hours. The text "lasts 8 hours" does not say
whether that counts as a defect.
**Failure mode:** two valid builds. One of them makes AC2's UI path unreachable.
**Fix:** `- AC7 The session cookie is named tcm_session, is HttpOnly, SameSite=Lax and Path=/, has no Expires or Max-Age attribute (a browser-session cookie; the server alone enforces the 8-hour lifetime, and a browser that drops the cookie on close ends the session early), and is Secure when the request reached the app over HTTPS (req.secure, with the proxy setting the app documents).`
**Human question:** may a session end when the browser closes? (recommended: yes, no `Max-Age`)

### F4 [Major] [Errors] The UI response to a 401 is specified only for a page load and for a "Session expired" save
**Problem:** AC2 covers "opening or reloading any page" and AC8 covers a save rejected with "Session
expired". Three cases are not covered:
- (a) In-app navigation (client-side, with no reload) whose data request gets 401 "Session expired".
- (b) A save rejected with 401 "Not signed in". The session can end that way by sign-out in another tab
  (REQ-006) or by a sign-in in a second tab (AC12, which names this exact case).
- (c) A data request rejected with "Not signed in".
**Failure mode:** in (b) the user's Case-editor work is lost, which Decision Q2 was meant to prevent. In
(a) and (c) the page shows an empty table or an error instead of Sign in.
**Fix:** `- AC15 When any session-authenticated request the UI sends (page data or save) returns 401, the UI redirects to Sign in with the current page as the return target; for "Session expired" it shows the AC2 message, for "Not signed in" no message. A save rejected with either 401 keeps the unsaved work as in AC8.`
**Human question:** is unsaved work kept for a save rejected with "Not signed in", not only "Session
expired"? (recommended: yes)

### F5 [Major] [State] AC12: when a sign-in in one tab switches the user, the other tabs act as the new user
**Problem:** AC12 allows signing in as "another user, for example from a second tab". All tabs share one
cookie jar. After user B signs in in tab 2, tab 1 still shows user A (name, role-based controls, and a
form that may be open). Its next request is authenticated as B.
**Failure mode:** a save in tab 1 succeeds and is stored under B (a wrong author or result recorder). Tab
1 also renders controls for A's role while B's role decides the request. Nothing in REQ-005 or REQ-002
says what tab 1 must do.
**Fix (choose one):** (A) `- AC16 When the signed-in user changes in another tab of the same browser (sign-in or sign-out), every other open tab of the app reloads its user from GET /api/auth/me before it sends its next request, and a tab whose user changed navigates to /projects (or to Sign in when signed out); unsaved work in it is kept under the old user's key.` Or (B) every state-changing request carries the user id the tab believes it has, and the server answers 409 on a mismatch.
**Human question:** what should a tab do when another tab signs in as someone else? (options: A, cross-tab
broadcast and reload / B, server-side user-id check per write / C, accept the risk and document it;
recommended: A)

### F6 [Major] [TP] AC8–AC10 cannot be tested in this REQ: the forms they name do not exist
**Problem:** The intro names the Case editor (REQ-012), the Test execution panel (REQ-022) and Add run
(REQ-021). None of them is built. The app's routes today are `/signin`, `/projects` and `/admin/users`
(`apps/web/src/routes.tsx`), and Add user (REQ-007) is not built. The ticket now lists 14 ACs, far above
the ~8 guideline. AC9 "returns to the page" does not say whether a sign-in that lands elsewhere and
later navigates to the page restores the work.
**Failure mode:** AC8–AC10 get signed off with no case that can run (TP §7.1, "expected results come
from requirements"). Each later form then has to remember to opt in, with no AC that says so.
**Fix:** (A) REQ-005 ships a reusable form-recovery mechanism, proven at L1 on a test-only form, and each
form REQ (REQ-007, REQ-012, REQ-021, REQ-022) gains one AC: "uses REQ-005 unsaved-work recovery". Or (B)
move AC8–AC10 to REQ-008 and build it after REQ-012. In either case, AC9 should say "when that user next
opens the page in that tab, by return target or by navigation".
**Human question:** this is the ticket's open AC-count question. (recommended: B. The ticket's argument
for A, "small and client-side", does not hold while there is no form to test it on.)

### F7 [Major] [NFR] A refused request reads its whole body, with no size limit
**Problem:** The stub's `refuse()` calls `req.resume()` and waits for `end` before it answers 401 or
403, with no cap (ticket, "Carried in from REQ-002 dev"). REQ-005 owns the 401 for every
session-authenticated endpoint, so a signed-out caller can stream any number of bytes, and the server
reads all of them. REQ-002's 1 MB limit applies only after the guard.
**Failure mode:** an unauthenticated resource-exhaustion vector, on every `/api/` path.
**Fix:** `- AC17 A session-authenticated request refused with 401 is answered after at most 1 MB (1,048,576 bytes) of its body has been read; if more is still arriving, the server sends the 401 with Connection: close and then closes the connection.` (The same rule could apply to REQ-002's 403.)
**Human question:** is a cap needed, and is closing the connection after the 401 acceptable, given that
a client streaming a huge body may then see a reset instead of the 401? (recommended: yes, 1 MB, the same
as the REQ-002 limit)

### F8 [Major] [Errors] The UI behaviour when `GET /api/auth/me` fails with something other than 401 is not stated
**Problem:** The UI decides signed-in or signed-out from `GET /api/auth/me` (REQ-002 intro). REQ-005
defines only 200 and 401. The stub's `fetchMe` treats every non-200 (500, a network error, a hung
request) as signed out.
**Failure mode:** a transient 500 sends a signed-in user to Sign in. If they sign in again, AC12 ends
their session in every other tab. And a hung request leaves the app showing no content and no redirect.
**Fix:** `- AC18 When GET /api/auth/me returns any status other than 200 or 401, or no response within 15 seconds, the page shows "Something went wrong. Reload the page." as an alert (role="alert", data-testid="app-load-error"), renders no protected content and does not redirect.`

### F9 [Minor] [Clarity] AC1: the boundary is stated in whole seconds, but the server compares milliseconds
"A request made at sign-in + 7:59:59 is authenticated". The time 7:59:59.500 is not classed, and "made
at" could mean when the client sent the request or when the server checked it. **Fix:** `- AC1 A request whose session check runs before sign-in + 8 h (28,800,000 ms, both read from the injected clock; sign-in time is when the session was created) is authenticated; at or after it, it is not.`

### F10 [Minor] [Clarity] AC2 and AC4: the redirect URL, and how the "expired" message reaches Sign in, are not stated
A case cannot assert the URL, and the requirement does not say how the Sign in page knows to show the
message. Is it a query parameter, router state, or a fresh call to `/api/auth/me`? Does the message
survive a reload of Sign in? **Fix:** give the exact URL, for example
`/signin?returnTo=%2Fprojects%3Fx%3D1&reason=expired`, and state that `reason=expired` shows the
message (`data-testid="signin-expired"`, `role="status"`) and any other value is ignored.

### F11 [Minor] [Consistency] AC4 and AC6: "matches a route of the app" does not say which route list, and the app has no not-found page
What happens when a signed-out visitor opens `/` or `/nope`? Is the visitor redirected (AC4 says "any
page"), with `/nope` then dropped by AC6? Does `/projects/abc` "match" `/projects/:id`? **Fix:** "a
route" means a path the client router renders as a page other than the not-found page; `/` redirects to
`/projects`. Name the not-found page's text and its `data-testid`, or say that unknown paths redirect to
`/projects`.

### F12 [Minor] [Data] AC12 and AC13: ending the old session and creating the new one are not atomic
AC13 says "any response other than 200 … that session is unchanged". A 5xx raised after the old session
was ended but before the response was sent breaks it. **Fix:** add "Ending the carried session and
creating the new one run in one database transaction."

### F13 [Minor] [Data] For how long is "Session expired" answered?
AC2 versus AC3 depends on keeping the rows of expired sessions. The stub never deletes them, so a token
from last year still says "Session expired", and the table grows without bound. **Fix:** "An expired
session is answered 'Session expired' until it is ended (sign-out, AC12) or purged; purging expired
sessions older than 30 days is allowed, after which the token gets 'Not signed in'."

## Where the stub (test-case-repo, shipped with REQ-002) disagrees with this draft
- `apps/web/src/auth.tsx`: `GET /api/auth/me` is disabled on `/signin`
  (`enabled: … pathname !== '/signin'`). That makes AC14 impossible: Sign in never learns that the user
  is signed in.
- `auth.tsx` `fetchMe` discards the 401 body, so the UI cannot tell "Session expired" (AC2) from "Not
  signed in". It treats every non-200 as signed out (F8).
- `apps/api/src/auth/login.ts`: a successful sign-in does not end the carried session (AC12 and F1). The
  cookie has no `Secure` attribute (AC7). It also has no `Max-Age`, which agrees with the F3
  recommendation.
- `apps/api/src/auth/session.ts` `refuse()`: the body is drained with no cap (F7). Expired rows are kept
  forever (F13). If the request has two `tcm_session` cookies, the first one wins: there is no rule for
  this, so it is noted only.
- A signed-out visitor on `/admin/users` sees the forbidden page instead of being redirected (AC4; ticket
  carry-over). The two L3 tests in `apps/api/src/auth/session.int.test.ts` tagged "REQ-005 stub" must
  be retired by REQ-005's cases (bindings §7: retiring needs a human).
- The stub's agreements: 401 "Not signed in" for no cookie or an unknown cookie; the expiry check
  `now >= created + 8 h` on an injected clock; `/api/auth/me` 200 shape; `GET /api/health` public;
  `/api/auth/*` mounted before the session check, so `GET /api/auth/login` and `/api/auth/<unknown>`
  still get 401 when signed out.

## Missing acceptance criteria (proposed)
- AC15 (F4), AC16 (F5), AC17 (F7), AC18 (F8), as written above.
- From the ticket's open question: `- AC19 After a failed sign-in, a validation error or a locked response, the Sign in URL keeps its returnTo, and the next successful sign-in follows AC5/AC6.`

## Test-design notes
| Parameter | Classes | Boundaries |
|---|---|---|
| session state | none · live · expired · unknown token · ended by sign-out · ended by AC12 | +8 h − 1 ms (live), +8 h exactly (expired) |
| endpoint class | `/api/auth/me` · guarded session-only (`/api/users`) · `/api/v2` (when it exists) · unknown `/api/` path · `POST /api/auth/logout` · public (`/api/health`, `POST /api/auth/login`) | — |
| Authorization header | absent · Basic valid key · Basic invalid · other scheme | — |
| carried cookie at sign-in (AC11–AC13) | none · live same user · live other user · expired · unknown | — |
| sign-in outcome | 200 · 400 · 401 · 413 · 429 · 5xx | — |
| return target | missing · empty · valid path · valid + query · valid + hash · absolute URL · `//host` · `/\host` · `/%09/host` · `javascript:` · `/api/…` · `/signin` · unknown route | — |
| page opened | `/signin` · `/projects` · `/admin/users` · `/` · unknown | — |

- **Personas:** PER-005 (AC3, AC4, AC6, AC11); PER-001 to PER-004 (AC1, AC2, AC5, AC7–AC10,
  AC12–AC14; role is irrelevant to the 401s, so it is a constraint, not a parameter); PER-006 (an
  `Authorization` header ignored on session-only endpoints).
- **Layers:**
  - L1: the expiry function on an injected clock (AC1); the return-target validator in `packages/core`
    (AC5, AC6); the router and AuthProvider components with mocked fetch (AC2 UI, AC4, AC8–AC10, AC14,
    F4, F8).
  - L3 Supertest with an injected clock: AC1 boundary, AC2 API, AC3, AC7 `Set-Cookie`, AC11–AC13, F7.
  - L4: none new. J1 already signs in; a deep-link return is not a listed journey (bindings §2).
- **States:** live → expired (time); live → ended (sign-out, AC12); expired → ended (AC12 per F1).
  There is no transition back to live.
- **Pairwise:**
  - AC1–AC3: session state × endpoint class × Authorization header, 3-way (High). Constraints:
    `/api/v2` rows are pending until REQ-030 exists; on public endpoints the session state does not
    matter.
  - AC11–AC13: carried cookie × outcome, 30 combinations. This is the exhaustive tier if the 5xx row
    is forced through a test seam; otherwise 3-way.
  - Return target: a single parameter, so equivalence classes at L1 only, no pairwise.

## Out-of-scope suggestions
- An expiry warning before 8:00:00 (the ticket's Minor assumption already excludes it).
- A scheduled purge of expired sessions (only if F13 says purging is allowed).

## What is solid
- Absolute lifetime on an injectable clock, with an exact boundary.
- The session-authenticated endpoint set agrees with REQ-002 and REQ-003.AC5 (an `Authorization`
  header is ignored outside `/api/v2`).
- Session-fixation (AC11) and sign-in-replaces-session (AC12, AC13) rules are explicit and testable at
  L3.
