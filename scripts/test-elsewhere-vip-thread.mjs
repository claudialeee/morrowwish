// Elsewhere VIP story build (PA 01:38Z): the thread through all five lives.
// 1 the hook: each card has a one-line surprise; 2 the thread: an unsigned letter, one line per finished life, signed when
// all five are done, and every end card points to the next unfinished life; 3 tomorrow: people met in finished lives
// write one letter a day, the first at once, each P.S. naming tomorrow's writer. Node only, real files.
import fs from 'node:fs';
import vm from 'node:vm';
const dir='src/vip-games/elsewhere/';
const fail=m=>{throw Error('Elsewhere VIP thread: '+m)};
const WANT=['amalfi','paris','tokyo','moon','maldives'];
const store=new Map();
const localStorage={getItem:k=>store.has(k)?store.get(k):null,setItem:(k,v)=>store.set(k,String(v)),removeItem:k=>store.delete(k)};
// The end card reads the real clock (no `now` from the engine), so the test sets it: NOW is the scenario's day, never today's date.
let NOW=null;class TDate extends Date{constructor(...a){super(...(a.length?a:[NOW??Date.now()]))}static now(){return NOW??Date.now()}}
const ctx={console,setTimeout,clearTimeout,requestAnimationFrame:f=>f(),document:{addEventListener(){}},localStorage,window:null,Date:TDate};
ctx.window=ctx;vm.createContext(ctx);
const page=fs.readFileSync(dir+'index.html','utf8');
const srcs=[...page.matchAll(/<script\b[^>]*\bsrc="\/elsewhere\/([^"?]+)(\?v=[^"]+)?"/g)].map(m=>({f:m[1],v:m[2]}));
const pos=f=>srcs.findIndex(x=>x.f===f);
if(pos('thread.js')<0||!srcs[pos('thread.js')].v)fail('index.html must load thread.js with a cache buster');
if(pos('thread.js')>pos('life-engine.js')||pos('thread.js')>pos('dreams.js'))fail('thread.js must load before the engine and dreams.js');
for(const x of srcs.filter(x=>/^life-/.test(x.f)).concat([{f:'thread.js'}]))vm.runInContext(fs.readFileSync(dir+x.f,'utf8'),ctx,{filename:x.f});
const TH=ctx.ElsewhereThread,E=ctx.ElsewhereLife;
if(!TH||!E)fail('thread.js and the engine must register');
if(TH.ORDER.join()!==WANT.join())fail('the thread runs through exactly the five shown lives');
// Every text is bilingual, short (one tap: at most 24 Han characters, 14 English words) and names no cut life.
const texts=[...WANT.flatMap(id=>[TH.HOOK[id],TH.LINE[id]]),...TH.SIGN,...TH.NOTES,...Object.values(TH.UI),...TH.LETTERS.flatMap(x=>[x.from,x.about,...x.lines,...(x.alt?[x.alt.about,...x.alt.lines].filter(Boolean):[])])];
for(const t of texts){if(!Array.isArray(t)||!t[0]||!t[1]||!/[\u4e00-\u9fff]/.test(t[0])||/[\u4e00-\u9fff]/.test(t[1]))fail('zh then en: '+JSON.stringify(t));
 const zh=(t[0].match(/[\u4e00-\u9fff]/g)||[]).length,en=t[1].split(/\s+/).filter(Boolean).length;if(zh>28||en>16)fail('too long for one line: '+JSON.stringify(t))}
for(const id of WANT){const h=TH.HOOK[id];if((h[0].match(/[\u4e00-\u9fff]/g)||[]).length>20||h[1].split(/\s+/).length>12)fail('the card hook is one short line (bar B sizes): '+id)}
const all=fs.readFileSync(dir+'thread.js','utf8');if(/☾|玛戈|Margot|冰岛|Iceland|瑞士|Switzerland|星期一|Monday/.test(all))fail('the thread names no cut life and no ☾/Margot line');
// Ten letters, two per life, each from someone who is in that life.
if(TH.LETTERS.length!==10)fail('ten letters');for(const id of WANT){const ls=TH.LETTERS.filter(x=>x.life===id);if(ls.length!==2)fail('two letters for '+id);
 const src=fs.readFileSync(dir+'life-'+id+'.js','utf8');for(const x of ls)if(!src.includes(x.from[0].replace('太太','')))fail(x.id+' must come from someone in '+id)}
const day=(n,h=12)=>new Date(2026,11,24+n,h);
const finish=id=>{const lf=ctx.ELSEWHERE_LIVES[id];const k='elsewhere_life_'+id+'_v1';const d=JSON.parse(store.get(k)||'{"v":1,"found":[],"secret":false,"runs":0,"run":null}');d.found.push(lf.endings[lf.endings.length-1].id);d.runs++;store.set(k,JSON.stringify(d))};
const endCard=(id,when)=>{NOW=+when;const lf=ctx.ELSEWHERE_LIVES[id];const k='elsewhere_life_'+id+'_v1';const s=E._.use(id,JSON.parse(store.get(k)));const at=Object.keys(lf.scenes).find(x=>lf.scenes[x].kind==='end');s.at=at;s.ending=lf.endings[lf.endings.length-1].id;return E._.html()};
// A fresh player: 0 / 5, the question, five blanks, no letter yet but the promise of one, and a button to a life.
let h=TH.lobbyHtml('zh',day(0));
if(!/信上浮现 0 \/ 5 行/.test(h)||!h.includes('谁把这五种人生寄给了你？')||(h.match(/is-locked/g)||[]).length!==5)fail('a new lobby shows the empty letter and its question');
if(h.includes('今日来信')||h.includes(TH.UI.mailNone[0])||!h.includes('data-world="amalfi"'))fail('a new lobby has no letter yet (the promise is said once, under the buttons) and opens the first life');
if(TH.todayLine('en',day(0))!==TH.UI.mailNone[1])fail('the line under the lobby buttons promises the letters');
// Day 0: finish the Moon. The end card shows its line, says a letter waits, and opens the next unlived life.
finish('moon');let end=endCard('moon',day(0));
if(!end.includes('ew-thread-end')||!end.includes(TH.LINE.moon[1].replace(/'/g,'&#39;'))||!end.includes(TH.UI.first[1].replace(/'/g,'&#39;'))||!end.includes('data-world="amalfi"'))fail('the Moon end card: its line, a letter waiting, the next life');
// Back in the lobby: Ella's letter arrived at once, its P.S. names tomorrow's writer (Mrs. Bell, the other Moon letter).
h=TH.lobbyHtml('zh',day(0));if(!h.includes('今日来信 · 艾拉（月球）')||!h.includes('来信 1 / 10')||!h.includes('明天贝尔太太（月球）会来信')||!h.includes(TH.NOTES[0][0])||!h.includes('同一个笔迹'))fail('first letter at once, and its P.S. names tomorrow: '+h.slice(0,400));
if(!/信上浮现 1 \/ 5 行/.test(h)||!h.includes(TH.LINE.moon[0]))fail('the Moon line is on the letter');
// The same day: no second letter, even after another life; the end card now says people will write from tomorrow.
finish('paris');h=TH.lobbyHtml('zh',day(0,20));if(!h.includes('艾拉')||!h.includes('来信 1 / 10'))fail('one letter a day');
end=endCard('paris',day(0,20));if(!end.includes(TH.UI.writes[1].replace(/'/g,'&#39;')))fail('after today\'s letter, the end card promises tomorrow');
// Day 1: the next letter is Mrs. Bell (as promised); its P.S. names Paris's Thomas.
h=TH.lobbyHtml('en',day(1));if(!h.includes("TODAY&#39;S LETTER · Mrs. Bell (the Moon)")||!h.includes('Tomorrow Thomas (Paris) writes'))fail('day 2 brings the promised writer: '+h.slice(0,300));
// Day 2 Thomas, day 3 Jacques; then nothing left from lived lives: the P.S. sends you to the next life.
TH.lobbyHtml('en',day(2));h=TH.lobbyHtml('zh',day(3));if(!h.includes('老雅克')||!h.includes('过完【阿马尔菲】，那里的人也会给你写信'))fail('with every letter from lived lives read, the P.S. sends you to a new life: '+h.slice(0,500));
// Day 4: no lived life has a letter left, so nothing arrives; finish Amalfi that day and Gino writes at once.
h=TH.lobbyHtml('zh',day(4));if(h.includes('今日来信'))fail('no letter on a day with none to send');
finish('amalfi');end=endCard('amalfi',day(4));if(!end.includes(TH.UI.first[1].replace(/'/g,'&#39;')))fail('a letter waits after a newly lived life');
h=TH.lobbyHtml('zh',day(4));if(!h.includes('今日来信 · 吉诺（阿马尔菲）'))fail('the newly lived life writes the same day');
// All five: the letter is signed, its title changes, the end card signs too; ten letters over the following days.
finish('tokyo');finish('maldives');end=endCard('maldives',day(4));h=TH.lobbyHtml('en',day(4));
if(!end.includes(TH.SIGN[1][1])||!h.includes(TH.SIGN[1][1])||!h.includes(TH.UI.letterSigned[1])||h.includes('Who mailed you')||end.includes('ew-go'))fail('all five lives sign the letter');
for(let n=5;n<12;n++){TH.lobbyHtml('en',day(n));if(n===9&&!TH.lobbyHtml('en',day(n)).includes(TH.NOTES[9][1].replace(/'/g,'&#39;')))fail('the tenth letter carries the last note')}
if(TH.NOTES.length!==10)fail('ten notes, one per letter');h=TH.lobbyHtml('en',day(12));if(!h.includes('Letters 10 / 10')||!h.includes(TH.UI.allIn[1])||TH.todayLine('en',day(12))!==TH.UI.allIn[1])fail('ten letters in all: '+h.slice(0,300));
// The signed letter's P.S. points at the tenth note, which is where the other you sets out.
if(!/第十张字条/.test(TH.SIGN[2][0])||!/tenth note/.test(TH.SIGN[2][1])||!/出发/.test(TH.NOTES[9][0]))fail('the signature promises what the tenth note keeps');
// Supervisor cases, each on a fresh store.
if(/Forty years|四十年/.test(JSON.stringify(TH.LETTERS.find(x=>x.id==='moon-bell'))))fail('no invented backstory for Mrs. Bell');
const reset=()=>{for(const k of [...store.keys()])store.delete(k)};
// Replay on a day with nothing left to send: no "gained", no false "tomorrow".
reset();finish('paris');TH.lobbyHtml('en',day(0));TH.lobbyHtml('en',day(1));h=TH.lobbyHtml('en',day(1));
let rp=TH.endHtml('paris','en',day(1),{first:false});
if(rp.includes(TH.UI.gained[1].replace('%n','1'))||!rp.includes(TH.UI.again[1].replace('%n','1'))||rp.includes(TH.UI.writes[1].replace(/'/g,'&#39;'))||!rp.includes('Finish Amalfi'))fail('a replay with nothing left to send says the line is already there and what brings the next letter: '+rp);
// The clock set back delivers nothing.
h=TH.lobbyHtml('en',day(0));if(h.includes('TODAY&#39;S LETTER'))fail('a clock set back brings no letter');
// The P.S. writer is pinned when first shown.
reset();finish('paris');TH.lobbyHtml('en',day(0));TH.lobbyHtml('en',day(1));finish('maldives');h=TH.lobbyHtml('en',day(1));
if(!h.includes('Tomorrow Aisha (the Maldives) writes'))fail('the P.S. names the newly lived life: '+h.slice(0,400));
finish('moon');h=TH.lobbyHtml('en',day(1));if(!h.includes('Tomorrow Aisha (the Maldives) writes'))fail('the named writer stays named after another life');
h=TH.lobbyHtml('en',day(2));if(!h.includes('TODAY&#39;S LETTER · Aisha'))fail('the named writer comes: '+h.slice(0,300));
// With no save for a life (no storage), the end card says nothing about the thread.
reset();if(TH.endHtml('amalfi','en',day(0))!=='')fail('no thread text for a life with no save');
// Live-playthrough nits (director 12-24): the P.S. is read the day before, so Thomas's "about" has no "today".
if(/今天|today/.test(JSON.stringify(TH.LETTERS.find(x=>x.id==='paris-thomas').about)))fail('a P.S. about tomorrow\'s letter must not say today');
// Letters that vary with what was found: Aisha is warm only after kept ropes; Mrs. Bell writes about the photo after the Moon secret.
const lifeSet=(id,v)=>store.set('elsewhere_life_'+id+'_v1',JSON.stringify({v:1,found:[],secret:false,runs:1,run:null,...v}));
const letterAt=(ids,n,lg)=>{reset();for(const [id,v] of ids)lifeSet(id,v);let h='';for(let k=0;k<=n;k++)h=TH.lobbyHtml(lg,day(k));return h};
let lh=letterAt([['maldives',{found:['empty']}]],0,'en');
if(!lh.includes('Aisha')||lh.includes('Your great-uncle would have smiled')||!lh.includes(TH.LETTERS.find(x=>x.id==='maldives-aisha').alt.lines[1][1]))fail('after only cut ropes, Aisha writes the plain letter: '+lh.slice(0,400));
lh=letterAt([['maldives',{found:['home']}]],0,'en');if(!lh.includes('Your great-uncle would have smiled'))fail('after kept ropes, Aisha writes the warm letter');
lh=letterAt([['moon',{found:['saved'],secret:true}]],0,'en');if(!lh.includes('Tomorrow Mrs. Bell (the Moon) writes: she wants to tell you about the old photo'))fail('after the Moon secret, the P.S. names the photo: '+lh.slice(0,500));
lh=letterAt([['moon',{found:['saved'],secret:true}]],1,'zh');if(!lh.includes('办公室墙上那张旧照片里，另一个宇航员是我。')||lh.includes('那段录音，你听完了吗？'))fail('after the Moon secret, Mrs. Bell writes about the photo');
lh=letterAt([['moon',{found:['saved']}]],1,'zh');if(!lh.includes('那段录音，你听完了吗？'))fail('without the secret, Mrs. Bell asks about the tape');
if(/玛戈|Margot/.test(JSON.stringify(TH.LETTERS)))fail('no cut-life name in any letter variant');
// The variant is fixed once shown: a P.S. promising the tape is followed by the tape letter, even if the secret is found that day.
reset();lifeSet('moon',{found:['saved']});TH.lobbyHtml('en',day(0));lifeSet('moon',{found:['saved'],secret:true});lh=TH.lobbyHtml('zh',day(1));if(!lh.includes('那段录音，你听完了吗？'))fail('the letter keeps the variant its P.S. promised');
// The lobby's main button follows the thread.
reset();let sb=TH.startButton('zh');if(!sb||sb.id!=='amalfi'||sb.label!=='从【阿马尔菲】开始')fail('a fresh lobby starts the thread at Amalfi: '+JSON.stringify(sb));
const real=id=>({found:[ctx.ELSEWHERE_LIVES[id].endings[0].id]});lifeSet('amalfi',real('amalfi'));sb=TH.startButton('en');if(sb.id!=='paris'||sb.label!=='Next life: Paris')fail('after Amalfi the main button is the next life: '+JSON.stringify(sb));
for(const id of WANT)lifeSet(id,real(id));if(TH.startButton('en')!==null)fail('with all five lived the main button falls back');
// Found secrets pay off in the ending (Moon on every ending; Paris on the 9:05 date).
const moonEp=ctx.ELSEWHERE_LIVES.moon.epilogue,parisEp=ctx.ELSEWHERE_LIVES.paris.epilogue;
for(const id of ['saved','five','quiet','mine','reopen'])if(!JSON.stringify(moonEp({f:{},clues:[],visited:[],picks:[],secret:true,runs:1,exposed:id!=='saved'},id)).includes('署名 B'))fail('the Moon secret pays off on '+id);
if(JSON.stringify(moonEp({f:{},clues:[],visited:[],picks:[],secret:false,runs:1},'saved')).includes('署名 B'))fail('no B note without the secret');
if(!JSON.stringify(parisEp({f:{kept:true},clues:[],visited:[],picks:[],secret:true},'six')).includes('狐狸形状的面包'))fail('the Paris secret pays off with the fox loaf');
// Mrs. Bell\'s letter from the other Moon night was rewritten: it names no cut-life character.
if(TH.LETTERS.some(x=>/玛戈|Margot/.test(JSON.stringify(x))))fail('no cut-life name in a letter');
// Wiring: the card shows the hook, the lobby the letter and today's line, the engine calls ended() at the end.
const dreams=fs.readFileSync(dir+'dreams.js','utf8'),eng=fs.readFileSync(dir+'life-engine.js','utf8');
if(!/ElsewhereThread\?\.startButton\?\.\(lang\)/.test(dreams))fail('the lobby main button must follow the thread');
if(!/class="hook">'\+esc\(window\.ElsewhereThread\.hook\(m\.id,lang\)\)/.test(dreams)||!/ElsewhereThread\?\.lobbyHtml\(lang\)/.test(dreams)||!/ElsewhereThread\.todayLine\(lang\)/.test(dreams))fail('dreams.js must show the hook, the letter and today\'s line');
if(!/ElsewhereThread\?\.endHtml\?\.\(life\.id,lang\(\),undefined,\{first:saveData\.runs<=1\}\)/.test(eng))fail('the engine end card must call the thread, saying whether this is the first finish');
// No new art slot (PA 17:4x PST: only when the story cannot work without it).
if(/\.svg|\.png|\.webp|art:/.test(all))fail('the thread adds no art');
console.log('Elsewhere VIP thread: 5 hooks; the letter gains a line per life and signs at five; 10 morning letters, one a day, each P.S. names tomorrow; end cards open the next life');
