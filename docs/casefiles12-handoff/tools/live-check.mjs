// node docs/casefiles12-handoff/tools/live-check.mjs <slug,slug...>  (code only via env CASE_CODE; never printed, never stored)
// Logs in to the live twelve-case collection, compares each shipped page with the local render of the
// same commit, checks story markers, the home link, and that every visible case number is the 1-12 display position.
import {createHash,createHmac} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {handleCasefilesRequest as serve} from '../../../src/casefiles-access.js';
const {CASEFILES_CONTENT}=await import('../../../src/casefiles-content.js');
const {CASEFILES_VIEWS}=await import('../../../src/casefiles-views.js');
const CODE=process.env.CASE_CODE||'';
if(!/^[A-Za-z0-9]{8}$/.test(CODE)){console.log('CASE_CODE missing');process.exit(2);}
let secrets=[CODE];
const say=(...a)=>{let s=a.join(' ');for(const x of secrets)if(x)s=s.split(x).join('[redacted]');console.log(s);};
for(const ev of ['uncaughtException','unhandledRejection'])process.on(ev,e=>{say('ERROR '+String(e&&e.message||e));process.exit(3);});
const TOP=['c22','c13','c12','c02','c07','c15','c11','c04','c03','c23','c09','c16'];
const disp=s=>String(TOP.indexOf(s)+1).padStart(2,'0');
const MARK={c12:{'a.html':['孙嫂来得比街坊都快，把你堵在屋里。','孙嫂瞧见落在墙头上的那只鞋'],'b.html':['巧儿听见锣才点上的那盏灯']},
  c15:{'a.html':['可哥哥信账房信了十年，进仓从来只看前排。','是哥哥拿糠充米，押给了钱庄'],'b.html':['秀才跟哥哥的那笔旧账','背靠背勒和吊，痕都是斜的。']}};
const slugs=(process.argv[2]||'c12,c15').split(',');
const vis=h=>h.replace(/<script[\s\S]*?<\/script>/gi,' ').replace(/<style[\s\S]*?<\/style>/gi,' ').replace(/<[^>]+>/g,' ');
const sha=s=>createHash('sha256').update(s).digest('hex').slice(0,16);
// Local render of this commit (synthetic fixture key, local only).
const tkey='1234567890abcdef',thash=createHash('sha256').update('mw-casefiles-v1:empty-wedding-boat:'+tkey).digest('hex');
const local=(p,opt={})=>serve(new Request('https://morrowwish.pages.dev'+p,opt),{CASEFILES_ACCESS_SHA256:thash},CASEFILES_CONTENT,CASEFILES_VIEWS);
const tl=await local('/casefiles12/unlock',{method:'POST',headers:{Origin:'https://morrowwish.pages.dev','Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({code:tkey,next:'/casefiles12/library/'})});
const tcookie=tl.headers.get('Set-Cookie').split(';')[0];
const localText=async p=>await(await local(p,{headers:{Cookie:tcookie}})).text();
const devDigest=/const CASE_DEV_DIGEST='([0-9a-f]{64})'/.exec(readFileSync(new URL('../../../src/casefiles-access.js',import.meta.url),'utf8'))[1];
let fail=0;const ok=(c,m)=>{if(!c)fail++;say((c?'PASS ':'FAIL ')+m);};
for(const host of ['https://morrowwish.vercel.app','https://morrowwish.pages.dev']){
  const get=(p,cookie)=>fetch(host+p,{redirect:'manual',headers:cookie?{Cookie:cookie}:{}});
  for(const p of ['/casefiles12/library/',...slugs.flatMap(s=>[`/casefiles12/${s}/a.html`,`/casefiles12/${s}/cover.webp`])]){const r=await get(p);ok(r.status===303&&/\/casefiles12\/\?next=/.test(r.headers.get('location')||''),host+p+' anonymous -> unlock ('+r.status+')');}
  const login=await fetch(host+'/casefiles12/unlock',{method:'POST',redirect:'manual',headers:{Origin:host,'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({code:CODE,next:'/casefiles12/library/'})});
  const set=login.headers.get('set-cookie')||'';const pair=set.split(';')[0];const val=pair.slice(pair.indexOf('=')+1);
  secrets=[CODE,pair,val];
  ok(login.status===303&&login.headers.get('location')==='/casefiles12/library/'&&!!val,host+' login with the code -> library ('+login.status+')');
  const m=/^v2\.(\d+)\.([a-f0-9]{64})$/.exec(val);
  if(m)say('INFO '+host+' session signed by a configured verifier (not the in-source digest): '+(createHmac('sha256',devDigest).update('mw-casefiles-cookie-v2:'+m[1]).digest('hex')!==m[2]));
  const lib=await get('/casefiles12/library/',pair);const libHTML=await lib.text();
  ok(lib.status===200,host+' library 200 with session');
  const cards=[...libHTML.matchAll(/<a class="card casecard"[^>]*href="\/casefiles12\/(c\d{2})\/"[\s\S]*?<\/a>/g)].map(x=>[x[1],x[0]]);
  ok(cards.map(x=>x[0]).join()===TOP.join(),host+' library order is the twelve-case order');
  const bad=cards.filter(([s,h])=>[...h.matchAll(/<i>(\d+)<\/i>/g)].map(x=>x[1]).join()!==disp(s)||[...h.matchAll(/<span>案卷 (\d+)<\/span>/g)].map(x=>x[1]).join()!==disp(s)).map(x=>x[0]);
  ok(!bad.length,host+' library cover number and label = display number on all 12 cards'+(bad.length?' (wrong: '+bad.join(' ')+')':''));
  ok(!/\bc\d{2}\b/i.test(vis(libHTML)),host+' library shows no case ID');
  for(const s of slugs){
    const t=(libHTML.match(new RegExp('href="/casefiles12/'+s+'/"[\\s\\S]*?<h2>([^<]*)</h2>'))||[])[1];
    for(const f of ['start.html','a.html','b.html']){
      const r=await get(`/casefiles12/${s}/${f}`,pair),h=await r.text(),l=await localText(`/casefiles12/${s}/${f}`);
      const text=vis(h),nums=[...text.matchAll(/案卷\s*(\d+)/g)].map(x=>x[1]);
      ok(r.status===200,`${host} ${s}/${f} 200`);
      ok(h===l,`${host} ${s}/${f} identical to the local render of this commit (live ${sha(h)} local ${sha(l)})`);
      for(const k of (MARK[s]||{})[f]||[])ok(h.includes(k),`${host} ${s}/${f} shows new-story line 「${k}」`);
      ok((h.match(/href="\/casefiles12\/library\/"/g)||[]).length===1,`${host} ${s}/${f} one home link to /casefiles12/library/`);
      ok(!/\bc\d{2}\b/i.test(text)&&nums.every(n=>n===disp(s)),`${host} ${s}/${f} visible case number ${nums.join(',')||'none'} (display ${disp(s)}), no case ID`);
    }
    ok(!!t,`${host} ${s} library card present: ${t||'missing'}`);
  }
}
say(fail?'LIVE CHECK FAIL ('+fail+')':'LIVE CHECK PASS');process.exit(fail?1:0);
