// VIP / public isolation contract for the games in VIP_ISOLATED_GAMES (Starbell has its own pin and tests).
// 1. Each game owns a complete VIP copy in src/vip-games/<slug>/ that loads nothing from the public tree.
// 2. Two-way: a public edit leaves every served VIP byte unchanged; a VIP edit changes only its own VIP entries
//    and no public byte. Both are measured through the real Worker against a staged store.
// 3. Storage guard: every Web Storage key used by a VIP copy is mwvip:-prefixed, except the two language keys.
// 4. Negative controls: a pinned (public-fallback) Worker, a public reference and an unguarded storage call are caught.
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import vm from "node:vm";
import {createHash,randomBytes} from "node:crypto";
import {pathToFileURL} from "node:url";

const {VIP_ISOLATED_GAMES:SLUGS}=await import("./stage-vip-games.mjs");
assert.ok(SLUGS.length>0,"no isolated VIP game is marked in scripts/vip-isolated/");
// Build wiring: the production build stages VIP Starbell with no options, and that call stages the isolated games.
assert.match(fs.readFileSync("scripts/build-pages.mjs","utf8"),/await stageStarbellVip\(out, vipStore\);/,"the build stages the VIP store");
assert.match(fs.readFileSync("scripts/stage-starbell-vip.mjs","utf8"),/if\(!options\.root\)stageVipGames\(out,store\);/,"the VIP store stages the isolated games");
const ROOT="src/vip-games";
// A and B: the first and last isolated games; edits and routing probes use them so the test fits any staged subset.
const A=SLUGS[0],B=SLUGS.at(-1);
const EDIT_FILE={"cat-bond":"cat-bond/js/battle.js","elsewhere":"elsewhere/dreams.js"};
const editFile=slug=>EDIT_FILE[slug]||slug+"/"+(fs.readdirSync(path.join("public",slug)).filter(f=>f.endsWith(".js")).sort()[0]||"index.html");
for(const slug of SLUGS){
  assert.ok(fs.existsSync(path.join(ROOT,slug,"index.html")),"missing VIP copy of "+slug+" (src/vip-games/"+slug+"/)");
  const version=JSON.parse(fs.readFileSync(path.join(ROOT,slug,"vip-version.json"),"utf8"));
  assert.equal(version.slug,slug);assert.ok(version.version&&version.seededFrom,"VIP version config for "+slug);
}
const {planVipGames,embedVipGames,writeVipGames,assertVipGameBlobs}=await import("./stage-vip-games.mjs");
const {lintVipTree,VIP_STORAGE_JS,VIP_STORAGE_TAG,SHARED_KEYS}=await import("./seed-vip-game.mjs");
const sha=b=>createHash("sha256").update(b).digest("hex");
const files=d=>fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?files(path.join(d,e.name)):[path.join(d,e.name)]);

// --- 1. self-contained copies ---------------------------------------------------------------------------
const TOP=new Set(fs.readdirSync("public"));
// Root names a copy may still mention: navigation the Worker keeps inside /vip/, and an HTML comment.
const NAVIGATION={"flip-dash":["vip","pocket-aquarium"],"parcel-panic":["vip","pocket-aquarium"],"cat-bond":["game-settings.js"]};
function publicReferences(dir,slug){
  const found=[];
  for(const f of files(dir).filter(f=>/\.(html|js|css|json|webmanifest|svg)$/i.test(f))){
    const t=fs.readFileSync(f,"utf8");
    for(const m of t.matchAll(/(?:^|["'`(=\s,])\/([A-Za-z0-9_.-]+)(\/[^"'`()\s?#<>]*)?/g)){
      const name=m[1];
      if(name===slug){
        // A reference into the copy must resolve inside the copy.
        const rel=(m[2]||"/").replace(/\/$/,"/index.html");
        if(/^\/_shared\//.test(m[2]||"")&&!fs.existsSync(path.join(dir,rel)))found.push(path.relative(dir,f)+" -> missing /"+slug+rel);
      }else if(TOP.has(name)&&!(NAVIGATION[slug]||[]).includes(name))found.push(path.relative(dir,f)+" -> /"+name+(m[2]||""));
    }
  }
  return found;
}
for(const slug of SLUGS){
  assert.deepEqual(publicReferences(path.join(ROOT,slug),slug),[],slug+" VIP copy references public files");
  assert.deepEqual(lintVipTree(path.join(ROOT,slug)),[],slug+" VIP copy fails the storage/collector lint");
}

// --- staged Worker harness -------------------------------------------------------------------------------
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),"mw-vip-isolation-"));
const store="vipstore/"+randomBytes(16).toString("hex"),key=randomBytes(32),secret="isolation-test-code";
const source=fs.readFileSync("src/vip-access.js","utf8");
let modules=0;
async function worker(vipRoot,isolated=SLUGS){
  const plan=planVipGames(vipRoot,key,isolated);
  const code=embedVipGames(source.replace('const VIP_STARBELL_STORE = "/vipstore/unbuilt/";','const VIP_STARBELL_STORE = "/'+store+'/";'),plan);
  const file=path.join(tmp,"vip-access-"+(modules++)+".mjs");fs.writeFileSync(file,code);
  return {plan,mod:await import(pathToFileURL(file).href)};
}
// Filesystem model of the Pages static handler (decodes, folds slashes, serves directory indexes).
function stage(publicRoot,vipRoot,plan){
  const out=fs.mkdtempSync(path.join(tmp,"out-"));
  fs.cpSync(publicRoot,out,{recursive:true});fs.mkdirSync(path.join(out,store),{recursive:true});
  writeVipGames(out,store,plan);assertVipGameBlobs(out,store,plan);
  const reads=[];
  const env={VIP_ACCESS_SHA256:createHash("sha256").update(secret).digest("hex"),VIP_SESSION_KEY:"7".repeat(64),ASSETS:{async fetch(r){
    const p=decodeURIComponent(new URL(r.url).pathname).replace(/\/{2,}/g,"/");reads.push(p);
    const f=path.join(out,p.endsWith("/")?p+"index.html":p);
    if(!fs.existsSync(f)||!fs.statSync(f).isFile())return new Response("nf",{status:404});
    const b=fs.readFileSync(f),m=/^bytes=(\d+)-(\d+)$/.exec(r.headers.get("Range")||"");
    return m?new Response(b.subarray(+m[1],+m[2]+1),{status:206,headers:{"Content-Range":"bytes "+m[1]+"-"+m[2]+"/"+b.length}}):new Response(b,{status:200});
  }}};
  return {out,env,reads};
}
async function cookie(mod,env){
  const r=await mod.handleVipRequest(new Request("https://local.test/vip/auth",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({code:secret})}),env);
  assert.equal(r.status,200);return r.headers.get("Set-Cookie").split(";")[0];
}
// Every VIP game file as served by the Worker, and every public game file as served statically.
async function served(mod,s,plan){
  const c=await cookie(mod,s.env),vip={},pub={};
  for(const p of Object.keys(plan.manifest)){
    s.reads.length=0;
    const r=await mod.handleVipRequest(new Request("https://local.test/vip/content"+(p.endsWith("/index.html")?p.slice(0,-10):p),{headers:{Cookie:c}}),s.env);
    assert.equal(r.status,200,"VIP "+p);
    assert.ok(s.reads.length===1&&s.reads[0].startsWith("/"+store+"/_b/"),"VIP "+p+" read outside the VIP store: "+s.reads);
    vip[p]=sha(Buffer.from(await r.arrayBuffer()));
  }
  for(const slug of SLUGS)for(const f of files(path.join(s.out,slug)))pub[path.relative(s.out,f)]=sha(fs.readFileSync(f));
  for(const f of ["game.js","lang.js","studio-audio.js","game-settings.js"])pub[f]=sha(fs.readFileSync(path.join(s.out,f)));
  return {vip,pub,cookie:c};
}
const changed=(a,b)=>Object.keys({...a,...b}).filter(k=>a[k]!==b[k]).sort();
const work=path.join(tmp,"src");
// The public side: the isolated game directories and every root-level shared file (the rest of public/ is unrelated).
for(const e of fs.readdirSync("public",{withFileTypes:true}))if(e.isFile()||SLUGS.includes(e.name))fs.cpSync(path.join("public",e.name),path.join(work,"public",e.name),{recursive:true});fs.cpSync(ROOT,path.join(work,"vip"),{recursive:true});
try{
  const base=await worker(path.join(work,"vip")),s0=stage(path.join(work,"public"),path.join(work,"vip"),base.plan);
  const before=await served(base.mod,s0,base.plan);

  // --- 2a. public edit: VIP bytes unchanged ---------------------------------------------------------------
  const publicEdits=["game.js","lang.js","studio-audio.js","game-settings.js",...SLUGS.map(editFile)];
  for(const f of publicEdits)fs.appendFileSync(path.join(work,"public",f),"\n/* public edit */\n");
  const s1=stage(path.join(work,"public"),path.join(work,"vip"),base.plan),afterPublic=await served(base.mod,s1,base.plan);
  assert.deepEqual(changed(before.vip,afterPublic.vip),[],"a public edit changed VIP bytes");
  assert.deepEqual(changed(before.pub,afterPublic.pub),publicEdits.slice().sort(),"the public edit is visible on the public side");
  assert.deepEqual(planVipGames(path.join(work,"vip"),key,SLUGS).manifest,base.plan.manifest,"a public edit changed the VIP manifest");

  // --- 2b. VIP edit: only its own entries change, public unchanged ----------------------------------------
  const shared=files(path.join(ROOT,A,"_shared")).filter(f=>f.endsWith(".js")).sort()[0];
  const vipEdits=[...new Set(["/"+editFile(A),"/"+editFile(B),...(shared?["/"+path.relative(ROOT,shared)]:[])])];
  for(const f of vipEdits)fs.appendFileSync(path.join(work,"vip",f),"\n/* vip edit */\n");
  const edited=await worker(path.join(work,"vip")),s2=stage(path.join(work,"public"),path.join(work,"vip"),edited.plan),afterVip=await served(edited.mod,s2,edited.plan);
  assert.deepEqual(changed(afterPublic.vip,afterVip.vip),vipEdits.slice().sort(),"a VIP edit changed entries other than its own");
  assert.deepEqual(changed(afterPublic.pub,afterVip.pub),[],"a VIP edit changed public bytes");

  // --- 4a. negative control: a pinned Worker (no VIP copies, public fallback) is caught --------------------
  const pinned=await worker(path.join(tmp,"no-vip-games"),null),p0=stage(path.join(work,"public"),path.join(tmp,"no-vip-games"),pinned.plan);
  const pc=await cookie(pinned.mod,p0.env);
  p0.reads.length=0;
  const pr=await pinned.mod.handleVipRequest(new Request("https://local.test/vip/content/"+editFile(A),{headers:{Cookie:pc}}),p0.env);
  assert.ok(pr.status===200&&(await pr.text()).includes("/* public edit */")&&!p0.reads.some(x=>x.startsWith("/"+store+"/")),
    "negative control: a Worker without VIP copies serves the public edit to VIP, and the isolation check above would fail");

  // --- 4d. negative control: a missing copy fails the build instead of falling back to public -------------
  assert.throws(()=>planVipGames(path.join(tmp,"no-vip-games"),key,SLUGS),/do not match the isolated list/,"a missing VIP copy fails the build");

  // --- Worker routing: gate first, 404 with no public fallback, canonical paths only ---------------------
  const {mod}=base,env=s0.env,c={headers:{Cookie:before.cookie}},get=(p,i=c)=>mod.handleVipRequest(new Request("https://local.test"+p,i),env);
  s0.reads.length=0;assert.equal((await get("/vip/content/"+A+"/",{})).status,401);assert.equal(s0.reads.length,0,"gate before any read");
  for(const slug of SLUGS){
    s0.reads.length=0;let r=await get("/vip/content/"+slug+"/");assert.equal(r.status,200,slug);
    const html=await r.text();assert.ok(html.includes("Storage.prototype"),slug+" serves the guarded VIP copy");
    assert.ok(!/["'(]\/(lang|telemetry|game-settings|studio-audio|game)\.js/.test(html),slug+" page names no public shared script");
    r=await get("/vip/content/"+slug+"/index.html");assert.equal(r.status,308);assert.equal(r.headers.get("Location"),"/vip/content/"+slug+"/");
    r=await get("/vip/content/"+slug);assert.equal(r.status,308);assert.equal(r.headers.get("Location"),"/vip/content/"+slug+"/");
    s0.reads.length=0;r=await get("/vip/content/"+slug+"/definitely-missing.js");assert.equal(r.status,404,slug+" missing file");assert.equal(s0.reads.length,0,"no public fallback read");
    r=await get("/vip/content/"+slug+"/vip-version.json");assert.equal(JSON.parse(await r.text()).slug,slug);
  }
  const enc=(x,up=false)=>"%"+(up?x[0].toUpperCase():x[0]).charCodeAt(0).toString(16).toUpperCase()+x.slice(1),title=x=>x.replace(/(^|-)([a-z])/g,(m,d,c)=>d+c.toUpperCase());
  const V="/vip/content/";
  for(const [p,status] of [[V+enc(A)+"/",200],[V+enc(B)+"/",200],[V+A+"%2Fjs%2Fstate.js",404],[V+B+"%2F",404],
    [V+"%25"+enc(A).slice(1)+"/",404],[V+A+"%5Cjs%5Cstate.js",404],[V+"/"+A+"/",404],[V+"//"+B+"/",404],[V+"/"+A+"/js/state.js",404],
    [V+A+"//index.html",404],[V+A+"/%0d%0aX/index.html",404],[V+A+"/%00",404],[V+A+"/a%20b",404],[V+A+"/%zz",404],
    [V+title(A)+"/",404],[V+A.toUpperCase()+"/",404],[V+enc(A,true)+"/",404],[V+A+"./",404],[V+A+"%2e/",404],[V+A+".html",404],
    [V+A+"~/",404],[V+B+"-/",404],[V+A+"_/",404],[V+title(B)+"/",404],[V+"Starbell/",404],
    [V+"starbell/_b/",404],[V+"starbell/%5Fb/x.js",404]]){
    s0.reads.length=0;const r=await get(p);assert.equal(r.status,status,p);
    assert.ok(s0.reads.every(x=>x.startsWith("/"+store+"/_b/")),p+" read a non-VIP file: "+s0.reads);
    if(status===200)assert.ok((await r.text()).includes("Storage.prototype"),p+" is the VIP copy");
  }
  // Blobs are not routable through the Worker by any name; the store is refused before the gate.
  const blob=Object.values(base.plan.manifest)[0][0];
  for(const p of ["/"+store+"/"+blob,"/vip/content/"+store+"/"+blob,"/vip/content/"+store+"/","/vip/content/VIPSTORE/"+store.slice(9)+"/","/vip/content/vip/","/vip/_b/"+blob.slice(3)])assert.equal((await get(p)).status,404,p);
  // Text ignores Range and conditionals (always a whole 200, so references are rewritten); media keeps byte ranges.
  let r=await get("/vip/content/"+A+"/",{headers:{...c.headers,Range:"bytes=0-9","If-None-Match":"*"}});assert.equal(r.status,200);assert.ok((await r.text()).length>100);
  const media=Object.entries(base.plan.manifest).find(([,e])=>/^(audio|image)\//.test(e[1]));
  if(media){
    r=await get("/vip/content"+media[0],{headers:{...c.headers,Range:"bytes=2-9"}});
    assert.equal(r.status,206,media[0]+" Range");assert.equal(r.headers.get("Accept-Ranges"),"bytes");assert.match(r.headers.get("Content-Range"),/^bytes 2-9\/\d+$/);
    assert.deepEqual(Buffer.from(await r.arrayBuffer()),fs.readFileSync(path.join(ROOT,media[0])).subarray(2,10),"the range comes from the VIP copy");
  }
  r=await get("/vip/content/"+A+"/",{method:"HEAD",headers:c.headers});assert.equal(r.status,200);assert.equal(r.headers.get("Content-Type"),"text/html; charset=utf-8");assert.equal(r.headers.get("Cache-Control"),"no-store, max-age=0");
  // A store miss is an error, never a fallback.
  fs.rmSync(path.join(s0.out,store,base.plan.manifest["/"+B+"/index.html"][0]),{recursive:true});
  r=await get("/vip/content/"+B+"/");assert.equal(r.status,502);assert.equal(r.headers.get("Location"),null);
  // Non-isolated root paths keep today's behaviour (the post-deploy check reads /vip/content/lang.js).
  r=await get("/vip/content/lang.js");assert.equal(r.status,200);

  // --- 3. storage guard ------------------------------------------------------------------------------------
  for(const slug of SLUGS)for(const f of files(path.join(ROOT,slug)).filter(f=>f.endsWith(".html"))){
    // The guard is the document's first script: first in <head>, or right after <html> on head-less pages.
    const t=fs.readFileSync(f,"utf8"),at=t.indexOf(VIP_STORAGE_TAG),anchor=t.match(/<head\b[^>]*>/i)||t.match(/<html\b[^>]*>/i);
    assert.ok(at>=0&&anchor&&at===anchor.index+anchor[0].length&&t.search(/<script\b/i)===at,path.relative(ROOT,f)+": the guard must run before any other script");
  }
  const calls=[];class Storage{getItem(k){calls.push(["get",k]);}setItem(k,v){calls.push(["set",k]);}removeItem(k){calls.push(["remove",k]);}}
  const sandbox={Storage,localStorage:new Storage(),sessionStorage:new Storage()};vm.createContext(sandbox);vm.runInContext(VIP_STORAGE_JS,sandbox);
  vm.runInContext('for(const s of [localStorage,sessionStorage])for(const k of ["catbond_save_v1","lab-ghost-2026-12-20","mw:pocket-aquarium:best-v2","morrowwish-audio-enabled","mwvip:x","morrowwish.language","mw:lang",7]){s.getItem(k);s.setItem(k,"v");s.removeItem(k);}',sandbox);
  const unprefixed=calls.filter(([,k])=>!k.startsWith("mwvip:")&&!SHARED_KEYS.includes(k));
  assert.deepEqual(unprefixed,[],"every non-language key is mwvip:-prefixed");
  assert.ok(calls.some(([,k])=>k==="mwvip:catbond_save_v1")&&calls.some(([,k])=>k==="mwvip:7")&&!calls.some(([,k])=>k.startsWith("mwvip:mwvip:")),"prefix is applied once");
  assert.deepEqual(calls.filter(([,k])=>SHARED_KEYS.includes(k)).length,12,"the two language keys stay shared");

  // --- 4b/4c. negative controls for the copy checks ---------------------------------------------------------
  const bad=path.join(tmp,"bad",A);fs.cpSync(path.join(ROOT,A),bad,{recursive:true});
  fs.appendFileSync(path.join(bad,"index.html"),'<script src="/lang.js"></script>');
  assert.ok(publicReferences(bad,A).some(x=>x.endsWith("-> /lang.js")),"negative control: a public script reference is caught");
  for(const snippet of ["localStorage.clear()","Object.keys(localStorage)","const s=localStorage;","localStorage.best=1","localStorage?.clear()","window[\"localStorage\"].x","const {getItem}=localStorage","frame.contentWindow.localStorage.getItem(\"k\")","s=localStorage||{}","fetch('/api/elsewhere-collect')","fetch(\"/api/\"+x)","fetch(`https://morrowwish.pages.dev/api/session?x`)","navigator.serviceWorker.register('/sw.js')","navigator.serviceWorker[\"register\"](u)","indexedDB.open(\"x\")","top.localStorage.getItem(\"k\")","x.localStorage.setItem(\"k\",1)","fetch('//morrowwish.vercel.app/api/x')"]){
    fs.writeFileSync(path.join(bad,"probe.js"),snippet+"\n");assert.ok(lintVipTree(bad).length>0,"negative control: lint catches "+snippet);
  }
  for(const snippet of ["v=c?localStorage.getItem(\"k\"):0","function f(){return localStorage.getItem(\"k\")}","window.localStorage.setItem(\"k\",1)","u=\"https://cdn.example/api/music/a.mp3\""]){
    fs.writeFileSync(path.join(bad,"probe.js"),snippet+"\n");assert.deepEqual(lintVipTree(bad),[],"lint allows guarded form "+snippet);
  }
  fs.rmSync(path.join(bad,"probe.js"));
  fs.writeFileSync(path.join(bad,"index.html"),fs.readFileSync(path.join(bad,"index.html"),"utf8").replace(VIP_STORAGE_TAG,""));
  assert.ok(lintVipTree(bad).some(x=>/guard missing/.test(x)),"negative control: a page without the guard is caught");
  console.log("VIP isolation passed: "+SLUGS.length+" self-contained VIP copies ("+SLUGS.join(", ")+"; "+Object.keys(base.plan.manifest).length+" files); public edit -> 0 VIP bytes changed; VIP edit -> only "+vipEdits.length+" own entries, 0 public bytes; pinned Worker, public reference and unguarded storage controls caught; storage guard prefixes every key but the 2 language keys.");
}finally{fs.rmSync(tmp,{recursive:true,force:true});}
