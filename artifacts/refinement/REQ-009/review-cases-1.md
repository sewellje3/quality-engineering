# Adversarial coverage review: REQ-009 cases, round 1
Verdict: **NOT READY**: 0 Blocker · 3 Major · 5 Minor · risk 3×2 = 6 (Standard tier by Decision 2026-12-08)

Reviewed: `artifacts/cases/REQ-009.cases.json` (51 cases), `artifacts/cases/REQ-009.coverage.md`,
`artifacts/pairwise/REQ-009-TC-{001,012,022,032}.*`, and REQ-006-TC-009, TC-010 and TC-020 for channel agreement.
The settled decisions were not reopened: no L4, L1 for cross-tab on `tcm-auth`, Standard 2-way, strict matching, and two PRs.

Risk: impact 3 (open redirect, protected content shown to a visitor), likelihood 2 (many async races).

## Checks that pass
- **Pairwise.** `node scripts/pairwise.mjs <model> --check` reports all four row files as "up to date". Their strengths match the Standard tier: 2-way for TC-001, TC-012 and TC-032, and full for TC-022, which has 12 combinations. Constraints are recorded with a `why`, and each expect label comes from AC2, AC7 or AC8. Negative values sit outside the rows (TC-002 to TC-008 and TC-018), one rule clause per case. One note on TC-012: the `none_PER005` and `ended` sessions send the same stimulus (401 "Not signed in"), so they are one class with two personas. This is harmless, and the result is not affected.
- **No sleeps.** Every 15 s path uses fake timers, and every race uses held deferreds.
- **Layer.** Every case is L1 with a `why_layer` that holds up (TP §3.1). REQ-009 has no server rule of its own, and REQ-005's L3 cases already prove the 401 bodies. The split is not an inverted pyramid.
- **Channel agreement with REQ-006.**
  - REQ-006-TC-009 and TC-010 now name `new BroadcastChannel('tcm-auth')` and expect exactly one message, deep-equal to `{ "type": "signout" }`. They observe it through a separate listener instance opened by the test.
  - REQ-009-TC-029 uses the same pattern for `{ "type": "signin" }`.
  - The signout rows on the receiving side are TC-032, TC-043, TC-047, TC-049 and TC-050.
  - The two files agree. One gap: TC-029 says "exactly one message, `{ "type": "signin" }`" but not "deep-equal, no other fields", as REQ-006-TC-010 does. Use the same wording, because receivers treat any other message as ignored (TC-031).
- **Coverage.** Every AC and intro rule maps to a case: validator (a) to (d) with boundaries, matcher, unknown path, `/`, AC1 to AC11, Known user, Auth notice and History. Expected results are quoted from the text.

## Findings

### F1 [Major] [Errors] AC9, AC10, AC11: late or superseded `GET /api/auth/me` responses (case-author gap 2): **needs a REQ change**
**Problem:** AC9, AC10 and AC11 say what happens at 15 s. They do not say what a response that arrives *after* 15 s does. They also do not say which `/me` wins when a tab sends a second one while the first is still pending: AC11 makes "a tab on another page that has not yet received its first `GET /api/auth/me` response" treat a notice as Retry, so two `/me` requests are in flight. A `network error` (fetch rejects, no status) is not classified either, yet TC-034 and TC-040 assert an outcome for it. Elsewhere the project already settled this: REQ-001.AC17 aborts the request at 15 s, and REQ-006.AC7 "ignores any later response".
**Failure modes:**
- A late 200 on Sign in moves a user who is typing to `/projects` (AC5) after the form was shown.
- A late 200 removes the AC9 alert, or leaves it on screen above the page.
- In TC-048, the first `/me` (sent before the other tab signed in) returns 401 after the Retry's 200 and sends a signed-in user to Sign in.
- The network-error rows have no oracle from the text (TP §4.5).

**Fix (REQ, AC9; AC10 and AC11 cite it):** `A GET /api/auth/me with no response within 15 seconds is aborted at 15 seconds (as REQ-001.AC17) and any later response is ignored; a request that fails with no status (network error) counts as no response and is handled at once. When a tab sends a new GET /api/auth/me (Retry, a re-check, or a notice treated as Retry), the result of any earlier one still pending is ignored.`
**Cases, after the REQ change:**
- TC-035: Then: "a 200 released after 15,000 ms changes nothing: the alert stays and no dashboard is rendered".
- TC-041: Then: "a 200 released after 15,000 ms changes nothing: the form stays and the location is unchanged".
- TC-048: add a row: "the first GET /api/auth/me then returns 401 'Not signed in' → the dashboard stays and the location is /projects".
- TC-034 and TC-040: their network-error rows then follow from the text.

**Human question:** Is a late `/me` response ignored (recommended, consistent with REQ-001.AC17 and REQ-006.AC7), or acted on?

### F2 [Major] [State] AC7: "the response to a request sent before that navigation, and the result of an AC8 re-check begun before it, are ignored": only a late *401* is tested
**Problem:** TC-023 (a second 401) and TC-033 (a 401 against a 401) prove that a late *401* is ignored. Neither tests a late **200**, which is the dangerous case.
- A held page-data 200 that arrives after the AC7 navigation could render protected content on Sign in, or navigate back.
- A held AC8 re-check 200 would, by the *Known user* rule ("the last 200 of GET /api/auth/me"), set a known user and navigate to `/projects`.

**Failure mode:** AC7 says "renders none of that page's protected content". A stale success breaks this, and no case fails.
**Fix (new case, paste-ready):**
```json
{ "key": "REQ-009-TC-052", "title": "After an AC7 navigation to Sign in, a late 200 from an earlier data request or AC8 re-check is ignored",
  "persona": "PER-003", "layer": "L1", "risk": "Standard", "refs": ["REQ-009", "REQ-009.AC7"],
  "technique": ["Error guessing", "State transition"],
  "why_layer": "Ordering of responses in the app shell; held deferreds in jsdom with only fetch stubbed show it without a server or browser.",
  "scenario": {
    "given": ["the app shell rendered with its real router, auth state and API client in a memory router; only fetch is stubbed",
              "PER-003 on /projects?x=1 (GET /api/auth/me 200)",
              "one row per held request: a second /projects data request · an AC8 re-check GET /api/auth/me after a { \"type\": \"signin\" } notice",
              "a /projects data request returned 401 { \"error\": \"Session expired\" } and the tab is on /signin?returnTo=%2Fprojects%3Fx%3D1&reason=expired"],
    "when": "the held request of that row returns 200 (data with project names; or the re-check with PER-001 Admin)",
    "then": ["the location is still /signin?returnTo=%2Fprojects%3Fx%3D1&reason=expired and the Sign in form and data-testid=\"signin-expired\" are shown",
             "no project name, no data-testid=\"current-user-name\" and no data-testid=\"nav-admin-users\" is rendered",
             "a later in-app navigation to /projects sends GET /api/auth/me (no known user was set)"] },
  "automation": "planned", "status": "draft" }
```
PR tag: the data row is PR 1 and the re-check row is PR 2. Split it into two keys if the file tags by key range.

### F3 [Major] [Consistency] PR 1 cannot pass TC-019 without AC10's pending state, which coverage.md puts in PR 2
**Problem:** coverage.md says: "PR 1 therefore ships that call and the 200 → `/projects` branch. PR 2 adds the rest of AC10: the pending state…". TC-019 (PR 1) asserts "`signin-form` and `signin-expired` were **never** rendered" with `/me` 200. That only holds if Sign in renders nothing while `/me` is pending, which is TC-039, listed in PR 2.
**Failure mode:** Either TC-019 fails in PR 1, or PR 1 ships the pending state without its own case (TP §2.10: tests are written with the code).
**Fix (coverage.md build table):** `PR 1 | … | TC-001 to TC-028 and TC-039` and `AC5 (TC-019) is in PR 1, but it needs Sign in to send GET /api/auth/me and to render nothing while it is pending. PR 1 therefore ships that call, the pending state (TC-039) and the 200 → /projects branch. PR 2 adds the 401-after-failure, failure and 15 s branches (TC-040 to TC-042).` TC-039's URL has `reason=expired`, which PR 1 already handles, so nothing in the case changes.

### F4 [Minor] [Clarity] Page routes: "`/` redirects to `/projects`" with search or hash (case-author gap 1): **needs a one-line REQ change**
**Problem:** It is not said whether `/?x=1#h` keeps `?x=1#h`. This decides AC1's return target (`%2Fprojects` or `%2Fprojects%3Fx%3D1%23h`). Impact is low, but there is no oracle for it.
**Fix (REQ):** `` `/` (with any search or hash) redirects to exactly `/projects` before any other rule applies. `` Then lift TC-012's `root → extras none` constraint and let the generator place `/` with extras; all such rows expect `returnTo=%2Fprojects`. If the owner prefers that `/` keeps search and hash, state that instead. Either way the author can make the choice, and no human decision is needed.

### F5 [Minor] [Execution] TC-028 and TC-051: the `/start` entry is redirected by the app shell's own guard
**Problem:** "a memory router whose first entry is /start (outside the app's rules)". Inside the app shell, `/start` matches no page route. Going Back to it is therefore redirected again: to `/projects` if signed in, or to `/signin?returnTo=%2Fstart` if not. So "the location is /start" is either flaky or false.
**Fix:** `the test mounts a route /start outside the app shell (not under its guard) that renders data-testid="history-start"`; Then: `after Back, data-testid="history-start" is shown`.

### F6 [Minor] [TP] TC-030 duplicates TC-026 (TP §2.6)
Both cases have the same Given and When (sign in on `/signin?returnTo=%2Fprojects` with login 200). Both assert "no GET /api/auth/me after the login". Once PR 2 lands, TC-026 already fails if the tab re-checks its own notice.
**Fix:** retire TC-030 before sign-off, which is a draft change, and add `REQ-009.AC8` and "intro Auth notice: the sender ignores its own message" to TC-026's refs and title. Alternatively, keep TC-030 and drop its overlap by asserting only what TC-026 cannot see: in the same run, the test's listener receives the `signin` message *and* no `/me` follows.

### F7 [Minor] [Coverage] Missing rows (one value each, existing cases)
- TC-012 (or a new single case): a **visitor** at `/SignIn/` and at `/Projects` → `/signin?returnTo=%2FSignIn%2F` and `/signin?returnTo=%2FProjects`, and the form is never rendered at `/SignIn/`. The app-shell guard is the only defence against React Router's case-insensitive match, but today it is proven only for a signed-in user (TC-010).
- TC-046: a pending Sign in tab gets a `signin` notice, then `/me` returns **401** → the form is shown, the URL is unchanged, and `/me` was sent once ("otherwise AC10 applies").
- TC-016: `returnTo=%2Fprojects%3Fy%3Da%2520b` → lands on `/projects?y=a%20b`, not `a b`. This catches a double decode in the Sign in page, which the validator-only TC-001 cannot see.
- TC-005: `/projects/a<U+0080>b` is valid (just above U+007F; only *ASCII* controls are banned).
- TC-018: `returnTo=//evil.example` sent unencoded. AC4 lists both forms: "(also when sent as `%2F%2Fevil.example`)".

### F8 [Minor] [Coverage] AC7 "or a save" and "a save's 401 … that race" have no case (case-author gap 3)
No save form exists, so deferring this is reasonable. But nothing ties the clause to the REQ-008 cases, so REQ-009 can be signed off with the clause unproven forever.
**Fix (coverage.md, gap 3):** `REQ-009.AC7 (save 401, save/re-check race) is proven by REQ-008.AC1's cases; those cases must list REQ-009.AC7 in refs. Until then REQ-009.AC7 is partly covered.` No REQ change is needed.

## Case-author gaps: does each need a REQ change?
1. **`/` with search or hash:** yes, a one-line clarification (F4). Minor.
2. **Late `/me` after the 15 s time-out:** yes (F1). Extend it to superseded `/me` requests and to network errors. Major.
3. **AC7 for a save:** no REQ change. Record the deferral (F8).
4. **"sent … before it navigates":** no REQ change. It cannot be observed at L1 without asserting on timing; TC-029 and TC-026/TC-030 are enough. Accept it.
5. **Real cross-document delivery:** settled by Decision 2026-12-09. Nothing to do.

## What is solid
- The validator cases split by rule clause (a) to (d), with both sides of each character boundary, and TC-018 replays the full AC4 list as sent.
- The race cases use held deferreds (TC-023, TC-024, TC-033, TC-046 and TC-047), not timing.
- The History, Known-user and Retry branches each have an exact URL oracle, including the "plain `/signin`" against "`returnTo`" split between AC8 and AC1.
