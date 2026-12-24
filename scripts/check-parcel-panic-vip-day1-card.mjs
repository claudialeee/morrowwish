// Parcel Panic VIP, first play (verify HOLD 14:20Z): the day-1 result card is the kicker, the title with its stars and at
// most 2 body lines (the star line and the next-yard caption), with no term the player has not been taught yet
// (奖章线 / 冲刺奖章 / 已转回 / 提前放 / 加急); the medal's first show (the day-2 HUD) says what it is.
// Usage: PP_ORIGIN=http://127.0.0.1:PORT node scripts/check-parcel-panic-vip-day1-card.mjs
//   PP_ORIGIN serves src/vip-games/ statically (/parcel-panic/ is the VIP page). Plays day 1 with real key presses.
import {chromium} from "playwright";
const origin=(process.env.PP_ORIGIN||"http://127.0.0.1:18758").replace(/\/$/,"");
let fails=0;const check=(id,ok,detail="")=>{if(!ok)fails++;console.log((ok?"PASS ":"FAIL ")+id+(detail?" — "+detail:""));};
const UNTAUGHT={zh:/奖章|冲刺|已转回|提前放|加急/,en:/medal|rush|sent round|next now|express/i};
// Rendered line boxes of the visible body text under the title: the card text, the meta line and the next-yard caption.
const bodyLines=page=>page.evaluate(()=>{const els=["#overlay-desc","#lab-meta","#pp-next-yard figcaption"].map(s=>document.querySelector(s)).filter(e=>e&&e.offsetParent!==null&&e.textContent.trim());
 let n=0;const text=[];for(const e of els){const r=document.createRange();r.selectNodeContents(e);const tops=new Set([...r.getClientRects()].filter(b=>b.width>1).map(b=>Math.round(b.top)));n+=tops.size;text.push(e.textContent.trim());}
 return {n,text};});
const browser=await chromium.launch({headless:true});
// Review round 2: a friend-challenge link (?beat=) still shows its result on the day-1 card (N2), the day-2 HUD line that
// teaches the medal stays at full size with a 3-digit score on phones (N3), and the English day-2 card says "not a return"
// for a forgiven box, as the in-play toast does (N1).
const patchTxt=page=>page.evaluate(()=>{const o=window.txt;window.__drawn=[];window.__sized=[];window.txt=function(x,y,str,size,...r){const v=String(str);if(/奖章|medal/i.test(v)){if(window.__drawn.length<400)window.__drawn.push(v);if(window.__sized.length<4000)window.__sized.push([v,+size]);}return o.call(this,x,y,str,size,...r);};});
const combos=[];for(const lang of ["zh","en"]){for(const vp of [{width:390,height:844,touch:true},{width:1280,height:900,touch:false},{width:320,height:640,touch:true}])combos.push({lang,vp});combos.push({lang,vp:{width:390,height:844,touch:true},beat:true});}
for(const {lang,vp,beat} of combos){
 const tag=lang+" "+vp.width+(beat?" beat":"");const ctx=await browser.newContext({viewport:{width:vp.width,height:vp.height},hasTouch:vp.touch,isMobile:vp.touch});
 const page=await ctx.newPage();const errors=[];page.on("pageerror",e=>errors.push(String(e)));
 try{
  await page.goto(origin+"/parcel-panic/?lang="+lang+(beat?"&beat=1":""),{waitUntil:"load"});await page.waitForTimeout(800);
  const start=page.locator("button:visible").filter({hasText:/开始第 1 天|START DAY 1|Start day 1/i}).first();
  await start.click({timeout:15000});
  const end=Date.now()+150000;let k=0;
  while(Date.now()<end&&!await page.locator("#overlay-desc").isVisible().catch(()=>false)){await page.keyboard.press(String(1+(k++%2)));await page.waitForTimeout(600);}
  await page.waitForTimeout(900);
  const kicker=(await page.locator("#overlay-kicker").textContent()||"").trim(),title=(await page.locator("#overlay-title").textContent()||"").trim();
  const b=await bodyLines(page),all=b.text.join(" | ");
  check(`day-1 card (${tag}): passed, title has the stars`,/第 1 天 · 通过|DAY 1 · PASSED/i.test(kicker)&&/★|☆/.test(title),kicker+" / "+title);
  check(`day-1 card (${tag}): at most 2 body lines`,b.n>=1&&b.n<=2,b.n+" lines: "+all);
  check(`day-1 card (${tag}): no untaught term (medal, rush, sent round, drop early, express)`,!UNTAUGHT[lang].test(all+" "+title),all);
  if(beat){check(`day-1 card (${tag}): the friend challenge result shows`,/挑战成功|FRIEND BEATEN/.test(all),all);check(`no page errors (${tag})`,!errors.length,errors.join(" | "));continue;}
  // Next Day starts day 2 at once: the HUD (canvas text drawn through window.txt) names the medal for the first time, and
  // that first show must say what it is (score to a line for the Rush medal).
  await patchTxt(page);
  await page.locator("button:visible").filter({hasText:/^\s*(下一天|NEXT DAY)\s*→?\s*$/i}).first().click({timeout:8000});
  for(let i=0;i<8;i++){await page.keyboard.press(String(1+(i%2)));await page.waitForTimeout(500);}
  const drawn=await page.evaluate(()=>window.__drawn||[]);
  check(`day 2 (${tag}): the medal's first show on screen says what it is`,drawn.length>0&&/冲刺奖章：得分到|Rush medal: score|RUSH MEDAL: SCORE/.test(drawn[0]),JSON.stringify(drawn.slice(0,3)));
  // After a reload the ready card (day 1 selected, day list shown) names the medal nowhere unless with what it is; a day-2
  // start from the day list then teaches it in the HUD, like Next Day.
  await page.goto(origin+"/parcel-panic/?lang="+lang,{waitUntil:"load"});await page.waitForTimeout(800);
  const card=(await page.evaluate(()=>document.getElementById("overlay")?.innerText||"")).replace(/\s+/g," ");
  const first=card.search(/奖章|medal/i),teach=card.search(/拿冲刺奖章|for the Rush medal/i);
  check(`ready card after day 1 (${tag}): no medal named before it is taught`,first<0||teach>=0&&teach<=first+12,JSON.stringify(card.slice(0,300)));
  await patchTxt(page);
  await page.locator(".pp-track-maps button:visible").filter({hasText:/第 2 天|DAY 2/i}).first().click({timeout:8000});
  for(let i=0;i<6;i++){await page.keyboard.press(String(1+(i%2)));await page.waitForTimeout(500);}
  const d2=await page.evaluate(()=>window.__drawn||[]);
  check(`day 2 from the day list (${tag}): the medal's first show says what it is`,d2.length>0&&/冲刺奖章：得分到|Rush medal: score|RUSH MEDAL: SCORE/.test(d2[0]),JSON.stringify(d2.slice(0,2)));
  if(vp.touch){
   // Play day 2 to its card: every HUD teach line with a 3-digit score is drawn at 21 canvas px or more (12 CSS px).
   const end2=Date.now()+150000;let k2=0;
   while(Date.now()<end2&&!await page.locator("#overlay-desc").isVisible().catch(()=>false)){await page.keyboard.press(String(1+(k2++%2)));await page.waitForTimeout(500);}
   await page.waitForTimeout(900);
   const sized=await page.evaluate(()=>window.__sized||[]),hud=sized.filter(([v])=>/(得分|Score) \d/.test(v)&&/冲刺奖章：得分到|Rush medal: score/.test(v)),small=hud.filter(([,z])=>!(z>=21));
   const top=Math.max(0,...hud.map(([v])=>+(v.match(/(?:得分|Score) (\d+)/)||[0,0])[1]));
   check(`day 2 HUD (${tag}): every medal teach line on the HUD is drawn at 21 canvas px (12 CSS px) or more`,hud.length>0&&!small.length,hud.length+" lines, top score "+top+", small: "+JSON.stringify((small[0]||hud[hud.length-1]||[]).slice(0,2)));
   // The play above may not reach a 3-digit score, so the widest case is measured too: at 320 (22 canvas px) a score of
   // 999 still fits the 456 px HUD line, in the short form the board falls back to (review round 2 N3).
   const fits=await page.evaluate(lang=>{const c=document.createElement("canvas").getContext("2d");c.font="800 22px system-ui,Segoe UI,sans-serif";
    const l2d=lang==="zh"?"已送达 16/16·得分 999·冲刺奖章：得分到 900":"Sent 16/16·Score 999·Rush medal: score 900",l2e=lang==="zh"?"得分 999 · 冲刺奖章：得分到 900":"Score 999 · Rush medal: score 900";
    return {d:Math.round(c.measureText(l2d).width),e:Math.round(c.measureText(l2e).width)};},lang);
   check(`day 2 HUD (${tag}): with a score of 999 the medal teach line fits 456 px at 22 px`,fits.d<=456||fits.e<=456,JSON.stringify(fits));
   if(vp.width===390){const c2=(await page.evaluate(()=>[document.getElementById("overlay-desc")?.textContent,document.getElementById("lab-meta")?.textContent].join(" | ")))||"";
    check(`day-2 card (${tag}): never "sent round" / 已转回`,!/sent round|已转回/.test(c2),c2.slice(0,200));
    // The same card with 2 wrong trucks, both forgiven (day 2 forgives its first 6): the page's own resultText.
    const c3=await page.evaluate(lang=>{const r=window.mwTrackResult;if(!r)return "";window.mwTrackResult={...r,wrong:2,forgiven:2};
     try{const o=window.MWParcelTrack.resultText(lang);return o?[o.title,o.desc].join(" | "):"";}finally{window.mwTrackResult=r;}},lang);
    check(`day-2 card with 2 forgiven boxes (${tag}): they are "not returns" / 不算退货, never "sent round" / 已转回`,/2 not returns|其中 2 件不算退货/.test(c3)&&!/sent round|已转回/.test(c3),c3.slice(0,240));}
  }
  check(`no page errors (${tag})`,!errors.length,errors.join(" | "));
 }catch(e){check(`run (${tag})`,false,String(e).slice(0,200));}finally{await ctx.close();}
}
await browser.close();
// One word per thing (review F2/F3): the zh copy names the medal 冲刺奖章 only, and a forgiven box 不算退货 (no 奖章线 / 已转回).
{const fs=await import("node:fs"),dir=new URL("../src/vip-games/parcel-panic/_shared/",import.meta.url);
 const hits=fs.readdirSync(dir).filter(f=>/\.js$/.test(f)).filter(f=>/奖章线|已转回/.test(fs.readFileSync(new URL(f,dir),"utf8")));
 check("zh copy: no 奖章线 or 已转回 in the Parcel VIP scripts",!hits.length,hits.join(","));
 const en=fs.readdirSync(dir).filter(f=>/\.js$/.test(f)).filter(f=>/"[^"\n]*sent round[^"\n]*"/.test(fs.readFileSync(new URL(f,dir),"utf8")));
 check("en copy: no \"sent round\" string in the Parcel VIP scripts (a forgiven box is \"not a return\")",!en.length,en.join(","));}
console.log(fails?fails+" FAILED":"all passed");process.exit(fails?1:0);
