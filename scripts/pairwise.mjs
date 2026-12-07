#!/usr/bin/env node
// Pairwise (t-way) covering-set generator for the qa-pairwise skill (TP §4, bindings §5).
//
//   node scripts/pairwise.mjs artifacts/pairwise/REQ-021-TC-007.model.json
//        writes REQ-021-TC-007.pairs.json next to the model and prints the rows as a table
//   --strength 2|3|full   override the model's strength (default: model.strength, else 2)
//   --out <file>          where to write the rows (required when the model is not *.model.json)
//   --check               write nothing; exit 1 if the rows file is missing or out of date
//   --quiet               print only the summary line
// Exit codes: 0 ok · 1 --check found a stale or missing rows file · 2 usage or model error.
//
// Model: schemas/param-model.schema.json. Constraints:
//   { "if": {...}, "then": {...} }        rows matching `if` must also match `then` (else excluded)
//   { "if": {...}, "then": "exclude" }    rows matching `if` are excluded
//   { "if": {...}, "then": "expect_x" }   rows matching `if` are labelled expect_x; nothing excluded
// A match is { param: value | [values] }, all params must match (AND).
//
// Algorithm: deterministic greedy, one row at a time (AETG-style, no randomness). A candidate row
// starts from an uncovered t-tuple, then repeatedly takes the (parameter, value) that covers the
// most uncovered tuples, breaking ties by how many uncovered tuples that value still appears in,
// then by model order. Candidates are built from the first `width` uncovered tuples and the best
// is kept; the whole set is built for each width in CANDIDATE_WIDTHS and the smallest set wins.
// A backtracking check keeps every partial row completable under the constraints, so tuples no
// valid row can contain are excluded from coverage and reported. Output is self-checked (every row
// valid, every valid tuple covered). Same model + strength → byte-identical output.
// Why not IPOG: one-row-at-a-time handles constraints and seeds with the same completability check,
// and reaches the known optimum on small models (3^4 → 9 rows, 4×4×3×3×2 → 16).

import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const GENERATOR = 'pairwise.mjs/1';
const LABEL_RE = /^expect_[a-z0-9_]+$/;
const CANDIDATE_WIDTHS = [1, 10, 30, 60];

// ---------- model validation ----------

export function validateModel(model) {
  const errs = [];
  if (!model || typeof model !== 'object' || Array.isArray(model)) return ['model must be a JSON object'];
  if (typeof model.feature !== 'string' || !model.feature) errs.push('feature must be a non-empty string');
  const P = model.parameters;
  if (!P || typeof P !== 'object' || Array.isArray(P)) return [...errs, 'parameters must be an object of name → values[]'];
  const names = Object.keys(P);
  if (names.length < 2) errs.push('parameters needs at least 2 entries');
  for (const n of names) {
    const vals = P[n];
    if (!Array.isArray(vals) || vals.length === 0) { errs.push(`parameters.${n} must be a non-empty array`); continue; }
    if (vals.some((v) => !['string', 'number', 'boolean'].includes(typeof v))) errs.push(`parameters.${n}: values must be strings, numbers or booleans`);
    if (new Set(vals.map((v) => JSON.stringify(v))).size !== vals.length) errs.push(`parameters.${n} has duplicate values`);
  }
  if (model.strength !== undefined && ![2, 3, 'full'].includes(model.strength)) errs.push('strength must be 2, 3 or "full"');

  const has = (n, v) => Array.isArray(P[n]) && P[n].some((x) => x === v);
  const checkMatch = (m, where) => {
    if (!m || typeof m !== 'object' || Array.isArray(m) || Object.keys(m).length === 0) { errs.push(`${where} must be a non-empty object`); return; }
    for (const [n, v] of Object.entries(m)) {
      if (!(n in P)) { errs.push(`${where}: unknown parameter "${n}"`); continue; }
      const list = Array.isArray(v) ? v : [v];
      if (list.length === 0) errs.push(`${where}.${n}: empty list`);
      for (const x of list) if (!has(n, x)) errs.push(`${where}.${n}: unknown value ${JSON.stringify(x)}`);
    }
  };
  (model.constraints ?? []).forEach((c, i) => {
    const w = `constraints[${i}]`;
    if (!c || typeof c !== 'object') { errs.push(`${w} must be an object`); return; }
    checkMatch(c.if, `${w}.if`);
    if (typeof c.then === 'string') {
      if (c.then !== 'exclude' && !LABEL_RE.test(c.then)) errs.push(`${w}.then must be an object, "exclude" or a label like "expect_forbidden"`);
    } else checkMatch(c.then, `${w}.then`);
  });
  if (model.constraints !== undefined && !Array.isArray(model.constraints)) errs.push('constraints must be an array');
  if (model.seeds !== undefined && !Array.isArray(model.seeds)) errs.push('seeds must be an array');
  (Array.isArray(model.seeds) ? model.seeds : []).forEach((s, i) => {
    const w = `seeds[${i}]`;
    if (!s || typeof s !== 'object' || Array.isArray(s) || Object.keys(s).length === 0) { errs.push(`${w} must be a non-empty object`); return; }
    for (const [n, v] of Object.entries(s)) {
      if (!(n in P)) errs.push(`${w}: unknown parameter "${n}"`);
      else if (!has(n, v)) errs.push(`${w}.${n}: unknown value ${JSON.stringify(v)}`);
    }
  });
  return errs;
}

// ---------- compiled model ----------

function compile(model) {
  const names = Object.keys(model.parameters);
  const values = names.map((n) => model.parameters[n]);
  const idx = new Map(names.map((n, i) => [n, i]));
  const toMatch = (m) => Object.entries(m).map(([n, v]) => {
    const p = idx.get(n);
    const list = Array.isArray(v) ? v : [v];
    return [p, new Set(list.map((x) => values[p].indexOf(x)))];
  });
  const rules = []; // { kind: 'exclude'|'require'|'label', ifM, thenM?, label?, params }
  for (const c of model.constraints ?? []) {
    const ifM = toMatch(c.if);
    if (c.then === 'exclude') rules.push({ kind: 'exclude', ifM });
    else if (typeof c.then === 'string') rules.push({ kind: 'label', ifM, label: c.then });
    else rules.push({ kind: 'require', ifM, thenM: toMatch(c.then) });
  }
  return { names, values, idx, rules };
}

// -1 = unassigned. Returns true when the partial row already breaks a rule.
function violates(rules, row) {
  for (const r of rules) {
    if (r.kind === 'label') continue;
    let fires = true;
    for (const [p, set] of r.ifM) {
      if (row[p] === -1) { fires = false; break; } // not decided yet
      if (!set.has(row[p])) { fires = false; break; } // cannot fire
    }
    if (!fires) continue;
    if (r.kind === 'exclude') return true;
    for (const [p, set] of r.thenM) if (row[p] !== -1 && !set.has(row[p])) return true;
  }
  return false;
}

function makeCompleter(cm) {
  const memo = new Map();
  const n = cm.names.length;
  const search = (row) => {
    if (violates(cm.rules, row)) return false;
    const p = row.indexOf(-1);
    if (p === -1) return true;
    for (let v = 0; v < cm.values[p].length; v++) {
      row[p] = v;
      if (search(row)) { row[p] = -1; return true; }
    }
    row[p] = -1;
    return false;
  };
  return (row) => {
    const key = row.join(',');
    let ok = memo.get(key);
    if (ok === undefined) { ok = search(row.slice()); memo.set(key, ok); }
    return ok;
  };
}

function* combinations(arr, k, start = 0, acc = []) {
  if (acc.length === k) { yield acc.slice(); return; }
  for (let i = start; i <= arr.length - (k - acc.length); i++) {
    acc.push(arr[i]);
    yield* combinations(arr, k, i + 1, acc);
    acc.pop();
  }
}

function* product(sizes, acc = []) {
  if (acc.length === sizes.length) { yield acc.slice(); return; }
  for (let v = 0; v < sizes[acc.length]; v++) { acc.push(v); yield* product(sizes, acc); acc.pop(); }
}

const tupleKey = (ps, vs) => ps.map((p, i) => `${p}=${vs[i]}`).join('|');

function rowTupleKeys(row, t) {
  const keys = [];
  const all = row.map((_, i) => i);
  for (const ps of combinations(all, t)) keys.push(tupleKey(ps, ps.map((p) => row[p])));
  return keys;
}

function labelsFor(cm, row) {
  const out = [];
  for (const r of cm.rules) {
    if (r.kind !== 'label') continue;
    if (r.ifM.every(([p, set]) => set.has(row[p])) && !out.includes(r.label)) out.push(r.label);
  }
  return out;
}

// ---------- generation ----------

export function generate(model, opts = {}) {
  const errs = validateModel(model);
  if (errs.length) throw new ModelError(errs);
  const cm = compile(model);
  const n = cm.names.length;
  const strengthIn = opts.strength ?? model.strength ?? 2;
  if (![2, 3, 'full'].includes(strengthIn)) throw new ModelError([`strength must be 2, 3 or "full" (got ${strengthIn})`]);
  const full = strengthIn === 'full' || strengthIn >= n; // t-way over t parameters is the full set
  const t = full ? n : strengthIn;
  const canComplete = makeCompleter(cm);
  const warnings = [];

  const sizes = cm.values.map((v) => v.length);
  const exhaustive = sizes.reduce((a, b) => a * b, 1);
  if (n < 3) warnings.push(`Only ${n} parameters: TP §4.2 applies pairwise to 3 or more; consider equivalence classes or a decision table.`);

  // Every t-tuple, in deterministic order; drop the ones no valid row can contain.
  const validTuples = []; // { key, ps, vs }
  let excluded = 0;
  for (const ps of combinations([...Array(n).keys()], t)) {
    for (const vs of product(ps.map((p) => sizes[p]))) {
      const row = new Array(n).fill(-1);
      ps.forEach((p, i) => { row[p] = vs[i]; });
      if (canComplete(row)) validTuples.push({ key: tupleKey(ps, vs), ps, vs });
      else excluded++;
    }
  }
  const totalTuples = validTuples.length;
  if (totalTuples === 0) throw new ModelError(['the constraints exclude every combination; no valid row exists']);

  const toEntry = (row, id, extra) => {
    const entry = { id, values: Object.fromEntries(cm.names.map((nm, p) => [nm, cm.values[p][row[p]]])) };
    const expect = labelsFor(cm, row);
    if (expect.length) entry.expect = expect;
    if (extra?.seed) entry.seed = true;
    return entry;
  };

  // One greedy pass. Each new row is built from each of the first `width` uncovered tuples and the
  // candidate covering the most wins (first wins ties): a deterministic stand-in for AETG's random
  // candidates.
  const build = (width) => {
    const uncovered = new Map(validTuples.map((tu) => [tu.key, tu]));
    // How many uncovered tuples each (param, value) still appears in: tie-breaker toward values that matter later.
    const remaining = cm.values.map((vals) => new Array(vals.length).fill(0));
    for (const { ps, vs } of validTuples) ps.forEach((p, i) => { remaining[p][vs[i]]++; });
    const rows = [];
    const commit = (row, extra) => {
      for (const k of rowTupleKeys(row, t)) {
        const tu = uncovered.get(k);
        if (!tu) continue;
        uncovered.delete(k);
        tu.ps.forEach((p, i) => { remaining[p][tu.vs[i]]--; });
      }
      rows.push(toEntry(row, rows.length + 1, extra));
    };
    const gainOf = (row, p, v) => {
      const assigned = [];
      for (let q = 0; q < n; q++) if (q !== p && row[q] !== -1) assigned.push(q);
      if (assigned.length < t - 1) return 0;
      let g = 0;
      for (const others of combinations(assigned, t - 1)) {
        const ps = [...others, p].sort((a, b) => a - b);
        if (uncovered.has(tupleKey(ps, ps.map((q) => (q === p ? v : row[q]))))) g++;
      }
      return g;
    };
    const fill = (row) => {
      for (;;) {
        let best = null;
        for (let p = 0; p < n; p++) {
          if (row[p] !== -1) continue;
          for (let v = 0; v < sizes[p]; v++) {
            row[p] = v;
            const ok = canComplete(row);
            row[p] = -1;
            if (!ok) continue;
            const g = gainOf(row, p, v);
            const r = remaining[p][v];
            if (!best || g > best.g || (g === best.g && r > best.r)) best = { p, v, g, r };
          }
        }
        if (!best) return row; // fully assigned
        row[best.p] = best.v;
      }
    };
    const newlyCovered = (row) => rowTupleKeys(row, t).reduce((a, k) => a + (uncovered.has(k) ? 1 : 0), 0);

    (model.seeds ?? []).forEach((s, i) => {
      const row = new Array(n).fill(-1);
      for (const [nm, val] of Object.entries(s)) { const p = cm.idx.get(nm); row[p] = cm.values[p].indexOf(val); }
      if (!canComplete(row)) throw new ModelError([`seeds[${i}] breaks the constraints`]);
      commit(fill(row), { seed: true });
    });
    while (uncovered.size) {
      let best = null, tried = 0;
      for (const { ps, vs } of uncovered.values()) {
        if (tried++ >= width) break;
        const row = new Array(n).fill(-1);
        ps.forEach((p, i) => { row[p] = vs[i]; });
        fill(row);
        const c = newlyCovered(row);
        if (!best || c > best.c) best = { row, c };
      }
      commit(best.row);
    }
    return rows;
  };

  let rows = null;
  if (full) {
    rows = [];
    for (const vs of product(sizes)) if (canComplete(vs)) rows.push(toEntry(vs, rows.length + 1));
    if (model.seeds?.length) warnings.push('Strength "full" lists every valid combination; seeds are already included.');
  } else {
    // Several passes, smallest set wins (earlier width wins ties).
    for (const width of CANDIDATE_WIDTHS) {
      const r = build(width);
      if (!rows || r.length < rows.length) rows = r;
    }
    if (exhaustive <= 12) warnings.push(`The full space has only ${exhaustive} combinations: bindings §4 says use strength "full".`);
  }

  // Self-check: every row valid, every valid tuple covered.
  const rowIdx = rows.map((r) => cm.names.map((nm, p) => cm.values[p].indexOf(r.values[nm])));
  for (const ri of rowIdx) if (violates(cm.rules, ri)) throw new Error(`internal: row ${ri} breaks a constraint`);
  if (!full) {
    const covered = new Set(rowIdx.flatMap((ri) => rowTupleKeys(ri, t)));
    const missing = validTuples.filter((tu) => !covered.has(tu.key));
    if (missing.length) throw new Error(`internal: ${missing.length} tuples uncovered`);
  }

  const masked = rows.filter((r) => (r.expect?.length ?? 0) > 1).map((r) => r.id);
  if (masked.length) warnings.push(`Rows ${masked.join(', ')} carry more than one expected outcome; one may mask the other (TP §4.4.5). Consider a constraint that keeps those outcomes apart, or separate negative cases.`);

  return {
    feature: model.feature,
    generator: GENERATOR,
    model_hash: modelHash(model),
    strength: full ? 'full' : t,
    parameters: cm.names,
    rows,
    coverage: full
      ? { exhaustive, valid_rows: rows.length, excluded_by_constraints: exhaustive - rows.length }
      : { tuples_total: totalTuples, tuples_covered: totalTuples, percent: 100, excluded_by_constraints: excluded, exhaustive },
    warnings,
  };
}

export class ModelError extends Error {
  constructor(errors) { super(errors.join('\n')); this.errors = errors; }
}

export function modelHash(model) {
  return createHash('sha256').update(JSON.stringify(model)).digest('hex').slice(0, 16);
}

export function toMarkdown(result) {
  const head = ['#', ...result.parameters, 'expect'];
  const lines = [`| ${head.join(' | ')} |`, `|${head.map(() => '---').join('|')}|`];
  for (const r of result.rows) {
    const cells = [String(r.id) + (r.seed ? ' (seed)' : ''), ...result.parameters.map((p) => String(r.values[p])), (r.expect ?? []).join(', ')];
    lines.push(`| ${cells.join(' | ')} |`);
  }
  return lines.join('\n');
}

export function summary(result) {
  const c = result.coverage;
  const s = result.strength === 'full'
    ? `${result.feature}: ${result.rows.length} rows (full set of ${c.exhaustive}; ${c.excluded_by_constraints} excluded by constraints)`
    : `${result.feature}: ${result.rows.length} rows, ${result.strength}-way, ${c.tuples_covered}/${c.tuples_total} tuples (${c.percent}%), ${c.excluded_by_constraints} excluded by constraints, exhaustive ${c.exhaustive}`;
  return s;
}

export const serialize = (result) => JSON.stringify(result, null, 2) + '\n';

// ---------- CLI ----------

function usage(msg) {
  console.error(`${msg}\nUsage: node scripts/pairwise.mjs <model.json> [--strength 2|3|full] [--out <file>] [--check] [--quiet]`);
  process.exit(2);
}

function cli(argv) {
  let modelPath = null, out = null, strength, check = false, quiet = false;
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--strength') { const s = argv[++i]; strength = s === 'full' ? 'full' : Number(s); }
    else if (a === '--out') out = argv[++i];
    else if (a === '--check') check = true;
    else if (a === '--quiet') quiet = true;
    else if (a.startsWith('--')) usage(`Unknown option: ${a}`);
    else if (!modelPath) modelPath = a;
    else usage(`Unexpected argument: ${a}`);
  }
  if (!modelPath) usage('Missing model file.');
  if (!out) {
    if (!/\.model\.json$/.test(modelPath)) usage('Model is not named *.model.json; pass --out.');
    out = modelPath.replace(/\.model\.json$/, '.pairs.json');
  }
  let model;
  try { model = JSON.parse(readFileSync(modelPath, 'utf8')); }
  catch (e) { console.error(`Cannot read ${modelPath}: ${e.message}`); process.exit(2); }

  let result;
  try { result = generate(model, { strength }); }
  catch (e) {
    if (e instanceof ModelError) { console.error(`Invalid model ${modelPath}:\n- ${e.errors.join('\n- ')}`); process.exit(2); }
    throw e;
  }
  const text = serialize(result);

  if (check) {
    const current = existsSync(out) ? readFileSync(out, 'utf8').replace(/\r\n/g, '\n') : null;
    if (current === text) { console.log(`up to date: ${out}`); return 0; }
    console.error(current === null ? `missing: ${out}` : `stale: ${out} (rerun: node scripts/pairwise.mjs ${modelPath}${strength !== undefined ? ` --strength ${strength}` : ''})`);
    return 1;
  }

  writeFileSync(out, text);
  if (!quiet) console.log(toMarkdown(result) + '\n');
  console.log(summary(result));
  for (const w of result.warnings) console.log(`warning: ${w}`);
  console.log(`wrote ${out}`);
  return 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exit(cli(process.argv.slice(2)));
}
