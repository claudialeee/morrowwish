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
 /* story build: B-04's "I remember it all" is cut (the seven-year-old memories are gone); the promise is said on the finale card */const canon=JSON.stringify(campaign.scenes)+JSON.stringify(fin);for(const t of ['斗篷换了，铃坠没换','七年前那晚','一人一半，走散了也找得到','第二把钥匙'])assert.ok(canon.includes(t),t);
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
 assert.equal(P.nextEcho(VIGNETTES,VIGNETTES.map(v=>v.id)),null);assert.equal(P.echoLine(8,null,true),'你们一起听回了 8/8 段旧事 · 真结局已解锁');/* story build: the true ending keeps the Tide Cave promise (final text); "you ring, I answer" is said in B-04 */assert.match(P.ENDINGS.true.text[0],/真的那一声，总是你。说好的，谁也不许自己进洞/,'true ending: the Tide Cave promise');assert.ok(JSON.stringify(campaign.scenes).includes('这次，你来摇，我来答'),'canon B-04: you ring, Luna answers');assert.match(P.echoLine(5,null,true,false,true),/结局会不一样.*回花园，暮铃每天会说起一件你们一起经历的事$/,'after an ending: the line says the ending can still change, plus the daily garden memory');
});

// A tiny fake DOM: enough for shell(), el() and the cards.
const fakeDoc=()=>{const byId=new Map();const mk=tag=>{const e={tag,children:[],className:'',textContent:'',attrs:{},style:{},parent:null,
 append(...k){for(const c of k){c.parent=e;e.children.push(c);if(c.id)byId.set(c.id,c);}},remove(){if(e.parent)e.parent.children=e.parent.children.filter(x=>x!==e);if(e.id)byId.delete(e.id);},
 setAttribute(k,v){e.attrs[k]=v;},focus(){},onclick:null,after(x){const P=e.parent;if(!P)return;x.parent=P;P.children.splice(P.children.indexOf(e)+1,0,x);if(x.id)byId.set(x.id,x);},get parentElement(){return e.parent;},replaceChildren(...k){e.children=[];e.append(...k);},prepend(x){x.parent=e;e.children.unshift(x);if(x.id)byId.set(x.id,x);}};let id='';Object.defineProperty(e,'id',{get:()=>id,set:v=>{id=v;byId.set(v,e);}});return e;};
 const doc={head:mk('head'),body:mk('body'),createElement:mk,getElementById:k=>byId.get(k)||null};return doc;};
const texts=e=>[e.textContent,...e.children.flatMap(texts)].filter(Boolean);
const find=(e,cls)=>e.className.split(' ').includes(cls)?e:e.children.map(c=>find(c,cls)).find(Boolean)||null;
check('scorer B 03:01Z #1/#2: speaker lines one per tap, then a face with title, six bells, the hook and two short lines (<=12 Han); full Echoes under 详情',()=>{
 globalThis.MorrowwishI18n={get:()=>'zh'};
 for(const c of P.CHAPTERS){const doc=fakeDoc();let closed=0;const sec=c.id==='finale'?'':P.secretShort(P.LANDS[c.lit-1],false,true,c.id==='library'||c.id==='starfall'),sh=P.echoShort(3,{},true,true);
  const r=W.showLandCard(doc,c,'旧日回声 3/8 long line',()=>closed++,sec,sh);const root=doc.getElementById('sb-rpg-card');const beats=2+(c.after?.length||0);assert.equal(r.beats,beats,c.id);
  const lines=[c.answer.line[0],c.reveal.line[0],...(c.after||[]).map(l=>l[0])];
  for(let k=0;k<beats;k++){const t=texts(root);assert.ok(t.includes(lines[k]),c.id+' beat '+k);for(const o of lines)if(o!==lines[k])assert.ok(!t.includes(o),c.id+': one line per tap');assert.ok(!t.includes(c.question[0]));find(root,'rc-go').onclick();}
  const t=texts(root);assert.ok(t.includes(c.question[0])&&t.includes(c.title[0]));for(const o of lines)assert.ok(!t.includes(o),c.id+': the face holds no speaker line');
  const lands=find(root,'rc-lands');assert.equal(lands.children.length,6);
  for(const cls of ['rc-secret','rc-echoes']){const n=find(root,cls);if(n)assert.ok(P.hanCount(n.textContent)<=12,c.id+' '+cls+' '+n.textContent);}
  assert.ok(find(root,'rc-more'),'the long Echoes line folds under 详情');
  find(root,'rc-go').onclick();assert.equal(closed,1);assert.equal(doc.getElementById('sb-rpg-card'),null);}
 assert.deepEqual((()=>{const doc=fakeDoc();W.showLandCard(doc,P.chapterById('sky'),'e',null,'s','x');const root=doc.getElementById('sb-rpg-card');root&&find(root,'rc-go').onclick();find(root,'rc-go').onclick();return find(root,'rc-lands').children.map(d=>d.children[1].textContent);})(),['风铃镇','眠根林','千灯城','云脊群岛','月镜书库','？']);
 for(const [h,r] of [[1,true],[1,false],[8,false]])assert.ok(P.hanCount(P.echoShort(h,{},true,r))<=12);
 for(const [f,l] of [[false,false],[true,false],[false,true]])assert.ok(P.hanCount(P.secretShort(['云脊群岛','Skyspine'],f,true,l))<=12);
});
check('scorer B 03:01Z #4: after an ending the title 上次 shows the ending, not the finale hook; postgame win cards keep it',()=>{
 const W0=read('../game/js/rpg/win-card.mjs');assert.match(W0,/function endingRecap\(win,k\)\{try\{win\.localStorage\?\.setItem\(slotKey\(win,RECAP_KEY\),JSON\.stringify\(ENDINGS\[k\]\.recap\)\)/);
 assert.match(W0,/function showEnding\(win,S,k\)\{endingRecap\(win,k\);/);assert.match(W0,/const rc=ENDINGS\[rpg\(S\)\.ending\]\?\.recap\|\|cardFor\(chapterById/);/* story build: the recap asks the letter-aware question (D2) */
 for(const k of ['dim','home','true']){const r=P.ENDINGS[k].recap;assert.ok(r[0]&&r[1]);assert.ok(!r[0].includes('我还能来这里吗'));assert.equal(W.recapLine(JSON.stringify(r),true),'上次：'+r[0]);}
 const dp=read('../game/js/resonance/developer-preview.mjs');for(const id of ['forest-after','forge-after','sky-after','library-after','starfall-after'])assert.ok(dp.includes("'"+id+"'"),id+' scorer map jump');
 assert.match(read('../game/js/state.js'),/localhost\|127\\\.0\\\.0\\\.1\)\$\/\.test\(globalThis\.location\?\.hostname\|\|''\)&&new URLSearchParams\(globalThis\.location\?\.search\|\|''\)\.get\('developer'\)==='1'/,'the jump stays behind the existing developer gate');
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
 assert.match(src,/if\(busy\(\)\|\|win\.SBPace\?\.wait\?\.\(\)>0\)return whenClear/);/* human pace A5 (PA 12-24): also waits out the 0.6 s after a dialogue close */assert.match(src,/q\.id="intro-next"/);assert.match(src,/cardFor\(chapterById\(rpg\(S\)\.chq\),opened\(S\)\)\?\.question\|\|\(\(S\.resonance\?\.completed\|\|\[\]\)\.includes\("harbor:H-05"\)\?CH1\.question:null\)[^|]*\|\|card\.cliff/);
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
 assert.match(W0,/showEndingCard\(win\.document,ENDINGS\[k\],echo,null,SKYE_END\[S\?\.vipRpg\?\.skye\]\|\|null,short\)/);
 assert.equal(P.secretLine(['眠根林','Rootsleep'],['香草种子','Herb seed'],false,true),'眠根林还藏着一样东西：「香草种子」——回地图上找闪光的地方');
 assert.equal(P.secretLine(['眠根林','Rootsleep'],['香草种子','Herb seed'],true,false),'Rootsleep\'s secret: "Herb seed" found');
 globalThis.MorrowwishI18n={get:()=>'zh'};const doc=fakeDoc();W.showEndingCard(doc,P.ENDINGS.true,'x',null,P.SKYE_END.go);assert.ok(texts(doc.getElementById('sb-rpg-card')).includes(P.SKYE_END.go[0]));
 const d2=fakeDoc();W.showLandCard(d2,P.chapterById('forest'),'e',null,'眠根林还有一处闪光');const r2=d2.getElementById('sb-rpg-card');find(r2,'rc-go').onclick();find(r2,'rc-go').onclick();assert.ok(find(r2,'rc-secret'));
 for(const c of P.CHAPTERS.slice(0,5))assert.ok(W0.includes('regional-discoveries.mjs')&&c.id,'land secret source');
});
check('supervisor r1 + director 02:08Z: endings agree with canon, secrets are honest, the ending upgrades, the title says the want',()=>{
 /* story build (final text read by fresh readers): the key is given in E-03 itself; each ending card says what the two of you do with the lost years */assert.ok(JSON.stringify(campaign.scenes).includes('第二把钥匙'),'E-03: you give Luna the key');assert.match(P.ENDINGS.dim.text[0],/我叫暮铃，修铃的/);assert.match(P.ENDINGS.home.text[0],/明天我写给你/);assert.match(P.ENDINGS.true.text[0],/潮音洞/);
 assert.doesNotMatch(JSON.stringify(P.ENDINGS),/想起了一半|雾蒙蒙/,'B-04: you already remember everything');
 assert.match(P.secretLine(['月镜书库','Moonmirror'],['三叶书签','x'],false,true,true),/等星铃修好，再回来找/);
 const W0=read('../game/js/rpg/win-card.mjs');assert.match(W0,/RANK\[k\]>RANK\[R\.ending\]/);assert.match(W0,/later=c\.id==="starfall"&&/);/* director 06:00Z N2: only Starfall waits for the ending */
 const fin=P.chapterById('finale');assert.equal(fin.after.length,5);assert.match(fin.after[0][0],/噬忆兽/);assert.match(fin.after[1][0],/你这一路的记忆也回来了/,'the journey memories come back');assert.match(fin.after[2][0],/七年前锁住的那些/,'the seven-year-old memories went with the lock (B-04)');assert.match(fin.question[0],/迟迟不敢进来/);
 assert.match(read('../game/js/main.js'),/cb-intro-want/);assert.match(read('../game/index.html'),/id="cb-intro-want">修好碎掉的星铃，找回记忆/);
 const rc=read('../game/js/resonance/regional-combat.mjs');for(const n of ['古根巨兽','裂风幻兽','星蚀幻灵'])assert.ok(rc.includes('凝成了'+n),n+' first-sight line');
});
// Runtime (supervisor r5 #3/#5): the real install() listener, a fake window and localStorage.
{
 const byId=new Map();const mk=tag=>{const e={tag,children:[],className:'',textContent:'',style:{},attrs:{},parent:null,append(...k){for(const c of k){c.parent=e;e.children.push(c);if(c.id)byId.set(c.id,c);}},replaceChildren(...k){e.children=[];e.append(...k);},remove(){if(e.parent)e.parent.children=e.parent.children.filter(x=>x!==e);if(byId.get(e.id)===e)byId.delete(e.id);},setAttribute(k,v){e.attrs[k]=v;},focus(){},prepend(x){x.parent=e;e.children.unshift(x);},after(){},onclick:null};let id='';Object.defineProperty(e,'id',{get:()=>id,set:v=>{id=v;byId.set(v,e);}});return e;};
 const doc={head:mk('head'),body:mk('body'),createElement:mk,getElementById:k=>byId.get(k)||null,querySelector:()=>null,addEventListener(){}};
 const H={},timers=[],store=new Map();
 const S={resonance:{completed:['harbor:H-05','finale:B-04','epilogue:E-03']},vipRpg:{v:1,firstWin:1,skye:'go',ending:'true'},vipChimes:{memories:['first-bell']},cats:[{protagonist:true,level:5}]};
 const win={document:doc,State:{S,save(){return {ok:true};}},localStorage:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)},addEventListener:(k,f)=>{(H[k]??=[]).push(f);},setInterval:()=>1,setTimeout:(f)=>{timers.push(f);return timers.length;},clearTimeout(){},Battle:{CaptureBattle:function(){}},CustomEvent:function(){},dispatchEvent(){},__game:{scene:'map',battle:null}};
 globalThis.MorrowwishI18n={get:()=>'zh'};W.install(win);const fire=()=>H['cat-bond-resonance-changed'].forEach(f=>f());
 const drain=async()=>{for(let k=0;k<20;k++){const t=timers.splice(0);for(const f of t)f();await new Promise(r=>setTimeout(r,20));}};
 // Real delivery (supervisor r6 #1): at boot one resonance event arrives on the empty default state; Continue runs State.load,
 // which replaces S and sends ONLY cat-bond-active-save-changed. No resonance event follows.
 const load=x=>{win.State.S=x;(H['cat-bond-active-save-changed']||[]).forEach(f=>f());};
 const hook=JSON.stringify(P.chapterById('finale').question);
 win.State.S={resonance:{completed:[]},cats:[]};fire();
 store.set(W.RECAP_KEY,hook);load(S);await drain();
 assert.deepEqual(JSON.parse(store.get(W.RECAP_KEY)),[...P.ENDINGS.true.recap],'loaded ended save: 上次 = ending line, with no resonance event');n++;
 // a save that finished before endings existed (no vipRpg.ending): its Echoes decide the ending; only the line, no card
 const old={resonance:{completed:['harbor:H-05','finale:B-04','epilogue:E-03']},vipRpg:{v:1,firstWin:1},vipChimes:{memories:['first-bell','tide-promise','root-nap','lantern-night']},cats:[{protagonist:true,level:9}]};
 store.set(W.RECAP_KEY,hook);load(old);await drain();
 assert.equal(old.vipRpg.ending,'home');assert.deepEqual(JSON.parse(store.get(W.RECAP_KEY)),[...P.ENDINGS.home.recap],'pre-ending save: 上次 = its ending line');assert.equal(doc.getElementById('sb-rpg-card'),null,'no card on load');
 n++;
 // a save that has not reached the ending keeps its chapter hook
 const mid={resonance:{completed:['harbor:H-05','forest:R-04']},vipRpg:{v:1,firstWin:1},vipChimes:{memories:[]},cats:[{protagonist:true,level:5}]};
 store.set(W.RECAP_KEY,hook);load(mid);await drain();assert.equal(store.get(W.RECAP_KEY),hook,'unfinished save keeps its line');assert.equal(mid.vipRpg.ending,undefined);n++;
 // a save reaching E-03 now: the ending card plays and 上次 becomes that ending's line
 const S2={resonance:{completed:['harbor:H-05']},vipRpg:{v:1,firstWin:1,skye:'draw'},vipChimes:{memories:['first-bell','tide-promise','root-nap','lantern-night','two-cans']},cats:[{protagonist:true,level:5}]};
 const t=[];const walk=e=>{if(e.textContent)t.push(e.textContent);e.children.forEach(walk);};const card=()=>{t.length=0;const r=doc.getElementById('sb-rpg-card');if(r)walk(r);return r;};const tap=async r=>{(function f(e){return e.className==='rc-go'?e:e.children.map(f).find(Boolean);})(r).onclick();await drain();};
 load(S2);// PA 03:48Z: no priming event; the first resonance event after the load is the B-04 completion itself
 // B-04 in play: the finale card plays one beat per tap (7), then its face, then closes
 S2.resonance.completed=[...S2.resonance.completed,'finale:B-04'];fire();await drain();
 const fin=P.freshPages(P.chapterById('finale'),campaign.scenes),beats=[...[fin.answer,fin.reveal].filter(Boolean).map(p=>p.line),...fin.after];assert.equal(beats.length,7,'story build: B-04 no longer says the one-half promise, so the finale card says it and plays all 7');
 for(let k=0;k<beats.length;k++){const r=card();assert.ok(r,'beat '+(k+1)+' on screen');assert.ok(t.includes(beats[k][0]),'beat '+(k+1)+' is its own tap');assert.ok(t.includes((k+1)+'/'+beats.length));await tap(r);}
 {const r=card();assert.ok(t.includes(fin.question[0])&&t.includes(fin.title[0]),'finale face: title + hook');assert.deepEqual(JSON.parse(store.get(W.RECAP_KEY)),[...fin.question]);await tap(r);assert.equal(card(),null);}n++;
 // E-01..E-03 later: the ending card plays and 上次 becomes that ending's line
 S2.resonance.completed=[...S2.resonance.completed,'epilogue:E-01','epilogue:E-02','epilogue:E-03'];fire();await drain();
 assert.equal(S2.vipRpg.ending,'home');assert.deepEqual(JSON.parse(store.get(W.RECAP_KEY)),[...P.ENDINGS.home.recap],'fresh ending: 上次 = ending line');
 card();assert.ok(t.includes(P.ENDINGS.home.title[0]),'ending card shown');assert.ok(t.includes(P.SKYE_END.draw[0]),'Skye answers the draw pick');n++;
 for(const c of P.CHAPTERS)for(const l of [c.answer.line,c.reveal.line,...(c.after||[])]){assert.ok(((l[0].match(/[：:]「/g)||[]).length)<=1,c.id+': one speaker per beat: '+l[0]);assert.ok(((l[1].match(/\w: "/g)||[]).length)<=1,c.id+': one speaker per beat (en): '+l[1]);}n++;
 {const en=[];for(const L of P.LANDS)for(const f of [false,true])for(const l of [false,true])en.push(P.secretShort(L,f,false,l));for(const h of [0,3,8])for(const r of [false,true])en.push(P.echoShort(h,null,false,r));
  for(const t of en)assert.ok(t.split(/\s+/).filter(w=>/\w/.test(w)).length<=10&&!/[\u4e00-\u9fff]/.test(t),'en short line stays short and English: '+t);}n++;
}
// Title before any Continue (supervisor 14e #1, scorer B 652cb2b4): the very first title visit reads the last-played slot.
{
 const mkT=()=>{const byId=new Map();const mk=tag=>{const e={tag,children:[],style:{},textContent:'',hidden:false,parentElement:null,append(...k){for(const c of k){c.parentElement=e;e.children.push(c);if(c.id)byId.set(c.id,c);}},prepend(c){c.parentElement=e;e.children.unshift(c);if(c.id)byId.set(c.id,c);},after(c){const a=e.parentElement;c.parentElement=a;a.children.splice(a.children.indexOf(e)+1,0,c);if(c.id)byId.set(c.id,c);},setAttribute(){},remove(){}};let id='';Object.defineProperty(e,'id',{get:()=>id,set:v=>{id=v;byId.set(v,e);}});return e;};
  const doc={head:mk('head'),body:mk('body'),createElement:mk,getElementById:k=>byId.get(k)||null,querySelector:()=>null,addEventListener(){}};const acts=mk('div');const cont=mk('button');cont.id='intro-continue';acts.append(cont);doc.body.append(acts);return doc;};
 const title=async(slot,own=true)=>{const doc=mkT(),store=new Map(own?[[W.RECAP_KEY+':slot2',JSON.stringify(P.chapterById('finale').question)]]:[[W.RECAP_KEY+':slot1',JSON.stringify(P.ENDINGS.true.recap)]]),loads=[];
  const win={document:doc,State:{S:{resonance:{completed:[]},cats:[]},save(){return {ok:true};},activeSlot:()=>'slot2',getSaveSlot:id=>id==='slot2'&&slot?{slotId:id,data:{snapshotVersion:1,state:slot}}:null,load(){loads.push(1);}},localStorage:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)},addEventListener(){},setInterval:()=>1,setTimeout:()=>1,clearTimeout(){},Battle:{CaptureBattle:function(){}},CustomEvent:function(){},dispatchEvent(){},__game:{scene:'title',battle:null}};
  W.install(win);for(let k=0;k<10;k++)await new Promise(r=>setTimeout(r,20));
  return {line:doc.getElementById('intro-recap')?.textContent,loads:loads.length};};
 const fin=(ending,mem)=>({resonance:{completed:['harbor:H-04','harbor:H-05','finale:B-04','epilogue:E-03']},vipRpg:{v:1,firstWin:1,...(ending?{ending}:{})},vipChimes:{memories:mem},cats:[{protagonist:true,level:9}]});
 let r=await title(fin('true',['first-bell']));assert.equal(r.line,'上次：'+P.ENDINGS.true.recap[0],'first title visit, ended save holding the hook: the ending line');assert.equal(r.loads,0,'no save is loaded for it');n++;
 r=await title(fin(null,['first-bell','tide-promise','root-nap','lantern-night']));assert.equal(r.line,'上次：'+P.ENDINGS.home.recap[0],'first title visit, save that ended before endings: its derived ending line');n++;
 r=await title({resonance:{completed:['harbor:H-04','harbor:H-05','forest:R-04']},vipRpg:{v:1,firstWin:1},cats:[]});assert.equal(r.line,'上次：'+P.chapterById('finale').question[0],'unfinished save: the stored line stays');
 r=await title(null);assert.equal(r.line,'上次：'+P.chapterById('finale').question[0],'no slot: the stored line stays');n++;
 // director live 04:29Z #6: lines are per slot. Slot 1 ended; slot 2 (the one 继续故事 opens) is mid-story with no line of its own yet:
 // the title shows slot 2's chapter-1 hook from its save, never slot 1's ending line.
 r=await title({resonance:{completed:['harbor:H-05']},vipRpg:{v:1,firstWin:1,ch1:1},cats:[]},false);assert.equal(r.line,'上次：'+P.CH1.question[0],'per-slot: slot 2 shows its own hook');
 r=await title({resonance:{completed:['harbor:H-04','harbor:H-05','forest:R-04']},vipRpg:{v:1,firstWin:1,chq:'forest'},cats:[]},false);assert.equal(r.line,'上次：'+P.chapterById('forest').question[0],'per-slot: from the save\'s last chapter');
 r=await title({resonance:{completed:['prologue:P-05']},vipRpg:{v:1},cats:[]},false);assert.ok(!r.line,'per-slot: a prologue slot shows no other slot\'s line');n++;
 // supervisor 14g #2: a slot reused for a new game (a fresh 序章 where an ending used to be) drops the old game's line from that slot
 {const doc=mkT(),store=new Map([[W.RECAP_KEY+':slot2',JSON.stringify(P.ENDINGS.true.recap)],[W.NEXT_KEY+':slot2','["旧","old"]']]);const win={document:doc,State:{S:{resonance:{completed:[]},cats:[]},save(){return {ok:true};},activeSlot:()=>'slot2',getSaveSlot:()=>({data:{snapshotVersion:1,state:{resonance:{completed:['prologue:P-01']},vipRpg:{v:1},cats:[]}}})},localStorage:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)},addEventListener(){},setInterval:()=>1,setTimeout:()=>1,clearTimeout(){},Battle:{CaptureBattle:function(){}},CustomEvent:function(){},dispatchEvent(){},__game:{scene:'title',battle:null}};
  W.install(win);await new Promise(r=>setTimeout(r,50));assert.ok(!doc.getElementById('intro-recap')?.textContent,'reused slot: no old ending line');assert.equal(store.has(W.RECAP_KEY+':slot2'),false);assert.equal(store.has(W.NEXT_KEY+':slot2'),false);n++;}
}
// director live 04:29Z #1: chapter 1 ends on its card (H-05 in play), per pick; #8 the ch2 card does not repeat R-04's spoken line.
for(const pick of ['draw','go']){
 const byId=new Map();const mk=tag=>{const e={tag,children:[],className:'',textContent:'',style:{},parent:null,append(...k){for(const c of k){c.parent=e;e.children.push(c);if(c.id)byId.set(c.id,c);}},replaceChildren(...k){e.children=[];e.append(...k);},remove(){if(e.parent)e.parent.children=e.parent.children.filter(x=>x!==e);if(byId.get(e.id)===e)byId.delete(e.id);},setAttribute(){},focus(){},prepend(x){x.parent=e;e.children.unshift(x);},after(){}};let id='';Object.defineProperty(e,'id',{get:()=>id,set:v=>{id=v;byId.set(v,e);}});return e;};
 const doc={head:mk('head'),body:mk('body'),createElement:mk,getElementById:k=>byId.get(k)||null,querySelector:()=>null,addEventListener(){}};
 const H={},timers=[],store=new Map(),toasts=[];
 const S={resonance:{completed:['prologue:P-05','harbor:H-04']},vipRpg:{v:1,firstWin:1,skye:pick},vipChimes:{memories:[]},cats:[{protagonist:true,level:3}]};
 const win={document:doc,State:{S,save(){return {ok:true};},activeSlot:()=>'slot1'},localStorage:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)},addEventListener:(k,f)=>{(H[k]??=[]).push(f);},setInterval:()=>1,setTimeout:f=>{timers.push(f);return timers.length;},clearTimeout(){},Battle:{CaptureBattle:function(){}},CustomEvent:function(){},dispatchEvent(){},__game:{scene:'map',battle:null,toast:t=>toasts.push(t)}};
 W.install(win);const fire=()=>H['cat-bond-resonance-changed'].forEach(f=>f());const drain=async()=>{for(let k=0;k<20;k++){timers.splice(0).forEach(f=>f());await new Promise(r=>setTimeout(r,20));}};
 (H['cat-bond-active-save-changed']||[]).forEach(f=>f());
 S.resonance.completed=[...S.resonance.completed,'harbor:H-05'];fire();await drain();
 const t=[];const walk=e=>{if(e.textContent)t.push(e.textContent);e.children.forEach(walk);};const card=()=>{t.length=0;const r=doc.getElementById('sb-rpg-card');if(r)walk(r);return r;};const tap=async r=>{(function f(e){return e.className==='rc-go'?e:e.children.map(f).find(Boolean);})(r).onclick();await drain();};
 const c=P.ch1Card(pick);
 let r=card();assert.ok(r,'ch1 card on screen after H-05 ('+pick+')');assert.ok(t.includes(P.CH1.title[0]));assert.ok(t.includes('栖蓝')&&t.includes('暮铃姐姐，你的铃坠刚才也响了？'),'beat 1: Skye asks about the pendant');assert.ok(t.includes('1/2'));await tap(r);
 r=card();assert.ok(t.includes(c.reveal.line[0]),'beat 2: Skye answers the '+pick+' pick');await tap(r);
 r=card();assert.ok(t.includes(P.CH1.question[0]),'face: the ch1 hook');assert.ok(t.includes('风铃镇')&&t.includes('眠根林')&&t.filter(x=>x==='？').length===4,'face: the six-bell strip, Windchime lit, Rootsleep next');await tap(r);assert.equal(card(),null);
 assert.deepEqual(JSON.parse(store.get(W.RECAP_KEY+':slot1')),[...P.CH1.question],'上次 = the ch1 hook, per slot');assert.equal(S.vipRpg.chq,'harbor');assert.equal(toasts.length,0,'no Skye toast in place of the card');
}
n++;
{const r04=JSON.stringify(campaign.scenes.find(x=>x.id==='forest:R-04').lines.map(l=>l.text?.zh||''));const rv=P.chapterById('forest').reveal.line[0];assert.ok(!r04.includes(rv.replace(/……/g,'').slice(0,8)),'ch2 reveal is not R-04\'s spoken line');assert.doesNotMatch(rv,/七年前那晚/);n++;}
{const wr=fs.readFileSync(new URL('../game/js/resonance/world-runtime.mjs',import.meta.url),'utf8'),ap=fs.readFileSync(new URL('../game/js/resonance/ambient-play.mjs',import.meta.url),'utf8'),dp=fs.readFileSync(new URL('../game/js/resonance/developer-preview.mjs',import.meta.url),'utf8'),du=fs.readFileSync(new URL('../game/js/resonance/dialogue-ui.mjs',import.meta.url),'utf8');
 assert.match(wr,/wild\?\.point,[^\]]*\.\.\.chapterExits\(v,w\)\.map\(r=>r\.point\)\];\n  for\(const q of/,'#2 glints keep clear of the gates');
 assert.match(wr,/!nearbyExploration\(target,k==="npc"\|\|k==="discovery"\?\.30:\.22\)\)return/,'#3 glints show from the arrival point');
 assert.match(wr,/showRewardPopup\(result\.souvenir\?\["获得「"\+result\.souvenir\[0\]\+"」 · 地区专长"/,'#4 the keepsake is named');
 
 assert.match(du,/vipRpg\?\.skye==="draw"\?\[\[\{speaker:"qilan",text:\{zh:"阿婆到家了！我们一起画的那条路，她一步都没绕。"/,'#7 H-05 follows the draw pick');
 assert.match(dp,/if\(done\.includes\('harbor:H-05'\)\)\{const R=\{v:1,firstWin:1,wild:3,skye:'draw',ch1:1,chq:'harbor'\}/,'#11 jumps carry vipRpg');n++;}
{const RD=await import('../game/js/resonance/regional-discoveries.mjs');const f=RD.discoveries.sky.steps.find(x=>x.id==='feather1');
 assert.deepEqual(f.at,[0.16,0.61],'#2 feather 1 is walked to up the path, not at the 返回千灯城 gate');assert.deepEqual(f.point.map(x=>+x.toFixed(3)),[0.22,0.6]);
 const reserved=[[.10,.80],[.10,.70],[.10,.60],[.10,.655],[.18,.55],[.18,.45],[.18,.505]];const out=RD.layoutDiscoveries([f],reserved,540,960)[0].point.map(x=>+x.toFixed(3));
 assert.deepEqual(out,[0.22,0.6],'#2/#3 the layout keeps it in place (>=52 px from the gate, Wren and 远帆), so it is drawn from the arrival point (real build: shotsh/probe-s.log)');n++;}
// #5 behaviour (supervisor 14g #1): the real ambient-play module with a stub DOM. 稍后再聊 closes the talk; the next tap on that NPC
// only toasts; a second tap within 5 s opens it again.
{const H={},stage={children:[],append(x){x.parent=stage;stage.children.push(x);}};const mk=tag=>{const e={tag,children:[],className:'',textContent:'',dataset:{},parent:null,append(...k){for(const c of k){c.parent=e;e.children.push(c);}},replaceChildren(...k){e.children=[];e.append(...k);},remove(){if(e.parent)e.parent.children=e.parent.children.filter(x=>x!==e);},setAttribute(){},onclick:null,type:''};return e;};
 const toasts=[];const S={};const prev={document:globalThis.document,window:globalThis.window,CustomEvent:globalThis.CustomEvent};
 globalThis.document={readyState:'complete',getElementById:id=>id==='stage'?stage:null,createElement:mk,addEventListener(){}};
 globalThis.window={addEventListener:(k,f)=>{(H[k]??=[]).push(f);},State:{S},__game:{scene:'map',toast:t=>toasts.push(t)},WorldMap:{currentRegion:'sky'},CatBondResonance:{isCurrentAction:()=>true,captureAction:()=>1,ambientAvailable:()=>[{id:'lingyu:prepare-flight'}],ambient:()=>({ok:true})},MorrowwishI18n:{get:()=>'zh'}};
 await import('../game/js/resonance/ambient-play.mjs?test=14g');
 const ask=()=>H['cat-bond-resonance-npc-profile'].forEach(f=>f({detail:{id:'lingyu',ambient:[{id:'lingyu:prepare-flight',npc:'lingyu',region:'sky'}]}}));
 const open=()=>stage.children.length>0;const find=(e,txt)=>e.textContent===txt?e:e.children.map(c=>find(c,txt)).find(Boolean);
 ask();assert.ok(open(),'the side talk opens on the first tap');const later=find(stage.children[0],'稍后再聊');assert.equal(typeof later.onclick,'function','稍后再聊 has a handler');later.onclick();assert.ok(!open(),'稍后再聊 closes it');
 ask();assert.ok(!open(),'the next tap does not re-pop it');assert.equal(toasts.length,1);assert.match(toasts[0].zh,/再点一次/);
 ask();assert.ok(open(),'a second tap within 5 s opens it');
 Object.assign(globalThis,prev);n++;}
// starbell-14-story-g (director 06:00Z, on the E-02 to ch6 live list)
check('g F1: the next Echo skips an unowned gift: a heard-ready story Echo first, then the next story Echo, the gift only when alone',()=>{
 const done=new Set(['harbor:H-05','forest:R-01','forge:E-01']),reached=v=>done.has(v.scene);
 const nx=P.nextEcho(VIGNETTES,[],reached);assert.equal(nx.id,'tide-promise');assert.ok(!nx.gift);
 assert.equal(P.nextEcho(VIGNETTES,['tide-promise','root-nap'],reached).id,'lantern-night','lantern-night is ready after E-01');
 assert.equal(P.echoShort(0,P.nextEcho(VIGNETTES,['tide-promise','root-nap'],reached),true,true),'旧事 0/8 · 下一段在铃谱里');
 assert.equal(P.nextEcho(VIGNETTES,['tide-promise','root-nap','lantern-night'],reached).id,'two-cans','nothing ready: the next story Echo, not the gift');
 const story=VIGNETTES.filter(v=>!v.gift).map(v=>v.id);assert.equal(P.nextEcho(VIGNETTES,story,reached).id,'first-bell','the gift is named once it is the only one left');
 assert.equal(P.nextEcho(VIGNETTES,VIGNETTES.map(v=>v.id),reached),null);
 const src=read('../game/js/rpg/win-card.mjs');assert.equal((src.match(/nextEcho\([^)]*,v=>REACHED\(v,S\)\)/g)||[]).length,3,'all three callers pass reached');
});
check('g N1: a card page that replays its land\'s scene is dropped by rule; ch5 1/2 stays; both gone opens on the face',()=>{
 const f=id=>P.freshPages(P.chapterById(id),campaign.scenes),has=p=>p?p.line[0]:null;
 assert.equal(f('forge').answer,null);assert.equal(f('forge').reveal,null);
 assert.equal(f('sky').answer,null);assert.equal(f('sky').reveal,null);
 assert.equal(has(f('library').answer),P.chapterById('library').answer.line[0],'ch5 1/2 (Luna confesses) stays');assert.equal(f('library').reveal,null);
 assert.equal(f('starfall').answer,null);assert.equal(f('starfall').reveal,null);
 assert.ok(f('forest').answer&&f('forest').reveal,'ch2 pages are new lines');assert.ok(f('finale').answer,'finale 1/7 stays');assert.ok(f('finale').reveal,'story build: finale 2/7 (the one-half promise) is said on the card, not in B-04');
 for(const pick of ['draw','go']){const c=P.freshPages(P.ch1Card(pick),campaign.scenes);assert.ok(c.answer&&c.reveal,'ch1 '+pick);}
 assert.ok(P.replayShare('所以这次的黑雾，不是自己冒出来的？','封印？……所以这次的黑雾，不是自己冒出来的？')===1);
 assert.ok(P.replayShare('完全不同的一句新台词出现了','所以这次的黑雾')===0);
 const r=W.showLandCard(fakeDoc(),f('forge'),'',null,'','');assert.equal(r.beats,0,'ch3 opens on its face');r.close?.();
 const r5=W.showLandCard(fakeDoc(),f('library'),'',null,'','');assert.equal(r5.beats,1,'ch5 keeps one page');r5.close?.();
 const rf=W.showLandCard(fakeDoc(),f('finale'),'',null,'','');assert.equal(rf.beats,2+P.chapterById('finale').after.length,'finale keeps 1/7, 2/7 (story build) and the resolution beats');rf.close?.();
 assert.match(read('../game/js/rpg/win-card.mjs'),/showLandCard\(win\.document,freshPages\(c,scenes\)/);
});
{const D=await import('../game/js/resonance/regional-discoveries.mjs');
 const w={location:'library',cargo:null,interactions:{},positions:{}},v=c=>({regions:['library','starfall'],completed:c});
 const lib=['library:M-01','library:M-02','library:M-03','library:M-04'];
 assert.ok(D.availableDiscoveries('library',w,v(lib)).length>0,'open after M-03');
 assert.ok(D.availableDiscoveries('library',w,v([...lib,'library:M-05'])).length>0,'open after the chapter ends');
 assert.equal(D.availableDiscoveries('starfall',{...w,location:'starfall'},v(['starfall:F-01','starfall:F-05'])).length,0,'Starfall waits for E-03');
 assert.ok(D.availableDiscoveries('starfall',{...w,location:'starfall'},v(['starfall:F-01','starfall:F-05','epilogue:E-03'])).length>0);
 assert.match(read('../game/js/rpg/win-card.mjs'),/later=c\.id==="starfall"&&/);n++;}
check('g N3: a guardian won before its land\'s bell is done says a land-local line; after the chapter end the next-bell hook stays',()=>{
 const b={regionalCombat:{region:'forge'},storyBoss:true},S=c=>({vipRpg:{v:1,firstWin:1},resonance:{completed:c},resonanceExploration:{location:'forge'}});
 assert.deepEqual(W.planCard(S(['forge:E-03']),b,{level:3}).cliff,[...P.LOCAL_CLIFF]);
 assert.deepEqual(W.planCard(S(['forge:E-03','forge:E-04']),b,{level:3}).cliff,[...W.CLIFF.guardian]);
 assert.deepEqual(W.planCard({...S([]),resonanceExploration:{location:'sky'}},{storyBoss:true},{level:3}).cliff,[...P.LOCAL_CLIFF],'region from the save when the battle has none');
 assert.ok(P.hanCount(P.LOCAL_CLIFF[0])<=12&&!/[\u4e00-\u9fff]/.test(P.LOCAL_CLIFF[1]));
});
check('g: Wren\'s after-chapter line answers S-03 「以后你挑，我跟着」',()=>{
 const src=read('../game/js/resonance/ambient-play.mjs'),m=src.match(/"lingyu:prepare-flight":\{[^\n]*"hint":\["([^"]+)","([^\n]+?)"\]\}/);assert.ok(m);
 assert.match(m[1],/以后你挑/);assert.match(m[1],/我跟着/);assert.doesNotMatch(m[1],/准备下一趟飞行/);assert.match(m[2],/pick the wind/);
 assert.ok(read('../game/js/resonance/engine.mjs').includes('以后你挑，我跟着'),'the S-03 line it answers (engine.mjs choice echo)');
});
console.log('story-14: '+n+' checks passed');
