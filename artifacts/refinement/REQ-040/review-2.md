# Adversarial review: REQ-040 Design tokens and theme, round 2
Verdict: **READY**: 0 Blocker · 0 Major · 3 Minor · risk 2×2 = 4 (Standard tier, 2-way)

The AC3 fixtures were recomputed: 21.00, 4.54 (4.542) and 4.48 (4.478) are correct, and the new danger-bg ring pair is 5.83.

## Previous findings
- F1 resolved (intro *Verification*; AC4 and AC5 each name an L1 part and a browser-run part; owner decision, not reopened)
- F2 resolved · F3 resolved · F4 resolved
- M1 resolved · M2 resolved · M3 resolved · M4 resolved · missing AC7 resolved (folded into AC1 and AC2)

## Findings (new, from the changed text)
### M5 [Minor] [Clarity] AC5: "no `outline: none` or `outline: 0` outside a `:focus-visible` replacement"
"Outside a replacement" lets two readers disagree. For example, `button:focus:not(:focus-visible) { outline: none }` is the standard safe pattern, and it is unclear whether the test passes it. The scope (`.css` only, or `style` objects in `.tsx` too) is also unstated.
**Fix:** `… no outline: none or outline: 0 in apps/web/src, except in a rule whose selector contains :not(:focus-visible); .css files and style objects are checked, as in Source scan.`

### M6 [Minor] [TP] AC1 vs AC3: the same rule is tested twice
Both ACs fail on an extra `--color-*` token and on a value that is not a valid 6-digit hex (AC1 through "wrong value"), so the same rule would be covered twice (TP §2.6).
**Fix:** In AC1, check existence and value. In AC3, check pairs and orphans only. Drop "when a token value is not a 6-digit hex" from AC3, or say that AC3 reuses the AC1 parse.

### M7 [Minor] [Inputs] AC6: "`data-testid` (passed to the root element)"
The text does not say whether the prop is required or optional. REQ-043.AC5 needs it on the Completed badge.
**Fix:** `data-testid (string, required)`, or `(optional; when given, it is set on the root element)`.

## Test-design notes (changed only)
| AC | Layer | Classes |
|---|---|---|
| AC4 | L1 stylesheet text + browser-run (PER-003, Chrome; WebKit by hand) | body declarations present · missing · literal instead of `var()` |
| AC5 | L1 stylesheet text + browser-run | element link · button · input (browser part); focus by Tab · click; `outline: none` in a plain rule (fail) · in a `:not(:focus-visible)` rule (pass, per M5) · in a `.tsx` style object |
| AC6 | L1 + tsc | label missing · "" · "  " · valid; status ×3 · invalid (tsc); data-testid given · absent |

Pairwise: the AC5 browser part is now 3 fixed checks (Tab to a link, Tab to a button, click on a button, plus click in Email), so there is no pairwise model. Nothing else needs pairwise.

## What is solid
The contrast test now proves itself with known values, a fixture pair that must fail, unrounded comparison and an undefined-token failure. *Verification* removes every jsdom computed-style trap.
