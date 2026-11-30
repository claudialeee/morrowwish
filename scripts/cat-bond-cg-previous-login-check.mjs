import fs from 'node:fs';
import {chromium} from 'playwright';
const ROOT='https://developer.crazygames.com',id='cda65c21-75f7-4ce5-b717-62b425097981';
const email=process.env.CRAZYGAMES_STUDIO_EMAIL||'',password=process.env.CRAZYGAMES_STUDIO_PASSWORD||'';
const sleep=n=>new Promise(r=>setTimeout(r,n));async function body(p){return p.locator('body').innerText().catch(()=>'')}
async function authenticated(page){
 if(!email||!password)throw Error('Morrow Wish CrazyGames studio password secret unavailable');
 for(let attempt=0;attempt<2;attempt++){
  await page.goto(ROOT+'/login',{waitUntil:'domcontentloaded',timeout:35000});
  await page.locator('input[type=password]').first().waitFor({state:'visible',timeout:14000}).catch(()=>{});
  const em=page.locator('input[placeholder*="@"],input[type=email],input[type=text]').first();
  const pw=page.locator('input[type=password]').first();
  if(!await em.isVisible().catch(()=>false)||!await pw.isVisible().catch(()=>false))continue;
  await em.fill(email);await pw.fill(password);
  const sign=page.getByRole('button',{name:/^log ?in$/i}).first();
  await sign.click({timeout:7000}).catch(()=>{});
  await page.waitForURL(u=>!u.pathname.endsWith('/login'),{timeout:15000}).catch(()=>{});
  await sleep(1200);
  if(!page.url().endsWith('/login')){
    await page.goto(ROOT+'/games',{waitUntil:'domcontentloaded',timeout:32000});
    await page.getByText('My Games',{exact:true}).first().waitFor({timeout:12000}).catch(()=>{});
    await sleep(1000);
    if(!new URL(page.url()).pathname.endsWith('/login'))return true;
  }
  const txt=(await body(page)).toLowerCase();
  if(/captcha|account locked|too many attempts|verify your account/.test(txt))throw Error('CrazyGames login requires human verification');
 }
 return false;
}

fs.mkdirSync('.check/crazygames',{recursive:true});
const result={readOnly:true,authenticated:false,draftVerified:false,checks:[],reviewSubmitted:false};let browser;
const redact=t=>String(t||'').replace(/\S+@\S+/g,'[email]').replace(/https?:\/\/\S+/g,'[url]').slice(0,1200);
async function check(page,label){const t=await body(page);const rec={label,path:new URL(page.url()).pathname,body:redact(t),buttons:(await page.locator('button:visible').allTextContents()).map(x=>redact(x)).slice(0,25),catBond:await page.getByText('Cat Bond',{exact:true}).count(),fileInputs:await page.locator('input[type=file]').count()};result.checks.push(rec);return t;}
try{
 browser=await chromium.launch({channel:'chrome',headless:true});
 const ctx=await browser.newContext(),page=await ctx.newPage();
 result.portalResponses=[];page.on('response',r=>{try{const u=new URL(r.url());if(u.hostname.endsWith('crazygames.com')&&r.status()>=400)result.portalResponses.push({host:u.hostname,path:u.pathname,status:r.status()})}catch{}});
 page.on('requestfailed',r=>{try{const u=new URL(r.url());if(u.hostname.endsWith('crazygames.com'))result.portalResponses.push({host:u.hostname,path:u.pathname,error:r.failure()?.errorText})}catch{}});
 result.authRoutine=await authenticated(page);if(!result.authRoutine)throw Error('Original login routine returned false');
 await page.goto(ROOT+'/games',{waitUntil:'domcontentloaded',timeout:35000});
 for(let i=0;i<4;i++){await sleep(2500);const t=await check(page,'dashboard-'+i);if(/Cat Bond/i.test(t)){result.authenticated=true;break}if(/captcha|account locked|verify your account|too many attempts/i.test(t))throw Error('Human verification required');}
 if(result.authenticated){const row=page.getByText('Cat Bond',{exact:true}).first();if(await row.count()){await row.click({timeout:7000}).catch(()=>{});await sleep(1700);await check(page,'existing-row-navigation');}}
 for(let i=0;i<4;i++){
  await page.goto(ROOT+'/games/'+id,{waitUntil:'domcontentloaded',timeout:35000});await sleep(3000);
  const t=await check(page,'direct-draft-'+i);
  if(/Cat Bond/i.test(t)&&/Finalize submission|Cover images|Upload your game|Game name|QA Results/i.test(t)){result.draftVerified=true;result.authenticated=true;break}
 }
 if(!result.draftVerified){
  await page.goto(ROOT+'/qa-continue/'+id,{waitUntil:'domcontentloaded',timeout:35000});await sleep(3500);const t=await check(page,'direct-existing-details');if(/Cover images/i.test(t)&&/Cat Bond/i.test(t)){result.draftVerified=true;result.authenticated=true;}
 }
 result.status=result.draftVerified?'verified-existing-draft':'draft-not-confirmed';result.path=new URL(page.url()).pathname;
 await page.screenshot({path:'.check/crazygames/previous-login-screen.png'}).catch(()=>{});
}catch(e){result.status='blocked';result.reason=redact(e.message)}finally{await browser?.close().catch(()=>{});fs.mkdirSync('.check/crazygames',{recursive:true});fs.writeFileSync('.check/crazygames/previous-login-check.json',JSON.stringify(result,null,2));console.log(JSON.stringify(result));}
if(!result.draftVerified)process.exitCode=1;