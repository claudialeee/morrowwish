// VIP Starbell human pace, cards and story pages (SPEC-human-pace.md A1, A2, A5; ACCEPTANCE.md rows D6-D11, T8, P5-P7, P10, R2).
// The win/land/Skye cards run for real on a small DOM with a test clock; the other cards are read from source.
import assert from 'node:assert/strict';import fs from 'node:fs';import vm from 'node:vm';
const read=rel=>fs.readFileSync(new URL('../game/'+rel,import.meta.url),'utf8');
let n=0,failed=0;const check=async(name,fn)=>{try{await fn();n++;}catch(e){failed++;console.error('FAIL '+name+'\n  '+String(e.message).split('\n')[0]);}};

// The real pace helper, on a clock the test moves.
let T=1000;const perf={now:()=>T};const pctx={performance:perf,document:{documentElement:{lang:'zh'}},setTimeout:(f,ms)=>timers.push({at:T+(ms|0),f}),clearTimeout(){}};pctx.window=pctx;
const timers=[];vm.createContext(pctx);vm.runInContext(read('js/vip-pace.js'),pctx);const SBPace=pctx.SBPace;
const advance=ms=>{const end=T+ms;for(;;){timers.sort((a,b)=>a.at-b.at);const t=timers[0];if(!t||t.at>end)break;timers.shift();T=Math.max(T,t.at);t.f();}T=end;};

// A small DOM: elements, capture/bubble click dispatch (a capture listener on an ancestor can stop the button's onclick), ids.
class El{constructor(tag,doc){this.tagName=tag.toUpperCase();this.doc=doc;this.children=[];this.parent=null;this.className='';this._t='';this.style={setProperty(k,v){this[k]=v;},removeProperty(k){delete this[k];}};this.attrs={};this.ls=[];this.onclick=null;this.hidden=false;this.disabled=false;this._id='';this.dataset={};}
 get id(){return this._id;}set id(v){this._id=v;this.doc.ids.set(v,this);}
 get textContent(){return this._t+this.children.map(c=>c.textContent).join('');}set textContent(v){this._t=String(v);this.children=[];}
 append(...k){for(const c of k){if(typeof c==='string'){this._t+=c;continue;}c.parent=this;this.children.push(c);}}prepend(c){c.parent=this;this.children.unshift(c);}
 after(x){const P=this.parent;x.parent=P;P.children.splice(P.children.indexOf(this)+1,0,x);}
 remove(){if(this.parent)this.parent.children=this.parent.children.filter(x=>x!==this);this.parent=null;if(this._id&&this.doc.ids.get(this._id)===this)this.doc.ids.delete(this._id);for(const c of this.children)c.remove?.call(c);}
 replaceChildren(...k){for(const c of this.children)c.parent=null;this.children=[];this.append(...k);}
 setAttribute(k,v){this.attrs[k]=String(v);}getAttribute(k){return this.attrs[k]??null;}removeAttribute(k){delete this.attrs[k];}
 addEventListener(type,fn,cap){this.ls.push({type,fn,cap:!!(cap===true||cap?.capture)});}removeEventListener(){}
 focus(){}get isConnected(){let e=this;while(e.parent)e=e.parent;return e===this.doc.body||e===this.doc.head;}
 all(){return [this,...this.children.flatMap(c=>c.all())];}
 get classList(){const e=this;return {contains:c=>e.className.split(' ').includes(c),add:c=>{if(!e.classList.contains(c))e.className=(e.className+' '+c).trim();},remove:c=>{e.className=e.className.split(' ').filter(x=>x!==c).join(' ');},toggle(){}};}
}
function mkDoc(){const doc={ids:new Map(),createElement:t=>new El(t,doc),getElementById:k=>{const e=doc.ids.get(k);return e&&e.isConnected?e:null;},querySelector:()=>null,querySelectorAll:()=>[],addEventListener(){}};doc.head=new El('head',doc);doc.body=new El('body',doc);
 doc.defaultView={SBPace,performance:perf,setTimeout:(f,ms)=>{timers.push({at:T+(ms|0),f});return timers.length;},clearTimeout(){},setInterval:(f,ms)=>{const id={};const tick=()=>{if(id.dead)return;f();timers.push({at:T+ms,f:tick});};timers.push({at:T+ms,f:tick});return id;},clearInterval:id=>{if(id)id.dead=true;}};return doc;}
// A real click: capture listeners root-down, then the target's own onclick and bubble listeners, unless stopped.
function click(target){let stop=false;const ev={type:'click',target,stopPropagation(){stop=true;},stopImmediatePropagation(){stop=true;},preventDefault(){}};const path=[];for(let e=target;e;e=e.parent)path.unshift(e);
 for(const e of path.slice(0,-1)){for(const l of e.ls)if(l.type==='click'&&l.cap)l.fn(ev);if(stop)return false;}
 if(target.disabled)return false;target.onclick?.(ev);for(const l of target.ls)if(l.type==='click')l.fn(ev);for(const e of path.slice(0,-1).reverse())for(const l of e.ls)if(l.type==='click'&&!l.cap)l.fn(ev);return true;}
const byClass=(root,c)=>root.all().find(e=>e.className.split(' ').includes(c));

globalThis.MorrowwishI18n={get:()=>'zh'};
const W=await import('../game/js/rpg/win-card.mjs');
globalThis.window={SBPace,__game:{toast(m){toasts.push(m);}}};const toasts=[];

await check('P6 + A2: a land-card beat ignores a tap in its first 0.5 s, then advances; each new beat starts its own 0.5 s',()=>{
 const doc=mkDoc();doc.body.append(doc.createElement('div'));const stage=doc.createElement('div');stage.id='stage';doc.body.append(stage);
 const c={title:['标题','Title'],answer:{who:['阿婆','Gran'],line:['一','one']},reveal:{who:null,line:['二','two']},lit:1,question:['问','q']};
 let closed=0;W.showLandCard(doc,c,'',()=>closed++,'','');const root=doc.getElementById('sb-rpg-card');
 assert.ok(byClass(root,'rc-beat').textContent.includes('一'));
 click(byClass(root,'rc-go'));assert.ok(byClass(root,'rc-beat').textContent.includes('一'),'the tap 0 ms after the card opened did not skip beat 1');
 advance(520);click(byClass(root,'rc-go'));assert.ok(byClass(root,'rc-beat')?.textContent.includes('二'),'after 0.5 s the tap advances');
 click(byClass(root,'rc-go'));assert.ok(byClass(root,'rc-beat')?.textContent.includes('二'),'the tap that closed beat 1 cannot skip beat 2');
 advance(520);click(byClass(root,'rc-go'));advance(520);click(byClass(root,'rc-go'));assert.equal(closed,1,'face, then close');
});
await check('P5 + A2/A5: the win card Continue ignores a tap in its first 0.5 s; closing marks a dialogue close for A5; the goal line stops changing',()=>{
 const doc=mkDoc();const stage=doc.createElement('div');stage.id='stage';doc.body.append(stage);let goal='去找阿婆';doc.querySelector=s=>/rw-next|data-next-scene/.test(s)?{textContent:'主线下一步：'+goal}:null;
 let done=0;W.showWinCard(doc,{talent:[],goal:['下一步：x','Next: x']},()=>done++);const root=doc.getElementById('sb-rpg-card');
 click(byClass(root,'rc-go'));assert.equal(done,0,'a tap at 0 ms is ignored');
 advance(2000);goal='别的';advance(1000);assert.ok(byClass(root,'rc-goal').textContent.includes('去找阿婆'),'the goal line holds while the card is open');
 const before=SBPace.wait();click(byClass(root,'rc-go'));assert.equal(done,1);assert.ok(SBPace.wait()>=550&&before===0,'closing the card starts the 0.6 s quiet time');
});
await check('P5 + A5: the win card waits its delay before it shows (the box is hidden, then its 0.5 s guard starts)',()=>{
 const doc=mkDoc();const stage=doc.createElement('div');stage.id='stage';doc.body.append(stage);let done=0;
 W.showWinCard(doc,{talent:[],goal:['下一步：x','Next: x']},()=>done++,600);const root=doc.getElementById('sb-rpg-card'),box=byClass(root,'rc-box');
 assert.equal(box.style.visibility,'hidden');advance(600);assert.notEqual(box.style.visibility,'hidden');click(byClass(root,'rc-go'));assert.equal(done,0,'guard runs from the reveal');advance(520);click(byClass(root,'rc-go'));assert.equal(done,1);
});
await check('P7: Skye\'s reply is its own beat in her card (zh and en), waits for 继续 with a 0.5 s guard, and is no longer a toast',()=>{
 for(const k of ['zh','en']){globalThis.MorrowwishI18n={get:()=>k};toasts.length=0;
  const doc=mkDoc();const stage=doc.createElement('div');stage.id='stage';doc.body.append(stage);let picked=null;
  W.showSkyeCard(doc,id=>picked=id);const root=doc.getElementById('sb-rpg-card');advance(520);
  click(byClass(root,'rc-pick'));assert.equal(picked,'draw');assert.ok(doc.getElementById('sb-rpg-card'),'the card stays open for her reply');
  const reply=W.SKYE.after.draw[k==='zh'?0:1].replace(/^栖蓝：|^Skye: /,'');assert.ok(root.textContent.includes(reply),'reply shown in the card: '+k);
  const go=byClass(root,'rc-go');assert.equal(go.textContent,k==='zh'?'继续':'Continue');click(go);assert.ok(doc.getElementById('sb-rpg-card'),'a tap at 0 ms on the reply is ignored');
  advance(520);click(byClass(root,'rc-go'));assert.equal(doc.getElementById('sb-rpg-card'),null);assert.equal(toasts.length,0,'no toast');}
 globalThis.MorrowwishI18n={get:()=>'zh'};
});
await check('P5/P6: the ending card ignores a tap in its first 0.5 s',()=>{
 const doc=mkDoc();const stage=doc.createElement('div');stage.id='stage';doc.body.append(stage);let done=0;
 W.showEndingCard(doc,{title:['终','End'],text:['文','text']},'',()=>done++);const root=doc.getElementById('sb-rpg-card');click(byClass(root,'rc-go'));assert.equal(done,0);advance(520);click(byClass(root,'rc-go'));assert.equal(done,1);
});
const wc=read('js/rpg/win-card.mjs');
await check('A5: a story card (land, ending, Skye) never opens inside the 0.6 s after a dialogue closed',()=>{
 assert.match(wc,/function whenClear\(win,busy,fn,tries=0\)\{win\.setTimeout\(\(\)=>\{if\(busy\(\)\|\|win\.SBPace\?\.wait\?\.\(\)>0\)return whenClear/);
 assert.match(wc,/if\(talkOpen\(\)\|\|win\.SBPace\?\.wait\?\.\(\)>0\|\|doc\.getElementById\("sb-rpg-card"\)\)/);
 assert.match(wc,/showWinCard\(doc,card,null,delay\)/);
});
const cc=read('js/resonance/chapter-cinematics.mjs');
await check('D6 + R2: every acknowledge card (cinematic lines and end card) ignores a tap in its first 0.5 s and marks the close',()=>{
 const ack=cc.slice(cc.indexOf('function acknowledge('),cc.indexOf('controller.dispose=close'));
 assert.match(ack,/SBPace/);assert.match(ack,/GUARD\?\?500|ready\(/);assert.match(ack,/closed\?\.\(\)/);assert.doesNotMatch(ack,/\{once:true\}/,'a guarded tap must not use up the listener');
});
const nh=read('js/resonance/narrative-host.mjs');
await check('D7: the ending film captions wait for a tap (继续/Continue cue, 0.5 s guard); no 3400 ms auto timer; Skip stays',()=>{
 assert.doesNotMatch(nh,/showShot\(index\+1\),3400/);assert.match(nh,/res-ending-next/);assert.match(nh,/"继续":"Continue"/);assert.match(nh,/skip\.onclick=\(\)=>void finishFilm\(\)/);
 const film=nh.slice(nh.indexOf('async function showShot'),nh.indexOf('button.onclick=acknowledgeEnding'));assert.match(film,/SBPace|GUARD/);
});
await check('D11: the sixth-bell card button ignores a tap in its first 0.5 s',()=>{
 const six=nh.slice(nh.indexOf('const card=document.createElement("div");card.className="res-sixth-bell"'),nh.indexOf('function install('));assert.match(six,/GUARD\?\?500|ready\(/);assert.doesNotMatch(six,/button\.onclick=close;/);
});
await check('T8: one event\'s party/trust/garden notices go out as at most 2 toasts; more lines are joined into one',()=>{
 assert.match(nh,/if\(lines\.length>2\)window\.__game\?\.toast\?\.\(\{zh:lines\.map\(m=>m\.zh\)\.join\("；"\),en:lines\.map\(m=>m\.en\)\.join\("; "\)\}\);else lines\.forEach/);
 const ann=nh.slice(nh.indexOf('const announce='),nh.indexOf('const runtime=getSlotRuntime'));assert.equal((ann.match(/window\.__game\?\.toast\?\.\(/g)||[]).length,2,'only the flush calls toast');
});
const te=read('js/resonance/title-entry.mjs');
await check('D8: the title/prologue cards never turn by themselves (no AUTO timer, no fuse bar); Play ignores a tap in its first 0.5 s',()=>{
 assert.doesNotMatch(te,/const AUTO=\[[^\]]*[1-9]/);assert.doesNotMatch(te,/play\.onclick\(\);\},ms\)/);assert.doesNotMatch(te,/fuseFill\.animate/);
 assert.match(te,/play\.onclick=\(\)=>\{if\(!paceOk\(\)\)return;/);assert.doesNotMatch(te,/\},1100\)/,'supervisor r1 #1: no timer turns the bell card');assert.doesNotMatch(te,/One ring is enough/,'no 0.7 s line on the bell tap');assert.match(te,/Someone far off rang back"\);label\.textContent=tr\("是谁？","Who was it\?"\);heard=true;busy=false;play\.disabled=false;shownAt=performance\.now\(\);/,'the far answer waits for a tap, with the 0.5 s guard');assert.match(te,/if\(heard\)\{answered=true;render\(\);/);assert.doesNotMatch(te,/autoT|autoAnim/,'no dead auto timer');
});
const sc=read('js/story-cloud.js');
await check('D9 + D10: story-cloud pages, Q&A, boss gate and choice cards ignore a tap in their first 0.5 s; done() comes at least 0.6 s after the close',()=>{
 assert.match(sc,/function paceGuard\(overlay\)/);assert.ok((sc.match(/paceGuard\(overlay\)/g)||[]).length>=6,'sequence, questions, boss gate, combat choice, retry (and the definition)');
 assert.doesNotMatch(sc,/setTimeout\(\(\)=>\{overlay\.remove\(\);done\?\.\(\);\},220\)/);assert.match(sc,/paceDone\(done\)/);
});
const rb=read('js/duel/ring-back.mjs');
await check('P10: Ring Back: the coda line waits for Continue, the chord banner and the cue stay at least RT, the end card has a 0.5 s guard; grade words keep 650 ms',()=>{
 assert.doesNotMatch(rb,/later\(\(\)=>showEnd\(\),2600\)/);assert.match(rb,/sbd-coda-next/);
 assert.match(rb,/later\(\(\)=>\{banner\.className="sbd-banner";\},Math\.max\(900,paceRt\(text\)\)\)/);assert.match(rb,/\},Math\.max\(1400,paceRt\(text\)\)\);/);
 assert.match(rb,/w\.className="sbd-word";\},650\)/);assert.match(rb,/endCard\.dataset\.shownAt=/);
});

// ---- SPEC v2 C4: a tap anywhere on a story card (its box or the backdrop) advances, after the same 0.5 s guard; a choice is never picked by a tap off its buttons (C1).
const card=doc=>doc.getElementById('sb-rpg-card');const box=doc=>byClass(card(doc),'rc-box');
const fresh=()=>{const doc=mkDoc();const stage=doc.createElement('div');stage.id='stage';doc.body.append(stage);return doc;};
await check('C4: the win card closes on a tap on its backdrop or its text, not in its first 0.5 s',()=>{
 for(const where of ['backdrop','text']){const doc=fresh();let done=0;W.showWinCard(doc,{talent:[],goal:['下一步：x','Next: x'],did:['你闪开了','You dodged']},()=>done++);
  const target=where==='backdrop'?card(doc):byClass(card(doc),'rc-line')||box(doc);click(target);assert.equal(done,0,where+': a tap at 0 ms is ignored');
  advance(520);click(target);assert.equal(done,1,where+': a tap anywhere advances');}
});
const btUrl=read('js/rpg/win-card.mjs').match(/from "(\.\.\/resonance\/bell-talents\.mjs[^"]*)"/)[1];/* the same module instance win-card already loaded (a second copy would start its own timer) */const {PATHS}=await import(new URL('../game/js/rpg/'+btUrl,import.meta.url).href);const tids=PATHS.flatMap(p=>p.talents.map(t=>t.id)).slice(0,2);
await check('C4 + C1: while the win card waits for a Bell Talent pick, a tap off the picks does nothing; after the pick it advances',()=>{
 const doc=fresh();let done=0;W.showWinCard(doc,{talent:tids,goal:['下一步：x','Next: x']},()=>done++);advance(520);
 click(card(doc));click(box(doc));assert.equal(done,0,'no pick is made for the player and the card stays');
 assert.ok(card(doc).all().filter(e=>e.className==='rc-pick').every(b=>b.getAttribute('aria-pressed')==='false'),'nothing picked');
 click(card(doc).all().find(e=>e.className==='rc-pick'));click(card(doc));assert.equal(done,1,'after the pick a tap anywhere goes on');
});
await check('C4: land-card beats advance on a tap on the beat text or the backdrop; a tap on 详情 (Details) does not',()=>{
 const doc=fresh();const c={title:['标题','Title'],answer:{who:['阿婆','Gran'],line:['一','one']},reveal:{who:null,line:['二','two']},lit:1,question:['问','q']};
 let closed=0;W.showLandCard(doc,c,'回响全文',()=>closed++);advance(520);click(byClass(card(doc),'rc-beat'));assert.ok(byClass(card(doc),'rc-beat')?.textContent.includes('二'),'tap on the line advances');
 advance(520);click(card(doc));assert.ok(byClass(card(doc),'rc-question'),'tap on the backdrop advances to the face');
 advance(520);const sum=card(doc).all().find(e=>e.tagName==='SUMMARY');assert.ok(sum,'Details shown');click(sum);assert.equal(closed,0,'opening Details does not close the card');
 click(box(doc));assert.equal(closed,1);
});
await check('C4 + C1: the Skye card: a tap off her two picks does not answer for the player; her reply then closes on a tap anywhere',()=>{
 const doc=fresh();let picked=null;W.showSkyeCard(doc,id=>picked=id);advance(520);click(card(doc));click(box(doc));
 assert.equal(picked,null,'no pick');assert.ok(card(doc),'still open');
 click(byClass(card(doc),'rc-pick'));assert.equal(picked,'draw');click(card(doc));assert.ok(card(doc),'0.5 s guard on the reply');advance(520);click(box(doc));assert.equal(card(doc),null,'reply closes on a tap anywhere');
});
await check('C4: the ending card closes on a backdrop tap after 0.5 s',()=>{
 const doc=fresh();let done=0;W.showEndingCard(doc,{title:['终','End'],text:['文','text']},'',()=>done++);click(card(doc));assert.equal(done,0);advance(520);click(card(doc));assert.equal(done,1);
});
const isTapAll=(src,name)=>assert.match(src,name,'tap-anywhere wiring');
await check('C4: acknowledge cards advance on a tap anywhere on the card or its backdrop (buttons and links do their own thing)',()=>{
 const ack=cc.slice(cc.indexOf('function acknowledge('),cc.indexOf('controller.dispose=close'));
 assert.match(ack,/panel\.addEventListener\("click",e=>\{if\(paceInteractive\(e\.target,panel\)\)return;act\(\);\}\)/);assert.match(ack,/button\.addEventListener\("click",act\)/);
});
await check('C4: the sixth-bell card and the ending film (captions and its title card) advance on a tap anywhere',()=>{
 const six=nh.slice(nh.indexOf('const card=document.createElement("div");card.className="res-sixth-bell"'),nh.indexOf('function install('));
 assert.match(six,/card\.addEventListener\("click",e=>\{if\(e\.target\.closest\?\.\("button,a"\)\)return;button\.onclick\(\);\}\)/);
 assert.match(nh,/ending\.addEventListener\("click",e=>\{if\(e\.target\.closest\?\.\("button,a,input,select,textarea"\)\)return;if\(!finished\)\{if\(!next\.hidden\)next\.onclick\?\.\(\);\}else if\(!card\.hidden&&!button\.hidden\)button\.onclick\(\);\}\)/);
});
await check('C4: title/prologue cards advance on a tap anywhere, except the bell card, which waits for the bell',()=>{
 assert.match(te,/root\.addEventListener\("click",e=>\{if\(e\.target\.closest\?\.\("button,a"\)\)return;if\(!answered&&step===2&&!heard\)return;play\.onclick\(\);\}\)/);
});
await check('C4 + C1: story-cloud pages and the non-choice steps of its Q&A cards advance on a tap anywhere; choice cards never pick on a stray tap',()=>{
 assert.match(sc,/function paceTap\(overlay,beat,pick\)/);
 const seq=sc.slice(sc.indexOf('function showSequence('),sc.indexOf("requestAnimationFrame(()=>overlay.classList.add('is-visible'))"));assert.match(seq,/paceTap\(overlay,beat,\(\)=>overlay\.querySelector\('\.cb-story-next'\)\)/);
 assert.ok((sc.match(/paceTap\(overlay,beat,\(\)=>overlay\.querySelector\('\[data-pace-advance\]'\)\)/g)||[]).length>=2,'questions and the combat choice: only their Continue step');
 assert.ok((sc.match(/dataset\.paceAdvance='1'/g)||[]).length>=3,'Next question, Face the Reversed Bell, Continue the fight');
 const gate=sc.slice(sc.indexOf('function showBossGate('),sc.indexOf('const MULING_COMBAT_CHOICES'));assert.doesNotMatch(gate,/paceTap/,'the boss gate is a choice');
 assert.match(sc,/overlay\.addEventListener\('click',e=>\{if\(e\.target===overlay&&beat\.ready\(\)\)close\(\);\}\)/,'the NPC talk backdrop close also waits out the 0.5 s');
});
const wl=read('js/rpg/wild-loop.mjs');
await check('C4 + C1: the wild-fight-3 warning card stays until the player taps it (no timer), and a tap anywhere on it continues',()=>{
 const risk=wl.slice(wl.indexOf('const riskHold='),wl.indexOf('const start=G.startBattle'));assert.doesNotMatch(risk,/setTimeout\(end,ms\)/,'no auto-continue timer');assert.match(risk,/d\.addEventListener\("click",\(\)=>\{if\(!P\.ready\(key\)\)return;end\(\);\}\)/);
});
await check('C4: Ring Back: the coda line goes on with a tap anywhere on the duel; a won end card continues on a tap off its buttons, a lost one does nothing',()=>{
 assert.match(rb,/root\.addEventListener\("click",codaTap\)/);assert.match(rb,/endCard\._paceAdvance=res\.win\?cb:null/);assert.match(rb,/if\(ev\.target\.closest\?\.\("button,a,input,select,textarea,summary,details"\)\)return;endCard\._paceAdvance\?\.click\?\.\(\)/);
});
await check('D10/A1: the creek rescue outcome is a beat in its card (tap anywhere or 继续 after the guard), not a toast; zh labels show in zh',()=>{
  const c=read('js/story-cloud.js');const i=c.indexOf("cb-rescue-memory"),body=c.slice(i,c.indexOf('function showVolcanoAid',i));
  assert.doesNotMatch(body,/__game\?\.toast/,'no outcome toast');assert.match(body,/textContent=en\?reply\.en:reply\.zh/);assert.match(body,/paceTap\(overlay,beat,\(\)=>go\)/);assert.match(body,/b\.textContent=en\?label:zh/);
});
if(failed){console.error('pace-cards: '+failed+' failed, '+n+' passed');process.exit(1);}
console.log('pace-cards: '+n+' checks passed');process.exit(0);/* bell-talents.mjs keeps a module-level setInterval alive; end the run explicitly so node --test does not hang */
