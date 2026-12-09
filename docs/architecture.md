# Agentic Quality Engineering System — Design

Status: **Design v1 (2026-12-01)** · Owner: sewellje3 · Tracking: GitHub Project
`users/sewellje3/projects/1`

## 1. Goal
Show, end to end, an agentic QA system built with Claude Code that:
1. Reads requirement artifacts and turns them into structured test cases.
2. Uses **pairwise (all-pairs) combinatorial testing** to keep parameter coverage high with few cases.
3. Recommends **unit / integration / E2E** tests per requirement (test-pyramid placement).
4. Executes manual test cases in a real browser with **Claude in Chrome**.
5. Turns step-based test cases into **Playwright** specs.
6. Builds the system under test itself: a TestRail-like **Test Case Manager** (`test-case-repo`).

The demo is self-hosting: the test cases the QA agents write are stored in the app being tested,
the browser agent records results in it, and Playwright pushes its results into it via the API.

## 2. Repositories

| Repo | Purpose |
|---|---|
| `sewellje3/quality-engineering` (this) | The agentic system: skills, agents, schemas, scripts, requirements, QA artifacts |
| `sewellje3/test-case-repo` (private, to create) | The app under test + its unit, integration and Playwright tests |

Local layout: sibling folders `Documents\quality-engineering` and `Documents\test-case-repo`.

```
quality-engineering/
├─ CLAUDE.md
├─ docs/            architecture.md, testrail-reference.md,
│                   testing-principles.md (owner's, source of truth) + testing-principles-bindings.md
├─ personas/        tcm-personas.md                ← persona library PER-001…006 (TP §5)
├─ requirements/    tcm-requirements.md            ← source artifacts (REQ-xxx)
│                   e2e-framework-requirements.md  ← Playwright + Allure framework (REQ-1xx)
│                   cicd-requirements.md           ← GitHub Actions pipeline (REQ-2xx)
├─ schemas/         test-case.schema.json, param-model.schema.json, test-strategy.schema.json
├─ scripts/         ready-check.mjs (Definition-of-Ready gate), pairwise.mjs, gen-playwright.mjs,
│                   sync-tcm.mjs, gh-sync-reqs.mjs (+ .config.json: REQ docs → issues, board)
├─ artifacts/       (generated, committed)
│  ├─ refinement/   REQ-xxx/ticket.md, review-<n>.md, req-r<n>.txt, review-cases-<n>.md ← refinement record
│  │                EPIC-x/epic.md, epic-review-<n>.md ← epic pass (shared rules, cross-story)
│  ├─ cases/        REQ-xxx.cases.json + .coverage.md ← test cases (TestRail Steps shape)
│  ├─ pairwise/     <feature>.model.json + .pairs.json
│  ├─ strategy/     test-strategy.md               ← unit/integration/E2E recommendations
│  └─ runs/         <run-id>/results.json, report.md, evidence/ ← browser results + screenshots
└─ .claude/
   ├─ skills/       req-*, sdlc-*, qa-* skills here; dev-* in test-case-repo (below)
   └─ agents/       requirements-author, qa-adversary, qa-browser-tester, software-engineer,
                    qa-analyst, qa-automation-engineer
```

## 3. Pipeline

### 3.1 Ticket refinement (Definition of Ready) — `sdlc-refine-ticket`
No dev work starts until a ticket's requirement is refined, its test cases exist, and a human
signed both off. `scripts/ready-check.mjs` enforces this and the `software-engineer` agent runs it first.

```
 idea / GitHub issue / REQ-xxx
        ▼
 [requirements-author · req-author] ──► requirements/*.md + refinement/REQ-xxx/ticket.md
        ▼                                      ▲
 [qa-adversary · qa-adversarial-review] ──► review-<n>.md: READY / NOT READY,
        │  NOT READY: author fixes + self-checks ───────┘   (round 2+ reviews the diff only; Minors
        │                                                   never cost a round; max 3, then escalate)
        ▼
 ◆ H1 human answers open questions / disputed findings (only when there are any)
        ▼  READY
 [qa-adversary · qa-test-design] ──► cases/REQ-xxx.cases.json  (+ coverage review by a fresh adversary)
        ▼
 ◆ H2 human sign-off: REQ + assumptions + cases + coverage ──► ready-check --signoff (hashes REQ + cases)
        ▼
 [software-engineer] ready-check ✔ → unit/integration cases as failing tests → implement
        ▼
 [qa-browser-tester · qa-browser-execution] Chrome run, screenshots ──► runs/<run-id>/report.md
        ▼
 ◆ H3 human reviews failures ──► bug issues (only confirmed ones)
```
Editing the REQ or its cases after sign-off changes the hash, so `ready-check` fails again and the
ticket goes back to review. A dev who finds a gap adds an Open question (Blocker) to the ticket,
which also fails the gate.

### 3.2 QA artifact flow

```
 requirements/*.md ─┐
 GitHub issues ─────┤
                    ▼
     [qa-adversarial-review] ──► refinement/REQ-xxx/review-<n>.md (findings, test-design notes, risk)
                    ▼
     [qa-test-design] ◄── [qa-pairwise] (param models → all-pairs rows)
                    ▼
            cases/*.json  ──► [qa-tcm-sync] ──► Test Case Manager (projects/sections/cases)
          │         │                                   ▲
          │         ▼                                   │ results
          │  [qa-test-strategy] ──► unit / integration  │
          │         recommendations ──► dev agent      │
          ▼                                             │
   [qa-browser-execution] (Claude in Chrome) ───────────┤
          ▼                                             │
   [qa-playwright-gen] ──► test-case-repo/e2e/*.spec.ts ─┘ (JUnit → import_junit)
```

The GitHub Project board mirrors the flow: each REQ is an issue; status columns
`Backlog → Refining → Awaiting sign-off → Ready for dev → In dev → In test → Automated → Done`
(ticket statuses `draft/in-review/needs-human → awaiting-signoff → ready → in-dev → in-test → done`).

## 4. Skills (`.claude/skills/<name>/SKILL.md`)

### Requirements and orchestration skills
| Skill | Input | Output | Notes |
|---|---|---|---|
| `req-author` | idea, issue, or REQ + review | `requirements/*.md`, ticket Assumptions/Questions/Findings log | REQ template, ID blocks (0xx app, 1xx E2E, 2xx CI/CD, next hundred for a new doc), AC rules (one observable behavior, exact values, banned vague words), never invents business rules silently |
| `sdlc-refine-ticket` | REQ / issue / idea | refined ticket signed off, then dev + browser verification | Main-session orchestrator of §3.1; owns human gates H1–H3; optional GitHub label/board sync |

### QA skills
| Skill | Input | Output | Notes |
|---|---|---|---|
| `qa-adversarial-review` | REQ (+ previous review) | `refinement/REQ-xxx/review-<n>.md` | The adversary: not ready until proven ready; Blocker/Major/Minor findings with quote, failure mode and paste-ready fix; checklist (roles, inputs, outputs, state, errors, data, API/UI parity, NFR, consistency); test-design notes; risk score. Also reviews cases for coverage gaps. Replaces the planned `qa-requirements-analysis` |
| `qa-test-design` | REQ + review test-design notes (+ pairwise rows) | `cases/REQ-xxx.cases.json` + `.coverage.md` | Written before dev, per [testing-principles.md](testing-principles.md): layer by TP §3.1 (L1–L4, L4 only for named journeys), persona by ID, Given/When/Then, one condition per test, tool-generated pairwise for 3+ independent parameters (3-way for high risk). Techniques: equivalence partitioning, boundary values, decision tables, state transitions, permission matrix, error guessing, pairwise. Every AC covered; every case has `refs` → REQ/AC and a `level` |
| `qa-pairwise` | `param-model.json` | `.pairs.json` + table | Deterministic greedy generator (`scripts/pairwise.mjs`), strength 2, 3 or full; constraints (`if`/`then` object or `exclude` removes combinations, `expect_*` labels rows with an outcome) and seeds (must-have rows, may be partial). Reports tuple coverage and combinations excluded by constraints; `--check` detects stale rows |
| `qa-test-strategy` | analysis + cases | `strategy/test-strategy.md` | Places each AC at the lowest effective level: **unit** (pure logic: estimate parser, status roll-up, validation), **integration** (API + DB via Supertest, permission matrix), **E2E** (critical user journeys only). Outputs concrete test names + file paths for the dev agent |
| `qa-tcm-sync` | cases JSON | cases in the app | Uses the app's `/api/v2` (`add_section`, `add_case`, `update_case`) idempotently by `custom_key` |
| `qa-browser-execution` | cases JSON or keys + base URL | `runs/<run-id>/results.json`, `report.md`, `evidence/` screenshots (optional GIF), optional `add_result_for_case` | Drives **Claude in Chrome** in its own tab: test hosts only, signs in per role with seeded test accounts, follows steps literally, checks expected results from page text, screenshot per checked step and every failure. Never guesses: unclear step → Blocked. No bug issues without human review |
| `qa-playwright-gen` | cases JSON | `test-case-repo/e2e/<area>/*.spec.ts` | Deterministic for structured steps (`scripts/gen-playwright.mjs`), Claude fills the rest. Uses Page Objects, `getByTestId`/`getByRole`, test title prefixed `C<id>` for result mapping. Framework contract: [e2e-framework-requirements.md](../requirements/e2e-framework-requirements.md) |
| `qa-github-project` | requirements/*.md + `scripts/gh-sync-reqs.config.json` | one issue per REQ/NFR/epic, labels, milestones, sub-issues, blocked-by links, Project 1 items/status | `scripts/gh-sync-reqs.mjs`: dry run by default, `--apply` after the user approves; idempotent by body marker; md files stay the source of truth; changed signed-off REQs go back to *Refining* |

### Build skills (used in `test-case-repo`)
| Skill | Purpose |
|---|---|
| `dev-implement-feature` | Implement one REQ: read REQ + strategy recommendations → write failing unit/integration tests → implement → run all tests → open PR linked to issue |
| `dev-api-endpoint` | Add a TestRail-style `/api/v2/<verb>_<entity>` endpoint: zod schema, permission check, service, repository, Supertest test |
| `dev-ui-page` | Add a React page/component with required `data-testid`s (NFR-3), accessible labels, and a Page Object for Playwright |
| `dev-run-app` | Install, migrate, seed and start the app; health-check `GET /api/v2/get_statuses` |

## 5. Agents (`.claude/agents/*.md`)
| Agent | Skills | Tools |
|---|---|---|
| `requirements-author` | req-author | Read/Write/Edit, Bash · writes requirements + ticket, never signs off |
| `qa-adversary` | adversarial-review, test-design | Read/Write, Bash · never edits requirements or decisions |
| `qa-analyst` | pairwise, test-strategy, tcm-sync, github-project | Read/Write, Bash(node, gh) |
| `qa-browser-tester` | browser-execution | `mcp__claude-in-chrome__*`, Read/Write, Bash(curl/node) |
| `qa-automation-engineer` | playwright-gen | Read/Write/Edit, Bash(npx playwright) |
| `software-engineer` | dev-* | full edit + Bash(npm, git, gh) · runs `ready-check` first, stops if not ready |

Orchestration: the main session runs `sdlc-refine-ticket` per REQ, after one epic pass per epic. Author and adversary always
run as separate subagents (fresh context) so the review stays independent. Humans: H1 answers
questions, H2 signs off (Definition of Ready), H3 confirms defects before bug issues are filed.
Several tickets can be refined in parallel; dev on a ticket starts only after its H2.

## 6. Data contracts

### 6.1 Test case (`schemas/test-case.schema.json`) — testing-principles pattern + TestRail Steps
Fields follow [testing-principles.md](testing-principles.md) §6 as mapped in
[testing-principles-bindings.md](testing-principles-bindings.md) §6: persona by ID, layer L1–L4,
risk tier, a one-line `why_layer`, and Given/When/Then at every layer. `steps` are added for L4
journey cases and any case the browser agent runs.
```json
{
  "key": "REQ-021-TC-004",
  "title": "Lead creates a run from two selected cases (journey J3)",
  "section": "Execution/Test runs",
  "persona": "PER-002",
  "layer": "L4",
  "journey": "J3",
  "risk": "Standard",
  "refs": ["REQ-021", "REQ-021.AC1", "REQ-021.AC2"],
  "technique": ["Single"],
  "why_layer": "J3 is a critical journey; L3 cases cover the rules, this proves the UI path end to end.",
  "scenario": {
    "given": ["PER-002 Test Lead signed in", "project 'Demo' with cases C1 and C2"],
    "when": "the Lead creates run 'Sprint 12' with only C1 and C2 selected",
    "then": ["run 'Sprint 12' shows 2 tests, both Untested"] },
  "steps": [
    { "action": "Open project 'Demo' and click 'Add Test Run'",
      "expected": "Add Test Run form is shown",
      "do": [ {"op":"goto","path":"/projects/{{projectId}}"},
              {"op":"click","target":{"testid":"add-run"}} ],
      "check": [ {"op":"visible","target":{"testid":"run-form"}} ] },
    { "action": "Enter name 'Sprint 12', choose 'Select specific cases', tick C1 and C2, click 'Add Run'",
      "expected": "Run 'Sprint 12' lists 2 tests, both Untested",
      "do": [ {"op":"fill","target":{"label":"Name"},"value":"Sprint 12"},
              {"op":"check","target":{"testid":"run-selection-specific"}},
              {"op":"click","target":{"role":"button","name":"Add Run"}} ],
      "check": [ {"op":"count","target":{"testid":"test-row"},"value":2} ] }
  ],
  "automation": "planned",
  "status": "draft",
  "tcm_id": null
}
```
The negative rule (zero cases selected → "Select at least one test case", REQ-021.AC3) is an L3
case against `add_run`, with a `scenario` and no `steps` (lowest layer that gives confidence).
`action`/`expected` are for humans and the browser agent; optional `do`/`check` (ops: `goto`,
`click`, `fill`, `select`, `check`, `press`, `visible`, `hidden`, `text`, `url`, `count`) let the
Playwright generator emit code deterministically. Targets prefer `testid`, then `role`+`name`,
then `label`.

### 6.2 Pairwise model (`schemas/param-model.schema.json`)
```json
{ "feature": "add_run",
  "parameters": {
    "role":       ["Admin","Lead","Tester","Viewer"],
    "selection":  ["all","specific-1","specific-many","specific-0"],
    "milestone":  ["none","open","completed"],
    "assignee":   ["none","self","other"],
    "projectState": ["active","completed"] },
  "constraints": [
    { "if": {"role":["Tester","Viewer"]}, "then": "expect_forbidden" },
    { "if": {"milestone":"completed"}, "then": "expect_error" } ],
  "seeds": [ {"role":"Lead","selection":"all","milestone":"open","assignee":"self","projectState":"active"} ] }
```
4×4×3×3×2 = 288 exhaustive combos → 16 pairwise rows. A `then` that is an object (`{"os":"macOS"}`) or
`"exclude"` removes combinations; an `expect_*` string only labels matching rows with their expected
outcome, and the generator warns when a row carries two outcomes (TP §4.4.5). Planned models: sign-in (REQ-001),
permissions (role × action × resource state, REQ-002), case form (template × priority × type ×
refs × estimate validity, REQ-012), case filters (REQ-013), add_run (REQ-021), record result
(status × comment × steps × defects, REQ-022), browser matrix (Chrome/WebKit × viewport).

### 6.3 Results (`artifacts/runs/*.results.json`)
`{ run_id, executor: "claude-in-chrome"|"playwright", started, finished, results: [{ case_key,
tcm_case_id, status_id, steps:[{status_id, actual}], comment, elapsed, evidence:[path] }] }`

## 7. The app: Test Case Manager (`test-case-repo`)

**Stack:** TypeScript monorepo (npm workspaces) · `apps/web` Vite + React + React Router +
TanStack Query · `apps/api` Express + zod + better-sqlite3 (Drizzle ORM, migrations, seed) ·
Vitest (unit) · Vitest + Supertest against an in-memory SQLite (integration) · Playwright (E2E,
Google Chrome and WebKit; no Firefox, owner decision 2026-12-07) · GitHub Actions CI (lint, typecheck, unit, integration, E2E, upload
JUnit to the app's own `import_junit`). Pipeline contract:
[cicd-requirements.md](../requirements/cicd-requirements.md).

**Domain (single-repository mode):** `users(role, api_key_hash)`, `projects`, `sections(parent_id,
display_order)`, `cases(template, priority, type, refs, estimate, preconditions, steps_json,
text_steps, text_expected, automation_status)`, `case_history`, `milestones`, `runs(milestone_id,
assignedto_id, include_all, is_completed)`, `tests(run_id, case_id, case_snapshot_json,
status_id)`, `results(test_id, status_id, comment, elapsed, defects, version, step_results_json,
created_by)`, `statuses` (1 Passed, 2 Blocked, 3 Untested, 4 Retest, 5 Failed).

**Pages:** Sign in · Projects dashboard · Project overview (runs, milestones, progress) · Test
cases (section tree + list + filters) · Case editor (Text/Steps) · Case view + history ·
Milestones · Add run (case picker) · Run view (status chart, tests list) · Test execution panel
(per-step status, Pass & Next) · Users (Admin) · My API key (every role).

**API:** TestRail-compatible subset per REQ-030 plus `import_junit` (REQ-031).

**Pure logic kept in `packages/core`** so it is unit-testable: estimate parser, status roll-up,
permission matrix, run snapshotting, filter query builder, JUnit mapper, pagination.

## 8. Test strategy for the app (initial recommendations)
Layers and rules come from [testing-principles.md](testing-principles.md) §3; how they map onto
this stack is in [testing-principles-bindings.md](testing-principles-bindings.md) §1.

| Layer | Targets (examples) | Approx. count |
|---|---|---|
| L1 Unit (Vitest) | `parseEstimate` boundaries; `rollupStatus` precedence; `can(role, action)` full matrix; JUnit name → case-id mapper; title/name validators; Steps→Text conversion | ~120 |
| L2 Integration / Contract | Drizzle repositories and migrations on SQLite; JUnit XML parsing; API JSON shape contract consumed by `qa-tcm-sync` and the Playwright TCM reporter | ~30 |
| L3 API (Supertest + in-memory SQLite) | every `/api/v2` endpoint happy/400/401/403; run snapshot immutability (REQ-021 AC5); bulk results atomicity (REQ-030 AC4); lockout after 5 failures; pagination; permissions as a 3-way persona × action × resource-state matrix | ~90 |
| L4 E2E Journey (Playwright) | the named journeys J1–J5 only (bindings §2) | ~10 |
| Agent-run (Claude in Chrome) | L4 journey cases, and the first run of every new UI case before it is automated | per release |
| Exploratory (human) | usability, design, a11y judgement; findings become tests at the lowest layer | per release |

Rule: push each behaviour to the **lowest layer that gives confidence** (TP §3.1). L4 is only for
named critical journeys, and an inverted pyramid is a defect in the suite (TP §2.2).

## 9. End-to-end demo script
1. `qa-github-project`: create REQ issues, add to Project 1 (Backlog).
2. `sdlc-refine-ticket` per REQ: `requirements-author` ↔ `qa-adversary` rounds, human answers,
   `qa-adversary` drafts cases (with `qa-pairwise` models), `qa-analyst` adds the strategy, human
   signs off → issues move to *Ready for dev*.
3. `software-engineer` builds the app slice for Epic A–C with `dev-*` skills, only for REQs where
   `ready-check` passes (unit + integration cases written first as failing tests). Seed users:
   admin/lead/tester/viewer. `qa-tcm-sync` then loads the cases into the running app (dogfooding).
4. Lead creates a run in the app; `qa-browser-tester` executes it in Chrome, records per-step
   results with screenshot evidence; failures a human confirms become GitHub bug issues.
5. `qa-automation-engineer` generates Playwright specs from the same cases; CI runs them on 3
   browsers and imports JUnit into a new run in the app.
6. Run report in the app shows manual vs automated results side by side; Project board shows all
   REQs Done.

## 10. Milestones (build order)
1. **M0 Setup** — Node LTS (done), `gh auth refresh -s project`, create `test-case-repo`, CLAUDE.md
   in both repos, board columns.
2. **M1 QA core** — schemas, `pairwise.mjs` (+ its own unit tests), refinement skills (req-author, adversarial-review, test-design, sdlc-refine-ticket, ready-check;
   done 2026-12-02), strategy skill.
3. **M2 App walking skeleton** — auth, projects, sections, cases (Steps), API keys, CI.
4. **M3 Execution** — milestones, runs, results, reporting, import_junit.
5. **M4 Automation** — Playwright framework per [e2e-framework-requirements.md](../requirements/e2e-framework-requirements.md)
   (fixtures, POM, HTML/JUnit/Allure/TCM reporters, CI), gen-playwright, browser-execution skill, tcm-sync.
6. **M5 Demo** — run the §9 script, record GIFs, write-up.

## 11. Open decisions / risks
- TestRail support docs are not machine-readable here; status IDs and template behavior follow
  third-party API clients (verify if strict compatibility matters).
- Claude in Chrome needs the extension connected and site permission for `localhost:5173`.
- Pairwise generator: build our own (no dependency, deterministic) vs `pict` (Windows binary).
  Decision: own implementation in Node, no dependency. Built as a deterministic greedy (AETG-style)
  generator rather than IPOG, because one-row-at-a-time handles constraints and seeds with one check;
  unit tests confirm full coverage by brute force and optimal sizes on known models (3^4 → 9, §6.2 → 16).
- `gh` token needs `project` scope before board automation works.
- Playwright lists Windows 11+/Server 2019+/WSL as supported; this machine is Windows 10 — verify
  local runs early, fall back to WSL (CI runs on Linux).
- Out of scope for v1: test plans with configurations, Exploratory and BDD templates, multiple
  suites, cross-project dashboards.

Canonical, editable copy of this design: https://claude.ai/artifact/NfWkA8gxSfxjTz8oxJmtQE
