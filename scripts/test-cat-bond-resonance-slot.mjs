import assert from "node:assert/strict";
import {campaign} from "../public/cat-bond/js/resonance/campaign.mjs";
import {makeEngine} from "../public/cat-bond/js/resonance/engine.mjs";
import {createSlotRuntime,getSlotRuntime} from "../public/cat-bond/js/resonance/slot-runtime.mjs";
function fixture(target){
 let e=makeEngine(campaign);
 for(const scene of campaign.scenes){
  if(scene.id===target)return e.snapshot();
  if(scene.choiceTiming==="beforeAction"&&scene.choices.length)assert.ok(e.choose(scene.choices[0].id).ok);
  for(let op;(op=e.view().objective[0]);)assert.ok(e.record(scene.id,op).ok,scene.id+" "+op);
  for(const line of scene.lines){if(scene.choiceAt===e.view().cursor&&!e.view().choice)assert.ok(e.choose(scene.choices[0].id).ok);assert.ok(e.nextLine().ok);}
  if(scene.choiceTiming==="afterDialogue"&&scene.choices.length&&!e.view().choice)assert.ok(e.choose(scene.choices[0].id).ok);
  assert.ok(e.finish().ok);
 }
 throw Error("unknown fixture");
}
const notices=[];let active={resonance:fixture("harbor:H-03"),npcStories:{harborKeeper:{trust:999},mulingCompanion:{trust:999},other:{keep:true}}},failSave=false;
const first=active,second={resonance:fixture("prologue:P-05")};
const State={get S(){return active},save(){return {ok:!failSave,reason:failSave?"quota":undefined}}};
const runtime=createSlotRuntime(State,{notify:n=>notices.push(n)});
assert.equal(runtime.view().current.id,"harbor:H-03");assert.equal(runtime.follows(),false);
const npc={sceneId:"harbor:H-03",npcId:"jiedeng",region:"harbor"};
assert.equal(runtime.recordNPC({...npc,npcId:"yahe"}).ok,false);assert.equal(runtime.recordNPC({...npc,region:"garden"}).ok,false);
assert.equal(runtime.evidence({sceneId:npc.sceneId,operation:"npc:keeper-talk",region:"harbor",verified:true}).ok,false);
const before=JSON.stringify(active);failSave=true;assert.equal(runtime.recordNPC(npc).ok,false);assert.equal(JSON.stringify(active),before);failSave=false;
assert.ok(runtime.recordNPC(npc).ok);assert.deepEqual(first.npcStories,{other:{keep:true}});
while(runtime.view().cursor<runtime.view().current.lines.length)assert.ok(runtime.nextLine().ok);assert.ok(runtime.finish().ok);assert.equal(runtime.view().current.id,"harbor:H-04");
active=second;assert.equal(runtime.view().current.id,"prologue:P-05");assert.ok(runtime.view().regions.includes("harbor"));assert.equal(runtime.ambient({id:"muling:tea",operation:"ambient:brew-bitter-tea",region:"garden",verified:true}).ok,false);
assert.ok(runtime.evidence({sceneId:"prologue:P-05",operation:"travel:harbor",region:"harbor",verified:true}).ok);
active=first;assert.equal(runtime.view().current.id,"harbor:H-04");
console.log("Canonical slot runtime: NPC source, rollback, slot isolation and retired sample state passed");
const shared=getSlotRuntime(State);assert.equal(getSlotRuntime(State),shared);
const lease=shared.capture();const original=JSON.stringify(active);
active=second;assert.equal(shared.nextLine(lease).reason,"stale-action");assert.equal(shared.evidence({sceneId:"prologue:P-05",operation:"travel:harbor",region:"harbor",verified:true,token:lease}).reason,"stale-action");
active={resonance:fixture("forest:R-02"),coins:10,fish:2,resonanceExploration:{location:"forest",interactions:{}}};
const token=shared.capture(),proof={sceneId:"forest:R-02",operation:"puzzle:moonleaf-crossing",region:"forest",verified:true,token};
const old=JSON.stringify(active);let events=0;shared.subscribe(()=>events++);
const physical=w=>({coins:w.coins+8,fish:w.fish+1,resonanceExploration:{...w.resonanceExploration,interactions:{logbook:true}}});
failSave=true;assert.equal(shared.evidence(proof,physical).reason,"quota");assert.equal(JSON.stringify(active),old);assert.equal(events,0);
failSave=false;assert.ok(shared.evidence(proof,physical).ok);assert.equal(events,1);assert.equal(active.coins,18);assert.equal(active.fish,3);assert.equal(active.resonanceExploration.interactions.logbook,true);
assert.equal(shared.evidence(proof,physical).ok,false);assert.equal(active.coins,18);assert.equal(events,1);
for(let i=0;i<shared.view().current.lines.length;i++)assert.ok(shared.nextLine(token).ok);
assert.ok(shared.finish(token).ok);assert.equal(shared.nextLine(token).reason,"stale-action");
console.log("Shared slot transaction: stale slot/scene rejected, atomic physical state/reward rollback, duplicate rejection and notification verified");

// A dialogue callback captured on one slot cannot mutate a second slot at the same scene.
const a={resonance:fixture("harbor:H-02")},z={resonance:fixture("harbor:H-02")};active=a;const overlay=shared.capture();active=z;assert.equal(shared.isCurrentAction(overlay),false);assert.equal(shared.nextLine(overlay).reason,"stale-action");assert.equal(z.resonance.cursor,0);
// The departed Muling is an explicit scripted participant at the central ruin,
// not a permanently present companion or a generic garden NPC.
active={resonance:fixture("starfall:F-03"),resonanceExploration:{location:"starfall",positions:{starfall:{x:.92,y:.30}}}};assert.equal(shared.follows(),false);assert.ok(shared.residents("starfall").some(n=>n.id==="muling"&&n.scripted));assert.ok(!shared.residents("garden").some(n=>n.id==="muling"));assert.ok(shared.recordNPC({sceneId:"starfall:F-03",npcId:"muling",region:"starfall",token:shared.capture()}).ok);
console.log("Dialogue token isolation and scripted Muling appearance verified");

// Endgame fixtures prove the deferred NPC operations cannot finish early.
function endingFixture(target){let e=makeEngine(campaign);for(const sc of campaign.scenes){if(sc.id===target)return e.snapshot();if(sc.choiceTiming==="beforeAction"&&sc.choices.length)assert.ok(e.choose(sc.choices[0].id).ok);if(sc.id==="finale:B-03")for(let i=0;i<6;i++)assert.ok(e.supportAction(campaign.regions[i],campaign.support[i]).ok);const late=sc.requires.filter(o=>["mechanism:muling-unlock","npc:public-accountability","npc:second-garden-key"].includes(o));for(let o;(o=e.view().objective.find(op=>!late.includes(op)));)assert.ok(e.record(sc.id,o).ok,sc.id+" "+o);if(sc.id==="starfall:F-04")for(const [a,b,x,y] of campaign.links)for(let i=0;i<4;i++)e.exchange({a,b,stage:["sendA","receiveB","sendB","receiveA"][i],actor:[a,b,b,a][i],action:[x,x,y,y][i]});for(const l of sc.lines){if(sc.choiceAt===e.view().cursor&&!e.view().choice)assert.ok(e.choose(sc.choices[0].id).ok);assert.ok(e.nextLine().ok);}if(sc.choiceTiming==="afterDialogue"&&sc.choices.length&&!e.view().choice)assert.ok(e.choose(sc.choices[0].id).ok);for(const o of late)assert.ok(e.record(sc.id,o).ok);assert.ok(e.finish().ok);for(const [a,b,x,y] of campaign.links)for(let i=0;i<4;i++)e.exchange({a,b,stage:["sendA","receiveB","sendB","receiveA"][i],actor:[a,b,b,a][i],action:[x,x,y,y][i]});}}
active={resonance:endingFixture("epilogue:E-02")};assert.ok(shared.residents("garden").some(n=>n.id==="jiedeng"));assert.ok(!shared.residents("garden").some(n=>n.id==="qilan"));let ep=shared.capture();assert.ok(shared.recordNPC({sceneId:"epilogue:E-02",npcId:"muling",region:"garden",token:ep}).dialogueOnly);assert.equal(shared.completeNPCScene({sceneId:"epilogue:E-02",operation:"npc:public-accountability",npcId:"muling",region:"garden",verified:true,token:ep}).ok,false);const accountability={sceneId:"epilogue:E-02",operation:"npc:public-accountability",npcId:"muling",region:"garden",verified:true,token:ep};while(shared.view().cursor<shared.view().current.choiceAt)assert.ok(shared.nextLine(ep).ok);assert.equal(shared.nextLine(ep).ok,false);assert.equal(shared.completeNPCScene(accountability).ok,false);assert.ok(shared.choose("listen",ep).ok);assert.equal(shared.completeNPCScene(accountability).ok,false);while(shared.view().cursor<shared.view().current.lines.length)assert.ok(shared.nextLine(ep).ok);assert.ok(shared.completeNPCScene({sceneId:"epilogue:E-02",operation:"npc:public-accountability",npcId:"muling",region:"garden",verified:true,token:ep}).ok);assert.ok(shared.finish(ep).ok);ep=shared.capture();assert.ok(shared.recordNPC({sceneId:"epilogue:E-03",npcId:"muling",region:"garden",token:ep}).dialogueOnly);for(const l of shared.view().current.lines)assert.ok(shared.nextLine(ep).ok);assert.equal(shared.finish(ep).ok,false);const proofKey={sceneId:"epilogue:E-03",operation:"npc:second-garden-key",npcId:"muling",region:"garden",verified:true,token:ep};failSave=true;assert.equal(shared.completeNPCScene(proofKey).ok,false);assert.equal(shared.view().ending,false);assert.equal(active.starbellEndingFilm,undefined);failSave=false;assert.ok(shared.completeNPCScene(proofKey).ok);assert.deepEqual(active.starbellEndingFilm,{version:1,phase:"film",shot:0});assert.ok(shared.finish(ep).ok);assert.ok(shared.view().ending);console.log("Epilogue: public accountability and second key must follow dialogue; failed key save cannot finish");

// All six regional replies and the B-03 victory are one local commit.
active={resonance:endingFixture("finale:B-03"),resonanceExploration:{location:"finale"}};
const replies=campaign.regions.map((region,i)=>({region,action:campaign.support[i]}));
const live=campaign.regions.map((region,i)=>({region,next:campaign.regions[(i+1)%6],clearAt:i*5,firstAt:i*5+1,secondAt:i*5+2,interference:0,interruptedAt:null}));
const victory={sceneId:"finale:B-03",operation:"battle:central-echo",region:"finale",participants:replies,replies:live,stableAt:30,verified:true,outcome:"win",token:shared.capture()};
assert.equal(shared.commitFinaleVictory({...victory,replies:[]}).ok,false);
const beforeVictory=JSON.stringify(active),beforeEvents=events;
assert.equal(shared.commitFinaleVictory({...victory,region:"garden"}).ok,false);
assert.equal(shared.commitFinaleVictory({...victory,region:"starfall"}).ok,false);
active.resonanceExploration.location="harbor";assert.equal(shared.commitFinaleVictory(victory).ok,false);active.resonanceExploration.location="finale";
const badReplies=replies.map((reply,i)=>i===5?{...reply,action:"invalid"}:reply);
assert.equal(shared.commitFinaleVictory({...victory,participants:badReplies}).ok,false);
assert.equal(JSON.stringify(active),beforeVictory);
failSave=true;
assert.equal(shared.commitFinaleVictory(victory).reason,"quota");
assert.equal(JSON.stringify(active),beforeVictory);
assert.equal(events,beforeEvents);
failSave=false;
assert.ok(shared.commitFinaleVictory(victory).ok);
assert.deepEqual(shared.snapshot().support,campaign.regions);
assert.ok(shared.snapshot().evidence["finale:B-03"].includes("battle:central-echo"));
assert.equal(events,beforeEvents+1);
assert.equal(shared.commitFinaleVictory(victory).ok,false);
assert.deepEqual(active.resonanceExploration.interactions["finale:B-03:live-replies"].replies,live);
console.log("Finale B-03 replies and victory commit atomically.");
