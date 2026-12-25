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
ok(/window\.Game\.holdLine\(tip,tip\.textContent,\{minMs:6000\}\)/.test(befriend), 'A3 / r18: the befriend tip goes through holdLine: max(6 s, reading time + 0.3 s), visible time only');
// word callouts (vfx text and battle floaters) get reading time; damage numbers keep their short life (PA ruling 4)
const wc = /VFX\.isWordCallout=function\(s\)\{[^\n]*\};/.exec(vfx);
ok(!!wc, 'A3: VFX.isWordCallout tells word callouts from numbers');
if (wc) { const ctx = { VFX: {} }; vm.runInNewContext(wc[0], ctx); const f = ctx.VFX.isWordCallout;
  ok(f('Dodged!') && f('闪开了') && f('Weak!') && !f('-12') && !f('+8') && !f('↑3') && !f('12'), 'A3: "Dodged!", "闪开了", "Weak!" are words; "-12", "+8", "↑3", "12" are numbers'); }
ok(/const word=VFX\.isWordCallout\(clean\)/.test(vfx) && /Math\.max\(2\.5/.test(vfx), 'A3: a vfx word callout lives at least 2.5 s (its reading time)');
ok(/const word=window\.VFX\?\.isWordCallout\?\.\(text\)/.test(battle) && /const life=word\?Math\.max\(2\.5,/.test(battle) && /fl\.y-=\(fl\.word\?12:40\)\*floaterDt/.test(battle),
  'A3: a battle word floater lives its reading time and rises slowly; number floaters keep .62 s');
ok(/this\._ultResultBanner=txt\?Math\.max\(\.9,\(\(window\.Game\?\.readMs\?\.\(txt\)\|\|900\)\+300\)\/1000\):0; this\._ultResultText=txt; this\._ultResultColor=color;/.test(battle), 'A3: the Ultimate result banner stays its reading time and still gets its text (code review: a comment had swallowed the text)');
ok(/findIndex\(fl=>!fl\.prio&&!fl\.word\)/.test(battle), 'A3: when the floater cap is full, numbers are dropped before words');
ok(/if\(!fromQueue&&!important&&now-\(this\._lastCombatNoticeAt\|\|0\)<2500\)return;/.test(game), 'A3: a routine battle notice is not replaced before 2.5 s');
// ---- PA 12-25 (scorer B NOT SHIP at cfb481ccf): no text line is cut early by a newer one; it queues or merges ----
ok(/el\._minEnd=performance\.now\(\)\+readMs\+300;/.test(game) && /liveToasts\(wrap\)\{/.test(game) && /queueToast\(msg,battle,front\)\{/.test(game) && /flushToasts\(\)\{/.test(game),
  'A3: every toast records its reading time; a newer one waits in a queue (at most 3) until it is reached');
ok(/if\(live\.length\|\|steerReading\)\{if\(!\/⚠\/\.test\(message\)\)return this\.queueToast\(msg,true,!!fromQueue\);\}/.test(game) && !/\.remove\(\);\}else return this\.queueToast/.test(game) && /if\(front\)q\.unshift\(it\)/.test(game) && /el\._src=msg;/.test(game) && /toastKey\(t\._src\)===key/.test(game),
  'A3/C2: in a fight a newer notice queues oldest-first (a blocked one goes back to the head); a ⚠️ telegraph never waits and never removes a line (r9); duplicates are keyed on the source text, not the translated one (野猫在蓄力大招！ was cut at 0.39 s)');
ok(/if\(this\.liveToasts\(wrap\)\.length\)return this\.queueToast\(msg,false,!!fromQueue\);this\.clearToastsKeepLive\(\);/.test(game) && !/wrap\.replaceChildren\(\)/.test(game), 'A3: a yard or map toast is not replaced inside its reading time (开始探索「樱花林」 was cut at 0.52 s)');
ok(/if\(slot&&\(slot\._minEnd\|\|0\)>performance\.now\(\)\)return this\.queueToast\(msg,false,!!fromQueue\);/.test(game), 'A3: the result-card notice slot is not overwritten inside its reading time');
ok(/this\.clearToastsKeepLive\(\);/.test(game) && !/document\.getElementById\('toasts'\)\?\.replaceChildren\(\);\n\s*this\.scene = 'map';/.test(game), 'A3: going to the map shows a notice still inside its reading time again (Perfect! It trusts you completely was cut at 1.61 s)');
ok(/steerRead=!!steer&&!steer\.hidden&&steer\._battle===b&&\(steer\._readShown\|\|0\)<steerNeed\(steer\)/.test(befriend) && /const hide=!want&&!steerRead;/.test(befriend), 'A3: the battle steer line (险险躲开 → 想玩) stays at least its reading time before it is swapped or hidden');
ok(/if \(!e\._clawArmed\) \{ e\._clawArmed = true; e\.swipeCd = 1\.1; break; \}/.test(battle) && /e\.swipeCd = 1\.1; this\.vfx\.slash/.test(battle) && /e\.swipeCd > 0 && e\.swipeCd < 1\.1 &&\n/.test(battle) && !/e\.swipeCd = 0\.8; this\.vfx\.slash/.test(battle),
  'C2: the later-fight contact claw winds up 1.1 s, all of it under the 「！」 (warnCue < 1.1), before every claw (was 0.8 s, and the first claw was instant)');
const html = REF ? execFileSync('git', ['show', REF + ':src/vip-games/cat-bond/index.html'], { encoding: 'utf8' }) : fs.readFileSync('src/vip-games/cat-bond/index.html', 'utf8');
ok(/html\.cb-lang-pending body\{opacity:0!important\}/.test(html) && /d\.classList\.add\('cb-lang-pending'\)/.test(html) && /d\.classList\.contains\('cb-i18n-ready'\)/.test(html), 'A7: an English load never shows Chinese text first: the page stays transparent until i18n.js has rendered it (scorer B at aa40dfaba: 开始冒险 🐱 and 🏡 庭院 0.35-0.44 s)');
// C1: decision text stays until it no longer applies
ok(/captureCoachOn\(\) \{ return !!this\.coach\?\.steps\?\.\[this\.coach\.i\]\?\.key \|\| \(!!this\.readFight && !this\._read2Done\); \}/.test(battle) && /this\._captureBanner = \(!this\.captureSeq && \(unread \|\| \(this\.captureReady && !coachOn\)\)\) \? Math\.max\(this\._captureBanner, 1\.2\)/.test(battle), 'C1: "Keep attacking to tame it!" stays while the cat can be tamed, never raised over a coach step (code review: it hid the fight-3 dodge line)');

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
ok(/body:has\(#toasts \.toast-battle\) #battle-steer:not\(\.bs-reading\):not\(\.cb-live\),#battle-steer\.bs-covered:not\(\.cb-live\)\{visibility:hidden\}/.test(css2) && /steer\.classList\?\.toggle\?\.\('bs-covered',covered\)/.test(befriend) && /steer\.classList\?\.toggle\?\.\('bs-reading',reading\);steer\.classList\?\.toggle\?\.\('cb-live',reading\)/.test(befriend) && /if\(steer\._covered&&!covered&&!steer\.hidden\)steer\._readShown=0;/.test(befriend) && /const covered=!steer\.hidden&&!live&&/.test(befriend),
  'A3: a battle notice no longer hides the mood steer inside its reading time; a steer shown again after being covered gets a new reading time (0.06-2.37 s in auto fights)');
ok(/concat\(steer\?\._readEnd\|\|0\)/.test(game) && /steerReading=!!steerEl&&!steerEl\.hidden&&\(steerEl\._readEnd\|\|0\)>now;/.test(game), 'A3: a queued notice waits for the steer\'s reading time (by its end time, so a paused fight cannot hold it)');
ok(/function inFight\(\)\{const g=game\(\);return !!\(g&&\(g\.battle\|\|g\.scene==='battle'\)\);\}/.test(story) && /st\?\.done&&!st\.claimed&&!inFight\(\)\?/.test(story) && /function claimLetter\(\)\{\n if\(inFight\(\)\)return;/.test(story),
  'A1: no letter opens during a fight (a card never shows over a fight, so it was hidden after 0.2-0.67 s)');

// ---- PA ruling 12-25: one helper for every timed text line (Game.holdLine), checked by behaviour on a fake clock ----
{ const hm = /Game\.lineVisible=function[\s\S]*?\n  setTimeout\(step,100\);return el;\};\n(?:\/\/[^\n]*\n)*(?:Game\.holdText=function[\s\S]*?return next;\};\n)?/.exec(game);
  ok(!!hm, 'one rule: Game.holdLine (and Game.lineVisible) exist in game.js');
  if (hm && rm) {
    let now = 0; const timers = []; const P = { now: () => now };
    const ctx = { Game: {}, performance: P, setTimeout: (f, ms) => { timers.push({ at: now + ms, f }); return timers.length; } };
    vm.runInNewContext(rm[0] + hm[0], ctx);
    const run = until => { while (true) { timers.sort((x, y) => x.at - y.at); const t = timers[0]; if (!t || t.at > until) { now = until; return; } timers.shift(); now = t.at; t.f(); } };
    const mk = vis => { const cls = new Set(); return { isConnected: true, style: {}, vis, cls, classList: { add: c => cls.add(c), remove: c => cls.delete(c), toggle: (c, on) => on ? cls.add(c) : cls.delete(c) }, checkVisibility() { return this.vis(); }, remove() { this.isConnected = false; this.goneAt = now; } }; };
    ctx.document = { hidden: false };
    const text = 'The wild cat is charging a big move!', need = ctx.Game.readMs(text) + 300;   // 7 words: 3333 ms + 0.3 s fade-in
    const a = mk(() => true); ctx.Game.holdLine(a, text); run(20000);
    ok(a.goneAt >= need && a.goneAt <= need + 600, `holdLine: a visible line stays its reading time + fade-in (${need} ms), then fades (gone at ${a.goneAt} ms)`);
    now = 0; timers.length = 0; const b = mk(() => now >= 1500); ctx.Game.holdLine(b, text); run(30000);
    ok(b.goneAt >= 1500 + need, `holdLine: time under another card does not count (hidden 1.5 s, gone at ${b.goneAt} ms, needs >= ${1500 + need})`);
    now = 0; timers.length = 0; const c = mk(() => false); ctx.Game.holdLine(c, text); run(60000);
    ok(c.goneAt != null && c.goneAt >= 30000 && c.goneAt <= 30400, `holdLine: a line kept hidden 30 s (tab visible) is dropped, so it cannot block the queue (gone at ${c.goneAt} ms)`);
    // r9 (review of r8): a hidden tab uses up no reading time and no drop time; the first step back adds at most 250 ms
    now = 0; timers.length = 0; const d = mk(() => true); ctx.Game.holdLine(d, text);
    run(1000); ctx.document.hidden = true; run(61000); ctx.document.hidden = false; run(120000);
    ok(d.goneAt >= 60000 + need && d.goneAt <= 61000 + need + 700, `holdLine: 60 s in a hidden tab use up no reading time and do not drop the line (gone at ${d.goneAt} ms, needs >= ${60000 + need})`);
    // one loop per element: a newer holdLine on the same element ends the older loop (it can never remove the new line)
    now = 0; timers.length = 0; const e = mk(() => true); let firstDone = 0; ctx.Game.holdLine(e, 'Ok', { fadeOut: 0, done: () => { firstDone++; } });
    run(2000); ctx.Game.holdLine(e, text, { fadeOut: 0 }); run(60000);
    ok(firstDone === 0 && e.goneAt >= 2000 + need && e.goneAt <= 2000 + need + 200, `holdLine: a reused element runs one loop (old done ${firstDone}x, gone at ${e.goneAt} ms, needs >= ${2000 + need})`);
    // .cb-live while unread (the cover rules spare it), and keepWhile holds a read line (until-acted notices)
    now = 0; timers.length = 0; let keep = true; const f = mk(() => true); ctx.Game.holdLine(f, text, { keepWhile: () => keep });
    run(500); const liveEarly = f.cls.has('cb-live'); run(need + 400); const liveAfter = f.cls.has('cb-live'); run(20000); const heldAt = f.goneAt; keep = false; run(30000);
    ok(liveEarly && !liveAfter && heldAt == null && f.goneAt >= 20000, `holdLine: .cb-live while unread (${liveEarly}/${liveAfter}); keepWhile holds a read line (gone at ${f.goneAt} ms after release at 20000)`);
    // the coach goal line: a shown goal stays its reading time before the next; a lesson (now_) takes over at once
    if (ctx.Game.holdText) {
      now = 0; const g = mk(() => true); g.hidden = false; const gl = 'Empty its spirit, then pick by its mood (now: Playful)', gNeed = ctx.Game.readMs(gl) + 300;
      let shown = ''; const tick = (want, force) => { now += 50; shown = ctx.Game.holdText(g, want, force); g.hidden = !shown; };
      tick(gl); for (let t = 0; t < 10; t++) tick('');   // the goal goes after 0.5 s: held
      const heldGoal = shown === gl; while (now < gNeed + 200) tick(''); const freed = shown === '';
      tick(gl); now += 0; tick('Hit it now!', true); const lessonNow = shown === 'Hit it now!';
      ok(heldGoal && freed && lessonNow, `holdText: a goal line is held its reading time (${heldGoal}), then gives way (${freed}); a lesson line shows at once (${lessonNow})`);
    } else ok(false, 'holdText: the coach goal line goes through Game.holdText');
  }
}
ok(/slot\.textContent=message;slot\._src=msg;slot\._srcText=message;slot\._onEnd=\(\)=>window\.UI\?\.fitResultCard\?\.\(\);Game\.holdLine\(slot,shownText,/.test(game) && /slot\?\.remove\(\);   \/\/ r9/.test(game), 'one rule: the result card\'s notice slot goes through Game.holdLine');
ok(/clearToastsKeepLive\(\)\{\n    const wrap=document\.getElementById\('toasts'\);if\(!wrap\)return;const now=performance\.now\(\);\n    for\(const t of \[\.\.\.wrap\.children\]\)if\(!\(\(t\._minEnd\|\|0\)>now\)\)t\.remove\(\);/.test(game) && /\/\/ clear the yard toasts that are done[^\n]*\n    this\.clearToastsKeepLive\(\);/.test(game) && !/document\.getElementById\('toasts'\)\.innerHTML = '';/.test(game),
  'hand-over: the map and a fight start carry a line inside its reading time (same element), only finished lines are cleared (开始探索 was cut at 2.18 s)');

ok(/steerText=s=>s\?\.querySelector\?\.\('\.bs-full'\)\?\.textContent/.test(befriend) && /steerNeed=s=>\(window\.Game\?\.readMs\?\.\(steerText\(s\)\)\|\|2500\)\+300,/.test(befriend) && /const need=steerNeed\(steer\)/.test(befriend), 'the steer\'s reading time is the words line (.bs-full), not the icon line too (en was 7.0 s instead of 3.67 s)');
ok(/dt=Math\.min\(100,now-last\),tabOn=!\(typeof document!=='undefined'&&document\.hidden\)/.test(game) && /dt=Math\.min\(100,now-\(el\._htLast\?\?now\)\)/.test(game) && /steer\._readShown=\(steer\._readShown\|\|0\)\+dt;/.test(befriend) && /dt=Math\.min\(100,steerNow-\(steer\._readLast\?\?steerNow\)\)/.test(befriend), 'holdLine and the steer: a hidden tab does not use up reading time (on-screen time, 100 ms at most per step since r19)');
ok(/if\(!keep&&card\.classList\.contains\('cr-tightest'\)\)card\.classList\.add\('cr-nodex'\);/.test(src('ui.js')) && /#panel>\.card\.cr-split\.cr-nodex \.cr-dex>small\{display:none\}/.test(css2) && !/\.cr-tightest \.cr-dex>small\{display:none\}/.test(css2),
  'r11: a notice arriving in the result card never hides a card line (the dex line went at 0.29 s); only the opening fit may drop it');
ok(/const want=\(catches\(\)>=3\|\|sGoal\)&&!b\.masteryChallenge&&!b\.done&&!b\.befriendResult&&!b\.captureSeq,/.test(befriend),
  'r12: after a pick befriends it the steer does not come back (it came back and the fight end cut it at 1.43 s)');
ok(/if\(lineRead\(\)\)return null;/.test(story), 'r13: no story card opens over a toast still being read (the c1 note card covered 开始探索 at 1.2 s)');
ok(/if\(Game\.storyCardUp\(\)\)return this\.queueToast\(msg,battle,!!fromQueue\);/.test(game) && /Game\.storyCardUp=function\(\)\{/.test(game), 'r14: a new line waits while a story card is up (the map toast was shown under the c1 note card)');
ok(/if\(!calm\(\)\|\|lineRead\(\)\)\{calmFor=0;return;\}/.test(story) && /if\(!v\|\|!TEXT\.play\|\|v\.seen\.c1_play\|\|!v\.playDue\)return false;\n if\(lineRead\(\)\)return false;/.test(story), 'r15: no auto card (Tips, beats, lore, hints) opens over a toast being read (the Tips card covered 开始探索 0.4 s in)');
ok(/if\(card\?\.classList\.contains\('cr-split'\)\)return this\.queueToast\(msg,false,!!fromQueue\);/.test(game), 'r16: a new notice waits while a result card is open (it pushed the S-rank line off screen 0.31 s in)');
// ---- r9 (review of r8 + the slot scan at 672e854eb): every hand-over waits for or carries a line still being read ----
ok(/body\.cb-befriend-open #toasts \.toast:not\(\.cb-live\)\{visibility:hidden\}/.test(css2) && /body:has\(#cb-befriend\) #battle-steer:not\(\.cb-live\),body:has\(#cb-befriend\) #battle-coach-card:not\(\.cb-live\),body:has\(#cb-befriend\) #toasts \.toast-battle:not\(\.cb-live\)\{visibility:hidden\}/.test(css2) && !/body\.cb-befriend-open #toasts\{visibility:hidden\}/.test(css2),
  'hand-over: the befriend card never covers a line still being read (豆豆 斗志耗尽！ went at 1.93 s, the goal line at 0.80 s)');
ok(/if\(this\.battle\?\.befriendPick\)return this\.queueToast\(msg,battle,!!fromQueue\);/.test(game) && /if\(want&&\(!steer\|\|steer\.dataset\.lang!==key\)&&!steerRead&&!b\.befriendPick\)\{/.test(befriend), 'hand-over: a new line waits while the befriend card is open (the card is the only new text, cb-8 line 8)');
ok(/carryCardToastsOut\(card\)\{/.test(game) && /if\(document\.getElementById\('panel'\)\?\.classList\.contains\('open'\)\)this\.game\?\.carryCardToastsOut\?\.\(\);/.test(src('ui.js')) && /const liveSlot=p\.classList\.contains\('open'\)\?/.test(src('ui.js')),
  'hand-over: closing or re-rendering a card gives its live notice back to the toast layer (Go on the fight prep card, the gambit editor)');
ok(/Game\.holdLine\(el,shownText,\{keepWhile:\(\)=>el\.isConnected&&this\.scene==='battle'&&!el\._acted\}\);return;\}/.test(game) && /if\(\(t\._minEnd\|\|0\)>performance\.now\(\)\)t\._acted=true;else t\.remove\(\);/.test(befriend),
  'one rule: the until-acted notices (Mood changed, Not quite, flinched, New move) go through Game.holdLine; a pick ends them only once read');
ok(/const shownLine=pickOpen\?Game\.holdText\(coachCard,''\):\(this\.battleHelpOpen&&!lesson\)\?\(Game\.holdText\(coachCard,''\),''\):Game\.holdText\(coachCard,want,isNow\);/.test(game) && /const pickOpen=!!b\.befriendPick;/.test(game) && /cc\._htText='';cc\._htShown=0;/.test(game),
  'one rule: the coach card\'s line is held its reading time on screen (Game.holdText); only a new lesson, step or Duo showcase takes over at once; nothing new over the befriend card; a fight starts with no held line');
ok(/set\('max-height',Math\.max\(1,Math\.min\(3,wrap\.children\.length\)\)\*44\+'px'\);/.test(game) && /#stage:has\(#battle-ui\.on\) #toasts > \.toast\{flex-shrink:0\}/.test(css2) && /if\(!el\.isConnected\)\{el\._hold=null;el\._onEnd\?\.\(\);return;\}/.test(game),
  'r9 review: a second fight line gets its own row (never squeezed); a line removed from outside still runs its end hook (listeners)');

// ---- Touch fix (scorer C at cfb481ccf): zh 锁定 rendered at 10 px at 320/360/390; every phone skill name is >= 11 px ----
const css = REF ? execFileSync('git', ['show', REF + ':src/vip-games/cat-bond/css/style.css'], { encoding: 'utf8', maxBuffer: 1 << 26 }) : fs.readFileSync('src/vip-games/cat-bond/css/style.css', 'utf8');
ok(/for\(const n of document\.querySelectorAll\('#battle-ui \.move-bar \.move:not\(#mv-lock\) \.mv-name'\)\)/.test(game), 'Touch: fitSkillNames never steps the Lock name (锁定) below the CSS 11 px');
ok(/#mv-lock \.mv-name,html:not\(\.cb-cg\) #stage #battle-ui \.move-bar #mv-lock \.mv-k\{flex:0 0 auto!important;overflow:visible!important/.test(css), 'Touch: the Lock name and its Next line keep their full height in the 52 px phone cell (no squeeze)');

// r17 (v16 scan zh 390 at 4062968d6: the steer line stayed 3499 ms of its 3500): every timed text that is not held by
// Game.holdLine / holdText (which add the 0.3 s fade-in) adds the same 0.3 s margin to its reading time, never the bare one.
{ const sites = { 'vip-befriend.js': befriend, 'battle.js': battle, 'vfx.js': vfx };
  let n = 0, bare = [];
  for (const [f, s] of Object.entries(sites)) for (const m of s.matchAll(/window\.Game\?\.readMs\?\.\([^()]*(?:\([^()]*\))?[^()]*\)(\|\|\d+)?\)?(\+300)?/g)) { n++; if (!m[2]) bare.push(f + ' 「' + m[0] + '」'); }
  ok(n === 4 && !bare.length, `r17: all ${n} timed text sites outside holdLine (steer, Ultimate banner, battle and vfx word floaters; the fish tip is in holdLine since r18) add the 0.3 s margin${bare.length ? '; bare: ' + bare.join(', ') : ''}`); }
{ const ctx = { window: { Game: { readMs: () => 3500 } } };
  const m = /steerText=s=>[^,]*\|\|'',steerNeed=s=>[^,]*,/.exec(befriend);
  let need = 0; if (m) { vm.runInNewContext('var ' + m[0].slice(0, -1) + '; this.need = steerNeed({});', ctx); need = ctx.need; }
  ok(need === 3800, `r17: a steer line with a 3.5 s reading time is held 3.8 s on screen (got ${need} ms)`); }

// r18 (PA 12-25: list every timed text that does not go through holdLine, route them all in one commit):
// no setTimeout in Cat Bond removes or rewrites a text line on its own any more. The one left is the fish ±N pop
// (a number, exempt by ruling 4); an `else setTimeout` is only the fallback where Game.holdLine is missing (node stubs). Canvas text uses the same rule in fight time (Game.readLife = reading time + 0.3 s).
{ const files = ['game.js', 'main.js', 'ui.js', 'vip-befriend.js', 'vip-journal.js', 'vip-story.js', 'vip-icons.js', 'duo-premium.js', 'i18n.js'];
  const hits = [];
  for (const f of files) { const s = src(f); for (const m of s.matchAll(/setTimeout\(\(\)=>\{?\s*([^;]{0,40}?(?:\.remove\(\)|\.textContent=)|armed=false)/g)) if (!/^pop\.remove\(\)/.test(m[1]) && !/else $/.test(s.slice(Math.max(0, m.index - 5), m.index))) hits.push(f + ' 「' + m[0].slice(0, 60) + '」'); }
  ok(!hits.length, `r18: no timer removes or rewrites a text line outside holdLine${hits.length ? '; left: ' + hits.join(', ') : ''}`);
  const main = src('main.js');
  ok(/window\.Game\.holdLine\(button,button\.textContent,\{minMs:5000,fadeIn:0,fadeOut:0,done:restore\}\)/.test(main) && /clearTimeout\(restoreTimer\);button\._hold=null;/.test(main), 'r18: the erase-progress prompt (⚠ 确认清空猫猫存档？再点一次) goes through holdLine, max(5 s, reading time + 0.3 s); the second click cancels it');
  ok(/Game\.readLife=function\(text\)\{return \(Game\.readMs\(text\)\+300\)\/1000;\};/.test(game) && /this\._captureShown = \(this\._captureShown \|\| 0\) \+ dt;/.test(battle) && /\(!this\.captureSeq && \(unread \|\| \(this\.captureReady && !coachOn\)\)\)/.test(battle) && /this\._captureBanner = 1\.2; this\._captureShown = 0;/.test(battle),
    'r18: the capture banner 「继续攻击，收服它！」 stays its reading time + 0.3 s once shown (Game.readLife), even when the cat stops being tamable at once');
  const hm = /Game\.lineVisible=function[\s\S]*?\n  setTimeout\(step,100\);return el;\};\n/.exec(game);
  if (hm && rm) { let now = 0; const timers = []; const ctx = { Game: {}, performance: { now: () => now }, document: { hidden: false }, setTimeout: (fn, ms) => { timers.push({ at: now + ms, fn }); } };
    vm.runInNewContext(rm[0] + hm[0], ctx);
    let goneAt = null; const el = { isConnected: true, style: {}, classList: { add() {}, remove() {}, toggle() {} }, checkVisibility: () => true };
    ctx.Game.holdLine(el, 'Fish: a sharp read earns some', { minMs: 6000, fadeOut: 0, done: () => { goneAt = now; } });
    while (timers.length && now < 20000) { timers.sort((x, y) => x.at - y.at); const t = timers.shift(); now = t.at; t.fn(); }
    ok(goneAt >= 6000 && goneAt <= 6200, `r18: holdLine minMs keeps a short line its floor (6 s fish tip gone at ${goneAt} ms)`); }
  else ok(false, 'r18: holdLine minMs behaviour test could not load holdLine'); }

// r19 (v17 scan zh 1280 at dd0aac3a8: 「🔥 必杀 · 金乌焱！」 was on screen 2446 ms of 2500): a step that comes late (the main
// thread froze at the Ultimate start, nothing painted) adds at most 100 ms of reading time, not 250 ms.
{ const hm = /Game\.lineVisible=function[\s\S]*?\n  setTimeout\(step,100\);return el;\};\n/.exec(game);
  if (hm && rm) { let now = 0; const timers = []; const ctx = { Game: {}, performance: { now: () => now }, document: { hidden: false }, setTimeout: (fn, ms) => { timers.push({ at: now + ms, fn }); } };
    vm.runInNewContext(rm[0] + hm[0], ctx);
    let goneAt = null; const el = { isConnected: true, style: {}, classList: { add() {}, remove() {}, toggle() {} }, checkVisibility: () => true };
    const text = '🔥 必杀 · 金乌焱！', need = ctx.Game.readMs(text) + 300;
    ctx.Game.holdLine(el, text, { fadeOut: 0, done: () => { goneAt = now; } });
    let froze = false; while (timers.length && now < 20000) { timers.sort((x, y) => x.at - y.at); const t = timers.shift(); now = t.at; if (!froze && now >= 200) { froze = true; now += 700; } t.fn(); }
    ok(goneAt >= need + 650, `r19: a 700 ms main-thread freeze counts at most 100 ms (a ${need} ms line gone at ${goneAt} ms, needs >= ${need + 650}; 250 ms steps gave ${need + 550})`); }
  else ok(false, 'r19: holdLine freeze test could not load holdLine'); }

// r20 (v18 scan zh 1280 at 99dc2cfaf: the Tips card opened over 开始探索 in the map card's notice slot and came back over
// 「✓ 完成 2 个羁绊任务」): every story card goes out through one exit, held while a timed line is being read.
{ ok(/Game\.lineBeingRead=function\(\)\{return !!\(typeof document!=='undefined'&&document\.querySelector\?\.\('#toasts \.toast\.cb-live,\.card-toast\.cb-live'\)\);\};/.test(game),
    'r20: Game.lineBeingRead covers a toast and a card notice (.card-toast) inside its reading time');
  ok(/bd\.hidden=cardBlocked\(true\);bd\._shownAt=bd\.hidden\?0:Date\.now\(\);/.test(story) && /const early=\(\)=>!bd\._shownAt\|\|Date\.now\(\)-bd\._shownAt<CARD_GUARD_MS;/.test(story),
    'r20: showCard (the one exit) holds a new card hidden while a line is being read; its tap guard starts when it shows');
  ok(/if\(card\)\{const hide=cardBlocked\(card\.hidden\);if\(card\.hidden&&!hide\)card\._shownAt=Date\.now\(\);card\.hidden=hide;return;\}/.test(story),
    'r20: a held card comes back only once no line is being read (and never over a fight, a panel or the befriend card)');
  const direct = (story.match(/#toasts \.toast\.cb-live/g) || []).length, uses = (story.match(/lineRead\(\)/g) || []).length;
  ok(direct === 0 && uses >= 4, `r20: no story path checks the toast layer on its own (direct ${direct}); showPlay, the calm tick, flush and the exit use lineRead (${uses})`);
  const cb = /const lineRead=\(\)=>[^\n]*\nfunction cardBlocked\(notShown\)\{[^\n]*\}/.exec(story);
  if (cb) { const dom = { panel: false, live: false }; const ctx = { window: { Game: { lineBeingRead: () => dom.live } }, document: { querySelector: q => dom.panel ? {} : null }, game: () => ({ scene: 'map' }) };
    vm.runInNewContext(cb[0] + ';this.cardBlocked=cardBlocked;', ctx);
    dom.live = true; const heldNew = ctx.cardBlocked(true), keepShown = !ctx.cardBlocked(false); dom.live = false; const freeNow = !ctx.cardBlocked(true); dom.panel = true; const underPanel = ctx.cardBlocked(false);
    ok(heldNew && keepShown && freeNow && underPanel, `r20: a new card waits while a line is read (${heldNew}), a shown card stays (${keepShown}), it shows once read (${freeNow}), never under a panel (${underPanel})`); }
  else ok(false, 'r20: cardBlocked not found in vip-story.js'); }

// r21 (checker F NOT SHIP at d41b66aca: 「继续攻击，收服它！」 raised during a coach step lived 1.2 s of fight time, under
// Game.readLife): canvas timed text never skips its reading hold under a state flag. The DOM scan cannot see canvas text,
// so this runs battle.js's own capture-banner code in vm, frame by frame (1/60 s fight time).
{ const world = src('world.js');
  const lf = /Game\.readLife=function\(text\)\{[^\n]*\};/.exec(game);
  const cut = /    const live = this\.liveEnemies\(\);\n    const wasReady = this\.captureReady;\n[\s\S]*?this\._captureBanner - dt; \}\n/.exec(battle);
  if (cut && rm && lf) {
    const gctx = { Game: {} }; vm.runInNewContext(rm[0] + lf[0], gctx);
    const zh = '继续攻击，收服它！', need = gctx.Game.readLife(zh);
    const run = (plan) => {   // plan(t, b) sets coach / hp each frame; returns [first shown t, gone t, raised under coach]
      const e = { hp: 100, maxhp: 100, x: 0, y: 0 };
      const b = { coach: { i: 0, steps: [{ key: 'dodge' }] }, readFight: false, _read2Done: true, captureReady: false, captureSeq: null, _captureBanner: 0,
        slowmo: 0, flash: 0, shakeT: 0, vfx: { ring() {} }, liveEnemies: () => [e],
        captureCoachOn() { return !!this.coach?.steps?.[this.coach.i]?.key || (!!this.readFight && !this._read2Done); } };
      const ctx = { window: { Game: gctx.Game, MorrowwishI18n: { get: () => 'zh' }, MorrowwishAudio: {} }, b };
      vm.runInNewContext('this.step=function(dt){' + cut[0] + '};', ctx);
      let shown = null, gone = null, underCoach = false; const dt = 1 / 60;
      for (let t = 0; t < 20 && gone == null; t += dt) { plan(t, b, e); ctx.step.call(b, dt);
        const up = b._captureBanner > 0, coach = b.captureCoachOn();
        if (up && coach && shown == null) underCoach = true;
        if (up && shown == null) shown = t; if (!up && shown != null && gone == null) gone = t; }
      return [shown, gone, underCoach]; };
    // A: the cat drops under 28 % during the dodge step at 1 s; the step ends at 3 s; the cat leaves the band 0.1 s later.
    const [sA, gA, coachA] = run((t, b, e) => { e.hp = t >= 1 && t < 3.1 ? 20 : 60; if (t >= 3) b.coach.i = 1; });
    ok(!coachA && sA != null && sA >= 3 - 1e-6 && gA - sA >= need - 0.02,
      `r21: the capture banner is not raised under a coach step (${coachA ? 'raised under it' : 'waits'}); it comes up when the step ends (${sA?.toFixed(2)} s) and stays ${(gA - sA).toFixed(2)} s of fight time, needs Game.readLife ${need.toFixed(2)} s`);
    // B: shown at 0.5 s with no coach step; a coach step starts 0.2 s later; the cat leaves the band at once.
    const [sB, gB] = run((t, b, e) => { e.hp = t >= 0.5 && t < 0.6 ? 20 : 60; b.coach.i = t >= 0.7 ? 0 : 1; });
    ok(sB != null && gB - sB >= need - 0.02, `r21: a capture banner already up stays its reading time when a coach step starts mid-read (${(gB - sB).toFixed(2)} s, needs ${need.toFixed(2)} s)`);
    // C: the cat is in the band during the step but leaves it before the step ends: nothing comes up late.
    const [sC] = run((t, b, e) => { e.hp = t >= 1 && t < 2 ? 20 : 60; if (t >= 3) b.coach.i = 1; });
    ok(sC == null, `r21: a capture banner held back by a coach step is dropped when the cat is no longer tamable (${sC == null ? 'dropped' : 'shown at ' + sC.toFixed(2) + ' s'})`);
  } else ok(false, 'r21: the capture banner code (battle.js) or Game.readLife could not be loaded');
  ok(/if \(this\._ultResultBanner > 0 && !this\.ultCinematic && !this\.duoCinematic\) this\._ultResultBanner -= dt;/.test(battle) && /if\(this\._ultResultBanner>0&&!this\.ultCinematic&&!this\.duoCinematic\)\{/.test(battle),
    'r21: the Ultimate result banner counts down only while it is drawn (not under the ultimate or duo cut-in)');
  ok(/cutInUp\(\) \{ return !!this\.ultCinematic \|\| this\.duoCinematic\?\.t > 0 \|\|/.test(battle) && /for\(const fl of this\.floaters\)\{if\(fl\.word&&cutIn\)continue;/.test(battle) && /this\.vfx\.holdWords = this\.cutInUp\(\);/.test(battle) && /if \(this\.holdWords && e\.type === 'text' && e\.word\) continue;/.test(vfx),
    'r21: a battle word floater and a vfx word callout do not age while a cut-in band covers the arena');
  const sf = /  spawnFloat\(x, y, text, color\) \{\n[\s\S]*?\n  \}\n/.exec(world);
  if (sf && rm && lf && wc) { const gctx = { Game: {}, VFX: {} }; vm.runInNewContext(rm[0] + lf[0] + wc[0], gctx);
    const ctx = { window: { Game: gctx.Game, VFX: gctx.VFX } }; vm.runInNewContext('this.Y={floatTexts:null,' + sf[0].trim() + '};', ctx);
    const play = '小橘 在玩 猫爬架！'; ctx.Y.spawnFloat(0, 0, play); ctx.Y.spawnFloat(0, 0, '🐟+5'); ctx.Y.spawnFloat(0, 0, '🌟 双倍产出!');
    const [a, n, g] = ctx.Y.floatTexts;
    ok(a.word && a.life >= gctx.Game.readLife(play) && !n.word && n.life === 1.1 && g.word && g.life >= gctx.Game.readLife('🌟 双倍产出!'),
      `r21: a yard word float stays Game.readLife (「${play}」 ${a.life.toFixed(2)} s, was 1.1 s); a number float keeps 1.1 s`); }
  else ok(false, 'r21: world.js spawnFloat could not be loaded');
  ok(/this\.floatTexts = this\.floatTexts\.filter\(f => f\.t < f\.life\);/.test(world) && /#panel\.open,\.cbs-backdrop:not\(\[hidden\]\)/.test(world),
    'r21: a yard word float lives its own life and does not age while the panel or a story card covers the yard'); }

console.log(fails ? `cat-bond vip pace: FAIL ${fails}` : 'cat-bond vip pace: ok');
process.exit(fails ? 1 : 0);
