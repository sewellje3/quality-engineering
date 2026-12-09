# Adversarial review — REQ-006 Sign out — round 2
Verdict: **NOT READY** — 1 Blocker · 2 Major · 2 Minor · risk 3×2 = 6 (High tier, bindings §4)

## Previous findings
- F1 resolved (AC3, AC7; but see F11 for AC7's oracle)
- F2 resolved in the text (AC6). The author narrowed Decision Q2 B to 204 and 401 only. I agree with that, but the ticket only records it as an assumption, so F12 asks for a human to confirm it.
- F3 resolved (AC1 in-flight disable, AC2 carried session, second logout 401)
- F4 resolved (AC8; Depends on lists REQ-009 built first)
- F5 partly resolved: the oracle is fixed, but AC5 now contradicts REQ-009.AC1 (F10)
- F6, F7, F8 resolved
- F9 partly resolved, and I accept the author's response: this is case-file work and does not need a REQ change. It is still open in the cases file (F14).

## Findings

### F10 [Blocker] [Consistency] AC5 vs REQ-009.AC1: "leads to `/signin` with no return target"
**Problem:** AC5 requires `Cache-Control: no-store` on every page-route document. That makes a Back
to `/projects` a fresh page load rather than a bfcache restore, and AC6 has already cleared the
cookie. The app then loads, `GET /api/auth/me` returns 401 "Not signed in", and REQ-009.AC1 applies.
REQ-009.AC1 says: "redirected to the Sign in URL with that page as the return target", which here
means `/signin?returnTo=%2Fprojects`. AC5 requires no return target. Both cannot pass. A bfcache
restore, if Chrome or WebKit still makes one, goes down a different path that REQ-009 does not
define at all.
**Failure mode:** the developer either breaks REQ-009.AC1 to meet AC5 (for example with a "just
signed out" flag in sessionStorage) or ships the `returnTo`, and the AC5 L4 case fails on every run.
**Fix (option A):** `- AC5 After signing out, pressing Back in Google Chrome or WebKit (NFR-4) leads
to Sign in as REQ-009.AC1 defines (the page left becomes the return target; no reason=expired) ...`
and keep the rest of AC5 as written. The return target is only a path, and REQ-009.AC4 validates it.
The next user's own role rules still apply once they land on it (REQ-009 Return target), so this
exposes no data.
**Human question:** Q5.

### F11 [Major] [Errors] AC7: "the session is unchanged"
**Problem:** For a timeout ("no response within 15 seconds"), the server may still end the session
after the UI has given up, so the UI cannot promise "unchanged". AC7 also does not say whether
ending the session in AC2 is a single write with nothing after it that can fail, so a 5xx might
arrive after the session has already ended. Finally, the text does not say what the UI does when a
204 or 401 arrives after the 15-second timeout has already shown the alert.
**Failure mode:** an L3 test on a 5xx cannot tell whether the session should still be live. In the
browser, a late 204 either navigates away from the alert or is ignored, and the two developers
choose differently.
**Fix:** `- AC7 If POST /api/auth/logout returns any status other than 204 or 401, the session is not
ended (ending it is the request's only write; if it fails nothing changes) ... If no response
arrives within 15 seconds, the UI shows the same alert and ignores any later response to that
request; the session may have ended, and the next Sign out gets 204 or 401 and follows AC3.`

### F12 [Major] [State] AC6: Decision Q2 B narrowed to 204 and 401
**Problem:** Decision Q2 B says "every logout response clears the cookie". AC6 limits that to 204
and 401, and states "A response with any other status sets no cookie". The reasoning holds: with
Q1 A the user stays signed in, so clearing the cookie on a 5xx would leave the browser signed out
while the server session stays live. But a narrower decision is not a settled decision until the
human confirms it. The ticket has it only as a Major assumption.
**Failure mode:** someone later reads the decision text, "clears" the cookie on a 5xx, and breaks
AC7. Or a reviewer reopens AC6 on the strength of the decision text.
**Fix:** a human confirms the narrowing in Decisions, and AC6 cites that decision. The AC6 text is
already correct.
**Human question:** Q6.

### F13 [Minor] [Clarity] AC5: "every page route except `/signin`"
The server serves the same SPA document for `/` and for paths that match no page route (REQ-009
Page routes). State that the header applies to every document the server returns except `/signin`,
so that a Back to `/` or an unmatched path is covered. Also state who proves the header: an L3 test
that requests each page-route path and checks `Cache-Control: no-store`, and `/signin` without it.

### F14 [Minor] [TP] cases file is behind the renumbered REQ
REQ-006-TC-001 still refs `REQ-006.AC1`, which is now AC2. Its Given still asks for the REQ-002
dependency, which is now done. The ticket's three REQ-005 L3 rows are still missing. This is the
case author's work before sign-off, and it does not change the REQ.

## Test-design notes (changes from round 1)
| AC | Persona | Layer | Classes |
|---|---|---|---|
| AC1 | PER-004 | L1 component | click · Enter/Space · double click → one request |
| AC2 | PER-003 | L3 | cookie header: one live · two (first live, second live) → only the first ended; second logout → 401 Not signed in |
| AC3, AC7 | PER-004 | L1 component (stubbed fetch, fake timers) | response: 204 · 401 expired · 401 not signed in · 500 · 503 · none at 15,000 ms (boundary 14,999 / 15,000) · late 204 after timeout |
| AC5 | PER-001 | L4 J1 (chrome, webkit) + L3 header check | Back to `/projects`; `no-store` on page routes, not on `/signin` |
| AC6 | PER-003 | L3 | status: 204 · 401 expired · 401 not signed in · 500 (no Set-Cookie); transport: HTTP · HTTPS (Secure) |
| AC8 | PER-002, two tabs, one context | L4 J1 extension or L1 (notice emitted on 204/401, not on 5xx) | adding an L4 case needs human approval (bindings §7) |

Pairwise: still no. Each area has one parameter, so the cases use equivalence classes and
boundaries (TP §4.2). Note for the case author: Playwright's WebKit is not Safari, so a WebKit pass
on AC5 is evidence only for WebKit.

## What is solid
Round 1's fixes are exact and traceable to dated decisions. AC2's carried-session rule, AC3's
401-to-plain-Sign-in rule and AC6's cookie attributes are now unambiguous and testable. Keep them.

## Human questions
- **Q5 (F10, Blocker)** Back after sign-out loads a page with no session. Which rule applies?
  A) REQ-009.AC1: Sign in with the page as `returnTo`; AC5 drops "no return target".
  B) AC5 wins: the client records that the user signed out (for example in sessionStorage) and REQ-009.AC1 gets an exception.
  **Recommend A:** it needs no new state, and the return target exposes nothing.
- **Q6 (F12)** Confirm the narrowing of Q2 B.
  A) Only 204 and 401 clear the cookie; 5xx and timeouts set none.
  B) Every response clears it, including 5xx.
  **Recommend A:** B leaves a browser signed out while its server session is still live.
