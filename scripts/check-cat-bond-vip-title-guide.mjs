/* VIP Cat Bond: title-page gameplay lines and the first-battle guide.
 *
 * 1. The four gameplay lines on the VIP title page carry the same markup, CSS and emoji text as
 *    the free edition (public/cat-bond): the VIP icon swapper leaves them as plain emoji text.
 * 2. A fresh VIP profile's first battle opens the tap-through battle-button guide, once per save;
 *    the adventure guide's battle step and a replayed adventure guide still open it, and a medal
 *    rematch never does.
 * No browser: the scripts run in node:vm against a small fake DOM. */
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';

const PUB = 'public/cat-bond/', VIP = 'src/vip-games/cat-bond/';
const read = p => fs.readFileSync(p, 'utf8');

// ---- 1a. markup ----
const featuresBlock = html => {
  const m = /<div class="intro-features"[^>]*>[\s\S]*?<\/div>/.exec(html);
  assert.ok(m, 'intro-features block present');
  return m[0];
};
const pubBlock = featuresBlock(read(PUB + 'index.html'));
const vipBlock = featuresBlock(read(VIP + 'index.html'));
assert.equal(vipBlock, pubBlock, 'VIP intro-features markup equals public');
const publicLines = [...pubBlock.matchAll(/<span[^>]*>([^<]*)<\/span>/g)].map(m => m[1]);
assert.equal(publicLines.length, 4, 'four gameplay lines');

// ---- 1b. CSS: every rule that names .intro-features is the same text in VIP and public ----
function featureRules(css) {
  const out = [];
  let i = 0;
  while ((i = css.indexOf('.intro-features', i)) !== -1) {
    const start = Math.max(css.lastIndexOf('}', i), css.lastIndexOf('{', i), css.lastIndexOf('*/', i)) + 1;
    const end = css.indexOf('}', i);
    out.push(css.slice(start, end + 1).trim());
    i = end + 1;
  }
  return out;
}
const pubRules = featureRules(read(PUB + 'css/style.css'));
const vipRules = featureRules(read(VIP + 'css/style.css'));
assert.ok(pubRules.length > 0, 'public has intro-features rules');
assert.deepEqual(vipRules, pubRules, 'VIP intro-features CSS rules equal public');

// ---- 1c. the VIP icon swapper leaves the four lines as public's own emoji text ----
class Node {
  constructor(type, name, text) {
    this.nodeType = type; this.nodeName = name; this.childNodes = []; this.parentNode = null;
    this._text = text ?? ''; this.dataset = {}; this._cls = new Set();
    const self = this;
    this.classList = { add: c => self._cls.add(c), remove: c => self._cls.delete(c), contains: c => self._cls.has(c) };
  }
  set className(v) { this._cls = new Set(String(v).split(/\s+/).filter(Boolean)); }
  get className() { return [...this._cls].join(' '); }
  get nodeValue() { return this.nodeType === 3 ? this._text : null; }
  set nodeValue(v) { this._text = v; }
  get firstChild() { return this.childNodes[0] || null; }
  get textContent() { return this.nodeType === 3 ? this._text : this.childNodes.map(c => c.textContent).join(''); }
  set textContent(v) { if (this.nodeType === 3) this._text = v; else this.replaceChildren(new Node(3, '#text', v)); }
  get isConnected() { let n = this; while (n.parentNode) n = n.parentNode; return n === doc.documentElement; }
  appendChild(c) {
    const kids = c.nodeType === 11 ? [...c.childNodes] : [c];
    if (c.nodeType === 11) c.childNodes = [];
    for (const k of kids) { k.parentNode?.removeChild?.(k); k.parentNode = this; this.childNodes.push(k); }
    return c;
  }
  removeChild(c) { this.childNodes = this.childNodes.filter(x => x !== c); c.parentNode = null; return c; }
  replaceChild(n, old) {
    const i = this.childNodes.indexOf(old);
    n.parentNode?.removeChild?.(n); n.parentNode = this; this.childNodes[i] = n; old.parentNode = null; return old;
  }
  replaceChildren(...nodes) { this.childNodes.forEach(c => c.parentNode = null); this.childNodes = []; nodes.forEach(n => this.appendChild(n)); }
  closest(sel) { const c = sel.replace(/^\./, ''); for (let n = this; n && n.nodeType === 1; n = n.parentNode) if (n._cls.has(c)) return n; return null; }
}
const el = (name, cls) => { const n = new Node(1, name); if (cls) n.className = cls; return n; };
const doc = {
  readyState: 'complete',
  createElement: n => el(n.toUpperCase()),
  createTextNode: t => new Node(3, '#text', t),
  createDocumentFragment: () => new Node(11, '#document-fragment'),
  createTreeWalker(root, _what, filter) {
    const list = [];
    (function walk(n) { for (const c of n.childNodes) { if (c.nodeType === 3) { if (filter.acceptNode(c) === 1) list.push(c); } else walk(c); } })(root);
    let i = -1;
    return { get currentNode() { return list[i]; }, nextNode() { i++; return i < list.length ? list[i] : null; } };
  },
  querySelectorAll: () => [],
  addEventListener() {},
};
doc.documentElement = el('HTML'); doc.head = el('HEAD'); doc.body = el('BODY');
doc.documentElement.appendChild(doc.head); doc.documentElement.appendChild(doc.body);
const intro = el('DIV'); intro.id = 'intro'; doc.body.appendChild(intro);
const features = el('DIV', 'intro-features'); intro.appendChild(features);
const lineEls = publicLines.map(t => { const s = el('SPAN'); s.appendChild(new Node(3, '#text', t)); features.appendChild(s); return s; });
// A control line outside the four: the swapper must still draw its icon, so the check proves it ran.
const control = el('P'); control.appendChild(new Node(3, '#text', '🐾 control')); doc.body.appendChild(control);

const iconCtx = vm.createContext({
  document: doc, NodeFilter: { SHOW_TEXT: 4 }, Image: class { }, console,
  MutationObserver: class { observe() {} }, addEventListener() {}, setTimeout,
});
iconCtx.window = iconCtx;
vm.runInContext(read(VIP + 'js/vip-icon-art.js'), iconCtx, { filename: 'vip-icon-art.js' });
vm.runInContext(read(VIP + 'js/vip-icons.js'), iconCtx, { filename: 'vip-icons.js' });
assert.equal(control.firstChild.className, 'cb-ico-run', 'the VIP icon swapper ran on a control line');
lineEls.forEach((s, i) => {
  assert.equal(s.childNodes.length, 1, `line ${i + 1} keeps a single child`);
  assert.equal(s.firstChild.nodeType, 3, `line ${i + 1} starts with a text node, not a drawn icon`);
  assert.equal(s.textContent, publicLines[i], `line ${i + 1} text equals public`);
  const pubEmoji = [...publicLines[i]].slice(0, 2).join('').trim();
  assert.ok(s.firstChild.nodeValue.startsWith(pubEmoji), `line ${i + 1} starts with public's emoji ${pubEmoji}`);
});

// ---- 2. first-battle guide ----
const gameCtx = vm.createContext({ console, setTimeout, clearTimeout, Math, JSON, Date });
gameCtx.window = gameCtx;
gameCtx.document = { getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], addEventListener() {} };
gameCtx.addEventListener = () => {};
gameCtx.metric = () => {};
vm.runInContext(read(VIP + 'js/game.js') + '\n;globalThis.__Game=Game;', gameCtx, { filename: 'game.js' });
const Game = gameCtx.__Game;
// Any member the test does not model is a callable no-op whose members are no-ops too.
const deepNop = new Proxy(function () {}, { get: (_t, k) => (k === Symbol.toPrimitive ? () => '' : deepNop), apply: () => deepNop, set: () => true });
function run(save, opts = {}, { finishGuide = true } = {}) {
  let saves = 0;
  gameCtx.document = deepNop; gameCtx.GameData = deepNop;
  gameCtx.State = { S: save, save: () => { saves++; }, catName: c => c?.name || '' };
  gameCtx.Battle = { CaptureBattle: class { constructor() { this.autoMode = false; this.coach = { steps: [] }; } } };
  const calls = [];
  const target = Object.create(Game.prototype);
  // Only the battle-start decision and the adventure-guide bookkeeping run for real; every other method is a no-op.
  const REAL = new Set(['constructor', 'startBattle', 'completeFirstAdventureStep', 'firstAdventureTour', 'replayFirstAdventureTour']);
  for (const k of Object.getOwnPropertyNames(Game.prototype)) if (!REAL.has(k)) target[k] = deepNop;
  target.showBattleButtonGuide = function (done) { calls.push('guide'); if (finishGuide) done?.(); };
  target.showFirstManualTutorial = function () { calls.push('coach'); };
  target.refreshFirstQuest = () => {};
  const game = new Proxy(target, {
    get(t, k) { if (k in t) return t[k]; return typeof k === 'string' ? deepNop : undefined; },
  });
  target.scene = 'yard';
  Game.prototype.startBattle.call(game, [], { id: 'wild' }, opts);
  return { calls, saves };
}
// A fresh profile: no capture yet, no adventure guide yet.
const fresh = { catchCount: 0, petCount: 0, battlePrefs: { autoBattle: false }, cats: [] };
let r = run(fresh);
assert.deepEqual(r.calls, ['guide', 'coach'], 'fresh profile: first battle opens the battle guide, then the coach card');
assert.equal(fresh.battlePrefs.buttonGuideSeen, true, 'the guide is recorded as seen in the save once finished');
// A guide that never finished (tab lost mid-guide) is not recorded as seen and holds the coach card back.
const dropped = { catchCount: 0, petCount: 0, battlePrefs: { autoBattle: false }, cats: [] };
r = run(dropped, {}, { finishGuide: false });
assert.deepEqual(r.calls, ['guide'], 'an unfinished guide holds the coach card back');
assert.notEqual(dropped.battlePrefs.buttonGuideSeen, true, 'an unfinished guide is not recorded as seen');
r = run(fresh);
assert.ok(!r.calls.includes('guide'), 'the guide shows once per save');
// Adventure guide battle step on a save that never saw it (an older save).
const older = { catchCount: 1, petCount: 1, battlePrefs: { autoBattle: false }, cats: [] };
r = run(older);
assert.ok(r.calls.includes('guide'), 'adventure guide battle step opens the battle guide');
assert.equal(older.firstAdventureTour.step, 2, 'the battle step still advances the adventure guide');
// Replaying the adventure guide arms the battle guide again.
const replay = { catchCount: 2, petCount: 3, battlePrefs: { autoBattle: false, buttonGuideSeen: true }, cats: [],
  firstAdventureTour: { step: 1, done: false, skipped: false } };
r = run(replay);
assert.ok(!r.calls.includes('guide'), 'a seen guide does not repeat at the battle step');
replay.firstAdventureTour = { step: 0, done: true, skipped: false };
Game.prototype.replayFirstAdventureTour.call(new Proxy(Object.assign(Object.create(Game.prototype), { scene: 'yard', refreshFirstQuest() {} }),
  { get(t, k) { return k in t ? t[k] : deepNop; } }));
assert.equal(replay.battlePrefs.buttonGuideSeen, false, 'replaying the adventure guide arms the battle guide');
// A medal rematch never opens it.
const rematch = { catchCount: 0, petCount: 0, battlePrefs: { autoBattle: false }, cats: [] };
r = run(rematch, { masteryChallenge: true });
assert.ok(!r.calls.includes('guide'), 'a medal rematch never opens the battle guide');

// ---- 3. yard duo hint: phones never see the keyboard key F ----
for (const [touch, lang] of [[true, 'zh'], [true, 'en'], [false, 'zh'], [false, 'en']]) {
  const hint = { hidden: false, textContent: '', dataset: {}, classList: { remove() {}, add() {} },
    set innerHTML(v) { this.textContent = String(v).replace(/<[^>]+>/g, ''); }, querySelector: () => ({}) };
  gameCtx.document = { getElementById: id => (id === 'first-quest' ? hint : null), querySelector: () => null };
  gameCtx.MorrowwishI18n = { get: () => lang };
  gameCtx.State = { S: { catchCount: 1, cats: [{}, {}], firstDuoShowcasePending: true,
    firstAdventureTour: { step: 0, done: true, skipped: false } }, save() {} };
  const g = Object.assign(Object.create(Game.prototype), { scene: 'yard', isTouch: touch, yard: { hide: { found: false } },
    refreshYardSurprise() {} });
  Game.prototype.refreshFirstQuest.call(g);
  assert.ok(hint.textContent.includes('💞'), `duo hint shown (${touch ? 'touch' : 'desktop'} ${lang})`);
  const saysF = /按 F|Press F/.test(hint.textContent);
  assert.equal(saysF, !touch, `${touch ? 'phone' : 'desktop'} ${lang} duo hint ${touch ? 'has no' : 'keeps the'} F key`);
}

console.log('check-cat-bond-vip-title-guide: OK (4 title lines match public; first-battle guide shows once; phone hints say tap)');

// ---- 4. battle 1 on a fresh profile is Manual; Auto unlocks after it ----
{
  const bsrc = read(VIP + 'js/battle.js');
  const bctx = vm.createContext({ console, Math, JSON, Date, setTimeout, clearTimeout });
  bctx.window = bctx; bctx.document = gameCtx.document; bctx.addEventListener = () => {};
  vm.runInContext(bsrc + '\n;globalThis.__CB=CaptureBattle;', bctx, { filename: 'battle.js' });
  const CB = bctx.__CB;
  // The constructor's control-mode lines, run alone against each save.
  const modeSrc = bsrc.slice(bsrc.indexOf('// --- control mode'), bsrc.indexOf('this.commandTarget = null;'));
  const modeFor = S => { bctx.State = { S, save() {} }; const self = { autoUsed: !!S.battlePrefs?.autoBattle };
    vm.runInContext('(function(){' + modeSrc + '})', bctx).call(self); return self; };
  const toasts = [];
  const g = { toast: t => toasts.push(t), isTouch: true, showFirstManualTutorial() {} };
  for (const lang of ['zh', 'en']) {
    bctx.MorrowwishI18n = { get: () => lang };
    // Fresh profile that saved Auto (or the old first-capture Auto default): battle 1 is still Manual.
    const fresh = modeFor({ catchCount: 0, battlePrefs: { autoBattle: true, modeChosen: true } });
    assert.equal(fresh.autoMode, false, `${lang}: fresh profile battle 1 starts in Manual`);
    assert.equal(fresh.firstBattleManual, true, `${lang}: battle 1 is marked first`);
    // The in-battle Auto toggle stays locked in battle 1.
    const b1 = Object.assign(Object.create(CB.prototype), fresh, { game: g });
    bctx.State.S.battlePrefs.manualTutorialSeen = true;
    assert.equal(CB.prototype.toggleAuto.call(b1), false, `${lang}: Auto toggle locked in battle 1`);
    assert.equal(b1.autoMode, false);
    assert.ok(/Auto unlocks|解锁自动/.test(toasts.at(-1)), `${lang}: toast says when Auto unlocks`);
    // After battle 1 (even a loss: catchCount still 0) and for returning players, the saved mode is kept.
    assert.equal(modeFor({ catchCount: 0, battlePrefs: { autoBattle: true, firstBattleDone: true } }).autoMode, true, 'Auto unlocked after battle 1');
    assert.equal(modeFor({ catchCount: 3, battlePrefs: { autoBattle: true } }).autoMode, true, 'returning Auto player keeps Auto');
    assert.equal(modeFor({ catchCount: 3, battlePrefs: { autoBattle: false } }).autoMode, false, 'returning Manual player keeps Manual');
  }
  // Battle 1 is Manual, so its coach (the full skill guide) is built for it.
  const ctxB = Object.assign(Object.create(CB.prototype), modeFor({ catchCount: 0, battlePrefs: { autoBattle: true } }), { game: g });
  bctx.State.S.battlePrefs = { autoBattle: true };
  assert.ok(ctxB.initCoach(), 'battle 1 builds the manual skill coach');
  // The pre-battle panels default a fresh profile to Manual with Auto disabled, and endBattle unlocks Auto.
  const ui = read(VIP + 'js/ui.js');
  assert.ok(!/catchCount\|\|0\)===0\?true/.test(ui), 'battle-mode prompt no longer defaults a fresh profile to Auto');
  assert.ok(!/firstCapture\?true/.test(ui), 'capture prep no longer defaults the first capture to Auto');
  assert.equal((ui.match(/data-battle-auto="true" aria-checked="\$\{[a-zA-Z]+\}"\$\{autoLocked\?' disabled/g) || []).length, 2, 'both Auto options are disabled while locked');
  assert.match(read(VIP + 'js/game.js'), /endBattle\(\) \{[\s\S]{0,400}firstBattleDone:true/, 'endBattle unlocks Auto');
}
console.log('check-cat-bond-vip-title-guide: OK (battle 1 Manual with the full guide; Auto unlocks after it)');
assert.match(read(VIP + 'js/ui.js'), /isTouch&&!on&&!this\.game\.battle\.firstBattleManual\)this\.game\.touchAutoFire=true/, 'a tap on the locked Auto button does not turn on phone auto-attack in battle 1');

// ---- 5. landscape phones: no Q/E/R key line, skill names get the row (ledger residual 2) ----
{
  const css = read(VIP + 'css/style.css');
  const m = css.match(/@media\(max-height:530px\) and \(pointer:coarse\) and \(orientation:landscape\)\{\s*#stage #battle-ui \.move-bar \.move \.mv-k\{display:none!important\}\s*#stage #battle-ui \.move-bar \.move \.mv-name\{([^}]*)\}/);
  assert.ok(m, 'landscape phones hide the key line on every battle button');
  assert.match(m[1], /white-space:normal!important/, 'landscape skill names wrap');
  assert.match(m[1], /-webkit-line-clamp:2/, 'landscape skill names get two lines');
  assert.match(m[1], /overflow-wrap:normal/, 'landscape skill names never break inside a word');
}
console.log('check-cat-bond-vip-title-guide: OK (landscape phones: no key letters, names wrap)');

// ---- 6. phone wording and fit (r5 items 1-3): no key letters on touch, whole skill names ----
{
  const uctx = vm.createContext({ console, Math, JSON, Date, setTimeout, clearTimeout });
  uctx.window = uctx; uctx.document = gameCtx.document; uctx.addEventListener = () => {};
  vm.runInContext(read(VIP + 'js/ui.js') + '\n;globalThis.__UI=UI;', uctx, { filename: 'ui.js' });
  const UI = uctx.__UI;
  for (const en of [false, true]) {
    for (const touch of [true, false]) {
      const ui = Object.assign(Object.create(UI), { game: { isTouch: touch } });
      const card = ui.battlePrepSkillCard([], en).replace(/<[^>]+>/g, ' ');
      const keys = /(^|[\s·/(])(Q|E|R|J|Space|空格|左键\/J|click\/J)(?=[\s·/)]|$)/m;
      assert.equal(keys.test(card), !touch, `${en ? 'en' : 'zh'} ${touch ? 'phone' : 'desktop'} prep 战斗按钮说明 ${touch ? 'names no keys' : 'keeps its keys'}: ${card.replace(/\s+/g, ' ').slice(0, 120)}`);
    }
  }
  const ui = read(VIP + 'js/ui.js');
  assert.match(ui, /<small>\$\{autoLocked\?\(english\?'Unlocks after battle 1':'首战后解锁'\):firstCapture\?/, 'locked Auto card says when it unlocks instead of Recommended');
  assert.match(read(VIP + 'css/style.css'), /#panel \.capture-mode-option\[disabled\]\{opacity:\.55;filter:grayscale/, 'locked Auto card looks disabled');
  assert.match(ui, /this\.phoneControls\(\)\s*\?\(english\?'A new skill is ready\./, 'result card names no E key on a phone');
  assert.match(ui, /this\.phoneControls\(\)\s*\?\(english\?'Elemental ultimate unlocked — tap Ultimate/, 'result card names no R key on a phone');
  assert.match(read(VIP + 'css/style.css'), /#panel>\.card\.cat-highlight-card>\.capture-result-actions\{position:sticky;bottom:-1px/, 'result card keeps its buttons on screen');
  // Ultimate fits whole: a name whose word is wider than its button steps its font down until it fits, and a
  // one-word Latin name is never split inside the word (jxianhua: "Ultimat / e", NOT FIXED across three builds).
  const node = (text, box, ws = 'normal') => { let fs = 9.5; const props = {}; return { ws, textContent: text, props,
    style: { removeProperty(k) { if (k === 'font-size') fs = 9.5; delete props[k]; }, setProperty(k, v) { if (k === 'font-size') fs = parseFloat(v); props[k] = v; } },
    get wrap() { return props['overflow-wrap'] || ''; },
    get clientWidth() { return box; }, get scrollWidth() { return Math.ceil(text.length * fs * 0.58); },
    get clientHeight() { return 20; }, get scrollHeight() { return 20; }, get fs() { return fs; } }; };
  const ult = node('Ultimate', 40), claw = node('炽爪', 40);
  gameCtx.document = { querySelectorAll: () => [ult, claw] };
  gameCtx.getComputedStyle = n => ({ fontSize: n.fs + 'px', whiteSpace: n.ws });
  Game.prototype.fitSkillNames.call({ isTouch: true });
  assert.ok(ult.scrollWidth <= ult.clientWidth + 0.5 && ult.fs >= 6.5, `Ultimate fits whole at ${ult.fs}px`);
  assert.equal(ult.props['white-space'], 'nowrap', 'a one-word Latin name stays on one line');
  assert.ok(!ult.wrap, 'a one-word name never gets overflow-wrap:anywhere');
  assert.equal(claw.fs, 9.5, 'a name that already fits keeps its size');
  assert.ok(!claw.props['white-space'], 'a zh name may still wrap between characters');
  // A narrow window without touch (jxianhua's report path) is fitted too, not skipped.
  const deskUlt = node('Ultimate', 40); gameCtx.document = { querySelectorAll: () => [deskUlt] };
  Game.prototype.fitSkillNames.call({ isTouch: false });
  assert.ok(deskUlt.scrollWidth <= deskUlt.clientWidth + 0.5, `a wrapping layout without touch is fitted too (${deskUlt.fs}px)`);
  // A tablet/laptop one-line (nowrap, ellipsis) layout is left alone even on a touch device.
  const tabUlt = node('Ultimate', 40, 'nowrap'); gameCtx.document = { querySelectorAll: () => [tabUlt] };
  Game.prototype.fitSkillNames.call({ isTouch: true });
  assert.equal(tabUlt.fs, 9.5, 'one-line ellipsis layouts are not shrunk');
  // A word too wide even at the floor stays whole: it shrinks to the 6.5px floor and is never split.
  const huge = node('Blossomfirepawdance', 40); gameCtx.document = { querySelectorAll: () => [huge] };
  Game.prototype.fitSkillNames.call({ isTouch: true });
  assert.ok(huge.fs === 6.5 && !huge.wrap, `an over-long word stops at the 6.5px floor and is not split (${huge.fs}, ${huge.wrap})`);
  // The <=360px rule starts at 8.6px: the steps still stop at the 6.5px floor.
  const narrow = node('Blossomfirepawdance', 40); const rp = narrow.style.removeProperty; narrow.style.removeProperty = k => { rp(k); if (k === 'font-size') narrow.style.setProperty('font-size', '8.6px'); };
  gameCtx.document = { querySelectorAll: () => [narrow] };
  Game.prototype.fitSkillNames.call({ isTouch: true });
  assert.equal(narrow.fs, 6.5, `8.6px start stops at the 6.5px floor (${narrow.fs})`);
  // A touchscreen laptop (fine primary pointer) keeps its key hints.
  uctx.matchMedia = () => ({ matches: false });
  const lap = Object.assign(Object.create(UI), { game: { isTouch: true } });
  assert.match(lap.battlePrepSkillCard([], true), /Q \/ E \/ R/, 'touch laptop prep card keeps Q / E / R');
  delete uctx.matchMedia;
  assert.ok(!/\.move \.mv-name\{[^}]*overflow-wrap:break-word/.test(read(VIP + 'css/style.css')), 'phone skill names never break inside a word');
  assert.ok(!/html\.cb-cg #stage #battle-ui \.move-bar \.mv-name,[^{]*\{[^}]*overflow-wrap:anywhere/.test(read(VIP + 'css/style.css')), 'portal build keeps words whole too');
  assert.ok(!/>\.card\.cat-highlight-card\{max-height:100%\}/.test(read(VIP + 'css/style.css')), 'no extra card cap that would cover the desktop tab bar');
  assert.match(read(VIP + 'js/game.js'), /addEventListener\('resize', \(\) => \{[^\n]*refit\(\)/, 'skill names refit after a resize');
}
console.log('check-cat-bond-vip-title-guide: OK (phones: no key letters in prep/result, Ultimate whole, locked Auto looks locked)');
