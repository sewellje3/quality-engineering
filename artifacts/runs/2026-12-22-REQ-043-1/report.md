# Run 2026-12-22-REQ-043-1

| Case | Title | Result |
|---|---|---|
| TC-021 | The Sign in button is white on accent blue in the browser | Passed |
| TC-022 | An inline field error is danger red on the surface in the browser | Passed |
| TC-023 | The Sign in alert uses the danger pair in the browser | Passed |
| TC-024 | A disabled Sign in button uses the disabled pair while the request is in flight | Passed |
| TC-025 | Add project is white on accent blue in the browser | Passed |
| TC-026 | A project link in the content is accent blue in the browser | Passed |
| TC-027 | The Delete button on the case page stays plain in the browser | Passed |
| TC-028 | The section keyboard-move status message is plain text colour in the browser | Passed |
| TC-029 | The Completed badge on the Repository is success green in the browser | Passed |
| TC-030 | The read-only alert on Edit case of a completed project uses the danger pair in the browser | Passed |

Passed 10, Failed 0, Blocked 0. Pass rate 100%.

## Environment
- Base URL http://localhost:5173 (API http://localhost:3000). Already running from an earlier session; not started or stopped by this run.
- App: test-case-repo, branch dev/REQ-043-colour-retrofit, commit ec408ef, clean working tree at the end of the run.
- Google Chrome on Windows 10, Claude in Chrome, viewport 1440 x 717 (innerWidth 1440), devicePixelRatio 1.75.

## Notes and deviations
- Preflight: `/api/v2/get_statuses` answers 401 signed out (not 200); the app was up (web 200, sign-in 200).
- Setup used the API with a seeded Admin session cookie (POST /api/auth/login), then signed out.
- Project names are unique, so TC-026 to TC-030 share one 'REQ-043 colours' project (id 8, sections A and B, case id 3) instead of creating one each. It was completed after TC-028, and TC-030 ran before TC-029. The completed project remains in the local dev database.
- The Chrome profile held a seeded Tester session at the start; it was signed out before the PER-005 cases. The run ends signed in as the Tester again.
- TC-023 made one failed sign-in for the Admin account; the successful Admin sign-in that followed was not affected.
- Console: one exception on the tab, "A listener indicated an asynchronous response by returning true, but the message channel closed before a response was received". It is the usual message from a browser extension, not from app code (inference, not traced).
- Colours were read with getComputedStyle; screenshots are supporting evidence. Chrome only; WebKit not verified (bindings Deviations).
- TC-001 to TC-020 and TC-031 are automated at lower layers and were not part of this browser run.

## REQ-043-TC-021: Passed
The Sign in button is white on accent blue in the browser

| # | Action | Expected | Actual | Status |
|---|---|---|---|---|
| 1 | Open /signin | The Sign in form is shown | /signin shows the Sign in form; signin-submit visible. | Passed |
| 2 | Read getComputedStyle of [data-testid=signin-submit]: color and background-color | color rgb(255, 255, 255); background-color rgb(31, 94, 158) | color rgb(255, 255, 255); background-color rgb(31, 94, 158). | Passed |

![step 2](evidence/REQ-043-TC-021/step-02-passed.jpg)

## REQ-043-TC-022: Passed
An inline field error is danger red on the surface in the browser

| # | Action | Expected | Actual | Status |
|---|---|---|---|---|
| 1 | Open /signin | The Sign in form is shown | The Sign in form is shown. Chrome autofilled a saved test login; both fields were cleared (length 0). | Passed |
| 2 | Click 'Sign in' with both fields empty | 'Email is required' is shown under Email | 'Email is required' is shown under Email. | Passed |
| 3 | Read getComputedStyle of [data-testid=signin-email-error]: color and background-color | color rgb(155, 28, 28); background-color rgb(255, 255, 255) | color rgb(155, 28, 28); background-color rgb(255, 255, 255). | Passed |

![step 3](evidence/REQ-043-TC-022/step-03-passed.jpg)

## REQ-043-TC-023: Passed
The Sign in alert uses the danger pair in the browser

| # | Action | Expected | Actual | Status |
|---|---|---|---|---|
| 1 | Open /signin | The Sign in form is shown | The Sign in form is shown. | Passed |
| 2 | Enter PER-001's email in Email and 'wrong-password' in Password, click 'Sign in' | The alert 'Invalid email or password' is shown above the form | The alert 'Invalid email or password' is shown above the form. | Passed |
| 3 | Read getComputedStyle of [data-testid=signin-alert]: color and background-color | color rgb(155, 28, 28); background-color rgb(253, 236, 236) | color rgb(155, 28, 28); background-color rgb(253, 236, 236). | Passed |

![step 3](evidence/REQ-043-TC-023/step-03-passed.jpg)

## REQ-043-TC-024: Passed
A disabled Sign in button uses the disabled pair while the request is in flight

| # | Action | Expected | Actual | Status |
|---|---|---|---|---|
| 1 | Open /signin | The Sign in form is shown | The Sign in form is shown. | Passed |
| 2 | In the page, run: const f = window.fetch; window.fetch = (u, o) => String(u).includes('/api/auth/login') ? new Promise(() => {}) : f(u, o); | No visible change | window.fetch replaced in the page; no visible change. | Passed |
| 3 | Enter PER-001's email and password and click 'Sign in' | The Sign in button becomes disabled | Clicked Sign in; the button became disabled, the page stayed on /signin. | Passed |
| 4 | Within 15 seconds, read the disabled attribute and getComputedStyle (color, background-color) of [data-testid=signin-submit] | disabled is present; color rgb(79, 109, 138); background-color rgb(227, 238, 249) | Read about 2 s after the click: disabled present; color rgb(79, 109, 138); background-color rgb(227, 238, 249). | Passed |

![step 4](evidence/REQ-043-TC-024/step-04-passed.jpg)

## REQ-043-TC-025: Passed
Add project is white on accent blue in the browser

| # | Action | Expected | Actual | Status |
|---|---|---|---|---|
| 1 | Open the Sign in page (/signin) | The Sign in form is shown | The Sign in form is shown. | Passed |
| 2 | Enter the Admin's email and password and click "Sign in" | The app shell is shown | The app shell (side-nav) is shown with the name Ada Admin. | Passed |
| 3 | Open /projects | The Projects dashboard shows 'Add project' | /projects shows 'Add project'. | Passed |
| 4 | Read getComputedStyle of [data-testid=project-add]: color and background-color | color rgb(255, 255, 255); background-color rgb(31, 94, 158) | color rgb(255, 255, 255); background-color rgb(31, 94, 158). | Passed |

![step 4](evidence/REQ-043-TC-025/step-04-passed.jpg)

## REQ-043-TC-026: Passed
A project link in the content is accent blue in the browser

| # | Action | Expected | Actual | Status |
|---|---|---|---|---|
| 1 | Setup through the API as PER-001 (bindings §9 harness): POST /api/v2/add_project {"name":"REQ-043 colours"} → {{project_id}} | 200 and the id is captured | Project 'REQ-043 colours' created (200, id 8). | Passed |
| 2 | Open the Sign in page (/signin) | The Sign in form is shown | The Sign in form is shown. | Passed |
| 3 | Enter the Admin's email and password and click "Sign in" | The app shell is shown | The app shell (side-nav) is shown with the name Ada Admin. Session of TC-025 reused. | Passed |
| 4 | Open /projects | At least one project link is listed | 8 project links listed on /projects. | Passed |
| 5 | Read getComputedStyle of the first [data-testid=project-link]: color | color rgb(31, 94, 158) | First project-link ('Demo project') color rgb(31, 94, 158). | Passed |

![step 5](evidence/REQ-043-TC-026/step-05-passed.jpg)

## REQ-043-TC-027: Passed
The Delete button on the case page stays plain in the browser

| # | Action | Expected | Actual | Status |
|---|---|---|---|---|
| 1 | Setup through the API as PER-001 (bindings §9 harness): POST /api/v2/add_project {"name":"REQ-043 colours"} → {{project_id}}; POST /api/v2/add_section/{{project_id}} {"name":"A"} → {{section_id}}; POST /api/v2/add_section/{{project_id}} {"name":"B"}; POST /api/v2/add_case/{{section_id}} {"title":"Colour case"} → {{case_id}} | Each call returns 200 and the ids are captured | Project id 8, sections A and B, case 'Colour case' (id 3): each call 200. | Passed |
| 2 | Open the Sign in page (/signin) | The Sign in form is shown | The Sign in form is shown. | Passed |
| 3 | Enter the Lead's email and password and click "Sign in" | The app shell is shown | The app shell (side-nav) is shown with the name Lee Lead. | Passed |
| 4 | Open /cases/{{case_id}} | The case page shows 'Delete' | /cases/3 shows 'Delete'. | Passed |
| 5 | Read getComputedStyle of [data-testid=case-delete]: color, background-color, border-top-color | color rgb(27, 58, 87); background-color rgb(255, 255, 255); border-top-color rgb(79, 109, 138) | color rgb(27, 58, 87); background-color rgb(255, 255, 255); border-top-color rgb(79, 109, 138) (solid, 0.571429px at devicePixelRatio 1.75). | Passed |

![step 5](evidence/REQ-043-TC-027/step-05-passed.jpg)

## REQ-043-TC-028: Passed
The section keyboard-move status message is plain text colour in the browser

| # | Action | Expected | Actual | Status |
|---|---|---|---|---|
| 1 | Setup through the API as PER-001 (bindings §9 harness): POST /api/v2/add_project {"name":"REQ-043 colours"} → {{project_id}}; POST /api/v2/add_section/{{project_id}} {"name":"A"} → {{section_id}}; POST /api/v2/add_section/{{project_id}} {"name":"B"}; POST /api/v2/add_case/{{section_id}} {"title":"Colour case"} → {{case_id}} | Each call returns 200 and the ids are captured | Same project 8 with sections A and B (see Notes). | Passed |
| 2 | Open the Sign in page (/signin) | The Sign in form is shown | The Sign in form is shown. | Passed |
| 3 | Enter the Lead's email and password and click "Sign in" | The app shell is shown | The app shell (side-nav) is shown with the name Lee Lead. Session of TC-027 reused. | Passed |
| 4 | Open /projects/{{project_id}} | The Repository lists sections 'A' and 'B' | /projects/8 lists sections 'A' and 'B' (2 section-row). | Passed |
| 5 | Focus the first section-row ('A') (Tab to it, or run document.querySelector('[data-testid=section-row]').focus()) and press Space | section-drop-position shows 'Moving A' | Row 'A' focused with focus(), Space pressed; section-drop-position shows 'Moving A'. | Passed |
| 6 | Read getComputedStyle of [data-testid=section-drop-position]: color | color rgb(27, 58, 87) | color rgb(27, 58, 87). | Passed |
| 7 | Press Escape | section-drop-position is gone | After Escape section-drop-position is not in the page. | Passed |

![step 6](evidence/REQ-043-TC-028/step-06-passed.jpg)

![step 7](evidence/REQ-043-TC-028/step-07-passed.jpg)

## REQ-043-TC-029: Passed
The Completed badge on the Repository is success green in the browser

| # | Action | Expected | Actual | Status |
|---|---|---|---|---|
| 1 | Setup through the API as PER-001 (bindings §9 harness): POST /api/v2/add_project {"name":"REQ-043 colours"} → {{project_id}}; POST /api/v2/add_section/{{project_id}} {"name":"A"} → {{section_id}}; POST /api/v2/add_section/{{project_id}} {"name":"B"}; POST /api/v2/add_case/{{section_id}} {"title":"Colour case"} → {{case_id}}; then POST /api/v2/update_project/{{project_id}} {"is_completed":true} | Each call returns 200 and the ids are captured | Project 8 completed with update_project {is_completed:true}: 200. | Passed |
| 2 | Open the Sign in page (/signin) | The Sign in form is shown | The Sign in form is shown. | Passed |
| 3 | Enter the Tester's email and password and click "Sign in" | The app shell is shown | The app shell (side-nav) is shown with the name Tess Tester. | Passed |
| 4 | Open /projects/{{project_id}} | The badge 'Completed' is shown | /projects/8 shows project-completed-badge 'Completed'. | Passed |
| 5 | Read getComputedStyle of [data-testid=project-completed-badge]: color and background-color | color rgb(30, 107, 58); background-color rgb(230, 244, 234) | color rgb(30, 107, 58); background-color rgb(230, 244, 234). | Passed |

![step 5](evidence/REQ-043-TC-029/step-05-passed.jpg)

## REQ-043-TC-030: Passed
The read-only alert on Edit case of a completed project uses the danger pair in the browser

| # | Action | Expected | Actual | Status |
|---|---|---|---|---|
| 1 | Setup through the API as PER-001 (bindings §9 harness): POST /api/v2/add_project {"name":"REQ-043 colours"} → {{project_id}}; POST /api/v2/add_section/{{project_id}} {"name":"A"} → {{section_id}}; POST /api/v2/add_section/{{project_id}} {"name":"B"}; POST /api/v2/add_case/{{section_id}} {"title":"Colour case"} → {{case_id}}; then POST /api/v2/update_project/{{project_id}} {"is_completed":true} | Each call returns 200 and the ids are captured | Project 8 completed with update_project {is_completed:true}: 200; case id 3. | Passed |
| 2 | Open the Sign in page (/signin) | The Sign in form is shown | The Sign in form is shown. | Passed |
| 3 | Enter the Lead's email and password and click "Sign in" | The app shell is shown | The app shell (side-nav) is shown with the name Lee Lead. Session of TC-028 reused. | Passed |
| 4 | Open /cases/{{case_id}}/edit | The read-only alert is shown and no form | /cases/3/edit shows readonly-alert 'This project is completed and is read-only.'; no form and no inputs. | Passed |
| 5 | Read getComputedStyle of [data-testid=readonly-alert]: color and background-color | color rgb(155, 28, 28); background-color rgb(253, 236, 236) | color rgb(155, 28, 28); background-color rgb(253, 236, 236). | Passed |

![step 5](evidence/REQ-043-TC-030/step-05-passed.jpg)
