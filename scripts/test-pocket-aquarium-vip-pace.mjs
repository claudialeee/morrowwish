// Pocket Aquarium VIP human pace checks (SPEC-human-pace.md section A and v2 C1-C3, C5), with real taps and a person-paced bot.
// Usage: PA_ORIGIN=http://127.0.0.1:PORT node scripts/test-pocket-aquarium-vip-pace.mjs   (PA_ORIGIN serves src/vip-games/)
// A logger in the page samples every frame: each pop (HTML or drawn on a fish), the coach line, the "-n scoop" marker, the overlay,
// and each fish's hunger. It checks, in zh at 390x844 and en at 1280x900:
//  A3  no pop, banner, marker or coach line leaves while play goes on before R(text) = max(2.5, 1 + zh chars/6 | en words/3) s;
//  A2  a story card's button takes no tap in its first 0.5 s, and a double tap never skips a card; A1 cards never advance by themselves;
//  A5  nothing pops in the 0.6 s after a card closes;  A6  at most 2 text blocks (the coach line and one callout) at once;
//  C1  a rule line (a twist) stays until the player taps;  C2  a hungry fish's bubble shows at least 1 s before it can sulk.
// The bot (C3) waits 600 ms after each change it reacts to, and the reading time of each new coach line, before it taps.
// Paths: Day 1 first play (lessons, story cards), Day 2, Day 4 (current rule, twist), Day 9 (trade), and classic Day 1.
import {chromium} from "playwright";
const origin=(process.env.PA_ORIGIN||"http://127.0.0.1:18744").replace(/\/$/,"");
const page0=origin+"/pocket-aquarium/";
const results=[];const check=(id,ok,detail="")=>{results.push({id,ok:!!ok});console.log((ok?"PASS ":"FAIL ")+id+(detail?" — "+detail:""));};
const SAVEKEY="mwvip:mw:pocket-aquarium:journey-v1";
/* from Day 4 a place opens at 2 / 5 / 9 album fish (gLock): a save with 3+ cleared days carries 9, so Days 4, 7, 9 and 12 really open */
const ALBUM9=["0-2-0","1-2-0","0-2-1","1-2-1","2-2-1","0-2-2","1-2-2","2-2-2","0-3-0"];
const GS=(days=[])=>({v:1,days:{},open:0,daily:{date:"",best:0},met:[],shells:0,x:{grow:{days,album:days.length>=3?ALBUM9:[]}}});
const readS=(t,lang)=>{t=String(t||"").trim();if(!t)return 0;return lang==="zh"?Math.max(2.5,1+[...t.replace(/\s/g,"")].length/6):Math.max(2.5,1+t.split(/\s+/).filter(Boolean).length/3);};
const norm=t=>String(t).replace(/\d+/g,"#");
const browser=await chromium.launch({headless:true});
// Reading times (A3) are measured from the game's own timestamps, never from sampled frame spans: a long frame (host load)
// sees a pop late and loses it early, and the old per-frame pause count took a whole long frame off (12-26: 2267/2500 ms
// at load 15-21, passed alone).  Start and end:
//   HTML pop: MutationObserver times of its add and its 'out' class (the game's banner timer e._out; exact DOM task times);
//   canvas pop: its creation time t0 from the debug state, to the frame it is gone; scoop marker: DOM add to remove;
//   coach line: the game's put time pace.coach().at of this line to that of the next.
// A pause is taken off as the inner paused frames seen (never the first, possibly long, one): a lower bound, so load can
// only lengthen a measure, and a game that cut a pop short after a pause is still caught.  An HTML pop and the marker must
// also stay visible while they are up (2 samples in a row, once their own animation is past its fade-in).
// Each record keeps the old frame span as wallMs, for comparison (PA_PACE_INFO=1 prints the old verdict).
// Red-first knobs (the result is still judged on the game clock):
//   PA_PACE_LONG_FRAME_MS=<ms>  a frame busy-waits <ms> (a forced long frame; host load without the host), every
//                               PA_PACE_LONG_FRAME_EVERY-th frame (default 1: every frame), or with PA_PACE_LONG_FRAME_AT=pause
//                               only on the first frame of each pause (where a frame-sampled pause is over-counted);
//   PA_PACE_SHORTEN=<factor>    serves game.js with every pop's reading time multiplied by <factor> (a really shortened banner);
//   PA_PACE_DROP_HOLD=1         serves game.js with HTML pops made without 'hold' (they fade out in 0.9 s but stay in the DOM);
//   PA_PACE_PAUSE_AGES=1        serves game.js with a fish's pop ageing while paused (its t0 no longer moves on): the game bug
//                               the pauserace section's held pop must catch;
//   PA_PACE_NO_FULL_LIFE=1      judges without the full-life rule for a fish's pop first seen gone on a paused tick (the
//                               74f8a6102 judge): the pauserace section's forced race must then fail 'went while paused'.
const KNOBS={longFrame:Number(process.env.PA_PACE_LONG_FRAME_MS)||0,every:Math.max(1,Number(process.env.PA_PACE_LONG_FRAME_EVERY)||1),atPause:process.env.PA_PACE_LONG_FRAME_AT==="pause",shorten:Number(process.env.PA_PACE_SHORTEN)||0,dropHold:process.env.PA_PACE_DROP_HOLD==="1",pauseAges:process.env.PA_PACE_PAUSE_AGES==="1",noFullLife:process.env.PA_PACE_NO_FULL_LIFE==="1"};
// PA_PACE_SHORTEN / PA_PACE_DROP_HOLD / PA_PACE_PAUSE_AGES: the served game.js is edited; each edit throws if its line is not found.
async function shorten(ctx){await ctx.route(/\/pocket-aquarium\/game\.js/,async route=>{const r=await route.fetch();let b=await r.text();
 const edit=(from,to,name)=>{if(!b.includes(from))throw new Error(name+": game.js line not found");b=b.replace(from,to);};
 if(KNOBS.shorten)edit("life=PACE?readS(it.text)*1000:","life=PACE?readS(it.text)*1000*"+KNOBS.shorten+":","PA_PACE_SHORTEN");
 if(KNOBS.dropHold)edit("e.className='pop hold'","e.className='pop'","PA_PACE_DROP_HOLD");
 if(KNOBS.pauseAges)edit("if(state==='paused'&&gDrawAt)for(const q of gPops)q.t0+=now-gDrawAt;","","PA_PACE_PAUSE_AGES");
 await route.fulfill({response:r,body:b});});}
// The page logger: runs from the first script, before the game.
const LOGGER=({longFrame=0,every=1,atPause=false}={})=>{const L=window.__paceLog={pausedPops:0,pops:[],coach:[],minus:[],hides:[],hunger:[],maxCall:0,maxBlocks:0,worst:null,frames:0};
 const tg=Object.getOwnPropertyDescriptor(Node.prototype,"textContent").get,live=new Map(),cpop=new Map();let coachRun=null,ovHidden=null,fishSeen=new Map(),n=0;
 const st=()=>window.__PA_DEBUG__?window.__PA_DEBUG__.state():"";
 const vis=e=>{if(!e||!e.isConnected)return false;const s=getComputedStyle(e),b=e.getBoundingClientRect();return s.display!=="none"&&s.visibility!=="hidden"&&b.width>0&&Number(s.opacity)>0.05;};
 if(longFrame){let f=0,was="";const spin=()=>{const s=window.__PA_DEBUG__?window.__PA_DEBUG__.state():"",hit=atPause?s==="paused"&&was!=="paused":++f%every===0;was=s;if(hit){const t=performance.now();while(performance.now()-t<longFrame);}requestAnimationFrame(spin);};requestAnimationFrame(spin);}
 // HTML pops on the game's banner timer: added (e._out set by then: the observer runs after popShow's task), out, removed.
 const hpop=new Map(),mpop=new Map();
 const hRec=(e,h,now,s)=>{hpop.delete(e);const end=h.outAt??now,life=h.out0-h.add;
  const r=live.get(e)||{t:tg.call(e),start:h.add,end:now,paused:0,minus:false};live.delete(e);
  L.pops.push({...r,kind:"html",start:h.add,goneState:s,hidden:h.hidden||0,life,wallMs:r.end-r.start-(r.paused||0),ms:end-h.add-(r.pz||0),clock:"timer"});};
 /* the marker's own timer does not stop for a pause: take off the paused frames seen (inner frames only, never more than the pause) */
 const mRec=(e,m,now,s)=>{mpop.delete(e);const r=live.get(e);live.delete(e);
  L.minus.push({t:r?r.t:tg.call(e),start:m.add,goneState:s,kind:"html",hidden:m.hidden||0,wallMs:r?r.end-r.start-(r.paused||0):0,ms:now-m.add-(r?r.pz||0:0),clock:"dom"});};
 new MutationObserver(ms=>{const now=performance.now(),s=st();for(const m of ms){
  if(m.type==="childList"){for(const e of m.addedNodes){if(e.nodeType!==1)continue;
    if(e.classList.contains("pop")&&e.parentElement&&e.parentElement.id==="tank"&&!hpop.has(e))hpop.set(e,{add:now,out0:e._out,outAt:null,hidden:0,miss:0});
    else if(e.classList.contains("scoop-minus")&&!mpop.has(e))mpop.set(e,{add:now,hidden:0,miss:0});}
   for(const e of m.removedNodes){const h=hpop.get(e);if(h)hRec(e,h,now,s);const q=mpop.get(e);if(q)mRec(e,q,now,s);}}
  else if(m.type==="attributes"){const h=hpop.get(m.target);if(h&&h.outAt==null&&m.target.classList.contains("out"))h.outAt=now;}}})
  .observe(document,{subtree:true,childList:true,attributes:true,attributeFilter:["class"]});
 let prevNow=performance.now();
 let last=performance.now(),prevHeld=false;const tick=()=>{const now=performance.now(),s=st(),dt=now-last;last=now;L.frames++;const held=s==='paused';
  const ov=document.getElementById("overlay");if(ov){const h=ov.hidden;if(ovHidden===false&&h)L.hides.push(now);ovHidden=h;}
  // HTML pops and the scoop marker: from the frame they show to the frame they are gone
  const seen=new Set();for(const e of document.querySelectorAll("#tank .pop, .scoop-minus")){if(!vis(e))continue;seen.add(e);let r=live.get(e);if(!r){r={t:tg.call(e),start:now,before:prevNow,end:now,paused:0,minus:e.classList.contains("scoop-minus")};live.set(e,r);}if(held){r.paused+=dt;if(prevHeld)r.pz=(r.pz||0)+dt;if(!r.minus)L.pausedPops++;}r.t=tg.call(e);r.end=now;r.endState=s;}
  /* removed with an ancestor (no removal record of its own); an up pop the player cannot see (past its 0.2 s pop-in, before out) */
  const busy=e=>e.getAnimations().some(a=>a.pending||a.playState==="running"&&(a.currentTime??0)<250);/* inside its 0.2 s pop-in (or not started) */
  const mid=e=>{const a=e.getAnimations()[0];return !!a&&!a.pending&&a.currentTime>=300&&a.currentTime<=2350;};/* marker: inside its 2.9 s hold */
  for(const [e,h] of hpop){if(!e.isConnected){hRec(e,h,now,s);continue;}
   if(s==="playing"&&!h.hidden&&!e.classList.contains("out")&&!busy(e)){if(vis(e))h.miss=0;else if(++h.miss>=2)h.hidden=Math.round(now-h.add);}}
  for(const [e,q] of mpop){if(!e.isConnected){mRec(e,q,now,s);continue;}
   if(s==="playing"&&!q.hidden&&mid(e)){if(vis(e))q.miss=0;else if(++q.miss>=2)q.hidden=Math.round(now-q.add);}}
  /* HTML pops and markers are recorded by the observer when the game removes them; one it never saw falls back to frames */
  for(const [e,r] of live)if(!seen.has(e)&&!e.isConnected&&!hpop.has(e)&&!mpop.has(e)){live.delete(e);const rec={...r,goneState:s,kind:"html",wallMs:r.end-r.start-(r.paused||0),ms:r.end-r.start-(r.paused||0),clock:"frames"};(r.minus?L.minus:L.pops).push(rec);}
  // pops drawn on a fish (Grow & Show)
  const g=window.__PA_FEAT__&&window.__PA_FEAT__.growCore,gs=g&&(s==="playing"||held)?g.state():null,cp=gs?gs.pops:[];const ck=new Set();
  for(const p of cp){const k=p.t+"|"+(p.id??"k"+p.k);/* keyed by its fish's id: another fish leaving does not split it */ck.add(k);let r=cpop.get(k);if(!r){r={t:p.t,start:p.t0??now,seen:now,end:now,paused:0,t00:p.t0};cpop.set(k,r);}if(held){r.paused+=dt;if(prevHeld)r.pz=(r.pz||0)+dt;L.pausedPops++;}r.end=now;r.endState=held?"playing":s;r.t0=p.t0;r.life=p.life;r.id=p.id;}
  /* gone: from its creation t0 to r.end, the last tick it was in the state; that tick reads the frame before, so r.end is
     at or after the frame that dropped it.  The game keeps it to life + fade on its clock, so this never undercounts life. */
    /* left: its fish left the tank (shown, traded, swapped out); the game's pop goes with its fish by design */
  for(const [k,r] of cpop)if(!ck.has(k)){L.pops.push({...r,goneState:s,kind:"canvas",goneAt:now,left:!!(gs&&r.id!=null&&!gs.fish.includes(r.id)&&r.t00!=null&&r.end-r.t00-(r.pz||0)<r.life),sameFish:cp.filter(p=>p.id===r.id).map(p=>p.t),wallMs:r.end-r.seen-(r.paused||0),...(r.t00!=null&&r.life!=null?{ms:Math.min(r.life,Math.max(0,r.end-r.t00-(r.pz||0))),clock:"timer"}:{ms:r.end-r.seen-(r.paused||0),clock:"frames"})});cpop.delete(k);}
  // the coach line (digits ticking in the same line keep one run)
  const c=document.getElementById("coach"),ct=c&&vis(c)?tg.call(c).trim():"";
  const pc=window.__PA_FEAT__&&window.__PA_FEAT__.pace,at=pc&&pc.coach?pc.coach().at:null;/* the shown line's start on the game clock (moved on by pauses) */
  if(coachRun&&(norm(ct)!==norm(coachRun.t))){coachRun.goneState=s;const g=coachRun.at!=null&&at!=null&&at>=coachRun.at;coachRun.wallMs=coachRun.end-coachRun.start;coachRun.ms=g?at-coachRun.at-(coachRun.pz||0):coachRun.wallMs;coachRun.clock=g?"timer":"frames";L.coach.push(coachRun);coachRun=null;}
  if(ct&&!coachRun)coachRun={t:ct,start:now,end:now,state:s,at,pz:0};if(coachRun){coachRun.end=now;coachRun.t=ct;if(held&&prevHeld)coachRun.pz+=dt;if(coachRun.at!=null&&at!=null&&at<coachRun.at)coachRun.at=at;}
  const calls=[...seen].filter(e=>!e.classList.contains("scoop-minus")).length+(held?0:cp.length),blocks=calls+(ct&&s==="playing"?1:0);
  if(s==="playing"){if(calls>L.maxCall)L.maxCall=calls;if(blocks>L.maxBlocks){L.maxBlocks=blocks;L.worst={coach:ct,pops:[...seen].map(e=>tg.call(e)).concat(cp.map(p=>p.t))};}}
  // hunger bubble -> sulk (every 6th frame)
  if(++n%6===0&&s==="playing"){const p=window.__PA_DEBUG__.peek();if(p)p.fish.forEach((f,i)=>{const k=i;const r=fishSeen.get(k);
   if(f.hunger>=0&&f.sulk<=0&&!r)fishSeen.set(k,{at:now});else if(f.sulk>0&&r){L.hunger.push({k,ms:now-r.at,day:p.index});fishSeen.delete(k);}else if(f.hunger<0&&f.sulk<=0)fishSeen.delete(k);});}
  prevNow=now;prevHeld=held;requestAnimationFrame(tick);};
 const norm=t=>String(t).replace(/\d+/g,"#");requestAnimationFrame(tick);};
async function newPage({save=null,query="",viewport,lang}){
 const ctx=await browser.newContext({viewport});const page=await ctx.newPage();const errors=[];page.on("pageerror",e=>errors.push(String(e)));
 await ctx.addInitScript(([k,s])=>{if(sessionStorage.getItem("seeded"))return;sessionStorage.setItem("seeded","1");if(s)localStorage.setItem(k,JSON.stringify(s));},[SAVEKEY,save]);
 await ctx.addInitScript(LOGGER,KNOBS);if(KNOBS.shorten||KNOBS.dropHold||KNOBS.pauseAges)await shorten(ctx);
 await page.goto(page0+"?lang="+lang+"&pa_debug=1&pa_idle=0&pa_freetap=0"+query,{waitUntil:"load"});await page.waitForTimeout(500);
 return {ctx,page,errors};
}
const feedTo=async(q,i,stage)=>{for(let k=0;k<12;k++){const p=await q.evaluate(()=>window.__PA_DEBUG__.peek());if(!p||(p.fish[i].stage|0)>=stage)break;await q.evaluate(i=>{const g=window.__PA_FEAT__.growCore;g.hungry(i);g.feedFish(i);},i);await q.waitForTimeout(150);}};
// Open day i from the map: pick order cards until Start takes a tap (Day 2 and later boards), then Start.
async function startDay(page,i){if(i!=null)await page.click(`#overlay .gday[data-i='${i}']`).catch(()=>{});await page.waitForTimeout(400);
 for(let k=0;k<4;k++){const st=await page.evaluate(()=>{const b=document.getElementById("growStart");return window.__PA_DEBUG__.state()==="playing"?"none":b?(b.disabled?"off":"on"):"none";});/* the day may start from the map tap itself */
  if(st==="on"){await page.click("#growStart",{timeout:2000}).catch(()=>page.evaluate(()=>document.getElementById("growStart").click()));break;}if(st==="none")break;
  const cards=page.locator("#overlay .g-board:not(.grey) .g-card:not(.on):not(.picked)");if(await cards.count())await cards.first().click().catch(()=>{});else await page.locator("#overlay .g-card").first().click().catch(()=>{});await page.waitForTimeout(300);}
 await page.waitForTimeout(300);return page.evaluate(i=>{const p=window.__PA_DEBUG__.peek(),s=window.__PA_DEBUG__.state();return i!=null&&p&&p.index!==i?"wrong day (index "+p.index+")":s;},i);}/* a locked day must not pass as another day */
const peek=p=>p.evaluate(()=>window.__PA_DEBUG__.peek());
const coachNow=p=>p.evaluate(()=>{const c=document.getElementById("coach");return c?Object.getOwnPropertyDescriptor(Node.prototype,"textContent").get.call(c).trim():"";});
// C3: a person-paced bot. It reads each new coach line (R(text)), then taps just ahead of the hungriest fish it can feed, then waits 600 ms.
async function botPlay(page,lang,{ms=60000,show=true,trade=false}={}){const t0=Date.now();let lastCoach="";
 while(Date.now()-t0<ms){const s=await page.evaluate(()=>window.__PA_DEBUG__.state());if(s!=="playing")return s;
  const c=await coachNow(page);if(c&&norm(c)!==norm(lastCoach)){lastCoach=c;await page.waitForTimeout(Math.min(8000,readS(c,lang)*1000));continue;}
  if(show&&await page.locator("#showBtn").isVisible().catch(()=>false)){await page.waitForTimeout(600);await page.click("#showBtn").catch(()=>{});await page.waitForTimeout(600);continue;}
  if(trade&&await page.locator("#tradeBtn").isVisible().catch(()=>false)){trade=false;await page.click("#tradeBtn").catch(()=>{});await page.waitForTimeout(600);}
  const p=await peek(page);if(!p)return "none";
  const f=p.fish.filter(f=>f.hunger>=0&&f.sulk<=0&&!f.stray).sort((a,b)=>b.hunger-a.hunger)[0];
  if(f){if(p.choice!==f.want){await page.click(`.food[data-food="${f.want}"]`,{timeout:1500}).catch(()=>{});await page.waitForTimeout(600);continue;}
   const box=await page.locator("#sea").boundingBox();const x=Math.max(10,Math.min(p.W-10,f.x+Math.sign(f.vx||1)*20)),y=Math.max(10,f.y-25);
   await page.mouse.click(box.x+x,box.y+y);}
  await page.waitForTimeout(600);}
 return "timeout";}
const log=p=>p.evaluate(()=>{const L=window.__paceLog;return JSON.parse(JSON.stringify(L));});
// A3/A5/A6/C2 over one page's log. tag names the path; needSulk: the page idled long enough that a sulk must have been seen.
const gonePaused=r=>r.id==null?"id unknown":"id "+r.id+(r.left?" left":" stayed")+", seen "+Math.round(r.end-r.t00)+" ms";
// A3 for one pop record: null (kept its time, or not judged), "left" (went with its fish), or the failure text.
function popVerdict(r,lang,slack=150){if(r.hidden)return r.kind+" '"+r.t+"' not visible "+r.hidden+" ms after it showed, before its time";
 if(r.left)return "left";/* left with its fish: not a reading-time cut */
 /* the logger's frame runs before the game's in each animation frame, so it reads the fish pops the game drew one frame
    earlier: a pop that ran out its full life (life + fade) in the last playing frame is first seen gone on the first paused
    tick, and is no cut (pauserace forces this; HTML pops have exact DOM removal times) */
 if(!KNOBS.noFullLife&&r.goneState==="paused"&&r.kind==="canvas"&&r.clock==="timer"&&Number.isFinite(r.ms)&&r.ms>=r.life){if(process.env.PA_PACE_DEBUG)console.log("DEBUG paused-tick full-life "+JSON.stringify(r));return null;}
 if(r.goneState==="paused"){if(process.env.PA_PACE_DEBUG)console.log("DEBUG paused-gone "+JSON.stringify(r));return r.kind+" '"+r.t+"' went while paused ("+Math.round(r.ms)+"/"+Math.round(r.life??readS(r.t,lang)*1000)+" ms "+r.clock+(r.kind==="canvas"?", fish "+(gonePaused(r)):"")+")";}
 if(r.goneState!=="playing"||r.endState!=="playing")return null;const need=readS(r.t,lang)*1000;
 if(!Number.isFinite(r.ms)||r.ms<need-slack){if(process.env.PA_PACE_DEBUG)console.log("DEBUG short "+JSON.stringify(r));return r.kind+" '"+r.t+"' "+Math.round(r.ms)+"/"+Math.round(need)+" ("+r.clock+")";}
 return null;}
function judge(tag,L,lang,{needSulk=false,grow=true}={}){
 const short=[],left=[];const slack=150;
 if(KNOBS.longFrame||KNOBS.shorten||KNOBS.dropHold||KNOBS.pauseAges||KNOBS.noFullLife||process.env.PA_PACE_INFO){/* red-first (PA_PACE_INFO=1: print it on any run): what the old frame-sampled measure would say about the same pops */
  const old=L.pops.filter(r=>r.goneState==="playing"&&r.endState==="playing"&&r.wallMs<readS(r.t,lang)*1000-slack).map(r=>r.kind+" '"+r.t+"' "+Math.round(r.wallMs)+"/"+Math.round(readS(r.t,lang)*1000));
  if(process.env.PA_PACE_DEBUG)for(const r of L.pops)if(r.wallMs<readS(r.t,lang)*1000-slack)console.log("DEBUG old-short "+JSON.stringify(r));
  console.log(`INFO ${tag}: old frame-sampled A3 would ${old.length?"FAIL ("+old.length+"): "+old.slice(0,4).join("; "):"pass"}; frames ${L.frames}`);}
 for(const r of L.pops){const v=popVerdict(r,lang,slack);if(v==="left")left.push(r.t);else if(v)short.push(v);}
 check(`${tag}: A3 every pop and banner stays its reading time (${L.pops.length} seen${left.length?", "+left.length+" left with their fish":""})`,L.pops.length>0&&!short.length,short.slice(0,6).join("; "));
 const ms=[];for(const r of L.minus){if(r.hidden){ms.push("'"+r.t+"' not visible "+r.hidden+" ms after it showed");continue;}if(r.goneState!=="playing")continue;if(!Number.isFinite(r.ms)||r.ms<2500-slack)ms.push("'"+r.t+"' "+Math.round(r.ms));}
 check(`${tag}: A3 the scoop marker stays 2.5 s (${L.minus.length} seen)`,!ms.length,ms.slice(0,4).join("; "));
 const cs=[];for(const r of L.coach){if(r.goneState!=="playing"||r.state!=="playing")continue;const need=readS(r.t,lang)*1000;if(!Number.isFinite(r.ms)||r.ms<need-slack)cs.push("'"+r.t.slice(0,40)+"' "+Math.round(r.ms)+"/"+Math.round(need)+" ("+r.clock+")");}
 check(`${tag}: A3 every coach line stays its reading time before another replaces it (${L.coach.length} lines)`,L.coach.length>0&&!cs.length,cs.slice(0,6).join("; "));
 check(`${tag}: A6 one callout at a time, at most 2 text blocks with the coach line`,L.maxCall<=1&&L.maxBlocks<=2,JSON.stringify({maxCall:L.maxCall,maxBlocks:L.maxBlocks,worst:L.worst}));
 const early=[];for(const h of L.hides)for(const r of L.pops)if(r.start>=h&&r.start<h+600-30)early.push("'"+r.t+"' +"+Math.round(r.start-h));
 check(`${tag}: A5 nothing pops in the 0.6 s after a card closes (${L.hides.length} closes)`,!early.length,early.slice(0,4).join("; "));
 const fast=L.hunger.filter(h=>h.ms<1000);check(`${tag}: C2 a bubble shows at least 1 s before its fish can sulk (${L.hunger.length} sulks; earliest ${Math.round(Math.min(...L.hunger.map(h=>h.ms)))} ms)`,(!needSulk||L.hunger.length>0)&&!fast.length,JSON.stringify(fast.slice(0,4)));
 if(grow){const daily=L.coach.filter(r=>/^One tide a day|^每天一片潮水/.test(r.t));check(`${tag}: a Grow day never shows the classic Daily Tide line`,!daily.length,JSON.stringify(daily.slice(0,2)));}
}
const ALL_RUNS=[["zh",{width:390,height:844},false],["en",{width:1280,height:900},false],["zh",{width:320,height:568},true]],SECTIONS=["day1","day4","day9","day3","day7","pauserace","day12","classic"];
{const bad=[...(process.env.PA_PACE_RUNS?process.env.PA_PACE_RUNS.split(",").filter(x=>!ALL_RUNS.some(([l,v])=>l+" "+v.width===x)):[]),...(process.env.PA_PACE_SECTIONS?process.env.PA_PACE_SECTIONS.split(",").filter(x=>!SECTIONS.includes(x)):[])];
 if(bad.length){console.error("unknown PA_PACE_RUNS/PA_PACE_SECTIONS name: "+bad.join(", "));process.exit(2);}
 if(process.env.PA_PACE_RUNS||process.env.PA_PACE_SECTIONS)console.log("FILTERED (not a full run): runs="+(process.env.PA_PACE_RUNS||"all")+" sections="+(process.env.PA_PACE_SECTIONS||"all"));}
const RUNS=ALL_RUNS.filter(([l,v])=>!process.env.PA_PACE_RUNS||process.env.PA_PACE_RUNS.split(",").includes(l+" "+v.width));/* zh 320: Day 1 first play only */
// PA_PACE_RUNS="en 1280" and PA_PACE_SECTIONS=day1,day4,day9,day3,day7,pauserace,day12,classic narrow a by-hand run (red-first, a re-run); unset runs all.
const want=sec=>!process.env.PA_PACE_SECTIONS||process.env.PA_PACE_SECTIONS.split(",").includes(sec);
try{
 for(const [lang,viewport,only1] of RUNS){const tag=lang+" "+viewport.width;
  // ---- Day 1 first play: the lessons, the result card, the two story cards; then Day 2 from the map ----
  if(want("day1")){const {ctx,page,errors}=await newPage({save:GS([]),lang,viewport,query:"&pa_tut=1&pa_tale=1"});try{page.setDefaultTimeout(5000);
   await page.click("#growStart");const end=await botPlay(page,lang,{ms:70000});
   // then finish the order the way the story test does (two adults), and Show
   const pk0=await peek(page);const tut0=pk0&&pk0.ext&&pk0.ext.tut;
   if(end==="playing"||end==="timeout"){await feedTo(page,0,2);await page.waitForTimeout(700);await feedTo(page,1,2);await page.waitForTimeout(1500);if(await page.locator("#showBtn").isVisible())await page.click("#showBtn");}
   const ok=await page.waitForFunction(()=>window.__PA_DEBUG__.state()==="result",null,{timeout:25000}).then(()=>true,()=>false);
   if(!ok){const p=await peek(page);throw new Error("Day 1 did not end: "+JSON.stringify({end,tut0,state:await page.evaluate(()=>window.__PA_DEBUG__.state()),t:p&&p.t,time:p&&p.time,tut:p&&p.ext.tut,coach:await coachNow(page),show:await page.locator("#showBtn").isVisible()}));}
   await page.waitForTimeout(1300);
   const cardText=()=>page.evaluate(()=>{const o=document.getElementById("overlay");return {sil:!!o.querySelector(".g-sil"),note:!!o.querySelector(".g-notice"),map:!!o.querySelector(".g-map"),btn:o.querySelector("#growNext")?.textContent||null,dis:!!o.querySelector("#growNext")?.disabled};});
   await page.click("#growNext");await page.waitForTimeout(300);const c1=await cardText();
   // a real tap at 0.3 s does nothing (A2); the card is still the silhouette after 6 s untouched (A1)
   await page.locator("#growNext").click({force:true,timeout:500}).catch(()=>{});await page.waitForTimeout(6000);const c1b=await cardText();
   // C4: a tap on the card itself (its title, not the button) advances it; and on the next card a tap at 0.2 s does not (the same guard)
   await page.click("#overlay .g-tale-card .kicker");await page.waitForTimeout(200);const c2=await cardText();await page.click("#overlay .g-tale-card .kicker");await page.waitForTimeout(100);const c2a=await cardText();await page.waitForTimeout(400);const c2b=await cardText();
   check(`${tag}: C4 a tap anywhere on the story card advances it (after the 0.5 s guard), not only CONTINUE`,c1b.sil&&c2.note&&!c2.sil&&c2a.note&&!c2a.map,JSON.stringify({c2,c2a}));
   check(`${tag}: A1/A2 story cards: CONTINUE shows, the button takes no tap in its first 0.5 s, nothing advances by itself`,
    c1.sil&&c1.dis&&c1.btn===(lang==="zh"?"继续":"CONTINUE")&&c1b.sil&&!c1b.note&&!c1b.dis&&c2.note&&c2.dis&&!c2b.dis,JSON.stringify({c1,c1b,c2,c2b}));
   await page.click("#overlay .g-tale-card .kicker");await page.waitForTimeout(500);
   const n1=(await log(page)).pops.length;const d2=await startDay(page,1);
   await feedTo(page,0,2);/* checker F line 2: an Adult! pop raised as Day 2 opens (the map card just closed) */
   await botPlay(page,lang,{ms:40000});
   const L1=await log(page);judge(`${tag} Day 1-2 first play`,L1,lang);
   {const adT=lang==="zh"?/成年了/:/Adult!/,d2p=L1.pops.slice(n1).filter(r=>r.kind==="canvas"&&adT.test(r.t)),hd=r=>L1.hides.filter(h=>h<=r.start).pop()||0;
    check(`${tag}: Day 2 an Adult! pop raised as the map card closes shows only after the card is gone (+0.6 s) and stays its full reading time`,d2p.length>0&&d2p.every(r=>r.start-hd(r)>=550&&r.ms>=readS(r.t,lang)*1000-120),JSON.stringify(d2p.map(r=>({t:r.t,afterClose:Math.round(r.start-hd(r)),ms:Math.round(r.ms),gone:r.goneState}))));}
   const tutT=lang==="zh"?["点气泡就行","再点下一个气泡"]:["Tap the bubble: food picks itself","Tap the next bubble"];
   check(`${tag}: A7 the Day 1 lesson lines still show (${tutT.join(" / ")})`,tutT.every(t=>L1.coach.some(r=>r.t.startsWith(t))),JSON.stringify(L1.coach.map(r=>r.t.slice(0,24)).slice(0,12)));check(`${tag}: Day 2 starts from the map after the story cards; no page errors`,d2==="playing"&&!errors.length,JSON.stringify({d2,errors}));
  }catch(e){check(`${tag}: section ran`,false,String(e).split("\n")[0].slice(0,900));}finally{await ctx.close().catch(()=>{});}}
  // ---- Day 4: the current rule stays until the player taps (C1), then play with the twist ----
  if(!only1&&want("day4")){const {ctx,page,errors}=await newPage({save:GS([3,3,3]),lang,viewport,query:"&pa_tut=0&pa_tale=0"});try{page.setDefaultTimeout(5000);
   const s4=await startDay(page,3);if(s4!=="playing")throw new Error("Day 4 did not start: "+s4);await page.waitForTimeout(500);const rule=await page.evaluate(()=>window.__PA_DEBUG__.peek().ext.growDays.twistMsg||"");const c0=await coachNow(page);
   await page.waitForTimeout(9500);const c1=await coachNow(page);
   const L4=await log(page),placeT=lang==="zh"?/上游/:/upstream/,isPlace=t=>placeT.test(t);
   check(`${tag}: C1 the Day 4 rule lines (the star rule, then the current rule) hold with no tap: at 10 s a rule line is up`,!!rule&&c0===rule&&(c1===rule||isPlace(c1)),JSON.stringify({rule,c0,c1}));
   // no tap for 8 s more: fish get hungry and sulk (C2 lead time); then one real tap in the tank lets the rule line go within 2 s
   await page.waitForTimeout(8000);const box=await page.locator("#sea").boundingBox();await page.mouse.click(box.x+box.width/2,box.y+box.height*.5);await page.waitForTimeout(2500);const c2=await coachNow(page);
   const L4b=await log(page);check(`${tag}: C1 the current rule (upstream) showed, and after a tap the rule line gives way`,L4b.coach.some(r=>isPlace(r.t))||isPlace(await coachNow(page))?c2!==rule&&!(isPlace(c2)&&L4b.coach.some(r=>isPlace(r.t))):false,JSON.stringify({c2,lines:L4b.coach.map(r=>r.t.slice(0,20))}));
   await botPlay(page,lang,{ms:35000});judge(`${tag} Day 4`,await log(page),lang,{needSulk:true});check(`${tag}: Day 4 no page errors`,!errors.length,errors.join("; "));
  }catch(e){check(`${tag}: section ran`,false,String(e).split("\n")[0].slice(0,900));}finally{await ctx.close().catch(()=>{});}}
  // ---- Day 9 (trade day) ----
  if(!only1&&want("day9")){const {ctx,page,errors}=await newPage({save:GS([3,3,3,3,3,3,3,3]),lang,viewport,query:"&pa_tut=0&pa_tale=0"});try{page.setDefaultTimeout(5000);
   const s9=await startDay(page,8);if(s9!=="playing")throw new Error("Day 9 did not start: "+s9);await page.waitForTimeout(300);await botPlay(page,lang,{ms:40000,trade:true});judge(`${tag} Day 9`,await log(page),lang);check(`${tag}: Day 9 no page errors`,!errors.length,errors.join("; "));
  }catch(e){check(`${tag}: section ran`,false,String(e).split("\n")[0].slice(0,900));}finally{await ctx.close().catch(()=>{});}}
  // ---- Day 3: the taught pause and the out-of-food offer (its line shows, and the day still gives the full 8 s after it shows) ----
  if(!only1&&want("day3")){const {ctx,page,errors}=await newPage({save:GS([3,3]),lang,viewport,query:"&pa_tut=0&pa_tale=0"});try{page.setDefaultTimeout(5000);
   const s3=await startDay(page,2);if(s3!=="playing")throw new Error("Day 3 did not start: "+s3);await botPlay(page,lang,{ms:6000});
   await page.evaluate(()=>window.__PA_FEAT__.growDays.setRun({stock:0}));/* out of food early, while spares can still be swapped (as the grow suite does on Day 3) */const t0=Date.now();let seenAt=null,c="";
   while(Date.now()-t0<(seenAt==null?9000:seenAt+7500)){c=await coachNow(page);if(/换|spare fish/i.test(c)&&seenAt==null)seenAt=Date.now()-t0;if(await page.evaluate(()=>window.__PA_DEBUG__.state())!=="playing")break;await page.waitForTimeout(100);}
   const st=await page.evaluate(()=>window.__PA_DEBUG__.state()),held=Date.now()-t0-(seenAt||0);/* the offer's 8 s count from when its line shows */
   check(`${tag}: Day 3 out of food: the swap offer line shows and the day is still running 7.5 s after it shows (its 8 s start when it shows)`,seenAt!=null&&st==="playing"&&held>=7500,JSON.stringify({seenAt,held,st,c}));
   judge(`${tag} Day 3`,await log(page),lang);check(`${tag}: Day 3 no page errors`,!errors.length,errors.join("; "));
  }catch(e){check(`${tag}: section ran`,false,String(e).split("\n")[0].slice(0,900));}finally{await ctx.close().catch(()=>{});}}
  if(!only1&&want("day7")){const {ctx,page,errors}=await newPage({save:GS([3,3,3,3,3,3]),lang,viewport,query:"&pa_tut=0&pa_tale=0"});try{page.setDefaultTimeout(5000);
   const s7=await startDay(page,6);if(s7!=="playing")throw new Error("Day 7 did not start: "+s7);await botPlay(page,lang,{ms:20000});
   // pause with a pop up: it keeps its reading time across the pause
   for(let k=0;k<40;k++){const n=await page.evaluate(()=>document.querySelectorAll("#tank .pop").length+((window.__PA_FEAT__.growCore.state().pops||[]).length));if(n)break;await page.evaluate(k=>{const g=window.__PA_FEAT__.growCore,i=k%Math.max(1,window.__PA_DEBUG__.peek().fish.length);g.hungry(i);g.feedFish(i);},k);await page.waitForTimeout(250);}
   await page.waitForTimeout(150);await page.click("#pause",{timeout:2000}).catch(()=>page.evaluate(()=>document.getElementById("pause").click()));await page.waitForTimeout(3000);await page.click("#resume",{timeout:2000}).catch(()=>page.evaluate(()=>document.getElementById("resume").click()));await page.waitForTimeout(300);
   await botPlay(page,lang,{ms:20000});const L7=await log(page);judge(`${tag} Day 7 (with a pause mid-pop)`,L7,lang);
   check(`${tag}: Day 7 a pop was up during the pause (the A3 check above counts its time across it)`,L7.pausedPops>0,String(L7.pausedPops));check(`${tag}: Day 7 no page errors`,!errors.length,errors.join("; "));
  }catch(e){check(`${tag}: section ran`,false,String(e).split("\n")[0].slice(0,900));}finally{await ctx.close().catch(()=>{});}}
  // ---- the pause race (PR #375 CI run 1, zh 390 Day 7: a sulk pop 'went while paused'), forced on exact frames ----
  // A watcher frame, queued after the game's, sees the fish pops the game drew in that same frame.
  //  (1) a sulk pop runs out (life + fade) in the last playing frame and the pause comes before the next frame: the logger
  //      first sees it gone on a paused tick; A3 must judge it on its own timer (full life), not as 'went while paused'.
  //  (2) a pop is paused on the frame it is born and held paused past its whole life + fade: the game keeps it up the whole
  //      pause (a pop that ages on the wall clock while paused fails here; PA_PACE_PAUSE_AGES=1), and A3 passes it.
  if(!only1&&want("pauserace")){const {ctx,page,errors}=await newPage({save:GS([3,3,3,3,3,3]),lang,viewport,query:"&pa_tut=0&pa_tale=0"});try{page.setDefaultTimeout(5000);
   const s7=await startDay(page,6);if(s7!=="playing")throw new Error("Day 7 did not start: "+s7);
   const sulkRe=lang==="zh"?"^闹脾气了":"^Sulked";
   await page.evaluate(re=>{const rx=new RegExp(re),g=window.__PA_FEAT__.growCore;let prev=new Map();window.__race=null;
    const w=()=>{if(window.__race)return;const s=window.__PA_DEBUG__.state(),now=performance.now(),cur=new Map();
     if(s==="playing"){const gs=g.state();for(const p of gs.pops)cur.set(p.t+"|"+p.id,p);
      for(const [k,p] of prev)if(!cur.has(k)&&rx.test(p.t)&&now-p.t0>=p.life+400&&gs.fish.includes(p.id)){/* ran out its life + fade; a pop that left with its fish is not this race */
       window.__race={t:p.t,id:p.id,t0:p.t0,life:p.life,age:now-p.t0,fishStayed:true,others:gs.pops.filter(q=>q.id===p.id).map(q=>q.t)};
       document.getElementById("pause").click();return;}}/* paused before the logger's next frame */
     prev=s==="playing"?cur:new Map();requestAnimationFrame(w);};requestAnimationFrame(w);},sulkRe);
   /* make every fish hungry and feed none: they sulk, and each sulk raises its cause pop */
   await page.evaluate(()=>{const g=window.__PA_FEAT__.growCore,n=window.__PA_DEBUG__.peek().fish.length;for(let i=0;i<n;i++)g.hungry(i);});
   const hit=await page.waitForFunction(()=>window.__race,null,{timeout:60000}).then(()=>true,()=>false);
   const race=await page.evaluate(()=>window.__race),st1=await page.evaluate(()=>window.__PA_DEBUG__.state());
   await page.waitForTimeout(1000);await page.evaluate(()=>document.getElementById("resume").click());await page.waitForTimeout(400);
   const L1=await log(page),rec1=race&&L1.pops.find(r=>r.kind==="canvas"&&r.t===race.t&&r.id===race.id&&r.t0===race.t0);/* its last t0 seen */
   check(`${tag}: pause race forced: a sulk pop ran out its life + fade in the last playing frame, the game paused before the next frame, the logger first saw it gone paused`,
    hit&&st1==="paused"&&!!rec1&&rec1.goneState==="paused",JSON.stringify({hit,st1,race,rec:rec1&&{goneState:rec1.goneState,ms:Math.round(rec1.ms),life:rec1.life,left:rec1.left}}));
   check(`${tag}: A3 a fish's pop that runs out just before a pause is judged on its own timer, not 'went while paused'`,!!rec1&&popVerdict(rec1,lang)==null,rec1?String(popVerdict(rec1,lang)):"no record");
   /* (2) pause on the frame a new pop is born, hold the pause past its life + fade */
   await page.evaluate(()=>{const g=window.__PA_FEAT__.growCore,had=new Set(g.state().pops.map(p=>p.t+"|"+p.id+"|"+p.t0));window.__born=null;
    const w=()=>{if(window.__born)return;if(window.__PA_DEBUG__.state()==="playing"){for(const p of g.state().pops){const k=p.t+"|"+p.id+"|"+p.t0;if(!had.has(k)){
      window.__born={k:p.t+"|"+p.id,t:p.t,id:p.id,t0:p.t0,life:p.life,age:performance.now()-p.t0/* info only: includes the task gap before this frame */};document.getElementById("pause").click();return;}}}requestAnimationFrame(w);};requestAnimationFrame(w);});
   for(let k=0;k<60;k++){if(await page.evaluate(()=>!!window.__born))break;await page.evaluate(k=>{if(window.__PA_DEBUG__.state()!=="playing")return;const g=window.__PA_FEAT__.growCore,i=k%Math.max(1,window.__PA_DEBUG__.peek().fish.length);g.hungry(i);g.feedFish(i);},k);await page.waitForTimeout(250);}
   const born=await page.evaluate(()=>window.__born);let up=0,miss=0;const hold=born?born.life+400+1500:0;
   if(born){const t0=Date.now();while(Date.now()-t0<hold){const on=await page.evaluate(k=>window.__PA_DEBUG__.state()==="paused"&&window.__PA_FEAT__.growCore.state().pops.some(p=>p.t+"|"+p.id===k),born.k);if(on)up++;else miss++;await page.waitForTimeout(250);}
    await page.evaluate(()=>document.getElementById("resume").click());await page.waitForTimeout(born.life+400+800);}
   const L2=await log(page),rec2=born&&L2.pops.filter(r=>r.kind==="canvas"&&r.t===born.t&&r.id===born.id&&r.end>=born.t0).pop();/* the record alive at its birth: a same-text pop it replaced on the same fish merges into one logger record */
   check(`${tag}: a fish's pop paused on the first frame the game draws it stays up through a ${Math.round(hold)} ms pause (longer than its life + fade)`,!!born&&up>0&&miss===0,JSON.stringify({born,up,miss}));
   check(`${tag}: A3 that pop keeps its reading time across the pause`,!!rec2&&rec2.goneState==="playing"&&popVerdict(rec2,lang)==null,rec2?JSON.stringify({v:popVerdict(rec2,lang),ms:Math.round(rec2.ms),life:rec2.life,gone:rec2.goneState}):"no record");
   check(`${tag}: pause race no page errors`,!errors.length,errors.join("; "));
  }catch(e){check(`${tag}: section ran`,false,String(e).split("\n")[0].slice(0,900));}finally{await ctx.close().catch(()=>{});}}
  if(!only1&&want("day12")){const {ctx,page,errors}=await newPage({save:GS([3,3,3,3,3,3,3,3,3,3,3]),lang,viewport,query:"&pa_tut=0&pa_tale=0"});try{page.setDefaultTimeout(5000);
   const s12=await startDay(page,11);if(s12!=="playing")throw new Error("Day 12 did not start: "+s12);await botPlay(page,lang,{ms:12000});
   await page.evaluate(()=>window.__PA_FEAT__.growDays.setRun({time:17}));await botPlay(page,lang,{ms:25000});
   const L12=await log(page);judge(`${tag} Day 12 (finale)`,L12,lang);check(`${tag}: Day 12 no page errors`,!errors.length,errors.join("; "));
  }catch(e){check(`${tag}: section ran`,false,String(e).split("\n")[0].slice(0,900));}finally{await ctx.close().catch(()=>{});}}
  // ---- classic Day 1: score pops, wave, new fish ----
  if(!only1&&want("classic")){const ctx=await browser.newContext({viewport});const page=await ctx.newPage();const errors=[];page.on("pageerror",e=>errors.push(String(e)));await ctx.addInitScript(LOGGER,KNOBS);if(KNOBS.shorten||KNOBS.dropHold||KNOBS.pauseAges)await shorten(ctx);try{page.setDefaultTimeout(5000);
   await page.goto(page0+"?pa_mode=classic&lang="+lang+"&pa_debug=1",{waitUntil:"load"});await page.waitForTimeout(600);await page.click("#start");
   await botPlay(page,lang,{ms:40000,show:false});const L=await log(page);judge(`${tag} classic`,L,lang,{grow:false});check(`${tag}: classic no page errors`,!errors.length,errors.join("; "));
  }catch(e){check(`${tag}: section ran`,false,String(e).split("\n")[0].slice(0,900));}finally{await ctx.close().catch(()=>{});}}
 }
}finally{await browser.close();}
if(!results.length){console.log("no checks ran (PA_PACE_RUNS / PA_PACE_SECTIONS matched nothing)");process.exit(2);}
const fail=results.filter(r=>!r.ok).length;console.log(`\n${results.length-fail} passed, ${fail} failed`);process.exit(fail?1:0);
