# Browser run 2026-12-08-REQ-002-1 — REQ-002 roles

## Summary
| Status | Count |
|---|---|
| Passed | 2 |
| Failed | 0 |
| Blocked | 0 |
| Untested | 0 |

Pass rate: 100% (2/2).

| Case | Persona | Status |
|---|---|---|
| REQ-002-TC-008 | PER-004 Viewer | Passed |
| REQ-002-TC-011 | PER-001 Admin | Passed |

## Environment
- Base URL: http://localhost:5173 (Vite dev server). API: http://localhost:3000, reached through the Vite `/api` proxy.
- App: `test-case-repo` branch `dev/REQ-002-roles`, commit `3bd13c7`, no local changes.
- Browser: Chrome via Claude in Chrome, in a new tab of its own (closed after the run).
- Accounts: seeded test users from `apps/api/src/seed.ts`. Password from `test-case-repo/.env` (not recorded).
- Run window: 2026-12-08 12:50–12:52 (-05:00).

### Notes and deviations
- An API from test-case-repo was already running on port 3000 (`tsx watch src/server.ts`; this run did not start it). This run started only the web server (`npm run dev:web`) and stopped only that server at the end. The API process was left running.
- Before TC-011, `GET /api/users` returned exactly the 4 seeded users (ids 1–4), so the "fresh database" condition held.
- Preflight `GET /api/v2/get_statuses` returned 401, not 200, because it needs a login. The API was answering (the home page showed "API ok (v0.0.0)").
- `/` shows a "Welcome" page, not Sign in, so sign-in was done at `/signin`.
- The app has no sign-out (REQ-006). To switch from Viewer to Admin, the run signed in again at `/signin`, which always starts a new session (AC12).
- Screenshots are JPEG.

## REQ-002-TC-008 — Viewer who opens /admin/users gets the forbidden page — Passed
Sign-in: Vic Viewer, Projects dashboard shown. ![login viewer](evidence/_login-viewer.jpg)

| # | Action | Expected | Actual | Status |
|---|---|---|---|---|
| 1 | As the signed-in Viewer, open /admin/users by URL | The URL stays /admin/users and the page shows "You do not have permission to view this page." with the link "Go to Projects dashboard"; no Users table and no header link "Users" are shown | URL `/admin/users`; `forbidden` shows "You do not have permission to view this page."; link "Go to Projects dashboard" (href `/projects`); no `admin-users`, 0 `admin-users-row`, no `nav-admin-users`; header "Vic Viewer" | Passed |

![step 1](evidence/REQ-002-TC-008/step-01-passed.jpg)

Console errors: none.

## REQ-002-TC-011 — Admin opens Users from the header and sees 4 rows in id order — Passed
Sign-in: Ada Admin, Projects dashboard shown. ![login admin](evidence/_login-admin.jpg)

| # | Action | Expected | Actual | Status |
|---|---|---|---|---|
| 1 | As the signed-in Admin (fresh database, the 4 seeded users), open the Projects dashboard (/projects) | The header shows the link "Users" | `/projects`; `nav-admin-users` visible, text "Users", href `/admin/users` | Passed |
| 2 | Click "Users" in the header | The URL is /admin/users and the Users page lists 4 rows, in this order: Ada Admin (admin@example.com, Admin), Lee Lead (Lead), Tess Tester (Tester), Vic Viewer (Viewer) | URL `/admin/users`; `admin-users` visible; 4 `admin-users-row`: Ada Admin / admin@example.com / Admin; Lee Lead / lead@example.com / Lead; Tess Tester / tester@example.com / Tester; Vic Viewer / viewer@example.com / Viewer | Passed |

![step 1](evidence/REQ-002-TC-011/step-01-passed.jpg)
![step 2](evidence/REQ-002-TC-011/step-02-passed.jpg)

Console errors: none.
