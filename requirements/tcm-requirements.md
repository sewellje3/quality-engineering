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
REQ-004, sessions REQ-005, sign-out REQ-006, and protected pages REQ-009 (split from REQ-005, owner
decision 2026-12-08); credential handling is NFR-5. What a successful or unsuccessful sign-in does to
a session the request already carries is REQ-005.AC5–AC7, and what a signed-in user sees on opening
Sign in is REQ-009.AC5 (owner decision Q3, 2026-12-07).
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
- Stored email: every place that creates users (the seed, REQ-007) stores the normalised email, and a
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
  target (REQ-009.AC3), lands on the Projects dashboard.
- AC2 After a successful sign-in, the header shows the user's display name (`users.name`) in
  `data-testid="current-user-name"`.
- AC3 `POST /api/auth/login` with valid credentials returns **200**
  `{ "user": { "id", "name", "email", "role" } }` and sets the session cookie (REQ-005.AC4): `id` is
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
Every signed-in user acts with one role. The app allows or refuses each action by that role, in the
API and in the UI alike, so a forbidden action never succeeds and its control is never offered. This
REQ is the core (owner decision Q1, 2026-12-08): the role model, the action catalogue,
`can(role, action)`, the API guard and its route registry, the forbidden page and the UI's response
to a 403. User management is REQ-007. Each feature REQ (REQ-003, REQ-007, REQ-010–REQ-012, REQ-015,
REQ-021, REQ-022, REQ-030, REQ-031) has its own permission AC that names its controls, pages and
endpoints and cites an action ID below; that REQ's cases hold the allowed and forbidden rows for them.
A rule below that names the REQ that proves it has its cases in that REQ, not here (owner decisions
Q11 A and Q12 A, 2026-12-08: the cases go in the REQ that ships the request they call). Rules:
- *Role*: each user has exactly one role, one of "Admin", "Lead", "Tester", "Viewer" (`users.role`,
  the values of REQ-001.AC3). The role applies in every project. Permissions do not depend on who
  created an item or to whom a run or test is assigned (owner decision Q8).
- *Action catalogue* (action IDs are the persona permission IDs, `personas/tcm-personas.md`; owner
  decision Q5 for the rows not in the original matrix). The rights are nested: Viewer ⊂ Tester ⊂
  Lead ⊂ Admin.

  | Action ID | Admin | Lead | Tester | Viewer | API requests | UI controls and pages |
  |---|---|---|---|---|---|---|
  | `view` | ✔ | ✔ | ✔ | ✔ | every `get_*` except `get_assignable_users`, and `get_statuses` (REQ-030), run export as CSV or JUnit XML (REQ-023.AC3) | every page not restricted below; Export |
  | `manage_projects_users` | ✔ | ✖ | ✖ | ✖ | `add_project`, marking a project completed (REQ-010); `GET /api/users` (AC8) and the REQ-007 user endpoints | Add project, Complete project; header link "Users"; the Users page |
  | `manage_milestones_runs` | ✔ | ✔ | ✖ | ✖ | `add_run`, `close_run`, `get_assignable_users` (REQ-021) | Add run, Close run |
  | `edit_cases_sections` | ✔ | ✔ | ✔ | ✖ | `add_section`, editing, reordering and deleting a section, including one that contains cases (REQ-011; owner decision Q9); `add_case`, `update_case`, `delete_case` (REQ-012); copying and moving cases (REQ-015) | Add section, Add case, Edit, Delete, Copy, Move, Move up/down; the Case editor |
  | `record_results` | ✔ | ✔ | ✔ | ✖ | `add_result_for_case`, `add_results_for_cases` (REQ-022), `import_junit` (REQ-031) | Add result, Pass & Next; the Test execution panel |
  | `own_api_key` | ✔ | ✔ | ✔ | ✔ | generating one's own API key (REQ-003.AC1) | My API key |
- *`manage_milestones_runs`*: milestones were removed from the plan (owner decision 2026-12-28); the
  identifier keeps its name because built code uses it, and covers runs only.
- *Not in v1 for any role* (owner decision Q5): deleting or reopening a run, editing a run's name,
  assignee or cases (owner decision 2026-12-28),
  editing or deleting a result (REQ-022.AC3), deleting or deactivating a user (REQ-007), reopening, renaming or deleting a project (REQ-010; owner decision Q3, 2026-12-09). No control and
  no endpoint exists for them.
- *View scope*: `view` covers the requests and pages in its row only. The users list is
  `manage_projects_users` (AC8). No role can read any user's API key after the one response that
  shows a newly generated key to its owner (NFR-5, REQ-003.AC1).
- *`can(role, action)`*: a pure function in `packages/core` that returns `true` exactly for the ✔
  cells of the catalogue (AC7). The API guard and the UI both decide with it; no other code holds a
  copy of the table.
- *Restricted pages*: a page whose purpose is one write action needs that action: the Users page
  `/admin/users` (`manage_projects_users`), Add run (`manage_milestones_runs`), the Case editor
  (`edit_cases_sections`) and the Test execution panel (`record_results`). Every other page needs
  `view`. The page decides from the role, before it sends any data request, whether to show the
  forbidden page (AC3), so an ID in the URL that does not exist still gets the forbidden page for a
  role without the action (proven per page in REQ-012, REQ-021 and REQ-022). Each feature REQ gives
  its page's route (REQ-012, REQ-021 and REQ-022 set theirs in their own refinement).
- *Guarded endpoints and route registry*: every route under `/api/` is guarded except the *unguarded
  routes* `GET /api/health`, `POST /api/auth/login`, `POST /api/auth/logout` and `GET /api/auth/me`,
  which need no action ID. `GET /api/health` and `POST /api/auth/login` need no authentication:
  `GET /api/health` answers **200** to a signed-out caller (owner decision 2026-12-08, "GET /api/health
  auth"; REQ-005 intro); the authentication rules of the other unguarded routes are in REQ-001,
  REQ-005 and REQ-006. The route registry is the one place a guarded route is registered: each
  guarded route is registered there with exactly one action ID of the catalogue, and that
  registration mounts the guard, which decides with `can(role, <that ID>)` before the route's
  handler and body parser run; there is no separate guard call to add or forget (AC10). A path under `/api/` that matches no route returns **404**
  `{ "error": "Not found" }` to an authenticated caller and **401** to an unauthenticated one (AC6).
  A request whose method is not registered for its path counts as a path that matches no route
  (owner decision 2026-12-08, "unsupported method on a known path"): for example `POST /api/health`,
  where only `GET /api/health` is registered, returns **401** to a signed-out caller and **404**
  `{ "error": "Not found" }` to a signed-in one (AC6).
  The UI reads the user's role from `GET /api/auth/me` (REQ-005) when the app loads (AC1).
- *Authentication* (owner decision 2026-12-08, "API keys scope"): API keys (REQ-003) authenticate
  `/api/v2` requests only. Every other guarded route is session-only: an `Authorization` header there
  is ignored, so a request with an API key and no session cookie gets **401**
  `{ "error": "Not signed in" }` (REQ-005.AC3; proven by AC6 for any `Authorization` header and by
  REQ-003.AC5 for a valid key). A `/api/v2` request authenticated by API key is decided by the
  current role of the key's owner, read on every request, with the same order of checks and responses
  as a session request (owner decision Q6; proven in REQ-003.AC4, whose cases run on the first
  `/api/v2` write, `add_case` of REQ-012, owner decision Q12 A).
- *Order of checks* for a guarded route (owner decision Q3); the first failing check decides the
  response: (1) authentication → **401** (REQ-005.AC2, AC3 for a session; REQ-003.AC2 for an API key);
  (2) role → **403** (AC2); (3) request validation: body size (a body over 1 MB, 1,048,576 bytes →
  **413** `{ "error": "Request body is too large." }`), JSON parsing, body fields and unknown IDs →
  **400** (REQ-030.AC1, AC2); (4) resource state: a completed project (REQ-010.AC3) or a closed run
  (EPIC-C intro *Closed run*) → that state's read-only error. The role is
  checked before the body is read, so a caller without the action gets the AC2 **403** even when the
  body is too large, is not valid JSON, has invalid fields, names an ID that does not exist, or
  targets a read-only item, and so can not learn which IDs exist (for example a Viewer's `add_case`
  for a section ID that does not exist gets 403, not 400 `Field :section_id is not a valid ID.`).
  Proven in REQ-007.AC10 and in each feature REQ's permission AC.
- *Read-only states* bind every role, Admin included (owner decision Q7): a write by a role that has
  the action to a completed project or a closed run gets the read-only error
  that is defined for that state, neither 403 nor a success; a role without the action gets 403 (order of checks).
  The read-only errors are defined in EPIC-B intro *Read-only* and EPIC-C intro *Closed run*;
  the cases are in the REQ that ships each write (owner decision Q12 A): a completed project in
  REQ-011.AC5 (section writes), REQ-012.AC9 (add, update and delete case), REQ-015.AC6 (copy and move), REQ-021.AC7 (run writes) and
  REQ-022.AC8 and REQ-031.AC5 (result writes and `import_junit`); a closed run in
  REQ-021.AC7 (`close_run`), REQ-022.AC7 (`add_result_for_case`,
  `add_results_for_cases`) and REQ-031.AC4 (`import_junit`).
- *UI response to a 403 on a save*: when a save or action that the UI sent returns **403**, the UI
  shows "You do not have permission to do this." as an alert (`role="alert"`,
  `data-testid="forbidden-alert"`) on the same page, keeps the form's field values, and does not
  navigate. (A page rendered before a role change can still show a control the role no longer has;
  acting on it ends here.) Proven in REQ-007.AC11. A 403 on a page's data request is AC5.
- `data-testid`s (NFR-3): forbidden page `forbidden` and its link `forbidden-home-link`; 403 alert
  `forbidden-alert`; header link `nav-admin-users`; Users page root `admin-users`, one
  `admin-users-row` per user.
- AC1 A control for an action the signed-in user's role does not have (a button, link, menu item or
  header navigation link) is not rendered: no element with its `data-testid` is in the DOM (it is not
  hidden by CSS or disabled instead). Until `GET /api/auth/me` has returned, no control that needs an
  action other than `view` is rendered. In this REQ the control is the header link "Users"
  (`nav-admin-users`, to `/admin/users`): rendered for Admin once `GET /api/auth/me` has returned, and
  never rendered for Lead, Tester and Viewer. Each feature REQ's permission AC lists its own controls.
- AC2 A request to a guarded route for an action the caller's role does not have returns **403**
  `{ "error": "You are not allowed to perform this action." }` (the same message for every action) and
  changes nothing. In this REQ: `GET /api/users` (AC8) by a Lead, Tester or Viewer returns this 403
  and no user data.
- AC3 A signed-in user who opens by URL a restricted page whose action their role does not have sees,
  in place of the page's content, "You do not have permission to view this page." in
  `data-testid="forbidden"` and a link "Go to Projects dashboard" (`forbidden-home-link`) to
  `/projects` (owner decision Q4). None of that page's data or controls is rendered, the header is
  shown as on any page, the URL is unchanged, and the page sends none of its data requests. In this
  REQ: a Lead, Tester or Viewer opening `/admin/users` gets the forbidden page and no
  `GET /api/users` request is sent. A signed-out visitor is redirected to Sign in instead
  (REQ-009.AC1).
- AC4 The API reads the caller's role from the user's record on every request: after a user's role
  changes (REQ-007, or a direct change of `users.role`), that user's next request is decided by the new
  role, in every session they have, without signing out (owner decision Q6; for an API key,
  REQ-003.AC4). For example, an Admin changed to Viewer gets the AC2 403 on their next
  `GET /api/users` with the same session cookie, and a Viewer changed to Admin gets **200**.
- AC5 When a request that loads a page's data returns **403**, the UI shows the AC3 forbidden page in
  place of that page's content, with the URL unchanged, and renders none of that page's data. For
  example, an Admin whose role is changed to Lead (AC4) after the app loaded selects the
  still-rendered header link "Users": `GET /api/users` returns 403 and the forbidden page is shown,
  not an empty table, a spinner that does not end, or an error.
- AC6 A request to a guarded route, or to a path under `/api/` that matches no route, with no valid
  authentication gets **401**, never 403 or 404: for example `GET /api/users` with no session cookie
  returns **401** `{ "error": "Not signed in" }` (REQ-005.AC3), also when it carries an
  `Authorization: Basic` header (API keys do not authenticate outside `/api/v2`).
- AC7 `can(role, action)` returns `true` for exactly the 17 ✔ cells of the catalogue and `false` for
  the 7 ✖ cells (4 roles × 6 actions); it returns `false` for a role or an action ID that is not in
  the catalogue.
- AC8 `GET /api/users` by an Admin returns **200** `{ "users": [ { "id", "name", "email", "role" } ] }`
  with one entry per user, ordered by `id` ascending, with the value types and values of REQ-001.AC3;
  no entry contains a password hash, an API key or its hash, or lockout state (NFR-5).
- AC9 An Admin who opens `/admin/users` (header link "Users") sees the Users page (`admin-users`) with
  one row (`admin-users-row`) per user showing name, email and role, in the AC8 order.
- AC10 Every route registered under `/api/` other than the unguarded routes declares exactly one
  action ID of the catalogue, and the unguarded routes declare none. An L3 test lists every route
  registered in the app and fails when a route under `/api/` is not an unguarded route and declares no
  action ID, declares more than one, or declares an ID that is not in the catalogue. A second L3 test,
  driven by the registry, sends to every guarded route one request as each role for which
  `can(role, <that route's action>)` is `false` (with a valid session, every path parameter set to
  `1` and no body) and fails unless each gets the AC2 **403**; a route registered with an action but
  served without the guard fails this test. In this REQ the registry holds `GET /api/users` →
  `manage_projects_users`, so the sweep sends 3 requests (Lead, Tester, Viewer).
- Depends on: REQ-001, REQ-005 (sessions, `GET /api/auth/me`) · Out of scope: creating users and
  changing roles (REQ-007), per-project roles, custom roles, ownership or assignee rules,
  impersonation, an audit log of refused requests, re-reading the role after a 403.

### REQ-003 API keys
- AC1 Users generate a personal API key; API accepts `Authorization: Basic base64(email:apikey)`.
- AC2 Missing/invalid credentials → **401** with JSON error body.
- AC3 Permissions: every role (Admin, Lead, Tester, Viewer) generates their own API key, per REQ-002
  `own_api_key`; no control or endpoint generates or shows another user's key.
- AC4 A `/api/v2` request authenticated by API key is decided by the key owner's current role, read on
  every request, with the same order of checks and responses as a session request (REQ-002 intro
  "Authentication" and "Order of checks"; owner decision Q6, 2026-12-08): for example a Viewer's key
  gets the REQ-002.AC2 **403** on `add_case`, also for a section ID that does not exist; after the
  owner's role changes to Tester (REQ-007), the next request with the same key is decided by Tester,
  without a new key. AC4's cases run on the first `/api/v2` write, `add_case` (REQ-012), with the role
  changed by REQ-007 (owner decision Q12 A, 2026-12-08).
- AC5 API keys authenticate `/api/v2` requests only (owner decision 2026-12-08): a request with a
  valid key and no session cookie to a session-only endpoint (for example `GET /api/users`,
  `POST /api/users`) returns **401** `{ "error": "Not signed in" }` and no data, whatever the owner's
  role, Admin included.
- AC6 A user whose email is locked by the sign-in lockout (REQ-004) can still call `/api/v2` with that
  user's API key, and a `/api/v2` request rejected for bad API-key credentials (AC2) does not change
  the email's failure count or lock. These cases ref REQ-004.AC6 (owner decision 2026-12-08).
- Depends on: REQ-007 (role change, for AC4), REQ-012 (`add_case`, the first `/api/v2` write, for
  AC4 and AC6), REQ-004 (lockout, for AC6).

### REQ-004 Sign-in lockout
Password guessing is slowed by locking an email after repeated failed sign-ins, without revealing
which emails have accounts. Rules:
- A *failure* is a failed sign-in as defined in REQ-001 (validation errors, REQ-001.AC8 and AC9, are
  not failures). Failures are counted per normalised email (REQ-001), whether or not an account
  exists, across all browsers, devices and IP addresses, with no time window.
- States per normalised email: `unlocked(n)` with n = 0–4 → `locked(until t5 + 900,000 ms)`, where t5
  is the time of the 5th failure (AC3) → `unlocked(0)`. A successful sign-in moves `unlocked(n)` to
  `unlocked(0)`. While locked, attempts do not change the state.
- Times are read from an injectable clock (TP §6.3).
- AC1 Each failure adds 1 to the failure count of its normalised email, from any browser, device or IP
  address and with no time window (4 failures one day and 1 the next make 5).
- AC2 A successful sign-in resets the count of that email to 0 (4 failures, a success, then 4 more
  failures leave the email unlocked).
- AC3 The 5th failure since the count was last 0 (only a successful sign-in or the end of a lock sets
  it to 0; 400, 413, 429 and 5xx responses neither add to it nor reset it) gets the normal failed
  sign-in response (REQ-001.AC4, AC5) and locks that email until t5 + 900,000 ms, where t5 is the
  injected-clock time read at that attempt's lock check (REQ-001 check 6): an attempt whose lock check
  reads t5 + 899,999 ms is locked (429); one that reads t5 + 900,000 ms is not locked, and the count is
  0 before that attempt is counted.
- AC4 While an email is locked, every sign-in attempt for it, including one with the correct
  password, is rejected: the UI shows "Too many failed attempts. Try again in 15 minutes." as an alert
  (`role="alert"`, `data-testid="signin-alert"`) above the form, using the UI's own text (not the
  response body), the email field keeps its value and the password field is cleared, as for
  REQ-001.AC4; the API returns **429**
  `{ "error": "Too many failed attempts. Try again in 15 minutes." }` with no `Retry-After` header.
  The message does not change with the time left, and these attempts are not counted and do not extend
  the lock.
- AC5 An email that matches no account is counted and locked by the same rules, so the responses after
  0–4 failures (401) and while locked (429) have the same status, body and headers (apart from
  `Date`) as for an existing account.
- AC6 The lock applies to password sign-in only: while a user's email is locked, `/api/v2` requests
  with that user's API key (REQ-003) and the user's existing sessions (REQ-005) keep working. A
  `/api/v2` request rejected for bad API-key credentials (REQ-003.AC2) is not a failure and does not
  change the count or the lock. AC6's API-key clause is proven by REQ-003's cases (refs REQ-004.AC6);
  REQ-004's cases prove the session clause (owner decision 2026-12-08).
- AC7 Field validation runs before the lock check (REQ-001 order of checks): a sign-in request for a
  locked email with an empty or over-length field gets the REQ-001 **400** validation response (for
  example an empty password returns **400** `{ "error": "Field :password is required." }`), not 429.
- AC8 Attempts for the same normalised email are decided one at a time: the lock check, the password
  check and the count update for one attempt finish before the next attempt's lock check begins. Of N
  wrong-password requests for an email in `unlocked(0)` that arrive at the same time, exactly 5 get
  **401** and N − 5 get **429**, and the email is locked from the 5th failure.
- AC9 The failure count and the lock end time are stored in the database (owner decision 2026-12-08):
  after the server restarts, an email in `locked(until T)` is still locked until T, and an email in
  `unlocked(n)` keeps n. If the count update for a failure cannot be stored, the response is **500**
  (not 401) and the state is unchanged. If the reset of a successful sign-in cannot be stored, the
  response is **500**, no session is created, and the state is unchanged (the reset runs in the same
  transaction as the session creation, REQ-005 intro "Session at sign-in").
- Depends on: REQ-001; built before REQ-005 (owner decision 2026-12-08, build order REQ-004 then
  REQ-005): AC6's session clause runs on the session check shipped with REQ-002 until REQ-005 replaces
  it · Out of scope: admin unlock, per-IP rate limiting.

### REQ-005 Sessions
A successful sign-in (REQ-001) starts a session that lasts 8 hours from sign-in; every
session-authenticated endpoint needs a live session. Which pages need a session, the redirect to
Sign in and the return target are REQ-009, and keeping and restoring a form whose save was rejected
is REQ-008 (owner decisions 2026-12-08, both split from this REQ). Rules:
- *Lifetime* is absolute: activity does not extend it. A session's *sign-in time* is the moment it was
  created. The server reads the time from an injectable clock when it checks the session (TP §6.3). A
  session is *live* while that time is before sign-in time + 8 h (28,800,000 ms) and *expired* from
  then on, until it is *ended* (by a later successful sign-in that carried it, AC6, or by sign-out,
  REQ-006). An ended session is never live again. Expired sessions are kept and never purged in v1
  (owner decision 2026-12-08), so their token gets "Session expired" (AC2) until the session is ended.
- *Session-authenticated endpoints*: every `/api/` endpoint except `POST /api/auth/login` and
  `GET /api/health`. `GET /api/health` is public: it answers **200** to a signed-out caller, as to a
  signed-in one (owner decision 2026-12-08, "GET /api/health auth"; REQ-002 unguarded routes). On
  `/api/v2`, a request that carries an `Authorization` header is authenticated by API key instead
  (REQ-003). On every other endpoint an `Authorization` header is ignored, so a request with an API
  key and no session cookie gets **401** `{ "error": "Not signed in" }` (AC3; REQ-002 intro
  "Authentication", owner decision 2026-12-08).
  `GET /api/auth/me` returns **200** `{ "user": { "id", "name", "email", "role" } }` for a live session,
  with the same value types and values as REQ-001.AC3, and the AC2 or AC3 **401** otherwise (AC9).
  The UI decides at app load whether the user is signed in from this request (REQ-009.AC1, AC9).
  `POST /api/auth/logout` (REQ-006) is session-authenticated too: with an expired session it gets the
  AC2 **401** "Session expired" and the session stays expired, not ended (owner decision 2026-12-08,
  "logout with an expired session"); it is ended only by a later successful sign-in that carries it
  (AC6). Proof: the logout clauses here and in AC8 are proven by REQ-006's cases (refs REQ-005.AC2,
  AC3, AC8), because REQ-006 ships the route (as REQ-002 owner decisions Q11 A, Q12 A: cases go in the
  REQ that ships the request): an expired session gets the AC2 **401** and is still expired afterwards;
  no cookie, an unknown cookie or an ended session's cookie gets the AC3 **401**;
  `Content-Length: 1048577` gets the 401 with `Connection: close` (AC8 (b)).
- *Carried session*: the session a request carries is the one whose token is the value of the request's
  `tcm_session` cookie. When the `Cookie` header holds more than one `tcm_session`, the first one wins:
  only the first is read, for authentication (AC1–AC3, AC9) and as the carried session at sign-in
  (AC5–AC7); the others are ignored, never ended and never authenticate the request (owner decision
  2026-12-08, "two tcm_session cookies"). Accepted v1 risk: while a planted `tcm_session` (for example
  one set for a parent domain, or by another local app on `localhost`) is sent first, the user cannot
  stay signed in (sign-in succeeds, the next request gets "Not signed in"), or acts as the planted live
  session until their next sign-in ends it (AC6).
- *HTTPS*: Express `trust proxy` is off in v1 (the Express default; v1 runs with no reverse proxy,
  bindings §9), so `req.secure` is true exactly when TLS terminates at the app itself; an
  `X-Forwarded-Proto` header does not make a request HTTPS (AC4).
- *Refused request body*: NFR-6 (owner decision 2026-12-08); for a 401 it is AC8.
- *Session at sign-in*: the rules for a sign-in request that already carries a session cookie
  (AC5–AC7) came from REQ-001 by owner decision Q3, 2026-12-07. Ending the carried session and
  creating the new one run in one database transaction: if either step fails, neither takes effect
  and the response is not 200 (AC7).
- AC1 A request whose session check reads the injected clock before sign-in time + 8 h (28,800,000 ms)
  is authenticated; one at or after it is not, whatever activity happened in between (for example
  sign-in time + 28,799,999 ms is authenticated, + 28,800,000 ms is not).
- AC2 When a session has expired and has not been ended, a session-authenticated API request with its
  cookie returns **401** `{ "error": "Session expired" }` and no data, and changes nothing (no stored
  data is created, changed or deleted; the route's handler does not run). (What the UI does with this
  401 is REQ-009.AC2.)
- AC3 A session-authenticated API request with no session cookie, or with a cookie that matches no
  session, or matches an ended session (signed out, REQ-006, or ended by AC6), returns **401**
  `{ "error": "Not signed in" }` and no data, and changes nothing (no stored data is created, changed
  or deleted; the route's handler does not run).
- AC4 The session cookie is named `tcm_session`; it is `HttpOnly`, `SameSite=Lax` and `Path=/`; it has
  no `Expires` or `Max-Age` attribute (a browser-session cookie: the server alone enforces the 8 hours,
  and a browser that drops the cookie on close ends the session early, owner decision 2026-12-08); it
  is `Secure` when the sign-in request reached the app over HTTPS (Express `req.secure`, intro
  "HTTPS") and not `Secure` over plain HTTP, including a plain-HTTP request with
  `X-Forwarded-Proto: https`.
- AC5 A session token that a successful sign-in request (REQ-001) carried and that matched no session
  at all (an unknown token, for example one planted by an attacker before sign-in) is still not signed
  in afterwards: a later request with it returns **401** `{ "error": "Not signed in" }` (AC3).
- AC6 If a sign-in request carries the cookie of a session that has not been ended (live or expired;
  the same or another user, for example from a second tab), a successful sign-in ends that session: a
  later request with the old token returns **401** `{ "error": "Not signed in" }` (AC3).
- AC7 If a sign-in request carries the cookie of a session that has not been ended and gets any
  response other than **200** (for example 400, 401, 413 or 429, REQ-001, REQ-004.AC4, or a 5xx,
  including a failed sign-in transaction), that session is unchanged: a later request with its token
  is authenticated while the session is live, and gets "Session expired" (AC2) once it has expired.
- AC8 A session-authenticated request answered with **401** (AC2, AC3), `GET /api/auth/me` and
  `POST /api/auth/logout` included, follows NFR-6 (owner decision 2026-12-08), with the body size
  classes defined there: (a) `Content-Length: 1048576` (or less) with the body sent in full gets the
  401 with the connection kept open, so a second request on the same connection is answered;
  (b) `Content-Length: 1048577` (or more) gets the 401 with `Connection: close` without the server
  waiting for any body byte, and the server then closes the connection; (c) a chunked body gets the
  401 with `Connection: close` once more than 1,048,576 bytes of decoded body (chunk data only) have
  been received, and the server then closes the connection, while a chunked body that ends at
  1,048,576 bytes or fewer is answered as in (a).
- AC9 `GET /api/auth/me` with the cookie of a live session returns **200**
  `{ "user": { "id", "name", "email", "role" } }` for that session's user, with the value types and
  values of REQ-001.AC3 (`id` an integer, `role` one of "Admin", "Lead", "Tester", "Viewer", `email`
  the stored email) and no password hash or session token (NFR-5); with an expired session it returns
  the AC2 **401**, and with no cookie, an unknown cookie or an ended session's cookie the AC3 **401**
  (owner decision 2026-12-08). `name`, `email` and `role` are read from the user's record when the
  request is checked, not from the session (REQ-002.AC4): after the user's role changes, the next
  `GET /api/auth/me` with the same cookie returns the new role.
- Depends on: REQ-001; REQ-004, built first (owner decision 2026-12-08, build order REQ-004 then
  REQ-005; used by AC7's 429 case) · Out of scope: idle timeout, "remember me", listing or ending
  other sessions, a warning before expiry, purging expired sessions (owner decision 2026-12-08: no
  purge in v1), protected pages and the return target (REQ-009), keeping unsaved work (REQ-008),
  protection against a planted `tcm_session` (the accepted v1 risk in intro "Carried session"; the
  hardening step for the first HTTPS deployment on a real host is the `__Host-` cookie prefix,
  `__Host-tcm_session`, which reopens the cookie name of AC4; owner decision 2026-12-08).

### REQ-006 Sign out
A signed-in user (PER-001 to PER-004, every role) ends their current session from the header.
Sign-out ends this session only; the user's other sessions (other browsers or devices) stay signed
in. Sign out is shown in the header to every signed-in user and not on the Sign in page;
`POST /api/auth/logout` needs no action ID (REQ-002 registry, unguarded route) and is
session-authenticated (REQ-005 intro). Owner decisions 2026-12-09 (REQ-006 ticket) are marked below.
- AC1 Selecting the "Sign out" button (`data-testid="sign-out"`) in the header sends
  `POST /api/auth/logout`. There is no confirmation dialog; the button can be reached and operated
  by keyboard (NFR-2); it is disabled while the request is in flight (a double click sends one
  request); unsaved work on the page is discarded without a prompt (REQ-008 covers rejected saves
  only).
- AC2 `POST /api/auth/logout` with a live session ends the carried session (REQ-005 intro "Carried
  session": when the `Cookie` header holds several `tcm_session` values, only the first is ended and
  the others are ignored). A later request with that token returns **401**
  `{ "error": "Not signed in" }` (API, REQ-005.AC3) or, for a page, redirects to Sign in
  (REQ-009.AC1); a second `POST /api/auth/logout` with that token returns the same 401.
- AC3 When `POST /api/auth/logout` returns **204**, or **401** of either body (REQ-005.AC2, AC3),
  the UI goes to `/signin` with no `returnTo` and no `reason`: the Sign in form is empty and no
  notice is shown. REQ-009.AC7 does not apply to the sign-out request (owner decision 2026-12-09,
  Q1 A).
- AC4 Signing out in one browser leaves the same user's session in another browser signed in: its
  next request is authenticated.
- AC5 After signing out, pressing Back in Google Chrome or WebKit (NFR-4) to a protected page leads
  to Sign in as REQ-009.AC1 defines: `/signin?returnTo=<the page left>`, with no `reason=expired`
  (the return target is only a path, REQ-009.AC4 validates it, and the next user's own role rules
  apply on it; owner decision 2026-12-09, Q5 A). A brief paint of the cached page before Sign in
  replaces it is accepted: once the Sign in form (`data-testid="signin-form"`) is visible, the page
  contains no project names and no user name, and no request carrying the old cookie has returned
  data. Every document the web server returns (the Vite server in dev and preview, `apps/web`),
  except `/signin`, is served with `Cache-Control: no-store`, including `/` and a path that
  matches no page route; a Vite middleware sets it, because Vite's `server.headers` would also
  cover `/signin` (owner decisions 2026-12-09, Q4 A, "no-store scope", Q7 A). It is proven by an L2
  test that starts the Vite server in-process, checks the header on each such path and its absence
  on `/signin`; the case is in REQ-006's cases file (refs REQ-006.AC5) and is automated in
  REQ-009's build (TP §2.10).
- AC6 Every `POST /api/auth/logout` response with status **204** or **401** carries exactly one
  `Set-Cookie` for `tcm_session` with an empty value, `Path=/`, `HttpOnly`, `SameSite=Lax`,
  `Expires=Thu, 01 Jan 1970 00:00:00 GMT` (`Max-Age=0` allowed in addition), and `Secure` exactly
  when the request reached the app over HTTPS (REQ-005.AC4, intro "HTTPS"). The 204 has no body; a
  401 has the REQ-005.AC2 or AC3 body, and with an expired session the session stays expired, not
  ended (owner decision 2026-12-09, Q2 B, narrowed to 204 and 401 by Q6 A). A response with any other
  status sets no cookie.
- AC7 If `POST /api/auth/logout` returns any status other than 204 or 401, the session is not ended
  (ending it is the request's only write; if it fails nothing changes), and the user stays on the
  page, which shows "Sign out failed. Try again." (`role="alert"`, `data-testid="sign-out-error"`);
  the button is enabled again. If no response arrives within 15 seconds, the UI shows the same alert
  and ignores any later response to that request, including a 204 or 401 (no navigation, no
  notice to other tabs); the session may have ended, and the next Sign out gets 204 or 401 and
  follows AC3 (owner decision 2026-12-09, Q1 A).
- AC8 When a sign-out completes in a tab (AC3), the tab notifies the user's other open tabs in the
  same browser profile as REQ-009's intro "Auth notice" defines; each other tab then follows
  REQ-009.AC8 (a tab that shows a page goes to `/signin` with no return target) or REQ-009.AC11 (a
  tab on Sign in keeps its URL) (owner decisions 2026-12-09: Q3 A, REQ-006 ships the notice and holds
  its cases, REQ-009 provides the listener; REQ-009 review-2 F11, option C).
- Depends on: REQ-001, REQ-002, REQ-005, REQ-009 (built first: redirect, used by AC2 and AC5; AC8
  listener) · Out of scope: signing out of all devices, listing or ending other sessions (REQ-005).

### REQ-007 User management
An Admin (PER-001) adds users and changes their roles on the Users page (`/admin/users`,
REQ-002.AC9), so each team member can sign in (REQ-001) with the right role (owner decision Q2,
2026-12-08). Users are never deleted or deactivated in v1. An Admin can change their own role while
another Admin exists; their next request is decided by the new role (REQ-002.AC4). Fields of a new
user (trimming, chars and the normalised email as in the REQ-001 intro; the UI and the API use the
same validator in `packages/core`):
- Name: required; trimmed; 1–80 chars after trimming; not unique.
- Email: required; trimmed; 1–254 chars after trimming; no format check (as REQ-001).
- Role: required; exactly one of "Admin", "Lead", "Tester", "Viewer" (REQ-002).
- Initial password: required; not trimmed; 12–128 chars; stored per NFR-5. The Admin gives it to the
  user outside the app.
- Stored email (carried in from REQ-001): every place that creates users (the seed and this REQ) stores
  the normalised email, and a unique index on the stored email rejects a duplicate, so each normalised
  email belongs to at most one user (REQ-001 intro "Stored email").

API (session-only, REQ-005; outside `/api/v2`, so an API key does not authenticate them, REQ-002
intro "Authentication", REQ-003.AC5): `POST /api/users` with JSON
`{ "name", "email", "role", "password" }`, and `PATCH /api/users/{id}` with JSON `{ "role" }`, both
guarded by `manage_projects_users`. After the REQ-002 checks (401, then 403; REQ-002 intro "Order of
checks"), checks run in this order and the first failing one decides the response: body size (over
1 MB → **413** `{ "error": "Request body is too large." }`, REQ-002 intro); body is a JSON object (`{ "error": "Request body must be a JSON object." }`); for POST: name
required, name too long, email required, email too long, role, password required, password too short,
password too long, duplicate email; for PATCH: id, role, last Admin. A missing, `null` or non-string
field is treated as empty (as REQ-001.AC13). API messages, each in **400** `{ "error": "<message>" }`:
"Field :name is required.", "Field :name is too long.", "Field :email is required.", "Field :email is
too long.", "Field :role must be one of Admin, Lead, Tester, Viewer.", "Field :password is required.",
"Field :password is too short.", "Field :password is too long.", "Email is already in use.",
"Field :id is not a valid ID.", "The last Admin can not be demoted."

Form: on the Users page, the button "Add user" (`users-add`) opens a form with the labelled inputs
"Name", "Email", "Role" (a select with no default) and "Password" (`user-form-name`,
`user-form-email`, `user-form-role`, `user-form-password`), the button "Add user" (`user-form-submit`),
field messages `user-form-<field>-error` linked by `aria-describedby`, and the alert
`user-form-alert` (NFR-2, NFR-3). Each `admin-users-row` has a role select (`user-role-select`) and a
button "Save role" (`user-role-save`). UI field messages: "Name is required", "Name must be at most
80 characters", "Email is required", "Email must be at most 254 characters", "Role is required",
"Password is required", "Password must be at least 12 characters", "Password must be at most 128
characters".
- AC1 An Admin who submits Add user with valid fields creates the user: `POST /api/users` returns
  **201** `{ "user": { "id", "name", "email", "role" } }` with the value types of REQ-001.AC3 and no
  password hash (NFR-5), and the Users page shows a new row for the user.
- AC2 A user created by AC1 can sign in (REQ-001) with the email and the initial password, and
  `GET /api/auth/me` returns the role the Admin chose.
- AC3 The stored email is the normalised email: an Admin who submits `" New.User@Example.com "` gets
  `"email": "new.user@example.com"` in the AC1 response and in `GET /api/users` (REQ-002.AC8).
- AC4 A new user whose normalised email equals an existing user's stored email (for example
  `" LEAD@example.com "` when `lead@example.com` exists) is rejected: the API returns **400**
  `{ "error": "Email is already in use." }` and creates no user; the UI shows "Email is already in
  use." as the alert (`role="alert"`, `user-form-alert`) and keeps the field values.
- AC5 Submitting Add user with an empty, over-length or (password) too-short field, or with no role, is
  a validation error: the UI shows that field's message under the field for every invalid field and
  sends no request; the API returns only the **400** body of the first failing check in the order
  above (for example an empty name with an empty email returns `{ "error": "Field :name is required." }`).
- AC6 An Admin who picks a different role in a row and selects "Save role" changes that user's role:
  `PATCH /api/users/{id}` returns **200** `{ "user": { "id", "name", "email", "role" } }` with the new
  role, the row shows it, and that user's next request is decided by it (REQ-002.AC4). Saving the
  user's current role returns **200** and changes nothing.
- AC7 A role change that would leave no user with the role Admin (changing the only Admin, including
  an Admin changing themselves, to Lead, Tester or Viewer) is rejected: the API returns **400**
  `{ "error": "The last Admin can not be demoted." }`, the role is unchanged, and the UI shows the
  message as an alert (`role="alert"`) on the Users page. The check and the change run in one database
  transaction, so two Admins who demote each other at the same moment leave at least one Admin.
- AC8 `PATCH /api/users/{id}` with an `id` that is not the id of a user (unknown, not a positive
  integer) returns **400** `{ "error": "Field :id is not a valid ID." }`; with a `role` that is not one
  of the four roles it returns **400** `{ "error": "Field :role must be one of Admin, Lead, Tester,
  Viewer." }`; neither changes any user.
- AC9 Permissions: "Add user", the role selects and "Save role" are not rendered for Lead, Tester and
  Viewer (they get the REQ-002.AC3 forbidden page on `/admin/users`), and `POST /api/users` and
  `PATCH /api/users/{id}` return 403 for them, per REQ-002 `manage_projects_users` (REQ-002.AC1, AC2,
  AC3).
- AC10 A Lead, Tester or Viewer gets the REQ-002.AC2 **403** from `POST /api/users` and
  `PATCH /api/users/{id}` before any check of the body or the id, and no user is created or changed
  (REQ-002 intro "Order of checks", owner decision Q11 A): also when the body is over 1 MB, is not
  valid JSON, is not a JSON object, has a missing or invalid field, repeats an existing email, or the
  id is not a user's. For example a Viewer's `PATCH /api/users/999999` with `{ "role": "Admin" }` gets
  403, not 400 `{ "error": "Field :id is not a valid ID." }`.
- AC11 When "Add user" or "Save role" returns **403** (for example the Admin's role was changed to
  Lead in another session after the Users page loaded, REQ-002.AC4), the UI shows "You do not have
  permission to do this." as an alert (`role="alert"`, `data-testid="forbidden-alert"`) on the Users
  page, keeps the Add user form's field values and the row's selected role, and does not navigate
  (REQ-002 intro "UI response to a 403 on a save", owner decision Q11 A).
- Depends on: REQ-001, REQ-002, REQ-005 · Out of scope: deleting or deactivating a user, editing a
  user's name or email, changing or resetting a password, admin unlock of a locked email (REQ-004),
  a history of role changes.

### REQ-008 Restore unsaved work after re-sign-in
A user (PER-001 to PER-004) whose save is rejected because their session ended does not lose the form
they were filling in: the UI keeps it in the tab and restores it after they sign in again (owner
decisions Q2, 2026-12-07, and 2026-12-08: split from REQ-005, built after the first create or edit
form exists; any 401 on a save keeps the work). Rules:
- *Unsaved work*: the field values of the create or edit form open when a save returns **401**,
  either `{ "error": "Session expired" }` (REQ-005.AC2) or `{ "error": "Not signed in" }`
  (REQ-005.AC3; for example after a sign-out or a sign-in in another tab). Forms: Add user and the row
  role select (REQ-007), the Case editor including Steps-template steps (REQ-012), Add run including
  its case selection (REQ-021), a result in the Test execution panel (REQ-022), and every other create
  or edit form of the app.
- It is kept in the browser only, in the `sessionStorage` of that tab, keyed by user id and page path
  (pathname + search); it is never sent to the server except by the user's own later save. It is
  deleted when it is restored, when a different user signs in in that tab (AC3), or when the tab is
  closed. It is not restored in another tab or browser.
- AC1 When a save returns **401** (either body above), the UI keeps the unsaved work in the tab's
  `sessionStorage` and redirects to Sign in with that page as the return target (REQ-009.AC7, with
  `&reason=expired` for "Session expired", REQ-009.AC2); nothing from the rejected save is stored on
  the server.
- AC2 When the same user signs in again in that tab and next opens that page in that tab, by the
  return target or by navigation, the form shows the kept values with the notice "Unsaved changes
  restored. Save to keep them." (`role="status"`, `data-testid="unsaved-restored"`); they are not
  saved until the user saves.
- AC3 When a different user signs in in that tab, the kept unsaved work is deleted and not shown.
- Depends on: REQ-005; REQ-009 (redirect with the return target); the first REQ that ships a create or edit form (REQ-007 Add user, or REQ-012
  Case editor if it is built first; owner decision 2026-12-08) · Out of scope: restoring unsaved work
  after the tab is closed or in another tab or browser, saving it automatically, keeping work when a
  save gets any status other than 401 (a 403 keeps the form values on the page, REQ-002 intro "UI
  response to a 403 on a save").

### REQ-009 Protected pages and return target
A visitor without a live session (REQ-005) who opens any page other than Sign in is sent to Sign in,
and after signing in lands on the page they asked for, never on another site; a signed-in user's open
tabs follow a sign-in, a sign-out or an expired session (owner decision 2026-12-08: split from
REQ-005, which keeps the server's session rules). Rules:
- *Page routes*: the page-route patterns are one list exported from `packages/core` (`PAGE_ROUTES`):
  today `/signin`, `/projects` and `/admin/users`; each feature REQ adds its own pattern to that list
  only. `apps/web/src/routes.tsx` is built from `PAGE_ROUTES` and the return-target validator reads it.
  One core function decides whether a pathname *matches a page route*: the validator calls it, and the
  app shell calls it before it renders any route (React Router has no setting that rejects a
  trailing slash, so the router alone does not enforce this rule). The matcher takes the pathname as
  `URL.pathname` gives it (still percent-encoded). Matching is case-sensitive; a trailing slash
  matches only a pattern written with it (`/projects/` does not match `/projects`); a `:param`
  segment matches one or more characters other than `/`, so `/projects/abc`, `/projects/a%20b` and
  `/projects/a%2Fb` (five characters, none of them `/`) match `/projects/:id` and `/projects//` does
  not (whether that ID exists is the page's own rule). A
  path that does not match by this rule is treated as matching no page route, even if the router
  library would render it (`/Projects`, `/projects/`, `/SignIn/`). `/` (with any search or hash) redirects to
  exactly `/projects` before any other rule applies; the REQ-009 build removes the `HomePage` at `/` and retires
  `HomePage.test.tsx` (owner decision 2026-12-09). There is no not-found page: a signed-in user who
  opens a path that matches no page route is redirected to `/projects` with no message; a visitor
  without a live session is redirected to Sign in as from any page (AC1), and that return target is
  not valid (AC4).
- *Sign in URL*: every redirect to Sign in except the one in AC8 (a 401 after an Auth notice) goes to
  `/signin?returnTo=<T>`, where `<T>` is the `encodeURIComponent` of the page's pathname + search +
  hash (for example `/signin?returnTo=%2Fadmin%2Fusers`); when the cause was a 401 "Session expired"
  (REQ-005.AC2) the URL ends with `&reason=expired` (AC2). The AC8 redirect goes to `/signin` with no
  return target. Sign in shows the expired notice exactly when its URL has `reason=expired`, also
  after a reload; any other `reason` value is ignored. An unsuccessful sign-in leaves the Sign in URL
  unchanged (AC6).
- *Return target*: the `returnTo` value as read by `URLSearchParams` (decoded once). It is *valid*
  only if all of these hold: (a) it starts with `/`; (b) it contains no ASCII control character
  (U+0000–U+001F, U+007F) and no backslash `\`; (c) `new URL(value, location.origin)` has the app's
  origin; (d) that URL's pathname is not `/api` or under `/api/`, is not `/signin`, and matches a page
  route (rule "Page routes"). After sign-in the UI navigates to that URL's pathname + search + hash.
  The validator is a pure function in `packages/core`. The target page's own rules still apply after
  sign-in (for example a Viewer returned to an Admin page sees the forbidden page, REQ-002.AC3).
- *Auth notice*: tabs of the same browser profile share sign-in and sign-out on
  `new BroadcastChannel('tcm-auth')`. The message is `{ "type": "signin" }`, sent by the Sign in page
  when `POST /api/auth/login` returns 200 (REQ-001), before it navigates, or `{ "type": "signout" }`,
  sent as REQ-006.AC8 defines. The tab that sends a message does not react to it. Any other message on
  the channel is ignored. A tab that receives a message sends `GET /api/auth/me` (a *re-check*; AC8,
  AC10, AC11). A request a tab starts between the other tab's sign-in and the notice arriving is
  decided by the new session; that window is accepted.
- *Known user* of a tab: the user from the last 200 of `GET /api/auth/me` or of
  `POST /api/auth/login` received in that tab (the app takes the user from the login response and
  sends no `GET /api/auth/me` after it). The tab keeps the known user's `id` in memory while an AC9
  alert replaces the page. A 401 from any request in that tab, a navigation of that tab to Sign in by
  AC7 or AC8, and a sign-out in that tab (REQ-006.AC3) clear the known user.
- *History*: every navigation or redirect that this REQ makes (AC1, AC2, AC3, AC4, AC5, AC7, AC8,
  AC10, AC11) replaces the current history entry (`navigate(..., { replace: true })`), so Back from
  the landing page does not return to Sign in.
- AC1 A visitor without a live session (PER-005, or PER-001 to PER-004 whose session expired or was
  ended, REQ-005) who opens or reloads by URL any page other than Sign in is redirected to the Sign in
  URL with that page as the return target (for example `/admin/users` →
  `/signin?returnTo=%2Fadmin%2Fusers`). Until the tab has a known user, no page route renders
  its content or sends its own data requests, and the header shows no user name and no role-based
  controls; after the redirect no protected content (project names, user name) has been rendered.
- AC2 When a page load (AC1) or a UI request (AC7) gets **401** `{ "error": "Session expired" }`
  (REQ-005.AC2), the UI goes to the Sign in URL with `&reason=expired`, and Sign in shows "Your
  session has expired. Please sign in again." (`data-testid="signin-expired"`, `role="status"`).
- AC3 After signing in (REQ-001) with a valid return target, the user lands on that page, including
  its query string and hash (for example `returnTo=%2Fprojects%3Fx%3D1%23top` lands on
  `/projects?x=1#top`).
- AC4 After signing in with a return target that is not valid, the user lands on the Projects
  dashboard (`/projects`, REQ-001 intro). Examples, as decoded once: `https://evil.example`,
  `//evil.example` (also when sent as `%2F%2Fevil.example`), `/\evil.example`, `/<TAB>/evil.example`
  (sent as `%2F%09%2Fevil.example`), ` //evil.example` (leading space), `/%5Cevil.example` (sent as
  `%2F%255Cevil.example`), `javascript:alert(1)`, `/api/v2/get_projects`, `/signin`, `/nope` (no page
  route), and an empty value.
- AC5 A signed-in user (PER-001 to PER-004, live session) who opens the Sign in page by URL, with or
  without a return target, is redirected to the Projects dashboard (`/projects`, REQ-001 intro) and no
  Sign in form is shown (owner decision 2026-12-07; to switch accounts the user signs out first,
  REQ-006).
- AC6 After an unsuccessful sign-in on a Sign in URL with a return target (a failed sign-in,
  REQ-001.AC4; a validation error, REQ-001.AC8, AC9, AC18; a locked response, REQ-004.AC4; or the
  REQ-001.AC16 error), the URL keeps its `returnTo` and `reason` unchanged, and the next successful
  sign-in follows AC3 or AC4 (owner decision 2026-12-08).
- AC7 After a page is shown, when a session-authenticated request the UI sends (a page's data
  request, including one made by in-app navigation without a reload, or a save) returns **401**, the
  UI navigates to the Sign in URL with the page the user is on at that moment as the return target
  (with `&reason=expired` for "Session expired", AC2) and renders none of that page's protected
  content. Only the first 401 navigates; a 401 that arrives after it, or for a page the user has
  already left, is ignored. Once a tab has navigated to Sign in by AC7 or AC8, the response to a request
  sent before that navigation, and the result of an AC8 re-check begun before it, are ignored; the tab
  then follows AC10 and AC11 (a save's 401 and an AC8 re-check 401 that race give the AC7 URL or the
  AC8 URL, whichever navigated first, and no second navigation). A request sent after a later sign-in
  in that tab follows AC7 again. AC7 does not apply to `POST /api/auth/login` (REQ-001), to
  `POST /api/auth/logout` (REQ-006.AC3) or to the `GET /api/auth/me` re-checks (AC8 to AC11). A 401
  whose body is not exactly `{ "error": "Session expired" }` is treated as "Not signed in": no
  `reason`, no notice. A save rejected this way keeps its unsaved work (REQ-008.AC1).
- AC8 When a tab that shows a page (its *shown user* is the tab's known user) receives an Auth
  notice, its re-check decides: **200** with a user `id` that differs from the shown user: the tab navigates to `/projects` and shows that user's name
  (REQ-001.AC2) and role-based controls (REQ-002.AC1); **200** with the same `id`: the tab stays on
  its page; **401** (either body): the tab navigates to `/signin` with no return target (owner
  decision 2026-12-08). A failed re-check follows AC9.
- AC9 When `GET /api/auth/me` returns any status other than **200** or **401**, or gives no response
  within 15 seconds, at app load, on a re-check of a tab that shows a page (AC8), or on Retry, the
  tab removes the page's content, shows "Something went wrong. Try again." as an alert
  (`role="alert"`, `data-testid="app-load-error"`) with a button "Retry" (`app-load-retry`), and does
  not redirect to Sign in (owner decision 2026-12-08). AC9 does not apply on the Sign in page (AC10).
  Retry sends `GET /api/auth/me` again: from an alert raised at app load its result follows AC1
  (**200** shows the page; **401** goes to the Sign in URL, AC2); from an alert raised by an AC8
  re-check its result follows AC8 (**200** with a different `id` → `/projects`; **200** with the same
  `id` → the page is shown again; **401** → `/signin` with no return target); a Retry that fails
  shows the alert again. A `GET /api/auth/me` with no response within 15 seconds is aborted at 15
  seconds (as REQ-001.AC17) and any later response is ignored; a request that fails with no status
  (network error) counts as no response and is handled at once. When a tab sends a new
  `GET /api/auth/me` (Retry, a re-check, or a notice treated as Retry), the result of any earlier one
  still pending is ignored. AC10 and AC11 use this rule.
- AC10 When the Sign in page loads, it sends `GET /api/auth/me`. While that request is pending, Sign
  in shows neither the form nor an alert. **200** follows AC5; **401** shows the Sign in form (with
  the AC2 notice when the URL has `reason=expired`); any other status, or no response within 15
  seconds, shows the Sign in form with no alert (owner decision 2026-12-09); a user who then signs in
  follows AC3 or AC4.
- AC11 When a tab on the Sign in page receives an Auth notice: a `signout` message is ignored and the
  URL stays as it is (its `returnTo` and `reason` included); a `signin` message sends a re-check:
  **200** → the tab navigates to its own return target, valid by AC3 or invalid by AC4 so
  `/projects` (owner decision 2026-12-09); **401**, any other status or no response within 15
  seconds → the tab stays on Sign in unchanged, with no alert. A Sign in tab whose AC10 request is still
  pending handles a notice when that request returns: if a `signin` notice arrived while it was
  pending and it returns **200**, the tab goes to its own return target (AC3 or AC4), not by AC5;
  otherwise AC10 applies, and a `signout` notice is ignored. A tab on another page
  that has not yet received its first `GET /api/auth/me` response, or that shows the AC9 alert,
  treats any Auth notice as Retry (AC9: for an alert raised at app load it follows AC1; for one
  raised by an AC8 re-check it follows AC8).
- Depends on: REQ-005 (sessions, `GET /api/auth/me`, the 401 bodies); REQ-001 (Sign in page);
  REQ-002 (forbidden page, role-based controls; done); REQ-004 (AC6's locked response; built before
  REQ-005) · Out of scope: a not-found page, a warning before expiry, keeping unsaved work (REQ-008).

## Epic B — Projects & repository

Rules shared by REQ-010 to REQ-015; the stories cite them by name (owner decisions Q1–Q6 and E6,
2026-12-09, in `artifacts/refinement/EPIC-B/epic.md`).
- *Read-only*: a project with is_completed true is completed. Every write to it, or to its sections,
  cases or runs (section and case writes, copy and move, `add_run`, `close_run`, `add_result_for_case`, `add_results_for_cases`,
  `import_junit`), by a role that has the action returns **400**
  `{ "error": "This project is completed and is read-only." }` and changes nothing (REQ-002 order of
  checks, step 4). A role without the action gets the REQ-002.AC2 **403** first. In the UI, a completed
  project shows a "Completed" badge (data-testid="project-completed-badge") and the controls for its
  writes are not rendered for any role. A save that still gets this error shows the message in an alert
  (role="alert", data-testid="readonly-alert") on the same page, keeps the form values and does not
  navigate (the same pattern as the REQ-002 403 alert). A project can not be completed while it has an
  open run (REQ-010.AC5), so a completed project has no open run. A write that meets this state
  and also a closed run gets this error: the project's state is checked first.
  Reopening, renaming and deleting a completed project do not exist in
  v1 (REQ-002 "Not in v1").
- *Names*: project names, section names and case titles are trimmed before validation and storage;
  length is counted after trimming; uniqueness (project names across all projects, section names among
  siblings, that is, under the same parent) is case-insensitive, so "Login" and "login" clash. Lengths:
  project 1–80, section 1–250, case title 1–250. Case titles are not unique: two cases, also in the
  same section, may have the same title. Each API **400** message equals the UI inline message.
- *Identity and not found*: project, section and case IDs are integers assigned once and never reused,
  also after a delete. Move keeps the case ID and its history; copy creates a new case with a new ID and
  new history. An unknown or deleted ID returns **400** `Field :<project_id|section_id|case_id|parent_id|after_id|case_ids>
  is not a valid ID.` (REQ-030.AC2), after the role check. A page opened with an unknown ID shows "Not
  found" (data-testid="not-found") with a link to /projects.
- *Routes* (under `/api/v2`; the UI calls them with its session), each registered in the REQ-002 route
  registry with one action ID. `view`: `get_projects`, `get_project/{project_id}`,
  `get_sections/{project_id}`, `get_section/{section_id}`, `get_cases/{project_id}`,
  `get_case/{case_id}`, `get_history_for_case/{case_id}`. `manage_projects_users`: `add_project`, `update_project/{project_id}` (body
  `is_completed: true` only; it is how a project is marked completed; any other body returns **400**
  `{ "error": "Only is_completed: true is accepted." }`). `edit_cases_sections`:
  `add_section/{project_id}`, `update_section/{section_id}`, `move_section/{section_id}` (body
  `parent_id`, `after_id`), `delete_section/{section_id}`, `add_case/{section_id}`,
  `update_case/{case_id}`, `delete_case/{case_id}`, `copy_cases_to_section/{section_id}` and
  `move_cases_to_section/{section_id}` (body `case_ids`). REQ-030 lists the same endpoints.
- *Cascade and history*: deleting a section deletes its child sections and all their cases. A deleted
  case and its history are removed. Tests already in runs keep their snapshot (REQ-021.AC5) and runs are
  unchanged.
- *Repository page*: a project's repository page is `/projects/:project_id` and needs `view` (every
  role). Its name in the project's `project-row` on `/projects` is a link to it (data-testid="project-link").
  An unknown or deleted project ID shows "Not found" per *Identity and not found*. The page shows the
  section tree (REQ-011) and the cases (REQ-012, REQ-013).

### REQ-010 Projects
The projects page is `/projects` (data-testid="projects-dashboard", REQ-001 intro); REQ-002.AC3 and EPIC-B intro *Identity and
not found* link to it. Admin creates and completes projects; every role lists them. Routes and action
IDs are in EPIC-B intro *Routes*. Fields: name (EPIC-B intro *Names*) and announcement (AC8).
- AC1 Admin creates a project with `add_project` (body `name`, optional `announcement`) through the
  Add project form (data-testid="project-add" opens it; the name field is "project-name-input", the
  announcement field "project-announcement-input", Save "project-save" and Cancel "project-cancel";
  Cancel closes the form and nothing is stored). Name errors (rules per *Names*; completed projects count for the clash) are **400** `{ "error": "<message>" }` and the same text inline in the
  form (data-testid="project-name-error"); the form stays open with its values and nothing is
  stored: blank, missing or a non-string name → "Name is required."; over 80 characters
  → "Name must be at most 80 characters."; a clash with another project → "A project with this name already exists.". Save is disabled
  while the request is pending, and the database enforces uniqueness, so of two concurrent adds with
  the same name one succeeds and the other gets the clash message. After a successful save the form
  closes and the list shows the new row.
- AC2 The projects list (data-testid="project-row" per project) shows each project's name, announcement
  (AC8), case count (data-testid="project-case-count"), active run count
  (data-testid="project-active-run-count") and last activity (AC6). The case count is the number of
  cases in all sections of the project, deleted cases excluded (the count over real cases is proven in
  REQ-011 and REQ-012, which ship sections and cases). The active run count is the number of
  runs not closed, and 0 until REQ-021 ships. Order: open projects first, then completed projects (each
  with the Completed badge of EPIC-B intro *Read-only*), each group sorted by name case-insensitively
  (owner decision, review-1 Q5). With no projects the page shows "No projects yet."
  (data-testid="projects-empty").
- AC3 Admin completes a project with `update_project/{project_id}` (body `{ "is_completed": true }`).
  The Complete project control (data-testid="project-complete") opens a confirmation "Complete project
  <name>? It becomes read-only and can not be reopened." with Confirm and Cancel
  (data-testid="project-complete-confirm" and "project-complete-cancel"); Cancel changes nothing and
  sends no request. After Confirm the project is read-only per EPIC-B intro *Read-only*, and its row
  shows the Completed badge. `update_project` on an already completed project returns the *Read-only*
  **400** "This project is completed and is read-only."; any body other than `is_completed: true` is
  rejected per EPIC-B intro *Routes*. Checks run in this order: role (AC4), project ID, body, completed
  state, open run (AC5).
- AC4 Permissions: Add project and Complete project are not rendered for Lead, Tester and Viewer, and
  `add_project` and `update_project` return 403 for them, per REQ-002 `manage_projects_users`; the 403
  comes before any 400 of AC1, AC3 and AC5.
- AC5 Marking a project completed while it has an open run returns **400**
  `{ "error": "Close all runs before completing the project." }` and changes nothing. The UI shows it
  in an alert (role="alert", data-testid="project-complete-alert") on the projects page; the project
  stays open and the confirmation closes. The refusal with a real open run is proven in REQ-021, which ships `add_run`. Completing and `add_run` are serialised, so the rule holds
  when they run at the same time.
- AC6 Last activity is stored on the project (`last_activity_on`, unix seconds) and set to now when the
  project is created and on each case add or update, including copy and move (REQ-012.AC13, REQ-015).
  Case delete does not change it, and it never decreases (owner decision, review-1 Q3). The list shows
  it as `YYYY-MM-DD HH:mm` in the browser's time zone (data-testid="project-last-activity"). A run
  created or closed (REQ-021) and a result recorded (REQ-022) also set it; those cases are proven in
  those REQs; the case-write part is proven in REQ-012 (copy and move in REQ-015).
- AC7 `add_project` and `update_project` return **200** with the project; `get_project/{project_id}`
  returns it; `get_projects` returns `{ offset, limit, size, _links, projects }` (REQ-030.AC3) in the
  order of AC2. A project is `{ id, name, announcement (string or null), is_completed, completed_on
  (unix seconds or null), created_on (unix seconds), case_count, active_run_count, last_activity_on }`; the UI list
  shows the same values. `project-complete` and `project-announcement` are rendered once per
  `project-row`, so tests scope them to the row. An unknown project ID returns the *Identity and not found* **400**.
- AC8 Announcement: optional plain text, 0–1,000 characters after trimming; empty or whitespace-only
  after trimming, absent or null is stored as null (and the API returns null); over 1,000 characters
  returns **400** `{ "error": "Announcement must be at most 1,000 characters." }`, and a value that is neither a string nor null returns **400** `{ "error": "Announcement must be text." }` (both inline in the
  form in data-testid="project-announcement-error"; nothing is stored). It is always shown as text,
  never as HTML, on the project's row (data-testid="project-announcement"), which is not rendered when
  the announcement is null.
- The read-only error is defined in EPIC-B intro *Read-only*. The cases proving that it binds every
  role are in the REQs that ship the writes: REQ-011.AC5, REQ-012.AC9, REQ-015.AC6 and REQ-021.AC7
  (REQ-002 intro "Read-only states", owner decision Q12 A, 2026-12-08).
- Out of scope: reopening, renaming and deleting a project (REQ-002 "Not in v1"; owner decisions Q3 and Q7); filtering `get_projects` by `is_completed`.

### REQ-011 Sections
Sections organise a project's cases in a tree. Tester, Lead and Admin add, rename, move and delete
sections; every role sees the tree on the repository page (EPIC-B intro *Repository page*). Fields:
name (EPIC-B intro *Names*) and the parent section (none = top level). Routes and
action IDs are in EPIC-B intro *Routes*. Section writes do not change the project's last activity
(REQ-010.AC6).
- AC1 Add: `add_section/{project_id}` (body `name`, optional `parent_id`: a section ID of the same
  project, or null or absent for top level) through the Add section form (data-testid="section-add"
  opens it for a top-level section; "section-add-child" on each `section-row` opens it for a child of
  that row; the name field is "section-name-input", Save "section-save", Cancel "section-cancel";
  Cancel closes the form and stores nothing). A new section goes last among its siblings. Sections
  nest to any depth: the depth is not limited, and a tree 50 deep loads within NFR-1 (< 1 s with 5,000
  cases); the tree, move and delete are computed without a fixed depth limit. Name errors (rules per
  *Names*) are **400** `{ "error": "<message>" }` and the same text inline (data-testid="section-name-error");
  the form stays open with its values and nothing is stored: blank, missing or a non-string name →
  "Name is required."; over 250 characters → "Name must be at most 250 characters."; a sibling with
  the same name (top-level sections are siblings of each other) → "A section with this name already
  exists here."; the same name under another parent is valid. A `parent_id` that is unknown, deleted or
  in another project → **400** "Field :parent_id is not a valid ID."; an unknown `project_id` → "Field
  :project_id is not a valid ID." (*Identity and not found*). Save is disabled while the request is
  pending, and the database enforces sibling uniqueness, so of two concurrent adds of the same name
  under the same parent one succeeds and the other gets the clash message.
- AC2 Delete: the Delete control (data-testid="section-delete") opens a confirmation "Delete section
  <name>? This deletes <n> subsections and <m> cases." with Confirm and Cancel
  (data-testid="section-delete-confirm" and "section-delete-cancel"), for every section, also an empty
  one (owner decision, review-1 Q1 A); <n> and <m> count the whole subtree (all depths), the words are
  always "subsections" and "cases", and Cancel sends no request. `delete_section/{section_id}` deletes
  at once (the API has no confirmation step) and returns **200** `{}`; in one transaction the section,
  its subsections and all their cases are deleted, or nothing is, per EPIC-B intro *Cascade and
  history*. Afterwards their IDs return the *Identity and not found* **400**, a second delete of the
  same ID included, and the project's `case_count` (REQ-010.AC2) drops by <m>.
- AC3 Move: `move_section/{section_id}` (body `parent_id`: a section ID of the same project, or null for
  top level, absent = the current parent; `after_id`: a child of the target parent, or null or absent
  for first place) puts the section and its subtree there and returns **200** with the section (AC6);
  a section can be moved under another parent (owner decision, review-1 Q2 A). Errors, all **400** `{
  "error": "<message>" }` and nothing is changed: `parent_id` is the section or one of its descendants
  → "A section can not be moved into itself or its subsections."; `after_id` is not a child of the
  target parent → "Field :after_id is not a valid ID." (also when `after_id` is the section itself); `parent_id` unknown, deleted or in another
  project → "Field :parent_id is not a valid ID."; a sibling at the target with the same name → the
  AC1 clash message "A section with this name already exists here." (the section is not its own
  sibling, so moving within the same parent never clashes). The Move up and Move down controls
  (data-testid="section-move-up" and "section-move-down") swap the section with its previous or next
  sibling (the same `move_section` call) and stay within the siblings; Move up is not rendered on the
  first sibling and Move down not on the last. Drag-and-drop calls `move_section` with the same body:
  dropping a row on the top edge of another row places it before that row under that row's parent;
  dropping it on the bottom edge places it after that row; dropping it on the body of another row makes
  it the last child of that row; the UI does not offer a drop onto the section itself or its
  descendants. Drag-and-drop is keyboard operable: with a `section-row` focused, Space picks it up,
  arrow keys move through the same drop positions, Space drops (the same `move_section` call) and
  Escape cancels with no request.
- AC4 Permissions: Add section, Add child, Edit, Delete, Move up, Move down and drag-and-drop are not
  rendered for Viewer, and `add_section`, `update_section`, `move_section` and `delete_section` return
  403 for Viewer, per REQ-002 `edit_cases_sections`. Tester, Lead and Admin can delete a section that
  contains cases, after the AC2 confirmation (owner decision Q9, 2026-12-08).
- AC5 Read-only binds every role (REQ-002 intro "Read-only states", owner decisions Q7 and Q12 A): in
  a completed project, `add_section`, `update_section`, `move_section` and `delete_section` by a
  Tester, Lead or Admin get the EPIC-B intro *Read-only* error, not 403 and not a success, and change
  nothing; the same request by a Viewer gets the REQ-002.AC2 **403** (role before state). Checks run
  in this order: role (403, also for an ID that does not exist), IDs (*Identity and not found*), body
  (the AC1, AC3 and AC6 errors; for `update_section` the AC6 extra-field check comes first), completed project. In a completed project the tree shows no section
  controls for any role (*Read-only*).
- AC6 `add_section`, `update_section` and `move_section` return **200** with the section `{ id,
  project_id, parent_id (section ID or null), name, depth (0 = top level), display_order }`, where
  `display_order` is the position among its siblings, counted from 1 without gaps (the siblings are
  renumbered after a move or delete). `update_section/{section_id}` takes the body `name` only
  (rules and messages of AC1, the section's own name is not a clash; a body with any field other
  than `name` → **400** `{ "error": "Only name is accepted." }` and nothing is changed; this check runs before the name checks, so `{ "name": "", "parent_id": 1 }` returns "Only name is accepted."); it neither moves the section nor changes its cases. `get_section/{section_id}` returns the
  section; `get_sections/{project_id}` returns `{ offset, limit, size, _links, sections }`
  (REQ-030.AC3) in tree order: depth first, siblings by `display_order`. An unknown ID returns the
  *Identity and not found* **400**.
- AC7 The repository page `/projects/:project_id` (EPIC-B intro *Repository page*) shows the tree: one
  `section-row` (data-testid) per section with its name (data-testid="section-name") and
  `data-depth="<depth>"`, indented by depth, in the AC6 order. With no sections it shows "No sections
  yet." (data-testid="sections-empty"), also to Viewer, who sees no Add section control. Edit
  (data-testid="section-edit") opens the AC1 form with the name filled in; Save sends `update_section`.
  Controls other than `section-add` are rendered once per `section-row`, so tests scope them to the row.
- Depends on: REQ-010 (completed project, for AC5; the project row link, for AC7) · Out of scope: a
  section description and section history; the cases shown in a section (REQ-012, REQ-013).

### REQ-012 Test cases
Tester, Lead and Admin add, edit and delete test cases; every role reads them (REQ-002 `view`). Names,
IDs, read-only state, routes and the repository page follow EPIC-B intro *Names*, *Identity and not
found*, *Read-only*, *Routes* and *Repository page*. This REQ is case create, edit, delete and read;
the template switch is REQ-014 and copy and move are REQ-015 (owner decision E6, 2026-12-09). The AC
numbers are kept so that existing references stay valid.
Fields, with the API names of owner decision Q1 (TestRail names, fixed integer IDs): `title` (required,
per *Names*; case titles are not unique); `template_id` (1 Text, 2 Steps; default 1); `priority_id` (1
Low, 2 Medium, 3 High, 4 Critical; default 2); `type_id` (1 Functional, 2 Regression, 3 Smoke, 4
Security, 5 Performance, 6 Usability, 7 Other; default 1); `refs` (comma list); `estimate`;
`custom_preconds` (preconditions; empty or absent is stored as null); `custom_automation_type` (0 None, 1 Planned, 2 Automated; default
0); for the Text template `custom_steps` and `custom_expected`; for the Steps template
`custom_steps_separated`. The section is the path ID of `add_case` and is not a body field. All text is
plain text (owner decision Q6): it is always shown as text, never as HTML or Markdown.
- AC1 Text template (`template_id` 1): the Case editor shows two free-text fields, "Steps"
  (`custom_steps`, data-testid="case-steps-input") and "Expected Result" (`custom_expected`,
  data-testid="case-expected-input"), both optional; an empty or absent value is stored as null.
- AC2 Steps template (`template_id` 2): `custom_steps_separated` is an ordered list of 0 to 100 steps
  (owner decision Q8: 0 is allowed), each `{ content, expected }` with content required (not blank
  after trimming) and expected optional (empty or absent is stored as null). The editor shows one
  `step-row` per step with "case-step-content-input" and "case-step-expected-input" and the controls
  `step-remove`, `step-move-up` (not rendered on the first step) and `step-move-down` (not rendered on
  the last), all scoped to the row; `step-add` appends an empty step and is not rendered at 100 steps.
  Reordering uses these buttons only (no drag-and-drop in v1). A sent list replaces the whole list.
  Errors (AC5 shape): blank content → "Step <n> content is required." (n from 1, the first failing
  step; inline in the `step-row` as data-testid="case-step-content-error"); a 101st step → "A case
  can have at most 100 steps."; a field of the other template in the body (`custom_steps` or
  `custom_expected` with template 2, `custom_steps_separated` with template 1) → "<field> is not
  used by the <Text|Steps> template." (the last two inline in data-testid="case-steps-error").
- AC3 Moved to REQ-014 (template switch).
- AC4 `id` is an integer in the API, assigned once and never reused (*Identity and not found*); the UI
  shows it as `C<id>` (data-testid="case-id") on each `case-row`, on the case page and in the editor
  heading of an existing case.
- AC5 Validation. Errors are **400** `{ "error": "<message>" }` and the same text inline in the Case
  editor (data-testid="case-<field>-error", e.g. "case-title-error"); the form keeps its values and
  nothing is stored. A request returns the first failing check, in this order: extra field and template
  change (AC10), title, template, priority, type, estimate, refs, preconditions, automation, then the template fields (AC2).
  Title (per *Names*): blank, missing or non-string → "Title is required."; over 250 → "Title must be
  at most 250 characters.". `template_id`, `priority_id`, `type_id`, `custom_automation_type` outside
  their lists or not integers → "Template must be one of 1, 2.", "Priority must be one of 1, 2, 3,
  4.", "Type must be one of 1, 2, 3, 4, 5, 6, 7.", "Automation status must be one of 0, 1, 2."
  Estimate (trimmed; null, absent or empty = none): units `h`, `m`, `s`, each a positive integer
  without leading zeros, each at most once, in that order, one space between units ("30s", "5m", "1h
  30m", "90m"; not "1h30m", "0m", "1.5h", "30", "30m 1h"); anything else, also a non-string → "Estimate
  must look like 30s, 5m or 1h 30m"; above 1000h (3,600,000 s) → "Estimate must be at most 1000h.".
  A lower unit may be 60 or more beside a higher one ("1h 60m", "1m 90s"): it is allowed and
  normalised ("1h 60m" → "2h", "90m" → "1h 30m", "90s" → "1m 30s"; zero units omitted, at most one
  space between units). The maximum is 1000h = 3,600,000 s: "1000h" and "3600000s" are valid, "1000h
  1s" is not. Stored as seconds (an internal detail); the API returns and the UI shows the normalised
  string (AC10).
  `refs`: split on commas, each entry trimmed, empty entries and repeated entries (exact match) dropped,
  joined with ", "; nothing left = null; over 250 characters after that → "Refs must be at most 250
  characters.". `custom_preconds`, `custom_steps`, `custom_expected`, each step's `content` and
  `expected`: at most 10,000 characters each (not trimmed) → "<Field> must be at most 10,000
  characters." with <Field> "Preconditions", "Steps", "Expected Result", "Step <n> content", "Step
  <n> expected result".
  Types, checked before the length of the same field: `refs` that is not a string → "Refs must be
  text."; `custom_preconds` → "Preconditions must be text."; `custom_steps` → "Steps must be text.";
  `custom_expected` → "Expected Result must be text." (null is allowed and means empty). Among the
  template fields (AC2) the order is: field of the other template, `custom_steps`,
  `custom_expected`, then `custom_steps_separated`: not a list (null is not a list) → "Steps must be a
  list."; an entry that is not an object, or whose `content` or `expected` is present and not a
  string (`expected` null is allowed) → "Step <n> must be an object with text content and expected
  result." (the first such step); then more than 100 steps; then blank content and lengths, step by
  step. Inline for these in the field's `case-<field>-error`, for the steps in `case-steps-error`.
- AC6 Moved to REQ-015 (copy and move).
- AC7 History. `add_case`, and each `update_case` that changes at least one field, add one history
  entry `{ id, case_id, user_id, created_on (unix seconds), changes: [ { field, old, new } ] }`.
  `field` is the API name of AC10 (the steps are one field, `custom_steps_separated`, with the whole
  list as old and new; `estimate` old and new are the normalised string or null, as in AC10), in the order of the Fields list. On create `old` is null and the changes are
  the fields whose stored value is not null (so the defaults are included); on update the changes are
  the fields whose value differs. A save that changes nothing, and any refused request (400, 403 or
  read-only), add none. `get_history_for_case/{case_id}` (`view`) returns **200** `{ offset, limit,
  size, _links, history }` (REQ-030.AC3), newest first (`created_on`, then `id`, descending). The case
  page shows one `case-history-row` per entry with the user's name (`case-history-user`), the time as
  `YYYY-MM-DD HH:mm` in the browser's time zone (`case-history-time`) and one `case-history-change`
  per change, "<Field label>: <old> → <new>" with the labels of Fields (`custom_steps_separated` is labelled "Step list") and of the values, not API names
  or integer IDs (e.g. "Priority: Medium → High", "Estimate: 5m → 1h 30m"), where null is shown as
  "(none)" and the steps as "<n> steps" ("1 step" for one, "0 steps" for none); the API keeps names and integer IDs.
  An unknown case ID returns the *Identity and not found* **400**. The history is removed with the case
  (AC12). Copy and move add entries as REQ-015.AC1 and AC2 define.
- AC8 Permissions: Add case, Edit and Delete are not rendered for Viewer, the Case editor
  (AC14) shows the REQ-002.AC3 forbidden page to Viewer, and `add_case`, `update_case` and
  `delete_case` return 403 for Viewer, per REQ-002 `edit_cases_sections`. Viewer reads the case list,
  the case page and `get_history_for_case` (`view`).
- AC9 Read-only binds every role (REQ-002 intro "Read-only states", owner decisions Q7 and Q12 A): in
  a completed project, `add_case`, `update_case` and `delete_case` by a Tester, Lead or Admin get the
  EPIC-B intro *Read-only* error, not 403 and not a success, and change nothing; the same request by a
  Viewer gets the REQ-002.AC2 **403** (role before state), also for a section or case ID that does not
  exist. Checks run in this order: role (403, also for an ID that does not exist), IDs (*Identity and
  not found*), body (the AC10 extra-field and template-change checks, then AC5), completed project. In a completed project
  no case controls (Add case, Edit, Delete, step controls) are rendered for any role, and an editor
  URL (AC14) shows Tester, Lead and Admin no form, only the *Read-only* alert
  (data-testid="readonly-alert") with "This project is completed and is read-only."; Viewer gets the
  forbidden page (AC14).
- AC10 API contract. `add_case/{section_id}` (body `title`; optional `template_id`, `priority_id`,
  `type_id`, `refs`, `estimate`, `custom_preconds`, `custom_automation_type` and the template's fields
  of AC1 or AC2; defaults per Fields) and `update_case/{case_id}` (the same fields, all optional: only
  a sent field changes, the rest stay; the Case editor sends only the fields the user changed) return
  **200** with the case `{ id, section_id, project_id, title, template_id, priority_id, type_id, refs
  (string or null), estimate (the normalised string of AC5, e.g. "1h 30m", or null), custom_preconds (text or null),
  custom_automation_type, custom_steps, custom_expected, custom_steps_separated (the fields of the
  other template are null), created_on, updated_on (unix seconds) }`. `updated_on` equals `created_on`
  on add and changes only when `update_case` changes a field or a move changes the case's section (REQ-015.AC2). A body field that is not in the list
  above, `section_id`, `project_id` and `id` included (moving is REQ-015), → **400** `{ "error":
  "Field <name> is not accepted." }` (the first such field in body order, checked before AC5) and
  nothing is changed. `update_case` with a `template_id` other than the case's own → **400** "Template
  can not be changed here." (this check comes right after the extra-field check), except `template_id`
  1 on a Steps case, which is the switch of REQ-014 (Text to Steps does not exist in v1, so `template_id`
  2 on a Text case still gets this 400). The template of the AC2 and AC5 checks of the template fields
  is the case's template at write time (on add, the sent one). The `estimate` string of `get_case` is a valid `update_case` input, so a read-then-write round trip keeps the estimate. `get_case/{case_id}` returns the case;
  `get_cases/{project_id}` (optional query `section_id`: only the cases directly in that section; an
  unknown or foreign one → **400** "Field :section_id is not a valid ID.") returns `{ offset, limit,
  size, _links, cases }` (REQ-030.AC3) ordered by section (the order of REQ-011.AC6), then `id`
  ascending. Save is disabled while a request is pending; of concurrent saves the last write wins,
  field by field, and each changing save has its own history entry.
- AC11 Case list and case page. The repository page (EPIC-B intro *Repository page*) lists the cases
  directly in the selected section, not in its subsections: one `case-row` per case, all of them (the UI
  fetches `get_cases` in pages of 250 until `_links.next` is null, so case 251 is listed) with `case-id`
  and `case-title` (a link to the case page), in the AC10 order; with none, "No cases in this
  section." (data-testid="cases-empty"). The selected section is `?section_id=<id>` in the URL, set
  by clicking a section's name (data-testid="section-name"), and is the first section in tree order
  when the URL has none; a `section_id` that is unknown, deleted or of another project shows "Not
  found" (*Identity and not found*). With no sections the page shows no case list and no Add case.
  Add case (data-testid="case-add", once on the page) opens the editor (AC14) for the selected section.
  The case page `/cases/:case_id` (data-testid="case-page", `view`) shows the case read-only: elements
  `case-title`, `case-id`, `case-template` ("Text" or "Steps"), `case-priority`, `case-type`,
  `case-refs`, `case-estimate`, `case-preconditions`, `case-automation` ("None", "Planned" or
  "Automated"), then for Text `case-steps` and `case-expected`, for Steps one `case-step-row` per step
  with `case-step-content` and `case-step-expected`; an empty value is shown as "-". It also shows
  the history (AC7), a link to its section's list (data-testid="case-back"), and Edit
  (data-testid="case-edit") and Delete (data-testid="case-delete") for roles with
  `edit_cases_sections`. An unknown case ID shows "Not found".
- AC12 Delete (High risk: data deletion). Delete opens "Delete case C<id> <title>? Its history is
  deleted too." with Confirm and Cancel (data-testid="case-delete-confirm" and "case-delete-cancel");
  Cancel closes it and sends no request. `delete_case/{case_id}` deletes at once (the API has no
  confirmation step), returns **200** `{}` and the UI returns to the case's section list. Afterwards
  `get_case`, `get_history_for_case` and a second `delete_case` for that ID return the *Identity and
  not found* **400** "Field :case_id is not a valid ID.", the case page shows "Not found", the ID is
  never reused, and the project's `case_count` (REQ-010.AC2) drops by 1. If the delete gets that
  **400** (the case was deleted meanwhile), the dialog closes and the message shows in an alert
  (role="alert", data-testid="case-delete-alert"). Runs and the snapshots of their tests are unchanged
  (*Cascade and history*).
- AC13 Last activity: `add_case` and `update_case` set the project's `last_activity_on` to now
  (REQ-010.AC6), also an `update_case` that changes nothing; `delete_case` and any refused request do
  not. Copy and move are REQ-015.
- AC14 Case editor. Routes: `/projects/:project_id/cases/new?section_id=<id>` (Add case) and
  `/cases/:case_id/edit` (Edit), both needing `edit_cases_sections`: Viewer gets the forbidden page
  with no data request, also for an unknown ID; Tester, Lead and Admin with an unknown or deleted
  project, section or case ID get "Not found" (*Identity and not found*); on Add, a missing `section_id`, or one not in that
  project, also shows "Not found". The form has the fields
  `case-title-input`, `case-template-input` (Text or Steps; choosable on Add; on Edit of a Steps case it
  offers the switch to Text of REQ-014, on Edit of a Text case the template is shown as the text "Text" and
  `case-template-input` is not rendered), `case-priority-input`, `case-type-input`, `case-refs-input`,
  `case-estimate-input`, `case-preconditions-input`, `case-automation-input` and the AC1 or AC2 fields
  of the template, with Save `case-save` and Cancel `case-cancel` (Cancel stores nothing and returns to
  the case list on Add and to the case page on Edit). Selects show the labels of Fields; Add starts
  with the defaults. A successful save opens the case page. A save that gets a **400** shows the
  AC5 or AC10 message inline or, for the *Read-only* error, in `readonly-alert` (*Read-only*), stays
  on the page and keeps the values.
- Depends on: REQ-002 (roles, forbidden page), REQ-010 (completed project for AC9; `case_count` for
  AC12; last activity for AC13), REQ-011 (sections, the section list and tree order) · Out of scope:
  the template switch (REQ-014, which relaxes AC10 and AC14 for Steps to Text), copy and move (REQ-015), search and filter (REQ-013), restoring a
  case or an earlier version, bulk edit, attachments, custom fields, drag-and-drop of steps.

### REQ-014 Template switch
Tester, Lead and Admin (PER-003, PER-002, PER-001) can switch a Steps case to the Text template in the
Case editor (REQ-012.AC14), so that a case whose steps no longer need a list can be kept as free text.
The switch removes the step list for good (High risk: data loss). Owner decision E6, 2026-12-09: split
from REQ-012.AC3; owner decisions of 2026-12-10: the server merges (Q2), REQ-012.AC10 and AC14 allow
Steps to Text only (Q3). Shared rules: EPIC-B intro *Read-only*, *Identity and not found* and
*Cascade and history*.
The merge (done by the server, on `update_case`): `custom_steps` is the line "<n>. <content>" for
every step, `custom_expected` is the line "<n>. <expected>" for every step whose `expected` is not
null (n is the step's own number, counted from 1, so the numbers can skip), lines joined by "\n", with
content and expected copied as they are (not trimmed, line breaks inside them kept). With 0 steps, or
no step with an expected result, the field is null. Example: steps ("Open page", null), ("Log in",
"Dashboard shows") give Steps "1. Open page\n2. Log in" and Expected Result "2. Dashboard shows".
- AC1 On Edit of a Steps case in a project that is not completed, `case-template-input` offers Text.
  Choosing it opens a dialog "Switch to Text? On save, the steps (<n>) are merged into Steps and Expected
  Result and the step list is removed." (n = the steps in the form now, also 0 or 1) with Confirm
  (data-testid="template-switch-confirm") and Cancel (data-testid="template-switch-cancel"). Confirm
  closes the dialog, leaves `case-template-input` showing Text and shows a notice
  (data-testid="template-switch-notice") "The steps are merged when you save." above the step rows,
  which stay and can still be edited; nothing is stored until `case-save`, and `case-cancel` still
  stores nothing and returns to the case page (REQ-012.AC14). Choosing Steps again before saving
  removes the notice and drops the pending switch.
- AC2 Cancel in the dialog closes it, sends no request, shows Steps again in `case-template-input`
  and leaves the case, the step rows and the user's unsaved edits in them as they were.
- AC3 Save after Confirm sends one `update_case` with `template_id` 1 and, when the user changed
  them, `custom_steps_separated` (the whole list as in the form) and any other changed field
  (REQ-012.AC10). The server applies the step edits first (REQ-012.AC2 and AC5 checks, first failure
  wins), then merges the resulting list, and returns **200** with the case: `template_id` 1,
  `custom_steps` and `custom_expected` as merged, `custom_steps_separated` null. A direct API caller
  sends the same body. `custom_steps` or `custom_expected` in a body with this switch → **400**
  "<field> is not used by the Steps template." (REQ-012.AC10: the check is against the stored template)
  and nothing changes.
- AC4 If the merged `custom_steps` is over 10,000 characters → **400** `{ "error": "Steps must be at
  most 10,000 characters." }`; else if the merged `custom_expected` is over 10,000 → **400**
  "Expected Result must be at most 10,000 characters." (the REQ-012.AC5 limit, "\n" counts as one
  character). Nothing is stored, the case stays a Steps case with its steps, the editor shows the
  message inline (data-testid="case-template-error"), stays on the page and keeps the
  form values and the pending switch. This check runs after the REQ-012.AC9 checks, so a completed
  project returns its *Read-only* error first.
- AC5 After a saved switch the case is a Text case, with `custom_steps_separated` null; the old steps
  are kept only in the history (`get_history_for_case`). The switch adds one history entry
  (REQ-012.AC7) with these changes in the Fields order: `template_id` 2 → 1, `custom_steps` null →
  text and `custom_expected` null → text (each only when not null), `custom_steps_separated` list →
  null (old = the list stored before the request, not the list after step edits in the same body; the
  edited list survives only as merged text), and any other field changed in the same request. `updated_on` changes and the project's
  `last_activity_on` is set (REQ-012.AC10, AC13). Tests already in runs keep their snapshot and runs
  are unchanged (*Cascade and history*). On the case page the step list's change reads "Step list: <n> steps → (none)" (the label of
  `custom_steps` stays "Steps"). The switch can not be undone: there is no way back to Steps.
- AC6 On Edit of a Text case the template is shown as the text "Text" and `case-template-input` is
  not rendered, and
  `update_case` with `template_id` 2 still returns **400** "Template can not be changed here."
  (REQ-012.AC10). `template_id` equal to the case's own template is not a switch and changes nothing by
  itself (REQ-012.AC7: a save that changes no field adds no history entry).
- AC7 Stale save. A request with `custom_steps_separated` for a case that is a Text case at write
  time (for example another user switched it first, or the editor was open on the old state) → **400**
  "custom_steps_separated is not used by the Text template." (REQ-012.AC10 check against the stored
  template) and nothing changes; the editor shows it inline in `case-steps-error`, keeps the form and
  the user reloads the case. A switch of a case whose stored list is empty is valid and gives Steps and
  Expected Result null. When another save of the steps lands first, the switch merges the steps stored at
  write time (last write wins, REQ-012.AC10).
- AC8 Permissions and read-only are those of REQ-012.AC8 and AC9 and add no rule: Viewer gets the
  forbidden page (no Case editor) and **403** from `update_case`; in a completed project
  `case-template-input` and the switch controls are not rendered for any role (EPIC-B intro
  *Read-only*) and `update_case` returns that error.
- Depends on: REQ-012 · Out of scope: switching from Text to Steps (a later story could split lines into
  steps), undoing a switch, editing the merged text before saving.

### REQ-015 Copy and move cases
A Tester, Lead or Admin copies or moves cases to a section of the same project (owner decisions E6 and
Q4, 2026-12-09), in bulk: they tick cases on the repository case list and pick the target section in a
dialog (owner decision Q1, 2026-12-10). Split from REQ-012.AC6. The shared rules are those of EPIC-B
intro *Read-only*, *Identity and not found*, *Routes* and *Cascade and history*. Both routes take the
section ID of the target as the path ID and the body `{ "case_ids": [ <case ID>, ... ] }`; the cases
may come from several sections of the project. The AC numbers AC1 to AC6 are kept so that existing
references stay valid (REQ-002 and the Epic B record cite AC6).
- AC1 Copy. `copy_cases_to_section/{section_id}` creates one new case per `case_ids` entry in the
  target section. Each new case has every REQ-012 Fields value of its source (title unchanged,
  `custom_steps_separated` with its steps in order, also 0 steps), a new ID (*Identity and not found*),
  `section_id` = the target, `created_on` = `updated_on` = now, and one history entry exactly as
  REQ-012.AC7 `add_case` (user = the caller, `old` null, the changes are the fields whose stored value
  is not null). The source's history is not copied and the source case is unchanged (fields, section,
  `updated_on`, history). The target may be the source's own section (case titles are not unique).
- AC2 Move. `move_cases_to_section/{section_id}` puts each case in the target section and keeps its ID,
  field values and earlier history. Each case that changes section gets `updated_on` = now and one
  history entry `{ field: "section_id", old: <old section ID>, new: <target section ID> }` (user = the
  caller), which `get_history_for_case` returns and the case page shows as one `case-history-change`
  "Section: <old section name> → <new section name>" with the section names at the time of viewing,
  "(deleted section)" for a section that no longer exists (this entry is the only one with a
  `section_id` field; REQ-012.AC7 has none). A case that is already in the target section is not
  changed (no entry, `updated_on` kept) and still counts as a success.
- AC3 If any case is in another project than the target section, the request returns **400**
  `{ "error": "Cases can only be copied or moved within one project." }` and changes nothing (the
  target's project is the project of the section; this check is step 5 of AC10).
- AC4 An unknown or deleted `section_id` returns **400** `{ "error": "Field :section_id is not a valid
  ID." }`; a `case_ids` entry that is unknown or deleted returns **400** `{ "error": "Field :case_ids is
  not a valid ID." }` (*Identity and not found*). Any invalid entry rejects the whole request: nothing
  is copied or moved.
- AC5 Permissions: for Viewer, the `case-select` checkboxes, "Copy to…" (AC7) and "Move to…" are not
  rendered, and `copy_cases_to_section` and `move_cases_to_section` return the REQ-002.AC2 **403**,
  per REQ-002 `edit_cases_sections`, whatever the body is and also for a section or case ID that does
  not exist (REQ-002 order of checks, role before IDs). Tester, Lead and Admin have the controls.
- AC6 Read-only binds every role (REQ-002 intro "Read-only states", owner decisions Q7 and Q12 A): in
  a completed project, copying or moving cases by a Tester, Lead or Admin gets the EPIC-B intro
  *Read-only* error, not 403 and not a success, and changes nothing; the same request by a Viewer
  gets the REQ-002.AC2 **403** (role before state), also for a section or case ID that does not exist.
  In a completed project the `case-select` checkboxes, "Copy to…" and "Move to…" are not rendered for
  any role.
- AC7 UI. On the repository case list (REQ-012.AC11) each `case-row` has a checkbox (data-testid=
  "case-select"), unchecked when the list loads; the page has one "Copy to…" (data-testid="cases-copy")
  and one "Move to…" (data-testid="cases-move"), disabled while no case is ticked. A click opens a
  dialog (role="dialog", data-testid="cases-target-dialog") titled "Copy <n> case(s) to…" or "Move <n>
  case(s) to…" ("1 case", "3 cases") with one option per section of the project in tree order
  (REQ-011.AC6; data-testid="target-section-option", showing the section's name and `data-depth="<depth>"`, indented by depth as REQ-011.AC7), where the user
  picks exactly one. For Move the section selected on the page is not offered; when no section is
  left, the dialog shows "No other section to move to." (data-testid="target-section-empty").
  Confirm (data-testid="cases-target-confirm") is disabled until an option is picked and while the
  request is pending; Cancel (data-testid="cases-target-cancel") closes the dialog, sends no request
  and keeps the ticks. On success (AC8) the dialog closes, all ticks clear, the list reloads for the
  same selected section and a status line (role="status", data-testid="cases-op-status") shows
  "<n> case(s) copied to <section name>." or "<n> case(s) moved to <section name>." ("1 case",
  "3 cases"); it stays until the next copy or move or until another section is selected, which also
  clears the ticks. A **400** or **403** keeps the dialog open and the ticks; a 400 shows its message in an alert
  (role="alert", data-testid="cases-op-alert"), except the *Read-only* error, which uses the
  `readonly-alert` of EPIC-B intro *Read-only*, and a 403 shows the REQ-002 403 alert
  (`forbidden-alert`).
- AC8 Response. Both routes return **200** `{ "cases": [ <case as in REQ-012.AC10>, ... ] }` with one
  entry per `case_ids` entry in request order: for copy the new cases, for move the moved cases with
  the target `section_id` (a case that was already there is returned as it is).
- AC9 Body. Only `case_ids` is accepted: another field returns **400** `{ "error": "Field <name> is
  not accepted." }` (the first such field in body order; REQ-012.AC10 wording). A body without
  `case_ids`, with `case_ids` null or not a list, with an empty list, or a body that is not a JSON
  object returns **400** `{ "error": "Field :case_ids must be a non-empty list of case IDs." }`; a
  list of more than 250 entries (250 is allowed) returns **400** `{ "error": "At most 250 cases can be
  copied or moved at once." }`; an entry that is not an integer (for example "5", 1.5 or null) returns
  **400** `{ "error": "Field :case_ids is not a valid ID." }`; an ID that appears twice returns **400**
  `{ "error": "Field :case_ids must not contain the same ID twice." }`. Each of these rejects the
  whole request (owner decision Q3, 2026-12-10).
- AC10 Order of checks: 1 role (AC5); 2 `section_id` (AC4); 3 the body shape of AC9 (extra field, then
  missing, not a list or empty, then more than 250); 4 each `case_ids` entry in list order, the first
  failing entry deciding the message (not an integer, unknown or deleted per AC4, or a repeat of an
  earlier entry per AC9); 5 same project (AC3); 6 completed project (AC6). So a completed target
  project with a case of another project returns the AC3 error, not the *Read-only* one.
- AC11 Last activity and count. A successful copy or move sets the project's `last_activity_on` to now
  (REQ-010.AC6), also a move in which every case is already in the target section (as REQ-012.AC13
  does for an update that changes nothing). A refused request leaves it unchanged. Copy raises the
  project's `case_count` by the number of entries (REQ-010.AC2), move leaves it unchanged.
- AC12 One transaction. Each request copies or moves all its cases or none: when a case or the target
  section is deleted before the request commits, the AC4 error is returned and nothing is changed.
  All timestamps set by one request (AC1, AC2, AC11) are the same `now`; the IDs of copies increase
  in `case_ids` order. Runs, their tests and snapshots are not
  changed: a copy is in no run, and the tests of a moved case keep their snapshot (*Cascade and
  history*, REQ-021.AC5). Completing the project (REQ-010.AC5) and copy or move are serialised; a
  request that commits after completion gets the *Read-only* error.
- Depends on: REQ-002 (permissions, AC5 and AC6), REQ-010 (completed project, `case_count` and last
  activity), REQ-011 (section tree), REQ-012 (Fields, history, case list) · Out of scope: copying or
  moving a section, copying across projects (owner decision Q4), select-all, drag-and-drop of cases,
  copy and move from the case page.

### REQ-013 Search & filter
Every role (REQ-002 `view`) narrows the case list of the repository page (EPIC-B intro *Repository page*,
REQ-012.AC11) by section, priority, type, automation status, refs and search text, to find a case or
to pick cases. Filtering is done by `get_cases` query params (owner decision Q2, 2026-12-10); there is
no new route. Field names, IDs and labels are those of REQ-012 Fields (`priority_id` 1 Low, 2 Medium, 3
High, 4 Critical; `type_id` 1 Functional, 2 Regression, 3 Smoke, 4 Security, 5 Performance, 6
Usability, 7 Other; `custom_automation_type` 0 None, 1 Planned, 2 Automated). A filter is "set" when
its control or param has a value after trimming; "no filter" means none of the six is set. Search and
filters need only `view`, add no route and work the same in a completed project (EPIC-B intro
*Read-only*; they write nothing).
- AC1 Controls. Above the case list, any role sees: Priority, Type and Automation status
  multi-selects (data-testid="filter-priority", "filter-type", "filter-automation") whose options carry
  the REQ-012 labels; a Section single-select (data-testid="filter-section") with "All sections" first
  and then one option per section of the project in tree order (REQ-011.AC6), indented by depth;
  a text input "Refs" (data-testid="filter-refs"); a text input "Search title or ID"
  (data-testid="case-search"); and a "Clear filters" button (data-testid="filter-clear"). Nothing
  selected or empty = that filter is not set. Several values of one multi-select combine with OR;
  different filters, and the search text, combine with AND. "Clear filters" empties all six. `filter-refs` and `case-search` accept at most 250 characters
  (maxlength="250"; longer pasted text is cut to 250), so the UI never sends a 251-character value.
- AC2 Result display. When a filter is set, the list shows "<n> cases" (data-testid="cases-count",
  "1 case" for one, "0 cases" for none; no thousands separator) where n is the number of matching
  cases across all pages. With none matching, it also shows "No test cases match."
  (data-testid="cases-no-match") and no `cases-empty`; with no filter the count and `cases-no-match`
  are not rendered and an empty section shows REQ-012.AC11 "No cases in this section.". While a request
  is pending the list shows data-testid="cases-loading"; a failed request shows "Could not load test
  cases." (role="alert", data-testid="cases-error") and keeps the controls' values.
- AC3 Text matching. Search text and refs text are trimmed (all of the characters that JavaScript `trim`
  removes) and must be at most 250 characters after trimming; empty after trimming = not set. Search
  matches the case title, and refs matches the stored `refs` string (REQ-012 Fields), each as a
  case-insensitive substring: both sides are compared after `String.prototype.toLowerCase()` (no other
  normalisation). So "é" finds "É"; "ss" does not find "ß"; the title "ΟΔΟΣ" is found by "οδος" (final
  sigma ς) and not by "οδοσ"; the title "İstanbul" is found by "i̇stanbul" (i plus U+0307) and not by
  "istanbul";
  `%`, `_` and `\` match themselves, so "100%" finds only titles containing "100%". Refs "A-1" matches a
  case with refs "A-1, A-10" and one with only "A-10" (owner decision Q3). A case whose refs are null
  never matches refs text. Search text of the form `C<n>`, `c<n>` or `<n>`, n a whole number of 1 or
  more (digits only; "C12", "c12", "12", "012" all mean 12), also matches the case whose ID is exactly n
  (owner decision Q4): so "12" and "C12" find C12 and not C120, plus every case whose title contains the
  text. "C0", "0", "Cabc" and "C-1" are not IDs and match titles only.
- AC4 Scope and rows. With no filter the list is REQ-012.AC11 (the direct cases of the selected section).
  With any filter set, the list shows the matching cases of the whole project, or, when the Section
  filter is set, of that section and all its descendants (owner decision Q1), in REQ-012.AC10 order,
  and each row also shows its section's name (data-testid="case-section"; not shown with no filter).
  The other filters and the ID match apply inside that scope: a case outside the chosen section is
  never listed, also when its ID is searched. Selecting a section (REQ-012.AC11) while filters are set
  changes the selected section, which Add case uses, but not the list. "Clear filters" returns to the
  REQ-012.AC11 list of the selected section.
- AC5 API parameters. `get_cases/{project_id}` takes optional query params `priority_id`, `type_id`,
  `custom_automation_type` (each a comma list of its REQ-012 IDs, entries trimmed, repeats allowed),
  `refs`, `filter` (the search text of AC3) and `subtree_section_id` (the section and its
  descendants). They combine with AND (OR inside a comma list), together with the existing
  `section_id` (direct cases) if both are sent, and are applied before `offset` and `limit`. A value that is
  empty after trimming (`priority_id=`, `priority_id=%20`) = not set; an empty entry inside a list
  (`1,,2`, `,`) is invalid. Checks, after the REQ-002.AC2 role check and the *Identity and not
  found* checks of the project and `section_id`, in this order, the first failure returned as **400**
  `{ "error": "<message>" }`: `subtree_section_id` unknown, deleted or of another project → "Field
  :subtree_section_id is not a valid ID."; a list entry of `priority_id`, `type_id` or
  `custom_automation_type` that is not one of the IDs above (also empty, `abc`, `1.5`) or any of these three
  params sent twice → "Priority must be one of 1, 2, 3, 4.", "Type must be one of 1, 2, 3, 4, 5, 6, 7.",
  "Automation status must be one of 0, 1, 2."; `refs` or `filter` sent twice → "Refs must be
  text.", "Filter must be text."; `subtree_section_id` sent twice → its ID message above; `refs` or `filter` over 250 characters after trimming →
  "Refs must be at most 250 characters.", "Filter must be at most 250 characters.". Nothing is changed.
- AC6 Pagination and speed. With filters, `offset` and `limit` (REQ-030.AC3) page over the matching
  cases only in REQ-012.AC10 order, and `_links.next` carries every filter param so that following it
  returns the next page of the same matching set (null on the last page). The UI fetches the pages
  until `_links.next` is null, as REQ-012.AC11 does. In a project of 5,000 cases, applying a filter or
  search that matches all of them, and one that matches none, finishes (the list or "No test cases
  match." is shown) in under 1 s (NFR-1), measured from Enter or the select change, not from a
  keystroke.
- AC7 URL and trigger. The filters are kept in the URL query of the repository page under the API names
  of AC5 (`priority_id`, `type_id`, `custom_automation_type` and `subtree_section_id` as comma lists
  or one ID, `refs`, `filter`), beside `section_id`. A reload, a browser Back and opening a URL restore
  the controls and the list; clicking a section name (REQ-012.AC11) keeps them. A URL value that
  AC5 would reject is ignored for that filter only (treated as not set). Select changes apply at once;
  the text inputs apply on Enter or 300 ms after the last keystroke. The case page link
  `case-back` is not changed by this REQ (REQ-012.AC11): it returns to the section list without filters.
  A change of any filter abandons the pages still being fetched for earlier values; only the responses
  for the current values are shown, and `cases-count` is the total of the current values.
- AC8 Permissions. Every role, Viewer included, sees the controls and gets filtered `get_cases` results
  (`view`; no forbidden state exists). In a completed project they work the same.
- Depends on: REQ-011, REQ-012 · Out of scope: sort, saved filters, search inside steps, preconditions or
  expected results, filters on estimate, template or dates, highlighting matched text, a keyboard
  shortcut to focus search, the run-case picker (REQ-021) reusing these filters.

## Epic C — Execution

Rules shared by REQ-021 to REQ-024, and by REQ-031 where it writes results; the stories cite them by
name (owner decisions 2026-12-28 in `artifacts/refinement/EPIC-C/epic.md`; its Assumptions list the
rules not yet confirmed). The EPIC-B intro rules *Read-only*, *Identity and not found*, *Names* and
*Cascade and history* apply here too; what follows only adds to them.
- *Run*: belongs to one project. A run is open (is_completed false) until it is closed, and a closed
  run is never reopened. Its name, assignee and cases can not be changed after it is created (owner
  decision 2026-12-28). `include_all` records how the cases were chosen; the set of tests is fixed
  when the run is created, so a case added to the project later does not join the run. A run is
  `{ id, project_id, name, assignedto_id (integer or null), assignedto_name (string or null),
  include_all, is_completed, completed_on (unix seconds or null), created_on (unix seconds),
  passed_count, blocked_count, untested_count, retest_count, failed_count }`. Each count is the number
  of the run's tests with that latest status (an integer, 0 or more); the five add up to the number of
  tests (REQ-023.AC9; owner decision 2026-12-29).
- *Run names*: per EPIC-B *Names* (trimmed, length counted after trimming), 1–250 characters, not
  unique. Errors: blank, missing or a non-string name → "Name is required."; over 250 characters →
  "Name must be at most 250 characters.".
- *Test*: one case in one run: `{ id, run_id, case_id, status_id }` plus a snapshot, taken in the
  `add_run` transaction, of the case's REQ-012 Fields (`title`, `template_id`, `priority_id`,
  `type_id`, `refs`, `estimate`, `custom_preconds`, `custom_automation_type`, `custom_steps`,
  `custom_expected`, `custom_steps_separated`) and its section's name (`section_name`). A case is in
  a run at most once. The tests of a run are ordered as their cases were at creation: by section in
  tree order (REQ-011.AC6), then case ID ascending. A later change to the case or its section does not
  change the test.
- *Run and test IDs*: per EPIC-B *Identity and not found*, run and test IDs are integers assigned
  once and never reused. An unknown ID returns **400** "Field :run_id is not a valid ID." or "Field
  :test_id is not a valid ID."; a page opened with one shows "Not found". In result routes and in
  `import_junit`, `case_id` is looked up among the run's tests, not in the case table, so the test of
  a case that has since been deleted still takes results (owner decision 2026-12-28). A `case_id`
  with no test in the run returns **400** "Field :case_id is not a valid ID." in the result routes;
  `import_junit` reports it as unmapped (REQ-031.AC2) and records the rest. Recording uses the
  snapshot's template and steps.
- *Assignee*: a run has at most one assignee, for the whole run (there is no per-test assignee in
  v1). The assignee gets no rights from it (REQ-002 *Role*). The users who can be assigned are those
  whose role has `record_results` (Admin, Lead, Tester; owner decision 2026-12-28).
  `get_assignable_users` returns **200** `{ "users": [ { "id", "name" } ] }` with exactly those
  users, ordered by name case-insensitively, then `id`; it returns no email and no role. An
  `assignedto_id` that is not one of them returns **400** "Field :assignedto_id is not a valid ID.".
  Run responses carry `assignedto_name`, so every role sees who is assigned. A later role change
  leaves the assignment in place.
- *Closed run*: `close_run`, `add_result_for_case`, `add_results_for_cases` and `import_junit` on a
  closed run, by a role that has the action, return **400**
  `{ "error": "This run is closed and is read-only." }` and change nothing (owner decision
  2026-12-28). Checks run in the REQ-002 order (role **403**, then IDs and body **400**, then
  resource state), and a completed project is checked before a closed run (EPIC-B *Read-only*). In
  the UI a closed run shows a "Closed" badge (`run-closed-badge`) and no control that writes to it is
  rendered for any role; a save that still gets this error shows the message in `readonly-alert` as
  in EPIC-B *Read-only*. `close_run`, result writes and completing the project are serialised: a
  write that commits after the state change gets that state's error.
- *Statuses*: 1 Passed, 2 Blocked, 3 Untested, 4 Retest, 5 Failed. A status is always shown with its
  label (EPIC-E *Status is never colour alone*).
- *Result comment*: a Failed or Blocked result needs a comment that is not blank after trimming, in
  the UI and in every API route (owner decision 2026-12-28). `import_junit` supplies it: the
  testcase's failure or skip message, or "No message in the JUnit report." when there is none.
- *Figures*: computed from each test's latest status. Status percentage = tests with that status /
  all tests. Pass rate = Passed / all tests. % complete = (Passed + Failed + Blocked) / all tests;
  Retest and Untested are not complete (owner decision 2026-12-28). Each figure is a whole percent,
  rounded half up on its own, so the status percentages can add up to other than 100, except that a
  figure is 100% only when it is exactly all the tests and 0% only when it is exactly none: from 99.5%
  to under 100% shows 99%, and above 0% but under 0.5% shows 1% (owner decision 2026-12-29). A run
  always has a test (REQ-021.AC3); given no tests the function returns 0% for every figure (a guard,
  proven at L1 only). An *active run* is a run that is not closed. One pure function in
  `packages/core` computes them.
- *Last activity*: a successful `add_run`, `close_run`, `add_result_for_case`,
  `add_results_for_cases` or `import_junit` that records at least one result sets the project's
  `last_activity_on` (REQ-010.AC6) to now, once per request. A refused request does not.
- *Routes and pages* (routes under `/api/v2`, each registered in the REQ-002 route registry with one
  action ID; REQ-030 lists the same routes; REQ-024 adds none):

  | Ships in | API routes (action) | Pages (action) |
  |---|---|---|
  | REQ-021 | `get_runs/{project_id}`, `get_run/{run_id}`, `get_tests/{run_id}` (`view`); `get_assignable_users`, `add_run/{project_id}`, `close_run/{run_id}` (`manage_milestones_runs`) | Runs `/projects/:project_id/runs` (`view`); Add run `/projects/:project_id/runs/new` (`manage_milestones_runs`); Run `/runs/:run_id` (`view`) |
  | REQ-022 | `get_statuses`, `get_test/{test_id}`, `get_results_for_case/{run_id}/{case_id}` (`view`); `add_result_for_case/{run_id}/{case_id}`, `add_results_for_cases/{run_id}` (`record_results`) | Test `/tests/:test_id` (`view`: snapshot and history); Test execution panel `/tests/:test_id/execute` (`record_results`) |
  | REQ-023 | `export_run/{run_id}?format=csv` or `junit` (`view`) | figures on Run and Runs; export buttons on Run |

- *Page titles and navigation*: the run and test pages have a project context (EPIC-E *Project
  context*) and follow EPIC-E *Page pattern*; "Runs" (`nav-runs`, to `/projects/:project_id/runs`)
  is the active nav item on all of them. Each story ships its rows of this table, which extends the
  REQ-042.AC2 table (REQ-042.AC6); every breadcrumb starts "Projects / <project name> / Runs":

  | Page | Title (`page-title`) | Breadcrumb after "Runs" |
  |---|---|---|
  | Runs | "Runs" | none ("Runs" is the last item) |
  | Add run | "Add run" | "Add run" |
  | Run | the run's name | the run's name |
  | Test | "Test T<test id>" | the run's name / "Test T<test id>" |
  | Test execution panel | "Add result T<test id>" | the run's name / "Test T<test id>" / "Add result T<test id>" |

  As on the case page (REQ-042.AC3), the Run and Test pages show "Loading" for a name until it has
  loaded: besides the project name, the run's name can also be "Loading". A `run_id` or `test_id` URL
  segment that `positiveInteger` (REQ-042.AC2) rejects shows "Page not found" with no data request,
  after the page's role check.

### REQ-020 Milestones (removed)
Status: Withdrawn. Removed 2026-12-28 by owner decision: milestones are not part of the plan. The ID
is not reused. The permission identifier `manage_milestones_runs` (REQ-002) keeps its name, because
built code uses it; it now covers runs only.

### REQ-021 Test runs
A Lead or Admin (PER-002, PER-001) creates a test run from a project's cases so that the team can
execute a fixed set of them; every role reads runs (REQ-002 `view`). Shared rules: EPIC-C intro
*Run*, *Run names*, *Test*, *Run and test IDs*, *Assignee*, *Closed run*, *Last activity*, *Routes
and pages* and *Page titles and navigation*. The picker's filters are REQ-024.
- AC1 Create. A Lead or Admin creates a run on the Add run page (AC10) or with `add_run` (AC9), with a
  name (*Run names*), an optional assignee (*Assignee*) and a case selection: **all cases** (every
  case of the project at that moment) or **selected cases** (ticked in a checklist).
- AC2 Creating a run makes one *test* per selected case, with status Untested and the snapshot of
  EPIC-C *Test*, in one transaction: the run and all its tests are stored, or nothing is.
- AC3 A run with no case is rejected: **400** `{ "error": "Select at least one test case" }`, both
  for "selected cases" with none ticked and for "all cases" in a project with no cases. The page
  shows that text (`run-selection-error`), keeps the form values and stores nothing.
- AC4 Close. A Lead or Admin closes an open run with the Close run button on the Run page
  (`run-close`), which opens "Close run <name>? It becomes read-only and can not be reopened." with
  Confirm and Cancel (`run-close-confirm`, `run-close-cancel`); Cancel sends no request.
  `close_run/{run_id}` closes at once (the API has no confirmation step) and returns **200** with the
  run, is_completed true and completed_on set. The run then follows EPIC-C *Closed run*: it shows the
  "Closed" badge, and a second `close_run` returns "This run is closed and is read-only.". A
  confirmed close that gets a **400** closes the dialog and shows the message in `readonly-alert`. A
  confirmed close that fails with any status other than 200, 400, 401 or 403, or with a network error,
  closes the dialog and shows "Could not close the run." (`role="alert"`, `run-close-alert`); the user
  stays on the Run page, which keeps showing the run as open, with no "Closed" badge and the Close run
  button enabled.
- AC5 Editing, moving or deleting a case, switching its template, or renaming, moving or deleting its
  section does not change the run or its tests: `get_tests` returns the same values as before. A copy
  of a case joins no run.
- AC6 Permissions: Add run and Close run are not rendered for Tester and Viewer, the Add run page shows
  the REQ-002.AC3 forbidden page to them with no data request, and `add_run`, `close_run` and
  `get_assignable_users` return the REQ-002.AC2 **403** for them, per REQ-002
  `manage_milestones_runs`, whatever the body is and also for an ID that does not exist. Every role,
  Viewer included, opens the Runs and Run pages and calls `get_runs`, `get_run` and `get_tests`.
- AC7 Read-only binds every role (REQ-002 intro "Read-only states", owner decisions Q7 and Q12 A). In a
  completed project, `add_run` and `close_run` by a Lead or Admin get the EPIC-B *Read-only* error, not
  403 and not a success, and nothing is created or changed; so does `close_run` on a closed run there
  (the project's state is checked first). In a project that is not completed, `close_run` on a closed
  run gets the EPIC-C *Closed run* error. The same requests by a Tester or Viewer get the REQ-002.AC2
  **403** (role before state). In a completed project Add run and Close run are not rendered for any
  role, and the Add run URL shows Lead and Admin no form, only `readonly-alert` with "This project is
  completed and is read-only.". Result writes to a closed run are proven in REQ-022.AC7 and
  REQ-031.AC4.
- AC8 Project figures. `active_run_count` (REQ-010.AC2, AC7) is the number of the project's runs that
  are not closed: `add_run` raises it by 1 and `close_run` lowers it by 1, and both set
  `last_activity_on` (EPIC-C *Last activity*); a refused request changes neither. With an open run,
  `update_project { "is_completed": true }` by an Admin returns the REQ-010.AC5 **400** "Close all
  runs before completing the project.", the project stays open and `active_run_count` is unchanged,
  and the UI shows the REQ-010.AC5 alert; once all runs are closed it succeeds. A Lead sending that
  request gets the **403**, not the open-run 400. When `add_run` and `update_project` for one project
  arrive at the same time, either `add_run` returns 200 and `update_project` the open-run 400, or
  `update_project` returns 200 and `add_run` the *Read-only* error; a completed project never has an
  open run.
- AC9 `add_run/{project_id}` takes the body `name`, optional `include_all` (boolean, default true),
  `case_ids` (list of case IDs, used when `include_all` is false) and optional `assignedto_id`
  (integer or null; null or absent = no assignee), and returns **200** with the run (*Run*). Errors are
  **400** `{ "error": "<message>" }`, the first failing check in this order deciding, and nothing is
  stored: unknown `project_id` (EPIC-B *Identity and not found*); a body that is not a JSON object → "Request
  body must be a JSON object."; another body field → "Field <name> is
  not accepted." (the first such field in body order); the name (*Run names*); `include_all` not a
  boolean → "Field :include_all must be true or false."; `case_ids` sent with `include_all` true →
  "Field :case_ids is only accepted when include_all is false."; with `include_all` false, `case_ids`
  absent, null or an empty list → "Select at least one test case", not a list → "Field :case_ids must
  be a list of case IDs.", then each entry in list order: not an integer, unknown, deleted or of
  another project → "Field :case_ids is not a valid ID.", a repeat → "Field :case_ids must not contain
  the same ID twice."; with `include_all` true and no case in the project → "Select at least one test
  case"; `assignedto_id` (*Assignee*); completed project (AC7). There is no limit on the number of
  `case_ids` below the 1 MB body limit (REQ-002). A case deleted before the request commits is treated
  as unknown.
- AC10 Add run page. It is opened by the Add run button (`run-add`) on the Runs page and has one
  form (`run-form`) with a field labelled "Name" (`run-name-input`), a select labelled "Assignee"
  (`run-assignee-input`: "Unassigned", the default, then
  the names from `get_assignable_users`), the radios "All cases" (`run-selection-all`, the default)
  and "Selected cases" (`run-selection-specific`), "Add run" (`run-save`) and "Cancel" (`run-cancel`;
  stores nothing and returns to the Runs page). With "Selected cases" it lists every case of the
  project once, under its section, sections in tree order and indented by depth, each case as
  `C<id> <title>` with a checkbox (`run-case-checkbox`), unticked at first, and shows "<n> selected"
  (`run-selected-count`). `run-save` is disabled while the request is pending, so a double click
  creates one run. Success opens the Run page of the new run. A **400** keeps the values: a name error
  shows inline (`run-name-error`), the AC3 error in `run-selection-error`, the *Read-only* error in
  `readonly-alert`, any other in an alert (`run-form-alert`); a **403** shows `forbidden-alert`. If
  `get_assignable_users` fails to load, the page shows "Could not load the form." (`role="alert"`,
  `run-load-error`) and `run-save` is disabled. The case list is fetched when "Selected cases" is
  first chosen; until all its pages have arrived the page shows `cases-loading` and `run-save` is
  disabled. If it fails, the same `run-load-error` alert shows and `run-save` is disabled only while
  "Selected cases" is chosen. Switching the radios keeps the ticks. A save that fails with any status
  other than 400, 401 or 403, or with a network error, keeps the values and shows "Could not add the
  run." in `run-form-alert`. In a project of 5,000 cases the `get_cases` pages of the checklist are
  answered in under 1 s in total (NFR-1); the browser's drawing time is not measured (accepted risk,
  owner decision 2026-12-28).
- AC11 Runs page. It shows one `run-row` per run of the project with the name as a link (`run-link`)
  to the Run page, the assignee's name or "Unassigned" (`run-assignee`), and the "Closed" badge on a
  closed run; open runs come first, then closed, each newest first (`created_on`, then `id`,
  descending). With no runs it shows "No runs yet." (`runs-empty`); if the list fails to load, "Could
  not load the runs." (`role="alert"`, `runs-error`). `get_runs/{project_id}` returns
  `{ offset, limit, size, _links, runs }` (REQ-030.AC3) in the same order.
- AC12 Run page. It shows the run's name, assignee (`run-assignee`), the "Closed" badge when closed,
  and one `test-row` per test in the EPIC-C *Test* order with `C<case_id>` (`test-case-id`), the
  snapshot title (`test-title`) and the status label (`test-status`), all of them (pages of 250 until `_links.next` is null). `get_run/{run_id}` returns the
  run; `get_tests/{run_id}` returns `{ offset, limit, size, _links, tests }` (REQ-030.AC3), each test
  with the fields of EPIC-C *Test*. If the run or its tests fail to load, the page shows "Could not
  load the run." (`role="alert"`, `run-error`), under the "Something went wrong" title of EPIC-E
  *Screen states* when it is the run itself. For a run of 5,000 tests the `get_tests` pages are
  answered in under 1 s in total (NFR-1); the browser's drawing time is not measured (accepted risk,
  owner decision 2026-12-28).
- AC13 A project's "Runs" nav item and pages are reachable: `PAGE_ROUTES` holds the three REQ-021
  routes, "Runs" is rendered on every page with a project context for every role, and the Runs, Add
  run and Run pages have the titles, breadcrumbs and active item of EPIC-C *Page titles and
  navigation*. The Milestones entry (`nav-milestones`) is removed from `navItemsFor`.
- AC14 `run-add` and `run-save` are `btn-primary`, `run-name-error` and `run-selection-error` are
  `field-error`, and the "Closed" badge is a REQ-040.AC6 badge with `status="warning"` (REQ-043.AC4).
- Depends on: REQ-002, REQ-010, REQ-011, REQ-012 · Out of scope: editing or deleting a run, reopening
  a closed run (REQ-002 "Not in v1"), picker filters (REQ-024), select-all in the checklist, per-test
  assignees, a run description, recording results (REQ-022), figures and export (REQ-023), restoring
  the Add run form after a new sign-in (REQ-008 ships and proves it).

### REQ-022 Recording results
A Tester, Lead or Admin (PER-003, PER-002, PER-001) records the outcome of a test; every role
(PER-004 too) reads the history. Shared rules: EPIC-C intro *Test*, *Run and test IDs*, *Statuses*,
*Closed run*, *Result comment*, *Last activity*, *Routes and pages* and *Page titles and navigation*.
Fields of a result. Absent, null or empty means none and is stored as null, except `status_id`. All
text is plain text (never HTML, Markdown or links).

| Field | Rule | Errors (**400**) |
|---|---|---|
| `status_id` | required: 1, 2, 4 or 5 | absent or any other value → "Status must be one of 1, 2, 4, 5." |
| `comment` | not trimmed; at most 10,000 characters; blank after trimming = none | "Comment must be text.", "Comment must be at most 10,000 characters.", AC4 |
| `elapsed` | the `estimate` format, normalisation and 1000h maximum of REQ-012.AC5 (`90m` → `1h 30m`) | "Elapsed must look like 30s, 5m or 1h 30m", "Elapsed must be at most 1000h." |
| `defects` | comma list, cleaned as `refs` in REQ-012.AC5; at most 250 characters after that | "Defects must be text.", "Defects must be at most 250 characters." |
| `version` | trimmed; at most 250 characters | "Version must be text.", "Version must be at most 250 characters." |

- AC1 A Tester, Lead or Admin records a result for a test with the fields above, on the Test execution
  panel (AC14) or with the API (AC11, AC12). A test can take any number of results; no result sets it
  back to Untested.
- AC2 For Steps-template tests the panel gives each step its own status: none, Passed, Blocked, Retest
  or Failed. Until the tester picks the overall status, it is the worst status among the steps that have
  one (Failed > Blocked > Retest > Passed), except that it is Passed only when every step is Passed;
  otherwise none is chosen. The tester can pick any overall status, and later step changes do not alter
  it. With 0 steps there is no default. One pure function in `packages/core` computes the default.
- AC3 Results are append-only: no route or control edits or deletes one. Each stores its author and
  time. The test's status is that of its result with the highest `id`. The result, the test's status
  and *Last activity* are written in one transaction. Simultaneous results for one test are all kept.
- AC4 A Failed or Blocked result whose comment is none is refused with "Comment is required for Failed
  and Blocked." (EPIC-C *Result comment*).
- AC5 "Pass & Next" (on the panel) records Passed with the typed comment, elapsed, defects and version,
  and every step with no status as Passed. It is disabled while any step, or the overall status, is set
  to something other than Passed. It then opens the panel, with an empty form, of the next Untested test
  after this one in run order (EPIC-C *Test*), wrapping to the start of the run, using statuses read
  after the save. If none is left it opens the Run page with "No untested tests left."
  (`role="status"`, `run-no-untested`); if that read fails, it opens the Run page. A refused or failed
  save (AC14) stays on the panel, keeps the values and opens nothing.
- AC6 Permissions: Add result and Pass & Next are not rendered for Viewer, the Test execution panel
  shows the REQ-002.AC3 forbidden page to Viewer, and `add_result_for_case` and
  `add_results_for_cases` return 403 for Viewer, per REQ-002 `record_results`, whoever the test is
  assigned to (REQ-002 role rule).
- AC7 Read-only binds every role (REQ-002 intro "Read-only states", owner decisions Q7 and Q12 A): on
  a closed run of a project that is not completed, `add_result_for_case` and
  `add_results_for_cases` by a Tester, Lead or Admin get the EPIC-C *Closed run* error, not 403 and not a success, and record nothing; the same
  requests by a Viewer get the AC6 **403** (role before state).
- AC8 In a completed project, `add_result_for_case` and `add_results_for_cases` by a Tester, Lead or
  Admin get the EPIC-B intro *Read-only* error, not the AC7 error, and record nothing (the project's
  state is checked first); by a Viewer they get the AC6 **403**.
- AC9 A recorded result sets the project's `last_activity_on` (EPIC-C *Last activity*), once per bulk
  request; a refused request does not.
- AC10 A test whose case has been deleted takes a result like any other, from its snapshot (EPIC-C
  *Run and test IDs*).
- AC11 API. `add_result_for_case/{run_id}/{case_id}` takes `status_id` and optional `comment`,
  `elapsed`, `defects`, `version`, `custom_step_results`, and returns **200** with the result `{ id,
  test_id, status_id, comment, elapsed, defects, version, custom_step_results, created_by,
  created_by_name, created_on (unix seconds) }`; a field with none is null.
  `custom_step_results` is `[ { "status_id": 1, 2, 4, 5 or null } ]`, one entry per snapshot step in
  step order (null = no status); `status_id` of the result is not compared with it. An absent or null
  `custom_step_results` means none, on any template, and is stored as null; any other value is refused
  on a Text test, and `[]` is valid only for a Steps test with 0 steps. For a Steps test the panel
  always sends the full list, with null for a step with no status. Errors are **400**
  `{ "error": "<message>" }`, the first failing check deciding, and nothing is stored: run ID; case ID
  (EPIC-C *Run and test IDs*); "Request body must be a JSON object."; "Field <name> is not accepted."
  (first such field in body order); then the fields table from `status_id` to `version` (for comment:
  type, length, AC4); `custom_step_results` on a Text test → "custom_step_results is not used by the
  Text template."; not a list of the snapshot's step count → "Step results must have one entry per
  step."; an entry that is not exactly of the shape above → "Step status must be one of 1, 2, 4, 5.".
  The role check (AC6) comes before all of these, the state checks (AC8, then AC7) after them.
  `get_results_for_case/{run_id}/{case_id}` returns `{ offset, limit, size, _links, results }`
  (REQ-030.AC3), newest first (`id` descending). `get_test/{test_id}` returns one test as in
  `get_tests`. `get_statuses` returns `{ "statuses": [ { "id", "label" } ] }` with the five of EPIC-C
  *Statuses*, by `id`.
- AC12 Bulk. `add_results_for_cases/{run_id}` takes `{ "results": [ { "case_id", ...AC11 fields } ] }`
  and returns **200** `{ "results": [ ... ] }` in body order. It is all or nothing (REQ-030.AC4).
  After the run ID, a body that is not an object and an unknown body field (as in AC11): `results`
  absent, not a list or empty → "Field :results must be a list with at least one result.". Entries are
  then checked in list order, the first failure deciding: not an object → "Each result must be a JSON
  object."; unknown field; `case_id` (EPIC-C *Run and test IDs*); a `case_id` already in an earlier
  entry → "Field :case_id must not contain the same ID twice."; the AC11 field checks. There is no
  count limit below the 1 MB body limit (REQ-002).
- AC13 Test page `/tests/:test_id` (`view`, `test-page`), opened from the test's title on the Run page
  (`test-link`). It shows `test-case-id`, `test-title`, `test-section`, the latest status
  (`test-status`), the other snapshot fields as the case page shows them (REQ-012.AC11, same
  data-testids), and every result (all pages), newest first, one `result-row` each with
  `result-row-status`, `result-author`, `result-time` (`YYYY-MM-DD HH:mm`, browser time zone),
  `result-row-comment`, `result-row-elapsed`, `result-row-defects`, `result-row-version` ("-" when none)
  and one `result-row-step` "<n>. <status label or ->" per stored step result. With no results: "No
  results yet." (`results-empty`). If the test, its run, its project or its results fail to load:
  "Could not load the test." (`role="alert"`, `test-error`) and no `result-add`. "Add result" (`result-add`) opens the panel; it is rendered only for
  `record_results` on a run that takes results (AC7, AC8). A closed run shows `run-closed-badge`.
- AC14 Test execution panel `/tests/:test_id/execute` (`record_results`). It shows the snapshot as the
  Test page does and one form (`result-form`): "Status" (`result-status`, empty until AC2 or the tester
  chooses), "Comment" (`result-comment`), "Elapsed" (`result-elapsed`), "Defects" (`result-defects`),
  "Version" (`result-version`), for Steps tests one `step-status` select per step, "Add result"
  (`result-save`), "Pass & Next" (`result-pass-next`) and "Cancel" (`result-cancel`). Add result saves
  and opens the Test page; Cancel opens it and stores nothing. Both save buttons are disabled from a
  click until the save fails or the next page has loaded, so a double click stores one result. A save
  that gets a **400** for a field of the table shows its message inline (`result-<field>-error`, field
  name as in the table, `status` for `status_id`); the *Closed run* and *Read-only* errors show in
  `readonly-alert`; any other 400 shows its message, and any status other than 200, 400, 401 or 403 or a
  network error shows "Could not save the result.", in `result-form-alert`; a **403** shows
  `forbidden-alert`. The values are kept. A load failure shows the AC13 `test-error` and no form.
- AC15 On a closed run or in a completed project, the panel URL shows a Tester, Lead or Admin no form,
  only `readonly-alert` with the AC7 or AC8 message, and no role gets `result-add` or
  `result-pass-next`. A result that arrives together with `close_run` or with completing the project is
  either stored before it or refused with that state's error (EPIC-C *Closed run*). Viewer still gets
  the forbidden page (AC6).
- AC16 A status on the Run page, the Test page and in result rows is a REQ-040.AC6 badge with its label:
  Passed `success`, Failed `danger`, Blocked and Retest `warning`; Untested is plain text. `result-add`
  and `result-save` are `btn-primary`, `result-pass-next` is `btn`, and `result-<field>-error` is
  `field-error` (REQ-043.AC4).
- AC17 `PAGE_ROUTES` holds `/tests/:test_id` and `/tests/:test_id/execute`, and both pages have the
  titles, breadcrumbs and active item of EPIC-C *Page titles and navigation*.
- Depends on: REQ-021 (runs, closing a run), REQ-010 (completed project, for AC8), REQ-012 (field
  rules), REQ-040 (badges) · Out of scope: per-step comments or actual results, defect links, editing
  or deleting a result, restoring the panel form after a new sign-in (REQ-008 ships and proves it).

### REQ-023 Run reporting
Every role (PER-001 to PER-004) reads a run's progress and exports its results, to report on the run.
Shared rules: EPIC-C intro *Run*, *Test*, *Run and test IDs*, *Statuses*, *Figures* and *Routes and
pages*.
- AC1 Above the tests, the Run page shows `run-figures`: for each status, in the order Passed, Failed,
  Blocked, Retest, Untested, the text "<label> <count> (<n>%)" (`run-count-passed`,
  `run-count-failed`, `run-count-blocked`, `run-count-retest`, `run-count-untested`; a status with no
  test is shown with 0), then "Pass rate <n>%" (`run-pass-rate`), "<n>% complete" (`run-complete`) and
  one single-colour progress bar (`run-progress`, `role="progressbar"`, `aria-label="Run progress"`,
  `aria-valuemin` 0, `aria-valuemax` 100, `aria-valuenow` = % complete). Its fill
  (`run-progress-fill`, `--color-accent` on a `--color-nav-bg` track) is % complete wide. The figures
  are plain text, not the badges of REQ-022.AC16. They are computed from the tests the page has
  loaded, so they match its rows. While the run or its tests are loading, or after either fails to
  load (REQ-021.AC12), no figure and no bar is shown.
- AC2 On the Runs page every `run-row`, open or closed, also shows "Pass rate <n>%" (`run-pass-rate`)
  and "<n>% complete" (`run-complete`), computed from the run's status counts (*Run*). Where the rows are a
  table, the two new columns have the headers "Pass rate" and "Complete". Order, badge and empty state
  stay as in REQ-021.AC11.
- AC3 The CSV export has this header row and then one row per test of the run, Untested tests
  included, in *Test* order:
  `case_id,title,section,status,comment,elapsed,defects,version,tested_by,tested_on`. `case_id` is
  "C<id>"; `title` and `section` are the snapshot's `title` and `section_name`; `status` is the status
  label. The other six columns come from the test's latest result (highest `id`) and are empty for a
  test with none, and where the result has none: `comment`, `elapsed` (as stored, for example
  `1h 30m`), `defects`, `version`, `tested_by` (the author's name) and `tested_on` (UTC,
  `YYYY-MM-DDTHH:mm:ssZ`). Earlier results and step results are not exported.
- AC4 The CSV file is UTF-8 with a byte order mark, comma separated, and every row, the last
  included, ends with CRLF. A cell is quoted only when it contains a comma, a double quote, CR or LF,
  and a double quote inside it is doubled (RFC 4180). A cell whose text starts with `=`, `+`, `-`, `@`,
  tab or CR gets a leading apostrophe (`'`) before quoting.
- AC5 The JUnit export is one `<testsuites>` holding one `<testsuite name="<run name>">`, with one
  `<testcase name="C<case_id> <title>" classname="<section_name>" time="<seconds>">` per test in *Test*
  order. `time` is the latest result's `elapsed` in whole seconds (`1m 30s` → 90), 0 when there is none.
  By latest status a testcase has: Passed, no child; Failed, `<failure message="<comment>"/>`; Blocked,
  `<skipped message="<comment>"/>`; Retest, `<skipped message="Retest"/>`; Untested,
  `<skipped message="Untested"/>`. The `testsuite` also has `tests` (the number of testcases),
  `failures` (Failed), `errors="0"`, `skipped` (Blocked, Retest and Untested together) and `time` (the
  sum of the testcase times). The file is UTF-8 with an XML declaration; markup characters are
  escaped; a tab, LF or CR in an attribute is written as `&#9;`, `&#10;` or `&#13;`; a character that XML
  1.0 does not allow is replaced by U+FFFD.
- AC6 `GET /api/v2/export_run/{run_id}?format=csv` or `junit` returns **200** with the whole file (no
  paging), `Content-Type` `text/csv; charset=utf-8` or `application/xml; charset=utf-8`, and
  `Content-Disposition: attachment; filename="run-<run_id>.csv"` or `filename="run-<run_id>.xml"`. The
  file shows the run's tests and their results as of one moment. After the REQ-002 authentication and
  role checks, errors are **400** `{ "error": "<message>" }`, in this order: the run ID (*Run and test
  IDs*); `format` missing, sent more than once or any other value (case-sensitive) → "Field :format
  must be csv or junit.". Other query parameters are ignored.
- AC7 Once the run has loaded, the Run page has the buttons "Export CSV" (`run-export-csv`) and
  "Export JUnit" (`run-export-junit`), class `btn`. A click fetches the AC6 file as a data request (a
  **401** follows REQ-009.AC7) and saves it under the AC6 filename; both buttons are disabled while an
  export is pending. A **403** shows `forbidden-alert`; any status other than 200, 401 or 403, or a
  network error, saves no file and shows "Could not export the run." (`role="alert"`,
  `run-export-alert`). Starting another export removes the alert.
- AC8 Every role, Viewer included, sees the figures and both export buttons and calls `export_run`
  (REQ-002 `view`), on an open run, on a closed run and in a completed project. An export changes
  nothing, `last_activity_on` included.
- AC9 Every response that returns a run also has its status counts (*Run*), which include every
  result recorded before the request. The Run and Runs pages request their data again each time they
  are opened.
- AC10 In a project with one run of 5,000 tests, each test with two results whose comments are 100
  characters long, `get_runs`, `get_run` and `export_run` (each format) are each answered in under 1 s
  (NFR-1, server time only; the browser's drawing time is not measured).
- Depends on: REQ-021, REQ-022, REQ-009 (401 on a data request) · Out of scope: an Overview page,
  charts, a summary across runs or projects, scheduled or PDF export, step results and result history
  in an export, importing an exported file back (`import_junit` would record its skipped tests as
  Blocked).

### REQ-024 Run case picker filters
A Lead or Admin (PER-002, PER-001) narrows the "Selected cases" checklist of the Add run page
(REQ-021.AC10) with the REQ-013 filters, to pick the cases of a run from a large project. It uses the
`get_cases` query params of REQ-013.AC5 and adds no route and no action. "Set" and "no filter" are as
in REQ-013.
- AC1 With "Selected cases", once the first, unfiltered load has succeeded, the page shows the six
  REQ-013.AC1 controls with the same `data-testid`s, options, "Clear filters" and 250-character
  limits; with "All cases" they are not rendered. Switching to "All cases" and back keeps the applied
  filter values and the ticks, and the list matches the controls; text not yet applied is dropped. A
  run added with "All cases" has every case of the project, whatever the filters were.
- AC2 With a filter set, the checklist shows exactly the cases `get_cases` returns for those params
  (matching per REQ-013.AC3; the Section filter includes subsections, REQ-013.AC4), from all pages,
  each as in REQ-021.AC10. Only sections that contain a match, and their ancestors, have a heading, in
  tree order at their own depth; with no match there is no heading. The page also shows `cases-count`
  as in REQ-013.AC2 and, with none matching, "No test cases match." (`cases-no-match`). With no
  filter set, neither of the two is rendered, and "Clear filters" shows all cases again. This replaces
  the REQ-021.AC10 rule "lists every case of the project once" only while a filter is set; the rest of
  REQ-021.AC10 is unchanged.
- AC3 Applying a filter never changes what is ticked: a ticked case that a filter hides stays ticked
  and is part of the run, and showing it again shows it ticked. `run-selected-count` counts every
  ticked case. When a filter hides m ticked cases (m of 1 or more: ticked cases not in the loaded
  filtered list) it reads "<n> selected (<m> hidden by filters)"; with none hidden, and while a load
  is pending or has failed, it reads "<n> selected". When an unfiltered load completes (the first one
  or a later one, such as after "Clear filters"), ticks of cases that are not in it are removed and
  the count follows. A filtered load never removes a tick.
- AC4 The first, unfiltered load is REQ-021.AC10 unchanged (`cases-loading`, `run-load-error`,
  `run-save` disabled). After it has succeeded, each filter change and each click on "Clear filters"
  sends a new request, also when no filter is set; each such request reads the sections as well as the
  cases. The section options and headings change only when both the sections and the cases have
  loaded; after a failure the controls keep their options and values. While it is pending,
  `cases-loading` replaces the checklist; if it fails with any status other than 401, or with a network error, "Could not load test cases." (`role="alert"`,
  `cases-error`) replaces it, and `run-load-error` is not shown for it. In both states the controls
  with their values, the ticks and `run-selected-count` stay, and neither state disables `run-save`:
  "Add run" sends every ticked case. The next filter change or click on "Clear filters" sends the
  request again. A change of any filter abandons the responses for earlier values (as REQ-013.AC7).
  A save that fails (REQ-021.AC10) keeps the filter values as well as the ticks.
- AC5 Select changes apply at once; the text inputs apply on Enter or 300 ms after the last keystroke
  (as REQ-013.AC7). Neither Enter in a filter input nor "Clear filters" submits the run. The filters
  are not kept in the URL.
- AC6 Speed is REQ-013.AC6 (NFR-1), proven by REQ-013-TC-035 on the same `get_cases` params; this REQ
  adds no speed test. The browser's drawing time is not measured (accepted risk, as REQ-021.AC10).
- AC7 Tester and Viewer get the forbidden page (REQ-021.AC6), and in a completed project the page
  shows no form (REQ-021.AC7): no filter controls are rendered and no `get_cases` request is sent.
- Depends on: REQ-021, REQ-013 · Out of scope: select-all, saved filters, sort, filters in the URL,
  restoring the Add run form after a new sign-in (REQ-008 ships and proves it; the ticks are restored,
  the filters are not).

## Epic D — API & automation

### REQ-030 REST API (TestRail-compatible subset)
Base path `/api/v2`. Endpoints: the Epic B routes listed in EPIC-B intro *Routes* (`get_projects`,
`get_project`, `add_project`, `update_project`, `get_sections`, `get_section`, `add_section`,
`update_section`, `move_section`, `delete_section`, `get_cases`, `get_case`, `get_history_for_case`, `add_case`, `update_case`,
`delete_case`, `copy_cases_to_section`, `move_cases_to_section`), and `get_runs/{project_id}`,
`get_run/{run_id}`, `get_assignable_users`, `add_run/{project_id}`, `close_run/{run_id}`,
`get_tests/{run_id}`, `get_test/{test_id}`, `export_run/{run_id}`, `add_result_for_case/{run_id}/{case_id}`,
`add_results_for_cases/{run_id}`, `get_results_for_case/{run_id}/{case_id}`, `get_statuses`.
- AC1 JSON in/out, except the **200** body of `export_run` (a CSV or XML file, REQ-023.AC6); validation
  errors → **400** `{ "error": "<message>" }`.
- AC2 Unknown IDs → **400** with `"Field :<name> is not a valid ID."` (TestRail style).
- AC3 `get_*` list endpoints, except `get_assignable_users` and `get_statuses` (REQ-022.AC11), support `limit` (≤250) and `offset`, return `{ offset, limit, size, _links, <items> }`.
- AC4 Bulk result endpoint is atomic: any invalid entry rejects the whole request.
- AC5 Permissions: each endpoint needs the REQ-002 action of its catalogue row (every `get_*` but
  `get_assignable_users`, `get_statuses` included, and `export_run`: `view`; `add_project`, `update_project`: `manage_projects_users`; `get_assignable_users`,
  `add_run`, `close_run`: `manage_milestones_runs`; `add_section`, `update_section`, `move_section`, `delete_section`, `add_case`,
  `update_case`, `delete_case`, `copy_cases_to_section`, `move_cases_to_section`:
  `edit_cases_sections`; `add_result_for_case`, `add_results_for_cases`: `record_results`); a caller
  without it gets the REQ-002.AC2 403, before the AC1 and AC2 400 checks (REQ-002 intro "Order of
  checks").

### REQ-031 Automation import
- AC1 `POST /api/v2/import_junit/{run_id}` maps `<testcase name="C123 ...">` to case 123 and
  records Passed/Failed/Blocked(skipped), with the comment of EPIC-C *Result comment* for Failed and
  Blocked. The number is looked up among the run's tests (EPIC-C *Run and test IDs*); a number with no
  test in the run is unmapped (AC2). A successful
  import sets last activity (EPIC-C *Last activity*).
- AC2 Unmapped test cases are reported in the response, not silently dropped.
- AC3 Permissions: `import_junit` returns 403 for Viewer, per REQ-002 `record_results`, and records
  nothing.
- AC4 Read-only binds every role (REQ-002 intro "Read-only states", owner decisions Q7 and Q12 A):
  `import_junit` on a closed run of a project that is not completed by a Tester, Lead or Admin gets the
  EPIC-C *Closed run* error, not 403 and not a success, and records nothing; by a Viewer it gets the AC3 **403**
  (role before state).
- AC5 `import_junit` in a completed project by a Tester, Lead or Admin gets the EPIC-B intro *Read-only*
  error, not the AC4 error, and records nothing; by a Viewer it gets the AC3 **403**.
- Depends on: REQ-021 (runs, closing a run), REQ-010 (completed project, for AC5).

## Epic E — Look and feel

Rules shared by REQ-040 to REQ-049; the stories cite them by name (owner decisions 2026-12-21, soft
blue theme and layout "option B", in `artifacts/refinement/EPIC-E/epic.md`). Values marked "assumed"
are listed in its Assumptions and not yet confirmed.
- *Theme*: a soft blue theme. Every colour value is a token in the token file (REQ-040.AC1), and
  nothing else in `apps/web/src` writes a colour that the scan can see (REQ-043.AC1). Spacing, type
  sizes and radii use the scale tokens of REQ-040.AC2; they are used, not scanned. Fixed layout sizes
  that a story names (nav width, column width, outline and border widths, font weights) are written
  where the story says, are not tokens and are not scanned.
- *Verification* (owner decision 2026-12-21): a look-and-feel AC is checked in two parts, and the AC
  names each. The *L1 part* is a Vitest test (jsdom) on DOM, attributes, class names and the text of
  the stylesheets (for example "the rule for `.btn-primary` declares `var(--color-on-accent)`"); jsdom
  has no layout and does not resolve `var()`, so an L1 test never asserts a computed colour or a width.
  The *browser-run part* is a written case with steps (`do` and `check`) that the agent
  (`qa-browser-execution`) runs in Claude in Chrome: computed colours, the focus ring, scroll widths at
  the *Supported widths*, title wrapping. It is not automated in `ci`, adds no Playwright spec, and
  changes no signed-off J1 or J2 case. The browser-run part runs in Chrome only. WebKit (NFR-4) layout
  is not verified in v1: the owner accepts that risk (decision 2026-12-21), and the L1 tests do not
  depend on the browser. A browser-run case here is not one of the journeys J1 to J5: its case record
  has `layer` "L4", the `persona` named in the AC, no journey and `automation` "browser-run". It is
  an approved deviation, allowed for Epic E visual checks only (owner decision 2026-12-21;
  `docs/testing-principles-bindings.md` Deviations).
- *Page pattern*: every page, current and future, has the same parts in the same place and style
  (REQ-042): exactly one visible `h1` page title in the title band, a breadcrumb above it on every
  page with a project context, and a browser tab title equal to the page title. A page that is added
  later follows the pattern as part of its own REQ (REQ-042.AC6).
- *App shell*: a signed-in user's pages are shown inside the app shell: the side nav on the left and
  the content area on the right, the title band at the top of the content area (REQ-041).
- *Screen states*: the shell and the title of each state of the app (the REQ-041 and REQ-042 ACs
  cite this table; "known user" is REQ-009 *Known user*):

  | State | Shell and side nav | Title band `h1` and tab title |
  |---|---|---|
  | First `GET /api/auth/me` pending, no known user, on any route but Sign in (REQ-009.AC1) | no | "Loading" |
  | On Sign in: its own `GET /api/auth/me` pending (REQ-009.AC10), or no live session | no | "Sign in" |
  | Known user, a page of REQ-042.AC2 | yes | that page's title |
  | Known user, forbidden page (REQ-002.AC3) | yes | "Not allowed" (assumed) |
  | Known user, "Not found" (EPIC-B intro) | yes | "Page not found" (assumed) |
   | Known user, a page's own data failed to load (REQ-042.AC9: "Could not load the sections.", "Could
  not load the case.") | yes | "Something went wrong" |
   | Load error, known user (REQ-009.AC9 raised by an AC8 re-check) | yes, "Projects" and (Admin)
  "Users" only | "Something went wrong" |
  | Load error, no known user (REQ-009.AC9 at app load) | no | "Something went wrong" |

  A row other than "a page of REQ-042.AC2" overrides *Project context*, also on a project route (for
  example the forbidden page on `/projects/1/cases/new`, "Page not found" on `/projects/999`, a load
  error on a case page; owner decision 2026-12-21): the side nav shows only "Projects" and, for an
  Admin, "Users", no item is active, and there is no breadcrumb. The sign-in page and the states
  without a shell show the title band with no side nav and a centred content column (REQ-041.AC7).
- *Project context*: a page has a project context when its route has `:project_id`, when it shows a
  case (`/cases/:case_id` and `/cases/:case_id/edit`; the project is the case's project, known once the
  case has loaded), or when it shows a run or a test (EPIC-C *Routes and pages*; known once that has
  loaded). On such a page the side nav shows the project items "Cases" and "Runs", the active item is
   "Runs" on the run and test pages (EPIC-C *Page titles and navigation*) and "Cases" on the others,
  and the breadcrumb starts "Projects / <project name>".
  A page with no project context shows only "Projects" and, for an Admin, "Users".
- *Header wording* (owner decision 2026-12-21): in REQ-001, REQ-002, REQ-006 and REQ-009 the words
  "the header" and "header link" mean the app shell: the display name, "Sign out" and the nav links
  are in the side nav (REQ-041.AC2, AC8). The same reading covers the step text of the signed-off cases
  (for example "Click 'Sign out' in the header"). Those REQs and cases are not edited and not signed
  off again; their `data-testid`s stay, except `nav-home` (REQ-041.AC2).
- *Source scan*: a scan reads `apps/web/src/**/*.{css,ts,tsx}` except `*.test.*` files, the token file
  and the scanner itself (`apps/web/src/theme/scan.ts`, path assumed). It is a pure function
   `scan(path, text)` of the file text, so L1 tests it with strings. REQ-042 creates and tests the
  file walker and the heading rule
   (REQ-042.AC7); REQ-043 adds the colour rules to the same file and reuses the walker (REQ-043.AC2).
  In `.css` files it checks declaration values: a declaration ends at
  `;` or `}`, comments and strings are skipped, selectors such as `a:hover` are not declarations, and
  the text inside `url(...)` is skipped. In `.ts` and `.tsx` files it checks the values of properties
  in a `style={{ }}` or `style: { }` object and in `css` and `style` template literals, and the JSX
  attributes `fill`, `stroke`, `color`, `stopColor` and `floodColor`. A *colour literal* is a whole
  CSS value token that is a hex colour (`#` followed by 3, 4, 6 or 8 hex digits), a colour function
  (`rgb(`, `rgba(`, `hsl(`, `hsla(`, `hwb(`, `lab(`, `lch(`, `oklab(`, `oklch(`, `color(`,
  `color-mix(`), or one of the CSS named colours (the list in the scanner, case-insensitive), also
  inside the fallback of `var(--x, <fallback>)`. Allowed values: `var(--x)`, `transparent`,
  `currentColor`, `inherit`. Not counted: `href="#add"`, `url(#fed)`, JSX text such as "Navy", class
  names such as `.tan`, `data-testid` values such as `gold`. Not detected: a colour held in a variable
  or constant.
- *Contrast*: WCAG 2.1 AA (NFR-2): text and its background 4.5:1 at least (3:1 for text of 24 px or
  more, or 18.66 px or more in bold); the focus indicator and the border of an input against the
  background next to it 3:1 at least. A purely decorative line (the title band's hairline) is exempt.
  Every text and background pair is listed once, in REQ-040.AC3, and a component sets text on a
  background only as a pair of that list (REQ-043.AC3 checks the single-block case).
- *Status is never colour alone*: a status (a badge, a result status, "Completed") always shows its
  text label; its colour only supports it. There are three status colour pairs (success, warning,
  danger, REQ-040.AC1); REQ-022 later maps its result statuses to them. A badge without a text label
  does not exist (REQ-040.AC6). Delete buttons and `role="status"` success messages stay plain (owner
  decision 2026-12-21); every `role="alert"` error uses the danger pair (REQ-043.AC4).
- *Supported widths* (owner decision 2026-12-21): the layout is verified at viewport widths of 1024 px
  and 1440 px, in Google Chrome, and has no horizontal page scroll at either. WebKit (NFR-4) layout
   is not verified in v1 (accepted risk, see *Verification*). Narrower viewports are not supported in
  v1. For REQ-044 to REQ-049, "no horizontal page scroll" also requires `app-content.scrollWidth`
  (`app-content-plain` on a state without the shell) to be at most its `clientWidth`, because the
  content area scrolls on its own. The stories cite this rule.
- *`data-testid`s* (NFR-3): `app-shell`, `side-nav`, `side-nav-user`, `skip-to-content`,
  `nav-projects`, `nav-cases`, `nav-runs`, `nav-admin-users` (REQ-002.AC1),
  `app-content`, `app-content-plain`, `title-band`, `breadcrumb`, `breadcrumb-item` (one per item),
   `page-title`, `page-actions`, `table-scroll`. Existing page roots and controls keep their
  `data-testid`s, except `nav-home` (the
  app-name link in `Layout.tsx`), which is removed (owner decision 2026-12-21; no case or test uses it).
- *Layout* (REQ-044 to REQ-049; mockup https://claude.ai/artifact/A42RKWTnzaRoVJMgps3Xzw, where
  the mockup and a story differ the story wins): a page is built from the shared parts of REQ-044. It
  keeps every field, column, text, `data-testid`, role rule and state its earlier REQ gives it, unless
  a layout story names the change. The *Theme*, *Contrast*, *Supported widths*, *Screen states* and
  *Verification* rules bind the layout stories: no new colour token, and Delete buttons stay `btn`.
- Not in v1 for any story: a dark theme (owner decision 2026-12-21), a user-selectable theme, a
  collapsing or mobile navigation, a logo or branding, animations.

### REQ-040 Design tokens and theme
The product owner wants one soft blue look, defined once, so that a colour is changed in one place and
every pair of colours is checked for contrast. Delivers the token file, the contrast test, the base
styles, the focus ring and the badge component; the shell is REQ-041, the titles REQ-042, the colour
scan and the retrofit of existing pages REQ-043. Token file: `apps/web/src/theme/tokens.css` (assumed
path), CSS custom properties on `:root`. Layers per *Verification*.
- AC1 The token file defines these colour tokens and no other `--color-*` token, each with exactly
  this value (compared case-insensitively, in the 6-digit form: `#FFF` is not `#FFFFFF`; the *Use*
  column is guidance and is not tested). Owner palette 2026-12-21; `--color-surface`,
  `--color-on-accent`, `--color-border`, the disabled and the status rows are assumed.

  | Token | Value | Use |
  |---|---|---|
  | `--color-surface` | `#FFFFFF` | content area, cards, inputs, active nav pill |
  | `--color-nav-bg` | `#E3EEF9` | side nav |
  | `--color-band-bg` | `#F3F8FD` | title band |
  | `--color-band-border` | `#C9DDF2` | title band bottom hairline |
  | `--color-accent` | `#1F5E9E` | active nav text, links, primary button background, focus ring |
  | `--color-on-accent` | `#FFFFFF` | text on `--color-accent` |
  | `--color-text` | `#1B3A57` | body text, `h1` |
  | `--color-text-secondary` | `#4F6D8A` | breadcrumb, hints |
  | `--color-border` | `#4F6D8A` | border of an input and of a button |
  | `--color-disabled-text` / `--color-disabled-bg` | `#4F6D8A` / `#E3EEF9` | a disabled control |
  | `--color-success-text` / `--color-success-bg` | `#1E6B3A` / `#E6F4EA` | success status |
  | `--color-warning-text` / `--color-warning-bg` | `#7A4B00` / `#FFF4DB` | warning status |
  | `--color-danger-text` / `--color-danger-bg` | `#9B1C1C` / `#FDECEC` | error status, alerts, inline error text (on `--color-surface` too) |

  A token is read through `var(--token-name)`. L1 part: a test reads the token file and fails for a
  missing token, a wrong value or an extra `--color-*` token (this also covers AC2).
- AC2 The token file defines the scale tokens (assumed values), in `px` (not `rem`): spacing
  `--space-1` … `--space-7` = 4px, 8px, 12px, 16px, 24px, 32px, 48px; type `--font-size-small` 14px,
  `--font-size-body` 16px, `--font-size-title` 28px, `--font-weight-title` 600, `--font-family`
  `system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`; radius `--radius-sm` 4px, `--radius-md`
  8px, `--radius-pill` 999px. No font is downloaded: an L1 test finds no `@font-face` and no font URL
  in the *Source scan* file set (no `*.test.*` file, not the token file, not the scanner) and finds no
  font `<link>` and no `@import` of a font in `apps/web/index.html`.
- AC3 A test (L1) reads the token file and computes the WCAG 2.1 contrast ratio of every pair in
  `CONTRAST_PAIRS` (one list in `apps/web/src/theme`; each entry is tagged `text`, minimum 4.5, or
  `non-text`, minimum 3; the *Contrast* rule gives the minimums). The ratio function returns 21.00 for
  `#000000` on `#FFFFFF`, 4.54 for `#767676` on `#FFFFFF` and 4.48 for `#777777` on `#FFFFFF`; with the
  fixture pair `#777777` on `#FFFFFF` the check fails when the pair is tagged `text` and passes when it
  is tagged `non-text`. The check compares unrounded ratios. It fails when a pair names a token that is
  not in the token file (token values are parsed as in AC1), and for a `--color-*` token that is in
  no pair and not in the exempt list (`--color-band-border`). The list holds at least these pairs, with
  the ratios they give today (2 decimals), tagged `text`: `--color-text` on `--color-surface` 11.74, on
  `--color-nav-bg` 9.98, on `--color-band-bg` 10.98; `--color-text-secondary` on `--color-surface` 5.40,
  on `--color-band-bg` 5.06, on `--color-nav-bg` 4.60; `--color-accent` on `--color-surface` 6.66, on
  `--color-nav-bg` 5.67, on `--color-band-bg` 6.23; `--color-on-accent` on `--color-accent` 6.66;
  `--color-danger-text` on `--color-surface` 8.15; each status text on its own background 5.74
  (success), 6.78 (warning), 7.14 (danger); `--color-disabled-text` on `--color-disabled-bg` 4.60; and,
  tagged `non-text`, `--color-border` on `--color-surface` 5.40, on `--color-band-bg` 5.06, on
  `--color-nav-bg` 4.60, and `--color-accent` (focus ring) on those three backgrounds and on
  `--color-danger-bg` 5.83.
- AC4 The theme folder holds the global base styles (`apps/web/src/theme/base.css`, assumed path),
  loaded by the app: `body` colour `--color-text`, background `--color-surface`, font family
  `--font-family` and size `--font-size-body`. L1 part: a stylesheet-text test finds these four
  declarations with `var(...)`. Browser-run part: on `/projects`, as any signed-in user (PER-003), the
  computed `color` of the page body is `rgb(27, 58, 87)`. Button colours are REQ-043.
- AC5 Every link, button, input, textarea, select and checkbox that matches `:focus-visible` shows a
  2 px solid outline in `--color-accent` with a 2 px offset; a link or button focused by a mouse click
  shows no outline; a text input or textarea shows it on any focus (browser rule). L1 part: a
  stylesheet-text test finds the `:focus-visible` rule with `outline: 2px solid var(--color-accent)`
  and `outline-offset: 2px`, and no `outline: none` or `outline: 0` in `apps/web/src` (`.css` files and
  `style` objects, as in *Source scan*) except in a rule whose selector contains `:not(:focus-visible)`. Browser-run part (Claude in Chrome): Tab to a link and a button shows
  the ring; a click on a button shows none; a click in the Email input on Sign in shows it.
- AC6 Badge props: `label` (string, required), `status` (`'success' | 'warning' | 'danger'`,
  required) and `data-testid` (string, required; set on the root element). The `tsc` check rejects a missing `label`
  and an unknown `status` (`@ts-expect-error` for each). A `label` that is empty or only white space
  after trimming renders no element. Status S puts the class `badge-S` on the root element and no other `badge-*` class; the rule for
  `.badge-S` declares `color: var(--color-S-text)` and `background: var(--color-S-bg)` (`S` is `success`,
  `warning` or `danger`; stylesheet in `apps/web/src/theme/components.css`, assumed path). An L1 test
  renders each status and finds the label text, the `data-testid`, the class, and (stylesheet-text test)
  the three rules.
- Depends on: none · Out of scope: the layout (REQ-041), page titles (REQ-042), the colour scan, the
  role classes and the retrofit (REQ-043), the colours of result statuses (REQ-022 maps its statuses to
  the three pairs of AC1 and keeps the AC6 label rule), dark theme.

### REQ-041 App shell and navigation
A signed-in user (PER-001 to PER-004) finds every page through a pale blue side nav that always shows
where they are. Items come from one pure list function, `navItemsFor(role, pageRoutes,
projectContext)` in `apps/web`, over the entries (label, route in `PAGE_ROUTES`, REQ-002 action) of
AC2, so L1 can test it with a fake `PAGE_ROUTES`. It applies the shell to the pages that exist; their
colours are REQ-043. Layers per *Verification*.
- AC1 In the states of *Screen states* with a shell, the page renders inside `app-shell`: `side-nav`
  on the left, 240 px wide (assumed), and `app-content` (a `main` landmark) to its right. In the states
  without a shell `side-nav` and `app-shell` are not in the DOM. L1 part: the DOM above, and a
  stylesheet-text test of `apps/web/src/shell/shell.css` (assumed path; the elements carry the classes
  `.side-nav`, `.app-content` and `.app-content-plain` as well as their `data-testid`) that `.side-nav`
  declares `var(--color-nav-bg)` and `width: 240px`, and `.app-content` `var(--color-surface)`. Browser-run part: computed `background-color` of
  `side-nav` `rgb(227, 238, 249)` and of `app-content` `rgb(255, 255, 255)`.
- AC2 `side-nav` holds `nav[aria-label="Main"]` and, below it, the user area (AC8). The `nav` holds
  links, each an `<a href>`, in this order: "Projects" (`nav-projects`, `/projects`, action `view`);
  on a page with a project context (*Project context*) "Cases" (`nav-cases`, `/projects/:project_id`,
  `view`) and "Runs" (`nav-runs`, `view`); then "Users"
  (`nav-admin-users`, `/admin/users`, `manage_projects_users`, REQ-002.AC1). "Runs" is
  rendered only when its list route is in `PAGE_ROUTES` (REQ-021 adds it). An item the
  role does not have the action for, or whose route is not in `PAGE_ROUTES`, is not in the DOM
  (REQ-002.AC1). The Repository and Add case show the project items at once, with `:project_id` from the
  URL, and remove them when the page becomes forbidden, "Page not found" or a data failure (*Screen
  states*); on a case page they are not in the DOM until the case has loaded. On a page with no
  project context, and in every state of *Screen states* that is not a page of REQ-042.AC2, the
  project items are not in the DOM. For a Lead, Tester or Viewer there is no "Users". The app-name
  link `nav-home` of `Layout.tsx` is removed, and "Projects" is the first link (owner decision
  2026-12-21; no case or test uses `nav-home`).
- AC3 The active item is the one this list gives: "Projects" on `/projects`; "Users" on `/admin/users`;
  "Cases" on the repository and case pages (`/projects/:project_id`,
  `/projects/:project_id/cases/new`, `/cases/:case_id`, `/cases/:case_id/edit`); "Runs" on the run and
  test pages of EPIC-C *Routes and pages*; no item in the states
  that *Screen states* names as having no active item. The active item has `aria-current="page"`,
  `data-active="true"`, background `--color-surface` with radius `--radius-pill`, text `--color-accent`
  and font weight 600; no other item has these. An inactive item has text `--color-text`, background
  transparent and font weight 400.
- AC4 Selecting an item navigates to its route in the app without a full page reload, and the
  browser's Back returns to the previous page. When the current pathname equals the item's route,
  selecting it keeps the page and adds no history entry. On Add case, the Case page and Edit case,
  selecting "Cases" navigates to `/projects/:project_id` (owner decision 2026-12-21).
- AC5 Keyboard (NFR-2): the first focusable element on every shell page is a link "Skip to content"
  (`skip-to-content`), visible only while it has focus, that moves focus to `app-content` on Enter; then
  Tab visits the nav items in display order, then "Sign out" (AC8), then the content. Enter on a
  focused item activates it. Focus is visible (REQ-040.AC5).
- AC6 At the *Supported widths*, on `/projects`, `/projects/:project_id` and `/admin/users`, the page
  has no horizontal scroll (`document.documentElement.scrollWidth` at most `clientWidth`) and the side
  nav keeps its 240 px width. `app-content` has `overflow-x: auto`: a test element 2000 px wide placed
  in it gives `app-content.scrollWidth > clientWidth` and the page no horizontal scroll. The side nav is
  the full viewport height and stays in place while `app-content` scrolls vertically. L1 part: the
  stylesheet-text test of AC1 also finds `overflow-x: auto` on `.app-content`. Browser-run part
  (Claude in Chrome, 1024 and 1440 px; the steps are plain text steps, as the case schema has no viewport,
  scroll or computed-style operation: resize the window to the width, add a 2000 px wide element in
  `app-content` with the browser's developer console, scroll `app-content` to its end, and check by
  reading the page that `side-nav-user` is still inside the viewport and the page has no horizontal
  scroll).
- AC7 In a state without a shell the page is one `main` element (`app-content-plain`) whose first
  child is `title-band`. Its width is the smaller of 480 px and the viewport, its left and right margins
  are equal (±1 px), and `body` background is `--color-surface`. L1 part: the DOM and the stylesheet
  text (`.app-content-plain` declares `max-width: 480px` and `margin-inline: auto`). Browser-run part: the measured margins.
- AC8 The user area (`side-nav-user`) is the last child of `side-nav`, at the bottom of the viewport,
  outside the "Main" `nav`; it holds the user's display name (`current-user-name`, REQ-001.AC2) and
  the "Sign out" button (`sign-out`, REQ-006) on every shell page, for every role (owner decision
  2026-12-21; *Header wording*), and is not rendered in a state without a shell.
- Depends on: REQ-040 (tokens), REQ-009 (`PAGE_ROUTES`, known user), REQ-002 (`can`, forbidden page);
  the J1 L4 cases (REQ-001-TC-058, REQ-006-TC-021, TC-022) find the name and Sign out by `data-testid`
  (confirmed, epic review 2); the browser-run cases are a bindings §7 item for human approval at
  sign-off · Out of scope: collapsing or mobile nav, a project switcher, notifications, search, a
  footer, a branding link.

### REQ-042 Page title pattern
Every page tells the user where they are: one page title, a breadcrumb when the page has a project
context, and a matching browser tab title, the same on every page. The title band is the component that
holds them (`apps/web`, assumed path `apps/web/src/components/TitleBand.tsx`). Layers per
*Verification*.
- AC1 Every page has exactly one `<h1>` (`page-title`), and it is inside `title-band`, which is the
  first element of `app-content`, or of `app-content-plain` where there is no shell (*Screen states*).
  The band has background `--color-band-bg` and a bottom border of 1 px `--color-band-border`. Page
  content uses `h2` and below. `page-title` has font size `--font-size-title` (28px), weight
  `--font-weight-title` (600) and colour `--color-text`. What an `h1` holds today moves out of it: the
  "Completed" badge (`project-completed-badge`) sits in `title-band` right after `page-title`, outside
  the `h1`; on the case page `case-id` and `case-title` (REQ-012.AC11) are in the content, `case-title`
  under an `h2`; their `data-testid`s and texts are unchanged. L1 part: each page's test finds exactly
  one level-1 heading (`getByRole('heading', { level: 1 })`) with the AC2 text, and a stylesheet-text
  test finds the band and title rules with the token names. Browser-run part: computed `h1` colour
  `rgb(27, 58, 87)`, size 28px, weight 600, and band background `rgb(243, 248, 253)`.
- AC2 The `page-title` text of each page is (current pages, derived from REQ-001, 002, 009, 010, 012;
  the states without a page are in *Screen states*):

  | Page | Route | Title text |
  |---|---|---|
  | Sign in | `/signin` | "Sign in" |
  | Projects dashboard | `/projects` | "Projects" |
  | Repository | `/projects/:project_id` | the project's name; "Loading" until it is loaded |
  | Add case | `/projects/:project_id/cases/new` | "Add case" |
  | Case page (REQ-012.AC11) | `/cases/:case_id` | "Case C<id>" (owner decision 2026-12-21) |
  | Edit case | `/cases/:case_id/edit` | "Edit case C<id>" |
  | Users | `/admin/users` | "Users" |

  `<id>` is the `case_id` URL segment as the router decodes it. A segment that `positiveInteger` (the
  function the API uses, moved to `packages/core` so the UI shares it; it accepts `/^[1-9]\d*$/` and
  safe integers only) rejects (`abc`, `007`, `9007199254740993`) is not an assigned case ID: after the
  page's role check (REQ-002 *Restricted pages*; Edit case shows the forbidden page to a Viewer
  first), the page shows "Page not found" (*Screen states*) with no data request, and never a title
  such as "Case Cabc". A valid segment gives the title at
  once; only the project name (and, on the Run and Test pages, the run name: EPIC-C intro) can be "Loading" (the Repository title, AC3's project item). The
  forbidden page and "Not found" keep the content text their REQs give; their titles differ from it
  ("Not allowed", "Page not found"). Tests find text through `page-title`, `app-load-error` or the
  status element, not through page-wide text.
- AC3 A page with no project context and every state of *Screen states* that is not a page of
  REQ-042.AC2, also on a project route, has no `breadcrumb` element in the DOM. A page of AC2 with a
  project context has one, above the `page-title` inside `title-band`: a `nav` with
  `aria-label="Breadcrumb"` holding an ordered list, one `breadcrumb-item` per level, text colour
  `--color-text-secondary`, font size `--font-size-small`. The items are: Repository
  `Projects / <project name>`; Add case `Projects / <project name> / Add case`; Case page
  `Projects / <project name> / Case C<id>`; Edit case `Projects / <project name> / Edit case C<id>`.
  The separator "/" is drawn between items, is `aria-hidden` and is not inside any `breadcrumb-item`;
  each item's text is exactly its label. "Projects" links to `/projects`, `<project name>` links to
  `/projects/:project_id`, and the last item is the current page: not a link, `aria-current="page"`,
  the same text as `page-title`. Until the project name is loaded the `<project name>` item (and, on
  the Repository, the title) shows "Loading", not a link, and both change to the name at the same
  time. On a case page the project is known only once the case has loaded, so the breadcrumb is
  `Projects / Loading / Case C<id>` until then.
- AC4 The browser tab title (`document.title`) is exactly the `page-title` text, with nothing added
  (assumed), also after in-app navigation and when the title changes after load ("Loading" to the
  project name); `apps/web/index.html` has `<title>Loading</title>`, which shows until the app mounts.
  L1 part: a test with a mocked router and `fetch` navigates, re-renders and reads `document.title`.
  Browser-run part: a reload of a Repository page keeps title and tab title equal.
- AC5 A long title wraps inside the title band and causes no horizontal page scroll at the *Supported
  widths*, for a project name of 80 characters with spaces and for 80 × "W" with no space; the title and
  each `breadcrumb-item` break inside a word when needed (`overflow-wrap: anywhere`). L1 part: the
  stylesheet-text test finds `overflow-wrap: anywhere` on both. Browser-run part (Claude in Chrome,
  1024 and 1440 px, projects created through the API with those two names).
- AC6 Every pattern in `PAGE_ROUTES` (REQ-009) has an entry in one title registry (`PAGE_TITLES`,
  `apps/web`) giving its title source and its breadcrumb parents. An L1 test, whose parameter table is
  the AC2 table (route, title), fails for a route in `PAGE_ROUTES` with no entry, for an entry with no
  route and for an entry that differs from its row, so a page added later (runs, test
  execution) cannot ship without a title; each feature REQ states its row when it adds its route, and
  that row extends the AC2 table (Epic C: EPIC-C intro *Page titles and navigation*).
- AC7 Every page renders its title and breadcrumb through the one title-band component. The *Source
  scan* walker (created here, path in *Source scan*) flags in `apps/web/src`, outside the title-band
  file: an `<h1` element, `createElement("h1"`, `as="h1"`, `aria-level={1}` or `aria-level="1"`, an
  assignment to `document.title` or `document["title"]`, and a hand-built `aria-label="Breadcrumb"`.
  Positive: `<h1>Users</h1>` in a page file; negative: the text "h1" in a string, `<h1` in a
  `*.test.tsx` file.
- AC8 Each state of *Screen states* shows `title-band` with exactly one `page-title` of the text the
  table gives, and a tab title by AC4.
- AC9 When a page's own data request for its title source (`get_project` on the Repository and Add
  case, `get_case` on the Case page and Edit case) fails with a status other than 400, 401 or 403, or
  with a network error, the title and tab title are "Something went wrong", there is no breadcrumb, the
  side nav is as in the "page's own data failed" row of *Screen states*, and the page's existing alert
  text ("Could not load the sections.", "Could not load the case.") is unchanged. A 400 shows "Page not
  found", a 403 the forbidden page (REQ-002.AC5) and a 401 goes to Sign in (REQ-009.AC7).
- Depends on: REQ-040 (tokens), REQ-041 (shell), REQ-009 (`PAGE_ROUTES`) · Out of scope: titles of pages
  that do not exist yet (they follow AC6), page actions in the band, a logo, an app-name suffix.

### REQ-043 Colour scan and retrofit of existing pages
The product owner wants no colour written outside the token file, and the pages that exist to use the
theme. Delivers the colour scan (*Source scan*), the role classes that give each kind of element its
tokens, and the retrofit of existing pages to them; it runs after REQ-041 so that it recolours the
final shell. The app has no stylesheet today, so the work is AC4 to AC7. No spacing, type or radius
scan (owner decision 2026-12-21). Layers per *Verification*. The role classes are in
`apps/web/src/theme/components.css` (assumed path).
- AC1 The scan (`scan(path, text)`, L1, a pure function) reports a colour literal with file and line.
  Positive inputs, each reported: `color: #1F5E9E;`, `color: #fff;`, `color: #FFF;`, `color: NAVY;`,
  `border: 1px solid #ccc;`, `color: red !important;`, `color: var(--color-text, #1B3A57);` and
  `.a { color: red }` in a `.css` file; `style={{ color: "teal" }}`, `style={{ background: "rgb(0 0 0)" }}`
  and `<path fill="#fff" />` in a `.tsx` file. Negative inputs, each passes: `color: var(--color-text);`,
  `background: transparent;`, `a:hover { color: var(--color-accent); }`, `/* #fff */`,
  `content: "red";`, `href="#add"`, `url(#fed)`, the JSX text "Navy", the class `.tan`,
  `data-testid="gold"`, a 5-digit `#12345`, and any colour in the token file.
- AC2 Walking `apps/web/src` with the file walker of REQ-042 and the scan of AC1 (L2: it reads files) reports nothing: no existing
  page or component file holds a colour literal.
- AC3 A second scan test fails when one `.css` declaration block or one `style` object has both
  `color` and `background` or `background-color` as a single `var(--color-*)` and the two are not a
  `text` pair of `CONTRAST_PAIRS` (REQ-040.AC3; a `non-text` pair does not count). Any other value (a
  keyword such as `inherit`, a fallback, a multi-layer background) skips the check, and a block that
  sets only one of the two is not checked (accepted limit, EPIC-E Q7). Positive:
  `color: var(--color-text-secondary); background: var(--color-danger-bg);`. Negative:
  `color: var(--color-text); background: var(--color-band-bg);`,
  `color: inherit; background: var(--color-danger-bg);`.
- AC4 Element-to-token map (owner decision 2026-12-21: Delete buttons and success messages stay
  plain). The role classes declare exactly these tokens; an L1 stylesheet-text test checks each rule:

  | Role class | Elements | Tokens |
  |---|---|---|
  | `btn-primary` | the buttons `signin-submit`, `project-add`, `section-add`, `project-save`, `section-save`, `case-save`, `app-load-retry`, and the link `case-add` styled as a button (owner decision 2026-12-21: every "Add" action is primary) | text `--color-on-accent` on background `--color-accent` |
  | `btn` | every other button, Delete and Cancel buttons included (`section-add-child` is plain) | text `--color-text` on `--color-surface`, 1px border `--color-border` |
  | `btn:disabled`, `btn-primary:disabled` | a disabled button | text `--color-disabled-text` on `--color-disabled-bg` |
  | `link` | every link in `app-content` except `case-add`, link-style Cancel (`case-cancel`) included | text `--color-accent` |
  | `input` | input, textarea, select | text `--color-text` on `--color-surface`, 1px border `--color-border` |
  | `alert` | every `role="alert"` element that is not an inline field message (for example `signin-alert`, `app-load-error`, `forbidden-alert`, `readonly-alert`, `project-complete-alert`) | text `--color-danger-text` on `--color-danger-bg` |
  | `field-error` | exactly these inline field messages: `signin-email-error`, `signin-password-error`, `project-name-error`, `project-announcement-error`, `section-name-error`, `case-step-content-error` | text `--color-danger-text` on `--color-surface` |
  | `status-message` | every `role="status"` message | text `--color-text` on `--color-surface` |
  | `badge-success`, `badge-warning`, `badge-danger` | every badge of REQ-040.AC6; the "Completed" badge is `badge-success` | text `--color-S-text` on `--color-S-bg` (REQ-040.AC6 owns the rules) |

  `forbidden-alert` is the 403 alert on a save (REQ-002), not the forbidden page.
- AC5 L1 render tests of each page and component find the role class on the elements of the AC4 map:
  the seven `btn-primary` buttons and the `case-add` link by `data-testid`, every other `button` with
  `btn`, the six field messages with `field-error`, every other `role="alert"` with `alert`, every `role="status"` with `status-message`, every `input`,
  `textarea` and `select` with `input`.
- AC6 Browser-run part (Claude in Chrome): the computed colours are: `signin-submit`
  `color` `rgb(255, 255, 255)` on `rgb(31, 94, 158)`; `project-add` on `/projects` the same, as PER-001;
  `case-delete` on the case page, as PER-002, `color` `rgb(27, 58, 87)` on
  `rgb(255, 255, 255)` with border `rgb(79, 109, 138)`; `project-link` on `/projects` `rgb(31, 94, 158)`;
  `signin-alert` `rgb(155, 28, 28)` on `rgb(253, 236, 236)`; `signin-email-error` `rgb(155, 28, 28)`;
  `section-drop-position` (a `role="status"` message, shown during a keyboard move: Space on a focused section row, not during a mouse drag) `rgb(27, 58, 87)`; the disabled "Sign in" button while a request is in
  flight (REQ-001) `rgb(79, 109, 138)` on `rgb(227, 238, 249)` with the `disabled` attribute.
- AC7 Every "Completed" badge is the REQ-040.AC6 badge with `status="success"` (so the class `badge-success`), label "Completed" and
  `data-testid="project-completed-badge"`, on the Projects dashboard, the Repository and the case page
  (L1 render test of each, with a completed project, any persona). Browser-run part: on the
  Repository of a completed project its computed `color` is `rgb(30, 107, 58)` on `rgb(230, 244, 234)`,
  and `readonly-alert`, shown when Edit case of a case in a completed project opens (no save is
  needed), is `rgb(155, 28, 28)` on `rgb(253, 236, 236)`.
- Depends on: REQ-040, REQ-041 (shell), REQ-042 (title band and the scan's file walker) · Out of scope:
  a scan for spacing, type size or radius, colours held in variables or constants, new pages (they
  follow the scan and the role classes).

### REQ-044 Layout parts and the Users page
A signed-in user (PER-001 to PER-004) reads pages with the same spacing, heading sizes and places for
actions. Delivers the shared parts that REQ-045 to REQ-049 use, and puts them on the Users page first.
Layers per *Verification*. A browser-run part runs at 1024 and 1440 px. Where no page of this REQ uses a
part, the REQ named in that AC runs the check.
- AC1 Type. The token file also defines `--font-size-heading` 20px and `--line-height-body` 1.5.
  `body` uses `var(--line-height-body)`; every `h2` and `h3` on a page uses
  `var(--font-size-heading)`, weight 600 and margin 0; `.page-title` has line height 1.25. L1 part: a
  test of this REQ checks the two new tokens and values with the token reader of REQ-040.AC2, and a
  stylesheet-text test finds the three rules. Browser-run part (PER-003): on a case page the "History"
  heading is 20px at weight 600, `body` line height is 24px and `page-title` line height is 35px.
- AC2 Spacing. `.app-content` has padding `--space-6`. In `app-content` the title band stays full
  width, flush with the top, with side padding `--space-6` (`.app-content .title-band`);
  `.app-content-plain` and its title band are unchanged. Every page and state under the shell has one
  element with class `page-body`, a column with a gap of `--space-5`. It is the page's existing root
  element (for example `admin-users`, `case-page`, `not-found`), which keeps its `data-testid`; a
  state with no single root gets one around its blocks. Its children are the blocks below the band
  (headings, paragraphs, lists, forms, tables, alerts, panels, dialogs, `actions` groups, the filter
  bar, the run figures and a `section` with an `aria-label`), with no other wrapper between it and
  them. Its direct children have margin 0 and `.filter-bar` loses its `margin-block`, so the gap alone
  spaces them. A button or link that is a direct child of `page-body`, or of a form or
  `section` that this AC makes a column, is wrapped in `actions`, also when it is the only one, so it
  keeps its own width. A form or a
  `section` with an `aria-label` that is a direct child of `page-body` is itself a column with a gap of
  `--space-4`, and its direct children have margin 0. L1 part: a stylesheet-text test of these rules; the
  render test of each page, and of the "Not found", "Not allowed", loading, load-failed and known-user
  "Something went wrong" states, finds one `page-body`; a state without the shell has none; on the
  Test page the "Results" `h2` is a direct child of it. Browser-run part (PER-001, scrolled to the
  top): on `/projects` and `/admin/users` the content padding is 32px and the title band's left, right
  and top edges are those of the client area of `app-content` (scrollbar excluded); on `/signin` the
  band's left and right edges are those of `app-content-plain`; on `/projects` "Add project" is
  narrower than 200px; on a Test page the space above the "Results" heading is 24px; as PER-004, on a Repository page whose
  selected section has cases, the space between the "Cases in …" heading and the case list below it
  is 16px.
- AC3 Side-by-side controls. A group of them is wrapped in an element with class `actions` (flex, wrap,
  gap `--space-2`); `.btn` and `.btn-primary` declare `white-space: nowrap`, so a group wraps as whole
  controls. L1 part: a stylesheet-text test of the two rules. Browser-run part: two controls in one
  group are 8px apart (run by REQ-045).
- AC4 Panel. A component `Panel` renders its children in an element with class `panel`: a column with
  a 1px `--color-band-border` border, radius `--radius-md`, padding `--space-5` and a gap of
  `--space-4` between children. Its direct children have margin 0. A form goes around the panel, not
  inside it, so that its fields are the panel's children. A button or link alone in a panel is wrapped
  in `actions`, unless a story gives it a width (REQ-045.AC4). L1 part: a render test with two children and a stylesheet-text test of these rules.
  Browser-run part: the measured border, padding and gap (run by REQ-045).
- AC5 Data table. A component `DataTable` renders a table (class `data-table`, width 100%,
  `border-collapse: collapse`) with left-aligned `th scope="col"` headers on `--color-band-bg` in
  `--color-text-secondary`, cell padding `--space-2` by `--space-4`, body rows at least 48px high (the
  header row is not counted) and a 1px `--color-band-border` line between rows. Its wrapper has class
  `table-scroll`, `data-testid="table-scroll"`, `overflow-x: auto`, `tabindex="0"`, `role="region"`
  and an `aria-label` naming the table; a page with two tables repeats the `data-testid` and tells
  them apart by that name. L1 part: a render test of the attributes and a stylesheet-text test of
  these rules. Browser-run part (PER-001, Users page): row height, header colours, and, after the test
  adds a 2000px wide element to one cell in the page, the arrow keys change the focused wrapper's
  `scrollLeft` while `app-content.scrollLeft` stays 0.
- AC6 Form field. A component `FormField` (class `form-field`) shows its label, weight 600, above the
  control with a gap of `--space-1`, and its error directly below the control, linked by
  `aria-describedby`. The label names the control, and the direct children of `form-field` have margin
  0. Every error a `FormField` shows has class `field-error`, not `alert`, which extends the list of
  REQ-043.AC4; its `data-testid`, text and `role="alert"` (where it has one today) are unchanged. A
  text, email or password input (an input with no `type` counts as text) and a select without
  `multiple` inside it are at least 40px high; check boxes, radios, list boxes and textareas are
  unchanged. L1 part: a render test with and without an error that finds the control by its label, and
  a stylesheet-text test. Browser-run part: the measured input height (run by REQ-045) and select
  height (run by REQ-048).
- AC7 Page actions. `TitleBand` takes an optional `actions` value, a list of controls (not a fragment)
  in which `false` and `null` entries are dropped, and renders it as its last child in `page-actions`
  (also its `data-testid`), aligned right on the title's line, or on a line of its own when it does
  not fit; its controls come after the title and badges in DOM and Tab order. When there is no control
  to show, also when every control is hidden by role, no `page-actions` is rendered. This replaces
  "page actions in the band" under REQ-042 *Out of scope*. L1 part: render tests with 1 and 3
  controls, and with `undefined`, an empty list and `[false, null]`. Browser-run part: the position
  beside a short title (run by REQ-045) and an 80-character title (run by REQ-046).
- AC8 Users page. An Admin (PER-001) sees `/admin/users` as a `DataTable` named "Users" inside
  `page-body`, with the columns "Name", "Email" and "Role", each user in an `admin-users-row`; order,
  loading text, error text and role rules are unchanged. L1 part: a render test of the columns and rows.
  Browser-run part: after the test replaces one name cell's text in the page with 80 characters and one
   email cell's with 254, without spaces, the page has no horizontal scroll (*Supported widths*) and
  the `table-scroll` wrapper's `scrollWidth` is greater than its `clientWidth`.
- Depends on: REQ-040 to REQ-043 · Out of scope: new colours, fonts, icons, dark theme, widths below
  1024 px, and the layout of the REQ-007 user controls, which use these parts when REQ-007 is built.

### REQ-045 Projects, Runs, sign-in and error states layout
Every role (PER-001 to PER-004) scans the Projects and Runs lists and recovers from error pages
without hunting for controls. Layers per *Verification*.
- AC1 Projects and Runs show their rows in a data table (REQ-044.AC5) with the columns,
  order, badges and empty texts of REQ-010.AC2, REQ-021.AC11 and REQ-023.AC2. A column that
  holds only a "Closed" badge on the Runs page has the header "State"; an open run's cell is empty.
- AC2 "Add project" (`project-add`) and "Add run" (`run-add`) are in `page-actions`. The Add project
  form is a panel above the table with one form field each for "Name" and "Announcement (optional)".
- AC3 The "Complete project" button stays in its row's "Actions" cell on one line; its confirmation
  (REQ-010.AC5) stays in that cell and its text wraps inside the table.
- AC4 Sign in: the title band is unchanged (REQ-042), and the form is a panel in the centred column of
  REQ-041.AC7 with the two form fields and a "Sign in" button as wide as the panel's content and at
  least 44px high. The session-expired line and the alert are above the panel.
- AC5 The "Not found" and "Not allowed" states show their existing text and link in one panel.
- AC6 At the *Supported widths*, `/signin`, `/projects` and
  `/projects/:project_id/runs` cause no horizontal page scroll with a 250-character project name,
  announcement and run name.
- AC7 The browser-run cases of this REQ also carry out the checks that REQ-044 assigns to it: AC3 on
   the Add project form's "Save" and "Cancel", which are one `actions` group, AC4 and AC6 on that
  form, AC7 on `/projects`, and AC2's check that "Add project", now in `page-actions`, is narrower
  than 200px.
- Depends on: REQ-044 · Out of scope: sorting, searching or paging these tables.

### REQ-046 Repository page layout
A user with `view` (PER-001 to PER-004) reads the sections and cases as two clearly separated blocks;
a user with `edit_cases_sections` (PER-001, PER-002) finds each section action in the same place on
every row. Layers per *Verification*.
- AC1 The page shows, top to bottom and each the full width of the content: a panel headed "Sections"
  with the section tree, the filter bar (REQ-047), and the case list. At the *Supported widths* it has
  no horizontal scroll.
- AC2 "Add case" (`case-add`) is in `page-actions` and is for the selected section, as REQ-012.AC11.
  "Add section" (`section-add`) is at the right of the "Sections" heading with class `btn`; this
  replaces its `btn-primary` row in REQ-043.AC4.
- AC3 The tree keeps its order and shows depth by indent. The selected section's row has the
  `--color-nav-bg` background, weight 600 and `aria-current="true"` on its link.
- AC4 Each section row has the name at the left and, for those who see them today, "Add child", "Edit",
  "Move up", "Move down" and "Delete" at the right, all visible without a click, with a gap of
  `--space-2`. A 1px `--color-band-border` line separates the rows. A move that REQ-011.AC3 does not
  offer leaves its place empty, so the same action lines up on every row.
- AC5 A long section name wraps and the buttons stay whole. Drag-and-drop, the keyboard drag, the
  section forms and the delete confirmation keep their behaviour; a form or confirmation opens directly
  below its row.
- AC6 The cases are a data table with the columns: tick box (only where REQ-015.AC5 and AC7 show it),
  "ID", "Title", "Priority", "Type" and, while a filter is set, "Section". "Priority" and "Type" show the
  REQ-012 labels. Rows keep `case-row`, their order and their links.
- AC7 The heading "Cases in <section name>" (or "Matching cases") has "Copy to…" and "Move to…" on its
  line, at the right. Their dialog keeps its behaviour and is shown as a panel.
- AC8 With a project name of 80 characters, the browser-run case finds `page-actions` with "Add case"
  inside the title band and the page has no horizontal scroll (REQ-044.AC7).
- Depends on: REQ-044; REQ-011, REQ-012, REQ-015 · Out of scope: menus, collapsing sections, a
  side-by-side tree, sorting the table.

### REQ-047 Case filter bar layout
A user with `view` (PER-001 to PER-004) reads the case filters as one evenly spaced group. It restyles
the controls of REQ-013.AC1, on the repository page and the Add run page (REQ-024.AC1); it changes no
control and no matching. Layers per *Verification*.
- AC1 The six controls and "Clear filters" are all visible without a click, in today's order: Priority,
  Type, Automation status, Section, Refs, Search title or ID, Clear filters.
- AC2 The bar is a panel. Each control is a form field (REQ-044.AC6); fields have a gap of `--space-3`
  and wrap to a new line as whole fields.
- AC3 Priority, Type and Automation status stay multi-select list boxes that show every option without
  scrolling.
- AC4 Fields on the same line have level labels and level control tops, and "Clear filters", when on
  that line, is level with the control tops.
- AC5 At the *Supported widths* the bar causes no horizontal page scroll, also with a 250-character
  section name.
- AC6 The options, the matching, the count, the empty texts, URL parameters and request timing of
  REQ-013 and REQ-024 are unchanged.
- Depends on: REQ-044; REQ-013, REQ-024 · Out of scope: check box menus, hiding filters, new filters.

### REQ-048 Case pages layout
A user with `view` (PER-001 to PER-004) reads a case at a glance; a user with `edit_cases_sections`
(PER-001, PER-002) edits it in a grouped form. Layers per *Verification*.
- AC1 On the case page "Edit" (`case-edit`, a link styled as `btn`) and "Delete" (`case-delete`) are in
  `page-actions`. "Back to the section" stays above the case heading.
- AC2 Template, Priority, Type, Refs, Estimate, Automation status and Preconditions are label and value
  pairs in one panel, the label above the value; an empty value is "-". Line breaks in values show.
- AC3 For the Steps template the steps are a data table with the columns "#", "Step" and "Expected
  Result"; rows keep `case-step-row`. For the Text template "Steps" and "Expected Result" are label and
  value pairs in the panel.
- AC4 "History" is a panel with one block per entry (`case-history-row`), newest first as today.
- AC5 Add case and Edit case use form fields. "Title" is full width; "Template", "Priority" and "Type"
  share a row; "Refs", "Estimate" and "Automation status" share the next; a row wraps when it does not
  fit.
- AC6 Each step is a panel headed by its number, with "Step" and "Expected Result" side by side and
  "Move up", "Move down" and "Remove" at its top right. "Add step" is below the last one.
- AC7 "Save" then "Cancel" are below the form. Validation messages, the template switch confirmation,
  and the Tab order of the fields are unchanged.
- AC8 The browser-run case on Edit case finds the "Priority" select at least 40px high (REQ-044.AC6).
- Depends on: REQ-044; REQ-012, REQ-014; REQ-043.AC4 (its `field-error` list is extended by
  REQ-044.AC6; the role-class test helper is updated here) · Out of scope: rich text, autosave, a sticky Save bar.

### REQ-049 Run pages layout
A user with `view` (PER-001 to PER-004) reads a run's progress and results; a user with
`record_results` (PER-001 to PER-003) records results in a clear form. Layers per *Verification*.
- AC1 On the Run page "Export CSV", "Export JUnit" and "Close run" are in `page-actions`; the close
  confirmation and the export and close alerts are at the top of the content.
- AC2 The five status figures of REQ-023.AC1 are five tiles in one wrapping row, in the same order and
  with the same plain text, followed by the pass rate, the complete text and the progress bar.
- AC3 The tests are a data table with "ID", "Title" and "Status"; the status stays the REQ-022.AC16
  badge.
- AC4 The Add run form is a panel: "Name" and "Assignee" share a row; the "Cases" radios follow; the
  checklist and its filters (REQ-024) are below them. "Add run" then "Cancel" are below the panel.
- AC5 On the Test page "Add result" (`result-add`) is in `page-actions`. "Section" and "Status" are
  label and value pairs under the case heading, the case fields follow REQ-048.AC2 and AC3, and each
  result (`result-row`) is a panel with its status badge, author and time on the first line.
- AC6 On Add result each step is a panel with its text and its "Step <n> status" select; "Status",
  "Comment", "Elapsed", "Defects" and "Version" are form fields in one panel; "Add result", "Pass &
  Next" and "Cancel" are below it, in that order.
- AC7 At the *Supported widths* none of the four pages has horizontal page scroll with 250-character
  titles, names and comments without spaces.
- Depends on: REQ-044, REQ-047, REQ-048; REQ-021 to REQ-024 · Out of scope: charts, a split view of
  list and test, keyboard shortcuts.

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
- NFR-6 Request body cap on refused requests (owner decision 2026-12-08, REQ-005 ticket "403 half of
  the 1 MB cap"; REQ-002, REQ-005): when the server refuses a request with **401** (authentication,
  REQ-005.AC2, AC3; REQ-003.AC2) or **403** (role, REQ-002.AC2), it stops reading the request body
  once more than 1 MB (1,048,576 bytes) of it has arrived, and answers. A request's body size is its
  declared `Content-Length`, or, for a chunked body (`Transfer-Encoding: chunked`), the decoded body
  bytes received so far (chunk data only, not chunk-size lines or CRLFs).
  - (a) `Content-Length` at most 1,048,576: the server reads the body in full and answers 401 or 403
    with the connection kept open (a second request on the same connection is answered).
  - (b) `Content-Length` over 1,048,576: the server answers 401 or 403 with the header
    `Connection: close` without waiting for any body byte, and then closes the connection.
  - (c) Chunked: once more than 1,048,576 bytes of decoded body (chunk data only, not chunk-size lines
    or CRLFs) have been received, the server answers 401 or 403 with `Connection: close` and then
    closes the connection; a chunked body that ends at 1,048,576 bytes or fewer is answered as in (a).
  - Closing in (b) and (c) is a lingering close (owner decision 2026-12-09, REQ-005 build): the
    server sends the response and then FIN, and discards, without parsing, any body bytes still
    arriving until the client closes or 2,000 ms have passed, and then closes. A client that sends
    its whole body before reading therefore gets the 401 or 403, not a connection reset.
  - Proof: the session 401 by REQ-005.AC8; the API-key 401 by REQ-003's cases (REQ-003.AC2); the 403
    by one L3 case in REQ-005's cases file (refs NFR-6): a Viewer's `GET /api/users` with
    `Content-Length: 1048577` gets the REQ-002.AC2 **403** with `Connection: close`, because REQ-005's
    build changes the refusal that the 401 and the 403 share (owner decision 2026-12-08, "who proves
    the 403 half of NFR-6"). The 403 half applies to REQ-002's guard ("Order of checks": the role is
    checked before the body is read) without reopening REQ-002 (status done).
