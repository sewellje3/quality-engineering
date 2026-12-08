# Browser run 2026-12-08-REQ-001-1

**1 case: 1 Passed, 0 Failed, 0 Blocked, 0 Untested. Pass rate 100%.**

| Case | Title | Persona | Status |
|---|---|---|---|
| REQ-001-TC-058 | Tester signs in and sees the Projects dashboard with their name in the header (journey J1, sign-in part) | PER-003 Tester | Passed |

## Environment
- Web `http://localhost:5173` (Vite dev server, proxies `/api`), API `http://localhost:3000`.
- App: test-case-repo `feat/REQ-001-sign-in` at `86ad3b3` (PR sewellje3/test-case-repo#83).
- Database: fresh SQLite file, seeded with the four test accounts from `TCM_SEED_PASSWORD` in
  `test-case-repo/.env` (git-ignored; the password is not in this report).
- Browser: Google Chrome via Claude in Chrome, in its own tab.
- Executor: claude-in-chrome. Run 2026-12-08 14:59:55Z to 15:00:30Z.

## Deviations from the skill
- Preflight liveness used `GET /api/health` (200). `/api/v2/get_statuses` answers 404 because
  REQ-030 is not built yet.
- Only Chrome. The case runs in Chrome and WebKit (NFR-4); WebKit needs the Playwright spec (REQ-1xx).

## REQ-001-TC-058

Given PER-003 Tester, signed out, seeded account; the app running on a fresh database.

| # | Action | Expected | Actual | Status |
|---|---|---|---|---|
| 1 | Open the Sign in page (/signin) | The form shows the inputs "Email" and "Password" and the button "Sign in" | Textbox "Email" (type=text), textbox "Password" (type=password), button "Sign in" (type=submit) | Passed |
| 2 | Enter the Tester's email in "Email" | "Email" shows the email | "Email" shows "tester@example.com" | Passed |
| 3 | Enter the Tester's password in "Password" | "Password" shows masked characters | The input is type="password", so it is masked. The extension blanks password fields in screenshots (grey box) | Passed |
| 4 | Click "Sign in" | The Projects dashboard (/projects) is shown, the Sign in form is gone, and the header shows the Tester's display name | Button disabled while in flight, then path "/projects", `projects-dashboard` visible (heading "Projects"), `current-user-name` = "Tess Tester", `signin-submit` and `signin-email` gone | Passed |

![step 1](evidence/REQ-001-TC-058/step-01-passed.jpg)
![step 2](evidence/REQ-001-TC-058/step-02-passed.jpg)
![step 3](evidence/REQ-001-TC-058/step-03-passed.png)
![step 4](evidence/REQ-001-TC-058/step-04-passed.jpg)

Console errors: 2 × "A listener indicated an asynchronous response by returning true, but the
message channel closed before a response was received". This comes from a browser extension's
messaging, not from the app.
