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
├─ docs/            architecture.md, testrail-reference.md
├─ requirements/    tcm-requirements.md            ← source artifacts (REQ-xxx)
│                   e2e-framework-requirements.md  ← Playwright + Allure framework (REQ-1xx)
├─ schemas/         test-case.schema.json, param-model.schema.json, test-strategy.schema.json
├─ scripts/         pairwise.mjs, gen-playwright.mjs, sync-tcm.mjs, gh-project.mjs
├─ artifacts/       (generated, committed)
│  ├─ analysis/     REQ-xxx.analysis.md            ← testability review
│  ├─ cases/        REQ-xxx.cases.json             ← test cases (TestRail Steps shape)
│  ├─ pairwise/     <feature>.model.json + .pairs.json
│  ├─ strategy/     test-strategy.md               ← unit/integration/E2E recommendations
│  └─ runs/         <date>-<run>.results.json      ← browser-agent results + evidence
└─ .claude/
   ├─ skills/       qa-* and dev-* skills (below)
   └─ agents/       qa-analyst, qa-browser-tester, qa-automation-engineer, software-engineer
```

## 3. Pipeline

```
 requirements/*.md ─┐
 GitHub issues ─────┤
                    ▼
     [qa-requirements-analysis] ──► analysis.md (ambiguities, testable ACs, risks)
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
`Backlog → Analyzed → Cases designed → Automated → Executed → Done`.

## 4. Skills (`.claude/skills/<name>/SKILL.md`)

### QA skills
| Skill | Input | Output | Notes |
|---|---|---|---|
| `qa-requirements-analysis` | requirement doc / issue | `analysis/REQ-xxx.analysis.md` | INVEST + testability checklist; flags ambiguities as questions; lists params & equivalence classes; risk score (impact × likelihood) |
| `qa-test-design` | analysis + pairwise rows | `cases/REQ-xxx.cases.json` | Techniques: equivalence partitioning, boundary values, decision tables, state transitions, error guessing, pairwise. Every case has `refs` → REQ/AC |
| `qa-pairwise` | `param-model.json` | `.pairs.json` + table | Deterministic IPOG-style generator (`scripts/pairwise.mjs`), supports constraints (`if`/`then` exclusions) and seeds (must-have rows). Reports pair coverage % |
| `qa-test-strategy` | analysis + cases | `strategy/test-strategy.md` | Places each AC at the lowest effective level: **unit** (pure logic: estimate parser, status roll-up, validation), **integration** (API + DB via Supertest, permission matrix), **E2E** (critical user journeys only). Outputs concrete test names + file paths for the dev agent |
| `qa-tcm-sync` | cases JSON | cases in the app | Uses the app's `/api/v2` (`add_section`, `add_case`, `update_case`) idempotently by `custom_key` |
| `qa-browser-execution` | run ID or cases JSON + base URL | results JSON, screenshots/GIF, results posted via `add_result_for_case` | Drives **Claude in Chrome**: one tab per run, follows steps literally, compares each expected result, marks step status, records evidence. Never guesses: unclear step → Blocked with comment |
| `qa-playwright-gen` | cases JSON | `test-case-repo/e2e/<area>/*.spec.ts` | Deterministic for structured steps (`scripts/gen-playwright.mjs`), Claude fills the rest. Uses Page Objects, `getByTestId`/`getByRole`, test title prefixed `C<id>` for result mapping. Framework contract: [e2e-framework-requirements.md](../requirements/e2e-framework-requirements.md) |
| `qa-github-project` | REQ list, artifacts | issues + Project 1 items/status | `gh issue create`, `gh project item-add`, `gh project item-edit` |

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
| `qa-analyst` | requirements-analysis, test-design, pairwise, test-strategy, tcm-sync, github-project | Read/Write, Bash(node, gh) |
| `qa-browser-tester` | browser-execution | `mcp__claude-in-chrome__*`, Read/Write, Bash(curl/node) |
| `qa-automation-engineer` | playwright-gen | Read/Write/Edit, Bash(npx playwright) |
| `software-engineer` | dev-* | full edit + Bash(npm, git, gh) |

Orchestration: the main session (or a `/qe-pipeline` command) runs them in order per REQ; analyst
and software-engineer can run in parallel once cases exist.

## 6. Data contracts

### 6.1 Test case (`schemas/test-case.schema.json`) — mirrors TestRail Steps template
```json
{
  "key": "REQ-021-TC-003",
  "title": "Create run with selected cases rejects empty selection",
  "section": "Execution/Test runs",
  "template": "steps",
  "type": "Functional",
  "priority": "High",
  "refs": ["REQ-021", "REQ-021.AC3"],
  "technique": ["boundary", "negative"],
  "level": "e2e",
  "preconditions": "Signed in as Lead; project 'Demo' has ≥1 case",
  "data": { "project": "Demo" },
  "steps": [
    { "action": "Open project 'Demo' and click 'Add Test Run'",
      "expected": "Add Test Run form is shown",
      "do": [ {"op":"goto","path":"/projects/{{projectId}}"},
              {"op":"click","target":{"testid":"add-run"}} ],
      "check": [ {"op":"visible","target":{"testid":"run-form"}} ] },
    { "action": "Choose 'Select specific cases', select none, click 'Add Run'",
      "expected": "Error 'Select at least one test case'; no run created",
      "do": [ {"op":"check","target":{"testid":"run-selection-specific"}},
              {"op":"click","target":{"role":"button","name":"Add Run"}} ],
      "check": [ {"op":"text","target":{"testid":"form-error"},"value":"Select at least one test case"} ] }
  ],
  "automation": "planned",
  "tcm_id": null
}
```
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
4×4×3×3×2 = 288 exhaustive combos → ~16–20 pairwise rows. Planned models: sign-in (REQ-001),
permissions (role × action × resource state, REQ-002), case form (template × priority × type ×
refs × estimate validity, REQ-012), case filters (REQ-013), add_run (REQ-021), record result
(status × comment × steps × defects, REQ-022), browser matrix (Chromium/Firefox/WebKit × viewport).

### 6.3 Results (`artifacts/runs/*.results.json`)
`{ run_id, executor: "claude-in-chrome"|"playwright", started, finished, results: [{ case_key,
tcm_case_id, status_id, steps:[{status_id, actual}], comment, elapsed, evidence:[path] }] }`

## 7. The app: Test Case Manager (`test-case-repo`)

**Stack:** TypeScript monorepo (npm workspaces) · `apps/web` Vite + React + React Router +
TanStack Query · `apps/api` Express + zod + better-sqlite3 (Drizzle ORM, migrations, seed) ·
Vitest (unit) · Vitest + Supertest against an in-memory SQLite (integration) · Playwright (E2E,
Chromium/Firefox/WebKit) · GitHub Actions CI (lint, typecheck, unit, integration, E2E, upload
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
(per-step status, Pass & Next) · Admin: users & API keys.

**API:** TestRail-compatible subset per REQ-030 plus `import_junit` (REQ-031).

**Pure logic kept in `packages/core`** so it is unit-testable: estimate parser, status roll-up,
permission matrix, run snapshotting, filter query builder, JUnit mapper, pagination.

## 8. Test strategy for the app (initial recommendations)
| Level | Targets (examples) | Approx. count |
|---|---|---|
| Unit (Vitest) | `parseEstimate` boundaries; `rollupStatus` precedence; `can(role, action)` full matrix; JUnit name → case-id mapper; title/name validators; Steps→Text conversion | ~120 |
| Integration (Supertest + SQLite) | every `/api/v2` endpoint happy/400/401/403; run snapshot immutability (REQ-021 AC5); bulk results atomicity (REQ-030 AC4); lockout after 5 failures; pagination contract | ~90 |
| E2E (Playwright, generated) | sign-in; author Steps case; filter cases; create run (pairwise rows); execute run with Pass & Next; close run; view report | ~25 + pairwise rows |
| Manual / agent (Claude in Chrome) | exploratory sessions, usability, a11y spot checks, and first execution of every new case before it is automated | per release |

Rule of thumb in `qa-test-strategy`: push each AC to the **lowest level that can observe the
behavior**; E2E only for journeys and UI-only behavior; permissions enforced at API are tested
at integration level with the full pairwise role × action matrix, and only sampled in E2E.

## 9. End-to-end demo script
1. `qa-github-project`: create REQ issues, add to Project 1 (Backlog).
2. `software-engineer` builds the app slice for Epic A–C with `dev-*` skills (unit +
   integration tests from §8 written first). Seed users: admin/lead/tester/viewer.
3. `qa-analyst` analyses `requirements/` → analysis, pairwise models, cases, strategy; moves
   issues to *Cases designed*; `qa-tcm-sync` loads cases into the running app (dogfooding).
4. Lead creates a run in the app; `qa-browser-tester` executes it in Chrome, records per-step
   results + GIF evidence; failures become GitHub bug issues.
5. `qa-automation-engineer` generates Playwright specs from the same cases; CI runs them on 3
   browsers and imports JUnit into a new run in the app.
6. Run report in the app shows manual vs automated results side by side; Project board shows all
   REQs Done.

## 10. Milestones (build order)
1. **M0 Setup** — Node LTS (done), `gh auth refresh -s project`, create `test-case-repo`, CLAUDE.md
   in both repos, board columns.
2. **M1 QA core** — schemas, `pairwise.mjs` (+ its own unit tests), analysis/test-design/strategy skills.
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
  Decision: own IPOG implementation in Node, validated against PICT-style examples.
- `gh` token needs `project` scope before board automation works.
- Playwright lists Windows 11+/Server 2019+/WSL as supported; this machine is Windows 10 — verify
  local runs early, fall back to WSL (CI runs on Linux).
- Out of scope for v1: test plans with configurations, Exploratory and BDD templates, multiple
  suites, cross-project dashboards.

Canonical, editable copy of this design: https://claude.ai/artifact/NfWkA8gxSfxjTz8oxJmtQE
