// Twelve-case covers (the painting each case embeds in readyArt, src/casefiles-views.js):
// at every window width and browser zoom the cover's left and right edges sit on the edges
// of the text column it belongs to, at 3:2, uncropped, with space reserved before it
// loads and no horizontal scroll; no text block in that reading flow (the end-of-case recap
// included) is wider than the cover; every full line of Chinese text ends within 2px of the
// cover's right edge; English stays left-aligned. Serves the real Worker pages through a
// synthetic fixture code (never deployed); no network, no production data.
// By hand, full matrix: node scripts/test-casefiles-image-width.mjs
// (CASEFILES_IMAGE_CASES, CASEFILES_WIDTHS, CASEFILES_ZOOMS narrow it; CASEFILES_SCREENSHOTS=<dir>
// with CASEFILES_SHOT_ALL=1 saves a screenshot per page). CI runs a compact matrix from the
// CASEFILES_BROWSER_QA lane of scripts/test-casefiles-access.mjs.
import {createHash} from 'node:crypto';
import {mkdir} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {createRequire} from 'node:module';
import {handleCasefilesRequest as serve} from '../src/casefiles-access.js';
import {CASEFILES_CONTENT} from '../src/casefiles-content.js';
import {CASEFILES_VIEWS} from '../src/casefiles-views.js';

const host='https://morrowwish.pages.dev',key='Fixture8'; // Synthetic fixture, never deployed.
const hash=code=>createHash('sha256').update('mw-casefiles-short-v2:'+code).digest('hex');
const env={CASEFILES_SHORT_ACCESS_SHA256:hash(key),CASEFILES_SESSION_KEY:hash('fixture-signing/'+key)};
const c=(p,opt={})=>serve(new Request(host+p,opt),env,CASEFILES_CONTENT,CASEFILES_VIEWS);
const all=()=>Object.keys(CASEFILES_CONTENT.selected);
// The Chinese reading text the page justifies (the :is() list in BASE_CSS, src/casefiles-views.js).
const READING='.lead,.identity>p:not(.who),.scene,.paper-body p,.hint-text p,.rule,.reveal p,.reveal li>span';
const list=v=>String(v).split(',').filter(Boolean);
const FULL={windows:'280,320,360,375,390,414,600,760,959,960,1024,1150,1280,1366,1440,1920,2560',zooms:'0.5,0.67,0.75,0.8,0.9,1,1.1,1.25,1.5,1.75,2'};
export async function runCoverWidthCheck({cases=all(),windows=FULL.windows,zooms=FULL.zooms,screenshots}={}){
const login=await c('/casefiles12/unlock',{method:'POST',headers:{Origin:host,'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({code:key})});
const auth={headers:{Cookie:login.headers.get('Set-Cookie').split(';')[0]}};
const pick=list(cases);
if(!pick.length)throw Error('no twelve-case pages packed');
for(const slug of pick)if(!Object.hasOwn(CASEFILES_CONTENT.selected,slug))throw Error('not a packed twelve-case case: '+slug);
const {chromium}=createRequire(import.meta.url)('playwright');
// Chromium gets no LD_LIBRARY_PATH: a node build that sets one to its own older libstdc++ breaks the browser's GPU libraries.
const channel=process.env.CASEFILES_BROWSER_CHANNEL;
const browser=await chromium.launch({headless:true,...(channel?{channel}:{}),env:Object.fromEntries(Object.entries(process.env).filter(([k])=>k!=='LD_LIBRARY_PATH'))});
const dir=screenshots;if(dir)await mkdir(dir,{recursive:true});
// A window W device px wide at zoom z lays out W/z CSS px at devicePixelRatio z (what Chrome's zoom does).
const fails=[],served=new Set();let checks=0;
// The cover, its image, the content box of the column it sits in, every text block that reads with it
// (the overview, acts, clue, roles and, once opened, the end-of-case recap below the desk), and every
// full line of Chinese text in those blocks.
const measure=reading=>{
  const out=[],px=v=>parseFloat(v)||0,box=e=>{const b=e.getBoundingClientRect();return {s:(e.id?'#'+e.id:'')+(e.className?'.'+String(e.className).split(' ')[0]:'')||e.tagName.toLowerCase(),l:b.left,r:b.right};};
  for(const hero of document.querySelectorAll('.hero')){
    const img=hero.querySelector('img'),h=hero.getBoundingClientRect(),i=img.getBoundingClientRect();
    const ev=hero.closest('.col-ev'),col=ev&&getComputedStyle(ev).display!=='contents'?ev:hero.closest('.wrap');
    const cr=col.getBoundingClientRect(),cs=getComputedStyle(col);
    const left=cr.left+px(cs.paddingLeft)+px(cs.borderLeftWidth),right=cr.right-px(cs.paddingRight)-px(cs.borderRightWidth);
    const shown=e=>e.getClientRects().length&&!hero.contains(e);
    // Blocks that span the column: both edges on the cover's edges.
    const span=[...col.querySelectorAll('.lead,.overview,.identity,#progress,#task>h2,#task .evidence,#task .paper,.roles,.rule'),...document.querySelectorAll('#verdict .reveal,#verdict .rv,#verdict .review')].filter(shown).map(box);
    // Any text block at all in that reading flow: never past either edge of the cover.
    const inner=[...col.querySelectorAll('p,h2,h3,li,table'),...document.querySelectorAll('#verdict p,#verdict h2,#verdict h3,#verdict h4,#verdict li')].filter(shown).map(box);
    // Chinese full lines: each runs to the column's right edge (a block's last line and a line before a hard break end where they end).
    const lines=[];
    for(const p of document.querySelectorAll(reading)){
      if(!col.contains(p)&&!p.closest('#verdict'))continue;
      if(!shown(p)||!p.matches(':lang(zh)'))continue;
      const segs=[[]],walk=document.createTreeWalker(p,NodeFilter.SHOW_TEXT|NodeFilter.SHOW_ELEMENT);
      for(let n=walk.nextNode();n;n=walk.nextNode()){
        if(n.nodeType===1){if(n.tagName==='BR')segs.push([]);continue;}
        const r=document.createRange();
        for(let k=0;k<n.length;k++){r.setStart(n,k);r.setEnd(n,k+1);const b=r.getBoundingClientRect();if(b.width)segs[segs.length-1].push(b);}
      }
      for(const seg of segs){
        const rows=[];
        for(const b of seg){const row=rows.find(x=>Math.abs(x.mid-(b.top+b.bottom)/2)<b.height/2);if(row)row.right=Math.max(row.right,b.right);else rows.push({mid:(b.top+b.bottom)/2,right:b.right});}
        rows.sort((a,b)=>a.mid-b.mid).slice(0,-1).forEach((row,k)=>lines.push({s:box(p).s,k,right:row.right}));
      }
    }
    out.push({span,inner,lines,hero:{l:h.left,r:h.right,w:h.width,h:h.height,ar:getComputedStyle(hero).aspectRatio},img:{l:i.left,r:i.right,w:i.width,h:i.height,nw:img.naturalWidth,nh:img.naturalHeight},col:{l:left,r:right},
      recap:!!document.querySelector('#verdict .reveal'),scroll:document.documentElement.scrollWidth-document.documentElement.clientWidth});
  }
  return out;
};
// Opens the end-of-case recap the way a finished game does: a save with every question answered and the recap open.
const solveAll=()=>{
  const hash=s=>{let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return(h>>>0).toString(16).padStart(8,'0');};
  const V2=DATA.fmt===2,q={};
  for(const a of DATA.acts){const keys=V2?a.questions.map(x=>hash(JSON.stringify([x.prompt,x.options,x.check]))):[hash(JSON.stringify([a.question.prompt,a.question.why,a.question.answers,a.question.reasons,a.question.checkA,a.question.checkR]))];for(const k of keys)q[k]={s:true,m:0,h:0,w:0};}
  localStorage.setItem('mw12:'+DATA.id+':'+DATA.role,JSON.stringify({v:2,unlocked:2,reveal:true,q}));
};
// English (what a translated page reports): reading text stays left-aligned.
const englishAlign=reading=>{const h=document.documentElement,was=h.lang,els=[...document.querySelectorAll(reading)];if(!els.length)return {n:0,justified:0};if(getComputedStyle(els[0]).textAlign!=='justify')return {n:els.length,justified:-1};h.lang='en';const justified=els.filter(e=>getComputedStyle(e).textAlign==='justify').length;h.lang=was;return {n:els.length,justified};};
// Screenshot from the top of the page down to the end of the given block.
const shoot=async(page,name,until)=>{
  const {w,h}=await page.evaluate(sel=>{const e=document.querySelector(sel)||document.querySelector('.wrap>.lead');return {w:innerWidth,h:Math.ceil(e.getBoundingClientRect().bottom+scrollY+24)};},until);
  await page.screenshot({path:dir+'/'+name+'.png',fullPage:true,clip:{x:0,y:0,width:w,height:h}});
};
try{
  for(const slug of pick)for(const file of ['start.html','a.html','b.html'])for(const W of list(windows).map(Number))for(const z of list(zooms).map(Number)){
    const vw=Math.round(W/z);
    let release;const held=new Promise(r=>{release=r;});
    const ctx=await browser.newContext({viewport:{width:vw,height:Math.round(900/z)},deviceScaleFactor:z});
    await ctx.route('**/*',async route=>{
      const u=new URL(route.request().url());
      if(u.origin===host&&u.pathname.startsWith('/casefiles12/')){
        const r=await c(u.pathname+u.search,auth),body=Buffer.from(await r.arrayBuffer());
        // The cover players see is the case's painting embedded in readyArt (src/casefiles-views.js), served behind the case cookie.
        if(u.pathname.endsWith('/cover.webp'))await held;
        if(u.pathname.endsWith('/cover.webp')){const art=CASEFILES_VIEWS.cover(slug);if(r.status!==200||!art||!body.equals(Buffer.from(art.slice(art.indexOf(',')+1),'base64')))fails.push(slug+' cover.webp is not its embedded painting');else served.add(slug);}
        return route.fulfill({status:r.status,headers:Object.fromEntries(r.headers),body});
      }
      return route.fulfill({status:404,body:''});
    });
    const page=await ctx.newPage();
    await page.goto(host+'/casefiles12/'+slug+'/'+file,{waitUntil:'domcontentloaded'});
    // Before the painting arrives, its frame already holds the 3:2 space (no jump on load).
    const empty=await page.evaluate(()=>[...document.querySelectorAll('.hero')].map(h=>{const b=h.getBoundingClientRect(),i=h.querySelector('img');return {w:b.width,h:b.height,loaded:i.complete&&i.naturalWidth>0};}));
    release();
    const idPre=slug+' '+file+' window '+W+' zoom '+z;
    if(!empty.length)fails.push(idPre+': no cover on the page');
    for(const e of empty)if(e.loaded||!e.w||Math.abs(e.w/e.h-1.5)>0.01)fails.push(idPre+': frame before load '+JSON.stringify(e));
    if(await page.locator('#start').count())await page.locator('#start').click();
    await page.waitForFunction(()=>[...document.querySelectorAll('.hero img')].every(i=>i.complete&&i.naturalWidth>0));
    const id=slug+' '+file+' window '+W+' zoom '+z+' (css '+vw+')';
    const judge=async(phase)=>{for(const m of await page.evaluate(measure,READING)){
      checks++;
      const bad=[],near=(a,b)=>Math.abs(a-b)<=0.5,f=x=>x.toFixed(1);
      if(!near(m.hero.l,m.col.l)||!near(m.hero.r,m.col.r))bad.push('cover edges '+f(m.hero.l)+'..'+f(m.hero.r)+' vs column '+f(m.col.l)+'..'+f(m.col.r));
      if(m.span.length<2)bad.push('no text blocks found in the cover column');
      if(!m.lines.length)bad.push('no full Chinese lines measured');
      if(phase==='recap'&&!m.recap)bad.push('the recap did not open');
      for(const t of m.span)if(!near(t.l,m.hero.l)||!near(t.r,m.hero.r))bad.push('text block '+t.s+' '+f(t.l)+'..'+f(t.r)+' vs cover '+f(m.hero.l)+'..'+f(m.hero.r));
      const wide=m.inner.filter(t=>t.l<m.hero.l-0.5||t.r>m.hero.r+0.5);
      if(wide.length)bad.push(wide.length+' text blocks run past the cover, e.g. '+wide.slice(0,3).map(t=>t.s+' '+f(t.l)+'..'+f(t.r)).join(', ')+' vs cover '+f(m.hero.l)+'..'+f(m.hero.r));
      const short=m.lines.filter(x=>m.hero.r-x.right>2);
      if(short.length)bad.push(short.length+'/'+m.lines.length+' full Chinese lines end more than 2px short of the cover edge, worst '+f(Math.max(...short.map(x=>m.hero.r-x.right)))+'px ('+short.slice(0,3).map(x=>x.s+'#'+x.k).join(', ')+')');
      const over=m.lines.filter(x=>x.right-m.hero.r>0.5);
      if(over.length)bad.push(over.length+' Chinese lines run past the cover edge');
      if(!near(m.img.l,m.hero.l)||!near(m.img.r,m.hero.r)||!near(m.img.w,m.hero.w)||!near(m.img.h,m.hero.h))bad.push('image does not fill its frame');
      if(Math.abs(m.hero.w/m.hero.h-1.5)>0.01)bad.push('cover not 3:2: '+f(m.hero.w)+'x'+f(m.hero.h));
      if(m.img.nw!==720||m.img.nh!==480)bad.push('cover is not the 720x480 embedded painting: '+m.img.nw+'x'+m.img.nh);
      if(!/3 \/ 2/.test(m.hero.ar))bad.push('frame reserves no 3:2 space before the image loads: '+m.hero.ar);
      if(m.scroll>1)bad.push('horizontal scroll '+m.scroll+'px');
      if(bad.length)fails.push(id+' '+phase+': '+bad.join('; '));
    }};
    const english=async phase=>{const r=await page.evaluate(englishAlign,READING);if(!r.n||r.justified)fails.push(id+' '+phase+': English check '+(r.justified<0?'found the Chinese text not justified':r.n?r.justified+' of '+r.n+' English text blocks justified':'matched no text'));};
    await judge('open');await english('open');
    if(dir)await shoot(page,slug+'-'+file.replace('.html','')+'-'+W+'-z'+z,'#brief');
    if(file!=='start.html'){
      await page.evaluate(solveAll);await page.reload({waitUntil:'load'});
      await page.waitForFunction(()=>[...document.querySelectorAll('.hero img')].every(i=>i.complete&&i.naturalWidth>0));
      await judge('recap');await english('recap');
    }
    await ctx.close();
  }
}finally{await browser.close();}
for(const slug of pick)if(!served.has(slug))fails.push(slug+': its embedded cover was never requested by the page');
if(fails.length)throw Error(fails.length+' of '+checks+' cover checks failed:\n'+fails.slice(0,60).join('\n'));
return checks;
}
if(import.meta.url===pathToFileURL(process.argv[1]).href){
  const e=process.env,checks=await runCoverWidthCheck({cases:e.CASEFILES_IMAGE_CASES||all(),windows:e.CASEFILES_WIDTHS||FULL.windows,zooms:e.CASEFILES_ZOOMS||FULL.zooms,screenshots:e.CASEFILES_SHOT_ALL==='1'?e.CASEFILES_SCREENSHOTS:undefined});
  console.log('Twelve-case cover width: '+checks+' checks: cover, text blocks and recap share one column at 3:2, Chinese lines meet its edge, English left-aligned, no horizontal scroll.');
}
