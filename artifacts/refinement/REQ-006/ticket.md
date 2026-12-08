---
req: REQ-006
title: Sign out
status: draft
round: 1
issue:
---
## Source
split from REQ-001 (Decision Q1, 2026-12-07). Origin: review-1 F6 of artifacts/refinement/REQ-001/review-1.md; requirements/tcm-requirements.md (Epic A).

## Assumptions
- [ ] **Major** Assumption: After sign-out, pressing Back in Google Chrome or WebKit shows the Sign in page and renders no protected content (no project names, no user name), including from the back/forward cache (REQ-006.AC4). (REQ-001 F6)
- [ ] **Major** Assumption: `POST /api/auth/logout` with a valid session returns 204 with no body and a `Set-Cookie` that clears the session cookie; with an expired session it gets the REQ-005.AC2 401 `{ "error": "Session expired" }` and the session stays expired, not ended (owner decision 2026-12-08 in the REQ-005 ticket, "logout with an expired session", review-2 F18; REQ-005 intro "Session-authenticated endpoints"); with no cookie, an unknown cookie or an ended session's cookie it follows REQ-005.AC3 (401 `{ "error": "Not signed in" }`). A request with the old cookie after sign-out gets 401 `{ "error": "Not signed in" }`, not "Session expired" (REQ-006.AC1, AC5). (REQ-001 F4, F6)
- [ ] **Minor** Assumption: The sign-out control is a "Sign out" button in the header with `data-testid="sign-out"` (NFR-3), and the Sign in page shows no message after sign-out (REQ-006.AC1, AC2).

## Open questions
- [ ] **Major** Open item for REQ-006's case author (REQ-005 review-3 F21, 2026-12-08; follows REQ-002 owner decisions Q11 A, Q12 A: cases go in the REQ that ships the request): REQ-005's intro "Session-authenticated endpoints" says the logout clauses there and in REQ-005.AC8 are proven by REQ-006's cases, because REQ-006 ships `POST /api/auth/logout`. REQ-006's cases file must include these L3 rows: (1) `POST /api/auth/logout` with an expired, not ended session → REQ-005.AC2 **401** `{ "error": "Session expired" }`, and a later request with the same cookie still gets "Session expired" (refs REQ-005.AC2); (2) with no cookie, an unknown cookie or an ended session's cookie → REQ-005.AC3 **401** `{ "error": "Not signed in" }` (refs REQ-005.AC3); (3) refused logout with `Content-Length: 1048577`, headers only → 401 with `Connection: close`, then the connection is closed (raw socket; refs REQ-005.AC8, NFR-6 (b)). REQ-006's text is not changed by this item.

## Decisions
- 2026-12-07 Jeff Sewell: Q "what does sign-out end" (F6) → this session only; the user's other sessions stay signed in. (copied from REQ-001)
- 2026-12-07 Jeff Sewell: Q1 "how to split REQ-001" (round 2) → option A: four REQs plus NFR-5. REQ-001 Sign in, REQ-004 Sign-in lockout, REQ-005 Sessions and protected pages, REQ-006 Sign out, NFR-5 credential and token handling. References to the lockout move from REQ-001.AC4 to REQ-004. Each new REQ is refined in its own ticket. (copied from REQ-001)

## Findings log
| Round | Finding | Author response |
|---|---|---|

## Sign-off
