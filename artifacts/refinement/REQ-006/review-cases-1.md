# Adversarial coverage review — REQ-006 Sign out — cases round 1
Verdict: **NOT READY** — 0 Blocker · 5 Major · 5 Minor · risk 3×2 = 6 (High: sessions and security, bindings §4)

Reviewed: `artifacts/cases/REQ-006.cases.json` (23 cases) and `REQ-006.coverage.md` against REQ-006
(round-3 text), REQ-005 (intro "Session-authenticated endpoints", AC2, AC3, AC8), REQ-009.AC7, AC8 and
NFR-6. `ready-check` maps every AC to at least one case.

## Ticket open item (REQ-005 logout rows) — verified
- Row (1) expired → TC-016: refs REQ-005.AC2; 401 "Session expired"; later request still "Session expired". ✔
- Row (2) none / unknown / ended → TC-017: refs REQ-005.AC3; three classes; exact body. ✔
- Row (3) `Content-Length: 1048577`, headers only → TC-018: refs REQ-005.AC8; raw socket; `Connection: close`; server closes. ✔
The author can tick the open item. (NFR-6 cannot go in `refs` under the schema; naming it in the title is fine.)

## Findings
### F1 [Major] [Layer] TC-006, TC-009, TC-010 — "The rule lives in one React component with fetch stubbed"
**Problem:** AC3 says "REQ-009.AC7 does not apply to the sign-out request". REQ-009 is built first and
puts a global 401 handler on UI requests. These cases test the sign-out component alone, so that
handler may not be mounted.
**Failure mode:** in the real app, a logout 401 goes through the REQ-009.AC7 handler and lands on
`/signin?returnTo=%2Fprojects%3Fx%3D1` (or `&reason=expired`). TC-006 still passes. The only L4 case
(TC-021) checks only the 204 path, so the defect escapes. This is the most likely defect in AC3.
**Fix (TC-006 Given, and the same for TC-009, TC-010):**
`"the app shell rendered with its real router and real API client (including REQ-009's 401 handling); only fetch is stubbed"`;
why_layer: `"The decision runs in the app shell (sign-out handler plus the REQ-009 401 handler) in jsdom; stubbing only fetch shows whether the 401 handler wrongly takes over, without a server or browser."`

### F2 [Major] [Coverage] AC7 — "ignores any later response to that request, including a 204 or 401"
**Problem:** TC-009 releases only a late **204**. A late **401** takes a different path, because it can
reach the REQ-009.AC7 handler (see F1).
**Failure mode:** a late 401 after the 15 s alert sends the user to `/signin?returnTo=…`. AC7 forbids
that navigation.
**Fix:** TC-009 Given row list: `"the released response, one row per class: 204 no body · 401 { \"error\": \"Session expired\" } · 401 { \"error\": \"Not signed in\" }"`.
Title: `"A 204 or 401 that arrives after the 15 s timeout is ignored: no navigation and no notice to other tabs"`.

### F3 [Major] [State] AC7 — "the next Sign out gets 204 or 401 and follows AC3"
**Problem:** no case covers this clause. A request that timed out must not stop the next sign-out from
working.
**Failure mode:** the late-response guard is a sticky "ignore" flag or an aborted controller that is
reused. The second click then sends nothing, or its 204 is ignored, and the user cannot sign out.
**Fix (new case):**
`REQ-006-TC-024 · L1 · PER-004 · refs REQ-006, REQ-006.AC7, REQ-006.AC3 · State transition · why_layer as F1 ·`
`given: ["app shell as F1, on /projects", "fake timers", "first POST /api/auth/logout never responds; the clock advanced 15,000 ms (alert shown)", "the second POST /api/auth/logout stubbed to 401 { \"error\": \"Not signed in\" }"]`
`when: "the user clicks \"Sign out\" again"`
`then: ["a second POST /api/auth/logout was sent", "the location is exactly /signin (no returnTo, no reason)", "no sign-out-error is shown"]`

### F4 [Major] [Oracle] TC-009, TC-010 — "a spy on the cross-tab notice that REQ-009 provides"
**Problem:** REQ-009.AC8 and its ticket (Minor assumption, F5) leave the mechanism to the developer
("storage event or BroadcastChannel"). There may be no module to spy on, so the oracle is not defined
yet (TP §6, TP §2.3: observe behaviour through a public interface, not a guessed internal). TC-009's
check is "zero calls", and it passes without testing anything if the spy sits on a function the
sign-out handler does not use.
**Failure mode:** the code posts to `BroadcastChannel` directly. TC-010's 204 row fails, or someone
"fixes" it by spying elsewhere, and TC-009 stays green either way. If the mechanism changes after sign-off,
the cases file needs a new sign-off (bindings §7).
**Fix:** in both cases, replace the spy with the observable channel:
`"a listener on the REQ-009.AC8 channel as REQ-009's build defines it (its BroadcastChannel name or storage key, recorded in REQ-009's coverage), attached in the test"`;
TC-010 then: `"the listener receives exactly one sign-out message in the 204 and 401 rows; none in the 500 row"`.
TC-009 then: `"the listener receives no message"`. Add a line under coverage.md "Weakly covered" that
TC-009 relies on TC-010's positive rows using the same listener. Finalise both cases against REQ-009's
built mechanism before sign-off (see human question).

### F5 [Major] [Oracle] TC-022 (AC5) — "the page contains no project names and no user name, and no request carrying the old cookie has returned data"
**Problem:**
- The Given seeds no project. On an empty dashboard, "no project names" holds trivially, which is
  exactly the bfcache paint the AC is about.
- Steps check only the `projects-dashboard` and `current-user-name` testids, which a cached render
  can show under other markup.
- The network clause is in the scenario but not in the steps.
- The step vocabulary has no Back, not-contains-text or network op, so the generator cannot emit this case.
**Failure mode:** a bfcache restore shows a project switcher or breadcrumb with project names. The case
passes because the dashboard testid is hidden.
**Fix:**
- Given: `"a project named \"Signout Probe 6A\" visible to PER-003 (API seed builder)"`.
- Step 1 check: add `{"op":"text","target":{"testid":"projects-dashboard"},"value":"Signout Probe 6A"}`
  so the precondition is real.
- Step 3 expected: `"Once signin-form is visible: URL exactly /signin?returnTo=%2Fprojects; the page text contains neither \"Signout Probe 6A\" nor the Tester's name; no response to a request sent with the old tcm_session after sign-out had status 200 (page network log)"`.
- `automation`: `"planned (hand-written Playwright: page.goBack, body text and network assertions are outside the op vocabulary)"`.
- Do the same in TC-023: set `automation` to hand-written, because the vocabulary has no op to open a
  second page or switch tabs.

## Minor
- **F6 [Minor] TC-020 rows.** Add `/signin?returnTo=%2Fprojects` (expect no `no-store`; it is the
  document TC-022 lands on, and a middleware that compares `req.url` to `/signin` would mark it).
  Add `/signinx` (expect `no-store`; it catches a `startsWith('/signin')` exemption).
- **F7 [Minor] TC-019 trigger.** `BEFORE UPDATE ON sessions` assumes that ending a session is an UPDATE.
  REQ-005 lets ended and unknown tokens behave the same, so a DELETE is a valid design and the trigger
  would miss it. Use `BEFORE UPDATE ON sessions` **and** `BEFORE DELETE ON sessions` → `RAISE(ABORT)`.
- **F8 [Minor] TC-015 transport.** AC6 cites REQ-005.AC4 and intro "HTTPS". Add a third transport value,
  `HTTP with X-Forwarded-Proto: https`, which expects no `Secure` (15 rows, still exhaustive).
- **F9 [Minor] TC-021 / TC-023 `url` op.** The op's semantics (exact match or prefix) are not defined
  in architecture §6.1. With a prefix match, `"/signin"` also passes for `/signin?returnTo=…`, and AC3's
  "no returnTo" check is lost. State it in the step: expected `"URL path+search is exactly /signin"`.
  TC-021 step 2 also says "empty Email and Password" but does not check it. Add the check, or drop the
  claim from `expected` (TC-006 proves it at L1).
- **F10 [Minor] TC-012 carried session.** Add a row with the Cookie `tcm_session=<unknown>; tcm_session=B`.
  It expects 401 "Not signed in" and B still live (REQ-005 "others … never authenticate"). This catches
  an implementation that ends the first *valid* cookie. Also, TC-018 sends no cookie, so its persona
  should be PER-005, not PER-003.

## Test-design notes
- Layer split L1 9 · L2 1 · L3 10 · L4 3 (L1 10 with F3). Not inverted. Pairwise is correctly not applied.
  TC-015 is exhaustive, with 10 rows (15 with F8).
- No sleeps. The 15 s boundary uses fake timers (TC-008). TC-018 must wait on the socket's `end`/`close`
  event with a test timeout, not a delay.
- Personas, `why_layer` and `journey: J1` are valid on every case.
- TC-009 and TC-010 assume a callable notice. If REQ-009 ships BroadcastChannel, check that jsdom in
  Vitest exposes it (Node's global does); otherwise the listener must use the storage event.

## What is solid
- All three REQ-005 logout rows are present with the right refs.
- The 5xx path (TC-019) uses a real failing store, not a mock.
- TC-018 also proves that AC6's cookie clearing reaches the early NFR-6 refusal path.
- The AC5 `no-store` case moved to L2 as Q7 A decided.
