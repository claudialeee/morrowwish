import assert from 'node:assert/strict';
import {readdirSync,readFileSync} from 'node:fs';
import {layouts} from '../public/cat-bond/js/resonance/world-exploration.mjs';
import {REGIONAL_BOSSES} from '../public/cat-bond/js/resonance/regional-bosses.mjs';
import {campaign} from '../public/cat-bond/js/resonance/campaign.mjs';
const legacy=/森林巨兽|Rootbound Guardian|云海幻兽|Gale Wyrm|镜影守卫|Mirror Guardian|星辰守卫|Star Guardian|根须守卫|Root guardian|风切守卫|Gale guardian/i;
const root=new URL('../public/cat-bond/js/',import.meta.url);
for(const e of readdirSync(root,{recursive:true,withFileTypes:true})){
 if(!e.isFile()||!/\.(m?js)$/.test(e.name))continue;
 const file=e.parentPath+'/'+e.name;
 assert.ok(!legacy.test(readFileSync(file,'utf8')),'Stale player-facing boss label: '+file);
}
for(const [id,op] of Object.entries({forest:'battle:root-guardian',sky:'battle:gale-guardian',library:'battle:mirror-guardian',starfall:'battle:star-guardian'}))assert.deepEqual(layouts[id].features[op].slice(2),REGIONAL_BOSSES[id].name,id);
for(const id of ['starfall:F-02','starfall:F-03']){
 const line=campaign.scenes.find(s=>s.id===id).lines[0].text;
 assert.ok(line.zh.includes(REGIONAL_BOSSES.starfall.name[0])&&line.en.includes(REGIONAL_BOSSES.starfall.name[1]),id);
}
console.log('All runtime JS checked for legacy boss names; bilingual map and dialogue names match.');
if(!process.env.STARBELL_ASSET_BROWSER)process.exit(0);
const {chromium}=await import('playwright');
const browser=await chromium.launch({headless:true});
const origin=process.env.CAT_BOND_SMOKE_ORIGIN||'http://127.0.0.1:8765';
try{
 for(const lang of ['zh','en']){
  const page=await browser.newPage({viewport:{width:390,height:844}});
  await page.route('**/__boss_dialogue_qa',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><meta name="viewport" content="width=device-width"><main class="res-host"></main>'}));
  await page.route('**/assets/npc/yahe-painted.webp*',r=>r.request().url().includes('portraitRetry=')?r.continue():r.abort());
  await page.route('**/assets/npc/baikan-painted.webp*',r=>r.abort());
  await page.route('**/assets/mobile-portrait/story-cloud-tea-seated.webp*',r=>r.abort());
  await page.goto(origin+'/__boss_dialogue_qa');
  await page.evaluate(async lang=>{
   const {mountDialogue}=await import('/cat-bond/js/resonance/dialogue-ui.mjs');
   const {campaign}=await import('/cat-bond/js/resonance/campaign.mjs');
   const root=document.querySelector('.res-host');
   const lines=[{speaker:'yahe',text:{zh:'芽禾',en:'Fern'}},{speaker:'baikan',text:{zh:'白羽',en:'Ivy'}},{speaker:'yahe',text:{zh:'再次发言',en:'Fern again'}}];
   let cursor=0;
   let current={id:'forest:R-01',title:{zh:'测试',en:'Test'},lines,choices:[]};
   const view=()=>({current,cursor,lineReady:true,objective:[],choice:null});
   const engine={view,nextLine:()=>{cursor++;return {ok:true,state:{}}}};
   const resolvePortrait=id=>'/cat-bond/assets/npc/'+id+'-painted.webp';
   let dialogue=mountDialogue({root,engine,campaign,language:()=>lang,resolvePortrait,onPersist:()=>{}});
   window.cursor=()=>cursor;
   window.openLookout=()=>{dialogue.dispose();current=campaign.scenes.find(s=>s.id==='sky:S-04');cursor=0;root.dataset.scene=current.id;dialogue=mountDialogue({root,engine,campaign,language:()=>lang,resolvePortrait,onPersist:()=>{}})};
  },lang);
  const portrait=page.locator('.res-portrait');
  await page.waitForFunction(()=>{const i=document.querySelector('.res-portrait');return !i.hidden&&i.naturalWidth>0&&i.src.includes('portraitRetry=')});
  await page.locator('.res-visible-next').click();
  await page.waitForFunction(()=>!!document.querySelector('.res-dialogue').dataset.portraitError,null,{timeout:12000});
  assert.equal(await portrait.evaluate(i=>i.hidden),true,'Broken portrait must not leave a blank frame');
  assert.equal(await page.locator('.res-visible-next').isEnabled(),true);
  await page.locator('.res-visible-next').click();
  assert.equal(await portrait.evaluate(i=>!i.hidden&&i.complete&&i.naturalWidth>0&&i.src.includes('portraitRetry=')),true,'Repeated speaker must reuse the already decoded image, including a successful retry');
  await page.evaluate(()=>window.openLookout());
  assert.equal(await page.locator('.res-line').isVisible(),false);
  await page.getByRole('button',{name:lang==='zh'?'坐到暮铃身边吃罐罐':'Sit with Luna and share fish',exact:true}).click();
  await page.locator('.sky-lookout-view[data-painting-ready="true"]').waitFor();
  assert.match(await page.locator('.sky-lookout-painting').getAttribute('src'),/cloud-lookout\.jpg$/);
  await page.locator('.res-line').waitFor({state:'visible'});
  assert.equal(await page.evaluate(()=>window.cursor()),0);
  const first=await page.locator('.res-line').textContent();
  await page.locator('.res-visible-next').click();
  assert.equal(await page.evaluate(()=>window.cursor()),1);
  assert.notEqual(await page.locator('.res-line').textContent(),first);
  await page.close();
 }
 console.log('Bilingual portrait retry, unavailable portrait and cloud fallback passed.');
}finally{await browser.close();}
