# Adversarial review — REQ-044 Layout parts and the Users page — round 2
Verdict: **NOT READY** — 0 Blocker · 4 Major · 2 Minor · risk 2×3 = 6 (TP tier: Standard)

Same session as the author, so less independent than a `qa-adversary` run.

## Previous findings
- F1 partly resolved (deferred browser checks have no owner, F12) · F2 partly resolved (same) · F3 partly resolved (F13, F14) · F4–F11 resolved

## Findings
### F12 [Major] [Clarity] AC3, AC4, AC6, AC7 — "first story that uses …"
**Problem:** REQ-045 to REQ-049 do not list these checks, so no story owns them.
**Failure mode:** each story assumes another ran them; the measurements are never taken.
**Fix:** name the owner. REQ-045 AC2 and AC3 use all four parts: "Browser-run part: carried out by the REQ-045 cases."

### F13 [Major] [Consistency] AC2 — "The page root below the band, class `page-body`"
**Problem:** it can mean every page or only the pages this REQ touches. No later story mentions `page-body`. AC1 sets heading margins to 0 on every page at once.
**Failure mode:** on the case page "History" sits against the content above it until REQ-048.
**Fix:** "Every page under the shell wraps its content below the title band in one `page-body` element." Add to the L1 part: each page's render test finds it.

### F14 [Major] [Consistency] AC2 — title band on pages without the shell
**Problem:** "`.app-content-plain` is unchanged", but `.title-band` is one rule for both columns (`titleBand.css`), with negative margins of `--space-5`.
**Failure mode:** changing the rule to `--space-6` pushes the Sign in band 8px past its column.
**Fix:** "The new margins and side padding apply to `.app-content .title-band` only; the band on Sign in is unchanged." Add `/signin` to the browser-run part.

### F15 [Major] [Data] AC8, AC5 — test data that cannot be made
**Quote:** "with a user whose name is 80 and email 254 characters".
**Problem:** there is no way to create a user: REQ-007 is not built and the API has only `GET /api/users`. The seeded users are short, so no table is wider than its wrapper either.
**Failure mode:** the browser-run case cannot be executed.
**Fix:** as REQ-041.AC6 does, change the page in the browser: "replace one name cell's text with 80 characters and one email cell's with 254, without spaces"; for AC5 "add a 2000px wide element to one cell".

### Minor
- F16 AC7: "no value" does not cover a list of hidden controls (`[false, false]`), which would leave an empty `page-actions`. Fix: "when there is no control to show".
- F17 AC5: a fixed `data-testid="table-scroll"` repeats on a page with two tables. Say one per table is allowed, or suffix it with the table's name.

## Missing acceptance criteria (proposed)
None.

## Test-design notes
Unchanged, except AC8 and AC5 data is set in the page (F15).

## What is solid
The class names, the focusable scroll wrapper and the limit on the 40px rule are now exact and testable at L1.
