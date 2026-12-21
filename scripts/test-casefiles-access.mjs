import vm from 'node:vm';
import {gunzipSync} from 'node:zlib';
import {isDeepStrictEqual} from 'node:util';
import assert from 'node:assert/strict';
import {createHash,randomBytes} from 'node:crypto';
import {readFileSync,readdirSync} from 'node:fs';
import {createRequire} from 'node:module';
import {handleCasefilesRequest as serve} from '../src/casefiles-access.js';
import {runContentCheck} from './check-casefiles12-content.mjs';
import {runSaveCheck} from './test-casefiles12-save.mjs';
import {steadyViolations} from './casefiles-steady-check.mjs';
runContentCheck(); // twelve-case content rules; exits non-zero on any flag
runSaveCheck(); // twelve-case progress survives re-packs; exits non-zero on any failure
const host='https://morrowwish.pages.dev', base='/casefiles/empty-wedding-boat/';
const key='Fixture8'; // Synthetic fixture, never deployed.
const hash=code=>createHash('sha256').update('mw-casefiles-short-v2:'+code).digest('hex');
const envFor=(code=key)=>({CASEFILES_SHORT_ACCESS_SHA256:hash(code),CASEFILES_SESSION_KEY:hash('fixture-signing/'+code)});
const story=Object.fromEntries(['start','a','b'].map(k=>[k+'.html','<h1>SECRET:'+k+'</h1>']));
const call=(p,opt={},data=story,env=envFor())=>serve(new Request(host+p,opt),env,data);
const post=(code,extra)=>({method:'POST',headers:{Origin:host,'Content-Type':'application/x-www-form-urlencoded',...extra},body:new URLSearchParams({code})});
for(const p of ['/', '/vip/', '/vip/auth', '/vip/content/a.js', '/api/session','/casefiles-other/'])assert.equal(await call(p),null);
for(const p of ['/casefiles','/casefiles/',base.slice(0,-1)])assert.equal((await call(p)).headers.get('Location'),base);
assert.equal((await call('/casefiles/other/')).status,404);
assert.equal((await call(base+'wrong.html')).status,404);
assert.equal((await call(base+'unlock',post(key),story,{})).status,503);
assert.match(await (await call(base)).text(),/提取码/);
for(const name of ['start.html','a.html','b.html']){
  const no=await call(base+name);assert.equal(no.status,303);assert.equal(no.headers.get('Location'),base);
  assert.equal((await call(base+name,{headers:{Cookie:'vip_cookie=test'}})).status,303);
}
assert.equal((await call(base+'unlock')).status,405);
assert.equal((await call(base+'unlock',post(key+key))).status,401);
assert.equal((await call(base+'unlock',post('0123456789abcdef'))).status,401);
assert.equal((await call(base+'unlock',post(''))).status,401);
assert.equal((await call(base+'unlock',post('0'.repeat(650)))).status,413);
assert.equal((await call(base+'unlock',post(key,{Origin:'https://other.example'}))).status,403);
assert.equal((await call(base+'unlock',post(key,{Origin:'https://morrowwish.vercel.app'}))).status,303);
const login=await call(base+'unlock',post(key));
assert.equal(login.status,303);assert.equal(login.headers.get('Location'),base+'start.html');
assert.match(login.headers.get('Set-Cookie'),/; Path=\/casefiles\/empty-wedding-boat\/; Max-Age=28800; HttpOnly; Secure; SameSite=Strict$/);
const cookie=login.headers.get('Set-Cookie').split(';')[0];
for(const f of ['start','a','b']){
  const yes=await call(base+f+'.html',{headers:{Cookie:cookie}});
  assert.equal(yes.status,200);assert.equal(await yes.text(),'<h1>SECRET:'+f+'</h1>');
  assert.match(yes.headers.get('Cache-Control'),/no-store/);assert.match(yes.headers.get('X-Robots-Tag'),/noindex/);
  const head=await call(base+f+'.html',{method:'HEAD',headers:{Cookie:cookie}});assert.equal(await head.text(),'');
}
assert.equal((await call(base+'start.html',{headers:{Cookie:cookie}},story,envFor('Rotated8'))).status,303);
assert.equal((await call(base+'start.html',{headers:{Cookie:cookie}},story,envFor())).status,200);
console.log('casefiles authorization, isolation, cookies, rotation, form origin, no-store, and fail-closed tests passed');


// Full catalog contract uses the packaged contents, not dummy role pages.
const {CASEFILES_CONTENT}=await import('../src/casefiles-content.js');
const {CASEFILES_VIEWS}=await import('../src/casefiles-views.js');
const c=(p,opt={},env=envFor())=>serve(new Request(host+p,opt),env,CASEFILES_CONTENT,CASEFILES_VIEWS);
const home='/casefiles/',library=home+'library/';
assert.equal((await c('/vip/')),null);
assert.equal((await c('/casefiles')).headers.get('Location'),home);
const landing=await c(home);
assert.equal(landing.status,200);assert.match(await landing.text(),/name="code"/);
assert.equal((await c(library)).headers.get('Location'),home+'?next='+encodeURIComponent(library));
assert.equal((await c(home+'unlock',post(key,{Origin:'https://other.example'}))).status,403);
assert.equal((await c(home+'unlock',post('incorrect'))).status,401);
assert.equal((await c(home+'unlock',post(key.toUpperCase()))).status,401);
const session=await c(home+'unlock',post(key)), ck=session.headers.get('Set-Cookie').split(';')[0];
assert.match(session.headers.get('Set-Cookie'),/; Path=\/; Max-Age=28800; HttpOnly; Secure; SameSite=Strict$/);
const authenticated={headers:{Cookie:ck}};
const shelf=await c(library,authenticated);
assert.equal(shelf.status,200);
const shelfMarkup=await shelf.text();
assert.ok(CASEFILES_CONTENT.catalog.length>=24,'catalog must keep the original library');
assert.equal(new Set(CASEFILES_CONTENT.catalog.map(x=>x.slug)).size,CASEFILES_CONTENT.catalog.length);
for(const entry of CASEFILES_CONTENT.catalog){
  assert.ok(shelfMarkup.includes(entry.title));
  assert.ok(shelfMarkup.includes(entry.route));
  const [noA,noB]=await Promise.all(['a.html','b.html'].map(f=>c(entry.route+f)));
  assert.equal(noA.headers.get('Location'),home+'?next='+encodeURIComponent(entry.route+'a.html'));
  assert.equal(noB.headers.get('Location'),home+'?next='+encodeURIComponent(entry.route+'b.html'));
  assert.equal((await c(entry.route+'a.html',{headers:{Cookie:'vip_cookie='+key}})).headers.get('Location'),home+'?next='+encodeURIComponent(entry.route+'a.html'));
  assert.equal((await c(entry.route,authenticated)).headers.get('Location'),entry.route+'start.html');
  const pages=await Promise.all(['start.html','a.html','b.html'].map(f=>c(entry.route+f,authenticated)));
  for(const page of pages){assert.equal(page.status,200);assert.match(page.headers.get('Cache-Control'),/no-store/);}
  const [start,a,b]=await Promise.all(pages.map(x=>x.text()));
  assert.ok(start.includes('a.html')&&start.includes('b.html'));
  assert.equal((start.match(/href="\/casefiles\/library\/"/g)||[]).length,1,'single case-library return');
  assert.match(a,/const DATA=/);
  assert.match(b,/const DATA=/);
  assert.notEqual(a,b);
  for (const page of [start,a,b]) {
    assert.doesNotMatch(page,/内容提示|逼婚与债务胁迫|无需历史常识|无血腥/,'No spoiler notices: '+entry.slug);
  }

  assert.equal((await c(entry.route+'read.html',authenticated)).status,404);
}
assert.equal((await c(base+'unlock',post(key))).headers.get('Location'),base+'start.html');
assert.equal((await c('/casefiles/c99/a.html',authenticated)).status,404);
assert.equal((await c('/casefiles/casefiles-payload-01.js')).status,404);
assert.equal((await c(home+'unlock',{...post(key),body:new URLSearchParams({code:key,next:'https://another.example'})})).headers.get('Location'),library);
// Remote invite link: role survives unlock, bad role ignored, no code in link.
{
  const invite=await c(home+'c02/start.html?role=b');
  assert.equal(invite.status,303);
  assert.equal(invite.headers.get('Location'),home+'?next='+encodeURIComponent(home+'c02/start.html?role=b'));
  const joined=await c(home+'unlock',{method:'POST',headers:{Origin:host,'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({code:key,next:home+'c02/start.html?role=b'})});
  assert.equal(joined.headers.get('Location'),home+'c02/start.html?role=b');
  const badRole=await c(home+'unlock',{method:'POST',headers:{Origin:host,'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({code:key,next:home+'c02/start.html?role=x'})});
  assert.equal(badRole.headers.get('Location'),home+'c02/start.html');
  const startPage=await (await c(home+'c02/start.html?role=b',authenticated)).text();
  assert.doesNotMatch(startPage,/邀搭档查乙本 · 发链接/);
  assert.doesNotMatch(startPage,/扫码|二维码/);
  const rolePage=await (await c(home+'c02/a.html',authenticated)).text();
  assert.match(rolePage,/就按这个往下查/);
  assert.match(rolePage,/方向对了，就差那条能钉住它的证物/);
  assert.doesNotMatch(rolePage,/这一幕，你在现场/);
  console.log('Remote invite role preservation and interaction layer passed.');
}
console.log('All '+CASEFILES_CONTENT.catalog.length+' catalog entries: stable routes, two private roles, shared case-only cookie, no editor/raw assets, and no redirect to external hosts.');

const testShort='Test7qK2'; // Synthetic fixture, never deployed.
const aliasEnv=envFor(testShort);
assert.equal((await c(home+'unlock',post(testShort))).status,401);
assert.equal((await c(home+'unlock',post(testShort.toLowerCase()),aliasEnv)).status,401);
assert.equal((await c(home+'unlock',post(testShort+'!'),aliasEnv)).status,401);
assert.equal((await c(home+'unlock',post(testShort),{CASEFILES_SHORT_ACCESS_SHA256:'invalid'})).status,503);
assert.equal((await c(home+'unlock',post(testShort,{Origin:'https://another.example'}),aliasEnv)).status,403);
const shortResponse=await c(home+'unlock',post(testShort),aliasEnv);
assert.equal(shortResponse.status,303);
const shortSet=shortResponse.headers.get('Set-Cookie');
assert.ok(!shortSet.includes(testShort),'short alias is never written to the cookie');
assert.match(shortSet,/=v3\.\d+\.[a-f0-9]{64}; Path=\/; Max-Age=28800; HttpOnly; Secure; SameSite=Strict$/);
const scoped=shortSet.split(';')[0], shortCookie={headers:{Cookie:scoped}};
assert.equal((await c(library,shortCookie,aliasEnv)).status,200);
assert.equal((await c('/casefiles/c24/a.html',shortCookie,aliasEnv)).status,200);
assert.equal((await c('/vip/',shortCookie,aliasEnv)),null);
assert.equal((await c('/casefiles/c24/a.html',shortCookie,{})).status,503);
assert.equal((await c('/casefiles/c24/a.html',{headers:{Cookie:scoped+'a'}},aliasEnv)).status,303);
assert.equal((await c('/casefiles/c24/a.html',{headers:{Cookie:scoped.split('.')[0]+'.1.'+scoped.split('.')[2]}},aliasEnv)).status,303);
assert.equal((await c('/casefiles/c24/a.html',{headers:{Cookie:scoped.split('=')[0]+'='+testShort}},aliasEnv)).status,303);
assert.equal((await c('/casefiles/c24/a.html',authenticated,aliasEnv)).status,303);
assert.equal((await c(base+'unlock',post(key.toUpperCase()),aliasEnv)).status,401);
assert.equal((await c(base+'unlock',post(testShort),aliasEnv)).headers.get('Location'),base+'start.html');
const legacyShort=await call(base+'unlock',post(testShort),story,aliasEnv);
assert.equal(legacyShort.status,303);
assert.equal((await call(base+'a.html',{headers:{Cookie:legacyShort.headers.get('Set-Cookie').split(';')[0]}},story,aliasEnv)).status,200);
console.log('Short-code alias binding, signed session, rotation, single-case redemption, wrong case and VIP isolation passed.');


// The obsolete binding cannot enable long-code logins or legacy sessions.
const obsoleteLong='0123456789abcdef';
const obsoleteBinding={CASEFILES_ACCESS_SHA256:hash(obsoleteLong)};
for(const path of [home,'/casefiles12/',base]){
  assert.equal((await c(path+'unlock',post(obsoleteLong),{...aliasEnv,...obsoleteBinding})).status,401,path);
  assert.equal((await c(path+'unlock',post(testShort),{...aliasEnv,...obsoleteBinding})).status,303,path);
  assert.equal((await c(path+'unlock',post(testShort),obsoleteBinding)).status,503,path);
}
const oldCookie={headers:{Cookie:scoped.split('=')[0]+'='+obsoleteLong}};
assert.equal((await c('/casefiles/c24/a.html',oldCookie,aliasEnv)).status,303);
assert.equal((await c('/casefiles12/library/',oldCookie,aliasEnv)).status,303);
assert.equal((await call(base+'a.html',oldCookie,story,aliasEnv)).status,303);
console.log('Short-only access: long codes and legacy sessions refused on all casefiles entries.');

// No fixed code: only the configured binding unlocks. Any 64-hex literal embedded in the
// Worker sources (every top-level src/*.js, as build-pages inlines them) is treated as a would-be built-in verifier; a random probe code is routed
// to it through a test-only SHA-256 stub, and must be refused on every unlock entry.
// The positive control routes a second probe to the configured verifier and must unlock,
// proving the stub reaches the grant path. Codes are random per run and never printed.
{
  const ALNUM='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  const randomCode=()=>Array.from(randomBytes(8),b=>ALNUM[b%62]).join('');
  const buyer=randomCode(), buyerEnv=envFor(buyer);
  const moduleSource=readFileSync(new URL('../src/casefiles-access.js',import.meta.url),'utf8');
  const srcDir=new URL('../src/',import.meta.url);
  const workerSources=readdirSync(srcDir).filter(f=>f.endsWith('.js')).map(f=>readFileSync(new URL(f,srcDir),'utf8')).join('\n');
  const embedded=[...new Set((workerSources.match(/(?<![0-9a-fA-F])[0-9a-fA-F]{64}(?![0-9a-fA-F])/g)||[]).map(x=>x.toLowerCase()))];
  const routes=new Map(), subtle=globalThis.crypto.subtle, realDigest=subtle.digest;
  const route=target=>{let probe;do probe=randomCode();while(probe===buyer||routes.has('mw-casefiles-short-v2:'+probe));routes.set('mw-casefiles-short-v2:'+probe,target);return probe;};
  Object.defineProperty(subtle,'digest',{configurable:true,writable:true,value:async function(alg,data){
    const routed=routes.get(new TextDecoder().decode(data));
    return routed?Uint8Array.from(Buffer.from(routed,'hex')).buffer:realDigest.call(subtle,alg,data);
  }});
  // Tripwire, not proof: the module itself imports nothing and reads no process env. The
  // Pages build (scripts/build-pages.mjs) still joins it into one scope with other sources.
  assert.doesNotMatch(moduleSource,/^\s*import\b|\bimport\s*\(|\brequire\s*\(|\bprocess\.env\b/m,'casefiles access module must not import or read process env');
  // Library, twelve-case, single-case (catalog router) and the legacy single-case branch (no views).
  const entries=[[home,code=>c(home+'unlock',post(code),buyerEnv)],['/casefiles12/',code=>c('/casefiles12/unlock',post(code),buyerEnv)],
    [base,code=>c(base+'unlock',post(code),buyerEnv)],[base+' (legacy)',code=>call(base+'unlock',post(code),story,buyerEnv)]];
  try{
    const control=route(hash(buyer));
    for(const [name,unlock] of entries){
      assert.equal((await unlock(control)).status,303,name+' stubbed control reaches the configured verifier');
      for(const [i,literal] of embedded.entries()){
        const probe=route(literal);
        assert.equal((await unlock(probe)).status,401,name+' embedded literal #'+i+' must not unlock');
      }
    }
  }finally{delete subtle.digest;}
  assert.equal(subtle.digest,realDigest,'digest stub removed');
}
console.log('No fixed code: only the configured verifier unlocks the casefiles entries.');

// Actual paid puzzle contract: every answer, reason, reciprocal code and review is playable.
{
const candidate=true;
const names=CASEFILES_CONTENT.catalog.map(x=>x.slug);
const errors=[],warnings=[],summary={cases:0,pages:0,scripts:0,questions:0,hashMatches:0,codePairs:0,reviews:0,noTypingRoles:0};
const fail=(id,desc)=>errors.push(id+': '+desc);
const warn=(id,desc)=>warnings.push(id+': '+desc);
const check=(ok,id,desc)=>{if(!ok)fail(id,desc);return !!ok};
function hash(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return(h>>>0).toString(16).padStart(8,'0')}
const legacyNorm=s=>s.normalize('NFKC').trim().replace(/[\s，。！？、,.!?]/g,'');
const v6Norm=s=>s.normalize('NFKC').toLowerCase().replace(/[\s，,。！？]/g,'');
const currentNorm=s=>String(s||'').toUpperCase().replace(/[^A-Z0-9㐀-鿿]/g,'');
const compact=s=>String(s||'').normalize('NFKC').replace(/[\s，。！？、,.!?；;：:]/g,'');
const dataOf=h=>JSON.parse(h.match(/const DATA\s*=\s*(\{[\s\S]*?\});?\s*\n/)[1]);
const endOf=d=>JSON.parse(Buffer.from(d.reveal,'base64').toString('utf8'));
function flattenVisible(obj,output=[]){
  if(typeof obj==='string'){if(obj.length<12000&&!obj.startsWith('data:image')&&!obj.startsWith('<svg'))output.push(obj)}
  else if(Array.isArray(obj))obj.forEach(x=>flattenVisible(x,output));
  else if(obj&&typeof obj==='object')Object.entries(obj).filter(([k])=>!['image','art','kind','question','send','receive','receiveHash','id'].includes(k)).forEach(([,v])=>flattenVisible(v,output));
  return output
}
function storageArgs(html){
 const items={getItem:[],setItem:[],removeItem:[]};
 for(const m of html.matchAll(/localStorage\.(getItem|setItem|removeItem)\(\s*([^,\n\)]+)/g))items[m[1]].push(m[2].replace(/\s/g,'').replace(/"/g,"'"));
 return items
}
function bodyHook(start,id){
 check(/href=["']a\.html["']/.test(start)&&/href=["']b\.html["']/.test(start),id,'start page missing role links');
}
for(const name of names){
 try{
  const pages=JSON.parse(gunzipSync(Buffer.from(CASEFILES_CONTENT.cases[name].gzip,'base64')));
  check(isDeepStrictEqual(Object.keys(pages).sort(),['a.html','b.html','start.html']),name,'unexpected page count/roles');
  summary.cases++;
  for(const [file,html] of Object.entries(pages)){
    const id=name+'/'+file;
    check(/^<!doctype html>/i.test(html),id,'missing HTML doctype');
    summary.pages++;
    for(const m of html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)){try{new vm.Script(m[1],{filename:id});summary.scripts++}catch(e){fail(id,'JS syntax: '+e.message)}}
    if(candidate){
      check(!/内容提示|无需历史常识|无血腥|不宜计入首次体验|虚构案件 · 证物为原创情境复原/.test(html),id,'spoiler notice or stale boilerplate remains');
      if(file!=='start.html'){
        check(html.includes('href="/casefiles/library/"'),id,'role cannot return to directory');
        check(!/\bid=["'](?:proof|partnerProof|partnerEvidence)["']/.test(html),id,'mandatory literal evidence replay still rendered');
      }
    }
    if(file==='start.html')bodyHook(html,id)
  }
  const A=dataOf(pages['a.html']),B=dataOf(pages['b.html']),ea=endOf(A),eb=endOf(B),legacy=!!A.rounds;
  check(A.role==='A'&&B.role==='B',name,'A/B role mismatch');
  check(A.title===B.title,name,'A/B title mismatch');
  check(A.title===CASEFILES_CONTENT.cases[name].title,name,'catalog title does not match edited story title');
  if(name==='c11'){ // c22 story replaced 2026-12-17, old cover art retired
    const n=name.slice(1),path='/art/casefiles/'+name+'.webp';
    for(const html of Object.values(pages)) check(html.includes(path),name,'replacement art missing on start or role page');
    for(const html of [pages['a.html'],pages['b.html']]){
      const key=storageArgs(html).getItem[0];
      check(new RegExp('c?'+n+'[^\\s]*?(?:v[1-9]|rewrite|reissue)').test(key),name,'replacement case must not read old saves');
    }
  }

  check(A.hook===B.hook,name,'A/B hook mismatch');
  check(isDeepStrictEqual(ea,eb),name,'A/B reveal differs');
  check(legacy?ea.story?.length&&ea.story.every(x=>x.title?.trim()&&x.body?.trim()):ea.ending?.trim(),name,'missing ending story');
  check(Array.isArray(ea.review)&&ea.review.length===4,name,'review expected 4 entries');
  for(const [role,d,other,html,otherHtml] of [['A',A,B,pages['a.html'],pages['b.html']],['B',B,A,pages['b.html'],pages['a.html']]]){
    const id=name+'/'+role;
    if(check(!/\bid="(?:keyform|codeinput|key)"|const cfg=|接收复制的链接|给同桌扫码/.test(html),id,'obsolete manual handoff returned')){
      const legacyDirect=html.includes("s.step=v+1;v=s.step;save();render()");
      const modernDirect=html.includes("st.unlocked=view+1;save();show(st.unlocked)");
      check(legacy?legacyDirect:modernDirect,id,'correct submissions must advance locally');
      check(html.includes('等搭档答对，再一起进下一幕。'),id,'listening partner has no simple local prompt');
      summary.noTypingRoles++;
    }
    if(candidate)check((d.notice==='无'||!d.notice),id,'notice data not removed');
    if(ea.narrative){
      // Hidden fields must either be removed or actually consumed by the verdict renderer.
      check(/(?:end|e)\.narrative/.test(html),id,'narrative data exists but never displayed')
    }
    const keys=storageArgs(html);
    check(keys.getItem.length===1&&keys.setItem.length===1&&keys.getItem[0]===keys.setItem[0],id,'progress storage keys disagree: '+JSON.stringify(keys));
    if(legacy)check(/\$\('reset'\).onclick=\(\)=>\{[^\n]+s=fresh\(\);v=0;save\(\);/.test(html),id,'legacy reset not saved');
    else check(keys.removeItem.length===1&&keys.removeItem[0]===keys.getItem[0],id,'reset uses a different storage key');
    const st=d.rounds||d.stages,ott=other.rounds||other.stages;
    check(st.length===3,id,'expected three rounds');
    for(let i=0;i<st.length;i++){
      const s=st[i],o=ott[i],qid=id+'/round'+(i+1),q=s.question,recv=s.receive||s.receiveHash;
      if(check(!!q===((role==='A'&&i===0)||(role==='B'&&i===1)||i===2),qid,'turn structure unexpected')&&q){
        summary.questions++;
        const pre=legacy?role+'|'+i+'|':d.id+'|'+i+'|'+role+'|';
        const answers=(q.options||q.answers).map((x,n)=>legacy?{id:String(n),text:x}:x);
        const reasons=q.reasons.map((x,n)=>legacy?{id:String(n),text:x}:x);
        const a=answers.filter(x=>hash(pre+'a|'+x.id)===q.checkA),r=reasons.filter(x=>hash(pre+'r|'+x.id)===q.checkR);
        if(check(a.length===1,qid,'answer hash resolves to '+a.length+' options'))summary.hashMatches++;
        if(check(r.length===1,qid,'reason hash resolves to '+r.length+' options'))summary.hashMatches++;
        const ix=i===0?0:i===1?1:role==='A'?2:3;
        const entry=ea.review?.[ix];
        if(check(entry?.prompt?.trim()&&entry.answer?.trim()&&entry.reason?.trim()&&(entry.explain||entry.explanation)?.trim(),qid,'review entry incomplete or lacks explanatory text')){
          summary.reviews++;
          if(a[0]&&compact(entry.answer)!==compact(a[0].text))warn(qid,'review answer not verbatim option (check semantics): '+entry.answer+' / '+a[0].text);
          if(r[0]&&compact(entry.reason)!==compact(r[0].text))warn(qid,'review reason not verbatim selection (check semantics): '+entry.reason+' / '+r[0].text);
        }
      }
      if(check(!!recv===((role==='B'&&i===0)||(role==='A'&&i===1)||i===2),qid,'receive turn structure unexpected')&&recv){
        const h=legacy?hash(role+'|'+i+'|key|'+o.send):hash(d.id+'|'+i+'|receive|'+o.send);
        if(check(h===recv,qid,'incoming code does not match opposite role send'))summary.codePairs++;
        check(typeof o.send==='string'&&/^[A-Z0-9]{5,8}$/.test(o.send),qid,'sender code malformed');
      }
    }
  }
 }catch(e){fail(name,e.stack||e.message)}
}

  assert.deepEqual(errors,[],errors.join('\n'));
  assert.deepEqual(warnings,[],warnings.join('\n'));
  assert.ok(summary.scripts>=names.length*2,'every role must have an executable inline script');
  const {scripts,...contracts}=summary;
  assert.deepEqual(contracts,{cases:names.length,pages:names.length*3,questions:names.length*4,hashMatches:names.length*8,codePairs:names.length*4,reviews:names.length*4,noTypingRoles:names.length*2});
  console.log('All packaged puzzles, reveal parity, review explanations, progress reset, navigation and inline scripts verified.');
}


// Older dossier renderer must not throw when top-level scene/illustration are absent.
for (const role of ['a','b']) {
  const repaired=await (await c('/casefiles/c02/'+role+'.html',authenticated)).text();
  assert.ok(repaired.includes("(DATA.scene?.[docIndex]||DATA.stages[docIndex].scene||DATA.stages[docIndex].goal)"));
  assert.ok(repaired.includes("'+(d.illustration||'')+'"));
}
console.log('Case 02 legacy scene and illustration render fallbacks verified.');

for(const id of ['02','07','12','15'])for(const role of ['a','b']){
  const html=await(await c('/casefiles/c'+id+'/'+role+'.html',authenticated)).text();
  assert.ok(!html.includes('makeLab(p,DATA.id,DATA.role,docIndex);'), 'retired unrelated panel '+id+'/'+role);
}
const bellPage=await(await c('/casefiles/c03/b.html',authenticated)).text();
assert.ok(bellPage.includes("'镜水':['闷','闷']"),'c03 audio simulation must match revised clue');
console.log('Retired unrelated panels and snow-case audio mapping verified.');

// The twelve-case storefront is a real filtered catalog, not a client-side
// duplicate of the 24-case shelf. It must never link back to its own gate.
// A case packed by scripts/casefiles12-pack.mjs (content.selected) is rendered at
// serve time by the shared renderer; any other case keeps its legacy pages.
const TOP12=['c22','c13','c12','c02','c07','c15','c11','c04','c03','c23','c09','c25'];
const pack=await import('./casefiles12-pack.mjs');
const fnv=s=>{let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return(h>>>0).toString(16).padStart(8,'0')};
const escHTML=s=>String(s).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const inScript=s=>JSON.stringify(s).slice(1,-1).replace(/</g,'\\u003c');
const display12=slug=>String(TOP12.indexOf(slug)+1).padStart(2,'0');
// Player-visible numbers in the twelve-case collection are 1-12 display positions, never case IDs (c12, 案卷 22).
const visible12=html=>html.replace(/<script[\s\S]*?<\/script>/gi,' ').replace(/<style[\s\S]*?<\/style>/gi,' ').replace(/<[^>]+>/g,' ');
const caseNumbers12=(text,slug,where)=>{
  assert.doesNotMatch(text,/\bc\d{2}\b/i,where+' shows a case ID');
  for(const m of text.matchAll(/案卷\s*(\d+)/g))assert.equal(m[1],display12(slug),where+' shows 案卷 '+m[1]+', not its display number');
};
const BOOK={A:'甲本',B:'乙本'},ACTS=['第一幕','第二幕','第三幕'];
const rightText=(q,kind)=>q[kind].find(o=>o.correct===true).text;
const PACKED_FORBIDDEN=/mw-back|mw-replay|mw-pop|mw-readable|回首页|内容提示|剧透|提取码|验证码|校验码|口令码|扫码|二维码|证物台|钉住它的证物|就按这个往下查|showModal|role="dialog"|id="(?:keyform|codeinput|key|guide|start)"|(?<![.\w])(?:alert|prompt)\(|\bsend\b|\breceive(?:Hash)?\b|DATA\.stages/;
function packedContract(slug,json,pages){
  const id='casefiles12/'+slug,start=pages['start.html'];
  assert.match(start,/^<!doctype html>/i);
  assert.equal((start.match(/href="\/casefiles12\/library\/"/g)||[]).length,1,id+' start: one directory link');
  assert.ok(start.includes('<div class="index">案卷 '+display12(slug)+'</div>'),id+' start: display number');
  assert.ok(start.includes('href="a.html"')&&start.includes('href="b.html"'),id+' start: both role links');
  assert.ok(start.includes('<img src="cover.webp"'),id+' start: gated cover');
  assert.ok(start.includes(escHTML(json.title))&&start.includes(escHTML(json.genre))&&start.includes(escHTML(json.lead)),id+' start: title, genre, lead');
  for(const r of ['A','B'])assert.ok(start.includes('<b>'+escHTML(json.roles[r].name)+'</b><span class="tag">'+escHTML(json.roles[r].tag)+'</span>'),id+' start: role card '+r);
  const rules=[...start.matchAll(/<p class="rule">([^<]*)<\/p>/g)];
  assert.equal(rules.length,1,id+' start: one rule line');
  assert.ok([...rules[0][1]].length<=60,id+' start: rule line over 60 characters');
  assert.ok(start.includes('id="invite"')&&start.includes("'搭档邀你查'+book"),id+' start: invite highlight');
  assert.doesNotMatch(start,PACKED_FORBIDDEN,id+' start: forbidden pattern');
  const startScripts=[...start.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)];
  assert.equal(startScripts.length,1,id+' start: one inline script');
  new vm.Script(startScripts[0][1],{filename:id+'/start.html'});
  const data={};
  for(const [file,role] of [['a.html','A'],['b.html','B']]){
    const html=pages[file],rid=id+'/'+file,other=role==='A'?'B':'A';
    assert.match(html,/^<!doctype html>/i);
    const scripts=[...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)];
    assert.equal(scripts.length,1,rid+' one inline script');
    new vm.Script(scripts[0][1],{filename:rid});
    const line=/\nconst DATA=(\{.*\});\n/.exec(html);
    assert.ok(line,rid+' DATA must sit on one line');
    const d=JSON.parse(line[1]);data[role]=d;
    assert.equal(d.slug,slug);assert.equal(d.id,slug.slice(1));assert.equal(d.role,role);assert.equal(d.title,json.title);assert.equal(d.genre,json.genre);
    assert.equal(d.name,json.roles[role].name);assert.equal(d.partner,json.roles[other].name);assert.equal(d.identity,json.roles[role].identity);
    assert.equal(d.acts.length,3,rid+' three acts');
    const v2=pack.formatOf(json)===2;
    assert.equal(d.fmt,v2?2:1,rid+' format flag');assert.equal(d.lead,json.lead,rid+' lead for the case overview');
    d.acts.forEach((a,i)=>{
      const src=json.acts[i][role],qid=rid+' act'+(i+1);
      assert.equal(a.title,json.acts[i].title);assert.equal(a.scene,json.acts[i].scene||'');
      assert.deepEqual(a.card,{title:src.card.title,kind:src.card.kind,body:src.card.body},qid+' card');
      if(v2){
        assert.ok(!('question' in a)&&Array.isArray(a.questions)&&a.questions.length===2,qid+' two questions');
        a.questions.forEach((q,k)=>{
          const s=src.questions[k],pre=slug+'|'+i+'|'+role+'|q'+k+'|',kid=qid+' q'+(k+1);
          assert.deepEqual(Object.keys(q),['prompt','options','check'],kid+' carries no explain, needs or plaintext answer');
          assert.equal(q.prompt,s.prompt,kid+' own prompt');
          assert.equal(new Set(q.options.map(o=>o.id)).size,q.options.length,kid+' ids unique');
          assert.deepEqual(q.options.map(o=>o.text).sort(),s.options.map(o=>o.text).sort(),kid+' option texts');
          assert.ok(q.options.every(o=>Object.keys(o).join()==='id,text'),kid+' options carry no answer');
          const hits=q.options.filter(o=>fnv(pre+o.id)===q.check);
          assert.equal(hits.length,1,kid+' hash must match exactly one option');
          assert.equal(hits[0].text,rightText(s,'options'),kid+' hash names the authored answer');
        });
        return;
      }
      const q=a.question,pre=slug+'|'+i+'|'+role+'|';
      assert.ok(q&&q.prompt===src.question.prompt&&q.why===src.question.why,qid+' own question');
      assert.deepEqual(q.hints,src.question.hints,qid+' two hints');
      for(const [kind,list,check] of [['a','answers','checkA'],['r','reasons','checkR']]){
        assert.equal(new Set(q[list].map(o=>o.id)).size,q[list].length,qid+' '+list+' ids unique');
        assert.deepEqual(q[list].map(o=>o.text).sort(),src.question[list].map(o=>o.text).sort(),qid+' '+list+' texts');
        assert.ok(q[list].every(o=>Object.keys(o).join()==='id,text'),qid+' '+list+' carry no plaintext answer');
        const hits=q[list].filter(o=>fnv(pre+kind+'|'+o.id)===q[check]);
        assert.equal(hits.length,1,qid+' '+list+' hash must match exactly one option');
        assert.equal(hits[0].text,rightText(src.question,list),qid+' '+list+' hash names the authored answer');
      }
    });
    // Only this role's material is readable in the page; the recap is base64.
    const own=JSON.stringify(json.acts.map(a=>a[role]));
    for(const a of json.acts){
      const s=a[other],texts=v2?[s.card.title,s.card.body,...s.questions.flatMap(q=>[q.prompt,q.explain,...q.needs,...q.options.map(o=>o.text)])]
        :[s.card.title,s.card.body,s.question.prompt,s.question.why,s.question.explain,...s.question.hints,...s.question.answers.map(o=>o.text),...s.question.reasons.map(o=>o.text)];
      for(const t of texts){
        if(own.includes(inScript(t))||own.includes(t))continue;
        assert.ok(!html.includes(t)&&!html.includes(inScript(t)),rid+' leaks partner text: '+t.slice(0,30));
      }
    }
    if(v2)for(const a of json.acts)for(const q of a[role].questions)assert.ok(!html.includes(q.explain)&&!html.includes(inScript(q.explain)),rid+' explain must stay in the recap');
    const storage={getItem:[],setItem:[],removeItem:[]};
    for(const m of html.matchAll(/localStorage\.(getItem|setItem|removeItem)\(\s*([^,\n\)]+)/g))storage[m[1]].push(m[2].trim());
    assert.deepEqual(storage,{getItem:['k'],setItem:['k'],removeItem:['k']},rid+' storage only through get/put and the old-save cleanup');
    assert.equal((html.match(/localStorage/g)||[]).length,5,rid+' storage used only through get, put and the old-save scan');
    const used=new Set([...html.matchAll(/(?<![.\w])(get|put)\(([^,\)]+)/g)].map(m=>m[2].trim()));
    assert.deepEqual([...used].sort(),['KEY','NOTES','k'],rid+' only the progress key, the notes key and old saves');
    const keys=[...html.matchAll(/const KEY=[^;\n]*;/g)].map(m=>m[0]);
    assert.equal(keys.length,1,rid+' one KEY');
    assert.match(keys[0],/^const KEY='mw12:'\+DATA\.id\+':'\+DATA\.role,NOTES=KEY\+':notes';$/,rid+' version-free progress and notes keys without the case folder name');
    assert.equal((html.match(/id="reset"/g)||[]).length,1,rid+' one reset');
    assert.equal((html.match(/href="\/casefiles12\/library\/"/g)||[]).length,1,rid+' one directory link');
    assert.ok(html.includes('<span class="chip">'+BOOK[role]+' · '+escHTML(d.name)+'</span>'),rid+' role chip');
    assert.ok(html.includes('<a class="swap" href="start.html">换一本</a>'),rid+' swap link');
    assert.ok(html.includes('<img src="cover.webp"'),rid+' gated cover');
    // Title, then the cover, then the full case overview (lead + own identity), all in the page flow.
    assert.ok(html.includes('<h1>'+escHTML(json.title)+'</h1></header><div class="desk" id="desk"><div class="col-ev"><div class="hero"><img src="cover.webp"'),rid+' title sits above the cover, which opens the evidence column');
    assert.ok(html.includes('<h2 class="label" id="briefTitle">案件概要</h2><p class="lead">'+escHTML(json.lead)+'</p>')&&html.includes('<p class="who"><b>'+escHTML(d.name)+'</b><span>'+BOOK[role]+' · '+escHTML(json.roles[role].tag)+'</span></p><p>'+escHTML(d.identity)+'</p>'),rid+' full case overview under the cover');
    assert.ok(html.includes('<label for="notes">我的笔记</label>')&&/<textarea id="notes"[^>]*maxlength="4000"/.test(html)&&!/<details class="notes"/.test(html),rid+' notes are an always-open writable box');
    // The only pinned element is the desktop question column; phones get none.
    const desk=(html.match(/@media\(min-width:960px\)\{[\s\S]*?\}\}/)||[''])[0];
    assert.ok(/#ask\{position:sticky;/.test(desk)&&/grid-template-columns:/.test(desk),rid+' desktop: two columns with a sticky question column');
    assert.equal((html.match(/position:\s*(?:sticky|fixed)/g)||[]).length,1,rid+' one pinned element, desktop only');
    assert.doesNotMatch(html.replace(desk,''),/position:\s*(?:sticky|fixed)/,rid+' nothing pinned on phones');
    assert.doesNotMatch(html,/overflow(?:-y)?:\s*(?:auto|scroll)|max-height|briefBtn|task-grid|各答|两题/,rid+' no inner scroll areas, height caps or question counts');
    assert.ok(html.includes("'这一幕你要答的题'"),rid+' plain question heading');
    for(const s of ['id="progress"','id="task"','id="ask"','id="askCol"','id="desk"','id="verdict"','id="brief"','id="caseHead"',"form.id='quiz'","'answers'","'reasons'","hb.id='hintBtn'","ht.id='hintText'","fb.id='feedback'","'aria-live'",'等搭档也答对，再一起进下一幕。',"open.id='openReveal'","next.id='next'","confirm("])
      assert.ok(html.includes(s),rid+' missing '+s);
    assert.ok(!html.includes('class="rule"'),rid+' no rule text on role pages');
    assert.doesNotMatch(html,PACKED_FORBIDDEN,rid+' forbidden pattern');
  }
  const v2=pack.formatOf(json)===2;
  assert.ok(/<p class="rule">[^<]+<\/p>/.test(start),id+' start: play rule line');
  // Both roles answer their own, different questions in every act.
  for(let i=0;i<3;i++){
    const pa=v2?data.A.acts[i].questions.map(q=>q.prompt):[data.A.acts[i].question.prompt],pb=v2?data.B.acts[i].questions.map(q=>q.prompt):[data.B.acts[i].question.prompt];
    for(const p of pa)assert.ok(!pb.includes(p),id+' act'+(i+1)+' A and B ask the same question');
  }
  assert.equal(data.A.reveal,data.B.reveal,id+' A/B recap differ');
  const R=JSON.parse(Buffer.from(data.A.reveal,'base64').toString('utf8'));
  const fore=(json.reveal.foreshadow||[]).map(x=>({clue:x.clue,planted:x.planted,payoff:x.payoff}));
  if(v2){
    // v2 recap: the story is one narrative; no separate relations / timeline / motive.
    assert.deepEqual(Object.keys(R),['ending','foreshadow','review','credit'],id+' v2 recap fields');
    assert.equal(R.ending,json.reveal.ending);assert.equal(R.credit,json.credit);assert.deepEqual(R.foreshadow,fore);
    assert.equal(R.review.length,12,id+' twelve review entries');
    let n=0;
    for(let i=0;i<3;i++)for(const role of ['A','B'])json.acts[i][role].questions.forEach((q,k)=>{
      const x=R.review[n++];
      assert.equal(x.label,ACTS[i]+' · '+BOOK[role]+' · '+json.roles[role].name+' · '+['第一题','第二题'][k],id+' review order');
      assert.equal(x.prompt,q.prompt);assert.equal(x.explain,q.explain);assert.equal(x.answer,rightText(q,'options'),id+' review answer verbatim');
    });
    return;
  }
  assert.deepEqual(Object.keys(R),['ending','relations','timeline','motive','foreshadow','review','credit'],id+' recap fields');
  assert.equal(R.ending,json.reveal.ending);assert.equal(R.motive,json.reveal.motive);assert.equal(R.credit,json.credit);
  assert.deepEqual(R.relations,json.reveal.relations.map(x=>({who:x.who,text:x.text})));
  assert.deepEqual(R.timeline,json.reveal.timeline.map(x=>({when:x.when,what:x.what})));
  assert.deepEqual(R.foreshadow,fore);
  assert.equal(R.review.length,6,id+' six review entries');
  [[0,'A'],[0,'B'],[1,'A'],[1,'B'],[2,'A'],[2,'B']].forEach(([i,role],n)=>{
    const x=R.review[n],q=json.acts[i][role].question;
    assert.equal(x.label,ACTS[i]+' · '+BOOK[role]+' · '+json.roles[role].name,id+' review order');
    assert.equal(x.prompt,q.prompt);assert.equal(x.explain,q.explain);
    assert.equal(x.answer,rightText(q,'answers'),id+' review answer verbatim');
    assert.equal(x.reason,rightText(q,'reasons'),id+' review reason verbatim');
  });
}
{
  const root='/casefiles12/';
  const selected=TOP12;
  const gate=await(await c(root)).text();
  assert.doesNotMatch(gate,/id="mw-back"|回首页/);
  const invite=root+'c22/start.html?role=b';
  const bounced=await c(invite);
  const unlockURL=new URL(bounced.headers.get('Location'),host);
  assert.equal(unlockURL.pathname,root);
  assert.equal(unlockURL.searchParams.get('next'),invite);
  const inviteGate=await(await c(unlockURL.pathname+unlockURL.search)).text();
  assert.ok(inviteGate.includes('value="'+invite+'"'));
  const inviteLogin=await c(root+'unlock',{...post(key),body:new URLSearchParams({code:key,next:invite})});
  assert.equal(inviteLogin.headers.get('Location'),invite);
  assert.equal((await c(root+'unlock',{...post(key),body:new URLSearchParams({code:key,next:root+'c24/a.html'})})).headers.get('Location'),root+'library/');
  assert.equal((await c(root+'c24/a.html',authenticated)).status,404);
  const shelf=await(await c(root+'library/',authenticated)).text();
  assert.doesNotMatch(shelf,/id="mw-back"|回首页|class="pick"|\/art\/casefiles12\//);
  assert.deepEqual([...shelf.matchAll(/class="card casecard"[^>]+href="\/casefiles12\/(c\d{2})\//g)].map(m=>m[1]),selected);
  const shelfCards=[...shelf.matchAll(/<a class="card casecard"[^>]*href="\/casefiles12\/(c\d{2})\/"[\s\S]*?<\/a>/g)];
  assert.deepEqual(shelfCards.map(m=>m[1]),selected);
  for(const [card,slug] of shelfCards){
    assert.deepEqual([...card.matchAll(/<i>(\d+)<\/i>/g)].map(m=>m[1]),[display12(slug)],slug+' cover number is not its display number');
    assert.deepEqual([...card.matchAll(/<span>案卷 (\d+)<\/span>/g)].map(m=>m[1]),[display12(slug)],slug+' card label is not its display number');
  }
  assert.doesNotMatch(visible12(shelf),/\bc\d{2}\b/i,'twelve-case library shows a case ID');
  const packed=CASEFILES_CONTENT.selected;
  assert.ok(packed&&typeof packed==='object'&&!Array.isArray(packed),'content.selected must be an object');
  for(const slug of Object.keys(packed))assert.ok(selected.includes(slug),'packed case outside the twelve: '+slug);
  for(const slug of selected){
    const start=await(await c(root+slug+'/start.html',authenticated)).text();
    assert.doesNotMatch(start,/id="mw-back"|回首页|\/art\/casefiles12\//);
    assert.equal((start.match(/href="\/casefiles12\/library\/"/g)||[]).length,1);
    caseNumbers12(visible12(start),slug,slug+' start');
    if(Object.hasOwn(packed,slug)){
      const json=pack.unpackShard({slug,meta:packed[slug].meta,gzip:packed[slug].gzip});
      assert.deepEqual(pack.validateCase(json,slug).errors,[],slug+' packed case no longer validates');
      const built=pack.buildCase(json).pages,pages={'start.html':start};
      for(const file of ['a.html','b.html'])pages[file]=await(await c(root+slug+'/'+file,authenticated)).text();
      assert.equal(start,built['start.html'].replace('<div class="index">案卷 '+slug.slice(1)+'</div>','<div class="index">案卷 '+display12(slug)+'</div>'),slug+' served start differs from the renderer');
      for(const file of ['a.html','b.html'])assert.equal(pages[file],built[file],slug+' served '+file+' differs from the renderer');
      for(const file of ['a.html','b.html'])caseNumbers12(visible12(pages[file]),slug,slug+' '+file);
      packedContract(slug,json,pages);
      assert.ok(shelf.includes('<h2>'+escHTML(json.title)+'</h2>'),slug+' library card shows the packed title');
      continue;
    }
    if(slug==='c11')assert.ok(start.includes('/art/casefiles/c11.webp'));
    for(const role of ['a','b']){
      const text=await(await c(root+slug+'/'+role+'.html',authenticated)).text();
      assert.doesNotMatch(text,/id="mw-back"|mw-replay|mw-pop|回首页|\/art\/casefiles12\//);
      assert.equal((text.match(/id="reset"/g)||[]).length,1,slug+' one native reset');
      assert.ok(text.includes('id="mw-readable"'));
      assert.equal((text.match(/href="\/casefiles12\/library\/"/g)||[]).length,1);
      caseNumbers12(visible12(text),slug,slug+' '+role);
    }
  }
  console.log('Twelve-case route order, login+invite, isolation, single navigation/reset, no overlay duplicates verified.');
  console.log('Twelve-case packed cases verified: '+(Object.keys(packed).length?Object.keys(packed).join(' '):'none packed yet (legacy pages served)')+'.');
}

// Twelve-case covers: the case's library painting behind the case cookie, only on /casefiles12/.
{
  for(const slug of TOP12){
    const p='/casefiles12/'+slug+'/cover.webp';
    const anon=await c(p);
    assert.equal(anon.status,303,p+' needs the cookie');
    const to=new URL(anon.headers.get('Location'),host);
    assert.equal(to.pathname,'/casefiles12/');assert.equal(to.searchParams.get('next'),p);
    const res=await c(p,authenticated);
    assert.equal(res.status,200,p);
    assert.equal(res.headers.get('Content-Type'),'image/webp');
    assert.equal(res.headers.get('Cache-Control'),'private, max-age=3600');
    assert.equal(res.headers.get('X-Content-Type-Options'),'nosniff');
    const bytes=Buffer.from(await res.arrayBuffer()),uri=CASEFILES_VIEWS.cover(slug);
    assert.equal(bytes.subarray(0,4).toString('latin1'),'RIFF');assert.equal(bytes.subarray(8,12).toString('latin1'),'WEBP');
    assert.ok(bytes.equals(Buffer.from(uri.slice(uri.indexOf(',')+1),'base64')),p+' is the library painting');
    const head=await c(p,{method:'HEAD',...authenticated});
    assert.equal(head.status,200);assert.equal(head.headers.get('Content-Type'),'image/webp');assert.equal((await head.arrayBuffer()).byteLength,0);
    assert.equal((await c(p,{method:'POST',...authenticated})).status,405);
    assert.equal((await c('/casefiles/'+slug+'/cover.webp',authenticated)).status,404);
    assert.equal((await c('/casefiles/'+slug+'/cover.webp')).status,404);
  }
  for(const p of ['/casefiles12/c24/cover.webp','/casefiles12/c01/cover.webp','/casefiles12/empty-wedding-boat/cover.webp','/casefiles12/c22/cover.png','/casefiles12/c22/cover.webp/','/casefiles12/c22/a/cover.webp','/casefiles/c24/cover.webp'])
    assert.equal((await c(p,authenticated)).status,404,p);
  for(const slug of ['c24','c99','empty-wedding-boat','../c22',''])assert.equal(CASEFILES_VIEWS.cover(slug),null);
  console.log('Twelve-case covers: cookie-gated WebP painting, private cache, nosniff, HEAD/POST handled, 404 on /casefiles/ and outside the twelve.');
}

// Twelve-case packer on a synthetic fixture (never deployed): validation port,
// deterministic shard, lossless unpack, serve-time render and isolation.
const FIXTURE={
  slug:'c25',title:'钟楼少敲了一下',genre:'民国｜测试样卷',shelf:'反常谜面',difficulty:'入门',
  lead:'九月十五日夜里，镇上当铺的后窗被人砸开，柜里少了一只金怀表。韩掌柜一口咬定，他是听见钟楼敲足十二下才下楼的。可那天夜里，看钟人的孙女在墙上只划了十一道。',
  credit:'',
  roles:{
    A:{name:'沈秋',tag:'钟表铺学徒',identity:'你是镇上钟表铺的学徒，上个月跟师父爬上钟楼修过大钟。修理簿在你手里，钟楼哪里坏了、哪天该换，都记在上面。你最怕钟楼一出错，镇上的人就怪到师父头上。'},
    B:{name:'周小满',tag:'看钟人的孙女',identity:'你跟爷爷住在钟楼底下，夜里替他数钟声、记值夜簿。那一夜你听见了钟响，也听见了玻璃碎。爷爷耳朵不好，巡警问话时，只有你说得清那一夜的先后。'}
  },
  acts:[
    {title:'少的那一下',scene:'巡警把你们两人叫到当铺门口：先把那一夜钟楼到底报了几点对清楚，再说别的。',
      A:{card:{title:'钟表铺修理簿 · 九月十二日',kind:'record',body:'九月十二日，随师父上钟楼查大钟。走时很准，一天慢不过半分钟。\n\n打点轮第十二个齿磨平了，锤子落到那里打空。十二点只敲得出十一下，别的钟点照常。\n\n新齿轮要从省城订，师父说十六日去换。这几天先在钟楼朝南的门上贴告示：夜里十二点钟只响十一下，请勿认作十一点。告示是我写的，墨用得淡，十三日一场雨，冲掉了下半张。下回上钟楼，要带一把新的锉刀。\n\n|日子|事|\n|十二日|查出坏齿，贴告示|\n|十六日|换新齿轮|'},
        question:{prompt:'周小满数到的那十一下钟声，钟楼实际报的是几点？',why:'凭哪一条？',
          answers:[{text:'夜里十二点，少的那一下是坏齿',correct:true},{text:'夜里十一点，钟楼走得一点不差'},{text:'夜里十点，钟楼慢了整整一个钟头'}],
          reasons:[{text:'第十二齿磨平，十二点只响十一下，她划了十一道',correct:true},{text:'周小满说爷爷当场就讲了一句：十一点了，睡吧'},{text:'告示被雨冲掉了下半张，夜里没人知道钟已经坏了'}],
          hints:['把修理簿上坏掉的那一齿，和周小满墙上划的道数放在一起看。','十二点本该敲十二下。少了一下，最容易被听成几点？'],
          explain:'沈秋的修理簿记着打点轮第十二齿磨平，十二点只敲得出十一下；周小满那一夜在墙上划了十一道。两样对上，那十一下就是十二点。爷爷那句十一点，正是被少的一下骗了；告示冲没冲掉，也改不了钟报的时辰。'}},
      B:{card:{title:'周小满的口述 · 九月十五日夜',kind:'testimony',body:'那天夜里爷爷早早睡了，我坐在窗边替他数钟。钟楼就在头顶上，响一下，我就拿炭条在墙上划一道。\n\n我划了十一道，去推爷爷，说十一点了。他翻个身说知道了，让我也睡。我刚躺下没多久，就听见街对面哗啦一声，像是玻璃碎了。\n\n我趴到窗口看，当铺后巷有个人影，提着一盏绿罩灯往河边去，走得不快。再往后，钟一直到一点才又响了一下。墙上那十一道，现在还在。爷爷第二天早上醒来，还说昨夜十一点就听见了响动。'},
        question:{prompt:'你听见玻璃碎的声音，是在几点前后？',why:'凭哪一条？',
          answers:[{text:'十二点刚过，钟敲完以后不久',correct:true},{text:'十一点刚过，爷爷还没睡熟时'},{text:'一点以后，钟楼又响过一回'}],
          reasons:[{text:'那十一下其实是十二点，碎声在我划完道之后',correct:true},{text:'爷爷当场就说了十一点，老人报时向来不会错'},{text:'提绿罩灯的人往河边去，像是要赶一点的船'}],
          hints:['你是划完十一道才躺下的，碎声在那之后。','问问沈秋：钟楼十二点那一回，到底能响几下？'],
          explain:'周小满划完十一道才躺下，没多久听见碎声；沈秋的修理簿说明这十一下其实是十二点，所以碎声在十二点刚过。爷爷说的十一点是被少敲的一下骗了；提灯人往哪里去，和钟点没有关系。'}}},
    {title:'谁听见十二下',scene:'韩掌柜对巡警说，他是听见钟楼敲足十二下，才下楼撞见后窗已经破了。',
      A:{card:{title:'告示底稿 · 沈秋抄',kind:'note',body:'钟楼告示（底稿，九月十二日）：\n\n本镇钟楼打点轮损坏，夜里十二点钟只响十一下，请各位不要认作十一点。十六日修好，届时另行告知。\n\n十三日下了一整天雨，告示冲掉下半张，只剩“本镇钟楼打点轮损坏”几个字。十四日下午，韩掌柜拿一只金壳怀表来铺里送修。他从钟楼门口过来，进门没问钟的事，我也没提。师父在修理单上写了十六日取。\n\n底稿留在铺里的抽屉中，和修理簿夹在一起。师父看过，说字写得太淡。我后来重抄了一张，还没来得及贴。'},
        question:{prompt:'韩掌柜说他听见钟楼敲足了十二下，这话可信吗？',why:'凭哪一条？',
          answers:[{text:'不可信，那一夜十二点钟只响了十一下',correct:true},{text:'可信，他住在当铺楼上，离钟楼最近'},{text:'可信，告示冲掉以后，钟就已经修好了'}],
          reasons:[{text:'钟要十六日才修好，值夜簿记着十二点只响十一下',correct:true},{text:'韩掌柜十四日来送修怀表时，专门问过钟的事'},{text:'告示只剩上半张，“十六日修好”那一句早冲掉了'}],
          hints:['钟是哪一天才修好的？十五日夜里它能敲出十二下吗？','把周小满的值夜簿翻到十五日，看看子时那一行。'],
          explain:'沈秋的底稿写明钟要十六日才修好，周小满的值夜簿记着十五日子时只响十一下。那一夜根本没有敲足十二下的钟声，韩掌柜说的话是编的。他送修怀表时并没问钟的事；告示冲掉哪一句，也让坏钟多敲不出一下。'}},
      B:{card:{title:'值夜簿 · 九月十五日',kind:'record',body:'爷爷的值夜簿，我替他写：\n\n亥时三刻，当铺楼上的灯亮了，有人影在窗前来回走，走了很久。\n\n子时，钟响十一下（钟坏了，沈家铺子说十二点只响十一下）。\n\n子时刚过，后巷哗啦一声。有人提绿罩灯往河边去。当铺楼上的灯一直亮着，没有人下楼喊人。\n\n丑时，钟响一下。天亮以前，当铺楼上的灯都没有灭。早上韩掌柜才去找巡警。\n\n爷爷说，值夜簿上的字，只要写下了，就不许改。这一页我一个字也没改过。巡警来问时，我把这一页给他看过。'},
        question:{prompt:'碎声响起以前，韩掌柜在做什么？',why:'凭哪一条？',
          answers:[{text:'早就醒着，在楼上窗前来回走',correct:true},{text:'正睡着，被后巷的碎声惊醒'},{text:'在钟楼底下，等着数那一夜的钟'}],
          reasons:[{text:'值夜簿记着亥时三刻起他楼上就亮灯有人走',correct:true},{text:'他自己说听见了十二下才下楼，人是刚醒的'},{text:'有人提绿罩灯往河边去，他一路追了出去'}],
          hints:['值夜簿上，当铺楼上的灯是什么时候亮的？','碎声以后，有没有人下楼喊人？那他之前在做什么？'],
          explain:'周小满的值夜簿记着亥时三刻起当铺楼上就亮着灯、有人来回走，碎声以后也没人下楼喊人；沈秋的底稿又说明他口中的十二下根本不存在。他不是被惊醒的，他早就醒着。说他刚醒只是照搬他自己的话；追提灯人一事，簿上一个字也没有。'}}},
    {title:'金表去了哪',scene:'巡警在河边码头的石阶下，捞起一盏绿罩灯。灯罩上贴着当铺的红纸。',
      A:{card:{title:'修理单 · 九月十四日',kind:'object',body:'沈记钟表铺修理单　第四十七号\n\n金壳怀表一只。表盖内刻一个“李”字，表链断了两节，发条松，表不走。\n\n送修人：韩掌柜。送来时他说：“不急，十六日来取。李家那边，过两天才来赎。”\n\n十五日夜里，这只表锁在铺里柜台的抽屉中。十六日早上，师父开抽屉看过，表还在。取表栏至今空着，修理钱也没付。\n\n师父说，这表的机芯是好东西，修好了能走二十年。送修的人连修理钱多少都没问，这在铺里少见。我把表擦干净，用油纸包好了。'},
        question:{prompt:'韩掌柜报失的那只金怀表，十五日夜里在哪？',why:'凭哪一条？',
          answers:[{text:'锁在钟表铺抽屉里，前一天就送修了',correct:true},{text:'被提绿罩灯的人一路带到了河边码头'},{text:'一直锁在当铺柜里，后窗砸开才丢'}],
          reasons:[{text:'修理单和失物单上的表，表盖里都刻着“李”字',correct:true},{text:'绿罩灯是当铺的，捞起灯的地方就是丢表的地方'},{text:'韩掌柜说柜门是锁着的，钥匙只在他身上'}],
          hints:['让周小满念一念失物单上那只表的样子。','修理单第四十七号上的表，表盖里刻着什么字？'],
          explain:'沈秋的修理单记着十四日韩掌柜送修一只表盖刻“李”字的金壳怀表，十五日夜里锁在铺里；周小满抄的失物单上，丢的正是刻“李”字的那只。表根本不在当铺里。绿罩灯只说明提灯人是当铺的人；柜门锁没锁，和一只早就送走的表无关。'}},
      B:{card:{title:'失物单 · 巡警抄件',kind:'report',body:'报失人：韩掌柜。九月十六日早报。\n\n失物：金壳怀表一只，表盖内刻“李”字，系李家寡妇八月所当，当期十六日满。\n\n报失人称：十五日夜听见钟楼敲足十二下，下楼见后窗已破，柜中怀表不见。\n\n附记：李家十六日来赎，韩掌柜称表已被窃，照当铺老规矩，失窃只赔当价的一半。李家不肯，在门口哭了一上午。\n\n巡警附注：后窗玻璃的碎片大多落在后巷地上，柜台一侧只有几片。柜门锁完好，没有撬痕，韩掌柜说钥匙一直在他身上。'},
        question:{prompt:'韩掌柜为什么要报一桩假失窃？',why:'凭哪一条？',
          answers:[{text:'想照规矩只赔一半，把李家的表吞下',correct:true},{text:'怕巡警查出当铺的账上少了一大笔钱'},{text:'替那个提绿罩灯的人遮掩行踪'}],
          reasons:[{text:'表在他手里送修，他却报了被窃，失窃只赔一半',correct:true},{text:'失物单写着他听见了十二下，才下楼看见了窗破'},{text:'李家在门口哭了一上午，他怕街坊说闲话'}],
          hints:['失窃的表，按老规矩要赔多少？','问问沈秋：那只表十五日夜里在谁手里？'],
          explain:'周小满抄的失物单写明当铺失窃只赔当价一半，李家十六日就来赎；沈秋的修理单却说明那只表十四日就被韩掌柜亲手送修。表没丢，他报失只为少赔一半、把表留下。听见十二下是他编的说辞，不是缘由；李家哭闹是报失以后的事。'}}}
  ],
  reveal:{
    ending:'九月十二日，沈秋随师父上钟楼，查出打点轮第十二齿磨平。十二点只敲得出十一下，换齿要等到十六日。沈秋写了告示贴在钟楼门上，十三日一场雨冲掉了下半张。\n\n韩掌柜手里有一只李家寡妇八月当下的金壳怀表，当期十六日满。他看中这只表，又不想照价退还，就想出一个办法：先把表送去沈记修好留着，再报一桩失窃。照当铺的老规矩，失窃只赔当价的一半。十四日下午，他把表送到沈记，修理单上写着十六日来取。\n\n十五日夜里，他早早点了灯，在楼上来回走，等钟楼报十二点。钟只响了十一下，他没在意。钟声过后，他打发伙计提着当铺的绿罩灯，从后巷把后窗砸开，再把灯扔进河里。周小满在钟楼底下全看见了，只是那时她以为是十一点。\n\n第二天一早，韩掌柜去报失，说自己听见钟楼敲足十二下才下楼。他不知道，那一夜钟楼根本敲不出第十二下。\n\n后来巡警又问了那个伙计。他说掌柜给了他两块大洋，让他砸完窗就把灯扔进河里，回乡下躲几天。灯扔得太急，卡在码头石阶下，没有沉。窗是从屋里往外砸的，碎片大多落在后巷，这也和周小满看到的人影对得上。\n\n沈秋把修理簿、告示底稿和修理单交给巡警，周小满交出了值夜簿和墙上那十一道炭痕。两样一对，韩掌柜的话一句也站不住。巡警从沈记的抽屉里取出那只刻着“李”字的怀表，当面还给了李家。韩掌柜被罚了钱，当铺的门关了半个月。钟楼的新齿轮十六日换上，那天夜里，钟敲足了十二下。沈秋用浓墨重抄了一张告示，又贴回钟楼门上；周小满墙上那十一道，她一直没有擦。',
    relations:[
      {who:'沈秋 · 韩掌柜',text:'韩掌柜十四日来沈记送修怀表，沈秋接的单，修理单上写着十六日取。'},
      {who:'周小满 · 爷爷',text:'爷爷是看钟人，耳朵不好，夜里的钟声和值夜簿都由周小满替他数、替他记。'},
      {who:'韩掌柜 · 李家寡妇',text:'李家八月把金壳怀表当在韩记，当期十六日满，表盖里刻着一个“李”字。'}
    ],
    timeline:[
      {when:'九月十二日',what:'沈秋随师父查出钟楼打点轮坏齿，贴出告示。'},
      {when:'九月十三日',what:'一场雨冲掉告示下半张。'},
      {when:'九月十四日下午',what:'韩掌柜把刻“李”字的怀表送到沈记修理。'},
      {when:'九月十五日亥时三刻',what:'当铺楼上亮灯，韩掌柜在窗前来回走。'},
      {when:'九月十五日子时',what:'钟楼只响十一下；钟声过后，后窗被砸开。'},
      {when:'九月十六日早上',what:'韩掌柜报失，说听见了十二下；李家来赎表。'}
    ],
    motive:'韩掌柜看中李家当下的金怀表，又不愿照价退还。他借当铺失窃只赔一半的老规矩，先把表送修藏起，再报一桩假失窃，想用半价把表留在自己手里。',
    foreshadow:[
      {clue:'墙上的十一道炭痕',planted:'第一幕 · 乙本',payoff:'十一下不是十一点，而是坏钟报的十二点，碎声的时辰因此对上了。'},
      {clue:'被雨冲掉的告示',planted:'第二幕 · 甲本',payoff:'韩掌柜没看到告示，才敢说自己听见敲足了十二下。'},
      {clue:'表盖里的“李”字',planted:'第三幕 · 甲本',payoff:'修理单和失物单上是同一只表，它那一夜在沈记的抽屉里。'}
    ]
  }
};
const fixtureShard=pack.readShard(pack.packCase(FIXTURE));
const fixtureContent={...CASEFILES_CONTENT,selected:{...CASEFILES_CONTENT.selected,c25:{title:fixtureShard.meta.title,meta:fixtureShard.meta,gzip:fixtureShard.gzip}}};
const cf=(p,opt={},env=envFor())=>serve(new Request(host+p,opt),env,fixtureContent,CASEFILES_VIEWS);
{
  assert.deepEqual(pack.validateCase(FIXTURE,'c25'),{errors:[],warnings:[]});
  const source=pack.packCase(FIXTURE);
  assert.equal(source,pack.packCase(structuredClone(FIXTURE)),'packing is deterministic');
  assert.match(source,/^export const CASEFILES12_PAYLOAD_C25 = \{"slug":"c25","meta":\{[^\n]*\},"gzip":"[A-Za-z0-9+\/]+=*"\};\n$/);
  assert.deepEqual(fixtureShard.meta,{title:FIXTURE.title,genre:FIXTURE.genre,lead:FIXTURE.lead,shelf:FIXTURE.shelf,difficulty:FIXTURE.difficulty});
  const gz=Buffer.from(fixtureShard.gzip,'base64');
  assert.deepEqual([...gz.subarray(0,2),...gz.subarray(4,8),gz[9]],[0x1f,0x8b,0,0,0,0,3],'gzip header carries no timestamp');
  assert.deepEqual(pack.unpackShard(source),FIXTURE,'pack -> unpack is lossless');
  assert.deepEqual(pack.unpackShard(source),pack.canonicalCase(FIXTURE));
  assert.ok(!gunzipSync(gz).toString('utf8').includes('<'),'shard stores case JSON, not HTML');
  assert.equal(pack.readShard('export const CASEFILES12_PAYLOAD_C25 = null;\n'),null);
  assert.throws(()=>pack.unpackShard('export const CASEFILES12_PAYLOAD_C25 = null;\n'),/placeholder/);
  assert.throws(()=>pack.readShard('export const CASEFILES12_PAYLOAD_C22 = '+JSON.stringify({...fixtureShard})+';\n'),/malformed/);
  TOP12.forEach((slug,i)=>{
    const file='src/casefiles-payload-'+(15+i)+'.js',shard=pack.readShard(readFileSync(new URL('../'+file,import.meta.url),'utf8'));
    assert.equal(pack.shardFile(slug),file);
    if(shard!==null)assert.equal(shard.slug,slug,file+' holds the wrong case');
    assert.equal(Object.hasOwn(CASEFILES_CONTENT.selected,slug),shard!==null,file+' and content.selected disagree');
  });
  const rejects=(edit,message)=>{
    const d=structuredClone(FIXTURE);edit(d);
    const {errors}=pack.validateCase(d,'c25');
    assert.ok(errors.includes(message),'expected "'+message+'", got: '+errors.join(' | '));
    assert.throws(()=>pack.packCase(d),/cannot be packed/);
  };
  rejects(d=>{d.acts[1].B.question=null;},'act2.B must have its own question');
  rejects(d=>{delete d.acts[2].A.question;},'act3.A must have its own question');
  rejects(d=>{d.acts[0].B.question.prompt=d.acts[0].A.question.prompt;},'act1 A and B must ask different questions');
  rejects(d=>{d.acts[2].A.question.answers[1].correct=true;},'act3.A answers needs exactly one correct');
  rejects(d=>{d.acts[1].A.question.reasons.push({text:d.acts[1].A.question.reasons[0].text});},'act2.A reasons duplicate option text');
  rejects(d=>{d.acts[0].A.question.hints.pop();},'act1.A needs exactly 2 hints');
  rejects(d=>{d.acts[0].B.card.kind='diary';},'act1.B card.kind invalid');
  rejects(d=>{d.acts.pop();},'need exactly 3 acts');
  rejects(d=>{d.acts[0].B.card.body+='请输入提取码';},'forbidden wording: 提取码');
  rejects(d=>{d.shelf='推理';},'shelf must be one of 诡谲民俗,限时调查,找人与救援,人情旧账,反常谜面');
  rejects(d=>{d.roles.B.name=d.roles.A.name;},'roles need different names');
  rejects(d=>{d.reveal.ending=d.reveal.ending.replace(/\n\n/g,'');},'reveal.ending missing or single paragraph');
  rejects(d=>{d.reveal.timeline.length=4;},'timeline 5-10 {when,what}');
  assert.ok(pack.validateCase({...structuredClone(FIXTURE),notes:'x'},'c25').warnings.includes('pack: unknown field notes is not packed'));

  const built=pack.buildCase(FIXTURE).pages,served={};
  for(const file of ['start.html','a.html','b.html']){
    const p='/casefiles12/c25/'+file,res=await cf(p,authenticated);
    assert.equal(res.status,200,p);
    assert.equal(res.headers.get('Content-Type'),'text/html; charset=utf-8');
    assert.match(res.headers.get('Cache-Control'),/no-store/);
    assert.match(res.headers.get('Content-Security-Policy'),/img-src 'self' data:.*script-src 'unsafe-inline'/);
    served[file]=await res.text();
    const anon=await cf(p);assert.equal(anon.status,303);
    assert.equal(new URL(anon.headers.get('Location'),host).searchParams.get('next'),p);
    assert.equal(await(await cf(p,{method:'HEAD',...authenticated})).text(),'');
  }
  assert.equal(served['a.html'],built['a.html'],'served A page is the renderer output');
  assert.equal(served['b.html'],built['b.html'],'served B page is the renderer output');
  assert.equal(served['start.html'],built['start.html'].replace('<div class="index">案卷 25</div>','<div class="index">案卷 12</div>'));
  packedContract('c25',FIXTURE,served);
  assert.equal((await cf('/casefiles12/c25/',authenticated)).headers.get('Location'),'/casefiles12/c25/start.html');
  assert.equal((await cf('/casefiles12/c25/start.html?role=b',authenticated)).status,200);
  assert.equal((await cf('/casefiles12/c25/read.html',authenticated)).status,404);
  assert.equal(CASEFILES_VIEWS.selectedPage(pack.canonicalCase(FIXTURE),'read.html'),null);
  // The 24-case route and the other eleven twelve-case pages never see the rewrite.
  for(const file of ['start.html','a.html','b.html'])
    assert.equal(await(await cf('/casefiles/c25/'+file,authenticated)).text(),await(await c('/casefiles/c25/'+file,authenticated)).text());
  assert.equal(await(await cf('/casefiles/library/',authenticated)).text(),await(await c('/casefiles/library/',authenticated)).text());
  for(const file of ['start.html','a.html'])
    assert.equal(await(await cf('/casefiles12/c22/'+file,authenticated)).text(),await(await c('/casefiles12/c22/'+file,authenticated)).text());
  // Library card comes from the shard meta; order and display numbering are unchanged.
  const shelf12=await(await cf('/casefiles12/library/',authenticated)).text();
  assert.deepEqual([...shelf12.matchAll(/class="card casecard"[^>]+href="\/casefiles12\/(c\d{2})\//g)].map(m=>m[1]),TOP12);
  const card=(shelf12.match(/<a class="card casecard"[^>]*href="\/casefiles12\/c25\/">[\s\S]*?<\/a>/)||[''])[0];
  for(const s of ['data-mood="反常谜面"','data-difficulty="入门"','data-find="12 12 '+FIXTURE.title,'<span>案卷 12</span>','<h2>'+FIXTURE.title+'</h2>','<strong>'+FIXTURE.lead+'</strong>'])
    assert.ok(card.includes(s),'fixture library card missing '+s);
  assert.equal(CASEFILES_VIEWS.library(CASEFILES_CONTENT.catalog,null,{c25:fixtureShard.meta}),CASEFILES_VIEWS.library(CASEFILES_CONTENT.catalog,null),'meta never touches the 24-case library');
  assert.equal(CASEFILES_VIEWS.library(CASEFILES_CONTENT.catalog,TOP12,{}),CASEFILES_VIEWS.library(CASEFILES_CONTENT.catalog,TOP12),'no packed meta keeps the twelve-case library');
  console.log('Twelve-case packer: validation port, deterministic shard, lossless unpack, serve-time render, six own-role questions, shared six-entry recap and route isolation verified.');
}

// Format v2 validation (two questions per side per act, each tied to the partner's cards),
// run on the packed c12 so the checks follow the real authored case.
{
  const sel=CASEFILES_CONTENT.selected.c12,C12=pack.unpackShard({slug:'c12',meta:sel.meta,gzip:sel.gzip});
  assert.equal(pack.formatOf(C12),2,'c12 is a v2 case');
  assert.deepEqual(pack.validateCase(C12,'c12').errors,[]);
  assert.deepEqual(pack.unpackShard(pack.packCase(C12)),pack.canonicalCase(C12),'v2 pack -> unpack is lossless');
  for(const a of C12.acts)for(const r of ['A','B']){
    assert.equal(a[r].questions.length,2,'c12 two questions per side');
    const other=r==='A'?'B':'A',upto=C12.acts.slice(0,C12.acts.indexOf(a)+1);
    for(const q of a[r].questions){
      assert.ok(q.needs.length>=1,'c12 question names the partner clue it needs: '+q.prompt);
      for(const x of q.needs){
        assert.ok(upto.some(b=>b[other].card.body.includes(x)),'c12 needs snippet missing from the partner cards: '+x);
        assert.ok(!upto.some(b=>b[r].card.body.includes(x)),'c12 needs snippet sits on its own cards: '+x);
      }
    }
  }
  const rejects2=(edit,message)=>{
    const d=structuredClone(C12);edit(d);
    const {errors}=pack.validateCase(d,'c12');
    assert.ok(errors.includes(message),'expected "'+message+'", got: '+errors.join(' | '));
    assert.throws(()=>pack.packCase(d),/cannot be packed/);
  };
  rejects2(d=>{d.acts[0].A.questions.pop();},'act1.A needs exactly 2 questions');
  rejects2(d=>{d.acts[1].B.questions.push(structuredClone(d.acts[1].B.questions[0]));},'act2.B needs exactly 2 questions');
  rejects2(d=>{d.acts[2].B.questions[0].needs=[];},'act3.B.q1 needs: list the partner snippets it depends on');
  rejects2(d=>{d.acts[0].A.questions[1].needs=['一段搭档页上没有的话'];},'act1.A.q2 needs snippet not on the partner\'s cards so far: 一段搭档页上没有的话');
  rejects2(d=>{d.acts[0].B.questions[0].needs=[d.acts[0].B.card.body.slice(0,12)];},'act1.B.q1 needs snippet is already on its own cards: '+C12.acts[0].B.card.body.slice(0,12));
  rejects2(d=>{d.acts[0].A.questions[0].needs=[d.acts[2].B.card.body.slice(0,12)];},'act1.A.q1 needs snippet not on the partner\'s cards so far: '+C12.acts[2].B.card.body.slice(0,12));
  rejects2(d=>{d.acts[1].A.questions[0].options[1].correct=true;},'act2.A.q1 options needs exactly one correct');
  rejects2(d=>{d.acts[2].A.questions[1].prompt=d.acts[0].B.questions[0].prompt;},'v2: all twelve questions must be different');
  rejects2(d=>{d.acts[0].A.question=structuredClone(FIXTURE.acts[0].A.question);},'act1.A: v2 uses questions, not question');
  rejects2(d=>{d.reveal.timeline=[{when:'昨夜',what:'出事'}];},'v2: reveal.timeline is not used; tell it inside reveal.ending');
  rejects2(d=>{d.reveal.motive='为了银子';},'v2: reveal.motive is not used; tell it inside reveal.ending');
  rejects2(d=>{d.reveal.ending=d.reveal.ending.replace(/\n\n/g,'');},'reveal.ending missing or single paragraph');
  console.log('Twelve-case v2 format: two questions per side per act, each tied to a partner clue, story-only recap, rejects verified.');
}

// Optional real-input browser gate for runtime changes. Uses the actual Worker
// response and isolated synthetic cookie; no public traffic or production data.
// CASEFILES_BROWSER_CHANNEL=chrome uses an installed Google Chrome instead of the
// bundled Chromium; CASEFILES_SCREENSHOTS=<dir> saves full-page PNGs per case.
if(process.env.CASEFILES_BROWSER_QA==='1'){
  const {chromium}=createRequire(import.meta.url)('playwright');
  const fs=await import('node:fs/promises');
  const channel=process.env.CASEFILES_BROWSER_CHANNEL;
  const browser=await chromium.launch(channel?{headless:true,channel}:{headless:true});
  const screenshotDir=process.env.CASEFILES_SCREENSHOTS;
  if(screenshotDir)await fs.mkdir(screenshotDir,{recursive:true});
  const shot=async(page,name)=>{if(screenshotDir)await page.screenshot({path:screenshotDir+'/'+name+'.png',fullPage:true});};
  const legacyPages=slug=>JSON.parse(gunzipSync(Buffer.from(CASEFILES_CONTENT.cases[slug].gzip,'base64')));
  const contrastOf=page=>page.locator('#task').evaluate(el=>{
    const rgb=s=>(s.match(/[\d.]+/g)||[]).slice(0,3).map(Number).map(n=>{n/=255;return n<=.04045?n/12.92:((n+.055)/1.055)**2.4});
    const lum=s=>rgb(s).reduce((v,n,i)=>v+n*[.2126,.7152,.0722][i],0);
    const bg=n=>{for(;n;n=n.parentElement){const c=getComputedStyle(n).backgroundColor;if(!/rgba\(.*,\s*0\)$/.test(c)&&c!=='transparent')return c;}return 'rgb(255,255,255)';};
    const a=lum(getComputedStyle(el.querySelector('h2')).color),b=lum(bg(el));return (Math.max(a,b)+.05)/(Math.min(a,b)+.05);
  });
  const noOverflow=page=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1);
  // Card text against its paper, for every card on the page (a card kind must never pick up a page style).
  const paperContrast=page=>page.locator('#task .paper').evaluateAll(els=>els.map(el=>{
    const rgb=s=>(s.match(/[\d.]+/g)||[]).slice(0,3).map(Number).map(n=>{n/=255;return n<=.04045?n/12.92:((n+.055)/1.055)**2.4});
    const lum=s=>rgb(s).reduce((v,n,i)=>v+n*[.2126,.7152,.0722][i],0);
    const bg=n=>{for(;n;n=n.parentElement){const c=getComputedStyle(n).backgroundColor;if(!/rgba\(.*,\s*0\)$/.test(c)&&c!=='transparent')return c;}return 'rgb(255,255,255)';};
    const a=lum(getComputedStyle(el.querySelector('.paper-body p')||el).color),b=lum(bg(el));
    return (Math.max(a,b)+.05)/(Math.min(a,b)+.05);
  }));
  const caseNumbersShown=async(page,slug,where)=>caseNumbers12(await page.evaluate(()=>document.title+'\n'+document.body.innerText),slug,where);
  const smallTargets=page=>page.evaluate(()=>[...document.querySelectorAll('button,a,label.choice,summary')].filter(e=>e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden')
    .map(e=>{const r=e.getBoundingClientRect();return {t:e.textContent.trim().slice(0,16),h:Math.round(r.height),w:Math.round(r.width)};}).filter(r=>r.h<44||r.w<44));
  const runs=[];
  for(const slug of TOP12)for(const width of [390,320])runs.push({slug,width,serve:c,label:slug});
  runs.push({slug:'c22',width:1150,height:900,serve:c,label:'c22'});
  for(const slug of Object.keys(CASEFILES_CONTENT.selected))runs.push({slug,width:1280,height:900,serve:c,label:slug});
  runs.push({slug:'c12',width:1024,height:640,serve:c,label:'c12-short'});
  for(const width of [390,320])runs.push({slug:'c25',width,serve:cf,label:'fixture-c25',packed:true});
  // CI narrows a payload-only PR to its cases; the renderer fixture always runs.
  const only=(process.env.CASEFILES_BROWSER_CASES||'').split(',').filter(Boolean);
  for(const slug of only)assert.ok(runs.some(r=>r.slug===slug&&!r.packed),'CASEFILES_BROWSER_CASES names a case with no browser run: '+slug);
  if(only.length)runs.splice(0,runs.length,...runs.filter(r=>r.packed||only.includes(r.slug)));
  try{
    for(const run of runs){
      const {slug,label}=run,viewport={width:run.width,height:run.height||844};
      const packedRun=!!run.packed||Object.hasOwn(CASEFILES_CONTENT.selected,slug);
      const context=await browser.newContext({viewport});
      await context.route('**/*',async route=>{
        const u=new URL(route.request().url());
        if(u.origin!==host)return route.abort();
        if(u.pathname.startsWith('/casefiles12/')){
          const res=await run.serve(u.pathname+u.search,authenticated);
          return route.fulfill({status:res.status,headers:Object.fromEntries(res.headers),body:Buffer.from(await res.arrayBuffer())});
        }
        if(/^\/art\/casefiles\/c\d{2}\.webp$/.test(u.pathname)){
          try{return route.fulfill({status:200,contentType:'image/webp',body:await fs.readFile('public'+u.pathname)});}catch{}
        }
        return route.fulfill({status:404,body:''});
      });
      const errors=[],ends={},w=viewport.width;
      const startPage=await context.newPage();startPage.on('pageerror',e=>errors.push('start: '+e.message));
      await startPage.goto(host+'/casefiles12/'+slug+'/start.html');
      assert.equal(await startPage.locator('a[href="/casefiles12/library/"]').count(),1,label+' start: one directory link');
      await caseNumbersShown(startPage,slug,label+' start');
      assert.ok(await noOverflow(startPage),label+' start horizontal overflow');
      if(packedRun){
        await startPage.waitForFunction(()=>{const i=document.querySelector('.hero img');return i&&i.complete&&i.naturalWidth>0;});
        assert.deepEqual(await smallTargets(startPage),[],label+' start: touch targets under 44px');
        assert.ok(await startPage.locator('#invite').isHidden());
      }
      await shot(startPage,label+'-start-'+w+'-open');
      if(packedRun){
        await startPage.goto(host+'/casefiles12/'+slug+'/start.html?role=b');
        assert.equal((await startPage.locator('#invite').innerText()).trim(),'搭档邀你查乙本。');
        assert.ok(await startPage.locator('#roleB').evaluate(e=>e.classList.contains('invited')));
        assert.ok(await startPage.locator('#roleA').evaluate(e=>e.classList.contains('dim')));
      }
      await startPage.close();
      for(const role of ['a','b']){
        const page=await context.newPage();page.on('pageerror',e=>errors.push(role+': '+e.message));
        await page.goto(host+'/casefiles12/'+slug+'/'+role+'.html');
        if(await page.locator('#start').count())await page.locator('#start').click();
        assert.equal(await page.locator('#reset').count(),1);
        assert.equal(await page.locator('a.case-directory').getAttribute('href'),'/casefiles12/library/');
        await caseNumbersShown(page,slug,label+' '+role+' act1');
        const textContrast=await contrastOf(page);assert.ok(textContrast>=4.5,label+' '+role+' task contrast '+textContrast);
        assert.ok(await noOverflow(page),label+' '+role+' horizontal overflow');
        await shot(page,label+'-'+role+'-'+w+'-act1');
        if(packedRun){
          const d=await page.evaluate(()=>DATA),id=label+' '+role;
          await page.waitForFunction(()=>{const i=document.querySelector('.hero img');return i&&i.complete&&i.naturalWidth>0;});
          assert.deepEqual(await smallTargets(page),[],id+' touch targets under 44px');
          assert.equal(await page.locator('.progress button').count(),3);
          assert.equal(await page.locator('.progress button:disabled').count(),2);
          // Phones: one column, title, cover, full overview, acts, this act's clue, its questions, earlier clues, notes; nothing pinned.
          // Desktop: evidence column (cover, overview, acts, clues) on the left; notes, then the questions, on the right; only the questions pinned.
          // Never an inner scroll area or a height cap, and the cover spans its column at 3:2.
          const flow=await page.evaluate(()=>{
            const r=s=>document.querySelector(s).getBoundingClientRect();
            const all=[...document.querySelectorAll('body *')];
            return {h1:r('.case-head h1'),hero:r('.hero'),brief:r('#brief'),progress:r('#progress'),task:r('#task .phase'),clue:r('#task .evidence'),ask:r('#ask'),askCol:r('#askCol'),notes:r('#notes'),
              pinned:all.filter(e=>/sticky|fixed/.test(getComputedStyle(e).position)).map(e=>e.id),
              scrollers:all.filter(e=>e.tagName!=='TEXTAREA'&&/(auto|scroll)/.test(getComputedStyle(e).overflowY)).length,
              capped:all.filter(e=>getComputedStyle(e).maxHeight!=='none').length,
              taskBox:getComputedStyle(document.querySelector('#task')).borderTopWidth+' '+getComputedStyle(document.querySelector('#task')).backgroundColor};
          });
          assert.ok(flow.h1.bottom<=flow.hero.top+1&&flow.hero.bottom<=flow.brief.top+1&&flow.brief.bottom<=flow.progress.top+1&&flow.progress.bottom<=flow.task.top+1&&flow.task.bottom<=flow.clue.top+1,id+' order is title, cover, overview, acts, clue: '+JSON.stringify(flow));
          if(w<960)assert.ok(flow.clue.bottom<=flow.ask.top+1&&flow.ask.bottom<=flow.notes.top+1,id+' phone: clue, questions, notes in one column: '+JSON.stringify(flow));
          else assert.ok(flow.askCol.left>=flow.clue.right+24&&flow.askCol.top<=flow.hero.top+1&&flow.notes.bottom<=flow.ask.top+1,id+' desktop: notes, then the questions, in a right column beside the evidence: '+JSON.stringify(flow));
          assert.deepEqual(flow.pinned,w<960?[]:['ask'],id+' pinned elements');
          assert.equal(flow.scrollers+flow.capped,0,id+' inner scroll areas or height caps: '+JSON.stringify(flow));
          assert.equal(flow.taskBox,'0px rgba(0, 0, 0, 0)',id+' the act sits in no box');
          assert.ok(Math.abs(flow.hero.width-flow.clue.width)<=1&&Math.abs(flow.hero.width/flow.hero.height-1.5)<.02,id+' cover spans the column at 3:2: '+JSON.stringify(flow.hero));
          assert.ok(w<960||flow.hero.width<=700,id+' desktop cover keeps a reading-column width');
          assert.ok(await page.locator('#brief .lead').isVisible()&&await page.locator('#brief .identity').isVisible(),id+' case overview shown in full without a tap');
          assert.ok(await page.locator('#notes').isVisible()&&await page.locator('#notes').isEditable(),id+' notes box is visible and writable');
          if(w<960)assert.deepEqual(await steadyViolations(page),[],id+' phone: nothing folds or moves on its own');
          else{
            // Reading the clue, the questions stay beside it, from its first line to its last; nothing is out of reach.
            const view=async()=>page.evaluate(()=>{const v=s=>{const b=document.querySelector(s).getBoundingClientRect();return {top:Math.round(b.top),bottom:Math.round(b.bottom)};};return {clue:v('#task .evidence .paper-body'),ask:v('#ask'),notes:v('#notes'),h:innerHeight};});
            const to=async f=>{await page.evaluate(f);await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));return view();};
            // A block that fits stays whole on screen; a taller one keeps most of itself on screen with one edge at the window.
            const beside=v=>v.ask.bottom-v.ask.top<=v.h-32?v.ask.top>=-1&&v.ask.bottom<=v.h+1:v.ask.top<v.h/2&&v.ask.bottom>v.h/2&&(v.ask.top>=-1||v.ask.bottom<=v.h+1);
            let v=await to(()=>{const b=document.querySelector('#task .evidence .paper-body').getBoundingClientRect();window.scrollBy(0,b.top-40);});
            assert.ok(v.clue.top<v.h&&beside(v),id+' desktop: clue start and the question block on screen together: '+JSON.stringify(v));
            v=await to(()=>{const b=document.querySelector('#task .evidence .paper-body').getBoundingClientRect();window.scrollBy(0,b.bottom-innerHeight+40);});
            assert.ok(v.clue.bottom<=v.h&&v.clue.bottom>0&&beside(v),id+' desktop: clue end and the question block on screen together: '+JSON.stringify(v));
            v=await to(()=>window.scrollTo(0,document.documentElement.scrollHeight));
            assert.ok(beside(v),id+' desktop: page end, the question block still on screen: '+JSON.stringify(v));
            v=await to(()=>window.scrollBy(0,-400));
            assert.ok(v.ask.top>=-1,id+' desktop: scrolling back up brings the top of the question block into view: '+JSON.stringify(v));
            v=await to(()=>window.scrollTo(0,0));
            assert.ok(v.notes.top>=0&&v.notes.bottom<=v.h,id+' desktop: notes box at the top of the right column: '+JSON.stringify(v));
            await page.evaluate(()=>window.scrollTo(0,0));
          }
          // Notes stay on this device, per case and per book: B starts empty after A wrote, and a reload keeps them.
          assert.equal(await page.locator('#notes').inputValue(),'',id+' notes start empty (the other book never shares them)');
          await page.locator('#notes').fill('笔记 '+role);await page.reload();
          assert.equal(await page.locator('#notes').inputValue(),'笔记 '+role,id+' notes survive a reload');
          assert.deepEqual(await page.locator('#ask > .label').allTextContents(),['这一幕你要答的题'],id+' plain question heading');
          await page.locator('#task .to-brief').click();
          await page.waitForFunction(()=>Math.abs(document.querySelector('#brief').getBoundingClientRect().y)<=2,null,{timeout:3000}).catch(()=>{});
          assert.ok(Math.abs((await page.locator('#brief').boundingBox()).y)<=2,id+' act links back to the case overview');
          assert.equal(await page.evaluate(()=>location.hash),'#brief',id+' overview link sets #brief');
          // Returning to the act drops #brief, so a reload resumes the act instead of the overview.
          await page.evaluate(()=>document.querySelector('#task h2').scrollIntoView());
          await page.waitForFunction(()=>location.hash==='',null,{timeout:3000}).catch(()=>{});
          assert.equal(await page.evaluate(()=>location.hash),'',id+' returning from the overview clears #brief');
          await page.reload();
          assert.equal(await page.evaluate(()=>location.hash),'',id+' a reload after returning does not reopen the overview');
          // A player who scrolls back before the jump's own scroll and hashchange events arrive still clears #brief.
          await page.evaluate(()=>{document.querySelector('#task .to-brief').click();document.querySelector('#task h2').scrollIntoView();});
          await page.waitForFunction(()=>location.hash==='',null,{timeout:3000}).catch(()=>{});
          assert.equal(await page.evaluate(()=>location.hash),'',id+' an immediate scroll back from the overview clears #brief');
          await page.evaluate(()=>window.scrollTo(0,0));
          if(d.fmt===2){
            const pick=async(k,n)=>page.locator('#q'+k+' label').nth(n).click();
            const send=async()=>{await page.locator('#quiz button[type=submit]').click();return (await page.locator('#feedback').innerText()).trim();};
            for(let i=0;i<3;i++){
              const qs=d.acts[i].questions,right=qs.map((q,k)=>q.options.findIndex(x=>fnv(d.slug+'|'+i+'|'+d.role+'|q'+k+'|'+x.id)===q.check));
              assert.ok(right.every(n=>n>=0),id+' act'+(i+1)+' answer hashes');
              assert.equal((await page.locator('#task h2').innerText()).trim(),d.acts[i].title);
              assert.equal(await page.locator('#task .evidence > .paper').count(),1,id+' act'+(i+1)+' one open card');
              assert.equal(await page.locator('#quiz fieldset.q').count(),2,id+' act'+(i+1)+' two questions');
              const cardContrast=await paperContrast(page);
              assert.ok(cardContrast.length&&cardContrast.every(x=>x>=4.5),id+' act'+(i+1)+' card text contrast '+cardContrast.map(x=>x.toFixed(2)).join('/'));
              assert.equal(await page.locator('#task .earlier .paper').count(),i,id+' act'+(i+1)+' earlier cards shown in full');
              if(i>0&&w<960){const o=await page.evaluate(()=>['#ask','#task .earlier','.col-ask>.notes'].map(s=>{const r=document.querySelector(s).getBoundingClientRect();return [r.top,r.bottom];}));
                assert.ok(o[0][1]<=o[1][0]+1&&o[1][1]<=o[2][0]+1,id+' act'+(i+1)+' phone: questions, earlier clues, notes: '+JSON.stringify(o));}
              if(i===1){
                await page.locator('.progress button').nth(0).click();
                await page.locator('#solvedLine').waitFor();
                assert.ok(!(await page.locator('#ask').innerText()).includes('等搭档也答对'),id+' stale waiting note on a revisited act');
                assert.equal((await page.locator('#next').innerText()).trim(),'翻到第二幕');
                await page.locator('#next').click();
              }
              if(i===0){
                // Each state gets its own feedback; nothing is graded until both are picked.
                const none=await send();
                assert.ok(none&&await page.locator('#q0 label.choice').count()>0,id+' empty submit: feedback, nothing locked');
                await pick(0,right[0]);
                const half=await send();
                assert.ok(half&&half!==none&&await page.locator('#q0 label.choice').count()>0,id+' one unpicked: own feedback, still nothing graded');
                const w1=(right[1]+1)%qs[1].options.length;
                await pick(1,w1);
                const first=await send();
                assert.ok(first&&first!==half&&first.includes(d.partner),id+' one-right feedback points to the partner: '+first);
                assert.equal(await page.locator('#q0 label.choice').count(),0,id+' a right answer stays locked in');
                assert.equal(await page.evaluate(()=>document.activeElement&&document.activeElement.id),'feedback',id+' feedback takes focus after a re-render');
                await pick(1,w1);
                const second=await send();
                assert.ok(second&&second!==first&&second.includes(d.partner),id+' a second miss escalates: '+second);
                await page.reload();
                assert.equal(await page.locator('#q0 label.choice').count(),0,id+' locked answer survives reload');
                assert.equal(await page.locator('#hintBtn').count(),0,id+' v2 has no hints');
                await pick(1,right[1]);
              }else{await pick(0,right[0]);await pick(1,right[1]);}
              await page.locator('#quiz button[type=submit]').click();
              await page.locator('#solvedLine').waitFor();
              assert.ok((await page.locator('#solvedLine').innerText()).trim(),id+' solved line');
              assert.equal(await page.locator('#quiz').count(),0,id+' act'+(i+1)+' solved view replaces the form');
              if(i<2){
                assert.ok((await page.locator('#ask').innerText()).includes('等搭档也答对，再一起进下一幕。'),id+' soft gate');
                assert.equal(await page.locator('#openReveal').count(),0,id+' no recap button before act 3');
                await page.locator('#next').click();
                await page.waitForFunction(()=>Math.abs(document.querySelector('#progress').getBoundingClientRect().top)<=2,null,{timeout:3000}).catch(()=>{});
                const top=await page.evaluate(()=>document.querySelector('#progress').getBoundingClientRect().top);
                assert.ok(Math.abs(top)<=2,id+' next act scrolls to the act tabs: '+top);
                assert.equal((await page.locator('.progress button.active .n').innerText()).trim(),ACTS[i+1]);
                assert.equal((await page.locator('#task .phase').innerText()).trim(),ACTS[i+1],id+' act heading names the current act');
              }else{
                assert.equal(await page.locator('#next').count(),0,id+' no next-act button on act 3');
                assert.equal(await page.locator('.reveal').count(),0,id+' recap waits for #openReveal');
                await page.locator('#openReveal').click();
              }
            }
            await page.locator('.reveal').waitFor();
            const sections=(await page.locator('.reveal h3').allTextContents()).map(x=>x.trim());
            assert.deepEqual(sections.filter(x=>x!=='伏笔回收'),['真相','逐幕推理'],id+' v2 recap sections: '+sections.join('/'));
            assert.equal(await page.locator('.review').count(),12);
            assert.ok((await page.locator('.review .reasoning').allTextContents()).every(x=>x.trim().length>0));
            await page.reload();
            await page.locator('.reveal').waitFor();
            assert.equal(await page.locator('.review').count(),12,id+' recap survives reload');
          }else{
            const submit=async(ai,ri)=>{
              if(ai>=0)await page.locator('#answers label').nth(ai).click();
              if(ri>=0)await page.locator('#reasons label').nth(ri).click();
              await page.locator('#quiz button[type=submit]').click();
            };
            const choose=async(ai,ri)=>{await submit(ai,ri);return (await page.locator('#feedback').innerText()).trim();};
            for(let i=0;i<3;i++){
              const q=d.acts[i].question,pre=d.slug+'|'+i+'|'+d.role+'|';
              const a=q.answers.findIndex(x=>fnv(pre+'a|'+x.id)===q.checkA),r=q.reasons.findIndex(x=>fnv(pre+'r|'+x.id)===q.checkR);
              assert.ok(a>=0&&r>=0,id+' act'+(i+1)+' answer hashes');
              assert.equal((await page.locator('#task h2').innerText()).trim(),d.acts[i].title);
              assert.equal(await page.locator('#task .evidence > .paper').count(),1,id+' act'+(i+1)+' one open card');
              const cardContrast=await paperContrast(page);
              assert.ok(cardContrast.length&&cardContrast.every(x=>x>=4.5),id+' act'+(i+1)+' card text contrast '+cardContrast.map(x=>x.toFixed(2)).join('/'));
              assert.equal(await page.locator('#task .earlier .paper').count(),i,id+' act'+(i+1)+' earlier cards shown in full');
              if(i>0&&w<960){const o=await page.evaluate(()=>['#ask','#task .earlier','.col-ask>.notes'].map(s=>{const r=document.querySelector(s).getBoundingClientRect();return [r.top,r.bottom];}));
                assert.ok(o[0][1]<=o[1][0]+1&&o[1][1]<=o[2][0]+1,id+' act'+(i+1)+' phone: questions, earlier clues, notes: '+JSON.stringify(o));}
              if(i===1){
                // Revisiting a solved act: no stale waiting note, just a way back.
                await page.locator('.progress button').nth(0).click();
                await page.locator('#solvedLine').waitFor();
                assert.ok(!(await page.locator('#ask').innerText()).includes('等搭档也答对'),id+' stale waiting note on a revisited act');
                assert.equal((await page.locator('#next').innerText()).trim(),'翻到第二幕');
                await page.locator('#next').click();
                assert.equal((await page.locator('.progress button.active .n').innerText()).trim(),ACTS[1]);
              }
              if(i===0){
                assert.equal(await choose(-1,-1),'先选一个结论，再选一条理由。');
                const wa=(a+1)%q.answers.length,wr=(r+1)%q.reasons.length;
                const layers=[await choose(a,wr),await choose(wa,r),await choose(wa,wr)];
                assert.ok(layers.every(Boolean)&&new Set(layers).size===3,id+' layered wrong-answer feedback: '+layers.join(' / '));
                assert.ok(layers[2].includes(d.partner),id+' both-wrong feedback sends you to your partner');
                assert.ok(await page.locator('#hintBtn').evaluate(b=>b.classList.contains('hot')),id+' hint button highlighted after two wrong tries');
                await page.locator('#hintBtn').click();assert.equal(await page.locator('#hintText p').count(),1);
                await page.locator('#hintBtn').click();assert.equal(await page.locator('#hintText p').count(),2);
                assert.ok(await page.locator('#hintBtn').isDisabled());
                await page.reload();
                assert.equal(await page.locator('#hintText p').count(),2,id+' hints survive reload');
              }
              await submit(a,r);
              await page.locator('#solvedLine').waitFor();
              assert.equal(await page.locator('#quiz').count(),0,id+' act'+(i+1)+' solved view replaces the form');
              if(i<2){
                assert.ok((await page.locator('#ask').innerText()).includes('等搭档也答对，再一起进下一幕。'),id+' soft gate');
                assert.equal(await page.locator('#openReveal').count(),0);
                await page.locator('#next').click();
                assert.equal((await page.locator('.progress button.active .n').innerText()).trim(),ACTS[i+1]);
              }else{
                assert.equal(await page.locator('#next').count(),0);
                assert.equal(await page.locator('.reveal').count(),0,id+' recap waits for #openReveal');
                await page.locator('#openReveal').click();
              }
            }
            await page.locator('.reveal').waitFor();
            assert.deepEqual((await page.locator('.reveal h3').allTextContents()).map(x=>x.trim()),['真相','人物关系','真实时间线','动机','伏笔回收','逐幕证据']);
            assert.ok((await page.locator('.reveal .rv-review').count())===1);
            assert.ok(await page.locator('.reveal ol.timeline li').count()>=5);
            assert.equal(await page.locator('.review').count(),6);
            const reasonings=await page.locator('.review .reasoning').allTextContents();
            assert.equal(reasonings.length,6);assert.ok(reasonings.every(x=>x.trim().length>0));
            await page.reload();
            await page.locator('.reveal').waitFor();
            assert.equal(await page.locator('.review').count(),6,id+' recap survives reload');
          }
          assert.ok(await noOverflow(page),id+' recap horizontal overflow');
          if(w>=960){
            const g=await page.evaluate(()=>({pad:getComputedStyle(document.querySelector('.col-ev')).paddingBottom,gap:document.querySelector('.reveal').getBoundingClientRect().top-document.querySelector('#desk').getBoundingClientRect().bottom,width:document.querySelector('.reveal').getBoundingClientRect().width}));
            assert.ok(g.pad==='0px'&&g.gap<120&&g.width<=740,id+' desktop recap follows the acts with no gap, at reading width: '+JSON.stringify(g));
          }
          await caseNumbersShown(page,slug,id+' recap');
          await shot(page,label+'-'+role+'-'+w+'-recap');
        }else{
          const d=JSON.parse(legacyPages(slug)[role+'.html'].match(/const DATA\s*=\s*(\{[\s\S]*?\});?\s*\n/)[1]);
          for(const [i,st] of d.stages.entries()){
            if(st.investigate||st.draftAction){
              const act=st.investigate||st.draftAction;
              await page.locator('#task').getByRole('button',{name:act.correct,exact:true}).click();
            }
            if(!st.question){await page.locator('#next').click();continue;}
            const q=st.question, prefix=d.id+'|'+i+'|'+d.role+'|';
            const a=q.answers.findIndex(x=>fnv(prefix+'a|'+x.id)===q.checkA);
            const r=q.reasons.findIndex(x=>fnv(prefix+'r|'+x.id)===q.checkR);
            assert.ok(a>=0&&r>=0);
            if(i===0){
              await page.locator('#answers label').nth((a+1)%q.answers.length).click();
              await page.locator('#reasons label').nth(r).click();
              await page.locator('#quiz button[type=submit]').click();
              assert.ok((await page.locator('#feedback').innerText()).trim());
              await page.locator('#hintBtn').click();
              assert.ok((await page.locator('#hintText').innerText()).trim());
            }
            await page.locator('#answers label').nth(a).click();
            await page.locator('#reasons label').nth(r).click();
            await page.locator('#quiz button[type=submit]').click();
            if(i<2)assert.equal(await page.locator('.progress button.active').count(),1);
          }
          await page.locator('.reveal').waitFor();
          assert.equal(await page.locator('.review .reasoning').count(),4);
          assert.ok((await page.locator('.review .reasoning').allTextContents()).every(x=>x.trim().length>0));
          if(await page.locator('.rebuild-outcome').count())await page.locator('.rebuild-outcome').first().click();
          await caseNumbersShown(page,slug,label+' '+role+' recap');
          await shot(page,label+'-'+role+'-'+w+'-recap');
        }
        ends[role]=page;
      }
      // Replay A with the same context. B and its save must remain complete.
      ends.a.on('dialog',d=>d.accept());await ends.a.locator('#reset').click();
      assert.equal(await ends.a.locator('.reveal').count(),0);
      if(packedRun){
        assert.equal((await ends.a.locator('.progress button.active .n').innerText()).trim(),'第一幕');
        assert.equal(await ends.a.locator('.progress button:disabled').count(),2);
        const kept=await ends.a.evaluate(()=>Object.fromEntries(Object.keys(localStorage).sort().map(k=>[k,localStorage.getItem(k)])));
        const sa='mw12:'+slug.slice(1)+':A',sb='mw12:'+slug.slice(1)+':B',pa=JSON.parse(kept[sa]),pb=JSON.parse(kept[sb]);
        assert.deepEqual(Object.keys(kept),[sa,sa+':notes',sb,sb+':notes'],label+' reset leaves A blank and B whole, under version-free keys');
        assert.ok(pa.unlocked===0&&!pa.reveal&&Object.values(pa.q).every(x=>x.s===false)&&kept[sa+':notes']==='',label+' reset clears A progress and notes');
        assert.ok(pb.reveal===true&&Object.values(pb.q).every(x=>x.s===true)&&kept[sb+':notes']==='笔记 b',label+' B progress and notes kept');
        assert.ok(Object.keys(kept).every(k=>!k.includes(slug)),label+' keys avoid the folder name the legacy replay deletes');
      }
      await ends.b.reload();await ends.b.locator('.reveal').waitFor();
      assert.deepEqual(errors,[],label+' browser errors: '+errors.join('; '));
      console.log(label,w,packedRun?'packed: both roles, every act question, layered feedback, soft gate, full overview, single-column flow, notes box, recap, contrast, 44px targets and isolated replay PASS':'both roles, options, hint, complete review, contrast and isolated replay PASS');
      await context.close();
    }
  }finally{await browser.close();}
  // Covers, their text column and the recap share one width, Chinese lines meet the cover's edge (full matrix: run the script by hand).
  const {runCoverWidthCheck}=await import('./test-casefiles-image-width.mjs');
  const coverCases=(only.length?only:TOP12).filter(slug=>Object.hasOwn(CASEFILES_CONTENT.selected,slug));
  if(coverCases.length)console.log('Twelve-case cover width: '+await runCoverWidthCheck({cases:coverCases,windows:'320,390,1440',zooms:'1,1.5'})+' checks passed.');
}
