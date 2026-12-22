/* VIP Pawsibly act.js: tap to move (GAMEPLAY-PLAN.md, director change 4). Tap a floor spot: the path and its ring show
   before the cat moves, the cat walks there by itself and stops (a stopped cat is acting innocent). A tap within 36 CSS px of
   the cat's centre, or the Freeze button, stops a walking cat at once, even with 8 px of finger jitter. A pointer that moves
   more than 12 px is a drag (the old control). Path cells inside the owner's cone now, or after their next turn, are risky
   (drawn pink). Headless vm run with a fake DOM; the board is 840x588 CSS px (1 tile = 84 px). */
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const FILE=process.env.PAWSIBLY_ACT_FILE||'src/vip-games/pawsibly-innocent/act.js';
const source=fs.readFileSync(FILE,'utf8');
const SAVE='pawsibly-innocent-save-v1';
function boot({seed={act:{tut:1}},lang='en',tall=false}={}){
 const nop=()=>{},nodes=new Map(),listeners={},saved={};
 if(seed)saved[SAVE]=JSON.stringify(seed);
 const fonts=[];const ctx=new Proxy({createLinearGradient:()=>({addColorStop:nop}),measureText:()=>({width:40})},{get(o,k){if(k==='fillText')return t=>fonts.push([String(t),String(o.font)]);return o[k]??nop}});
 const rect=tall?{left:0,top:0,width:390,height:557}:{left:0,top:0,width:840,height:588};
 function element(id){const attrs={};return{id,style:{setProperty:nop},classList:{add:nop,remove:nop,toggle:nop,contains:()=>false},hidden:false,disabled:false,textContent:'',appendChild:nop,replaceChildren(...k){this.textContent=k.map(n=>n.textContent).join('')},
  setAttribute:(k,v)=>attrs[k]=String(v),getAttribute:k=>attrs[k]??null,attrs,querySelectorAll:()=>[],focus:nop,setPointerCapture:nop,
  addEventListener(type,cb){listeners[id+':'+type]=cb},getContext:()=>ctx,width:840,height:588,getBoundingClientRect:()=>rect}}
 const document={getElementById(id){if(!nodes.has(id))nodes.set(id,element(id));return nodes.get(id)},createElement:element,createTextNode:t=>({textContent:t}),querySelector:()=>null,querySelectorAll:()=>[],documentElement:element('html')};
 const window={MorrowwishI18n:{get:()=>lang},arcadeMetric:nop,innerWidth:tall?390:0,innerHeight:tall?844:0,addEventListener(n,h){listeners[n]=h}};
 let frames=0;
 vm.runInNewContext(source,{window,document,performance:{now:()=>1000},navigator:{language:'en-US'},Date,Math,console,URLSearchParams,location:{search:''},Event:class{constructor(t){this.type=t}},
  localStorage:{getItem:k=>saved[k]??null,setItem:(k,v)=>saved[k]=v,removeItem:k=>delete saved[k]},
  requestAnimationFrame:fn=>{if(frames++===0)fn(1250)},setInterval:()=>1,clearInterval:nop,setTimeout:()=>1,clearTimeout:nop},{timeout:2500});
 const test=window.__PAWSIBLY_TEST__;test.cfg.windup=0;
 const ev=(x,y)=>({pointerId:1,pointerType:'touch',clientX:x,clientY:y,preventDefault:nop});
 const down=(x,y)=>listeners['board:pointerdown'](ev(x,y)),move=(x,y)=>listeners['board:pointermove'](ev(x,y)),up=(x,y)=>listeners['board:pointerup'](ev(x,y));
 // A tap at world point (wx,wy), with optional finger jitter (dx,dy) in px between down and up.
 const tap=(wx,wy,dx=0,dy=0)=>{const x=wx*84,y=wy*84;down(x,y);if(dx||dy)move(x+dx,y+dy);up(x+dx,y+dy)};
 return {test,s:()=>test.getState(),nodes,listeners,down,move,up,tap,el:id=>document.getElementById(id),fonts};
}
function pin(g,ox,oy,deg){const o=g.s().owner;o.x=ox;o.y=oy;o.mode='dwell';o.t=1e9;o.base=deg*Math.PI/180;o.ang=o.base;o.phase=0;o.path=[]}
function place(g,x,y){const c=g.s().cat;c.x=x;c.y=y;c.vx=0;c.vy=0}
const results=[];
function check(name,fn){try{fn();results.push(['ok',name])}catch(e){results.push(['FAIL',name,(process.env.FULL?e.stack:e.message.split('\n')[0])])}}

check('tap a floor spot: the path and ring show first, then the cat walks there and stops by itself',()=>{
 const g=boot(),s=g.s();pin(g,9.5,6.5,0);place(g,1.5,2.5);
 g.tap(1.5,5.5);const w=g.test.walk();assert.ok(w&&w.dest,'a destination ring right after the tap');assert.ok(w.path.length>=2,'a path is shown');
 assert.equal(s.started,true,'a tap starts the room');
 g.test.step(1/60);assert.ok(Math.hypot(s.cat.x-1.5,s.cat.y-2.5)<1e-6,'the cat waits one beat while the path shows');
 g.test.step(3);assert.ok(Math.hypot(s.cat.x-1.5,s.cat.y-5.5)<.12,'the cat reached the spot: '+s.cat.x.toFixed(2)+','+s.cat.y.toFixed(2));
 assert.equal(g.test.walk(),null,'the walk is over');assert.equal(g.test.innocent(),true,'a stopped cat is acting innocent');
 const x=s.cat.x,y=s.cat.y;g.test.step(1);assert.ok(s.cat.x===x&&s.cat.y===y,'and it stays put');
});

check('the path goes round counters and sofas, and round a fish that is not the destination',()=>{
 const g=boot(),s=g.s();pin(g,9.5,6.5,0);place(g,1.5,4.5);
 const fish=s.fish.find(f=>Math.floor(f.x)===2&&Math.floor(f.y)===4);assert.ok(fish,'the Kitchen fish at (2,4)');
 g.tap(3.5,4.5);g.test.step(4);assert.equal(fish.taken,false,'walking past does not take the fish');
 assert.ok(Math.hypot(s.cat.x-3.5,s.cat.y-4.5)<.12,'and the cat still got there');
 g.tap(2.5,4.5);g.test.step(2);assert.equal(fish.taken,true,'tapping the fish takes it');
});

check('a tap within 36 px of a walking cat freezes it at once, with 8 px of jitter; Freeze does too',()=>{
 for(const [dx,dy,jx,jy] of [[0,0,8,0],[30,-18,-6,6],[0,35,0,-8]]){
  const g=boot(),s=g.s();pin(g,9.5,6.5,0);place(g,1.5,2.5);g.tap(1.5,6.5);g.test.step(.4);
  assert.ok(g.test.walk(),'walking');const cx=s.cat.x*84,cy=s.cat.y*84;
  g.down(cx+dx,cy+dy);assert.equal(g.test.walk(),null,'frozen on the touch itself ('+dx+','+dy+')');
  g.move(cx+dx+jx,cy+dy+jy);g.up(cx+dx+jx,cy+dy+jy);assert.equal(g.test.walk(),null,'the jitter and the lift are not a new walk');
  const x=s.cat.x,y=s.cat.y;g.test.step(.5);assert.ok(Math.hypot(s.cat.x-x,s.cat.y-y)<1e-9,'the cat stays frozen');assert.equal(g.test.innocent(),true);
 }
 const g=boot(),s=g.s();pin(g,9.5,6.5,0);place(g,1.5,2.5);g.tap(1.5,6.5);g.test.step(.4);
 const cx=s.cat.x*84,cy=s.cat.y*84;g.tap((cx+70)/84,cy/84);assert.ok(g.test.walk(),'a tap 70 px away is a new walk, not a freeze');
 g.test.step(.2);const fb=g.el('freezeBtn');assert.equal(fb.disabled,false,'Freeze is live while the cat walks');fb.onclick();
 assert.equal(g.test.walk(),null,'Freeze stops the walk');g.test.step(.1);assert.equal(fb.disabled,true,'and greys out once stopped');
});

check('a pointer that moves more than 12 px is a drag; letting go stops the cat',()=>{
 const g=boot(),s=g.s();pin(g,9.5,6.5,0);place(g,1.5,4.5);
 g.down(4*84,4.5*84);g.move(4*84+20,4.5*84);assert.ok(g.test.input.state().drag,'a 20 px move becomes a drag');
 g.test.step(.5);assert.ok(s.cat.x>2,'the cat follows the finger');g.up(4*84+20,4.5*84);
 assert.equal(g.test.walk(),null,'a drag leaves no walk behind');const x=s.cat.x;g.test.step(.4);assert.equal(s.cat.x,x,'let go: the cat sits');
});

check('a tap on a counter vase walks up to it and knocks it off',()=>{
 const g=boot(),s=g.s();pin(g,9.5,6.5,0);place(g,1.5,4.5);
 const it=s.items.find(i=>i.shelf&&Math.floor(i.x)===3&&Math.floor(i.y)===3);assert.ok(it,'the shelf vase at (3,3)');
 g.tap(3.5,3.4);g.test.step(3);assert.notEqual(it.state,'shelf','the vase was knocked');assert.equal(g.test.walk(),null,'and the walk ended');
});

check('path cells in the owner cone now, or after the next turn, are risky (pink)',()=>{
 const g=boot(),s=g.s();place(g,1.5,6.5);pin(g,8.5,6.5,180);
 g.tap(5.5,6.5);const w=g.test.walk();assert.ok(w.risky.length===w.path.length,'one flag per path cell');
 const at=x=>w.risky[w.path.findIndex(p=>Math.floor(p.x)===x)];
 assert.equal(at(5),true,'a cell 3 tiles in front of the owner is risky');assert.equal(at(2),false,'a cell 6 tiles away is not');
 const g2=boot();place(g2,1.5,6.5);pin(g2,8.5,6.5,0);g2.tap(5.5,6.5);const w2=g2.test.walk();assert.ok(w2.risky.every(r=>!r),'an owner facing away, on a long dwell: nothing risky');
});

check('portrait phone (390 wide, board transposed): a tap lands on the tile under the finger, and the cat stays freezable',()=>{
 const g=boot({tall:true}),s=g.s(),k=390/588;pin(g,9.5,6.5,0);place(g,1.5,2.5);
 // Transposed: screen x = world y, screen y = world x.
 g.down(5.5*84*k,1.5*84*k);g.up(5.5*84*k,1.5*84*k);const w=g.test.walk();assert.ok(w&&w.dest,'a ring after the portrait tap');
 assert.deepEqual([Math.floor(w.dest.x),Math.floor(w.dest.y)],[1,5],'the ring is on the tapped tile: '+JSON.stringify(w.dest));
 g.test.step(.4);assert.ok(g.test.walk(),'walking');const cx=s.cat.y*84*k,cy=s.cat.x*84*k;g.down(cx+8,cy);g.up(cx+8,cy);
 assert.equal(g.test.walk(),null,'a tap on the moving cat freezes it on a portrait board too');
});
check('a tap on a resting cat that lands on the next tile is a move, not a freeze; a second finger is ignored',()=>{
 const g=boot(),s=g.s();pin(g,9.5,6.5,0);place(g,3.5,3.5);
 g.tap(4.05,3.5);assert.ok(g.test.walk(),'a tap 46 px away on the next tile walks');g.test.step(2);assert.equal(Math.floor(s.cat.x),4);
 place(g,1.5,2.5);g.down(1.5*84,5.5*84);g.listeners['board:pointerdown']({pointerId:2,pointerType:'touch',clientX:8.5*84,clientY:.5*84,preventDefault(){}});
 g.up(1.5*84,5.5*84);assert.deepEqual([Math.floor(g.test.walk().dest.x),Math.floor(g.test.walk().dest.y)],[1,5],'the first finger wins');
});
check('opening the menu or leaving the page stops a walking cat',()=>{
 const g=boot();pin(g,9.5,6.5,0);place(g,1.5,2.5);g.tap(1.5,5.5);g.test.step(.3);assert.ok(g.test.walk());
 g.listeners['blur']();assert.equal(g.test.walk(),null,'blur stops the walk');
 g.tap(1.5,5.5);g.test.step(.3);assert.ok(g.test.walk());g.listeners['pawsibly-hosted-pause']();assert.equal(g.test.walk(),null,'a hosted pause stops the walk');
});

check('board text is at least 14 CSS px on a 390 and a 320 portrait phone (tags over the cat, pops, labels)',()=>{
 for(const [w,h] of [[390,557],[320,457]]){const g=boot({tall:true});g.el('board').getBoundingClientRect=()=>({left:0,top:0,width:w,height:h});g.listeners['resize']?.();
  const s=g.s();pin(g,9.5,6.5,0);place(g,1.5,2.5);g.tap(1.5,5.5);g.test.step(3);for(const f of s.fish)f.taken=true;s.got=s.fish.length;s.score=9999;g.test.step(.2);g.fonts.length=0;g.test.draw(1000);
  // Words and numbers only: single art glyphs (the box smile, the hidden-cat heart) are drawings, not text.
  const k=588/w,txt=g.fonts.filter(([t])=>/[A-Za-z0-9\u4e00-\u9fff]/.test(t)),px=txt.map(([,f])=>Number((f.match(/(\d+(?:\.\d+)?)px/)||[])[1])),small=txt.filter((x,i)=>!(px[i]/k>=13.5)).map(x=>x.join(' @ '));
  assert.ok(px.length>0,'fonts were drawn');assert.deepEqual([...new Set(small)],[],w+' px wide: fonts under 14 CSS px (k='+k.toFixed(2)+')')}
});

const bad=results.filter(r=>r[0]!=='ok');
for(const r of results)console.log((r[0]==='ok'?'  ok   ':'  FAIL ')+r[1]+(r[2]?'\n       '+r[2]:''));
if(bad.length){console.error(`\n${bad.length} of ${results.length} Pawsibly tap checks failed`);process.exit(1)}
console.log(`\nAll ${results.length} Pawsibly tap-to-move checks passed`);
