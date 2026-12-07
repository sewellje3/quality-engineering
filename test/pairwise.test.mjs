// Unit tests for scripts/pairwise.mjs. Run: npm test
// Coverage is checked by brute force here, independently of the generator's own self-check.
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { generate, validateModel, serialize, ModelError } from '../scripts/pairwise.mjs';

const SCRIPT = join(dirname(fileURLToPath(import.meta.url)), '..', 'scripts', 'pairwise.mjs');

// Design example, docs/architecture.md §6.2.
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
  ],
  seeds: [{ role: 'Lead', selection: 'all', milestone: 'open', assignee: 'self', projectState: 'active' }],
};

const uniform = (k, v) => ({
  feature: `${v}^${k}`,
  parameters: Object.fromEntries([...Array(k)].map((_, i) => [`p${i}`, [...Array(v)].map((_, j) => `v${j}`)])),
});

const BROWSERS = {
  feature: 'browser matrix',
  parameters: {
    browser: ['Chromium', 'Firefox', 'WebKit'],
    os: ['Windows', 'macOS', 'Linux'],
    viewport: ['mobile', 'desktop'],
    theme: ['light', 'dark'],
  },
  constraints: [
    { if: { browser: 'WebKit' }, then: { os: 'macOS' }, why: 'WebKit is only shipped on macOS here' },
    { if: { os: 'Linux', viewport: 'mobile' }, then: 'exclude' },
  ],
};

// ---- independent oracle ----
function combos(arr, k, start = 0, acc = [], out = []) {
  if (acc.length === k) { out.push(acc.slice()); return out; }
  for (let i = start; i < arr.length; i++) { acc.push(arr[i]); combos(arr, k, i + 1, acc, out); acc.pop(); }
  return out;
}
function allRows(params) {
  const names = Object.keys(params);
  let rows = [{}];
  for (const n of names) rows = rows.flatMap((r) => params[n].map((v) => ({ ...r, [n]: v })));
  return rows;
}
const matches = (m, row) => Object.entries(m).every(([n, v]) => (Array.isArray(v) ? v : [v]).includes(row[n]));
function isValid(model, row) {
  return (model.constraints ?? []).every((c) => {
    if (!matches(c.if, row)) return true;
    if (c.then === 'exclude') return false;
    if (typeof c.then === 'string') return true; // label only
    return matches(c.then, row);
  });
}
const key = (names, row) => names.map((n) => `${n}=${JSON.stringify(row[n])}`).join('|');
// Every t-tuple that appears in at least one valid full row must appear in the generated rows.
function assertCovers(model, rows, t) {
  const names = Object.keys(model.parameters);
  const sets = combos(names, t);
  const need = new Set(), have = new Set();
  if (model.constraints?.some((c) => typeof c.then !== 'string' || c.then === 'exclude')) {
    const valid = allRows(model.parameters).filter((r) => isValid(model, r));
    for (const r of valid) for (const s of sets) need.add(key(s, r));
  } else {
    // Nothing excluded: every value combination of every t parameters is needed.
    for (const s of sets) for (const r of allRows(Object.fromEntries(s.map((n) => [n, model.parameters[n]])))) need.add(key(s, r));
  }
  for (const r of rows) for (const s of sets) have.add(key(s, r.values));
  const missing = [...need].filter((k) => !have.has(k));
  assert.deepEqual(missing, [], `uncovered ${t}-tuples`);
  for (const r of rows) assert.ok(isValid(model, r.values), `row ${r.id} breaks a constraint: ${JSON.stringify(r.values)}`);
  return need.size;
}

describe('coverage', () => {
  test('3^4 pairwise covers every pair in the optimal 9 rows', () => {
    const m = uniform(4, 3);
    const r = generate(m);
    assertCovers(m, r.rows, 2);
    assert.equal(r.rows.length, 9);
    assert.equal(r.coverage.percent, 100);
  });

  test('design add_run model: 2-way in 16 rows (the 4×4 lower bound), seed first', () => {
    const r = generate(ADD_RUN);
    const need = assertCovers(ADD_RUN, r.rows, 2);
    assert.equal(r.coverage.tuples_total, need);
    assert.equal(r.rows.length, 16);
    assert.deepEqual(r.rows[0].values, ADD_RUN.seeds[0]);
    assert.equal(r.rows[0].seed, true);
  });

  test('3-way covers every triple (high-risk tier)', () => {
    for (const m of [uniform(4, 3), ADD_RUN]) {
      const r = generate(m, { strength: 3 });
      assertCovers(m, r.rows, 3);
      assert.equal(r.strength, 3);
    }
    assert.ok(generate(uniform(4, 3), { strength: 3 }).rows.length <= 33, '3^4 3-way stays near the optimum of 27');
    assert.ok(generate(ADD_RUN, { strength: 3 }).rows.length <= 52, 'add_run 3-way stays near the 48 lower bound');
  });

  test('larger model stays small and fast', () => {
    const m = uniform(13, 3);
    const t0 = Date.now();
    const r = generate(m);
    const ms = Date.now() - t0;
    assertCovers(m, r.rows, 2);
    assert.ok(r.rows.length <= 20, `3^13 gave ${r.rows.length} rows`);
    assert.ok(ms < 5000, `took ${ms} ms`);
  });

  test('pairs set is far smaller than the exhaustive set', () => {
    const r = generate(ADD_RUN);
    assert.equal(r.coverage.exhaustive, 288);
    assert.ok(r.rows.length < 288 / 10);
  });
});

describe('constraints', () => {
  test('then-object and exclude constraints remove combinations and are reported', () => {
    const r = generate(BROWSERS);
    assertCovers(BROWSERS, r.rows, 2);
    for (const row of r.rows) {
      if (row.values.browser === 'WebKit') assert.equal(row.values.os, 'macOS');
      assert.ok(!(row.values.os === 'Linux' && row.values.viewport === 'mobile'));
    }
    // WebKit×Windows, WebKit×Linux and Linux×mobile are impossible pairs.
    assert.equal(r.coverage.excluded_by_constraints, 3);
  });

  test('3-way respects constraints too', () => {
    const r = generate(BROWSERS, { strength: 3 });
    assertCovers(BROWSERS, r.rows, 3);
  });

  test('label constraints tag rows without excluding anything', () => {
    const r = generate(ADD_RUN);
    assert.equal(r.coverage.excluded_by_constraints, 0);
    for (const row of r.rows) {
      const want = [];
      if (['Tester', 'Viewer'].includes(row.values.role)) want.push('expect_forbidden');
      if (row.values.milestone === 'completed') want.push('expect_error');
      assert.deepEqual(row.expect ?? [], want, `row ${row.id}`);
    }
  });

  test('rows with two expected outcomes are flagged (TP §4.4.5)', () => {
    const r = generate(ADD_RUN);
    const masked = r.rows.filter((x) => (x.expect?.length ?? 0) > 1);
    assert.ok(masked.length > 0);
    assert.ok(r.warnings.some((w) => w.includes('TP §4.4.5')));
  });

  test('an exclude constraint can keep two negative outcomes apart', () => {
    const m = structuredClone(ADD_RUN);
    m.constraints.push({ if: { role: ['Tester', 'Viewer'], milestone: 'completed' }, then: 'exclude' });
    const r = generate(m);
    assertCovers(m, r.rows, 2);
    assert.ok(r.rows.every((x) => (x.expect?.length ?? 0) <= 1));
    assert.ok(!r.warnings.some((w) => w.includes('TP §4.4.5')));
  });

  test('constraints that exclude everything are a model error', () => {
    const m = { feature: 'x', parameters: { a: [1, 2], b: [1, 2], c: [1] }, constraints: [{ if: { c: 1 }, then: 'exclude' }] };
    assert.throws(() => generate(m), ModelError);
  });
});

describe('seeds', () => {
  test('a partial seed is completed and comes first', () => {
    const m = { ...uniform(4, 3), seeds: [{ p0: 'v2', p3: 'v1' }] };
    const r = generate(m);
    assertCovers(m, r.rows, 2);
    assert.equal(r.rows[0].values.p0, 'v2');
    assert.equal(r.rows[0].values.p3, 'v1');
    assert.equal(r.rows[0].seed, true);
    assert.equal(r.rows.filter((x) => x.seed).length, 1);
  });

  test('a seed that breaks a constraint is rejected', () => {
    const m = { ...BROWSERS, seeds: [{ browser: 'WebKit', os: 'Windows' }] };
    assert.throws(() => generate(m), /seeds\[0\] breaks the constraints/);
  });
});

describe('strength', () => {
  test('"full" lists every valid combination', () => {
    const r = generate(BROWSERS, { strength: 'full' });
    const valid = allRows(BROWSERS.parameters).filter((x) => isValid(BROWSERS, x));
    assert.equal(r.rows.length, valid.length);
    assert.equal(r.strength, 'full');
    assert.equal(r.coverage.exhaustive, 36);
  });

  test('model strength is used, option overrides it', () => {
    assert.equal(generate({ ...uniform(4, 3), strength: 3 }).strength, 3);
    assert.equal(generate({ ...uniform(4, 3), strength: 3 }, { strength: 2 }).strength, 2);
  });

  test('tiny spaces get a warning to use full; fewer than 3 parameters get a TP §4.2 warning', () => {
    const tiny = { feature: 't', parameters: { a: [1, 2], b: [1, 2], c: [1, 2] } };
    assert.ok(generate(tiny).warnings.some((w) => w.includes('"full"')));
    const two = { feature: 't', parameters: { a: [1, 2, 3], b: [1, 2, 3] } };
    assert.ok(generate(two).warnings.some((w) => w.includes('TP §4.2')));
  });

  test('typed values (numbers, booleans) are kept as typed', () => {
    const m = { feature: 't', parameters: { n: [0, 1, 255], flag: [true, false], s: ['x', 'y'] } };
    const r = generate(m);
    assertCovers(m, r.rows, 2);
    assert.ok(r.rows.every((x) => typeof x.values.n === 'number' && typeof x.values.flag === 'boolean'));
  });
});

describe('determinism and validation', () => {
  test('same model gives byte-identical output', () => {
    assert.equal(serialize(generate(ADD_RUN)), serialize(generate(structuredClone(ADD_RUN))));
    assert.equal(serialize(generate(BROWSERS, { strength: 3 })), serialize(generate(BROWSERS, { strength: 3 })));
  });

  test('model hash changes when the model changes', () => {
    const m = structuredClone(ADD_RUN);
    m.parameters.assignee.push('group');
    assert.notEqual(generate(m).model_hash, generate(ADD_RUN).model_hash);
  });

  test('typos in constraints and seeds are reported', () => {
    const errs = validateModel({
      feature: 'x',
      parameters: { a: [1, 2], b: ['p', 'q'], c: ['r', 'r'] },
      constraints: [{ if: { a: 3 }, then: 'exclude' }, { if: { zz: 1 }, then: { b: 'p' } }, { if: { a: 1 }, then: 'forbidden' }],
      seeds: [{ b: 'nope' }],
    });
    for (const want of ['duplicate', 'unknown value 3', 'unknown parameter "zz"', 'constraints[2].then', 'seeds[0].b']) {
      assert.ok(errs.some((e) => e.includes(want)), `expected an error mentioning ${want}; got ${errs.join(' / ')}`);
    }
  });

  test('bad strength is rejected', () => {
    assert.throws(() => generate(uniform(4, 3), { strength: 4.5 }), ModelError);
    assert.ok(validateModel({ ...uniform(4, 3), strength: 5 }).length > 0);
  });
});

describe('CLI', () => {
  const run = (...args) => spawnSync(process.execPath, [SCRIPT, ...args], { encoding: 'utf8' });

  test('writes *.pairs.json next to the model, --check passes, then fails when stale', () => {
    const dir = mkdtempSync(join(tmpdir(), 'pairwise-'));
    const model = join(dir, 'REQ-021-TC-009.model.json');
    const pairs = join(dir, 'REQ-021-TC-009.pairs.json');
    writeFileSync(model, JSON.stringify(ADD_RUN));

    assert.equal(run(model, '--check').status, 1, 'missing rows file fails --check');
    const gen = run(model);
    assert.equal(gen.status, 0, gen.stderr);
    assert.match(gen.stdout, /16 rows, 2-way, .* \(100%\)/);
    assert.match(gen.stdout, /\| 1 \(seed\) \| Lead \|/);
    assert.ok(existsSync(pairs));
    assert.deepEqual(JSON.parse(readFileSync(pairs, 'utf8')).rows, generate(ADD_RUN).rows);
    assert.equal(run(model, '--check').status, 0);

    writeFileSync(model, JSON.stringify({ ...ADD_RUN, seeds: [] }));
    const stale = run(model, '--check');
    assert.equal(stale.status, 1);
    assert.match(stale.stderr, /stale/);
  });

  test('invalid model exits 2 with the reasons', () => {
    const dir = mkdtempSync(join(tmpdir(), 'pairwise-'));
    const model = join(dir, 'bad.model.json');
    writeFileSync(model, JSON.stringify({ feature: 'x', parameters: { a: [1] } }));
    const r = run(model);
    assert.equal(r.status, 2);
    assert.match(r.stderr, /at least 2/);
  });

  test('a model not named *.model.json needs --out', () => {
    const dir = mkdtempSync(join(tmpdir(), 'pairwise-'));
    const model = join(dir, 'm.json');
    writeFileSync(model, JSON.stringify(uniform(3, 2)));
    assert.equal(run(model).status, 2);
    const out = join(dir, 'rows.json');
    assert.equal(run(model, '--out', out, '--strength', 'full', '--quiet').status, 0);
    assert.equal(JSON.parse(readFileSync(out, 'utf8')).rows.length, 8);
  });
});
