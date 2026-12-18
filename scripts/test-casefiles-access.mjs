import vm from 'node:vm';
import {gunzipSync} from 'node:zlib';
import {isDeepStrictEqual} from 'node:util';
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
assert.equal((await c(library)).headers.get('Location'),home+'?next='+encodeURIComponent(library));
assert.equal((await c(home+'unlock',post(key,{Origin:'https://other.example'}))).status,403);
assert.equal((await c(home+'unlock',post('incorrect'))).status,401);
assert.equal((await c(home+'unlock',post(key.toUpperCase()))).headers.get('Location'),library);
const session=await c(home+'unlock',post(key)), ck=session.headers.get('Set-Cookie').split(';')[0];
assert.match(session.headers.get('Set-Cookie'),/; Path=\/; Max-Age=28800; HttpOnly; Secure; SameSite=Strict$/);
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
console.log('All 24 catalog entries: stable routes, two private roles, shared case-only cookie, no editor/raw assets, and no redirect to external hosts.');

const testShort='Test7qK2'; // Synthetic fixture, never deployed.
const shortHash=value=>createHash('sha256').update('mw-casefiles-short-v2:'+value).digest('hex');
const aliasEnv={CASEFILES_ACCESS_SHA256:hash(key),CASEFILES_SHORT_ACCESS_SHA256:shortHash(testShort)};
assert.equal((await c(home+'unlock',post(testShort))).status,401);
assert.equal((await c(home+'unlock',post(testShort.toLowerCase()),aliasEnv)).status,401);
assert.equal((await c(home+'unlock',post(testShort+'!'),aliasEnv)).status,401);
assert.equal((await c(home+'unlock',post(testShort),{...aliasEnv,CASEFILES_SHORT_ACCESS_SHA256:'invalid'})).status,401);
assert.equal((await c(home+'unlock',post(testShort,{Origin:'https://another.example'}),aliasEnv)).status,403);
const shortResponse=await c(home+'unlock',post(testShort),aliasEnv);
assert.equal(shortResponse.status,303);
const shortSet=shortResponse.headers.get('Set-Cookie');
assert.ok(!shortSet.includes(testShort),'short alias is never written to the cookie');
assert.match(shortSet,/=v2\.\d+\.[a-f0-9]{64}; Path=\/; Max-Age=28800; HttpOnly; Secure; SameSite=Strict$/);
const scoped=shortSet.split(';')[0], shortCookie={headers:{Cookie:scoped}};
assert.equal((await c(library,shortCookie,aliasEnv)).status,200);
assert.equal((await c('/casefiles/c24/a.html',shortCookie,aliasEnv)).status,200);
assert.equal((await c('/vip/',shortCookie,aliasEnv)),null);
assert.equal((await c('/casefiles/c24/a.html',shortCookie)).status,303);
assert.equal((await c('/casefiles/c24/a.html',{headers:{Cookie:scoped+'a'}},aliasEnv)).status,303);
assert.equal((await c('/casefiles/c24/a.html',{headers:{Cookie:scoped.split('.')[0]+'.1.'+scoped.split('.')[2]}},aliasEnv)).status,303);
assert.equal((await c('/casefiles/c24/a.html',{headers:{Cookie:scoped.split('=')[0]+'='+testShort}},aliasEnv)).status,303);
assert.equal((await c('/casefiles/c24/a.html',authenticated,aliasEnv)).status,200);
assert.equal((await c(base+'unlock',post(key.toUpperCase()),aliasEnv)).status,303);
assert.equal((await c(base+'unlock',post(testShort),aliasEnv)).headers.get('Location'),base+'start.html');
const legacyShort=await call(base+'unlock',post(testShort),story,aliasEnv);
assert.equal(legacyShort.status,303);
assert.equal((await call(base+'a.html',{headers:{Cookie:legacyShort.headers.get('Set-Cookie').split(';')[0]}},story,aliasEnv)).status,200);
console.log('Short-code alias binding, signed session, rotation, legacy redemption, wrong case and VIP isolation passed.');


const revocationEnv={...aliasEnv,CASEFILES_DISABLE_LEGACY:'1'};
assert.equal((await c(home+'unlock',post(key),revocationEnv)).status,401);
assert.equal((await c(base+'unlock',post(key.toUpperCase()),revocationEnv)).status,401);
assert.equal((await c('/casefiles/c24/a.html',authenticated,revocationEnv)).status,303);
assert.equal((await c('/casefiles/c24/a.html',shortCookie,revocationEnv)).status,200);
assert.equal((await c(home+'unlock',post(testShort),revocationEnv)).status,303);
assert.equal((await c(base+'unlock',post(testShort),revocationEnv)).status,303);
assert.equal((await c(home+'unlock',post(key),{...aliasEnv,CASEFILES_DISABLE_LEGACY:'true'})).status,303);
assert.equal((await c(home+'unlock',post(key),{CASEFILES_DISABLE_LEGACY:'1'})).status,503);
assert.equal((await call(base+'unlock',post(key),story,revocationEnv)).status,401);
assert.equal((await call(base+'a.html',{headers:{Cookie:cookie}},story,revocationEnv)).status,303);
assert.equal((await call(base+'a.html',{headers:{Cookie:legacyShort.headers.get('Set-Cookie').split(';')[0]}},story,revocationEnv)).status,200);
assert.equal((await c('/vip/',shortCookie,revocationEnv)),null);
console.log('Explicit revocation: old credentials/cookies refused, valid alias preserved, exact flag and fail-closed behavior verified.');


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
  assert.deepEqual(summary,{cases:24,pages:72,scripts:58,questions:96,hashMatches:192,codePairs:96,reviews:96,noTypingRoles:48});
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
