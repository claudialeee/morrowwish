// The local-only VIP login path: scripts/local-vip-server.mjs takes its code from MW_VIP_DEV_CODE at runtime.
// The throwaway _worker.js imports src/vip-access.js, the same source build-pages inlines verbatim.
// Builds a throwaway built-dir whose _worker.js is the real VIP handler, starts the harness on a free
// 127.0.0.1 port in its own process group with a random MW_VIP_DEV_CODE, and checks that code unlocks while
// another random code is refused. Codes are random per run and never printed; the group is always stopped.
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import net from "node:net";
import {spawn} from "node:child_process";
import {randomBytes} from "node:crypto";
import {fileURLToPath,pathToFileURL} from "node:url";

const repo=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const port=await new Promise((ok,fail)=>{const s=net.createServer().once("error",fail).listen(0,"127.0.0.1",()=>{const p=s.address().port;s.close(()=>ok(p));});});
const dir=fs.mkdtempSync(path.join(os.tmpdir(),"mw-vip-harness-"));
fs.writeFileSync(path.join(dir,"_worker.js"),'import {handleVipRequest} from '+JSON.stringify(pathToFileURL(path.join(repo,"src/vip-access.js")).href)+';\nexport default {fetch:(request,env)=>handleVipRequest(request,env)};\n');
fs.writeFileSync(path.join(dir,"_routes.json"),JSON.stringify({version:1,include:["/vip/*"],exclude:[]}));
fs.writeFileSync(path.join(dir,"package.json"),'{"type":"module"}');
// Starbell's story code ships as .mjs modules; browsers refuse a module script served without a JavaScript MIME type.
fs.writeFileSync(path.join(dir,"story.mjs"),'export const ok=true;\n');
const code=randomBytes(18).toString("base64url"),wrong=randomBytes(18).toString("base64url");
const env={...process.env,MW_VIP_DEV_CODE:code};delete env.VIP_LOCAL_CODE;
const child=spawn(process.execPath,[path.join(repo,"scripts/local-vip-server.mjs"),dir,String(port)],{env,detached:true,stdio:["ignore","pipe","pipe"]});
let log="";child.stdout.on("data",d=>log+=d);child.stderr.on("data",d=>log+=d);
const auth=c=>fetch("http://127.0.0.1:"+port+"/vip/auth",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({code:c}),signal:AbortSignal.timeout(10000)});
try{
  for(let i=0;i<50&&!log.includes("Local VIP harness");i++)await new Promise(r=>setTimeout(r,100));
  assert.ok(log.includes("Local VIP harness"),"harness did not start");
  assert.ok(!log.includes(code),"harness never prints the code");
  const ok=await auth(code);
  assert.equal(ok.status,200,"runtime MW_VIP_DEV_CODE unlocks the local harness");
  const jar=ok.headers.get("set-cookie").split(";")[0];
  const status=await (await fetch("http://127.0.0.1:"+port+"/vip/status",{headers:{Cookie:jar},signal:AbortSignal.timeout(10000)})).json();
  assert.deepEqual(status,{authorized:true},"the harness session is authorized");
  assert.equal((await auth(wrong)).status,401,"any other code is refused by the harness");
  const mod=await fetch("http://127.0.0.1:"+port+"/story.mjs",{signal:AbortSignal.timeout(10000)});
  assert.equal(mod.status,200,"the harness serves a static .mjs module");
  assert.match(mod.headers.get("content-type")||"",/^text\/javascript\b/,"a .mjs module is served as text/javascript");
}finally{
  try{process.kill(-child.pid,"SIGTERM");}catch{}
  fs.rmSync(dir,{recursive:true,force:true});
}
console.log("Local VIP harness: a runtime MW_VIP_DEV_CODE unlocks, another code is refused, .mjs modules are served as text/javascript.");
