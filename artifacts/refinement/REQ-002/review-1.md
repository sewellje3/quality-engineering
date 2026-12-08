# Adversarial review — REQ-002 Roles and permissions — round 1
Verdict: **NOT READY** — 3 Blocker · 6 Major · 4 Minor · risk 3×3 = 9 (high) · TP tier **High → 3-way** (bindings §4)

Risk reasoning: impact 3, because REQ-002 is the authorization rule for every write in the app, and a
missed check is a security defect (TP §4.3). Likelihood 3: the REQ is two one-line ACs over a
five-row matrix. It names no actions, endpoints, pages, messages or check order, and AC2 is meant to
apply to endpoints that do not exist yet, so one missed check is very likely.

## Previous findings
None (round 1).

## Findings

### F1 [Blocker] [Roles] Matrix: rows are not mapped to actions, endpoints or controls
**Problem:** AC2 says "403 for forbidden actions", but the REQ never says which requests or controls
are an "action" in each row. "Manage projects & users", "View everything" and "Create/edit/delete
cases & sections" are labels, not an oracle (TP §4.5). Many actions that other REQs define are in no
row at all:
- mark a project completed (REQ-010.AC3), mark a milestone completed (REQ-020.AC3);
- edit, delete or reopen a run; delete a milestone;
- copy or move cases (REQ-012.AC6), reorder sections (REQ-011.AC3);
- `import_junit` (REQ-031): is it "Record results"?
- export CSV or JUnit (REQ-023.AC3): is it "View"?
- generate your own API key (REQ-003.AC1): every role, or not Viewer?
- edit or delete a result: REQ-022.AC3 says results are append-only, so is it forbidden for everyone?

**Failure mode:** Each developer of a later REQ decides on their own whether `import_junit` or
"complete project" needs a check. The L3 permission matrix (bindings §1) has no expected result for
those rows, so a Viewer posting JUnit results passes review.

**Fix:** Replace the matrix with an action catalogue whose IDs match the persona permissions
(`personas/tcm-personas.md`). Each feature REQ then cites an ID. Proposed defaults:

| Action ID | Admin | Lead | Tester | Viewer | API (REQ-030/031/003) | Examples of UI controls |
|---|---|---|---|---|---|---|
| `view` | ✔ | ✔ | ✔ | ✔ | every `get_*`, `get_statuses`, `GET /api/auth/me`, run export (REQ-023.AC3) | pages, Export |
| `manage_projects` | ✔ | ✖ | ✖ | ✖ | `add_project`; complete project (REQ-010.AC3) | Add project, Complete project |
| `manage_users` | ✔ | ✖ | ✖ | ✖ | user endpoints (see F2) | Admin: users |
| `manage_milestones_runs` | ✔ | ✔ | ✖ | ✖ | `add_milestone`, edit and complete milestone, `add_run`, `close_run` | Add milestone, Add run, Close run |
| `edit_cases_sections` | ✔ | ✔ | ✔ | ✖ | `add_section`, `add_case`, `update_case`, `delete_case`; section edit, delete, reorder; copy and move | Add case, Edit, Delete, Move |
| `record_results` | ✔ | ✔ | ✔ | ✖ | `add_result_for_case`, `add_results_for_cases`, `import_junit` | Add result, Pass & Next |
| `own_api_key` | ✔ | ✔ | ✔ | ✔ | generate own key (REQ-003.AC1) | My API key |

Add: `Actions not listed (delete milestone, delete or reopen a run, edit or delete a result) do not
exist in v1 for any role.` Add: `Permissions apply to every item of that type; there are no ownership or
assignee rules` (see F9).

**Human question:** Q5 (unlisted actions), Q9 (Tester deletes sections with cases).

### F2 [Blocker] [Consistency] "Manage … users": user management is defined nowhere
**Problem:** The matrix gives Admin "Manage users", and architecture §7 lists the page "Admin: users &
API keys". No REQ defines what managing users means: create, edit, change role, delete or deactivate,
reset password. The ticket also carries in an obligation from REQ-001: "REQ-002's owner must add the
stored-email rule (every place that creates users…)". That presumes REQ-002 creates users, and its
text does not.

**Failure mode:** The developer builds an Admin users page with no fields, validation, uniqueness
message (the REQ-001 unique index rejects a duplicate, but with what status and text?), last-Admin
rule or audit. Or the developer builds nothing, and the REQ-001 carry-in is lost.

**Fix:** Choose one, then state it in REQ-002:
- (a) Move user management to a new REQ (proposed REQ-007 *User management*). It owns: the create-user
  fields and validation, applying the REQ-001 stored-email rule (duplicate →
  `400 { "error": "Email is already in use." }`), role change, a rule that the last Admin cannot be
  demoted or removed, and history of role changes. REQ-002 keeps only `manage_users` = Admin.
- (b) Keep it in REQ-002 and add all of the above as ACs.

**Human question:** Q1, Q2.

### F3 [Blocker] [State] Opening a page the role cannot use: the "forbidden state" is undefined
**Problem:** REQ-005 (already refined) depends on this: "a Viewer returned to an Admin page sees that
page's forbidden state, REQ-002". REQ-002.AC1 covers only *controls*. It does not cover a page opened by
URL, such as `/admin/users` for a Lead or the Add run page for a Tester.

**Failure mode:** The page renders an empty shell, or a broken form whose save returns 403, or it
redirects without explanation. REQ-005 is untestable for that case, and testers have no expected result.

**Fix:** `- AC3 A signed-in user who opens a page whose primary action their role cannot perform (for
example Admin: users for a non-Admin, Add run for a Tester or Viewer, the Case editor for a Viewer) sees
"You do not have permission to view this page." in data-testid="forbidden" and a link to the Projects
dashboard. None of that page's data or controls are rendered. The URL is unchanged.`
List the restricted pages per action ID in the F1 catalogue.

**Human question:** Q4.

### F4 [Major] [Parity] AC2: the 403 has no body, no check order and no API-key rule
**Problem:** "API returns **403** for forbidden actions regardless of UI" does not say:
- the body. REQ-030.AC1 uses `{ "error": "<message>" }`, but no message is given;
- the order of checks. REQ-001 fixed an order for sign-in, and REQ-002 needs one too. Which response
  comes first for a forbidden request that also has no session (401), an invalid body (400), an
  unknown ID (400 `Field :<name> is not a valid ID.`) or a closed run (read-only)?
- whether a request authenticated by API key (PER-006, REQ-003) gets the role of the key's owner.

**Failure mode:**
- A Viewer posting to `add_case/99999` gets 400 "not a valid ID" for missing sections and 403 for real
  ones, so a forbidden caller can probe which IDs exist.
- One endpoint validates before it checks permissions, so a Viewer gets field errors.
- The API-key path skips the role check.

**Fix:** `- AC2 A request for an action the caller's role does not have (F1 catalogue), whether it is
authenticated by session (REQ-005) or by API key (REQ-003, the role of the key's owner), returns 403
{ "error": "You are not allowed to perform this action." } and changes nothing. Checks run in this order:
(1) authentication → 401 (REQ-005.AC3, REQ-003.AC2); (2) role → 403; (3) body and ID validation → 400
(REQ-030.AC1, AC2); (4) resource state (completed project, closed run, completed milestone).`

**Human question:** Q3.

### F5 [Major] [Clarity] AC1: "hides controls the role cannot use" is unbounded and not observable
**Problem:**
- "Hides" can mean CSS-hidden, disabled, or not rendered.
- "Controls" is not listed. The AC covers every control of every future REQ, so REQ-002 can never be
  shown done in its own PR.
- It does not say whether navigation links (for example Admin: users) count as controls.

**Failure mode:** A disabled button still exists and still works by keyboard (NFR-2). A CSS-hidden
control is in the DOM and a generated Playwright test finds it. Nobody can say when AC1 is complete.

**Fix:** `- AC1 A control for an action the role does not have (F1 catalogue: buttons, menu items,
navigation links) is not rendered: no element with its data-testid exists in the DOM. Hiding uses one
shared check, can(role, action) from packages/core, the same function the API uses for AC2.` Each
feature REQ then adds its own AC: "Hidden for <roles> and 403 per REQ-002 `<action ID>`." The checklist
already expects this (`[Roles]`).

### F6 [Major] [State] Role changes while the user is signed in, and the UI's response to a 403
**Problem:** The REQ does not say when a changed role takes effect: on the next request, or at the
next sign-in, with the role cached in the session. It also does not say what the UI shows when an
action it rendered returns 403, which happens with a stale page, a role change, or a race.

**Failure mode:** A demoted Lead keeps closing runs for up to 8 hours (REQ-005 session lifetime). A
stale page's save fails silently or shows a generic error, and the user loses their input.

**Fix:**
- `- AC4 The role is read from the user's record on every request; a role change applies to the user's next request in every session and to their API key.`
- `- AC5 When a save or action returns 403, the UI shows "You do not have permission to do this." as an alert (role="alert") and keeps the form's values.`

**Human question:** Q6.

### F7 [Major] [State] Role × resource state: does read-only bind Admin?
**Problem:** Completed projects (REQ-010.AC3), closed runs (REQ-021.AC4) and completed milestones
(REQ-020.AC3) are read-only. REQ-002 does not say whether that applies to Admin. Architecture §8
plans the L3 permission matrix as "persona × action × resource-state", so without this rule that
model has no oracle for its third parameter.

**Failure mode:** One endpoint lets Admin edit a closed run's results and another does not. The 3-way
rows carry two expected outcomes, and the generator warns (architecture §6.2).

**Fix:** `- AC6 Read-only states (REQ-010.AC3, REQ-020.AC3, REQ-021.AC4) apply to every role, including
Admin. A permitted role writing to a read-only item gets the error defined by that REQ, not 403.`
Each of those REQs then needs to state its own status and message. That is a finding for those REQs,
not scope for this one.

**Human question:** Q7.

### F8 [Major] [Consistency] REQ-002 is too big for one PR and depends on endpoints that do not exist yet (INVEST)
**Problem:** As written, REQ-002 has four parts: the role model, user management (F2), UI hiding across
all pages (AC1), and 403 on every endpoint (AC2). Only REQ-001 is built. Apart from `/api/auth/*`, no
`/api/v2` endpoint or feature page exists yet, so AC1 and AC2 have nothing to be tested against in
this PR. The API-key half of AC2 depends on REQ-003. The REQ has no "Depends on" line.

**Failure mode:** One of two outcomes:
- REQ-002 is signed off and then can't be finished until Epic B–D is built.
- REQ-002 ships with a test-only stub route, and each later endpoint forgets the check, because REQ-002
  is already "done".

**Fix (split):**
- **REQ-002 Roles and permissions (core):**
  - the role model: one global role per user (F9);
  - the action catalogue (F1) as `can(role, action)` in `packages/core`;
  - the API guard with the 403 body and check order (F4);
  - the UI helper and the rule that hidden controls are not rendered (F5);
  - the forbidden page (F3);
  - role read per request, and the UI's handling of a 403 (F6);
  - the read-only precedence rule (F7).

  It is testable now: L1 for `can()`, L1 component tests for the forbidden page, and L3 against
  `GET /api/auth/me` plus one guarded endpoint delivered with it. `Depends on: REQ-001, REQ-005`;
  REQ-003 for the API-key path.
- **New REQ-007 User management (Admin):** F2, including the REQ-001 stored-email carry-in.
- **Each feature REQ** (REQ-003, 010, 011, 012, 020, 021, 022, 030, 031) adds the AC "hidden for
  `<roles>` and 403 per REQ-002 `<action ID>`". Its cases hold the allowed and forbidden rows for its
  own endpoints.

**Human question:** Q1.

### F9 [Major] [Roles] Role scope and ownership are unstated
**Problem:**
- TestRail roles can be per project (`docs/testrail-reference.md`). REQ-002 does not say whether a role
  is global or per project, or whether a user can hold more than one role.
- It has no ownership rule. Can a Tester record a result on a test assigned to someone else
  (REQ-021.AC1 "optional assignee")? Can a Tester edit or delete another user's case?

**Failure mode:** One build restricts results to the assignee and another does not. Both claim REQ-002.

**Fix:** `Each user has exactly one role, which applies in every project. Permissions do not depend on
who created an item or to whom a run or test is assigned.`

**Human question:** Q8.

### F10 [Minor] [Consistency] Feature REQs read as if one role is exclusive
REQ-010.AC1 "Admin creates a project" agrees with the matrix. REQ-020.AC1 "Lead creates a milestone",
REQ-021.AC1 "Lead creates a run" and REQ-022.AC1 "Tester records a result" read as Lead-only or
Tester-only, but the matrix also allows Admin (and Lead for results). **Fix:** In those ACs, write "A
user with `manage_milestones_runs` (REQ-002)…" or "Lead (or Admin)…".

### F11 [Minor] [Clarity] "View everything" is too wide
Taken literally, it includes the users list, other users' emails and other users' API keys. NFR-5
already forbids showing a stored key. **Fix:** `view covers the pages and get_* endpoints in the
catalogue; the users list is manage_users; no role can read another user's API key.`

### F12 [Minor] [Consistency] Matrix labels do not match the persona permission IDs
The personas use `manage_projects_users`, `manage_milestones_runs`, `edit_cases_sections`,
`record_results` and `view`. The matrix uses prose labels with "&". **Fix:** Use the catalogue IDs
(F1) in both places. If projects and users are split as F1 proposes, a human updates the personas
(bindings §7).

### F13 [Minor] [NFR] No `data-testid` or accessibility rule for the new UI states
The forbidden page and the 403 alert are new interactive and announced states. **Fix:**
`data-testid="forbidden"` and `forbidden-home-link`, and the 403 alert as `role="alert"` (NFR-2,
NFR-3).

## Missing acceptance criteria (proposed)
- Action catalogue replacing the matrix (F1)
- AC1 rewritten: hidden means not rendered, using the shared `can()` (F5)
- AC2 rewritten: 403 body, check order, API-key parity (F4)
- AC3 forbidden page (F3)
- AC4 role read per request; AC5 UI response to a 403 (F6)
- AC6 read-only states bind every role (F7)
- Role scope and no ownership rule (F9); `Depends on: REQ-001, REQ-005 (REQ-003 for API keys)`;
  Out of scope: user management (moved to REQ-007), per-project roles, custom roles

## Test-design notes
| AC | Persona | Layer (TP §3.1) | Notes |
|---|---|---|---|
| Catalogue / `can()` | none (pure function) | **L1** | Full decision table: 4 roles × 7 actions = 28 rows, exhaustive and under the bindings §4 threshold at this granularity. The matrix is the oracle. |
| AC1 hidden | PER-001–004 | **L1** component tests with the role injected | Assert that the `data-testid` is absent, not that it is invisible. No L4: no journey in bindings §2 is a permission journey. |
| AC2 403 | PER-001–004 (session); PER-006 (API key, after REQ-003) | **L3** Supertest | Check order: one negative per step (401 before 403, 403 before 400 for an unknown ID, 403 before 400 for an invalid body). |
| AC3 forbidden page | PER-002–004 | **L1** component; L3 not applicable (the SPA route serves 200) | One agent-run Chrome check of a Viewer opening Admin: users (REQ-005 return-target case). |
| AC4 role per request | PER-002 demoted to PER-004 | **L3** | Change the role in the DB between two requests on the same session and the same API key. |
| AC5 UI on 403 | PER-003 with a stale page | **L1** component with a mocked 403 | |
| AC6 read-only × role | PER-001 | **L3** | Admin on a closed run gets that REQ's error, not 403 and not 200. |

| Parameter | Classes | Notes |
|---|---|---|
| role | Admin · Lead · Tester · Viewer | PER-001–004 |
| action class | view · manage_projects · manage_users · manage_milestones_runs · edit_cases_sections · record_results · own_api_key | from the F1 catalogue |
| auth | session · api-key | api-key rows wait for REQ-003 |
| resource state | writable · read-only (completed project / closed run / completed milestone) | applies to write actions only |
| request validity | valid · unknown ID (neg) · invalid body (neg) | negatives go in one at a time (TP §4.4.5) |

Pairwise: yes, **3-way** (High: permissions and security, bindings §4) over role × action class × auth ×
resource state. Generate it with `scripts/pairwise.mjs`; never hand-pick rows.
- Constraints: `view` has no read-only variant (exclude); `own_api_key` has no resource state; label
  role ∉ allowed(action) as `expect_forbidden`, and role ∈ allowed(action) with read-only as
  `expect_readonly_error`.
- Unauthenticated (PER-005) is a single negative: 401, never 403.

After the F8 split, the L3 rows for each endpoint live in that feature REQ's cases, and REQ-002's
cases cover `can()`, the guard, the check order and the forbidden page.

States: role is a value, not a lifecycle. The only transition is a role change (AC4), which takes
effect on the next request.

## Questions only a human can answer
1. **Q1 Split REQ-002?**
   - (a) Keep it as one REQ.
   - (b) Core REQ-002 (role model, catalogue, `can()`, guard, forbidden page, UI rules), plus a new REQ-007 for user management, plus a "hidden and 403 per `<action ID>`" AC in each feature REQ.
   - (c) As (b), plus a final "permission sweep" REQ after Epic D that re-tests every endpoint.
   - **Recommended: (b).** Each feature REQ already owns its endpoints, so its permission rows belong with it. (c) duplicates coverage (TP §2.6).
2. **Q2 User management in v1.**
   - (a) Admin creates users (name, email, role, initial password) and changes roles; the last Admin cannot be demoted; no delete.
   - (b) (a) plus deactivate.
   - (c) Seed users only; no user management in v1.
   - **Recommended: (a), as REQ-007.** Deactivated users are already out of scope in REQ-001.
3. **Q3 The 403 body and the check order.**
   - (a) One generic message, "You are not allowed to perform this action.", with role checked before ID and body validation.
   - (b) A message per action.
   - (c) Validation before role.
   - **Recommended: (a).** It does not let a forbidden caller probe which IDs exist.
4. **Q4 A forbidden page opened by URL.**
   - (a) An in-place "You do not have permission to view this page." with a link to the Projects dashboard.
   - (b) A silent redirect to `/projects`.
   - (c) Show it as Not found.
   - **Recommended: (a).** REQ-005 already promises a "forbidden state".
5. **Q5 Unlisted actions.** Confirm the F1 defaults:
   - completing a project is Admin-only;
   - completing a milestone is Lead and Admin;
   - `import_junit` is `record_results`;
   - export is `view`;
   - every role, Viewer included, can generate their own API key;
   - delete milestone, delete or reopen a run, and edit or delete a result do not exist in v1.

   **Recommended: accept all.**
6. **Q6 When a role change takes effect.**
   - (a) On the next request, in every session and for the API key.
   - (b) At the next sign-in.
   - **Recommended: (a).**
7. **Q7 Do read-only states bind Admin?**
   - (a) Yes, for every role.
   - (b) Admin can bypass them.
   - **Recommended: (a).** Reopening is an explicit action, out of scope.
8. **Q8 Role scope and ownership.**
   - (a) One global role; no ownership or assignee rules.
   - (b) Roles per project.
   - (c) Testers record results only on tests assigned to them.
   - **Recommended: (a).**
9. **Q9 Tester deleting sections that contain cases** (REQ-011.AC2 cascade-deletes cases, which is High-tier data deletion).
   - (a) Keep it as the matrix says.
   - (b) Restrict it to Lead and Admin.
   - **Recommended: (a)**, with the REQ-011 confirmation dialog. Confirm it, because it is irreversible.

## Out-of-scope suggestions
- Per-project roles, custom roles, admin impersonation, and an audit log of permission denials.
- Admin unlock of a locked email (REQ-004 out of scope) fits naturally into REQ-007 later.

## What is solid
- Four fixed roles with a strictly nested set of rights (Viewer ⊂ Tester ⊂ Lead ⊂ Admin) give a
  monotone, easy L1 decision table. Keep the nesting.
- AC2's "regardless of UI" puts enforcement on the server, which is the right principle.
- The seeded admin, lead, tester and viewer accounts and the `role` CHECK constraint already exist in
  `test-case-repo`, so the role model needs no data migration.
