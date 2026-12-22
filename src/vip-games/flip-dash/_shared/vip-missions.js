"use strict";
// Flip Dash VIP missions (GAMEPLAY.md, upgrade 2): three run contracts stay active across runs until done, each pays
// Sparks at once, and a finished one is replaced at the next run start. Harder tiers unlock with Pilot rank.
// Text and layout only: start and result card panels, plus one line in the existing .lab-daily bar during a run.
// Built on window.FDVIP (vip-meta.js); progress is saved in FDVIP.profile().missions.
(()=>{
const V=window.FDVIP;if(!V)return;
const L=(en,cn)=>V.L(en,cn);
const SECTORS=[null,["DRIFT","漂流"],["PULSE","脉冲"],["LASER GRID","激光阵"],["STORM","风暴"],["OVERDRIVE","超载"]];
const TIER_RANK={1:1,2:4,3:9};
// kind "run": the best value inside one run counts. kind "total": adds up over runs while the mission is active.
// clean: the run only counts until the first shield is used.
const POOL=[
 {id:"close3",tier:1,kind:"run",stat:"close",goal:3,pay:40,en:"3 close calls in one run",cn:"一局内 3 次险过"},
 {id:"pulse",tier:1,kind:"run",stat:"sector",goal:2,pay:30,en:"Reach PULSE (sector 2)",cn:"抵达脉冲（第 2 区）"},
 {id:"secs30",tier:1,kind:"run",stat:"secs",goal:30,pay:35,en:"Survive 30 s",cn:"坚持 30 秒"},
 {id:"stars5",tier:1,kind:"run",stat:"star",goal:5,pay:40,en:"Collect 5 stars in one run",cn:"一局内收集 5 颗星"},
 {id:"laser2",tier:1,kind:"run",stat:"laser",goal:2,pay:55,en:"Dodge 2 lasers in one run",cn:"一局内躲过 2 道激光"},
 {id:"close20t",tier:1,kind:"total",stat:"close",goal:20,pay:60,en:"20 close calls in total",cn:"累计 20 次险过"},
 {id:"close6",tier:2,kind:"run",stat:"close",goal:6,pay:100,en:"6 close calls in one run",cn:"一局内 6 次险过"},
 {id:"storm",tier:2,kind:"run",stat:"sector",goal:4,pay:120,en:"Reach STORM (sector 4)",cn:"抵达风暴（第 4 区）"},
 {id:"secs60",tier:2,kind:"run",stat:"secs",goal:60,pay:110,en:"Survive 60 s",cn:"坚持 60 秒"},
 {id:"laser4",tier:2,kind:"run",stat:"laser",goal:4,pay:100,en:"Dodge 4 lasers in one run",cn:"一局内躲过 4 道激光"},
 {id:"clean3",tier:2,kind:"run",stat:"sector",goal:3,pay:120,clean:true,en:"Reach LASER GRID (sector 3) without using a shield",cn:"不用护盾抵达激光阵（第 3 区）"},
 {id:"smash5",tier:2,kind:"run",stat:"smash",goal:5,pay:130,en:"Smash 5 blocks with Dash in one run",cn:"一局内用冲刺撞碎 5 个方块"},
 {id:"dash10t",tier:2,kind:"total",stat:"dash",goal:10,pay:80,en:"Use Dash 10 times",cn:"累计使用冲刺 10 次"},
 {id:"score1k",tier:2,kind:"run",stat:"score",goal:1000,pay:110,en:"Score 1000 in one run",cn:"一局得到 1000 分"},
 {id:"overdrive",tier:3,kind:"run",stat:"sector",goal:5,pay:280,en:"Reach OVERDRIVE (sector 5)",cn:"抵达超载（第 5 区）"},
 {id:"close12",tier:3,kind:"run",stat:"close",goal:12,pay:200,en:"12 close calls in one run",cn:"一局内 12 次险过"},
 {id:"laser8c",tier:3,kind:"run",stat:"laser",goal:8,pay:260,clean:true,en:"Dodge 8 lasers in one run without using a shield",cn:"不用护盾，一局内躲过 8 道激光"},
 {id:"smash15",tier:3,kind:"run",stat:"smash",goal:15,pay:220,en:"Smash 15 blocks with Dash in one run",cn:"一局内用冲刺撞碎 15 个方块"},
 {id:"clean4",tier:3,kind:"run",stat:"sector",goal:4,pay:300,clean:true,en:"Reach STORM (sector 4) without using a shield",cn:"不用护盾抵达风暴（第 4 区）"},
 {id:"close100t",tier:3,kind:"total",stat:"close",goal:100,pay:180,en:"100 close calls in total",cn:"累计 100 次险过"},
 {id:"score4k",tier:3,kind:"run",stat:"score",goal:4000,pay:300,en:"Score 4000 in one run",cn:"一局得到 4000 分"}
];
const BY_ID={};for(const m of POOL)BY_ID[m.id]=m;
const UNIT={close:["close calls","次险过"],star:["stars","颗星"],laser:["lasers dodged","道激光"],smash:["blocks smashed","个方块"],
 dash:["dashes","次冲刺"],secs:["s survived","秒"],score:["points","分"],sector:["sector","区"]};
const EVENT_STAT={close:"close",star:"star",laser:"laser",smash:"smash",dash:"dash"};
const rank=()=>{const r=+(V.rank?.()||1);return r>0?r:1;};
const tierOpen=()=>{const r=rank();return r>=TIER_RANK[3]?3:r>=TIER_RANK[2]?2:1;};

// Saved state, repaired for old or broken saves.
function state(){
 const p=V.profile();let s=p.missions;
 if(!s||typeof s!=="object"||Array.isArray(s))s={};
 const seen=new Set(),active=[];
 for(const a of Array.isArray(s.active)?s.active:[]){if(!a||!BY_ID[a.id]||seen.has(a.id))continue;seen.add(a.id);
  active.push({id:a.id,p:Math.max(0,+a.p||0),best:Math.max(0,+a.best||0),done:!!a.done});}
 s.active=active.slice(0,3);
 if(!s.done||typeof s.done!=="object"||Array.isArray(s.done))s.done={};
 p.missions=s;return s;
}
// Fill the free slots: unlocked tiers only, never a mission already active, missions never finished first.
function refill(){
 const s=state(),open=tierOpen();let changed=false;
 const keep=[];for(const a of s.active){if(a.done)changed=true;else keep.push(a);}
 s.active=keep;
 while(s.active.length<3){
  const taken=new Set(s.active.map(a=>a.id)),cands=[];let least=Infinity;
  for(const m of POOL){if(m.tier>open||taken.has(m.id))continue;const n=+s.done[m.id]||0;
   if(n<least){least=n;cands.length=0;}if(n===least)cands.push(m);}
  if(!cands.length)break;
  // Prefer the newest unlocked tier when no active mission comes from it yet.
  let pick=cands;const top=[];for(const m of cands)if(m.tier===open)top.push(m);
  if(top.length&&!s.active.some(a=>BY_ID[a.id].tier===open))pick=top;
  const m=pick[Math.floor(Math.random()*pick.length)%pick.length];
  s.active.push({id:m.id,p:0,best:0,done:false});changed=true;
 }
 if(changed)V.save();
 return s;
}

// The current run.
let inRun=false,vals=null,frozen=null,startSector=1,startSec=0,doneNow=[],notice=null,ticker=0,lastRun=null;
const fresh=()=>({close:0,star:0,laser:0,smash:0,dash:0,secs:0,score:0,sector:1});
const readScore=()=>{const el=document.getElementById("score");const n=parseInt(String((el&&el.textContent)||"0").replace(/[^0-9]/g,""),10);return n>0?n:0;};
const liveSec=()=>{const sec=+window.__flipDash?.state?.sec;return isFinite(sec)?sec:0;};
function runValue(m){const v=(m.clean&&frozen)?frozen:vals;return v?v[m.stat]||0:0;}
function refreshLive(){if(!vals)return;vals.score=Math.max(vals.score,readScore());vals.secs=Math.max(vals.secs,Math.floor(liveSec()-startSec));}
function check(){
 if(!vals)return;const s=state();let paid=false;
 for(const a of s.active){if(a.done)continue;const m=BY_ID[a.id];let v=m.kind==="total"?a.p:runValue(m);
  if(m.kind==="run")a.best=Math.max(a.best,Math.min(v,m.goal));
  // A sector mission needs the sector to be reached in play, not given by a checkpoint start.
  if(m.stat==="sector"&&v<=startSector)continue;
  if(v>=m.goal){a.done=true;a.best=m.goal;s.done[m.id]=(+s.done[m.id]||0)+1;doneNow.push({id:m.id,pay:m.pay});paid=true;
   notice={text:L("MISSION DONE +","任务完成 +")+m.pay+" ✓",until:Date.now()+2600};V.award(m.pay,"mission");}}
 if(paid){V.save();renderStart();}
}
function count(stat,n=1){
 if(!inRun||!vals)return;vals[stat]=(vals[stat]||0)+n;
 const s=state();for(const a of s.active){const m=BY_ID[a.id];if(!a.done&&m.kind==="total"&&m.stat===stat)a.p+=n;}
 refreshLive();check();bar();
}
function endRun(final){
 if(!inRun)return;refreshLive();
 if(final){if(isFinite(+final.seconds))vals.secs=Math.max(vals.secs,Math.floor(+final.seconds-startSec));if(+final.sector>vals.sector)vals.sector=+final.sector;}
 check();inRun=false;clearInterval(ticker);ticker=0;
 const s=state();for(const a of s.active){const m=BY_ID[a.id];if(m.kind==="run"&&!a.done)a.best=Math.max(a.best,Math.min(runValue(m),m.goal));}
 lastRun={vals:{...vals},frozen:frozen?{...frozen}:null,doneNow:doneNow.slice(),active:s.active.map(a=>({...a}))};
 V.save();bar();renderResult();renderStart();
}
V.on("start",d=>{
 if(inRun)endRun(null);
 refill();inRun=true;vals=fresh();frozen=null;doneNow=[];notice=null;
 startSector=Math.max(1,+d?.sector||1);vals.sector=startSector;startSec=liveSec();
 clearInterval(ticker);ticker=setInterval(()=>{if(!inRun)return;refreshLive();check();bar();},500);
 renderStart();bar();
});
for(const [ev,stat] of Object.entries(EVENT_STAT))V.on(ev,()=>count(stat));
V.on("sector",d=>{if(!inRun||!vals)return;const n=+d?.n||0;if(n>vals.sector)vals.sector=n;refreshLive();check();bar();});
V.on("shield-used",()=>{if(inRun&&vals&&!frozen)frozen={...vals};bar();});
V.on("death",run=>endRun(run||{}));
V.on("sparks",()=>{if(!inRun)renderResult();});

// Text helpers.
const progressText=(m,v)=>m.stat==="sector"?L("sector ","第 ")+Math.max(1,Math.min(v,m.goal))+"/"+m.goal+L(""," 区"):Math.min(v,m.goal)+"/"+m.goal;
const unit=m=>m.stat==="sector"?L(SECTORS[m.goal]?.[0]||"",SECTORS[m.goal]?.[1]||""):L(UNIT[m.stat][0],UNIT[m.stat][1]);
const tierText=m=>L("T"+m.tier,m.tier+" 级");
const el=(tag,text,cls)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;return e;};
function row(parts){const d=el("div");d.setAttribute("style","margin:3px 0;line-height:1.35");
 parts.forEach((x,i)=>{if(i)d.append(" · ");d.append(x);});return d;}

function renderStart(){
 const box0=V.panel("start","fd-missions",20),s=state(),open=tierOpen();
 const kids=[el("div",L("MISSIONS","任务"),"overlay-copy")];kids[0].setAttribute("style","margin:0 0 4px;font-weight:900");
 for(const a of s.active){const m=BY_ID[a.id],v=m.kind==="total"?a.p:a.best;
  const prog=a.done?L("DONE","已完成"):(m.kind==="total"?"":L("best ","最佳 "))+progressText(m,v);
  kids.push(row([tierText(m),el("strong",L(m.en,m.cn)),prog,"+"+m.pay+L(" Sparks"," 火花")]));}
 if(!s.active.length)kids.push(row([L("All missions done. New ones unlock with rank.","任务已全部完成，提升等级解锁新任务。")]));
 if(open<3){const next=open+1;kids.push(row([L("Tier "+next+" missions unlock at rank "+TIER_RANK[next]+" (rank "+rank()+" now)","第 "+next+" 级任务在等级 "+TIER_RANK[next]+" 解锁（当前等级 "+rank()+"）")]));}
 box0.replaceChildren(...kids);
}
function renderResult(){
 const box0=V.panel("result","fd-missions-result",20),r=lastRun;
 const kids=[el("div",L("MISSIONS","任务"),"overlay-copy")];kids[0].setAttribute("style","margin:0 0 4px;font-weight:900");
 if(r){let earned=0;
  for(const a of r.active){const m=BY_ID[a.id];if(!m)continue;const won=r.doneNow.find(x=>x.id===a.id);
   if(won){earned+=won.pay;kids.push(row([el("strong",L(m.en,m.cn)),L("DONE +","完成 +")+won.pay+L(" Sparks"," 火花")]));continue;}
   if(a.done)continue;
   const v=m.kind==="total"?a.p:((m.clean&&r.frozen)?r.frozen:r.vals)[m.stat]||0;
   const note=m.kind==="total"?L("total ","累计 "):L("this run ","本局 ");
   const failed=m.clean&&r.frozen?L(" (shield used)","（用了护盾）"):"";
   kids.push(row([el("strong",L(m.en,m.cn)),note+progressText(m,v)+failed,"+"+m.pay]));}
  kids.push(row([L("Mission Sparks this run: +","本局任务火花：+")+earned,L("Total Sparks: ","火花总数：")+(Math.round(+V.profile().sparks||0))]));
  if(r.doneNow.length)kids.push(row([L("New missions are dealt at the next run.","新任务将在下一局开始时发放。")]));}
 box0.replaceChildren(...kids);
}

// In-run line in the existing .lab-daily bar; its own content comes back when the run ends.
let span=null;const hid=new Set();
function nearest(){const s=state();let best=null,bf=-1;
 for(const a of s.active){if(a.done)continue;const m=BY_ID[a.id];if(m.clean&&frozen)continue;
  const v=m.kind==="total"?a.p:runValue(m),f=m.stat==="sector"?(v-startSector)/Math.max(1,m.goal-startSector):v/m.goal;
  if(f>bf){bf=f;best={m,v};}}
 return best;}
function bar(){
 const daily=document.querySelector(".lab-daily");if(!daily)return;
 const show=inRun&&V.running();
 if(!show){if(span&&span.parentNode)span.remove();for(const k of hid)if(k.parentNode===daily)k.hidden=false;hid.clear();return;}
 if(!span)span=el("span",null,"fd-mission-line");
 for(const k of daily.children)if(k!==span&&!k.hidden){k.hidden=true;hid.add(k);}
 if(span.parentNode!==daily)daily.append(span);
 let text;
 if(notice&&Date.now()<notice.until)text=notice.text;
 else{notice=null;const n=nearest();
  text=n?L("MISSION ","任务 ")+progressText(n.m,n.v)+" "+unit(n.m):(frozen&&state().active.some(a=>!a.done)?L("MISSIONS: shield used, no-shield missions wait for the next run","任务：已用护盾，无护盾任务下局再试"):L("ALL MISSIONS DONE","任务全部完成"));}
 if(span.textContent!==text)span.textContent=text;
}

V.on("panels",()=>{bar();});
V.on("language",()=>{renderStart();renderResult();setTimeout(bar,0);});
refill();renderStart();renderResult();
})();
