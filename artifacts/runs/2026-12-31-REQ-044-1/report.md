# Run 2026-12-31-REQ-044-1

9 of 9 browser-run cases of REQ-044 passed (0 failed, 0 blocked).

- App: http://localhost:5173, test-case-repo branch dev/REQ-044-layout (eea8755), throwaway database.
- Browser: Google Chrome (Claude in Chrome), device pixel ratio 1.75.
- **Deviation:** the window would not resize, so each page was loaded in a same-origin frame exactly 1024 px and then 1440 px wide, and measured inside it.
- Data was created through the API with the Admin session (not API keys).
- Screenshots are of the page at the end of the case, not per step. Some show the top page behind the frame at the right edge.
- Console: only "A listener indicated an asynchronous response…" messages, which come from a browser extension rather than the app.

## REQ-044-TC-003: Headings, body text and the page title render at the new sizes

Passed. At 1024 and 1440: "History" h2 20px weight 600; body line-height 24px; page-title line-height 35px.

![REQ-044-TC-003](evidence/REQ-044-TC-003/final-passed.jpg)

## REQ-044-TC-012: Content padding is 32 px and the title band reaches the edges of the content area

Passed. At 1024 and 1440, /projects and /admin/users: app-content padding 32px; title band left, right and top offsets from the client area are 0.

![REQ-044-TC-012](evidence/REQ-044-TC-012/final-passed.jpg)

## REQ-044-TC-013: The Sign in title band still spans the no-shell column

Passed. At 1024 and 1440: title-band and app-content-plain share left and right edges (272/752 and 480/960).

![REQ-044-TC-013](evidence/REQ-044-TC-013/final-passed.jpg)

## REQ-044-TC-014: "Add project" keeps its own width

Passed. At 1024 and 1440: project-add is 106.9px wide.

![REQ-044-TC-014](evidence/REQ-044-TC-014/final-passed.jpg)

## REQ-044-TC-015: The Test page has 24 px above the Results heading

Passed. At 1024 and 1440: 24px between the block above and the "Results" h2.

![REQ-044-TC-015](evidence/REQ-044-TC-015/final-passed.jpg)

## REQ-044-TC-016: A Viewer sees 16 px between the Cases heading and the case list

Passed. At 1024 and 1440: 16px between "Cases in Basics" and the list (two rows).

![REQ-044-TC-016](evidence/REQ-044-TC-016/final-passed.jpg)

## REQ-044-TC-023: Users table rows are at least 48 px high and headers use the band colours

Passed. At 1024 and 1440: rows 48px; header rgb(243, 248, 253) / rgb(79, 109, 138), left; row line solid rgb(201, 221, 242), computed 0.571429px (the declared 1px, snapped to one device pixel at ratio 1.75).

![REQ-044-TC-023](evidence/REQ-044-TC-023/final-passed.jpg)

## REQ-044-TC-024: Arrow keys scroll a wide table inside its wrapper, not the content area

Passed. At 1024 and 1440: after Tab the wrapper is focused with a solid accent ring; three ArrowRight presses give scrollLeft 120; app-content.scrollLeft 0.

![REQ-044-TC-024](evidence/REQ-044-TC-024/final-passed.jpg)

## REQ-044-TC-033: A long name and email scroll inside the table, not the page

Passed. At 1024 and 1440 with an 80-character name and 254-character email: document and app-content do not overflow; table-scroll scrollWidth 2863 exceeds its clientWidth.

![REQ-044-TC-033](evidence/REQ-044-TC-033/final-passed.jpg)
