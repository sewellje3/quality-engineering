# Adversarial review — REQ-004 Sign-in lockout — round 2
Verdict: **READY** — 0 Blocker · 0 Major · 2 Minor · risk 3×2 = 6 (High tier: permissions and security, bindings §4 → 3-way)

## Previous findings
- **F1 resolved.** AC8 serialises attempts per email and gives the 5 / N − 5 oracle. The ticket assumption
  (a race with a correct password may go either way, provided the state rules hold) is acceptable. With
  "one at a time" the outcome is decided by the serial order, so a case can assert "one of two valid
  outcomes" without hand-picking an order.
- **F2 resolved.** AC9 applies Decision Q1 A (state in the database, survives a restart, a failed count
  write gives 500 with the state unchanged). One gap remains on the success path; see F9.
- **F3 resolved.** AC3 and the states line now use t5 + 900,000 ms, with t5 read at the lock check
  (REQ-001 check 6). The 899,999 / 900,000 ms boundary now catches truncation to whole seconds.
- **F4 resolved.** AC4 names `signin-alert`, the UI's own text, email kept and password cleared. This
  agrees with REQ-001.AC16, which excludes 429.
- **F5 resolved.** AC6 says API-key 401s neither count nor change the lock, and moves the API-key proof
  to REQ-003 (Decision Q2 A). The REQ-003.AC6 mirror matches. One formatting nit; see F10.
- **F6 resolved.** AC3 now defines what sets the count to 0, and says which responses neither add to it
  nor reset it.
- **F7 resolved.** AC5 now covers headers (apart from Date), and AC4 says the 429 has no Retry-After header.
  Express's default ETag is derived from the body, so it is equal whenever the bodies are equal, and the
  rule holds.
- **F8 resolved.** Decision Q3 confirmed assumptions 1, 2, 3 and 5, and they are ticked.

## Findings

### F9 [Minor] [Errors] AC9 — "If the count update for a failure cannot be stored"
AC9 covers only a failed write after a *failure*. A successful sign-in also writes, to reset the count
to 0 (AC2). The ticket assumption says "a correct-password attempt in that case is also not signed in",
but the REQ text does not say this. A build could sign the user in and leave the count at n, so that
email then locks after fewer than 5 new failures. REQ-005's intro already runs "end carried session +
create new one" in one transaction.
**Fix:** append to AC9: `If the reset of a successful sign-in cannot be stored, the response is 500,
no session is created, and the state is unchanged (the reset runs in the same transaction as the
session creation, REQ-005 intro "Session at sign-in").`

### F10 [Minor] [Consistency] REQ-003 Depends line — "… for AC4 and AC6) · REQ-004 (lockout, for AC6)"
Every other REQ uses "·" to separate *Depends on* from *Out of scope*, so this line reads as if REQ-004
were out of scope.
**Fix:** `Depends on: REQ-007 (role change, for AC4), REQ-012 (add_case, for AC4 and AC6), REQ-004
(lockout, for AC6).`

## Test-design notes (updated)
Layer plan (TP §3.1):
- **L1** (`packages/core`, injected clock):
  - a pure state machine `next(state, event ∈ {failure, success}, now)` with `isLocked(state, now)`;
  - covers AC1, AC2, the AC3 boundaries (899,999 / 900,000 ms) and AC3's "neither add nor reset" list;
  - covers AC4's "not counted, not extended";
  - the first failure after a lock ends gives count 1, not a new lock.
- **L1 component** (fetch stubbed to return 429 with an arbitrary body):
  - the AC4 alert text is the UI's own text, not the stubbed body;
  - `signin-alert` has `role="alert"`;
  - the email is kept and the password is cleared.
- **L3** (Supertest, in-memory SQLite, injected clock):
  - the 5th failure gets 401 and the 6th gets 429 with the exact body and no `Retry-After` header;
  - AC5 parity: status, body and header set compared between an unknown email and an existing one;
  - AC7: 400 for a locked email;
  - AC6 session clause: lock the email, then a request with the existing cookie to a REQ-002
    session-checked endpoint (for example `GET /api/users` as PER-001) still answers 200;
  - AC8: `Promise.all` with N = 5, 6 and 50 wrong-password requests gives exactly min(N, 5) 401s, and
    the rest are 429s;
  - AC9 restart: a new app instance on the same database handle keeps both `locked(until T)` and
    `unlocked(3)`;
  - AC9 failed write: the repository is replaced so its write throws. Expect 500, state unchanged,
    and (after F9) no `Set-Cookie` for a correct password.
- **REQ-003 (not here):** the API-key clause of AC6 and the "bad key does not count" clause, with PER-006,
  refs REQ-004.AC6.
- **No L4.** Lockout is not in J1.

Personas: PER-003 Tester as the representative account. One case uses PER-001 Admin to show Admin is not
exempt. PER-005 plays the unknown email / attacker.

| Parameter | Classes | Boundaries |
|---|---|---|
| count before attempt | 0 · 1–3 · 4 · locked | n = 4 → 5th failure (401, then locked) |
| clock at lock check | < t5 + 900,000 ms · ≥ t5 + 900,000 ms | 899,999 / 900,000 ms |
| account | exists · unknown | — |
| password | correct · wrong · empty/over-length (invalid, AC7, one at a time) | 128 / 129 chars |
| email form | normalised · variant (case, surrounding spaces) | — |
| intervening response | none · 400 · 413 · 429 (AC3: no effect) | — |
| concurrency | sequential · N parallel | N = 5, 6, 50 |
| store | writes · write fails (AC9) | — |

States: `unlocked(0) →failure→ … unlocked(4) →failure→ locked(t5 + 900,000 ms) →time→ unlocked(0)`;
`unlocked(n) →success→ unlocked(0)`. In `locked`, attempts leave the state unchanged. The state is
stored in the database and survives a restart.

Pairwise (TP §4.2, High → 3-way, `node scripts/pairwise.mjs`): one attempt's response over account
(exists · unknown) × password (correct · wrong) × email form (normalised · variant) × lock state
(unlocked(4) · locked at 899,999 ms · ended at 900,000 ms). That is 24 combinations with no constraints.
Expected results come from the rules:
- locked: 429 with the AC4 body;
- unlocked(4) with a wrong password or an unknown email: 401, and the email is now locked;
- unlocked(4) with the correct password of an existing account: 200, count 0;
- ended with the correct password: 200;
- ended with a wrong password: 401, count 1.

The sequential rules, the intervening-response rule and concurrency are tested as transition cases, not
pairwise.

## Human questions
None required. Optional: the owner may tick the round-2 Minor assumptions (UI clears the password after
a 429; t5 read at the lock check; bare 500 on a failed write; either outcome allowed for a race with the
correct password; one REQ kept). They agree with the REQ text and do not block.

## What is solid
Every round-1 fix landed with an exact oracle (ms boundary, 5 / N − 5 split, header parity, restart).
The REQ-003 mirror follows the REQ-005 precedent. Keep AC8 and AC9 as written.
