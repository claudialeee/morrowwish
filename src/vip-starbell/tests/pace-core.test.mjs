// VIP Starbell human pace, core paths (SPEC-human-pace.md section A; read-back /var/tmp/sbpace/ACCEPTANCE.md rows
// T1 D1-D5 D13 R1 T7): toasts stay their reading time and never cut each other, dialogue and cinematic lines wait for
// a tap that comes at least 0.5 s after the line, nothing pops up in the 0.6 s after a dialogue closes.
import assert from 'node:assert/strict';import fs from 'node:fs';import vm from 'node:vm';import {fileURLToPath} from 'node:url';
const game=new URL('../game/',import.meta.url),read=rel=>fs.readFileSync(fileURLToPath(new URL(rel,game)),'utf8');
let n=0;const fails=[];const check=(name,fn)=>{try{fn();n++;}catch(e){fails.push(name+': '+e.message.split('\n')[0]);}};

// A fake page clock: timers run only when the test advances time.
function world(){
  let t=10000;/* a page has been open a while: performance.now() is never 0 */const timers=[];const fake={
    now:()=>t,
    setTimeout(fn,ms){timers.push({at:t+Math.max(0,ms|0),fn});return timers.length;},clearTimeout(){},
    advance(ms){const end=t+ms;for(;;){timers.sort((a,b)=>a.at-b.at);const x=timers[0];if(!x||x.at>end)break;timers.shift();t=x.at;x.fn();}t=end;}
  };
  const mk=()=>{const el={children:[],style:{},dataset:{},className:'',textContent:'',isConnected:false,
    appendChild(c){c.isConnected=true;c.parent=el;el.children.push(c);return c;},
    replaceChildren(){for(const c of el.children)c.isConnected=false;el.children=[];},
    remove(){if(el.parent){el.parent.children=el.parent.children.filter(c=>c!==el);}el.isConnected=false;},
    querySelectorAll(){return [];},addEventListener(){},classList:{add(){},remove(){}}};return el;};
  const wrap=mk();
  const document={getElementById:id=>id==='toasts'?wrap:null,createElement:()=>mk(),documentElement:{lang:'zh-CN'},querySelectorAll:()=>[]};
  const window={document,addEventListener(){},removeEventListener(){},MorrowwishI18n:{get:()=>fake.lang||'zh'},performance:{now:fake.now},setTimeout:fake.setTimeout,clearTimeout:fake.clearTimeout};
  const ctx={window,document,performance:{now:fake.now},setTimeout:fake.setTimeout,clearTimeout:fake.clearTimeout,getComputedStyle:()=>({}),console};
  window.window=window;vm.createContext(ctx);
  const pace=(()=>{try{return read('js/vip-pace.js');}catch{return '';}})();
  if(pace)vm.runInContext(pace,ctx);
  return {fake,wrap,ctx,shown:()=>wrap.children.filter(c=>c.isConnected&&c.style.opacity!=='0').map(c=>c.textContent)};
}
// The real Game.toast (and the helpers it calls), cut out of game.js and bound to a stub game object.
function toaster(w,scene='yard'){
  const src=read('js/game.js');const start=src.indexOf('\n  toast(msg) {');assert.ok(start>0,'Game.toast found');
  let i=src.indexOf('{',start),d=0,end=-1;for(let j=i;j<src.length;j++){const c=src[j];if(c==='{')d++;else if(c==='}'){d--;if(!d){end=j+1;break;}}}
  let body=src.slice(start,end);
  const extra=[];for(const m of src.matchAll(/\n  (_paceToast[A-Za-z]*)\(([^)]*)\) \{/g)){let k=src.indexOf('{',m.index),dd=0,e=-1;for(let j=k;j<src.length;j++){const c=src[j];if(c==='{')dd++;else if(c==='}'){dd--;if(!dd){e=j+1;break;}}}extra.push(src.slice(m.index,e));}
  vm.runInContext('globalThis.__G={scene:'+JSON.stringify(scene)+',battle:null,'+[body,...extra].map(s=>s.trim()).join(',')+'};',w.ctx);
  return w.ctx.__G;
}
const RT=(t,k='zh')=>{if(k==='zh')return Math.max(2500,1000+[...t.replace(/[\s\p{P}\p{S}]/gu,'')].length/6*1000);return Math.max(2500,1000+t.trim().split(/\s+/).length/3*1000);};

check('the shared pace helper exists and uses the spec reading time (A3)',()=>{
  const w=world();assert.ok(w.ctx.window.SBPace,'js/vip-pace.js defines window.SBPace');const P=w.ctx.window.SBPace;
  assert.equal(P.rt('好',  'zh'),2500);assert.equal(P.rt('一二三四五六七八九十一二三四五六七八九十一二三四','zh'),Math.round(1000+24/6*1000));
  assert.equal(P.rt('Dodge the gold ring first, then strike back while it rests','en'),Math.round(1000+11/3*1000));
  assert.equal(P.rt({zh:'好',en:'one two three four five six seven eight nine ten'},'en'),Math.round(1000+10/3*1000));
  assert.ok(/<script src="js\/vip-pace\.js\?v=[^"]+"><\/script>/.test(read('index.html')),'index.html loads vip-pace.js');
  const html=read('index.html');assert.ok(html.indexOf('js/vip-pace.js')<html.indexOf('js/game.js'),'loaded before game.js');
});
check('a field toast stays its reading time, zh and en (A3)',()=>{
  for(const [k,msg] of [['zh','获得：航图碎片。把它带回港口，檐灯会告诉你下一站在哪里。'],['en','Found: a chart piece. Bring it back to the harbor and the lamp will tell you where to go next.']]){
    const w=world();w.fake.lang=k;const G=toaster(w);G.toast(msg);const need=RT(msg,k);
    w.fake.advance(need-50);assert.deepEqual(w.shown(),[msg],k+': still readable at '+(need-50)+' ms');
    w.fake.advance(2000);assert.deepEqual(w.shown(),[],k+': gone after its time');
  }
});
check('a battle toast stays its reading time, and a second one never cuts the first (A3, A6)',()=>{
  const w=world();const G=toaster(w,'battle');const a='它被打断了！趁它晕眩的三秒钟快反击吧',b='暮铃加入了战斗，和你一起守住星铃';
  G.toast(a);w.fake.advance(1000);G.toast(b);
  w.fake.advance(RT(a)-1100);assert.deepEqual(w.shown(),[a],'first still up, alone');
  w.fake.advance(800);assert.deepEqual(w.shown(),[b],'then the second');
  w.fake.advance(RT(b)-500);assert.deepEqual(w.shown(),[b]);
});
check('field toasts never stack: one at a time (A6)',()=>{
  const w=world();const G=toaster(w);G.toast('一');G.toast('二');G.toast('三');
  assert.equal(w.shown().length,1);let seen=new Set(w.shown());for(let t=0;t<9000;t+=100){w.fake.advance(100);assert.ok(w.shown().length<=1,'at most one at '+t+' ms');w.shown().forEach(x=>seen.add(x));}
  assert.deepEqual([...seen],['一','二','三'],'all three shown in turn, none lost');
});
check('no toast in the first 0.6 s after a dialogue closes (A5)',()=>{
  const w=world();const G=toaster(w);w.ctx.window.SBPace.closed();G.toast('之后');
  w.fake.advance(550);assert.deepEqual(w.shown(),[],'held');w.fake.advance(100);assert.deepEqual(w.shown(),['之后'],'then shown');
});
check('story dialogue: no timer by default, a tap in the first 0.5 s does not advance, close is recorded (A1 A2 A5)',()=>{
  const s=read('js/resonance/dialogue-ui.mjs');
  assert.match(s,/auto\?\?false/,'Auto stays off by default');
  assert.match(s,/const paceOk=\(\)=>!window\.SBPace\|\|window\.SBPace\.ready\('dialogue'\)/,'the guard is the shared 0.5 s pace guard');
  assert.match(s,/function next\(\)\{if\(!paceOk\(\)\)return;/,'next() (tap, Enter/Space, Continue) asks the guard first');
  assert.match(s,/function skip\(\)\{if\([^)]*!paceOk\(\)\)return;/,'skip() asks the guard');
  assert.match(s,/engine\.choose\(c\.id\)[^]*?/,'choices exist');assert.match(s,/addEventListener\("click",\(\)=>\{if\(!paceOk\(\)\)return;if\(persist\(engine\.choose/,'a choice tap is guarded');
  assert.match(s,/SBPace[^;]*\.mark\(/,'each line marks when it appeared');
  assert.match(s,/function dispose\(\)\{[^}]*SBPace[^}]*closed\(\)/,'closing the box starts the 0.6 s gap');
  assert.match(s,/Math\.max\([^;]*SBPace[^;]*\.rt\(/,'opt-in Auto never shows a line for less than its reading time');
});
check('cinematic story lines never advance on a timer, and a tap in the first 0.5 s does not count (A1 A2)',()=>{
  const c=read('js/resonance-cinematic.mjs');assert.doesNotMatch(c,/mode:\s*['"]auto['"]/,'no auto scene mode');
  const p=read('js/cinematic-presentation.js');
  assert.match(p,/startTimer\([^)]*\)\s*\{\s*this\.clearTimer\(\);[^]*?if \(paceManual\) return;/,'startTimer never schedules next() for story frames');
  assert.match(p,/next\(manual[^)]*\)\s*\{[^]*?SBPace[^]*?ready\(/,'next() is guarded');
  assert.match(p,/SBPace[^;]*closed\(\)/,'finishing a cinematic starts the 0.6 s gap');
});
check('every UI.panel card ignores a close in its first 0.5 s and opens 0.6 s after a dialogue (R1, A2 A5)',()=>{
  const u=read('js/ui.js');assert.match(u,/SBPace[^;]*\.ready\('panel'\)/,'panel close is guarded');assert.match(u,/SBPace[^;]*\.mark\('panel'\)/,'opening the panel marks it');
});
check('world auto-talk and story auto-show wait 0.6 s after a dialogue closes; the reward popup lasts its reading time (D13 T7)',()=>{
  const r=read('js/resonance/world-runtime.mjs');assert.match(r,/autoShowTimer=setTimeout\([^]*?Math\.max\(650,window\.SBPace\?\.wait\(\)/,'story auto-show waits for the gap');assert.match(r,/autoTalkTimer=setTimeout\([^]*?Math\.max\(700,window\.SBPace\?\.wait\(\)/,'auto-talk waits for the gap');assert.match(r,/rewardMs=Math\.max\(4200,window\.SBPace\?window\.SBPace\.rt\(/,'reward popup at least its reading time');assert.match(r,/setTimeout\(clearRewardPopup,rewardMs\)/);
  const npc=read('js/resonance/npc-world.mjs');assert.match(npc,/lateTimer=setTimeout\([^]*?Math\.max\(700,window\.SBPace\?\.wait\(\)/,'late talk waits for the gap');
});
check('a scene switch (garden to map, yard to battle) keeps the shown toast for its reading time and drops only the queued ones (A3)',()=>{
  const g=read('js/game.js');assert.doesNotMatch(g,/getElementById\('toasts'\)(\?\.replaceChildren\(\)|\.innerHTML = '')/,'no scene switch wipes the shown toast');
  assert.equal((g.match(/this\._paceToastSceneSwitch\(\);/g)||[]).length,2,'both switches use the paced drop');
  const w=world();const G=toaster(w);G.toast('一');G.toast('二');w.fake.advance(1000);G._paceToastSceneSwitch();w.fake.advance(1400);assert.deepEqual(w.shown(),['一'],'shown one still up');w.fake.advance(3000);assert.deepEqual(w.shown(),[],'the queued one was dropped');
});
check('a battle toast not yet read when a lunge warning rises (fallback) steps aside and comes back whole; one read in part is carried, never shown twice (A3 A6, T1; pace r3)',()=>{
  const w=world();const G=toaster(w,'battle');G.battle={_vipLungeOpen:false};const a='暮铃加入了战斗，和你一起守住星铃';G.toast(a);
  G.battle._vipLungeOpen=true;G._paceToastYield();assert.deepEqual(w.shown(),[],'gone while the warning is up');w.fake.advance(2000);assert.deepEqual(w.shown(),[],'still waiting');
  G.battle._vipLungeOpen=false;w.fake.advance(300);assert.deepEqual(w.shown(),[a],'back after the warning');w.fake.advance(RT(a)-300);assert.deepEqual(w.shown(),[a],'with its full reading time');
  const w2=world();const G2=toaster(w2,'battle');G2.battle={_vipLungeOpen:false};G2.toast(a);w2.fake.advance(800);G2.battle._vipLungeOpen=true;G2._paceToastYield();G2.battle._vipLungeOpen=false;w2.fake.advance(4000);
  assert.deepEqual(w2.shown(),[],'read in part: not queued again (the keeper carries the rest of its time)');
  assert.match(read('js/game.js'),/read=P\?\.seen\?P\.seen\(cur\.el\)>=100:false;[^\n]*P\.drop\(cur\.el\)/);
  assert.match(read('js/resonance/regional-combat.mjs'),/function lungeCall\(b,on,keep\)\{if\(on&&!b\._vipLungeOpen\)window\.__game\?\._paceToastYield\?\.\(\);/);
});
check('code-review fixes: no 10-minute slot hold, polling toast queue, guarded hidden win card, kept cinematic frame does not hold a fight, danger outranks word callouts',()=>{
  const wl=read('js/rpg/wild-loop.mjs');assert.doesNotMatch(wl,/600000/,'risk card never claims the slot for 10 minutes');assert.match(wl,/const keep=win\.setInterval\(\(\)=>\{if\(!d\.isConnected\|\|b\.game\?\.battle!==b\|\|b\.over\|\|b\.done\)/,'it renews only while on screen in this fight');
  assert.match(read('js/game.js'),/later\(Math\.min\(250,P\.busy\(\)\)\)/,'the toast queue polls instead of sleeping out the holder');
  assert.match(read('js/rpg/win-card.mjs'),/const hold=W\.setInterval\(beat,200\);beat\(\);/,'the guard holds while the win card waits hidden');
  assert.match(read('js/vip-pace.js'),/\.cbcp-root:not\(\[data-ready="false"\]\)/,'a kept (stopped) cinematic frame is not an open story');
  assert.match(read('js/vfx.js'),/dropWords\(\)\{/);assert.match(read('js/game.js'),/P\.holder\(\)==='vfx-word'&&[^\n]*dropWords/,'a danger toast drops a word callout');
  const w=world();const P=w.ctx.window.SBPace;assert.ok(P.claim('risk',1000));assert.equal(P.claim('toast',100),false);w.fake.advance(1001);assert.ok(P.claim('toast',100),'a lapsed claim frees the slot');
});
check('C1: a danger warning that had to wait past its danger (1.5 s) is dropped, never shown after the hit',()=>{
  const w=world();const G=toaster(w,'battle');const a='暮铃加入了战斗，和你一起守住星铃';G.toast(a);w.fake.advance(200);G.toast('⚠ 它在蓄力重击！');
  const seen=new Set();for(let t=0;t<8000;t+=100){w.fake.advance(100);w.shown().forEach(x=>seen.add(x));}assert.deepEqual([...seen],[a],'the late warning never showed');
  const w2=world();const G2=toaster(w2,'battle');G2.toast('⚠ 它在蓄力重击！');assert.deepEqual(w2.shown(),['⚠ 它在蓄力重击！'],'an on-time warning shows at once');
});
if(fails.length){console.error('pace-core FAILED '+fails.length+':\n- '+fails.join('\n- '));process.exitCode=1;}else console.log('pace-core: '+n+' checks passed');
