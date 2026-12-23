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
  const State = { S: { catchCount: 1, dex: { s0: 1 } } };
  // The real breed list (data.js), so the total is the game's own.
  const dctx = { window: {}, console }; vm.createContext(dctx);
  vm.runInContext(fs.readFileSync(root + 'data.js', 'utf8') + '\n;globalThis.__S=(typeof SPECIES!=="undefined"?SPECIES:window.GameData?.SPECIES);', dctx, { filename: 'data.js' });
  const SPECIES = dctx.__S.map(s => ({ id: s.id, rarity: s.rarity }));
  State.S.dex = { [SPECIES[0].id]: 1 };
  const GameData = { speciesName: sp => sp.name || sp.id, SPECIES, speciesById: id => SPECIES.find(s => s.id === id) };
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
  return { UI, document, html: () => html, State, J4, SPECIES };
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

// Plan rev 5 §1 (H2, director 00:34Z): 图鉴 n/total on the result card equals the Catdex's own count and the breed list.
for (const lang of ['zh', 'en']) {
  const zh = lang === 'zh';
  for (const [label, owned, count, sil] of [['fight 1', 1, 1, 3], ['fight 2', 2, 2, 1]]) {
    const env = load(lang); const S = env.SPECIES;
    env.State.S.catchCount = count; env.State.S.dex = Object.fromEntries(S.slice(0, owned).map(s => [s.id, 1]));
    env.UI.openCatchResult({ id: S[owned - 1].id, name: 'Momo', rarity: 'N' }, { uid: 'c1' }, [], perf);
    const h = env.html() || '', dc = env.UI.dexCount();
    const m = h.match(zh ? /图鉴 (\d+)\/(\d+)/ : /Catdex (\d+)\/(\d+)/);
    check(m && +m[1] === owned && +m[2] === S.length && dc.owned === owned && dc.total === S.length,
      `${lang} ${label}: the card shows ${zh ? '图鉴' : 'Catdex'} ${owned}/${S.length}, the Catdex's own count (${m ? m[0] : 'none'}; dexCount ${dc.owned}/${dc.total}; ${S.length} breeds in data.js)`);
    const ids = [...h.matchAll(/class="cr-sil" data-dex="([^"]+)"/g)].map(x => x[1]);
    const want = S.filter(s => !env.State.S.dex[s.id]).slice(0, sil).map(s => s.id);
    check(JSON.stringify(ids) === JSON.stringify(want), `${lang} ${label}: ${sil} silhouette(s), the next unmet breeds in Catdex order (${ids.join()})`);
    const left = S.length - owned;
    check(zh ? h.includes('还有 ' + left + ' 种猫等你交朋友') : h.includes(left + ' more cats to befriend'), `${lang} ${label}: it says ${left} more to befriend`);
  }
  { const env = load(lang); const S = env.SPECIES; env.State.S.catchCount = 40; env.State.S.dex = Object.fromEntries(S.map(s => [s.id, 1]));
    env.UI.openCatchResult({ id: S[0].id, name: 'Momo', rarity: 'N' }, { uid: 'c1' }, [], perf);
    const h = env.html() || '';
    check(!/cr-sil"/.test(h) && (zh ? /每个品种都交到朋友了/ : /Every breed befriended/).test(h), `${lang}: a full Catdex shows no silhouette and says so`); }
}
console.log(failed ? `FAIL: ${failed} check(s)` : 'All VIP result-card checks passed');
process.exit(failed ? 1 : 0);
