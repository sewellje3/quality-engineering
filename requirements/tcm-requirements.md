# Requirements — Test Case Manager (`test-case-repo`)

A lightweight, TestRail-like test case management tool. These requirements are the **source
artifacts** the QA skills analyze. IDs (`REQ-xxx`) are used as `refs` on test cases and as GitHub
issue titles. Acceptance criteria (`AC`) are the testable statements.

Glossary: see [../docs/testrail-reference.md](../docs/testrail-reference.md).

---

## Epic A — Access

### REQ-001 Sign in
A user of any REQ-002 role (PER-001 to PER-004) signs in on the Sign in page with email and
password to reach the app. Split from the original REQ-001 (owner decision 2026-12-07): lockout is
REQ-004, sessions and protected pages REQ-005, sign-out REQ-006; credential handling is NFR-5. What a
successful or unsuccessful sign-in does to a session the request already carries, and what a
signed-in user sees on opening Sign in, are REQ-005.AC11–AC14 (owner decision Q3, 2026-12-07).
Fields:
- Email: required; trimmed; 1–254 chars after trimming; matched after lower-casing (Unicode default
  lower-case). An email of only spaces is empty after trimming. The *normalised email* is the
  trimmed, lower-cased value. There is no format check (owner decision 2026-12-07): any non-empty
  email of at most 254 chars passes validation, and one that matches no account (for example `lead`)
  is a failed sign-in.
- Password: required; not trimmed; 1–128 chars; compared exactly (case- and space-sensitive). A
  password of only spaces is a non-empty password.
- Definitions: *trimming* is JavaScript `String.prototype.trim` (removes ECMAScript white space and
  line terminators, including tab, newline, no-break space U+00A0 and U+FEFF); *lower-casing* is
  `String.prototype.toLowerCase` (locale-independent, so `İ` is not lower-cased the Turkish way);
  *chars* are Unicode code points, counted after trimming and before lower-casing; no Unicode
  normalisation (NFC) is applied. The UI and the API use the same validator (`packages/core`).
- Stored email: every place that creates users (the seed, REQ-002) stores the normalised email, and a
  unique index on the stored email rejects a duplicate, so each normalised email belongs to at most
  one user. Sign-in finds the user whose stored email equals the submitted email's normalised form
  exactly (owner decision 2026-12-08).

Form: the inputs have the visible labels "Email" and "Password" and the `data-testid`s
`signin-email` and `signin-password`; the button "Sign in" is `signin-submit`; the alert above the
form is `signin-alert`; the field messages are `signin-email-error` and `signin-password-error`, each
linked to its input by `aria-describedby` (NFR-2, NFR-3). Enter in either input submits the form. The
UI shows the message under every invalid field at once (AC8, AC9). Each submit first removes the
alert and the field messages from the previous submit. A sign-in request is *in flight* from submit
until its response arrives or the 15-second timeout aborts it (AC17); while it is in flight the
"Sign in" button is disabled, so a second submit sends no second request, and when it ends without a
successful sign-in the button is enabled again. The Projects dashboard is the route `/projects`; its
page root is `data-testid="projects-dashboard"` (owner decision 2026-12-08).

Sign-in API (session-based, outside `/api/v2`): `POST /api/auth/login` with JSON `{ "email", "password" }`.
Unknown extra fields in the body are ignored. A request body over 16 KB (16,384 bytes) is rejected
before any other check (AC15). Checks run in this order and the first failing one decides the
response: (1) body is a JSON object (AC14), (2) email required, (3) email too long, (4) password
required, (5) password too long (AC8, AC9, AC13), (6) lock (REQ-004.AC4), (7) credentials (AC5).
A *failed sign-in* is a submission that passes field validation (AC8, AC9) but whose email and
password match no account (unknown email or wrong password); it is answered with **401** (AC5).
No other response (400, 413, 429, 5xx) is a failed sign-in.
- AC1 A user (PER-001 to PER-004) who submits a valid email and password on Sign in, with no return
  target (REQ-005.AC5), lands on the Projects dashboard.
- AC2 After a successful sign-in, the header shows the user's display name (`users.name`) in
  `data-testid="current-user-name"`.
- AC3 `POST /api/auth/login` with valid credentials returns **200**
  `{ "user": { "id", "name", "email", "role" } }` and sets the session cookie (REQ-005.AC7): `id` is
  an integer; `role` is one of "Admin", "Lead", "Tester", "Viewer" (REQ-002); `email` is the stored
  (normalised) email, not the submitted text; the body contains no password hash or session token (NFR-5).
- AC4 After a failed sign-in, the UI shows "Invalid email or password" as an alert (`role="alert"`)
  above the form; the email field keeps its value and the password field is cleared.
- AC5 A failed sign-in returns **401** `{ "error": "Invalid email or password" }` with the same status
  and the same body for an unknown email as for a known email with a wrong password.
- AC6 A submitted email whose normalised form equals the stored email (for example
  `" Lead@Example.com "` for `lead@example.com`) signs in with the correct password.
- AC7 A password that differs from the stored password in letter case or in a leading or trailing
  space is a failed sign-in (AC4, AC5).
- AC8 Submitting with the email empty (after trimming) or the password empty is a validation error:
  the UI shows "Email is required" or "Password is required" under that field and sends no request;
  the API returns **400** `{ "error": "Field :email is required." }` or
  `{ "error": "Field :password is required." }`; it is not a failed sign-in and does not count
  toward the lockout (REQ-004.AC1).
- AC9 Submitting an email longer than 254 chars (after trimming) or a password longer than 128 chars
  is a validation error: the UI shows "Email must be at most 254 characters" or "Password must be at
  most 128 characters" under that field and sends no request; the API returns **400**
  `{ "error": "Field :email is too long." }` or `{ "error": "Field :password is too long." }`; it is
  not a failed sign-in and does not count toward the lockout (REQ-004.AC1).
- AC10 When more than one check fails, the API returns only the response of the first failing check
  in the order above: an empty email with an empty password returns **400**
  `{ "error": "Field :email is required." }`.
- AC11 The Sign in form does no browser-native validation (the form has `novalidate`; the email input
  is `type="text"` with `inputmode="email"` and the password input is `type="password"`; the inputs
  have no `required`, `maxlength`, `minlength` or `pattern` attribute): in Google Chrome and WebKit
  (NFR-4), a pasted 129-char password is kept whole and shows "Password must be at most 128
  characters" (AC9), and no request is sent.
- AC12 Each successful sign-in creates a new session whose token, in the response's `Set-Cookie`,
  differs from any session token the request carried.
- AC13 In `POST /api/auth/login`, a missing, `null` or non-string `email` or `password` (number,
  boolean, array, object) is treated as empty: the API returns the AC8 **400** body for that field,
  and it is not a failed sign-in.
- AC14 A `POST /api/auth/login` request whose body is not a JSON object (no body, invalid JSON, a JSON
  array, string, number or `null`, a missing `Content-Type`, or a `Content-Type` whose media type is
  not `application/json`; parameters such as `charset` are ignored) returns **400**
  `{ "error": "Request body must be a JSON object." }`; it is not a failed sign-in.
- AC15 A `POST /api/auth/login` request whose body is over 16 KB (16,384 bytes) returns **413**
  `{ "error": "Request body is too large." }`; it is not a failed sign-in.
- AC16 When the sign-in request gets any status other than 200, 400 (AC18), 401 or 429, or no
  response within 15 seconds (network error, timeout), the UI shows "Sign in failed. Please try
  again." as an alert (`role="alert"`, `signin-alert`) above the form, and both fields keep their
  values.
- AC17 When a sign-in request has no response within 15 seconds, the UI aborts it at 15 seconds and
  ignores any later response to it: a late **200** does not navigate, the user stays on Sign in with
  the AC16 alert, and the "Sign in" button is enabled (owner decision 2026-12-08: 15 s, was 30 s).
- AC18 When the sign-in request gets **400** (for example the AC14 body error, or an AC8/AC9 field
  error the UI validator did not catch), the UI shows the response's `error` text (for example
  "Request body must be a JSON object.") as the alert (`role="alert"`, `signin-alert`) above the
  form, and both fields keep their values; it is not a failed sign-in (owner decision Q5 A,
  2026-12-08).
- Depends on: none (owner decision Q4, 2026-12-07) · Out of scope: password reset, deactivated users,
  admin unlock, per-IP rate limiting, equal response timing for unknown and known emails.

### REQ-002 Roles and permissions
Roles: Admin, Lead, Tester, Viewer.
| Action | Admin | Lead | Tester | Viewer |
|---|---|---|---|---|
| Manage projects & users | ✔ | ✖ | ✖ | ✖ |
| Create/edit milestones, create/close runs | ✔ | ✔ | ✖ | ✖ |
| Create/edit/delete cases & sections | ✔ | ✔ | ✔ | ✖ |
| Record results | ✔ | ✔ | ✔ | ✖ |
| View everything | ✔ | ✔ | ✔ | ✔ |
- AC1 UI hides controls the role cannot use.
- AC2 API returns **403** for forbidden actions regardless of UI.

### REQ-003 API keys
- AC1 Users generate a personal API key; API accepts `Authorization: Basic base64(email:apikey)`.
- AC2 Missing/invalid credentials → **401** with JSON error body.

### REQ-004 Sign-in lockout
Password guessing is slowed by locking an email after repeated failed sign-ins, without revealing
which emails have accounts. Rules:
- A *failure* is a failed sign-in as defined in REQ-001 (validation errors, REQ-001.AC8 and AC9, are
  not failures). Failures are counted per normalised email (REQ-001), whether or not an account
  exists, across all browsers, devices and IP addresses, with no time window.
- States per normalised email: `unlocked(n)` with n = 0–4 → `locked(until t5 + 15:00)`, where t5 is
  the time of the 5th failure → `unlocked(0)`. A successful sign-in moves `unlocked(n)` to
  `unlocked(0)`. While locked, attempts do not change the state.
- Times are read from an injectable clock (TP §6.3).
- AC1 Each failure adds 1 to the failure count of its normalised email, from any browser, device or IP
  address and with no time window (4 failures one day and 1 the next make 5).
- AC2 A successful sign-in resets the count of that email to 0 (4 failures, a success, then 4 more
  failures leave the email unlocked).
- AC3 The 5th consecutive failure gets the normal failed sign-in response (REQ-001.AC4, AC5) and locks
  that email from t5: an attempt at t5 + 14:59 is locked; at t5 + 15:00 the lock has ended and the
  count is 0.
- AC4 While an email is locked, every sign-in attempt for it, including one with the correct
  password, is rejected: the UI shows "Too many failed attempts. Try again in 15 minutes." as an alert
  (`role="alert"`) above the form; the API returns **429**
  `{ "error": "Too many failed attempts. Try again in 15 minutes." }`. The message does not change with
  the time left, and these attempts are not counted and do not extend the lock.
- AC5 An email that matches no account is counted and locked by the same rules, so the responses after
  0–4 failures (401) and while locked (429) have the same status and body as for an existing account.
- AC6 The lock applies to password sign-in only: while a user's email is locked, `/api/v2` requests
  with that user's API key (REQ-003) and the user's existing sessions (REQ-005) keep working.
- AC7 Field validation runs before the lock check (REQ-001 order of checks): a sign-in request for a
  locked email with an empty or over-length field gets the REQ-001 **400** validation response (for
  example an empty password returns **400** `{ "error": "Field :password is required." }`), not 429.
- Depends on: REQ-001 · Out of scope: admin unlock, per-IP rate limiting.

### REQ-005 Sessions and protected pages
A successful sign-in (REQ-001) starts a session that lasts 8 hours from sign-in; every page except
Sign in, and every session-authenticated endpoint, needs a valid session. Rules:
- Lifetime is absolute: activity does not extend it. Expiry is computed from an injectable clock (TP §6.3).
- *Session-authenticated endpoints*: every `/api/` endpoint except `POST /api/auth/login`, when the
  request carries no `Authorization` header (`/api/v2` requests with an API key follow REQ-003).
  `GET /api/auth/me` returns **200** `{ "user": { "id", "name", "email", "role" } }` for a valid session,
  with the same value types and values as REQ-001.AC3.
- *Session at sign-in*: the rules for a sign-in request that already carries a session cookie, and
  for a signed-in user opening Sign in (AC11–AC14), came from REQ-001 by owner decision Q3, 2026-12-07.
- *Return target*: the page a signed-out visitor asked for, passed to Sign in as
  `/signin?returnTo=<path>` (URL-encoded path with its query string). It is *valid* only if it is a
  relative path starting with a single `/`, does not start with `//` or `/\`, is not under `/api/`, is
  not the Sign in page, and matches a route of the app. The target page's own rules still apply after
  sign-in (for example a Viewer returned to an Admin page sees that page's forbidden state, REQ-002).
- *Unsaved work*: the field values of the create or edit form open when a save is rejected because the
  session expired (for example the Case editor including Steps-template steps, a result in the Test
  execution panel, Add run including its case selection). It is kept in the browser only, in the
  `sessionStorage` of that tab, keyed by user id and page path; it is never sent to the server except
  by the user's own later save. It is deleted when it is restored, when a different user signs in in
  that tab, or when the tab is closed.
- AC1 A request made at sign-in + 7:59:59 is authenticated; a request at or after sign-in + 8:00:00 is
  not, whatever activity happened in between.
- AC2 When a signed-in user's session has expired, opening or reloading any page redirects to Sign in
  with the return target set and shows "Your session has expired. Please sign in again."; a
  session-authenticated API request returns **401** `{ "error": "Session expired" }`.
- AC3 A session-authenticated API request with no session cookie, or with a cookie that matches no
  live session (unknown, or ended by sign-out, REQ-006), returns **401** `{ "error": "Not signed in" }`
  and no data.
- AC4 A signed-out visitor (PER-005) who opens any page other than Sign in by URL is redirected to Sign
  in with that page as the return target; no protected content (project names, user name) is rendered.
- AC5 After signing in (REQ-001) with a valid return target, the user lands on that page, including
  its query string.
- AC6 After signing in with a return target that is not valid (for example `https://evil.example`,
  `//evil.example`, `/\evil.example`, `javascript:alert(1)`, `/api/v2/get_projects`, or an unknown
  route), the user lands on the Projects dashboard (`/projects`, REQ-001 intro).
- AC7 The session cookie is `HttpOnly`, `SameSite=Lax` and `Path=/`, and is `Secure` when the app is
  served over HTTPS.
- AC8 When a save is rejected with **401** `{ "error": "Session expired" }` (AC2), the UI keeps the
  unsaved work in the tab's `sessionStorage` and redirects to Sign in with that page as the return
  target; nothing from the rejected save is stored on the server.
- AC9 When the same user signs in again in that tab and returns to the page, the form shows the kept
  values with the notice "Unsaved changes restored. Save to keep them." (`role="status"`); they are not
  saved until the user saves.
- AC10 When a different user signs in in that tab, the kept unsaved work is deleted and not shown.
- AC11 A session token that a successful sign-in request (REQ-001) carried and that matched no live
  session (for example one planted by an attacker before sign-in) is still not signed in afterwards:
  a later request with it returns **401** `{ "error": "Not signed in" }` (AC3).
- AC12 If a sign-in request carries the cookie of a live session (the same or another user, for
  example from a second tab), a successful sign-in ends that session: a later request with the old
  token returns **401** `{ "error": "Not signed in" }` (AC3).
- AC13 If a sign-in request carries the cookie of a live session and gets any response other than
  **200** (for example 400, 401, 413 or 429, REQ-001, REQ-004.AC4), that session is unchanged: a later
  request with its token is authenticated.
- AC14 A signed-in user (PER-001 to PER-004, valid session) who opens the Sign in page by URL, with or
  without a return target, is redirected to the Projects dashboard (`/projects`, REQ-001 intro) and no Sign in form is shown (owner
  decision 2026-12-07; to switch accounts the user signs out first, REQ-006).
- Depends on: REQ-001; REQ-004 for AC13's 429 case · Out of scope: idle timeout, "remember me", listing or ending other sessions,
  restoring unsaved work after the tab is closed or in another tab or browser.

### REQ-006 Sign out
A signed-in user ends their current session from the header. Sign-out ends this session only; the
user's other sessions (other browsers or devices) stay signed in.
- AC1 Selecting "Sign out" (`data-testid="sign-out"`) in the header invalidates this session on the
  server: a later request carrying the old session cookie returns **401** `{ "error": "Not signed in" }`
  (API, REQ-005.AC3) or redirects to Sign in (pages, REQ-005.AC4).
- AC2 After signing out, the user lands on the Sign in page.
- AC3 Signing out in one browser leaves the same user's session in another browser signed in: its
  next request is authenticated.
- AC4 After signing out, pressing Back in Google Chrome or WebKit (NFR-4) shows the Sign in page and
  renders no protected content (project names, user name), including from the back/forward cache.
- AC5 `POST /api/auth/logout` with a valid session returns **204** with no body and a `Set-Cookie`
  header that clears the session cookie.
- Depends on: REQ-001, REQ-005.

## Epic B — Projects & repository

### REQ-010 Projects
- AC1 Admin creates a project with name (1–80 chars, unique, trimmed) and optional announcement.
- AC2 Projects list shows case count, active run count and last activity.
- AC3 Projects can be marked completed (read-only for cases and runs).

### REQ-011 Sections
- AC1 Sections nest to any depth; sibling names are unique.
- AC2 Deleting a section that contains cases requires confirmation and deletes child cases.
- AC3 Sections can be reordered by drag-and-drop or "Move up/down".

### REQ-012 Test cases
Fields: title (1–250 chars, required), section, template (**Text** | **Steps**), priority
(Low, Medium, High, Critical; default Medium), type (Functional, Regression, Smoke, Security,
Performance, Usability, Other; default Functional), refs (comma list), estimate (e.g. `30s`, `5m`,
`1h 30m`), preconditions, automation status (None, Planned, Automated).
- AC1 Text template: free-text Steps and Expected Result fields.
- AC2 Steps template: ordered list of steps, each with content (required) and expected result
  (optional); steps can be added, removed and reordered; max 100 steps.
- AC3 Switching template Steps→Text concatenates steps into the text fields (with confirmation).
- AC4 Case IDs are displayed as `C<id>` and are stable.
- AC5 Invalid estimate shows "Estimate must look like 30s, 5m or 1h 30m".
- AC6 Copy and move cases between sections.
- AC7 Every save creates a history entry (who, when, changed fields).

### REQ-013 Search & filter
- AC1 Filter cases by section (incl. children), priority, type, automation status, refs text.
- AC2 Filters combine with AND; result count is shown; empty result shows "No test cases match".
- AC3 Free-text search over title and ID (`C12` or `12`).

## Epic C — Execution

### REQ-020 Milestones
- AC1 Lead creates a milestone with name, optional description, start and due dates
  (due ≥ start).
- AC2 Milestone shows progress aggregated from its runs.
- AC3 Completed milestones cannot receive new runs.

### REQ-021 Test runs
- AC1 Lead creates a run with name, optional milestone, optional assignee, and case selection:
  **all cases** or **selected cases** (picker with filters from REQ-013).
- AC2 Creating a run snapshots each selected case as a **test** with status Untested.
- AC3 Selecting zero cases in "selected" mode is rejected: "Select at least one test case".
- AC4 Runs can be closed; closed runs are read-only and show a "Closed" badge.
- AC5 Editing a case after the run was created does not change the run's snapshot.

### REQ-022 Recording results
Statuses: Passed(1), Blocked(2), Untested(3), Retest(4), Failed(5).
- AC1 Tester records a result with status (required, not Untested), comment, elapsed, defects
  (comma list), version.
- AC2 For Steps-template tests, each step can get its own status; overall status defaults to
  the worst step status (Failed > Blocked > Retest > Passed).
- AC3 Results are append-only; the test shows the latest status and full history.
- AC4 Comment is required when status is Failed or Blocked.
- AC5 "Pass & Next" records Passed and opens the next untested test in the run.

### REQ-023 Run reporting
- AC1 Run page shows counts and percentages per status and a progress bar.
- AC2 Project overview shows active runs with pass rate and % complete.
- AC3 Export run results as CSV and JUnit XML.

## Epic D — API & automation

### REQ-030 REST API (TestRail-compatible subset)
Base path `/api/v2`. Endpoints: `get_projects`, `add_project`, `get_sections/{project_id}`,
`add_section/{project_id}`, `get_cases/{project_id}`, `get_case/{id}`, `add_case/{section_id}`,
`update_case/{id}`, `delete_case/{id}`, `get_milestones/{project_id}`,
`add_milestone/{project_id}`, `add_run/{project_id}`, `get_run/{id}`, `close_run/{id}`,
`get_tests/{run_id}`, `add_result_for_case/{run_id}/{case_id}`,
`add_results_for_cases/{run_id}`, `get_results_for_case/{run_id}/{case_id}`, `get_statuses`.
- AC1 JSON in/out; validation errors → **400** `{ "error": "<message>" }`.
- AC2 Unknown IDs → **400** with `"Field :<name> is not a valid ID."` (TestRail style).
- AC3 `get_*` list endpoints support `limit` (≤250) and `offset`, return `{ offset, limit, size, _links, <items> }`.
- AC4 Bulk result endpoint is atomic: any invalid entry rejects the whole request.

### REQ-031 Automation import
- AC1 `POST /api/v2/import_junit/{run_id}` maps `<testcase name="C123 ...">` to case 123 and
  records Passed/Failed/Blocked(skipped).
- AC2 Unmapped test cases are reported in the response, not silently dropped.

## Non-functional
- NFR-1 Pages load < 1 s with 5,000 cases (local SQLite).
- NFR-2 Keyboard accessible; all form fields have labels; WCAG 2.1 AA colour contrast.
- NFR-3 Every interactive element has a stable `data-testid` (enables generated Playwright tests).
- NFR-4 Supported browsers: Google Chrome (stable) and WebKit (latest). Firefox is not supported (owner decision 2026-12-07).
- NFR-5 Credential and token handling (REQ-001, REQ-003 to REQ-006):
  - Passwords are stored only as an argon2id hash of the full password (its UTF-8 bytes, nothing
    truncated) with a random salt of at least 16 bytes per password, using at least the OWASP minimum
    parameters: memory ≥ 19 MiB (19456 KiB), iterations ≥ 2, parallelism 1. The stored value is the
    PHC string `$argon2id$v=19$m=<m>,t=<t>,p=1$<salt>$<hash>`. bcrypt and other algorithms are not
    used (owner decision 2026-12-07).
  - API keys are stored only as a hash (`api_key_hash`).
  - No API response body, log line, Playwright trace or test report (Allure) contains a password, an
    API key or a session token, except the one response that shows a newly generated API key to its
    owner (REQ-003.AC1).
  - Verified by: (a) L1 hashing: two 128-char passwords that differ only in the last char do not
    match; (b) L2: a seeded user's stored password value matches the PHC string above with m ≥ 19456,
    t ≥ 2, p = 1; (c) L3 canary: the suite signs in (once successfully, once failing) with a unique
    canary password and asserts that no captured server log line and no response body contains the
    canary or the session token; (d) E2E: the E2E pipeline masks password values in Playwright `fill`
    steps, records no `Cookie` or `Set-Cookie` headers in traces, scans the Playwright traces and
    Allure results of every run for the seeded secrets, the canary and session tokens, and fails the
    run on any match. Check (d) is an NFR-5 obligation on the E2E pipeline; the E2E framework
    requirements must gain a matching acceptance criterion (proposed REQ-113.AC6), and until it exists
    the test cases for check (d) are `planned`.
