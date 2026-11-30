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


const report={draftId:id,authenticated:false,existingDraft:false,reviewSubmitted:false,stages:[]};
let browser;
const safe=t=>String(t||'').replace(/\S+@\S+/g,'[email]').replace(/https?:\/\/\S+/g,'[url]').slice(0,1600);
async function record(p,name){const t=await body(p);report.stages.push({name,path:new URL(p.url()).pathname,body:safe(t),buttons:(await p.locator('button:visible').allTextContents()).map(x=>safe(x)).slice(0,20),fileInputs:await p.locator('input[type=file]').count()});return t}
try{
 browser=await chromium.launch({channel:'chrome',headless:true});
 const ctx=await browser.newContext();const page=await ctx.newPage();
 if(!await authenticated(page))throw Error('Original login failed');
 await page.goto(ROOT+'/games',{waitUntil:'domcontentloaded',timeout:35000});
 const row=page.getByText('Cat Bond',{exact:true}).first();await row.waitFor({timeout:30000});
 const dash=await record(page,'dashboard');
 if(!/Morrow Wish/.test(dash))throw Error('Unexpected account');
 report.authenticated=true;await row.click();await sleep(1800);
 if(new URL(page.url()).pathname!='/games/'+id)throw Error('Incorrect existing draft ID');
 report.existingDraft=true;let t=await record(page,'existing-draft');
 if(/Cover images/.test(t)){report.status='details-ready';}
 else if(/Upload your game/.test(t)){
   // Do not change existing fields, save-progress answer, QA answers, or click final submit.
   const values=await page.locator('input:visible').evaluateAll(ns=>ns.map(e=>({type:e.type,value:e.type==='password'?'':e.value,checked:e.type==='radio'||e.type==='checkbox'?e.checked:undefined,placeholder:e.placeholder})));
   report.fields={titlePresent:values.some(e=>e.value==='Cat Bond'),iframePresent:values.some(e=>/^https:\/\/morrowwish\.vercel\.app\/cat-bond\//.test(e.value)),selectedSave:values.some(e=>e.type==='radio'&&e.checked)};
   const next=page.getByRole('button',{name:/^Continue$|^Go to QA$|^Preview$/}).first();
   if(!report.fields.titlePresent||!report.fields.iframePresent||!report.fields.selectedSave)throw Error('Existing build fields require review; no changes made');
   if(!await next.count()||!await next.isEnabled())throw Error('Existing draft Continue not enabled');
   await next.click();await sleep(3000);
   for(const p of ctx.pages())await record(p,'after-continue');
   if(report.stages.some(x=>x.fileInputs===5&&/Cover images/.test(x.body)))report.status='details-ready';
   else report.status='resumed-existing-preview-or-qa';
 }else report.status='existing-draft-other-stage';
}catch(e){report.status='blocked';report.reason=safe(e.message)}
finally{await browser?.close().catch(()=>{});fs.mkdirSync('.check/crazygames',{recursive:true});fs.writeFileSync('.check/crazygames/current-resume.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));}
