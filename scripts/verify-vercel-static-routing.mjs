// Bounded, read-only production verification; never repeat a campaign playtest.
import assert from 'node:assert/strict';
import fs from 'node:fs';
const pin=JSON.parse(fs.readFileSync('scripts/starbell-production-pin.json','utf8'));
const pages='https://morrowwish.pages.dev',official='https://morrowwish.vercel.app';
const get=(origin,route)=>fetch(origin+route,{redirect:'manual',signal:AbortSignal.timeout(15000)});
const version='/starbell/release-version.json';
let ready=false;
for(let attempt=0;attempt<8;attempt++){
  try{
    const responses=await Promise.all([pages,official].map(origin=>get(origin,version+'?qa=production-'+pin.sha+'-'+attempt)));
    for(const response of responses){
      assert.equal(response.status,200);
      const data=await response.json();
      assert.equal(data.sha,pin.sha);
      assert.equal(data.environment,'production');
    }
    ready=true;break;
  }catch(error){console.log('Production version not converged:',error.message);if(attempt<7)await new Promise(r=>setTimeout(r,2500));}
}
assert.ok(ready,'Production release not live on both domains');
for(const mode of ['portrait','landscape']){
  const route='/starbell/?mode='+mode+'&qa=production-'+pin.sha;
  const [a,b]=await Promise.all([get(pages,route),get(official,route)]);
  assert.equal(a.status,200);assert.equal(b.status,200);
  const [x,y]=await Promise.all([a.text(),b.text()]);
  assert.equal(x,y);assert.ok(x.includes('data-source-sha="'+pin.sha+'"'));
  assert.ok(x.includes('data-release-environment="production"'));
}
const media='/starbell/assets/combat/ritual-luna-casting.webp?qa='+pin.sha;
const [a,b]=await Promise.all([get(pages,media),get(official,media)]);
assert.equal(a.status,200);assert.equal(b.status,200);
assert.match(b.headers.get('content-type')||'',/^image\//);
assert.deepEqual(Buffer.from(await a.arrayBuffer()),Buffer.from(await b.arrayBuffer()));
assert.equal((await get(official,'/starbell/_api/cloud-save')).status,403);
assert.equal((await get(official,'/api/summary?days=7')).status,401);
console.log('PRODUCTION VERIFIED:',pin.sha,'both official orientations, media and API isolation');
