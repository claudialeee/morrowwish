// Workflows must never hold the VIP code or overwrite its Cloudflare secret.
import "./test-workflow-vip-secret.mjs";
import assert from "node:assert/strict";
import fs,{readFileSync} from "node:fs";
import os from "node:os";
import path from "node:path";
import {randomBytes,createHash} from "node:crypto";
import * as vipAccess from "../src/vip-access.js";
import * as starbellStage from "./stage-starbell-production.mjs";
import {stageStarbellVip} from "./stage-starbell-vip.mjs";
import {execFileSync} from "node:child_process";
import {encodedVipPaths} from "./test-vip-live-assets.mjs";
// Throwaway repos below are seeded with `git -C <tmp> init/add/commit`; an inherited GIT_DIR or GIT_WORK_TREE
// would redirect those commits into whatever repository it names, so this test never honours them.
for(const k of ["GIT_DIR","GIT_WORK_TREE","GIT_INDEX_FILE","GIT_OBJECT_DIRECTORY","GIT_COMMON_DIR"])delete process.env[k];
const {handleVipRequest}=vipAccess;

// Static output isolation: Pages matches _routes.json against the raw path, but its
// static handler decodes it, so /%76ip/... skips the Worker and reads out/vip/.
// Model every such decoding and require that no VIP bundle file is reachable.
function staticCandidates(raw){
  const found=new Set();let current=raw.split(/[?#]/)[0];
  for(let round=0;round<4;round++){
    for(const variant of [current,current.toLowerCase()]){
      try{found.add(decodeURIComponent(new URL(variant.replace(/\\/g,"/").replace(/\/{2,}/g,"/"),"https://pages.invalid").pathname));}catch{}
    }
    let next;try{next=decodeURIComponent(current);}catch{break;}
    if(next===current)break;current=next;
  }
  return found;
}
function staticFile(root,decoded){
  const rel=decoded.replace(/^\/+/,"");
  for(const name of decoded.endsWith("/")?[rel+"index.html"]:[rel,rel+"/index.html",rel+".html"]){
    const file=path.resolve(root,name);
    if(file.startsWith(root+path.sep)&&fs.existsSync(file)&&fs.statSync(file).isFile())return path.relative(root,file).split(path.sep).join("/");
  }
  return null;
}
const vipPin=JSON.parse(readFileSync(new URL("./starbell-vip-pin.json",import.meta.url),"utf8"));
const stageRoot=fs.mkdtempSync(path.join(os.tmpdir(),"mw-vip-stage-"));
try{
  const write=(rel,body)=>{const file=path.join(stageRoot,rel);fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,body);};
  write("starbell/index.html",'<body data-source-sha="'+vipPin.sha+'" data-release-environment="production"><script>"starbell-preview-session"</script><script src="/starbell/_shared/telemetry.js?v='+vipPin.sha+'"></script>');
  write("starbell/assets/combat/ritual-luna-casting.webp","webp");
  write("starbell/manifest.webmanifest",JSON.stringify({scope:"/starbell/"}));
  const version=JSON.stringify({sha:vipPin.sha,verifiedPreviewRun:vipPin.previewRun,latestEquivalentSource:vipPin.latestEquivalentSource,latestAcceptanceRun:vipPin.latestAcceptanceRun,storage:"local-only",productionApis:false})+"\n";
  write("starbell/release-version.json",version);write("starbell/preview-version.json",version);
  write("vip/index.html","<h1>VIP login</h1>");
  const store="vipstore/"+randomBytes(16).toString("hex");
  // VIP Starbell stages from its own copy; unchanged media come from verified blobs of the seeded commit.
  const vipSrc=fs.mkdtempSync(path.join(os.tmpdir(),"mw-vip-src-")),gitDir=path.join(vipSrc,"repo");
  const own=(rel,body)=>{const file=path.join(vipSrc,"game",rel);fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,body);};
  own("index.html",'<body data-vip-copy="1"><script>"starbell-preview-session"</script><script src="/starbell/_shared/telemetry.js"></script>');own("release-version.json",JSON.stringify({storage:"local-only",productionApis:false}));own("manifest.webmanifest",JSON.stringify({scope:"/starbell/"}));
  own("vip-version.json",JSON.stringify({slug:"starbell",version:"vip-test",seededFrom:vipPin.sha}));own("assets/combat/ritual-luna-casting.webp","vip-own-art");
  fs.mkdirSync(path.join(gitDir,"public","cat-bond","assets"),{recursive:true});fs.mkdirSync(path.join(gitDir,"public","audio"),{recursive:true});
  fs.writeFileSync(path.join(gitDir,"public","cat-bond","assets","bg.webp"),"seeded-bg");fs.writeFileSync(path.join(gitDir,"public","audio","bell.ogg"),"seeded-bell");
  const g=(...a)=>execFileSync("git",["-C",gitDir,...a],{encoding:"utf8"}).trim();
  g("init","-q");g("add","-A");g("-c","user.name=t","-c","user.email=t@t","commit","-qm","seed");const seeded=g("rev-parse","HEAD");
  const digest=b=>createHash("sha256").update(b).digest("hex");
  const mediaFile=files=>fs.writeFileSync(path.join(vipSrc,"media.json"),JSON.stringify({source:seeded,files}));
  const goodMedia={"assets/bg.webp":{git:"public/cat-bond/assets/bg.webp",sha256:digest("seeded-bg"),bytes:9},"_shared/audio/bell.ogg":{git:"public/audio/bell.ogg",sha256:digest("seeded-bell"),bytes:11},
    "assets/combat/ritual-luna-casting.webp":{git:"public/cat-bond/assets/bg.webp",sha256:digest("seeded-bg"),bytes:9}};
  mediaFile(goodMedia);
  await stageStarbellVip(stageRoot,store,{root:vipSrc,gitDir});
  assert.equal(fs.readFileSync(path.join(stageRoot,store,"index.html"),"utf8"),'<body data-vip-copy="1"><script>"starbell-preview-session"</script><script src="/starbell/_shared/telemetry.js"></script>',"VIP code comes from the VIP copy");
  assert.notEqual(fs.readFileSync(path.join(stageRoot,store,"index.html"),"utf8"),fs.readFileSync(path.join(stageRoot,"starbell","index.html"),"utf8"),"VIP Starbell never reuses public bytes");
  assert.equal(fs.readFileSync(path.join(stageRoot,store,"assets/combat/ritual-luna-casting.webp"),"utf8"),"vip-own-art","a file in the VIP copy overrides the seeded media");
  assert.equal(fs.readFileSync(path.join(stageRoot,store,"assets/bg.webp"),"utf8"),"seeded-bg");assert.equal(fs.readFileSync(path.join(stageRoot,store,"_shared/audio/bell.ogg"),"utf8"),"seeded-bell");
  mediaFile({...goodMedia,"assets/bg.webp":{...goodMedia["assets/bg.webp"],sha256:digest("other")}});
  await assert.rejects(stageStarbellVip(stageRoot,store,{root:vipSrc,gitDir}),/media changed/,"a media blob that does not match its checksum fails the build");
  for(const bad of [{"../x.webp":goodMedia["assets/bg.webp"]},{"x.webp":{...goodMedia["assets/bg.webp"],git:"scripts/secret.txt"}}]){
    mediaFile(bad);await assert.rejects(stageStarbellVip(stageRoot,store,{root:vipSrc,gitDir}),/Unexpected VIP Starbell media/,"unsafe media entry refused: "+JSON.stringify(bad));
  }
  mediaFile(goodMedia);await stageStarbellVip(stageRoot,store,{root:vipSrc,gitDir});
  fs.rmSync(vipSrc,{recursive:true,force:true});
  const attacks=encodedVipPaths({full:true});
  assert.ok(attacks.length>1000,"the encoded-path model covers every combination");
  assert.ok(staticCandidates("/%76ip/_starbell/").has("/vip/_starbell/"),"the static model decodes like Pages");
  const leaks=[];
  for(const attack of attacks)for(const decoded of staticCandidates(attack)){
    const served=staticFile(stageRoot,decoded);
    if(served&&((served.startsWith("vip/")&&served!=="vip/index.html")||served.startsWith(store+"/")))leaks.push(attack+" -> "+served);
  }
  assert.deepEqual(leaks.slice(0,5),[],leaks.length+" encoded /vip/ path(s) reach VIP files in the static output");
  starbellStage.assertVipStaticIsolation(stageRoot,store);
  // Request-level model of Pages, matched to the live probes of 2026-12-20: the edge
  // resolves literal dot segments, then _routes is matched on the raw path; the static
  // handler decodes (modelled up to 4 rounds, plus lower case), merges "//", but never
  // resolves dot segments or turns "\\" into "/" (live traversal and backslash probes).
  const staticKeys=raw=>{
    const keys=new Set();let current=raw.split(/[?#]/)[0];
    for(let round=0;round<4;round++){
      for(const v of [current,current.toLowerCase()]){const k=v.replace(/\/{2,}/g,"/");if(!/\/\.{1,2}(?:\/|$)/.test(k))keys.add(k);}
      let next;try{next=decodeURIComponent(current);}catch{break;}
      if(next===current)break;current=next;
    }
    return keys;
  };
  const assets={async fetch(request){for(const k of staticKeys(new URL(request.url).pathname)){const f=staticFile(stageRoot,k);if(f)return new Response(fs.readFileSync(path.join(stageRoot,f)),{headers:{"X-File":f}});}return new Response("missing",{status:404});}};
  const vipBytes=f=>f&&((f.startsWith("vip/")&&f!=="vip/index.html")||f.startsWith("vipstore/"));
  // Literal "." and ".." segments only; %2e is left alone before routing (live probe).
  const edgePath=raw=>{
    const segments=[];for(const s of raw.split(/[?#]/)[0].split("/").slice(1)){if(s===".")continue;if(s===".."){segments.pop();continue;}segments.push(s);}
    return "/"+segments.join("/")+(/\/\.{1,2}$/.test(raw)?"/":"");
  };
  async function anonymousRequest(raw){
    const edge=edgePath(raw);
    if(starbellStage.routeInvokesWorker(edge)){
      const handled=await handleVipRequest(new Request("https://morrowwish.pages.dev"+edge),{VIP_ACCESS_SHA256:"f".repeat(64),VIP_SESSION_KEY:"7".repeat(64),ASSETS:assets});
      if(handled)return {status:handled.status,file:handled.headers.get("X-File")};
    }
    for(const k of staticKeys(edge)){const f=staticFile(stageRoot,k);if(f)return {status:200,file:f};}
    return {status:404,file:null};
  }
  const hex=store.slice("vipstore/".length);
  const storeAttacks=encodedVipPaths({full:true,word:"vipstore",targets:[hex+"/",hex+"/index.html",hex+"/release-version.json",hex+"/assets/combat/ritual-luna-casting.webp","","index.html"]});
  assert.ok(storeAttacks.length>3000,"store spellings cover single-letter, mixed-case, double and full encodings");
  const served=[];
  const rawOdd=["/\\vipstore/"+hex+"/","/\\vip/_starbell/","/%76ipstore/"+hex+"/%","/%76ipstore/"+hex+"/index.html%zz","/vipstore/"+hex+"/%E0%A4%A"];
  for(const raw of [...attacks,...storeAttacks,...rawOdd,"/"+store+"/","/"+store+"/index.html","/"+store+"/release-version.json"]){
    const r=await anonymousRequest(raw);
    if(vipBytes(r.file)||r.status<400)served.push(raw+" -> "+r.status+" "+r.file);
  }
  assert.deepEqual(served.slice(0,5),[],served.length+" anonymous request(s), including the exact store name, were not refused");
  assert.equal((await anonymousRequest("/starbell/index.html")).file,"starbell/index.html","public Starbell stays static");
  const names=new Set(Array.from({length:1000},starbellStage.newVipStore));
  assert.equal(names.size,1000);for(const n of names)assert.match(n,starbellStage.VIP_STORE_PATTERN);
  for(const bad of ["vip/_starbell","starbell","vipstore/0123","vipstore-"+"0".repeat(32),"../vipstore/"+"0".repeat(32)])
    await assert.rejects(stageStarbellVip(stageRoot,bad),/VIP store/,"guessable VIP store name refused: "+bad);
  write("vip/_starbell/index.html","leak");
  assert.throws(()=>starbellStage.assertVipStaticIsolation(stageRoot,store),/static VIP namespace/,"any extra file under out/vip/ fails the build");
  fs.rmSync(path.join(stageRoot,"vip","_starbell"),{recursive:true});
  write("hub.css","a{background:url(/"+store+"/x.webp)}");
  assert.throws(()=>starbellStage.assertVipStaticIsolation(stageRoot,store),/store name/,"a static file naming the store fails the build");
  fs.rmSync(path.join(stageRoot,"hub.css"));
  write("vipstore/"+"f".repeat(32)+"/index.html","stale");
  assert.throws(()=>starbellStage.assertVipStaticIsolation(stageRoot,store),/current VIP store/,"a stale or extra store fails the build");
}finally{fs.rmSync(stageRoot,{recursive:true,force:true});}
const STORE=vipAccess.VIP_STARBELL_STORE;
assert.match(STORE,/^\/vipstore\/[0-9a-z]+\/$/);

const secret="test-code-for-vip";
const files=new Map([
 ["/vip/",new Response('<h1>猫咪与奇妙世界游戏合集</h1>',{headers:{"Content-Type":"text/html; charset=utf-8","ETag":"old"}})],
 ["/cat-bond/index.html",new Response('<a href="/">Home</a><link rel="manifest" href="/cat-bond/manifest.webmanifest"><script src="/lang.js"></script><img src="assets/cat.webp">',{headers:{"Content-Type":"text/html; charset=utf-8","ETag":"old"}})],
 ["/lang.js",new Response('fetch("/api/session"); const game="/cat-bond/js/game.js";',{headers:{"Content-Type":"application/javascript"}})],
 ["/game-fullscreen.js",new Response("window.fullscreen=true;",{headers:{"Content-Type":"application/javascript"}})],
 ["/cat-bond/manifest.webmanifest",new Response('{"start_url":"/cat-bond/"}',{headers:{"Content-Type":"application/manifest+json"}})]
]);
const env={VIP_ACCESS_SHA256:createHash("sha256").update(secret).digest("hex"),VIP_SESSION_KEY:"7".repeat(64),ASSETS:{async fetch(request){const path=new URL(request.url).pathname;return files.get(path)?.clone()||new Response("missing",{status:404});}}};
files.set(STORE,new Response('<a href="/">Home</a><script src="/starbell/_shared/telemetry.js"></script><script>const save="starbell_web_catbond_save_v1";const official="https://morrowwish.vercel.app/starbell/";</script>',{headers:{"Content-Type":"text/html"}}));
files.set(STORE+"_shared/telemetry.js",new Response('const route="/starbell/_api/preview-disabled";',{headers:{"Content-Type":"application/javascript"}}));
files.set("/starbell/",new Response("PUBLIC STARBELL"));
files.set(STORE+"index.html",new Response(null,{status:308,headers:{Location:STORE+"?mode=portrait"}}));
const req=(path,init={})=>new Request("https://morrowwish.pages.dev"+path,init);
const originalCrazyGames=String.raw`const fromCrazyGames = /(^|\.)crazygames\.com$/.test("x");`;
const originalEmbed=String.raw`const cgEmbed=/(?:^|\/\/)(?:[^/]*\.)?crazygames\.com(?:\/|$)/i.test("x");`;
files.set("/vip-rewrite-fixture.js",new Response([originalCrazyGames,originalEmbed,'const home="/";','const fish="🐟 "+0+"/"+3;','const badges=1+"/"+10;','const pieces="fish/lives".split("/");','window.location.href="/";','const game="/cat-bond/js/game.js";'].join("\n"),{headers:{"Content-Type":"application/javascript"}}));
files.set("/vip-rewrite-fixture.css",new Response("body{background:url(/art/cat.webp)}",{headers:{"Content-Type":"text/css"}}));

let response=await handleVipRequest(req("/vip/"),env);
assert.equal(response.status,200,"VIP landing page is served directly without a redirect loop");
assert.match(await response.text(),/猫咪与奇妙世界游戏合集/,"VIP landing page content is returned");
response=await handleVipRequest(req("/vip/content/cat-bond/index.html"),env);
assert.equal(response.status,401,"protected game page rejects visitors without a session");
response=await handleVipRequest(req("/vip/content/lang.js"),env);
assert.equal(response.status,401,"game scripts reject visitors without a session");
response=await handleVipRequest(req("/vip/auth",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({code:"wrong"})}),env);
assert.equal(response.status,401,"incorrect extraction code is rejected");
response=await handleVipRequest(req("/vip/auth",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({code:secret})}),env);
assert.equal(response.status,200,"correct extraction code is accepted");
const cookie=response.headers.get("Set-Cookie");
assert.match(cookie,/HttpOnly/);assert.match(cookie,/Secure/);assert.match(cookie,/SameSite=Lax/);
const cookieHeader=cookie.split(";")[0];
if(process.env.VIP_TEST_DEV_CODE){
  const dev=await handleVipRequest(req("/vip/auth",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({code:process.env.VIP_TEST_DEV_CODE})}),env);
  assert.equal(dev.status,200,"development code accepted");
  const status=await handleVipRequest(req("/vip/status",{headers:{Cookie:dev.headers.get("Set-Cookie").split(";")[0]}}),env);
  assert.deepEqual(await status.json(),{authorized:true});
}
assert.equal(await handleVipRequest(req("/starbell/"),env),null,"public Starbell remains untouched");
assert.equal((await handleVipRequest(req("/vip/content/starbell/"),env)).status,401);
// Starbell gate: no spelling the Worker can receive (encoded, doubled slash, case, old entrance) gets a
// Starbell VIP response without a session.
const starTargets=["content/starbell/","content/starbell/index.html","content/starbell/_shared/telemetry.js","_starbell/","_starbell/index.html"];
const starSpellings=new Set([...encodedVipPaths({full:true,targets:starTargets})]);
for(const t of starTargets)for(const p of ["/vip/"+t,"/VIP/"+t,"/Vip/"+t,"/vIP/"+t,"/vip/"+t.toUpperCase(),"/vip/"+t.replace("starbell","Starbell"),
  "//vip/"+t,"/vip//"+t,"///vip/"+t,"/vip/"+t.replace(/\//g,"%2F"),"/vip/"+t.replace(/\//g,"%5C"),"/vip/"+t.replace("starbell","%73tarbell"),
  "/vip/"+t.replace("_","%5F"),"/vip/"+t.replace("content","%63ontent"),"/vip/"+t.replace("content","Content"),"/vip/./"+t,"/x/../vip/"+t,"/vip%2F"+t,"/%76ip/"+t,"/%2576ip/"+t])starSpellings.add(p);
for(const p of starSpellings)for(const headers of [{},{Cookie:"mw_vip=1.invalid"}]){
  const r=await handleVipRequest(req(p,{headers}),env);
  assert.ok(r&&[401,404].includes(r.status),"no Starbell VIP response without a session: "+p+" -> "+r?.status);
  assert.ok(!r.headers.get("Location"),"no redirect without a session: "+p);
}
// /vip/content/starbell/ serves only with a session signed by the current code.
const otherCode={...env,VIP_SESSION_KEY:"a".repeat(64)};
assert.equal((await handleVipRequest(req("/vip/content/starbell/",{headers:{Cookie:cookieHeader}}),otherCode)).status,401,"a session from another code is refused");
assert.equal((await handleVipRequest(req("/vip/content/starbell/",{headers:{Cookie:cookieHeader}}),{ASSETS:env.ASSETS})).status,401,"no configured code serves nothing");
assert.equal((await handleVipRequest(req("/vip/content/starbell/",{headers:{Cookie:cookieHeader}}),env)).status,200);
// Old links keep working behind the same gate.
for(const [p,to] of [["/vip/_starbell","/vip/content/starbell/"],["/vip/_starbell/","/vip/content/starbell/"],["/vip/_starbell/?mode=portrait&lang=zh","/vip/content/starbell/?mode=portrait&lang=zh"],
  ["/vip/_starbell/index.html?mode=portrait","/vip/content/starbell/index.html?mode=portrait"],["/vip/_starbell/js/main.js","/vip/content/starbell/js/main.js"]]){
  const r=await handleVipRequest(req(p,{headers:{Cookie:cookieHeader}}),env);
  assert.equal(r.status,308,"old Starbell link redirects: "+p);assert.equal(r.headers.get("Location"),to,"old Starbell link target: "+p);
  assert.equal((await handleVipRequest(req(p),env)).status,401,"old Starbell link is gated: "+p);
}
assert.equal((await handleVipRequest(req("/vip/_starbell/",{method:"POST",headers:{Cookie:cookieHeader}}),env)).status,405);
for(const p of ["/vip/_starbell/a%2F..%2Fb","/vip/_starbell/a//b","/vip/_starbell/%E6%98%9F.webp"])assert.equal((await handleVipRequest(req(p,{headers:{Cookie:cookieHeader}}),env)).status,404,"odd old-link sub-path is refused, not redirected: "+p);
assert.equal((await handleVipRequest(req("/vip/_starbell/",{headers:{Cookie:cookieHeader}}),otherCode)).status,401,"old link refuses a session from another code");
assert.equal((await handleVipRequest(req("/vip/_starbell/",{method:"POST"}),env)).status,401,"gate comes before the method check");
for(const p of [STORE,STORE+"index.html",STORE+"release-version.json","/vipstore/","/vipstore"])for(const headers of [{},{Cookie:cookieHeader}])
  assert.equal((await handleVipRequest(req(p,{headers}),env)).status,404,"direct request to the VIP store is refused: "+p);
for(const p of ["/vip/%5Fstarbell/","/vip/content%2Fstarbell/","/vip/%63ontent/starbell/","/vip"+STORE])
  assert.ok([401,404].includes((await handleVipRequest(req(p),env)).status),"encoded VIP alias reaching the Worker fails closed: "+p);
// A lenient static decoder could still map these to VIP files; only the malformed rule refuses them.
for(const p of ["/%76ipstore/"+STORE.slice(10)+"%","/%76ip/_starbell/index.html%zz","/vi%70/%E0%A4%A","//vip/%zz"])
  assert.equal((await handleVipRequest(req(p),env))?.status,404,"undecodable spelling of a Worker-owned route fails closed: "+p);
for(const p of ["/starbell/%zz","/casefiles/%zz"])assert.equal(await handleVipRequest(req(p),env),null,"undecodable public path is left to its own handler: "+p);
for(const p of ["/vip/content/starbell/","/vip/content/starbell/index.html","/vip/content/starbell/_shared/telemetry.js"]){
  const r=await handleVipRequest(req(p,{headers:{Cookie:cookieHeader}}),env);
  assert.ok(![...r.headers.values()].some(v=>v.includes(STORE.slice(10,-1)))&&!(await r.text()).includes(STORE.slice(10,-1)),"store location never reaches the browser: "+p);
}
let star=await handleVipRequest(req("/vip/content/starbell/?mode=portrait",{headers:{Cookie:cookieHeader}}),env);
assert.equal(star.status,200);
const starHtml=await star.text();
assert.match(starHtml,/href="\/vip\/"/);
assert.match(starHtml,/src="\/vip\/content\/starbell\/_shared\/telemetry\.js"/);
assert.ok(starHtml.includes("starbell_vip_catbond_save_v1"));
assert.ok(!starHtml.includes("https://morrowwish.vercel.app/starbell/"));
star=await handleVipRequest(req("/vip/content/starbell/_shared/telemetry.js",{headers:{Cookie:cookieHeader}}),env);
assert.equal(star.status,200);assert.match(await star.text(),/\/vip\/content\/starbell\/_api\/preview-disabled/);
assert.equal((await handleVipRequest(req("/vip/content/starbell/index.html",{headers:{Cookie:cookieHeader}}),env)).headers.get("Location"),"/vip/content/starbell/?mode=portrait");
assert.equal((await handleVipRequest(req("/vip/content/starbell/_api/preview-disabled",{headers:{Cookie:cookieHeader}}),env)).status,403);
const vipPage=readFileSync(new URL("../public/vip/index.html",import.meta.url),"utf8");
assert.equal((vipPage.match(/href="\/vip\/content\/starbell\//g)||[]).length,2,"both default and language-change links are VIP");
response=await handleVipRequest(req("/vip/content/vip-rewrite-fixture.js",{headers:{Cookie:cookieHeader}}),env);
const rewrittenFixture=await response.text();
assert.ok(rewrittenFixture.includes(originalCrazyGames),"JavaScript regex literals beginning with /(... must remain unchanged");
assert.ok(rewrittenFixture.includes(originalEmbed),"JavaScript regex literals beginning with /(?:... must remain unchanged");
assert.ok(rewrittenFixture.includes('window.location.href="/vip/";'),"actual root navigation returns to VIP");
assert.ok(rewrittenFixture.includes('const home="/";'),"a bare slash in a variable is not assumed to be navigation");
assert.ok(rewrittenFixture.includes('const fish="🐟 "+0+"/"+3;'),"separators in the fish HUD are not rewritten");
assert.ok(rewrittenFixture.includes('const badges=1+"/"+10;'),"separators in badge counters are not rewritten");
assert.ok(rewrittenFixture.includes('const pieces="fish/lives".split("/");'),"path and text delimiters remain unchanged");
assert.ok(rewrittenFixture.includes('const game="/vip/content/cat-bond/js/game.js";'),"quoted game paths are routed through VIP assets");
response=await handleVipRequest(req("/vip/content/vip-rewrite-fixture.css",{headers:{Cookie:cookieHeader}}),env);
assert.ok((await response.text()).includes("url(/vip/content/art/cat.webp)"),"unquoted CSS root asset paths are routed through VIP assets");
response=await handleVipRequest(req("/vip/status",{headers:{Cookie:cookieHeader}}),env);
assert.deepEqual(await response.json(),{authorized:true},"browser session is recognized");
response=await handleVipRequest(req("/vip/content/cat-bond/index.html",{headers:{Cookie:cookieHeader}}),env);
assert.equal(response.status,200);
const html=await response.text();
assert.match(html,/href="\/vip\/content\/cat-bond\/manifest\.webmanifest"/,"root-relative game manifest is routed through the gate");
assert.match(html,/src="\/vip\/content\/lang\.js"/,"shared scripts are routed through the gate");
assert.match(html,/href="\/vip\/"/,"game home links return to the gated collection");
assert.equal(response.headers.get("Cache-Control"),"no-store, max-age=0");
assert.equal(response.headers.get("ETag"),null,"rewritten assets do not retain stale validators");
response=await handleVipRequest(req("/vip/content/game-fullscreen.js",{headers:{Cookie:cookieHeader}}),env);assert.equal(response.status,200,"shared fullscreen helper is available through the gate");
response=await handleVipRequest(req("/vip/content/lang.js",{headers:{Cookie:cookieHeader}}),env);
const js=await response.text();
assert.match(js,/fetch\("\/api\/session"\)/,"public analytics API is left intact");
assert.match(js,/\/vip\/content\/cat-bond\/js\/game\.js/,"dynamic game asset paths remain behind the gate");
response=await handleVipRequest(req("/vip/content/cat-bond/index.html",{headers:{Cookie:"mw_vip=1.invalid"}}),env);
assert.equal(response.status,401,"forged cookie is rejected");
response=await handleVipRequest(req("/vip/auth",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({code:secret})}),{ASSETS:env.ASSETS});
assert.equal(response.status,503,"missing production secret fails closed");
// Audio must identify the same game on both public and protected paths, even after asset rewriting.
for(const [file,routeName] of [["studio-audio.js","route"],["studio-music.js","slug"],["game-settings.js","route"],["audio-dock.js","route"]]){
  const source=readFileSync(new URL("../public/"+file,import.meta.url),"utf8");
  files.set("/"+file,new Response(source,{headers:{"Content-Type":"application/javascript"}}));
  const protectedScript=await handleVipRequest(req("/vip/content/"+file,{headers:{Cookie:cookieHeader}}),env);
  assert.equal(protectedScript.status,200);
  const routed=await protectedScript.text();
  const routeSetup=routed.split("\n").filter(line=>/location\.pathname\.replace\(|const (vipIndex|route|slug)=/.test(line)).slice(0,3).join("\n");
  for(const game of ["cat-bond","pawsibly-innocent","tiny-town","elsewhere","flip-dash","parcel-panic","pocket-aquarium"]){
    for(const path of ["/"+game+"/","/vip/content/"+game+"/"]){
      const readRoute=new Function("location",routeSetup+"\nreturn "+routeName+";");
      assert.equal(readRoute({pathname:path}),game,file+" misidentifies "+path+" after VIP URL rewriting");
    }
  }
}
console.log("VIP access tests passed: login, signed session, protected HTML/JS, path rewriting, cache headers, and fail-closed configuration.");

// VIP Starbell echo rules ride the same VIP gate.
await import("./test-vip-starbell-echo.mjs");
// Isolated VIP games: copies, two-way isolation, storage guard and Worker routing.
await import("./test-vip-isolation.mjs");

// Live smoke retry: a deployment's production alias switches edge by edge, so a parallel request
// can reach the previous Worker for a few seconds and get its 404 for a file new in this release.
// A fake server that answers 404 then 200 must pass; one that always answers 404 (or 503) must fail.
{
  const {checkVipGameAssets}=await import("./test-vip-live-assets.mjs");
  const http=await import("node:http");
  const hits=new Map();
  const server=http.createServer((req,res)=>{
    const p=new URL(req.url,"http://x").pathname,n=(hits.get(p)||0)+1;hits.set(p,n);
    if(req.headers.cookie!=="mw_vip=t"){res.writeHead(401);return res.end();}
    if(p==="/vip/content/latepage/"&&n<=2){res.writeHead(404);return res.end();}
    if(p.endsWith("/")&&p.split("/").length===5){res.writeHead(200,{"Content-Type":"text/html"});return res.end('<script src="/'+p.split("/")[3]+'/a.js"></script><a href="sub/">s</a>');}
    const mode=p.split("/")[3];
    const status=mode==="late"?(n<=2?404:200):mode==="late5xx"?(n<=1?503:200):mode==="gone"?404:mode==="down"?503:200;
    res.writeHead(status,{"Content-Type":"application/javascript"});res.end(status===200?"ok":"Not found");
  });
  await new Promise(r=>server.listen(0,"127.0.0.1",r));
  const origin="http://127.0.0.1:"+server.address().port,logs=[];
  const run=games=>checkVipGameAssets({origin,cookie:"mw_vip=t",games,retry:{delaysMs:[5,5,5,5,5],deadlineMs:5000,timeoutMs:1000},log:m=>logs.push(m),warn:m=>logs.push(m)});
  try{
    const late=await run(["late","late5xx","latepage"]);
    assert.deepEqual(late.failures,[],"a file that answers 404 or 503 and then 200 must pass after a retry");
    assert.ok(logs.some(m=>/attempt 1\/6 HTTP 404/.test(m)),"each retry is logged");
    hits.clear();
    const gone=await run(["gone","down"]);
    assert.deepEqual(gone.failures.sort(),["down /vip/content/down/a.js HTTP 503","down /vip/content/down/sub/ HTTP 503","gone /vip/content/gone/a.js HTTP 404","gone /vip/content/gone/sub/ HTTP 404"],"a file that is really missing still fails");
    assert.equal(hits.get("/vip/content/gone/a.js"),6,"a missing file is tried six times, no more");
    // Default schedule on a fake clock (no real waits): a fast always-404 file gets all 6 attempts after
    // 2+4+8+12+16 s; a file that hangs to its 15 s timeout gets 3 attempts, the last ending by 60 s.
    const {retryingFetch,RETRY_DELAYS_MS}=await import("./test-vip-live-assets.mjs");
    const clock=(cost,answer)=>{let t=0,calls=0;const slept=[];return {slept,calls:()=>calls,f:retryingFetch({warn:()=>{},now:()=>t,sleep:async ms=>{slept.push(ms);t+=ms;},fetchImpl:async()=>{calls++;t+=cost;return answer();}}),end:()=>t};};
    assert.deepEqual(RETRY_DELAYS_MS,[2000,4000,8000,12000,16000]);
    const fast=clock(0,()=>new Response("",{status:404}));
    assert.equal((await fast.f("http://x/a.js")).status,404,"a missing file still fails");
    assert.equal(fast.calls(),6);assert.deepEqual(fast.slept,RETRY_DELAYS_MS);
    const hung=clock(15000,()=>{throw new Error("timeout");});
    await assert.rejects(hung.f("http://x/a.js"),/timeout/,"a hung file still fails");
    assert.equal(hung.calls(),3);assert.ok(hung.end()<=60000,"the deadline bounds the run: "+hung.end());
    const recovers=clock(0,(()=>{let n=0;return ()=>new Response("",{status:++n<3?404:200});})());
    assert.equal((await recovers.f("http://x/a.js")).status,200);assert.equal(recovers.calls(),3);
    // Every retryable non-200 is described (status, type, cf-ray, body prefix), the final attempt included.
    const seen=[];let k=0;
    const diag=retryingFetch({delaysMs:[1],now:()=>0,sleep:async()=>{},warn:m=>seen.push(m),
      fetchImpl:async()=>new Response("Not found\n"+"x".repeat(9000),{status:404,headers:{"Content-Type":"text/plain","cf-ray":"r"+(++k)}})});
    assert.equal((await diag("https://morrowwish.pages.dev/vip/content/t/a.js",{headers:{Cookie:"mw_vip=t"}},"t a.js")).status,404);
    const prefix=JSON.stringify(("Not found "+"x".repeat(80)).slice(0,80));
    assert.deepEqual(seen,["VIP asset retry: t a.js attempt 1/2 HTTP 404 type=text/plain cf-ray=r1 body="+prefix+"; retrying in 1 ms","VIP asset final: t a.js attempt 2/2 HTTP 404 type=text/plain cf-ray=r2 body="+prefix]);
    assert.ok(!seen.join().includes("mw_vip"),"the cookie is never logged");
    // A slow body read counts against the deadline: with 14 s to read each 404 body, attempts end at 14, 30 and 48 s,
    // and a 4th could end past 60 s, so 3 attempts.
    let t=0,calls=0;const slowBody=retryingFetch({now:()=>t,sleep:async ms=>{t+=ms;},warn:()=>{},fetchImpl:async()=>{calls++;return {status:404,headers:new Headers(),body:{getReader:()=>({read:async()=>{t+=14000;return {done:true};},cancel:async()=>{}})},text:async()=>{t+=14000;return "";}};}});
    await slowBody("https://morrowwish.pages.dev/a");
    assert.equal(calls,3);assert.equal(t,48000);assert.ok(t<=60000,"the deadline bounds the run: "+t);
  }finally{server.close();}
  console.log("VIP live smoke retry: 404/503-then-200 passes for pages and assets; always-404/503 fails after 6 attempts; the deadline counts each attempt timeout and body read.");
}

// Live smoke crawl of linked VIP pages: a linked page listed in VIP_EXTRA_PAGES (tiny-town/sunday/, whose
// sunday.js nothing else references) has its own references checked like the game page's. Synthetic fixture:
// game "g" links sub/, which references sub/a.js, sub/b.css and, on the "gone" variant, a missing file.
{
  const {checkVipGameAssets,VIP_EXTRA_PAGES}=await import("./test-vip-live-assets.mjs");
  assert.ok((VIP_EXTRA_PAGES||{})["tiny-town"]?.includes("sunday/"),"tiny-town/sunday/ is crawled in production");
  const http=await import("node:http"),hits=new Map();
  const pages={"/vip/content/g/":'<script src="/g/main.js"></script><a href="sub/">s</a>',
    "/vip/content/g/sub/":'<script src="/g/sub/a.js?v=1"></script><link rel="stylesheet" href="b.css"><a href="/g/">back</a>',
    "/vip/content/gone/":'<a href="sub/">s</a>',"/vip/content/gone/sub/":'<script src="/gone/sub/missing.js"></script>'};
  const server=http.createServer((req,res)=>{
    const p=new URL(req.url,"http://x").pathname;hits.set(p,(hits.get(p)||0)+1);
    if(req.headers.cookie!=="mw_vip=t"){res.writeHead(401);return res.end();}
    if(pages[p]){res.writeHead(200,{"Content-Type":"text/html"});return res.end(pages[p]);}
    if(p.endsWith("/missing.js")){res.writeHead(404,{"Content-Type":"text/plain"});return res.end("Not found");}
    res.writeHead(200,{"Content-Type":p.endsWith(".css")?"text/css":"application/javascript"});res.end("ok");
  });
  await new Promise(r=>server.listen(0,"127.0.0.1",r));
  try{
    const origin="http://127.0.0.1:"+server.address().port;
    const run=(games,extraPages)=>checkVipGameAssets({origin,cookie:"mw_vip=t",games,extraPages,retry:{delaysMs:[]},log:()=>{},warn:()=>{}});
    const ok=await run(["g"],{g:["sub/"]});
    assert.deepEqual(ok.failures,[]);
    assert.equal(hits.get("/vip/content/g/sub/a.js"),1,"the extra page's script is checked");
    assert.equal(hits.get("/vip/content/g/sub/b.css"),1,"the extra page's relative stylesheet is checked");
    assert.equal(hits.get("/vip/content/g/sub/"),1,"the extra page is fetched once, not again as the game page's link");
    const gone=await run(["gone"],{gone:["sub/"]});
    assert.deepEqual(gone.failures,["gone /vip/content/gone/sub/missing.js HTTP 404"],"a file missing from an extra page fails the smoke");
    hits.clear();
    const outside=await run(["g"],{g:["//evil.example/","../other/"]});
    assert.deepEqual(outside.failures,["g extra page outside the game: //evil.example/","g extra page outside the game: ../other/"]);
    assert.ok(![...hits.keys()].some(p=>p.startsWith("/vip/content/other")),"an extra page outside the game is never fetched");
  }finally{server.close();}
  console.log("VIP live smoke crawls listed linked pages (tiny-town/sunday/) like a game page; a missing file there fails.");
}
