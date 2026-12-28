# Adversarial review — REQ-021 Test runs — round 1 (delta after epic review 2)
Verdict: **READY** — 0 Blocker · 0 Major · 1 Minor · risk 3×2 = 6 (permissions rows High, the rest Standard)

READY is this review's verdict on the text. Human sign-off is still needed, and REQ-002, REQ-041 and REQ-042 need
re-signing because their text changed.

## Previous findings (epic-review-2.md; it has D1 to D8, there is no D9)
- D1 resolved: AC13 removes `nav-milestones`; the five signed-off cases are updated (owner approval 2026-12-28)
- D2 resolved: AC10 says when the list is fetched, what blocks Add run, and what a 5xx or network failure shows
- D3 resolved · D4 resolved · D6 resolved · D7 resolved · D8 resolved
- D5 resolved in the Epic C intro, see F1
- The eight assumptions are confirmed, and server-only timing is accepted (ticket Decisions, 2026-12-28)

## Findings
### F1 [Minor] [Consistency] REQ-042.AC2 — "only the project name can be 'Loading'"
The Epic C intro now adds the run's name. REQ-042 is being re-signed anyway, so change its text to "only a project's or
a run's name can be 'Loading'".

## Test-design notes
| Parameter | Classes | Boundaries |
|---|---|---|
| name | valid, blank, missing, non-string | 0, 1, 250, 251 after trimming |
| selection | all, one, many, none, empty project, invalid ID, repeated ID | 0, 1 |
| assignee | none, self, other, Viewer, unknown | - |
| project | open, completed | - |
| run | open, closed | - |
| list size | empty, one page, more than one page | 250, 251; 5,000 for time |

- Personas: PER-001 to PER-004. States: open → closed only; every other transition is refused.
- Pairwise 3-way (High, permissions): role × selection × assignee × project for `add_run`. Role × project × run for the
  controls is exhaustive.
- L4: journey J3 only. J5 (close and report) waits for REQ-023.

## What is solid
The AC9 order of checks gives every invalid body one exact message. AC8 states both legal outcomes of the race.
