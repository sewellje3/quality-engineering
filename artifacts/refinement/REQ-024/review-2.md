# Adversarial review — REQ-024 Run case picker filters — round 2
Verdict: **NOT READY** — 0 Blocker · 1 Major · 1 Minor · risk 2×3 = 6 (Standard tier)

The Major is a one-sentence move. The four open Major assumptions in the ticket also need the
owner's confirmation before sign-off. With both done the text is READY; no round 3 is needed if
nothing else changes.

## Previous findings
- F1 resolved · F2 resolved · F3 resolved · F4 resolved · F5 resolved (F3, F4 and F5 rest on
  assumptions the owner still has to confirm)
- F6 resolved · F7 resolved · F8 resolved · F10 resolved
- F9 partly resolved: the failed-save half is good; the REQ-008 half became F11 (my round 1 fix asked
  for it, wrongly, inside this REQ)

## Findings
### F11 [Major] [Clarity] AC4 — "After a new sign-in, the REQ-008 restore brings back the ticks but not the filters."
**Problem:** the restore is not built: the app has no `unsaved-restored` element and no
`sessionStorage` use. REQ-021 already leaves restoring this form to REQ-008 ("REQ-008 ships and proves
it").
**Failure mode:** no test of this sentence can pass when REQ-024 ships, so AC4 is either falsely
reported as covered or blocks the story on REQ-008.
**Fix:** delete the sentence from AC4 and add to Out of scope: `restoring the Add run form after a new
sign-in (REQ-008 ships and proves it; the ticks are restored, the filters are not)`. When REQ-008 is
refined, carry "the filters are not restored" into it.

### F12 [Minor] [State] AC4 — "each such request reads the sections as well as the cases"
If the section chosen in `filter-section` was deleted meanwhile, `get_cases` returns 400 while the new
section list has no such option: the select falls back to "All sections" but the deleted ID is still
sent. Fix: "The section options and headings change only when both the sections and the cases have
loaded; after a failure the controls keep their options and values." "Clear filters" then recovers.

## Test-design notes (changes only)
- AC3 count: hidden m 0, 1, many · pending · failed. Tick removal: unfiltered load (removes) ×
  filtered load (never removes).
- AC4: "Clear filters" with no filter set must send a request; a cached result would hide the defect.
  Failure on the sections request and on the cases request are separate cases.
- AC6 needs no new case: cite REQ-013-TC-035. AC7: REQ-021 already proves the forbidden and
  read-only pages; extend those cases with "no filter controls" instead of duplicating them (a
  signed-off cases file needs a new sign-off), or add one small L1 case here.
- Still no pairwise and no new L4 case.

## What is solid
The first load and later loads are cleanly separated, and `run-save`, count and ticks have an oracle in
every state.
