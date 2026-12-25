// VIP Starbell human pace r3 (scorer B on pace-starbell-3, PA structural ruling): ONE text keeper (SBPace.keep) times
// every self-hiding text slot by the time it is really on screen, survives scene changes and duel starts (the text
// carries over, or the change waits), and newer lines queue. Rows T20 in PACE-ACCEPTANCE.md.
import assert from 'node:assert/strict';import fs from 'node:fs';import vm from 'node:vm';import {fileURLToPath} from 'node:url';
const game=new URL('../game/',import.meta.url),read=rel=>fs.readFileSync(fileURLToPath(new URL(rel,game)),'utf8');
let n=0;const fails=[];const check=(name,fn)=>{try{fn();n++;}catch(e){fails.push(name+': '+e.message.split('\n')[0]);}};
const nw=read('js/resonance/npc-world.mjs'),gj=read('js/game.js'),rc=read('js/resonance/regional-combat.mjs'),fin=read('js/resonance/finale-combat.mjs'),forge=read('js/resonance/forge-combat-runtime.mjs');

// A fake page: timers run when the test advances time; elements can be hidden (a panel, a duel) or removed.
function world(){
  let t=10000;const timers=[];const fake={now:()=>t,
    setTimeout(fn,ms){timers.push({at:t+Math.max(0,ms|0),fn});return timers.length;},clearTimeout(){},
    jump(ms){t+=ms;},/* time passing inside one task: no timer runs */
    advance(ms){const end=t+ms;for(;;){timers.sort((a,b)=>a.at-b.at);const x=timers[0];if(!x||x.at>end)break;timers.shift();t=x.at;x.fn();}t=end;}};
  const mk=tag=>{const el={tag,nodeType:1,children:[],style:{},dataset:{},className:'',_t:'',isConnected:false,parentElement:null,hiddenBy:null,
    get textContent(){return this._t;},set textContent(v){this._t=String(v);},
    appendChild(c){c.isConnected=el.isConnected||el===body;c.parentElement=el;el.children.push(c);for(const k of c.children)k.isConnected=c.isConnected;return c;},
    replaceChildren(){for(const c of el.children)c.isConnected=false;el.children=[];},
    remove(){if(el.parentElement)el.parentElement.children=el.parentElement.children.filter(c=>c!==el);el.isConnected=false;for(const c of el.children)c.isConnected=false;},
    getBoundingClientRect:()=>({left:40,top:80,width:300,height:36,right:340,bottom:116,x:40,y:80}),
    querySelector(){return null;},querySelectorAll(){return [];},addEventListener(){},setAttribute(){},classList:{add(){},remove(){}}};return el;};
  const body=mk('body');body.isConnected=true;
  const wrap=mk('div');body.appendChild(wrap);
  const vis=el=>{for(let n=el;n;n=n.parentElement)if(n.hiddenBy)return false;return true;};
  const document={body,getElementById:id=>id==='toasts'?wrap:id==='sb-carry'?(body.children.find(c=>c.id==='sb-carry')||null):null,createElement:tag=>mk(tag),documentElement:{lang:'zh-CN'},querySelectorAll:()=>[]};
  const getComputedStyle=el=>({opacity:el.style.opacity===''||el.style.opacity==null?'1':el.style.opacity,visibility:vis(el)?'visible':'hidden',display:'block'});
  const window={document,innerWidth:390,innerHeight:844,addEventListener(){},removeEventListener(){},MorrowwishI18n:{get:()=>'zh'},performance:{now:fake.now},setTimeout:fake.setTimeout,clearTimeout:fake.clearTimeout};
  const ctx={window,document,performance:{now:fake.now},setTimeout:fake.setTimeout,clearTimeout:fake.clearTimeout,getComputedStyle,console};window.window=window;
  vm.createContext(ctx);vm.runInContext(read('js/vip-pace.js'),ctx);
  const carried=()=>{const l=document.getElementById('sb-carry');return l?l.children.filter(c=>c.isConnected&&c.style.opacity!=='0').map(c=>c.textContent):[];};
  return {fake,wrap,body,ctx,P:window.SBPace,mk,carried,shown:()=>wrap.children.filter(c=>c.isConnected&&c.style.opacity!=='0'&&vis(c)).map(c=>c.textContent)};
}
function toaster(w,scene='map'){
  const src=gj;const start=src.indexOf('\n  toast(msg) {');let i=src.indexOf('{',start),d=0,end=-1;for(let j=i;j<src.length;j++){const c=src[j];if(c==='{')d++;else if(c==='}'){d--;if(!d){end=j+1;break;}}}
  const extra=[];for(const m of src.matchAll(/\n  (_paceToast[A-Za-z]*)\(([^)]*)\) \{/g)){let k=src.indexOf('{',m.index),dd=0,e=-1;for(let j=k;j<src.length;j++){const c=src[j];if(c==='{')dd++;else if(c==='}'){dd--;if(!dd){e=j+1;break;}}}extra.push(src.slice(m.index,e));}
  vm.runInContext('globalThis.__G={scene:'+JSON.stringify(scene)+',battle:null,'+[src.slice(start,end),...extra].map(s=>s.trim()).join(',')+'};',w.ctx);return w.ctx.__G;
}
const RT=t=>Math.max(2500,1000+[...t.replace(/[\s\p{P}\p{S}]/gu,'')].length/6*1000);
const COMPANION='暮铃 成了你的同伴';

check('T20a: every timed text slot goes through the one keeper (toast, centre line, lunge banner and its Dodged, finale warnings, cast panel, forge objective)',()=>{
  const P=world().P;for(const f of ['keep','left','seen','shown','whenRead','drop','textLog'])assert.equal(typeof P[f],'function','SBPace.'+f);
  assert.match(gj,/P\.keep\(el,\{slot:'toast',min:ms\}\)/,'toast');
  assert.match(rc,/P\.keep\(d,\{slot:"pline",min:ms\}\)/,'centre line');
  assert.match(rc,/a\.textContent=tr\(DODGED\);window\.SBPace\?\.keep\?\.\(a,\{slot:"lunge"\}\)/,'Dodged');
  assert.match(rc,/P\?\.keep\?\.\(a,\{slot:"lunge",prompt:true\}\)/,'lunge warning (a live prompt)');
  assert.match(fin,/function paceCast\(f,text,el\)\{if\(el&&text\)window\.SBPace\?\.keep\?\.\(el,\{slot:"finale"\}\)/,'finale warnings');assert.match(fin,/if\(f\.cast&&text\)\{[^}]*\}el\.hidden=false;if\(el\.textContent!==text\)el\.textContent=text;paceCast\(f,text,el\);return;\}/);assert.equal((fin.match(/paintWarning\(f,warning,/g)||[]).length,3);/* pace r6: the three finale warnings paint through paintWarning */
  assert.match(rc,/if\(P\?\.label\)P\.label\(sp,next,\{slot:"castpanel"\}\);else sp\.textContent=next;r\._sbPanelShows=sp\.textContent===next;/,'cast panel: a label is replaced only once read');assert.match(gj,/window\.SBPace\.label\(poiseLabel,label,\{slot:'poise',hide:'pause',state:true/,'poise label (a state slot)');assert.match(forge,/window\.SBPace\.label\(objective,ft,\{slot:"forgeobj"\}\)/,'forge objective');
  assert.match(rc,/\{const sp=document\.querySelector\("#cb-region-combat span"\),P=window\.SBPace;if\(sp&&P\?\.left&&P\.shown\(sp\)&&P\.left\(sp\)>0\)return;\}\n   const t=target\(b\);/,'a new cast waits for the label on screen (only while it is shown: a hidden panel never stalls a fight)');assert.match(rc,/const before=r\.cast\.remaining;r\.cast\.remaining-=dt;/,'the cast clock itself is never held');assert.match(rc,/if\(r&&r\._sbPanelShows===false\)paintHud\(b\);/,'re-tried each frame (no stall)');
  assert.match(rc,/if\(r\.cast&&!r\.cast\._paced&&r\._sbPanelShows\)\{/,'the cast is stretched from when its warning shows');
  assert.match(gj,/if\(!danger\(item\)&&document\.getElementById\('sb-carry'\)\?\.childElementCount\)return later\(250\);/,'a new toast waits for a carried line (two blocks at most)');
});
check('T20b (scorer B line 1, main path): the companion toast raised under the 迎战 panel starts its clock when it shows, so it gets its full reading time on screen',()=>{
  const w=world();const G=toaster(w,'map');w.wrap.hiddenBy='panel';G.toast(COMPANION);
  w.fake.advance(900);assert.deepEqual(w.shown(),[],'hidden by the panel');w.wrap.hiddenBy=null;G.scene='battle';/* the 迎战 tap closes the panel and the fight begins */
  w.fake.advance(RT(COMPANION)-150);assert.deepEqual(w.shown(),[COMPANION],'still on screen '+(RT(COMPANION)-150)+' ms after it first showed');
  w.fake.advance(800);assert.deepEqual(w.shown(),[],'then it goes');
  const log=w.P.textLog();assert.ok(log.some(r=>r.text===COMPANION&&!r.short&&r.seen>=RT(COMPANION)-60),'logged with its full time: '+JSON.stringify(log));
});
check('T20c: a text read in part that a scene change or duel start hides is carried over for the time it still owes',()=>{
  const w=world();const G=toaster(w,'map');G.toast(COMPANION);w.fake.advance(1000);assert.deepEqual(w.shown(),[COMPANION]);
  w.wrap.hiddenBy='duel';w.fake.advance(300);assert.deepEqual(w.carried(),[COMPANION],'carried over the duel');
  w.fake.advance(RT(COMPANION)-1000-500);assert.deepEqual(w.carried(),[COMPANION],'for the rest of its time');w.fake.advance(1200);assert.deepEqual(w.carried(),[],'then gone');
  const r=w.P.textLog(true).find(x=>x.text===COMPANION&&x.slot==='toast');assert.ok(r&&!r.short&&r.seen+r.carried>=RT(COMPANION)-60,JSON.stringify(r));
});
check('T20d: a text removed early (battle end, banner swap) is carried over; a live prompt ended by the player\'s input is not',()=>{
  const w=world();const el=w.mk('b');w.body.appendChild(el);el.textContent='✓ 躲开了！等它扑空';w.P.keep(el,{slot:'lunge'});w.fake.advance(1200);w.P.drop(el);
  assert.deepEqual(w.carried(),['✓ 躲开了！等它扑空'],'carried');w.fake.advance(1500);assert.deepEqual(w.carried(),[]);
  const r=w.P.textLog().find(x=>x.slot==='lunge');assert.ok(r&&!r.short&&r.carried>0,JSON.stringify(r));
  const p=w.mk('b');w.body.appendChild(p);p.textContent='⚠ 它要扑来！点「闪避」';w.P.keep(p,{slot:'lunge',prompt:true});w.fake.advance(600);w.P.input();w.fake.advance(100);
  w.P.drop(p);assert.deepEqual(w.carried(),[],'a prompt the player answered is not carried');const q=w.P.textLog().find(x=>x.prompt);assert.ok(q&&q.input&&!q.short,JSON.stringify(q));
});
check('T20e (scorer B line 2): "Dodged!" is never cut by the lunge timer: the banner close waits on the keeper, a new lunge waits (textBusy), and the second dash of a double waits in a gap phase',()=>{
  assert.match(rc,/P\.whenRead\(ab,\(\)=>\{if\(old\._sbClosing&&old\.isConnected\)\{old\._sbClosing=false;close\(\);\}\}\);return;\}/,'close waits for the reading time');
  assert.match(rc,/L\.next-=dt;if\(L\.next>0\)return false;if\(textBusy\(b\)\)\{b\._sbLungePending=performance\.now\(\);return false;\}b\._sbLungePending=0;/,'a due lunge waits for a toast or Dodged on screen');
  assert.match(rc,/if\(textBusy\(b\)\)\{L\.phase="gap";return true;\}secondDash\(b,L,e,me\);return true;\}/,'double: the second warning waits');
  assert.match(rc,/if\(L\.phase==="gap"\)\{if\(textBusy\(b\)\)return true;secondDash\(b,L,e,me\);return true;\}/,'gap phase');
  assert.match(gj,/if\(this\.scene==='battle'&&performance\.now\(\)-\(this\.battle\?\._sbLungePending\|\|-1e9\)<300\)return later\(250\);/,'no new toast while a lunge waits; a stale stamp never holds toasts');
  assert.match(rc,/if\(old\._sbClose\)old\._sbClose\(\);else old\.remove\(\);/,'a lunge replacing a closing Dodged runs the real close (flush and release)');
  const w=world();const fn=rc.match(/function textBusy\(b\)\{[^\n]*\}/)[0];
  const box=w.mk('div');w.body.appendChild(box);const a=w.mk('b');box.appendChild(a);a.textContent='✓ 躲开了！等它扑空';box._sbSafeAt=1;box.querySelector=()=>a;
  w.ctx.document.getElementById=id=>id==='sb-lunge-call'?box:null;w.ctx.window.__game={};vm.runInContext(fn+';globalThis.tb=textBusy;',w.ctx);
  {const t=w.mk('div');w.body.appendChild(t);t.textContent='Luna protects You';t._sbBorn=w.fake.now();t.style.opacity='0';w.P.keep(t,{slot:'toast'});w.ctx.window.__game={_paceToastCur:{el:t}};assert.equal(w.ctx.tb({}),true,'a toast still fading in holds the lunge (slot scan 1280 en: it flashed 56 ms)');w.ctx.window.__game={};}
  w.P.keep(a,{slot:'lunge'});w.fake.advance(1000);assert.equal(w.ctx.tb({}),true,'busy while Dodged owes time');w.fake.advance(1700);assert.equal(w.ctx.tb({}),false,'free once read');
});
check('T20f (review r3): a prompt replaced by "Dodged!" right after the Dodge tap is logged answered, not short; an emptied text leaves the keeper',()=>{
  const w=world();const a=w.mk('b');w.body.appendChild(a);a.textContent='⚠ 它要扑来！点「闪避」';w.P.keep(a,{slot:'lunge',prompt:true});w.fake.advance(620);w.P.input();w.fake.advance(20);
  a.textContent='✓ 躲开了！等它扑空';w.P.keep(a,{slot:'lunge'});const r=w.P.textLog().find(x=>x.prompt);assert.ok(r&&r.input&&!r.short,JSON.stringify(r));
  w.fake.advance(2600);a.textContent='';w.fake.advance(100);assert.equal(w.P.left(a),0);assert.ok(!w.P.textLog(true).some(x=>x.text===''),'no empty records');
});
check('T20g (review r3): a HUD warning hidden by a cinematic pauses (no copy); a toast hidden for a moment is carried and the copy goes when it shows again (never two)',()=>{
  const w=world();const hud=w.mk('span');w.body.appendChild(hud);hud.textContent='危险预警 · 快躲开';w.P.keep(hud,{slot:'castpanel'});w.fake.advance(1000);
  hud.hiddenBy='cinematic';w.fake.advance(400);assert.deepEqual(w.carried(),[],'paused, not carried');hud.hiddenBy=null;w.fake.advance(1000);assert.ok(w.P.left(hud)>0,'its time still owed after the pause');w.fake.advance(700);assert.equal(w.P.left(hud),0);
  const w2=world();const G=toaster(w2,'map');G.toast(COMPANION);w2.fake.advance(1000);w2.wrap.hiddenBy='flash';w2.fake.advance(100);assert.deepEqual(w2.carried(),[COMPANION]);
  w2.wrap.hiddenBy=null;w2.fake.advance(400);assert.equal(w2.shown().length+w2.carried().length,1,'one copy on screen, never two: '+JSON.stringify([w2.shown(),w2.carried()]));
  w2.fake.advance(RT(COMPANION)-1000-500-150);assert.equal(w2.shown().length+w2.carried().length,1,'and the line stays the time it is owed');
});
check('T20h (review 2): a carried copy cut by new text is logged short; a HUD label removed with its fight is not carried',()=>{
  const w=world();const el=w.mk('div');w.body.appendChild(el);el.textContent='铃声把它引来了！';w.P.keep(el,{slot:'pline'});w.fake.advance(800);el.hiddenBy='duel';w.fake.advance(100);assert.equal(w.carried().length,1);
  el.textContent='新的一句';w.fake.advance(100);const r=w.P.textLog().find(x=>x.text==='铃声把它引来了！');assert.ok(r&&r.short,'the cut copy shows in the log: '+JSON.stringify(r));
  const w2=world();const sp=w2.mk('span');w2.body.appendChild(sp);sp.textContent='星蚀幻灵 · 暗属性';w2.P.keep(sp,{slot:'castpanel'});w2.fake.advance(1000);sp.remove();w2.fake.advance(100);assert.deepEqual(w2.carried(),[],'no label copy over the win card');
});
check('T20i (checker B 390 zh, class: a state label flips as fast as the state): SBPace.label never lets a label flicker; a hidden label changes freely',()=>{
  const w=world();const el=w.mk('span');w.body.appendChild(el);const L=t=>w.P.label(el,t,{slot:'poise',hide:'pause'});
  const A='铃舌兽 · 虚弱',B='铃舌兽 · 韧性 · 打空它会虚弱';L(A);w.fake.advance(1700);
  const flips=[];for(let t=0;t<6000;t+=50){L(t<100||t>=100&&t<150?B:(t<200?A:(t%900<450?B:A)));flips.push(el.textContent);w.fake.advance(50);}
  const runs=[];let cur=null,n=0;for(const x of flips){if(x===cur)n++;else{if(cur!=null)runs.push([cur,n*50]);cur=x;n=1;}}
  for(const [t,ms] of runs.slice(1))assert.ok(ms>=w.P.rt(t)-60,'shown '+ms+' ms: '+t);
  assert.ok(!w.P.textLog(true).some(r=>r.short&&r.end!=='live'),'no short label in the log');
  el.hiddenBy='bar';L(B);assert.equal(el.textContent,B,'hidden: changes at once');
});
check('T20j (PA ruling): a state slot is never logged short; carryNow carries a read-in-part line before a scene change hides it',()=>{
  const w=world();const el=w.mk('span');w.body.appendChild(el);w.P.label(el,'铃舌兽 · 虚弱',{slot:'poise',state:true,now:true});w.fake.advance(300);w.P.label(el,'铃舌兽 · 韧性',{slot:'poise',state:true,now:true});w.fake.advance(100);
  assert.ok(!w.P.textLog().some(r=>r.short),'state words follow the state');
  const w2=world();const d=w2.mk('div');w2.body.appendChild(d);d.textContent='它累坏了：打倒它！';w2.P.keep(d,{slot:'pline'});w2.fake.advance(1000);w2.P.carryNow();assert.deepEqual(w2.carried(),['它累坏了：打倒它！'],'carried at once, no drop-out');
});
check('T20k (scan r5: a line cut at battle end 163 ms before its carry; toast + carry + win card): every end-of-battle path carries first, and a post-fight toast waits for the carry',()=>{
  for(const [name,src,re] of [['regional',rc,/GP\.endBattle=function\(\)\{\s*window\.SBPace\?\.carryNow\?\.\(\);/],['finale',fin,/GP\.endBattle=function\(\)\{\s*window\.SBPace\?\.carryNow\?\.\(\);/],['forge',forge,/GP\.endBattle=function\(\)\{\s*window\.SBPace\?\.carryNow\?\.\(\);/],['base',gj,/endBattle\(\) \{\s*const b = this\.battle;\s*if \(!b\) return;\s*window\.SBPace\?\.carryNow\?\.\(\);/]])
    assert.match(src,re,name+' endBattle carries every owed line before it removes anything');
  assert.match(gj,/const post=battle&&!!this\.battle\?\.done&&!\/⚠\|危险\|\[Dd\]anger\|重击\|\[Hh\]eavy\|蓄力\|\[Cc\]harg\/\.test\(message\);\n    const item=\{msg,localized,message,battle:battle&&!post,/,'a non-warning toast raised after the fight is not a fight notice; a warning stays one (dropped with the fight scene)');
  {const w=world();const t=w.mk('div');w.wrap.appendChild(t);t.textContent='+2 铃音';w.P.keep(t,{slot:'toast'});w.fake.advance(500);w.P.carryNow();assert.deepEqual(w.carried(),[],'carryNow never copies a toast (it stays on screen)');}
  assert.match(gj,/if\(!danger\(item\)&&this\.scene==='battle'&&this\.battle\?\.done\)return later\(250\);/,'the pump holds it while the battle end runs');
  const w=world();const d=w.mk('div');w.body.appendChild(d);d.textContent='它累坏了：打倒它！';w.P.keep(d,{slot:'pline'});w.fake.advance(1200);w.P.carryNow();d.remove();w.fake.advance(60);
  assert.deepEqual(w.carried(),['它累坏了：打倒它！'],'removed right after carryNow: one copy, no gap');assert.ok(!w.P.textLog().some(r=>r.short),'not logged short');
});
check('T20l (scan r5 A1: the opening card stayed painted 0.7-1.4 s after Fight it): the card closes and the stage darkens in the tap task; the map is built after the next paint',()=>{
  const fn=nw.slice(nw.indexOf('function fightFirstGo(){'),nw.indexOf('function openingEncounter('));
  assert.ok(fn.indexOf('h.dataset.sbFightCurtain="1"')>=0,'curtain at once');
  assert.match(fn,/requestAnimationFrame\(\(\)=>setTimeout\(go,0\)\);setTimeout\(go,250\);/,'map built after a paint, with a fallback');
  assert.doesNotMatch(fn.replace(/const go=\(\)=>\{[^}]*\};/,''),/g\.openWorldMap\("harbor"\)/,'never built in the tap task');
  assert.match(nw,/const r=api\.meetTraveler\(token\);if\(r\.ok\|\|api\.view\(\)\.openingMet\)\{dispose\(\);if\(!window\.State\.S\?\.vipRpg\?\.firstWin\)fightFirstGo\(\);\}/,'the card is disposed before the fight is set up');
});
check('T20m (gate r5b: castpanel logged short 0-41 ms at battle end): a label set in the same task as carryNow (never painted) is not counted as seen and not logged short; a read line is still carried',()=>{
  const w=world();const line=w.mk('div');w.body.appendChild(line);line.textContent='它累坏了：打倒它！';w.P.keep(line,{slot:'pline'});w.fake.advance(1200);
  const panel=w.mk('div');w.body.appendChild(panel);w.P.label(panel,'风铃镇 · 铃舌兽',{slot:'castpanel'});w.fake.jump(5);w.P.carryNow();w.fake.jump(40);w.P.carryNow();/* the wrapper's call, its save work, then the base endBattle's call */panel.remove();line.remove();w.fake.advance(120);
  assert.ok(!w.P.textLog().some(r=>r.short),'nothing logged short: '+JSON.stringify(w.P.textLog().filter(r=>r.short).map(r=>r.slot+' '+r.seen)));assert.deepEqual(w.carried(),['它累坏了：打倒它！']);
});
check('T20n (PA ruling, pace-starbell-5): a cast panel cut by the fight end is state-ended, tied to the fight-over stamp; one cut with no fight end, or after an earlier fight end, still fails',()=>{
  const run=(between)=>{const w=world();const p=w.mk('div');w.body.appendChild(p);w.P.label(p,'风铃镇 · 古根巨兽',{slot:'castpanel'});w.fake.advance(300);between(w);p.remove();w.fake.advance(120);return w.P.textLog().filter(r=>r.slot==='castpanel');};
  const cut=run(()=>{});assert.equal(cut.length,1);assert.ok(cut[0].short&&!cut[0].fightEnd,'cut short with no fight end: short');
  const won=run(w=>w.P.fightEnd({done:true,result:'win'}));assert.ok(!won[0].short,'cut by the win: not short');
  assert.equal(won[0].fightEnd.result,'win');assert.ok(won[0].fightEnd.at<=won[0].fightEnd.goneAt&&won[0].fightEnd.goneAt-won[0].fightEnd.at<=1000,'stamp at or before the panel left, logged');
  {const w=world();const p=w.mk('div');w.body.appendChild(p);p.textContent='离开红圈！';w.P.keep(p,{slot:'finale'});w.fake.advance(300);w.P.fightEnd({done:true,result:'win'});p.remove();w.fake.advance(120);const r=w.P.textLog().find(x=>x.slot==='finale');assert.ok(r&&!r.short&&r.fightEnd,'a finale warning cut by the fight end takes the same stamp test');}
  {const w=world();const p=w.mk('div');w.body.appendChild(p);p.textContent='离开红圈！';w.P.keep(p,{slot:'finale'});w.fake.advance(300);p.remove();w.fake.advance(120);assert.ok(w.P.textLog().find(x=>x.slot==='finale').short,'a finale warning cut with no fight end is short');}
  const notDone=run(w=>w.P.fightEnd({done:false,result:''}));assert.ok(notDone[0].short,'no stamp while the fight is not over');
  {const w=world();w.P.fightEnd({done:true,result:'win'});w.fake.advance(2000);const p=w.mk('div');w.body.appendChild(p);w.P.label(p,'风铃镇 · 铃舌兽',{slot:'castpanel'});w.fake.advance(300);p.remove();w.fake.advance(120);
    assert.ok(w.P.textLog().find(r=>r.slot==='castpanel').short,'an earlier fight end does not excuse a later panel');}
  {const w=world();const p=w.mk('div');w.body.appendChild(p);w.P.label(p,'风铃镇 · 铃舌兽',{slot:'castpanel'});w.fake.advance(300);p.remove();w.fake.advance(1500);w.P.fightEnd({done:true,result:'win'});w.fake.advance(100);
    assert.ok(w.P.textLog().find(r=>r.slot==='castpanel').short,'a panel gone before the fight end still fails');}
  {const w=world();const t=w.mk('div');w.body.appendChild(t);t.textContent='它累坏了：打倒它！';w.P.keep(t,{slot:'pline'});w.fake.advance(300);w.P.fightEnd({done:true,result:'win'});w.P.carryNow();t.remove();w.fake.advance(3000);
    assert.ok(!w.P.textLog().some(r=>r.slot==='pline'&&(r.short||r.fightEnd)),'other slots are never state-ended: a line is carried instead');}
  for(const [name,src] of [['base',gj],['regional',rc],['finale',fin],['forge',forge]])assert.match(src,/window\.SBPace\?\.carryNow\?\.\(\);\/\*[^*]*\*\/window\.SBPace\?\.fightEnd\?\.\(this\.battle\);/,name+' endBattle stamps the fight end');
});
check('T20o (scorer B on pace-starbell-5: "Bell pulse incoming" up 0.20 s, then the shield broke and hid it): no fight warning vanishes early because its cast ended; it is replaced by a resolution line held for its reading time, and no warned cast starts when the next hit ends it',()=>{
  const a=fin.indexOf(' function nextHitEnds('),z=fin.indexOf(' const update=BP.update;');assert.ok(a>0&&z>a,'finale helpers present');
  const w=world();w.ctx.tr=(zh,en)=>zh;vm.runInContext(fin.slice(a,z)+';this.H={nextHitEnds,noteHit,resolveCast,resolving,paintWarning};',w.ctx);const H=w.ctx.H;
  const el=w.mk('div');el.dataset={};w.body.appendChild(el);const f={cast:{node:-1,remaining:1.5}};
  H.paintWarning(f,el,'铃光将爆发，离开红圈！');assert.ok(f.cast.remaining>=2.6,'warning stretched to its reading time + 0.1 s');w.fake.advance(200);
  H.resolveCast(f,'护盾破碎，铃光散了！','Shield broken — the pulse fizzles!');assert.equal(f.cast,null);H.paintWarning(f,el,'');
  assert.equal(el.hidden,false,'not hidden');assert.equal(el.textContent,'护盾破碎，铃光散了！','resolution line in its place');assert.equal(el.dataset.sbResolution,'1');
  for(let i=0;i<40;i++){w.fake.advance(100);H.paintWarning(f,el,'');}
  assert.equal(el.hidden,true,'the resolution line ends after its reading time');w.fake.advance(800);
  const log=w.P.textLog();const warn=log.find(r=>r.slot==='finale'),res=log.find(r=>r.slot==='finres');
  assert.ok(warn&&warn.resolved&&!warn.short,'the cancelled warning is logged resolved, not short');assert.ok(res&&!res.short&&res.seen>=res.need-60,'the resolution line had its reading time: '+JSON.stringify(res));
  {const g=world();g.ctx.tr=(zh,en)=>zh;vm.runInContext(fin.slice(a,z)+';this.H={paintWarning};',g.ctx);const e2=g.mk('div');e2.dataset={};g.body.appendChild(e2);const f2={cast:{node:-1,remaining:1.5}};g.ctx.H.paintWarning(f2,e2,'离开红圈！');g.fake.advance(200);f2.cast=null;g.ctx.H.paintWarning(f2,e2,'');
    assert.equal(e2.hidden,true,'a cast that just ends (released) hides its warning');}
  assert.equal(H.nextHitEnds({hitMax:6},{alive:true,hp:5,maxhp:300}),true,'shield at 5 hp, hits of 6: no new warned cast');assert.equal(H.nextHitEnds({hitMax:6},{alive:true,hp:60,maxhp:300}),false);
  assert.equal(H.nextHitEnds({},{alive:true,hp:3,maxhp:300}),true,'before any hit: 2% of max hp');
  {const f3={},e3={alive:true,hp:300,maxhp:300};e3.hp=200;H.noteHit(f3,e3,300);assert.equal(f3.hitMax,undefined,'an Ultimate (100 of 300) is not counted');e3.hp=192;H.noteHit(f3,e3,200);assert.equal(f3.hitMax,8);e3.hp=50;assert.equal(H.nextHitEnds(f3,e3),false,'pulses go on after an Ultimate');}
  /* every cancel site in the finale resolves; the only bare f.cast=null are the releases after a full cast */
  const bare=[...fin.matchAll(/f\.cast=null/g)].map(m=>fin.slice(Math.max(0,m.index-40),m.index+12));
  for(const b of bare)assert.match(b,/const c=f\.cast;f\.cast=null|function resolveCast|f\.cast;f\.cast=null/,'bare f.cast=null outside a release: '+b);
  for(const site of ['护盾破碎，铃光散了！','噬忆兽倒下，回响散了！','牵引已切断！','伙伴稳住了牵引！','暮铃听见了，铃光散了！'])assert.ok(fin.includes('resolveCast(f,"'+site),'resolution at '+site);
  assert.doesNotMatch(fin,/warning\.hidden=!f\.cast/,'no warning is hidden straight from the cast state');
  assert.equal((fin.match(/nextHitEnds\(f,(shield|core)\)/g)||[]).length,2,'both warned-cast starts check the next hit');
  assert.match(rc,/if\(L\.phase==="idle"\)\{if\(r\.cast\)return false;if\(guidedFirst\(b\)&&\(b\._sbDodges\|0\)>=J\.dodges\)return false;if\(!guidedFirst\(b\)&&e\.hp<=Math\.max\(L\.hitMax\|\|0,e\.maxhp\*\.02\)\)return false;/,'no lunge warning starts when the next hit beats the foe');
});
if(fails.length){console.error('pace-keeper FAILED '+fails.length+':\n- '+fails.join('\n- '));process.exitCode=1;}else console.log('pace-keeper: '+n+' checks passed');
