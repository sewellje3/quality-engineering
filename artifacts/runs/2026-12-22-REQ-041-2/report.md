# Run 2026-12-22-REQ-041-2

- Rerun of REQ-041-TC-022 only, with the amended, re-signed case. Passed 1, Failed 0, Blocked 0.
- devicePixelRatio 1.75. Viewport 1440 x 900.
- Environment: http://localhost:5173 (API :3000), Google Chrome on Windows 10, Claude in Chrome.
- App: branch dev/REQ-041-app-shell, HEAD d4e19bf plus uncommitted working-tree changes.
- A tester session from the earlier run was still live; it was signed out before step 1.
- No console errors at the end of the run (tracking started at that read).
- Earlier run: ../2026-12-22-REQ-041-1/report.md.

## REQ-041-TC-022: Passed
"Skip to content" is invisible until it has focus and visible while it has focus

| # | Action | Expected | Actual | Status |
|---|---|---|---|---|
| 1 | Open /signin | Sign in form shown | Form shown | Passed |
| 2 | Enter the Tester email | Email shows the email | Shows the seeded test email | Passed |
| 3 | Enter the Tester password | Masked characters | Masked | Passed |
| 4 | Click "Sign in" | /projects inside the app shell | /projects shown with side nav, user Tess Tester | Passed |
| 5 | Reload /projects, no click; confirm activeElement is body; read box, clip, clip-path; screenshot | In DOM; box at most 1x1, outside viewport or clipped; no "Skip to content" text | activeElement is body; in DOM; box 0,0,1x1; clip auto; clip-path inset(50%); no "Skip to content" text in screenshot | Passed |
| 6 | Press Tab; read activeElement and box; screenshot | skip-to-content active; box inside viewport, width and height > 1 px; screenshot shows "Skip to content" | activeElement skip-to-content; box left 8, top 8, width 131.38394165039062, height 37.142860412597656 (viewport 1440x900); clip-path none; screenshot shows "Skip to content" | Passed |

![step 5](evidence/REQ-041-TC-022/step-05-passed.jpg)

![step 6](evidence/REQ-041-TC-022/step-06-passed.jpg)
