#!/usr/bin/env node
// Definition-of-Ready gate for one requirement (REQ-xxx).
//
//   node scripts/ready-check.mjs REQ-021                 check; exit 0 = ready for dev
//   node scripts/ready-check.mjs REQ-021 --report        same, but never fails (coverage report only)
//   node scripts/ready-check.mjs REQ-021 --signoff "Jeff Sewell"
//        record a HUMAN sign-off: stores hashes of the requirement text and the cases file
//        in artifacts/refinement/REQ-021/ticket.md and sets status: ready.
//        Run --signoff only after a person approved the ticket in chat or on the issue.
//   --root <dir>   repo root (default: parent of this script's folder)
//
// Ready means ALL of:
//   1. The requirement exists in requirements/*.md and has at least one AC.
//   2. artifacts/refinement/REQ-xxx/ticket.md has status ready (or a later status), a signoff_by,
//      and no open Blocker/Major items ("- [ ] **Blocker**" / "- [ ] **Major**").
//   3. artifacts/cases/REQ-xxx.cases.json exists, each case is well formed, and every AC is
//      referenced by at least one non-retired case, and each case follows
//      docs/testing-principles.md (layer, persona, risk, why_layer, Given/When/Then; steps for L4).
//   4. The requirement text and the cases file have not changed since sign-off (hash match).
// Exit codes: 0 ready · 1 not ready · 2 usage or file error.

import { readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const READY_STATES = ['ready', 'in-dev', 'in-test', 'done'];
const LAYERS = ['L1', 'L2', 'L3', 'L4', 'exploratory'];
const STATUSES = ['draft', 'automated', 'quarantined', 'retired'];

function parseArgs(argv) {
  const args = { req: null, signoff: null, report: false, root: resolve(dirname(fileURLToPath(import.meta.url)), '..') };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--signoff') args.signoff = argv[++i];
    else if (a === '--report') args.report = true;
    else if (a === '--root') args.root = resolve(argv[++i]);
    else if (/^REQ-\d+$/i.test(a)) args.req = a.toUpperCase();
    else usage(`Unknown argument: ${a}`);
  }
  if (!args.req) usage('Missing requirement ID (e.g. REQ-021).');
  if (args.signoff !== null && !args.signoff?.trim()) usage('--signoff needs the approver\'s name.');
  return args;
}

function usage(msg) {
  console.error(`${msg}\nUsage: node scripts/ready-check.mjs REQ-xxx [--report] [--signoff "<name>"] [--root <dir>]`);
  process.exit(2);
}

const normalize = (s) => s.replace(/\r\n/g, '\n').split('\n').map((l) => l.trimEnd()).join('\n').trim();
const sha = (s) => createHash('sha256').update(s).digest('hex').slice(0, 16);

// Bookkeeping fields (automation, tcm_id, and status other than 'retired') change during dev and
// automation without changing what the case specifies. They are left out of the sign-off hash, so recording them needs no new sign-off.
// Retiring a case still changes the hash (status 'retired' is kept), because it needs approval.
function casesSpecHash(cases) {
  const spec = cases.map((c) => {
    const { automation, tcm_id, ...rest } = c;
    if (rest.status && rest.status !== 'retired') delete rest.status;
    return rest;
  });
  return sha(JSON.stringify(spec));
}

// Returns the requirement's section: from "### REQ-xxx" to the next "### " or "## " heading.
function findRequirement(root, req) {
  const dir = join(root, 'requirements');
  if (!existsSync(dir)) return null;
  for (const f of readdirSync(dir).filter((n) => n.endsWith('.md'))) {
    const lines = readFileSync(join(dir, f), 'utf8').replace(/\r\n/g, '\n').split('\n');
    const start = lines.findIndex((l) => new RegExp(`^###\\s+${req}\\b`).test(l));
    if (start === -1) continue;
    let end = lines.length;
    for (let i = start + 1; i < lines.length; i++) if (/^#{2,3}\s/.test(lines[i])) { end = i; break; }
    const text = lines.slice(start, end).join('\n');
    // "- ACn Moved to REQ-xxx" lines keep the number stable after a split; they need no case here.
    const acs = [...text.matchAll(/^\s*-\s+(AC\d+)\b(?!\s+Moved to\b)/gm)].map((m) => `${req}.${m[1]}`);
    return { file: `requirements/${f}`, text: normalize(text), acs: [...new Set(acs)] };
  }
  return null;
}

// Minimal front matter: flat "key: value" lines between leading --- markers.
function readTicket(path) {
  const raw = readFileSync(path, 'utf8').replace(/\r\n/g, '\n');
  const m = raw.match(/^---\n([\s\S]*?)\n---\n?/);
  const meta = {};
  if (m) for (const line of m[1].split('\n')) {
    const kv = line.match(/^([A-Za-z_]+):\s*(.*)$/);
    if (kv) meta[kv[1]] = kv[2].replace(/^["']|["']$/g, '').trim();
  }
  return { raw, meta, body: m ? raw.slice(m[0].length) : raw, hasFrontMatter: !!m };
}

function writeTicket(path, ticket, updates) {
  const meta = { ...ticket.meta, ...updates };
  const fm = Object.entries(meta).map(([k, v]) => `${k}: ${v}`).join('\n');
  writeFileSync(path, `---\n${fm}\n---\n${ticket.body.startsWith('\n') ? '' : '\n'}${ticket.body}`);
}

function loadCases(path) {
  const data = JSON.parse(readFileSync(path, 'utf8'));
  return Array.isArray(data) ? data : data.cases ?? [];
}

function checkCase(c, i) {
  const where = c?.key ?? `#${i + 1}`;
  const errs = [];
  if (!c.key || !/^REQ-\d+-TC-\d{3,}$/.test(c.key)) errs.push(`${where}: key must look like REQ-021-TC-001`);
  if (!c.title) errs.push(`${where}: missing title`);
  if (!Array.isArray(c.refs) || c.refs.length === 0) errs.push(`${where}: refs must list REQ/AC ids`);
  // docs/testing-principles.md §3, §5, §6 as bound in docs/testing-principles-bindings.md §6.
  if (!LAYERS.includes(c.layer)) errs.push(`${where}: layer must be one of ${LAYERS.join(', ')} (TP §3)`);
  if (!/^PER-\d{3}$/.test(c.persona ?? '')) errs.push(`${where}: persona must be a library ID like PER-002 (TP §5)`);
  if (!c.risk || !/^(Standard|High: .+)$/.test(c.risk)) errs.push(`${where}: risk must be "Standard" or "High: <reason>" (TP §4.3)`);
  if (!c.why_layer) errs.push(`${where}: missing why_layer (TP §6.1)`);
  const sc = c.scenario;
  if (!sc || !Array.isArray(sc.given) || sc.given.length === 0 || typeof sc.when !== 'string' || !sc.when
      || !Array.isArray(sc.then) || sc.then.length === 0) errs.push(`${where}: scenario needs given[], one when, then[] (TP §6)`);
  // Epic E deviation (owner, 2026-12-21; bindings Deviations): browser-run visual checks are L4 without a journey.
  if (c.layer === 'L4' && !c.journey && c.automation !== 'browser-run') errs.push(`${where}: an L4 case must name its critical journey (TP §3.1)`);
  if (c.layer === 'L4' || c.steps !== undefined) {
    if (!Array.isArray(c.steps) || c.steps.length === 0) errs.push(`${where}: L4 and browser-run cases need steps`);
    else c.steps.forEach((s, n) => {
      if (!s.action) errs.push(`${where} step ${n + 1}: missing action`);
      if (!s.expected) errs.push(`${where} step ${n + 1}: missing expected`);
    });
  }
  if (c.status && !STATUSES.includes(c.status)) errs.push(`${where}: status must be one of ${STATUSES.join(', ')}`);
  return errs;
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  const { root, req } = args;
  const problems = [];
  const out = (s) => console.log(s);

  const requirement = findRequirement(root, req);
  if (!requirement) { console.error(`${req} not found in requirements/*.md`); process.exit(2); }
  if (requirement.acs.length === 0) problems.push(`${req} has no acceptance criteria (- AC1 ...).`);

  const ticketPath = join(root, 'artifacts', 'refinement', req, 'ticket.md');
  const casesPath = join(root, 'artifacts', 'cases', `${req}.cases.json`);
  const ticket = existsSync(ticketPath) ? readTicket(ticketPath) : null;
  if (!ticket) problems.push(`No refinement record: artifacts/refinement/${req}/ticket.md`);

  let cases = [];
  if (!existsSync(casesPath)) problems.push(`No test cases: artifacts/cases/${req}.cases.json (cases come before dev work).`);
  else {
    try { cases = loadCases(casesPath); } catch (e) { console.error(`Cannot parse ${casesPath}: ${e.message}`); process.exit(2); }
    if (cases.length === 0) problems.push('Cases file has no cases.');
    cases.forEach((c, i) => problems.push(...checkCase(c, i)));
  }

  // AC coverage by live (non-retired) cases.
  const live = cases.filter((c) => c.status !== 'retired');
  const coverage = requirement.acs.map((ac) => ({ ac, keys: live.filter((c) => c.refs?.includes(ac)).map((c) => c.key) }));
  const uncovered = coverage.filter((r) => r.keys.length === 0).map((r) => r.ac);
  if (uncovered.length) problems.push(`ACs with no test case: ${uncovered.join(', ')}`);

  const openItems = ticket ? [...ticket.body.matchAll(/^\s*-\s+\[ \]\s+\*\*(Blocker|Major)\*\*/gm)].length : 0;
  if (openItems) problems.push(`${openItems} open Blocker/Major item(s) in ticket.md.`);

  const reqHash = sha(requirement.text);
  const casesHash = existsSync(casesPath) ? casesSpecHash(cases) : null;

  // --signoff: record a human approval, if everything except the sign-off itself holds.
  if (args.signoff !== null) {
    if (problems.length) {
      out(`Cannot sign off ${req}; fix these first:`);
      problems.forEach((p) => out(`  - ${p}`));
      process.exit(1);
    }
    writeTicket(ticketPath, ticket, {
      status: 'ready', signoff_by: args.signoff.trim(), signoff_at: new Date().toISOString(),
      req_hash: reqHash, cases_hash: casesHash,
    });
    out(`${req} signed off by ${args.signoff.trim()}: status ready (req ${reqHash}, cases ${casesHash}).`);
    process.exit(0);
  }

  if (ticket) {
    const { status, signoff_by, req_hash, cases_hash } = ticket.meta;
    if (!READY_STATES.includes(status)) problems.push(`Ticket status is "${status ?? 'missing'}", not ready.`);
    if (!signoff_by) problems.push('No human sign-off recorded (signoff_by).');
    if (req_hash && req_hash !== reqHash) problems.push(`Requirement text changed since sign-off (${req_hash} → ${reqHash}); re-refine and sign off again.`);
    if (cases_hash && casesHash && cases_hash !== casesHash) problems.push(`Cases changed since sign-off (${cases_hash} → ${casesHash}); re-review and sign off again.`);
  }

  out(`${req} (${requirement.file}) · ${requirement.acs.length} ACs · ${live.length} live cases`);
  for (const r of coverage) out(`  ${r.keys.length ? '✔' : '✖'} ${r.ac.padEnd(14)} ${r.keys.join(', ') || '— no case'}`);
  if (problems.length) {
    out(`\nNOT READY for dev:`);
    problems.forEach((p) => out(`  - ${p}`));
    process.exit(args.report ? 0 : 1);
  }
  out(`\nREADY for dev (signed off by ${ticket.meta.signoff_by} at ${ticket.meta.signoff_at}).`);
}

main();
