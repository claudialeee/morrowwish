/* VIP Pawsibly: on the portrait (transposed) board a coached tutorial tag must not sit under the coach ring drawn around its
   target tile. The ring is #coachSpot, 13% of the portrait board width (single-screen.css) plus its 2-4 px border, so it
   covers a circle of about 0.13*588/2+4 = 42 board units around the tile centre. Headless vm run that records the drawn tags. */
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const source=fs.readFileSync('src/vip-games/pawsibly-innocent/game.js','utf8');
const css=fs.readFileSync('src/vip-games/pawsibly-innocent/single-screen.css','utf8');
const pct=+(css.match(/html\.pi-tall[^{]*\.coach-spot\{width:(\d+)%!important\}/)||[])[1];
assert.ok(pct>0,'portrait coach ring width found in single-screen.css');
const RING=pct/100*588/2+4;
function run(width,height,lang){
 const nop=()=>{},nodes=new Map(),saved={},drawn=[];let pending=null,lastRect=null;
 const target={createLinearGradient:()=>({addColorStop:nop}),measureText:t=>({width:[...String(t)].length*15}),
  roundRect:(x,y,w,h)=>{lastRect={x,y,w,h}},fillText:(t,x,y)=>{drawn.push({text:String(t),pill:lastRect})}};
 const ctx=new Proxy(target,{get(o,k){return o[k]??nop},set(o,k,v){o[k]=v;return true}});
 const element=id=>({id,style:{setProperty:nop},classList:{add:nop,remove:nop,toggle:nop,contains:()=>false},hidden:id==="resetConfirm",appendChild:nop,setAttribute:nop,getAttribute:()=>null,querySelectorAll:()=>[],
  addEventListener:nop,getContext:()=>ctx,focus:nop,textContent:'',getBoundingClientRect:()=>({left:0,top:0,width:840,height:588,right:840,bottom:588})});
 const document={getElementById(id){if(!nodes.has(id))nodes.set(id,element(id));return nodes.get(id)},createElement:element,querySelector:()=>null,querySelectorAll:()=>[],documentElement:element('html')};
 const window={innerWidth:width,innerHeight:height,MorrowwishI18n:{get:()=>lang},arcadeMetric:nop,addEventListener:nop};
 vm.runInNewContext(source,{window,document,performance:{now:()=>1000},navigator:{},Date,Math,console,URLSearchParams,location:{search:''},
  localStorage:{getItem:k=>saved[k]??null,setItem:(k,v)=>saved[k]=v,removeItem:k=>delete saved[k]},
  requestAnimationFrame:fn=>{pending=fn;return 1},setInterval:()=>1,clearInterval:nop,setTimeout:()=>1,clearTimeout:nop},{timeout:2500});
 const test=window.__PAWSIBLY_TEST__,frame=t=>{drawn.length=0;const f=pending;pending=null;f&&f(t);return [...drawn]};
 test.choose(0,false);
 const T=84,tall=test.isTall(),centre=p=>tall?{x:(p.y+.5)*T,y:(p.x+.5)*T}:{x:(p.x+.5)*T,y:(p.y+.5)*T};
 const states=[];
 states.push({name:'first fish',tile:test.getState().coachTile,tags:frame(2000)});
 for(const [dx,dy] of [[1,0],[0,-1],[1,0]])test.move(dx,dy);
 test.throwYarn();
 states.push({name:'yarn aim',tile:test.getState().coachTile,tags:frame(4000)});
 return {tall,centre,states};
}
const clearOf=(pill,c,r)=>{const nx=Math.max(pill.x,Math.min(c.x,pill.x+pill.w)),ny=Math.max(pill.y,Math.min(c.y,pill.y+pill.h));return Math.hypot(nx-c.x,ny-c.y)};
let checked=0;
for(const lang of ['zh','en']){
 const r=run(390,844,lang);assert.equal(r.tall,true,'portrait board');
 for(const st of r.states){
  assert.ok(st.tile,`${lang} ${st.name}: a coach target is active`);
  const want=lang==='zh'?(st.name==='yarn aim'?'扔到这里':'点这条鱼'):(st.name==='yarn aim'?'Throw here':'Tap fish');
  const tag=st.tags.find(t=>t.text===want);assert.ok(tag&&tag.pill,`${lang} ${st.name}: the "${want}" tag is drawn`);
  const d=clearOf(tag.pill,r.centre(st.tile),RING);
  assert.ok(d>=RING,`${lang} ${st.name}: "${want}" tag must clear the coach ring (gap ${d.toFixed(1)} < ring ${RING.toFixed(1)})`);
  assert.ok(tag.pill.x>=0&&tag.pill.y>=0&&tag.pill.x+tag.pill.w<=588&&tag.pill.y+tag.pill.h<=840,`${lang} ${st.name}: tag stays on the board`);checked++;
 }
}
console.log(`VIP Pawsibly coach tag test passed: ${checked} portrait tutorial tags clear their coach ring (ring radius ${RING.toFixed(1)}).`);
