// Canonical NPC presence and companion presentation adapter.
// Does not duplicate quest, trust, region progression, or the Luna arc.
import {campaign} from "./campaign.mjs?v=vip-letters-1";
import {hasPendingDialogue} from "./dialogue-ui.mjs?v=vip-letters-1";
import {homeConversation,mountHomeConversation,mountTrustConversation,skyChapterVisitors} from "./home-conversations.mjs?v=vip-letters-1";
import {gardenTrustReady,gardenFeaturedVisitor,gardenTrustEligible,gardenSmallTalk} from "./garden-trust.mjs";
import {letterOf,moreAfter,screens as letterScreens} from "./morning-letters.mjs?v=vip-letters-1";
import {slotImage} from "./vip-art-slots.mjs?v=vip-letters-1";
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
function fightFirstGo(){const g=window.__game;closeBellCard();if(g?.scene==="yard"&&typeof g.openWorldMap==="function"){/* story-1 (director 08:4xZ, FUN-CHECK r7, 3 of 3: "Fight it opened a map"): the town map stays hidden until fight 1 starts; the motive box shows on a dark stage, then the fight. wild-loop clears it at every battle start; 15 s failsafe */const h=document.documentElement;h.dataset.sbFightCurtain="1";clearTimeout(window.__sbCurtainT);window.__sbCurtainT=setTimeout(()=>h.removeAttribute("data-sb-fight-curtain"),15000);/* verify r8 #5: one timer, long enough to read the motive box *//* pace r5 (scan A1: the card stayed painted 0.7-1.4 s after "Fight it" while the map was built in the same task): the card is gone and the stage dark at once; the map is built after that paint */let went=false;const owner=window.State?.S;const go=()=>{if(went)return;went=true;if(g.scene==="yard"&&window.State?.S===owner)g.openWorldMap("harbor");else h.removeAttribute("data-sb-fight-curtain");};requestAnimationFrame(()=>setTimeout(go,0));setTimeout(go,250);}}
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
 /* story build (morning letters, accepted story outline D3/D4): before the warning, the first letter under the bell rack (L0), then
    Luna's first meeting: she says she is passing through and that she did not write it. Letter steps show at most 2 texts. */
 const L0=letterScreens(letterOf("L0",false,moreAfter(owner,"L0")))/* "another tomorrow" only if chapter 1 is already done (review r2 #3) */,C=["继续","Continue"];
 const letterRows=L0.map((sc,k)=>{const first=k===0,last=k===L0.length-1,b=first?["读信","Read it"]:last?["收好信","Keep the letter"]:["翻页","Turn the page"];
  return first?["","",sc.lines[0].t[0],sc.lines[0].t[1],b[0],b[1],"narr"]:["","","","",b[0],b[1],"letter",sc];});
 const lines=[...letterRows,
 ["暮铃","Luna","……你醒了。","...You're awake.",...C],
 ["你","You","刚才是你回的铃吗？","Was that you, ringing back just now?",...C],
 ["暮铃","Luna","……风吹的吧。我叫暮铃，修铃的，路过这里。","...The wind, maybe. I'm Luna. I mend bells. Just passing through.",...C],
 ["你","You","这封信，是你写的吗？","Did you write this letter?",...C],
 ["","","暮铃把信看了很久，才还给你。","Luna looks at the letter for a long time before she gives it back.",...C,"narr"],
 ["暮铃","Luna","不是我写的。","I didn't write it.",...C],
 ["暮铃","Luna","喵——小心，有东西被铃声惊醒了！","Mew, careful! The bell woke something!","迎战","Fight it"]/* story-1 (director 06:04Z fix 3): her first word says she is a cat *//* starbell-10 (scorer B 9d en 004, H2): said before it appears, so the line is true */
 ];

 const letter=document.createElement("blockquote");letter.className="cb-opening-letter-inline";letter.setAttribute("aria-live","polite");Object.assign(letter.style,{margin:"4px 0",padding:"8px 10px",background:"#fff3d9",color:"#563d29",border:"1px solid #c9a974",borderRadius:"5px",fontSize:"clamp(13px,2vmin,17px)",lineHeight:"1.45"});body.insertBefore(letter,controls);

 function dispose(){root.remove();window.removeEventListener("morrowwish-language-change",render);window.removeEventListener("cat-bond-active-save-changed",dispose);window.removeEventListener("pagehide",dispose);}
 function render(){if(owner!==window.State.S||window.__game?.scene!=="yard"){dispose();return}const zh=window.MorrowwishI18n?.get?.()==="zh",i=zh?0:1,l=lines[step],kind=l[6]||"say";const player=l[0]==="你";panel.dataset.speaker=kind!=="say"?"narration":player?"player":"muling";root.dataset.step=String(step);root.dataset.kind=kind;const url=player?new URL("../../assets/core-art-remaster/leads/player.webp",import.meta.url).href:mulingGarden.src;if(art.src!==url)art.src=url;art.hidden=kind!=="say";name.hidden=kind!=="say";name.textContent=l[i];copy.hidden=kind==="letter";copy.textContent=l[2+i];
  /* a letter step: the page (at most 2 paragraphs) in the letter box, the header art on its first page */
  letter.hidden=kind!=="letter";letter.replaceChildren();if(kind==="letter"){const sc=l[7];if(sc.art){const img=slotImage(sc.art,"width:100%;max-height:min(22vh,170px);object-fit:cover;border-radius:4px;margin-bottom:6px");if(img)letter.append(img);}for(const ln of sc.lines){const p=document.createElement("p");p.style.margin="0 0 4px";if(ln.cls)p.style.fontStyle="italic";p.textContent=ln.t[i];letter.append(p);}}
  next.textContent=l[4+i];close.textContent=zh?"返回花园":"Back to garden";skip.textContent=zh?"跳过对白":"Skip dialogue";window.SBPace?.mark?.("cb-encounter");}
 function advance(){if(owner!==window.State.S||window.__game?.scene!=="yard"||api.view().current?.id!=="prologue:P-05"){dispose();return}if(window.SBPace&&!window.SBPace.ready("cb-encounter"))return;/* human pace A2: a tap in the first 0.5 s after a line shows does not count */if(step<lines.length-1){step++;render();return}const r=api.meetTraveler(token);if(r.ok||api.view().openingMet){dispose();if(!window.State.S?.vipRpg?.firstWin)fightFirstGo();}else copy.textContent=window.MorrowwishI18n?.get?.()==="zh"?"无法保存，请重试。也可以暂时离开。":"Unable to save. Retry or leave for now.";}
 skip.onclick=()=>{if(window.SBPace&&!window.SBPace.ready("cb-encounter"))return;/* review r1 #3: guard first, so a too-early Skip changes nothing */step=lines.length-1;render();};next.onclick=advance;body.addEventListener("click",e=>{if(!e.target.closest("button,select,a,input"))advance()});close.onclick=dispose;root.onkeydown=e=>{if(e.key==="Escape"){e.preventDefault();dispose()}else if((e.key==="Enter"||e.key===" ")&&!e.target.closest("button,select,a,input")){e.preventDefault();advance()}};stage.append(root);window.addEventListener("morrowwish-language-change",render);window.addEventListener("cat-bond-active-save-changed",dispose);window.addEventListener("pagehide",dispose,{once:true});render();next.focus();return true;
}
/* starbell-9c (director 20:43Z, rev 159 item 2): the Skye (H-01) and Alder (H-03) replay is cut. After the first win Skye has
   already joined in H-05, so her first-meeting lines contradicted the story. Its goal line moved to the quest bar after wild fight 2. */
function replayLateTalk(){const R=window.State?.S?.vipRpg;if(R&&Array.isArray(R.lateTalk)&&!R.lateTalkDone){R.lateTalkDone=true;try{window.State.save?.();}catch{}}return false;}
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
  if(busy){if(tries<150)autoWarn(tries+1);return;}openingEncounter(api);},Math.max(450,window.SBPace?.wait()||0)/* human pace A5: 0.6 s after a dialogue closes */);};
 window.addEventListener("cat-bond-garden-entered",()=>autoWarn());
 /* starbell-9: the Skye/Alder replay also listens for story changes, so it plays at the first quiet moment in Windchime after the win. */
 let lateTimer=0;window.addEventListener("cat-bond-resonance-changed",()=>{if(lateTimer)return;lateTimer=setTimeout(()=>{lateTimer=0;const R=window.State.S?.vipRpg,g=window.__game;if(!R?.firstWin||R.lateTalkDone||!R.lateTalk?.length||g?.scene!=="map"||g.battle||window.State.S?.resonanceExploration?.location!=="harbor"||document.querySelector("#panel.open,#sb-rpg-card,.res-dialogue[aria-modal=true],.cb-story-overlay.is-visible"))return;replayLateTalk();},Math.max(700,window.SBPace?.wait()||0)/* human pace A5: 0.6 s after a dialogue closes */);});
}
if(document.readyState==="complete")install();else document.addEventListener("DOMContentLoaded",install,{once:true});
