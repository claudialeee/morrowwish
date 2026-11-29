import fs from 'node:fs';
import assert from 'node:assert/strict';
const cfg=JSON.parse(fs.readFileSync('vercel.json','utf8'));
assert.equal(cfg.rewrites[0].source,'/starbell/(.*)');
assert.equal(cfg.rewrites[0].destination,'https://cat-bond-preview.morrowwish.pages.dev/starbell/$1');
assert.equal(cfg.rewrites[1].source,'/starbell');
assert.equal(cfg.rewrites[1].destination,'https://cat-bond-preview.morrowwish.pages.dev/starbell');
assert.deepEqual(cfg.rewrites.at(-1),{source:'/(.*)',destination:'https://morrowwish.pages.dev/$1'});
const home=fs.readFileSync('public/index.html','utf8');
const rpg=home.match(/<section[^>]*id="rpg"[\s\S]*?<\/section>/)[0];
assert.equal((rpg.match(/href="https:\/\/morrowwish\.vercel\.app\/starbell\/"/g)||[]).length,2);
assert.doesNotMatch(rpg,/pages\.dev/);
assert.match(home,/href="\/cat-bond\/"/);
assert.match(rpg,/data-starbell-mode="responsive"/);
console.log('Official path routes ahead of catchall; legacy games preserved.');

// Test the actual production Worker, not only Vercel config source.
const source=fs.readFileSync('src/worker.js','utf8').replace('import {api} from "./analytics.js";','const api=()=>new Response("api");');
const worker=(await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'))).default;
const requests=[],original=globalThis.fetch;
globalThis.fetch=async(url,options)=>{requests.push({url:String(url),options});return new Response('game html',{headers:{'Content-Type':'text/html','Set-Cookie':'untrusted=1'}})};
try{
 const env={ASSETS:{fetch:async()=>new Response('homepage')}};
 const root=await worker.fetch(new Request('https://morrowwish.pages.dev/starbell/?lang=zh&utm_source=chatgpt.com'),env,{});
 assert.equal(await root.text(),'game html');assert.equal(requests[0].url,'https://cat-bond-preview.morrowwish.pages.dev/starbell/?lang=zh&utm_source=chatgpt.com');assert.equal(root.headers.get('set-cookie'),null);
 await worker.fetch(new Request('https://morrowwish.pages.dev/starbell/assets/a.webp'),env,{});assert.equal(requests[1].url,'https://cat-bond-preview.morrowwish.pages.dev/starbell/assets/a.webp');
 assert.equal((await worker.fetch(new Request('https://morrowwish.pages.dev/starbell'),env,{})).headers.get('location'),'/starbell/');
 assert.equal((await worker.fetch(new Request('https://morrowwish.pages.dev/starbell/',{method:'POST'}),env,{})).status,405);
 assert.equal(await (await worker.fetch(new Request('https://morrowwish.pages.dev/cat-bond/'),env,{})).text(),'homepage');
 assert.match((await worker.fetch(new Request('https://morrowwish.pages.dev/'),env,{})).headers.get('cache-control'),/no-store/);
}finally{globalThis.fetch=original;}
console.log('Production Worker official Starbell route PASS');
