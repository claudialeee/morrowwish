// Pocket Aquarium VIP, first play (verify HOLD 14:27Z): the Day 1 result card is the title, the stars and at most 2 body
// lines, with no term the player has not been taught yet (满额 / 留店墙 / 心意贝壳 / 鱼册 / 贝壳); the order-card terms are
// taught on the Day 2 board where they first show, and the wall line teaches itself on its first card (Day 2).
// Usage: PA_ORIGIN=http://127.0.0.1:PORT node scripts/check-pocket-aquarium-vip-day1-card.mjs   (PA_ORIGIN serves src/vip-games/)
import {chromium} from "playwright";
import fs from "node:fs";
const origin=(process.env.PA_ORIGIN||"http://127.0.0.1:18744").replace(/\/$/,"");
let fails=0;const check=(id,ok,detail="")=>{if(!ok)fails++;console.log((ok?"PASS ":"FAIL ")+id+(detail?" — "+detail:""));};
const SAVEKEY="mwvip:mw:pocket-aquarium:journey-v1",FRESH={v:1,days:{},open:0,daily:{date:"",best:0},met:[],shells:0,x:{grow:{days:[],album:[]}}};
const UNTAUGHT={zh:/满额|留店墙|心意贝壳|鱼册|贝壳/,en:/full pay|wall|album|shell/i};
const browser=await chromium.launch({headless:true});
for(const lang of ["zh","en"])for(const vp of [{width:390,height:844},{width:1280,height:900},{width:320,height:640}]){
 const tag=lang+" "+vp.width,ctx=await browser.newContext({viewport:vp}),page=await ctx.newPage(),errors=[];page.on("pageerror",e=>errors.push(String(e)));
 try{
  await ctx.addInitScript(([k,s])=>{if(sessionStorage.getItem("seeded"))return;sessionStorage.setItem("seeded","1");localStorage.setItem(k,JSON.stringify(s));},[SAVEKEY,FRESH]);
  await page.goto(origin+"/pocket-aquarium/?lang="+lang+"&pa_debug=1&pa_pace=0&pa_tut=1&pa_tale=1&pa_fresh=0&pa_idle=0&pa_freetap=0",{waitUntil:"load"});await page.waitForTimeout(500);
  page.setDefaultTimeout(5000);await page.click("#growStart");await page.waitForTimeout(300);
  const feedTo=async(i,stage)=>{for(let k=0;k<12;k++){const p=await page.evaluate(()=>window.__PA_DEBUG__.peek());if((p.fish[i].stage|0)>=stage)break;await page.evaluate(i=>{const g=window.__PA_FEAT__.growCore;g.hungry(i);g.feedFish(i);},i);await page.waitForTimeout(150);}};
  await feedTo(0,2);await page.waitForTimeout(500);await feedTo(1,2);await page.waitForTimeout(1200);if(await page.locator("#showBtn").isVisible())await page.click("#showBtn");
  await page.waitForFunction(()=>window.__PA_DEBUG__.state()==="result",null,{timeout:20000});await page.waitForTimeout(1300);
  const c=await page.evaluate(()=>{const card=document.querySelector("#overlay .g-result");if(!card)return null;let n=0;const text=[];
   for(const e of card.children){if(e.matches(".kicker,h2,.stars,.actions")||e.offsetParent===null||!e.textContent.trim())continue;
    const r=document.createRange();r.selectNodeContents(e);n+=new Set([...r.getClientRects()].filter(b=>b.width>1).map(b=>Math.round(b.top))).size;text.push(e.textContent.trim());}
   return {n,text,title:card.querySelector("h2")?.textContent||"",stars:card.querySelector(".stars")?.textContent||""};});
  check(`Day 1 card (${tag}): title and stars shown`,!!c&&!!c.title&&/3/.test(c.stars),JSON.stringify(c&&{t:c.title,s:c.stars}));
  check(`Day 1 card (${tag}): at most 2 body lines`,!!c&&c.n>=1&&c.n<=2,c?c.n+" lines: "+c.text.join(" | "):"no card");
  check(`Day 1 card (${tag}): no untaught term (full pay, wall, heart shell, album, shells)`,!!c&&!UNTAUGHT[lang].test(c.text.join(" ")),c?c.text.join(" | "):"");
  // Next: the two story cards, then the Day 2 map with its live board: full pay is named first inside the teaching line.
  for(let k=0;k<3&&!await page.locator("#overlay .g-board:not(.grey)").count();k++){await page.waitForTimeout(350);await page.click("#growNext");await page.waitForTimeout(450);}
  const m=await page.evaluate(()=>{const o=document.querySelector("#overlay .g-board:not(.grey)"),teach=o&&o.querySelector(".g-board-teach");return {t:o?o.innerText.replace(/\s+/g," "):"",teach:teach?teach.textContent:"",board:!!o};});
  const tIdx=m.teach?m.t.indexOf(m.teach.replace(/\s+/g," ")):-1,fp=m.t.search(lang==="zh"?/满额/:/full pay/i),sh=m.t.search(lang==="zh"?/贝壳/:/shell/i);
  check(`Day 2 board (${tag}): full pay and shells are taught in the line above the cards, before either shows`,m.board&&tIdx>=0&&fp>=tIdx&&sh>=tIdx&&(lang==="zh"?/贝壳/.test(m.teach)&&/满额/.test(m.teach):/shells/.test(m.teach)&&/full pay/.test(m.teach)),JSON.stringify({teach:m.teach,fp,sh,tIdx}));
  check(`no page errors (${tag})`,!errors.length,errors.join(" | "));
 }catch(e){check(`run (${tag})`,false,String(e).slice(0,200));}finally{await ctx.close();}
}
// The wall's first card (Day 2, played on screen at 390) says what the wall is.
for(const lang of ["zh","en"]){const ctx=await browser.newContext({viewport:{width:390,height:844}}),page=await ctx.newPage(),errors=[];page.on("pageerror",e=>errors.push(String(e)));
 try{const sv={...FRESH,x:{grow:{days:[1],album:[]}}};
  await ctx.addInitScript(([k,s])=>{if(sessionStorage.getItem("seeded"))return;sessionStorage.setItem("seeded","1");localStorage.setItem(k,JSON.stringify(s));},[SAVEKEY,sv]);
  await page.goto(origin+"/pocket-aquarium/?lang="+lang+"&pa_debug=1&pa_pace=0&pa_tut=0&pa_tale=0&pa_fresh=0&pa_idle=0&pa_freetap=0",{waitUntil:"load"});await page.waitForTimeout(500);page.setDefaultTimeout(5000);
  await page.click("#overlay .g-card[data-card='0']");await page.click("#growStart");await page.waitForTimeout(400);
  const GD=(fn,...a)=>page.evaluate(([fn,a])=>window.__PA_FEAT__.growDays[fn](...a),[fn,a]);
  const roles=await GD("roles");for(const [i,r] of roles.entries())if(r.kind==="need")await GD("setStage",i,r.target);await page.waitForTimeout(400);
  await page.click("#showBtn");await page.waitForFunction(()=>window.__PA_DEBUG__.state()==="result",null,{timeout:8000});await page.waitForTimeout(900);
  const w=await page.locator("#overlay .g-wall-line").textContent().catch(()=>"");
  check(`Day 2 card (${lang} 390): the wall's first show says what it is`,lang==="zh"?/每过一天，客人留下一枚心意贝壳/.test(w):/each day you pass, a visitor leaves a shell/.test(w),w);
  check(`no page errors (Day 2 card ${lang})`,!errors.length,errors.join(" | "));
 }catch(e){check(`run (Day 2 card ${lang})`,false,String(e).slice(0,200));}finally{await ctx.close();}}
await browser.close();
// Day 3 uses the short wall line (source check, both languages).
const src=fs.readFileSync(new URL("../src/vip-games/pocket-aquarium/game.js",import.meta.url),"utf8");
check("wall line teaches itself on Day 2 (gWallTeach, both languages)",/gWallUi\(r\.wall,r\.index===1\)/.test(src)&&(src.match(/gWallTeach:'/g)||[]).length===2);
console.log(fails?fails+" FAILED":"all passed");process.exit(fails?1:0);
