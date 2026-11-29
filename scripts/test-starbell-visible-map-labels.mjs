import assert from 'node:assert/strict';
import {layoutVisibleMarkerLabels,markerMetrics,pickMarker} from '../public/cat-bond/js/resonance/map-affordances.mjs';
const viewport={x:120,y:120,w:300,h:500};
const marks=[{x:122,y:122,k:'npc',t:'Talk to Luna',main:true,target:[.2,.2]},{x:415,y:610,k:'star',t:'The last lock',main:true,target:[.8,.8]},{x:20,y:20,k:'star',t:'Offscreen',optional:true,target:[0,0]}];
const placed=layoutVisibleMarkerLabels(marks,markerMetrics(390,1.5,540),(t,f)=>t.length*f*.52,viewport);
assert.equal(placed.length,2);
for(const m of placed){
 const q=m.rect;assert.ok(q&&q.x>=viewport.x&&q.y>=viewport.y&&q.x+q.w<=viewport.x+viewport.w&&q.y+q.h<=viewport.y+viewport.h);
 assert.equal(pickMarker(placed,q.x+q.w/2,q.y+q.h/2)?.target,m.target);
}
console.log('Portrait viewport marker geometry PASS');
