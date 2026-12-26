// VIP Cat Bond story line: every chapter has an open, a reveal and a cliffhanger in zh and en,
// three endings, seven daily letters, and the title shows the come-back goal.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const dir = process.env.CB_VIP_DIR || path.join(root, 'src/vip-games/cat-bond/');
const src = fs.readFileSync(path.join(dir, 'js/vip-story.js'), 'utf8');
const html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
let fail = 0;
const ok = (c, m) => { if (!c) { fail++; console.error('FAIL ' + m); } };
ok(/<script src="js\/vip-story\.js\?v=[^"]+"><\/script>/.test(html), 'index.html loads js/vip-story.js');
const m = src.match(/const TEXT=(\{.*?\});\n/s);
ok(!!m, 'vip-story.js carries its TEXT');
const T = m ? JSON.parse(m[1]) : { beats: {}, chapters: [], letters: [], endings: {} };
const ORDER = ['c1_open', 'c1_note', 'c1_end'];
for (let i = 2; i <= 5; i++) ORDER.push('c' + i + '_open', 'c' + i + '_reveal', 'c' + i + '_end');
const banned = /\b(N|R|SR|SSR)\b|金爪|S 评|S评|斗志|必杀/;
const card = (b, id) => {
  for (const L of ['zh', 'en']) {
    const t = b && b[L];
    ok(t && t.title && Array.isArray(t.lines) && t.lines.length >= 1 && t.lines.length <= 4, id + '.' + L + ' has a title and 1-4 lines');
    if (!t) continue;
    for (const l of t.lines) {
      ok(typeof l.text === 'string' && l.text.length > 0, id + '.' + L + ' line text');
      if (L === 'zh') { ok(l.text.length <= 40, id + ' zh line <= 40 chars: ' + l.text); ok(!banned.test(l.text), id + ' zh line has no designer terms: ' + l.text); }
      else ok(l.text.length <= 100, id + ' en line <= 100 chars: ' + l.text);
    }
  }
};
for (const id of ORDER) card(T.beats[id], id);
for (let i = 1; i <= 5; i++) {
  const e = T.beats['c' + i + '_end'];
  ok(e && e.zh && e.zh.next && e.en && e.en.next, 'chapter ' + i + ' ends on a pull line (next) in zh and en');
}
ok(T.chapters.length === 5 && T.chapters.every(c => c.zh.name && c.zh.want && c.en.name && c.en.want), '5 chapters with a name and a want');
for (const e of ['A', 'B', 'C']) card(T.endings[e], 'ending ' + e);
ok(T.choice && T.choice.zh.a && T.choice.zh.b && T.choice.en.a && T.choice.en.b, 'the 幽幽 choice in zh and en');
ok(T.letters.length === 7, '7 daily letters');
for (const r of ['home', 'sakura', 'creek', 'volcano', 'ruins']) { card(T.lore && T.lore[r], 'secret ' + r); ok(T.lore?.[r]?.zh?.next && T.lore?.[r]?.en?.next, 'secret ' + r + ' ends on a question'); }
for (const k of ['c1', 'c2', 'c3', 'c3b', 'c4', 'c5', 'end', 'gave', 'kept']) ok(T.chen?.[k]?.zh && T.chen[k].en && T.chen[k].zh.length <= 40, '陈叔 line ' + k + ' in zh and en');
for (const ch of ['c2', 'c3', 'c4', 'c5']) { ok((T.hints?.[ch] || []).length === 3, ch + ' has 3 between-fight beats'); (T.hints?.[ch] || []).forEach((h, i) => card(h, ch + ' hint ' + i)); }
ok(T.choice2?.zh?.a && T.choice2.en.b && T.echo?.gave?.zh?.text && T.echo?.kept?.en?.text, 'the wish-slip choice and its chapter-4 payoff');
ok(/#cr-ok,#battle-recovery-ok/.test(src), 'a due beat shows when a win, loss or runaway card closes');
// Director run 3 point 10 (scorer C nit): a narration line carries no speaker tag (汤圆不肯走 had 汤圆 over one).
{ const bad = []; const walk = (o, at) => { if (Array.isArray(o)) o.forEach((x, i) => walk(x, at + '[' + i + ']')); else if (o && typeof o === 'object') { if (typeof o.who === 'string' && o.who && typeof o.text === 'string' && o.text.startsWith(o.who)) bad.push(at); for (const k of Object.keys(o)) walk(o[k], at + '.' + k); } };
  walk(T, 'T'); ok(bad.length === 0 && T.hints.c2[2].zh.lines[0].who === '' && T.hints.c2[2].en.lines[0].who === '', 'no narration line wears a speaker tag: ' + bad.join(', ')); }
// Director run 3 #8: the watch stays armed past a blocked flush (the new-friend chain) and retries on later closes.
ok(/const tryFlush=last=>\{if\(!result\|\|panel\.classList\.contains\('open'\)\)return;const r=flush\(\);if\(r===true\|\|\(last&&r===false\)\)result=false;\};/.test(src) && /setTimeout\(\(\)=>tryFlush\(false\),CARD_GAP_MS\+50\);setTimeout\(\(\)=>tryFlush\(false\),1200\);setTimeout\(\(\)=>tryFlush\(true\),2500\)/.test(src) && /if\(document\.querySelector\('#panel\.open,#cb-befriend'\)\)return null;/.test(src), 'a blocked flush keeps the result watch armed and retries');
ok(/isSlip\?TEXT\.choice2/.test(src) && /id==='c4_reveal'&&v\.slip/.test(src), 'the chapter-2 choice is asked and echoed in chapter 4');

T.letters.forEach((l, i) => ok(['befriend', 'fight'].includes(l.kind) && l.zh.body && l.zh.task && l.en.body && l.en.task, 'letter ' + (i + 1) + ' has a body, a task and a kind'));
ok(T.beats.c1_open && JSON.stringify(T.beats.c1_open.zh).includes('20'), 'c1_open states the 20-kind goal');
ok(!/柯琳|陈叔/.test('') && !/幽幽|焰焰|樱桃|蓝莓|星星/.test(JSON.stringify([T.beats.c1_open?.zh, T.beats.c1_note?.zh, T.beats.c1_end?.zh])), 'chapter 1 names no later cats');
// Story only: the module never touches the fight.
ok(!/Battle\.|\.battle\s*=|swipeCd|_cueT|playerDmg/.test(src.replace(/g\.battle\)/g, '')), 'vip-story.js does not change the battle');
ok(!/arcadeMetric/.test(src), 'vip-story.js adds no telemetry');
ok(/st\.claimed&&st\.idx\+1>=n/.test(src), 'after letter 7 the title never promises a letter 8');
// Run the module's pure parts in a sandbox: letters advance one per day, endings follow the rules.
const store = { cats: [{ species: 'tangyuan' }], catchCount: 0, aiProfile: { battles: 0 }, fish: 0 };
let now = new Date(2026, 11, 24, 10).getTime();
class FakeDate extends Date { constructor(...a) { super(...(a.length ? a : [now])); } static now() { return now; } }
const el = () => ({ classList: { contains: () => true, add() {}, remove() {}, toggle() {} }, appendChild() {}, insertBefore() {}, querySelector: () => null, querySelectorAll: () => [], addEventListener() {}, setAttribute() {}, remove() {}, dataset: {}, style: {} });
const doc = { hidden: false, head: el(), body: el(), createElement: el, getElementById: () => null, querySelector: () => null, querySelectorAll: () => [] };
const win = { __CAT_BOND_STARTED__: true, State: { S: store, save() {} }, MorrowwishI18n: { get: () => 'zh' }, addEventListener() {} };
const ctx = { window: win, document: doc, Date: FakeDate, setInterval() {}, setTimeout() {}, console };
vm.createContext(ctx); vm.runInContext(src, ctx);
const API = win.CBStory;
ok(API && API.letterState, 'CBStory exposes letterState');
if (API) {
  let s = API.letterState();
  ok(s.idx === 0 && !s.done, 'day 1: letter 1 open, not done yet');
  store.catchCount = 1; s = API.letterState();
  ok(s.done, 'letter 1 is done after the first befriend');
  API.claimLetter(); ok(store.fish === 3 && API.letterState().claimed, 'claiming letter 1 gives 🐠3');
  ok(API.letterState().idx === 0, 'no second letter on the same day');
  now += 24 * 3600e3; s = API.letterState();
  ok(s.idx === 1 && !s.claimed && !s.done, 'next day: letter 2 opens with a fresh goal');
  now += 24 * 3600e3; s = API.letterState();
  ok(s.idx === 1, 'an unread letter waits a day, no penalty');
  const v = API.state(); v.seen.c5_end = 1; v.choice = 'corinne';
  ok(API.endingFor() === 'C', 'under 20 kinds: ending C');
  store.cats = Array.from({ length: 20 }, (_, i) => ({ species: 'k' + i }));
  ok(API.endingFor() === 'A', '20 kinds without 月月: ending A');
  store.cats.push({ species: 'yuelian' }); ok(API.endingFor() === 'B', '20 kinds + 月月 + 幽幽 goes with 柯琳: ending B');
  v.choice = 'yard'; ok(API.endingFor() === 'A', '幽幽 stays: ending A');
  // A 幽幽 met before chapter 5 does not close chapter 5: the key cat must be befriended after the chapter opens.
  store.cats = [{ species: 'tangyuan' }, { species: 'youling' }];
  v.baseKey = { c5: 1 }; ok(!API.due('c5_end'), 'an old 幽幽 does not end chapter 5');
  store.cats.push({ species: 'youling' }); ok(API.due('c5_end'), 'a 幽幽 befriended in chapter 5 ends it');
  ok(API.chenStage() === 'c1', '陈叔 starts on his chapter-1 line');
  v.seen.c3_open = 1; v.seen.c3_reveal = 1; v.slip = 'gave'; v.ending = null;
  const cl = API.chenLines(); ok(cl.length === 2 && cl[1] === T.chen.gave.zh, '陈叔 remembers the slip you gave after chapter 3 opens');
  // Between fights: 2 befriends after a chapter's reveal bring its first small beat, 4 the second.
  const v2 = API.state(); v2.seen.c2_reveal = 1; delete v2.seen.c2_end; v2.revealAt = { c2: 10 }; v2.hint = {};
  store.catchCount = 11; ok(!API.hintCheck(), 'no beat after 1 befriend'); store.catchCount = 12; ok(API.hintCheck() && v2.hint.c2_0, 'a beat after 2 befriends');
  ok(!API.hintCheck(), 'no second beat yet'); store.catchCount = 14; ok(API.hintCheck() && v2.hint.c2_1, 'the next beat after 4');
  store.cats = [{ species: 'tangyuan' }]; store.catchCount = 0;
  ok(API.due('c1_open') && !API.due('c1_note'), 'c1_open first, the note waits for the first befriend');
  // Live run 2 (12-24): the chapter-4 slip echo keeps the card at 4 lines; key cats wait for their reveal;
  // a reveal also comes after a few fights in the chapter; the next place's gate eases once a chapter ends.
  const v3 = API.state();
  for (const slip of ['gave', 'kept']) {
    v3.slip = slip;
    for (const L of ['zh', 'en']) {
      const b = API.beatFor('c4_reveal')[L];
      ok(b.lines.length <= 4, 'c4_reveal with the ' + slip + ' echo has <= 4 lines in ' + L + ' (' + b.lines.length + ')');
      ok(b.lines.some(l => l.text === T.echo[slip][L].merged), 'c4_reveal carries the ' + slip + ' echo in ' + L);
      if (L === 'zh') b.lines.forEach(l => ok(l.text.length <= 40, 'c4_reveal ' + slip + ' zh line <= 40 chars: ' + l.text));
    }
  }
  v3.slip = null; ok(API.beatFor('c4_reveal').zh.lines.length === T.beats.c4_reveal.zh.lines.length, 'no slip: c4_reveal is the base card');
  for (const k of Object.keys(v3.seen)) delete v3.seen[k];
  ok(API.holdCat('yinghua') && API.holdCat('youling') && API.holdCat('lanbao') && API.holdCat('jinwu') && !API.holdCat('doudou'), 'before their reveals the 4 key cats are held, other cats are not');
  v3.seen.c2_reveal = 1; ok(!API.holdCat('yinghua') && API.holdCat('youling'), 'after c2_reveal 樱桃 can spawn, 幽幽 still waits');
  // Director run 3 #21: 月月 (the true-ending cat) is held until c5_reveal too, and every chapter's key cat is on the hold list.
  ok(API.holdCat('yuelian'), 'before c5_reveal 月月 is held');
  ok(['yinghua', 'lanbao', 'jinwu', 'youling', 'yuelian'].every(id => Object.values(API.HOLD).includes(id)) && Object.keys(API.HOLD).every(k => /^c[2-5]/.test(k)), 'the hold list has the 4 chapter key cats and 月月, each tied to a chapter reveal');
  v3.seen.c5_reveal = 1; ok(!API.holdCat('youling') && !API.holdCat('yuelian'), 'after c5_reveal 幽幽 and 月月 can spawn');
  for (const k of Object.keys(v3.seen)) delete v3.seen[k];
  Object.assign(v3.seen, { c1_open: 1, c1_note: 1, c1_end: 1, c2_open: 1, c2_reveal: 1, c2_end: 1, c3_open: 1, c3_reveal: 1, c3_end: 1 });
  ok(API.gateEase('volcano') === 1 && !API.gateEase('ruins') && !API.gateEase('creek'), 'after c3_end only 火山口 (the next place) has an eased (half) gate');
  v3.seen.c4_open = 1; ok(!API.gateEase('volcano'), 'once c4 opens the gate is back to normal');
  for (const k of Object.keys(v3.seen)) delete v3.seen[k];
  Object.assign(v3.seen, { c1_open: 1, c1_note: 1, c1_end: 1 }); ok(!API.gateEase('sakura'), '樱花林 keeps its gate after c1_end');
  Object.assign(v3.seen, { c2_open: 1, c2_reveal: 1, c2_end: 1 }); ok(!API.gateEase('creek'), '溪谷 keeps its gate after c2_end');
  Object.assign(v3.seen, { c3_open: 1, c3_reveal: 1, c3_end: 1, c4_open: 1, c4_reveal: 1, c4_end: 1 }); ok(API.gateEase('ruins') === 2, 'after c4_end 月影遗迹 is open while c5 waits on it (director run 3 #19)');
  { const wm = fs.readFileSync(path.join(dir, 'js/worldmap.js'), 'utf8');
    ok(/function storyEase\(id\) \{ return \(window\.CBStory && window\.CBStory\.gateEase && \+window\.CBStory\.gateEase\(id\)\) \|\| 0; \}/.test(wm) && /if \(e >= 2\) return \{ explore: 0, level: 1 \};/.test(wm), 'worldmap: an ease of 2 opens the gate, 1 halves it'); }
  Object.assign(v3.seen, { c4_reveal: 1, c4_end: 1, c5_open: 1 }); v3.base.c5 = API.kinds(); v3.baseKey = { c5: 0 }; v3.baseDex = { c5: 0 };
  store.dex = {}; v3.openFights = { c5: 4 }; store.aiProfile.battles = 5;
  ok(!API.due('c5_reveal'), 'c5_reveal waits: 1 fight in chapter 5, no new kind, no 幽幽');
  store.aiProfile.battles = 6; ok(API.due('c5_reveal'), 'c5_reveal comes after 2 fights in chapter 5 (the ruins hold only rare cats while 幽幽 waits)');
  store.aiProfile.battles = 0; store.cats = [{ species: 'tangyuan' }];
  for (const k of Object.keys(v3.seen)) delete v3.seen[k];
  // Director rulings (story-5): every ending variant is 4 lines or fewer; a chapter that ends before its clue cards plays them first.
  for (const slip of [null, 'gave', 'kept']) for (const choice of ['corinne', 'yard']) for (const e of ['A', 'B', 'C']) {
    v3.slip = slip; v3.choice = choice; const c = API.endingCard(e);
    for (const L of ['zh', 'en']) ok(c[L].lines.length <= 4, 'ending ' + e + ' (' + slip + ', ' + choice + ') is <= 4 lines in ' + L + ' (' + c[L].lines.length + ')');
    c.zh.lines.forEach(l => ok(l.text.length <= 40, 'ending ' + e + ' zh line <= 40 chars: ' + l.text));
  }
  for (const ch of ['c2', 'c3', 'c4', 'c5']) (T.hints[ch] || []).forEach((h, i) => { for (const L of ['zh', 'en']) ok(h[L].lines.length <= 4, 'clue ' + ch + '_' + i + ' ' + L + ' <= 4 lines'); });
  v3.slip = null; v3.choice = null;
  Object.assign(v3.seen, { c1_open: 1, c1_note: 1, c1_end: 1, c2_open: 1, c2_reveal: 1 }); v3.baseKey = { c2: 0 }; v3.baseDex = { c2: 0 }; v3.hint = {}; v3.revealAt = { c2: store.catchCount };
  store.cats = [{ species: 'tangyuan' }, { species: 'yinghua' }];
  ok(API.due('c2_end') && API.cluesFirst('c2_end') && v3.hint.c2_0 && !v3.seen.c2_end, 'befriending 樱桃 right after the reveal: the first unseen clue card comes before c2_end');
  ok(API.cluesFirst('c2_end') && v3.hint.c2_1 && API.cluesFirst('c2_end') && v3.hint.c2_2 && !API.cluesFirst('c2_end'), 'then the next clue cards one at a time, then the end may play');
  ok((src.match(/if\(!cluesFirst\(id\)\)playBeat\(id\)/g) || []).length === 2, 'the beat loop and the flush both play unseen clue cards before an end');
  // A reveal whose key cat is already home never keeps the base go-find button (keyFound falls back to the base cta).
  for (const [id, key] of [['c2_reveal', 'yinghua'], ['c3_reveal', 'lanbao'], ['c4_reveal', 'jinwu'], ['c5_reveal', 'youling']]) {
    const ch = id.slice(0, 2); Object.assign(v3.seen, { [ch + '_open']: 1 }); v3.baseKey = { [ch]: 0 }; v3.baseDex = { [ch]: 0 }; store.cats = [{ species: 'tangyuan' }, { species: key }];
    const b = API.beatFor(id); for (const L of ['zh', 'en']) ok(!/去找|Find |Go find/.test(b[L].cta || '') && !/去找樱桃|Find Blossom/.test(b[L].next || ''), id + ' with its key cat home: button "' + b[L].cta + '" and next line have no go-find (' + L + ')');
    store.cats = [{ species: 'tangyuan' }];
  }
  // Clue cards that play after the key cat is home read that way (no "go find" / "get there first").
  const goFind = /去樱花开得最密|得赶在她前面|它会去哪|还守在门口|它正往|Look where the blossoms|Get there first|Where did it go|still guards|heading up/;
  for (const ch of ['c2', 'c4', 'c5']) {
    const key = { c2: 'yinghua', c4: 'jinwu', c5: 'youling' }[ch];
    Object.assign(v3.seen, { [ch + '_open']: 1, [ch + '_reveal']: 1 }); v3.baseKey = { [ch]: 0 }; v3.baseDex = { [ch]: 0 };
    store.cats = [{ species: 'tangyuan' }, { species: key }];
    T.hints[ch].forEach((_, i) => { const h = API.hintFor(ch, i); for (const L of ['zh', 'en']) ok(!goFind.test(JSON.stringify(h[L])), 'clue ' + ch + '_' + i + ' ' + L + ' after the key cat is home has no go-find line: ' + h[L].next); });
    if (ch === 'c4') ok(!/在你身边|by your side/.test(JSON.stringify([0, 1, 2].map(i => API.hintFor('c4', i)))), 'no c4 clue repeats c4_reveal\'s 「焰焰已经在你身边了」');
    store.cats = [{ species: 'tangyuan' }];
    ok(goFind.test(JSON.stringify(T.hints[ch].map(h => h.zh))) , 'the normal ' + ch + ' clue text keeps its go-find lines');
  }
  Object.assign(v3.seen, { c5_open: 1, c5_reveal: 1 }); v3.baseKey = { c5: 0 }; store.cats = [{ species: 'tangyuan' }, { species: 'youling' }];
  { const h = API.hintFor('c5', 2), moon = /升起|月亮升|moon rises|moon is rising|climbs/i;
    ok(!moon.test(h.zh.title + h.zh.lines.map(l => l.text).join() + h.en.title + h.en.lines.map(l => l.text).join()) && moon.test(T.beats.c5_end.zh.lines[3].text),
      'the last c5 clue right before c5_end (title and line, zh and en) does not tell the moon rising that c5_end tells: ' + h.zh.title + ' / ' + h.en.title); }
  // The c5 door opens in c5_end, not in a clue before it; the c4 clue does not repeat c4_reveal's "already by your side".
  ok(!/让开|不再拦|steps aside|no longer guards/.test(JSON.stringify([0, 1, 2].map(i => API.hintFor('c5', i)))), 'no c5 clue gives away c5_end\'s door opening');
  store.cats = [{ species: 'tangyuan' }];
  store.cats = [{ species: 'tangyuan' }];
  for (const k of Object.keys(v3.seen)) delete v3.seen[k];
}
// First-play steer (PA 12-24, FINDINGS vip-firstplay-1225 Cat Bond row): a short opening, a quiet fresh title, the
// chip names the 20-kind goal, and 斗志 / 韧性 / 柯琳 are said the first time they show.
{
  for (const L of ['zh', 'en']) ok(T.beats.c1_open[L].lines.length === 2, 'c1_open ' + L + ' is 2 lines');
  ok(T.beats.c1_open.zh.lines.some(l => /柯琳/.test(l.text) && /猫咖/.test(l.text)) && T.beats.c1_open.en.lines.some(l => /Corinne/.test(l.text) && /cat café/.test(l.text)), 'c1_open says who 柯琳 is (the cat café) in the line that names her');
  const tb = src.slice(src.indexOf('function titleBlock(){'), src.indexOf('function pill(){'));
  ok(/const fresh=!\(S\(\)\.catchCount>0\)/.test(tb) && /hide\(intro\.querySelector\('\.intro-features'\),fresh\)/.test(tb) && /hide\(intro\.querySelector\('\.intro-gallery-caption'\),fresh\)/.test(tb) && /hide\(el,fresh\)/.test(tb) && !/intro-reset/.test(tb) && /tip\.hidden=!!V\(\)\?\.seen\?\.c1_note/.test(tb),
    'a fresh title (no friend yet) keeps only the start tip: the slogan, the chips and the goal block wait; reset stays main.js\'s call (an unreadable save keeps it)');
  // The four gameplay lines come right after fight 1 as the c1_play card, each glossed (纽带, 觉醒, 工坊).
  ok(T.play && T.play.zh.lines.length === 4 && T.play.en.lines.length === 4 && /纽带/.test(T.play.zh.lines[1].text) && /觉醒/.test(T.play.zh.lines[1].text) && /工坊：.*赚金币/.test(T.play.zh.lines[2].text) && /20 种猫/.test(T.play.zh.lines[0].text)
    && /bond/.test(T.play.en.lines[1].text) && /Workshop: .*coins/.test(T.play.en.lines[2].text) && T.play.zh.lines.concat(T.play.en.lines).every(l => l.who === '' && l.text.length <= 100), 'c1_play: the four title lines, glossed, 4 lines');
  ok(/function showPlay\(\)\{const v=V\(\);if\(!v\|\|!TEXT\.play\|\|v\.seen\.c1_play\|\|!v\.playDue\)return false;\s*(?:if\((?:document\.querySelector\('#toasts \.toast\.cb-live'\)|lineRead\(\))\)return false;[^\n]*\n\s*)?v\.seen\.c1_play=Date\.now\(\);delete v\.playDue;save\(\);\s*showCard\(TEXT\.play,\{id:'c1_play',chapter:en\(\)\?'Tips':'提示'/.test(src)
    && /if\(id==='c1_note'&&TEXT\.play&&!v\.seen\.c1_play\)v\.playDue=1;/.test(src) && /if\(id==='c1_note'\)setTimeout\(showPlay,CARD_GAP_MS\+50\);/.test(src) && /calmFor\+=dt;if\(calmFor<1\.2\)return;\s*if\(showPlay\(\)\)\{calmFor=0;return;\}/.test(src)
    && !ORDER.includes('c1_play'), 'c1_play shows once, right after the c1_note card (or at the next calm moment after a reload under c1_note), as a 提示/Tips card that is not a story beat');
  ok(/let flushPos=null;\s*const mapPos=\(\)=>\{const g=game\(\),w=g&&g\.scene==='map'&&window\.WorldMap\?\.view;return w\?\{x:w\.px,y:w\.py\}:null;\};\s*function flush\(\)\{/.test(src) && /function flush\(\)\{[\s\S]{0,700}if\(g\.scene==='map'\)\{const w=window\.WorldMap\?\.view;if\(!w\|\|w\.target\)return null;[\s\S]{0,160}if\(moved\)return null;\}/.test(src)
    && /else if\(wasOpen\)\{wasOpen=false;lastClose=Date\.now\(\);if\(!result\)return;flushPos=mapPos\(\);if\(result\)\{setTimeout\(\(\)=>tryFlush\(false\),CARD_GAP_MS\+50\);/.test(src), 'the result-card flush never shows a card while the cat walks (a target, or moved since the close or the last try)');
  ok(/if\(chain\)setTimeout\(\(\)=>\{flushPos=null;flush\(\);\},CARD_GAP_MS\+50\)/.test(src), 'a clue chain shows its next card 0.65 s after 继续 (human pace A5 gap; no stale walk position from an earlier try)');
  ok(/yard/.test(T.beats.c1_open.en.lines[0].text) && !/buys it/.test(T.beats.c1_open.en.lines[0].text), 'c1_open en line 1 names the yard');
  ok(/hide\(intro\.querySelector\(':scope > p:not\(\[id\]\)'\),true\)/.test(tb), 'the title paragraph is gone');
  const main = fs.readFileSync(path.join(dir, 'js/main.js'), 'utf8');
  ok(/const yardGoal=Math\.min\(20,/.test(main) && /textContent=`🐾 收集 \$\{yardGoal\} 种猫`/.test(main), 'the title chip names the 20-kind goal');
  const bf = fs.readFileSync(path.join(dir, 'js/vip-befriend.js'), 'utf8');
  const css = fs.readFileSync(path.join(dir, 'css/style.css'), 'utf8');
  ok(/@media \(min-width:701px\) and \(min-height:531px\) and \(pointer:fine\)\{\s*html:not\(\.cb-cg\) #battle-ui \.move-bar \.move\{width:auto;min-width:62px\}\s*html:not\(\.cb-cg\) #battle-ui \.move-bar \.move \.mv-name\{width:auto!important;max-width:none!important;overflow:visible!important;text-overflow:clip!important/.test(css), 'desktop skill buttons grow to their whole name (scorer C: "Emb…" at en 1280)');
  const uiJs = fs.readFileSync(path.join(dir, 'js/ui.js'), 'utf8'), gameJs = fs.readFileSync(path.join(dir, 'js/game.js'), 'utf8');
  ok(/this\.game\.battle\.vipGaveUp = true; this\.game\.battle\.finish\(false\);/.test(uiJs) && /battle\?\.vipGaveUp\?\(exploring\?\(en\?"You stepped back\. It's still watching you\.":'你先撤了，它还在原地看着你。'\)\s*:\(en\?'You stepped back\. It slipped away\. Tap 🌿 to look for another cat\.':'你先撤了。它溜回草丛深处了，点 🌿 再找一只吧。'\)\)/.test(uiJs)
    && /else if\(b\.vipGaveUp\)\{[^}]*\n\s*(?:if\(!cardSays\))?this\.toast\(backToMap\?\(zh\?'🏳️ 你先撤了，它还在原地看着你。'[^\n]*\n\s*:\(zh\?'🏳️ 你先撤了。它溜回草丛深处了，点 🌿 再找一只吧。'/.test(gameJs) && /js\/ui\.js\?v=vip3-pace5-20261225/.test(html) && /js\/game\.js\?v=vip3-pace5-20261225/.test(html),
    '🏳️ give-up says the player stepped back, not that the cat ran off (director run 4 #3c): on the map it stays, in the yard it is gone (supervisor 6c r1); a wipe keeps its line');
  ok(/@media \(pointer:coarse\) and \(orientation:portrait\) and \(min-width:701px\),\(pointer:coarse\) and \(orientation:landscape\) and \(min-height:531px\)\{\s*#stage #battle-ui \.move-bar \.move:not\(#mv-lock\) \.mv-k\{display:none!important\}\s*#stage #battle-ui \.move-bar \.move \.mv-name\{\s*white-space:normal!important;text-overflow:clip!important/.test(css),
    'touch tablets get the two-line skill names too (scorer C at 6b: "Emb…" on a 1280 touch screen)');
  ok(/else this\.toast\(\{zh:'💨 野生猫猫跑掉了…下次再来！',en:'💨 The wild cat ran away… try again next time!'\}\)/.test(gameJs) && !/this\.toast\('💨 野生猫猫跑掉了/.test(gameJs),
    'the wipe/time-cap toast follows the game language (train-22 residual: an EN player saw Chinese)');
  ok(/and \(max-width:1100px\)\{\n html:not\(\.cb-cg\) #stage #battle-ui \.move-bar\{grid-template-rows:repeat\(2,92px\)!important\}/.test(css) && (css.match(/\.mv-icon\{display:flex!important;align-items:center;justify-content:center;width:40px!important;height:40px!important;font-size:34px!important/g)||[]).length===2,
    'tablet widths (701-1100 px, touch and mouse) give every skill icon a 40x40 box (release-23 leftover: ~23 px icons)');
  ok(/@media \(pointer:coarse\)\{\n html:not\(\.cb-cg\) #stage #battle-ui #battle-help-toggle,html:not\(\.cb-cg\) #stage #battle-ui #btn-auto,html:not\(\.cb-cg\) #stage #battle-ui #btn-flee\{min-height:40px!important;min-width:40px!important/.test(css),
    'on a touch screen the battle header controls (Controls, Manual/Auto, Retreat) are at least 40x40');
  ok(/@media\(max-width:700px\) and \(pointer:coarse\) and \(orientation:portrait\)\{\n html:not\(\.cb-cg\) #stage #battle-ui \.move-bar\{grid-template-columns:repeat\(2,min\(104px,calc\(\(100vw - 145px\) \/ 2\)\)\)!important;grid-template-rows:repeat\(3,52px\)!important\}/.test(css) && /\.mv-name\{font-size:11px!important;line-height:1\.18!important/.test(css) && /#mv-lock \.mv-k\{font-size:11px!important/.test(css) && /#ult-btn\{grid-column:2!important;grid-row:3!important\}/.test(css) && !/repeat\(3,58px\)/.test(css),
    'portrait phones: a 2x3 skill grid (cells up to 104 px wide) with 11 px names, so a one-word name like Photosynthesis is never shrunk (scorer C at 72a0f81d0: 8.5-8.6 px)');
  ok(/@media\(max-width:360px\) and \(pointer:coarse\) and \(orientation:portrait\)\{\n html:not\(\.cb-cg\) #stage #battle-ui \.move-bar\{grid-template-columns:repeat\(2,calc\(\(100vw - 139px\) \/ 2\)\)!important\}/.test(css),
    'portrait phones at 360 px and under: wider cells so Photosynthesis is 11 px at 320 (ti3 on 6aedf3e91: 10.5 px)');
  ok(/#battle-help-close\{width:40px!important;height:40px!important/.test(css) && /#battle-tutorial-practice\{min-height:40px!important/.test(css) && /\.battle-help-sheet\{padding-top:calc\(env\(safe-area-inset-top,0px\) \+ 104px\)!important/.test(css),
    'help card: the x and "practice controls first" are at least 40 px, and on phones the card starts below the battle header');
  ok(/UI\.openBattleRecoveryResult\?\.\(recovery,b\);[\s\S]{0,400}?const cardSays=[\s\S]{0,400}?if\(!cardSays\)this\.toast\(window/.test(gameJs) && (gameJs.match(/UI\.openBattleRecoveryResult\?\.\(recovery,b\)/g)||[]).length===1,
    'a lost fight opens its result card before the runaway/give-up/wipe toast, so the notice sits in the card slot, not over the card (story-6e, 390 live check)');
  ok(/html:not\(\.cb-cg\) #stage #battle-ui \.move-bar\{grid-template-columns:repeat\(3,100px\)!important;grid-template-rows:repeat\(2,74px\)!important/.test(css) && /html:not\(\.cb-cg\) #stage #battle-ui \.move-bar \.move \.mv-name\{font-size:11\.5px!important/.test(css),
    'touch tablets get a roomier skill grid with readable 11.5px names (train-22 residual: whole but phone-sized at 1280 touch)');
  ok(/"韧性": "Poise",/.test(fs.readFileSync(path.join(dir, 'js/i18n.js'), 'utf8')), 'the arena word under the cat reads Poise in en, the word the HUD and its gloss use');
  ok(/function glossLine\(b\)/.test(bf) && /catches\(\)<=1/.test(bf) && /'：打空就能交朋友'/.test(bf) && /'：打破它会虚弱'/.test(bf) && /': 0 = befriend'/.test(bf) && /': 0 = stagger'/.test(bf) && /glossLine\(this\);/.test(bf)
    && /#battle-spirit-label\[data-gloss\]::after\{content:attr\(data-gloss\)/.test(css) && /#battle-poise-label\[data-gloss\]::after\{content:attr\(data-gloss\)/.test(css), 'fights 1-2 gloss 斗志 and 韧性 on their labels');
  ok(/css\/style\.css\?v=vip3-pace5-20261225/.test(html) && /vip-befriend\.js\?v=vip3-pace5-20261225/.test(html) && /vip-story\.js\?v=vip3-pace5-20261225/.test(html) && /i18n\.js\?v=vip3-story6b-20261224/.test(html) && /main\.js\?v=vip3-pace6-20261225/.test(html), "story-6 and first-play cache tags");
}
if (fail) { console.error(fail + ' story check(s) failed'); process.exit(1); }
console.log('cat-bond vip story: ok');
