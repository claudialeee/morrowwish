// Side-by-side screenshots of public Flip Dash and VIP Flip Dash at the same game time, for the original-art audit.
// Both pages run on Playwright's fake clock from the same start date (same daily seed), so the backdrop (gradient,
// stars, glow, rails and dashes) is at the same phase in both shots. The test page replaces finish() with a no-op so a
// collision does not end the run and every sector can be photographed; nothing else in the game is touched.
// Env: SHOT_ORIGIN (default http://127.0.0.1:8796), MW_VIP_DEV_CODE or VIP_LOCAL_CODE (never printed),
//      SHOT_OUT (default test-results/flip-dash-art), SHOT_VIEWS=desktop,390,320  SHOT_LANGS=en,zh
//      SHOT_BEFORE_ORIGIN (optional): a second local build (e.g. of origin/main) whose VIP page is shown as "before".
import fs from 'node:fs';
import path from 'node:path';
import {chromium} from 'playwright';

const origin=(process.env.SHOT_ORIGIN||'http://127.0.0.1:8796').replace(/\/$/,''),before=(process.env.SHOT_BEFORE_ORIGIN||'').replace(/\/$/,'');
for(const o of [origin,before].filter(Boolean)){const u=new URL(o);if(u.protocol!=='https:'&&!['127.0.0.1','localhost','[::1]'].includes(u.hostname))throw Error('SHOT_ORIGIN / SHOT_BEFORE_ORIGIN must be https or loopback: the VIP code is sent to it');}
const out=process.env.SHOT_OUT||'test-results/flip-dash-art';fs.mkdirSync(out,{recursive:true});
const list=(v,d)=>(v||d).split(',').filter(Boolean);
const views=list(process.env.SHOT_VIEWS,'desktop,390,320'),langs=list(process.env.SHOT_LANGS,'en,zh');
const VIEWS={desktop:{viewport:{width:1280,height:860}},'390':{viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2},
 '320':{viewport:{width:320,height:640},isMobile:true,hasTouch:true,deviceScaleFactor:2}};
const TIMES=[2,22,42,62,82];// mid-sector 1..5 in the VIP game (20 s sectors)
const START=new Date('2026-12-21T02:00:00Z');

async function vipCookie(origin){
 const code=process.env.MW_VIP_DEV_CODE||process.env.VIP_LOCAL_CODE;if(!code)throw Error('MW_VIP_DEV_CODE or VIP_LOCAL_CODE is required');
 const r=await fetch(origin+'/vip/auth',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({code})});
 if(!r.ok)throw Error('VIP login failed: HTTP '+r.status);
 const [name,...v]=(r.headers.getSetCookie?.()[0]||'').split(';')[0].split('=');
 if(name!=='mw_vip')throw Error('VIP login returned no session cookie');
 const u=new URL(origin);return {name,value:v.join('='),domain:u.hostname,path:'/vip/',httpOnly:true,secure:u.protocol==='https:',sameSite:'Lax'};
}
const browser=await chromium.launch();const cookies={[origin]:await vipCookie(origin)};if(before)cookies[before]=await vipCookie(before);const report=[],written=[];
async function run(view,lang,mode){
 const ctx=await browser.newContext({...VIEWS[view],locale:lang==='zh'?'zh-CN':'en-US'});
 const base=mode==='vip-before'?before:origin,vipMode=mode.startsWith('vip');
 if(vipMode)await ctx.addCookies([cookies[base]]);
 const page=await ctx.newPage();const errors=[];page.on('pageerror',e=>errors.push(String(e)));
 await page.clock.install({time:START});
 const url=(vipMode?base+'/vip/content/flip-dash/':base+'/flip-dash/')+'?lang='+lang;
 await page.goto(url,{waitUntil:'load'});await page.clock.runFor(1500);
 // The VIP page must really be the VIP game (it exposes __flipDash); the public page must not.
 const isVip=await page.evaluate(()=>!!window.__flipDash);if(isVip!==vipMode)throw Error(view+'-'+lang+'-'+mode+': expected '+(vipMode?'the VIP':'the public')+' game at '+url);
 const tag=view+'-'+lang+'-'+mode,files={};
 await page.screenshot({path:path.join(out,tag+'-start.png')});files.start=tag+'-start.png';
 if(mode==='public-fs'){await page.locator('.mw-mini-fullscreen-button').click();await page.clock.runFor(500);}
 await page.evaluate(()=>{window.finish=()=>{};});
 const play=page.locator('#play-btn');if(VIEWS[view].hasTouch)await play.tap();else await play.click();
 let t=0;
 for(const T of TIMES){await page.clock.runFor(Math.round((T-t)*1000));t=T;
  const f=tag+'-t'+T+'.png';await page.locator('#game').screenshot({path:path.join(out,f)});files['t'+T]=f;
  if(T===2||T===42){const p=tag+'-t'+T+'-page.png';await page.screenshot({path:path.join(out,p)});files['t'+T+'page']=p;}}
 const canvas=await page.evaluate(()=>{const c=document.getElementById('game');return {w:c.width,h:c.height,portrait:typeof portrait!=='undefined'&&portrait};});
 report.push({tag,url:(mode==='vip-before'?'[before] ':'')+url.replace(base,''),canvas,errors,files});await ctx.close();return files;
}
const b64=f=>'data:image/png;base64,'+fs.readFileSync(path.join(out,f)).toString('base64');
// One row of labelled images (public, VIP before, VIP after ...), all taken at the same game time.
async function composite(name,title,panels){
 const html='<!doctype html><meta charset=utf-8><style>body{margin:0;background:#15121f;color:#eee;font:15px system-ui,sans-serif}h1{font-size:17px;margin:10px 14px}'+
  '.row{display:flex;gap:14px;padding:0 14px 14px;align-items:flex-start}figure{margin:0;flex:1}figcaption{padding:4px 0}img{width:100%;display:block;border:1px solid #555}</style>'+
  '<h1>'+title+'</h1><div class=row>'+panels.map(([f,l])=>'<figure><figcaption>'+l+'</figcaption><img src="'+b64(f)+'"></figure>').join('')+'</div>';
 const p=await browser.newPage({viewport:{width:panels.length>2?1900:1300,height:400}});await p.setContent(html);await p.waitForLoadState('load');
 await p.screenshot({path:path.join(out,name),fullPage:true});await p.close();written.push(name);
}
for(const view of views)for(const lang of langs){
 const pub=await run(view,lang,'public'),vip=await run(view,lang,'vip'),old=before?await run(view,lang,'vip-before'):null;
 const pfs=view==='desktop'?null:await run(view,lang,'public-fs');
 const ref=pfs||pub,refLabel=pfs?'Public /flip-dash/ (fullscreen: its upright 540x960 course)':'Public /flip-dash/';
 for(const T of TIMES){const sec=' (sector '+(Math.floor(T/20)+1)+')';
  await composite('compare-'+view+'-'+lang+'-t'+T+'.png','Flip Dash '+view+' '+lang+' at t='+T+'s: '+(old?'public vs VIP before vs VIP after':'public vs VIP')+' (same clock, same daily seed)',
   [[ref['t'+T],refLabel],...(old?[[old['t'+T],'VIP before (origin/main)'+sec]]:[]),[vip['t'+T],(old?'VIP after (this branch)':'VIP /vip/content/flip-dash/')+sec]]);}
 if(old)for(const T of [2,42])await composite('page-'+view+'-'+lang+'-t'+T+'.png','Flip Dash page '+view+' '+lang+' at t='+T+'s: VIP before vs after',
  [[old['t'+T+'page'],'VIP before (origin/main)'],[vip['t'+T+'page'],'VIP after (this branch)']]);
}
fs.writeFileSync(path.join(out,'shots.json'),JSON.stringify(report,null,1));
await browser.close();
const bad=report.filter(r=>r.errors.length);
const shots=report.flatMap(r=>Object.values(r.files));
console.log('Shots: '+report.length+' runs, '+shots.length+' page/canvas PNGs and '+written.length+' comparison PNGs written to '+out);
for(const r of report)console.log(r.tag.padEnd(22),r.url.padEnd(30),'canvas '+r.canvas.w+'x'+r.canvas.h+(r.canvas.portrait?' portrait':''),r.errors.length?'ERRORS '+r.errors.join(' | '):'no page errors');
if(bad.length)process.exit(1);
