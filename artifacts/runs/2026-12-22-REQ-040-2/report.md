# Run 2026-12-22-REQ-040-2

- Rerun of TC-020, 021 and 023 with the amended, re-signed expected results. Passed 3, Failed 0, Blocked 0. Pass rate 100%.
- devicePixelRatio 1.75.
- Environment: http://localhost:5173 (API :3000, database tcm-e2e.db), Google Chrome 158 on Windows 10.
- App: branch dev/REQ-040-theme-tokens, HEAD 827c337 plus uncommitted working-tree changes.
- Chrome password autofill filled the Sign in fields (test tester account) in TC-021 and TC-023.
- Earlier run: ../2026-12-22-REQ-040-1/report.md (TC-015 and TC-022 passed there and were not rerun).

## REQ-040-TC-020: Passed
A link focused by Tab shows the accent focus ring (browser-run)

| # | Action | Expected | Actual | Status |
|---|---|---|---|---|
| 1 | Open the Sign in page (/signin) | The Sign in form is shown | Sign in form shown | Passed |
| 2 | Enter the Tester's email in "Email" | "Email" shows the email | Email shows tester@example.com | Passed |
| 3 | Enter the Tester's password in "Password" | "Password" shows masked characters | Password filled (masked) | Passed |
| 4 | Click "Sign in" | The Projects dashboard (/projects) is shown | /projects shown; projects-dashboard present; Demo project and Theme Demo listed | Passed |
| 5 | Press Tab once | An element has keyboard focus | Focus on a link: A "Demo project" | Passed |
| 6 | If document.activeElement.tagName is not A, press Tab again; repeat at most 10 presses in total | document.activeElement.tagName is A within 10 presses; if not, record the run as blocked (not passed) | Not needed: activeElement was already A after 1 press | Passed |
| 7 | Read getComputedStyle(document.activeElement) outline-style, outline-width, outline-color and outline-offset | solid, W, rgb(31, 94, 158), W, where W = floor(2 x devicePixelRatio) / devicePixelRatio px (2px at ratio 1, 1.71429px at 1.75) | solid, 1.71429px, rgb(31, 94, 158), offset 1.71429px; devicePixelRatio 1.75, so W = floor(3.5)/1.75 = 1.71429px | Passed |

![step 7](evidence/REQ-040-TC-020/step-07-passed.jpg)

## REQ-040-TC-021: Passed
The Sign in button focused by Tab shows the accent focus ring (browser-run)

| # | Action | Expected | Actual | Status |
|---|---|---|---|---|
| 1 | Open the Sign in page (/signin) | The Sign in form is shown | Sign in form shown | Passed |
| 2 | Click in "Email" | "Email" has focus | activeElement signin-email | Passed |
| 3 | Press Tab | "Password" has focus | activeElement signin-password | Passed |
| 4 | Press Tab | "Sign in" (signin-submit) has focus | activeElement signin-submit | Passed |
| 5 | Read getComputedStyle of signin-submit: outline-style, outline-width, outline-color, outline-offset | solid, W, rgb(31, 94, 158), W, where W = floor(2 x devicePixelRatio) / devicePixelRatio px (2px at ratio 1, 1.71429px at 1.75) | solid, 1.71429px, rgb(31, 94, 158), offset 1.71429px; devicePixelRatio 1.75, so W = floor(3.5)/1.75 = 1.71429px | Passed |

![step 5](evidence/REQ-040-TC-021/step-05-passed.jpg)

## REQ-040-TC-023: Passed
The Email input clicked with the mouse shows the focus ring (browser-run)

| # | Action | Expected | Actual | Status |
|---|---|---|---|---|
| 1 | Open the Sign in page (/signin) | The Sign in form is shown | Sign in form shown | Passed |
| 2 | Click in "Email" | "Email" has focus | activeElement signin-email | Passed |
| 3 | Read getComputedStyle of signin-email: outline-style, outline-width, outline-color, outline-offset | solid, W, rgb(31, 94, 158), W, where W = floor(2 x devicePixelRatio) / devicePixelRatio px (2px at ratio 1, 1.71429px at 1.75) | solid, 1.71429px, rgb(31, 94, 158), offset 1.71429px; devicePixelRatio 1.75, so W = floor(3.5)/1.75 = 1.71429px | Passed |

![step 3](evidence/REQ-040-TC-023/step-03-passed.jpg)
