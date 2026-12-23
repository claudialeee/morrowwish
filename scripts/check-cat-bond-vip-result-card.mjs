// VIP Cat Bond NEXT-ROUND-PLAN rev 5, K1 (signed 01:01Z/01:02Z): the result card opens after every won fight.
// day5e 141871da7 read an undefined `won` in openCatchResult (ui.js), so every won fight threw before the card was drawn,
// and the game loop swallowed the error (game.js). This calls the real UI.openCatchResult in a vm and asserts that it
// returns without a throw, that the card it draws has the result buttons, and that the first card carries the J4 line.
import fs from 'node:fs';
import vm from 'node:vm';

const root = process.env.CB_JS_ROOT || 'src/vip-games/cat-bond/js/';
let failed = 0;
const check = (ok, msg) => { console.log((ok ? 'ok   ' : 'FAIL ') + msg); if (!ok) failed++; };

// A permissive element: every lookup returns another element, so the card's DOM wiring after panel() runs.
function el(id = '') {
  const kids = [];
  return {
    id, innerHTML: '', textContent: '', style: {}, dataset: {}, children: kids, scrollTop: 0, onclick: null,
    classList: { _s: new Set(), add(...c) { c.forEach(x => this._s.add(x)); }, remove(...c) { c.forEach(x => this._s.delete(x)); },
      toggle(c, on) { (on ?? !this._s.has(c)) ? this._s.add(c) : this._s.delete(c); }, contains(c) { return this._s.has(c); } },
    setAttribute() {}, getAttribute() { return null; }, addEventListener() {}, removeEventListener() {},
    querySelector() { return null; }, querySelectorAll() { return []; },
    appendChild(c) { kids.push(c); return c; }, insertBefore(c) { kids.push(c); return c; }, remove() {}, getContext() { return null; },
  };
}

function load(lang) {
  const els = new Map();
  const document = {
    getElementById(id) { if (!els.has(id)) els.set(id, el(id)); return els.get(id); },
    querySelector() { return null; }, querySelectorAll() { return []; }, createElement: () => el(), addEventListener() {},
    body: el('body'),
  };
  const J4 = lang === 'zh' ? '<p class="j4">之后：心情会变</p>' : '<p class="j4">Next: moods change</p>';
  const window = {
    MorrowwishI18n: { get: () => lang },
    CBBefriend: { nextLine: () => J4, resultLine: () => '' },
    arcadeFeedback() {}, arcadeMetric() {}, addEventListener() {},
  };
  const State = { S: { catchCount: 1 } };
  const GameData = { speciesName: sp => sp.name, SPECIES: Array.from({ length: 33 }, (_, i) => ({ id: 's' + i })) };
  const CatArt = { renderCatThumb() {} };
  const ctx = { window, document, State, GameData, CatArt, console, setTimeout, clearTimeout, requestAnimationFrame: () => 0,
    matchMedia: () => ({ matches: true }), navigator: { userAgent: 'node' }, localStorage: { getItem: () => null, setItem() {} } };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(root + 'ui.js', 'utf8') + '\n;globalThis.__UI=UI;', ctx, { filename: 'ui.js' });
  const UI = ctx.__UI;
  let html = null;
  UI.panel = h => { html = h; const p = document.getElementById('panel'); p.innerHTML = h; p.classList.add('open'); };
  UI.game = {
    scene: 'yard', _battleXp: null,
    collectionStatus: () => ({ count: 1, total: 33, next: 3 }),
    masteryStatus: () => ({ medals: 0, total: 33, luckBonus: 0 }),
    skillIcon: () => '', refreshCollectionGoal() {},
  };
  UI.battleRecoveryMarkup = () => '';
  UI.rankSHelp = () => '';
  UI.phoneControls = () => true;
  return { UI, document, html: () => html, State, J4 };
}

const perf = { grade: 'S', bonusCoins: 42, bonusFish: 2, combo: 6, hpRatio: 1, ratedSeconds: 30, autoUsed: false };
for (const lang of ['zh', 'en']) {
  for (const [label, performance, count] of [['fight 1 (S)', perf, 1], ['fight 2 (A, no S)', { ...perf, grade: 'A' }, 2], ['no performance record', null, 3]]) {
    const env = load(lang);
    env.State.S.catchCount = count;
    let err = null;
    try { env.UI.openCatchResult({ id: 'x', name: 'Momo', rarity: 'N' }, { uid: 'c1' }, [], performance); } catch (e) { err = e; }
    check(!err, `${lang} ${label}: openCatchResult returns without a throw${err ? ' (' + err.message + ')' : ''}`);
    const h = env.html() || '';
    check(env.document.getElementById('panel').classList.contains('open') && /capture-result-actions/.test(h) && /id="cr-next"/.test(h),
      `${lang} ${label}: the result card is drawn with its buttons`);
    if (performance) check(h.includes(env.J4), `${lang} ${label}: the card carries the J4 "what gets harder next" line`);
  }
}
console.log(failed ? `FAIL: ${failed} check(s)` : 'All VIP result-card checks passed');
process.exit(failed ? 1 : 0);
