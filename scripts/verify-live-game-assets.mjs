// Read-only verification of the current production composite. No full build, browser or database.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';
import {equalPublishedAsset} from './release-asset-integrity.mjs';
const hosts=['https://morrowwish.pages.dev','https://morrowwish.vercel.app'];
const hash=b=>createHash('sha256').update(b).digest('hex');
const root=fs.mkdtempSync(path.join(os.tmpdir(),'mw-live-verify-'));
const git=(...a)=>execFileSync('git',a,{maxBuffer:32*1024*1024});
const shaOK=s=>/^[a-f0-9]{40}$/.test(s||'');
function ensure(s){assert.ok(shaOK(s));git('fetch','--no-tags','--depth=1','--filter=blob:none','origin',s);}
function file(s,p){return git('show',s+':'+p);}
async function get(host,route){
 const u=host+route+'?qa=asset-'+Date.now();
 const response=await fetch(u,{redirect:'follow',signal:AbortSignal.timeout(15000),headers:{'cache-control':'no-cache','accept-encoding':'identity'}});
 return {status:response.status,url:response.url,body:Buffer.from(await response.arrayBuffer()),cache:response.headers.get('cf-cache-status'),type:response.headers.get('content-type')};
}
try{
 const states=await Promise.all(hosts.map(h=>get(h,'/release-version.json')));
 for(const r of states)assert.equal(r.status,200);
 const state=JSON.parse(states[0].body);
 assert.deepEqual(JSON.parse(states[1].body),state,'Production alias manifests differ');
 console.log('Live manifest',JSON.stringify(state));
 const sources=new Set([state.sha,...Object.values(state.gameShas||{})]);
 for(const s of sources)ensure(s);
 const home=file(state.sha,'public/index.html');
 const slugs=[...new Set([...home.toString().matchAll(/data-id=["']([a-z0-9-]+)["']/g)].map(m=>m[1]))];
 function write(rel,data){const p=path.join(root,rel);fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,data);}
 write('public/index.html',home);
 write('scripts/discovery.mjs',file(state.sha,'scripts/discovery.mjs'));
 for(const slug of slugs){
  if(!home.toString().includes('href="/'+slug+'/"')&&!home.toString().includes("href='/"+slug+"/'"))continue;
  write('public/'+slug+'/index.html',file(state.gameShas?.[slug]||state.sha,'public/'+slug+'/index.html'));
 }
 fs.cpSync(path.join(root,'public'),path.join(root,'built'),{recursive:true});
 const cwd=process.cwd();process.chdir(root);
 try{const {generateDiscovery}=await import(pathToFileURL(path.join(root,'scripts/discovery.mjs')));generateDiscovery(path.join(root,'built'));}finally{process.chdir(cwd);}
 let failures=0;
 // Verify the same static site files as the normal release gate without
 // rebuilding large game assets or writing to the production collector.
 for(const rel of ['index.html','hub.css','zh-site.js','telemetry.js','studio-insights/index.html']){
  const expected=rel==='index.html'?fs.readFileSync(path.join(root,'built',rel)):file(state.sha,'public/'+rel);
  for(const host of hosts){
   const r=await get(host,'/'+rel);
   const match=r.status===200&&equalPublishedAsset(expected,r.body,rel);
   console.log(JSON.stringify({site:rel,host,status:r.status,match,edgeBeaconNormalized:match&&!r.body.equals(expected)}));
   if(!match)failures++;
  }
 }
 for(const game of ['cat-bond','pawsibly-innocent']){
  const sha=state.gameShas[game];
  const files=game==='cat-bond'?['index.html','js/ui.js','js/game.js','js/battle.js','css/style.css']:['index.html','game.js','single-screen.css'];
  for(const rel of files){
   const raw=file(sha,'public/'+game+'/'+rel);
   const expected=rel==='index.html'?fs.readFileSync(path.join(root,'built',game,rel)):raw;
   for(const host of hosts){
    for(const route of rel==='index.html'?['/'+game+'/','/'+game+'/index.html']:['/'+game+'/'+rel]){
     const r=await get(host,route);
     const match=r.status===200&&equalPublishedAsset(expected,r.body,rel);
     console.log(JSON.stringify({route,host,status:r.status,final:r.url,cache:r.cache,type:r.type,expected:hash(expected),actual:hash(r.body),raw:hash(raw),match,edgeBeaconNormalized:match&&!r.body.equals(expected),size:r.body.length}));
     if(!match){
      failures++;
      let i=0;while(i<Math.min(expected.length,r.body.length)&&expected[i]===r.body[i])i++;
      // Print sizes and offset only, never an analytics token or entire HTML.
      console.log('first differing bytes',i,'expected length',expected.length,'actual length',r.body.length);
     }
    }
   }
  }
 }
 assert.equal(failures,0,'Live assets differ from exact independently staged sources');
 console.log('PRODUCTION SITE AND GAME ASSETS VERIFIED on both aliases');
}finally{fs.rmSync(root,{recursive:true,force:true});}
