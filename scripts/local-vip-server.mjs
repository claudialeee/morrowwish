// Local-only VIP harness: runs the BUILT _worker.js against a filesystem model of the Pages static handler.
// Usage: node scripts/local-vip-server.mjs <built-dir> <port>   (binds 127.0.0.1 only; /api/* answers 204, no D1)
// The login code is MW_VIP_DEV_CODE if set (the same precedence the play and shot scripts use), else
// VIP_LOCAL_CODE (a local-only value of 16+ characters, never the production code), else a fresh random value;
// it is never printed. Deployed builds also accept the fixed development code.
// Not a Cloudflare emulator: the post-deploy live checks stay authoritative.
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import {createHash,randomBytes} from "node:crypto";
import {pathToFileURL} from "node:url";

const root=path.resolve(process.argv[2]||"cloudflare-pages/public"),port=Number(process.argv[3]||8791);
const worker=(await import(pathToFileURL(path.join(root,"_worker.js")).href)).default;
const include=JSON.parse(fs.readFileSync(path.join(root,"_routes.json"),"utf8")).include;
const invokesWorker=raw=>include.some(r=>r.endsWith("*")?raw.startsWith(r.slice(0,-1)):raw===r);
const types={".html":"text/html; charset=utf-8",".js":"application/javascript",".mjs":"text/javascript; charset=utf-8",".css":"text/css",".json":"application/json",".webmanifest":"application/manifest+json",".svg":"image/svg+xml",".webp":"image/webp",".png":"image/png",".jpg":"image/jpeg",".avif":"image/avif",".gif":"image/gif",".ogg":"audio/ogg",".mp3":"audio/mpeg",".woff2":"font/woff2",".txt":"text/plain; charset=utf-8",".xml":"application/xml",".md":"text/markdown"};
const file=p=>{const f=path.join(root,p);return f.startsWith(root)&&fs.existsSync(f)&&fs.statSync(f).isFile()?f:null;};
// Model of the Pages static handler: decodes, folds slashes, canonicalises .html and index.html, 404.html on a miss.
function staticAsset(request){
  const u=new URL(request.url);let p;
  try{p=decodeURIComponent(u.pathname).replace(/\/{2,}/g,"/");}catch{return new Response("bad",{status:400});}
  if(p.split("/").includes(".."))return new Response("bad",{status:400});
  const moved=to=>new Response(null,{status:308,headers:{Location:to+u.search}});
  if(p.endsWith("/index.html"))return moved(p.slice(0,-10));
  if(p.endsWith(".html"))return moved(p.slice(0,-5));
  let f=p.endsWith("/")?file(p+"index.html"):file(p)||file(p+".html");
  if(!f&&!p.endsWith("/")&&file(p+"/index.html"))return moved(p+"/");
  const status=f?200:404;f=f||file("404.html");
  const body=request.method==="HEAD"?null:fs.readFileSync(f);
  return new Response(body,{status,headers:{"Content-Type":types[path.extname(f).toLowerCase()]||"application/octet-stream","Cache-Control":"public, max-age=0, must-revalidate"}});
}
// An empty MW_VIP_DEV_CODE counts as unset, as it does in the play and shot scripts.
const dev=process.env.MW_VIP_DEV_CODE||undefined,local=process.env.VIP_LOCAL_CODE;
if(!dev&&local!==undefined&&local.length<16)throw Error("VIP_LOCAL_CODE must be a local-only value of at least 16 characters");
const env={VIP_ACCESS_SHA256:createHash("sha256").update(dev||local||randomBytes(24).toString("hex")).digest("hex"),VIP_SESSION_KEY:randomBytes(32).toString("hex"),ASSETS:{fetch:async r=>staticAsset(r)}};
const pgid=process.pid;
http.createServer(async(req,res)=>{
  try{
    const chunks=[];for await(const c of req)chunks.push(c);
    const body=chunks.length&&!["GET","HEAD"].includes(req.method)?Buffer.concat(chunks):undefined;
    const request=new Request("http://127.0.0.1:"+port+req.url,{method:req.method,headers:req.headers,body});
    const raw=req.url.split("?")[0];
    let r;
    if(raw.startsWith("/api/")){console.log("API call (stubbed, no D1):",req.method,raw);r=new Response(null,{status:204});}
    else r=invokesWorker(raw)?await worker.fetch(request,env,{waitUntil(){},passThroughOnException(){}}):staticAsset(request);
    const h={};r.headers.forEach((v,k)=>{if(k!=="set-cookie")h[k]=v;});
    // Local http: drop Secure so the browser keeps the cookie on 127.0.0.1.
    const sc=r.headers.getSetCookie?.()||[];if(sc.length)h["set-cookie"]=sc.map(c=>c.replace(/;\s*Secure/i,""));
    res.writeHead(r.status,h);res.end(r.body?Buffer.from(await r.arrayBuffer()):undefined);
  }catch(e){res.writeHead(500);res.end(String(e));}
}).listen(port,"127.0.0.1",()=>console.log("Local VIP harness pid="+pgid+" on http://127.0.0.1:"+port+"/vip/ root="+root));
