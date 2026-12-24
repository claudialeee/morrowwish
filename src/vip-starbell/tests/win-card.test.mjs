// VIP Starbell RPG win card (RPG-CORE rev 3): what each won fight shows, in order. Pure planCard; no DOM.
import assert from 'node:assert/strict';import fs from 'node:fs';import {fileURLToPath} from 'node:url';
globalThis.State={xpToNext:l=>20+l*l*8,save(){return {ok:true};}};
const W=await import('../game/js/rpg/win-card.mjs');
let n=0;const check=(name,fn)=>{fn();n++;};
const hero=(level,xp)=>({cats:[{protagonist:true,level,xp}]});
check('first win: growth, the memory line, a forced pick of 2 talents when a point waits, the cliffhanger and the Windchime goal',()=>{
 const S=hero(2,7);globalThis.State.S=S;const c=W.planCard(S,{libraryEncounter:{region:"harbor"},regionalCombat:{region:"harbor"}},{level:1,xp:0});
 assert.equal(c.first,true);assert.equal(c.growth.up,true);assert.equal(c.growth.level,2);assert.equal(c.growth.left,52-7);
 assert.deepEqual(c.memory,[...W.MEMORY.first]);assert.deepEqual(c.cliff,[...W.CLIFF.first]);assert.deepEqual(c.talent,[],'no talent pick on the first win: 回响 is not taught yet (director 09:38Z)');assert.equal(c.waiting,true,'the waiting talent point is shown');assert.ok(W.WAITING[0].includes('+1')&&W.WAITING[1].includes('+1'));assert.deepEqual(c.goal,[...W.GOAL.any],"the Next line is the live main quest (scorer B afa36e3f #1)");
});
check('a later wild win: growth and a goal only (no memory, no cliffhanger); no talent cards without a point',()=>{
 const S={...hero(1,10),vipRpg:{v:1,firstWin:1}};globalThis.State.S=S;const c=W.planCard(S,{},{level:1,xp:0});
 assert.equal(c.first,false);assert.equal(c.memory,null);assert.equal(c.cliff,null);assert.deepEqual(c.talent,[]);assert.equal(c.growth.up,false);assert.deepEqual(c.goal,[...W.GOAL.any]);
});
const {LOCAL_CLIFF}=await import('../game/js/rpg/chapter-pulls.mjs');
check('a later guardian win: the guardian memory; a land-local line before the land\'s bell is done, the next-bell hook after (director 06:00Z N3)',()=>{
 const S={...hero(3,0),vipRpg:{v:1,firstWin:1}};globalThis.State.S=S;const b={libraryEncounter:{region:'forest'},regionalCombat:{region:'forest'}},c=W.planCard(S,b,{level:3,xp:0});
 assert.deepEqual(c.memory,[...W.MEMORY.guardian]);assert.deepEqual(c.cliff,[...LOCAL_CLIFF],'Rootsleep is not done yet');
 const S2={...S,resonance:{completed:['forest:R-04']}};globalThis.State.S=S2;assert.deepEqual(W.planCard(S2,b,{level:3,xp:0}).cliff,[...W.CLIFF.guardian],'after R-04 the hook points at the next bell');});
check('every line is bilingual; the chapter card names six lands; no innerHTML, no drawn art, no duel import',()=>{
 for(const p of [W.MEMORY.first,W.MEMORY.guardian,W.CLIFF.first,W.CLIFF.guardian,W.GOAL.harbor,W.GOAL.any,W.CHAPTER.title,W.CHAPTER.question,W.CHAPTER.ding])assert.ok(p.length===2&&p[0]&&p[1]);
 assert.equal(W.CHAPTER.lands.length,6);
 const src=fs.readFileSync(fileURLToPath(new URL('../game/js/rpg/win-card.mjs',import.meta.url)),'utf8');
 assert.doesNotMatch(src,/innerHTML|<svg|getContext\(|gradient\(/);assert.doesNotMatch(src,/duel\//);
 const html=fs.readFileSync(fileURLToPath(new URL('../game/index.html',import.meta.url)),'utf8');assert.ok(html.includes('js/rpg/win-card.mjs?v=vip-story-14h'));
 assert.match(src,/get\("ringback"\)==="1"/,'the card stays out of the opt-in duel build (same check as ringBackOptIn)');
});
check('Skye: hurt and refusing after the bell-room fight (director 09:38Z); two picks, each echoed in her join line at the chapter end',()=>{
 assert.equal(W.SKYE.picks.length,2);for(const p of W.SKYE.picks){assert.ok(W.SKYE.after[p.id]?.length===2);assert.ok(W.CHAPTER.echo[p.id]?.length===2,'echo for '+p.id);}
 assert.match(W.SKYE.hurt[0],/不去了/);assert.match(W.SKYE.hurt[1],/not coming/);assert.doesNotMatch(W.CHAPTER.skye[1][0],/我也去/,'she joins in H-05 itself, not twice');
 const src=fs.readFileSync(fileURLToPath(new URL('../game/js/rpg/win-card.mjs',import.meta.url)),'utf8');
 assert.match(src,/harbor:H-04/);assert.match(src,/harbor:H-05/);assert.match(src,/go\.disabled=true/,'no default pick');
});
check('review r2: a veteran (level 2+) never gets the first-win memory; stale wins and boot/slot-load events show no card; the old picker waits for the card',()=>{
 const S=hero(4,0);globalThis.State.S=S;const c=W.planCard(S,{},{level:4,xp:0});assert.equal(c.first,false);assert.equal(c.memory,null);
 const src=fs.readFileSync(fileURLToPath(new URL('../game/js/rpg/win-card.mjs',import.meta.url)),'utf8');
 assert.match(src,/pending=null;return start\.apply/,'a new fight drops a waiting card');assert.match(src,/<15000\)\{pending\.saw=true/,'only a win whose result panel opened gets a card');
 assert.match(src,/g\?\.scene==="battle"/,'never over a live fight');assert.match(src,/if\(!prev\)\{/,'the first event per save (boot, slot load) only records');assert.match(src,/fresh\("harbor:H-04"\)/);assert.match(src,/fresh\("harbor:H-05"\)/);
 const bt=fs.readFileSync(fileURLToPath(new URL('../game/js/resonance/bell-talents.mjs',import.meta.url)),'utf8');assert.match(bt,/#sb-rpg-card"\)/,'the old picker never opens under the card');
});
check('supervisor 09:10Z: a first win on a wild cat gets no first-win memory or Gran goal',()=>{const S=hero(1,30);globalThis.State.S=S;const c=W.planCard(S,{},{level:1,xp:0});assert.equal(c.first,false);assert.equal(c.memory,null);assert.deepEqual(c.goal,[...W.GOAL.any]);});
check('starbell-5: every win names the next unlock and how far away it is; it moves on as the save grows',()=>{
 assert.match(W.nextUnlock({vipRpg:{firstWin:1}})[0],/第二个技能槽.*2 场/);
 assert.match(W.nextUnlock({vipRpg:{firstWin:1,slot2:1,wild:1}})[1],/Skye/);
 assert.match(W.nextUnlock({vipRpg:{firstWin:1,slot2:1,wild:2},cats:[{storyActor:'qilan'}],resonance:{completed:['harbor:H-05']},vipGuardianBells:{bellhouse:2}})[0],/●●●（现在 2\/3）/);
 assert.equal(W.nextUnlock({vipRpg:{firstWin:1,slot2:1,wild:2},cats:[{storyActor:'qilan'}],resonance:{completed:['harbor:H-05']},vipGuardianBells:{bellhouse:3}}),null);
 for(const S of [{vipRpg:{firstWin:1}},{vipRpg:{firstWin:1,slot2:1,wild:1}},{vipRpg:{wild:2},cats:[{storyActor:'qilan'}],resonance:{completed:['harbor:H-05']}}]){const u=W.nextUnlock(S);assert.match(u[0],/[\u4e00-\u9fff]/);assert.doesNotMatch(u[1],/[\u4e00-\u9fff]/);}
});
check('starbell-5: the title recap is one line from the last card, in the player\'s language; bad data shows nothing',()=>{
 const raw=JSON.stringify(['阿婆的铃穗还差一个','Gran is one tassel short']);
 assert.equal(W.recapLine(raw,true),'上次：阿婆的铃穗还差一个');assert.equal(W.recapLine(raw,false),'Last time: Gran is one tassel short');
 assert.equal(W.recapLine('nope',true),'');assert.equal(W.recapLine(null,false),'');assert.equal(W.recapLine('["x"]',true),'');
});
check('starbell-5: Skye joining tells the player how to use her; review r5 #12 veteran saves skip the starter fights',()=>{
 assert.match(W.CHAPTER.joined[0],/栖蓝加入了队伍/);assert.match(W.CHAPTER.joined[1],/tap her portrait/);
 const src=fs.readFileSync(fileURLToPath(new URL('../game/js/rpg/win-card.mjs',import.meta.url)),'utf8');assert.match(src,/R\.wild=Math\.max\(R\.wild\|0,2\)/);
});
check('starbell-5: a level-up names what grew, and nothing shows without a level-up',()=>{
 assert.deepEqual(W.gainsOf({pow:5,agi:6,vit:7},{pow:6,agi:6,vit:8}),[['力量 +1','Power +1'],['体力 +1','Vitality +1'],['生命 +8','HP +8']]);
 const S={cats:[{protagonist:true,level:3,xp:2,stats:{pow:6,agi:7,vit:8}}]};globalThis.State.S=S;
 assert.equal(W.growthOf(S,{level:2,xp:40,stats:{pow:5,agi:7,vit:7}}).gains.length,3);assert.deepEqual(W.growthOf(S,{level:3,xp:0,stats:{pow:5,agi:7,vit:7}}).gains,[]);
});
check('starbell-5: a wild cat in a region carries the regional kit but is no guardian (no memory line); the Next line is never a fixed place',()=>{
 const S={...hero(2,5),vipRpg:{v:1,firstWin:1}};globalThis.State.S=S;const c=W.planCard(S,{regionalCombat:{region:'harbor'}},{level:2,xp:0});
 assert.equal(c.memory,null);assert.equal(c.cliff,null);assert.deepEqual(c.goal,[...W.GOAL.any]);
});
check('starbell-5 r7: the card opens on Victory, folds extras into Details, keeps the did line on the face and reads the visible main-quest button; only the first coached guardian fight gets the scripted lunge',()=>{
 const rd=f=>fs.readFileSync(fileURLToPath(new URL(f,import.meta.url)),'utf8');const src=rd('../game/js/rpg/win-card.mjs'),rc=rd('../game/js/resonance/regional-combat.mjs'),bt=rd('../game/js/battle.js');
 assert.match(src,/"details","rc-more"/);assert.match(src,/\["胜利！","Victory! "\]/);assert.match(src,/if\(card\.did\)face\.append/);/* starbell-10: the first card folds did into Details (face=more) */assert.match(src,/const F=!!card\.first,face=F\?more:box;/);assert.match(src,/\[data-next-scene\]\[data-quest-kind="main"\]/);assert.match(src,/if\(!goalEl\.isConnected\)/);
 assert.match(rc,/const guidedFirst=b=>!!\(b\._guidedGuardian&&b\._firstSafe\)/);assert.match(rc,/lungeFight=b\.libraryEncounter\?\.bossId==="bellhouse"\|\|\(guidedFirst\(b\)/);assert.ok(!/b\._guidedGuardian\?\.4/.test(rc));
 assert.match(bt,/this\._guidedGuardian&&this\._firstSafe&&\(this\._sbDodges\|0\)<2/);/* story-1: toughness segments replace the one-lunge hold */
});
check('Addendum A change 1: the card names what the first-fight lunge answer earned',()=>{
 const S={...hero(2,5),vipRpg:{v:1,firstWin:1}};globalThis.State.S=S;
 assert.deepEqual(W.planCard(S,{_vipLunge:'dodge'},{level:2,xp:0}).lunge,[...W.LUNGE_DODGE]);assert.deepEqual(W.planCard(S,{_vipLunge:'early'},{level:2,xp:0}).lunge,[...W.LUNGE_EARLY]);assert.deepEqual(W.planCard(S,{_vipLunge:'hit',_vipLungeLoss:33,_vipLungePct:24},{level:2,xp:0}).lunge,W.LUNGE_HIT(33,24));assert.match(W.LUNGE_HIT(33,24)[0],/−33 血（−24%）/);assert.equal(W.planCard(S,{},{level:2,xp:0}).lunge,null);
 const rc=fs.readFileSync(fileURLToPath(new URL('../game/js/resonance/regional-combat.mjs',import.meta.url)),'utf8');assert.match(rc,/b\._vipLunge=hit\?"hit":L\.first==="perfect"\?"dodge":"early";/);/* starbell-10: no cut to 30% after the first lunge; the beast is worn out (with its line) only after the 4th */assert.doesNotMatch(rc,/e\.hp=Math\.min\(e\.hp,e\.maxhp\*\.3\)/);assert.match(rc,/if\(b\._sbDodges>=J\.dodges\)tired\(b,L\.e\);/);/* story-1: worn out after the 3rd dodge *//* starbell-9c fix 5: the dodge stuns, no Ultimate */assert.match(rc,/b\._vipLungeLoss=Math\.max\(0,Math\.round\(hp0-me\.hp\)\)/);
});
check('stall fix: a ground tap or arrow key that replaces a quest walk also re-enables the quest bar',()=>{
 const wr=fs.readFileSync(fileURLToPath(new URL('../game/js/resonance/world-runtime.mjs',import.meta.url)),'utf8');
 assert.ok(!wr.includes('pending=null;beginWalk();'));assert.equal((wr.match(/dropPending\(\);beginWalk\(\);/g)||[]).length,3);assert.match(wr,/function dropPending\(\)\{pending=null;[^}]*delete b\.dataset\.walking;b\.disabled=false;/);
});
console.log(`VIP Starbell win card: ${n} checks passed (growth, memory, forced talent pick, cliffhanger, goal; chapter card).`);
