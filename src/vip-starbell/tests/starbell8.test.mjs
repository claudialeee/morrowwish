// VIP Starbell starbell-8: director 16:07Z items 1-3 (8a) and 4-10 (stranger F ad7f921e). Item 1's label pin is a behaviour check on the real layout code.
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
 assert.match(wr,/const talkHere=\(p,fn\)=>\{if\(dialoguePaused\(\)\|\|game\?\.battle\)return;dropPending\(\);fn\(\);\};/);
 assert.match(wr,/pendingInvites\(\)\.some\(n=>n\.id===npc\.id\);\(region==="harbor"&&!needsWalk\?talkHere:go\)\(npc\.point,/);});
await check('item 2: the lunge banner shows only from wind-up to resolve, at the top edge, in at most 2 short lines',()=>{
 assert.doesNotMatch(rc,/L\.phase==="idle"&&!b\._postLungeDone\)\{lungeCall\(b,true\)/);
 assert.match(rc,/\(r\.lunge\.phase==="glow"\|\|r\.lunge\.phase==="dash"\)\)\)\)lungeCall\(b,false\)/);
 assert.match(css,/html #battle-ui #sb-lunge-call\{top:calc\(env\(safe-area-inset-top,0px\) \+ 196px\)!important;bottom:auto!important/);/* starbell-9c: below the team cards */
 assert.match(rc,/"⚠ 它要扑来！点「闪避」","⚠ It will lunge! Tap Dodge"/);});
await check('item 3: an exit-sign tap gives a pressed state at once and changes the scene within 0.3 s, with no hold',()=>{
 assert.match(sg,/const EXIT_TAP_MS=(\d+);/);assert.ok(+sg.match(/const EXIT_TAP_MS=(\d+);/)[1]<=300);
 assert.match(sg,/exitMarker\.onclick=tapGardenExit;/);assert.match(sg,/function tapGardenExit\(e\)\{[\s\S]*?m\.classList\.add\('sg-exit-tapped'\);\}game\._yardArrival=null;/);assert.match(sg,/const gate=gardenExit\(\);if\(gate&&Math\.hypot\(x-gate\.x,y-gate\.y\)<30\)return tapGardenExit\(\);/);assert.doesNotMatch(sg.match(/function tapGardenExit[\s\S]*?return true;\}/)[0],/yardWalkTo/);
 assert.match(css,/\.sg-chapter-exit\.sg-exit-tapped\{animation:sbExitTap/);});
const bj=src('js/battle.js'),wl=src('js/rpg/wild-loop.mjs');
await check('item 4: a press on the stick ring walks the cat in the move lesson, and one hold never finishes two lessons',()=>{
 assert.match(bj,/else if \(joy && joy\.active && f === this\.me\(\) && this\._guidedGuardian && this\.coach\?\.steps\[this\.coach\.i\]\?\.key === 'move'\)/);
 assert.match(bj,/if\(step\.key==='move'\)\{this\._coachAttacked=0;this\._coachNeedRelease=!!this\.game\.mouse\?\.down;\}/);
 assert.match(bj,/if \(f === this\.me\(\) && !this\._coachNeedRelease\) this\._coachAttacked =/);
 assert.match(bj,/if \(this\._coachNeedRelease && !this\.game\.mouse\?\.down\) this\._coachNeedRelease = false;/);});
await check('item 5: the new slot-2 button (守护) gets a one-line lesson in its first fight, until tapped or the fight ends',()=>{
 assert.match(wl,/newSkillLesson\(b,"mv-e",SLOT2\.lesson\(b\._vipSlot2\)\)/);/* starbell-9c fix 5: slot 2 is taught in wild fight 3 */assert.match(wl,/lesson:n=>\["新按钮「"\+n\+"」：点一下试试它","New button "\+n\+": tap it once to try it"\]/);
 assert.match(wl,/r=fin\.call\(this,w,\.\.\.rest\);this\._vipLessonDone\?\.\(\);/);assert.match(css,/#sb-new-skill\{position:absolute/);});
await check('item 6: the first 听铃 / 回响! is explained in one line, once per save',()=>{
 assert.match(rc,/const ECHO_TELL=\["星铃：守卫铃响第一声时显示「听铃」，变成「回响！」时点它回应"/);
 assert.match(rc,/if\(\(state==="armed"\|\|state==="now"\)&&!b\._echoTold\)\{b\._echoTold=true;const R=window\.State\?\.S\?\.vipRpg;if\(R&&!R\.echoTold\)/);});
const nw=src('js/resonance/npc-world.mjs'),bt=src('js/resonance/bell-tones.mjs');
await check('item 7: Luna no longer points at an unmarked fish cake',()=>{assert.doesNotMatch(nw,/花园里有块鱼饼，带上吧/);assert.doesNotMatch(nw,/There's a fish cake in the garden/);});
await check('item 8: a 你 / You tag sits on the player cat in Windchime before the first win',()=>{assert.match(wr,/if\(reg==="harbor"&&!State\.S\?\.vipRpg\?\.firstWin\)\{const yp=project\(explorer\.position,explorer\.routeSegment\),t=tr\("你","You"\)/);});
await check('item 9: en plain words for Cache, Lantern and the out-of-tune bell',()=>{assert.match(wr,/tr\("宝藏","Treasure"\)/);assert.match(wr,/"Town bell out of tune · fix it later"/);assert.match(bt,/name:\["灯音","Lantern tone"\]/);assert.doesNotMatch(wr,/Chimes confused/);});
await check('item 10 (B1): no wild-cat "Challenge" label in Windchime before the first win',()=>{assert.match(wr,/&&\(reg!=="harbor"\|\|State\.S\?\.vipRpg\?\.firstWin\)\)\{\/\* starbell-8 item 10/);});
const nwl=src('js/resonance/npc-world.mjs');
await check('line 0: the garden warning is one line, opens only after the bell card, and fight 1 starts with the bell card closed',()=>{
 assert.match(nwl,/\["暮铃","Luna","小心——铃声会把它引来！","Careful! The bell will draw it here!","迎战","Fight it"\]/);
 assert.match(nwl,/const intro=document\.getElementById\("cb-player-first-intro"\),busy=/);
 assert.match(nwl,/function fightFirstGo\(\)\{const g=window\.__game;closeBellCard\(\);/);
 assert.match(wr,/fightFirst\?\.\(\)\)\{window\.CatBondTitlePrologue\?\.dispose\?\.\(\);document\.getElementById\("cb-player-first-intro"\)\?\.remove\(\);/);});
await check('starbell-9 range cue: a basic fired from beyond reach shows the reach ring and a "too far" line',()=>{
 assert.match(bj,/if \(f === this\.me\(\)\) \{ const far = this\.rangeCue\(f, !!auto\); if \(far && this\._guidedGuardian && this\._firstSafe\) \{ if \(!auto && this\.coach\?\.steps\[this\.coach\.i\]\?\.key !== 'move'\) this\.dashIn\(f\); return; \} \}/);
 assert.match(bj,/rangeCue\(f,quiet\)\{[\s\S]*?if\(d<=reach\)return false;if\(quiet\)return true;[\s\S]*?vfx\?\.ring\?\.\(f\.x,f\.y,\{r0:reach[\s\S]*?'Too far: get closer':'太远：走近一点'/);});
await check('starbell-9 line 1: loop fights have no passive Ultimate charge; a clean lunge dodge is +25 and a hit is -15',()=>{
 assert.match(bj,/if \(!this\._vipWild\) this\.gainUlt\(8 \* dt\);/);
 assert.match(rc,/if\(b\._vipWild\)\{const u0=b\.ult\|\|0;if\(hit\)b\.ult=Math\.max\(0,u0-15\);else b\.gainUlt\?\.\(25\);/);});
await check('starbell-9 item 5: an Ultimate tap before the meter is full says why and how to fill it',()=>{assert.match(bj,/必杀还没充满（'\+pct\+'\/100）：出招和闪避会充能/);assert.match(bj,/Ultimate not full yet \('\+pct\+'\/100\): attack and dodge to fill it/);});
await check('director 18:03Z lines 1-3: far taps refused in fight 1, one-meaning exit sign, Continue pinned at 320',()=>{
 assert.match(bj,/if \(f === this\.me\(\)\) \{ const far = this\.rangeCue\(f, !!auto\); if \(far && this\._guidedGuardian && this\._firstSafe\) \{ if \(!auto && this\.coach\?\.steps\[this\.coach\.i\]\?\.key !== 'move'\) this\.dashIn\(f\); return; \} \}/);
 assert.match(bj,/走近它才打得到/);
 assert.match(sg,/after=won&&!v\?\.ending&&v\?\.current\?\.chapter==='harbor';/);assert.match(sg,/!\(after\|\|\(before&&won\)\)/);
 assert.match(css,/\.sg-chapter-exit\{min-height:44px!important/);assert.match(css,/#sb-rpg-card \.rc-box>\.rc-go\{position:sticky;bottom:0/);});
await check('director 18:03Z line 7: the Duo-ready line waits for its visible button and never stacks on a new-skill lesson',()=>{const gj=src('js/game.js');
 assert.match(gj,/const btn=document\.getElementById\('duo-burst'\),shown=btn&&!btn\.hidden&&btn\.getClientRects\(\)\.length>0/);
 assert.match(gj,/if\(b0\.duoUses>0\)return;[^\n]*?if\(!b0\.duoReady\?\.\(\)\|\|!shown\|\|document\.getElementById\('sb-new-skill'\)\|\|performance\.now\(\)-\(this\._lastCombatNoticeAt\|\|0\)<950\)\{if\(\(b0\._duoSayTries=\(b0\._duoSayTries\|0\)\+1\)<40\)setTimeout\(say,500\);return;\}/);});
await check('director 18:03Z line 7b: the lunge stake text matches the meter (full only in fight 1; +25 / -15 in loop fights)',()=>{
 assert.match(rc,/c\.textContent=tr\(guidedFirst\(b\)\?\["圈合上时闪：它晕住 3 秒[^\]]*\]:(?:\/\*[^*]*\*\/)?b\._vipWild\?\["躲开：必杀最多 \+25 · 被扑中：掉血，必杀最多 −15","Dodge it: up to \+25 Ultimate · Get hit: lose HP and up to 15 Ultimate"\]/);});
await check('review s9 r1: auto-fire never raises the range cue; loop fights get the lunge; depart-phase garden still reaches fight 1',()=>{
 assert.match(bj,/this\.fireBasic\(undefined, undefined, !\(m\.down \|\| K\['j'\]\)\);/);assert.match(bj,/this\.fireBasic\(f,aim,true\);/);
 assert.match(rc,/const lungeFight=[^;]*\|\|!!b\._vipWild;/);assert.match(rc,/if\(guidedFirst\(b\)\|\|b\._vipWild\)lungeCall\(b,true\);/);
 assert.match(sg,/function pointGardenExit\(\)\{const p=gardenExit\(\);if\(!p\)return departToFight\(\);/);assert.match(sg,/!v\.openingMet[^;]*;leaveFade\(\);return game\.openWorldMap\('harbor'\)===true;\}/);});
await check('starbell-9 lane 18:30Z: a far tap in fight 1 dashes in (glide only, no contact hit)',()=>{
 assert.match(bj,/dashIn\(f\)\{[\s\S]*?go=d-reach\+10;if\(go<=0\)return false;[\s\S]*?f\._dashIn=true;/);assert.match(bj,/if \(f\.pounce && !f\._dashIn\) \{/);});
await check('review s9 r2: fight-1-only refusal, no dash overshoot, own-cat lunge stake in loop fights, dash-in is not a dodge, floor refusal',()=>{
 assert.match(bj,/if \(f\.dashT > 0 && !mx && !my && !f\._dashIn\)/);assert.match(bj,/this\._guidedGuardian && this\._firstSafe && this\.atGuidedFloor\(\)/);
 assert.match(rc,/const meHit=!L\.safe\.has\(me\)&&Math\.hypot\(me\.x-L\.tx,me\.y-L\.ty\)<=LUNGE\.radius;if\(b\._vipWild\)hit=meHit;/);assert.match(rc,/\(f\.dashT>0&&!f\._dashIn\)\)L\.safe\.add\(f\)/);});
await check('review s9 r3: the cue runs in every fight; the attack lesson hit is never floor-refused',()=>{assert.match(bj,/atGuidedFloor\(\)\{if\(this\.coach\?\.steps\[this\.coach\.i\]\?\.key==='attack'\)return false;/);});
await check('review s9 r4: floor named before range, attack-lesson hit drops one floor, lunge pinned to its lunger',()=>{
 assert.match(bj,/this\.atGuidedFloor\(\)\) \{ if \(!auto\) this\.floorCue\(f\); return; \}\n    if \(f === this\.me\(\)\) \{ const far = this\.rangeCue/);
 assert.match(bj,/this\.coach\.steps\[this\.coach\.i\]\?\.key==='attack'&&!\(this\._coachAttacked>=1\)\?1:0/);
 assert.match(rc,/L\.phase="glow";L\.e=e;/);assert.match(rc,/\(r\.lunge\.e&&!r\.lunge\.e\.alive\)/);});
if(failed){console.log(failed+' failed');process.exit(1);}console.log('starbell8: '+n+' passed');
