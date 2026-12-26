import {recordGuardian,bonusChimes,grantMemory} from "./vip-chimes.mjs?v=vip-story-45";
import {effects as bellTalents,installBellTalents} from "./bell-talents.mjs?v=vip-story-45";
import {installBellTones,startFight as startBellTones} from "./bell-tones.mjs?v=vip-letters-1";
import {drawGuardianCast,guardianColors} from "./guardian-effects.mjs?v=guardian-art-20261127";
import {REGIONAL_BOSSES,bossKey,optionalBossAvailable,atBoss,bossReward,bossTemplates,regionalBossLevel,guardianProfile} from "./regional-bosses.mjs?v=vip-story-45";
import {activateCompanionTalents} from "./companion-talents.mjs";
import {applyRegionalKeepsake,forgeLightScale,hasRegionalKeepsake,regionalKeepsakes} from "./regional-keepsake-talents.mjs?v=vip-story-45";
import {canonArt,visibleBounds} from "./canon22-art.mjs";
import {trialMod,trialCracked,trialDecoy,trialReady,recordTrial,trialNotice,trialTitle,trialClue,resultTitle,resultDetail,resultLines} from "./guardian-trials.mjs?v=vip-letters-1";
import {positionObjectiveHud,watchObjectiveHud,cinematicActive,syncCinematicHud} from "./battle-hud.mjs?v=global-player-regression-20261128-r3";
// Regional combat extensions: attach to actual CaptureBattle instances, never to campaign state.
// Wild cats remain collectible; scripted Forge/Finale encounters use separate adapters.
import {libraryBlocked,libraryPoints,catdexRecord} from "./library-mechanisms.mjs?v=vip-story-45";
import {chime,chord,unlockEcho} from "./echo-audio.mjs?v=vip-echo-1";
import {POUNCE,gradeDodge,hitMul,hitTone,TONE,armourAfter,ringScale,T as PT} from "../rpg/pounce.mjs?v=sb10";
export const REGION_KITS=Object.freeze({
 harbor:{name:["风铃镇","Windchime Town"],enemy:["铃舌兽","Belltongue Beast"],npcs:["jiedeng","qilan"],element:"water",color:"#e7c775",kind:"surge",period:6.2,support:["真铃支援","True chime support"]},
 forest:{name:["眠根林","Rootsleep Forest"],enemy:["根须围猎","Root ambush"],npcs:["yahe","yuchuan"],element:"grass",color:"#97ba76",kind:"roots",period:6.8,support:["疏通根脉","Clear the roots"]},
 forge:{name:["千灯城","Lantern City"],enemy:["灯影围猎","Lantern shadow hunt"],npcs:["jinpo","xiaomao"],element:"fire",color:"#e9a16b",kind:"embers",period:6.5,support:["照亮舞台","Light the stage"]},
 sky:{name:["云脊群岛","Skyspine Isles"],enemy:["风切追逐","Gale chase"],npcs:["lingyu","yuanfan"],element:"elec",color:"#c6dce9",kind:"gale",period:6.1,support:["稳定气流","Stabilize the wind"]},
 library:{name:["月镜书库","Moonmirror Library"],enemy:["镜影反击","Mirror counter"],npcs:["moye","baikan"],element:"dark",color:"#b6a7dd",kind:"mirror",period:7.2,support:["辨认真迹","Reveal the original"]},
 starfall:{name:["星坠原","Starfall Expanse"],enemy:["星轨围猎","Orbital hunt"],npcs:["xingya","lichuan"],element:"light",color:"#e6c68b",kind:"orbit",period:7.0,support:["校准星图","Align the star chart"]}
});
// Match the actual two-cat field, not the full roster including reserves.
// The casual legendary challenge is a single full-strength SSR; the promised
// duo challenge adds an escort. Hardcore retains a level advantage and escort.
export function ruinsEncounterProfile(fighters,mode,difficulty){
 const field=fighters.slice(0,2);
 if(!field.length)return null;
 const average=field.reduce((n,c)=>n+(Number(c.level)||1),0)/field.length;
 const hardcore=difficulty==="hardcore",duo=mode==="duo";
 return {level:Math.max(1,Math.round(average)+(hardcore?(duo?2:1):0)),escorts:field.length===2&&(hardcore||duo)?1:0};
}
// The player uses the shared ultimate meter, not the enemy-only ultMeter.
// Earned promises provide a single recovery window when local support is used
// in the casual postgame duo challenge; hardcore and ordinary captures retain
// their existing enemy strength and do not receive the additional recovery.
export function applyStarfallSupport(b,cats,difficulty){
 b.gainUlt(15);
 const r=b.postgameRuins;
 if(difficulty!=="casual"||r?.mode!=="duo"||!r.promised||!b.duoUses||!b.duo)return;
 const pair=new Set([b.duo.a.uid,b.duo.b.uid]);
 for(const f of cats){
  if(!f.alive||!pair.has(f.cat?.uid))continue;
  b.healUnit(f,f.maxhp*.20);
  f.shieldT=Math.max(f.shieldT||0,4);
 }
}
/* story-1 (FUN-CHECK round 4, 3 of 3: "the new skill has no job"): in wild fight 1 (the Skill 1 fight) Skill 1 cast while the wild cat glows interrupts its lunge and stuns it. */
/* story-1 (FUN-CHECK r8, director 09:0xZ a): wild fight 1 lunges come about every 3.5 s start to start (gap after a lunge 2.2 s + 1.0 s glow + dash), so Skill 1's cooldown cannot answer every glow: each one is dodge or cast */export const W1_LUNGE=Object.freeze({gap:2.2,after:.2});
/* story-1 round 11: hand-claw stall guard (s a foe may sit at 1 HP with no claw; misses before Luna may finish) and the lure card's opening stun (s) */export const HAND=Object.freeze({held:3.5,misses:3,lure:3});
export const INTERRUPT=Object.freeze({stun:3,float:["打断！晕住 3 秒","Interrupted! Stunned 3 s"],head:["⚠ 它要扑来！闪避，或放招打断","⚠ Lunge! Dodge, or cast to interrupt"]});
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const tr=x=>window.MorrowwishI18n?.get?.()==="zh"?x[0]:x[1];
const living=b=>b.team.filter(f=>f.alive);
const target=b=>b.me()?.alive?b.me():living(b)[0];
export function buildPattern(kind,W,H,top,bottom,point,cycle){
 const x=clamp(point.x,32,W-32),y=clamp(point.y,top+15,H-bottom-15),area=H-top-bottom;
 const circle=(x,y,r)=>({shape:"circle",x:clamp(x,20,W-20),y:clamp(y,top,H-bottom),r});
 const stripe=(x1,y1,x2,y2,w)=>({shape:"line",x1,y1,x2,y2,w});
 switch(kind){
  case "surge":return [stripe(0,y,W,y,44),stripe(0,clamp(y+area*.31,top,H-bottom),W,clamp(y+area*.31,top,H-bottom),25)];
  case "roots":return [circle(x,y,57),circle(x-W*.19,y+area*.13,47),circle(x+W*.19,y-area*.13,47)];
  case "embers":return [circle(x,y,75),circle(x+W*.21,y,52)];
  case "gale":return [stripe(x-W*.3,top,x+W*.3,H-bottom,36),stripe(x-W*.55,top,x+W*.05,H-bottom,26)];
  case "mirror":return [circle(x,y,53),circle(W-x,y,53)];
  case "orbit":return [0,1,2].map(i=>{const a=cycle*.8+i*Math.PI*2/3;return circle(W*.5+Math.cos(a)*W*.24,top+area*.5+Math.sin(a)*area*.32,48);});
  default:return [];
 }
}
// The trial has a moving safe corridor rather than the normal guardian's circles.
// Both layouts use the same line hitboxes and guardian telegraph renderer.
export function buildMasteryPattern(W,H,top,bottom,cycle,element){
 const vertical=element!=="dark",span=vertical?W:H-top-bottom;
 const start=vertical?0:top,end=start+span;
 const center=start+span*(cycle%2===0?.35:.65),half=span*.21;
 const bands=[[start,center-half],[center+half,end]];
 return bands.filter(([a,z])=>z>a).map(([a,z])=>{
  const mid=(a+z)/2,w=z-a;
  return vertical?{shape:"line",x1:mid,y1:top-w,y2:H-bottom+w,x2:mid,w}:
   {shape:"line",x1:-w,y1:mid,x2:W+w,y2:mid,w};
 });
}
export function inPattern(p,f){
 if(p.shape==="circle")return Math.hypot(f.x-p.x,f.y-p.y)<=p.r;
 const dx=p.x2-p.x1,dy=p.y2-p.y1,k=clamp(((f.x-p.x1)*dx+(f.y-p.y1)*dy)/(dx*dx+dy*dy||1),0,1);
 return Math.hypot(f.x-p.x1-k*dx,f.y-p.y1-k*dy)<=p.w/2;
}

// In each region the arena leaves room for the cats, paths and attack indicators.
const artFiles={
 harbor:["harbor-arena.webp","tide-shell-watercolor.webp"],
 forest:["forest-arena.webp","rootbound-watercolor.webp"],
 forge:["emberforge-painted.webp","forge-guardian-painted.webp"],
 sky:["sky-arena.webp","gale-wing-watercolor.webp"],
 library:["library-arena.webp","mirror-sentinel-watercolor.webp"],
 starfall:["starfall-arena.webp","orbit-sentinel-watercolor.webp"],
};
const portraitFocalPoints={harbor:.50,forest:.20,forge:.50,sky:.68,library:.50,starfall:.65};
const art={},nativePortrait=new Map();
const orbitalArt={};
function orbitalImage(key){
 const image=new Image();
 image.decoding="async";
 image.src=new URL(`../../assets/combat/orbit-${key}-watercolor.webp`,import.meta.url).href;
 orbitalArt[key]=image;
}
const imageReady=image=>image?.complete&&image.naturalWidth>0;
function nativeArena(region){if(!nativePortrait.has(region)){const im=new Image();im.decoding='async';im.src=new URL('../../assets/mobile-portrait/battle-'+(region==='forge'?'lantern':region==='harbor'?'windchime':region)+'.webp',import.meta.url).href;nativePortrait.set(region,im);}return nativePortrait.get(region);}
function loadArt(){orbitalImage("dark");orbitalImage("mastery");canonArt("shadow-beast");canonArt("lantern-theater");for(const [id,[background,enemy]] of Object.entries(artFiles)){
 const pair={background:new Image(),enemy:new Image()};pair.background.decoding=pair.enemy.decoding="async";
 pair.background.src=new URL("../../assets/combat/"+background,import.meta.url).href;if(enemy)pair.enemy.src=new URL("../../assets/combat/"+enemy,import.meta.url).href;
 art[id]=pair;nativeArena(id);
}}
function drawScene(ctx,W,H,region){
 const pair=art[region],ready=image=>image?.complete&&image.naturalWidth>0;
 const img=region==="forge"&&window.__game?.battle?.regionalCombat?.shadowLight?(canonArt("lantern-theater")||pair?.background):pair?.background;
 const tall=H>W?nativeArena(region):null;
 if(ready(tall)){const k=Math.max(W/tall.naturalWidth,H/tall.naturalHeight);ctx.drawImage(tall,(W-tall.naturalWidth*k)/2,(H-tall.naturalHeight*k)/2,tall.naturalWidth*k,tall.naturalHeight*k);return true;}
 if(!ready(img))return false;
 ctx.save();ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="high";
 window.CatBondSceneFit.draw(ctx,img,W,H,{top:"#e7dceb",bottom:"#d9c0aa",portraitFocus:portraitFocalPoints[region]??.5});
 ctx.restore();
 return true;
}
// Dedicated hand-painted regional creatures; combat and capture data are unchanged.
function drawManifestation(ctx,e,b){
 if(b.libraryEncounter?.region==="library"&&b.libraryEncounter.op!=="battle:mirror-guardian")return false;
 const shadow=e.regionalEnemy==="forge"&&b.regionalCombat?.shadowLight,painted=shadow&&canonArt("shadow-beast");const standard=painted||art[e.regionalEnemy]?.enemy;
 const master=b.libraryEncounter?.bossId==="mastery";
 const variantAtRest=master?orbitalArt.mastery:standard;
 const dark=e._darkPhase&&!master?orbitalArt.dark:variantAtRest;
 const img=imageReady(dark)?dark:variantAtRest;
 if(!imageReady(img))return false;
 const originalSize=Math.max(96,Math.min(166,126*(b.catScale?.("enemy")||.62)/.62));
 const visualScale=b.catScale?.("enemy")||.95;
 const emphasis=e.isBoss?1.12:1;
 const size=e.regionalEnemy==="forge"?originalSize:Math.max(92,Math.min(e.isBoss?134:138,118*emphasis*visualScale/.95)),bob=e.frozen?0:Math.sin(b.t*3+e.i)*1.5;
 // Fit the authored creature within the existing visual box without stretching.
 const src=(painted||e.regionalEnemy==="harbor")?visibleBounds(img):[0,0,img.naturalWidth,img.naturalHeight];const fit=Math.min(size/src[2],size/src[3]),dw=src[2]*fit,dh=src[3]*fit;
 // Ground the unchanged silhouette at its visual foot anchor, not a
 // glow ring. The shadow stays planted during idle motion.
 const foot=e.regionalEnemy==="forge"?size*.06:23;
 const portraitBoss=e.isBoss&&b.H>b.W;
 const footX=portraitBoss?clamp(e.x,dw/2+1,b.W-dw/2-1):e.x;
 const footY=portraitBoss?Math.min(e.y+foot,b.H-b.bottomMargin-3):e.y+foot;
 ctx.save();ctx.translate(footX,footY);ctx.scale(Math.max(1,dw*.34),Math.max(1,size*.055));
 const contact=ctx.createRadialGradient(0,0,0,0,0,1);
 contact.addColorStop(0,"rgba(13,23,25,.46)");contact.addColorStop(.55,"rgba(13,23,25,.24)");contact.addColorStop(1,"rgba(13,23,25,0)");
 ctx.fillStyle=contact;ctx.beginPath();ctx.arc(0,0,1,0,Math.PI*2);ctx.fill();ctx.restore();
 ctx.save();ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="high";ctx.translate(footX,footY+bob);ctx.scale(e.face===-1?1:-1,1);
 if(painted){const x=b.W*.50,y=b.topMargin+(b.H-b.topMargin-b.bottomMargin)*.50,r=Math.min(118,b.W*.22,(b.H-b.topMargin-b.bottomMargin)*.28);if(Math.hypot(e.x-x,e.y-y)>r)ctx.filter="brightness(.55) saturate(.75)";}if(master&&e._darkPhase)ctx.filter="hue-rotate(28deg) saturate(1.12) brightness(.88)";
 const fade=img!==variantAtRest?clamp((b.t-e.darkPhaseAt)/.34,0,1):1;
 if(fade<1&&imageReady(variantAtRest)){
  ctx.globalAlpha=1-fade;
  const lightFit=size/Math.max(variantAtRest.naturalWidth,variantAtRest.naturalHeight);
  const lightW=variantAtRest.naturalWidth*lightFit,lightH=variantAtRest.naturalHeight*lightFit;
  ctx.drawImage(variantAtRest,-lightW/2,-lightH,lightW,lightH);
 }
 ctx.globalAlpha=fade;
 ctx.drawImage(img,...src,-dw/2,-dh,dw,dh);ctx.restore();return true;
}


// Keep automatic commands responsive to the same visible safe corridor as a player.
export function guardianSteer(b,f){
 const r=b.regionalCombat,cast=r?.cast;
 if(!b.autoMode||b.libraryEncounter?.bossId!=="mastery"||!cast||!f.alive||cast.patterns.length!==2||cast.patterns.some(p=>p.shape!=="line"))return null;
 const vertical=cast.element!=="dark",axis=vertical?"x":"y",start=vertical?"x1":"y1";
 const [lo,hi]=[...cast.patterns].sort((a,z)=>a[start]-z[start]);
 const a=lo[start]+lo.w/2,z=hi[start]-hi.w/2;
 if(z<=a)return null;
 const margin=Math.min(12,(z-a)*.18),v=f[axis];
 if(v>=a+margin&&v<=z-margin)return null;
 const d=Math.sign((a+z)/2-v);
 return vertical?{x:d,y:0}:{x:0,y:d};
}

function install(){
 const BP=window.Battle?.CaptureBattle?.prototype,GP=window.Game?.prototype;
 if(!BP||!GP||window.CatBondRegionalArt)return;
 installBellTalents(BP);
 installBellTones(BP);
 loadArt();
 const ruinsTask={id:"postgame:ruins",operation:"postgame:ruins-victory"};
 function ruinsAvailable(game){
  const v=window.CatBondResonance?.view(),pos=window.State.S.resonanceExploration?.positions?.starfall;
  return v?.ending&&game?.scene==="map"&&!game.battle&&window.WorldMap.currentRegion==="starfall"&&pos&&Math.hypot(pos.x-.23,pos.y-.78)<.072;
 }
 function prepareRuins(game,mode="legendary"){
  if(!ruinsAvailable(game))return false;
  const root=window.State.S,host=window.CatBondResonance,team=window.UI.getPreferredBattleTeam();
  if(!team.length)return false;
  // A real optional capture challenge, not another manifestation of the defeated Hollow Echo.
  // Select a legendary breed that is least represented in the player's collection.
  const owned=id=>root.cats.filter(cat=>cat.species===id).length;
  const legends=window.GameData.SPECIES.filter(sp=>sp.rarity==="SSR").sort((a,b)=>owned(a.id)-owned(b.id)||a.id.localeCompare(b.id));
  const wild=legends[0];if(!wild)return false;
  const companions=["zest","sunlace"].map(id=>window.GameData.speciesById(id)).filter(Boolean);
  const duoMode=mode==="duo";
  const title=duoMode?{zh:"星铃废墟 · 双猫约定挑战",en:"Star Bell Ruins · Duo Promise challenge"}:{zh:"星铃废墟 · 传说挑战",en:"Star Bell Ruins · Legendary challenge"};
  window.UI.openBattleModePrompt(team,wild,{origin:"map",storyTitle:[title.zh,title.en],onStart:fighters=>{
   if(root!==window.State.S||!ruinsAvailable(game)||!fighters.length)return;
   const token=host.captureAction();
   game._returnScene="map";game._battleTheme={region:"starfall",sky1:"#16273b",sky2:"#596985",ground:"#393f55",ground2:"#1d2436",accent:"#d8c397"};
   const profile=ruinsEncounterProfile(fighters,mode,window.State.difficulty());
   if(!profile)return;
   const lead={...wild,encounterLevel:profile.level};
   game.startBattle(fighters,lead,{pack:[lead,...companions.slice(0,profile.escorts)]});
   if(game.battle){const b=game.battle,p=b.duo;const promised=!!(p&&window.CatRelations?.memoryList?.(p.a,p.b)?.includes("sakura"));b.postgameRuins={root,token,mode,promised,attemptId:globalThis.crypto?.randomUUID?.()||`${Date.now()}-${Math.random()}`};if(b.regionalCombat)b.regionalCombat.next=2.6;if(promised&&(duoMode||window.State.difficulty()!=="hardcore")){b.duoCharge=100;notice(b,"你们约好的双猫合击，准备好了！","Promised duo strike ready!");}if(duoMode&&!promised)notice(b,"约好的搭档没来，拿不到约定奖励","No promised partner: no bonus");}
  }});
  return true;
 }
 window.CatBondRegionalArt=Object.freeze({drawScene,drawManifestation,prepareRuins,guardianSteer,prepareOptionalBoss:(game,id)=>prepareLibrary(game,id,true),prepareTrial:(game,id,mod)=>prepareLibrary(game,id,true,mod)});
 const bg=BP.drawArenaBackground;
 BP.drawArenaBackground=function(ctx,W,H){
  const regional=this.regionalCombat;
  if(!regional||!drawScene(ctx,W,H,regional.region))bg.call(this,ctx,W,H);
  if(regional?.balance&&!cinematicActive(this)){
   if(regional.shadowLight)drawSpotlight(this,ctx);
   draw(this,ctx);
  }
 };
 function notice(b,zh,en){if(b._firstSafe)return;/* guided first fight: the coach card is the only prompt (VIP stranger run, HUD overlap at 390) */b.game.toast({zh,en});}
 const labels={surge:["铃光横扫，避开预警光带！","Bell sweep: leave marked lanes!"],roots:["根须正在锁定你的位置！","Roots are locking onto your position!"],embers:["影火即将落下，避开预警区域！","Shadow sparks: leave the marks!"],gale:["风切线即将贯穿战场，注意侧风推移！","Gale shear! Fight the drift!"],mirror:["镜影将复制你的落点！","Mirror echoes hit both marks!"],orbit:["星轨即将落下，离开标记圆圈！","Orbit strike: leave the circles!"]};
 function mount(game,b){
  document.getElementById("cb-region-combat")?.remove();
  const host=document.getElementById("battle-ui");if(!host)return;if(guidedFirst(b)&&!host.dataset.sbFirst)host.dataset.sbFirst="1";/* pace r4 (frame-exact scan: the panel showed 4 frames at the start of fight 1): fight 1 hides it from its first frame */
  const panel=document.createElement("div");panel.id="cb-region-combat";panel.className="cb-region-combat";panel.dataset.region=b.regionalCombat.region;
  if(b.libraryEncounter?.bossId)panel.dataset.guardian="true";
  const label=document.createElement("span"),button=document.createElement("button");button.type="button";
  panel.append(label,button);button.addEventListener("click",()=>useSupport(b));
  let lastTouch=-Infinity;button.addEventListener('touchstart',e=>{if(!b.game?.isTouch||button.disabled)return;e.preventDefault();e.stopPropagation();lastTouch=performance.now();useSupport(b);},{passive:false});button.addEventListener('click',e=>{if(e.detail!==0&&performance.now()-lastTouch<700)e.stopImmediatePropagation();},{capture:true});host.append(panel);paintHud(b);watchObjectiveHud(panel);mountEcho(b);
 }
 function paintHud(b){
  const panel=document.getElementById("cb-region-combat");if(!panel||!b.regionalCombat)return;
  const r=b.regionalCombat,kit=r.kit,button=panel.querySelector("button"),phase=b.libraryEncounter&&["starfall","mastery"].includes(b.libraryEncounter.bossId)?(b.liveEnemies()[0]?.element==="dark"?tr([" · 暗属性"," · Dark"]):tr([" · 光属性"," · Light"])):"";
  const warning=r.cast?Math.max(0,Math.ceil(r.cast.remaining)):0;panel.dataset.phase=r.cast?"warning":r.recoveryUntil>b.t?"opening":"normal";{const sp=panel.querySelector("span"),next=r.recoveryUntil>b.t?tr(["破绽 · 伤害提升","Opening · damage bonus"]):r.cast?.echo?tr(r.cast.echo.cracked?["裂铃 · 只能闪避","Cracked bell · dodge it"]:["双铃回响 · 第二声铃响时敲铃","Twin chime · ring back on the second"]):r.cast?tr(["危险预警 · 快躲开","Incoming attack · get clear"])/* scorer B pace r2: no ticking seconds; the words hold still */:r.shadowLight?tr(["引剪影兽进入灯光再攻击","Draw the shadow beast into the light"]):b.libraryEncounter?.bossId&&REGIONAL_BOSSES[b.libraryEncounter.bossId]?tr(REGIONAL_BOSSES[b.libraryEncounter.bossId].name)+phase:b.libraryEncounter?tr(kit.name)+" · "+tr(kit.enemy):tr(kit.name)+" · "+tr(["野猫挑战","Wild cat encounter"]),P=window.SBPace;/* scorer B pace r3 (slot scan): a label or warning on the panel is replaced only once it has been on screen its reading time (text keeper); a cast that waits is stretched from when its warning shows */if(P?.label)P.label(sp,next,{slot:"castpanel"});else sp.textContent=next;r._sbPanelShows=sp.textContent===next;};
  /* scorer B pace r2 (class fix): the cast panel text lives as long as r.cast; the first time it shows, the cast is stretched to at least its reading time + 0.1 s (never shortened) */if(r.cast&&!r.cast._paced&&r._sbPanelShows){r.cast._paced=true;const P=window.SBPace,t=panel.querySelector("span")?.textContent;if(P?.rt&&t){const need=P.rt(t)/1000+.1;if(r.cast.remaining<need){r.cast.max=(r.cast.max||r.cast.remaining)+need-r.cast.remaining;r.cast.remaining=need;}}}
  button.hidden=!r.supportAvailable;button.disabled=r.supportUsed||!r.cast;button.setAttribute('aria-label',r.supportUsed?tr(['支援已使用','Support used']):r.cast?tr(['点击支援，解除本次攻击','Tap support to cancel this attack']):tr(['等待敌方预警后使用支援','Support becomes available during an enemy warning']));
  button.textContent=r.supportUsed?tr(["已支援","Support used"]):b.libraryEncounter?.bossId==="library"?tr(["打断镜影","Break the reflection"]):r.skyMethod==="fast-courier"?tr(["远帆 · 快速引航","Finn · Fast guidance"]):r.skyMethod==="escort-flight"?tr(["翎羽 · 并肩护航","Wren · Escort flight"]):tr(kit.support);
 }
 function useSupport(b,line){
  const r=b.regionalCombat;if(!r||!r.supportAvailable||r.supportUsed||!r.cast||b.done||cinematicActive(b))return false;
  if(b.libraryEncounter?.op==="battle:library-echo"&&(!catdexRecord(window.State.S)||!window.State.S.resonanceExploration?.interactions?.["library:M-02:puzzle:library-echo"]))return false;
  r.supportUsed=true;r.cast=null;r.next=Math.max(r.next,4);if(r.balance)r.recoveryUntil=b.t+1.8;
  const cats=living(b);
  if(r.kit.kind==="roots")for(const f of cats){f.rootT=0;f.rooted=false;if(f.status)delete f.status.bind;}
  else if(r.kit.kind==="mirror"){for(const e of b.liveEnemies())e.reflectT=0;}
  else if(r.kit.kind==="embers"){for(const f of cats){if(f.status)delete f.status.burn;}}
  else if(r.kit.kind==="gale"){const duration=r.skyMethod==="escort-flight"?1.8:.8,before=b.ult;for(const f of cats)f.inv=Math.max(f.inv||0,duration);if(r.skyMethod==="fast-courier")b.gainUlt(12);r.skySupportEffect={method:r.skyMethod,chargeBefore:before,chargeAfter:b.ult,protected:cats.length,duration};}
  else if(r.kit.kind==="orbit"){applyStarfallSupport(b,cats,window.State.difficulty());}
  else{for(const f of cats)f.shieldT=Math.max(f.shieldT||0,2.5);}
  for(const f of cats)b.vfx.ring(f.x,f.y,{r0:16,vr:170,life:.55,color:r.kit.color,width:4});
  notice(b,...(line||["地区伙伴已解除本次危险。","Local allies have cleared this hazard."]));paintHud(b);return true;
 }
 function resolve(b,r,cast){
  if(r.balance)r.impact={cast,at:b.t};
  const controlled=target(b),avoided=controlled&&((controlled.inv||0)>0||!cast.patterns.some(p=>inPattern(p,controlled)));
  if(r.balance&&avoided){const master=b.libraryEncounter?.bossId==="mastery";r.recoveryUntil=b.t+(master?2.6:2.8);r.successfulDodges=(r.successfulDodges||0)+1;notice(b,...(master?["星轨已破解！守卫暂时失去防御。","Orbit broken! Guardian exposed."]:["成功避开攻击！趁破绽反击。","Dodged! Now counter!"]));}
  if(avoided)applyRegionalKeepsake(b,window.State.S,"evade");
  const impactColor=r.balance?guardianColors(r.kit.kind,cast.element)[1]:r.kit.color;
  for(const f of living(b)){
   if(!cast.patterns.some(p=>inPattern(p,f)))continue;
   const hit=b.resolveHit(f,"wild",{element:cast.element||(r.kit.kind==="orbit"?(b.liveEnemies()[0]?.element||r.kit.element):r.kit.element),kind:"aoe",isBasic:false},Math.max(8,f.maxhp*(r.balance?.hazard??(r.kit.kind==="embers"?.14:.10))),f.x,f.y);
   if(hit?.dealt>0){
    if(r.kit.kind==="roots")f.rootT=Math.max(f.rootT||0,1.5);
    if(r.kit.kind==="gale"&&r.keepsakeGaleCast!==cast){const dir=f.x<b.W/2?-1:1;f.x=clamp(f.x+dir*38,32,b.W-32);}
    if(r.kit.kind==="mirror")f.vulnerableT=Math.max(f.vulnerableT||0,1.1);
   }
   b.vfx.ring(f.x,f.y,{r0:8,vr:220,life:.35,color:impactColor,width:3});
  }
  for(const p of cast.patterns)if(p.shape==="circle")b.vfx.ring(p.x,p.y,{r0:p.r*.3,vr:160,life:.45,color:impactColor,width:5});
 }
 // Twin-Chime Echo (VIP): the guardian rings twice before a cast lands; answering the
 // second chime with the Starbell cancels the cast instead of dodging it. Marks are in
 // cast-remaining game seconds; judging is in wall-clock ms so frame rate cannot shift it.
 const ECHO1=1.40,ECHO2=.60,EARLY=.40,GOOD=150,LATE=40,PERFECT=70,TEACH_MS=3500;
 const ECHO_KEY="starbell_vip_echo_learned_v1",echoPitch={harbor:1,forest:.94,forge:1.06,sky:1.12,library:.89,starfall:1.19};
 let echoLearnedSession=false;
 const echoLearned=()=>{try{return echoLearnedSession||localStorage.getItem(ECHO_KEY)==="1";}catch{return echoLearnedSession;}};
 const markEchoLearned=()=>{echoLearnedSession=true;try{localStorage.setItem(ECHO_KEY,"1");}catch{}};
 const echoState=b=>{const r=b.regionalCombat;return r.echo||(r.echo={casts:0,eligible:0,hits:0,perfect:0,misses:0,chain:0,chords:0,assist:false,safetyUsed:false,flash:null,ding:0});};
 // Late side gets +40 ms for touch and audio output latency.
 // Guardian Trials: r.trial is the modifier's fx (window .75 under Swift Bells), absent outside trials.
 const echoWindow=(b,late=true)=>GOOD*(echoState(b).assist?2:1)*(b.regionalCombat.trial?.window||1)+(late?LATE+bellTalents.lateWiden(b):0);
 // Mockingtongue (VIP): a lower counterfeit chime, labelled Fake on the Starbell button, closes 250 ms (assist 350 ms) before the true one.
 // Early tolerance on decoy casts is capped at 100 ms, so answering the counterfeit always misses.
 const DECOY_EARLY=100;
 const mockPhase=b=>{if(b.libraryEncounter?.bossId!=="tidecave")return 0;const e=b.liveEnemies()[0];const f=e&&e.maxhp?e.hp/e.maxhp:1;return f>.6?1:f>.25?2:3;};
 const decoyFor=(b,cycle)=>{const p=mockPhase(b);return p===1?cycle%3===2:p===2?cycle%2===1:p===3;};
 const decoyLead=b=>(echoState(b).assist?.35:.25);
 function stolenNote(b,delta){
  const s=echoState(b),e=b.liveEnemies()[0];if(!e)return;
  if(e._mockBase==null)e._mockBase=e.dmg;
  s.stolen=Math.max(0,Math.min(3,(s.stolen|0)+delta));e.dmg=e._mockBase*(1+.1*s.stolen);
  if(delta>0)notice(b,"偷音 ×"+s.stolen+"——它偷走了你一个音！","Stolen Note ×"+s.stolen+": it took one of your notes!");
  else if(delta<0)notice(b,"夺回一个音！偷音 ×"+s.stolen,"Note taken back! Stolen Note ×"+s.stolen);
 }
 // Wall time per tick, so a chime crossing can be placed inside the frame.
 function echoClock(r){const now=performance.now();r._echoPrev=now-clamp(now-(r._echoWall??now-16),1,100);r._echoWall=now;}
 function echoFlash(b,kind,ms=650){echoState(b).flash={kind,until:performance.now()+ms};paintEcho(b);}
 function ringChime(b,r,note,cracked){
  chime(note,{rate:(echoPitch[r.region]||1)*(cracked?.84:1),cracked});echoState(b).ding=performance.now()+360;
  if(b.game?.isTouch)try{navigator.vibrate?.(cracked?[18,40,18]:22);}catch{}
  const e=b.liveEnemies()[0];if(e)b.vfx.ring(e.x,e.y,{r0:14,vr:cracked?120:190,life:.5,color:cracked?"#9b6a6a":"#f3dc9a",width:cracked?2:4});
 }
 function echoTick(b,r,before){
  const c=r.cast,x=c?.echo;if(!x||x.done)return false;
  const now=r._echoWall??performance.now(),step=before-c.remaining,at=mark=>step>0?now-(mark-c.remaining)/step*(now-r._echoPrev):now;
  if(!x.chime1&&c.remaining<=ECHO1){x.chime1=at(ECHO1);ringChime(b,r,"g4",x.cracked);if(!x.cracked)echoState(b).eligible++;}
  // One long frame can cross the decoy point and the true chime together: then the decoy stays silent.
  if(x.decoy&&!x.decoyRung&&x.chime1&&c.remaining<=ECHO2)x.decoyRung=true;
  if(x.decoy&&!x.decoyRung&&x.chime1&&c.remaining<=ECHO2+decoyLead(b)){
   x.decoyRung=true;chime("c5",{rate:.84*(echoPitch[r.region]||1),volume:.7});echoState(b).ding=performance.now()+300;
   // No drawn effect: the Starbell button says "Fake" until just before the true chime.
   echoFlash(b,"decoy",decoyLead(b)*1000-40);
   if(!r.decoyTold){r.decoyTold=true;notice(b,"它在学铃：「假铃」别答，等下一声","It mimics! Skip Fake chimes.");}
  }
  if(!x.chime2&&c.remaining<=ECHO2){
   x.chime2=at(ECHO2);ringChime(b,r,"c5",x.cracked);
   if(echoState(b).flash?.kind==="decoy"){echoState(b).flash=null;paintEcho(b);} // a late frame never leaves "Fake" on the true chime
   if(!x.cracked&&!b.autoMode&&!(b._guidedGuardian&&b._firstSafe)&&!echoLearned()){x.teach=performance.now();notice(b,"回响！现在敲响星铃。","Ring back! Tap the Starbell now.");paintEcho(b);return true;}
  }
  if(x.chime2&&!x.cracked){if(x.tap!=null){echoJudge(b,r,x.tap-x.chime2);return !r.cast;}if(now-x.chime2>echoWindow(b)){x.done=x.expired=true;echoState(b).chain=0;paintEcho(b);}}
  return false;
 }
 function echoTap(b,t){
  const r=b.regionalCombat,x=r?.cast?.echo;unlockEcho();
  if(!x||b.done||cinematicActive(b)||b.game.battleHelpOpen)return;
  if(x.teach){teachDone(b,true);return;}
  if(x.done){if(x.expired&&!x.judged)echoJudge(b,r,t-x.chime2);else if(x.chime2&&!x.cracked)echoFlash(b,"late");return;}
  if(!x.chime1)return;
  if(x.cracked){x.done=true;echoFlash(b,"cracked");chime("c5",{rate:.6,volume:.5,cracked:true});notice(b,"裂铃无法回响，快闪避！","A cracked bell can't be echoed. Dodge!");return;}
  // One attempt per cast. Taps in the first half of the ring miss at once; later ones are judged at the second chime.
  if(x.chime2){echoJudge(b,r,t-x.chime2);return;}
  if(r.cast.remaining-ECHO2>EARLY){echoJudge(b,r,-Infinity);return;}
  x.tap=t;
 }
 function echoJudge(b,r,delta){
  const x=r.cast.echo,s=echoState(b);x.done=x.judged=true;x.tap=null;s.last=Math.round(delta);
  const early=x.decoy?Math.min(DECOY_EARLY,echoWindow(b,false)):echoWindow(b,false);
  if(delta>=-early&&delta<=echoWindow(b)){const perfect=Math.abs(delta)<=PERFECT*(s.assist?2:1);if(perfect&&s.stolen)stolenNote(b,-1);if(x.decoy)window.StarbellBellTones?.onDecoySkip?.(b,r);echoHit(b,r,perfect);return;}
  if(x.decoy&&delta<-early&&delta>-Infinity&&mockPhase(b)>=2)stolenNote(b,1);
  s.chain=0;s.misses++;const grade=delta<0?"early":delta>echoWindow(b)?"late":"miss";echoFlash(b,grade);chime("c5",{rate:grade==="early"?.84:grade==="late"?.6:.71,volume:.45,cracked:true});
  if(!s.assist&&s.misses>=2){s.assist=true;}
  if(!s.safetyUsed&&r.supportAvailable&&!r.supportUsed){s.safetyUsed=true;if(useSupport(b,["回响失准，伙伴替你挡下了！","Missed! Your allies blocked it."])){/* starbell-9c (scorer F 9b en, rule H2): the shields after a miss are the allies' one-time cover, said on the cats themselves */const me=b.me?.();if(me)b.vfx.text(me.x,me.y-92,tr(["没答上 · 伙伴替你解围了这一次","Missed · team covered"])/* review r2 #5: the cover differs by region kit */,"#ffe2a6",15);return;}}
  notice(b,...(s.assist&&s.misses===2?["没答上！下次时机放宽一点，快躲开！","Missed! Timing eased. Dodge!"]:["回响失准！快闪避。","Echo missed! Dodge now!"]));paintHud(b);
 }
 function echoHit(b,r,perfect,line,free=false){
  const s=echoState(b),e=b.liveEnemies()[0],master=b.libraryEncounter?.bossId==="mastery";
  if(free)s.eligible--;else{s.hits++;s.chain++;if(perfect)s.perfect++;}
  if(perfect&&e)b.hurtEnemy(e,e.maxhp*bellTalents.perfectPct(b),e.x,e.y,true);
  r.cast=null;r.next=(r.balance?.period??r.kit.period)*(master&&e?.element==="dark"?.82:1);
  if(r.balance)r.recoveryUntil=b.t+3.2;
  b.gainUlt(10+bellTalents.echoUlt(b));applyRegionalKeepsake(b,window.State.S,"evade");bellTalents.onEcho(b,r,perfect,e);window.StarbellBellTones?.onEcho?.(b,r,perfect,e);
  chime("e5",{rate:(echoPitch[r.region]||1)*(perfect?1.12:1)});
  for(const f of living(b))b.vfx.ring(f.x,f.y,{r0:14,vr:200,life:.6,color:"#f3dc9a",width:4});
  if(e)b.vfx.ring(e.x,e.y,{r0:20,vr:260,life:.7,color:"#f3dc9a",width:perfect?7:5});
  echoFlash(b,perfect?"perfect":"hit");
  if(s.chain>=bellTalents.chordAt(b)){s.chain=0;s.chords++;const gain=bellTalents.chordUlt(b);b.gainUlt(gain);bellTalents.onChord(b);chord(echoPitch[r.region]||1);if(gain>=100)notice(b,"星铃和弦！必杀已充满。","Starbell Chord! Ultimate full.");else notice(b,"星铃和弦！必杀能量 +"+gain+"。","Starbell Chord! Ultimate charge +"+gain+".");}
  else notice(b,...(line||(perfect?["完美回响！攻击被抵消。","Perfect echo! The attack is cancelled."]:r.balance?["回响成功！守卫露出破绽。","Echo landed! The guardian is open."]:["回响成功！攻击被抵消。","Echo landed! The attack is cancelled."])));
  paintHud(b);
 }
 // First echo is taught in a held moment: the battle freezes on the second chime until
 // the player taps, or Luna rings it for them.
 function teachDone(b,tapped){
  const r=b.regionalCombat,x=r?.cast?.echo;if(!x?.teach)return;x.teach=0;x.done=true;markEchoLearned();
  echoHit(b,r,false,tapped?["暮铃：……就是这样。小铃会替你回应守卫的铃声。","Luna: …That's it. Your little bell answers the guardian's chime for you."]:["暮铃：听见第二声铃响了吗？那一刻敲响星铃，就能抵消攻击。","Luna: Hear the second chime? Ring the Starbell right then to cancel the attack."],!tapped);
 }
 function teachTick(b){if(performance.now()-b.regionalCombat.cast.echo.teach>TEACH_MS)teachDone(b,false);paintEcho(b);}
 const ECHO_TIP={armed:["听铃：等它变成「回响！」再点","Listen: wait for Ring!, then tap"],now:["现在点星铃！","Tap the Starbell now!"]};
 function echoTip(b,state){const ui=document.getElementById("battle-ui");let t=document.getElementById("sb-echo-tip");const R=window.State?.S?.vipRpg;
  if((state==="armed"||state==="now")&&!b.done&&!b._echoTipOn&&(R?.echoTips|0)<2){b._echoTipOn=true;if(R){R.echoTips=(R.echoTips|0)+1;try{window.State.save?.();}catch{}}}
  if(!ui||b.done||!b._echoTipOn||!(state==="armed"||state==="now")){t?.remove();return;}
  if(!t){t=document.createElement("div");t.id="sb-echo-tip";t.setAttribute("role","status");ui.append(t);}t.dataset.state=state;t.textContent=tr(ECHO_TIP[state]);}
 const echoCopy={idle:["星铃","Starbell"],armed:["听铃","Listen"],now:["回响！","Ring!"],teach:["回响！","Ring back!"],cracked:["裂铃","Cracked"],decoy:["假铃","Fake"],spent:["星铃","Starbell"],hit:["准","On beat"],perfect:["完美","Perfect"],miss:["失准","Missed"],early:["太早","Too early"],late:["晚了","Late"]/* REFERENCES 22:24Z: each ring graded with a word and its own sound */};
 function mountEcho(b){
  document.getElementById("cb-echo-bell")?.remove();document.getElementById("sb-echo-tip")?.remove();/* review r1 #3 */document.getElementById("sb-j-mark")?.remove();document.getElementById("sb-pounce-line")?.remove();const host=document.getElementById("battle-ui"),r=b.regionalCombat;if(!host||!r)return;
  if(r.hazardEnabled===false&&!b.postgameRuins)return;
  const btn=document.createElement("button");btn.type="button";btn.id="cb-echo-bell";btn.className="cb-echo-bell";
  btn.innerHTML='<span class="cb-echo-ring" aria-hidden="true"></span><svg class="cb-echo-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a1.6 1.6 0 0 1 1.6 1.6v.5a6 6 0 0 1 4.4 5.8v3.6l1.7 2.6H4.3L6 14.5v-3.6a6 6 0 0 1 4.4-5.8v-.5A1.6 1.6 0 0 1 12 3Zm-2.3 15.2h4.6a2.3 2.3 0 0 1-4.6 0Z"/></svg><span class="cb-echo-ding" aria-hidden="true"></span><span class="cb-echo-name"></span><span class="cb-echo-key" aria-hidden="true">G</span>';
  btn.addEventListener("pointerdown",e=>{e.preventDefault();e.stopPropagation();echoTap(b,e.timeStamp||performance.now());});
  btn.addEventListener("click",e=>{e.preventDefault();e.stopPropagation();});
  host.append(btn);r._echoPaint="";paintEcho(b);
 }
 function paintEcho(b){
  const btn=document.getElementById("cb-echo-bell"),r=b.regionalCombat;if(!btn||!r)return;
  const c=r.cast,x=c?.echo,s=echoState(b),now=performance.now();
  let state=x?(x.teach?"teach":x.cracked?(x.chime1&&!x.done?"cracked":"idle"):x.done?"spent":x.chime2?"now":x.chime1?"armed":"idle"):"idle";
  if(s.flash&&now<s.flash.until)state=s.flash.kind;else s.flash=null;
  const p=state==="armed"?clamp((ECHO1-c.remaining)/(ECHO1-ECHO2),0,1):state==="now"||state==="teach"?1:0,ding=now<s.ding;
  const key=state+"|"+(state==="armed"?p.toFixed(2):"")+"|"+ding+"|"+cinematicActive(b)+"|"+(window.MorrowwishI18n?.get?.()||"");
  if(r._echoPaint===key)return;r._echoPaint=key;
  btn.dataset.state=state;btn.dataset.cinematic=String(cinematicActive(b));btn.style.setProperty("--echo-ring",String(state==="armed"?2.3-1.3*p:1));
  /* starbell-8 item 6 (stranger F ad7f921e zh 5): the first 听铃 / 回响! gets one plain line, once per save. */
  /* scorer B 9b fix 1 (stranger b9z 「太早」): the rule is a pointer on the bell itself while it arms, in the first two Starbell fights of a save, never a mid-fight toast */echoTip(b,state);
  btn.querySelector(".cb-echo-name").textContent=tr(echoCopy[state]||echoCopy.idle);
  btn.querySelector(".cb-echo-ding").textContent=ding?tr(["叮","Ding"]):"";
  btn.setAttribute("aria-label",tr(b.game?.keyless?["星铃回响：守卫第二声铃响时点击","Starbell echo: tap on the guardian's second chime"]:["星铃回响：守卫第二声铃响时按 G 键","Starbell echo: press G on the guardian's second chime"]));
 }
 window.addEventListener("keydown",e=>{if(e.repeat||e.ctrlKey||e.metaKey||e.altKey||e.key?.toLowerCase()!=="g"||e.target?.closest?.("input,textarea,select,[contenteditable]"))return;const g=window.__game,b=g?.battle;if(g?.scene!=="battle"||!b?.regionalCombat||document.querySelector("#panel.open"))return;e.preventDefault();echoTap(b,e.timeStamp||performance.now());});
 window.addEventListener("pointerdown",()=>{if(window.__game?.battle?.regionalCombat)unlockEcho();},{capture:true,passive:true});
 // Bell Rating (VIP): 1-3 bells from echo accuracy and knockouts, never from clear time.
 function bellRating(b,id,trial){
  // A Ring Back "Skip to the story" (duel-integration marks the echo) rang nothing: 0 bells, no guardian or trial best.
  if(b.regionalCombat?.echo?.skipped)return {count:0,hits:0,eligible:0,ko:false,record:false,best:0,chords:0,trial:null,skipped:true};
  const s=b.regionalCombat?.echo||{},eligible=s.eligible||0,hits=s.hits||0,ko=(b.team||[]).some(f=>!f.alive),ratio=eligible?hits/eligible:0;
  const count=!ko&&eligible>=2&&ratio>=.8?3:!ko||ratio>=.5?2:1;
  // A Guardian Trial keeps its own best (vipTrials) and never touches the normal guardian best.
  const tri=trial?recordTrial(id,trial,count):null,before=tri?tri.before:recordGuardian(id,count);
  return {count,hits,eligible,ko,record:count>before&&before>0,best:Math.max(before,count),chords:s.chords||0,trial:tri,guided:!!b._firstSafe};
 }
 const bellSvg='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a1.6 1.6 0 0 1 1.6 1.6v.5a6 6 0 0 1 4.4 5.8v3.6l1.7 2.6H4.3L6 14.5v-3.6a6 6 0 0 1 4.4-5.8v-.5A1.6 1.6 0 0 1 12 3Zm-2.3 15.2h4.6a2.3 2.3 0 0 1-4.6 0Z"/></svg>';
 function bellBlock(v){
  const el=document.createElement("div");el.className="cb-bell-rating";el.dataset.bells=String(v.count);el.setAttribute("role","img");
  el.setAttribute("aria-label",tr(["星铃评价："+v.count+"/3","Bell rating: "+v.count+" of 3"]));
  const row=document.createElement("div");row.className="cb-bell-row";for(let i=0;i<3;i++){const s=document.createElement("span");s.className="cb-bell"+(i<v.count?" on":"");s.innerHTML=bellSvg;row.append(s);}
  const p=document.createElement("p");p.className="sub center";
  p.textContent=tr(["回响 "+v.hits+"/"+v.eligible+" · "+(v.ko?"有猫咪倒下":"无猫咪倒下")+(v.chords?" · 星铃和弦 ×"+v.chords:""),"Echoes "+v.hits+"/"+v.eligible+" · "+(v.ko?"a cat was knocked out":"no knockouts")+(v.chords?" · Starbell Chord ×"+v.chords:"")]);
  const hint=document.createElement("p");hint.className="sub center cb-bell-hint";
  hint.textContent=v.count===3?tr(v.record?["新纪录！三铃齐鸣。","New record! All three bells ring."]:["三铃齐鸣！","All three bells ring!"]):tr(["三铃：守卫铃响两声时，等第二声再按星铃；十次里答对八次，且没有猫咪倒下。","Three bells: when the guardian's bell rings twice, tap the Starbell on the second chime. Answer 8 in 10, with no cat knocked out."]);
  el.append(row,p,hint);return el;
 }
 // starbell-5 (RPG-CORE): the bell-house rematch has its own readable pattern. Belltongue glows gold for 1 s, then lunges
 // at the spot where you stood when the glow began. Dodge (or step out of the ring) and it misses, staggering for a counter.
 const LUNGE_HEAD=["⚠ 它要扑来！点「闪避」","⚠ It will lunge! Tap Dodge"];
 /* scorer B pace r1 + PA ruling: a lunge warning is on screen its full reading time (+0.1 s) before the lunge lands, so the wind-up lasts at least that long */
 function warnFloor(b,L,head){const P=window.SBPace,h=head||(b._vipWild>=2?INTERRUPT.head:LUNGE_HEAD);if(!P?.rt)return;const need=P.rt({zh:h[0],en:h[1]})/1000+.1;if(L.t+LUNGE.dash<need){L.t=need-LUNGE.dash;L.full=L.t+LUNGE.dash;}}
 const LUNGE=Object.freeze({first:4.2,period:6.4,glow:1.0,dash:.28,radius:58,hit:.26,stagger:1.6});
 /* review r6 #1: only the first, coached guardian fight gets the scripted lunge; later regional bosses keep their own kit. */
 /* starbell-7b (director fix 3): in Gran's wild fights, Help, Auto/Manual, Retreat and the region box fold into one corner button. */
 const MORE_LABEL=["⋯ 更多","⋯ More"];
 const foldWildTools=ui=>{const tools=ui.querySelector(".battle-tools");if(!tools)return;ui.classList.remove("sb-more-open");let b=tools.querySelector("#sb-hud-more");
  if(!b){b=document.createElement("button");b.type="button";b.id="sb-hud-more";b.className="btn ghost tiny-btn";b.onclick=()=>{const open=ui.classList.toggle("sb-more-open");b.setAttribute("aria-expanded",String(open));};tools.prepend(b);}
  moreLabel(b);b.setAttribute("aria-expanded","false");};
 const moreLabel=b=>{if(b)b.textContent=window.MorrowwishI18n?.get?.()==="zh"?MORE_LABEL[0]:MORE_LABEL[1];};
 const lightWild=region=>region==="harbor"&&!!window.State?.S?.vipRpg?.firstWin&&(window.State.S.vipRpg.wild|0)<2;
 const guidedFirst=b=>!!(b._guidedGuardian&&b._firstSafe);
 /* rule J + starbell-10 (NEXT-ROUND-PLAN rev 2): fight 1 has 4 lunges, the 3rd and 4th lunge twice; 2 perfect dodges earn +1 Chime and break the armour. No hidden HP hold (rule H). */
 const J=Object.freeze({dodges:2/* story-1: dodged lunges that break the toughness segments (FUN-CHECK r5: 3 -> 2, fight 1 felt long) */,lunges:4,second:1.0/* human pace v2 C2: the second dash of a double also glows 1 s (was .6) */,glow:1.0/* C2: nothing on the first fight is faster than 1 s (was .8) */,tiredAt:.08,hpMul:8,endFailsafe:40,angry:["它更凶了：连扑两次！","Angrier now: it lunges twice!"],tired:["它累坏了：打倒它！","It's worn out: finish it!"]});
 const GUIDED_LEAD=2.6;
 /* first-play round 2 (fresh player: ~22 taps to find the timing): fight 1 only, a dodge in the last .7 s of the 1.08 s glow+dash counts (later fights keep POUNCE.perfect .35) */const J_WIN=.7;/* s: lead-in before the first guided glow, with the line already up */
 /* director 17686126 #2: the decision line is held on screen, just above the player's controls, from the glow until the lunge
    resolves (the old floating text was cut to 11 characters and lasted half a second). The Dodge button pulses meanwhile. */
 /* story-1 (FUN-CHECK r7 trace): the interrupt Skill 1 teaches in wild fight 1 keeps working in wild fight 2, where it charges the Ultimate */if(BP&&typeof BP.skillQ==="function"&&!BP.__sbInterrupt){BP.__sbInterrupt=true;const sq=BP.skillQ;BP.skillQ=function(...a){const r=sq.apply(this,a);try{const L=this.regionalCombat?.lunge;if(r!==false&&this._vipWild>=2&&(!a[0]||a[0]===this.me?.())&&L&&L.phase==="glow"&&L.e?.alive)interrupt(this,L);}catch(err){console.warn("interrupt",err);}return r;};}
 /* story-1 (FUN-CHECK r8, director 09:0xZ b): wild fight 1 shows the Chimes it will keep, live (the same floor(E/25), at most 4, as loop-core keepOf) */function w1Hud(b){const ui=document.getElementById("battle-ui");if(!ui||b._vipWild!==2)return;let c=document.getElementById("sb-w1-chimes");if(!c){c=document.createElement("div");c.id="sb-w1-chimes";c.setAttribute("role","status");ui.append(c);}const n=Math.max(0,Math.min(4,Math.floor((b._vipW2Energy||0)/25)));c.textContent=tr(["铃音 "+n,"Chimes "+n]);}
 function interrupt(b,L){const e=L.e;L.phase="idle";L.next=b._vipWild===2?INTERRUPT.stun+W1_LUNGE.after:LUNGE.period;/* round 9: the next glow comes 0.2 s after the stun ends; Skill 1 (cd 4.5 s x SKILL_CD_MULT 1.3, about 5.1-5.9 s) is back only after that glow and dash (3.2 + 1.28 s), so the next answer is a dodge */L.double=false;L.second=false;e.pose=null;e.staggerT=Math.max(e.staggerT||0,INTERRUPT.stun);lungeCall(b,false);if(b._vipWild===2||b._vipWild===3){const p0=pState(b);p0.counterUntil=Math.max(p0.counterUntil,(b.t||0)+INTERRUPT.stun);}/* story-1 round 11: the interrupt stun is a claw window, x3 */b._vipInterrupts=(b._vipInterrupts|0)+1;if(b._vipWild===2){b._vipW2Energy=Math.min(100,(b._vipW2Energy||0)+25);w1Hud(b);}else b.gainUlt?.(25);b.vfx?.ring?.(e.x,e.y,{r0:20,vr:140,life:.5,color:"#ffd36b",width:5});b.vfx?.text?.(e.x,e.y-84,tr(INTERRUPT.float),"#ffd36b",22);}
 function lungeCall(b,on,keep){if(on&&!b._vipLungeOpen)window.__game?._paceToastYield?.();/* human pace A6: a toast on screen steps aside for the live warning and comes back whole after it */b._vipLungeOpen=!!on;const ui=document.getElementById("battle-ui"),P=window.SBPace;let old=document.getElementById("sb-lunge-call");document.getElementById("mv-dodge")?.classList.toggle("sb-lunge-pulse",!!on);if(!on){const close=()=>{old?.remove();P?.release?.("lunge");/* starbell-10c item 4: between the dashes of a double nothing is flushed; held lines and toasts come after the last dash *//* review C2-6: a close that fires after the battle ended flushes nothing (no line or toast on the result screen) */if(!keep&&(b.done||(window.__game&&window.__game.battle!==b))){b._sbPend=null;b._sbHeldToast=null;}if(!keep){if(b._sbPend){const q=b._sbPend;b._sbPend=null;pLine(b,q[0],q[1],q[2]);}if(b._sbHeldToast){const h=b._sbHeldToast;b._sbHeldToast=null;setTimeout(()=>window.__game?.toast?.(h),0);}}};
  /* VIP human pace (ACCEPTANCE R3): once the danger has passed, "✓ Dodged!" stays its reading time before the banner goes; the warning itself stays a live prompt (N2) */const safeAt=old?._sbSafeAt,ab=old?.querySelector("b");if(old&&!b.done&&safeAt!=null&&ab&&P?.left&&P.left(ab)>0){if(old._sbClosing)return;old._sbClosing=true;/* scorer B pace r3: the close waits until the text keeper says the words were on screen their reading time */old._sbClose=close;P.whenRead(ab,()=>{if(old._sbClosing&&old.isConnected){old._sbClosing=false;close();}});return;}if(old)old._sbClosing=false;close();return;}
  /* a new danger replaces a "Dodged!" still on screen (fallback: bellLunge waits for it, textBusy); the keeper carries the rest of its time */if(old?._sbClosing){old._sbClosing=false;/* review r3 #4: the real close, so held lines and toasts are flushed and the slot is released */if(old._sbClose)old._sbClose();else old.remove();old=null;}if(old||!ui)return;P?.claim?.("lunge",3000);/* a raised banner hides the centre line, which waits for it with the time it had left (T2) *//* scorer B pace r1: a centre line already up is no longer hidden by the warning; it keeps its full reading time beside it (two blocks at most) */
  const d=document.createElement("div");d.id="sb-lunge-call";d.setAttribute("role","status");const a=document.createElement("b");a.textContent=tr(b._sbCallHead||(b._vipWild>=2?INTERRUPT.head:LUNGE_HEAD));b._sbCallHead=null;/* starbell-10: the J3 and slowed-ring lines head this banner, so only one banner shows */const c=document.createElement("span");/* director 18:03Z line 7: the stake names what the meter will really do (full only in fight 1; +25 / -15 in the loop fights) *//* starbell-9c fix 5: fight 1 has no Ultimate; a dodge stuns the guardian */c.hidden=guidedFirst(b)||b._vipWild===2;/* story-1 (supervisor #2, bar B): fight 1 shows the headline only; the HUD holds the count. Wild fight 2 too: it has no Ultimate (supervisor r3 #1) */c.textContent=tr(guidedFirst(b)||b._vipWild===2?["",""]:/* rule H2: the HP a lunge takes varies with level and guard, so the warning names no HP number; the meter moves are caps */b._vipWild?["躲开：必杀充能 · 被扑中：掉血，必杀减少","Dodge it: charges the Ultimate · Get hit: lose HP and some Ultimate"]/* story-1 (FUN-CHECK r6, all 3: too many numbers in the wild fight 2 banner): no numbers */:["躲开：趁机反击 · 被扑中：掉血","Dodge it: then counter · Get hit: lose HP"]);d.append(a,c);ui.append(d);P?.keep?.(a,{slot:"lunge",prompt:true});/* the warning is a live prompt: it may end on the player's Dodge */}
 /* self-play v44 x30-47s: a fixed spot covered the player at the arena edge. The line now sits 80 px above the player, or below
    them when they stand high, kept clear of the HUD and the controls. */
 /* starbell-9c (scorer F 9b en guess 2, rule H2): once the player's dodge has made them safe, the banner says so at once instead of still asking for Dodge */
 const DODGED=["✓ 躲开了！等它扑空","✓ Dodged! Let it miss"];
 /* scorer B pace r3: text still owed reading time (keeper) that a new lunge banner would cut or cover: a toast on screen, or "Dodged!" on the banner */
 function secondDash(b,L,e,me){L.phase="glow";L.t=J.second;L.full=L.t+LUNGE.dash;warnFloor(b,L,null);L.g2=L.t;/* supervisor r2 #2: the second warning also gets its reading time before it lands */L.t0=b.t||0;L.tap=null;L.lead=null;L.ring=0;L.tx=me.x;L.ty=me.y;L.ox=e.x;L.oy=e.y;L.safe=new Set();L.safeShown=false;e.pose="windup";lungeCall(b,false,true);lungeCall(b,true);}
 function textBusy(b){const P=window.SBPace;if(!P?.left)return false;const box=document.getElementById("sb-lunge-call"),a=box?.querySelector("b");if(a&&box._sbSafeAt!=null&&P.left(a)>0)return true;const t=window.__game?._paceToastCur?.el;return !!(t&&t.isConnected&&P.left(t)>0&&(P.shown(t)||performance.now()-(t._sbBorn||0)<1000));}/* scorer B pace r3 (slot scan 1280 en): a toast added this moment, still fading in, also holds the lunge, so it never flashes and steps aside */
 function lungeSafe(L,me){if(!me||!L.safe?.has(me)||L.safeShown||L.tap==null)return;/* starbell-10c (scorer B 10 rule H): "Dodged" only after a Dodge press in this glow */const a=document.querySelector("#sb-lunge-call b");if(!a)return;L.safeShown=true;a.textContent=tr(DODGED);window.SBPace?.keep?.(a,{slot:"lunge"});/* scorer B pace r3: the confirmation is timed by the text keeper */const box=document.getElementById("sb-lunge-call");if(box)box._sbSafeAt=performance.now();document.getElementById("mv-dodge")?.classList.remove("sb-lunge-pulse");}
 function lungePos(){/* starbell-8 item 2: fixed at the top edge under the boss bar (CSS), never over the arena centre */}
 /* starbell-10: the HUD counter (准 n/2, shown from the first real glow, never after the practice), the armour, the centre line, the grades */
 /* a sound never breaks a fight: an audio error is swallowed here */const ding=(n,o)=>{try{chime(n,o);}catch{}};
 function pState(b){return b._sbP||(b._sbP={armour:false/* story-1 (bar A: fight 1 teaches one thing): no armour rule, the 3 dodges are the whole lesson */,counterUntil:-1,noPerfect:0,armourShown:false});}
 function pLine(b,pair,ms=2200,resume){const ui=document.getElementById("battle-ui");if(!ui)return;const P=window.SBPace;/* VIP human pace (ACCEPTANCE T2, A3): the line stays at least its reading time; a line resumed after a banner keeps the time it had left */if(!resume&&P?.rt)ms=Math.max(ms,P.rt({zh:pair[0],en:pair[1]}));/* D5: one banner at a time; a line raised under the lunge warning waits for it to close */if(document.getElementById("sb-lunge-call")){b._sbPend=[pair,ms,resume];return;}
  /* scorer B pace r1: a newer line never cuts a shown one; it waits until the shown line has had its reading time */{const cur=document.getElementById("sb-pounce-line");if(cur?.classList.contains("sb-on")&&cur._sbPair&&cur._sbPair[0]?.[0]!==pair[0]){const left=P?.left?P.left(cur):(cur._sbLeft||0)-(performance.now()-(cur._sbAt||0));/* scorer B pace r3: the time it still owes on screen (text keeper) */if(left>40){b._sbPend=[pair,ms,resume];clearTimeout(b._sbPendT);b._sbPendT=setTimeout(()=>{if(!b.done&&b._sbPend&&!document.getElementById("sb-lunge-call")){const q=b._sbPend;b._sbPend=null;pLine(b,q[0],q[1],q[2]);}},left+30);return;}}}
  /* A6: one transient line at a time; while a toast, banner or callout holds the slot the line waits (the newest waiting line wins) */if(P?.claim&&!P.claim("pline",ms)){b._sbPend=[pair,ms,resume];clearTimeout(b._sbPendT);b._sbPendT=setTimeout(()=>{if(!b.done&&b._sbPend&&!document.getElementById("sb-lunge-call")){const q=b._sbPend;b._sbPend=null;pLine(b,q[0],q[1],q[2]);}},Math.min(250,P.busy()+40));/* code review r1: retry at most every 250 ms, so a holder that lets go early does not keep the line waiting */return;}
  let d=document.getElementById("sb-pounce-line");if(!d){d=document.createElement("div");d.id="sb-pounce-line";d.setAttribute("role","status");ui.append(d);}d._sbPair=[pair,ms];d._sbLeft=ms;d._sbAt=performance.now();d.textContent=tr(pair);d.classList.add("sb-on");clearTimeout(d._t);const tok=d._sbTok=(d._sbTok|0)+1,hide=()=>{if(d._sbTok!==tok)return;d.classList.remove("sb-on");P?.release?.("pline");};
  /* scorer B pace r3: the line is held by the text keeper until it has been on screen its reading time */if(P?.keep){P.keep(d,{slot:"pline",min:ms});d._t=setTimeout(()=>P.whenRead(d,hide),Math.min(ms,400));}else d._t=setTimeout(hide,ms);}
 function jHud(b,L){const ui=document.getElementById("battle-ui");if(!ui)return;let c=document.getElementById("sb-j-mark");if(!guidedFirst(b)||!L||(!(L.count|0)&&L.phase!=="glow"&&L.phase!=="dash")){c?.remove();return;}if(!c){c=document.createElement("div");c.id="sb-j-mark";c.setAttribute("role","status");ui.append(c);}const t=tr(["躲开 "+Math.min(J.dodges,b._sbDodges|0)+"/"+J.dodges,"Dodged "+Math.min(J.dodges,b._sbDodges|0)+"/"+J.dodges]);/* story-1: the goal is J.dodges dodges, one counter only */if(c.textContent!==t)c.textContent=t;c.classList.toggle("sb-j-done",(L.perfects|0)>=POUNCE.need);c.classList.toggle("sb-armour",!!pState(b).armour);}
 function breakArmour(b){const s=pState(b);if(!s.armour)return;s.armour=false;const me=b.me?.();pLine(b,PT.broke);if(me)b.vfx.text(me.x,me.y-118,tr(["护甲裂开了！","Cracked!"]),TONE.gold,22);chord(1.2);jHud(b,b.regionalCombat?.lunge);}
 function tired(b,e){if(!e?.alive||b._sbTired)return;b._sbTired=true;e.hp=Math.min(e.hp,e.maxhp*J.tiredAt);pLine(b,J.tired);}
 /* the ring closes on the impact point and lands at impact; a dodge made during this lunge is recorded with its lead time */
 function closeRing(b,L,me){const left=Math.max(0,L.phase==="glow"?L.t+LUNGE.dash:L.t);if(me&&L.tap==null&&b._sbDodgeAt!=null&&b._sbDodgeAt>=L.t0){L.tap=b._sbDodgeAt;L.lead=left+((b.t||0)-b._sbDodgeAt);if(guidedFirst(b))L.safe.add(me);/* J1 floor: in fight 1 any dodge made in the glow is safe */}
  if(guidedFirst(b))return;/* round 2: fight 1 draws a steady ring in firstRing */L.rt=(L.rt||0)-(b._lastDt||.016);if(L.rt>0)return;L.rt=.05;const k=Math.min(1,left/(L.full||1.08)),win=left<=POUNCE.perfect;b.vfx.ring(L.tx,L.ty,{r0:LUNGE.radius+(POUNCE.ringFrom-LUNGE.radius)*k,vr:0,life:.07,color:L.tap!=null?"#9fe3a8":win?"#fff4cf":"#ffd36b",width:win?6:4});}
 function graded(b,L,e,me,g){const s=pState(b);if(g==="perfect"){L.perfects=(L.perfects|0)+1;L.gotPerfect=true;b.slowmo=Math.max(b.slowmo||0,POUNCE.slow);b.flash=Math.max(b.flash||0,.22);s.counterUntil=(b.t||0)+POUNCE.counterS;e.staggerT=Math.max(e.staggerT||0,POUNCE.perfectStun);
   b.vfx.text(me.x,me.y-70,tr(PT.perfect),TONE.gold,28);b.vfx.ring(me.x,me.y,{r0:20,vr:260,life:.4,color:TONE.gold,width:6});if(guidedFirst(b))pLine(b,PT.counter,1600);/* supervisor r4 #3c: no centre line in the wild fights besides the lesson and the banner */ding("e5",{rate:2,volume:.22});ding("g4",{rate:4,volume:.18,delay:.06});}
  else{L.early=true;e.staggerT=Math.max(e.staggerT||0,guidedFirst(b)?POUNCE.earlyStagger:LUNGE.stagger);if(guidedFirst(b)&&!b.coach&&!graceDodge(b)){b.hurtMe(me.maxhp*POUNCE.graze,e.x,e.y,me);if(e.staggerT<=POUNCE.earlyStagger)e._sbGrazeEnd=(b.t||0)+e.staggerT;}/* starbell-12: after 3 lunges with no 准 an early dodge no longer grazes (rule 13 failsafe, by attempts) *//* starbell-13 (PA 21:25Z): a graze is not a dodge, so the pause it sets is not shown as 虚弱 (battle.js staggerShown); a longer stagger already running stays shown (supervisor r1 #1) *//* starbell-10c (scorer B 10 J5): early is no longer free in fight 1 */b.vfx.text(me.x,me.y-70,tr(PT.early),TONE.grey,22);if(guidedFirst(b))pLine(b,PT.earlyLine);/* story-1 (supervisor r4 #3c): the graze line is true only in fight 1, and in the wild fights it was a third instruction text */ding("c5",{rate:.9,volume:.16});}
  if(!L.first)L.first=g;}
 /* starbell-12 (scorer B starbell-11 item 1, row 1): a graze that costs HP is not a dodge. After 3 lunges in a row with no 准 (the slow-ring assist point) an early dodge is safe and counts, so fight 1 cannot stall (rule 13). */
 const graceDodge=b=>(pState(b).noPerfect|0)>=POUNCE.assistAfter;
 function jAfter(b,L,me,n,hit){const s=pState(b);const early=!!L.early,grace=graceDodge(b);L.early=false;if(!L.gotPerfect)s.noPerfect=(s.noPerfect|0)+1;else s.noPerfect=0;L.gotPerfect=false;
  if(s.armour&&!armourAfter({perfects:L.perfects|0,since:0}))breakArmour(b);jHud(b,L);
  if(!b._sbJMark&&(L.perfects|0)>=POUNCE.need){b._sbJMark=true;}/* story-1 (supervisor 07:4xZ #1, bar A/B): fight 1 has no Chime bonus, no perfect counter and no centre line for it; the dodge count is the only lesson */
  if(hit)b.vfx.text(me.x,me.y-92,tr(["被扑中了！","Hit!"]),"#ff8a8a",20);/* starbell-10b: the mark lives on the HUD; the float stays short so nothing is cut */
  /* story-1: a lunge the player dodged (Dodge pressed in this glow, not hit) breaks one toughness segment; after the last one the beast is worn out *//* supervisor r4 #3c: toughness and the worn-out line are fight 1's lesson only; in the wild fights they were extra texts and capped the cat's HP */if(guidedFirst(b)&&!hit&&L.tap!=null&&(!early||grace)&&(b._sbDodges|0)<J.dodges){b._sbDodges=(b._sbDodges|0)+1;b._sbSegCue=-1;if(me)b.vfx.text(me.x,me.y-118,tr(["韧性碎了一格！","Poise cracked!"]),TONE.gold,22);if(b._sbDodges>=J.dodges)tired(b,L.e);}jHud(b,L);}
 /* battle.js calls this on every hit to an enemy: x0.4 grey through the armour, x3 gold in a counter window, else x1 white */
 function pounceHit(b,e){if(!(guidedFirst(b)||b._vipWild))return null;const s=pState(b),st={armour:guidedFirst(b)&&!!s.armour,counter:(b.t||0)<s.counterUntil};
  if(st.armour&&!st.counter&&!s.armourShown){s.armourShown=true;pLine(b,PT.armour,2600);}return {mul:hitMul(st),tone:TONE[hitTone(st)],big:st.counter};}
 /* the dodge lesson (plan row 13): the ring closes slowly around the player; tap as it closes. An early tap repeats the step and costs nothing; the 3rd early tap is accepted (rule 13). */
 const PRACTICE=1.3;/* s of slowed battle time per ring: about 30% of a real lunge's speed */
 function practiceRing(b,c,dt){const me=b.me?.();if(!me)return;c._pt=(c._pt||0)+dt;if(guidedFirst(b))return;/* round 2: fight 1 draws a steady ring in firstRing */c._prt=(c._prt||0)-dt;if(c._prt>0)return;c._prt=.05;const left=PRACTICE-(c._pt%PRACTICE),win=left<=POUNCE.perfect;b.vfx.ring(me.x,me.y,{r0:LUNGE.radius+(POUNCE.ringFrom-LUNGE.radius)*(left/PRACTICE),vr:0,life:.07,color:win?"#fff4cf":"#ffd36b",width:win?6:4});}
 function practice(b){const c=b.coach;if(!(b._guidedGuardian&&c&&c.steps[c.i]?.key==="dodge"))return true;const me=b.me?.(),e=b.liveEnemies?.()[0];if(!me||!e)return true;const left=PRACTICE-((c._pt||0)%PRACTICE),ok=left<=(guidedFirst(b)?J_WIN:POUNCE.perfect);
  if(!ok&&(c._early|0)<1){c._early=(c._early|0)+1;/* starbell-10c (director WHY-NO-PASS): a short practice, the 2nd try is accepted */me.dodgeCd=0;b.vfx.text(me.x,me.y-70,tr(PT.early),TONE.grey,22);pLine(b,PT.earlyLine);ding("c5",{rate:.9,volume:.16});return false;}
  if(ok){const s=pState(b);s.counterUntil=(b.t||0)+POUNCE.counterS;e.staggerT=Math.max(e.staggerT||0,POUNCE.perfectStun);/* story-1 round 11 (script check #1): the practice perfect stuns too, so its x3 window is the same 「晕住」 as a real one */b.slowmo=Math.max(b.slowmo||0,POUNCE.slow);b.flash=Math.max(b.flash||0,.22);b.vfx.text(me.x,me.y-70,tr(PT.perfect),TONE.gold,28);pLine(b,PT.counter,1600);ding("e5",{rate:2,volume:.22});ding("g4",{rate:4,volume:.18,delay:.06});}
  else{b.vfx.text(me.x,me.y-70,tr(PT.early),TONE.grey,22);}return true;}
 window.SBPounce=Object.freeze({pounceHit,practice,practiceRing,T:PT});
 function bellLunge(b,r,dt){
  const e=(r.lunge&&r.lunge.phase!=="idle"&&r.lunge.e?.alive)?r.lunge.e:b.liveEnemies()[0],me=b.me?.();if(!e||!me)return false;const L=r.lunge||(r.lunge={phase:"idle",next:guidedFirst(b)?GUIDED_LEAD:LUNGE.first,told:false});
  /* starbell-7 (scorer B 08423fd4 #1): the guided lunge is named the moment the lessons end and held through the lead-in, glow and dash, so a still or mashing player sees it. */
  /* starbell-8 item 2 (director 16:07Z): the lunge banner shows only from the wind-up (glow) to the resolve, not through the idle lead-in */
  {const dealt=(L._hp??e.hp)-e.hp;if(dealt>0&&L._e===e&&dealt<=e.maxhp*.15)L.hitMax=Math.max(L.hitMax||0,dealt);/* review r6 #1: an Ultimate, a counter or damage piled up over skipped frames is not the next hit */L._hp=e.hp;L._e=e;}/* pace r6: the biggest hit seen on this foe */
  if(L.phase==="idle"){if(r.cast)return false;if(guidedFirst(b)&&(b._sbDodges|0)>=J.dodges)return false;if(!guidedFirst(b)&&e.hp<=Math.max(L.hitMax||0,e.maxhp*.02))return false;/* pace r6 guard 4: no lunge warning the next hit would cut by beating the foe (not fight 1, whose lunges must come until both dodges) *//* story-1: the lunges keep coming until J.dodges (2) are dodged */L.next-=dt;if(L.next>0)return false;if(textBusy(b)){b._sbLungePending=performance.now();return false;}b._sbLungePending=0;/* scorer B pace r3: a lunge due while a toast or "Dodged!" still owes reading time starts the moment it is read; no new toast starts meanwhile */
   L.phase="glow";L.e=e;L.scale=guidedFirst(b)?ringScale(pState(b).noPerfect):1;if(L.scale<1&&!L.slowShown){L.slowShown=true;b._sbCallHead=PT.slow;}L.t=(guidedFirst(b)?J.glow:LUNGE.glow)/L.scale;L.full=L.t+LUNGE.dash;L.t0=b.t||0;L.tap=null;L.lead=null;L.tx=me.x;L.ty=me.y;L.ox=e.x;L.oy=e.y;L.ring=0;L.safe=new Set();L.safeShown=false;e.pose="windup";L.double=guidedFirst(b)&&(L.count|0)>=2;L.second=false;L.anyHit=false;if(L.double&&!L.angryShown){L.angryShown=true;b.vfx.text(e.x,e.y-84,tr(["连扑两次！","Twice!"]),"#ff9a6a",22);b._sbCallHead=J.angry;/* starbell-10: the full J3 line heads the lunge banner (floats keep 11 characters) */}
   /* scorer B pace r1 + PA ruling: the warning words are on screen their full reading time before the lunge lands, so the wind-up lasts at least that long */if(guidedFirst(b)||b._vipWild)warnFloor(b,L,b._sbCallHead);L.g1=L.t;
   if(!L.told){L.told=true;if(!b._vipWild)/* review s9 r2 #12: the banner alone, one prompt at a time */notice(b,"它发光了——马上扑向你站的地方！点「闪避」或走开。","It glows, then lunges where you stand! Dodge or step away.");}
   b.vfx.text(e.x,e.y-58,tr(["✦ 发光了！","✦ Glowing!"]),"#ffd36b",18);if(guidedFirst(b)||b._vipWild)lungeCall(b,true);return true;}
  if(L.phase==="glow"){L.t-=dt;L.ring-=dt;if(guidedFirst(b))lungePos(b,me);/* director 17686126 #2: a short slow-motion while the zone still tracks, so the glow reads as a decision *//* starbell-10 (scorer B 9d: "the red circle follows you"; "the warning comes long before the leap"): the circle stays where the glow started, and the ring closing on it says when */closeRing(b,L,me);if(L.ring<=0){L.ring=.22;b.vfx.ring(e.x,e.y,{r0:30,vr:90,life:.4,color:"#ffd36b",width:4});b.vfx.ring(L.tx,L.ty,{r0:LUNGE.radius,vr:-30,life:.3,color:"#ff7a5a",width:3});}
   if(L.t<=.3)for(const f of living(b))if((f.inv||0)>0||(f.dashT>0&&!f._dashIn))L.safe.add(f);lungeSafe(L,me);
   if(L.t<=0){L.phase="dash";L.t=LUNGE.dash;L.ox=e.x;L.oy=e.y;}return true;}
  if(L.phase==="gap"){if(textBusy(b))return true;secondDash(b,L,e,me);return true;}
  if(L.phase==="dash"){L.t-=dt;if(guidedFirst(b))lungePos(b,me);closeRing(b,L,me);const k=1-Math.max(0,L.t)/LUNGE.dash;e.x=L.ox+(L.tx-L.ox)*k;e.y=L.oy+(L.ty-L.oy)*k;
   for(const f of living(b))if((f.inv||0)>0||(f.dashT>0&&!f._dashIn))L.safe.add(f);lungeSafe(L,me);
   if(L.t>0)return true;
   let hit=false;const hp0=me.hp;for(const f of living(b)){if(L.safe.has(f)||Math.hypot(f.x-L.tx,f.y-L.ty)>LUNGE.radius)continue;hit=true;b.hurtMe(f.maxhp*(guidedFirst(b)?.5:b._vipW3?.lunge||LUNGE.hit),f.x,f.y,f);}
   /* review s9 r2 #3: in the loop fights the stake is the player's own cat; an ally in the zone does not cost the player Ultimate */const meHit=!L.safe.has(me)&&Math.hypot(me.x-L.tx,me.y-L.ty)<=LUNGE.radius;if(b._vipWild||guidedFirst(b))hit=meHit;/* starbell-10c rule H2: the fight-1 floor is said, not hidden */if(guidedFirst(b)&&me.hp<=1&&!b._sbShieldSaid){b._sbShieldSaid=true;pLine(b,["暮铃护住了你！别再硬吃扑击","Luna shielded you! Don't take another"],2400);}/* review 9c r3 #3: in fight 1 the J count is the player's own dodge too */
   b.vfx.ring(L.tx,L.ty,{r0:16,vr:160,life:.45,color:hit?"#ff5a5a":"#9fe3a8",width:5});/* starbell-10: a safe dodge made in this glow is graded: 准！ (last .35 s, also on a slowed ring) or 早了 */if(!meHit&&L.tap!=null&&(guidedFirst(b)||b._vipWild))graded(b,L,e,me,guidedFirst(b)?(L.lead<=J_WIN+1e-9?"perfect":"early"):gradeDodge(L.lead));
   /* rule J3: a double lunge dashes again 0.6 s later at where the player is now; it counts as one lunge, dodged only if both dashes miss *//* starbell-10c bar 6: a perfect on the first dash stuns the beast, which ends the double */if(L.double&&!L.second&&!((e.staggerT||0)>POUNCE.earlyStagger)){L.second=true;me.dodgeCd=0;/* starbell-9d (H2): Dodge is ready for the second dash */L.anyHit=hit;/* scorer B pace r3: "Dodged!" from the first dash is read in full before the second warning replaces it */if(textBusy(b)){L.phase="gap";return true;}secondDash(b,L,e,me);return true;}hit=hit||!!L.anyHit;
   /* scorer B 9b fix 2: one float on the player per lunge; fight 1 and the loop fights name the outcome there, so nothing piles on the boss */if(!guidedFirst(b)&&!b._vipWild)b.vfx.text(L.tx,L.ty-60,hit?tr(["被扑中了！下次发光时先闪避","Hit! Dodge next glow"]):tr(["躲开了！快反击","Dodged! Counter now"]),hit?"#ff8a8a":"#9fe3a8",18);
   lungeCall(b,false);e.pose=null;if(!hit&&L.tap==null){e.staggerT=Math.max(e.staggerT||0,guidedFirst(b)?POUNCE.earlyStagger:LUNGE.stagger);}/* starbell-9 line 1: in the loop fights a clean dodge earns +25 Ultimate and a lunge hit costs 15 */if(b._vipWild===2){/* story-1 (supervisor r3 #1): wild fight 2 has no Ultimate, so nothing names it; dodges still fill a hidden meter that is banked as Chimes */const lost=Math.round(100*Math.max(0,hp0-me.hp)/Math.max(1,me.maxhp));if(hit){b._vipLungeHits=(b._vipLungeHits|0)+1;b._vipLungeHitPct=(b._vipLungeHitPct|0)+lost;}b._vipW2Energy=Math.max(0,Math.min(100,(b._vipW2Energy||0)+(hit?-15:25)));w1Hud(b);b.vfx.text(me.x,me.y-92,hit?tr(["−"+lost+"% 血","−"+lost+"% HP"]):tr(["躲开了！","Dodged!"]),hit?"#ff8a8a":"#ffd36b",18);}else if(b._vipWild){const u0=b.ult||0;if(hit)b.ult=Math.max(0,u0-15);else b.gainUlt?.(25);/* rule H2: the shown numbers are the ones really spent (HP lost, Ultimate moved after the 0/100 clamps) */const du=Math.round((b.ult||0)-u0),lost=Math.round(100*Math.max(0,hp0-me.hp)/Math.max(1,me.maxhp));if(hit){b._vipLungeHits=(b._vipLungeHits|0)+1;b._vipLungeHitPct=(b._vipLungeHitPct|0)+lost;}b.vfx.text(me.x,me.y-92,hit?tr(["−"+lost+"% 血"+(du?" · 必杀 "+du:""),"−"+lost+"% HP"+(du?" · Ultimate "+du:"")]):/* director 19:30Z fix 4: a clean dodge names itself and the real gain */du?tr(["闪避 · 必杀 +"+du,"Dodged · Ult +"+du]):tr(["闪避 · 必杀已满","Dodged · Ult full"]),hit?"#ff8a8a":"#ffd36b",18);}L.phase="idle";/* starbell-10c bar 6: the next glow waits for the stun to end */L.next=guidedFirst(b)?Math.max(.4,(e.staggerT||0)+.3,POUNCE.period-((L.g1??J.glow/(L.scale||1))+LUNGE.dash)-(L.double?(L.g2??J.second)+LUNGE.dash:0)/* supervisor r2 #4: the glow actually used, so start to start stays POUNCE.period */):(b._vipW3?.period||(b._vipWild===2?W1_LUNGE.gap:LUNGE.period));/* starbell-10: fight-1 lunges every 4.0 s start to start; W3 lever A: every 4.5 s in wild fight 3 */if(guidedFirst(b)){const n=L.count=(L.count|0)+1;if(!hit)L.dodges=(L.dodges|0)+1;jAfter(b,L,me,n,hit);if(n>1)return true;b._postLungeDone=true;/* the win card names the first lunge's outcome (perfect, early or hit) */b._vipLunge=hit?"hit":L.first==="perfect"?"dodge":"early";b._vipLungeLoss=Math.max(0,Math.round(hp0-me.hp));b._vipLungePct=Math.round(100*b._vipLungeLoss/Math.max(1,me.maxhp));}return true;}
  return false;
 }
 /* story-1 round 11 (director 09:2xZ): in fight 1 and wild fight 1 the claw is pressed by hand. While a stun window is open (a perfect dodge, or an interrupt in wild fight 1) the claw button pulses; a window that passes with no claw keeps it pulsing and counts a miss, and so does a foe held 3.5 s at 1 HP with no claw. After 3 misses battle.js lets Luna or the ally finish. */
 function handTick(b,r){const btn=document.getElementById("mv-basic");if(!b.sbHand?.()){if(btn?.classList.contains("sb-claw-pulse"))btn.classList.remove("sb-claw-pulse");return;}
  const g=b.game;if(g?.isTouch&&g.touchAutoFire){g.touchAutoFire=false;g.syncTouchBattleUI?.();}
  const s=pState(b),t=b.t||0,claw=b._sbClawAt??-9;
  if(b._vipWild===2&&b._sbLure&&!b._sbLureOn){b._sbLureOn=true;const e=(b.liveEnemies?.()||[])[0];if(e){e.staggerT=Math.max(e.staggerT||0,HAND.lure);s.counterUntil=Math.max(s.counterUntil,t+HAND.lure);b.vfx?.text?.(e.x,e.y-84,tr(["晕住了！","Stunned!"]),"#ffd36b",22);}if(r&&!r.lunge)r.lunge={phase:"idle",next:LUNGE.first+HAND.lure,told:false};}
  const open=t<s.counterUntil;
  if(open&&s.winUntil!==s.counterUntil){s.winUntil=s.counterUntil;if(s.winAt==null||!s.winOpen)s.winAt=t;s.winOpen=true;}
  if(s.winOpen&&!open){s.winOpen=false;if(claw<s.winAt){b._sbMissed=(b._sbMissed|0)+1;s.miss=true;}}
  if(b._sbHeldAt!=null&&t-b._sbHeldAt>=HAND.held){if(claw<b._sbHeldAt){b._sbMissed=(b._sbMissed|0)+1;s.miss=true;}b._sbHeldAt=null;}
  if(claw>(s.lastClaw??-9)){s.lastClaw=claw;s.miss=false;}
  btn?.classList.toggle("sb-claw-pulse",open||!!s.miss);}
 function tick(b,dt){
  const r=b.regionalCombat;handTick(b,r);if(r&&r._sbPanelShows===false)paintHud(b);/* scorer B pace r3: a panel text that waits for the one before it is re-tried each frame *//* starbell-10c item 14: the line that says the bell drew it comes once the beast is on screen */if(guidedFirst(b)&&!b._sbDrewIt&&(b.t||0)>.6){b._sbDrewIt=true;const e0=(b.liveEnemies?.()||[])[0];if(e0)pLine(b,["铃声把它引来了！","The bell drew it here!"],1800);}/* rule J2: the mark counter is on the HUD from the end of the lessons */if(guidedFirst(b)&&!b.coach&&!b.done)jHud(b,r?.lunge);/* story-1 (rule H): when the toughness segment holds the beast, say why, once per segment */if(guidedFirst(b)&&!b.coach&&!b.done&&(b._sbDodges|0)<J.dodges){const e0=(b.liveEnemies?.()||[])[0],fl=e0&&b.guidedFloor?b.guidedFloor(e0):0;if(fl>0&&e0.hp<=fl+e0.maxhp*.01&&b._sbSegCue!==(b._sbDodges|0)){b._sbSegCue=b._sbDodges|0;pLine(b,["躲开它的扑击，才能打穿","Dodge its lunge to break through"],2400);}}/* starbell-10 failsafes (rule 13), counted from the end of the lessons: the armour breaks at 30 s; the beast is worn out at 45 s */if(guidedFirst(b)&&!b.coach&&b._sbJT0==null){b._sbJT0=b.t||0;/* plan 1 "Pace": a counter hits x3 for 3 s, so the boss gets 5x its spirit when the lessons end (the bar keeps its fill) and lasts through all 4 lunges; after the 4th it is worn out */for(const e of b.liveEnemies?.()||[])if(!e._sbSized){e._sbSized=true;e._sbCapHp=e.maxhp;e.maxhp*=J.hpMul;e.hp*=J.hpMul;}}if(guidedFirst(b)&&!b.done&&b._sbJT0!=null){const since=(b.t||0)-b._sbJT0;if(pState(b).armour&&!armourAfter({perfects:r?.lunge?.perfects|0,since}))breakArmour(b);/* story-1 (bar A): no 40 s self-finish; the player's dodges end fight 1 */}/* review s9 r2 #9: a lunge caught mid-glow by a capture or the last enemy falling is called off */if(r?.lunge&&(r.lunge.phase==="glow"||r.lunge.phase==="dash"||r.lunge.phase==="gap")&&(b.captureSeq||!b.liveEnemies?.().length||(r.lunge.e&&!r.lunge.e.alive))){/* review s9 r4 #3: the lunger itself fell */r.lunge.phase="idle";r.lunge.next=LUNGE.period;for(const e of b.enemies||[])if(e?.pose==="windup")e.pose=null;}if(document.getElementById("sb-lunge-call")&&(b.done||!(r?.lunge&&(r.lunge.phase==="glow"||r.lunge.phase==="dash"||r.lunge.phase==="gap"))))lungeCall(b,false);if(r)echoClock(r);if(r)paintEcho(b);if(!r||b.done||b.captureSeq||b.coachHoldsEnemies?.()||b.game.battleHelpOpen||b.duoRun||b.duoCinematic||b.ultCinematic)return;
  // starbell-5: the bell-house rematch uses its glow-then-lunge pattern all fight; the guided first fight gets one real,
  // unprompted lunge after its four lessons (scorer B afa36e3f: "a tutorial wearing a boss costume"), then it can be finished.
  /* review s9 r1 #1: the loop fights (wild 2 and 3) get the glow-then-lunge too, so the +25 dodge / -15 hit Ultimate rule (starbell-9 line 1) and RISK's "when it glows it lunges" are real. */
  const lungeFight=b.libraryEncounter?.bossId==="bellhouse"||(guidedFirst(b)&&!b.coach&&(b._sbDodges|0)<J.dodges)/* story-1: the lunges keep coming until J.dodges (2) are dodged */||!!b._vipWild;
  if(lungeFight&&living(b).length&&b.liveEnemies().length&&bellLunge(b,r,dt))return;
  if(guidedFirst(b))return;/* scorer B 9b fix 1 + director fix 5: fight 1 teaches move, attack and dodge only; no guardian bell casts, so no 听铃/回响 there */
  if((r.hazardEnabled===false&&!b.postgameRuins)||!living(b).length||!b.liveEnemies().length)return;
  // A lingering arena echo exerts sustained pressure independent of the
  // automatic dodge targeting. Use ordinary damage, not an HP cap or victory gate.
  if(r.balance?.pressure){r.pressureClock=(r.pressureClock||0)+dt;if(r.pressureClock>=3.1){r.pressureClock-=3.1;for(const f of living(b)){if((f.inv||0)>0)continue;const low=Math.max(.35,Math.min(1,f.hp/f.maxhp/.40));b.hurtMe(f.maxhp*r.balance.pressure*low,f.x,f.y,f);b.vfx.ring(f.x,f.y,{r0:12,vr:95,life:.45,color:r.kit.color,width:3});}}}
  if(r.recoveryUntil&&b.t>=r.recoveryUntil){r.recoveryUntil=0;paintHud(b);}
  if(r.cast){
    if(r.kit.kind==="gale"&&r.keepsakeGaleCast!==r.cast){const direction=r.cycle%2?1:-1;for(const f of living(b)){if((f.inv||0)>0)continue;f.x=clamp(f.x+direction*22*Math.min(.05,dt),32,b.W-32);}}
    const before=r.cast.remaining;r.cast.remaining-=dt;
    if(echoTick(b,r,before))return;
    if(b.autoMode&&r.cast.remaining>0&&r.cast.remaining<=.42){const danger=living(b).filter(f=>r.cast.patterns.some(p=>inPattern(p,f))&&!(f.inv>0));for(const f of danger){if(f.dodgeCd>0||f._castRoot>0||f._beamRoot>0)continue;const reach=Math.max(35,f.speed*3*.28),angles=Array.from({length:12},(_,i)=>i*Math.PI/6);const safe=angles.find(a=>{const q={x:clamp(f.x+Math.cos(a)*reach,32,b.W-32),y:clamp(f.y+Math.sin(a)*reach,b.topMargin,b.H-b.bottomMargin)};return !r.cast.patterns.some(p=>inPattern(p,q));});if(safe!==undefined)b.dodge(f,safe);}}
    const second=Math.ceil(r.cast.remaining);if(r.hudSecond!==second){r.hudSecond=second;paintHud(b);}
    if(r.cast.remaining<=0){resolve(b,r,r.cast);r.cast=null;r.next=(r.balance?.period??r.kit.period)*(b.libraryEncounter?.bossId==="mastery"&&b.liveEnemies()[0]?.element==="dark"?.82:1);paintHud(b);}
    return;
  }
  r.next-=dt*(mockPhase(b)===3?1/.75:1)*trialMod(b).pace;
  if(r.next<=0){
   /* scorer B pace r3 (review 2 #1): the change waits: a new cast starts only once the panel label on screen has had its reading time, so its warning shows at once and the cast clock and twin-chime beat run as designed */{const sp=document.querySelector("#cb-region-combat span"),P=window.SBPace;if(sp&&P?.left&&P.shown(sp)&&P.left(sp)>0)return;}
   const t=target(b);if(!t)return;
   const master=b.libraryEncounter?.bossId==="mastery",element=r.kit.kind==="orbit"?(b.liveEnemies()[0]?.element||r.kit.element):r.kit.element,cycle=r.cycle++,warning=master?2.15:r.region==='harbor'&&window.State.difficulty()==='casual'?2.0:b.game?.isTouch?2.15:1.8;
   r.hudSecond=null;r.cast={remaining:warning,max:warning,element,patterns:master?buildMasteryPattern(b.W,b.H,b.topMargin,b.bottomMargin,cycle,element):buildPattern(r.kit.kind,b.W,b.H,b.topMargin,b.bottomMargin,t,cycle),echo:{cracked:trialCracked(b,cycle,r.region!=="harbor"&&cycle%4===3),decoy:trialDecoy(b,decoyFor(b,cycle)),chime1:0,chime2:0,tap:null,done:false,teach:0}};echoState(b).casts++;
   applyRegionalKeepsake(b,window.State.S,"warning");
   const line=master?(element==="dark"?["暗相横向封锁！进入未标记的安全带。","Dark rows sealed: go unmarked!"]:["光相纵向封锁！进入未标记的安全带。","Light columns sealed: go unmarked!"]):b.libraryEncounter?.bossId==="library"?["镜影即将反击，躲开标记！","Mirror counter: dodge the marks!"]:labels[r.kit.kind];notice(b,line[0],line[1]);paintHud(b);
  }
 }
 /* round 2 (fresh player: the gold ring pulsed and seemed to vanish before it reached the cat): fight 1 draws the closing ring every frame at full strength, with a dark edge so it shows on the light arena; it thickens in the J_WIN window */
 function firstRing(b,ctx){if(!guidedFirst(b))return;const c=b.coach,me=b.me?.();let x,y,left,full,done=false;
  if(c){if(c.steps[c.i]?.key!=="dodge"||!me)return;x=me.x;y=me.y;full=PRACTICE;left=PRACTICE-((c._pt||0)%PRACTICE);}
  else{const L=b.regionalCombat?.lunge;if(!L||(L.phase!=="glow"&&L.phase!=="dash"))return;x=L.tx;y=L.ty;full=L.full||1.08;left=Math.max(0,L.phase==="glow"?L.t+LUNGE.dash:L.t);done=L.tap!=null;}
  const k=Math.min(1,left/full),rad=LUNGE.radius+(POUNCE.ringFrom-LUNGE.radius)*k,win=!done&&left<=J_WIN,col=done?"#9fe3a8":"#ffd36b",w=win?7:4;
  ctx.save();ctx.globalAlpha=.45;ctx.strokeStyle="#ffd36b";ctx.lineWidth=2;ctx.beginPath();ctx.arc(x,y,LUNGE.radius,0,Math.PI*2);ctx.stroke();
  ctx.globalAlpha=1;ctx.strokeStyle="#4a2f10";ctx.lineWidth=w+3;ctx.beginPath();ctx.arc(x,y,rad,0,Math.PI*2);ctx.stroke();ctx.strokeStyle=col;ctx.lineWidth=w;ctx.stroke();ctx.restore();}
 function draw(b,ctx){
  const r=b.regionalCombat,cast=r?.cast;if(!r)return;firstRing(b,ctx);
  /* starbell-10: the fight-1 boss wears a grey shell while its armour is on (a tint on the existing sprite, no new art) */if(guidedFirst(b)&&b._sbP?.armour){const e=b.liveEnemies?.()[0];if(e){ctx.save();ctx.globalAlpha=.55+.15*Math.sin((b.t||0)*4);ctx.strokeStyle="#a9a9b4";ctx.lineWidth=6;ctx.setLineDash([10,6]);ctx.beginPath();ctx.arc(e.x,e.y,(e.r||18)*1.45+8,0,Math.PI*2);ctx.stroke();ctx.restore();}}
  ctx.save();ctx.beginPath();ctx.rect(0,b.topMargin,b.W,Math.max(0,b.H-b.topMargin-b.bottomMargin));ctx.clip();
  if(r.balance){
   const impact=r.impact;
   if(impact&&b.t-impact.at<.38)drawGuardianCast(ctx,r.kit.kind,impact.cast,b.t-impact.at);
   if(cast)drawGuardianCast(ctx,r.kit.kind,cast);
   ctx.restore();return;
  }
  if(!cast){ctx.restore();return;}
  ctx.save();ctx.fillStyle="#cc6d58";ctx.strokeStyle="#cc6d58";ctx.lineCap="round";
  for(const p of cast.patterns){
    ctx.globalAlpha=.12;ctx.beginPath();
    if(p.shape==="circle"){ctx.arc(p.x,p.y,p.r,0,Math.PI*2);ctx.fill();}
    else{ctx.lineWidth=p.w;ctx.moveTo(p.x1,p.y1);ctx.lineTo(p.x2,p.y2);ctx.stroke();}
    ctx.globalAlpha=.65;ctx.lineWidth=1.6;ctx.setLineDash([]);ctx.beginPath();
    if(p.shape==="circle"){ctx.arc(p.x,p.y,p.r,0,Math.PI*2);ctx.stroke();}
    else{const dx=p.x2-p.x1,dy=p.y2-p.y1,len=Math.hypot(dx,dy)||1,nx=-dy/len*p.w/2,ny=dx/len*p.w/2;ctx.moveTo(p.x1+nx,p.y1+ny);ctx.lineTo(p.x2+nx,p.y2+ny);ctx.moveTo(p.x1-nx,p.y1-ny);ctx.lineTo(p.x2-nx,p.y2-ny);ctx.stroke();}
    ctx.setLineDash([]);
  }
  ctx.restore();ctx.restore();
 }
 const start=GP.startBattle;
 GP.startBattle=function(team,wild,opts={}){
  const region=this._battleTheme?.region,kit=REGION_KITS[region];
  const canonical=window.State.S.resonance?.schema===1&&window.State.S.resonanceExploration?.location===region;
  const normal=kit&&!opts.storyEncounter&&!opts.storyBoss&&!opts.masteryChallenge;
  // Only later optional regional hunts receive a distinct non-collectible manifestation.
  // The lead wild cat remains the sole capture/reward target. First capture and tutorial stay unchanged.
  const manifestation=normal&&canonical&&(window.State.S.catchCount||0)>=2&&!opts.pack;
  const result=start.call(this,team,wild,manifestation?{...opts,pack:[wild,wild]}:opts);
  if(normal&&this.battle){
   const snapshot=window.State.S.resonance;
   const received=canonical?window.CatBondResonance?.supportProfile?.(region)?.received||[]:[];
   const supportAvailable=canonical&&(snapshot?.sanctuaries?.includes(region)||received.length>0);
   const skyMethods=region==="sky"?window.CatBondResonance?.view?.()?.support?.find(x=>x.region==="sky")?.methods||[]:[];const skyMethod=skyMethods.includes("fast-courier")?"fast-courier":skyMethods.includes("escort-flight")?"escort-flight":null;
   this.battle.regionalCombat={region,kit,hazardEnabled:manifestation,next:3.7,cast:null,cycle:0,supportAvailable,supportUsed:false,skyMethod};
   /* starbell-7 (scorer B 08423fd4 crit 2 #2): the first wild fights for Gran's tassel keep the light first-fight HUD. */
   {const ui=document.getElementById("battle-ui");if(ui){if(lightWild(region)){ui.dataset.sbFirst="wild";foldWildTools(ui);}else ui.classList.remove("sb-more-open");}}/* review 7b r1 #5: no open state carries into a later fight */
   if(manifestation&&this.battle.enemies[1]){
    const e=this.battle.enemies[1];e.regionalEnemy=region;e.combatName=["游荡回响","Wandering Echo"];e.element=kit.element;e.role=kit.kind==="gale"?"ambusher":kit.kind==="mirror"?"sharpshooter":"skirmisher";
    e.maxhp=Math.max(45,Math.round(e.maxhp*.48));e.hp=e.maxhp;e.poiseMax=Math.round(e.maxhp*.55);e.poise=e.poiseMax;e.regionalCd=2.6;e.regionalCycle=0;e.rotation=[];e.ultSkill=null;
   }
   mount(this,this.battle);
  }
  return result;
 };
 const shadowLight=b=>({x:b.W*.50,y:b.topMargin+(b.H-b.topMargin-b.bottomMargin)*.50,r:Math.min(118,b.W*.22,(b.H-b.topMargin-b.bottomMargin)*.28)*forgeLightScale(b,window.State.S)});
 const inLight=(b,e)=>{const l=shadowLight(b);return Math.hypot(e.x-l.x,e.y-l.y)<=l.r;};
 function shiftGuardian(b,e){
  if(!["starfall","mastery"].includes(b.libraryEncounter?.bossId)||!e?.regionalEnemy||e._darkPhase||!e.alive||e.hp<=0||e.hp>e.maxhp*.5)return;
  e._darkPhase=true;e.darkPhaseAt=b.t;e.element="dark";
  const color=guardianColors("orbit","dark")[1];
  b.vfx.ring(e.x,e.y,{r0:18,vr:145,life:.55,color,width:3});
  notice(b,...(b.libraryEncounter?.bossId==="mastery"?["暗相降临！下一次星轨转为横向封锁，光系攻击可克制。","Dark phase! The next seal turns horizontal; light attacks have the advantage."]:["暗相降临，光系攻击可克制。","Dark phase. Light attacks have the advantage."]));paintHud(b);
 }
 const regionalHeal=BP.healUnit;
 BP.healUnit=function(f,raw,opts){const scale=this.regionalCombat?.balance?.healScale;if(scale&&this.team.includes(f))raw*=scale;return regionalHeal.call(this,f,raw,opts);};
 const hurt=BP.hurtEnemy;
 BP.hurtEnemy=function(e,dmg,...args){if(this.regionalCombat?.shadowLight&&!inLight(this,e))return 0;const r=this.regionalCombat;const tactical=r?.balance&&e.regionalEnemy;if(tactical){if(r.recoveryUntil>this.t)dmg*=this.libraryEncounter?.bossId==="mastery"?1.4:this.libraryEncounter?.bossId==="harbor"?1.25:1.4;else if(r.cast&&!r.shadowLight&&this.libraryEncounter?.bossId!=="harbor")dmg*=.85;}const result=hurt.call(this,e,dmg,...args);shiftGuardian(this,e);return result;};
 window.CatBondShadowCombat={steer(b,f){if(!b.regionalCombat?.shadowLight||!b.autoMode||!f.alive)return null;const l=shadowLight(b),dx=l.x-f.x,dy=l.y-f.y,d=Math.hypot(dx,dy);return d>18?{x:dx/d,y:dy/d}:{x:0,y:0};}};
 const capture=BP.startCaptureSeq;
 BP.startCaptureSeq=function(){if(this.libraryEncounter){if(this.done||this.liveEnemies().length)return;if(this._finalSlowmo){const now=performance.now();this._finalHoldAt??=now;if(now-this._finalHoldAt<1100)return;}this.libraryEncounter.cleared=true;this.projectiles=[];this.enemyProjectiles=[];this.finish(true);return;}if(this.regionalCombat&&this.enemies.some(e=>e.regionalEnemy))this._lastDropped=this.enemies[0];return capture.call(this);};
 const update=BP.update;
 BP.update=function(dt){/* VIP human pace (A4): while story dialogue shows, or a teaching line is being read (P1), the fight and its lunge clock hold */if(this._sbTextHold||this.sbStoryHold?.())return;if(this.regionalCombat?.cast?.echo?.teach){if(this.game.battleHelpOpen)this.regionalCombat.cast.echo.teach=performance.now();else teachTick(this);return;}const result=update.call(this,dt);if(this.regionalCombat){tick(this,Math.min(.06,Math.max(0,this.libraryEncounter?(this._lastDt??dt*(this.tempoScale??.64)):dt*(this.tempoScale??.64))));activateCompanionTalents(this);if(!this.duoCinematic&&!this.ultCinematic&&!this.duoRun&&!this.game.battleHelpOpen)applyRegionalKeepsake(this,window.State.S,"tick");}if(this.libraryEncounter&&!this.done&&!this._firstSafe&&this.t>100){this._timeCapLoss=true;this.finish(false);}return result;};
 const playerProjectile=BP.spawnProj;
 BP.spawnProj=function(x,y,ang,spd,dmg,owner,color,r,kind,skill,life){if(this.libraryEncounter?.bossId==="library"&&owner==="me"&&skill&&!skill.isBasic){this.libraryEncounter.lastSkill={element:skill.element,color,spd,kind,homing:skill.homing,grow:skill.grow};}return playerProjectile.call(this,x,y,ang,spd,dmg,owner,color,r,kind,skill,life);};
 const enemyAI=BP.updateEnemyAI;
 BP.updateEnemyAI=function(dt,e,me){
  const r=this.regionalCombat;
  if(!r||!e.regionalEnemy)return enemyAI.call(this,dt,e,me);
  if(r.shadowLight&&me?.alive){const dx=me.x-e.x,dy=me.y-e.y,d=Math.hypot(dx,dy);if(d>32){e.x+=dx/d*Math.min(d,105*dt);e.y+=dy/d*Math.min(d,105*dt);}e.pose="idle";if(!inLight(this,e))e.reflectT=0;}
  const baseSpeed=e.speed,baseRole=e.role;
  if(r.kit.kind==="gale")e.speed*=1.28;
  if(r.kit.kind==="roots")e.speed*=.84;
  if(r.kit.kind==="orbit"){e.role=e.regionalCycle%2?"sharpshooter":"ambusher";shiftGuardian(this,e); }
  e.rotation=[];e.ultSkill=null;e.specialMeter=-10000;e.fireCd=99999;e.wardCd=99999;
  try{enemyAI.call(this,dt,e,me);}finally{e.speed=baseSpeed;e.role=baseRole;}
  e.fireCd=99999;
  if(!me?.alive)return;e.regionalCd-=dt;if(e.regionalCd>0)return;
  e.regionalCycle++;e.regionalCd=(r.balance?.shot??(r.kit.kind==="gale"?2.7:3.5))*(this.libraryEncounter?.bossId==="mastery"&&e._darkPhase?.80:1);
  const color=r.balance?guardianColors(r.kit.kind,e.element)[1]:r.kit.color;
  const a=Math.atan2(me.y-e.y,me.x-e.x),skill={element:r.kit.kind==="orbit"?e.element:r.kit.element,isBasic:true},fire=(angle,speed,mult,kind="ball")=>this.spawnProj(e.x,e.y,angle,speed,e.dmg*mult,"wild",color,7,kind,skill);
  switch(r.kit.kind){
   case "surge":for(let i=-2;i<=2;i++)fire(a+i*.20,168,.47);break;
   case "roots":for(let i=-1;i<=1;i++)this.spawnProj(e.x,e.y,a+i*.22,138,e.dmg*.55,"wild",r.kit.color,8,"leaf",{element:"grass",isBasic:false,appliesTag:"bind"});break;
   case "embers":for(let i=-1;i<=1;i++)fire(a+i*.28,220,.62,"forge-slag");break;
   case "gale":fire(a-.11,325,.66);fire(a+.11,325,.66);break;
   case "mirror":{const original=applyRegionalKeepsake(this,window.State.S,"mirror-counter"),copied=original?null:this.libraryEncounter?.lastSkill;if(copied){const k={element:copied.element||"dark",isBasic:false,homing:copied.homing?clamp(copied.homing,.1,4.2):undefined,grow:copied.grow?clamp(copied.grow,1,2):undefined};const kind=["ball","orb","fireball","lightningOrb","leaf","hex"].includes(copied.kind)?copied.kind:"ball";for(let i=-1;i<=1;i++)this.spawnProj(e.x,e.y,a+i*.18,clamp(copied.spd||200,120,320),e.dmg*.54,"wild",copied.color||r.kit.color,8,kind,k); }else fire(a,200,.78);if(!original)e.reflectT=Math.max(e.reflectT||0,.65);break;}
   case "orbit":{const master=this.libraryEncounter?.bossId==="mastery",dark=master&&e._darkPhase,n=dark?9:7;for(let i=0;i<n;i++)fire(a+i*Math.PI*2/n,dark?195:165,master?.49:.42);break;}
  }
  this.vfx.ring(e.x,e.y,{r0:10,vr:160,life:.45,color,width:3});
 };
 function drawSpotlight(b,ctx){
  const l=shadowLight(b),g=ctx.createRadialGradient(l.x,l.y,4,l.x,l.y,l.r);
  g.addColorStop(0,"#ffe3a066");g.addColorStop(.75,"#ffe3a044");g.addColorStop(1,"#ffe3a000");
  ctx.save();ctx.fillStyle=g;ctx.fillRect(l.x-l.r,l.y-l.r,l.r*2,l.r*2);
  ctx.strokeStyle="#f7d48c";ctx.lineWidth=2;ctx.setLineDash([5,6]);
  ctx.beginPath();ctx.arc(l.x,l.y,l.r,0,Math.PI*2);ctx.stroke();ctx.restore();
 }
 const drawBattle=BP.draw;
 BP.draw=function(ctx){
  const result=drawBattle.call(this,ctx);
  if(this.regionalCombat){
   syncCinematicHud(document.getElementById("cb-region-combat"),this);
   if(!cinematicActive(this)&&!this.regionalCombat.balance)draw(this,ctx);
  }
  return result;
 };
 const libraryOp="battle:mirror-guardian",libraryScene="library:M-02";
 const victoryNotes={
  tidecave:["仿铃精散成一缕潮雾。洞里只剩下真正的回声。","The Mockingtongue scatters into sea mist. Only true echoes are left in the cave."],
  harbor:["铃房恢复了安静。去找暮铃，告诉她这里发生的事。","The bell house is quiet. Find Luna and tell her what happened."],
  forest:["根须退回林中深处，林间小路重新畅通。","The roots retreat into the woods and the forest trail opens again."],
  forge:["剪影退入幕后，灯下的故事可以继续了。去找烬婆。","The shadow slips backstage. The lantern show can go on. Find Ember."],
  sky:["风切散去，岛屿之间又能平稳通行。","The shearing wind fades. The passage between the islands is calm again."],
  library:["镜影凝成微光，照出了真迹所在。","The reflection settles into a faint light, revealing the original."],
  starfall:["光与暗归于平衡，观星台重新安静下来。","Light and shadow return to balance. The observatory falls quiet."],
  mastery:["光暗星轨已平息，你的队伍通过了终局试炼。","The light and dark orbits settle. Your party has passed the postgame trial."]
 };
 const guardianMotives={harbor:["星铃碎后，黑雾凝成了铃舌兽。","When the Star Bell broke, the mist became the Belltongue Beast."]/* OPENING-30S items 3 and 5: tied to the broken bell, and 星铃 is the only bell named in the opening *//* story-1 (rev 2 section 2): the first-sight line says what it is; the bell keeps its tongue (H-03) */,forest:["黑雾缠住古根，凝成了古根巨兽。根从脚下冒出来，先走开。","The mist wound into the old roots and became the Ancient Root Beast. Roots burst from below: step away."],forge:["剪影兽挡住古铃，灯会的影子还无法恢复正常。","The Shadow Beast blocks the bell and keeps the festival shadows unstable."],sky:["黑雾卷进云海，凝成了裂风幻兽，把去月门的航路吹断了。","The mist rolled into the sea of clouds and became the Riftwind Wyrm, tearing the route to the moon gate."],library:["镜中幻灵拦住古铃与历史档案。","The Mirror Wraith bars the way to the bell and the historical records."],starfall:["黑雾缠住最后一座古铃，凝成了星蚀幻灵。打退它，六座古铃才能一起回应。","The mist wound around the last ancient bell and became the Eclipse Wraith. Drive it off so all six bells can answer together."]};
 const storyXP={harbor:35,forest:55,forge:95,sky:150,library:220,starfall:280};
 // One-line ticker versions of each guardian's clue (the full clue stays on the prep card).
 const CLUE_TICK={harbor:["避开预警光带再进攻！","Leave the marked lanes, then attack!"],forest:["避开根须，再反击！","Dodge the roots, then strike!"],forge:["引它进光圈再打！","Lure it into the light first!"],sky:["留意侧风和预警光带！","Watch the crosswind and lanes!"],library:["换招式，躲开镜影反击！","Switch attacks; dodge the mirror!"],starfall:["先光后暗，避开星轨！","Light, then dark: dodge orbits!"],tidecave:["按钮显示「假铃」时别答！","Button says Fake? Don't answer!"],mastery:["进入未标记的安全带！","Get into the unmarked lane!"]};
 const storyEcho={forge:{scene:"forge:E-03",op:"battle:shadow-beast",point:[.74,.40],title:["灯影剧场 · 剪影兽","Shadow theater · Shadow beast"],name:["剪影兽","Shadow beast"],clue:["剪影兽在灯光外免疫伤害。引它到发光的圆形舞台内再攻击。","The shadow beast is immune outside the light. Lure it into the glowing circle before attacking."]},harbor:{scene:"harbor:H-04",op:"battle:chime-beast",point:[.195,.50],title:["铃房 · 铃舌兽","Bell house · Belltongue Beast"],name:["铃舌兽","Belltongue Beast"],clue:["避开铃声预警光带，再接近攻击；预警期间可以请地区伙伴支援一次。","Leave the marked chime lanes before closing in. Local allies can cancel one telegraphed attack."]},forest:{...REGIONAL_BOSSES.forest,scene:"forest:R-04",op:"battle:root-guardian",title:["森林古铃 · 古根巨兽","Forest bell · Ancient Root Beast"]},sky:{...REGIONAL_BOSSES.sky,scene:"sky:S-03",op:"battle:gale-guardian",title:["云海古铃 · 裂风幻兽","Sky bell · Riftwind Wyrm"]},library:{...REGIONAL_BOSSES.library,title:REGIONAL_BOSSES.library.name},starfall:{...REGIONAL_BOSSES.starfall,title:REGIONAL_BOSSES.starfall.name}};
 function libraryAvailable(game,id="library",optional=false,trial=null){
  if(trial)return trialReady(game,id,trial); // Guardian Trials start from the Bell Score, not at the guardian's spot.
  const d=optional?REGIONAL_BOSSES[id]:storyEcho[id],v=window.CatBondResonance?.view(),root=window.State.S,region=d?.region||id,w=root.resonanceExploration,p=w?.positions?.[region],q=d?.point;
  return !!(d&&game?.scene==="map"&&!game.battle&&w?.location===region&&p&&Math.hypot(p.x-q[0],p.y-q[1])<.072&&(optional?optionalBossAvailable(id,v,w):v?.current?.id===d.scene&&v.objective[0]===d.op));
 }
 function prepareLibrary(game,id="library",optional=false,trial=null){
  if(!libraryAvailable(game,id,optional,trial))return false;
  const d=trial?REGIONAL_BOSSES[id]||storyEcho[id]:optional?REGIONAL_BOSSES[id]:storyEcho[id],region=d.region||id,root=window.State.S,host=window.CatBondResonance,team=window.UI.getPreferredBattleTeam();
  if(!team.length)return false;const sp=window.GameData.speciesById(bossTemplates[id]);if(!sp)return false;const creature=region==="forge"?canonArt("shadow-beast"):art[region]?.enemy;if(!imageReady(creature)||(region==="starfall"&&!imageReady(orbitalArt[id==="mastery"?"mastery":"dark"]))){game.toast?.({zh:"守卫原画尚未加载，请稍后再次挑战。",en:"Guardian artwork is not ready. Please try again."});return false;}host.close?.();
  window.UI.openBattleModePrompt(team,sp,{origin:"map",guardianId:id,storyTitle:trial?trialTitle(id,trial):d.title||d.name,bossElement:REGION_KITS[region].element,regionalGuardian:true,
   bossSecondElement:region==="starfall"?"dark":null,bossClue:trialClue(trial,[(!optional?guardianMotives[region]?.[0]+" ":"")+d.clue[0]+" 避开预警攻击后抓住短暂破绽反击。"+(id!=="mastery"&&hasRegionalKeepsake(root,region)?" "+regionalKeepsakes[region].description[0]:""),(!optional?guardianMotives[region]?.[1]+" ":"")+d.clue[1]+" Evade the marked attack, then counter during the brief opening."+(id!=="mastery"&&hasRegionalKeepsake(root,region)?" "+regionalKeepsakes[region].description[1]:"")]),onStart:fighters=>{
   if(root!==window.State.S||!libraryAvailable(game,id,optional,trial)||!fighters.length)return;
   const token=host.captureAction(),base={...sp,encounterLevel:regionalBossLevel(id,fighters)};
   game._returnScene="map";game._battleTheme={region,sky1:"#20253f",sky2:"#697ca8",ground:"#464967",ground2:"#232843",accent:REGION_KITS[region].color};
   game.startBattle(fighters,base,{storyEncounter:"regional-boss",analyticsBoss:id,pack:[base]});const b=game.battle;if(!b)return;
   b.storyEncounter=true;b.captureReady=false;b.libraryEncounter={root,token,cleared:false,region,scene:d.scene,op:d.op,optional,bossId:id,trial,reward:trial?[0,0,0]:optional?bossReward(id,root.resonanceExploration):[...bossReward(id,root.resonanceExploration).slice(0,2),storyXP[id]||55]};
   const balance=guardianProfile(id,b.team,window.State.difficulty());
   const methods=host.supportProfile?.(region)?.methods||[],skyMethod=methods.includes("fast-courier")?"fast-courier":methods.includes("escort-flight")?"escort-flight":null;
   b.regionalCombat={region,kit:REGION_KITS[region],balance,next:balance.first,cast:null,cycle:0,supportAvailable:!trialMod(b).noAlly,supportUsed:false,skyMethod,trial:trial?trialMod(b):null};
   if(region==="forge")b.regionalCombat.shadowLight=true;
   startBellTones(b);
   const echo=b.enemies[0];if(echo){echo.regionalEnemy=region;echo.isBoss=true;echo.combatName=d.name;echo.element=REGION_KITS[region].element;echo.role=region==="forge"?"brawler":"sharpshooter";echo.regionalCd=balance.first;echo.regionalCycle=0;echo.rotation=[];echo.ultSkill=null;echo.maxhp=b._firstSafe?Math.max(30,Math.round(balance.hp*.35)):balance.hp;/* VIP: the guided first guardian is shorter (director 08:30Z) */echo.dmg*=balance.attack;echo.hp=echo.maxhp;echo.poiseMax=Math.round(echo.maxhp*.6);echo.poise=echo.poiseMax;}
   mount(game,b);game.updateBattleUI?.();if(trial)notice(b,...trialNotice(trial));else if(balance.pressure)notice(b,"余响耗血，抓住破绽快反击！","Echoes drain HP: counter fast!");else if(d.clue)notice(b,...(CLUE_TICK[id]||d.clue));
  }});return true;
 }
 window.addEventListener("cat-bond-resonance-battle-request",event=>{const x=event.detail,d=storyEcho[x?.region];if(d&&x.sceneId===d.scene&&x.operation===d.op&&!prepareLibrary(window.__game,x.region))window.__game?.toast?.({zh:"先走到守卫跟前吧。",en:"Walk up to the guardian first."});});
 function showLibraryResult(game,owner,recovery,outcome,region="library",encounter={}){
  const ui=window.UI;if(!ui?.panel||window.State.S!==owner)return;
  const win=outcome==="win",retry=!win,title=REGIONAL_BOSSES[encounter.bossId]?(win?(encounter.bossId==="mastery"?["星轨大师试炼通过","Orbital Master Trial cleared"]:[REGIONAL_BOSSES[encounter.bossId].name[0]+"已击败",REGIONAL_BOSSES[encounter.bossId].name[1]+" defeated"]):[outcome==="save-failed"?"战斗记录未保存":"挑战未完成",outcome==="save-failed"?"Battle result not saved":"Challenge incomplete"]):region==="forge"?(win?["剪影兽已消散","Shadow beast defeated"]:["灯影挑战未完成","Shadow challenge incomplete"]):region==="harbor"?(win?["铃舌兽已消散","Belltongue Beast defeated"]:["铃房仍不安全","Bell house still unsafe"]):region==="forest"?(win?["空响已消散","Hollow echo dispelled"]:["救援尚未完成","Rescue incomplete"]):region==="starfall"?(win?["星轨守卫已消散","Orbital guardian defeated"]:["星轨挑战未完成","Orbital challenge incomplete"]):win?["守档幻象已消散","Archive echo defeated"]:outcome==="retreat"?["已从镜影战斗撤退","Retreated from the archive echo"]:outcome==="save-failed"?["战斗记录未保存","Battle result not saved"]:["队伍在镜影战斗中落败","Squad defeated by the archive echo"];
  const detail=REGIONAL_BOSSES[encounter.bossId]?(win?(encounter.optional?["挑战完成，可以继续探索。","Challenge cleared. Continue exploring."]:["道路已安全，可以继续主线。","The path is safe. Continue your journey."]):["保留任务进度。休整或更换队伍后再试。","Quest progress is preserved. Rest or change your party and retry."]):region==="forge"?(win?["影戏重新清晰了。去找烬婆。","The shadows are clear again. Find Ember."]:["将剪影兽引到灯光下，休整后再试。","Lure the beast into the light and try again."]):region==="harbor"?(win?["铃房安静下来了。去找暮铃。","The bell house is quiet. Find Luna."]:["休整后再试。","Rest and try again."]):region==="forest"?(win?["根须松动了。沿水道找到被困的猫咪。","The roots loosened. Follow the channel to the trapped cats."]:["芽禾仍稳住水道，已调查的水痕不会丢失。休整后再试。","Fern is holding the channel; the trail remains verified. Rest and retry."]):region==="starfall"?(win?["观星台已安全。现在可以验证六地的分布式航线。","The observatory is safe. Verify the six regions’ distributed routes."]:["休整或更换队伍后再试。","Rest or change your team and try again."]):win?["真实记忆已核实。壁画中的身份线索可以继续调查。","The original memory is verified. Continue investigating the identity shown in the mural."]:["猫咪和档案进度已保留。休整或更换上阵猫咪后可以再次挑战。","Your cats and archive progress are preserved. Rest or change your team before trying again."];
  // Director RETURN 10:28Z: a won guardian fight shows one screen; the result folds into the win card.
  if(win&&!encounter.trial&&window.StarbellWinCard){const rw=encounter.reward?.some(Boolean)?"+"+encounter.reward[0]+" "+tr(["金币","coins"])+" · +"+encounter.reward[1]+" "+tr(["小鱼干","fish"]):"";const bells=encounter.bells&&!encounter.bells.guided&&!encounter.bells.skipped?tr(["铃声 ","Bells "])+encounter.bells.count+"/3":"";const lines=[];if(encounter.optional&&victoryNotes[encounter.bossId])lines.push(tr(victoryNotes[encounter.bossId]));if(encounter.optional)lines.push(tr(encounter.reward?.some(Boolean)?["首次挑战完成 · 胜利已记录","First clear · Victory recorded"]:["再赢一次！首胜奖励之前领过啦","Won again! You already claimed the first-win reward"]));if(encounter.reward?.[2])lines.push("+"+encounter.reward[2]+tr([" 参战猫咪经验（每只）"," XP for each cat that fought"]));
   /* review r5 #7: partner XP, hardcore recovery, the bell block and the first-clear line stay on the one screen */const rec=document.createElement("div");rec.innerHTML=ui.battleRecoveryMarkup?.(recovery)||"";const recText=rec.textContent.replace(/\s+/g," ").trim();if(recText)lines.push(recText);
   const node=encounter.bells&&!encounter.bells.guided&&!encounter.bells.skipped?bellBlock(encounter.bells):null;
   if(window.StarbellWinCard.fold({title:tr(title),reward:rw,lines,node}))return;}
  ui.panel('<span class="card-close">×</span><h2 class="center">'+tr(encounter.trial?resultTitle(encounter.trial,win):title)+'</h2><p class="sub">'+tr(encounter.trial?resultDetail(win):win&&!encounter.optional?["守卫已被击退，继续完成当前主线。","The guardian is defeated. Continue the current main quest."]:win&&victoryNotes[encounter.bossId]?victoryNotes[encounter.bossId]:detail)+'</p>'+(win&&encounter.optional&&!encounter.trial?'<p class="center sub">'+tr(encounter.reward?.some(Boolean)?["首次挑战完成 · 胜利已记录","First clear · Victory recorded"]:["再赢一次！首胜奖励之前领过啦","Won again! You already claimed the first-win reward"])+'</p>':'')+(win&&encounter.reward?.some(Boolean)?'<p class="center">+'+encounter.reward[0]+' '+tr(["金币","coins"])+' · +'+encounter.reward[1]+' '+tr(["小鱼干","fish"])+' · '+encounter.reward[2]+tr([' 参战猫咪经验',' XP per participating cat'])+'</p>':'')+(ui.battleRecoveryMarkup?.(recovery)||'')+'<div class="btn-row cb-result-actions" style="justify-content:center">'+(retry?'<button type="button" class="btn gold" id="library-retry-encounter">'+tr(["再次挑战","Retry encounter"])+'</button>':'')+'<button type="button" class="btn '+(retry?'ghost':'gold')+'" id="library-battle-ok">'+tr(["继续探索","Continue exploring"])+'</button></div>');
  const ok=document.getElementById("library-battle-ok"),again=document.getElementById("library-retry-encounter");if(ok){
   const card=ok.closest(".card");card?.classList.add("cb-guardian-result");if(card&&encounter.trial){const t=document.createElement("div");t.className="cb-trial-result";t.dataset.trial=encounter.trial;t.setAttribute("role","status");for(const line of resultLines(encounter)){const p=document.createElement("p");p.className="sub center";p.textContent=line;t.append(p);}card.querySelector("h2")?.after(t);}if(card&&encounter.bells&&outcome==="win"&&!encounter.bells.guided)card.querySelector("h2")?.after(bellBlock(encounter.bells));/* director 09:38Z: no 回响 score before 回响 is taught */if(card&&encounter.growth?.length&&outcome!=="save-failed"){const list=document.createElement("div");list.className="cb-guardian-growth";for(const g of encounter.growth){const p=document.createElement("p");p.className="sub";p.dataset.battleGrowth="true";p.textContent=g.name+" · "+(g.level>g.before?tr(["升级！","Level up!"])+" Lv."+g.before+" → "+g.level:"Lv."+g.level)+" · +"+g.earned+" XP · "+g.xp+"/"+g.next+" XP";list.append(p);}ok.parentElement.before(list);}
   ok.onclick=()=>ui.closeAll();
  }
  if(again)again.onclick=()=>{ui.closeAll();if(owner!==window.State.S||!prepareLibrary(game,encounter.bossId||region,encounter.optional,encounter.trial||null))game.toast({zh:"请重新前往守卫所在的位置。",en:"Return to the guardian's location to retry."});};
 }
 const end=GP.endBattle;
 GP.endBattle=function(){
  window.SBPace?.carryNow?.();/* pace r5 (scan: a battle line removed by an end-of-battle wrapper waited for the keeper's next tick, 163 ms gap): carry every line still owed reading time first, in this task */window.SBPace?.fightEnd?.(this.battle);
  const b=this.battle,ruins=b?.postgameRuins,host=window.CatBondResonance;
  if(b?.libraryEncounter){
   const f=b.libraryEncounter,root=window.State.S,valid=f.root===root&&host?.isCurrentAction?.(f.token),win=b.done&&b.result==="win"&&f.cleared,recovery={mode:window.State.difficulty(),fromMap:true,team:[]};let saved=false;
   if(valid){const oldCoins=root.coins,oldFish=root.fish,oldCats=(root.cats||[]).map(c=>[c,JSON.parse(JSON.stringify(c))]),oldShowcase=root.firstDuoShowcasePending,oldWorld=root.resonanceExploration;
    try{const seen=new Set();for(const fighter of [...(b.team||[]),...(b._benchFighters?.values?.()||[])]){if(!fighter.cat||fighter._reinforcement||seen.has(fighter.cat.uid))continue;seen.add(fighter.cat.uid);const before=fighter.alive?Math.max(.15,Math.min(1,fighter.hp/fighter.maxhp)):.15,after=recovery.mode==="hardcore"?window.State.setBattleHealth(fighter.cat,before):1;if(after===1){delete fighter.cat._hpFrac;delete fighter.cat._hpAt;}recovery.team.push({name:window.State.catName(fighter.cat),before:Math.round(before*100),after:Math.round(after*100)});}if(window.State.difficulty()!=="hardcore")for(const cat of root.cats||[]){delete cat._hpFrac;delete cat._hpAt;}if(b._firstDuoShowcase&&b.duoUses>0)root.firstDuoShowcasePending=false;
     if(win){const [coins,fish,xp]=f.reward||[38,2,28];root.coins=(root.coins||0)+coins;root.fish=(root.fish||0)+fish;const participants=new Map([...(b.team||[]),...(b._benchFighters?.values?.()||[])].filter(f=>f.cat&&!f._reinforcement).map(f=>[f.cat.uid,f.cat]));f.growth=[];for(const fighterCat of participants.values()){const c=root.cats.find(cat=>cat.uid===fighterCat.uid);if(!c||xp<=0)continue;const before=c.level;window.State.addXp(c,xp);c.battlesWon=(c.battlesWon||0)+1;window.Skills?.autoLearn?.(c);f.growth.push({name:window.State.catName(c),before,level:c.level,xp:c.xp,next:window.State.xpToNext(c.level),earned:xp});}if(f.trial){saved=!!window.State.save()?.ok;}else if(f.optional){if(!optionalBossAvailable(f.bossId,host.view(),root.resonanceExploration)||!atBoss(f.bossId,root.resonanceExploration))throw Error("Boss position changed");root.resonanceExploration={...root.resonanceExploration,interactions:{...root.resonanceExploration.interactions,[bossKey(f.bossId)]:true}};saved=!!window.State.save()?.ok;}else{if(["forest","sky"].includes(f.bossId))root.resonanceExploration={...root.resonanceExploration,interactions:{...root.resonanceExploration.interactions,[bossKey(f.bossId)]:true}};saved=!!host.recordEvidence({sceneId:f.scene,operation:f.op,region:f.region,verified:true,outcome:"win",token:f.token})?.ok;}}else{if(!b._voluntaryFlee&&!f.trial)f.growth=window.State.awardBattleXp(b,Math.max(8,Math.floor((f.reward?.[2]||28)/4)));saved=!!window.State.save()?.ok;}
     if(!saved)throw Error("Library outcome save rejected");
    }catch(err){root.coins=oldCoins;root.fish=oldFish;root.firstDuoShowcasePending=oldShowcase;root.resonanceExploration=oldWorld;for(const [c,old] of oldCats){for(const k of Object.keys(c))if(!(k in old))delete c[k];Object.assign(c,old);}console.error(err);}
   }
   document.getElementById("cb-region-combat")?.remove();document.getElementById("cb-echo-bell")?.remove();document.getElementById("sb-echo-tip")?.remove();/* review r1 #3 */document.getElementById("sb-j-mark")?.remove();document.getElementById("sb-pounce-line")?.remove();document.getElementById("battle-ui")?.classList.remove("on");const duo=document.getElementById("duo-burst");if(duo)duo.hidden=true;this.setBattleHelpVisible?.(false);this.battle=null;this._returnScene=null;this.scene="map";document.body.classList.add("cb-exploring");this.refreshHUD?.();window.WorldMap?.resumeRegion?.(false);
   window.MorrowwishMusic?.switchScene?.("map");if(valid){const team=b.team||[],max=team.reduce((n,c)=>n+(Number(c.maxhp)||0),0),hp=max?100*team.reduce((n,c)=>n+(c.alive?Math.max(0,Number(c.hp)||0):0),0)/max:undefined;window.arcadeMetric?.(win&&saved?"game_complete":"game_over",{region:f.region,outcome:!saved?"save-failed":win?"win":b._voluntaryFlee?"retreat":"defeat",duration:b.t,hp});if(win&&saved){f.bells=bellRating(b,f.bossId||f.region,f.trial);if(f.bossId==="tidecave"&&!f.trial&&!f.bells.skipped){if(grantMemory("first-bell"))window.__game?.toast?.({zh:"铃谱里多了一段旧日回声：「第一只铃」",en:"A new Echo of Before in the Bell Score: The first bell"});bonusChimes("tidecave",2);}if(f.bells.count===3)chord(echoPitch[f.region]||1);window.MorrowwishAudio?.effect?.("combat_win");if(!f.optional)window.MorrowwishAudio?.note?.(523.25,.42,.15);}showLibraryResult(this,root,recovery,saved?(win?"win":b._voluntaryFlee?"retreat":"defeat"):"save-failed",f.region,f);}return;
  }
  let committed=null;
  if(ruins&&b.done&&b.result==="win"&&ruins.root===window.State.S&&host?.isCurrentAction?.(ruins.token) ){
   const duoPromise=ruins.mode==="duo"&&ruins.promised&&b.duoUses>0;
   committed=host.commitRuinsVictory({attemptId:ruins.attemptId,duoPromise,verified:true,outcome:"win",token:ruins.token});
  }
  if(b?.regionalCombat){document.getElementById("cb-region-combat")?.remove();document.getElementById("cb-echo-bell")?.remove();document.getElementById("sb-echo-tip")?.remove();/* review r1 #3 */document.getElementById("sb-j-mark")?.remove();document.getElementById("sb-pounce-line")?.remove();}
  const result=end.call(this);
  if(ruins&&ruins.root===window.State.S){
   const outcome=b.result==="win"?(committed?.ok?"saved":"save-failed"):"defeat";
   const card=document.querySelector("#panel.open .card");
   if(card){const p=document.createElement("p");p.dataset.ruinsResult=outcome;p.dataset.ruinsDuo=String(ruins.mode==="duo"&&ruins.promised&&b.duoUses>0);p.setAttribute("role","status");p.className="sub";p.textContent=outcome==="saved"?tr(["星铃废墟挑战完成，奖励收好了。","Star Bell Ruins cleared. Rewards saved."]):outcome==="save-failed"?tr(["捕捉胜利，但探索奖励未保存。请再次挑战。","Capture won, but the exploration reward was not saved. Retry the challenge."]):tr(["没赢也没关系，队伍和进度都还在。调整一下再来。","No win this time, but your team and progress are safe. Adjust and try again."]);card.prepend(p);}
   if(outcome==="save-failed")console.error("Ruins victory transaction rejected",committed?.reason||"stale or missing action",ruins.attemptId);
   if(committed?.ok)this.toast({zh:"星铃废墟挑战完成，奖励收好了。",en:"Star Bell Ruins cleared. Rewards saved."});
   else if(outcome==="save-failed")this.toast({zh:"挑战记录未保存，可以再次挑战。",en:"Challenge record was not saved. You can retry."});
  }
  return result;
 };
 window.addEventListener("resize",()=>requestAnimationFrame(()=>positionObjectiveHud(document.getElementById("cb-region-combat"))));
 window.addEventListener("morrowwish-language-change",()=>{moreLabel(document.getElementById("sb-hud-more"));/* review 7b r1 #4 */const b=window.__game?.battle;if(b?.regionalCombat){paintHud(b);requestAnimationFrame(()=>positionObjectiveHud(document.getElementById("cb-region-combat")));}});
}
if(typeof window!=="undefined")install();
