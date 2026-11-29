import assert from 'node:assert/strict';
import fs from 'node:fs';
const config=JSON.parse(fs.readFileSync('vercel.json','utf8'));
const main='https://morrowwish.pages.dev',wide='https://cat-bond-preview.morrowwish.pages.dev',portrait='https://starbell-portrait-preview.morrowwish.pages.dev';
const rewrite=input=>{
 const url=new URL(input,'https://morrowwish.vercel.app');
 for(const rule of config.rewrites){
  const match=new RegExp('^'+rule.source+'$').exec(url.pathname);
  if(!match||rule.has?.some(h=>h.type!=='query'||url.searchParams.get(h.key)!==h.value))continue;
  const target=new URL(rule.destination.replace(/\$(\d+)/g,(_,i)=>match[Number(i)]||''));
  target.search=url.search;return target.href;
 }
 throw Error('No route '+input);
};
for(const [input,expected] of [
 ['/starbell/',wide+'/starbell/'],
 ['/starbell/?mode=portrait&lang=zh',portrait+'/starbell/?mode=portrait&lang=zh'],
 ['/starbell/?mode=landscape&lang=en',wide+'/starbell/?mode=landscape&lang=en'],
 ['/starbell/assets/a.webp?v=9',wide+'/starbell/assets/a.webp?v=9'],
 ['/starbell/js/resonance/integration-entry.mjs',wide+'/starbell/js/resonance/integration-entry.mjs'],
 ['/starbell/_shared/audio/a.ogg',wide+'/starbell/_shared/audio/a.ogg'],
 ['/starbell/_api/cloud-save',wide+'/starbell/_api/cloud-save'],
 ['/starbell/preview-version.json',wide+'/starbell/preview-version.json'],
 ['/starbell?lang=zh',main+'/starbell?lang=zh'],
 ['/api/starbell-preview-session',main+'/api/starbell-preview-session'],
 ['/api/summary',main+'/api/summary'],
 ['/cat-bond/assets/a.webp',main+'/cat-bond/assets/a.webp'],
 ['/studio-insights/',main+'/studio-insights/'],
 ['/',main+'/']
])assert.equal(rewrite(input),expected,input);
assert.equal(config.headers[0].headers.find(h=>h.key==='X-Morrowwish-Edge-Route').value,'starbell-static-v1');
assert.ok(config.rewrites.every(r=>!r.destination.includes('vercel.app')),'No rewrite loop');
console.log('PASS: public-domain route contract (14 cases); direct CDN, original mode, API and legacy fallback preserved.');
