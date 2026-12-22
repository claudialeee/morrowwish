// VIP Cat Bond befriend rules (core-loop audit, section 2 line 7 + B2 gap, PA 15:42Z):
//  1. the befriend card does not print its own answer: no mood hint names the approach that is right for it;
//  2. Treat is not free at 0 fish: at 0 fish it is 「求它跟你走」 (free, but no S and no coins), never a right read;
//  3. encounters 1-2 cannot be lost: a faint floors the cat at 1 HP (slow-mo + 「先闪避，再打」), and the 85 s cap
//     opens the befriend card instead of finish(false). Encounter 3 keeps the old rules.
import fs from 'node:fs';
import vm from 'node:vm';

const root = 'src/vip-games/cat-bond/js/';
let failed = 0;
const check = (ok, msg) => { console.log((ok ? 'ok   ' : 'FAIL ') + msg); if (!ok) failed++; };

function makeDom() {
  const body = { kids: [], appendChild(el) { this.kids.push(el); el.isConnected = true; } };
  const makeEl = () => ({
    id: '', innerHTML: '', attrs: {}, isConnected: false, classList: { add() {} },
    setAttribute(k, v) { this.attrs[k] = v; }, querySelectorAll() { return []; }, querySelector() { return null; },
    remove() { this.isConnected = false; },
  });
  return { body, getElementById: id => body.kids.find(k => k.id === id && k.isConnected) || null, createElement: makeEl,
    addEventListener() {}, removeEventListener() {}, querySelectorAll() { return []; }, querySelector() { return null; } };
}

function loadBefriend(lang, fish) {
  const document = makeDom();
  function CaptureBattle() {}
  CaptureBattle.prototype.update = function () { if (this.openNow) { this.openNow = false; this.startCaptureSeq(); } };
  CaptureBattle.prototype.startCaptureSeq = function () {};
  CaptureBattle.prototype.draw = function () {};
  CaptureBattle.prototype.finish = function () {};
  const window = { Battle: { CaptureBattle }, MorrowwishI18n: { get: () => lang }, Skills: { elementOf: () => 'grass' },
    State: { S: { fish } }, addEventListener() {}, arcadeMetric() {} };
  const ctx = { window, document, matchMedia: () => ({ matches: true }), performance, setTimeout, console };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(root + 'vip-befriend.js', 'utf8'), ctx);
  return { window, CaptureBattle, document };
}

// 1. No hint names its answer.
const answerWords = { play: /玩|逗|play/i, soothe: /安抚|抚摸|轻抚|sooth/i, treat: /鱼|喂|fish|treat|feed/i };
{
  const { window } = loadBefriend('zh', 3);
  for (const [id, M] of Object.entries(window.CBBefriend.MOODS)) {
    const re = answerWords[M.approach];
    check(!re.test(M.hintZh), `zh hint for ${id} does not name ${M.approach} (「${M.hintZh}」)`);
    check(!re.test(M.hintEn), `en hint for ${id} does not name ${M.approach} ("${M.hintEn}")`);
  }
}

// 2. Treat at 0 fish is ask-along: no right read, no S; the card says so.
for (const lang of ['zh', 'en']) {
  const { window, CaptureBattle, document } = loadBefriend(lang, 0);
  const b = new CaptureBattle();
  b.wild = { id: 'x' }; b.enemies = [{ alive: true, hp: 10, maxhp: 10 }]; b.t = 41;
  b.update(1 / 60); b.openNow = true; b.update(1 / 60);
  check(b.vipMood?.mood === 'hungry', lang + ': the test cat is hungry');
  const card = document.getElementById('cb-befriend');
  check(!!card && (lang === 'zh' ? /求它跟你走/ : /Ask it along/).test(card.innerHTML), lang + ': at 0 fish the Treat button reads ask-along');
  b.befriendPick.openedAt = -1e9; b.game = { toast() {} };
  window.CBBefriend.choose(b, 'treat');
  check(b.befriendResult && b.befriendResult.right === false && b.befriendResult.askAlong === true,
    lang + ': a 0-fish Treat befriends without a right read (no S, no coins)');
  check(window.State.S.fish === 0, lang + ': fish stays at 0');
}

// 3. B2: encounters 1-2 cannot be lost.
function loadBattle(catchCount) {
  const window = { State: { S: { catchCount } }, MorrowwishI18n: { get: () => 'zh' } };
  const ctx = { window, document: makeDom(), console, Math, performance, setTimeout, matchMedia: () => ({ matches: false }) };
  ctx.self = window; vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(root + 'battle.js', 'utf8'), ctx);
  const P = window.Battle.CaptureBattle.prototype;
  const b = Object.create(P);
  const toasts = [];
  Object.assign(b, { t: 86, done: false, masteryChallenge: false, slowmo: 0, enemies: [{ alive: true, hp: 40, maxhp: 100, x: 0, y: 0 }],
    game: { toast: m => toasts.push(String(m)) }, vfx: { text() {}, ring() {} }, spawnBurst() {}, substituteFromReserve() { return false; } });
  let lost = 0, captured = 0;
  b.finish = win => { if (win === false) lost++; b.done = true; };
  b.startCaptureSeq = () => { captured++; b.captureSeq = {}; };
  const cat = { alive: true, hp: 0, maxhp: 100, x: 0, y: 0, cat: { uid: 'a', species: 'x' } };
  b.team = [cat]; b.me = () => cat;
  return { b, cat, toasts, P, counts: () => ({ lost, captured }) };
}
for (const cc of [0, 1]) {
  const { b, cat, toasts, P, counts } = loadBattle(cc);
  check(typeof P.onFaint === 'function', `enc ${cc + 1}: onFaint exists`);
  try { P.onFaint.call(b, cat); } catch (e) { check(false, `enc ${cc + 1}: onFaint threw ${e.message}`); }
  check(cat.alive === true && cat.hp >= 1, `enc ${cc + 1}: a faint floors the cat at 1 HP`);
  check(b.slowmo >= 1.5, `enc ${cc + 1}: the floor slows the fight (slowmo ${b.slowmo})`);
  check(toasts.some(m => /先闪避，再打/.test(m)), `enc ${cc + 1}: the coach says 先闪避，再打`);
  check(counts().lost === 0, `enc ${cc + 1}: no finish(false) from a faint`);
  check(typeof P.timeCap === 'function', `enc ${cc + 1}: the 85 s cap is one method (timeCap)`);
  if (typeof P.timeCap === 'function') {
    P.timeCap.call(b);
    check(counts().lost === 0 && counts().captured === 1, `enc ${cc + 1}: the 85 s cap opens the befriend card, not a loss`);
  }
}
{
  const { b, cat, P, counts } = loadBattle(2);
  try { P.onFaint.call(b, cat); } catch (e) {}
  check(cat.alive === false && counts().lost === 1, 'enc 3: a team faint is still a loss');
  if (typeof P.timeCap === 'function') { const c = loadBattle(2); P.timeCap.call(c.b); check(c.counts().lost === 1, 'enc 3: the 85 s cap still ends the fight'); }
}
console.log(failed ? `FAIL: ${failed} check(s)` : 'All VIP befriend rule checks passed');
process.exit(failed ? 1 : 0);
