// VIP Starbell human pace, battle text paths (SPEC-human-pace.md A2-A6; ACCEPTANCE.md rows T2-T5, T11, H1, P1-P3, P8).
// Red on d818661bd (before the pace fix), green after. Behaviour where the code can run in a vm (vfx callouts, the
// shared SBPace clock), source checks where the code needs the live battle.
import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';import vm from 'node:vm';import {fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url)),root=path.join(here,'../game');const src=f=>{try{return fs.readFileSync(path.join(root,f),'utf8');}catch{return '';}};
let n=0;const bad=[];const check=(name,fn)=>{try{fn();n++;}catch(e){bad.push(name+': '+e.message.split('\n')[0]);}};
const bj=src('js/battle.js'),rc=src('js/resonance/regional-combat.mjs'),lc=src('js/rpg/loop-core.mjs'),wl=src('js/rpg/wild-loop.mjs');

// A small browser stand-in: a clock we move by hand, the real vip-pace.js and the real vfx.js.
function world(lang='en'){
 let t=0;const win={performance:{now:()=>t},document:{documentElement:{lang},querySelectorAll:()=>[]},MorrowwishI18n:{get:()=>lang},setTimeout:()=>0};
 win.window=win;const ctx=vm.createContext(win);
 for(const f of ['js/vip-pace.js','js/vfx.js']){const s=src(f);if(!s)throw new Error(f+' missing');vm.runInContext(s,ctx,{filename:f});}
 const fx=new win.VFX();
 const step=(sec,dt=1/60)=>{for(let k=0;k<Math.round(sec/dt);k++){t+=dt*1000;fx.update(dt);}};
 const words=()=>fx.fx.filter(e=>e.type==='text'&&/[\p{L}]/u.test(e.str)&&!/^[\s+\-x×\d.,%!]*$/u.test(e.str));
 return {win,fx,step,words,ms:()=>t};
}

check('vip-pace.js exists and gives A3 reading times (zh chars/6, en words/3, at least 2.5 s)',()=>{
 const w=world('en');const P=w.win.SBPace;assert.ok(P,'window.SBPace');
 assert.equal(P.rt('Too far: get closer','en'),2500);
 assert.equal(P.rt('This one can be lost: when it glows it lunges. Dodge, then counter.','en'),Math.round(1000+13/3*1000));
 assert.equal(P.rt('这一场会输的：它发光后会扑过来，先闪避再反击。','zh'),Math.round(1000+20/6*1000));
});
check('T3: a word callout stays at least its reading time, then goes',()=>{
 const w=world('en');w.fx.text(100,200,'Too far: get closer','#fff',18);
 w.step(2.4);assert.equal(w.words().length,1,'still on screen at 2.4 s');
 w.step(1.5);assert.equal(w.words().length,0,'gone after its reading time');
});
check('T3: a word callout holds still once it has drifted up (readable, not flying off)',()=>{
 const w=world('en');w.fx.text(100,200,'Wait for it','#fff',18);w.step(1);const y1=w.words()[0]?.y;w.step(1);const y2=w.words()[0]?.y;
 assert.ok(y1!=null&&y2!=null,'alive');assert.equal(y1,y2,'no drift after the first second');
});
check('T3/A6: at most one word callout at a time; the next waits and then gets its own full time',()=>{
 const w=world('zh');w.fx.text(100,200,'太远：走近一点','#fff',18);w.fx.text(300,200,'等它发光，再闪避','#fff',18);
 assert.equal(w.words().length,1,'one at a time');w.step(2.7);
 assert.equal(w.words().length,0,'review C2-1: a short gap frees the shared slot between callouts');w.step(.5);
 assert.equal(w.words().length,1,'the second shows after the first');assert.equal(w.words()[0].str,'等它发光，再闪避');
 w.step(2.1);assert.equal(w.words().length,1,'and keeps its own reading time');
});
check('T3: pure numbers keep the short life (damage numbers are not text blocks, N3)',()=>{
 const w=world('en');w.fx.text(100,200,'+12','#fff',18);w.fx.text(200,200,'-30','#fff',18);w.step(.8);
 assert.equal(w.fx.fx.filter(e=>e.type==='text').length,0);
});
check('T3: a word callout is not cut mid-word at 22 characters',()=>{
 const w=world('en');w.fx.text(100,200,'Wait for its glow, then dodge','#fff',18);assert.equal(w.words()[0]?.str,'Wait for its glow, then dodge');
});
check('T2: the battle centre line (pLine) lasts at least its reading time and shares the one transient slot',()=>{
 const body=rc.slice(rc.indexOf('function pLine('),rc.indexOf('function pLine(')+1600);
 assert.match(body,/SBPace/);assert.match(body,/\brt\??\.?\(/,'pLine uses SBPace.rt');assert.match(body,/claim\(/,'pLine claims the transient slot');
});
check('T2/R3: a rising lunge banner pauses the centre line with its time left, and "Dodged!" stays its reading time',()=>{
 const lc0=rc.slice(rc.indexOf('function lungeCall('),rc.indexOf('function lungeCall(')+2600);
 assert.match(lc0,/_sbLeft|left=|P\.left\(/,'remaining time kept');/* pace r3: the text keeper's time left */assert.match(lc0,/_sbSafeAt|safeAt/,'the Dodged text keeps its reading time');
});
check('T4: canvas banners last at least their reading time, one at a time, through one queue',()=>{
 assert.match(bj,/_sbBanner\(/,'one banner helper');assert.doesNotMatch(bj,/this\._captureBanner = 1\.2;/);assert.doesNotMatch(bj,/this\._ultReadyBanner = 1\.4;/);
 assert.doesNotMatch(bj,/this\._ultReadyBanner=1\.2;/);assert.doesNotMatch(bj,/this\._stallBanner = 1\.2;/);assert.doesNotMatch(bj,/this\._ultResultBanner=kos>0\?2\.0:1\.4;/);
});
check('T4: ULTIMATE READY reminds no sooner than every 6 s',()=>{assert.doesNotMatch(bj,/_ultRemindT>=3 /);assert.match(bj,/_ultRemindT>=6/);});
check('T4: the TAMED sequence holds the battle at least its reading time before finish',()=>{
 assert.doesNotMatch(bj,/captureSeq = \{ t: 1\.35, max: 1\.35/);assert.match(bj.slice(bj.indexOf('startCaptureSeq() {'),bj.indexOf('startCaptureSeq() {')+700),/SBPace\?\.rt\?\.\(/);
});
check('T5: the "Too far" button label stays at least its reading time',()=>{assert.doesNotMatch(bj,/nm\.textContent=old;\},1200\)/);});
check('T11/H1: the coach never auto-advances a step, and its finish line stays its reading time',()=>{
 assert.doesNotMatch(bj,/c\._stepT > \(c\.short\?3\.5:12\)/,'anti-stall auto-advance removed');
 assert.doesNotMatch(bj,/done: b => b\.t > \(b\._coachFinishAt \|\| 0\) \+ 2\.6/,'finish line not a fixed 2.6 s');
});
check('A4: the battle and the lunge clock hold while story dialogue shows',()=>{
 assert.match(bj.slice(bj.indexOf('  update(dt) {'),bj.indexOf('  update(dt) {')+600),/storyOpen|_sbTextHold/);
 const w=rc.slice(rc.indexOf('BP.update=function(dt){'),rc.indexOf('BP.update=function(dt){')+300);assert.match(w,/storyOpen|_sbTextHold/);
});
check('P1: the W3 RISK line is read before the fight starts, not a 0.85 s battle toast',()=>{
 assert.doesNotMatch(wl,/g\.toast\?\.\(\{zh:RISK\[0\],en:RISK\[1\]\}\)/);assert.match(wl,/_sbTextHold/);assert.match(wl,/P\.rt\(\{zh:RISK\[0\],en:RISK\[1\]\}\)/);
});
check('P2/P3: the finish pick shows one steady label that stays until the pick, no flickering float or 0.85 s toast',()=>{
 const t=lc.slice(lc.indexOf('function tickPick('),lc.indexOf('function tickPick(')+900);
 assert.doesNotMatch(t,/vfx\?\.text\?\./,'no float re-drawn every 0.9 s');assert.doesNotMatch(t,/toast\?\.\(\{zh:TXT\.idle/,'idle hint not a toast');
 assert.match(lc,/fpLabel\(/);
});
check('P8: the lure card and Gran\'s bench ignore a tap in the first 0.5 s',()=>{
 const l=lc.slice(lc.indexOf('function lure('),lc.indexOf('function lure(')+1400),be=lc.slice(lc.indexOf('function bench('),lc.indexOf('function bench(')+1600);
 assert.match(l,/SBPace[^;]*ready\(/);assert.match(be,/SBPace[^;]*ready\(/);
});
if(bad.length){console.error('pace-battle: '+bad.length+' failed\n - '+bad.join('\n - '));process.exit(1);}
console.log('pace-battle: '+n+' checks passed');
