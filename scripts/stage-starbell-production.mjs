// Stage only the accepted Starbell runtime into the existing atomic production build.
// The pin is independent of Cat Bond and of the mutable preview aliases.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {execFileSync,spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {createHash,randomBytes} from 'node:crypto';


// Cache only the exact accepted static bundle, never the preview Worker,
// credentials, external data, mutable saves, or source history.
function stagedFingerprint(root){
  const hash=createHash('sha256');
  function walk(dir){
    for(const entry of fs.readdirSync(dir,{withFileTypes:true}).sort((a,b)=>a.name<b.name?-1:a.name>b.name?1:0)){
      const file=path.join(dir,entry.name);
      if(entry.isDirectory())walk(file);
      else if(entry.isFile()){
        const bytes=fs.readFileSync(file);
        hash.update(path.relative(root,file).split(path.sep).join('/')+'\0'+bytes.length+'\0');
        hash.update(bytes);
      }else throw Error('Unexpected cached asset: '+file);
    }
  }
  walk(root);return hash.digest('hex');
}
function validateStage(dest,pin){
  const entry=fs.readFileSync(path.join(dest,'index.html'),'utf8');
  assert.ok(entry.includes('data-source-sha="'+pin.sha+'"')&&entry.includes('data-release-environment="production"'));
  assert.ok(entry.includes('starbell-preview-session'),'Missing existing analytics collector');
  assert.ok(entry.includes('/starbell/_shared/telemetry.js?v='+pin.sha),'Telemetry URL must be unique to the accepted source version');
  assert.ok(fs.statSync(path.join(dest,'assets','combat','ritual-luna-casting.webp')).size>0);
  assert.equal(JSON.parse(fs.readFileSync(path.join(dest,'manifest.webmanifest'),'utf8')).scope,'/starbell/');
  const version=JSON.parse(fs.readFileSync(path.join(dest,'release-version.json'),'utf8'));
  assert.equal(version.sha,pin.sha);assert.equal(version.verifiedPreviewRun,pin.previewRun);
  assert.equal(version.latestEquivalentSource,pin.latestEquivalentSource);assert.equal(version.latestAcceptanceRun,pin.latestAcceptanceRun);
  assert.equal(version.storage,'local-only');assert.equal(version.productionApis,false);
  assert.equal(fs.readFileSync(path.join(dest,'release-version.json'),'utf8'),fs.readFileSync(path.join(dest,'preview-version.json'),'utf8'));
}
export async function stageStarbellProduction(out,options={}){
  const pin=options.pin??JSON.parse(fs.readFileSync(new URL('./starbell-production-pin.json',import.meta.url),'utf8'));
  assert.match(pin.sha,/^[0-9a-f]{40}$/);
  // An exact accepted source can go straight to production without publishing a preview.
  assert.ok(pin.previewRun===null||Number.isSafeInteger(pin.previewRun));
  assert.equal(pin.latestEquivalentSource,pin.sha);
  assert.ok(Number.isSafeInteger(pin.latestAcceptanceRun));
  const dest=options.dest??path.join(out,'starbell'),cache=options.dest?null:process.env.MW_STARBELL_STAGE_CACHE;
  const key=createHash('sha256').update(JSON.stringify(pin)).update(fs.readFileSync(new URL(import.meta.url))).digest('hex');
  if(cache){
    try{
      const proof=JSON.parse(fs.readFileSync(path.join(cache,'proof.json'),'utf8'));
      const bundle=path.join(cache,'bundle');
      assert.equal(proof.key,key);
      assert.equal(proof.sha256,stagedFingerprint(bundle));
      validateStage(bundle,pin);
      fs.rmSync(dest,{recursive:true,force:true});
      fs.cpSync(bundle,dest,{recursive:true});
      console.log('Reused verified immutable Starbell bundle:',pin.sha);return;
    }catch(error){console.log('Starbell cache miss or invalid; rebuild exact source:',error.message);}
  }
  // A cache miss must have the same tools as the accepted preview build.
  // Retry packaging independently of already-passed public browser acceptance.
  for(const tool of ['ffmpeg','ffprobe'])
    if(spawnSync(tool,['-version'],{stdio:'ignore'}).status!==0)
      throw Error('Missing Starbell production build prerequisite: '+tool);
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
    // An old fixed query string let a newly loaded production page reuse old
    // browser-cached telemetry. Version by the exact accepted source SHA.
    assert.match(html,/src=["']\/telemetry\.js(?:\?[^"']*)?["']/);
    html=html.replace(/(src=["']\/telemetry\.js)(?:\?[^"']*)?(["'])/g,(_m,base,quote)=>base+'?v='+pin.sha+quote);
    fs.writeFileSync(index,html);
    const {buildOfficialPath}=await import(pathToFileURL(path.join(tmp,'scripts','build-starbell-official-path.mjs')).href);
    buildOfficialPath(staged);
    // The isolated builder creates a preview Worker in its scratch root.
    // Copy ONLY the official-path static tree, never that Worker or its routes.
    fs.rmSync(dest,{recursive:true,force:true});
    fs.cpSync(path.join(staged,'starbell'),dest,{recursive:true});
    const version={sha:pin.sha,environment:'production',releaseType:'public-playtest',storage:'local-only',
      productionApis:false,fullReleaseAccepted:false,telemetryGameId:'starbell-preview',
      verifiedPreviewRun:pin.previewRun, latestEquivalentSource:pin.latestEquivalentSource, latestAcceptanceRun:pin.latestAcceptanceRun};
    const metadata=JSON.stringify(version)+'\n';
    for(const name of ['release-version.json','preview-version.json'])fs.writeFileSync(path.join(dest,name),metadata);
    validateStage(dest,pin);
    if(cache){
      fs.rmSync(cache,{recursive:true,force:true});fs.mkdirSync(cache,{recursive:true});
      fs.cpSync(dest,path.join(cache,'bundle'),{recursive:true});
      fs.writeFileSync(path.join(cache,'proof.json'),JSON.stringify({key,sha256:stagedFingerprint(dest)})+'\n');
    }
    console.log('Pinned Starbell production playtest staged:',pin.sha);
  }finally{fs.rmSync(tmp,{recursive:true,force:true});}
}

// Independent VIP source pin. When both versions use the same accepted commit,
// reuse the verified public build bytes instead of rebuilding the game twice.
// The bundle goes to a random top-level store named only in _worker.js, never
// under vip/: Pages decodes /%76ip/ to /vip/ after the literal /vip/* route check.
export const VIP_STORE_PATTERN=/^vipstore\/[0-9a-f]{32}$/;
export const newVipStore=()=>'vipstore/'+randomBytes(16).toString('hex');
// Pages matches these against the raw path but serves the decoded one. /v*, /V*, /%*
// and //* send every spelling that could decode to /vip or /vipstore to the Worker.
export const workerRouteIncludes=['/api/*','/go/*','/starbell','/starbell/_api','/starbell/_api/*','/v*','/V*','/%*','//*','/casefiles','/casefiles/*','/casefiles10','/casefiles10/*','/casefiles12','/casefiles12/*'];
export const routeInvokesWorker=raw=>workerRouteIncludes.some(r=>r.endsWith('*')?raw.startsWith(r.slice(0,-1)):raw===r);
export async function stageStarbellVip(out,store,options={}){
  if(!VIP_STORE_PATTERN.test(store??''))throw Error('VIP store must be a random vipstore/<32 hex> directory: '+store);
  const pin=options.pin??JSON.parse(fs.readFileSync(new URL('./starbell-vip-pin.json',import.meta.url),'utf8'));
  const publicPin=options.publicPin??JSON.parse(fs.readFileSync(new URL('./starbell-production-pin.json',import.meta.url),'utf8'));
  const dest=path.join(out,store);
  if(JSON.stringify(pin)===JSON.stringify(publicPin)){
    validateStage(path.join(out,'starbell'),pin);
    fs.rmSync(dest,{recursive:true,force:true});
    fs.cpSync(path.join(out,'starbell'),dest,{recursive:true});
  }else await stageStarbellProduction(out,{pin,dest});
  validateStage(dest,pin);
}
// Fail the build if VIP files sit under the decodable vip/ namespace, or if any
// static file other than the Worker names the store.
export function assertVipStaticIsolation(out,store){
  const files=dir=>fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?files(path.join(dir,e.name)):[path.join(dir,e.name)]);
  const vipFiles=fs.existsSync(path.join(out,'vip'))?files(path.join(out,'vip')).map(f=>path.relative(out,f).split(path.sep).join('/')):[];
  const extra=vipFiles.filter(f=>f!=='vip/index.html');
  const workerOnly=fs.readdirSync(out).filter(n=>/^[vV%]/.test(n)&&n!=='vip'&&n!=='vipstore');
  if(workerOnly.length)throw Error('Static entries under the Worker-owned /v* or /%* routes would bypass the CDN: '+workerOnly.join(', '));
  if(extra.length)throw Error('Only the public login page may be in the static VIP namespace: '+extra.slice(0,3).join(', '));
  const storeFiles=files(path.join(out,'vipstore')).map(f=>path.relative(out,f).split(path.sep).join('/'));
  if(storeFiles.some(f=>!f.startsWith(store+'/')))throw Error('Only the current VIP store may be in vipstore/');
  const name=Buffer.from(store.slice('vipstore/'.length));
  for(const file of files(out)){
    const rel=path.relative(out,file).split(path.sep).join('/');
    if(rel.startsWith(store+'/')||rel==='_worker.js')continue;
    if(/\.(?:html?|js|mjs|css|json|webmanifest|xml|txt|svg|map)$|(?:^|\/)_(?:headers|redirects|routes\.json)$/i.test(file)&&fs.readFileSync(file).includes(name))
      throw Error('A static file outside _worker.js names the VIP store name: '+path.relative(out,file));
  }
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
