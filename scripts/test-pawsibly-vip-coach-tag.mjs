/* VIP Pawsibly: a coached tutorial tag ("点这条鱼"/"Tap fish", "点此捡毛球"/"Pick up yarn", "扔到这里"/"Throw here",
   "从这里逃走！"/"Escape here!") must not sit under the coach ring drawn around its target tile, nor on the cat's tile (the cat
   is drawn after the tags and hides them), on the portrait board and on landscape boards. The ring is #coachSpot: 13% (portrait) or 9% (landscape) of the board's CSS width (single-screen.css), with
   a 2px border (content box) and a 2px ring shadow, and it pulses to scale(1.12) (paws-coach). The tag must clear the ring at
   its peak and must not move while the ring pulses (the stubbed ring box alternates between rest and peak size each frame). Headless vm run that records the drawn tags; the page boxes are stubbed
   from those CSS numbers. */
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const source=fs.readFileSync('src/vip-games/pawsibly-innocent/classic/game.js','utf8');
const css=fs.readFileSync('src/vip-games/pawsibly-innocent/classic/single-screen.css','utf8');
const tallPct=+(css.match(/html\.pi-tall[^{]*\.coach-spot\{width:(\d+)%!important\}/)||[])[1];
const widePct=+(css.match(/#stage\.stage \.coach-spot\{width:(\d+)%!important;box-shadow:0 0 0 2px [^;]+;border:2px solid/)||[])[1];
assert.ok(tallPct>0&&widePct>0,'coach ring widths found in single-screen.css');
const COACHED={zh:['点这条鱼','点此捡毛球','扔到这里','从这里逃走！'],en:['Tap fish','Pick up yarn','Throw here','Escape here!']};
function run(width,height,boardCss,lang){
 const nop=()=>{},nodes=new Map(),saved={},drawn=[];let pending=null,lastRect=null,tall=false,pulse=1;
 const target={createLinearGradient:()=>({addColorStop:nop}),measureText:t=>({width:[...String(t)].length*15}),
  roundRect:(x,y,w,h)=>{lastRect={x,y,w,h}},fillText:(t,x,y)=>{drawn.push({text:String(t),pill:lastRect})}};
 const ctx=new Proxy(target,{get(o,k){return o[k]??nop},set(o,k,v){o[k]=v;return true}});
 const spotBox=()=>(tall?tallPct:widePct)/100*boardCss+4;
 const rect=id=>{const bw=boardCss,bh=boardCss*(tall?840/588:612/840);
  if(id==='coachSpot'){const d=spotBox()*pulse;return {left:0,top:0,width:d,height:d,right:d,bottom:d}}
  return {left:0,top:0,width:bw,height:bh,right:bw,bottom:bh}};
 const element=id=>({id,style:{setProperty:nop},classList:{add:nop,remove:nop,toggle:nop,contains:()=>false},hidden:id==="resetConfirm",appendChild:nop,setAttribute:nop,getAttribute:()=>null,querySelectorAll:()=>[],
  addEventListener:nop,getContext:()=>ctx,focus:nop,textContent:'',getBoundingClientRect:()=>rect(id),get offsetWidth(){return id==='coachSpot'?spotBox():boardCss}});
 const document={getElementById(id){if(!nodes.has(id))nodes.set(id,element(id));return nodes.get(id)},createElement:element,querySelector:()=>null,querySelectorAll:()=>[],documentElement:element('html')};
 const window={innerWidth:width,innerHeight:height,MorrowwishI18n:{get:()=>lang},arcadeMetric:nop,addEventListener:nop};
 vm.runInNewContext(source,{window,document,performance:{now:()=>1000},navigator:{},Date,Math,console,URLSearchParams,location:{search:''},
  localStorage:{getItem:k=>saved[k]??null,setItem:(k,v)=>saved[k]=v,removeItem:k=>delete saved[k]},
  requestAnimationFrame:fn=>{pending=fn;return 1},setInterval:()=>1,clearInterval:nop,setTimeout:()=>1,clearTimeout:nop},{timeout:2500});
 const test=window.__PAWSIBLY_TEST__;tall=test.isTall();
 let t=2000;const frame=()=>{drawn.length=0;const f=pending;pending=null;f&&f(t+=100);return [...drawn]};
 const pulsed=()=>{pulse=1;const a=frame();pulse=1.12;const b=frame();pulse=1;return [a,b]};
 const SW=tall?588:840,T=84,ring=((tall?tallPct:widePct)/100*boardCss/2+2+2)*1.12*SW/boardCss;
 const centre=p=>tall?{x:(p.y+.5)*T,y:(p.x+.5)*T}:{x:(p.x+.5)*T,y:(p.y+.5)*T};
 const frames=[];const snap=name=>{const [tags,peak]=pulsed(),st=test.getState();frames.push({name,tile:st.coachTile,cat:{...st.cat},tags,peak})};
 test.choose(0,false);snap('start');
 for(const [dx,dy] of [[1,0],[0,-1],[1,0]]){test.move(dx,dy);snap('after move')}
 test.throwYarn();snap('yarn aim');
 return {tall,ring,centre,frames};
}
const clearOf=(pill,c)=>{const nx=Math.max(pill.x,Math.min(c.x,pill.x+pill.w)),ny=Math.max(pill.y,Math.min(c.y,pill.y+pill.h));return Math.hypot(nx-c.x,ny-c.y)};
const VIEWS=[['portrait 390x844',390,844,374,true],['landscape 1280x860',1280,860,911,false],['landscape 844x390',844,390,520,false]];
let checked=0;const seen=new Set();
for(const [view,w,h,boardCss,wantTall] of VIEWS)for(const lang of ['zh','en']){
 const r=run(w,h,boardCss,lang);assert.equal(r.tall,wantTall,`${view}: board orientation`);
 for(const f of r.frames)for(const tag of f.tags.filter(x=>COACHED[lang].includes(x.text))){
  assert.ok(f.tile&&tag.pill,`${view} ${lang} ${f.name}: "${tag.text}" has a coach target and a pill`);
  const still=f.peak.find(x=>x.text===tag.text);
  assert.ok(still&&still.pill.x===tag.pill.x&&still.pill.y===tag.pill.y,`${view} ${lang} ${f.name}: "${tag.text}" tag must not move while the ring pulses (y ${tag.pill.y.toFixed(1)} -> ${still?.pill.y.toFixed(1)})`);
  const d=clearOf(tag.pill,r.centre(f.tile));
  assert.ok(d>=r.ring,`${view} ${lang} ${f.name}: "${tag.text}" tag must clear the coach ring (gap ${d.toFixed(1)} < ring ${r.ring.toFixed(1)})`);
  const k=r.centre(f.cat),cr=84*.42,p=tag.pill,onCat=!(k.x+cr<p.x||k.x-cr>p.x+p.w||k.y+cr<p.y||k.y-cr>p.y+p.h);
  assert.ok(f.cat.x===f.tile.x&&f.cat.y===f.tile.y||!onCat,`${view} ${lang} ${f.name}: "${tag.text}" tag must not sit on the cat`);
  const SW=r.tall?588:840,SH=r.tall?840:588;
  assert.ok(tag.pill.x>=0&&tag.pill.y>=0&&tag.pill.x+tag.pill.w<=SW&&tag.pill.y+tag.pill.h<=SH,`${view} ${lang}: "${tag.text}" stays on the board`);
  checked++;seen.add(`${view} ${lang} ${tag.text}`);
 }
 for(const want of [COACHED[lang][0],COACHED[lang][2]])assert.ok(seen.has(`${view} ${lang} ${want}`),`${view} ${lang}: "${want}" tag was drawn and checked`);
}
console.log(`VIP Pawsibly coach tag test passed: ${checked} coached tutorial tags clear their coach ring at its pulse peak, hold still while it pulses, and avoid the cat (portrait 390, landscape 1280 and 844x390; zh/en).`);
