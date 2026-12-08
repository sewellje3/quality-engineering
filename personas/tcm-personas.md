# Persona library — Test Case Manager

Status: **accepted (2026-12-02)**, adapted from the starter set in
[../docs/testing-principles.md](../docs/testing-principles.md) §5.2. In this app, behaviour changes
with the REQ-002 role and with how the actor signs in, so those are the persona attributes. Every
attribute that can change behaviour is a candidate pairwise parameter (TP §5.1).

Rules (TP §5.1): test cases reference personas by ID and never redefine them. Add a persona only
when it changes system behaviour, and only with human approval (bindings §7). No backstory.

```yaml
persona: PER-001
name: Admin
role: Admin (REQ-002)
context:
  auth: ui-session
  permissions: [manage_projects_users, manage_milestones_runs, edit_cases_sections, record_results, view]
goal: Set up projects and users so the team can work
---
persona: PER-002
name: Test Lead
role: Lead (REQ-002)
context:
  auth: ui-session
  permissions: [manage_milestones_runs, edit_cases_sections, record_results, view]
goal: Plan milestones and runs and track progress
---
persona: PER-003
name: Tester
role: Tester (REQ-002)
context:
  auth: ui-session
  permissions: [edit_cases_sections, record_results, view]
goal: Write test cases and record results
---
persona: PER-004
name: Viewer (restricted user)
role: Viewer (REQ-002)
context:
  auth: ui-session
  permissions: [view]
goal: Read progress without changing anything; the negative-authorization persona
---
persona: PER-005
name: Signed-out visitor
role: none
context:
  auth: none
  permissions: []
goal: Reach the app; must be sent to Sign in (REQ-005.AC4)
---
persona: PER-006
name: Integration client (system actor)
role: API user of any REQ-002 role; role varies per case
context:
  auth: api-key            # Basic base64(email:apikey), REQ-003
  ui: false
goal: Sync cases and post results through /api/v2 (qa-tcm-sync, Playwright TCM reporter, CI import)
```

Test accounts for PER-001 to PER-004 are the seeded users admin, lead, tester and viewer in
`test-case-repo`. Their credentials come from the seed or `.env` and are never written into cases.
