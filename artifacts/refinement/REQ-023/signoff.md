# REQ-023 Run reporting: sign-off

Requirement review: READY (round 2). Case review: 2 Major and 4 Minor, all fixed (not re-reviewed).

## You are approving
- The requirement and its 29 cases, including one new L4 case (TC-029, existing journey J5).
- The six assumptions below.
- A new sign-off of REQ-021: REQ-021-TC-022 gained the five status counts; its requirement text is unchanged.
- No new persona, new journey or retired case. TC-018 and TC-021 are high risk (permissions).

## Assumptions to confirm
1. Run page figures (AC1) are texts "<label> <count> (<n>%)" in the order Passed, Failed, Blocked, Retest, Untested, above the tests, not badges; the bar is accent on the side-nav blue. The Runs page shows the same two texts in each row, under the column headers "Pass rate" and "Complete" where the rows are a table (AC2).
1. CSV columns and formats (AC3, AC4): the ten headers; `tested_by` is the author's name (no email); `tested_on` is UTC ISO 8601; `elapsed` as stored; comments of Passed and Retest results are included in CSV; UTF-8 with BOM, CRLF. Tab and CR are escaped as well as the owner's =, +, -, @.
1. JUnit layout (AC5): one suite named after the run, `classname` = section name, `time` in seconds; comments of Passed and Retest results are not in the JUnit file; characters XML 1.0 forbids become U+FFFD.
1. export contract (AC6, AC7): filenames `run-<run_id>.csv`/`.xml`; "Field :format must be csv or junit." (case-sensitive; repeated refused; other query parameters ignored); buttons "Export CSV" and "Export JUnit" on the Run page only; "Could not export the run.".
1. speed (AC10) is server time under 1 s for one run of 5,000 tests, each with two results with 100-character comments; a Runs page with many large runs and browser drawing time are not measured.
1. REQ-023 stays one story with 10 ACs (above the author skill's guide of about 8); no split into figures and export.

## Requirement
### REQ-023 Run reporting
Every role (PER-001 to PER-004) reads a run's progress and exports its results, to report on the run.
Shared rules: EPIC-C intro *Run*, *Test*, *Run and test IDs*, *Statuses*, *Figures* and *Routes and
pages*.
- AC1 Above the tests, the Run page shows `run-figures`: for each status, in the order Passed, Failed,
  Blocked, Retest, Untested, the text "<label> <count> (<n>%)" (`run-count-passed`,
  `run-count-failed`, `run-count-blocked`, `run-count-retest`, `run-count-untested`; a status with no
  test is shown with 0), then "Pass rate <n>%" (`run-pass-rate`), "<n>% complete" (`run-complete`) and
  one single-colour progress bar (`run-progress`, `role="progressbar"`, `aria-label="Run progress"`,
  `aria-valuemin` 0, `aria-valuemax` 100, `aria-valuenow` = % complete). Its fill
  (`run-progress-fill`, `--color-accent` on a `--color-nav-bg` track) is % complete wide. The figures
  are plain text, not the badges of REQ-022.AC16. They are computed from the tests the page has
  loaded, so they match its rows. While the run or its tests are loading, or after either fails to
  load (REQ-021.AC12), no figure and no bar is shown.
- AC2 On the Runs page every `run-row`, open or closed, also shows "Pass rate <n>%" (`run-pass-rate`)
  and "<n>% complete" (`run-complete`), computed from the run's status counts (*Run*). Where the rows are a
  table, the two new columns have the headers "Pass rate" and "Complete". Order, badge and empty state
  stay as in REQ-021.AC11.
- AC3 The CSV export has this header row and then one row per test of the run, Untested tests
  included, in *Test* order:
  `case_id,title,section,status,comment,elapsed,defects,version,tested_by,tested_on`. `case_id` is
  "C<id>"; `title` and `section` are the snapshot's `title` and `section_name`; `status` is the status
  label. The other six columns come from the test's latest result (highest `id`) and are empty for a
  test with none, and where the result has none: `comment`, `elapsed` (as stored, for example
  `1h 30m`), `defects`, `version`, `tested_by` (the author's name) and `tested_on` (UTC,
  `YYYY-MM-DDTHH:mm:ssZ`). Earlier results and step results are not exported.
- AC4 The CSV file is UTF-8 with a byte order mark, comma separated, and every row, the last
  included, ends with CRLF. A cell is quoted only when it contains a comma, a double quote, CR or LF,
  and a double quote inside it is doubled (RFC 4180). A cell whose text starts with `=`, `+`, `-`, `@`,
  tab or CR gets a leading apostrophe (`'`) before quoting.
- AC5 The JUnit export is one `<testsuites>` holding one `<testsuite name="<run name>">`, with one
  `<testcase name="C<case_id> <title>" classname="<section_name>" time="<seconds>">` per test in *Test*
  order. `time` is the latest result's `elapsed` in whole seconds (`1m 30s` → 90), 0 when there is none.
  By latest status a testcase has: Passed, no child; Failed, `<failure message="<comment>"/>`; Blocked,
  `<skipped message="<comment>"/>`; Retest, `<skipped message="Retest"/>`; Untested,
  `<skipped message="Untested"/>`. The `testsuite` also has `tests` (the number of testcases),
  `failures` (Failed), `errors="0"`, `skipped` (Blocked, Retest and Untested together) and `time` (the
  sum of the testcase times). The file is UTF-8 with an XML declaration; markup characters are
  escaped; a tab, LF or CR in an attribute is written as `&#9;`, `&#10;` or `&#13;`; a character that XML
  1.0 does not allow is replaced by U+FFFD.
- AC6 `GET /api/v2/export_run/{run_id}?format=csv` or `junit` returns **200** with the whole file (no
  paging), `Content-Type` `text/csv; charset=utf-8` or `application/xml; charset=utf-8`, and
  `Content-Disposition: attachment; filename="run-<run_id>.csv"` or `filename="run-<run_id>.xml"`. The
  file shows the run's tests and their results as of one moment. After the REQ-002 authentication and
  role checks, errors are **400** `{ "error": "<message>" }`, in this order: the run ID (*Run and test
  IDs*); `format` missing, sent more than once or any other value (case-sensitive) → "Field :format
  must be csv or junit.". Other query parameters are ignored.
- AC7 Once the run has loaded, the Run page has the buttons "Export CSV" (`run-export-csv`) and
  "Export JUnit" (`run-export-junit`), class `btn`. A click fetches the AC6 file as a data request (a
  **401** follows REQ-009.AC7) and saves it under the AC6 filename; both buttons are disabled while an
  export is pending. A **403** shows `forbidden-alert`; any status other than 200, 401 or 403, or a
  network error, saves no file and shows "Could not export the run." (`role="alert"`,
  `run-export-alert`). Starting another export removes the alert.
- AC8 Every role, Viewer included, sees the figures and both export buttons and calls `export_run`
  (REQ-002 `view`), on an open run, on a closed run and in a completed project. An export changes
  nothing, `last_activity_on` included.
- AC9 Every response that returns a run also has its status counts (*Run*), which include every
  result recorded before the request. The Run and Runs pages request their data again each time they
  are opened.
- AC10 In a project with one run of 5,000 tests, each test with two results whose comments are 100
  characters long, `get_runs`, `get_run` and `export_run` (each format) are each answered in under 1 s
  (NFR-1, server time only; the browser's drawing time is not measured).
- Depends on: REQ-021, REQ-022, REQ-009 (401 on a data request) · Out of scope: an Overview page,
  charts, a summary across runs or projects, scheduled or PDF export, step results and result history
  in an export, importing an exported file back (`import_junit` would record its skipped tests as
  Blocked).


Shared rule changes (EPIC-C intro, REQ-030.AC1): `git diff -- requirements/`.

## Cases
The L1 to L3 cases are what the developer writes first, as failing tests.

| Key | Title | Persona | Layer | Technique |
|---|---|---|---|---|
| REQ-023-TC-001 | A percentage is whole, rounded half up, and never a false 100% or 0% | PER-003 | L1 | Boundary |
| REQ-023-TC-002 | Pass rate counts Passed only; % complete counts Passed, Failed and Blocked | PER-003 | L1 | Decision table |
| REQ-023-TC-003 | The CSV has the ten columns, one row per test, and empty cells where there is no value | PER-003 | L1 | Equivalence |
| REQ-023-TC-004 | CSV cells are quoted only when needed, and a formula start gets an apostrophe | PER-003 | L1 | Equivalence, Error guessing |
| REQ-023-TC-005 | Each status has its JUnit form | PER-003 | L1 | Decision table |
| REQ-023-TC-006 | The JUnit suite carries the run name and the totals | PER-003 | L1 | Equivalence |
| REQ-023-TC-007 | Line breaks, tabs and characters XML forbids are made safe in the JUnit file | PER-003 | L1 | Error guessing, Equivalence |
| REQ-023-TC-008 | An XML parser reads back the exact names and comments of a JUnit export | PER-003 | L2 | Error guessing |
| REQ-023-TC-009 | The Run page shows the count and percentage of each status, the pass rate and the progress bar | PER-004 | L1 | Equivalence, Boundary |
| REQ-023-TC-010 | The progress bar is one accent fill on a nav-background track | PER-003 | L1 | Single |
| REQ-023-TC-011 | No figure or bar is shown while the run or its tests load, or after either fails | PER-004 | L1 | Decision table |
| REQ-023-TC-012 | Every row of the Runs page, open or closed, shows its pass rate and % complete | PER-004 | L1 | Equivalence |
| REQ-023-TC-013 | An export button fetches the file and saves it under its name | PER-004 | L1 | Equivalence |
| REQ-023-TC-014 | Both export buttons are disabled while an export is pending | PER-004 | L1 | State transition, Error guessing |
| REQ-023-TC-015 | A failed export saves no file and says why | PER-004 | L1 | Decision table |
| REQ-023-TC-016 | Starting another export removes the alert of the last one | PER-004 | L1 | State transition |
| REQ-023-TC-017 | An export refused with 401 goes to Sign in | PER-004 | L1 | Equivalence |
| REQ-023-TC-018 | Every role sees the figures and both export buttons in every run state | PER-004 | L1 | Permission matrix, Decision table |
| REQ-023-TC-019 | The export buttons appear once the run has loaded | PER-004 | L1 | State transition |
| REQ-023-TC-020 | The Run and Runs pages read their data again each time they are opened | PER-003 | L1 | State transition, Error guessing |
| REQ-023-TC-021 | Every role exports a run in both formats, in every state | PER-004 | L3 | Pairwise, Permission matrix |
| REQ-023-TC-022 | An export has the snapshot and the latest result of each test, in run order | PER-004 | L3 | Equivalence, State transition |
| REQ-023-TC-023 | export_run checks the run ID, then the format | PER-004 | L3 | Equivalence, Decision table |
| REQ-023-TC-024 | export_run ignores other query parameters and never pages | PER-004 | L3 | Boundary, Error guessing |
| REQ-023-TC-025 | An export changes nothing | PER-002 | L3 | Error guessing |
| REQ-023-TC-026 | Run responses count each test by its latest status | PER-003 | L3 | State transition, Equivalence |
| REQ-023-TC-027 | An export shows the whole run as of one moment | PER-003 | L3 | Error guessing |
| REQ-023-TC-028 | With 5,000 tests the run data and both exports are answered within 1 s (NFR-1) | PER-002 | L3 | Boundary |
| REQ-023-TC-029 | Lead closes a run and reads its report (journey J5) | PER-002 | L4 | Single |

## Coverage
# REQ-023 Run reporting: test case coverage

Cases: [REQ-023.cases.json](REQ-023.cases.json), generated 2026-12-29 from the requirement after review-2 (F13 and F14 applied); updated for review-cases-1 (C1 to C6).
29 cases, all `draft` and `planned`. Short numbers are REQ-023 keys.

## AC → cases
| AC | L1 | L2 | L3 | L4 |
|---|---|---|---|---|
| AC1 Run page figures and bar | 001, 002, 009, 010, 011 | | | 029 |
| AC2 Runs page figures | 001, 002, 012 | | 026 | |
| AC3 CSV content | 003 | | 022 | |
| AC4 CSV encoding, quoting, formula escape | 003, 004 | | | |
| AC5 JUnit | 005, 006, 007 | 008 | 022 | |
| AC6 `export_run` contract | | | 021, 023, 024, 027 | |
| AC7 export buttons | 013 to 017, 019 | | | 029 |
| AC8 every role and state, changes nothing | 018 | | 021, 025 | 029 |
| AC9 counts and freshness | 020 | | 026; REQ-021-TC-022 (`add_run`, `get_run`) | |
| AC10 speed | | | 028 | |

## Layer split
L1 19 · L2 1 · L3 8 · L4 1: pyramid-shaped.

## Techniques and pairwise
- **TC-021** export: role (4) × state (3) × format (2). High (permissions), all 24 rows. No row is refused: every role has `view`.
- TC-018 (role × state, 12 rows) is a complete table of two parameters, High as in REQ-022-TC-033. Everything else is Standard.
- CSV and JUnit text classes (TC-004, 007) are one parameter each, so they are equivalence rows.
- The rest use Boundary, Decision table, State transition and Error guessing.

## L4
TC-029, journey J5 (approved in bindings §2). It also samples REQ-021.AC4.

## Weak spots
- TC-029 has no `check` operation for a downloaded file. The browser agent looks for the file; the spec generator must add a download assertion.
- TC-027 needs a test-only hook, as REQ-022-TC-047 does. If the build reads everything in one synchronous transaction, the hook has no gap to commit in and the case passes trivially.
- The 401 for a caller who is not signed in is proven for every registered route by the REQ-002 registry sweep, not repeated here.
- Export with an API key (PER-006) has no case: REQ-003 owns API key authentication.
- The contrast of the bar's colours is proven by the REQ-040.AC3 test.

## Changed signed-off case
REQ-021-TC-022: the exact run response gains the five status counts (owner decision 2026-12-29). Its automated test must change in the
same pull request as the REQ-023 build. The REQ-021 coverage file is not affected.

## Needs a human
Sign-off of REQ-023, which includes the new L4 case, and a new sign-off of REQ-021. No new persona, journey, risk-tier change or
retired case.

