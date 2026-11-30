// Immutable media aliases generated from exact staged bytes, never source paths or timestamps.
// Stable URLs remain for standalone/portal exports and older open browser tabs.
// No Worker, R2, database, or additional production deployment is required.
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';

const mediaExt=/\.(?:webp|png|jpe?g|avif|gif|svg|ogg|mp3|wav|woff2)$/i;
const roots=['cat-bond/assets','pawsibly-innocent'];
const shared=['art/cat-bond-home.webp','art/cat-bond-cozy.webp','art/cat-bond-editorial.webp','art/cat-bond-scene.svg','art/pawsibly-editorial.webp','art/pawsibly-hatted-muted.avif','art/pawsibly-scene.svg','audio/cat-happy-clappy.ogg','icons/cat-bond.svg','icons/pawsibly-innocent.svg'];
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
function walk(root,rel,files){
 const dir=path.join(root,rel);
 if(!fs.existsSync(dir))return;
 for(const entry of fs.readdirSync(dir,{withFileTypes:true}).sort((a,b)=>a.name.localeCompare(b.name))){
  const name=rel+'/'+entry.name;
  if(entry.isDirectory())walk(root,name,files);
  else if(entry.isFile()&&mediaExt.test(name))files.push(name);
 }
}
function runtime(aliases){
 // No network manifest lookup; mapping is part of the atomic HTML release.
 const json=JSON.stringify(aliases).replace(/</g,'\\u003c');
 return '<script data-mw-media-index="v1">(function(){const map='+json+';'+
 'function resolve(raw){try{const url=new URL(raw,location.href);return url.origin===location.origin&&Object.hasOwn(map,url.pathname)?map[url.pathname]:raw;}catch{return raw;}}'+
 'function image(el,raw){const alias=resolve(raw);if(alias===raw){el.src=raw;return;}const cleanup=()=>{el.removeEventListener("error",retry,true);el.removeEventListener("load",cleanup);};const retry=e=>{cleanup();e.stopImmediatePropagation();el.src=raw;};el.addEventListener("error",retry,true);el.addEventListener("load",cleanup,{once:true});el.src=alias;}'+
 'document.addEventListener("error",e=>{const el=e.target,original=el.getAttribute?.("data-mw-media-original");if(!original)return;el.removeAttribute("data-mw-media-original");e.stopImmediatePropagation();el.src=original;if(el.tagName==="AUDIO")el.load();},true);'+
 'window.MWMedia=Object.freeze({resolve,image});})();</script>';
}
function rewriteEntry(html,entry,aliases){
 if(!/<head(?:\s[^>]*)?>/i.test(html)||html.includes('data-mw-media-index='))throw Error('Unexpected media entry: '+entry);
 const resolve=raw=>{
  try{const u=new URL(raw,'https://local.invalid/'+entry);return u.origin==='https://local.invalid'?aliases[u.pathname]:undefined;}catch{return undefined;}
 };
 html=html.replace(/<script\b[^>]*>[\s\S]*?<\/script\s*>|<style\b[^>]*>[\s\S]*?<\/style\s*>|<(?:img|audio|link)\b[^>]*>/gi,tag=>{
  if(/^<(?:script|style)\b/i.test(tag))return tag;
  const isLink=/^<link\b/i.test(tag);
  if(isLink&&!/\brel=["']preload["']/i.test(tag))return tag;
  const attr=isLink?'href':'src';
  const re=new RegExp('\\b'+attr+'=(["\\x27])([^"\\x27]+)\\1','i');
  const match=tag.match(re);
  if(!match)return tag;
  const alias=resolve(match[2]);
  if(!alias)return tag;
  // Preloads must match the eventual request; elements retain their original
  // URL as fallback if a prior release is still open after a Pages switch.
  const next=tag.replace(re,attr+'='+match[1]+alias+match[1]);
  return isLink?next:next.replace(/\s*\/?>$/,end=>' data-mw-media-original='+match[1]+match[2]+match[1]+end);
 });
 // Keep the charset in the first 1024 bytes, ahead of the generated map.
 const charset=/<meta\s+charset=["'][^"']+["']\s*\/?>/i;
 if(charset.test(html))return html.replace(charset,tag=>tag+runtime(aliases));
 return html.replace(/<head(?:\s[^>]*)?>/i,head=>head+runtime(aliases));
}
export function stageCatMedia(root){
 const files=[];
 for(const rel of roots)walk(root,rel,files);
 for(const rel of shared)if(fs.existsSync(path.join(root,rel)))files.push(rel);
 const aliases={};
 for(const rel of [...new Set(files)].sort()){
  const src=path.join(root,rel),bytes=fs.readFileSync(src),name=path.basename(rel);
  if(!/^[A-Za-z0-9._-]+$/.test(name))throw Error('Unsafe media filename: '+rel);
  const url='/_media/'+hash(bytes)+'/'+name,dest=path.join(root,url.slice(1));
  fs.mkdirSync(path.dirname(dest),{recursive:true});
  if(fs.existsSync(dest)){
   if(!fs.readFileSync(dest).equals(bytes))throw Error('Immutable media collision: '+url);
  }else{
   try{fs.linkSync(src,dest);}catch{fs.copyFileSync(src,dest);}
  }
  aliases['/'+rel]=url;
 }
 for(const entry of ['index.html','cat-bond/index.html','pawsibly-innocent/index.html']){
  const file=path.join(root,entry);
  if(!fs.existsSync(file))continue;
  const selected=Object.fromEntries(Object.entries(aliases).filter(([key])=>entry==='index.html'?/^\/(?:art|icons)\//.test(key):key.startsWith('/'+entry.split('/')[0]+'/')||!key.startsWith('/cat-bond/')));
  fs.writeFileSync(file,rewriteEntry(fs.readFileSync(file,'utf8'),entry,selected));
 }
 fs.mkdirSync(path.join(root,'_media'),{recursive:true});
 fs.writeFileSync(path.join(root,'_media','manifest.json'),JSON.stringify(aliases)+'\n');
 fs.appendFileSync(path.join(root,'_headers'),'\n/_media/*\n  ! Cache-Control\n  Cache-Control: public, max-age=31536000, immutable\n/_media/manifest.json\n  ! Cache-Control\n  Cache-Control: no-store\n');
 console.log('Generated '+Object.keys(aliases).length+' content-addressed media aliases; stable routes retained');
 return aliases;
}
