import fs from "node:fs";
import http from "node:http";
import https from "node:https";
import {pathToFileURL} from "node:url";

// Request paths that a proxy or the Pages static handler may decode to /vip/...
// while missing a literal "/vip/*" route match: encoded or double-encoded
// letters, encoded slashes and backslashes, doubled slashes and dot segments.
export function encodedVipPaths({full=false,word="vip",targets=["_starbell/","_starbell/index.html","_starbell/release-version.json","%5Fstarbell/","%5fstarbell/index.html"]}={}){
  const letters=[...word].map(c=>{const hex=c.charCodeAt(0).toString(16);return [c,"%"+hex,"%"+hex.toUpperCase(),"%25"+hex];});
  // Every combination for short words; for longer ones, each single-letter encoding plus all-encoded forms.
  let segments=[""];
  if(word.length<=3)for(const options of letters)segments=[...new Set(segments.flatMap(s=>options.map(o=>s+o)))];
  else segments=[...new Set([word,...letters.flatMap((options,i)=>options.map(o=>word.slice(0,i)+o+word.slice(i+1))),...[1,2,3].map(k=>letters.map(o=>o[k]).join(""))])];
  const baseline="%"+word.charCodeAt(0).toString(16)+word.slice(1);
  const separators=["/","%2F","%2f","%252F","%5C","%5c","//"];
  const prefixes=["","/","/.","/%2e","/%2E","/x/..","/x/%2e%2e"];
  const paths=new Set();
  for(const segment of segments)for(const separator of separators)for(const prefix of prefixes)for(const target of targets){
    // The bounded live sample varies one dimension at a time around /%76ip/_starbell/.
    const varied=[segment!==baseline,separator!=="/",prefix!=="",target!==targets[0]].filter(Boolean).length;
    if(full||varied<=1)paths.add(prefix+"/"+segment+separator+target);
  }
  for(const path of paths)if(path.startsWith("/"+word+"/"))paths.delete(path);
  return [...paths];
}

// Anonymous probe: every encoded alias of /vip and of the store must be refused by
// the Worker itself (its text/plain 404), proving it was routed past the static handler.
// The production alias switches seconds after "Deployment complete"; probe the new deployment, not the old one.
async function waitForRelease(origin,sha,deadlineMs=240000){
  if(!/^[0-9a-f]{40}$/.test(sha||""))return;
  const end=Date.now()+deadlineMs;
  for(;;){
    const live=await fetch(origin+"/release-version.json?probe="+Date.now(),{cache:"no-store",signal:AbortSignal.timeout(15000)}).then(r=>r.ok?r.json():null).catch(()=>null);
    if(live?.sha===sha){console.log("Live release "+sha.slice(0,8)+" is serving; probing it.");return;}
    if(Date.now()>end){console.warn("Live release is "+(live?.sha||"unknown")+", expected "+sha+"; probing anyway.");return;}
    await new Promise(resolve=>setTimeout(resolve,10000));
  }
}

async function probeEncodedPaths(origin){
  await waitForRelease(origin,process.env.GITHUB_SHA);
  const name=crypto.randomUUID().replace(/-/g,"");
  const paths=[...encodedVipPaths(),...encodedVipPaths({word:"vipstore",targets:[name+"/",name+"/index.html"]}),"/vipstore/"+name+"/"];
  const failures=[],sent=new Set();
  for(const path of paths){
    // fetch() normalizes dot segments; probe each distinct request once.
    const href=new URL(origin+path).href;if(sent.has(href))continue;sent.add(href);
    const response=await fetch(href,{signal:AbortSignal.timeout(15000)});
    const type=response.headers.get("content-type")||"";
    if(response.status<400||!/^text\/plain/i.test(type))failures.push(path+" HTTP "+response.status+" "+type);
    await response.body?.cancel().catch(()=>{});
  }
  // fetch() rewrites "\\" and %2e segments; send these bytes as-is.
  const url=new URL(origin),client=url.protocol==="https:"?https:http;
  const rawGet=path=>new Promise((resolve,reject)=>{const r=client.request({host:url.hostname.replace(/^\[|\]$/g,""),port:url.port||undefined,path,method:"GET",timeout:15000},res=>{res.resume();resolve({status:res.statusCode,type:res.headers["content-type"]||""});});r.on("timeout",()=>r.destroy(new Error("timeout")));r.on("error",reject);r.end();});
  const raw=["/%2e/vipstore/"+name+"/","/%2e/%76ip/_starbell/","/%76ipstore/"+name+"/%","/%76ip/_starbell/index.html%zz"];
  for(const path of raw){
    const {status,type}=await rawGet(path);
    // The edge may reject malformed encoding with 400 before the Worker; that serves nothing.
    if(status!==400&&(status<400||!/^text\/plain/i.test(type)))failures.push("raw "+path+" HTTP "+status+" "+type);
  }
  // "/\\..." is not Worker-routed; it is safe only while the static handler keeps "\\" literal.
  const canary=[await rawGet("/hub.css"),await rawGet("/\\hub.css")];
  if(canary[0].status!==200||canary[1].status<400)failures.push("static handler folds \\ into / (/hub.css "+canary[0].status+", /\\hub.css "+canary[1].status+")");
  if(failures.length){
    for(const failure of failures)console.error("VIP ENCODED PATH NOT REFUSED BY WORKER: "+failure);
    throw new Error(failures.length+" encoded VIP path(s) were not refused by the Worker.");
  }
  console.log("Anonymous encoded /vip and store paths refused by the Worker: "+sent.size+" distinct requests; "+raw.length+" raw-byte spellings refused; static handler keeps \\ literal.");
}

// The production alias switches edge by edge after "Deployment complete", so for a few seconds a request can
// reach the previous deployment, whose Worker answers 404 for a file new in this release (a blob the new Worker
// cannot read yet answers 502). Retry 404, 5xx and network errors: up to 6 attempts, all within 60 s including
// each attempt's timeout, each retry logged.
// A file that is really missing still fails after the last attempt.
export const RETRY_DELAYS_MS=[2000,4000,8000,12000,16000];
// No response names the deployment that answered: the old and the new Worker send the same "Not found" text/plain
// 404 with the same no-store headers. The new Worker's 404 is a deterministic manifest lookup, so a 404 that turns
// 200 on a retry of the same URL can only have come from another deployment. Every retryable non-200 is logged with
// its status, type, cf-ray and an 80-character body prefix (at most 4 KB read), so the next deploy shows which.
export async function describeResponse(response){
  let body="";
  try{
    const reader=response.body?.getReader(),chunks=[];let size=0;
    while(reader&&size<4096){const {done,value}=await reader.read();if(done)break;chunks.push(value);size+=value.length;}
    await reader?.cancel().catch(()=>{});
    body=Buffer.concat(chunks).toString("utf8");
  }catch{}
  body=body.replace(/[^\x20-\x7e]+/g," ").trim().slice(0,80);
  const h=name=>response.headers.get(name)||"-";
  return {text:"HTTP "+response.status+" type="+h("content-type")+" cf-ray="+h("cf-ray")+" body="+JSON.stringify(body),body};
}
export function retryingFetch({delaysMs=RETRY_DELAYS_MS,deadlineMs=60000,timeoutMs=15000,warn=console.warn,fetchImpl=fetch,now=Date.now,sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms))}={}){
  return async (url,init={},label=String(url))=>{
    const start=now(),attempts=delaysMs.length+1;
    for(let attempt=1;;attempt++){
      let response=null,error=null;
      try{response=await fetchImpl(url,{...init,signal:AbortSignal.timeout(timeoutMs)});}catch(e){error=e;}
      if(!error&&response.status!==404&&response.status<500)return response;
      // The body read shares the attempt's timeout signal and is done before the deadline check below.
      const d=error?{text:"fetch error: "+error.message,body:null}:await describeResponse(response);
      const delay=delaysMs[attempt-1];
      // Stop when the next attempt, at its full timeout, could end past the deadline.
      if(attempt>=attempts||now()-start+delay+timeoutMs>deadlineMs){
        warn("VIP asset final: "+label+" attempt "+attempt+"/"+attempts+" "+d.text);
        if(error)throw error;
        return new Response(d.body,{status:response.status,headers:response.headers});
      }
      warn("VIP asset retry: "+label+" attempt "+attempt+"/"+attempts+" "+d.text+"; retrying in "+delay+" ms");
      await sleep(delay);
    }
  };
}

// Check every VIP game page and the resources it references, with the session cookie.
// fetchAsset(url, init, label) returns a Response or throws; by default it retries a 404, 5xx or network error.
// Linked pages of a game that are pages of their own: their referenced resources are checked like the game page's.
export const VIP_EXTRA_PAGES={"tiny-town":["sunday/"]};
export async function checkVipGameAssets({origin,cookie,games,extraPages=VIP_EXTRA_PAGES,retry={},log=console.log,warn=console.warn,fetchAsset=retryingFetch({...retry,warn})}){
const checked = new Set();
const failures = [];

function resolveResource(raw, pageUrl) {
  const value = raw.trim();
  if (!value || /^(?:data:|blob:|javascript:|mailto:|tel:|#)/i.test(value) || value.startsWith("//")) return null;
  let url;
  try { url = new URL(value, pageUrl); } catch { return null; }
  if (url.origin !== origin) return null;
  if (url.pathname === "/") url.pathname = "/vip/";
  else if (url.pathname.startsWith("/vip/") || url.pathname.startsWith("/api/") || url.pathname.startsWith("/_vercel/")) {}
  else if (url.pathname.startsWith("/")) url.pathname = "/vip/content" + url.pathname;
  return url;
}

async function inspect(url, game, depth = 0) {
  const key = url.href;
  if (checked.has(key)) return;
  checked.add(key);
  let response;
  try {
    response = await fetchAsset(url, { headers: { Cookie: cookie } }, game + " " + url.pathname);
  } catch (error) {
    failures.push(game + " " + url.pathname + " fetch error: " + error.message);
    return;
  }
  if (!response.ok) {
    await response.body?.cancel().catch(()=>{});
    failures.push(game + " " + url.pathname + " HTTP " + response.status);
    return;
  }
  const type = response.headers.get("content-type") || "";
  if (depth < 1 && /text\/css/i.test(type)) {
    const css = await response.text();
    const refs = [...css.matchAll(/url\(\s*(['"]?)(.*?)\1\s*\)/gi)].map(match => match[2]);
    await Promise.all(refs.map(raw => {
      const nested = resolveResource(raw, url);
      return nested ? inspect(nested, game, depth + 1) : Promise.resolve();
    }));
  } else await response.body?.cancel().catch(()=>{});
}

// Fetch one page and check every resource it references; false when the page itself failed.
async function crawlPage(game, pageUrl, label) {
  let page;
  try {
    page = await fetchAsset(pageUrl, { headers: { Cookie: cookie } }, game + " " + label);
  } catch (error) {
    failures.push(game + " " + label + " fetch error: " + error.message);
    return false;
  }
  if (!page.ok) {
    await page.body?.cancel().catch(()=>{});
    failures.push(game + " " + label + " HTTP " + page.status);
    return false;
  }
  const html = await page.text();
  const refs = [...html.matchAll(/\b(?:src|href|poster|data-src)=["']([^"']+)["']/gi)].map(match => match[1]);
  const urls = refs.map(raw => resolveResource(raw, pageUrl)).filter(Boolean);
  await Promise.all(urls.map(url => inspect(url, game)));
  log(game + ": " + label + " HTTP 200; checked " + urls.length + " referenced resources");
  return true;
}

for (const game of games) {
  const pageUrl = new URL("/vip/content/" + game + "/", origin);
  // Each extra page must stay on this origin under this game's path (the cookie goes with it). It is marked
  // checked first, so the game page's own link to it is not fetched a second time.
  const extras = [];
  for (const extra of extraPages[game] || []) {
    const url = new URL(extra, pageUrl);
    if (url.origin !== origin || !url.pathname.startsWith(pageUrl.pathname)) failures.push(game + " extra page outside the game: " + extra);
    else { extras.push([extra, url]); checked.add(url.href); }
  }
  if (!await crawlPage(game, pageUrl, "page")) continue;
  for (const [extra, url] of extras) await crawlPage(game, url, extra + " page");
}
return {checked, failures};
}

async function main(){
const [originArg, cookieFile] = process.argv.slice(2);
if (!originArg || !cookieFile) throw new Error("Usage: node scripts/test-vip-live-assets.mjs <origin> <curl-cookie-jar|--encoded-only>");
const origin = new URL(originArg).origin;
await probeEncodedPaths(origin);
if (cookieFile === "--encoded-only") return;
const jar = fs.readFileSync(cookieFile, "utf8").split(/\r?\n/);
const cookieLine = jar.find(line => line && (!line.startsWith("#") || line.startsWith("#HttpOnly_")) && line.split("\t").at(-2) === "mw_vip");
if (!cookieLine) throw new Error("VIP session cookie was not found in the curl cookie jar.");
const cookie = "mw_vip=" + cookieLine.split("\t").at(-1);
const games = ["starbell","cat-bond","pawsibly-innocent","tiny-town","elsewhere","flip-dash","parcel-panic","pocket-aquarium"];
const {checked, failures} = await checkVipGameAssets({origin, cookie, games});
if (failures.length) {
  for (const failure of failures) console.error("VIP ASSET FAILURE: " + failure);
  throw new Error(failures.length + " VIP game asset request(s) failed.");
}
console.log("VIP live asset verification passed for all eight games (" + checked.size + " unique resource URLs).");
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
