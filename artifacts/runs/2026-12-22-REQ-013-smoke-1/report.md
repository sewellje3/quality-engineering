# REQ-013 Search & filter: browser SMOKE CHECK (not case execution)

Run `2026-12-22-REQ-013-smoke-1`. REQ-013 has no approved browser cases, so this was an unscripted
check against the requirement text. It is not test-case evidence and no results.json was written.

- Base URL http://localhost:5173 (API http://localhost:3000), app commit 58c01cb, Claude in Chrome
- Persona: PER-004 Viewer (seeded `viewer`)
- Data: new project 9 "REQ-013 smoke data 2026-12-22", 5 nested sections, cases C4 to C13.
  Created through the API as admin. The project was marked Completed for the last check and left so.

**Result: 20 checks passed, 0 failed.**

| # | Check | Observed | Result | Evidence |
|---|---|---|---|---|
| 1 | Controls for Viewer (AC1, AC8) | 3 multi-selects with REQ-012 labels, Section with "All sections" first, tree order, indented; Refs and Search (maxlength 250); Clear filters | Pass | [01](evidence/01-controls.jpg) |
| 2 | OR within Priority | High + Critical: "6 cases" (C4, C5, C8, C9, C10, C13) | Pass | [02](evidence/02-priority-or.jpg) |
| 3 | AND across filters, OR within Type | + Security: "2 cases"; + Functional: "3 cases"; + Automated: "1 case" (C10) | Pass | [03](evidence/03-and-across-filters.jpg) |
| 4 | Section includes subsections, rows show section name | Smoke Auth: "7 cases"; Smoke Login: "5 cases" (incl. Password reset) | Pass | |
| 5 | Clicking a section name keeps filters (AC4, AC7) | section_id changed to 8, list stayed at 5 | Pass | |
| 6 | ID search stays inside section scope | Smoke Login + "C4": "0 cases"; All sections: C4 | Pass | [04](evidence/04-section-scope-id-outside.jpg) |
| 7 | Count wording and no match | "1 case", "2 cases", "0 cases" + "No test cases match." | Pass | [05](evidence/05-no-match.jpg) |
| 8 | Search by ID and title | "C4" gives C4; "012" gives C12; "LOGIN" gives C6, C8; "100%" gives C6; "c999" none | Pass | |
| 9 | Refs substring | "a-1": C4 (A-1, A-10) and C5 (A-10) | Pass | |
| 10 | URL updates; full load restores | filters in query; reload shows same controls and "1 case" | Pass | [06](evidence/06-url-restored.jpg) |
| 11 | Browser Back from case page | filters and list restored | Pass | |
| 12 | case-back link | href `/projects/9?section_id=5`, unfiltered "Cases in Smoke Auth" | Pass | [07](evidence/07-case-back-unfiltered.jpg) |
| 13 | Clear filters | back to the selected section's list, no count, nothing selected | Pass | |
| 14 | Invalid URL values ignored per filter (AC7) | priority_id=9, type_id=abc, section 99999, automation "1,,2" ignored; refs=BILL applied: "3 cases" | Pass | |
| 15 | Load failure (AC2), simulated by rejecting `fetch` in the page | "Could not load test cases." role=alert, control values kept | Pass | [12](evidence/12-load-error.jpg) |
| 16 | Completed project (AC8) | "Completed" badge, search "reset": "2 cases" | Pass | [13](evidence/13-completed-project.jpg) |
| 17 | 1440 px, filters set | scrollWidth 1440 = clientWidth 1440; bar 1152/1152; Clear wraps to row 2 | Pass | [08](evidence/08-width-1440.jpg) |
| 18 | 1024 px, filters set, long section name | scrollWidth 1024 = clientWidth 1024; bar 736/736; wraps to two rows | Pass | [09](evidence/09-width-1024-iframe.jpg) |
| 19 | Themed controls and focus ring on Tab | classes `input` / `btn`; all 7 controls `:focus-visible`, solid outline rgb(31,94,158) | Pass | [10](evidence/10-focus-priority.jpg), [11](evidence/11-focus-clear.jpg) |
| 20 | Console errors | none seen (capture started partway through the run) | Pass | |

## Method notes
- 1024 px: resizing the window did not change the viewport (stayed 1440), so both widths were measured
  in same-origin iframes of that CSS width. In screenshot 09 the 1024 px frame is overlaid on the
  1440 px page; only the left 1024 px is the frame.
- Long names wrap in the section tree and result rows; the closed Section select truncates them.

## Not checked
AC3 Unicode case folding and the 250-character cut (attribute only), AC5 API errors, AC6 pagination
and 5,000-case speed, `cases-loading`, abandoned-request handling, OR within Automation status,
other roles, WebKit.

## Observations (not failures)
- The Priority and Automation status list boxes show scroll arrows although all options are visible.
- The Projects dashboard (not REQ-013) scrolls horizontally with the existing very long unbroken
  project name.
