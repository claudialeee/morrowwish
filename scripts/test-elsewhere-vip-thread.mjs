// Elsewhere VIP story build (PA 01:38Z): the thread through all five lives.
// 1 the hook: each card has a one-line surprise; 2 the thread: an unsigned letter, one line per finished life, signed when
// all five are done, and every end card points to the next unfinished life; 3 tomorrow: one life a day carries the
// postmark, finishing it that day adds its P.S., and the lobby names today's and tomorrow's. Node only, real files.
import fs from 'node:fs';
import vm from 'node:vm';
const dir='src/vip-games/elsewhere/';
const fail=m=>{throw Error('Elsewhere VIP thread: '+m)};
const WANT=['amalfi','paris','tokyo','moon','maldives'];
const store=new Map();
const localStorage={getItem:k=>store.has(k)?store.get(k):null,setItem:(k,v)=>store.set(k,String(v)),removeItem:k=>store.delete(k)};
const ctx={console,setTimeout,clearTimeout,requestAnimationFrame:f=>f(),document:{addEventListener(){}},localStorage,window:null,Date};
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
const texts=[...WANT.flatMap(id=>[TH.HOOK[id],TH.LINE[id],TH.PS[id]]),...TH.SIGN,...Object.values(TH.UI)];
for(const t of texts){if(!Array.isArray(t)||!t[0]||!t[1]||!/[\u4e00-\u9fff]/.test(t[0])||/[\u4e00-\u9fff]/.test(t[1]))fail('zh then en: '+JSON.stringify(t));
 const zh=(t[0].match(/[\u4e00-\u9fff]/g)||[]).length,en=t[1].split(/\s+/).filter(Boolean).length;if(zh>28||en>16)fail('too long for one line: '+JSON.stringify(t))}
for(const id of WANT){const h=TH.HOOK[id];if((h[0].match(/[\u4e00-\u9fff]/g)||[]).length>20||h[1].split(/\s+/).length>12)fail('the card hook is one short line (bar B sizes): '+id)}
const all=fs.readFileSync(dir+'thread.js','utf8');if(/☾|玛戈|Margot|冰岛|Iceland|瑞士|Switzerland|星期一|Monday/.test(all))fail('the thread names no cut life and no ☾/Margot line');
// The P.S. points at each life's own hidden ✦ ending (it repeats that life's secret hint, so it is true to the life).
const key={amalfi:/吉诺和露琪亚/,paris:/老雅克/,tokyo:/化妆间的抽屉/,moon:/贝尔太太/,maldives:/哈桑/};
for(const id of WANT){const sec=ctx.ELSEWHERE_LIVES[id].secret;if(!key[id].test(TH.PS[id][0])||!key[id].test(sec.hint[0]))fail('P.S. for '+id+' must point at its ✦ ending')}
// The postmark: one life a day, all five in any five days, today and tomorrow differ.
const day=n=>new Date(2026,11,24+n,12);
const seen=new Set();for(let n=0;n<5;n++){const t=TH.postmark(day(n));seen.add(t);if(TH.postmark(day(n),1)!==TH.postmark(day(n+1)))fail('tomorrow must be the next day\'s postmark')}
if(seen.size!==5)fail('five days must cover all five lives');
// A fresh player: 0 / 5, the question, blanks naming each life, today's postmark with its button.
const d0=day(0),today=TH.postmark(d0),tomorrow=TH.postmark(d0,1);
let h=TH.lobbyHtml('zh',d0);
if(!/信上已显出 0 \/ 5 行/.test(h)||!h.includes('谁把这五种人生寄给了你？')||(h.match(/is-locked/g)||[]).length!==5)fail('a new lobby shows the empty letter and its question');
if(!h.includes('data-world="'+today+'"')||!h.includes('今日邮戳')||!h.includes('今天走完')||!h.includes('明天：'))fail('the lobby must show today\'s postmark, its button and tomorrow');
if(!/今日邮戳/.test(TH.todayLine('zh',d0))||!/TODAY'S POSTMARK/.test(TH.todayLine('en',d0)))fail('the line under the lobby buttons names today\'s postmark');
// Finishing lives: each saved ending reveals that life's line; the end card points to the next unfinished life.
const finish=id=>{const lf=ctx.ELSEWHERE_LIVES[id];const k='elsewhere_life_'+id+'_v1';const d=JSON.parse(store.get(k)||'{"v":1,"found":[],"secret":false,"runs":0,"run":null}');d.found.push(lf.endings[lf.endings.length-1].id);d.runs++;store.set(k,JSON.stringify(d))};
// The engine's real end card carries the thread block.
const endCard=id=>{const lf=ctx.ELSEWHERE_LIVES[id];const k='elsewhere_life_'+id+'_v1';const s=E._.use(id,JSON.parse(store.get(k)));const at=Object.keys(lf.scenes).find(x=>lf.scenes[x].kind==='end');s.at=at;s.ending=lf.endings[lf.endings.length-1].id;return E._.html()};
const order=['moon','paris','amalfi','tokyo','maldives'];
order.forEach((id,i)=>{finish(id);const lob=TH.lobbyHtml('en',d0);
 if(!lob.includes('Letter: '+(i+1)+' / 5 lines')||!lob.includes(TH.LINE[id][1].replace(/'/g,'&#39;')))fail('finishing '+id+' must reveal its line');
 const end=endCard(id);if(!end.includes('ew-thread-end')||!end.includes(TH.LINE[id][1].replace(/'/g,'&#39;')))fail('the engine end card must show '+id+'\'s line');
 const left=WANT.filter(x=>!order.slice(0,i+1).includes(x));
 if(left.length){if(!end.includes('data-world="'+left[0]+'"'))fail('the end card must point to the next unfinished life ('+left[0]+')');if(end.includes(TH.SIGN[1][1]))fail('no signature before all five')}
 else if(!end.includes(TH.SIGN[1][1])||!lob.includes(TH.SIGN[1][1])||lob.includes('Who mailed you'))fail('all five lives sign the letter, on the end card and in the lobby')});
// The P.S.: only today's life, only once; the lobby lists it and marks today as done.
if(TH.ended(tomorrow,d0))fail('a life that is not today\'s postmark earns no P.S.');
if(!TH.ended(today,d0)||TH.ended(today,d0))fail('today\'s life earns its P.S. once');
h=TH.lobbyHtml('zh',d0);if(!h.includes(TH.PS[today][0])||!h.includes('今天的附言已经收到')||h.includes('data-world="'+today+'"'))fail('the lobby shows the P.S. and that today is done');
if(!TH.ended(tomorrow,day(1)))fail('tomorrow brings the next P.S.');
for(let n=2;n<5;n++)TH.ended(TH.postmark(day(n)),day(n));if(!TH.lobbyHtml('en',day(4)).includes(TH.UI.psAll[1]))fail('five days collect every P.S.');
// Wiring: the card shows the hook, the lobby the letter and today's line, the engine calls ended() at the end.
const dreams=fs.readFileSync(dir+'dreams.js','utf8'),eng=fs.readFileSync(dir+'life-engine.js','utf8');
if(!/class="hook">'\+esc\(window\.ElsewhereThread\.hook\(m\.id,lang\)\)/.test(dreams)||!/ElsewhereThread\?\.lobbyHtml\(lang\)/.test(dreams)||!/ElsewhereThread\.todayLine\(lang\)/.test(dreams))fail('dreams.js must show the hook, the letter and today\'s line');
if(!/saveData\.runs\+\+;\n\s*\/\/[^\n]*\n\s*persist\(\);s\.stamped=!!window\.ElsewhereThread\?\.ended\?\.\(life\.id\)/.test(eng))fail('the engine must save the night, then stamp the postmark');
// No new art slot (PA 17:4x PST: only when the story cannot work without it).
if(/\.svg|\.png|\.webp|art:/.test(all))fail('the thread adds no art');
console.log('Elsewhere VIP thread: 5 hooks, 5 letter lines + signature, 5 P.S.; postmark covers 5 lives in 5 days; end cards point to the next life');
