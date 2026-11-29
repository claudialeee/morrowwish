// Build an official same-origin alias without copying the large binary artwork.
// Keep the original /cat-bond/ preview and its existing saves unchanged.
import fs from 'node:fs';
import path from 'node:path';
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
    if(!TEXT.test(file))continue;
    emit(file,path.relative(source,file).split(path.sep).join('/'));
  }
  for(const name of fs.readdirSync(root)){
    if(!SHARED.test(name)||!fs.statSync(path.join(root,name)).isFile())continue;
    emit(path.join(root,name),'_shared/'+name);
  }
  // The alias manifest must launch inside the alias, not the old Cat Bond game.
  const manifest=JSON.parse(fs.readFileSync(path.join(dest,'manifest.webmanifest'),'utf8'));
  if(manifest.start_url!==PREFIX||manifest.scope!==PREFIX)throw Error('Incorrect Starbell PWA scope');
  // Serve text variants directly and map binary art/audio to the original staged files.
  // No production Worker or D1 is included in this preview.
  const worker='const variants=new Set('+JSON.stringify(generated)+');\n'+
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
  return generated;
}
