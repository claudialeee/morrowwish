// Isolated real DOM/CSS/art test; the full campaign separately verifies actual progression.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {mkdir} from 'node:fs/promises';
const origin=process.env.CAT_BOND_SMOKE_ORIGIN||'http://127.0.0.1:8765';
const browser=await chromium.launch({headless:true});
const out='artifacts/starbell-dialogue-camera';await mkdir(out,{recursive:true});
try{
 for(const [name,width,height,touch] of [['desktop',1280,800,false],['phone',390,844,true],['small-phone',320,568,true],['landscape',844,390,true]])for(const lang of ['zh','en']){
 const context=await browser.newContext({viewport:{width,height},hasTouch:touch,isMobile:touch});
 const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
 try{
 const index=await (await context.request.get(origin+'/cat-bond/')).text();
 const links=[...index.matchAll(/<link[^>]+rel="stylesheet"[^>]+href="([^"]+)"/g)].map(m=>'<link rel="stylesheet" href="/cat-bond/'+m[1]+'">').join('');
 assert.ok(links.includes('rpg-portrait.css'));
 await page.route(origin+'/__tea_qa',route=>route.fulfill({contentType:'text/html',body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1">'+links+'<style>html,body{margin:0;width:100%;height:100%}#stage{position:relative!important;width:100vw!important;height:100dvh!important;max-width:none!important;max-height:none!important;transform:none!important}</style><div id="stage"><div class="cb-story-overlay is-visible res-host" data-scene="sky:S-04"></div></div>'}));
 await page.goto(origin+'/__tea_qa');
 await page.evaluate(async lang=>{
 const {mountDialogue}=await import('/cat-bond/js/resonance/dialogue-ui.mjs');
 const {campaign}=await import('/cat-bond/js/resonance/campaign.mjs');
 const scene=campaign.scenes.find(s=>s.id==='sky:S-04');let cursor=0,choice=null;
 const engine={view:()=>({current:scene,cursor,choice,lineReady:cursor<scene.lines.length,objective:[]}),nextLine:()=>{cursor++;return {ok:true,state:{}}},choose:id=>{choice=id;return {ok:true,state:{}}}};
 window.teaCursor=()=>cursor;
 mountDialogue({root:document.querySelector('.res-host'),engine,campaign,language:()=>lang,resolvePortrait:()=>null,onPersist:()=>{}});
 },lang);
 const press=l=>touch?l.tap():l.click();
 const next=page.locator('.res-visible-next');
 await press(page.getByRole('button',{name:lang==='zh'?'坐到暮铃身边':'Sit beside Luna',exact:true}));
 await page.locator('.sky-lookout-view[data-painting-ready="true"]').waitFor();
 const im=page.locator('.sky-lookout-painting');assert.match(await im.getAttribute('src'),height>width?/story-cloud-tea-seated\.webp$/:/cloud-lookout\.jpg$/);
 for(let i=0;i<3;i++){
 const proof=await page.locator('.res-host').evaluate(root=>{const s=root.querySelector('.sky-lookout-view'),p=root.querySelector('.res-dialogue'),im=s.querySelector('img'),n=root.querySelector('.res-visible-next'),a=s.getBoundingClientRect(),b=p.getBoundingClientRect(),c=n.getBoundingClientRect();return {fit:getComputedStyle(im).objectFit,loaded:im.naturalWidth>0,apart:a.bottom<=b.top+1||a.right<=b.left+1,artHeight:a.height,artWidth:a.width,buttonHeight:c.height,hit:document.elementFromPoint(c.x+c.width/2,c.y+c.height/2)===n,inside:c.bottom<=innerHeight+1&&c.top>=0,hidden:root.querySelector('.res-portrait').hidden};});
 assert.ok(proof.fit==='contain'&&proof.loaded&&proof.apart&&proof.artHeight>100&&proof.artWidth>100&&proof.buttonHeight>=43&&proof.hit&&proof.inside&&proof.hidden,name+' '+lang+' '+JSON.stringify(proof));
 if(i===0)await page.screenshot({path:out+'/tea-'+name+'-'+lang+'.png'});
 await press(next);assert.equal(await page.evaluate(()=>window.teaCursor()),i+1);
 }
 await press(page.getByRole('button',{name:lang==='zh'?'陪她喝茶':'Share some tea',exact:true}));
 await press(next);assert.equal(await page.evaluate(()=>window.teaCursor()),4);
 assert.deepEqual(errors,[]);console.log('TEA UI PASS',name,lang);
 }finally{await context.close();}
 }
}finally{await browser.close();}
