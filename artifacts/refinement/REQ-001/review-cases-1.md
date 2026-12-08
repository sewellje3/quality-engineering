# Adversarial coverage review: REQ-001 Sign in test cases, round 1
Verdict: **NOT READY**: 0 Blocker · 2 Major · 5 Minor · TP tier **High** (bindings §4). Pairwise is correctly not used (see Layers).

Scope: `artifacts/cases/REQ-001.cases.json` (58 cases: 30 L1, 2 L2, 25 L3, 1 L4) and `REQ-001.coverage.md`. I checked them
against REQ-001 (AC1–AC17 and the intro rules), NFR-5, the ticket Decisions, review-4's test-design table, TP §7.1 and bindings §1–§7.
`ready-check --report` shows every AC referenced. The findings below are about conditions that are referenced but not covered.

## Findings

### C1 [Major] [TP §4.5] AC1: "lands on the Projects dashboard" has no oracle in any case
**Problem:** TC-017 asserts "the router location is the Projects dashboard route", but neither REQ-001 nor architecture §7 names
that route. TC-058's last step checks only `current-user-name` and `hidden signin-submit`. Its `expected` says "The Projects
dashboard is shown", but no check op asserts it. The coverage file defers the check to "once the built app has one", which
takes the oracle from observed behaviour (TP §4.5, §7.1).
**Failure mode:** If sign-in lands on Project overview, a blank shell or an error page, TC-017 and TC-058 still pass, provided the
form is gone and the header renders. AC1's actual condition, the dashboard and not somewhere else, is untested. Two developers
will also assert two different paths in TC-017. REQ-005.AC6 and AC14 ("lands on / is redirected to the Projects dashboard") inherit
the same hole.
**Fix (requirement, owner):** Add to the REQ-001 intro, Form paragraph: `The Projects dashboard is the route `/projects`; its page
root is `data-testid="projects-dashboard"`.` Then fix the cases:
- TC-017 `then`: `["the router location pathname is '/projects'", "data-testid=\"projects-dashboard\" is rendered", "the Sign in form is no longer rendered"]`
- TC-058 step 4 `check`: add `{ "op": "url", "value": "/projects" }, { "op": "visible", "target": { "testid": "projects-dashboard" } }`
**Human question:** What are the path and the test id of the Projects dashboard? (recommended: `/projects`, `projects-dashboard`)

### C2 [Major] [Inputs/Data] Intro: "Each normalised email belongs to at most one user; … must reject a duplicate" has no case
**Problem:** The REQ states this rule, and REQ-001's PR builds the seed that every L3 case depends on, but no case covers it.
TC-031 goes further and stores a non-normalised email (`'Ölaf@Example.com'`), so uniqueness has to hold on the normalised value.
SQLite's `UNIQUE … COLLATE NOCASE` folds ASCII only, which is the same trap TC-031 guards against for the lookup.
**Failure mode:** `ölaf@example.com` and `ÖLAF@example.com` are both stored. A lookup by the normalised email then matches two
users, and sign-in authenticates whichever row the query returns first. That is account confusion on a High-tier REQ.
**Fix:** Add a case.
```json
{ "key": "REQ-001-TC-059",
  "title": "A second user whose normalised email equals an existing user's is rejected, including non-ASCII letter case",
  "section": "Access/Sign in", "persona": "PER-003", "layer": "L2", "risk": "High: authentication, account confusion (bindings §4)",
  "refs": ["REQ-001"], "technique": ["Equivalence", "Error guessing"],
  "why_layer": "Uniqueness is enforced where users are written to SQLite, whose NOCASE collation and lower() fold ASCII only; only the real engine shows it.",
  "scenario": {
    "given": ["a user stored by the seed's user builder with the row's first email"],
    "when": "the seed's user builder inserts a second user with the row's second email (rows: 'tester@example.com' then 'Tester@Example.com'; 'ölaf@example.com' then 'ÖLAF@example.com')",
    "then": ["the insert fails with an error", "the users table holds exactly one user whose normalised email is the row's normalised email"] },
  "automation": "planned", "status": "draft", "tcm_id": null }
```

### C3 [Minor] [Boundary] AC9 / intro "Password: … not trimmed; 1–128 chars": the untrimmed length boundary is untested; TC-043 duplicates an L1 boundary
**Problem:** TC-009 tests 129 ASCII chars only. A validator that trims the password before counting its length passes every
password case. TC-008's `'   '` row checks only that the value is non-empty. Separately, TC-043's first row ("254-char unknown
email") is an ASCII duplicate of TC-005 at L3. It cannot catch the UTF-16 `.max()` mistake that its `why_layer` names, and it
contradicts the coverage note that "exact length boundaries are tested only at L1".
**Fix:** TC-009 `when`: `"the shared validator checks each password row (rows: 129 ASCII chars; 128 ASCII chars + 1 trailing space; 1 leading space + 128 ASCII chars)"`.
TC-043 first row: `"unknown email of 242 ASCII chars + 12 × U+1F600 (254 code points, 266 UTF-16 units) + password 'x'"`.

### C4 [Minor] [Errors] AC17: "ignores any later response" is covered only for a late 200
**Problem:** TC-026 tests a late **200** only. A late **401** that the handler still processes would replace the AC16 alert with
"Invalid email or password" and clear the password, which breaks AC16 ("both fields keep their values") and AC17.
**Fix:** TC-026 title `"A response that arrives after the 30-second abort is ignored"`. Set `when` to
`"the mocked fetch then resolves with each row (rows: 200 with the Tester's user object; 401 { \"error\": \"Invalid email or password\" })"`.
Add to `then`: `"signin-password still holds its value"`.

### C5 [Minor] [Coverage] Intro Form rules: visible labels and the removal of field messages have no case
**Problem:** "the inputs have the visible labels "Email" and "Password" … the button "Sign in"" is asserted nowhere. TC-058 step 1
checks test ids only. "Each submit first removes the alert **and the field messages** from the previous submit": TC-029 covers
the alert but not field messages.
**Fix:** Add two L1 cases.
- `REQ-001-TC-060` "The Sign in inputs are labelled 'Email' and 'Password' and the button is named 'Sign in'". Given: PER-005, Sign in page rendered. When: the form is queried by accessible name. Then: `getByLabelText('Email')` is `signin-email`; `getByLabelText('Password')` is `signin-password`; `getByRole('button', { name: 'Sign in' })` is `signin-submit`. Refs `["REQ-001"]`.
- `REQ-001-TC-061` "A new submit first removes the previous field messages". Given: PER-003 on /signin, "Email is required" and "Password is required" shown from the previous submit; Email now 'tester@example.com', Password 'Secret-Pass1'; fetch mocked to stay pending. When: the Tester clicks "Sign in". Then: `signin-email-error` and `signin-password-error` are not rendered; fetch was called once. Refs `["REQ-001", "REQ-001.AC8"]`.

### C6 [Minor] [TP §6.3] Four cases are not concrete enough for two developers to write the same test
- **TC-028** `when` holds two actions ("clicks "Sign in", then presses Enter"). Fix: add to `given` `"the Tester has clicked \"Sign in\" and the request is pending"`, and set `when` to `"the Tester presses Enter in Password"`.
- **TC-037** `given` points at another case ("the response to REQ-001-TC-036's request"). Cases must be independent. Fix: `"a wrong-password response W for PER-003 'tester@example.com', requested earlier in this test"`, with then: `"the body bytes equal W's body bytes"`.
- **TC-023** does not say how the paste is done. `fireEvent.change` ignores `maxlength`, so the case cannot fail. `@testing-library/user-event`'s `paste` applies it (confirm this on the first implementation). Fix: add to `given` `"the paste is done with user-event paste, not fireEvent.change"`.
- **TC-014** assumes that the body-object check is in the `packages/core` validator. The REQ only puts the *field* validator there. Fix: add to `given` `"the shared validator takes the parsed body as unknown and checks that it is an object first"`. Otherwise drop TC-014, because TC-048 covers the same classes.

### C7 [Minor] [NFR-5] "a random salt … per password" is not checked
**Problem:** TC-032 checks the salt length only. A hasher, or a seed that wants deterministic output, with a fixed salt passes every case.
**Fix:** Add a case.
`REQ-001-TC-062` L1, PER-003, refs `["REQ-001"]`, title "NFR-5: hashing the same password twice gives different salts". Given: the password hasher. When: 'Secret-Pass1' is hashed twice. Then: the two PHC strings have different salt segments, and each verifies 'Secret-Pass1'.

## Layers and pyramid (TP §2.1, §2.2, §3.1)
- The shape is 30 / 2 / 25 / 1, which is a pyramid, not inverted. L3 at 43 % is heavy for "Few". The author justifies it: 9 cases are
  HTTP transport (AC13–AC15) and the rest are targeted error guesses at route schemas. I accept it. TC-039, TC-045 and TC-046 repeat
  the full L1 class tables at L3, where one or two rows per field would show the wiring (TP §2.6). That costs only Supertest
  milliseconds, so it is not a finding.
- No L3 case has to move down. TC-031 and TC-032 are correctly at L2, and C2 adds one more L2 case.
- The L1 cases can observe what they claim, except as noted in C1 (no route to assert) and C6 (TC-023 paste method, TC-014 location).
- Pairwise is correctly not used. No behaviour has 3 or more independent parameters: the order of checks is a decision table, and
  the success path is role × email form.
- Personas are all from the library (PER-001 to PER-005). TC-058 is the only L4 case; it names J1 and has steps.

## Owner decisions raised in the coverage file
1. **AC11 real-browser clause.** **Accept the L1 proxy**, with C6's user-event fix. TC-022 pins the attributes that decide browser
   behaviour, and TC-023 with user-event `paste` fails if `maxlength` comes back. Without `maxlength`, what Chrome and WebKit do on
   paste is platform behaviour, not product code, so a new journey (gate H2) buys almost nothing. Optional: add `steps` to TC-023
   and run it once in Claude in Chrome (bindings §1). That covers Chrome only. Record the acceptance in the ticket Decisions.
2. **NFR-5 (b) at L2.** **Accept.** The risk is in what the seed (and later REQ-002) writes to the users table. No HTTP path exposes
   it, so L3 adds wiring without adding confidence (TP §3.1 wins). Ask the owner to change "(b) L3" to "(b) L2" in NFR-5 at the next
   edit, so the text and the cases do not drift. Add C7 for the salt.
3. **J1 scope.** **Accept** PER-003 in `chrome` and `webkit`. Role is an API fact, and TC-034 covers it at L3 (L4 only samples).
   Condition: J1 must remain one journey. REQ-006's sign-out case should continue from TC-058's signed-in state, in the same
   Playwright spec. It should not repeat the sign-in steps in a second L4 test (TP §2.6).
4. **Email lookup reading (TC-031).** **Accept the reading**: stored emails may be non-normalised, and the match is on the
   normalised value on both sides. The text supports it: AC3 says "the stored email, not the submitted text", and the intro's
   "each *normalised* email belongs to at most one user" would be redundant if stored emails were always normalised. The reading
   makes C2 mandatory. Ask the REQ-002 owner to state how a new user's email is stored (recommended: trimmed, as entered, with a
   unique normalised value).

## Notes for the requirement (not counted; for the orchestrator)
- AC16 excludes **400** from the generic alert, but no AC says what the UI shows when the API returns a 400. That can happen if the
  UI and the API ever disagree, or when the API answers with the body error. Suggest: "a 400 shows the API's `error` text as the alert".
- NFR-5 check (d) cases have no home until REQ-113.AC6 exists. The orchestrator still has to raise it.
- `refs` cannot name NFR-5 (schema pattern `REQ-\d+(\.ACn)?`), so TC-016, TC-032, TC-056 and TC-057 trace to NFR-5 by title only.

## What is solid
- The boundaries are tested on both sides with exact numbers: 0/1/254/255 code points, 0/1/128/129, 16,384/16,385 bytes, and
  29,999/30,000 ms. The error guesses are sharp: code points vs UTF-16, `İ` counted before lower-casing, SQLite ASCII folding,
  and Express HTML errors.
- Expected texts and status codes are quoted from the REQ, not invented. TC-037 compares the 401 bytes, which proves "identical".
- Splitting NFR-5 (c) into TC-056 and TC-057 is the right call for one condition per case.

## Questions only a human can answer
1. C1: What are the path and the test id of the Projects dashboard? (recommended: `/projects`, `projects-dashboard`)
2. Owner decisions 1–4 above. Recommended: accept all four, with the conditions given.
