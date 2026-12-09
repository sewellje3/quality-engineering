# Adversarial review — REQ-006 Sign out — round 3
Verdict: **NOT READY** — 0 Blocker · 1 Major · 1 Minor · risk 3×2 = 6 (High tier, bindings §4)

## Previous findings
- F10 resolved (AC5 follows REQ-009.AC1, Decision Q5 A)
- F11 resolved (AC7: single write, late response ignored)
- F12 resolved (Decision Q6 A, cited in AC6)
- F13 resolved in the text, but its proof clause does not fit how the app is served (F15)
- F14 rejected by the author as a REQ change; accepted (case-author work, still open in the ticket)

## Findings

### F15 [Major] [TP] AC5: "Every document the server returns ... proven by an L3 test that requests each such path"
**Problem:** In this system, Express serves no HTML documents. `apps/api` has no static or
`index.html` route. `apps/web` is served by the Vite dev server on :5173, which proxies `/api` to
:3000 (test-case-repo `CLAUDE.md`, `vite.config.ts`). REQ-101.AC2 sets the L4 `baseURL` to
`http://localhost:5173`. So "the server" in AC5 is the Vite server. An L3 test (Supertest against
the Express app, bindings §1) never sees a document, and "REQ-009's build serves the header" names
no place to put it. Vite's `server.headers` applies to every response, `/signin` included, so the
`/signin` exception needs a Vite middleware.
**Failure mode:** One developer adds a document route to Express that nothing uses, and the L3 test
passes while the browser gets no `no-store`. Another adds the header in Vite, and the test the
Decision promised cannot be written. Either way the AC5 bfcache case rests on a header that is
unproven or proven in the wrong place.
**Fix:** Name the server and the layer. For example: `Every document the web server returns (the
Vite server in dev and preview, apps/web), except /signin, is served with Cache-Control: no-store,
including / and a path that matches no page route; proven by an L2 test that starts the Vite server
in-process and checks the header on each such path and its absence on /signin (refs REQ-006.AC5),
written in REQ-009's build.`
**Human question:** Q7. This rewords Decision "no-store scope" (L3 → L2), so the owner must confirm it.

### F16 [Minor] [TP] AC5: which cases file holds the header test
The rule lives in REQ-006, but REQ-009's build writes the code. TP §2.10 says tests are written with
the code, so the header case has to exist when REQ-009 ships. State that the case belongs in
REQ-006's cases file, refs REQ-006.AC5, and is automated in REQ-009's build. The alternative is that
REQ-009's cases file holds it.

## Test-design notes (changes from round 2)
- The AC5 L4 case runs against :5173 (REQ-101.AC2), so it exercises the Vite header. Expected URL
  after Back: `/signin?returnTo=%2Fprojects`, with no `signin-expired` notice.
- AC7 timeout: L1 component test with fake timers. Boundary 14,999 / 15,000 ms; a 204 delivered
  after 15,000 ms causes no navigation and no notice to other tabs.
- The ticket's REQ-005 L3 rows (expired, the three "Not signed in" classes, `Content-Length:
  1048577`) and the TC-001 remap (AC1 → AC2) are still owed before sign-off.
- Pairwise: still no.

## What is solid
The REQ is now precise on every server and UI path: 204/401/other/timeout, carried session, the
cookie attributes, Back, and other tabs. Each of these traces to a dated decision. Only where the
no-store header is served, and how it is proven, is left.

## Human questions
- **Q7 (F15)** Where is `Cache-Control: no-store` served and proven?
  - A) Vite middleware in dev and preview; an L2 test against Vite's server in-process; the AC5 L4 case also observes it.
  - B) Express starts serving `apps/web/dist` with the header, proven at L3. This adds a production-serving feature no REQ asks for, and L4 would have to move off :5173.
  - C) Drop the header and rely on a client `pageshow` (`persisted`) re-check of `GET /api/auth/me`, proven at L1 plus the L4 case.
  - **Recommend A:** it matches how the app is actually served, keeps the proof below L4, and changes only the layer named in the decision.
