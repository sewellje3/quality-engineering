// The schemas accept the design's own examples and reject what ready-check rejects. Run: npm test
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import Ajv from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';
import { validateModel } from '../scripts/pairwise.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const load = (p) => JSON.parse(readFileSync(join(root, p), 'utf8'));
const ajv = new Ajv({ allErrors: true, strict: true, strictRequired: false, allowUnionTypes: true });
addFormats(ajv);
const validCases = ajv.compile(load('schemas/test-case.schema.json'));
const validModel = ajv.compile(load('schemas/param-model.schema.json'));
const why = (v) => JSON.stringify(v.errors, null, 1);

// docs/architecture.md §6.1, with the L3 negative case from qa-test-design.
const L4 = {
  key: 'REQ-021-TC-004',
  title: 'Lead creates a run from two selected cases (journey J3)',
  section: 'Execution/Test runs',
  persona: 'PER-002', layer: 'L4', journey: 'J3', risk: 'Standard',
  refs: ['REQ-021', 'REQ-021.AC1', 'REQ-021.AC2'], technique: ['Single'],
  why_layer: 'J3 is a critical journey; L3 cases cover the rules, this proves the UI path end to end.',
  scenario: {
    given: ['PER-002 Test Lead signed in', "project 'Demo' with cases C1 and C2"],
    when: "the Lead creates run 'Sprint 12' with only C1 and C2 selected",
    then: ["run 'Sprint 12' shows 2 tests, both Untested"],
  },
  steps: [
    { action: "Open project 'Demo' and click 'Add Test Run'", expected: 'Add Test Run form is shown',
      do: [{ op: 'goto', path: '/projects/{{projectId}}' }, { op: 'click', target: { testid: 'add-run' } }],
      check: [{ op: 'visible', target: { testid: 'run-form' } }] },
    { action: "Enter name 'Sprint 12', choose 'Select specific cases', tick C1 and C2, click 'Add Run'",
      expected: "Run 'Sprint 12' lists 2 tests, both Untested",
      do: [{ op: 'fill', target: { label: 'Name' }, value: 'Sprint 12' },
        { op: 'check', target: { testid: 'run-selection-specific' } },
        { op: 'click', target: { role: 'button', name: 'Add Run' } }],
      check: [{ op: 'count', target: { testid: 'test-row' }, value: 2 }] },
  ],
  automation: 'planned', status: 'draft', tcm_id: null,
};
const L3 = {
  key: 'REQ-021-TC-003', title: 'add_run with no cases selected is rejected',
  persona: 'PER-002', layer: 'L3', risk: 'Standard',
  refs: ['REQ-021', 'REQ-021.AC3'], technique: ['Boundary'],
  why_layer: 'The rule is enforced by add_run across validation and service; no UI is needed to observe it.',
  scenario: {
    given: ['PER-002 Test Lead with an API key'],
    when: 'POST /api/v2/add_run/{project_id} with include_all=false and case_ids=[]',
    then: ['400 with { "error": "Select at least one test case" }'],
  },
  pairwise: { model: 'artifacts/pairwise/REQ-021-TC-003.model.json', strength: 2, rows: 'artifacts/pairwise/REQ-021-TC-003.pairs.json' },
  automation: 'planned', status: 'draft', tcm_id: null,
};
const file = (...cases) => ({ req: 'REQ-021', generated: '2026-12-07', cases });

describe('test-case.schema.json', () => {
  test('accepts the design examples', () => {
    assert.ok(validCases(file(L3, L4)), why(validCases));
  });

  test('accepts rows "pending generation" before the generator has run', () => {
    const c = structuredClone(L3);
    c.pairwise.rows = 'pending generation';
    assert.ok(validCases(file(c)), why(validCases));
  });

  // Each mutation breaks one rule that scripts/ready-check.mjs also enforces.
  const broken = {
    'bad key': (c) => { c.key = 'TC-021-4'; },
    'persona not an ID': (c) => { c.persona = 'Test Lead'; },
    'unknown layer': (c) => { c.layer = 'L5'; },
    'risk without reason': (c) => { c.risk = 'High'; },
    'empty refs': (c) => { c.refs = []; },
    'missing why_layer': (c) => { delete c.why_layer; },
    'two whens': (c) => { c.scenario.when = ['a', 'b']; },
    'empty then': (c) => { c.scenario.then = []; },
    'L4 without journey': (c) => { delete c.journey; },
    'L4 without steps': (c) => { delete c.steps; },
    'step without expected': (c) => { delete c.steps[0].expected; },
    'unknown status': (c) => { c.status = 'passed'; },
    'unknown op': (c) => { c.steps[0].do.push({ op: 'hover', target: { testid: 'x' } }); },
    'target with no locator': (c) => { c.steps[0].check[0].target = { css: '.run-form' }; },
    'unknown field': (c) => { c.priority = 'High'; },
  };
  for (const [name, mutate] of Object.entries(broken)) {
    test(`rejects: ${name}`, () => {
      const c = structuredClone(L4);
      mutate(c);
      assert.equal(validCases(file(c)), false);
    });
  }
});

describe('param-model.schema.json', () => {
  const ADD_RUN = {
    feature: 'add_run',
    parameters: {
      role: ['Admin', 'Lead', 'Tester', 'Viewer'],
      selection: ['all', 'specific-1', 'specific-many', 'specific-0'],
      milestone: ['none', 'open', 'completed'],
      assignee: ['none', 'self', 'other'],
      projectState: ['active', 'completed'],
    },
    constraints: [
      { if: { role: ['Tester', 'Viewer'] }, then: 'expect_forbidden' },
      { if: { milestone: 'completed' }, then: 'expect_error' },
      { if: { role: 'Viewer', selection: 'all' }, then: 'exclude', why: 'example' },
      { if: { role: 'Admin' }, then: { projectState: ['active'] } },
    ],
    seeds: [{ role: 'Lead', selection: 'all' }],
  };

  test('accepts the design example plus each constraint form', () => {
    assert.ok(validModel(ADD_RUN), why(validModel));
    assert.deepEqual(validateModel(ADD_RUN), []);
  });

  const broken = {
    'one parameter': (m) => { m.parameters = { a: [1, 2] }; },
    'empty values': (m) => { m.parameters.role = []; },
    'duplicate values': (m) => { m.parameters.role = ['Admin', 'Admin']; },
    'bad strength': (m) => { m.strength = 4; },
    'then label without expect_ prefix': (m) => { m.constraints[0].then = 'forbidden'; },
    'constraint without if': (m) => { delete m.constraints[0].if; },
    'empty seed': (m) => { m.seeds = [{}]; },
  };
  for (const [name, mutate] of Object.entries(broken)) {
    test(`schema and generator both reject: ${name}`, () => {
      const m = structuredClone(ADD_RUN);
      mutate(m);
      assert.equal(validModel(m), false, 'schema');
      assert.ok(validateModel(m).length > 0, 'pairwise.mjs validateModel');
    });
  }
});
