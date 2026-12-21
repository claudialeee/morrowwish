/* VIP Pawsibly: while aiming yarn with the keyboard (arrow keys walk the cursor out from the cat), a cursor on a tile the yarn cannot reach keeps main's own mark:
   a grey (#8a7f93) dashed ring of radius 28 (line 3, dash 5/6) with a bold 26px "×" in the same grey.
   Headless vm run that records the canvas calls of one frame. */
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const source=fs.readFileSync('src/vip-games/pawsibly-innocent/classic/game.js','utf8');
function run(width,height,lang){
 const nop=()=>{},nodes=new Map(),saved={},calls=[],keys=[];let pending=null;
 const target={createLinearGradient:()=>({addColorStop:nop}),measureText:t=>({width:[...String(t)].length*15}),
  setLineDash:d=>{target._dash=[...d]},arc:(x,y,r)=>{calls.push({op:'arc',r,stroke:target.strokeStyle,lineWidth:target.lineWidth,dash:target._dash||[]})},
  fillText:t=>{calls.push({op:'text',text:String(t),fill:target.fillStyle,font:target.font})},save:nop,restore:()=>{target._dash=[]}};
 const ctx=new Proxy(target,{get(o,k){return o[k]??nop},set(o,k,v){o[k]=v;return true}});
 const element=id=>({id,style:{setProperty:nop},classList:{add:nop,remove:nop,toggle:nop,contains:()=>false},hidden:id==="resetConfirm",appendChild:nop,setAttribute:nop,getAttribute:()=>null,querySelectorAll:()=>[],
  addEventListener:nop,getContext:()=>ctx,focus:nop,textContent:'',getBoundingClientRect:()=>({left:0,top:0,width:840,height:588,right:840,bottom:588})});
 const document={getElementById(id){if(!nodes.has(id))nodes.set(id,element(id));return nodes.get(id)},createElement:element,querySelector:()=>null,querySelectorAll:()=>[],documentElement:element('html')};
 const window={innerWidth:width,innerHeight:height,MorrowwishI18n:{get:()=>lang},arcadeMetric:nop,addEventListener:(type,fn)=>{if(type==='keydown')keys.push(fn)}};
 vm.runInNewContext(source,{window,document,performance:{now:()=>1000},navigator:{},Date,Math,console,URLSearchParams,location:{search:''},
  localStorage:{getItem:k=>saved[k]??null,setItem:(k,v)=>saved[k]=v,removeItem:k=>delete saved[k]},
  requestAnimationFrame:fn=>{pending=fn;return 1},setInterval:()=>1,clearInterval:nop,setTimeout:()=>1,clearTimeout:nop},{timeout:2500});
 const test=window.__PAWSIBLY_TEST__,frame=t=>{calls.length=0;const f=pending;pending=null;f&&f(t);return [...calls]};
 const press=key=>{for(const fn of keys)fn({key,code:key,target:{tagName:'CANVAS'},preventDefault:nop})};
 test.choose(0,false);
 for(const [dx,dy] of [[1,0],[0,-1],[1,0]])test.move(dx,dy);
 for(const key of ['ArrowLeft','ArrowUp','ArrowDown','ArrowRight']){
  if(test.isAiming())press('Escape');
  test.throwYarn();assert.ok(test.isAiming(),`${lang}: yarn aim is on`);
  let f=[],ring;
  for(let step=0;step<9&&!ring;step++){press(key);frame(3000+step*200);f=frame(3100+step*200);ring=f.find(c=>c.op==='arc'&&c.stroke==='#8a7f93')}
  if(!ring)continue;
  assert.equal(ring.r,28,`${lang}: blocked-cursor ring radius`);assert.equal(ring.lineWidth,3,`${lang}: ring line width`);
  assert.deepEqual(ring.dash,[5,6],`${lang}: ring dash`);
  const x=f.find(c=>c.op==='text'&&c.text==='×');assert.ok(x,`${lang}: "×" drawn on the blocked cursor`);
  assert.equal(x.fill,'#8a7f93',`${lang}: "×" colour`);assert.equal(x.font,'bold 26px system-ui',`${lang}: "×" font`);
  return key;
 }
 assert.fail(`${lang} ${width}x${height}: no blocked yarn cursor drew the grey dashed ring with "×" (#8a7f93)`);
}
const seen=[];
// Keyboard aiming always gets the landscape board (a key press turns the portrait layout off), so both viewports are landscape boards.
for(const [w,h] of [[1280,860],[390,844]])for(const lang of ['en','zh'])seen.push(`${w}x${h} landscape board ${lang} ${run(w,h,lang)}`);
console.log(`VIP Pawsibly yarn cursor test passed: blocked cursor shows the grey dashed ring and "×" (${seen.join(', ')}).`);
