// VIP Cat Bond: the befriend card shows the same live mood that choose() checks.
// Director at cf7fcaeb5: the card said 饿了 while the field bubble said 想玩, and Treat was judged wrong,
// because the frame that opened the pick then flipped the mood (finishing combo >= 8 / perfect dodge).
import fs from 'node:fs';
import vm from 'node:vm';

const src = fs.readFileSync(process.env.CB_BEFRIEND_SRC || 'src/vip-games/cat-bond/js/vip-befriend.js', 'utf8');
let failed = 0;
const check = (ok, msg) => { console.log((ok ? 'ok   ' : 'FAIL ') + msg); if (!ok) failed++; };

function load(lang) {
  const body = { kids: [], appendChild(el) { this.kids.push(el); el.isConnected = true; } };
  const byId = id => body.kids.find(k => k.id === id && k.isConnected) || null;
  const makeEl = () => ({
    id: '', innerHTML: '', attrs: {}, isConnected: false, classList: { add() {} },
    setAttribute(k, v) { this.attrs[k] = v; }, querySelectorAll() { return []; }, querySelector() { return null; },
    remove() { this.isConnected = false; },
  });
  const document = { body, getElementById: byId, createElement: makeEl, addEventListener() {}, removeEventListener() {} };
  function CaptureBattle() {}
  CaptureBattle.prototype.update = function () {
    // The real update empties the spirit and opens the pick, on the same frame as a finishing combo and a dodge.
    if (this.openNow) { this.openNow = false; this.combo = 9; this.perfectDodges = (this.perfectDodges || 0) + 1; this.startCaptureSeq(); }
  };
  CaptureBattle.prototype.startCaptureSeq = function () {};
  CaptureBattle.prototype.draw = function () {};
  CaptureBattle.prototype.finish = function () {};
  const window = {
    Battle: { CaptureBattle }, MorrowwishI18n: { get: () => lang }, Skills: { elementOf: () => 'grass' },
    State: { S: { fish: 3 } }, addEventListener() {}, arcadeMetric() {},
  };
  const ctx = { window, document, matchMedia: () => ({ matches: true }), performance, setTimeout, console };
  vm.createContext(ctx);
  vm.runInContext(src, ctx);
  return { window, CaptureBattle, byId };
}

for (const lang of ['zh', 'en']) {
  const { window, CaptureBattle, byId } = load(lang);
  const { MOODS } = window.CBBefriend;
  const b = new CaptureBattle();
  b.wild = { id: 'x' }; b.enemies = [{ alive: true, hp: 10, maxhp: 10 }]; b.t = 41;
  b.update(1 / 60); // init: grass temperament = hungry; t >= 40 also says hungry
  check(b.vipMood.mood === 'hungry', lang + ': the fight starts hungry');
  b.openNow = true;
  b.update(1 / 60);
  const card = byId('cb-befriend');
  const label = lang === 'zh' ? MOODS[b.vipMood.mood].zh : MOODS[b.vipMood.mood].en;
  check(!!b.befriendPick && !!card, lang + ': the pick opens');
  check(b.vipMood.mood === 'hungry', lang + ': the frame that opens the pick does not flip the mood (got ' + b.vipMood.mood + ')');
  check(!!card && card.innerHTML.includes(label), lang + ': the card shows the mood choose() checks (' + label + ')');
  // If the mood ever changes while the card is open, the card follows it.
  b.vipMood.mood = 'shy';
  b.update(1 / 60);
  const card2 = byId('cb-befriend');
  check(!!card2 && card2.innerHTML.includes(lang === 'zh' ? MOODS.shy.zh : MOODS.shy.en), lang + ': the card redraws to the live mood');
  b.vipMood.mood = 'hungry';
  b.update(1 / 60);
  // The approach the card suggests is the one choose() accepts.
  b.befriendPick.openedAt = -1e9;
  window.CBBefriend.choose(b, MOODS[b.vipMood.mood].approach);
  check(b.befriendResult?.right === true, lang + ': picking what the card says is right');
}
console.log(failed ? `FAIL: ${failed} check(s)` : 'All VIP befriend mood checks passed');
process.exit(failed ? 1 : 0);
