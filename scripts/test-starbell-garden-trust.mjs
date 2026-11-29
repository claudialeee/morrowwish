// Targeted regression for private garden visits and stationary residents.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {campaign} from '../public/cat-bond/js/resonance/campaign.mjs';
import {makeEngine} from '../public/cat-bond/js/resonance/engine.mjs';
import {gardenSecrets,gardenTrustDialogue,gardenTrustReady,gardenFeaturedVisitor} from '../public/cat-bond/js/resonance/garden-trust.mjs';
const end=makeEngine(campaign).snapshot();
end.completed=campaign.scenes.map(x=>x.id);end.scene=campaign.scenes.at(-1).id;end.cursor=campaign.scenes.at(-1).lines.length;
end.sanctuaries=[...campaign.regions];end.melodies=[...campaign.regions];end.support=[...campaign.regions];
for(const scene of campaign.scenes){const ev=scene.requires.filter(x=>/^(repair|melody):/.test(x));if(ev.length)end.evidence[scene.id]=ev;}
for(const id of Object.keys(gardenSecrets)){
 const a=campaign.ambient.find(x=>x.npc===id&&!x.before);assert.ok(a);
 const slot=makeEngine(campaign,end),r=slot.ambient(a.id,a.operation);
 assert.ok(r.ok);assert.equal(r.state.trust[id],2);assert.ok(r.state.gardenInvited.includes(id));
 assert.equal(slot.ambient(a.id,a.operation).ok,false);
 assert.ok(slot.completeGardenTrust(id).ok);
 assert.equal(makeEngine(campaign,slot.snapshot()).completeGardenTrust(id).ok,false);
 assert.ok(gardenSecrets[id].length===3&&gardenSecrets[id].every(x=>x.length===2&&x.every(Boolean)));
}
for(const id of Object.keys(gardenSecrets)){const turns=gardenTrustDialogue(id);assert.equal(turns[0].speaker,id);assert.equal(turns.at(-1).speaker,"player");assert.deepEqual(turns.filter(x=>x.speaker===id).map(x=>x.text),gardenSecrets[id]);for(let j=0;j<turns.length;j++){assert.ok(turns[j].text.every(Boolean));if(turns[j].speaker===id&&/[？?]$/.test(turns[j].text[0]))assert.equal(turns[j+1]?.speaker,"player",id+" question needs reply");}}
const all={...end,trust:Object.fromEntries(Object.keys(gardenSecrets).map(id=>[id,2])),ending:true};
assert.equal(new Set(Array.from({length:13},(_,i)=>gardenFeaturedVisitor(campaign,all,i+1))).size,13);
assert.equal(gardenTrustReady(campaign,{...all,completed:[]},"qilan"),true);
assert.equal(gardenTrustReady(campaign,{...all,trust:{qilan:1},completed:[]},"qilan"),false);
assert.equal(gardenTrustReady(campaign,{...all,completed:["sky:S-05","library:M-03"]},"muling"),false);
const legacy=makeEngine(campaign).snapshot(),idx=campaign.scenes.findIndex(x=>x.id==="harbor:H-05")+1;
legacy.completed=campaign.scenes.slice(0,idx).map(x=>x.id);legacy.scene=campaign.scenes[idx].id;legacy.cursor=0;
delete legacy.gardenTrustVersion;legacy.trust.qilan=1;legacy.ambientDone.push(campaign.ambient.find(x=>x.npc==="qilan").id);
const migrated=makeEngine(campaign,legacy);assert.equal(migrated.snapshot().trust.qilan,2);
assert.ok(migrated.syncGardenTrust().ok);assert.equal(migrated.syncGardenTrust().ok,false);
assert.equal(makeEngine(campaign,migrated.snapshot()).snapshot().trust.qilan,2);
const source=fs.readFileSync(new URL('../public/cat-bond/js/world.js',import.meta.url),'utf8');
const start=source.indexOf('class CatEntity {'),stop=source.indexOf('\n  mood()',start);
const C=vm.runInNewContext(source.slice(start,stop)+'\n}\nCatEntity',{window:{__CAT_BOND_CANONICAL_ACTIVE__:true},gardenGround:(W,H)=>({left:40,right:W-40,top:100,bottom:H-40})});
const cat=new C({joy:70,hunger:80},800,500);
Object.assign(cat,{x:300,y:250,pose:'walk',vx:65,vy:30,walkVX:35,walkVY:15,motion:1});
for(let i=0;i<600;i++)cat.update(1/60,null);
assert.equal(cat.x,300);assert.equal(cat.y,250);assert.equal(cat.pose,'idle');assert.equal(cat.motion,0);
cat._gardenPlayerControlled=true;cat._gardenManualTarget={x:450,y:300};
for(let i=0;i<90;i++)cat.update(1/60,null);
assert.ok(Math.hypot(cat.x-450,cat.y-300)<=3);assert.equal(cat.motion,0);
cat._gardenPlayerControlled=false;cat._buildTarget={};cat.vx=-50;cat.vy=0;cat.pose='walk';cat.timer=2;
const x=cat.x;cat.update(.05,null);assert.ok(cat.x<x);
console.log('PASS: 13 bilingual private conversations, legacy save, repeat protection, visit rotation, 600 stationary frames and explicit movement.');
