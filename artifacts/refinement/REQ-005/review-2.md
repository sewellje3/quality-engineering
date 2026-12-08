# Adversarial review — REQ-005 Sessions — round 2
Verdict: **NOT READY** — 0 Blocker · 2 Major · 5 Minor · risk 3×2 = 6 (High tier: permissions and security, bindings §4 → 3-way)

Risk reasoning: impact 3, because a session defect is an authentication bypass or a fixation hole;
likelihood 2 (was 3), because the split leaves REQ-005 server-only, provable at L1/L3, and the stub
already agrees with AC1–AC3 and AC9.

## Previous findings
Kept in REQ-005:
- F1 resolved (AC5 narrowed to "matched no session at all", AC6 widened to "live or expired", intro defines live/expired/ended).
- F3 resolved (AC4 name, no `Expires`/`Max-Age`, Decision "cookie lifetime"); the `trust proxy` value is still open, see F19.
- F7 resolved in principle (NFR-6, AC8, Decisions "body read before refusal" and "403 half"); the new text has an oracle problem (F14) and an ownerless 403 proof (F15).
- F9 resolved (AC1 in ms with both sides of the boundary).
- F12 resolved (intro "Session at sign-in" one transaction; AC7 names the failed transaction).
- F13 resolved (Decision "purge expired sessions", option A; intro and Out of scope).

Moved out (not re-reviewed here; checked only for seams):
- F6 → REQ-008 (resolved for REQ-005).
- F2, F4, F5, F8, F10, F11 → REQ-009 (its own round 1). Seams with REQ-005 checked: REQ-009.AC2 and AC9 read
  `GET /api/auth/me` exactly as REQ-005.AC9 defines it (200, AC2 401, AC3 401); no disagreement found.

No author `rejected` entries to rule on.

## Findings

### F14 [Major] [TP] AC8 — "when its body is over 1 MB … after the server has read at most 1 MB"
**Problem:** "Body is over 1 MB" is not defined: the declared `Content-Length`, or the bytes actually
sent, or a chunked body's running count? A request that declares 5 MB and sends 10 bytes is in
neither class. "Read at most 1 MB" is internal state, not an observable outcome (TP §2.3), and the
only stated observation for the over-1-MB class is NFR-6's "a client still sending may see a
connection reset instead of the response", which is an oracle with two answers (TP §4.5).
**Failure mode:** two valid builds: one refuses on `Content-Length` before reading anything, the
other counts bytes and stops at 1,048,576. A Supertest case that streams 2 MB is flaky (401 or
`ECONNRESET` depending on socket timing), gets quarantined (TP §2.7), and the cap ships unproven.
**Fix:** `- AC8 A session-authenticated request answered with 401 (AC2, AC3) follows NFR-6. Its body size is its Content-Length, or, for a chunked body, the bytes received so far. (a) Content-Length at most 1,048,576: the server reads the body in full and answers 401 with the connection kept open (a second request on the same connection is answered). (b) Content-Length over 1,048,576: the server answers 401 with Connection: close without waiting for the body, then closes the connection. (c) Chunked: once more than 1,048,576 bytes have been received the server answers 401 with Connection: close and closes the connection; a chunked body that ends at or below 1,048,576 bytes is answered as in (a).`
This makes (b) deterministic at L3 with a raw socket: send the headers with `Content-Length: 1048577`
and no body, then read: 401, `Connection: close`, then EOF. Boundary pair: 1,048,576 (keep-alive)
and 1,048,577 (close).

### F15 [Major] [Consistency] NFR-6 seam — "The 401 half is proven by REQ-005.AC8. The 403 half … is proven by the cases of the REQ that next changes the guard or by an NFR-6 case of its own"
**Problem:** (1) NFR-6 also covers the API-key 401 (REQ-003.AC2), and the ticket assumption says so,
but REQ-005.AC8 cites only AC2 and AC3, so "the 401 half is proven by REQ-005.AC8" is false for API
keys. (2) The 403 half has no owner and no date: "the REQ that next changes the guard" is unknown,
and "an NFR-6 case of its own" belongs to no cases file, so `ready-check` never asks for it. In the
stub, 401 and 403 share one `refuse()` (`apps/api/src/auth/session.ts`), so REQ-005's build will
change the 403 path anyway, with no case for it.
**Failure mode:** the 403 cap is either changed by REQ-005's PR with no test, or left uncapped; a
signed-in Viewer can stream an unbounded body to any guarded route, and nobody's sign-off covers it.
**Fix (NFR-6, last bullet):** `The session 401 is proven by REQ-005.AC8; the API-key 401 by REQ-003's cases (AC2); the 403 by one L3 case in REQ-005's cases file (refs NFR-6): a Viewer's GET /api/users with Content-Length 1,048,577 gets the REQ-002.AC2 403 with Connection: close, because REQ-005's build changes the refusal that 401 and 403 share.`
**Human question:** see Q1 below.

### F16 [Minor] [Data] AC9 — "for that session's user, with the value types and values of REQ-001.AC3"
"Values of REQ-001.AC3" can be read as the values at sign-in, so a build that caches the user in the
session row passes AC9 while REQ-002.AC4 (role read on every request) and REQ-009.AC8 (tab re-reads
the user) break. **Fix:** append to AC9 `; name, email and role are read from the user's record when the request is checked (REQ-002.AC4), so after a role change the next GET /api/auth/me with the same cookie returns the new role.`

### F17 [Minor] [Outputs] AC2, AC3 — "returns **401** … and no data"
"No data" covers reads only. A refused `POST`/`PATCH` must also change nothing (the 403 in REQ-002.AC2
says "changes nothing"; the 401 does not). **Fix:** in AC2 and AC3, `… and no data, and changes nothing (the route's handler does not run).`

### F18 [Minor] [Consistency] Seam with REQ-006 — intro "ended (… or by sign-out, REQ-006)"
`POST /api/auth/logout` is session-authenticated by the REQ-005 intro, so with an expired session it
gets the AC2 401 "Session expired" before any handler runs, and the session is never ended by
sign-out. The REQ-006 ticket assumption says logout "without a valid session … follows REQ-005.AC3
(401 Not signed in)", which disagrees with AC2 for the expired case. **Fix (REQ-005 intro, after
"Session-authenticated endpoints"):** `POST /api/auth/logout with an expired session gets the AC2 401 and the session stays expired, not ended (it is ended by the next successful sign-in that carries it, AC6).` and align the REQ-006 assumption; or REQ-006 decides logout ends an expired session (204), and REQ-005 names it as an exception.

### F19 [Minor] [NFR] AC4 — "`Secure` when the request reached the app over HTTPS (Express `req.secure`)"
`req.secure` depends on `trust proxy`, whose value the ticket only says "the app documents". Without
it the HTTPS class has no L3 recipe: `trust proxy` off needs a real TLS server; on, it needs
`X-Forwarded-Proto: https`. **Fix:** state it, for example `` `trust proxy` is off in v1 (no proxy, bindings §9), so the cookie is Secure exactly when TLS terminates at the app; the L3 case runs the app on an HTTPS server with a test certificate. ``

### F20 [Minor] [Inputs] Two `tcm_session` cookies in one request
No rule says which cookie counts when the `Cookie` header has two (a cookie planted for a parent
domain or another path). The stub takes the first. AC5 and AC6 depend on "the cookie the request
carried". **Fix (intro):** `When the Cookie header has more than one tcm_session, only the first is read, for authentication and as the carried session (AC5–AC7).`

## Missing acceptance criteria (proposed)
None beyond the rewrites above.

## Test-design notes
| Parameter | Classes | Boundaries |
|---|---|---|
| session state | none · live · expired · unknown token · empty value (`tcm_session=`) · ended by sign-out · ended by AC6 | sign-in + 28,799,999 ms (live), + 28,800,000 ms (expired) |
| endpoint class | `GET /api/auth/me` · guarded (`GET /api/users`) · unknown `/api/` path · unregistered method on a known path · `POST /api/auth/logout` · `/api/v2` (pending REQ-003/REQ-012) · public (`GET /api/health`, `POST /api/auth/login`) | — |
| `Authorization` header | absent · Basic valid key (pending REQ-003) · Basic invalid · other scheme | — |
| refused body (AC8) | none · ≤ 1 MB · Content-Length > 1 MB · chunked > 1 MB | 1,048,576 · 1,048,577 |
| carried cookie at sign-in (AC5–AC7) | none · live same user · live other user · expired · ended · unknown | — |
| sign-in outcome (AC5–AC7) | 200 · 400 · 401 · 413 · 429 · 5xx (fault seam on the session insert) | — |
| transport (AC4) | HTTP · HTTPS | — |

- **Personas:** PER-005 (AC3, AC5, no cookie or unknown token); PER-001 to PER-004 (AC1, AC2, AC6, AC7,
  AC9; role is a constraint, except AC9's `role` value, one row per role); PER-006 (an `Authorization`
  header ignored off `/api/v2`).
- **Layers:** L1 the expiry predicate on an injected clock (AC1 boundary). L2 the sign-in transaction
  rollback on SQLite (AC7 5xx, intro "Session at sign-in"). L3 Supertest with an injected clock for
  AC1–AC7 and AC9; raw `net.Socket` for AC8 (Supertest cannot hold a body back). L4 none: J1 already signs
  in, and nothing here is UI.
- **States:** live → expired (time) → ended (AC6); live → ended (sign-out, AC6). No transition back to
  live; an ended token always gets "Not signed in", an expired one always "Session expired".
- **Pairwise:** AC1–AC3/AC9: session state × endpoint class × `Authorization`, 3-way (High). Constraints:
  `/api/v2` and valid-key rows pending until REQ-003/REQ-012; on public endpoints session state does not
  change the answer; a valid key off `/api/v2` behaves as absent. AC5–AC7: carried cookie × outcome is
  two parameters, so the full 36-row set (constraint: `none` and `unknown` carried cookies have no
  session to keep or end, so their non-200 rows assert only "still not signed in"). AC8: single
  parameter per endpoint, boundary classes, no pairwise; run (b) on `GET /api/auth/me` too, because the
  stub's `/me` answers 401 without `refuse()`.

## Where the stub still differs from this text (dev work, not findings)
- `login.ts`: does not end the carried session (AC6) and is not one transaction (intro); cookie has no
  `Secure` (AC4).
- `session.ts` `refuse()`: no cap (AC8); `/me` in `login.ts` answers 401 without draining or capping.
- Agrees: AC1 boundary (`now >= created + 8 h`, injected clock), AC2/AC3 bodies, AC9 shape (reads the
  user on every call, as F16 asks), `GET /api/health` public, expired rows kept.
- Two L3 tests tagged "REQ-005 stub" (`session.int.test.ts`) are to be replaced by AC9 cases; retiring
  them needs a human (bindings §7), see Q2.

## Out-of-scope suggestions
- Session token entropy and storage (stub: 32 random bytes, only the SHA-256 stored) are not stated in
  REQ-005 or NFR-5; worth a line in NFR-5 next time it is opened.

## What is solid
- Live / expired / ended are defined once and used consistently by AC2, AC3, AC5–AC7 and AC9.
- AC1 gives both sides of the ms boundary on an injected clock; AC5–AC7 make fixation and replacement
  testable at L3.
- The split left REQ-005 with server rules only, each provable below L4.
