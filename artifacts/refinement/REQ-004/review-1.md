# Adversarial review — REQ-004 Sign-in lockout — round 1
Verdict: **NOT READY** — 0 Blocker · 5 Major · 3 Minor · risk 3×2 = 6 (High tier: permissions and security, bindings §4 → 3-way)

Risk: impact 3 (the lockout is the only brute-force control in v1; a bypass leaves every account open to
password guessing). Likelihood 2 (the rules are well stated; the gaps are concurrency, storage and seams,
where a lockout is usually broken).

## Previous findings
None (round 1). The ticket's Decisions (separate locked message for any email, password-only lock,
counting rules, split, build order) are settled and are not reopened here.

## Findings

### F1 [Major] [Errors] AC1, AC3 — "Each failure adds 1 to the failure count"
**Problem:** Nothing says what happens to attempts for one email that arrive at the same time. Checking
the password with argon2id (NFR-5, m ≥ 19 MiB) takes tens of milliseconds, so a "read state → verify
password → write count" handler has a wide race window.
**Failure mode:** An attacker sends 200 wrong-password requests for `lead@example.com` in parallel. Each
one reads `unlocked(0..4)` before any write lands, so all 200 are checked and get 401. That is 200 guesses
instead of 5, and the lockout is bypassed. Two parallel failures can also both write `n+1`, so a failure
is lost. A correct password racing the 5th failure can either sign in or be locked out, depending on timing.
**Fix:** add
`- AC8 Attempts for the same normalised email are decided one at a time: the lock check, the password
check and the count update for one attempt finish before the next attempt's lock check begins. Of N
wrong-password requests for an email in unlocked(0) that arrive at the same time, exactly 5 get 401
and N − 5 get 429, and the email is locked from the 5th failure.`
Implementation choices are open (a per-email mutex, or a conditional UPDATE inside a transaction). The
oracle is the 5 / N − 5 split, which can be tested at L3 with `Promise.all`.

### F2 [Major] [Data] intro "States per normalised email" — where the state is kept
**Problem:** The REQ defines the state machine but not where it is stored, or whether it survives a
restart.
**Failure mode:** One engineer keeps a `Map` in memory, another uses a SQLite table. With the in-memory
version, restarting the server (or a crash it can trigger) clears every lock and count, so an attacker
can bypass the lockout. The REQ gives no way to tell which build is correct. It is also unspecified
whether a 5th failure whose count update fails to store is answered 401 (fail open: the lock is lost)
or 5xx.
**Fix:** add
`- AC9 The failure count and the lock end time are stored in the database: after the server restarts,
an email in locked(until T) is still locked until T, and an email in unlocked(n) keeps n. If the
count update for a failure cannot be stored, the response is 500 (not 401) and the state is unchanged.`
**Human question:** Q1 below. Recommended option A (database).

### F3 [Major] [Inputs] AC3 — "an attempt at t5 + 14:59 is locked; at t5 + 15:00 the lock has ended"
**Problem:** The boundary is given only to the second, but the clock is read in milliseconds (REQ-005
uses ms for the same reason). "t5 is the time of the 5th failure" also does not say which clock read
that is: when the request arrives, or when the slow password check finishes.
**Failure mode:** If the lock end is stored as whole Unix seconds (common in SQLite), t5 is truncated
and the lock ends up to 999 ms early. That still passes a test at 14:59 and 15:00, so nothing catches
it. If t5 is read after argon2 but the next attempt is compared with its arrival time, the two clock
reads disagree.
**Fix:** reword AC3:
`... locks that email until t5 + 900,000 ms, where t5 is the injected-clock time read at that attempt's
lock check (REQ-001 check 6): an attempt whose lock check reads t5 + 899,999 ms is locked (429); one at
t5 + 900,000 ms is not locked, and the count is 0 before that attempt is counted.`

### F4 [Major] [Outputs] AC4 — UI after a 429
**Problem:** AC4 says where the alert appears but not what happens to the fields. REQ-001.AC4 (401:
email kept, password cleared) and REQ-001.AC16 (other statuses: both kept) both leave 429 out, so no
rule covers it. AC4 also does not say whether the UI shows the response's `error` text or a fixed
string, or which `data-testid` the alert uses.
**Failure mode:** One build clears the password and another keeps it. The cases have no oracle for
the fields, and a browser-run case cannot assert anything about them.
**Fix:** add to AC4:
`... as the alert (role="alert", data-testid="signin-alert") above the form, using the UI's own text
(not the response body); the email field keeps its value and the password field is cleared, as for
REQ-001.AC4.`
(Clearing the password matches the 401 behaviour, so a user who keeps pressing Enter does not keep
resending the same password. Choosing "keep both" instead is equally testable. The author picks one.)

### F5 [Major] [Consistency] AC6 — API-key clause; failed API-key authentication
**Problem:** (a) REQ-003 has no ticket and no build slot, and `/api/v2` has no endpoint before REQ-012.
"Depends on: REQ-001" means AC6's API-key clause cannot be tested when REQ-004 ships, so `ready-check`
case mapping will have an AC with no runnable case. (b) AC6 says API keys keep working while the email
is locked. It does not say the reverse: whether a `/api/v2` request with a wrong key for that email
(REQ-003.AC2, 401) is a *failure*. REQ-001 defines a failure as a `POST /api/auth/login` 401 only, but
an auth layer shared by both paths could count both.
**Failure mode:** (a) The AC6 case stays `planned` forever, or someone builds a stub `/api/v2` route
only to satisfy it. (b) Bad API-key calls from a misconfigured CI job lock the owner's password sign-in.
**Fix:** (a) Follow the REQ-005 precedent (cases go in the REQ that ships the request) and append:
`AC6's API-key clause is proven by REQ-003's cases (refs REQ-004.AC6); REQ-004's cases prove the
session clause.` (b) Add to AC6: `A /api/v2 request rejected for bad API-key credentials (REQ-003.AC2)
is not a failure and does not change the count or the lock.`
**Human question:** Q2 below.

### F6 [Minor] [Clarity] AC3 — "The 5th consecutive failure"
"Consecutive" can be read as "with no other response in between", so a 400 or a 429 between failures
would reset the run. The intro's state machine says only a successful sign-in resets the count.
**Fix:** `The 5th failure since the count was last 0 (only a successful sign-in or the end of a lock
sets it to 0; 400, 413, 429 and 5xx responses neither add to it nor reset it) ...`

### F7 [Minor] [Parity] AC5 — "the same status and body"
Headers are not covered. A `Retry-After` header carrying the time left would break AC4's "does not
change with the time left". A header that differs between unknown and existing emails would reveal
which emails are registered.
**Fix:** `... the same status, body and headers (apart from Date); the 429 carries no Retry-After header.`

### F8 [Minor] [TP] Ticket — four unchecked Major assumptions
Assumptions 1, 2, 3 and 5 are now written into the intro, AC1, AC3, AC4 and AC6. They are still `[ ]`,
so they will block `ready-check` until a human confirms them (Q3).

## Missing acceptance criteria (proposed)
- `AC8` serialised attempts per email (F1).
- `AC9` stored state survives restart; failed count write → 500 (F2).

## Test-design notes
Layer plan (TP §3.1):
- **L1** (`packages/core`): a pure function for the state machine,
  `next(state, event ∈ {failure, success}, now) → state`, plus `isLocked(state, now)`. It covers AC1,
  AC2, the AC3 boundaries and AC4's "not counted, not extended". Most cases go here.
- **L3** (Supertest + in-memory SQLite, injected clock): the wiring. That covers 401 on the 5th
  failure, 429 on the 6th, the 429 body, the AC5 parity matrix, AC7 (400 before 429), AC6 (the
  session via the REQ-002 check), F1 concurrency, F2 restart (a new app instance on the same DB),
  and the REQ-005.AC7 seam (429 leaves the carried session unchanged; that case already exists in
  REQ-005's cases).
- **L1 component** (fetch stubbed): the AC4 alert and the fields after a 429.
- **No L4.** Lockout is not part of J1, and a new L4 case needs human approval. It is not recommended.

Personas: PER-003 Tester for the existing account (role is not a lockout parameter; one case uses PER-001
Admin to show Admin is not exempt), PER-005 for the unknown email / attacker, PER-006 for the AC6 API-key
clause (in REQ-003, per F5).

| Parameter | Classes | Boundaries |
|---|---|---|
| count before attempt | 0 · 1–3 · 4 · locked | n = 4 → 5th failure (401, then locked) |
| time since t5 | < 900,000 ms · ≥ 900,000 ms | 899,999 / 900,000 ms (after F3) |
| account | exists · unknown | — |
| password | correct · wrong · empty/over-length (invalid, 400, AC7) | 128 / 129 chars (REQ-001) |
| email form | normalised · variant (case, surrounding spaces) | — |
| gap between failures | same moment · next day (AC1) | — |
| concurrency | sequential · N parallel (F1) | N = 5, 6, 50 |

States: `unlocked(0) →failure→ unlocked(1) … unlocked(4) →failure→ locked(t5+15:00) →time→ unlocked(0)`;
`unlocked(n) →success→ unlocked(0)`. In `locked`, every attempt (correct, wrong, unknown email) leaves the
state unchanged. Must-have transition cases:
- the first failure after a lock ends gives count 1, not a new lock (a likely defect when a stored
  count of 5 is incremented lazily);
- 4 failures, a success, then 4 failures leaves the email unlocked (AC2);
- the variant-email form counts toward the normalised email;
- an unknown email that is locked and then created as a user (REQ-007) is still locked
  (per-email rule, not per-account).

Pairwise (TP §4.2): the state rules are sequential, so they are tested with transition cases, not pairwise.
Pairwise applies to the response matrix for one attempt: account (exists · unknown) × password
(correct · wrong) × email form (normalised · variant) × lock state (unlocked(4) · locked at
899,999 ms · ended at 900,000 ms) (L3 API only). That makes 2×2×2×3 = 24
combinations; High tier → 3-way via `node scripts/pairwise.mjs`. Constraint: none (every combination is
valid). Expected results come from the business rule: locked → 429 with the AC4 body; unlocked(4) +
wrong or unknown → 401 and locked; unlocked(4) + correct and existing → 200, count 0; ended + correct →
200; ended + wrong → 401, count 1. Invalid values (empty or over-length password) are tested one at a
time outside the rows (AC7).

## Human questions
- **Q1 (F2) Where is the lock state kept?** A) In the database, so it survives a restart (recommended:
  otherwise a restart is a lockout bypass). B) In memory; a restart clears all locks (accepted v1 risk,
  to be recorded in Decisions).
- **Q2 (F5) Where is AC6's API-key clause proven?** A) In REQ-003's cases, refs REQ-004.AC6, following
  the REQ-005 precedent (recommended). B) REQ-004 depends on REQ-003 and REQ-012 and waits for them.
  C) Drop the API-key clause from AC6 and move it to REQ-003.
- **Q3 (F8)** Confirm ticket assumptions 1, 2, 3 and 5 as now written in the REQ text (recommended: confirm).

## Out-of-scope suggestions
- Counting every unknown email creates state that is never purged, so an attacker can grow the table
  with junk emails. Consider purging `unlocked(0)` rows, or a size cap, later.
- An audit or log line for lock events (with no credentials, NFR-5).

## What is solid
The state machine, the decision that counting does not depend on the account (no enumeration), the
validation-before-lock order (AC7) and the injectable clock make every rule here testable with an exact
oracle. Keep these through revision.
