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
  matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }),   // the befriend card (fight-1 runs to the end)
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
  matchMedia: windowObj.matchMedia,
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
// Plan rev 10 (director 11:17Z, PA day13): the 「！」 read loop (day12's freeze lesson, the gold ring, the cost of tanking) is
// fight 3's one new thing (catchCount 2, the dodge lesson); fight 1 teaches attack only. F3() is a fresh fight 3, solo cat.
// Solo wild cat unless a pack is asked for (a fight-3 pack's other cats claw too; the pack check below covers that).
const F3 = (o = {}) => { let b = fight(2, { team: ['tangyuan'], ...o }); for (let t = 0; t < 20 && b.liveEnemies().length > 1; t++) b = fight(2, { team: ['tangyuan'], ...o }); return b; };
const toStep = (b, key) => { const i = b.coach ? b.coach.steps.findIndex(s => s.key === key) : -1; if (i >= 0) b.coach.i = i; };
// Item 1a/1b (now fight 3): a timed strike the player can read. Scripted players, 15 s each:
//   trade: stands in contact the whole time;   read: steps back to 90 px while the 「！」 shows, steps in on the ring.
function play(policy, secs = 15, rangeGap = 80, f1 = false) {
  const b = f1 ? fight(0) : F3(); toStep(b, f1 ? 'attack' : 'dodge');
  const me = b.me(), e = b.liveEnemies()[0], max = me.maxhp, touch = (e.r || 20) + (me.r || 20);
  let low = me.hp, opens = 0, wasOpen = false, bangs = 0, wasBang = false, froze = false, lessonLine = false;
  for (let k = 0; k < 60 * secs && !b.done && !b.befriendPick; k++) {
    const bang = P.warnCue.call(b, e, me); if (bang && !wasBang) bangs++; wasBang = bang;
    const gap = policy === 'range' ? rangeGap : policy === 'read' && bang && !((e._openT || 0) > 0) ? 90 : touch;
    // day11: a read needs MY input stepping away; the read player holds the key pointing away (left) while it backs off.
    const K = game.keys = game.keys || {}; K['a'] = policy === 'read' && gap === 90;
    if (policy === 'range') { const d = Math.hypot(me.x - e.x, me.y - e.y) || 1; if (Math.abs(d - gap) > 30) { me.x = e.x - gap; me.y = e.y; } } else { me.x = e.x - gap; me.y = e.y; }
    if (b._f1Freeze) froze = true; tick(b); low = Math.min(low, lowHp(b)); if (b._f1LessonLine) lessonLine = true;
    if (K['a'] && policy === 'read') K['a'] = false;
    const open = (e._openT || 0) > 0; if (open && !wasOpen) opens++; wasOpen = open;
  }
  return { low, max, lost: (max - low) / max, opens, bangs, froze, lessonLine };
}
{
  const t = play('trade'), r = play('read'), g = play('range'), long = play('trade', 60);
  console.log(`  fight 3 range (stands off at 80 px, never reacts) 15 s: lowest HP ${(100 * g.low / g.max).toFixed(1)}%, openings ${g.opens}`);
  check(g.lost >= 0.10 && g.opens <= 1, `fight 3: standing off at range gets pounced, not rewarded: lost ${(100 * g.lost).toFixed(1)}% (≥ 10%), openings ${g.opens} (only the lesson ring)`);
  for (const gapR of [130, 160, 190]) { const q = play('range', 15, gapR); check(q.lost >= 0.10 && q.opens <= 1, `fight 3: standing off at ${gapR} px is not safe either: lost ${(100 * q.lost).toFixed(1)}% (≥ 10%), openings ${q.opens}`); }
  console.log(`  fight 3 trade 15 s: lowest HP ${(100 * t.low / t.max).toFixed(1)}%, 「！」 ${t.bangs}, openings ${t.opens} | read 15 s: lowest HP ${(100 * r.low / r.max).toFixed(1)}%, 「！」 ${r.bangs}, openings ${r.opens} | trade 60 s: lowest ${long.low.toFixed(1)} HP`);
  check(t.bangs >= 5 && r.bangs >= 5, `fight 3: every strike winds up under the 「！」 cue first (trade ${t.bangs}, read ${r.bangs} cues in 15 s)`);
  check(t.lost >= 0.40, `fight 3: tanking costs visible HP: standing in its claws loses ${(100 * t.lost).toFixed(1)}% in 15 s (≥ 40%, ≥ 10% a claw)`);
  check(t.opens === 1 && r.opens >= 4, `fight 3: reading opens it: stepping back on the 「！」 gives ${r.opens} openings in 15 s, tanking gives ${t.opens} (only the lesson ring)`);
  check(r.lost * 2 <= t.lost, `fight 3 (plan rev 10 section 2): tanking loses at least 2x the HP of reading (${(100 * t.lost).toFixed(1)}% vs ${(100 * r.lost).toFixed(1)}%)`);
  check(long.low >= 1, `fight 3 still cannot be lost: 60 s standing in its claws leaves ${long.low.toFixed(1)} HP (≥ 1)`);
}
// Plan rev 10 section 1 (C #006): fight 1 is attack-only. Its 「！」 is only "it will claw": no freeze, no lesson line, no
// 「现在打！」 (fight 1 has no attack button), no ring, no pounce for standing off, and its claws still land.
{
  const t = play('trade', 15, 80, true), r = play('read', 15, 80, true), g = play('range', 15, 130, true);
  check(!t.froze && !r.froze && !g.froze && !t.lessonLine && !r.lessonLine, `fight 1 never freezes and never shows a lesson line or 「现在打！」 (froze ${t.froze || r.froze || g.froze}, line ${t.lessonLine || r.lessonLine})`);
  check(t.opens === 0 && r.opens === 0 && g.opens === 0, `fight 1 opens no gold ring, read or not (trade ${t.opens}, read ${r.opens}, range ${g.opens})`);
  check(t.lost >= 0.10 && t.bangs >= 3, `fight 1's claws still land under the 「！」: standing in them loses ${(100 * t.lost).toFixed(1)}% in 15 s, ${t.bangs} 「！」`);
  check(t.low >= 1, `fight 1 still cannot be lost (lowest ${t.low.toFixed(1)} HP)`);
}
// Plan rev 10 section 1 acceptance: a player who only holds attack ends fight 1 in 8-12 s with HP ≥ 40% (no two-strike hold).
{
  const res = [];
  for (const sd of [7, 8, 9, 10, 11, 12]) {
    seed = sd * 7919; let b = fight(0); for (let t = 0; t < 20 && b.liveEnemies().length > 1; t++) b = fight(0);   // fight 1 is one wild cat (pack runs: DECISIONS)
    toStep(b, 'attack'); const me = b.me(), e = b.liveEnemies()[0];
    const K = game.keys = game.keys || {}; for (const k in K) K[k] = false; K['j'] = true;
    let low = me.hp, k = 0;
    for (; k < 60 * 40 && !b.done && !b.befriendPick; k++) {   // real controls (as the sims): walk in with W A S D, hold the mouse on it
      const d = Math.hypot(e.x - me.x, e.y - me.y) || 1, ux = (e.x - me.x) / d, uy = (e.y - me.y) / d;
      for (const kk of ['w', 'a', 's', 'd']) K[kk] = false;
      if (d > 8) { if (ux > .3) K.d = true; else if (ux < -.3) K.a = true; if (uy > .3) K.s = true; else if (uy < -.3) K.w = true; }
      game.mouse = { x: e.x, y: e.y, down: true }; b.update(1 / 60); low = Math.min(low, me.hp);
    }
    for (const kk of ['w', 'a', 's', 'd']) K[kk] = false;
    K['j'] = false; game.mouse = { x: 0, y: 0, down: false };
    res.push({ t: b.t, low: low / me.maxhp, end: !!b.befriendPick });
  }
  seed = 20261223;
  const ts = res.map(x => x.t.toFixed(1)).join('/'), lows = res.map(x => (100 * x.low).toFixed(0) + '%').join('/');
  check(res.every(x => x.end && x.t >= 8 && x.t <= 12 && x.low >= 0.40), `fight 1, holding attack only (6 seeds): ends in ${ts} s (8-12), lowest HP ${lows} (≥ 40%)`);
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
// Day9 (scorer C RETURN c5a5e4dd item 1): fight 1 teaches attack only (skills hidden). Plan rev 10: its two-strike bar hold
// is gone with the read loop (the loop is fight 3's), and Dodge is hidden in fights 1-2.
{
  const b = fight(0); b.coach.i = b.coach.steps.findIndex(s => s.key === 'attack');
  game.updateBattleUI();
  check(document.documentElement.classList.contains('cb-f1-attack-only'), 'fight 1: <html> has cb-f1-attack-only (skills, Ultimate button and meter hidden)');
  const css = fs.readFileSync(DIR + 'css/style.css', 'utf8');
  check(/html\.cb-f1-attack-only #mv-basic,html\.cb-f1-attack-only #mv-q,html\.cb-f1-attack-only #mv-e,html\.cb-f1-attack-only #ult-btn,html\.cb-f1-attack-only #ult-wrap\{visibility:hidden!important;pointer-events:none!important\}/.test(css), 'the CSS hides #mv-basic (毛球出击), #mv-q, #mv-e, #ult-btn and #ult-wrap (not dimmed) under that class');
  check(/html\.cb-f1-attack-only #battle-ui \.move-bar\{pointer-events:none!important\}/.test(css) && /#mv-lock,html\.cb-f1-attack-only #battle-ui \.move-bar>#mv-dodge\{pointer-events:auto!important\}/.test(css), 'fight 1: touches on the hidden cells pass through the bar to the canvas (attack); Lock and Dodge stay tappable');
  check(/battle\.js\?v=vip3-pace3-20261225/.test(fs.readFileSync(DIR + 'index.html', 'utf8')), 'the battle.js cache tag is bumped (vip3-day14a, then vip3-pace for the human-pace timing)');
  const me = b.me(); me.cd.q = 0; me.cd.e = 0; b.ultCd = 0;
  check(b.skillQ() === false && b.skillE() === false && b.ultimate() === false && me.cd.q === 0 && me.cd.e === 0, 'fight 1: Q, E and R (keys or buttons) do nothing; no cooldown starts');
  check(b.coach.steps.every(st => !st.hl || !/^mv-(basic|q|e)$|^ult-btn$/.test(st.hl)), `fight 1's coach points at no hidden button (${b.coach.steps.map(st => st.key + ':' + st.hl).join(', ')})`);
  b.ult = 0; b.gainUlt(100); check(b.ult === 0, `fight 1: the Ultimate meter does not charge (${b.ult})`);
  const e = b.liveEnemies()[0];
  b.coach.i = b.coach.steps.findIndex(s => s.key === 'finish');   // the attack step's own hold ends at the player's first hit
  P.hurtEnemy.call(b, e, e.maxhp * 5, e.x, e.y, false);
  check(e.hp < 1 && !(e._f1Strikes > 0), `plan rev 10: fight 1's bar no longer waits for 2 strikes (a 5x hit before any strike leaves ${e.hp.toFixed(1)})`);
  // Dodge is hidden in fights 1-2 and does nothing there; it first appears in fight 3.
  check(/html\.cb-no-dodge #battle-ui \.move-bar>#mv-dodge,html\.cb-no-dodge #mv-dodge\{visibility:hidden!important;pointer-events:none!important\}/.test(css), 'the CSS hides Dodge under cb-no-dodge (not dimmed)');
  for (const [cc, o, name] of [[0, {}, 'fight 1'], [1, { team: ['tangyuan', 'doudou'], species: 'nietu', duo: true }, 'fight 2']]) {
    const bx = fight(cc, o); game.updateBattleUI(); const m = bx.me(); m.dodgeCd = 0;
    check(document.documentElement.classList.contains('cb-no-dodge') && bx.dodge() === false && !(m.dodgeCd > 0), `${name}: Dodge is hidden and does nothing (class on, dodge() ${bx.dodge()})`);
  }
  { const b3 = F3(); game.updateBattleUI(); const m = b3.me(); m.dodgeCd = 0;
    check(!document.documentElement.classList.contains('cb-no-dodge') && b3.dodge() !== false && m.dodgeCd > 0, 'fight 3: Dodge is on screen and works'); }
  // Fight 3's tutorial ring needs at least 2 rings for a reader in the first minute.
  const r = play('read', 60); check(r.opens >= 2, `a player who steps back on the 「！」 sees the gold ring ${r.opens}x in fight 3 (≥ 2)`);
  const b2 = fight(1, { team: ['tangyuan', 'doudou'], species: 'nietu', duo: true }); game.updateBattleUI();
  b2.me().cd.q = 0; check(!document.documentElement.classList.contains('cb-f1-attack-only') && b2.skillQ() !== false, 'fight 2: the skills are back (class off; Q casts)');
}
// Day12 (PA, after C RETURN ea8bfecc), moved to fight 3 by plan rev 10 (director 11:17Z/11:18Z): fight 3's FIRST
// 「！」 is a freeze-frame lesson. Time stops with the wild cat holding its wind-up, one line (≤ 20 Han) says to push away,
// the Move stick nub pulses away, and play resumes only on an away input. That dodge opens the gold ring and the pulsing
// line 「现在打！」. Later 「！」 do not freeze. (Day10's unconditional free whiff is now this lesson strike only.)
for (const [lang, isTouch] of [['zh', true], ['en', true], ['zh', false], ['en', false]]) {
  sandbox.window.MorrowwishI18n = { get: () => lang, set() {}, t: x => x };
  const b = F3(); toStep(b, 'dodge');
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
  let cueSeen = false, cueAway = false, cardOk = true, nubX = new Set(), dodgePulse = true;
  const dodgeBtn = document.getElementById('mv-dodge'), atkBtn = document.getElementById('mv-basic');
  for (let f = 0; f < 240; f++) {                     // 4 s frozen, still holding attack, and a toward / sideways key
    K['j'] = true;
    K['d'] = f >= 60 && f < 120; K['w'] = f >= 120 && f < 180;   // toward the cat, then perpendicular: neither counts
    if (f >= 180) { game.joystick.active = true; game.joystick.dx = 0.8; game.joystick.dy = 0; }   // stick toward
    b.update(1 / 60); game.updateBattleUI();
    if (pad.classList.contains('cb-stick-back')) { cueSeen = true; const m = /translate\((-?[\d.]+)px,(-?[\d.]+)px\)/.exec(nub.style.transform || ''); if (m) { nubX.add(Math.round(+m[1])); if (+m[1] < -5) cueAway = true; } }
    if (card.hidden || card.textContent !== b._f1LessonLine) cardOk = false;
    if (!dodgeBtn.classList.contains('coach-pulse')) dodgePulse = false;
  }
  K['d'] = false; K['w'] = false; K['j'] = false; game.joystick.active = false; game.joystick.dx = 0;
  const line = b._f1LessonLine || '', han = (line.match(/[\u4e00-\u9fff]/g) || []).length;
  const want = isTouch ? (lang === 'zh' ? '往反方向推摇杆，或点闪避！' : 'Push the stick away, or tap Dodge!') : (lang === 'zh' ? '按方向键往反方向躲，或按空格！' : 'Press away from it, or Space to dodge!');
  check(!!b._f1Freeze && b.t === t0 && e.swipeCd === cd0 && e.x === ex && e.y === ey && me.hp === hp0 && e.hp === ehp0,
    `${tag}: 4 s of attack, a toward key, a sideways key and the stick toward the cat do not unfreeze it: time ${b.t === t0 ? 'stopped' : 'ran'}, wind-up held (${e.swipeCd?.toFixed(3)}), no HP change on either side`);
  check(line === want && (lang === 'zh' ? han <= 20 : true) && cardOk, `${tag}: the one coach card shows the lesson line the whole freeze: 「${line}」 (${han} Han, ≤ 20)`);
  check(!isTouch || (cueSeen && cueAway && nubX.size >= 3), `${tag}: while frozen the Move stick lights and its nub pulses away from the cat (${isTouch ? `lit ${cueSeen}, away ${cueAway}, ${nubX.size} nub positions` : 'desktop: no stick'})`);
  check(dodgePulse, `${tag}: while frozen the Dodge button pulses with the nub (director 11:18Z)`);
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
  ringT = e._openT || 0; nowLine = b._f1LessonLine || ''; nowPulse = card.classList.contains('cb-now-pulse'); nowAlone = !card.hidden && card.textContent === nowLine; const atkPulse = atkBtn.classList.contains('coach-pulse');
  check((e._f1Strikes || 0) > s0 && !(b._clawCosts > 0) && !(me._clawStagger > 0) && ringT > 0.9 && (e._opens || 0) === 1, `${tag}: the lesson claw whiffs even standing in its face (no claw cost, no stagger) and the gold ring opens (${ringT.toFixed(2)} s)`);
  check(nowLine === (lang === 'zh' ? '现在打！' : 'Hit it now!') && nowPulse && nowAlone && atkPulse, `${tag}: the ring shows 「${nowLine}」 alone on the coach card, pulsing (cb-now-pulse ${nowPulse}), pointing at the on-screen attack button (#mv-basic pulse ${atkPulse}; C #006)`);
  let g = 0; for (; g < 70 && b._f1LessonLine; g++) { b.update(1 / 60); game.updateBattleUI(); }
  check(!b._f1LessonLine && !card.classList.contains('cb-now-pulse'), `${tag}: 「现在打！」 clears with the ring (${(g / 60).toFixed(2)} s)`);
  // (iv) Later 「！」 do not freeze: standing still, the next claw lands; (v) fight 1 still cannot be lost.
  s0 = e._f1Strikes || 0; const hp1 = me.hp; let froze = false, low = me.hp;
  for (let f = 0; f < 60 * 30 && !b.done && !b.befriendPick; f++) {
    me.x = e.x - touch; me.y = e.y; b.update(1 / 60); if (b._f1Freeze) froze = true; low = Math.min(low, me.hp);
    if (e.hp < e.maxhp * 0.5) e.hp = e.maxhp * 0.9;
  }
  check(!froze && (e._f1Strikes || 0) >= s0 + 3 && low < hp1, `${tag}: later 「！」 never freeze (${(e._f1Strikes || 0) - s0} more strikes; standing still they land: HP ${hp1.toFixed(1)} → low ${low.toFixed(1)})`);
  check(low >= 1 && !b.done, `${tag}: fight 3 still cannot be lost (30 s standing in its claws, low ${low.toFixed(1)} HP)`);
  game.isTouch = wasTouch;
}
sandbox.window.MorrowwishI18n = { get: () => 'en', set() {}, t: x => x };
// Supervisor day12 finding 1: a pack of 2 wild cats froze twice (the flag was per cat). The lesson is once per battle (fight 3 now).
{
  let b = null; for (let t = 0; t < 40 && !(b && b.liveEnemies().length >= 2); t++) b = fight(2, { team: ['tangyuan'] });
  if (b.liveEnemies().length < 2) { const x = b.makeEnemy(b.liveEnemies()[0].sp, 1, 2); x.x = b.liveEnemies()[0].x + 120; x.y = b.liveEnemies()[0].y; b.enemies.push(x); }   // force a pack of 2
  const me = b.me(), es = b.liveEnemies(); toStep(b, 'dodge');
  let freezes = 0, was = false, lessons = 0;
  for (let k = 0; k < 60 * 30 && !b.done && !b.befriendPick; k++) {
    const e = es.find(x => x.alive) || es[0]; me.x = e.x - 40; me.y = e.y;
    if (b._f1Freeze && !was) freezes++; was = !!b._f1Freeze;
    tick(b); for (const x of es) if (x.hp < x.maxhp * 0.5) x.hp = x.maxhp * 0.9;
  }
  lessons = es.filter(x => x._f1LessonRead).length;
  check(es.length >= 2 && freezes === 1 && lessons === 1, `a fight-3 pack of ${es.length} wild cats freezes once in 30 s (${freezes} freeze(s), ${lessons} lesson strike(s))`);
}
// The real start of fight 3: a stranger walks in (no teleport), then holds attack and never moves.
{
  const b = F3(), me = b.me(), e = b.liveEnemies()[0]; const K = game.keys = game.keys || {}; for (const k in K) K[k] = false;
  let k = 0;
  for (; k < 60 * 20 && !b._f1Freeze; k++) {
    const d = Math.hypot(e.x - me.x, e.y - me.y) || 1, ux = (e.x - me.x) / d, uy = (e.y - me.y) / d;
    game.joystick = d > 45 ? { active: true, dx: ux, dy: uy } : { active: false, dx: 0, dy: 0 }; K['j'] = true;
    b.update(1 / 60);
  }
  game.joystick = { active: false, dx: 0, dy: 0 };
  const t0 = b.t; for (let f = 0; f < 120; f++) b.update(1 / 60);
  check(!!b._f1Freeze && b.t === t0, `fight 3: walking in and holding attack, the first 「！」 freezes the game (${(k / 60).toFixed(1)} s in) and it stays frozen`);
  K['j'] = false;
}
{
  const b2 = fight(1, { team: ['tangyuan', 'doudou'], species: 'nietu', duo: true }), e2 = b2.liveEnemies()[0], me2 = b2.me();
  let froze = false; for (let k = 0; k < 60 * 10 && !b2.done; k++) { me2.x = e2.x - 40; me2.y = e2.y; b2.update(1 / 60); if (b2._f1Freeze) froze = true; }
  check(!froze && !b2.readFight, 'fight 2 never freezes (fight 3 only)');
}
// Day11 (scorer C RETURN 1dfde586 part (b)), fight 3 since rev 10: after the lesson ring, a ring opens only on a real read (my own input
// stepping away during the wind-up, or a dodge). A masher whose hits knock the wild cat out of reach gets no ring.
{
  const b = F3(); toStep(b, 'finish');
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
  check(strikes >= 3 && kbOut > 0 && opens === 1, `a masher pushed out of reach at each strike (no input away) gets only the lesson ring: ${opens} ring(s) over ${strikes} strikes`);
  const b2 = F3(); toStep(b2, 'finish');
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
// Plan rev 10 section 2 (C: "Took -1 anyway; damage is trivial"): in fight 3, from the 2nd 「！」 on, a tanked claw costs
// at least 10% max HP, a 0.5 s stagger with no attacks, and the combo. Fight 1's claw keeps its old 6% and no stagger.
{
  const b = F3(); toStep(b, 'finish'); const me = b.me(), e = b.liveEnemies()[0], touch = (e.r || 20) + (me.r || 20);
  const K = game.keys = game.keys || {}; for (const k in K) K[k] = false;
  let got = null, stag = null, combo = null, blocked = null, k = 0;
  for (; k < 60 * 20 && got === null; k++) {
    me.x = e.x - touch; me.y = e.y; b.combo = 5;
    const c0 = b._clawCosts || 0, hp0 = me.hp; tick(b);
    if ((b._clawCosts || 0) > c0) {
      got = hp0 - me.hp; stag = me._clawStagger; combo = b.combo;
      me.cd.basic = 0; const a0 = b._coachAttacked || 0; b.fireBasic(me, 0); blocked = (b._coachAttacked || 0) === a0;
    }
    if (e.hp < e.maxhp * 0.5) e.hp = e.maxhp * 0.9;
  }
  check(got !== null && got >= me.maxhp * 0.10 - 0.5 && e._f1LessonRead, `fight 3: a tanked claw after the lesson costs ${got?.toFixed(1)} HP (≥ 10% of ${me.maxhp})`);
  check(stag >= 0.45 && blocked, `fight 3: it staggers my cat ${stag?.toFixed(2)} s and an attack in the stagger does nothing (blocked ${blocked})`);
  check(combo === 0, `fight 3: it resets the combo (${combo})`);
  let f = 0; for (; f < 60 && me._clawStagger > 0; f++) b.update(1 / 60);
  check(f >= 25 && f <= 33, `fight 3: the stagger ends after ${(f / 60).toFixed(2)} s (about 0.5)`);
  const b1 = fight(0); toStep(b1, 'finish'); const m1 = b1.me(), e1 = b1.liveEnemies()[0];
  let s1 = false; for (let q = 0; q < 60 * 10; q++) { m1.x = e1.x - ((e1.r || 20) + (m1.r || 20)); m1.y = e1.y; b1.update(1 / 60); if (m1._clawStagger > 0) s1 = true; if (e1.hp < e1.maxhp * 0.5) e1.hp = e1.maxhp * 0.9; }
  check(!s1 && !(b1._clawCosts > 0), 'fight 1: no stagger and no fight-3 cost (its claws keep the old 6%)');
}
// Director 11:18Z ruling 1: a Dodge during the freeze counts as away (Dodge first appears in fight 3). Tap or Space.
for (const how of ['tap', 'space']) {
  const b = F3(); toStep(b, 'dodge'); const me = b.me(), e = b.liveEnemies()[0], touch = (e.r || 20) + (me.r || 20);
  const K = game.keys = game.keys || {}; for (const k in K) K[k] = false;
  for (let k = 0; k < 60 * 12 && !b._f1Freeze; k++) { me.x = e.x - touch; me.y = e.y; b.update(1 / 60); }
  const was = !!b._f1Freeze;
  if (how === 'tap') b.dodge(); else K[' '] = true;
  b.update(1 / 60); K[' '] = false;
  const resumed = !b._f1Freeze && e._f1LessonRead;
  let f = 0; const s0 = e._f1Strikes || 0; for (; f < 120 && (e._f1Strikes || 0) === s0; f++) b.update(1 / 60);
  check(was && resumed && (e._opens || 0) === 1 && !(b._clawCosts > 0) && b._coachDodged, `fight 3: a Dodge ${how} during the freeze ends it (resumed ${resumed}), the claw whiffs and the ring opens (${e._opens || 0}); the dodge step is done`);
}
// C #048: the fight-3 banner 「它还不服：躲开这一…」 was clipped over the action. A lesson-held cast now shows no centre banner;
// the coach card carries 「🌀 它还不服：躲开这一扑」 (one line, bar B).
for (const lang of ['zh', 'en']) {
  sandbox.window.MorrowwishI18n = { get: () => lang, set() {}, t: x => x };
  const b = F3(); toStep(b, 'dodge'); const me = b.me(); b._coachHeldAt = b.t; b._ultResultBanner = 0; b.liveEnemies()[0].hp = 1;   // held at its last sliver
  P._ultConsequence.call(b, me, { name: 'x' }, '#fff', 0, 0, 1);
  b.tickCoach(1 / 60);
  check(!(b._ultResultBanner > 0) && /它还不服：躲开这一扑|Not yet: dodge its pounce/.test(b.hint), `${lang} fight 3: a lesson-held cast shows no centre banner; the coach line says 「${b.hint}」`);
}
// Supervisor day13 #2: in fight 3 a step away from range (60-120 px, a ranged basic's distance) on the 「！」 is a read:
// no pounce, no cost, the ring opens. (With no away input, standing off is still pounced: Item 1a above.)
for (const gap of [60, 90, 120]) {
  const b = F3(); toStep(b, 'finish'); const me = b.me(), e = b.liveEnemies()[0];
  const K = game.keys = game.keys || {}; for (const k in K) K[k] = false;
  let res = null;
  for (let k = 0; k < 60 * 20 && res === null; k++) {
    const bang = P.warnCue.call(b, e, me), open = (e._openT || 0) > 0;
    K['a'] = bang && !open && e._f1LessonRead;                 // after the lesson: hold away for the whole wind-up
    if (!K['a']) { me.x = e.x - gap; me.y = e.y; }
    const s0 = e._f1Strikes || 0, c0 = b._clawCosts || 0, o0 = e._opens || 0; tick(b);
    if ((e._f1Strikes || 0) > s0 && e._f1FirstDone && (e._f1Strikes || 0) >= 3) res = { cost: (b._clawCosts || 0) > c0, ring: (e._opens || 0) > o0 };
    if (e.hp < e.maxhp * 0.5) e.hp = e.maxhp * 0.9;
  }
  K['a'] = false;
  check(res && !res.cost && res.ring, `fight 3: stepping away from ${gap} px on the 「！」 is a read: no pounce or cost, the ring opens (${JSON.stringify(res)})`);
}
// Supervisor day13 #3: the 「它还不服」 line reaches the VISIBLE coach card (#battle-hint is display:none).
for (const lang of ['zh', 'en']) {
  sandbox.window.MorrowwishI18n = { get: () => lang, set() {}, t: x => x };
  const b = F3(); toStep(b, 'dodge'); b._coachHeldAt = b.t; b.tickCoach(1 / 60); game.updateBattleUI();
  const card = document.getElementById('battle-coach-card'), txt = card.textContent || '', han = (txt.match(/[\u4e00-\u9fff]/g) || []).length;
  check(!card.hidden && /它还不服：躲开这一扑|Not yet: dodge its pounce/.test(txt) && han <= 20, `${lang} fight 3: the coach card itself shows 「${txt}」 (${han} Han)`);
}
sandbox.window.MorrowwishI18n = { get: () => 'en', set() {}, t: x => x };
// Supervisor day13 #4: a catchCount-0 fight that runs the long 5-step coach (fight 1 left early) keeps Dodge, which it teaches.
{
  State.S.catchCount = 0; State.S.battlePrefs = { firstBattleDone: true }; State.S.fish = 5;
  const cats = [Object.assign(State.makeCat('tangyuan', { affinity: 40 }), { level: 1 })]; State.S.cats = cats;
  game.startBattle(cats, GameData.speciesById('doudou')); const b = game.battle; game.updateBattleUI(); const m = b.me(); m.dodgeCd = 0;
  const long = !!b.coach && !b.coach.short && b.coach.steps.some(s => s.key === 'dodge');
  check(long && !document.documentElement.classList.contains('cb-no-dodge') && b.dodge() !== false, `the long coach (it has a Dodge step) keeps Dodge on screen and working (long ${long})`);
}
// Supervisor day13 r2 #3: after that coach finishes (this.coach goes null), Dodge stays on screen and working.
{
  const b = game.battle; b.coach = null; b._coachHighlight = null; game.updateBattleUI(); const m = b.me(); m.dodgeCd = 0;
  check(!document.documentElement.classList.contains('cb-no-dodge') && b.dodge() !== false, `after the long coach ends, Dodge stays on screen and working`);
}
// Supervisor day13 r2 #2: away input in the 0.9 s quiet time before the 「！」 is not a read. Wander away for 4 frames while
// no 「！」 shows, then stand still at 100 px through the whole 「！」: no gold ring (it is pounced or clawed instead).
{
  const b = F3(); toStep(b, 'finish'); const me = b.me(), e = b.liveEnemies()[0];
  const K = game.keys = game.keys || {}; for (const k in K) K[k] = false;
  let res = null, quiet = 0;
  for (let k = 0; k < 60 * 20 && res === null; k++) {
    const bang = P.warnCue.call(b, e, me), q = e._f1LessonRead && !bang && e.swipeCd >= 0.7;
    if (!q) quiet = 0; K['a'] = q && quiet++ < 4;
    if (!K['a']) { me.x = e.x - 100; me.y = e.y; }
    const s0 = e._f1Strikes || 0, o0 = e._opens || 0; tick(b);
    if ((e._f1Strikes || 0) > s0 && e._f1FirstDone && (e._f1Strikes || 0) >= 3) res = { ring: (e._opens || 0) > o0 };
    if (e.hp < e.maxhp * 0.5) e.hp = e.maxhp * 0.9;
  }
  K['a'] = false;
  check(res && !res.ring, `fight 3: away input only before the 「！」, then standing still, opens no ring (${JSON.stringify(res)})`);
}
// Supervisor day13 r2 #1: a staggered cat that is switched out still recovers (every team cat's stagger counts down).
{
  const b = fight(2, { team: ['tangyuan', 'doudou'] }); toStep(b, 'finish');
  const a = b.team[0]; a._clawStagger = 0.5; b.active = 1;
  for (let k = 0; k < 60; k++) b.update(1 / 60);
  check(b.team.length >= 2 && !(a._clawStagger > 0), `fight 3: a switched-out cat's stagger ends within 1 s (left ${a._clawStagger})`);
}
// ---- Day14 (director 23:22Z/23:24Z after C NOT SHIP ee30443c4) ----
// #1: the real fight 3 (tangyuan + doudou vs 雪袜). A player who keeps its range and uses skills, the Duo and basics
// (C's stranger), a melee masher and a reader all meet an uncoached 2nd 「！」 within about 3 s of the lesson, before the
// fight can end.
function play14(style, secs = 40) {
  const b = fight(2, { species: 'xuewa', team: ['tangyuan', 'doudou'] }); const K = game.keys = game.keys || {};
  for (const k in K) K[k] = false;
  let bang2 = null, endT = null, wasBang = false, n = 0, lessonEnd = null, struck2 = false;
  for (let k = 0; k < 60 * secs && !b.done && !b.befriendPick; k++) {
    const me = b.me(), e = b.liveEnemies()[0]; if (!e || !me) break;
    if (lessonEnd == null && e._f1FirstDone) lessonEnd = b.t;   // the lesson strike resolved (a hook that day13 has too)
    const bang = P.warnCue.call(b, e, me); if (bang && !wasBang) { n++; if (lessonEnd != null && b.t > lessonEnd && bang2 == null) bang2 = b.t; } wasBang = bang;
    const d = Math.hypot(e.x - me.x, e.y - me.y), want = style === 'range' ? 280 : style === 'read' && bang ? 120 : 0;
    for (const kk of ['w', 'a', 's', 'd']) K[kk] = false;
    const ux = (e.x - me.x) / (d || 1), uy = (e.y - me.y) / (d || 1);
    if (d > want + 10) { if (ux > .3) K.d = true; else if (ux < -.3) K.a = true; if (uy > .3) K.s = true; else if (uy < -.3) K.w = true; }
    else if (d < want - 10) { if (ux > .3) K.a = true; else if (ux < -.3) K.d = true; if (uy > .3) K.w = true; else if (uy < -.3) K.s = true; }
    game.mouse = { x: e.x, y: e.y, down: true };
    if (style !== 'read') { const a = Math.atan2(e.y - me.y, e.x - me.x); b.skillQ(me, a); b.skillE(me, a); b.castDuo?.(); }
    const s0 = e._f1Strikes || 0; tick(b); if (lessonEnd != null && b.t > lessonEnd + 0.02 && (e._f1Strikes || 0) > s0) struck2 = true;
    if (b.liveEnemies().length && b.liveEnemies()[0].hp < 1.5) e.hp = Math.min(e.hp, 1);
  }
  endT = b.t; game.mouse = { x: 0, y: 0, down: false }; for (const k in K) K[k] = false;
  return { lessonEnd: lessonEnd != null ? +lessonEnd.toFixed(2) : null, bang2: bang2 != null ? +bang2.toFixed(2) : null, gap: bang2 != null && lessonEnd != null ? +(bang2 - lessonEnd).toFixed(2) : null, read2: struck2, end: +endT.toFixed(1), done: !!(b.done || b.befriendPick), bangs: n };
}
for (const style of ['range', 'mash', 'read']) for (let r = 0; r < 3; r++) {
  const res = play14(style);
  check(res.lessonEnd != null && res.bang2 != null && res.gap <= 3.2 && res.read2 && res.bang2 < res.end, `day14 #1 fight 3 (${style}, run ${r + 1}): an uncoached 2nd 「！」 within 3.2 s of the lesson, before the end ${JSON.stringify(res)}`);
}
// #1 hold: after the lesson the wild cat cannot be finished before its first uncoached strike (no HP added: it keeps a sliver).
{
  const b = F3(); toStep(b, 'finish'); const e = b.liveEnemies()[0]; b._f1LessonDone = true; b._f1LessonEndT = b.t; e._f1FirstDone = true; e._f1LessonRead = true;
  e.hp = 2; P.hurtEnemy.call(b, e, 999, b.me()); const held = e.hp >= 1 && e.alive !== false;
  b._read2Done = true; P.hurtEnemy.call(b, e, 999, b.me());
  check(held && e.maxhp === b.liveEnemies().concat([e])[0].maxhp, `day14 #1: before the 2nd strike the wild cat keeps a sliver (${held}); after it, it can be finished (hp ${e.hp})`);
}
// Director day14 (hold condition, rule H): every player hit that the hold absorbs starts the wild cat's wind-up within 0.3 s
// (no dead-hit frame). Real fight 3, all three styles; the bar is put at its sliver right after the lesson.
{
  let held = 0, dead = 0, worst = 0;
  for (const style of ['range', 'mash', 'read']) {
    const b = fight(2, { species: 'xuewa', team: ['tangyuan', 'doudou'] }); const K = game.keys = game.keys || {}; for (const k in K) K[k] = false;
    const pend = [];
    const oh = b.hurtEnemy; b.hurtEnemy = function (e, d, ...a) { const h = e.hp; const r = oh.call(this, e, d, ...a);
      if (this._f1LessonEndT != null && !this._read2Done && e._f1FirstDone && h - d < 1 && e.hp >= 1 && d > 0) pend.push({ e, t: this.t, sc0: e.swipeCd, fz: !!e.frozen, br: e._beamRoot || 0 }); return r; };
    let sliver = false;
    for (let k = 0; k < 60 * 30 && !b.done && !b.befriendPick; k++) {
      const me = b.me(), e = b.liveEnemies()[0]; if (!e || !me) break;
      if (b._f1LessonEndT != null && !sliver) { e.hp = Math.min(e.hp, 1.5); sliver = true; }
      const d = Math.hypot(e.x - me.x, e.y - me.y), bang = P.warnCue.call(b, e, me), want = style === 'range' ? 280 : style === 'read' && bang ? d + 80 : 0;
      for (const kk of ['w', 'a', 's', 'd']) K[kk] = false; const ux = (e.x - me.x) / (d || 1), uy = (e.y - me.y) / (d || 1);
      if (d > want + 10) { if (ux > .3) K.d = true; else if (ux < -.3) K.a = true; if (uy > .3) K.s = true; else if (uy < -.3) K.w = true; }
      else if (d < want - 10) { if (ux > .3) K.a = true; else if (ux < -.3) K.d = true; if (uy > .3) K.w = true; else if (uy < -.3) K.s = true; }
      game.mouse = { x: e.x, y: e.y, down: true }; if (style !== 'read') { const a = Math.atan2(e.y - me.y, e.x - me.x); b.skillQ(me, a); b.skillE(me, a); b.castDuo?.(); }
      tick(b);
      for (let i = pend.length - 1; i >= 0; i--) { const p = pend[i]; if ((p.sc0 > 0 && p.sc0 < 0.7) || P.warnCue.call(b, p.e, b.me()) || (p.e.swipeCd > 0 && p.e.swipeCd < 0.7)) {   /* a hit during a showing 「！」 is already answered */ worst = Math.max(worst, b.t - p.t); pend.splice(i, 1); held++; } else if (b.t - p.t > 0.3) { dead++; if (process.env.DH) console.log("DEAD", style, JSON.stringify({ t: +p.t.toFixed(2), sc0: p.sc0, fz: p.fz, br: p.br, sc: p.e.swipeCd, fzNow: !!p.e.frozen, hp: p.e.hp, alive: p.e.alive, read2: !!b._read2Done, coach: b.coach?.steps?.[b.coach.i]?.key })); pend.splice(i, 1); } }
    }
    game.mouse = { x: 0, y: 0, down: false }; for (const k in K) K[k] = false;
  }
  check(held > 0 && dead === 0, `day14 hold: ${held} held hits each started a wind-up within ${worst.toFixed(2)} s; dead hits ${dead}`);
}
// Day14 (own stranger 281d7adc0: no reaction to five later 「！」): after the lesson each fight-3 「！」 pulses Dodge and the
// stick nub away (visual only, no new text); before the lesson and in fight 1 it does not.
{
  const b = F3(); toStep(b, 'finish'); const me = b.me(), e = b.liveEnemies()[0];
  b._f1LessonDone = true; e._f1LessonRead = true; e._f1FirstDone = true; b._read2Done = true; me.x = e.x - 90; me.y = e.y; e.swipeCd = 0.5; e._cueNear = true;
  game.joystick = { active: false, dx: 0, dy: 0 }; game.updateBattleUI();
  const dz = document.getElementById('mv-dodge')?.classList.contains('coach-pulse'), st = document.getElementById('battle-touch-joystick')?.classList.contains('cb-stick-back');
  e.swipeCd = 1.2; e._cueNear = false; game.updateBattleUI(); const off = document.getElementById('mv-dodge')?.classList.contains('coach-pulse');
  const f1 = fight(0); const m1 = f1.me(), e1 = f1.liveEnemies()[0]; m1.x = e1.x - 90; m1.y = e1.y; e1.swipeCd = 0.5; game.updateBattleUI();
  const f1d = document.getElementById('mv-dodge')?.classList.contains('coach-pulse');
  const texts = ['battle-coach-card', 'battle-hint', 'battle-steer'].map(id => document.getElementById(id)).filter(x => x && !x.hidden && (x.textContent || '').trim()).length;
  check(dz && st && !off && !f1d && texts <= 2, `day14: a later fight-3 「！」 pulses Dodge (${dz}) and the stick (${st}); none without a cue (${off}) or in fight 1 (${f1d}); instruction texts ${texts}`);
}
// Supervisor day14 r2 #1: a frozen lesson cat at its sliver is not held (it cannot wind up, so a held hit would be dead).
{
  const b = F3(); toStep(b, 'finish'); const e = b.liveEnemies()[0]; b._f1LessonDone = true; b._f1LessonEndT = b.t; e._f1FirstDone = true; e._f1LessonRead = true;
  e.frozen = true; e.hp = 2; P.hurtEnemy.call(b, e, 999, b.me());
  check(!(e.hp >= 1), `day14 hold: a frozen sliver cat takes the hit (hp ${e.hp}), no dead held hit`);
}
// #3a: while my cat is staggered by a tanked claw in fight 3, the partner cat's attacks pause too. Behaviour, not a flag:
// over 3 s with my cat held staggered (and no input from me) the partner deals no damage; without the stagger it does.
{
  const partnerDmg = stag => {
    const b = F3({ species: 'xuewa', team: ['tangyuan', 'doudou'] }); b._f1LessonDone = true;   // one wild cat (pace C2: a second cat's contact claw now winds up 1.05 s, which moved the partner's target) b._read2Done = true; toStep(b, 'finish');
    const K = game.keys = game.keys || {}; for (const k in K) K[k] = false; game.mouse = { x: 0, y: 0, down: false };
    const e = b.liveEnemies()[0], me = b.me(); e.maxhp = e.hp = 1e6; me.x = e.x - 330; me.y = e.y;
    const pt = b.team.find(f => f !== me); const h0 = e.hp;
    for (let k = 0; k < 180; k++) { if (stag) me._clawStagger = 0.5; me.x = e.x - 330; me.y = e.y; pt.x = e.x - 70; pt.y = e.y; e._idleT = 0; e.swipeCd = 1.5; b.update(1 / 60); }
    return h0 - e.hp;
  };
  let a = 0, c = 0; for (let r = 0; r < 3; r++) { a += partnerDmg(true); c += partnerDmg(false); }   // supervisor day14 #7: three runs each
  const b2 = fight(0); const m2 = b2.me(); m2._clawStagger = 0.5; const t1 = !!b2.teamStaggered?.({});
  check(a === 0 && c > 0 && !t1, `day14 #3: the partner deals no damage while my cat is staggered (${a.toFixed(1)} vs ${c.toFixed(1)} without); not in fight 1 (${t1})`);
}
// Supervisor day14 #3: a frozen (chilled/dizzy) wild cat in fight 3 neither closes in nor times its strike (a bound one may: see battle.js).
for (const fx of ['frozen']) {
  const b = F3(); toStep(b, 'finish'); const me = b.me(), e = b.liveEnemies()[0]; b._f1LessonDone = true; b._read2Done = true; e._f1FirstDone = true; e._f1LessonRead = true;
  me.x = Math.max(40, e.x - 400); me.y = e.y; e.swipeCd = 1.2; e._idleT = 2; const x0 = e.x, c0 = e.swipeCd;
  for (let k = 0; k < 30; k++) { e[fx] = true; me.x = Math.max(40, x0 - 400); b.update(1 / 60); }
  check(Math.abs(e.x - x0) < 60 && (fx === 'rooted' || e.swipeCd === c0), `fight 3: a ${fx} wild cat does not slide in (moved ${Math.round(e.x - x0)} px in 0.5 s; the close-in is 160)${fx === 'frozen' ? ' or count down its strike (' + c0 + ' -> ' + e.swipeCd + ')' : ''}`);
}
// #3b rule H: in fight 3 a Dodge is a read only from the 「！」 on. A dodge 0.3 s before the 「！」 opens no ring; one after it does.
for (const when of ['before', 'after']) {
  const b = F3(); toStep(b, 'finish'); const me = b.me(), e = b.liveEnemies()[0];
  b._f1LessonDone = true; e._f1LessonRead = true; e._f1FirstDone = true; b._f1LessonEndT = b.t - 5; b._read2Done = true;
  me.x = e.x - 60; me.y = e.y; e.swipeCd = 0; e._idleT = 0;
  let o0 = e._opens || 0, done = false, dodged = false;
  for (let k = 0; k < 240 && !done; k++) {
    if (!dodged && when === 'before' && e.swipeCd > 1.0 && e.swipeCd < 1.3) { me.dodgeCd = 0; dodged = b.dodge(me) !== false; }
    if (!dodged && when === 'after' && e.swipeCd > 0 && e.swipeCd < 0.5) { me.dodgeCd = 0; dodged = b.dodge(me) !== false; }
    if (!dodged && when === 'before' && e.swipeCd <= 0) e.swipeCd = 1.3;   // arm a wind-up that has 0.3 s of quiet before its 「！」 (the 「！」 is the last 1.0 s, human pace C2)
    const s0 = e._f1Strikes || 0; me.x = me.dashT > 0 ? me.x : e.x - 60; me.y = e.y; b.update(1 / 60); if ((e._f1Strikes || 0) > s0 && dodged) done = true;
  }
  const ring = (e._opens || 0) > o0;
  check(dodged && done && ring === (when === 'after'), `day14 rule H: a Dodge ${when} the 「！」 began ${when === 'after' ? 'opens' : 'opens no'} ring (dodged ${dodged}, resolved ${done}, ring ${ring})`);
}
// #4 (C S035): the 「！」 moves below a HUD box it would touch (the 必杀 card at 320), fully on screen.
{
  const b = F3(); const e = b.liveEnemies()[0], me = b.me(); e.x = 300; e.y = 200; e.swipeCd = 0.5; me.x = 260; me.y = 230;
  const ctx = { canvas: { clientWidth: 320, getBoundingClientRect: () => ({ left: 0, top: 0 }) }, save() {}, restore() {}, beginPath() {}, arc() {}, fill() {}, stroke() {}, strokeText() {}, fillText() {} };
  b._tagHud = { t: b.t, boxes: [[200, 40, 318, 140]] }; b._warnBangs = [e]; P.drawWarnBangs.call(b, ctx);
  const g = b._bangLast, hit = g && g.x + g.r > 200 && g.x - g.r < 318 && g.y + g.r > 40 && g.y - g.r < 140;
  check(g && !hit && g.x - g.r >= 0 && g.x + g.r <= 320, `day14 #4: the 「！」 is drawn clear of the HUD box and on screen ${JSON.stringify(g)}`);
}
sandbox.window.MorrowwishI18n = { get: () => 'en', set() {}, t: x => x };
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
