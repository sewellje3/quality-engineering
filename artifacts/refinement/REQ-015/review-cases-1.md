# Coverage review: REQ-015 Copy and move cases, round 1
Verdict: **NOT READY**. 0 Blocker · 4 Major · 5 Minor. Risk tier Standard, with High rows for permissions (TC-006, 030, 031).

Inputs: `REQ-015.cases.json` (35 cases), `REQ-015.coverage.md`, the TC-017 and TC-030 pairwise files, ticket Decisions and Assumptions, and the review-2 test-design notes.
- `pairwise.mjs --check` reports both models up to date.
- `ready-check --report` traces all 12 ACs to cases. Its three failures are about process, not cases: open Major assumptions in the ticket, status `in-review`, and no sign-off.

## Findings
### C1 [Major] [TP] TC-030: an invalid value inside the pairwise model hides the role × state × operation triples
**Quote:** model `target_section: ["existing", "unknown"]`; coverage.md says "For an unknown section the project state has no effect; those rows stay for 3-way coverage".
**Problem:** `unknown` is an invalid class. TP §4.4.5 keeps negatives out of the rows, one per case. In the 8 rows with an unknown section, the 400 hides both role and project state, so the triples that look covered are not.
**Failure mode:**
- No case anywhere tests an Admin **move** that succeeds.
- No case tests the read-only error for Admin copy, Lead move or Tester copy.
- So a role or state guard that is wired on one route but missing on the other passes a High-tier matrix.
**Fix:**
- Drop `target_section` from the model.
- Make role × project × operation `"strength": "full"`. That is 16 rows with 4 outcomes: 403 for Viewer, otherwise read-only or 200 depending on the project state.
- Cover the unknown section separately. TC-026 rows 1–2 already do for Tester. Add "Viewer, completed project, unknown section → 403" to TC-031, which today only row 15 of TC-030 covers.

### C2 [Major] [Errors] AC10 step 4: no test can tell an unknown entry from a repeated one by list order
**Quote:** AC10 "4 each `case_ids` entry in list order, the first failing entry deciding the message (not an integer, unknown or deleted per AC4, or a repeat of an earlier entry per AC9)".
**Problem:**
- TC-004 is a pure L1 validator, so it has no unknown IDs.
- TC-029 row 5 `[999999, "x"]` expects "not a valid ID". Both failing entries give that same message, so the row passes in either order.
- Nothing pits a repeat against an unknown ID.
**Failure mode:** the likely build checks shape and repeats first (the L1 validator), then looks IDs up in the database. `[999999, C1, C1]` then returns "must not contain the same ID twice". AC10 requires "Field :case_ids is not a valid ID.", and every case passes anyway.
**Fix:** in TC-029, replace row 5 with these rows:
- PER-003 move S2 `[999999, C1, C1]` → 400 "Field :case_ids is not a valid ID."
- PER-003 move S2 `[C1, C1, 999999]` → 400 "Field :case_ids must not contain the same ID twice."
- PER-003 move S2 `[C8 (deleted), "x"]` → "not a valid ID" (the deleted entry decides).

Also note in TC-004's `why_layer` that the unknown-ID ordering is proven at L3.

### C3 [Major] [Data] AC12 "the same `now`" has no oracle that can fail
**Quote:** AC12 "All timestamps set by one request (AC1, AC2, AC11) are the same `now`"; TC-022 Given "clock 5000".
**Problem:** a fixed fake clock returns 5000 on every call. An implementation that reads the clock once per case also gives `created_on = updated_on = last_activity_on = 5000`. The move side (`updated_on`, history `created_on`, `last_activity_on`) is not asserted together at all.
**Failure mode:**
- Per-row timestamps differ in production.
- The case history and the project's last activity disagree by a second.
- No test catches either.
**Fix:**
- TC-022: use a clock stub that advances on each read (5000, 5001, …). Expect every `created_on` and `updated_on` of the 3 copies, their history `created_on` and `last_activity_on` to be one equal value.
- Add a move row: move `[C1, C2]` to S2. Expect both `updated_on`, both history entries' `created_on` and `last_activity_on` to be one equal value.

### C4 [Major] [Errors] TC-033 and TC-034 are not deterministic as written; one AC12 path is missing
**Quote:** TC-033 When "the row's request and PER-002's delete_case C2 are sent at the same time". TC-034 Then "created_on <= the project's completed_on".
**Problem:**
- "At the same time" does not force the interleaving that matters: the delete or the completion commits after validation and before the copy or move commits.
- Validate-then-write outside one transaction passes nearly every run. TP §2.7 says a flaky test means a broken suite.
- `completed_on` is in unix seconds (REQ-010), so `<=` cannot detect a copy committed after completion in the same second.
- AC12 "or the target section is deleted before the request commits" has no case.
- The coverage file admits a hook is needed, but the cases do not specify one.

**Fix:** name a test hook, for example `beforeCommit` or a barrier between AC10 checks and the write, and give each forced order an exact result.
- TC-033, delete commits at the hook, one row per op × deleted item:
  - C2 deleted → 400 "Field :case_ids is not a valid ID.";
  - S2 deleted → 400 "Field :section_id is not a valid ID.";
  - in both: C1 unchanged in S1, no copy, `last_activity_on` and `case_count` unchanged.
- TC-034: completion commits at the hook → 400 "This project is completed and is read-only." and S2 is empty. The copy commits before completion starts → 200, then completion succeeds.
- Drop the either/or oracles.

## Minor
- M1 TC-031 row 1 "body not JSON" is not literal. Give the exact body and Content-Type, for example `{"case_ids": [` with `application/json`. Add the Tester counterpart to TC-027 → 400 "Field :case_ids must be a non-empty list of case IDs." (AC9 "a body that is not a JSON object"). A global JSON parser that answers before the role and section checks would break AC5 and AC10.
- M2 The TC-017 expect_copied oracle is not exact. For the `steps_0` rows, state that the copy's history changes include `custom_steps_separated` with old null and new `[]` ([] is not null, AC1 and REQ-012.AC7). This is the boundary most likely to be dropped.
- M3 TC-035 has two actions in When (copy, then move), contrary to TP §6.3. Split it into a copy row and a move row. Deferring it until REQ-021 ships is acceptable. Keep it `draft` and say so in the sign-off note.
- M4 AC7 "it stays until the next copy or move" is untested. Add a row to TC-013: after "1 case copied to Alpha.", a move of 2 cases to Beta shows only "2 cases moved to Beta." Also, picking a second option replaces the first ("picks exactly one"), so only one option is selected.
- M5 AC2 "the case page shows as one `case-history-change`" is proven only by the pure formatter (TC-005). Add one L1 case-page component row: a stored `section_id` change renders as one `case-history-change` "Section: Login → Checkout" using the sections fetched at view time.

## What is solid
- Messages match REQ-002 and the EPIC-B intro: the 403 text and `forbidden-alert` "You do not have permission to do this.", and `readonly-alert`.
- AC9 sits at L1 with one L3 wiring row per message.
- TC-029 rows 1–4, 6 and 7 each pit two adjacent checks against each other and discriminate correctly.
- No L4 case and no new persona.

## Human questions
None. All four Majors are test-design fixes that the case author can make.
