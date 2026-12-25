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
const GS=(days=[])=>({v:1,days:{},open:0,daily:{date:"",best:0},met:[],shells:0,x:{grow:{days,album:[]}}});
const readS=(t,lang)=>{t=String(t||"").trim();if(!t)return 0;return lang==="zh"?Math.max(2.5,1+[...t.replace(/\s/g,"")].length/6):Math.max(2.5,1+t.split(/\s+/).filter(Boolean).length/3);};
const norm=t=>String(t).replace(/\d+/g,"#");
const browser=await chromium.launch({headless:true});
// The page logger: runs from the first script, before the game.
const LOGGER=()=>{const L=window.__paceLog={pops:[],coach:[],minus:[],hides:[],hunger:[],maxCall:0,maxBlocks:0,worst:null,frames:0};
 const tg=Object.getOwnPropertyDescriptor(Node.prototype,"textContent").get,live=new Map(),cpop=new Map();let coachRun=null,ovHidden=null,fishSeen=new Map(),n=0;
 const st=()=>window.__PA_DEBUG__?window.__PA_DEBUG__.state():"";
 const vis=e=>{if(!e||!e.isConnected)return false;const s=getComputedStyle(e),b=e.getBoundingClientRect();return s.display!=="none"&&s.visibility!=="hidden"&&b.width>0&&Number(s.opacity)>0.05;};
 const tick=()=>{const now=performance.now(),s=st();L.frames++;
  const ov=document.getElementById("overlay");if(ov){const h=ov.hidden;if(ovHidden===false&&h)L.hides.push(now);ovHidden=h;}
  // HTML pops and the scoop marker: from the frame they show to the frame they are gone
  const seen=new Set();for(const e of document.querySelectorAll("#tank .pop, .scoop-minus")){if(!vis(e))continue;seen.add(e);let r=live.get(e);if(!r){r={t:tg.call(e),start:now,end:now,minus:e.classList.contains("scoop-minus")};live.set(e,r);}r.t=tg.call(e);r.end=now;r.endState=s;}
  for(const [e,r] of live)if(!seen.has(e)){(r.minus?L.minus:L.pops).push({...r,goneState:s,kind:"html"});live.delete(e);}
  // pops drawn on a fish (Grow & Show)
  const g=window.__PA_FEAT__&&window.__PA_FEAT__.growCore,cp=g&&s==="playing"?g.state().pops:[];const ck=new Set();
  for(const p of cp){const k=p.t+"|"+p.k;ck.add(k);let r=cpop.get(k);if(!r){r={t:p.t,start:now,end:now};cpop.set(k,r);}r.end=now;r.endState=s;}
  for(const [k,r] of cpop)if(!ck.has(k)){L.pops.push({...r,goneState:s,kind:"canvas"});cpop.delete(k);}
  // the coach line (digits ticking in the same line keep one run)
  const c=document.getElementById("coach"),ct=c&&vis(c)?tg.call(c).trim():"";
  if(coachRun&&(norm(ct)!==norm(coachRun.t))){coachRun.goneState=s;L.coach.push(coachRun);coachRun=null;}
  if(ct&&!coachRun)coachRun={t:ct,start:now,end:now,state:s};if(coachRun){coachRun.end=now;coachRun.t=ct;}
  const calls=[...seen].filter(e=>!e.classList.contains("scoop-minus")).length+cp.length,blocks=calls+(ct&&s==="playing"?1:0);
  if(s==="playing"){if(calls>L.maxCall)L.maxCall=calls;if(blocks>L.maxBlocks){L.maxBlocks=blocks;L.worst={coach:ct,pops:[...seen].map(e=>tg.call(e)).concat(cp.map(p=>p.t))};}}
  // hunger bubble -> sulk (every 6th frame)
  if(++n%6===0&&s==="playing"){const p=window.__PA_DEBUG__.peek();if(p)p.fish.forEach((f,i)=>{const k=i;const r=fishSeen.get(k);
   if(f.hunger>=0&&f.sulk<=0&&!r)fishSeen.set(k,{at:now});else if(f.sulk>0&&r){L.hunger.push({k,ms:now-r.at,day:p.index});fishSeen.delete(k);}else if(f.hunger<0&&f.sulk<=0)fishSeen.delete(k);});}
  requestAnimationFrame(tick);};
 const norm=t=>String(t).replace(/\d+/g,"#");requestAnimationFrame(tick);};
async function newPage({save=null,query="",viewport,lang}){
 const ctx=await browser.newContext({viewport});const page=await ctx.newPage();const errors=[];page.on("pageerror",e=>errors.push(String(e)));
 await ctx.addInitScript(([k,s])=>{if(sessionStorage.getItem("seeded"))return;sessionStorage.setItem("seeded","1");if(s)localStorage.setItem(k,JSON.stringify(s));},[SAVEKEY,save]);
 await ctx.addInitScript(LOGGER);
 await page.goto(page0+"?lang="+lang+"&pa_debug=1&pa_idle=0&pa_freetap=0"+query,{waitUntil:"load"});await page.waitForTimeout(500);
 return {ctx,page,errors};
}
const feedTo=async(q,i,stage)=>{for(let k=0;k<12;k++){const p=await q.evaluate(()=>window.__PA_DEBUG__.peek());if(!p||(p.fish[i].stage|0)>=stage)break;await q.evaluate(i=>{const g=window.__PA_FEAT__.growCore;g.hungry(i);g.feedFish(i);},i);await q.waitForTimeout(150);}};
// Open day i from the map: pick order cards until Start takes a tap (Day 2 and later boards), then Start.
async function startDay(page,i){if(i!=null)await page.click(`#overlay .gday[data-i='${i}']`).catch(()=>{});await page.waitForTimeout(400);
 for(let k=0;k<4;k++){const st=await page.evaluate(()=>{const b=document.getElementById("growStart");return b?(b.disabled?"off":"on"):"none";});
  if(st==="on"){await page.click("#growStart");break;}if(st==="none")break;
  const cards=page.locator("#overlay .g-board:not(.grey) .g-card:not(.on):not(.picked)");if(await cards.count())await cards.first().click().catch(()=>{});else await page.locator("#overlay .g-card").first().click().catch(()=>{});await page.waitForTimeout(300);}
 await page.waitForTimeout(300);return page.evaluate(()=>window.__PA_DEBUG__.state());}
const peek=p=>p.evaluate(()=>window.__PA_DEBUG__.peek());
const coachNow=p=>p.evaluate(()=>{const c=document.getElementById("coach");return c?Object.getOwnPropertyDescriptor(Node.prototype,"textContent").get.call(c).trim():"";});
// C3: a person-paced bot. It reads each new coach line (R(text)), then taps just ahead of the hungriest fish it can feed, then waits 600 ms.
async function botPlay(page,lang,{ms=60000,show=true}={}){const t0=Date.now();let lastCoach="";
 while(Date.now()-t0<ms){const s=await page.evaluate(()=>window.__PA_DEBUG__.state());if(s!=="playing")return s;
  const c=await coachNow(page);if(c&&norm(c)!==norm(lastCoach)){lastCoach=c;await page.waitForTimeout(Math.min(4000,readS(c,lang)*1000));continue;}
  if(show&&await page.locator("#showBtn").isVisible().catch(()=>false)){await page.waitForTimeout(600);await page.click("#showBtn").catch(()=>{});await page.waitForTimeout(600);continue;}
  const p=await peek(page);if(!p)return "none";
  const f=p.fish.filter(f=>f.hunger>=0&&f.sulk<=0&&!f.stray).sort((a,b)=>b.hunger-a.hunger)[0];
  if(f){if(p.choice!==f.want){await page.click(`.food[data-food="${f.want}"]`,{timeout:1500}).catch(()=>{});await page.waitForTimeout(600);continue;}
   const box=await page.locator("#sea").boundingBox();const x=Math.max(10,Math.min(p.W-10,f.x+Math.sign(f.vx||1)*20)),y=Math.max(10,f.y-25);
   await page.mouse.click(box.x+x,box.y+y);}
  await page.waitForTimeout(600);}
 return "timeout";}
const log=p=>p.evaluate(()=>{const L=window.__paceLog;return JSON.parse(JSON.stringify(L));});
// A3/A5/A6/C2 over one page's log. tag names the path; needSulk: the page idled long enough that a sulk must have been seen.
function judge(tag,L,lang,{needSulk=false,grow=true}={}){
 const short=[];const slack=150;
 for(const r of L.pops){if(r.goneState!=="playing"||r.endState!=="playing")continue;const need=readS(r.t,lang)*1000;if(r.end-r.start<need-slack)short.push(r.kind+" '"+r.t+"' "+Math.round(r.end-r.start)+"/"+Math.round(need));}
 check(`${tag}: A3 every pop and banner stays its reading time (${L.pops.length} seen)`,L.pops.length>0&&!short.length,short.slice(0,6).join("; "));
 const ms=[];for(const r of L.minus){if(r.goneState!=="playing")continue;if(r.end-r.start<2500-slack)ms.push("'"+r.t+"' "+Math.round(r.end-r.start));}
 check(`${tag}: A3 the scoop marker stays 2.5 s (${L.minus.length} seen)`,!ms.length,ms.slice(0,4).join("; "));
 const cs=[];for(const r of L.coach){if(r.goneState!=="playing"||r.state!=="playing")continue;const need=readS(r.t,lang)*1000;if(r.end-r.start<need-slack)cs.push("'"+r.t.slice(0,40)+"' "+Math.round(r.end-r.start)+"/"+Math.round(need));}
 check(`${tag}: A3 every coach line stays its reading time before another replaces it (${L.coach.length} lines)`,L.coach.length>0&&!cs.length,cs.slice(0,6).join("; "));
 check(`${tag}: A6 one callout at a time, at most 2 text blocks with the coach line`,L.maxCall<=1&&L.maxBlocks<=2,JSON.stringify({maxCall:L.maxCall,maxBlocks:L.maxBlocks,worst:L.worst}));
 const early=[];for(const h of L.hides)for(const r of L.pops)if(r.start>=h&&r.start<h+600-30)early.push("'"+r.t+"' +"+Math.round(r.start-h));
 check(`${tag}: A5 nothing pops in the 0.6 s after a card closes (${L.hides.length} closes)`,!early.length,early.slice(0,4).join("; "));
 const fast=L.hunger.filter(h=>h.ms<1000);check(`${tag}: C2 a bubble shows at least 1 s before its fish can sulk (${L.hunger.length} sulks; earliest ${Math.round(Math.min(...L.hunger.map(h=>h.ms)))} ms)`,(!needSulk||L.hunger.length>0)&&!fast.length,JSON.stringify(fast.slice(0,4)));
 if(grow){const daily=L.coach.filter(r=>/^One tide a day|^每天一片潮水/.test(r.t));check(`${tag}: a Grow day never shows the classic Daily Tide line`,!daily.length,JSON.stringify(daily.slice(0,2)));}
}
const VIEWS={zh:{width:390,height:844},en:{width:1280,height:900}};
try{
 for(const lang of ["zh","en"]){const viewport=VIEWS[lang],tag=lang+" "+viewport.width;
  // ---- Day 1 first play: the lessons, the result card, the two story cards; then Day 2 from the map ----
  {const {ctx,page,errors}=await newPage({save:GS([]),lang,viewport,query:"&pa_tut=1&pa_tale=1"});try{page.setDefaultTimeout(5000);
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
   await page.click("#growNext");await page.waitForTimeout(300);const c2=await cardText();await page.waitForTimeout(400);const c2b=await cardText();
   check(`${tag}: A1/A2 story cards: CONTINUE shows, the button takes no tap in its first 0.5 s, nothing advances by itself`,
    c1.sil&&c1.dis&&c1.btn===(lang==="zh"?"继续":"CONTINUE")&&c1b.sil&&!c1b.note&&!c1b.dis&&c2.note&&c2.dis&&!c2b.dis,JSON.stringify({c1,c1b,c2,c2b}));
   await page.click("#growNext");await page.waitForTimeout(500);
   const d2=await startDay(page,1);
   await botPlay(page,lang,{ms:40000});
   const L1=await log(page);judge(`${tag} Day 1-2 first play`,L1,lang);
   const tutT=lang==="zh"?["点气泡就行","再点下一个气泡"]:["Tap the bubble: food picks itself","Tap the next bubble"];
   check(`${tag}: A7 the Day 1 lesson lines still show (${tutT.join(" / ")})`,tutT.every(t=>L1.coach.some(r=>r.t.startsWith(t))),JSON.stringify(L1.coach.map(r=>r.t.slice(0,24)).slice(0,12)));check(`${tag}: Day 2 starts from the map after the story cards; no page errors`,d2==="playing"&&!errors.length,JSON.stringify({d2,errors}));
  }catch(e){check(`${tag}: section ran`,false,String(e).split("\n")[0].slice(0,900));}finally{await ctx.close().catch(()=>{});}}
  // ---- Day 4: the current rule stays until the player taps (C1), then play with the twist ----
  {const {ctx,page,errors}=await newPage({save:GS([3,3,3]),lang,viewport,query:"&pa_tut=0&pa_tale=0"});try{page.setDefaultTimeout(5000);
   const s4=await startDay(page,3);if(s4!=="playing")throw new Error("Day 4 did not start: "+s4);await page.waitForTimeout(500);const rule=await page.evaluate(()=>window.__PA_DEBUG__.peek().ext.growDays.twistMsg||"");const c0=await coachNow(page);
   await page.waitForTimeout(9500);const c1=await coachNow(page);
   check(`${tag}: C1 the Day 4 rule line (${rule.slice(0,30)}) is still up 10 s in with no tap`,!!rule&&c0===rule&&c1===rule,JSON.stringify({rule,c0,c1}));
   // no tap for 8 s more: fish get hungry and sulk (C2 lead time); then one real tap in the tank lets the rule line go within 2 s
   await page.waitForTimeout(8000);const box=await page.locator("#sea").boundingBox();await page.mouse.click(box.x+box.width/2,box.y+box.height*.5);await page.waitForTimeout(2500);const c2=await coachNow(page);
   check(`${tag}: C1 after a tap the rule line gives way to the next line`,c2!==rule,JSON.stringify({c2}));
   await botPlay(page,lang,{ms:35000});judge(`${tag} Day 4`,await log(page),lang,{needSulk:true});check(`${tag}: Day 4 no page errors`,!errors.length,errors.join("; "));
  }catch(e){check(`${tag}: section ran`,false,String(e).split("\n")[0].slice(0,900));}finally{await ctx.close().catch(()=>{});}}
  // ---- Day 9 (trade day) ----
  {const {ctx,page,errors}=await newPage({save:GS([3,3,3,3,3,3,3,3]),lang,viewport,query:"&pa_tut=0&pa_tale=0"});try{page.setDefaultTimeout(5000);
   const s9=await startDay(page,8);if(s9!=="playing")throw new Error("Day 9 did not start: "+s9);await page.waitForTimeout(300);await botPlay(page,lang,{ms:40000});judge(`${tag} Day 9`,await log(page),lang);check(`${tag}: Day 9 no page errors`,!errors.length,errors.join("; "));
  }catch(e){check(`${tag}: section ran`,false,String(e).split("\n")[0].slice(0,900));}finally{await ctx.close().catch(()=>{});}}
  // ---- classic Day 1: score pops, wave, new fish ----
  {const ctx=await browser.newContext({viewport});const page=await ctx.newPage();const errors=[];page.on("pageerror",e=>errors.push(String(e)));await ctx.addInitScript(LOGGER);try{page.setDefaultTimeout(5000);
   await page.goto(page0+"?pa_mode=classic&lang="+lang+"&pa_debug=1",{waitUntil:"load"});await page.waitForTimeout(600);await page.click("#start");
   await botPlay(page,lang,{ms:40000,show:false});const L=await log(page);judge(`${tag} classic`,L,lang,{grow:false});check(`${tag}: classic no page errors`,!errors.length,errors.join("; "));
  }catch(e){check(`${tag}: section ran`,false,String(e).split("\n")[0].slice(0,900));}finally{await ctx.close().catch(()=>{});}}
 }
}finally{await browser.close();}
const fail=results.filter(r=>!r.ok).length;console.log(`\n${results.length-fail} passed, ${fail} failed`);process.exit(fail?1:0);
