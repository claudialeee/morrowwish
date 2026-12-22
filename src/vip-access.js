const VIP_COOKIE = "mw_vip";
// A private-repository verifier for the separate development extraction code.
// Neither code verifier doubles as a session signing key.
const VIP_DEV_CODE_SHA256 = "cc95bcd08ad826aca9fb8e03e6536915beb8ddaa7af6b91db4a50e5c70f2fdc4";
const vipHexSecret=value=>typeof value==="string"&&/^[0-9a-f]{64}$/.test(value)?value:null;
const VIP_TTL = 30 * 24 * 60 * 60;
// Static path of the VIP Starbell bundle; the build sets a fresh random directory.
// Every request spelling that can decode to /vip or /vipstore is routed here
// (_routes: /v*, /V*, /%*, //*) and refused below unless it is the literal, gated form.
export const VIP_STARBELL_STORE = "/vipstore/unbuilt/";
// Pages serves the decoded path, so judge every decoded and normalized form.
function pathForms(path){
  const forms=new Set();let current=path;forms.malformed=false;
  for(let round=0;round<4;round++){
    const flat=current.replace(/\\/g,"/").replace(/\/{2,}/g,"/");
    forms.add(flat.toLowerCase());
    try{forms.add(new URL(flat,"https://pages.invalid").pathname.toLowerCase());}catch{}
    let next;try{next=decodeURIComponent(current);}catch{forms.malformed=true;break;}
    if(next===current)break;current=next;
  }
  return Object.assign([...forms],{malformed:forms.malformed});
}
const inNamespace=(form,root)=>form===root||form.startsWith(root+"/");
const VIP_ROOT_NAMES = [
  "starbell","cat-bond","pawsibly-innocent","tiny-town","elsewhere","flip-dash","parcel-panic","pocket-aquarium",
  "art","audio","icons","fonts","lang.js","zh-site.js","zh-stories.js","zh-polish.js","zh-mini.js",
  "telemetry.js","social-share.js","styles.css","upgrade.css","mini-frame-fullscreen.css",
  "gamepix-hosted.js","gamepix-hosted.css","studio-audio.js","studio-music.js","game-settings.js",
  "audio-dock.js","mini-achievements.js","playtest-pulse.js","ghost.js","game-fullscreen.js","game.js","upgrade.js",
  "mini-frame-fullscreen.js","portal-mode.js","puzzle-fixes.js","manifest.webmanifest","privacy"
];
const encoder = new TextEncoder();
function bytesEqual(a,b){
  if(a.length!==b.length)return false;
  let diff=0;for(let i=0;i<a.length;i++)diff|=a[i]^b[i];
  return diff===0;
}
function base64url(bytes){
  let s="";for(const b of bytes)s+=String.fromCharCode(b);
  return btoa(s).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
}
async function vipCodeDigest(code){
  const digest=new Uint8Array(await crypto.subtle.digest("SHA-256",encoder.encode(code)));
  return encoder.encode(Array.from(digest,b=>b.toString(16).padStart(2,"0")).join(""));
}
async function signature(secret,expires){
  const key=await crypto.subtle.importKey("raw",encoder.encode(secret),{name:"HMAC",hash:"SHA-256"},false,["sign"]);
  return base64url(new Uint8Array(await crypto.subtle.sign("HMAC",key,encoder.encode("morrowwish-vip:"+expires))));
}
function cookieValue(request){
  const raw=request.headers.get("Cookie")||"";
  for(const part of raw.split(";")){
    const [name,...rest]=part.trim().split("=");
    if(name===VIP_COOKIE)return rest.join("=");
  }
  return "";
}
async function hasVipAccess(request,secret){
  if(!secret)return false;
  const value=cookieValue(request),dot=value.indexOf(".");
  if(dot<1)return false;
  const expires=Number(value.slice(0,dot)),provided=value.slice(dot+1);
  if(!Number.isSafeInteger(expires)||expires<=Math.floor(Date.now()/1000)||expires>Date.now()/1000+VIP_TTL+60)return false;
  try{return bytesEqual(encoder.encode(provided),encoder.encode(await signature(secret,expires)));}catch{return false;}
}
function noStore(headers={}){
  const out=new Headers(headers);out.set("Cache-Control","no-store, max-age=0");out.set("X-Content-Type-Options","nosniff");out.delete("Content-Length");out.delete("Content-Encoding");out.delete("ETag");out.delete("Content-MD5");return out;
}
const VIP_AUDIO_ROUTE_SCRIPTS=new Set(["/studio-audio.js","/studio-music.js","/game-settings.js","/audio-dock.js"]);
function rewriteVipReferences(source,path){
  // Shared audio and settings code must read the same game path on both entrances.
  // Rewrite only its pathname parsing, before rewriting root navigation and asset URLs.
  if(VIP_AUDIO_ROUTE_SCRIPTS.has(path)){
    source=source.replace(/\blocation\.pathname\.split\((["'])\/\1\)\.filter\(Boolean\)/g,
      String.raw`(location.pathname.replace(/^\/vip\/content(?=\/)/,'').match(/[^/]+/g)||[])`);
  }
  if(path.startsWith("/starbell/")){
    // The official-path bundle uses absolute first-party links and a local-only
    // save namespace. Keep all VIP navigation, resources and saves independent.
    source=source.replace(/https:\/\/(?:morrowwish\.vercel\.app|morrowwish\.pages\.dev)\/starbell\//g,"/starbell/")
      .replace(/starbell_web_catbond_/g,"starbell_vip_catbond_")
      .replace(/starbell-web-rpg-audio-v1/g,"starbell-vip-rpg-audio-v1")
      .replace(/https:\/\/morrowwish\.pages\.dev\/api\/starbell-preview-session/g,"/starbell/_api/preview-disabled");
  }
  const names=VIP_ROOT_NAMES.map(x=>x.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")).join("|");
  const quotedPath=new RegExp("([\"'`])/("+names+")(?=/|[?#\"'`])","g");
  const cssPath=new RegExp("(url\\(\\s*)/("+names+")(?=/|[?#)\\s])","gi");
  // Only rewrite actual home navigation, never a bare slash used in game UI or logic.
  const homeLink=/(<a\b[^>]*?\s+href\s*=\s*)(["'])\/\2/gi;
  const homeNavigation=/(\b(?:window\.)?location(?:\.href)?\s*=\s*|\b(?:window\.)?location\.(?:assign|replace)\(\s*)(["'])\/\2(?!\s*\+)/g;
  const withHome=source.replace(homeLink,"$1$2/vip/$2").replace(homeNavigation,"$1$2/vip/$2").replace(/url\(\s*\/\s*\)/gi,"url(/vip/)");
  return withHome.replace(quotedPath,"$1/vip/content/$2").replace(cssPath,"$1/vip/content/$2");
}
// Isolated VIP games: "/<slug>/<file>" -> [blob path inside the VIP store, content type]. Filled by the build
// from src/vip-games/; an isolated game is served only from its own copy and never falls back to a public file.
const VIP_GAME_FILES = {};
const VIP_GAME_SLUGS=new Set(Object.keys(VIP_GAME_FILES).map(p=>p.split("/")[1]));
const VIP_LOOKALIKE_GUARD=new Set([...VIP_GAME_SLUGS,"starbell"]);
const vipNotFound=()=>new Response("Not found",{status:404,headers:noStore({"Content-Type":"text/plain; charset=utf-8"})});
async function isolatedAsset(request,env,url,plain){
  if(plain.endsWith("/index.html"))return new Response(null,{status:308,headers:noStore({Location:"/vip/content"+plain.slice(0,-10)+url.search})});
  const key=plain.endsWith("/")?plain+"index.html":plain,entry=VIP_GAME_FILES[key];
  if(!entry){
    if(VIP_GAME_FILES[plain+"/index.html"])return new Response(null,{status:308,headers:noStore({Location:"/vip/content"+plain+"/"+url.search})});
    return vipNotFound();
  }
  // Only a media Range is forwarded (audio seeking); text is always fetched whole so references can be rewritten.
  const text=/(text\/|javascript|json|xml)/i.test(entry[1]),range=!text&&request.headers.get("Range");
  const upstream=await env.ASSETS.fetch(new Request(new URL(VIP_STARBELL_STORE+entry[0],request.url).toString(),{method:request.method==="HEAD"?"HEAD":"GET",headers:range?{Range:range}:{}}));
  if(upstream.status!==200&&!(range&&upstream.status===206)){await upstream.body?.cancel();return new Response("VIP asset unavailable",{status:502,headers:noStore({"Content-Type":"text/plain; charset=utf-8"})});}
  const headers=noStore({"Content-Type":entry[1]});
  if(!text)headers.set("Accept-Ranges","bytes");
  if(upstream.status===206){headers.set("Content-Range",upstream.headers.get("Content-Range")||"");return new Response(request.method==="HEAD"?null:upstream.body,{status:206,headers});}
  if(request.method==="HEAD"){await upstream.body?.cancel();return new Response(null,{status:200,headers});}
  if(!text)return new Response(upstream.body,{status:200,headers});
  return new Response(rewriteVipReferences(await upstream.text(),plain),{status:200,headers});
}
async function protectedAsset(request,env,url){
  const suffix=url.pathname.slice("/vip/content".length)||"/";
  // Serve only canonical paths, judged on the decoded form. Any other spelling (%63at-bond, //cat-bond, %2F) could
  // reach a public copy of an isolated game through the static handler's decoding and slash folding.
  let plain=null;try{plain=decodeURIComponent(suffix);}catch{}
  if(plain===null||/%2f|%5c/i.test(suffix)||!/^(\/[A-Za-z0-9._~@+,=-]+)*\/?$/.test(plain)||/\/\.\.?(\/|$)/.test(plain))return vipNotFound();
  // Look-alikes of an isolated slug (Cat-Bond, cat-bond., cat-bond-, cat-bond.html) are refused here.
  const first=plain.split("/")[1]||"",base=first.toLowerCase().replace(/[._~@+,=-]+$/,"").split(".")[0];
  if(VIP_LOOKALIKE_GUARD.has(base)&&first!==base)return vipNotFound();
  // The store (and /vip itself) is read only through a manifest or the Starbell mapping, never as a content path.
  if(base==="vip"||first.toLowerCase().startsWith("vipstore"))return vipNotFound();
  if(VIP_GAME_SLUGS.has(first))return isolatedAsset(request,env,url,plain);
  // The VIP game blobs share the store directory; they are reachable only through their manifest entry.
  if(plain==="/starbell/_b"||plain.startsWith("/starbell/_b/"))return vipNotFound();
  const origin=new URL(request.url);origin.pathname=suffix.startsWith("/starbell/")?VIP_STARBELL_STORE+suffix.slice("/starbell/".length):suffix;origin.search=url.search;
  const upstream=await env.ASSETS.fetch(new Request(origin.toString(),request));
  if(!upstream.ok){
    const headers=noStore(upstream.headers),location=headers.get("Location");
    // Pages can canonicalize index.html or slash paths. Never expose the
    // secret backing store location to a browser.
    if(location){
      const target=new URL(location,origin);
      if(target.origin===origin.origin&&target.pathname.startsWith(VIP_STARBELL_STORE))
        headers.set("Location","/vip/content/starbell/"+target.pathname.slice(VIP_STARBELL_STORE.length)+target.search+target.hash);
      else if(location.includes(VIP_STARBELL_STORE.slice("/vipstore/".length,-1)))return new Response("Not found",{status:404,headers:noStore()});
    }
    return new Response(upstream.body,{status:upstream.status,statusText:upstream.statusText,headers});
  }
  const type=upstream.headers.get("Content-Type")||"";
  if(request.method==="HEAD")return new Response(null,{status:upstream.status,headers:noStore(upstream.headers)});
  if(!/(text\/|javascript|json|xml)/i.test(type))return new Response(upstream.body,{status:upstream.status,headers:noStore(upstream.headers)});
  const text=await upstream.text();
  const rewritten=rewriteVipReferences(text,suffix);
  return new Response(rewritten,{status:upstream.status,headers:noStore(upstream.headers)});
}
export async function handleVipRequest(request,env){
  const url=new URL(request.url),path=url.pathname;
  // The store is read only through ASSETS.fetch; no request spelling reaches it.
  const forms=pathForms(path);
  if(forms.some(form=>inNamespace(form,"/vipstore")))return new Response("Not found",{status:404,headers:noStore()});
  if(path!=="/vip"&&!path.startsWith("/vip/")){
    // Fail closed on undecodable spellings of the Worker-owned /v*, /V*, /%*, //* routes.
    const refuse=forms.some(form=>inNamespace(form,"/vip"))||(forms.malformed&&/^\/(?:[vV%]|\/)/.test(path));
    return refuse?new Response("Not found",{status:404,headers:noStore()}):null;
  }
  if(path==="/vip/auth"){
    if(request.method!=="POST")return new Response("Method not allowed",{status:405,headers:noStore({Allow:"POST"})});
    const secret=vipHexSecret(env.VIP_SESSION_KEY), verifier=vipHexSecret(env.VIP_ACCESS_SHA256);
    if(!secret||!verifier)return Response.json({error:"VIP access is not configured yet."},{status:503,headers:noStore()});
    let code="";
    try{const body=await request.json();code=String(body?.code??"").slice(0,200);}catch{}
    const digest=await vipCodeDigest(code);
    if(!bytesEqual(digest,encoder.encode(verifier))&&!bytesEqual(digest,encoder.encode(VIP_DEV_CODE_SHA256)))return Response.json({error:"提取码不正确，请再试一次。",message:"Incorrect access code."},{status:401,headers:noStore()});
    const expires=Math.floor(Date.now()/1000)+VIP_TTL;
    const token=expires+"."+await signature(secret,expires);
    return Response.json({ok:true},{headers:noStore({"Set-Cookie":VIP_COOKIE+"="+token+"; Path=/vip/; Max-Age="+VIP_TTL+"; HttpOnly; Secure; SameSite=Lax"})});
  }
  if(path==="/vip/status")return Response.json({authorized:await hasVipAccess(request,vipHexSecret(env.VIP_SESSION_KEY))},{headers:noStore()});
  if(path==="/vip/logout"){
    return new Response(null,{status:303,headers:noStore({Location:"/vip/","Set-Cookie":VIP_COOKIE+"=; Path=/vip/; Max-Age=0; HttpOnly; Secure; SameSite=Lax"})});
  }
  if(path==="/vip/content"||path.startsWith("/vip/content/")){
    if(!await hasVipAccess(request,vipHexSecret(env.VIP_SESSION_KEY)))return new Response("Access code required",{status:401,headers:noStore({"Content-Type":"text/plain; charset=utf-8"})});
    if(request.method!=="GET"&&request.method!=="HEAD")return new Response("Method not allowed",{status:405,headers:noStore({Allow:"GET, HEAD"})});
    if(path==="/vip/content/starbell")return new Response(null,{status:308,headers:noStore({Location:"/vip/content/starbell/"+url.search})});
    if(path==="/vip/content/starbell/_api"||path.startsWith("/vip/content/starbell/_api/"))return Response.json({error:"VIP: local saves only."},{status:403,headers:noStore()});
    return protectedAsset(request,env,url);
  }
  // Retired Starbell entrance: same gate, then the canonical /vip/content/starbell/ path.
  // Matches the literal spelling only; any other spelling falls through to the final 404.
  if(path==="/vip/_starbell"||path.startsWith("/vip/_starbell/")){
    if(!await hasVipAccess(request,vipHexSecret(env.VIP_SESSION_KEY)))return new Response("Access code required",{status:401,headers:noStore({"Content-Type":"text/plain; charset=utf-8"})});
    if(request.method!=="GET"&&request.method!=="HEAD")return new Response("Method not allowed",{status:405,headers:noStore({Allow:"GET, HEAD"})});
    const rest=path.slice("/vip/_starbell/".length);
    if(rest&&(!/^[A-Za-z0-9._~-]+(\/[A-Za-z0-9._~-]+)*\/?$/.test(rest)||/(^|\/)\.\.?(\/|$)/.test(rest)))return new Response("Not found",{status:404,headers:noStore()});
    return new Response(null,{status:308,headers:noStore({Location:"/vip/content/starbell/"+rest+url.search})});
  }
  if(path==="/vip"||path==="/vip/"){
    const response=await env.ASSETS.fetch(new Request(new URL("/vip/"+url.search,request.url),request));
    return new Response(response.body,{status:response.status,headers:noStore(response.headers)});
  }
  return new Response("Not found",{status:404,headers:noStore()});
}
