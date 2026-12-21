# Adversarial review: REQ-040 Design tokens and theme, round 1
Verdict: **NOT READY**: 0 Blocker · 4 Major · 4 Minor · risk 2×2 = 4 (Standard tier, 2-way)

All 17 ratios in AC3 were recomputed (WCAG 2.1 relative luminance) and match to 2 decimals; hairline 1.30 confirmed.

## Findings
### F1 [Major] [TP] AC4, AC5: "In Google Chrome and WebKit … the computed `color`", ":focus-visible … not shown … by a mouse click"
**Problem:** Neither check has a layer home. L1 is Vitest with jsdom, which does not resolve `var()` in computed styles and does not implement `:focus-visible` heuristics. L4 is limited to journeys J1 to J5 (bindings §2). A body-colour or focus-ring check is not a journey, and adding it to the J1 cases changes signed-off L4 cases. The owner already declined that for the axe check (EPIC-E Q7).
**Failure mode:** The dev agent writes an L1 test that asserts the stylesheet *text* (`body { color: var(--color-text) }`), which is an implementation check that passes while the rendered colour is wrong. Or the agent writes an unapproved L4 spec. REQ-041.AC1 and REQ-043.AC4 to AC6 have the same gap.
**Fix:** Name the layer in each AC, for example: `AC4 … checked once by a browser-run case (qa-browser-execution, Claude in Chrome), not automated in ci; an L1 test checks that base.css sets body color to var(--color-text).` Use the same wording in AC5.
**Human question:** Where do computed-style checks run for Epic E? (A) agent browser-run cases only, with no automated browser check in v1; (B) add steps to the signed-off J1 cases, which needs your approval and a re-sign-off; (C) approve a new non-journey Playwright "visual checks" spec. Recommended: A, since it needs no change to signed-off cases and matches the Q7 decision.

### F2 [Major] [Clarity] AC5: "the ring is not shown when the element is focused by a mouse click"
**Problem:** In Chrome and WebKit, native `:focus-visible` matches text `input` and `textarea` on mouse focus as well, because they take keyboard input. With the assumed `:focus-visible` mechanism the AC cannot be met for inputs. The element list "link, button, input, select" also omits `textarea`, which Add case and Edit case use, and checkboxes.
**Failure mode:** A literal test of "click the email field, expect no outline" fails in both browsers. The developer then adds JS focus tracking or drops the ring on inputs, and either way breaks NFR-2 or the AC.
**Fix:** `AC5 Every link, button, input, textarea, select and checkbox matching :focus-visible shows a 2 px solid outline in --color-accent with a 2 px offset. A link or button focused by a mouse click shows no outline. A text input or textarea shows it on any focus (browser rule). No file sets outline: none or outline: 0 on these elements outside a :focus-visible replacement (checked by the REQ-043 scan or an L1 scan of base.css).`

### F3 [Major] [Errors] AC3: the contrast test has no oracle for itself
**Problem:** The AC says the test "fails when a ratio is below its minimum" but sets no check that the ratio function is right, and no rule for undefined tokens or rounding. Three silent passes are possible: (a) a bug in luminance linearisation still puts every listed pair above its minimum; (b) a pair that names a misspelt token gives `NaN`, and `NaN < 4.5` is false, so the pair passes; (c) rounding before the comparison lets 4.495 pass as 4.50.
**Failure mode:** A real AA failure ships with a green test (TP §4.5, §7: the test must fail for the right reason).
**Fix:** add to AC3: `The ratio function returns 21.00 for #000000 on #FFFFFF, 4.54 for #767676 on #FFFFFF and 4.48 for #777777 on #FFFFFF. With a fixture pair #777777 on #FFFFFF, the check fails when the pair is tagged text and passes when it is tagged non-text. The check compares unrounded ratios. It fails when a pair names a token that is not in the token file, or when a token value is not a 6-digit hex.` The listed "ratios they give today" become expected values at 2 decimals.

### F4 [Major] [Inputs] AC6: "a badge with `label=""` renders no element"
**Problem:** The badge's props are not defined. The equivalence classes for `label` are: missing (tsc), `""`, whitespace-only `"  "`, and valid. The text only covers the first two. The `status` values are not stated, and a badge with no status is not addressed. REQ-043.AC5 finds the badge by `data-testid="project-completed-badge"`, so the badge must pass a `data-testid` through, and this AC does not require that.
**Failure mode:** `label=" "` renders a coloured chip with no readable text, which is status by colour alone and breaks the intro rule *Status is never colour alone*. Or REQ-043.AC5 cannot find the badge.
**Fix:** `AC6 Badge props: label (string, required), status ('success' | 'warning' | 'danger', required), data-testid (passed to the root). tsc rejects a missing label and an unknown status (@ts-expect-error each). A label that is empty or whitespace only after trimming renders no element. A test (L1) renders each status and finds the label text and the data-testid.`

### M1 [Minor] [Clarity] AC1: "exactly these values"
State that the hex comparison is case-insensitive and that the 6-digit form is required (`#FFF` is not equal to `#FFFFFF`). Also state that the *Use* column is guidance and not tested (pairs are enforced by REQ-043.AC3).

### M2 [Minor] [Clarity] AC2: "the system UI font stack (no font file is downloaded)"
Spell out the value (for example `system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`) and the unit form (`4px`, not `0.25rem`). Make the font rule testable: "no `@font-face` and no font URL in `apps/web/src`".

### M3 [Minor] [TP] AC4: "on `/projects` as an Admin"
Body colour does not depend on the user's role. Use any persona (PER-003 Tester is the lowest role that sees `/projects`) or say "any signed-in user". Otherwise the case reads as a role rule.

### M4 [Minor] [NFR] AC3: pairs that can render but are not listed
The focus ring (accent) inside an alert or badge, on `--color-danger-bg` (5.83), and danger text on `--color-nav-bg` and `--color-band-bg` are not listed. Add the danger-bg ring pair if any focusable element sits in an alert, as the sign-in alert may.

## Missing acceptance criteria (proposed)
- `- AC7 An L1 test reads the token file and checks AC1 and AC2: every listed token exists with its value, and no other --color-* token exists.` (AC1 and AC2 name no test today.)

## Test-design notes
| AC | Persona | Layer | Parameters / classes |
|---|---|---|---|
| AC1, AC2 | n/a (build check) | L1 | token present+correct · missing · wrong value · extra `--color-*` |
| AC3 | n/a | L1 | pair tag text · non-text; ratio below · at · above minimum (4.5 / 3.0 boundary, unrounded); token defined · undefined; token in pair · orphan · exempt |
| AC4 | any signed-in user (PER-003) | browser-run (F1) | browser Chrome · WebKit |
| AC5 | PER-003 | L1 scan + browser-run (F1) | element link · button · input · textarea · select · checkbox; focus by keyboard · mouse; browser Chrome · WebKit |
| AC6 | n/a | L1 + tsc | label missing · "" · whitespace · valid; status success · warning · danger · invalid (tsc) |
States: none. Pairwise: AC5 has 3 parameters (element × focus method × browser). The constraint is text input/textarea + mouse → ring shown. It is ≤ 24 combos, so run it exhaustively or 2-way. Nothing else needs pairwise. Risk: impact 2 (NFR-2 accessibility, every page), likelihood 2 (new CSS foundation, jsdom blind spots). Standard tier.

## Out-of-scope suggestions
- A `large-text` tag (3:1) for the 28 px title, if a lighter title colour is ever wanted. Today `--color-text` passes 4.5 anyway.

## What is solid
Exact palette values, ratios that are all correct and above their minimums, the orphan-token rule with an explicit exempt list, and a badge label rule checked at both compile time and render time. Keep these.
