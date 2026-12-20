(()=>{"use strict";
const allowed=new Set(["flip-dash","parcel-panic","tower-tuck","traffic-tangle","tiny-town","echo-heist","elsewhere","pocket-aquarium","pawsibly-innocent","cat-bond"]);
const route=location.pathname.split("/").filter(Boolean)[0];
const game=window.ARCADE_GAME_ID||(route==="starbell"?"starbell-preview":allowed.has(route)?route:"hub");
const isBond=game==="cat-bond"||game==="starbell-preview";
// Synthetic yard fixtures must not inflate real player conversions.
const qaParams=new URLSearchParams(location.search);
const bondQa=['qa','rpgDev','developer','autodev'].some(k=>qaParams.has(k));
const previewQa=game==="starbell-preview"&&(new URLSearchParams(location.search).has("qa")||new URLSearchParams(location.search).has("rpgDev")||new URLSearchParams(location.search).has("developer")||!["cat-bond-preview.morrowwish.pages.dev","starbell-portrait-preview.morrowwish.pages.dev","morrowwish.vercel.app"].includes(location.hostname));
const disabled=!!window.StarbellGamePix || !!(route&&!allowed.has(route)&&!(route==='starbell'&&game==='starbell-preview')) || bondQa || previewQa || /\/preview-disabled(?:[?#]|$)/.test(window.ARCADE_COLLECTOR||'') || (game==="starbell-preview"&&(navigator.globalPrivacyControl===true||navigator.doNotTrack==="1")) ||
  (route==='cat-bond' && window.CatBondPlatform?.firstPartyAnalytics===false);
const site=game==="starbell-preview"?"starbell-preview":window.ARCADE_GAME_ID?"legacy":"arcade";
const collector=game==="starbell-preview"?"https://morrowwish.pages.dev/api/starbell-preview-session":window.ARCADE_COLLECTOR||"/starbell/_api/session";
const previewMode=game==="starbell-preview"?(location.hostname==="starbell-portrait-preview.morrowwish.pages.dev"?"portrait":location.hostname==="cat-bond-preview.morrowwish.pages.dev"?"landscape":(["portrait","landscape"].includes(qaParams.get("mode"))?qaParams.get("mode"):(typeof matchMedia==="function"&&matchMedia("(orientation: portrait)").matches?"portrait":"landscape"))):undefined;
const ref=document.referrer;
const start=performance.now(),viewId=globalThis.crypto?.randomUUID?.()||Math.random().toString(16).slice(2)+Date.now().toString(16);
const day=new Date().toISOString().slice(0,10);
let source="direct",referrer="",utmSource="",utmMedium="",utmCampaign="";
try{if(ref){const u=new URL(ref),host=u.hostname.toLowerCase();referrer=host.slice(0,110);source=["morrowwish.vercel.app","morrowwish.pages.dev","tiny-arcade-lab.vercel.app","after-work-tiny-town.vercel.app",location.hostname].includes(host)?"internal":"external";}}catch{}
try{const q=new URLSearchParams(location.search);const clean=v=>(v||"").replace(/[^a-zA-Z0-9 _.-]/g,"").slice(0,45);utmSource=clean(q.get("utm_source"));utmMedium=clean(q.get("utm_medium"));utmCampaign=clean(q.get("utm_campaign"));}catch{}
// Attribute itch.io iframe launches even when the game wrapper has no UTM
// query parameters. Itch-hosted HTML5 frames can have an itch.zone referrer.
if(!utmSource&&/(^|\.)itch\.(io|zone)$/i.test(referrer)){
 utmSource="itch";utmMedium="portal";source="external";
}
// Preserve first campaign attribution on same-site hops (homepage -> game -> replay).
// Avoid carrying stale campaigns into a completely separate visit.
try{
 if(!disabled){
 const key="morrowwish-session-campaign";
 if(ref&&source==="internal"&&!utmSource&&!utmCampaign){
  const saved=JSON.parse(sessionStorage.getItem(key)||"null");
  if(saved&&Date.now()-Number(saved.at)<30*60*1000){
   // Use the original acquisition source across homepage-to-game navigation.
   source=String(saved.entrySource||"direct").slice(0,30);
   referrer=String(saved.referrer||"").slice(0,110);
   utmSource=String(saved.utmSource||"").slice(0,45);
   utmMedium=String(saved.utmMedium||"").slice(0,45);
   utmCampaign=String(saved.utmCampaign||"").slice(0,45);
  }
 }else if(source!=="internal"||utmSource||utmCampaign){
  sessionStorage.setItem(key,JSON.stringify({entrySource:source,referrer,utmSource,utmMedium,utmCampaign,at:Date.now()}));
 }
 }
}catch{}
let visitor="",firstSeen="",persistent=false;
try{if(!disabled&&navigator.globalPrivacyControl!==true&&navigator.doNotTrack!=="1"){
visitor=localStorage.getItem("arcade-visitor-v2")||"";
firstSeen=localStorage.getItem("arcade-visitor-day-v2")||"";
if(!/^[0-9a-f-]{20,64}$/i.test(visitor)){visitor=globalThis.crypto?.randomUUID?.()||"";firstSeen=day;localStorage.setItem("arcade-visitor-v2",visitor);localStorage.setItem("arcade-visitor-day-v2",firstSeen);}
persistent=!!visitor;
}}catch{}
const isRpg=game==="starbell-preview";
let activeSince=performance.now(),lastActivity=-Infinity,activePending=0,playing=false,visible=document.visibilityState==="visible";
let story=null,chapter="",puzzle=null,puzzleHost=null,hostObserver=null,stageObserver=null;const puzzleAttempts=new Set();
const chapterMs=Object.create(null),sceneMs=Object.create(null);let sceneKey="",battleStats=null,journeyId="";const titleSignals=new Set();const chapters=new Set(["prologue","harbor","forest","forge","sky","library","starfall","finale","epilogue"]);
const slug=op=>String(op||"").split(":").slice(1).join("_").toLowerCase().replace(/[^a-z0-9_-]/g,"_").slice(0,27);
const chapterOf=id=>{const c=String(id||"").split(":")[0];return chapters.has(c)?c:"";};
const sceneSlug=id=>{const m=/^(prologue|harbor|forest|forge|sky|library|starfall|finale|epilogue):([a-z]+-\d+)$/i.exec(String(id||""));return m?m[1].toLowerCase()+"_"+m[2].toLowerCase().replaceAll("-","_"):"";};
function activeTick(now=performance.now()){if(playing&&visible){const ms=Math.max(0,Math.min(now,Math.max(lastActivity+60000,battleStats?battleStats.startedAt+180000:0))-activeSince);activePending+=ms;if(isRpg&&chapter)chapterMs[chapter]=(chapterMs[chapter]||0)+ms;if(isRpg&&sceneKey)sceneMs[sceneKey]=(sceneMs[sceneKey]||0)+ms;if(isRpg&&puzzle&&!puzzle.done)puzzle.activeMs+=ms;}activeSince=now;}
function markActivity(){activeTick();lastActivity=performance.now();}
for(const name of ["pointerdown","keydown","touchstart"])window.addEventListener(name,markActivity,{passive:true});
function readStory(){const x=window.State?.S?.resonance;if(!x)return null;return {root:window.State.S,scene:x.scene,completed:new Set(x.completed||[]),evidence:new Set(Object.entries(x.evidence||{}).flatMap(([id,ops])=>(Array.isArray(ops)?ops:[]).map(op=>id+"/"+op)))};}
function syncStory(initial=false){
 if(!isRpg||disabled||!playing)return;
 const next=readStory();if(!next)return;
 const old=story;const nextChapter=chapterOf(next.scene);
 if(initial||!old||old.root!==next.root){story=next;activeTick();chapter=nextChapter;sceneKey=sceneSlug(next.scene);if(chapter)signal("rpg_enter_"+chapter);if(sceneKey&&!next.completed.has(next.scene))signal("rpg_scene_enter_"+sceneKey);return;}
 let changed=false;
 for(const id of next.completed)if(!old.completed.has(id)){
  const c=chapterOf(id),key=sceneSlug(id);if(key){signal("rpg_scene_done_"+key);changed=true;}
  if(c&&c!==nextChapter){signal("rpg_done_"+c);changed=true;}
  if(id==="prologue:P-04"){signal("rpg_opening");changed=true;}
  if(id==="epilogue:E-03"){signal("rpg_done_epilogue");signal("rpg_ending");changed=true;}
 }
 if(next.scene!==old.scene){activeTick();sceneKey=sceneSlug(next.scene);if(sceneKey&&!next.completed.has(next.scene))signal("rpg_scene_enter_"+sceneKey);changed=true;}
 if(nextChapter!==chapter){activeTick();chapter=nextChapter;if(chapter)signal("rpg_enter_"+chapter);changed=true;}
 for(const item of next.evidence)if(!old.evidence.has(item)){
  const op=item.split("/").at(-1),key=slug(op);
  if(key&&(/^(puzzle|melody|mechanism):/.test(op)||puzzle?.op===op)){signal("rpg_pdone_"+key);changed=true;}
  if(puzzle?.op===op&&!puzzle.done){activeTick();puzzle.done=true;signal("rpg_ptimed_"+puzzle.key);signal("rpg_psec_"+puzzle.key,Math.min(3600,Math.round(puzzle.activeMs/1000)));}
 }
 story=next;if(changed)flush(true);
}
function inspectPuzzle(){
 if(!isRpg||disabled||!playing||!puzzleHost)return;
 syncStory();
 const op=puzzleHost.hidden?"":String(puzzleHost.dataset.regionStep||"").split("/").at(-1);
 const key=op&&op!=="explore"&&op.includes(":")?slug(op):"";
 if(puzzle?.op===op)return;
 activeTick();if(puzzle&&!puzzle.done)signal("rpg_pleave_"+puzzle.key);
 const previous=puzzle;puzzle=key?{op,key,done:false,activeMs:0}:null;
 if(puzzle){signal("rpg_pstart_"+key);if(puzzleAttempts.has(key))signal("rpg_pretry_"+key);puzzleAttempts.add(key);}
 if(previous||puzzle)flush(true);
}
function observePuzzle(){
 if(!isRpg||disabled||hostObserver)return;
 const stage=document.getElementById("stage");if(!stage)return;
 const attach=()=>{const host=stage.querySelector(".rw-world");if(!host)return;stageObserver?.disconnect();puzzleHost=host;hostObserver=new MutationObserver(inspectPuzzle);hostObserver.observe(host,{attributes:true,attributeFilter:["data-region-step","hidden"]});inspectPuzzle();};
 attach();if(!hostObserver){stageObserver=new MutationObserver(attach);stageObserver.observe(stage,{childList:true});}
}
if(isRpg)window.addEventListener("cat-bond-resonance-changed",()=>syncStory());
const eventCounts={starts:0,ends:0,abandons:0,retries:0,shares:0,clicks:0,completion:0};
const lastSent={starts:0,ends:0,abandons:0,retries:0,shares:0,clicks:0,completion:0};
const signalCounts=Object.create(null),lastSignals=Object.create(null);
function signal(id,amount=1){if(!/^[a-z0-9_-]{2,40}$/.test(id)||!Number.isFinite(amount)||amount<=0)return;signalCounts[id]=(signalCounts[id]||0)+Math.min(10000,Math.round(amount));}
let firstMs=-1,firstMsSent=false,level=0,score=0,lastClock=performance.now(),closed=false,flushSeq=0;
let bondEntryAwaitingFirstBattle=false,townFirstBuildSeen=false,bondBattlesThisPage=0;
// Per-page new-player funnel (aggregate only; no individual click trail).
// Enter -> first run -> first finished attempt -> replay a finished attempt.
let firstRunStarted=false,firstRunFinished=false,firstReplaySeen=false;
function event(eventName,p={}){const n=String(eventName||"").toLowerCase();
 if(isRpg&&n==="bond_entered"){if(playing)flush(true);puzzle=null;puzzleAttempts.clear();const id=window.State?.S?.analyticsJourneyId;journeyId=typeof id==="string"&&/^[0-9a-f-]{36}$/i.test(id)?id:"";}
const beginsRun=isBond?(n==="bond_entered"||n==="game_start"):
 game==="tiny-town"?["town_charter_wonder","town_charter_care","town_charter_dream","game_retry"].includes(n):
 n==="run_start"||n==="game_start";
const finishesRun=["run_end","game_complete","game_over","level_complete","town_completed-win","town_completed-lose"].includes(n);
if(beginsRun){
 activeTick();playing=true;lastActivity=performance.now();
 if(!firstRunStarted){firstRunStarted=true;signal("funnel_first_run");}
 else if(firstRunFinished&&!firstReplaySeen){firstReplaySeen=true;signal("funnel_replay_after_finish");}
}
if(finishesRun&&firstRunStarted&&!firstRunFinished){firstRunFinished=true;signal("funnel_first_finish");}

// Count a deliberate entry into an interactive game as its start, not a later
// combat/building milestone. Battle attempts and fresh-town replays are still
// counted as further runs, without counting the first battle twice.
if(isBond&&n==="bond_entered"){
 if(isRpg){battleStats=null;signal(p?.mode==="new"?"rpg_new":"rpg_continue");syncStory(true);observePuzzle();}
 eventCounts.starts++;
 bondEntryAwaitingFirstBattle=true;
}
if(game==="tiny-town"&&(n==="town_charter_wonder"||n==="town_charter_care"||n==="town_charter_dream"||n==="game_retry")){
 eventCounts.starts++;
 townFirstBuildSeen=false;
}
if(n==="run_start"||n==="game_start"||n==="town_started"||n==="town_started-game"){
 if(isBond&&n==="game_start"&&bondEntryAwaitingFirstBattle){
  bondEntryAwaitingFirstBattle=false; // The first battle belongs to the entered run.
 }else if(game==="tiny-town"&&(n==="town_started"||n==="town_started-game")){
  if(!townFirstBuildSeen){signal("town_first_build");townFirstBuildSeen=true;}
 }else eventCounts.starts++;
}
if(["run_end","game_complete","game_over","level_complete","town_completed-win","town_completed-lose"].includes(n))eventCounts.ends++;
if(n==="run_abandoned")eventCounts.abandons++;
if(n.includes("instant_replay")||n.includes("retry")||n.includes("restart")||n==="town_replayed")eventCounts.retries++;
if(["share_click","share_clicked","shared-link","town_shared-link"].includes(n))eventCounts.shares++;
if(n==="next_game_click"||n==="next_game_clicked"||n==="game_open")eventCounts.clicks++;
if(n==="level_complete"||n==="game_complete"||n==="town_completed-win"||n==="town_completed-lose"||(n==="run_end"&&Number(p?.won)===1))eventCounts.completion++;
if(n.startsWith("town_week-"))level=Math.max(level,Number(n.split("-").at(-1))||0);
if(Number.isFinite(Number(p?.level||p?.week)))level=Math.max(level,Number(p.level||p.week));
if(p?.score!==undefined&&Number.isFinite(Number(p.score)))score=Math.max(score,Math.min(10000000,Number(p.score)));
// Distinguish main-story and optional boss combat from ordinary capture rounds.
if(isRpg&&n==="game_start"){
 const boss=String(p.boss||"");const known=/^(harbor|forest|forge|sky|library|starfall|mastery|finale_b0[123]|wild)$/.test(boss)?boss:"wild";
 const difficulty=["casual","normal","hardcore"].includes(p.difficulty)?p.difficulty:"unknown",control=p.auto===true?"auto":p.auto===false?"manual":"unknown";
 battleStats={boss:known,group:known+"_"+difficulty+"_"+control,startedAt:performance.now()};
 signal("rpg_b_start_"+known);signal("rpg_b_start_"+battleStats.group);
}
if(isRpg&&(n==="game_complete"||n==="game_over")&&battleStats){
 activeTick();const {boss,group}=battleStats;const win=n==="game_complete",outcome=String(p.outcome||"");
 for(const key of [boss,group]){signal("rpg_b_end_"+key);if(win)signal("rpg_b_win_"+key);else if(outcome==="retreat")signal("rpg_b_retreat_"+key);else if(outcome==="save-failed")signal("rpg_b_savefail_"+key);else if(outcome==="timeout")signal("rpg_b_timeout_"+key);else signal("rpg_b_loss_"+key);}
 if(Number.isFinite(p.duration)&&p.duration>0){signal("rpg_b_sec_"+boss,Math.min(1800,p.duration));signal("rpg_b_timed_"+boss);}
 if(win&&Number.isFinite(p.hp)){signal("rpg_b_hp_"+boss,Math.max(0,Math.min(100,p.hp)));signal("rpg_b_hpn_"+boss);}
 battleStats=null;
}
if(isRpg&&["rpg_title_new","rpg_title_continue","rpg_ready","rpg_start_failed"].includes(n)&&!titleSignals.has(n)){titleSignals.add(n);signal(n);if(n==="rpg_ready"){const ms=Math.max(0,performance.now());signal("rpg_ready_100ms",Math.min(600,Math.max(1,Math.round(ms/100))));signal("rpg_ready_measured");const upper=[250,500,1000,2000,4000,8000,16000,30000,60000].find(x=>ms<=x)||"over";signal("rpg_ready_bucket_"+upper);}flush(true);return;}
// Compact, aggregated gameplay milestones: no per-click database rows.
if(n==="cat_level_won"&&Number(p?.level)>=1&&Number(p?.level)<=9)signal("cat_room_"+Math.floor(Number(p.level)));
if(n==="cat_caught")signal("cat_caught");
if(n==="cat_fish")signal("cat_fish");
if(n==="bond_entered")signal("bond_enter");
if(n==="bond_starter_chosen")signal("bond_starter");
if(n==="bond_wild_spawned")signal("bond_wild_spawn");
if(n==="bond_first_wild_found")signal("bond_wild_found");
if(n==="bond_first_capture")signal("bond_first_capture");
if(n==="bond_continue_search")signal("bond_continue");
if(n==="bond_battle_grade"&&["S","A","B","C"].includes(p?.grade))signal("bond_grade_"+p.grade.toLowerCase());
if(n==="bond_mastery_unlocked")signal("bond_mastery_medal");
if(n==="bond_repeat_reunion")signal("bond_reunion");
if(n==="cat_souvenir")signal("cat_souvenir");
if(n==="town_first-club")signal("town_club");
if(n==="town_second-wish")signal("town_second_wish");
if(n==="town_combo_found")signal("town_combo_discovered");
if(n==="town_epic_wonder")signal("town_epic_wonder");
if(n==="town_free_day")signal("town_free_day");
if(/^town_free_(sea|mountain|train|stars|festival|meadow|rest)$/.test(n))signal(n);
if(/^town_ending_(cat|sky|party|calm|art|chaos)$/.test(n))signal(n);
if(n==="town_city_mutation")signal("town_city_mutation");
if(n==="town_petition_met")signal("town_petition_met");
if(n==="town_petition_missed")signal("town_petition_missed");
if(n==="town_social_crisis")signal("town_social_crisis");
if(n==="town_building_moved")signal("town_building_moved");
if(["town_charter_wonder","town_charter_care","town_charter_dream"].includes(n))signal(n.replaceAll("-","_"));
if(n==="town_completed-win")signal("town_win");
if(n==="town_completed-lose")signal("town_lose");
if(n.startsWith("town_feedback-")){const v=n.slice(14);if(["fun","confusing","not-fun"].includes(v))signal("town_feedback_"+v);}
if(["play_feedback_fun","play_feedback_confusing","play_feedback_not_fun"].includes(n))signal(n);
if(["elsewhere_return_yes","elsewhere_return_maybe","elsewhere_return_no"].includes(n))signal(n);
if(/^town_exit-week-[1-8]$/.test(n))signal(n.replaceAll("-","_"));
if(["feed_success","feed_drop"].includes(n)&&game==="pocket-aquarium")signal(n);
if(n==="game_complete"&&game==="pocket-aquarium"){signal("aquarium_completed");const outcome=String(p?.ending||"");if(["festival","clear","friends","rest","calm"].includes(outcome))signal("aquarium_ending_"+outcome);const grade=String(p?.grade||"").toUpperCase();if(["S","A","B","C","D"].includes(grade))signal("aquarium_grade_"+grade.toLowerCase());if(p?.reason==="dirty")signal("aquarium_dirty_end");}
if(game==="flip-dash"&&(n==="run_end"||n==="game_over")){signal("flip_finished");const duration=Number(p?.duration)||0;if(duration>=10)signal("flip_10s");if(duration>=30)signal("flip_30s");}
if(game==="parcel-panic"){if(n==="parcel_sorted")signal("parcel_sorted");if(n==="parcel_missed")signal("parcel_missed");if(n==="parcel_ten_sorted")signal("parcel_ten_sorted");}

if(isBond){
 const rare=["R","SR","SSR"].includes(String(p?.rarity));
 // V2 records comparable battle attempts across both yard and open world.
 // Historical yard-spawn-only rare encounters remain preserved in D1.
 if(n==="bond_wild_spawned"&&rare)signal("bond_rare_encounter");
 const region=["yard","home","sakura","creek","volcano","ruins"].includes(p?.region)?
   p.region:"unknown";
 if(n==="game_start"){
  signal("bond_battle_start_v2");
  signal("bond_region_"+region+"_start_v2");
  if(bondBattlesThisPage++>0)signal("bond_next_battle_v2");
  if(rare&&!p?.practice)signal("bond_rare_attempt_v2");
 }
 if(n==="game_complete"||n==="game_over"){
  signal("bond_battle_end_v2");
  signal("bond_region_"+region+"_end_v2");
  if(n==="game_complete")signal("bond_battle_win_v2");
 }
 if(n==="game_retry")signal("bond_retry_loss_v2");
 if(n==="cat_capture"){
  signal("bond_capture"); // legacy counter retained for historical reporting
  signal("bond_capture_v2");
  if(rare){signal("bond_rare_capture");signal("bond_rare_capture_v2");}
 }
 if(n==="bond_duo_attack")signal("bond_duo_used");
 if(n==="bond_yard_build")signal("bond_yard_built");
 if(n==="bond_yard_surprise_claimed")signal("bond_surprise");
}
if(game==="pawsibly-innocent"){
 if(n==="game_complete")signal("cat_escape");
 if(n==="cat_close_call")signal("cat_close_call");
 if(n==="cat_yarn_distracted")signal("cat_yarn_distracted");
}
if(game==="tiny-town"){
 if(n==="town_legendary_unlocked")signal("town_legendary_unlocked");
 if(n==="town_neighbor_story")signal("town_neighbor_story");
 if(n==="town_replayed")signal("town_replayed");
}
// Start/end/replay are essential: persist immediately instead of waiting for
// pagehide, which is unreliable on mobile and inside game portal iframes.
if(["rpg_start_failed","run_start","run_abandoned","game_start","run_end","game_complete","game_over","level_complete","town_completed-win","town_completed-lose","town_started","town_started-game","game_retry","bond_entered","town_charter_wonder","town_charter_care","town_charter_dream"].includes(n)||n.startsWith("play_feedback_")||n.startsWith("town_feedback-")||n.startsWith("elsewhere_return_")||["cat_capture","bond_duo_attack","bond_yard_build","bond_yard_surprise_claimed","bond_wild_spawned","cat_close_call","cat_caught","cat_yarn_distracted","town_combo_found","town_legendary_unlocked","town_neighbor_story","town_replayed"].includes(n))flush(true);
}
window.arcadeMetric=event;
 // Voluntary questionnaire, offered only by the real game UI. No inferred sentiment.
 let feedbackOffered=false,feedbackOpened=false,feedbackVoted=false;
 window.arcadeFeedback=(host,locale)=>{if(disabled||!isRpg||!playing||feedbackVoted||!host?.append||host.querySelector?.("[data-player-feedback]"))return;const en=locale!=="zh",el=document.createElement("details");el.dataset.playerFeedback="true";el.style.cssText="margin:6px 0;font:inherit;max-width:100%;";const title=document.createElement("summary");title.textContent=en?"Optional player feedback":"体验反馈（可选）";el.append(title);const choices=document.createElement("div");choices.className="rw-controls";choices.style.cssText="display:flex;gap:6px;flex-wrap:wrap;";const opened=()=>{if(feedbackOpened)return;feedbackOpened=true;signal("play_feedback_open");};el.addEventListener("toggle",()=>{if(el.open)opened();});for(const [key,zh,enLabel] of [["fun","好玩","Fun"],["confusing","没看懂","Confusing"],["not_fun","不太好玩","Not fun"]]){const b=document.createElement("button");b.type="button";b.textContent=en?enLabel:zh;b.addEventListener("click",()=>{if(feedbackVoted)return;opened();feedbackVoted=true;event("play_feedback_"+key);choices.replaceChildren(document.createTextNode(en?"Thanks for your feedback!":"感谢你的反馈！"));});choices.append(b);}el.append(choices);host.append(el);if(!feedbackOffered){feedbackOffered=true;signal("play_feedback_offer");}};
 if(isRpg&&!disabled)window.addEventListener("unhandledrejection",()=>signal("rpg_runtime_error"));
 if(isRpg&&!disabled)window.addEventListener("error",e=>{const tag=e.target?.tagName;if(tag==="IMG"||tag==="VIDEO"||tag==="AUDIO"||tag==="SCRIPT"||tag==="LINK")signal("rpg_resource_error_"+tag.toLowerCase());else if(e.message)signal("rpg_runtime_error");},true);
const onFirstAction=()=>{if(firstMs<0)firstMs=Math.round(performance.now()-start);};
window.addEventListener("pointerdown",onFirstAction,{once:true,passive:true});window.addEventListener("keydown",onFirstAction,{once:true,passive:true});
document.addEventListener("click",e=>{
 const link=e.target?.closest?.("a[href]");
 if(!link)return;
 event("game_open");
 if(game!=="hub")return;
 const dest=String(link.dataset?.id||"");
 if(!allowed.has(dest)||!link.closest(".feature-card,.mini-game"))return;
 signal("hub_card_"+dest.replaceAll("-","_"));
 flush(true);
},true);
// New Cat Bond acquisition cohort, without modifying past visit rows.
const shared={game,site,viewId,visitor,firstSeen,source,referrer,utmSource,utmMedium,utmCampaign,
 metricsVersion:isRpg?2:1,trackingVersion:isBond?11:undefined,previewMode,...(isRpg?{techVersion:1}:{})};
// Starbell critical events must survive failed acknowledgements. Store the
// exact payload/sequence, not regenerated counters; summary deduplicates retries.
const outboxKey="starbell-metrics-outbox-v2",durablePrefix="starbell-metrics-pending-v3:";
 const durableKey=item=>{try{const d=JSON.parse(item.body);return durablePrefix+d.viewId+":"+(d.kind==="visit"?"visit":d.seq);}catch{return "";}};
 function storeDurable(item){try{const k=durableKey(item);if(k)localStorage.setItem(k,JSON.stringify({body:item.body,at:item.at,attempts:item.attempts||0}));}catch{}}
 function removeDurable(item){try{const k=durableKey(item);if(k)localStorage.removeItem(k);}catch{}}
 function loadDurable(){try{const records=[];for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(!k?.startsWith(durablePrefix))continue;try{const r=JSON.parse(localStorage.getItem(k));if(r&&typeof r.body==="string"&&Date.now()-r.at<86400000)records.push(r);else records.push({expired:k});}catch{records.push({expired:k});}}for(const r of records.filter(r=>r.expired))localStorage.removeItem(r.expired);const valid=records.filter(r=>!r.expired).sort((a,b)=>a.at-b.at);for(const r of valid.slice(0,Math.max(0,valid.length-128)))removeDurable(r);return valid.slice(-128);}catch{return [];}}
let pending=[],retryTimer=null,retrying=false;const retryable=item=>!item.inFlight&&(item.attempts||0)<5&&Date.now()-item.at<86400000;
if(isRpg&&!disabled){try{const saved=JSON.parse(sessionStorage.getItem(outboxKey)||"[]");if(Array.isArray(saved))pending=saved.filter(x=>x&&typeof x.body==="string"&&Number(x.at)>Date.now()-86400000).slice(-128).map(({body,at,attempts})=>({body,at,attempts:Number(attempts)||0}));}catch{}}
if(isRpg&&!disabled){const seen=new Map(pending.map(x=>[durableKey(x),x]));for(const item of loadDurable()){const old=seen.get(durableKey(item));if(old)old.attempts=Math.max(old.attempts||0,Number(item.attempts)||0);else pending.push({...item,attempts:Number(item.attempts)||0});}for(const item of pending.filter(x=>!retryable(x))){removeDurable(item);signal("rpg_delivery_drop");}pending=pending.filter(retryable).slice(-128);}
 function persistPending(){try{sessionStorage.setItem(outboxKey,JSON.stringify(pending));}catch{}}
function removePending(item){removeDurable(item);pending=pending.filter(x=>x!==item);persistPending();}
function scheduleRetry(){if(retryTimer!==null||closed||disabled||!pending.some(retryable))return;retryTimer=setTimeout(()=>{retryTimer=null;retryPending();},60000);}
function transmit(item){item.attempts=(item.attempts||0)+1;storeDurable(item);persistPending();return fetch(collector,{method:"POST",headers:{"Content-Type":"text/plain"},mode:"cors",body:item.body,keepalive:true}).then(r=>{
 if(!r.ok){if(r.status>=400&&r.status<500&&r.status!==408&&r.status!==429)item.attempts=5;throw Error("HTTP "+r.status);}
 removePending(item);
}).catch(()=>{signal("rpg_delivery_retry");if(item.attempts>=5){signal("rpg_delivery_drop");removePending(item);}else{storeDurable(item);persistPending();}}).finally(()=>{delete item.inFlight;if(pending.some(retryable))scheduleRetry();});}
async function retryPending(){if(retrying||disabled||closed)return;retrying=true;try{for(const item of [...pending])if(retryable(item)){item.inFlight=true;await transmit(item);}}finally{retrying=false;if(pending.length)scheduleRetry();}}
function send(data){if(disabled)return;try{
 const body=JSON.stringify({...shared,...data}),blob=new Blob([body],{type:"text/plain;charset=UTF-8"});
 if(isRpg){
  const item={body,at:Date.now()};pending.push(item);storeDurable(item);if(pending.length>128){const old=pending.shift();removeDurable(old);signal("rpg_delivery_drop");}persistPending();
  // Keepalive can transmit during navigation while retaining an acknowledgement if the page survives.
  item.inFlight=true;transmit(item);return;
 }
 if((document.visibilityState==="hidden"||closed)&&navigator.sendBeacon?.(collector,blob))return;
 fetch(collector,{method:"POST",headers:{"Content-Type":"text/plain"},mode:"cors",body,keepalive:true}).catch(()=>{try{navigator.sendBeacon?.(collector,blob)}catch{}});
}catch{}}
if(isRpg&&!disabled&&pending.length)retryPending();
send({kind:"visit",hubClickVersion:game==="hub"?1:undefined});
function flush(force=false){if(closed||disabled)return;const now=performance.now();activeTick(now);const activeSeconds=Math.floor(activePending/1000);for(const [c,ms] of Object.entries(chapterMs)){const seconds=Math.floor(ms/1000);if(seconds>0){signalCounts["rpg_time_"+c]=(signalCounts["rpg_time_"+c]||0)+seconds;chapterMs[c]-=seconds*1000;}}for(const [s,ms] of Object.entries(sceneMs)){const seconds=Math.floor(ms/1000);if(seconds>0){signal("rpg_scene_time_"+s,seconds);sceneMs[s]-=seconds*1000;}}const deltaSec=Math.max(0,Math.round((now-lastClock)/1000)),dif={};
let changed=deltaSec>0||activeSeconds>0;for(const k of Object.keys(eventCounts)){dif[k]=eventCounts[k]-lastSent[k];if(dif[k])changed=true;}
const signals={};for(const [k,v] of Object.entries(signalCounts)){const delta=v-(lastSignals[k]||0);if(delta>0){signals[k]=delta;changed=true;}}
const hasAction=firstMs>=0&&!firstMsSent;
if(!changed&&!hasAction)return;
send({kind:"session",seq:flushSeq++,...(isRpg&&journeyId?{runId:journeyId,journeyVersion:1}:{}),seconds:deltaSec,activeSeconds,firstMs:hasAction?firstMs:-1,...dif,signals,levels:level,score,...(isRpg&&playing&&sceneKey?{rpgScene:sceneKey,rpgSceneDone:!!story?.completed?.has(story.scene),rpgCompleted:!!story?.completed?.has("epilogue:E-03")}: {})});
for(const k of Object.keys(eventCounts))lastSent[k]=eventCounts[k];for(const k of Object.keys(signals))lastSignals[k]=signalCounts[k];if(hasAction)firstMsSent=true;lastClock=now;activePending-=activeSeconds*1000;
}
document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="hidden"){flush();visible=false;}else{visible=true;lastClock=performance.now();activeSince=lastClock;lastActivity=-Infinity;if(isRpg&&pending.length)retryPending();}});
window.addEventListener("pagehide",()=>{
 if(isRpg&&playing){syncStory();if(battleStats&&!battleStats.left){signal("rpg_b_leave_"+battleStats.boss);battleStats.left=true;}if(puzzle&&!puzzle.done){signal("rpg_pleave_"+puzzle.key);puzzle=null;}}
 // The mini games are endless; leaving before game-over is abandonment, not a clear.
 if((game==="flip-dash"||game==="parcel-panic")&&window.__MWMiniActive){window.__MWMiniActive=false;event("run_abandoned",{reason:"exit"});}
 flush(true);closed=true;
});
window.addEventListener("pageshow",e=>{if(e.persisted){closed=false;lastClock=performance.now();activeSince=lastClock;visible=document.visibilityState==="visible";if(isRpg&&pending.length)retryPending();lastActivity=-Infinity;}});
 // Keep engaged sessions visible during long mobile play without per-click writes.
 if(!disabled)setInterval(()=>{if(!closed&&document.visibilityState==="visible"){activeTick();if(activePending>=1000||performance.now()-lastActivity<60000)flush()}},120000);
})();