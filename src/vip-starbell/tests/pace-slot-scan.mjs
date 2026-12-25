// VIP Starbell pace r3 slot scan (PA structural ruling, ACCEPTANCE T20): plays the main path at human pace in one view and
// language (New Adventure, then each later chapter of the main path by developer jump: harbor, library, sky, forge, starfall,
// finale) and scans EVERY timed text slot (toast, centre line, lunge banner and "Dodged!", finale warnings, cast panel, forge
// objective, plus the keeper's carry-over layer) every 50 ms. It fails on any line on screen for less than its reading time
// (a live warning may end early only on an input made while it was up), and on any line the in-page text keeper
// (SBPace.textLog) marks short. It also keeps the probe's story checks (A1 A2 A6).
// Needs a local VIP server: SB_ORIGIN=http://127.0.0.1:<port> VIP_LOCAL_CODE_FILE=<file with the code> (the code is never printed).
// Usage: node pace-slot-scan.mjs <view 320|390|1280> <lang zh|en> <opening seconds> <outdir> [seconds per chapter]
import fs from 'node:fs';import {poiseCheck} from './pace-gloss-rule.mjs';
const {chromium}=await import(new URL('../../../node_modules/playwright/index.mjs',import.meta.url).href);
const [view='390',lang='zh',secs='150',out='/var/tmp/sbpace/probe']=process.argv.slice(2);fs.mkdirSync(out,{recursive:true});
const tag=view+'-'+lang,L=out+'/scan-'+tag+'.log';fs.writeFileSync(L,'');const log=(...a)=>{const s=a.join(' ');fs.appendFileSync(L,s+'\n');console.log(s);};
const origin=process.env.SB_ORIGIN,code=fs.readFileSync(process.env.VIP_LOCAL_CODE_FILE,'utf8').trim();if(!/^http:\/\/127\.0\.0\.1:\d+$/.test(origin||''))throw Error('SB_ORIGIN must be a 127.0.0.1 server');
const r=await fetch(origin+'/vip/auth',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({code})});
const [name,...v]=(r.headers.getSetCookie?.()[0]||'').split(';')[0].split('=');if(name!=='mw_vip')throw Error('login failed '+r.status);
const VIEWS={'320':{viewport:{width:320,height:640},isMobile:true,hasTouch:true,deviceScaleFactor:2},'1280':{viewport:{width:1280,height:800}},'390':{viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2}};
const base=origin+'/vip/content/starbell/';
// In-page recorder: every 50 ms, the visible text of each known text block; every input with its time.
const RECORDER=()=>{
  const SEL={dialogue:'.res-dialogue .res-line,.res-dialogue p:not(.res-history p)',cinematic:'.cbcp-subtitle',story:'.cb-story-overlay.is-visible .cb-story-page,.cb-story-overlay.is-visible p',
    card:'#sb-rpg-card',title:'#cb-player-first-intro p,.sb-title-card,.res-title-card',toast:'#toasts .toast',line:'#sb-pounce-line.sb-on',lunge:'#sb-lunge-call b',carry:'#sb-carry .sb-carried',reward:'.rw-reward-popup',panel:'#panel.open .card',hint:'#battle-hint',poise:'#battle-poise-label',finwarn:'#cb-finale-hud [data-finale-warning]:not([hidden]):not([data-sb-resolution])',finres:'#cb-finale-hud [data-finale-warning][data-sb-resolution]:not([hidden])',castpanel:'#cb-region-combat span',forgeobj:'[data-forge-objective]'};
  const vis=e=>{if(!e||!e.isConnected)return false;const s=getComputedStyle(e);if(s.display==='none'||s.visibility==='hidden'||+s.opacity<.05)return false;const r=e.getBoundingClientRect();return r.width>2&&r.height>2;};
  const W=window.__pace={events:[],inputs:[],live:new Map()};
  for(const t of ['pointerdown','keydown','touchstart'])addEventListener(t,()=>W.inputs.push(performance.now()),true);
  /* pace r4 (checker B: a 100 ms label flicker between two samples): it also samples on every DOM change, once per frame, so a text's on-screen time is exact to the frame, not to 50 ms */
  const sample=()=>{const now=performance.now(),seen=new Set();
    for(const [kind,sel] of Object.entries(SEL))for(const e of document.querySelectorAll(sel)){if(!vis(e))continue;const text=(e.innerText||'').replace(/\s+/g,' ').trim().slice(0,160);/* innerText only: a card whose box still waits hidden has no visible text (textContent would count its hidden Details) */if(!text)continue;const key=kind+'|'+text;seen.add(key);if(!W.live.has(key))W.live.set(key,{kind,text,at:now});}
    for(const [key,x] of W.live)if(!seen.has(key)){W.live.delete(key);W.events.push({...x,end:now});}
    /* one line matched by two selectors (a dialogue line inside a story overlay) is one block */const uniq=a=>[...new Map(a.map(b=>[b.text,b])).values()];W.maxBlocks=Math.max(W.maxBlocks||0,uniq([...W.live.values()].filter(x=>x.kind!=='hint'&&x.kind!=='lunge'&&x.kind!=='poise'&&x.kind!=='forgeobj'&&x.kind!=='castpanel')).length);
    const blocks=uniq([...W.live.values()].filter(x=>x.kind!=='hint'&&x.kind!=='lunge'&&x.kind!=='poise'&&x.kind!=='forgeobj'&&x.kind!=='castpanel'));if(blocks.length>2)(W.over=W.over||[]).push({at:now,kinds:blocks.map(b=>b.kind+':'+b.text.slice(0,30))});
  };setInterval(sample,50);let due=false;new MutationObserver(()=>{if(due)return;due=true;requestAnimationFrame(()=>{due=false;sample();});})/* the next frame before paint: what is painted, so a change undone inside one frame (never painted) is not a flash */.observe(document,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['class','style','hidden']});
};
const browser=await chromium.launch();let fails=[];
try{
  const c=await browser.newContext({...VIEWS[view],locale:lang==='zh'?'zh-CN':'en-US'});await c.addCookies([{name,value:v.join('='),domain:'127.0.0.1',path:'/vip/',httpOnly:true,sameSite:'Lax'}]);
  await c.addInitScript(l=>{try{if(!sessionStorage.getItem('pace-probe')){localStorage.clear();sessionStorage.setItem('pace-probe','1');}localStorage.setItem('morrowwish.language',l)}catch{}},lang);
  await c.addInitScript(RECORDER);
  const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(String(e).slice(0,200)));
  await p.goto(base);await p.waitForTimeout(5000);
  const tap=async loc=>{const b=await loc.boundingBox();if(!b)return false;if(view!=='1280')await p.touchscreen.tap(b.x+b.width/2,b.y+b.height/2);else await p.mouse.click(b.x+b.width/2,b.y+b.height/2);return true;};
  const RT=t=>{t=String(t||'').replace(/\s+/g,' ').trim();if(lang==='zh')return Math.max(2500,1000+[...t.replace(/[\s\p{P}\p{S}]/gu,'')].length/6*1000);return Math.max(2500,1000+t.split(' ').filter(w=>/[\p{L}\p{N}]/u.test(w)).length/3*1000);};
  const start=p.locator('#intro-start');if(await start.isVisible().catch(()=>false)){await tap(start);log('tap New Adventure');}
  await p.waitForTimeout(1500);await p.screenshot({path:`${out}/pace-${tag}-open.png`});
  // A1 idle check: 8 s with no input; no story text may change.
  const idle0=await p.evaluate(()=>window.__pace.events.length+'|'+[...window.__pace.live.keys()].filter(k=>/^(dialogue|cinematic|story|title|card)\|/.test(k)).join('#'));
  await p.waitForTimeout(8000);
  const idle1=await p.evaluate(()=>window.__pace.events.filter(e=>/^(dialogue|cinematic|story|title|card)$/.test(e.kind)).length+'|'+[...window.__pace.live.keys()].filter(k=>/^(dialogue|cinematic|story|title|card)\|/.test(k)).join('#'));
  log('idle 8 s: before',idle0.slice(0,200),'after',idle1.slice(0,200));
  const NEXT='#panel.open button.btn.primary,#cb-player-first-intro button:not([disabled]),.res-visible-next:not([disabled]),.cbcp-continue:not([disabled]):not([hidden]),.cb-story-next,#sb-rpg-card button.sb-go,#sb-rpg-card button[data-go],.cb-intro-actions button:not([hidden]),button.sb-title-next,#battle-help-start,.res-title-next,#panel.open p.sb-motive';
  let doubleDone=false,shot2=false;const ALL={events:[],inputs:[],over:[],maxBlocks:0};
  const collect=async label=>{const W=await p.evaluate(()=>({keeper:(window.SBPace?.textLog?.(true)||[]),events:window.__pace.events.concat([...window.__pace.live.values()].map(x=>({...x,end:null}))),inputs:window.__pace.inputs,maxBlocks:window.__pace.maxBlocks||0,over:window.__pace.over||[]}));
    for(const e of W.events)ALL.events.push({...e,scene:label});(ALL.keeper||(ALL.keeper=[])).push(...W.keeper.map(k=>({...k,scene:label})));ALL.inputs.push(...W.inputs.map(t=>({t,scene:label})));ALL.over.push(...W.over.map(o=>({...o,scene:label})));ALL.maxBlocks=Math.max(ALL.maxBlocks,W.maxBlocks);};
  /* the main-path player: real taps (touch at 390, mouse at 1280) at human pace; reads, then taps the forward button of the
     top dialog or card; on the map follows "Main quest next"; in a fight dodges each lunge warning after 600 ms and claws */
  const pick=()=>p.evaluate(()=>{const vis=b=>b&&(b.checkVisibility?b.checkVisibility({opacityProperty:true,visibilityProperty:true}):b.getClientRects().length);
    const ok=b=>vis(b)&&!b.disabled&&!b.closest('#starbell-developer-menu');const box=b=>{const r=b.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2,label:(b.innerText||'').replace(/\s+/g,' ').trim().slice(0,40)};};
    const dlgs=[...document.querySelectorAll('.res-dialogue[aria-modal=true],#sb-rpg-card,.cb-story-overlay.is-visible,#panel.open,[aria-modal=true],.res-chapter-cinematic,#cb-player-first-intro,.cbcp-root')].filter(vis);const dlg=dlgs[dlgs.length-1]||null;
    const bs=[...(dlg||document).querySelectorAll('button,[role=button],p.sb-motive')].filter(ok).filter(b=>!/换上|已带|菜单|跳过|Skip|English|中文|^EN$|DEV|首页|Home|静音|Mute|稍后|Later|返回花园|删除|Delete|详情|Details|设置|Settings/.test(b.innerText||'')&&b.id!=='map-menu');
    const pref=bs.find(b=>/继续|下一|睁开|点它|好的|知道|出发|开始|收下|迎战|挑战|走吧|确定|领取|›|▶|Continue|Next|Open|Tap|OK|Got it|Go|Start|Take|Fight|Face|Accept|Claim|Let/i.test(b.innerText||''))||(dlg?bs[0]:null);
    const scene=window.__game?.scene,text=(dlg?.innerText||'').replace(/\s+/g,' ').slice(0,300);
    if(pref)return {kind:'next',...box(pref),text,scene};
    if(!dlg&&['map','yard'].includes(scene)){const q=[...document.querySelectorAll('button')].find(b=>/主线下一步|Main quest next/.test(b.innerText)&&ok(b));if(q)return {kind:'quest',...box(q),text:'',scene};}
    if(scene==='battle'){const warn=document.querySelector('#sb-lunge-call b'),dodge=document.getElementById('mv-dodge'),B=window.__game?.battle,step=B?.coach?.steps?.[B.coach.i]?.key;
      /* a lunge warning, or the practice ring of the dodge lesson (its 2nd try is always taken): dodge, by button or Space */
      if((warn&&vis(warn)&&/^⚠/.test(warn.textContent))||step==='dodge')return dodge&&ok(dodge)?{kind:'dodge',...box(dodge),scene,label:step||'warn'}:{kind:'key',key:' ',scene,label:'Space '+(step||'warn')};
      const ult=[...document.querySelectorAll('button')].find(b=>/月华环|必杀|Ultimate/.test(b.innerText)&&/点按|Tap/.test(b.innerText)&&ok(b));if(ult)return {kind:'ult',...box(ult),scene};
      const atk=document.getElementById('mv-basic');if(atk&&ok(atk))return {kind:'claw',...box(atk),scene};if(!B?.done)return {kind:'key',key:'j',scene,label:'J'};}
    return {kind:null,scene};});
  const tapAt=async(x,y)=>{if(view!=='1280')await p.touchscreen.tap(x,y);else await p.mouse.click(x,y);};
  const bot=async ms=>{const t0=Date.now();let idle=0,dodged=0,lastKey='';
  while(Date.now()-t0<ms){
    const r=await pick().catch(()=>({kind:null}));
    if(r.kind==='next'){
      await p.waitForTimeout(600+RT(r.text));/* C3: a first-time phone player reads, then reacts in 600 ms */
      if(!doubleDone&&r.text){ // A2: a second tap 150 ms after the first must not skip the next line
        const before=await p.evaluate(()=>window.__pace.events.length);await tapAt(r.x,r.y);await p.waitForTimeout(150);await tapAt(r.x,r.y);await p.waitForTimeout(900);
        const ev=await p.evaluate(b=>window.__pace.events.slice(b).filter(e=>/^(dialogue|cinematic|story|title|card)$/.test(e.kind)).map(e=>e.text.slice(0,40)),before);
        log('double tap: lines closed',JSON.stringify(ev));if(ev.length>1)fails.push('A2 double tap closed '+ev.length+' lines');doubleDone=true;
        if(!shot2){await p.screenshot({path:`${out}/scan-${tag}-line.png`});shot2=true;}
      } else await tapAt(r.x,r.y).catch(()=>{});
      idle=0;
    } else if(r.kind==='quest'){await p.waitForTimeout(600);await tapAt(r.x,r.y).catch(()=>{});await p.waitForTimeout(1500);idle=0;}
    else if(r.kind==='dodge'){await p.waitForTimeout(600);await tapAt(r.x,r.y).catch(()=>{});dodged++;await p.waitForTimeout(700);idle=0;}
    else if(r.kind==='key'){await p.waitForTimeout(r.key===' '?900:500);await p.keyboard.press(r.key===' '?'Space':'j').catch(()=>{});await p.waitForTimeout(500);idle=0;}
    else if(r.kind==='ult'||r.kind==='claw'){await tapAt(r.x,r.y).catch(()=>{});await p.waitForTimeout(500);idle=0;}
    else{idle++;await p.waitForTimeout(400);}
    const key=r.kind+'|'+(r.label||'')+'|'+r.scene;if(key!==lastKey&&r.kind&&r.kind!=='claw'){lastKey=key;steps.push(`${Math.round((Date.now()-t0)/1000)}s ${r.scene} ${r.kind} ${r.label||''}`);}
  }
  steps.push('dodges '+dodged);};
  const steps=[];
  await bot((+secs)*1000);await p.screenshot({path:`${out}/scan-${tag}-end.png`});await collect('opening');log('leg opening:',steps.splice(0).slice(-40).join(' / '));
  const JUMP=+(process.argv[6]||40);
  /* the rest of the main path, chapter by chapter, including each guardian fight */
  for(const region of ['harbor','forest-guardian','forge-guardian','sky','library-guardian','starfall-guardian','finale']){
    await p.goto(base+'?developer=1&region='+region);await p.waitForTimeout(5000);await bot(JUMP*1000);
    await p.screenshot({path:`${out}/scan-${tag}-${region}.png`});await collect(region);log('leg',region+':',steps.splice(0).slice(-40).join(' / '));
  }
  const W={events:ALL.events,inputs:ALL.inputs,maxBlocks:ALL.maxBlocks,over:ALL.over};
  fs.writeFileSync(`${out}/scan-${tag}.json`,JSON.stringify(W,null,1));
  const story=/^(dialogue|cinematic|story|title|card)$/,selfHide=/^(toast|line|reward)$/;
  /* a carried copy (the keeper's top layer) continues the line it carries: same text, starting within 150 ms of its end */
  const carries=W.events.filter(e=>e.kind==='carry');
  for(const e of W.events){if(e.kind==='carry'||e.end==null)continue;const c=carries.find(c=>c.scene===e.scene&&c.text===e.text&&c.at>=e.end-150&&c.at<=e.end+150);if(c){e.end=c.end??e.end;e.carried=true;}}
  const stateSlots=new Set();
  const slotKinds=/^(toast|line|reward|lunge|finwarn|finres|castpanel|forgeobj)$/;const slots={};
  for(const e of W.events){if(slotKinds.test(e.kind))slots[e.kind]=(slots[e.kind]||0)+1;}
  /* PA ruling (pace-starbell-5): a cast panel the fight's end took away is state-ended; the keeper ties it to the fight-over stamp (fight end at or before the panel left the screen, within 1 s). Each one is logged; any other short panel fails below */
  const stateEnded=(ALL.keeper||[]).filter(k=>k.fightEnd);for(const k of stateEnded)log(`state-ended ${k.slot} in ${k.scene}: fight end (${k.fightEnd.result}) at ${k.fightEnd.at} ms, panel gone at ${k.fightEnd.goneAt} ms, shown ${k.seen} ms of ${k.need}: ${String(k.text).slice(0,60)}`);
  for(const k of ALL.keeper||[])if(k.short&&k.end!=="live")fails.push(`T20 keeper marks ${k.slot} short in ${k.scene}: ${k.seen}+${k.carried} ms < ${k.need}: ${String(k.text).slice(0,60)}`);
  for(const e of W.events){if(e.end==null||e.kind==='carry')continue;const dur=e.end-e.at;
    /* T20: "Dodged!" is a confirmation, never a prompt: it needs its full reading time with or without input */
    if(e.kind==='lunge'&&/^✓/.test(e.text)&&dur+120<RT(e.text))fails.push(`T20 Dodged up ${Math.round(dur)} ms < RT ${Math.round(RT(e.text))}: ${e.text}`);
    if(story.test(e.kind)){const input=W.inputs.some(x=>x.scene===e.scene&&x.t>=e.at&&x.t<=e.end+60&&x.t>=e.end-1000);if(!input)fails.push(`A1 ${e.kind} left with no input after ${Math.round(dur)} ms: ${e.text.slice(0,60)}`);}
    /* scorer B r1: lunge warnings and the poise label must stay their RT unless an input made while they were up changed them */
    /* PA ruling 07:5xZ: STATE SLOTS - the poise label's state words (韧性 / 虚弱 / 破防 / 恢复中, POISE / Staggered / Guard Broken / Recovering) follow live state and end when it ends; not timed text. The poise TEACHING GLOSS (打空它会虚弱 / empty it to stagger) is a hint: it may end only on its action (a stagger or guard break) and never shows again for that foe once its action is done */
    if(e.kind==='poise')continue;/* pace r5: poise state slots and the teaching gloss are checked by pace-gloss-rule.mjs below */
    /* pace r6 (PA): a fight warning whose cast was cancelled may end early only when a resolution line (finres) takes its place within 150 ms; the resolution line itself must stay its reading time (checked below) */
    if(e.kind==='finwarn'&&W.events.some(x=>x.kind==='finres'&&x.scene===e.scene&&x.at>=e.end-60&&x.at<=e.end+150))continue;
    if(e.kind==='finres'&&dur+120<RT(e.text))fails.push(`A3 finres up ${Math.round(dur)} ms < RT ${Math.round(RT(e.text))}: ${e.text.slice(0,60)}`);
    if(/^(lunge|finwarn|castpanel|forgeobj)$/.test(e.kind)&&!(e.kind==='lunge'&&/^✓/.test(e.text))&&dur+120<RT(e.text)&&!W.inputs.some(x=>x.scene===e.scene&&x.t>=e.at&&x.t<=e.end+60))fails.push(`A3 ${e.kind} up ${Math.round(dur)} ms < RT ${Math.round(RT(e.text))} with no input: ${e.text.slice(0,60)}`);
    if(selfHide.test(e.kind)&&dur+120<RT(e.text))fails.push(`A3 ${e.kind} up ${Math.round(dur)} ms < RT ${Math.round(RT(e.text))}: ${e.text.slice(0,60)}`);}
  {const g=poiseCheck(W.events,RT);fails.push(...g.fails);for(const w of g.states)stateSlots.add(w);}
  if(W.over.length)fails.push(`A6 more than 2 blocks ${W.over.length} samples, e.g. ${JSON.stringify(W.over[0]).slice(0,200)}`);
  log('state slots (exempt, follow live state)',JSON.stringify([...stateSlots]));
  log('state-ended castpanel lines (fight end)',stateEnded.length);
  log('slots scanned',JSON.stringify(slots),'keeper lines',(ALL.keeper||[]).length,'carried',W.events.filter(e=>e.carried).length);
  log('events',W.events.length,'inputs',W.inputs.length,'maxBlocks',W.maxBlocks,'pageerrors',JSON.stringify(errs));
  for(const e of W.events)log(' ',e.scene,e.kind,Math.round(e.at),e.end==null?'(still up)':Math.round(e.end-e.at)+'ms',e.text.slice(0,90));
}finally{await browser.close();}
for(const f of fails)log('FAIL',f);log('SCAN RESULT',tag,fails.length?'FAIL '+fails.length:'PASS');process.exit(fails.length?1:0);
