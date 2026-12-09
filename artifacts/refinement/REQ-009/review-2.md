# Adversarial review: REQ-009 Protected pages and return target, round 2
Verdict: **NOT READY**: 0 Blocker · 2 Major · 3 Minor · risk 3×3 = 9 (tier Standard, 2-way, Decision 2026-12-08)

## Previous findings
- F1 resolved. The intro *Auth notice* names `BroadcastChannel('tcm-auth')`, both messages, both senders, and says the sender ignores its own message. REQ-006-TC-009/TC-010 can now name the channel, which changes REQ-006's cases file, so REQ-006 needs a new sign-off (bindings §7), as its 2026-12-09 sign-off Decision already foresaw.
- F2 resolved by Decision B (AC8 "shown user", AC11). Two new problems: F11 (a contradiction with REQ-006.AC8) and F13 (a Sign in tab that is still loading).
- F3 resolved in text. Strictness is still an unconfirmed Major assumption; my view and a question are under *Ticket open questions*, and there is a small gap in F15.
- F4 resolved (AC10, Decision A).
- F5 resolved (AC7). A new race with AC8 is F14.
- F6 resolved (AC9).
- F7 partly resolved. "Until `GET /api/auth/me` returns 200" leaves out a sign-in made in this tab; see F12.
- F8, F9, F10 resolved.

## Findings

### F11 [Major] [Consistency] AC11 contradicts signed-off REQ-006.AC8
**Quote:** REQ-006.AC8 "the tab notifies the user's other open tabs ... and each of them goes to
`/signin` with no return target"; REQ-009.AC11 "a `signout` message is ignored and the URL stays as it
is (its `returnTo` and `reason` included)".
**Problem:** for a tab already on `/signin?returnTo=...&reason=expired`, REQ-006.AC8 says to strip the
URL and REQ-009.AC11 says to keep it. The ticket's option A ("read REQ-006.AC8 as covering tabs that
show a page") leaves two contradicting sentences in force. REQ-006's cases do not catch it:
TC-009/TC-010 only assert that the message is sent, and TC-023, the receiver case, was retired. So the
conflict appears only when someone builds or tests from REQ-006's text.
**Failure mode:** the REQ-006 developer, or a later regression test written from REQ-006.AC8, makes
Sign in tabs drop `returnTo`. That loses the Decision B landing and REQ-008's restore path. Both texts
are "signed off", so neither side is a defect on paper.
**Fix:** REQ-006 must be re-signed anyway to fill in the channel in TC-009/TC-010 (its own 2026-12-09
Decision). In that same re-sign, make a reference-only edit to REQ-006.AC8: "... notifies the
user's other open tabs ... as REQ-009 intro *Auth notice* defines; each other tab then follows
REQ-009.AC8 (a tab that shows a page goes to `/signin` with no return target) or REQ-009.AC11 (a tab on
Sign in keeps its URL)."
**Human question:** see Q1 below.

### F12 [Major] [State] AC1 and AC8: the tab's user after a sign-in in that same tab
**Quote:** AC1 "Until `GET /api/auth/me` returns 200, no page route renders its content or sends its
own data requests"; AC8 "the *shown user* is the user of the tab's last successful `GET /api/auth/me`".
**Problem:** after a sign-in in this tab, the app takes the user from the `POST /api/auth/login`
response and sends no `/me` (`auth.tsx`, `setUser`; REQ-001.AC3 returns the user). Read literally,
AC1 then blocks every page after a sign-in until a `/me` that never comes. AC8 has no shown user for
that tab, so a later `signin` notice compares against nothing.
**Failure mode:** either the developer adds a redundant `/me` after login, which the text does not
ask for and which a REQ-001 L1 case counting requests could flag, or the tab that signed in has an
undefined shown user. In that case a `signin` notice from another tab where the same user signs in
again is treated as "a different `id`", and the tab is moved to `/projects`.
**Fix:** define it once in the intro: "*Known user* of a tab: the user from its last 200 of
`GET /api/auth/me` or of `POST /api/auth/login` in that tab." Then AC1: "Until the tab has a known
user ..."; AC8: "the *shown user* is the tab's known user".

### F13 [Minor] [State] AC11 last sentence vs AC10 and Decision B: a Sign in tab still loading
AC11 says "a tab that has not yet received its first `GET /api/auth/me` response ... treats any Auth
notice as Retry (AC9 for an alert raised at app load)". A Sign in tab whose AC10 request is pending
would therefore treat a `signout` as Retry, not ignore it. A `signin` would follow AC1 (200 shows Sign
in, so AC5 sends it to `/projects`), not its own return target as Decision B requires. Two `/me`
requests are also in flight with no rule for which one wins. Fix: "A tab on a page other than Sign in
that has not yet received ...; a Sign in tab whose AC10 request is pending handles a notice when that
request returns, by the rules above."

### F14 [Minor] [Errors] AC7 × AC8: two navigations from one sign-out
With a page tab mid-save when a `signout` notice arrives, the save's 401 (AC7: `returnTo`, work kept)
and the re-check's 401 (AC8: plain `/signin`) race. "Only the first 401 navigates" covers AC7 only, so
the final URL depends on timing, and so does an L1 case. Fix: add to *History* or AC7: "Once a tab has
navigated to Sign in by AC7 or AC8, any later AC7 or AC8 outcome is ignored; the tab then follows
AC11."

### F15 [Minor] [Inputs] Intro "Page routes": the matcher's input and parameter segments
"Matches by its pattern" does not say whether the matcher reads the percent-encoded pathname (as
`new URL().pathname` gives it) or a decoded one, nor what a parameter segment accepts. Can it be empty
(`/projects//`)? Can it be an encoded slash (`/projects/a%2Fb`)? React Router decodes before matching,
so the two can still differ. It also has no setting that rejects `/projects/` when the route is
`/projects`, so the "router calls the core function" sentence means a guard in the layout, not a
router option. Fix: "The matcher takes the pathname as `URL.pathname` gives it (still
percent-encoded); a `:param` segment matches one or more characters other than `/`; the app shell
applies the matcher before rendering any route."

## Ticket open questions (my view)
- **REQ-006.AC8 vs AC11:** option A alone is not enough, because it leaves a contradiction in force
  (F11). Choose a third option: keep AC11 and make the reference-only REQ-006.AC8 edit in the REQ-006
  re-sign that is already due (see Q1).
- **Size (11 ACs):** agree with A, keep one REQ. AC8 to AC11 and the Auth notice share the
  re-check and shown-user state with AC1, AC7 and AC9. Splitting them would renumber ACs cited by
  signed-off REQ-006 and REQ-008 and add a fifth cross-REQ seam to the one that F11 shows is already
  fragile. Build it as two PRs (AC1–AC7 plus the validator, then the notice and AC8–AC11), each with its
  cases.
- **Strict matching (Major assumption):** I support strict matching. Every case is decided by one pure
  function in core, its result is testable at L1, and it fails closed: `/Projects` and `/projects/`
  bounce to `/projects`, and as return targets they are invalid and land on `/projects`. The cost is a
  guard in the app shell (F15), because React Router cannot reject a trailing slash. The owner has not
  confirmed it, and an unconfirmed Major assumption blocks sign-off, so it is Q2.

## Test-design notes (changes from round 1)
| AC | Parameters (classes) | Notes |
|---|---|---|
| AC8 | known user from: `/me` · login (F12); notice: signin · signout; re-check: 200 same · 200 other · 401 expired · 401 not signed in · 5xx · 15 s timeout | 2-way; constraint: AC9 for 5xx and timeout |
| AC10 | `/me` on Sign in: pending · 200 · 401 (with and without `reason=expired`) · 5xx · 14,999 ms / 15,000 ms | equivalence classes + boundary; no pairwise |
| AC11 | tab: Sign in loaded · Sign in pending (F13) · page loading · AC9 alert; notice: signin · signout; returnTo: valid · invalid · absent; re-check: 200 · 401 · fail | 2-way; constraints: signout on Sign in-loaded leaves the URL unchanged; returnTo only matters for signin + 200 |
| Matcher (core) | case (exact · different), trailing slash (as written · added), parameter segment (non-empty · empty · `%2F`), `/`, `/signin` | L1 table |
All cross-tab cases are L1 on `BroadcastChannel('tcm-auth')`, with no L4 case (Decision 2026-12-09).

## What is solid
The round-2 text answers every round-1 finding in observable terms. The Auth notice contract, the
exclusions and first-401 rule in AC7, the two Retry routes in AC9, and the *History* rule each give a
tester a single Then. Keep them.
