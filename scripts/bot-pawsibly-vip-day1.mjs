/* VIP Pawsibly Day 1 bot runs (DIFFICULTY.md bar A rows "measured"): headless vm run of the shipped act.js with a fake DOM
   (the same harness as scripts/test-pawsibly-vip-tutorial.mjs; 1 tile = 84 px), taps through the real pointer handlers.
   - careful: freezes 0.15-0.45 s into the owner's tell ("!" wind-up, 0.6 s), waits till it passes, walks to the nearest fish, knocks a
     shelf item when the flap still needs points, then the flap.
   - sloppy: late freezes (0.6-1.2 s after the tell), 30% taps on a random tile, random fish order (as the tutorial test's bot).
   - fresh: a fresh save (room 1 tutorial on), careful play, through pointer events: the node stand-in for "10 real-touch runs".
   Usage: node scripts/bot-pawsibly-vip-day1.mjs [runs rooms 2-3 = 40] [runs room 1 = 200]. Exit 1 if any Day 1 run fails to escape within 300 s of game time. */
import fs from 'node:fs';
import vm from 'node:vm';
const FILE=process.env.PAWSIBLY_ACT_FILE||'src/vip-games/pawsibly-innocent/act.js';
const source=fs.readFileSync(FILE,'utf8');
const SAVE='pawsibly-innocent-save-v1';
const RUNS=Number(process.argv[2]||40),ROOM1=Number(process.argv[3]||200);
function boot({seed=null,lang='zh'}={}){
 const nop=()=>{},nodes=new Map(),listeners={},saved={};
 if(seed)saved[SAVE]=JSON.stringify(seed);
 const ctx=new Proxy({createLinearGradient:()=>({addColorStop:nop}),measureText:()=>({width:40})},{get(o,k){return o[k]??nop}});
 const rect={left:0,top:0,width:840,height:588};
 function element(id){const attrs={},cls=new Set();return{id,style:{setProperty:nop},cls,classList:{add:c=>cls.add(c),remove:c=>cls.delete(c),toggle:(c,on)=>{on=on===undefined?!cls.has(c):!!on;on?cls.add(c):cls.delete(c);return on},contains:c=>cls.has(c)},hidden:false,disabled:false,textContent:'',appendChild:nop,replaceChildren(...k){this.textContent=k.map(n=>n.textContent).join('')},
  setAttribute:(k,v)=>attrs[k]=String(v),getAttribute:k=>attrs[k]??null,attrs,querySelectorAll:()=>[],focus:nop,setPointerCapture:nop,
  addEventListener(type,cb){listeners[id+':'+type]=cb},getContext:()=>ctx,width:840,height:588,getBoundingClientRect:()=>rect}}
 const document={getElementById(id){if(!nodes.has(id))nodes.set(id,element(id));return nodes.get(id)},createElement:element,createTextNode:t=>({textContent:t}),querySelector:()=>null,querySelectorAll:()=>[],documentElement:element('html')};
 const window={MorrowwishI18n:{get:()=>lang},arcadeMetric:nop,innerWidth:0,innerHeight:0,addEventListener(n,h){listeners[n]=h}};
 let frames=0;
 vm.runInNewContext(source,{window,document,performance:{now:()=>1000},navigator:{language:'en-US'},Date,Math,console,URLSearchParams,location:{search:''},Event:class{constructor(t){this.type=t}},
  localStorage:{getItem:k=>saved[k]??null,setItem:(k,v)=>saved[k]=v,removeItem:k=>delete saved[k]},
  requestAnimationFrame:fn=>{if(frames++===0)fn(1250)},setInterval:()=>1,clearInterval:nop,setTimeout:()=>1,clearTimeout:nop},{timeout:2500});
 const test=window.__PAWSIBLY_TEST__;
 const ev=(x,y)=>({pointerId:1,pointerType:'touch',clientX:x,clientY:y,preventDefault:nop});
 const tap=(wx,wy)=>{const x=wx*84,y=wy*84;listeners['board:pointerdown'](ev(x,y));listeners['board:pointerup'](ev(x,y))};
 return {test,s:()=>test.getState(),nodes,saved,tap,el:id=>document.getElementById(id),coach:()=>document.getElementById('coach').textContent};
}
function rng(seed){let a=seed>>>0;return()=>{a=a+0x6D2B79F5>>>0;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}}
const near=(a,list)=>list.slice().sort((p,q)=>Math.hypot(p.x-a.x,p.y-a.y)-Math.hypot(q.x-a.x,q.y-a.y))[0];
function playTutorial(g,{wrong=null,late=0}={}){let guard=0;
 while(g.test.tutorial()&&!g.test.tutorial().done&&guard++<200){const t=g.test.tutorial();g.test.step(1/60);
  if(t.step==='freeze'&&t.wait){if(late)g.test.step(late);const c=g.s().cat;g.tap(c.x,c.y);g.test.step(.5);continue}
  if(wrong){g.tap(wrong.x,wrong.y);g.test.step(.3);wrong=null}
  if(late)g.test.step(late);g.tap(t.target.x+.5,t.target.y+.5);for(let i=0;i<60&&g.test.tutorial()?.step===t.step&&!g.test.tutorial()?.wait;i++)g.test.step(.1)}}
function run(stage,kind,seedN){const r=rng(seedN);const fresh=kind==='fresh';
 const g=boot({seed:fresh?null:{act:{tut:1,unlocked:2}}});if(!fresh)g.test.goStage(stage);const s=()=>g.s();
 const rand=()=>({x:Math.floor(r()*10)+.5,y:Math.floor(r()*7)+.5});let wait=0,holds=0;const sloppy=kind==='sloppy';
 if(g.test.tutorial()&&!g.test.tutorial().done)playTutorial(g,sloppy?{wrong:rand(),late:.6+r()*.6}:{});
 for(let i=0;i<6000&&!s().done;i++){g.test.step(1/20);
  if(g.test.windupK()>0||s().pending!==null){
   if(sloppy){if(r()<.7){g.test.step(.6+r()*.6);const c=s().cat;g.tap(c.x,c.y)}else{const p=rand();g.tap(p.x,p.y)}continue}
   g.test.step(.15+r()*.3);const c=s().cat;g.tap(c.x,c.y);holds++;for(let j=0;j<120&&(g.test.windupK()>0||s().pending!==null||g.test.seesCat?.());j++)g.test.step(1/20);g.test.step(.3);continue}
  if(wait-->0)continue;wait=sloppy?Math.floor(8+r()*16):Math.floor(3+r()*6);
  if(sloppy&&r()<.3){const p=rand();g.tap(p.x,p.y);continue}
  const st=s();const fish=st.fish.filter(f=>!f.taken);const short=g.test.shortBy();
  if(st.got<g.test.cfg.need&&fish.length){const f=sloppy?fish[Math.floor(r()*fish.length)]:near(st.cat,fish);g.tap(f.x,f.y);g.tap(f.x,f.y)}
  else if(short>0){const it=st.items.filter(q=>q.state==='shelf');if(it.length){const k=sloppy?it[Math.floor(r()*it.length)]:near(st.cat,it);g.tap(k.x,k.y)}else{const f=fish[0];if(f)g.tap(f.x,f.y)}}
  else {g.tap(st.door.x+.5,st.door.y+.5);g.tap(st.door.x+.5,st.door.y+.5)}}
 const st=s();return {escape:st.result?.kind==='escape',kind:st.result?.kind||'running',stars:st.result?.stars||0,played:+(st.played||st.time||0).toFixed(1),close:st.events.filter(e=>e.type==='closeCall').length,star3Lost:!!st.star3Lost,holds}}
const med=a=>{const b=a.slice().sort((x,y)=>x-y);return b.length?b[Math.floor(b.length/2)]:0};
let bad=0;const rows=[];
const plan=[[0,'careful',ROOM1],[0,'sloppy',ROOM1],[1,'careful',RUNS],[1,'sloppy',RUNS],[2,'careful',RUNS],[2,'sloppy',RUNS],[0,'fresh',10]];
for(const [stage,kind,n] of plan){const res=[];for(let k=1;k<=n;k++)res.push(run(stage,kind,k*131+stage*17+(kind==='sloppy'?7:kind==='fresh'?3:0)));
 const esc=res.filter(x=>x.escape).length,three=res.filter(x=>x.stars>=3).length,pl=res.map(x=>x.played);if(esc<n)bad+=n-esc;
 const line=`room ${stage+1} ${kind.padEnd(7)} runs ${n} escaped ${esc}/${n} stars3 ${three}/${n} median played s ${med(pl)} max played s ${Math.max(...pl)} close calls max ${Math.max(...res.map(x=>x.close))} lost/other ${JSON.stringify(res.filter(x=>!x.escape).map(x=>x.kind))}`;
 rows.push(line);console.log(line)}
console.log((bad?'FAIL':'PASS')+' Day 1 rooms 1-3 bot runs ('+bad+' not escaped)');
process.exit(bad?1:0);
