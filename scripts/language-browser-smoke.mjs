// Browser language gate: homepage catalog, two languages, phone + desktop.
import {homepageGameSlugs} from './game-catalog.mjs';
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const root=(process.env.LANGUAGE_QA_ORIGIN||'http://127.0.0.1:8765').replace(/\/$/,'');
const slugs=['',...homepageGameSlugs()];
const requested=(process.env.LANGUAGE_QA_SLUGS||'').split(',').filter(Boolean);
assert.ok(requested.every(s=>slugs.includes(s)),'Unknown LANGUAGE_QA_SLUGS');
assert.ok(!requested.length||process.env.LANGUAGE_QA_HOME_ONLY!=='1','Conflicting language QA scope');
const selected=process.env.LANGUAGE_QA_HOME_ONLY==='1'?['']:requested.length?[...new Set(requested)]:slugs;
const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
const errors=[];let checks=0;
async function scan(page,slug,lang,phase){
 await page.waitForTimeout(230);
 const v=await page.evaluate(()=>{
  const han=/[\u3400-\u9fff]/,issues=[];let hanCount=0;
  const visible=el=>{
   if(!el||!el.isConnected||el.closest('script,style,noscript,template,head'))return false;
   if(!el.getClientRects().length)return false;
   const css=getComputedStyle(el);return css.display!=='none'&&css.visibility!=='hidden'&&css.opacity!=='0';
  };
  const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
  while(walker.nextNode()){
   const n=walker.currentNode,s=(n.nodeValue||'').trim();
   if(!s||!visible(n.parentElement))continue;
   if(han.test(s)){hanCount++;issues.push('text '+n.parentElement.tagName+': '+s.slice(0,100));}
  }
  for(const el of document.querySelectorAll('[aria-label],[title],[placeholder]')){
   if(!visible(el))continue;
   for(const a of ['title','aria-label','placeholder']){
    const s=el.getAttribute(a)||'';
    if(han.test(s))issues.push(a+' '+el.tagName+': '+s.slice(0,100));
   }
  }
  const b=document.querySelector('#mw-game-settings .mw-settings-language, #mw-language');
  return{lang:document.documentElement.lang,issues:issues.slice(0,25),count:issues.length,hanCount,button:b?.textContent?.trim()||null,canvas:window.__mwLanguageCanvasLeaks||[],title:document.title};
 });
 assert.equal(v.lang,lang==='en'?'en':'zh-CN','Incorrect document language: '+slug);
 if(lang==='en')assert.equal(v.count,0,'Chinese text in '+slug+' '+phase+': '+JSON.stringify(v.issues));
 if(lang==='en')assert.equal(v.canvas.length,0,'Chinese in Canvas on '+slug+' '+phase+': '+JSON.stringify(v.canvas));
 if(lang==='en')assert.ok(!/[\u3400-\u9fff]/.test(v.title),'Chinese page title: '+slug);
 if(v.button)assert.equal(v.button,lang==='en'?'EN':'中文','Mixed language toggle in '+slug);
 checks++;console.log('PASS '+(slug||'home')+' '+lang+' '+phase);
}
try{
 for(const width of [390,1280])for(const lang of ['en','zh'])for(const slug of selected){
  const ctx=await browser.newContext({viewport:{width,height:844}});
  const page=await ctx.newPage(),key=(slug||'home')+' '+lang+' '+width;
  // Capture the final text that actually reaches Canvas after game i18n hooks.
  // Checking DOM alone misses skill callouts and HUD drawn directly on Canvas.
  await page.addInitScript(()=>{
   window.__mwLanguageCanvasLeaks=[];
   for(const method of ['fillText','strokeText']){
    const proto=CanvasRenderingContext2D.prototype,original=proto[method];
    proto[method]=function(label,...args){
     const s=String(label);
     if(document.documentElement.lang==='en'&&/[\u3400-\u9fff]/.test(s)){
      const issues=window.__mwLanguageCanvasLeaks;
      if(issues.length<25&&!issues.includes(s))issues.push(s.slice(0,120));
     }
     return original.call(this,label,...args);
    };
   }
  });
  try{
   await page.goto(root+(slug?'/'+slug+'/':'/')+'?lang='+lang,{waitUntil:'domcontentloaded',timeout:30000});
   await page.waitForTimeout(slug==='cat-bond'?850:550);
   await scan(page,slug,lang,'landing');
   if(!slug){
    const catalog=page.locator('.gamepix-collection');
    await catalog.locator('summary').click();
    const names=await catalog.locator('.gamepix-game-list a').evaluateAll(links=>links.map(a=>[...a.querySelectorAll('span[lang]')].filter(n=>getComputedStyle(n).display!=='none').map(n=>n.textContent.trim())));
    assert.equal(names.length,8,'GamePix approved catalog size');
    const expected=lang==='zh'?["猫猫纽带","猫猫绝对无辜！","星铃回响","平行人生","不再有周一：小镇物语","翻转冲刺","快递大作战","口袋水族馆"]:["Cat Bond","Pawsibly Innocent!","Starbell Echoes","Elsewhere","No More Mondays - Wish Cascade","Flip Dash","Parcel Panic - Sorting Rush","Pocket Aquarium"];
    assert.deepEqual(names,expected.map(name=>[name]),'GamePix visible labels must all match the active language');
    await catalog.locator('summary').click();
    const layout=await page.evaluate(()=>{
     const sections=['#rpg','#worlds','#tiny-games','#about','#social'].map(s=>document.querySelector(s));
     const heading=e=>e.querySelector('.section-intro,.social-title-row');
     const signature=(el,keys)=>{const s=getComputedStyle(el);return keys.map(k=>s[k]).join('|')};
     return {ordered:sections.every((e,i)=>!i||e.getBoundingClientRect().top>sections[i-1].getBoundingClientRect().top),indices:sections.map(e=>heading(e).querySelector('.section-index').textContent.trim().slice(0,2)),headings:sections.map(e=>signature(heading(e).querySelector('h2'),['fontFamily','fontSize','fontWeight','lineHeight','letterSpacing','color','marginTop'])),eyebrows:sections.map(e=>signature(heading(e).querySelector('.section-index'),['fontSize','fontWeight','letterSpacing','color','lineHeight'])),spacing:sections.map(e=>parseFloat(getComputedStyle(heading(e)).marginBottom)+(e.id==='about'?parseFloat(getComputedStyle(e).rowGap):0))};
    });
    assert.ok(layout.ordered,'RPG must remain the independent first section');
    const previews=await page.evaluate(()=>[...document.querySelectorAll('#rpg .starbell-preview-options a')].map(a=>{const r=a.getBoundingClientRect(),hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return{mode:a.dataset.starbellMode,id:a.dataset.id,href:a.href,text:a.innerText.trim(),width:r.width,height:r.height,left:r.left,right:r.right,top:r.top,tappable:a.contains(hit)}}));
    // Scroll the flagship into view before verifying hit testing.
    await page.locator('#rpg .starbell-preview-options').scrollIntoViewIfNeeded();
    const hits=await page.evaluate(()=>[...document.querySelectorAll('#rpg .starbell-preview-options a')].map(a=>{const r=a.getBoundingClientRect();return a.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2))}));
    assert.deepEqual(previews.map(p=>p.mode),['portrait','landscape']);
    assert.deepEqual(previews.map(p=>new URL(p.href).hostname),['morrowwish.vercel.app','morrowwish.vercel.app']);
    assert.ok(previews.every(p=>new URL(p.href).pathname==='/starbell/'&&new URL(p.href).searchParams.get('mode')===p.mode&&new URL(p.href).searchParams.get('lang')===lang&&p.id==='starbell-preview'&&p.width>=44&&p.height>=44&&p.left>=-1&&p.right<=width+1));
    assert.deepEqual(hits,[true,true],'both official destinations reachable');
    assert.ok(previews[0].text.includes(lang==='zh'?'竖屏游玩':'Play in portrait'));assert.ok(previews[1].text.includes(lang==='zh'?'横屏游玩':'Play in landscape'));const cover=page.locator('#rpg .feature-art img');await cover.evaluate(im=>im.decode());assert.ok(await cover.evaluate(im=>im.naturalWidth>0&&new URL(im.currentSrc).pathname==='/art/starbell-cover.webp'));

    assert.deepEqual(layout.indices,['01','02','03','04','05']);
    for(const key of ['headings','eyebrows','spacing'])assert.equal(new Set(layout[key]).size,1,'Classic section style must match: '+key);
   }
   if(slug==='cat-bond'&&await page.locator('#intro-start').isVisible()){
    await page.locator('#intro-start').click({timeout:7000});
    await scan(page,slug,lang,'starter');
    if(await page.locator('#panel .dex-cell').first().isVisible()){
     await page.locator('#panel .dex-cell').first().click({timeout:7000});
     await scan(page,slug,lang,'yard');
    }
   }
   if(slug==='pocket-aquarium'&&await page.locator('#start').isVisible()){
    await page.locator('#start').click({timeout:7000});
    await scan(page,slug,lang,'feeding game');
   }
   if(slug==='pawsibly-innocent'&&await page.locator('#menuButton').isVisible()){
    await page.locator('#menuButton').click({timeout:7000});
    await scan(page,slug,lang,'pause menu');
   }
   if(slug==='tiny-town'&&await page.locator('#introStart').isVisible()){
    await page.locator('#introStart').click({timeout:7000});
    await scan(page,slug,lang,'town');
   }
  }catch(err){
   console.error('FAIL '+key+': '+err.message);errors.push(key+': '+err.message);
  }finally{await ctx.close()}
 }
}finally{await browser.close()}
console.log('Browser language gate: '+checks+' checks, '+selected.length+' routes, English/Chinese, phone/desktop.');
if(errors.length){console.error(errors.join('\n'));process.exitCode=1}
