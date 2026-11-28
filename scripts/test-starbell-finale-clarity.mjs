import assert from 'node:assert/strict';
import {finaleNodeLabel,lockHealthPercent} from '../public/cat-bond/js/resonance/finale-combat.mjs';
import {campaign} from '../public/cat-bond/js/resonance/campaign.mjs';
for(let i=0;i<3;i++){assert.match(finaleNodeLabel('finale:B-01',{},i)[0],/记忆锁/);assert.match(finaleNodeLabel('finale:B-01',{},i)[1],/memory lock/);}
assert.equal(lockHealthPercent({hp:100,maxhp:100},true),0);assert.equal(lockHealthPercent({hp:50,maxhp:100},false),50);assert.equal(lockHealthPercent({hp:0,maxhp:100},false),0);
const scene=id=>campaign.scenes.find(s=>s.id===id);assert.match(scene('library:M-03').lines[5].text.zh,/吞食记忆/);assert.match(scene('finale:B-02').lines[0].text.zh,/两声暗号/);assert.match(scene('finale:B-02').lines[4].text.zh,/发光/);assert.equal(scene('finale:B-03').title.zh,'击败噬忆兽');console.log('Finale labels, real lock HP and narrative cause verified');
