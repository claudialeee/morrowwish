// Stage VIP Starbell from its own copy (src/vip-starbell/game): every code and text file is VIP-owned,
// so no public edit can reach it. Large media that the copy has not changed are read from immutable
// blobs of the seeded commit and checked by sha256. Public Starbell is staged elsewhere and untouched.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync,spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {VIP_STORE_PATTERN} from './stage-starbell-production.mjs';
import {stageVipGames} from './stage-vip-games.mjs';

const root=new URL('../src/vip-starbell/',import.meta.url).pathname;
const files=dir=>fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?files(path.join(dir,e.name)):[path.join(dir,e.name)]);
const sha256=bytes=>createHash('sha256').update(bytes).digest('hex');
const safeRel=rel=>/^[A-Za-z0-9._-]+(\/[A-Za-z0-9._-]+)*$/.test(rel)&&!/(^|\/)\.\.?(\/|$)/.test(rel);

function readMedia(gitDir,media){
  const sha=media.source;
  if(!/^[0-9a-f]{40}$/.test(sha??''))throw Error('VIP Starbell media source must be a commit SHA');
  const git=(args,opts={})=>execFileSync('git',['-C',gitDir,...args],{maxBuffer:1<<30,...opts});
  if(spawnSync('git',['-C',gitDir,'cat-file','-e',sha+'^{commit}'],{stdio:'ignore'}).status!==0)
    git(['fetch','--no-tags','--depth=1','origin',sha],{stdio:'inherit'});
  const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'vip-starbell-media-'));
  try{
    const sources=[...new Set(Object.values(media.files).map(f=>f.git))];
    for(const p of sources)if(!/^public\/(?:cat-bond|audio|art|icons)\//.test(p)||!safeRel(p))throw Error('Unexpected VIP Starbell media source: '+p);
    const archive=path.join(tmp,'media.tar');
    git(['archive','--format=tar','--output='+archive,sha,...['public/cat-bond','public/audio','public/art','public/icons'].filter(d=>sources.some(p=>p.startsWith(d+'/')))]);
    execFileSync('tar',['-xf',archive,'-C',tmp]);
    return {tmp,read:p=>fs.readFileSync(path.join(tmp,p))};
  }catch(error){fs.rmSync(tmp,{recursive:true,force:true});throw error;}
}

export async function stageStarbellVip(out,store,options={}){
  if(!VIP_STORE_PATTERN.test(store??''))throw Error('VIP store must be a random vipstore/<32 hex> directory: '+store);
  const src=options.root??root,game=path.join(src,'game');
  const media=JSON.parse(fs.readFileSync(path.join(src,'media.json'),'utf8'));
  const dest=path.join(out,store);
  fs.rmSync(dest,{recursive:true,force:true});
  fs.cpSync(game,dest,{recursive:true});
  const own=new Set(files(game).map(f=>path.relative(game,f).split(path.sep).join('/')));
  const pending=Object.entries(media.files).filter(([rel])=>!own.has(rel));
  for(const [rel] of pending)if(!safeRel(rel))throw Error('Unexpected VIP Starbell media path: '+rel);
  if(pending.length){
    const blobs=readMedia(options.gitDir??process.cwd(),media);
    try{
      for(const [rel,entry] of pending){
        const bytes=blobs.read(entry.git);
        if(bytes.length!==entry.bytes||sha256(bytes)!==entry.sha256)throw Error('VIP Starbell media changed: '+rel);
        fs.mkdirSync(path.dirname(path.join(dest,rel)),{recursive:true});fs.writeFileSync(path.join(dest,rel),bytes);
      }
    }finally{fs.rmSync(blobs.tmp,{recursive:true,force:true});}
  }
  validateVipStage(dest);
  console.log('VIP Starbell staged from its own copy:',own.size,'files +',pending.length,'media blobs of',media.source.slice(0,12));
  // The other isolated VIP games share this store; fixture runs (options.root) stage Starbell only.
  if(!options.root)stageVipGames(out,store);
}

export function validateVipStage(dest){
  const entry=fs.readFileSync(path.join(dest,'index.html'),'utf8');
  if(!entry.includes('<body'))throw Error('VIP Starbell entry page is missing');
  if(!entry.includes('starbell-preview-session'))throw Error('VIP Starbell analytics collector is missing');
  const release=JSON.parse(fs.readFileSync(path.join(dest,'release-version.json'),'utf8'));
  if(release.storage!=='local-only'||release.productionApis!==false)throw Error('VIP Starbell must keep local-only storage and no production APIs');
  const version=JSON.parse(fs.readFileSync(path.join(dest,'vip-version.json'),'utf8'));
  if(version.slug!=='starbell'||!/^[0-9a-f]{40}$/.test(version.seededFrom??''))throw Error('VIP Starbell version record is invalid');
  if(JSON.parse(fs.readFileSync(path.join(dest,'manifest.webmanifest'),'utf8')).scope!=='/starbell/')throw Error('VIP Starbell manifest scope changed');
  if(!fs.statSync(path.join(dest,'assets','combat','ritual-luna-casting.webp')).size)throw Error('VIP Starbell combat art is missing');
}
