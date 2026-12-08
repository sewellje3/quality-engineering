# Adversarial review — REQ-001 Sign in — round 3
Verdict: **NOT READY** — 0 Blocker · 3 Major · 5 Minor · risk 3×1 = 3 · TP tier **High → 3-way** (bindings §4)

Risk reasoning: impact 3 (sign-in guards every REQ; its defects are security defects). Likelihood is
now 1: the rules, messages, statuses and order of checks are pinned. The open items are a build-order
cycle and three edge rules that two developers would build differently.

Scope: REQ-001 and NFR-5. REQ-004, REQ-005 and REQ-006 were read only for seams. This is round 3, the
last before escalation (architecture §5), so each Major below comes with a fix the author can paste
without a new owner decision, except F23, which depends on Q3.

## Previous findings (round 2)
- **F12** fixed: intro order of checks (1)–(7) and AC10. The REQ-004 mirror line is moved to the REQ-004 ticket (its assumption on line 15), which is the right owner.
- **F13** fixed: AC11 and the "no format check" decision. The open input-`type` assumption leaves one trap, raised as F27 (Minor).
- **F14** fixed: NFR-5 is argon2id only, with OWASP minimums, a salt of at least 16 bytes, the PHC string and verification (a).
- **F15** fixed: AC12–AC14. The fix adds a dependency on REQ-005 that REQ-001 does not declare (F23).
- **F16** fixed: AC15, AC16 and "unknown extra fields are ignored". AC16's classes have open edges (F24).
- **F17** fixed: AC17. The fix conflicts with the in-flight rule in the intro (F25).
- **F18** fixed: intro definitions. The note that ECMAScript `trim` is not exactly Unicode White_Space is correct.
- **F19** moved to REQ-002: REQ-001 states the dependency. Enforcement is still open because REQ-002 has no ticket.
- **F20** fixed: intro "Form:" paragraph.
- **F21** moved to REQ-005: it is an open question in the REQ-005 ticket, which is the right owner.
- **F22** partly fixed, still open at REQ-113: NFR-5 now has verification checks (a)–(d), but (d) relies on a scan that REQ-113.AC5 does not contain (F30).
- No author `rejected` entries to adjudicate.

## Findings

### F23 [Major] [Consistency] AC12–AC14 × REQ-005 — dependency cycle, so the REQ-001 PR cannot prove its own ACs
**Problem:**
- AC13's oracle is "a later request with the old token returns **401** `{ "error": "Not signed in" }` (REQ-005.AC3)". AC12 ends with "is still not signed in afterwards (REQ-005.AC3)". AC14 needs a "valid session", and that includes the 8 h expiry in REQ-005.AC1.
- So all three need REQ-005's session check and a session-authenticated endpoint (`GET /api/auth/me`, REQ-005 intro).
- REQ-005 says "Depends on: REQ-001", and REQ-001 has no "Depends on" line.

**Failure mode:** The REQ-001 developer has to guess whether to build the session middleware, `GET /api/auth/me` and the 401 handling in REQ-001. If they don't, the AC12–AC14 tests cannot run in the REQ-001 PR. If they do, they build part of REQ-005 with no sign-off for it.
**Fix (one of the following, chosen by Q3):**
- Option B: move AC12–AC14 to REQ-005 as they stand. They become REQ-005.AC11–AC13. Keep only this in REQ-001: `AC12 The session token in a successful response's Set-Cookie differs from any session token the request carried.` That clause is L3-observable in REQ-001 alone.
- Option A: keep the ACs and add `- Depends on: REQ-005 (session check, GET /api/auth/me, AC1, AC3) for AC12–AC14; REQ-001 and REQ-005 are built and signed off together.`

### F24 [Major] [Inputs] AC16 — class edges of "not a JSON object" are open
**Problem:** AC16 says "a `Content-Type` other than `application/json`". It leaves three cases open:
- `application/json; charset=utf-8` (a media-type parameter): is that "other"?
- A missing `Content-Type`: is that "other"?
- An oversized body: Express's default `express.json()` limit (100 kB) answers with **413** and an HTML page. AC9 expects **400** "Field :email is too long." for a long email, so a 200,000-char email gets 413 on one build and 400 on another.

**Failure mode:** One build compares the header string exactly and rejects charset-qualified JSON. Another uses `type-is` and accepts it. Both pass the stated cases. The tester cannot list the classes for the Content-Type parameter.
**Fix (replace the bracket in AC16):** `(no body, invalid JSON, a JSON array, string, number or null, a missing Content-Type, or a Content-Type whose media type is not application/json; parameters such as charset are ignored)`. Add to the intro: `A request body over 16 KB returns 413 { "error": "Request body is too large." }; it is not a failed sign-in.` (AC17 already covers 413 in the UI.)

### F25 [Major] [Errors] AC17 × intro — after the 30 s timeout, is the request still "in flight"?
**Problem:** The intro says "While a sign-in request is in flight the 'Sign in' button is disabled". AC17 shows an alert after 30 s with "no response", but it does not say that the request is aborted.
**Failure mode:** One build keeps waiting. The button stays disabled behind the alert, so the user cannot retry (a hang), and a late 200 then navigates away from an error. Another build aborts and re-enables the button. A tester for AC17 cannot tell whether "button enabled" is the expected result.
**Fix (append to AC17):** `At the timeout the request is aborted and a late response is ignored; after any outcome in this AC the "Sign in" button is enabled again.` Test at L1 with fake timers (TP §6.3, no sleeps).

### F26 [Minor] [Outputs] AC4, AC8, AC9, AC17 — stale messages from the previous submit
**Problem:** Nothing clears the alert or the field messages. After a 401, the user empties the email and submits. Does "Invalid email or password" stay above "Email is required"?
**Fix (intro, Form):** `Each submit first removes the alert and field messages from the previous submit.`

### F27 [Minor] [Inputs] AC11 assumption "input type is left to the build"
**Problem:** `type="email"` applies the browser's value sanitisation even with `novalidate`: it strips line breaks inside the value, and Chrome can turn a Unicode domain into punycode. So the API receives something other than what the shared validator (intro) was specified against, and Chrome and WebKit can disagree (NFR-4). `type="text"` has none of this.
**Fix (AC11 or intro):** `The email input is type="text" with inputmode="email"; the password input is type="password".`

### F28 [Minor] [Outputs] AC3 — values in the user object
**Problem:** `{ "user": { "id", "name", "email", "role" } }` leaves the JSON types and values open:
- `role`: "Admin" or "admin"?
- `id`: an integer?
- `email`: the stored email, or the submitted text (AC6's `" Lead@Example.com "`)?

The L3 cases parameterised by role must assert exact values.
**Fix:** `id is an integer; role is one of "Admin", "Lead", "Tester", "Viewer" (REQ-002); email is the stored email, not the submitted text.` The same shape applies to REQ-005's `GET /api/auth/me`.

### F29 [Minor] [State] AC13 — what an unsuccessful attempt does to a live session
**Problem:** AC13 covers only "a successful sign-in". A build that clears the session on any login request would pass AC13 and sign the user out on a typo.
**Fix (append to AC13):** `A 400, 401 or 429 response leaves the live session unchanged.`

### F30 [Minor] [Consistency] NFR-5 verification (d) cites a scan that REQ-113.AC5 does not contain
**Problem:** (d) says "the pipeline scans Playwright traces and Allure results … and fails on any match (REQ-113.AC5)". REQ-113.AC5 does not support this:
- It says only that credentials never appear, and it defines no scan.
- It does not cover session tokens.
- `trace: 'on-first-retry'` (REQ-104) records `fill()` values and cookie headers by default.

**Fix:** In NFR-5 replace "(REQ-113.AC5)" with "(to be added to REQ-113 as AC6, with masked password fills and no Cookie/Set-Cookie headers in traces)". Have the orchestrator raise it on REQ-113. Until then, the J1 cases mark check (d) as `planned`.

## Missing acceptance criteria (proposed)
- None new. The fixes above amend AC12–AC14 (or add a "Depends on" line), AC16, AC17, AC13 and the intro.

## Test-design notes
| AC | Persona | Layer (TP §3.1) | Notes |
|---|---|---|---|
| AC1, AC2 | PER-001–004 | L3 login, then `me`; L1 header; **L4 J1** | J1 browser × role = 2 × 4 = 8 rows, exhaustive (bindings §4) |
| AC3, AC5 | PER-001–004 / PER-005 (unknown email) | L3 | Compare 401 bodies byte for byte; assert no hash or token in the body |
| AC4, AC17, F25, F26 | PER-003 | L1 form, mocked fetch, fake timers | 5xx, network error, 30 s timeout, late 200 after the timeout |
| AC6, AC7 | PER-003 | L1 normalise/compare; L3 one case per class | |
| AC8–AC10, AC15, AC16 | PER-005 (API caller with no session) | L1 shared validator; L3 status and body | One invalid value per case (TP §4.4.5); precedence cases from AC10 |
| AC11 | PER-003 | L1 DOM attributes (`novalidate`, no `maxlength`…) | The real-browser paste is covered by the attribute check; adding it as a J1 step needs H2 review |
| AC12, AC13, F29 | PER-003, PER-002 | L3 with a pre-set cookie | Needs REQ-005's session check (F23) |
| AC14 | PER-001–004 | L1 route guard with mocked `me` | With and without `returnTo` |
| NFR-5 (a)–(c) | — | L1 hash; L3 PHC regex; L3 canary + captured logger | (d) is `planned` until REQ-113 has the scan (F30) |

| Parameter | Classes | Boundaries |
|---|---|---|
| email | exact · case · surrounding spaces · case + spaces · unknown · empty or only spaces (neg) · too long (neg) · missing, null or non-string (neg) | 0 / 1; 254 / 255 after trimming |
| password | exact · wrong case, extra space or wrong (401) · empty (neg) · too long (neg) · only spaces (valid) · missing, null or non-string (neg) | 0 / 1; 128 / 129 |
| body | JSON object · no body · invalid JSON · array, string, number or null · Content-Type missing, other, or json + charset (F24) · over 16 KB (F24) | 16 KB |
| session cookie on login | none · live, same user · live, other user · expired · unknown | — |

No behaviour has 3 or more independent parameters: the outcome is a decision table over (validation × lock × credentials) in the stated order. So no pairwise model is needed (TP §4.2).

## Out-of-scope suggestions
- `autocomplete="username"` / `"current-password"` for password managers; move focus to the alert after a failed submit (NFR-2).
- A REQ for setting or changing a password (carried from round 2; today only the seed sets passwords).

## What is solid
- The order of checks puts every length check before the credentials, so argon2id never hashes an over-length input, and a lock is never revealed through a validation probe. Keep it.
- AC10–AC17 are each a single condition with an exact status, body or message.
- The definitions of *failed sign-in*, trimming, lower-casing and chars give testers closed equivalence classes.

## Questions only a human can answer
1. **Q3 (ticket): AC count and the REQ-005 cycle (F23).**
   - Recommended: **B**. Move AC13 and AC14, and AC12's "still not signed in" clause, to REQ-005. Keep AC12's token-differs clause in REQ-001.
   - Reason: their oracles are REQ-005 behaviour. Moving them makes the dependency one-way and leaves REQ-001 with 15 ACs, each testable inside its own PR.
   - Reject **C**: AC10, AC15 and AC16 are the same handler's validation path, and the order of checks lives in REQ-001's intro.
   - **A** is acceptable only with the "Depends on / built together" line from F23.
2. **Open assumptions.**
   - Confirm as written: order of checks (F12), AC14 dashboard redirect, trimming and lower-casing definitions, email uniqueness dependency, form names, NFR-5 salt and PHC format, and NFR-5 checks (a)–(c).
   - Confirm after the author applies the fix: AC11 input type (F27), AC13 (F29), AC15/AC16 (F24), AC17 (F25), NFR-5 check (d) (F30).
