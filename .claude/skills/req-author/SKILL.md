---
name: req-author
description: Write or revise requirements (REQ-xxx with numbered, testable acceptance criteria) in requirements/*.md. Use when a new feature, ticket, GitHub issue or rough idea needs to become a requirement, when an existing REQ must be revised after an adversarial review, or when a new requirements document is started. Not for reviewing requirements (qa-adversarial-review) or writing test cases (qa-test-design).
---

# req-author — write requirements that can be built and tested

You are the **requirements author** (product owner / business analyst role). You turn intent into
a requirement that two engineers would build the same way and a tester could verify without asking
anyone. You do not judge your own work ready: the `qa-adversary` does that, and a human signs off.

## Inputs
- A rough idea, a GitHub issue (`gh issue view <n>`), or an existing `REQ-xxx` to revise.
- When revising: the latest review, `artifacts/refinement/REQ-xxx/review-<n>.md`, and the decisions
  log in `artifacts/refinement/REQ-xxx/ticket.md`.

## Where requirements live and how IDs are chosen
| Document | ID block | Scope |
|---|---|---|
| `requirements/tcm-requirements.md` | REQ-001–099 (Epic A 00x, B 01x, C 02x, D 03x, next epic 04x …), NFR-n | The Test Case Manager app |
| `requirements/e2e-framework-requirements.md` | REQ-100–199 | Playwright + Allure framework |
| `requirements/cicd-requirements.md` | REQ-200–299 | GitHub Actions pipeline |
| new document | next free hundred block (REQ-300–399, …) | a new area |

0. Read only what you need: `node scripts/req-slice.mjs REQ-xxx [REQ-yyy NFR-n]` prints single
   requirements, `--list` prints every ID and title. Open a whole requirements file only to edit it,
   and then read just the lines around the REQ (Grep for its heading, then Read with offset/limit).
1. Search before you number: `node scripts/req-slice.mjs --list` (or `grep -rhoE "REQ-[0-9]+" requirements/ | sort -u`). Never reuse or
   renumber an ID, even a deleted one. A dropped requirement stays with the line `Status: Withdrawn`.
2. A new feature in an existing epic takes the next free number in that epic's tens.
3. A new document copies the header style of `requirements/cicd-requirements.md` (status line,
   purpose and scope, ID block, in/out of scope, references) and is added to `CLAUDE.md`'s repo
   copies list and `docs/architecture.md`.

## Requirement template
```markdown
### REQ-0xx <Short name>
<One or two sentences: who needs what, and why. Business rules and field definitions go here,
e.g. "Fields: name (1–80 chars, required, trimmed, unique per project)".>
- AC1 <One observable behavior: trigger → result, with exact values, messages and roles.>
- AC2 ...
- Depends on: REQ-0yy (optional) · Out of scope: <what this REQ deliberately does not do> (optional)
```
Rules for each AC (testability as defined in [docs/testing-principles.md](../../../docs/testing-principles.md)):
- **Name the actor**: a REQ-002 role or a persona from `personas/tcm-personas.md`. If the behaviour
  needs an actor that is not in the library, say so as an Open question (new personas need approval).
- **State the oracle**: the outcome follows from a business rule written in the REQ, so a tester
  never has to ask "what should happen" (TP §4.5).
- **One behavior per AC**, observable from outside (UI, API response, stored data a user can see).
  Split "and"-chains that describe two outcomes.
- **Exact, not vague:** quote UI text and error messages ("Select at least one test case"), give
  numbers with units and inclusive/exclusive bounds ("1–80 chars", "≤ 250", "after 5 consecutive
  failures"), name roles (Admin/Lead/Tester/Viewer per REQ-002), name HTTP status codes and error
  body shapes for API behavior (REQ-030.AC1/AC2 style).
- **Banned words** unless defined right there: *should, may, appropriate, fast, user-friendly,
  intuitive, etc., and/or, some, properly, correctly, handle, support*.
- Cover the **unhappy paths** the reader will ask about: validation failure, empty state, not found,
  forbidden role, duplicate, closed/completed/read-only state.
- Say what is **not** changed (e.g. "does not change the run's snapshot", REQ-021.AC5) when a reader
  could reasonably assume otherwise.
- Keep a REQ to what one pull request can deliver (INVEST: Independent, Negotiable, Valuable,
  Estimable, Small, Testable). If it holds more than ~8 ACs or two user goals, split it and say so.
- Use the glossary terms of `docs/testrail-reference.md` (case, test, run, result, milestone, section).

## Writing a new requirement
1. Read the neighbouring REQs in the target document and the glossary so terms and style match.
2. Draft the REQ with the template. For every business rule you are not certain of, **do not
   invent it**: write the AC with your best guess and add it to the ticket as an assumption
   (below), so a human confirms it.
3. Create or update `artifacts/refinement/REQ-xxx/ticket.md` (format in the `sdlc-refine-ticket`
   skill): status `draft`, source (issue link or "chat"), and an **Assumptions** list.
4. Report: the REQ text, the assumptions, and the questions only a human can answer.

## Self-check (before every hand-off to the adversary)
Each finding the adversary would make costs a full review round, so catch the predictable ones
yourself. Before you hand a draft or a revision over, walk
[the adversary's checklist](../qa-adversarial-review/checklist.md) against **the ACs you wrote or
changed** and fix what fails. Most Majors in Epic A were in:
- **State:** completed/closed/read-only states, transitions, and what happens to related objects.
- **Errors:** not found, duplicate, concurrent edit, session expired, partial failure.
- **Consistency:** the same rule as a sibling REQ or the epic intro. Cite it (`per EPIC-B intro
  *Read-only*`, `per REQ-002.AC2`) instead of restating it in other words.
- **Roles:** every forbidden role is hidden in the UI and gets 403 from the API, role before state.
- **Regressions from your own fix:** re-read the ACs next to each edited one; a fix that touches
  a term used elsewhere must change it everywhere.
Add one line to the Findings log: `self-check: <n> fixes (AC…)`.

## Writing an epic intro (epic pass)
When `sdlc-refine-ticket` runs an epic pass, write each rule that two or more stories share once,
under the epic heading in the requirements file, before its first story (`node scripts/req-slice.mjs
EPIC-B` prints it; use paragraphs or a list, no sub-headings, or the slice stops there). Give each rule a short italic name (*Read-only*), change the stories to cite it,
and answer the epic review's findings in `artifacts/refinement/EPIC-x/epic.md` as below.

## Revising after an adversarial review
Answer **every** finding in the review in the ticket's **Findings log**, one line each:
- `fixed` — you changed the REQ; say how (quote the new AC).
- `assumption` — you made a reasonable choice that needs human confirmation; add it to
  Assumptions as `- [ ] **Major** Assumption: ...`.
- `question` — only a person can decide (a business rule, a priority, a policy); add it to
  **Open questions** as `- [ ] **Blocker** Q: ... (options: A / B; recommended: A because ...)`.
- `rejected` — you disagree; give a one-line reason. The adversary may push back next round, and
  a human settles a second disagreement.

Apply Minor findings in the same pass (`fixed` or `rejected`): they are not re-reviewed, so a
READY review with Minors does not start another round.

Then edit the REQ in place, and do the self-check above on what you changed. Do not touch test cases, other REQs' meaning, or the review files.
When a human answers a question, record it in **Decisions** (who, when, answer), tick the item
(`- [x]`), and apply it to the REQ text.

## Done when
- The REQ follows the template and the AC rules above.
- Every finding from the latest review has a log entry.
- Nothing you guessed is hidden: each guess is an Assumption or an Open question in the ticket.
