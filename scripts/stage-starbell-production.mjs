// Stage only the accepted Starbell runtime into the existing atomic production build.
// The pin is independent of Cat Bond and of the mutable preview aliases.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {execFileSync,spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';

export async function stageStarbellProduction(out){
  const pin=JSON.parse(fs.readFileSync(new URL('./starbell-production-pin.json',import.meta.url),'utf8'));
  assert.match(pin.sha,/^[0-9a-f]{40}$/);
  assert.ok(Number.isSafeInteger(pin.previewRun));
  const git=(args,opts={})=>execFileSync('git',args,{encoding:'utf8',...opts});
  if(spawnSync('git',['cat-file','-e',pin.sha+'^{commit}'],{stdio:'ignore'}).status!==0)
    git(['fetch','--no-tags','--depth=1','origin',pin.sha],{stdio:'inherit'});
  assert.equal(git(['rev-parse',pin.sha+'^{commit}']).trim(),pin.sha);
  const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'starbell-production-'));
  try{
    const shared=git(['ls-tree','--name-only',pin.sha+':public']).trim().split('\n').filter(n=>/^[a-z0-9_.-]+\.(?:js|css)$/i.test(n));
    const selected=['public/cat-bond','public/audio','public/art','public/icons',...shared.map(n=>'public/'+n),
      'scripts/build-starbell-official-path.mjs','scripts/import-cat-bond-windchime-music.mjs','scripts/check-cat-bond-audio-assets.mjs'];
    const archive=path.join(tmp,'source.tar');
    git(['archive','--format=tar','--output='+archive,pin.sha,...selected],{stdio:'inherit'});
    execFileSync('tar',['-xf',archive,'-C',tmp],{stdio:'inherit'});
    fs.rmSync(archive);
    // Same soundtrack preparation and integrity checks as the accepted preview.
    for(const script of ['import-cat-bond-windchime-music.mjs','check-cat-bond-audio-assets.mjs'])
      execFileSync(process.execPath,[path.join(tmp,'scripts',script)],{cwd:tmp,stdio:'inherit'});
    const staged=path.join(tmp,'public'),index=path.join(staged,'cat-bond','index.html');
    let html=fs.readFileSync(index,'utf8');
    assert.match(html,/<body(?:\s|>)/i);
    html=html.replace(/<body([^>]*)>/i,'<body$1 data-source-sha="'+pin.sha+'" data-release-environment="production">');
    fs.writeFileSync(index,html);
    const {buildOfficialPath}=await import(pathToFileURL(path.join(tmp,'scripts','build-starbell-official-path.mjs')).href);
    buildOfficialPath(staged);
    // The isolated builder creates a preview Worker in its scratch root.
    // Copy ONLY the official-path static tree, never that Worker or its routes.
    const dest=path.join(out,'starbell');
    fs.rmSync(dest,{recursive:true,force:true});
    fs.cpSync(path.join(staged,'starbell'),dest,{recursive:true});
    const version={sha:pin.sha,environment:'production',releaseType:'public-playtest',storage:'local-only',
      productionApis:false,fullReleaseAccepted:false,telemetryGameId:'starbell-preview',
      verifiedPreviewRun:pin.previewRun, latestEquivalentSource:pin.latestEquivalentSource, latestAcceptanceRun:pin.latestAcceptanceRun};
    const metadata=JSON.stringify(version)+'\n';
    for(const name of ['release-version.json','preview-version.json'])fs.writeFileSync(path.join(dest,name),metadata);
    const entry=fs.readFileSync(path.join(dest,'index.html'),'utf8');
    assert.ok(entry.includes('data-source-sha="'+pin.sha+'"')&&entry.includes('data-release-environment="production"'));
    assert.ok(entry.includes('starbell-preview-session'),'Missing existing analytics collector');
    assert.ok(fs.statSync(path.join(dest,'assets','combat','ritual-luna-casting.webp')).size>0);
    assert.equal(JSON.parse(fs.readFileSync(path.join(dest,'manifest.webmanifest'),'utf8')).scope,'/starbell/');
    console.log('Pinned Starbell production playtest staged:',pin.sha);
  }finally{fs.rmSync(tmp,{recursive:true,force:true});}
}

export function assertPagesAssetBudget(root){
  let count=0;
  function walk(dir){
    for(const entry of fs.readdirSync(dir,{withFileTypes:true})){
      const file=path.join(dir,entry.name);
      if(entry.isDirectory())walk(file);
      else if(entry.isFile()){
        count++;
        if(fs.statSync(file).size>25*1024*1024)throw Error('Pages file size limit: '+file);
      }else throw Error('Unexpected non-regular Pages asset: '+file);
    }
  }
  walk(root);
  if(count>20000)throw Error('Pages free static asset count limit: '+count);
  console.log('Production static assets within Pages limits:',count);
}
