// Spoiler-free title handoff. Opening history assets are never played here.
// VIP hook: two story cards (the Star Bell, then its split tongue), then the player rings once and hears two notes.
// Their pictures are painted slots (vip-art-slots.mjs); until jxianhua adds them the cards are text only.
import {getSlotRuntime} from "./slot-runtime.mjs?v=vip-story-17";
import {slotImage} from "./vip-art-slots.mjs?v=vip-story-17";
const lang=()=>window.MorrowwishI18n?.get?.()==="zh"?"zh":"en";
const tr=(zh,en)=>lang()==="zh"?zh:en;
function syncHomeLink(){const a=document.getElementById('cb-home');if(!a)return;const label=tr('返回 Morrow Wish','Back to Morrow Wish');a.textContent=tr('← Morrow Wish 首页','← Morrow Wish');a.setAttribute('aria-label',label);}
if(typeof window!=='undefined'){window.addEventListener('morrowwish-language-change',syncHomeLink);document.addEventListener('DOMContentLoaded',syncHomeLink,{once:true});syncHomeLink();}
const introIds=new Set(["prologue:P-01","prologue:P-02","prologue:P-03","prologue:P-04"]);
export function classifyPrologue(view){const id=view?.current?.id;if(introIds.has(id)||view?.ending||["epilogue:E-01","epilogue:E-02","epilogue:E-03"].includes(id))return "garden";if(id==="prologue:P-05")return view.objective?.includes("travel:harbor")?"garden":"world";return "world";}
export function finishCinematicScene(){return {ok:false,reason:"opening-animation-retired"};}
let active=null;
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
 const arts=["opening-star-bell","opening-split-tongue"].map(id=>slotImage(id,"width:min(220px,60vw);margin:4px auto 0;border-radius:10px"));
 root.append(title,...arts.filter(Boolean),body,row);
 const bell=document.createElement("img");bell.src=new URL("../../assets/npc/props/bell-sunlit.webp",import.meta.url).href;bell.alt="";bell.style.cssText="width:26px;height:28px;max-width:26px;max-height:28px;flex:none;object-fit:contain;pointer-events:none";play.prepend(bell);
 const label=document.createElement("span");play.append(label);
 let step=0,answered=false,busy=false,disposed=false,timers=[];
 const later=(fn,ms)=>timers.push((window.StarbellGamePix?.clock||window).setTimeout(()=>{if(!disposed&&owner===window.State.S)fn();},ms));
 function render(){
  const card=answered?3:step;
  title.textContent=[tr("很久以前","Long ago"),tr("后来","And then"),tr("爪子里的小铃","The bell in my paw"),tr("有谁回应了我","Something answered")][card];
  body.textContent=[tr("很久以前，中央星铃响一声，六地的猫就记得回家的路。","Long ago, one toll of the Star Bell reminded every cat in six lands of the way home."),tr("后来，它的铃舌碎成了两半。","Then its tongue broke in two."),tr("爪子里攥着一只小铃，铃舌亮得像一粒星星。我不记得它是谁的了。","A tiny bell in my paw, its tongue glinting like a star. I don't remember whose it is."),tr("我只摇了一下，却听见了两声。第二声，从花园另一头传来。","I rang once and heard two notes. The second came from across the garden.")][card];
  label.textContent=[tr("后来呢？","And then?"),tr("睁开眼睛","Open your eyes"),tr("摇一下小铃","Ring the little bell"),tr("去找回铃的猫","Find who rang back")][card];
  skip.textContent=tr("跳过介绍","Skip introduction");bell.hidden=card!==2;arts.forEach((a,i)=>{if(a)a.style.display=card===i?"block":"none";});
  root.style.background=card<2?"#2c2635f5":"#fff8e9f5";root.style.color=title.style.color=body.style.color=card<2?"#f6ecd8":"#443b2d";}
 function dispose(){if(disposed)return;disposed=true;timers.forEach(clearTimeout);root.remove();window.removeEventListener("morrowwish-language-change",render);window.removeEventListener("cat-bond-active-save-changed",dispose);window.removeEventListener("pagehide",dispose);if(active?.dispose===dispose)active=null;}
 function pulse(x,y,colour){const p=document.createElement("div");p.setAttribute("aria-hidden","true");p.style.cssText="position:absolute;left:"+x+"%;top:"+y+"%;width:40px;height:40px;border:3px solid "+colour+";border-radius:50%;pointer-events:none;z-index:59;transform:translate(-50%,-50%)";stage.append(p);const a=p.animate?.([{opacity:1,transform:"translate(-50%,-50%) scale(.5)"},{opacity:0,transform:"translate(-50%,-50%) scale(3)"}],{duration:650});if(a)a.finished.then(()=>p.remove(),()=>p.remove());else p.remove();later(()=>p.remove(),800);}
 play.onclick=()=>{if(answered){dispose();return;}if(busy||disposed)return;
  if(step<2){step++;render();play.focus();return;}
  busy=true;play.disabled=true;
  // One shake, two notes: the near call, then the far answer from across the garden.
  window.MorrowwishAudio?.note?.(392,.26,.13);pulse(46,62,"#e9b96b");
  later(()=>{window.MorrowwishAudio?.note?.(523.25,.3,.12);pulse(72,46,"#a5d6d6");},700);
  later(()=>{answered=true;busy=false;play.disabled=false;render();play.focus();},1100);
 };
 skip.onclick=dispose;root.onkeydown=e=>{if(e.key==="Escape"){e.preventDefault();dispose();}};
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
