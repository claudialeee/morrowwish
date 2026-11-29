// Focused browser acceptance: alias, actual viewport, local save and old-game isolation.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import {chromium} from 'playwright';
const root=path.resolve(process.argv[2]||'/tmp/starbell-alias');
const worker=(await import('data:text/javascript;base64,'+Buffer.from(fs.readFileSync(path.join(root,'_worker.js'))).toString('base64'))).default;
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.webmanifest':'application/manifest+json','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.jpeg':'image/jpeg','.avif':'image/avif','.ogg':'audio/ogg','.mp3':'audio/mpeg','.wav':'audio/wav','.woff2':'font/woff2'};
const env={ASSETS:{async fetch(r){
 let p=decodeURIComponent(new URL(r.url).pathname);
 if(p.endsWith('/'))p+='index.html';
 let f=path.resolve(root,'.'+p);
 if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile())return new Response('Not found',{status:404});
 return new Response(r.method==='HEAD'?null:fs.readFileSync(f),{headers:{'Content-Type':mime[path.extname(f)]||'application/octet-stream'}});
}}};
const routes=JSON.parse(fs.readFileSync(path.join(root,'_routes.json'),'utf8'));
const invokes=p=>routes.include.some(r=>r.endsWith('*')?p.startsWith(r.slice(0,-1)):p===r);
const server=http.createServer(async(req,res)=>{
 try{
  const request=new Request('http://127.0.0.1'+req.url,{method:req.method,headers:req.headers});
  const r=invokes(new URL(request.url).pathname)?await worker.fetch(request,env):await env.ASSETS.fetch(request);
  res.writeHead(r.status,Object.fromEntries(r.headers));
  res.end(Buffer.from(await r.arrayBuffer()));
 }catch(e){res.writeHead(500);res.end(String(e));}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const origin='http://127.0.0.1:'+server.address().port;
const oldKeys=['catbond_save_v1','catbond_save_slots_v1','catbond_active_slot_v1','catbond_save_slots_backup_v2','catbond_cloud_key_v1'];
const browser=await chromium.launch({headless:true});
try{
 for(const profile of [{lang:'en',viewport:{width:1280,height:800}},{lang:'zh',viewport:{width:390,height:844},isMobile:true,hasTouch:true}]){
  const {lang,...device}=profile,ctx=await browser.newContext(device);
  await ctx.addInitScript(keys=>{for(const k of keys){if(!localStorage.getItem(k))localStorage.setItem(k,'legacy-sentinel-'+k)}if(!sessionStorage.getItem('catbond_resume_slot_v1'))sessionStorage.setItem('catbond_resume_slot_v1','legacy-resume');},oldKeys);
  const page=await ctx.newPage(),errors=[],failed=[],leaks=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('response',r=>{if(r.status()>=400&&r.url().startsWith(origin+'/starbell/')&&!r.url().includes('/_api/'))failed.push(r.status()+' '+r.url());});
  page.on('request',r=>{const u=new URL(r.url());if(u.origin===origin&&(/^\/cat-bond\/|^\/api\/cat-bond-cloud-save|^\/(?:lang|studio-audio|game-fullscreen|game-settings|telemetry)\.js/.test(u.pathname)))leaks.push(r.url());});
  await page.goto(origin+'/starbell/?lang='+lang+'&qa=official-path',{waitUntil:'domcontentloaded'});
  await page.locator('#intro-start').waitFor({state:'visible',timeout:45000});
  await page.waitForFunction(()=>window.State?.listSaveSlots&&window.CatBondCanonicalWorld&&window.CatBondTitlePrologue);
  assert.equal(await page.evaluate(()=>State.SAVE_SLOTS_KEY),'starbell_web_catbond_save_slots_v1');
  assert.ok(await page.evaluate(()=>State.listSaveSlots().every(s=>!s.exists)),'Legacy Cat Bond data must not populate RPG slots');
  // Desktop uses a CSS background; the picture element is intentionally hidden.
  if(device.viewport.height>device.viewport.width){
   const cover=page.locator('.cb-title-cover-art');
   await cover.waitFor({state:'visible'});
   await cover.evaluate(img=>img.decode());
   assert.ok(await cover.evaluate(img=>img.naturalWidth>0&&img.currentSrc.includes('/mobile-portrait/')),'Native portrait title artwork decoded');
  }else{
   const cover=page.locator('#stage #intro .cb-title-landscape');
   await cover.waitFor({state:'visible'});
   const art=await cover.evaluate(async el=>{
    const bg=getComputedStyle(el).backgroundImage;
    const url=bg.match(/url\(["']?(.*?)["']?\)/)?.[1];
    if(!url)return {bg,decoded:false};
    const img=new Image();img.src=url;await img.decode();return {bg,decoded:img.naturalWidth>0};
   });
   assert.ok(art.decoded&&art.bg.includes('/starbell/assets/garden/title-bell-sanctuary.webp'),'Landscape CSS title artwork decoded: '+art.bg);
  }
  const manifest=await page.evaluate(async()=>await(await fetch(document.querySelector('link[rel=manifest]').href)).json());
  assert.equal(manifest.scope,'/starbell/');
  assert.equal(manifest.start_url,'/starbell/');
  await page.locator('#intro-start').click();
  await page.locator('#intro-slot-list [data-slot="slot1"]').click();
  const intro=page.locator('#cb-player-first-intro');
  await intro.waitFor({state:'visible',timeout:20000});
  await intro.getByRole('button',{name:lang==='zh'?'碰一下小铃':'Touch the little bell',exact:true}).click();
  await intro.getByRole('button',{name:lang==='zh'?'去找那只猫':'Find the other cat',exact:true}).click();
  await intro.waitFor({state:'detached'});
  await page.waitForFunction(()=>window.__CAT_BOND_STARTED__&&window.__game?.scene==='yard',{timeout:45000});
  assert.equal(await page.evaluate(()=>State.save().ok),true);
  assert.equal(await page.evaluate(()=>State.listSaveSlots().find(s=>s.id==='slot1').exists),true);
  const before=await page.evaluate(keys=>({old:keys.map(k=>localStorage.getItem(k)),resume:sessionStorage.getItem('catbond_resume_slot_v1'),rpg:localStorage.getItem('starbell_web_catbond_save_slots_v1')}),oldKeys);
  assert.deepEqual(before.old,oldKeys.map(k=>'legacy-sentinel-'+k));
  assert.equal(before.resume,'legacy-resume');
  assert.ok(before.rpg);
  await page.reload({waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.__CAT_BOND_READY__&&window.CatBondResonance);
  assert.equal(await page.evaluate(()=>State.listSaveSlots().find(s=>s.id==='slot1').readable),true,'New RPG slot survives reload');
  await page.locator('#intro-continue').click();
  await page.locator('#intro-slot-list [data-slot="slot1"]').click();
  await page.waitForFunction(()=>window.__CAT_BOND_STARTED__&&window.__game?.scene==='yard'&&State.activeSlot()==='slot1',{},{timeout:20000});
  assert.equal(await page.evaluate(()=>State.S.cats[0]?.species),'jinjc','Saved protagonist restored');
  const after=await page.evaluate(keys=>keys.map(k=>localStorage.getItem(k)),oldKeys);
  assert.deepEqual(after,before.old);
  await page.waitForFunction(()=>!!window.MorrowwishSocialShare);
  assert.deepEqual(leaks,[],'No legacy resource or cloud API path may escape the alias');
  assert.deepEqual(errors,[],'No browser runtime errors');
  assert.deepEqual(failed,[],'No missing alias resources');
  console.log('Official route browser PASS',lang,device.viewport, 'save isolation and reload');
  await ctx.close();
 }
}finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
