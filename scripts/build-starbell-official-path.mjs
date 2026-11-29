// Build an official same-origin alias with static media paths (identical bytes).
// Keep the original /cat-bond/ preview and its existing saves unchanged.
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
const PREFIX='/starbell/';
const SHARED=/^(?:lang\.js|studio-audio\.js|game-fullscreen\.js|game-settings\.js|telemetry\.js|portal-mode\.js|social-share\.js|[a-z0-9_-]+\.css)$/i;
const TEXT=/\.(?:html|css|js|mjs|json|webmanifest|svg)$/i;
const ROOT_RESOURCE=/(^|["'\x60(=\s])\/((?:audio|art|icons)\/|[a-z0-9_-]+\.(?:js|css)(?=[?#"'\x60)\s]|$))/gi;
const SAVE_LITERAL=/(["'\x60])catbond_(?=(?:save(?:_|$)|active_slot_|resume_slot_|cloud_))/g;
const officialHosts='"cat-bond-preview.morrowwish.pages.dev","starbell-portrait-preview.morrowwish.pages.dev","morrowwish.vercel.app"';
export function rewriteOfficialText(text,relative){
  text=text.replace(/https:\/\/cat-bond-preview\.morrowwish\.pages\.dev\/cat-bond\/(?=["'])/g,'https://morrowwish.vercel.app/starbell/');
  text=text.replace(/(^|["'\x60(=\s])\/cat-bond\//g,'$1/starbell/');
  text=text.replace(ROOT_RESOURCE,'$1/starbell/_shared/$2');
  text=text.replace(/(^|["'\x60(=\s])\/api\//g,'$1/starbell/_api/');
  text=text.replace(SAVE_LITERAL,'$1starbell_web_catbond_');
  text=text.replace(/(["'\x60])cat-bond-rpg-audio-v1\1/g,'$1starbell-web-rpg-audio-v1$1');
  if(relative.startsWith('_shared/')){
    // Preserve the established Cat Bond UI/audio profile; do not change the legacy game's files.
    text=text.replace(/const route=location\.pathname\.split\((['"])\/\1\)\.filter\(Boolean\)\[0\](?:\|\|''|)/g,"const route='cat-bond'");
    if(relative==='_shared/game-settings.js'){
      text=text.replace("new URL('/'+route+'/',location.origin)","new URL('/starbell/',location.origin)");
    }
    if(relative==='_shared/telemetry.js'){
      text=text.replace('"cat-bond-preview.morrowwish.pages.dev","starbell-portrait-preview.morrowwish.pages.dev"',officialHosts);
      text=text.replace('JSON.stringify({...shared,...data})','JSON.stringify({...shared,...data,previewMode:matchMedia("(orientation: portrait)").matches?"portrait":"landscape"})');
    }
  }
  if(relative==='index.html'){
    // The only production endpoint available to the alias is its existing, separate telemetry collector.
    // Local QA and developer queries must never emit production events.
    text=text.replace(/<\/head>/i,'<script>window.ARCADE_GAME_ID="starbell-preview";window.ARCADE_COLLECTOR=(location.hostname==="morrowwish.vercel.app"&&!["qa","rpgDev","developer","autodev"].some(k=>new URLSearchParams(location.search).has(k)))?"/api/starbell-preview-session":"/starbell/_api/preview-disabled";window.arcadeMetric=()=>{};</script></head>');
  }
  return text;
}
function files(dir){
  return fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?files(path.join(dir,e.name)):[path.join(dir,e.name)]);
}
// Hash the exact staged runtime, ignoring only release identity metadata.
// A test-only commit must not create another Cloudflare deployment.
export function previewRuntimeFingerprint(root){
  const hash=createHash('sha256');
  for(const file of files(root).sort()){
    const relative=path.relative(root,file).split(path.sep).join('/');
    if(relative==='preview-version.json'||relative==='starbell/preview-version.json')continue;
    let bytes=fs.readFileSync(file);
    if(relative==='cat-bond/index.html'||relative==='starbell/index.html'){
      bytes=Buffer.from(bytes.toString('utf8').replace(/data-source-sha="[0-9a-f]{40}"/g,'data-source-sha="SOURCE_SHA"'));
    }
    hash.update(relative+'\0'+bytes.length+'\0');hash.update(bytes);
  }
  return hash.digest('hex');
}
export function buildOfficialPath(root){
  const source=path.join(root,'cat-bond'),dest=path.join(root,'starbell');
  if(!fs.existsSync(path.join(source,'index.html')))throw Error('Starbell staged preview is missing');
  fs.rmSync(dest,{recursive:true,force:true});
  const generated=[];
  function emit(file,relative){
    const output=path.join(dest,relative);
    fs.mkdirSync(path.dirname(output),{recursive:true});
    fs.writeFileSync(output,rewriteOfficialText(fs.readFileSync(file,'utf8'),relative));
    generated.push(PREFIX+relative);
  }
  for(const file of files(source)){
    const relative=path.relative(source,file).split(path.sep).join('/');
    if(TEXT.test(file))emit(file,relative);
    else {const output=path.join(dest,relative);fs.mkdirSync(path.dirname(output),{recursive:true});fs.copyFileSync(file,output);}
  }
  for(const name of fs.readdirSync(root)){
    if(!SHARED.test(name)||!fs.statSync(path.join(root,name)).isFile())continue;
    emit(path.join(root,name),'_shared/'+name);
  }
  // Preserve shared resource URLs with static byte-identical copies. Wrangler's
  // content-addressed upload deduplicates identical asset contents.
  for(const dir of ['audio','art','icons']){
    const from=path.join(root,dir);
    if(fs.existsSync(from))fs.cpSync(from,path.join(dest,'_shared',dir),{recursive:true});
  }
  const version=path.join(root,'preview-version.json');
  if(fs.existsSync(version))fs.copyFileSync(version,path.join(dest,'preview-version.json'));
  // Missing assets must not turn into the root HTML via Pages SPA fallback.
  if(!fs.existsSync(path.join(root,'404.html')))fs.writeFileSync(path.join(root,'404.html'),'<!doctype html><title>Not found</title>Not found');
  const staged=files(root);
  if(staged.length>20000||staged.some(f=>fs.statSync(f).size>25*1024*1024))throw Error('Cloudflare Free static asset limit exceeded');
  // Only API protection and the slash redirect require a Worker.
  fs.writeFileSync(path.join(root,'_routes.json'),JSON.stringify({version:1,include:['/api','/api/*','/starbell/_api','/starbell/_api/*','/starbell'],exclude:[]})+'\n');
  // The alias manifest must launch inside the alias, not the old Cat Bond game.
  const manifest=JSON.parse(fs.readFileSync(path.join(dest,'manifest.webmanifest'),'utf8'));
  if(manifest.start_url!==PREFIX||manifest.scope!==PREFIX)throw Error('Incorrect Starbell PWA scope');
  // Keep the legacy mapping as a defensive fallback; static routes bypass it.
  // No production Worker or D1 is included in this preview.
  const worker='const variants=new Set('+JSON.stringify([...generated].sort())+');\n'+
    'export default {async fetch(request,env){const u=new URL(request.url),p=u.pathname;'+
    'if(p==="/api"||p.startsWith("/api/")||p==="/starbell/_api"||p.startsWith("/starbell/_api/"))return Response.json({error:"Preview: production APIs disabled; use local saves."},{status:403});'+
    'if(p==="/starbell"){return new Response(null,{status:308,headers:{Location:"/starbell/"+u.search,"Cache-Control":"no-store"}})}'+
    'if(!p.startsWith("/starbell/"))return env.ASSETS.fetch(request);'+
    'if(request.method!=="GET"&&request.method!=="HEAD")return new Response("Method not allowed",{status:405,headers:{Allow:"GET, HEAD"}});'+
    'if(p==="/starbell/"||variants.has(p))return env.ASSETS.fetch(request);'+
    'if(p==="/starbell/preview-version.json")u.pathname="/preview-version.json";'+
    'else if(p.startsWith("/starbell/_shared/")){const rest=p.slice("/starbell/_shared/".length);if(!/^(audio|art|icons)\\//.test(rest))return new Response("Not found",{status:404});u.pathname="/"+rest;}'+
    'else u.pathname="/cat-bond/"+p.slice("/starbell/".length);'+
    'return env.ASSETS.fetch(new Request(u,request));}};\n';
  fs.writeFileSync(path.join(root,'_worker.js'),worker);
  if(fs.existsSync(version)){
    const manifest=JSON.parse(fs.readFileSync(version,'utf8'));
    manifest.contentSha256=previewRuntimeFingerprint(root);
    const metadata=JSON.stringify(manifest)+'\n';
    fs.writeFileSync(version,metadata);
    fs.writeFileSync(path.join(dest,'preview-version.json'),metadata);
  }
  return generated;
}
