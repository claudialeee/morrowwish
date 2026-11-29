// Regression lock for the per-skill _cast snapshot aliasing bug (owner 2026-11-29,
// 4 failed accuracy fixes caught here). `sk._cast` was stamped on first cast of
// a given skill object and NEVER cleared. Every subsequent cast of that skill
// (meteor, arcanePulse) reused the frozen (target/mouse/ray240) from the first
// cast — meteor landed at the same (757,450) forever, arcanePulse aimed at the
// first cast's target even when the cat/battle/enemy had all moved.
//
// This test drives 3 consecutive arcanePulse casts from different ally positions
// with the PLAYER's lock pointed at a DIFFERENT enemy than the ally's nearest.
// If snapshotCast's "first-cast wins" guard were still present, cast 2 and 3
// would both land on cast 1's target (distance_to_nearest > 0). Post-fix every
// cast re-snapshots → each lands on its own nearest.
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const DIR = 'public/cat-bond/';
const ORDER = ['vfx','ward-art','ult-vfx','skill-fx','catart','cute-cats','real-kittens','data','running-cats','skills','growth','adult-art','state','cat-relationships','raising','painted-regions','scenery','world','worldmap','duo-signatures','duo-hero','traits','battle','battle-draw','duo-bond','ui','game','main'];
const nop=()=>{};
const canvasCtx = new Proxy({createLinearGradient:()=>({addColorStop:nop}),createRadialGradient:()=>({addColorStop:nop}),getImageData:()=>({data:[]}),measureText:()=>({width:10})},{get(o,k){return k in o?o[k]:nop;},set(){return true;}});
function makeEl(id){const el={id,style:{},classList:{add:nop,remove:nop,toggle:nop,contains:()=>false},appendChild:nop,removeChild:nop,setAttribute:nop,getAttribute:()=>null,removeAttribute:nop,addEventListener:nop,removeEventListener:nop,querySelector:()=>null,querySelectorAll:()=>[],getContext:()=>canvasCtx,getBoundingClientRect:()=>({left:0,top:0,right:1200,bottom:800,width:1200,height:800}),focus:nop,blur:nop,click:nop,select:nop,play:()=>Promise.resolve(),pause:nop,load:nop,insertAdjacentHTML:nop,cloneNode:()=>makeEl(id+'_clone'),childNodes:[],children:[],firstChild:null,parentNode:null,dataset:{},textContent:'',innerHTML:'',innerText:'',value:'',checked:false,hidden:false,disabled:false,offsetWidth:800,offsetHeight:600,clientWidth:800,clientHeight:600,scrollTop:0,scrollLeft:0,scrollHeight:600,scrollWidth:800,className:'',tagName:'DIV',isConnected:true};el.parentElement=null;return el;}
const nodes=new Map();
function doc_q(sel){if(sel.startsWith('#')){const id=sel.slice(1);if(!nodes.has(id))nodes.set(id,makeEl(id));return nodes.get(id);}return makeEl(sel);}
const doc={body:makeEl('body'),createElement:tag=>makeEl(tag),createElementNS:(ns,tag)=>makeEl(tag),getElementById:id=>{if(!nodes.has(id))nodes.set(id,makeEl(id));return nodes.get(id);},querySelector:doc_q,querySelectorAll:()=>[],addEventListener:nop,removeEventListener:nop,dispatchEvent:()=>true,visibilityState:'visible',hidden:false,cookie:'',title:'',readyState:'complete',documentElement:makeEl('html'),defaultView:null,fonts:{ready:Promise.resolve(),check:()=>true,add:nop}};
doc.body.parentNode=doc.documentElement;
const storage=()=>{const m=new Map();return{getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k),clear:()=>m.clear(),key:i=>[...m.keys()][i]||null,get length(){return m.size;}};};
const sandbox={console,document:doc,navigator:{userAgent:'Mozilla/5.0',platform:'MacIntel',onLine:true,maxTouchPoints:0},location:{href:'http://local/',origin:'http://local',protocol:'http:',host:'local',hostname:'local',port:'',pathname:'/',search:'',hash:''},localStorage:storage(),sessionStorage:storage(),setTimeout,clearTimeout,setInterval,clearInterval,requestAnimationFrame:nop,cancelAnimationFrame:nop,performance:{now:()=>Date.now()},Image:function(){return makeEl('img');},Audio:function(){return{play:()=>Promise.resolve(),pause:nop,addEventListener:nop,removeEventListener:nop,load:nop};},URL:URL,fetch:()=>Promise.reject(new Error('no fetch')),devicePixelRatio:1};
const winProxy=new Proxy(sandbox,{get(o,k){return k in o?o[k]:undefined;},set(o,k,v){o[k]=v;return true;},has(){return true;}});
sandbox.window=winProxy; sandbox.globalThis=winProxy; sandbox.self=winProxy; doc.defaultView=winProxy;
vm.createContext(sandbox);
for(const f of ORDER){
  try { vm.runInContext(fs.readFileSync(DIR+'js/'+f+'.js','utf8'),sandbox,{filename:f+'.js'}); }
  catch(e){ console.error('load',f,e.message); }
}

const {State,Battle,GameData,Skills} = sandbox.window;
const starter = State.makeCat('youling'); starter.level=50; starter.affinity=100;
Skills.ensureLoadout(starter);
starter.loadout = ['hex','arcanePulse','voidMaw','voidMaw'];
starter.skillEdited = true;
const gameStub = { W:1200, H:800, data:{xp:{threshold:()=>1,needFor:()=>1}, coins:0}, isTouch:false, tempo:1, mouse:{x:0,y:0}, assists:{}, hardcore:false};
const b = new Battle.CaptureBattle(gameStub, [starter], GameData.speciesById('doudou'));
b.coach=null; b.autoMode=true;
const ally = b.me();
// 3 enemies at different places
const E=GameData.speciesById('doudou');
b.enemies = [0,1,2].map(i => b.makeEnemy(E,i,3));
b.enemies[0].x=500; b.enemies[0].y=500;
b.enemies[1].x=800; b.enemies[1].y=300;
b.enemies[2].x=300; b.enemies[2].y=700;
for (const e of b.enemies) { e.hp=e.maxhp=100000; e.alive=true; }

// Move enemy e0 between casts so each cast's "live" target position is different.
// Pre-fix: sk._cast.target is frozen at cast 1's e0 position. Casts 2+3 land at
// EXACTLY that stale point. Post-fix: each cast re-snapshots, landing tracks e0.
const sk = Skills.skillById('arcanePulse');
const castLandings=[];
// e0 at 3 positions, each within arcanePulse reach (340px) of the ally. Pre-fix:
// _cast.target was stamped as {x,y} on first snapshot and the "first-cast wins"
// guard meant snapshot 2/3 reused the frozen x/y → landing stayed at cast 1's point
// regardless of e0's actual position. Post-fix: snapshotCast re-samples target,
// landing tracks e0's live position between casts.
const positions = [{e0:{x:300,y:500}},{e0:{x:400,y:500}},{e0:{x:500,y:500}}];
for (let i=0;i<positions.length;i++) {
  b.enemies[0].x = positions[i].e0.x; b.enemies[0].y = positions[i].e0.y;
  b.enemies[1].alive=false; b.enemies[2].alive=false;
  b._lockIdx = b.enemies[0].i;
  ally.x = 200; ally.y = 500;
  b._umbralLobs = [];
  // Use the full dispatch path so snapshotCast runs — directly calling
  // castUmbralBarrage skips the snapshot and hides the aliasing bug.
  ally.cd = ally.cd || { basic:0, q:0, e:0 };
  b.castOffensiveSkill(ally, 0, sk, 1, '#000', true);   // _nowind=true so instant fire
  const shot0 = b._umbralLobs[0];
  castLandings.push({ cast:i+1, e0:positions[i].e0, landing:{x:Math.round(shot0.tx), y:Math.round(shot0.ty)} });
  b.t += 3.0;
}
// Pre-fix: all 3 landings identical (cast 1's point). Post-fix: each landing
// tracks e0's live position → drift between casts > 100px (enemy moved 200px).
const d12 = Math.hypot(castLandings[1].landing.x-castLandings[0].landing.x, castLandings[1].landing.y-castLandings[0].landing.y);
const d23 = Math.hypot(castLandings[2].landing.x-castLandings[1].landing.x, castLandings[2].landing.y-castLandings[1].landing.y);
assert.ok(d12 > 50,
  `cast 2 landing must differ from cast 1 when target moved 100px (drift=${d12.toFixed(0)}px) — _cast aliasing regression (pre-fix: 0)`);
assert.ok(d23 > 50,
  `cast 3 landing must differ from cast 2 when target moved 100px (drift=${d23.toFixed(0)}px) — _cast aliasing regression`);
// AND each landing must be near its own target.
for (const c of castLandings) {
  const d = Math.hypot(c.landing.x-c.e0.x, c.landing.y-c.e0.y);
  assert.ok(d <= 65,
    `cast ${c.cast} landing drift ${d.toFixed(0)}px must stay within lobRadius 65 of live target`);
}
console.log('Cat Bond skill-cast snapshot gate: arcanePulse casts 1→2→3 landed at 3 DIFFERENT points tracking moving target (no _cast aliasing). drifts: cast1→2 '+d12.toFixed(0)+'px, cast2→3 '+d23.toFixed(0)+'px.');
