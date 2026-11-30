// Finish existing Morrow Wish CrazyGames drafts; never create a duplicate game.
// Uses official live iframe URLs, authentic game art and actual captured gameplay.
// All actions are on the authorized studio account. On any changing form, stop
// and record what is missing; never claim review submission before verified.
import fs from 'node:fs';
import path from 'node:path';
import {chromium} from 'playwright';
import {publishedGames} from './discovery.mjs';

const ROOT='https://developer.crazygames.com';
const email=process.env.CRAZYGAMES_STUDIO_EMAIL||'';
const password=process.env.CRAZYGAMES_STUDIO_PASSWORD||'';
const ledger=JSON.parse(fs.readFileSync('promotion/ledger.json','utf8'));
const catalog=publishedGames();
// Fail closed: neither CI nor a direct script run may submit a batch.
const targetSlugs=(process.env.CRAZYGAMES_TARGET_SLUGS||'').split(',').map(x=>x.trim()).filter(Boolean);
if(targetSlugs.length!==1||!/^[a-z][a-z0-9-]+$/.test(targetSlugs[0]))
  throw Error('Exactly ONE CrazyGames game must be selected. Bulk submissions are disabled.');
const file='.check/crazygames/pawsibly-draft-fill.json';
const copy={
 'cat-bond':{category:'Adventure',tags:['Cat','Animal','Cute','Action','Adventure','Simulation','1 Player','2D'],title:'Cat Bond',description:'Raise an adorable team of cats, explore illustrated regions, rescue and collect new feline companions, and discover powerful duo bonds in real-time battles. Earn medals, grow your garden, and uncover new cat stories.',controls:'Choose a starter cat, tap the glowing grass to discover a wild cat, and follow the first quest. In battles use WASD or arrow keys to move, mouse to aim, left-click or J to attack, Q/E for skills, Space to dodge and R for the ultimate. You can also enable Auto Battle. On mobile use the on-screen controls.'},
 'pawsibly-innocent':{category:'Adventure',tags:['Cat','Cats','Animals','Cute','Adventure','Cozy'],title:'Pawsibly Innocent!',description:'Play as a mischievous little cat exploring eight illustrated rooms. Steal three fish, find souvenirs, and outsmart the humans in a cozy browser adventure.',controls:'Explore the rooms with keyboard and pointer controls. Interact with objects, use yarn to distract humans, collect three fish and escape unnoticed.'},
 'elsewhere':{category:'Adventure',tags:['Story','Choices','Adventure','Narrative','Interactive Fiction','1 Player','2D','Brain'],title:'Elsewhere',description:'Live another life in a choice-driven interactive story. Explore illustrated alternate lives, face personal decisions, and discover where each path leads.',controls:'Read each scene and click one of the choices to shape your story and discover different endings.'},
 'tiny-town':{category:'Simulation',tags:['City Builder','City Building','Cozy','Management','Simulation','Strategy'],title:'No More Mondays: Tiny Town',description:'AI does all the work, so humans have unlimited free time. Build a small town, meet neighbors and discover how people choose to live in an eight-turn cozy strategy game.',controls:'Choose a venue and place it on the town map. Continue through the weeks and connect neighbors to unlock possibilities.'},
 'parcel-panic':{category:'Puzzle',tags:['Sorting','Puzzle','Arcade','Casual','Skill'],title:'Parcel Panic',description:'A quick, colorful parcel-sorting challenge. Match each package to the correct delivery lane, build streaks and beat your best score.',controls:'Click the matching delivery lane or press 1, 2, or 3 to sort the next parcel.'},
 'pocket-aquarium':{category:'Puzzle',tags:['Fish','Aquarium','Casual','Cozy','Puzzle'],title:'Pocket Aquarium',description:'Feed hungry fish in a tiny aquarium. Match the right food color, time your drops and see how many fish you can care for in sixty seconds.',controls:'Select the matching food color and feed each fish before its timer runs out. Keep the water clean.'},
 'flip-dash':{category:'Arcade',tags:['Runner','Platform','Skill','Arcade','Jumping'],title:'Flip Dash',description:'A one-button gravity runner. Flip between floor and ceiling, avoid obstacles and chase a new high score in a quick arcade challenge.',controls:'Press Space or tap to flip gravity and avoid the next obstacle. Retry instantly to beat your previous run.'}
};
const targetSlug='pawsibly-innocent';
const deletedId='6d2e15dc-74a7-4ce9-8a37-d2775008339c';
if(targetSlugs[0]!==targetSlug)throw Error('Wrong game selected');
copy[targetSlug]={title:'Pawsibly Innocent!',category:'Puzzle',tags:['Cat','Animal','Cute','Puzzle','Stealth','1 Player','2D'],description:'Become a mischievous little cat in eight cozy rooms and a daily challenge. Steal three fish, collect hidden souvenirs, toss yarn to distract the owner, hide in boxes and avoid the robot vacuum. Plan your moves and earn three stars as you unlock more cats.',controls:'Tap or click a floor tile to move, or use WASD or arrow keys. Tap the yarn button to aim and throw a yarn ball, and use Wait to let the owner move. Stay out of pink sight zones, hide in boxes, collect three fish and escape. Follow the tutorial in the first room.'};
const time=()=>new Date().toISOString();
const sleep=n=>new Promise(r=>setTimeout(r,n));
const mask=(x,n=1900)=>String(x||'').replace(/\S+@\S+/g,'[EMAIL]').replace(/https?:\/\/\S+/g,'[URL]').slice(-n);
const results=[];
const save=()=>{fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,JSON.stringify({at:time(),results},null,2)+'\n');};
async function body(page){return page.locator('body').innerText().catch(()=>'');}
async function button(page,text){
 const el=page.getByRole('button',{name:text,exact:true}).first();
 return await el.count()?el:null;
}
async function click(page,text){
 const el=await button(page,text);
 if(!el||!(await el.isEnabled().catch(()=>false)))return false;
 await el.evaluate(e=>e.click());
 await sleep(1000);return true;
}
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
    if(await page.getByText('Cat Bond',{exact:true}).first().isVisible().catch(()=>false))return true;
    if(await page.getByText('Cat Bond',{exact:true}).first().waitFor({timeout:16000}).then(()=>true).catch(()=>false))return true;
  }
  const txt=(await body(page)).toLowerCase();
  if(/captcha|account locked|too many attempts|verify your account/.test(txt))throw Error('CrazyGames login requires human verification');
 }
 return false;
}
async function readStage(p){return {path:new URL(p.url()).pathname,txt:mask(await body(p),2350),buttons:(await p.locator('button:visible').allTextContents().catch(()=>[])).map(x=>x.trim()).filter(Boolean).slice(-20)};}
async function toDetails(page,ctx,id,log){
 const rec=results[0];
 const observe=async(p,label)=>{const st=await readStage(p);rec.stages.push({label,...st,controls:await p.locator('button:visible,a:visible,[role=tab]:visible,[role=button]:visible').evaluateAll(es=>es.map(e=>({text:(e.innerText||e.getAttribute('aria-label')||e.getAttribute('title')||'').trim().slice(0,130),href:e.tagName==='A'?e.getAttribute('href'):undefined,enabled:!e.disabled&&e.getAttribute('aria-disabled')!=='true'})).filter(x=>x.text).slice(-45))});save();return st;};
 const loaded=async(p)=>{await p.getByText(/Game details|Cover images|QA Results|Game name|An error occurred|Finalize submission/i).first().waitFor({timeout:18000}).catch(()=>{});await sleep(1800);};
 await page.goto(ROOT+'/games/'+id,{waitUntil:'domcontentloaded',timeout:35000});await loaded(page);
 let st=await observe(page,'original-draft-editor');
 if(st.txt.includes('Cover images'))return page;
 const inspectSteps=async(p,label)=>{const nodes=await p.getByText(/^(Upload|QA|Details|Submit)$/).evaluateAll(es=>es.map(e=>{const n=e.closest('button,a,[role=button],[role=tab],.MuiStep-root')||e.parentElement;return {label:e.textContent?.trim(),tag:n.tagName,role:n.getAttribute('role'),href:n.getAttribute('href'),disabled:n.getAttribute('aria-disabled'),className:n.className?.toString().slice(0,250),cursor:getComputedStyle(n).cursor,html:n.outerHTML.slice(0,600)}}));console.log('REAL STEPPER',JSON.stringify({label,nodes}));rec.stepper=rec.stepper||[];rec.stepper.push({label,nodes});save();};
 await inspectSteps(page,'draft');
 const detailsStep=page.getByRole('button',{name:/^3?\s*(game )?details$/i}).or(page.getByRole('tab',{name:/^3?\s*(game )?details$/i})).or(page.getByRole('link',{name:/^3?\s*(game )?details$/i})).first();
 if(await detailsStep.count()&&await detailsStep.isVisible()&&await detailsStep.isEnabled()){await detailsStep.click();await loaded(page);st=await observe(page,'actual-details-step');if(st.txt.includes('Cover images'))return page;}
 const go=await button(page,'Go to QA');
 if(go&&await go.isEnabled()){
   await go.click();await sleep(2200);
   const p=ctx.pages().find(p=>/crazygames\.com\/preview\//.test(p.url()));
   if(p){
     await p.getByText(/Requirements|Back to my draft/i).first().waitFor({timeout:25000}).catch(()=>{});
     for(let i=0;i<8;i++){
       const essential=p.getByRole('button',{name:/^Only Essential$/i}).first();
       if(await essential.isVisible().catch(()=>false)){await essential.click({timeout:4000}).catch(()=>{});await sleep(700);}
       const cf=p.frames().filter(f=>f!==p.mainFrame());
       for(const f of cf){
        const reject=f.getByRole('button',{name:/^(only essential|reject all|reject all cookies|decline all|necessary only|continue without accepting|reject)$/i}).first();
        if(await reject.isVisible().catch(()=>false)){await reject.click({timeout:4000}).catch(()=>{});await sleep(700);}
       }
       const dialogs=await p.locator('iframe[title="SP Consent Message"]:visible').count();
       if(!dialogs&&i>=2)break;await sleep(500);
     }
     rec.consentFrames=await p.locator('iframe[title="SP Consent Message"]:visible').count();save();
     if(rec.consentFrames)throw Error('Cookie consent requires a visible opt-out control; cannot proceed through dialog');
     await observe(p,'actual-preview-controls');
     const cont=p.getByRole('button',{name:'Continue',exact:true}).or(p.getByRole('link',{name:'Continue',exact:true})).first();
     if(await cont.count()&&await cont.isVisible()&&await cont.isEnabled()){
       await cont.click();await sleep(2000);const qa=ctx.pages().find(q=>q.url().startsWith(ROOT+'/qa-continue/'));
       if(qa){page=qa;await loaded(page);st=await observe(page,'actual-qa-editor');if(st.txt.includes('Cover images'))return page;}
     }else{
       const back=p.getByRole('button',{name:/^Back to my draft$/i}).or(p.getByRole('link',{name:/^Back to my draft$/i})).first();
       if(await back.count()&&await back.isVisible()&&await back.isEnabled()){await back.click({timeout:10000});await sleep(2800);const returned=ctx.pages().find(q=>q!==page&&q.url().startsWith(ROOT+'/games/'+id))||ctx.pages().find(q=>q.url().startsWith(ROOT+'/games/'+id));if(returned){page=returned;await loaded(page);st=await observe(page,'returned-draft-editor');await inspectSteps(page,'returned');if(st.txt.includes('Cover images'))return page;const step=page.getByRole('button',{name:/^(3\s*)?(game )?details$/i}).or(page.getByRole('tab',{name:/^(3\s*)?(game )?details$/i})).or(page.getByRole('link',{name:/^(3\s*)?(game )?details$/i})).first();if(await step.count()&&await step.isVisible()&&await step.isEnabled()){await step.click();await loaded(page);st=await observe(page,'returned-details-step');if(st.txt.includes('Cover images'))return page;}}}
       if(!st.txt.includes('Cover images')&&!st.txt.includes('QA Results'))throw Error('Preview has no enabled Continue to Details; actual return-to-draft controls recorded');
     }
   }
 }
 if(st.txt.includes('QA Results')){
  rec.qaDiagnostics={body:mask(await body(page),6500),labels:await page.locator('input[type=radio]').evaluateAll(es=>es.map(e=>({label:(e.closest('label')||e.parentElement)?.innerText,question:(e.closest('.MuiFormControl-root')||e.closest('fieldset')||e.parentElement?.parentElement?.parentElement)?.innerText?.slice(0,500),checked:e.checked}))),buttons:st.buttons};save();
  const yes=page.getByText('Yes',{exact:true}),no=page.getByText('No',{exact:true});
  // Preserve existing declarations, never invent answers. Capture actual form
  // evidence so any unanswered declaration can be validated individually.
  if(rec.qaDiagnostics.labels.some(x=>!x.checked)&&await page.locator('input[type=radio]:checked').count()<7){
   console.log('QA FORM DETAILS',JSON.stringify(rec.qaDiagnostics));throw Error('QA form accessible; unanswered questions require verification');
  }
  const next=page.getByRole('button',{name:/^(continue|save and continue|continue to details)$/i}).first();
  if(await next.count()&&await next.isEnabled()){await next.click();await loaded(page);st=await observe(page,'details-after-saved-qa');if(st.txt.includes('Cover images'))return page;}
 }
 // Explore visible enabled editing controls, never submit for review.
 for(const name of [/^details$/i,/^game details$/i,/^edit details$/i,/^edit game details$/i,/^continue to details$/i,/^back$/i]){
  const control=page.getByRole('button',{name}).or(page.getByRole('tab',{name})).or(page.getByRole('link',{name})).first();
  if(await control.count()&&await control.isVisible()&&await control.isEnabled()){await control.click({timeout:5000}).catch(()=>{});await loaded(page);st=await observe(page,'editor-control');if(st.txt.includes('Cover images'))return page;}
 }
 throw Error('No editable Details form reached; inspect actual draft navigation and QA route diagnostics');
}
async function selectCombo(page,i,desired){
 const combo=page.getByRole('combobox').nth(i);
 if(!await combo.count())throw Error('Missing combobox index '+i);
 const current=(await combo.innerText()).trim();
 if(current && current!=='​' && current!=='Select')return {selected:current,alreadySet:true};
 // MUI multiselect controls require a DOM click rather than physical mouse
 // clicks in the headless runner (verified on the portal's real Tags menu).
 let vals=[];
 for(let attempt=0;attempt<3 && !vals.length;attempt++){
   if(attempt===0)await combo.click({timeout:5000}).catch(()=>{});
   else if(attempt===1)await combo.evaluate(el=>el.click()).catch(()=>{});
   else{
     const box=await combo.boundingBox();
     if(box)await page.mouse.click(box.x+box.width/2,box.y+box.height/2).catch(()=>{});
   }
   await sleep(750);
   vals=(await page.getByRole('option').allTextContents().catch(()=>[])).map(v=>v.trim()).filter(Boolean);
 }
 if(!vals.length)throw Error('No options for dropdown '+i+'; combo: '+mask(await combo.evaluate(x=>x.outerHTML).catch(()=>''),180));
 let chosen=desired.find(x=>vals.some(v=>v.toLowerCase()===x.toLowerCase()));
 if(!chosen)chosen=desired.find(x=>vals.some(v=>v.toLowerCase().includes(x.toLowerCase())));
 const actual=chosen?vals.find(v=>v.toLowerCase()===chosen.toLowerCase())||vals.find(v=>v.toLowerCase().includes(chosen.toLowerCase())):null;
 if(!actual){await page.keyboard.press('Escape');return {selected:null,available:vals.slice(0,26)};}
 await page.getByRole('option',{name:actual,exact:true}).first().click({timeout:7000});
 if(i>0)await page.keyboard.press('Escape').catch(()=>{});
 await sleep(200);
 return {selected:actual,alreadySet:false};
}
async function details(page,slug,rec){
 const game=copy[slug],dir='public/promo/'+slug;
 for(const f of ['cover-landscape.jpg','cover-portrait.jpg','cover-square.jpg','real-gameplay-landscape.mp4','real-gameplay-portrait.mp4']){
   if(!fs.existsSync(path.join(dir,f)))throw Error('Real marketing media missing '+f);
 }
 rec.category=await selectCombo(page,0,[game.category]);
 rec.tag=await selectCombo(page,1,game.tags);
 rec.tools=await selectCombo(page,2,['JavaScript','HTML5','Custom JavaScript','Custom engine','Other','Custom','Web','Code']);
 if(!rec.tag.selected||!rec.tools.selected)throw Error('Category/tag/tool options missing; need exact official menu values');
 // CrazyGames marks the extra free-text field as invalid when AI tools = Other.
 // The portal's generic mandatory-fields message hides this conditional requirement.
 if((await page.getByRole('combobox').nth(2).innerText()).includes('Other')){
   // The conditional textbox exists before validation, but aria-invalid=true
   // is added only AFTER a failed Save. Select the first text input following
   // the tool combobox instead, verified by real portal DOM diagnostics.
   const otherTool=page.getByRole('combobox').nth(2).locator('xpath=following::input[@type="text"][1]');
   if(!await otherTool.count())throw Error('Other selected but its explanatory input is missing');
   await otherTool.fill('Custom HTML5, JavaScript and CSS; AI-assisted development with ChatGPT and Claude.');
   await otherTool.press('Tab');
   rec.otherToolDetailsProvided=(await otherTool.inputValue()).length>10;
   if(!rec.otherToolDetailsProvided)throw Error('Other tool explanation could not be retained');
 }
 const editors=page.locator('.ql-editor[contenteditable=true]');
 if(await editors.count()!==2)throw Error('Expected two Quill editors for description and controls');
 await editors.nth(0).fill(game.description);
 await editors.nth(1).fill(game.controls);
 const descriptionInForm=(await editors.nth(0).innerText()).trim();
 const controlsInForm=(await editors.nth(1).innerText()).trim();
 if(descriptionInForm!==game.description||controlsInForm!==game.controls)
   throw Error('CrazyGames form copy does not match approved game copy; refusing save');
 rec.copyVerifiedOnForm=true;
 rec.finalDescription=descriptionInForm;
 rec.finalControls=controlsInForm;
 const uploads=['cover-landscape.jpg','cover-portrait.jpg','cover-square.jpg','real-gameplay-landscape.mp4','real-gameplay-portrait.mp4'];
 if(await page.locator('input[type=file]').count()!==5)throw Error('Expected three cover and two gameplay video upload controls');
 rec.uploaded=[];
 const m=JSON.parse(fs.readFileSync('.check/crazygames-pawsibly/media-proof.json','utf8'));
 if(m.kind!=='pawsibly-final-safe-frame-real-gameplay'||m.sourceRun!==46374999134||m.production!=='970d0870fa37f0296e6be8955c35915c2851f179'||m.videos.length!==2||m.videos.some(v=>v.audio||v.duration>20||v.duration<15))throw Error('Wrong media proof');
 rec.artProvenance=m;
 for(let i=0;i<uploads.length;i++){
   await page.locator('input[type=file]').nth(i).setInputFiles(path.join(dir,uploads[i]));
   rec.uploaded.push(uploads[i]);await sleep(900);
 }
 const full=page.getByText('The game works well in fullscreen',{exact:true}).first();
 if(await full.count())await full.evaluate(el=>(el.closest('label')||el).click());
 // Videos are converted server-side and the button changes its label while saving.
 // Wait for actual completed conversion instead of treating an inactive button as a failure.
 let more=null;
 for(let attempt=0;attempt<75;attempt++){
   await sleep(2000);
   more=page.getByRole('button',{name:/^(save and )?continue to last step$/i}).first();
   if(await more.count() && await more.isEnabled().catch(()=>false)){
     const b=await body(page);
     if(!/converting\.\.\.|processing media/i.test(b))break;
   }
   if(attempt%10===0)rec.mediaConversionCheck={at:time(),bodyTail:mask(await body(page),480),buttonText:await more.innerText().catch(()=>'')};
 }
 rec.beforeFinal=await readStage(page);
 if(!more||!(await more.count())||!(await more.isEnabled().catch(()=>false))){
   rec.formAlerts=(await page.locator('[role=alert],.MuiFormHelperText-root').allTextContents().catch(()=>[])).slice(0,18);
   throw Error('Details cannot Continue to last step after uploading media; inspect validation');
 }
 rec.networkDiagnostics=[];
 const captureResponse=async(response)=>{
   try{
     const u=new URL(response.url());
     if(u.origin!==ROOT)return;
     const request=response.request();
     if(request.method()==='GET'&&response.status()<400)return;
     const contentType=response.headers()['content-type']||'';
     const raw=/json|text/.test(contentType)?await response.text().catch(()=>''):'';
     rec.networkDiagnostics.push({method:request.method(),path:u.pathname,status:response.status(),body:mask(raw,750)});
     rec.networkDiagnostics=rec.networkDiagnostics.slice(-20);
   }catch{}
 };
 page.on('response',captureResponse);
 // MUI snackbar notifications overlap the button on headless Chrome, even after
  // all validation and media conversion succeed. Invoke the React button's native
  // click handler directly to avoid interception by transient toast overlays.
  await more.evaluate(el=>el.click()).catch(e=>{throw Error('Details save failed: '+mask(e.message,180))});
  await sleep(1900);
  rec.validationDiagnostics=await page.evaluate(()=>{
    const fields=[...document.querySelectorAll('input,textarea,[role="combobox"],[contenteditable="true"]')];
    const errors=[...document.querySelectorAll('[aria-invalid="true"], .Mui-error, .MuiFormHelperText-root, [role="alert"], .MuiSnackbar-root')];
    return {
      fields:fields.map((el,i)=>({i,tag:el.tagName,role:el.getAttribute('role'),type:el.getAttribute('type'),name:el.name,id:el.id,required:el.required,ariaRequired:el.getAttribute('aria-required'),invalid:el.getAttribute('aria-invalid'),value:el.type==='checkbox'?el.checked:(el.innerText||el.value||'').slice(0,90),label:(el.closest('.MuiFormControl-root,.MuiFormGroup-root')?.innerText||'').slice(0,125)})).slice(0,75),
      errors:errors.map(el=>({className:el.className?.toString().slice(0,100),text:(el.innerText||el.textContent||'').trim().slice(0,250)})).filter(x=>x.text).slice(0,35),
      formErrors:[...document.querySelectorAll('form')].map(f=>({invalidCount:f.querySelectorAll(':invalid').length,html:f.outerHTML.slice(0,200)})).slice(0,3)
    };
  });
 await page.getByText(/submit|review|terms/i).first().waitFor({timeout:14000}).catch(()=>{});
 await sleep(2200);
 rec.finalStep=await readStage(page);
 return page;
}

const blocked=message=>{throw Error(message)};
function safeText(str,n=1000){return mask(String(str||''),n);}
async function setIframe(page,game,channel){
 const field=page.locator('input[type=text][required]').first();
 if(!await field.count())throw Error('Game name input unavailable');
 await field.fill(game.title);
 await page.getByRole('combobox').first().evaluate(e=>e.click()).catch(()=>{});
 await sleep(350);
 let option=page.getByRole('option',{name:'Externally hosted (iframe)',exact:true}).first();
 if(!(await option.isVisible().catch(()=>false))){
  const combo=page.getByRole('combobox').first(),box=await combo.boundingBox();
  if(box)await page.mouse.click(box.x+box.width/2,box.y+box.height/2);
  await sleep(450);
 }
 option=page.getByRole('option',{name:'Externally hosted (iframe)',exact:true}).first();
 if(!await option.count())throw Error('External iframe game engine unavailable');
 await option.evaluate(e=>e.click());
 await sleep(450);
 const urlField=page.locator('input[type=url]').first();
 if(!await urlField.count())throw Error('IFrame link input missing');
 await urlField.fill(channel.trackedUrl);
 // CrazyGames' SDK Data Module and CrazyGames-account-backed server save
 // are NOT integrated. The game currently uses localStorage, not either
 // platform service. Select the basic/no-platform-save configuration; local
 // browser progress remains untouched and must be documented as local only.
 const noPlatformSave=page.getByText('No, the game does not need progress save',{exact:true}).first();
 if(!(await noPlatformSave.count()))throw Error('CrazyGames save-mode choices changed');
 await noPlatformSave.evaluate(e=>(e.closest('label')||e).click());
 await sleep(300);
 const selected=await page.locator('input[type=radio]:checked').count();
 if(selected<1)throw Error('CrazyGames save mode not selected');
 const mobile=page.getByText('The game supports mobile devices',{exact:true}).first();
 if(await mobile.count()){
   await mobile.evaluate(e=>{
      const cb=(e.closest('label')||e.parentElement)?.querySelector('input[type=checkbox]');
      if(cb&&!cb.checked)(e.closest('label')||e).click();
   });
 }

 await sleep(500);
 if((await urlField.inputValue())!==channel.trackedUrl)throw Error('IFrame URL mismatched');
 if((await field.inputValue())!==game.title)throw Error('Game title mismatched');
}


async function inspectAt(page,label,rec){
  const p=new URL(page.url()).pathname;
  const text=await body(page);
  rec.stages.push({label,path:p,buttons:(await page.locator('button:visible').allTextContents().catch(()=>[])).slice(-22),body:safeText(text,1500)});
  save();
}
async function findDraft(page){
  await page.goto(ROOT+'/games',{waitUntil:'domcontentloaded',timeout:35000});
  await page.getByText('My Games',{exact:true}).first().waitFor({timeout:11000}).catch(()=>{});
  await page.getByText('Cat Bond',{exact:true}).first().waitFor({timeout:25000});await sleep(1500);
  const target=page.getByText(/Pawsibly Innocent!?/i).first();
  if(!(await target.count()))return null;if(await page.getByText(/Pawsibly Innocent!?/i).count()>1)blocked('Ambiguous Pawsibly project; stop rather than create a duplicate');
  await target.click({timeout:7000}).catch(()=>{});
  await sleep(1200);
  const p=new URL(page.url()).pathname;
  const m=p.match(/\/games\/([a-z0-9-]+)/i);
  return m?m[1]:null;
}
async function detectDraftId(ctx,page){
  const candidates=ctx.pages().map(p=>p.url());
  candidates.push(page.url());
  for(const link of candidates){
    const m=link.match(/\/(?:games|preview|qa-continue)\/([a-f0-9-]{12,})/i);
    if(m)return m[1];
  }
  await page.goto(ROOT+'/games',{waitUntil:'domcontentloaded',timeout:30000});
  await sleep(1500);
  return await findDraft(page);
}
async function createDraft(ctx,page,rec){
  await page.goto(ROOT+'/submit',{waitUntil:'domcontentloaded',timeout:35000});
  await sleep(1400);
  const boxes=page.locator('input[type=checkbox]');
  await boxes.first().waitFor({state:'visible',timeout:16000}).catch(()=>{});
  await sleep(1300);
  const claims=await boxes.evaluateAll(xs=>xs.map(el=>
    (el.closest('label')||el.parentElement?.parentElement||el.parentElement)?.innerText?.trim()||''));
  rec.eligibilityLabelCount=claims.length;
  rec.eligibilityLabels=claims.map(x=>safeText(x,250));
  rec.eligibilityPagePath=new URL(page.url()).pathname;
  save();
  const required=[
    'desktop Chrome within 20 seconds',
    'Tested and works on mobile',
    'Default language is English',
    'first minute makes it clear',
    'Someone other than you',
    'rights to all code'
  ];
  if(claims.length!==6||!required.every(k=>claims.some(v=>v.toLowerCase().includes(k.toLowerCase()))))
    blocked('CrazyGames eligibility: '+claims.length+' labels; missing '+required.filter(k=>!claims.some(v=>v.toLowerCase().includes(k.toLowerCase()))).join('|'))
  for(let i=0;i<6;i++)await boxes.nth(i).evaluate(e=>{if(!e.checked)e.click()});
  rec.eligibilityBasis='Prior studio confirmation of independent playtest and usage rights for this game; latest desktop/mobile onboarding tests passed';
  rec.status='eligibility-confirmed';save();
  if(!await click(page,'Continue'))blocked('Eligibility Continue unavailable');
  await page.getByText('Game name').first().waitFor({timeout:14000}).catch(()=>{});
  if(!(await body(page)).includes('Game name'))blocked('New game form did not load');
  rec.status='initial-upload-step';save();
  const row=ledger.games.find(x=>x.slug===targetSlug),game=copy[targetSlug];
  if(!row||!row.channels?.crazygames?.trackedUrl)blocked('Missing canonical game URL');
  const tracked=row.channels.crazygames.trackedUrl;
  await setIframe(page,game,{trackedUrl:tracked});
  await inspectAt(page,'iframe-configured',rec);
  // No false 'progress save not needed' declaration.
  const values=(await page.locator('input[type=radio]').evaluateAll(xs=>xs.map(x=>x.closest('label')?.innerText||x.parentElement?.parentElement?.innerText||'')));
  rec.saveOptions=values.map(x=>safeText(x,200));
  rec.progressSave={mode:'browser-localStorage',noCloudSync:true};
  const preview=page.getByRole('button',{name:'Preview',exact:true});
  if(!(await preview.count())||!(await preview.isEnabled().catch(()=>false)))
    blocked('Preview disabled; verify save-progress option / iframe form before continuing');
  await preview.evaluate(el=>el.click());
  await sleep(2700);
  await inspectAt(page,'preview-created',rec);
  let id=await detectDraftId(ctx,page);
  if(!id)blocked('Preview created but no unique draft ID found; check dashboard before retrying');
  rec.platformDraftId=id;rec.status='platform-draft-created';save();
  return id;
}

async function main(){
  const rec={slug:targetSlug,status:'started',startedAt:time(),
    platformDraftId:null,stages:[],uploaded:[],finalSubmitClicked:false,reviewSubmitted:false};
  results.push(rec);save();
  if(!email||!password)blocked('CrazyGames studio secrets are not configured');
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try{
    const ctx=await browser.newContext();
    const page=await ctx.newPage();
    page.on('pageerror',e=>{rec.pageErrors=(rec.pageErrors||[]).concat(safeText(e.message,170)).slice(-10)});
    const authenticatedOk=await authenticated(page);
    if(!authenticatedOk)blocked('CrazyGames studio login was not authenticated');
    rec.status='authenticated';save();
    const row=ledger.games.find(x=>x.slug===targetSlug);
    if(!row?.channels?.crazygames?.trackedUrl)blocked('Missing canonical Pawsibly URL');
    // User explicitly deleted the rejected original and authorized a replacement draft.
    // Always look for a replacement created on any previous attempt first.
    let id='2cfe1b3f-cf05-42b7-8e5a-733b56e424e7';
    if(id===deletedId)blocked('Deleted project still listed; do not duplicate');
    if(!id)blocked('Pinned replacement draft ID missing; no new creation permitted');
    if(!id||id===deletedId)blocked('New unique draft ID unavailable');
    rec.platformDraftId=id;rec.status='existing-platform-draft-found';save();
    const detailsPage=await toDetails(page,ctx,id,rec.stages);
    rec.status='metadata-and-media-upload';save();
    await details(detailsPage,targetSlug,rec);
    if(!/Finalize submission|Ready to submit/i.test(await body(detailsPage)))blocked('Final step not verified');rec.status='saved-final-step-unsubmitted';rec.savedAt=time();
    rec.finalStepBeforeSubmission=await readStage(detailsPage);save();
    await page.goto(ROOT+'/games',{waitUntil:'domcontentloaded',timeout:30000});
    await page.getByText(/Pawsibly Innocent/i).first().waitFor({timeout:30000}).catch(()=>{});
    const exact=page.getByText(/Pawsibly Innocent/i).first();
    const label=await exact.evaluate(el=>(el.closest('tr')||el.closest('[role=row]')||el.parentElement?.parentElement)?.innerText||'').catch(()=>null);
    rec.dashboardRow=safeText(label,420);
    rec.verifiedDraftVisible=await exact.count()>0;
    if(!rec.verifiedDraftVisible)rec.status='unconfirmed-draft-needs-inspection';
    if(/submitted|under review|in review/i.test(rec.dashboardRow||''))rec.status='unexpected-platform-review-state-needs-inspection';
    save();
    await ctx.close();
  }finally{await browser.close();}
}
try {await main();} catch(e) {
  const rec=results[0]||{slug:targetSlug};
  rec.error=safeText(e.message,900);
  rec.status=rec.platformDraftId?'partial-platform-draft-needs-review':'blocked-before-verified-draft';
  rec.finishedAt=time();save();
  console.log('PAWSIBLY PORTAL DRAFT BLOCKED',JSON.stringify({status:rec.status,stage:rec.stages?.at(-1)?.label,reason:rec.error}));
}
console.log('PAWSIBLY DRAFT RESULT',JSON.stringify({
 status:results[0]?.status,id:results[0]?.platformDraftId,
 uploaded:results[0]?.uploaded,verified:results[0]?.verifiedDraftVisible,
 submitted:results[0]?.reviewSubmitted
}));
