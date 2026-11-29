import assert from "node:assert/strict";
import {libraryPuzzle,advanceLibrary,libraryWords} from "../public/cat-bond/js/resonance/library-mechanisms.mjs";
for(const order of [[0,1],[1,0],[0,1,2],[2,0,1],[1,2,0]]){const p=libraryPuzzle("explore:routing-record",null);assert.equal(advanceLibrary(p,3),false);for(const i of order){assert.equal(advanceLibrary(p,i),false);assert.equal(advanceLibrary(p,i),false);}assert.equal(p.seen.length,order.length);assert.equal(advanceLibrary(p,3),true);assert.equal(p.question,3);assert.deepEqual(p.values,[0]);assert.equal(libraryWords(p)[2].length,4);}
console.log("PASS: both required records must be inspected; route map is optional before confronting Luna");

import {campaign} from "../public/cat-bond/js/resonance/campaign.mjs";
import {makeEngine} from "../public/cat-bond/js/resonance/engine.mjs";
import {createExplorer,layouts} from "../public/cat-bond/js/resonance/world-exploration.mjs";
import {createWorldBridge} from "../public/cat-bond/js/resonance/world-bridge.mjs";
const scene=campaign.scenes.find(x=>x.id==="library:M-04"),op="explore:routing-record",point=layouts.library.features[op];
const story=makeEngine(campaign).snapshot();story.scene=scene.id;story.completed=campaign.scenes.slice(0,campaign.scenes.indexOf(scene)).map(x=>x.id);
const root={resonance:story,cats:[],dex:{},coins:0,fish:0,resonanceExploration:{location:"library",positions:{},interactions:{},pickups:{}}};
const State={S:root,activeSlot:()=>"direct-ledger",save:()=>({ok:true})},bridge=createWorldBridge(State);
assert.ok(bridge.enter("library").ok);
const explorer=createExplorer(bridge,"library",{adventureActions:true});
assert.equal(explorer.interact(op).ok,false,"reading requires actual arrival");
assert.ok(explorer.walk(...point));for(let i=0;i<1000&&explorer.moving;i++)explorer.tick(.05);
assert.ok(explorer.near(point));
const result=explorer.interact(op);assert.ok(result.ok,JSON.stringify(result));assert.equal(explorer.puzzle,null,"no click-through puzzle");
assert.deepEqual(root.resonanceExploration.interactions[scene.id+":"+op],{read:true});assert.ok(bridge.view().lineReady);
assert.equal(root.coins,8);assert.equal(root.fish,1);assert.equal(explorer.interact(op).ok,false);assert.equal(root.coins,8);
assert.ok(createWorldBridge(State).view().lineReady,"direct record and dialogue survive reload");
console.log("PASS: real arrival, one-step borrowing-record interaction, atomic save, no puzzle and no duplicate rewards");
