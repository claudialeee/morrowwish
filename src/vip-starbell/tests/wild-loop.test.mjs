// VIP Starbell starbell-4 (RPG-CORE): Gran's request, wild fights 2-3 and the Belltongue rematch for ●●●. Pure helpers; no DOM.
import assert from 'node:assert/strict';import fs from 'node:fs';import {fileURLToPath} from 'node:url';
const L=await import('../game/js/rpg/wild-loop.mjs');
const B=await import('../game/js/resonance/regional-bosses.mjs');
let n=0;const check=(name,fn)=>{try{fn();n++;}catch(e){e.message=name+': '+e.message;throw e;}};
check('the loop runs after the guided win: fight 2, then fight 3, then stops; it never runs before the first win',()=>{
 assert.equal(L.loopIndex({}),0);assert.equal(L.loopIndex({vipRpg:{firstWin:1}}),2);assert.equal(L.loopIndex({vipRpg:{firstWin:1,wild:1}}),3);
 assert.equal(L.loopIndex({vipRpg:{firstWin:1,wild:2}}),0);
});
check('only plain wild fights count (no guardian, story, trial, finale, ruins or coached fight)',()=>{
 assert.equal(L.isWild({}),true);for(const k of ['libraryEncounter','storyEncounter','resonanceFinale','guardianTrial','postgameRuins','masteryChallenge','coach'])assert.equal(L.isWild({[k]:1}),false,k);
});
check('fight 2 opens slot 2 with the Lv.3 skill early, and never replaces a learned one',()=>{
 const sk={a:{id:'a'},b:{id:'b'}};const Skills={skillById:id=>sk[id]||null,learnableSkills:c=>c.level>=3?['a','b']:['a']};
 assert.equal(L.slot2Skill({level:2,loadout:[null,'a',null,null]},Skills).id,'b');
 assert.equal(L.slot2Skill({level:5,loadout:[null,'a','a',null]},Skills).id,'a');
 assert.equal(L.slot2Skill({level:2,loadout:[null,'a','b',null]},{...Skills,learnableSkills:()=>['a','b']}).id,'b');
 assert.equal(L.slot2Skill(null,Skills),null);
});
check("Gran's request carries the contradiction (forgets home, remembers the mist) and every line is bilingual",()=>{
 assert.match(L.GRAN.meet[0],/想不起来/);/* story build: the tassel is the doorbell clapper in the final text */assert.match(L.GRAN.meet[0],/铃锤/);assert.doesNotMatch(L.GRAN.meet[0],/铃舌/);/* story-1 (director 07:46Z c, d): Gran met on screen; her doorbell part is never a second tongue */
 for(const p of [L.GRAN.meet,L.GRAN.done,L.GRAN.goal(1),L.SLOT2.toast('x'),L.SLOT2.did('x'),L.RISK,L.LOSS.tip,L.LOSS.kept,L.LOSS.retry])assert.ok(p.length===2&&p[0]&&p[1]);
 assert.match(L.GRAN.goal(1)[0],/1\/2/);
});
check('a loss offers a gentler retry that is really gentler',()=>{assert.ok(L.GENTLE.hp<1&&L.GENTLE.dmg<1);});
check('the Belltongue rematch for ●●● is an optional harbor fight at the bell house, after the harbor melody',()=>{
 const d=B.REGIONAL_BOSSES.bellhouse;assert.equal(d.region,'harbor');assert.equal(d.optional,true);assert.doesNotMatch(d.name[0]+d.name[1],/●/,'the name stays a plain name (it flows into result titles)');assert.notDeepEqual(d.point,[.195,.50],'not on Jiedeng');
 assert.equal(B.optionalBossAvailable('bellhouse',{melodies:[]},{location:'harbor'}),false);
 assert.equal(B.optionalBossAvailable('bellhouse',{melodies:['harbor']},{location:'harbor'}),true);
 assert.ok(B.GUARDIAN_BALANCE.bellhouse&&B.bossTemplates.bellhouse);
 const f=l=>({maxhp:120,cat:{level:l}});for(const field of [[f(2)],[f(2),f(3)]])for(const diff of ['casual','normal','hardcore']){const h=B.guardianProfile('bellhouse',field,diff).hp;assert.ok(Number.isFinite(h)&&h>0,diff+' '+field.length+' hp '+h);}
});
check('the module is loaded once, stays out of the opt-in duel build, and draws no art',()=>{
 const src=fs.readFileSync(fileURLToPath(new URL('../game/js/rpg/wild-loop.mjs',import.meta.url)),'utf8');
 assert.match(src,/get\("ringback"\)==="1"/);assert.doesNotMatch(src,/innerHTML|getContext\(/);
 const html=fs.readFileSync(fileURLToPath(new URL('../game/index.html',import.meta.url)),'utf8');assert.equal(html.split('js/rpg/wild-loop.mjs?v=vip-letters-1').length,2);
});
console.log(`VIP Starbell wild loop: ${n} checks passed (Gran's request, fights 2-3, slot 2, gentle retry, the ●●● rematch).`);
