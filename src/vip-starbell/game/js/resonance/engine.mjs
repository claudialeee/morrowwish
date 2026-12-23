import {gardenTrustReady,gardenTrustEligible} from "./garden-trust.mjs";
// Slot-local story core. No DOM, storage, map or combat ownership.
// Earlier choices come back later: [scene, line, earlier scene, choice, text]. Same speaker and line count, so cursors stay valid.
export const CHOICE_ECHOES=[
 ["finale:B-01",7,"library:M-04","anger",{zh:"一开始是。你在书库冲我发火，我才发现，早就不是了。……刚才你连小栗都忘了。",en:"At first, yes. When you snapped at me in the library, I realised it hasn't been about that for a long time. …Just now, you forgot Pip."}],
 ["finale:B-01",7,"library:M-04","distance",{zh:"一开始是。你在书库一个人想事情，我在门口站了很久。早就不是了。……刚才你连小栗都忘了。",en:"At first, yes. While you sat alone in the library, I stood by the door for ages. It hasn't been about that for a long time. …Just now, you forgot Pip."}],
 ["finale:B-01",7,"library:M-04","understand",{zh:"一开始是。你在书库谢我的时候，我差点全说了。早就不是了。……刚才你连小栗都忘了。",en:"At first, yes. When you thanked me in the library, I nearly told you everything. It hasn't been about that for a long time. …Just now, you forgot Pip."}],
 ["finale:B-02",2,"finale:B-01","stop",{zh:"那我们就再认识一次呀。这回你停下来了，就听我说完：你叫暮铃，总给我多留一罐。",en:"Then we'll meet all over again. You stopped this time, so hear the rest: you're Luna, and you always save me an extra can."}],
 ["finale:B-02",2,"finale:B-01","challenge",{zh:"那我就再选你一次。这回是我自己选的。你叫暮铃，总给我多留一罐。",en:"Then I'll choose you again. My own choice, this time. You're Luna, and you always save me an extra can."}],
 ["finale:B-04",3,"library:M-03","hurt",{zh:"对不起。在书库你问我为什么装作不认识你——我怕你想起来，又一个人走。这次，你来摇，我来答。可以吗？",en:"I'm sorry. In the library you asked why I pretended not to know you. I was scared you'd remember and leave alone again. This time you ring, and I'll answer. Is that okay?"}],
 ["finale:B-04",3,"library:M-03","space",{zh:"对不起。在书库你想一个人待会儿，我只敢在附近等，不敢把话说完。这次，你来摇，我来答。可以吗？",en:"I'm sorry. In the library you needed a moment, and I only waited nearby instead of telling you everything. This time you ring, and I'll answer. Is that okay?"}]
];
// Story beats: an earlier choice, or how well a region's guardian duel went, changes what happens in a later scene.
// [scene, key, when(choices, guardianBells), {lineIndex: {text, narration?}}]. Same index, same speaker id, same line count,
// so cursors and line gates stay valid. narration:true shows the line as narration (no portrait, scene title as the name):
// it is used where Luna is not there. guardianBells[region] is the best bells of that region's own guardian duel
// (root save S.vipDuels.bells["guardian:"+region], passed in by slot-runtime); missing means 0, which keeps the default text.
// Later beats win over earlier ones on the same line.
const T=(zh,en,narration)=>narration?{text:{zh,en},narration:true}:{text:{zh,en}};
const keptLibraryCamp=c=>!["distance","anger"].includes(c["library:M-04"]);
export const STORY_BEATS=[
 // S-02: whoever led the flight, Finn lands saying so (S-03 line 0; line 3 is Wren's answer in view()).
 ["sky:S-03","sky:S-02:lead",c=>c["sky:S-02"]==="lead",{0:T("落地啦！我挑的风，没错吧？沿石路往月门走。古铃旁边还有团回响挡着。","We landed! Told you I know this wind. Follow the stone path to the moon gate. There's an echo blocking the bell.")}],
 ["sky:S-03","sky:S-02:train",c=>c["sky:S-02"]==="train",{0:T("落地啦！……好吧，跟着姐飞是稳。沿石路往月门走。古铃旁边还有团回响挡着。","We landed! …Fine, Sis's way was steady. Follow the stone path to the moon gate. There's an echo blocking the bell.")}],
 // S-04: the can they shared on the clouds comes back at the Starfall camp (only when Luna is at camp and nothing else is said).
 ["starfall:F-03","sky:S-04:joke",c=>c["sky:S-04"]==="joke"&&keptLibraryCamp(c),{2:T("等了七个冬天。……等你回家吃罐头。这回，可不许你两罐都吃了。","Seven winters of it. …Waiting for you to come home and eat with me. And no, you don't get both cans.")}],
 ["starfall:F-03","sky:S-04:company",c=>c["sky:S-04"]==="company"&&keptLibraryCamp(c),{2:T("等了七个冬天。……在云上你陪我吃了一罐，我才敢信，你是真的回来了。","Seven winters of it. …Up on the clouds you sat and ate with me, and only then did I dare believe you were really back.")}],
 ["starfall:F-03","sky:S-04:search",c=>c["sky:S-04"]==="search"&&keptLibraryCamp(c),{2:T("等了七个冬天。……你说要帮我找那位朋友。不用找了，就在这儿。","Seven winters of it. …You said you'd help me find that friend. No need to look. You're right here.")}],
 // M-04 "think it over alone": Luna walks off before the camp scene. "I'll keep watch" becomes her empty bedroll and the can.
 ["starfall:F-03","library:M-04:distance",c=>c["library:M-04"]==="distance",{
  0:T("……你先睡。我出去走走，一个人想一想。","…You sleep first. I'm going for a walk. I need to think on my own."),
  1:T("（你醒来的时候，篝火快灭了。）……暮铃？","(When you wake, the fire has nearly gone out.) …Luna?"),
  2:T("她的铺盖空着，叠得整整齐齐。旁边放着一罐罐头，没开过。","Her bedroll is empty and neatly folded. Beside it sits a can, unopened.",true),
  3:T("在书库，是我说要自己想一想。……原来你也一直一个人在想。","In the library, I was the one who needed to think alone. …And you've been thinking alone the whole time."),
  4:T("天快亮时，她回来了。什么也没说，只是把那罐罐头往你这边推了推。","Just before dawn she comes back. She says nothing, only nudges the can toward you.",true)}],
 ["starfall:F-05","library:M-04:distance",c=>c["library:M-04"]==="distance",{4:T("暮铃？……又走了。这回连罐头都没留，只剩下她的笔记。","Luna? …Gone again. This time she didn't even leave the can. Only her notes.")}],
 // M-04 "why didn't you tell me sooner?": the camp scene starts apart and becomes the apology.
 ["starfall:F-03","library:M-04:anger",c=>c["library:M-04"]==="anger",{
  0:T("……你睡吧，我守着。你要是不想看见我，我就坐远一点。","…Get some sleep. I'll keep watch. If you'd rather not see me, I'll sit further off."),
  1:T("……在书库，我不该冲你发火。","…I shouldn't have snapped at you in the library."),
  2:T("你该发火的。我等了七个冬天，等你回家吃罐头，却一直没跟你说实话。","You had every right. Seven winters I waited for you to come home and eat with me, and I never once told you the truth.")}],
 ["starfall:F-05","library:M-04:anger",c=>c["library:M-04"]==="anger",{4:T("暮铃？……她去哪儿了？昨晚我才跟她道了歉……只剩下她的笔记。","Luna? …Where did she go? I only said sorry to her last night… Only her notes are left.")}],
 // B-01: how Sunny stopped Luna comes back in the last promise (B-04 line 4).
 ["finale:B-04","finale:B-01:stop",c=>c["finale:B-01"]==="stop",{4:T("当然可以。你肯停下来听我说完，以后我也停下来听你。谁都不替谁选。","Of course. You stopped and heard me out, so I'll always stop and hear you. Neither of us chooses for the other.")}],
 ["finale:B-04","finale:B-01:challenge",c=>c["finale:B-01"]==="challenge",{4:T("当然可以。那一仗是我自己选的。以后的路，我们一起选。","Of course. I chose that fight myself. Whatever comes next, we choose together.")}],
 // Three bells against a region's guardian: Sunny holds on to that region's cat a little longer when memories start to go.
 ["starfall:F-02","bells:forest",(c,b)=>b.forest>=3,{
  1:T("我们去叫醒它！……对了，芽禾，转转还好吗？有那么一下，我差点想不起你的名字。","Let's wake it! …Oh, Fern, how's Twirly? For a second there, I almost lost your name."),
  2:T("可你没忘呀！你在林子里敲的那三声铃，我到现在都记得。","But you didn't! I still remember those three rings you struck in the woods."),
  3:T("嗯。有些名字在变淡……可你的，我抓住了。","Mm. Some names are fading… but I held on to yours.")}],
 ["starfall:F-04","bells:harbor",(c,b)=>b.harbor>=3,{1:T("听！风铃镇也在回——是旧铃房那口！那天你敲得那么准，我闭着眼都认得。这回不用说「大概」。","Listen! Windchime's answering too — the old bell house! You rang it so true that day, I'd know it with my eyes shut. No \"probably\" this time.")}],
 ["starfall:F-04","bells:library",(c,b)=>b.library>=3,{2:T("这一声我记下了——日期写今天。旁边我还写上了你的名字，谁也别想忘。","I've recorded that one. Dated today. And I've written your name beside it, so nobody forgets.")}],
 ["starfall:F-05","bells:forge",(c,b)=>b.forge>=3,{
  0:T("咦，这盏歪耳灯……是小栗送的。可他长什么样，我怎么想不起来了……","Huh, this crooked-ear lantern… Pip gave it to me. So why can't I picture his face…"),
  1:T("……你还记得名字，就好。噬忆兽在吃你这一路的记忆了。","…You still have his name. That's something. The Devourer is eating the memories from this journey."),
  2:T("名字记得就好！在藏灯室你敲得那么准，我就知道你忘不掉我。灯暗了，就摸摸它的歪耳朵。","If you've got my name, that's enough! You rang so true in the vault, I knew you wouldn't lose me. When the light dims, touch its crooked ear.")}]
];
// With the forge's three bells Sunny kept Pip's name (F-05), so B-01 line 7 (default or echo) says the face went, not Pip.
const PIP_FORGOTTEN=[["刚才你连小栗都忘了。","刚才你连小栗的样子都想不起来了。"],["Just now, you forgot Pip.","Just now, you couldn't even picture Pip's face."]];
// E-02 changes the postgame: "help" mends Gran's doorbell with Luna, so the harbor letter is already there when the story ends;
// "space" holds it until one other region (or the ruins) has been revisited after the story; "listen" leaves it as before.
export const GRAN_LETTER="postgame:letter-harbor";
const granLetterHeld=s=>s.choices["epilogue:E-02"]==="space"&&!s.postgame.includes(GRAN_LETTER)&&!s.postgame.some(id=>!id.endsWith("-harbor"));
export function makeEngine(data,initial){
 const copy=x=>JSON.parse(JSON.stringify(x)), add=(a,x)=>{if(!a.includes(x))a.push(x)};
 const restorationWins={"battle:chime-beast":["harbor","harbor:H-05","harbor:H-04"],"battle:root-guardian":["forest","forest:R-04","forest:R-04"],"battle:shadow-beast":["forge","forge:E-04","forge:E-03"],"battle:gale-guardian":["sky","sky:S-03","sky:S-03"],"battle:mirror-guardian":["library","library:M-02","library:M-02"],"battle:star-guardian":["starfall","starfall:F-04","starfall:F-04"]};
 const restoreFromVictory=(s,operation,sceneId)=>{if(data.storyRevision!==3)return;const rule=restorationWins[operation];if(!rule||rule[2]!==sceneId)return;const [region,destination]=rule,e=s.evidence[destination]||=[];for(const op of ["repair:"+region,"melody:"+region])add(e,op);add(s.sanctuaries,region);add(s.melodies,region);};
 const index=Object.fromEntries(data.scenes.map((x,i)=>[x.id,i])), byId=Object.fromEntries(data.scenes.map(x=>[x.id,x]));
 const fresh=()=>({schema:1,scene:data.scenes[0].id,completed:[],evidence:{},choices:{},trust:Object.fromEntries(Object.keys(data.cast).map(k=>[k,0])),links:Object.fromEntries(data.links.map(([a,b])=>[a+":"+b,[]])),sanctuaries:[],melodies:[],support:[],returned:[],postgame:[],ambientDone:[],gardenTrustVersion:1,gardenInvited:[],gardenSecrets:[],cursor:0,revision:0});
 let s=initial==null?fresh():copy(initial);
 // Reset only legacy opening dialogue cursors; all other save fields are preserved.
 if(data.openingPresentationVersion===2&&s.openingPresentationVersion!==2){if(s.scene?.startsWith("prologue:"))s.cursor=0;s.openingPresentationVersion=2;}
 if(data.fullCampaignPresentationVersion===2&&s.fullCampaignPresentationVersion!==2){
  if(!s.scene?.startsWith("prologue:")&&!s.scene?.startsWith("harbor:")&&!s.scene?.startsWith("forest:")&&s.completed?.length<data.scenes.length)s.cursor=0;
  if(s.completed?.length===data.scenes.length)s.cursor=byId[s.scene]?.lines.length??s.cursor;
  for(const [from,to] of [["sky:S-03","sky:S-02"],["library:M-05","library:M-01"],["starfall:F-04","starfall:F-01"]])if(s.choices?.[from]&&!s.choices[to])s.choices[to]=s.choices[from];
  // Older saves may already have finished S-02 before the flight choice moved there.
  if(s.completed?.includes("sky:S-02")&&!s.choices["sky:S-02"])s.choices["sky:S-02"]="train";
  s.fullCampaignPresentationVersion=2;
 }
 // A completed legacy rescue remains completed; a partially played rescue restarts only R-03.
 if(byId["forest:R-03"]?.requires.includes("battle:root-echo")&&s.evidence?.["forest:R-03"]?.includes("puzzle:paired-water-gates")){
  const old=s.evidence["forest:R-03"];
  s.evidence["forest:R-03"]=old.filter(op=>op!=="puzzle:paired-water-gates");
  if(s.completed.includes("forest:R-03"))s.evidence["forest:R-03"]=[...byId["forest:R-03"].requires];
  else if(s.scene==="forest:R-03")s.cursor=0;
 }
 // E-01 no longer requires a regional revisit or cinematic. Preserve all existing completion evidence.
 if(s.scene==="epilogue:E-01")s.cursor=0;
 if(data.runtimeRevision&&s.runtimeRevision!==data.runtimeRevision){if(["harbor:H-01","harbor:H-02","harbor:H-03","harbor:H-04","harbor:H-05","forest:R-01","forest:R-02","forest:R-03","forest:R-04","forge:E-01","forge:E-02","forge:E-03","forge:E-04","starfall:F-01","starfall:F-03","starfall:F-04","finale:B-01","finale:B-02","finale:B-03"].includes(s.scene)&&s.completed.length<data.scenes.length)s.cursor=0;s.runtimeRevision=data.runtimeRevision;}
 if(data.storyRevision===3&&s.storyRevision!==3){if(s.completed.length<data.scenes.length)s.cursor=0;else s.cursor=byId[s.scene].lines.length;for(const [op,[region,dest,source]] of Object.entries(restorationWins))if(s.evidence[source]?.includes(op))restoreFromVictory(s,op,source);s.storyRevision=3;}
 // Move only previously earned operation evidence. Older partial playtest slots
 // replay the newly ordered scene rather than receiving a fabricated restoration.
 if(data.eventTimingRevision===1&&s.eventTimingRevision!==1){
  for(const [early,late,region] of [["sky:S-03","sky:S-05","sky"],["library:M-02","library:M-05","library"]]){
   const needed=["repair:"+region,"melody:"+region],old=s.evidence[late]||[];
   for(const op of needed)if(old.includes(op)){s.evidence[early]||=[];add(s.evidence[early],op);}
   if(index[s.scene]>index[early]&&index[s.scene]<=index[late]&&!needed.every(op=>s.evidence[early]?.includes(op))){
    s.completed=s.completed.slice(0,index[early]);s.scene=early;s.cursor=0;
   }else if(s.scene===early||s.scene===late)s.cursor=0;
  }
  delete s.choices["library:M-01"];s.eventTimingRevision=1;
 }
 if(data.regionalBossRevision===1&&s.regionalBossRevision!==1){
  const op={"library:M-02":"battle:mirror-guardian","starfall:F-04":"battle:star-guardian"}[s.scene];
  if(op&&!s.completed.includes(s.scene)&&!s.evidence[s.scene]?.includes(op))s.cursor=0;
  s.regionalBossRevision=1;
 }
 if(data.narrativeRevision>=4&&(s.narrativeRevision|0)<4){if(s.completed.length<data.scenes.length&&["library","starfall","finale"].includes(byId[s.scene]?.chapter))s.cursor=0;if(s.scene==="harbor:H-02")s.cursor=0;s.narrativeRevision=4;}
 // VIP narrative v5: scenes whose line count changed replay from line 0; an ended save stays ended.
 if(data.narrativeRevision>=5&&(s.narrativeRevision|0)<5){if(s.completed.length>=data.scenes.length)s.cursor=byId[s.scene]?.lines.length??s.cursor;else if((data.narrativeRevisedScenes||[]).includes(s.scene))s.cursor=0;s.narrativeRevision=5;}
 if(s.finaleMemoryRevealRevision!==1){if(["finale:B-03","finale:B-04"].includes(s.scene)&&s.completed.length<data.scenes.length)s.cursor=0;s.finaleMemoryRevealRevision=1;}
 // Scene trims (harbor:H-01 7->5 lines) must not strand an old save past the end of a scene.
 if(byId[s.scene]&&Number.isInteger(s.cursor)&&s.cursor>byId[s.scene].lines.length&&s.completed.length<data.scenes.length)s.cursor=0;
 if(s.scene==="sky:S-04"&&!s.choices[s.scene]&&s.cursor>byId[s.scene].choiceAt)s.cursor=byId[s.scene].choiceAt;
 if(typeof s.openingMet!=="boolean")s.openingMet=false;if(!s.ambientDone)s.ambientDone=[];if(!s.ruins)s.ruins={clears:s.postgame.includes("postgame:ruins")?1:0,duoClears:0,attempts:[]};
 // Older slots already earned +1 from these exact one-time interactions.
 if(s.gardenTrustVersion!==1){for(const a of data.ambient)if(s.ambientDone.includes(a.id))s.trust[a.npc]=(s.trust[a.npc]||0)+1;s.gardenTrustVersion=1;}
 s.gardenInvited=Array.isArray(s.gardenInvited)?s.gardenInvited:[];
 s.gardenSecrets=Array.isArray(s.gardenSecrets)?s.gardenSecrets:[];
 const fail=reason=>({ok:false,reason}), commit=()=>{for(const id of gardenTrustEligible(data,s))add(s.gardenInvited,id);return {ok:true,state:copy({...s,revision:++s.revision})}};
 function syncGardenTrust(){if(!gardenTrustEligible(data,s).some(id=>!s.gardenInvited.includes(id)))return fail("no-new-invitations");return commit()}
 function completeGardenTrust(id){if(!gardenTrustReady(data,s,id)||s.gardenSecrets.includes(id))return fail("garden-conversation-unavailable");add(s.gardenSecrets,id);return commit()}
 const cargoComplete=()=>data.links.every(([a,b])=>s.links[a+":"+b].length===4);
 // Story resonance is established by restored sanctuaries, not optional deliveries.
 const ring=()=>allRegionsRestored();
 // Restored melodies are accepted only from their authored story operation, not a
 // separately written sanctuary/melody flag. Region profiles use the same evidence.
 const hasRegionalEvidence=(region,kind)=>data.scenes.some(scene=>scene.chapter===region&&scene.requires.includes(kind+":"+region)&&s.evidence[scene.id]?.includes(kind+":"+region));
 const regionRestored=region=>s.sanctuaries.includes(region)&&s.melodies.includes(region)&&hasRegionalEvidence(region,"repair")&&hasRegionalEvidence(region,"melody");
 const allRegionsRestored=()=>data.regions.every(regionRestored);
 const ended=()=>s.completed.length===data.scenes.length;
 const current=()=>byId[s.scene];
 const regionOpen=r=>data.regions.includes(r)&&(r==="harbor"&&s.scene==="prologue:P-05"||index[s.scene]>=index[data.scenes.find(x=>x.chapter===r).id]);
 const stages=["sendA","receiveB","sendB","receiveA"];
 function validate(){
  if(s.schema!==1||!current()||!Array.isArray(s.completed)||s.completed.some((id,i)=>data.scenes[i]?.id!==id)||s.scene!==data.scenes[Math.min(s.completed.length,data.scenes.length-1)].id||!Number.isInteger(s.cursor)||s.cursor<0||s.cursor>current().lines.length)throw Error("Invalid campaign sequence");
  for(const [a,b] of data.links){const l=s.links[a+":"+b];if(!Array.isArray(l)||l.length>4||l.some((v,i)=>v!==stages[i]))throw Error("Invalid reciprocal link")}
  for(const k of ["sanctuaries","melodies","support","returned","postgame"])if(!Array.isArray(s[k])||new Set(s[k]).size!==s[k].length)throw Error("Invalid "+k);
  if(!Number.isSafeInteger(s.ruins.clears)||s.ruins.clears<0||!Number.isSafeInteger(s.ruins.duoClears)||s.ruins.duoClears<0||s.ruins.duoClears>s.ruins.clears||!Array.isArray(s.ruins.attempts)||new Set(s.ruins.attempts).size!==s.ruins.attempts.length)throw Error("Invalid ruins progress");
  if(s.sanctuaries.some(r=>!data.regions.includes(r))||s.melodies.some(r=>!s.sanctuaries.includes(r))||s.support.some(r=>!data.regions.includes(r)))throw Error("Invalid region progress");
  if(s.completed.includes("starfall:F-04")&&(!ring()||!allRegionsRestored()))throw Error("Invalid ring");
  if(s.completed.includes("finale:B-03")&&s.support.length!==6)throw Error("Invalid support");
 }
 function choose(id){const c=current().choices.find(x=>x.id===id);if(ended()||!c||s.choices[s.scene]||(current().choiceTiming==="afterDialogue"&&s.cursor!==(current().choiceAt??current().lines.length)))return fail("choice-unavailable");s.choices[s.scene]=id;s.trust[c.npc]+=c.method==="anger"?-2:["distance","identity-space","accountability-space"].includes(c.method)?0:2;return commit()}
 function lineReady(){const x=current();return (x.choiceAt==null||s.cursor<x.choiceAt||!!s.choices[x.id])&&(!x.choices.length||x.choiceTiming!=="beforeAction"||!!s.choices[x.id])&&x.lineGate.every(op=>s.evidence[x.id]?.includes(op))&&(x.lines[s.cursor]?.afterOperations||[]).every(op=>s.evidence[x.id]?.includes(op))&&(x.id!=="starfall:F-04"||(ring()&&allRegionsRestored()))&&(x.id!=="finale:B-03"||s.support.length===6)}
 function nextLine(){if(ended()||s.cursor>=current().lines.length)return fail("dialogue-ended");if(!lineReady())return fail("dialogue-awaits-action");s.cursor++;return commit()}
 // Trusted game adapters only: never expose this operation to a generic completion button.
 function record(sceneId,operation){if(ended()||sceneId!==s.scene||!current().requires.includes(operation))return fail("unexpected-operation");if(current().choices.length&&current().choiceTiming==="beforeAction"&&!s.choices[s.scene])return fail("choice-pending");const e=s.evidence[s.scene]||[];
  if(e.includes(operation))return fail("duplicate-operation");
  if((current().orderedRequires||["starfall:F-01","starfall:F-02","starfall:F-04"].includes(sceneId))&&current().requires.find(op=>!e.includes(op))!==operation)return fail("story-operation-order");
  if(["npc:public-accountability","npc:second-garden-key"].includes(operation)&&s.cursor!==current().lines.length)return fail("dialogue-pending");
  if(operation==="npc:public-accountability"&&current().choices.length&&!s.choices[s.scene])return fail("choice-pending");
  if(operation.startsWith("melody:")&&!s.sanctuaries.includes(operation.split(":")[1]))return fail("sanctuary-not-repaired");
  if(operation==="mechanism:muling-unlock"&&(!ring()||s.support.length!==6||!e.includes("battle:central-echo")||s.cursor!==current().lines.length))return fail("support-incomplete");
  s.evidence[s.scene]=e;add(e,operation);restoreFromVictory(s,operation,sceneId);if(sceneId==="starfall:F-01"&&operation==="npc:central-dispute")s.trust.xingya++;if(sceneId==="starfall:F-01"&&operation==="npc:central-dispute-lichuan")s.trust.lichuan++;if(sceneId==="starfall:F-04"&&operation==="melody:starfall"){s.trust.xingya++;s.trust.lichuan++;}if(operation.startsWith("repair:"))add(s.sanctuaries,operation.split(":")[1]);if(operation.startsWith("melody:"))add(s.melodies,operation.split(":")[1]);return commit()}
 function exchange({a,b,stage,actor,action}){const link=data.links.find(l=>l[0]===a&&l[1]===b);if(!link||!regionOpen(a)||!regionOpen(b))return fail("region-locked");const seq=s.links[a+":"+b],i=seq.length;if(i>=4||stage!==stages[i]||actor!==[a,b,b,a][i]||action!==[link[2],link[2],link[3],link[3]][i])return fail("invalid-reciprocal-step");
  const minimum=a==="starfall"?"starfall:F-02":data.scenes.filter(x=>x.chapter===a).at(-1).id;if(!s.completed.includes(minimum))return fail("local-crisis-unresolved");
  seq.push(stage);return commit()}
 function supportAction(region,action){if(s.scene!=="finale:B-03"||!ring()||!supportProfile(region).ready||data.support[data.regions.indexOf(region)]!==action||s.support.includes(region))return fail("invalid-support");s.support.push(region);return commit()}
 function finish(){const x=current();if(ended())return fail("already-completed");if(s.cursor!==x.lines.length)return fail("dialogue-pending");if(x.choices.length&&!s.choices[x.id])return fail("choice-pending");if(x.requires.some(op=>!s.evidence[x.id]?.includes(op)))return fail("gameplay-pending");if(x.id==="starfall:F-04"&&(!ring()||!allRegionsRestored()))return fail("reciprocity-pending");if(x.id==="finale:B-03"&&s.support.length!==6)return fail("support-pending");s.completed.push(x.id);s.scene=data.scenes[s.completed.length]?.id||s.scene;s.cursor=0;grantGranLetter();return commit()}
 function postgame(id,operation){const q=data.side.find(x=>x.id===id);if(!ended()||!q||s.postgame.includes(id)||q.operation!==operation)return fail("postgame-unavailable");if(id.startsWith("postgame:reunion-")&&!s.postgame.includes("postgame:letter-"+q.region))return fail("repair-before-reunion");if(id===GRAN_LETTER&&granLetterHeld(s))return fail("gran-needs-time");s.postgame.push(id);if(id==="postgame:ruins")s.ruins.clears=Math.max(1,s.ruins.clears);if(id.startsWith("postgame:letter-"))for(const n of Object.values(data.cast).filter(n=>n.region===q.region))s.trust[n.id]+=1;if(id.startsWith("postgame:reunion-"))for(const n of Object.values(data.cast).filter(n=>n.region===q.region))add(s.returned,n.id);return commit()}
 function supportProfile(region){const received=data.links.flatMap(([a,b,forward,back])=>{const progress=s.links[a+":"+b];return [...(b===region&&progress.includes("receiveB")?[forward]:[]),...(a===region&&progress.includes("receiveA")?[back]:[])];});return {region,received,ready:regionRestored(region),methods:data.scenes.filter(x=>x.chapter===region).flatMap(x=>x.choices.filter(c=>c.id===s.choices[x.id]).map(c=>c.method)),trust:Object.fromEntries(Object.values(data.cast).filter(n=>n.region===region).map(n=>[n.id,s.trust[n.id]]))}}
 function ambientAvailable(region){return copy(data.ambient.filter(a=>a.region===region&&s.completed.includes(a.after)&&(!a.before||!s.completed.includes(a.before))&&!s.ambientDone.includes(a.id)))}
 function ambient(id,operation){const a=data.ambient.find(x=>x.id===id);if(!a||!ambientAvailable(a.region).some(x=>x.id===id)||a.operation!==operation)return fail("ambient-unavailable");s.ambientDone.push(id);s.trust[a.npc]+=2;return commit()}
 function ruinsClear(attemptId,duoPromise){if(!ended()||typeof attemptId!=="string"||!attemptId||attemptId.length>100||s.ruins.attempts.includes(attemptId))return fail("ruins-unavailable");s.ruins.attempts.push(attemptId);s.ruins.clears++;if(duoPromise===true)s.ruins.duoClears++;add(s.postgame,"postgame:ruins");return commit()}
 function meetTraveler(){if(ended()||s.scene!=="prologue:P-05"||s.evidence[s.scene]?.includes("travel:harbor")||s.openingMet)return fail("encounter-unavailable");s.openingMet=true;return commit()}
 function view(context){const visible=ended()?null:copy(current());if(visible?.choiceResponses&&s.choices[s.scene])visible.lines.splice(visible.choiceAt,visible.lines.length-visible.choiceAt,...copy(visible.choiceResponses[s.choices[s.scene]]||visible.lines.slice(visible.choiceAt)));if(visible?.id==="library:M-04"&&s.choices["library:M-03"]==="space")visible.lines[0].text={zh:"慢慢看，不急。……暮铃？原来是你。斗篷换了，铃坠没换。",en:"Take your time. …Luna? So it was you. New cloak, same pendant."};if(visible?.id==="epilogue:E-03"){const accountability=s.choices["epilogue:E-02"],tea=s.choices["sky:S-04"];if(accountability==="help")visible.lines[0].text={zh:"阿婆的门铃修好了。谢谢你帮我递工具。以后……我还能来这里吗？",en:"Gran's doorbell is mended. Thanks for passing me the tools. Can I… still come here?"};else if(accountability==="space")visible.lines[0].text={zh:"我给阿婆留了道歉信。等她愿意了，我再去做新铃锤。以后……我还能来这里吗？",en:"I left Gran a letter of apology. When she's ready, I'll make the new clapper. Can I… still come here?"};if(tea==="joke")visible.lines[2].text={zh:"我去拿两罐。这次不许你一只猫全吃了。",en:"I'll get two cans. This time, you don't get to eat both."};else if(tea==="search")visible.lines[2].text={zh:"你答应帮我找的那位朋友……找到了。我去拿两罐。",en:"The friend you promised to help me find… found. I'll get two cans."};}if(visible?.id==="sky:S-03"&&s.choices["sky:S-02"]==="lead")visible.lines[3].text={zh:"风路安全了。……你挑的风，挺稳。以后你挑，我跟着。",en:"The wind route's safe. …Good wind you picked. From now on you pick; I'll follow."};if(visible?.id==="harbor:H-01"&&!s.openingMet)visible.lines[4].text={zh:"……我叫暮铃，路过这里。我也去看看古铃。",en:"…I'm Luna. Just passing through. I'll come see the bell too."};if(visible)for(const [scene,line,from,pick,text] of CHOICE_ECHOES)if(visible.id===scene&&s.choices[from]===pick&&visible.lines[line])visible.lines[line].text=copy(text);if(visible)applyBeats(visible,context);return {openingMet:s.openingMet,postgameHeld:granLetterHeld(s)?[GRAN_LETTER]:[],current:visible,lineReady:!ended()&&lineReady(),cursor:s.cursor,choice:s.choices[s.scene]||s.choices[{"sky:S-03":"sky:S-02","starfall:F-04":"starfall:F-01"}[s.scene]]||null,regions:data.regions.filter(regionOpen),ring:ring(),cargoComplete:cargoComplete(),ending:ended(),muling:s.completed.includes("epilogue:E-03")?"reconciled":s.completed.includes("epilogue:E-02")?"accountable":s.completed.includes("finale:B-04")?"accountability-pending":s.completed.includes("starfall:F-05")?"finale":s.completed.includes("library:M-03")?"identity-revealed":s.completed.includes("harbor:H-04")?"companion":s.completed.includes("harbor:H-01")?"temporary":"unmet",objective:ended()?[]:current().requires.filter(x=>!s.evidence[s.scene]?.includes(x)),support:data.regions.map(supportProfile)}}
 // Same-index beats from STORY_BEATS; context.guardianBells comes from the root save through slot-runtime.
 function applyBeats(visible,context){const raw=context&&typeof context.guardianBells==="object"&&context.guardianBells?context.guardianBells:{},bells=Object.fromEntries(data.regions.map(r=>{const n=Number(raw[r]);return [r,Number.isFinite(n)?n:0]}));
  for(const [scene,,when,lines] of STORY_BEATS)if(visible.id===scene&&when(s.choices,bells))for(const [i,l] of Object.entries(lines))if(visible.lines[i]){visible.lines[i].text=copy(l.text);if(l.narration)visible.lines[i].narration=true;else delete visible.lines[i].narration;}
  if(visible.id==="finale:B-01"&&bells.forge>=3&&visible.lines[7]){const t=visible.lines[7].text;t.zh=t.zh.replace(...PIP_FORGOTTEN[0]);t.en=t.en.replace(...PIP_FORGOTTEN[1]);}}
 // E-02 "help": Gran's letter (the harbor repair) is already done when the story ends. Idempotent, so an ended save gets it on load.
 // granGift marks a letter granted here, not earned by a world repair (which already paid its coins), so the world
 // bridge pays the letter's reward once for exactly these saves.
 function grantGranLetter(){if(!ended()||s.choices["epilogue:E-02"]!=="help"||s.postgame.includes(GRAN_LETTER)||!data.side.some(q=>q.id===GRAN_LETTER))return;s.postgame.push(GRAN_LETTER);s.granGift=true;for(const n of Object.values(data.cast).filter(n=>n.region==="harbor"))s.trust[n.id]=(s.trust[n.id]||0)+1;}
 grantGranLetter();
 validate();return {snapshot:()=>copy(s),view,choose,nextLine,record,meetTraveler,exchange,supportAction,finish,postgame,ruinsClear,supportProfile,ambientAvailable,ambient,completeGardenTrust,syncGardenTrust}
}
