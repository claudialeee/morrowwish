import fs from 'node:fs';
import assert from 'node:assert/strict';
import './test-vercel-static-routing.mjs';
import {handleCasefilesRequest} from '../src/casefiles-access.js';
import {CASEFILES_CONTENT} from '../src/casefiles-content.js';
import {CASEFILES_VIEWS} from '../src/casefiles-views.js';
const home=fs.readFileSync('public/index.html','utf8');
const rpg=home.match(/<section[^>]*id="rpg"[\s\S]*?<\/section>/)[0];
for(const mode of ['portrait','landscape'])assert.ok(rpg.includes('https://morrowwish.vercel.app/starbell/?mode='+mode));
assert.doesNotMatch(rpg,/pages\.dev/);
assert.ok(fs.statSync('public/art/starbell-cover.webp').size>10000);
assert.match(home,/href="\/cat-bond\/"/);
const source=fs.readFileSync('src/worker.js','utf8')
  .replace('import {handleCasefilesRequest} from "./casefiles-access.js";','')
  .replace('import {CASEFILES_CONTENT} from "./casefiles-content.js";','')
  .replace('import {CASEFILES_VIEWS} from "./casefiles-views.js";','')
  .replace(/^import \{api\} from "\.\/analytics\.js";\r?\n/m,'const api=()=>new Response("api");\n')
  .replace(/^import \{handleVipRequest\} from "\.\/vip-access\.js";\r?\n/m,'const handleVipRequest=async request=>{const p=new URL(request.url).pathname;if(p==="/vip/status")return Response.json({authorized:false});if(p.startsWith("/vip/content/"))return new Response("Access code required",{status:401});return null;};\n');
assert.doesNotMatch(source,/^import \{handleVipRequest\}/m);
assert.match(source,/const vip=await handleVipRequest\(request,env\);/);
const worker=new Function('handleCasefilesRequest','CASEFILES_CONTENT','CASEFILES_VIEWS',source.replace('export default','return '))(handleCasefilesRequest,CASEFILES_CONTENT,CASEFILES_VIEWS);
const env={CASEFILES_SHORT_ACCESS_SHA256:'a'.repeat(64),CASEFILES_SESSION_KEY:'b'.repeat(64),ASSETS:{fetch:async()=>new Response('static bytes')}};
const request=p=>new Request('https://morrowwish.pages.dev'+p);
assert.equal(await (await worker.fetch(request('/starbell/?mode=portrait'),env,{})).text(),'static bytes');
assert.equal(await (await worker.fetch(request('/starbell/assets/a.webp'),env,{})).text(),'static bytes');
assert.equal((await worker.fetch(request('/starbell?lang=zh'),env,{})).headers.get('location'),'/starbell/?lang=zh');
assert.equal((await worker.fetch(request('/starbell/_api/cloud-save'),env,{})).status,403);
assert.deepEqual(await (await worker.fetch(request('/vip/status'),env,{})).json(),{authorized:false});
assert.equal((await worker.fetch(request('/vip/content/cat-bond/'),env,{})).status,401);
assert.equal(await (await worker.fetch(request('/cat-bond/'),env,{})).text(),'static bytes');
const locked=await worker.fetch(request('/casefiles/empty-wedding-boat/a.html'),env,{});
assert.equal(locked.status,303);
assert.equal(locked.headers.get('location'),'/casefiles/?next=%2Fcasefiles%2Fempty-wedding-boat%2Fa.html');
const caseLanding=await worker.fetch(request('/casefiles/'),env,{});
assert.equal(caseLanding.status,200);
assert.match(await caseLanding.text(),/name="code"/);
assert.equal((await worker.fetch(request('/casefiles/c24/b.html'),env,{})).headers.get('location'),'/casefiles/?next=%2Fcasefiles%2Fc24%2Fb.html');
console.log('PASS: both official entries, static routing, legacy game and API isolation');
