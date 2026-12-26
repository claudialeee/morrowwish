import {finaleBattleAsset} from "./finale-art.mjs?v=phase-paired-20261127";
import {positionObjectiveHud,watchObjectiveHud,cinematicActive,syncCinematicHud} from "./battle-hud.mjs?v=duo-clearance-20261128";
// Real-time finale adapter for the existing CaptureBattle; narrative state remains in the active slot.
import {campaign} from "./campaign.mjs";
import {REGION_KITS} from "./regional-combat.mjs?v=vip-letters-1";
import {newReplyEdge,clearReplySource,disruptReply,advanceReply,replyProof,validReplyProof,centralEchoHealth,advanceHealthReplies} from "./canon22-finale-replies.mjs";
export const PHASES=Object.freeze({
 "finale:B-01":"battle:inward-gates",
 "finale:B-02":"battle:identify-echo",
 "finale:B-03":"battle:central-echo"
});
const REGIONS=Object.keys(REGION_KITS);
const finaleNodes=(id,W,H,top,bottom)=>id==="finale:B-01"?[]:nodePositions(W,H,top,bottom);
// Luna is a non-combatant visual actor; only the ritual shield exists in the enemy roster.
export function ritualStaging(W,H,top,bottom){
 const h=Math.max(1,H-top-bottom);
 return {luna:{x:W*.5,y:top+h*.16},shield:{x:W*.5,y:top+h*.51}};
}
export function ritualInterrupted(enemy){return enemy?.finaleActor==="ritual-shield"&&enemy.hp<=0&&enemy.alive===false;}
const LOCK_NAMES=[["第一道记忆锁","First memory lock"],["第二道记忆锁","Second memory lock"],["第三道记忆锁","Third memory lock"]];
export function finaleNodeLabel(phase,n,index){return phase==="finale:B-01"?LOCK_NAMES[index]:["第"+(index+1)+"座古铃","Bell "+(index+1)];}
export function lockHealthPercent(enemy,done){return done?0:enemy&&enemy.maxhp>0?Math.max(0,Math.min(100,Math.round(100*enemy.hp/enemy.maxhp))):100;}
const ALLIES=Object.fromEntries(REGIONS.map(region=>[
 region,Object.values(campaign.cast).filter(actor=>actor.region===region)
]));
const REPLY_OBJECTIVES={
 harbor:["守住风铃镇的铃光，让檐灯和栖蓝接唱。","Hold Windchime's bell light so Alder and Skye can answer."],
 forest:["守住眠根林的铃光，等芽禾与榆川回应。","Hold Rootsleep's bell light while Fern and Rowan answer."],
 forge:["靠近千灯城照亮的安全位置。","Stay in the safe light from Lantern City."],
 sky:["借云岛的风，守住真正的铃声。","Ride the sky winds and protect the genuine chime."],
 library:["守住月镜书库的回应，不让复制声夺走它。","Protect Moonmirror's answer from the copied sound."],
 starfall:["守住星坠原，让最后一对邻铃接唱。","Protect Starfall as the final neighbors answer."]
};
const REPLY_TONES=[392,523.25,329.63,659.25,440,587.33];
export function memoryReply(region,actors=[]){
 const has=id=>actors.includes(id);
 return ({
 harbor:["檐灯：小金猫，听见啦！","Alder: Little golden cat, we hear you!"],
 forest:["芽禾：月叶又长过来了！这次不会断！","Fern: The moonleaf is growing toward us! It won't break this time!"],
 forge:has("xiaomao")?["小栗：歪耳灯在这儿！往亮处来！","Pip: The crooked-ear lantern is here! Come into the light!"]:["烬婆：歪耳灯还亮着呢！往这边来！","Ember: The crooked-ear lantern is still lit! Come this way!"],
 sky:has("yuanfan")?["远帆：还记得云瀑吗？借风！","Finn: Remember the waterfall? Ride the wind!"]:["翎羽：云瀑那股风来了！稳住！","Wren: Here comes the waterfall's wind! Hold steady!"],
 library:["墨页：这是我们的声音，不是旧记录！","Quill: These are our voices, not old records!"],
 starfall:["星芽：最后一个地方也答上了！","Nova: The last neighbor has answered!"]
 })[region]||["听见了！","We hear you!"];
}
const ACTIONS=["lighthouse-signal","paired-root-channel","sound-gate-repair","aerial-melody","authentic-melody-order","star-map-alignment"];
const COLORS=["#7ccedc","#a8cc86","#ed9967","#c6e1f0","#cab1e3","#f1d39c"];
const clamp=(n,a,b)=>Math.min(Math.max(n,a),b);
export function nodePositions(W,H,top,bottom){
 const h=Math.max(1,H-top-bottom),ry=Math.min(h*.34,210),rx=Math.min(W*.30,Math.max(ry,Math.min(230,W*.28)));
 // Elliptical ring preserves the playable vertical band without collapsing six allies into one cluster on short screens.
 return REGIONS.map((region,i)=>({region,action:ACTIONS[i],x:W*.5+Math.cos(i*Math.PI/3-Math.PI/2)*rx,y:top+h*.5+Math.sin(i*Math.PI/3-Math.PI/2)*ry,color:COLORS[i],integrity:100,progress:0,done:false}));
}
// The existing individual cat personality supplies its characteristic bell response.
export function echoHabit(cat){
 return ({clever:1.08,mischievous:1.16,glutton:1.24,diligent:1.32,gentle:1.40,shy:1.48,lazy:1.56})[cat?.personality]??1.28;
}
export function rhythm(phase,impostor,habit=1.28){
 // Both copies resemble the same collected cat; their timing reveals the mismatch.
 return [.24,impostor?.24+habit-.60:.24+habit];
}
export function identifyEcho(expected,observed){
 return Number.isFinite(expected)&&Number.isFinite(observed)&&Math.abs(expected-observed)>.20;
}
export function supportEffects(profile,project,{bonded=false,pledge=false}={}){
 const methods=Array.isArray(profile?.methods)?profile.methods:[];
 // Canonical choices trade faster coordination for a sturdier local support action.
 const tactics={
  "navigator-trust":[.18,0],"keeper-trust":[0,3],
  "rapid-rescue":[.45,0],"precise-beacon":[0,8],
  "herbal-supplies":[0,8],"root-stability":[.45,0],
  "worker-transparency":[.45,0],"shared-repair":[0,8],
  "fast-courier":[.45,0],"escort-flight":[0,8],
  "full-records":[.45,0],"verified-records":[0,8],
  "coordinated-repair":[.45,0],"distributed-repair":[0,8]
 };
 let speed=0,shield=0;
 for(const method of new Set(methods)){const t=tactics[method];if(t){speed+=t[0];shield+=t[1];}}
 // Actual ordered cargo receipts supplied by the Starfall adapter.
 const cargoTactics={"beacon-supply-vessel":[.12,3],"herbs-waterway-map":[0,4],"cooling-plans-herbs":[0,5],"pumps-tools":[.24,0],"wind-vanes-flight-parts":[.24,0],"wind-data-airship-route":[.18,1],"courier-route":[.28,0],"archived-flight-maps":[.16,2],"star-chart-coordinates":[.26,0],"astronomical-observations":[.16,2],"navigation-bell-compass":[.24,1],"beacon-response":[0,4]};
 for(const id of new Set(Array.isArray(profile?.received)?profile.received:[])){const effect=cargoTactics[id];if(effect){speed+=effect[0];shield+=effect[1];}}

 const trust=Object.values(profile?.trust||{}).reduce((n,v)=>n+(Number.isFinite(v)?v:0),0);
 const level=Number.isInteger(project?.level)?Math.max(0,Math.min(3,project.level)):0;
 const visits=level&&Number.isInteger(project?.visits)?Math.max(0,Math.min(4,project.visits)):0;
 const gardenSpeed=level*.12+visits*.05,gardenShield=level*2;
 return {required:Math.max(1.8,4-Math.min(1,Math.max(0,trust)*.12)-speed-gardenSpeed-(bonded?.6:0)-(pledge?.35:0)),
  pulseDamage:Math.max(12,32-shield-gardenShield),speed,shield,gardenLevel:level};
}
export function holdProgress(progress,dt,near,interrupted,required){
 return clamp(progress+(near&&!interrupted?dt:-dt*.5),0,required);
}

function battleActorPresent(b,id){return b.team.some(f=>f.alive&&f.cat?.storyActor===id);}
function install(){
 const GP=window.Game?.prototype,BP=window.Battle?.CaptureBattle?.prototype;
 if(!GP||!BP||window.CatBondFinaleCombat)return;
 const tr=(zh,en)=>window.MorrowwishI18n?.get?.()==="zh"?zh:en;
 const arenaArt=new Map();
 const bossFrames=new Map(),ritualFrames=new Map();
 function ritualFrame(pose){if(!ritualFrames.has(pose)){const im=new Image();im.decoding="async";im.src=new URL("../../assets/combat/"+(pose==="luna-casting"?"ritual-luna-casting":"ritual-shield-"+pose)+".webp",import.meta.url).href;ritualFrames.set(pose,im);}return ritualFrames.get(pose);}
 function bossFrame(pose){if(!bossFrames.has(pose)){const im=new Image();im.decoding="async";im.src=new URL("../../assets/combat/memory-devourer-"+pose+".webp",import.meta.url).href;bossFrames.set(pose,im);}return bossFrames.get(pose);}
 function arenaPainting(W,H,id){
  const frame=finaleBattleAsset(id,H>W);
  if(!arenaArt.has(frame)){
   const image=new Image();
   image.decoding="async";
   image.src=new URL("../../assets/"+frame,import.meta.url).href;
   arenaArt.set(frame,image);
  }
  return arenaArt.get(frame);
 }
 const host=()=>window.CatBondResonance;
 const regionalEffects=(b,region)=>{
  const pair=b.duo,bonded=!!(pair&&b.duoUses>0&&b.team.filter(x=>x.alive&&[pair.a.uid,pair.b.uid].includes(x.cat.uid)).length===2);
  const pledge=!!(bonded&&window.CatRelations?.memoryList?.(pair.a,pair.b)?.includes("sakura"));
  return supportEffects(host()?.supportProfile?.(region),window.State.S.sunlitGarden?.projects?.[region],{bonded,pledge});
 };
 const alive=b=>b.team.filter(f=>f.alive);
 // Casual auto: the arena gradually erodes recoverable HP, not the victory result.
 // Wounded cats can still heal below the ceiling; ordinary attacks may still defeat them.
 const autoErosion=b=>b.resonanceFinale?.id==="finale:B-03"&&b.autoMode&&window.State.difficulty()==="casual";
 const heal=BP.healUnit;
 BP.healUnit=function(cat,raw,opts){const f=this.resonanceFinale;if(autoErosion(this)&&this.team.includes(cat)&&f.echoCeiling!=null)raw=Math.min(raw,Math.max(0,cat.maxhp*f.echoCeiling-cat.hp));return heal.call(this,cat,raw,opts);};
 const exposed=(b,f)=>f.coreStart!=null&&validReplyProof(REGIONS,f.nodes.map(n=>replyProof(n.reply)),f.elapsed);
 const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 const notice=(b,zh,en)=>b.game.toast({zh,en});
 const sceneTitle={"finale:B-01":["阻止记忆交换","Stop the memory exchange"],"finale:B-02":["辨认真正的声音","Recognize the true voices"],"finale:B-03":["击败噬忆兽","Defeat the Memory Devourer"]};
 function available(game,id){
  const h=host(),v=h?.view?.(),root=window.State.S;
  return typeof h?.captureAction==="function"&&typeof h?.isCurrentAction==="function"&&game?.scene==="map"&&!game.battle&&v?.current?.id===id&&v.ring===true&&v.objective.includes(PHASES[id])&&v.melodies?.length===6&&v.support?.length===6&&v.support.every(profile=>profile.ready===true)&&root.resonanceExploration?.location==="finale";
 }
 function prep(game,id){
  if(!available(game,id))return false;
  let team=window.UI.getPreferredBattleTeam();if(id==='finale:B-01'){team=team.filter(c=>c.storyActor!=='muling');if(!team.length)team=(window.State.S.cats||[]).filter(c=>c.protagonist===true);}if(!team.length)return false;
  const root=window.State.S,base=window.GameData.speciesById(team[0].species);
  if(!base)return false;
  arenaPainting(game.W,game.H,id);
  host().close?.();
  window.UI.openBattleModePrompt(team,base,{origin:"map",storyTitle:sceneTitle[id],objectiveEncounter:true,onStart:fighters=>{if(id==='finale:B-01')fighters=fighters.filter(c=>c.storyActor!=='muling');if(!fighters.length)return false;
   if(root!==window.State.S||!available(game,id))return;
   if(id==="finale:B-01")fighters=fighters.filter(c=>c.storyActor!=="muling");if(!fighters.length)return;
   game._returnScene="map";game._battleTheme={region:"starfall",sky1:"#16273b",sky2:"#596985",ground:"#393f55",ground2:"#1d2436",accent:"#d8c397"};
   const catSp=fighters.map(c=>window.GameData.speciesById(c.species)).filter(Boolean);
   if(!catSp.length)return;
   // The lead species is a physics/stat template only. Finale enemies are not collectible cats.
   const pack=id==="finale:B-01"?[base]:id==="finale:B-02"?[catSp[0],catSp[0],catSp[1]||catSp[0],catSp[1]||catSp[0],base,base]:[base];
   game.startBattle(fighters,base,{storyEncounter:"finale",analyticsBoss:id.toLowerCase().replace(":","_").replace("-",""),pack});
   const b=game.battle;if(!b)return;
   const f={id,root,token:host().captureAction(),revision:host().snapshot().revision,nodes:finaleNodes(id,b.W,b.H,b.topMargin,b.bottomMargin),elapsed:0,cast:null,cooldown:2.8,cycle:0,confirmed:new Set(),verifiedGroups:new Set(),done:false,clueOpen:false,lastDuoUse:0,echoQuietUntil:0,wrongUntil:0,wrongCount:0,echoGroups:3,probe:null,probeChanged:false,extractionStopped:false};
   b.resonanceFinale=f;b.storyEncounter=true;b.captureReady=false;if(id==="finale:B-03")f.nodes.forEach((n,i)=>{n.reply=newReplyEdge(n.region,f.nodes[(i+1)%f.nodes.length].region)});
   b.enemies.forEach((e,i)=>{
     e.isBoss=true;e.rotation=[];e.ultSkill=null;e.specialMeter=-10000;e.fireCd=99999;e.reflectT=0;e.wardCd=99999;
     const teamMaxHp=alive(b).reduce((n,x)=>n+x.maxhp,0);
     e.maxhp=id==="finale:B-03"?centralEchoHealth(teamMaxHp,i===0,window.State.difficulty()):Math.max(55,Math.round(teamMaxHp*(id==="finale:B-01"?.52:.25)));e.hp=e.maxhp;
     e.poiseMax=e.maxhp;e.poise=e.poiseMax;
     if(id==="finale:B-01"){
      e.finaleActor="ritual-shield";e.combatName=["仪式护盾","Ritual shield"];
      Object.assign(e,ritualStaging(b.W,b.H,b.topMargin,b.bottomMargin).shield);e.vx=e.vy=0;
     }
     else if(id==="finale:B-02"){e.finaleActor="echo";e.echoGroup=Math.floor(i/2);e.impostor=(i%2)===((f.revision+e.echoGroup)%2);e.echoObserved=0;e.echoFirstBeat=null;e.echoGap=null;
      e.echoCat=e.echoGroup===2?null:fighters[e.echoGroup]||fighters[0];e.echoHabit=e.echoGroup===2?1.40:echoHabit(e.echoCat);e.dexVerified=false;e.combatName=e.echoGroup===2?["暮铃的回应","Luna’s reply"]:[window.State.catName(e.echoCat),window.State.catName(e.echoCat)];}
     else{e.finaleActor=i===0?"central":"reply-source";e.gateIndex=i===0?-1:(i-1)*3;e.combatName=i===0?["噬忆兽","Memory Devourer"]:["噬忆兽的护盾 "+i,"Memory shield "+i];}
   });
   if(id==="finale:B-03"){for(const n of f.nodes){n.done=false;n.progress=0;}}
   mount(b);paint(b);
  }});return true;
 }
 function mount(b){
  document.getElementById("cb-finale-hud")?.remove();document.getElementById("cb-finale-compact")?.remove();document.getElementById("cb-finale-ring")?.remove();
  const el=document.createElement("section");el.id="cb-finale-hud";el.className="cb-finale-hud";
  el.innerHTML='<strong data-finale-title></strong><p data-finale-objective></p><div data-finale-count></div><div data-finale-regions hidden></div><p data-finale-warning hidden role="status"></p><button type="button" data-finale-clue aria-expanded="false"></button><button type="button" data-finale-support hidden></button><p data-finale-record hidden></p><div data-finale-focus hidden></div>';
  el.querySelector("button").onclick=()=>{
   const f=b.resonanceFinale;if(!f||f.id!=="finale:B-02")return;
   f.clueOpen=!f.clueOpen;
   paint(b);
  };
  el.querySelector("[data-finale-support]").onclick=()=>{const f=b.resonanceFinale,n=f?.nodes[f.cast?.node];if(!f||f.id!=="finale:B-01"||!n||n.done||n.supportUsed||b.done)return;n.supportUsed=true;n.openUntil=f.elapsed+4;resolveCast(f,"伙伴稳住了牵引！","Tether steadied!");/* pace r6 site 5 */f.cooldown=3.1;notice(b,"伙伴稳住牵引！","Your allies steady the tether!");b.vfx.ring(n.x,n.y,{r0:12,vr:150,life:.65,color:n.color,width:4});paint(b);};
  // On a phone the full meter panel is an intentional detail view, not a permanent
  // occluder of the enemies. The current goal and progress remain visible.
  const compact=document.createElement("button");compact.id="cb-finale-compact";compact.className="cb-finale-compact";compact.type="button";
  compact.setAttribute("aria-controls",el.id);compact.setAttribute("aria-expanded","false");
  const text=document.createElement("span"),count=document.createElement("span"),chevron=document.createElement("span");
  text.dataset.compactGoal="";count.dataset.compactCount="";chevron.className="cb-finale-chevron";chevron.setAttribute("aria-hidden","true");chevron.textContent="▾";
  compact.append(text,count,chevron);
  function toggle(open){el.classList.toggle("cb-finale-details-open",open);compact.setAttribute("aria-expanded",String(open));chevron.textContent=open?"▴":"▾";if(open)requestAnimationFrame(()=>positionObjectiveHud(el));}
  compact.onclick=()=>toggle(compact.getAttribute("aria-expanded")!=="true");
  el.addEventListener("click",event=>{if(event.target.closest?.("[data-echo]")&&matchMedia("(orientation:portrait) and (max-width:700px)").matches)toggle(false);});
  const ring=document.createElement("button");ring.id="cb-finale-ring";ring.type="button";ring.hidden=true;ring.onclick=()=>signalLuna(b);document.getElementById("battle-ui")?.append(el,compact,ring);watchObjectiveHud(el);
 }
 // A measured mismatch gives one resonance gain per distinct reply group.
 // Both manual and auto identification use this path. Repeated taps, opening
 // the record again and toggling battle mode cannot farm charge.
 function verifyEchoRecord(b,e){
  const f=b.resonanceFinale;
  if(f?.id!=="finale:B-02"||!f.probeChanged||!e.alive||e.finaleActor!=="echo"||e.echoObserved<1||!e.impostor)return false;
  e.dexVerified=true;
  if(!f.verifiedGroups.has(e.echoGroup)){
   f.verifiedGroups.add(e.echoGroup);
   const pair=b.duo,partners=pair&&[pair.a.uid,pair.b.uid].every(uid=>b.team.some(x=>x.alive&&x.cat.uid===uid));
   if(partners){
    const pledge=window.CatRelations?.memoryList?.(pair.a,pair.b)?.includes("sakura");
    b.duoCharge=Math.min(100,b.duoCharge+(pledge?30:20));
   }
   b.vfx.ring(e.x,e.y,{r0:16,vr:150,life:.55,color:"#9edcd2",width:4});
  }
  return true;
 }
 function verifyCatdex(b){
  const f=b.resonanceFinale;if(!f?.probeChanged||f.id!=="finale:B-02"||!b.autoMode)return;
  for(const e of b.liveEnemies())if(!e.dexVerified)verifyEchoRecord(b,e);
 }
 function signalLuna(b){const f=b.resonanceFinale,me=b.me();if(!f||f.id!=="finale:B-01"||b.done||!me?.alive||!f.nodes.every(n=>n.done)||f.probeChanged)return false;f.probe={x:me.x,y:me.y,uid:me.cat.uid};f.probeChanged=true;f.probeReplyAt=f.elapsed;resolveCast(f,"暮铃听见了，铃光散了！","Luna hears you — the pulse fades!");/* pace r6 site 6 */window.MorrowwishAudio?.note?.(392,.3,.12);b.vfx.ring(me.x,me.y,{r0:10,vr:120,life:.6,color:"#f6dfa1",width:4});notice(b,"你摇响了小铃。","You ring the little bell.");paint(b);return true;}
 function paint(b){
  const f=b.resonanceFinale,el=document.getElementById("cb-finale-hud");if(!el||!f)return;
  verifyCatdex(b);
  const set=(sel,t)=>{const n=el.querySelector(sel);if(n&&n.textContent!==t)n.textContent=t;};
  set("[data-finale-title]",tr(...sceneTitle[f.id]));
  const first=f.id==="finale:B-01",second=f.id==="finale:B-02";
   if(first){
    const shield=b.enemies.find(e=>e.finaleActor==="ritual-shield"),goal=tr("击破仪式护盾，打断暮铃施法","Break the ritual shield to interrupt Luna's spell"),hp=shield?Math.ceil(100*shield.hp/shield.maxhp):0,status=tr("护盾 ","Shield ")+hp+"%";
    set("[data-finale-objective]",goal);set("[data-finale-count]",status);el.dataset.phase="duel";
    const enemyName=document.getElementById("wild-name");if(enemyName)enemyName.textContent=tr("仪式护盾","Ritual shield");
    for(const selector of ["[data-finale-regions]","[data-finale-support]","[data-finale-clue]","[data-finale-record]","[data-finale-focus]"])el.querySelector(selector).hidden=true;
    const warning=el.querySelector("[data-finale-warning]");paintWarning(f,warning,f.cast?tr("铃光将爆发，离开红圈！","Bell pulse incoming — leave the red circle!"):"");
    const ring=document.getElementById("cb-finale-ring");if(ring)ring.hidden=true;
    const compact=document.getElementById("cb-finale-compact");if(compact){const label=f.cast?tr("躲开铃光 · 击破护盾","Dodge pulse · Break shield"):tr("击破仪式护盾","Break ritual shield");compact.querySelector("[data-compact-goal]").textContent=label;compact.querySelector("[data-compact-count]").textContent=hp+"%";compact.setAttribute("aria-label",goal+" · "+status);}return;
   }
  if(f.id==="finale:B-03"){
   const core=b.enemies.find(e=>e.finaleActor==="central"),lit=f.nodes.filter(n=>n.done).length;
   const goal=core?.alive?(lit===6?tr("六铃共鸣！全力攻击噬忆兽","Six bells in harmony! Strike the Devourer"):tr("攻击噬忆兽，铃光会随战斗自动回应","Attack the Devourer — bells respond as you fight")):tr("噬忆兽已击败，星铃正在回应","Devourer defeated — the Star Bell answers");
   const progress=tr("古铃 ","Bells ")+lit+"/6";
   set("[data-finale-objective]",goal);set("[data-finale-count]",progress);el.dataset.phase="resonance";
   const enemyName=document.getElementById("wild-name");if(enemyName)enemyName.textContent=tr("噬忆兽","Memory Devourer");
   for(const selector of ["[data-finale-regions]","[data-finale-support]","[data-finale-clue]","[data-finale-record]","[data-finale-focus]"])el.querySelector(selector).hidden=true;
   const warning=el.querySelector("[data-finale-warning]");paintWarning(f,warning,f.cast?tr("离开红圈！","Dodge the red circle!"):"");
   const ring=document.getElementById("cb-finale-ring");if(ring)ring.hidden=true;
   const compact=document.getElementById("cb-finale-compact");if(compact){compact.querySelector("[data-compact-goal]").textContent=f.cast?tr("闪避 · 攻击噬忆兽","Dodge · strike Devourer"):core?.alive?tr("攻击噬忆兽","Strike Devourer"):tr("星铃回应","Star Bell answers");compact.querySelector("[data-compact-count]").textContent=progress;compact.setAttribute("aria-label",goal+" · "+progress);}
   return;
  }
  const enemyName=document.getElementById("wild-name");
  el.dataset.phase=first?"tethers":second?"recognition":"resonance";
  if(enemyName)enemyName.textContent=first?tr("暮铃","Luna"):second?tr("辨认虚假影像","Identify the false copies"):tr("噬忆兽","Memory Devourer");
  const next=f.nodes.find(node=>!node.done),nodeName=n=>tr(...finaleNodeLabel(f.id,n,f.nodes.indexOf(n)));
  const effect=next&&f.id==="finale:B-03"?regionalEffects(b,next.region):null;
  const bonus=effect?" · "+tr("协作 "+effect.required.toFixed(1)+"秒 / 失守伤害 "+effect.pulseDamage,"Hold "+effect.required.toFixed(1)+"s / unguarded damage "+effect.pulseDamage)+(effect.gardenLevel?tr(" · 家园等级 "," · Garden Lv.")+effect.gardenLevel:""):"";
  const reply=next?tr(...REPLY_OBJECTIVES[next.region])+bonus:tr("六地的回铃击弱了中央回响。趁现在攻击！","All six replies weakened the central echo. Strike now!");
  set("[data-finale-objective]",first?(!next?(f.secondChime?tr("暮铃已认出现在的你，正在关闭仪式。","Luna recognizes you as you are now. She is stopping the ritual."):tr("摇响小铃，让暮铃听见你们的暗号。","Ring the little bell so Luna hears your shared signal.")):next.openUntil>f.elapsed?tr("攻击发光的"+nodeName(next)+"！","Attack the glowing "+nodeName(next)+"!"):tr("躲开红圈，等"+nodeName(next)+"发光再攻击。","Dodge the red circle, then attack "+nodeName(next)+" when it glows.")):second?(f.probeChanged?tr("攻击没有跟随你回应的紫色影像。","Attack the purple copies that do not respond to your new position."):tr("走到另一边，看哪些影像会跟随你转身。","Move to the other side to see which images turn toward you.")):next?(next.reply?.cleared?tr("站在金色光圈内约2秒，让三座古铃亮起。","Stay inside the golden circle for about two seconds to light three bells."):tr("走进金色光圈，攻击其中的护盾。","Enter the golden circle and attack the shield inside it.")):exposed(b,f)?tr("六座古铃已亮，攻击中央噬忆兽！","All six bells are lit. Attack the Memory Devourer!"):tr("噬忆兽正在恢复护盾，等待下一次破绽。","The shield is returning. Wait for the next opening."));
  set("[data-finale-count]",first?tr("记忆锁已切断 ","Locks broken ")+f.nodes.filter(n=>n.done).length+"/"+f.nodes.length:second?tr("虚假影像已消除 ","False copies cleared ")+f.confirmed.size+"/"+f.echoGroups:tr("古铃已亮 ","Bells lit ")+f.nodes.filter(n=>n.done).length+"/6"+(next?.reply?.cleared?tr(" · 唤醒进度 "," · Lighting ")+Math.min(100,Math.floor(100*next.progress/(next.required||2)))+"%":""));
  const ring=document.getElementById("cb-finale-ring");if(ring){ring.hidden=!first||!!next||f.probeChanged||b.autoMode;ring.textContent=tr("摇响小铃","Ring the little bell");}
  const regionStatus=el.querySelector("[data-finale-regions]"),warning=el.querySelector("[data-finale-warning]");
  regionStatus.hidden=second||f.id==="finale:B-03";
  if(!second){
   if(!regionStatus.children.length)for(const n of f.nodes){const item=document.createElement("div"),label=document.createElement("span"),meter=document.createElement("meter");meter.min=0;meter.max=100;item.append(label,meter);regionStatus.append(item);}
   for(const [i,n] of f.nodes.entries()){const item=regionStatus.children[i],label=item.firstChild,meter=item.lastChild;const name=nodeName(n),gate=b.enemies.find(e=>e.finaleActor==="gate"&&e.gateIndex===i),hp=first?lockHealthPercent(gate,n.done):n.done?100:Math.min(100,Math.round(100*n.progress/(n.required||2)));label.textContent=name+(n.done?(first?tr(" · 已切断"," · Broken"):tr(" · 已点亮"," · Lit")):"");meter.value=hp;meter.setAttribute("aria-label",name+" "+hp+"%");item.classList.toggle("is-threatened",f.cast?.node===i);item.classList.toggle("is-secured",n.done);}
  }
  if(second){warning.hidden=true;}else{const n=f.cast&&f.nodes[f.cast.node];paintWarning(f,warning,f.cast?(n?(first?tr("牵引预警：离开标记圈 ","Tether warning: leave the marked circle "):tr("铃声来袭：守护 ","Incoming pulse: protect "))+nodeName(n):tr("中央回响：离开预警范围","Central echo: leave the marked area")):"");}
  const compact=document.getElementById("cb-finale-compact");
  if(compact){
   const goal=!warning.hidden&&f.cast?.node>=0?(first?tr("闪避："+nodeName(f.nodes[f.cast.node]),"Dodge "+nodeName(f.nodes[f.cast.node])):tr("保护铃光","Protect the bell light")):
    first?(!next?tr("摇响小铃","Ring the little bell"):tr("闪避后击破牵引","Dodge · break tether")):
    second?(f.probeChanged?tr("攻击错误回响","Strike false replies"):tr("移动并比较回应","Move · compare replies")):
    next?(next.reply?.cleared?tr("守住铃光","Hold the bell light"):tr("击破复制声源","Break copied source")):tr("攻击中央回响","Strike central echo");
   const label=compact.querySelector("[data-compact-goal]"),count=compact.querySelector("[data-compact-count]"),progress=el.querySelector("[data-finale-count]").textContent;
   if(label.textContent!==goal)label.textContent=goal;if(count.textContent!==progress)count.textContent=progress;
   const detail=el.querySelector("[data-finale-objective]").textContent;
   const accessible=tr("终章目标 · ","Finale objective · ")+detail+" · "+progress+" · "+tr("展开或收起详情","Show or hide details");
   if(compact.getAttribute("aria-label")!==accessible)compact.setAttribute("aria-label",accessible);
  }
  const support=el.querySelector("[data-finale-support]"),threatened=f.nodes[f.cast?.node];support.hidden=!first||!threatened||threatened.done||threatened.supportUsed;support.textContent=tr("请求伙伴支援","Call for ally support");
  const clue=el.querySelector("[data-finale-clue]");
  clue.hidden=true;
  clue.textContent=f.clueOpen?tr("收起图鉴","Close Catdex"):tr("查看图鉴记录","Check Catdex record");
  clue.setAttribute("aria-expanded",String(f.clueOpen));
  const focus=el.querySelector("[data-finale-focus]");
  focus.hidden=!second||!f.probeChanged||b.autoMode;
  if(!focus.hidden){const candidates=b.liveEnemies().filter(e=>e.echoObserved&&e.finaleActor==="echo");const signature=candidates.map(e=>e.i).join(",");if(focus.dataset.signature!==signature){focus.dataset.signature=signature;focus.replaceChildren();for(const e of candidates){const button=document.createElement("button");button.type="button";button.dataset.echo=String(e.i);button.onclick=()=>{if(b.done||!e.alive||e.echoGap===null)return;b._lockIdx=e.i;if(e.impostor&&e.echoObserved){const verified=verifyEchoRecord(b,e);notice(b,verified?"识别正确！共鸣蓄力增加。":"发现不一致的节拍，试着击破这道回响！",verified?"Correct identification! Resonance gained.":"A mismatched rhythm! Try breaking this echo.");b.vfx.ring(e.x,e.y,{r0:16,vr:150,life:.55,color:"#9edcd2",width:4});}else wrongReply(b,e);paint(b)};focus.append(button);}}for(const button of focus.children){const i=Number(button.dataset.echo),group=Math.floor(i/2);button.textContent=tr(["上","中","下"][group]+(i%2?"右":"左"),["Top","Mid","Bottom"][group]+(i%2?" R":" L"));button.setAttribute("aria-pressed",String(b._lockIdx===i));}}
  const record=el.querySelector("[data-finale-record]");
  record.hidden=true;
  if(!record.hidden){
   const groups=[0,1,2].filter(group=>!f.confirmed.has(group));
   const entries=groups.map(group=>{
    const echoes=b.enemies.filter(e=>e.echoGroup===group);
    const cat=echoes[0]?.echoCat;
    const area=group===0?tr("上方","Upper pair"):group===1?tr("中间","Middle pair"):tr("下方","Lower pair");
    if(group===2){const beats=echoes.map(e=>e.echoGap===null?"…":e.echoGap.toFixed(2)+(e.dexVerified?" ×":""));return area+" · "+tr("暮铃：第二次铃坠轻响应间隔 1.40 秒","Luna: the second pendant tap follows after 1.40s")+" · "+beats.join(" / ")+"s";}
    if(!cat||!(window.State.S.dex?.[cat.species]>0))return area+" · "+tr("图鉴暂无记录","No Catdex record");
    const intervals=echoes.map(e=>e.echoGap===null?"…":e.echoGap.toFixed(2)+(e.dexVerified?" ×":""));
    return area+" · "+window.State.catName(cat)+" · "+tr("习惯 ","Habit ")+echoHabit(cat).toFixed(2)+"s · "+intervals.join(" / ")+"s";
   });
   record.textContent=[tr("按从左到右比较实测节拍；每组首次验证获得合击蓄力，对错误回响伤害 +25%。","Compare beats left to right. Each newly verified group charges the duo and adds 25% damage against its false reply."),...entries].join(" · ");
  }
 }
 function points(b){
  const f=b.resonanceFinale,old=f.nodes;
  f.nodes=finaleNodes(f.id,b.W,b.H,b.topMargin,b.bottomMargin).map((n,i)=>({...n,integrity:old[i].integrity,progress:old[i].progress,required:old[i].required,done:old[i].done,reply:old[i].reply,openUntil:old[i].openUntil,hits:old[i].hits,away:old[i].away,awayLost:old[i].awayLost,supportUsed:old[i].supportUsed,hitGraceUntil:old[i].hitGraceUntil}));
  if(f.cast){const n=f.nodes[f.cast.node];if(n){f.cast.x=n.x;f.cast.y=n.y;}else{const me=b.me();if(me){f.cast.x=me.x;f.cast.y=me.y;}}const actor=b.liveEnemies().find(e=>e.finaleActor==="muling"||e.finaleActor==="central");if(actor){f.cast.fromX=actor.x;f.cast.fromY=actor.y;}}
 }
 const resize=BP.onResize;
 BP.onResize=function(...args){const r=resize.call(this,...args);if(this.resonanceFinale)points(this);return r;};
 const ai=BP.updateEnemyAI;
 BP.updateEnemyAI=function(dt,e,me){
  const f=this.resonanceFinale;if(!f)return ai.call(this,dt,e,me);
  if(e.finaleActor==="ritual-shield"){
   Object.assign(e,ritualStaging(this.W,this.H,this.topMargin,this.bottomMargin).shield);e.vx=e.vy=e.kbx=e.kby=0;e.pose="idle";return;
  }
  if(e.finaleActor==="gate"||e.finaleActor==="reply-source"){const n=f.nodes[e.gateIndex];e.x=n.x;e.y=n.y;e.vx=e.vy=0;e.pose="idle";return;}
  if(e.finaleActor==="echo"){
   const area=this.H-this.topMargin-this.bottomMargin;
   const offset=Math.max(.16,Math.min(.23,100/this.W));
   e.x=this.W*(.5+(e.i%2===0?-offset:offset));e.y=this.topMargin+area*(.19+e.echoGroup*.30);e.vx=e.vy=0;e.pose="idle";
   return;
  }
  e.rotation=[];e.ultSkill=null;e.specialMeter=-10000;e.fireCd=99999;e.wardCd=99999;
  ai.call(this,dt,e,me);
  e.fireCd=99999;
 };
 function wrongReply(b,e){const f=b.resonanceFinale;if(!f||f.elapsed<f.wrongUntil)return;f.wrongUntil=f.elapsed+2.5;f.wrongCount++;const me=b.me();if(me?.alive){const angle=Math.atan2(me.y-e.y,me.x-e.x);b.spawnProj(e.x,e.y,angle,215,Math.max(8,me.maxhp*.15),"wild","#f2afbc",8,"ball",{element:"dark",isBasic:true});}notice(b,"这次节拍没对上！避开回响，再听一次。","Not quite! Dodge the echo and listen to its rhythm again.");b.vfx.ring(e.x,e.y,{r0:18,vr:160,life:.55,color:"#f2afbc",width:4});}
 // Luna is only an inert movement anchor during recognition, never an attack target.
 const autoBasic=BP.autoBasicAttack,gambits=BP.evalGambits;
 BP.autoBasicAttack=function(f,tgt){return autoBasic.call(this,f,tgt);};
 BP.evalGambits=function(f,tgt,...args){return gambits.call(this,f,tgt,...args);};
 const hurt=BP.hurtEnemy;
 BP.hurtEnemy=function(e,dmg,...args){
  const f=this.resonanceFinale;if(!f)return hurt.call(this,e,dmg,...args);
  if(f.id==="finale:B-01"){
   if(e.finaleActor!=="ritual-shield"||f.extractionStopped||!e.alive)return 0;
   const hp0=e.hp,r=hurt.call(this,e,dmg,...args);noteHit(f,e,hp0);
   if(ritualInterrupted(e)){
    f.extractionStopped=true;f.probeChanged=true;f.shieldBroken=true;
    resolveCast(f,"护盾破碎，铃光散了！","Shield broken — the pulse fizzles!");/* pace r6 site 1 */notice(this,"护盾破碎，施法暂时中断。","The shield breaks. The spell pauses.");this.startCaptureSeq();
   }
   paint(this);return r;
  }
  if(e.finaleActor==="central"){
   if(!e.alive||!(dmg>0))return 0;
   const lit=f.nodes.filter(n=>n.done).length;
   const hp0=e.hp,r=hurt.call(this,e,dmg*(window.State.difficulty()==='casual'?.17:1)*(1+lit*.035),...args);noteHit(f,e,hp0);
   advanceHealthReplies(f.nodes.map(n=>n.reply),e.hp/e.maxhp,0,f.elapsed);
   if(!e.alive){resolveCast(f,"噬忆兽倒下，回响散了！","The Devourer falls — the echo fades!");/* pace r6 site 2 */this.projectiles=[];paint(this);}
   return r;
  }
  if(e.finaleActor==="gate"){const n=f.nodes[e.gateIndex];if(n!==f.nodes.find(x=>!x.done)||!(n.openUntil>f.elapsed)||args[2]||!(dmg>0))return 0;n.hits=(n.hits||0)+1;const need=window.State.difficulty()==="casual"?1:2;if(n.hits<need){e.hp=Math.max(1,Math.round(e.maxhp*(need-n.hits)/need));paint(this);this.vfx.ring(n.x,n.y,{r0:12,vr:100,life:.4,color:n.color,width:3});return 0;}dmg=Math.max(dmg,e.maxhp*20);}
  if(e.finaleActor==="reply-source"){const n=f.nodes[e.gateIndex];if(!n||f.nodes.find(x=>!x.done)!==n||!alive(this).some(x=>distance(x,n)<=82))return 0;}
  if(e.finaleActor==="echo"&&(!e.impostor||e.echoObserved<1)){
    // A premature or incorrect hit cannot remove a genuine reply.
    if(!this.autoMode&&this._lockIdx===e.i&&!args[2]&&!args[3]&&f.elapsed>=f.wrongUntil){
      wrongReply(this,e);
    }
    return 0;
  }
  // An automatic strike can arrive on the same frame as a measured reply or
  // mode switch. Verify the observed record before damage can remove that
  // group; paint() alone is too late when a fast hit defeats the echo.
  if(e.finaleActor==="echo"&&this.autoMode&&f.probeChanged)verifyEchoRecord(this,e);
  const r=hurt.call(this,e,e.finaleActor==="echo"&&e.dexVerified?dmg*1.25:dmg,...args);
  if(e.finaleActor==="reply-source"&&!e.alive){const n=f.nodes[e.gateIndex];for(const member of f.nodes.slice(e.gateIndex,e.gateIndex+3))clearReplySource(member.reply,f.elapsed);this.vfx.ring(n.x,n.y,{r0:15,vr:160,life:.6,color:n.color,width:4});paint(this);}
  if(e.finaleActor==="gate"&&!e.alive){
    const n=f.nodes[e.gateIndex];n.done=true;n.integrity=Math.max(1,n.integrity);
    const broken=f.nodes.filter(n=>n.done).length;
    if(broken===2)notice(this,"防护节点正在松动，最后的锁仍在暮铃手里。","The protection nodes are loosening. Luna still holds the final lock.");
    if(f.cast?.node===e.gateIndex)resolveCast(f,"牵引已切断！","Tether cut!");/* pace r6 site 3 */
    this.vfx.ring(n.x,n.y,{r0:18,vr:200,life:.55,color:n.color,width:5});paint(this);
    if(f.nodes.every(n=>n.done)){if(f.cast)resolveCast(f,"牵引已切断！","Tether cut!");/* pace r6 site 4 */const me=this.me();if(me)f.probe={x:me.x,y:me.y,uid:me.cat.uid};notice(this,"换一个位置，让两声铃音回应暮铃。","Move to a new position and let the two chimes reach Luna.");}
  }
  if(e.finaleActor==="echo"&&e.impostor&&!e.alive){
   f.confirmed.add(e.echoGroup);for(const other of this.enemies)if(other.echoGroup===e.echoGroup&&!other.impostor){other.alive=false;other.hp=0;}
   paint(this);
  }
  return r;
 };
 // All automatic targeting paths share the same phase-specific eligibility.
 function eligibleTarget(b,e){
  if(!e?.alive)return false;
  const f=b.resonanceFinale;if(!f)return true;
  if(f.id==="finale:B-01")return e.finaleActor==="ritual-shield"&&!f.extractionStopped;
  if(f.id==="finale:B-02")return e.finaleActor==="echo"&&f.probeChanged&&e.echoObserved>=1&&e.impostor;
   return e.finaleActor==="central";
 }
 const command=BP.commandedTarget;
 BP.commandedTarget=function(x,y){
  if(!this.resonanceFinale||!this.autoMode&&this.resonanceFinale.id==="finale:B-02")return command.call(this,x,y);
  const f=this.resonanceFinale;
  if(f.id==='finale:B-01'&&f.cast?.node>=0){const threatened=this.liveEnemies().find(e=>e.gateIndex===f.cast.node&&eligibleTarget(this,e));if(threatened)return threatened;}
  const current=command.call(this,x,y);
  if(eligibleTarget(this,current))return current;
  if(this.commandTarget)this.commandTarget=null;
  return this.nearestEnemy(x,y);
 };
 const exception=BP.focusException;
 BP.focusException=function(fighter,focus){
  const target=exception.call(this,fighter,focus);
  return this.resonanceFinale&&this.autoMode&&!eligibleTarget(this,target)?null:target;
 };
 const unwarded=BP.unwardedTarget;
 BP.unwardedTarget=function(fighter,target){
  const chosen=unwarded.call(this,fighter,target);
  return this.resonanceFinale&&this.autoMode&&!eligibleTarget(this,chosen)?target:chosen;
 };
 const locked=BP.lockedEnemy;
 BP.lockedEnemy=function(){const e=locked.call(this),f=this.resonanceFinale;if(!f||!e||!this.autoMode&&f.id==="finale:B-02")return e;if(!eligibleTarget(this,e)){this._lockIdx=null;return null;}return e;};
 const nearest=BP.nearestEnemy;
 BP.nearestEnemy=function(x,y){
  const f=this.resonanceFinale;if(!f||!this.autoMode&&f.id==="finale:B-02")return nearest.call(this,x,y);
  let list=this.liveEnemies().filter(e=>eligibleTarget(this,e));
  if(f.id==="finale:B-01"&&f.cast?.node>=0){const threatened=list.find(e=>e.gateIndex===f.cast.node);if(threatened)return threatened;}
  return list.sort((a,c)=>Math.hypot(x-a.x,y-a.y)-Math.hypot(x-c.x,y-c.y))[0]||((f.id==="finale:B-02"&&!f.probeChanged)?this.liveEnemies()[0]:f.id==="finale:B-01"&&f.nodes.every(n=>n.done)?this.liveEnemies().find(e=>e.finaleActor==="muling"):f.id==="finale:B-03"?this.liveEnemies().find(e=>e.finaleActor==="central"):null)||null;
 };
 function castPulse(b,f){
  if(resolving(f))return;/* pace r6 guard 3 (unused path today): no new warning over a resolution line */
  const n=f.nodes.find(n=>!n.done);
  const actor=b.liveEnemies().find(e=>e.finaleActor==="muling"||e.finaleActor==="central");
  if(!actor)return;
  if(n){const broken=f.nodes.filter(n=>n.done).length;f.cast={node:f.nodes.indexOf(n),remaining:1.8,x:n.x,y:n.y,fromX:actor.x,fromY:actor.y,style:f.id==="finale:B-01"&&f.cycle%2===1?"chain":"pulse"};f.cycle++;}
  else{const me=b.me();if(me)f.cast={node:-1,remaining:1.05,x:me.x,y:me.y};}
 }
 function releasePulse(b,f,c){
  const n=f.nodes[c.node],r=c.radius||56;
  if(n?.done)return;
  const guards=alive(b).filter(x=>distance(x,c)<=r);
  
  if(n&&!n.done&&f.id==="finale:B-01"&&(!guards.includes(b.me())||b.me()?.inv>0)){n.openUntil=f.elapsed+4;notice(b,"牵引露出破绽！","The tether is exposed!");}
  if(n&&f.id==="finale:B-03"&&guards.length)n.hitGraceUntil=f.elapsed+1;
  for(const cat of guards)b.resolveHit(cat,"wild",{element:"dark",kind:"aoe",isBasic:false},Math.max(4,cat.maxhp*(c.power||.06)),cat.x,cat.y);
  if(c.style==="chain"){const dx=c.x-c.fromX,dy=c.y-c.fromY,len=Math.hypot(dx,dy)||1;for(const cat of alive(b)){if(guards.includes(cat))continue;const t=clamp(((cat.x-c.fromX)*dx+(cat.y-c.fromY)*dy)/(len*len),0,1);if(Math.hypot(cat.x-(c.fromX+dx*t),cat.y-(c.fromY+dy*t))<24)b.resolveHit(cat,"wild",{element:"dark",kind:"aoe",isBasic:false},Math.max(6,cat.maxhp*(c.chainPower||.09)),cat.x,cat.y);}}
  paint(b);
  window.MorrowwishAudio?.effect?.("discover");
  b.vfx.ring(c.x,c.y,{r0:12,vr:220,life:.55,color:"#ddc095",width:6});
 }
 function tick(b,dt){
  const f=b.resonanceFinale;if(!f||b.done)return;
  if(f.root!==window.State.S||!host()?.isCurrentAction?.(f.token)||host()?.view()?.current?.id!==f.id){b.finish(false);return;}
  if(b.captureSeq||b.duoCinematic||b.ultCinematic||b.game.battleHelpOpen||b.coachHoldsEnemies?.())return;
  const d=clamp(dt*(b.tempoScale??.64),0,.06);f.elapsed+=d;
  if(f.replyQueue?.length&&f.elapsed>=f.replyQueue[0].at){const response=f.replyQueue.shift();const node=f.nodes.find(n=>n.region===response.region);if(node){window.MorrowwishAudio?.note?.(REPLY_TONES[REGIONS.indexOf(node.region)],.38,.12);b.vfx.ring(node.x,node.y,{r0:12,vr:150,life:.65,color:node.color,width:4});}}
  // Count only active simulation time; do not trap a player in a stalled encounter.
  if(f.elapsed>145){b._timeCapLoss=true;f.timedOut=true;b.finish(false);return;}
  if(f.id==="finale:B-02"){
   const me=b.me();if(!me?.alive)return;
   if(!f.probe)f.probe={x:me.x,y:me.y,uid:me.cat.uid};
   if(!f.probeChanged&&f.probe.uid!==me.cat.uid)f.probe={x:me.x,y:me.y,uid:me.cat.uid};
   if(!f.probeChanged&&Math.hypot(me.x-f.probe.x,me.y-f.probe.y)>=48){
    f.probeChanged=true;f.extractionStopped=true;f.cooldown=Math.max(f.cooldown||0,f.elapsed+1);/* human pace v2 C2: the first impostor volley is told 1 s ahead too */
    for(const e of b.liveEnemies()){e.echoObserved=1;e.echoGap=0;e.replyAt={x:me.x,y:me.y};if(!e.impostor)b.vfx.ring(e.x,e.y,{r0:10,vr:150,life:.6,color:"#f6dfa1",width:4});}
    notice(b,"暮铃：是我压住了他们的声音。我把它停了！小心！","Luna: I drowned out their voices. I've stopped it! Watch out!");
    paint(b);
   }
   /* human pace v2 C2: 1 s before each impostor volley, a closing ring marks every impostor that is about to fire */if(f.probeChanged&&f.impostorTellAt!==f.cooldown&&f.elapsed>=f.cooldown-1){f.impostorTellAt=f.cooldown;for(const e of b.liveEnemies().filter(e=>e.impostor))b.vfx.ring(e.x,e.y,{r0:16,vr:24,life:1.5,color:"#ccbbeb",width:4});}
   if(f.probeChanged&&f.elapsed>=f.cooldown){f.cooldown=f.elapsed+3.5;for(const e of b.liveEnemies().filter(e=>e.impostor)){const angle=Math.atan2(me.y-e.y,me.x-e.x);b.spawnProj(e.x,e.y,angle,185,e.dmg*.45,"wild","#ccbbeb",7,"ball",{element:e.element,isBasic:true});}paint(b);}
   return;
  }
  if(f.id==="finale:B-01"){
   if(f.extractionStopped)return;
   // Luna channels predictable pulses at the player's current position. Auto
   // and manual play attack the same real shield; no damage is routed to Luna.
   if(f.cast){f.cast.remaining-=d;if(f.cast.remaining<=0){
    const c=f.cast;f.cast=null;f.cooldown=2.4;
    for(const cat of alive(b))if(distance(cat,c)<=56)b.resolveHit(cat,"wild",{element:"dark",kind:"aoe",isBasic:false},Math.max(4,cat.maxhp*.055),cat.x,cat.y);
    b.vfx.ring(c.x,c.y,{r0:12,vr:180,life:.55,color:"#edc08d",width:5});paint(b);
   }}else if((f.cooldown-=d)<=0){const me=b.me(),shield=b.enemies.find(e=>e.finaleActor==="ritual-shield");/* pace r6 guard 1: no warned pulse the next hit cancels */if(nextHitEnds(f,shield)||resolving(f)){f.cooldown=.25;}else if(me?.alive){f.cast={node:-1,x:me.x,y:me.y,remaining:1.5};paint(b);}}
   return;
  }

   if(f.id!=="finale:B-03")return;
   const core=b.enemies.find(e=>e.finaleActor==="central");if(!core)return;
   const lit=advanceHealthReplies(f.nodes.map(n=>n.reply),core.hp/core.maxhp,d,f.elapsed);
   for(const n of f.nodes){n.done=n.reply.done;n.progress=n.reply.progress;n.required=1.5;}
   if(lit.length){
    for(const i of lit){const n=f.nodes[i];b.vfx.ring(n.x,n.y,{r0:15,vr:200,life:.8,color:n.color,width:4});}
    core.dmg*=Math.pow(.94,lit.length);
    for(const cat of alive(b)){const bonus=Math.ceil(cat.maxhp*(window.State.difficulty()==='casual'?.025:.045)*lit.length);const ceiling=autoErosion(b)?Math.max(cat.hp,cat.maxhp*(f.echoCeiling??1)):cat.maxhp;cat.hp=Math.min(ceiling,cat.hp+bonus);}
    const actors=b.team.filter(c=>c.alive).map(c=>c.cat?.storyActor).filter(Boolean);
    f.replyQueue=[...(f.replyQueue||[]),...lit.map((i,j)=>({region:f.nodes[i].region,at:f.elapsed+j*.20}))].sort((a,c)=>a.at-c.at);
    notice(b,...(f.nodes.every(n=>n.done)?["六地铃声合而为一！","All six bells ring as one!"]:memoryReply(f.nodes[lit[0]].region,actors)));paint(b);
   }
   if(f.coreStart==null&&validReplyProof(REGIONS,f.nodes.map(n=>replyProof(n.reply)),f.elapsed)){f.coreStart=f.elapsed;paint(b);}
   if(!core.alive){if(f.coreStart!=null)b.startCaptureSeq();return;}
   // A visible arena-wide echo adds sustained pressure independently of dodgeable pulses.
   /* human pace v2 C2: the arena-wide echo is told 1 s ahead: a ring spreads from the core and round each cat */if(window.State.difficulty()==='casual'&&f.attritionTellAt!==(f.nextAttrition||5)&&f.elapsed>=(f.nextAttrition||5)-1){f.attritionTellAt=f.nextAttrition||5;b.vfx.ring(core.x,core.y,{r0:20,vr:180,life:1.5,color:"#bba2df",width:3});for(const cat of alive(b))b.vfx.ring(cat.x,cat.y,{r0:30,vr:-12,life:1.5,color:"#bba2df",width:2});}
   if(window.State.difficulty()==='casual'&&f.elapsed>=(f.nextAttrition||5)){
    f.nextAttrition=f.elapsed+4;
    const phase=core.hp/core.maxhp<=.3?3:core.hp/core.maxhp<=.6?2:1;
    for(const cat of alive(b))b.resolveHit(cat,"wild",{element:"dark",kind:"aoe",isBasic:false},cat.maxhp*(phase===3?.085:phase===2?.07:.055),cat.x,cat.y);
    if(autoErosion(b)&&f.elapsed>=20){
     if(f.echoCeiling==null)notice(b,"侵蚀回响正在压低可恢复生命！","Eroding echoes are reducing recoverable health!");
     f.echoCeiling=clamp(1-(f.elapsed-20)*.014,.40,1);
     for(const cat of alive(b)){
      const drain=Math.min(cat.maxhp*.065,Math.max(0,cat.hp-cat.maxhp*f.echoCeiling));
      if(drain<=0)continue;
      cat.hp-=drain;cat.hitFlash=.14;
      if(b._obs)b._obs.dmgTaken+=drain;
      b.floater(cat.x,cat.y-26,"-"+Math.round(drain),"#d3a9ef",15,true);
      b.vfx.ring(cat.x,cat.y,{r0:8,vr:85,life:.45,color:"#bba2df",width:3});
     }
    }
    b.vfx.ring(core.x,core.y,{r0:20,vr:320,life:.7,color:"#bba2df",width:4});
   }
   if(f.cast){f.cast.remaining-=d;if(f.cast.remaining<=0){const c=f.cast;f.cast=null;releasePulse(b,f,c);f.cooldown=window.State.difficulty()==='casual'?(c.phase===3?2.1:c.phase===2?2.4:2.8):(c.phase===3?1.35:c.phase===2?1.9:2.6);}}
   else if((f.cooldown-=d)<=0&&(nextHitEnds(f,core)||resolving(f))){f.cooldown=.25;}/* pace r6 guard 2: no warned pulse the killing hit cancels */
   else if(f.cooldown<=0){const me=b.me();if(me?.alive){const phase=core.hp/core.maxhp<=.3?3:core.hp/core.maxhp<=.6?2:1;if(phase>(f.bossPhase||1))notice(b,...(phase===3?["噬忆兽狂暴了！","The Devourer is enraged!"]:["噬忆兽的回响正在增强！","The Devourer's echoes intensify!"]));f.bossPhase=phase;f.cast={node:-1,remaining:phase===3?1:1.2,x:me.x,y:me.y,phase,radius:phase===1?56:phase===2?68:80,power:window.State.difficulty()==='casual'?(phase===1?.045:phase===2?.06:.08):(phase===1?.06:phase===2?.085:.11),chainPower:window.State.difficulty()==='casual'?.06:.09,style:phase>=2&&++f.cycle%2===0?"chain":"pulse",fromX:core.x,fromY:core.y};paint(b);}}

 }
 /* scorer B pace r2 (class fix): a warning whose text lives as long as the cast gets the cast stretched, the first time it shows, to at least its reading time + 0.1 s; the cast is never shortened, so the 1 s telegraph stays */
 /* pace r6 (scorer B on pace-starbell-5: "Bell pulse incoming" up 0.20 s, then the shield broke and hid it). Class: no warning in
    a fight may vanish before its reading time because its cast ended early. (1) No warned cast starts when the next hit already
    ends it (nextHitEnds). (2) A cast cancelled while its warning shows is resolved, not hidden: the warning is replaced by a short
    resolution line held for its reading time (and carried over the fight end by the text keeper). */
 function nextHitEnds(f,e){return !!e&&e.alive!==false&&e.hp>0&&e.hp<=Math.max(f.hitMax||0,e.maxhp*.02);}
 function noteHit(f,e,before){const dealt=before-e.hp;if(dealt>0&&dealt<=e.maxhp*.15)f.hitMax=Math.max(f.hitMax||0,dealt);}/* review r6 #1: an Ultimate or counter (over 15% max hp) is not the next ordinary hit, so it never stops the pulses for the rest of the fight */
 function resolveCast(f,zh,en){const c=f.cast;f.cast=null;if(c&&c._paced){const P=window.SBPace,text=tr(zh,en);f.resolve={zh,en,until:performance.now()+(P?.rt?P.rt(text):2500)+150};}}
 function resolving(f){return !!f.resolve&&performance.now()<f.resolve.until;}
 function paintWarning(f,el,text){
  if(f.cast&&text){if(el.dataset.sbResolution){delete el.dataset.sbResolution;}el.hidden=false;if(el.textContent!==text)el.textContent=text;paceCast(f,text,el);return;}
  if(resolving(f)){const t=tr(f.resolve.zh,f.resolve.en);el.dataset.sbResolution="1";el.hidden=false;if(el.textContent!==t){window.SBPace?.resolved?.(el);el.textContent=t;}window.SBPace?.keep?.(el,{slot:"finres"});return;}
  if(el.dataset.sbResolution)delete el.dataset.sbResolution;el.hidden=true;el.textContent="";}
 function paceCast(f,text,el){if(el&&text)window.SBPace?.keep?.(el,{slot:"finale"});/* scorer B pace r3: the warning is also timed by the text keeper, which carries it over if a scene change takes it early */if(!f.cast||f.cast._paced||!text)return;f.cast._paced=true;const P=window.SBPace;if(!P?.rt)return;const need=P.rt(text)/1000+.1;if(f.cast.remaining<need)f.cast.remaining=need;}
 const update=BP.update;
 BP.update=function(dt){const r=update.call(this,dt);/* review C2-5: while a story page or text hold freezes the fight, the finale clock, echoes and loss cap freeze too */if(this.resonanceFinale&&!this._sbTextHold&&!this.sbStoryHold?.())tick(this,dt);return r;};
 const capture=BP.startCaptureSeq;
 BP.startCaptureSeq=function(){
  const f=this.resonanceFinale;if(!f)return capture.call(this);
  const success=f.id==="finale:B-01"?f.shieldBroken&&f.extractionStopped&&ritualInterrupted(this.enemies.find(e=>e.finaleActor==="ritual-shield")):f.id==="finale:B-02"?f.extractionStopped&&f.confirmed.size===f.echoGroups:f.nodes.every(n=>n.done&&n.integrity>0)&&validReplyProof(REGIONS,f.nodes.map(n=>replyProof(n.reply)),f.elapsed);
  if(!success){if(f.id==="finale:B-03"&&this.enemies.some(e=>e.finaleActor==="central"&&!e.alive&&e.hp<=0))return;this.finish(false);return;}
  if(f.id==="finale:B-03"&&!this.enemies.some(e=>e.finaleActor==="central"&&!e.alive&&e.hp<=0))return;
  f.done=true;this.projectiles=[];this.captureSeq={t:.8,max:.8,x:this.W/2,y:this.H/2,sp:null,cat:null};
 };
 const captureTick=BP.tickCaptureSeq;
 BP.tickCaptureSeq=function(dt){if(!this.resonanceFinale)return captureTick.call(this,dt);if(this.captureSeq){this.captureSeq.t=Math.max(0,this.captureSeq.t-dt);if(this.captureSeq.t===0){this.captureSeq=null;this.finish(true);}}};
 const background=BP.drawArenaBackground;
 BP.drawArenaBackground=function(ctx,W,H){
  if(this.resonanceFinale){
   const painting=arenaPainting(W,H,this.resonanceFinale?.id);
   if(painting.complete&&painting.naturalWidth){
    window.CatBondSceneFit.draw(ctx,painting,W,H,{top:"#e8deec",bottom:"#d9c4b7"});
    const light=ctx.createLinearGradient(0,0,0,H);
    light.addColorStop(0,"#533f6636");light.addColorStop(.46,"#a997b118");light.addColorStop(1,"#5e486327");
    ctx.save();ctx.fillStyle=light;ctx.fillRect(0,0,W,H);ctx.restore();
    if(this.resonanceFinale?.id==="finale:B-01"){
     const luna=ritualStaging(W,H,this.topMargin,this.bottomMargin).luna,art=ritualFrame("luna-casting");
     if(art.complete&&art.naturalWidth){const height=Math.min(W*.22,H*.24,152),width=height*art.naturalWidth/art.naturalHeight;ctx.drawImage(art,luna.x-width/2,luna.y-height*.72,width,height);}
     else window.CatBondResonanceNPC?.drawResident?.(ctx,"muling",{x:luna.x,y:luna.y+26,scale:.80,time:this.t});
    }
    return;
   }
   ctx.fillStyle="#393747";ctx.fillRect(0,0,W,H);return;
  }
  return background.call(this,ctx,W,H);
 };
 const draw=BP.draw;
 BP.draw=function(ctx){
  const f=this.resonanceFinale;if(!f)return draw.call(this,ctx);
  const seq=this.captureSeq;this.captureSeq=null;try{draw.call(this,ctx);}finally{this.captureSeq=seq;}
  syncCinematicHud(document.getElementById("cb-finale-hud"),this);syncCinematicHud(document.getElementById("cb-finale-compact"),this);
  if(cinematicActive(this))return;
  if(f.id==="finale:B-01"){
   if(f.cast){const c=f.cast;ctx.save();ctx.beginPath();ctx.arc(c.x,c.y,56,0,Math.PI*2);ctx.fillStyle="#a7494940";ctx.fill();ctx.strokeStyle="#ffd4ae";ctx.lineWidth=4;ctx.stroke();ctx.beginPath();ctx.arc(c.x,c.y,56*clamp(1-c.remaining/1.5,0,1),0,Math.PI*2);ctx.strokeStyle="#ff8c70";ctx.stroke();ctx.restore();}
   return;
  }
  ctx.save();ctx.lineWidth=2;
  if(f.id==="finale:B-01"&&f.probe){const me=this.me(),luna=this.liveEnemies().find(e=>e.finaleActor==="muling");if(me&&luna){ctx.save();ctx.strokeStyle="#dbc9f288";ctx.setLineDash([4,7]);ctx.beginPath();ctx.moveTo(f.probe.x,f.probe.y);ctx.lineTo(luna.x,luna.y);ctx.stroke();if(f.probeChanged){ctx.strokeStyle="#f7e2a8";ctx.setLineDash([]);ctx.beginPath();ctx.moveTo(me.x,me.y);ctx.lineTo(luna.x,luna.y);ctx.stroke();}ctx.restore();}}
  if(f.id==="finale:B-02"&&f.probeChanged){const me=this.me();if(me?.alive)for(const e of this.liveEnemies().filter(e=>!e.impostor)){ctx.strokeStyle="#f7dd9b";ctx.globalAlpha=.65;ctx.setLineDash([5,8]);ctx.beginPath();ctx.moveTo(e.x,e.y);ctx.lineTo(me.x,me.y);ctx.stroke();}ctx.setLineDash([]);ctx.globalAlpha=1;}
  if(f.id==="finale:B-03"){const core=this.liveEnemies().find(e=>e.finaleActor==="central");if(core){const label=exposed(this,f)?tr("噬忆兽 · 共鸣破防","Memory Devourer · weakened"):tr("噬忆兽","Memory Devourer");ctx.font="700 14px Cat Bond Nunito, Cat Bond WenKai GB, sans-serif";ctx.textAlign="center";const tw=ctx.measureText(label).width,y=Math.max(this.topMargin+18,core.y-64);ctx.fillStyle="#202637ed";ctx.fillRect(core.x-tw/2-8,y-16,tw+16,22);ctx.fillStyle="#fff0ce";ctx.fillText(label,core.x,y);}for(let i=0;i<f.nodes.length;i++){const n=f.nodes[i],next=f.nodes[(i+1)%f.nodes.length];if(!n.done&&!n.reply?.firstAt)continue;ctx.save();ctx.strokeStyle=n.color;ctx.shadowColor=n.color;ctx.shadowBlur=10;ctx.globalAlpha=.7+.2*Math.sin(f.elapsed*3+i);ctx.beginPath();ctx.moveTo(n.x,n.y);ctx.lineTo(n.done?next.x:(n.x+next.x)/2,n.done?next.y:(n.y+next.y)/2);ctx.stroke();if(n.done){const travel=(f.elapsed*.8+i*.17)%1;ctx.fillStyle=n.color;for(const t of [travel,1-travel]){ctx.beginPath();ctx.arc(n.x+(next.x-n.x)*t,n.y+(next.y-n.y)*t,3.5,0,Math.PI*2);ctx.fill();}}ctx.restore();}}
  if(f.id==="finale:B-03")for(const n of f.nodes){
    if(f.id==="finale:B-03"&&n.reply?.cleared&&!n.done){const g=ctx.createRadialGradient(n.x,n.y,4,n.x,n.y,82);g.addColorStop(0,"#ffe8af88");g.addColorStop(1,"#ffe8af00");ctx.fillStyle=g;ctx.fillRect(n.x-82,n.y-82,164,164);ctx.save();ctx.strokeStyle="#f9de96";ctx.lineWidth=3;ctx.beginPath();ctx.arc(n.x,n.y,56,0,Math.PI*2);ctx.stroke();ctx.restore();}
    if(f.id!=="finale:B-03"){ctx.strokeStyle=n.done?"#8cceaa":n.color;ctx.fillStyle=n.done?"#264334bb":"rgba(20,28,42,.82)";ctx.beginPath();ctx.arc(n.x,n.y,24,0,Math.PI*2);ctx.fill();ctx.stroke();if(n.done){ctx.strokeStyle="#d7f6d0";ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(n.x-8,n.y);ctx.lineTo(n.x-2,n.y+6);ctx.lineTo(n.x+10,n.y-8);ctx.stroke();}
    ctx.globalAlpha=n.done?.95:.78;ctx.strokeStyle=n.color;ctx.beginPath();ctx.arc(n.x,n.y,19,-Math.PI/2,-Math.PI/2+Math.PI*2*(f.id==="finale:B-01"?lockHealthPercent(this.enemies.find(e=>e.finaleActor==="gate"&&e.gateIndex===f.nodes.indexOf(n)),n.done)/100:n.done?1:n.progress/(n.required||2)));ctx.stroke();
    ctx.globalAlpha=1;}else if(n.done){ctx.save();ctx.fillStyle=n.color;ctx.shadowColor=n.color;ctx.shadowBlur=12;ctx.beginPath();ctx.ellipse(n.x,n.y,8,3,0,0,Math.PI*2);ctx.fill();ctx.restore();}
    if(f.id==="finale:B-03"&&n.done&&f.replyQueue?.some(r=>r.region===n.region)){
      const actors=ALLIES[n.region];
      for(const [j,actor] of actors.entries()){
        // A deployed companion already has a real battle entity; show only remote residents here.
        if(battleActorPresent(this,actor.id))continue;
        window.CatBondResonanceNPC?.drawResident?.(ctx,actor.id,{
          x:n.x+(j-.5)*26,y:n.y+15,scale:.43,time:f.elapsed
        });
      }
    }
    if(f.id==="finale:B-03")continue;
    ctx.textAlign="center";ctx.font="700 10px Cat Bond Nunito, Cat Bond WenKai GB, Yuanti SC, PingFang SC, Microsoft YaHei, sans-serif";const name=tr(...finaleNodeLabel(f.id,n,f.nodes.indexOf(n)))+(n.done?(f.id==="finale:B-01"?tr(" 已切断"," broken"):tr(" 已点亮"," lit")):"");ctx.font="700 13px Cat Bond Nunito, Cat Bond WenKai GB, sans-serif";const tw=ctx.measureText(name).width;ctx.fillStyle="#202637e8";ctx.fillRect(n.x-tw/2-7,n.y-51,tw+14,21);ctx.fillStyle="#fff0ce";ctx.fillText(name,n.x,n.y-36);
  }
  if(f.cast){if(f.cast.style==="chain"){ctx.save();ctx.strokeStyle="#eac19a";ctx.lineWidth=8;ctx.globalAlpha=.35;ctx.setLineDash([10,7]);ctx.beginPath();ctx.moveTo(f.cast.fromX,f.cast.fromY);ctx.lineTo(f.cast.x,f.cast.y);ctx.stroke();ctx.restore();}ctx.strokeStyle="#eac19a";ctx.fillStyle="rgba(218,132,100,.17)";ctx.beginPath();ctx.arc(f.cast.x,f.cast.y,f.cast.radius||56,0,Math.PI*2);ctx.fill();ctx.stroke();}
  ctx.restore();
 };
 function resultPanel(game,b,f,committed,won){
  document.getElementById("cb-finale-result")?.remove();
  const owner=f.root,token=f.token;
  const box=document.createElement("section");box.id="cb-finale-result";box.className="cb-finale-result";box.setAttribute("role","dialog");box.setAttribute("aria-modal","true");
  const card=document.createElement("div"),title=document.createElement("h2"),detail=document.createElement("p"),reward=document.createElement("p"),actions=document.createElement("div"),back=document.createElement("button"),retry=document.createElement("button");
  back.type=retry.type="button";back.dataset.finaleReturn="";retry.dataset.finaleRetry="";actions.append(back,retry);card.append(title,detail,reward,actions);box.append(card);
  const retreat=!won&&b._voluntaryFlee&&!f.failedProtection&&!f.timedOut;
  // Stable outcome contract, independent of localization and encouraging player-facing copy.
  box.dataset.finaleOutcome=committed?'saved':won?'save-failed':retreat?'withdrawal':f.timedOut?'timeout':f.failedProtection?'protection-defeat':b.team.every(cat=>!cat.alive)?'party-defeat':'unclassified-failure';
  function render(){title.textContent=committed?(f.id==="finale:B-01"?tr("施法已打断","Spell interrupted"):f.id==="finale:B-03"?tr("噬忆兽已击败","Memory Devourer defeated"):tr("虚假影像已消除","False copies cleared")):won?tr("未能保存","Save not completed"):retreat?tr("安全撤退","Safe withdrawal"):tr("再试一次吧","Let's try again");detail.textContent=committed?(f.id==="finale:B-01"?tr("暮铃暂时停手了。趁现在和她谈谈。","Luna has paused her spell. Speak to her now."):tr("本阶段已经保存，可以继续剧情。","This phase is saved. Continue the story.")):won?tr("未保存剧情或奖励，可重新挑战。","Story and rewards were not saved. Retry the encounter."):f.timedOut?tr("战斗超过时限。调整队伍后重试。","The encounter timed out. Adjust your team and retry."):f.failedProtection?tr("地区伙伴未能坚持。优先守护受到攻击的共鸣节点。","Regional allies could not hold. Protect the threatened resonance nodes first."):tr("队伍已返回星坠原。可休整或再次挑战。","Your party has returned to Starfall. Recover or try again.");reward.hidden=!f.growth?.length&&!(committed&&f.id==="finale:B-03");reward.style.whiteSpace="pre-line";reward.textContent=[...(committed&&f.id==="finale:B-03"?[tr("+180 金币 · +8 小鱼干","+180 coins · +8 fish")]:[]),...(f.growth||[]).map(g=>g.name+" · +"+g.earned+" XP · "+(g.level>g.before?tr("升级！","Level up!")+" Lv."+g.before+" → "+g.level:"Lv."+g.level)+" · "+g.xp+"/"+g.next+" XP")].join("\n");back.textContent=committed?(f.id==="finale:B-03"?tr("观看结局动画","Watch the ending scene"):tr("继续故事","Continue story")):tr("返回星坠原","Return to Starfall");retry.textContent=tr("再次挑战","Retry encounter");retry.hidden=committed;box.setAttribute("aria-label",title.textContent);}
  function close(){box.remove();window.removeEventListener("morrowwish-language-change",render);window.removeEventListener("cat-bond-active-save-changed",close);}
  back.onclick=()=>{close();if(owner!==window.State.S)return;window.WorldMap?.resumeRegion?.(false);if(committed){if(f.id==="finale:B-03"){if(!host()?.continueFinaleVictory?.())host()?.showCurrent?.();}else host()?.showCurrent?.();}};
  retry.onclick=()=>{close();if(owner!==window.State.S||!host()?.isCurrentAction(token))return;window.WorldMap?.resumeRegion?.(false);prep(game,f.id);};
  window.addEventListener("morrowwish-language-change",render);window.addEventListener("cat-bond-active-save-changed",close);document.getElementById("stage")?.append(box);render();back.focus();
 }
 const end=GP.endBattle;
 GP.endBattle=function(){
  window.SBPace?.carryNow?.();/* pace r5 (scan: a battle line removed by an end-of-battle wrapper waited for the keeper's next tick, 163 ms gap): carry every line still owed reading time first, in this task */window.SBPace?.fightEnd?.(this.battle);
  const b=this.battle,f=b?.resonanceFinale;if(!f)return end.call(this);
  const win=b.result==="win"&&f.done,root=f.root,same=root===window.State.S,active=host(),valid=same&&active?.view()?.current?.id===f.id;
  let committed=false;const oldHealth=new Map();const restoreHealth=()=>{for(const [cat,old] of oldHealth){if(old.frac===undefined)delete cat._hpFrac;else cat._hpFrac=old.frac;if(old.at===undefined)delete cat._hpAt;else cat._hpAt=old.at;}};
  if(same&&valid){const State=window.State;for(const cat of root.cats||[])oldHealth.set(cat,{frac:cat._hpFrac,at:cat._hpAt});const seen=new Set();for(const fighter of [...b.team,...(b._benchFighters?.values?.()||[])]){const cat=fighter.cat;if(!cat||fighter._reinforcement||seen.has(cat.uid))continue;seen.add(cat.uid);if(State.difficulty()==="hardcore")State.setBattleHealth(cat,fighter.alive?clamp(fighter.hp/fighter.maxhp,.15,1):.15);else{delete cat._hpFrac;delete cat._hpAt;}}if(State.difficulty()==="casual")State.healAllCats?.();}
  const oldCats=new Map();if(valid&&!b._voluntaryFlee&&(!win||active.isCurrentAction(f.token))){for(const c of root.cats||[])oldCats.set(c,JSON.parse(JSON.stringify(c)));f.growth=window.State.awardBattleXp(b,win?(f.id==="finale:B-03"?85:55):15,win);}
  const rollbackGrowth=()=>{for(const [c,old] of oldCats){for(const k of Object.keys(c))if(!(k in old))delete c[k];Object.assign(c,old);}f.growth=[];};
  if(win&&valid&&active.isCurrentAction(f.token)){
   const previousCats=new Map();f.growth=[];for(const fighter of [...b.team,...(b._benchFighters?.values?.()||[])]){const c=root.cats?.find(c=>c.uid===fighter.cat?.uid);if(!c||fighter._reinforcement||previousCats.has(c))continue;previousCats.set(c,JSON.parse(JSON.stringify(c)));const before=c.level,xp=f.id==="finale:B-03"?90:55;window.State.addXp(c,xp);c.battlesWon=(c.battlesWon||0)+1;window.Skills?.autoLearn?.(c);f.growth.push({name:window.State.catName(c),before,level:c.level,xp:c.xp,next:window.State.xpToNext(c.level),earned:xp});}
   const proof={sceneId:f.id,operation:PHASES[f.id],region:"finale",verified:true,outcome:"win",token:f.token};
   const r=f.id==="finale:B-03"
    ?active.commitFinaleVictory({...proof,participants:f.nodes.map(({region,action})=>({region,action})),replies:f.nodes.map(n=>replyProof(n.reply)),stableAt:f.elapsed})
    :active.recordEvidence({...proof,extractionStopped:f.extractionStopped,probeChanged:f.probeChanged});
   committed=!!r?.ok;if(!committed){for(const [c,old] of previousCats){for(const k of Object.keys(c))if(!(k in old))delete c[k];Object.assign(c,old);}f.growth=[];}
  }
  if(same&&valid&&(!win||!committed)){if(!win){const result=window.State.save();if(!result?.ok){rollbackGrowth();restoreHealth();}}else{rollbackGrowth();restoreHealth();}}
  document.getElementById("cb-finale-hud")?.remove();document.getElementById("cb-finale-compact")?.remove();document.getElementById("cb-finale-ring")?.remove();document.getElementById("battle-ui")?.classList.remove("on");
  const duo=document.getElementById("duo-burst");if(duo)duo.hidden=true;
  this.battle=null;this._returnScene=null;this.scene="map";document.body.classList.add("cb-exploring");this.setBattleHelpVisible?.(false);this.refreshHUD?.();window.WorldMap?.resumeRegion?.(false);
  this.toast(committed?(f.id==="finale:B-03"?{zh:"星铃已恢复 · +180 金币 · +8 小鱼干",en:"Star Bell restored · +180 coins · +8 fish"}:{zh:"这一段完成啦！",en:"That part's done!"}):win?{zh:"剧情保存失败，请重新挑战。",en:"Story save failed. Retry the encounter."}:b._voluntaryFlee&&!f.failedProtection?{zh:"队伍撤离，休整后再挑战。",en:"Withdrawn. Rest and retry the encounter."}:{zh:"先休整一下，准备好再来挑战！",en:"Rest up, then give it another try!"});
  if(same&&valid){const team=b.team||[],max=team.reduce((n,c)=>n+(Number(c.maxhp)||0),0),hp=max?100*team.reduce((n,c)=>n+(c.alive?Math.max(0,Number(c.hp)||0):0),0)/max:undefined;window.arcadeMetric?.(committed?"game_complete":"game_over",{region:"finale",outcome:committed?"win":win?"save-failed":f.timedOut?"timeout":b._voluntaryFlee?"retreat":"defeat",duration:f.elapsed,hp});resultPanel(this,b,f,committed,win);}
 };
 window.addEventListener("cat-bond-resonance-battle-request",e=>{const d=e.detail;if(d?.region==="finale"&&PHASES[d.sceneId]===d.operation)prep(window.__game,d.sceneId);});
 window.addEventListener("resize",()=>requestAnimationFrame(()=>positionObjectiveHud(document.getElementById("cb-finale-hud"))));
 window.addEventListener("morrowwish-language-change",()=>{const b=window.__game?.battle;if(b?.resonanceFinale){paint(b);requestAnimationFrame(()=>positionObjectiveHud(document.getElementById("cb-finale-hud")));}});
 function drawEnemy(ctx,e,b){
  if(!b.resonanceFinale)return false;
  if(e.finaleActor==="ritual-shield"){
   const f=b.resonanceFinale,pose=f.cast?"pulse":"idle",im=ritualFrame(pose);
   if(im.complete&&im.naturalWidth){const size=Math.min(b.W*.20,b.H*.23,142),s=size/Math.max(im.naturalWidth,im.naturalHeight);ctx.drawImage(im,e.x-im.naturalWidth*s/2,e.y-im.naturalHeight*s/2,im.naturalWidth*s,im.naturalHeight*s);return true;}
   // Temporary readable interaction geometry until the authored shield arrives.
   ctx.save();ctx.translate(e.x,e.y);const r=34,g=ctx.createRadialGradient(0,0,3,0,0,r);g.addColorStop(0,"#ffedb5");g.addColorStop(.55,"#c6b1e1");g.addColorStop(1,"#65547dcc");ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.fill();ctx.strokeStyle="#ffedc0";ctx.lineWidth=3;ctx.stroke();ctx.rotate(b.t*.4);for(let i=0;i<3;i++){ctx.rotate(Math.PI/3);ctx.beginPath();ctx.ellipse(0,0,r,12,0,0,Math.PI*2);ctx.stroke();}ctx.restore();return true;
  }
  if(e.finaleActor==="muling"||(e.finaleActor==="echo"&&e.echoGroup===2)){
   ctx.save();if(e.finaleActor==="echo"){ctx.globalAlpha=.78;ctx.shadowColor="#c3b4f4";ctx.shadowBlur=14;}
   const drawn=window.CatBondResonanceNPC?.drawResident?.(ctx,"muling",{x:e.x,y:e.y+28,scale:e.finaleActor==="muling"?.78:.58,time:b.t});
   ctx.restore();return !!drawn;
  }
  if(e.finaleActor==="gate"||e.finaleActor==="reply-source"){
   ctx.save();ctx.translate(e.x,e.y);ctx.rotate(b.t*.28);const f=b.resonanceFinale,n=f.nodes[e.gateIndex],exposed=e.finaleActor==="gate"?n?.openUntil>f.elapsed:n===f.nodes.find(x=>!x.done);ctx.strokeStyle=exposed?"#fff0b0":"#867e9b";ctx.lineWidth=exposed?4:2;ctx.shadowColor=exposed?"#fbd27a":"#524b65";ctx.shadowBlur=exposed?18:3;
   for(let i=0;i<3;i++){ctx.rotate(Math.PI/3);ctx.beginPath();ctx.ellipse(0,0,22,9,0,0,Math.PI*2);ctx.stroke();}
   ctx.restore();return true;
  }
  if(e.finaleActor==="central"){
   const f=b.resonanceFinale,pose=f.cast?"attack":exposed(b,f)?"exposed":"idle",im=bossFrame(pose),idle=bossFrame("idle"),art=im.complete&&im.naturalWidth?im:idle.complete&&idle.naturalWidth?idle:null;if(art){const size=Math.min(b.W*.30,b.H*.28,230),s=size/Math.max(art.naturalWidth,art.naturalHeight),dw=art.naturalWidth*s,dh=art.naturalHeight*s;ctx.drawImage(art,e.x-dw/2,e.y-dh*.72,dw,dh);return true;}
   ctx.save();const radius=32+Math.sin(b.t*3)*4;const g=ctx.createRadialGradient(e.x,e.y,2,e.x,e.y,radius*1.7);
   g.addColorStop(0,"#f1eaff");g.addColorStop(.22,"#aca2d7");g.addColorStop(.62,"#524773");g.addColorStop(1,"rgba(71,61,109,0)");
   ctx.fillStyle=g;ctx.beginPath();ctx.arc(e.x,e.y,radius*1.7,0,Math.PI*2);ctx.fill();ctx.translate(e.x,e.y);ctx.rotate(b.t*.5);ctx.strokeStyle="#bfb3e1";ctx.lineWidth=2;
   for(let i=0;i<3;i++){ctx.rotate(Math.PI/3);ctx.beginPath();ctx.ellipse(0,0,radius*1.2,radius*.62,0,0,Math.PI*2);ctx.stroke();}
   ctx.restore();return true;
  }
  return false;
 }
 function guardSteering(b,fighter){
  const f=b.resonanceFinale;if(!f||!b.autoMode||!fighter.alive)return null;
  if(f.id==="finale:B-01"){
   if(!f.cast||distance(fighter,f.cast)>65)return null;
   const dx=fighter.x-f.cast.x,dy=fighter.y-f.cast.y,d=Math.hypot(dx,dy);
   return d>1?{x:dx/d,y:dy/d}:{x:fighter.x<b.W/2?1:-1,y:0};
  }
  if((f.id==="finale:B-02"||f.id==="finale:B-01"&&f.nodes.every(n=>n.done))&&!f.probeChanged){const me=b.me();if(!me||me.cat.uid!==fighter.cat.uid||!f.probe)return null;const target={x:f.probe.x<b.W/2?b.W*.78:b.W*.22,y:clamp(f.probe.y,b.topMargin+32,b.H-b.bottomMargin-32)},dx=target.x-fighter.x,dy=target.y-fighter.y,d=Math.hypot(dx,dy);return d>1?{x:dx/d,y:dy/d}:{x:0,y:0};}
  if(f.id==="finale:B-01"&&f.cast?.node>=0){const n=f.nodes[f.cast.node];const dx=fighter.x-n.x,dy=fighter.y-n.y,d=Math.hypot(dx,dy);if(d<74){const safeX=clamp(n.x+(n.x<b.W/2?78:-78),36,b.W-36),safeY=clamp(n.y+(n.y<b.H/2?42:-42),b.topMargin+12,b.H-b.bottomMargin-12),sx=safeX-fighter.x,sy=safeY-fighter.y,sd=Math.hypot(sx,sy);return sd>1?{x:sx/sd,y:sy/sd}:{x:0,y:0};}return {x:0,y:0};}
  if(f.id==="finale:B-03"&&f.cast&&distance(fighter,f.cast)<=(f.cast.radius||56)+9){
   const dx=fighter.x-f.cast.x,dy=fighter.y-f.cast.y,d=Math.hypot(dx,dy);
   return d>1?{x:dx/d,y:dy/d}:{x:fighter.x<b.W/2?1:-1,y:0};
  }
  return null;
 }
 window.CatBondFinaleCombat=Object.freeze({prepare:prep,available,drawEnemy,guardSteering});
}
if(typeof window!=="undefined")install();
