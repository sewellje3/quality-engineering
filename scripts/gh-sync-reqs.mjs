#!/usr/bin/env node
// Sync requirements/*.md to GitHub issues and the Project board.
//
//   node scripts/gh-sync-reqs.mjs                      dry run: print the plan, change nothing
//   node scripts/gh-sync-reqs.mjs --preview out.md     dry run, and write every generated issue body to out.md
//   node scripts/gh-sync-reqs.mjs --apply              make the changes
//   --only REQ-001,REQ-010-REQ-013,EPIC-A,NFR-1        limit to these items (pilot runs)
//   --no-project                                       skip the Project board
//   --config <file>                                    default: scripts/gh-sync-reqs.config.json
//   --repo owner/name                                  override the config's target repo
//
// One issue per REQ, per NFR and per epic. The md files are the source of truth: each issue body is
// generated and carries a marker <!-- req-sync KEY hash=… -->, so reruns update instead of duplicating.
// The sync never closes, deletes or unlabels anything. When a requirement that was already signed off
// (ticket status ready or later) has changed since its sign-off (ready-check's req_hash), it comments on
// the issue and moves the board item back to the reopen status; ready-check fails until the ticket is
// refined and signed off again.
// Exit codes: 0 ok · 1 errors (apply) or refused · 2 usage or config error.

import { readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const READY_STATES = ['ready', 'in-dev', 'in-test', 'done'];
const MARKER_RE = /<!-- req-sync (\S+) hash=([0-9a-f]+) -->/;
const KEY_TITLE_RE = /^(REQ-\d+|NFR-[A-Z]*\d+|EPIC [A-Z])\b/;

// ---------- args ----------
function parseArgs(argv) {
  const a = { apply: false, project: true, only: null, preview: null, repo: null,
    config: join(ROOT, 'scripts', 'gh-sync-reqs.config.json') };
  for (let i = 0; i < argv.length; i++) {
    const x = argv[i];
    if (x === '--apply') a.apply = true;
    else if (x === '--no-project') a.project = false;
    else if (x === '--only') a.only = (argv[++i] || '').split(',').map((s) => s.trim()).filter(Boolean);
    else if (x === '--preview') a.preview = argv[++i];
    else if (x === '--repo') a.repo = argv[++i];
    else if (x === '--config') a.config = resolve(argv[++i]);
    else usage(`Unknown argument: ${x}`);
  }
  if (a.only && !a.only.length) usage('--only needs a list of keys.');
  return a;
}
function usage(msg) {
  console.error(`${msg}\nUsage: node scripts/gh-sync-reqs.mjs [--apply] [--preview <file>] [--only KEYS] [--no-project] [--repo owner/name] [--config <file>]`);
  process.exit(2);
}

// ---------- helpers ----------
const normalize = (s) => s.replace(/\r\n/g, '\n').split('\n').map((l) => l.trimEnd()).join('\n').trim();
const sha = (s) => createHash('sha256').update(s).digest('hex').slice(0, 16);
const slug = (h) => h.trim().toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, '').replace(/\s/g, '-');
const keyNum = (k) => Number((k.match(/(\d+)$/) || [])[1]);

let lastMutation = 0;
function throttle() { // stay under GitHub's ~80 content-creating requests per minute
  const wait = lastMutation + 800 - Date.now();
  if (wait > 0) Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, wait);
  lastMutation = Date.now();
}
function gh(args, { input, allowFail = false, mutate = false } = {}) {
  if (mutate) throttle();
  const r = spawnSync('gh', args, { encoding: 'utf8', input, maxBuffer: 1 << 26 });
  if (r.error) throw new Error(`Cannot run gh: ${r.error.message}`);
  if (r.status !== 0) {
    const err = (r.stderr || r.stdout || '').trim().split('\n').slice(0, 3).join(' ');
    if (allowFail) return { ok: false, err };
    throw new Error(`gh ${args.slice(0, 3).join(' ')} … failed: ${err}`);
  }
  return { ok: true, out: r.stdout };
}
const ghJson = (args, opts) => { const r = gh(args, opts); return r.ok ? JSON.parse(r.out || 'null') : r; };
function ghList(path) { // every element of a paginated REST list
  const r = gh(['api', '--paginate', path, '--jq', '.[] | tojson']);
  return r.out.split('\n').filter(Boolean).map((l) => JSON.parse(l));
}
const ghApi = (method, path, body) => ghJson(['api', '-X', method, path, '--input', '-'],
  { input: JSON.stringify(body ?? {}), mutate: true });
const git = (args) => { const r = spawnSync('git', args, { cwd: ROOT, encoding: 'utf8' }); return r.status === 0 ? r.stdout.trim() : null; };

// ---------- parse requirements ----------
function parseDoc(file, docCfg) {
  const rel = `requirements/${file}`;
  const lines = readFileSync(join(ROOT, rel), 'utf8').replace(/\r\n/g, '\n').split('\n');
  const items = [];
  const isHeading = (l) => /^#{2,3}\s/.test(l);
  let epic = null, nfrSection = null;
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i];
    let m;
    if ((m = l.match(/^##\s+(.*)$/))) {
      const h = m[1].trim();
      nfrSection = /non-functional/i.test(h) ? h : null;
      const em = h.match(/^Epic\s+([A-Z])\s*[—–-]+\s*(.+)$/);
      epic = null;
      if (em) {
        let j = i + 1; const intro = [];
        while (j < lines.length && !isHeading(lines[j])) intro.push(lines[j++]);
        epic = { key: `EPIC-${em[1]}`, kind: 'epic', title: `EPIC ${em[1]} — ${em[2].trim()}`, doc: docCfg.key,
          file: rel, heading: h, anchor: slug(h), text: normalize(intro.join('\n')), children: [] };
        items.push(epic);
      }
      continue;
    }
    if ((m = l.match(/^###\s+(REQ-\d+)\s+(.*)$/))) {
      let j = i + 1; const body = [];
      while (j < lines.length && !isHeading(lines[j])) body.push(lines[j++]);
      const heading = l.replace(/^###\s+/, '').trim();
      const item = { key: m[1], kind: 'req', title: heading, doc: docCfg.key, file: rel, heading,
        anchor: slug(heading), text: normalize(body.join('\n')), epic: epic?.key ?? null };
      item.acs = parseAcs(item.text, /^\s*-\s+(AC\d+)\b\s*(.*)$/);
      items.push(item);
      epic?.children.push(item.key);
      continue;
    }
    if (nfrSection && (m = l.match(/^-\s+(NFR-[A-Z]*\d+)\s+(.*)$/))) {
      const text = [m[2]];
      for (let j = i + 1; j < lines.length && /^\s+\S/.test(lines[j]); j++) text.push(lines[j].trim());
      const full = text.join(' ');
      let short = full.split(/(?<=\.)\s/)[0].replace(/\.$/, '');
      if (short.length > 80) short = short.slice(0, 77).trimEnd() + '…';
      items.push({ key: m[1], kind: 'nfr', title: `${m[1]} ${short}`, doc: docCfg.key, file: rel,
        heading: nfrSection, anchor: slug(nfrSection), text: full });
    }
  }
  return items;
}

// AC id → normalized text (bullet plus its indented continuation lines). Works on doc text and on
// issue bodies (where ACs are rendered as "- [ ] **AC1** …").
function parseAcs(text, re) {
  const acs = new Map(); let cur = null;
  for (const l of text.split('\n')) {
    const m = l.match(re);
    if (m) { cur = { id: m[1], parts: [m[m.length - 1]], checked: /\[x\]/i.test(l) }; acs.set(cur.id, cur); }
    else if (cur && /^\s+\S/.test(l) && !/^\s*-\s/.test(l)) cur.parts.push(l.trim());
    else cur = null;
  }
  return new Map([...acs].map(([id, v]) => [id, { text: v.parts.join(' ').trim(), checked: v.checked }]));
}
const BODY_AC_RE = /^\s*-\s+\[[ xX]\]\s+\*\*(AC\d+)\*\*\s*(.*)$/;

function contentHash(item) {
  const extra = item.kind === 'epic' ? item.children.join(',') : (item.epic ?? '');
  return sha(normalize(`${item.title}\n${extra}\n${item.text}`));
}

function ticketStatus(key) {
  const p = join(ROOT, 'artifacts', 'refinement', key, 'ticket.md');
  if (!existsSync(p)) return null;
  const m = readFileSync(p, 'utf8').replace(/\r\n/g, '\n').match(/^---\n[\s\S]*?^status:\s*(\S+)[\s\S]*?\n---/m);
  return m ? m[1].replace(/^["']|["']$/g, '') : null;
}

// A signed-off ticket needs re-refinement only when its requirement text changed since the sign-off,
// which is what ready-check checks (req_hash). An issue body that is merely behind the md file (for
// example, the first sync after the refinement PR merged) is not a reason to reopen the ticket.
function signoffStale(key) {
  const r = spawnSync(process.execPath, [join(ROOT, 'scripts', 'ready-check.mjs'), key], { encoding: 'utf8' });
  return /Requirement text changed since sign-off/.test(`${r.stdout}${r.stderr}`);
}

// ---------- render ----------
function renderBody(item, ctx, oldBody) {
  const link = `https://github.com/${ctx.cfg.sourceRepo}/blob/${ctx.ref}/${item.file}#${item.anchor}`;
  const out = [`> **Source:** [${item.file} › ${item.heading}](${link}) at \`${ctx.ref.slice(0, 7)}\`.`,
    '> This body is generated by `scripts/gh-sync-reqs.mjs`: edit the requirement in the md file, not here. Discuss in comments.', ''];
  if (item.kind === 'req') {
    const checked = oldBody ? parseAcs(oldBody, BODY_AC_RE) : new Map();
    for (const l of item.text.split('\n')) {
      const m = l.match(/^(\s*)-\s+(AC\d+)\b\s*(.*)$/);
      out.push(m ? `${m[1]}- [${checked.get(m[2])?.checked ? 'x' : ' '}] **${m[2]}** ${m[3]}` : l);
    }
    out.push('', '---');
    if (item.epic) out.push(`**Epic:** ${ctx.byKey.get(item.epic)?.title ?? item.epic}`);
    out.push(`**Refinement:** \`artifacts/refinement/${item.key}/ticket.md\` · **Test cases:** \`artifacts/cases/${item.key}.cases.json\``,
      `**Definition of Ready:** \`node scripts/ready-check.mjs ${item.key}\` exits 0. PRs use \`Refs #<this issue>\`; the issue closes when browser verification passes.`);
  } else if (item.kind === 'epic') {
    if (item.text) out.push(item.text, '');
    out.push('REQs in this epic (linked as sub-issues):', ...item.children.map((k) => `- ${ctx.byKey.get(k)?.title ?? k}`));
  } else {
    out.push(item.text, '', `Non-functional: applies across the ${item.doc} requirements. Test cases cover it with \`refs: ["${item.key}"]\`.`);
  }
  out.push('', `<!-- req-sync ${item.key} hash=${contentHash(item)} -->`);
  return out.join('\n');
}

function acDiff(oldBody, item) {
  const before = parseAcs(oldBody, BODY_AC_RE), after = item.acs ?? new Map();
  const added = [...after.keys()].filter((k) => !before.has(k));
  const removed = [...before.keys()].filter((k) => !after.has(k));
  const changed = [...after.keys()].filter((k) => before.has(k) && before.get(k).text !== after.get(k).text);
  return { added, removed, changed };
}

// ---------- expand key specs ----------
function expand(specs, allKeys) {
  const out = new Set();
  for (const s of specs) {
    const r = s.match(/^(REQ-\d+)-(REQ-\d+)$/);
    if (r) { const [lo, hi] = [keyNum(r[1]), keyNum(r[2])];
      allKeys.filter((k) => k.startsWith('REQ-') && keyNum(k) >= lo && keyNum(k) <= hi).forEach((k) => out.add(k)); }
    else out.add(s.toUpperCase());
  }
  return [...out];
}

// ---------- main ----------
function main() {
  const args = parseArgs(process.argv.slice(2));
  if (!existsSync(args.config)) usage(`Config not found: ${args.config}`);
  const cfg = JSON.parse(readFileSync(args.config, 'utf8'));
  const repo = args.repo || cfg.repo;
  const warnings = [];

  // Parse
  let items = [];
  // Config order decides creation order, so issue numbers follow the docs (app, E2E, CI/CD).
  for (const f of readdirSync(join(ROOT, 'requirements')).filter((n) => n.endsWith('.md') && !cfg.docs[n]))
    warnings.push(`requirements/${f} is not in config.docs; skipped.`);
  for (const f of Object.keys(cfg.docs)) {
    if (!existsSync(join(ROOT, 'requirements', f))) { warnings.push(`config.docs lists ${f}, which does not exist.`); continue; }
    items.push(...parseDoc(f, cfg.docs[f]));
  }
  const allKeys = items.map((i) => i.key);
  const dupes = allKeys.filter((k, i) => allKeys.indexOf(k) !== i);
  if (dupes.length) { console.error(`Duplicate keys in requirements: ${[...new Set(dupes)].join(', ')}`); process.exit(2); }
  const byKey = new Map(items.map((i) => [i.key, i]));

  // Milestones and dependencies from config
  const milestoneOf = new Map();
  for (const ms of cfg.milestones) for (const k of expand(ms.reqs, allKeys)) {
    if (!byKey.has(k)) warnings.push(`Milestone "${ms.title}" lists ${k}, which is not in the requirements.`);
    else if (milestoneOf.has(k)) warnings.push(`${k} is in two milestones ("${milestoneOf.get(k)}", "${ms.title}"); using the first.`);
    else milestoneOf.set(k, ms.title);
  }
  for (const i of items) {
    if (i.kind === 'nfr') milestoneOf.set(i.key, cfg.docs[i.file.replace('requirements/', '')].nfrMilestone);
    if (i.kind === 'req' && !milestoneOf.has(i.key)) warnings.push(`${i.key} has no milestone in the config.`);
  }
  const blockedBy = [];
  for (const [k, list] of Object.entries(cfg.blockedBy || {})) for (const b of expand(list, allKeys)) {
    if (!byKey.has(k) || !byKey.has(b)) warnings.push(`blockedBy ${k} ← ${b}: unknown key; skipped.`);
    else blockedBy.push([k, b]);
  }

  // --only
  let selected = items;
  if (args.only) {
    const want = new Set(expand(args.only, allKeys).map((k) => k.replace(/^EPIC ([A-Z])$/, 'EPIC-$1')));
    for (const k of want) if (!byKey.has(k)) warnings.push(`--only ${k}: not found.`);
    selected = items.filter((i) => want.has(i.key));
  }
  const inScope = new Set(selected.map((i) => i.key));

  // Source ref for links
  const head = git(['rev-parse', 'HEAD']);
  const pushed = !!git(['branch', '-r', '--contains', 'HEAD']);
  const dirty = !!git(['status', '--porcelain', '--', 'requirements']);
  const ctx = { cfg, ref: head || 'main', byKey };

  // Remote state
  const repoCheck = gh(['api', `repos/${repo}`, '--jq', '.full_name'], { allowFail: true });
  const repoExists = repoCheck.ok;
  let labels = [], milestones = [], issues = [];
  if (repoExists) {
    labels = ghList(`repos/${repo}/labels?per_page=100`).map((l) => l.name);
    milestones = ghList(`repos/${repo}/milestones?state=all&per_page=100`);
    issues = ghList(`repos/${repo}/issues?state=all&per_page=100`).filter((i) => !i.pull_request);
  }
  const issueByKey = new Map();
  for (const iss of issues) {
    const m = (iss.body || '').match(MARKER_RE);
    if (m) { issueByKey.set(m[1], { ...iss, syncHash: m[2] }); continue; }
    const t = iss.title.match(KEY_TITLE_RE);
    if (t) {
      const k = t[1].replace(/^EPIC ([A-Z])$/, 'EPIC-$1');
      if (byKey.has(k) && !issueByKey.has(k)) { issueByKey.set(k, { ...iss, syncHash: null });
        warnings.push(`#${iss.number} "${iss.title}" has no sync marker; it will be adopted and its body replaced.`); }
    }
  }
  for (const [k, iss] of issueByKey) if (!byKey.has(k))
    warnings.push(`#${iss.number} ${k} is no longer in the requirements. Not closed: decide by hand.`);

  // Board state
  let board = null;
  if (args.project) {
    const p = ghJson(['project', 'view', String(cfg.project.number), '--owner', cfg.project.owner, '--format', 'json'], { allowFail: true });
    if (p.ok === false) warnings.push(`Project board not readable (${p.err}); board steps skipped. Try: gh auth refresh -s project`);
    else {
      const fields = ghJson(['project', 'field-list', String(cfg.project.number), '--owner', cfg.project.owner, '--format', 'json']).fields;
      const list = ghJson(['project', 'item-list', String(cfg.project.number), '--owner', cfg.project.owner, '--format', 'json', '--limit', '2000']).items;
      board = { id: p.id, url: p.url, fields, items: new Map(list.filter((x) => x.content?.url).map((x) => [x.content.url, x])) };
    }
  }

  // ---------- plan ----------
  const plan = { labels: [], milestones: [], board: [], create: [], update: [], unchanged: [], resignoff: [], sub: [], deps: [], items: [] };

  const wantedLabels = cfg.labels.filter((l) => !labels.includes(l.name));
  plan.labels = wantedLabels;
  const usedMs = new Set(selected.map((i) => milestoneOf.get(i.key)).filter(Boolean));
  plan.milestones = cfg.milestones.filter((m) => usedMs.has(m.title) && !milestones.some((x) => x.title === m.title));

  if (board) {
    const status = board.fields.find((f) => f.name === 'Status');
    const have = (status?.options || []).map((o) => o.name);
    const missing = cfg.board.statusOptions.filter((o) => !have.includes(o));
    if (missing.length) {
      const extra = have.filter((o) => !cfg.board.statusOptions.includes(o));
      const inUse = [...board.items.values()].filter((x) => extra.includes(x.status)).length;
      if (inUse) warnings.push(`Board Status has ${inUse} item(s) on options not in the config (${extra.join(', ')}); Status options not changed.`);
      else plan.board.push({ type: 'status', fieldId: status.id, desc: `Status options: ${have.join(', ')} → ${cfg.board.statusOptions.join(', ')}` });
    }
    for (const f of cfg.board.fields) if (!board.fields.some((x) => x.name === f.name))
      plan.board.push({ type: 'field', field: f, desc: `create field ${f.name} (${f.type}${f.options ? ': ' + f.options.join(', ') : ''})` });
  }

  for (const item of selected) {
    const existing = issueByKey.get(item.key);
    const hash = contentHash(item);
    const wantLabels = [item.kind, `doc:${item.doc}`];
    const ms = milestoneOf.get(item.key) ?? null;
    if (!existing) { plan.create.push({ item, labels: wantLabels, ms }); continue; }
    const changes = [];
    const textChanged = existing.syncHash !== hash;
    if (textChanged) changes.push(existing.syncHash ? 'text' : 'adopt');
    if (existing.title !== item.title) changes.push('title');
    const missingLabels = wantLabels.filter((l) => !existing.labels.some((x) => x.name === l));
    if (missingLabels.length) changes.push(`labels +${missingLabels.join(',')}`);
    if (ms && existing.milestone?.title !== ms) changes.push(`milestone → ${ms}`);
    if (!changes.length) { plan.unchanged.push({ item, existing }); continue; }
    const st = ticketStatus(item.key);
    const resign = textChanged && existing.syncHash && READY_STATES.includes(st) && signoffStale(item.key);
    const u = { item, existing, changes, textChanged, missingLabels, ms, status: st, resign };
    plan.update.push(u);
    if (resign) plan.resignoff.push(u);
  }

  // Sub-issue links (epic ← req), only where both ends are in scope or already exist
  const subExisting = new Map();
  for (const e of items.filter((i) => i.kind === 'epic')) {
    const iss = issueByKey.get(e.key);
    if (!iss) continue;
    const r = ghJson(['api', `repos/${repo}/issues/${iss.number}/sub_issues`, '--jq', '[.[].number]'], { allowFail: true });
    subExisting.set(e.key, Array.isArray(r) ? r : []);
  }
  for (const req of items.filter((i) => i.kind === 'req' && i.epic)) {
    if (!inScope.has(req.key) && !inScope.has(req.epic)) continue;
    const okEnds = [req.key, req.epic].every((k) => inScope.has(k) || issueByKey.has(k));
    if (!okEnds) continue;
    const have = subExisting.get(req.epic) || [];
    const child = issueByKey.get(req.key);
    if (child && have.includes(child.number)) continue;
    plan.sub.push({ parent: req.epic, child: req.key });
  }

  // Blocked-by links
  let depsSupported = true;
  const depExisting = new Map();
  for (const [k] of blockedBy) {
    const iss = issueByKey.get(k);
    if (!iss || depExisting.has(k)) continue;
    const r = ghJson(['api', `repos/${repo}/issues/${iss.number}/dependencies/blocked_by`, '--jq', '[.[].number]'], { allowFail: true });
    if (r.ok === false) { depsSupported = false; warnings.push(`Issue dependencies API not available (${r.err}); blocked-by links skipped.`); break; }
    depExisting.set(k, r);
  }
  if (depsSupported) for (const [k, b] of blockedBy) {
    if (!inScope.has(k) && !inScope.has(b)) continue;
    if (![k, b].every((x) => inScope.has(x) || issueByKey.has(x))) continue;
    const blocker = issueByKey.get(b);
    if (blocker && (depExisting.get(k) || []).includes(blocker.number)) continue;
    plan.deps.push({ key: k, blocker: b });
  }

  // Board items
  if (board) for (const item of selected) {
    const iss = issueByKey.get(item.key);
    if (!iss || !board.items.has(iss.html_url)) plan.items.push({ key: item.key, add: true });
  }
  for (const u of plan.resignoff) if (board?.items.has(u.existing.html_url)) plan.items.push({ key: u.item.key, add: false, reopen: true });

  // ---------- report ----------
  const counts = { req: 0, nfr: 0, epic: 0 }; items.forEach((i) => counts[i.kind]++);
  console.log(`gh-sync-reqs — ${args.apply ? 'APPLY' : 'DRY RUN (nothing changed; rerun with --apply)'}`);
  console.log(`Target:  ${repo}${repoExists ? '' : '  (does not exist yet: create it before --apply)'}`);
  console.log(`Board:   ${board ? board.url : args.project ? 'not readable' : 'skipped (--no-project)'}`);
  console.log(`Source:  ${cfg.sourceRepo} @ ${ctx.ref.slice(0, 7)}${pushed ? ', pushed' : ', NOT pushed'}${dirty ? ', requirements/ has uncommitted changes' : ''}`);
  console.log(`Parsed:  ${counts.req} REQ, ${counts.nfr} NFR, ${counts.epic} epics${args.only ? ` · in scope: ${selected.length}` : ''}\n`);
  console.log(`Labels to create (${plan.labels.length}): ${plan.labels.map((l) => l.name).join(', ') || '—'}`);
  console.log(`Milestones to create (${plan.milestones.length}): ${plan.milestones.map((m) => m.title).join(' · ') || '—'}`);
  console.log(`Board setup (${plan.board.length}):${plan.board.length ? '' : ' —'}`);
  plan.board.forEach((b) => console.log(`  ${b.desc}`));
  console.log(`\nIssues: create ${plan.create.length} · update ${plan.update.length} · unchanged ${plan.unchanged.length}`);
  for (const c of plan.create) console.log(`  + ${c.item.title.padEnd(58).slice(0, 58)} [${c.labels.join(', ')}]${c.ms ? '  ' + c.ms : ''}`);
  for (const u of plan.update) console.log(`  ~ #${u.existing.number} ${u.item.title.slice(0, 50)}: ${u.changes.join('; ')}${u.resign ? `  ⚠ signed off (${u.status}): needs re-refinement` : ''}`);
  const byEpic = {}; plan.sub.forEach((s) => (byEpic[s.parent] = (byEpic[s.parent] || 0) + 1));
  console.log(`\nSub-issue links (${plan.sub.length}): ${Object.entries(byEpic).map(([e, n]) => `${e}×${n}`).join(' ') || '—'}`);
  console.log(`Blocked-by links (${plan.deps.length}): ${plan.deps.map((d) => `${d.key}←${d.blocker}`).join(' ') || '—'}`);
  if (board) console.log(`Board items: add ${plan.items.filter((x) => x.add).length} (Status ${cfg.board.newItemStatus}; REQ, Doc set) · reopen ${plan.items.filter((x) => x.reopen).length}`);
  if (warnings.length) { console.log(`\nWarnings (${warnings.length}):`); warnings.forEach((w) => console.log(`  ! ${w}`)); }

  if (args.preview) {
    const md = [`# gh-sync-reqs preview (${new Date().toISOString().slice(0, 10)}, ${ctx.ref.slice(0, 7)})`, ''];
    for (const i of selected) {
      md.push(`## ${i.title}`, '', `Labels: ${[i.kind, `doc:${i.doc}`].join(', ')} · Milestone: ${milestoneOf.get(i.key) ?? '—'}`, '', '````markdown',
        renderBody(i, ctx, issueByKey.get(i.key)?.body), '````', '');
    }
    writeFileSync(resolve(args.preview), md.join('\n'));
    console.log(`\nPreview of ${selected.length} issue bodies: ${resolve(args.preview)}`);
  }

  if (!args.apply) return 0;

  // ---------- apply ----------
  const refuse = [];
  if (!repoExists) refuse.push(`${repo} does not exist.`);
  if (!pushed) refuse.push('HEAD is not pushed, so the source links would 404. Push first.');
  if (dirty) refuse.push('requirements/ has uncommitted changes. Commit them first so issues match a commit.');
  if (refuse.length) { console.error(`\nRefusing to apply:\n  ${refuse.join('\n  ')}`); return 1; }

  const errors = [];
  const step = (desc, fn) => { try { fn(); process.stdout.write('.'); } catch (e) { errors.push(`${desc}: ${e.message}`); process.stdout.write('x'); } };
  console.log('\nApplying');

  for (const l of plan.labels) step(`label ${l.name}`, () => ghApi('POST', `repos/${repo}/labels`, l));
  for (const m of plan.milestones) step(`milestone ${m.title}`, () => milestones.push(ghApi('POST', `repos/${repo}/milestones`, { title: m.title, description: m.description })));
  const msNumber = (t) => milestones.find((x) => x.title === t)?.number;

  if (board) for (const b of plan.board) step(b.desc, () => {
    if (b.type === 'status') {
      const q = `mutation($id:ID!,$opts:[ProjectV2SingleSelectFieldOptionInput!]){updateProjectV2Field(input:{fieldId:$id,singleSelectOptions:$opts}){projectV2Field{... on ProjectV2SingleSelectField{id}}}}`;
      const opts = cfg.board.statusOptions.map((name) => ({ name, color: name === 'Done' ? 'GREEN' : 'GRAY', description: '' }));
      ghJson(['api', 'graphql', '--input', '-'], { input: JSON.stringify({ query: q, variables: { id: b.fieldId, opts } }), mutate: true });
    } else {
      const a = ['project', 'field-create', String(cfg.project.number), '--owner', cfg.project.owner, '--name', b.field.name, '--data-type', b.field.type];
      if (b.field.options) a.push('--single-select-options', b.field.options.join(','));
      gh(a, { mutate: true });
    }
  });

  for (const c of plan.create) step(`create ${c.item.key}`, () => {
    const body = { title: c.item.title, body: renderBody(c.item, ctx), labels: c.labels };
    if (c.ms && msNumber(c.ms)) body.milestone = msNumber(c.ms);
    const iss = ghApi('POST', `repos/${repo}/issues`, body);
    issueByKey.set(c.item.key, iss);
  });

  for (const u of plan.update) step(`update #${u.existing.number}`, () => {
    const patch = { title: u.item.title };
    if (u.textChanged) patch.body = renderBody(u.item, ctx, u.existing.body);
    if (u.ms && msNumber(u.ms)) patch.milestone = msNumber(u.ms);
    ghApi('PATCH', `repos/${repo}/issues/${u.existing.number}`, patch);
    if (u.missingLabels.length) ghApi('POST', `repos/${repo}/issues/${u.existing.number}/labels`, { labels: u.missingLabels });
    if (u.textChanged && u.existing.syncHash) {
      const d = u.item.kind === 'req' ? acDiff(u.existing.body || '', u.item) : null;
      const lines = [`Requirement text changed in \`${u.item.file}\` at \`${ctx.ref.slice(0, 7)}\`; the body above was regenerated.`];
      if (d) lines.push(`ACs added: ${d.added.join(', ') || 'none'} · removed: ${d.removed.join(', ') || 'none'} · changed: ${d.changed.join(', ') || 'none'}`);
      if (u.resign) lines.push('', `⚠ This ticket was signed off (status \`${u.status}\`). The sign-off no longer covers the requirement: \`ready-check\` fails until it is refined and signed off again. Board moved to *${cfg.board.reopenStatus}*.`);
      ghApi('POST', `repos/${repo}/issues/${u.existing.number}/comments`, { body: lines.join('\n') });
    }
  });

  for (const s of plan.sub) step(`sub-issue ${s.parent}←${s.child}`, () => {
    const p = issueByKey.get(s.parent), c = issueByKey.get(s.child);
    if (!p || !c) throw new Error('issue missing (create failed?)');
    ghApi('POST', `repos/${repo}/issues/${p.number}/sub_issues`, { sub_issue_id: c.id });
  });

  for (const d of plan.deps) step(`blocked-by ${d.key}←${d.blocker}`, () => {
    const i = issueByKey.get(d.key), b = issueByKey.get(d.blocker);
    if (!i || !b) throw new Error('issue missing (create failed?)');
    ghApi('POST', `repos/${repo}/issues/${i.number}/dependencies/blocked_by`, { issue_id: b.id });
  });

  if (board && plan.items.length) {
    const fields = ghJson(['project', 'field-list', String(cfg.project.number), '--owner', cfg.project.owner, '--format', 'json']).fields;
    const fld = (n) => fields.find((f) => f.name === n);
    const opt = (n, v) => fld(n)?.options?.find((o) => o.name === v)?.id;
    const edit = (itemId, name, kind, value) => {
      const f = fld(name); if (!f || value == null) return;
      gh(['project', 'item-edit', '--id', itemId, '--project-id', board.id, '--field-id', f.id, kind, String(value)], { mutate: true });
    };
    for (const x of plan.items) step(`board ${x.key}`, () => {
      const iss = issueByKey.get(x.key); if (!iss) throw new Error('issue missing');
      let itemId = board.items.get(iss.html_url)?.id;
      if (x.add) itemId = ghJson(['project', 'item-add', String(cfg.project.number), '--owner', cfg.project.owner, '--url', iss.html_url, '--format', 'json'], { mutate: true }).id;
      const status = x.reopen ? cfg.board.reopenStatus : cfg.board.newItemStatus;
      edit(itemId, 'Status', '--single-select-option-id', opt('Status', status));
      if (x.add) { edit(itemId, 'REQ', '--text', x.key); edit(itemId, 'Doc', '--single-select-option-id', opt('Doc', byKey.get(x.key).doc)); }
    });
  }

  console.log(`\nDone: ${plan.create.length} created, ${plan.update.length} updated, ${plan.sub.length} sub-issue links, ${plan.deps.length} blocked-by links, ${plan.items.length} board items.`);
  if (errors.length) { console.error(`\nErrors (${errors.length}):\n  ${errors.join('\n  ')}\nRerun the dry run: completed steps are skipped.`); return 1; }
  return 0;
}

try { process.exitCode = main(); } catch (e) { console.error(e.message); process.exitCode = 1; }
