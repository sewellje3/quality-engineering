# Requirements: CI/CD build and test pipeline (`test-case-repo/.github`)

Status: **Draft v1 (2026-12-02)** · Companion to [../docs/architecture.md](../docs/architecture.md),
[tcm-requirements.md](tcm-requirements.md) and [e2e-framework-requirements.md](e2e-framework-requirements.md).

## 0. Purpose and scope
This document specifies the GitHub Actions workflows that build and test the Test Case Manager (TCM)
in `test-case-repo`. It covers when each workflow runs, which jobs gate a merge to `main`, and how build
outputs, test reports and evidence are kept. An implementing session builds the workflows from this document.

- **Location:** `test-case-repo/.github/workflows/`, `.github/actions/` (composite actions),
  `.github/dependabot.yml`, and the branch rules on `main`.
- **IDs:** this document uses the reserved block **REQ-200 to REQ-299** (`REQ-2xx.ACn`), so the QA
  skills can analyse the pipeline the same way they analyse the app. These IDs do not overlap the app's
  REQ-001 to REQ-031 or the E2E framework's REQ-100 to REQ-199.
- **Division of labour with the E2E doc:** the E2E doc owns how the Playwright job behaves: install,
  sharding, reporters, TCM import and flakiness (REQ-131, REQ-134, REQ-143, REQ-144). This document owns
  the pipeline around it: triggers, the job graph, required checks, and the build, unit and integration
  stages. Where the two meet, this document references REQ-1xx and does not restate it.
- **In scope:** PR, `main` and nightly workflows; install and caching; lint, typecheck, unit tests,
  integration tests, build; the E2E stage as a gate; reports and artifacts; branch protection; secrets and
  permissions; dependency updates; a versioned release build.
- **Out of scope (v1):** deploying to a hosted environment, container images, database migrations
  against a shared database, and performance testing beyond REQ-141.
- **References (docs.github.com):** Workflow syntax, Events that trigger workflows, Using concurrency,
  Caching dependencies, Storing workflow data as artifacts, Workflow commands (job summaries),
  Automatic token authentication (`GITHUB_TOKEN` permissions), Protected branches / rulesets,
  Dependabot configuration. Actions: `actions/checkout`, `actions/setup-node`, `actions/cache`,
  `actions/upload-artifact`, `actions/download-artifact`.

Target tree:
```
test-case-repo/.github/
├─ workflows/
│  ├─ ci.yml               pull_request + push to main: install → static → unit → integration → build → e2e-smoke
│  ├─ nightly.yml          schedule + workflow_dispatch: full E2E regression matrix (REQ-143.AC3)
│  └─ release.yml          tag v*.*.*: build, test, attach artifacts to a GitHub Release
├─ actions/
│  └─ setup/action.yml     composite: setup-node (from .nvmrc) + npm cache + npm ci
├─ dependabot.yml
└─ CODEOWNERS              (optional) .github/ owned by the repo owner
```

---

## Epic K — Pipeline structure

### REQ-200 Workflows and triggers
- AC1 `ci.yml` runs on `pull_request` to `main` and on `push` to `main`. It skips when the change
  touches only Markdown (`paths-ignore: ['**/*.md', 'docs/**']`), but `.github/**` changes always run it.
- AC2 `nightly.yml` runs on `schedule` (once a day, outside working hours UTC) and on `workflow_dispatch`
  with an optional `browsers` input.
- AC3 `release.yml` runs on a pushed tag matching `v*.*.*`.
- AC4 Every workflow can also be started by `workflow_dispatch`, so a run can be repeated without a new commit.
- AC5 Workflows from forks get no secrets and a read-only token. Jobs that need secrets (the TCM import)
  are skipped, and the PR check still reports.

### REQ-201 Job graph (`ci.yml`)
- AC1 Jobs and dependencies: `install` → `static` (lint, typecheck, format check) and `unit` and `integration`
  in parallel → `build` → `e2e-smoke`.
- AC2 `build` needs `static`, `unit` and `integration` to pass. `e2e-smoke` needs `build` and runs
  against the built app, not the dev server.
- AC3 A final `ci-ok` job with `needs:` all of the above and `if: ${{ always() }}` fails if any
  needed job failed or was cancelled. Branch protection requires `ci-ok` only (REQ-220.AC1), so renaming
  or adding a job does not break the required check.
- AC4 Each job has a `timeout-minutes` (static 10, unit 10, integration 15, build 10, e2e-smoke 15).

### REQ-202 Concurrency
- AC1 `ci.yml` uses `concurrency: { group: ci-${{ github.workflow }}-${{ github.ref }}, cancel-in-progress: true }`
  for pull requests, so a new push cancels the old run.
- AC2 Runs on `main`, nightly runs and releases are never cancelled by a newer run (`cancel-in-progress: false`).

### REQ-203 Runner and toolchain
- AC1 Jobs run on `ubuntu-latest`. The Node version comes from `.nvmrc` (Node LTS) via
  `actions/setup-node` with `node-version-file`, so CI and the Windows dev machine use the same major.
- AC2 Third-party actions are pinned to a full commit SHA with the version in a comment. GitHub-owned
  `actions/*` may be pinned to a major tag.
- AC3 An optional `windows-latest` job runs `unit` on `main` only. It does not block merges and catches
  path and line-ending problems early (see Risks).

## Epic L — Build and test stages

### REQ-210 Install and caching
- AC1 Dependencies are installed with `npm ci` at the repo root (npm workspaces). `npm install` is never
  used in CI, and the job fails if `package-lock.json` is missing or out of date.
- AC2 The npm cache is keyed on the hash of `package-lock.json` (`setup-node` `cache: npm`).
- AC3 The shared steps live in the composite action `.github/actions/setup`, so every job installs the same way.
- AC4 Playwright browser caching and install follow REQ-143.AC1.

### REQ-211 Static checks (`static` job)
- AC1 `npm run lint` runs ESLint over all workspaces with zero warnings allowed (`--max-warnings 0`).
- AC2 `npm run typecheck` runs `tsc --noEmit` (or `tsc -b`) for `apps/web`, `apps/api`,
  `packages/core` and `e2e`.
- AC3 `npm run format:check` (Prettier `--check`) fails on unformatted files.
- AC4 Lint and typecheck problems appear as PR annotations on the changed lines.

### REQ-212 Unit tests (`unit` job)
- AC1 `npm run test:unit` runs Vitest for `packages/core`, `apps/web` and `apps/api` with no watch mode
  (`vitest run`).
- AC2 Vitest writes JUnit (`results/unit-junit.xml`) and coverage (`coverage/`, `lcov` + `json-summary`).
- AC3 Coverage thresholds for `packages/core`: lines 90 %, branches 85 %. Other workspaces: lines 70 %.
  The job fails below the threshold.
- AC4 Tests do not touch the network or the file system outside the OS temp folder. `.only` fails the
  run (Vitest `allowOnly: false` in CI).

### REQ-213 Integration tests (`integration` job)
- AC1 `npm run test:integration` runs Vitest + Supertest against `apps/api` with an in-memory SQLite
  database. Each test file gets a fresh database with migrations applied and the seed loaded.
- AC2 Migrations are applied from scratch on an empty database in this job, and the job fails if a
  migration fails or if Drizzle reports schema drift between the schema files and the migrations.
- AC3 JUnit goes to `results/integration-junit.xml` and coverage is merged with REQ-212's report.
- AC4 The L3 permission rows (role × action × resource state) of REQ-002 and of each feature REQ's
  permission AC (REQ-002 action catalogue) run here (architecture §8).

### REQ-214 Build (`build` job)
- AC1 `npm run build` builds `packages/core`, `apps/api` (compiled JS) and `apps/web` (Vite production bundle).
- AC2 The build output is uploaded as artifact `app-build` (retention 7 days), and `e2e-smoke` downloads it
  instead of rebuilding.
- AC3 The build fails on any TypeScript or Vite error. Bundle size of `apps/web` is written to the job
  summary, and an increase of more than 10 % over `main` adds a warning annotation (non-blocking).

### REQ-215 E2E stage
- AC1 `e2e-smoke` starts the built API and serves the built web app, then runs `npm run e2e:smoke` on
  Chrome as defined in REQ-143.AC2 and REQ-144.AC1 and AC3.
- AC2 The full regression matrix, merge and TCM import run in `nightly.yml` and on `push` to `main`, as
  defined in REQ-143.AC3 and REQ-131.
- AC3 A failed `e2e-smoke` blocks the merge through `ci-ok` (REQ-201.AC3). The nightly regression does not
  block merges. A red nightly opens or updates one GitHub issue labelled `ci-nightly` (REQ-232).

## Epic M — Merge gates and reporting

### REQ-220 Branch protection on `main`
- AC1 A ruleset on `main` requires a pull request, the `ci-ok` status check, and an up-to-date branch
  before merging.
- AC2 Force pushes and branch deletion on `main` are blocked. Admins follow the same rules.
- AC3 Squash merge is the only merge method, and the PR title follows Conventional Commits
  (`feat:`, `fix:`, `test:`, `ci:`, `docs:` …), checked by a PR-title job inside `ci-ok`.
- AC4 Changes under `.github/` need a review from CODEOWNERS when more than one person has write access.

### REQ-221 Reports and artifacts
- AC1 Every test job uploads its JUnit and coverage with `if: ${{ !cancelled() }}`, so results survive
  a failed step.
- AC2 Artifact retention: test reports and coverage 14 days, build 7 days, release artifacts permanent
  (attached to the Release).
- AC3 Each job writes a short Markdown table to `$GITHUB_STEP_SUMMARY`: tests passed / failed / skipped,
  duration, and coverage for unit and integration. E2E summaries follow REQ-134.AC6 and REQ-144.AC2.
- AC4 Failed unit and integration tests show as annotations on the PR (a JUnit reporter action or Vitest's
  `github-actions` reporter).

### REQ-222 Secrets and token permissions
- AC1 Each workflow sets `permissions: contents: read` at the top. Jobs that need more widen it at the job level
  only (for example `checks: write` for annotations, `issues: write` for REQ-232, `contents: write` for releases).
- AC2 Secrets (`TCM_API_KEY`, `TCM_URL`, …) live in GitHub Actions secrets or an environment called `tcm`
  and are never printed. REQ-143.AC4 applies to the E2E jobs.
- AC3 No workflow uses `pull_request_target` to run code from the PR.

## Epic N — Maintenance and release

### REQ-230 Dependency updates
- AC1 Dependabot opens weekly grouped PRs for npm (one group for dev dependencies, one for runtime) and
  monthly PRs for `github-actions`.
- AC2 Dependabot PRs go through the same `ci-ok` gate. `@playwright/test` updates also need the nightly
  regression to pass before merging.

### REQ-231 Release build (`release.yml`)
- AC1 On a `v*.*.*` tag, the workflow runs the full `ci.yml` job set (reused via `workflow_call`), then builds
  and attaches `test-case-repo-<version>.zip` (API build, web bundle, migrations, seed script, `package.json`
  and lock file) to a GitHub Release.
- AC2 Release notes are generated from merged PR titles since the last tag.
- AC3 The tag version must match the root `package.json` version, or the workflow fails before building.

### REQ-232 Pipeline health
- AC1 A failed nightly or `main` run opens a GitHub issue labelled `ci-nightly` (or comments on the open one)
  with the run link and the failing jobs. The next green run closes it.
- AC2 The README shows status badges for `ci.yml` and `nightly.yml`.
- AC3 `test-case-repo/CLAUDE.md` lists the npm scripts CI calls, so an agent can reproduce any CI job
  locally in PowerShell with the same command.

## Non-functional requirements
- NFR-C1 PR feedback: `ci-ok` reports within 10 min at p90 for a typical PR (warm cache).
- NFR-C2 A green `main` stays green: a rerun of the same commit gives the same result (no
  order-dependent or time-dependent tests; see REQ-144 for E2E).
- NFR-C3 Every CI job can be reproduced locally with one npm script (REQ-232.AC3).
- NFR-C4 Logs, summaries and artifacts contain no secrets or real personal data (seed data only).

## Risks and open items
- **Windows vs Linux:** developers run on Windows 10 and CI on Linux. Watch for path case, line endings
  (add `.gitattributes` with `* text=auto eol=lf`) and `better-sqlite3` native builds. REQ-203.AC3 is the
  early warning.
- **Private repo minutes:** `test-case-repo` is private, so Actions minutes are metered. The nightly
  2-browser matrix is the largest cost. Reduce the shard count or the browsers if the monthly quota runs low.
- **Order of work:** REQ-200 to REQ-214 and REQ-220 can land in M2 (walking skeleton). REQ-215 needs the
  E2E framework (M4). REQ-231 can wait until there is something to release.
- **Open:** whether to add a hosted preview deployment per PR (out of scope for v1).
