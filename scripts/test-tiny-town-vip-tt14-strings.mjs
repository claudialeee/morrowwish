// VIP Tiny Town (Gone to the Sea / long-way) check, kept in the repo from the staging tool lw-tt14-strings.mjs so it runs against the tree it sits in.
// tt-14 node-only check (PA 21:25Z). Red-first for the four player-visible items, on the real stroll-ui.js / stroll.css text:
//  1+2. the savour toast after lean(): never a bare 「新」, never a dangling 「·」, the moment name always shows (Days 1-7)
//  3.   the dusk (skip) card: no empty yellow box when duskBrk is '' (Days 1-5)
//  4.   while a card (modal) is open, the cue/hint lines under it are hidden (Day 2 morning card at 320)
// usage (repo root): node scripts/test-tiny-town-vip-tt14-strings.mjs [path to stroll-ui.js]
import fs from 'node:fs';
const P0=process.argv[2]||'src/vip-games/tiny-town/long-way/stroll-ui.js';
const src=fs.readFileSync(P0,'utf8'),css=fs.readFileSync(P0.replace(/stroll-ui\.js$/,'stroll.css'),'utf8');
let fails=0,checks=0;const ok=(c,m)=>{checks++;if(!c){fails++;console.log('FAIL',m)}else console.log('ok  ',m)};
const hanN=x=>(String(x).match(/[\u4e00-\u9fff]/g)||[]).length;
const a=src.indexOf('const dayN='),b=src.indexOf('const T={'),e=src.indexOf('\n};',b);
const T=new Function('return ('+src.slice(b+8,e+2)+')')();
const gate=src.slice(a,b).replace(/const t=key=>/,'t=key=>');
let LANG='zh';
const mk=day=>new Function('T','tr','P','let t;'+gate+';return {t};')(T,o=>o?(o[LANG]!=null?o[LANG]:o.en):'',{dayIndex:day});
const li=src.indexOf('const ARITH='),lj=src.indexOf('function toast(',li);
const L=new Function('lang','return (()=>{'+src.slice(li,lj)+';return lean})()')(()=>LANG);
// 1+2. the real toast expression from onEvent 'savoured'
const m=src.match(/toast\((\[?fmt\('tSavoured'.*?),'catch'\);/);ok(!!m,'savour toast expression found');
const expr=m?m[1]:"''";
const NAME={zh:'第一炉面包',en:'First bread'},NEW={zh:'新',en:'new'};
for(const lang of ['zh','en']){LANG=lang;
  for(const day of [0,1,2,3,4,5,6]){const g=mk(day),fmt=(k,v)=>g.t(k).replace(/\{(\w+)\}/g,(_,q)=>v[q]!=null?v[q]:'');
    const f=new Function('fmt','t','mName','e','return '+expr);
    for(const combo of [1,3])for(const daySense of [false,true])for(const first of [false,true]){
      const raw=f(fmt,g.t,()=>NAME[lang],{id:'bake',points:30,combo,daySense,first}),out=L(raw);
      const bad=[];if(!out.includes(NAME[lang]))bad.push('no name');if(/[·|]\s*$/.test(out))bad.push('dangling ·');
      if(out.trim()===NEW[lang])bad.push('bare new');if(first&&!new RegExp('(^|\\s)'+NEW[lang]+'$').test(out))bad.push('new tag lost');
      if(/[+＋]\s?\d/.test(out))bad.push('points');if(lang==='zh'&&hanN(out)>20)bad.push('>20 Han');
      if(bad.length||day===0&&combo===3&&first)ok(!bad.length,`${lang} Day ${day+1} combo ${combo} daySense ${daySense} first ${first}: ${JSON.stringify(raw)} -> ${JSON.stringify(out)}${bad.length?' :: '+bad.join(', '):''}`);
      else checks++;
    }}
}
LANG='zh';
// red-first exact cases from the shots
ok(L('★ 第一炉面包 +30 · 新')==='★ 第一炉面包 · 新',`lean("★ 第一炉面包 +30 · 新") -> ${JSON.stringify(L('★ 第一炉面包 +30 · 新'))}`);
ok(L('★ 第一炉面包 +30 · ')==='★ 第一炉面包',`lean("★ 第一炉面包 +30 · ") -> ${JSON.stringify(L('★ 第一炉面包 +30 · '))}`);
// other lean users keep their old result (invite place line, day sense, cue)
for(const [x,y] of [['栈桥 · 中午 · 分享一个秘密时刻','栈桥'],['今天的感觉：海风 · 这类时刻 ×2','今天的感觉：海风'],['✦ 沙滩那边，有什么在发亮 ↓ 2','✦ 沙滩那边，有什么在发亮 ↓ 2']])
  ok(L(x)===y,`lean unchanged for "${x}" -> ${JSON.stringify(L(x))}`);
// 3. dusk card
{const i=src.indexOf('function duskHTML(){'),j=src.indexOf('\n// ',i);ok(i>0&&j>i,'duskHTML found');
 // 905b6a11c: the dusk eyebrow names the part of day (pod0-4) through partOfDay; take the game's own helper
 const pm=src.match(/const partOfDay=(m=>[^;\n]*);/);ok(!!pm,'partOfDay helper found');const partOfDay=new Function('return ('+(pm?pm[1]:'()=>0')+')')();
 for(const lang of ['zh','en'])for(const day of [0,1,4,5]){LANG=lang;const g=mk(day),fmt=(k,v)=>g.t(k).replace(/\{(\w+)\}/g,(_,q)=>v[q]!=null?v[q]:'');
  const S={t:600,ctx:{sunset:1170},combo:3};
  const h=new Function('S','vw','driftBrk','t','fmt','esc','hm','DRIFT_LEAD','btn','driftH','partOfDay',src.slice(i,j)+';return duskHTML()')(S,()=>({combo:3}),v=>!!v,g.t,fmt,x=>String(x),x=>String(x),30,(a,l)=>'<button>'+l+'</button>',()=>2,partOfDay);
  if(day===0){const ey=(h.match(/<p class="lw-eyebrow">(.*?)<\/p>/)||[])[1]||'';ok(partOfDay(600)===1&&ey.includes(g.t('pod1'))&&!/\{\w+\}/.test(ey),`${lang} dusk eyebrow names the part of day: ${JSON.stringify(ey)}`)}
  const boxes=h.match(/<p class="nz-bake-cost"><b>(.*?)<\/b><\/p>/g)||[],empty=boxes.filter(q=>/<b>\s*<\/b>/.test(q));
  ok(!empty.length&&(day<5?boxes.length===1:boxes.length===2),`${lang} Day ${day+1} dusk card: ${boxes.length} box(es), ${empty.length} empty`)}}
LANG='zh';
// 4. card open hides the cue/hint lines under it
{const rule=css.match(/[^}]*body\.lw-modal-open[^{]*#nzCue[^{]*\{[^}]*\}/);
 ok(!!rule&&/visibility:\s*hidden/.test(rule[0]),`modal open hides #nzCue: ${rule?rule[0].trim():'no rule'}`);
 ok(!!rule&&/#nzHint/.test(rule[0])&&/#nzCoach/.test(rule[0]),'same rule covers #nzHint and #nzCoach');
 ok(/document\.body\.classList\.toggle\('lw-modal-open',!!h\)/.test(src),'renderModal sets body.lw-modal-open');}
console.log(`${checks-fails}/${checks} checks passed`);process.exit(fails?1:0);
