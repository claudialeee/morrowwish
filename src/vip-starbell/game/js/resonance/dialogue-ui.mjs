import {mountSkyLookout} from "./sky-lookout.mjs?v=vip-story-45";
// Host-mounted dialogue controller; no save store and no fallback artwork.
// The host must resolve approved art, own scene transitions, and call render after gameplay.
export const hasDialogueChoice=v=>!!(v.current&&!v.choice&&v.current.choices.length&&(v.current.choiceTiming==="beforeAction"||v.cursor===(v.current.choiceAt??v.current.lines.length)));
export const awaitingGameplay=v=>!!(v.current&&!v.lineReady&&!hasDialogueChoice(v));
// A before-action choice intentionally makes lineReady false until chosen.
// Entry controls must still open the dialogue for that choice.
export const hasPendingDialogue=v=>!!(v.current&&(hasDialogueChoice(v)||(v.lineReady&&v.cursor<v.current.lines.length)));
export function mountDialogue({root,engine,campaign,language,resolvePortrait,onPersist,onClose,onAwaitAction,onLanguage,onRender,canAdvance=()=>true}) {
 if(!root||typeof resolvePortrait!=="function"||typeof onPersist!=="function")throw Error("Dialogue host adapter incomplete");
 const el=(tag,cls)=>{const e=document.createElement(tag);if(cls)e.className=cls;return e};
 const makePortrait=()=>{const img=el("img","res-portrait");img.alt="";img.hidden=true;return img;};
 const panel=el("section","res-dialogue");let art=makePortrait();const body=el("div","res-body"),name=el("h2","res-speaker"),line=el("p","res-line"),choices=el("div","res-choices"),tools=el("div","res-controls"),history=el("div","res-history");
 const context=el('div','res-prologue-context');let lookout=null;context.style.cssText='font-size:clamp(11px,1.5vw,14px);line-height:1.4;color:#e3c68f;margin:0 0 8px';
 panel.setAttribute("role","region");line.setAttribute("aria-live","polite");art.alt="";art.hidden=true;history.hidden=true;body.append(context,name,line,choices,tools,history);panel.append(art,body);root.append(panel);
 // Reuse the actual preloaded image element, not a second request for its URL.
 // Cloudflare preview deliberately sends no-store; a second img can otherwise
 // be blank on every speaker change even when the first image has decoded.
 let portraitURL=null,portraitAttempt=0,portraitTimer=0;
 const warmed=new Map();
 const stopPortrait=()=>{(window.StarbellGamePix?.clock||window).clearTimeout(portraitTimer);portraitTimer=0;};
 const portraitReady=()=>{if(portraitURL&&art.complete&&art.naturalWidth>0){stopPortrait();art.hidden=false;panel.dataset.portraitState="ready";delete panel.dataset.portraitError;}};
 const portraitFailed=()=>{if(!portraitURL)return;if(art.complete&&art.naturalWidth>0){portraitReady();return;}stopPortrait();if(portraitAttempt++===0){const retry=new URL(portraitURL,document.baseURI);retry.searchParams.set("portraitRetry",String(Date.now()));art.src=retry.href;portraitTimer=(window.StarbellGamePix?.clock||window).setTimeout(portraitFailed,5000);}else{art.hidden=true;panel.dataset.portraitState="error";panel.dataset.portraitError=portraitURL;warmed.delete(portraitURL);}};
 function warm(url){let img=warmed.get(url);if(!img){img=makePortrait();warmed.set(url,img);img.src=url;}return img;}
 function detachPortrait(){stopPortrait();art.removeEventListener("load",portraitReady);art.removeEventListener("error",portraitFailed);}
 function setPortrait(url){
  if(url===portraitURL){if(url)portraitReady();return;}
  detachPortrait();portraitURL=url;portraitAttempt=0;delete panel.dataset.portraitError;
  const next=url?warm(url):makePortrait();if(next!==art){art.hidden=true;art.replaceWith(next);art=next;}
  if(!url){panel.dataset.portraitState="none";return;}
  art.hidden=true;panel.dataset.portraitState="pending";
  art.addEventListener("load",portraitReady);art.addEventListener("error",portraitFailed);
  if(art.complete&&art.naturalWidth>0)portraitReady();
  else if(art.complete)portraitFailed();
  else portraitTimer=(window.StarbellGamePix?.clock||window).setTimeout(portraitFailed,5000);
 }
 function warmPortraits(scene,cursor){for(let i=cursor;i<Math.min(cursor+3,scene.lines.length);i++){const l=scene.lines[i];if(l.narration)continue;const url=resolvePortrait(l.speaker,scene.id,i);if(url)warm(url);}}
 const buttons={};let timer=0,automatic=window.__cbDialoguePrefs?.auto??false,showHistory=false,disposed=false,lastScene=null,sessionHistory=[],speed=window.__cbDialoguePrefs?.speed??1;
 const words={zh:{next:"继续",auto:"自动",stop:"停止自动",skip:"跳过对白",history:"对白记录",close:"关闭",wait:"继续探索以推进剧情",speed:"播放速度",scene:"剧情对话"},en:{next:"Continue",auto:"Auto",stop:"Stop auto",skip:"Skip dialogue",history:"History",close:"Close",wait:"Continue exploring to advance the story",speed:"Playback speed",scene:"Story dialogue"}};
 const lang=()=>language()==="zh"?"zh":"en";
 const displayName=(id,s,k)=>id==='player'?(k==='zh'?'你':'You'):campaign.cast[id].name[k];
 const persist=r=>{if(!r.ok){panel.dataset.error=r.reason||"save-failed";line.setAttribute("aria-label",lang()==="zh"?"保存或推进失败，请重试":"Unable to save or advance. Retry.");return false}delete panel.dataset.error;line.removeAttribute("aria-label");onPersist(r.state);return true};
 function stop(){(window.StarbellGamePix?.clock||window).clearTimeout(timer);timer=0}
 const lookoutPending=v=>v.current?.id==="sky:S-04"&&(!!lookout?.pending||(v.cursor===0&&!lookout?.pose));
 function nudge(){const b=root.querySelector(".res-visible-next");if(!b)return;b.classList.remove("res-nudge");void b.offsetWidth;b.classList.add("res-nudge");}
 // Director (d): every 继续 tap answers. A tap that cannot advance yet (a line still waiting on the game) shakes the button instead of doing nothing.
 /* starbell-9c (director 20:34Z item 2): after the first win, the bell-room aftermath (H-04) and Skye's return (H-05) read on one card each; one Continue plays the card through. */
 const MERGED=new Set(["harbor:H-04","harbor:H-05"]),merged=v=>MERGED.has(v.current?.id)&&!!window.State?.S?.vipRpg?.firstWin&&!hasDialogueChoice(v);
 /* starbell-10 (scorer B 9d zh 049: a 10-line box cut off under Continue): a merged scene shows at most 3 lines per box with a ▼ cue, in at most 2 boxes; every line stays in the dialogue history */
 /* starbell-10 plan row 38 / item 6 (zh 049): H-05 read whole is 7 lines (about 9 rows a box at 390); the first-run card is 2 boxes of at most 3 rows. The full talk stays in the scene history. *//* story-1 (STORY-OUTLINE rev 1, signed for chapter 1 by the director 05:26Z): the fight-1 win says what it revealed. Alder is named on first sight, the tongue is the one in your little bell (the pendant holds the other half), and Luna lies about the pendant. Fern is seen once in person at the north woods after 2:00 (director 06:04Z fix 1; existing art yahe-painted.webp), and chapter 1 ends on its open question. *//* story-1 (FUN-CHECK r7, all 3 quit here): 8 boxes to 6; Alder's "not one circle" and Skye's "I'm coming too" are cut (her join toast says it) */const SHORT={"harbor:H-04":[[{speaker:"jiedeng",text:{zh:"我是檐灯，只有守铃者才带得出你小铃里那半截星铃的铃舌。",en:"I\'m Alder: Bellkeeper bells like yours hold half the Star Bell\'s tongue."}}]/* story-1 (director 07:46Z ruling b): H-04 is 3 boxes, one sentence each; the signed rev-2 facts after fight 1 stay (Alder named, the half Star Bell tongue, Bellkeeper, the pendant ring, Luna's lie) */,[{narration:true,speaker:"player",text:{zh:"叮——暮铃的铃坠也响了一声，码头边的栖蓝竖起了耳朵。",en:"Ding: Luna's pendant rang too, and Skye by the dock pricked up her ears."}}/* director 05:00Z (item 10 ruling): Skye is named before her choice, inside an existing one-sentence box */],[{speaker:"muling",text:{zh:"……风吹的吧。",en:"…Just the wind."}}]],"harbor:H-05":[[{speaker:"qilan",text:{zh:"阿婆到家了，路是我画的，没绕吧？",en:"Gran's home! I drew the way. No circles?"}}/* story-1 (director 08:4xZ reorder): H-05 now plays after the tassel fights, so Gran is home (signed outline 2:30) */],[{speaker:"jiedeng",text:{zh:"你的小铃在朝北颤动，眠根林在叫它。",en:"Your bell trembles north. Rootsleep calls it."}}],[{narration:true,speaker:"player",text:{zh:"北边林口，一只棕斑小猫挥着月叶。",en:"At the north woods, a brown tabby waves a moonleaf."}}],[{speaker:"yahe",text:{zh:"我是芽禾，快来眠根林陪我说说话！",en:"I'm Fern, come to Rootsleep and talk with me!"}}],[{speaker:"player",text:{zh:"暮铃的铃坠，为什么会回答我的铃？",en:"Why does Luna's pendant answer my bell?"}}],[{speaker:"muling",text:{zh:"……去眠根林。",en:"…To Rootsleep."}}]]};let mKey=null,mPage=0;const mPages=(s,v)=>{if(SHORT[s.id]&&!v.cursor)return s.id==="harbor:H-05"&&window.State?.S?.vipRpg?.skye==="draw"?[[{speaker:"qilan",text:{zh:"阿婆到家了！我们一起画的那条路，她一步都没绕。",en:"Gran's home! The way we drew together, she didn't take one wrong step."}}],...SHORT[s.id].slice(1)]/* director live 04:29Z #7: after the draw pick the map was drawn together */:SHORT[s.id];const rest=s.lines.slice(v.cursor).filter(x=>x?.text);/* starbell-10c item 6: every line is kept */const out=rest.map(x=>[x]);/* story-1 (jxianhua bar B): one sentence per tap */return out.length?out:[[]];};
 /* human pace (SPEC A2): a tap, key or button press in the first 0.5 s after a line, page or choice appears does not count, so the tap that closed one line cannot skip the next */const paceOk=()=>!window.SBPace||window.SBPace.ready('dialogue');let paceLast='';
 function next(){if(!paceOk())return;const v=engine.view();if(merged(v)&&canAdvance()){if(mPage<mPages(v.current,v).length-1){mPage++;render();return;}skip();return;}if(!canAdvance()||lookoutPending(v)||!v.current||!v.lineReady||v.cursor>=v.current.lines.length){nudge();return;}const l=v.current.lines[v.cursor];if(persist(engine.nextLine())){sessionHistory.push(l);render()}}
 let skipping=false;
 function skip(){if(skipping||disposed||!paceOk())return;const start=engine.view();if(!canAdvance()||!start.current||lookoutPending(start))return;skipping=true;stop();try{for(let i=0;i<start.current.lines.length;i++){const v=engine.view();if(disposed||!canAdvance()||v.current?.id!==start.current.id||!v.lineReady||hasDialogueChoice(v)||lookoutPending(v)||v.cursor>=v.current.lines.length)break;const l=v.current.lines[v.cursor];if(!persist(engine.nextLine()))break;sessionHistory.push(l);const after=engine.view();if(after.current?.id!==v.current.id||after.cursor<=v.cursor)break;}}finally{skipping=false;render()}}
 function button(id,fn){const b=el("button");b.type="button";b.addEventListener("click",fn);tools.append(b);buttons[id]=b;return b}
 button("next",next).classList.add("res-visible-next");button("auto",()=>{automatic=!automatic;render()}).classList.add("res-legacy-control");const skipButton=button("skip",skip);skipButton.classList.add("res-skip-top");root.append(skipButton);button("history",()=>{showHistory=!showHistory;render()}).classList.add("res-legacy-control");button("close",()=>{dispose();onClose?.()}).classList.add("res-legacy-control");
 const speedSelect=el("select");for(const n of [.75,1,1.5,2]){const o=el("option");o.value=n;o.textContent=n+"×";speedSelect.append(o)}speedSelect.value=String(speed);speedSelect.addEventListener("change",()=>{speed=Number(speedSelect.value);render()});tools.append(speedSelect);speedSelect.classList.add("res-legacy-control");buttons.language?.classList.add("res-legacy-control");const preferences={get auto(){return automatic},get speed(){return speed},get history(){return showHistory},toggleAuto(){automatic=!automatic;window.__cbDialoguePrefs={auto:automatic,speed};render()},cycleSpeed(){speed=[.75,1,1.5,2][([.75,1,1.5,2].indexOf(speed)+1)%4];window.__cbDialoguePrefs={auto:automatic,speed};speedSelect.value=String(speed);render()},toggleHistory(){showHistory=!showHistory;render()}};window.CatBondDialogueSettings=preferences;const clickAdvance=ev=>{if(skipping||ev.target.closest("button,select,input,textarea,a,.res-history,.res-choices")||!root.isConnected)return;next()};root.addEventListener("click",clickAdvance);
 function render(){if(disposed)return;stop();const v=engine.view(),s=v.current,k=lang(),w=words[k];panel.setAttribute("aria-label",w.scene);for(const id of Object.keys(buttons))buttons[id].textContent=id==="language"?(k==="zh"?"EN":"中文"):id==="auto"&&automatic?w.stop:w[id];if(buttons.language)buttons.language.setAttribute("aria-label",k==="zh"?"切换到英文":"Switch to Chinese");speedSelect.setAttribute("aria-label",w.speed);choices.replaceChildren();history.replaceChildren();history.hidden=!showHistory;
 if(!s){dispose();onClose?.();return}if(lastScene!==s.id){lastScene=s.id;sessionHistory=[];}const l=v.lineReady?s.lines[v.cursor]:null;
 // Fail-safe: a gameplay gate must never leave a modal covering the map, even
 // during the microtask between an engine commit and the host closing it.
 if(awaitingGameplay(v)){root.style.setProperty("display","none","important");panel.hidden=true;onAwaitAction?.({reason:"gameplay-or-scene-transition",scene:s.id,objective:v.objective});return;}
 root.style.removeProperty("display");
 context.hidden=true;if(s.id!=='sky:S-04'){lookout?.dispose();lookout=null;context.textContent='';}
 context.classList.remove("res-harbor-context");
 if(s.id==="sky:S-04"){context.hidden=false;context.style.textAlign="center";if(!lookout)lookout=mountSkyLookout(context,{player:resolvePortrait("player",s.id,v.cursor),muling:resolvePortrait("muling",s.id,v.cursor),language:lang,onReady:render});lookout.render(k,v.choice);} else context.style.textAlign="";
 const teaWaiting=lookoutPending(v);name.style.display=line.style.display=teaWaiting?"none":"";
 const illustrated=["sky:S-04","epilogue:E-03","finale:B-02"].includes(s.id);
 if(!illustrated)warmPortraits(s,v.cursor);
 panel.dataset.speaker=l?.speaker||"";
 const choiceVisible=hasDialogueChoice(v);
 if(choiceVisible)for(const c of s.choices){const b=el("button");b.type="button";b.textContent=c.label[k];b.addEventListener("click",()=>{if(!paceOk())return;if(persist(engine.choose(c.id)))render()});choices.append(b)}
 if(l){const actor=campaign.cast[l.speaker],url=l.narration||illustrated?null:resolvePortrait(l.speaker,s.id,v.cursor);if(!url){panel.hidden=false;setPortrait(null);name.textContent=l.narration?s.title[k]:displayName(l.speaker,s,k);line.textContent=l.text[k];if(l.narration||illustrated)delete panel.dataset.missingPortrait;else panel.dataset.missingPortrait=l.speaker}else{panel.hidden=false;setPortrait(url);delete panel.dataset.missingPortrait;name.textContent=displayName(l.speaker,s,k);line.textContent=l.text[k]}}
 else{panel.hidden=false;const last=choiceVisible?s.lines[Math.max(0,v.cursor-1)]:null,url=last&&!illustrated?resolvePortrait(last.speaker,s.id,Math.max(0,v.cursor-1)):null;setPortrait(url);delete panel.dataset.missingPortrait;name.textContent=choiceVisible?(k==="zh"?"你的选择":"Your choice"):s.title[k];line.textContent=choiceVisible?s.title[k]:""}
 if(l&&merged(v)){panel.dataset.merged="1";const key=s.id+":"+v.cursor;if(key!==mKey){mKey=key;mPage=0;}const pages=mPages(s,v),pg=pages[Math.min(mPage,pages.length-1)],x0=pg[0];/* story-1 (FUN-CHECK r7 trace): each box shows its own speaker, name and portrait, not the scene title and the first speaker's face */if(x0&&!x0.narration&&!illustrated){setPortrait(resolvePortrait(x0.speaker,s.id,v.cursor));name.textContent=displayName(x0.speaker,s,k);}else{setPortrait(null);name.textContent=x0?.narration?"":s.title[k];}delete panel.dataset.missingPortrait;line.textContent=pg.map(x=>x.text[k]).join("\n")+(mPage<pages.length-1?"\n▼":"");}else delete panel.dataset.merged;
 for(const id of ["next","skip","auto"])buttons[id].hidden=!!choiceVisible;speedSelect.hidden=!!choiceVisible;
 buttons.next.disabled=!l||!!choiceVisible||lookoutPending(v);buttons.skip.disabled=!l||!!choiceVisible||lookoutPending(v);buttons.auto.disabled=!l||!!choiceVisible||lookoutPending(v);buttons.history.setAttribute("aria-pressed",String(showHistory));
 for(const h of sessionHistory){const p=el("p");p.textContent=(h.narration?s.title[k]:displayName(h.speaker,s,k))+" · "+h.text[k];history.append(p)}
 if(automatic&&l&&!merged(v)&&!choiceVisible&&!lookoutPending(v))timer=(window.StarbellGamePix?.clock||window).setTimeout(()=>{if(document.getElementById("cb-system-menu")?.hidden!==false)next();else render();},Math.max(window.SBPace?window.SBPace.rt(l.text[k],k):2500,Math.max(850,Math.min(5500,(800+l.text[k].length*48)/speed))));/* opt-in Auto (off by default) never shows a line for less than its reading time (A3) */
 if(s.id==="sky:S-04"||s.id==="epilogue:E-03"||s.id==="finale:B-02")setPortrait(null);
 {const pk=s.id+':'+v.cursor+':'+mPage+':'+(choiceVisible?1:0)+':'+(l?1:0);if(pk!==paceLast){paceLast=pk;window.SBPace?.mark('dialogue');}}
 onRender?.(v,k);
 if(!canAdvance()){stop();buttons.next.disabled=buttons.skip.disabled=buttons.auto.disabled=true;}
 if(!l&&!choiceVisible)onAwaitAction?.({reason:"gameplay-or-scene-transition",scene:s.id,objective:v.objective});
 }
 function keyboard(ev){if(disposed||panel.hidden||ev.target?.closest?.("button,select,input,textarea"))return;if(ev.key==="Enter"||ev.key===" "){ev.preventDefault();next()}else if(ev.key==="Escape"){ev.preventDefault();window.CatBondSystemMenu?.open?.()}}
 function dispose(){if(disposed)return;disposed=true;window.SBPace?.closed();/* A5: 0.6 s before anything new pops up */lookout?.dispose();stop();detachPortrait();warmed.clear();window.removeEventListener("morrowwish-language-change",render);panel.removeEventListener("keydown",keyboard);root.removeEventListener("click",clickAdvance);skipButton.remove();if(window.CatBondDialogueSettings===preferences)delete window.CatBondDialogueSettings;panel.remove()}
 panel.tabIndex=0;panel.addEventListener("keydown",keyboard);window.addEventListener("morrowwish-language-change",render);render();if(!disposed&&!panel.hidden)panel.focus();return {render,dispose};
}
