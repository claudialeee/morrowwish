"use strict";
// Flip Dash VIP: Pilot rank, perks and Head Start checkpoints. Built on window.FDVIP (vip-meta.js).
// Sparks (profile.xp) raise the Pilot rank 1-20; ranks unlock perks and perk slots; equipped perks become run
// modifiers (FDVIP.addMods). Head Start starts a run at a checkpoint sector the player has already reached.
// Daily runs get no perks. Text panels only, on the start and result cards, using the game's existing classes.
(()=>{
const V=window.FDVIP;if(!V)return;
const L=(en,cn)=>V.L(en,cn),prof=()=>V.profile();
// Rank curve: Sparks needed to go from rank r to r+1 (gentle start, longer climb at the top).
const MAX_RANK=20,stepCost=r=>Math.round((60+12*(r-1)+2*(r-1)*(r-1))/5)*5;
const RANK_XP=[0,0];for(let r=2;r<=MAX_RANK;r++)RANK_XP[r]=RANK_XP[r-1]+stepCost(r-1);
const SLOTS=[[1,1],[6,2],[12,3]];
const TITLES=[[1,"CADET","学员"],[5,"PILOT","飞行员"],[10,"ACE","王牌"],[15,"VETERAN","老将"],[20,"LEGEND","传奇"]];
const SECTOR_NAMES={2:["PULSE","脉冲"],3:["LASER GRID","激光阵"],4:["STORM","风暴"]};
const CHECKPOINTS=[2,3,4];// a checkpoint opens once the sector after it has been reached
const PERKS=[
 {id:"shield",rank:2,en:"SPARE SHIELD",cn:"备用护盾",fx:["Start every run shielded","开局自带护盾"],mods:()=>({startShield:true})},
 {id:"chain",rank:3,en:"STEADY CHAIN",cn:"稳定连击",fx:["A missed star costs half a chain step","漏掉星星只损失半格连击"],mods:()=>({steadyChain:true})},
 {id:"head",rank:4,en:"HEAD START",cn:"抢先起步",fx:["Begin at a checkpoint sector you reached","从已抵达的检查点区域出发"],mods:()=>{const c=checkpoint();return c?{startSector:c-1}:{};}},
 {id:"laser",rank:5,en:"LASER SENSE",cn:"激光感知",fx:["Laser warnings last 0.35 s longer","激光预警延长 0.35 秒"],mods:()=>({laserWarn:.35})},
 {id:"charge",rank:7,en:"QUICK CHARGE",cn:"快速充能",fx:["The DASH meter fills 1.5x faster","冲刺能量积攒快 1.5 倍"],mods:()=>({dashRate:1.5})}];
const byId=id=>{for(const p of PERKS)if(p.id===id)return p;return null;};

function rankOf(xp){let r=1;while(r<MAX_RANK&&xp>=RANK_XP[r+1])r++;return r;}
const xpNow=()=>Math.max(0,+prof().xp||0);
function slotsAt(r){let n=1;for(const [at,s] of SLOTS)if(r>=at)n=s;return n;}
function titleAt(r){let t=TITLES[0];for(const x of TITLES)if(r>=x[0])t=x;return t;}
// Everything a rank unlocks, in rank order: perks, slots and titles.
function unlocks(){const u=[];
 for(const p of PERKS)u.push({rank:p.rank,en:"PERK: "+p.en,cn:"技能："+p.cn,perk:p.id});
 for(const [at,s] of SLOTS)if(at>1)u.push({rank:at,en:"PERK SLOT "+s,cn:"技能槽 "+s});
 for(const [at,en,cn] of TITLES)if(at>1)u.push({rank:at,en:"TITLE: "+en,cn:"称号："+cn});
 return u.sort((a,b)=>a.rank-b.rank);}
function rankInfo(xp=xpNow()){const rank=rankOf(xp),max=rank>=MAX_RANK;let next=null;
 for(const u of unlocks())if(u.rank>rank){next=u;break;}
 return{rank,xp,xpInto:max?0:xp-RANK_XP[rank],xpNeeded:max?0:RANK_XP[rank+1]-RANK_XP[rank],max,slots:slotsAt(rank),title:titleAt(rank),next};}
V.rank=()=>rankOf(xpNow());
V.rankInfo=rankInfo;

// Profile fields, guarded for old saves.
function equipped(){const p=prof();if(!Array.isArray(p.perks))p.perks=[];
 const r=V.rank(),out=[];for(const id of p.perks){const k=byId(id);if(k&&k.rank<=r&&!out.includes(id)&&(id!=="head"||checkpoints().length))out.push(id);}
 while(out.length>slotsAt(r))out.shift();
 return out;}
const bestSector=()=>Math.max(1,Math.floor(+prof().bestSector||1));
function checkpoints(){const b=bestSector(),out=[];for(const c of CHECKPOINTS)if(b>=c+1)out.push(c);return out;}
// The chosen checkpoint (1-based sector), defaulting to the highest unlocked one.
function checkpoint(){const list=checkpoints();if(!list.length)return 0;const want=+prof().headStart;
 return list.includes(want)?want:list[list.length-1];}
const daily=()=>V.mode==="daily";
function toggle(id){const k=byId(id);if(!k||k.rank>V.rank())return;if(id==="head"&&!checkpoints().length)return;
 let list=equipped();const i=list.indexOf(id);
 if(i>=0)list.splice(i,1);else{list.push(id);while(list.length>slotsAt(V.rank()))list.shift();}
 prof().perks=list;V.save();render();}
function cycleCheckpoint(){const list=checkpoints();if(!list.length)return;const i=list.indexOf(checkpoint());
 prof().headStart=list[(i+1)%list.length];V.save();render();}
V.addMods(()=>{if(daily())return{};const m={};for(const id of equipped())Object.assign(m,byId(id).mods());return m;});
V.perks={list:PERKS,equipped,toggle,checkpoints,checkpoint,cycleCheckpoint,rankXp:RANK_XP.slice(),slotsAt};

// Run tracking: Sparks this run, rank at the start of the run, best sector reached.
let runSparks=0,startRank=V.rank(),startSec=0,startSector=1;
function noteSector(n){n=Math.floor(+n||0);if(n>bestSector()){prof().bestSector=n;V.save();}}
V.on("start",d=>{runSparks=0;startRank=V.rank();startSector=Math.max(1,+(d&&d.sector)||1);
 startSec=+(window.__flipDash&&window.__flipDash.state&&window.__flipDash.state.sec)||0;});
V.on("sector",d=>noteSector(d&&d.n));
V.on("death",run=>{run=run||{};noteSector(run.sector);
 // Base pay so every run moves the bar: 2 per sector reached this run + 1 per 10 s survived.
 const sectors=Math.max(1,(Math.floor(+run.sector)||1)-startSector+1),played=Math.max(0,(+run.seconds||0)-startSec);
 V.award(2*sectors+Math.floor(played/10),"run");});
V.on("sparks",d=>{runSparks+=Math.max(0,+(d&&d.n)||0);});

// Panels.
const esc=s=>String(s).replace(/[&<>"]/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"})[ch]);
const BTN='type="button" style="min-height:44px;min-width:44px;flex:1 1 40%;padding:8px 10px;line-height:1.25"';
const ROW='class="lab-buttons" style="flex-wrap:wrap;gap:8px;margin:8px 0"';
function rankLine(){const i=rankInfo(),t=i.title;
 const head=L("PILOT RANK ","飞行员等级 ")+i.rank+" · "+L(t[1],t[2]);
 const bar=i.max?L("MAX RANK","已满级"):i.xpInto+"/"+i.xpNeeded+L(" SPARKS"," 火花");
 const nx=i.next?" · "+L("NEXT: ","下一项：")+L(i.next.en,i.next.cn)+L(" at rank "," · 等级 ")+i.next.rank:"";
 return "<div><strong>"+esc(head)+"</strong> · "+esc(bar)+esc(nx)+"</div>";}
function loadout(){
 if(daily())return "<div>"+esc(L("DAILY GAUNTLET: perks are off, every pilot flies the same run.","每日挑战：技能关闭，所有人同场竞技。"))+"</div>";
 const r=V.rank(),eq=equipped(),slots=slotsAt(r);
 let h="<div>"+esc(L("PERKS ","技能 ")+eq.length+"/"+slots+L(" equipped · tap to swap"," 已装备 · 点击切换"))+"</div><div "+ROW+">";
 for(const p of PERKS){const on=eq.includes(p.id),locked=p.rank>r,noCp=p.id==="head"&&!checkpoints().length;
  const sub=locked?L("rank ","等级 ")+p.rank:noCp?L("reach sector 3 first","先抵达第 3 区"):L(p.fx[0],p.fx[1]);
  h+="<button "+BTN+' class="'+(on?"lab-primary":"lab-secondary")+'" data-perk="'+p.id+'" aria-pressed="'+on+'"'+(locked||noCp?" disabled":"")+">"
   +"<strong>"+esc((on?L("ON · ","已装备 · "):"")+L(p.en,p.cn))+"</strong><br><small>"+esc(sub)+"</small></button>";}
 h+="</div>";
 if(eq.includes("head")){const c=checkpoint(),nm=SECTOR_NAMES[c]||["",""],many=checkpoints().length>1;
  h+="<div "+ROW+"><button "+BTN+' class="lab-secondary" data-cp="1"'+(many?"":" disabled")+">"
   +esc(L("HEAD START: SECTOR ","抢先起步：第 ")+c+L(" · "+nm[0]," 区 · "+nm[1]))+(many?"<br><small>"+esc(L("tap to change checkpoint","点击切换检查点"))+"</small>":"")+"</button></div>";}
 return h;}
function resultHead(){const i=rankInfo();let h="<div><strong>"+esc(L("+"+runSparks+" SPARKS THIS RUN","本局 +"+runSparks+" 火花"))+"</strong></div>";
 if(i.rank>startRank){h+="<div><strong>"+esc(L("RANK UP! PILOT RANK "+i.rank,"等级提升！飞行员等级 "+i.rank))+"</strong></div>";
  for(const u of unlocks())if(u.rank>startRank&&u.rank<=i.rank)h+="<div>"+esc(L("NEW ","新解锁 ")+L(u.en,u.cn))+"</div>";}
 return h;}
let startEl=null,resultEl=null,busy=false;
function fill(el,html){if(!el)return;const a=document.activeElement,key=a&&el.contains(a)&&a.dataset?(a.dataset.perk||(a.dataset.cp&&"cp")):"";
 el.innerHTML=html;
 if(key){const b=key==="cp"?el.querySelector("[data-cp]"):el.querySelector('[data-perk="'+key+'"]');if(b&&!b.disabled)b.focus();}}
function render(){if(busy)return;busy=true;
 try{if(!startEl)startEl=V.panel("start","fd-perks",30);if(!resultEl)resultEl=V.panel("result","fd-perks-result",30);
  fill(startEl,rankLine()+loadout());fill(resultEl,resultHead()+rankLine()+loadout());}
 catch(e){console.error("fd-perks",e);}finally{busy=false;}}
function onClick(e){const b=e.target&&e.target.closest&&e.target.closest("button");if(!b||b.disabled)return;
 if(b.dataset.perk)toggle(b.dataset.perk);else if(b.dataset.cp)cycleCheckpoint();}
// Re-render whenever a card may be visible (between runs) and something it shows may have changed.
V.on("*",name=>{if(!V.running()||name==="death")render();});
const boot=()=>{render();for(const el of [startEl,resultEl])if(el)el.addEventListener("click",onClick);};
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",boot);else boot();
})();
