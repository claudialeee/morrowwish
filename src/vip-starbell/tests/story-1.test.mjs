// story-1 (STORY-OUTLINE rev 1, signed by the director 05:26Z for chapter 1 and the first 3 minutes):
// the fight-1 win reveals something, Alder is named on first sight, Luna lies about her pendant,
// Fern is met before chapter 2, chapter 1 ends on its open question, and the land strip is in canon order.
import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url)),root=process.env.STORY1_ROOT||path.join(here,'../game');const src=f=>{try{return fs.readFileSync(path.join(root,f),'utf8');}catch{return '';}};
let n=0;const bad=[];const check=(name,fn)=>{try{fn();n++;}catch(e){bad.push(name+': '+e.message.split('\n')[0]);}};
const du=src('js/resonance/dialogue-ui.mjs');
const short=(()=>{const m=du.match(/const SHORT=(\{"harbor:[\s\S]*?\]\]\});let mKey/);if(!m)return {};try{return Function('return '+m[1])();}catch{return {};}})();
const flat=id=>(short[id]||[]).flat();
const said=(id,re)=>flat(id).some(x=>re.test(x.text?.zh||''));
check('every short line has zh and en, and each box is one sentence (bar B: one per tap)',()=>{const ids=Object.keys(short);assert.ok(ids.includes('harbor:H-04')&&ids.includes('harbor:H-05'),'H-04 and H-05 short talks');
 for(const id of ids)for(const pg of short[id]){assert.equal(pg.length,1,id+' box of '+pg.length);assert.ok((pg[0].text.zh.match(/[。！？]/g)||[]).length<=1,id+' two sentences: '+pg[0].text.zh);for(const x of pg){assert.ok(x.text?.zh&&x.text?.en,id+' line missing a language');assert.ok(x.narration||['player','muling','qilan','jiedeng'].includes(x.speaker),id+' speaker '+x.speaker);}}});
check('fight-1 win (H-04): Alder says who he is in his first line',()=>{const first=flat('harbor:H-04')[0];assert.equal(first?.speaker,'jiedeng');assert.match(first.text.zh,/^我是檐灯/);assert.match(first.text.en,/^I'm Alder/);});
check('fight-1 win (H-04): the win reveals the tongue in your little bell is half the Star Bell, and only a Bellkeeper carries it',()=>{assert.ok(said('harbor:H-04',/你小铃里的铃舌，是星铃碎掉的一半/));assert.ok(said('harbor:H-04',/只有守铃者/));});
check('fight-1 win (H-04): the pendant rings, the player asks, Luna lies "the wind"',()=>{const L=flat('harbor:H-04');const i=L.findIndex(x=>/门外也响了一声/.test(x.text.zh)),j=L.findIndex(x=>x.speaker==='player'&&/铃坠/.test(x.text.zh)),k=L.findIndex(x=>x.speaker==='muling'&&/风吹的吧/.test(x.text.zh));assert.ok(i>=0&&j>i&&k>j,'order ding, ask, lie');});
check('fight-1 win (H-04): the talk still ends on going back to Gran (the quest bar step)',()=>{const L=flat('harbor:H-04');assert.match(L[L.length-1].text.zh,/阿婆还在找回家的路/);});
check('chapter 1 (H-05): Fern is met through her moonleaf before chapter 2',()=>{assert.ok(said('harbor:H-05',/芽禾/));assert.ok(flat('harbor:H-05').some(x=>/Fern/.test(x.text.en)));});
check('chapter 1 (H-05): the north hook and the open pendant question close the chapter',()=>{const L=flat('harbor:H-05');assert.ok(L.some(x=>/眠根林在叫它/.test(x.text.zh)));const q=L.findIndex(x=>/暮铃的铃坠，为什么会回答我的铃/.test(x.text.zh));assert.ok(q>=L.length-2,'question in the last box');assert.equal(L[L.length-1].speaker,'muling');});
check('chapter 1 short talks name only 铃舌兽 as the enemy (no 学舌兽 / 噬忆兽 on screen yet)',()=>{for(const x of [...flat('harbor:H-04'),...flat('harbor:H-05')])assert.doesNotMatch(x.text.zh,/学舌兽|噬忆兽/);});
check('the merged short talk is used for H-04 and H-05',()=>{assert.match(du,/const MERGED=new Set\(\["harbor:H-04","harbor:H-05"\]\)/);assert.match(du,/if\(SHORT\[s\.id\]&&!v\.cursor\)return SHORT\[s\.id\];/);});
check('the six-bell strip is in canon order (Skyspine before Moonmirror)',()=>{const wc=src('js/rpg/win-card.mjs');assert.match(wc,/\["千灯城","Lantern City"\],\["云脊群岛","Skyspine"\],\["月镜书库","Moonmirror"\],\["星坠原","Starfall"\]/);});
check('0:00 title line: the Star Bell found every cat its home, then it broke (zh and en)',()=>{const NZ='星铃一响，猫都找得到家。后来，它碎了。',NE='When the Star Bell rang, every cat could find home. Then it broke.';assert.ok(src('index.html').includes('<p class="cb-intro-tagline">'+NZ+'</p>'));const mj=src('js/main.js');assert.ok(mj.includes("'"+NE+"':'"+NZ+"'"));assert.ok(src('js/i18n.js').includes("'"+NZ+"': '"+NE+"'"));});
if(bad.length){console.error('story-1: '+bad.length+' failed\n - '+bad.join('\n - '));process.exitCode=1;}else console.log('story-1: '+n+' checks pass');
