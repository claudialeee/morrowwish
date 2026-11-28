// scripts/rsi/propose-worker.mjs — parallel worker for propose.mjs's forked candidate runs.
// Receives a single candidate via IPC (`{candidate: {id, label, kind, bandBody}}`), rebuilds
// the band function + runs the FULL evaluator sweep (same scenarios/seeds/enemies/personas as
// propose.mjs's serial runCandidate), then writes its cache file and exits. Master reads back.
//
// Why a separate worker: propose.mjs's top-level `main()` self-invokes, so importing propose.mjs
// in a child would re-run the whole pipeline recursively. This worker re-imports just the shared
// evaluator helpers + reconstructs the same CAT/ENEMIES/PERSONAS constants as propose.mjs.
//
// Owner 2026-11-28 — parallelism ask + per-candidate cache. Cache key = sha256 of candidate id +
// bandBody + EVALUATOR_VERSION; must match propose.mjs's _cacheKey.
import { evaluate, scoreConfig } from './evaluator.mjs';
import { writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import pathMod from 'node:path';
import { createHash } from 'node:crypto';

const EVALUATOR_VERSION = 'v2-2026-11-28-pit-ABC12';
const CACHE_DIR = pathMod.join(pathMod.dirname(fileURLToPath(import.meta.url)), 'results-cache');

// Keep these in sync with propose.mjs. Any drift breaks master/worker consistency.
const ENEMIES = [
  { species: 'doudou',   hp: 1100, dmg: 130 },
  { species: 'lanbao',   hp: 1400, dmg: 160 },
  { species: 'senlin',   hp: 2600, dmg: 140 },
  { species: 'baomao',   hp:  900, dmg: 220 },
  { species: 'yunduo',   hp: 1600, dmg: 110 },
  { species: 'duanduan', hp: 1100, dmg: 180 },
  { species: 'xingchen', hp: 3200, dmg: 260 },
];
const PERSONAS_SWEEP = [null, 'lazy', 'explorer', 'panicky'];
const PERSONAS_SCORING = [null, 'lazy', 'explorer', 'panicky'];
const COHORT_AGGREGATE = 'median';
const CAT = {
  build: 'fighter', stats: { pow: 90, agi: 80, vit: 130, cha: 60 },
  loadout: { q: { kind: 'melee', power: 1.4, cd: 1.1 }, e: { kind: 'projectile', power: 1.1, cd: 1.0 } },
};
const EVAL_OPTS = { seeds: [7, 42, 101, 13, 202], frames: 1800, scenarios: ['solo-pinned', 'solo-live', 'multi', 'team-2-live', 'team-2-multi'] };

// Mirror propose.mjs's JUDGE exactly. For simplicity, hard-code the mobaGroundTruthJudge body here.
function JUDGE(result, ctx) {
  const live  = result.perScenario['solo-live']?.norm   || {};
  const multi = result.perScenario['multi']?.norm       || {};
  const pin   = result.perScenario['solo-pinned']?.norm || {};
  const pinRaw = result.perScenario['solo-pinned']?.raw || {};
  const mean = (...xs) => { const v = xs.filter(x => Number.isFinite(x)); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : 0; };
  const wmean = (a, wA, b, wB) => { let s = 0, w = 0; if (Number.isFinite(a)) { s += a * wA; w += wA; } if (Number.isFinite(b)) { s += b * wB; w += wB; } return w > 0 ? s / w : 0; };
  const rubric = { win: mean(live.win, multi.win), survival: wmean(live.survival, 0.4, multi.survival, 0.6), output: Number.isFinite(pin.output) ? pin.output : mean(live.output, multi.output), efficiency: mean(live.efficiency, multi.efficiency), positioning: mean(live.positioning, multi.positioning), speed: mean(live.speed, multi.speed) };
  const WEIGHTS = { win: 0.30, survival: 0.26, output: 0.18, efficiency: 0.12, positioning: 0.08, speed: 0.06 };
  let score = ctx.weightedSum(rubric, WEIGHTS);
  const pinOut = Number.isFinite(pin.output) ? pin.output : 0;
  const pinPos = Number.isFinite(pin.positioning) ? pin.positioning : (Number.isFinite(pinRaw.posPct) ? pinRaw.posPct / 100 : 0.5);
  const passiveKitePenalty = Math.max(0, (1.0 - pinPos)) * Math.max(0, (0.7 - pinOut));
  score -= 1.2 * passiveKitePenalty;
  const liveRaw = result.perScenario['solo-live'] || {};
  const multiRaw = result.perScenario['multi'] || {};
  const timeoutPenalty = (scn) => { if (!scn || !Number.isFinite(scn.won) || scn.won >= 0.5) return 0; const dmgTaken = Number.isFinite(scn.dmgTaken) ? scn.dmgTaken : 0; const enemyPool = Number.isFinite(scn._enemyInitHp) ? scn._enemyInitHp : 1000; return (dmgTaken < 0.2 * enemyPool) ? 0.30 : 0; };
  score -= timeoutPenalty(liveRaw) + timeoutPenalty(multiRaw);
  return Number.isFinite(score) ? score : 0;
}

function _cacheKey(c) {
  const sig = JSON.stringify({ id: c.id, label: c.label, kind: c.kind, bandSrc: c.bandBody, ev: EVALUATOR_VERSION });
  return createHash('sha256').update(sig).digest('hex').slice(0, 16);
}
function _cachePath(c) { return pathMod.join(CACHE_DIR, `${_cacheKey(c)}.json`); }

function toConfig(cand, enemy) {
  const cfg = { cat: { ...CAT }, enemy: { ...enemy }, ai: {} };
  if (cand.bandBody) {
    // Build the band function AS A SELF-CONTAINED CLOSURE via new Function so the sandbox vm
    // (which runs battle.js in a separate context) can still invoke it. Outer-scope lexical
    // closures don't cross the vm boundary — must bake the body in.
    let band;
    try {
      // Escape bandBody once for string interpolation; wrap in a fresh function that owns its
      // own rawFn closure.
      band = new Function(
        'f',
        `"use strict";
         var rawFn = ${cand.bandBody};
         if (typeof rawFn !== 'function') return { min: 80, max: 140, rush: 85, role: 'bruiser', hp: 1 };
         var b = this;
         var es = Array.isArray(b && b.enemies) ? b.enemies.map(function(e){ return Object.freeze({ alive: !!(e&&e.alive), hp: +(e&&e.hp)||0, maxhp: +(e&&e.maxhp)||1, role: e&&e.role, species: e&&e.species }); }) : [];
         var tm = Array.isArray(b && b.team) ? b.team.map(function(m){ return Object.freeze({ alive: !!(m&&m.alive), hp: +(m&&m.hp)||0, maxhp: +(m&&m.maxhp)||1 }); }) : [];
         var safeThis = Object.freeze({ enemies: Object.freeze(es), team: Object.freeze(tm), t: +(b&&b.t)||0, _stomp: +(b&&b._stomp)||0, _closing: +(b&&b._closing)||0, aiP: Object.freeze(Object.assign({}, (b&&b.aiP)||{})) });
         return rawFn.call(safeThis, f);`
      );
    } catch (_) { band = null; }
    if (band) cfg.ai.band = band;
  }
  return cfg;
}

function runCandidate(candidate) {
  const perPoint = [];
  for (const enemy of ENEMIES) {
    for (const persona of PERSONAS_SWEEP) {
      const config = toConfig(candidate, enemy);
      config.persona = persona;
      const result = evaluate(config, EVAL_OPTS);
      const scoreJudge = scoreConfig(result, JUDGE);
      const scoreBaseline = scoreConfig(result);
      perPoint.push({ enemy, persona, result, scoreJudge, scoreBaseline });
    }
  }
  const perEnemy = ENEMIES.map(e => {
    const subset = perPoint.filter(p => p.enemy === e && PERSONAS_SCORING.includes(p.persona));
    const agg = (arr) => {
      if (COHORT_AGGREGATE === 'median') { const s = [...arr].sort((a,b)=>a-b); const n = s.length; return n % 2 ? s[(n-1)/2] : (s[n/2-1] + s[n/2]) / 2; }
      return Math.min(...arr);
    };
    return { enemy: e, minJudge: agg(subset.map(p => p.scoreJudge)), minBaseline: agg(subset.map(p => p.scoreBaseline)) };
  });
  const scoreJudge = perEnemy.reduce((s, p) => s + p.minJudge, 0) / perEnemy.length;
  const scoreBaseline = perEnemy.reduce((s, p) => s + p.minBaseline, 0) / perEnemy.length;
  // paired-std (pit A): computed from per-seed arrays in archivePoint
  const archivePoint = perPoint.find(p => p.persona === null && p.enemy === ENEMIES[0]) || perPoint[0];
  const seedScores = [];
  try {
    const scenarios = archivePoint?.result?.perScenario;
    const n = scenarios?.['solo-live']?._perSeed?.length || 0;
    for (let i = 0; i < n; i++) {
      const single = { perScenario: {}, aggregate: archivePoint.result.aggregate, config: archivePoint.result.config };
      for (const scn of Object.keys(scenarios)) {
        const ps = scenarios[scn]._perSeed && scenarios[scn]._perSeed[i];
        if (ps) single.perScenario[scn] = { ...ps, norm: scenarios[scn].norm };
      }
      if (Object.keys(single.perScenario).length) { try { seedScores.push(scoreConfig(single, JUDGE)); } catch (_) {} }
    }
  } catch (_) {}
  const meanS = seedScores.length ? seedScores.reduce((a,b)=>a+b,0) / seedScores.length : scoreJudge;
  const varS = seedScores.length > 1 ? seedScores.reduce((a,b)=>a + (b-meanS)**2, 0) / (seedScores.length - 1) : 0;
  const stdSeed = Math.sqrt(varS);
  return {
    scoreJudge, scoreBaseline, stdSeed,
    archiveResult: archivePoint.result,
    perEnemy,
    perPoint: perPoint.map(p => ({ enemy: p.enemy, persona: p.persona, scoreJudge: p.scoreJudge, scoreBaseline: p.scoreBaseline, result: { perScenario: p.result?.perScenario } })),
    _stamp: process.env.RSI_STAMP || new Date().toISOString(),
    _evaluatorVersion: EVALUATOR_VERSION,
  };
}

// Signal to parent that the worker's imports are done and the message handler is live. Without
// this, parent's child.send() could race ahead of our message handler registration and the
// 'candidate' payload would be delivered to a pre-import state (observed as 'rawFn is not defined'
// / 'Maximum call stack size exceeded' in bulk parallel spawns).
if (process.send) process.send({ ready: true });
process.on('message', (msg) => {
  try {
    const c = msg?.candidate;
    if (!c) { process.exit(1); }
    const row = runCandidate(c);
    try { if (!existsSync(CACHE_DIR)) mkdirSync(CACHE_DIR, { recursive: true }); } catch (_) {}
    writeFileSync(_cachePath(c), JSON.stringify(row, null, 2));
    process.exit(0);
  } catch (e) {
    console.error('propose-worker error:', e?.message || e);
    process.exit(2);
  }
});
