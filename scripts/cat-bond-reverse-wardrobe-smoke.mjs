import assert from 'node:assert/strict';
import fs from 'node:fs';
import {chromium} from 'playwright';

const proposal=JSON.parse(fs.readFileSync('docs/reviews/cat-bond-duo-appearance-map-20261128.json','utf8'));
const matrix=fs.readFileSync('docs/reviews/cat-bond-duo-appearance-matrix-20261128.md','utf8');
const expected=Object.fromEntries(proposal.roles.map(r=>[r.id,r.look]));
assert.equal(Object.keys(expected).length,33);
assert.equal(Object.keys(proposal.looks).length,13);
for(const look of Object.values(proposal.looks))assert.ok(fs.existsSync(look.asset),look.asset);
const groups=matrix.split('\n').filter(l=>/^\| (dark|elec|fire|grass|light|water)\+/.test(l));
assert.equal(groups.length,21);
let count=0,covered=0,stageMatches=0;
for(const line of groups){
  const cells=line.split('|').map(s=>s.trim());
  const key=cells[1], stages=cells.slice(3,6);
  assert.equal(stages.length,3);
  const pairs=[];
  for(let i=0;i<proposal.roles.length;i++)for(let j=i+1;j<proposal.roles.length;j++){
    const a=proposal.roles[i],b=proposal.roles[j];
    if([a.element,b.element].sort().join('+')===key)pairs.push([a.look,b.look].sort().join('+'));
  }
  count+=pairs.length;
  for(const cell of stages){
    const parsed=cell.match(/^([A-Z]) \+ ([A-Z]) · \[(\d+)\/(\d+)\]/);
    assert.ok(parsed,cell);
    const [,a,b,n,d]=parsed;
    const matching=pairs.filter(k=>k===[a,b].sort().join('+')).length;
    assert.equal(pairs.length,Number(d),key);
    assert.equal(matching,Number(n),key+' '+cell);
    if(matching)covered++;
    stageMatches+=matching;
  }
}
assert.equal(count,528);
assert.equal(covered,58);
assert.equal(stageMatches,100);
console.log('WORK APPEARANCE MATRIX',JSON.stringify({pairs:count,coveredStages:covered,totalStages:63,matchingPairStages:stageMatches,totalPairStages:count*3,fullMatch:false}));
const browser=await chromium.launch({headless:true});
try{
 for(const viewport of [{width:390,height:844},{width:1280,height:720}]){
  const page=await browser.newPage({viewport});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://127.0.0.1:8765/cat-bond/',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.CatBondArtworkStatus?.duoMatchedArtLoaded===13,null,{timeout:45000});
  const actual=await page.evaluate(()=>{
    const status=window.CatBondArtworkStatus;
    const entries=GameData.SPECIES.map(sp=>({id:sp.id,element:Skills.elementOf(sp.id),look:status.duoMatchedSpecies[sp.id],desc:sp.desc,translated:CatBondI18n.toEnglish(sp.desc)}));
    const images=entries.map(r=>{
      const cv=document.createElement('canvas');cv.width=160;cv.height=160;
      CatArt.renderCatThumb(cv,GameData.speciesById(r.id));
      const data=cv.getContext('2d').getImageData(0,0,cv.width,cv.height).data;
      let alpha=0;for(let i=3;i<data.length;i+=4)if(data[i]>70)alpha++;
      return {id:r.id,alpha,url:cv.toDataURL()};
    });
    return {entries,images,loaded:status.duoMatchedArtLoaded,failed:status.duoMatchedArtFailed,keys:CatBondPremiumCinematics.keys};
  });
  assert.equal(actual.loaded,13);assert.equal(actual.failed,0);
  assert.deepEqual(Object.fromEntries(actual.entries.map(r=>[r.id,r.look])),expected);
  assert.deepEqual(Object.fromEntries(actual.entries.map(r=>[r.id,r.element])),Object.fromEntries(proposal.roles.map(r=>[r.id,r.element])));
  for(const entry of actual.entries){
    assert.equal(entry.desc,proposal.looks[entry.look].appearance_zh+'。');
    assert.ok(!/[\u4e00-\u9fff]/.test(entry.translated),entry.id+' translation');
  }
  assert.equal(actual.keys.length,21);
  assert.ok(actual.images.every(x=>x.alpha>100),'all character portraits visible');
  assert.equal(new Set(actual.images.map(x=>x.url)).size,13,'13 distinct painted appearances');
  assert.deepEqual(errors,[]);
  await page.close();
 }
}finally{await browser.close();}
console.log('REVERSE WARDROBE BROWSER CHECK PASSED (not an assertion of full cinematic identity matching)');
