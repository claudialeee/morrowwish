// VIP Cat Bond day8 (scorer C RETURN f54b8d76, items 1-2): fight 1 has danger and a do-well window, fight 2's
// showcase Duo empties the bar, fight 4's steer line teaches the mood read only. Node only (no browser, PA 23:3x PST).
// Scaffold copied from check-cat-bond-combat-matrix.mjs, pointed at the VIP sources (CB_VIP_DIR for red-first runs).
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';

const DIR = process.env.CB_VIP_DIR || 'src/vip-games/cat-bond/';
const ORDER = ['platform','gamepix-hosted','contact-fx','vfx','ward-art','catart','cute-cats','vip-icon-art','vip-icons','vip-breeds','real-kittens','data','running-cats','skills','growth','adult-art','state','cat-relationships','raising','painted-regions','scenery','world','worldmap','duo-portraits','duo-artwork','duo-signatures','duo-director','duo-summons','duo-finale','duo-premium','vip-duo-party','duo-hero','ult-vfx','magnetic-fx','skill-fx','traits','moon-fx','trait-fx','battle','battle-draw','duo-bond','ui','game','vip-befriend','vip-journal','main','i18n'];

// ---- minimal DOM (mirrors scripts/check-cat-bond.mjs) ----
const listeners = {};
const nodes = new Map();
const nop = () => {};
function classList() { const set = new Set(); return { add: c => set.add(c), remove: c => set.delete(c), toggle: (c, on) => { on ? set.add(c) : set.delete(c); }, contains: c => set.has(c) }; }
const canvasCtx = new Proxy({ createLinearGradient: () => ({ addColorStop: nop }), createRadialGradient: () => ({ addColorStop: nop }), getImageData: () => ({ data: [] }), measureText: () => ({ width: 10 }) }, { get(o, k) { return k in o ? o[k] : nop; }, set() { return true; } });
function makeEl(id) {
  const el = {
    id, tagName: 'DIV', nodeName: 'DIV', nodeType: 1, style: { setProperty: nop }, dataset: {},
    classList: classList(), children: [], childNodes: [], attributes: {}, parentNode: null, _text: '', _html: '',
    get textContent() { return this._text; }, set textContent(v) { this._text = String(v); },
    get innerHTML() { return this._html; }, set innerHTML(v) { this._html = String(v); this.children = []; },
    appendChild(c) { this.children.push(c); this.childNodes.push(c); if (c && typeof c === 'object') c.parentNode = this; return c; },
    removeChild: nop, remove: nop, insertBefore: (c) => c, prepend: nop,
    replaceChildren() { this.children = []; this.childNodes = []; },
    setAttribute(k, v) { this.attributes[k] = String(v); }, getAttribute(k) { return this.attributes[k] ?? null; },
    hasAttribute(k) { return k in this.attributes; }, removeAttribute(k) { delete this.attributes[k]; }, matches: () => false, getClientRects: () => [], contains: () => false,
    addEventListener(t, cb) { listeners[id + ':' + t] = cb; }, removeEventListener: nop,
    getContext: () => canvasCtx, getBoundingClientRect: () => ({ left: 0, top: 0, width: 1000, height: 700 }),
    querySelector: (sel) => (/canvas/i.test(sel) ? makeEl('qs-canvas') : makeEl('qs-' + sel)),
    querySelectorAll: () => [], closest: () => null, focus: nop,
    onclick: null, click() { if (typeof this.onclick === 'function') this.onclick({ target: this, preventDefault: nop, stopPropagation: nop }); },
    width: 1000, height: 700,
  };
  return el;
}
const document = {
  readyState: 'complete', documentElement: makeEl('html'), body: makeEl('body'), title: 'Cat Bond',
  getElementById(id) { if (!nodes.has(id)) nodes.set(id, makeEl(id)); return nodes.get(id); },
  querySelector(sel) { const m = /#([\w-]+)\s*$/.exec(sel || ''); return m ? this.getElementById(m[1]) : null; },
  querySelectorAll() { return []; },
  createElement(tag) { const e = makeEl('new-' + tag); e.tagName = String(tag).toUpperCase(); return e; },
  createTextNode(t) { return { nodeType: 3, nodeValue: String(t), parentNode: null }; },
  addEventListener(t, cb) { listeners['doc:' + t] = cb; }, removeEventListener: nop,
  createTreeWalker(root) { const out = []; (function visit(n) { for (const c of (n.childNodes || [])) { out.push(c); visit(c); } })(root); let i = -1; return { nextNode() { i++; return i < out.length ? out[i] : null; } }; },
};
const events = [];
const rafQueue = [];
const windowObj = {
  document,
  addEventListener(t, cb) { listeners['win:' + t] = cb; }, removeEventListener: nop,
  dispatchEvent: () => true, arcadeMetric(name, payload) { events.push({ name, payload }); },
  devicePixelRatio: 1, location: { pathname: '/vip/content/cat-bond/', search: '', hostname: 'localhost', host: 'localhost', origin: 'http://localhost', protocol: 'http:', href: 'http://localhost/vip/content/cat-bond/' },
  navigator: { language: 'en', userAgent: 'node' },
  requestAnimationFrame(fn) { rafQueue.push(fn); return rafQueue.length; }, cancelAnimationFrame: nop,
  setTimeout: (fn) => { try { fn(); } catch (e) {} return 1; }, clearTimeout: nop, setInterval: () => 1, clearInterval: nop,
  CanvasRenderingContext2D: function () {},
  Image: function () { return { width: 0, height: 0, set src(v) {}, get src() { return ''; }, onload: null, onerror: null }; },
  MutationObserver: function () { return { observe: nop, disconnect: nop }; },
  NodeFilter: { SHOW_TEXT: 4, SHOW_ELEMENT: 1 }, MorrowwishI18n: { get: () => 'en' },
  localStorage: (() => { const m = {}; return { getItem: k => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); }, removeItem: k => { delete m[k]; }, clear: () => { for (const k in m) delete m[k]; } }; })(),
  performance: { now: () => 1000 }, console,
};
windowObj.CanvasRenderingContext2D.prototype = {};
const sandbox = {
  document, console, Math, Date, JSON, Object, Array, String, Number, Boolean, Set, Map, WeakMap, Symbol, isNaN, isFinite, parseInt, parseFloat,
  requestAnimationFrame: windowObj.requestAnimationFrame, cancelAnimationFrame: nop,
  setTimeout: windowObj.setTimeout, clearTimeout: nop, setInterval: () => 1, clearInterval: nop,
  localStorage: windowObj.localStorage, navigator: windowObj.navigator, location: windowObj.location,
  performance: windowObj.performance, CanvasRenderingContext2D: windowObj.CanvasRenderingContext2D,
  MutationObserver: windowObj.MutationObserver, NodeFilter: windowObj.NodeFilter, Image: windowObj.Image,
  URLSearchParams, URL, Promise, Intl, RegExp, Error, TypeError, structuredClone, queueMicrotask, Uint8Array, Float32Array,
  fetch: () => Promise.resolve({ ok: false, json: async () => ({}), text: async () => '' }), Path2D: function () {},
};
vm.createContext(sandbox);
windowObj.window = windowObj;
const winProxy = new Proxy(windowObj, {
  set(target, key, value) { target[key] = value; try { sandbox[key] = value; } catch (e) {} return true; },
  get(target, key) { return key in target ? target[key] : sandbox[key]; },
  has(target, key) { return (key in target) || (key in sandbox); },
});
sandbox.window = winProxy; windowObj.window = winProxy;

for (const name of ORDER) {
  const src = fs.readFileSync(DIR + 'js/' + name + '.js', 'utf8');
  new vm.Script(src, { filename: name + '.js' });
  vm.runInContext(src, sandbox, { filename: name + '.js' });
}

const boot = listeners['win:DOMContentLoaded'];
assert.ok(typeof boot === 'function', 'main.js registered DOMContentLoaded');
boot();
const game = sandbox.window.__game, State = sandbox.window.State, GameData = sandbox.window.GameData, Skills = sandbox.window.Skills;
game.start();

let failed = 0;
const check = (ok, msg) => { console.log((ok ? 'ok   ' : 'FAIL ') + msg); if (!ok) failed++; };
const created = [];
const mk = document.createElement.bind(document);
document.createElement = tag => { const e = mk(tag); created.push(e); return e; };
const qs = document.querySelector.bind(document);
document.querySelector = sel => (/battle-topbar/.test(sel || '') ? document.getElementById('battle-topbar-stub') : qs(sel));
const P = sandbox.window.Battle.CaptureBattle.prototype;
function fight(cc, { species = 'doudou', team = ['tangyuan'], duo = false } = {}) {
  State.S.catchCount = cc; State.S.battlePrefs = cc ? { manualTutorialSeen: true, tutorialSeen: true, firstBattleDone: true } : {};
  State.S.firstDuoShowcasePending = duo; State.S.fish = 5;
  const cats = team.map(id => Object.assign(State.makeCat(id, { affinity: 40 }), { level: 1 }));
  State.S.cats = cats; State.S.duoRelations = { pairs: {}, active: [] };
  // Fight 1's right read gives +15 bond; the game's real first-Duo pair has a bond ≥ 20 by fight 2.
  if (cats.length > 1) sandbox.window.CatRelations.pair(cats[0], cats[1]).value = 40;
  game.startBattle(cats, GameData.speciesById(species));
  return game.battle;
}
const lowHp = b => Math.min(...b.team.map(f => f.hp));
// PA day12: fight 1's first 「！」 freezes the game until an away input. Scripted players that are not testing the lesson
// push the stick away from the frozen wild cat for that one frozen frame, then play on as before.
function tick(b) {
  const z = b._f1Freeze, me = b.me();
  if (z && me) {
    const j0 = game.joystick, d = Math.hypot(me.x - z.x, me.y - z.y) || 1;
    const K = game.keys || {}, k0 = { ...K }; for (const kk of ['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright']) K[kk] = false;
    game.joystick = { active: true, dx: (me.x - z.x) / d, dy: (me.y - z.y) / d }; b.update(1 / 60); game.joystick = j0; Object.assign(K, k0);
  }
  b.update(1 / 60);
}

// Seeded random numbers (supervisor day8: the unseeded sim flaked).
let seed = 20261223; Math.random = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
// Item 1a/1b: fight 1 has a timed strike the player can read. Two scripted players, 15 s each, from the attack step:
//   trade: stands in contact the whole time;   read: steps back to 90 px while the 「！」 shows, steps in on the ring.
function play(policy, secs = 15, rangeGap = 80) {
  const b = fight(0);
  b.coach.i = b.coach.steps.findIndex(s => s.key === 'attack');
  const me = b.me(), e = b.liveEnemies()[0], max = me.maxhp, touch = (e.r || 20) + (me.r || 20);
  let low = me.hp, opens = 0, wasOpen = false, bangs = 0, wasBang = false;
  for (let k = 0; k < 60 * secs && !b.done && !b.befriendPick; k++) {
    const bang = P.warnCue.call(b, e, me); if (bang && !wasBang) bangs++; wasBang = bang;
    const gap = policy === 'range' ? rangeGap : policy === 'read' && bang && !((e._openT || 0) > 0) ? 90 : touch;
    // day11: a read needs MY input stepping away; the read player holds the key pointing away (left) while it backs off.
    const K = game.keys = game.keys || {}; K['a'] = policy === 'read' && gap === 90;
    if (policy === 'range') { const d = Math.hypot(me.x - e.x, me.y - e.y) || 1; if (Math.abs(d - gap) > 30) { me.x = e.x - gap; me.y = e.y; } } else { me.x = e.x - gap; me.y = e.y; }
    tick(b); low = Math.min(low, lowHp(b));
    if (K['a'] && policy === 'read') K['a'] = false;
    const open = (e._openT || 0) > 0; if (open && !wasOpen) opens++; wasOpen = open;
  }
  return { low, max, lost: (max - low) / max, opens, bangs };
}
{
  const t = play('trade'), r = play('read'), g = play('range'), long = play('trade', 60);
  console.log(`  range (stands off at 80 px, never reacts) 15 s: lowest HP ${(100 * g.low / g.max).toFixed(1)}%, openings ${g.opens}`);
  check(g.lost >= 0.10 && g.opens <= 1, `standing off at range gets pounced, not rewarded: lost ${(100 * g.lost).toFixed(1)}% (≥ 10%), openings ${g.opens} (only day10's free first whiff)`);
  for (const gapR of [130, 160, 190]) { const q = play('range', 15, gapR); check(q.lost >= 0.10 && q.opens <= 1, `standing off at ${gapR} px is not safe either: lost ${(100 * q.lost).toFixed(1)}% (≥ 10%; day10's free first whiff removes one claw), openings ${q.opens}`); }
  console.log(`  trade 15 s: lowest HP ${(100 * t.low / t.max).toFixed(1)}%, 「！」 ${t.bangs}, openings ${t.opens} | read 15 s: lowest HP ${(100 * r.low / r.max).toFixed(1)}%, 「！」 ${r.bangs}, openings ${r.opens} | trade 60 s: lowest ${long.low.toFixed(1)} HP`);
  check(t.bangs >= 5 && r.bangs >= 5, `every strike winds up under the 「！」 cue first (trade ${t.bangs}, read ${r.bangs} cues in 15 s)`);
  check(t.lost >= 0.25, `doing badly costs visible HP: standing in its claws loses ${(100 * t.lost).toFixed(1)}% in 15 s (≥ 25%)`);
  check(t.opens === 1 && r.opens >= 4, `doing well opens it: stepping back on the 「！」 gives ${r.opens} openings in 15 s, trading gives ${t.opens} (only the free first whiff, day10)`);
  check(r.lost < t.lost / 2, `reading the 「！」 costs far less HP than trading (${(100 * r.lost).toFixed(1)}% vs ${(100 * t.lost).toFixed(1)}%)`);
  check(long.low >= 1, `fight 1 still cannot be lost: 60 s standing in its claws leaves ${long.low.toFixed(1)} HP (≥ 1)`);
}
// Item 1b: hitting during the opening deals +50%.
{
  const b = fight(0), e = b.liveEnemies()[0], rnd = Math.random; Math.random = () => 0.5;
  const hit = open => { e.hp = e.maxhp; e._openT = open ? 1 : 0; e.staggerT = 0; P.hurtEnemy.call(b, e, 20, e.x, e.y, false); return e.maxhp - e.hp; };
  const closed = hit(false), open = hit(true); Math.random = rnd;
  check(open / closed > 1.4 && open / closed < 1.7, `a hit in the opening deals ×${(open / closed).toFixed(2)} (+0.5 vulnerability, on top of the base bonuses) of a normal hit (${open.toFixed(1)} vs ${closed.toFixed(1)})`);
}
// Item 1c: fight 2's showcase Duo empties the Spirit bar to 8%.
{
  const b = fight(1, { team: ['tangyuan', 'doudou'], species: 'nietu', duo: true });
  check(!!b._firstDuoShowcase && b.duoReady(), `fight 2 opens as the Duo showcase (duo ${!!b.duo}, ready ${b.duoReady?.()})`);
  const e = b.liveEnemies()[0];
  b.castDuo(); b.duoCinematic?.payload?.();
  const frac = e.hp / e.maxhp;
  check(e.alive && frac <= 0.351 && frac > 0.3, `the showcase Duo takes the Spirit bar to ${(100 * frac).toFixed(1)}% (35%: a big visible drop, a short fight left)`);
}
// Day9 (scorer C RETURN c5a5e4dd item 1): fight 1 teaches attack only, and its bar outlasts 2 strikes, so the
// 「！」 → step back → gold ring loop is played at least twice. C's stranger tapped every skill and ended fight 1 in 6 s.
{
  const b = fight(0); b.coach.i = b.coach.steps.findIndex(s => s.key === 'attack');
  game.updateBattleUI();
  check(document.documentElement.classList.contains('cb-f1-attack-only'), 'fight 1: <html> has cb-f1-attack-only (skills, Ultimate button and meter hidden)');
  const css = fs.readFileSync(DIR + 'css/style.css', 'utf8');
  check(/html\.cb-f1-attack-only #mv-basic,html\.cb-f1-attack-only #mv-q,html\.cb-f1-attack-only #mv-e,html\.cb-f1-attack-only #ult-btn,html\.cb-f1-attack-only #ult-wrap\{visibility:hidden!important;pointer-events:none!important\}/.test(css), 'the CSS hides #mv-basic (毛球出击), #mv-q, #mv-e, #ult-btn and #ult-wrap (not dimmed) under that class');
  check(/html\.cb-f1-attack-only #battle-ui \.move-bar\{pointer-events:none!important\}/.test(css) && /#mv-lock,html\.cb-f1-attack-only #battle-ui \.move-bar>#mv-dodge\{pointer-events:auto!important\}/.test(css), 'fight 1: touches on the hidden cells pass through the bar to the canvas (attack); Lock and Dodge stay tappable');
  check(/vip3-day12a-20261223/.test(fs.readFileSync(DIR + 'index.html', 'utf8')), 'the cache tag is bumped to vip3-day12a');
  const me = b.me(); me.cd.q = 0; me.cd.e = 0; b.ultCd = 0;
  check(b.skillQ() === false && b.skillE() === false && b.ultimate() === false && me.cd.q === 0 && me.cd.e === 0, 'fight 1: Q, E and R (keys or buttons) do nothing; no cooldown starts');
  check(b.coach.steps.every(st => !st.hl || !/^mv-(basic|q|e)$|^ult-btn$/.test(st.hl)), `fight 1's coach points at no hidden button (${b.coach.steps.map(st => st.key + ':' + st.hl).join(', ')})`);
  b.ult = 0; b.gainUlt(100); check(b.ult === 0, `fight 1: the Ultimate meter does not charge (${b.ult})`);
  const e = b.liveEnemies()[0];
  P.hurtEnemy.call(b, e, e.maxhp * 5, e.x, e.y, false);
  check(e.alive && e.hp >= 1 && !(e._f1Strikes > 0), `a hit of 5× its whole bar before any strike leaves the bar at ${e.hp.toFixed(1)} (≥ 1)`);
  // Worst case: a player in contact whose every hit (one per 0.33 s, a fast tap rate; every frame would freeze the game in
  // hit-stop) deals 5× the whole bar. The bar may empty only after strike 2.
  b.coach.i = b.coach.steps.findIndex(s => s.key === 'finish');   // the attack step ends at the player's first hit
  let k = 0, bangs = 0, wasBang = false, strikesAtFall = -1;
  for (; k < 60 * 30 && e.alive && !b.befriendPick; k++) {
    const bang = P.warnCue.call(b, e, me); if (bang && !wasBang) bangs++; wasBang = bang;
    me.x = e.x - ((e.r || 20) + (me.r || 20)); me.y = e.y;
    tick(b);
    if (e.alive && k % 20 === 0) { const s0 = e._f1Strikes || 0; P.hurtEnemy.call(b, e, e.maxhp * 5, e.x, e.y, false); if (!e.alive) strikesAtFall = s0; }
  }
  check(strikesAtFall >= 2 && bangs >= 2, `burst play cannot end fight 1 before the wild cat strikes twice: it fell after ${strikesAtFall} strikes, ${bangs} 「！」, at ${(k / 60).toFixed(1)} s`);
  // A reader gets the loop at least twice within the first minute (opening rings before the bar empties).
  const r = play('read', 60); check(r.opens >= 2, `a player who steps back on the 「！」 sees the gold ring ${r.opens}× in fight 1 (≥ 2)`);
  const b2 = fight(1, { team: ['tangyuan', 'doudou'], species: 'nietu', duo: true }); game.updateBattleUI();
  b2.me().cd.q = 0; check(!document.documentElement.classList.contains('cb-f1-attack-only') && b2.skillQ() !== false, 'fight 2: the skills are back (class off; Q casts)');
}
// Day12 (PA, after C RETURN ea8bfecc: the stranger held attack through all 6 「！」 and never moved away): fight 1's FIRST
// 「！」 is a freeze-frame lesson. Time stops with the wild cat holding its wind-up, one line (≤ 20 Han) says to push away,
// the Move stick nub pulses away, and play resumes only on an away input. That dodge opens the gold ring and the pulsing
// line 「现在打！」. Later 「！」 do not freeze. (Day10's unconditional free whiff is now this lesson strike only.)
for (const [lang, isTouch] of [['zh', true], ['en', true], ['zh', false], ['en', false]]) {
  sandbox.window.MorrowwishI18n = { get: () => lang, set() {}, t: x => x };
  const b = fight(0); b.coach.i = b.coach.steps.findIndex(s => s.key === 'attack');
  const me = b.me(), e = b.liveEnemies()[0], touch = (e.r || 20) + (me.r || 20);
  const K = game.keys = game.keys || {}; for (const k in K) K[k] = false;   // startBattle replaces game.keys
  const pad = document.getElementById('battle-touch-joystick'), nub = makeEl('nub'); pad.querySelector = () => nub;
  game.joystick = Object.assign(game.joystick || {}, { active: false, dx: 0, dy: 0 });
  const wasTouch = game.isTouch; game.isTouch = isTouch; game.scene = 'battle';
  const card = document.getElementById('battle-coach-card');
  // (i) A stranger standing in its face holding attack, never moving: the first 「！」 freezes the game.
  let k = 0;
  for (; k < 60 * 12 && !b._f1Freeze; k++) {
    me.x = e.x - touch; me.y = e.y;
    K['j'] = true;                                       // holding attack the whole time (C's stranger)
    b.update(1 / 60); game.updateBattleUI();
  }
  const tag = `${lang} ${isTouch ? 'touch' : 'desktop'}`;
  check(!!b._f1Freeze && b._f1Freeze === e && P.warnCue.call(b, e, me), `${tag}: a stranger holding attack, never moving, reaches the first 「！」 and the game freezes (${(k / 60).toFixed(1)} s in)`);
  const t0 = b.t, cd0 = e.swipeCd, ex = e.x, ey = e.y, hp0 = me.hp, ehp0 = e.hp;
  let cueSeen = false, cueAway = false, cardOk = true, nubX = new Set();
  for (let f = 0; f < 240; f++) {                     // 4 s frozen, still holding attack, and a toward / sideways key
    K['j'] = true;
    K['d'] = f >= 60 && f < 120; K['w'] = f >= 120 && f < 180;   // toward the cat, then perpendicular: neither counts
    if (f >= 180) { game.joystick.active = true; game.joystick.dx = 0.8; game.joystick.dy = 0; }   // stick toward
    b.update(1 / 60); game.updateBattleUI();
    if (pad.classList.contains('cb-stick-back')) { cueSeen = true; const m = /translate\((-?[\d.]+)px,(-?[\d.]+)px\)/.exec(nub.style.transform || ''); if (m) { nubX.add(Math.round(+m[1])); if (+m[1] < -5) cueAway = true; } }
    if (card.hidden || card.textContent !== b._f1LessonLine) cardOk = false;
  }
  K['d'] = false; K['w'] = false; K['j'] = false; game.joystick.active = false; game.joystick.dx = 0;
  const line = b._f1LessonLine || '', han = (line.match(/[\u4e00-\u9fff]/g) || []).length;
  const want = isTouch ? (lang === 'zh' ? '往反方向推摇杆，躲开！' : 'Push the stick away to dodge!') : (lang === 'zh' ? '按方向键往反方向躲开！' : 'Press away from it to dodge!');
  check(!!b._f1Freeze && b.t === t0 && e.swipeCd === cd0 && e.x === ex && e.y === ey && me.hp === hp0 && e.hp === ehp0,
    `${tag}: 4 s of attack, a toward key, a sideways key and the stick toward the cat do not unfreeze it: time ${b.t === t0 ? 'stopped' : 'ran'}, wind-up held (${e.swipeCd?.toFixed(3)}), no HP change on either side`);
  check(line === want && (lang === 'zh' ? han <= 20 : true) && cardOk, `${tag}: the one coach card shows the lesson line the whole freeze: 「${line}」 (${han} Han, ≤ 20)`);
  check(!isTouch || (cueSeen && cueAway && nubX.size >= 3), `${tag}: while frozen the Move stick lights and its nub pulses away from the cat (${isTouch ? `lit ${cueSeen}, away ${cueAway}, ${nubX.size} nub positions` : 'desktop: no stick'})`);
  check(!(e._openT > 0) && (e._opens || 0) === 0, `${tag}: no ring opens while frozen or on a non-away input (opens ${e._opens || 0})`);
  // (ii) Bar B: the lesson line is the only instruction text on screen (#battle-hint stays hidden; no steer line).
  const steer = document.getElementById('battle-steer');
  check(!steer || steer.hidden || !steer.textContent, `${tag}: bar B holds during the freeze: the coach card is the one instruction line`);
  // (iii) The away input (stick on touch, key on desktop) resumes; the claw whiffs; the ring opens with 「现在打！」 pulsing.
  if (isTouch) { game.joystick.active = true; game.joystick.dx = -0.9; game.joystick.dy = 0; } else K['a'] = true;
  b.update(1 / 60); game.updateBattleUI();
  game.joystick.active = false; game.joystick.dx = 0; K['a'] = false;
  check(!b._f1Freeze && e._f1LessonRead, `${tag}: one away input ends the freeze`);
  let s0 = e._f1Strikes || 0, f2 = 0, ringT = null, nowLine = '', nowPulse = false, nowAlone = true;
  for (; f2 < 120 && (e._f1Strikes || 0) === s0; f2++) { me.x = e.x - touch; me.y = e.y; b.update(1 / 60); game.updateBattleUI(); }
  game.updateBattleUI();
  ringT = e._openT || 0; nowLine = b._f1LessonLine || ''; nowPulse = card.classList.contains('cb-now-pulse'); nowAlone = !card.hidden && card.textContent === nowLine;
  check((e._f1Strikes || 0) > s0 && me.hp >= hp0 - me.maxhp * 0.02 && ringT > 0.9 && (e._opens || 0) === 1, `${tag}: the lesson claw whiffs even standing in its face (HP ${hp0.toFixed(1)} → ${me.hp.toFixed(1)}) and the gold ring opens (${ringT.toFixed(2)} s)`);
  check(nowLine === (lang === 'zh' ? '现在打！' : 'Hit it now!') && nowPulse && nowAlone, `${tag}: the ring shows 「${nowLine}」 alone on the coach card, pulsing (cb-now-pulse ${nowPulse})`);
  let g = 0; for (; g < 70 && b._f1LessonLine; g++) { b.update(1 / 60); game.updateBattleUI(); }
  check(!b._f1LessonLine && !card.classList.contains('cb-now-pulse'), `${tag}: 「现在打！」 clears with the ring (${(g / 60).toFixed(2)} s)`);
  // (iv) Later 「！」 do not freeze: standing still, the next claw lands; (v) fight 1 still cannot be lost.
  s0 = e._f1Strikes || 0; const hp1 = me.hp; let froze = false, low = me.hp;
  for (let f = 0; f < 60 * 30 && !b.done && !b.befriendPick; f++) {
    me.x = e.x - touch; me.y = e.y; b.update(1 / 60); if (b._f1Freeze) froze = true; low = Math.min(low, me.hp);
    if (e.hp < e.maxhp * 0.5) e.hp = e.maxhp * 0.9;
  }
  check(!froze && (e._f1Strikes || 0) >= s0 + 3 && low < hp1, `${tag}: later 「！」 never freeze (${(e._f1Strikes || 0) - s0} more strikes; standing still they land: HP ${hp1.toFixed(1)} → low ${low.toFixed(1)})`);
  check(low >= 1 && !b.done, `${tag}: fight 1 still cannot be lost (30 s standing in its claws, low ${low.toFixed(1)} HP)`);
  game.isTouch = wasTouch;
}
sandbox.window.MorrowwishI18n = { get: () => 'en', set() {}, t: x => x };
// Supervisor day12 finding 1: a fight-1 pack of 2 wild cats froze twice (the flag was per cat). The lesson is once per battle.
{
  let b = null; for (let t = 0; t < 40 && !(b && b.liveEnemies().length >= 2); t++) b = fight(0);
  const me = b.me(), es = b.liveEnemies(); b.coach.i = b.coach.steps.findIndex(s => s.key === 'attack');
  let freezes = 0, was = false, lessons = 0;
  for (let k = 0; k < 60 * 30 && !b.done && !b.befriendPick; k++) {
    const e = es.find(x => x.alive) || es[0]; me.x = e.x - 40; me.y = e.y;
    if (b._f1Freeze && !was) freezes++; was = !!b._f1Freeze;
    tick(b); for (const x of es) if (x.hp < x.maxhp * 0.5) x.hp = x.maxhp * 0.9;
  }
  lessons = es.filter(x => x._f1LessonRead).length;
  check(es.length >= 2 && freezes === 1 && lessons === 1, `a fight-1 pack of ${es.length} wild cats freezes once in 30 s (${freezes} freeze(s), ${lessons} lesson strike(s))`);
}
// The real start: a stranger walks in from the move step (no teleport), then holds attack and never moves.
{
  const b = fight(0), me = b.me(), e = b.liveEnemies()[0]; const K = game.keys = game.keys || {}; for (const k in K) K[k] = false;
  let k = 0;
  for (; k < 60 * 20 && !b._f1Freeze; k++) {
    const d = Math.hypot(e.x - me.x, e.y - me.y) || 1, ux = (e.x - me.x) / d, uy = (e.y - me.y) / d;
    game.joystick = d > 45 ? { active: true, dx: ux, dy: uy } : { active: false, dx: 0, dy: 0 }; K['j'] = true;
    b.update(1 / 60);
  }
  game.joystick = { active: false, dx: 0, dy: 0 };
  const t0 = b.t; for (let f = 0; f < 120; f++) b.update(1 / 60);
  check(!!b._f1Freeze && b.t === t0, `walking in from the move step and holding attack, the first 「！」 freezes the game (${(k / 60).toFixed(1)} s in) and it stays frozen`);
  K['j'] = false;
}
{
  const b2 = fight(1, { team: ['tangyuan', 'doudou'], species: 'nietu', duo: true }), e2 = b2.liveEnemies()[0], me2 = b2.me();
  let froze = false; for (let k = 0; k < 60 * 10 && !b2.done; k++) { me2.x = e2.x - 40; me2.y = e2.y; b2.update(1 / 60); if (b2._f1Freeze) froze = true; }
  check(!froze && !b2.firstBattleManual, 'fight 2 never freezes (fight 1 only)');
}
// Day11 (scorer C RETURN 1dfde586 part (b)): after the free first whiff, a ring opens only on a real read (my own input
// stepping away during the wind-up, or a dodge). A masher whose hits knock the wild cat out of reach gets no ring.
{
  const b = fight(0); b.coach.i = b.coach.steps.findIndex(s => s.key === 'finish');
  const me = b.me(), e = b.liveEnemies()[0], touch = (e.r || 20) + (me.r || 20);
  const K = game.keys = game.keys || {}; for (const k in K) K[k] = false;
  let opens = 0, wasOpen = false, strikes = 0, kbOut = 0;
  for (let k = 0; k < 60 * 20 && e.alive && !b.befriendPick; k++) {
    if ((e.swipeCd || 0) > 0 && (e.swipeCd || 0) < 0.15) { me.x = e.x - (touch + 30); me.y = e.y; kbOut++; }   // knocked out of reach at the strike
    else { me.x = e.x - touch; me.y = e.y; }
    const s0 = e._f1Strikes || 0; tick(b); if ((e._f1Strikes || 0) > s0) strikes++;
    const open = (e._openT || 0) > 0; if (open && !wasOpen) opens++; wasOpen = open;
    if (e.hp < e.maxhp * 0.5) e.hp = e.maxhp * 0.9;   // keep the fight going to see several strikes
  }
  check(strikes >= 3 && kbOut > 0 && opens === 1, `a masher pushed out of reach at each strike (no input away) gets only the free first ring: ${opens} ring(s) over ${strikes} strikes`);
  const b2 = fight(0); b2.coach.i = b2.coach.steps.findIndex(s => s.key === 'finish');
  const me2 = b2.me(), e2 = b2.liveEnemies()[0], t2 = (e2.r || 20) + (me2.r || 20);
  const K2 = game.keys = game.keys || {};   // startBattle replaces game.keys
  let opens2 = 0, was2 = false, strikes2 = 0;
  for (let k = 0; k < 60 * 20 && e2.alive && !b2.befriendPick; k++) {
    const late = (e2.swipeCd || 0) > 0 && (e2.swipeCd || 0) < 0.15;
    K2['a'] = late; if (late) { me2.x = e2.x - (t2 + 30); me2.y = e2.y; } else { me2.x = e2.x - t2; me2.y = e2.y; }
    const s0 = e2._f1Strikes || 0; tick(b2); if ((e2._f1Strikes || 0) > s0) strikes2++; K2['a'] = false;
    const open = (e2._openT || 0) > 0; if (open && !was2) opens2++; was2 = open;
    if (e2.hp < e2.maxhp * 0.5) e2.hp = e2.maxhp * 0.9;
  }
  check(strikes2 >= 3 && opens2 >= strikes2 - 1, `the same moves with my own step away (key held away) open a ring on every read: ${opens2} ring(s) over ${strikes2} strikes`);
}
// Item 2: fight 4's steer line is the mood read only; fight 5's carries the Ultimate-finish 🙈 rule.
for (const [cc, lang] of [[3, 'zh'], [3, 'en'], [4, 'zh'], [4, 'en']]) {
  sandbox.window.MorrowwishI18n = { get: () => lang, set() {}, t: x => x };
  const b = fight(cc, { species: 'nietu' }); created.length = 0;
  for (let k = 0; k < 10; k++) b.update(1 / 60);
  const st = created.filter(el => el.id === 'battle-steer').pop(), html = st?.innerHTML || '';
  const text = html.replace(/<[^>]+>/g, '');
  if (cc === 3) check(!!st && /险险躲开|Close dodge/.test(text) && !/必杀|Ult|满|full/.test(text), `${lang} fight 4: the steer line is the mood read only (${text})`);
  else check(!!st && /必杀收尾|Ult finish/.test(text), `${lang} fight 5: the steer line adds the Ultimate-finish 🙈 rule (${text})`);
}
// Day9 non-deciding (C's stranger #1 read 「變強、慢慢成為彼此…」): the zh title text is simplified only.
{
  const html = fs.readFileSync(DIR + 'index.html', 'utf8'), m = html.match(/<p>每只小猫[^<]*<\/p>/);
  const trad = /[變強為處貓戰鬥獎勵詳設體個們這會讓與還國門開關時說話]/;
  check(!!m && /变强，慢慢成为彼此/.test(m[0]) && !trad.test(m[0]), `the zh title line is simplified only (${m && m[0]})`);
}
console.log(failed ? `FAIL: ${failed} check(s)` : 'All VIP fight-feel checks passed');
process.exit(failed ? 1 : 0);
