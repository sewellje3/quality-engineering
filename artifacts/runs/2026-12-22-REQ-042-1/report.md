# Run 2026-12-22-REQ-042-1

| Case | Title | Result |
|---|---|---|
| TC-027 | Browser run: the title band and page title have the token colours, size and weight | Passed |
| TC-028 | Browser run: after a reload of a Repository page the tab title equals the page title | Passed |
| TC-029 | Browser run: an 80-character project name with spaces wraps in the title band with no sideways scroll at 1024 and 1440 px | Passed |
| TC-030 | Browser run: an 80-character project name with no space breaks inside the word with no sideways scroll at 1024 and 1440 px | Passed |

Passed 4, Failed 0, Blocked 0. Pass rate 100% of the cases with steps.

## Environment
- Base URL http://localhost:5173 (API http://localhost:3000), started for this run with `npm run dev` and stopped after it.
- App: test-case-repo, branch dev/REQ-042-title-band, commit 2d14baf, clean working tree.
- Google Chrome on Windows 10, Claude in Chrome, devicePixelRatio 1.75.

## Notes and deviations
- Preflight: `/api/v2/get_statuses` does not return 200 (401 signed out), so `/api/health` (200) was used.
- Sign-in was not repeated: the Chrome profile already held a seeded Tester session (Tess Tester, confirmed by `/api/auth/me`), so there is no sign-in screenshot.
- Given data: three projects created through the API as the seeded Admin (ids 4, 5, 6). They remain in the local dev database.
- Viewports were set by resizing the window and opening a new tab, which gave innerWidth exactly 1024 and 1440 for TC-029 and TC-030 (height 717). TC-027 and TC-028 ran at innerWidth 1442.
- TC-029: All step expectations met. The scenario "then" line also says the breadcrumb item is "wrapped onto more than one line at 1024 px"; it was on one line there (506 px of text in a 736 px column). Step 2 and AC5 ("when needed") do not require it. Case wording for qa-test-design to review.
- Observation outside these cases: on /projects at 1440 px the 80 x W project name makes the dashboard table scroll sideways inside app-content (scrollWidth 1558, clientWidth 1200). The document itself does not scroll. REQ-042.AC5 covers the title band and breadcrumb only.
- TC-001 to TC-026 have no steps (L1/L2 automated) and were not part of this browser run.

## REQ-042-TC-027: Passed
Browser run: the title band and page title have the token colours, size and weight

| # | Action | Expected | Actual | Status |
|---|---|---|---|---|
| 1 | Open /projects | The title band shows the page title "Projects" | /projects opened; page-title "Projects", inside title-band; one h1. | Passed |
| 2 | Read getComputedStyle of page-title | color rgb(27, 58, 87), font-size 28px, font-weight 600 | color rgb(27, 58, 87), font-size 28px, font-weight 600. | Passed |
| 3 | Read getComputedStyle of title-band | background-color rgb(243, 248, 253) and border-bottom-width floor(devicePixelRatio) / devicePixelRatio px (1px at ratio 1, 0.571429px at 1.75) | background-color rgb(243, 248, 253), border-bottom-width 0.571429px (devicePixelRatio 1.75), solid rgb(201, 221, 242). | Passed |

![step 3](evidence/REQ-042-TC-027/step-03-passed.jpg)

## REQ-042-TC-028: Passed
Browser run: after a reload of a Repository page the tab title equals the page title

| # | Action | Expected | Actual | Status |
|---|---|---|---|---|
| 1 | Open /projects and click the 'Demo-<timestamp>' project link | The repository page shows the page title "Demo-<timestamp>" | Clicked the "Demo-1797973360617" link; /projects/4 shows page-title "Demo-1797973360617". | Passed |
| 2 | Reload the page, then read document.title in the page (no check op exists for the tab title, so the agent reads it by hand) | page-title is "Demo-<timestamp>" and document.title is exactly "Demo-<timestamp>" | Reloaded with F5 (navigation type "reload"): page-title "Demo-1797973360617", document.title "Demo-1797973360617". | Passed |

![step 2](evidence/REQ-042-TC-028/step-02-passed.jpg)

## REQ-042-TC-029: Passed
Browser run: an 80-character project name with spaces wraps in the title band with no sideways scroll at 1024 and 1440 px

| # | Action | Expected | Actual | Status |
|---|---|---|---|---|
| 1 | Resize the Chrome window so the viewport is 1024 px wide and open the 80-character project from /projects | page-title shows the full 80-character name | Viewport 1024 x 717. Opened from /projects; page-title is the full 80-character name. | Passed |
| 2 | Read scrollWidth and clientWidth of document.documentElement, of page-title and of the project breadcrumb-item, their computed text-overflow, and the bounding boxes of page-title, the breadcrumb-item and app-content | scrollWidth <= clientWidth; page-title is taller than one line; the right edge of page-title and of the breadcrumb-item is not beyond the right edge of app-content; page-title and the project breadcrumb-item each have scrollWidth <= clientWidth (no hidden overflow) and computed text-overflow is not ellipsis | Document scrollWidth 1024 / clientWidth 1024. page-title 736/736, height 74.3 (2 lines), right 1000.0. Breadcrumb item 506/506, height 18.3 (1 line: it fits), right 840.5. app-content right 1024.0. text-overflow clip on both. | Passed |
| 3 | Resize the viewport to 1440 px and read the same values | scrollWidth <= clientWidth; the right edges are inside app-content; page-title and the project breadcrumb-item each have scrollWidth <= clientWidth (no hidden overflow) and computed text-overflow is not ellipsis | Viewport 1440 x 717. Document 1440/1440. page-title 1041/1041, right 1304.9. Breadcrumb item 506/506, right 840.5. app-content right 1440.0. text-overflow clip on both. | Passed |

![step 2](evidence/REQ-042-TC-029/step-02-passed.jpg)

![step 3](evidence/REQ-042-TC-029/step-03-passed.jpg)

## REQ-042-TC-030: Passed
Browser run: an 80-character project name with no space breaks inside the word with no sideways scroll at 1024 and 1440 px

| # | Action | Expected | Actual | Status |
|---|---|---|---|---|
| 1 | Resize the Chrome window so the viewport is 1024 px wide and open the 'WWWW...' project from /projects | page-title shows all 80 W characters | Viewport 1024 x 717. Opened from /projects; page-title is 80 characters, all W. | Passed |
| 2 | Read scrollWidth and clientWidth of document.documentElement, of page-title and of the project breadcrumb-item, their computed text-overflow, and the bounding boxes of page-title, the breadcrumb-item and app-content | scrollWidth <= clientWidth; page-title spans more than one line; the right edges of page-title and of the breadcrumb-item are not beyond app-content; page-title and the project breadcrumb-item each have scrollWidth <= clientWidth (no hidden overflow) and computed text-overflow is not ellipsis | Document 1024/1024. page-title 736/736, height 111.4 (3 lines), right 1000.0. Breadcrumb item 736/736, height 36.6 (2 lines), right 1000.0. app-content right 1024.0. text-overflow clip on both. | Passed |
| 3 | Resize the viewport to 1440 px and read the same values | scrollWidth <= clientWidth; the right edges are inside app-content; page-title and the project breadcrumb-item each have scrollWidth <= clientWidth (no hidden overflow) and computed text-overflow is not ellipsis | Viewport 1440 x 717. Document 1440/1440. page-title 1152/1152, height 74.3, right 1416.0. Breadcrumb item 1046/1046, right 1380.4. app-content right 1440.0. text-overflow clip on both. | Passed |

![step 2](evidence/REQ-042-TC-030/step-02-passed.jpg)

![step 3](evidence/REQ-042-TC-030/step-03-passed.jpg)
