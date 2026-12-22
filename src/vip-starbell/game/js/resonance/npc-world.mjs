// Canonical NPC presence and companion presentation adapter.
// Does not duplicate quest, trust, region progression, or the Luna arc.
import {campaign} from "./campaign.mjs?v=vip-story-45";
import {hasPendingDialogue} from "./dialogue-ui.mjs?v=vip-story-45";
import {homeConversation,mountHomeConversation,mountTrustConversation,skyChapterVisitors} from "./home-conversations.mjs?v=vip-story-45";
import {gardenTrustReady,gardenFeaturedVisitor,gardenTrustEligible,gardenSmallTalk} from "./garden-trust.mjs";
const root=new URL("../../assets/npc/",import.meta.url);
const load=name=>{const img=new Image();img.src=new URL(name,root).href;return img};
const residentImages=new Map();
const mulingGarden=load('../core-art-remaster/leads/muling.webp');
function residentImage(id){
 if(!campaign.regions.includes(campaign.cast[id]?.region))return null;
 if(!residentImages.has(id))residentImages.set(id,load(id+"-painted.webp"));
 return residentImages.get(id);
}
function drawResident(ctx,id,{x,y,scale=1,time=0,uniformHeight=false}){
 // The dialogue portrait owns the speaking actor while the modal is visible.
 const dialogue=document.querySelector(".res-host .res-dialogue:not([hidden])"),portrait=dialogue?.querySelector(".res-portrait:not([hidden])");if(dialogue?.dataset.speaker===id&&portrait?.complete&&portrait.naturalWidth&&portrait.getClientRects().length&&getComputedStyle(portrait).visibility!=="hidden")return false;
 if(uniformHeight){const image=id==='muling'?mulingGarden:residentImage(id);if(!image?.complete||!image.naturalWidth)return false;const h=84*scale,w=h*image.naturalWidth/image.naturalHeight;ctx.save();ctx.translate(x,y);ctx.fillStyle='#20272b25';ctx.beginPath();ctx.ellipse(0,0,w*.36,3*scale,0,0,Math.PI*2);ctx.fill();ctx.drawImage(image,-w/2,-h,w,h);ctx.restore();return true;}
 if(id==='muling'){if(!mulingGarden.complete||!mulingGarden.naturalWidth)return false;const fit=Math.min(92*scale/mulingGarden.naturalWidth,84*scale/mulingGarden.naturalHeight),w=mulingGarden.naturalWidth*fit,h=mulingGarden.naturalHeight*fit;ctx.save();ctx.translate(x,y);ctx.save();ctx.scale(1,.22);const shadow=ctx.createRadialGradient(0,0,0,0,0,Math.max(1,w*.46));shadow.addColorStop(0,"#20272b44");shadow.addColorStop(1,"#20272b00");ctx.fillStyle=shadow;ctx.fillRect(-w/2,-w/2,w,w);ctx.restore();ctx.drawImage(mulingGarden,-w/2,-h,w,h);ctx.restore();return true;}
 const image=residentImage(id);
 if(!image?.complete||!image.naturalWidth)return false;
 const height=84*scale,width=height*image.naturalWidth/image.naturalHeight;
 ctx.drawImage(image,x-width/2,y-height,width,height);
 return true;
}
/* starbell-8 line 0: after the warning line the cat goes straight to the beast (Windchime's bell-house arena), no exit walk. */
/* director 17:15Z on ad429686f: the garden bell card stayed over the fight HUD (joystick, 闪避); it is closed as fight 1 starts. */
function closeBellCard(){window.CatBondTitlePrologue?.dispose?.();document.getElementById("cb-player-first-intro")?.remove();}/* review r3 #1: the owner's dispose stops its timers and listeners first */
function fightFirstGo(){const g=window.__game;closeBellCard();if(g?.scene==="yard"&&typeof g.openWorldMap==="function")g.openWorldMap("harbor");}
function openingEncounter(api){
 const owner=window.State.S,token=api.captureAction(),stage=document.getElementById("stage");if(!stage||api.view().current?.id!=="prologue:P-05"||api.view().openingMet||window.__game?.scene!=="yard")return false;
 if(document.getElementById("cb-traveler-encounter"))return true;
 const root=document.createElement("div");root.id="cb-traveler-encounter";root.className="cb-story-overlay is-visible res-host res-home-conversation";root.dataset.scene="prologue:P-05";
 const panel=document.createElement("section");panel.className="res-dialogue";panel.dataset.speaker="muling";panel.setAttribute("role","dialog");panel.setAttribute("aria-modal","true");const art=document.createElement("img");art.className="res-portrait";art.alt="";art.src=mulingGarden.src;
 const body=document.createElement("div"),name=document.createElement("h2"),copy=document.createElement("p"),controls=document.createElement("div"),next=document.createElement("button"),close=document.createElement("button");body.className="res-body";name.className="res-speaker";copy.className="res-line";controls.className="res-controls cb-encounter-controls";
 for(const b of [next,close])b.type="button";next.className="cb-encounter-next res-visible-next";close.className="cb-encounter-leave";copy.setAttribute("aria-live","polite");
 controls.append(next,close);body.append(name,copy,controls);panel.append(art,body);root.append(panel);const skip=document.createElement("button");skip.type="button";skip.className="res-skip-top";root.append(skip);let step=0;
 /* starbell-8 line 0 (director 16:13Z/16:36Z, fight first): the bell's ring wakes the Belltongue Beast, so the garden talk is one
    warning line and the first fight starts from here. Skye and Alder talk after the win. */
 const lines=[
 ["暮铃","Luna","小心——铃声把它引来了！","Careful! The bell drew it here!","迎战","Fight it"]
 ];

 const letter=document.createElement("blockquote");letter.className="cb-opening-letter-inline";Object.assign(letter.style,{margin:"4px 0",padding:"8px 10px",background:"#fff3d9",color:"#563d29",border:"1px solid #c9a974",borderRadius:"5px",fontSize:"clamp(13px,2vmin,17px)",lineHeight:"1.45"});body.insertBefore(letter,controls);

 function dispose(){root.remove();window.removeEventListener("morrowwish-language-change",render);window.removeEventListener("cat-bond-active-save-changed",dispose);window.removeEventListener("pagehide",dispose);}
 function render(){if(owner!==window.State.S||window.__game?.scene!=="yard"){dispose();return}const zh=window.MorrowwishI18n?.get?.()==="zh",i=zh?0:1,l=lines[step];const player=l[0]==="你";panel.dataset.speaker=player?"player":"muling";const url=player?new URL("../../assets/core-art-remaster/leads/player.webp",import.meta.url).href:mulingGarden.src;if(art.src!==url)art.src=url;name.textContent=l[i];copy.textContent=l[2+i];letter.hidden=true;letter.textContent="";next.textContent=l[4+i];close.textContent=zh?"返回花园":"Back to garden";skip.textContent=zh?"跳过对白":"Skip dialogue";}
 function advance(){if(owner!==window.State.S||window.__game?.scene!=="yard"||api.view().current?.id!=="prologue:P-05"){dispose();return}if(step<lines.length-1){step++;render();return}const r=api.meetTraveler(token);if(r.ok||api.view().openingMet){dispose();if(!window.State.S?.vipRpg?.firstWin)fightFirstGo();}else copy.textContent=window.MorrowwishI18n?.get?.()==="zh"?"无法保存，请重试。也可以暂时离开。":"Unable to save. Retry or leave for now.";}
 skip.onclick=()=>{step=lines.length-1;advance();};next.onclick=advance;body.addEventListener("click",e=>{if(!e.target.closest("button,select,a,input"))advance()});close.onclick=dispose;root.onkeydown=e=>{if(e.key==="Escape"){e.preventDefault();dispose()}else if((e.key==="Enter"||e.key===" ")&&!e.target.closest("button,select,a,input")){e.preventDefault();advance()}};stage.append(root);window.addEventListener("morrowwish-language-change",render);window.addEventListener("cat-bond-active-save-changed",dispose);window.addEventListener("pagehide",dispose,{once:true});render();next.focus();return true;
}
/* starbell-8 line 0: the Skye (H-01) and Alder (H-03) lines that fight first marked read are played once after the first win,
   in Windchime, as the first story pull. Read-only: it records nothing in the story engine. */
function replayLateTalk(){
 /* starbell-9c (director 20:34Z item 2): the replay waits until wild fight 2 is won, so the path to wild fight 2 stays within 8 taps */const S=window.State.S,R=S?.vipRpg,stage=document.getElementById("stage");if(!R?.firstWin||(R.wild|0)<1||!Array.isArray(R.lateTalk)||!R.lateTalk.length||R.lateTalkDone||!stage||document.getElementById("cb-late-talk"))return false;
 /* review s9 r1 #5: never over a pending win card, the Book, a chapter cinematic, another story overlay, or outside the Windchime map */
 if(window.__sbRpgCardPending||window.ResonanceBook?.isOpen?.()||window.__game?.scene!=="map"||window.__game?.battle||S?.resonanceExploration?.location!=="harbor"||document.querySelector("#panel.open,#sb-rpg-card,.res-chapter-cinematic,.resonance-cinematic-host:not([hidden]),.cb-story-overlay.is-visible,.res-dialogue[aria-modal=true],.vip-talents"))return false;
 const lines=["harbor:H-01","harbor:H-03"].filter(id=>R.lateTalk.includes(id)).flatMap(id=>campaign.scenes.find(x=>x.id===id)?.lines||[]).filter(l=>l?.text);
 /* starbell-9b line 4: the one talk between the win card and the next prep card ends on the goal line */if(lines.length)lines.push({speaker:"player",text:{zh:"下一步：在广场再赢 1 场野猫战，拿回阿婆的铃穗",en:"Next: win 1 more wild-cat fight in the square for Gran's tassel"}});if(!lines.length){R.lateTalkDone=true;return false;}
 R.lateTalkDone=true;try{window.State.save?.();}catch{}
 const root=document.createElement("div");root.id="cb-late-talk";root.className="cb-story-overlay is-visible res-host res-home-conversation";
 const panel=document.createElement("section");panel.className="res-dialogue";panel.setAttribute("role","dialog");panel.setAttribute("aria-modal","true");const art=document.createElement("img");art.className="res-portrait";art.alt="";
 const body=document.createElement("div"),name=document.createElement("h2"),copy=document.createElement("p"),controls=document.createElement("div"),next=document.createElement("button"),skip=document.createElement("button");
 body.className="res-body";name.className="res-speaker";copy.className="res-line";controls.className="res-controls";next.type=skip.type="button";next.className="res-visible-next";skip.className="res-skip-top";copy.setAttribute("aria-live","polite");
 controls.append(next);body.append(name,copy,controls);panel.append(art,body);root.append(panel,skip);let step=0;
 const pic=id=>new URL(id==="player"?"../../assets/core-art-remaster/leads/player.webp":id==="muling"?"../../assets/core-art-remaster/leads/muling.webp":"../../assets/npc/"+id+"-painted.webp",import.meta.url).href;
 function dispose(){root.remove();window.removeEventListener("morrowwish-language-change",render);window.removeEventListener("cat-bond-active-save-changed",dispose);window.dispatchEvent(new Event("cat-bond-resonance-changed"));}
 function render(){if(S!==window.State.S){dispose();return}const zh=window.MorrowwishI18n?.get?.()==="zh",l=lines[step],sp=l.speaker||"player";panel.dataset.speaker=sp==="player"?"player":sp;const u=pic(sp);if(art.src!==u)art.src=u;
  name.textContent=campaign.cast?.[sp]?.name?.[zh?"zh":"en"]||(zh?"你":"You");copy.textContent=l.text[zh?"zh":"en"]||"";next.textContent=step<lines.length-1?(zh?"继续":"Continue"):(zh?"好":"OK");skip.textContent=zh?"跳过":"Skip";}
 function advance(){if(step<lines.length-1){step++;render();}else dispose();}
 next.onclick=advance;skip.onclick=dispose;body.addEventListener("click",e=>{if(!e.target.closest("button,a,input,select"))advance();});
 stage.append(root);window.addEventListener("morrowwish-language-change",render);window.addEventListener("cat-bond-active-save-changed",dispose);render();next.focus();return true;
}
function install(){
 const api=window.CatBondResonance;if(!api)return;
 let visitOwner=null,visitCount=null,featured=null;
 function featuredVisitor(v){if(!v.ending&&v.current?.chapter==="epilogue")return null;const owner=window.State.S,count=owner?.sunlitGarden?.visits||0;if(owner!==visitOwner||count!==visitCount){visitOwner=owner;visitCount=count;featured=gardenFeaturedVisitor(campaign,v,count);}return featured&&gardenTrustReady(campaign,v,featured)?featured:null;}
 window.addEventListener("cat-bond-garden-entered",()=>{visitOwner=null;visitCount=null;featured=null;api.syncGardenTrust?.();});
 // The invitation is durable. Returning to a region is not a prerequisite.
 const invited=(v,id)=>Object.hasOwn(gardenSmallTalk,id)&&(v.gardenInvited?.includes(id)||gardenTrustReady(campaign,v,id));
 const postgameGuests=v=>[...new Set(["muling",...(v.returned||[]),...(v.gardenInvited||[]),...gardenTrustEligible(campaign,v)])].filter(id=>campaign.cast[id]&&(homeConversation(id,v,null,null)||invited(v,id)));
 function talk(id,region,requestedScene){
  const v=api.view();if(requestedScene&&requestedScene!==v.current?.id)return false;
  if(region==="garden"&&id==="muling"&&v.current?.id==="prologue:P-05"&&!v.openingMet)return openingEncounter(api);
  // Completed-story residents always open their own ending conversation, even after a revisit.
  if(region==="garden"&&v.ending&&postgameGuests(v).includes(id)){
   if(id==="muling"||v.returned?.includes(id))return mountHomeConversation(id,api);
   if(gardenTrustReady(campaign,v,id)&&!v.gardenSecrets?.includes(id))return mountTrustConversation(id,api);
   return mountHomeConversation(id,api,{trustVisit:true});
  }
  if(region==="garden"&&v.current?.chapter!=="epilogue"&&gardenTrustReady(campaign,v,id)&&(featuredVisitor(v)===id||api.residents("garden").some(n=>n.id===id)||skyChapterVisitors(v).includes(id))){
   if(!v.gardenSecrets?.includes(id))return mountTrustConversation(id,api);
   return mountHomeConversation(id,api,{trustVisit:true});
  }
  if(region==="garden"&&skyChapterVisitors(v).includes(id)&&!api.ambientAvailable(region).some(a=>a.npc===id))return mountHomeConversation(id,api);
  const r=v.current?api.recordNPC({sceneId:v.current.id,npcId:id,region,token:api.captureAction()}):{ok:false};
  const storyPending=v.current&&(v.objective.some(o=>o.startsWith("npc:"))||hasPendingDialogue(v));
  if(r.ok&&(!r.dialogueOnly||storyPending)){if(v.current.id==="epilogue:E-01"){window.__game?.toast?.({zh:"亲眼看见伙伴的新生活。可以回顾旅程了。",en:"You have seen your friends’ new lives. You can revisit the journey now."});return true;}api.showCurrent();return true}
  const p=api.npcProfile(id);
  // starbell-7 (review B2): Windchime only. Sky S-05 and starfall F-05 keep their side activities. starbell-6: no side activity while Windchime's main chapter is still open; the main talk (if one waits) replays instead (stranger 17686126 #1: Luna's map popped over the main step).
  if(v.current&&v.current.chapter===region&&region==="harbor")return storyPending?!!api.showCurrent():false;
  if(p){const a=api.ambientAvailable(region).filter(a=>a.npc===id);if(a.length){window.dispatchEvent(new CustomEvent("cat-bond-resonance-npc-profile",{detail:{...p,ambient:a}}));return true}}
  if(region==="garden"&&(v.ending||skyChapterVisitors(v).includes(id)))return mountHomeConversation(id,api);
  return false;
 }
 const gardenAdapter={getHomeNpcs:()=>{const v=api.view(),featured=featuredVisitor(v),existing=api.residents("garden"),ids=v.ending?postgameGuests(v):[...new Set([...existing.map(n=>n.id),...skyChapterVisitors(v),...(featured?[featured]:[])])];return ids.map(id=>{const p=existing.find(n=>n.id===id)||api.npcProfile(id);return p?{...p,visiting:!existing.some(n=>n.id===id),trustVisit:id===featured||(v.ending&&invited(v,id)),postgameTalk:!!v.ending,privateTalk:gardenTrustReady(campaign,v,id)&&!v.gardenSecrets?.includes(id)&&v.current?.chapter!=="epilogue"}:null}).filter(Boolean);},drawHomeNpc(ctx,npc,position){return drawResident(ctx,npc.id,position)},interactHomeNpc:id=>talk(id,"garden")};
 window.SunlitGarden?.registerNarrativeAdapter?.(gardenAdapter);
 window.CatBondResonanceNPC=Object.freeze({residents:api.residents,profile:api.npcProfile,talk,drawResident,gardenAdapter,replayLateTalk});
 /* starbell-8 line 0: the warning line opens on its own when the garden is entered before the first fight (no hunt for the stranger). */
 /* It waits for the bell intro card (「点它摇一下」) to close, so a tap meant for the bell never lands on the warning. One poll at a time. */
 let warnTimer=0;
 const autoWarn=(tries=0)=>{if(warnTimer)return;warnTimer=setTimeout(()=>{warnTimer=0;const v=api.view(),g=window.__game;if(window.State.S?.vipRpg?.firstWin||v.current?.id!=="prologue:P-05"||v.openingMet||g?.scene!=="yard")return;
  const intro=document.getElementById("cb-player-first-intro"),busy=(intro&&!intro.hidden&&intro.getClientRects().length>0)||g?.worldDialogueOpen?.()||[...document.querySelectorAll("#panel.open,[aria-modal=\"true\"]")].some(d=>!d.hidden&&d.getClientRects().length>0&&getComputedStyle(d).visibility!=="hidden");/* review r2 F1: only dialogs actually shown count; #battle-help and #cb-system-menu always carry aria-modal */
  if(busy){if(tries<150)autoWarn(tries+1);return;}openingEncounter(api);},450);};
 window.addEventListener("cat-bond-garden-entered",()=>autoWarn());
 /* starbell-9: the Skye/Alder replay also listens for story changes, so it plays at the first quiet moment in Windchime after the win. */
 let lateTimer=0;window.addEventListener("cat-bond-resonance-changed",()=>{if(lateTimer)return;lateTimer=setTimeout(()=>{lateTimer=0;const R=window.State.S?.vipRpg,g=window.__game;if(!R?.firstWin||R.lateTalkDone||!R.lateTalk?.length||g?.scene!=="map"||g.battle||window.State.S?.resonanceExploration?.location!=="harbor"||document.querySelector("#panel.open,#sb-rpg-card,.res-dialogue[aria-modal=true],.cb-story-overlay.is-visible"))return;replayLateTalk();},700);});
}
if(document.readyState==="complete")install();else document.addEventListener("DOMContentLoaded",install,{once:true});
