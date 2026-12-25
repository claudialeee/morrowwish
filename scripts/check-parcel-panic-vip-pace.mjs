// Human-pace check for VIP Parcel Panic (SPEC-human-pace.md v2, sections A and C; ACCEPTANCE.md in the parcel-panic
// evidence). Node only, no browser: loads the real board, maps and sim on a recording canvas and plays every day
// (Days 1-8, the daily route, Overtime) with a human-paced player: 600 ms reaction to any change (C3), and reading
// time R on every coach line before it acts on it.
//   R = max(2.5 s, 1 s + Han characters / 6) in zh, max(2.5 s, 1 s + words / 3) in en.
// Fails on:
//   P1  a timed line (status-lane line, floating callout) on screen for less than its R (A3). The lock tag is not timed:
//       it shows while its box is on the switch (the decision it is about), C1;
//   P2  the day tip (the day's sorting rule) on screen for less than its R; or, before the first box has reached a
//       truck, the lane empty for more than 0.7 s once the tip has shown (the tip lends the lane to newer lines and comes
//       back, so it is never gone; A3, C1);
//   P3  a coach banner gone before the player could read it and act (R + 600 ms), unless the player did the action or
//       its box has gone by (A3, C1);
//   P4  more than 2 instruction texts at once on a phone (A6);
//   P5  a Day 1 box readable for less than 3.1 s (R of its label 2.5 s + 600 ms) before its switch (PA ask, C2, C3);
//   P6  on any other day, a box readable (on the belt, or from SCAN for a ? box) less than 1 s before the first switch
//       it must be sorted at (C2);
//   P7  the 600 ms player does not finish Day 1 (C3);
//   P8  the Day 1 NEXT NOW coach never shows (onboarding must survive the slower belt, A7);
//   P9  a lane line hidden on a phone before its R while it still has life (a split showing is a short showing, A3);
//   P11 the result card opening over a lane line that has not had its R (A3);
//   P10 the result card's click guard does not drop a press in its first 0.5 s (A2; source check of upgrade.js).
// Prints the distinct lines seen per text path (C5 coverage).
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
const fails=[],notes=[],cover={};const fail=(k,m)=>{if(fails.filter(f=>f.startsWith(k+" ")).length<8)fails.push(k+" "+m);};
const DT=1/30,REACT=0.6,ONLY1=process.env.PACE_DAY1==="1",ONE=process.env.PACE_DAY?+process.env.PACE_DAY-1:null; // PACE_DAY=n: day n only (quick) // PACE_DAY1=1: Day 1 only (a quick run)
const mapOf=(T,day,seed)=>day<T.MAPS.length?T.MAPS[day]:day===T.MAPS.length?T.dailyMap(seed):T.overtimeMap();
const dayName=(T,day)=>day<T.MAPS.length?"day "+(day+1):day===T.MAPS.length?"daily":"overtime";
// Does the switch's current route take colour c to its truck? Does its other exit lead there at all?
const reachFn=(m,s)=>{const N=m.nodes;const f=(n,c,d=0)=>{if(d>30||!N[n])return false;if(N[n].type==="truck")return N[n].colour===c;if(N[n].type==="siding")return false;
 if(N[n].type==="switch")return f(N[n].out[s.switches[n]|0],c,d+1);const e=m.edges.find(e=>e[0]===n);return e?f(e[1],c,d+1):false;};return f;};
const canReach=(m,n,c,d=0)=>{const N=m.nodes;if(d>30||!N[n])return false;if(N[n].type==="truck")return N[n].colour===c;if(N[n].type==="siding")return canReach(m,N[n].out,c,d+1);
 if(N[n].type==="switch")return N[n].out.some(o=>canReach(m,o,c,d+1));return m.edges.filter(e=>e[0]===n).some(e=>canReach(m,e[1],c,d+1));};
const known=p=>!(p.kind==="mystery"&&!p.revealed);

// P5, P6: label time before the first switch it must be sorted at, from the sim alone (no coach holds), 12 seeds a day.
{const {ctx}=makeCtx({w:540,h:960,lang:"en",rectW:390});const T=load(ctx);
 for(let day=ONE??0;day<(ONE!=null?ONE+1:ONLY1?1:T.MAPS.length+2);day++){let worst=99;const name=dayName(T,day);
  for(let sd=0;sd<12;sd++){const seed="2026-12-"+(10+sd),m=mapOf(T,day,seed),sim=T.createSim({map:m,seed}),s=sim.state,ready={},done={},reach=reachFn(m,s);
   const sws=Object.keys(m.nodes).filter(n=>m.nodes[n].type==="switch");
   for(let k=0;k<9000&&s.phase==="play";k++){
    for(const p of s.parcels){if(known(p)&&!(p.id in ready))ready[p.id]=s.t;if(done[p.id]||!(p.id in ready))continue;
     const atSw=m.nodes[p.to]?.type==="switch"&&p.from!==p.to&&p.len-p.d<1e-6,past=m.nodes[p.from]?.type==="switch"&&p.from!==p.to&&p.d>0;
     if(atSw||past){worst=Math.min(worst,s.t-ready[p.id]);done[p.id]=1;}}
    // a careful player: each switch points at the closest known box's truck
    for(const id of sws){const q=s.parcels.filter(p=>p.to===id&&p.from!==p.to&&known(p)).sort((a,b)=>(a.len-a.d)-(b.len-b.d))[0];
     if(!q||reach(id,q.colour))continue;const o=m.nodes[id].out[1-(s.switches[id]|0)];if(o&&canReach(m,o,q.colour))sim.flip(id);}
    for(const [id,v] of Object.entries(s.sidings||{}))if((v.held||[]).length&&k%30===0&&sim.release)sim.release(id);
    sim.step(DT);}}
  const bar=day===0?3.1:1,k=day===0?"P5":"P6";notes.push(k+" "+name+": shortest label time before its first switch "+worst.toFixed(2)+" s (bar "+bar+" s)");
  if(worst<bar)fail(k,name+": a box is readable only "+worst.toFixed(2)+" s before its first switch (bar "+bar+" s)");}}

// P1-P4, P7: the board, every day, at 390 zh (phone) and 1280 en (desktop), 3 seeds a day (Overtime 1 seed, 150 s).
for(const [w,h,rectW,lang] of [[540,960,390,"zh-CN"],[960,720,1280,"en"]]){
 const nDays=load(makeCtx({w,h,lang,rectW}).ctx).MAPS.length;
 for(let day=ONE??0;day<(ONE!=null?ONE+1:ONLY1?1:nDays+2);day++)for(let sd=0;sd<(day===nDays+1?1:3);sd++){
 const zh=/^zh/.test(lang),{ctx,rec}=makeCtx({w,h,lang,rectW});const T=load(ctx),tag=(zh?"390 zh":"1280 en")+" "+dayName(T,day)+" seed "+sd;
 T.selected=day;T.store={record(){},stars:()=>3,unlocked:()=>true,bestScore:()=>0};
 let finished=false;const api={seed:"2026-12-2"+sd,events:[],event(){},tone(){},vibrate(){},burst(){},finish(){finished=true;const ln=(mode.__pops||[]).find(q=>q.lane);if(ln&&ln.on+1e-6<R(ln.text,zh))fail("P11",tag+": the result card opened over 「"+ln.text+"」 after "+ln.on.toFixed(2)+" s < R "+R(ln.text,zh).toFixed(2)+" s");for(const q of mode.__laneQ||[])if(!q.back)fail("P11",tag+": the result card opened with 「"+q.text+"」 still queued (never shown)");},add(){},info(){},shake(){},flash(){}};
 const mode=T.createMode(api);mode.init(1);const s=mode.sim.state,m=mapOf(T,day,api.seed),tip=m.tip?(zh?m.tip.zh:m.tip.en):"";
 const seen=new Map(),phone=h>w,reach=reachFn(m,s),cap=day===nDays+1?150:240;let tipShown=0,tipEarly=false,tipSeen=false,laneEmpty=0,callSeen=false,gd=null,gdAt=0,gdActed=false,t=0;
 const add=(k,x)=>(cover[k]=cover[k]||new Set()).add(String(x).replace(/\d+(\.\d+)?/g,"N"));
 while(t<cap&&(s.phase==="play"||!finished&&t<cap)){
  // the 600 ms player: taps a coach target once it has read the line (R) and reacted; otherwise sorts by itself
  const g=mode.guide;
  if(g!==gd){if(gd&&!gdActed){const life=t-gdAt,p=gd.pid!=null?s.parcels.find(q=>q.id===gd.pid):null,still=gd.pid==null||(p&&p.to===gd.id&&p.len-p.d>0.3);
     if(still&&life<R(gd.text,zh)+REACT)fail("P3",tag+": coach 「"+gd.text+"」 gone after "+life.toFixed(2)+" s, before the player could read it and act ("+(R(gd.text,zh)+REACT).toFixed(2)+" s)");}
   gd=g;gdAt=t;gdActed=false;if(g){add("coach",g.text);if(g.key==="call")callSeen=true;}}
  if(g&&!gdActed&&t-gdAt>=R(g.text,zh)+REACT){const L=mode.layout,q=({switch:L.switches,siding:L.sidings,chute:L.chutes,truck:L.trucks}[g.kind]||[]).find(o=>o.id===g.id);if(q){gdActed=true;mode.down(q.x,q.y);}}
  if(!g){const L=mode.layout;for(const sw of L.switches){const p=s.parcels.filter(q=>q.to===sw.id&&q.from!==q.to&&known(q)).sort((a,b)=>(a.len-a.d)-(b.len-b.d))[0];if(!p)continue;
    const o=m.nodes[sw.id].out[1-(s.switches[sw.id]|0)];
    if(!reach(sw.id,p.colour)&&o&&canReach(m,o,p.colour)){if(p.__seen==null)p.__seen=t;if(t-p.__seen>=REACT){mode.down(sw.x,sw.y);p.__seen=null;}}else p.__seen=null;}
   if(Math.round(t/DT)%45===0)for(const sg of L.sidings||[])if((s.sidings?.[sg.id]?.held||[]).length)mode.down(sg.x,sg.y);}
  mode.tick(DT);t+=DT;rec.texts.length=0;mode.draw();
  const ins=(mode.instr||[]).filter(x=>String(x).trim());for(const x of ins)add("instruction",x);
  if(phone&&ins.length>2)fail("P4",tag+" t "+s.t.toFixed(1)+": "+ins.length+" instruction texts: "+ins.join(" | "));
  const pops=mode.__pops||[],nk=mode.nowKind;
  for(const q of pops){const e0=seen.get(q);if(q.lane&&phone&&nk!=="lane"){if(e0&&e0.vis&&e0.on+1e-6<R(e0.text,zh))fail("P9",tag+": 「"+e0.text+"」 hidden after "+e0.on.toFixed(2)+" s < R "+R(e0.text,zh).toFixed(2)+" s (now slot: "+nk+")");if(e0)e0.vis=false;continue;}const e=e0||{text:q.text,on:0,lane:!!q.lane};e.on+=DT;e.vis=true;e.text=q.text;seen.set(q,e);}
  for(const [q,e] of seen)if(!pops.includes(q)){seen.delete(q);add(e.lane?"lane":"callout",e.text);
   if(e.on+1e-6<R(e.text,zh))fail("P1",tag+": 「"+e.text+"」 on screen "+e.on.toFixed(2)+" s < R "+R(e.text,zh).toFixed(2)+" s");
  }
  if(tip&&pops.some(q=>q.lane&&q.text===tip))tipSeen=true;
  if(tip&&tipSeen&&!((s.delivered|0)+(s.wrong|0)+(s.returns|0))){laneEmpty=pops.some(q=>q.lane)?0:laneEmpty+DT;if(laneEmpty>0.7)tipEarly=true;}
  if(tip&&rec.texts.some(x=>x===tip||tip.startsWith(x)&&x.length>4)&&s.t<40)tipShown+=DT;}
 if(tip&&tipShown+1e-6<R(tip,zh))fail("P2",tag+": tip on screen "+tipShown.toFixed(2)+" s < R "+R(tip,zh).toFixed(2)+" s");
 if(tipEarly)fail("P2",tag+": the lane went empty before the first box reached a truck (the tip, the day's rule, did not come back)");
 if(day===0){notes.push("P7 "+tag+": "+s.phase+" "+(s.delivered|0)+"/"+(s.total|0)+", returns "+(s.returns|0)+", "+s.t.toFixed(1)+" s");
  if(!callSeen)fail("P8",tag+": the Day 1 NEXT NOW coach never showed");
  if(s.phase!=="done")fail("P7",tag+": the 600 ms player did not finish Day 1 (phase "+s.phase+", "+(s.delivered|0)+"/"+(s.total|0)+")");}
 else if(s.phase==="play")notes.push(tag+": still playing at "+s.t.toFixed(0)+" s (cap)");}}
{const up=fs.readFileSync(dir+"upgrade.js","utf8");if(!(/pressAt:e\.timeStamp,early=cardAt!=null&&at-cardAt<500/.test(up)&&/cardAt=evNow\(\)/.test(up)))fail("P10","upgrade.js: no 0.5 s guard on the result card (a press within 500 ms of the card opening must not press its buttons)");}
for(const n of notes)console.log(n);
for(const k of Object.keys(cover))console.log("C5 "+k+" ("+cover[k].size+"): "+[...cover[k]].join(" | "));
if(fails.length){console.log("FAIL "+fails.length+"\n"+fails.join("\n"));process.exit(1);}
console.log("PASS check-parcel-panic-vip-pace (P1-P11; Days 1-8, the daily route and Overtime; 390 zh and 1280 en)");
