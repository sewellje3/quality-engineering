# Adversarial case review — REQ-005 Sessions (and NFR-6) — round 1
Verdict: **NOT READY** — 0 Blocker · 2 Major · 5 Minor · risk 3×2 = 6 (High tier: permissions and security, bindings §4 → 3-way)

Reviewed: `artifacts/cases/REQ-005.cases.json` (17 cases), `artifacts/cases/REQ-005.coverage.md`,
`artifacts/pairwise/REQ-005-TC-{003,013,016}.{model,pairs}.json`, against the round-3 REQ-005 text,
NFR-6, the ticket Decisions and review-3's test-design notes.

`node scripts/pairwise.mjs <model> --check`: all three are up to date (exit 0). Rows: TC-003 108/108,
TC-013 30/30, TC-016 30/30. Every row has exactly one expected label. I re-derived each constraint
from the text and found no wrong oracle:
- TC-003: `POST /api/health` gives 401 to a signed-out caller and 404 to a signed-in one (REQ-002 intro, AC6).
- TC-013: expired × 200 gives "Not signed in" (AC6); expired × non-200 gives "Session expired" (AC7);
  locked_429 × live gives authenticated (REQ-004.AC6).
- TC-016: the three bodies at or under the cap are kept open; the two over the cap get `Connection: close`.

## Coverage map (intro rules and ACs)
| Rule | Case(s) | Verdict |
|---|---|---|
| Lifetime absolute, 28,800,000 ms | TC-001 (L1), TC-002, TC-003 | covered |
| No purge | TC-004 | covered |
| `/api/health` public | TC-003 public_health (18 rows) | covered |
| `Authorization` ignored outside `/api/v2` | TC-003 basic/bearer rows | covered; valid-key half is REQ-003.AC5 (see F6) |
| Refused request changes nothing | TC-003 guarded_write probe with a positive control | covered |
| Carried session, first wins (auth) | TC-007, TC-008 | covered |
| Carried session, first wins (sign-in) | TC-009 | **partly**: see F2 |
| One transaction | TC-014, TC-015 (L2, they catch both write orders between them), TC-013 fault_5xx | covered |
| HTTPS / trust proxy | TC-010, TC-011, TC-012 | covered |
| AC1–AC3, AC9 | TC-001–TC-008, TC-013 | covered; one input class missing, see F1 |
| AC4 | TC-010–TC-012 | covered |
| AC5–AC7 | TC-013, TC-009, TC-014, TC-015 | covered; see F4 |
| AC8 / NFR-6 401 | TC-016 | covered; see F5 |
| NFR-6 403 (by decision) | TC-017 | covered |
| Logout rows; ended by sign-out | REQ-006 (by decision) | correctly excluded |
| API-key 401 half of NFR-6 | REQ-003 (by decision) | correctly excluded |

No case belongs to REQ-006 or REQ-003 by decision.

On layers: the split is L3-heavy (14 of 17 cases), but it is not inverted in the TP §2.2 sense
("mostly E2E"). There is no L4. L1 holds the only pure rule, and atomicity sits at L2 on the real
engine. I accept the split.

## Findings
### F1 [Major] [Inputs] AC3 — "a cookie that matches no session"
**Problem:** The session classes are none, live, expired, a well-formed unknown 43-char token, an
empty value and ended. There is no **invalid-format** class (TP §4.4.2: valid, invalid, empty,
boundary). The stub's cookie parser is hand-rolled (`sessionToken()` splits on `;` and `=`).
REQ-005 replaces it, so the new parser is untested on bad input.
**Failure mode:**
- A value with bad percent-encoding (`%E0%A4%A`) makes `decodeURIComponent` throw, so the request
  gets a 500 instead of the AC3 401.
- A very long value is hashed or queried, and the response is not a 401.
- A look-alike name (`tcm_session2=<live A>`, or `xtcm_session=<live A>`, with no `tcm_session`
  cookie) matched by `startsWith` or `includes` authenticates as A.
**Fix:** Add one single-condition L3 case per class. Each sends `GET /api/auth/me` and expects
**401** `{ "error": "Not signed in" }`:
- (a) `Cookie: tcm_session=%E0%A4%A`;
- (b) `tcm_session=` followed by 4,096 `A` characters;
- (c) `Cookie: tcm_session2=<live A>; xtcm_session=<live A>`.

If the parser is exported as a pure function, put (a)–(c) at L1 and keep one L3 row, as review-3
suggested for first-wins. Keep these out of the TC-003 product, so its 108 rows do not grow.

### F2 [Major] [State] intro "Carried session" — "only the first is read … as the carried session at sign-in (AC5–AC7); the others are ignored, never ended"
**Problem:** For authentication, the cases tell "first wins" apart from "first valid wins" (TC-007
against TC-008). At sign-in, only TC-009 runs, and in it both carried cookies are live. A sign-in
that ends the **first carried cookie that matches a session** passes TC-009, yet it breaks the rule.
The login route is the likeliest place for a separate lookup, because it ends the session and does
not authenticate.
**Failure mode:** Take the planted-cookie scenario that the owner accepted as a v1 risk. An unknown
token is sent first and the user's live session second. The sign-in then ends the user's second
session, which the text says is "never ended". No case fails.
**Fix:** Add L3 case TC-018:
- **Given** PER-004 Viewer's live session B and a never-issued 43-char token U.
- **When** PER-003 Tester signs in successfully with `Cookie: tcm_session=<U>; tcm_session=<B>`.
- **Then** the sign-in returns 200, and `GET /api/auth/me` with only B's cookie returns 200 with
  `user.role` "Viewer".

### F3 [Minor] [Clarity] TC-003 — row setup
**Problem:** TC-003 does not say that each row runs on a fresh `seededApp`. The guarded_write live
rows insert a user, so "users table still has 4 rows" depends on run order (TP §6.3: "Tests are
independent"). The clock reading is given only for the live and expired rows. The none, unknown,
empty and ended_by_ac6 rows have none.
**Fix:** Add to the Given: "each row runs on a fresh `seededApp({ now })`; in the none, unknown_token,
empty_value and ended_by_ac6 rows the clock is t0 + 28,799,999 ms, and in ended_by_ac6 A was ended
by a sign-in at t0 + 1 h".

### F4 [Minor] [State] AC7 — "a later request with its token is authenticated while the session is live, and gets "Session expired" (AC2) once it has expired"
**Problem:** The live × non-200 rows of TC-013 check S only at the sign-in clock. A failed sign-in
that refreshes S's sign-in time keeps S live and passes.
**Fix:** In the TC-013 `expect_old_token_authenticated` Then, add: "and `GET /api/auth/me` with S at
t0 + 28,800,000 ms returns 401 { "error": "Session expired" }". The outcome is still one: S is
unchanged.

### F5 [Minor] [Clarity] TC-016 — request recipe
**Problem 1:** chunked_1048577_unterminated says "one 1-byte chunk", but does not say whether the
chunk's trailing CRLF is sent. "No reset" depends on the server having no unread bytes when it
closes.
**Problem 2:** Every row sends `Content-Type: application/octet-stream`. A JSON body parser that ran
before the session check would skip that content type, so a future app-wide `express.json()` would
answer 413 instead of 401, and TC-016 would not see it.
**Fix:**
- Give the exact bytes: `1\r\nX\r\n` and no `0\r\n\r\n`.
- Use `Content-Type: application/json` on every row. AC8 and NFR-6 do not depend on the type.

### F6 [Minor] [Consistency] coverage.md — hand-offs not recorded
**Problem:** The coverage file lists the logout and API-key NFR-6 hand-offs. It does not list two
others: the valid-API-key case of "`Authorization` ignored outside `/api/v2`" (REQ-002 intro: proven
"by REQ-003.AC5 for a valid key"), and the pending `/api/v2` rows that review-3 noted. TC-017 also
does not ref NFR-6, so the trace exists only in the title. Tools and TCM sync do not see it.
**Fix:**
- Add both items under "Out of this file by decision".
- Allow `NFR-n` in `refs` in `schemas/test-case.schema.json`, or add a `nfr` field, and ref NFR-6 on
  TC-016 and TC-017.

### F7 [Minor] [State] TC-006 — AC9 "`name`, `email` and `role` are read from the user's record"
**Problem:** Only the role is changed. A session that caches name and email at sign-in passes.
**Fix:** In the Given, also set the Lead's `name` to "Lead Renamed" and `email` to
"lead2@example.com". In the Then, expect all three new values. The condition is still one: the
values are read live.

## Test-design notes (delta)
| Parameter | Added classes |
|---|---|
| session cookie format | malformed percent-encoding · 4,096-char value · look-alike name only (F1) |
| carried cookies at sign-in | two, first unknown and second live (F2) |
| TC-016 content type | application/json (F5) |

## Out-of-scope suggestions
- None.

## What is solid
- The pairwise oracles are all correct, and the stored tables are regenerable and fresh. The guarded_write
  probe and its 5-row positive control turn "changes nothing" into something a test can observe.
- TC-014 and TC-015 force a real trigger failure on each write. Between them they catch a missing
  transaction whichever order the code writes in, with no fault seam.
- TC-007, TC-008 and TC-009 are each built to fail one specific wrong parser ("last wins", "any valid
  wins", "end all").
