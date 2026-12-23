// VIP Cat Bond B2 guard (core-loop audit, section 2 line 7; director 15:43Z day4e item 7):
//  encounters 1-2 cannot be lost: a faint floors the cat at 1 HP (slow-mo + 「先闪避，再打」), and the 85 s cap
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

// B2: encounters 1-2 cannot be lost.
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
// Hard bar A (DIFFICULTY.md rev 2, day7): fights 1-4 cannot be lost; fight 5 is the first that can.
for (const cc of [0, 1, 2, 3]) {
  const { b, cat, toasts, P, counts } = loadBattle(cc);
  check(typeof P.onFaint === 'function', `enc ${cc + 1}: onFaint exists`);
  try { P.onFaint.call(b, cat); } catch (e) { check(false, `enc ${cc + 1}: onFaint threw ${e.message}`); }
  check(cat.alive === true && cat.hp >= 1, `enc ${cc + 1}: a faint floors the cat at 1 HP`);
  check(b.slowmo >= 1.5, `enc ${cc + 1}: the floor slows the fight (slowmo ${b.slowmo})`);
  // Supervisor day7 #2: dodge is fight 3's lesson (catchCount 2), so fights 1-2 say get up and keep hitting instead.
  if (cc < 2) check(toasts.some(m => /站起来了，继续打/.test(m)) && !toasts.some(m => /闪避/.test(m)), `enc ${cc + 1}: the coach says 站起来了，继续打 (no dodge yet)`);
  else check(toasts.some(m => /先闪避，再打/.test(m)), `enc ${cc + 1}: the coach says 先闪避，再打`);
  check(counts().lost === 0, `enc ${cc + 1}: no finish(false) from a faint`);
  check(typeof P.timeCap === 'function', `enc ${cc + 1}: the 85 s cap is one method (timeCap)`);
  if (typeof P.timeCap === 'function') {
    P.timeCap.call(b);
    check(counts().lost === 0 && counts().captured === 1, `enc ${cc + 1}: the 85 s cap opens the befriend card, not a loss`);
  }
}
{
  const { b, cat, P, counts } = loadBattle(4);
  try { P.onFaint.call(b, cat); } catch (e) {}
  check(cat.alive === false && counts().lost === 1, 'enc 5: a team faint is still a loss');
  if (typeof P.timeCap === 'function') { const c = loadBattle(4); P.timeCap.call(c.b); check(c.counts().lost === 1, 'enc 5: the 85 s cap still ends the fight'); }
}
console.log(failed ? `FAIL: ${failed} check(s)` : 'All VIP B2 guard checks passed');
process.exit(failed ? 1 : 0);
