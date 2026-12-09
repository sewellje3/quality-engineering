# Adversarial review: REQ-009 Protected pages and return target, round 3
Verdict: **NOT READY**: 0 Blocker · 2 Major · 3 Minor · risk 3×3 = 9 (tier Standard, 2-way, Decision 2026-12-08).
Also still open: two Major assumptions that the owner has not confirmed (see *Unticked Major
assumptions*).

## Previous findings
- F11 resolved. REQ-006.AC8 now routes page tabs to REQ-009.AC8 and Sign in tabs to AC11, and REQ-009
  supplies the channel. No circularity: REQ-006 says *when* the notice is sent, REQ-009 says *how*.
  REQ-006 re-sign is pending, as expected.
- F12 resolved (intro *Known user*). One gap remains: nothing ever clears the known user (F19).
- F13 resolved for tabs on other pages. A narrow race remains on Sign in (F20).
- F14 resolved for the race itself, but the new sentence has no end point (F17).
- F15 partly resolved. The `:param` rule contradicts its own example (F16).

## Findings

### F16 [Major] [Clarity] Intro "Page routes": the `:param` rule contradicts its example
**Quote:** "The matcher takes the pathname as `URL.pathname` gives it (still percent-encoded) ... a
`:param` segment matches one or more characters other than `/`, so ... `/projects/a%2Fb` do[es] not
[match]".
**Problem:** on the encoded pathname, `a%2Fb` is five characters (`a`, `%`, `2`, `F`, `b`), none of
them `/`. By the stated rule it matches `/projects/:id`, but the example says it does not.
**Failure mode:** the L1 matcher case is written from the example and the code from the rule, or the
other way round. One of them fails, and neither text says which is right (TP §4.5: the oracle must come
from the rule).
**Fix:** pick one. Either drop `/projects/a%2Fb` from the "do not" list and add it to "match", or say "a
`:param` segment matches one or more characters other than `/` and contains no `%2F` or `%2f`".
**Recommended:** drop it from the list. The page's own rule handles an unknown ID, and the shorter
rule needs no special case.

### F17 [Major] [State] AC7: "any later AC7 or AC8 outcome in that tab is ignored" never ends
**Quote:** AC7 "Once a tab has navigated to Sign in by AC7 or AC8, any later AC7 or AC8 outcome in
that tab is ignored and the tab follows AC11".
**Problem:** read literally, the rule lasts for the tab's lifetime. After the user signs in again in
that tab (AC3) and the second session later expires, the 401 is "a later AC7 outcome in that tab", so
it is ignored. That page then shows errors or stale data with no redirect. A one-way flag that is never
reset is exactly what this sentence invites.
**Failure mode:** a tab used for 8+ hours across two sessions never redirects on the second expiry,
and REQ-008.AC1's keep-and-redirect fails on the second save.
**Fix:** "Once a tab has navigated to Sign in by AC7 or AC8, a response to a request sent before that
navigation, and an AC8 re-check begun before it, is ignored; the tab then follows AC10 and AC11.
Requests sent after a later sign-in in that tab follow AC7 again."

### F18 [Minor] [Consistency] Ticket: the strict-matching assumption is ticked but still reads as open
Its text still says "The owner has not said how strict matching is; the alternative is the router's
defaults ...". It also says the matcher is "used by the router and the validator", while the REQ now says
"the validator and the app shell". Replace both phrases with the 2026-12-09 "strict matching" Decision
wording, so the confirmed text matches the REQ.

### F19 [Minor] [State] Intro "Known user": what clears it
The intro says how a tab gets a known user, but not how it loses one. After AC7 or AC8 sends a tab to
Sign in, or after an AC10 `/me` returns 401, the tab still holds user X. AC1's "until the tab has a
known user" gate is then already open if the user moves forward in history to a page. Add: "A 401 from
any request, a navigation to Sign in by AC7 or AC8, or a sign-out (REQ-006.AC3) clears the known user."

### F20 [Minor] [State] AC11 × AC10 × AC5: a pending Sign in tab whose `/me` returns 200
Suppose a Sign in tab with `returnTo=%2Fadmin%2Fusers` is still waiting on its AC10 `/me` when another
tab signs in. The request then returns 200. "Handles a notice when that request returns, by AC10 and
this AC" means AC10 (200 → AC5 → `/projects`) runs first, so the tab is no longer on Sign in, and the
notice then goes through AC8 (same `id`, so it stays). The return target is lost, unlike Decision B.
Fix: add to AC11: "if a `signin` notice arrived while the AC10 request was pending and that request
returns 200, the tab goes to its own return target (AC3/AC4), not AC5." Alternatively, the author can
state that `/projects` is accepted in this window.

## Unticked Major assumptions (my view)
- **Every UI 401 after a page is shown → Sign in with the return target (AC7).** The owner decided
  this only for saves; the author extended it to data requests. I support confirming it as written.
  It gives the same result the user would get by reloading (AC1), so the outcome is the same however
  expiry is noticed. It keeps the 2026-12-07 "return to the requested page" decision. The only
  alternative, an in-page error for a data 401, leaves a dead page that needs a manual reload and adds
  a message and test IDs that no REQ defines. The rest of AC7 (first-401, the exclusions,
  non-"Session expired" bodies treated as "Not signed in", and F17's end point) makes it testable at L1.
- **Expired-notice wording "Your session has expired. Please sign in again." (`signin-expired`,
  `role="status"`), shown only for "Session expired".** I support confirming it. It follows the
  style of the existing "Sign in failed. Please try again.". `role="status"` (not `alert`) is right
  because it is information, not an error, and it can sit beside a REQ-001 alert without two alerts.
  Showing no notice for "Not signed in" is correct, because that 401 also follows a deliberate sign-out.
  Only the exact text is the owner's to choose.

## Test-design notes (changes from round 2)
- Matcher L1 table: add `/projects/a%2Fb`, whose class follows F16.
- AC7: add a row "second session in the same tab expires → AC7 redirects again" (F17, two sign-ins in
  one tab, fake clock).
- AC11: add a row "Sign in tab pending + `signin` notice + `/me` 200 → its return target" (F20).
- Build plan: PR 1 holds AC7, but F17's reset and F19's clearing touch the PR 2 state (AC8, AC11).
  Put the known-user store and its clear rules in PR 1, so PR 2 only adds the listener.

## What is solid
The REQ-006.AC8 edit is a clean reference-only split of *when* from *how*. *Known user* closes the
login-response gap. The build plan puts the `no-store` middleware and the REQ-006-TC-020 automation
in a named PR. Keep them.
