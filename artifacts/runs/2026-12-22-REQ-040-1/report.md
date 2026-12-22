# Run 2026-12-22-REQ-040-1

- Cases run: 5. Passed 2, Failed 3, Blocked 0. Pass rate 40%.
- All 3 failures are the same mismatch: computed outline width and offset read 1.71429px, not 2px, at devicePixelRatio 1.75.
- Environment: http://localhost:5173 (API :3000, database tcm-e2e.db), Google Chrome 158 on Windows 10, devicePixelRatio 1.75.
- App: branch dev/REQ-040-theme-tokens, HEAD 827c337 plus uncommitted working-tree changes.
- Data: project "Theme Demo" added through the API as the seeded admin (left in the database).
- Console errors: none seen (tracking began late in the run, so earlier page loads are not covered).

## REQ-040-TC-015: Passed
Page body renders in the theme text colour on /projects (browser-run)

| # | Action | Expected | Actual | Status |
|---|---|---|---|---|
| 1 | Open the Sign in page (/signin) | The Sign in form is shown | Sign in form shown | Passed |
| 2 | Enter the Tester's email in "Email" | "Email" shows the email | Email shows tester@example.com | Passed |
| 3 | Enter the Tester's password in "Password" | "Password" shows masked characters | Password filled (masked) | Passed |
| 4 | Click "Sign in" | The Projects dashboard (/projects) is shown | /projects shown; projects-dashboard present; "Tess Tester" | Passed |
| 5 | Read getComputedStyle(document.body).color in the page | The value is rgb(27, 58, 87) | getComputedStyle(document.body).color = rgb(27, 58, 87) | Passed |

![step 5](evidence/REQ-040-TC-015/step-05-passed.jpg)

## REQ-040-TC-020: Failed
A link focused by Tab shows the accent focus ring (browser-run)

| # | Action | Expected | Actual | Status |
|---|---|---|---|---|
| 1 | Open the Sign in page (/signin) | The Sign in form is shown | Sign in form shown (sign-in shared with TC-015) | Passed |
| 2 | Enter the Tester's email in "Email" | "Email" shows the email | Email shows tester@example.com | Passed |
| 3 | Enter the Tester's password in "Password" | "Password" shows masked characters | Password filled (masked) | Passed |
| 4 | Click "Sign in" | The Projects dashboard (/projects) is shown | /projects shown, listing Demo project and Theme Demo | Passed |
| 5 | Press Tab once | An element has keyboard focus | Focus on a link: A "Demo project" (project-link) | Passed |
| 6 | If document.activeElement.tagName is not A, press Tab again; repeat at most 10 presses in total | document.activeElement.tagName is A within 10 presses; if not, record the run as blocked (not passed) | Not needed: activeElement was already A after 1 press | Passed |
| 7 | Read getComputedStyle(document.activeElement) outline-style, outline-width, outline-color and outline-offset | solid, 2px, rgb(31, 94, 158), 2px | outline-style solid, width 1.71429px, color rgb(31, 94, 158), offset 1.71429px | Failed |

Width and offset do not match the expected 2px (style and colour do). Diagnosis: not an app defect as far as this run shows. The loaded rule is ":focus-visible { outline: 2px solid var(--color-accent); outline-offset: 2px; }", devicePixelRatio is 1.75, and a probe element with an inline "outline:2px solid; outline-offset:2px" also computed 1.71429px (Chrome snaps to whole device pixels). The case does not fix the display scale; send to qa-test-design, or rerun at devicePixelRatio 1.

![step 7](evidence/REQ-040-TC-020/step-07-failed.jpg)

## REQ-040-TC-021: Failed
The Sign in button focused by Tab shows the accent focus ring (browser-run)

| # | Action | Expected | Actual | Status |
|---|---|---|---|---|
| 1 | Open the Sign in page (/signin) | The Sign in form is shown | Sign in form shown | Passed |
| 2 | Click in "Email" | "Email" has focus | activeElement signin-email | Passed |
| 3 | Press Tab | "Password" has focus | activeElement signin-password | Passed |
| 4 | Press Tab | "Sign in" (signin-submit) has focus | activeElement signin-submit | Passed |
| 5 | Read getComputedStyle of signin-submit: outline-style, outline-width, outline-color, outline-offset | solid, 2px, rgb(31, 94, 158), 2px | outline-style solid, width 1.71429px, color rgb(31, 94, 158), offset 1.71429px (:focus-visible true) | Failed |

Width and offset do not match the expected 2px (style and colour do). Diagnosis: not an app defect as far as this run shows. The loaded rule is ":focus-visible { outline: 2px solid var(--color-accent); outline-offset: 2px; }", devicePixelRatio is 1.75, and a probe element with an inline "outline:2px solid; outline-offset:2px" also computed 1.71429px (Chrome snaps to whole device pixels). The case does not fix the display scale; send to qa-test-design, or rerun at devicePixelRatio 1. Chrome autofill had filled both fields; this does not affect the focus path.

![step 5](evidence/REQ-040-TC-021/step-05-failed.jpg)

## REQ-040-TC-022: Passed
A button clicked with the mouse shows no focus ring (browser-run)

| # | Action | Expected | Actual | Status |
|---|---|---|---|---|
| 1 | Open the Sign in page (/signin) | The Sign in form is shown with empty fields | Sign in form shown; Chrome autofill had filled both fields, so both were emptied first (length 0 and 0) | Passed |
| 2 | Click "Sign in" with the mouse | The field messages for the empty fields are shown | "Email is required" and "Password is required" shown; path /signin | Passed |
| 3 | Read document.activeElement | document.activeElement is signin-submit (data-testid). If it is not, record the run as blocked (not passed): REQ-001 does not fix where focus goes after an empty submit | activeElement is signin-submit | Passed |
| 4 | Read signin-submit.matches(':focus-visible') and getComputedStyle(signin-submit).outlineStyle | :focus-visible is false and outline-style is none | :focus-visible false, outline-style none | Passed |

Deviation: Chrome password autofill filled the fields on load; they were cleared to meet the Given (empty fields).

![step 4](evidence/REQ-040-TC-022/step-04-passed.jpg)

## REQ-040-TC-023: Failed
The Email input clicked with the mouse shows the focus ring (browser-run)

| # | Action | Expected | Actual | Status |
|---|---|---|---|---|
| 1 | Open the Sign in page (/signin) | The Sign in form is shown | Sign in form shown | Passed |
| 2 | Click in "Email" | "Email" has focus | activeElement signin-email | Passed |
| 3 | Read getComputedStyle of signin-email: outline-style, outline-width, outline-color, outline-offset | solid, 2px, rgb(31, 94, 158), 2px | outline-style solid, width 1.71429px, color rgb(31, 94, 158), offset 1.71429px (:focus-visible true) | Failed |

Width and offset do not match the expected 2px (style and colour do). Diagnosis: not an app defect as far as this run shows. The loaded rule is ":focus-visible { outline: 2px solid var(--color-accent); outline-offset: 2px; }", devicePixelRatio is 1.75, and a probe element with an inline "outline:2px solid; outline-offset:2px" also computed 1.71429px (Chrome snaps to whole device pixels). The case does not fix the display scale; send to qa-test-design, or rerun at devicePixelRatio 1. Chrome autofill had filled the fields and showed its suggestion popup.

![step 3](evidence/REQ-040-TC-023/step-03-failed.jpg)
