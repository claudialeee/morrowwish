// VIP Cat Bond NEXT-ROUND-PLAN rev 5, 3d en 5 ("the out-of-range hint comes late; recheck at 390"). Own play at
// 093eeafae: in fight 1's guided attack step the wild cat is held still, my cat stood ~300 px away holding attack for
// ~30 s, and the coach line kept saying "hold to attack" (no hit can land). This runs the real initCoach/tickCoach:
// out of reach for 1.5 s, the line says walk closer and lights the stick; back in reach, the attack line returns.
import fs from 'node:fs';
import vm from 'node:vm';

const root = process.env.CB_JS_ROOT || 'src/vip-games/cat-bond/js/';
let failed = 0;
const check = (ok, msg) => { console.log((ok ? 'ok   ' : 'FAIL ') + msg); if (!ok) failed++; };
const bctx = vm.createContext({ console, Math, JSON, Date, setTimeout, clearTimeout });
bctx.window = bctx; bctx.document = { getElementById: () => null, querySelector: () => null, querySelectorAll: () => [] }; bctx.addEventListener = () => {};
vm.runInContext(fs.readFileSync(root + 'battle.js', 'utf8') + '\n;globalThis.__CB=CaptureBattle;', bctx, { filename: 'battle.js' });
const P = bctx.__CB.prototype;
for (const lang of ['zh', 'en']) {
  for (const touch of [true, false]) {
    bctx.MorrowwishI18n = { get: () => lang }; bctx.State = { S: { battlePrefs: {} }, save() {} };
    const me = { x: 100, y: 600 }, wild = { x: 100, y: 250, alive: true };
    const b = Object.create(P);
    Object.assign(b, { game: { isTouch: touch }, autoMode: false, firstBattleManual: true, team: [{}], t: 0,
      me: () => me, nearestEnemy: () => wild, enemies: [wild] });
    b.coach = P.initCoach.call(b);
    b.coach.i = b.coach.steps.findIndex(s => s.key === 'attack');
    const attackLine = lang === 'zh' ? b.coach.steps[b.coach.i].zh : b.coach.steps[b.coach.i].en;
    for (let k = 0; k < 12; k++) { b.t += 0.1; P.tickCoach.call(b, 0.1); }
    check(b.hint === attackLine, `${lang} ${touch ? 'touch' : 'desktop'}: 1.2 s out of reach, the attack line stays (${b.hint})`);
    for (let k = 0; k < 6; k++) { b.t += 0.1; P.tickCoach.call(b, 0.1); }
    check(/^🏃/.test(b.hint || '') && b._coachFarLine === b.hint && (touch ? b._coachHighlight === 'battle-touch-joystick' : true),
      `${lang} ${touch ? 'touch' : 'desktop'}: 1.8 s out of reach (350 px), the card says walk closer${touch ? ' and lights the stick' : ''} (${b.hint}; ${b._coachHighlight})`);
    const words = lang === 'zh' ? [...(b.hint || '').replace(/[^\p{Script=Han}]/gu, '')].length : (b.hint || '').replace(/^\S+\s/, '').split(/\s+/).length;
    check(words <= (lang === 'zh' ? 14 : 8), `${lang}: the line is short (${words})`);
    check(b.coach.steps[b.coach.i].key === 'attack', `${lang}: still the attack step (it is not skipped)`);
    me.y = 330; b.t += 0.1; P.tickCoach.call(b, 0.1);
    check(b.hint === attackLine && !b._coachFarLine, `${lang} ${touch ? 'touch' : 'desktop'}: back in reach (80 px), the attack line returns (${b.hint})`);
  }
}

// Later fights: 🏃 too far shows when nothing ready can hit from where my cat stands (Duo and Ultimates can).
{
  const gctx = vm.createContext({ console, setTimeout, clearTimeout, Math, JSON, Date });
  gctx.window = gctx; gctx.document = { getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], addEventListener() {} };
  gctx.addEventListener = () => {};
  vm.runInContext(fs.readFileSync(root + 'game.js', 'utf8') + '\n;globalThis.__Game=Game;', gctx, { filename: 'game.js' });
  const G = gctx.__Game.prototype;
  for (const lang of ['zh', 'en']) {
    // Day7 rev 2: no Ult goal line in fights 1-4 (catchCount<4), so this later-fight case sets catchCount 4.
    gctx.MorrowwishI18n = { get: () => lang }; gctx.State = { S: { catchCount: 4 }, catName: c => c.name };
    const me = { x: 100, y: 600, cat: { name: 'Bean' } }, wild = { x: 100, y: 200, alive: true, hp: 50, maxhp: 100 };
    const b = { t: 0, autoMode: false, me: () => me, nearestEnemy: () => wild, enemies: [wild], duoReady: () => true, canUltimate: () => true, vipMood: { mood: 'playful', nerve: 2, shyPips: 0 } };
    const g = Object.create(G); g.isTouch = true;
    let line = '';
    for (let k = 0; k < 20; k++) { b.t += 0.1; line = G._battleGoalLineInner.call(g, b); }
    // Supervisor round 2 (rule H2): the Duo and the Ultimates hit from any distance, so their lines stay ahead of too far.
    check(/^💞/.test(line), `${lang}: Duo ready, my cat 400 px off for 2 s: the Duo line stays (it hits from any distance) (${line})`);
    b.duoReady = () => false; line = G._battleGoalLineInner.call(g, b);
    check(/^💥/.test(line) && /🙈|S/.test(line), `${lang}: Ultimate ready far off: its cost line stays (${line})`);
    b.canUltimate = () => false; b.t += 0.1; line = G._battleGoalLineInner.call(g, b);
    check(/^🏃/.test(line), `${lang}: neither ready, 2 s out of reach: the line says too far (${line})`);
  }
}
// Fight 1's finish step ("empty its spirit") also says walk closer when out of reach.
for (const lang of ['zh', 'en']) {
  bctx.MorrowwishI18n = { get: () => lang }; bctx.State = { S: { battlePrefs: {} }, save() {} };
  const me = { x: 100, y: 600 }, wild = { x: 100, y: 250, alive: true };
  const b = Object.create(P);
  Object.assign(b, { game: { isTouch: true }, autoMode: false, firstBattleManual: true, team: [{}], t: 0, me: () => me, nearestEnemy: () => wild, enemies: [wild] });
  b.coach = P.initCoach.call(b); b.coach.i = b.coach.steps.findIndex(s => s.key === 'finish');
  for (let k = 0; k < 18; k++) { b.t += 0.1; P.tickCoach.call(b, 0.1); if (!b.coach) break; }
  check(/^🏃/.test(b._coachFarLine || ''), `${lang}: fight 1 finish step, out of reach 1.8 s: walk closer (${b._coachFarLine})`);
}
// Hard bar A (DIFFICULTY.md rev 2, director 06:3xZ): fights 1-4 show no Ultimate or skill prompt, as a goal line or as
// the 9 s Ultimate toast; fight 5 (catchCount 4) shows both again.
{
  const gctx = vm.createContext({ console, setTimeout, clearTimeout, Math, JSON, Date });
  gctx.window = gctx; gctx.document = { getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], addEventListener() {} };
  gctx.addEventListener = () => {};
  vm.runInContext(fs.readFileSync(root + 'game.js', 'utf8') + '\n;globalThis.__Game=Game;', gctx, { filename: 'game.js' });
  const G = gctx.__Game.prototype;
  for (const lang of ['zh', 'en']) for (const cc of [0, 1, 2, 3, 4]) {
    gctx.MorrowwishI18n = { get: () => lang }; gctx.State = { S: { catchCount: cc, battlePrefs: {} }, save() {}, catName: c => c.name };
    const me = { x: 100, y: 300, cat: { name: 'Bean' }, cd: { q: 0, e: 0 } }, wild = { x: 100, y: 250, alive: true, hp: 80, maxhp: 100 };
    const b = { t: 0, autoMode: false, me: () => me, nearestEnemy: () => wild, enemies: [wild], duoReady: () => false, canUltimate: () => true, vipMood: { mood: 'playful', nerve: 2, shyPips: 0 } };
    const g = Object.create(G); g.isTouch = true; g.battleSkillInfo = () => ({ name: 'Claw' });
    const ult = G._battleGoalLineInner.call(g, b);
    b.canUltimate = () => false; const skill = G.battleGoalLine ? G.battleGoalLine.call(g, b) : '';
    if (cc < 4) check(!/^💥/.test(ult) && !/^✨/.test(skill), `${lang} fight ${cc + 1}: no Ultimate or skill goal line (${ult} | ${skill})`);
    else check(/^💥/.test(ult) && /^✨/.test(skill), `${lang} fight 5: the Ultimate and skill goal lines are back (${ult} | ${skill})`);
    bctx.MorrowwishI18n = { get: () => lang }; bctx.State = { S: { catchCount: cc } };
    const toasts = []; const bb = Object.create(P); Object.assign(bb, { game: { toast: x => toasts.push(x) }, autoMode: false, ult: 100, _ultReadyBanner: 0 });
    for (let k = 0; k < 100; k++) P.tickUltReminder.call(bb, 0.1);
    check(cc < 4 ? toasts.length === 0 : toasts.length === 1, `${lang} fight ${cc + 1}: 10 s with the Ultimate ready gives ${toasts.length} toast(s) (${toasts[0] || ''})`);
  }
}
console.log(failed ? `FAIL: ${failed} check(s)` : 'All VIP coach-reach checks passed');
process.exit(failed ? 1 : 0);
