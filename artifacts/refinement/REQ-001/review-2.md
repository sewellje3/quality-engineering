# Adversarial review — REQ-001 Sign in — round 2
Verdict: **NOT READY** — 0 Blocker · 6 Major · 5 Minor · risk 3×2 = 6 (high) · TP tier **High → 3-way** (bindings §4)

Risk reasoning: impact 3, because sign-in guards every other REQ and its defects are security defects
(enumeration, session fixation, password truncation). Likelihood 2: the split REQ is now small and
mostly precise, but the open items below are exactly the ones that two developers build differently.

Scope: REQ-001 and NFR-5 only. REQ-004, REQ-005 and REQ-006 were read to check the seams; gaps found at
a seam are raised here when REQ-001 is the natural owner, and flagged for the other ticket otherwise.
This is round 2 of at most 3 (architecture §5: escalate after round 3).

## Previous findings
- **F1** moved to REQ-004 — lockout counting, boundary, locked response and non-enumeration are in REQ-004.AC1–AC6. One seam remains (validation vs lock order), raised as F12.
- **F2** moved to REQ-005 — absolute 8 h lifetime, 7:59:59 / 8:00:00 boundary, expiry messages (REQ-005.AC1, AC2).
- **F3** moved to REQ-005 — signed-out visitor and return target (REQ-005.AC3–AC6). One seam remains (return target after a failed attempt), raised as F21.
- **F4** resolved — AC3, AC5, AC8, AC9 give status codes and bodies; 429 in REQ-004.AC4, `me` in REQ-005, logout in REQ-006.AC5. New gap in the contract: malformed or missing fields (F16).
- **F5** resolved — intro field rules, AC6–AC9. The fix introduced two new problems: browser-native validation can pre-empt the AC8/AC9 messages (F13), and "trimmed"/"lower-casing"/"chars" are not pinned to one definition (F18).
- **F6** moved to REQ-006 — server-side invalidation, Back in Chrome and WebKit, this-session-only (REQ-006.AC1–AC5).
- **F7** resolved — NFR-5 and REQ-005.AC7. The fix introduced a new problem: the bcrypt option contradicts AC7 and the 128-char limit (F14).
- **F8** resolved in the REQ text (AC2). Still open outside the REQ: docs/architecture.md §7 line 231 still lists `users(role, api_key_hash)` only (doc owner, ticket Assumption 4).
- **F9** resolved (AC4).
- **F10** resolved (REQ-023.AC2 now "Project overview").
- **F11** resolved (AC6 and AC7 are separate).
- Retargets listed in ticket Q1 as "still to retarget by their owners" are already done: bindings §1 (REQ-004) and §2 J1 (REQ-001, REQ-006), PER-005 goal (REQ-005.AC4), qa-browser-execution steps 4–5, REQ-113.AC4, REQ-114.AC5. The ticket note is stale, not a finding.
- No author `rejected` entries to adjudicate.

## Findings

### F12 [Major] [Consistency] AC8, AC9 and REQ-004.AC4 — order of checks is unstated
**Problem:** Three precedence rules are missing:
- Both fields invalid (for example email empty and password over-length): the UI can show two messages, but the API returns a single `{ "error" }`. Which one?
- An over-length email with surrounding spaces that is ≤ 254 after trimming: covered. An empty email *and* an empty password: which API message?
- A locked email (REQ-004.AC4: "every sign-in attempt for it … is rejected" with 429) submitted with an empty or over-length password: 400 (AC8/AC9) or 429?

**Failure mode:** One build validates first (400), another checks the lock first (429). Both "pass" their own tests; the L3 oracle for the 400/429 seam does not exist. Checking the lock before validation also lets an empty-password probe reveal lock state cheaply.
**Fix (add to the REQ-001 intro, and mirror one line in REQ-004):**
`Checks run in this order and the first failing one decides the response: (1) email required, (2) email too long, (3) password required, (4) password too long, (5) lock (REQ-004.AC4), (6) credentials (AC5). The UI shows the message for every invalid field at once; the API returns only the first.`

### F13 [Major] [Inputs] AC8, AC9 — browser-native validation can make the stated messages unreachable
**Problem:** AC8/AC9 quote app messages ("Email is required", "Password must be at most 128 characters") "under that field". A natural build uses `<input type="email" required maxlength="128">`. Then:
- Chrome and WebKit (NFR-4) show their own, different native bubbles and block submit, so the AC8 message never appears.
- `maxlength` silently truncates a pasted 129-char password to 128 and submits it: a *failed sign-in* (AC5) that counts toward the lockout (REQ-004.AC1), the exact outcome AC9 forbids.
- `type="email"` strips or rejects input the REQ treats as valid (no format rule is stated, so `lead` is a valid email that simply fails sign-in).

**Failure mode:** UI tests pass in one browser and fail in the other; long passwords lock accounts.
**Fix:** `- AC10 The Sign in form performs no browser-native validation (the form has novalidate; the inputs have no required, maxlength or pattern attributes, and the email input is type="text" or type="email" with novalidate). The email has no format check: any non-empty value of at most 254 chars is submitted, and one that matches no account is a failed sign-in.`
**Human question:** none if the owner accepts "no email format check" (recommended); otherwise the owner must state the format rule and its message.

### F14 [Major] [NFR] NFR-5 "bcrypt or argon2id" vs AC7 and the 128-char limit
**Problem:** bcrypt uses only the first 72 bytes of the password. With a 128-char limit (up to 512 UTF-8 bytes), two passwords that share their first 72 bytes are both accepted, which breaks AC7 ("compared exactly") and the intro rule. "Adaptive" also has no minimum cost, so cost 4 bcrypt satisfies the text.
**Failure mode:** A 100-char password with a wrong last character signs in. A tester following AC7 with a long password finds a security defect after build.
**Fix (NFR-5):** `passwords are stored only as an argon2id hash (memory ≥ 19 MiB, iterations ≥ 2, parallelism 1, per OWASP) with a per-password random salt.` If bcrypt must stay: `bcrypt (cost ≥ 12) over the full password, pre-hashed with HMAC-SHA-256 so no byte beyond 72 is ignored`, and add an L1 case: two 128-char passwords differing only in the last character do not match.
**Human question:** Q1 below.

### F15 [Major] [State] AC3 — "sets the session cookie": no rule for an existing session
**Problem:** AC3 does not say that a successful sign-in issues a *new* session token, nor what happens when the request already carries a session cookie (the same user, a different user per REQ-005.AC10, or an attacker-planted cookie). It also does not say what a signed-in user sees on opening Sign in (REQ-005 excludes the Sign in page as a return target but is silent on a signed-in visit).
**Failure mode:** Session fixation: the server keeps a pre-set session id and marks it authenticated. Or a second sign-in in the same browser leaves the first session live and unreachable for REQ-006 sign-out.
**Fix:**
- `- AC11 Each successful sign-in creates a new session with a new token. If the request carried a cookie for a live session, that session is ended (REQ-005.AC3 then applies to the old token).`
- `- AC12 A signed-in user who opens Sign in is redirected to the Projects dashboard.` (or option B in Q2)
**Human question:** Q2 below.

### F16 [Major] [Parity] AC3, AC8 — malformed or missing API input is unspecified
**Problem:** AC8 covers "empty" only. `POST /api/auth/login` callers can also send: no body, invalid JSON, a missing `email` key, `null`, a number, an array, or extra fields.
**Failure mode:** Express/zod defaults return 500, an HTML error page, or a zod issue list, none of which is the REQ-030.AC1 shape; `null` may be coerced to `"null"` and counted as a failed sign-in for the email "null".
**Fix:** `- AC13 A missing, null or non-string email or password is treated as empty (AC8, same 400 body). A body that is not valid JSON, or not a JSON object, returns **400** { "error": "Request body must be a JSON object." }. Unknown extra fields are ignored. None of these is a failed sign-in.`

### F17 [Major] [Errors] AC4 — no UI rule when sign-in fails for any other reason
**Problem:** The UI has messages for 200, 400, 401 (and 429 in REQ-004) only. A 5xx, a network error or a timeout has no stated outcome.
**Failure mode:** The UI shows "Invalid email or password" for a server error, the user retypes and burns lockout attempts; or the form hangs with no feedback.
**Fix:** `- AC14 If the sign-in request fails with any other status or no response, the UI shows "Sign in failed. Please try again." as an alert (role="alert") above the form; both fields keep their values. This is not a failed sign-in and does not count toward the lockout.`

### F18 [Minor] [Inputs] Intro — "trimmed", "lower-casing", "chars" have more than one meaning
**Problem:** Is a tab, newline or no-break space trimmed? Is lower-casing locale-sensitive (Turkish İ)? Are "chars" UTF-16 code units, code points or bytes, and is the length taken before or after lower-casing (`İ` lower-cases to two code units)?
**Fix:** `Trimming is JavaScript String.prototype.trim (Unicode White_Space); lower-casing is String.prototype.toLowerCase (locale-independent); lengths are counted in Unicode code points after trimming and before lower-casing; no Unicode normalisation (NFC) is applied.` UI and API must share the one validator in `packages/core` (L1).

### F19 [Minor] [Data] Intro — normalised email uniqueness is assumed, not stated
**Problem:** AC6 matches "the stored email" after normalisation. If two users exist whose emails differ only in case (seed, or REQ-002 user management), which account signs in is undefined.
**Fix:** `The normalised email is unique across users; user creation (REQ-002, seed) rejects a duplicate.` Flag to the REQ-002 ticket.

### F20 [Minor] [NFR] AC1–AC4, AC8, AC9 — test ids and labels not named (NFR-2, NFR-3)
**Problem:** Only `current-user-name` is named. Generated Playwright specs and the browser agent need stable names for the inputs, button, alert and field errors; NFR-2 needs the field errors tied to their inputs. A double submit is also unstated.
**Fix:** `The form uses data-testid signin-email, signin-password, signin-submit, signin-alert, signin-email-error, signin-password-error; each input has a visible label and its error is linked by aria-describedby. Enter submits the form; the submit button is disabled while a request is in flight.`

### F21 [Minor] [Consistency] AC4 × REQ-005.AC5 — return target after a failed attempt
**Problem:** Nothing says the `returnTo` survives a failed sign-in or a validation error. A build that re-renders `/signin` without the query loses it, and the user lands on the dashboard after the second, successful try.
**Fix:** `After a failed sign-in, a validation error or a locked response, the Sign in URL keeps its return target, and the next successful sign-in follows REQ-005.AC5/AC6.` (Could equally live in REQ-005; place it once.)

### F22 [Minor] [NFR] NFR-5 — no stated way to verify "no log line, trace or report contains a password"
**Problem:** The rule has no oracle. Playwright traces record `fill()` values and response headers (`Set-Cookie`) by default, so the J1 sign-in spec breaks NFR-5 with `trace: 'on-first-retry'` (REQ-104) unless REQ-113.AC5 / NFR-E4 supply a mechanism.
**Fix (NFR-5):** `Verified by a canary check: the L3 suite signs in with a unique canary password and asserts that no captured server log line or response body contains it; the E2E stage scans its traces and Allure results for the seeded secrets and the canary (REQ-113.AC5).` Raise the trace mechanism (masked fill, no network headers in traces) on the REQ-113 ticket.

## Missing acceptance criteria (proposed)
- Order of checks (F12) in the intro.
- AC10 no native browser validation, no email format check (F13)
- AC11 new session per sign-in, old one ended; AC12 signed-in user opening Sign in (F15)
- AC13 malformed / non-string input (F16)
- AC14 other failures (5xx, network) (F17)

## Test-design notes
| AC | Persona | Layer (TP §3.1) | Notes |
|---|---|---|---|
| AC1 | PER-001–004 from signed out | L3 login 200 then `GET /api/auth/me`; **L4 J1** once per browser | Landing page is the J1 check; role does not change the outcome |
| AC2 | PER-003 | L1 header component; L4 J1 (same run as AC1) | |
| AC3 | PER-001–004 | L3, parameterised by role (4 rows); body has exactly `user.{id,name,email,role}` | Assert no `password`, hash or token anywhere in the body |
| AC4 | PER-003 | L1 form component with mocked fetch (alert, email kept, password cleared) | No L4 |
| AC5 | PER-005 (unknown email) vs PER-003 (wrong password) | L3; compare status, body and headers byte for byte | |
| AC6, AC7 | PER-003 | L1 normalise / compare; L3 one case per class | |
| AC8, AC9 | PER-003 | L1 shared validator + form (no request sent); L3 400 bodies | One invalid value per case (TP §4.4.5); after F12, add precedence cases |
| F15 | PER-003 | L3 pre-set cookie is not authenticated after login | |

| Parameter | Classes | Boundaries |
|---|---|---|
| email form | exact · different case · surrounding spaces · case + spaces · unknown (neg) · empty / only spaces (neg) · too long (neg) · non-string (neg, F16) | 0 / 1; 254 / 255 after trimming; 254 + spaces = valid |
| password form | exact · wrong case (neg) · extra leading/trailing space (neg) · wrong (neg) · empty (neg) · too long (neg) · only spaces (valid, non-empty) | 0 / 1; 128 / 129; two 128-char passwords differing in the last char (F14) |
| account | exists · does not exist | — |
| role | Admin · Lead · Tester · Viewer | — |
| browser (L4 only) | Chrome · WebKit (NFR-4) | — |

Outcome is a decision table, not pairwise: (account exists × password matches) → 200 / 401, with the
email-form classes applied at L1. After the split REQ-001 has fewer than 3 independent parameters on
any one behaviour (TP §4.2), so no pairwise model is needed; the "sign-in (REQ-001)" model planned in
architecture §6.2 belongs to REQ-004 (prior failures × time × email existence) or should be dropped.
J1 browser × role is 2 × 4 = 8 rows, exhaustive (bindings §4).

## Out-of-scope suggestions
- How a user's password is first set or changed: REQ-002 "Manage users" has no AC for it, so today only the seed creates passwords. Consider a REQ.
- Equal response timing for unknown vs known email (already listed out of scope; keep it visible for REQ-004).

## What is solid
- The split worked: REQ-001 is nine single-condition ACs with exact statuses, bodies and messages, and the *failed sign-in* definition gives REQ-004 a clean input.
- AC5's identical 401 and AC8/AC9's "not a failed sign-in" close the enumeration and lockout-burning holes from round 1. Keep them.
- Field limits, boundaries and the only-spaces cases are stated, so the parameter classes above come straight from the text.

## Questions only a human can answer
1. **Q1 Password hash (F14, NFR-5).**
   - (a) argon2id only, with OWASP minimum parameters.
   - (b) bcrypt allowed, with HMAC pre-hash and cost ≥ 12.
   - (c) bcrypt allowed and the password limit cut to 72 UTF-8 bytes.
   - **Recommended: (a).** Simplest to state and test; no truncation edge.
2. **Q2 Signed-in user opens Sign in (F15).**
   - (a) Redirect to the Projects dashboard; a different user must sign out first.
   - (b) Show the form; a successful sign-in replaces the current session in that browser.
   - **Recommended: (a).** Fewer states, and REQ-005.AC10 still works after expiry or sign-out.
3. **Email format check (F13).** Confirm "no format check; anything non-empty that matches no account is a failed sign-in" (recommended), or state the rule and its message.
