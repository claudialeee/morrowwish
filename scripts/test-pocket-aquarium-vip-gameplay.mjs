// Pocket Aquarium VIP gameplay checks (shells and the gameplay features), with real taps on the local static copy.
// Usage: PA_ORIGIN=http://127.0.0.1:PORT node scripts/test-pocket-aquarium-vip-gameplay.mjs   (PA_ORIGIN serves src/vip-games/)
// Each feature adds its own section below between its markers. Helpers: newPage(), playDay(), feedOnce().
import {chromium} from "playwright";
const origin=(process.env.PA_ORIGIN||"http://127.0.0.1:18744").replace(/\/$/,"");
const page0=origin+"/pocket-aquarium/";
const results=[];const check=(id,ok,detail="")=>{results.push({id,ok:!!ok});console.log((ok?"PASS ":"FAIL ")+id+(detail?" — "+detail:""));};
const browser=await chromium.launch({headless:true});
const SAVEKEY="mwvip:mw:pocket-aquarium:journey-v1";
// A fresh page; save (object) is written before the game loads. Query adds to ?lang=en&pa_debug=1.
async function newPage({save=null,query="",viewport={width:1280,height:900}}={}){
 const ctx=await browser.newContext({viewport});const page=await ctx.newPage();const errors=[];page.on("pageerror",e=>errors.push(String(e)));
 await ctx.addInitScript(([k,s])=>{if(sessionStorage.getItem("seeded"))return;sessionStorage.setItem("seeded","1");if(s)localStorage.setItem(k,JSON.stringify(s));},[SAVEKEY,save]);
 await page.goto(page0+"?lang=en&pa_debug=1"+query,{waitUntil:"load"});await page.waitForTimeout(500);
 return {ctx,page,errors,peek:()=>page.evaluate(()=>window.__PA_DEBUG__.peek()),saved:()=>page.evaluate(()=>window.__PA_DEBUG__.save())};
}
// Feed the hungriest fish once with a real tap just ahead of it (picks its food first). Returns false if nobody is hungry.
async function feedOnce(page){
 const p=await page.evaluate(()=>window.__PA_DEBUG__.peek());if(!p||p.state!=="playing")return false;
 const f=p.fish.filter(f=>f.hunger>=0&&f.sulk<=0).sort((a,b)=>b.hunger-a.hunger)[0];if(!f)return false;
 if(p.choice!==f.want)await page.click(`.food[data-food="${f.want}"]`);
 const box=await page.locator("#sea").boundingBox();
 const x=Math.max(10,Math.min(p.W-10,f.x+Math.sign(f.vx||1)*20)),y=Math.max(10,f.y-25);
 await page.mouse.click(box.x+x,box.y+y);return true;
}
// Play the current run until it ends, feeding like an attentive player. Returns the final peek-less state name.
async function playDay(page,{maxMs=120000}={}){
 const t0=Date.now();
 while(Date.now()-t0<maxMs){const st=await page.evaluate(()=>window.__PA_DEBUG__.state());if(st!=="playing")return st;
  const fed=await feedOnce(page);await page.waitForTimeout(fed?260:120);}
 return "timeout";
}
try{
 // ---- foundation: shells ----
 {const {ctx,page,errors,saved}=await newPage({query:"&pa_speed=4"});
  await page.click("#start");const st=await playDay(page);
  const card=await page.textContent("#overlay").catch(()=>"");const won=Number((card.match(/\+(\d+) shells/)||[])[1]||0);const s=await saved();
  check("shells: a played day pays shells, shows them on the result card and banks them in the save",st==="result"&&won>0&&s.shells===won&&!errors.length,`state=${st} won=${won} saved=${s.shells} errors=${errors.length}`);
  await page.click("#toMap");const menu=await page.textContent("#overlay");
  check("shells: the map card shows the shells you have",menu.includes("Shells: "+won),menu.match(/Shells: \d+/)?.[0]||"none");
  await ctx.close();}
 // ---- feature: gear ----
 // ---- end feature: gear ----
 // ---- feature: feast ----
 // ---- end feature: feast ----
 // ---- feature: specials ----
 // ---- end feature: specials ----
 // ---- feature: tide ----
 // ---- end feature: tide ----
}finally{await browser.close();}
const failed=results.filter(r=>!r.ok);
console.log(results.length+" checks, "+failed.length+" failed");
if(failed.length)process.exitCode=1;
