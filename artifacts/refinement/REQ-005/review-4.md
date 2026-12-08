# Adversarial review — REQ-005 Sessions (and NFR-6) — round 4 (verification)
Verdict: **READY** — 0 Blocker · 0 Major · 0 Minor · risk 3×2 = 6 (High tier: permissions and security, bindings §4 → 3-way)

Scope: a short check that review-3 F21–F24 are resolved and that the round-3 author pass (ticket
"Round 3, author pass on review-3") introduced no new Blocker or Major. Not a full re-review.

## Previous findings
- **F21 resolved.** The REQ-005 intro "Session-authenticated endpoints" now ends with "Proof: the logout
  clauses here and in AC8 are proven by REQ-006's cases (refs REQ-005.AC2, AC3, AC8), because REQ-006
  ships the route …" and lists the three rows. The REQ-006 ticket has an open Major item with the same three
  L3 rows: expired → AC2 401, still expired; none/unknown/ended → AC3 401; `Content-Length: 1048577`
  → `Connection: close`. The item is in REQ-006's ticket, so it gates REQ-006 and not REQ-005. That
  is correct, because REQ-006 ships the route.
- **F22 resolved.** The NFR-6 lead now says "stops reading the request body once more than 1 MB (1,048,576
  bytes) of it has arrived, and answers". Body size for a chunked body, NFR-6 (c) and AC8 (c) all say
  "decoded body (chunk data only…)". The lead and (c) no longer contradict each other, and the case
  author can now tell wire bytes from decoded bytes.
- **F23 resolved.** The intro "Carried session" states the accepted v1 risk (lock-out, or acting as the
  planted live session until AC6 ends it), and it matches the Decision "two tcm_session cookies" (option
  A). Out of scope names the `__Host-` hardening step and says it reopens AC4's cookie name.
- **F24 resolved.** The NFR-6 scope assumption is ticked, under Decision "Confirmed assumptions
  (review-3)". `ready-check --report` lists no open Blocker or Major assumption.

## New findings
None. Checked in the round-3 edits:
- The logout Proof sentence agrees with AC8 (b) and with the REQ-006 ticket's first assumption (expired →
  "Session expired", stays expired).
- The NFR-6 "Proof" bullet still assigns the 403 case to REQ-005's cases file.
- The F23 consequence holds under first-wins and AC6: the next sign-in ends the planted session, and
  the planted cookie, still sent first, then gets "Not signed in".
- No AC was renumbered, and the AC1–AC9 text is otherwise unchanged.

## Test-design notes
Unchanged from review-3 "Test-design notes for the case author". Logout rows are REQ-006's (F21).

## What is solid
- Every rule now has one proof owner: REQ-005 for the 401s on its own routes and the NFR-6 403, REQ-006
  for logout, and REQ-003 for the API-key 401.
- NFR-6 (a)–(c) give a deterministic raw-socket oracle with a 1-byte boundary, and the chunked count
  is now unambiguous.
