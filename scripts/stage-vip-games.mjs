// Stage the isolated VIP game copies (src/vip-games/<slug>/) as keyed blobs inside the Worker-only VIP store.
// Blob names are HMAC-SHA256 of the bytes under a fresh random key per build, so no name can be derived from
// guessed content; the path -> blob map lives only in _worker.js. The Worker never falls back to a public file.
import fs from "node:fs";
import path from "node:path";
import {createHmac,randomBytes} from "node:crypto";

export const VIP_GAMES_PLACEHOLDER="const VIP_GAME_FILES = {};";
// Games served only from their VIP copy: one marker file per game in scripts/vip-isolated/<slug>, so per-game PRs
// never edit a shared line. The build fails if a marked copy is missing or an unmarked one appears, so a lost
// copy can never fall back to the public game.
const MARKERS=new URL("./vip-isolated/",import.meta.url);
export const VIP_ISOLATED_GAMES=fs.existsSync(MARKERS)?fs.readdirSync(MARKERS).filter(f=>/^[a-z0-9-]+$/.test(f)).sort():[];
const TYPES={".html":"text/html; charset=utf-8",".js":"application/javascript",".mjs":"application/javascript",".css":"text/css",".json":"application/json",".webmanifest":"application/manifest+json",".svg":"image/svg+xml",".webp":"image/webp",".png":"image/png",".jpg":"image/jpeg",".jpeg":"image/jpeg",".avif":"image/avif",".gif":"image/gif",".ogg":"audio/ogg",".mp3":"audio/mpeg",".wav":"audio/wav",".woff2":"font/woff2",".mp4":"video/mp4",".txt":"text/plain; charset=utf-8",".md":"text/markdown; charset=utf-8",".xml":"application/xml"};
const files=d=>fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?files(path.join(d,e.name)):[path.join(d,e.name)]);

// manifest: {"/<slug>/<file>": [blob path inside the store, content type]}. HTML blobs are stored as a directory
// index (<h>/index.html, fetched as <h>/) like the Starbell store, so Pages never redirects a .html name.
export function planVipGames(root="src/vip-games",key=randomBytes(32),isolated=VIP_ISOLATED_GAMES){
  const manifest={},blobs=new Map();
  if(isolated===null)return {manifest,blobs};
  const present=fs.existsSync(root)?fs.readdirSync(root).sort():[];
  if(JSON.stringify(present)!==JSON.stringify([...isolated].sort()))throw Error("VIP game copies "+present.join(",")+" do not match the isolated list "+isolated.join(","));
  for(const slug of present){
    if(!/^[a-z0-9-]+$/.test(slug)||!fs.statSync(path.join(root,slug)).isDirectory())throw Error("Unexpected VIP games entry: "+slug);
    for(const file of files(path.join(root,slug)).sort()){
      const rel="/"+slug+"/"+path.relative(path.join(root,slug),file).split(path.sep).join("/");
      if(!/^(\/[A-Za-z0-9._~@+,=-]+)+$/.test(rel)||/\/\.\.?(\/|$)/.test(rel))throw Error("VIP file name outside the served character set: "+rel);
      const bytes=fs.readFileSync(file),ext=path.extname(file).toLowerCase(),h=createHmac("sha256",key).update(bytes).digest("hex");
      const blob=ext===".html"?"_b/"+h+"/":"_b/"+h+ext;
      blobs.set(blob,file);manifest[rel]=[blob,TYPES[ext]||"application/octet-stream"];
    }
  }
  return {manifest,blobs};
}
export function embedVipGames(workerSource,plan){
  if(workerSource.split(VIP_GAMES_PLACEHOLDER).length!==2)throw Error("VIP games placeholder must appear exactly once in src/vip-access.js");
  return workerSource.replace(VIP_GAMES_PLACEHOLDER,"const VIP_GAME_FILES = "+JSON.stringify(plan.manifest)+";");
}
export function writeVipGames(out,store,plan){
  const dir=path.join(out,store);
  if(fs.existsSync(path.join(dir,"_b")))throw Error("The VIP store already has a _b entry; Starbell must not use that name");
  for(const [blob,src] of plan.blobs){
    const dest=path.join(dir,blob.endsWith("/")?blob+"index.html":blob);
    fs.mkdirSync(path.dirname(dest),{recursive:true});fs.copyFileSync(src,dest);
  }
}
// Every manifest entry resolves to its own bytes in the store, and the store's _b/ holds nothing else.
export function assertVipGameBlobs(out,store,plan){
  const dir=path.join(out,store),expected=new Set();
  for(const [blob,src] of plan.blobs){
    const f=path.join(dir,blob.endsWith("/")?blob+"index.html":blob);expected.add(f);
    if(!fs.existsSync(f)||!fs.readFileSync(f).equals(fs.readFileSync(src)))throw Error("VIP blob missing or changed: "+blob);
  }
  const staged=fs.existsSync(path.join(dir,"_b"))?files(path.join(dir,"_b")):[];
  const extra=staged.filter(f=>!expected.has(f));
  if(extra.length)throw Error("Unexpected file in the VIP blob store: "+path.relative(out,extra[0]));
  console.log("VIP isolated games staged:",new Set(Object.keys(plan.manifest).map(p=>p.split("/")[1])).size,"games,",Object.keys(plan.manifest).length,"files,",plan.blobs.size,"keyed blobs");
}
// Build entry, called from the VIP Starbell stager once the store exists and _worker.js is written: stage every
// isolated game's blobs and embed their manifest into the built Worker (exactly once, or the build fails).
export function stageVipGames(out,store,root=new URL("../src/vip-games/",import.meta.url).pathname){
  const plan=planVipGames(root),worker=path.join(out,"_worker.js");
  fs.writeFileSync(worker,embedVipGames(fs.readFileSync(worker,"utf8"),plan));
  writeVipGames(out,store,plan);assertVipGameBlobs(out,store,plan);
  return plan;
}
