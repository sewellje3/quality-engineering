# Adversarial review — REQ-010 Projects — round 2
Verdict: **READY** — 0 Blocker · 0 Major · 3 Minor · risk 3×2 = 6 (High: AC4 permissions; completing is irreversible)

## Previous findings
- F1 resolved (AC7) · F2 resolved (AC8, owner Q4) · F3 resolved (AC1 messages) · F4 resolved (AC3 confirm, owner Q1; re-complete per *Read-only*) · F5 resolved (AC6 stored, never decreases, owner Q3) · F6 resolved (testids, order per owner Q5, empty state)
- M1 resolved (project-complete-alert) · M2 resolved (AC1 pending/DB uniqueness, AC5 serialised) · M3 resolved · M4 resolved
- Out-of-scope rejection (is_completed filter): accepted.

## New findings (introduced by the diff)
- N1 [Minor] [Consistency] The intro restates *Names* ("1–80 characters, unique across all projects"), and so does AC1 ("case-insensitive, after trimming"). A second copy can drift from the shared rule. Fix: "name (EPIC-B intro *Names*)" and keep only the message texts in AC1.
- N2 [Minor] [NFR] AC1 has no testid for the announcement input and no cancel or close control for the Add project form, though NFR-3 needs a testid on every interactive element. Fix: add `project-announcement-input` and `project-cancel` ("Cancel closes the form; nothing is stored").
- N3 [Minor] [Outputs] AC7 gives `completed_on` and `last_activity_on` in unix seconds but leaves `created_on` without a type. Fix: "created_on (unix seconds)". Also say that `project-complete` and `project-announcement` are rendered once per `project-row`, so tests scope them to the row.

No conflict with REQ-002: the AC3 order "role, project ID, body, completed state, open run" matches REQ-002 *Order of checks* (step 3 holds the ID and the body, step 4 the state). `is_completed: false` on a completed project gets the *Routes* body 400 before the read-only error. AC3 implies this, and a case should pin it.

## Test-design notes (delta)
| Parameter | Classes added | Boundaries |
|---|---|---|
| announcement | non-string (number, object) → "Announcement must be text." · whitespace-only → null | 1000 / 1001 after trim |
| name clash | against a completed project | — |
| complete UI | Confirm · Cancel (no request sent) | — |
| update_project on completed | `{is_completed:true}` → read-only 400 · `{is_completed:false}` → *Routes* 400 | — |
- Concurrency (AC1 duplicate adds, AC5 complete vs `add_run`) is tested at L3 with two parallel requests. The AC5 race becomes testable only once `add_run` exists, so that case belongs in REQ-021 or stays pending until it ships.
- AC6: L1 for the rule that the value never decreases, L3 for create, add, update and delete (delete leaves the value unchanged). Copy and move are proven in REQ-015, and run and result in REQ-021 and REQ-022.
- Pairwise unchanged: role × endpoint × state has 16 + 4 combinations and is run exhaustively; role is checked before state.
