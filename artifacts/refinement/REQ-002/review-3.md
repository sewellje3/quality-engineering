# Adversarial review — REQ-002 Roles and permissions — round 3
Verdict: **READY** (for sign-off) — 0 Blocker · 0 Major · 3 Minor · risk 3×2 = 6 (high) · TP tier **High → 3-way** (bindings §4)

Gate note: `ready-check` still counts the two open **Major assumptions** in the ticket (order of checks;
UI 403 alert). They are not findings. I recommend accepting both (see "Assumptions"), but only the
owner can tick them.

Risk reasoning: impact 3, because this is the authorization rule for every write (TP §4.3). Likelihood 2.
The text is now exact and observable. The predicted defects sit in code that already exists:
- `apps/api/src/app.ts:39` mounts a global `express.json({ limit: '1mb' })` before any route.
- `onError` answers `{ "error": "Bad request" }` for every 4xx, 413 included.

## Previous findings
- **F14 resolved for REQ-002.** AC5, AC6, AC8 and AC9 became intro rules, or moved to REQ-007.AC10 and AC11, which ship their own subjects. The move put some proofs in REQs that ship *before* the endpoints they need. That is new finding F22, a Minor for REQ-002.
- **F15 resolved** (AC10, intro "Guarded endpoints and route registry", AC6's 404/401 split). One gap remains: declaring an action is not the same as enforcing it (F23).
- **F16 resolved** (AC5).
- **F17 resolved** (owner decision "API keys scope"; REQ-002 intro "Authentication", AC6, REQ-003.AC5, REQ-005 intro, REQ-007 intro; all four agree).
- **F18, F19 and F20 resolved.** F20 hands the page routes to REQ-012, REQ-021 and REQ-022, which is correct.
- **F21 resolved in the repo copy.** The canonical design doc still says "Admin: users & API keys". This needs the orchestrator or the owner, not the author.
- No `rejected` entries to adjudicate.

**Is each AC observable in REQ-002's own PR?** Yes, all ten:
- AC1, AC3, AC5 and AC9 through the header link and `/admin/users`.
- AC2, AC4, AC6, AC8 and AC10 through `GET /api/users`, the route table and the DB role.
- AC7 is pure.

## Findings

### F22 [Minor] [Consistency] Moved proofs land in REQs that ship before the writes they test
**Problem:** Decision Q11 A puts the proof cases for "Read-only states" and the API-key half of AC4 in REQs that do not ship the endpoints those cases call. In each case below, the endpoint arrives in a later REQ:

| Proof AC | Needs | Which arrive in |
|---|---|---|
| REQ-010.AC5 ("a write to its sections, cases or runs") | section, case and run writes | REQ-011, REQ-012, REQ-021 |
| REQ-020.AC5 (`add_run` naming a completed milestone) | `add_run` | REQ-021 |
| REQ-021.AC7 (`add_result_for_case`, `add_results_for_cases`, `import_junit` on a closed run) | result writes | REQ-022, REQ-031 |
| REQ-003.AC4 (Viewer key → 403 on `add_case`; role change "(REQ-007)") | `add_case`, role change | REQ-012, REQ-007 (REQ-003 has no "Depends on") |

REQ-022 records results on REQ-021's runs, so REQ-021.AC7 cannot be fixed by build order either.

**Failure mode:** This is the F14 failure one level down. Either those REQs can never pass `ready-check` with runnable cases, or they are marked `done` with the rule unproven. "Admin is bound by read-only" is the row most likely to be skipped.

**Fix (REQ-002 intro, both "Proven in" sentences):** `Read-only states … The REQ that owns the state defines its read-only error (REQ-010.AC3, REQ-020.AC3, REQ-021.AC4); the cases are in the REQ that ships each write: REQ-011, REQ-012 and REQ-021 (completed project), REQ-021 (completed milestone), REQ-022 and REQ-031 (closed run).` For the API key, write: `… proven in REQ-003.AC4 on the first /api/v2 write that exists when REQ-003 is built`, and give REQ-003 a "Depends on" line.

This does not block REQ-002's tests or dev. It must be settled before REQ-003, REQ-010, REQ-020 or REQ-021 is refined. **Owner question** below, because it changes where Q11 A put the cases.

### F23 [Minor] [Roles] AC10 checks that a route declares an action, not that the guard enforces it
**Problem:** AC10 says "declares exactly one action ID", and its L3 test checks only the declaration. If the declaration is metadata (a registry entry) and the guard is separate middleware, a later route can pass AC10 with the guard missing.

**Failure mode:** This is F15's escaped-guard defect, now behind a passing inventory test.

**Fix (append to AC10):** `Declaring the action ID mounts the guard (one call per route), and a second L3 test driven by the registry sends, for every guarded route, one request as each role without that route's action and expects the AC2 403.` The cost in this PR is three rows on `GET /api/users`. Every later REQ inherits the sweep for free.

### F24 [Minor] [Consistency] `GET /api/health` authentication is contradictory, and AC6 overturns two existing tests
**Problem:**
- REQ-002 lists `GET /api/health` as unguarded, "their authentication rules are in REQ-001, REQ-005 and REQ-006". REQ-005's intro makes "every `/api/` endpoint except `POST /api/auth/login`" session-authenticated, so health → 401 when signed out.
- The running app serves it signed out, and `apps/api/src/app.int.test.ts:6` asserts 200 with no session.
- AC6 ("a path under `/api/` that matches no route, with no valid authentication gets 401") also contradicts two existing tests in that file:
  - line 26: unauthenticated `GET /api/v2/get_nothing` → 404;
  - line 31: unauthenticated `POST /api/health` with malformed JSON → 400 `Bad request`.

**Failure mode:** The REQ-002 dev builds the 401 middleware. To make the suite green, they either flip the health test silently or exempt every unmatched path, and AC6 breaks.

**Fix:** In the REQ-005 intro, write `every /api/ endpoint except POST /api/auth/login and GET /api/health`, unless the owner wants health signed-in. Note in the REQ-002 cases that AC6 replaces the two `app.int.test.ts` expectations. Rewrite them with an authenticated caller (404, and 400 on a real body route) instead of deleting them. Retiring a test needs human review (bindings §7).

## Assumptions (ticket) — judgement
- **Order of checks (Major): accept.** Putting 401 first is the only order that does not leak. Putting the guard before the parser is the only way to keep Q3's no-probing intent. 1 MB is the app's current limit. To dev:
  - per-route parsers mounted after the guard, or the global parser moved below it;
  - the 413 body changed from `Bad request` to `Request body is too large.`
  - The REQ-002 model below proves the guard-before-parser half in this PR.
- **UI 403 alert (Major): accept.** The text is exact, and it is proven in REQ-007.AC11, where a form exists.
- **Restricted pages, forbidden-page details, "not rendered", users-list contract, `/me` pending, no re-read after a 403: accept as written.**
- **Unguarded routes: accept.** Health's auth goes to F24.
- **404 for an authenticated caller on an unmatched path: accept.** The API is documented, so route existence is not secret. A Viewer's `POST /api/users` gets 404 before REQ-007 ships and 403 after it, which is correct.
- **`Authorization` ignored outside `/api/v2`: accept.** Covered by the `session_plus_basic_header` rows below.
- **Read-only ACs name the writes and leave the error to those REQs: accept the content.** Their placement is F22.

## Test-design notes (REQ-002-owned rows only)
| AC | Persona | Layer (TP §3.1) | Classes and boundaries | Technique |
|---|---|---|---|---|
| AC7 `can()` | none (pure) | **L1** | role: 4 valid · unknown (`"admin"`, `""`, `null`); action: 6 valid · unknown (`"delete_run"`, `""`) | Decision table, exhaustive: 24 cells (17 ✔, 7 ✖) + 3 unknown-role + 2 unknown-action rows. This is the oracle every other permission case cites |
| AC1 header link | PER-001–004 | **L1** component, role injected | `/me`: pending · returned; role ×4 | 5 rows. `queryByTestId('nav-admin-users')` is null (not invisible) for Lead, Tester, Viewer and for pending |
| AC2 403 (+ intro order of checks) | PER-002–004 | **L3** Supertest, `GET /api/users` | see the model below | 3-way generated, 20 rows. Exact body, no `users` key |
| AC6 401 | PER-005 | **L3** | single negatives: no cookie · unknown cookie · signed-out cookie · expired session (`Session expired`, REQ-005.AC2) · `Authorization: Basic` only · unmatched path `GET /api/nope` with no cookie | One row each. Never 403 or 404. Plus an authenticated `GET /api/nope` → 404 `{ "error": "Not found" }` |
| AC4 role change | PER-001 ⇄ PER-004, PER-001 → PER-002 | **L3** | sessions: one · two of the same user | State transition on `users.role` between requests on the same cookie(s): demote → 403 in both sessions; promote → 200. No sign-out between |
| AC3 forbidden page | PER-002–004 | **L1** route component with a fetch spy; one agent-run Chrome check (PER-004 via `/signin?returnTo=/admin/users`) | role ×3 | Assert the text, `forbidden-home-link` href `/projects`, no `admin-users` element, URL unchanged, zero `GET /api/users` calls. No L4: not a bindings §2 journey |
| AC5 data-load 403 | PER-001 (stale Admin) | **L1** component: role Admin in context, mocked 403 on `GET /api/users`; one agent-run Chrome check (DB role → Lead, then select "Users") | data response: 200 · 403 | 403 → forbidden page, no rows, no spinner, no error boundary |
| AC8 list | PER-001 | **L3** + **L2** serializer | users: seed 4 · 5 after an insert with an id gap | 200, `id` ascending, each entry has exactly `id, name, email, role`; negative key asserts for `password_hash`, `api_key_hash`, lockout fields |
| AC9 page | PER-001 | **L1** component, mocked list | 4 users | One `admin-users-row` per entry, same order, name, email and role shown |
| AC10 registry | none | **L3** (as the AC says) | routes: unguarded 4 · `GET /api/users` | The inventory fails on no ID, two IDs, or an unknown ID: test each with a fixture route injected into a test app. Add F23's registry-driven 403 sweep |

**Pairwise model: guard on `GET /api/users`, role × credential × body, 3-way (High).**
Store it as `artifacts/pairwise/REQ-002-TC-<n>.model.json`. I ran this draft through `scripts/pairwise.mjs` from the scratchpad: **20 rows (the full constrained set of 24; 3-way of 3 parameters is the full product)**.
```json
{ "feature": "REQ-002 guard on GET /api/users: role x credential x body", "strength": 3,
  "parameters": {
    "role": ["Admin","Lead","Tester","Viewer"],
    "credential": ["session","session_plus_basic_header"],
    "body": ["none","invalid_json","over_1mb"] },
  "constraints": [
    { "if": {"role":"Admin","body":["invalid_json","over_1mb"]}, "then": "exclude" },
    { "if": {"role":"Admin"}, "then": "expect_ok_200" },
    { "if": {"role":["Lead","Tester","Viewer"]}, "then": "expect_forbidden_403" } ] }
```
- The `body` rows send `Content-Type: application/json` on the GET. They are the in-PR proof of "the role is checked before the body is read". **Predicted defect:** with `app.ts:39` as it is, the 12 rows that combine Lead, Tester or Viewer with `invalid_json` or `over_1mb` get 400 or 413 `Bad request` instead of 403.
- Admin with a body is excluded. REQ-002 does not say whether a body-less route parses a body, and REQ-007.AC10 owns the 413 and 400 order for an Admin.
- `session_plus_basic_header` uses any `Basic` value. The header is ignored outside `/api/v2`, so the session decides.
- Unauthenticated callers stay outside the model as single negatives (AC6, TP §4.4.5).
- Review-2's full role × action × condition × auth model is now split per feature REQ. Each permission AC uses the same model with `action` fixed, and the read-only rows follow F22.

States: the role is a value. Its one transition, a role change (AC4), takes effect on the next request in every session. The resource states belong to the feature REQs.

## Out-of-scope suggestions
- Re-read `/api/auth/me` after any 403, so stale controls go without a reload (already listed out of scope).

## What is solid
- Every REQ-002 AC now has a subject in this PR: `GET /api/users`, `/admin/users`, the header link, the route table. Everything that has no subject here moved out as an intro rule, with the REQ that proves it named.
- The intro's check order, with the Viewer `add_case` anti-probing example, is consistent word for word with REQ-003.AC4, REQ-007.AC10 and REQ-030.AC5.
- The API-keys-on-`/api/v2`-only rule agrees in REQ-002, REQ-003, REQ-005 and REQ-007, and in PER-006.

## Questions only a human can answer
- **Major assumptions 2 and 3** (order of checks with a 1 MB / 413 limit; the 403 alert text): confirm them so `ready-check` can pass. Recommended: accept both.
- **F22 / Q12: where do the read-only and API-key proofs live?**
  - (A) In the REQ that ships each write: REQ-011, REQ-012 and REQ-021 for a completed project; REQ-021 for a completed milestone; REQ-022 and REQ-031 for a closed run. REQ-003.AC4 runs on the first `/api/v2` write and gets a "Depends on".
  - (B) Keep Q11 A's placement and reorder the builds. This is impossible for REQ-021.AC7, because REQ-022 depends on REQ-021.
  - Recommended: **A**. It does not block REQ-002.
- **F24: should `GET /api/health` answer signed out?** Recommended: yes. It is unguarded, the current app and test expect 200, and CI probes it. If yes, add the exception to the REQ-005 intro.
- **F21 (process):** update the canonical design doc's page list to "Users (Admin) · My API key (every role)".
