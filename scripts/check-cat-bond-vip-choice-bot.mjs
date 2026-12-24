// VIP Cat Bond cb-8 line 10 + day5 item 1 (GAMEPLAY-PLAN addendum cb-8; director 16:25Z, 16:31Z, 16:34Z):
// the choice bot. Policies play 12 encounters (6 seeds × 5 runs each) through the REAL befriend rules: mood start,
// steering, nerve pips, Treat price / sure / ask-along, read-only fish and grading come from
// src/vip-games/cat-bond/js/vip-befriend.js in a vm, and 培养 prices from state.js levelUpCost.
// Only the fight length is modelled: fitted to the enc23 probe fights (scripts/data/cat-bond-enc23-fight-times.json),
// checked within ±20% on ≥ 3 held-out probe fights, and the run is repeated at fight times ×0.7 and ×1.3.
// Score (director R2): 2×befriends + 2×S + team level − minutes. 100 runs per policy per cell (20 seeds × 5).
// Pass (director's third bot ruling):
//   (a) no pure policy (incl. always-ult-then-soothe and hoard-and-train) above mixed by more than 2 standard errors
//       at any scale, and always-read ≥ 5% below mixed at fitted times (> 2 SE below at ×0.7/×1.3);
//   (b) always-sure runs dry (🐠 0) by encounter 7 in ≥ 80% of runs;
//   (c) the sure Treat is ≥ 10% of the mixed bot's picks and used in ≥ 60% of mixed runs; free read and 培养 ≥ 15%;
//   (e) in ≥ 80% of mixed runs the mood at the pick takes ≥ 3 values over 12 encounters.
// (d), the sloppy bot clearing encounters 1-2 in 12/12, is the browser run /tmp/cb-origart/tools/b2-sloppy.mjs.
import fs from 'node:fs';
import vm from 'node:vm';

const root = process.env.CB_JS_ROOT || 'src/vip-games/cat-bond/js/';
// Director rev 144: the stake-card share needs ≥ 100 stake cards, with its SE; 160 seeds × 5 runs per policy per cell.
// The ×0.7 / ×1.3 sensitivity cells use 40 seeds (their stake cards are reported, not gated on the 100 floor).
const SENS_SEEDS = +(process.env.CB_BOT_SENS_SEEDS || 40);
let failed = 0;
const check = (ok, msg) => { console.log((ok ? 'ok   ' : 'FAIL ') + msg); if (!ok) failed++; };

// ---- real rules ----
const skillsSrc = fs.readFileSync(root + 'skills.js', 'utf8');
const ELEMENT = Object.fromEntries([...skillsSrc.slice(skillsSrc.indexOf('SPECIES_ELEMENT')).slice(0, 4000).matchAll(/(\w+):\s*'(fire|water|grass|elec|dark|light|ice|wind|earth|metal|psychic)'/g)].map(m => [m[1], m[2]]));
const dataSrc = fs.readFileSync(root + 'data.js', 'utf8');
const SPECIES = [...dataSrc.matchAll(/\{ id: '([a-z_0-9]+)',[^}]*rarity: '(\w+)'/g)].map(m => ({ id: m[1], rarity: m[2] }));
const pool = SPECIES.filter(s => s.rarity === 'N' || s.rarity === 'R');

function makeDom() {
  // Removed nodes are dropped as new ones come in (the list only grew before, so every lookup got slower run by run).
  const body = { kids: [], appendChild(el) { if (this.kids.length > 64) this.kids = this.kids.filter(k => k.isConnected); this.kids.push(el); el.isConnected = true; }, classList: { add() {}, remove() {} } };
  const makeEl = () => ({ id: '', innerHTML: '', attrs: {}, style: {}, dataset: {}, isConnected: false, classList: { add() {}, remove() {}, toggle() {} },
    setAttribute(k, v) { this.attrs[k] = v; }, querySelectorAll() { return []; }, querySelector() { return null; }, remove() { this.isConnected = false; } });
  return { body, getElementById: id => body.kids.find(k => k.id === id && k.isConnected) || null, createElement: makeEl,
    addEventListener() {}, removeEventListener() {}, querySelectorAll() { return []; }, querySelector() { return null; } };
}
const S = { fish: 5, catchCount: 0 };
const env = (() => {
  function CaptureBattle() {}
  CaptureBattle.prototype.update = function () {};
  CaptureBattle.prototype.startCaptureSeq = function () {};
  CaptureBattle.prototype.draw = function () {};
  // Real pip timing (director day5d): the pip reads the KO source. Every landed hit goes through resolveHit; the
  // Ultimate's carries the Ultimate skill (ultCost > 0).
  CaptureBattle.prototype.resolveHit = function () { return { dealt: 1 }; };
  CaptureBattle.prototype.ultimate = function () { this.resolveHit?.(this.enemies?.[0], 'me', { ultCost: 100 }); return true; };
  CaptureBattle.prototype.finish = function () {};
  function Game() {}
  Game.prototype.gradeBattle = function (b) { const g = b.baseGrade; return { grade: g, bonusCoins: { S: 42, A: 24 }[g], bonusFish: { S: 2, A: 1 }[g] }; };
  Game.prototype.recordBattleMastery = function () {};
  const window = { Battle: { CaptureBattle }, Game, MorrowwishI18n: { get: () => 'zh' }, Skills: { elementOf: id => ELEMENT[id] || 'light' },
    State: { S }, addEventListener() {}, arcadeMetric() {} };
  const ctx = { window, document: makeDom(), matchMedia: () => ({ matches: true }), performance: { now: () => 1e9 }, setTimeout() {}, console };
  vm.createContext(ctx); vm.runInContext(fs.readFileSync(root + 'vip-befriend.js', 'utf8'), ctx);
  return { window, CaptureBattle, Game };
})();
const B = env.window.CBBefriend;
const stateWin = {};
{ const ctx = { window: stateWin, localStorage: { getItem() { return null; }, setItem() {}, removeItem() {} }, console, Math, Date, JSON, setTimeout, document: makeDom() };
  vm.createContext(ctx); vm.runInContext(fs.readFileSync(root + 'state.js', 'utf8'), ctx); }
const St = stateWin.State;
// Levels use state.js's own xpToNext curve (stat growth is not needed here).
const addXp = (c, n) => { c.xp += n; while (c.xp >= St.xpToNext(c.level)) { c.xp -= St.xpToNext(c.level); c.level++; } };
if (!B?.nerveOf || !St?.levelUpCost) { console.log('FAIL the cb-8 rules are missing (CBBefriend.nerveOf / State.levelUpCost)'); process.exit(1); }

// ---- fight-time model ----
const { rows } = JSON.parse(fs.readFileSync('scripts/data/cat-bond-enc23-fight-times.json', 'utf8'));
const HELD = new Set(['enc23-4e-zh.log', 'enc23-4e-en.log', 'enc23-4k-en.log']);
const train = rows.filter(r => !HELD.has(r.log)), held = rows.filter(r => HELD.has(r.log));
const base = {}; for (const e of [1, 2, 3]) { const xs = train.filter(r => r.enc === e).map(r => r.seconds); base[e] = xs.reduce((a, b) => a + b, 0) / xs.length; }
// Later encounters: encounter-3 length, ×1.08 per wild level above the team's average level (×0.92 below).
const fightSeconds = (enc, wildLv, teamLv, scale) => scale * (enc <= 3 ? base[enc] : base[3]) * Math.pow(1.08, enc <= 3 ? 0 : wildLv - teamLv);
const within = held.filter(r => Math.abs(fightSeconds(r.enc, 0, 0, 1) - r.seconds) / r.seconds <= 0.2);
console.log('model: enc1 ' + base[1].toFixed(1) + ' s, enc2 ' + base[2].toFixed(1) + ' s, enc3 ' + base[3].toFixed(1) + ' s (fitted on ' + train.length + ' probe fights)');
for (const r of held) console.log('  held-out ' + r.log + ' enc ' + r.enc + ': probe ' + r.seconds + ' s, model ' + fightSeconds(r.enc, 0, 0, 1).toFixed(1) + ' s');
check(within.length >= 3, 'model within ±20% on ≥ 3 held-out probe fights (' + within.length + '/' + held.length + ')');

// ---- one run ----
function rng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
const WANTS_S = new Set(['mixed', 'always-read', 'hoard-and-train']);
const POLICIES = ['always-sure', 'always-read', 'steer-and-read', 'hoard-and-train', 'always-ult-then-soothe', 'mixed'];
function run(policy, seed, scale) {
  const r = rng(seed * 7919 + 17);
  S.fish = 5; S.catchCount = 0; delete S.vipRunGrace; // each run is a fresh save: its one forgive (first-play steer) is unspent
  const team = [{ level: 1, xp: 0 }, { level: 1, xp: 0 }];
  let sCount = 0, seconds = 0, dryBy7 = false, caught = 0, returning = null, runaways = 0;
  const picks = { read: 0, sure: 0, train: 0, stake: 0, stakeSure: 0 }, moods = new Set(); let fights = 0, ultFinish = 0, skippedUlts = 0;
  for (let i = 0; i < 12; i++) {
    // A runaway comes back on the next visit as the same breed (director, day5 P1 condition 2).
    const enc = caught + 1, sp = returning || pool[Math.floor(r() * pool.length)], wildLv = 1 + Math.floor(caught / 2);
    returning = null;
    const teamLv = (team[0].level + team[1].level) / 2;
    let T = fightSeconds(enc, wildLv, teamLv, scale);
    // Reading: the mood is clear in 70% of encounters (5% misread) and unclear in 30% (63% misread) → ~22% misreads.
    const clear = r() < 0.7;
    // mixed, when it cannot read the cat: with 🐠 4+ it simply pays for a sure Treat; poorer, it steers (a dodge) and
    // pays only if the steer fails.
    const richSure = policy === 'mixed' && !clear && S.fish >= +(process.env.CB_RICH || 4);
    const steer = policy === 'steer-and-read' || (policy === 'mixed' && !clear && !richSure);
    const ultHeavy = policy === 'always-ult-then-soothe';
    // How the fight goes: Ultimate finishes (one per ~18 s; always-ult fires every charge and also finishes with it).
    const ults = ultHeavy ? Math.max(1, Math.floor(T / 14)) : Math.floor(T / 18) + (r() < 0.5 ? 1 : 0);
    const b = new env.CaptureBattle(); b.wild = { id: sp.id }; b.enemies = [{ alive: true, hp: 100, maxhp: 100 }]; b.game = { toast() {}, refreshHUD() {} };
    S.catchCount = caught; b.t = 0; b.update(0.5);
    const startMood = b.vipMood.mood;
    // steer-and-read dodges to set Playful itself (one perfect dodge lands 70% of the time; +3 s, a little S risk).
    // Everyone lands a perfect dodge now and then (40% of fights, at a random moment); steer-and-read does it on purpose.
    let dodged = false, dodgeFrac = r();
    // A dodge on purpose means waiting for a lunge and timing it: +4 s, lands half the time.
    if (steer) { T += 4; dodged = r() < 0.5; dodgeFrac = 0.6; } else dodged = r() < 0.4;
    // day5c (director rev 148 item 5): only the FINISHING Ultimate fills a 🙈. The fight's earlier Ultimates land
    // mid-fight (no pip); its last one, if any, is the finisher at the end.
    const ultTimes = [...Array(Math.max(0, ults - 1))].map((_, k) => T * (k + 1) / (ults + 0.2));
    fights++; let usedUlt = false;
    const dodgeAt = dodged ? T * dodgeFrac : -1;
    let hp = 100; const rate = Math.max(1, 100 - 36 * ults) / T;
    for (let t = 0.5; t <= T; t += 0.5) {
      b.t = t; hp -= rate * 0.5; b.resolveHit(b.enemies[0], 'me', { power: 1 });   // the fight's own hits
      // A mid-fight Ultimate takes 36% spirit and fills no pip.
      if (ultTimes.some(u => u > t - 0.5 && u <= t)) { b.ultimate(); hp -= 36; }
      if (dodgeAt > t - 0.5 && dodgeAt <= t) b.perfectDodges = (b.perfectDodges || 0) + 1;
      b.enemies[0].hp = Math.max(1, hp); b.update(0.5);
    }
    // The finisher. Director rev 121: every policy that wants S (mixed, always-read, hoard-and-train) skips the
    // finishing Ultimate that would fill the last 🙈, at +3 s; always-ult-then-soothe never skips.
    if (ults > 0) {
      const m = b.vipMood, lastPip = m && m.mood !== 'shy' && (m.shyPips || 0) + 1 >= m.nerve;
      if (lastPip && WANTS_S.has(policy)) { T += 3; skippedUlts++; }
      else { b.ultimate(); usedUlt = true; }
    }
    if (usedUlt) ultFinish++;
    const mood = b.vipMood.mood; moods.add(mood);
    b.startCaptureSeq(); b.befriendPick.openedAt = -1e9;
    const right = B.MOODS[mood].approach, misread = dodged && mood === 'playful' ? r() < 0.05 : (clear ? r() < 0.05 : r() < 0.63);
    const guess = misread ? ['play', 'soothe', 'treat'].filter(a => a !== right)[Math.floor(r() * 2)] : right;
    const price = B.treatPrice(b);
    let pick;
    if (policy === 'always-sure') pick = S.fish >= price ? 'treat' : guess;
    else if (policy === 'always-ult-then-soothe') pick = 'soothe';
    else if (policy === 'mixed') pick = (richSure || (!clear && !(dodged && mood === 'playful'))) && mood !== 'hungry' && S.fish >= 2 ? 'treat' : guess;
    else pick = guess;
    const mode = pick === 'treat' ? B.treatMode(b) : null;
    if (mode === 'sure') picks.sure++; else picks.read++;
    env.window.CBBefriend.choose(b, pick);
    // A wrong pick: the cat hops back to 30% spirit (vip-befriend.js) — about 30% of the fight again plus the card.
    // From encounter 3 the second card needs the right read or a sure Treat; a second miss and it runs off (P1).
    if (!b.befriendResult) {
      seconds += 0.3 * T + 4; b.befriendPick = null; b.startCaptureSeq(); b.befriendPick.openedAt = -1e9;
      const left = ['play', 'soothe', 'treat'].filter(a => a !== pick), mood2 = b.vipMood.mood, right2 = B.MOODS[mood2].approach;
      const knows = right2 !== pick && (clear || (dodged && mood2 === 'playful') ? r() < 0.95 : r() < 0.5);
      const guess2 = knows && left.includes(right2) ? right2 : left.filter(a => a !== right2)[0] || left[0];
      const sureOk = ['sure', 'read'].includes(B.treatMode(b));
      let pick2 = guess2;
      if (policy === 'always-ult-then-soothe') pick2 = left.includes('soothe') ? 'soothe' : 'play';
      else if ((policy === 'always-sure' || policy === 'mixed') && sureOk && left.includes('treat')) pick2 = 'treat';
      const sure2 = pick2 === 'treat' && B.treatMode(b) === 'sure';
      if (sure2) picks.sure++; else picks.read++;
      // A stake card (director rev 123): an enc 3+ second card; Hungry cards are left out (the Treat is the right read).
      if (enc >= 3 && mood2 !== 'hungry') { picks.stake++; if (sure2) picks.stakeSure++; }
      env.window.CBBefriend.choose(b, pick2);
    }
    if (!b.befriendResult) { // ran off: the fight time is spent, the cat returns next visit
      runaways++; returning = sp; seconds += T + 5; if (enc <= 7 && S.fish === 0) dryBy7 = true; continue;
    }
    caught++;
    const res = b.befriendResult;
    b.baseGrade = res.right && r() < (dodged ? 0.5 : 0.6) ? 'S' : 'A';
    const out = new env.Game().gradeBattle(b);
    S.fish += out.bonusFish; if (out.grade === 'S') sCount++;
    seconds += T + 5;
    // Battle XP after a win (game.js: 30 + 6×wild level, split over the two fighters).
    for (const c of team) addXp(c, Math.round((30 + 6 * wildLv) / 2));
    // Yard: 培养.
    const trainAt = policy === 'hoard-and-train' ? 3 : policy === 'mixed' ? 5 : Infinity;
    for (;;) { const c = team.slice().sort((a, b) => a.level - b.level)[0], cost = St.levelUpCost(c);
      if (S.fish < Math.max(trainAt, cost.fish) || (policy === 'mixed' && S.fish - cost.fish < 2)) break;
      S.fish -= cost.fish; addXp(c, cost.xp); picks.train++; seconds += 5; }
    if (enc <= 7 && S.fish === 0) dryBy7 = true;
  }
  const teamLevel = team[0].level + team[1].level;
  // Score (director, day5 R2, fixed before running): 2×befriends + 2×S + team level − minutes.
  return { ultFinish: ultFinish / Math.max(1, fights), score: 2 * caught + 2 * sCount + teamLevel - seconds / 60, caught, sCount, teamLevel, minutes: seconds / 60, picks, moods: moods.size, dryBy7, runaways };
}
function evaluate(scale, label, SEEDS = +(process.env.CB_BOT_SEEDS || 160)) {
  console.log('--- fight times ×' + scale + ' (' + label + ')');
  const agg = {};
  for (const p of POLICIES) {
    const rs = []; for (let seed = 1; seed <= SEEDS; seed++) for (let k = 0; k < 5; k++) rs.push(run(p, seed * 100 + k, scale));
    const avg = f => rs.reduce((a, x) => a + f(x), 0) / rs.length;
    const mean = avg(x => x.score), se = Math.sqrt(rs.reduce((a, x) => a + (x.score - mean) ** 2, 0) / (rs.length - 1) / rs.length);
    agg[p] = { score: mean, se, usedSure: rs.filter(x => x.picks.sure > 0).length / rs.length, s: avg(x => x.sCount), lv: avg(x => x.teamLevel), min: avg(x => x.minutes), run: avg(x => x.runaways), rs,
      picks: rs.reduce((a, x) => ({ read: a.read + x.picks.read, sure: a.sure + x.picks.sure, train: a.train + x.picks.train, stake: a.stake + x.picks.stake, stakeSure: a.stakeSure + x.picks.stakeSure }), { read: 0, sure: 0, train: 0, stake: 0, stakeSure: 0 }) };
    console.log(`  ${p.padEnd(23)} score ${agg[p].score.toFixed(2)} ± ${agg[p].se.toFixed(2)}  S ${agg[p].s.toFixed(1)}  team Lv ${agg[p].lv.toFixed(1)}  ${agg[p].min.toFixed(1)} min  runaways ${agg[p].run.toFixed(1)}  picks ${JSON.stringify(agg[p].picks)}`);
  }
  const mixed = agg.mixed.score, mse = agg.mixed.se;
  for (const p of POLICIES.filter(p => p !== 'mixed')) {
    const gap = agg[p].score - mixed, se2 = 2 * Math.sqrt(agg[p].se ** 2 + mse ** 2);
    check(gap <= se2, `${label}: (a) ${p} not above mixed by > 2 SE (${agg[p].score.toFixed(2)} vs ${mixed.toFixed(2)}, gap ${gap.toFixed(2)}, 2 SE ${se2.toFixed(2)})`);
  }
  // Director 17:06Z: the 5% line holds at fitted times; at ×0.7/×1.3 always-read must sit below mixed by > 2 SE.
  const ar = agg['always-read'], ar2 = 2 * Math.sqrt(ar.se ** 2 + mse ** 2);
  if (scale === 1) check(ar.score <= mixed * 0.95, `${label}: (a) always-read ≥ 5% below mixed (${ar.score.toFixed(2)} vs ${mixed.toFixed(2)})`);
  else check(mixed - ar.score > ar2, `${label}: (a) always-read below mixed by > 2 SE (${ar.score.toFixed(2)} vs ${mixed.toFixed(2)}, gap ${(mixed - ar.score).toFixed(2)}, 2 SE ${ar2.toFixed(2)})`);
  const pk = agg.mixed.picks, tot = pk.read + pk.sure + pk.train;
  check(pk.read / tot >= 0.15, `${label}: (c) mixed picks free read ≥ 15% (${(100 * pk.read / tot).toFixed(1)}%)`);
  check(pk.train / tot >= 0.15, `${label}: (c) mixed picks 培养 ≥ 15% (${(100 * pk.train / tot).toFixed(1)}%)`);
  // Director rev 122/123: the share is measured on stake cards (enc 3+ second cards, not Hungry; ≥ 20%); the share of all picks keeps a 5% floor.
  const ps = pk.stakeSure / Math.max(1, pk.stake), pse = Math.sqrt(ps * (1 - ps) / Math.max(1, pk.stake));
  check((label === 'sensitivity' || pk.stake >= 100) && ps - 2 * pse >= 0.20, `${label}: (c) on ≥ 100 stake cards mixed picks the sure Treat, 2-SE lower bound ≥ 20% (${pk.stakeSure}/${pk.stake} = ${(100 * ps).toFixed(1)}% ± ${(100 * pse).toFixed(1)} SE, lower ${(100 * (ps - 2 * pse)).toFixed(1)}%)`);
  check(pk.sure / tot >= 0.05, `${label}: (c) sure Treat ≥ 5% of all mixed picks (${(100 * pk.sure / tot).toFixed(1)}%)`);
  if (scale === 1) check(agg['always-ult-then-soothe'].score <= mixed * 0.9, `${label}: (a) always-ult-then-soothe ≥ 10% below mixed (${agg['always-ult-then-soothe'].score.toFixed(2)} vs ${mixed.toFixed(2)}, ${(100 * (agg['always-ult-then-soothe'].score / mixed - 1)).toFixed(1)}%)`);
  const uf = agg.mixed.rs.reduce((a, x) => a + x.ultFinish, 0) / agg.mixed.rs.length;
  check(uf >= 0.10, `${label}: mixed finishes with the Ultimate in ≥ 10% of fights (${(100 * uf).toFixed(0)}%)`);
  check(agg.mixed.usedSure >= 0.6, `${label}: (c) sure Treat used in ≥ 60% of mixed runs (${(100 * agg.mixed.usedSure).toFixed(0)}%)`);
  return agg;
}
const agg = evaluate(1, 'fitted');
const dry = agg['always-sure'].rs.filter(x => x.dryBy7).length / agg['always-sure'].rs.length;
check(dry >= 0.8, '(b) always-sure at 0 🐠 by encounter 7 in ≥ 80% of runs (' + (100 * dry).toFixed(0) + '%)');
const varied = agg.mixed.rs.filter(x => x.moods >= 3).length / agg.mixed.rs.length;
check(varied >= 0.8, '(e) mixed: the mood at the pick takes ≥ 3 values in ≥ 80% of runs (' + (100 * varied).toFixed(0) + '%)');
evaluate(0.7, 'sensitivity', SENS_SEEDS);
evaluate(1.3, 'sensitivity', SENS_SEEDS);
console.log(failed ? `FAIL: ${failed} check(s)` : 'All VIP choice-bot checks passed');
process.exit(failed ? 1 : 0);
