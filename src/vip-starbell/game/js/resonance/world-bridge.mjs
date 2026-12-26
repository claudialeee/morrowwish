// Chat 3 physical-world adapter. Chat 4 owns the sole narrative mutation path.
import {campaign} from "./campaign.mjs?v=vip-letters-1";
import {validMirrorProof} from "./canon22-mirror.mjs";
import {spatialKind,validSpatialProof} from "./canon22-spatial.mjs?v=vip-p2-1";
import {validNeighborTrial} from "./canon22-neighbor-trial.mjs";
import {validSkyFlightProof,skyLaunch,skyLanding,skyPartsReady,skySurvey,skySurveyCache} from "./sky-flight.mjs?v=starbell-release-quality-r2-20261127";
import {getSlotRuntime} from "./slot-runtime.mjs?v=vip-letters-1";
import {layouts,puzzleSpecs,canonRestorationPrerequisites,retiredWorldOperations} from "./world-exploration.mjs?v=vip-letters-1";
import {applySideEvent} from "./side-adventures.mjs?v=vip-story-45";
import {applyDiscovery} from "./regional-discoveries.mjs?v=vip-story-14h";
import {libraryPoints,libraryInvitations,libraryBlocked,libraryPuzzle,catdexRecord} from "./library-mechanisms.mjs?v=vip-story-45";
const clone=x=>x===undefined?undefined:JSON.parse(JSON.stringify(x));
const fail=reason=>({ok:false,reason}),stages=["sendA","receiveB","sendB","receiveA"];
const scentTrail=Object.freeze([
 {point:[.31,.58],name:["林地 · 散落的药叶","Forest floor · Scattered herbs"],clue:["芽禾：就是港口送来的药材！湿苔上还有药箱拖过的痕迹，顺着香味往树冠走。","Fern: These are the herbs from Harbor! The crate left a trail on the moss; follow the scent toward the canopy."]},
 {point:[.42,.28],name:["树冠 · 会动的树根","Canopy · Moving roots"],clue:["树根缓缓移动，挂着药箱的布条。芽禾辨认出药香来自地下洞口，而不是药草园。","Roots slowly move with a strip of cloth from the medicine crate. Fern recognizes the scent coming from a cavern below, not the garden."]},
 {point:[.69,.53],name:["地下根洞 · 药箱与病根","Root cavern · Medicine and sick roots"],clue:["找到了药箱、病根和被堵塞的分水口。隐藏水渠通往药草园；先听榆川解释，再决定救援顺序。","Found the crate, sick roots and blocked junction. A hidden channel leads to the garden; hear Rowan before choosing the rescue order."]}
]);
const tideTrail=[
 {point:[.82,.45],name:["查看退潮刻痕","Inspect the ebb marks"],clue:["退潮刻痕指向码头尽头。沿东岸石径寻找露出的台阶。","The ebb marks point toward the end of the pier. Follow the eastern stone path to the exposed steps."]},
 {point:[.80,.682],name:["寻找干燥石阶","Find the dry steps"],clue:["潮水退去，旧日志匣的入口就在前方。","The water has receded. The entrance to the old logbook chest is just ahead."]}
];
const forgeParts=[
 {point:[.30,.78],name:["拾取旧灯架","Recover the old frame"],clue:["灯架刻着第一届灯火节的日期。","The frame bears the first lantern festival’s date."]},
 {point:[.35,.58],name:["拾取绢灯罩","Recover the silk shade"],clue:["绢面上还留着一对小猫的剪影。","Two kitten silhouettes still show on the silk."]},
 {point:[.44,.50],name:["找回星光灯芯","Recover the starlight wick"],clue:["小栗留下的灯芯，把一点光投成满墙星星。","Pip’s wick turns a spark into a wall of stars."]}
];
const forgeKey=i=>"forge:E-02:part:"+i;
const forgeNear=(w,p)=>{const q=w.positions.forge;return !!q&&Math.hypot(q.x-p[0],q.y-p[1])<.072;};
const tideKey=i=>"harbor:H-03:tide:"+i;
const tideNear=(w,p)=>{const q=w.positions.harbor;return !!q&&Math.hypot(q.x-p[0],q.y-p[1])<.072;};
const scentKey=i=>"forest:R-02:scent:"+i;
const scentAt=(w,i)=>{const p=w.positions.forest,q=scentTrail[i]?.point;return !!p&&!!q&&Math.hypot(p.x-q[0],p.y-q[1])<.072};
const atForest=(w,q)=>{const p=w.positions.forest;return !!p&&Math.hypot(p.x-q[0],p.y-q[1])<.072};
// Luna's six letters are optional post-ending scenes. They do not reopen the seal or reverse the ending.
const homeLetters={
 harbor:{point:[.131,.341],letter:["檐灯、栖蓝：是我松开了星铃的封印，镇上的猫才忘了回家的路。对不起。以后什么时候敲铃，你们说了算。", "Alder, Skye: I'm the one who loosened the Star Bell's seal. That's why the town's cats forgot their way home. I'm sorry. From now on, you decide when the bells ring."],reply:[["檐灯：先把阿婆门前的铃修好再说。一句对不起，可修不好铃。", "Alder: Mend Gran's doorbell first. A sorry alone won't fix a bell."],["栖蓝：镇上的路都通啦。下次我带大家去花园找你。", "Skye: The town's roads are all open again. Next time I'll bring everyone to the garden."]]},
 forest:{point:[.89,.20],letter:["芽禾、榆川：我以为后果我一个人扛得住。我错了。根桥要怎么长，以后我们一起商量。", "Fern, Rowan: I thought I could carry it all alone. I was wrong. From now on, we decide together how the root bridge grows."],reply:[["芽禾：下次去花园，我带些草药。别再一个人做决定了。", "Fern: I'll bring herbs to the garden next time. No more deciding alone."],["榆川：根桥又稳了。每个月我都去花园，讲讲林子里的新路。", "Rowan: The root bridge is steady again. Every month I'll come to the garden and tell you about the new paths."]]},
 forge:{point:[.88,.30],letter:["烬婆、小栗：我瞒着大家拉松了封印，影子才乱跑。我修过的每一处，都请你们亲眼看看。", "Ember, Pip: I loosened the seal behind everyone's backs, and that's why the shadows ran loose. Please check every spot I mended with your own eyes."],reply:[["烬婆：哼，先让我亲手敲一遍。……还有，那只提灯的猫，是小曦吧。欠了七年的那句，现在说：谢谢。", "Ember: Hmph. I'll tap every one myself first. …And the cat with the lamp was Sunny, wasn't it? Seven years late, but: thank you."],["小栗：我给花园做了新工具，试好了就送过去！", "Pip: I made new tools for the garden. I'll bring them once I've tried them out!"]]},
 sky:{point:[.89,.24],letter:["翎羽、远帆：云路乱了，是因为我拉松了封印。我总想替别人选路——这次我只修好航标，往哪儿飞，你们自己定。", "Wren, Finn: The sky routes went wrong because I loosened the seal. I kept wanting to choose other people's paths. This time I'll only mend the markers. Where you fly is up to you."],reply:[["翎羽：我会陪着他飞，但路线让他自己挑。", "Wren: I'll fly beside him, but he picks the route."],["远帆：下次我一个人送信，就送到花园！", "Finn: My next solo delivery is going to the garden!"]]},
 library:{point:[.89,.29],letter:["墨页、白笺：旧谱上那页是我撕的，小曦让我还回来。借阅簿上记着我拉松封印的那一行，请留着，别撕。", "Quill, Ivy: I tore that page from the old score. Sunny made me bring it back. The line in the ledger about how I loosened the seal, please keep it. Don't tear it out."],reply:[["墨页：旧谱补好了。借阅簿那一行，会一直留着。", "Quill: The score is whole again. That line in the ledger stays."],["白笺：借阅簿那一行我抄了一份，带去花园给你们。", "Ivy: I copied that ledger line. I'll bring it to the garden for you."]]},
 starfall:{point:[.92,.30],letter:["星芽、砾川：以前我只信星铃。现在我想帮六个地方的古铃一起调音，让每个地方都能自己回应。", "Nova, Flint: I used to trust only the Star Bell. Now I want to help tune the old bells in all six lands, so each place can answer for itself."],reply:[["星芽：每次调音，都要告诉邻居一声。", "Nova: Every time we tune, we tell the neighbours."],["砾川：我会带商队路过花园。到时见！", "Flint: I'll bring the caravan past the garden. See you there!"]]}
};
const homeVisitKey=(region,id)=>"postgame:visit:"+region+":"+id;
// Gran's letter (E-02). "space": the engine holds it (gran-needs-time) until another region's postgame step, so the harbor
// repair refuses before its puzzle opens. "help": the engine records it the moment the story ends, so the repair and its
// root-save reward never happen in the world; the 25 coins and 2 fish are paid once, on the next region entry, and only
// when the engine marked the grant (granGift).
// GRAN_PAID marks the reward paid on either path, so it is never given twice.
export const GRAN_PAID="postgame:letter-harbor:paid";
const paidGran=w=>({...w,interactions:{...(w.interactions||{}),[GRAN_PAID]:true}});
export function createWorldBridge(State,{resolveNarrative=()=>getSlotRuntime(State)}={}){
 let cachedRoot,cachedStory,cachedApi,cachedView;
 function view(){const api=resolveNarrative();if(!api?.view)throw Error("Canonical narrative host not mounted");const root=State.S;if(cachedRoot===root&&cachedStory===root.resonance&&cachedApi===api&&cachedView)return cachedView;cachedRoot=root;cachedStory=root.resonance;cachedApi=api;return cachedView=api.view();}
 const world=()=>{const w=clone(State.S.resonanceExploration)||{};return {location:w.location||null,positions:w.positions||{},interactions:w.interactions||{},pickups:w.pickups||{},cargo:null};};
 // Physical-only saves are independent. Narrative operations use Chat 4\'s pure physical patch callback in the shared atomic transaction.
 function physical(change,reward=null){
  const root=State.S,old=clone(root.resonanceExploration),coins=root.coins,fish=root.fish,next=change(world());if(!next)return fail("invalid-world-state");
  root.resonanceExploration=next;if(reward){root.coins=(root.coins||0)+(reward.coins||0);root.fish=(root.fish||0)+(reward.fish||0);}
  let r;try{r=State.save()}catch{r=fail("save-exception");}
  if(!r?.ok||State.S!==root){if(old===undefined)delete root.resonanceExploration;else root.resonanceExploration=old;root.coins=coins;root.fish=fish;cachedRoot=null;return fail(r?.reason||"slot-changed");}
  cachedRoot=null;return {...r,ok:true,reward};
 }
 // Only a letter the engine granted at the ending (granGift) is paid here; a released save that repaired the harbor was paid then.
 function granGift(story){return story.ending&&story.postgame?.includes("postgame:letter-harbor")&&resolveNarrative()?.snapshot?.()?.granGift===true&&!world().interactions[GRAN_PAID]?{coins:25,fish:2}:null;}
 function enter(region,arrival=null){
  const story=view();
  if(arrival!==null&&(!Array.isArray(arrival)||arrival.length!==2||arrival.some(n=>!Number.isFinite(n)||n<0||n>1)))return fail("invalid-position");
  const arrive=w=>({...w,location:region,...(arrival?{positions:{...w.positions,[region]:{x:arrival[0],y:arrival[1]}}}:{})});
  if(region==="finale"){if(!story.ring||story.current?.chapter!=="finale"&&!story.ending&&!story.completed?.includes("finale:B-03"))return fail("region-locked");return physical(arrive);}
  if(!campaign.regions.includes(region)||!story.regions.includes(region))return fail("region-locked");
  if(globalThis.window?.__STARBELL_DEVELOPER__&&story.current?.id==="prologue:P-05")return physical(arrive);
  const departure=region==="harbor"&&story.current?.id==="prologue:P-05"&&story.objective.includes("travel:harbor");
  if(!departure){const gift=granGift(story);return gift?physical(w=>paidGran(arrive(w)),gift):physical(arrive);}
  if(story.cursor<story.current.lines.length)return fail("departure-dialogue-pending");
  const api=resolveNarrative();
  return api.evidence({sceneId:story.current.id,operation:"travel:harbor",region,verified:true,token:api.capture()},
   prior=>({resonanceExploration:{...prior.resonanceExploration,location:region}}));
 }
 function position(region,x,y){if(world().location!==region||!(campaign.regions.includes(region)||region==="finale")||!Number.isFinite(x)||!Number.isFinite(y)||x<0||x>1||y<0||y>1)return fail("invalid-position");return physical(w=>({...w,positions:{...w.positions,[region]:{x,y}}}));}
 function patch(change,reward){return prior=>{const w=prior.resonanceExploration||{};return {resonanceExploration:change(clone(w)),coins:(prior.coins||0)+(reward.coins||0),fish:(prior.fish||0)+(reward.fish||0)};};}
 function tideStep(){
  const v=view(),w=world();
  if(v.current?.id!=="harbor:H-03"||w.location!=="harbor"||!v.objective.includes("explore:tide-logbook"))return null;
  const index=tideTrail.findIndex((_,i)=>!w.interactions[tideKey(i)]);
  return index<0?null:{...clone(tideTrail[index]),index,total:tideTrail.length};
 }
 function traceTide(index,token){
  const step=tideStep(),api=resolveNarrative();
  if(!step||step.index!==index||!token||!api.isCurrentAction(token)||!tideNear(world(),step.point))return fail("walk-to-tide");
  return physical(w=>({...w,interactions:{...w.interactions,[tideKey(index)]:true}}));
 }
 function scentStep(){
  const v=view(),w=world();
  if(v.current?.id!=="forest:R-02"||w.location!=="forest"||!v.objective.includes("explore:scent-trail"))return null;
  const index=scentTrail.findIndex((_,i)=>!w.interactions[scentKey(i)]);
  return index<0?null:{...clone(scentTrail[index]),index,total:scentTrail.length};
 }
 function traceScent(index,token){
  const step=scentStep(),w=world(),api=resolveNarrative();
  if(!step||step.index!==index||!token||!api.isCurrentAction(token)||!scentAt(w,index))return fail("walk-to-scent");
  if(index===scentTrail.length-1)return recordWorld("forest:R-02","explore:scent-trail",{sceneId:"forest:R-02",operation:"explore:scent-trail",region:"forest",verified:true,token});
  const r=physical(x=>({...x,interactions:{...x.interactions,[scentKey(index)]:true}}));
  return r.ok?{...r,pending:true}:r;
 }
 function homeQuest(region){
  const v=view(),w=world(),spec=homeLetters[region];
  if(!v.ending||w.location!==region||!spec)return null;
  const letter=campaign.side.find(q=>q.id==="postgame:letter-"+region),reunion=campaign.side.find(q=>q.id==="postgame:reunion-"+region);
  if(v.postgame.includes(reunion.id))return null;
  const actors=Object.values(campaign.cast).filter(n=>n.region===region).map((n,i)=>({id:n.id,reply:spec.reply[i],visited:!!w.interactions[homeVisitKey(region,n.id)]}));
  return {...clone(spec),letterText:clone(spec.letter),region,letter,reunion,actors,repaired:v.postgame.includes(letter.id),held:!!v.postgameHeld?.includes(letter.id)};
 }
 function finishHomeRepair(region,token,proof){
  const q=homeQuest(region),w=world(),pos=w.positions[region],api=resolveNarrative();
  if(q?.held)return fail("gran-needs-time");
  if(!q||q.repaired||!token||!api.isCurrentAction(token)||!pos||Math.hypot(pos.x-q.point[0],pos.y-q.point[1])>=.072)return fail("postgame-repair-unavailable");
  const operation="repair:"+region,goal=libraryPuzzle(operation,null)?.goal||puzzleSpecs[operation]?.goal;
  if(!proof?.adventureAction&&(region==="sky"?!validSkyFlightProof(operation,null,proof?.flightProof):!goal||!Array.isArray(proof?.values)||proof.values.length!==goal.length||!goal.every((n,i)=>proof.values[i]===n)))return fail("postgame-mechanism-incomplete");
  const reward={coins:25,fish:2},r=api.postgame({...q.letter,verified:true,token},patch(x=>region==="harbor"?paidGran(x):x,reward));cachedRoot=null;
  return r.ok?{...r,reward}:r;
 }
 function meetHomeResident(region,id,point,token){
  const q=homeQuest(region),w=world(),pos=w.positions[region],api=resolveNarrative();
  const canonicalPoint=layouts[region]?.castPoints[id];
  if(!q?.repaired||!q.actors.some(a=>a.id===id&&!a.visited)||!token||!api.isCurrentAction(token)||!pos||!canonicalPoint||!Array.isArray(point)||point[0]!==canonicalPoint[0]||point[1]!==canonicalPoint[1]||Math.hypot(pos.x-canonicalPoint[0],pos.y-canonicalPoint[1])>=.072)return fail("postgame-visit-unavailable");
  const change=x=>({...x,interactions:{...x.interactions,[homeVisitKey(region,id)]:true}});
  if(q.actors.some(a=>a.id!==id&&!a.visited))return physical(change);
  const reward={coins:40,fish:3},r=api.postgame({...q.reunion,verified:true,token},patch(change,reward));cachedRoot=null;return r.ok?{...r,reward}:r;
 }
 function forgeStep(){const v=view(),w=world();if(v.current?.id!=="forge:E-02"||w.location!=="forge"||!v.objective.includes("puzzle:safety-blueprint"))return null;const index=forgeParts.findIndex((_,i)=>!w.interactions[forgeKey(i)]);return index<0?null:{...clone(forgeParts[index]),index,total:forgeParts.length};}
 function collectForgePart(index,token){const step=forgeStep(),w=world(),api=resolveNarrative();if(!step||step.index!==index||!token||!api.isCurrentAction(token)||!forgeNear(w,step.point))return fail("walk-to-objective");return physical(x=>({...x,interactions:{...x.interactions,[forgeKey(index)]:true}}));}
 function autoReady(region,id,v=view()){const scenes={harbor:'harbor:H-05',forest:'forest:R-04',forge:'forge:E-04',sky:'sky:S-03',library:'library:M-02',starfall:'starfall:F-04'};return v.current?.id===scenes[region]&&v.objective.includes('melody:'+region)&&!v.objective.includes('repair:'+region)&&v.sanctuaries.includes(region)&&campaign.cast[id]?.region===region;}
 function forgeInvited(){const v=view(),w=world();return (v.current?.id==="forge:E-04"||v.completed.includes("forge:E-04"))?["jinpo","xiaomao"].filter(id=>(w.interactions["forge:E-04:invite:"+id]||autoReady("forge",id,v))):[];}
 function inviteForge(id,point,token){const api=resolveNarrative(),v=view(),w=world(),p={jinpo:[.35,.65],xiaomao:[.53,.50]}[id];if(!p||point[0]!==p[0]||point[1]!==p[1]||w.location!=="forge"||v.current?.id!=="forge:E-04"||!v.objective.includes("melody:forge")||!token||!api.isCurrentAction(token)||!forgeNear(w,p))return fail("npc-not-available");return physical(x=>({...x,interactions:{...x.interactions,["forge:E-04:invite:"+id]:true}}));}
 function recordWorld(sceneId,op,proof){
  if(retiredWorldOperations.has(op))return fail("retired-operation");
  const api=resolveNarrative(),v=view(),region=v.current?.chapter,w=world();
  if(v.current?.id!==sceneId||w.location!==region||!campaign.regions.includes(region)||!v.objective.includes(op)||proof?.sceneId!==sceneId||proof.operation!==op||proof.region!==region||proof.verified!==true)return fail("invalid-world-evidence");
  if(!/^(explore|puzzle|rescue|repair|melody):/.test(op))return fail("owned-by-other-module");
  if(w.interactions[sceneId+":"+op])return fail("already-completed");
  // New RPG interaction: physical arrival + explicit interaction, not synthetic puzzle answers.
  const direct=proof.adventureAction===true;if(v.current.orderedRequires&&v.objective[0]!==op)return fail("story-operation-order");if(["puzzle:joint-flight","puzzle:two-route-model"].includes(op)&&direct)return fail("mechanism-incomplete");const point=region==="sky"&&skyLaunch[op]||layouts[region]?.features[op],position=w.positions[region];if(direct&&(!point||!position||Math.hypot(position.x-point[0],position.y-point[1])>=.072||!api?.isCurrentAction(proof.token)))return fail("walk-to-objective");
  if(canonRestorationPrerequisites[op]&&(!direct||!v.completed.includes(canonRestorationPrerequisites[op])||(op==="repair:starfall"&&!w.interactions["starfall:F-04:puzzle:distributed-routing"])))return fail("mechanism-incomplete");
  if(op==="explore:flight-recorder"&&direct&&(sceneId!=="sky:S-02"||!v.completed.includes("sky:S-01")))return fail("incomplete-flight");
  if(op==="repair:sky"&&(sceneId!=="sky:S-03"||!direct||!validSkyFlightProof("puzzle:joint-flight",v.choice??null,w.interactions["sky:S-03:puzzle:joint-flight"])))return fail("incomplete-flight");
  if(op==="repair:library"&&(sceneId!=="library:M-02"||!direct||!validMirrorProof(catdexRecord(State.S)?.uid,w.interactions["library:M-02:puzzle:library-echo"])))return fail("library-record-unverified");
  if(op==="explore:letter-recipient"&&(!w.interactions["sky:S-03:puzzle:joint-flight"]||!position||Math.hypot(position.x-.67,position.y-.50)>=.072))return fail("walk-to-objective");
  if(region==="sky"&&skyLaunch[op]){if(!skyPartsReady(v))return fail("sky-parts-required");const p=w.positions.sky,q=skyLaunch[op];if(!p||Math.hypot(p.x-q[0],p.y-q[1])>=.072||(!direct&&!validSkyFlightProof(op,v.choice??null,proof.flightProof)))return fail("incomplete-flight");}
  if(op==="explore:tide-logbook"&&(!tideTrail.every((_,i)=>w.interactions[tideKey(i)])||!tideNear(w,[.87,.748])))return fail("incomplete-tide-trail");
  if(op==="explore:scent-trail"&&(!scentTrail.slice(0,-1).every((_,i)=>w.interactions[scentKey(i)])||!scentAt(w,scentTrail.length-1)))return fail("incomplete-scent-trail");
  if(spatialKind(op)&&(!point||!position||Math.hypot(position.x-point[0],position.y-point[1])>=.072||direct||!api.isCurrentAction(proof.token)||!validSpatialProof(op,proof.spatialProof)))return fail("spatial-proof-required");
  if(sceneId==="forest:R-03"&&!spatialKind(op)){
   if(!direct||!proof.token||!api.isCurrentAction(proof.token)||!point||!atForest(w,point))return fail("walk-to-rescue");
   if(op==="explore:water-marks"&&!w.interactions["forest:R-03:rescue:steady-channel"])return fail("rescue-partner-required");
   if(op==="rescue:trapped-cats"&&(!w.interactions["forest:R-03:explore:water-marks"]||v.objective.includes("battle:root-echo")))return fail("rescue-echo-blocking");
  }

  if(sceneId==="starfall:F-02"){
   const point=layouts.starfall.features[op],pos=w.positions.starfall;
   if(v.objective[0]!==op||!point||!pos||Math.hypot(pos.x-point[0],pos.y-point[1])>=.072)return fail("starfall-record-order");
   const spec=puzzleSpecs[op];if(!direct&&spec&&proof.starfallSequence?.join(",")!==spec.goal.join(","))return fail("starfall-record-order");
  }
  if(sceneId==="starfall:F-04"){
   const point=layouts.starfall.features[op],pos=w.positions.starfall;
   if(v.objective[0]!==op||!point||!pos||Math.hypot(pos.x-point[0],pos.y-point[1])>=.072)return fail("starfall-routing-order");
   const goal=puzzleSpecs[op]?.goal||(op==="melody:starfall"?[0,1,2]:null);
   if(!goal||(!direct&&proof.starfallSequence?.join(",")!==goal.join(",")))return fail("starfall-routing-order");
   if(op==="melody:starfall"){
    if(direct||!campaign.regions.filter(r=>r!=="starfall").every(r=>v.melodies.includes(r))||!validNeighborTrial(campaign.regions,proof.shortRing))return fail("short-reply-trial-incomplete");
    const ids=["xingya","lichuan"],p=proof.participants;
    if(!ids.every(id=>(w.interactions["starfall:F-04:invite:"+id]||autoReady("starfall",id,v)))||!Array.isArray(p)||p.length!==2||new Set(p).size!==2||!ids.every(id=>p.includes(id))||(!direct&&(proof.responses?.length!==3||!proof.responses.every((n,i)=>n.actor===p[i%2]&&n.reply===(goal[i]+1)%3))))return fail("local-response-required");
   }
  }
  if(region==="library"){
   if(libraryBlocked(op,v.objective,v))return fail("library-previous-station");
   const point=libraryPoints[op],pos=w.positions.library;
   if(!point||!pos||Math.hypot(pos.x-point[0],pos.y-point[1])>=.072)return fail("walk-to-objective");
   const record=catdexRecord(State.S),p=libraryPuzzle(op,record);
   if(op==="puzzle:library-echo"){if(direct||!validMirrorProof(record?.uid,proof.mirrorProof))return fail("library-record-unverified");}
   else if(op==="explore:routing-record"&&!direct){if(proof.libraryQuestion!==3||!Array.isArray(proof.librarySeen)||new Set(proof.librarySeen).size!==proof.librarySeen.length||proof.librarySeen.some(i=>![0,1,2].includes(i))||![0,1].every(i=>proof.librarySeen.includes(i)))return fail("library-record-unverified");}
   else if(!direct&&p&&(!proof.libraryValues||proof.libraryValues.join(",")!==p.goal.join(",")))return fail("library-record-unverified");
   if(op==="melody:library"&&(!["moye","baikan"].every(id=>(w.interactions["library:M-02:invite:"+id]||autoReady("library",id,v)))||v.objective.includes("repair:library")))return fail("local-response-required");
  }
  if(op==="puzzle:safety-blueprint"&&(!forgeParts.every((_,i)=>w.interactions[forgeKey(i)])||!forgeNear(w,[.35,.50])))return fail("incomplete-forge-parts");
  if(op==="melody:forge"&&(!["jinpo","xiaomao"].every(id=>(w.interactions["forge:E-04:invite:"+id]||autoReady("forge",id,v)))||!forgeNear(w,[.88,.30])))return fail("local-response-required");
  if(op==="melody:harbor"&&v.objective.includes("repair:harbor"))return fail("harbor-repair-first");
  if(op==="melody:harbor"&&!["qilan","jiedeng"].every(id=>(w.interactions["harbor:H-05:invite:"+id]||autoReady("harbor",id,v))))return fail("local-response-required");
  if(op==="melody:forest"&&!["yahe","yuchuan"].every(id=>(w.interactions["forest:R-04:invite:"+id]||autoReady("forest",id,v))))return fail("local-response-required");
  if(op==="melody:sky"&&!["lingyu","yuanfan"].every(id=>(w.interactions["sky:S-03:invite:"+id]||autoReady("sky",id,v))))return fail("local-response-required");
  if(op.startsWith("melody:")){const ids=Object.values(campaign.cast).filter(n=>n.region===region).map(n=>n.id);if(!ids.every(id=>proof.participants?.includes(id))||(!direct&&(proof.responses?.length!==3||!ids.every(id=>proof.responses.some(r=>r.actor===id)))))return fail("local-response-required");}
  const reward=op.startsWith("melody:")?{coins:35,fish:3}:op.startsWith("repair:")?{coins:25,fish:1}:op.startsWith("explore:")?{coins:8,fish:1}:{coins:12,fish:1};if(op==="puzzle:joint-flight"&&proof.flightProof?.flightVersion===2){const n=Math.min(4,new Set(proof.flightProof.feathers||[]).size);const stops=Math.min(2,proof.flightProof.stops?.length||0);reward.coins+=n*3+stops*6;reward.fish+=Number(n>=3)+stops;}
  if(op==="puzzle:moonleaf-crossing"&&proof.spatialProof?.discoveries?.includes("garden-view")){reward.coins+=8;reward.fish+=1;}
 if(op==="puzzle:star-steps"&&proof.spatialProof?.discoveries?.includes("starlight-6")){reward.coins+=6;reward.fish+=1;}
 if(typeof api?.evidence!=="function"||!proof.token)return fail("canonical-host-unavailable");
  const r=api.evidence({sceneId,operation:op,region,verified:true,token:proof.token},patch(x=>({...x,positions:region==="sky"&&skyLanding[op]&&!(direct&&op==="explore:flight-recorder")?{...x.positions,sky:{x:skyLanding[op][0],y:skyLanding[op][1]}}:x.positions,interactions:{...x.interactions,[sceneId+":"+op]:spatialKind(op)?proof.spatialProof:op==="puzzle:library-echo"?{trace:[...proof.mirrorProof.trace],choice:proof.mirrorProof.choice}:op==="explore:routing-record"?(direct?{read:true}:{question:proof.libraryQuestion,seen:[...proof.librarySeen]}):op==="melody:starfall"?proof.shortRing:region==="sky"&&proof.flightProof?proof.flightProof:true}}),reward));cachedRoot=null;return r.ok?{...r,reward}:r;
 }
 function harborInvited(){const v=view(),w=world();return v.current?.id==="harbor:H-05"?["qilan","jiedeng"].filter(id=>w.interactions["harbor:H-05:invite:"+id]||autoReady("harbor",id,v)):[];}
 function inviteHarbor(id,point,token){const api=resolveNarrative(),v=view(),w=world(),expected={qilan:[.16,.60],jiedeng:[.195,.50]}[id];if(!expected||point[0]!==expected[0]||point[1]!==expected[1]||w.location!=="harbor"||v.current?.id!=="harbor:H-05"||v.objective.includes("repair:harbor")||!v.objective.includes("melody:harbor")||!token||!api.isCurrentAction(token)||!tideNear(w,expected))return fail("npc-not-available");return physical(x=>({...x,interactions:{...x.interactions,["harbor:H-05:invite:"+id]:true}}));}
 function forestInvited(){const v=view(),w=world();return v.current?.id==="forest:R-04"||v.completed.includes("forest:R-04")?["yahe","yuchuan"].filter(id=>(w.interactions["forest:R-04:invite:"+id]||autoReady("forest",id,v))):[];}
 function inviteForest(id,point,token){const api=resolveNarrative(),v=view(),w=world(),expected={yahe:[.30,.43],yuchuan:[.64,.53]}[id];if(!expected||point[0]!==expected[0]||point[1]!==expected[1]||w.location!=="forest"||v.current?.id!=="forest:R-04"||v.objective.includes("repair:forest")||!v.objective.includes("melody:forest")||!token||!api.isCurrentAction(token)||!atForest(w,expected))return fail("npc-not-available");return physical(x=>({...x,interactions:{...x.interactions,["forest:R-04:invite:"+id]:true}}));}
 function starfallInvited(){const v=view(),w=world();return v.current?.id==="starfall:F-04"?["xingya","lichuan"].filter(id=>(w.interactions["starfall:F-04:invite:"+id]||autoReady("starfall",id,v))):[];}
 function inviteStarfall(id,point,token){const v=view(),w=world(),api=resolveNarrative(),expected=layouts.starfall.castPoints[id],p=w.positions.starfall;if(!expected||!p||w.location!=="starfall"||v.current?.id!=="starfall:F-04"||v.objective.includes("repair:starfall")||!v.objective.includes("melody:starfall")||!token||!api.isCurrentAction(token)||Math.hypot(p.x-expected[0],p.y-expected[1])>=.072)return fail("npc-not-available");return physical(x=>({...x,interactions:{...x.interactions,["starfall:F-04:invite:"+id]:true}}));}
 function skyInvited(){const v=view(),w=world();return v.current?.id==="sky:S-03"||v.completed.includes("sky:S-03")?["lingyu","yuanfan"].filter(id=>(w.interactions["sky:S-03:invite:"+id]||autoReady("sky",id,v))):[];}
 function inviteSky(id,point,token){const api=resolveNarrative(),v=view(),w=world(),p=w.positions.sky,q={lingyu:[.10,.70],yuanfan:[.18,.55]}[id];if(!q||point[0]!==q[0]||point[1]!==q[1]||w.location!=="sky"||v.current?.id!=="sky:S-03"||v.objective.includes("repair:sky")||!v.objective.includes("melody:sky")||!token||!api.isCurrentAction(token)||!p||Math.hypot(p.x-q[0],p.y-q[1])>=.072)return fail("npc-not-available");return physical(x=>({...x,interactions:{...x.interactions,["sky:S-03:invite:"+id]:true}}));}
 function libraryInvited(){const v=view(),w=world();return v.current?.id==="library:M-02"||v.completed.includes("library:M-02")?Object.keys(libraryInvitations).filter(id=>(w.interactions["library:M-02:invite:"+id]||autoReady("library",id,v))):[];}
 function inviteLibrary(id,point,token){const api=resolveNarrative(),v=view(),w=world(),expected=libraryInvitations[id],p=w.positions.library;if(!expected||!p||Math.hypot(p.x-expected[0],p.y-expected[1])>=.072||point.join(",")!==expected.join(",")||w.location!=="library"||v.current?.id!=="library:M-02"||libraryBlocked("melody:library",v.objective,v)||v.objective.includes("repair:library")||!v.objective.includes("melody:library")||!token||!api.isCurrentAction(token))return fail("npc-not-available");return physical(x=>({...x,interactions:{...x.interactions,["library:M-02:invite:"+id]:true}}));}
 function cargoSpec(a,b){return null;}
 function pickupCargo(option){const w=world(),s=option&&cargoSpec(option.a,option.b);if(w.cargo)return fail("cargo-busy");const path=s&&layouts[s.actor]?.paths,p=s&&w.positions[s.actor],point=(!s?null:s.actor==="forge"?[[.35,.76],[.79,.364]][s.from]:path?.[s.from===0?1:path.length-2]);if(!point||!p||Math.hypot(p.x-point[0],p.y-point[1])>=.072)return fail("walk-to-cargo");if(!s||w.location!==s.actor||!["a","b","stage","actor","action","from","to"].every(k=>option[k]===s[k]))return fail("invalid-cargo");return physical(x=>({...x,cargo:s}));}
 function exchange(a,b,proof){const api=resolveNarrative(),s=cargoSpec(a,b),w=world();if(!s||!w.cargo||w.location!==s.actor||proof?.region!==s.actor||proof.stage!==s.stage||proof.action!==s.action||proof.verified!==true||!["a","b","stage","actor","action","from","to"].every(k=>w.cargo[k]===s[k]))return fail("exchange-evidence-missing");
  const path=layouts[s.actor].paths,point=(!s?null:s.actor==="forge"?[[.35,.76],[.79,.364]][s.to]:path[s.to===0?1:path.length-2]),p=w.positions[s.actor];if(!p||Math.hypot(p.x-point[0],p.y-point[1])>=.072)return fail("walk-to-recipient");
  if(typeof api?.exchange!=="function"||!proof.token)return fail("canonical-exchange-unavailable");
  const reward={coins:10,fish:1},r=api.exchange({a,b,stage:s.stage,actor:s.actor,action:s.action,verified:true,token:proof.token},patch(x=>({...x,cargo:null}),reward));cachedRoot=null;return r.ok?{...r,reward}:r;
 }
 function surveyStatus(){const v=view(),w=world();if(w.location!=="sky"||!v.completed.includes("sky:S-05"))return null;const remote=!!w.interactions["sky:survey-island"],operation=remote?"survey:return":"survey:outbound";return {remote,operation,...clone(skySurvey[operation]),cache:!w.pickups["sky:survey-cache"]};}
 function finishSurvey(operation,proof,token){const s=surveyStatus(),w=world(),p=w.positions.sky,api=resolveNarrative();if(!s||s.operation!==operation||!token||!api.isCurrentAction(token)||!p||Math.hypot(p.x-s.from[0],p.y-s.from[1])>=.072||(!proof?.adventureAction&&!validSkyFlightProof(operation,null,proof))||!s.remote&&w.cargo?.actor==="sky")return fail("incomplete-flight");return physical(x=>({...x,positions:{...x.positions,sky:{x:s.to[0],y:s.to[1]}},interactions:{...x.interactions,["sky:survey-island"]:!s.remote}}));}
 function finishSideEvent(region,trace){const result=applySideEvent(region,world(),view(),trace);if(!result.ok)return result;const reward={coins:25,fish:2},saved=physical(()=>result.next,reward);return saved.ok?{ok:true,message:result.message,souvenir:result.souvenir,reward}:saved;}
 function discover(region,id){const result=applyDiscovery(region,id,world(),view());if(!result.ok||result.decoy)return result;const saved=physical(()=>result.next,result.reward||undefined);return saved.ok?{ok:true,message:result.message,souvenir:result.souvenir,reward:result.reward,perk:result.perk}:saved;}
 function pickupReward(region,id){const w=world();if(region==="sky"&&id==="survey-cache"){const s=surveyStatus(),p=w.positions.sky;if(!s?.remote||!s.cache||!p||Math.hypot(p.x-skySurveyCache[0],p.y-skySurveyCache[1])>=.072)return fail("walk-to-cache");return physical(x=>({...x,pickups:{...x.pickups,"sky:survey-cache":true}}),{coins:45,fish:4});}if(w.location!==region||w.pickups[region+":"+id])return fail("already-collected");const secret=region==="starfall"&&id==="starfall-hidden-record";if(secret){const p=w.positions.starfall;if(!view().completed.includes("starfall:F-02")||!p||Math.hypot(p.x-.41,p.y-.58)>=.072)return fail("walk-to-cache");}else {if(!/^cache-[12]$/.test(id))return fail("invalid-cache");const path=layouts[region]?.paths,p=w.positions[region],pair=region==="forge"?(id==="cache-1"?[[.225,.81],[.225,.81]]:[[.35,.705],[.35,.705]]):id==="cache-1"?path?.slice(0,2):path?.slice(-3,-1);if(!p||!pair||pair.length!==2||Math.hypot(p.x-(pair[0][0]+pair[1][0])/2,p.y-(pair[0][1]+pair[1][1])/2)>=.072)return fail("walk-to-cache");}return physical(x=>({...x,pickups:{...x.pickups,[region+":"+id]:true}}),secret?{coins:30,fish:2}:id==="cache-1"?{coins:14,fish:1}:{coins:22,fish:2});}
 return Object.freeze({view,world,enter,position,discover,finishSideEvent,recordWorld,surveyStatus,finishSurvey,exchange,pickupCargo,pickupReward,cargoSpec,harborInvited,inviteHarbor,forestInvited,inviteForest,forgeStep,collectForgePart,forgeInvited,inviteForge,skyInvited,inviteSky,libraryInvited,inviteLibrary,starfallInvited,inviteStarfall,libraryRecord:()=>catdexRecord(State.S),tideStep,traceTide,scentStep,traceScent,homeQuest,finishHomeRepair,meetHomeResident,capture:()=>resolveNarrative().capture(),slotIdentity:()=>State.S,isSlot:owner=>State.S===owner});
}
