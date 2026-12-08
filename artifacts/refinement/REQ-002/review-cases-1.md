# Adversarial case review — REQ-002 Roles and permissions — round 1
Verdict: **NOT READY** — 0 Blocker · 2 Major · 5 Minor · risk 3×2 = 6 (high) · TP tier **High → 3-way**

Scope: `artifacts/cases/REQ-002.cases.json` (27 cases), `REQ-002.coverage.md`,
`artifacts/pairwise/REQ-002-TC-013.*`, judged against TP §7.1 and the REQ-002 round-4 text and the
ticket Decisions. `node scripts/pairwise.mjs --check` reports the rows up to date.

## Coverage summary
- **ACs:** all 10 have at least one case, and each case traces to its AC. AC1 → TC-005–007; AC2 → TC-004, 013, 026; AC3 → TC-008, 009;
  AC4 → TC-021–023; AC5 → TC-010; AC6 → TC-015–020; AC7 → TC-001–003; AC8 → TC-012, 014; AC9 → TC-011;
  AC10 → TC-024–027.
- **Confirmed assumptions with behaviour in this PR:**
  - Order of checks: 401 before 413/400 is TC-018; 403 before 413/400 is the TC-013 body rows.
  - `own_api_key` for every role: the TC-001 cells.
  - The 403 alert on a save is correctly left to REQ-007.AC11, because there is no save in REQ-002.
- **Negative paths:** every role rule has an allowed and a forbidden case (Admin vs Lead/Tester/Viewer, at L1 and L3). Each of the 401 classes has a case: no cookie, unknown token, ended, expired, Basic only, unmatched path, and body before auth. The role-change transition has a case in both directions.
- **Layers: accepted as justified.** L3 (15) is larger than L1 (11), but this is not the inverted shape that TP §2.2 forbids. There is no L4, and the L1 cases run about 50 rows. Every L3 case tests one of these, and none has a seam below the wired Express app:
  - middleware order (auth → guard → parser → 404);
  - the role being read again from `users` on each request;
  - the route registry.
  
  Two L3 cases should go anyway (F1, F5). That leaves 13 L3 cases.
- **Personas:** all are valid IDs. TC-001, TC-024, TC-025 and TC-027 have nominal personas because they have no actor; the author says so. This is acceptable.
- **Pairwise (TC-013):** correct.
  - 3 independent parameters, strength 3. With 3 parameters this is the full constrained product: 20 rows out of 24.
  - Rows are tool-generated, and every constraint has a recorded `why`.
  - The expected-result rules come from the catalogue (TP §4.5).
  - Rows that combine a forbidden role with a bad body do not break TP §4.4.5. Which check wins is the behaviour under test, and each row has exactly one defined outcome.
  - Excluding Admin × body is right: REQ-002 gives no oracle for a body sent to a route that takes none.

## Findings

### F1 [Major] [Consistency] TC-017 can not run in REQ-002's PR
**Problem:** TC-017's Given is "signed out with POST /api/auth/logout (REQ-006.AC5)". REQ-002's
"Depends on" is "REQ-001, REQ-005", and REQ-006 is `draft`.
**Failure mode:** REQ-002 can not reach `done` with every case automated. The dev will either drop
TC-017 without anyone noticing or fake the sign-out, for example by deleting the session row. Deleting
the row turns TC-017 into a copy of TC-015 row 2, the unknown token. The real risk it targets is a soft-ended session whose token still resolves to a user, and that would then go untested.
**Fix:** Move the case to REQ-006's cases, under REQ-006.AC1: "a Viewer's signed-out session gets **401**
`{ "error": "Not signed in" }` on `GET /api/users`, not 403". REQ-006 then lists REQ-002 in its "Depends on". This is how Q12 A already places cases: "the cases go in the REQ that ships the request they call". Retire the key REQ-002-TC-017 or leave it unused; never reuse it. The alternative, adding REQ-006 to REQ-002's "Depends on", is a requirement change and needs the owner (question 1).

### F2 [Major] [Execution] The agent-run steps of TC-008 and TC-010 can not run as written
Under `qa-browser-execution` §2–§3:
- **TC-008:**
  - The runner signs in as the persona (Viewer) before step 1. Step 1 then opens
    `/signin?returnTo=%2Fadmin%2Fusers` and expects "The Sign in form is shown". REQ-005.AC14 says a signed-in user who opens Sign in is redirected to `/projects`. The result is a false **Failed**, or a **Blocked**.
  - The steps also test a second condition, the REQ-005.AC5 return target, which breaks TP §2.4.
  - Step 4's expected result includes "the network log has no GET /api/users request". It has no `check` op, and the runner's tool set can not read network requests, so the step is Blocked under "never guess".
- **TC-010:**
  - Step 2, "set this user's users.role to "Lead" with the test-data helper", has no `do` op. No test-data helper exists. The runner sets up state "through the API or the seed", and no API changes a role until REQ-007 ships. The step is Blocked.
  - If someone performs it by hand, it demotes the only seeded Admin and never restores the role. The runner reuses one session per role (§2.5), so TC-011's Admin check in the same run then gets the forbidden page. That breaks TP §6.3: cases must be independent and clean up after themselves.

**Failure mode:** The one agent-run check that bindings §1 requires before automation produces false Failed or Blocked results for AC3, AC5 and AC9. Either the defect report is noise, or the checks get skipped.

**Fix:**
- **TC-008 steps:** "Open `/admin/users`" (`goto /admin/users` as the signed-in Viewer, which is the "opens by URL" of AC3). Then check `url /admin/users`, the `forbidden` text, the `forbidden-home-link` text, and `hidden admin-users` / `nav-admin-users`. Remove the network-log clause from `expected`; TC-009 proves it at L1. Leave the return-target path to REQ-005.AC5's cases.
- **TC-010:** remove the `steps` from REQ-002 and keep the L1 case. Add the agent-run stale-Admin check to REQ-007's cases:
  - REQ-007.AC1 creates a second Admin, and the case runs as that throwaway Admin;
  - the seeded Admin demotes them with "Save role" in another tab;
  - then the throwaway Admin clicks "Users".
  
  That check needs no database helper and does not poison the seeded Admin.

### F3 [Minor] [Clarity] TC-019 row `POST /api/health` asserts a rule REQ-002 does not state
REQ-002.AC6 covers "a path under `/api/` that matches no route". `/api/health` *does* match a route, but only for GET. The 401 for a method mismatch comes from the ticket's Dev note, not from the REQ, so the oracle breaks TP §4.5. The authenticated `POST /api/health` (404? 405?) is not stated anywhere.
**Fix:** Ask the owner (question 2). If the answer is yes, the author adds to the intro: "a method that is not registered for a path counts as a path that matches no route". Until then, move the row out of TC-019 into its own case, so a 401/404 disagreement points at one reason.

### F4 [Minor] [Roles] TC-013's `session_plus_basic_other_user` can not catch the defect the coverage note claims
The header carries `base64(email:password)`. No REQ ever accepts a password in Basic. REQ-003.AC1 is `email:apikey`, and API keys do not exist in REQ-002's PR. So the value behaves the same as any arbitrary Basic header. The claim "an app that lets Basic auth win over the session then fails a row" does not hold. The ticket assumption (F17) is "a valid session plus an API key on `GET /api/users` is decided by the session". No case anywhere tests it with a real key.
**Fix:**
- Rename the class `session_plus_basic_header` (any Basic value) and correct the coverage note.
- Record a hand-off in the REQ-003 ticket. REQ-003 needs a case: an Admin session plus a valid key of the Viewer → `GET /api/users` 200, and a Viewer session plus the Admin's valid key → 403.

### F5 [Minor] [TP] Duplicates at the same or a lower layer (TP §2.6, §2.3)
- **TC-021 and TC-023:** TC-021 (Admin → Viewer, one session, 403) is contained in TC-023 (Admin → Lead, both sessions 403). The target role adds nothing, because `can()` is fixed by TC-001. Fold TC-021 into TC-023, or retire it, which needs human approval.
- **TC-012:** its "each entry has exactly the keys id, name, email, role" binds the repository to the projection. The projection may live in the serializer, which TP §2.3 counts as an internal. TC-014 already proves the keys at L3. Keep TC-012 to the order assertion.

### F6 [Minor] [Clarity] TC-010 "no loading indicator remains" has no oracle
No REQ names a loading indicator or its `data-testid`, so a tester can not see pass or fail.
**Fix:** drop the clause. The forbidden page shown in place of the content, with 0 `admin-users-row` and no `admin-users`, already excludes "a spinner that does not end" (AC5).

### F7 [Minor] [Consistency] TC-026 hard-codes "exactly 3 requests"
That is true only while the registry holds one route. The sweep is meant to be inherited: the first REQ-007 route breaks the case, and changing it changes REQ-002's signed cases hash (bindings §7).
**Fix:** use this Then: "one request per (registered guarded route, role with `can()` false); in REQ-002 that is the 3 requests Lead, Tester, Viewer → `GET /api/users`".

## Notes (not findings)
- **Build order:** every case assumes REQ-005, which is `draft` and unbuilt (`/api/auth/me`, the session check, the injected clock). This is declared in "Depends on", so it is not a case defect.
- **Existing-test rewrite:** the authenticated half of `app.int.test.ts` ~line 31 (malformed JSON → 400) has no home until REQ-007. The dev must change it in this PR, because its unauthenticated meaning becomes TC-019's 401. Deferring the authenticated half removes coverage, so it needs the owner's approval (bindings §7, question 3).
- **Admin × body exclusion:** the `why` cites "REQ-007.AC10 owns the 413/400 order for an Admin". REQ-007.AC10 is about the forbidden roles. The exclusion is still right; the citation is wrong (REQ-007 intro order of checks).

## What is solid
- The `can()` oracle covers all 24 cells, plus prototype-key unknowns. Every other case cites it, and no case re-derives the table.
- The body and credential rows of TC-013 predict a real defect: the global `express.json` at `app.ts:39`.
- TC-025 and TC-027 prove that the AC10 inventory and the sweep can fail.

## Questions only a human can answer
1. **TC-017 (F1):** move the signed-out-session case to REQ-006.AC1, or add REQ-006 to REQ-002's "Depends on"? Recommended: move it. This is already the Q12 A placement rule.
2. **Method mismatch (F3):** does `POST /api/health` count as "a path that matches no route"? If yes, unauthenticated gets 401 and authenticated gets 404 `{ "error": "Not found" }`. Recommended: yes, so that no unauthenticated probe can map the routes by method.
3. **`app.int.test.ts` ~line 31:** approve deferring its authenticated 400 half to REQ-007 (`POST /api/users`), since REQ-002 has no body route? Recommended: approve, and record it in the REQ-007 ticket.
