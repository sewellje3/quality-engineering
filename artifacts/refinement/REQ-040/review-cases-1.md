# Coverage review — REQ-040 Design tokens and theme — cases round 1
Verdict: **NOT READY** — 0 Blocker · 2 Major · 5 Minor

Reviewed: `artifacts/cases/REQ-040.cases.json` (27 cases), `REQ-040.coverage.md`, REQ-040 as in
`req-slice`, EPIC-E intro. Epic Decisions (browser-run L4 with no journey, Chrome only, WebKit risk
accepted) are settled and not reopened. All 6 ACs are mapped (`ready-check --report` agrees). The AC3
reference ratios and the TC-009 fixtures check out when recomputed (#959595 = 2.9953, #949494 = 3.0335,
focus ring on danger-bg = 5.831). The 22 AC3 pairs (15 text, 7 non-text) are correct.

## Findings

### F1 [Major] [Oracle / wrong reason] AC6, TC-024: `status` has no observable effect
**Quote:** AC6 "`status` (`'success' | 'warning' | 'danger'`, required) … An L1 test renders each status
and finds the label text and the `data-testid`." TC-024 then checks only "its text is the row's label".
**Problem:** Neither AC6 nor any case says what `status` changes. REQ-043.AC4 maps role classes but has
no badge row, and REQ-043.AC7 only says "`status="success"`". A Badge that ignores `status`, or maps
`danger` to the success pair, passes TC-024 to TC-027 and every REQ-043 case.
**Failure mode:** the owner's "Completed = success green" decision and the *Status* rule ship with no
check. REQ-022 inherits a badge whose status may do nothing.
**Fix (requirement, author to apply):** add to AC6: `Status S puts the class badge-S on the root
element; the rule for .badge-S declares color: var(--color-S-text) and background: var(--color-S-bg)
(L1 render test and stylesheet-text test).`
**Then add cases (paste-ready once AC6 says so):**
- `REQ-040-TC-028` L1, PER-003, AC6. Given Badge rows success/warning/danger, label "X",
  data-testid "badge-under-test". When each row is rendered. Then the root has class `badge-<status>`
  and no other `badge-*` status class.
- `REQ-040-TC-029` L1, PER-003, AC6. Given the badge stylesheet text. When the test reads the
  `.badge-success`, `.badge-warning` and `.badge-danger` rules. Then each declares
  `color: var(--color-<s>-text)` and `background(-color): var(--color-<s>-bg)`.

### F2 [Major] [Wrong reason] AC2, TC-006: the font check flags its own fixtures
**Quote:** TC-006 Given "the source files apps/web/src/**/*.{css,ts,tsx}" (no exclusions); TC-005 Given
fixture texts "@font-face { … src: url(/f.woff2); }" and "@import url(https://fonts.googleapis.com/…)".
**Problem:** TC-005's fixtures live in a `*.test.ts` file under `apps/web/src`, and the checker's own
pattern strings (`@font-face`, `.woff2`) live in its source file. TC-006 scans both, so it fails on a
clean app. AC2's "in `apps/web/src`" has the same gap, but TC-019 already uses the *Source scan* set.
**Failure mode:** TC-006 is red from day one. A developer then "fixes" it by weakening the detector,
which TC-005 may not catch, or by deleting TC-006.
**Fix (case):** TC-006 Given → `the Source scan file set (apps/web/src/**/*.{css,ts,tsx} except
*.test.* files, the token file and the scanner/checker file itself)`. Add to the REQ (Minor, author):
AC2 "in `apps/web/src` (the *Source scan* file set)".

## Minor
- **M1 TC-001** says "the 19 token/value rows of REQ-040.AC1". AC1 has **17** tokens (9 single rows
  plus 4 pairs). Fix: "the 17 tokens of REQ-040.AC1".
- **M2 TC-002 / TC-017 error guessing:** add the defects a hand-rolled parser misses. TC-002 rows:
  `(e) --color-accent defined twice, the second #1F5E9F → fails (the browser uses the last one)` and
  `(f) --color-accent only inside .other { } and not on :root → fails "missing"`. TC-017 rows:
  `(d) style={{ outline: 0 }} (number) in a .tsx file` and `(e) button{outline:none}` (no spaces).
  All flagged.
- **M3 TC-016 oracle is ambiguous:** "a rule whose selector covers a, button, input, textarea, select
  and checkbox inputs" fails a bare `:focus-visible { … }`, which AC5's L1 part allows. Fix Then:
  "a rule whose selector is `:focus-visible` alone, or lists `a`, `button`, `input`, `textarea` and
  `select` each with `:focus-visible`, declares `outline: 2px solid var(--color-accent)` and
  `outline-offset: 2px`".
- **M4 Browser-run steps not literal (TC-020, TC-022):** TC-020's first step says "Sign in as the
  Tester (steps as in REQ-040-TC-015)", but its `do` is only `goto /projects`. "Press Tab until …" has
  a single `press` op. The Given "at least one project listed" has no setup, and a Tester cannot create
  a project. Fix: copy the four sign-in steps from TC-015. Make the Tab step "Press Tab (at most 10
  times) until document.activeElement.tagName is A", and drop the project precondition, since any link
  will do. TC-022: add a check step after the click, "document.activeElement is signin-submit; if
  not, record the run as **blocked** (not passed)". REQ-001.AC8 does not fix where focus goes after an
  empty submit, so the case must not decide pass or fail on that.
- **M5 coverage.md is stale:** the "Tooling gap (blocks ready-check)" item is already fixed.
  `scripts/ready-check.mjs:122` and the schema `if/then` exempt `automation: "browser-run"`. Fix: drop
  the item, or reword it as "resolved: ready-check and the schema exempt browser-run cases".

## Checked and fine
- Layers: 22 L1 and 5 browser-run, which is pyramid-shaped. No API behaviour exists, so no L2 or L3 is
  needed. The `why_layer` text holds up. Browser-run cases carry steps, `automation` "browser-run" and
  no journey, as the deviation requires.
- Boundaries: text 4.54 / 4.48 (TC-008), non-text 3.03 / 2.995 with the rounding trap (TC-009), and
  `#777777` passing as non-text and failing as text (TC-008b / TC-009a). These match AC3 exactly.
- Personas: PER-003 for AC4 as the AC names it, and PER-005 for the Sign in runs. Both are correct.
- TC-022 can pass when there is no focus rule at all, because Chrome's UA style shows no ring on a
  mouse click. It stays as the only guard against a `button:focus { outline }` rule. Keep it.
- No duplicates: TC-007 (ratio maths), TC-008/009 (thresholds) and TC-013 (shipped list) are separate
  conditions.

## Out-of-scope suggestions
- "No font is downloaded" is checked only inside `apps/web/src`. A Google Fonts `<link>` in
  `apps/web/index.html` would escape it. If the owner wants that closed, add `apps/web/index.html` to
  the AC2 check (REQ change, author's call).
