import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const browser=await chromium.launch({headless:true});
try{
 const context=await browser.newContext();
 const url='http://127.0.0.1:8765/cat-bond/?lang=en';
 await context.route('**/*',r=>new URL(r.request().url()).origin==='http://127.0.0.1:8765'?r.continue():r.abort());
 async function tab(){const p=await context.newPage();await p.goto(url);await p.waitForFunction(()=>!!window.__CAT_BOND_READY__);return p;}
 const A=await tab(), B=await tab();
 assert.equal(await A.evaluate(()=>State.startNewGame('slot1')),true);
 await A.evaluate(()=>{State.S.coins=101;if(!State.save().ok)throw Error('A initial save');});
 assert.equal(await B.evaluate(()=>State.startNewGame('slot2')),true);
 await B.evaluate(()=>{State.S.coins=202;if(!State.save().ok)throw Error('B initial save');});
 // Chromium delivers localStorage updates across renderers asynchronously. Wait for
 // actual observed state before the next intentionally interleaved write.
 await A.waitForFunction(()=>State.getSaveSlot('slot2')?.data?.state?.coins===202);
 assert.equal(await A.evaluate(()=>{State.S.coins=111;return State.save().ok}),true);
 await B.waitForFunction(()=>State.getSaveSlot('slot1')?.data?.state?.coins===111);
 assert.deepEqual(await B.evaluate(()=>[State.getSaveSlot('slot1').data.state.coins,State.getSaveSlot('slot2').data.state.coins]),[111,202]);
 await A.reload();await A.waitForFunction(()=>!!window.__CAT_BOND_READY__);
 assert.equal(await A.evaluate(()=>State.activeSlot()),'slot1');
 assert.equal(await A.evaluate(()=>State.loadSlot('slot1')),true);
 const C=await tab();assert.equal(await C.evaluate(()=>State.loadSlot('slot1')),true);
 assert.equal(await A.evaluate(()=>{State.S.coins=301;return State.save().ok}),true);
 await C.waitForFunction(()=>State.getSaveSlot('slot1')?.data?.state?.coins===301);
 assert.equal(await C.evaluate(()=>{State.S.coins=999;return State.save().reason}),'save_conflict');
 await B.waitForFunction(()=>State.getSaveSlot('slot1')?.data?.state?.coins===301);
 assert.equal(await B.evaluate(()=>State.deleteSaveSlot('slot1',{confirmed:true}).ok),true);
 await A.waitForFunction(()=>State.getSaveSlot('slot1')===null);
 assert.equal(await A.evaluate(()=>State.save().reason),'save_conflict');
 assert.equal(await B.evaluate(()=>State.getSaveSlot('slot1')),null);
 assert.equal(await B.evaluate(()=>State.startNewGame('slot1')),true);
 await A.waitForFunction(()=>State.getSaveSlot('slot1')!==null);
 assert.equal(await A.evaluate(()=>State.save().reason),'save_conflict');
 console.log('Real Chromium shared-origin tab isolation, stale revision and tombstone PASS');
}finally{await browser.close();}
