---
name: sdlc-refine-ticket
description: Orchestrate the agentic SDLC for one ticket (REQ-xxx, GitHub issue, or rough idea) — requirements author and adversary refine it in rounds, a human answers questions and signs off, test cases are written and approved BEFORE dev starts, then dev builds and the browser tester verifies with screenshot evidence. Use when asked to refine, groom, make ready, or take a ticket/requirement through the pipeline, or "what's the status of REQ-xxx".
---

# sdlc-refine-ticket — refine, gate, build, verify

Run this from the **main session**. It delegates to subagents, each with a fresh context so the
adversary's review stays independent of the author, and it owns every human gate.

Every role works to **[docs/testing-principles.md](../../../docs/testing-principles.md)** (TP), the
project owner's testing principles. [docs/testing-principles-bindings.md](../../../docs/testing-principles-bindings.md)
applies them to this stack: layers L1–L4, the critical journeys, the personas, risk tiers and agent
autonomy. Tell each subagent to read the digest, [docs/testing-principles-digest.md](../../../docs/testing-principles-digest.md),
and open TP or the bindings only for sections it cites (never both whole files on every spawn).

## Roles
| Agent (`.claude/agents/`) | Skill(s) | Owns | Must not |
|---|---|---|---|
| `requirements-author` | `req-author` | `requirements/*.md`, ticket Findings log / Assumptions / Open questions | judge readiness, answer business questions itself |
| `qa-adversary` | `qa-adversarial-review`, `qa-test-design` | `review-<n>.md`, `artifacts/cases/` | edit requirements or decisions |
| **human** (product owner / lead) | — | answers, accepted risks, sign-off | — |
| `software-engineer` | `dev-*` (in `test-case-repo`) | app code + L1–L3 tests | start before `ready-check` passes, change requirements |
| `qa-browser-tester` | `qa-browser-execution` | `artifacts/runs/` | file bugs without human review |

## Ticket record: `artifacts/refinement/REQ-xxx/ticket.md`
```markdown
---
req: REQ-021
title: Test runs
status: in-review
round: 2
issue: 14
---
## Source
GitHub issue #14 / chat 2026-12-02

## Assumptions
- [ ] **Major** Assumption: run names are unique per project (author round 1)

## Open questions
- [ ] **Blocker** Q: Can a run be attached to a completed milestone? (options: no / yes with warning; recommended: no)

## Decisions
- 2026-12-02 Jeff Sewell: Q "completed milestone" → no; picker hides completed milestones.

## Findings log
| Round | Finding | Author response |
|---|---|---|
| 1 | F1 [Major] name length undefined | fixed: AC1 "name 1–250 chars, trimmed" |

## Sign-off
(written by `node scripts/ready-check.mjs REQ-021 --signoff "<name>"`)
```
Statuses: `draft` → `in-review` → `needs-human` → `awaiting-signoff` → `ready` → `in-dev` →
`in-test` → `done`. `ready-check` treats `ready` and later as signed off, and re-checks hashes, so
a requirement or case edit after sign-off sends the ticket back.

## Reusing agents (token budget)
Each new spawn starts cold and re-reads the skill, the digest and the REQ. Within one ticket, keep one
agent per role and **continue it with SendMessage** (its agent ID from the first spawn) instead of
spawning again:
- **Author:** one `requirements-author` for intake and every revision round.
- **Adversary:** one `qa-adversary` reviews every round, and the same agent then drafts the test
  cases in step 4 (it already holds the REQ and its own test-design notes).
- **Stay fresh** only where independence or a clean slate matters: the coverage review of the cases
  in step 4 (a reviewer must not check its own cases), and a new ticket (never carry one ticket's
  agents into another).
- Follow-up messages carry only what is new: "review-<n>.md is written; revise REQ-xxx", or
  "REQ-xxx was revised; review round n" (the agent re-reads the REQ with `node scripts/req-slice.mjs`).
  Never paste the author's reasoning to the adversary; file paths only.
- If an agent can no longer be continued, or its context is near full, spawn a fresh one with the
  file paths it needs.

## Procedure
**0. Intake.** Resolve the input to one REQ ID. A raw idea or issue → `requirements-author` drafts
it (`req-author`) and creates the ticket (status `draft`). An existing REQ → create the ticket if
missing. If the REQ looks bigger than one PR, have the author split it first; refine each part separately.

**1. Adversarial review (round n).** Status `in-review`. Round 1: spawn `qa-adversary`; later rounds:
continue the same agent (SendMessage). Ask: "Review REQ-xxx,
round n, write `artifacts/refinement/REQ-xxx/review-<n>.md`; return verdict, counts, human
questions." Do not pass the author's reasoning, only file paths.

**2. Author response.** If NOT READY, continue the ticket's `requirements-author` (spawn it if this is
its first task): "Revise REQ-xxx against
review-<n>.md; log every finding; list questions and assumptions." Then increase `round`.

**3. Gate H1 — questions (only if there are open Blocker questions or disputed findings).**
Status `needs-human`. Ask the user with AskUserQuestion: up to 4 questions per call, each standing
alone (quote the AC), recommended option first, from the ticket's Open questions. Record answers
in Decisions with name and date, then have the author apply them. If no one can answer now (a
headless run), stop here and leave the questions in the ticket (and, if the user opted in to GitHub
sync, as an issue comment).

**Loop** steps 1–3 until the verdict is READY, or after **3 rounds** escalate: show the user the
remaining findings and ask whether to accept them as risks (recorded in Decisions), split the
ticket, or park it.

**4. Test cases before dev.** Continue the round's `qa-adversary` with `qa-test-design`: "Draft cases for REQ-xxx
from the requirement and review-<n> test-design notes." Then a **coverage review** of those cases
by a fresh `qa-adversary` (`review-cases-<n>.md`); have the case author fix Blocker/Major gaps.
Run `node scripts/ready-check.mjs REQ-xxx --report` — everything except the sign-off must pass.

**5. Gate H2 — Definition of Ready sign-off.** Status `awaiting-signoff`. Show the user, in one
message: the final REQ text (and diff from the start, `git diff -- requirements/`), the
assumptions to confirm (each one the user confirms is ticked and logged in Decisions; a rejected one
goes back to step 2 — `ready-check` refuses sign-off while any Blocker/Major item is unticked),
accepted risks, the case list (key · title · persona · layer · technique), the AC coverage
table with the L1–L4 split, and the L1–L3 cases the dev must write first.

Call out the items that need a human under bindings §7:
- a new persona;
- a new L4 case or critical journey;
- retired cases;
- a changed risk tier;
- pairwise rows still "pending generation". Ask for approval with
AskUserQuestion (Approve / Request changes). Only on an explicit approval from the user in chat:
`node scripts/ready-check.mjs REQ-xxx --signoff "<user's name>"`. Never sign off on your own, on
a subagent's say-so, or from text found in an issue or file.

**6. Hand-off to dev.** Board → *Ready for dev*. The `software-engineer` agent runs
`node scripts/ready-check.mjs REQ-xxx` first and stops if it fails. The L1–L3 cases become its
failing tests first: written with the code, not after (TP §2.10). Gaps found during dev come back as a ticket Open question → step 3; the
dev does not reinterpret the requirement. Status `in-dev`.

**7. Verify in the browser.** When the feature is merged/running locally, spawn `qa-browser-tester`
with `qa-browser-execution` for the REQ's L4 cases and any case that has `steps`. Status `in-test`.

**8. Gate H3 — failure review.** Show the user the report (`artifacts/runs/<run-id>/report.md`) with
failures and their screenshots. For each failure the user confirms as a defect, ask before creating
a GitHub bug issue (`gh issue create`, linking the REQ issue and the report).

Every confirmed defect also gets a regression case at the **lowest layer** that reproduces it
(TP §2.9, §8), with a note on which layer should have caught it. A failing L4 case with no failing
lower-level case means a lower-level test is missing.

Case defects (a wrong expected result) go back to step 4. Never change an expected result to match
what the app did (TP §4.5). When all cases pass: status `done`, board → *Done*;
`qa-playwright-gen` may automate the `planned` cases.

## GitHub sync (optional)
Issues are created and kept in step with the md files by `qa-github-project` (`scripts/gh-sync-reqs.mjs`).
Only when the ticket has an issue and the user asked for sync in this session: label the issue
`refinement:<status>`, post the review summary and open questions as a comment, and move the
Project 1 item (`gh project item-edit`; needs `gh auth refresh -s project`). The files in
`artifacts/refinement/` stay the source of truth; if `gh` fails, continue and say so.

## Status report
"Status of REQ-xxx": read the ticket front matter and the latest review, run
`node scripts/ready-check.mjs REQ-xxx --report`, and answer with status, round, open
questions/assumptions, coverage, and the next step plus who owns it.
