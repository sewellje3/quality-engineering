# Adversarial review — REQ-044 Layout parts and the Users page — round 4
Verdict: **NOT READY** — 0 Blocker · 1 Major · 1 Minor · risk 2×3 = 6 (TP tier: Standard)

Same session as the author, so less independent than a `qa-adversary` run.

## Previous findings
- F18 partly resolved (F21) · F19 resolved · F20 resolved

## Findings
### F21 [Major] [Clarity] AC2 — "the space above the "History" heading is 24px"
**Problem:** the blocks keep their browser default margins, and margins in a flex column add to the gap. On the case page the block before "History" is a field `<p>` or the steps `<ol>` (`CaseFieldList.tsx`), each with a 16px bottom margin.
**Failure mode:** the measured space is 40px, so the browser-run case fails on a correct build, or a developer adds a one-off style to make it pass. Every page has the same uneven spacing around paragraphs and lists.
**Fix:** add to AC2: "The direct children of `page-body` have margin 0, so the gap alone spaces them." Add the rule to the L1 stylesheet-text test.

### Minor
- F22 AC2: the Repository page has a named `section` ("Cases") with its own heading inside the page root, which "no wrapper" can be read to forbid. Fix: "a form or a named `section` counts as one block".

## Note for the sign-off
Until REQ-048, each case field line is its own block, so the case page shows the fields 24px apart.

## Missing acceptance criteria (proposed)
None.
