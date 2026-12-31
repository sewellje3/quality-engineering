# Adversarial review — REQ-044 Layout parts and the Users page — round 7 (delta)
Verdict: **NOT READY** — 0 Blocker · 1 Major · 1 Minor · risk 2×3 = 6 (TP tier: Standard)

Scope: the text changed since round 6. Read only; nothing was measured this round.

## Previous findings
- F36 partly resolved: the spacing rule and its L1 test are in AC2; its browser check does not survive REQ-046 (F39)
- F37 resolved (AC4 exception for REQ-045.AC4)
- F38 resolved (REQ-048 *Depends on*)
- Decision 2026-12-31 on the mockups agrees with the Epic E *Layout* rule ("the story wins"); no conflict.

## Findings
### F39 [Major] [Consistency] AC2 and the new REQ-046 line — the "Add case" spacing check is undone by REQ-046
**Quote:** AC2 "the space between the "Cases in …" heading and "Add case" is 16px"; REQ-046 "(16px), wherever this story puts "Add case"".
**Problem:** REQ-046.AC2 puts "Add case" in `page-actions`, in the title band at the top of the page. The heading is far below it, under the sections panel and the filter bar, so 16px between them is impossible. The new REQ-046 line contradicts that story's own AC2. It also has no AC number, so no case can `refs` it.
**Failure mode:** the REQ-046 case cannot pass on a correct build, and the signed-off REQ-044 case fails once REQ-046 ships (the F28 problem again).
**Note:** this comes from my round 6 fix, which said REQ-046 "takes over this check". That was wrong.
**Fix:** measure something both stories keep. A Viewer has no "Add case", "Copy to…" or "Move to…", so the case list follows the heading before and after REQ-046.
- AC2, replace the last check with: `as PER-004, on a Repository page whose selected section has cases, the space between the "Cases in …" heading and the case list below it is 16px.`
- REQ-046: delete the line "The browser-run case also carries out REQ-044.AC2's check…". No takeover is needed.

### Minor
- F40 [Clarity] AC2 — a button is wrapped in `actions` only when it "is not inside another block", but a labelled `section` is a block and is now a column itself. Read literally, "Add case" (a direct child of the "Cases" section today) is exempt and stretches to the full width, as in F26. Fix: `A button or link that is a direct child of page-body, or of a form or section that this AC makes a column, is wrapped in actions, also when it is the only one, so it keeps its own width.`

## Test-design notes
AC2 browser-run part gains PER-004 for the one Repository check. Otherwise unchanged.

## What is solid
Forms and labelled sections now space their own content with one shared rule, so later stories need no gaps of their own.

## Questions for a human
None.
