# Adversarial review — REQ-002 Roles and permissions — round 2
Verdict: **NOT READY** — 0 Blocker · 4 Major · 4 Minor · risk 3×2 = 6 (high) · TP tier **High → 3-way** (bindings §4)

Risk reasoning: impact stays 3, because this is the authorization rule for every write (TP §4.3).
Likelihood drops to 2. The catalogue, the check order, the 403 body and the forbidden page are now
exact. What remains is the defect class that escapes most often: a route nobody guarded, and
behaviour the PR cannot exercise.

## Previous findings
- F1 resolved. The action catalogue maps each ID to requests, controls and pages, and "Not in v1" closes the unlisted actions.
- F2 resolved. User management is REQ-007, and the stored-email carry-in moved with it.
- F3 resolved (AC3, plus the intro "Restricted pages").
- F4 resolved (AC2, AC7, AC8, AC9, intro "Order of checks").
- F5 resolved (AC1: not rendered, not CSS-hidden, not disabled).
- F6 **partly resolved**. AC4 and AC5 cover the role timing and a 403 on a save. A 403 on a page's data request is still undefined (see F16).
- F7 resolved as a rule (AC6). Its testability is part of F14.
- F8 **partly resolved**. The split and Q10 give REQ-002 one real endpoint, `GET /api/users`. AC5, AC6, AC8, AC9 and the API-key half of AC4 still have nothing to run against in this PR (see F14).
- F9, F10, F11 and F13 resolved.
- F12 resolved in the text. The `own_api_key` persona change still needs owner approval (bindings §7; ticket assumption 1 is open).
- No `rejected` entries to adjudicate.

## Findings

### F14 [Major] [TP] AC5, AC6, AC8, AC9 (and AC4's API-key half) cannot be observed in this REQ's PR
**Problem:**
- `ready-check` fails while any AC has no case in `REQ-002.cases.json` (`scripts/ready-check.mjs`, "ACs with no test case").
- AC6 says "The cases for this AC belong to those REQs", so as written REQ-002 can never pass ready-check.
- The only endpoint this PR ships is `GET /api/users`, which has no body, no ID and no resource state. So AC8 ("body is too large, is not valid JSON, has invalid fields, names an ID that does not exist, or targets a read-only item") has no subject.
- AC5 ("keeps the form's field values") needs a form, and REQ-002 ships none.
- AC9 and the API-key half of AC4 need REQ-003, which is not refined. REQ-003.AC3 already restates AC9.

**Failure mode:** One of two things happens:
- Cases are written that cannot run until REQ-003, REQ-007, REQ-010, REQ-020 and REQ-021 exist, so REQ-002 is marked `done` with untested ACs.
- The guard ships with a global `express.json()` mounted before it. Then 413 or 400 come before 403, which violates AC8, and nobody notices until REQ-007.

**Fix (pick one, see Q11):**
- (A) Move AC6 and AC9 into the intro as rules. Their cases live in REQ-010, REQ-020 and REQ-021 (read-only) and in REQ-003.AC3 (API key). Put AC8's rows in REQ-007.AC9, which already cites AC8, on `POST /api/users` and `PATCH /api/users/{id}`, and AC5's on REQ-007's Add user form.
- (B) Keep the ACs and say how REQ-002 proves them in its own PR. Add to the intro: `The guard is verified at L3 on test-only routes mounted in the Supertest app (one POST route with a JSON body and an :id per write action); they are not registered in the production app. AC5 is verified at L1 on the shared mutation error handler rendered in a test form.` AC6 and AC9 keep `draft` cases that reference the dependent REQs, and REQ-002 status stays `in-dev` until those pass.

**Human question:** Q11.

### F15 [Major] [Roles] No rule that every guarded route declares an action (default deny)
**Problem:** The intro says the guarded endpoints are "every `/api/` endpoint except `/api/health` and `/api/auth/*`", and that `can()` returns `false` for an unknown action (AC10). Nothing makes a route *declare* an action, though. Several catalogue actions have no endpoint named anywhere, for example editing, reordering and deleting a section, copy and move, editing and completing a milestone, completing a project, export, and generating your own key. Each one will be a new internal route written in a later REQ.

**Failure mode:** A later REQ adds `POST /api/sections/:id/move` and forgets the guard middleware. The REQ's permission AC tests only the endpoints it remembered, so a Viewer reorders sections. This is the most common way permission defects escape, and AC1–AC12 would all still pass.

**Fix:** `- AC13 Every route under /api/ except /api/health and /api/auth/* declares exactly one action ID from the catalogue. An L3 test lists every route registered in the app and fails if one has no action or an ID not in the catalogue. A request to a guarded path with no matching route returns 404 after the 401 check, never 200.`
That last sentence needs care: it must not let a 404 come before 403 for a forbidden caller. If the owner wants no probing of route existence either, say so.

### F16 [Major] [State] A 403 on a page's data request is undefined (stale role on a client-side route)
**Problem:** "The UI reads the user's role from `GET /api/auth/me` … when the app loads." Take an Admin who is demoted (AC4) and then selects the still-rendered "Users" link (AC5 admits stale controls exist). The SPA routes to `/admin/users` without a reload, the role it holds still says Admin, and `GET /api/users` returns 403. AC5 covers only "a save or action", and AC3 covers only a role the UI *knows* lacks the action.

**Failure mode:** The Users page renders an empty table, a spinner that never ends, or an uncaught error. This is the one UI-visible 403 that REQ-002's own PR can produce.

**Fix:** `- AC5 (add) When a request that loads a page's data returns 403, the UI shows the AC3 forbidden page in place of that page's content (URL unchanged), and renders none of the data.` Optionally add: `and re-reads the role from GET /api/auth/me`.

### F17 [Major] [Parity] Does an API key authenticate `/api/users` (and other non-`/api/v2` guarded endpoints)?
**Problem:**
- AC9 says "A request authenticated by API key … is decided by the current role of the key's owner", and AC4 says "with their API key", for any guarded endpoint.
- REQ-005 limits API keys to "`/api/v2` requests with an API key follow REQ-003".
- REQ-007 puts "access to these endpoints by API key" out of scope, which says neither "rejected" nor "allowed".

So `GET /api/users` with an Admin's valid `Authorization: Basic` header has no defined status: 200, or 401.

**Failure mode:**
- A CI secret (an Admin's API key) can read every user's email, and later create Admins through REQ-007.
- Or one build accepts the key and another rejects it, and the PER-006 rows carry two oracles.

**Fix:** `- In intro "Guarded endpoints": API keys (REQ-003) authenticate /api/v2 requests only. A request to any other guarded endpoint is authenticated by session only; an Authorization header there is ignored, so without a session cookie it gets 401 { "error": "Not signed in" } (REQ-005.AC3).` Then AC9 reads "a request to `/api/v2` authenticated by API key…".
**Human question:** confirm as part of Q11 (recommended: session only, as REQ-007's out-of-scope line implies).

### F18 [Minor] [Consistency] `GET /api/auth/me` is in the `view` row but `/api/auth/*` is not guarded
"Guarded endpoints: every `/api/` endpoint except `/api/health` and `/api/auth/*`" conflicts with the `view` row's "`GET /api/auth/me` (REQ-005)". The outcome is the same, because every role has `view`, but a route-inventory test (F15) would get two answers. **Fix:** Drop `GET /api/auth/me` from the `view` row (it needs only authentication), or remove `/me` from the exclusion.

### F19 [Minor] [State] Role-gated controls before `GET /api/auth/me` returns
AC1 does not cover the first paint. If the header renders before `/me` resolves and assumes the role, `nav-admin-users` flashes for a Viewer, and a Playwright `toHaveCount(0)` passes or fails depending on timing. **Fix:** Add to AC1: `Until GET /api/auth/me has returned, no control that needs an action other than view is rendered.`

### F20 [Minor] [Consistency] Restricted pages have no routes, and the forbidden vs not-found order on pages is unstated
The intro says "Each feature REQ gives its page's route", but REQ-012.AC8, REQ-021.AC6 and REQ-022.AC6 give none, and "the Test execution panel" may not be a route at all. The pages also have no counterpart to AC8: does a Viewer who opens the Case editor for a case ID that does not exist see the forbidden page or Not found? **Fix:** Add to AC3: `The forbidden page is decided before the page loads any data, so an unknown ID in the URL still shows it.` Then raise a route for each restricted page as a finding in those REQs' own refinement.

### F21 [Minor] [Consistency] Architecture still names the page "Admin: users & API keys"
`docs/architecture.md` §7 lists "Admin: users & API keys". REQ-002 now has a Users page that shows no keys (View scope, AC11), and "My API key" is an `own_api_key` control for every role. **Fix:** Rename it in architecture §7 to "Users (Admin)" and "My API key (every role)", and in the canonical design doc too, to keep them in step (CLAUDE.md).

## Missing acceptance criteria (proposed)
- AC13 route inventory and default deny (F15).
- Data-load 403 shows the forbidden page (F16).
- API keys only on `/api/v2` (F17, intro rule).
- Where the cases for AC5, AC6, AC8 and AC9 live, or how this PR proves them (F14).

## Test-design notes
| AC | Persona | Layer (TP §3.1) | Classes and boundaries | Technique |
|---|---|---|---|---|
| AC10 `can()` | none (pure) | **L1** | role: 4 valid · unknown (`"admin"`, `""`, `null`); action: 6 valid · unknown (`"delete_run"`, `""`) | Decision table, **exhaustive** 24 cells (17 ✔ / 7 ✖) + 2 unknown-role + 2 unknown-action rows. Under the bindings §4 exhaustive rule this is the oracle for everything else |
| AC1 nav link | PER-001–004 | **L1** component, role injected | 4 roles | Exhaustive 4 rows; assert `queryByTestId('nav-admin-users')` is null, not that it is invisible. F19 adds a "role not yet loaded" row |
| AC2 403 | PER-002–004 | **L3** Supertest, `GET /api/users` | 3 forbidden roles | 1 row per role: status 403, exact body, no `users` key |
| AC7 401 | PER-005 | **L3** | no cookie · unknown cookie · expired session (REQ-005.AC2 "Session expired") | One negative each; never 403 |
| AC4 role change | PER-001 → PER-004 (and PER-004 → PER-001) | **L3** | session A, session B of the same user; API-key row `draft` until REQ-003 | State transition: change `users.role` in the DB between two requests on the same cookie. Both directions (demote → 403, promote → 200) |
| AC3 forbidden page | PER-002–004 | **L1** component on the route guard; one agent-run Chrome check (Viewer, `/signin?returnTo=/admin/users`, REQ-005.AC5) | 3 roles | Assert text, `forbidden-home-link` href `/projects`, no `admin-users` in the DOM, URL unchanged. No L4: no journey in bindings §2 |
| AC5 403 alert | PER-003 (stale page) | **L1** component, mocked 403 | form dirty · form clean | Alert text, `role="alert"`, values kept, no navigation. Needs F14's decision for its subject |
| AC6 read-only × role | PER-001, PER-002 | **L3** in REQ-010/020/021 (per F14) | state: writable · completed project · completed milestone · closed run | Admin gets the REQ's read-only error, not 403 and not 2xx |
| AC8 order | PER-004, PER-003 | **L3** (test routes or REQ-007, per F14) | one invalid condition per row | Negatives one at a time (TP §4.4.5) |
| AC9 API key | PER-006 as each role | **L3** after REQ-003 | key owner role × action | Reuse the AC2/AC8 rows with `auth=api_key` |
| AC11 list | PER-001 | **L3** + **L2** serialization contract | users: seed 4 · 5+ after insert | 200, ordered by `id`, each entry has exactly the keys `id, name, email, role`; negative assertions for `password_hash`, `api_key_hash`, lockout fields |
| AC12 page | PER-001 | **L1** component with a mocked list | 4 users | Row count = list length, same order |

**Pairwise model for the guard: role × action × request condition (× auth), 3-way (High).**
Store it as `artifacts/pairwise/REQ-002-TC-<n>.model.json` and generate it with `scripts/pairwise.mjs`. I ran a draft through the generator from my scratchpad:

```json
{ "feature": "REQ-002 guard: role x action x request condition x auth", "strength": 3,
  "parameters": {
    "role": ["Admin","Lead","Tester","Viewer"],
    "action": ["view","manage_projects_users","manage_milestones_runs","edit_cases_sections","record_results","own_api_key"],
    "condition": ["valid","body_too_large","invalid_json","invalid_field","unknown_id","read_only_target"],
    "auth": ["session","api_key"] },
  "constraints": [
    { "if": {"action":"view","condition":["body_too_large","invalid_json","invalid_field"]}, "then": "exclude" },
    { "if": {"action":"own_api_key","condition":["body_too_large","invalid_json","invalid_field","unknown_id","read_only_target"]}, "then": "exclude" },
    { "if": {"action":"manage_projects_users","condition":"read_only_target"}, "then": "exclude" },
    { "if": {"auth":"api_key","action":["manage_projects_users","own_api_key"]}, "then": "exclude" } ] }
```

The generator returned **108 rows, 3-way, 244/244 tuples**. The full constrained set is 192 rows. Notes for the case author:
- With only role × action × condition, 3-way equals the full product. The saving comes from `auth` and the constraints.
- **Oracle (one label per row, so the generator does not warn about two outcomes):** `role ∉ can(·, action)` → `expect_forbidden` 403, whatever the condition (AC8). Otherwise the condition decides:
  - `valid` → `expect_ok` (2xx);
  - `body_too_large` → `expect_413`;
  - `invalid_json` and `invalid_field` → `expect_400`;
  - `unknown_id` → `expect_400_id` (`Field :<name> is not a valid ID.`);
  - `read_only_target` → `expect_readonly` (AC6). The exception is `view`, which returns 200: reading a read-only item is allowed. Keep that row as a check.
  Write the permitted-role labels with an explicit role list per action, so that no row matches two `expect_*` labels.
- The `auth=api_key` rows stay `draft` until REQ-003, and the `api_key × manage_projects_users` exclusion depends on F17.
- Which rows live where depends on Q11:
  - (A): REQ-002 keeps only the `manage_projects_users` rows on `GET /api/users`, which is exhaustive and small. The others split by action into the feature REQs, each generated from the same model with `action` fixed.
  - (B): all rows run in REQ-002 against the test-only routes.
- Unauthenticated (PER-005) stays outside the model as single negatives (AC7).

States: the role is a value; its one transition is a role change (AC4), which takes effect on the next request. The resource state (writable or read-only) belongs to REQ-010, REQ-020 and REQ-021.

## Out-of-scope suggestions
- Re-reading `/api/auth/me` after any 403, so the stale controls disappear without a reload.
- An audit log of refused requests (already out of scope; keep it there).

## What is solid
- The catalogue is nested (Viewer ⊂ Tester ⊂ Lead ⊂ Admin), it uses the persona IDs, and AC10 counts the cells (17/7). That makes a complete, tiny L1 oracle that every other permission case can cite.
- The check order (401 → 403 → 400/413 → read-only), with AC8's explicit anti-probing example, is exactly what an L3 matrix needs. Keep it word for word.
- Each feature REQ now carries a permission AC that cites an action ID, so later PRs inherit the rule instead of reinventing it.

## Questions only a human can answer
- **Q11 Where are AC5, AC6, AC8 and AC9 proven, and do API keys reach non-`/api/v2` endpoints?** (F14, F17)
  - (A) Move AC6 and AC9 to intro rules. Their cases go to REQ-010, REQ-020, REQ-021 and REQ-003; AC5 and AC8's rows go to REQ-007. REQ-002 drops to 8 ACs plus AC13.
  - (B) Keep them as ACs, proven in this PR on test-only routes mounted in the Supertest app (AC8) and an L1 form harness (AC5). AC6 and AC9 stay `draft` until their REQs exist.
  - (C) Build REQ-002 and REQ-007 in one PR.
  - **Recommended: (A).** REQ-007 is next and already cites AC8. Test-only routes check the guard, not a feature (TP §2.3). Also confirm **API keys only on `/api/v2`** (recommended, consistent with REQ-007's out-of-scope line).
- **Persona change (bindings §7):** approve adding `own_api_key` to PER-001 to PER-004 (ticket assumption 1). Recommended: approve. It reflects Decision Q5.
- **Process note, not a REQ-002 question:** the one-word change in the REQ-001 intro ("REQ-002" → "REQ-007") changes REQ-001's signed-off hash, so REQ-001 needs a re-sign-off.
