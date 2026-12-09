---
req: REQ-004
title: Sign-in lockout
status: ready
round: 2
issue: 
signoff_by: Jeff Sewell
signoff_at: 2026-12-09T13:25:59.893Z
req_hash: 944527c02140d4e5
cases_hash: 25ae90a78e1b3702
---

## Source
split from REQ-001 (Decision Q1, 2026-12-07). Origin: review-1 F1 of artifacts/refinement/REQ-001/review-1.md; requirements/tcm-requirements.md (Epic A).

## Assumptions
- [x] **Major** Assumption: The failure count is kept per normalised email (REQ-001) across all browsers, devices and IP addresses, and it has no time window: only a successful sign-in or the end of a lock resets it (4 failures yesterday + 1 today locks) (REQ-004 intro, AC1). (REQ-001 F1, Decision 4) — confirmed by Jeff Sewell 2026-12-08 (round 1 Q3).
- [x] **Major** Assumption: The 5th failure itself gets the normal failed sign-in response (401 "Invalid email or password"); the lock starts at the time of the 5th failure (t5) and ends at exactly t5 + 15:00 (14:59 still locked, 15:00 unlocked with count 0); the first locked response is the 6th attempt (REQ-004.AC3). (REQ-001 F1, Decision 1) — confirmed by Jeff Sewell 2026-12-08 (round 1 Q3).
- [x] **Major** Assumption: While locked, the UI shows "Too many failed attempts. Try again in 15 minutes." as an alert (`role="alert"`) above the form and the API returns 429 `{ "error": "Too many failed attempts. Try again in 15 minutes." }`; the text is fixed whatever time is left (REQ-004.AC4). (REQ-001 F1, F4) — confirmed by Jeff Sewell 2026-12-08 (round 1 Q3).
- [x] **Minor** Assumption (seam from REQ-001 review-2 F12): field validation runs before the lock check (REQ-001 intro order of checks, REQ-001.AC10), so a locked email submitted with an empty or over-length field gets the REQ-001 **400**, not 429; "every sign-in attempt" in REQ-004.AC4 means every attempt that passes field validation. A mirror line to that effect is to be added to REQ-004 when this ticket is refined. — confirmed by Jeff Sewell 2026-12-07 (REQ-001 Decision Q4, option A): the mirror line is now REQ-004.AC7, moved from REQ-001.AC10's locked-email example.
- [x] **Major** Assumption: "The lock applies to password sign-in only" (Decision 3) also means the locked user's existing sessions stay valid until they expire (REQ-005) or are signed out, not only their API keys (REQ-004.AC6). — confirmed by Jeff Sewell 2026-12-08 (round 1 Q3).
- [x] **Minor** Assumption (review-1 F4): after a 429 the UI keeps the email field and clears the password field, as for a 401 (REQ-001.AC4), and the alert is `signin-alert` with the UI's own fixed text (REQ-004.AC4). The reviewer said "keep both" is equally testable; the choice is a UX rule. — confirmed by Jeff Sewell 2026-12-09 (sign-off).
- [x] **Minor** Assumption (review-1 F3): t5 is the injected-clock time read at the attempt's lock check (before the password check), not after it, so the lock ends at exactly t5 + 900,000 ms in milliseconds (REQ-004.AC3). — confirmed by Jeff Sewell 2026-12-09 (sign-off).
- [x] **Minor** Assumption (review-1 F2): a count update that cannot be stored gives a bare **500** (no body shape fixed here; the UI shows the REQ-001.AC16 message), and a correct-password attempt in that case is also not signed in (REQ-004.AC9). — confirmed by Jeff Sewell 2026-12-09 (sign-off).
- [x] **Minor** Assumption (review-1 F1): the 5 / N − 5 split in REQ-004.AC8 applies to wrong-password attempts only; attempts that race a correct password are not given an order beyond "one at a time", so either outcome of that race is allowed provided the state rules hold. — confirmed by Jeff Sewell 2026-12-09 (sign-off).
- [x] **Minor** Assumption: REQ-004 now has 9 ACs, one user goal (a lockout), one delivery; kept as one REQ instead of splitting off storage and concurrency (AC8, AC9) as the review proposed them as ACs. — confirmed by Jeff Sewell 2026-12-09 (sign-off).

## Open questions

## Decisions
- 2026-12-07 Jeff Sewell: Q "what does a locked account see" (review-1 F1) → a separate locked message ("try again in 15 minutes") for ANY email that reached 5 consecutive failures, whether or not the account exists, so the message never reveals which emails are registered. (copied from REQ-001)
- 2026-12-07 Jeff Sewell: Q "does a password lockout block API-key access (REQ-003)" (F1) → no; the lock applies to password sign-in only, API keys keep working. (copied from REQ-001)
- 2026-12-07 Jeff Sewell: Q "how are failures counted" (F1) → a successful sign-in resets the count; attempts during a lock are not counted and do not extend it; the count is 0 when the lock ends. (copied from REQ-001)
- 2026-12-07 Jeff Sewell: Q1 "how to split REQ-001" (round 2) → option A: four REQs plus NFR-5. REQ-001 Sign in, REQ-004 Sign-in lockout, REQ-005 Sessions and protected pages, REQ-006 Sign out, NFR-5 credential and token handling. References to the lockout move from REQ-001.AC4 to REQ-004. Each new REQ is refined in its own ticket. (copied from REQ-001)
- 2026-12-08 Jeff Sewell (REQ-005 ticket, build order): REQ-004 is built before REQ-005; REQ-004.AC6 runs on the session check shipped with REQ-002 until REQ-005 replaces it.
- 2026-12-08 Jeff Sewell: round 1 Q1 (review-1 F2) "where is the lock state kept" → A: in the database; locks survive a restart; if storing the count fails the response is 500, not 401.
- 2026-12-08 Jeff Sewell: round 1 Q2 (review-1 F5) "where is AC6's API-key clause proven" → A: in REQ-003's cases (refs REQ-004.AC6), as REQ-005 did; REQ-004 states that API-key 401s neither count as failures nor change the lock.
- 2026-12-08 Jeff Sewell: round 1 Q3 (review-1 F8) → confirmed ticket assumptions 1, 2, 3 and 5 as written in REQ-004.
- 2026-12-09 Jeff Sewell: confirmed the five Minor round-2 assumptions (429 keeps email / clears password; t5 read at lock check; failed write → bare 500, no sign-in; AC8 split covers wrong passwords only; REQ-004 stays one REQ).
- 2026-12-09 Jeff Sewell (bindings §7): accepted deletion of draft case REQ-004-TC-008 (duplicated TC-009/TC-010; never signed off; key not reused).
- 2026-12-09 Jeff Sewell: approved REQ-004 Definition of Ready sign-off (9 ACs, 23 cases).

## Findings log
| Round | Finding | Author response |
|---|---|---|
| 2 | F1 [Major] concurrent attempts | fixed: new AC8 "Attempts for the same normalised email are decided one at a time ... exactly 5 get 401 and N − 5 get 429" (review wording). Implementation left open. Assumption added: the split is stated for wrong passwords only. |
| 2 | F2 [Major] where state is stored | fixed: new AC9 "The failure count and the lock end time are stored in the database ... still locked until T ... If the count update for a failure cannot be stored, the response is 500 (not 401) and the state is unchanged." Applies Decision Q1 A (2026-12-08). Assumption added for the 500 body. |
| 2 | F3 [Major] ms boundary, which clock read | fixed: AC3 and the states line now use t5 + 900,000 ms, t5 read at the lock check (REQ-001 check 6); 899,999 ms locked, 900,000 ms not locked with count 0 before counting. Assumption added (t5 read at lock check). |
| 2 | F4 [Major] fields and alert after 429 | fixed: AC4 now names `data-testid="signin-alert"`, the UI's own text, email kept and password cleared as REQ-001.AC4. I picked "clear password" (matches 401); logged as an unticked Minor assumption. |
| 2 | F5 [Major] API-key clause and failed key auth | fixed: AC6 now says a /api/v2 request rejected for bad API-key credentials (REQ-003.AC2) is not a failure and does not change the count or lock, and that the API-key clause is proven by REQ-003's cases (refs REQ-004.AC6). Applies Decision Q2 A. Mirror: REQ-003 text changed, new REQ-003.AC6 (locked email can still use its key; bad key does not count; refs REQ-004.AC6) and its Depends line now lists REQ-004 and REQ-012 for AC6. |
| 2 | F6 [Minor] "consecutive" | fixed: AC3 now reads "The 5th failure since the count was last 0 (only a successful sign-in or the end of a lock sets it to 0; 400, 413, 429 and 5xx responses neither add to it nor reset it)". |
| 2 | F7 [Minor] headers | fixed: AC5 now "same status, body and headers (apart from Date)"; AC4 adds "with no Retry-After header". |
| 2 | F9 [Minor] AC9 reset-write failure | fixed: AC9 now adds "If the reset of a successful sign-in cannot be stored, the response is 500, no session is created, and the state is unchanged (the reset runs in the same transaction as the session creation, REQ-005 intro "Session at sign-in")." This makes the existing 500 assumption explicit in the REQ text. |
| 2 | F10 [Minor] REQ-003 Depends separator | fixed: the "·" before REQ-004 is now a comma: "REQ-012 (...for AC4 and AC6), REQ-004 (lockout, for AC6)." |
| 2 | F8 [Minor] unchecked assumptions | question answered by owner (Decision Q3, 2026-12-08, assumptions 1, 2, 3, 5 confirmed; already ticked by the owner). No change by me. The new round 2 assumptions are unticked. |

## Sign-off
