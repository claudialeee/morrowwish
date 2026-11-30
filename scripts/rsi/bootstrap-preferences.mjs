// scripts/rsi/bootstrap-preferences.mjs
//
// Bootstrap RLHF preference pairs from the RSI MAP-Elites archive (no human labels).
// Rationale — the human-labeling path (replay-compare.html → rlhf-prefs.json) can only
// produce ~30 labels/week. Bradley-Terry trains meaningfully from ~30-100 pairs. This
// bootstrap turns the already-earned RSI archive signal into a seed prefs set so the
// reward head is usable immediately; human prefs can overlay on top later.
//
// Composite heuristic (per ordered pair elite_i vs elite_j; symmetric → C(n,2) pairs):
//   1. If i.scoreJudge > j.scoreJudge + 0.02                       → i wins
//   2. Else if i.matrix_score > j.matrix_score + 0.02              → i wins (both must have scores)
//   3. Else if i respects role-lock on more builds than j          → i wins (role-fantasy preference)
//   4. Else                                                        → tie
// (mirror for j wins)
//
// Output shape matches replay-compare.html's export: [{a_id, b_id, winner, stamp}, ...]
// where winner ∈ {'a','b','tie'}. Trained reward head → scripts/rsi/rlhf-reward-head.json.
//
// Usage:  node scripts/rsi/bootstrap-preferences.mjs

import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { getMatrixScorer } from './combat-matrix-reward.mjs';
import { trainBradleyTerry } from './preference-model.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..', '..');

const OUT_PREFS = path.join(__dirname, 'rlhf-prefs-bootstrap.json');
const OUT_HEAD  = path.join(__dirname, 'rlhf-reward-head-bootstrap.json');

const SCORE_EPS = 0.02;

function loadJsonWithGitFallback(absPath, relPath) {
  // First read whatever is on disk.
  let fromDisk = null;
  try { fromDisk = JSON.parse(fs.readFileSync(absPath, 'utf8')); } catch (_) {}
  // If disk is empty-ish (no elites, no role entries), fall back to the committed HEAD
  // version — this bootstrap must not require the uncommitted working tree to be seeded.
  const isEmpty = (
    fromDisk == null ||
    (Array.isArray(fromDisk?.elites) && fromDisk.elites.length === 0) ||
    (typeof fromDisk === 'object' && !Array.isArray(fromDisk) && !fromDisk.elites && Object.keys(fromDisk).length === 0)
  );
  if (!isEmpty) return fromDisk;
  try {
    const txt = execSync(`git show HEAD:${relPath}`, { cwd: REPO_ROOT }).toString();
    const fromGit = JSON.parse(txt);
    console.error(`[bootstrap] ${relPath} on disk is empty — loaded committed HEAD version`);
    return fromGit;
  } catch (e) {
    console.error(`[bootstrap] git-show fallback failed for ${relPath}: ${e.message}`);
    return fromDisk;
  }
}

function roleCoverageMap(perRole) {
  const m = new Map();
  if (!perRole || typeof perRole !== 'object') return m;
  for (const [role, v] of Object.entries(perRole)) {
    if (!v || !Array.isArray(v.elites)) continue;
    for (const e of v.elites) {
      if (!e || !e.label) continue;
      const set = m.get(e.label) || new Set();
      set.add(role);
      m.set(e.label, set);
    }
  }
  return m;
}

async function main() {
  const archive = loadJsonWithGitFallback(
    path.join(__dirname, 'rsi-archive.json'),
    'scripts/rsi/rsi-archive.json',
  );
  const perRole = loadJsonWithGitFallback(
    path.join(__dirname, 'rsi-archive-per-role.json'),
    'scripts/rsi/rsi-archive-per-role.json',
  );

  const elites = Array.isArray(archive?.elites) ? archive.elites : [];
  if (elites.length < 2) {
    console.error('[bootstrap] need ≥2 elites to form pairs — archive has %d', elites.length);
    process.exit(1);
  }
  console.error(`[bootstrap] loaded ${elites.length} elites from main archive`);

  const labelToRoles = roleCoverageMap(perRole);
  console.error(`[bootstrap] per-role archive: ${labelToRoles.size} distinct labels`);

  // --- Matrix scoring pass (second-tier tie-break). Only elites whose candidate carries
  // a serialized bandBody can be re-scored — baseline / rule / control candidates have no
  // body on disk (their `band` fn lives in propose.mjs source), so they get matrix_score=null
  // and step (2) is skipped for pairs where either side lacks a real matrix score.
  console.error('[bootstrap] booting matrix scorer sandbox …');
  const scorer = await getMatrixScorer();
  const matrixByLabel = new Map();
  for (const e of elites) {
    const bb = e?.candidate?.bandBody;
    if (!bb) {
      console.error(`  - ${e.label}: no bandBody → matrix skipped`);
      continue;
    }
    const t0 = Date.now();
    try {
      const r = scorer.matrixScoreFor(bb);
      matrixByLabel.set(e.label, r.score);
      console.error(`  - ${e.label}: matrix=${r.score.toFixed(4)}  (${((Date.now()-t0)/1000).toFixed(1)}s)`);
    } catch (err) {
      console.error(`  - ${e.label}: matrix FAILED (${err.message})`);
    }
  }

  // --- Enumerate pairs and label via composite heuristic.
  const prefs = [];
  let aWins = 0, bWins = 0, ties = 0;
  const stampBase = Date.now();
  for (let i = 0; i < elites.length; i++) {
    for (let j = i + 1; j < elites.length; j++) {
      const A = elites[i], B = elites[j];
      const sa = +A.score, sb = +B.score;
      const ma = matrixByLabel.get(A.label);
      const mb = matrixByLabel.get(B.label);
      const ra = (labelToRoles.get(A.label) || new Set()).size;
      const rb = (labelToRoles.get(B.label) || new Set()).size;

      let winner = 'tie';
      let reason = 'tie';
      if (sa > sb + SCORE_EPS)        { winner = 'a'; reason = `scoreJudge ${sa.toFixed(4)} > ${sb.toFixed(4)}`; }
      else if (sb > sa + SCORE_EPS)   { winner = 'b'; reason = `scoreJudge ${sb.toFixed(4)} > ${sa.toFixed(4)}`; }
      else if (ma != null && mb != null && ma > mb + SCORE_EPS) { winner = 'a'; reason = `matrix ${ma.toFixed(4)} > ${mb.toFixed(4)}`; }
      else if (ma != null && mb != null && mb > ma + SCORE_EPS) { winner = 'b'; reason = `matrix ${mb.toFixed(4)} > ${ma.toFixed(4)}`; }
      else if (ra > rb)               { winner = 'a'; reason = `role-coverage ${ra} > ${rb}`; }
      else if (rb > ra)               { winner = 'b'; reason = `role-coverage ${rb} > ${ra}`; }
      else                            { winner = 'tie'; reason = `all tiers tied (score Δ<${SCORE_EPS}, matrix Δ<${SCORE_EPS}/null, roles ${ra}=${rb})`; }

      prefs.push({
        a_id: A.label,
        b_id: B.label,
        winner,
        stamp: stampBase + i * 1000 + j,
        _reason: reason,
      });
      if (winner === 'a') aWins++; else if (winner === 'b') bWins++; else ties++;
    }
  }

  console.error('[bootstrap] pair breakdown: a=%d b=%d tie=%d (total %d)', aWins, bWins, ties, prefs.length);

  // Write prefs file in replay-compare export shape (strip _reason so training sees only
  // {a_id, b_id, winner, stamp}; keep annotated copy separately for audit).
  const exportShape = prefs.map(p => ({ a_id: p.a_id, b_id: p.b_id, winner: p.winner, stamp: p.stamp }));
  fs.writeFileSync(OUT_PREFS, JSON.stringify(exportShape, null, 2));
  console.error(`[bootstrap] wrote ${OUT_PREFS}`);

  // Train Bradley-Terry on bootstrap prefs.
  const model = trainBradleyTerry(exportShape);
  fs.writeFileSync(OUT_HEAD, JSON.stringify(model, null, 2));
  console.error(`[bootstrap] trained BT over ${Object.keys(model).length} ids → ${OUT_HEAD}`);

  // Emit machine-parseable report on stdout (the caller harvests this).
  const report = {
    pairs_generated: prefs.length,
    a_wins: aWins,
    b_wins: bWins,
    ties,
    trained_scores: model,
    file_written: OUT_PREFS,
  };
  console.log(JSON.stringify(report, null, 2));
}

main().catch(e => { console.error(e); process.exit(1); });
