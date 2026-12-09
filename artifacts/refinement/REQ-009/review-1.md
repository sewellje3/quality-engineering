# Adversarial review: REQ-009 Protected pages and return target, round 1
Verdict: **NOT READY**: 0 Blocker · 6 Major · 4 Minor · risk 3×3 = 9 (tier Standard, 2-way, by Decision 2026-12-08; not reopened)

Risk: impact 3 (AC1 keeps protected content from signed-out visitors, AC4 is the open-redirect guard,
AC8 changes which user a tab shows); likelihood 3 (rules spread over the router, a pure validator, the API
client and a cross-tab channel; the current app has none of it: `auth.tsx` maps every non-200 from
`GET /api/auth/me` to "not signed in" and skips the check on `/signin`).

## Previous findings
None (round 1). The settled owner decisions in the REQ-005 and REQ-006 tickets are not reopened.

## Findings

### F1 [Major] [Consistency] AC8: the other-tab channel and the sign-in sender are not specified
**Quote:** AC8 "When a sign-in or a sign-out completes in one tab, every other open tab ... sends
`GET /api/auth/me` again"; ticket assumption "the mechanism (storage event or BroadcastChannel) is left
to the developer".
**Problem:** REQ-006.AC8 sends the sign-out notice "as REQ-009.AC8 defines", and REQ-006-TC-009 and TC-010
listen on "the REQ-009.AC8 channel as REQ-009's build defines it". REQ-009 defines no channel, no
message and no sender. AC8 also never says that the Sign in page sends a notice after a 200, or that the
sending tab does not react to its own notice. The 2026-12-08 decision gave storage event and
BroadcastChannel only as examples ("for example"), so naming one does not reopen it.
**Failure mode:** REQ-006 builds a sender against a name that REQ-009 picked during its own build, or
against a different mechanism. A storage-event sender and a BroadcastChannel listener never meet, and
the L1 cases on each side still pass against their own fakes. Nobody owns the sign-in notice, so a
sign-in in tab A leaves tab B showing user X while its requests run as user Y.
**Fix:** add an intro rule *Auth notice*: "Tabs share auth changes on `new BroadcastChannel('tcm-auth')`.
The message is `{ "type": "signin" }` (sent by the Sign in page when `POST /api/auth/login` returns 200,
REQ-001) or `{ "type": "signout" }` (sent by REQ-006.AC8). The tab that sends a message does not re-check
on it. Any other message on the channel is ignored." Then AC8 begins "When a tab receives an Auth notice ...".
This closes REQ-006's TC-009/TC-010 placeholder and lets REQ-009 test the listener at L1 by posting on the
named channel.

### F2 [Major] [State] AC8: "the user the tab shows" is undefined for a tab on Sign in, on the AC9 alert, or still loading
**Quote:** AC8 "if it returns a user whose `id` differs from the user the tab shows, the tab navigates
to `/projects`"; "if it returns 401, the tab navigates to `/signin` with no return target".
**Problem:** a tab on `/signin?returnTo=%2Fadmin%2Fusers&reason=expired` shows no user. Read literally,
any `id` "differs", so when the user signs in again in another tab this tab jumps to `/projects`. It
loses its return target, and with it the way back to the page whose unsaved work REQ-008.AC2 would
restore. On a sign-out notice, this tab is "navigated" to plain `/signin`, which strips its
`returnTo`/`reason` and contradicts AC6 ("keeps its `returnTo` and `reason` unchanged"). Today's
`auth.tsx` does not even call `/me` on `/signin`. Tabs showing the AC9 alert, or whose app-load `/me` is
still pending, are not covered either.
**Failure mode:** expired tabs that were waiting on Sign in all go to `/projects` when the user signs in
in one of them. A Sign in tab with an expired notice loses the notice on another tab's sign-out. Two
developers build two behaviours.
**Fix:** add to AC8: "A tab on Sign in ignores a sign-out notice and keeps its URL. On a sign-in
notice it sends `GET /api/auth/me`: 200 → it follows [human choice, below]; 401 → it stays. A tab
showing the AC9 alert, or whose app-load `GET /api/auth/me` has not returned, treats the notice as Retry
(AC9)."
**Human question:** where does a tab that was waiting on Sign in go when the user signs in in another
tab? Options: A, `/projects` (the current text read literally); B, its own return target, by AC3/AC4
(an invalid or missing target gives `/projects`); C, it stays on Sign in until reloaded, when AC5 sends it
to `/projects`. **Recommended: B.** It keeps the 2026-12-07 decision "return to the requested page" and
REQ-008's restore path, at no extra risk because AC4 still validates the target.

### F3 [Major] [Inputs] Intro "Page routes" / "Return target" (d): the route list and matching rules have two owners
**Quote:** "Page routes: a path the client router (`apps/web/src/routes.tsx`) renders as a page ...
each feature REQ adds its own"; "(d) ... matches a page route ... The validator is a pure function in
`packages/core`."
**Problem:** `packages/core` cannot import `apps/web/src/routes.tsx`, so the validator needs its own copy
of the patterns, and each later feature REQ must remember to update both. "Matches" is also undefined.
React Router matches case-insensitively and accepts a trailing slash by default (`/Admin/Users/` renders
Users), while a string or pattern check in core may not. The same question applies to (d) "is not
`/signin`" (`/SignIn/`) and to "a path that matches no page route" for signed-in users.
**Failure mode:** a feature REQ adds `/projects/:id/runs` to the router only. A valid return target then
lands on `/projects`, and the L1 validator cases still pass. Or the router and the validator disagree on
`/PROJECTS/`, so the signed-in "no page route → `/projects`" rule and AC4 give different answers for the
same path.
**Fix:** add "The page-route patterns are one list exported from `packages/core` (`PAGE_ROUTES`);
`routes.tsx` is built from it and the validator reads it. Matching is case-sensitive, and a trailing
slash matches only the route as written (`/projects/` does not match `/projects`). The router is
configured the same way (`caseSensitive: true` on every route)." Alternatively, state the router's
default semantics and require the validator to match them. Either way the text must say which.

### F4 [Major] [Errors] AC5 × AC9: what Sign in shows while `GET /api/auth/me` is pending or fails
**Quote:** AC5 "A signed-in user ... who opens the Sign in page by URL ... is redirected to the Projects
dashboard ... and no Sign in form is shown"; AC9 "When `GET /api/auth/me` (at app load ...) returns any
status other than 200 or 401 ... the page shows 'Something went wrong. Try again.'"
**Problem:** AC5 needs `/me` on `/signin` (today it is skipped), and "no Sign in form is shown" means the
form must wait for `/me`. AC9 at app load then applies on `/signin` too. With the API returning 500 for
`/me`, a signed-out visitor sees the alert and cannot reach the form. The AC9 decision ("no redirect to
Sign in and no protected content") was about protected pages, and the Sign in form is not protected
content.
**Failure mode:** a `/me` outage blocks every sign-in, including the sign-in that would prove the API
is back. Or the developer shows the form while `/me` is pending, and a signed-in user sees it flash
before AC5 redirects (is that a fail for AC5?).
**Fix:** add to AC5: "While that `GET /api/auth/me` is pending, Sign in shows neither the form nor the
alert. If it returns 200 → AC5; 401 → the form (with the AC2 notice if `reason=expired`); any other
status or no response in 15 s → [human choice]."
**Human question:** on `/signin`, does a failed `/me` show the AC9 alert or the Sign in form? Options:
A, the form, with no alert (a signed-in user who gets the form can still sign in, and REQ-005's carried
session rules apply); B, the AC9 alert and Retry, as on every page. **Recommended: A.** Sign in holds no
protected content, so failing open there leaks nothing, and B blocks all sign-ins during a `/me` fault.

### F5 [Major] [Errors] AC7: concurrent or late 401s, excluded requests, and unknown 401 bodies
**Quote:** AC7 "when a session-authenticated request the UI sends ... returns 401, the UI navigates to
the Sign in URL with the current page as the return target".
**Problem:** a page with several data requests gets several 401s. If one arrives after the UI is
already on `/signin?returnTo=...`, "the current page" is now Sign in. The second navigation then builds
`returnTo=%2Fsignin%3FreturnTo%3D...`, which AC4 rejects, and the user lands on `/projects` instead of
the page they were on. AC7 also does not say which requests are excluded. REQ-006.AC3 excludes
`POST /api/auth/logout`, but a 401 from `POST /api/auth/login` is a failed sign-in (REQ-001.AC4) and must
not redirect. AC2 keys on the exact body `"Session expired"`, but a 401 with any other or unreadable
body is not classified.
**Failure mode:** a lost return target on a common path (a dashboard with two queries); a redirect
loop or URL change on a failed sign-in, which breaks AC6; an undefined `reason` for a malformed 401.
**Fix:** add to AC7: "Only the first 401 navigates; 401s that arrive after it, or for a page the user
has left, are ignored. AC7 does not apply to `POST /api/auth/login` (REQ-001) or
`POST /api/auth/logout` (REQ-006.AC3). A 401 whose body is not exactly `{ "error": "Session expired" }`
is handled as 'Not signed in' (no `reason`)."

### F6 [Major] [Clarity] AC9 after AC8, and Retry versus AC8's outcomes
**Quote:** AC9 "When `GET /api/auth/me` (at app load, on Retry, or for AC8) returns any status other
than 200 or 401 ... the page ... renders no protected content"; "Retry ... its result is treated as at
app load: 200 shows the page, 401 follows AC1"; ticket "the same page is shown when the AC8 re-check
fails".
**Problem:** in the AC8 case the tab already shows protected content. Does a failed re-check hide that
content and replace it with the alert, or show the alert above the page? "The same page is shown" can
mean either. After an AC8 failure, Retry is "treated as at app load". At app load, 200 shows the
current page whatever the user `id`. AC8 says a different `id` goes to `/projects`, and AC8's 401 goes to
plain `/signin`, while AC1 (app load) adds a return target. One trigger, two outcomes.
**Failure mode:** after a sign-in by user Y in another tab and a transient 500, Retry shows Y the page
that X had open, with X's unsaved form still in memory. Or a tab keeps showing X's data next to an
alert. Testers cannot write a Then.
**Fix:** reword: "When the re-check for AC8 fails, the tab removes the page's content and shows the AC9
alert. Retry from that alert follows AC8 (200 with a different `id` → `/projects`; same `id` → the page
is shown again; 401 → `/signin` with no return target). Retry from an app-load alert follows AC1 and
shows the page on 200."

### F7 [Minor] [Clarity] AC1: what is rendered while the app-load `/me` is pending
"No protected content ... is rendered" is testable only after the redirect. While `/me` is pending, the
page component may already mount and start its data request (as `UsersPage` does today). Add: "Until
`GET /api/auth/me` returns 200, no page route renders its content or sends its data requests; the
header shows no user name and no role-based controls (as REQ-002-TC-007)."

### F8 [Minor] [Outputs] AC3/AC4/AC5: history entry of the post-sign-in navigation
Nothing says whether landing on the target replaces the Sign in entry. If it pushes, Back from the
target returns to `/signin?returnTo=...`, which AC5 then redirects to `/projects`, a confusing hop that
someone will report as a bug against AC5. Add: "These navigations replace the Sign in history entry
(`navigate(..., { replace: true })`); the same holds for the redirects in AC1, AC2, AC5 and AC7."

### F9 [Minor] [Data] Intro "`/` redirects to `/projects`": the existing HomePage and its tests
`apps/web/src/routes.tsx` maps `/` to `HomePage` (the "API status" check, `HomePage.test.tsx`). The new
rule removes that page, so its tests break or must be retired, and retiring a test needs a human
(bindings §7). Add to the ticket: "The REQ-009 build removes `HomePage` and retires `HomePage.test.tsx`
(owner approval at sign-off)", or keep the health check somewhere named.

### F10 [Minor] [TP] Layer plan: REQ-009 is in no journey
Bindings §2 lists J1 as REQ-001 and REQ-006, and REQ-009 is not named. The redirect-then-return round
trip (AC1 → sign in → AC3) is the one REQ-009 behaviour whose value appears only end to end (the browser
URL bar, a real reload). Say in the ticket whether J1 covers it, which needs human approval to add
REQ-009 to J1, or whether every REQ-009 case stays at L1–L3, with AC8 delivery proven at L1 by
posting on the F1 channel (Node and jsdom provide `BroadcastChannel`).

## Missing acceptance criteria (proposed)
- Intro *Auth notice* (F1): the channel name, the messages, the senders, and that the sender does not re-check.
- AC8 addition (F2): tabs on Sign in, on the AC9 alert, or still loading.
- AC7 addition (F5): first 401 only; login and logout excluded; unknown 401 body = "Not signed in".

## Test-design notes
| AC | Persona | Layer | Parameters (classes) | Pairwise |
|---|---|---|---|---|
| Validator (AC4, intro) | none (pure fn) | L1 table | returnTo: valid page · valid with search+hash · param route · absolute URL · protocol-relative (raw, encoded) · backslash (raw, `%5C` double-encoded) · control char (TAB, U+007F, U+0000) · leading space · `javascript:` · `/api`, `/api/`, `/api/x`, `/apix` (valid if a route matches, else invalid; boundary) · `/signin` (and case/trailing-slash variants, F3) · unknown path · empty · missing param | No (one parameter: equivalence classes + boundaries) |
| AC1, AC2 | PER-005; PER-001–004 expired/ended | L1 app shell (fetch stubbed) | session: none · expired (401 expired) · ended (401 not signed in); route: `/projects` · `/admin/users` · param route · unknown · `/`; URL extras: none · search · hash · both | Yes, 2-way (Standard); constraint: `/` → returnTo `/projects` |
| AC3, AC4, AC6 | PER-001–004 | L1 Sign in page | target class (valid/invalid) × outcome (200, AC4 401, AC8/9/18 400, AC4 locked 429, AC16 5xx) | Decision table; AC6 rows keep the URL unchanged |
| AC5 | PER-001–004 | L1 | `/me` on `/signin`: 200 · 401 · 5xx · timeout (F4); with/without returnTo | No |
| AC7 | PER-001–004 | L1 | request: page data · in-app navigation · save; 401 body: expired · not signed in · other (F5); count: one · two concurrent | 2-way; constraint: save → REQ-008 keeps work |
| AC8 | PER-001–004 | L1 (channel, F1) | notice: signin · signout; tab state: page same user · Sign in · AC9 alert · loading; `/me`: 200 same id · 200 other id · 401 · 5xx · timeout | 2-way; constraints from F2 (Sign in ignores signout) |
| AC9 | PER-001–004 | L1, fake timers | trigger: app load · Retry · AC8; result: 500 · 503 · 14,999 ms / 15,000 ms; Retry result: 200 · 401 | 2-way |

States per tab: loading → (page | Sign in | AC9 alert); page → Sign in (AC7, AC8 401); page → `/projects`
(AC8 other id); AC9 alert → (page | Sign in) by Retry.
Build obligations carried from REQ-006 (not REQ-009 text, Decision 2026-12-09 option A): the Vite
middleware for `Cache-Control: no-store` and automating REQ-006-TC-020 (L2, in-process Vite); filling
in the channel for REQ-006-TC-009/TC-010 in REQ-009's coverage file (moot if F1 names it in the REQ).

## Out-of-scope suggestions
- A not-found page instead of the silent redirect of unknown paths to `/projects`.
- Rate-limiting or backing off AC9 Retry clicks.

## What is solid
The return-target validity rule is stated by result (parsed origin and pathname), not by string prefix,
and AC4's example list covers the classic open-redirect bypasses (protocol-relative, backslash, tab,
double-encoding, `javascript:`). The exact Sign in URL format, notice text and test IDs give every UI AC
an oracle. Keep both.
