#!/usr/bin/env node
// Print just the requirements you need instead of whole requirements/*.md files (saves tokens).
//
//   node scripts/req-slice.mjs REQ-005                one requirement (its ### section, all ACs)
//   node scripts/req-slice.mjs REQ-005 REQ-006 NFR-5  several; NFR-n prints that list item
//   node scripts/req-slice.mjs EPIC-B                 an epic's intro (its shared rules), not its stories
//   node scripts/req-slice.mjs --list                 every REQ/NFR id with its title and file
//   --root <dir>   repo root (default: parent of this script's folder)
// Exit codes: 0 all found · 1 some id not found · 2 usage error.

import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const args = process.argv.slice(2);
let root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const ri = args.indexOf('--root');
if (ri >= 0) { root = resolve(args[ri + 1] ?? '.'); args.splice(ri, 2); }
const list = args.includes('--list');
const ids = args.filter((a) => !a.startsWith('--')).map((a) => a.toUpperCase());
if (!list && ids.length === 0) {
  console.error('usage: node scripts/req-slice.mjs REQ-xxx [NFR-n ...] | --list [--root <dir>]');
  process.exit(2);
}

const reqDir = join(root, 'requirements');
const files = readdirSync(reqDir).filter((f) => f.endsWith('.md')).sort();

// Index every REQ section (### REQ-xxx Title) and NFR list item (- NFR-n ...) in all files.
const index = new Map();
for (const file of files) {
  const lines = readFileSync(join(reqDir, file), 'utf8').split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const req = lines[i].match(/^(#{2,4})\s+(REQ-\d+)\b\s*(.*)$/);
    if (req) {
      const level = req[1].length;
      let end = i + 1;
      while (end < lines.length) {
        const h = lines[end].match(/^(#{1,6})\s/);
        if (h && h[1].length <= level) break;
        end++;
      }
      while (end > i + 1 && (lines[end - 1].trim() === '' || lines[end - 1].trim() === '---')) end--;
      index.set(req[2], { file, title: req[3], text: lines.slice(i, end).join('\n') });
      continue;
    }
    // "## Epic B — Title": EPIC-B is the epic's intro (shared rules), up to its first sub-heading.
    const epic = lines[i].match(/^##\s+Epic\s+([A-Z])\b\s*[—–-]?\s*(.*)$/);
    if (epic) {
      let end = i + 1;
      while (end < lines.length && !/^#{1,6}\s/.test(lines[end])) end++;
      while (end > i + 1 && lines[end - 1].trim() === '') end--;
      index.set(`EPIC-${epic[1]}`, { file, title: epic[2], text: lines.slice(i, end).join('\n') });
      continue;
    }
    const nfr = lines[i].match(/^- (NFR-\d+)\b\s*(.*)$/);
    if (nfr) {
      let end = i + 1;
      while (end < lines.length && /^\s+\S/.test(lines[end])) end++;
      index.set(nfr[1], { file, title: nfr[2].slice(0, 80), text: lines.slice(i, end).join('\n') });
    }
  }
}

if (list) {
  for (const [id, r] of index) console.log(`${id}\t${r.title}\t${r.file}`);
  process.exit(0);
}

let missing = 0;
for (const id of ids) {
  const r = index.get(id);
  if (!r) { console.error(`${id}: not found in requirements/*.md`); missing++; continue; }
  console.log(`<!-- ${id} from requirements/${r.file} -->\n${r.text}\n`);
}
process.exit(missing ? 1 : 0);
