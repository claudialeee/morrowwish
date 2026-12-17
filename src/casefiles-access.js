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
  return typeof code==='string'&&caseCodePattern.test(code)&&caseSameHash(await caseDigest(code),hash);
}
export async function handleCasefilesRequest(request,env,content) {
  const u=new URL(request.url), p=u.pathname, method=request.method;
  if(p!=='/casefiles'&&!p.startsWith('/casefiles/'))return null;
  if((p==='/casefiles'||p==='/casefiles/'||p===CASE_PREFIX.slice(0,-1))&&(method==='GET'||method==='HEAD'))
    return caseReply(null,308,{Location:CASE_PREFIX});
  if(!p.startsWith(CASE_PREFIX))return caseReply('未找到案卷',404);
  const slug=p.slice(CASE_PREFIX.length);
  if(slug && slug!=='unlock'&&!CASE_ROUTES.has(slug))return caseReply('未找到案卷',404);
  const hash=env.CASEFILES_ACCESS_SHA256||(content?.accessHash ? caseFallbackDigest : null);
  if(typeof hash!=='string'||!/^[0-9a-f]{64}$/.test(hash)||![...CASE_ROUTES].every(key=>typeof content?.[key]==='string'&&content[key].startsWith('<')))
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
    const code=new URLSearchParams(raw).get('code')?.trim().toLowerCase();
    if(!await caseAuthorized(code,hash))return caseHTML(caseLanding('提取码不正确，请确认后再试。'),401);
    return caseReply(null,303,{Location:CASE_PREFIX+'start.html','Set-Cookie':`${CASE_COOKIE}=${code}; Path=${CASE_PREFIX}; Max-Age=28800; HttpOnly; Secure; SameSite=Strict`});
  }
  if(method!=='GET'&&method!=='HEAD')return caseReply(null,405,{Allow:'GET, HEAD'});
  const cookie=request.headers.get('Cookie')?.split(';').map(part=>part.trim()).find(part=>part.startsWith(CASE_COOKIE+'='))?.slice(CASE_COOKIE.length+1);
  if(!await caseAuthorized(cookie,hash)){
    if(slug)return caseReply(null,303,{Location:CASE_PREFIX});
    return caseHTML(method==='HEAD'?null:caseLanding());
  }
  if(!slug)return caseReply(null,303,{Location:CASE_PREFIX+'start.html'});
  return caseHTML(method==='HEAD'?null:content[slug]);
}
