---
req: REQ-004
title: Sign-in lockout
status: draft
round: 1
issue:
---
## Source
split from REQ-001 (Decision Q1, 2026-12-07). Origin: review-1 F1 of artifacts/refinement/REQ-001/review-1.md; requirements/tcm-requirements.md (Epic A).

## Assumptions
- [ ] **Major** Assumption: The failure count is kept per normalised email (REQ-001) across all browsers, devices and IP addresses, and it has no time window: only a successful sign-in or the end of a lock resets it (4 failures yesterday + 1 today locks) (REQ-004 intro, AC1). (REQ-001 F1, Decision 4)
- [ ] **Major** Assumption: The 5th failure itself gets the normal failed sign-in response (401 "Invalid email or password"); the lock starts at the time of the 5th failure (t5) and ends at exactly t5 + 15:00 (14:59 still locked, 15:00 unlocked with count 0); the first locked response is the 6th attempt (REQ-004.AC3). (REQ-001 F1, Decision 1)
- [ ] **Major** Assumption: While locked, the UI shows "Too many failed attempts. Try again in 15 minutes." as an alert (`role="alert"`) above the form and the API returns 429 `{ "error": "Too many failed attempts. Try again in 15 minutes." }`; the text is fixed whatever time is left (REQ-004.AC4). (REQ-001 F1, F4)
- [x] **Minor** Assumption (seam from REQ-001 review-2 F12): field validation runs before the lock check (REQ-001 intro order of checks, REQ-001.AC10), so a locked email submitted with an empty or over-length field gets the REQ-001 **400**, not 429; "every sign-in attempt" in REQ-004.AC4 means every attempt that passes field validation. A mirror line to that effect is to be added to REQ-004 when this ticket is refined. — confirmed by Jeff Sewell 2026-12-07 (REQ-001 Decision Q4, option A): the mirror line is now REQ-004.AC7, moved from REQ-001.AC10's locked-email example.
- [ ] **Major** Assumption: "The lock applies to password sign-in only" (Decision 3) also means the locked user's existing sessions stay valid until they expire (REQ-005) or are signed out, not only their API keys (REQ-004.AC6).

## Open questions

## Decisions
- 2026-12-07 Jeff Sewell: Q "what does a locked account see" (review-1 F1) → a separate locked message ("try again in 15 minutes") for ANY email that reached 5 consecutive failures, whether or not the account exists, so the message never reveals which emails are registered. (copied from REQ-001)
- 2026-12-07 Jeff Sewell: Q "does a password lockout block API-key access (REQ-003)" (F1) → no; the lock applies to password sign-in only, API keys keep working. (copied from REQ-001)
- 2026-12-07 Jeff Sewell: Q "how are failures counted" (F1) → a successful sign-in resets the count; attempts during a lock are not counted and do not extend it; the count is 0 when the lock ends. (copied from REQ-001)
- 2026-12-07 Jeff Sewell: Q1 "how to split REQ-001" (round 2) → option A: four REQs plus NFR-5. REQ-001 Sign in, REQ-004 Sign-in lockout, REQ-005 Sessions and protected pages, REQ-006 Sign out, NFR-5 credential and token handling. References to the lockout move from REQ-001.AC4 to REQ-004. Each new REQ is refined in its own ticket. (copied from REQ-001)
- 2026-12-08 Jeff Sewell (REQ-005 ticket, build order): REQ-004 is built before REQ-005; REQ-004.AC6 runs on the session check shipped with REQ-002 until REQ-005 replaces it.

## Findings log
| Round | Finding | Author response |
|---|---|---|

## Sign-off
