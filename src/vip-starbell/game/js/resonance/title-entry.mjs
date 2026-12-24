// Spoiler-free title handoff. Opening history assets are never played here.
// VIP hook: two story cards (the Star Bell, then its split tongue), then the player rings once and hears two notes.
// The cards come first and turn on their own (a tap turns them sooner); the last one hands over to the opening duel,
// which answers the far bell (appeal B fix 1). Classic mode has no duel hook, so the cards end in the garden.
// Their pictures are painted slots (vip-art-slots.mjs); until jxianhua adds them the cards are text only.
import {getSlotRuntime} from "./slot-runtime.mjs?v=vip-story-45";
import {slotImage} from "./vip-art-slots.mjs?v=vip-story-45";
const lang=()=>window.MorrowwishI18n?.get?.()==="zh"?"zh":"en";
const tr=(zh,en)=>lang()==="zh"?zh:en;
function syncHomeLink(){const a=document.getElementById('cb-home');if(!a)return;const label=tr('返回 Morrow Wish','Back to Morrow Wish');a.textContent=tr('← Morrow Wish 首页','← Morrow Wish');a.setAttribute('aria-label',label);}
if(typeof window!=='undefined'){window.addEventListener('morrowwish-language-change',syncHomeLink);document.addEventListener('DOMContentLoaded',syncHomeLink,{once:true});syncHomeLink();}
const introIds=new Set(["prologue:P-01","prologue:P-02","prologue:P-03","prologue:P-04"]);
export function classifyPrologue(view){const id=view?.current?.id;if(introIds.has(id)||view?.ending||["epilogue:E-01","epilogue:E-02","epilogue:E-03"].includes(id))return "garden";if(id==="prologue:P-05")return view.objective?.includes("travel:harbor")?"garden":"world";return "world";}
export function finishCinematicScene(){return {ok:false,reason:"opening-animation-retired"};}
let active=null;
function existingArt(f,css){if(typeof document==="undefined")return null;const img=document.createElement("img");img.src=new URL("../../assets/cinematics/prologue/"+f+".webp",import.meta.url).href;img.alt="";img.setAttribute("aria-hidden","true");img.decoding="async";img.style.cssText="display:block;max-width:100%;height:auto;aspect-ratio:1672/941;object-fit:cover;"+css;img.dataset.existingArt=f;return img;}
function openContext(owner){
 const stage=document.getElementById("stage");if(!stage||owner!==window.State.S)return;
 const root=document.createElement("section");root.id="cb-player-first-intro";root.setAttribute("aria-label",tr("花园里的铃","The garden bell"));root.setAttribute("aria-live","polite");
 // A small interactive prompt over the actual playable garden, not a prose-only fullscreen page.
 Object.assign(root.style,{position:"absolute",left:"50%",bottom:"max(16px,env(safe-area-inset-bottom))",transform:"translateX(-50%)",zIndex:"60",width:"min(92%,440px)",boxSizing:"border-box",padding:"9px 10px",border:"1px solid #cdbb96",borderRadius:"16px",background:"#fff8e9f5",color:"#443b2d",textAlign:"center",boxShadow:"0 6px 24px #473b3440"});
 const title=document.createElement("h2"),body=document.createElement("p"),row=document.createElement("div"),play=document.createElement("button"),skip=document.createElement("button");
 title.id="cb-prologue-heading";title.style.cssText="margin:0;font-size:clamp(18px,3vmin,25px)";body.style.cssText="margin:4px 0 8px;font-size:14px;line-height:1.35";
 row.style.cssText="display:flex;justify-content:center;align-items:center;gap:6px;flex-wrap:wrap";
 for(const b of [play,skip]){b.type="button";b.style.cssText="display:inline-flex;align-items:center;justify-content:center;gap:5px;box-sizing:border-box;min-height:44px;padding:5px 10px;border:1px solid #bba780;border-radius:9px;font:inherit;font-size:14px;line-height:1.25;color:#443b2d;background:#fff3dc;max-width:100%;white-space:normal";}
 play.style.background="#536b4d";play.style.color="#fff";row.append(play,skip);
 const arts=[["opening-star-bell","star-bell"],["opening-split-tongue","broken-bell-tongue"]].map(([id,f])=>slotImage(id,"width:min(220px,60vw);margin:4px auto 0;border-radius:10px")||existingArt(f,"width:min(220px,60vw);margin:4px auto 0;border-radius:10px"));/* story-1 OPENING-30S (director 06:30Z item 4): until the painted slots land, the cards show the existing prologue art */
 const fuse=document.createElement("div");fuse.setAttribute("aria-hidden","true");fuse.dataset.introFuse="1";fuse.style.cssText="height:3px;margin:8px auto 0;width:min(220px,70%);border-radius:2px;background:#cdbb9655;overflow:hidden";
 const fuseFill=document.createElement("div");fuseFill.style.cssText="height:100%;width:0;background:#e9b96b";fuse.append(fuseFill);
 root.append(title,...arts.filter(Boolean),body,row,fuse);
 const bell=document.createElement("img");bell.src=new URL("../../assets/npc/props/bell-sunlit.webp",import.meta.url).href;bell.alt="";bell.style.cssText="width:26px;height:28px;max-width:26px;max-height:28px;flex:none;object-fit:contain;pointer-events:none";play.prepend(bell);
 const label=document.createElement("span");play.append(label);
 // GAMEPLAY-PLAN (b): the first screen is the playable bell (verb 1 on a glowing target, about 1 s after Play).
 // The two lore cards (0, 1) are not shown in the first minute; their lines stay here for the story book.
 let step=0/* story-1 OPENING-30S (director 06:30Z): the two story cards come back first, so the title promise is kept by 0:06 */,answered=false,busy=false,disposed=false,timers=[],autoT=0,autoAnim=null,glow=null,hintEl=null;
 /* starbell-10 (plan row 1, A1/A2): the two story cards turn by themselves in 1.8 s each, so the bell is the first input before 5 s, with 17 Han characters / 12 words before it */const AUTO=[2200,2200,0,2500]; // ms a card stays before it turns by itself; 0 = waits for the player (the bell)
 const later=(fn,ms)=>timers.push(window.setTimeout(()=>{if(!disposed&&owner===window.State.S)fn();},ms));
 function render(){
  const card=answered?3:step;
  title.textContent=["","",tr("爪子里的小铃","A bell in your paw"),""][card];/* director 06:38Z card-1 text says "now": the old 很久以前 / 后来 headings would contradict it, so the two picture cards carry their one line only */
  body.textContent=[tr("如今星铃不响，走散的猫回不了家。","Now the bell is silent, and lost cats can't get home.")/* director 06:38Z sign-off condition: card 1 states the consequence, not the title again */,tr("星铃碎了，里面敲铃的铃舌断成了两半。","The Star Bell broke, and its tongue (the clapper inside) snapped in two.")/* first-play fix S3: 铃舌 is glossed where it first shows */,tr("小铃里，藏着星铃的半截铃舌。","Your little bell holds half of the Star Bell's tongue."),tr("第二声是谁？找到它，就知道我是谁。","Who rang back? Find them, and I'll know who I am.")][card];/* story-1 OPENING-30S items 2 and 4: one sentence a card, at most 20 Han */
  label.textContent=[tr("后来呢？","And then?"),tr("睁开眼睛","Open your eyes"),tr("点它摇一下","Tap to ring"),tr("去找回铃的猫","Find who rang back")][card];
  title.hidden=!title.textContent;body.hidden=!body.textContent;
  skip.textContent=tr("跳过","Skip");skip.hidden=card===2;bell.hidden=card!==2;bell.style.width=bell.style.maxWidth=card===2?"56px":"26px";bell.style.height=bell.style.maxHeight=card===2?"60px":"28px";
  play.style.minHeight=card===2?"88px":"44px";play.style.minWidth=card===2?"160px":"";play.style.fontSize=card===2?"18px":"14px";
  glow?.cancel?.();glow=card>=2?play.animate?.(/* starbell-10 (scorer B 9d zh 003): the next tap after the far answer glows too */[{boxShadow:"0 0 0 0 #e9b96bcc"},{boxShadow:"0 0 0 14px #e9b96b00"}],{duration:1200,iterations:Infinity}):null;arts.forEach((a,i)=>{if(a)a.style.display=card===i?"block":"none";});
  root.style.background=card<2?"#2c2635f5":"#fff8e9f5";root.style.color=title.style.color=body.style.color=card<2?"#f6ecd8":"#443b2d";arm(card);}
 // Each card turns by itself after AUTO[card] ms; the thin bar under the buttons shows when.
 function arm(card){clearTimeout(autoT);autoAnim?.cancel?.();fuseFill.style.width="0";fuse.hidden=!AUTO[card];if(busy||disposed||!AUTO[card])return;
  const ms=AUTO[card];autoAnim=fuseFill.animate?.([{width:"0%"},{width:"100%"}],{duration:ms,fill:"forwards"})||null;
  autoT=window.setTimeout(()=>{if(!disposed&&owner===window.State.S&&!busy&&!root.hidden)play.onclick();},ms);timers.push(autoT);}
 // The last card (or Skip) hands over to the opening duel when one is waiting; its end closes the cards.
 function finish(){const duel=window.StarbellOpeningDuel;hintEl?.remove();clearTimeout(autoT);autoAnim?.cancel?.();
  if(duel?.wanted?.()&&!root.dataset.duelStarted){root.dataset.duelStarted="1";root.hidden=true;duel.run(root,dispose);return;}dispose();}
 function dispose(){if(disposed)return;disposed=true;timers.forEach(clearTimeout);hintEl?.remove();root.remove();window.removeEventListener("morrowwish-language-change",render);window.removeEventListener("cat-bond-active-save-changed",dispose);window.removeEventListener("pagehide",dispose);if(active?.dispose===dispose)active=null;}
 function pulse(x,y,colour){const p=document.createElement("div");p.setAttribute("aria-hidden","true");p.style.cssText="position:absolute;left:"+x+"%;top:"+y+"%;width:40px;height:40px;border:3px solid "+colour+";border-radius:50%;pointer-events:none;z-index:59;transform:translate(-50%,-50%)";stage.append(p);const a=p.animate?.([{opacity:1,transform:"translate(-50%,-50%) scale(.5)"},{opacity:0,transform:"translate(-50%,-50%) scale(3)"}],{duration:650});if(a)a.finished.then(()=>p.remove(),()=>p.remove());else p.remove();later(()=>p.remove(),800);}
 /* starbell-10 item 13 (scorer B 9d zh 003): the faint ring where the answer came from gets a hand and 「点它」; tapping it goes on, like the button */
 function ringHint(){if(disposed||stage.querySelector(".sb-ring-hint"))return;const h=document.createElement("button");h.type="button";h.className="sb-ring-hint";h.textContent="👆 "+tr("点它","Tap it");h.style.cssText="position:absolute;left:72%;top:46%;transform:translate(-30%,30%);z-index:61;min-width:44px;min-height:44px;padding:6px 12px;border-radius:22px;border:2px solid #e9b96b;background:#fff8e9;color:#443b2d;font:700 15px/1.2 inherit;box-shadow:0 2px 8px #0004";h.animate?.([{transform:"translate(-30%,30%) scale(1)"},{transform:"translate(-30%,30%) scale(1.08)"},{transform:"translate(-30%,30%) scale(1)"}],{duration:1000,iterations:Infinity});h.onclick=()=>{h.remove();finish();};stage.append(h);hintEl=h;}
 play.onclick=()=>{if(answered){finish();return;}if(busy||disposed)return;
  if(step<2){step++;render();play.focus();return;}
  busy=true;play.disabled=true;clearTimeout(autoT);autoAnim?.cancel?.();glow?.cancel?.();
  // One shake, two notes: the near call, then the far answer from across the garden. The card answers at once.
  /* starbell-9c (scorer B 9b fix 5): one tap is the whole shake; the button says so and the card names the answer when it comes */body.hidden=false;body.textContent=tr("叮——（摇一下就够了）","Ding! (One ring is enough)");label.textContent=tr("听……","Listen…");play.animate?.([{transform:"scale(1)"},{transform:"scale(1.08)"},{transform:"scale(1)"}],{duration:260});
  window.MorrowwishAudio?.note?.(392,.26,.13);pulse(46,62,"#e9b96b");pulse(46,62,"#fff3dc");
  later(()=>{window.MorrowwishAudio?.note?.(523.25,.3,.12);pulse(72,46,"#a5d6d6");body.textContent=tr("叮——！远处有谁回了一声","Ding! Someone far off rang back");},700);
  later(()=>{answered=true;busy=false;play.disabled=false;render();play.focus();ringHint();},1100);
 };
 skip.onclick=finish;root.onkeydown=e=>{if(e.key==="Escape"){e.preventDefault();finish();}};
 stage.append(root);active={dispose};window.addEventListener("morrowwish-language-change",render);window.addEventListener("cat-bond-active-save-changed",dispose);window.addEventListener("pagehide",dispose,{once:true});render();play.focus();
}
export async function startCanonicalOpening(game,{onWorld}={}){
 active?.dispose();window.CatBondOpeningCover?.show();const State=window.State,owner=State?.S,slot=State?.activeSlot?.();
 const live=()=>owner===State?.S&&slot===State?.activeSlot?.();
 const fail=reason=>{window.CatBondOpeningCover?.hide();game?.toast?.({zh:"无法进入故事，请重试。",en:"Could not enter the story. Please retry."});return {ok:false,reason};};
 if(!owner||!slot)return fail("no-active-slot");window.__CAT_BOND_CANONICAL_ACTIVE__=true;
 try{
  const rt=getSlotRuntime(State),init=rt.initialize();if(!init.ok)return fail(init.reason);
  if(!live())return fail("slot-changed");
  if(!owner.cats.length){const id="jinjc",starter=State.makeCat(id,{affinity:20,protagonist:true}),previous=owner.dex[id];window.Raising?.decorateNewCat?.(starter);owner.cats.push(starter);owner.dex[id]=(previous||0)+1;let ok=false;try{ok=State.save()?.ok===true}catch{}if(!ok){owner.cats.pop();if(previous===undefined)delete owner.dex[id];else owner.dex[id]=previous;return fail("fixed-protagonist-save-failed");}window.arcadeMetric?.("bond_starter_chosen",{starter:id});}
  const showContext=introIds.has(rt.view().current?.id);
  // Retired entries carry no mandatory operations. Do not manufacture cinematic or gameplay evidence.
  while(introIds.has(rt.view().current?.id)){const v=rt.view();if(v.objective.length||v.current.lines.length)return fail("old-opening-data");const result=rt.finish(rt.capture());if(!result.ok)return fail(result.reason);if(!live())return fail("slot-changed");}
  if(owner.openingPresentation){const prev=owner.openingPresentation;delete owner.openingPresentation;try{if(!State.save()?.ok)owner.openingPresentation=prev}catch{owner.openingPresentation=prev}}
  const v=rt.view(),mode=owner.resonanceExploration?.location==='garden'?'garden':classifyPrologue(v);
  if(mode==="garden"){game.scene="yard";game.battle=null;game.rebuildYard?.();game.showYardChrome?.();game.refreshHUD?.();window.dispatchEvent(new Event("cat-bond-garden-entered"));window.CatBondOpeningCover?.hide();if(showContext)openContext(owner);}
  else{onWorld?.();const savedRegion=owner.resonanceExploration?.location;if(v.regions.includes(savedRegion)||savedRegion==="finale"&&v.current?.chapter==="finale")window.WorldMap?.resumeRegion?.();window.CatBondOpeningCover?.hide();}
  return {ok:true,mode};
 }catch(e){return fail(e.message||"canonical-opening-failed");}
}
if(typeof window!=="undefined")window.CatBondTitlePrologue=Object.freeze({start:startCanonicalOpening,available:()=>!!(window.__CAT_BOND_CANONICAL_RELEASE__||window.CatBondResonance||window.CatBondCanonicalWorld),dispose:()=>active?.dispose()});
