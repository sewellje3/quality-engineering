---
req: REQ-013
title: Search & filter
status: in-test
round: 3
signoff_by: Jeff Sewell
signoff_at: 2026-12-10T13:53:20.789Z
req_hash: cd4197cba5bb62dd
cases_hash: abf9736e6c765d95
---

## Source
Epic B story; epic record `artifacts/refinement/EPIC-B/epic.md` (shared rules in the Epic B intro, `node scripts/req-slice.mjs EPIC-B`; its Decisions are settled). Depends on REQ-011 and REQ-012 (signed off). Chat 2026-12-10. Epic per-story notes (epic-review-1.md): UI-only or `get_cases` query params; refs match substring and case; `C12` exact or prefix; pagination with filters (REQ-030.AC3); NFR-1 at 5,000 cases.

## Assumptions
- [x] **Major** Assumption: the API name of the subtree param is `subtree_section_id` (Q2 left it open); sent with `section_id` it ANDs (direct cases of that section, if also in the subtree). (AC5) (confirmed 2026-12-10)
- [x] **Major** Assumption: API 400 messages for bad filter values reuse the REQ-012 body messages ("Priority must be one of 1, 2, 3, 4." and so on, "Refs/Filter must be at most 250 characters.") rather than the review's "Field :<name> is not a valid ID."; only `subtree_section_id` uses the ID message. Entries are trimmed, `1,,2`, `abc`, `1.5` and a param sent twice are invalid, an empty value is not set. (AC5) (confirmed 2026-12-10)
- [x] **Major** Assumption: URL state uses the API param names; an invalid URL value is ignored for that filter only (AC7). Text inputs apply on Enter or 300 ms after the last keystroke; selects apply at once. The 300 ms and `cases-loading` are the wait signal for tests (no sleeps). (AC7) (confirmed 2026-12-10)
- [x] **Major** Assumption: refs text matches the stored refs string as a whole (so "1, A" would match "A-1, A-10"), not entry by entry; null refs never match. (AC3) (confirmed 2026-12-10)
- [x] **Major** Assumption: case folding is simple Unicode (é/É match, ß/SS do not), no Unicode normalisation (NFC vs NFD forms of the same letter do not match), `%`, `_`, `\` literal; the matcher therefore cannot rely on SQLite LIKE alone. ID form: digits only, leading zeros allowed ("012" = 12), n at least 1. (AC3) (confirmed 2026-12-10)
- [x] **Minor** Assumption (confirmed 2026-12-10): the Section filter is a single-select with "All sections" and one option per section in tree order, indented; it is a separate control from the selected section; selecting a section keeps filters, changes only the Add case target. (AC1, AC4)
- [x] **Minor** Assumption (confirmed 2026-12-10): labels and testids: "Priority", "Type", "Automation status", "Refs", "Search title or ID", "Clear filters"; filter-priority, filter-type, filter-automation, filter-section, filter-refs, case-search, filter-clear, cases-count, cases-no-match, cases-loading, cases-error, case-section. (AC1, AC2, AC4)
- [x] **Minor** Assumption (confirmed 2026-12-10): count wording "<n> cases" / "1 case" / "0 cases", no thousands separator, shown only when a filter is set, total across pages; "No test cases match." with a full stop; error text "Could not load test cases."; the row shows the section name only (names may repeat across parents). (AC2)
- [x] **Minor** Assumption (confirmed 2026-12-10): a search or filter that is whitespace-only counts as not set; a project with no sections still shows the controls but no list (REQ-012.AC11). (AC1)
- [x] **Minor** Assumption (confirmed 2026-12-10): a case ID beyond a safe integer is simply not found (title match only).

## Open questions
- [x] **Major** Q (answered: Decision Q5 A, 2026-12-10): should `case-back` on the case page return to the filtered list? The review (M4) assumed it restores filters, but REQ-012.AC11 (signed off) sends it to the section list. I did not edit REQ-012; AC7 says browser Back restores filters and `case-back` does not. (options: A: leave as is, Back restores; B: change REQ-012.AC11 so case-back returns to the previous list URL, which needs re-sign of REQ-012; recommended: A because it needs no change to a signed REQ and Back covers the flow)
- [x] **Minor** Q (answered: Decision Q6 A, 2026-12-10): the run-case picker of REQ-021 ("filters from REQ-013") is listed as out of scope here; confirm REQ-021 will reuse these params in its own round. (options: A: reuse in REQ-021; B: add a picker AC here; recommended: A)

## Decisions
- 2026-12-10 Jeff Sewell: Q1 scope (review-1 B1) → A: search and filters cover the whole project, narrowed by an optional section filter that includes subsections; rows show their section; clearing every filter returns to the REQ-012.AC11 view.
- 2026-12-10 Jeff Sewell: Q2 where (B2) → A: server-side `get_cases` query params (`priority_id`, `type_id`, `custom_automation_type`, `refs`, `filter`, plus a subtree section param), applied before `offset`/`limit`; bad values 400; no new route.
- 2026-12-10 Jeff Sewell: Q3 refs match (M2) → A: case-insensitive substring (`A-1` also matches A-10).
- 2026-12-10 Jeff Sewell: Q4 ID match (M2) → A: exact ID (`12` and `C12` find C12, not C120) unioned with titles containing the text.
- 2026-12-10 Jeff Sewell: Q5 case-back (open question, review-2) → A: leave as written; `case-back` returns to the section list without filters, browser Back keeps them; REQ-012 not changed.
- 2026-12-10 Jeff Sewell: Q6 run-case picker → A: REQ-021 reuses the REQ-013 `get_cases` params in its own round.
- 2026-12-10 Jeff Sewell: the 5 Major Assumptions (subtree_section_id; REQ-012 400 messages; URL param names, 300 ms debounce; refs whole-string substring; simple Unicode folding, `%` `_` `\` literal) confirmed.
- 2026-12-10 Jeff Sewell: review-2 M6 and M7 → author applies the paste-ready fixes and the Minors n1–n4 without a third review; the orchestrator checks the diff against review-2.md.

- 2026-12-10 Jeff Sewell: 5 Minor Assumptions confirmed.
- 2026-12-10 Jeff Sewell: accepted risk (review-cases-1, NFR-1): browser render time for a 5,000-case filtered list is not measured; TC-035 times the server only. Revisit when REQ-021 reuses the filters.
- 2026-12-10 Jeff Sewell: Definition of Ready approved (8 ACs, 39 cases).

## Findings log
| Round | Finding | Author response |
|---|---|---|
| 2 | B1 | fixed: Q1 A. AC4 scope (whole project, optional Section filter with descendants, rows show `case-section`, clearing returns to REQ-012.AC11); AC1 adds `filter-section`. |
| 2 | B2 | fixed: Q2 A. AC5 server-side `get_cases` params, AND, before offset/limit, 400s per param in a stated order; no new route. Param name `subtree_section_id` and messages are Assumptions. |
| 2 | M1 | fixed: AC1 multi-selects with testids and REQ-012 labels, none = no filter, OR within, AND across. |
| 2 | M2 | fixed: AC3 trim, 250 max, case-insensitive substring (Q3), Unicode folding, `%` `_` `\\` literal, exact ID union titles (Q4), invalid forms (C0, Cabc, C-1) match titles; `c12`/`012` handled. Details are Assumptions. |
| 2 | M3 | fixed: AC2 count wording, total across pages, empty message `cases-no-match` replaces `cases-empty` only when a filter is set, loading and error elements; testids in AC1. Wording is an Assumption. |
| 2 | M4 | fixed except one part: AC7 URL params, reload/Back/section click keep filters, trigger on Enter or 300 ms, invalid URL value ignored. `case-back` restoring filters would change signed-off REQ-012.AC11: question (Q: case-back). |
| 2 | M5 | fixed: AC6 paging over matching cases, `_links.next` keeps filter params, NFR-1 under 1 s with 5,000 cases for match-all and match-none. |
| 2 | m1 | fixed: intro and AC8: `view` only, no new route, same in a completed project (*Read-only*). |
| 2 | m2 | fixed: intro and AC1/AC5 use `priority_id`, `type_id`, `custom_automation_type` (None/Planned/Automated), `refs`. |
| 2 | m3 | fixed: intro cites *Repository page*; also *Read-only*. |
| 2 | m4 | fixed: Out of scope line added (sort, saved filters, search in steps/preconditions/expected, estimate/template/date filters, highlighting, shortcut, picker). |
| 2 | self-check: 4 fixes (AC3 ID-parse edge cases and null refs; AC5 error order and empty/duplicate params; AC2 empty message vs REQ-012.AC11 and failed request; AC4 ID match inside the section scope) | |
| 3 | M6 | fixed: AC7 last sentence: a change of any filter abandons pages still being fetched; only current-value responses are shown and `cases-count` is the total of the current values. |
| 3 | M7 | fixed: AC1: `filter-refs` and `case-search` have maxlength="250" and cut longer pasted text, so the UI never sends 251 characters. |
| 3 | n1 | fixed: AC5: `refs` or `filter` sent twice gives "Refs must be text." / "Filter must be text."; `subtree_section_id` twice gives its ID message; the three ID lists keep their value messages. |
| 3 | n2 | fixed: AC3 oracle is `toLowerCase()` of both sides, with examples: "ΟΔΟΣ" found by "οδος" not "οδοσ"; "İstanbul" found by "i\u0307stanbul" not "istanbul". |
| 3 | n3 | fixed: AC6 clock starts at Enter or the select change, not a keystroke. |
| 3 | n4 | fixed: AC5: empty after trimming (`priority_id=%20`) = not set; an empty list entry (`1,,2`, `,`) is invalid. |
| 3 | self-check: 0 further fixes (AC5 "also empty" list entry and the empty-entry rule are consistent) | |

## Sign-off

## Orchestrator check (round 2 fixes)
2026-12-10: diff `req-r2.txt` → `req-r3.txt` checked against review-2.md without a third review (owner decision). M7 maxlength 250 in AC1; n2 `toLowerCase()` oracle with ς and İ examples in AC3; n4 blank-after-trim = not set, empty list entry 400; n1 duplicate params per param; n3 1 s measured from Enter or select change; M6 stale fetches abandoned in AC7. Note for test design: when text applies by the 300 ms debounce (no Enter), measure the 1 s from the debounce firing. Verdict READY.
