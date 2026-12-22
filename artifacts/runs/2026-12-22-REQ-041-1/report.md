# Run 2026-12-22-REQ-041-1

- Cases REQ-041-TC-017 to TC-023: Passed 6, Failed 0, Blocked 1. Pass rate 6/7 (86%).
- devicePixelRatio 1.75.
- Environment: http://localhost:5173 (API :3000, database from .env), Google Chrome on Windows 10, Claude in Chrome.
- App: branch dev/REQ-041-app-shell, HEAD d4e19bf plus uncommitted working-tree changes.
- Viewports: exact 1024 x 768 and 1440 x 900 (innerWidth/innerHeight). The extension fixes a tab's viewport when it attaches, so each width used its own tab opened after the window was resized.
- Console: no errors in the two tabs read at the end (tracking started at that read, so earlier messages are not covered).

## REQ-041-TC-017: Passed
Side nav and content backgrounds; side nav 240 px

| # | Action | Expected | Actual | Status |
|---|---|---|---|---|
| 1 | Open /signin | Sign in form shown | Form shown | Passed |
| 2 | Enter Admin email | Email shows the email | Shows the seeded test email | Passed |
| 3 | Enter Admin password | Masked characters | Masked | Passed |
| 4 | Click "Sign in" | /projects inside the app shell | URL /projects, side-nav visible | Passed |
| 5 | Set viewport 1440 x 900 | innerWidth 1440 | innerWidth 1440, innerHeight 900 | Passed |
| 6 | Read side-nav background-color and width | rgb(227, 238, 249) and 240px | rgb(227, 238, 249), 240px | Passed |
| 7 | Read app-content background-color and both boxes | rgb(255, 255, 255); nav right <= content left | rgb(255, 255, 255); nav right 240.00001525878906, content left 240.00001525878906 | Passed |

![step 7](evidence/REQ-041-TC-017/step-07-passed.jpg)

## REQ-041-TC-018: Passed
Active and inactive nav item styles

| # | Action | Expected | Actual | Status |
|---|---|---|---|---|
| 1 | Open /signin | Sign in form shown | Admin session reused from TC-017 (skill section 2.5); Form shown | Passed |
| 2 | Enter Admin email | Email shows the email | Admin session reused from TC-017 (skill section 2.5); Shows the seeded test email | Passed |
| 3 | Enter Admin password | Masked characters | Admin session reused from TC-017 (skill section 2.5); Masked | Passed |
| 4 | Click "Sign in" | /projects inside the app shell | Admin session reused from TC-017 (skill section 2.5); URL /projects, side-nav visible | Passed |
| 5 | Computed style of nav-projects | bg rgb(255, 255, 255), radius 999px, color rgb(31, 94, 158), weight 600 | bg rgb(255, 255, 255), radius 999px, color rgb(31, 94, 158), weight 600 | Passed |
| 6 | Computed style of nav-admin-users | bg rgba(0, 0, 0, 0), color rgb(27, 58, 87), weight 400 | bg rgba(0, 0, 0, 0), color rgb(27, 58, 87), weight 400 | Passed |

![step 6](evidence/REQ-041-TC-018/step-06-passed.jpg)

## REQ-041-TC-019: Passed
No horizontal scroll, 240 px nav, 3 pages at 1024 and 1440

Project "Layout 1797970793803" (id 3) created through the API and marked completed after the run.

| # | Action | Expected | Actual | Status |
|---|---|---|---|---|
| 1 | Open /signin | Sign in form shown | Admin session reused from TC-017 (skill section 2.5); Form shown | Passed |
| 2 | Enter Admin email | Email shows the email | Admin session reused from TC-017 (skill section 2.5); Shows the seeded test email | Passed |
| 3 | Enter Admin password | Masked characters | Admin session reused from TC-017 (skill section 2.5); Masked | Passed |
| 4 | Click "Sign in" | /projects inside the app shell | Admin session reused from TC-017 (skill section 2.5); URL /projects, side-nav visible | Passed |
| 5 | Set viewport 1024 x 768 | innerWidth 1024 | innerWidth 1024, innerHeight 768 | Passed |
| 6 | Measure /projects | scrollWidth <= clientWidth; 240px | /projects: scrollWidth 1024, clientWidth 1024, side nav 240px | Passed |
| 7 | Open the Layout project and measure | same | /projects/3: scrollWidth 1024, clientWidth 1024, side nav 240px | Passed |
| 8 | Measure /admin/users | same | /admin/users: scrollWidth 1024, clientWidth 1024, side nav 240px | Passed |
| 9 | Set 1440 x 900 and repeat the three pages | same | /projects: scrollWidth 1440, clientWidth 1440, side nav 240px; /projects/3: scrollWidth 1440, clientWidth 1440, side nav 240px; /admin/users: scrollWidth 1440, clientWidth 1440, side nav 240px | Passed |

![step 8](evidence/REQ-041-TC-019/step-08-1024-passed.jpg)

![step 9](evidence/REQ-041-TC-019/step-09-passed.jpg)

## REQ-041-TC-020: Passed
Wide content scrolls inside app-content

Run twice on a fresh load: horizontal wheel over app-content moved scrollLeft 0 to 500; dragging the scrollbar (the recorded method) moved it 0 to 685.71. Shift+wheel itself was not sent.

| # | Action | Expected | Actual | Status |
|---|---|---|---|---|
| 1 | Open /signin | Sign in form shown | Admin session reused from TC-017 (skill section 2.5); Form shown | Passed |
| 2 | Enter Admin email | Email shows the email | Admin session reused from TC-017 (skill section 2.5); Shows the seeded test email | Passed |
| 3 | Enter Admin password | Masked characters | Admin session reused from TC-017 (skill section 2.5); Masked | Passed |
| 4 | Click "Sign in" | /projects inside the app shell | Admin session reused from TC-017 (skill section 2.5); URL /projects, side-nav visible | Passed |
| 5 | Set viewport 1024 x 768 | innerWidth 1024 | 1024 x 768 | Passed |
| 6 | Append a 2000 px div in app-content (javascript_tool as console) | Appended inside app-content | Appended | Passed |
| 7 | Read overflowX, scrollWidth, clientWidth | auto; scrollWidth > clientWidth | overflowX auto; scrollWidth 2048, clientWidth 784 | Passed |
| 8 | Drag the horizontal scrollbar | scrollLeft from 0 to more than 0 | 0 -> 685.7142944335938 | Passed |
| 9 | Measure page widths and nav | page scrollWidth <= clientWidth; 240px | scrollWidth 1024, clientWidth 1024, nav 240px | Passed |

![step 9](evidence/REQ-041-TC-020/step-09-passed.jpg)

## REQ-041-TC-021: Passed
Side nav and user area stay in view during vertical scroll

side-nav bounding-box height is 768.0000610351562 and window.innerHeight is 768: not equal as raw floating-point numbers (=== false), difference 0.000061 px. Judged Passed because computed height is "768px" and offsetHeight/clientHeight are 768 (devicePixelRatio 1.75 rounding). Reviewer to confirm.

| # | Action | Expected | Actual | Status |
|---|---|---|---|---|
| 1 | Open /signin | Sign in form shown | Admin session reused from TC-017 (skill section 2.5); Form shown | Passed |
| 2 | Enter Admin email | Email shows the email | Admin session reused from TC-017 (skill section 2.5); Shows the seeded test email | Passed |
| 3 | Enter Admin password | Masked characters | Admin session reused from TC-017 (skill section 2.5); Masked | Passed |
| 4 | Click "Sign in" | /projects inside the app shell | Admin session reused from TC-017 (skill section 2.5); URL /projects, side-nav visible | Passed |
| 5 | Set viewport 1024 x 768 | innerWidth 1024, innerHeight 768 | 1024, 768 | Passed |
| 6 | Append a 3000 px div | scrollHeight > clientHeight | scrollHeight 3342, clientHeight 768 | Passed |
| 7 | Scroll app-content to its end | scrollTop > 0 | scrollTop 2574.28564453125 | Passed |
| 8 | Read side-nav and side-nav-user boxes | nav top 0, height 768; user inside viewport, bottom within 1 px of nav bottom | nav top 0, height 768.0000610351562 (computed 768px, offsetHeight 768), bottom 768.0000610351562, innerHeight 768; user top 702.0000610351562, bottom 768.0000610351562, left 12.000000953674316, right 228.00001621246338; document scrollTop 0 | Passed |

![step 8](evidence/REQ-041-TC-021/step-08-passed.jpg)

## REQ-041-TC-022: Blocked
Skip to content visible only while focused

Case defect. The given requires focus on the body; the shell fills the viewport, so step 5 has no page area whose click leaves the Tab starting point before the skip link. Clicking the empty content area (900, 600) focused MAIN app-content (tabindex -1), and Tab then went to the first project link: the step 6 expected result was not observed as executed. Supplement (not the written steps, not counted): fresh load, no click, one Tab -> active skip-to-content, box 8, 8, 131.38 x 37.14, clip-path none, text visible in screenshot. Side-nav empty area click (110, 500) then Tab -> nav-projects.

| # | Action | Expected | Actual | Status |
|---|---|---|---|---|
| 1 | Open /signin | Sign in form shown | Form shown | Passed |
| 2 | Enter Tester email | Email shows the email | Shows the seeded test email | Passed |
| 3 | Enter Tester password | Masked characters | Masked | Passed |
| 4 | Click "Sign in" | /projects inside the app shell | URL /projects, side-nav visible | Passed |
| 5 | Click an empty area of the page body; read box, clip, clip-path; screenshot | In DOM; at most 1x1, outside viewport or clipped; no text in screenshot | Before click: activeElement BODY. After click at (900,600): activeElement MAIN app-content; box 0,0,1x1; clip auto; clip-path inset(50%); no "Skip to content" text | Passed |
| 6 | Press Tab; read activeElement and box; screenshot | skip-to-content active; box > 1x1 in viewport; text shown | activeElement A project-link ("Demo project"); skip-to-content box 0,0,1x1, clip-path inset(50%); not shown. Precondition (focus on body) was lost by step 5. | Blocked |

![step 5](evidence/REQ-041-TC-022/step-05-before-passed.jpg)

![step 6](evidence/REQ-041-TC-022/step-06-blocked.jpg)

Supplement (no click):

![before](evidence/REQ-041-TC-022/supplement-no-click-before.jpg)

![after Tab](evidence/REQ-041-TC-022/supplement-no-click-after-tab.jpg)

## REQ-041-TC-023: Passed
Sign in column 480 px, centred, at 1024 and 1440

Chrome autofill had filled the Sign in fields; nothing was submitted.

| # | Action | Expected | Actual | Status |
|---|---|---|---|---|
| 1 | Set 1024 x 768, open /signin | Sign in form shown | innerWidth 1024, innerHeight 768, form shown | Passed |
| 2 | Read box, clientWidth, body background | 480px; margins equal within 1 px; rgb(255, 255, 255) | width 480.0000305175781 (computed 480px); clientWidth 1024; left 272, right 271.9999694824219; body rgb(255, 255, 255); side-nav count 0 | Passed |
| 3 | Set 1440 x 900 and read the same | 480px; margins equal within 1 px | width 480.0000305175781; clientWidth 1440; left 480.0000305175781, right 479.99993896484375; body rgb(255, 255, 255); side-nav count 0 | Passed |

![step 2](evidence/REQ-041-TC-023/step-01-1024-passed.jpg)

![step 3](evidence/REQ-041-TC-023/step-03-passed.jpg)
