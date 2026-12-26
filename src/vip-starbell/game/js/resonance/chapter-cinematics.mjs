import {campaign} from "./campaign.mjs?v=vip-letters-1";
import {getSlotRuntime} from "./slot-runtime.mjs?v=vip-letters-1";
import {mountResonanceCinematics,starfallReleaseReady,buildCanonicalScene} from "../resonance-cinematic.mjs?v=vip-pace-19";
const paceInteractive=(t,stop)=>{for(let x=t;x&&x!==stop;x=x.parentNode)if(/^(BUTTON|A|INPUT|SELECT|TEXTAREA|SUMMARY|DETAILS|LABEL)$/.test(x.tagName||""))return true;return false;};

const language=()=>window.MorrowwishI18n?.get?.()==="zh"?"zh":"en";
const manifestURL=new URL("../../assets/cinematics/asset-manifest.json",import.meta.url);
let active=null,releaseManifest=null;
// Candidate paintings are restricted to an explicitly opted-in loopback build or
// the isolated owner preview. Its build injects the disabled analytics collector
// and serves no production Worker/D1 or cloud-save endpoints. Never grant this
// permission on the production hostname or via a URL query parameter alone.
// This never changes the independent production approval result or save schema.
const developmentPreview=()=>{
 const local=['localhost','127.0.0.1','[::1]'].includes(location.hostname)&&new URLSearchParams(location.search).get('rpgDev')==='1';
 const isolated=['https://cat-bond-preview.morrowwish.pages.dev','https://starbell-portrait-preview.morrowwish.pages.dev'].includes(location.origin)&&window.ARCADE_COLLECTOR==='/starbell/_api/preview-disabled';
 return local||(isolated&&new URLSearchParams(location.search).get("rpgDev")==="1");
};
const developmentReady=()=>developmentPreview()&&['starfall:F-05','finale:B-04'].every(id=>{const current=campaign.scenes.find(s=>s.id===id);return !!current&&buildCanonicalScene({campaign,manifest:releaseManifest,view:{current,choice:null,objective:current.requires.filter(o=>o.startsWith('cinematic:')),cursor:0,lineReady:true},staging:true}).ok;});
async function refreshReleaseManifest(){try{const response=await fetch(manifestURL);if(response.ok){releaseManifest=await response.json();window.dispatchEvent(new Event("cat-bond-resonance-changed"));}}catch{/* Invalid manifest remains locked. */}}
refreshReleaseManifest();

async function play(sceneId){
 const game=window.__game, slot=window.State.S, runtime=getSlotRuntime(window.State);
 const view=runtime.view();
 if(sceneId.startsWith("starfall:")){const pos=slot.resonanceExploration?.positions?.starfall;if(slot.resonanceExploration?.location!=="starfall"||!pos||Math.hypot(pos.x-.92,pos.y-.30)>=.072)return false;}
 const atRegion=window.WorldMap?.currentRegion,atScene=sceneId==="epilogue:E-01"?["harbor","forest"].includes(atRegion):atRegion===(sceneId.startsWith("finale:")?"finale":"starfall");if(active||game.scene!=="map"||!atScene||view.current?.id!==sceneId||!view.objective.some(op=>op.startsWith("cinematic:"))||view.objective.some(op=>!op.startsWith("cinematic:")))return false;
 const token=runtime.capture(), slotId=window.State.activeSlot(), controller={dispose:null,checkpoint:null};
 const current=()=>active===controller&&window.State.S===slot&&window.State.activeSlot()===slotId&&runtime.isCurrentAction(token);
 const checkpointKey="chapterPresentation";
 const writeCheckpoint=value=>{
  if(window.State.S!==slot||window.State.activeSlot()!==slotId)return false;
  const old=slot[checkpointKey];if(value===undefined)delete slot[checkpointKey];else slot[checkpointKey]=value;
  let saved;try{saved=window.State.save();}catch{}
  if(!saved?.ok){if(old===undefined)delete slot[checkpointKey];else slot[checkpointKey]=old;return false;}return true;
 };
 const persist=pending=>{if(current()&&pending?.snapshot)writeCheckpoint({slotId,revision:pending.revision,snapshot:pending.snapshot});};
 controller.checkpoint=()=>persist(player?.snapshot?.());
 active=controller;
 let root,player;
 const close=()=>{
  controller.cancelAcknowledgement?.();
  player?.dispose();
  root?.remove();
  if(active===controller)active=null;
 };
 // Explicit acknowledgement is part of the scene, not a timed toast.
 function acknowledge(title,body,label,{ring=false,prop=null}={}){
  return new Promise(resolve=>{
   root.hidden=false;
   const panel=document.createElement("section");panel.dataset.canonAcknowledgement=sceneId;
   panel.style.cssText="position:absolute;inset:0;z-index:20;display:grid;place-items:end center;padding:16px;background:linear-gradient(0deg,#221c30a0,transparent 65%);overflow:auto";
   const card=document.createElement("div");card.style.cssText="width:min(100%,520px);box-sizing:border-box;background:#fff5e9;color:#493852;border-radius:18px;padding:clamp(10px,2vw,18px);text-align:center;box-shadow:0 6px 24px #30223b40";
   const h=document.createElement("h2"),p=document.createElement("p"),button=document.createElement("button");
   const localize=()=>{const l=language();h.textContent=title[l];p.textContent=body[l];button.textContent=label[l];};
   h.style.cssText="font-size:clamp(15px,2.4vmin,21px);margin:0 0 4px;color:#6c4d34";p.style.cssText="line-height:1.55;margin:6px 0 10px";button.type="button";button.style.cssText="min-height:48px;padding:10px 20px;border-radius:12px;background:#f1dfb5;color:#493825;border:1px solid #ab8b5d;font:inherit;cursor:pointer";
   if(prop){const img=document.createElement("img");img.alt="";img.src=new URL("../../assets/"+prop,import.meta.url).href;img.style.cssText="width:clamp(64px,18vw,110px);height:clamp(64px,18vw,110px);object-fit:cover;display:block;margin:0 auto 8px";img.hidden=true;img.onload=async()=>{try{await img.decode?.();if(current()&&img.naturalWidth)img.hidden=false;}catch{}};card.append(img);}card.append(h,p,button);panel.append(card);root.append(panel);localize();button.focus();
   const playReply=()=>{window.MorrowwishAudio?.note?.(392,.20,.12);(window.StarbellGamePix?.clock||window).setTimeout(()=>{if(current())window.MorrowwishAudio?.note?.(523.25,.22,.12);},260);};
   if(ring)playReply();
   const cleanup=()=>{window.removeEventListener("morrowwish-language-change",localize);panel.remove();};
   window.addEventListener("morrowwish-language-change",localize);
   controller.cancelAcknowledgement=()=>{cleanup();resolve(false);};
   /* human pace (SPEC A2): a tap in the first 0.5 s after the card shows does not count, so the tap that closed one line cannot skip the next; A5: the close starts the 0.6 s quiet time */
   const P=window.SBPace,shownAt=performance.now();let used=false;
   const act=()=>{if(used)return;if(!current()){used=true;cleanup();resolve(false);return;}if(performance.now()-shownAt<(P?.GUARD??500))return;used=true;if(ring)playReply();cleanup();P?.closed?.();controller.cancelAcknowledgement=null;resolve(true);};
   /* human pace v2 C4: a tap anywhere on the card or its backdrop goes on, like 继续 (same 0.5 s guard); a button or link does its own job */
   button.addEventListener("click",act);panel.addEventListener("click",e=>{if(paceInteractive(e.target,panel))return;act();});
  });
 }

 controller.dispose=close;
 let fallbackActive=false;
 // A failed art/manifest must not strand an otherwise valid normal-mode save.
 // Present the actual canonical dialogue, then require explicit acknowledgement;
 // never approve candidate art or record any non-cinematic gameplay evidence.
 const error=()=>{
  if(!current()||fallbackActive)return;
  const s=runtime.view().current;
  if(!["starfall:F-05","finale:B-04"].includes(sceneId)||s?.choices?.length||runtime.view().objective.some(op=>!op.startsWith("cinematic:"))){close();game.toast({zh:"演出暂未就绪，请重试。",en:"The cinematic could not play. Try again."});return;}
  fallbackActive=true;player?.dispose();player=null;root?.remove();
  root=document.createElement("div");root.className="res-chapter-cinematic cb-story-overlay is-visible";
  const portrait=window.matchMedia("(orientation:portrait) and (max-width:700px)").matches;
  const painting=sceneId==="starfall:F-02"?(portrait?"mobile-portrait/story-f02-history.webp":"core-art-remaster/story/f02-history.webp"):sceneId==="finale:B-04"?(portrait?"mobile-portrait/story-b04-reunion.webp":"core-art-remaster/story/b04-reunion.webp"):(portrait?"mobile-portrait/battle-finale-lock.webp":"resonance-world-v2/starfall.webp");
  // Reuse the actual painted battle arena and reunion art already present in the normal game.
  // Decode the same node that will appear; do not replace the previous image with a blank.
  function loadPainting(path){const img=document.createElement("img");img.alt="";Object.assign(img.style,{position:"absolute",inset:"0",width:"100%",height:"100%",objectFit:"cover",pointerEvents:"none"});return new Promise(resolve=>{let settled=false;const timeout=(window.StarbellGamePix?.clock||window).setTimeout(()=>settle(null),12000);function settle(value){if(settled)return;settled=true;(window.StarbellGamePix?.clock||window).clearTimeout(timeout);img.onload=null;img.onerror=null;resolve(value);}img.onerror=()=>settle(null);img.onload=async()=>{try{await img.decode?.();settle(img.naturalWidth>0?img:null);}catch{settle(null);}};img.src=new URL("../../assets/"+path,import.meta.url).href;});}
  const attach=()=>{if(!root.isConnected)document.getElementById("stage").append(root);};
  let visibleArt=null,finishing=false;
  function display(img,phase){if(!img||!current())return false;const previous=visibleArt;visibleArt=img;root.prepend(img);root.dataset.finaleStage=phase;root.style.background=sceneId==="finale:B-04"?"linear-gradient(180deg,#263d50,#253342 60%,#202631)":"linear-gradient(180deg,#362d47,#302739 60%,#231f30)";attach();if(previous){if(phase==="reunion"||window.matchMedia("(prefers-reduced-motion: reduce)").matches||!img.animate)previous.remove();else{const a=img.animate([{opacity:0},{opacity:1}],{duration:250,fill:"both"});a.finished.then(()=>previous.remove(),()=>previous.remove());}}return true;}
  function completeScene(){if(!current()||finishing)return;finishing=true;while(runtime.view().cursor<s.lines.length){if(!runtime.view().lineReady||!runtime.nextLine(token).ok){finishing=false;throw Error("dialogue-save-failed");}}for(const op of runtime.view().objective.filter(op=>op.startsWith("cinematic:"))){if(!runtime.evidence({sceneId,operation:op,region:s.chapter,verified:true,token}).ok){finishing=false;throw Error("cinematic-evidence-failed");}}if(!runtime.finish(token).ok){finishing=false;throw Error("scene-finish-failed");}writeCheckpoint(undefined);close();if(runtime.view().current?.id==="epilogue:E-02")window.WorldMap.exitToYard();}
  (async()=>{
   try{
    const nextPainting=loadPainting(painting);
    if(sceneId==="finale:B-04"&&runtime.view().cursor===0){
      const restored=await loadPainting(portrait?"mobile-portrait/battle-finale-chorus.webp":"combat/star-bell-arena-chorus-wide.webp");if(!current())return;
      if(display(restored,"restored")){const reduced=window.matchMedia("(prefers-reduced-motion: reduce)").matches;window.MorrowwishAudio?.note?.(392,.6,.10);if(!reduced){restored.animate?.([{transform:"scale(1)",filter:"brightness(1)"},{transform:"scale(1.045)",filter:"brightness(1.12)",offset:.5},{transform:"scale(1.07)",filter:"brightness(1.02)"}],{duration:3000,fill:"forwards",easing:"ease-in-out"});const glow=document.createElement("div");glow.setAttribute("aria-hidden","true");glow.style.cssText="position:absolute;inset:0;pointer-events:none;background:radial-gradient(ellipse at 50% 42%,#fff4beaa,transparent 58%);mix-blend-mode:screen";root.append(glow);glow.animate?.([{opacity:0},{opacity:.85,offset:.4},{opacity:0}],{duration:2700,fill:"forwards"});[440,523.25,659.25].forEach((note,j)=>(window.StarbellGamePix?.clock||window).setTimeout(()=>{if(current())window.MorrowwishAudio?.note?.(note,.4,.10)},450+j*480));}await new Promise(resolve=>(window.StarbellGamePix?.clock||window).setTimeout(resolve,reduced?250:3100));}else{console.warn("Restored arena painting was not decoded; keep the restored live map until reunion art is ready.");}
    }
    const decoded=await nextPainting;if(!current())return;
    if(sceneId==="finale:B-04"&&!decoded){
     // Never show a reunion line over the empty arena or record an unseen scene.
     close();game.toast({zh:"重逢原画尚未载入，请再次观看结局。",en:"The reunion painting could not load. Please replay the ending scene."});return;
    }
    if(decoded)display(decoded,sceneId==="finale:B-04"?"reunion":"story");
    else if(!visibleArt){root.className="res-chapter-cinematic cb-story-overlay is-visible";Object.assign(root.style,{position:"absolute",inset:"0",zIndex:"2300",background:"transparent",opacity:"1",backdropFilter:"none"});}
    attach();
    if(sceneId==="finale:B-04"){
      await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
      if(!current())return;
      const skip=document.createElement("button");skip.type="button";skip.className="res-ending-skip";skip.textContent=language()==="zh"?"跳过演出":"Skip scene";skip.style.cssText="position:absolute;top:12px;right:12px;z-index:30;min-height:44px;padding:8px 12px;border:1px solid #b7986b;border-radius:10px;background:#fff5e9;color:#604a37";root.append(skip);
      const finish=()=>{try{completeScene();}catch{game.toast({zh:"保存失败，请重试。",en:"Could not save. Try again."});}};skip.onclick=finish;root.addEventListener("keydown",event=>{if(event.key==="Escape"){event.preventDefault();finish();}});
    }
    while(current()&&runtime.view().cursor<s.lines.length){
     const v=runtime.view(),line=s.lines[v.cursor],actor=campaign.cast[line.speaker];
     if(!v.lineReady)throw Error("dialogue-awaits-gameplay");
     const name=line.narration?{zh:s.title.zh,en:s.title.en}/* review r1 #5: a narration line is headed by the scene title, as in dialogue-ui, never "You" */:{zh:line.speaker==="player"?"你":actor?.name?.zh||s.title.zh,en:line.speaker==="player"?"You":actor?.name?.en||s.title.en};
     if(sceneId==='starfall:F-05'&&v.cursor===0){if(!await acknowledge({zh:'歪耳灯',en:'The crooked-ear lantern'},{zh:'小灯在你爪边轻轻晃动。',en:'The little lantern sways beside your paw.'},{zh:'看看歪耳灯',en:'Examine the crooked-ear lantern'},{prop:'canon22-final-art/garden-lantern.webp'}))return;}
     if(sceneId==='starfall:F-05'&&v.cursor===1&&!root.dataset.memoryFlash){root.dataset.memoryFlash='true';const memory=await loadPainting(portrait?'mobile-portrait/story-lantern-entrustment.webp':'story-art/lantern-entrustment.jpg')||(portrait?await loadPainting('story-art/lantern-entrustment.jpg'):null);if(!current())return;if(memory){const flash=document.createElement('div');flash.setAttribute('aria-hidden','true');flash.dataset.memoryRecall='true';flash.style.cssText='position:absolute;inset:0;z-index:19;pointer-events:none;background:#191b29;display:grid;place-items:center';memory.style.cssText='width:100%;height:100%;object-fit:cover';flash.append(memory);root.append(flash);const fade=flash.animate?.([{opacity:0},{opacity:1,offset:.22},{opacity:1,offset:.56},{opacity:0}],{duration:1800,fill:'forwards'});if(fade)await fade.finished.catch(()=>{});flash.remove();if(!current())return;}}const lastReunion=sceneId==="finale:B-04"&&v.cursor===s.lines.length-1;if(!await acknowledge(name,line.text,lastReunion?{zh:"和暮铃回家",en:"Go home with Luna"}:{zh:"继续",en:"Continue"}))return;
     if(!current())return;
     if(!runtime.nextLine(token).ok)throw Error("dialogue-save-failed");
    }
    if(!current())return;
    if(sceneId!=="finale:B-04"&&!await acknowledge(s.title,sceneId==="starfall:F-02"?{zh:"原来当年是你用自己的记忆封住回响。五座古铃已经恢复，现在去找暮铃。",en:"You sealed the echoes with your own memories. Five ancient bells now ring again. Find Luna."}:sceneId==="starfall:F-05"?{zh:"暮铃要用大家的记忆完成交换！赶往中央星铃，阻止她。",en:"Luna is going to trade everyone's memories! Hurry to the Star Bell and stop her."}:{zh:"记忆终于回来了。现在一起回家。",en:"The memories have returned. It is time to go home."},sceneId==='finale:B-04'?{zh:'和暮铃回家',en:'Go home with Luna'}:{zh:"继续旅程",en:"Continue journey"}))return;
    if(!current())return;
    completeScene();
   }catch(e){close();game.toast({zh:"剧情未保存，请重试。",en:"Story progress could not be saved. Please retry."});}
  })();
 };
 // Use the decoded canonical wide/tall paintings for this reunion.
 if(sceneId==="finale:B-04"){error();return fallbackActive;}
 try{
  const response=await fetch(manifestURL);
  if(!response.ok)throw Error("Missing cinematic manifest");
  const manifest=await response.json();
  if(!current()){close();return false;}
  root=document.createElement("div");
  root.className="res-chapter-cinematic cb-story-overlay is-visible";
  root.hidden=true;
  document.getElementById("stage").append(root);
  player=mountResonanceCinematics({
   root, engine:runtime, campaign, manifest,
   rendererFactory:window.CatBondCinematicPresentation.create,
   staging:developmentPreview(),
   getSlotKey:()=>window.State.S,
   language,
   onLanguageChange:next=>window.MorrowwishI18n?.set?.(next),
   onError:error,
   onCheckpoint:persist,
   beforeResolve:({sceneId,skipped})=>sceneId==="starfall:F-02"&&skipped?acknowledge({zh:"星芽",en:"Nova"},{zh:"当年落星击坏星铃，回响四处蔓延。你还不能唤醒古铃，只能用自己的记忆封住回响。如今五座古铃已经恢复了。",en:"When the fallen star broke the Star Bell, the echoes spread. You could not awaken the bells then, so you sealed the echoes with your own memories. Today five local bells are ringing again."},{zh:"继续",en:"Continue"}):true,
   onResolved:()=>{
    if(!current())return;
    const result=runtime.finish(token);
    if(!result.ok){error();return;}
    writeCheckpoint(undefined);
    close();
    if(runtime.view().current?.id==="epilogue:E-02")window.WorldMap.exitToYard();
   }
  });
  const saved=slot[checkpointKey];
  const valid=saved?.slotId===slotId&&saved.revision===view.revision&&saved.snapshot?.sceneId===sceneId&&Number.isInteger(saved.snapshot.frameIndex)&&saved.snapshot.frameIndex>=0&&Number.isFinite(saved.snapshot.elapsedMs)&&saved.snapshot.elapsedMs>=0;
  const resume=valid?{slot,revision:saved.revision,snapshot:{...saved.snapshot,paused:true}}:null;
  if(saved&&!valid)writeCheckpoint(undefined);
  const result=await player.playCurrent(resume);
  // A changed shot list may invalidate an old checkpoint. Clear only that slot's checkpoint; never advance story.
  if(!result.ok&&resume&&window.State.S===slot&&window.State.activeSlot()===slotId)writeCheckpoint(undefined);
  if(!result.ok&&!fallbackActive&&current())error();
  return result.ok||fallbackActive;
 }catch{
  error();
  return fallbackActive;
 }
}
window.CatBondChapterCinematics=Object.freeze({play,starfallReleaseReady:()=>starfallReleaseReady(campaign,releaseManifest),developmentReady});
window.addEventListener("pagehide",()=>{active?.checkpoint?.();active?.dispose();});
window.addEventListener("cat-bond-active-save-changed",()=>active?.dispose());
