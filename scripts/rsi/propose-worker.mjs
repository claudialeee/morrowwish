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
import { evaluate, scoreConfig, BUILD_KIT_POOL } from './evaluator.mjs';
import { SEARCH_INLINE_SRC } from './combat-search.mjs';
import { writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import pathMod from 'node:path';
import { createHash } from 'node:crypto';

const EVALUATOR_VERSION = 'v6-2026-11-30-team-judge-dao';   // keep in sync with propose.mjs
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
  { species: 'youling',  hp: 1300, dmg: 170, role: 'dps',      kitHint: 'ranged'  },
  { species: 'mengmai',  hp: 1500, dmg: 150, role: 'control',  kitHint: 'control' },
  { species: 'nietu',    hp:  850, dmg: 260, role: 'assassin', kitHint: 'burst'   },
];
const PERSONAS_SWEEP = [null, 'lazy', 'explorer', 'panicky'];
const PERSONAS_SCORING = [null, 'lazy', 'explorer', 'panicky'];
const COHORT_AGGREGATE = 'median';
const CAT = {
  build: 'fighter', stats: { pow: 90, agi: 80, vit: 130, cha: 60 },
  loadout: { q: { kind: 'melee', power: 1.4, cd: 1.1 }, e: { kind: 'projectile', power: 1.1, cd: 1.0 } },
};
// Mirror propose.mjs MAIN_BUILDS — one representative kit per role from BUILD_KIT_POOL.
const MAIN_BUILDS = (() => {
  const byRole = new Map();
  for (const kit of BUILD_KIT_POOL) {
    if (!byRole.has(kit.build) || kit.deploymentWeight > byRole.get(kit.build).deploymentWeight) {
      byRole.set(kit.build, kit);
    }
  }
  return [...byRole.values()];
})();
const EVAL_OPTS = { seeds: [7, 42, 101, 13, 202, 311, 419, 523, 631, 743, 857, 971, 1087, 1201, 1319, 1433, 1549, 1663, 1783, 1901], frames: 1800, scenarios: ['solo-pinned', 'solo-live', 'multi', 'team-2-live', 'team-2-multi', 'team-3-roled'] };

// Mirror of propose.mjs mobaGroundTruthJudge (刀 1 + 刀 2 updates). Keep in sync.
function JUDGE(result, ctx) {
  const live  = result.perScenario['solo-live']?.norm   || {};
  const multi = result.perScenario['multi']?.norm       || {};
  const pin   = result.perScenario['solo-pinned']?.norm || {};
  const pinRaw = result.perScenario['solo-pinned']?.raw || {};
  const t2live = result.perScenario['team-2-live']?.norm || {};
  const t2multi = result.perScenario['team-2-multi']?.norm || {};
  const mean = (...xs) => { const v = xs.filter(x => Number.isFinite(x)); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : 0; };
  const wmean = (a, wA, b, wB) => { let s = 0, w = 0; if (Number.isFinite(a)) { s += a * wA; w += wA; } if (Number.isFinite(b)) { s += b * wB; w += wB; } return w > 0 ? s / w : 0; };
  const soloRubric = { win: mean(live.win, multi.win), survival: wmean(live.survival, 0.4, multi.survival, 0.6), output: Number.isFinite(pin.output) ? pin.output : mean(live.output, multi.output), efficiency: mean(live.efficiency, multi.efficiency), positioning: mean(live.positioning, multi.positioning), speed: mean(live.speed, multi.speed) };
  const teamRubric = { win: mean(t2live.win, t2multi.win), survival: wmean(t2live.survival, 0.4, t2multi.survival, 0.6), output: mean(t2live.output, t2multi.output), efficiency: mean(t2live.efficiency, t2multi.efficiency), positioning: mean(t2live.positioning, t2multi.positioning), speed: mean(t2live.speed, t2multi.speed) };
  // 刀 1: separate solo/team weights.
  const SOLO_WEIGHTS = { win: 0.25, output: 0.25, speed: 0.15, efficiency: 0.15, positioning: 0.10, survival: 0.10 };
  const TEAM_WEIGHTS = { win: 0.30, survival: 0.20, output: 0.20, efficiency: 0.15, speed: 0.10, positioning: 0.05 };
  const soloScore = ctx.weightedSum(soloRubric, SOLO_WEIGHTS);
  const teamAvailable = [t2live, t2multi].some(s => Object.keys(s).length > 0);
  // 刀 2: team-3-roled signals + faints proxy.
  const t2liveRaw = result.perScenario['team-2-live']?.raw || {};
  const t2multiRaw = result.perScenario['team-2-multi']?.raw || {};
  const t3Raw = result.perScenario['team-3-roled']?.raw || {};
  const t3Norm = result.perScenario['team-3-roled']?.norm || {};
  const faintProxy = ((t2liveRaw.faints || 0) + (t2multiRaw.faints || 0) + (t3Raw.faints || 0)) / 3;
  const front = Number.isFinite(t3Raw.frontlineTankingShare) ? t3Raw.frontlineTankingShare : 0.5;
  const backUp = Number.isFinite(t3Raw.backlineUptime) ? t3Raw.backlineUptime : 0.5;
  const teamCompBonus = 0.08 * (front - 0.5) + 0.08 * (backUp - 0.5);
  const t3Score = t3Norm && Object.keys(t3Norm).length > 0 ? ctx.weightedSum(t3Norm, TEAM_WEIGHTS) : null;
  const teamRubricBase = ctx.weightedSum(teamRubric, TEAM_WEIGHTS);
  const teamScoreRaw = teamAvailable
    ? (t3Score != null ? 0.60 * teamRubricBase + 0.40 * t3Score : teamRubricBase)
    : 0;
  const teamScore = teamAvailable ? Math.max(0, teamScoreRaw + teamCompBonus - 0.05 * faintProxy) : 0;
  const SOLO_W = teamAvailable ? 0.60 : 1.00;
  const TEAM_W = teamAvailable ? 0.40 : 0;
  let score = SOLO_W * soloScore + TEAM_W * teamScore;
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

function toConfig(cand, enemy, catOverride) {
  const base = catOverride ? { ...catOverride } : CAT;
  const cfg = { cat: { ...base }, enemy: { ...enemy }, ai: {} };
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
         // Owner 2026-11-29 第1刀: expose cast-lock / windup state so bandBodies can reason about
         // enemy telegraph windows (whiff-punish) and teammate cast lock. All fields shipped-already
         // (battle.js: e.telegraph / e._beamRoot / e._castSlow / e.rotReady / f._castRoot / f._beamRoot / f._leapT).
         var es = Array.isArray(b && b.enemies) ? b.enemies.map(function(e){ return Object.freeze({ alive: !!(e&&e.alive), hp: +(e&&e.hp)||0, maxhp: +(e&&e.maxhp)||1, role: e&&e.role, species: e&&e.species, telegraph: +(e&&e.telegraph)||0, telegraphKind: (e&&e.telegraphKind)||null, _beamRoot: +(e&&e._beamRoot)||0, _castSlow: +(e&&e._castSlow)||0, rotReady: +(e&&e.rotReady)||0, _castT: +(e&&e._castT)||0, _lastCastT: +(e&&e._lastCastT)||0 }); }) : [];
         var tm = Array.isArray(b && b.team) ? b.team.map(function(m){ return Object.freeze({ alive: !!(m&&m.alive), hp: +(m&&m.hp)||0, maxhp: +(m&&m.maxhp)||1, _castRoot: +(m&&m._castRoot)||0, _beamRoot: +(m&&m._beamRoot)||0, _leapT: +(m&&m._leapT)||0 }); }) : [];
         ${SEARCH_INLINE_SRC}
         var safeThisCore = { enemies: Object.freeze(es), team: Object.freeze(tm), t: +(b&&b.t)||0, _stomp: +(b&&b._stomp)||0, _closing: +(b&&b._closing)||0, aiReact: +(b&&b.aiReact)||1, aiP: Object.freeze(Object.assign({}, (b&&b.aiP)||{})) };
         safeThisCore.search = function(bandOptions, frames){ return __rsiSearch(f, safeThisCore, bandOptions, frames); };
         var safeThis = Object.freeze(safeThisCore);
         return rawFn.call(safeThis, f);`
      );
    } catch (_) { band = null; }
    if (band) cfg.ai.band = band;
  }
  return cfg;
}

// Primary-build sweep (full enemy × persona cross-product) + fast probe for other builds.
function _runForBuild(candidate, catOverride, opts) {
  const enemies = opts.fast ? [ENEMIES[0]] : ENEMIES;
  const personas = opts.fast ? [null] : PERSONAS_SWEEP;
  const perPoint = [];
  for (const enemy of enemies) {
    for (const persona of personas) {
      const config = toConfig(candidate, enemy, catOverride);
      config.persona = persona;
      const result = evaluate(config, EVAL_OPTS);
      const scoreJudge = scoreConfig(result, JUDGE);
      const scoreBaseline = scoreConfig(result);
      perPoint.push({ enemy, persona, result, scoreJudge, scoreBaseline });
    }
  }
  const perEnemy = enemies.map(e => {
    const subset = perPoint.filter(p => p.enemy === e && (opts.fast || PERSONAS_SCORING.includes(p.persona)));
    const agg = (arr) => {
      if (COHORT_AGGREGATE === 'median') { const s = [...arr].sort((a,b)=>a-b); const n = s.length; return n % 2 ? s[(n-1)/2] : (s[n/2-1] + s[n/2]) / 2; }
      return Math.min(...arr);
    };
    return { enemy: e, minJudge: agg(subset.map(p => p.scoreJudge)), minBaseline: agg(subset.map(p => p.scoreBaseline)) };
  });
  const scoreJudge = perEnemy.reduce((s, p) => s + p.minJudge, 0) / perEnemy.length;
  const scoreBaseline = perEnemy.reduce((s, p) => s + p.minBaseline, 0) / perEnemy.length;
  const archivePoint = perPoint.find(p => p.persona === null && p.enemy === ENEMIES[0]) || perPoint[0];
  return { scoreJudge, scoreBaseline, perEnemy, perPoint, archivePoint };
}

function runCandidate(candidate) {
  // Multi-build main-cat (owner 2026-11-29 "主角 side build 采样"). Primary=fighter runs
  // full sweep (owner-trusted stable baseline); other builds fast probe (1 enemy × 1 persona).
  const primary = MAIN_BUILDS.find(k => k.build === 'fighter') || MAIN_BUILDS[0];
  const others  = MAIN_BUILDS.filter(k => k !== primary);
  const primRun = _runForBuild(candidate, primary, { fast: false });
  const otherRuns = others.map(kit => ({ build: kit.build, run: _runForBuild(candidate, kit, { fast: true }) }));
  const perBuild = [{ build: primary.build, run: primRun }, ...otherRuns];
  // Candidate PRIMARY score = fighter full-sweep (unchanged winner gate).
  const scoreJudge = primRun.scoreJudge;
  const scoreBaseline = primRun.scoreBaseline;
  const perEnemy = primRun.perEnemy;
  const perPoint = primRun.perPoint;
  // cross-build median = new generalization signal.
  const buildScores = perBuild.map(pb => pb.run.scoreJudge).sort((a,b)=>a-b);
  const crossBuildMedian = buildScores.length % 2
    ? buildScores[(buildScores.length-1)/2]
    : (buildScores[buildScores.length/2 - 1] + buildScores[buildScores.length/2]) / 2;
  // paired-std (pit A): from per-seed arrays in primary archivePoint
  const archivePoint = primRun.archivePoint;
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
    // NEW per-build data: minimal shape master can feed into ROLE_ARCHIVES.
    perBuild: perBuild.map(pb => ({
      build: pb.build,
      scoreJudge: pb.run.scoreJudge,
      scoreBaseline: pb.run.scoreBaseline,
      archiveResult: pb.run.archivePoint.result,
    })),
    crossBuildMedian,
    _stamp: process.env.RSI_STAMP || new Date().toISOString(),
    _evaluatorVersion: EVALUATOR_VERSION,
  };
}

// NOTE (owner 2026-11-29 role-lock guard): worker does NOT enforce role-lock itself. It only
// writes a cache row; propose.mjs's master gates archive admission via roleGuardCheck() when it
// reads the cache back. Keeping the guard master-side keeps one source of truth (the P-table
// thresholds live in propose.mjs) and lets `RSI_ROLE_LOCK=0` toggle behavior without rebuilding
// stale caches.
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
