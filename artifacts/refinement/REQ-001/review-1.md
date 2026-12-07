# Adversarial review — REQ-001 Sign in — round 1
Verdict: **NOT READY** — 2 Blocker · 5 Major · 4 Minor · risk 3×2 = 6 (high) · TP tier **High → 3-way** (bindings §4)

Risk reasoning: impact 3, because sign-in guards every other REQ and lockout or session bugs are security defects. Likelihood 2: the patterns are well known, but lockout counting and session timing are easy to get subtly wrong, and none of it is specified.

## Previous findings
None (round 1).

## Findings

### F1 [Blocker] [State] AC4: "After 5 consecutive failures the account is locked for 15 minutes."
**Problem:** The lockout rule leaves out every detail that changes behaviour:
- What counts as a failure: wrong password only, or also unknown email and empty fields?
- What resets the count: a successful sign-in? The lock expiring?
- When the 15 minutes start, and whether the boundary is inclusive.
- Whether attempts made during the lock are counted or extend it.
- Whether the correct password is accepted during the lock.
- What the user sees while locked.

The last point conflicts with AC2. A distinct "locked" message for real accounts and none for unknown emails reveals which emails exist, which is exactly what AC2 forbids.

**Failure mode:**
- Two developers build different counters: one resets on success, one never does.
- The locked message enumerates accounts.
- A user who keeps trying stays locked forever, or the lock never takes effect because "consecutive" is counted per session.
- Testers have no oracle for attempt 6, for 14:59 vs 15:00, or for a correct password while locked.

**Fix (replace AC4 with AC4a–AC4d):**
- `AC4a A failure is a sign-in attempt with a non-empty email and password that does not match an account. Failures are counted per normalised email (trimmed, lower-cased), whether or not an account exists. A successful sign-in resets the count to 0.`
- `AC4b The 5th consecutive failure locks that email for 15 minutes from the time of the 5th failure. At 15:00 the lock ends and the count is 0.`
- `AC4c While locked, every attempt is rejected with "Too many failed attempts. Try again in 15 minutes.", even with the correct password. These attempts are not counted and do not extend the lock.`
- `AC4d The lock applies identically to unknown emails, so the response never reveals whether an account exists (consistent with AC2).`

**Human question:** Q1, Q3, Q4 below.

### F2 [Blocker] [Clarity] Intro: "sessions last 8 hours"
**Problem:** This is a business rule with no AC, so no test case can `refs` it, and `ready-check` cannot trace it. The text also leaves three things open:
- Absolute (8 h from sign-in) or idle (8 h since last activity)? These are different builds.
- What happens on expiry: in the UI, mid-action (for example while saving a case), and on the API.
- Whether exactly 8:00:00 is still valid.

**Failure mode:**
- One build uses a sliding cookie and the other a fixed one, and both "pass".
- A tester cannot tell whether a session that is still alive at 9 h is a defect.
- An expired session mid-save loses the user's data silently.

**Fix:** `- AC6 A session expires 8 hours after sign-in (absolute; activity does not extend it). A request at or after sign-in + 8:00:00 is unauthenticated. The UI redirects to Sign in with "Your session has expired. Please sign in again."; session-authenticated API calls return 401 { "error": "Session expired" }.`
Also: the expiry check must take an injectable clock, so that it can be tested at L1/L3 without waiting 8 h (TP §6.3, no sleeps).

**Human question:** Q2.

### F3 [Major] [Roles] No AC for the signed-out visitor (PER-005)
**Problem:** PER-005's goal is "must be sent to Sign in (REQ-001)", but no AC says so. AC1 covers only the sign-in itself, and AC5 covers only the moment after sign-out.

**Failure mode:** A protected page opened by URL renders with an empty or erroring shell, and a session-less API call returns 500 or data. Nothing in the REQ makes either a defect.

**Fix:** `- AC7 A signed-out visitor who opens any page other than Sign in is redirected to Sign in. Any session-authenticated endpoint called without a valid session returns 401 { "error": "Not signed in" }. After signing in, the visitor lands on the Projects dashboard (AC1).`
Q5 asks whether the visitor should instead return to the page they requested.

### F4 [Major] [Parity] AC1, AC2, AC4: only UI outcomes, no API contract
**Problem:** Every AC is stated as something seen on screen ("redirect", "show"). There are two consequences:
- The bindings place lockout at L3 (§1: "lockout (REQ-001.AC4)"), but the REQ gives no endpoint, status code or body for L3 to assert. Without one, AC1, AC2 and AC4 can only be tested at L4, which inverts the pyramid (TP §2.1, §2.2, §3.1).
- AC2's "does not reveal which field was wrong" must also hold for the HTTP response, not only the screen text.

**Failure mode:**
- The UI shows the generic message, but the API returns 404 for an unknown email and 401 for a wrong password, so accounts can be enumerated by status code.
- Lockout tests run only in the browser, slowly and flakily.

**Fix (new AC):** `- AC8 Sign-in API (session, not /api/v2):`
- `POST /api/auth/login {email,password}` returns:
  - 200 `{ user: { id, name, email, role } }` and sets an HttpOnly, SameSite=Lax session cookie;
  - for invalid credentials, unknown email and wrong password alike, 401 `{ "error": "Invalid email or password" }` with an identical body;
  - when locked, 429 `{ "error": "Too many failed attempts. Try again in 15 minutes." }`.
- `POST /api/auth/logout` returns 204.
- `GET /api/auth/me` returns 200 with the user, or 401.

The author may choose different paths or codes, but they must be stated.

### F5 [Major] [Inputs] AC2, AC3: email and password fields have no validation rules
**Problem:**
- Nothing covers empty fields: is that a failure under AC2 and does it count toward AC4?
- Nothing covers surrounding whitespace in the email, or the maximum lengths.
- "Case-insensitive" does not say how case is folded (ASCII or full Unicode).
- Nothing says whether the password is trimmed. It must not be: AC3 makes it exact.

**Failure mode:**
- `" lead@example.com"` fails to sign in, or locks an account that does not exist.
- An empty submit burns lockout attempts.
- A 1 MB password field reaches the hash function (DoS).

**Fix:** `- AC9 Email is required, trimmed, at most 254 chars and compared case-insensitively (lower-cased). Password is required, not trimmed, at most 128 chars and compared exactly. An empty field shows "Email is required" / "Password is required" inline, sends no sign-in attempt, and does not count toward AC4. The API returns 400 { "error": "Field :email is required." } for the same cases.`

### F6 [Major] [State] AC5: "Signing out ends the session; Back button does not show protected pages."
**Problem:**
- "Ends the session" can be read as client-side only: delete the cookie or clear app state.
- "Does not show" has no oracle: what *is* shown instead?
- Browser back/forward cache (bfcache) behaves differently in WebKit and Chrome (NFR-4), so the behaviour must be specified, not left to the browser.
- The AC holds two conditions, sign-out and Back (TP §2.4).

**Failure mode:**
- A replayed old session cookie still works after sign-out.
- WebKit restores the dashboard from bfcache with project data visible.
- The test passes in Chrome only.

**Fix (split):**
- `- AC5a Signing out invalidates the session on the server. A request carrying the old session cookie returns 401 (API) or redirects to Sign in (pages). The user lands on Sign in.`
- `- AC5b After sign-out, pressing Back in Chrome or WebKit shows the Sign in page. No protected page content, such as project names or the user name, is rendered, including from the back/forward cache.`

Q6 asks whether sign-out also ends the user's other sessions.

### F7 [Major] [NFR] Security of credentials and session is unstated (High tier)
**Problem:**
- The REQ says nothing about how passwords are stored.
- It does not say that passwords and session tokens must stay out of logs, Allure reports and API responses (checklist [NFR]: "secrets never in logs/reports").
- It does not set the session cookie's attributes.

This REQ sits in the High tier (bindings §4) and is the first ticket built, so these choices set the pattern for every later REQ.

**Failure mode:** Plaintext or reversibly stored passwords; the password echoed in a 400 body or a request log; a session cookie readable by script.

**Fix:** `- AC10 Passwords are stored only as a salted adaptive hash (bcrypt or argon2). No endpoint, log line or test report contains a password or session token. The session cookie is HttpOnly and SameSite=Lax (Secure when served over HTTPS).`

### F8 [Minor] [Clarity] AC1: "show the user's name"
**Problem:** The AC does not say where the name appears or which field supplies it. `docs/architecture.md` §7 lists `users(role, api_key_hash)` with no name, email, password hash or lockout columns.
**Fix:** `…and the header shows the user's display name (data-testid="current-user-name").` The author should also flag the missing columns to the architecture doc owner.

### F9 [Minor] [Outputs] AC2: placement of the error message, and the form after a failure
**Problem:** The AC does not say whether the message is inline or a toast. It also does not say whether the fields keep their values after a failure.
**Fix:** `…shown above the form as an alert (role="alert"); the email is kept and the password field is cleared.`

### F10 [Minor] [Consistency] "Projects dashboard" (REQ-001.AC1) vs "Project dashboard" (REQ-023.AC2)
**Problem:** These read as the same page, but they are different pages: the projects list and a project's overview.
**Fix:** Use the page names from architecture §7: "Projects dashboard" and "Project overview".

### F11 [Minor] [TP] AC3 holds two conditions
**Problem:** AC3 states one rule for the email and one for the password (TP §2.4), which blurs traceability.
**Fix:** Split it into `AC3a Email is case-insensitive` and `AC3b Password is case-sensitive`. The two then trace to separate L1 tests.

## Missing acceptance criteria (proposed)
- AC4a–AC4d lockout counting, timing, locked response and non-enumeration (F1)
- AC5a, AC5b server-side sign-out and Back in Chrome and WebKit (F6)
- AC6 session expiry, absolute 8 h (F2)
- AC7 signed-out visitor redirect, and 401 without a session (F3)
- AC8 sign-in API contract (F4)
- AC9 field validation (F5)
- AC10 credential and session secrecy (F7)

## Test-design notes
| AC | Persona | Layer (TP §3.1) | Notes |
|---|---|---|---|
| AC1 | PER-001–004 (role varies) starting as PER-005 | L3 login returns 200 + `me`; **L4 J1** once per browser | Role does not change the sign-in outcome; landing on the dashboard is the J1 check |
| AC2 | PER-005 | L3 (identical 401 for unknown email and for wrong password); L1 message mapping | Compare the full response (status and body) for both cases |
| AC3 | PER-003 | L1 `normaliseEmail` / credential check; L3 one case each | |
| AC4 | PER-003 (+ unknown email) | L1 lockout policy with injected clock; L3 with fake clock | Boundaries below |
| AC5 | PER-003 | L3 old cookie → 401; **L4 J1** Back, in Chrome and WebKit | bfcache is the reason for L4 |
| AC6 | PER-003 | L1 expiry with injected clock; L3 expired cookie → 401 | Never sleep 8 h |
| AC7 | PER-005 | L3 401; L4 only within J1 (direct URL before sign-in) | |

| Parameter | Classes | Boundaries |
|---|---|---|
| email form | exact · different case · surrounding spaces · unknown (neg) · empty (neg) · >254 (neg) | 254 / 255 chars |
| password | correct · wrong case (neg) · wrong (neg) · empty (neg) · >128 (neg) | 128 / 129 chars |
| prior consecutive failures | 0 · 1–3 · 4 · 5 = locked | 4 → 5th failure locks; 6th attempt is locked |
| time since 5th failure | < 15 min · = 15 min · > 15 min | 14:59 locked, 15:00 unlocked |
| session age | < 8 h · = 8 h · > 8 h | 7:59:59 valid, 8:00:00 expired |
| role | Admin · Lead · Tester · Viewer | — |
| browser (L4 only) | Chrome · WebKit (NFR-4) | — |

States per email: `unlocked(n failures, n = 0..4)` → `locked(until t+15m)` → `unlocked(0)`. Success moves `unlocked(n)` to `unlocked(0)`. While locked, every attempt is rejected and the state does not change. This flow is stateful: model it as a state-transition table, not with pairwise (TP §4.2).

Pairwise applies to the valid sign-in outcome: role × email form (exact / case / spaces) × account state (fresh / 1–4 prior failures / lock expired). These are 3 independent parameters, so 3-way (High) is the full set of 36 rows. Generate the rows with `scripts/pairwise.mjs` and do not hand-pick them.
- Constraint: unknown email has no role, so keep it out of this model and test it as a single negative.
- Negatives (wrong password, wrong-case password, empty field, over-length) go in one at a time (TP §4.4.5).
- J1 browser × role is 2 × 4 = 8, which is under the exhaustive threshold (bindings §4).

## Questions only a human can answer
1. **Q1 Locked-account message.**
   - (a) Same generic "Invalid email or password": no enumeration, but confusing.
   - (b) Distinct locked message, only for real accounts: usable, but enumerates accounts.
   - (c) Distinct locked message, applied by normalised email whether or not the account exists.
   - **Recommended: (c).**
2. **Q2 Session lifetime.**
   - (a) Absolute: 8 h from sign-in.
   - (b) Idle: 8 h since the last request.
   - (c) Both: an idle limit inside an absolute cap.
   - **Recommended: (a).**
3. **Q3 Does a password lockout block API-key access (REQ-003)?**
   - (a) No: the lockout applies to password sign-in only.
   - (b) Yes: all authentication for the account.
   - **Recommended: (a).** CI and the sync tools should not break because someone mistyped a password.
4. **Q4 Counting rules.**
   - (a) Success resets the count; attempts made while locked are not counted and do not extend the lock; the count is 0 when the lock ends.
   - (b) Attempts made while locked extend the lock.
   - **Recommended: (a).**
5. **Q5 After signing in from a deep link.**
   - (a) Always go to the Projects dashboard, as AC1 says now.
   - (b) Return to the page that was requested.
   - **Recommended: (a) for v1.** (b) adds an open-redirect risk to test.
6. **Q6 Scope of sign-out.**
   - (a) Ends this session only.
   - (b) Ends all of the user's sessions.
   - **Recommended: (a).**

## Out-of-scope suggestions
- Admin unlock of a locked account (REQ-002 "Manage users"), password reset, and deactivated users. Make these separate REQs if wanted.
- Per-IP rate limiting and equalising response times between unknown email and wrong password (timing enumeration).

## What is solid
- AC2's generic, non-enumerating message, and AC3's case rules, are right and testable. Keep them.
- The numbers 5 failures, 15 minutes and 8 hours are concrete. They only need their boundaries and reset rules stated.
- AC1 and AC5 map cleanly onto journey J1.
