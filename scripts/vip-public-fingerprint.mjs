// sha256 of every file a public visitor can be served from a built Pages directory.
// Excluded: the Worker-only VIP store (vipstore/<random>/, a fresh name each build) and _worker.js
// (never downloadable; its VIP manifest and store name change every build by design).
// Usage: node scripts/vip-public-fingerprint.mjs <built-dir> > manifest.txt, then diff two manifests.
import fs from "node:fs";
import path from "node:path";
import {createHash} from "node:crypto";
import {pathToFileURL} from "node:url";

export function publicFingerprint(dir){
  const root=path.resolve(dir),rows=[];
  (function walk(d){
    for(const e of fs.readdirSync(d,{withFileTypes:true}).sort((a,b)=>a.name<b.name?-1:a.name>b.name?1:0)){
      const f=path.join(d,e.name),rel=path.relative(root,f).split(path.sep).join("/");
      if(rel==="vipstore"||rel==="_worker.js")continue;
      if(e.isDirectory())walk(f);
      else rows.push(createHash("sha256").update(fs.readFileSync(f)).digest("hex")+"  "+rel);
    }
  })(root);
  return rows;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)process.stdout.write(publicFingerprint(process.argv[2]).join("\n")+"\n");
