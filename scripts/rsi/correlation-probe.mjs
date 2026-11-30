/* scripts/rsi/correlation-probe.mjs — the gate before any further AI / judge work.
 *
 * Owner 2026-11-29 (after 11-way subagent debate converged on "measure before you rewrite"):
 * before touching framework / judge / kitRangeBand, prove whether the RSI MOBA judge even
 * correlates with the owner-visible ship gate (scripts/check-cat-bond-combat-matrix.mjs).
 *
 *   Spearman ρ > 0.7 → judge is a faithful proxy. Kill the judge-redesign thread.
 *   Spearman ρ < 0.4 → judge is a different game. Replace RSI reward with matrix score.
 *   0.4 ≤ ρ ≤ 0.7   → noisy proxy; findings only; owner decides.
 *
 * For each top-ranked archive elite + agent-candidate:
 *   judgeScore   = stored MOBA judge score from rsi-archive.json
 *   matrixScore  = synthesized from simCell on 8 kinds × 1 build × 1 seed with the
 *                  elite's bandBody installed as kitRangeBand override, then aggregated
 *                  as (inEnv/100 × 0.5 + acts/100 × 0.2 + dmg_normalized × 0.3).
 *
 * Findings-only: writes scripts/rsi/correlation-probe-report.json + a log line to
 * playtest-log.md. No shipped-code edits. No commit. */
import fs from 'node:fs';
import vm from 'node:vm';

const DIR = 'public/cat-bond/';
const ORDER = ['vfx','catart','data','running-cats','skills','growth','state','raising','painted-regions','world','worldmap','traits','battle','battle-draw','ui','game','main'];

// Minimal DOM / sandbox — copied from scripts/check-cat-bond-combat-matrix.mjs so this probe
// drives the same engine the ship gate drives.
const listeners = {};
const nodes = new Map();
const nop = () => {};
function classList() { const s = new Set(); return { add:c=>s.add(c), remove:c=>s.delete(c), toggle:(c,on)=>{on?s.add(c):s.delete(c);}, contains:c=>s.has(c) }; }
const canvasCtx = new Proxy({ createLinearGradient:()=>({addColorStop:nop}), createRadialGradient:()=>({addColorStop:nop}), getImageData:()=>({data:[]}), measureText:()=>({width:10}) }, { get(o,k){return k in o?o[k]:nop;}, set(){return true;} });
function makeEl(id){
  const el={ id,tagName:'DIV',nodeName:'DIV',nodeType:1,style:{setProperty:nop},dataset:{},
    classList:classList(),children:[],childNodes:[],attributes:{},parentNode:null,_text:'',_html:'',
    get textContent(){return this._text;},set textContent(v){this._text=String(v);},
    get innerHTML(){return this._html;},set innerHTML(v){this._html=String(v);this.children=[];},
    appendChild(c){this.children.push(c);this.childNodes.push(c);if(c&&typeof c==='object')c.parentNode=this;return c;},
    removeChild:nop,remove:nop,insertBefore:(c)=>c,prepend:nop,
    replaceChildren(){this.children=[];this.childNodes=[];},
    setAttribute(k,v){this.attributes[k]=String(v);},getAttribute(k){return this.attributes[k]??null;},
    hasAttribute(k){return k in this.attributes;},removeAttribute(k){delete this.attributes[k];},
    addEventListener(t,cb){listeners[id+':'+t]=cb;},removeEventListener:nop,
    getContext:()=>canvasCtx,getBoundingClientRect:()=>({left:0,top:0,width:1000,height:700}),
    querySelector:(sel)=>(/canvas/i.test(sel)?makeEl('qs-canvas'):makeEl('qs-'+sel)),
    querySelectorAll:()=>[],closest:()=>null,focus:nop,
    onclick:null,click(){if(typeof this.onclick==='function')this.onclick({target:this,preventDefault:nop,stopPropagation:nop});},
    width:1000,height:700 };
  return el;
}
const document={ readyState:'complete',documentElement:makeEl('html'),body:makeEl('body'),title:'Cat Bond',
  getElementById(id){if(!nodes.has(id))nodes.set(id,makeEl(id));return nodes.get(id);},
  querySelector(sel){const m=/#([\w-]+)\s*$/.exec(sel||'');return m?this.getElementById(m[1]):null;},
  querySelectorAll(){return [];},
  createElement(tag){const e=makeEl('new-'+tag);e.tagName=String(tag).toUpperCase();return e;},
  createTextNode(t){return {nodeType:3,nodeValue:String(t),parentNode:null};},
  addEventListener(t,cb){listeners['doc:'+t]=cb;},removeEventListener:nop,
  createTreeWalker(root){const out=[];(function visit(n){for(const c of (n.childNodes||[])){out.push(c);visit(c);}})(root);let i=-1;return {nextNode(){i++;return i<out.length?out[i]:null;}};},
};
const rafQueue=[];
const windowObj={ document, addEventListener(t,cb){listeners['win:'+t]=cb;}, removeEventListener:nop,
  dispatchEvent:()=>true, arcadeMetric:nop,
  devicePixelRatio:1, location:{pathname:'/cat-bond/',search:'',href:'https://x/cat-bond/'},
  navigator:{language:'en',userAgent:'node'},
  requestAnimationFrame(fn){rafQueue.push(fn);return rafQueue.length;}, cancelAnimationFrame:nop,
  setTimeout:(fn)=>{try{fn();}catch(e){}return 1;}, clearTimeout:nop, setInterval:()=>1, clearInterval:nop,
  CanvasRenderingContext2D:function(){},
  Image:function(){return {width:0,height:0,set src(v){},get src(){return '';},onload:null,onerror:null};},
  MutationObserver:function(){return {observe:nop,disconnect:nop};},
  NodeFilter:{SHOW_TEXT:4,SHOW_ELEMENT:1}, MorrowwishI18n:{get:()=>'en'},
  localStorage:(()=>{const m={};return {getItem:k=>(k in m?m[k]:null),setItem:(k,v)=>{m[k]=String(v);},removeItem:k=>{delete m[k];},clear:()=>{for(const k in m)delete m[k];}};})(),
  performance:{now:()=>1000}, console,
};
windowObj.CanvasRenderingContext2D.prototype={};
const sandbox={ document,console,Math,Date,JSON,Object,Array,String,Number,Boolean,Set,Map,WeakMap,Symbol,isNaN,isFinite,parseInt,parseFloat,
  requestAnimationFrame:windowObj.requestAnimationFrame, cancelAnimationFrame:nop,
  setTimeout:windowObj.setTimeout, clearTimeout:nop, setInterval:()=>1, clearInterval:nop,
  localStorage:windowObj.localStorage, navigator:windowObj.navigator, location:windowObj.location,
  performance:windowObj.performance, CanvasRenderingContext2D:windowObj.CanvasRenderingContext2D,
  MutationObserver:windowObj.MutationObserver, NodeFilter:windowObj.NodeFilter, Image:windowObj.Image,
};
vm.createContext(sandbox);
windowObj.window=windowObj;
const winProxy=new Proxy(windowObj,{
  set(t,k,v){t[k]=v;try{sandbox[k]=v;}catch(e){}return true;},
  get(t,k){return k in t?t[k]:sandbox[k];},
  has(t,k){return (k in t)||(k in sandbox);},
});
sandbox.window=winProxy; windowObj.window=winProxy;
for(const name of ORDER){
  const src=fs.readFileSync(DIR+'js/'+name+'.js','utf8');
  vm.runInContext(src,sandbox,{filename:name+'.js'});
}
const duoSrc=fs.readFileSync(DIR+'js/cat-relationships.js','utf8');
vm.runInContext(duoSrc,sandbox,{filename:'cat-relationships.js'});
const boot=listeners['win:DOMContentLoaded'];
if(typeof boot!=='function')throw new Error('main.js did not register DOMContentLoaded');
boot();
const game=sandbox.window.__game, State=sandbox.window.State, GameData=sandbox.window.GameData;
game.start();

// Mirror the KINDS / ENVELOPE / floors from check-cat-bond-combat-matrix.mjs (do not drift).
const KINDS={
  melee:{q:{kind:'melee',power:1.2}},
  ranged:{q:{kind:'projectile',power:1.0}},
  dash:{q:{kind:'dash',power:1.4}},
  pounce:{q:{kind:'pounce',power:1.3}},
  leap:{q:{kind:'leap',power:1.4}},
  beam:{q:{kind:'beam',power:0.9,reach:300,channel:1.2}},
  hybrid:{q:{kind:'melee',power:1.2},e:{kind:'projectile',power:1.0}},
};
const ENVELOPE={ melee:[20,185],dash:[20,200],pounce:[20,200],hybrid:[20,200],
  leap:[20,245],ranged:[20,250],beam:[20,250] };
// Normalize dmg per-kind by matrix's DMG_FLOOR (healthy pass ≈ 1.0, broken ≈ 0).
const DMG_PIVOT={ melee:4000,ranged:5000,dash:1500,pounce:1400,leap:1600,beam:3500,hybrid:2200 };

// Build a band function from a candidate.bandBody string, matching propose-worker.mjs:92-113
// (same safeThis / fallback shape). Returns null if unparseable.
function bandFromBody(bodySrc){
  try{
    return new Function('f',
      `"use strict";
       var rawFn = ${bodySrc};
       if (typeof rawFn !== 'function') return { min:80,max:140,rush:85,role:'bruiser',hp:1 };
       var b = this;
       // Owner 2026-11-29 第1刀: match propose-worker safeThis — expose cast-lock/windup state.
       var es = Array.isArray(b&&b.enemies) ? b.enemies.map(function(e){return Object.freeze({alive:!!(e&&e.alive),hp:+(e&&e.hp)||0,maxhp:+(e&&e.maxhp)||1,role:e&&e.role,species:e&&e.species,telegraph:+(e&&e.telegraph)||0,telegraphKind:(e&&e.telegraphKind)||null,_beamRoot:+(e&&e._beamRoot)||0,_castSlow:+(e&&e._castSlow)||0,rotReady:+(e&&e.rotReady)||0,_castT:+(e&&e._castT)||0,_lastCastT:+(e&&e._lastCastT)||0});}) : [];
       var tm = Array.isArray(b&&b.team) ? b.team.map(function(m){return Object.freeze({alive:!!(m&&m.alive),hp:+(m&&m.hp)||0,maxhp:+(m&&m.maxhp)||1,_castRoot:+(m&&m._castRoot)||0,_beamRoot:+(m&&m._beamRoot)||0,_leapT:+(m&&m._leapT)||0});}) : [];
       var safeThis = Object.freeze({enemies:Object.freeze(es),team:Object.freeze(tm),t:+(b&&b.t)||0,_stomp:+(b&&b._stomp)||0,_closing:+(b&&b._closing)||0,aiReact:+(b&&b.aiReact)||1,aiP:Object.freeze(Object.assign({},(b&&b.aiP)||{}))});
       return rawFn.call(safeThis, f);`);
  }catch(_){ return null; }
}

function simCell(kind, build, seed, bandOverride){
  const starter=Object.assign(State.makeCat('tangyuan',{affinity:60}),{level:16,buildType:build,stats:{pow:70,agi:80,vit:110,cha:60}});
  const b=new sandbox.window.Battle.CaptureBattle(game,[starter],GameData.speciesById('doudou'),{seed});
  b.coach=null; b.autoMode=true;
  const f=b.me(), kit=KINDS[kind];
  f.qSkill=kit.q?{id:'simq',name:'q',element:'fire',...kit.q}:null;
  f.eSkill=kit.e?{id:'sime',name:'e',element:'fire',...kit.e}:null;
  f.basicSkill=null;
  for(let k=1;k<b.enemies.length;k++)b.enemies[k].alive=false;
  const e=b.enemies[0];
  const ex=f.x+300, ey=f.y;
  e.x=ex; e.y=ey; e.maxhp=e.hp=100000;
  e.rotation=[]; e.rotReady=Infinity;
  f.dodgeCd=Infinity;
  // Install the candidate's band for THIS battle only — pass b as `this` so bandBody can read
  // b._closing / b.enemies. Wrap to call the compiled band with (f) + this=b.
  if(bandOverride){
    const compiled=bandOverride;
    b.kitRangeBand=function(fArg){ try{ return compiled.call(this, fArg); }catch(_){ return {min:80,max:140,rush:85,role:'bruiser',hp:1}; } };
  }
  const hp0=e.hp, [lo,hi]=ENVELOPE[kind];
  let frames=0,inEnv=0,acts=0,prevHp=e.hp;
  const SIMFRAMES=Math.round(720*0.8/((b.tempoScale)||0.8));
  for(let i=0;i<SIMFRAMES;i++){
    b.update(0.016);
    e.x=ex; e.y=ey; if(e.vx!=null)e.vx=0; if(e.vy!=null)e.vy=0;
    f.dodgeCd=Infinity;
    frames++;
    const d=Math.hypot(e.x-f.x, e.y-f.y);
    if(d>=lo && d<=hi) inEnv++;
    const dealt=prevHp-e.hp; prevHp=e.hp;
    if(dealt>0 || (b.projectiles||[]).some(p=>p.owner==='me')) acts++;
  }
  return { inEnv:100*inEnv/frames, acts:100*acts/frames, dmg:hp0-e.hp };
}

// Aggregate matrix signals over all 7 KINDS at (build='fighter', seed=42). Same blend as the
// matrix's effective pass criterion: envelope hold is the primary signal, acts gates
// "does it attack", damage prevents stand-and-stare. All three normalized 0..1 and weighted.
function matrixScoreFor(bandOverride){
  const kinds=Object.keys(KINDS);
  let sInEnv=0,sActs=0,sDmg=0,n=0;
  for(const kind of kinds){
    const r=simCell(kind,'fighter',42,bandOverride);
    sInEnv += r.inEnv/100;
    sActs  += Math.min(1, r.acts/40);        // 40% acts floor = healthy
    sDmg   += Math.min(1, r.dmg/DMG_PIVOT[kind]);
    n++;
  }
  const inEnv=sInEnv/n, acts=sActs/n, dmg=sDmg/n;
  // Blend favors envelope (ground-truth positioning the matrix was built to check).
  return { score: 0.50*inEnv + 0.20*acts + 0.30*dmg, parts:{inEnv,acts,dmg} };
}

// Spearman ρ via pandas-free rank correlation.
function spearman(xs, ys){
  function ranks(arr){
    const sorted=arr.map((v,i)=>({v,i})).sort((a,b)=>a.v-b.v);
    const r=new Array(arr.length);
    for(let i=0;i<sorted.length;){
      let j=i; while(j<sorted.length && sorted[j].v===sorted[i].v) j++;
      const avg=(i+j-1)/2 + 1;
      for(let k=i;k<j;k++) r[sorted[k].i]=avg;
      i=j;
    }
    return r;
  }
  const rx=ranks(xs), ry=ranks(ys), n=xs.length;
  let dsq=0;
  for(let i=0;i<n;i++){ const d=rx[i]-ry[i]; dsq += d*d; }
  return 1 - (6*dsq)/(n*(n*n-1));
}

// ---- gather candidates ----
const candidates=[];
const archive=JSON.parse(fs.readFileSync('scripts/rsi/rsi-archive.json','utf8'));
for(const e of (archive.elites||[])){
  const bb=e.candidate?.bandBody;
  if(!bb) continue;
  candidates.push({ id:e.label, judgeScore:e.score, bandBody:bb, source:'archive' });
}
const agentFile=JSON.parse(fs.readFileSync('scripts/rsi/agent-candidates.json','utf8'));
for(const c of (agentFile.candidates||[])){
  const id='agent:'+c.id;
  if(candidates.some(x=>x.id===id)) continue;   // dedupe with archive
  candidates.push({ id, judgeScore:null, bandBody:c.bandBody, source:'agent-pool' });
}
// Baseline: no band override at all (shipped kitRangeBand).
candidates.push({ id:'(shipped-baseline)', judgeScore:null, bandBody:null, source:'baseline' });

console.log(`# Candidates: ${candidates.length}`);
const rows=[];
for(const c of candidates){
  const band=c.bandBody ? bandFromBody(c.bandBody) : null;
  const t0=Date.now();
  const r=matrixScoreFor(band);
  const ms=Date.now()-t0;
  console.log(`  ${c.id.padEnd(50)} matrix=${r.score.toFixed(3)}  [inEnv=${r.parts.inEnv.toFixed(2)} acts=${r.parts.acts.toFixed(2)} dmg=${r.parts.dmg.toFixed(2)}]  (${ms}ms)`);
  rows.push({ id:c.id, source:c.source, judgeScore:c.judgeScore, matrixScore:r.score, parts:r.parts });
}

// Correlate only rows that have a stored judge score (archive elites).
const paired=rows.filter(r=>Number.isFinite(r.judgeScore));
const rho = paired.length>=4
  ? spearman(paired.map(r=>r.judgeScore), paired.map(r=>r.matrixScore))
  : null;

const verdict = rho==null ? 'INSUFFICIENT_DATA'
  : rho>0.7 ? 'JUDGE_FAITHFUL'
  : rho<0.4 ? 'JUDGE_UNFAITHFUL_REPLACE_WITH_MATRIX'
  : 'NOISY_PROXY_OWNER_DECIDES';

const report = { stamp:new Date().toISOString(), rho, verdict, pairedN:paired.length, rows };
fs.writeFileSync('scripts/rsi/correlation-probe-report.json', JSON.stringify(report,null,2));

console.log(`\n## Spearman ρ(judge, matrix) = ${rho==null?'n/a':rho.toFixed(3)}  (n=${paired.length})`);
console.log(`## VERDICT: ${verdict}`);
console.log(`## Report: scripts/rsi/correlation-probe-report.json`);
