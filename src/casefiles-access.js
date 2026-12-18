const CASE_PREFIX = '/casefiles/empty-wedding-boat/';
const CASE_COOKIE = '__Secure-mw-case-empty-wedding-boat';
const CASE_ROUTES = new Set(['start.html', 'a.html', 'b.html']);
const caseHeaders = (extra={}) => ({
  'Cache-Control':'private, no-store, max-age=0',
  'X-Robots-Tag':'noindex, nofollow, noarchive',
  'X-Content-Type-Options':'nosniff',
  'Referrer-Policy':'same-origin',
  'Content-Security-Policy':"default-src 'none'; img-src data:; script-src 'unsafe-inline'; style-src 'unsafe-inline'; font-src data:; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
  ...extra
});
const caseReply=(body,status=200,extra={})=>new Response(body,{status,headers:caseHeaders(extra)});
const caseHTML=(body,status=200,extra={})=>caseReply(body,status,{'Content-Type':'text/html; charset=utf-8',...extra});
const caseLanding=(error='')=>`<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>空喜船｜双人推理</title><style>body{margin:0;background:#100e11;color:#f9ede0;font:1.05rem/1.6 system-ui,sans-serif}main{max-width:34rem;margin:auto;padding:14vh 1.4rem 2rem}label,input,button{display:block}input,button{box-sizing:border-box;width:100%;padding:.8rem;margin:.5rem 0 1rem;border-radius:.4rem;font:inherit}input{background:#211b21;color:inherit;border:1px solid #816f74}button{border:0;background:#f4bf97;color:#21151a;font-weight:700}a{color:#f4bf97}p[role=alert]{color:#ffc8aa}</style><main><p>对桌案卷 · 双人推理</p><h1>空喜船</h1>${error?'<p role="alert">'+error+'</p>':''}<form method="post" action="${CASE_PREFIX}unlock"><label for="code">提取码</label><input id="code" name="code" type="password" autocomplete="off" autocapitalize="none" spellcheck="false" maxlength="64" required><button>进入案卷</button></form><p>两位玩家各打开此链接，输入同一个提取码。解锁后先看玩法，再分别选甲本和乙本。</p></main></html>`;
async function caseDigest(code) {
  return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('mw-casefiles-v1:empty-wedding-boat:'+code))),b=>b.toString(16).padStart(2,'0')).join('');
}
function caseSameHash(a,b) {
  let diff=0;for(let i=0;i<64;i++)diff|=a.charCodeAt(i)^b.charCodeAt(i);return diff===0;
}
const caseCodePattern=/^[0-9a-f]{16}$/;
// Production fallback verifier only; the plaintext code never ships in source.
const caseFallbackDigest='9e63fd7423b918384d54e8467067edc3f64cd2abdcfc2b14c8de4d815d62e9a3';
async function caseAuthorized(code,hash) {
  return typeof hash==='string'&&caseVerifierPattern.test(hash)&&typeof code==='string'&&caseCodePattern.test(code)&&caseSameHash(await caseDigest(code),hash);
}

const caseShortPattern=/^[A-Za-z0-9]{8}$/;
const caseVerifierPattern=/^[0-9a-f]{64}$/;
const caseAliasEncoder=new TextEncoder();
const caseHex=bytes=>Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
async function caseAliasDigest(code) {
  return caseHex(new Uint8Array(await crypto.subtle.digest('SHA-256',caseAliasEncoder.encode('mw-casefiles-short-v2:'+code))));
}
async function caseAliasSignature(verifier,expires) {
  const key=await crypto.subtle.importKey('raw',caseAliasEncoder.encode(verifier),{name:'HMAC',hash:'SHA-256'},false,['sign']);
  const sig=await crypto.subtle.sign('HMAC',key,caseAliasEncoder.encode('mw-casefiles-cookie-v2:'+expires));
  return caseHex(new Uint8Array(sig));
}
function caseShortVerifier(env) {
  const v=env.CASEFILES_SHORT_ACCESS_SHA256;
  return typeof v==='string'&&caseVerifierPattern.test(v)?v:null;
}
async function caseGrant(raw,originalVerifier,shortVerifier) {
  if(typeof raw!=='string')return null;
  const code=raw.trim();
  if(caseCodePattern.test(code.toLowerCase()))
    return await caseAuthorized(code.toLowerCase(),originalVerifier)?code.toLowerCase():null;
  if(!shortVerifier||!caseShortPattern.test(code)||!caseSameHash(await caseAliasDigest(code),shortVerifier))return null;
  const expires=Math.floor(Date.now()/1000)+28800;
  return 'v2.'+expires+'.'+await caseAliasSignature(shortVerifier,expires);
}
async function caseCookieAuthorized(value,originalVerifier,shortVerifier) {
  if(await caseAuthorized(value,originalVerifier))return true;
  if(!shortVerifier||typeof value!=='string')return false;
  const token=/^v2\.(\d{1,12})\.([a-f0-9]{64})$/.exec(value);
  if(!token)return false;
  const [_,expiresRaw,provided]=token, now=Math.floor(Date.now()/1000),expires=Number(expiresRaw);
  return expires>now&&expires<=now+28800&&caseSameHash(provided,await caseAliasSignature(shortVerifier,expiresRaw));
}
export async function handleCasefilesRequest(request,env,content,views) {
  if(content?.cases&&views)return handleCasefilesCatalog(request,env,content,views);
  const u=new URL(request.url), p=u.pathname, method=request.method;
  if(p!=='/casefiles'&&!p.startsWith('/casefiles/'))return null;
  if((p==='/casefiles'||p==='/casefiles/'||p===CASE_PREFIX.slice(0,-1))&&(method==='GET'||method==='HEAD'))
    return caseReply(null,308,{Location:CASE_PREFIX});
  if(!p.startsWith(CASE_PREFIX))return caseReply('未找到案卷',404);
  const slug=p.slice(CASE_PREFIX.length);
  if(slug && slug!=='unlock'&&!CASE_ROUTES.has(slug))return caseReply('未找到案卷',404);
  const shortVerifier=caseShortVerifier(env);
  const hash=env.CASEFILES_DISABLE_LEGACY==='1'?null:env.CASEFILES_ACCESS_SHA256||(content?.accessHash ? caseFallbackDigest : null);
  if((!shortVerifier&&!caseVerifierPattern.test(hash||''))||![...CASE_ROUTES].every(key=>typeof content?.[key]==='string'&&content[key].startsWith('<')))
    return caseHTML(method==='HEAD'?null:caseLanding('案卷还没有开放。'),503);
  if(slug==='unlock'){
    if(method!=='POST')return caseReply(null,405,{Allow:'POST'});
    const browserOrigin=request.headers.get('Origin');
    const validOrigin=browserOrigin===u.origin||(u.origin==='https://morrowwish.pages.dev'&&browserOrigin==='https://morrowwish.vercel.app');
    if(!validOrigin||!request.headers.get('Content-Type')?.startsWith('application/x-www-form-urlencoded'))
      return caseHTML(caseLanding('请从案卷页面重新输入提取码。'),403);
    const reader=request.body?.getReader();let count=0;let raw='';const decoder=new TextDecoder();
    if(!reader)return caseReply(null,400);
    for(;;){const {done,value}=await reader.read();if(done)break;count+=value.length;if(count>512){await reader.cancel();return caseReply(null,413);}raw+=decoder.decode(value,{stream:true});}
    raw+=decoder.decode();
    const grant=await caseGrant(new URLSearchParams(raw).get('code'),hash,shortVerifier);
    if(!grant)return caseHTML(caseLanding('提取码不正确，请确认后再试。'),401);
    return caseReply(null,303,{Location:CASE_PREFIX+'start.html','Set-Cookie':`${CASE_COOKIE}=${grant}; Path=${CASE_PREFIX}; Max-Age=28800; HttpOnly; Secure; SameSite=Strict`});
  }
  if(method!=='GET'&&method!=='HEAD')return caseReply(null,405,{Allow:'GET, HEAD'});
  const cookie=request.headers.get('Cookie')?.split(';').map(part=>part.trim()).find(part=>part.startsWith(CASE_COOKIE+'='))?.slice(CASE_COOKIE.length+1);
  if(!await caseCookieAuthorized(cookie,hash,shortVerifier)){
    if(slug)return caseReply(null,303,{Location:CASE_PREFIX});
    return caseHTML(method==='HEAD'?null:caseLanding());
  }
  if(!slug)return caseReply(null,303,{Location:CASE_PREFIX+'start.html'});
  return caseHTML(method==='HEAD'?null:content[slug]);
}


const CASE_LIBRARY = '/casefiles/library/';
const CASE_CATALOG = '/casefiles/';
async function caseCatalogPage(entry, file) {
  if(typeof entry?.gzip!=='string')return null;
  const bytes=Uint8Array.from(atob(entry.gzip),ch=>ch.charCodeAt(0));
  const pages=JSON.parse(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).text());
  let page=Object.hasOwn(pages,file) ? pages[file] : null;
  if(typeof page!=='string'||!/^<!doctype html>/i.test(page))return null;
  // Published mystery pages must never disclose plot-sensitive content notices.
  // Strip the legacy start-page notice and both role-template renderers; keep the
  // evidence, dialogue, role instructions, and game progression intact.
  page=page.replace(/<p class="mature">内容提示：[^<]*<\/p>/g,'')
    .replace(/"notice":"(?:[^"\\]|\\.)*"/g,'"notice":"无"')
    .replace("'+(d.notice!=='无'?'<p class=\"notice\">内容提示：'+esc(d.notice)+'</p>':'')+'",'')
    .replace(/<p class="small">'\+esc\(DATA\.notice\)\+'<\/p>/g,'')
    .replace(/　｜　'\+esc\(DATA\.notice\)\+'/g,'');
  // Dossier tasks use dark ink on a paper surface. The inherited dark panel
  // background made their prompts nearly invisible on desktop and mobile.
  if(file!=='start.html' && /<html\b[^>]*\bdata-format="dossier"[^>]*>/i.test(page)){
    page=page.replace('</head>',`<style id="case-task-contrast">
html[data-studio][data-format="dossier"] #task{background:#f1e3d2!important;color:#34251f!important;border-color:#be9b82!important}
html[data-studio][data-format="dossier"] #task :is(h2,.phase,.phase span,.mini,.qtext,.hint,.hint p,.hintText,#hintText){color:#573b32!important}
html[data-studio][data-format="dossier"] #task .hint{border-color:#c0a189!important}
html[data-studio][data-format="dossier"] #task .feedback:not(.good):not(.bad){background:#e8d5c1!important;color:#4f332b!important;border-color:#c0a189!important}
</style></head>`);
  }
  return file==='start.html' ? page.replace('</main>','<p><a href="/casefiles/library/">返回 24 案目录</a></p></main>') : page;
}
function caseCatalogTarget(path,content) {
  const m=/^\/casefiles\/(empty-wedding-boat|c\d{2})(?:\/(start\.html|a\.html|b\.html|unlock)?)?$/.exec(path);
  if(!m||!Object.hasOwn(content.cases,m[1]))return null;
  const root=CASE_CATALOG+m[1]+'/';
  return {slug:m[1],root,file:m[2]||'',rootNeedsSlash:path===root.slice(0,-1)};
}
function caseCatalogReturn(raw,content) {
  if(raw===CASE_LIBRARY)return raw;
  const t=typeof raw==='string' ? caseCatalogTarget(raw,content) : null;
  return t&&t.file!=='unlock' ? t.root+(t.file||'start.html') : CASE_LIBRARY;
}
async function handleCasefilesCatalog(request,env,content,views) {
  const u=new URL(request.url),p=u.pathname,method=request.method;
  const get=method==='GET'||method==='HEAD';
  if(p!=='/casefiles'&&!p.startsWith(CASE_CATALOG))return null;
  if(p==='/casefiles' && get)return caseReply(null,308,{Location:CASE_CATALOG});
  if(p==='/casefiles/library'&&get)return caseReply(null,308,{Location:CASE_LIBRARY});
  const target=caseCatalogTarget(p,content);
  const unlock=p===CASE_CATALOG+'unlock'||target?.file==='unlock';
  if(!unlock&&p!==CASE_CATALOG&&p!==CASE_LIBRARY&&!target)return caseReply('未找到案卷',404);
  if(!unlock&&!get)return caseReply(null,405,{Allow:'GET, HEAD'});
  if(target?.rootNeedsSlash&&get)return caseReply(null,308,{Location:target.root});
  const shortVerifier=caseShortVerifier(env);
  const hash=env.CASEFILES_DISABLE_LEGACY==='1'?null:env.CASEFILES_ACCESS_SHA256||caseFallbackDigest;
  if((!shortVerifier&&!caseVerifierPattern.test(hash||''))||!Array.isArray(content.catalog)||!content.catalog.length)
    return caseHTML(method==='HEAD'?null:views.unlock('案卷暂时无法打开。'),503);
  const next=caseCatalogReturn(u.searchParams.get('next'),content);
  if(unlock){
    if(method!=='POST')return caseReply(null,405,{Allow:'POST'});
    const origin=request.headers.get('Origin');
    const sameOrigin=origin===u.origin||(u.origin==='https://morrowwish.pages.dev'&&origin==='https://morrowwish.vercel.app');
    if(!sameOrigin||!request.headers.get('Content-Type')?.startsWith('application/x-www-form-urlencoded'))
      return caseHTML(views.unlock('请回到合集页面重新输入提取码。'),403);
    const reader=request.body?.getReader();if(!reader)return caseReply(null,400);
    let count=0,raw='';const textDecoder=new TextDecoder();
    for(;;){const {done,value}=await reader.read();if(done)break;count+=value.length;if(count>512){await reader.cancel();return caseReply(null,413);}raw+=textDecoder.decode(value,{stream:true});}
    const form=new URLSearchParams(raw+textDecoder.decode());
    const grant=await caseGrant(form.get('code'),hash,shortVerifier);
    const dest=target ? target.root+'start.html' : caseCatalogReturn(form.get('next')||next,content);
    if(!grant)return caseHTML(views.unlock('提取码不正确，请确认后再试。',dest),401);
    return caseReply(null,303,{Location:dest,'Set-Cookie':CASE_COOKIE+'='+grant+'; Path=/casefiles/; Max-Age=28800; HttpOnly; Secure; SameSite=Strict'});
  }
  const candidates=(request.headers.get('Cookie')||'').split(';').map(v=>v.trim()).filter(v=>v.startsWith(CASE_COOKIE+'=')).slice(0,4);
  let authorized=false;
  for(const v of candidates){if(await caseCookieAuthorized(v.slice(CASE_COOKIE.length+1),hash,shortVerifier)){authorized=true;break;}}
  if(p===CASE_CATALOG){
    if(authorized)return caseReply(null,303,{Location:next});
    return caseHTML(method==='HEAD'?null:views.unlock('',next));
  }
  if(!authorized)return caseReply(null,303,{Location:CASE_CATALOG});
  if(p===CASE_LIBRARY)return caseHTML(method==='HEAD'?null:views.library(content.catalog),200,{'Content-Security-Policy':caseHeaders()['Content-Security-Policy'].replace('img-src data:',"img-src 'self' data:")});
  if(!target.file)return caseReply(null,303,{Location:target.root+'start.html'});
  if(method==='HEAD')return caseHTML(null);
  try {
    const page=await caseCatalogPage(content.cases[target.slug],target.file);
    return page===null ? caseReply('案卷暂时无法打开',503) : caseHTML(page,200,{'Content-Security-Policy':caseHeaders()['Content-Security-Policy'].replace('img-src data:',"img-src 'self' data:")});
  } catch {return caseReply('案卷暂时无法打开',503);}
}


