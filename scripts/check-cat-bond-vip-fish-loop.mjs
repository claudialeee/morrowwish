// VIP Cat Bond cb-8 (GAMEPLAY-PLAN addendum cb-8, director 16:25Z): 小鱼干 is the priced befriend resource.
//  2. Treat has a price chip: Hungry 🐠1 (a right read, S possible); any other mood 🐠1 (always befriends, no S; director day5: 🐠1);
//     fish below the price is 「求它跟你走」 (befriends, no S, no coins). Play and Soothe stay free.
//  3. Befriend fish comes only from reading: a right free read +2, an S +1 more; sure Treat and ask-along +0.
//  4. No time rule (director, day5): a slow fight does not turn a cat Hungry; encounter 1 is a Hungry cat, encounter 2 never is.
//  5. 培养 below Lv 5: 🐠3 is exactly one level.
//  6. Encounter 1 lights only the matching approach with 「它饿了：喂小鱼干」.
//  7 (held from day4e): no mood hint names its own answer.
//  day5 item 1 (director 16:31Z): the Ultimate is a visible steer to Shy, not a certainty. Each breed has a nerve
//     of 1-3; a big burst adds one pip, and the cat turns Shy only when the pips reach its nerve.
import fs from 'node:fs';
import vm from 'node:vm';

const root = process.env.CB_JS_ROOT || 'src/vip-games/cat-bond/js/';
let failed = 0;
const check = (ok, msg) => { console.log((ok ? 'ok   ' : 'FAIL ') + msg); if (!ok) failed++; };

function makeDom() {
  const body = { kids: [], appendChild(el) { this.kids.push(el); el.isConnected = true; } };
  const makeEl = () => ({
    id: '', innerHTML: '', textContent: '', attrs: {}, style: {}, isConnected: false, dataset: {},
    classList: { _s: new Set(), add(...c) { c.forEach(x => this._s.add(x)); }, remove(...c) { c.forEach(x => this._s.delete(x)); }, toggle() {}, contains(c) { return this._s.has(c); } },
    setAttribute(k, v) { this.attrs[k] = v; }, querySelectorAll() { return []; }, querySelector() { return null; },
    appendChild(el) { el.isConnected = true; }, insertAdjacentElement() {}, remove() { this.isConnected = false; },
  });
  return { body, getElementById: id => body.kids.find(k => k.id === id && k.isConnected) || null, createElement: makeEl,
    addEventListener() {}, removeEventListener() {}, querySelectorAll() { return []; }, querySelector() { return null; } };
}

function load(lang, { fish = 5, catchCount = 3, element = 'grass', cyclone = false, grace = true } = {}) {
  const document = makeDom();
  function CaptureBattle() {}
  CaptureBattle.prototype.update = function () { if (this.openNow) { this.openNow = false; this.startCaptureSeq(); } };
  CaptureBattle.prototype.startCaptureSeq = function () {};
  CaptureBattle.prototype.draw = function () {};
  // The real Ultimate deals its damage through resolveHit with the Ultimate skill (ultCost > 0).
  // K2 (plan rev 5): a stub hit lands its damage like the real one, emptying the spirit (a test that wants a cat left
  // standing sets e.hp afterwards). The KO source is then the hit that wrote e.hp last, as in battle.js.
  CaptureBattle.prototype.resolveHit = function (t) { if (t && typeof t.hp === 'number') t.hp = 0; return { dealt: 1 }; };
  // battle.js's own 「！」 predicate, installed as is (director 21:50Z: one predicate for the cue and the counted dodge).
  { const src = fs.readFileSync(root + 'battle.js', 'utf8'), i = src.indexOf('  warnCue(e, me) {');
    if (i >= 0) { let j = src.indexOf('{', i), d = 0, k = j; for (; k < src.length; k++) { if (src[k] === '{') d++; else if (src[k] === '}' && --d === 0) break; }
      CaptureBattle.prototype.warnCue = new Function('e', 'me', src.slice(j + 1, k)); } }
  CaptureBattle.prototype.hurtEnemy = function (e, dmg) { e.hp = Math.max(0, e.hp - dmg); };
  // cyclone: the ordinary Ultimate (Claw Cyclone, battle.js fireUltimatePayload) hurts through hurtEnemy, not resolveHit.
  // cyclone: true or a damage number (true = 1). K2 (plan rev 5): only a hit that empties the spirit is a KO.
  CaptureBattle.prototype.ultimate = cyclone ? function () { for (const e of this.enemies || []) this.hurtEnemy(e, cyclone === true ? 1 : cyclone, e.x, e.y, true); return true; }
    : function () { this.resolveHit?.(this.enemies?.[0], 'me', { ultCost: 100 }); return true; };
  CaptureBattle.prototype.dodge = function () { const f = this.me?.(); if (!f || f.dodgeCd > 0) return false; f.dodgeCd = 1.2; return true; };
  CaptureBattle.prototype.finish = function () {};
  function Game() {}
  Game.prototype.gradeBattle = function (b) { return { grade: b.testGrade || 'S', bonusCoins: { S: 42, A: 24, B: 14, C: 8 }[b.testGrade || 'S'], bonusFish: { S: 2, A: 1, B: 0, C: 0 }[b.testGrade || 'S'] }; };
  Game.prototype.recordBattleMastery = function () {};
  const window = { Battle: { CaptureBattle }, Game, MorrowwishI18n: { get: () => lang }, Skills: { elementOf: () => element },
    // grace: the save already used its one forgiven stake miss (first-play steer 12-24); grace: false is a fresh save.
    State: { S: grace ? { fish, catchCount, vipRunGrace: 1 } : { fish, catchCount }, save() {} }, addEventListener() {}, arcadeMetric() {} };
  const ctx = { window, document, matchMedia: () => ({ matches: true }), performance, setTimeout, console };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(root + 'vip-befriend.js', 'utf8'), ctx);
  return { window, CaptureBattle, Game, document };
}

function openCard(env, { mood, t = 1 } = {}) {
  const b = new env.CaptureBattle();
  b.wild = { id: 'x' }; b.enemies = [{ alive: true, hp: 10, maxhp: 10 }]; b.t = t;
  b.game = { toasts: [], toast(m) { this.toasts.push(String(m)); }, refreshHUD() {} };
  b.update(1 / 60);
  if (mood) b.vipMood.mood = mood;
  b.openNow = true; b.update(1 / 60);
  b.befriendPick && (b.befriendPick.openedAt = -1e9);
  return b;
}
const cardHtml = env => env.document.getElementById('cb-befriend')?.innerHTML || '';
const treatChip = html => (html.match(/data-approach="treat"[\s\S]*?<\/button>/) || [''])[0].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

for (const lang of ['zh', 'en']) {
  const zh = lang === 'zh';
  // 2. Prices.
  {
    const env = load(lang, { fish: 5 }); const b = openCard(env, { mood: 'hungry' });
    const chip = treatChip(cardHtml(env));
    check(/🐠1/.test(chip) && !/S/.test(chip.replace(/<[^>]+>/g, ' ')), lang + ': supervisor 5: the Hungry Treat chip says only its price, never S (' + chip.replace(/<[^>]+>/g, ' ').trim() + ')');
    env.window.CBBefriend.choose(b, 'treat');
    check(b.befriendResult?.right === true && !b.befriendResult.sure, lang + ': Hungry Treat is a right read');
    check(env.window.State.S.fish === 4, lang + ': Hungry Treat costs 1 fish (5 → ' + env.window.State.S.fish + ')');
  }
  {
    const env = load(lang, { fish: 5 }); const b = openCard(env, { mood: 'playful' });
    const chip = treatChip(cardHtml(env));
    check((zh ? /🐠1 · 一定成/ : /🐠1 · sure/).test(chip), lang + ': non-Hungry Treat chip reads 🐠1 · sure (hard bar B: short)');
    env.window.CBBefriend.choose(b, 'treat');
    check(!!b.befriendResult && b.befriendResult.right === false && b.befriendResult.sure === true, lang + ': non-Hungry Treat always befriends, as a sure pick');
    check(env.window.State.S.fish === 4, lang + ': sure Treat costs 1 fish (5 → ' + env.window.State.S.fish + ')');
  }
  for (const [fish, mood] of [[0, 'playful'], [0, 'hungry'], [0, 'shy']]) {
    const env = load(lang, { fish }); const b = openCard(env, { mood });
    const chip = treatChip(cardHtml(env));
    check((zh ? /求它跟你走[ ·]*免费 · 无 S/ : /Ask it along[ ·]*free · no S/).test(chip), `${lang}: ${fish} fish on a ${mood} cat: Treat reads ask-along`);
    env.window.CBBefriend.choose(b, 'treat');
    check(!!b.befriendResult && b.befriendResult.askAlong === true && b.befriendResult.right === false, `${lang}: ${fish} fish ${mood}: ask-along befriends, never a right read`);
    check(env.window.State.S.fish === fish, `${lang}: ask-along spends no fish`);
  }
  {
    const env = load(lang, { fish: 5 }); openCard(env, { mood: 'shy' });
    const html = cardHtml(env);
    const free = ['play', 'soothe'].every(id => (zh ? /免费/ : /free/i).test((html.match(new RegExp('data-approach="' + id + '"[\\s\\S]*?</button>')) || [''])[0]));
    check(free, lang + ': Play and Soothe stay free');
  }
  // 3. Fish payout by outcome (grade S unless said).
  const pay = (setup, grade = 'S') => {
    const env = load(lang, { fish: setup.fish ?? 5 }); const b = openCard(env, { mood: setup.mood });
    env.window.CBBefriend.choose(b, setup.pick);
    if (setup.second) { b.befriendPick = null; b.startCaptureSeq(); b.befriendPick.openedAt = -1e9; env.window.CBBefriend.choose(b, setup.second); }
    b.testGrade = grade;
    return new env.Game().gradeBattle(b);
  };
  {
    const o = pay({ mood: 'playful', pick: 'play' }, 'S');
    check(o.bonusFish === 3, lang + ': right free read with S pays +3 fish (got ' + o.bonusFish + ')');
    const a = pay({ mood: 'shy', pick: 'soothe' }, 'A');
    check(a.bonusFish === 2, lang + ': right free read with A pays +2 fish (got ' + a.bonusFish + ')');
    const h = pay({ mood: 'hungry', pick: 'treat' }, 'S');
    check(h.bonusFish === 1, lang + ': Hungry Treat with S pays +1 (the S), no read bonus (got ' + h.bonusFish + ')');
    const s = pay({ mood: 'playful', pick: 'treat' }, 'S');
    check(s.bonusFish === 0 && s.grade !== 'S', lang + ': sure Treat pays +0 fish and no S (got ' + s.bonusFish + ', ' + s.grade + ')');
    const k = pay({ mood: 'playful', pick: 'treat', fish: 0 }, 'S');
    check(k.bonusFish === 0 && k.grade !== 'S' && k.bonusCoins === 0, lang + ': ask-along pays +0 fish, no S, no coins (got ' + k.bonusFish + ', ' + k.grade + ', ' + k.bonusCoins + ')');
    const w = pay({ mood: 'playful', pick: 'soothe', second: 'play' }, 'A');
    check(w.bonusFish === 0, lang + ': wrong first pick then second try pays +0 fish (got ' + w.bonusFish + ')');
    const c = pay({ mood: 'playful', pick: 'play' }, 'B');
    check(c.bonusFish === 2, lang + ': right free read pays +2 whatever the grade (B, got ' + c.bonusFish + ')');
  }
  // 4. No time-Hungry; encounter 1 Hungry; encounter 2 never Hungry.
  {
    const env = load(lang, { element: 'fire', catchCount: 3 });
    const b = new env.CaptureBattle(); b.wild = { id: 'x' }; b.enemies = [{ alive: true, hp: 10, maxhp: 10 }]; b.game = { toast() {} };
    b.t = 29; b.update(1 / 60);
    check(b.vipMood.mood === 'playful', lang + ': enc 4 fire cat is Playful at 29 s');
    b.t = 90; b.update(1 / 60);
    check(b.vipMood.mood === 'playful', lang + ': enc 4 stays Playful at 90 s: no time rule (got ' + b.vipMood.mood + ')');
  }
  {
    const env = load(lang, { element: 'fire', catchCount: 0 });
    const b = new env.CaptureBattle(); b.wild = { id: 'x' }; b.enemies = [{ alive: true, hp: 10, maxhp: 10 }]; b.game = { toast() {} };
    b.t = 1; b.update(1 / 60); b.perfectDodges = 2; b.combo = 9; b.update(1 / 60);
    check(b.vipMood.mood === 'hungry', lang + ': enc 1 is a Hungry cat and stays Hungry (got ' + b.vipMood.mood + ')');
  }
  {
    // Hard bar A (DIFFICULTY.md rev 2, day7): encs 2-3 add the Duo and the dodge lesson, so their cards stay Hungry and
    // pinned; enc 4 is the first read and is never Hungry.
    for (const [el, cc] of [['grass', 1], ['fire', 1], ['grass', 2], ['fire', 2]]) {
      const e2 = load(lang, { element: el, catchCount: cc });
      const b2 = new e2.CaptureBattle(); b2.wild = { id: 'x' }; b2.enemies = [{ alive: true, hp: 10, maxhp: 10 }]; b2.game = { toast() {} };
      b2.t = 1; b2.update(1 / 60); const f2 = b2.vipMood.mood; b2.t = 60; b2.update(1 / 60);
      check(f2 === 'hungry' && b2.vipMood.mood === 'hungry' && b2.vipMood.pinned === true, lang + ': enc ' + (cc + 1) + ' (' + el + ') stays Hungry and pinned (start ' + f2 + ', at 60 s ' + b2.vipMood.mood + ')');
    }
    const env = load(lang, { element: 'grass', catchCount: 3 });
    const b = new env.CaptureBattle(); b.wild = { id: 'x' }; b.enemies = [{ alive: true, hp: 10, maxhp: 10 }]; b.game = { toast() {} };
    b.t = 1; b.update(1 / 60); const first = b.vipMood.mood; b.t = 60; b.update(1 / 60);
    check(first !== 'hungry' && b.vipMood.mood !== 'hungry', lang + ': enc 4 is never Hungry (start ' + first + ', at 60 s ' + b.vipMood.mood + ')');
  }
  // 6. Encounter 1 used to light the matching card; rule J2 (director 22:07Z cond. 1) lights the mood bubble instead (J checks below).
  // Enc 3: the coach line names the price.
  {
    const env = load(lang, { catchCount: 3, fish: 5 }); openCard(env, { mood: 'playful' });
    check((zh ? /看不准？花 🐠1 一定成功/ : /Not sure\? 🐠1 always works/).test(cardHtml(env)), lang + ': enc 3 card coaches the sure-Treat price');
  }
}
// day5 item 1: nerve.
{
  const env = load('zh', { catchCount: 3, element: 'fire' });
  const B = env.window.CBBefriend;
  check(typeof B.nerveOf === 'function', 'CBBefriend.nerveOf exists');
  if (typeof B.nerveOf === 'function') {
    const data = fs.readFileSync(root + 'data.js', 'utf8');
    const ids = [...data.matchAll(/\{ id: '([a-z_0-9]+)',[^}]*rarity: '(\w+)'/g)].map(m => [m[1], m[2]]);
    const nerves = new Set(ids.map(([id]) => B.nerveOf({ id })));
    check(nerves.has(1) && nerves.has(2) && nerves.has(3), 'breeds have nerves 1, 2 and 3 (' + [...nerves].join() + ')');
    const nN = ids.filter(([, r]) => r === 'N').map(([id]) => B.nerveOf({ id }));
    check(nN.filter(n => n === 1).length <= nN.length / 2, 'at most half the N breeds turn Shy on one burst (' + nN.join() + ')');
    const id = ids.map(([i]) => i).find(i => B.nerveOf({ id: i }) === 2);
    const b = new env.CaptureBattle(); b.wild = { id }; b.enemies = [{ alive: true, hp: 100, maxhp: 100 }]; b.game = { toast() {} };
    b.t = 1; b.update(1 / 60);
    check(b.vipMood.mood === 'playful', 'nerve-2 fire cat starts Playful');
    // day5c (director rev 148, item 5): only a FINISHING Ultimate fills a pip.
    b.ultimate(); b.enemies[0].hp = 60; b.t = 1.5; b.update(1 / 60); b.t = 3; b.update(1 / 60);
    check(b.vipMood.mood === 'playful' && (b.vipMood.shyPips || 0) === 0, 'a mid-fight Ultimate on a nerve-2 cat: still Playful, 0 pips (' + b.vipMood.mood + ', ' + b.vipMood.shyPips + ')');
    b.t = 4; b.ultimate(); b.enemies[0].hp = 0; b.startCaptureSeq();
    check(b.vipMood.mood === 'playful' && b.vipMood.shyPips === 1, 'a finishing Ultimate: 1 pip, still Playful (' + b.vipMood.mood + ', ' + b.vipMood.shyPips + ')');
    b.vipMood.shyPips = 1; const b2 = b; b2.befriendPick = null; b2.befriendResult = null; b2.t = 8; b2.ultimate(); b2.startCaptureSeq();
    check(b2.vipMood.mood === 'shy', 'the second finishing Ultimate turns it Shy (' + b2.vipMood.mood + ')');
  }
  // Director 18:28Z: only an Ultimate finish fills a pip. A Duo finish or a heavy combo leaves the pips unchanged.
  for (const lang of ['zh', 'en']) {
    const env2 = load(lang, { catchCount: 3, element: 'fire' }); const B2 = env2.window.CBBefriend;
    const data2 = fs.readFileSync(root + 'data.js', 'utf8');
    const id3 = [...data2.matchAll(/\{ id: '([a-z_0-9]+)'/g)].map(m => m[1]).find(i => B2.nerveOf({ id: i }) === 3);
    const mk = () => { const b = new env2.CaptureBattle(); b.wild = { id: id3 }; b.enemies = [{ alive: true, hp: 100, maxhp: 100 }]; b.game = { toasts: [], toast(m) { this.toasts.push(String(m)); } }; b.t = 1; b.update(1 / 60); return b; };
    const d = mk(); d.duoCinematic = { t: 1 }; d.enemies[0].hp = 30; d.t = 1.6; d.update(1 / 60); d.duoCinematic = null; d.t = 2; d.update(1 / 60);
    check((d.vipMood.shyPips || 0) === 0, lang + ': a Duo finish (−70% spirit) leaves the pips unchanged (' + (d.vipMood.shyPips || 0) + ')');
    const c = mk(); c.combo = 12; c.enemies[0].hp = 40; c.t = 1.8; c.update(1 / 60);
    check((c.vipMood.shyPips || 0) === 0, lang + ': a heavy combo (−60% spirit, combo 12) leaves the pips unchanged (' + (c.vipMood.shyPips || 0) + ')');
    const u = mk(); u.ultimate(); u.ultCinematic = { t: 1 }; u.t = 1.2; u.update(1 / 60);
    check((u.vipMood.shyPips || 0) === 0, lang + ': no pip during the Ultimate cut-in');
    u.ultCinematic = null; u.enemies[0].hp = 70; u.t = 1.6; u.update(1 / 60); u.t = 3; u.update(1 / 60);
    check((u.vipMood.shyPips || 0) === 0, lang + ': day5c: a mid-fight Ultimate (spirit 70% after) leaves the pips unchanged (' + (u.vipMood.shyPips || 0) + ')');
    const u2 = mk(); u2.ultimate(); u2.ultCinematic = { t: 1 }; u2.t = 1.2; u2.update(1 / 60); u2.ultCinematic = null; u2.t = 1.5; u2.update(1 / 60);
    u2.enemies[0].hp = 0; u2.t = 1.9; u2.startCaptureSeq();
    check(u2.vipMood.shyPips === 1 && /必杀吓到它了（1\/3）|flinched at the Ultimate \(1\/3\)/.test(u2.game.toasts.join('|')), lang + ': an Ultimate whose hit empties the spirit just after the cut-in adds 1 pip and says so (' + u2.vipMood.shyPips + ')');
    const f = mk(); f.ultimate(); f.enemies[0].hp = 0; f.startCaptureSeq();
    check(f.vipMood.shyPips === 1, lang + ': an Ultimate that empties the spirit counts before the card opens (' + f.vipMood.shyPips + ')');
  }
  check(typeof B.startMood === 'function' && B.startMood({ id: 'x' }) === env.window.CBBefriend.temperament({ id: 'x' }), 'startMood is exposed for the prep card');
}
// day5 P1 (director): from encounter 3 the second card needs the right read or a sure Treat, says the stake, and a
// second miss sends the cat back to the grass (it returns next visit). Encounters 1-2 keep the free second try.
for (const lang of ['zh', 'en']) {
  const zh = lang === 'zh';
  const second = (catchCount, fish, first, then) => {
    const env = load(lang, { catchCount, fish }); const b = openCard(env, { mood: 'playful' });
    let finished = null; b.finish = w => { finished = w; };
    env.window.CBBefriend.choose(b, first);
    b.befriendPick = null; b.startCaptureSeq(); b.befriendPick.openedAt = -1e9;
    const html = cardHtml(env);
    env.window.CBBefriend.choose(b, then);
    return { b, html, finished, fish: env.window.State.S.fish };
  };
  const s1 = second(4, 5, 'soothe', 'treat');
  check((zh ? /再错一次它就跑了 · 🐠1 一定成功/ : /Miss again and it runs · 🐠1 is sure/).test(s1.html), lang + ': enc 5 second card says the stake');
  check(/data-approach="treat"[^>]*class="[^"]*is-pulse/.test(s1.html), lang + ': the sure-Treat chip pulses on the second card');
  check(s1.b.befriendResult?.sure === true && s1.fish === 4, lang + ': enc 5 second card: a sure Treat befriends for 🐠1');
  const s2 = second(4, 5, 'soothe', 'play');
  check(s2.b.befriendResult?.right === false && !!s2.b.befriendResult && !s2.b.vipRunaway, lang + ': enc 5 second card: the right read befriends (no S)');
  const env = load(lang, { catchCount: 4, fish: 5 }); const b = openCard(env, { mood: 'playful' });
  let finished = null; b.finish = w => { finished = w; };
  env.window.CBBefriend.choose(b, 'soothe'); b.befriendPick = null; b.startCaptureSeq(); b.befriendPick.openedAt = -1e9;
  // A second miss: Play on a cat that is now Shy.
  b.vipMood.mood = 'shy'; env.window.CBBefriend.choose(b, 'play');
  check(b.vipRunaway === true && finished === false && !b.befriendResult, lang + ': enc 5 second miss: the cat runs off into the grass');
  // enc23 zh probe at 8d96f8019: Play was wrong on a Shy cat, a dodge then made it Playful, and the second card kept
  // Play disabled, so the right read could not be picked. A tried approach that is right for the mood now stays open.
  for (const cc of [1, 2]) {
    const env3 = load(lang, { catchCount: cc, fish: 5 }); const b3 = openCard(env3, { mood: 'shy' });
    b3.finish = () => {};
    env3.window.CBBefriend.choose(b3, 'play'); b3.vipMood.mood = 'playful';
    b3.befriendPick = null; b3.startCaptureSeq(); b3.befriendPick.openedAt = -1e9;
    const h3 = cardHtml(env3);
    check(/data-approach="play"/.test(h3) && !/data-approach="play"[^>]*disabled/.test(h3), lang + ': enc ' + (cc + 1) + ' second card: Play stays open once the cat turned Playful');
    check(/data-approach="soothe"[^>]*disabled/.test(h3) === false, lang + ': enc ' + (cc + 1) + ' second card: Soothe was never tried, so it is open');
    env3.window.CBBefriend.choose(b3, 'play');
    check(!!b3.befriendResult && !b3.vipRunaway, lang + ': enc ' + (cc + 1) + ' second card: Play on the now-Playful cat befriends');
  }
  // First-play steer (PA 12-24): the first stake second miss of a save is forgiven once, and the card says so first.
  {
    const env = load(lang, { catchCount: 4, fish: 5, grace: false }); const b = openCard(env, { mood: 'playful' });
    let finished = null; b.finish = w => { finished = w; };
    env.window.CBBefriend.choose(b, 'soothe'); b.befriendPick = null; b.startCaptureSeq(); b.befriendPick.openedAt = -1e9;
    const html = cardHtml(env);
    check((zh ? /再错也没事：这次它原谅你，以后再错就跑/ : /Miss again\? It forgives you this once; next time it runs/).test(html) && !(zh ? /再错一次它就跑了/ : /Miss again and it runs/).test(html), lang + ': enc 5 first stake card (grace left) says the miss is forgiven this once');
    b.vipMood.mood = 'shy'; env.window.CBBefriend.choose(b, 'play');
    check(!b.vipRunaway && finished === null && !!b.befriendResult && b.befriendResult.right === false && env.window.State.S.vipRunGrace === 1, lang + ': enc 5 first stake second miss: forgiven, it comes along unsure and the grace is spent');
    const b2 = openCard(env, { mood: 'playful' }); let fin2 = null; b2.finish = w => { fin2 = w; };
    env.window.CBBefriend.choose(b2, 'soothe'); b2.befriendPick = null; b2.startCaptureSeq(); b2.befriendPick.openedAt = -1e9;
    check((zh ? /再错一次它就跑了/ : /Miss again and it runs/).test(cardHtml(env)), lang + ': after the grace the next stake card says the stake again');
    b2.vipMood.mood = 'shy'; env.window.CBBefriend.choose(b2, 'play');
    check(b2.vipRunaway === true && fin2 === false && !b2.befriendResult, lang + ': after the grace a second miss runs off');
  }
  // Fight 5 only (choice bot: always-read stays >= 5% below mixed): a fresh save that reaches fight 6 is not forgiven.
  {
    const env = load(lang, { catchCount: 5, fish: 5, grace: false }); const b = openCard(env, { mood: 'playful' });
    let finished = null; b.finish = w => { finished = w; };
    env.window.CBBefriend.choose(b, 'soothe'); b.befriendPick = null; b.startCaptureSeq(); b.befriendPick.openedAt = -1e9;
    check((zh ? /再错一次它就跑了/ : /Miss again and it runs/).test(cardHtml(env)) && !(zh ? /这次它原谅你/ : /forgives you this once/).test(cardHtml(env)), lang + ': enc 6 stake card on a fresh save says the stake (no forgive after fight 5)');
    b.vipMood.mood = 'shy'; env.window.CBBefriend.choose(b, 'play');
    check(b.vipRunaway === true && finished === false && !b.befriendResult && !env.window.State.S.vipRunGrace, lang + ': enc 6 second miss on a fresh save runs off');
  }
  const e2 = second(1, 5, 'soothe', 'treat');
  check(!!e2.b.befriendResult && !e2.b.vipRunaway && e2.fish === 5, lang + ': enc 2 second try stays free and always befriends (B2)');
}
{
  const w = fs.readFileSync(root + 'world.js', 'utf8'), g = fs.readFileSync(root + 'game.js', 'utf8');
  check(/State\.S\.vipRunaway/.test(w) && /vipRunaway=\{id:b\.wild\.id/.test(g), 'a runaway comes back at the same bush next visit (world.js / game.js)');
  check(/它躲回草丛了 · 下次再来/.test(g), 'the runaway line is shown');
}
// Item 7 (scorer A at 817b7664 en #012): the starter 疾扑冲刺 has no learned skill and takes skillE's classic-pounce
// path; that path, a learned pounce and a learned dash all call the 「💨 冲刺！」 callout.
{
  const bt = fs.readFileSync(root + 'battle.js', 'utf8');
  const se = bt.slice(bt.indexOf('  skillE(f, aim) {'), bt.indexOf('  skillE(f, aim) {') + 1800);
  check(/starterEPounce[\s\S]*?this\.dashCallout\(f,col\)/.test(se), 'the starter Dash Pounce (no learned E) shows the dash callout');
  check(/sk\.kind==='pounce'\)this\.dashCallout/.test(se), 'a learned pounce shows the dash callout');
  check(/kind === 'dash'\) \{\s*this\.dashCallout\(f,col\)/.test(bt), 'a learned dash shows the dash callout');
}
// Item 5 (day5 duo-tag probe: 8 overlaps at 390, 6 at 320): the wild card is re-placed until it clears every HUD
// box, so a card pushed below the Ultimate meter does not land on the Duo panel.
{
  const bt = fs.readFileSync(root + 'battle.js', 'utf8');
  check(/for\(let k=0,box;k<6&&\(box=hits\(x,y\)\);k\+\+\)/.test(bt), 'the wild card placement repeats until it clears every HUD box');
}
// Supervisor at b081f4322: the runaway has its own result card (no combat tips), one toast, no retry flag; the stake
// card at 0 fish does not offer the 🐠1 Treat; the own-cat outline is updated before the Duo/Ultimate lines return.
{
  const g = fs.readFileSync(root + 'game.js', 'utf8'), u = fs.readFileSync(root + 'ui.js', 'utf8'), v = fs.readFileSync(root + 'vip-befriend.js', 'utf8');
  const rec = u.slice(u.indexOf('openBattleRecoveryResult(recovery,battle){'), u.indexOf('openBattleRecoveryResult(recovery,battle){') + 1400);
  check(/if\(battle\?\.vipRunaway\)\{[\s\S]*?它躲回草丛了[\s\S]*?还是它（同一品种）[\s\S]*?return;/.test(rec) && /It hid in the grass[\s\S]*?it will be there \(the same breed\)/.test(rec) && !/同一片草丛|same bush/.test(rec), 'K4: the runaway result card says it hid and it comes back (还是它 / it will be there, the same breed), not "the same bush" (H2: the nearest free bush is used) (zh/en)');
  check(!/它躲回草丛了/.test(v), 'the runaway toast is said once (game.js), not again in vip-befriend.js');
  check(/if\(!b\.vipRunaway\)this\._lastBattleLost = true/.test(g), 'a runaway is not a combat loss: the next fight is not a retry');
  check(/mode==='none'\?\(E\?'Miss again and it runs · no fish: read its mood':'再错一次它就跑了 · 小鱼干不够：读准心情'\)/.test(v), 'the stake card at 0 fish says read its mood, not 🐠1');
  const gl = g.slice(g.indexOf('  _battleGoalLineInner(b){'), g.indexOf('  _battleGoalLineInner(b){') + 2200);
  check(gl.indexOf('b._meFarOutline=manual') > 0 && gl.indexOf('b._meFarOutline=manual') < gl.indexOf('b.duoReady?.()'), 'the own-cat outline is updated before the Duo-ready line returns');
  const w = fs.readFileSync(root + 'world.js', 'utf8');
  check(/this\.bushes\.filter\(safe\)\.length\?this\.bushes\.filter\(safe\)/.test(w), 'a runaway returns at the nearest free bush');
}
// Director rev 120 (day5b): a cat your Ultimate turned Shy can be Soothed, with no S and no read fish; a naturally Shy
// cat keeps the full S. The card says it before the pick; the Ultimate-ready line says the cost before it is used.
for (const lang of ['zh', 'en']) {
  const zh = lang === 'zh';
  const data3 = fs.readFileSync(root + 'data.js', 'utf8');
  const ids3 = [...data3.matchAll(/\{ id: '([a-z_0-9]+)'/g)].map(m => m[1]);
  {
    const env = load(lang, { catchCount: 3, element: 'fire' }); const B = env.window.CBBefriend;
    const id1 = ids3.find(i => B.nerveOf({ id: i }) === 1);
    const b = new env.CaptureBattle(); b.wild = { id: id1 }; b.enemies = [{ alive: true, hp: 100, maxhp: 100 }];
    b.game = { toasts: [], toast(m) { this.toasts.push(String(m)); }, refreshHUD() {} }; b.t = 1; b.update(1 / 60);
    b.ultimate(); b.enemies[0].hp = 0; b.startCaptureSeq(); if (b.befriendPick) b.befriendPick.openedAt = -1e9;
    const html = cardHtml(env);
    check(b.vipMood.mood === 'shy' && (zh ? /被必杀吓到了 · 安抚能收服，但拿不到 S/ : /Scared by your Ultimate · Soothe befriends it, but no S/).test(html), lang + ': an Ultimate-scared cat: the card says no S before the pick');
    B.choose(b, 'soothe');
    const out = new env.Game().gradeBattle(Object.assign(b, { testGrade: 'S' }));
    check(!!b.befriendResult && b.befriendResult.readFish === 0 && out.grade === 'A' && out.bonusFish === 0, lang + ': Soothe befriends the scared cat: no read fish, no S (' + out.grade + ', fish ' + out.bonusFish + ')');
  }
  {
    const env = load(lang, { catchCount: 3, element: 'water' }); const B = env.window.CBBefriend;
    const b = openCard(env, {}); // a water cat starts Shy on its own
    const html = cardHtml(env);
    check(b.vipMood.mood === 'shy' && !/被必杀吓到了|Scared by your Ultimate/.test(html), lang + ': a naturally Shy cat: no scared line');
    B.choose(b, 'soothe');
    const out = new env.Game().gradeBattle(Object.assign(b, { testGrade: 'S' }));
    check(b.befriendResult?.readFish === 2 && out.grade === 'S', lang + ': a naturally Shy cat keeps the full S and read fish for a right Soothe (' + out.grade + ', ' + b.befriendResult?.readFish + ')');
    check(!/cbb-foot/.test(html), lang + ': hard bar B (day7): the card has no reward footer');
  }
  {
    const env = load(lang, { catchCount: 3, fish: 5, element: 'grass' });
    const b = new env.CaptureBattle(); b.wild = { id: 'x' }; b.enemies = [{ alive: true, hp: 10, maxhp: 10 }]; b.t = 1;
    b.game = { toasts: [], toast(m) { this.toasts.push(String(m)); }, refreshHUD() {} }; b.update(1 / 60);
    b.vipMood.mood = 'hungry'; b.perfectDodges = 1; b.t = 5; b.update(1 / 60);
    b.openNow = true; b.update(1 / 60);
    const html = cardHtml(env);
    check((zh ? /💭 险险躲开了 → 心情变了：想玩/ : /💭 Close dodge → Mood changed: Playful/).test(b.game.toasts.join('|')), lang + ': H1: the mood-change line names its cause (a close dodge)');
    check(b.vipMood.mood === 'playful' && (zh ? /心情刚变了 · 看不准就 🐠1 一定成功/ : /Mood just changed · not sure\? 🐠1 is sure/).test(html), lang + ': a first card right after a mood change offers the sure Treat');
    check(/data-approach="treat"[^>]*class="[^"]*is-pulse/.test(html) && !/再错一次它就跑了|Miss again and it runs/.test(html), lang + ': the sure chip pulses, and the first card makes no runaway threat');
  }
}
{
  const v = fs.readFileSync(root + 'vip-befriend.js', 'utf8'), g = fs.readFileSync(root + 'game.js', 'utf8');
  check(/ if\(false&&S&&!S\.cbFishTipSeen/.test(v) && !/免费读对 \+2/.test(v), 'C RETURN item 3 (D5): the HUD fish tip that sat under the Resonance panel no longer shows');
  check(/left<=1\?\(zh\?'💥 必杀就绪：收尾快，但会吓到它'/.test(g) && /Ult ready: fast finish, but it scares it/.test(g), 'the Ultimate-ready line says the cost (of a finishing Ultimate) before it is used');
  check(/会吓它（🙈 '\+\(\(m\.shyPips\|\|0\)\+1\)\+'\/'\+m\.nerve/.test(g) && /Ult ready: already Shy, no change/.test(g), 'hard bar B: the Ultimate-ready lines stay short (🙈 n/m, no line break)');
}
// day5b items 2-4 (scorer A at b081f432: en #026-#029, zh 060, zh 056, en #045).
{
  const g = fs.readFileSync(root + 'game.js', 'utf8'), u = fs.readFileSync(root + 'ui.js', 'utf8'), wm = fs.readFileSync(root + 'worldmap.js', 'utf8');
  check(/return this\.counterLine\(b,zh\)\|\|/.test(g) && /换它的 '\+el\+'系 来打/.test(g) && /没有克制'\+name\[wildEl\]\+'系的猫/.test(g) && /up top to switch/.test(g), 'item 2: 效果一般 names the counter cat and element, or says none (zh/en)');
  check(/队伍暂无克制：\$\{needStr\}克制 \$\{elName\[wildEl\]\}系，你还没有 \$\{needStr\}的猫/.test(u) && /none of your cats is \$\{needStr\}/.test(u), 'item 2: 队伍暂无克制 names the counter type and that no cat has it');
  check(/mapGoalTarget\(\)/.test(wm) && /去发光的圈：那里有野猫/.test(wm) && /Go to the glowing ring/.test(wm) && !/发光的草丛：/.test(wm) && /world\._goalMet=true/.test(wm), 'item 3: the map rings the nearest wild cat and the hint names the ring it draws (H2: spawns are cats, not bushes), for 25 s or until the first encounter');
  check(/b\.t-this\._goalHp\.t>1\.5\)return/.test(g) && /b\.t-this\._meFar\.since>1\.5;/.test(g), 'item 4: the out-of-range lines fire after 1.5 s');
}
// day5b items 5-7 (scorer A at b081f432: zh 018/035, en 034/036/039, en 021, zh 024, zh 032).
{
  const g = fs.readFileSync(root + 'game.js', 'utf8'), u = fs.readFileSync(root + 'ui.js', 'utf8'), bt = fs.readFileSync(root + 'battle.js', 'utf8');
  check(/if\(this\._captureBanner>0&&\(this\.captureSeq\|\|this\.befriendPick\|\|this\.befriendResult\)\)this\._captureBanner=0;/.test(bt), 'item 5: 「继续攻击，收服它！」 is gone once the card or 收服成功 is up');
  check(/className='card-toast'/.test(g) && /:scope > \.card-toast/.test(g), 'item 5: a toast while a panel is open goes to the one in-card slot');
  check(/body\.className='cr-body'/.test(u) && /card\.classList\.add\('cr-split'\)/.test(u), 'item 5: the result card text scrolls above its buttons, not under them');
  check(/drawDuoNotice\(ctx\)/.test(bt) && /双猫合击中…战斗放慢/.test(bt) && /Duo attack… time slows down/.test(bt), 'item 6: the Duo cut-in says 双猫合击中…');
  const order = bt.indexOf('this.drawMeRing(ctx);'), bang = bt.indexOf('this.drawWarnBangs(ctx);');
  check(order > 0 && order < bang && /drawMeRing\(ctx\)\{/.test(bt), 'item 7: your cat\'s ring is drawn after the effects');
}
// Rule H2 (playbook rev 4): the steer line says a CLOSE dodge (battle.js counts only a dodge within 40 px of a wild hit).
{
  const v = fs.readFileSync(root + 'vip-befriend.js', 'utf8'), bt = fs.readFileSync(root + 'battle.js', 'utf8');
  check(/险险躲开 → 想玩/.test(v) && /Close dodge → Playful/.test(v) && !/闪避 1 次|Dodge once/.test(v) && /if \(d < 40\) \{ perfect = true/.test(bt), 'H2: the steer line names the close dodge that actually changes the mood');
}
// 7. No hint names its answer.
{
  const answerWords = { play: /玩|逗|play/i, soothe: /安抚|抚摸|轻抚|sooth/i, treat: /鱼|喂|fish|treat|feed/i };
  const { window } = load('zh');
  for (const [id, M] of Object.entries(window.CBBefriend.MOODS)) {
    const re = answerWords[M.approach];
    check(!re.test(M.hintZh), `zh hint for ${id} does not name ${M.approach} (「${M.hintZh}」)`);
    check(!re.test(M.hintEn), `en hint for ${id} does not name ${M.approach} ("${M.hintEn}")`);
  }
}
// 5. 培养 below Lv 5: 🐠3 → exactly +1 level.
{
  const window = {};
  const ctx = { window, localStorage: { getItem() { return null; }, setItem() {}, removeItem() {} }, console, Math, Date, JSON, setTimeout, document: makeDom() };
  vm.createContext(ctx);
  try { vm.runInContext(fs.readFileSync(root + 'state.js', 'utf8'), ctx); } catch (e) { console.log('state.js load: ' + e.message); }
  const St = window.State;
  check(typeof St?.levelUpCost === 'function', 'State.levelUpCost exists');
  if (typeof St?.levelUpCost === 'function') {
    for (let lv = 1; lv <= 4; lv++) {
      const c = St.levelUpCost({ level: lv, xp: 0 });
      check(c.fish === 3 && c.xp === St.xpToNext(lv), `Lv ${lv}: 培养 is 🐠3 for exactly one level (fish ${c.fish}, xp ${c.xp}/${St.xpToNext(lv)})`);
    }
    const c5 = St.levelUpCost({ level: 5, xp: 0 }), per = 20 + 5 * 12;
    check(c5.fish === Math.ceil(St.xpToNext(5) / per) * 3, 'Lv 5+: the old XP rule stands (fish ' + c5.fish + ')');
  }
}
// Guide step 4/5 is 培养; the workshop keeps one idle-cat line.
{
  const g = fs.readFileSync(root + 'game.js', 'utf8');
  check(/kinds=\['pet','battle','duo','train','map'\]/.test(g), 'guide step 4/5 is 培养 (kind train)');
  check(/🐠3 → 升 1 级 · 下一场更快/.test(g) && /🐠3 → \+1 level · next fight faster/.test(g), 'guide 培养 card text in zh and en');
  check(/空闲的猫可以去工坊/.test(g + fs.readFileSync(root + 'ui.js', 'utf8')), 'workshop idle-cat line exists');
}

// ---- day5c (director rev 148; supervisor FAIL on e089343a8): rule H2 behavior probes, red first on e089343a8 ----
for (const lang of ['zh', 'en']) {
  const zh = lang === 'zh';
  // 1. Hungry first card: the foot says the right read costs 🐠1 (not 「不花鱼 · +2」).
  {
    const env = load(lang, { catchCount: 3, fish: 5 }); const b = openCard(env, { mood: 'hungry' });
    const html = cardHtml(env), foot = (html.match(/cbb-foot">([\s\S]*?)<br>/) || ['', ''])[1];
    check(!/cbb-foot/.test(html) && /data-approach="treat"[\s\S]*?cbb-price">🐠1</.test(html),
      lang + ': day5c 1 / hard bar B: no footer; the Hungry card\'s Treat button says it costs 🐠1');
    const fish0 = env.window.State.S.fish; env.window.CBBefriend.choose(b, 'treat');
    const pl = openCard(load(lang, { catchCount: 3, fish: 5 }), { mood: 'playful' });
    check(!!pl, lang + ': harness ok');
  }
  // 3. Mastery rematch: an Ultimate-scared cat says so on the card, and the foot names the lost S.
  {
    const env = load(lang, { catchCount: 3 }); const b = new env.CaptureBattle();
    b.wild = { id: 'x' }; b.enemies = [{ alive: true, hp: 10, maxhp: 10 }]; b.t = 1; b.masteryChallenge = true;
    b.game = { toasts: [], toast(m) { this.toasts.push(String(m)); }, refreshHUD() {} }; b.update(1 / 60);
    b.vipMood.mood = 'playful'; b.vipMood.nerve = 1; b.vipMood.shyPips = 0; b.ultimate(); b.enemies[0].hp = 0; b.startCaptureSeq();
    const html = cardHtml(env);
    check(b.vipMood.mood === 'shy' && (zh ? /被必杀吓到了 · 安抚能收服，但拿不到 S/ : /Scared by your Ultimate · Soothe befriends it, but no S/).test(html),
      lang + ': day5c 3: a mastery rematch card says the Ultimate scared it and the S is gone (' + b.vipMood.mood + ')');
  }
  // 4. Ult-Shy is sticky: a close dodge or an 8-hit combo after it does not set Playful, so 「拿不到 S」 comes true.
  {
    const env = load(lang, { catchCount: 3 }); const b = new env.CaptureBattle();
    b.wild = { id: 'x' }; b.enemies = [{ alive: true, hp: 100, maxhp: 100 }]; b.t = 1; b.game = { toasts: [], toast(m) { this.toasts.push(String(m)); } }; b.update(1 / 60);
    b.vipMood.mood = 'playful'; b.vipMood.nerve = 1; b.ultimate(); b.enemies[0].hp = 0; b.startCaptureSeq();
    const wasShy = b.vipMood.mood === 'shy' && b.vipMood.ultShy;
    // the wrong first read lets the fight go on
    env.window.CBBefriend.choose(b, 'play'); b.befriendPick = null; b.befriendResult = null; b.enemies[0].hp = 50; b.done = false;
    b.perfectDodges = (b.perfectDodges || 0) + 1; b.t = 3; b.update(1 / 60); b.combo = 9; b.t = 3.5; b.update(1 / 60);
    check(wasShy && b.vipMood.mood === 'shy' && b.vipMood.ultShy, lang + ': day5c 4: Ult-Shy stays Shy after a close dodge and an 8-hit combo (' + b.vipMood.mood + ')');
  }
  // 6. The 「！」 contact swipe: dodging it at the last moment counts as a close dodge (it never spawns a projectile).
  {
    const env = load(lang, { catchCount: 3 }); const b = new env.CaptureBattle();
    const me = { x: 200, y: 300, r: 20, dodgeCd: 0, alive: true };
    b.wild = { id: 'x' }; b.enemies = [{ alive: true, hp: 100, maxhp: 100, x: 240, y: 300, r: 20, swipeCd: 0.3 }]; b.t = 1; b.me = () => me; b.team = [me];
    b.game = { toasts: [], toast(m) { this.toasts.push(String(m)); } }; b.update(1 / 60); b.vipMood.mood = 'hungry';
    b.dodge(); b.t = 1.2; b.update(1 / 60);
    check(b.vipMood.mood === 'playful' && (zh ? /险险躲开了 → 心情变了：想玩/ : /Close dodge → Mood changed: Playful/).test(b.game.toasts.join('|')),
      lang + ': day5c 6: dodging the 「！」 swipe at the last moment makes it Playful and says why (' + b.vipMood.mood + ')');
    const far = new env.CaptureBattle(); const me2 = { x: 200, y: 300, r: 20, dodgeCd: 0, alive: true };
    far.wild = { id: 'x' }; far.enemies = [{ alive: true, hp: 100, maxhp: 100, x: 420, y: 300, r: 20, swipeCd: 0.3 }]; far.t = 1; far.me = () => me2; far.team = [me2];
    far.game = { toast() {} }; far.update(1 / 60); far.vipMood.mood = 'hungry'; far.dodge(); far.t = 1.2; far.update(1 / 60);
    check(far.vipMood.mood === 'hungry', lang + ': day5c 6: a dodge with no swipe close by does not change the mood');
  }
}
// 2. The idle failsafe never casts the Ultimate (nothing automatic fills 🙈). Run battle.js's own tickUltReminder.
{
  const src = fs.readFileSync(root + 'battle.js', 'utf8');
  const i = src.indexOf('tickUltReminder(dt){'); let j = src.indexOf('{', i), depth = 0, k = j;
  for (; k < src.length; k++) { if (src[k] === '{') depth++; else if (src[k] === '}' && --depth === 0) break; }
  const body = src.slice(j + 1, k);
  const fn = new Function('dt', 'window', body);
  let casts = 0; const toasts = [];
  const self = { autoMode: false, ultCinematic: null, ult: 100, _ultReadyBanner: 0, game: { toast: m => toasts.push(m) }, ultimate() { casts++; return true; } };
  for (let t = 0; t < 30; t += 0.1) fn.call(self, 0.1, { MorrowwishAudio: null, MorrowwishI18n: { get: () => 'zh' } });
  check(casts === 0, 'day5c 2: 30 s idle with the Ultimate ready never casts it (' + casts + ' casts, toasts ' + toasts.join('|') + ')');
}
// 3. The rematch prompt names its cost before the tap (H3), and the Ult-ready line in a rematch states it too.
{
  const ui = fs.readFileSync(root + 'ui.js', 'utf8'), gm = fs.readFileSync(root + 'game.js', 'utf8');
  check(/重赛的代价：用必杀收尾会吓到它，🙈 满了就拿不到 S/.test(ui) && /Rematch cost: finishing with the Ultimate scares it; when 🙈 is full, no S/.test(ui), 'day5c 3: the rematch prompt names the Ultimate cost (zh+en)');
  check(!/if\(b\.masteryChallenge\|\|!m\|\|m\.pinned\)return zh\?'💥 必杀已就绪：点「必杀技」'/.test(gm), 'day5c 3: the Ult-ready line in a rematch states the cost (not the plain line)');
}

// ---- day5d (director 21:44Z; supervisor FAIL at 7219bf566): red first on 7219bf566 ----
for (const lang of ['zh', 'en']) {
  const env = load(lang, { catchCount: 3 }); const B = env.window.CBBefriend;
  const mk = () => { const b = new env.CaptureBattle(); b.wild = { id: 'x' }; b.enemies = [{ alive: true, hp: 100, maxhp: 100, x: 300, y: 300, r: 20 }];
    b.game = { toasts: [], toast(m) { this.toasts.push(String(m)); } }; b.t = 1; b.update(1 / 60); b.vipMood.mood = 'playful'; b.vipMood.nerve = 1; b.vipMood.shyPips = 0; return b; };
  // 1a. A mid-fight Ultimate, then a held-attack hit empties the spirit 0.3 s later: the KO is not the Ultimate's, no pip.
  { const b = mk(); b.ultimate(); b.t = 1.2; b.update(1 / 60); b.resolveHit(b.enemies[0], 'me', { power: 1 }); b.enemies[0].hp = 0; b.t = 1.3; b.startCaptureSeq();
    check((b.vipMood.shyPips || 0) === 0 && b.vipMood.mood === 'playful', lang + ': day5d 1: a held-attack KO 0.3 s after a mid-fight Ultimate fills no pip (' + (b.vipMood.shyPips || 0) + ')'); }
  // 1b. A slow Ultimate payload (2 s after the cast) whose hit empties the spirit: the KO is the Ultimate's, 1 pip.
  { const b = mk(); b.ultimate(); for (let t = 1.1; t < 3; t += 0.1) { b.t = t; b.update(0.1); }
    b.resolveHit(b.enemies[0], 'me', { ultCost: 100 }); b.enemies[0].hp = 0; b.t = 3.1; b.startCaptureSeq();
    check(b.vipMood.shyPips === 1 && b.vipMood.mood === 'shy', lang + ': day5d 1: a slow Ultimate payload that lands the KO fills the pip (' + b.vipMood.shyPips + ')'); }
  // 3. The swipe-dodge window is the whole 「！」 cue: swipe wind-up 0 < swipeCd < 0.7 within 170 px, or a telegraph.
  const dodgeAt = (e) => { const b = new env.CaptureBattle(); const me = { x: 200, y: 300, r: 20, dodgeCd: 0, alive: true };
    b.wild = { id: 'x' }; b.enemies = [{ alive: true, hp: 100, maxhp: 100, r: 20, ...e }]; b.t = 1; b.me = () => me; b.team = [me];
    b.game = { toast() {} }; b.update(1 / 60); b.vipMood.mood = 'hungry'; b.dodge(); b.t = 1.2; b.update(1 / 60); return b.vipMood.mood; };
  check(dodgeAt({ x: 350, y: 300, swipeCd: 0.6 }) === 'playful', lang + ': day5d 3: dodging at the 「！」 from 150 px (swipeCd .6) counts');
  check(dodgeAt({ x: 600, y: 300, swipeCd: 2, telegraph: 0.5 }) === 'playful', lang + ': day5d 3: dodging a telegraphed lunge (「！」 shown) counts');
  check(dodgeAt({ x: 230, y: 300, swipeCd: 0 }) === 'hungry', lang + ': day5d 3: a dodge next to a cat with no 「！」 (swipeCd 0) does not count');
  check(dodgeAt({ x: 380, y: 300, swipeCd: 0.6 }) === 'hungry', lang + ': day5d 3: no 「！」 beyond 170 px, no count');
}
// One 「！」 predicate (director 21:50Z, H2): the drawn cue, the coach slow and the counted dodge all call warnCue.
{
  const bsrc = fs.readFileSync(root + 'battle.js', 'utf8'), vsrc = fs.readFileSync(root + 'vip-befriend.js', 'utf8');
  const draw = bsrc.slice(bsrc.indexOf('this._warnBangs=[];'), bsrc.indexOf('this._warnBangs=[];') + 600);
  check(/  warnCue\(e, me\) \{/.test(bsrc) && /const warn=this\.warnCue\(e,me\);/.test(draw) && /_coachSlow=!!me&&\(this\.enemies\|\|\[\]\)\.some\(e=>this\.warnCue\(e,me\)\)/.test(bsrc)
    && /some\(e=>this\.warnCue\(e,who\)\)/.test(vsrc) && !/swipeCd<\.7/.test(vsrc), 'day5d: the 「！」 cue, the coach slow and the counted dodge call one predicate (warnCue)');
}
// 2. The coach dodge-step slow never pauses the step-skip timer, and it is capped (fight 1 cannot stretch).
{
  const bsrc = fs.readFileSync(root + 'battle.js', 'utf8');
  check(!/c\._stepT=Math\.max\(0,\(c\._stepT\|\|0\)-1\/60\)/.test(bsrc) && /_coachSlowT/.test(bsrc), 'day5d 2: the coach slow keeps the step-skip timer running and has a cap');
}
// Amber: the skill / idle lines never hide a 🎯 goal: they keep the goal words in the same line.
{
  const g = fs.readFileSync(root + 'game.js', 'utf8');
  check(/✨ 点亮起的「'\+name\+'」打空斗志/.test(g) && /👊 按住右边空白处攻击，打空斗志/.test(g) && /isDefaultGoal/.test(g), 'day5d amber: the skill and idle lines replace only the plain goal line and keep 「打空斗志」');
}
// ---- rule J (director 22:03Z + 22:07Z conditions; GAMEPLAY-PLAN rev 7): red first on 0dbf0396a ----
for (const lang of ['zh', 'en']) {
  const zh = lang === 'zh';
  { // J2 cond. 1: fight 1 lights the mood bubble (the source of the answer), never a card, with one <= 8-word line.
    const env = load(lang, { catchCount: 0, fish: 5 }); openCard(env, {});
    const html = cardHtml(env);
    const litCards = (html.match(/data-approach="\w+"[^>]*class="[^"]*is-(lit|dim)/g) || []).length;
    check(litCards === 0, lang + ': J2: the fight-1 card lights no card (' + litCards + ' lit or dim)');
    check(/class="cbb-mood is-lit"/.test(html), lang + ': J2: the fight-1 card lights the mood bubble');
    check((zh ? /看它的心情，选同色的卡/ : /Read its mood, pick the same color/).test(html) && !(zh ? /它饿了：喂小鱼干/ : /It's hungry: give a fish/).test(html),
      lang + ': J2: the fight-1 line teaches the read without naming the answer');
    const foot = (html.match(/<p class="cbb-foot">([\s\S]*?)<\/p>/) || [, ''])[1];
    check(!/cbb-foot/.test(html), lang + ': J2 / hard bar B: the fight-1 card has no footer, so nothing names the answer');
    const col = id => ((html.match(new RegExp('data-approach="' + id + '"[^>]*style="--mood:(#[0-9a-f]+)')) || [])[1]);
    const M = env.window.CBBefriend.MOODS;
    check(col('treat') === M.hungry.color && col('play') === M.playful.color && col('soothe') === M.shy.color,
      lang + ': J2: each card wears its mood color, so 「同色」 is true (' + [col('treat'), col('play'), col('soothe')].join() + ')');
  }
  { // J2: the S needs the read and no Ultimate finish, in fight 1 too (its mood is pinned, so no pip fills).
    const sim = (pick, ult) => { const env = load(lang, { catchCount: 0, fish: 5 }); const b = new env.CaptureBattle();
      b.wild = { id: 'x' }; b.enemies = [{ alive: true, hp: 10, maxhp: 10 }]; b.t = 1; b.game = { toast() {}, refreshHUD() {} };
      b.update(1 / 60); if (ult) b.ultimate(); else b.resolveHit(b.enemies[0], 'me', { power: 1 });
      b.openNow = true; b.update(1 / 60); b.befriendPick.openedAt = -1e9;
      const right = env.window.CBBefriend.MOODS[b.vipMood.mood].approach;
      env.window.CBBefriend.choose(b, pick === 'right' ? right : pick === 'wrong' ? env.window.CBBefriend.APPROACHES.find(a => a.id !== right).id : pick(right));
      if (b.befriendPick) { b.befriendPick.openedAt = -1e9; env.window.CBBefriend.choose(b, right); }
      return new env.Game().gradeBattle(b).grade; };
    check(sim('right', false) === 'S', lang + ': J2: fight 1, right read, no Ultimate → S');
    check(sim('right', true) !== 'S', lang + ': J2: fight 1, right read but an Ultimate KO → no S (' + sim('right', true) + ')');
    check(sim('wrong', false) !== 'S', lang + ': J2: fight 1, wrong first read → no S');
    // Bot (GAMEPLAY-PLAN J2 bars), 200 seeds, combat grade S assumed (testGrade): careful vs sloppy.
    let rnd = 7; const r = () => ((rnd = (rnd * 1103515245 + 12345) % 2147483648) / 2147483648);
    let careful = 0, sloppy = 0; const N = 200;
    for (let i = 0; i < N; i++) { if (sim('right', false) === 'S') careful++;
      const ids = ['play', 'soothe', 'treat']; if (sim(() => ids[Math.floor(r() * 3)], r() < .5) === 'S') sloppy++; }
    const lo = careful / N - 2 * Math.sqrt((careful / N) * (1 - careful / N) / N);
    console.log(lang + ': J2 fight-1 bot: careful S ' + careful + '/' + N + ', sloppy S ' + sloppy + '/' + N);
    check(lo >= .9 && sloppy / N <= .5, lang + ': J2: careful S 2-SE lower bound ≥ 90% and sloppy S ≤ 50% (' + careful + ', ' + sloppy + ' of ' + N + ')');
  }
}
{ // J2 prep card + HUD; J3 step; J4 result line (source; the browser probes show them).
  const v = fs.readFileSync(root + 'vip-befriend.js', 'utf8'), u = fs.readFileSync(root + 'ui.js', 'utf8'), bs = fs.readFileSync(root + 'battle.js', 'utf8');
  check(/ const sGoal=false;/.test(v), 'hard bar A/B (C RETURN be8bef06): no S line in the fight-1 HUD');
  const pm = u.slice(u.indexOf('  prepMoodLine(sp,en){'), u.indexOf('  addPrepMore('));
  check(!/S：读对它，不用必杀/.test(pm) && !/S: read it right, no Ult/.test(pm), 'hard bar A/B: the fight-1 prep card has no S line (zh + en)');
  { const f1 = bs.slice(bs.indexOf('if (this.firstBattleManual) return { short: true'), bs.indexOf('if (this.dodgeLessonFight()) return'));
    const f2 = bs.slice(bs.indexOf('if (this.dodgeLessonFight()) return'), bs.indexOf('// Each step: {key, zh, en, done(battle)}'));
    check(f1.length > 100 && !/key: 'dodge/.test(f1) && /key: 'attack'/.test(f1), 'hard bar A: fight 1 teaches attacking only (no dodge step)');
    check(/key: 'dodge'/.test(f2) && !/key: 'dodge2'/.test(f2) && /catchCount \|\| 0\) === 2 && !S\.battlePrefs\?\.dodgeLessonSeen/.test(bs) && /st\.key==='dodge'&&!this\._coachDodged/.test(bs),
      'hard bar A (rev 2): fight 3 carries the slowed dodge lesson once'); }
  { const env = load('zh', { catchCount: 0 }), R = env.window.CBBefriend.resultLine, E = load('en', { catchCount: 0 }).window.CBBefriend.resultLine;
    const r = { mood: 'hungry', approach: 'treat', right: true, firstTry: true, lesson: true };
    const NL = env.window.CBBefriend.nextLine, NE = load('en', { catchCount: 0 }).window.CBBefriend.nextLine;
    check(typeof NL === 'function' && typeof NE === 'function' && /之后：心情会变，连错两次它就跑/.test(NL({ befriend: r }, false)) && /Later: moods change/.test(NE({ befriend: r }, true)) && !NL({ befriend: { ...r, lesson: false } }, false)
      && !/之后：/.test(R({ befriend: r }, false)) && /nextLine\?\.\(performance,english\)/.test(fs.readFileSync(root + 'ui.js', 'utf8').split('first-capture-rewards')[0].slice(-400)),
      'supervisor 4: the J4 line prints above the collapsed first-capture details');
    check(typeof NE === 'function' && /之后：心情会变，连错两次它就跑/.test(NL ? NL({ befriend: r }, false) : R({ befriend: r }, false)) && /Later: moods change; miss twice and it runs/.test(NE({ befriend: r }, true))
      && !/之后：/.test(R({ befriend: { ...r, lesson: false } }, false)), 'J4: the first result card (and only it) says what gets harder next');
    check(/用必杀收尾：没有 S/.test(R({ befriend: r, ultKO: true }, false)), 'J2: the fight-1 result says an Ultimate finish cost the S'); }
}
// ---- supervisor FAIL on 837618426 (items 1, 2, 3, 6): red first on 837618426 ----
for (const lang of ['zh', 'en']) {
  // Item 1: the ordinary Ultimate (Claw Cyclone) hurts through hurtEnemy, not resolveHit; its KO must count.
  const cyclone = (catchCount) => { const env = load(lang, { catchCount, fish: 5 }); const P = env.CaptureBattle.prototype;
    P.hurtEnemy = function (e, dmg) { e.hp = Math.max(0, e.hp - dmg); if (e.hp <= 0) e.alive = false; };
    P.ultimate = function () { for (const e of this.enemies) this.hurtEnemy(e, 99, e.x, e.y, true); return true; };
    // reload so the wrappers wrap these
    const ctx2 = env; return ctx2; };
  { const env = load(lang, { catchCount: 2, fish: 5 }); const P = env.CaptureBattle.prototype;
    const src = fs.readFileSync(root + 'vip-befriend.js', 'utf8');
    check(/P\.hurtEnemy=function\(e,dmg,\.\.\.a\)/.test(src) && /_inUltCast=true/.test(src) && /_lastHitUlt=!!this\._inUltCast/.test(src),
      lang + ': supervisor 1: the KO source is also read in hurtEnemy, inside the Ultimate cast (Claw Cyclone)'); }
  { // behaviour: Claw Cyclone KO in enc 3 fills a pip; in fight 1 it costs the S; a later hurtEnemy hit (Duo) clears it
    const env = load(lang, { catchCount: 3, fish: 5, cyclone: 99 }); const b = new env.CaptureBattle();
    b.wild = { id: 'x' }; b.enemies = [{ alive: true, hp: 10, maxhp: 10 }]; b.t = 1; b.game = { toast() {}, refreshHUD() {} };
    b.update(1 / 60); b.vipMood.mood = 'playful'; b.ultimate(); b.openNow = true; b.update(1 / 60);
    check((b.vipMood.shyPips || 0) === 1, lang + ': supervisor 1: a Claw Cyclone KO fills the pip (' + (b.vipMood.shyPips || 0) + ')');
    const e1 = load(lang, { catchCount: 0, fish: 5, cyclone: 99 }); const c = new e1.CaptureBattle();
    c.wild = { id: 'x' }; c.enemies = [{ alive: true, hp: 10, maxhp: 10 }]; c.t = 1; c.game = { toast() {}, refreshHUD() {} };
    c.update(1 / 60); c.ultimate(); c.openNow = true; c.update(1 / 60); c.befriendPick.openedAt = -1e9;
    e1.window.CBBefriend.choose(c, e1.window.CBBefriend.MOODS[c.vipMood.mood].approach);
    check(new e1.Game().gradeBattle(c).grade !== 'S', lang + ': supervisor 1: a Claw Cyclone KO in fight 1 costs the S');
    const e2 = load(lang, { catchCount: 2, fish: 5, cyclone: true }); const d = new e2.CaptureBattle();
    d.wild = { id: 'x' }; d.enemies = [{ alive: true, hp: 10, maxhp: 10 }]; d.t = 1; d.game = { toast() {}, refreshHUD() {} };
    d.update(1 / 60); d.vipMood.mood = 'playful'; d.ultimate(); d.hurtEnemy(d.enemies[0], 99, 0, 0, false, true); d.openNow = true; d.update(1 / 60);
    check((d.vipMood.shyPips || 0) === 0, lang + ': supervisor 1: a Duo hit after the Ultimate is the KO, no pip (' + (d.vipMood.shyPips || 0) + ')'); }
}
{ const bs = fs.readFileSync(root + 'battle.js', 'utf8'), g = fs.readFileSync(root + 'game.js', 'utf8'), v = fs.readFileSync(root + 'vip-befriend.js', 'utf8');
  check(/if \(lessonPending && e\.hp - scaled < 1\) \{ this\._coachHeldAt = this\.t;/.test(bs) && /e\.swipeCd = e\.swipeCd > 0 \? Math\.min\(e\.swipeCd, \.95\) : \.95/.test(bs) && /this\.coach\.dodgeLesson&&heldLong/.test(bs) && /它还不服：躲开这一扑/.test(bs), 'C RETURN item 2: a held spirit makes the wild cat pounce at once and says why');
  check(/c\._stepT > \(c\.short \? 25 : 12\)/.test(bs), 'PA 22:44Z: every coach step still has its skip failsafe');
  check(/finish line starts, never only after it ends[\s\S]{0,200}manualTutorialSeen: true/.test(bs), 'b2-sloppy zh: the tutorial counts as seen when the finish line starts');
  check(/f === this\.me\(\) && \(!this\.coach\?\.short \|\| \(this\.enemies \|\| \[\]\)\.some\(e => this\.warnCue\(e, f\)\)\)\) this\._coachDodged = true/.test(bs), 'supervisor 3: the coach dodge counts only at a 「！」');
  check(/m&&m\.pinned\)return zh\?'💥 必杀已就绪：点「必杀技」'/.test(g), 'hard bar A: fights 1-2 teach no S, so the Ultimate line only says where it is');
  check(!/cbb-foot/.test(v), 'hard bar B (day7): no card footer at all, so no S promise to drop after an Ultimate KO');
}

// ---- NEXT-ROUND-PLAN rev 5 K2 (supervisor FAIL on 141871da7 item 3), red first on 9108c42ce ----
// battle.js empties the spirit outside hurtEnemy/resolveHit in three places: the DoT tick and the 回溯 rewind
// (status loop) and the 85 s time cap. Each sets e.hp and _lastDropped directly. A KO there after an Ultimate hit
// that left the cat standing is not an Ultimate KO: no 🙈 pip, and fight 1 keeps its S.
for (const lang of ['zh', 'en']) {
  const finishers = {
    'a burn (DoT) tick': (b, e) => { e.hp = Math.max(0, e.hp - 6); if (e.hp <= 0 && e.alive) { e.alive = false; b._lastDropped = e; } },
    'a 回溯 rewind': (b, e) => { e.hp = 0; if (e.alive) { e.alive = false; b._lastDropped = e; } },
    'the 85 s time cap': (b, e) => { e.hp = 0; e.alive = false; e.captured = true; b._lastDropped = e; },
  };
  for (const [what, fin] of Object.entries(finishers)) {
    { const env = load(lang, { catchCount: 2, fish: 5, cyclone: 4 }); const b = new env.CaptureBattle();
      b.wild = { id: 'x' }; b.enemies = [{ alive: true, hp: 10, maxhp: 10 }]; b.t = 1; b.game = { toast() {}, refreshHUD() {} };
      b.update(1 / 60); b.vipMood.mood = 'playful'; b.ultimate(); fin(b, b.enemies[0]); b.openNow = true; b.update(1 / 60);
      check((b.vipMood.shyPips || 0) === 0, `${lang}: K2: ${what} KO after a Claw Cyclone that left the cat standing fills no pip (${b.vipMood.shyPips || 0})`); }
    { const env = load(lang, { catchCount: 0, fish: 5, cyclone: 4 }); const c = new env.CaptureBattle();
      c.wild = { id: 'x' }; c.enemies = [{ alive: true, hp: 10, maxhp: 10 }]; c.t = 1; c.game = { toast() {}, refreshHUD() {} };
      c.update(1 / 60); c.ultimate(); fin(c, c.enemies[0]); c.openNow = true; c.update(1 / 60); c.befriendPick && (c.befriendPick.openedAt = -1e9);
      env.window.CBBefriend.choose(c, env.window.CBBefriend.MOODS[c.vipMood.mood].approach);
      const g = new env.Game().gradeBattle(c);
      check(!c._ultKO && !g.ultKO && g.grade === 'S', `${lang}: K2: fight 1 ${what} KO after a Claw Cyclone is no Ultimate KO and keeps the S (grade ${g.grade}, ultKO ${!!g.ultKO})`); }
  }
  // The Ultimate's own KO still counts when a DoT tick then lands on the already empty cat (no double count, no clear).
  { const env = load(lang, { catchCount: 3, fish: 5, cyclone: 99 }); const b = new env.CaptureBattle();
    b.wild = { id: 'x' }; b.enemies = [{ alive: true, hp: 10, maxhp: 10 }]; b.t = 1; b.game = { toast() {}, refreshHUD() {} };
    b.update(1 / 60); b.vipMood.mood = 'playful'; b.ultimate(); b.openNow = true; b.update(1 / 60);
    check((b.vipMood.shyPips || 0) === 1, `${lang}: K2: the Claw Cyclone's own KO still fills the pip (${b.vipMood.shyPips || 0})`); }
}

// ---- NEXT-ROUND-PLAN rev 5 §1 move 2: the dodge words (copy only), and never a word for a dodge that did not count ----
for (const lang of ['zh', 'en']) {
  const zh = lang === 'zh';
  const run = (swipeCd, near = true, telegraph = 0) => { const env = load(lang, { catchCount: 2, fish: 5 }); const b = new env.CaptureBattle();
    const me = { x: 100, y: 100, dodgeCd: 0, alive: true }; b.me = () => me; b.texts = []; b.vfx = { text: (x, y, t) => b.texts.push(t) };
    b.wild = { id: 'x' }; b.enemies = [{ alive: true, hp: 10, maxhp: 10, x: near ? 150 : 600, y: 100, swipeCd, telegraph }]; b.t = 1; b.game = { toast() {}, refreshHUD() {} };
    b.update(1 / 60); const fish0 = env.window.State.S.fish; b.dodge(me); return { texts: b.texts, fish: env.window.State.S.fish - fish0 }; };
  const best = zh ? '刚好！' : 'Perfect!', ok = zh ? '闪开了' : 'Dodged';
  let r = run(0.2); check(r.texts.join() === best, `${lang}: a dodge in the swipe's last 0.25 s says ${best} (${r.texts.join()})`);
  r = run(0.6); check(r.texts.join() === ok, `${lang}: an earlier dodge at the 「！」 says ${ok} (${r.texts.join()})`);
  r = run(0.2, true, 0.2); check(r.texts.join() === best, `${lang}: a dodge in a telegraph's last 0.25 s says ${best} (${r.texts.join()})`);
  r = run(0.2, false); check(!r.texts.length, `${lang}: no 「！」 (cat out of reach): no word (${r.texts.join()})`);
  r = run(1.2); check(!r.texts.length, `${lang}: no 「！」 yet (swipe 1.2 s away; the 「！」 is the last 1.0 s, human pace C2): no word (${r.texts.join()})`);
  check(r.fish === 0, `${lang}: the words pay nothing (fish ${r.fish})`);
}
console.log(failed ? `FAIL: ${failed} check(s)` : 'All VIP fish-loop checks passed');
process.exit(failed ? 1 : 0);
