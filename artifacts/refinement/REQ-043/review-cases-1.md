# Adversarial review — REQ-043 test cases — round 1
Verdict: **NOT READY** — 0 Blocker · 9 Major · 5 Minor

Every AC has at least one case (`ready-check --report`: AC1 to AC7 green). The gaps are cases that would pass for the wrong reason, AC5 "every" rules checked by lists that already miss elements, and browser-run steps the agent cannot follow. I checked the app code in `test-case-repo/apps/web/src` to confirm F6 and F8.

## Findings
### F1 [Major] [TP] TC-001 to TC-009: placeholder persona PER-002
**Problem:** TP §5 says the persona is the actor. These are build-time checks with no user, so PER-002 (Lead) is made up. The same kind of case in REQ-040 (TC-001 to 027) and REQ-042 (TC-021 to 026) uses **PER-003**, so the epic now has two different placeholders. No persona fits. PER-006 is an API client whose behaviour depends on its role. TP §5.1 also does not support a new "developer" persona: "add a persona only when it differs in a way that changes system behavior", and a scan behaves the same whoever runs it.
**Failure mode:** Readers and the TCM treat a Lead as the actor of a lint rule. Each REQ picks a different placeholder.
**Fix:** One human decision, written once in bindings §3 (and the digest): `Build-time checks on source or stylesheet text (scans, token and stylesheet-text tests) have no user actor; they carry PER-003 as a nominal persona, and the field has no meaning for them.` Then set `"persona": "PER-003"` on TC-001 to TC-009.
**Human question:** Do you accept a nominal persona (PER-003) for build-time checks, recorded in the bindings? (Recommended: yes. The other choice, a new persona, adds nothing under TP §5.1.)

### F2 [Major] [Coverage] AC1 / intro *Source scan*: forms of `.ts`/`.tsx` input with no case
**Problem:** *Source scan* covers `style: { }` objects, `css` and `style` template literals, `.ts` files, and the attributes `color`, `stopColor` and `floodColor`. No case covers any of them. TC-002 only tests `style={{ }}`, `fill` and `stroke`.
**Failure mode:** A scanner that only handles `style={{` passes every case, but it misses `const s = { style: { color: 'red' } }` in a `.ts` file and `` css`color: red;` ``.
**Fix:** Add these rows to TC-002's When: `X.ts 'const s = { style: { color: "red" } };'` · ``X.ts 'const c = css`color: #fff;`;'`` · `X.tsx '<text color="red" />'` · `X.tsx '<stop stopColor="#fff" />'` · `X.tsx '<feFlood floodColor="navy" />'`. Retitle the case "…in .ts and .tsx files".

### F3 [Major] [Oracle] TC-004 row `color-mix(in srgb, red, blue)` can pass for the wrong reason
**Problem:** `red` and `blue` are named colours, so the row is reported even if `color-mix(` is missing from the function list. "Exactly one report" (TC-001) and "one report" (TC-004) also go beyond AC1, which does not say how many reports one declaration gives.
**Fix:** Change the value to `color-mix(in srgb, var(--color-accent), var(--color-surface))`. Change the Then lines in TC-001 and TC-004 to "at least one report, naming the file and line 2".

### F4 [Major] [Oracle] TC-006 passes when nothing is scanned
**Problem:** The Then is "the run reports nothing". If the walker returns no files, or the colour rules are never called, the run still reports nothing.
**Fix:** Add to Then: `the walker yields at least one .css, one .ts and one .tsx file, including apps/web/src/theme/components.css` and `the same run on a fixture file holding 'a { color: red; }' reports it` (a guard row, in the same test).

### F5 [Major] [Coverage] AC3: the pair check never runs on the real tree
**Quote:** AC3 "A second scan test fails when…". The intro *Contrast* also says "a component sets text on a background only as a pair of that list (REQ-043.AC3 checks…)".
**Problem:** TC-007 and TC-008 only test the function on strings. No case runs the pair check over `apps/web/src`.
**Failure mode:** A role class in `components.css` that sets an unlisted pair ships with nothing failing.
**Fix:** Add `REQ-043-TC-031` (L2, refs AC3): Given the source tree after the retrofit; When the REQ-042 walker feeds every scanned file to the pair check; Then no block fails, and the run checked at least the `.alert` and `.btn-primary` blocks of `components.css`.

### F6 [Major] [Coverage] AC5 "every other button / role="alert" / link" is checked by named lists that already miss elements
**Problem:** AC5 is a rule about every element of a kind, but TC-012, 013, 016 and 017 list `data-testid`s. The code already has `role="alert"` elements that no case names: "Could not load the projects." (ProjectsDashboard), "Could not load the sections." and "Could not load the cases." (RepositoryPage), "Could not load the case." and "Could not load the history." (CasePage). Breadcrumb links inside `app-content` are not checked either.
**Failure mode:** An alert or button that is missed in the retrofit, or added later, stays unstyled and every case still passes.
**Fix:** In each page case, replace the lists with checks over all elements of the render: `every button has btn or btn-primary, and only the AC4 primary list has btn-primary`; `every role="alert" except the six field messages has alert`; `every role="status" has status-message`; `every a inside app-content except case-add has link`; `every input, textarea and select has input`. Add the load-failure renders as rows (see F7).

### F7 [Major] [Pattern] TC-012, 013 and 016: states that cannot exist together in one render
**Problem:** Each case asserts the "Loading…" status, which only shows before the data arrives, together with elements that need the data (`project-link`, `case-delete`, the drag status), all under one When (TP §6.3: one condition, minimal Given). As written, the Then cannot hold.
**Fix:** Make each one a parameterised table, one render per row. For example, TC-012 rows: `pending → the role="status" has status-message` · `loaded, form saved invalid → …field-error…` · `complete answers 500 → project-complete-alert has alert` · `projects query fails → its alert has alert`. Do the same for TC-013 (pending, loaded, keyboard move, sections fail, cases fail) and TC-016 (pending, loaded with dialog, delete 500, case fails, history fails).

### F8 [Major] [Execution] TC-028 and TC-013: `section-drop-position` only shows during a keyboard move
**Problem:** In `RepositoryPage.tsx` the message is rendered only for a keyboard move: `status = keyboard && byId.get(keyboard.id)`. Space on a focused row starts the move. A mouse drag only sets `dragging`. So TC-028's held mouse drag never shows the message, and Claude in Chrome cannot hold a mouse button in any case. TC-013's Given "a drag of 'A' started" has the same problem. AC6's wording "shown while a section is dragged" is misleading; that is a finding for the author to fix in the requirement.
**Fix (TC-028 steps):** `1. Open /projects/{{project_id}}` · `2. Focus the first section-row ('A') (Tab to it, or run document.querySelector('[data-testid=section-row]').focus()) and press Space`, then check that `section-drop-position` is visible with the text "Moving A" · `3. Read the computed color; press Escape`, expecting `rgb(27, 58, 87)` and the message gone. In TC-013's Given, change "a drag of 'A' started" to "Space pressed on the focused row 'A'". Author: in AC6, write "(shown while a section is moved with the keyboard)".
**TC-024:** this one is feasible. `SignInPage.tsx` calls the global `fetch('/api/auth/login', …)` when the form is submitted, so a patch made after the page loads takes effect. Keep it.

### F9 [Major] [Execution] TC-023 to TC-030: sign-in and data set-up are not written as steps
**Problem:**
- "Sign in as PER-001", "the seeded admin password", `<id>`, `<project_id>` and "created through the API" have no `do` steps.
- TC-023 hard-codes `admin@example.com`, while the REQ-041 browser-run cases use `{{PER-001.email}}`.
- TC-027 to TC-030 need a project, sections, a case and a completed project, but nothing tells the agent how to create them.
**Fix:**
- Start each case with a literal sign-in step, as in REQ-041: fill `signin-email` `{{PER-00n.email}}` and `signin-password` `{{PER-00n.password}}`, click `signin-submit`, check that `side-nav` is visible.
- Add a "Setup" step that names the API calls and the values to capture, for example `as PER-001: POST /api/v2/add_project {name:"REQ-043 colours"} → {{project_id}}; POST /api/v2/add_section/{{project_id}} {name:"A"}, {name:"B"}; POST /api/v2/add_case/{{section_id}} {title:"Colour case"} → {{case_id}}`, plus the complete-project call for TC-029 and TC-030 (bindings §9 harness).
- Use `{{…}}` in every path.

## Minor
- **M1** TC-003 and TC-004 have no case for the allowed values `currentColor` and `inherit`, or for the hex upper boundary. Add the rows `a { color: currentColor; }` and `a { color: inherit; }` to TC-003 (expected: no report), and `#aabbccdde` (9 digits, no report) to TC-004.
- **M2** TC-017 renders ForbiddenPage as PER-001, but an Admin is never forbidden. Make the ForbiddenPage row PER-004.
- **M3** TC-007's Then requires "the two token names", which AC3 does not ask for. Change it to "each row fails, naming the file and line".
- **M4** TC-002's Then says "the line of the literal", which is not exact. Put each input on line 2 and expect line 2, as in TC-001.
- **M5** In coverage.md, the *Tooling* item is out of date: the working copy of `schemas/test-case.schema.json` and `scripts/ready-check.mjs` already exempts `automation: "browser-run"` from `journey`. Change the item to "exempted in the working tree; commit with these cases". Also in TC-022, the "transparent or" alternative accepts a `.field-error` that has no background, while TC-009 requires one. Either expect `background-color rgb(255, 255, 255)` or drop the background line (AC6 asks only for `color`).

## Test-design notes
Layers are right: AC1 and AC3 to AC5 are L1, AC2 and the new TC-031 are L2, and AC6 and the AC7 browser part are browser-run. Pairwise does not apply (file type and context depend on each other; AC4 to AC7 have one parameter). That holds. The 10 browser-run cases are each named by an AC and come under the Epic E deviation. They still need bindings §7 approval at sign-off.

## What is solid
- TC-018 tests SaveAlert once instead of on every page (TP §2.6).
- The L1 and browser checks do not overlap: L1 covers class, attribute and props, and the browser covers only computed colour.
- TC-020 tests the no-badge case.
- Each AC6 computed value matches the AC text exactly.
