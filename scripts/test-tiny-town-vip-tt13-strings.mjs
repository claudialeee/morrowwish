// VIP Tiny Town (Gone to the Sea / long-way) check, kept in the repo from the staging tool lw-tt13-strings.mjs so it runs against the tree it sits in.
// tt-11 node-only check (no browser; PA 01:1x PST). Reads stroll-ui.js as text and evaluates its string table and the
// day gates (dayN/chOff/tmOff, t()) with a stub P, then checks scorer A's two deciding items as DOM strings:
//  A: Day 1 strings carry no chain, timing grade or sense goal; the chain is off through Day 5, timing through Day 4.
//  B: the start page has one instruction line <=20 Han; the evening card shows one goal line before a fold;
//     the go-home tip is not shown after a catch (only at sunset); lean() keeps every line <=20 Han.
// usage (repo root): node scripts/test-tiny-town-vip-tt13-strings.mjs [path to stroll-ui.js]
import fs from 'node:fs';import path from 'node:path';
const UI=process.argv[2]||'src/vip-games/tiny-town/long-way/stroll-ui.js'; // one path for every file read (map.js sits beside it)
const src=fs.readFileSync(UI,'utf8');
const css=fs.readFileSync(UI.replace(/stroll-ui\.js$/,'stroll.css'),'utf8');
let fails=0,checks=0;const ok=(c,m)=>{checks++;if(!c){fails++;console.log('FAIL',m)}else console.log('ok  ',m)};
const hanN=x=>(String(x).match(/[\u4e00-\u9fff]/g)||[]).length;
// 1. string table + gates
const a=src.indexOf('const dayN='),b=src.indexOf('const T={'),e=src.indexOf('\n};',b);
ok(a>0&&b>a&&e>b,'gate block and string table found');
const T=new Function('return ('+src.slice(b+8,e+2)+')')();
const gate=src.slice(a,b).replace(/const t=key=>/,'t=key=>');
let LANG='zh';
const mk=day=>new Function('T','tr','P','let t;'+gate+';return {t,chOff,tmOff,CH_OFF,WN_OFF,CH_SUB,TM_SUB};')(T,o=>o?(o[LANG]!=null?o[LANG]:o.en):'',day==null?null:{dayIndex:day});
const BAD_CH=/连击|chain|到了也续不上|×\s?\d|×\{/i,BAD_TM=/最佳|早了一点|晚了一点|金色弧线|金弧|gold arc|Best!|A little (early|late)/i,BAD_SENSE=/3 种感觉|three senses|感觉收齐/;
for(const lang of ['zh','en']){LANG=lang;
  for(const day of [null,0,1,2,3,4]){const g=mk(day),D=day==null?'title':'Day '+(day+1);
    ok(g.chOff(),`${lang} ${D}: chain off`);
    const leaks=[];for(const k of [...g.CH_OFF,...g.WN_OFF,...Object.keys(g.CH_SUB)]){const v=g.t(k);if(BAD_CH.test(v))leaks.push(k+'='+v)}
    ok(!leaks.length,`${lang} ${D}: every chain key is empty or neutral${leaks.length?' :: '+leaks.join(' | '):''}`);
    if(day==null||day<4){const tl=[];for(const k of Object.keys(g.TM_SUB)){const v=g.t(k);if(BAD_TM.test(v))tl.push(k+'='+v)}
      ok(g.tmOff()&&!tl.length,`${lang} ${D}: timing grade off, release says ${JSON.stringify(g.t('relBest'))}${tl.length?' :: '+tl.join(' | '):''}`)}
    else ok(!g.tmOff()&&BAD_TM.test(g.t('relBest')),`${lang} ${D}: timing grade on (${g.t('relBest')})`);
  }
  const g6=mk(5);ok(!g6.chOff()&&BAD_CH.test(g6.t('chainH'))&&g6.t('chainL2').length>0,`${lang} Day 6: chain rule and its one reset line show`);
}
LANG='zh';
// every play-time key that still says chain/timing on Day 1 (whitelist the journal/evening-fold ones)
{const g=mk(0),left=[];for(const k of Object.keys(T)){const v=g.t(k);if((BAD_CH.test(v)||BAD_TM.test(v))&&!/^(jBest|ffLabel|jTimes|bakeKnead|heroS2)$/.test(k))left.push(k)}
 console.log('info Day 1 keys still naming chain/timing (not gated; check where shown):',left.join(' ')||'none')}
// 2. sense goal
ok(/const jOn=\(\)=>false/.test(src),'sense set never shown (jOn false)');
ok(!/h\+=jCard\(m\)|\+jCard\(m\)/.test(src),'evening card does not grade on senses (jCard not rendered)');
// 3. start page (screen 001)
{const i=src.indexOf('function heroHTML')>0?src.indexOf('function heroHTML'):src.indexOf('lw-hero nz-hero'),j=src.indexOf('function setChrome',i),h=src.slice(i,j);
 ok(!/nz-howday|heroS1|heroS3|jGoal/.test(h),'start page: no how-a-day box and no sense-goal line');
 for(const lang of ['zh','en']){LANG=lang;const g=mk(null),one=g.t('heroOne');ok(lang==='zh'?hanN(one)<=20:one.split(/\s+/).length<=12,`${lang} start page line "${one}" (${lang==='zh'?hanN(one)+' Han':one.split(/\s+/).length+' words'})`)}}
// 4. evening card (screen 069)
{const i=src.indexOf('function eveningHTML'),j=src.indexOf('function tomorrowList',i),h=src.slice(i,j);
 // 905b6a11c (round 2 item 7): on Day 1 only, a "today's goal done" line (eveGoalD1) may sit between the score and the one goal line
 {const D1="(eveDay(m)===0&&m.lanternHome?'<p class=\"nz-goal nz-eve-done\"><b>'+esc(t('eveGoalD1'))+'</b></p>':'')+";
  const s0=h.indexOf('h=h0+'),s1=h.indexOf('<details class="nz-eve-more">',s0),seg=s0>0&&s1>s0?h.slice(s0+5,s1):'';
  const rest=seg.startsWith(D1)?seg.slice(D1.length):seg;
  ok(/<details class="nz-eve-more"><summary>/.test(h)&&/^\(h0x\?'<p class="nz-goal nz-eve-one"><b>'\+esc\(h0x\)\+'<\/b><\/p>':''\)\+'$/.test(rest),'evening card: score, (Day 1: goal-done line,) one goal line (h0x), the rest under one fold'+(rest?'':' :: segment not found'))}
 ok(/h0x=lean\(tr\(g1\)\)/.test(h),'evening goal line goes through lean() (<=20 Han)');
 LANG='zh';ok(hanN(mk(0).t('eveMore'))<=20,'fold label '+mk(0).t('eveMore'))}
// 4b. A's reading (a): before Day 6 no shown number or star hangs on an untaught rule
ok(/\(\+m\.day\|\|0\)<5\?'':'<div class="lw-score">/.test(src),'evening score hidden on Days 1-5 (chain, ×2 and timing change points)');
ok(/\.\.\.\(chOff\(\)\?\[\]:\[\[t\('jBest'\)/.test(src),'journal best-day score hidden on Days 1-5');
ok(/o\.points!=null&&!chOff\(\)/.test(src),'postcard points hidden on Days 1-5');
ok(/\.nz-hud \.nz-quest,\.nz-hud \.nz-combo,\.nz-hud \.nz-pts\{display:none!important\}/.test(css),'HUD score, combo and quest hidden in play');
{const i=src.indexOf('const ARITH='),j=src.indexOf('function toast(',i);const L=new Function('lang','return (()=>{'+src.slice(i,j)+';return lean})()')(()=>'zh');
 for(const x of ['★ 五点的海 +30','★ 阿朵要的三样都齐了！+50','📱 扑通。手机还在震就沉下去了。再也没人找得到你。+80'])ok(!/[+＋]\s?\d/.test(L(x)),`toast "${x}" shows no points -> "${L(x)}"`)}
// 4c. Day 6 chain + senses card (bar B, not reachable in a 2-minute session): heading + one rule line, senses as chips
{const i=src.indexOf("modal.type==='chain'"),h=src.slice(i,src.indexOf('else if',i));
 ok((h.match(/<p /g)||[]).length===2&&/<p class="lw-eyebrow">/.test(h)&&/<h2>/.test(h)&&/nz-chain-senses/.test(h),'Day 6 card: one heading, one rule line, the senses as chips');
 for(const lang of ['zh','en']){LANG=lang;const g=mk(5);for(const k of ['chainH','chainL2']){const v=g.t(k);ok(lang==='zh'?hanN(v)<=20:v.split(/\s+/).filter(w=>/[A-Za-z]/.test(w)).length<=12,`${lang} Day 6 ${k} "${v}"`)}}}
// 4d. tt-12 (scorer A 08:52Z): the release flash is a label, and Ada's card is one sentence per tap
{const i=src.indexOf('function hold(k,on){');ok(i>0&&/if\(k==='act'&&relFlash&&performance\.now\(\)<relFlash\.(until|lock)\)return;/.test(src.slice(i,i+500)),'act presses are ignored while 「品好了」 shows its first second (no walk you did not choose; pace A3 keeps the label up longer)')}
ok(/b\.classList\.toggle\('nz-act-flash',!!fl\)/.test(src)&&/#nzAct\.nz-act-flash\{background:transparent!important/.test(css),'the flash is drawn as a label (nz-act-flash, aria-disabled)');
{const i=src.indexOf('function bakeHTML'),h=src.slice(i,src.indexOf('\n// ',i));ok(/storySteps\(\['bakeL1','bakeL2','bakeL3'\]/.test(h)&&!/nz-inv-text/.test(h),"Ada's card: her three lines go through storySteps (one sentence per tap)");
 LANG='zh';const g=mk(0);let n=0;for(const k of ['bakeL1','bakeL2','bakeL3'])n+=(g.t(k).match(/.*?(?:[。！？]+[”"’」]?|[.!?]+[”"’]?(?=\s+["“‘A-Z(]|\s*$))\s*|.+$/g)||[]).filter(x=>x.trim()).length;ok(n>=3,`Ada's card has ${n} sentences, shown one at a time`)}
// 4e. tt-13 (release lead 09:22Z): every variant of the nz-bake-cost box is one line, <=20 Han / 12 words, no points
{const fs2=fs;const mapSrc=fs2.readFileSync(path.join(path.dirname(UI),'map.js'),'utf8');const PL=[...mapSrc.matchAll(/name: \{ en: '([^']*)', zh: '([^']*)' \}/g)].map(m=>({name:{en:m[1],zh:m[2]}}));ok(PL.length>10,'place names read from map.js ('+PL.length+')');
 const i=src.indexOf('function bakeCostHTML'),j=src.indexOf('\nfunction doBake',i),fsrc=src.slice(i,j);
 const hanN2=x=>(String(x).match(/[\u4e00-\u9fff]/g)||[]).length;
 for(const lang of ['zh','en']){LANG=lang;const g=mk(0);const names=PL.map(q=>q&&q.name?(q.name[lang]||q.name.en):null).filter(Boolean).sort((a,b)=>hanN2(b)-hanN2(a)||b.length-a.length);
  const runC=(lost,ph)=>new Function('S','vw','cuesNow','cueList','placeName','phoneLive','PHONE_DUE','hm','fmt','t','lang','esc','hanN',fsrc+';return bakeCostHTML()')(
    {t:ph?530:405},()=>({}),()=>lost.map((n,k)=>({catchable:true,inTime:true,to:410,eta:0,place:n})),[],x=>x,()=>ph,540,m=>Math.floor(m/60)+':'+String(m%60).padStart(2,'0'),(k,v)=>g.t(k).replace(/\{(\w+)\}/g,(_,q)=>v[q]!=null?v[q]:''),g.t,()=>lang,x=>String(x),hanN2).replace(/<[^>]+>/g,'');
  const cases=[['safe',[],false],['phone',[],true],['lose 1',names.slice(0,1),false],['lose 2',names.slice(0,2),false],['lose 4',names.slice(0,4),true],['lose all',names,false]];
  for(const [nm,l,ph] of cases){const x=runC(l,ph),lines=1,ok2=lang==='zh'?hanN2(x)<=20:x.split(/\s+/).filter(w=>/[A-Za-z]/.test(w)).length<=12;
   ok(ok2&&!/[+＋]\s?\d/.test(x),`${lang} Ada cost box (${nm}): "${x}" (${lang==='zh'?hanN2(x)+' Han':x.split(/\s+/).filter(w=>/[A-Za-z]/.test(w)).length+' words'})`)}}
 ok(!/<br>/.test(fsrc),'Ada cost box has no second line (<br>)');
 for(const lang of ['zh','en']){LANG=lang;const v=mk(0).t('duskSkip').replace('{a}','12:00').replace('{b}','17:30').replace('{h}','5').replace('{m}','30');ok(lang==='zh'?hanN(v)<=20:v.split(/\s+/).filter(w=>/[A-Za-z]/.test(w)).length<=12,`${lang} dusk card cost box (same template): "${v}"`)}}
// 5. go-home tip (screen 021)
{const n=(src.match(/showHint\(3\)/g)||[]).length,inSunset=/case 'sunset':[^\n]*showHint\(3\)/.test(src);
 ok(n===1&&inSunset,`go-home tip: showHint(3) only on the sunset event (${n} call)`)}
// 6. lean() cuts: run it on the long lines A named
{const i=src.indexOf('const ARITH='),j=src.indexOf('function toast(',i);
 const L=new Function('lang','return (()=>{'+src.slice(i,j)+';return lean})()')(()=>'zh');
 for(const x of ['跟着一股香味、一阵声音或一点闪光，走到镇上的某个时刻。','灯笼亮着的时候回到家。每天都有新的时刻、新的人和新的路。','阿朵的节日面包：社区花园 · 咖啡馆 · 沙滩 · 最晚第 3 天','明天更难：要连起 ×3 的连击'])
   ok(hanN(L(x))<=20,`lean "${x}" -> "${L(x)}" (${hanN(L(x))} Han)`)}
console.log(`\n${fails?'FAIL':'PASS'} lw-tt13-strings: ${checks-fails}/${checks} checks`);process.exit(fails?1:0);
