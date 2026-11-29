import assert from 'node:assert/strict';
import {newSpatial,spatialInput,spatialProof,validSpatialProof,tickSpatial,chasePoint,startBridgeWalk,advanceBridgeWalk,bridgeWalkPosition,bridgeReachable,spatialControls,spatialTap,spatialTravelPose,spatialNodes,animateStarPlatforms,chaseVisualY,chaseLogicalY,spatialHelp,forestRescueStaging,paintSpatial} from '../public/cat-bond/js/resonance/canon22-spatial.mjs';
const step=i=>({type:'step',i}),aim=x=>({type:'aim',x}),cross={type:'cross'};
function verify(p){const proof=spatialProof(p);assert.ok(p.solved,p.operation);assert.ok(validSpatialProof(p.operation,proof));assert.equal(validSpatialProof(p.operation,{...proof,trace:[]}),false);return proof;}
{
 const p=newSpatial('puzzle:moonleaf-crossing');assert.deepEqual(bridgeReachable(p),[1]);assert.equal(startBridgeWalk(p,step(4)),false);
 const walk=i=>{assert.ok(startBridgeWalk(p,step(i)));assert.ok(p.walk.duration>=.6);while(p.walk)advanceBridgeWalk(p,.02);};
 walk(1);assert.deepEqual(bridgeReachable(p),[2]);assert.equal(startBridgeWalk(p,step(3)),false);
 walk(2);assert.deepEqual(bridgeReachable(p),[1]);assert.equal(startBridgeWalk(p,step(4)),false);walk(1);
 spatialInput(p,{type:'leaf'});assert.deepEqual(bridgeReachable(p),[3]);assert.ok(spatialControls(p).some(x=>x.action.i===3));
 walk(3);assert.equal(startBridgeWalk(p,step(4)),false);assert.equal(p.solved,false);
 for(const portrait of [true,false]){const {luna,hero,kitten}=forestRescueStaging(portrait);assert.ok(hero[2]>kitten[2]&&luna[2]>kitten[2]);assert.ok(hero[0]-luna[0]>=.10&&kitten[0]-hero[0]>=.075,"Separate actor staging");assert.deepEqual(spatialTap(p,kitten[0],kitten[1],portrait),{type:"rescue"},"Visible kitten stays on real rescue target");}
 spatialInput(p,{type:'rescue'});walk(4);const proof=verify(p);assert.ok(proof.discoveries.includes('rescued-kitten'));assert.ok(proof.discoveries.includes('garden-view'));assert.equal(validSpatialProof(p.operation,{...proof,discoveries:[]}),false);
 const direct=newSpatial('puzzle:moonleaf-crossing');for(const a of [step(1),{type:'leaf'},step(3),{type:'rescue'},step(4)])spatialInput(direct,a);verify(direct);
}
const badRescue=newSpatial('puzzle:moonleaf-crossing');spatialInput(badRescue,{type:'rescue'});assert.equal(badRescue.trace.length,0);
const bell=newSpatial('puzzle:chime-chase');
assert.equal(bell.kind,'bellPattern');
assert.equal(spatialInput(bell,{type:'bell-tile',i:2}),false);assert.equal(bell.patternRound,0);assert.equal(bell.trace.length,0);assert.equal(bell.warning,'bell-mismatch');
assert.equal(spatialTap(bell,.5,.2),null);
for(const i of [1,0,2]){const action=spatialTap(bell,[.23,.5,.77][i],.68);assert.deepEqual(action,{type:'bell-tile',i});spatialInput(bell,action);}
const bp=verify(bell);assert.equal(bp.route,'restored-pattern');assert.equal(bp.frames,0);assert.equal(validSpatialProof(bell.operation,{...bp,trace:[{type:'bell-tile',i:0},...bp.trace.slice(1)]}),false);
assert.equal(validSpatialProof(bell.operation,{...bp,trace:bp.trace.slice(0,2)}),false);
const direct=newSpatial('puzzle:shadow-bridge');for(const [x,y] of [[.19,.48],[.51,.37],[.82,.60]]){const a=spatialTap(direct,x,y);assert.ok(a);spatialInput(direct,a);}assert.equal(direct.discoveries.length,3);spatialInput(direct,spatialTap(direct,.5,.79));verify(direct);
const shadow=newSpatial('puzzle:shadow-bridge');shadow.shadowRevision=2;spatialInput(shadow,cross);assert.equal(shadow.solved,false);
assert.equal(spatialTap(shadow,.5,.9),null);for(let i=0;i<1000;i++)spatialInput(shadow,aim(.19+Math.sin(i)*.03));spatialInput(shadow,aim(.51));spatialInput(shadow,cross);assert.equal(shadow.solved,false);spatialInput(shadow,aim(.68));spatialInput(shadow,aim(.82));spatialInput(shadow,cross);assert.equal(shadow.solved,false);spatialInput(shadow,aim(.18));spatialInput(shadow,cross);assert.equal(shadow.discoveries.length,3);verify(shadow);assert.ok(shadow.trace.length<10);
const lantern=newSpatial('puzzle:lantern-show');spatialInput(lantern,{type:'shape',i:1});spatialInput(lantern,aim(.2));spatialInput(lantern,cross);const show=verify(lantern);assert.equal(show.shape,1);assert.equal(validSpatialProof(lantern.operation,{...show,shape:2}),false);
for(const route of [[1,3,5,7],[2,4,6,7]]){
 const p=newSpatial('puzzle:star-steps');assert.equal(startBridgeWalk(p,step(7)),false);assert.equal(p.node,0);
 const before=spatialNodes(p)[3][1];animateStarPlatforms(p,.1);assert.notEqual(spatialNodes(p)[3][1],before);
 for(const i of route){const q=spatialNodes(p)[i];assert.deepEqual(spatialTap(p,...q),step(i));assert.ok(startBridgeWalk(p,step(i)));advanceBridgeWalk(p,.1);assert.ok(spatialTravelPose(p).lift>0);while(p.walk){animateStarPlatforms(p,.02);advanceBridgeWalk(p,.02);}}
 assert.deepEqual(p.visited,[0,...route]);assert.ok(verify(p).discoveries.some(x=>x.startsWith('starlight-')));
}
console.log('PASS: bell-pattern restoration and invalid proof rejection, forest dead-end, moonleaf switch, mandatory rescue, shadow hunt, theater, moving starstones and forged-proof rejection');

// Every mandatory spatial puzzle has a bounded, optional, proof-valid assisted route.
for(const [op,max] of [['puzzle:chime-chase',3],['puzzle:moonleaf-crossing',6],['puzzle:shadow-bridge',6],['puzzle:star-steps',3]]){const p=newSpatial(op);let n=0;while(!p.solved&&n<max){const a=spatialHelp(p);assert.ok(a,op+' help');spatialInput(p,a);n++;}assert.ok(p.solved,op+' assisted path');verify(p);assert.equal(spatialHelp(p),null);}
const detour=newSpatial('puzzle:moonleaf-crossing');spatialInput(detour,step(1));spatialInput(detour,step(2));for(let i=0;i<6&&!detour.solved;i++)spatialInput(detour,spatialHelp(detour));verify(detour);console.log('PASS bounded assisted paths, actual evidence, optional detour recovery');

// Render both star routes at both aspect ratios, verify actual renderer calls
// and ensure presentation cannot silently change the puzzle proof/state.
for(const [W,H] of [[1280,800],[390,844]])for(const route of [[1,3,5,7],[2,4,6,7]]){
 const p=newSpatial('puzzle:star-steps'),calls=[];
 const gradient={addColorStop(){}};
 const ctx=new Proxy({}, {get:(o,k)=>k in o?o[k]:(...a)=>{calls.push([k,...a]);return k==='createRadialGradient'?gradient:undefined;}});
 const render=()=>{const before=structuredClone(p);calls.length=0;let cat=0;paintSpatial(ctx,p,W,H,'en',()=>cat++,null,0,true);assert.deepEqual(p,before,'Rendering changed puzzle state');assert.equal(cat,1);assert.ok(calls.some(x=>x[0]==='fillText'));assert.ok(calls.some(x=>x[0]==='ellipse'));};
 render();for(const i of route){assert.ok(startBridgeWalk(p,step(i)));render();while(p.walk)advanceBridgeWalk(p,.1);render();}
 verify(p);
}
console.log('PASS star-step rendering, two routes and two aspect ratios');
