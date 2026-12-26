// VIP Tiny Town (Gone to the Sea / long-way) check, kept in the repo from the staging tool lw-nose-art.mjs so it runs against the tree it sits in.
// Art + walker check in Chromium with real mobile emulation (isMobile, DPR 3, touch, phone UA) at 390x844 and 320x640,
// plus desktop 1280x800, en and zh. Asserts: the walker shows the scene-crop cat (background-image = tiny-town-scene.svg,
// loaded, inside the view), no "?" fog blocks, place tiles carry scene crops, the camera stays on the open town
// (mobile first screen: at most 25% of visible tiles are locked land; desktop shows the whole map with locked districts dimmed and labelled), no page errors, no HTTP >= 400.
// Env: PLAY_ORIGIN (default http://127.0.0.1:8791), MW_VIP_DEV_CODE or VIP_LOCAL_CODE, OUT, ONLY=<width>, NO_FIGHTS=1 (trees with fights.js: required, the check starts on Day 1)
import fs from "node:fs";import path from "node:path";
import {chromium} from "playwright";
const origin=(process.env.PLAY_ORIGIN||"http://127.0.0.1:8791").replace(/\/$/,""),URL_PATH="/vip/content/tiny-town/";
// local harness only: the login code is never sent anywhere but a loopback origin
if(!["127.0.0.1","localhost","[::1]"].includes(new URL(origin).hostname))throw Error("PLAY_ORIGIN must be a local harness (127.0.0.1, localhost or [::1])");
// VIP login: the code the local harness was started with (MW_VIP_DEV_CODE, else VIP_LOCAL_CODE); never printed
async function login(){const code=process.env.MW_VIP_DEV_CODE||process.env.VIP_LOCAL_CODE;if(!code)throw Error("set MW_VIP_DEV_CODE or VIP_LOCAL_CODE to the local harness code");
  const r=await fetch(origin+"/vip/auth",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({code})});
  const [cn,...cv]=(r.headers.getSetCookie()[0]||"").split(";")[0].split("=");if(!cn)throw Error("VIP login failed: HTTP "+r.status);
  return {name:cn,value:cv.join("="),domain:new URL(origin).hostname,path:"/vip/",httpOnly:true,secure:false,sameSite:"Lax"}}
async function launch(){const env={...process.env};delete env.LD_LIBRARY_PATH;return chromium.launch({headless:true,env})}
const out=process.env.OUT||"test-results/tiny-town-vip-nose-art";fs.mkdirSync(out,{recursive:true});
const cookie=await login();const browser=await launch();
const UA="Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1";
const CFG=[{w:390,h:844,m:true},{w:320,h:640,m:true},{w:1280,h:800,m:false}].filter(c=>!process.env.ONLY||String(c.w)===process.env.ONLY);
let bad=0;const rows=[];
// pace A2 (train-24): a card button pressed in its first 500 ms is ignored, so wait like a reader before pressing one
const CARD_MS=650;
// 5eac291e0: on Day 1 the invitation card is queued after the first moment and opens at the next free beat; the clock
// jumps below can make that beat land on the End flow, so answer it ("not now") the way a player would, and log it
async function answerCards(page,tag,label){for(let k=0;k<3;k++){const no=page.locator('#lwModalRoot [data-act="inviteNo"]');if(!(await no.count()))return;
  console.log('answered invite card',tag,label);await page.waitForTimeout(CARD_MS);await no.first().click();await page.waitForTimeout(300)}}
// diagnostic only: when End is not visible, log why (modal, body/cue classes, computed style) and keep a shot
async function endDiag(page,tag,label){const vis=await page.locator('[data-act="end"]').isVisible().catch(()=>false);if(vis)return;
  await page.screenshot({path:path.join(out,`art-${tag}-end-hidden-${label}.png`)});
  console.log('end-hidden',tag,label,JSON.stringify(await page.evaluate(()=>{const U=window.LongWayStrollUI,S=U.state,e=document.querySelector('[data-act="end"]'),cue=document.getElementById('nzCue');const cs=e?getComputedStyle(e):null;
    return {modal:U.modal,view:U.view,t:S&&S.t,pos:S&&S.pos,day:U.progress&&U.progress.dayIndex,body:document.body.className,cue:cue&&cue.className,cueHidden:cue&&cue.hidden,cueVis:cue&&getComputedStyle(cue).visibility,cueDisp:cue&&getComputedStyle(cue).display,end:!!e,endVis:cs&&cs.visibility,endDisp:cs&&cs.display,box:e&&JSON.stringify(e.getBoundingClientRect()),par:e&&e.parentElement&&e.parentElement.className,root:((document.getElementById('lwModalRoot')||{}).innerText||'').slice(0,80)}})))}

for(const c of CFG)for(const lang of ["en","zh"]){
  const ctx=await browser.newContext({viewport:{width:c.w,height:c.h},isMobile:c.m,hasTouch:c.m,deviceScaleFactor:c.m?3:1,userAgent:c.m?UA:undefined,locale:lang==="zh"?"zh-CN":"en-US",reducedMotion:"reduce"});
  await ctx.addCookies([cookie]);/* NO_FIGHTS=1 (as in lw-nose-lib): this is a Day 1+ stroll check, so the Quit Day layer (fights.js) is not served; it was documented but never wired here */if(process.env.NO_FIGHTS)await ctx.route(/\/long-way\/fights\.js/,route=>route.abort());const page=await ctx.newPage();const errs=[],http=[];
  page.on("pageerror",e=>errs.push(e.message));page.on("console",m=>{if(m.text().startsWith("pick"))console.log(m.text())});page.on("response",r=>{if(r.status()>=400)http.push(r.status()+" "+r.url().replace(origin,""))});
  await page.goto(origin+URL_PATH+"?lang="+lang,{waitUntil:"load"});/* public/lang.js: zh is the first-visit default; the URL picks the run language */await page.waitForFunction(()=>window.LongWayStrollUI&&window.LongWayStrollUI.render,null,{timeout:20000});
  await page.evaluate(()=>{const A=window.MorrowwishAudio;window.__n=[];if(A&&A.note){const o=A.note;A.note=f=>{window.__n.push(Math.round(f));return o(f)}}});
  const tag=`${c.w}x${c.h}${c.m?"-mobile":""}-${lang}`;
  {const fl=await page.evaluate(()=>!!window.LongWayFights);if(fl){bad++;rows.push(`FAIL ${tag} the Quit Day layer (fights.js) is loaded: this check covers the Day 1+ stroll, run it with NO_FIGHTS=1`);await ctx.close();continue}}
  await page.locator('[data-act="start"]').click();await page.waitForTimeout(300);
  await page.waitForTimeout(CARD_MS);await page.locator('#lwModalRoot .lw-btn.primary').click();await page.waitForTimeout(600);
  const probe=async name=>{
    const m=await page.evaluate(async()=>{
      const v=document.getElementById("nzView").getBoundingClientRect();const fig=document.querySelector("#nzWalker .nz-art.walk");
      const r=fig&&fig.getBoundingClientRect();const bg=fig?getComputedStyle(fig).backgroundImage:"";
      const src=(bg.match(/url\("?([^")]+)/)||[])[1];let loaded=false;
      if(src)loaded=await new Promise(res=>{const i=new Image();i.onload=()=>res(i.naturalWidth>0||true);i.onerror=()=>res(false);i.src=src});
      const q=[...document.querySelectorAll(".nz-tile")].filter(t=>t.textContent.trim()==="?").length;
      const places=[...document.querySelectorAll(".nz-tile.place")],withArt=places.filter(t=>t.querySelector(".nz-art")).length;
      // Q2: no two places share a picture (signature = image + crop position relative to the box)
      const sig=places.map(t=>{const a=t.querySelector(".nz-art");if(!a)return null;const im=a.tagName==="IMG"?a:a.querySelector("img");if(im&&im.getAttribute("src"))return "img:"+im.getAttribute("src");const cs=getComputedStyle(a),w=a.getBoundingClientRect().width||1;
        const pos=cs.backgroundPosition.split(" ").map(v=>(parseFloat(v)/w).toFixed(2)).join(",");return cs.backgroundImage.length+":"+cs.backgroundImage.slice(0,60)+cs.backgroundImage.slice(-80)+"@"+pos}).filter(Boolean);
      const dupes=sig.length-new Set(sig).size;
      // Q2: the walker must not hide the name of the place it stands on
      let nameHidden=null;{const U=window.LongWayStrollUI,S=U.state,pos=S.pos;const tl=document.querySelector('.nz-tile.place[data-x="'+pos.x+'"][data-y="'+pos.y+'"] .nm');
        if(tl&&fig){const a=tl.getBoundingClientRect(),b=fig.getBoundingClientRect();const ox=Math.max(0,Math.min(a.right,b.right)-Math.max(a.left,b.left)),oy=Math.max(0,Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top));nameHidden=+((ox*oy)/(a.width*a.height||1)).toFixed(2)}}
      let vis=0,openVis=0;for(const t of document.querySelectorAll(".nz-tile")){const b=t.getBoundingClientRect();
        if(b.right<=v.left||b.left>=v.right||b.bottom<=v.top||b.top>=v.bottom)continue;vis++;if(!(t.classList.contains("closed")&&!t.classList.contains("t-water")))openVis++}
      // Q2-5: on phones the right map column is never cut, and a cut left column is at most an 8 px sliver (the slack)
      let cut=0;if(innerWidth<800)for(const t of document.querySelectorAll('.nz-tile')){const b=t.getBoundingClientRect();if(b.right<=v.left+0.5||b.left>=v.right-0.5||b.bottom<=v.top||b.top>=v.bottom)continue;const vw=Math.min(b.right,v.right)-Math.max(b.left,v.left);if(vw<b.width*0.9&&(b.right>v.right+0.5||vw>8))cut++}
      /* 5144db241 (scorer F r3) puts toasts on the map and 0654d5580 moves them off the walker: a toast never covers the walker or the cue line */const ov=(a,b)=>a.width>0&&b&&b.width>0&&Math.min(a.right,b.right)-Math.max(a.left,b.left)>2&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>2;const cueEl=document.getElementById('nzCue'),cr=cueEl&&!cueEl.hidden?cueEl.getBoundingClientRect():null;const toastOnMap=[...document.querySelectorAll('.lw-toast:not(.out)')].some(t=>{const b=t.getBoundingClientRect();return ov(b,r)||ov(b,cr)});
      return {steer:[...document.querySelectorAll('.lw-toast .nz-tsteer')].map(e=>e.hidden?'':e.textContent).join('|'),toastOnMap,toasts:document.querySelectorAll('.lw-toast').length,noemoji:document.documentElement.classList.contains('nz-noemoji'),notes:(window.__n||[]).length,walker:!!r&&r.width>10&&r.left>=v.left-1&&r.right<=v.right+1&&r.top>=v.top-1&&r.bottom<=v.bottom+1,ww:r?Math.round(r.width):0,bg:/tiny-town-scene\.svg/.test(bg),loaded,q,places:places.length,withArt,openShare:vis?openVis/vis:0,dupes,nameHidden,cut};
    });
    const ok=m.walker&&m.bg&&m.loaded&&m.q===0&&m.withArt>=13&&m.dupes===0&&(m.nameHidden==null||m.nameHidden<0.15)&&m.cut===0&&(name!=="first"||!c.m||m.openShare>=0.75)&&!m.toastOnMap&&(name!=="walked"||m.notes>0);if(!ok)bad++;
    rows.push(`${ok?"PASS":"FAIL"} ${tag} ${name}: walker ${m.walker?"in view":"MISSING/OUT"} ${m.ww}px scene-crop ${m.bg} loaded ${m.loaded}, "?" tiles ${m.q}, places with their own original picture ${m.withArt}/${m.places} (shared pictures ${m.dupes}), cut edge tiles ${m.cut}, place name under walker covered ${m.nameHidden==null?'-':Math.round(m.nameHidden*100)+'%'}, open land share on screen ${(m.openShare*100).toFixed(0)}%, toasts ${m.toasts} over walker or cue line ${m.toastOnMap} steering kept "${m.steer}", cue notes so far ${m.notes}, emoji fallback ${m.noemoji}`);
    await page.screenshot({path:path.join(out,`art-${tag}-${name}.png`)});
  };
  await probe("first");
  // phones: since 273ed447f the d-pad is hidden at <800 px / coarse pointers (stroll.css) and a player walks with the one
  // action button ("Go -> place"); tap it as a player would. A missing button is a FAIL row, not a crash.
  const pad=c.m?'#nzAct[data-hold="act"]':null;
  if(pad){const b=await page.locator(pad).boundingBox();if(!b){bad++;rows.push(`FAIL ${tag} walk: no visible action button ${pad}`)}else{await page.touchscreen.tap(b.x+b.width/2,b.y+b.height/2);await page.waitForTimeout(1500)}}
  else{await page.keyboard.down("ArrowUp");await page.waitForTimeout(1500);await page.keyboard.up("ArrowUp")}
  await page.waitForTimeout(600);await probe("walked");
  // savour a moment as a player does on the choice clock (tt-7; one action button since 273ed447f, the Sit/gaze button is
  // hidden): Go to the moment the button names, hold the button, let go near the end of the bar (the release commits the
  // savour, ST.commit), then the savoured toast must keep the steering chip (arrow and tiles) on its right
  {const cdp=c.m?await ctx.newCDPSession(page):null;
   // phones hold with a real touch (touchStart ... touchEnd), as a thumb does
   const act=async(down)=>{if(c.m){if(!down){await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});return true}const g=await page.locator('#nzAct[data-hold="act"]').boundingBox();if(!g)return false;const x=g.x+g.width/2,y=g.y+g.height/2;
       await cdp.send('Input.dispatchTouchEvent',down?{type:'touchStart',touchPoints:[{x,y}]}:{type:'touchEnd',touchPoints:[]});return true}
     if(down)await page.keyboard.down("Space");else await page.keyboard.up("Space");return true};
   const mode=()=>page.evaluate(()=>{const U=window.LongWayStrollUI,S=U.state,v=window.LongWayStroll.view(S,U.progress);const sv=v.savour;
     return {label:(document.querySelector('#nzAct .l')||{}).textContent||'',moving:!!(S.step||(S.path&&S.path.length)),sv:sv&&sv.id?{id:sv.id,got:+sv.got||0,need:+sv.need||0,kind:sv.kind||null}:null,caught:S.caught.length,day:U.progress.dayIndex}});
   let m0=await mode(),walked=0;
   // not at a moment yet: a short press on Go walks there (choice clock: a tap on Go walks, a press never waits)
   for(let k=0;k<3&&!m0.sv;k++){if(!(await act(true)))break;await page.waitForTimeout(120);await act(false);for(let i=0;i<60;i++){await page.waitForTimeout(150);m0=await mode();if(!m0.moving)break}walked++;await page.waitForTimeout(300);m0=await mode()}
   const c0=m0.caught;let held=false,rel=null;
   if(!(await act(true))){bad++;rows.push(`FAIL ${tag} savour: no visible action button`)}else{held=true;
     for(let i=0;i<120;i++){await page.waitForTimeout(150);const m1=await mode();if(m1.sv&&m1.sv.kind&&m1.sv.need&&m1.sv.got/m1.sv.need>=0.9){rel=m1;break}}
     await act(false)}
   // tt-12/905b6a11c: the button itself says what was savoured at once (「品好了：…」 / Savoured: …)
   await page.waitForTimeout(250);const flash=(await mode()).label;
   // the queued 「★ …」 toast waits its turn (director: one message at a time; pumpToasts holds it behind the coach line
   // and a fresh tip), so allow 40 s; while it shows, the cue line with its steering stays uncovered (5144db241)
   let got=null;for(let i=0;i<200&&!got;i++){await page.waitForTimeout(200);got=await page.evaluate(()=>{const t=document.querySelector('.lw-toast.catch:not(.out)');if(!t)return null;const a=t.getBoundingClientRect(),ce=document.getElementById('nzCue'),b=ce&&!ce.hidden?ce.getBoundingClientRect():null;
     const cov=!!b&&b.width>0&&Math.min(a.right,b.right)-Math.max(a.left,b.left)>2&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>2;/* 79a36617d (tt-10 bar B): one line at a time, so the cue line yields its slot (nz-lean-off) while the toast is up; the action button keeps the way */const ab=document.querySelector('#nzAct'),btn=((ab&&ab.querySelector('.l')||{}).textContent||'').trim(),mode=ab&&ab.dataset.mode||'';
     return {text:t.querySelector('.nz-ttext').textContent,cueShown:!!b&&b.width>0&&getComputedStyle(ce).visibility!=='hidden',cueYields:!!ce&&ce.classList.contains('nz-lean-off'),btn,mode,cueCovered:cov,cue:ce?ce.innerText.replace(/\s+/g,' ').slice(0,60):''}})}
   // round 3: read the button once the game's own release flash (nz-act-flash, up to 1.6 s) is over, so the read is the next action
   if(got){for(let i=0;i<20;i++){const f=await page.evaluate(()=>{const ab=document.querySelector('#nzAct');return !!ab&&ab.classList.contains('nz-act-flash')});if(!f)break;await page.waitForTimeout(150)}
     Object.assign(got,await page.evaluate(()=>{const ab=document.querySelector('#nzAct');return {btn:((ab&&ab.querySelector('.l')||{}).textContent||'').trim(),mode:ab&&ab.dataset.mode||'',flashOn:!!ab&&ab.classList.contains('nz-act-flash')}}))}
   // after the release the gaze is off, and before Day 6 (chain taught, tt-13) the chain chip stays empty; it never spills
   await page.waitForTimeout(400);const after=await page.evaluate(()=>{const U=window.LongWayStrollUI,S=U.state;const ch=document.querySelector('.nz-combo'),bt=document.querySelector('.nz-hud-btns'),hd=document.querySelector('.nz-hud');let clash=false;if(ch&&ch.textContent){const a=ch.getBoundingClientRect(),b=bt.getBoundingClientRect(),h=hd.getBoundingClientRect();clash=(a.right>b.left+1&&a.bottom>b.top+1&&a.top<b.bottom-1)||a.right>h.right+1||a.bottom>h.bottom+1||ch.scrollWidth>ch.clientWidth+1||a.height>2*parseFloat(getComputedStyle(ch).lineHeight)+4}return {gazing:!!S.gazing,chip:(ch||{}).textContent||'',next:S.savour?S.savour.id:null,clash,caught:S.caught.length,day:U.progress.dayIndex}});
   {const chipOk=after.day<5?after.chip==='':(after.next?/kept|保持|×/.test(after.chip)||after.chip==='':/min|分钟/.test(after.chip));
    const ok2=held&&!!rel&&after.caught===c0+1&&!after.gazing&&!after.clash&&chipOk;if(!ok2)bad++;
    rows.push(`${ok2?"PASS":"FAIL"} ${tag} savour by hold and release: Go presses ${walked}, held ${held}, released at ${rel?Math.round(100*rel.sv.got/rel.sv.need)+'% of '+rel.sv.id+' ('+rel.sv.kind+')':'never (bar did not fill)'}, savoured ${c0} -> ${after.caught}, gazing after ${after.gazing}, next savour here ${after.next||"-"}, chain chip "${after.chip}" (day ${after.day+1}) overlaps buttons or spills ${after.clash}`)}
   await page.screenshot({path:path.join(out,`art-${tag}-savoured-toast.png`)});
   {const nm=got?got.text.replace(/^★\s*/,'').split(' · ')[0].trim():'';
    // the button is back from the release flash to a real next action (renderAct mode); a Go names its place (goFree 「Go → place」, goWalk 「Go to place」, zh 「去place」, after lean())
    const nextOk=g=>!!g.btn&&!/^(Savoured: |品好了：)/.test(g.btn)&&/^(go|walking|home|walkHome|wait|savour|bake|drift)$/.test(g.mode)&&!g.flashOn&&(g.mode!=='go'||/^Go (→|to) \S|^去\S/.test(g.btn));
    const ok=!!got&&!!nm&&/^(Savoured: |品好了：)/.test(flash)&&flash.includes(nm)&&got.cueShown&&!got.cueCovered&&got.cueYields&&nextOk(got);if(!ok)bad++;
    rows.push(`${ok?"PASS":"FAIL"} ${tag} savoured feedback: button flash ${JSON.stringify(flash)}, then toast ${JSON.stringify(got)} (cue line shown, uncovered and yielding its slot; action button back on a real next action, a Go names its place)`)}}
  // Q2b: at every place the resting walker leaves the place name readable (glyph-only places included); shots of four of them
  {const U0=await page.evaluate(()=>{const U=window.LongWayStrollUI,S=U.state;const ids=Object.keys(U.map.places);return {ids,back:{x:S.pos.x,y:S.pos.y}}});
   const worst=[];let maxCov=0,measured=0,openN=0;
   for(const id of U0.ids){
     await page.evaluate(id=>{const U=window.LongWayStrollUI,S=U.state,p=U.map.places[id];S.path=[];S.step=null;S.dir=null;S.pos={x:p.x,y:p.y}},id);
     await page.waitForTimeout(220);
     const m=await page.evaluate(id=>{const U=window.LongWayStrollUI,p=U.map.places[id];const nm=document.querySelector('.nz-tile.place[data-x="'+p.x+'"][data-y="'+p.y+'"] .nm');
       const fig=document.querySelector('#nzWalker .nz-art.walk');if(!nm||!fig)return null;const a=nm.getBoundingClientRect(),b=fig.getBoundingClientRect();
       const ox=Math.max(0,Math.min(a.right,b.right)-Math.max(a.left,b.left)),oy=Math.max(0,Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top));
       const vr=document.getElementById('nzView').getBoundingClientRect(),cx=a.left+a.width/2,cy=a.top+a.height/2,inView=cx>vr.left&&cx<vr.right&&cy>vr.top&&cy<vr.bottom;const top=document.elementFromPoint(cx,cy);const tileEl=nm.parentElement;const onTop=!!top&&(tileEl.contains(top));
       const open=!tileEl.classList.contains('closed')&&!tileEl.classList.contains('far');return {open,inView,onTop,topIs:top?(top.className||top.tagName)+'':'-',cov:+((ox*oy)/(a.width*a.height||1)).toFixed(2),art:!!document.querySelector('.nz-tile.place[data-x="'+p.x+'"][data-y="'+p.y+'"] .nz-art'),here:nm.parentElement.classList.contains('here')}},id);
     if(!m)continue;measured++;if(m.cov>maxCov)maxCov=m.cov;if(m.open)openN++;if(m.cov>=0.05||!m.here||(m.open&&(!m.inView||!m.onTop)))worst.push(id+':'+Math.round(m.cov*100)+'%'+(m.here?'':'(no here)')+(m.inView?'':'(out of view)')+(m.onTop?'':'(covered by '+m.topIs+')'));
     if(['library','postoffice','bathhouse','pier'].includes(id))await page.screenshot({path:path.join(out,`art-${tag}-name-${id}.png`)});
   }
   // a teleport onto a place can start savouring its moment; a real walk back would have ended it, so drop it here
   await page.evaluate(b=>{const S=window.LongWayStrollUI.state;S.path=[];S.step=null;S.dir=null;S.savour=null;S.pos=b},U0.back);await page.waitForTimeout(200);
   // teleporting past places can meet a resident (a dialog); close any so the next checks start from the map
   for(let k=0;k<4;k++){const d=await page.locator('#lwModalRoot [data-act="closeModal"]').count();if(!d)break;console.log('name-test closed a dialog',tag,(await page.locator('#lwModalRoot').innerText()).replace(/\s+/g,' ').slice(0,80));await page.waitForTimeout(CARD_MS);await page.locator('#lwModalRoot [data-act="closeModal"]').first().click();await page.waitForTimeout(300)}
   const ok=measured>=30&&openN>=10&&worst.length===0;if(!ok)bad++;
   rows.push(`${ok?"PASS":"FAIL"} ${tag} walker resting on each place leaves its name readable (walker cover under 5% everywhere; at open places the name centre is also in view and not under any other element): ${measured} places measured, ${openN} open, worst walker cover ${Math.round(maxCov*100)}%${worst.length?' over 5%: '+worst.join(' '):''}`)}
  // Q2: tap a map cue that is NOT the line's current cue; it must become the line's focus
  // close the day-1 tip first (it would auto-close mid-test and the camera would re-frame under the tap)
  if(await page.locator('#nzHint:not([hidden]) [data-act="hintClose"]').count()){await page.locator('#nzHint [data-act="hintClose"]').click();await page.waitForTimeout(700)}
  {let pick=await page.evaluate(()=>{const U=window.LongWayStrollUI,S=U.state,top=U.topCue();const v=document.getElementById('nzView').getBoundingClientRect();
      const cs=U.cues().filter(c=>c.strength>0.01&&c.catchable!==false&&c.dist>1&&(!top||c.id!==top.id)&&!(c.x===S.pos.x&&c.y===S.pos.y)&&(c.to==null||c.to-S.t>=30));
      for(const c of cs){const t=document.querySelector('.nz-tile[data-x="'+c.x+'"][data-y="'+c.y+'"]');if(!t)continue;const r=t.getBoundingClientRect();
        const cx=r.left+r.width/2,cy=r.top+r.height/2;if(cx>v.left+4&&cx<v.right-4&&cy>v.top+4&&cy<v.bottom-4&&t.contains(document.elementFromPoint(cx,cy)||document.body))return {id:c.id,x:cx,y:cy,was:top&&top.id}}window.__pickDiag={cands:cs.map(c=>c.id+'@'+c.x+','+c.y),pos:S.pos,top:top&&top.id};return null});
   if(!pick)console.log('pick-diag',tag,JSON.stringify(await page.evaluate(()=>window.__pickDiag)));
   // small screens: if no other cue tile is on screen, stand two tiles from one (open land) and look again
   // small screens: a player would first close the day-1 tip card, which leaves only a strip of map at 320
   if(!pick&&await page.locator('#nzHint:not([hidden]) [data-act="hintClose"]').count()){await page.locator('#nzHint [data-act="hintClose"]').click();await page.waitForTimeout(300)}
   if(!pick){await page.evaluate(()=>{const U=window.LongWayStrollUI,S=U.state;for(const id of window.__pickDiag.cands.slice().reverse()){const [x,y]=id.split('@')[1].split(',').map(Number);
       for(const [dx,dy] of [[2,0],[-2,0],[0,2],[1,1],[-1,1],[0,-2],[1,-1],[-1,-1]]){const t=document.querySelector('.nz-tile[data-x="'+(x+dx)+'"][data-y="'+(y+dy)+'"]');
         if(t&&!t.classList.contains('t-water')&&!t.classList.contains('closed')&&!t.classList.contains('place')){S.path=[];S.step=null;S.dir=null;S.pos={x:x+dx,y:y+dy};const other=window.__pickDiag.cands.map(c=>c.split('@')[0]).find(c=>c!==id.split('@')[0]);if(other){S.focus=other;S.lead=other;S.focusAway=0}return}}}});
     for(let k=0;k<8&&!pick;k++){await page.waitForTimeout(500);pick=await page.evaluate(()=>{const U=window.LongWayStrollUI,S=U.state,top=U.topCue();const v=document.getElementById('nzView').getBoundingClientRect();
      const cs=U.cues().filter(c=>c.strength>0.01&&c.catchable!==false&&c.dist>1&&(!top||c.id!==top.id)&&!(c.x===S.pos.x&&c.y===S.pos.y)&&(c.to==null||c.to-S.t>=30));
      for(const c of cs){const t=document.querySelector('.nz-tile[data-x="'+c.x+'"][data-y="'+c.y+'"]');if(!t)continue;const r=t.getBoundingClientRect();
        const cx=r.left+r.width/2,cy=r.top+r.height/2;if(cx>v.left+4&&cx<v.right-4&&cy>v.top+4&&cy<v.bottom-4&&t.contains(document.elementFromPoint(cx,cy)||document.body))return {id:c.id,x:cx,y:cy,was:top&&top.id,moved:S.pos}}console.log('pick2-diag',JSON.stringify({pos:S.pos,top:top&&top.id,cs:cs.map(c=>c.id+'@'+c.x+','+c.y)}));return null})}}
   if(pick)console.log('pick-at',tag,JSON.stringify(pick),JSON.stringify(await page.evaluate(p=>{console.log;window.__pc=(window.LongWayStrollUI.cues().find(c=>c.id===p.id));const e=document.elementFromPoint(p.x,p.y);const t=e&&e.closest('.nz-tile');const S=window.LongWayStrollUI.state;return {hit:t?t.dataset.x+','+t.dataset.y:(e&&e.className),pos:S.pos,step:!!S.step}},pick)));
   let res=null;if(pick){if(c.m)await page.touchscreen.tap(pick.x,pick.y);else await page.mouse.click(pick.x,pick.y);await page.waitForTimeout(900);
     console.log('after-tap',tag,JSON.stringify(await page.evaluate(p=>{const U=window.LongWayStrollUI,S=U.state;const e=document.elementFromPoint(p.x,p.y);const t=e&&e.closest('.nz-tile');const pa=S.path||[];return {pos:S.pos,dest:pa.length?pa[pa.length-1]:null,step:!!S.step,lead:S.lead,modal:U.modal,hitNow:t?t.dataset.x+','+t.dataset.y:(e&&e.className),cam:U.cam,toast:(document.querySelector('.lw-toast,.nz-toast')||{}).innerText||'',t:S.t,picked:(U.cues().find(c=>c.id===p.id)||'gone')}},pick)));
     res=await page.evaluate(()=>{const U=window.LongWayStrollUI;const tc=U.topCue();return {focus:U.state.focus,line:tc&&tc.id,text:document.getElementById('nzCue').innerText.replace(/\s+/g,' ').slice(0,80)}})}
   let later=null;if(pick){await page.waitForTimeout(4000);later=await page.evaluate(()=>{const U=window.LongWayStrollUI;const tc=U.topCue();return {focus:U.state.focus,line:tc&&tc.id,walking:!!(U.state.step||(U.state.path&&U.state.path.length))}})}
   const ok=!!pick&&res&&res.focus===pick.id&&(res.line===pick.id||res.focus===pick.id&&!res.line)&&later&&later.focus===pick.id;if(!ok)bad++;
   rows.push(`${ok?"PASS":"FAIL"} ${tag} tapped cue becomes the focus: tapped ${pick&&pick.id} (line was ${pick&&pick.was}) -> ${JSON.stringify(res)}; 4 s later ${JSON.stringify(later)}`)}
  // no emoji left on screen when the device has no emoji font (this host has none)
  {const left=await page.evaluate(()=>{const re=/[\u{1F000}-\u{1FAFF}]|\uFE0F|[\u2615\u26F2\u26EA\u26F4\u26F0\u2693\u2728\u23E9\u2614\u26C5\u2B50]/gu;
     const fb=document.documentElement.classList.contains('nz-noemoji');const m=document.body.innerText.match(re)||[];return {fb,left:m.slice(0,8).join(' '),n:m.length}});
   const ok=!left.fb||left.n===0;if(!ok)bad++;rows.push(`${ok?"PASS":"FAIL"} ${tag} emoji-fallback: active ${left.fb}, emoji left on screen ${left.n} ${left.left}`)}
  // every PROMPTS.md slot is wired: fill each with an existing file and count what renders
  if(c.w===390){const r=await page.evaluate(()=>{const U=window.LongWayStrollUI,f='/vip/content/tiny-town/_shared/art/tiny-town-scene.svg';
      const keys=['place_library','place_postoffice','place_bathhouse','place_tunnel','place_shore','place_crossing','place_lighthouse','place_windmill','place_mill','place_chapel','place_seals','tile_water','tile_sand','tile_rock','tile_road','cue_taste','cue_sound','cue_sight','cue_people','cue_quiet','walker','walker_gaze'];
      for(const k of keys)U.slots[k]=f;U.refreshArt();
      const imgs=[...document.querySelectorAll('img.nz-art')].filter(i=>i.getAttribute('src')===f);
      const out={places:imgs.filter(i=>i.classList.contains('pl')).length,walker:imgs.filter(i=>i.classList.contains('walk')).length,cues:imgs.filter(i=>i.classList.contains('cue')).length};
      const tl={};for(const t of ['water','sand','rock','road'])tl[t]=[...document.querySelectorAll('.nz-tile.t-'+t)].filter(e=>e.style.backgroundImage.includes('tiny-town-scene')).length;out.tiles=tl;
      const M=U.map;const ids={library:0,postoffice:0,bathhouse:0,tunnel:0,lighthouse:0,windmill:0,mill:0,isle_chapel:0,seal_rocks:0,beach:0,ferry:0};
      for(const id in ids){const p=M.places?M.places[id]:null;const el=p&&document.querySelector('.nz-tile[data-x="'+p.x+'"][data-y="'+p.y+'"] img.nz-art.pl');ids[id]=el?1:0}out.byPlace=ids;
      for(const k of keys)delete U.slots[k];U.refreshArt();return out});
    const ok=r.places>=11&&r.walker===1&&Object.values(r.tiles).every(n=>n>0)&&Object.values(r.byPlace).every(n=>n===1);if(!ok)bad++;
    rows.push(`${ok?"PASS":"FAIL"} ${tag} slots wired: ${JSON.stringify(r)}`)}
  // End the day before sunset asks first (home after noon)
  {const r=await page.evaluate(()=>{const U=window.LongWayStrollUI,S=U.state,M=U.map;S.path=[];S.step=null;S.dir=null;S.pos={x:M.home.x,y:M.home.y};S.t=780;return S.ctx.sunset});
   await page.waitForTimeout(500);
   await answerCards(page,tag,'before-first');await endDiag(page,tag,'before-first');
   await page.locator('[data-act="end"]').click();await page.waitForTimeout(200);
   const asked=await page.locator('.lw-dialog.endq').count();await page.screenshot({path:path.join(out,`art-${tag}-end-confirm.png`)});
   await page.waitForTimeout(CARD_MS);await page.locator('#lwModalRoot [data-act="closeModal"]').click();await page.waitForTimeout(200);const kept=await page.locator('.nz-view').count();
   await page.waitForTimeout(300);await answerCards(page,tag,'after-keep');await endDiag(page,tag,'after-keep');await page.locator('[data-act="end"]').click();await page.waitForTimeout(CARD_MS);await page.locator('#lwModalRoot [data-act="endAnyway"]').click();await page.waitForTimeout(300);
   const eveOk=await page.locator('.lw-dialog.evening').count();const ok=asked===1&&kept===1&&eveOk===1;if(!ok)bad++;
   rows.push(`${ok?"PASS":"FAIL"} ${tag} end-before-sunset: confirm shown ${asked}, keep strolling stays in game ${kept}, end anyway -> evening ${eveOk} (sunset ${r})`)}
  // after sunset, away from home, lanterns lit: End asks too (next day first)
  {await page.waitForTimeout(CARD_MS);await page.locator('#lwModalRoot [data-act="next"]').click();await page.waitForTimeout(300);
   // the morning invitation now records the answer (I'll try / Maybe not) instead of a plain close
   const cm=page.locator('#lwModalRoot [data-act="inviteYes"], #lwModalRoot [data-act="closeModal"]');if(await cm.count()){await page.waitForTimeout(CARD_MS);await cm.last().click()};
   await page.evaluate(()=>{const S=window.LongWayStrollUI.state,M=window.LongWayStrollUI.map;S.pos={x:M.home.x,y:M.home.y-3};S.t=S.ctx.sunset+10});await page.waitForTimeout(500);
   // 4839f8dbd (days 1-2 cannot be lost): on Day 2 the lanterns stay lit until you are home, so away from home there is no End
   for(let k=0;k<4;k++){const c2=page.locator('#lwModalRoot [data-act="inviteYes"], #lwModalRoot [data-act="closeModal"]');if(!(await c2.count()))break;await page.waitForTimeout(CARD_MS);await c2.last().click();await page.waitForTimeout(500)}
   {const d2=await page.evaluate(()=>{const U=window.LongWayStrollUI;return {day:U.progress.dayIndex,modal:U.modal||null,can:window.LongWayStroll.canEnd(U.state)}});
    const n2=await page.locator('[data-act="end"]').count();
    // control: the same Day 2 at home after noon does show End (so a missing End above is the lantern rule, not a stale line)
    await page.evaluate(()=>{const S=window.LongWayStrollUI.state,M=window.LongWayStrollUI.map;S.path=[];S.step=null;S.dir=null;S.pos={x:M.home.x,y:M.home.y};S.t=780});await page.waitForTimeout(500);
    await answerCards(page,tag,'day2-control');const nc=await page.locator('[data-act="end"]').count();
    const ok2=d2.day===1&&d2.modal===null&&d2.can===false&&n2===0&&nc===1;if(!ok2)bad++;
    rows.push(`${ok2?"PASS":"FAIL"} ${tag} day-2 after sunset away: no End (lanterns wait until home): day index ${d2.day}, card open ${d2.modal}, canEnd ${d2.can}, End buttons ${n2}; control at home 13:00: End buttons ${nc}`)}
   // walk the clock on to Day 3 (end Day 2 at home), where the race home starts and End after sunset away asks first
   await page.evaluate(()=>{const S=window.LongWayStrollUI.state,M=window.LongWayStrollUI.map;S.path=[];S.step=null;S.dir=null;S.pos={x:M.home.x,y:M.home.y};S.t=780});await page.waitForTimeout(500);
   await answerCards(page,tag,'day2-home');await page.locator('[data-act="end"]').click();await page.waitForTimeout(200);
   if(await page.locator('#lwModalRoot [data-act="endAnyway"]').count()){await page.waitForTimeout(CARD_MS);await page.locator('#lwModalRoot [data-act="endAnyway"]').click()}await page.waitForTimeout(300);
   await page.waitForTimeout(CARD_MS);await page.locator('#lwModalRoot [data-act="next"]').click();await page.waitForTimeout(300);
   for(let k=0;k<4;k++){const c3=page.locator('#lwModalRoot [data-act="inviteYes"], #lwModalRoot [data-act="closeModal"]');if(!(await c3.count()))break;await page.waitForTimeout(CARD_MS);await c3.last().click();await page.waitForTimeout(300)}
   await page.evaluate(()=>{const S=window.LongWayStrollUI.state,M=window.LongWayStrollUI.map;S.pos={x:M.home.x,y:M.home.y-3};S.t=S.ctx.sunset+10});await page.waitForTimeout(500);
   const d3=await page.evaluate(()=>window.LongWayStrollUI.progress.dayIndex);if(d3!==2){bad++;rows.push(`FAIL ${tag} could not reach Day 3 (day index ${d3})`);if(errs.length)rows.push(`FAIL ${tag} page errors: ${errs.join(" | ")}`);if(http.length)rows.push(`FAIL ${tag} HTTP: ${http.slice(0,5).join(" | ")}`);await ctx.close();continue}
   await endDiag(page,tag,'after-sunset-away');await page.locator('[data-act="end"]').click();await page.waitForTimeout(200);
   const asked=await page.locator('.lw-dialog.endq').count(),txt=asked?(await page.locator('.lw-dialog.endq').innerText()).replace(/\s+/g," "):"";
   await page.screenshot({path:path.join(out,`art-${tag}-end-away-confirm.png`)});
   await page.waitForTimeout(CARD_MS);await page.locator('#lwModalRoot [data-act="closeModal"]').click();await page.waitForTimeout(200);
   const ok=asked===1&&/lantern|灯笼/.test(txt);if(!ok)bad++;rows.push(`${ok?"PASS":"FAIL"} ${tag} day-3 end-after-sunset-away: confirm shown ${asked} "${txt.slice(0,90)}"`)}
  if(errs.length){bad++;rows.push(`FAIL ${tag} page errors: ${errs.join(" | ")}`)}
  if(http.length){bad++;rows.push(`FAIL ${tag} HTTP: ${http.slice(0,5).join(" | ")}`)}
  await ctx.close();
}
await browser.close();
console.log(rows.join("\n"));console.log(`art check: ${rows.length} rows, ${bad} failing`);process.exit(bad?1:0);
