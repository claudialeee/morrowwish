// Elsewhere VIP human pace (SPEC-human-pace A1-A7, 2026-12-24): no story line advances on a timer; a tap in the first
// 0.5 s after new lines never skips them; choices wait 0.6 s; a decision clock waits for a reading pause at the A3 rate;
// a toast stays its reading time; no screen shows more than 2 text blocks. Node only, real files, zh and en.
import fs from 'node:fs';
import vm from 'node:vm';
const dir='src/vip-games/elsewhere/';
const fail=m=>{throw Error('Elsewhere VIP pace: '+m)};
const LIVES=['amalfi','paris','tokyo','moon','maldives'];
const ctx={console,setTimeout,clearTimeout,requestAnimationFrame:f=>f(),document:{addEventListener(){}},localStorage:{getItem:()=>null,setItem(){}},window:null};
ctx.window=ctx;vm.createContext(ctx);
for(const f of [...LIVES.map(id=>'life-'+id+'.js'),'life-engine.js'])vm.runInContext(fs.readFileSync(dir+f,'utf8'),ctx,{filename:f});
const E=ctx.ElsewhereLife,core=E._,eng=fs.readFileSync(dir+'life-engine.js','utf8');
const P=core.pace;if(!P)fail('the engine must expose its pace (ElsewhereLife._.pace)');
// A3 reading time: max(2.5 s, 1 s + chars/6 s) zh, max(2.5 s, 1 s + words/3 s) en.
const need=t=>{const zh=/[一-鿿]/.test(t);const n=zh?(t.match(/[一-鿿]/g)||[]).length:t.split(/\s+/).filter(Boolean).length;return Math.max(2500,1000+(zh?n/6:n/3)*1000)};
// A1: every lobby life waits for a tap on every line.
for(const id of LIVES)if(ctx.ELSEWHERE_LIVES[id].autoAdvance===true)fail(id+' must not auto-advance lines');
if(!/life\.autoAdvance===true&&beatPending/.test(eng))fail('auto-advance stays opt-in');
// C4: a tap anywhere on the dialogue advances, with no extra confirm or long-press.
if(!/e\.target\.closest\?\.\("\.lf-body,\.lf-art"\)\)b=root\.querySelector\('\.lf-bar \[data-lf="beat"\],\.lf-bar \[data-lf="next"\]'\)/.test(eng)||/contextmenu|pointerdown[^\n]*setTimeout|longpress/i.test(eng))fail('a tap on the story text or picture must continue, with no long-press');
if(/closest\?\.\("[^"]*lf-coach[^"]*"\)\)b=root/.test(eng))fail('a tap on a hint must not continue: the hint stays until its action');
// A2: the tap that closed one line cannot skip the next.
if(!(P.beatGuard>=500))fail('a tap in the first 0.5 s after new lines must not advance (beatGuard '+P.beatGuard+')');
if(!/Date\.now\(\)<Math\.max\(fadeEnd,beatGuard\)/.test(eng)||!/beatGuard=newEls\.length\?Date\.now\(\)\+PACE\.beatGuard:0/.test(eng))fail('the beat guard must be armed on new lines and checked on Continue taps');
// A2/A5: fresh choices wait 0.6 s.
if(!(P.choiceGuard>=600)||!/choiceGuard=Date\.now\(\)\+PACE\.choiceGuard;/.test(eng))fail('fresh choices must not take a tap in their first 0.6 s (choiceGuard '+P.choiceGuard+')');
// A4: a decision clock waits for the A3 reading time of what is on screen.
for(const t of ['你按了一下。铃飘走了。','克兰说：「第七条写得很清楚，今晚出了事故，这家酒店就归我。你要是不服，就拿出证据来，别只会站在那儿发愣。」 出示哪条线索？ 艾拉的观测笔记 前台的值班表 九号套房的钥匙','Crane says the clause is clear: an incident tonight and the hotel is his. Show me proof.','Hi.'])
 {const got=P.readPause(t);if(got<need(t))fail('reading pause '+got+' ms is under the reading time '+need(t)+' ms for: '+t)}
// No cap: a 120-word screen still gets its full reading time.
{const long=Array(120).fill('word').join(' ');if(P.readPause(long)<need(long))fail('the reading pause must not be capped below A3');const lz='字'.repeat(200);if(P.readPause(lz)<need(lz))fail('the zh reading pause must not be capped below A3')}
if(!/until:settled\+PACE\.readPause\(seen\)/.test(eng))fail('the decision clock must use the reading pause');
// C2: every timed decision (Moon duel rounds, crack, hold, flicker; Amalfi kitchen) gives at least 7 s to choose after the
// reading pause, in every state and on the first night; before the clock runs the cue says it is timed and for how long.
const timed=[];for(const id of LIVES)for(const [k,sc] of Object.entries(ctx.ELSEWHERE_LIVES[id].scenes))if(sc.timer!=null)
 for(const st of [{f:{},runs:0},{f:{shaky:true},runs:0},{f:{shaky:true,late:true},runs:1}])for(const n of [1,2,3]){
  const v=typeof sc.timer==='function'?(()=>{try{return sc.timer(st,n)}catch{return null}})():sc.timer;if(v==null)continue;timed.push(id+'.'+k+'='+v);if(v<7)fail(id+' '+k+': a timed decision of '+v+' s is under 7 s')}
if(!timed.length)fail('no timed decisions found');
if(!/wait:\["限时 %n 秒 · 读完后开始","Timed: %n s · starts after reading"\]/.test(eng))fail('the cue must say a decision is timed, and for how long, before its clock runs');
// A3: the lobby toast stays its reading time.
const dreams=fs.readFileSync(dir+'dreams.js','utf8');const m=/function toastMs\(msg\)\{[^\n]*\}/.exec(dreams);if(!m)fail('dreams.js must size the toast with toastMs');
const toastMs=vm.runInNewContext('('+m[0]+')');
for(const t of ['已复制分享文案和链接','Share link copied','https://morrowwish.vercel.app/vip/content/elsewhere/ — 有人把五种人生，寄给了你。信没有署名，每一种人生只有一天。','The letter is unsigned. Each life lasts one day and hides a secret, and the people there remember your choices.','https://morrowwish.vercel.app/vip/content/elsewhere/?ref=share-copy-fallback'])
 if(toastMs(t)<need(t))fail('toast '+toastMs(t)+' ms under '+need(t)+' ms for: '+t);
if(!/hidden=true\},toastMs\(msg\)\)/.test(dreams))fail('toast() must hide after toastMs(msg)');
// A6: no screen shows more than 2 text blocks (story box, coach hint, claim sheet), zh and en, on random runs of every life.
const count=h=>['class="lf-body"','class="lf-coach"','class="lf-claim"'].filter(k=>h.includes(k)&&!(k==='class="lf-body"'&&/class="lf-body"[^>]*><\/div>/.test(h))).length;
let seed=5;const rand=()=>((seed=(seed*1103515245+12345)%2147483648)/2147483648),any=a=>a[Math.floor(rand()*a.length)],val=(v,s)=>typeof v==='function'?v(s):v;
let screens=0;
for(const L of ['zh','en'])for(const id of LIVES)for(let run=0;run<60;run++){
 core.use(id,{v:1,found:[],secret:false,runs:run%3,run:null},{track(){},lang:()=>L});
 for(let step=0;step<400;step++){const sc=core.scene(),s=core.s;const h=core.html();screens++;
  if(count(h)>2)fail(id+' '+L+' '+s.at+': more than 2 text blocks on screen');
  if(sc.kind==='end')break;
  if(sc.kind==='jump'){if(!s.jumped)core.jump();else core.next();continue}
  if(sc.kind==='hub'){if(s.visited.length>=sc.max){core.next();continue}const left=val(sc.spots,s).filter(p=>!s.visited.includes(p));core.visit(any(left));continue}
  if(sc.kind==='search'){const open=sc.spots.map((p,i)=>i).filter(i=>!s.looked.includes(i));if(core.lookLeft()>0&&open.length&&rand()<.8)core.look(any(open));else core.next();continue}
  if(sc.choices&&!s.res){const list=core.choicesOf();core.pick(any(list).i);continue}
  core.next()}}
console.log('Elsewhere VIP pace: 5 lives tap-to-continue; beat guard '+P.beatGuard+' ms, choice guard '+P.choiceGuard+' ms; decision clocks wait the A3 reading time; toast sized to its text; timed decisions '+[...new Set(timed)].join(', ')+'; '+screens+' screens with at most 2 text blocks');
