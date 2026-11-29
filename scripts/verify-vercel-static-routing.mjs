// Low-cost end-to-end verification of the actual Vercel configuration.
import assert from 'node:assert/strict';
const site='https://morrowwish.vercel.app',wide='https://cat-bond-preview.morrowwish.pages.dev',portrait='https://starbell-portrait-preview.morrowwish.pages.dev';
const get=async (origin,path,opts={})=>fetch(origin+path,{redirect:'manual',signal:AbortSignal.timeout(15000),...opts});
const marker='starbell-static-v1';
async function check(path,origin,kind){
 const [actual,expected]=await Promise.all([get(site,path),get(origin,path)]);
 assert.equal(actual.status,200,path);assert.equal(expected.status,200,path+' origin');
 assert.equal(actual.headers.get('x-morrowwish-edge-route'),marker,'Vercel rewrite config is not live');
 assert.deepEqual(Buffer.from(await actual.arrayBuffer()),Buffer.from(await expected.arrayBuffer()),path+' byte equality');
 if(kind==='media'){assert.match(actual.headers.get('content-type')||'',/^image\//);assert.match(actual.headers.get('cache-control')||'',/max-age=[1-9]\d*/);}
 if(kind==='version')assert.match(actual.headers.get('cache-control')||'',/no-store|no-cache|max-age=0/);
 console.log('Verified same public URL, direct origin bytes: '+path);
}
const probe=await get(site,'/starbell/preview-version.json',{method:'HEAD'});
if(probe.headers.get('x-morrowwish-edge-route')!==marker)throw Error('Vercel routing change is not activated. Existing Cloudflare proxy remains available; do not report direct route as deployed.');
await check('/starbell/preview-version.json',wide,'version');
await check('/starbell/preview-version.json?mode=portrait',portrait,'version');
await check('/starbell/?lang=en&mode=landscape&qa=cdn-route',wide,'html');
await check('/starbell/?lang=zh&mode=portrait&qa=cdn-route',portrait,'html');
await check('/starbell/assets/combat/ritual-luna-casting.webp',wide,'media');
const api=await get(site,'/api/summary?days=7');assert.equal(api.status,401,'Private analytics remains protected');
const isolation=await get(site,'/starbell/_api/cat-bond-cloud-save');assert.equal(isolation.status,403,'Preview cannot access cloud saves');
const slash=await get(site,'/starbell?lang=zh');assert.ok([301,302,307,308].includes(slash.status));
assert.equal(new URL(slash.headers.get('location'),site).origin,site,'No redirect to pages.dev');
console.log('PASS: public CDN rewrite, cache, exact bytes, both orientations and API isolation.');
