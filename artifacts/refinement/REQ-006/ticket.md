---
req: REQ-006
title: Sign out
status: ready
round: 3
issue: 
signoff_by: Jeff Sewell
signoff_at: 2026-12-09T15:32:34.267Z
req_hash: e88cab621621d263
cases_hash: 6c97940350150d16
---

## Source
split from REQ-001 (Decision Q1, 2026-12-07). Origin: review-1 F6 of artifacts/refinement/REQ-001/review-1.md; requirements/tcm-requirements.md (Epic A).

## Assumptions
- [x] **Major** Assumption: After sign-out, pressing Back in Google Chrome or WebKit shows the Sign in page (with the page left as returnTo, Decision Q5 A) and renders no protected content, including from the back/forward cache. Confirmed by Decision Q4 A (2026-12-09) in the form: a brief paint is accepted, judged once the Sign in form is visible, protected documents get Cache-Control: no-store (REQ-006.AC5).
- [x] **Major** Assumption: `POST /api/auth/logout` with a valid session returns 204 with no body; with an expired session it gets the REQ-005.AC2 401 and stays expired; with no cookie, an unknown cookie or an ended session's cookie it gets the REQ-005.AC3 401; a request with the old cookie after sign-out gets 401 "Not signed in". Confirmed by Decision Q2 B for the cookie (every logout response clears it) and by the REQ-005 owner decision for the expired session (REQ-006.AC2, AC6).
- [x] **Minor** Assumption (accepted 2026-12-09): The sign-out control is a "Sign out" button in the header with `data-testid="sign-out"` (NFR-3). The Sign in page shows no message after sign-out is now stated in AC3 (the second half is decided by Q1 A); the button label stays an assumption.
- [x] **Major** Assumption (confirmed by Decision Q6 A, 2026-12-09): "every logout response clears the cookie" is applied to 204 and 401 only. A 5xx, other non-204/401 status or timeout sets no cookie, because Q1 A keeps the session unchanged and the user on the page; a cleared cookie there would sign the browser out while the server session stays live (REQ-006.AC6, AC7).
- [x] **Major** Assumption (confirmed by Decision "no-store scope", 2026-12-09, widened to every document except /signin): "protected pages" for `Cache-Control: no-store` means the HTML document of every page route except `/signin` (the SPA serves one document for all routes, so the header is set per page-route path by the server). Whether the header belongs in REQ-009 is noted in the REQ-009 ticket; REQ-006.AC5 states it so REQ-006 is self-consistent (REQ-006.AC5).
- [x] **Minor** Assumption (accepted 2026-12-09) (new, F3): the control is disabled while the request is in flight, so a double click sends one request; a replayed or second request still gets 401 "Not signed in" (REQ-006.AC1, AC2).
- [x] **Minor** Assumption (accepted 2026-12-09) (new, F8): no confirmation dialog; unsaved work is discarded without a prompt; keyboard operable (NFR-2) (REQ-006.AC1).
- [x] **Minor** Assumption (accepted 2026-12-09) (new, F1, Q1 A): "no response" means none within 15 seconds, matching REQ-001.AC17 and REQ-009.AC9; the alert text is "Sign out failed. Try again." (REQ-006.AC7).
- [x] **Minor** Assumption (accepted 2026-12-09) (new, Q3 A): the sign-out notice is sent when the request returned 204 or 401 (AC3), i.e. whenever the tab goes to /signin; the mechanism is left to the developer as in REQ-009.AC8 (REQ-006.AC8).
- [x] **Minor** Assumption (new): the ACs were renumbered (old AC1 to AC1 and AC2, old AC2 to AC3, old AC3 to AC4, old AC4 to AC5, old AC5 to AC6; AC7 and AC8 are new). Existing test cases and refs must be remapped by the case author.
- [x] **Minor** Assumption (new, round 3, F11): ending the session is the logout request's only write, so a 5xx means the session was not ended; after a 15 s timeout the session may or may not have ended, and a later 204 or 401 for that request is ignored by the UI (REQ-006.AC7). The server-side single write is a build constraint for the developer.
- [x] **Minor** Assumption (new, round 3, Q5 A): the L4 Back case lands on `/signin?returnTo=%2Fprojects` (or the page left); the Sign in form then shows no notice (no `reason=expired`, because the 401 is "Not signed in") (REQ-006.AC5).

## Open questions
- [x] **Major** Open item for REQ-006's case author (REQ-005 review-3 F21, 2026-12-08; follows REQ-002 owner decisions Q11 A, Q12 A: cases go in the REQ that ships the request): REQ-005's intro "Session-authenticated endpoints" says the logout clauses there and in REQ-005.AC8 are proven by REQ-006's cases, because REQ-006 ships `POST /api/auth/logout`. REQ-006's cases file must include these L3 rows: (1) `POST /api/auth/logout` with an expired, not ended session → REQ-005.AC2 **401** `{ "error": "Session expired" }`, and a later request with the same cookie still gets "Session expired" (refs REQ-005.AC2); (2) with no cookie, an unknown cookie or an ended session's cookie → REQ-005.AC3 **401** `{ "error": "Not signed in" }` (refs REQ-005.AC3); (3) refused logout with `Content-Length: 1048577`, headers only → 401 with `Connection: close`, then the connection is closed (raw socket; refs REQ-005.AC8, NFR-6 (b)). REQ-006's text is not changed by this item. — satisfied by REQ-006-TC-016, TC-017, TC-018 (confirmed by review-cases-1, 2026-12-09).

## Decisions
- 2026-12-07 Jeff Sewell: Q "what does sign-out end" (F6) → this session only; the user's other sessions stay signed in. (copied from REQ-001)
- 2026-12-07 Jeff Sewell: Q1 "how to split REQ-001" (round 2) → option A: four REQs plus NFR-5. REQ-001 Sign in, REQ-004 Sign-in lockout, REQ-005 Sessions and protected pages, REQ-006 Sign out, NFR-5 credential and token handling. References to the lockout move from REQ-001.AC4 to REQ-004. Each new REQ is refined in its own ticket. (copied from REQ-001)
- 2026-12-09 Jeff Sewell: Q "REQ-009 dependency" → refine and build REQ-009 first; REQ-006 is refined now and built after REQ-009 ships.
- 2026-12-09 Jeff Sewell: Q1 (review-1 F1) "sign-out request fails" → option A: a 401 of either kind goes to plain /signin with no notice; any other failure or a timeout keeps the user on the page with an error alert and the session unchanged.
- 2026-12-09 Jeff Sewell: Q2 (review-1 F2) "does a 401 logout response clear the cookie" → option B: every logout response clears the cookie; an expired session stays expired on the server.
- 2026-12-09 Jeff Sewell: Q3 (review-1 F4) "cross-tab sign-out notice" → option A: REQ-006 ships the REQ-009.AC8 notice on sign-out and holds its cases; REQ-009 provides the listener and must be built first.
- 2026-12-09 Jeff Sewell: Q4 (review-1 F5) "back/forward cache paint" → option A: a brief paint is acceptable; judge the page once the Sign in form is visible; protected pages are served with Cache-Control: no-store.
- 2026-12-09 Jeff Sewell: Q5 (review-2 F10) "Back after sign-out vs REQ-009.AC1" → option A: REQ-009.AC1 applies; Back lands on Sign in with that page as returnTo; AC5 drops "no return target".
- 2026-12-09 Jeff Sewell: Q6 (review-2 F12) "narrowing of Q2 B" → option A confirmed: only a 204 or 401 clears the cookie; a 5xx or a timeout sets no cookie.
- 2026-12-09 Jeff Sewell: "no-store scope" (review-2 F13, author assumption) → every page document except /signin, including / and paths matching no page route, proven by an L3 header test; the rule lives in REQ-006 only and the REQ-009 build serves it (REQ-009 ticket option A).
- 2026-12-09 Jeff Sewell: Minor assumptions accepted: "Sign out" label, button disabled while in flight, no confirmation dialog, 15 s timeout with alert "Sign out failed. Try again.", other-tab notice sent on 204 or 401.
- 2026-12-09 Jeff Sewell: Q7 (review-3 F15) "where no-store is served and proven" → option A: a Vite middleware (dev and preview) sets Cache-Control: no-store on every page document except /signin; proven by an L2 test that starts Vite in-process and checks each path and /signin without the header; the AC5 L4 case also sees it. Rewords the "no-store scope" decision (L3 → L2, Vite not Express).
- 2026-12-09 Jeff Sewell: review-3 F16 → the header case lives in the REQ-006 cases file (refs REQ-006.AC5) and is automated in the REQ-009 build.
- 2026-12-09 Jeff Sewell: Round 3 escalation → apply Q7 and F16, then go straight to test-case drafting without a round-4 review; the fresh coverage review of the cases re-checks AC5.
- 2026-12-09 Jeff Sewell: sign-off Q "sign off before REQ-009 is built" → sign off now; TC-009/TC-010 get REQ-009's channel name or storage key once REQ-009 is built, and REQ-006 is re-signed then.
- 2026-12-09 Jeff Sewell: new L4 cases (bindings §7) → TC-021 and TC-022 approved; TC-023 declined and retired (AC8 rests on L1 TC-010/TC-009 plus REQ-009's listener cases).
- 2026-12-09 Jeff Sewell: the three remaining Minor assumptions (AC renumbering, single-write logout, Back lands on /signin?returnTo=%2Fprojects with no notice) confirmed.
- 2026-12-09 Jeff Sewell (REQ-009 review-2 F11, option C): reference-only edit to REQ-006.AC8: page tabs follow REQ-009.AC8 (go to /signin with no return target); a tab on Sign in follows REQ-009.AC11 (keeps its URL). With the 'tcm-auth' channel filled into TC-009/TC-010, REQ-006 needs a re-sign-off.
- 2026-12-09 Jeff Sewell: re-sign-off approved in chat after the AC8 reference edit and TC-009/TC-010 finalised on BroadcastChannel 'tcm-auth'.
- 2026-12-09 Jeff Sewell (REQ-009 PR 1 build): the no-store middleware marks page-document requests whose Accept header includes text/html (browser navigations); a request with no such Accept header (e.g. curl) gets no no-store. Accepted as meeting REQ-006.AC5's "every document".

## Findings log
| Round | Finding | Author response |
|---|---|---|
| 1 | F1 [Blocker] UI behaviour when logout is not 204 | fixed (Decision Q1 A): AC3 "When POST /api/auth/logout returns 204, or 401 of either body ... the UI goes to /signin with no returnTo and no reason ... REQ-009.AC7 does not apply"; AC7 "any status other than 204 or 401, or no response within 15 seconds ... stays on the page ... 'Sign out failed. Try again.' (role=alert, data-testid=sign-out-error); the session is unchanged". The review's AC6 and AC7 became AC3 (merged with the 204 landing) and AC7 to keep the REQ at 8 ACs. |
| 1 | F2 [Major] "clears" has no exact attributes; 401 cookie unstated | fixed (Decision Q2 B): AC6 "exactly one Set-Cookie for tcm_session with an empty value, Path=/, HttpOnly, SameSite=Lax, Expires=Thu, 01 Jan 1970 00:00:00 GMT (Max-Age=0 allowed), and Secure exactly when the request reached the app over HTTPS", on every 204 and 401 response; expired session stays expired. 5xx sets no cookie: assumption added. |
| 1 | F3 [Major] "invalidates", carried session, second sign-out | fixed: AC2 "ends the carried session ... only the first is ended ... a second POST /api/auth/logout with that token returns the same 401"; AC1 disables the control in flight. |
| 1 | F4 [Major] other tabs; REQ-009 dependency | fixed (Decision Q3 A): AC8 "the tab notifies the user's other open tabs ... as REQ-009.AC8 defines, and each goes to /signin with no return target"; Depends on lists REQ-009 "built first". Note added to the REQ-009 ticket Open questions (listener, no-store); REQ-009 text not edited. |
| 1 | F5 [Major] bfcache oracle | fixed (Decision Q4 A): AC5 "A brief paint ... is accepted: once the Sign in form (signin-form) is visible, the page contains no project names and no user name, and no request carrying the old cookie has returned data. The document of every page route except /signin is served with Cache-Control: no-store". WebKit-is-not-Safari: assumption not added; remains a test-design note for the case author (Minor, no REQ change). |
| 1 | F6 [Minor] actor and REQ-002 | fixed: intro names PER-001 to PER-004, header only for signed-in users, not on Sign in, no action ID (REQ-002 registry); Depends on lists REQ-002. |
| 1 | F7 [Minor] "lands on the Sign in page" | fixed: AC3 "/signin with no returnTo and no reason: the Sign in form is empty and no notice is shown". |
| 1 | F8 [Minor] "Selecting" | fixed: AC1 no confirmation dialog, keyboard operable (NFR-2), unsaved work discarded without a prompt. |
| 1 | F9 [Minor] TC-001 Given states a requirement change; three more L3 rows needed | not a REQ change: REQ-002 is now in Depends on, so the Given can drop it; the case file is the case author's. The three L3 rows (expired logout, 401 classes, Content-Length 1048577) stay in the open item. Case refs need remapping (see renumbering assumption). |
| 1 | Missing ACs (AC6, AC7, AC8) | applied as AC3, AC7, AC8. |
| 1 | Out-of-scope suggestion (sign out of all devices) | applied: Out of scope in the REQ. |
| 2 | F10 [Blocker] AC5 vs REQ-009.AC1 (no return target) | fixed (Decision Q5 A): AC5 "leads to Sign in as REQ-009.AC1 defines: /signin?returnTo=<the page left>, with no reason=expired"; "no return target" dropped. AC3 and AC8 (deliberate sign-out, plain /signin) are unchanged. |
| 2 | F11 [Major] AC7 oracle: 5xx, timeout, late response | fixed: AC7 "the session is not ended (ending it is the request's only write; if it fails nothing changes)"; on timeout "ignores any later response to that request, including a 204 or 401 ... the session may have ended, and the next Sign out gets 204 or 401 and follows AC3". "Session unchanged" claim removed for the timeout. |
| 2 | F12 [Major] Q2 B narrowed to 204 and 401 | fixed (Decision Q6 A): AC6 cites "Q2 B, narrowed to 204 and 401 by Q6 A"; assumption ticked. |
| 2 | F13 [Minor] no-store scope and who proves it | fixed (Decision "no-store scope"): AC5 "Every document the server returns, except /signin, ... including / and a path that matches no page route ... proven by an L3 test"; REQ-009 ticket question marked answered A. |
| 2 | F14 [Minor] cases file behind the renumbered REQ | rejected as a REQ change (case-author work, accepted by the reviewer): remap TC-001 refs to AC2, drop the REQ-002 Given, add the three REQ-005 L3 rows and the F10-F13 rows. |
| 2 | Previous findings F1–F9 | no author action; F9 remains case-author work (see F14). |
| 3 | F15 [Major] no-store served and proven where (Express serves no documents) | fixed (Q7 A as relayed by the coordinator): AC5 now names the Vite server (apps/web, dev and preview), a Vite middleware that skips /signin, and an L2 in-process test; L3 dropped. Note: the Decisions list in this ticket did not yet hold the Q7 A and F16 entries when I edited; the owner or coordinator should record them (I do not edit Decisions). |
| 3 | F16 [Minor] which cases file holds the header test | fixed: AC5 states the case is in REQ-006's cases file (refs REQ-006.AC5) and is automated in REQ-009's build. |
| 3 | F14 (carried) | still case-author work; review-3 accepted it. |


## Sign-off
