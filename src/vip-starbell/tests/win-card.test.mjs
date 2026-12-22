// VIP Starbell RPG win card (RPG-CORE rev 3): what each won fight shows, in order. Pure planCard; no DOM.
import assert from 'node:assert/strict';import fs from 'node:fs';import {fileURLToPath} from 'node:url';
globalThis.State={xpToNext:l=>20+l*l*8,save(){return {ok:true};}};
const W=await import('../game/js/rpg/win-card.mjs');
let n=0;const check=(name,fn)=>{fn();n++;};
const hero=(level,xp)=>({cats:[{protagonist:true,level,xp}]});
check('first win: growth, the memory line, a forced pick of 2 talents when a point waits, the cliffhanger and the Windchime goal',()=>{
 const S=hero(2,7);globalThis.State.S=S;const c=W.planCard(S,{regionalCombat:{region:'harbor'}},{level:1,xp:0});
 assert.equal(c.first,true);assert.equal(c.growth.up,true);assert.equal(c.growth.level,2);assert.equal(c.growth.left,52-7);
 assert.deepEqual(c.memory,[...W.MEMORY.first]);assert.deepEqual(c.cliff,[...W.CLIFF.first]);assert.equal(c.talent.length,2,'two talent cards');assert.deepEqual(c.goal,[...W.GOAL.harbor]);
});
check('a later wild win: growth and a goal only (no memory, no cliffhanger); no talent cards without a point',()=>{
 const S={...hero(1,10),vipRpg:{v:1,firstWin:1}};globalThis.State.S=S;const c=W.planCard(S,{},{level:1,xp:0});
 assert.equal(c.first,false);assert.equal(c.memory,null);assert.equal(c.cliff,null);assert.deepEqual(c.talent,[]);assert.equal(c.growth.up,false);assert.deepEqual(c.goal,[...W.GOAL.any]);
});
check('a later guardian win: the guardian memory and cliffhanger',()=>{
 const S={...hero(3,0),vipRpg:{v:1,firstWin:1}};globalThis.State.S=S;const c=W.planCard(S,{regionalCombat:{region:'forest'}},{level:3,xp:0});
 assert.deepEqual(c.memory,[...W.MEMORY.guardian]);assert.deepEqual(c.cliff,[...W.CLIFF.guardian]);
});
check('every line is bilingual; the chapter card names six lands; no innerHTML, no drawn art, no duel import',()=>{
 for(const p of [W.MEMORY.first,W.MEMORY.guardian,W.CLIFF.first,W.CLIFF.guardian,W.GOAL.harbor,W.GOAL.any,W.CHAPTER.title,W.CHAPTER.question,W.CHAPTER.ding])assert.ok(p.length===2&&p[0]&&p[1]);
 assert.equal(W.CHAPTER.lands.length,6);
 const src=fs.readFileSync(fileURLToPath(new URL('../game/js/rpg/win-card.mjs',import.meta.url)),'utf8');
 assert.doesNotMatch(src,/innerHTML|<svg|getContext\(|gradient\(/);assert.doesNotMatch(src,/duel\//);
 const html=fs.readFileSync(fileURLToPath(new URL('../game/index.html',import.meta.url)),'utf8');assert.ok(html.includes('js/rpg/win-card.mjs?v=vip-rpg-1'));
 assert.match(src,/ringback=1/,'the card stays out of the opt-in duel build');
});
console.log(`VIP Starbell win card: ${n} checks passed (growth, memory, forced talent pick, cliffhanger, goal; chapter card).`);
