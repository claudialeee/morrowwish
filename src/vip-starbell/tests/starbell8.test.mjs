// VIP Starbell starbell-8a: director 16:07Z items 1-3 (stranger F ad7f921e). Item 1's label pin is a behaviour check on the real layout code.
// SB7_ROOT may point at another checkout's src/vip-starbell/game (red-first run against a2dd44470).
import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';import {fileURLToPath,pathToFileURL} from 'node:url';
const root=process.env.SB7_ROOT||path.join(path.dirname(fileURLToPath(import.meta.url)),'../game');
const src=f=>fs.readFileSync(path.join(root,f),'utf8');
let n=0,failed=0;const all=!!process.env.SB7_ALL;const check=async(name,fn)=>{try{await fn();n++;if(all)console.log('PASS '+name);}catch(e){e.message=name+': '+e.message;if(!all)throw e;failed++;console.log('FAIL '+e.message.split('\n')[0]);}};
const wr=src('js/resonance/world-runtime.mjs'),rc=src('js/resonance/regional-combat.mjs'),sg=src('js/sunlit-garden.js'),css=src('css/vip-polish.css');
await check('item 1: talk bubbles stay pinned on or just above their sprites, even in a crowd (390 px, 1.65 zoom)',async()=>{
 const {layoutMarkerLabels,markerMetrics}=await import(pathToFileURL(path.join(root,'js/resonance/map-affordances.mjs')).href);
 const metrics=markerMetrics(390,1.65),measure=(t,fs)=>t.length*fs*.6;
 // Windchime-like crowd: five residents within a small square, plus the main target.
 const npcs=[[470,300,'Alder',true],[500,310,'Skye'],[440,320,'Gran'],[520,290,'Luna'],[480,340,'Moss']].map(([x,y,t,main])=>({k:'npc',x,y,t,main:!!main}));
 const out=layoutMarkerLabels(npcs,metrics,measure);
 for(const m of out){const [ox,oy]=m.origin,b=m.bubble;assert.ok(b,'bubble for '+m.t);
  const cx=b.x+b.w/2,cy=b.y+b.h/2;
  assert.ok(cy<=oy+1,m.t+': bubble sits below its sprite ('+Math.round(cy)+' > '+oy+')');
  assert.ok(Math.hypot(cx-ox,cy-oy)<=3*b.h,m.t+': bubble floats '+Math.round(Math.hypot(cx-ox,cy-oy))+' world px from its sprite');}});
await check('item 1: a Windchime NPC tap (sprite or 「! 名字」 label) opens the talk in place, with no walk and no camera move',()=>{
 assert.match(wr,/const talkHere=\(p,fn\)=>\{dropPending\(\);fn\(\);\};\(region==="harbor"\?talkHere:go\)\(npc\.point,/);});
await check('item 2: the lunge banner shows only from wind-up to resolve, at the top edge, in at most 2 short lines',()=>{
 assert.doesNotMatch(rc,/L\.phase==="idle"&&!b\._postLungeDone\)\{lungeCall\(b,true\)/);
 assert.match(rc,/\(r\.lunge\.phase==="glow"\|\|r\.lunge\.phase==="dash"\)\)\)\)lungeCall\(b,false\)/);
 assert.match(css,/html #battle-ui #sb-lunge-call\{top:calc\(env\(safe-area-inset-top,0px\) \+ 96px\)!important;bottom:auto!important/);
 assert.match(rc,/"⚠ 它要扑来！点「闪避」","⚠ It will lunge! Tap Dodge"/);});
await check('item 3: an exit-sign tap gives a pressed state at once and changes the scene within 0.3 s, with no hold',()=>{
 assert.match(sg,/const EXIT_TAP_MS=(\d+);/);assert.ok(+sg.match(/const EXIT_TAP_MS=(\d+);/)[1]<=300);
 assert.match(sg,/function walkGardenExit\(\)\{const p=gardenExit\(\);if\(!p\)return false;const r=game\.yardWalkTo\(p\.x,p\.y,crossGardenExit\);if\(r\)exitTapFx\(\);return r;\}/);
 assert.match(css,/\.sg-chapter-exit\.sg-exit-tapped\{animation:sbExitTap/);});
if(failed){console.log(failed+' failed');process.exit(1);}console.log('starbell8: '+n+' passed');
