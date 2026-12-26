import {campaign} from "./campaign.mjs?v=vip-letters-1";
import {makeEngine} from "./engine.mjs?v=vip-letters-1";
import {layouts,storyNpcPoint} from "./world-exploration.mjs?v=vip-letters-1";
import {storyPartyPatch} from "./story-party.mjs";
import {validReplyProof} from "./canon22-finale-replies.mjs";
const clone=x=>x===undefined?undefined:JSON.parse(JSON.stringify(x));
const fail=reason=>({ok:false,reason});
// Cache-busted module URLs must still use one slot authority and one lease registry.
const runtimeKey=Symbol.for('morrowwish.starbell.slot-runtimes');
const runtimes=globalThis[runtimeKey]??=(new WeakMap());
// Every adapter using the same State object shares one transaction implementation.
export function getSlotRuntime(State){if(!runtimes.has(State))runtimes.set(State,createSlotRuntime(State));return runtimes.get(State)}
// One authority: always read the live slot, never cache an engine or mirror progression.
export function createSlotRuntime(State,{notify=()=>{}}={}){
 const listeners=new Set([notify]);
 const leases=new WeakMap();let busy=false;
 function read(){return makeEngine(campaign,State.S.resonance)}
 function capture(){const token=Object.freeze({});leases.set(token,{root:State.S,slot:State.activeSlot?.(),scene:read().view().current?.id??null});return token}
 function check(token){if(!token)return true;const lease=leases.get(token);return !!lease&&lease.root===State.S&&lease.slot===State.activeSlot?.()&&lease.scene===(read().view().current?.id??null)}
 function subscribe(fn){listeners.add(fn);return ()=>listeners.delete(fn)}
 // Duel results that feed story beats (engine STORY_BEATS): best bells of each region's own guardian, read only from
 // the root save S.vipDuels (duel-integration recordDuel). A missing or malformed record reads as none: default text.
 // Opened morning letters (engine LETTER_BEATS) come from S.vipLetters.got (morning-letters.mjs); missing reads as none.
 function storyContext(){const d=State.S?.vipDuels,bells=d&&typeof d==="object"&&d.v===1&&d.bells&&typeof d.bells==="object"?d.bells:{},guardianBells={};for(const r of campaign.regions){const n=Number(bells["guardian:"+r]);if(Number.isFinite(n)&&n>0)guardianBells[r]=Math.min(3,Math.floor(n));}const lt=State.S?.vipLetters,letters=lt&&typeof lt==="object"&&Array.isArray(lt.got)?lt.got.filter(x=>typeof x==="string"):[];return {guardianBells,letters}}
 function view(){const e=read(),v=e.view(storyContext()),s=e.snapshot();return {...v,...(globalThis.window?.__STARBELL_DEVELOPER__?{regions:[...campaign.regions]}:{}),completed:s.completed,trust:s.trust,links:s.links,sanctuaries:s.sanctuaries,melodies:s.melodies,returned:s.returned,postgame:s.postgame,ruins:s.ruins,ambientDone:s.ambientDone,gardenInvited:s.gardenInvited,gardenSecrets:s.gardenSecrets,revision:s.revision}}
 // The optional physical side effect is part of the same local save as story
 // evidence. World ownership remains with the caller; only these fields may
 // be patched here. A cloud backup error does not undo a successful local save.
 function transaction(fn,{token,physical}={}){
  if(busy)return fail("transaction-busy");
  if(!check(token))return fail("stale-action");
  const root=State.S,slot=State.activeSlot?.(),old=clone(root.resonance),oldSamples=clone(root.npcStories),engine=read(),previous=engine.snapshot();
  const oldPhysical=Object.fromEntries(["resonanceExploration","coins","fish","starbellEndingFilm"].map(k=>[k,clone(root[k])]));
  let patch=null;
  if(physical!==undefined){
   if(typeof physical!=="function")return fail("invalid-physical-effect");
   try{patch=physical(clone(oldPhysical));}catch{return fail("invalid-physical-effect")}
   if(!patch||Object.keys(patch).some(k=>!["resonanceExploration","coins","fish","starbellEndingFilm"].includes(k))||["coins","fish"].some(k=>k in patch&&(!Number.isFinite(patch[k])||patch[k]<0)))return fail("invalid-physical-effect");
  }
  let r=fn(engine);
  if(!r?.ok)return r||fail("invalid-transition");
  if(State.S!==root||State.activeSlot?.()!==slot||!check(token))return fail("slot-changed");
  let party=null;try{party=storyPartyPatch(root,previous,r.state,State.makeCat?.bind(State),cat=>globalThis.window?.Raising?.decorateNewCat?.(cat,{shinyOdds:0}));}catch(error){return fail("story-recruitment-failed");}
  const oldParty=party?Object.fromEntries(Object.keys(party.fields).map(k=>[k,root[k]])):null;
  busy=true;
  const restore=(key,value)=>{if(value===undefined)delete root[key];else root[key]=value};
  try{
   root.resonance=clone(r.state);
   if(root.npcStories){delete root.npcStories.harborKeeper;delete root.npcStories.mulingCompanion;if(!Object.keys(root.npcStories).length)delete root.npcStories;}
   if(patch)for(const [key,value] of Object.entries(patch))restore(key,clone(value));
   if(party)for(const [key,value] of Object.entries(party.fields))restore(key,value);
   let saved;try{saved=State.save()}catch{saved=fail("save-exception")}
   if(!saved?.ok){
    restore("resonance",old);restore("npcStories",oldSamples);
    if(oldParty)for(const [key,value] of Object.entries(oldParty))restore(key,value);
    if(patch)for(const [key,value] of Object.entries(oldPhysical))restore(key,value);
    return fail(saved?.reason||"save-failed");
   }
  }finally{busy=false}
  const gardenInvites=r.state.gardenInvited.filter(id=>!previous.gardenInvited.includes(id));
  const trustChanges=Object.entries(r.state.trust).flatMap(([id,value])=>value===previous.trust[id]?[]:[{id,delta:value-previous.trust[id],value}]);
  if(State.S===root&&State.activeSlot?.()===slot)for(const listener of listeners){try{listener({revision:r.state.revision,sceneId:r.state.scene,trustChanges,gardenInvites,joined:party?.joined||[],left:party?.left||[]})}catch(error){console.error("Narrative notification failed after local save",error)}}
  return {ok:true,state:clone(r.state)};
 }
 const op=(sceneId,operation,options)=>transaction(e=>e.record(sceneId,operation),options);
 function recordNPC({sceneId,npcId,region,token}={}){
  if(!check(token))return fail("stale-action");
  const v=view(),s=v.current,actor=campaign.cast[npcId];
  if(!s||s.id!==sceneId||!actor||npcId==="player")return fail("npc-unavailable");
  if(sceneId==="epilogue:E-01"){const w=State.S.resonanceExploration,q=layouts[region]?.castPoints?.[npcId],p=w?.positions?.[region];if(!token||!v.ring||!v.objective.includes("npc:regional-reunion")||!["qilan","yuchuan"].includes(npcId)||actor.region!==region||w?.location!==region||!q||!p||Math.hypot(p.x-q[0],p.y-q[1])>=.072)return fail("walk-to-story-npc");return op(sceneId,"npc:regional-reunion",{token});}
  const expectedRegion=s.chapter==="prologue"||s.chapter==="epilogue"?"garden":s.chapter;
  if(region!==expectedRegion||actor.region!==region&&npcId!=="muling")return fail("wrong-region");
  if(npcId==="muling"&&actor.region!==region&&!["temporary","companion","identity-revealed","betrayal-revealed"].includes(v.muling)&&!["starfall:F-03","starfall:F-04","starfall:F-05"].includes(s.id))return fail("companion-unavailable");
  if(npcId==="muling"&&s.id==="library:M-05"&&v.cursor>=s.lines.length&&v.objective.length===0)return fail("companion-unavailable");
  if(s.id==="starfall:F-01"&&v.objective[0]==="npc:central-dispute"&&v.cursor<1)return fail("dialogue-pending");
  const requiredActor=s.id==="starfall:F-01"?(v.objective[0]==="npc:central-dispute-lichuan"?"lichuan":v.objective[0]==="npc:central-dispute"?"xingya":null):{"harbor:H-01":"qilan","harbor:H-03":"jiedeng","forest:R-01":"yahe","forge:E-01":"xiaomao","sky:S-01":"yuanfan","library:M-01":"baikan","library:M-05":"moye","sky:S-04":"muling","library:M-03":"muling","starfall:F-03":"muling","epilogue:E-02":"muling"}[s.id];
  if(requiredActor&&v.objective.some(o=>o.startsWith("npc:"))&&npcId!==requiredActor)return fail("wrong-npc");
  if(s.lines.length&&requiredActor!==npcId&&!s.lines.some(l=>l.speaker===npcId)&&!s.choices.some(c=>c.npc===npcId))return fail("wrong-npc");
  const location=State.S.resonanceExploration?.location;if(campaign.regions.includes(region)&&location&&location!==region)return fail("wrong-map-location");
  const pending=v.objective.find(x=>x.startsWith("npc:"));if(pending&&s.orderedRequires&&v.objective[0]!==pending)return fail("story-operation-order");
  if(pending&&["starfall:F-01","starfall:F-03"].includes(s.id)){const p=State.S.resonanceExploration?.positions?.starfall,base={xingya:[.51,.58],lichuan:[.78,.48],muling:[.92,.30]}[npcId],point=base&&storyNpcPoint(s.id,npcId,base);if(!token||location!=="starfall"||!p||!point||Math.hypot(p.x-point[0],p.y-point[1])>=.072)return fail("walk-to-story-npc");}
  if(!pending||["npc:public-accountability","npc:second-garden-key"].includes(pending))return {ok:true,dialogueOnly:true};
  return op(sceneId,pending,{token});
 }
 function completeNPCScene({sceneId,operation,region,npcId,verified,token}={}){
  const v=view();if(!token||!check(token)||verified!==true||region!=="garden"||npcId!=="muling"||sceneId!==v.current?.id||!v.objective.includes(operation)||v.cursor!==v.current.lines.length||!["npc:public-accountability","npc:second-garden-key"].includes(operation))return fail("npc-scene-incomplete");
  return op(sceneId,operation,{token,...(operation==="npc:second-garden-key"?{physical:()=>({starbellEndingFilm:{version:1,phase:"film",shot:0}})}:{})});
 }
 function evidence({sceneId,operation,region,verified,outcome,token,extractionStopped,probeChanged,stableUnlock}={},physical){
  if(!check(token))return fail("stale-action");
  const s=view().current;
  if(!s||sceneId!==s.id||verified!==true||!s.requires.includes(operation))return fail("invalid-evidence");
  const kind=operation.split(":")[0];
  if(kind==="npc"||!["cinematic","explore","travel","puzzle","rescue","repair","melody","battle","mechanism"].includes(kind))return fail("invalid-source");
  if(s.chapter==="starfall"){const w=State.S.resonanceExploration;if(!token||w?.location!=="starfall")return fail("starfall-action-required");if(kind==="cinematic"){const p=w.positions?.starfall;if(!p||Math.hypot(p.x-.92,p.y-.30)>=.072)return fail("walk-to-central-ruins");}else if(["explore","puzzle","repair","melody"].includes(kind)&&typeof physical!=="function")return fail("starfall-world-evidence-required");}
  if(s.chapter==="finale"&&(!token||region!=="finale"||State.S.resonanceExploration?.location!=="finale"))return fail("finale-action-required");
  if(sceneId==="forest:R-03"&&operation!=="puzzle:moonleaf-loop"){
   const w=State.S.resonanceExploration,p=w?.positions?.forest,q=layouts.forest.features[operation];
   if(!token||w?.location!=="forest"||!p||!q||Math.hypot(p.x-q[0],p.y-q[1])>=.072)return fail("walk-to-rescue");
   if(operation==="battle:root-echo"&&(!w.interactions?.["forest:R-03:rescue:steady-channel"]||!w.interactions?.["forest:R-03:explore:water-marks"]))return fail("rescue-trail-required");
   if(kind!=="battle"&&typeof physical!=="function")return fail("rescue-world-evidence-required");
  }
  if(operation==="battle:shadow-beast"){const w=State.S.resonanceExploration,p=w?.positions?.forge,q=layouts.forge.features[operation];if(!token||w?.location!=="forge"||!p||Math.hypot(p.x-q[0],p.y-q[1])>=.072)return fail("walk-to-shadow-beast");}
  if(operation==="battle:chime-beast"){const w=State.S.resonanceExploration,p=w?.positions?.harbor,q=layouts.harbor.features[operation];if(!token||w?.location!=="harbor"||!p||Math.hypot(p.x-q[0],p.y-q[1])>=.072)return fail("walk-to-bell-beast");}
  if(["battle:mirror-guardian","battle:star-guardian","battle:root-guardian","battle:gale-guardian"].includes(operation)){const w=State.S.resonanceExploration,p=w?.positions?.[region],q=layouts[region]?.features?.[operation];if(!token||w?.location!==region||!p||!q||Math.hypot(p.x-q[0],p.y-q[1])>=.072)return fail("walk-to-regional-boss");}
  if(operation==="battle:observatory-echo"){const p=State.S.resonanceExploration?.positions?.starfall;if(!p||Math.hypot(p.x-.78,p.y-.40)>=.072)return fail("walk-to-observatory");}
  if(kind==="battle"&&outcome!=="win")return fail("battle-not-won");
  if(kind==="battle"&&!token)return fail("action-token-required");
  if(campaign.regions.includes(s.chapter)&&region!==s.chapter)return fail("wrong-region");
  if(kind==="travel"&&region!==operation.split(":")[1])return fail("wrong-destination");
  if((sceneId==="finale:B-01"&&operation==="battle:inward-gates"||sceneId==="finale:B-02"&&operation==="battle:identify-echo")&&(extractionStopped!==true||probeChanged!==true))return fail("live-response-required");
  if(operation==="mechanism:muling-unlock"){const proof=State.S.resonanceExploration?.interactions?.["finale:B-03:live-replies"];if(stableUnlock!==true||!validReplyProof(campaign.regions,proof?.replies,proof?.stableAt))return fail("stable-replies-required");}
  if(physical&&!["explore","puzzle","rescue","repair","melody","travel"].includes(kind))return fail("invalid-physical-source");
  return op(sceneId,operation,{token,physical});
 }
 function ambient({id,operation,region,verified,token}={}){if(verified!==true||!read().ambientAvailable(region).some(a=>a.id===id&&a.operation===operation))return fail("invalid-ambient-evidence");return transaction(e=>e.ambient(id,operation),{token})}
 function commitFinaleVictory({sceneId,operation,region,participants,replies,stableAt,verified,outcome,token}={}){
  if(!token||!check(token)||verified!==true||outcome!=="win"||sceneId!=="finale:B-03"||operation!=="battle:central-echo"||region!=="finale"||State.S.resonanceExploration?.location!=="finale")return fail("invalid-finale-victory");
  if(!Array.isArray(participants)||participants.some(x=>!x)||participants.length!==campaign.regions.length||new Set(participants.map(x=>x?.region)).size!==participants.length||participants.some(({region,action})=>!campaign.regions.includes(region)||campaign.support[campaign.regions.indexOf(region)]!==action))return fail("incomplete-finale-support");
  if(!validReplyProof(campaign.regions,replies,stableAt))return fail("live-replies-incomplete");
  return transaction(engine=>{
   const saved=engine.snapshot();
   for(const {region,action} of participants){
    if(saved.support.includes(region))continue;
    const result=engine.supportAction(region,action);
    if(!result.ok)return result;
   }
   return engine.record(sceneId,operation);
  },{token,physical:old=>({coins:(old.coins||0)+180,fish:(old.fish||0)+8,resonanceExploration:{...old.resonanceExploration,interactions:{...old.resonanceExploration?.interactions,["finale:B-03:live-replies"]:{replies:clone(replies),stableAt}}}})});
 }
 function support({region,action,verified,token}={}){if(verified!==true)return fail("support-unverified");if(!token)return fail("action-token-required");return transaction(e=>e.supportAction(region,action),{token})}
 function exchange({a,b,stage,actor,action,verified,token}={},physical){if(verified!==true||!token)return fail("exchange-unverified");const w=State.S.resonanceExploration;if(w?.location!==actor)return fail("wrong-map-location");const cargo=w.cargo;if(typeof physical!=="function"||!cargo||!["a","b","stage","actor","action"].every(k=>cargo[k]===({a,b,stage,actor,action})[k]))return fail("exchange-evidence-missing");const path=layouts[actor]?.paths,index=["sendA","receiveB","sendB","receiveA"].indexOf(stage),to=index%2===0?1:0,point=actor==="forge"?[[.35,.76],[.79,.364]][to]:path?.[to===0?1:path.length-2],pos=w.positions?.[actor];
  if(index<0||cargo.from!==1-to||cargo.to!==to||!point||!pos||Math.hypot(pos.x-point[0],pos.y-point[1])>=.072)return fail("walk-to-recipient");
  // A reciprocal step and its exact one-time reward must commit together.
  const guarded=prior=>{
   const next=physical(clone(prior)),expected={...prior.resonanceExploration,cargo:null};
   if(!next||JSON.stringify(next.resonanceExploration)!==JSON.stringify(expected)||next.coins!==(prior.coins||0)+10||next.fish!==(prior.fish||0)+1)throw Error("Invalid reciprocal delivery patch");
   return next;
  };
  return transaction(e=>e.exchange({a,b,stage,actor,action}),{token,physical:guarded})
 }
 function postgame({id,operation,region,verified,token}={},physical){
  const q=campaign.side.find(q=>q.id===id&&q.operation===operation&&q.region===region),letter=id?.startsWith("postgame:letter-"),reunion=id?.startsWith("postgame:reunion-");
  if(verified!==true||!token||!check(token)||!q||(!letter&&!reunion)||!campaign.regions.includes(region)||State.S.resonanceExploration?.location!==region||typeof physical!=="function")return fail("postgame-unverified");
  const guarded=prior=>{
   const next=physical(clone(prior)),w=prior.resonanceExploration;
   const coins=letter?25:40,fish=letter?2:3;
   if(!next||next.coins!==(prior.coins||0)+coins||next.fish!==(prior.fish||0)+fish)throw Error("Invalid postgame reward");
   let expected=w;
   if(letter){const p=layouts[region].features["repair:"+region],pos=w.positions?.[region];if(!p||!pos||Math.hypot(pos.x-p[0],pos.y-p[1])>=.072)throw Error("Walk to the sanctuary");}
   else{
    const actors=Object.values(campaign.cast).filter(n=>n.region===region),key=n=>"postgame:visit:"+region+":"+n.id;
    const missing=actors.filter(n=>!w.interactions?.[key(n)]),pos=w.positions?.[region],point=layouts[region].castPoints[missing[0]?.id];
    if(missing.length!==1||!point||!pos||Math.hypot(pos.x-point[0],pos.y-point[1])>=.072)throw Error("Complete both resident visits");
    expected={...w,interactions:{...w.interactions,[key(missing[0])]:true}};
   }
   if(JSON.stringify(next.resonanceExploration)!==JSON.stringify(expected))throw Error("Invalid postgame world patch");
   return next;
  };
  return transaction(e=>e.postgame(id,operation),{token,physical:guarded});
 }
 function commitRuinsVictory({attemptId,duoPromise,verified,outcome,token}={}){if(verified!==true||outcome!=="win"||!token||!check(token)||State.S.resonanceExploration?.location!=="starfall")return fail("ruins-unverified");const first=!view().postgame.includes("postgame:ruins");const coins=(first?100:30)+(duoPromise===true?15:0),fish=(first?5:2)+(duoPromise===true?1:0);return transaction(e=>e.ruinsClear(attemptId,duoPromise),{token,physical:p=>({coins:(p.coins||0)+coins,fish:(p.fish||0)+fish})})}
 function syncGardenTrust(){if(globalThis.window?.__game?.scene!=="yard")return fail("wrong-location");return transaction(e=>e.syncGardenTrust(),{token:capture()})}
 function completeGardenTrust(id,token){if(!token||!check(token)||globalThis.window?.__game?.scene!=="yard")return fail("garden-conversation-unavailable");return transaction(e=>e.completeGardenTrust(id),{token})}
 function npcProfile(id){const actor=campaign.cast[id];if(!actor||id==="player")return null;const v=view();return {id,name:clone(actor.name),region:actor.region,trust:v.trust[id],returned:v.returned.includes(id),phase:id==="muling"?v.muling:null,availableAmbient:read().ambientAvailable(actor.region).filter(a=>a.npc===id)}}
 function residents(region){const v=view();if(region==="garden"){const ids=[...v.returned];if(v.current?.id==="epilogue:E-02")ids.push("jiedeng");const gardenAmbient=read().ambientAvailable("garden");const companionVisit=["companion","identity-revealed"].includes(v.muling)&&gardenAmbient.some(a=>a.npc==="muling");if(v.ending||["epilogue:E-02","epilogue:E-03"].includes(v.current?.id)||(v.current?.id==="prologue:P-05"&&!v.openingMet)||companionVisit)ids.unshift("muling");return [...new Set(ids)].map(npcProfile).filter(Boolean)}
  if(!v.regions.includes(region))return [];const ids=Object.values(campaign.cast).filter(n=>n.region===region&&!(region==="harbor"&&v.current?.id==="harbor:H-01"&&n.id==="jiedeng")).map(n=>n.id);const scene=v.current,scripted=["sky:S-04","library:M-03","library:M-05","starfall:F-03","starfall:F-04","starfall:F-05"].includes(scene?.id);
  const hasDialogue=(scene?.lines||[]).some(l=>l.speaker==="muling")||(scene?.choices||[]).some(c=>c.npc==="muling");
  const availableAmbient=read().ambientAvailable(region).some(a=>a.npc==="muling");
  if(!(scene?.id==="library:M-05"&&v.cursor>=scene.lines.length&&v.objective.length===0)&&((scene?.chapter===region&&scripted)||((availableAmbient||scene?.chapter===region&&hasDialogue)&&["temporary","companion","identity-revealed"].includes(v.muling))||(scene?.id==="harbor:H-01"&&region==="harbor")))ids.push("muling");return ids.map(id=>({...npcProfile(id),scripted:id==="muling"}));}
 // Compatibility query: ordinary world exploration never mounts a companion.
 // Joint flight and paired-water tasks render their participants in their own mechanism.
 const follows=()=>false;
 function meetTraveler(token){if(!token||!check(token))return fail("stale-action");return transaction(e=>e.meetTraveler(),{token});}
 return Object.freeze({capture,meetTraveler,isCurrentAction:check,completeNPCScene,commitFinaleVictory,commitRuinsVictory,subscribe,exchange,initialize:()=>State.S.resonance?{ok:true,state:clone(State.S.resonance)}:transaction(e=>({ok:true,state:e.snapshot()})),npcProfile,residents,follows,view,snapshot:()=>read().snapshot(),choose:(id,token)=>transaction(e=>e.choose(id),{token}),nextLine:token=>transaction(e=>e.nextLine(),{token}),finish:token=>transaction(e=>e.finish(),{token}),recordNPC,evidence,ambient,support,postgame,completeGardenTrust,syncGardenTrust,ambientAvailable:region=>read().ambientAvailable(region),supportProfile:region=>read().supportProfile(region)});
}
