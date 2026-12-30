---
req: REQ-024
title: Run case picker filters
status: ready
round: 2
issue: 112
signoff_by: Jeff Sewell
signoff_at: 2026-12-30T14:47:30.322Z
req_hash: d9d13ae3e44470a8
cases_hash: 0dfa6f3a38e1e405
---

## Source
GitHub issue #112, chat 2026-12-30. Epic record: `artifacts/refinement/EPIC-C/epic.md`.

## Assumptions
- [x] **Major** Assumption: with a filter set, only sections that contain a match, and their ancestors, have a heading, in tree order at their own depth; with no match there is none (AC2, review F3).
- [x] **Major** Assumption: switching to "All cases" and back keeps the applied filter values and the ticks; text typed but not yet applied is dropped (AC1, review F4).
- [x] **Major** Assumption: when an unfiltered load completes, the first one included, ticks of cases not in it (deleted meanwhile) are removed without a message; a filtered load never removes a tick. "Clear filters" sends a request even with no filter set, so it is the way out of "Field :case_ids is not a valid ID." (AC3, AC4, review F5).
- [x] **Major** Assumption: two details the author filled in: while a load is pending or has failed the count reads "<n> selected", without the hidden part (AC3); each new request reads the sections as well as the cases, so a section added meanwhile has its heading and option (AC4).

## Open questions

## Decisions
- 2026-12-30 Jeff Sewell: Q "ticked case hidden by a filter" → stays ticked and in the run; the count reads "<n> selected (<m> hidden by filters)".
- 2026-12-30 Jeff Sewell: Q "Add run while a filtered load is pending or failed" → enabled.
- 2026-12-30 Jeff Sewell: Q "select all shown" → not in REQ-024.
- 2026-12-30 Jeff Sewell: Q "filters in the URL" → no.
- 2026-12-30 Jeff Sewell (in chat): the four assumptions above → all confirmed.

## Findings log
| Round | Finding | Author response |
|---|---|---|
| 1 | F1 | fixed (owner decision): AC4 "The first, unfiltered load is REQ-021.AC10 unchanged ... neither state disables `run-save`"; own `cases-error`, no `run-load-error`, retry by filter change or "Clear filters"; AC1 renders the controls after the first load. A 401 is left out of `cases-error` (it is not a list failure). |
| 1 | F2 | fixed (owner decisions): AC3 "<n> selected (<m> hidden by filters)"; no select-all and no URL (Out of scope, AC5); epic assumption ticked. The count while pending or failed is in Assumptions. |
| 1 | F3 | assumption: AC2 "Only sections that contain a match, and their ancestors, have a heading ..."; in Assumptions. |
| 1 | F4 | assumption: AC1 "Switching to \"All cases\" and back keeps the applied filter values and the ticks ..."; in Assumptions. |
| 1 | F5 | assumption: AC3 "When an unfiltered load completes ... ticks of cases that are not in it are removed"; AC4 "Clear filters" sends a request also with no filter set; in Assumptions. |
| 1 | F6 | fixed: AC2 shows `cases-count` with a filter set; with none, neither it nor `cases-no-match`. |
| 1 | F7 | fixed: AC6 "Speed is REQ-013.AC6 (NFR-1), proven by REQ-013-TC-035 ...; this REQ adds no speed test." |
| 1 | F8 | fixed: new AC7 (Tester and Viewer forbidden page, completed project: no controls, no `get_cases`). |
| 1 | F9 | fixed: AC4 "A save that fails (REQ-021.AC10) keeps the filter values as well as the ticks. After a new sign-in, the REQ-008 restore brings back the ticks but not the filters." |
| 1 | F10 | fixed: AC2 "This replaces the REQ-021.AC10 rule ... only while a filter is set; the rest of REQ-021.AC10 is unchanged." |
| 1 | self-check | 4 fixes (AC1 "All cases" run ignores the filters; AC4 401 excluded and sections re-read; AC5 "Clear filters" does not submit). |
| 2 | F11 | fixed: deleted AC4 "After a new sign-in, the REQ-008 restore ..."; Out of scope adds "restoring the Add run form after a new sign-in (REQ-008 ships and proves it; the ticks are restored, the filters are not)"; noted in the REQ-008 ticket. |
| 2 | F12 | fixed: AC4 "The section options and headings change only when both the sections and the cases have loaded; after a failure the controls keep their options and values." |

## Sign-off
