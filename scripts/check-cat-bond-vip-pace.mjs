// VIP Cat Bond human pace (SPEC-human-pace v2, A1-A7 + C1-C5; PA rulings 12-25): text stays long enough to read,
// dialogue never runs on a timer, taps right after a card shows do not skip it, and every claw is telegraphed >= 1 s.
// Node only. Red-first: CB_PACE_REF=<git ref> reads the sources at that ref (red on f8c601ed5, before the pace work).
import fs from 'node:fs';
import vm from 'node:vm';
import { execFileSync } from 'node:child_process';

const DIR = 'src/vip-games/cat-bond/js/';
const REF = process.env.CB_PACE_REF || '';
const src = f => REF ? execFileSync('git', ['show', REF + ':' + DIR + f], { encoding: 'utf8', maxBuffer: 1 << 26 }) : fs.readFileSync(DIR + f, 'utf8');
const game = src('game.js'), vfx = src('vfx.js'), battle = src('battle.js'), story = src('vip-story.js'), befriend = src('vip-befriend.js');
let fails = 0;
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };

// ---- A3 reading time: max(2.5 s, 1 s + chars/6 s) zh, max(2.5 s, 1 s + words/3 s) en ----
const rm = /Game\.readMs=function\(text\)\{[\s\S]*?\};\n/.exec(game);
ok(!!rm, 'A3: Game.readMs (reading time) exists in game.js');
let readMs = () => 0;
if (rm) { const ctx = { Game: {} }; vm.runInNewContext(rm[0], ctx); readMs = ctx.Game.readMs; }
const zhLong = '它跑掉了！下次先把它的精神打低一点再出手吧。';   // 20 Han -> 1 s + 20/6 s = 4.33 s
ok(readMs('好') === 2500 && Math.abs(readMs(zhLong) - Math.round(1000 + (zhLong.match(/[\u3400-\u9fff]/g).length) / 6 * 1000)) <= 1, `A3 zh: 1 char 2500 ms, 20 chars ${readMs(zhLong)} ms`);
ok(readMs('Run') === 2500 && readMs('It ran away. Lower its spirit a bit more before you try again.') === Math.round(1000 + 13 / 3 * 1000), `A3 en: 1 word 2500 ms, 13 words ${readMs('It ran away. Lower its spirit a bit more before you try again.')} ms`);
ok(readMs('🐟 +5 fish') >= 2500, 'A3: emoji are not counted as words, the floor still holds');
// toasts: every toast uses the reading time; a long battle notice (it teaches an action) stays until the player acts
ok(/const readMs=Game\.readMs\(shownText\);/.test(game) && /Game\.holdLine\(el,shownText\);/.test(game), 'A3: game.js toast() holds the text it shows through Game.holdLine');
ok(/dataset\.untilActed='1'/.test(game), 'A3: a long battle notice stays until the player acts (untilActed)');
ok(/Math\.max\(6000,window\.Game\?\.readMs\?\.\(tip\.textContent\)\|\|0\)/.test(befriend), 'A3: the befriend tip stays at least its reading time');
// word callouts (vfx text and battle floaters) get reading time; damage numbers keep their short life (PA ruling 4)
const wc = /VFX\.isWordCallout=function\(s\)\{[^\n]*\};/.exec(vfx);
ok(!!wc, 'A3: VFX.isWordCallout tells word callouts from numbers');
if (wc) { const ctx = { VFX: {} }; vm.runInNewContext(wc[0], ctx); const f = ctx.VFX.isWordCallout;
  ok(f('Dodged!') && f('闪开了') && f('Weak!') && !f('-12') && !f('+8') && !f('↑3') && !f('12'), 'A3: "Dodged!", "闪开了", "Weak!" are words; "-12", "+8", "↑3", "12" are numbers'); }
ok(/const word=VFX\.isWordCallout\(clean\)/.test(vfx) && /Math\.max\(2\.5/.test(vfx), 'A3: a vfx word callout lives at least 2.5 s (its reading time)');
ok(/const word=window\.VFX\?\.isWordCallout\?\.\(text\)/.test(battle) && /const life=word\?Math\.max\(2\.5,/.test(battle) && /fl\.y-=\(fl\.word\?12:40\)\*floaterDt/.test(battle),
  'A3: a battle word floater lives its reading time and rises slowly; number floaters keep .62 s');
ok(/this\._ultResultBanner=txt\?Math\.max\(\.9,\(window\.Game\?\.readMs\?\.\(txt\)\|\|900\)\/1000\):0; this\._ultResultText=txt; this\._ultResultColor=color;/.test(battle), 'A3: the Ultimate result banner stays its reading time and still gets its text (code review: a comment had swallowed the text)');
ok(/findIndex\(fl=>!fl\.prio&&!fl\.word\)/.test(battle), 'A3: when the floater cap is full, numbers are dropped before words');
ok(/if\(!fromQueue&&!important&&now-\(this\._lastCombatNoticeAt\|\|0\)<2500\)return;/.test(game), 'A3: a routine battle notice is not replaced before 2.5 s');
// ---- PA 12-25 (scorer B NOT SHIP at cfb481ccf): no text line is cut early by a newer one; it queues or merges ----
ok(/el\._minEnd=performance\.now\(\)\+readMs\+300;/.test(game) && /liveToasts\(wrap\)\{/.test(game) && /queueToast\(msg,battle,front\)\{/.test(game) && /flushToasts\(\)\{/.test(game),
  'A3: every toast records its reading time; a newer one waits in a queue (at most 3) until it is reached');
ok(/if\(live\.length\|\|steerReading\)\{if\(\/⚠\/\.test\(message\)\)\{if\(live\.length&&live\.length\+\(steerReading\?1:0\)>=2\)/.test(game) && /else return this\.queueToast\(msg,true,!!fromQueue\);\}/.test(game) && /if\(front\)q\.unshift\(it\)/.test(game) && /el\._src=msg;/.test(game) && /toastKey\(t\._src\)===key/.test(game),
  'A3/C2: in a fight a newer notice queues oldest-first (a blocked one goes back to the head); a ⚠️ telegraph never waits; duplicates are keyed on the source text, not the translated one (野猫在蓄力大招！ was cut at 0.39 s)');
ok(/if\(this\.liveToasts\(wrap\)\.length\)return this\.queueToast\(msg,false,!!fromQueue\);wrap\.replaceChildren\(\);/.test(game), 'A3: a yard or map toast is not replaced inside its reading time (开始探索「樱花林」 was cut at 0.52 s)');
ok(/if\(slot&&\(slot\._minEnd\|\|0\)>performance\.now\(\)\)return this\.queueToast\(msg,false,!!fromQueue\);/.test(game), 'A3: the result-card notice slot is not overwritten inside its reading time');
ok(/this\.clearToastsKeepLive\(\);/.test(game) && !/document\.getElementById\('toasts'\)\?\.replaceChildren\(\);\n\s*this\.scene = 'map';/.test(game), 'A3: going to the map shows a notice still inside its reading time again (Perfect! It trusts you completely was cut at 1.61 s)');
ok(/steerRead=!!steer&&!steer\.hidden&&steer\._battle===b&&steerNow-\(steer\._shownAt\|\|0\)</.test(befriend) && /const hide=!want&&!steerRead;/.test(befriend), 'A3: the battle steer line (险险躲开 → 想玩) stays at least its reading time before it is swapped or hidden');
ok(/if \(!e\._clawArmed\) \{ e\._clawArmed = true; e\.swipeCd = 1\.1; break; \}/.test(battle) && /e\.swipeCd = 1\.1; this\.vfx\.slash/.test(battle) && /e\.swipeCd > 0 && e\.swipeCd < 1\.1 &&\n/.test(battle) && !/e\.swipeCd = 0\.8; this\.vfx\.slash/.test(battle),
  'C2: the later-fight contact claw winds up 1.1 s, all of it under the 「！」 (warnCue < 1.1), before every claw (was 0.8 s, and the first claw was instant)');
const html = REF ? execFileSync('git', ['show', REF + ':src/vip-games/cat-bond/index.html'], { encoding: 'utf8' }) : fs.readFileSync('src/vip-games/cat-bond/index.html', 'utf8');
ok(/html\.cb-lang-pending body\{opacity:0!important\}/.test(html) && /d\.classList\.add\('cb-lang-pending'\)/.test(html) && /d\.classList\.contains\('cb-i18n-ready'\)/.test(html), 'A7: an English load never shows Chinese text first: the page stays transparent until i18n.js has rendered it (scorer B at aa40dfaba: 开始冒险 🐱 and 🏡 庭院 0.35-0.44 s)');
// C1: decision text stays until it no longer applies
ok(/const coachOn = !!this\.coach\?\.steps\?\.\[this\.coach\.i\]\?\.key \|\| \(!!this\.readFight && !this\._read2Done\);/.test(battle) && /this\._captureBanner = \(this\.captureReady && !this\.captureSeq && !coachOn\) \? Math\.max\(this\._captureBanner, 1\.2\)/.test(battle), 'C1: "Keep attacking to tame it!" stays while the cat can be tamed, never over a coach step (code review: it hid the fight-3 dodge line)');

// ---- C2: every attack telegraphed >= 1 s; nothing faster on the first level ----
ok(/e\.telegraph = Math\.max\(1\.0, /.test(battle), 'C2: an enemy telegraph (lunge, smash, Ultimate) is never under 1 s');
ok(/if \(near1\) e\.swipeCd = 1\.0;/.test(battle) && /e\.swipeCd > 0 && e\.swipeCd < 1\.0 && !this\.coachHoldsEnemies/.test(battle) && !/e\.swipeCd < \.7/.test(battle) && !/e\.swipeCd < 0\.7/.test(battle),
  'C2: the fight 1/3 claw winds up 1.0 s under the 「！」 (was 0.7 s)');
ok(/e\.swipeCd = near1r \? 1\.6 : 0;/.test(battle), 'C2 / PA ruling 1: the claw cycle stays 1.6 s (timing only, no change to damage over time)');

// ---- A1 / A2 / A4 / A5 / C4: story cards ----
ok(!/setTimeout\([^)]*closeCard/.test(story) && !/setTimeout\(\(\)=>\{closeCard/.test(story), 'A1: no story card closes on a timer');
ok(/esc\(t\.cta\|\|\(en\(\)\?'Continue':'继续'\)\)/.test(story), 'A1: every story card shows a Continue / 继续 cue');
ok(/const CARD_GUARD_MS=500,CARD_GAP_MS=600/.test(story) && /const ok=\(\)=>\{if\(early\(\)\|\|card!==bd\)return;/.test(story), 'A2: a tap in a card\'s first 0.5 s does not close it');
ok(/if\(!opts\.choice\)bd\.addEventListener\('click',ok\)/.test(story), 'C4: a tap anywhere on a Continue card advances it (a choice card waits for a choice)');
ok(/if\(Date\.now\(\)-lastClose<CARD_GAP_MS\)return null;/.test(story) && /if\(chain\)setTimeout\(\(\)=>\{flushPos=null;flush\(\);\},CARD_GAP_MS\+50\)/.test(story),
  'A5: at least 0.6 s of quiet after a card or a result closes before the next card');
ok(/if\(id==='c1_note'\)setTimeout\(showPlay,CARD_GAP_MS\+50\);/.test(story), 'A5: the Tips card waits 0.6 s after the c1_note card');
ok(/panel\.addEventListener\('click',e=>\{if\(Date\.now\(\)-resAt<CARD_GUARD_MS/.test(story), 'A2: a result card ignores taps in its first 0.5 s');
ok(/const storyOpen = !!document\.querySelector\('\.cbs-backdrop'\);\n\s*if \(!panelOpen && !storyOpen\) WorldMap\.update\(dt\);/.test(game), 'A4: the overworld pauses while a story card shows');
ok(/function flush\(\)\{\n const g=game\(\),v=V\(\);if\(!g\|\|!v\|\|card\|\|document\.hidden\|\|g\.battle/.test(story), 'A4: no story card during a fight');

// ---- C2 (PA ruling 12-25): a rotation skill and a basic shot wind up >= 1 s under the 「！」 before they fire ----
ok(/const ENEMY_WIND_S = 1\.05;/.test(battle) && /e\.telegraph > 0 \|\| e\._windT > 0 \|\|/.test(battle), 'C2: an enemy wind-up (1.05 s) shows the 「！」 at any distance (warnCue)');
ok(/if \(windDone !== s\) \{ if \(!windOk\) break; e\._windT = ENEMY_WIND_S; e\._windKind = s; return; \}[^\n]*\n\s*this\.castEnemySkill\(e, me, sk\);/.test(battle), 'C2: a rotation skill is cast only after its wind-up');
ok(/const windOk = !cueNow && !clawSoon && this\.t - \(e\._cueOffT \?\? -99\) >= 1\.0;/.test(battle), 'C2: one 「！」 at a time: no wind-up while a claw cue is up or due, and 1 s after any cue (each cue is its own read)');
ok(/if \(e\.fireCd <= 0 && dist < 340 && windDone == null\) \{ if \(windOk\) \{ e\._windT = ENEMY_WIND_S; e\._windKind = 'shot'; \} return; \}/.test(battle) && /if \(e\.fireCd <= 0 && dist < 340 && windDone === 'shot'\) \{/.test(battle), 'C2: a basic shot fires only after its wind-up');
ok(/if \(e\._windT > 0\) return;/.test(battle) && /if \(e\._windT > 0\) e\._windT = Math\.max\(0, e\._windT - dt\);/.test(battle) && /e\.telegraph = 0; e\._windT = 0; e\._windKind = null; \}/.test(battle), 'C2: nothing fires during a wind-up (counted down every frame); a coach hold or a freeze drops it');

// ---- Scorer B NOT SHIP at aa40dfaba (score-pace-cat-bond-2): five lines ----
const css2 = REF ? execFileSync('git', ['show', REF + ':src/vip-games/cat-bond/css/style.css'], { encoding: 'utf8', maxBuffer: 1 << 26 }) : fs.readFileSync('src/vip-games/cat-bond/css/style.css', 'utf8');
ok(/const shownText=!localized&&currentLocale\(\)==='en'&&window\.CatBondI18n\?\.toEnglish\?/.test(game), 'A3: on an en page a zh source notice gets the English reading time (The wild cat is charging a big move! 2.4 s, needs 3.67 s)');
ok(/body:has\(#toasts \.toast-battle\) #battle-steer:not\(\.bs-reading\),#battle-steer\.bs-covered\{visibility:hidden\}/.test(css2) && /steer\.classList\?\.toggle\?\.\('bs-covered',covered\)/.test(befriend) && /steer\.classList\?\.toggle\?\.\('bs-reading',reading\)/.test(befriend) && /if\(steer\._covered&&!covered&&!steer\.hidden\)steer\._shownAt=steerNow;/.test(befriend),
  'A3: a battle notice no longer hides the mood steer inside its reading time; a steer shown again after being covered gets a new reading time (0.06-2.37 s in auto fights)');
ok(/concat\(steer\?\._readEnd\|\|0\)/.test(game) && /steerReading=!!steerEl&&!steerEl\.hidden&&\(steerEl\._readEnd\|\|0\)>now;/.test(game), 'A3: a queued notice waits for the steer\'s reading time (by its end time, so a paused fight cannot hold it)');
ok(/function inFight\(\)\{const g=game\(\);return !!\(g&&\(g\.battle\|\|g\.scene==='battle'\)\);\}/.test(story) && /st\?\.done&&!st\.claimed&&!inFight\(\)\?/.test(story) && /function claimLetter\(\)\{\n if\(inFight\(\)\)return;/.test(story),
  'A1: no letter opens during a fight (a card never shows over a fight, so it was hidden after 0.2-0.67 s)');

// ---- PA ruling 12-25: one helper for every timed text line (Game.holdLine), checked by behaviour on a fake clock ----
{ const hm = /Game\.lineVisible=function[\s\S]*?\n  setTimeout\(step,100\);return el;\};\n/.exec(game);
  ok(!!hm, 'one rule: Game.holdLine (and Game.lineVisible) exist in game.js');
  if (hm && rm) {
    let now = 0; const timers = []; const P = { now: () => now };
    const ctx = { Game: {}, performance: P, setTimeout: (f, ms) => { timers.push({ at: now + ms, f }); return timers.length; } };
    vm.runInNewContext(rm[0] + hm[0], ctx);
    const run = until => { while (true) { timers.sort((x, y) => x.at - y.at); const t = timers[0]; if (!t || t.at > until) { now = until; return; } timers.shift(); now = t.at; t.f(); } };
    const mk = vis => ({ isConnected: true, style: {}, vis, checkVisibility() { return this.vis(); }, remove() { this.isConnected = false; this.goneAt = now; } });
    const text = 'The wild cat is charging a big move!', need = ctx.Game.readMs(text) + 300;   // 7 words: 3333 ms + 0.3 s fade-in
    const a = mk(() => true); ctx.Game.holdLine(a, text); run(20000);
    ok(a.goneAt >= need && a.goneAt <= need + 600, `holdLine: a visible line stays its reading time + fade-in (${need} ms), then fades (gone at ${a.goneAt} ms)`);
    now = 0; timers.length = 0; const b = mk(() => now >= 1500); ctx.Game.holdLine(b, text); run(30000);
    ok(b.goneAt >= 1500 + need, `holdLine: time under another card does not count (hidden 1.5 s, gone at ${b.goneAt} ms, needs >= ${1500 + need})`);
    now = 0; timers.length = 0; const c = mk(() => false); ctx.Game.holdLine(c, text); run(60000);
    ok(c.goneAt != null && c.goneAt <= need + 6200, `holdLine: a line never shown is dropped ${need}+6000 ms on, so it cannot block the queue (gone at ${c.goneAt} ms)`);
  }
}
ok(/slot\.textContent=message;slot\._src=msg;Game\.holdLine\(slot,shownText,/.test(game), 'one rule: the result card\'s notice slot goes through Game.holdLine');
ok(/clearToastsKeepLive\(\)\{\n    const wrap=document\.getElementById\('toasts'\);if\(!wrap\)return;const now=performance\.now\(\);\n    for\(const t of \[\.\.\.wrap\.children\]\)if\(!\(\(t\._minEnd\|\|0\)>now\)\)t\.remove\(\);/.test(game) && /\/\/ clear the yard toasts that are done[^\n]*\n    this\.clearToastsKeepLive\(\);/.test(game) && !/document\.getElementById\('toasts'\)\.innerHTML = '';/.test(game),
  'hand-over: the map and a fight start carry a line inside its reading time (same element), only finished lines are cleared (开始探索 was cut at 2.18 s)');

ok(/steerText=s=>s\?\.querySelector\?\.\('\.bs-full'\)\?\.textContent/.test(befriend) && /const need=window\.Game\?\.readMs\?\.\(steerText\(steer\)\)/.test(befriend), 'the steer\'s reading time is the words line (.bs-full), not the icon line too (en was 7.0 s instead of 3.67 s)');
ok(/if\(Game\.lineVisible\(el\)&&!\(typeof document!=='undefined'&&document\.hidden\)\)shown\+=now-last;/.test(game), 'holdLine: a hidden tab does not use up reading time');

// ---- Touch fix (scorer C at cfb481ccf): zh 锁定 rendered at 10 px at 320/360/390; every phone skill name is >= 11 px ----
const css = REF ? execFileSync('git', ['show', REF + ':src/vip-games/cat-bond/css/style.css'], { encoding: 'utf8', maxBuffer: 1 << 26 }) : fs.readFileSync('src/vip-games/cat-bond/css/style.css', 'utf8');
ok(/for\(const n of document\.querySelectorAll\('#battle-ui \.move-bar \.move:not\(#mv-lock\) \.mv-name'\)\)/.test(game), 'Touch: fitSkillNames never steps the Lock name (锁定) below the CSS 11 px');
ok(/#mv-lock \.mv-name,html:not\(\.cb-cg\) #stage #battle-ui \.move-bar #mv-lock \.mv-k\{flex:0 0 auto!important;overflow:visible!important/.test(css), 'Touch: the Lock name and its Next line keep their full height in the 52 px phone cell (no squeeze)');

console.log(fails ? `cat-bond vip pace: FAIL ${fails}` : 'cat-bond vip pace: ok');
process.exit(fails ? 1 : 0);
