/* scripts/rsi/combat-search.mjs — a minimal 1-ply lookahead helper for RSI bandBodies.
 *
 * Owner 2026-11-29 刀 C (pragmatic variant c):
 *   The design doc (12-1ply-search-design.md) recommends refactoring battle.js
 *   update() into a pure physics kernel (Q1 option a) so a rollout can simulate
 *   the real engine. That's a ~2-week shipped refactor of a 7799-line file.
 *
 *   This module implements variant (c): a LIGHTWEIGHT 1-D rollout that models only
 *   the handful of state variables that actually drive band selection:
 *     - distance to nearest enemy
 *     - fighter cooldowns f.cd.q / f.cd.e
 *     - enemy telegraph remaining
 *     - whether a shot would connect at each simulated distance
 *
 *   It is NOT a faithful simulation of battle.js. It is a BAND-SELECTION ORACLE:
 *   given current state + N candidate bands, which band's distance trajectory
 *   maximizes (shots_me_land − shots_enemy_lands) over the next 160ms?
 *
 *   If RSI candidates that call this helper beat baseline with margin > 2σ, we've
 *   validated the "search helps" thesis and justify the full shipped refactor.
 *   If they don't, the ply-1 lever isn't big enough to be worth the refactor —
 *   we save 2 weeks and move on.
 *
 * API — exposed through propose-worker.mjs safeThis as `this.search(bandOptions)`:
 *   bandOptions: [{min, max, rush, role, hp}, ...]
 *   returns: the bandOption with the highest simulated score, OR bandOptions[0] on error.
 *
 * Pure function. No side effects. Deterministic for identical input.
 */

const DEFAULT_FRAMES = 10;
const DT = 0.016;
const F_MOVE_SPEED = 220;
const E_MOVE_SPEED = 150;
const F_BASIC_REACH = 169;
const E_BASIC_REACH = 169;
const F_BASIC_DMG = 40;
const E_BASIC_DMG = 55;
const F_BASIC_CD = 0.30;
const E_BASIC_CD = 0.45;
const F_SKILL_REACH = 260;
const F_SKILL_DMG = 110;

/** Run a 1-D rollout of `band` against the nearest enemy derived from safeThis.
 *  Returns scalar (shotsMeHit − shotsEnemyHit × 1.3). Higher = better.
 *  `self`: the fighter {hp, maxhp, cd:{q,e}}
 *  `safe`: safeThis — {enemies, team, t, _closing}
 *  `band`: {min, max, rush, role, hp} candidate
 */
function scoreBandRollout(self, safe, band, frames = DEFAULT_FRAMES) {
  const enemies = Array.isArray(safe && safe.enemies) ? safe.enemies : [];
  const live = enemies.filter(e => e && e.alive && (e.hp > 0));
  if (!live.length) return 0;
  const nearest = live.reduce((best, e) => {
    const h = Math.max(1, e.hp || 1);
    return (!best || h < best._pickHp) ? Object.assign({ _pickHp: h }, e) : best;
  }, null);
  if (!nearest) return 0;

  const bandCenter = ((band.min || 0) + (band.max || 0)) * 0.5;
  const bandMin = Math.max(20, band.min || 0);
  const bandMax = Math.max(bandMin + 10, band.max || 200);

  let dist = 180;
  let cdQ = (self.cd && self.cd.q) || 0;
  let cdE = (self.cd && self.cd.e) || 0;
  let cdBasic = 0;
  let eCd = 0.2;
  let eTelegraphT = Math.max(0, nearest.telegraph || 0);
  let eCastT = Math.max(0, nearest._castT || 0);
  let eCastSlow = Math.max(0, nearest._castSlow || 0);

  let shotsHitMe = 0;
  let shotsHitEnemy = 0;

  for (let i = 0; i < frames; i++) {
    // Separation semantics: +myDelta means I'm moving away (dist grows); +enemyChase means enemy closes (dist shrinks).
    const desired = dist < bandMin ? bandMax : dist > bandMax ? bandMin : bandCenter;
    const myDelta = desired > dist ? F_MOVE_SPEED * DT : (desired < dist ? -F_MOVE_SPEED * DT : 0);
    const enemyLocked = eTelegraphT > 0 || eCastSlow > 0;
    const enemyChase = (!enemyLocked && dist > E_BASIC_REACH) ? E_MOVE_SPEED * DT : 0;

    dist = Math.max(10, dist + myDelta - enemyChase);

    if (cdQ <= 0 && dist <= F_SKILL_REACH) {
      shotsHitEnemy += F_SKILL_DMG;
      cdQ = 1.1;
    }
    if (cdE <= 0 && dist <= F_SKILL_REACH) {
      shotsHitEnemy += F_SKILL_DMG * 0.9;
      cdE = 1.0;
    }
    if (cdBasic <= 0 && dist <= F_BASIC_REACH) {
      shotsHitEnemy += F_BASIC_DMG;
      cdBasic = F_BASIC_CD;
    }

    if (!enemyLocked && eCd <= 0 && dist <= E_BASIC_REACH) {
      shotsHitMe += E_BASIC_DMG;
      eCd = E_BASIC_CD;
    }

    cdQ = Math.max(0, cdQ - DT);
    cdE = Math.max(0, cdE - DT);
    cdBasic = Math.max(0, cdBasic - DT);
    eCd = Math.max(0, eCd - DT);
    eTelegraphT = Math.max(0, eTelegraphT - DT);
    eCastT = Math.max(0, eCastT - DT);
    eCastSlow = Math.max(0, eCastSlow - DT);
  }
  return shotsHitEnemy - shotsHitMe * 1.3;
}

/** Pick the best band from `bandOptions` under a 10-frame lookahead. */
export function searchBestBand(self, safe, bandOptions, frames = DEFAULT_FRAMES) {
  if (!Array.isArray(bandOptions) || !bandOptions.length) return null;
  let best = bandOptions[0];
  let bestScore = -Infinity;
  for (const opt of bandOptions) {
    if (!opt || typeof opt !== 'object' || !Number.isFinite(opt.min) || !Number.isFinite(opt.max)) continue;
    let s;
    try { s = scoreBandRollout(self, safe, opt, frames); } catch (_) { continue; }
    if (Number.isFinite(s) && s > bestScore) { bestScore = s; best = opt; }
  }
  return best;
}

/** Inline-serializable version of the above — used by propose-worker.mjs new Function
 *  to inject searchBestBand into the safeThis-wrapped bandBody closure without a
 *  cross-context import. Returns a string of the function body. */
export const SEARCH_INLINE_SRC = `
function __rsiSearch(self, safe, bandOptions, frames) {
  frames = frames || 10;
  var DT=0.016, F_MOVE=220, E_MOVE=150, F_REACH=169, E_REACH=169;
  var F_BD=40, E_BD=55, F_BCD=0.3, E_BCD=0.45, F_SR=260, F_SD=110;
  var enemies = (safe && safe.enemies) || [];
  var live = []; for (var k=0;k<enemies.length;k++) { var e=enemies[k]; if (e && e.alive && (e.hp||0)>0) live.push(e); }
  if (!live.length) return bandOptions[0] || null;
  var nearest = null, lowest = Infinity;
  for (var k=0;k<live.length;k++) { var h=Math.max(1,live[k].hp||1); if (h<lowest) { lowest=h; nearest=live[k]; } }
  if (!nearest) return bandOptions[0] || null;
  function sim(band) {
    var bMin = Math.max(20, band.min||0);
    var bMax = Math.max(bMin+10, band.max||200);
    var bCen = (bMin + bMax) * 0.5;
    var dist=180, cdQ=(self.cd&&self.cd.q)||0, cdE=(self.cd&&self.cd.e)||0, cdB=0, eCd=0.2;
    var eTel=Math.max(0, nearest.telegraph||0);
    var eCS=Math.max(0, nearest._castSlow||0);
    var shotsMe=0, shotsEn=0;
    for (var i=0;i<frames;i++) {
      // Bug 2026-11-29 fix: distance = separation. When I retreat (des>dist), dist increases; when I close, dist decreases.
      // Enemy chasing (eDes < 0 in direction towards me) REDUCES separation.
      var des = dist<bMin ? bMax : (dist>bMax ? bMin : bCen);
      var myDelta = des>dist ? F_MOVE*DT : (des<dist ? -F_MOVE*DT : 0);
      var eLock = eTel>0 || eCS>0;
      var eClose = (!eLock && dist > E_REACH) ? E_MOVE*DT : 0;
      dist = Math.max(10, dist + myDelta - eClose);
      if (cdQ<=0 && dist<=F_SR) { shotsEn += F_SD; cdQ=1.1; }
      if (cdE<=0 && dist<=F_SR) { shotsEn += F_SD*0.9; cdE=1.0; }
      if (cdB<=0 && dist<=F_REACH) { shotsEn += F_BD; cdB=F_BCD; }
      if (!eLock && eCd<=0 && dist<=E_REACH) { shotsMe += E_BD; eCd=E_BCD; }
      cdQ=Math.max(0,cdQ-DT); cdE=Math.max(0,cdE-DT); cdB=Math.max(0,cdB-DT);
      eCd=Math.max(0,eCd-DT); eTel=Math.max(0,eTel-DT); eCS=Math.max(0,eCS-DT);
    }
    return shotsEn - shotsMe*1.3;
  }
  var best = bandOptions[0], bestScore = -Infinity;
  for (var j=0;j<bandOptions.length;j++) {
    var opt = bandOptions[j];
    if (!opt || typeof opt !== 'object' || !isFinite(opt.min) || !isFinite(opt.max)) continue;
    var s; try { s = sim(opt); } catch (_) { continue; }
    if (isFinite(s) && s > bestScore) { bestScore = s; best = opt; }
  }
  return best;
}
`;
