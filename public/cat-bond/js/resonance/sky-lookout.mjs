// A short interactive rest, not a quest or a new persistence gate.
const asset=p=>new URL("../../assets/"+p,import.meta.url).href;
export function mountSkyLookout(context,{player,muling,language,onReady}){
 const doc=context.ownerDocument,make=(tag,cls)=>{const n=doc.createElement(tag);n.className=cls;return n;};
 const stage=make("div","sky-lookout-view"),actions=make("div","sky-lookout-actions"),caption=make("span","sky-lookout-caption");
 const root=context.closest(".res-host");root?.classList.add("rw-lookout-full");stage.style.cssText="position:absolute;inset:0;overflow:hidden;background:center / cover;pointer-events:none;z-index:0";
 const tall=()=>window.matchMedia("(orientation:portrait) and (max-width:700px)").matches;
 const arrivalArt=()=>{stage.style.backgroundImage=`url("${asset(tall()?"mobile-portrait/story-cloud-tea.webp":"resonance-world-v2/sky.webp")}")`;stage.style.backgroundPosition=tall()?"center 57%":"center 43%";};arrivalArt();
 const seated=make("img","sky-lookout-painting");// The portrait tea-table painting is an establishing shot, not the seated cast.
 const wideSeated=asset("story-art/cloud-lookout.jpg"),portraitSeated=asset("mobile-portrait/story-cloud-tea-seated.webp");
 seated.src=tall()?portraitSeated:wideSeated;seated.alt="";seated.decoding="async";seated.hidden=true;
 seated.style.cssText="position:absolute;inset:0;width:100%;height:100%;object-fit:contain;background:#c6cdee;z-index:2;pointer-events:none";
 actions.style.cssText="display:flex;justify-content:center;gap:8px;flex-wrap:wrap;margin:4px 0";
 const sit=make("button"),walk=make("button");for(const btn of [sit,walk]){btn.type="button";btn.style.cssText="min-height:44px;padding:4px 12px;border-radius:10px;border:1px solid #d7bd8b;background:#fff2dc;color:#4d4053;font:inherit;cursor:pointer";}
 stage.append(seated);
 actions.append(sit,walk);context.replaceChildren(actions,caption);root?.prepend(stage);
 let pose="",choice="",disposed=false,decoded=false,failed=false,loadTimer=0;
 const stopLoad=()=>{clearTimeout(loadTimer);loadTimer=0;};
 const notify=()=>{render(language(),choice);onReady?.();};
 const armLoad=()=>{stopLoad();if(pose==="sit"&&!decoded&&!failed)loadTimer=setTimeout(()=>{failed=true;notify();},10000);};
 const ready=()=>{const src=seated.src;const finish=()=>{if(!disposed&&seated.src===src&&seated.naturalWidth>0){decoded=true;failed=false;stopLoad();notify();}};Promise.resolve(seated.decode?.()).then(finish,finish);};seated.addEventListener("load",ready);if(seated.complete&&seated.naturalWidth)ready();
 let lastTall=tall();const artError=()=>{if(disposed)return;decoded=false;if(seated.src!==wideSeated){seated.src=wideSeated;armLoad();}else{failed=true;stopLoad();notify();}};seated.addEventListener("error",artError);
 const resize=()=>{if(lastTall!==tall()){lastTall=tall();decoded=false;failed=false;seated.src=lastTall?portraitSeated:wideSeated;armLoad();notify();}else render(language(),choice);};window.addEventListener("resize",resize);
 function render(k,selected){
  if(disposed)return;choice=selected||"";const zh=k==="zh";
  sit.textContent=zh?"坐到暮铃身边":"Sit beside Luna";walk.textContent=zh?"沿观景台走走":"Walk around the lookout";
  sit.setAttribute("aria-pressed",String(pose==="sit"));walk.setAttribute("aria-pressed",String(pose==="walk"));
  caption.textContent=choice==="joke"?(zh?"暮铃笑了。":"Luna smiles."):choice==="search"?(zh?"约好了，下次多带一杯。":"A promise: bring another cup next time."):pose==="sit"?(zh?"两只猫静静看着云海。":"The two cats watch the clouds together."):pose==="walk"?(zh?"云海在脚下流动，暮铃在茶杯旁等你。":"Clouds drift below; Luna waits beside the tea."):zh?"暮铃摆好了两杯茶。坐到她身边，或沿观景台走走。":"Luna sets out two cups. Sit beside her or walk around the lookout.";
  const showPainting=pose==="sit"&&decoded;seated.hidden=!showPainting;stage.dataset.paintingReady=String(showPainting);seated.alt=zh?"两只猫在云海前并肩喝茶":"Two cats share tea side by side above the clouds";
  caption.hidden=showPainting&&!["joke","search"].includes(choice);if(pose==="sit"&&!decoded){caption.textContent=failed?(zh?"原画暂未载入，仍可继续剧情。":"The illustration is unavailable. You can still continue."):(zh?"正在展开云海茶景…":"Opening the tea illustration…");}context.hidden=showPainting&&caption.hidden;caption.setAttribute("role","status");actions.hidden=!!pose;actions.style.display=pose?"none":"flex";stage.style.height="100%";stage.style.aspectRatio="auto";
  stage.dataset.pose=pose||"arrival";stage.dataset.choice=choice;arrivalArt();if(showPainting){stage.style.backgroundImage="none";stage.style.backgroundColor="#293144";/* Keep both cats in the authored shot; do not crop the cast on narrow screens. */seated.style.setProperty("object-fit","contain","important");}

 }
 function move(next){pose=next;armLoad();render(language(),choice);if(next==="sit"){window.MorrowwishAudio?.note?.(392,.30,.08);}onReady?.();}
 sit.onclick=()=>move("sit");walk.onclick=()=>move("walk");
 return {render,dispose(){disposed=true;stopLoad();seated.removeEventListener("load",ready);seated.removeEventListener("error",artError);window.removeEventListener("resize",resize);stage.remove();root?.classList.remove("rw-lookout-full");context.replaceChildren();},get pose(){return pose;},get pending(){return pose==="sit"&&!decoded&&!failed;}};
}
