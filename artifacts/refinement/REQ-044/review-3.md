# Adversarial review — REQ-044 Layout parts and the Users page — round 3
Verdict: **NOT READY** — 0 Blocker · 1 Major · 2 Minor · risk 2×3 = 6 (TP tier: Standard)

Same session as the author, so less independent than a `qa-adversary` run.

## Previous findings
- F12 resolved · F13 partly resolved (F18) · F14 resolved · F15 resolved · F16 resolved · F17 resolved

## Findings
### F18 [Major] [Clarity] AC2 — "wraps its content below the band in one element with class `page-body`"
**Problem:** "wraps" allows a new element around the page's existing `section`. The gap then has one child and spaces nothing, while AC1 has removed the heading margins. The L1 part ("finds one `page-body`") passes either way.
**Failure mode:** on the case page "History" still sits against the content above it.
**Fix:** "`page-body` is the direct parent of the page's blocks (headings, paragraphs, forms, tables, alerts and panels), with no further wrapper between them and it." Add to the L1 part: "on the case page the History `h2` is a direct child of `page-body`". Add to the browser-run part: "the space above that heading is 24px".

### Minor
- F19 AC6: the Add project form has no select, so REQ-045 cannot measure the 40px select. Fix: "the select height is run by REQ-048".
- F20 AC2: the L1 part covers pages, not the states the AC names. Fix: add "and the Not found and Not allowed states".

## Missing acceptance criteria (proposed)
None.

## What is solid
Each deferred browser check has an owner, the test data can be made in the page, and the Sign in band is explicitly left alone.
