# quality-engineering

> 🚧 **Under construction.** This project is in early, active development. The requirements,
> skills and agents are being built out now; expect things to change, move or break.

An agentic QA system built with [Claude Code](https://claude.com/claude-code). It is a set of QA
skills and agents that:

- turn requirements into test cases (with pairwise testing for multi-parameter features),
- recommend the right test layer (unit, integration, API, end-to-end),
- run test cases in the browser and capture screenshot evidence, and
- generate Playwright specs.

The system under test is a TestRail-like test case manager in the sibling repo `test-case-repo`.

**New here?** Start with the one-page [Agentic SDLC executive summary](docs/agentic-sdlc.md).

## How it works

Each ticket goes through a refinement pipeline before any code is written:

1. A **requirements author** drafts the requirement with testable acceptance criteria.
2. A **QA adversary** reviews it for gaps and ambiguity, in rounds, until it is ready.
3. Test cases are drafted and approved **before** development starts.
4. A person signs off; `scripts/ready-check.mjs` gates dev work on that sign-off.
5. A **software engineer** agent implements it test-first, and a **browser tester** verifies it
   with screenshot evidence.

## Repo layout

| Path | What's there |
| --- | --- |
| `.claude/skills/` | Skills: `req-*` (requirements), `qa-*` (QA), `sdlc-*` (orchestration) |
| `.claude/agents/` | Agent roles: requirements author, QA adversary, software engineer, browser tester |
| `docs/` | Executive summary, architecture, testing principles and how this project applies them, TestRail reference |
| `requirements/` | Requirements for the test case manager, the Playwright E2E framework and CI/CD |
| `personas/` | User personas referenced by test cases |
| `schemas/` | JSON Schemas for test cases and pairwise parameter models |
| `scripts/` | Tooling: Definition-of-Ready check, pairwise generator, GitHub issue sync |
| `test/` | Unit tests for the tooling (`npm install`, then `npm test`) |

## Status

Done so far: design, requirements, testing principles, the ticket refinement skills and agents, and the
QA core (test-case and pairwise schemas, pairwise generator).
Still to come: the app build-out, Playwright framework, CI/CD pipeline and end-to-end runs.
