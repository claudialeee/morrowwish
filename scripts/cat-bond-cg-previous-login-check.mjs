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

const result={readOnly:true,authenticated:false,draftVerified:false};let browser;
try{browser=await chromium.launch({channel:'chrome',headless:true});const page=await browser.newPage();result.authenticated=await authenticated(page);if(!result.authenticated)throw Error('Original login routine returned false');await page.goto(ROOT+'/games/'+id,{waitUntil:'domcontentloaded',timeout:35000});for(let i=0;i<8;i++){await sleep(2500);const t=await body(page);if(/Cat Bond/i.test(t)&&/Finalize submission|Cover images|Upload your game|Game name|QA Results/i.test(t)){result.draftVerified=true;break}if(/verify your account|captcha|account locked|too many attempts/i.test(t))throw Error('Human verification required');}result.path=new URL(page.url()).pathname;result.status=result.draftVerified?'verified-existing-draft':'draft-not-confirmed';}catch(e){result.status='blocked';result.reason=String(e.message).slice(0,250)}finally{await browser?.close().catch(()=>{});fs.mkdirSync('.check/crazygames',{recursive:true});fs.writeFileSync('.check/crazygames/previous-login-check.json',JSON.stringify(result,null,2));console.log(JSON.stringify(result));}
