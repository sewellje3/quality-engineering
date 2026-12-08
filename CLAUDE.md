# quality-engineering

Agentic QA system built with Claude Code: QA skills and agents that turn requirements into test
cases (with pairwise testing), recommend unit and integration tests, run cases in Chrome (Claude in
Chrome), and generate Playwright specs. The system under test is a TestRail-like app in the sibling
repo `test-case-repo`.

- **Executive summary:** [docs/agentic-sdlc.md](docs/agentic-sdlc.md) (one page, for stakeholders).
- **Design (canonical, editable):** https://claude.ai/artifact/NfWkA8gxSfxjTz8oxJmtQE
  (tabs: Design, Requirements, TestRail reference). Read it with the Claude Docs connector.
- Repo copies: [docs/architecture.md](docs/architecture.md),
  [requirements/tcm-requirements.md](requirements/tcm-requirements.md),
  [docs/testrail-reference.md](docs/testrail-reference.md),
  [requirements/e2e-framework-requirements.md](requirements/e2e-framework-requirements.md)
  (Playwright + Allure framework, REQ-1xx),
  [requirements/cicd-requirements.md](requirements/cicd-requirements.md)
  (GitHub Actions build and test pipeline, REQ-2xx). Keep them in step with the doc.
- **Testing principles (owner's, source of truth):** [docs/testing-principles.md](docs/testing-principles.md);
  how this project applies them: [docs/testing-principles-bindings.md](docs/testing-principles-bindings.md);
  personas: [personas/tcm-personas.md](personas/tcm-personas.md). Skills and agents cite them as `TP §n`;
  on conflict TP wins. Do not edit testing-principles.md to fit tooling; record deviations in the bindings.
  Agents read the short [docs/testing-principles-digest.md](docs/testing-principles-digest.md) by default;
  when TP or the bindings change, update the digest in the same commit.
- **Token budget:** look up requirements with `node scripts/req-slice.mjs REQ-xxx` (or `--list`),
  never by reading whole `requirements/*.md` files.
- Tracking: GitHub Project https://github.com/users/sewellje3/projects/1 (needs `gh auth refresh -s project`).

## Conventions
- Requirement IDs `REQ-xxx`, acceptance criteria `REQ-xxx.ACn`; every test case `refs` them.
- Test cases follow the JSON contract in the design: persona, layer L1–L4, risk, why_layer, Given/When/Then;
  `steps` (+ optional `do`/`check` ops) for L4 and browser-run cases.
- Skills go in `.claude/skills/<name>/SKILL.md` (`req-*` requirements, `sdlc-*` orchestration,
  `qa-*` QA here; `dev-*` for the app); agents in `.claude/agents/`.
- Tickets go through `sdlc-refine-ticket` before build: author ↔ adversary rounds, human sign-off,
  test cases first. No dev work until `node scripts/ready-check.mjs REQ-xxx` exits 0.
- Only a person signs off (`ready-check --signoff "<name>"` after their explicit approval in chat).
- Windows machine: PowerShell primary; Node.js LTS installed via winget; no Python.
