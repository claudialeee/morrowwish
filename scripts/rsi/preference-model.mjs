// scripts/rsi/preference-model.mjs
//
// Bradley-Terry reward head trainer for the Cat Bond RLHF pipeline.
// Input:  exported prefs JSON from public/cat-bond/replay-compare.html,
//         shape [{a_id, b_id, winner, stamp}, ...] where winner ∈ {'a','b','tie'}.
// Output: scripts/rsi/rlhf-reward-head.json mapping replay_id → scalar r_i
//         (zero-mean so values are comparable across trainings).
//
// Bradley-Terry: P(A ≻ B) = σ(r_A - r_B). We maximize log-likelihood by
// gradient ascent — for each pref (A beats B), dr_A += σ(r_B - r_A),
// dr_B -= σ(r_B - r_A). Ties contribute half-credit to each side (standard BT).
//
// Usage:
//   node scripts/rsi/preference-model.mjs [path-to-prefs.json]
// Default input path: ./rlhf-prefs.json
// Runs an embedded smoke test when the input is missing or when invoked with
// --smoke, synthesizing 20 "A always wins" pairs and checking r_A > r_B.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const OUT_PATH = path.join(__dirname, 'rlhf-reward-head.json');
const DEFAULT_IN = path.resolve(process.cwd(), 'rlhf-prefs.json');

function sigmoid(x) {
  if (x >= 0) { const z = Math.exp(-x); return 1 / (1 + z); }
  const z = Math.exp(x); return z / (1 + z);
}

export function trainBradleyTerry(prefs, opts = {}) {
  const iters = opts.iters ?? 50;
  const lr = opts.lr ?? 0.5;
  const l2 = opts.l2 ?? 1e-3;
  // Collect unique replay ids.
  const ids = new Set();
  for (const p of prefs) { ids.add(p.a_id); ids.add(p.b_id); }
  const idx = new Map(); let i = 0;
  for (const id of ids) idx.set(id, i++);
  const r = new Float64Array(ids.size);           // init 0

  for (let it = 0; it < iters; it++) {
    const g = new Float64Array(r.length);
    for (const p of prefs) {
      const ai = idx.get(p.a_id), bi = idx.get(p.b_id);
      if (ai == null || bi == null) continue;
      const diff = r[ai] - r[bi];
      // winner 'a': target y_a=1, prob = σ(diff); grad on r_a = 1 - σ(diff); on r_b = −(1 − σ(diff))
      // winner 'b': target y_a=0, prob = σ(diff); grad on r_a = −σ(diff);     on r_b =  σ(diff)
      // tie       : half-credit of each.
      const sDiff = sigmoid(diff);
      let gA = 0, gB = 0;
      if (p.winner === 'a')       { gA = 1 - sDiff;    gB = -(1 - sDiff); }
      else if (p.winner === 'b')  { gA = -sDiff;       gB = sDiff; }
      else                        { gA = 0.5 - sDiff;  gB = sDiff - 0.5; } // tie
      g[ai] += gA; g[bi] += gB;
    }
    // L2 regularization pulls toward zero (keeps values bounded).
    for (let k = 0; k < r.length; k++) r[k] += lr * (g[k] - l2 * r[k]);
  }
  // Zero-mean the output so it's a pure relative score (one less identifiability axis).
  let mean = 0; for (let k = 0; k < r.length; k++) mean += r[k]; mean /= Math.max(1, r.length);
  const model = {};
  for (const [id, k] of idx.entries()) model[id] = r[k] - mean;
  return model;
}

export function rewardFromReplay(replayId, model) {
  if (!model || !(replayId in model)) return 0;
  return model[replayId];
}

function runSmoke() {
  // Synthesize 20 prefs where A always wins over B. Expect r_A > r_B after training.
  const prefs = [];
  for (let k = 0; k < 20; k++) prefs.push({ a_id: 'rep-A', b_id: 'rep-B', winner: 'a', stamp: k });
  const model = trainBradleyTerry(prefs);
  const rA = rewardFromReplay('rep-A', model);
  const rB = rewardFromReplay('rep-B', model);
  const pass = rA > rB && (rA - rB) > 0.5;
  console.log('[smoke] rA=%s rB=%s diff=%s → %s',
    rA.toFixed(4), rB.toFixed(4), (rA-rB).toFixed(4), pass ? 'PASS' : 'FAIL');
  if (!pass) process.exit(1);
  // Also verify rewardFromReplay returns 0 for unknown.
  const unknown = rewardFromReplay('does-not-exist', model);
  if (unknown !== 0) { console.log('[smoke] unknown lookup != 0: FAIL'); process.exit(1); }
  console.log('[smoke] unknown lookup → 0: PASS');
  // And a three-way test: A beats B, B beats C → expect r_A > r_B > r_C.
  const prefs3 = [];
  for (let k = 0; k < 15; k++) prefs3.push({ a_id: 'A', b_id: 'B', winner: 'a', stamp: k });
  for (let k = 0; k < 15; k++) prefs3.push({ a_id: 'B', b_id: 'C', winner: 'a', stamp: k + 100 });
  const m3 = trainBradleyTerry(prefs3);
  const ok3 = m3.A > m3.B && m3.B > m3.C;
  console.log('[smoke] three-way A=%s B=%s C=%s → %s',
    m3.A.toFixed(3), m3.B.toFixed(3), m3.C.toFixed(3), ok3 ? 'PASS' : 'FAIL');
  if (!ok3) process.exit(1);
}

async function main() {
  const argv = process.argv.slice(2);
  const forceSmoke = argv.includes('--smoke');
  const inArg = argv.find(a => !a.startsWith('--'));
  const inPath = inArg ? path.resolve(inArg) : DEFAULT_IN;
  if (forceSmoke || !fs.existsSync(inPath)) {
    console.log('[preference-model] no prefs file at %s — running smoke test', inPath);
    runSmoke();
    return;
  }
  const raw = fs.readFileSync(inPath, 'utf8');
  const prefs = JSON.parse(raw);
  if (!Array.isArray(prefs)) { console.error('expected a JSON array of {a_id,b_id,winner}'); process.exit(1); }
  const model = trainBradleyTerry(prefs);
  fs.writeFileSync(OUT_PATH, JSON.stringify(model, null, 2));
  console.log('[preference-model] trained on %d prefs over %d ids → %s',
    prefs.length, Object.keys(model).length, OUT_PATH);
  // Always run smoke at the end so a regression in trainBradleyTerry fails loudly.
  runSmoke();
}

if (import.meta.url === `file://${process.argv[1]}` || process.argv[1] === __filename) {
  main().catch(e => { console.error(e); process.exit(1); });
}
