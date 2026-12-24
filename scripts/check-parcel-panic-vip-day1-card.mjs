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
for(const lang of ["zh","en"])for(const vp of [{width:390,height:844,touch:true},{width:1280,height:900,touch:false},{width:320,height:640,touch:true}]){
 const tag=lang+" "+vp.width;const ctx=await browser.newContext({viewport:{width:vp.width,height:vp.height},hasTouch:vp.touch,isMobile:vp.touch});
 const page=await ctx.newPage();const errors=[];page.on("pageerror",e=>errors.push(String(e)));
 try{
  await page.goto(origin+"/parcel-panic/?lang="+lang,{waitUntil:"load"});await page.waitForTimeout(800);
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
  // Next Day starts day 2 at once: the HUD (canvas text drawn through window.txt) names the medal for the first time, and
  // that first show must say what it is (score to a line for the Rush medal).
  await page.evaluate(()=>{const o=window.txt;window.__drawn=[];window.txt=function(x,y,str,...r){const v=String(str);if(/奖章|medal/i.test(v)&&window.__drawn.length<400)window.__drawn.push(v);return o.call(this,x,y,str,...r);};});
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
  await page.evaluate(()=>{const o=window.txt;window.__drawn=[];window.txt=function(x,y,str,...r){const v=String(str);if(/奖章|medal/i.test(v)&&window.__drawn.length<400)window.__drawn.push(v);return o.call(this,x,y,str,...r);};});
  await page.locator(".pp-track-maps button:visible").filter({hasText:/第 2 天|DAY 2/i}).first().click({timeout:8000});
  for(let i=0;i<6;i++){await page.keyboard.press(String(1+(i%2)));await page.waitForTimeout(500);}
  const d2=await page.evaluate(()=>window.__drawn||[]);
  check(`day 2 from the day list (${tag}): the medal's first show says what it is`,d2.length>0&&/冲刺奖章：得分到|Rush medal: score|RUSH MEDAL: SCORE/.test(d2[0]),JSON.stringify(d2.slice(0,2)));
  check(`no page errors (${tag})`,!errors.length,errors.join(" | "));
 }catch(e){check(`run (${tag})`,false,String(e).slice(0,200));}finally{await ctx.close();}
}
await browser.close();
// One word per thing (review F2/F3): the zh copy names the medal 冲刺奖章 only, and a forgiven box 不算退货 (no 奖章线 / 已转回).
{const fs=await import("node:fs"),dir=new URL("../src/vip-games/parcel-panic/_shared/",import.meta.url);
 const hits=fs.readdirSync(dir).filter(f=>/\.js$/.test(f)).filter(f=>/奖章线|已转回/.test(fs.readFileSync(new URL(f,dir),"utf8")));
 check("zh copy: no 奖章线 or 已转回 in the Parcel VIP scripts",!hits.length,hits.join(","));}
console.log(fails?fails+" FAILED":"all passed");process.exit(fails?1:0);
