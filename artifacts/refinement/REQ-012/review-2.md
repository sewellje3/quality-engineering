# Adversarial review — REQ-012 Test cases — round 2 (delta)
Verdict: **NOT READY** — 0 Blocker · 2 Major · 5 Minor · risk 3×2 = 6 (High: `delete_case`, AC8/AC9 permissions → 3-way)

## Previous findings
- F1 resolved, except the estimate response form (N1) · F2 resolved · F3 resolved, except list paging (N2) · F4 resolved · F5 resolved (Viewer wording, M5) · F6 resolved · F7 resolved · F8 resolved · M1–M4 resolved.
- Outside REQ-012: epic *Routes* (`get_history_for_case`), *Names* (titles not unique), REQ-030 list and REQ-010.AC6 → AC13 cite all match the decisions (Q4, Q9).

## Findings
### N1 [Major] [Parity] AC10 + Assumption 2 — estimate goes in as a string and comes back as seconds
**Quote:** AC10 "estimate (seconds or null)"; AC5 "anything else, also a non-string → "Estimate must look like…"".
**Problem:** Q1 A chose TestRail names, and TestRail's `get_case` returns `estimate` as the string ("1h 30m"). Here a client that reads a case and sends it back (`get_case` → `update_case`) gets a 400, because 5400 is a non-string. The same split appears in history: AC7 does not say whether estimate `old`/`new` are seconds or strings.
**Failure mode:** read-modify-write clients (REQ-003 API users, a future import) break on every case that has an estimate.
**Fix (recommended):** `estimate (the normalised string, e.g. "1h 30m", or null)` in AC10 and AC7; storage in seconds stays an internal detail. Alternative: also accept an integer of seconds on input.
**Human question:** Q11.

### N2 [Major] [Errors/NFR] AC11 — the case list with more than 250 cases
**Quote:** AC11 "one `case-row` per case"; AC10 `get_cases` "returns `{ offset, limit, size, _links, cases }` (REQ-030.AC3)", limit ≤ 250.
**Problem:** A section can hold more than 250 cases (NFR-1 uses 5,000). The UI is not told whether it pages through `get_cases`, so one call shows only the first page and says nothing about the rest.
**Failure mode:** case 251 is never shown, and the defect is invisible in small test data.
**Fix:** `The list shows every case of the section: the UI fetches get_cases in pages of 250 until _links.next is null` (or a visible pager with its testids). A 251-case boundary case at L3/L1 follows.

## Minor (fix without a new round)
- M5 AC9 says an editor URL in a completed project shows the read-only alert "for any role", but AC14 and REQ-002 *Restricted pages* give a Viewer the forbidden page first. Fix: "…shows Tester, Lead and Admin no form, only the *Read-only* alert; Viewer gets the forbidden page (AC14)."
- M6 AC14 `/projects/:project_id/cases/new?section_id=<id>` has no rule for a missing `section_id`, or a section that belongs to another project. Fix: add "a missing `section_id`, or one not in that project, shows "Not found"."
- M7 AC5 estimate: say whether a lower unit may be 60 or more beside a higher unit ("1h 60m", "1m 90s"). Fix (consistent with "90m" valid): "allowed and normalised ("1h 60m" → "2h")". Boundaries: "1000h" and "3600000s" are valid; "1000h 1s" is not.
- M8 AC5/AC10 order: place "Template can not be changed here." in it (suggest: after the extra-field check, before title). Name the step error testids, e.g. `case-step-content-error` in the `step-row` and `case-steps-error` for the 100-step and other-template errors.
- M9 AC7 UI shows "<field>: <old> → <new>" with API names and integer IDs ("priority_id: 2 → 3"). Fix: show the Fields label and value label ("Priority: Medium → High"); the API keeps names and IDs. The oracle is unchanged in shape.

## Assumptions (ticket, unticked)
| # | Assumption | View |
|---|---|---|
| 1 | Integer IDs for template, type, automation | **Accept.** Template 1/2 matches TestRail; this type list differs from TestRail's anyway, so the fixed table is the oracle. |
| 2 | Estimate string in, seconds out | **Change** (N1): return the normalised string. |
| 3 | `update_case` template change → 400 until REQ-014 | **Accept**, with a note: the L3 case that asserts this 400 for Steps→Text has to be retired when REQ-014 ships (retiring needs a human, bindings §7). Record it in REQ-014's ticket now. Text→Steps keeps the 400 (out of scope there). |
| 4 | List shows direct cases; `?section_id`; first section by default | **Accept** (REQ-013.AC1's "incl. children" is a filter, not this list). Add N2's paging. |
| 5 | Refs normalisation; 10,000-character text limits | **Accept.** |
| 6 | Estimate: no leading zeros, "90m" valid, 1000h max, first failing check only | **Accept**, plus M7. |
| 7 | Author-written messages | **Accept.** |
| 8 | A no-change update: 200, no history, `updated_on` unchanged, last activity set | **Accept.** It follows REQ-010.AC6 "each case update". |
| 9 | Completed project: editor URL shows only `readonly-alert` | **Accept**, with M5's Viewer wording. |
| 10 | History display; Cancel targets; return after delete; `case-delete-alert` | **Accept**, with M9 labels. |

## Questions for a human
- **Q11 [Major]** What does the API return for `estimate`? A: the normalised string ("1h 30m"), as TestRail does, so a read-then-write round trip works · B: integer seconds (as written) · C: B, and also accept integer seconds on input. Recommended: **A**.

## Test-design notes (changes only)
- **Estimate:**
  - Valid: "1000h", "3600000s", "90m" (→ "1h 30m"), "1h 60m" (per M7).
  - Invalid: "1000h 1s", "05m", "0m", "1h30m", "30m 1h", "30", "1.5h", a non-string value.
  - All of these are L1 table rows, plus one L3 row per message.
- **Check order:** one L3 case per adjacent pair: extra field before title, title before template, …, AC5 before read-only, and role before everything.
- **History (L3):**
  - Create adds one entry whose changes include the defaults.
  - A no-change update adds no entry, leaves `updated_on` unchanged and sets last activity (AC13).
  - A refused request adds no entry.
  - Steps are recorded as one field.
- **Paging (N2):** a section with 251 cases shows 251 rows. Test it at L3 with the UI fetch logic at L1, not at L4.
- **Carried TC-030:**
  - Change its refs to add REQ-012.AC13.
  - Split its When into add, update and delete, or make it a parameterized table (TP §6.3).
  - Add a no-change update row.
- **Unchanged:** the pairwise models from round 1. The valid-create constraint now reads: `custom_steps`/`custom_expected` only with `template_id` 1, and `custom_steps_separated` only with 2.

## What is solid
Every round-1 finding is closed with exact text: messages, testids, routes, order of checks and history shape. AC12 and AC13 give clear oracles for delete and last activity, and the Viewer rules (AC8, AC14) follow REQ-002.
