import fs from 'node:fs';
import {chromium} from 'playwright';
const ROOT='https://developer.crazygames.com',id='cda65c21-75f7-4ce5-b717-62b425097981';
const out='.check/crazygames/current-draft-inspection.json';
const report={checkedAt:new Date().toISOString(),draftId:id,readOnly:true,authenticated:false,verifiedDraft:false,reviewSubmitted:false};
let browser;
try{
 const email=process.env.CRAZYGAMES_STUDIO_EMAIL,password=process.env.CRAZYGAMES_STUDIO_PASSWORD;
 if(!email||!password)throw Error('Configured credentials unavailable');
 browser=await chromium.launch({channel:'chrome',headless:true});
 const page=await browser.newPage();
 await page.goto(ROOT+'/login',{waitUntil:'domcontentloaded',timeout:35000});
 await page.locator('input[type=password]').first().waitFor({timeout:12000});
 await page.locator('input[type=email],input[placeholder*="@"],input[type=text]').first().fill(email);
 await page.locator('input[type=password]').first().fill(password);
 await page.getByRole('button',{name:/^log ?in$/i}).first().click();
 await page.waitForURL(u=>!u.pathname.startsWith('/login'),{timeout:20000});
 report.authenticated=true;
 await page.goto(ROOT+'/games/'+id,{waitUntil:'domcontentloaded',timeout:35000});
 await page.waitForTimeout(2200);
 const t=await page.locator('body').innerText();
 report.path=new URL(page.url()).pathname;
 report.verifiedDraft=report.path.includes(id)&&/Cat Bond/i.test(t)&&/draft|upload|qa|game details|continue|finalize/i.test(t);
 report.status=report.verifiedDraft?'existing-draft-confirmed':'draft-not-verified';
 report.controls=(await page.locator('button:visible').allTextContents()).map(x=>x.trim()).filter(Boolean).slice(0,24);
 report.summary=t.replace(/\S+@\S+/g,'[email]').replace(/https?:\/\/\S+/g,'[url]').slice(0,1200);
}catch(e){report.error=String(e.message).slice(0,300);report.status='blocked'}
finally{await browser?.close().catch(()=>{});fs.mkdirSync('.check/crazygames',{recursive:true});fs.writeFileSync(out,JSON.stringify(report,null,2));console.log(JSON.stringify(report));}
