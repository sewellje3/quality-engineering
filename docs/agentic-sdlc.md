# Agentic SDLC — Executive Summary

Status: draft 2026-12-04 · Owner: sewellje3 · Full design: [architecture.md](architecture.md)

## What we are building
A software delivery process in which **AI agents do most of the work and people make the
decisions**. Agents built with Claude Code write and challenge requirements, design the tests,
write the code, and test the result in a real browser. People answer business questions, approve
the plan before any code is written, and confirm real defects.

To prove it works, the agents build a real product: a **Test Case Manager**, a TestRail-like app
for storing test cases and recording test results. The app also stores the agents' own test cases
and results, so it is used to manage its own testing.

## Why
- **Quality first.** No code starts until the requirement is clear and its tests are agreed.
- **Fewer, smarter tests.** Each test sits at the cheapest layer that can catch the bug, and
  pairwise testing covers input combinations with a fraction of the cases.
- **Speed with control.** Agents do the repetitive work in parallel; humans stay in charge at
  three checkpoints.
- **Traceable.** Every test links to a requirement, and every result has screenshot evidence.

## How a ticket flows

| # | Step | Who | Result |
|---|---|---|---|
| 1 | Write the requirement | Requirements agent | Numbered, testable acceptance criteria |
| 2 | Challenge it | QA adversary agent | READY / NOT READY, with fixes (up to 3 rounds; an epic is checked once across its stories first) |
| ◆ | **Answer open questions** (H1) | **Person** | Business decisions recorded |
| 3 | Design the tests | QA adversary agent | Test cases, reviewed for gaps |
| ◆ | **Approve before build** (H2) | **Person** | Signed-off requirement and tests |
| 4 | Build it, tests first | Software engineer agent | Code plus passing unit, integration and API tests |
| 5 | Test it in a browser | Browser tester agent | Results with screenshots |
| ◆ | **Confirm defects** (H3) | **Person** | Bug tickets for real defects only |
| 6 | Automate | Automation agent | Playwright tests run on every change |

## Guardrails
- **A hard gate before dev.** A script (`ready-check`) blocks development until a person has signed
  off. Changing the requirement or its tests after sign-off reopens the gate automatically.
- **Only a person signs off**, and only after explicit approval.
- **Independent review.** The agent that checks a requirement never wrote it.
- **One rulebook.** Every agent follows the owner's [testing principles](testing-principles.md).
- **Evidence, not opinions.** Browser runs save screenshots; expected results come from the
  requirement, never from what the app happened to do.

## What we get
- Requirements anyone can test, with a record of every decision
- A balanced test suite: many fast tests, few slow end-to-end ones
- Test results from agents and from automation side by side in one app
- A GitHub Project board that shows where every ticket is

## Where we are
| Milestone | Scope | Status |
|---|---|---|
| M0 Setup | Tools, repos, board | In progress |
| M1 QA core | Refinement process, readiness gate, test design | Refinement done 2026-12-02 |
| M2 App skeleton | Sign-in, projects, test cases, CI | Next |
| M3 Execution | Test runs, results, reports | Planned |
| M4 Automation | Playwright framework, browser agent | Planned |
| M5 Demo | End-to-end run of the whole process | Planned |

## Learn more
- Design: [architecture.md](architecture.md)
- Testing rules: [testing-principles.md](testing-principles.md) and
  [how this project applies them](testing-principles-bindings.md)
- Requirements: [../requirements/](../requirements/)
- Process detail: [sdlc-refine-ticket skill](../.claude/skills/sdlc-refine-ticket/SKILL.md)
