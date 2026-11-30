// Real browser acceptance of the production media transform; no full gameplay,
 // deployment, or external analytics. Only stage the two games and shared files.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {spawn} from 'node:child_process';
import {createServer} from 'node:net';
import {chromium} from 'playwright';
import {stageCatMedia} from './stage-cat-media.mjs';
const root=fs.mkdtempSync(path.join(os.tmpdir(),'mw-media-browser-'));
let server,browser;
try{
 for(const entry of fs.readdirSync('public',{withFileTypes:true})){
  if(entry.isFile()||['cat-bond','pawsibly-innocent','audio','art','icons','fonts'].includes(entry.name)){
   fs.cpSync(path.join('public',entry.name),path.join(root,entry.name),{recursive:true});
  }
 }
 const map=stageCatMedia(root);
 const listen=createServer();
 await new Promise(r=>listen.listen(0,'127.0.0.1',r));
 const port=listen.address().port;await new Promise(r=>listen.close(r));
 const origin='http://127.0.0.1:'+port;
 server=spawn('python3',['-m','http.server',String(port),'--bind','127.0.0.1','--directory',root],{stdio:'ignore'});
 for(let i=0;i<40;i++){try{if((await fetch(origin+'/cat-bond/')).ok)break;}catch{}if(i===39)throw Error('Local fixture server unavailable');await new Promise(r=>setTimeout(r,100));}
 browser=await chromium.launch({headless:true,args:['--no-sandbox']});
 const context=await browser.newContext({viewport:{width:390,height:844}});
 await context.route('**/*',route=>{
  const u=new URL(route.request().url());
  if(u.origin!==origin)return route.abort();
  if(u.pathname.startsWith('/api/'))return route.fulfill({status:204,body:''});
  return route.continue();
 });
 const cat=await context.newPage();
 const errors=[];cat.on('pageerror',e=>errors.push(e.message));
 await cat.goto(origin+'/cat-bond/',{waitUntil:'load',timeout:40000});
 await cat.waitForFunction(()=>window.CatBondPremiumCinematics?.ready===true,null,{timeout:15000});
 const first='/cat-bond/assets/mobile-portrait/duo/fire-water-tier-1.webp';
 const second='/cat-bond/assets/mobile-portrait/duo/fire-water-tier-2.webp';
 await cat.evaluate(()=>window.CatBondPremiumCinematics.preparePortrait('fire+water',1));
 await cat.waitForFunction(()=>window.CatBondPremiumCinematics.portraitReady('fire+water',1),null,{timeout:12000});
 const loaded=await cat.evaluate(()=>window.CatBondPremiumCinematics.preparePortrait('fire+water',1).im.src);
 assert.equal(new URL(loaded).pathname,map[first]);
 await cat.route('**'+map[second],route=>route.abort());
 await cat.evaluate(()=>window.CatBondPremiumCinematics.preparePortrait('fire+water',2));
 await cat.waitForFunction(()=>window.CatBondPremiumCinematics.portraitReady('fire+water',2),null,{timeout:12000});
 assert.equal(new URL(await cat.evaluate(()=>window.CatBondPremiumCinematics.preparePortrait('fire+water',2).im.src)).pathname,second);
 const coin=await cat.locator('#hud .cb-gold-coin').getAttribute('src');
 assert.equal(coin,map['/cat-bond/assets/gold-coin.svg']);
 assert.deepEqual(errors,[]);
 await cat.close();
 const audio='/audio/cat-happy-clappy.ogg';
 const paw=await context.newPage();
 await paw.goto(origin+'/pawsibly-innocent/',{waitUntil:'load',timeout:40000});
 await paw.waitForFunction(()=>document.getElementById('catRecordedMusic')?.readyState>=2&&window.__PAWSIBLY_TEST__?.getState(),null,{timeout:15000});
 assert.equal(new URL(await paw.locator('#catRecordedMusic').evaluate(el=>el.currentSrc)).pathname,map[audio]);
 await paw.close();
 const fallback=await context.newPage();
 await fallback.route('**'+map[audio],route=>route.abort());
 await fallback.goto(origin+'/pawsibly-innocent/',{waitUntil:'load',timeout:40000});
 await fallback.waitForFunction(()=>document.getElementById('catRecordedMusic')?.readyState>=2,null,{timeout:15000});
 assert.equal(new URL(await fallback.locator('#catRecordedMusic').evaluate(el=>el.currentSrc)).pathname,audio);
 await fallback.close();
 console.log('PASS: real Chromium loaded hashed portrait and audio assets; both recover through stable URLs when aliases are unavailable. No production traffic.');
}finally{
 if(browser)await browser.close();
 if(server)server.kill();
 fs.rmSync(root,{recursive:true,force:true});
}
