// Elsewhere VIP, Life 1 (the Moon): jxianhua's bars of 12-22 (PLAN.md, Project Agent 05:40Z 12-23).
// B: while playing, one story sentence per tap, and at most 2 instruction texts on screen, each at most 20 Chinese
//    characters or 12 English words. The engine's html() holds at most 1; the browser-only "↓ More options" cue is the 2nd.
// C: with no saved choice the game opens in Chinese, the homepage's first-visit default (public/lang.js).
import fs from 'node:fs';
import vm from 'node:vm';
const dir=process.env.EW_DIR||'src/vip-games/elsewhere/';
const fail=m=>{throw Error('Elsewhere VIP 9: '+m)};
const ctx={console,setTimeout,clearTimeout,requestAnimationFrame:f=>f(),document:{addEventListener(){}},window:null};
ctx.window=ctx;vm.createContext(ctx);
for(const f of ['life-moon.js','life-engine.js'])vm.runInContext(fs.readFileSync(dir+f,'utf8'),ctx,{filename:f});
const LIFE=ctx.ELSEWHERE_LIVES.moon,core=ctx.ElsewhereLife._;
const val=(v,st)=>typeof v==='function'?v(st):v;
let seed=9;const rnd=n=>{seed=(seed*1103515245+12345)%2147483648;return Math.floor(seed/65536)%n};
const INSTR=/<(?:p|div)[^>]*class="(lf-coach|lf-cue|lf-meter|lf-meta|lf-more)"[^>]*>([\s\S]*?)<\/(?:p|div)>/g;
const text=h=>h.replace(/<[^>]+>/g,'').replace(/&[a-z#0-9]+;/g,'x').trim();
// Stops outside quotes: a quote 「…」 or “…” is one sentence however many stops it holds.
// A stop just inside a closing quote still ends the sentence.
const sentences=(t,zh)=>{const m=t.replace(/\b(Mr|Mrs|Ms|Dr|St)\./g,'$1').replace(/\b([ap])\.m\./g,'$1m').replace(/\b([A-Z])\.(?=\s[A-Z])/g,'$1').replace(zh?/「[^」]*」/g:/“[^”]*”/g,q=>/[。！？.!?][」”]$/.test(q)?'Q'+(zh?'。':'. '):'Q');return (m.match(zh?/[。！？]+/g:/[.!?]+(?=\s|$)/g)||[]).length};
let beats=0,screens=0,maxInstr=0,worst='';
for(const lang of ['zh','en'])for(let run=0;run<300;run++){
 core.use('moon',{v:1,found:[],secret:false,runs:run%3,run:null},{track(){},lang:()=>lang});core.playView?.();
 for(let step=0;step<600;step++){const st=core.s,sc=core.scene();if(sc.kind==='end')break;
  const h=core.html().replace(/<details[\s\S]*?<\/details>/g,'');screens++;
  const ins=[...h.matchAll(INSTR)].map(m=>text(m[2])).filter(Boolean);
  if(ins.length>maxInstr){maxInstr=ins.length;worst=st.at+': '+ins.join(' | ')}
  if(ins.length>1)fail(`${lang} ${st.at}: ${ins.length} instruction texts on one screen (the browser's more-options cue makes it ${ins.length+1}): ${ins.join(' | ')}`);
  for(const t of ins){const n=lang==='zh'?(t.match(/[\u4e00-\u9fff]/g)||[]).length:t.split(/\s+/).filter(w=>/[A-Za-z]/.test(w)).length;
   if(n>(lang==='zh'?20:12))fail(`${lang} ${st.at}: instruction text over ${lang==='zh'?'20 characters':'12 words'}: ${t}`)}
  {const cl=h.match(/<p class="lf-claim">([\s\S]*?)<\/p>/),body=(h.match(/<div class="lf-body"[^>]*>([\s\S]*?)<\/div>/)||[])[1]||'';
   if(cl){const c=text(cl[1].replace(/<b>[^<]*<\/b>/,'')).replace(/[\s。！？.!?」”]/g,''),bt=text(body).replace(/[\s。！？.!?」”]/g,'');const tail=c.slice(-6);if(tail&&bt.includes(tail))fail(`${lang} ${st.at}: Crane's claim is on screen twice: ${text(body)}`)}
   const sh=h.match(/<div class="lf-shelf">([\s\S]*?)<\/div>/);if(sh&&sentences(text(sh[1]),lang==='zh')>1)fail(`${lang} ${st.at}: the newest-clue shelf holds a paragraph: ${text(sh[1])}`)}
  const g=core.beats(),b=st.beat||0;
  if(g.length){const story=(g[b]||[]).filter(l=>l&&l[0]!=='clue'&&l[1]);beats++;
   if(story.length>1)fail(`${lang} ${st.at}: one tap shows ${story.length} story lines`);
   for(const l of story){const t=String(Array.isArray(l[1])?l[1][lang==='zh'?0:1]:l[1]);if(sentences(t,lang==='zh')>1)fail(`${lang} ${st.at}: one tap shows more than one sentence: ${t}`)}
   if(b<g.length-1){st.beat=b+1;continue}}
  if(sc.kind==='jump'){if(!(st.at===LIFE.start?st.jumped:st.f['tap_'+st.at]))core.jump();else core.next();continue}
  if(sc.kind==='hub'){const left=val(sc.spots,st).filter(x=>!st.visited.includes(x));if(st.visited.length>=sc.max)core.next();else core.visit(left[rnd(left.length)]);continue}
  if(sc.kind==='search'){const open=sc.spots.map((x,i)=>i).filter(i=>!st.looked.includes(i)&&(core.lookLeft()>0||sc.spots[i].free?.(st)));
   if(open.length&&rnd(5)){core.look(open[rnd(open.length)]);continue}const hp=core.hops();if(hp.length)core.hop(hp[0]);else core.next();continue}
  if(sc.choices&&!st.res){const list=core.choicesOf();const i=rnd(list.length+1);core.pick(i===list.length?-1:list[i].i,i===list.length);continue}
  core.next()}}
// C: the game's language follows the homepage key, and Chinese when nothing is saved.
const dreams=fs.readFileSync(dir+'dreams.js','utf8'),idx=fs.readFileSync(dir+'index.html','utf8');
if(!/K=new Set\(\["morrowwish\.language"/.test(idx))fail('bar C: the VIP page must share the homepage language key unprefixed');
if(/navigator\.language/.test(dreams)||!/getItem\("morrowwish\.language"\)[\s\S]{0,200}return "zh"\}\)\(\);/.test(dreams))fail('bar C: with no saved choice the game must open in Chinese like the homepage');
// The VIP lobby shows only rebuilt, SHIPped lives (PA 12-23): a SHOWN list filters META, and opening a hidden life goes home.
{const m=dreams.match(/const SHOWN=\[([^\]]*)\];/);if(!m||!/"moon"/.test(m[1]))fail('the lobby must list the shown lives in a SHOWN array that holds "moon"');
 if(!/if\(!SHOWN\.includes\(META\[i\]\.id\)\)META\.splice\(i,1\)/.test(dreams)||!/if\(!SHOWN\.includes\(id\)\)\{renderHome\(\);return\}/.test(dreams))fail('hidden lives must leave the lobby and must not open by URL')}
// Tokyo residuals (evidence/elsewhere-life-tokyo/FINDINGS.md): a cover picture gets no jump marker (it sat beside the figure as a
// white block), and a duel tap whose text is the claim on the sheet leaves an empty body that must not hold its reserved height.
{const eng=fs.readFileSync(dir+'life-engine.js','utf8'),css=fs.readFileSync(dir+'life-engine.css','utf8');
 if(!/you&&f\?'<span class="lf-you"><\/span>'/.test(eng))fail('the jump marker belongs to a life\'s own scene art, not a cover picture');
 if(!/\.lf\.is-beats \.lf-body:empty\{min-height:0;margin-top:0\}/.test(css))fail('an empty story body must not leave a band under the picture');}
console.log(`Elsewhere VIP 9: bar B ${beats} taps one sentence each, ${screens} screens with at most ${maxInstr} instruction text in html (worst ${worst}); bar C homepage language`);
