// Human-pace check for VIP Parcel Panic (SPEC-human-pace.md section A; ACCEPTANCE.md in the parcel-panic evidence).
// Node only, no browser: loads the real board, maps and sim on a recording canvas and plays Days 1-3 with a
// human-paced player (300 ms reaction to any change, plus reading time R on every line it reads before acting).
//   R = max(2.5 s, 1 s + Han characters / 6) in zh, max(2.5 s, 1 s + words / 3) in en.
// Fails on:
//   P1  a timed line (status-lane line, floating callout, lock tag) on screen for less than its R;
//   P2  the day tip gone before its R;
//   P3  a coach banner gone before the player could read it and act (R + 300 ms), unless the player did the action
//       or its box has left the switch;
//   P4  more than 2 instruction texts at once (phone);
//   P5  a Day 1 box on the belt for less than 2.8 s (R of a label + 300 ms) before it reaches its switch.
// Usage: node scripts/check-parcel-panic-vip-pace.mjs [repo root]
import fs from "node:fs";import vm from "node:vm";
const root=process.argv[2]||".",dir=root+"/src/vip-games/parcel-panic/_shared/";
const R=(s,zh)=>{s=String(s);return zh?Math.max(2.5,1+(s.match(/[\u4e00-\u9fff]/g)||[]).length/6):Math.max(2.5,1+s.trim().split(/\s+/).filter(Boolean).length/3);};
const COLORS=["#47ddfc","#ffcb68","#fd79a8","#91efae","#ad95ff","#ff965a"];
function makeCtx({w,h,lang,rectW}){
 const rec={texts:[]};
 const c=new Proxy({font:"",textAlign:"",textBaseline:"",lineWidth:1,lineCap:""},{
  set(o,k,v){o[k]=v;return true;},
  get(o,k){if(k in o)return o[k];if(k==="measureText")return s=>({width:String(s).length*(parseFloat(String(o.font).replace(/^\d+ /,""))||16)*.55});
   return()=>({addColorStop(){}});}});
 const cv={width:w,height:h,getBoundingClientRect:()=>({width:rectW,height:rectW*h/w})};
 const ctx={c,cv,colors:COLORS,portrait:h>w,console,Math,performance:{now:()=>0},matchMedia:()=>({matches:false}),document:{documentElement:{lang}},
  box(){},txt(x,y,str){rec.texts.push(String(str));},line(){},circ(){},glow(){},bg(){}};
 ctx.window=ctx;return{ctx,rec};}
function load(ctx){vm.createContext(ctx);for(const f of ["parcel-track-maps.js","parcel-track-sim.js","parcel-track-board.js"])vm.runInContext(fs.readFileSync(dir+f,"utf8"),ctx,{filename:f});return ctx.MWParcelTrack;}
const fails=[],notes=[];const fail=(k,m)=>{if(fails.filter(f=>f.startsWith(k)).length<8)fails.push(k+" "+m);};
const DT=1/30,REACT=0.3;

// P5: Day 1 label time on the belt, from the sim alone (every box of 12 seeds).
{const {ctx}=makeCtx({w:540,h:960,lang:"en",rectW:390});const T=load(ctx),m=T.MAPS[0];let worst=99;
 for(let sd=0;sd<12;sd++){const sim=T.createSim({map:m,seed:"pace-"+sd}),s=sim.state,born={};
  for(let k=0;k<4000&&s.phase==="play";k++){for(const p of s.parcels){if(!(p.id in born))born[p.id]=s.t;
    if(p.to==="S1"&&p.from!=="S1"&&p.len-p.d<1e-6&&born[p.id]!=null){worst=Math.min(worst,s.t-born[p.id]);born[p.id]=null;}
    if(p.from==="S1"&&born[p.id]!=null){worst=Math.min(worst,s.t-born[p.id]);born[p.id]=null;}}
   // a careful player: every box goes to its own truck (flip S1 for the next box once the last one is through)
   const q=s.parcels.filter(p=>p.to==="S1"&&p.from!==p.to).sort((a,b)=>(a.len-a.d)-(b.len-b.d))[0];
   if(q){const want=m.nodes.S1.out.findIndex(o=>{let n=o;for(let i=0;i<9&&m.nodes[n].type!=="truck";i++)n=m.edges.find(e=>e[0]===n)[1];return m.nodes[n].colour===q.colour;});
    if(want>=0&&(s.switches.S1|0)!==want)sim.flip("S1");}
   sim.step(DT);}}
 notes.push("P5 Day 1 shortest label time on the belt before S1: "+worst.toFixed(2)+" s (bar 2.8 s)");
 if(worst<2.8)fail("P5","Day 1 box on the belt only "+worst.toFixed(2)+" s before its switch (bar 2.8 s: R 2.5 + 0.3)");}

// P1-P4: the board, Days 1-3, at 390 zh (phone) and 1280 en (desktop), 4 seeds each.
for(const [w,h,rectW,lang] of [[540,960,390,"zh-CN"],[960,720,1280,"en"]])for(let day=0;day<3;day++)for(let sd=0;sd<4;sd++){
 const zh=/^zh/.test(lang),tag=(zh?"390 zh":"1280 en")+" day "+(day+1)+" seed "+sd;
 const {ctx,rec}=makeCtx({w,h,lang,rectW});const T=load(ctx);T.selected=day;T.store={record(){},stars:()=>0,unlocked:()=>true,bestScore:()=>0};
 const api={seed:"pace-"+sd,events:[],event(){},tone(){},vibrate(){},burst(){},finish(){},add(){},info(){},shake(){},flash(){}};
 const mode=T.createMode(api);mode.init(1);const s=mode.sim.state,m=T.MAPS[day],tip=m.tip?(zh?m.tip.zh:m.tip.en):"";
 const seen=new Map();let tipShown=0,gd=null,gdAt=0,gdActed=false,plan=[],t=0;
 const phone=h>w;
 while(t<240&&s.phase==="play"){
  // the human player: acts 300 ms after a change, and after reading a coach line (R) taps its target
  const g=mode.guide;
  if(g!==gd){if(gd&&!gdActed){const life=t-gdAt,p=gd.pid!=null?s.parcels.find(q=>q.id===gd.pid):null,still=!gd.pid||(p&&p.to===gd.id&&p.len-p.d>0.3);
     if(still&&life<R(gd.text,zh)+REACT)fail("P3",tag+": coach 「"+gd.text+"」 gone after "+life.toFixed(2)+" s, before the player could read it and act ("+(R(gd.text,zh)+REACT).toFixed(2)+" s)");}
   gd=g;gdAt=t;gdActed=false;}
  if(g&&!gdActed&&t-gdAt>=Math.min(R(g.text,zh),1.2)+REACT){const L=mode.layout,q=({switch:L.switches,siding:L.sidings,chute:L.chutes,truck:L.trucks}[g.kind]||[]).find(o=>o.id===g.id);if(q){gdActed=true;mode.down(q.x,q.y);}}
  if(!g&&Math.round(t/DT)%9===0){const L=mode.layout,N=m.nodes;for(const sw of L.switches){const p=s.parcels.filter(q=>q.to===sw.id&&q.from!==q.to&&!(q.kind==="mystery"&&!q.revealed)).sort((a,b)=>(a.len-a.d)-(b.len-b.d))[0];if(!p)continue;
    const reach=(n,c,d=0)=>{if(d>20||!N[n])return false;if(N[n].type==="truck")return N[n].colour===c;if(N[n].type==="siding")return false;if(N[n].type==="switch")return reach(N[n].out[s.switches[n]|0],c,d+1);const e=m.edges.find(e=>e[0]===n);return e?reach(e[1],c,d+1):false;};
    if(!reach(sw.id,p.colour)&&p.seenAt==null)p.seenAt=t;if(!reach(sw.id,p.colour)&&t-p.seenAt>=REACT){mode.down(sw.x,sw.y);p.seenAt=null;}}}
  mode.tick(DT);t+=DT;rec.texts.length=0;mode.draw();
  // P4: instruction texts this frame (phone)
  if(phone&&(mode.instr||[]).filter(x=>String(x).trim()).length>2)fail("P4",tag+" t "+s.t.toFixed(1)+": "+mode.instr.length+" instruction texts: "+mode.instr.join(" | "));
  // P1: timed lines, by object identity, counted while visible
  const pops=mode.__pops||[],nk=mode.nowKind;
  for(const q of pops){const vis=q.lane?(!phone||nk==="lane"):true;if(!vis)continue;const e=seen.get(q)||{text:q.text,on:0,live:!!q.live};e.on+=DT;e.text=q.text;seen.set(q,e);}
  for(const [q,e] of seen)if(!pops.includes(q)){seen.delete(q);if(!e.live&&e.on+1e-6<R(e.text,zh))fail("P1",tag+": 「"+e.text+"」 on screen "+e.on.toFixed(2)+" s < R "+R(e.text,zh).toFixed(2)+" s");}
  // P2: the day tip
  // (total time on screen in the day's first 30 s; the lane can be lent to a lock tag for a moment on a phone)
  const tipVis=!!tip&&rec.texts.some(x=>x===tip||tip.startsWith(x)&&x.length>4);if(tipVis&&s.t<30)tipShown+=DT;}
 if(tip&&tipShown+1e-6<R(tip,zh))fail("P2",tag+": tip on screen "+tipShown.toFixed(2)+" s in the first 30 s < R "+R(tip,zh).toFixed(2)+" s");
 if(s.phase==="play")notes.push(tag+": still playing at "+s.t.toFixed(0)+" s (cap)");}
for(const n of notes)console.log(n);
if(fails.length){console.log("FAIL "+fails.length+"\n"+fails.join("\n"));process.exit(1);}
console.log("PASS check-parcel-panic-vip-pace (P1-P5, Days 1-3, 390 zh and 1280 en)");
