#!/usr/bin/env node
// archive-dump.mjs — quick-glance explorer for the RSI MAP-Elites archive.
//
// Owner 2026-11-29 (diversity-first cron support): the agent-proposer needs a human-legible
// view of which cells in the 4⁴ = 256 archive grid are occupied so it can TARGET empty niches
// instead of colliding with incumbents. Reads `scripts/rsi/rsi-archive.json`, prints a sorted
// table, and summarizes coverage + empty-cell distribution by axis.
//
// Usage:   node scripts/rsi/archive-dump.mjs [--json] [--empty] [path/to/archive.json]
//   --json     emit machine-readable JSON instead of the table
//   --empty    also list every empty cell key (useful when the proposer wants a target list)
//   path arg   override archive path (default: scripts/rsi/rsi-archive.json)

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const argv = process.argv.slice(2);
const emitJson = argv.includes('--json');
const showEmpty = argv.includes('--empty');
const pathArg = argv.find(a => !a.startsWith('--'));
const ARCHIVE_PATH = pathArg
  ? path.resolve(pathArg)
  : path.resolve(__dirname, 'rsi-archive.json');

if (!fs.existsSync(ARCHIVE_PATH)) {
  console.error(`archive file not found: ${ARCHIVE_PATH}`);
  process.exit(1);
}
const archive = JSON.parse(fs.readFileSync(ARCHIVE_PATH, 'utf8'));
const elites = Array.isArray(archive.elites) ? archive.elites : [];
const BINS = 4;
const MAX_CELLS = BINS * BINS * BINS * BINS; // 256

// Sort by cell key (lexicographic on "e,t,d,ef").
const sorted = [...elites].sort((a, b) => (a.cell || '').localeCompare(b.cell || ''));

function bandBodyPreview(cand) {
  if (!cand) return '';
  const body = cand.bandBody || cand.rationale || '';
  const clean = String(body).replace(/\s+/g, ' ').trim();
  return clean.length > 80 ? clean.slice(0, 77) + '...' : clean;
}

function fmt(n, w) {
  const s = String(n);
  return s.length >= w ? s : s + ' '.repeat(w - s.length);
}
function fmtR(n, w) {
  const s = String(n);
  return s.length >= w ? s : ' '.repeat(w - s.length) + s;
}

if (emitJson) {
  const rows = sorted.map(e => ({
    cell: e.cell,
    descriptor: e.descriptor,
    label: e.label,
    score: e.score,
    bandBodyPreview: bandBodyPreview(e.candidate),
  }));
  const occupied = new Set(elites.map(e => e.cell));
  const allKeys = [];
  for (let a = 0; a < BINS; a++) for (let b = 0; b < BINS; b++) for (let c = 0; c < BINS; c++) for (let d = 0; d < BINS; d++) allKeys.push(`${a},${b},${c},${d}`);
  const empties = allKeys.filter(k => !occupied.has(k));
  const out = {
    coverage: elites.length,
    maxCells: MAX_CELLS,
    coveragePct: +(100 * elites.length / MAX_CELLS).toFixed(1),
    binningMode: archive._binningMode || 'unknown',
    histObservations: archive._histObservations || 0,
    rows,
    emptyCells: showEmpty ? empties : empties.length,
  };
  console.log(JSON.stringify(out, null, 2));
  process.exit(0);
}

// Pretty-print table.
const title = `RSI archive — ${elites.length}/${MAX_CELLS} cells occupied (${(100*elites.length/MAX_CELLS).toFixed(1)}%)`;
console.log(title);
console.log('='.repeat(title.length));
console.log(`binning=${archive._binningMode || 'unknown'}  observations=${archive._histObservations || 0}`);
console.log('');

const header = [
  fmt('cell', 10),
  fmt('engage', 7), fmt('tempo', 7), fmt('durab', 7), fmt('effic', 7),
  fmtR('score', 8),
  fmt('label', 32),
  'bandBody / rationale (first 80 chars)',
].join('  ');
console.log(header);
console.log('-'.repeat(header.length));

for (const e of sorted) {
  const d = e.descriptor || {};
  console.log([
    fmt(e.cell || '?', 10),
    fmt((d.engage ?? 0).toFixed(2), 7),
    fmt((d.tempo ?? 0).toFixed(2), 7),
    fmt((d.durability ?? 0).toFixed(2), 7),
    fmt((d.efficiency ?? 0).toFixed(2), 7),
    fmtR((e.score ?? 0).toFixed(4), 8),
    fmt((e.label || '?').slice(0, 32), 32),
    bandBodyPreview(e.candidate),
  ].join('  '));
}

// Per-axis occupancy histogram — helps the proposer see which axis-values are over-represented.
console.log('');
console.log('per-axis bin occupancy (how many elites fall in each bin, 0..3):');
const axes = ['engage', 'tempo', 'durability', 'efficiency'];
const axisIdx = { engage: 0, tempo: 1, durability: 2, efficiency: 3 };
for (const axis of axes) {
  const counts = [0, 0, 0, 0];
  for (const e of elites) {
    const parts = (e.cell || '').split(',').map(Number);
    const i = parts[axisIdx[axis]];
    if (Number.isInteger(i) && i >= 0 && i < BINS) counts[i]++;
  }
  console.log(`  ${fmt(axis, 12)} ${counts.map((c,i)=>`[${i}]=${c}`).join('  ')}`);
}

if (showEmpty) {
  const occupied = new Set(elites.map(e => e.cell));
  const empties = [];
  for (let a = 0; a < BINS; a++) for (let b = 0; b < BINS; b++) for (let c = 0; c < BINS; c++) for (let d = 0; d < BINS; d++) {
    const k = `${a},${b},${c},${d}`;
    if (!occupied.has(k)) empties.push(k);
  }
  console.log('');
  console.log(`empty cells (${empties.length}):`);
  // 16 per line for legibility.
  for (let i = 0; i < empties.length; i += 16) {
    console.log('  ' + empties.slice(i, i + 16).join('  '));
  }
}
