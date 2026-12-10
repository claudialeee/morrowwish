// Focused browser acceptance for map gates, canonical labels and clear scrims.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
const origin=process.env.MOBILE_PLAYTEST_ORIGIN||'http://127.0.0.1:8765';
const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
try{
  for(const [width,height,lang] of [[1180,760,'zh'],[390,844,'en']]){
    const page=await browser.newPage({viewport:{width,height},isMobile:width<500,hasTouch:width<500});
    await page.goto(origin+'/cat-bond/?lang='+lang,{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>!!window.__game&&!!window.UI&&!!window.WorldMap);
    const result=await page.evaluate(()=>{
      document.getElementById('intro-start').click();UI.closeAll();
      const W=WorldMap,S=State.S;
      const cats=[State.makeCat('tangyuan')];cats[0].level=1;
      S.cats=cats;S.battlePrefs={...(S.battlePrefs||{}),teamUids:cats.map(c=>c.uid)};
      S.worldmap={current:'home',unlocked:{home:true},regions:{}};
      W.isUnlocked('home');
      UI.openMapChooser();
      const panel=document.getElementById('panel');
      const row=id=>panel.querySelector('[data-region="'+id+'"]');
      const before=!!row('sakura')?.disabled;
      const initialHint=row('sakura')?.textContent;
      const initialNames=W.REGIONS.map(r=>row(r.id)?.querySelector('strong')?.textContent?.trim());
      const english=window.MorrowwishI18n?.get?.()!=='zh';
      const expectedNames=W.REGIONS.map(r=>english?r.sub:r.name);
      const clear=el=>{
        const s=getComputedStyle(el);
        return s.backgroundColor==='rgba(0, 0, 0, 0)'&&s.backgroundImage==='none'&&s.backdropFilter==='none';
      };
      const mainClear=clear(panel);
      const helpClear=clear(document.getElementById('battle-help'));
      const viewer=document.createElement('div');viewer.id='cb-duo-viewer';document.body.append(viewer);
      const viewerClear=clear(viewer);viewer.remove();
      S.worldmap.regions.home.explored=.64;
      W.refreshUnlocks();UI.openMapChooser();
      const after=!row('sakura')?.disabled;
      const laterLocked=!!row('creek')?.disabled;
      const nextHint=row('creek')?.textContent;
      const expectedPrev=english?W.REGIONS[1].sub:W.REGIONS[1].name;
      return {before,after,laterLocked,initialNames,expectedNames,initialHint,nextHint,expectedPrev,mainClear,helpClear,viewerClear};
    });
    assert.ok(result.before&&result.after&&result.laterLocked,JSON.stringify(result));
    assert.deepEqual(result.initialNames,result.expectedNames);
    assert.ok(result.initialHint.includes(result.expectedNames[0]));
    assert.ok(result.nextHint.includes(result.expectedPrev));
    assert.ok(result.mainClear&&result.helpClear&&result.viewerClear,JSON.stringify(result));
    console.log('PASS map UI '+width+' '+lang);
    await page.close();
  }
}finally{await browser.close();}
