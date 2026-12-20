// One-time seed of a VIP game: copy public/<slug>/ and every root file it pulls in into src/vip-games/<slug>/,
// so the VIP copy owns all its code, shared scripts and media. After seeding, VIP edits go only to
// src/vip-games/<slug>/ and public edits never reach it. Usage: node scripts/seed-vip-game.mjs [--reseed] <slug>...
import fs from "node:fs";
import path from "node:path";
import {execFileSync} from "node:child_process";
import {pathToFileURL} from "node:url";

export const VIP_GAMES_ROOT="src/vip-games";
export const VIP_GAME_SLUGS=["cat-bond","pawsibly-innocent","tiny-town","elsewhere","flip-dash","parcel-panic","pocket-aquarium"];
export const VIP_KEY_PREFIX="mwvip:",SHARED_KEYS=["morrowwish.language","mw:lang"];
// Runs first in every VIP document: every Web Storage key, including keys built at runtime, gets the VIP
// prefix, so VIP saves never read or overwrite public saves. Only the site language stays shared.
export const VIP_STORAGE_JS=`(()=>{const P=${JSON.stringify(VIP_KEY_PREFIX)},K=new Set(${JSON.stringify(SHARED_KEYS)}),S=Storage.prototype,g=S.getItem,s=S.setItem,r=S.removeItem;const k=x=>{x=String(x);return K.has(x)||x.startsWith(P)?x:P+x};S.getItem=function(x){return g.call(this,k(x))};S.setItem=function(x,v){return s.call(this,k(x),v)};S.removeItem=function(x){return r.call(this,k(x))};})();`;
export const VIP_STORAGE_TAG="<script>"+VIP_STORAGE_JS+"</script>";
// Storage access the guard cannot see (enumeration, clear, bracket or property access, aliasing the object).
// Allow-list: a storage object may only be named directly before .getItem( / .setItem( / .removeItem(, or as
// `typeof localStorage` / `"localStorage" in window` feature tests. Any other mention (clear, key, length, brackets,
// optional chaining, aliasing, destructuring, other frames) is refused.
export const STORAGE_MENTION=/localStorage|sessionStorage/g;
export const STORAGE_ALLOWED=/^(localStorage|sessionStorage)\s*\.\s*(getItem|setItem|removeItem)\s*\(/;
// Same-origin endpoints a VIP copy may still name: telemetry.js disables itself on /vip/, preview-disabled is a sink.
export const VIP_API_OK=new Set(["/api/session","/api/preview-disabled"]);
const PUB="public",TEXT=/\.(html|js|mjs|css|json|webmanifest|svg)$/i;
const files=d=>fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?files(path.join(d,e.name)):[path.join(d,e.name)]);
const rootRef=/(^|["'`(=\s,])\/([A-Za-z0-9_.-]+)(\/[^"'`()\s?#<>]*)?/g;
// Built by scripts/fetch-cat-music.sh, not tracked under public/: the VIP copy commits its own bytes.
const GENERATED=["audio/cat-happy-clappy.ogg"];

export function closure(slug){
  const top=new Set([...fs.readdirSync(PUB),...GENERATED.map(g=>g.split("/")[0])]);
  const own=files(path.join(PUB,slug)),queue=own.filter(f=>TEXT.test(f)),seen=new Set(queue),shared=new Set();
  while(queue.length){
    const src=fs.readFileSync(queue.shift(),"utf8");
    for(const m of src.matchAll(rootRef)){
      const name=m[2];if(!top.has(name)||name===slug||name==="api"||name==="vip")continue;
      const rel=name+(m[3]||""),f=path.join(PUB,rel);
      if(GENERATED.includes(rel)||(fs.existsSync(f)&&fs.statSync(f).isFile())){
        shared.add(rel);if(TEXT.test(f)&&!seen.has(f)){seen.add(f);queue.push(f);}
      }
    }
  }
  return {own,shared:[...shared].sort()};
}
export function transform(text,slug,shared,rel){
  for(const s of [...shared].sort((a,b)=>b.length-a.length)){
    const esc=s.replace(/[.*+?^${}()|[\]\\]/g,"\\$&");
    text=text.replace(new RegExp("(^|[\"'`(=\\s,])/"+esc+"(?=[\"'`)\\s?#,]|$)","g"),"$1/"+slug+"/_shared/"+s);
  }
  // Shared scripts read the game from the first path segment; on /vip/content/<slug>/ that is "vip".
  // telemetry.js keeps the real path so it stays switched off inside VIP.
  if(!/_shared\/telemetry\.js$/.test(rel))text=text.replace(/location\.pathname\.split\((["'])\/\1\)\.filter\(Boolean\)/g,"['"+slug+"']");
  if(/\.html$/i.test(rel)){
    const anchor=/<head\b[^>]*>/i.test(text)?/<head\b[^>]*>/i:/<html\b[^>]*>/i.test(text)?/<html\b[^>]*>/i:/^(\s*<!doctype[^>]*>)?/i;
    text=text.replace(anchor,m=>m+VIP_STORAGE_TAG);
    if(!text.includes(VIP_STORAGE_TAG))throw Error("VIP storage guard not injected: "+rel);
  }
  // Dynamic cross-game links (upgrade.js "TRY NEXT") stay inside VIP.
  text=text.replace(/href="\/'\+/g,"href=\"/vip/content/'+");
  // Elsewhere posts play analytics directly; VIP never writes analytics data.
  text=text.replace(/(["'])\/api\/elsewhere-collect\1/g,"$1/"+slug+"/_collect-disabled$1");
  text=text.replace(/const tracked=\(\)=>/g,"const tracked=()=>false&&");
  // A VIP page never installs a service worker (Elsewhere's would clear every other cache on the origin).
  text=text.replace(/navigator\.serviceWorker\.register\(/g,"(()=>Promise.resolve())(");
  return text;
}
// Refuses a tree that uses storage the guard cannot see or names a collector endpoint.
export function lintVipTree(dest){
  const problems=[];
  for(const f of files(dest).filter(f=>/\.(html|js|mjs)$/i.test(f))){
    const t=fs.readFileSync(f,"utf8"),rel=path.relative(dest,f);
    for(const m of t.matchAll(STORAGE_MENTION)){
      const before=t.slice(Math.max(0,m.index-24),m.index),after=t.slice(m.index);
      if(/[\w$]$/.test(before))continue; // part of a longer identifier, not the storage object
      // Direct, or through this window (window./self./globalThis.); never another frame or optional chaining.
      const owner=/\.\s*$/.test(before)?/(^|[^\w$.?])(window|self|globalThis)\.\s*$/.test(before):true;
      if(owner&&STORAGE_ALLOWED.test(after))continue;
      if(/typeof\s+$/.test(before)||/^(localStorage|sessionStorage)["']\s+in\s/.test(after))continue;
      problems.push("storage access outside the VIP guard in "+rel+": "+t.slice(Math.max(0,m.index-20),m.index+40).replace(/\s+/g," "));
    }
    if(/indexedDB|document\.cookie|Storage\.prototype/.test(t.replace(VIP_STORAGE_TAG,"").replace(VIP_STORAGE_JS,"")))problems.push("storage outside Web Storage in "+rel);
    // Same-origin collectors: a quoted "/api/..." path or a Morrow Wish origin. Third-party hosts (music CDN) are not ours.
    for(const m of t.matchAll(/\/api\/[A-Za-z0-9_-]*/g)){
      const lead=t.slice(Math.max(0,m.index-40),m.index),end=t[m.index+m[0].length]||"";
      const ours=/["'`]$/.test(lead)||/morrowwish\.(pages\.dev|vercel\.app)$/.test(lead)||/["'`]\/\/$/.test(lead);
      if(ours&&!(VIP_API_OK.has(m[0])&&/["'`]$/.test(lead)&&/["'`]/.test(end)))problems.push("collector endpoint in "+rel+": "+t.slice(Math.max(0,m.index-30),m.index+40).replace(/\s+/g," "));}
    if(/\.html$/i.test(f)&&!t.includes(VIP_STORAGE_TAG))problems.push("VIP storage guard missing in "+rel);
    if(/serviceWorker\s*(\.|\[|\?)/.test(t))problems.push("service worker use in "+rel);
  }
  return problems;
}
export function seedVipGame(slug,{root=VIP_GAMES_ROOT,reseed=false}={}){
  if(!VIP_GAME_SLUGS.includes(slug))throw Error("Not a VIP game: "+slug);
  const dest=path.join(root,slug);
  if(fs.existsSync(dest)&&!reseed)throw Error(dest+" exists; it is the VIP source now. Pass --reseed only to discard VIP edits.");
  const {own,shared}=closure(slug);
  // Check every source before touching the current copy, so a failed reseed never leaves it half-written.
  for(const s of shared)if(!fs.existsSync(path.join(PUB,s)))throw Error("Generated VIP dependency missing (run scripts/fetch-cat-music.sh): "+s);
  fs.rmSync(dest,{recursive:true,force:true});
  const put=(src,rel)=>{
    const d=path.join(dest,rel);fs.mkdirSync(path.dirname(d),{recursive:true});
    if(TEXT.test(src))fs.writeFileSync(d,transform(fs.readFileSync(src,"utf8"),slug,shared,rel));else fs.copyFileSync(src,d);
  };
  for(const f of own)put(f,path.relative(path.join(PUB,slug),f));
  for(const s of shared){
    put(path.join(PUB,s),"_shared/"+s);
  }
  const problems=lintVipTree(dest);
  if(problems.length){fs.rmSync(dest,{recursive:true,force:true});throw Error(problems.join("\n"));}
  // The last commit that changed public/, so the record survives rebases of the seeding branch.
  let seededFrom="working-tree";try{seededFrom=execFileSync("git",["log","-1","--format=%H","--","public"],{encoding:"utf8"}).trim();}catch{}
  fs.writeFileSync(path.join(dest,"vip-version.json"),JSON.stringify({slug,version:"vip-1",seededFrom},null,1)+"\n");
  return {slug,ownFiles:own.length,sharedFiles:shared};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const args=process.argv.slice(2),reseed=args.includes("--reseed");
  for(const slug of args.filter(a=>a!=="--reseed"))console.log(JSON.stringify(seedVipGame(slug,{reseed})));
}
