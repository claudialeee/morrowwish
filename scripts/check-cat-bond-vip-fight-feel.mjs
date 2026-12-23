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

// Item 1a/1b: fight 1, attack step, my cat standing in contact and not attacking: the claws land and cost HP
// (floored at 1), and each landed claw opens a 1 s window.
{
  const b = fight(0);
  check(!!b.coach && b.coach.short && b.firstBattleManual, `fight 1 is the short guided fight (coach ${b.coach?.steps.map(s => s.key).join('/')})`);
  b.coach.i = b.coach.steps.findIndex(s => s.key === 'attack');
  const me = b.me(), e = b.liveEnemies()[0], max = me.maxhp;
  let opens = 0, wasOpen = false, low = me.hp;
  for (let k = 0; k < 60 * 15 && !b.done && !b.befriendPick; k++) {
    me.x = e.x - (e.r || 20) - (me.r || 20); me.y = e.y;
    b.update(1 / 60); low = Math.min(low, lowHp(b));
    const open = (e._openT || 0) > 0; if (open && !wasOpen) opens++; wasOpen = open;
  }
  const lost = (max - low) / max;
  console.log(`  fight 1 attack step, 15 s in contact: lowest HP ${low.toFixed(0)}/${max.toFixed(0)} (${(100 * low / max).toFixed(1)}%), openings ${opens}, step ${b.coach?.steps[b.coach.i]?.key}`);
  check(b.coach?.steps[b.coach.i]?.key === 'attack', 'still the attack step (the sim measures that step)');
  check(lost >= 0.10, `the claws land and cost HP in the attack step (lost ${(100 * lost).toFixed(1)}% ≥ 10%)`);
  check(low >= 1, `fight 1 still cannot be lost (lowest HP ${low.toFixed(1)} ≥ 1)`);
  check(opens >= 2, `landed claws open the 1 s window (${opens} openings in 15 s of passive contact)`);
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
  check(e.alive && frac <= 0.081 && frac > 0, `the showcase Duo takes the Spirit bar to ${(100 * frac).toFixed(1)}% (≤ 8%, not 0)`);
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
console.log(failed ? `FAIL: ${failed} check(s)` : 'All VIP fight-feel checks passed');
process.exit(failed ? 1 : 0);
