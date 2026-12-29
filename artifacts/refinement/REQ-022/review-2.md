# Adversarial review — REQ-022 Recording results — round 2 (delta)
Verdict: **NOT READY** — 0 Blocker · 2 Major · 3 Minor · risk 3×3 = 9 (high)

## Previous findings
- F1 partly resolved: "none" for `custom_step_results` is ambiguous (G2)
- F2 resolved · F3 resolved · F5 resolved · F6 resolved (load gaps in G3) · F7 resolved · F9 resolved
- F4 resolved in the text; its values wait for the owner (Q1)
- F8 resolved (one new gap, G5) · F10, F11, F12 resolved

## Findings
### G1 [Major] [Consistency] AC13, AC14 — two new pages break a signed-off case
**Problem:** REQ-042-TC-021 pins the exact table of `PAGE_ROUTES` and `PAGE_TITLES` entries, without `/tests/:test_id` or `/tests/:test_id/execute`. REQ-022 has no AC that adds the routes (REQ-021.AC13 had one).
**Failure mode:** the build turns a signed-off case red, and the developer edits it without approval.
**Fix:** add "AC17 `PAGE_ROUTES` holds `/tests/:test_id` and `/tests/:test_id/execute`, with the titles, breadcrumbs and active item of EPIC-C *Page titles and navigation*." Add both rows to REQ-042-TC-021 and renew the REQ-042 sign-off (Q2).

### G2 [Major] [Inputs] AC11 — null, `[]` and omitted `custom_step_results`
**Quote:** "Absent, null or empty means none" (fields table preamble); "not a list of the snapshot's step count → 'Step results must have one entry per step.'"
**Problem:** the preamble covers the fields of a result, but this field is not in the table. For a 5-step test, null and `[]` are "none" by one rule and an error by the other. For a Text test, null may be refused or accepted. Nor is it said what the panel sends when no step is set.
**Failure mode:** a client that echoes the API's own null gets a 400; the Test page shows five "-" lines or none for the same input.
**Fix:** AC11 add: "Absent or null means none, on any template, and is stored as null. Any other value on a Text test is refused; on a Steps test `[]` is valid only with 0 steps. The panel always sends the full list for a Steps test, with null for a step with no status."

### Minor
- G3 [Errors] AC13 names only the test and its results as load failures, but the page also needs the run and project (title, closed, completed). Add: "If the test, its run, its project or its results fail to load: ..., and no `result-add`."
- G4 [Consistency] No role classes, unlike REQ-021.AC14. Add to AC16: "`result-add` and `result-save` are `btn-primary`, `result-pass-next` is `btn`, and `result-<field>-error` is `field-error` (REQ-043.AC4)."
- G5 [Errors] REQ-132.AC4 does not bound a batch, and 10,000-character comments can pass the 1 MB body limit. Add: "each batch stays under the 1 MB body limit."

## Questions for a human
- **Q1** Confirm the nine open assumptions in the ticket? **Rec: confirm all.** They set limits and texts, make the tester's status pick stick, disable Pass & Next on a non-Passed pick, keep steps status-only, map colours, refuse repeated cases in bulk, set the REQ-132 rules, and keep one story.
- **Q2** Approve adding the two test pages to the signed-off case REQ-042-TC-021? **Rec: yes.** The alternative is to hold the pages back, which blocks this story.

## Test-design notes (changes only)
- `custom_step_results`: absent · null · `[]` · full · count ±1 · bad entry, by Text / 0 steps / n steps.
- Pass & Next enabled: overall (none · Passed · other) × steps (none · some Passed · any other): 9 rows, exhaustive, component test.
- AC2 default: L1 table; include some Passed (none chosen), some Passed with one Retest (Retest), all Passed (Passed).
