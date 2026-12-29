# Adversarial review — REQ-023 Run reporting — round 1
Verdict: **NOT READY** — 3 Blocker · 6 Major · 3 Minor · risk 2×3 = 6 (high); TP tier **Standard** (2-way)

## Findings

### F1 [Blocker] [Clarity] AC2 — "Project overview shows active runs"
**Problem:** no such page exists. The EPIC-C route table says "figures on Run and Runs", and the Runs page also lists closed runs (REQ-021.AC11), which "active" excludes.
**Failure mode:** a new page is built, or figures go missing on closed rows with no test able to say which is right.
**Fix (Q1 A):** `- AC2 On the Runs page every run-row, open or closed, also shows the pass rate ("<n>%", run-pass-rate) and % complete ("<n>%", run-complete), under the column headers "Pass rate" and "Complete". Order, badge and empty state stay as in REQ-021.AC11.`

### F2 [Blocker] [Outputs] AC3 — "Export run results"
**Problem:** "results" is undefined: the latest per test, or the whole append-only history? No columns, order, or treatment of an untested test.
**Failure mode:** a test Failed then Passed appears once or twice; consumers count differently from the Run page.
**Fix (Q2 A):** `- AC3 CSV has a header and one row per test in EPIC-C *Test* order: case_id ("C<id>"), title, section, status (label), comment, elapsed, defects, version, tested_by, tested_on. The result fields come from the test's latest result (highest id) and are empty for a test with none. tested_on is UTC, YYYY-MM-DDTHH:mm:ssZ. Title and section are the snapshot's. Step results are not exported.`

### F3 [Blocker] [Consistency] AC3 — "JUnit XML"
**Problem:** JUnit has no Blocked, Retest or Untested. REQ-031.AC1 reads skipped as **Blocked**.
**Failure mode:** Untested exported with no child element reads as passed in CI; exported as skipped and re-imported it becomes Blocked.
**Fix (Q3 A):** `- AC4 JUnit: one <testsuites> with one <testsuite name="<run name>">, and one <testcase name="C<case_id> <title>" classname="<section_name>" time="<elapsed in seconds, 0 when none>"> per test in *Test* order. Passed has no child; Failed has <failure message="<comment>"/>; Blocked has <skipped message="<comment>"/>; Retest and Untested have <skipped message="Retest"/> and <skipped message="Untested"/>. The suite has tests, failures, errors="0", skipped and time (the sum). Importing an exported file into a run is out of scope.`

### F4 [Major] [Errors] AC3 — cell and text content
**Problem:** titles, comments and names are free text: commas, quotes, line breaks, `=HYPERLINK(...)`, non-ASCII, and control characters that XML 1.0 forbids.
**Failure mode:** formula execution in Excel; broken rows; mojibake; an XML file no parser opens because one comment holds U+0008.
**Fix (Q4 A):** `- AC5 CSV is UTF-8 with a byte order mark, comma separated, CRLF row ends, and quoted per RFC 4180. A cell whose first character is =, +, -, @, tab or CR gets a leading apostrophe. XML is UTF-8 with a declaration; markup characters are escaped, line breaks in attributes are written as &#10;, and a character not allowed in XML 1.0 is replaced by U+FFFD.`

### F5 [Major] [Parity] AC3 — `export_run` contract and UI
**Problem:** no format errors, headers, filename, control or failure text. REQ-030.AC1 says "JSON in/out".
**Failure mode:** `format=xml` silently returns CSV; a plain link shows raw JSON on a 401 or 400 instead of the REQ-009 flow.
**Fix:** `- AC6 GET export_run/{run_id}?format=csv|junit returns 200 with Content-Type "text/csv; charset=utf-8" or "application/xml; charset=utf-8" and Content-Disposition: attachment; filename="run-<run_id>.csv" or "run-<run_id>.xml". Errors in order: run ID (EPIC-C *Run and test IDs*); format missing, repeated or any other value (case-sensitive) → 400 "Field :format must be csv or junit.". The Run page has the buttons "Export CSV" (run-export-csv) and "Export JUnit" (run-export-junit), class btn. They fetch the file as a data request (REQ-009.AC7) and save it under that name; both are disabled while one is pending. A 403 shows forbidden-alert; any status other than 200, 401 or 403, or a network error, shows "Could not export the run." (role="alert", run-export-alert).`
Also except `export_run` success bodies from REQ-030.AC1.

### F6 [Major] [Roles] No permission or state AC
**Problem:** export is `view` in REQ-002, but the REQ has no permission AC. Closed runs and completed projects are not mentioned, though J5 is "close a run and read its report".
**Failure mode:** Export is hidden with the write controls on a closed run, exactly when the report is wanted.
**Fix:** `- AC7 Every role sees the figures and both export buttons and can call export_run (REQ-002 view), on an open run, a closed run and in a completed project. Export changes nothing, last_activity_on included.`

### F7 [Major] [Data] AC1, AC2 — where the figures come from
**Problem:** `get_runs` and `get_run` carry no counts (EPIC-C *Run*), so the Runs page would fetch every test of every run. Nothing says when figures refresh.
**Failure mode:** 20 runs × 5,000 tests = 400 requests to open Runs; or the bar disagrees with the rows below it.
**Fix:** `- AC8 A run in every run response also has passed_count, blocked_count, untested_count, retest_count and failed_count (integers, their sum is the number of tests). The Runs page computes its figures from them with the *Figures* function; the Run page computes its own from the tests it has loaded, so they match its rows. Both pages read again each time they are opened. With 5,000 tests in a run, each get_runs page and each export_run is answered in under 1 s (server time only).`
Add the five fields to EPIC-C *Run*. **Side effect:** signed-off case REQ-021-TC-022 expects "exactly" the current fields; changing it needs a human sign-off (Q7).

### F8 [Major] [Clarity] AC1 — "counts and percentages per status and a progress bar"
**Problem:** the bar's meaning, text, order and colours are not stated. Segments by status collide: Blocked and Retest share `warning` (REQ-022.AC16) and Untested has no colour.
**Failure mode:** a colour-only bar breaks EPIC-E *Status is never colour alone* and NFR-2; no oracle for its width.
**Fix (Q5 A):** `- AC1 Above the tests the Run page shows run-figures: for each status, in the order Passed, Failed, Blocked, Retest, Untested, "<label> <count> (<n>%)" (run-count-passed … run-count-untested, zero included), then "Pass rate <n>%" (run-pass-rate) and "<n>% complete" (run-complete). The bar (run-progress, role="progressbar", aria-label "Run progress", aria-valuemin 0, aria-valuemax 100, aria-valuenow = % complete) is one fill of that width, --color-accent on --color-nav-bg. While tests load or after a load failure (REQ-021.AC12) no figure is shown.`

### F9 [Major] [Clarity] EPIC-C *Figures* — "rounded half up on its own"
**Problem:** the rounding is still an unconfirmed epic assumption, and 4,999 Passed of 5,000 gives "100%".
**Failure mode:** the Runs page shows a 100% pass rate for a run with a failure, and a run shows 100% complete with a test left.
**Fix (Q6 B), intro:** `…rounded half up, except that a figure is 100% only when it is exactly 100 and 0% only when it is exactly 0: from 99.5 to under 100 shows 99%, and above 0 but under 0.5 shows 1%.`

### Minor
- **F10 [TP]** No actor or value line. Add: "Every role (PER-001 to PER-004) reads a run's progress and exports it."
- **F11 [Consistency]** The epic says a run with no tests gives 0%, but REQ-021.AC3 makes that impossible. Say it is an L1-only guard of the function.
- **F12 [Consistency]** Add an *Out of scope* line: charts, a run summary across projects, scheduled or PDF export, step results in exports, re-import of an export.

## Test-design notes
| AC | Persona | Layer |
|---|---|---|
| Figures function, CSV and JUnit writers, escaping | PER-003 | L1 |
| JUnit output parsed by a real XML parser | PER-003 | L2 |
| Run counts, `export_run` contract, roles, states | PER-001 to PER-004 | L3 |
| Run and Runs page, export failure | PER-004, PER-002 | L1 component |
| Close a run, read figures, export | PER-002 | L4, J5, one case |

| Parameter | Classes | Boundaries |
|---|---|---|
| status mix | all one status · mixed · one test | 1/200, 1/201, 199/200, 4,999/5,000, 0 tests |
| latest result | none · one · several (Failed then Passed) | highest id wins |
| format | csv · junit · missing, empty, `CSV`, `xml`, repeated (invalid) | — |
| cell text | plain · comma, quote, line break · formula start · non-ASCII · XML-forbidden character | comment 10,000 characters |
| elapsed | none · set | 1000h |
| run state | open · closed · closed in a completed project | — |
| role | four roles | — |

Pairwise: yes, 2-way, role × run state × format (constraint: a completed project has no open run). Text classes are one-parameter cases.

## Out-of-scope suggestions
- REQ-031: let `import_junit` ignore a skipped message of "Untested" or "Retest", so an exported file can be re-imported safely.

## What is solid
Formulas, the active-run definition, the `view` action, the route and one pure function are settled in EPIC-C; the dependencies are right.
