// starbell-14 story (PA 01:36Z): chapters 2-6 and the finale end on an on-screen card (answer, reveal, six bells, next question),
// the 3 endings are decided by the Echoes heard, and the title carries the come-back line. Pure data + a fake DOM; no duel code.
import assert from 'node:assert/strict';import fs from 'node:fs';import {fileURLToPath} from 'node:url';
globalThis.State={xpToNext:l=>20+l*l*8,save(){return {ok:true};}};
const P=await import('../game/js/rpg/chapter-pulls.mjs');
const W=await import('../game/js/rpg/win-card.mjs');
const {campaign}=await import('../game/js/resonance/campaign.mjs');
const {VIGNETTES}=await import('../game/js/resonance/bell-score.mjs');
const read=rel=>fs.readFileSync(fileURLToPath(new URL(rel,import.meta.url)),'utf8');
let n=0;const check=(name,fn)=>{try{fn();n++;}catch(e){console.error('FAIL',name);throw e;}};
const ids=new Set(campaign.scenes.map(s=>s.id));

check('one card per chapter 2-6 plus the finale, each on a real chapter-end scene, in story order',()=>{
 assert.deepEqual(P.CHAPTERS.map(c=>c.id),['forest','forge','sky','library','starfall','finale']);
 assert.deepEqual(P.CHAPTERS.map(c=>c.end),['forest:R-04','forge:E-04','sky:S-05','library:M-05','starfall:F-05','finale:B-04']);
 for(const c of P.CHAPTERS){assert.ok(ids.has(c.end),c.end);const ch=c.end.split(':')[0];const last=campaign.scenes.filter(s=>s.id.startsWith(ch+':')).pop();assert.equal(last.id,c.end,'last scene of '+ch);}
 assert.deepEqual(P.CHAPTERS.map(c=>c.lit),[2,3,4,5,6,7]);assert.ok(ids.has(P.ENDING_SCENE));
});
check('every card line is bilingual and every chapter ends on a question (the hook)',()=>{
 for(const c of P.CHAPTERS){for(const p of [c.title,c.answer.who,c.answer.line,c.reveal.who,c.reveal.line,c.question])assert.ok(p.length===2&&p[0]&&p[1]&&/[\u4e00-\u9fff]/.test(p[0])&&!/[\u4e00-\u9fff]/.test(p[1]),c.id);
  assert.match(c.question[0],/？|——|：/,c.id+' zh hook');}
 for(const c of P.CHAPTERS.slice(0,4))assert.match(c.question[0],/？/,c.id+' asks a question');
 for(const c of P.CHAPTERS)assert.ok(c.question[0].length<=48,c.id+' hook stays short');
});
check('the two reversals are on screen: ch5 (Luna is the cloaked cat; you were the lock) and the finale (Luna loosened the seal)',()=>{
 const lib=P.chapterById('library'),fin=P.chapterById('finale');
 assert.match(lib.answer.line[0],/你拿自己的记忆当锁/);assert.match(lib.reveal.line[0],/暮铃？原来是你/);
 assert.match(fin.answer.line[0],/封印是我松开的/);
 const canon=JSON.stringify(campaign.scenes);for(const t of ['斗篷换了，铃坠没换','七年前那晚','一人一半，走散了也找得到','第二把钥匙'])assert.ok(canon.includes(t),t);
});
check('the 3 endings by Echoes heard: under 4 dim, 4-7 home, all 8 true; the 8 Echoes exist',()=>{
 assert.equal(VIGNETTES.length,P.ECHO_TOTAL);
 assert.equal(P.endingFor(0),'dim');assert.equal(P.endingFor(3),'dim');assert.equal(P.endingFor(4),'home');assert.equal(P.endingFor(7),'home');assert.equal(P.endingFor(8),'true');
 for(const k of ['dim','home','true'])for(const p of [P.ENDINGS[k].title,P.ENDINGS[k].text])assert.ok(p[0]&&p[1]);
});
check('the come-back line names the count, the next Echo and why it matters; full set says the true ending is open',()=>{
 const nx=P.nextEcho(VIGNETTES,['first-bell']);assert.equal(nx.id,'tide-promise');
 assert.equal(P.echoLine(1,nx,true),'你们一起听回了 1/8 段旧事 · 下一段：「潮音洞的约定」（动身去眠根林时） · 听齐了，结局会不一样');
 assert.match(P.echoLine(1,nx,false),/^You two have heard 1\/8 old days again · next: "The Tide Cave promise" .* hear them all and the ending changes$/);
 assert.equal(P.echoLine(1,nx,true,true),'你们一起听回了 1/8 段旧事 · 下一段：「潮音洞的约定」（现在就能在铃谱里听） · 听齐了，结局会不一样');assert.match(P.echoLine(1,nx,false,true),/\(ready in the Bell Score\)/);
 assert.equal(P.nextEcho(VIGNETTES,VIGNETTES.map(v=>v.id)),null);assert.equal(P.echoLine(8,null,true),'你们一起听回了 8/8 段旧事 · 真结局已解锁');assert.match(P.ENDINGS.true.text[0],/这次你来摇，我来答/,'canon B-04/E-03: you ring, Luna answers');assert.match(P.echoLine(5,null,true,false,true),/结局会不一样.*回花园，暮铃每天会说起一件你们一起经历的事$/,'after an ending: the line says the ending can still change, plus the daily garden memory');
});

// A tiny fake DOM: enough for shell(), el() and the cards.
const fakeDoc=()=>{const byId=new Map();const mk=tag=>{const e={tag,children:[],className:'',textContent:'',attrs:{},style:{},parent:null,
 append(...k){for(const c of k){c.parent=e;e.children.push(c);if(c.id)byId.set(c.id,c);}},remove(){if(e.parent)e.parent.children=e.parent.children.filter(x=>x!==e);if(e.id)byId.delete(e.id);},
 setAttribute(k,v){e.attrs[k]=v;},focus(){},onclick:null,after(x){const P=e.parent;if(!P)return;x.parent=P;P.children.splice(P.children.indexOf(e)+1,0,x);if(x.id)byId.set(x.id,x);},get parentElement(){return e.parent;},prepend(x){x.parent=e;e.children.unshift(x);if(x.id)byId.set(x.id,x);}};let id='';Object.defineProperty(e,'id',{get:()=>id,set:v=>{id=v;byId.set(v,e);}});return e;};
 const doc={head:mk('head'),body:mk('body'),createElement:mk,getElementById:k=>byId.get(k)||null};return doc;};
const texts=e=>[e.textContent,...e.children.flatMap(texts)].filter(Boolean);
const find=(e,cls)=>e.className.split(' ').includes(cls)?e:e.children.map(c=>find(c,cls)).find(Boolean)||null;
check('the chapter card shows answer, reveal, six bells (later lands hidden), the question, the Echoes line and one Continue',()=>{
 globalThis.MorrowwishI18n={get:()=>'zh'};const doc=fakeDoc();let closed=0;const c=P.chapterById('sky');
 W.showLandCard(doc,c,'旧日回声 3/8',()=>closed++);const root=doc.getElementById('sb-rpg-card');assert.ok(root);const t=texts(root);
 for(const s of [c.title[0],c.answer.line[0],c.reveal.line[0],c.question[0],'旧日回声 3/8','继续'])assert.ok(t.includes(s),s);
 const lands=find(root,'rc-lands');assert.equal(lands.children.length,6);assert.deepEqual(lands.children.map(d=>d.children[1].textContent),['风铃镇','眠根林','千灯城','云脊群岛','月镜书库','？']);
 find(root,'rc-go').onclick();assert.equal(closed,1);assert.equal(doc.getElementById('sb-rpg-card'),null);
});
check('the ending card (en) shows the ending reached and the Echoes line',()=>{
 globalThis.MorrowwishI18n={get:()=>'en'};const doc=fakeDoc();W.showEndingCard(doc,P.ENDINGS.home,'Echoes of Before 5/8');
 const t=texts(doc.getElementById('sb-rpg-card'));assert.ok(t.includes('Ending 2 · Home'));assert.ok(t.includes(P.ENDINGS.home.text[1]));assert.ok(t.includes('Continue'));
});
check('wiring: each chapter end fires once per save, the ending once, cards wait for a clear screen, title shows the come-back line',()=>{
 const src=read('../game/js/rpg/win-card.mjs');
 assert.match(src,/const c=chapterFor\(id\);if\(!c\|\|rpg\(S\)\["ch_"\+c\.id\]\)continue;rpg\(S\)\["ch_"\+c\.id\]=1;rpg\(S\)\.chq=c\.id;save\(\);storyPull\(win,S,c,busy\)/);
 const outside=src.slice(src.indexOf('function whenClear'),src.indexOf('export function install'));assert.doesNotMatch(outside,/rpg\(/,'rpg() lives inside install(); the module-level story helpers must not call it (real-build ReferenceError 01:44Z)');
 assert.match(src,/fresh\(ENDING_SCENE\)&&!ENDINGS\[rpg\(S\)\.ending\]/);assert.match(src,/const busy=\(\)=>talkOpen\(\)\|\|!!doc\.getElementById\("sb-rpg-card"\)/);
 assert.match(src,/if\(busy\(\)\)return whenClear/);assert.match(src,/q\.id="intro-next"/);assert.match(src,/chapterById\(rpg\(S\)\.chq\)\?\.question\|\|card\.cliff/);
 assert.doesNotMatch(src,/innerHTML/);assert.doesNotMatch(read('../game/js/rpg/chapter-pulls.mjs'),/import |duel|\.webp|\.png|\.jpg/,'pure text: no art, no duel');
});
check('the title come-back line: hidden with no save, shown under the recap for a returning player',()=>{
 globalThis.MorrowwishI18n={get:()=>'zh'};const doc=fakeDoc();const acts=doc.createElement('div');const cont=doc.createElement('button');cont.id='intro-continue';cont.hidden=false;acts.append(cont);doc.body.append(acts);
const store=new Map([[W.RECAP_KEY,JSON.stringify(P.chapterById('forest').question)],[W.NEXT_KEY,JSON.stringify(['旧日回声 2/8 · 下一段：「千灯夜」','Echoes 2/8'])]]);
 const win={document:doc,localStorage:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)},addEventListener(){},setTimeout(){},Battle:null};

 W.install(win);const r=doc.getElementById('intro-recap'),q=doc.getElementById('intro-next');assert.ok(r&&q);
 assert.equal(r.textContent,'上次：'+P.chapterById('forest').question[0]);assert.equal(q.textContent,'旧日回声 2/8 · 下一段：「千灯夜」');assert.equal(q.hidden,false);
 assert.deepEqual(acts.children.slice(0,3).map(x=>x.id),['intro-recap','intro-next','intro-continue'],'both lines sit inside the button grid, above the buttons');
});
check('skill rpg-story-and-exploration: the chapter-1 Skye choice is answered at the ending; each land card names its secret',()=>{
 const W0=read('../game/js/rpg/win-card.mjs');assert.deepEqual(Object.keys(P.SKYE_END).sort(),W.SKYE.picks.map(p=>p.id).sort());for(const v of Object.values(P.SKYE_END))assert.ok(v[0]&&v[1]);
 assert.match(W0,/showEndingCard\(doc,ENDINGS\[k\],echo,null,SKYE_END\[R\.skye\]\|\|null\)/);
 assert.equal(P.secretLine(['眠根林','Rootsleep'],['香草种子','Herb seed'],false,true),'眠根林还藏着一样东西：「香草种子」——回地图上找闪光的地方');
 assert.equal(P.secretLine(['眠根林','Rootsleep'],['香草种子','Herb seed'],true,false),'Rootsleep\'s secret: "Herb seed" found');
 globalThis.MorrowwishI18n={get:()=>'zh'};const doc=fakeDoc();W.showEndingCard(doc,P.ENDINGS.true,'x',null,P.SKYE_END.go);assert.ok(texts(doc.getElementById('sb-rpg-card')).includes(P.SKYE_END.go[0]));
 const d2=fakeDoc();W.showLandCard(d2,P.chapterById('forest'),'e',null,'眠根林还藏着一样东西');assert.ok(find(d2.getElementById('sb-rpg-card'),'rc-secret'));
 for(const c of P.CHAPTERS.slice(0,5))assert.ok(W0.includes('regional-discoveries.mjs')&&c.id,'land secret source');
});
check('supervisor r1 + director 02:08Z: endings agree with canon, secrets are honest, the ending upgrades, the title says the want',()=>{
 for(const k of ['dim','home','true'])assert.match(P.ENDINGS[k].text[0],/你给的钥匙/,'E-03: you give Luna the key');
 assert.doesNotMatch(JSON.stringify(P.ENDINGS),/想起了一半|雾蒙蒙/,'B-04: you already remember everything');
 assert.match(P.secretLine(['月镜书库','Moonmirror'],['三叶书签','x'],false,true,true),/等星铃修好，再回来找/);
 const W0=read('../game/js/rpg/win-card.mjs');assert.match(W0,/RANK\[k\]>RANK\[R\.ending\]/);assert.match(W0,/later=\(c\.id==="library"\|\|c\.id==="starfall"\)/);
 const fin=P.chapterById('finale');assert.equal(fin.after.length,4);assert.match(fin.after[0][0],/噬忆兽/);assert.match(fin.after[1][0],/也回到了你身上/,'the title promise (remember who you are) is paid off');assert.match(fin.after[2][0],/谁的记忆都没少/);assert.match(fin.question[0],/我还能来这里吗/);
 assert.match(read('../game/js/main.js'),/cb-intro-want/);assert.match(read('../game/index.html'),/id="cb-intro-want">爪子里的小铃还在响。修好星铃/);
 const rc=read('../game/js/resonance/regional-combat.mjs');for(const n of ['古根巨兽','裂风幻兽','星蚀幻灵'])assert.ok(rc.includes('凝成了'+n),n+' first-sight line');
});
console.log('story-14: '+n+' checks passed');
