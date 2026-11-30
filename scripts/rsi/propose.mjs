/* Cat Bond — PROPOSER harness (structural-rule half of a self-improving AI loop).
 * scripts/rsi/propose.mjs
 *
 * ======================================================================
 * MODE (2026-11-29 — standing cron directive): DIVERSITY-FIRST.
 *   The RSI archive is a MAP of qualitatively different positioning behaviors
 *   (MAP-Elites / quality-diversity), NOT a leaderboard of winners. The cron
 *   proposer should TARGET EMPTY CELLS in the 4-axis grid (engage × tempo ×
 *   durability × efficiency, 4⁴ = 256 cells) and generate STRUCTURALLY
 *   DISTINCT bandBodies — different signal reads, not numeric-tuning siblings.
 *   Candidates are NOT required to beat baseline; filling niches is the
 *   deliverable. Archive admission (archive.mjs:add) has NO strength floor
 *   relative to baseline — empty cells admit unconditionally, occupied cells
 *   admit only strictly higher score. The 2σ noise-floor gate in the VERDICT
 *   block is announce-only (controls auto-apply), NOT archival. Role-lock
 *   (roleGuardCheck below) is the ONLY admission gate.
 *   Full cron prompt: .claude/crons/rsi-diversity.md
 *   Archive explorer: `node scripts/rsi/archive-dump.mjs [--empty]`
 * ======================================================================
 *
 * ======================================================================
 * PENDING (2026-11-25): P1 species-passive system is in the design branch.
 * See docs/combat-redesign/BALANCE-BRIEF-passive-p1.md for the 12 cats + numbers.
 * Current proposer picks winning positioning RULES assuming a passive-less
 * sim; after the P1 PRs land, rule fitness will shift because 杏仁 rewards
 * MOVE-based rules more, 桃桃 rewards STILLNESS-based rules more, 墨球
 * rewards distance-based STEALTH rules etc. When traits.js exists, re-tag
 * each proposed candidate with the P1 cat it best suits (via ai.band
 * metadata) so archive cells don't rank rules against the wrong cat.
 * ======================================================================
 *
 * WHERE THIS SITS IN THE RSI LOOP (read evaluator.mjs first — this file builds ON it):
 *   The sibling NUMERIC optimizer tunes SCALARS (band distances, dodge chance) by search.
 *   This PROPOSER is the Eureka / FunSearch shape: a proposer emits candidate STRUCTURE —
 *   whole AI RULES (positioning policies) or whole REWARD MODELS (proposed definitions of
 *   "good play") expressed AS CODE — the evaluator scores them as GROUND TRUTH, and winners
 *   are kept. Structure is the thing a scalar sweep cannot discover: "hug when my melee is
 *   up, pull to mid-range while it recharges, retreat below 40% HP" is a RULE, not a number.
 *
 * NO LLM / NO NETWORK (by constraint — no creds here). So instead of an LLM proposer we ship
 *   the HARNESS + the SEAM + a few HAND-WRITTEN candidate rules that prove the pipeline end to
 *   end. Dropping in an LLM proposer later means only: have it emit objects in the CANDIDATE
 *   schema below (an `ai.band` function body + metadata). Nothing else changes.
 *
 * WHAT IT DOES:
 *   1. Defines a clean CANDIDATE schema (see below) that `evaluate` consumes WITHOUT editing
 *      battle.js — primary lever `ai.band:(f)=>({min,max,rush,role,hp})` (a positioning RULE),
 *      secondary lever a custom `rewardModel` (a proposed definition of good play).
 *   2. Implements a DEFAULT local heuristic JUDGE (goodCombatJudge) as the external-ground-truth
 *      reward PROXY stand-in, with a documented seam to swap in a real LLM-as-judge / imported
 *      best-practice AI heuristic. (See JUDGE SEAM below.)
 *   3. Runs every candidate through the REAL evaluator across its scenarios, scores each under
 *      BOTH the engine baseline AND the heuristic judge, RANKS them, and prints a leaderboard
 *      with per-scenario numbers so you can SEE why a rule won.
 *   4. Ships hand-written proofs: a ready-aware hit-and-run rule that MEASURABLY BEATS the engine
 *      default on survival+win, plus a deliberately-bad control ("stand at max range") that must
 *      rank LAST. Deterministic (seeded) and bounded (~a few seconds).
 *
 * DISCIPLINE: imports the REAL evaluator; never reimplements combat/metrics; candidates are
 *   scored only by the evaluator (ground truth), never by assertion; edits nothing outside
 *   scripts/rsi/. Not wired into `npm run check`.
 */
import { evaluate, scoreConfig, DEFAULT_WEIGHTS, updatePairPosterior, BUILD_KIT_POOL } from './evaluator.mjs';
import { getMatrixScorer } from './combat-matrix-reward.mjs';
import { makeArchive } from './archive.mjs';
import { writeFileSync, readFileSync, mkdirSync, existsSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import pathMod from 'node:path';
import { fork } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpus } from 'node:os';

// Owner 2026-11-28 ask: candidates should run in PARALLEL child processes with per-candidate
// results cached on disk. Each candidate hashes to a stable key; if the cache has it, skip the
// 1-2 min evaluate() call. Fork worker = scripts/rsi/propose-worker.mjs runs a single candidate
// and writes to CACHE_DIR/<key>.json. Master reads back, aggregates, archives.
const CACHE_DIR = pathMod.join(pathMod.dirname(fileURLToPath(import.meta.url)), 'results-cache');
const EVALUATOR_VERSION = 'v6-2026-11-30-team-judge-dao';      // bump when evaluator semantics change
// Owner 2026-11-29: after correlation probe ρ(judge, combat-matrix)=−0.300, blend the owner-visible
// ship-gate matrix into the reward so RSI cycles move the gate instead of farming judge Nash.
// Blend coefficients: MATRIX_W=0.7 (ship gate), JUDGE_W=0.3 (keep the "can it win" signal).
// Matrix is scaled into the same 0..1 band as judge so the sum lives in a readable range.
const MATRIX_W = 0.7;
const JUDGE_W  = 0.3;
function _cacheKey(candidate) {
  // Owner 2026-11-28 debug: master was hashing candidate.band.toString() (the safeThis-wrapper
  // function text, identical for every agent-proposed candidate) while propose-worker.mjs hashed
  // candidate.bandBody (raw source). Different hashes → worker wrote to <bandBodyHash>.json,
  // master tried to read <wrapperHash>.json → always MISS → "worker produced no cache — skipping"
  // for every parallel candidate. Prefer bandBody when the candidate has one (agent proposals);
  // fall back to band.toString() for hand-authored rules (which route through serial anyway).
  const bandSrc = candidate.bandBody || (candidate.band && candidate.band.toString()) || null;
  const sig = JSON.stringify({ id: candidate.id, label: candidate.label, kind: candidate.kind, bandSrc, ev: EVALUATOR_VERSION });
  return createHash('sha256').update(sig).digest('hex').slice(0, 16);
}
function _cachePath(candidate) { return pathMod.join(CACHE_DIR, `${_cacheKey(candidate)}.json`); }
function _readCache(candidate) {
  const p = _cachePath(candidate);
  if (!existsSync(p)) return null;
  try { return JSON.parse(readFileSync(p, 'utf8')); } catch (_) { return null; }
}
function _writeCache(candidate, row) {
  try { if (!existsSync(CACHE_DIR)) mkdirSync(CACHE_DIR, { recursive: true }); } catch (_) {}
  try { writeFileSync(_cachePath(candidate), JSON.stringify(row, null, 2)); } catch (_) {}
}

// MAP-Elites archive (RSI-SOTA plan P1): keep the best candidate in each BEHAVIOR niche, not just
// the single top scorer — a diverse map of winning rules. Filled in runCandidate, dumped in main().
const ARCHIVE = makeArchive();   // legacy single-archive (cross-role median)
// Per-role archives: each role learns its own best positioning rules, independent
// of other roles. Keyed by role name; populated once MAIN_BUILDS is known (below).

// ============================================================================================
// OPERATING POINTS (owner upgrade 2026-11-26 "都升级"). Previously a single pinned enemy meant a
// rule could over-fit one difficulty slot and the passive control could hide behind one soft
// matchup. We now sweep TWO operating points — a moderate fight (the historical setting) and a
// harder fight — and SUM each candidate's judge score across both. A rule that wins only one setup
// cannot game the sweep; the deliberately-bad "stand at max range" control falls out of the top on
// the harder point because it can't actually win the fight once the enemy hits harder.
// ============================================================================================
// Owner 2026-11-28 pit D (adversarial self-reflect): prior ENEMIES = [doudou,doudou] made every
// winner overfit doudou's林间伏击 passive timing. Now sweep across species × role × element ×
// passive-category × difficulty so no single trait timing can carry a candidate. All historical
// archive scores from before this expansion become apples-to-oranges and will be re-earned.
// Picked (covers 7 of 9 passive categories, 5 roles, 5 elements):
//  - doudou  (tabby,   fire-ish N,   fighter, ambush-backstab)         — moderate
//  - lanbao  (blue,    water R,      fighter, hit-chill-stacks)        — moderate-hard, applies frost
//  - senlin  (maine,   grass SR,     tank,    persistent-plant-body)   — tanky, slow but durable
//  - baomao  (bengal,  normal SR,    assassin, crit/pounce)             — high burst, fragile
//  - yunduo  (ragdoll, light R,      support, heal-link → spreads heal) — healer enemy, drags fights long
//  - duanduan(apricot, elec R,       assassin, dash-echo lightning)     — kiter, hit-and-run
//  - xingchen(mystic,  mystic SSR,   control, astral-chill + silence)   — hard endgame boss
// Owner 2026-11-29 insight: previous ENEMIES punished close-range POORLY because
// most entries are fighters with melee basics — `disciplined-hug` winning was an
// evaluator artifact ("hug fighter, no punish"). Added three `role` + `kitHint`
// archetypes the simulator can SPAWN WITH RANGED/CONTROL/BURST KITS so close-range
// candidates are actually stress-tested. Fields:
//   role: tags the enemy for cat-bond's enemy AI (ranged-dps / control / burst)
//   kitHint: evaluator uses this to pick the enemy's Q/E skill kinds so it
//     doesn't just basic-attack. Enemies without kitHint fall back to species defaults.
const ENEMIES = [
  { species: 'doudou',   hp: 1100, dmg: 130 },                                      // moderate ambush fighter
  { species: 'lanbao',   hp: 1400, dmg: 160 },                                      // chill-stack water fighter
  { species: 'senlin',   hp: 2600, dmg: 140 },                                      // grass tank, lives long
  { species: 'baomao',   hp:  900, dmg: 220 },                                      // bengal crit burst, glass cannon
  { species: 'yunduo',   hp: 1600, dmg: 110 },                                      // heal-link support — forces timeout fights
  { species: 'duanduan', hp: 1100, dmg: 180 },                                      // dash-echo kiter
  { species: 'xingchen', hp: 3200, dmg: 260 },                                      // SSR control boss
  // Three new close-range-punish archetypes (owner 2026-11-29). Fewer `fighter`
  // entries would be safer but KEEP all 7 above for archive-continuity (prior
  // elites were scored against them); additions are additive.
  { species: 'youling',  hp: 1300, dmg: 170, role: 'dps',      kitHint: 'ranged'  },  // 幽幽 — dark DPS, ranged kiter (arcanePulse/hex), punishes hug
  { species: 'mengmai',  hp: 1500, dmg: 150, role: 'control',  kitHint: 'control' },  // 孟买 — dark control, binds/dizzies rushers (shadowTendrils)
  { species: 'nietu',    hp:  850, dmg: 260, role: 'assassin', kitHint: 'burst'   },  // 聂涂 — glass-cannon assassin burst, punishes slow retreat
];

// Owner 2026-11-27 Step E / 2026-11-28 panicky-exclusion:
// PERSONAS_SWEEP evaluates candidates on multiple archetypes so RSI doesn't overfit to
// one playstyle. Each run produces a per-persona score; the COHORT score is the MIN
// across a SUBSET of SCORING personas (defined by PERSONAS_SCORING below) so one bad
// persona can't crush every candidate's score.
//
// Why exclude panicky from scoring: diagnostic (cycle 2026-11-28T02:18:13Z) shows
// panicky solo-live win=0.00 output=0.46 on baseline too — panicky's wild random-taps
// + 80px aim jitter + 55° vision cone fundamentally can't aim at a solo enemy. It's
// an archetype that SHOULD lose; using it as a score floor means no candidate ever
// passes. Panicky still runs in the sweep so we see IF a candidate specifically
// helps panicky; it just doesn't define the cohort min.
const PERSONAS_SWEEP = [null, 'lazy', 'explorer', 'panicky'];
const PERSONAS_SCORING = [null, 'lazy', 'explorer', 'panicky']; // median experiment: include panicky
const COHORT_AGGREGATE = 'median';                              // 'min' | 'median'
const CAT = {
  build: 'fighter', stats: { pow: 90, agi: 80, vit: 130, cha: 60 },
  loadout: { q: { kind: 'melee', power: 1.4, cd: 1.1 }, e: { kind: 'projectile', power: 1.1, cd: 1.0 } },
};
// Owner 2026-11-29: multi-build evaluation for the MAIN cat. Previously the agent
// candidate was only evaluated on the hardcoded fighter kit above — winners did not
// generalize to tank/dps/support/assassin/control. Now loop over one representative
// kit per role (highest-deploymentWeight per role) and score the candidate against
// EACH role, then take the median across roles as the candidate's "generalization
// score." Also keep per-role archives so we learn the best positioning rule FOR
// EACH role separately (tank wants different bands than dps).
const MAIN_BUILDS = (() => {
  const byRole = new Map();
  for (const kit of BUILD_KIT_POOL) {
    if (!byRole.has(kit.build) || kit.deploymentWeight > byRole.get(kit.build).deploymentWeight) {
      byRole.set(kit.build, kit);
    }
  }
  return [...byRole.values()];   // one representative kit per role
})();
// Per-role archives: each role learns its own best positioning rules, independent of other roles.
const ROLE_ARCHIVES = Object.fromEntries(MAIN_BUILDS.map(kit => [kit.build, makeArchive()]));
// -----------------------------------------------------------------------------------------------
// Owner 2026-11-29 ROLE-LOCK GUARD. A tank/fighter/assassin build whose winning bandBody returns
// far-standoff distances (min>120) optimizes score but destroys role fantasy; same for
// dps/control/support that hug (min<80). Guard samples the candidate's band at 3 canonical
// states and rejects it from archive admission (BOTH the legacy single ARCHIVE and per-role
// ROLE_ARCHIVES) when the returned `min` violates the role's canonical stance (mirror of
// battle.js:1226-1234 P table). Opt-out via `RSI_ROLE_LOCK=0` for A/B comparison cycles.
// -----------------------------------------------------------------------------------------------
const RSI_ROLE_LOCK_ON = process.env.RSI_ROLE_LOCK !== '0';
const FRONTLINE_MAX_MIN = { tank: 100, fighter: 140, assassin: 110 };    // frontliners must stay close
const BACKLINE_MIN_MIN  = 80;                                            // dps/control/support must keep standoff
const ROLE_LOCK_STATS = { consideredARCHIVE: 0, rejectedARCHIVE: 0, rejectedRoleWrites: 0 };
function roleGuardCheck(candidate, build) {
  if (!RSI_ROLE_LOCK_ON) return { pass: true, reason: 'disabled' };
  if (!candidate || typeof candidate.band !== 'function') return { pass: true, reason: 'no-band' };
  // Minimum plausible `this` for a bandBody that reads enemies/team/t/_closing (mirror of the
  // safeThis built in the agent-candidate wrapper at line 458).
  const probeThis = { enemies: [], team: [], t: 0, aiP: {}, _stomp: 0, _closing: 0 };
  const states = [
    { tag: 'hp=1.0,ready',   f: { hp: 100, maxhp: 100, cd: { q: 0,   e: 0   }, cat: { buildType: build } } },
    { tag: 'hp=0.5,ready',   f: { hp: 50,  maxhp: 100, cd: { q: 0,   e: 0   }, cat: { buildType: build } } },
    { tag: 'hp=0.2,cooling', f: { hp: 20,  maxhp: 100, cd: { q: 3,   e: 3   }, cat: { buildType: build } } },
  ];
  const frontlineCap = FRONTLINE_MAX_MIN[build];      // tank/fighter/assassin
  const isBackline = !frontlineCap && (build === 'dps' || build === 'control' || build === 'support');
  for (const st of states) {
    let band;
    // Malformed candidates → PASS (don't double-penalize; other guards already reject them).
    try { band = candidate.band.call(probeThis, st.f); }
    catch (_) { return { pass: true, reason: 'threw' }; }
    if (!band || !Number.isFinite(band.min)) return { pass: true, reason: 'no-min' };
    if (frontlineCap != null && band.min > frontlineCap) {
      return { pass: false, reason: `min=${band.min.toFixed(0)} > ${frontlineCap} at ${st.tag}` };
    }
    if (isBackline && band.min < BACKLINE_MIN_MIN) {
      return { pass: false, reason: `min=${band.min.toFixed(0)} < ${BACKLINE_MIN_MIN} at ${st.tag}` };
    }
  }
  return { pass: true, reason: 'ok' };
}
function _winningBuild(perBuild) {
  if (!Array.isArray(perBuild) || !perBuild.length) return null;
  const score = pb => Number.isFinite(pb?.scoreJudge) ? pb.scoreJudge : (pb?.run?.scoreJudge ?? -Infinity);
  return perBuild.reduce((a, b) => score(b) > score(a) ? b : a).build;
}
// Wraps the legacy single-ARCHIVE admission with a role-lock check on the candidate's WINNING
// build (the build whose scoreJudge is highest in perBuild). Used at all 4 archive-add sites.
function _admitToARCHIVE(result, scoreJudge, candidate, perBuild) {
  ROLE_LOCK_STATS.consideredARCHIVE++;
  const winBuild = _winningBuild(perBuild);
  if (winBuild) {
    const g = roleGuardCheck(candidate, winBuild);
    if (!g.pass) {
      ROLE_LOCK_STATS.rejectedARCHIVE++;
      console.log(`[role-lock] rejected ${candidate.id || candidate.label} from ARCHIVE on winning-build=${winBuild}: ${g.reason}`);
      return;
    }
  }
  ARCHIVE.add(result, scoreJudge, candidate, candidate.id || candidate.label);
}
// Feed per-build archive points into their role archive. Called both from master's serial path
// AND from the cache-hit paths (so worker results flow in too). Each pb is role-locked
// independently — a tank-build pb with min>100 is skipped on the tank role archive even if
// the candidate passed on fighter (role fantasy per-build, not aggregate).
function _feedRoleArchives(perBuild, candidate) {
  if (!Array.isArray(perBuild)) return;
  for (const pb of perBuild) {
    const arch = ROLE_ARCHIVES[pb.build];
    if (!arch) continue;
    const res = pb.archiveResult || pb.run?.archivePoint?.result;
    const sj = Number.isFinite(pb.scoreJudge) ? pb.scoreJudge : pb.run?.scoreJudge;
    if (!(res && Number.isFinite(sj))) continue;
    const g = roleGuardCheck(candidate, pb.build);
    if (!g.pass) {
      ROLE_LOCK_STATS.rejectedRoleWrites++;
      console.log(`[role-lock] rejected ${candidate.id || candidate.label} on role=${pb.build}: ${g.reason}`);
      continue;
    }
    arch.add(res, sj, candidate, candidate.id || candidate.label);
  }
}
// Owner 2026-11-28 pit A (self-reflect CRITICAL): 3 seeds gave winner margins of 0.012-0.020
// smaller than cross-seed std (~0.017). Bumped to 5 seeds (compromise with wall-clock budget;
// 9 seeds × 5 scenarios × 7 enemies × 4 personas blew the 15-min per-cycle budget) AND added a
// 2σ paired-std winner gate at the announce step. 5 seeds cuts SE by ~1/√(5/3) = 1.3× over the
// 3-seed baseline; still insufficient for TRUE statistical significance but the gate declares
// NOISE-SUSPECT when margin < 2σ, blocking downstream auto-apply either way.
// Owner 2026-11-29 第1刀 follow-up: seeds 5→20 to compress 2σ noise floor so cast-lock-aware
// agents' +0.013 margin can be confirmed or refuted. SE scales 1/√n → 2× tighter than n=5.
const EVAL_OPTS = { seeds: [7, 42, 101, 13, 202, 311, 419, 523, 631, 743, 857, 971, 1087, 1201, 1319, 1433, 1549, 1663, 1783, 1901], frames: 1800, scenarios: ['solo-pinned', 'solo-live', 'multi', 'team-2-live', 'team-2-multi', 'team-3-roled'] };

// ============================================================================================
// CANDIDATE (PROPOSAL) SCHEMA — the clean contract an LLM proposer (or a human) emits. Every
// candidate is a plain object; `toConfig()` turns it into exactly what evaluate() accepts.
//
//   Candidate = {
//     id          : string,              // stable key for the leaderboard
//     label       : string,              // human-readable name
//     kind        : 'baseline' | 'rule' | 'reward' | 'control',
//     rationale   : string,              // WHY the proposer thinks this is good play (free text)
//     band        : (f) => ({min,max,rush,role,hp})   // OPTIONAL positioning RULE (primary lever).
//                                        //   f is the live fighter; f.hp/f.maxhp, f.cd.q/.e (cooldowns)
//                                        //   are readable. Omit to use the engine's own kitRangeBand.
//     rewardModel : (result, ctx) => number            // OPTIONAL proposed definition of "good play"
//                                        //   (secondary lever). Omit to be judged by the shared judge.
//     config      : partial eval config overrides (rare; cat/enemy tweaks).
//   }
//
// A candidate is thus EITHER "a new positioning rule" (set `band`) OR "a new reward model"
// (set `rewardModel`) — or both. Both are scored by the SAME evaluator, so they are comparable.
// ============================================================================================
function toConfig(candidate, enemy, catOverride) {
  // catOverride (optional) replaces the default fighter CAT — used by the multi-build
  // loop in runCandidate (owner 2026-11-29 "主角 side build 采样"). Candidate's own
  // config.cat (if any) still wins last — a candidate can always force its own kit.
  const base = catOverride ? { ...catOverride } : CAT;
  const cfg = { cat: { ...base, ...(candidate.config?.cat || {}) }, enemy: { ...enemy, ...(candidate.config?.enemy || {}) }, ai: {} };
  if (candidate.band) cfg.ai.band = candidate.band;
  if (candidate.frozen) cfg.ai.frozen = true;
  return cfg;
}

// ============================================================================================
// EXTERNAL-JUDGE / BEST-PRACTICE SEAM (owner-requested — "use the best AI/framework as a
// ground-truth reward proxy"). This is the injection point where an EXTERNAL ground truth
// supplies the score INSTEAD of (or blended with) the engine's own weighted sum.
//
//   SIGNATURE a judge must honor (same as evaluator.scoreConfig's function rewardModel):
//       judge(result, ctx) => finite Number        // higher = better; any scale
//     result : full evaluate() output (raw + normalized metrics for EVERY scenario) — JSON-able.
//     ctx    : { baseline(weights?), weightedSum(norm,weights), DEFAULT_WEIGHTS }  helpers.
//
//   DEFAULT (shipped): goodCombatJudge — a hand-coded "good combat AI" RUBRIC acting as the
//     offline stand-in proxy. It encodes best-practice priorities an experienced player would
//     name, evaluated ONLY from the live/multi scenarios the pinned verifiers could never see:
//       + WIN the fight (both live and the 3-pack)                         [most important]
//       + SURVIVE (keep HP; getting surrounded in multi is punished hard)
//       + deal real OUTPUT (don't stall) — measured on the pinned baseline
//       - don't WHIFF (negated-offense efficiency proxy)
//       - don't OVEREXTEND / disengage (stay in the engagement band)
//     It is intentionally survival+win-weighted MORE than the engine baseline, so a rule that
//     trades a little raw DPS for not-dying scores better here than under DEFAULT_WEIGHTS —
//     that divergence is the POINT of having an external proxy.
//
//   HOW TO SWAP IN A STRONGER (REAL) JUDGE — replace goodCombatJudge with, e.g.:
//       const llmJudge = async-prefetched or sync (result, ctx) => {
//         // 1. JSON.stringify(result.perScenario) into a prompt describing the fight,
//         // 2. call YOUR Claude/other endpoint (pre-fetch the label; keep this fn sync),
//         // 3. parse a 0..1 ground-truth score from the reply,
//         // 4. optionally blend with the engine's own numbers to stay anchored:
//         return 0.6 * labelFromJudge + 0.4 * ctx.baseline();
//       };
//     ...then pass it as the harness JUDGE below. The pipeline is judge-agnostic: anything that
//     honors the (result, ctx)=>number contract drops in with zero other changes. Because the
//     judge receives the FULL raw metrics and returns a scalar, it can OVERRIDE or TEMPER the
//     engine's self-measured reward with an external "ground truth" the engine cannot compute.
// ============================================================================================
function goodCombatJudge(result, ctx) {
  const live = result.perScenario['solo-live'];
  const multi = result.perScenario['multi'];
  const pin = result.perScenario['solo-pinned'];
  // Fall back gracefully if a scenario subset was run.
  const L = live?.norm, M = multi?.norm, P = pin?.norm;
  const avg = (a, b) => (a != null && b != null) ? (a + b) / 2 : (a ?? b ?? 0);
  const rubric = {
    win: avg(L?.win, M?.win),                         // did we actually win the fight(s)?
    survival: avg(L?.survival, M?.survival),          // did we keep HP (not get worn down / surrounded)?
    output: P?.output ?? avg(L?.output, M?.output),   // can we deal real damage (not stall)?
    efficiency: avg(L?.efficiency, M?.efficiency),    // are our hits landing (not whiffing / negated)?
    positioning: avg(L?.positioning, M?.positioning), // staying engaged, not fled to a corner?
  };
  // best-practice priorities: winning + not dying dominate; output matters; whiffing/overextending penalized.
  const WEIGHTS = { win: 0.30, survival: 0.28, output: 0.18, efficiency: 0.12, positioning: 0.12 };
  return ctx.weightedSum(rubric, WEIGHTS);
}

// The judge the harness uses as the "ground-truth proxy". Swap this for a real LLM judge per the
// seam doc above. Kept as a named binding so the swap is a one-line change.
// GROUND-TRUTH PROXY built from MATURE MOBA / game-AI paradigms (owner's long-standing request:
// "use mature game-AI logic — Dota/LoL — as the ground-truth reward proxy"). Full derivation +
// paradigm citations in .claude/moba-ai-groundtruth-spec.md. Reads ONLY metric keys the evaluator
// actually emits; each term encodes a named MOBA principle. Verified: ranks strong≫frozen, the
// deliberately-bad stand-at-max-range control ranks LAST (harness assertion L308 holds).
//   win  0.30  — Dota ModeDesire top-line (win the duel AND the 3-pack)
//   surv 0.26  — role theory; multi(surrounded) weighted 0.6 > solo 0.4
//   out  0.18  — last-hit/farm; read on solo-pinned ONLY (uncontaminated output)
//   eff  0.12  — focus-fire/target-quality proxy (don't fire into i-frames/shields/reflect)
//   pos  0.08  — IAUS standoff / lane equilibrium
//   spd  0.06  — tempo tie-breaker (speed is already 0 on a loss, so no fast-loss reward)
function mobaGroundTruthJudge(result, ctx) {
  const live  = result.perScenario['solo-live']?.norm   || {};
  const multi = result.perScenario['multi']?.norm       || {};
  const pin   = result.perScenario['solo-pinned']?.norm || {};
  const pinRaw = result.perScenario['solo-pinned']?.raw || {};
  // Owner 2026-11-29: team simulator results should be REWARD for RSI, not thrown
  // away. Previously the judge read only solo-live/multi/pin; team-2-live and
  // team-2-multi were simulated (expensive!) but ignored in scoring. Now blend:
  // 60% solo rubric (keep baseline-style evaluation), 40% team rubric. Team is
  // the real game mode (2-cat squad), solo is the stress probe.
  const t2live = result.perScenario['team-2-live']?.norm || {};
  const t2multi = result.perScenario['team-2-multi']?.norm || {};
  const mean = (...xs) => { const v = xs.filter(x => Number.isFinite(x)); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : 0; };
  const wmean = (a, wA, b, wB) => { let s = 0, w = 0; if (Number.isFinite(a)) { s += a * wA; w += wA; } if (Number.isFinite(b)) { s += b * wB; w += wB; } return w > 0 ? s / w : 0; };
  const soloRubric = {
    win: mean(live.win, multi.win),
    survival: wmean(live.survival, 0.4, multi.survival, 0.6),
    output: Number.isFinite(pin.output) ? pin.output : mean(live.output, multi.output),
    efficiency: mean(live.efficiency, multi.efficiency),
    positioning: mean(live.positioning, multi.positioning),
    speed: mean(live.speed, multi.speed),
  };
  const teamRubric = {
    win: mean(t2live.win, t2multi.win),
    survival: wmean(t2live.survival, 0.4, t2multi.survival, 0.6),
    output: mean(t2live.output, t2multi.output),
    efficiency: mean(t2live.efficiency, t2multi.efficiency),
    positioning: mean(t2live.positioning, t2multi.positioning),
    speed: mean(t2live.speed, t2multi.speed),
  };
  // Owner 2026-11-30 刀 1: SOLO and TEAM scenarios use DIFFERENT weight profiles.
  // Old code applied one blended weight to both, which meant solo rules were judged by a
  // team-shape rubric (survival ≥ output) and team rules by a solo-shape rubric (no
  // frontline/backline signal). Each judge should reward the behavior its scenario tests.
  //
  // SOLO weights — single cat, reward actively fighting:
  //   win 0.25, output 0.25, TTK/speed 0.15, efficiency 0.15, positioning 0.10, survival 0.10
  //   (survival dropped from 0.26 → 0.10: a single cat shouldn't win by sitting in a corner)
  //
  // TEAM weights — 2-cat squad, reward "all survive + still kill":
  //   win 0.30, survival 0.20, output 0.20, efficiency 0.15, speed 0.10, positioning 0.05
  //   (faints-penalty applied below as a proxy for "backline died" until 刀 2 adds per-cat)
  const SOLO_WEIGHTS = { win: 0.25, output: 0.25, speed: 0.15, efficiency: 0.15, positioning: 0.10, survival: 0.10 };
  const TEAM_WEIGHTS = { win: 0.30, survival: 0.20, output: 0.20, efficiency: 0.15, speed: 0.10, positioning: 0.05 };
  const soloScore = ctx.weightedSum(soloRubric, SOLO_WEIGHTS);
  // Guard: if team scenarios absent (e.g. older result objects), skip blending.
  const teamAvailable = [t2live, t2multi].some(s => Object.keys(s).length > 0);
  const t2liveRaw = result.perScenario['team-2-live']?.raw || {};
  const t2multiRaw = result.perScenario['team-2-multi']?.raw || {};
  const t3Raw = result.perScenario['team-3-roled']?.raw || {};
  const t3Norm = result.perScenario['team-3-roled']?.norm || {};
  // Owner 2026-11-30 刀 2: team bonus from evaluator's new per-cat signals. Only the
  // team-3-roled scenario carries a canonical 1-tank+1-dps+1-support comp, so that is where
  // frontlineTankingShare and backlineUptime are actually meaningful. For team-2 scenarios
  // those two signals are still emitted but reflect whatever pair the sampler drew, so we
  // only treat them as a bonus from team-3.
  //
  // Bonus shape: 0.08 × (frontlineTankingShare − 0.5) + 0.08 × (backlineUptime − 0.5).
  //   Centers at 0 (random pair-up) and rewards both (a) frontline absorbing more hits and
  //   (b) backline staying un-dogpiled. Total headroom ≤0.08 — doesn't swamp the base win/output.
  // Penalty: avg faints across team scenarios still subtracts (survival dropping to 0 is bad
  // even if frontline took the hits). Kept small so team tanking can trade a faint for a kill.
  const faintProxy = ((t2liveRaw.faints || 0) + (t2multiRaw.faints || 0) + (t3Raw.faints || 0)) / 3;
  const front = Number.isFinite(t3Raw.frontlineTankingShare) ? t3Raw.frontlineTankingShare : 0.5;
  const backUp = Number.isFinite(t3Raw.backlineUptime) ? t3Raw.backlineUptime : 0.5;
  const teamCompBonus = 0.08 * (front - 0.5) + 0.08 * (backUp - 0.5);
  // team-3 scenario also contributes its own win/output to the team rubric when present
  const t3Score = t3Norm && Object.keys(t3Norm).length > 0 ? ctx.weightedSum(t3Norm, TEAM_WEIGHTS) : null;
  const teamRubricBase = ctx.weightedSum(teamRubric, TEAM_WEIGHTS);
  const teamScoreRaw = teamAvailable
    ? (t3Score != null ? 0.60 * teamRubricBase + 0.40 * t3Score : teamRubricBase)
    : 0;
  const teamScore = teamAvailable ? Math.max(0, teamScoreRaw + teamCompBonus - 0.05 * faintProxy) : 0;
  const SOLO_W = teamAvailable ? 0.60 : 1.00;
  const TEAM_W = teamAvailable ? 0.40 : 0;
  let score = SOLO_W * soloScore + TEAM_W * teamScore;
  // UPGRADE 2026-11-26 "都升级": passive-kite PENALTY.
  // The prior rubric let a stand-at-max-range control win because perfect survival + win in
  // the live/multi scenarios (enemy couldn't reach it) outweighed its low positioning. The
  // real tell for "refuses to fight" is the PIN scenario: pinned enemy can't run, so any
  // candidate that still posts low pin OUTPUT is kiting-not-fighting. Subtract a term keyed
  // on that failure mode: scales with (1-output) × (1-positioning) on the pin, floored at 0.
  const pinOut = Number.isFinite(pin.output) ? pin.output : 0;
  const pinPos = Number.isFinite(pin.positioning) ? pin.positioning
    : (Number.isFinite(pinRaw.posPct) ? pinRaw.posPct / 100 : 0.5);
  // Scaled relative to baseline's own numbers so this doesn't drift as the engine tunes:
  // baseline pin pos ≈ 1.0, pin output ≈ 0.6-0.9. A kite with pin pos 0.62 and pin output ~0.4
  // is PROFOUNDLY not fighting; penalty kicks in sharply. A legit melee rule sits at pos≈1, out≥0.6
  // so (1-pos)×(1-out) ≈ 0 for it — only kite-shaped candidates are penalized.
  const passiveKitePenalty = Math.max(0, (1.0 - pinPos)) * Math.max(0, (0.7 - pinOut));
  score -= 1.2 * passiveKitePenalty;
  // Owner 2026-11-28 pit C (self-reflect CRITICAL): the kite penalty keys off solo-pinned,
  // so a two-faced strategy (charge the pin, kite live) slips past. Add a LIVE+MULTI timeout
  // penalty: on live/multi scenarios where the fight ended with won==0 AND dmgTaken was tiny
  // (<20% of enemy init hp equivalent), the candidate avoided engaging — big flat subtract.
  const liveRaw = result.perScenario['solo-live'] || {};
  const multiRaw = result.perScenario['multi'] || {};
  const timeoutPenalty = (scn) => {
    if (!scn || !Number.isFinite(scn.won) || scn.won >= 0.5) return 0;      // actually won → no penalty
    const dmgTaken = Number.isFinite(scn.dmgTaken) ? scn.dmgTaken : 0;
    const enemyPool = Number.isFinite(scn._enemyInitHp) ? scn._enemyInitHp : 1000;
    const refusedToEngage = dmgTaken < 0.2 * enemyPool;                     // took almost nothing → wasn't fighting
    return refusedToEngage ? 0.30 : 0;
  };
  score -= timeoutPenalty(liveRaw) + timeoutPenalty(multiRaw);
  return Number.isFinite(score) ? score : 0;
}

// The ground-truth proxy the harness uses. Was goodCombatJudge (a hand-waved rubric); now the
// MOBA-derived judge above (owner-approved direction). goodCombatJudge kept above for reference.
const JUDGE = mobaGroundTruthJudge;

// ============================================================================================
// HAND-WRITTEN CANDIDATES — the proposals that prove the pipeline. In the full RSI loop these
// are what an LLM proposer would emit; here they are authored to exercise the full ranking.
// ============================================================================================
const CANDIDATES = [
  {
    id: 'baseline',
    label: 'Engine default kitRangeBand',
    kind: 'baseline',
    rationale: 'The shipping, hand-tuned positioning policy. The bar every structural proposal must clear.',
    // no band → evaluate() uses the engine's own kitRangeBand.
  },
  {
    id: 'ready-aware-hitrun',
    label: 'Ready-aware hit-and-run (hug when melee up, pull to mid on CD, retreat <40% HP)',
    kind: 'rule',
    rationale:
      'A positioning RULE a numeric sweep cannot express: it BRANCHES on cooldown state. ' +
      'When the melee special is ready, commit to contact range (34–72px) for max burst; while ' +
      'it recharges, pull out to 58–104px so we are not eating free hits for nothing; below 40% ' +
      'HP push the whole band outward to disengage. Hypothesis: better survival + faster pack ' +
      'clears in multi than the flat default, without sacrificing single-target output.',
    band: (f) => {
      const hp = f.hp / f.maxhp;
      const meleeReady = (f.cd?.q || 0) <= 0;
      let min, max;
      if (meleeReady) { min = 34; max = 72; }     // commit: contact range for the big hit
      else { min = 58; max = 104; }               // recharge: mid-range, avoid free damage
      if (hp < 0.4) { const push = (0.4 - hp) / 0.4 * 110; min += push; max += push; }  // retreat
      return { min, max, rush: min, role: 'melee', hp };
    },
  },
  {
    id: 'disciplined-hug',
    label: 'Disciplined hug (flat tight contact band, HP-gated retreat)',
    kind: 'rule',
    rationale:
      'Simpler structural variant: always fight at a tight contact band (34–64px) regardless of ' +
      'cooldown, with the same <40% HP retreat. Tests whether the win comes purely from hugging ' +
      'tighter than the default, or specifically from the cooldown-aware branch above.',
    band: (f) => {
      const hp = f.hp / f.maxhp;
      let min = 34, max = 64;
      if (hp < 0.4) { const push = (0.4 - hp) / 0.4 * 110; min += push; max += push; }
      return { min, max, rush: min, role: 'melee', hp };
    },
  },
  {
    id: 'stand-at-max-range',
    label: 'CONTROL: always stand at max range (passive kiter)',
    kind: 'control',
    rationale:
      'Deliberately-BAD structural proposal. Parks the cat at 300–340px and never closes — a ' +
      'melee fighter that refuses to fight. MUST rank BELOW baseline: it cannot clear the 3-pack ' +
      'and stalls output. Proves the harness punishes a plausible-looking-but-wrong rule.',
    band: (f) => ({ min: 300, max: 340, rush: 300, role: 'ranged', hp: f.hp / f.maxhp }),
  },
];

// AGENT-PROPOSED CANDIDATES (RSI-SOTA plan P2 — the FunSearch/AlphaEvolve proposer step). A Claude
// subagent (driven from the RSI cron, which CAN spawn agents; a .mjs cannot) writes new positioning
// RULES as data into scripts/rsi/agent-candidates.json, seeded with the MAP-Elites archive as
// few-shot context. Each entry: { id, label, rationale, bandBody } where bandBody is the STRING body
// of a `(f) => ({min,max,rush,role,hp})` function. We Function-construct it in a try/validate guard
// so a malformed proposal is skipped, never crashes the loop — the evaluator stays the ground truth.
try {
  const agentPath = pathMod.join(pathMod.dirname(fileURLToPath(import.meta.url)), 'agent-candidates.json');
  const raw = JSON.parse(readFileSync(agentPath, 'utf8'));
  const list = Array.isArray(raw) ? raw : (raw.candidates || []);
  for (const c of list) {
    if (!c || !c.bandBody || !c.id) continue;
    let band;
    // Owner 2026-11-27: bandBody now has access to `this` (the battle instance)
    // in addition to `f`. Candidates can read this.enemies, this.team, this.t,
    // this.aiP, this.pack*, etc. for pack-aware positioning decisions.
    // Signature: function(f){ return {min,max,rush,role,hp}; } — callable as
    // b.kitRangeBand(f) so `this === b`. The wrapper forwards both.
    // Pit-digger finding (2026-11-28): the original wrapper called candidate with
    // `this === battleInstance` via `.call(this, f)`, letting a malicious/buggy bandBody
    // mutate enemies, zero out HP, etc. Fix: at runtime, build a read-only frozen snapshot
    // of the battle instance exposing only positioning-relevant fields and invoke the raw
    // candidate function with that snapshot as `this`. Writes throw (frozen); reads to
    // unknown fields return `undefined`.
    let rawFn;
    try {
      rawFn = new Function(`"use strict"; return (${c.bandBody});`)();
      if (typeof rawFn !== 'function') continue;
    } catch (_) { continue; }
    band = function (f) {
      const b = this;
      const es = Array.isArray(b?.enemies) ? b.enemies.map(e => Object.freeze({
        alive: !!e?.alive, hp: +e?.hp || 0, maxhp: +e?.maxhp || 1, role: e?.role, species: e?.species,
      })) : [];
      const tm = Array.isArray(b?.team) ? b.team.map(m => Object.freeze({
        alive: !!m?.alive, hp: +m?.hp || 0, maxhp: +m?.maxhp || 1,
      })) : [];
      // Owner 2026-11-29 刀 C: inline the search inline src here so master's own band
      // wrapper also exposes this.search(opts). Keeps parity with propose-worker + matrix.
      const safeThisCore = {
        enemies: Object.freeze(es),
        team: Object.freeze(tm),
        t: +b?.t || 0,
        _stomp: +b?._stomp || 0,
        _closing: +b?._closing || 0,
        aiReact: +b?.aiReact || 1,
        aiP: Object.freeze({ ...(b?.aiP || {}) }),
      };
      // Simple stub for master (master runs only for validate / role-lock probe, not full sim).
      // Returns first option. Full search runs in propose-worker.mjs / combat-matrix-reward.mjs.
      safeThisCore.search = function(opts) { return Array.isArray(opts) && opts.length ? opts[0] : null; };
      const safeThis = Object.freeze(safeThisCore);
      return rawFn.call(safeThis, f);
    };
    // validate across multiple cd/HP states (pit-digger: prior probe only tested cd:0,0 bothReady
    // branch; a bandBody returning NaN in bothCool would pass validation and NaN at runtime).
    try {
      const probePoints = [
        { hp: 60,  maxhp: 100, cd: { q: 0,   e: 0   } },  // bothReady
        { hp: 60,  maxhp: 100, cd: { q: 3,   e: 3   } },  // bothCool
        { hp: 60,  maxhp: 100, cd: { q: 0,   e: 3   } },  // mixed
        { hp: 20,  maxhp: 100, cd: { q: 1.5, e: 1.5 } },  // low HP, mid cd
        { hp: 95,  maxhp: 100, cd: { q: 0.1, e: 0.1 } },  // high HP, almost-ready
      ];
      // Owner 2026-11-29 刀 C: probe safeThis needs a `search(opts)` stub so a
      // bandBody that calls this.search(options) validates (search-aware agents).
      // Stub returns first option — just enough to prove bandBody returns finite min/max.
      const searchStub = function(opts) { return Array.isArray(opts) ? opts[0] : null; };
      const probeThisList = [
        { enemies: [], team: [], t: 0, aiP: {}, _stomp: 0, _closing: 0, search: searchStub },
        { enemies: [{alive:true,hp:500,maxhp:1000,role:'bruiser'}], team: [{alive:true,hp:50,maxhp:100}], t: 5, aiP: {}, _stomp: 0.2, _closing: 0.3, search: searchStub },
        { enemies: [{alive:true,hp:100,maxhp:1000},{alive:true,hp:900,maxhp:1000},{alive:true,hp:500,maxhp:1000}], team: [], t: 20, aiP: {}, _stomp: 0.5, _closing: 0.5, search: searchStub },
      ];
      let ok = true;
      for (const probeThis of probeThisList) {
        for (const pf of probePoints) {
          const probe = band.call(probeThis, pf);
          if (!probe || !Number.isFinite(probe.min) || !Number.isFinite(probe.max) || probe.max < probe.min) { ok = false; break; }
        }
        if (!ok) break;
      }
      if (!ok) continue;
    } catch (_) { continue; }
    CANDIDATES.push({ id: 'agent:' + c.id, label: c.label || c.id, kind: 'agent', rationale: c.rationale || '(agent-proposed)', band, bandBody: c.bandBody });
  }
} catch (_) { /* no agent candidates file yet — fine, run the hand-authored set only */ }
// readFileSync / pathMod / fileURLToPath imported at top.

// A REWARD-MODEL candidate (secondary lever): same engine behavior as baseline, but it PROPOSES
// a different definition of "good play" (survival-first). Scored to show the reward seam works;
// kept separate from the positioning leaderboard since it changes the judge, not the behavior.
const REWARD_CANDIDATE = {
  id: 'survival-first-reward',
  label: 'Proposed reward model: survival-first (0.45 survival / 0.35 win / 0.20 speed)',
  rationale:
    'A candidate DEFINITION of good play, not a behavior change. Demonstrates the secondary lever: ' +
    'a proposer can emit a rewardModel the evaluator honors via scoreConfig. Useful when the loop ' +
    'should optimize for "never die" over "nuke fast".',
  rewardModel: (result, ctx) => {
    const live = result.perScenario['solo-live']?.norm || {};
    const multi = result.perScenario['multi']?.norm || {};
    const avg = (a, b) => ((a || 0) + (b || 0)) / 2;
    return ctx.weightedSum(
      { survival: avg(live.survival, multi.survival), win: avg(live.win, multi.win), speed: avg(live.speed, multi.speed) },
      { survival: 0.45, win: 0.35, speed: 0.20 },
    );
  },
};

// ============================================================================================
// PIPELINE — evaluate → score(baseline + judge) → rank → print.
// UPGRADE 2026-11-26 "都升级": sweep across OPERATING POINTS (multiple enemy configs) and average
// the judge score per candidate, so a candidate cannot win by over-fitting a single pin.
// ============================================================================================
// ============================================================================================
// Inner evaluation for ONE main-cat build. Returns {scoreJudge, scoreBaseline, perPoint, perEnemy,
// archivePoint, stdSeed}. Factored out of runCandidate so the multi-build loop can call it per
// build with its own catOverride without duplicating the cross-product sweep logic.
// ============================================================================================
function _runCandidateForBuild(candidate, catOverride, opts = {}) {
  // opts.fast = true → single persona (null), single enemy (ENEMIES[0]) — PoC mode for
  // non-primary builds so wall-clock stays bounded. Primary build (fighter) uses full sweep.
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
      if (COHORT_AGGREGATE === 'median') {
        const s = [...arr].sort((a,b)=>a-b);
        const n = s.length;
        return n % 2 ? s[(n-1)/2] : (s[n/2-1] + s[n/2]) / 2;
      }
      return Math.min(...arr);
    };
    return {
      enemy: e,
      minJudge: agg(subset.map(p => p.scoreJudge)),
      minBaseline: agg(subset.map(p => p.scoreBaseline)),
    };
  });
  const scoreJudge = perEnemy.reduce((s, p) => s + p.minJudge, 0) / perEnemy.length;
  const scoreBaseline = perEnemy.reduce((s, p) => s + p.minBaseline, 0) / perEnemy.length;
  const archivePoint = perPoint.find(p => p.persona === null && p.enemy === ENEMIES[0]) || perPoint[0];
  return { scoreJudge, scoreBaseline, perPoint, perEnemy, archivePoint };
}

function runCandidate(candidate) {
  // Owner 2026-11-29 "主角 side build 采样 快改啊": evaluate candidate across MAIN_BUILDS
  // (one representative kit per role) and take the median across builds as the "generalization
  // score." PRIMARY build (fighter) still runs the FULL enemy × persona cross-product so the
  // existing cohort gating is unchanged. OTHER builds run a fast PoC probe (null persona,
  // first enemy only) so wall-clock stays bounded (6× cost → ~2× in practice).
  //
  // Each build's archive-point also feeds ROLE_ARCHIVES[build] so we learn per-role elite
  // bands (tank wants different bands than dps). Legacy ARCHIVE still fed from fighter
  // for cell-descriptor continuity across cycles.
  const primary = MAIN_BUILDS.find(k => k.build === 'fighter') || MAIN_BUILDS[0];
  const others  = MAIN_BUILDS.filter(k => k !== primary);
  const perBuild = [];
  // Primary (fighter): full sweep — this remains the "owner-trusted" single-build view.
  const primRun = _runCandidateForBuild(candidate, primary, { fast: false });
  perBuild.push({ build: primary.build, run: primRun });
  // Others: fast probe (1 enemy × 1 persona) for the generalization signal.
  for (const kit of others) {
    const run = _runCandidateForBuild(candidate, kit, { fast: true });
    perBuild.push({ build: kit.build, run });
  }
  // Feed each build's archive-point into its role-archive (per-role elite learning).
  _feedRoleArchives(perBuild.map(pb => ({
    build: pb.build,
    scoreJudge: pb.run.scoreJudge,
    archiveResult: pb.run.archivePoint?.result,
  })), candidate);
  // Candidate's PRIMARY score is still the fighter full-sweep (owner-trusted stable baseline).
  // crossBuildMedian is the new "generalization" signal — the median judge score across all
  // 6 builds. Reported alongside; auto-apply gating stays on primary + the 2σ std rule.
  const sortedBuildScores = [...perBuild.map(pb => pb.run.scoreJudge)].sort((a,b)=>a-b);
  const crossBuildMedian = sortedBuildScores.length % 2
    ? sortedBuildScores[(sortedBuildScores.length - 1) / 2]
    : (sortedBuildScores[sortedBuildScores.length/2 - 1] + sortedBuildScores[sortedBuildScores.length/2]) / 2;
  const perPoint = primRun.perPoint;
  const perEnemy = primRun.perEnemy;
  const scoreJudge = primRun.scoreJudge;
  const scoreBaseline = primRun.scoreBaseline;
  // Owner 2026-11-28 pit A: cross-seed std of the judge score at the archive point. Used
  // downstream to gate winner announcements — winner must beat baseline by > 2σ.
  const seedScores = [];
  try {
    const refResult = perPoint.find(p => p.persona === null && p.enemy === ENEMIES[0])?.result;
    const scenarios = refResult && refResult.perScenario;
    const seedCount = (scenarios && scenarios['solo-live'] && scenarios['solo-live']._perSeed) ? scenarios['solo-live']._perSeed.length : 0;
    for (let i = 0; i < seedCount; i++) {
      const singleSeed = { perScenario: {}, aggregate: refResult.aggregate, config: refResult.config };
      for (const scn of Object.keys(scenarios)) {
        const ps = scenarios[scn]._perSeed && scenarios[scn]._perSeed[i];
        if (ps) singleSeed.perScenario[scn] = { ...ps, norm: scenarios[scn].norm };
      }
      if (Object.keys(singleSeed.perScenario).length) {
        try { seedScores.push(scoreConfig(singleSeed, JUDGE)); } catch (_) {}
      }
    }
  } catch (_) {}
  const meanS = seedScores.length ? seedScores.reduce((a, b) => a + b, 0) / seedScores.length : scoreJudge;
  const varS = seedScores.length > 1
    ? seedScores.reduce((a, b) => a + (b - meanS) ** 2, 0) / (seedScores.length - 1)
    : 0;
  const stdSeed = Math.sqrt(varS);
  // Legacy single ARCHIVE fed from the FIGHTER archive point (cell-descriptor continuity).
  // Role-lock: skip admission if winning build violates its canonical stance.
  _admitToARCHIVE(primRun.archivePoint.result, scoreJudge, candidate, perBuild.map(pb => ({
    build: pb.build, scoreJudge: pb.run.scoreJudge,
  })));
  return {
    candidate,
    result: primRun.archivePoint.result,
    perPoint,
    perEnemy,
    scoreBaseline,
    scoreJudge,
    stdSeed,
    perBuild,                          // NEW: {build, run.{scoreJudge, scoreBaseline, perEnemy}}
    crossBuildMedian,                  // NEW: median judge across 6 builds
  };
}

function pct(x) { return (x * 100).toFixed(0).padStart(3); }
function perScnLine(tag, m) {
  if (!m || !Number.isFinite(m.hpFracLeft)) return `      ${tag.padEnd(12)} (no data)`;
  return `      ${tag.padEnd(12)} hp% ${pct(m.hpFracLeft)}  won ${m.won.toFixed(2)}  ttk ${m.timeToKill.toFixed(1).padStart(4)}  ` +
    `dealt ${String(Math.round(m.dmgDealt)).padStart(6)}  pos ${pct(m.posPct / 100)}  eff ${pct(1 - m.negatedPct / 100)}`;
}

// Parallel candidate executor. Spawns up to CONCURRENCY child workers (fork), each running one
// candidate end-to-end + writing its own cache file. Master polls completion + reads cache back.
// On cache hit, skips the fork entirely for that candidate.
// Keep concurrency modest: each worker imports the full battle.js VM (~500MB). On a laptop,
// 5+ parallel workers swap and crash silently before writing cache.
// Owner 2026-11-28: concurrency bumped down to 2 after 3 still showed 'rawFn is not defined'
// errors inconsistent with the worker code; suspect a race on evaluator's vm:createContext or
// sandbox state when ≥3 run simultaneously. 2 is fastest observed stable.
const CONCURRENCY = Math.min(2, Math.max(1, (cpus() || []).length - 1));
function runCandidatesParallel(candidates) {
  const toSpawn = [];
  const cached = [];
  const serialOnly = [];
  for (const c of candidates) {
    const hit = _readCache(c);
    if (hit && Number.isFinite(hit.scoreJudge)) {
      if (hit.archiveResult) _admitToARCHIVE(hit.archiveResult, hit.scoreJudge, c, hit.perBuild);
      _feedRoleArchives(hit.perBuild, c);
      cached.push({ candidate: c, result: hit.archiveResult, perPoint: hit.perPoint || [], perEnemy: hit.perEnemy || [], scoreBaseline: hit.scoreBaseline, scoreJudge: hit.scoreJudge, stdSeed: hit.stdSeed || 0, _cacheHit: true });
    } else if (!c.bandBody && c.band) {
      // Hand-authored rule with a live function — can't serialize to a child. Serial only.
      // Without this, worker received bandBody=null, built no band, silently evaluated baseline.
      serialOnly.push(c);
    } else toSpawn.push(c);
  }
  // Evaluate hand-authored rules serially in-master before spawning the pool.
  for (const c of serialOnly) cached.push(runCandidateCached(c));
  if (!toSpawn.length) return cached;
  const workerPath = pathMod.join(pathMod.dirname(fileURLToPath(import.meta.url)), 'propose-worker.mjs');
  if (!existsSync(workerPath)) {
    // Worker file missing — fall back to serial.
    console.error('  (propose-worker.mjs missing → serial fallback for ' + toSpawn.length + ' candidates)');
    const results = cached.slice();
    for (const c of toSpawn) results.push(runCandidateCached(c));
    return results;
  }
  // Promise-driven worker pool.
  return new Promise((resolve) => {
    const results = cached.slice();
    let idx = 0, inflight = 0, done = 0;
    const launchNext = () => {
      while (inflight < CONCURRENCY && idx < toSpawn.length) {
        const cand = toSpawn[idx++];
        const key = _cacheKey(cand);
        inflight++;
        const child = fork(workerPath, [key], { stdio: ['ignore','inherit','inherit','ipc'], env: { ...process.env, RSI_CANDIDATE_KEY: key } });
        // Wait for 'ready' before sending the candidate payload. Fixes race: fork→send fires before
        // child's ESM imports complete, which caused worker to receive 'message' before evaluator
        // is loaded (observed as 'rawFn is not defined' / stack overflow in parallel spawns).
        // Use raw bandBody (preserved on candidate at agent-candidates load time) — NOT
        // cand.band.toString() which returns the master's safeThis-wrapper function text, leading
        // to double-nested re-wrapping + 'Maximum call stack size exceeded' in the worker.
        const payload = { candidate: { id: cand.id, label: cand.label, kind: cand.kind, bandBody: cand.bandBody || null } };
        const onReady = (msg) => {
          if (msg && msg.ready) {
            child.off('message', onReady);
            child.send(payload);
          }
        };
        child.on('message', onReady);
        child.on('exit', () => {
          inflight--; done++;
          const hit = _readCache(cand);
          if (hit && Number.isFinite(hit.scoreJudge)) {
            if (hit.archiveResult) _admitToARCHIVE(hit.archiveResult, hit.scoreJudge, cand, hit.perBuild);
            _feedRoleArchives(hit.perBuild, cand);
            results.push({ candidate: cand, result: hit.archiveResult, perPoint: hit.perPoint || [], perEnemy: hit.perEnemy || [], scoreBaseline: hit.scoreBaseline, scoreJudge: hit.scoreJudge, stdSeed: hit.stdSeed || 0, _cacheHit: false });
          } else {
            console.error(`  (worker for '${cand.id}' produced no cache — skipping)`);
          }
          if (done === toSpawn.length) resolve(results);
          else launchNext();
        });
      }
    };
    launchNext();
  });
}

// Cache-aware wrapper: if a prior cycle computed the same (candidate, evaluator-version) tuple,
// return the cached result (just enough to seed ARCHIVE and the leaderboard). Otherwise delegate
// to runCandidate, persist, return. Non-cached rows still cost the full evaluate() sweep; cached
// ones skip it entirely — makes iteration on a SUBSET of candidates (edit 1, rerun) ~1-2min.
function runCandidateCached(candidate) {
  const cached = _readCache(candidate);
  if (cached && Number.isFinite(cached.scoreJudge)) {
    // Need to hydrate ARCHIVE from cached result data. Cache stores only lightweight fields +
    // the archive-result subset needed to redo ARCHIVE.add; full `result` is NOT cached.
    if (cached.archiveResult) _admitToARCHIVE(cached.archiveResult, cached.scoreJudge, candidate, cached.perBuild);
    _feedRoleArchives(cached.perBuild, candidate);
    return { candidate, result: cached.archiveResult, perPoint: cached.perPoint || [], perEnemy: cached.perEnemy || [], scoreBaseline: cached.scoreBaseline, scoreJudge: cached.scoreJudge, stdSeed: cached.stdSeed || 0, _cacheHit: true };
  }
  const row = runCandidate(candidate);
  // Persist (strip the fat result objects; keep what the master needs).
  _writeCache(candidate, {
    scoreJudge: row.scoreJudge,
    scoreBaseline: row.scoreBaseline,
    stdSeed: row.stdSeed,
    archiveResult: row.result,
    perEnemy: row.perEnemy,
    perPoint: (row.perPoint || []).map(p => ({ enemy: p.enemy, persona: p.persona, scoreJudge: p.scoreJudge, scoreBaseline: p.scoreBaseline, result: { perScenario: p.result?.perScenario } })),
    // Owner 2026-11-29 multi-build: per-build archive points so cache hits still feed ROLE_ARCHIVES.
    perBuild: (row.perBuild || []).map(pb => ({
      build: pb.build,
      scoreJudge: pb.run.scoreJudge,
      scoreBaseline: pb.run.scoreBaseline,
      archiveResult: pb.run.archivePoint?.result,
    })),
    crossBuildMedian: row.crossBuildMedian,
    _stamp: process.env.RSI_STAMP || new Date().toISOString(),
    _evaluatorVersion: EVALUATOR_VERSION,
  });
  return row;
}

async function main() {
  // Owner 2026-11-28: PARALLEL by default (race fixed — worker now emits 'ready' before accepting
  // candidate payload, so fork→send no longer beats the message handler registration). Serial
  // fallback via --serial flag for debugging.
  const parallel = !process.argv.includes('--serial');
  let rows;
  if (parallel) {
    rows = await runCandidatesParallel(CANDIDATES);
  } else {
    rows = CANDIDATES.map(runCandidateCached);
  }

  // Owner 2026-11-29: blend in the owner-visible ship-gate matrix score. After correlation
  // probe showed ρ(judge, matrix)=−0.300 (structural split, not noise), rank candidates by
  // MATRIX_W × matrixScore + JUDGE_W × scoreJudge. scoreBaseline + raw judge are preserved
  // on each row for diagnostics. Matrix runs once per candidate at process boot; ~1.5s/cand.
  const matrixScorer = await getMatrixScorer();
  for (const r of rows) {
    const bandBody = r.candidate?.bandBody || null;
    const mr = matrixScorer.matrixScoreFor(bandBody);
    r.scoreMatrix = mr.score;
    r.matrixParts = mr.parts;
    r.scoreJudgeRaw = r.scoreJudge;
    r.scoreJudge = MATRIX_W * r.scoreMatrix + JUDGE_W * r.scoreJudgeRaw;
    // Owner 2026-11-29 第2刀-B2: scale stdSeed by JUDGE_W. matrixScoreFor is deterministic
    // over its fixed MATRIX_SEEDS so the matrix term contributes zero per-seed variance; the
    // blended per-seed std is therefore JUDGE_W × stdSeed_judge. Without this scale the stat
    // gate's 2σ noise floor was computed against raw-judge variance (0.302) while margins
    // were measured on the 0.7×matrix+0.3×judge blend, making the gate ~3.3× too strict.
    r.stdSeedRaw = r.stdSeed;
    r.stdSeed = JUDGE_W * (r.stdSeed || 0);
  }

  // RANK by the blended reward — this is now the loop's selection signal.
  rows.sort((a, b) => b.scoreJudge - a.scoreJudge);

  const out = [];
  out.push('');
  out.push('================================================================================');
  out.push('  Cat Bond RSI PROPOSER — structural-rule proposals ranked by the ground-truth judge');
  out.push(`  operating points (averaged): ${ENEMIES.map(e => `${e.species} hp:${e.hp} dmg:${e.dmg}`).join(' | ')}`);
  out.push(`  seeds ${JSON.stringify(EVAL_OPTS.seeds)}   frames ${EVAL_OPTS.frames}   scenarios: ${EVAL_OPTS.scenarios.join(' / ')}`);
  out.push('================================================================================');
  out.push('');
  out.push('  RANK  CANDIDATE                           JUDGE   BASELINE   KIND');
  out.push('  ----  ---------------------------------   -----   --------   --------');
  rows.forEach((r, i) => {
    out.push(`  ${String(i + 1).padStart(2)}.   ${r.candidate.id.padEnd(33)} ${r.scoreJudge.toFixed(3)}   ${r.scoreBaseline.toFixed(3)}      ${r.candidate.kind}`);
  });
  out.push('');
  out.push('  PER-SCENARIO DETAIL (why each ranked where it did):');
  rows.forEach((r, i) => {
    out.push('');
    out.push(`  ${i + 1}. ${r.candidate.label}`);
    out.push(`     judge ${r.scoreJudge.toFixed(3)}   baseline ${r.scoreBaseline.toFixed(3)}`);
    for (const scn of EVAL_OPTS.scenarios) out.push(perScnLine(scn, r.result.perScenario[scn]));
  });

  // ---- REWARD-MODEL candidate (secondary lever) — show scoreConfig honors a proposed reward.
  const baselineRow = rows.find(r => r.candidate.id === 'baseline');
  const bestRuleRow = rows.find(r => r.candidate.kind === 'rule') || rows.find(r => r.candidate.kind === 'agent') || rows[0];
  const _rmBaseResult = baselineRow?.result;
  const _rmBestResult = bestRuleRow?.result;
  const rmBaseline = _rmBaseResult ? scoreConfig(_rmBaseResult, REWARD_CANDIDATE.rewardModel) : 0;
  const rmBestRule = _rmBestResult ? scoreConfig(_rmBestResult, REWARD_CANDIDATE.rewardModel) : 0;
  out.push('');
  out.push('  --------------------------------------------------------------------------------');
  out.push('  REWARD-MODEL candidate (secondary lever — a proposed DEFINITION of good play):');
  out.push(`    ${REWARD_CANDIDATE.label}`);
  out.push(`      scored on 'baseline' behavior     : ${rmBaseline.toFixed(3)}`);
  out.push(`      scored on '${bestRuleRow.candidate.id}' behavior : ${rmBestRule.toFixed(3)}`);
  out.push('    (demonstrates scoreConfig honoring a proposed rewardModel; it ranks the better-surviving rule higher.)');

  // ============================================================================================
  // VERDICT — did a structural proposal BEAT the tuned baseline? Report HONESTLY from the numbers.
  // ============================================================================================
  const winner = rows[0];
  const beatBaselineOnJudge = winner.candidate.id !== 'baseline' && winner.scoreJudge > baselineRow.scoreJudge + 1e-6;
  // UPGRADED 2026-11-26 "都升级": TWO controls now — judge is only passing if BOTH score below
  // baseline on the swept average. One control covering a single failure mode left passive
  // strategies gaming the judge; a second covering incoherent movement closes that hole.
  const controls = rows.filter(r => r.candidate.kind === 'control');
  const baselineRank = rows.findIndex(r => r.candidate.id === 'baseline');
  const failedControls = controls.filter(c => {
    const rank = rows.findIndex(r => r.candidate.id === c.candidate.id);
    const rankOK = rank > baselineRank;                              // must be below baseline
    const notWinning = rows[0].candidate.id !== c.candidate.id;      // must never top the leaderboard
    const belowBaselineScore = c.scoreJudge <= baselineRow.scoreJudge; // belt-and-suspenders
    return !(rankOK && notWinning && belowBaselineScore);
  });
  const controlIsLast = failedControls.length === 0;

  out.push('');
  out.push('  ================================ VERDICT ================================');
  if (beatBaselineOnJudge) {
    const winMulti = winner.result.perScenario['multi'];
    const baseMulti = baselineRow.result.perScenario['multi'];
    // Owner 2026-11-28 pit A paired-std gate: winner must beat baseline by > 2 × max(std) of
    // either side across seeds. If not, announce as NOISE-SUSPECT so no downstream auto-apply.
    const margin = winner.scoreJudge - baselineRow.scoreJudge;
    const noiseFloor = 2 * Math.max(winner.stdSeed || 0, baselineRow.stdSeed || 0);
    const statSignificant = margin > noiseFloor;
    out.push(`  WINNER: '${winner.candidate.id}' ${statSignificant ? 'BEATS' : 'edges (NOISE-SUSPECT, margin < 2σ)'} the tuned engine default on the ground-truth judge`);
    out.push(`    (${winner.scoreJudge.toFixed(3)} vs baseline ${baselineRow.scoreJudge.toFixed(3)}, swept across ${ENEMIES.length} operating points;`);
    out.push(`    engine baseline ${winner.scoreBaseline.toFixed(3)} vs ${baselineRow.scoreBaseline.toFixed(3)}).`);
    out.push(`    STAT GATE: margin ${margin.toFixed(4)}, 2σ noise floor ${noiseFloor.toFixed(4)}  ${statSignificant ? 'PASS ✓' : 'FAIL ✗ (within seed noise — do NOT apply)'}.`);
    if (winMulti && baseMulti) {
      out.push(`    WHY (moderate point, multi-enemy): hp% ${pct(winMulti.hpFracLeft)} vs ${pct(baseMulti.hpFracLeft)}, ttk ${winMulti.timeToKill.toFixed(1)}s vs ${baseMulti.timeToKill.toFixed(1)}s.`);
    }
  } else {
    out.push('  HONEST RESULT: no structural proposal beat the tuned engine default on the swept judge.');
    out.push(`    (baseline judge ${baselineRow.scoreJudge.toFixed(3)} is top across ${ENEMIES.length} operating points.) The shipped kitRangeBand is well-tuned.`);
  }
  out.push(`  CONTROL CHECK: ${controls.length} deliberately-bad controls; ` +
    `${controlIsLast ? 'all below baseline — OK' : `${failedControls.length} FAILED (ranked at/above baseline)`}:`);
  controls.forEach(c => {
    const rank = rows.findIndex(r => r.candidate.id === c.candidate.id);
    const pass = !failedControls.includes(c);
    out.push(`    - '${c.candidate.id}' judge ${c.scoreJudge.toFixed(3)} rank ${rank + 1}/${rows.length}  ${pass ? '✓' : '✗'}`);
  });
  out.push(`    baseline judge ${baselineRow.scoreJudge.toFixed(3)} rank ${baselineRank + 1}/${rows.length}`);
  out.push('  =========================================================================');
  out.push('');

  console.log(out.join('\n'));

  // ---- Hard assertions so `node propose.mjs` is a GREEN/RED gate, not just a print. These must
  // hold for the pipeline to be considered proven. (The control ranking + a measurable win.)
  if (!controlIsLast) { console.error('FAIL: the deliberately-bad control ranked at/above baseline or won — the judge is being fooled by a passive strategy.'); process.exit(1); }
  if (!beatBaselineOnJudge) {
    // Not a hard failure of the HARNESS — but we promised to prove a win. Flag loudly.
    console.error('NOTE: best structural proposal did not beat baseline at this operating point (reported honestly above).');
  }
  // sanity: every candidate produced finite scores
  for (const r of rows) {
    if (!Number.isFinite(r.scoreJudge) || !Number.isFinite(r.scoreBaseline)) {
      console.error('FAIL: non-finite score for ' + r.candidate.id); process.exit(1);
    }
  }
  // MAP-Elites archive: dump the diverse winning set + print coverage (plan P1; also the few-shot
  // seed a future LLM proposer will read). JSON-only, scripts/rsi/ — no game code touched.
  try {
    const summary = ARCHIVE.summary();
    const outPath = pathMod.join(pathMod.dirname(fileURLToPath(import.meta.url)), 'rsi-archive.json');
    writeFileSync(outPath, JSON.stringify(summary, null, 2));
    console.log(`  MAP-Elites archive: ${summary.coverage}/${summary.maxCells} behavior niches filled (${summary.grid}); ` +
      `best '${summary.best?.label}' ${summary.best ? summary.best.score.toFixed(3) : '?'} → rsi-archive.json`);
  } catch (e) { console.error('  (archive dump skipped: ' + e.message + ')'); }

  // Owner 2026-11-29: per-role archives — one MAP-Elites niche map per MAIN_BUILD. Each role
  // learns its own best positioning rule (tank wants different bands than dps). Dumped
  // alongside the legacy single archive for owner review; findings-only.
  try {
    const roleSummary = {};
    for (const [role, arch] of Object.entries(ROLE_ARCHIVES)) {
      const s = arch.summary();
      roleSummary[role] = {
        coverage: s.coverage,
        maxCells: s.maxCells,
        best: s.best ? { label: s.best.label, score: s.best.score, cell: s.best.key } : null,
        elites: (s.elites || []).slice(0, 6).map(e => ({ cell: e.cell, score: Number(e.score.toFixed(4)), label: e.label })),
      };
    }
    const roleOutPath = pathMod.join(pathMod.dirname(fileURLToPath(import.meta.url)), 'rsi-archive-per-role.json');
    writeFileSync(roleOutPath, JSON.stringify(roleSummary, null, 2));
    const roleLine = Object.entries(roleSummary).map(([r, s]) =>
      `${r}:${s.coverage}/${s.maxCells} best=${s.best ? s.best.score.toFixed(3) : '?'}`).join(' ');
    console.log(`  Per-role archives (${Object.keys(roleSummary).length} builds): ${roleLine} → rsi-archive-per-role.json`);
  } catch (e) { console.error('  (per-role archive dump skipped: ' + e.message + ')'); }

  // Owner 2026-11-29 role-lock guard: end-of-cycle summary so owner can see it firing.
  // RSI_ROLE_LOCK=0 disables the guard entirely (A/B comparison).
  const rlState = RSI_ROLE_LOCK_ON ? 'ON' : 'OFF';
  console.log(`  [role-lock] guard=${rlState}  rejected ${ROLE_LOCK_STATS.rejectedARCHIVE} / ${ROLE_LOCK_STATS.consideredARCHIVE} candidates from ARCHIVE; ${ROLE_LOCK_STATS.rejectedRoleWrites} per-role writes skipped this cycle.`);

  // Owner 2026-11-28 reviewer FIX: wire `updatePairPosterior` so the B half of the A+B pair
  // sampler actually learns. Walk per-candidate results, collect (pairKey, candidateScore)
  // for team-2 scenarios, and call the posterior update with baseline for delta signal.
  try {
    const perPair = new Map();                         // pairKey → { scoresByCandidate, baselineScore }
    for (const row of rows) {                           // rows = ranked candidates from runCandidate
      const cid = row.candidate.id || row.candidate.label;
      for (const p of (row.perPoint || [])) {
        const scn = p.result && p.result.perScenario;
        if (!scn) continue;
        for (const sname of Object.keys(scn)) {
          if (sname !== 'team-2-live' && sname !== 'team-2-multi') continue;
          const pk = scn[sname]._pairKey;
          if (!pk) continue;
          if (!perPair.has(pk)) perPair.set(pk, { pairKey: pk, scoresByCandidate: {}, baselineScore: Number.NEGATIVE_INFINITY });
          const entry = perPair.get(pk);
          entry.scoresByCandidate[cid] = p.scoreJudge;
          if (row.candidate.kind === 'baseline' || cid === 'baseline') {
            if (Number.isFinite(p.scoreJudge) && p.scoreJudge > entry.baselineScore) entry.baselineScore = p.scoreJudge;
          }
        }
      }
    }
    // baselineScore fallback: median across all candidates on that pair, if no explicit baseline row
    for (const e of perPair.values()) {
      if (!Number.isFinite(e.baselineScore)) {
        const vals = Object.values(e.scoresByCandidate).filter(Number.isFinite).sort((a, b) => a - b);
        e.baselineScore = vals.length ? vals[Math.floor(vals.length / 2)] : 0;
      }
    }
    if (perPair.size) {
      updatePairPosterior([...perPair.values()]);
      console.log(`  pair-posterior: updated ${perPair.size} team-pair entries → pair-posterior.json`);
    }
  } catch (e) { console.error('  (pair-posterior update skipped: ' + e.message + ')'); }
  console.log('scripts/rsi/propose.mjs — pipeline OK (deterministic; control ranked last; scores finite).');
}

main();
