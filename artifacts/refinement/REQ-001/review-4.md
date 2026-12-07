# Adversarial review — REQ-001 Sign in — round 4 (focused check)
Verdict: **READY** — 0 Blocker · 0 Major (REQ-001) · 1 Minor · risk 3×1 = 3 · TP tier **High → 3-way** (bindings §4)

Scope: this is not a full review. By owner decision (ticket Decisions, round 3, 2026-12-07) it checks only
the changes in `git diff d3856a8 fb6ab44` that answer review-3: REQ-001, REQ-005.AC11–AC14 (Decision Q3),
REQ-004.AC7 (Decision Q4), NFR-5 check (d), and the REQ-001/004/005 tickets. New findings are raised
only where the change itself introduced them.

Note for sign-off: `ready-check` counts open `- [ ] **Major**` items. Four open Major assumptions remain
in the ticket: NFR-5 (d), session at sign-in (REQ-005.AC11–AC13), malformed input (AC13–AC15), and
other outcomes/timeout (AC16, AC17). They need the owner's confirmation; that is a human step, not a
defect in the text.

## Previous findings (round 3)
- **F23** fixed. Decision Q3 (B) applied: REQ-001.AC12 keeps only the "token differs" clause, and the moved rules are REQ-005.AC11–AC14. Decision Q4 (A) applied: the locked-email example is now REQ-004.AC7, and REQ-001 says "Depends on: none". The remaining REQ-004/REQ-005 references in REQ-001 (AC1, AC3, AC8, AC9, check (6)) are cross-references whose tests belong to those REQs. A REQ-001 PR can test all 17 ACs without a lock or the session middleware.
- **F24** fixed. The AC14 bracket closes the Content-Type classes, including charset and a missing header. AC15 sets a 413 above 16,384 bytes, and the intro rejects it "before any other check". 413 is added to "No other response … is a failed sign-in".
- **F25** fixed. The intro defines *in flight*, and the button is enabled again when a request ends without a successful sign-in. AC17 aborts the request at 30 s and ignores a late 200.
- **F26** fixed. Intro, Form: "Each submit first removes the alert and the field messages from the previous submit."
- **F27** fixed. AC11 specifies `type="text"` with `inputmode="email"` and `type="password"`.
- **F28** fixed. AC3 pins the `id`, `role` and `email` values, and REQ-005 `GET /api/auth/me` uses the same values.
- **F29** fixed, in REQ-005.AC13 per Q3. The author widened it to every non-200 response, which is stricter than proposed and consistent with AC15/AC16.
- **F30** fixed in NFR-5 (d). The mechanism is now NFR-5's own obligation, and the cases are `planned` until REQ-113.AC6 exists. The orchestrator still has to raise REQ-113.AC6. That is an open action, not a text defect.

## Findings

### F31 [Minor] [Consistency] REQ-001 ticket tracks a REQ-005 assumption, so REQ-001 sign-off waits on it
**Problem:** The REQ-001 ticket still holds an open **Major** assumption whose subject is REQ-005.AC11–AC13 ("When a successful sign-in request carries the cookie of a live session … (now REQ-005.AC12) … (REQ-005.AC11) … (REQ-005.AC13)"). The REQ-005 ticket says "Their assumptions are still tracked in the REQ-001 ticket". Because `ready-check` counts every open Major item, REQ-001 cannot pass until someone confirms rules that are no longer in REQ-001. That brings back, at the process level, the REQ-001 → REQ-005 coupling that Decision Q3 removed.
**Failure mode:** The owner either confirms REQ-005 behaviour as part of REQ-001 (REQ-005's own round 1 could later change it), or REQ-001 stays blocked on REQ-005 refinement.
**Fix:** Split the assumption. Keep in the REQ-001 ticket: `- [ ] **Minor** Assumption: the new session token in Set-Cookie differs from any session token the request carried (REQ-001.AC12). (F15, F23)`. Move the REQ-005.AC11–AC13 part to the REQ-005 ticket as an open Major assumption there.

### F32 [Major, REQ-005/REQ-004 only; not counted against REQ-001] [Consistency] New REQ-004 ↔ REQ-005 cycle
**Problem:** The F29 fix adds "Depends on: REQ-001; REQ-004 for AC13's 429 case" to REQ-005. REQ-004.AC6 already needs REQ-005 ("the user's existing sessions (REQ-005) keep working"), but REQ-004 declares "Depends on: REQ-001" only. This creates the same kind of cycle that F23 removed from REQ-001.
**Failure mode:** Whichever of REQ-004 and REQ-005 is built first cannot test its seam AC: REQ-005.AC13's 429 row, or REQ-004.AC6's session row.
**Fix (for the REQ-005 refinement):** Choose one build order. Recommended: REQ-004 → REQ-005. Then REQ-004.AC6's session clause moves to REQ-005, or REQ-004 declares REQ-005 and AC13's 429 row is tested in the later PR. Record the order in both "Depends on" lines. Carry this to the REQ-005 ticket. It does not affect REQ-001.

## Stale references (old AC12–AC17, old REQ-001.AC13/AC14)
- **No stale references in live text.** I grepped `requirements/`, `docs/`, `.claude/`, `personas/` and `artifacts/refinement/`. The live references are REQ-001.AC1/AC2 (qa-browser-execution step 4), AC3 (REQ-005 intro), AC4, AC5, AC8, AC9 (REQ-004) and AC10 (REQ-004 ticket, REQ-005 ticket). All still point to the same rule.
- Historical records keep the old numbers on purpose and need no change: the REQ-001 ticket's Q3 text and Findings-log rows, and REQ-005 ticket line 10 ("was REQ-001.AC12/AC13/AC14").
- review-3's test-design table uses the old numbers. Test designers should use the table below instead.

## Test-design notes (new numbering; deltas only)
| AC | Persona | Layer | Notes |
|---|---|---|---|
| AC1, AC2 | PER-001–004 | L1 header from the login response; L3 login; **L4 J1** | Do not use `GET /api/auth/me` (REQ-005) as the oracle in REQ-001 cases |
| AC12 | PER-003 | L3 | Request with a planted cookie and with no cookie: `Set-Cookie` token ≠ planted value |
| AC13, AC14 | PER-005 | L1 validator; L3 | Content-Type: `application/json`, `application/json; charset=utf-8` (valid) · missing · `text/plain` · `application/merge-patch+json` (neg) |
| AC15 | PER-005 | L3 | Body of 16,384 bytes → normal checks; 16,385 bytes → 413, even with an invalid Content-Type |
| AC16, AC17 | PER-003 | L1 with fake timers (TP §6.3) | Response at 29,999 ms is handled; abort at 30,000 ms; late 200 does not navigate; button enabled; next submit clears the alert |
| NFR-5 (d) | — | E2E | `planned` until REQ-113.AC6 |

## What is solid
- Q3 and Q4 are applied exactly as decided, and REQ-001's dependency on other REQs is now one-way.
- The 413 rule is placed before check (1), so a huge body never reaches JSON parsing or argon2id.
- AC16 and AC17 are each one condition, and their oracles are testable with fake timers.

## Questions only a human can answer
1. F31: Should the REQ-005.AC11–AC13 assumption move to the REQ-005 ticket, so REQ-001 sign-off does not confirm REQ-005 behaviour? (recommended: yes)
2. Confirm or amend the four open Major assumptions in the REQ-001 ticket (NFR-5 (d); AC13–AC15 including the 16 KB/413 values; AC16/AC17 including the 30 s timeout; and the session-at-sign-in assumption, unless it moves per F31).
3. F32 (for REQ-005): Should the build order be REQ-004 → REQ-005 or REQ-005 → REQ-004? (recommended: REQ-004 → REQ-005)
