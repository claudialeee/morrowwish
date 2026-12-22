/* VIP Pawsibly: Nine Lives Night (九条命之夜), the run mode with a treat draft between rooms
   (src/vip-games/pawsibly-innocent/game.js, VIPT.run). Headless vm run like the other VIP tests.
   Covers: unlock gating, the 9-life pool across rooms, continuing after a lost room, the end at 0, cash out,
   each treat's effect on the next room, the best-run save, normal progression untouched, en/zh strings. */
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const source=fs.readFileSync('src/vip-games/pawsibly-innocent/classic/game.js','utf8');
const css=fs.readFileSync('src/vip-games/pawsibly-innocent/classic/single-screen.css','utf8');
const SAVE_KEY='pawsibly-innocent-save-v1';
new vm.Script(source,{filename:'game.js'});
function boot(initial,lang='en'){
 const nop=()=>{},nodes=new Map(),listeners={},saved={};
 if(initial)saved[SAVE_KEY]=JSON.stringify(initial);
 const ctx=new Proxy({createLinearGradient:()=>({addColorStop:nop}),measureText:()=>({width:40})},{get(o,k){return o[k]??nop}});
 const element=id=>({id,style:{setProperty:nop},classList:{add:nop,remove:nop,toggle:nop,contains:()=>false},hidden:id==="resetConfirm",appendChild:nop,setAttribute:nop,getAttribute:()=>null,querySelectorAll:()=>[],
  addEventListener(type,callback){listeners[id+':'+type]=callback},getContext:()=>ctx,focus:nop,textContent:'',
  getBoundingClientRect:()=>({left:0,top:0,width:840,height:588})});
 const document={getElementById(id){if(!nodes.has(id))nodes.set(id,element(id));return nodes.get(id)},createElement:element,querySelector:()=>null,querySelectorAll:()=>[],documentElement:element('html')};
 const window={MorrowwishI18n:{get:()=>lang},arcadeMetric:nop,addEventListener(name,handler){(listeners[name]||(listeners[name]=[])).push(handler)}};
 vm.runInNewContext(source,{window,document,performance:{now:()=>1000},navigator:{},Date,Math,console,URLSearchParams,location:{search:''},
  localStorage:{getItem:k=>saved[k]??null,setItem:(k,v)=>saved[k]=v,removeItem:k=>delete saved[k]},
  requestAnimationFrame:nop,setInterval:()=>1,clearInterval:nop,setTimeout:()=>1,clearTimeout:nop},{timeout:2500});
 const test=window.__PAWSIBLY_TEST__;
 const setLang=l=>{for(const f of listeners['morrowwish-language-change']||[])f({detail:{lang:l}})};
 const disk=()=>JSON.parse(saved[SAVE_KEY]||'{}');
 const key=k=>listeners.keydown?.forEach?listeners.keydown.forEach(f=>f({key:k,code:k,shiftKey:false,repeat:false,preventDefault:nop,target:{tagName:'CANVAS'}})):null;
 return {test,run:test?.vip?.run,nodes,setLang,disk,key,click:id=>document.getElementById(id).onclick()};
}
const plain=v=>JSON.parse(JSON.stringify(v));
const progress=d=>plain({unlocked:d.unlocked,best:d.best,last:d.last,souvenirs:d.souvenirs,alibi:d.alibi,endings:d.endings,cat:d.cat});
const veteran={unlocked:5,last:4,cat:0,best:{'room-0':{stars:3,score:900},'room-1':{stars:2,score:700},'room-2':{stars:1,score:500},'room-3':{stars:1,score:400},'room-4':{stars:1,score:300},'daily-2026-12-20':{stars:2,score:650}},souvenirs:{0:true,1:true},alibi:{},endings:{}};
let checks=0;const ok=(c,m)=>{assert.ok(c,m);checks++};const eq=(a,b,m)=>{assert.deepEqual(a,b,m);checks++};

// ---------- API present ----------
{const {run}=boot(veteran);ok(run&&typeof run.start==='function','VIPT.run exposes the Nine Lives Night API');}

// ---------- 1. Unlock gating ----------
{const {run}=boot({unlocked:2,last:2,best:{'room-0':{stars:1,score:1},'room-1':{stars:1,score:1}}});
 ok(run.unlocked()===false,'locked before save.unlocked>=3');
 const e=run.entry();ok(e.locked===true,'entry shows locked');
 ok(/Nine Lives Night/.test(e.title)&&/Room 3/.test(e.condition),'locked entry names the mode and the unlock condition');
 ok(run.start(1)===false&&run.active()===false,'a locked run cannot start');}
{const {run}=boot(veteran);ok(run.unlocked()===true&&run.entry().locked===false,'unlocked once save.unlocked>=3');}

// ---------- 2. Pool across rooms, lost room continues, end at 0, best save ----------
{const b=boot(veteran),{run,test}=b;const before=progress(b.disk());
 ok(run.start(12345)===true&&run.active(),'run starts');
 const order=Array.from(run.peekOrder(40));
 ok(order.slice(0,3).every(i=>i>=1&&i<=7),'first three rooms come from Day 1 rooms 2-8');
 ok(order.every(i=>i>=1&&i<=15),'the run never draws the tutorial room');
 ok(new Set(order.slice(0,15)).size===15,'the first 15 rooms are all different');
 const again=boot(veteran);again.run.start(12345);eq(Array.from(again.run.peekOrder(40)),order,'the shuffle is seeded');
 let s=test.getState();ok(s.vipRun===true&&s.index===order[0]&&s.lives===3,'room 1 of the run starts with 3 hearts');
 eq(run.state().pool,9,'pool starts at 9');ok(run.hud()==='Nine Lives · Room 1 · ♥×9','HUD label en');
 ok(b.nodes.get('roomNum').textContent==='Nine Lives · Room 1 · ♥×9','header shows the run label');
 eq(b.disk().last,4,'starting a run leaves save.last alone');
 // Win room 1 with one capture: pool 8.
 run.debug.hurt();s=test.getState();eq(run.state().pool,9,'the pool is charged when the room ends');ok(run.hud().endsWith('♥×8'),'HUD shows the pool minus captures so far');
 s.got=3;run.debug.finish(true);
 let st=run.state();eq(st.pool,8,'one capture costs one life from the pool');eq(st.phase,'draft','a cleared room opens the treat draft');eq(st.cleared,1,'one room cleared');eq(st.fish,3,'escaped fish are counted');
 eq(st.offer.length,3,'three treats are offered');ok(new Set(st.offer).size===3,'offered treats differ');
 ok(st.offer.every(id=>run.treats().some(t=>t.id===id)),'offer comes from the treat list');
 ok(b.nodes.get('resultTitle').textContent==='Room cleared! Pick a treat','the result card offers the draft');
 eq(b.nodes.get('nextResult').hidden,true,'Next is replaced by the treat buttons during the draft');
 ok(b.nodes.get('retryResult').textContent==='Cash out','Cash out is offered between rooms');
 run.pick(st.offer.find(id=>id!=='life'));/* any treat but +1 life, so the pool arithmetic below holds */s=test.getState();eq(run.state().room,2,'picking a treat starts room 2');ok(s.index===order[1]&&s.lives===3,'room 2 starts with min(3,pool)=3 hearts');
 eq(b.disk().last,4,'run rooms do not move save.last');
 // Lose room 2 (3 captures): pool 5, the run goes on.
 run.debug.hurt();run.debug.hurt();run.debug.hurt();st=run.state();
 ok(test.getState().done&&!test.getState().winning,'three captures lose the room');eq(st.pool,5,'a lost room costs its captures');eq(st.phase,'lost','the run continues after a lost room');ok(run.active(),'still active');
 ok(b.nodes.get('nextResult').textContent==='Next room →','Next room continues the run');
 b.click('nextResult');s=test.getState();eq(run.state().room,3,'room 3');ok(s.index===order[2]&&s.lives===3&&!s.done,'room 3 starts fresh');
 // Room 3 lost: pool 2 → room 4 has only 2 hearts.
 run.debug.hurt();run.debug.hurt();run.debug.hurt();eq(run.state().pool,2,'pool 2');b.click('nextResult');s=test.getState();
 eq(s.lives,2,'a room starts with min(3,pool) hearts');ok(run.hud()==='Nine Lives · Room 4 · ♥×2','HUD room 4');
 run.debug.hurt();run.debug.hurt();st=run.state();
 eq(st.pool,0,'pool empty');eq(st.phase,'over','the run ends at 0 lives');ok(!run.active(),'run no longer active');
 const sum=run.summary();eq(plain({rooms:sum.rooms,fish:sum.fish,lives:sum.lives,newRecord:sum.newRecord}),{rooms:1,fish:3,lives:0,newRecord:true},'summary: rooms, fish, lives, new record');
 ok(b.nodes.get('resultTitle').textContent==='Nine lives spent!','summary title');
 const rec=b.disk().vip.run;eq(plain({fish:rec.best.fish,rooms:rec.best.rooms}),{fish:3,rooms:1},'best run saved in save.vip.run');ok(rec.nights===1,'nights counted');
 eq(rec.bestStreak,0,'no clean room yet');
 eq(progress(b.disk()),before,'a run leaves unlocks, stars, save.last, souvenirs, Day 2 clues and endings untouched');
 // Second, weaker night does not replace the record; a clean streak is recorded.
 ok(b.nodes.get('nextResult').textContent==='New night →','summary offers a new night');b.click('nextResult');ok(run.active(),'new night started');
 test.getState().got=3;run.debug.finish(true);run.pick(run.state().offer[0]);test.getState().got=3;run.debug.finish(true);
 eq(run.state().streak,2,'two clean rooms in a row');run.cashOut();
 const sum2=run.summary();ok(sum2.cashedOut===true&&sum2.lives===9-0&&sum2.rooms===2&&sum2.fish===6,'cash out ends the run with lives left');
 ok(sum2.newRecord===true,'6 fish beats 3');ok(b.nodes.get('resultTitle').textContent==='Cashed out! What a night','cash-out title');
 eq(b.disk().vip.run.bestStreak,2,'longest clean streak saved');eq(b.disk().vip.run.best.fish,6,'best updated');
 b.click('nextResult');run.debug.hurt();run.debug.hurt();run.debug.hurt();b.click('retryResult');
 ok(!run.active()&&run.summary().newRecord===false&&b.disk().vip.run.best.fish===6,'a weaker night keeps the best record');
 ok(/Best: 6 fish/.test(b.nodes.get('resultDesc').textContent),'summary compares with the best run');
 eq(progress(b.disk()),before,'several nights later progression is still untouched');
 // Back to rooms returns to normal play at the player's room.
 b.click('retryResult');s=test.getState();ok(!s.vipRun&&s.index===4,'Back to rooms resumes the normal room');}

// ---------- 3. Wins on Day 1 finale and Day 2 rooms stay isolated; outro does not hijack the run ----------
{const b=boot(veteran),{run,test}=b;const before=progress(b.disk());const stats0=b.disk().stats;
 run.start(7);run.debug.setOrder([7,9,15,11]);let s=test.getState();ok(s.index===7,'debug order applies to the current room');
 s.got=4;s.hasRelic=true;run.debug.finish(true);s=test.getState();ok(!s.outro&&b.nodes.get('overlay').hidden===false,'finale outro is skipped inside a run');
 run.pick(run.state().offer[0]);s=test.getState();ok(s.index===9,'Day 2 room next');s.got=3;run.debug.finish(true);
 run.pick(run.state().offer[0]);s=test.getState();ok(s.index===15,'Day 2 finale');s.got=3;run.debug.finish(true);
 eq(progress(b.disk()),before,'Day 2 wins in a run leave clues, endings, stars and unlocks alone');
 ok(b.disk().stats.wins>=(stats0?.wins||0)+3,'lifetime stats still count run wins');}

// ---------- 4. Each treat's effect on the next room ----------
function treatRoom(id,{tricks=false,order=[1,2,3,4]}={}){
 const b=boot(veteran);const calls=[];if(tricks)b.test.vip.tricks={recharge:i=>calls.push(i)};
 b.run.start(99);b.run.debug.setOrder(order);const base=b.test.getState();const baseline={yarn:base.yarn,sight:base.vipSight||0,pounce:base.pounce,sleep:base.sleepTurns};
 base.got=3;b.run.debug.finish(true);b.run.debug.offer([id,...b.run.treats().map(t=>t.id).filter(t=>t!==id)].slice(0,3));
 const pool=b.run.state().pool;b.run.pick(id);return {...b,s:b.test.getState(),baseline,pool,calls};}
{const t=treatRoom('yarn');eq(t.s.yarn,t.baseline.yarn+1,'+1 yarn in the next room');ok(t.s.index===2,'next room is the drawn one');}
{const t=treatRoom('sight');eq(t.s.vipSight,-1,'owner sight -1 in the next room');}
{const t=treatRoom('pounce');eq(t.s.pounce,2,'extra pounce charge in the next room');}
{const b=boot(veteran);b.run.start(5);b.run.debug.hurt();b.run.debug.hurt();b.test.getState().got=3;b.run.debug.finish(true);eq(b.run.state().pool,7,'pool 7 after two captures');
 b.run.debug.offer(['life','yarn','sight']);b.run.pick('life');eq(b.run.state().pool,8,'+1 life back into the pool');}
{const b=boot(veteran);b.run.start(5);b.test.getState().got=3;b.run.debug.finish(true);ok(!b.run.state().offer.includes('life'),'no life treat offered at a full pool');
 b.run.debug.offer(['life','yarn','sight']);b.run.pick('life');eq(b.run.state().pool,9,'the pool never exceeds 9');}
{const t=treatRoom('snack');const s=t.s;const fish=s.fish[0];
 const side=[[1,0],[-1,0],[0,1],[0,-1]].map(([dx,dy])=>({x:fish.x-dx,y:fish.y-dy,dx,dy})).find(p=>p.x>=0&&p.x<10&&p.y>=0&&p.y<7&&!['#','S'].includes(s.grid[p.y][p.x])&&!(p.x===s.human.x&&p.y===s.human.y)&&!(s.vacuum&&p.x===s.vacuum.x&&p.y===s.vacuum.y));
 s.cat={x:side.x,y:side.y};s.coachSkipped=true;const before=s.score;t.test.move(side.dx,side.dy);const after=t.test.getState();
 ok(after.got===1,'fish taken');ok(after.score-before>=150,'snack time: a fish is worth +50% ('+(after.score-before)+')');}
{const t=treatRoom('nap',{order:[1,2,3,4]});const s=t.s;ok(s.mi!==3&&s.room.nap===undefined,'catnap is tested outside the nap room');
 eq(s.sleepTurns,3,'catnap: the owner starts asleep for 3 turns');eq(s.guardMode,'sleep','owner is in sleep mode');
 const human={...s.human};t.key('.');let s2=t.test.getState();eq({...s2.human},human,'a sleeping owner does not patrol');eq(s2.sleepTurns,2,'nap counts down');
 t.key('.');t.key('.');s2=t.test.getState();eq(s2.sleepTurns,0,'the owner wakes after 3 turns');t.key('.');t.key('.');
 ok(JSON.stringify(t.test.getState().human)!==JSON.stringify(human),'the owner patrols again after waking');}
{const t=treatRoom('yarn');ok(t.run.treats().some(x=>x.id==='trick')===(typeof t.test.vip.tricks?.recharge==='function'),'the trick treat is offered exactly when the tricks module provides recharge()');}
// Merged build: a clean escape in a run room earns the suspicion bonus but never writes the normal room record.
if(boot(veteran).test.vip.suspicion){const b=boot(veteran);b.run.start(3);b.run.debug.setOrder([2,3,4]);const before=progress(b.disk());
 ok(b.test.getState().index===2,'run room is room 3 (record 500)');b.test.getState().got=3;b.test.getState().score=2000;b.run.debug.finish(true);ok(b.test.vip.suspicion.summary?.()?.bonus!==false,'clean escape');b.run.pick(b.run.state().offer.find(id=>id!=='life'));
 eq(progress(b.disk()),before,'a bonus-earning run room leaves the normal best scores alone');}
// Merged build: the real tricks module recharges the first carried trick when a fish is taken.
if(typeof boot(veteran).test.vip.tricks?.recharge==='function'){const t=treatRoom('trick');const s=t.s,first=Array.from(t.test.vip.tricks.loadout())[0];
 ok(first&&s.tricks,'a trick is carried in the run room');s.tricks.used[first]=true;
 const fish=s.fish[0];const side=[[1,0],[-1,0],[0,1],[0,-1]].map(([dx,dy])=>({x:fish.x-dx,y:fish.y-dy,dx,dy})).find(p=>p.x>=0&&p.x<10&&p.y>=0&&p.y<7&&!['#','S'].includes(s.grid[p.y][p.x])&&!(p.x===s.human.x&&p.y===s.human.y)&&!(s.vacuum&&p.x===s.vacuum.x&&p.y===s.vacuum.y));
 s.cat={x:side.x,y:side.y};t.test.move(side.dx,side.dy);ok(!t.test.getState().tricks.used[first],'the real first trick is ready again after a fish');}
{const t=treatRoom('trick',{tricks:true});ok(t.run.treats().some(x=>x.id==='trick'),'trick treat exists when VIPT.tricks is present');
 const s=t.s;const fish=s.fish[0];const side=[[1,0],[-1,0],[0,1],[0,-1]].map(([dx,dy])=>({x:fish.x-dx,y:fish.y-dy,dx,dy})).find(p=>p.x>=0&&p.x<10&&p.y>=0&&p.y<7&&!['#','S'].includes(s.grid[p.y][p.x])&&!(p.x===s.human.x&&p.y===s.human.y)&&!(s.vacuum&&p.x===s.vacuum.x&&p.y===s.vacuum.y));
 s.cat={x:side.x,y:side.y};t.test.move(side.dx,side.dy);eq(Array.from(t.calls),[0],'the first trick recharges on a fish');}
{const b=boot(veteran);b.run.start(3);b.run.debug.setOrder([1,2,3,4]);for(let i=0;i<2;i++){b.test.getState().got=3;b.run.debug.finish(true);b.run.debug.offer(['yarn','sight','snack']);b.run.pick('yarn')}
 const s=b.test.getState();eq(s.index,3,'third run room');
 const fresh=boot(veteran);fresh.run.start(3);fresh.run.debug.setOrder([3,4,5]);
 eq(s.yarn,fresh.test.getState().yarn+2,'treats stack within a run (two yarn treats = +2)');}

// ---------- 5. Leaving the run abandons it; normal play unaffected ----------
{const b=boot(veteran),{run,test}=b;const before=progress(b.disk());
 run.start(8);test.choose(2,false);ok(!run.active(),'picking a room abandons the run');let s=test.getState();ok(!s.vipRun&&s.lives===3,'normal room after abandoning');
 eq(b.disk().last,2,'a normal room pick still sets save.last');
 run.start(8);test.choose(0,true);ok(!run.active()&&!test.getState().vipRun,'the daily abandons the run');
 run.start(8);run.debug.hurt();b.click('retryRoomAction');ok(run.active()&&run.state().pool===8&&run.state().room===1,'retrying a run room charges its captures and keeps the run');
 // Normal room results are unchanged.
 test.choose(4,false);s=test.getState();s.got=3;run.debug.finish(true);
 ok(b.disk().unlocked===5&&b.disk().best['room-4'],'normal wins still save progress');
 eq(b.nodes.get('nextResult').textContent,'Next room →','normal Next label');eq(b.nodes.get('retryResult').textContent,'Try again','normal Retry label');eq(b.nodes.get('nextResult').hidden,false,'normal Next visible');
 b.click('nextResult');s=test.getState();ok(s.index===5&&!s.vipRun,'normal Next advances to the next room');
 test.choose(0,false,true);ok(test.getState().coachForced===true&&!test.getState().vipRun,'tutorial unaffected');}

// ---------- 6. en/zh strings ----------
{const b=boot(veteran,'zh'),{run}=b;const e=run.entry();
 ok(e.title==='九条命之夜'&&e.line==='一晚连闯多间屋子，9 条命用完为止','zh entry');
 const lockedZh=boot({unlocked:1},'zh').run.entry();ok(/第 3 关/.test(lockedZh.condition),'zh lock condition');
 run.start(2);ok(run.hud()==='九条命之夜 · 第1间 · ♥×9','zh HUD');b.setLang('en');ok(run.hud()==='Nine Lives · Room 1 · ♥×9','language switch updates HUD');
 ok(run.entry().title==='Nine Lives Night'&&run.entry().line==='Raid room after room until your nine lives run out','en entry');
 const S=run.strings();for(const [k,v] of Object.entries(S)){ok(typeof v.en==='string'&&v.en&&typeof v.zh==='string'&&v.zh,'string '+k+' has en and zh')}
 for(const t of run.treats())ok(t.en&&t.zh&&t.enDesc&&t.zhDesc,'treat '+t.id+' has en and zh');
 ok(run.treats().length>=6,'at least 6 treats');}

// ---------- 7. CSS: block present, tap targets ----------
ok(/\/\* ==== VIP module: nine lives ==== \*\/[\s\S]*min-height:44px/.test(css),'nine lives CSS block keeps 44px tap targets');
console.log(`VIP Pawsibly Nine Lives Night test passed: ${checks} checks.`);
