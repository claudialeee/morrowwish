import "./adventure-play.mjs?v=vip-story-45";
import {companionTalents} from "./companion-talents.mjs";
import {campaign} from "./campaign.mjs?v=vip-letters-1";
import {getSlotRuntime} from "./slot-runtime.mjs?v=vip-letters-1";
import {slotImage} from "./vip-art-slots.mjs?v=vip-letters-1";
import {mountDialogue,awaitingGameplay} from "./dialogue-ui.mjs?v=vip-letters-1";
import {mountKeyExchange} from "./key-exchange.mjs?v=homecoming-20261128";
import {isLibraryReveal,mountLibraryReveal} from "./library-reveal.mjs?v=vip-story-45";
const lang=()=>window.MorrowwishI18n?.get?.()==="zh"?"zh":"en";
const portraitRoot=new URL("../../assets/npc/",import.meta.url);
function portrait(id,scene,cursor){
 if(id==="gran")return new URL("gran-painted.webp",portraitRoot).href;
 if(id==="player")return new URL("../core-art-remaster/leads/"+(scene==="library:M-03"&&cursor>=2?"player-reveal":"player")+".webp",portraitRoot).href;
 if(id==="muling")return new URL("../core-art-remaster/leads/"+(["library:M-03","library:M-04"].includes(scene)?"muling-uneasy":"muling")+".webp",portraitRoot).href;
 if(campaign.regions.includes(campaign.cast[id]?.region))return new URL(id+"-painted.webp",portraitRoot).href;
 return null;
}
// F-04 opens on the six old bells answering one after another, before the dialogue.
function showSixthBell(root){
 if(!root||root.querySelector(".res-sixth-bell"))return;
 const still=window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
 const card=document.createElement("div");card.className="res-sixth-bell";
 Object.assign(card.style,{position:"absolute",inset:"0",zIndex:"6",display:"grid",placeItems:"center",background:"rgba(18,15,36,.86)",padding:"16px"});
 card.innerHTML=`<div style="max-width:420px;text-align:center;color:#f8efd8"><h2 style="margin:6px 0 4px;font-size:1.25rem"></h2><p style="margin:0 0 14px;line-height:1.6"></p><button type="button" style="min-height:44px;padding:10px 32px;border:0;border-radius:999px;background:#ffd98a;color:#3a2a10;font:700 1rem/1 inherit;cursor:pointer"></button></div>`;
 const [title,body,button]=[card.querySelector("h2"),card.querySelector("p"),card.querySelector("button")];
 // Painted art only: the sixth-bell picture appears once jxianhua adds it (vip-art-slots.mjs); until then the card is text.
 const art=slotImage("starfall-sixth-bell","width:min(260px,70vw);margin:0 auto 8px;border-radius:12px");if(art)title.before(art);
 const paint=()=>{const zh=lang()==="zh";title.textContent=zh?"第六座古铃响了":"The sixth bell rings";body.textContent=zh?"风铃镇、眠根林、千灯城、云脊群岛、月镜书库、星坠原——六座古铃，一座接一座地回应。":"Windchime, Rootsleep, Lantern City, Skyspine, Moonmirror, Starfall: six old bells, answering one after another.";button.textContent=zh?"听":"Listen";};
 const close=()=>{window.removeEventListener("morrowwish-language-change",paint);card.remove();window.SBPace?.closed?.();};
 /* human pace (SPEC A2): the Listen tap counts only after the card has been up 0.5 s */const shownAt=performance.now();
 button.onclick=()=>{if(performance.now()-shownAt<(window.SBPace?.GUARD??500))return;close();};/* human pace v2 C4: a tap anywhere on the card listens too */card.addEventListener("click",e=>{if(e.target.closest?.("button,a"))return;button.onclick();});window.addEventListener("morrowwish-language-change",paint);paint();root.append(card);button.focus();
 const notes=[392,440,493.88,523.25,587.33,659.25],clock=window.StarbellGamePix?.clock||window;
 notes.forEach((n,i)=>clock.setTimeout(()=>{if(card.isConnected)window.MorrowwishAudio?.note?.(n,.22,.1)},still?i*120:350+i*450));
}
/* story build (ART-ROWS courier-bundle): when Finn says a cat left a bundle of letters with him (S-03 line 5), the bundle card shows
   first: the slot picture and one button, so the line under it is read after the picture, at the reader's pace. */
function showSceneArt(root,id,onClose){
 if(!root||root.querySelector(".res-scene-art"))return;const img=slotImage(id,"width:min(420px,86vw);max-height:56vh;object-fit:contain;margin:0 auto 14px;border-radius:12px");if(!img)return;
 const card=document.createElement("div");card.className="res-scene-art";card.dataset.art=id;
 Object.assign(card.style,{position:"absolute",inset:"0",zIndex:"6",display:"grid",placeItems:"center",background:"rgba(18,15,36,.86)",padding:"16px"});
 const box=document.createElement("div");box.style.cssText="max-width:440px;text-align:center";const button=document.createElement("button");button.type="button";
 button.style.cssText="min-height:44px;padding:10px 32px;border:0;border-radius:999px;background:#ffd98a;color:#3a2a10;font:700 1rem/1 inherit;cursor:pointer";box.append(img,button);card.append(box);
 const paint=()=>{button.textContent=lang()==="zh"?"继续":"Continue";};
 const close=()=>{window.removeEventListener("morrowwish-language-change",paint);card.remove();window.SBPace?.closed?.();onClose?.();};
 const shownAt=performance.now();button.onclick=()=>{if(performance.now()-shownAt<(window.SBPace?.GUARD??500))return;close();};
 card.addEventListener("click",e=>{e.stopPropagation();if(e.target.closest?.("button,a"))return;button.onclick();});
 card.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.stopPropagation();e.preventDefault();button.onclick();}},true);
 window.addEventListener("morrowwish-language-change",paint);paint();root.append(card);window.SBPace?.mark?.("res-scene-art");button.focus();
}
function install(){
 const stage=document.getElementById("stage"),State=window.State;
 if(!stage||!State||window.CatBondResonance)return;
 let dialogue=null,root=null,slot=null,openedScene=null,scheduled=false,keyExchange=null,libraryReveal=null,deferredDialogue=null,endingSession=null,accountability=null;
 const announce=detail=>{const savedSlot=State.S;queueMicrotask(()=>{if(savedSlot!==State.S)return;/* human pace (SPEC A3/A6): the lines one event brings are collected, then go out through the toast queue; more than 2 are joined into one toast */const lines=[],say=m=>lines.push(m);window.dispatchEvent(new CustomEvent("cat-bond-resonance-changed",{detail}));if(detail.joined?.length){/* director 17686126 #6: no gacha tier in the join line ("Skye · SSR joined the party") *//* starbell-7 (director 08423fd4 #7): one toast, not two stacked over the quest bar and the 野猫 label; no "pick them in Party" (the light wild menu has no team setup) */const talent=detail.joined.map(id=>companionTalents[id]).find(Boolean);say({zh:detail.joined.map(id=>campaign.cast[id].name.zh).join("、")+" 成了你的同伴"+(talent?" · 专长「"+talent.name[0]+"」："+talent.description[0]:""),en:detail.joined.map(id=>campaign.cast[id].name.en).join(", ")+(detail.joined.length>1?" are":" is")+" now your companion"+(talent?" · talent "+talent.name[1]+": "+talent.description[1]:"")});if(window.__game?.scene==="yard")window.__game?.rebuildYard?.();}if(detail.left?.length){say({zh:"暮铃暂时离开战队",en:"Luna has temporarily left the party"});}if(detail.trustChanges?.some(c=>!detail.gardenInvites?.includes(c.id))){const names=detail.trustChanges.filter(c=>!detail.gardenInvites?.includes(c.id)).map(c=>({zh:campaign.cast[c.id].name.zh+" "+(c.delta>0?"+":"")+c.delta,en:campaign.cast[c.id].name.en+" "+(c.delta>0?"+":"")+c.delta}));say({zh:"信任变化 · "+names.map(n=>n.zh).join(" / "),en:"Trust changed · "+names.map(n=>n.en).join(" / ")});}if(detail.gardenInvites?.length){const names=detail.gardenInvites.map(id=>campaign.cast[id].name);say({zh:names.map(n=>n.zh).join("、")+"愿意来你的花园做客",en:names.map(n=>n.en).join(", ")+" would like to visit your garden"});}if(lines.length>2)window.__game?.toast?.({zh:lines.map(m=>m.zh).join("；"),en:lines.map(m=>m.en).join("; ")});else lines.forEach(m=>window.__game?.toast?.(m));})};
 const runtime=getSlotRuntime(State);runtime.subscribe(announce);
 function close(){accountability?.dispose();accountability=null;libraryReveal?.dispose();libraryReveal=null;keyExchange?.dispose();keyExchange=null;dialogue?.dispose();dialogue=null;root?.remove();root=null;openedScene=null;slot=null;}
 function show(){
  const v=runtime.view(),game=window.__game;
  if(!v.current||game?.scene==="battle"||document.getElementById("cb-finale-result"))return false;
  
  // Regional battle rewards must be acknowledged before the next story overlay.
  if(document.querySelector('#panel.open #library-battle-ok')||document.getElementById('sb-rpg-card')||window.__sbRpgCardPending){/* review r5 #8: the win card comes first */deferredDialogue={owner:State.S,id:v.current.id};return false;}
  // Cinematic-only scenes have a physical entrance and an approved shot sequence.
  // Reading their dialogue in the journal must never consume the cinematic cursor.
  if(v.current.id==="finale:B-04"&&game?.scene==="map"&&window.WorldMap?.currentRegion==="finale"){void window.CatBondChapterCinematics?.play?.("finale:B-04");return true;}
  if(v.current.chapter!=="prologue"&&v.current.requires.some(op=>op.startsWith("cinematic:"))&&v.objective.some(op=>op.startsWith("cinematic:"))){
   game?.toast?.(v.current.chapter==="finale"?{zh:"去中央星铃吧，暮铃在那儿。",en:"Go to the Star Bell. Luna is there."}:{zh:"去星坠原遗迹吧，有一段回忆在等你。",en:"Head to the Starfall ruins. A memory is waiting for you there."});return false;
  }
  if(v.current.chapter==="epilogue"&&game?.scene!=="yard"){
   game?.toast?.({zh:"回到阳光花园，与暮铃交谈。",en:"Return to Sunlit Garden and speak with Luna."});return false;
  }
  if(v.current.chapter==="finale"&&(window.WorldMap?.currentRegion!=="finale"||window.WorldMap?.mode!=="region")){game?.toast?.({zh:"去中央星铃吧，终章在那儿等你。",en:"Head to the Star Bell. The finale is waiting."});return false;}
  if(v.current.chapter==="library"&&(window.WorldMap?.currentRegion!=="library"||window.WorldMap?.mode!=="region")){game?.toast?.({zh:"去月镜书库吧，故事在那儿接着讲。",en:"Head to Moonmirror Library. The story picks up there."});return false;}
  if(v.current.chapter==="starfall"&&(window.WorldMap?.currentRegion!=="starfall"||window.WorldMap?.mode!=="region")){game?.toast?.({zh:"去星坠原吧，故事在那儿接着讲。",en:"Head to Starfall. The story picks up there."});return false;}
  if(campaign.regions.includes(v.current.chapter)&&(game?.scene!=="map"||window.WorldMap?.mode!=="region"||window.WorldMap?.currentRegion!==v.current.chapter)){const name=v.current.chapter;game?.toast?.({zh:"主线在别的地方等你哦。",en:"The main story is waiting somewhere else."});return false;}
  if(awaitingGameplay(v)){if(root)close();return false;}
  if(slot===State.S&&openedScene===v.current.id&&(dialogue||keyExchange||accountability)){(dialogue||keyExchange||accountability).render();return true}
  close();slot=State.S;openedScene=v.current.id;
  root=document.createElement("div");root.className="cb-story-overlay is-visible res-host";root.dataset.scene=openedScene;stage.append(root);
  const action=runtime.capture();
  if(isLibraryReveal(openedScene))libraryReveal=mountLibraryReveal(root,portrait,scheduleFinish);
  if(v.current.id==="epilogue:E-02"&&v.cursor===v.current.lines.length&&v.choice&&v.objective.includes("npc:public-accountability")){showAccountability(action);return true}
  if(v.current.id==="epilogue:E-03"&&v.cursor===v.current.lines.length&&v.objective.includes("npc:second-garden-key")){showKey(action);return true}
  // Bind each overlay to the slot and scene it opened in. Even a click in the
  // interval before the slot-change listener runs cannot write to another slot.
  // Keep the garden visible until showKey mounts the handover illustration.
  let reconciliationArt=null,reconciliationGeneration=0;
  if(openedScene==="finale:B-02")root.classList.add("res-reconciliation-illustrated");
  const reconciliationReady=()=>openedScene!=="finale:B-02"||!root?.dataset.reconciliationLoading;
  /* review r1 #2: the "release" picture starts at the line where Luna lets go of her pendant (line 7 since the story build), found by text, not index */
  const releaseAt=(()=>{const i=campaign.scenes.find(x=>x.id==="finale:B-02")?.lines.findIndex(l=>/松开了按着铃坠/.test(l.text?.zh||""));return i>=0?i:3;})();
  function showReconciliationArt(cursor){
   if(openedScene!=="finale:B-02"||!root)return;
   const owner=root,phase=cursor>=releaseAt?"release":"paw",portrait=window.matchMedia("(orientation:portrait) and (max-width:700px)").matches,key=phase+(portrait?"-portrait":"-wide");
   if(owner.dataset.reconciliationRequested===key)return;
   owner.dataset.reconciliationRequested=key;owner.dataset.reconciliationLoading="true";const generation=++reconciliationGeneration;
   const active=()=>root===owner&&owner.isConnected&&generation===reconciliationGeneration;
   const done=()=>{if(!active())return;delete owner.dataset.reconciliationLoading;dialogue?.render();};
   const fail=()=>{if(!active())return;owner.dataset.reconciliationFailed="true";delete owner.dataset.reconciliationLoading;dialogue?.render();};
   const img=document.createElement("img");img.alt="";img.className="res-reconciliation-painting";
   img.onload=async()=>{try{await img.decode?.();if(!active())return;reconciliationArt?.remove();reconciliationArt=img;owner.prepend(img);owner.dataset.reconciliationArt=phase;delete owner.dataset.reconciliationFailed;requestAnimationFrame(()=>requestAnimationFrame(done));}catch(_){fail();}};
   img.onerror=fail;(window.StarbellGamePix?.clock||window).setTimeout(()=>{if(active()&&owner.dataset.reconciliationLoading)fail();},12000);
   img.src=new URL("../../assets/"+(portrait?"mobile-portrait/story-finale-luna-":"core-art-remaster/story/finale-luna-")+phase+".webp",import.meta.url).href;
  }
  const boundEngine={view:()=>runtime.isCurrentAction(action)?runtime.view():{current:null},choose:id=>runtime.choose(id,action),nextLine:()=>runtime.nextLine(action)};
  showReconciliationArt(v.cursor);
  if(openedScene==="starfall:F-04"&&v.cursor===0&&v.lineReady)showSixthBell(root);
  dialogue=mountDialogue({root,engine:boundEngine,campaign,language:lang,resolvePortrait:portrait,canAdvance:()=>reconciliationReady()&&!root?.querySelector(".res-scene-art")/* review r2 #1: Auto dialogue waits under the bundle card */,onRender:(view,k)=>{showReconciliationArt(view.cursor);if(openedScene==="sky:S-03"&&view.cursor===5&&!root.dataset.bundleArt){root.dataset.bundleArt="1";showSceneArt(root,"courier-bundle",()=>{window.SBPace?.mark?.("dialogue");dialogue?.render();}/* review r3 #1: line 5 shows now, so its 0.5 s guard starts now */);}libraryReveal?.render(view,k);if(openedScene==="sky:S-03"&&view.cursor===2&&!root.dataset.sharedSignal){root.dataset.sharedSignal="true";window.MorrowwishAudio?.note?.(392,.24,.12);const owner=root;(window.StarbellGamePix?.clock||window).setTimeout(()=>{if(root===owner&&owner.isConnected)window.MorrowwishAudio?.note?.(523.25,.24,.12)},260);}if(openedScene==="harbor:H-03"&&view.cursor===1&&!root.dataset.bellResponse){root.dataset.bellResponse="true";const cue=document.createElement("div");cue.setAttribute("aria-hidden","true");cue.style.cssText="position:absolute;top:28%;left:50%;transform:translate(-50%,-50%);width:clamp(100px,24vw,200px);aspect-ratio:1;pointer-events:none;z-index:0;border:3px solid #f9d788;border-radius:50%;box-shadow:0 0 48px #f8d77caa";root.prepend(cue);const a=cue.animate?.([{opacity:0,transform:"translate(-50%,-50%) scale(.5)"},{opacity:.9,transform:"translate(-50%,-50%) scale(1)"},{opacity:0,transform:"translate(-50%,-50%) scale(1.8)"}],{duration:900});a?.finished.then(()=>cue.remove(),()=>cue.remove());(window.StarbellGamePix?.clock||window).setTimeout(()=>cue.remove(),1000);window.MorrowwishAudio?.note?.(392,.24,.14);const owner=root;(window.StarbellGamePix?.clock||window).setTimeout(()=>{if(root===owner&&owner.isConnected)window.MorrowwishAudio?.note?.(523.25,.24,.14)},260);}},onPersist:()=>{},onClose:close,onLanguage:value=>window.MorrowwishI18n?.set?.(value),onAwaitAction:()=>{scheduleFinish()}});
  return true;
 }
 function showAccountability(action){
  if(accountability||!root||!runtime.isCurrentAction(action))return;
  dialogue?.dispose();dialogue=null;
  root.style.removeProperty("display");
  const panel=document.createElement("section");panel.className="res-key-panel res-accountability-panel";panel.setAttribute("role","dialog");panel.setAttribute("aria-modal","true");
  const art=document.createElement("img");art.src=portrait("muling");art.alt="";art.className="res-accountability-luna";
  const bell=document.createElement("img");bell.src=new URL("props/bell-sunlit.webp",portraitRoot).href;bell.alt="";bell.className="res-accountability-bell";
  const title=document.createElement("h2"),line=document.createElement("p"),button=document.createElement("button");button.type="button";button.dataset.accountabilityAction="true";panel.append(art,bell,title,line,button);root.append(panel);
  let step=0,disposed=false,failed=false;const choice=runtime.view().choice;
  function render(){if(disposed)return;const zh=lang()==="zh";let copy=step===0?(zh?["暮铃","阿婆，对不起。我能帮您修好门铃吗？","敲门询问"] :["Luna","Gran, I'm sorry. May I mend your doorbell?","Ask Gran"]):step===1?(zh?["阿婆","好啊。新铃锤，装上吧。","修好门铃"]:["Gran","All right. Put the new clapper in.","Mend the doorbell"]):(zh?["阿婆","听，是我家的门铃。谢谢你，暮铃。","回花园"]:["Gran","Listen. That's my doorbell again. Thank you, Luna.","Return to the garden"]);if(choice==="space"){const words=zh?[["暮铃","我把道歉信放在门边。等您愿意，我再来。","留下道歉信"],["暮铃","我把修铃的工具准备好了。不急，等阿婆开口。","准备工具"],["暮铃","阿婆还没想好。……我等她。","回花园"]]:[["Luna","I'll leave an apology by the door and return when you're ready.","Leave the apology"],["Luna","The tools are ready. No hurry; I'll wait until Gran asks.","Prepare the tools"],["Luna","She needs time. I'll respect her decision.","Return to the garden"]];copy=words[step];}title.textContent=copy[0];const speaker=copy[0]===(zh?"阿婆":"Gran")?"gran":"muling";const url=portrait(speaker);if(art.src!==url)art.src=url;art.hidden=false;art.style.display="";art.alt=copy[0];line.textContent=failed?(zh?"保存失败，请再试一次。":"Could not save. Please try again."):copy[1];button.textContent=copy[2];bell.dataset.repaired=String(step===2&&choice!=="space");bell.hidden=choice==="space"&&step===0;}
  button.onclick=()=>{if(disposed||!runtime.isCurrentAction(action)||window.__game?.scene!=="yard")return;if(step<2){step++;if(step===2&&choice!=="space"){window.MorrowwishAudio?.note?.(392,.3,.13);window.MorrowwishAudio?.note?.(523.25,.6,.12);bell.animate?.([{transform:"rotate(-12deg)"},{transform:"rotate(12deg)"},{transform:"rotate(0)"}],{duration:550});}render();return;}const r=runtime.completeNPCScene({sceneId:"epilogue:E-02",operation:"npc:public-accountability",npcId:"muling",region:"garden",verified:true,token:action});if(!r.ok){failed=true;render();return;}close();scheduleFinish();};
  const change=()=>render();window.addEventListener("morrowwish-language-change",change);accountability={render,dispose(){disposed=true;window.removeEventListener("morrowwish-language-change",change);panel.remove();}};render();button.focus();
 }
 function showKey(action){
  if(keyExchange||!root||!runtime.isCurrentAction(action))return;
  dialogue?.dispose();dialogue=null;
  root.querySelector(".res-homecoming-art")?.remove();
  keyExchange=mountKeyExchange({root,language:lang,portrait:portrait("muling"),isCurrent:()=>window.__game?.scene==="yard"&&runtime.isCurrentAction(action),commit:()=>window.__game?.scene!=="yard"?{ok:false,reason:"wrong-location"}:runtime.completeNPCScene({sceneId:"epilogue:E-03",operation:"npc:second-garden-key",npcId:"muling",region:"garden",verified:true,token:action}),onComplete:()=>{close();scheduleFinish()},onClose:close,onLanguage:value=>window.MorrowwishI18n?.set?.(value)});
 }
 function showEndingTitle(){
  const owner=State.S;if(endingSession?.owner===owner)return;const ending=document.createElement("section");endingSession={owner};
  const resume=owner.starbellEndingFilm;
  ending.className="cb-story-overlay is-visible res-ending-title res-ending-film";
  ending.setAttribute("role","dialog");ending.setAttribute("aria-modal","true");
  Object.assign(ending.style,{position:"absolute",inset:"0",zIndex:"2401",display:"grid",placeItems:"center",overflow:"hidden",background:"transparent",alignContent:"end",padding:"clamp(12px,4vh,38px)"});
  const card=document.createElement("div");Object.assign(card.style,{position:"relative",zIndex:"2",textAlign:"center",padding:"10px 22px",color:"#50415d",borderRadius:"18px",background:"#fff5e9ef",maxWidth:"95%"});
  const title=document.createElement("h2");title.style.font="700 clamp(24px,5vw,54px) Georgia,serif";title.style.letterSpacing=".10em";
  const sub=document.createElement("p"),button=document.createElement("button");button.type="button";button.style.minHeight="44px";card.append(title,sub,button);card.hidden=true;ending.append(card);
  const mobile=()=>window.matchMedia("(orientation:portrait) and (max-width:700px)").matches;
  const reduced=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const shots=[
   {wide:"../../assets/core-art-remaster/story/e03-garden.webp",tall:"../../assets/mobile-portrait/story-e03-garden.webp",zh:"朋友们快到了，多备几罐吧。",en:"Friends are on the way. Better set out a few more cans."}
  ];
  let art=null,shot=-1,timer=0,disposed=false,generation=0,finished=false;
  const skip=document.createElement("button");skip.type="button";skip.className="res-ending-skip";ending.append(skip);
  const caption=document.createElement("p");caption.className="res-ending-caption";caption.hidden=true;ending.append(caption);
  /* human pace (SPEC A1/A2): a caption stays until the player taps 继续 (no 3.4 s timer); a tap in its first 0.5 s does not count */
  const next=document.createElement("button");next.type="button";next.className="res-ending-next";next.hidden=true;next.style.cssText="position:absolute;left:50%;bottom:calc(max(18px,env(safe-area-inset-bottom,0px)) + 76px);transform:translateX(-50%);z-index:4;min-height:44px;padding:8px 22px;border:1px solid #b7986b;border-radius:999px;background:#fff5e9ed;color:#604a37;font:inherit;cursor:pointer";ending.append(next);let shotAt=0;
  const alive=g=>!disposed&&owner===State.S&&g===generation;
  function render(){title.textContent=lang()==="zh"?"星铃再次响起":"THE BELL RINGS AGAIN";sub.textContent=lang()==="zh"?"世界再次回应":"The world answers again";button.textContent=lang()==="zh"?"回到阳光花园":"Return to Sunlit Garden";skip.textContent=lang()==="zh"?"跳过演出":"Skip scene";next.textContent=lang()==="zh"?"继续":"Continue";if(shot>=0)caption.textContent=shots[shot][lang()];}
  function checkpoint(phase,index){
   if(owner!==State.S)return false;
   const old=owner.starbellEndingFilm;owner.starbellEndingFilm={version:1,phase,shot:index};
   let ok=false;try{ok=State.save()?.ok===true;}catch{}
   if(!ok){if(old===undefined)delete owner.starbellEndingFilm;else owner.starbellEndingFilm=old;}
   return ok;
  }
  function dismiss(){window.SBPace?.closed?.();disposed=true;generation++;(window.StarbellGamePix?.clock||window).clearTimeout(timer);ending.remove();if(endingSession?.owner===owner)endingSession=null;window.removeEventListener("cat-bond-active-save-changed",dismiss);window.removeEventListener("morrowwish-language-change",render);}
  function acknowledgeEnding(){if(owner!==State.S||!checkpoint("acknowledged",shots.length-1)){sub.textContent=lang()==="zh"?"保存失败，请重试。":"Could not save. Try again.";return;}dismiss();}
  function loadFrame(index){
   const img=document.createElement("img"),s=shots[index];img.alt="";
   Object.assign(img.style,{position:"absolute",inset:"0",width:"100%",height:"100%",objectFit:"contain",objectPosition:"center",pointerEvents:"none"});
   img.style.setProperty("object-fit","contain","important");
   return new Promise(resolve=>{
    let settled=false;const timeout=(window.StarbellGamePix?.clock||window).setTimeout(()=>settle(null),2500);
    function settle(value){if(settled)return;settled=true;(window.StarbellGamePix?.clock||window).clearTimeout(timeout);img.onload=null;img.onerror=null;resolve(value);}
    img.onerror=()=>settle(null);
    img.onload=async()=>{try{if(img.decode)await img.decode();settle(img.naturalWidth>0?img:null);}catch{settle(null);}};
    img.src=new URL(mobile()?s.tall:s.wide,import.meta.url).href;
   });
  }
  function present(img,index){
   const previous=art;art=img;shot=index;render();
   ending.insertBefore(img,card);if(!ending.isConnected)stage.append(ending);
   ending.style.background="#f6e9dc";caption.hidden=false;checkpoint("film",index);
   // Keep the previous decoded frame behind the new one until the short transition ends.
   if(previous){if(reduced||!img.animate)previous.remove();else{const a=img.animate([{opacity:0},{opacity:1}],{duration:250,fill:"both"});a.finished.then(()=>previous.remove(),()=>previous.remove());}}
   window.MorrowwishAudio?.note?.([392,493.88,587.33][index],.5,.10);
  }
  async function finishFilm(){
   if(disposed||finished)return;finished=true;(window.StarbellGamePix?.clock||window).clearTimeout(timer);const g=++generation;
   skip.disabled=true;
   if(shot!==shots.length-1){const img=await loadFrame(shots.length-1);if(!alive(g))return;if(img)present(img,shots.length-1);}
   if(!alive(g))return;
   if(!ending.isConnected)stage.append(ending);
   // On total asset failure the live garden remains visible instead of a blank film.
   card.hidden=false;button.hidden=false;caption.hidden=true;skip.hidden=true;next.hidden=true;shotAt=performance.now();checkpoint("title",shots.length-1);
   if(art){art.style.setProperty("inset","0 0 20% 0","important");art.style.setProperty("height","80%","important");}
   window.MorrowwishAudio?.note?.(523.25,.8,.15);button.focus();
  }
  async function showShot(index){
   if(disposed||finished)return;
   if(index>=shots.length){void finishFilm();return;}
   const g=generation,img=await loadFrame(index);if(!alive(g)||finished)return;
   if(!img){void showShot(index+1);return;}
   present(img,index);next.hidden=false;shotAt=performance.now();next.focus();next.onclick=()=>{if(performance.now()-shotAt<(window.SBPace?.GUARD??500)||shot!==index)return;void showShot(index+1);};
  }
  button.onclick=()=>{if(performance.now()-shotAt<(window.SBPace?.GUARD??500))return;acknowledgeEnding();};skip.onclick=()=>void finishFilm();
  /* human pace v2 C4: a tap anywhere on the film goes on (the caption's 继续, then the title card's button), with the same 0.5 s guard; Skip and the other buttons keep their own job */
  ending.addEventListener("click",e=>{if(e.target.closest?.("button,a,input,select,textarea"))return;if(!finished){if(!next.hidden)next.onclick?.();}else if(!card.hidden&&!button.hidden)button.onclick();});
  ending.addEventListener("keydown",e=>{if(e.key==="Escape"){e.preventDefault();if(!finished)void finishFilm();else if(!card.hidden)acknowledgeEnding();}});
  window.addEventListener("cat-bond-active-save-changed",dismiss);window.addEventListener("morrowwish-language-change",render);render();
  if(reduced||resume?.phase==="title")void finishFilm();else void showShot(Math.max(0,Math.min(shots.length-1,Number(resume?.shot)||0)));
 }
 function scheduleFinish(){
  if(scheduled)return;scheduled=true;const scheduledRoot=State.S;queueMicrotask(()=>{scheduled=false;
   if(scheduledRoot!==State.S)return;
   if(slot&&slot!==State.S){close();return}
   const v=runtime.view();if(!v.current){if(v.ending&&State.S.starbellEndingFilm?.version===1&&["film","title"].includes(State.S.starbellEndingFilm.phase)&&window.__game?.scene==="yard")showEndingTitle();return;}
   // Title handoff exclusively retires the four historical presentation checkpoints.
   // Background slot-change notifications cannot consume them before the context overlay is shown.
   if(/^prologue:P-0[1-4]$/.test(v.current.id)&&campaign.openingPresentationVersion===2)return;
   if(["epilogue:E-01","epilogue:E-02","epilogue:E-03"].includes(v.current.id)&&window.__game?.scene!=="yard"){if(root)close();return;}
   if(dialogue&&slot===State.S&&openedScene===v.current.id&&awaitingGameplay(v)){close();return;}
   if(dialogue&&slot===State.S&&openedScene===v.current.id&&v.cursor===v.current.lines.length){
    if(v.current.id==="epilogue:E-02"&&v.objective.includes("npc:public-accountability")&&(!v.current.choices.length||v.choice)){showAccountability(runtime.capture());return}
    if(v.current.id==="epilogue:E-03"&&v.objective.includes("npc:second-garden-key")){showKey(runtime.capture());return}
    if(libraryReveal?.departurePending(v))return;
    if(v.objective.length&&(!v.current.choices.length||v.choice)){close();return;}
   }
   if(v.current.id==="finale:B-03"&&document.getElementById("cb-finale-result"))return;
   if(v.cursor===v.current.lines.length&&!v.objective.length&&(!v.current.choices.length||v.choice)){
    const old=v.current.id,r=runtime.finish();if(r.ok){if(openedScene===old)close();if(old==="harbor:H-01"&&runtime.view().current?.id==="harbor:H-02")scheduleFinish();if(old==="epilogue:E-03")showEndingTitle();else if(old==="epilogue:E-01"&&window.__game?.scene==="yard")show();else if(old==="finale:B-03"&&window.__game?.scene==="map"&&window.WorldMap?.currentRegion==="finale")void window.CatBondChapterCinematics?.play?.("finale:B-04");}
   }
  })
 }
 function refresh(){if(slot&&slot!==State.S)close();else if(dialogue||keyExchange||accountability){const v=runtime.view();if(openedScene!==v.current?.id||(dialogue&&awaitingGameplay(v)))close();else (dialogue||keyExchange||accountability).render()}scheduleFinish()}
 // The physical map interaction already validates movement and proximity. No generic story button can grant NPC evidence.
 window.addEventListener("cat-bond-resonance-npc-request",event=>{
  if(window.__game?.scene==="battle")return;
  const d=event.detail||{};if(window.CatBondResonanceNPC){if(!window.CatBondResonanceNPC.talk(d.npcId,d.region,d.sceneId))window.__game?.toast?.({zh:"暂时没有新的话题。",en:"Nothing new to discuss yet."});return}const r=runtime.recordNPC({...d,token:runtime.capture()});if(r.ok)show();
 });
 window.addEventListener("cat-bond-garden-entered",scheduleFinish);
 window.addEventListener("cat-bond-resonance-changed",refresh);
 window.addEventListener("cat-bond-active-save-changed",close);
 window.addEventListener("cat-bond-illustrations-ready",()=>{if(dialogue&&slot===State.S)dialogue.render()});
 // Detect external world/battle commits and slot replacements without a second progression store.
 let observedRoot=State.S,observedRevision=State.S.resonance?.revision??-1,observedView=runtime.view();
 (window.StarbellGamePix?.clock||window).setInterval(()=>{if(deferredDialogue){const pending=deferredDialogue;if(pending.owner!==State.S||pending.id!==runtime.view().current?.id)deferredDialogue=null;else if(!document.querySelector('#panel.open #library-battle-ok')&&!document.getElementById('sb-rpg-card')&&!window.__sbRpgCardPending&&window.__game?.scene!=='battle'){deferredDialogue=null;show();}}const revision=State.S.resonance?.revision??-1;if(observedRoot!==State.S||observedRevision!==revision){const sameSlot=observedRoot===State.S,old=observedView;observedRoot=State.S;observedRevision=revision;observedView=runtime.view();refresh();
  if(sameSlot&&!dialogue&&window.__game?.scene!=="battle"&&old.current?.id===observedView.current?.id&&(old.objective.length>observedView.objective.length||(!old.lineReady&&observedView.lineReady))&&(!old.lineReady||observedView.objective.length===0)&&observedView.lineReady&&observedView.cursor<observedView.current.lines.length)show();
 }},200);
 window.addEventListener("cat-bond-resonance-evidence",event=>{
  const r=runtime.evidence(event.detail);if(r.ok){const v=runtime.view();if(v.current?.lines.length&&v.lineReady)show();scheduleFinish()}
 });
 window.addEventListener("cat-bond-resonance-ambient-result",event=>{runtime.ambient(event.detail)});
 window.addEventListener("cat-bond-resonance-support-result",event=>{runtime.support(event.detail)});
 window.addEventListener("cat-bond-resonance-postgame-result",event=>{runtime.postgame(event.detail)});
 // Map and cinematic hosts can present the current scene without granting evidence.
 /* starbell-8 line 0 (fight first): before the first win, arriving in Windchime settles the arrival and bell-house beats in the
   canonical engine (Skye's and Alder's NPC evidence, their lines marked read) so the Belltongue fight is the next step. The talk
   with Skye and Alder comes after the win instead. Returns true when the beast fight is the current objective. */
function fightFirst(){
 if(State.S?.vipRpg?.firstWin||State.S?.resonanceExploration?.location!=="harbor")return false;
 const who={"harbor:H-01":"qilan","harbor:H-03":"jiedeng"};
 for(let i=0;i<6;i++){const v=runtime.view(),id=v.current?.id;if(!["harbor:H-01","harbor:H-02","harbor:H-03"].includes(id))break;
  if(who[id]&&v.objective.some(o=>o.startsWith("npc:"))&&!runtime.recordNPC({sceneId:id,npcId:who[id],region:"harbor",token:runtime.capture()}).ok)return false;
  for(let k=0;k<12&&runtime.view().cursor<runtime.view().current.lines.length;k++)if(!runtime.nextLine(runtime.capture()).ok)return false;
  if(!runtime.finish(runtime.capture()).ok)return false;
  const R=State.S.vipRpg||(State.S.vipRpg={v:1});const late=R.lateTalk||(R.lateTalk=[]);if(!late.includes(id))late.push(id);}
 const v=runtime.view();return v.current?.id==="harbor:H-04"&&v.objective[0]==="battle:chime-beast";
}
window.CatBondResonance=Object.freeze({fightFirst,continueFinaleVictory:()=>{const v=runtime.view();if(v.current?.id==="finale:B-03"&&v.objective.length===0&&v.cursor===v.current.lines.length){const r=runtime.finish(runtime.capture());if(!r.ok)return false;}if(runtime.view().current?.id==="finale:B-04"){void window.CatBondChapterCinematics?.play?.("finale:B-04");return true;}return false;},captureAction:runtime.capture,meetTraveler:runtime.meetTraveler,isCurrentAction:runtime.isCurrentAction,exchange:runtime.exchange,initialize:runtime.initialize,npcProfile:runtime.npcProfile,residents:runtime.residents,isMulingFollowing:runtime.follows,view:runtime.view,snapshot:runtime.snapshot,showCurrent:show,close,recordEvidence:runtime.evidence,commitFinaleVictory:runtime.commitFinaleVictory,commitRuinsVictory:runtime.commitRuinsVictory,recordNPC:runtime.recordNPC,ambient:runtime.ambient,completeGardenTrust:runtime.completeGardenTrust,syncGardenTrust:runtime.syncGardenTrust,support:runtime.support,postgame:runtime.postgame,supportProfile:runtime.supportProfile,ambientAvailable:runtime.ambientAvailable});
}
if(document.readyState==="complete")install();else document.addEventListener("DOMContentLoaded",install,{once:true});
