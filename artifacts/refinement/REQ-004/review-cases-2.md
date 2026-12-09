# Adversarial review: REQ-004 Sign-in lockout, test cases (coverage review)
Verdict: **NOT READY**: 0 Blocker · 1 Major · 5 Minor · risk 3×2 = 6 (High: security, lockout, bindings §4)

Reviewed: `artifacts/cases/REQ-004.cases.json` (23 cases), `artifacts/cases/REQ-004.coverage.md`,
`artifacts/pairwise/REQ-004-TC-009.model.json` / `.pairs.json`, against REQ-004 as now written (AC1–AC9,
including the F9 reset-write clause in AC9) and the seams in REQ-001 and REQ-005.

Pairwise check: `node scripts/pairwise.mjs artifacts/pairwise/REQ-004-TC-009.model.json --check`
prints "up to date" and exits 0. The rows are tool-generated: strength 3, 44 of 44 triples, 14 rows out of 24
combinations, no exclusions, one seed, one expected outcome per row. Negatives (empty or 129-char password) sit
outside the model in TC-016 (TP §4.4).

## AC9 reset clause vs TC-022
AC9: "If the reset of a successful sign-in cannot be stored, the response is **500**, no session is created,
and the state is unchanged (the reset runs in the same transaction as the session creation…)".
TC-022 asserts all three outcomes: 500; no Set-Cookie and no new `sessions` row; count still 4 (one wrong
attempt gives 401, then the correct password gives 429). The Given `unlocked(4)` is well chosen, because at
`unlocked(0)` "unchanged" could not be observed. The expected results match the AC text. The gap is the
parenthetical clause (F1).

## Findings
### F1 [Major] [Coverage] AC9: "the reset runs in the same transaction as the session creation"
**Problem:** TC-022 blocks only the lockout write. An implementation that does the reset in its own transaction
and then creates the session in a second transaction passes TC-022: the reset aborts, the code stops, and no
session is created. The same-transaction rule is only shown by the opposite fault, where the session insert
fails after the reset has run. No case covers that. REQ-005's `fault_5xx` row (trigger on INSERT INTO sessions)
signs in with a count of 0, so it cannot show the reset being rolled back.
**Failure mode:** the reset commits, the session insert fails, and the response is 500. The count is now 0
with no sign-in, which breaks "the state is unchanged" in AC9.
**Fix:** add an L3 case (agents may add it, bindings §7):
`REQ-004-TC-024 "If the session cannot be created, a success's count reset is rolled back"`. PER-003, L3,
refs REQ-004.AC9 and AC2.
- Given: a fresh seededApp({ now }), clock at t0; the Tester's email in unlocked(4); a trigger BEFORE INSERT
  ON sessions that raises ABORT.
- When: POST /api/auth/login with the Tester's correct password.
- Then: status 500 with no Set-Cookie. After the trigger is dropped, one wrong-password attempt gets 401 and a
  correct-password attempt after it gets 429 (the count was still 4).

Add the case to the AC9 row of coverage.md.

### F2 [Minor] [Boundary] TC-016: AC7 tests only the invalid side of the password length
**Problem:** TC-016 lists "Boundary" as a technique but sends only `''` and 129 chars. With only invalid
values, the case cannot show that validation hands over to the lock check at the right point.
**Failure mode:** an off-by-one validator (`>= 128`) answers a valid 128-char password on a locked email with
400 instead of 429, and no REQ-004 case catches it.
**Fix:** add a row: `max_length = 128 chars → status 429, body exactly { "error": "Too many failed attempts. Try again in 15 minutes." }`.

### F3 [Minor] [Persistence] TC-020: a "new store instance on the same handle" does not prove a restart
**Problem:** coverage.md says "an in-memory Map would fail it". That holds for a Map created per instance, but
not for a module-level Map or cache. A module-level cache survives a second `createApp` in the same process,
so it passes the case even if the database row is never written.
**Failure mode:** state lives in a process-wide cache, a real restart forgets every lock, and AC9 is broken
while TC-020 stays green.
**Fix:** use a file-backed SQLite database in a temp directory. Close handle 1, open handle 2 on the same file,
and read through a new store. Alternatively, also assert the stored row with a direct `SELECT` on the lockout
table (count 4, lock end `2026-12-08T09:15:00.000Z` to the millisecond). The first option also closes the
"real process restart" gap that coverage.md lists as weakly covered.

### F4 [Minor] [Execution] TC-021 / TC-022: the scope of the fault trigger is inconsistent, and the coverage note is stale
**Problem:** both Givens say "any write to the lockout table". TC-021's `why_layer` says "BEFORE UPDATE/INSERT
RAISE(ABORT)". A reset done as `DELETE FROM lockout WHERE email = ?` would not fire an INSERT/UPDATE trigger, so
TC-022 would return 200 and fail with a correct implementation (TP §7.1: a test fails for the right reason).
coverage.md still says "The author is applying F9 now… Check it against the AC9 wording once it lands". The
wording has landed and TC-022 matches it.
**Fix:** in both Givens, write "triggers BEFORE INSERT, BEFORE UPDATE and BEFORE DELETE ON <lockout table>
that RAISE(ABORT)". Change TC-021's `why_layer` to match. Replace the coverage note with "TC-022 matches AC9
as revised (F9); TC-024 proves the shared transaction."

### F5 [Minor] [Duplication] TC-008 repeats TC-009 and TC-010 (TP §2.6)
**Problem:** TC-008 has two conditions in one case: the 5th failure gets 401, and the next attempt, with the
correct password, gets 429. Both are already TC-009 outcomes:
- the 5th failure: row 10 (`expect_401_then_locked`);
- the correct password while locked, with no Set-Cookie: row 1 (`expect_429_locked`).

TC-010 already checks that there is no Retry-After header. TC-008 adds only "no Retry-After header on the
correct-password 429".
**Fix:** add "and no Retry-After header" to TC-009's `expect_429_locked`, then remove TC-008 (it is a draft,
so removing it needs no retirement). Update the AC3 and AC4 rows of coverage.md.

### F6 [Minor] [One condition] TC-012: email form and client vary together, and the IP is never varied
**Problem:** "5 separate clients" each send a different email form, so a failure cannot say whether the count
was keyed on the raw text or on the client. TC-009 rows 2, 4, 8, 11 and 12 already cover the email form.
AC1 says "any … IP address", but every Supertest request comes from 127.0.0.1, so a counter keyed on
(email, IP) passes.
**Fix:** in TC-012, send the stored email unchanged from all 5 clients (separate cookie jars, User-Agents and,
if the app reads `req.ip` with `trust proxy` on, separate `X-Forwarded-For` values). If the app never reads the
client IP, note that in `why_layer`, because then an IP key cannot exist.

## Checked and sound
- **AC coverage:**
  - every AC1–AC9 clause has a case except F1;
  - AC6's API-key clause is out of this file by Decision Q2 A (REQ-003 cases);
  - the ms boundary is checked at L1 (TC-003: t5, +1, +899,999, +900,000, +900,001) and at L3
    (TC-009, TC-015);
  - "the count is 0 before that attempt is counted" is covered by TC-006 and TC-009 `expect_401_count_1`.
    That probe is exact: each of the 4 follow-ups gets 401, which shows the count was at most 1, and the next
    attempt gets 429, which shows it was at least 1.
- **Expected results:** the bodies match the AC text exactly: 401 `Invalid email or password`, 429
  `Too many failed attempts. Try again in 15 minutes.`, and the REQ-001 400 messages. The two outcomes TC-019
  allows are exactly the ones a serial order can produce.
- **Layers:**
  - 7 L1, 1 L2, 15 L3, 0 L4;
  - bindings §1 names lockout as an L3 concern, and no journey covers lockout, so there is no L4;
  - not inverted;
  - each L3 `why_layer` names wiring that the pure function cannot show.
- **Personas:** PER-001, PER-002, PER-003 and PER-005 are all valid IDs. PER-005 (Signed-out visitor) fits the
  unknown-email and attacker roles. No new persona is needed.

## Human questions
- None blocking. F1 is a missing case, not a decision: the author can add TC-024 within the signed-off REQ.
  Only if the author declines does a human need to accept the risk in Decisions.
