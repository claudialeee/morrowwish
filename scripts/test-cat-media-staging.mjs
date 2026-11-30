import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import vm from 'node:vm';
import {createHash} from 'node:crypto';
import {stageCatMedia} from './stage-cat-media.mjs';
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'mw-cat-media-'));
const put=(root,rel,data)=>{const p=path.join(root,rel);fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,data);};
function make(name,image){
 const root=path.join(dir,name);
 put(root,'cat-bond/assets/mobile-portrait/duo/fire-water-tier-1.webp',image);
 put(root,'cat-bond/assets/yard-storybook.svg','yard');
 put(root,'audio/cat-happy-clappy.ogg','recording');
 put(root,'art/cat-bond-home.webp','cover');
 put(root,'index.html','<html><head><meta charset="UTF-8"></head><body><img src="/art/cat-bond-home.webp"></body></html>');
 put(root,'cat-bond/index.html','<html><head><meta charset="UTF-8"><link rel="preload" as="image" href="assets/yard-storybook.svg?v=2"></head><body><img src="assets/yard-storybook.svg?v=2"></body></html>');
 put(root,'pawsibly-innocent/index.html','<html><head><link rel="preload" as="audio" href="/audio/cat-happy-clappy.ogg"></head><body><audio src="/audio/cat-happy-clappy.ogg"></audio></body></html>');
 return {root,map:stageCatMedia(root)};
}
try{
 const a=make('old','art1'),b=make('new','art2');
 const key='/cat-bond/assets/mobile-portrait/duo/fire-water-tier-1.webp',yard='/cat-bond/assets/yard-storybook.svg',audio='/audio/cat-happy-clappy.ogg';
 assert.notEqual(a.map[key],b.map[key]);
 assert.equal(a.map[yard],b.map[yard]);assert.equal(a.map[audio],b.map[audio]);
 for(const item of [a,b])for(const [rel,url] of Object.entries(item.map)){
  const bytes=fs.readFileSync(path.join(item.root,rel.slice(1)));
  assert.ok(url.startsWith('/_media/'+createHash('sha256').update(bytes).digest('hex')+'/'));
  assert.ok(bytes.equals(fs.readFileSync(path.join(item.root,url.slice(1)))));
 }
 const cat=fs.readFileSync(path.join(a.root,'cat-bond/index.html'),'utf8'),paw=fs.readFileSync(path.join(a.root,'pawsibly-innocent/index.html'),'utf8');
 assert.ok(cat.includes('href="'+a.map[yard]+'"')&&cat.includes('src="'+a.map[yard]+'"')&&cat.includes('data-mw-media-original="assets/yard-storybook.svg?v=2"'));
 assert.ok(paw.includes('href="'+a.map[audio]+'"')&&paw.includes('src="'+a.map[audio]+'"'));
 const home=fs.readFileSync(path.join(a.root,'index.html'),'utf8');
 assert.ok(home.includes('src="'+a.map['/art/cat-bond-home.webp']+'"'));
 assert.ok(cat.indexOf('charset=')<cat.indexOf('data-mw-media-index='));
 const headers=fs.readFileSync(path.join(a.root,'_headers'),'utf8');assert.match(headers,/_media\/\*[\s\S]*max-age=31536000, immutable/);assert.match(headers,/_media\/manifest.json[\s\S]*no-store/);
 const script=cat.match(/<script data-mw-media-index="v1">([\s\S]*?)<\/script>/)[1],window={},handlers={};
 vm.runInNewContext(script,{window,URL,location:{href:'https://example.com/cat-bond/',origin:'https://example.com'},document:{addEventListener:(type,fn)=>{handlers[type]=fn}}});
 assert.equal(window.MWMedia.resolve('assets/mobile-portrait/duo/fire-water-tier-1.webp?v=old'),a.map[key]);
 assert.equal(window.MWMedia.resolve('https://example.net/cat-bond/assets/yard-storybook.svg'),'https://example.net/cat-bond/assets/yard-storybook.svg');
 const listeners={},img={src:'',addEventListener:(type,fn)=>{listeners[type]=fn},removeEventListener:type=>{delete listeners[type]}};
 window.MWMedia.image(img,'assets/yard-storybook.svg?v=old');
 assert.equal(img.src,a.map[yard]);let stopped=false;listeners.error({stopImmediatePropagation(){stopped=true;}});
 assert.ok(stopped);assert.equal(img.src,'assets/yard-storybook.svg?v=old');
 let loaded=false;const el={tagName:'AUDIO',getAttribute:()=>audio,removeAttribute:()=>{},load:()=>{loaded=true;}};
 handlers.error({target:el,stopImmediatePropagation(){}});
 assert.equal(el.src,audio);assert.ok(loaded);
 console.log('PASS: exact content hashes, unchanged media reuse, HTML preloads, legacy URL and old-page fallback; zero production traffic');
}finally{fs.rmSync(dir,{recursive:true,force:true});}
