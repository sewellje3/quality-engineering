# Adversarial review — REQ-023 Run reporting — round 2 (delta)
Verdict: **READY** — 0 Blocker · 0 Major · 2 Minor · risk 2×2 = 4 (medium); TP tier **Standard** (2-way)

READY covers the text only. Sign-off still needs the owner to confirm the six Major assumptions in the ticket.

## Previous findings
- F1 resolved (AC2, owner decision). Not adding column headers is accepted, see F13.
- F2 resolved (AC3) · F3 resolved (AC5; re-import out of scope, effect stated) · F4 resolved (AC4, AC5)
- F5 resolved (AC6, AC7, REQ-030.AC1) · F6 resolved (AC8)
- F7 resolved (*Run*, AC9, AC10). The REQ-021-TC-022 edit and the new REQ-021 sign-off are still to do, listed as a follow-up.
- F8 resolved (AC1) · F9 resolved (*Figures*) · F10, F11, F12 resolved
- Rejected suggestion (REQ-031 ignoring "Untested" and "Retest"): accepted; it was out of scope.

## Findings
### F13 [Minor] [NFR] AC2 — new cells in the Runs table
The built Runs page is a table with a header per column; two cells without one leave screen readers no column name (NFR-2). The texts name themselves, so this does not block. Fix: add to AC2 "Where the rows are a table, the new columns have the headers "Pass rate" and "Complete"."

### F14 [Minor] [Clarity] AC10 — "one run of 5,000 tests"
The data is not described: 5,000 Untested tests skip the latest-result lookup, and 10,000-character comments make a 50 MB file. Fix: "…5,000 tests, each with two results whose comments are 100 characters…".

## Test-design notes (changes only)
- *Figures* boundaries (L1): 1/201 → 1%, 1/200 → 1%, 3/200 → 2%, 199/200 → 99%, 4,999/5,000 → 99%, 0/n → 0%, n/n → 100%, 0/0 → 0%.
- CSV first character: `=`, `+`, `-`, `@`, tab, CR each once, plus one with a comma (apostrophe, then quoting).
- AC9 (L3): counts from `add_run`, `close_run`, `get_run` and `get_runs` after Failed then Passed on one test.
- Pairwise unchanged: role × run state × format, 2-way.

## What is solid
Latest result by highest `id`, the export as of one moment, and the Run page's figures matching its rows.
