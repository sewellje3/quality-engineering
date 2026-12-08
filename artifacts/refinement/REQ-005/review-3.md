# Adversarial review — REQ-005 Sessions (and NFR-6) — round 3
Verdict: **NOT READY** — 0 Blocker · 1 Major · 3 Minor · risk 3×2 = 6 (High tier: permissions and security, bindings §4 → 3-way)

Risk reasoning: impact 3 (an authentication bypass, fixation or lock-out); likelihood 2: the rules are
now precise and server-only, and the one open gap is who proves the logout clauses.

Also gating `ready-check`: three open **Major** assumptions in the ticket (cookie and `trust proxy`;
body size classes; NFR-6 scope). Each is safe to confirm as written (see the list at the end). This
round found no new business rule that needs a decision.

## Previous findings
- F14 resolved. NFR-6 now defines body size and classes (a)–(c), and the "connection reset" oracle is gone.
  AC8 has the boundary pair 1,048,576 / 1,048,577. One residual wording gap in (c) is in F22.
- F15 resolved by the Decision "who proves the 403 half of NFR-6" (option A) and the NFR-6 "Proof" bullet.
  The REQ-003 half is tracked by a Minor assumption.
- F16 resolved (AC9 reads `name`, `email`, `role` from the user's record; role-change example).
- F17 resolved. AC2 and AC3 now say "changes nothing". "The route's handler does not run" is internal
  (TP §2.3), but the ticket assumption names the observable check (stored data unchanged). Accepted.
- F18 resolved as a rule (Decision "logout with an expired session"; intro; REQ-006 assumption aligned).
  New proof-ownership gap in F21.
- F19 resolved (intro "HTTPS"; AC4 `X-Forwarded-Proto: https` class; L3 recipe in the assumption).
- F20 resolved as a rule (intro "Carried session"). Its consequence is under-stated, see F23.

No author `rejected` entries to rule on.

## Findings

### F21 [Major] [Consistency] Intro "`POST /api/auth/logout` … with an expired session it gets the AC2 **401** … stays expired" and AC8 "`POST /api/auth/logout` included"
**Problem:** These two clauses govern a route that REQ-006 ships, and REQ-006 is built after REQ-005.
Neither clause has a case owner:
- The expired-logout rule has no AC in either REQ. REQ-006.AC5 covers a valid session only, and the rule
  exists in REQ-006 only as an open ticket assumption.
- At REQ-005's build, `POST /api/auth/logout` is an unregistered path, so its 401 comes from the generic
  session check (REQ-002.AC6). A case written now passes without testing the real route.

The stub mounts `/api/auth` before `requireSession` (`apps/api/src/app.ts`). It also has `/me` do its own
check without `refuse()`. So the natural REQ-006 handler checks the session itself.
**Failure mode:** REQ-006 writes logout as "delete the session row for this token, then 204". An expired
session is then ended with 204, contrary to the owner decision. A large body on a refused logout is
read without limit, contrary to NFR-6. REQ-005's cases still pass, and REQ-006's AC5 cases (valid
session) never look.
**Fix (REQ-005 intro, end of the logout sentence):** `Proof: the logout clauses here and in AC8 are proven by REQ-006's cases (refs REQ-005.AC2, AC3, AC8), because REQ-006 ships the route (as REQ-002 owner decisions Q11 A, Q12 A: cases go in the REQ that ships the request).` Also add
one line to the REQ-006 ticket listing those rows: expired → AC2 401 and still expired; no, unknown or
ended cookie → AC3 401; `Content-Length: 1048577` → `Connection: close`. This follows existing decisions,
so it needs no new human decision.

### F22 [Minor] [Clarity] NFR-6 lead "reads at most 1 MB … before it answers" vs (c) "once more than 1,048,576 bytes have been received"
These contradict each other: (c) can only answer after reading more than 1 MB. "Bytes received" for a chunked
body could mean decoded body bytes or wire bytes (chunk-size lines and CRLFs included). A wire-byte build answers
early. The server then closes a socket that still holds unread client bytes, which can send an RST, so
the (c) case is flaky (TP §2.7).
**Fix:** lead: `… stops reading the request body once more than 1 MB (1,048,576 bytes) of it has arrived, and answers.`; (c): `… once more than 1,048,576 bytes of decoded body (chunk data only, not chunk-size lines or CRLFs) have been received …`.

### F23 [Minor] [NFR] Intro "Carried session" — "only the first is read"
The ticket assumption notes that a planted parent-domain `Path=/` cookie created earlier "is the one
read". It does not state what that does to the user:
- A planted cookie with a longer path (for example `Path=/api`) is sent first on every `/api/` request.
  After a successful sign-in the user still gets "Not signed in", so REQ-009 loops back to Sign in.
- If the planted token is the attacker's own live session, a signed-in victim acts as the attacker
  until they sign in again. AC6 then ends the attacker's session.
- On `localhost`, cookies do not isolate by port, so any other local web app can plant one.
**Fix:** append to the assumption: `Consequence accepted for v1: while a planted tcm_session is sent first, the user cannot stay signed in (sign-in succeeds, the next request is "Not signed in"), or acts as the planted live session until their next sign-in ends it (AC6).`
**Human question:** Q1 below.

### F24 [Minor] [Consistency] Ticket, NFR-6 assumption — `- [ ] **Major** … settled by Decision … (option A)`
The Findings log (round 2, F15) says "NFR-6 assumption ticked", but the box is still open. `ready-check`
counts it as an open Major (`/- \[ \] \*\*(Blocker|Major)\*\*/`). **Fix:** the owner confirms it and the
box is ticked. The text is already right.

## Missing acceptance criteria (proposed)
None. F21 is a proof line, not a new behaviour.

## Test-design notes
| Parameter | Classes | Boundaries |
|---|---|---|
| session state | none · live · expired · unknown token · empty value (`tcm_session=`) · ended by AC6 · ended by sign-out (pending REQ-006) | sign-in + 28,799,999 ms (live) / + 28,800,000 ms (expired) |
| endpoint class | `GET /api/auth/me` · guarded read (`GET /api/users`) · guarded write (`POST /api/users`, the "changes nothing" check) · unknown `/api/` path · unregistered method (`POST /api/health`) · public (`GET /api/health`) | — |
| `Authorization` header | absent · `Basic` (any value) · other scheme (`Bearer x`) | — |
| cookie multiplicity | one · two, first valid · two, first unknown (second live) | — |
| carried cookie at sign-in | none · live same user · live other user · expired · ended · unknown | — |
| sign-in outcome | 200 · 400 · 401 · 413 · 429 (REQ-004 lock) · 5xx (fault seam on the session insert) | — |
| transport (AC4) | HTTP · HTTP + `X-Forwarded-Proto: https` · HTTPS (self-signed, `https.createServer`) | — |
| refused body (AC8, NFR-6) | none · `Content-Length` 1,048,576 sent in full · `Content-Length` 1,048,577, headers only · chunked 1,048,576 decoded + terminator · chunked 1,048,577 decoded, no terminator | 1,048,576 / 1,048,577 |

- **Personas:**
  - PER-005: no cookie, unknown or empty token, AC5.
  - PER-001 to PER-004: live, expired and ended; AC6, AC7, AC9. Role is a constraint, except for AC9's
    `role` value, which gets one row per role. PER-004 also runs the NFR-6 403 case.
  - PER-006: an `Authorization` header that is ignored outside `/api/v2`.
- **Layers:**
  - L1: the expiry predicate on an injected clock (AC1 pair); the `Cookie` header parser's first-wins
    rule, if it is exported as a pure function. Otherwise that row moves to L3.
  - L2: the sign-in transaction rollback on SQLite (intro "Session at sign-in", AC7 5xx row).
  - L3 with Supertest and an injected clock: AC1 wiring, AC2, AC3, AC4, AC5–AC7, AC9.
  - L3 with a raw `net.Socket` (Supertest cannot hold a body back): AC8 on `GET /api/users`,
    `GET /api/auth/me` and an unknown path, plus the NFR-6 403 case (Viewer, `GET /api/users`,
    `Content-Length: 1048577`).
  - L4: none. J1 already signs in, and nothing in REQ-005 is UI.
  - The pyramid is L3-heavy by nature, because this is a server feature. That is acceptable.
- **Pairwise:**
  - AC1–AC3 and AC9: session state × endpoint class × `Authorization` at 3-way (High). With three
    parameters, 3-way is the full product: 6 × 6 × 3, minus constraints, at L3 speed. Generate it with
    `scripts/pairwise.mjs` anyway so the model is stored.
  - Constraints for AC1–AC3 and AC9: on `GET /api/health` session state does not change the answer
    (200). The live rows expect 200, 403 (role) or 404 (unknown or unregistered path). `ended by
    sign-out` stays pending until REQ-006. `/api/v2` and valid-key rows stay pending until REQ-003 and
    REQ-012.
  - Cookie multiplicity: test it as separate single-condition cases, not in the 3-way model.
  - AC5–AC7: carried cookie × outcome has two parameters, so run the full 36 rows. `none` and `unknown`
    rows assert only "still not signed in".
  - AC4: 3 rows, exhaustive.
  - AC8: endpoint × body class × refusal (expired / not signed in) is 3 × 5 × 2. Generate it at 3-way;
    the space is small.
  - Oracle and recipe for (b) and (c): send the stated bytes, then read. Expect 401,
    `Connection: close`, then EOF. Add a second request on the same socket for (a).
  - Logout rows belong to REQ-006 (F21).
- **Retire:** the two L3 tests tagged "REQ-005 stub" (`session.int.test.ts`) once the AC9 cases pass
  (Decision 2026-12-08). The REQ-002 cases and coverage references are already corrected (REQ-005.AC6,
  REQ-009.AC3).

## Where the stub still differs (dev work, not findings)
- `login.ts`:
  - does not end the carried session (AC6) and does not run as one transaction;
  - the cookie has no `Secure` (AC4).
- `session.ts` `refuse()` drains without a cap (NFR-6). `/me` in `login.ts` answers 401 without
  `refuse()`.

## Out-of-scope suggestions
- When v1 is first served over HTTPS on a real host, name the cookie `__Host-tcm_session`. This
  prevents cookie tossing (F23) and needs the owner to reopen the "cookie lifetime" name.
- REQ-002 "Order of checks" sends a body over 1 MB to an allowed role as a 413. That response has no
  connection rule like NFR-6's. Raise it with REQ-002 when it is next opened.

## What is solid
- Live, expired and ended are used consistently by AC2, AC3, AC5–AC7 and AC9, and the logout case now
  follows them.
- NFR-6 classes (a)–(c) give a deterministic raw-socket oracle with a 1-byte boundary.
- AC4 now has an L3 recipe for every transport class.
