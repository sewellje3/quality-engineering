---
req: REQ-007
title: User management
status: draft
round: 1
issue:
---

## Source
Split from REQ-002 (Decisions Q1 and Q2 of artifacts/refinement/REQ-002/ticket.md, Jeff Sewell, 2026-12-08). Origin: review-1 F2 and F8 of artifacts/refinement/REQ-002/review-1.md; requirements/tcm-requirements.md (Epic A). Drafted 2026-12-08 in REQ-002 round 2. No GitHub issue yet.

Carried in from the REQ-001 ticket via REQ-002 (moved here by REQ-002 Decision Q2): the stored-email rule. Every place that creates users (the seed and this REQ) stores the normalised email; a unique index on the stored email rejects duplicates (REQ-001 intro "Stored email"); a duplicate normalised email → 400. Now in the REQ-007 intro "Stored email" and AC3, AC4.

Builds on REQ-002 Q10 option A: the Users page `/admin/users` and `GET /api/users` come from REQ-002 (AC8, AC9 after the REQ-002 round-3 renumbering); REQ-007 adds Add user and role change to them.

Moved in from REQ-002 by Decision Q11 A (Jeff Sewell, 2026-12-08; REQ-002 review-2 F14), applied in REQ-002 round 3: AC10 (a Lead, Tester or Viewer gets 403 from `POST /api/users` and `PATCH /api/users/{id}` before any body or id check; was REQ-002.AC8) and AC11 (the UI's 403 alert on Add user and Save role; was REQ-002.AC5). The AC9 reference to REQ-002.AC8 became REQ-002 intro "Order of checks". The intro now says the endpoints are session-only (REQ-002 "API keys scope" decision) and lists the 413 body-size check first; the out-of-scope line "access to these endpoints by API key" is removed because it is now a rule (proven in REQ-003.AC5). REQ-007 now has 11 ACs, above the ~8 guideline, by Decision Q11 A. The REQ-002 "API keys scope" decision (Jeff Sewell, 2026-12-08: keys only on /api/v2; /api/users answers 401 to a key) settles the API-key part of the second assumption below; both decisions are recorded in the REQ-002 ticket's Decisions (the author does not edit Decisions).

## Assumptions
- [ ] **Major** Assumption: New-user fields: Name required, trimmed, 1–80 chars after trimming, not unique (same bounds as a project name, REQ-010.AC1); Email by the REQ-001 rules (required, trimmed, 1–254 chars, no format check); Role required, one of the four, no default in the form; initial password required, not trimmed, 12–128 chars (minimum length is Q1), stored per NFR-5. (REQ-007 intro)
- [ ] **Major** Assumption: API contract: session-authenticated endpoints outside `/api/v2` (like `/api/auth`): `POST /api/users` `{ name, email, role, password }` → **201** `{ "user": { "id", "name", "email", "role" } }`; `PATCH /api/users/{id}` `{ role }` → **200** with the same shape; no API-key access to them (REQ-003 keys are for `/api/v2`). (AC1, AC6)
- [ ] **Major** Assumption: Order of checks and messages: after REQ-002's 401 and 403, body is a JSON object → name → email → role → password (required, too short, too long) → duplicate email for POST, and id → role → last Admin for PATCH; API bodies "Field :name is required.", "Field :name is too long.", "Field :role must be one of Admin, Lead, Tester, Viewer.", "Field :password is too short.", "Field :id is not a valid ID." and the others listed in the intro, in the REQ-001 / REQ-030.AC1 style; a missing, `null` or non-string field counts as empty (as REQ-001.AC13). UI field messages as listed in the intro. (AC5, AC8)
- [ ] **Major** Assumption: The last-Admin rule (Decision Q2) answers with **400** `{ "error": "The last Admin can not be demoted." }` (not 409), shown in the UI as an alert on the Users page; it also stops the only Admin demoting themselves; the check and the change run in one transaction so two concurrent demotions leave at least one Admin. (AC7)
- [ ] **Minor** Assumption: A duplicate email (Decision Q2: 400) uses the review-1 message "Email is already in use.", shown as the form alert `user-form-alert`, with every field (password included) keeping its value. (AC4)
- [ ] **Minor** Assumption: An Admin may change their own role while another Admin exists; their next request is decided by the new role (REQ-002.AC4). Saving a user's current role is a 200 no-op. (intro, AC6)
- [ ] **Minor** Assumption: Form and row `data-testid`s: `users-add`, `user-form-name`, `user-form-email`, `user-form-role`, `user-form-password`, `user-form-submit`, `user-form-<field>-error`, `user-form-alert`, `user-role-select`, `user-role-save`. (intro Form)
- [ ] **Major** Assumption (moved from REQ-002, review-1 F6 text): the UI's response to a 403 on Add user or Save role is the alert "You do not have permission to do this." (`role="alert"`, `forbidden-alert`) on the Users page, keeping the Add user form's values and the row's selected role, with no navigation. (AC11)
- [ ] **Minor** Assumption (from REQ-002 intro "Order of checks"): the body-size limit for these endpoints is 1 MB (1,048,576 bytes, the app's current JSON parser limit) → 413 `{ "error": "Request body is too large." }` (the REQ-001.AC15 message); for a Lead, Tester or Viewer the 403 comes first. (intro, AC10)
- [ ] **Minor** Assumption: No history or audit of user creation and role changes in v1 (review-1 F2 suggested a history; Decision Q2 does not include it), so it is listed as out of scope.

## Open questions
- [x] **Major** Q1: What is the minimum length of the initial password an Admin sets? (options: A — 12 chars (OWASP ASVS v4.0 2.1.1) / B — 1 char, the same as the Sign in field validation (REQ-001: 1–128) / C — 8 chars; recommended: A, because v1 has no password change, so the initial password is the user's password for good, and REQ-001's 1–128 is input validation for sign-in, not a password policy.) Applied as option A in the draft.
- [x] **Minor** Q2: Must a new user change the initial password at first sign-in? (options: A — no, password change is out of scope in v1 / B — yes, add a "change password" REQ before REQ-007 ships; recommended: A, to keep v1 small, with a follow-up REQ for password change.)

## Decisions
- 2026-12-08 Jeff Sewell (REQ-002 ticket): Q1 "split" → new REQ-007 User management; a permission AC in each feature REQ.
- 2026-12-08 Jeff Sewell (REQ-002 ticket): Q2 "user management v1" → an Admin creates users and changes roles; the last Admin can not be demoted; no delete or deactivate. The REQ-001 stored-email carry-in moves to REQ-007 (duplicate normalised email → 400).
- 2026-12-08 Jeff Sewell: Q1 "initial password minimum" → A: 12 characters (OWASP ASVS 2.1.1).
- 2026-12-08 Jeff Sewell: Q2 "forced change at first sign-in" → no, out of scope for v1.

## Findings log
| Round | Finding | Author response |
|---|---|---|

## Sign-off

## Carried in from REQ-002 dev (2026-12-08)
- [ ] **Minor** Q: An Admin sending a body to `GET /api/users` is undefined (excluded from REQ-002-TC-013); today invalid JSON → 400 "Bad request", over 1 MB → 413 "Request body is too large.". Settle with REQ-007's order of checks.
