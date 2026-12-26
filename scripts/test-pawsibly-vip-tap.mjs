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
// lessons: room 1 is sneak only (no pot labels, no x6 fish, flap on fish alone); most checks here test the knock, lure and
// x6 cues on the Kitchen board, so they turn those back on. lessons:false keeps room 1 as players get it.
function boot({seed={act:{tut:1}},lang='en',tall=false,measure=false,lessons=true}={}){
 const nop=()=>{},nodes=new Map(),listeners={},saved={};
 if(seed)saved[SAVE]=JSON.stringify(seed);
 const fonts=[],strokes=[];const ctx=new Proxy({createLinearGradient:()=>({addColorStop:nop}),measureText(t){return {width:measure?String(t).length*parseFloat(String(this.font).match(/(\d+)px/)?.[1]||16)*.56:40}}},{get(o,k){if(k==='fillText')return t=>fonts.push([String(t),String(o.font)]);if(k==='stroke'||k==='strokeRect')return ()=>strokes.push([k,String(o.strokeStyle)]);return o[k]??nop}});
 const rect=tall?{left:0,top:0,width:390,height:557}:{left:0,top:0,width:840,height:588};
 function element(id){const attrs={};return{id,style:{setProperty:nop},classList:{add:nop,remove:nop,toggle:nop,contains:()=>false},hidden:false,disabled:false,textContent:'',appendChild:nop,replaceChildren(...k){this.textContent=k.map(n=>n.textContent).join('')},
  setAttribute:(k,v)=>attrs[k]=String(v),getAttribute:k=>attrs[k]??null,attrs,querySelectorAll:()=>[],focus:nop,setPointerCapture:nop,
  addEventListener(type,cb){listeners[id+':'+type]=cb},getContext:()=>ctx,width:840,height:588,getBoundingClientRect:()=>rect}}
 const document={getElementById(id){if(!nodes.has(id))nodes.set(id,element(id));return nodes.get(id)},createElement:element,createTextNode:t=>({textContent:t}),querySelector:()=>null,querySelectorAll:()=>[],documentElement:element('html')};
 const window={MorrowwishI18n:{get:()=>lang},arcadeMetric:nop,innerWidth:tall?390:0,innerHeight:tall?844:0,addEventListener(n,h){listeners[n]=h}};
 let frames=0;
 vm.runInNewContext(source,{PAWSIBLY_PACE:Number(process.env.PAWSIBLY_PACE||1),PAWSIBLY_PEN_WARN:Number(process.env.PAWSIBLY_PEN_WARN||0)/* logic checks at pace 1; test-pawsibly-vip-pace.mjs checks the shipped pace */,window,document,performance:{now:()=>1000},navigator:{language:'en-US'},Date,Math,console,URLSearchParams,location:{search:''},Event:class{constructor(t){this.type=t}},
  localStorage:{getItem:k=>saved[k]??null,setItem:(k,v)=>saved[k]=v,removeItem:k=>delete saved[k]},
  requestAnimationFrame:fn=>{if(frames++===0)fn(1250)},setInterval:()=>1,clearInterval:nop,setTimeout:()=>1,clearTimeout:nop},{timeout:2500});
 const test=window.__PAWSIBLY_TEST__;test.cfg.windup=0;if(lessons&&test.stage===0&&test.cfg.fishOnly){test.cfg.fishOnly=false;test.cfg.noGuard=false;test.reset()}
 const ev=(x,y)=>({pointerId:1,pointerType:'touch',clientX:x,clientY:y,preventDefault:nop});
 const down=(x,y)=>listeners['board:pointerdown'](ev(x,y)),move=(x,y)=>listeners['board:pointermove'](ev(x,y)),up=(x,y)=>listeners['board:pointerup'](ev(x,y));
 // A tap at world point (wx,wy), with optional finger jitter (dx,dy) in px between down and up.
 const tap=(wx,wy,dx=0,dy=0)=>{const x=wx*84,y=wy*84;down(x,y);if(dx||dy)move(x+dx,y+dy);up(x+dx,y+dy)};
 return {test,saved,s:()=>test.getState(),nodes,listeners,down,move,up,tap,el:id=>document.getElementById(id),fonts,strokes};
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

check('scorer C pawsibly-13: a second tap on the fish the cat is walking to takes it; it never freezes the cat beside the fish',()=>{
 // On a 390 or 320 wide phone a tile is 56 or 46 CSS px, so near the end of the walk the fish sits inside the 36 px "tap the
 // cat" circle. A press on an untaken fish's tile (not the cat's own tile) is about the fish, so the walk goes on.
 for(const [w,h,off] of [[390,557,12],[320,457,0]]){const g=boot({tall:true});g.el('board').getBoundingClientRect=()=>({left:0,top:0,width:w,height:h});g.listeners['resize']?.();
  const s=g.s(),k=w/588;pin(g,9.5,6.5,0);place(g,1.5,2.5);const f=s.fish.find(q=>!q.taken);f.x=3.5;f.y=2.5;const got0=s.got;
  const tapW=(wx,wy)=>{g.down(wy*84*k,wx*84*k);g.up(wy*84*k,wx*84*k)};
  tapW(3.5,2.5);for(let i=0;i<20&&g.test.walk()&&!g.test.walk().path;i++)g.test.step(1/60);if(g.test.hold?.())tapW(3.5,2.5);
  for(let i=0;i<240&&Math.hypot(s.cat.x-f.x,s.cat.y-f.y)>0.75&&!f.taken;i++)g.test.step(1/60);
  // the finger lands on the fish tile, off its centre by `off` px toward the cat (a thumb is not a stylus)
  const px=3.5-off/(84*k);assert.ok(!f.taken,w+': scenario: the cat is just short of the fish');assert.ok(Math.floor(px)===3&&Math.hypot(s.cat.x-px,s.cat.y-f.y)*84*k<36,w+': scenario: the press is on the fish tile, inside the 36 px circle');
  tapW(px,2.5);for(let i=0;i<90&&!f.taken;i++)g.test.step(1/60);
  assert.ok(f.taken,w+': the second tap did not stop the cat short of the fish (got '+s.got+', cat '+s.cat.x.toFixed(2)+','+s.cat.y.toFixed(2)+')');assert.equal(s.got,got0+1,w+': one fish more')}
 // the freeze is kept: a press on the walking cat's own tile still freezes it
 const g=boot({tall:true}),s=g.s(),k=390/588;pin(g,9.5,6.5,0);place(g,1.5,2.5);g.down(5.5*84*k,1.5*84*k);g.up(5.5*84*k,1.5*84*k);g.test.step(.4);
 assert.ok(g.test.walk(),'walking');const cx=s.cat.y*84*k,cy=s.cat.x*84*k;g.down(cx+4,cy);g.up(cx+4,cy);assert.equal(g.test.walk(),null,'a tap on the moving cat still freezes it');
 // review R1-2: a press on the cat's front half that falls on the next tile, where a fish lies, still freezes the walking cat
 {const g=boot({tall:true}),s=g.s(),k=390/588;pin(g,9.5,6.5,0);place(g,1.5,2.5);const f=s.fish.find(q=>!q.taken);f.x=3.5;f.y=2.5;g.down(2.5*84*k,3.5*84*k);g.up(2.5*84*k,3.5*84*k);
  for(let i=0;i<120&&s.cat.x<2.6;i++)g.test.step(1/60);assert.ok(g.test.walk()&&!f.taken,'scenario: walking to the fish, about a tile short');
  const px=3.01;assert.ok(Math.floor(px)===3&&Math.hypot(px-s.cat.x,0)*84*k<36&&px-s.cat.x<f.x-px,'scenario: the press is on the fish tile, nearer the cat');
  g.down(2.5*84*k,px*84*k);g.up(2.5*84*k,px*84*k);assert.equal(g.test.walk(),null,'the press on the cat front half freezes it')}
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

// ---- pawsibly-10: scorer F's pw9 guess points (zh 6, en 7) and the director's addendum items 1-12 + 2 conditions ----------
const DEG=Math.PI/180;
check('A1 en2/zh-: a risky tap waits for a second tap, says so on the cat and in the coach line; the second tap goes',()=>{
 for(const lang of ['en','zh']){const g=boot({lang,seed:{act:{tut:1,hatchSeen:1}}})/* the first-ever stripes line has its own test (F3) */,s=g.s();place(g,1.5,6.5);pin(g,8.5,6.5,180);
  g.tap(5.5,6.5);assert.equal(g.test.hold(),true,lang+': held');g.test.step(1);assert.ok(Math.hypot(s.cat.x-1.5,s.cat.y-6.5)<1e-6,'the cat did not move');
  assert.match(g.test.coach(),lang==='en'?/You'd be seen: tap again to go/:/会被看见：真要走就再点一次/);
  g.fonts.length=0;g.test.draw(1000);assert.ok(g.fonts.some(([t])=>t==='？'),'a ? on the waiting cat (condition 2)');assert.equal(g.test.catTag(),null,'no second tag over the ?');
  g.strokes.length=0;g.test.draw(1100);assert.ok(g.strokes.some(([k,c])=>k==='strokeRect'&&c==='#7a1f45'),'risky cells get a dark outline (condition 1)');assert.ok(g.strokes.some(([k,c])=>k==='stroke'&&c==='#7a1f45aa'),'and a hatch');
  g.tap(5.5,6.5);assert.equal(g.test.hold(),false,'second tap: go');g.test.step(1.5);assert.ok(s.cat.x>2.5,'the cat walks the risky path it was warned about')}
});
check('A2 en2/en3: among paths at most 2 tiles longer, the walk takes the one with the fewest risky cells',()=>{
 let better=0,tried=0;
 for(const [ox,oy,deg] of [[8.5,6.5,180],[5.5,0.5,90],[0.5,3.5,0],[9.5,3.5,180],[6.5,6.5,270],[4.5,2.5,90]])for(let cx=0;cx<10;cx+=3)for(let cy=0;cy<7;cy+=2)for(const [tx,ty] of [[9,6],[0,0],[5,5],[8,1],[1,5]]){
  const g=boot(),s=g.s();pin(g,ox,oy,deg);if(s.items.concat(s.fish).some(i=>Math.floor(i.x)===cx&&Math.floor(i.y)===cy))continue;place(g,cx+.5,cy+.5);
  const r=g.test.routes(tx,ty);if(!r.short||!r.safe||!r.short.length)continue;tried++;const n=p=>g.test.riskOf(p).filter(Boolean).length;
  assert.ok(r.safe.length<=r.short.length+2,'at most 2 tiles longer');assert.ok(n(r.safe)<=n(r.short),'never more risky than the shortest');if(n(r.safe)<n(r.short))better++}
 assert.ok(tried>50,'tried '+tried);assert.ok(better>=5,'the safer route is taken in '+better+' of '+tried+' cases');
});
check('A3 en7: a napping owner\'s wake ring is risk: the path avoids it, or holds for a second tap, and the ring is drawn',()=>{
 const g=boot({seed:{act:{tut:1,unlocked:8}}});g.test.goStage(2);const s=g.s(),o=s.owner;o.mode='nap';o.t=1e9;o.path=[];
 const near=g.test.riskOf([{x:o.x+.5,y:o.y+.6}])[0],far=g.test.riskOf([{x:o.x+3.5,y:o.y+.5}])[0];assert.equal(near,true,'beside the sleeper is risky');assert.equal(far,false,'3 tiles off is not');
 g.strokes.length=0;g.test.draw(1000);assert.ok(g.strokes.some(([k,c])=>k==='stroke'&&c==='#7a1f45'),'the wake ring is drawn (condition 1 shot)');
});
check('A4 zh5/en-: the owner shows a turn tell for 0.6 s before every swing of more than 35 degrees (first and last frame)',()=>{
 for(const st of [0,1,2,3]){const g=boot({seed:{act:{tut:1,unlocked:8}}});g.test.goStage(st);g.test.cfg.windup=.6;g.test.cfg.range=0;g.test.cfg.near=0;const s=g.s();
  // The dwell sweep (+-30 degrees, drawn on the floor as risk ahead of time) is not a swing; every other turn is.
  place(g,s.door.x+.5,s.door.y+.5);s.started=true;const angs=[],tell=[],key=[];
  for(let i=0;i<60*40;i++){g.test.step(1/60);angs.push(s.owner.ang);key.push(s.owner.mode+':'+s.owner.stop);tell.push(g.test.turnSoon()!==null||s.owner.mode==='nap')}
  const d=(a,b)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)));let swings=0,miss=[];
  for(let i=40;i<angs.length-60;i++){if(d(angs[i],angs[i-1])<.2*DEG||d(angs[i-1],angs[i-2])>=.2*DEG)continue;let k=i;for(;k<i+60&&d(angs[k],angs[i-1])<=35*DEG;k++);if(k>=i+60)continue;
   if(key.slice(i-1,k+1).every(m=>m===key[i-1])&&/^dwell/.test(key[i-1]))continue;
   // A swing that begins inside a stop's sweep really starts when the owner leaves the stop (the mode changes): probe there.
   let st0=i;for(let m=i;m<=k;m++)if(key[m]!==key[i-1]){st0=m;break}
   swings++;if(!tell[st0-1]||!tell[st0-36])miss.push((st0/60).toFixed(2)+'s first='+tell[st0-36]+' last='+tell[st0-1]+' '+key[st0-37]+'>'+key[st0]+'>'+key[k])}
  const awake=tell.filter((x,i)=>!/^nap/.test(key[i])),on=awake.filter(Boolean).length/awake.length;process.env.SHARE&&console.log('share',st,on.toFixed(2));assert.ok(on<.6,'stage '+st+': the tell is a signal, not always on ('+on.toFixed(2)+')');
  assert.ok(swings>=2,'stage '+st+': swings '+swings);assert.deepEqual(miss,[],'stage '+st+': swings without a tell')}
});
check('A4b H2: the turn tell is drawn as a turn arrow, never as the sighting "!"',()=>{
 const g=boot({seed:{act:{tut:1,unlocked:8}}});g.test.cfg.windup=.6;g.test.cfg.range=0;g.test.cfg.near=0;const s=g.s();place(g,s.door.x+.5,s.door.y+.5);s.started=true;
 let n=0;while(g.test.turnSoon()===null&&n++<60*20)g.test.step(1/60);assert.ok(g.test.turnSoon()!==null,'a turn is coming');
 g.fonts.length=0;g.test.draw(1000);assert.ok(g.fonts.some(([t])=>t==='↻'),'turn arrow drawn');assert.ok(!g.fonts.some(([t])=>t==='!'),'no sighting ! for a turn');
});
check('A5 zh2: the Freeze button says Stopped when the cat is already still',()=>{
 for(const [lang,on,off] of [['en','Freeze','Stopped'],['zh','定住','已停下']]){const g=boot({lang});pin(g,9.5,6.5,0);place(g,1.5,2.5);g.test.step(.1);
  assert.equal(g.el('freezeLabel').textContent,off,lang+' idle');g.tap(1.5,5.5);g.test.step(.3);assert.equal(g.el('freezeLabel').textContent,on,lang+' walking')}
});
check('A6 zh3/zh4: the box is taught on first sight, and a hidden cat is told when it is safe to come out',()=>{
 const g=boot({seed:{act:{tut:1,unlocked:8}}});g.test.goStage(1);const s=g.s(),b=s.boxes[0];assert.ok(b,'room 2 has a box');
 pin(g,9.5,0.5,0);place(g,b.x+.5,b.y+.5+ (b.y>0?-1:1));s.started=true;g.test.step(.1);assert.match(g.test.coach(),/Box: step in to hide from the owner/);
 place(g,b.x+.5,b.y+.5);const o=s.owner;o.x=Math.min(9.5,b.x+.5+4);o.y=b.y+.5;o.base=o.ang=Math.PI;o.t=1e9;g.test.step(1/60);assert.equal(g.test.catTag(),'boxWait','owner staring at the box: wait');
 o.base=o.ang=0;g.test.step(1/60);assert.equal(g.test.catTag(),'boxGo','owner facing away: go');
 const g2=boot({seed:{act:{tut:1,unlocked:8,boxSeen:1}}});g2.test.goStage(1);const s2=g2.s(),b2=s2.boxes[0];place(g2,b2.x+.5,b2.y+.5+(b2.y>0?-1:1));s2.started=true;g2.test.step(.1);assert.doesNotMatch(g2.test.coach(),/Box: step in/,'once per save');
});
check('A7 zh6/en5: the suspicion bar is labelled with its fill, and its rule shows the moment it starts to fill',()=>{
 for(const [lang,re,note] of [['en',/^Suspicion \d+%$/,/^Suspicion: if it fills, you lose a star$/],['zh',/^怀疑 \d+%$/,/^怀疑值：涨满就丢一颗星$/]]){
  const g=boot({lang}),s=g.s();s.started=true;g.test.step(.1);assert.match(g.el('suspLabel').textContent,re);
  s.susp=40;g.test.step(1/60);assert.match(g.el('suspLabel').textContent,/\b(39|40)%$/,'the label shows the fill');assert.match(g.test.coach(),note)}
 const css=fs.readFileSync(FILE.replace(/act\.js$/,'act.css'),'utf8');assert.doesNotMatch(css,/\.act-susp span\s*\{[^}]*display:\s*none/,'the label is never hidden on phones');
});
check('A8 en3: the watched x6 fish note names the fish and what to crash',()=>{
 const g=boot({seed:{act:{tut:1,unlocked:8}}});let st=0;for(;st<g.test.stages.length;st++){g.test.goStage(st);if(g.s().guard)break}const s=g.s();assert.ok(s.guard,'a room with a guarded fish');
 s.started=true;s.owner.mode='dwell';s.owner.t=1e9;place(g,s.guard.x+.5,s.guard.y+2.2>6.5?s.guard.y-2:s.guard.y+2);g.test.step(1/60);
 assert.match(g.test.coach(),/The ×6 fish by the owner: crash a pot to lure them first/);
});
check('A9 en4: pots are labelled on first sight, and again when the fish are in but points are short',()=>{
 for(const [lang,txt] of [['en','Pot: tap to knock'],['zh','花盆：点它碰倒']]){const g=boot({lang}),s=g.s();pin(g,9.5,6.5,0);place(g,1.5,2.5);g.tap(1.5,3.5);g.test.step(.5);
  g.fonts.length=0;g.test.draw(1000);assert.equal(g.test.potLabels(),1,lang+': one pot labelled at the start (one teaching line at a time)');assert.equal(g.fonts.filter(([t])=>t===txt).length,1,'drawn once');assert.ok(g.fonts.some(([t,f])=>t===txt&&Number(f.match(/(\d+)px/)[1])>=14),'≥14 px');
  g.test.step(7);g.test.draw(2000);assert.equal(g.test.potLabels(),0,'off after 6 s');
  for(const f of s.fish)f.taken=true;s.got=s.fish.length;s.score=0;g.test.step(1/60);g.test.draw(3000);assert.equal(g.test.potLabels(),1,'back on while points are short')}
});
check('A10 zh1/en1: the first tutorial tap changes the prompt at once: the cat walks there by itself',()=>{
 for(const [lang,re] of [['en',/It walks there by itself/],['zh',/小猫会自己走过去/]]){const g=boot({lang,seed:{act:{}}}),t=g.test.tutorial();assert.equal(t.step,'walk');
  g.tap(t.target.x+.5,t.target.y+.5);g.test.step(.2);assert.match(g.test.coach(),re,lang);g.test.step(4);assert.notEqual(g.test.tutorial().step,'walk','and it arrives')}
});
check('A11 zh-freeze: the tutorial freeze wait tells the player there is no rush',()=>{
 const g=boot({seed:{act:{}}}),s=g.s();let guard=0;while(g.test.tutorial().step!=='freeze'&&guard++<200){const t=g.test.tutorial();g.tap(t.target.x+.5,t.target.y+.5);g.test.step(.5)}
 const t=g.test.tutorial();g.tap(t.target.x+.5,t.target.y+.5);for(let i=0;i<300&&!g.test.tutorial().wait;i++)g.test.step(1/60);assert.equal(g.test.tutorial().wait,true);
 assert.equal(g.test.catTag(),'tutWaits');assert.equal(g.test.strings.en.tutWaits,'No rush: it waits');assert.equal(g.test.strings.zh.tutWaits,'不急，等你点');
});
check('A12 zh-room2: a still cat near the owner is told it reads innocent',()=>{
 const g=boot({seed:{act:{tut:1,unlocked:8}}});g.test.goStage(1);const s=g.s();s.started=true;const o=s.owner;o.mode='dwell';o.t=1e9;place(g,o.x+2,o.y);o.base=o.ang=Math.PI;g.test.cfg.range=0;g.test.cfg.near=0;g.test.step(1/60);
 assert.equal(g.test.catTag(),'innocent');
});

// ---- round 7 review (8112b6983): each finding gets a check ----
check('R7-1: a second tap on a counter (solid tile, no vase) goes; it is matched on the tapped tile',()=>{
 const g=boot(),s=g.s();const it=s.items.find(i=>i.shelf&&Math.floor(i.x)===3&&Math.floor(i.y)===3);it.state='gone';place(g,1.5,6.5);pin(g,8.5,6.5,180);s.owner.x=4.5;s.owner.y=5.5;s.owner.base=s.owner.ang=-90*DEG;
 g.tap(3.5,3.5);assert.equal(g.test.hold(),true,'held');const x=s.cat.x,y=s.cat.y;g.tap(3.5,3.5);assert.equal(g.test.hold(),false,'second tap on the same counter goes');g.test.step(1);assert.ok(Math.hypot(s.cat.x-x,s.cat.y-y)>.3,'the cat moved');
});
check('R7-5: on a room\'s first tap the risky line is not overwritten by the room intro',()=>{
 for(const st of [1,4,7]){const g=boot({seed:{act:{tut:1,unlocked:8}}});g.test.goStage(st);const s=g.s();const c=s.cat;
  // The owner stands one tile off the cat (the close zone makes the tile between them risky); first tap only.
  let done=false;for(const [dx,dy] of [[2,0],[-2,0],[0,2],[0,-2]]){const tx=Math.floor(c.x)+dx/2,ty=Math.floor(c.y)+dy/2;if(tx<0||ty<0||tx>9||ty>6)continue;pin(g,c.x+dx,c.y+dy,Math.atan2(-dy,-dx)/DEG);if(!g.test.riskOf([{x:tx+.5,y:ty+.5}])[0])continue;g.tap(tx+.5,ty+.5);if(g.test.hold()){done=true;break}}
  assert.ok(done,'stage '+st+': a risky first tap');assert.equal(s.started,true);const intro=st===1?/New: crash a pot/:st===4?/New: sitting next to something you just broke/:/Knock the vase on the locked door/;
  assert.match(g.test.coach(),/You'd be seen: tap again to go/,'stage '+st);assert.match(g.test.coach(),intro,'stage '+st+': the room intro shows with the hold');
  const w=g.test.walk().dest;g.tap(w.x,w.y);assert.equal(g.test.hold(),false);g.test.step(.2);assert.match(g.test.coach(),intro,'and stays after the go');assert.doesNotMatch(g.test.coach(),/tap again to go/,'no stale risky line once walking')}
});
check('R7-6: a held walk goes by itself once the owner looks away, and the risky line stays while held',()=>{
 const g=boot(),s=g.s();place(g,1.5,6.5);pin(g,8.5,6.5,180);g.tap(5.5,6.5);assert.equal(g.test.hold(),true);g.test.step(7);assert.match(g.test.coach(),/You'd be seen/,'still said after 7 s');assert.ok(Math.hypot(s.cat.x-1.5,s.cat.y-6.5)<1e-6);
 pin(g,8.5,6.5,0);s.owner.x=9.5;s.owner.y=0.5;g.test.step(.1);assert.equal(g.test.hold(),false,'no longer risky: the hold ends');g.test.step(2);assert.ok(s.cat.x>3,'and the cat walks');
});
check('R7-4: the Freeze label follows the cat moving, arrow keys included; still during a hold reads Stopped',()=>{
 const g=boot(),s=g.s();pin(g,9.5,0.5,0);place(g,1.5,6.5);g.test.step(.1);assert.equal(g.el('freezeLabel').textContent,'Stopped');
 g.test.input.key('ArrowRight',true);g.test.step(.3);assert.equal(g.el('freezeLabel').textContent,'Freeze','keys moving');g.test.input.key('ArrowRight',false);g.test.step(.1);assert.equal(g.el('freezeLabel').textContent,'Stopped');
 pin(g,8.5,6.5,180);place(g,1.5,6.5);g.tap(5.5,6.5);g.test.step(.2);assert.equal(g.test.hold(),true);assert.equal(g.el('freezeLabel').textContent,'Stopped','held, still');
});
check('R7-3 (director 06:37Z): room 1 teaches sneaking only: the guide is walk, stop, fish; no pot is ever labelled, no x6 fish, no lure hint, the flap opens on fish alone',()=>{
 const g=boot({seed:{act:{}},lessons:false}),s=g.s();g.test.step(.5);const seen=[];let guard=0,labels=0;
 while(!g.test.tutorial().done&&guard++<400){const t=g.test.tutorial();if(seen.at(-1)!==t.step)seen.push(t.step);if(t.step==='freeze'&&t.wait){const c=g.s().cat;g.tap(c.x,c.y)}else if(!(t.step==='freeze'&&t.turned))g.tap(t.target.x+.5,t.target.y+.5);g.test.step(.3);g.test.draw(1000+guard*16);labels+=g.test.potLabels()}
 assert.deepEqual(seen,['walk','freeze','fish'],'the guide steps');assert.equal(labels,0,'no pot label in the guide');assert.equal(s.guard,null,'no x6 fish');
 for(let i=0;i<120;i++){g.test.step(1/20);g.test.draw(3000+i*50);labels+=g.test.potLabels()}assert.equal(labels,0,'no pot label after the guide either');
 assert.equal(g.test.shortBy(),0,'no points gate');const it=s.items.find(i=>!i.shelf);g.test.noise(it.x,it.y,true);assert.notEqual(s.note?.k,'lureHint','a crash in room 1 teaches nothing');
 assert.equal(JSON.stringify(g.test.todo().items.map(i=>i.k).filter(k=>k!=='fish')),'["flap"]','the strip: fish, then the flap (no pot slot)');
});
check('R7-2: in the box, "go now" only when the exits stay unseen for the next 1.2 s (an owner walking up says wait)',()=>{
 let bad=0,go=0;for(const st of [0,1,2,3]){const g=boot({seed:{act:{tut:1,unlocked:8}}});g.test.goStage(st);g.test.cfg.windup=.6;const s=g.s(),b=s.boxes[0];if(!b)continue;place(g,b.x+.5,b.y+.5);s.started=true;
  const tags=[],seen=[];const ex=[[1,0],[-1,0],[0,1],[0,-1]].map(([a,c])=>({x:b.x+a+.5,y:b.y+c+.5}));
  for(let i=0;i<60*60;i++){g.test.step(1/60);tags.push(g.test.catTag());const o=s.owner;seen.push(o.mode!=='nap'&&ex.some(c=>{const real=s.cat;const keep={x:real.x,y:real.y};real.x=c.x;real.y=c.y;const v=g.test.sees(true);real.x=keep.x;real.y=keep.y;return v}))}
  for(let i=0;i<tags.length-72;i++)if(tags[i]==='boxGo'){go++;if(seen.slice(i,i+36).some(Boolean))bad++}}
 assert.ok(go>100,'boxGo shown '+go);assert.ok(bad/go<.02,'go-now followed by an exit in view within 0.6 s: '+bad+' of '+go);
});

// ---- round 8 review (4336e2636) ----
check('R8-1: a held walk never lets go by itself while the cat is seen, winding up, or a turn is coming',()=>{
 let rel=0,bad=0,holds=0,movedSeen=0,auto=false,px=0,py=0;for(let run=0;run<120;run++){auto=false;const st=2+run%6,g=boot({seed:{act:{tut:1,unlocked:8}}});g.test.goStage(st);g.test.cfg.windup=.6;const s=g.s();let r=(run*7919+1)%233280;const rnd=()=>(r=(r*9301+49297)%233280)/233280;
  let prev=false;for(let i=0;i<60*40&&!s.done;i++){let tapped=false;if(i%150===0){g.tap(Math.floor(rnd()*10)+.5,Math.floor(rnd()*7)+.5);tapped=true;if(g.test.hold())holds++}const was=g.test.sees()||s.seen;g.test.step(1/60);const h=g.test.hold();
   if(prev&&!h&&!tapped&&g.test.walk()){rel++;auto=true;if(s.seen||s.eye>0||s.pending!==null||g.test.sees()){bad++;if(process.env.DBG)console.log('BAD',st,run,i,s.seen,s.eye,s.pending,g.test.sees(),s.owner.mode,JSON.stringify(s.events.slice(-3)))}}
   if(tapped||h||!g.test.walk())auto=false;else if(auto&&was&&Math.hypot(s.cat.x-px,s.cat.y-py)>1e-6){movedSeen++;if(process.env.DBG)console.log('MOVED',st,run,i,s.owner.mode,s.seen,s.eye,s.pending,JSON.stringify(s.events.slice(-3)),px.toFixed(2),py.toFixed(2),s.cat.x.toFixed(2),s.cat.y.toFixed(2))}prev=h;px=s.cat.x;py=s.cat.y}}
 assert.ok(rel>=12,'auto releases '+rel+' of holds '+holds);assert.equal(bad,0,'released in sight '+bad+' of '+rel);assert.equal(movedSeen,0,'frames the cat moved on from a spot in view after an auto-release: '+movedSeen);
});
check('R9-1: a one-time rule note that fires during a hold is still shown (above the risky line)',()=>{
 const g=boot({seed:{act:{tut:1,unlocked:8}}});g.test.goStage(3);const s=g.s();place(g,1.5,6.5);pin(g,8.5,6.5,180);s.started=true;g.tap(5.5,6.5);
 if(!g.test.hold()){pin(g,4.5,6.5,180);g.tap(3.5,6.5)}assert.equal(g.test.hold(),true,'held');s.susp=1;s.suspSaid=false;g.test.step(1/60);
 assert.match(g.test.coach(),/Suspicion: if it fills, you're caught/);assert.match(g.test.coach(),/tap again to go/);
});
check('R8-3: tapping the guarded fish on a risky path still says it is guarded',()=>{
 const g=boot({seed:{act:{tut:1,unlocked:8}}});let st=0;for(;st<g.test.stages.length;st++){g.test.goStage(st);if(g.s().guard)break}const s=g.s(),gd=s.guard;s.started=true;
 const o=s.owner;o.mode='dwell';o.t=1e9;o.path=[];o.x=gd.x;o.y=Math.max(.5,gd.y-1);o.base=o.ang=Math.PI/2;
 place(g,gd.x<5?9.5:0.5,gd.y);g.tap(gd.x,gd.y);assert.equal(g.test.hold(),true,'risky');assert.match(g.test.coach(),/The owner guards this fish: crash a pot to lure them/);assert.match(g.test.coach(),/tap again to go/);
});
check('P11-1: the one pot label follows the path: a pot beside the tapped route is the one named',()=>{
 const g=boot(),s=g.s();pin(g,9.5,0.5,0);place(g,0.5,6.5);g.tap(4.5,5.5);g.test.step(.05);const P=g.test.walk().path;g.fonts.length=0;g.test.draw(1000);
 const near=s.items.filter(it=>it.state==='shelf'&&P.some(q=>Math.hypot(q.x-it.x,q.y-it.y)<1.5));assert.ok(near.length>0,'a pot beside the route');assert.equal(g.test.potLabels(),1);
});
check('R8-1b: a held walk does not let go while the owner looks straight at the cat, even when the path is clear',()=>{
 const g=boot(),s=g.s();place(g,1.5,6.5);pin(g,8.5,6.5,180);g.tap(5.5,6.5);assert.equal(g.test.hold(),true,'held');
 const o=s.owner;o.x=1.5;o.y=5.5;o.mode='hold';o.base=o.ang=90*DEG;o.path=[];
 assert.ok(g.test.riskOf(g.test.walk().path).every(r=>!r),'scenario: no path cell is risky now');assert.equal(g.test.sees(),true,'scenario: the cat is in view');
 g.test.step(.6);assert.equal(g.test.hold(),true,'still held while seen');assert.ok(Math.hypot(s.cat.x-1.5,s.cat.y-6.5)<1e-6,'the cat did not walk off in plain sight');
});

check('B1: a walk let go by the hold stops at the edge when the owner turns back toward the cells ahead (it never walks into view)',()=>{
 const g=boot(),s=g.s(),o=s.owner;place(g,0.5,6.5);o.x=5.5;o.y=3.5;o.mode='hold';o.base=o.ang=90*DEG;o.path=[];o.t=1e9;
 g.tap(9.5,6.5);assert.equal(g.test.hold(),true,'scenario: the row passes through the cone, so the walk is held');
 o.base=o.ang=-90*DEG;let i=0;for(;i<120&&g.test.hold();i++)g.test.step(1/60);assert.equal(g.test.hold(),false,'scenario: the owner looked away and the hold let go');
 for(i=0;i<240&&s.cat.x<2.2;i++)g.test.step(1/60);assert.ok(s.cat.x>=2.2&&g.test.walk(),'scenario: walking on');
 o.base=o.ang=90*DEG;assert.equal(g.test.sees(),false,'scenario: the cat itself is not in view');
 const P=g.test.walk().path;assert.ok(g.test.riskOf(P).some(Boolean),'scenario: cells ahead are in view again');
 for(i=0;i<90;i++){g.test.step(1/60);assert.equal(g.test.sees(),false,'the cat never walks into view (frame '+i+')')}
 assert.equal(g.test.hold(),true,'held again at the edge');assert.ok(s.events.some(e=>e.type==='riskyReHold'),'riskyReHold event');
});
check('P11-1b: the pot named is the one by the route, not the nearest pot (potPick proves which one)',()=>{
 const g=boot(),s=g.s();pin(g,9.5,0.5,0);place(g,0.5,6.5);g.test.draw(1000);const near=g.test.potPick();
 assert.equal(JSON.stringify(near),'{"x":4.5,"y":6.5}','no route yet: the nearest standing pot');
 g.tap(2.5,0.5);g.test.step(.05);const P=g.test.walk().path;g.test.draw(1000);const pk=g.test.potPick();
 assert.equal(JSON.stringify(pk),'{"x":2.5,"y":1.5}','the pot beside the route up the left wall');assert.ok(P.some(q=>Math.hypot(q.x-pk.x,q.y-pk.y)<1.5),'it is within 1.5 tiles of a path cell');
 assert.ok(!P.some(q=>Math.hypot(q.x-near.x,q.y-near.y)<1.5),'the nearest pot is off this route');assert.equal(g.test.potLabels(),1);
});

check('F1 failsafe (PA 22:44Z): with nothing left to knock over, the points gate lifts, so room 1 always ends at the flap',()=>{
 const g=boot(),s=g.s();s.started=true;const o=s.owner;o.mode='nap';o.t=1e9;o.path=[];for(const it of s.items)it.state='gone';s.score=0;s.got=g.test.cfg.need;
 assert.equal(g.test.shortBy(),0,'no points gate once every pot is down');place(g,s.door.x+.5,s.door.y+.5);g.test.step(.5);assert.equal(s.result?.kind,'escape','out the flap');
});
check('F2 failsafe: a held walk always goes on the second tap, and an owner who keeps watching never re-holds it',()=>{
 const g=boot(),s=g.s(),o=s.owner;place(g,0.5,6.5);o.x=5.5;o.y=3.5;o.mode='hold';o.base=o.ang=90*DEG;o.path=[];o.t=1e9;
 g.tap(9.5,6.5);assert.equal(g.test.hold(),true,'held');for(let i=0;i<60*10;i++)g.test.step(1/60);assert.equal(g.test.hold(),true,'scenario: 10 s and the owner still watches the row');
 g.tap(9.5,6.5);g.test.step(1);assert.equal(g.test.hold(),false,'the second tap lifts the hold');assert.ok(s.cat.x>0.9,'the cat walks: '+s.cat.x);
 const n=s.events.filter(e=>e.type==='riskyReHold').length;for(let i=0;i<60*4&&g.test.walk();i++){g.test.step(1/60);assert.equal(g.test.hold(),false,'no re-hold after the player chose to go')}assert.equal(s.events.filter(e=>e.type==='riskyReHold').length,n);
});

check('F1b: the points lift is for the clockless rooms only (rooms 1-4); a lifted room 2 or room 4 escape keeps a star, room 5 keeps its points gate',()=>{
 for(const st of [1,3,4]){const g=boot({seed:{act:{tut:1,unlocked:8}}});g.test.goStage(st);const s=g.s();s.started=true;const o=s.owner;o.mode='nap';o.t=1e9;o.path=[];for(const it of s.items)it.state='broken';s.score=0;s.got=g.test.cfg.need;
  place(g,s.door.x+.5,s.door.y+.5);g.test.step(.5);if(st<4){const r='room '+(st+1);assert.equal(s.result?.kind,'escape',r+' lifts');assert.ok(s.result.stars>=1,r+' lifted escape keeps a star');assert.ok(s.result.score<g.test.cfg.stars[0],'scenario: under the 1-star points');assert.match(g.el('resultHint').textContent,/^★1 \d+ pts ○/,'the checklist does not tick points not reached')}else{assert.ok(g.test.shortBy()>0,'room 5 (a clock) keeps the gate');assert.notEqual(s.result?.kind,'escape','room 5: no 0-point escape')}}
 const g=boot(),s=g.s();for(const it of s.items)it.state='broken';s.items[0].state='fall';assert.ok(g.test.shortBy()>0,'a falling pot still counts');
});
check('review N5: a first tap of the room on the guarded fish keeps its reason line; the room intro does not overwrite it',()=>{
 for(const st of [1,3]){const g=boot({seed:{act:{tut:1,unlocked:8}}});g.test.goStage(st);const s=g.s();assert.equal(s.started,false,'scenario: the first tap of the room');assert.ok(s.guard,'room '+(st+1)+' has a guarded fish');
  g.tap(s.guard.x,s.guard.y);g.test.step(1/60);assert.equal(s.started,true);assert.equal(s.note?.k,'guardLocked','room '+(st+1)+': the reason wins over intro_'+g.test.stages[st].intro)}
});
check('R11-3: the turn line waits while a walk is held, so it never sits beside the risky line',()=>{
 let fired=0,inHold=0;for(let run=0;run<60;run++){const g=boot({seed:{act:{tut:1}}}),s=g.s();g.test.cfg.windup=.6;let r=(run*7919+1)%233280;const rnd=()=>(r=(r*9301+49297)%233280)/233280;
  for(let i=0;i<60*30&&!s.done;i++){if(i%40===0)g.tap(Math.floor(rnd()*10)+.5,Math.floor(rnd()*7)+.5);const h=g.test.hold(),n=s.events.filter(e=>e.type==='turnSee').length;g.test.step(1/60);
   if(s.events.filter(e=>e.type==='turnSee').length>n){fired++;if(h||g.test.hold())inHold++;break}}}
 assert.ok(fired>=20,'the line fired in '+fired+' of 60 runs');assert.equal(inHold,0,'fired during a hold '+inHold+' times');
});

check('S1 (supervisor): a hold that starts right after the turn line shows only the risky line; on a returning save the turn line waits out the 6 s pot label',()=>{
 let both=0,early=0;for(let run=0;run<40;run++){const g=boot({seed:{act:{tut:1}}}),s=g.s();g.test.cfg.windup=.6;let r=(run*7919+1)%233280;const rnd=()=>(r=(r*9301+49297)%233280)/233280;
  for(let i=0;i<60*30&&!s.done;i++){if(i%40===0)g.tap(Math.floor(rnd()*10)+.5,Math.floor(rnd()*7)+.5);g.test.step(1/60);const c=g.test.coach();if(/↻/.test(c)&&/tap again/.test(c))both++;const e=s.events.find(e=>e.type==='turnSee');if(e&&e.t<=6)early++}}
 assert.equal(both,0,'frames with the turn and risky lines together');assert.equal(early,0,'turn line inside the first 6 s');
});

check('S2 (supervisor re-check): while the turn line shows, the cat in a box carries no box tag (no "go now" beside "stop first")',()=>{
 const g=boot({seed:{act:{tut:1,unlocked:2}}});g.test.goStage(1);const s=g.s(),b=s.boxes[0];place(g,b.x+.5,b.y+.5);s.started=true;s.note={k:'turnSee',t:s.time};
 assert.equal(g.test.catTag(),null,'no box tag under the turn line');g.test.step(6.2);s.note=null;assert.match(String(g.test.catTag()),/^box/,'the box tag is back after it');
});

check('To-do strip (plan rev 3 s1, F4): in play the coach row is a strip of the room fish, pot and flap sprites, not the goal sentence; each fish, the pot and the flap tick with a chime and a squash; queued fish are outlines',()=>{
 const g=boot(),s=g.s(),t=g.test;s.started=true;t.step(.2);const td=t.todo();assert.ok(td,'a strip');
 assert.equal(td.items.filter(i=>i.k==='fish').length,t.cfg.need,'one fish per fish the flap needs');assert.equal(td.items.slice(-2).map(i=>i.k).join(),'pot,flap');
 assert.equal(g.el('todo').hidden,false,'the strip shows in play');assert.equal(g.el('coach').hidden,true,'the goal sentence is gone');
 assert.match(String(g.el('todo').getAttribute('aria-label')),/Fish 0\/3/,'a screen reader still gets the goal sentence');
 const tick=()=>t.audio.asked().tick||0,b=tick();const f=s.fish.find(q=>!q.taken);place(g,f.x,f.y);t.step(.3);assert.equal(s.got,1,'scenario: a fish taken');
 const i0=t.todo().items[0];assert.equal(i0.st,'done');assert.ok(i0.squash>0,'it squashes');assert.equal(tick(),b+1,'and chimes');t.step(1);assert.equal(t.todo().items[0].squash,0,'the squash settles');
 const pot=()=>t.todo().items.at(-2),flap=()=>t.todo().items.at(-1);assert.notEqual(pot().st,'done');assert.equal(flap().st,'shut');
 s.items[0].state='broken';t.step(.2);assert.equal(pot().st,'done','the first knock ticks the pot');assert.equal(tick(),b+2);assert.ok(pot().p<pot().pts,'its bar still shows the points the flap needs');
 for(const it of s.items)it.state='broken';s.score=9999;t.step(.2);assert.equal(pot().p,pot().pts,'points met: the bar is full');
 for(const q of s.fish)q.taken=true;s.got=t.cfg.need;t.step(.2);assert.equal(flap().st,'open','the flap opens');assert.ok(flap().squash>0,'it squashes');assert.equal(tick(),b+2+t.cfg.need,'the last fish and the flap each chime');
 // A hint takes the row for its few seconds, then the strip comes back.
 s.note={k:'turnSee',t:s.time};t.step(.1);assert.equal(g.el('coach').hidden,false);assert.equal(g.el('todo').hidden,true);t.step(6.5);s.note=null;t.step(.1);assert.equal(g.el('todo').hidden,false);
 // F4: in the wave rooms the fish still to come out show as outlines.
 const w=boot({seed:{act:{tut:1,unlocked:8}}});let st=-1;for(let i=2;i<8&&st<0;i++){w.test.goStage(i);if(w.s().queue.length)st=i}assert.ok(st>=0,'a wave room');
 const v=w.s();v.started=true;w.test.step(.1);const fi=w.test.todo().items.filter(i=>i.k==='fish');
 const out=v.fish.filter(q=>!q.taken).length+(v.guard&&!v.guard.taken?1:0);assert.ok(out<w.test.cfg.need,'scenario: some fish still queued');assert.equal(fi.filter(i=>i.st==='live').length,out,'fish on the floor show full');assert.equal(fi.filter(i=>i.st==='queued').length,w.test.cfg.need-out,'the rest are outlines');
 // The strip is not on during the guide (the prompt owns the row).
 const n=boot({seed:{act:{}}});n.test.step(.1);assert.equal(n.el('todo').hidden,true,'guide: no strip');
});

check('F1 (plan rev 3): the x6 fish says "Lure the owner first" on the fish and when the cat is turned back, never "Guarded" while nobody faces it; a crash that pulls the owner off pops "Lured!" with its own sound',()=>{
 for(const lang of ['en','zh']){const g=boot({lang}),s=g.s(),t=g.test,X=t.strings[lang],gd=s.guard;assert.ok(gd,'room 1 has the x6 fish');s.started=true;s.played=10;
  pin(g,9.5,0.5,0);place(g,gd.x-1.2,gd.y);t.step(.1);s.note=null;g.fonts.length=0;t.draw(2000);/* after the first-approach note (R14-12) */
  assert.ok(g.fonts.some(([x])=>x===X.guardLure),lang+': the fish says lure first: '+JSON.stringify(g.fonts.map(f=>f[0])));
  assert.equal(X.guardLure,lang==='en'?'Lure the owner first':'先引开主人');
  place(g,gd.x,gd.y);t.step(.1);assert.equal(gd.taken,false,'not lured: the fish stays');const c=t.coach();
  assert.ok(!/Guarded|有人看着/.test(c),lang+': no "guarded" while the owner faces away: '+c);assert.ok(c.includes(X.guardLocked)&&/引开|lure/.test(c),lang+': the cat is told why, and to lure first: '+c);
  const asked=()=>t.audio.asked().lured||0,b=asked();const vase=s.items.find(i=>!i.shelf);place(g,vase.x-1,vase.y);t.input.drag(vase.x,vase.y);
  for(let i=0;i<180&&vase.state!=='broken';i++){t.step(1/60);if(vase.state==='fall')t.input.release()}assert.equal(vase.state,'broken','scenario: a crash');t.step(.05);
  assert.equal(s.owner.mode,'investigate');assert.ok(s.pops.some(p=>p.text===X.lured),lang+': "Lured!" pops');assert.equal(asked(),b+1,lang+': with its sound');
  assert.equal(X.lured,lang==='en'?'Lured!':'引开了！')}
});

check('F3 (plan rev 3): the first time ever a route shows stripes, one line says what they mean; never again after',()=>{
 for(const lang of ['en','zh']){const g=boot({lang}),s=g.s(),X=g.test.strings[lang];assert.equal(X.hatchSee,lang==='en'?'Stripes: the owner looks here soon':'斜纹 = 主人马上会看这里');
  place(g,1.5,6.5);pin(g,8.5,6.5,180);g.tap(5.5,6.5);assert.equal(g.test.hold(),true,'scenario: a risky route');assert.ok(g.test.walk().risky.some(Boolean),'it has stripes');g.test.step(.05);
  assert.equal(g.test.coach(),X.hatchSee+'\n'+X.riskyTap,lang+': the stripe line, with the risky line at once (fresh player: no wait)');g.test.step(6.5);assert.equal(g.test.coach(),X.hatchSee+'\n'+X.riskyTap,lang+': C1 (pace spec v2): the stripe line stays while the walk is held, the decision still open');
  assert.ok(lang==='en'?X.hatchSee.split(/\s+/).length<=8:[...X.hatchSee].filter(ch=>/\p{Script=Han}/u.test(ch)).length<=12,'short');
  const g2=boot({lang,seed:JSON.parse(g.saved?.[SAVE]||'null')||{act:{tut:1,hatchSeen:1}}}),s2=g2.s();place(g2,1.5,6.5);pin(g2,8.5,6.5,180);g2.tap(5.5,6.5);g2.test.step(.05);
  assert.equal(g2.test.coach(),X.riskyTap,lang+': once only')}
});

check('F5 (plan rev 3): one floating pop at a time (the next waits its turn), and a pop by the x6 fish rises clear of its label',()=>{
 const g=boot(),s=g.s(),t=g.test;s.started=true;s.played=10;const texts=['+150','Lured!','Phew!'];t.pop(2.5,2.5,texts[0]);t.pop(6.5,3.5,texts[1]);t.pop(4.5,5.5,texts[2]);
 const shown=()=>{g.fonts.length=0;t.draw(2000);return g.fonts.map(f=>f[0]).filter(x=>texts.includes(x))};
 assert.equal(shown().join(),'+150','only the first pop floats');t.step(.6);assert.equal(shown().join(),'+150','still one');
 let seen=[],on={};for(let i=0;i<600;i++){t.step(1/60);const n=shown();assert.ok(n.length<=1,'never two at once: '+n);if(n[0]){on[n[0]]=(on[n[0]]||0)+1/60;if(seen.at(-1)!==n[0])seen.push(n[0])}}assert.equal(seen.join(),texts.join(),'each one in turn');assert.equal(s.pops.length,0,'all done');
 assert.ok(on['Lured!']>=2.5-1/30&&on['Phew!']>=2.5-1/30,'A3 (pace spec): a word pop shows at least 2.5 s: '+JSON.stringify(on));assert.ok(on['+150']<1.5,'a score number stays short');
 t.pop(2.5,2.5,'+150');const red=t.strings.en.star3Lost;t.pop(4.5,4.5,red,'#ae3e60');assert.equal(s.pops[0].text,red,'a warning goes first (H1)');s.pops.length=0;
 const gd=s.guard;t.pop(gd.x,gd.y,'+900');assert.ok(s.pops.at(-1).k>=1,'by the x6 fish the pop is lifted over its label');
});

check('Room list (plan rev 3 s1, E1): each open room shows its three star conditions with a tick for the ones earned, so replay for star 3 shows from the menu',()=>{
 for(const lang of ['en','zh']){const g=boot({lang,seed:{act:{tut:1,unlocked:3,best:{'room-1':{stars:2},'room-3':{stars:3}}}}}),t=g.test,X=t.strings[lang];
  assert.equal(t.roomRules(0),X.sr1+' ✓ · '+X.sr3room1+' ○','room 1: out the flap earned, star 3 still open');
  const c2=t.roomRules(2);assert.equal(c2.split(' · ').length,3,'three conditions');assert.ok(c2.split(' · ').every(x=>/ ✓$/.test(x)),'room 3: all earned');
  assert.ok(t.roomRules(1).split(' · ').every(x=>/ ○$/.test(x)),'room 2: none yet');assert.equal(t.roomRules(5),null,'a locked room shows no conditions')}
});

check('R14-6/7/9/12/13 (review 14): warnings survive a pop burst; only a crash pops "Lured!"; the strip squash settles on the result card and the flap chimes once; no board lure label beside the same coach note; the goal is announced live',()=>{
 {const g=boot(),s=g.s(),t=g.test;s.started=true;t.pop(2.5,2.5,'+50');t.pop(3.5,2.5,'Lured!');const W=['ev','act','st3'];for(const w of W)t.pop(4.5,4.5,w,'#ae3e60');assert.deepEqual(W.filter(w=>s.pops.some(p=>p.text===w)).join(),W.join(),'every warning kept');assert.ok(s.pops.length<=4)}
 {const g=boot({seed:{act:{tut:1,unlocked:8}}}),t=g.test;let st=-1;for(let i=0;i<8&&st<0;i++){t.goStage(i);if(t.getState().creaks.length)st=i}assert.ok(st>=0,'a creaky room');const s=t.getState();s.started=true;s.played=10;
  pin(g,9.5,6.5,90);const b=s.creaks[0];place(g,b.x-.5,b.y+.5);t.input.drag(b.x+.5,b.y+.5);const a0=t.audio.asked().lured||0;for(let i=0;i<60;i++)t.step(1/60);t.input.release();
  assert.ok(s.events.some(e=>e.type==='creak'),'scenario: a creak');assert.equal(s.pops.some(p=>p.text===t.strings.en.lured),false,'a creak is no lure');assert.equal(t.audio.asked().lured||0,a0)}
 {const g=boot(),s=g.s(),t=g.test;s.started=true;for(const q of s.fish)q.taken=true;s.got=t.cfg.need;for(const it of s.items)it.state='broken';s.score=9999;t.step(.2);const k0=t.audio.asked().tick||0;
  const o=s.owner;o.mode='nap';o.t=1e9;place(g,s.door.x+.5,s.door.y+.5);for(let i=0;i<60&&!s.done;i++)t.step(1/60);assert.equal(s.result.kind,'escape');t.step(1);
  assert.equal(t.todo().items.at(-1).squash,0,'the squash settles on the result card');assert.equal(t.audio.asked().tick||0,k0,'the flap chimed on open, not again on escape')}
 {const g=boot(),s=g.s(),t=g.test,X=t.strings.en,gd=s.guard;s.started=true;s.played=10;pin(g,9.5,0.5,0);place(g,gd.x,gd.y);t.step(.1);assert.equal(s.note?.k,'guardLocked','scenario: the coach says lure first');place(g,gd.x-1.2,gd.y);t.step(.05);
  g.fonts.length=0;t.draw(2000);assert.equal(g.fonts.some(([x])=>x===X.guardLure),false,'no board label while the coach says it')}
 {const g=boot(),s=g.s(),t=g.test;s.started=true;t.step(.1);const live=g.el('todoLive');assert.equal(live.textContent,'Fish 0/3 · points 0/1000 · then the cat flap'.replace('1000',String(Math.ceil(t.cfg.stars[0]/t.cfg.flap))),'a live region carries the goal')}
});

check('R15-2/4/5 (review 15): only a crash lures (a creak or a bump never turns on the decoy); a crash that wakes a nap lures with its cue; the live goal region speaks only while the strip shows; a routine pop never pushes out a warning',()=>{
 {const g=boot({seed:{act:{tut:1,unlocked:8}}}),t=g.test;let st=-1;for(let i=0;i<8&&st<0;i++){t.goStage(i);if(t.getState().creaks.length)st=i}const s=t.getState();s.started=true;s.played=10;
  pin(g,9.5,6.5,90);const b=s.creaks[0];place(g,b.x-.5,b.y+.5);t.input.drag(b.x+.5,b.y+.5);for(let i=0;i<60;i++)t.step(1/60);t.input.release();assert.ok(s.events.some(e=>e.type==='creak'));assert.notEqual(s.owner.lure,true,'a creak is no decoy')}
 {const g=boot({seed:{act:{tut:1,unlocked:8}}}),t=g.test;let st=-1;for(let i=0;i<8&&st<0;i++){t.goStage(i);if(t.getState().owner.mode==='nap')st=i}assert.ok(st>=0,'a nap room');const s=t.getState();s.started=true;s.played=10;
  const vase=s.items.find(i=>!i.shelf);place(g,vase.x-1,vase.y);t.input.drag(vase.x,vase.y);for(let i=0;i<180&&vase.state!=='broken';i++){t.step(1/60);if(vase.state==='fall')t.input.release()}assert.equal(vase.state,'broken');t.step(.05);
  if(s.owner.mode==='investigate'&&s.owner.lure)assert.ok(s.pops.some(p=>p.text===t.strings.en.lured),'a waking lure says so')}
 {const g=boot({seed:{act:{}}}),t=g.test;t.step(.1);assert.equal(g.el('todoLive').textContent,'','guide: the live goal region stays quiet')}
 {const g=boot(),s=g.s(),t=g.test;s.started=true;t.pop(2.5,2.5,'+50');for(const w of ['a','b','c'])t.pop(4.5,4.5,w,'#ae3e60');t.pop(3.5,3.5,'+75');assert.equal(['a','b','c'].filter(w=>s.pops.some(p=>p.text===w)).length,3,'warnings kept over a routine pop')}
 {const html=fs.readFileSync(new URL('../src/vip-games/pawsibly-innocent/index.html',import.meta.url),'utf8');assert.match(html,/id="todoLive"[^>]*aria-live="polite"/,'the live region is in the markup')}
});

check('R16-1/2/3 (review 16): the lure hint waits for a real crash; a creak during a crash lure keeps the decoy',()=>{
 {const g=boot({seed:{act:{tut:1,unlocked:8}}}),t=g.test,s=g.s();s.started=true;s.played=10;t.noise(3.5,3.5);t.step(.05);assert.notEqual(s.note?.k,'lureHint','a creak or bump does not say "they went to check the crash"');
  t.noise(3.5,3.5,true);t.step(.05);assert.equal(s.note?.k,'lureHint','the first real crash still gets the hint')}
 {const g=boot({seed:{act:{tut:1,unlocked:8}}}),t=g.test,s=g.s();s.started=true;s.played=10;t.noise(3.5,3.5,true);assert.equal(s.owner.lure,true,'scenario: a crash lures');t.noise(5.5,3.5);assert.equal(s.owner.lure,true,'a creak during the lure keeps the decoy');s.owner.mode='look';t.noise(6.5,3.5);assert.equal(s.owner.lure,true,'a creak in the look phase keeps the decoy (supervisor 13b)');
  const g2=boot({seed:{act:{tut:1,unlocked:8}}}),s2=g2.s();s2.started=true;g2.test.noise(5.5,3.5);assert.notEqual(s2.owner.lure,true,'a creak alone is still no decoy')}
});

check('R16-3 (review 16): a full queue of warnings (or "Lured!") is never pushed out by a routine pop',()=>{
 {const g=boot(),s=g.s(),t=g.test;s.started=true;for(const w of ['a','b','c','d'])t.pop(4.5,4.5,w,'#ae3e60');t.pop(3.5,3.5,'+75');assert.equal(['a','b','c','d'].filter(w=>s.pops.some(p=>p.text===w)).length,4,'four warnings kept');assert.equal(s.pops.some(p=>p.text==='+75'),false)}
 {const g=boot(),s=g.s(),t=g.test,L=t.strings.en.lured;s.started=true;for(const w of ['a','b','c'])t.pop(4.5,4.5,w,'#ae3e60');t.pop(4.5,4.5,L,'#2c7753');t.pop(3.5,3.5,'+75');assert.equal(s.pops.some(p=>p.text===L),true,'"Lured!" kept');assert.equal(s.pops.filter(p=>p.text.length===1).length,3)}
});

check('S13-2 (supervisor): the pot label box never covers a fish, the x6 fish, another pot or the cat, and is never clamped off its spot (landscape, 390 and 320 portrait; real text widths, edge clamp)',()=>{
 for(const [tall,w,h] of [[false,840,588],[true,390,557],[true,320,457]])for(const lang of ['en','zh']){const g=boot({tall,lang,measure:true});if(tall){g.el('board').getBoundingClientRect=()=>({left:0,top:0,width:w,height:h});g.listeners['resize']?.()}
  const s=g.s(),t=g.test;s.started=true;let n=0;
  for(let y=0;y<7;y++)for(let x=0;x<10;x++){s.played=0;place(g,x+.5,y+.5);t.draw(2000);if(!s.potLabels)continue;const b=s.potLabelBox;assert.ok(b,'the label box is recorded');n++;
   const pk=s.potPick,av=[...s.fish.filter(f=>!f.taken).map(f=>[f,40,'a fish']),...(s.guard&&!s.guard.taken?[[s.guard,40,'the x6 fish']]:[]),[s.cat,40,'the cat'],...s.items.filter(i=>i.state==='shelf').map(i=>[i,i.x===pk.x&&i.y===pk.y?30:34,'a pot'])];
   assert.ok(Math.hypot(b.cx-b.sx,b.cy-b.sy)<=40,w+' '+lang+': the label was clamped away from its spot (cat '+[x,y]+')');
   for(const [f,r,what] of av){const [fx,fy]=tall?[f.y*84,f.x*84]:[f.x*84,f.y*84];
    assert.ok(Math.hypot(Math.max(b.x0-fx,0,fx-b.x1),Math.max(b.y0-fy,0,fy-b.y1))>=r,w+' '+lang+': label box '+[b.x0,b.y0,b.x1,b.y1].map(Math.round)+' covers '+what+' at '+[f.x,f.y]+' (cat '+[x,y]+')')}}
  assert.ok(n>10,'scenario: the label showed')}
});

check('BAR-B (PLAN.md): while playing, at most 2 instruction texts show at once (the coach row first), each at most 20 Han / 12 words',()=>{
 const g0=boot(),T=g0.test.strings,han=x=>(x.match(/[\u4e00-\u9fff]/g)||[]).length,wd=x=>x.trim().split(/\s+/).filter(w=>/[A-Za-z]/.test(w)).length;
 const inPlay=k=>/^(tut_|hint_|c_|d2_|d2n_|intro_|goal|flap)/.test(k)||['coach','turnSee','riskyTap','boxSee','potSee','guardSee','guardLocked','guardLure','hatchSee','star3Lost','star3Susp','closeAgain','holdStill','letGo','innocent','suspNote1','suspNote3','lureHint','tutFroze','tutSkipped'].includes(k);
 for(const k of Object.keys(T.zh).filter(inPlay)){for(const l of String(T.zh[k]).split('\n'))assert.ok(han(l)<=20,'zh '+k+' is '+han(l)+' Han: '+l);for(const l of String(T.en[k]??'').split('\n'))assert.ok(wd(l)<=12,'en '+k+' is '+wd(l)+' words: '+l)}
 assert.ok(!/旧地重查/.test(JSON.stringify(T.zh)),'no designer term on screen');
 for(const lang of ['zh','en'])for(const st of [0,1,6]){const g=boot({seed:{act:{tut:1,unlocked:8}},lang}),t=g.test;if(st)t.goStage(st);const s=g.s();s.started=true;let max=0,n=0;
  for(let i=0;i<240;i++){if(i%40===0){const f=s.fish.find(f=>!f.taken);if(f)g.tap(f.x,f.y)}if(i===20)s.note={k:'boxSee',t:s.time};if(i===60)t.pop(s.cat.x,s.cat.y-.6,T[lang].closeAgain,'#ae3e60');t.step(1/60);max=Math.max(max,shownTexts(g,lang).length);n++}
  assert.ok(max<=2,lang+' stage '+st+': '+max+' texts at once')}
});

// What a player sees (review 18 / supervisor 14): the coach row's lines plus every word drawn on the board, pops included;
// only the lettering printed on a sprite is art. Counted from what is drawn, not from the game's own number.
function shownTexts(g,lang,now=2000){g.fonts.length=0;g.test.draw(now);const c=g.el('coach'),SPRITE=new Set(['扫地机','狗狗','VACUUM','DOG','Z z z']);
 const word=lang==='zh'?/[\u4e00-\u9fff]/:/[A-Za-z]{2}/,lines=c.hidden||c.classList.contains('off')?[]:String(c.textContent).split('\n').filter(x=>x.trim());
 return [...lines,...g.fonts.map(f=>String(f[0])).filter(x=>word.test(x)&&!SPRITE.has(x))]}
check('BAR-B2 (review 18 must-fix): a warning pop joins the 2-text budget; "Stop!" keeps its place; a pop that repeats the coach row is not drawn twice',()=>{
 for(const lang of ['zh','en']){const g=boot({seed:{act:{tut:1,unlocked:8}},lang}),t=g.test,T=t.strings[lang];t.goStage(1);const s=g.s();s.started=true;s.played=20;t.step(1/60);
  // A note in the coach row, the cat moving in sight ("Stop!"), a close-call pop and a pot label all want the screen at once.
  g.tap(s.cat.x+1,s.cat.y);t.step(.2);s.seen=true;s.note={k:'boxSee',t:s.time};s.played=2;t.pop(s.cat.x,s.cat.y-.6,T.closeAgain,'#ae3e60');
  const a=shownTexts(g,lang);assert.ok(a.length<=2,lang+': '+a.length+' texts: '+JSON.stringify(a));
  assert.equal(t.catTag(),'letGo','scenario: the cat moves in sight');assert.ok(a.includes(T.letGo),lang+': "Stop!" was pushed out by a lower text: '+JSON.stringify(a));
  // The star-3 cause line in the coach row and the same words as a pop: drawn once.
  const g2=boot({seed:{act:{tut:1,unlocked:8}},lang}),t2=g2.test;t2.goStage(1);const s2=g2.s();s2.started=true;s2.played=20;t2.step(1/60);s2.star3Lost=true;s2.star3Why='seen';s2.star3T=s2.played;s2.star3At=s2.time;
  t2.pop(s2.cat.x,s2.cat.y-.6,T.star3Lost,'#ae3e60');t2.step(1/60);const b=shownTexts(g2,lang);assert.ok(b.filter(x=>x.includes(T.star3Lost)).length<=1,lang+': the cause line shows twice: '+JSON.stringify(b));assert.ok(b.length<=2)}
});

check('S14-4 (supervisor 14): rooms 1-4 have no time limit, so the HUD shows no clock there (room 4 adds only being caught); from room 5 it counts down',()=>{
 for(const st of [0,1,2,3,4]){const g=boot({seed:{act:{tut:1,unlocked:8}}}),t=g.test;if(st)t.goStage(st);const s=g.s();s.started=true;t.step(.5);t.step(1/60);
  const v=g.el('hudTime').textContent;if(st<4)assert.equal(v,'','room '+(st+1)+': no clock, got '+v);else assert.match(v,/^1:2\d$/,'room 5 counts down')}
});

check('S15-1 (supervisor 15): a walk retargeted mid-step never knocks a vase it brushes (room 1 has no lure lesson; in room 3 it would wake the owner); a tap on the pot still knocks it',()=>{
 for(const lang of ['en','zh'])for(let x0=2.55;x0<=3.0;x0+=.05){const g=boot({seed:{act:{tut:1}},lang,lessons:false}),s=g.s(),o=s.owner;o.x=9.5;o.y=6.5;o.mode='dwell';o.t=1e9;o.base=o.ang=0;o.path=[];
  g.tap(9.5,2.5);let k=0;while(s.cat.x<x0&&k++<600)g.test.step(1/60);g.tap(2.5,4.5);for(let i=0;i<120;i++)g.test.step(1/60);
  assert.equal(s.items.filter(i=>i.state!=='shelf').length,0,lang+' x0 '+x0.toFixed(2)+': a vase fell from a walk');assert.ok(!s.pops.some(p=>/Lured|引开了|Decoy|声东击西/.test(p.text)))}
 {const g=boot({seed:{act:{tut:1}},lessons:false}),s=g.s(),it=s.items.find(i=>i.shelf);g.tap(it.x,it.y);for(let i=0;i<400&&it.state==='shelf';i++)g.test.step(1/60);assert.notEqual(it.state,'shelf','a tap on the pot knocks it')}
});

check('R19 (review 19): room 1 teaches no crash anywhere (no "Lured!", no x2, no crash badge or time-bonus line on its card); the guards that only a mutant broke',()=>{
 for(const lang of ['en','zh']){const g=boot({seed:{act:{tut:1}},lang,lessons:false}),t=g.test,X=t.strings[lang],s=g.s();s.started=true;
  t.step(1/60);assert.equal(g.el('hudGoal').textContent,lang==='en'?'Fish 0/3':'鱼 0/3','room 1 chip: fish only');
  const it=s.items.find(i=>!i.shelf);t.noise(it.x,it.y,true);t.step(.05);assert.ok(!s.pops.some(p=>p.text===X.lured),lang+': no "Lured!" in room 1');
  const f=s.fish.find(f=>!f.taken),sc=s.score,c0=s.combo;assert.equal(s.owner.mode,'investigate','scenario: the owner checks the crash');place(g,f.x,f.y);t.step(1/60);assert.equal(f.taken,true);assert.equal(s.score-sc,150*c0,'no x2 in room 1');assert.ok(!s.pops.some(p=>p.text===X.decoy));assert.equal(s.decoys,0);
  for(const q of s.fish)q.taken=true;s.got=3;const o=s.owner;o.x=0.5;o.y=0.5;o.mode='dwell';o.t=1e9;o.base=o.ang=Math.PI;place(g,s.door.x+.5,s.door.y+.5);for(let i=0;i<120&&!s.done;i++)t.step(1/60);
  assert.equal(s.result?.kind,'escape','scenario: escaped');const card=g.el('resultRecap').textContent+'\n'+g.el('resultBadges').textContent+'\n'+g.el('resultHint').textContent;
  assert.doesNotMatch(card,lang==='en'?/break|crash|Decoy|Clean sweep/i:/打碎|碰倒|声东击西|一扫而空/,lang+': the room 1 card teaches a crash: '+card)}
 // Priority: in play (coach row hidden) the cat tag and a red warning beat a pot label.
 {const g=boot({seed:{act:{tut:1,unlocked:8}},lang:'en'}),t=g.test,X=t.strings.en;t.goStage(1);const s=g.s();s.started=true;s.played=2;g.tap(s.cat.x+1,s.cat.y);t.step(.2);s.seen=true;s.note=null;
  t.pop(s.cat.x,s.cat.y-.6,'Caught in the act!','#ae3e60');const a=shownTexts(g,'en');assert.ok(a.includes('Caught in the act!'),'the red warning shows: '+JSON.stringify(a));assert.ok(!a.includes(X.potSee),'over the pot label')}
 // The clock's box hides too (not just its digits), rooms 1-4.
 {const g=boot({seed:{act:{tut:1,unlocked:8}}}),box={hidden:false};g.el('hudTime').parentElement=box;g.s().started=true;g.test.step(.1);assert.equal(box.hidden,true,'the Time label hides with the clock');g.test.goStage(3);g.el('hudTime').parentElement=box;g.s().started=true;g.test.step(.1);assert.equal(box.hidden,true,'room 4 has none either');g.test.goStage(4);g.el('hudTime').parentElement=box;g.s().started=true;g.test.step(.1);assert.equal(box.hidden,false,'room 5 shows it')}
 // The evidence intro is Day 2 Kitchen's, never the daily room's; Day 2 Laundry names its returning vacuum at the first move.
 {const g=boot({seed:{act:{tut:1,unlocked:8}}});g.test.goStage(8);const s=g.s();g.tap(s.cat.x+1,s.cat.y);g.test.step(.1);assert.notEqual(s.note?.k,'intro_evidence','no evidence intro in the daily room')}
 {const g=boot({seed:{act:{tut:1,unlocked:8}}});g.test.goStage(5);const s=g.s();g.tap(s.cat.x+1,s.cat.y);g.test.step(.1);assert.equal(s.note?.k,'intro_vacuum','room 6: the vacuum line at the first move')}
 // The box line never lands the moment the guide ends (review 19: walk, freeze, fish, box).
 {const g=boot({seed:{act:{}},lessons:false}),s=g.s();let guard=0;while(!g.test.tutorial().done&&guard++<400){const t=g.test.tutorial();if(t.step==='freeze'&&t.wait){g.tap(s.cat.x,s.cat.y)}else if(!(t.step==='freeze'&&t.turned))g.tap(t.target.x+.5,t.target.y+.5);g.test.step(.3)}
  for(let i=0;i<150;i++){g.test.step(1/60);if(s.note?.k==='boxSee')assert.ok(s.played-s.tutEndT>3,'the box line '+(s.played-s.tutEndT).toFixed(2)+' s after the guide')}}
});

check('scorer C pawsibly-15 gate 4: room 1 played out (tap all 7 pots, take all 4 fish, leave by the flap) scores exactly 4×150 with no sweep or time bonus; room 2 still pays it',()=>{
 for(const stage of [0,1]){const g=boot({seed:{act:{tut:1,unlocked:2}}});g.test.goStage(stage);const s=g.s();s.started=true;
  const away=()=>{const o=s.owner;o.x=0.5;o.y=0.5;o.mode='dwell';o.t=1e9;o.base=o.ang=Math.PI;o.path=[]};
  const go=(x,y,done)=>{for(let k=0;k<6&&!done();k++){away();g.tap(x,y);if(g.test.hold())g.tap(x,y);for(let i=0;i<900&&!done()&&(g.test.walk()||i<5);i++){away();g.test.step(1/60)}for(let i=0;i<30&&!done();i++){away();g.test.step(1/60)}}};
  for(const it of s.items)go(it.x,it.y,()=>it.state!=='shelf');for(let i=0;i<60;i++){away();g.test.step(1/60)}
  for(let n=0;n<12;n++){const f=[...s.fish,...(s.guard?[s.guard]:[])].find(f=>!f.taken);if(!f)break;go(f.x,f.y,()=>f.taken)}
  if(stage===1&&s.guard)s.guard.taken=true;/* control only: the ×6 guard fish sits by the parked owner */
  go(s.door.x+.5,s.door.y+.5,()=>s.done);
  if(stage===0){assert.equal(s.items.length,7,'room 1 has 7 pots');assert.equal(s.items.filter(i=>i.state==='broken').length,7,'all 7 pots broken');assert.equal(s.got,4,'all 4 fish taken');assert.equal(g.test.cfg.fish,150,'a fish is 150');
   assert.equal(s.result?.kind,'escape','out by the flap');assert.equal(s.result.base,4*150,'room 1 score is exactly the fish: '+s.result.base);assert.equal(s.result.bonus||0,0,'room 1: no sweep or time bonus');
   assert.doesNotMatch(g.test.recap(),/时间奖励|time bonus/i,'room 1 card names no time bonus: '+g.test.recap())}
  else{assert.equal(s.result?.kind,'escape','room 2: scenario: out by the flap');assert.ok(s.items.every(i=>i.state==='broken')&&s.result.bonus>0,'room 2: a full sweep still pays the time bonus (scenario check): '+JSON.stringify({bonus:s.result.bonus,time:s.time,limit:g.test.cfg.time,shelf:s.items.filter(i=>i.state!=='broken').length,fish:s.fish.filter(f=>!f.taken).length,q:s.queue.length,guard:s.guard&&s.guard.taken}))}}
});

const bad=results.filter(r=>r[0]!=='ok');
for(const r of results)console.log((r[0]==='ok'?'  ok   ':'  FAIL ')+r[1]+(r[2]?'\n       '+r[2]:''));
if(bad.length){console.error(`\n${bad.length} of ${results.length} Pawsibly tap checks failed`);process.exit(1)}
console.log(`\nAll ${results.length} Pawsibly tap-to-move checks passed`);
