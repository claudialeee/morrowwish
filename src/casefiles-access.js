const CASE_PREFIX = '/casefiles/empty-wedding-boat/';
const CASE_COOKIE = '__Secure-mw-case-empty-wedding-boat';
const CASE_ROUTES = new Set(['start.html', 'a.html', 'b.html']);
const caseHeaders = (extra={}) => ({
  'Cache-Control':'private, no-store, max-age=0',
  'X-Robots-Tag':'noindex, nofollow, noarchive',
  'X-Content-Type-Options':'nosniff',
  'Referrer-Policy':'same-origin',
  'Content-Security-Policy':"default-src 'none'; img-src 'self' data:; script-src 'unsafe-inline'; style-src 'unsafe-inline'; font-src data:; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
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
// Development-only memorable extraction code (digest only, no plaintext).
const CASE_DEV_DIGEST='a1dadc4f9d884cfbfa2ab47079968fc94a5d6fc0d20c9479dbffb51191bd8598';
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
  if(!caseShortPattern.test(code))return null;
  const digest=await caseAliasDigest(code);
  const isDev=caseSameHash(digest,CASE_DEV_DIGEST);
  if(!isDev&&(!shortVerifier||!caseSameHash(digest,shortVerifier)))return null;
  const expires=Math.floor(Date.now()/1000)+28800;
  return 'v2.'+expires+'.'+await caseAliasSignature(shortVerifier||CASE_DEV_DIGEST,expires);
}
async function caseCookieAuthorized(value,originalVerifier,shortVerifier) {
  if(await caseAuthorized(value,originalVerifier))return true;
  if(typeof value!=='string')return false;
  const token=/^v2\.(\d{1,12})\.([a-f0-9]{64})$/.exec(value);
  if(!token)return false;
  const [_,expiresRaw,provided]=token, now=Math.floor(Date.now()/1000),expires=Number(expiresRaw);
  if(!(expires>now&&expires<=now+28800))return false;
  // caseGrant signs with the configured verifier when there is one, so only that key is accepted;
  // the digest in source signs sessions only where no verifier is configured.
  return caseSameHash(provided,await caseAliasSignature(shortVerifier||CASE_DEV_DIGEST,expiresRaw));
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

// Interaction layer (2026-12-17): remote invite link, layered wrong-answer
// feedback, in-world wording, waiting-player field actions, joint ending.
// Applied at serve time so packaged payloads and their contract stay intact.
const MW_WORDS=[
 ['>确认答案</button>','>就按这个往下查</button>'],
 ['>提交判断</button>','>就按这个往下查</button>'],
 ['先选择一个结论和一条依据。','先定一个说法，再挑一条能撑住它的证物。'],
 ["'本轮你提交'","'这一幕由你开口'"],
 ["'本轮搭档提交'","'这一幕听搭档开口'"],
 ["' 轮 <span> / </span> '","' 幕 <span>·</span> '"],
 ['先听搭档手里那条线索，再选你们的结论和依据。','先听搭档说完，再把说法和证物一起摆上桌。'],
 ['把你看到的告诉搭档。两人商量好，再选结论和理由。','把你看到的告诉搭档。商量好了，再一起定说法、挑证物。'],
 ['先问搭档，再一起选结论和理由。','先问搭档，再一起定说法、挑证物。'],
 ['先交换两端材料，再提交结论和依据。先听听搭档那边的消息，再想哪两件事能对得上。','先交换两端材料。听完搭档那边的消息，再想哪两件事能对得上。'],
 ['卡住了 · 提示','卡住了 · 翻翻提示'],
 ['>需要提示？</button>','>卡住了 · 翻翻提示</button>'],
 ['<strong>结论：</strong>','<strong>我们定的说法：</strong>'],
 ['<strong>依据：</strong>','<strong>钉住它的证物：</strong>'],
 ['结案后，你们怎么做？','最后一件事，先和搭档商量好'],
 ['本端调查笔记（不会同步到搭档）','随手记（可不记，不影响查案）'],
 ['记下时间、编号、矛盾和待核实问题','想记一句就记，不记也行'],
 ['记下搭档的关键信息','想记一句就记，不记也行'],
 ['先和搭档商量。选哪种处理，不改变你们找到的事实，但会决定接下来谁出面、谁被保护。','先和搭档商量，两个人选同一个。选哪种处理，不改变你们找到的事实，但会决定接下来谁出面、谁被保护。选完读给搭档听，他那边也要点同一个。'],
];
const MW_WAIT_SCRIPT = `<style>#task{color:#f3e7d7!important}#task h2,#task p,#task label,#task .mini,#task .small{color:#f3e7d7!important}.mw-wait{color:#f3e7d7!important;background:rgba(255,246,234,.07)}.mw-wait button{color:#f3e7d7!important;background:rgba(255,246,234,.09)!important}.mw-close{color:#f3e7d7!important;background:rgba(255,246,234,.07)}</style><script>(()=>{const WAIT='等搭档答对，再一起进下一幕。';
document.addEventListener('click',e=>{if(e.target.id==='hintBtn'||e.target.id==='hint')window.__mwWrong=0;
const la=e.target.closest&&e.target.closest('.last-act');if(la&&e.target.tagName==='BUTTON'&&!la.querySelector('.mw-same')){const p=document.createElement('p');p.className='mw-same';p.textContent='搭档那边点了吗？两边选同一个，才算定。';la.append(p);}});
function pop(kind,title,sub,btnText,onBtn){let o=document.querySelector('.mw-pop');if(o)o.remove();
o=document.createElement('div');o.className='mw-pop';
o.style.cssText='position:fixed;inset:0;z-index:200;display:grid;place-items:center;background:rgba(10,6,8,.72);padding:20px';
const card=document.createElement('div');
card.style.cssText='max-width:420px;width:100%;text-align:center;padding:28px 22px;border-radius:16px;background:'+(kind==='good'?'linear-gradient(160deg,#1e4634,#14301f)':kind==='done'?'linear-gradient(160deg,#5a3a1e,#3a2410)':'linear-gradient(160deg,#5a2320,#38120f)')+';border:2px solid '+(kind==='good'?'#7bd8ad':kind==='done'?'#e8b36a':'#ffa99e')+';color:#fff6e9;box-shadow:0 24px 60px rgba(0,0,0,.6);animation:mwPopIn .28s cubic-bezier(.2,1.6,.4,1)';
card.innerHTML='<div style="font-size:52px;line-height:1">'+(kind==='good'?'✓':kind==='done'?'🎉':'✗')+'</div><div style="font-size:30px;font-weight:800;margin:10px 0 6px">'+title+'</div><div style="font-size:15px;opacity:.92;line-height:1.6">'+sub+'</div>';
const b=document.createElement('button');b.type='button';b.textContent=btnText;
b.style.cssText='margin-top:18px;width:100%;min-height:52px;font:inherit;font-size:17px;font-weight:800;border:0;border-radius:10px;background:#f3e5d4;color:#352826;cursor:pointer';
b.onclick=()=>{o.remove();if(onBtn)onBtn();};
card.append(b);o.append(card);
if(!document.getElementById('mw-pop-css')){const st=document.createElement('style');st.id='mw-pop-css';st.textContent='@keyframes mwPopIn{from{transform:scale(.7);opacity:0}to{transform:scale(1);opacity:1}}@keyframes mwShake{0%,100%{transform:translateX(0)}20%{transform:translateX(-9px)}40%{transform:translateX(9px)}60%{transform:translateX(-6px)}80%{transform:translateX(6px)}}';document.head.append(st);}
if(kind==='bad')card.style.animation='mwShake .45s ease';
document.body.append(o);b.focus();}
let lastFb='';
function watchFb(){const f=document.querySelector('.feedback');if(!f)return;
const txt=f.textContent.trim();if(!txt||txt===lastFb)return;lastFb=txt;
if(f.classList.contains('good')||txt.startsWith('答对了')){const nb=[...document.querySelectorAll('button')].find(x=>x.textContent==='进下一幕'||x.textContent==='看结案复盘');
pop('good','答对了！','结论和证物都对上了。告诉搭档一声，一起往下查。',nb?nb.textContent:'好',()=>{if(nb)nb.click();});}
else if(f.classList.contains('bad')){pop('bad','不对',txt,'再想想',null);}}
function scan(){watchFb();
const rev=document.querySelector('.reveal,.verdict');
if(rev&&rev.offsetParent!==null&&!window.__mwDone){window.__mwDone=1;
pop('done','结案了！','真相就在下面，慢慢看。看完可以换边再查一遍，或者去下一案。','看真相',()=>rev.scrollIntoView({behavior:'smooth'}));}
if(document.querySelector('.feedback.good')){window.__mwWrong=0;window.__mwTalked=0;}const task=document.getElementById('task')||document.body;}
function replay(){if(!confirm('重玩本案？这一本的进度会清掉，从第一幕重新查。'))return;const slug=location.pathname.split('/').filter(Boolean).pop().replace('.html','');const dir=location.pathname.split('/').slice(-2,-1)[0];for(let i=localStorage.length-1;i>=0;i--){const k=localStorage.key(i);if(k&&(k.includes(dir)||k.includes('boat-account')))localStorage.removeItem(k);}location.reload();}
if(!document.querySelector('.mw-replay')){const rb=document.createElement('button');rb.type='button';rb.className='mw-replay';rb.textContent='重玩本案';rb.style.cssText='position:fixed;right:14px;bottom:calc(14px + env(safe-area-inset-bottom));z-index:60;min-height:44px;padding:.55rem 1rem;font:inherit;font-weight:700;border-radius:999px;border:1px solid #a87561;background:rgba(28,20,24,.92);color:#f9ede0;cursor:pointer';rb.onclick=replay;document.body.append(rb);}
new MutationObserver(scan).observe(document.body,{subtree:true,childList:true});scan();})();</script>`;
const MW_START = `<script>(()=>{const q=new URLSearchParams(location.search),role=q.get('role');
const leaves=document.querySelectorAll('.roles .leaf');
if((role==='a'||role==='b')&&leaves.length===2){const i=role==='a'?0:1,leaf=leaves[i];
leaf.style.outline='3px solid #c06a5e';leaf.style.outlineOffset='3px';
const tag=document.createElement('p');tag.textContent='搭档邀你查这一本';tag.style.cssText='font-weight:700;margin:.4rem 0';
leaf.prepend(tag);const a=leaf.querySelector('a');if(a)a.textContent=role==='a'?'就查甲本 →':'就查乙本 →';
leaf.scrollIntoView({block:'center'});}})();</script>`;
const MW_READABLE_STYLE = `<style id="mw-readable">
/* Paper surfaces use dark ink; dark surfaces use light text. No global heading overrides. */
html[data-studio] .stage-grid>section#task,html[data-studio] #task,html[data-studio] .query{background:#f0e2d2!important;color:#302723!important;color-scheme:light}
html[data-studio] #task :is(h2,h3,h4,p,legend,.eyebrow,.qtext,.q-title,.prompt,.phase,.mini,.small),html[data-studio] .query :is(h2,h3,p,legend,.qtext,.small),html[data-studio] :is(.paper,.reveal,.verdict,.review) :is(h2,h3,h4,p,summary,legend,.mini,.small){color:#302723!important}
html[data-studio] #task .feedback.good{background:#d9e7db!important;color:#234b35!important}
html[data-studio] #task .feedback.bad{background:#f6d8cb!important;color:#752d28!important}
html[data-studio] #task .feedback:not(.good):not(.bad){background:#f7eadb!important;color:#47382e!important}
html[data-studio] #task .choice,html[data-studio] .query .choice,html[data-studio] button.case-investigate{background:#fff6e8!important;color:#2b1a12!important;border:1.5px solid #a97c50!important;font-size:16px!important;line-height:1.55}
html[data-studio] #task .choice:has(input:checked),html[data-studio] .query .choice:has(input:checked){background:#f7d9a8!important;border-color:#9b5138!important;box-shadow:inset 3px 0 #9b5138}
html[data-studio] #task .choice input{accent-color:#844139}
html[data-studio] #task button,html[data-studio] .query button{min-height:44px}
html[data-studio] #task :is(.ghost,.primary),html[data-studio] .query :is(.ghost,.primary){background:#78443c!important;color:#fff5e7!important;border-color:#6d302b!important}
html[data-studio] #task :is(.ghost,.primary):disabled{opacity:.62}
html[data-studio] .reveal h2,html[data-studio] .review h3{color:#532f28!important}
html[data-studio] .case-ending{white-space:pre-wrap;line-height:1.85;font-size:16px;margin:0 0 1em}
html[data-studio] .review-details summary{cursor:pointer;font-weight:700;margin:16px 0 8px}
html[data-studio] .review .reasoning{line-height:1.7}
html[data-studio] .rebuild-outcome{margin:.6rem 0;white-space:normal;text-align:left}
html[data-studio] .stage-grid>.panel:not(#task)>h2,html[data-studio] .stage-grid>.panel:not(#task)>.mini{color:#f4e6db!important}
html[data-studio] .pinboard .mini,html[data-studio] .notes .mini{color:#f0d8c3!important}
html[data-studio][data-format="dossier"][data-has-art="yes"] .hero{background-image:linear-gradient(90deg,#20171bf2 0%,#23191caf 50%,#23191c40 100%),var(--case-art,none)!important}
html[data-studio] .docbody{font-size:16px;line-height:1.8}
html[data-studio] .progress button:disabled{opacity:.75}
html[data-studio] .progress button:disabled strong{color:#d3bca6}
html[data-studio] .footer{gap:12px;flex-wrap:wrap}
html[data-studio] #reset{min-height:44px}
@media(max-width:420px){html[data-studio] .progress button{padding:8px 5px!important;font-size:12px!important;overflow-wrap:anywhere}html[data-studio] .stage-grid>.panel{padding:12px!important}.leaf{padding:12px}.roles{grid-template-columns:1fr!important}}
</style>`;
function mwInteraction(page,file,clean=false){
  if(file==='start.html')return page.replace('</main>',MW_START+'</main>');
  // Case 02 uses the older dossier renderer with per-stage scene fields.
  // Supply safe fallbacks before that renderer starts; no change to unlock or navigation.
  if(/"id"\s*:\s*"02"/.test(page)){
    page=page.replace("'+d.illustration+'","'+(d.illustration||'')+'")
      .replace('DATA.scene[docIndex]','(DATA.scene?.[docIndex]||DATA.stages[docIndex].scene||DATA.stages[docIndex].goal)');
  }

  // Retired interaction panels from older story concepts are not case evidence.
  if(/"id"\s*:\s*"(02|07|12|13|15|16)"/.test(page))
    page=page.replace('makeLab(p,DATA.id,DATA.role,docIndex);','/* obsolete puzzle panel omitted */');
  if(/"id"\s*:\s*"03"/.test(page))
    page=page.replace("'镜水':['清','闷']","'镜水':['闷','闷']");
  for(const [a,b] of MW_WORDS)page=page.split(a).join(b);
  page=page.replace(/if\(hash\(DATA\.id\+'\|'\+view\+'\|'\+DATA\.role\+'\|a\|'\+a\.value\)!==q\.checkA\|\|hash\(DATA\.id\+'\|'\+view\+'\|'\+DATA\.role\+'\|r\|'\+r\.value\)!==q\.checkR\)\{f\.className='feedback bad';f\.textContent='[^']*';return\}/,
  ()=>`{const _aOk=hash(DATA.id+'|'+view+'|'+DATA.role+'|a|'+a.value)===q.checkA,_rOk=hash(DATA.id+'|'+view+'|'+DATA.role+'|r|'+r.value)===q.checkR;if(!_aOk||!_rOk){f.className='feedback bad';window.__mwWrong=(window.__mwWrong||0)+1;if(window.__mwWrong>=3&&!window.__mwTalked){window.__mwTalked=1;f.textContent='先停一下：把你挑的那条证物读给搭档听，听完再点一次。';return}f.textContent=_aOk?'方向对了，就差那条能钉住它的证物——你挑的这条还撑不起它。把两边的证物再对一遍。':_rOk?'证物找对了，可它指向的不是这个说法。再看看这条证物到底排除了谁。':'这两样还拼不到一起。先别换选项——各自把手里最确定的一条说给对方听。';if(window.__mwWrong>=2){var _h=document.getElementById('hintBtn');if(_h&&!_h.dataset.mwHot){_h.dataset.mwHot='1';_h.textContent='先翻翻提示，再商量';_h.style.outline='2px solid currentColor';_h.style.fontWeight='700'}}return}}`);
  page=page.replace(/if\(hash\(DATA\.role\+'\|'\+v\+'\|a\|'\+a\.value\)!==q\.checkA\|\|hash\(DATA\.role\+'\|'\+v\+'\|r\|'\+b\.value\)!==q\.checkR\)\{\$\('feedback'\)\.textContent='[^']*';return\}/,
  ()=>`{const _aOk=hash(DATA.role+'|'+v+'|a|'+a.value)===q.checkA,_rOk=hash(DATA.role+'|'+v+'|r|'+b.value)===q.checkR;if(!_aOk||!_rOk){window.__mwWrong=(window.__mwWrong||0)+1;$('feedback').textContent=_aOk?'方向对了，就差那条能钉住它的证物——你挑的这条还撑不起它。把两边的证物再对一遍。':_rOk?'证物找对了，可它指向的不是这个说法。再看看这条证物到底排除了谁。':'这两样还拼不到一起。先别换选项——各自把手里最确定的一条说给对方听。';if(window.__mwWrong>=2){var _h=document.getElementById('hint');if(_h&&!_h.dataset.mwHot){_h.dataset.mwHot='1';_h.textContent='先翻翻提示，再商量';_h.style.outline='2px solid currentColor';_h.style.fontWeight='700'}}return}}`);
  // The selected collection already has native task feedback, reset and navigation.
  // Do not inject a second replay button, a modal for every answer, or override paper ink.
  if(clean){
    // The start page already assigned each role. Help remains available on demand.
    page=page.replace(/if\s*\(\s*!st\.seen\s*\)\s*guide\(true\);?/,'')
      .replace('function guide(initial)','function guide()')
      .replace(/m\.innerHTML=initial\?'[^']*一人选甲，一人选乙[^']*':/,'m.innerHTML=');
    return page.replace('</body>',MW_READABLE_STYLE+'</body>');
  }
  page=page.replace("st.solved[view]=true;if(view<2){st.unlocked=view+1;save();show(st.unlocked)}else{save();drawTask();$('verdict').scrollIntoView({behavior:'smooth'})}",
  "st.solved[view]=true;if(view<2)st.unlocked=view+1;save();f.className='feedback good';f.textContent='答对了。结论和证物都对上了。';var _nb=document.createElement('button');_nb.type='button';_nb.className='primary block';_nb.style.marginTop='10px';_nb.textContent=view<2?'进下一幕':'看结案复盘';_nb.onclick=()=>{if(view<2)show(st.unlocked);else{drawTask();$('verdict').scrollIntoView({behavior:'smooth'})}};f.after(_nb);_nb.focus()");
  page=page.replace("s.solved[v]=true;if(v<2){s.step=v+1;v=s.step;save();render()}else{save();render();$('ending')?.scrollIntoView({behavior:'smooth'})}",
  "s.solved[v]=true;save();$('feedback').textContent='答对了。结论和证物都对上了。';var _nb=document.createElement('button');_nb.type='button';_nb.className='primary block';_nb.style.marginTop='10px';_nb.textContent=v<2?'进下一幕':'看结案复盘';_nb.onclick=()=>{if(v<2){s.step=v+1;v=s.step;save();render()}else{render();$('ending')?.scrollIntoView({behavior:'smooth'})}};$('feedback').after(_nb);_nb.focus()");
  page=page.replace("button.onclick=()=>{st.disposition=i;",
    "button.onclick=()=>{if(button.dataset.mwArm!=='1'){button.dataset.mwArm='1';button.textContent='搭档也选这个？再点一次，就这么定';return}st.disposition=i;");
  return page.replace('</body>','<style>.choice,.choices label,button.case-investigate{background:#fff6e8!important;color:#2b1a12!important;border:1.5px solid #a97c50!important;font-size:16px!important;font-weight:600!important}.choice *,button.case-investigate *{color:#2b1a12!important}.choice:has(input:checked){background:#ffe3b3!important;border-color:#c06a2e!important}.task h2,.task h3,.panel h2,.panel h3,.eyebrow,.question h2,.question h3,.q-title,.prompt,legend,label.q{color:#f7e3c8!important}h2,h3{color:#f7e3c8}</style>'+MW_WAIT_SCRIPT+'</body>');
}


// Every casefiles page gets a visible back button to the previous level:
// unlock/library -> site home, start -> library, role pages -> start.
function mwWithBack(html,href,label){
  if(typeof html!=='string'||html.includes('id="mw-back"'))return html;
  if(!html.includes('morrowwish-mark.svg'))
    html=html.replace('</title>','</title><link rel="icon" type="image/svg+xml" href="/art/morrowwish-mark.svg">');
  const nav='<nav id="mw-back" style="position:fixed;top:calc(env(safe-area-inset-top,0px) + .7rem);left:.7rem;z-index:9999">'
    +'<a href="'+href+'" style="display:inline-flex;align-items:center;gap:.35rem;min-height:44px;padding:.45rem .9rem;border-radius:999px;background:rgba(24,17,20,.82);color:#f9ede0;text-decoration:none;font:600 .95rem/1 system-ui,sans-serif;border:1px solid rgba(249,237,224,.35);backdrop-filter:blur(6px)">'
    +'<span aria-hidden="true">\u2190</span>'+label+'</a></nav>';
  return html.includes('</body>')?html.replace('</body>',nav+'</body>'):html+nav;
}


const CASE_SOURCE_CREDITS={
  c02:'取材自南宋宋慈《洗冤集录》卷二〈疑难杂说下〉中的镰刀案。',
  c04:'取材自阿瑟·柯南·道尔《蓝宝石案》（The Adventure of the Blue Carbuncle）。',
  c12:'取材自清代蒲松龄《聊斋志异·胭脂》。',
  c13:'取材自“乌盆诉冤”的公案故事，见元杂剧《玎玎珰珰盆儿鬼》及《三侠五义》第五回。',
  c22:'取材自东晋干宝《搜神记》卷十一〈三王墓〉。柳生、许简及本案的查证过程为改编。'
};
const CASE22_REASON='收条编号和左耳的旧伤，都与辰时的验尸记录对上';
const CASE22_EXPLANATION='乙十七只是牢房号。收条把眉间尺和入狱编号“三十一”对上；师母记得的左耳旧伤，也和验工亲眼所见的一样。验工和狱卒在辰时就签字确认了死讯。宫门簿记的是申时的事，他不可能午后闯宫。';
function case22Editorial(page) {
  return page.replace(/const DATA\s*=\s*(\{.+\});(?=\r?\n)/,(_,raw)=>{
    const d=JSON.parse(raw);
    if(d.id!=='22')return _;
    const first=d.stages[0];
    if(d.role==='A'){
      d.identity='柳生｜你原是铸剑坊的账房。师父干将被杀后，你逃过一劫。今夜，师母拿着给儿子送衣的收条来找你。宫里贴了张告示，她儿子竟成了刺客。';
      first.card.title='师母带来的收条';
      first.card.body='楚王死讯刚传出来，师母就来找你了。三天前，官兵抓走了她的儿子眉间尺。她去牢门口给儿子送衣，守门人收下衣服，当面开了张收条：“眉间尺，乙十七牢，入狱第三十一号。”她一直留着那张纸，本想日后凭它问衣服送到没有。\n\n宫门口新贴的告示说，今天午后有两人闯宫，和楚王一起死了。画像上竟有眉间尺。师母抓住你的手：“他们还让我等回话。人怎么就成了刺客？”\n\n你要走时，师母又叫住你：“他小时候摔在井沿上，左耳尖少了一角。画像上画不出来，你见了人就认得。”你带着收条去见许简。他能查到狱里那天究竟发生了什么。';
      first.question.hint='把入狱编号和左耳的旧伤告诉许简。问他是只见到了判决，还是有验明死者的记录。';
      first.question.reasons.find(x=>x.id==='9212da9a').text=CASE22_REASON;
      d.stages[1].card.title='铸剑坊的旧账';
      d.stages[1].card.body='你翻出铸剑坊的旧账。封坊那天，官兵带走了二十名匠人。官府贴告示，说人已经领了钱，各自回家。家属在作坊门口等过，也挨家找过：人没回来，钱也没到家。三户人一起去县衙报失踪，县衙把状纸退了，说告示上写了回乡，让他们自己去找。\n\n你当年管发钱，知道有人领了赏，得在名字后面按手印。那天的账还在，二十个人的名字后面一个手印都没有。这本账只能说明官府说的「领赏」对不上。人去了哪儿，还得查宫里接走他们时留下的记录。\n\n陶梁那天不当值，躲过了抓捕。他弟弟陶泽没回来。有人告诉他，陶泽死在牢里，但这么多年，家里既没领到遗物，也没见过一张写着死讯的公文。前些日子，眉间尺来找陶梁，想给父亲讨个说法。两人挨户去问，记下了愿意作证的人。眉间尺把那张名单托给陶梁：“要是我再来不了，也请你替他们问下去。”三天前，官兵抓了眉间尺。陶梁答应过师母会把人带回来。昨天他把原账交给你时说：“都说我弟弟死在他们手里。王要是连眉间尺也不放过，我就让他偿命。”\n\n旧账里有兄弟俩领铁牌的记录：十六号是陶梁，十七号是陶泽。昨天陶梁来抄那二十人的名字，说宫里召他交账。他只带抄本，原账留给你：“今晚等不到我，就把这份交给家属。别也让人说我回了乡。”';
    }else if(d.role==='B'){
      first.card.title='两个人签过字的死囚册';
      first.card.body='你在内廷整理文书。午前，狱里送来两张纸。头一张是行刑记录，写着“乙十七牢，入狱第三十一号，辰时行刑”。验工在末尾写道：“验时人已死。左耳上沿旧缺一角，边缘早已愈合。”这两句下面有验工的印，也有在场狱卒的签字。第二张是交领单：同一个编号，首级已经交到外殿，由当值内侍签收。\n\n到了申时，宫里才报楚王死了。宫门簿上写着，午后只有一名外客进宫，拿的是楚王的召令。狱里的两张纸都没写姓名。问柳生：收条写的是谁？家里人认不认得这处旧伤？';
    }
    if(d.role==='B'){
      const second=d.stages[1];
      second.card.body='你查了宫门簿。午后拿着召令进宫的人叫陶梁。守门人扣下他的铁牌，抄了牌号：十六。陶梁没带剑。他经过你桌前，把一张申状塞给你：“上回多亏你。我要是出不来，别把这张也交了。”\n\n半个月前，陶梁来问弟弟的下落，门房把他挡在外头。你翻到封坊时交给宫门的一页交接单。上面只写了把人交给王家新设的剑坊，具体谁到了、后来被送去哪里，都另记在押送簿上。你把这条线索告诉了陶梁。今天他递来的纸上列着二十个名字。最后写着一句话：“官兵带走他们时，要在押送簿上写明送到哪儿。请让我看那一页。”这份请求原是递给廷尉的，楚王把它截下，召陶梁进宫交账。陶梁临进门前跟你说：如果真能见到押送簿，他要抄下人被送去哪里，带给等在家里的人。\n\n内廷事后的告示说他是来盗剑的。你得问柳生：这块铁牌是谁的？陶梁跟这二十人有什么关系？';
      second.question.prompt='陶梁为什么明知有危险，还要进宫？';
      second.question.answers.find(x=>x.id==='6bbdea78').text='他要查工匠的下落，也准备向楚王讨命债';
      second.question.reasons.find(x=>x.id==='813b47a5').text='申状上写着查押送簿，柳生亲耳听见他要楚王偿命';
      second.question.hint='你有他的申状。问问柳生，陶梁进宫前还说了什么。';
      d.stages[2].card.body='你按交接单上的番号去找旧卷，在处决册里看到了陶泽的名字。陶泽和另外十九名匠人都在册上，末尾盖的是楚王的印。告示上说的领赏回乡，没有一个是真的。\n\n值殿人的原始笔录也还在：楚王说，只要交出原账，就放陶梁走。陶梁说起弟弟和眉间尺，随后主动向楚王动手。值殿人把这件事记在申时，眉间尺的验尸记录却写的是辰时。\n\n'+d.stages[2].card.body;
    }
    const end=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(d.reveal),c=>c.charCodeAt(0))));
    end.review[0].reason=CASE22_REASON;
    end.review[0].explain=end.review[0].explanation=CASE22_EXPLANATION;
    const secondReview=end.review[1];
    secondReview.prompt='陶梁为什么明知有危险，还要进宫？';
    secondReview.answer='他要查工匠的下落，也准备向楚王讨命债';
    secondReview.reason='申状上写着查押送簿，柳生亲耳听见他要楚王偿命';
    secondReview.explain=secondReview.explanation='申状是真的，陶梁确实想查工匠被带去了哪里。但他不只为查册进宫。柳生听见他发过誓：如果王连眉间尺也不放过，他就要王偿命。两份材料放在一起，才看得见他既有申诉，也有报仇的打算。后来值殿人的笔录证明，他没有接受离开的机会，是自己决定动手的。';
    end.ending="十六年前，楚王要把铸剑的手艺留在王家。剑一铸成，他就下令关掉干将的作坊，把工匠押去给王室做工，不许他们回家。干将不肯交人，被杀了。官府贴告示说工匠领了赏钱，各自回家。家属没见到人，也没收到钱，去县衙报失踪，县衙却拿那张告示把他们打发走了。柳生翻出的账上，凡是领过钱的人，名字后面都有手印；这二十个人的名字后面全是空的。后来许简找到处决册，两人才知道他们不是回了家，而是被楚王下令杀了。\n\n眉间尺长大后，开始查父亲和工匠们的下落。陶梁的弟弟也在其中。两人找到家属，知道没有一个人回来，就准备拿着旧账去告。消息传进宫，楚王怕旧账落到廷尉手里，先抓了眉间尺，又把陶梁的状纸截下来，召他带账进宫。\n\n陶梁进宫前把原账留给柳生，把状纸交给许简。他带着抄本，想拿原账的下落作交换，看一眼押送簿，好告诉家属该去哪儿找人。楚王把他叫来，想的却是拿走原账。发现他只带了抄本，楚王便命护卫扣人。值殿人后来留下了笔录：楚王说，只要交出原账，就放陶梁走。陶梁没有接受。他先提起弟弟和眉间尺，随即主动向王动手。护卫杀死了陶梁，楚王也因伤而死。这是午后的事。\n\n眉间尺根本不在现场。母亲的送衣收条对得上入狱编号，验工记下的左耳旧伤也对得上；有狱卒和验工签字的记录，能把他的死钉在辰时。午后宫门只放进了持召令的陶梁。三个人死在两处、两个时段，不可能是告示上说的同一场行刺。\n\n楚王已死，善后的内廷令既不肯承认早上的处决，也不想让人查到陶梁是为哪桩旧案入宫。他下令去掉三人的验签，把三颗头放在同一口铜镬里，再对外说一王两贼同死。这样既没人能从遗骸认人，也能把一份查旧账的状纸，说成一场刺杀。\n\n柳生和许简把发赏账、验签和宫门簿对了起来，留下抄本。王室没有撤掉告示，也没有给眉间尺翻案。处决册上有陶泽和其余十九人的名字。两人把这个消息带给家属，却没能从宫里领回遗骨。当地人把后来相邻的三座墓叫作“三王墓”。师母没能领回儿子的遗骨，只给他立了一块写着名字的木牌。现在她至少知道，他没有闯宫，也不是告示上的刺客。";
    d.reveal=btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(end))));
    return 'const DATA='+JSON.stringify(d).replace(/</g,'\\u003c')+';';
  });
}
async function caseCatalogPage(entry, file, clean=false, slug='') {
  if(typeof entry?.gzip!=='string')return null;
  const bytes=Uint8Array.from(atob(entry.gzip),ch=>ch.charCodeAt(0));
  const pages=JSON.parse(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).text());
  let page=Object.hasOwn(pages,file) ? pages[file] : null;
  if(typeof page!=='string'||!/^<!doctype html>/i.test(page))return null;
  // Published mystery pages must never disclose plot-sensitive content notices.
  // Strip the legacy start-page notice and both role-template renderers; keep the
  // evidence, dialogue, role instructions, and game progression intact.
  page=page.replace(/<p class="mature">内容提示：[^<]*<\/p>/g,'')
    .replace(/"notice":"(?:[^"\\]|\\.)+"/g,'"notice":"无"')
    .replace("'+(d.notice!=='无'?'<p class=\"notice\">内容提示：'+esc(d.notice)+'</p>':'')+'",'')
    .replace(/<p class="small">'\+esc\(DATA\.notice\)\+'<\/p>/g,'')
    .replace(/　｜　'\+esc\(DATA\.notice\)\+'/g,'');
  page=mwInteraction(page,file,clean);
  if(clean&&(file==='a.html'||file==='b.html')){
    if(slug==='c22')page=case22Editorial(page);
    const credit=CASE_SOURCE_CREDITS[slug];
    if(credit)page=page.replace('v.replaceChildren(root);',
      'root.append(elem("p","mini case-source","改编出处："+'+JSON.stringify(credit)+'));\n v.replaceChildren(root);');
  }
  if(file==='start.html'&&!page.includes('href="/casefiles/library/"'))
    page=page.replace('</main>','<p><a href="/casefiles/library/">返回 24 案目录</a></p></main>');
  return clean?page:mwWithBack(page,file==='start.html'?'/casefiles/library':'start.html',file==='start.html'?'回案卷柜':'回选角色');
}
// Twelve-case rewrites (content.selected, packed by scripts/casefiles12-pack.mjs) store
// only the case JSON; start/a/b are rendered here by the shared renderer, with none of
// the legacy page rewrites above.
const caseSelectedData=new WeakMap(),caseCoverBytes=new Map();
async function caseSelectedPage(entry, file, views) {
  if(typeof entry?.gzip!=='string'||typeof views?.selectedPage!=='function')return null;
  let data=caseSelectedData.get(entry);
  if(!data){
    const bytes=Uint8Array.from(atob(entry.gzip),ch=>ch.charCodeAt(0));
    data=JSON.parse(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).text());
    caseSelectedData.set(entry,data);
  }
  const page=views.selectedPage(data,file);
  return typeof page==='string'&&/^<!doctype html>/i.test(page)?page:null;
}
const caseSelectedEntry=(content,slug)=>Object.hasOwn(content?.selected||{},slug)?content.selected[slug]:null;
// Library card text for the packed cases: {slug: {title,genre,lead,shelf,difficulty}}.
const caseSelectedMeta=content=>Object.fromEntries(Object.entries(content?.selected||{}).filter(([,entry])=>entry?.meta).map(([slug,entry])=>[slug,entry.meta]));
function caseCatalogTarget(path,content) {
  const m=/^\/casefiles\/(empty-wedding-boat|c\d{2})(?:\/(start\.html|a\.html|b\.html|unlock)?)?$/.exec(path);
  if(!m||!Object.hasOwn(content.cases,m[1]))return null;
  const root=CASE_CATALOG+m[1]+'/';
  return {slug:m[1],root,file:m[2]||'',rootNeedsSlash:path===root.slice(0,-1)};
}
function caseCatalogReturn(raw,content,selected=false) {
  raw=String(raw||'');
  if(selected)raw=raw.replace(/^\/casefiles1[02](?=\/|$)/,'/casefiles');
  if(raw===CASE_LIBRARY)return raw;
  const [path,qs]=raw.split('?');
  const t=caseCatalogTarget(path,content);
  if(!t||t.file==='unlock'||(selected&&!CASE_TOP12.includes(t.slug)))return CASE_LIBRARY;
  const role=new URLSearchParams(qs||'').get('role');
  return t.root+(t.file||'start.html')+(role==='a'||role==='b'?'?role='+role:'');
}
const mwRole=u=>{const r=u.searchParams.get('role');return r==='a'||r==='b'?'?role='+r:''};
// casefiles12 route: separate 12-case collection, isolated from the 24-case library
const CASE_TOP12=['c22','c13','c12','c02','c07','c15','c11','c04','c03','c23','c09','c16'];
async function handleCasefilesCatalog(request,env,content,views,selected=false) {
  const u0=new URL(request.url);
  if(/^\/casefiles1[02](\/|$)/.test(u0.pathname)){
    const inner=u0.pathname.replace(/^\/casefiles1[02]/,'/casefiles');
    const slug=(inner.match(/^\/casefiles\/(c\d{2}|empty-wedding-boat)/)||[])[1];
    if(slug&&!CASE_TOP12.includes(slug))return caseReply('未找到案卷',404);
    const mapped=new URL(request.url);mapped.pathname=inner;
    const res=await handleCasefilesCatalog(new Request(mapped,request),env,content,views,true);
    if(!res)return res;
    const headers=new Headers(res.headers);
    const loc=headers.get('Location');
    if(loc&&loc.startsWith('/casefiles/')){const dest=new URL(loc,u0.origin);dest.pathname=dest.pathname.replace(/^\/casefiles(?=\/|$)/,'/casefiles12');const next=dest.searchParams.get('next');if(next)dest.searchParams.set('next',next.replace(/^\/casefiles(?=\/|$)/,'/casefiles12'));headers.set('Location',dest.pathname+dest.search);}
    let body=res.body;
    if((headers.get('Content-Type')||'').includes('text/html')&&request.method!=='HEAD'){
      let html=await res.text();
      // Packed twelve-case pages are rendered for this route already; leave their text alone.
      const packed=res.status===200&&caseSelectedEntry(content,slug)&&/^\/casefiles\/c\d{2}\/(start|a|b)\.html$/.test(inner);
      if(!packed)html=html.replace(/(^|[^A-Za-z0-9_\/-])\/casefiles\//g,'$1/casefiles12/').split('二十四案').join('十二案').split('24 案').join('12 案');
      // Display order is independent of the stable case IDs used in URLs.
      const displayNumber=caseSlug=>String(CASE_TOP12.indexOf(caseSlug)+1).padStart(2,'0');
      if(inner===CASE_LIBRARY){
        html=html.replace(/(<span>案卷 )(\d{2})(<\/span>)/g,
          (match,open,id,close)=>CASE_TOP12.includes('c'+id)?open+displayNumber('c'+id)+close:match);
        // The number painted over each card's cover is the same display number, not the case ID.
        html=html.replace(/(<i>)(\d{2})(<\/i><\/div><div class="card-body">)/g,
          (match,open,id,close)=>CASE_TOP12.includes('c'+id)?open+displayNumber('c'+id)+close:match);
        html=html.replace(/(data-find=")\d+ (\d{2}) /g,
          (match,open,id)=>CASE_TOP12.includes('c'+id)?open+Number(displayNumber('c'+id))+' '+displayNumber('c'+id)+' ':match);
      }else if(slug&&/\/start\.html$/.test(inner)){
        html=html.replace(/(<div class="index">案卷 )\d{2}(<\/div>)/,
          (_,open,close)=>open+displayNumber(slug)+close);
      }
      if(!/<link\b[^>]*\brel=["'](?:shortcut )?icon["']/i.test(html))
        html=html.replace('</title>','</title><link rel="icon" type="image/svg+xml" href="/art/morrowwish-mark.svg">');
      body=html;
    }
    return new Response(body,{status:res.status,headers});
  }
  const u=new URL(request.url),p=u.pathname,method=request.method;
  const get=method==='GET'||method==='HEAD';
  if(p!=='/casefiles'&&!p.startsWith(CASE_CATALOG))return null;
  if(p==='/casefiles' && get)return caseReply(null,308,{Location:CASE_CATALOG});
  if(p==='/casefiles/library'&&get)return caseReply(null,308,{Location:CASE_LIBRARY});
  const target=caseCatalogTarget(p,content);
  const unlock=p===CASE_CATALOG+'unlock'||target?.file==='unlock';
  // Twelve-case route only: a case's library painting, behind the same cookie as its pages.
  const cover=selected&&!target?/^\/casefiles\/(c\d{2})\/cover\.webp$/.exec(p)?.[1]:null;
  const coverSlug=cover&&CASE_TOP12.includes(cover)?cover:null;
  if(!unlock&&p!==CASE_CATALOG&&p!==CASE_LIBRARY&&!target&&!coverSlug)return caseReply('未找到案卷',404);
  if(!unlock&&!get)return caseReply(null,405,{Allow:'GET, HEAD'});
  if(target?.rootNeedsSlash&&get)return caseReply(null,308,{Location:target.root+mwRole(u)});
  const shortVerifier=caseShortVerifier(env);
  const hash=env.CASEFILES_DISABLE_LEGACY==='1'?null:env.CASEFILES_ACCESS_SHA256||caseFallbackDigest;
  if((!shortVerifier&&!caseVerifierPattern.test(hash||''))||!Array.isArray(content.catalog)||!content.catalog.length)
    return caseHTML(method==='HEAD'?null:(selected?views.unlock('案卷暂时无法打开。'):mwWithBack(views.unlock('案卷暂时无法打开。'),'/','回首页')),503);
  const next=caseCatalogReturn(u.searchParams.get('next'),content,selected);
  const nav=(html)=>selected?html:mwWithBack(html,'/','回首页');
  if(unlock){
    if(method!=='POST')return caseReply(null,405,{Allow:'POST'});
    const origin=request.headers.get('Origin');
    const sameOrigin=origin===u.origin||(u.origin==='https://morrowwish.pages.dev'&&origin==='https://morrowwish.vercel.app');
    if(!sameOrigin||!request.headers.get('Content-Type')?.startsWith('application/x-www-form-urlencoded'))
      return caseHTML(nav(views.unlock('请回到合集页面重新输入提取码。')),403);
    const reader=request.body?.getReader();if(!reader)return caseReply(null,400);
    let count=0,raw='';const textDecoder=new TextDecoder();
    for(;;){const {done,value}=await reader.read();if(done)break;count+=value.length;if(count>512){await reader.cancel();return caseReply(null,413);}raw+=textDecoder.decode(value,{stream:true});}
    const form=new URLSearchParams(raw+textDecoder.decode());
    const grant=await caseGrant(form.get('code'),hash,shortVerifier);
    const dest=target ? target.root+'start.html'+mwRole(u) : caseCatalogReturn(form.get('next')||next,content,selected);
    if(!grant)return caseHTML(nav(views.unlock('提取码不正确，请确认后再试。',dest)),401);
    return caseReply(null,303,{Location:dest,'Set-Cookie':CASE_COOKIE+'='+grant+'; Path=/; Max-Age=28800; HttpOnly; Secure; SameSite=Strict'});
  }
  const candidates=(request.headers.get('Cookie')||'').split(';').map(v=>v.trim()).filter(v=>v.startsWith(CASE_COOKIE+'=')).slice(0,4);
  let authorized=false;
  for(const v of candidates){if(await caseCookieAuthorized(v.slice(CASE_COOKIE.length+1),hash,shortVerifier)){authorized=true;break;}}
  if(p===CASE_CATALOG){
    if(authorized)return caseReply(null,303,{Location:next});
    return caseHTML(method==='HEAD'?null:nav(views.unlock('',next)));
  }
  if(!authorized)return caseReply(null,303,{Location:CASE_CATALOG+'?next='+encodeURIComponent(p+mwRole(u))});
  if(coverSlug){
    const art=typeof views.cover==='function'?views.cover(coverSlug):null;
    if(!art)return caseReply('未找到案卷',404);
    // Decode each painting once per isolate; the Response copies the bytes.
    let bytes=caseCoverBytes.get(coverSlug);
    if(!bytes){bytes=Uint8Array.from(atob(art.slice(art.indexOf(',')+1)),ch=>ch.charCodeAt(0));caseCoverBytes.set(coverSlug,bytes);}
    return caseReply(method==='HEAD'?null:bytes,200,{'Content-Type':'image/webp','Cache-Control':'private, max-age=3600'});
  }
  if(p===CASE_LIBRARY)return caseHTML(method==='HEAD'?null:nav(views.library(content.catalog,selected?CASE_TOP12:null,selected?caseSelectedMeta(content):undefined)),200,{'Content-Security-Policy':caseHeaders()['Content-Security-Policy'].replace('img-src data:',"img-src 'self' data:")});
  if(!target.file)return caseReply(null,303,{Location:target.root+'start.html'+mwRole(u)});
  if(method==='HEAD')return caseHTML(null);
  try {
    const packed=selected?caseSelectedEntry(content,target.slug):null;
    const page=packed?await caseSelectedPage(packed,target.file,views):await caseCatalogPage(content.cases[target.slug],target.file,selected,target.slug);
    return page===null ? caseReply('案卷暂时无法打开',503) : caseHTML(page,200,{'Content-Security-Policy':caseHeaders()['Content-Security-Policy'].replace('img-src data:',"img-src 'self' data:")});
  } catch {return caseReply('案卷暂时无法打开',503);}
}




// Invite links preserve the partner role through unlock (next=...).
