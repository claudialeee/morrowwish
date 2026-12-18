import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {handleCasefilesRequest as serve} from '../src/casefiles-access.js';
const host='https://morrowwish.pages.dev', base='/casefiles/empty-wedding-boat/';
const key='1234567890abcdef';
const hash=code=>createHash('sha256').update('mw-casefiles-v1:empty-wedding-boat:'+code).digest('hex');
const story=Object.fromEntries(['start','a','b'].map(k=>[k+'.html','<h1>SECRET:'+k+'</h1>']));
const call=(p,opt={},data={...story,accessHash:hash(key)},env={CASEFILES_ACCESS_SHA256:data.accessHash})=>serve(new Request(host+p,opt),env,data);
const post=(code,extra)=>({method:'POST',headers:{Origin:host,'Content-Type':'application/x-www-form-urlencoded',...extra},body:new URLSearchParams({code})});
for(const p of ['/', '/vip/', '/vip/auth', '/vip/content/a.js', '/api/session','/casefiles-other/'])assert.equal(await call(p),null);
for(const p of ['/casefiles','/casefiles/',base.slice(0,-1)])assert.equal((await call(p)).headers.get('Location'),base);
assert.equal((await call('/casefiles/other/')).status,404);
assert.equal((await call(base+'wrong.html')).status,404);
assert.equal((await call(base+'unlock',post(key),story)).status,503);
assert.match(await (await call(base)).text(),/提取码/);
for(const name of ['start.html','a.html','b.html']){
  const no=await call(base+name);assert.equal(no.status,303);assert.equal(no.headers.get('Location'),base);
  assert.equal((await call(base+name,{headers:{Cookie:'vip_cookie=test'}})).status,303);
}
assert.equal((await call(base+'unlock')).status,405);
assert.equal((await call(base+'unlock',post(key+key))).status,401);
assert.equal((await call(base+'unlock',post('0000000000000000'))).status,401);
assert.equal((await call(base+'unlock',post(''))).status,401);
assert.equal((await call(base+'unlock',post('0'.repeat(650)))).status,413);
assert.equal((await call(base+'unlock',post(key,{Origin:'https://other.example'}))).status,403);
assert.equal((await call(base+'unlock',post(key,{Origin:'https://morrowwish.vercel.app'}))).status,303);
const login=await call(base+'unlock',post(key.toUpperCase()));
assert.equal(login.status,303);assert.equal(login.headers.get('Location'),base+'start.html');
assert.match(login.headers.get('Set-Cookie'),/; Path=\/casefiles\/empty-wedding-boat\/; Max-Age=28800; HttpOnly; Secure; SameSite=Strict$/);
const cookie=login.headers.get('Set-Cookie').split(';')[0];
for(const f of ['start','a','b']){
  const yes=await call(base+f+'.html',{headers:{Cookie:cookie}});
  assert.equal(yes.status,200);assert.equal(await yes.text(),'<h1>SECRET:'+f+'</h1>');
  assert.match(yes.headers.get('Cache-Control'),/no-store/);assert.match(yes.headers.get('X-Robots-Tag'),/noindex/);
  const head=await call(base+f+'.html',{method:'HEAD',headers:{Cookie:cookie}});assert.equal(await head.text(),'');
}
assert.equal((await call(base+'start.html',{headers:{Cookie:cookie}},{...story,accessHash:hash('00000000000000000000000000000000')})).status,303);
assert.equal((await call(base+'start.html',{headers:{Cookie:cookie}},story,{CASEFILES_ACCESS_SHA256:hash(key)})).status,200);
console.log('casefiles authorization, isolation, cookies, rotation, form origin, no-store, and fail-closed tests passed');


// Full catalog contract uses the packaged contents, not dummy role pages.
const {CASEFILES_CONTENT}=await import('../src/casefiles-content.js');
const {CASEFILES_VIEWS}=await import('../src/casefiles-views.js');
const c=(p,opt={},env={CASEFILES_ACCESS_SHA256:hash(key)})=>serve(new Request(host+p,opt),env,CASEFILES_CONTENT,CASEFILES_VIEWS);
const home='/casefiles/',library=home+'library/';
assert.equal((await c('/vip/')),null);
assert.equal((await c('/casefiles')).headers.get('Location'),home);
const landing=await c(home);
assert.equal(landing.status,200);assert.match(await landing.text(),/name="code"/);
assert.equal((await c(library)).headers.get('Location'),home);
assert.equal((await c(home+'unlock',post(key,{Origin:'https://other.example'}))).status,403);
assert.equal((await c(home+'unlock',post('incorrect'))).status,401);
assert.equal((await c(home+'unlock',post(key.toUpperCase()))).headers.get('Location'),library);
const session=await c(home+'unlock',post(key)), ck=session.headers.get('Set-Cookie').split(';')[0];
assert.match(session.headers.get('Set-Cookie'),/; Path=\/casefiles\/; Max-Age=28800; HttpOnly; Secure; SameSite=Strict$/);
const authenticated={headers:{Cookie:ck}};
const shelf=await c(library,authenticated);
assert.equal(shelf.status,200);
const shelfMarkup=await shelf.text();
assert.equal(CASEFILES_CONTENT.catalog.length,24);
assert.equal(new Set(CASEFILES_CONTENT.catalog.map(x=>x.slug)).size,24);
for(const entry of CASEFILES_CONTENT.catalog){
  assert.ok(shelfMarkup.includes(entry.title));
  assert.ok(shelfMarkup.includes(entry.route));
  const [noA,noB]=await Promise.all(['a.html','b.html'].map(f=>c(entry.route+f)));
  assert.equal(noA.headers.get('Location'),home);
  assert.equal(noB.headers.get('Location'),home);
  assert.equal((await c(entry.route+'a.html',{headers:{Cookie:'vip_cookie='+key}})).headers.get('Location'),home);
  assert.equal((await c(entry.route,authenticated)).headers.get('Location'),entry.route+'start.html');
  const pages=await Promise.all(['start.html','a.html','b.html'].map(f=>c(entry.route+f,authenticated)));
  for(const page of pages){assert.equal(page.status,200);assert.match(page.headers.get('Cache-Control'),/no-store/);}
  const [start,a,b]=await Promise.all(pages.map(x=>x.text()));
  assert.ok(start.includes('a.html')&&start.includes('b.html'));
  assert.match(a,/const DATA=/);
  assert.match(b,/const DATA=/);
  assert.notEqual(a,b);
  assert.equal((await c(entry.route+'read.html',authenticated)).status,404);
}
assert.equal((await c(base+'unlock',post(key))).headers.get('Location'),base+'start.html');
assert.equal((await c('/casefiles/c99/a.html',authenticated)).status,404);
assert.equal((await c('/casefiles/casefiles-payload-01.js')).status,404);
assert.equal((await c(home+'unlock',{...post(key),body:new URLSearchParams({code:key,next:'https://another.example'})})).headers.get('Location'),library);
console.log('All 24 catalog entries: stable routes, two private roles, shared case-only cookie, no editor/raw assets, and no redirect to external hosts.');
