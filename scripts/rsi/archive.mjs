// archive.mjs — MAP-Elites / quality-diversity archive for the RSI loop.
//
// WHY (owner: "keep a diverse set of winning rules, not one point"; RSI-SOTA plan P1): a plain
// optimizer collapses to ONE best param vector. Quality-diversity (MAP-Elites, Mouret & Clune 2015)
// instead keeps the best candidate found in each cell of a low-D BEHAVIOR space, so we retain a map
// of *qualitatively different* good rules (e.g. "hugs + wins fast" vs "kites + survives"). That map
// is also the few-shot seed for a future LLM proposer (plan P2) and a hedge against the judge's blind
// spots. Zero extra simulation cost: descriptors are read from metrics evaluate() ALREADY emits.
//
// Behavior descriptors (each binned to a small grid from existing per-scenario `.raw`/`.norm`):
//   • engage     — how close it fights      (posPct: higher = stays engaged/close)
//   • tempo      — how fast it acts/kills   (actsPct or 1/timeToKill proxy)
//   • durability — how much HP it keeps     (hpFracLeft)
//   • efficiency — how much it WHIFFS       (1 - negatedPct/100; low whiff = right side)
// Elite per cell = highest judge score. Pure data; no deps; JSON-serializable.
//
// UPGRADE (owner: "都升级"): added 4th descriptor `efficiency` so niches separate
// "high-output-but-whiffy" from "tight-and-clean" — prior 3D grid had 2/64 filled
// for 15+ cycles because rules kept colliding in the same engage×tempo×durability
// cell. 4D × 4 bins = 256 cells; more room for diverse elites.

const BINS = 4;                                   // 4⁴ = 256 cells — still legible, much more room

// Owner 2026-11-28 (self-reflect pit 13 CRITICAL): fixed [0,1] binning collapses to 2/256
// because observed values on durability / efficiency are all 0.9-1.0 (same bin). Replace with
// per-axis QUANTILE binning: every insert updates a per-axis sorted sample buffer, and the
// bin index comes from the value's rank within that buffer (not its absolute magnitude). This
// guarantees each axis uses its FULL dynamic range across observations — if all candidates
// score between 0.90 and 1.00 on durability, that range still spreads across 4 bins.
const MAX_HIST = 256;                             // cap per-axis history so JSON stays small

// SCOPE CAVEAT (owner 2026-11-28 — re-emitted every archive write so rsi-loop.mjs cannot silently
// strip it by overwriting the file). Independent reviewer + pit-digger subagents both found the
// manually-inserted top-level key was wiped by propose.mjs writeFileSync on the next cycle; the
// fix is to make summary() emit it authoritatively.
const SCOPE_CAVEAT = (
  'ALL ELITES BELOW ARE SCOPED TO: build=fighter, species=tangyuan(role-overridden), stats={pow:90,agi:80,vit:130,cha:60}, ' +
  'loadout={q:melee×1.4, e:projectile×1.1}, element=fire-only, level=16, affinity=60, enemies=doudou-1100/130 & doudou-2400/280, ' +
  '1v1/1vN only (NO teammates ever — evaluator.mjs:220 builds single-cat team), target picked by engine default, ' +
  'persona-scoring subset={null,lazy,explorer,panicky} (masher/cautious/impatient/balanced NOT scored). ' +
  'Winners DO NOT generalize to tank/dps/assassin/control/support build, to non-melee-plus-projectile kits, to team fights, ' +
  'to target-selection decisions, to peel/focus-fire/heal-aim quality, or to other enemy types. ' +
  'DO NOT apply any elite to battle.js without a build-gate + a kit-kind gate + re-verification once the evaluator extension ' +
  'roadmap (playtest-log.md ## RSI roadmap) lands.'
);
const clamp01 = x => (x < 0 ? 0 : x > 1 ? 1 : x);
// Fixed-range bin used only as fallback when the axis history is too small.
const absBin = x => Math.min(BINS - 1, Math.max(0, Math.floor(clamp01(x) * BINS)));
// Quantile bin: v's rank within sorted sample → bin index spreading observed values across BINS.
function qBin(v, sorted) {
  if (!sorted || sorted.length < BINS) return absBin(v);
  // Find insertion rank (count of elements ≤ v).
  let lo = 0, hi = sorted.length;
  while (lo < hi) { const mid = (lo + hi) >>> 1; if (sorted[mid] <= v) lo = mid + 1; else hi = mid; }
  const rank = lo / sorted.length;                // 0..1
  return Math.min(BINS - 1, Math.max(0, Math.floor(rank * BINS)));
}
function _insertSorted(arr, v) {
  let lo = 0, hi = arr.length;
  while (lo < hi) { const mid = (lo + hi) >>> 1; if (arr[mid] <= v) lo = mid + 1; else hi = mid; }
  arr.splice(lo, 0, v);
  if (arr.length > MAX_HIST) arr.splice(Math.floor(MAX_HIST * 0.05), arr.length - MAX_HIST); // trim low-rank first to keep high-end detail
}

// Owner 2026-11-28: PRIOR descriptor pulled outcome metrics (survival/positioning/efficiency)
// from one single scenario. Problem: candidates with wildly different BAND BEHAVIOR (suicide-rush
// 20-50 vs ultra-slow-chip 170-220) produced similar OUTCOMES on autoDrive easy-enemy → collapsed
// to same cell → archive 7/256 stuck.
//
// NEW: behavior fingerprint from the candidate's actual band function. Probe the band over a
// representative set of (hp, cd, this-state) inputs and compute descriptor from the RETURNED
// band parameters (min/max/rush/role). This makes descriptor a function of WHAT THE CANDIDATE DOES,
// not what the engine does downstream of its choices. Non-band candidates (baseline) fall back to
// outcome metrics so they still get a cell.
//
// Axes (all 0..1):
//   engage      — inverted mean band center: tighter (lower min+max) = higher engage
//   tempo       — rush ratio: how aggressively the band commits to "rush = min"
//   durability  — mean band width (max-min) normalized: wider = more adaptive = lower durability pressure
//   efficiency  — role entropy across probe points: more role changes = lower efficiency (reactive)
function _probeBand(candidate) {
  if (!candidate || typeof candidate.band !== 'function') return null;
  const probePoints = [
    { f: { hp: 95, maxhp: 100, cd: { q: 0,   e: 0   } }, this: { enemies: [{alive:true,hp:900,maxhp:1000}],                          team: [], t: 0,  _stomp: 0,   _closing: 0   } },
    { f: { hp: 70, maxhp: 100, cd: { q: 1.5, e: 1.5 } }, this: { enemies: [{alive:true,hp:600,maxhp:1000}],                          team: [], t: 10, _stomp: 0.2, _closing: 0.1 } },
    { f: { hp: 45, maxhp: 100, cd: { q: 3,   e: 3   } }, this: { enemies: [{alive:true,hp:400,maxhp:1000}],                          team: [{alive:true,hp:40,maxhp:100}], t: 20, _stomp: 0.4, _closing: 0.3 } },
    { f: { hp: 20, maxhp: 100, cd: { q: 0,   e: 2   } }, this: { enemies: [{alive:true,hp:150,maxhp:1000},{alive:true,hp:800,maxhp:1000}], team: [], t: 30, _stomp: 0.6, _closing: 0.5 } },
    { f: { hp: 90, maxhp: 100, cd: { q: 0,   e: 0   } }, this: { enemies: [{alive:true,hp:900,maxhp:1000},{alive:true,hp:900,maxhp:1000},{alive:true,hp:900,maxhp:1000}], team: [], t: 5,  _stomp: 0,   _closing: 0   } },
  ];
  const samples = [];
  for (const p of probePoints) {
    try {
      const r = candidate.band.call(p.this, p.f);
      if (r && Number.isFinite(r.min) && Number.isFinite(r.max) && r.max >= r.min) {
        samples.push({ min: r.min, max: r.max, rush: Number.isFinite(r.rush) ? r.rush : r.min, role: r.role || 'bruiser' });
      }
    } catch (_) {}
  }
  if (!samples.length) return null;
  return samples;
}
function _behaviorDescriptor(samples) {
  // engage: inverse of mean band center over 300 (wider = lower). Tighter bands → higher engage.
  const centers = samples.map(s => (s.min + s.max) / 2);
  const meanCenter = centers.reduce((a,b)=>a+b,0) / centers.length;
  const engage = clamp01(1 - meanCenter / 300);
  // tempo: how often rush == min (full commit). Also captures assassin role frequency.
  const rushRatio = samples.map(s => s.min > 0 ? clamp01(1 - (s.rush - s.min) / Math.max(10, s.max - s.min)) : 1);
  const tempo = rushRatio.reduce((a,b)=>a+b,0) / rushRatio.length;
  // durability: mean band width (narrower = more committed = less durable). Invert so wide → high durability.
  const widths = samples.map(s => s.max - s.min);
  const meanWidth = widths.reduce((a,b)=>a+b,0) / widths.length;
  const durability = clamp01(meanWidth / 100);           // width ~100 → full durability
  // efficiency: role diversity (number of distinct roles across probes). More roles = adaptive = lower efficiency.
  const roles = new Set(samples.map(s => s.role));
  const efficiency = clamp01(1 - (roles.size - 1) / 4);  // single role → 1.0, 4 roles → 0.0
  return { engage, tempo, durability, efficiency };
}
function descriptor(result, candidate) {
  // PRIMARY: behavior fingerprint from candidate's band fn.
  if (candidate && typeof candidate.band === 'function') {
    const samples = _probeBand(candidate);
    if (samples) return _behaviorDescriptor(samples);
  }
  // FALLBACK: outcome metrics (legacy). Only reached for candidates without a band fn (baseline,
  // reward-only candidates) or when probe fails — these need a cell too.
  const s = result?.perScenario || {};
  const live = s['solo-live'] || s['multi'] || s['solo-pinned'] || {};
  const raw = live.raw || {}, norm = live.norm || {};
  const engage = Number.isFinite(norm.positioning) ? norm.positioning
    : Number.isFinite(raw.posPct) ? raw.posPct / 100 : 0.5;
  const tempo = Number.isFinite(norm.speed) ? norm.speed
    : Number.isFinite(raw.timeToKill) ? clamp01(1 - raw.timeToKill / 20) : 0.5;
  const durability = Number.isFinite(norm.survival) ? norm.survival
    : Number.isFinite(raw.hpFracLeft) ? raw.hpFracLeft : 0.5;
  const efficiency = Number.isFinite(norm.efficiency) ? norm.efficiency
    : Number.isFinite(raw.negatedPct) ? clamp01(1 - raw.negatedPct / 100) : 0.5;
  return { engage, tempo, durability, efficiency };
}

export function makeArchive() {
  const cells = new Map();   // key "e,t,d,ef" -> { key, descriptor, score, candidate, label }
  // Per-axis sorted sample buffers for quantile binning. Rebuild cell keys on every insert so
  // existing elites stay consistent with new distribution bounds.
  const hist = { engage: [], tempo: [], durability: [], efficiency: [] };
  const _descList = [];      // observed descriptors (for rebin pass)
  function _keyFor(d) {
    return `${qBin(d.engage, hist.engage)},${qBin(d.tempo, hist.tempo)},${qBin(d.durability, hist.durability)},${qBin(d.efficiency, hist.efficiency)}`;
  }
  function _rebinAll() {
    const entries = [...cells.values()];
    cells.clear();
    for (const e of entries) {
      const newKey = _keyFor(e.descriptor);
      const cur = cells.get(newKey);
      if (!cur || e.score > cur.score) cells.set(newKey, { ...e, key: newKey });
    }
  }
  return {
    // DIVERSITY-FIRST MODE (owner mandate 2026-11-29 — formalized after audit of RSI standing cron):
    // Admission has NO strength floor relative to baseline, NO 2σ margin requirement, and NO
    // reject-if-below-baseline. A candidate whose descriptor lands in an EMPTY cell is admitted
    // unconditionally — filling niches beats refining margins at this stage. For OCCUPIED cells,
    // strictly higher score wins (ties keep the incumbent). Role-lock gating happens upstream in
    // propose.mjs (_admitToARCHIVE → roleGuardCheck); everything that passes role-lock is legal
    // for archival here. The 2σ noise-floor gate downstream (propose.mjs VERDICT block) only
    // controls auto-apply — it does NOT prevent archival. This is intentional: the archive is a
    // MAP of qualitatively different behaviors, not a leaderboard of winners.
    add(result, score, candidate, label) {
      if (!Number.isFinite(score)) return false;
      const d = descriptor(result, candidate);
      _descList.push(d);
      _insertSorted(hist.engage, d.engage);
      _insertSorted(hist.tempo, d.tempo);
      _insertSorted(hist.durability, d.durability);
      _insertSorted(hist.efficiency, d.efficiency);
      // Rebin existing elites against new distribution (cheap: coverage currently ≤ 256).
      _rebinAll();
      const key = _keyFor(d);
      const cur = cells.get(key);
      // Empty cell → admit (diversity-first). Occupied cell → admit only if strictly higher.
      if (!cur || score > cur.score) {
        cells.set(key, { key, descriptor: d, score, candidate, label: label || (candidate && candidate.id) || '?' });
        return true;
      }
      return false;
    },
    summary() {
      const elites = [...cells.values()].sort((a, b) => b.score - a.score);
      return {
        _scope_caveat: SCOPE_CAVEAT,
        coverage: cells.size, grid: `${BINS}x${BINS}x${BINS}x${BINS}`, maxCells: BINS ** 4,
        _binningMode: hist.engage.length >= BINS ? 'quantile' : 'fixed',
        _histObservations: _descList.length,
        best: elites[0] || null,
        elites: elites.map(e => ({ cell: e.key, score: +e.score.toFixed(4), label: e.label, descriptor: {
          engage: +e.descriptor.engage.toFixed(2), tempo: +e.descriptor.tempo.toFixed(2), durability: +e.descriptor.durability.toFixed(2),
          efficiency: +(e.descriptor.efficiency ?? 0).toFixed(2),
        }, candidate: e.candidate })),
      };
    },
  };
}
