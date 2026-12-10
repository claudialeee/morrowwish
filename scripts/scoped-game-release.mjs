// Independent game releases on the existing atomic Cloudflare Pages project.
// A live manifest pins the site and each game separately; never use an untested
// sibling from main, and never deploy an incomplete Pages directory.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {execFileSync,spawnSync} from 'node:child_process';
import {equalPublishedAsset} from './release-asset-integrity.mjs';
import {dashboardInput,selectTarget,sitePresentationPush} from './release-scope-policy.mjs';
import {homepageGameSlugs,catalogRetirement} from './game-catalog.mjs';
const games=['cat-bond','pawsibly-innocent'];
const siteInputs=['public','src','promotion/social-metrics-snapshot.json','scripts/build-pages.mjs','scripts/stage-cat-media.mjs','scripts/stage-starbell-production.mjs','scripts/starbell-production-pin.json','scripts/discovery.mjs','scripts/render-social-cards.mjs','scripts/fetch-cat-music.sh','cloudflare-pages/wrangler.jsonc','package.json','package-lock.json'];
const isSitePath=p=>!games.some(g=>p.startsWith('public/'+g+'/'));
const origin='https://morrowwish.pages.dev',proxy='https://morrowwish.vercel.app';
const shaOK=s=>typeof s==='string'&&/^[0-9a-f]{40}$/.test(s);
const candidate=process.env.GITHUB_SHA;
const run=(cmd,args,opts={})=>execFileSync(cmd,args,{encoding:'utf8',maxBuffer:64*1024*1024,...opts});
const git=(...args)=>run('git',args).trim();
const wait=ms=>new Promise(r=>setTimeout(r,ms));
function ensureRef(sha){
  if(!shaOK(sha))throw Error('Invalid release SHA');
  if(spawnSync('git',['cat-file','-e',sha+'^{commit}']).status!==0)
    run('git',['fetch','--no-tags','--depth=1','origin',sha],{stdio:'inherit'});
  git('cat-file','-e',sha+'^{commit}');
}
function normalize(data){
  if(!shaOK(data.sha))throw Error('Live site has no verifiable source SHA; refusing publication');
  const gameShas={};
  for(const game of games){
    const s=data.gameShas?.[game]??data.sha;
    if(!shaOK(s))throw Error('Invalid live game SHA: '+game);
    gameShas[game]=s;
  }
  return {sha:data.sha,gameShas};
}
async function live(host=origin){
  let err;
  for(let i=0;i<6;i++){
    try{return normalize(JSON.parse(run('curl',['-fsSL','--max-time','20',host+'/release-version.json?scope='+Date.now()])));}
    catch(e){err=e;await wait(2000);}
  }
  throw err;
}
function emit(values){for(const [k,v] of Object.entries(values)){console.log(k+'='+v);if(process.env.GITHUB_OUTPUT)fs.appendFileSync(process.env.GITHUB_OUTPUT,k+'='+v+'\n');}}
function diff(a,b,dir){
  ensureRef(a);ensureRef(b);
  const s=spawnSync('git',['diff','--quiet',a,b,'--',dir]);
  if(s.status!==0&&s.status!==1)throw Error('git diff failed: '+dir);
  return s.status===1;
}
function restore(sha,dir,cwd=process.cwd()){
  ensureRef(sha);
  run('git',['restore','--source='+sha,'--staged','--worktree','--',dir],{cwd,stdio:'inherit'});
}
// Only the audited, literal media-header block is permitted to bypass analytics
// probes. Any arbitrary builder edit remains fail-closed.
const mediaHeaderBlock="// Stable artwork URLs can be replaced in-place. Keep a short browser TTL;\n// Cloudflare Pages deduplicates uploads by content and serves them at the edge.\n// Never mark these mutable filenames immutable.\nconst catMediaHeaders=['cat-bond','pawsibly-innocent'].flatMap(game=>\n  ['webp','png','jpg','jpeg','gif','avif','svg','ogg','mp3','wav','woff2'].map(ext=>\n    '/'+game+'/*.'+ext+'\\n  ! Cache-Control\\n  Cache-Control: public, max-age=300, must-revalidate'));\nfs.appendFileSync(headerPath,'\\n'+catMediaHeaders.join('\\n')+'\\n');\n";
function stripMediaHeaderBlock(source){
  // Allow only the exact known template and a bounded cache TTL edit.
  const marker='// Stable artwork URLs';
  if(!source.includes(marker))return source;
  const matches=source.match(/\/\/ Stable artwork URLs/g)||[];
  if(matches.length!==1)return null;
  const start=source.indexOf(marker);
  const end=source.indexOf('await generateSocialCards(out);',start);
  if(end<0)return null;
  const actual=source.slice(start,end);
  const ttl=actual.match(/max-age=(\d+), must-revalidate/);
  const normalized=actual.replace("['cat-bond','pawsibly-innocent','art','audio','icons']","['cat-bond','pawsibly-innocent']");
  if(!ttl||Number(ttl[1])>3600||normalized.replace('max-age='+ttl[1]+', must-revalidate','max-age=300, must-revalidate')!==mediaHeaderBlock)return null;
  return source.slice(0,start)+source.slice(end);
}
function staticHeadersOnly(before,after){
  if(before===after)return false;
  const a=stripMediaHeaderBlock(before),b=stripMediaHeaderBlock(after);
  return a!==null&&b!==null&&a===b;
}
async function plan(){
  if(!shaOK(candidate))throw Error('Missing candidate SHA');
  const requested=process.env.RELEASE_TARGET||'auto';
  let pushPaths=[];
  if(requested==='auto'&&process.env.GITHUB_EVENT_NAME==='push'&&process.env.GITHUB_EVENT_PATH){
    const event=JSON.parse(fs.readFileSync(process.env.GITHUB_EVENT_PATH,'utf8'));
    if(shaOK(event.before)&&!/^0+$/.test(event.before)){
      ensureRef(event.before);
      pushPaths=git('diff','--no-renames','--name-only',event.before,candidate).split('\n').filter(Boolean);
    }
  }
  let target=selectTarget(requested,process.env.GITHUB_EVENT_NAME,pushPaths,process.env.GENERATE_PROMOS==='true');
  if(!['auto','site','dashboard','both-games',...games].includes(target))throw Error('Unknown release target: '+target);
  const state=await live();
  ensureRef(state.sha);for(const game of games)ensureRef(state.gameShas[game]);
  const changed=git('diff','--name-only',state.sha,candidate,'--',...siteInputs).split('\n').filter(Boolean);
  if(requested==='auto'&&process.env.GITHUB_EVENT_NAME==='push'&&process.env.GENERATE_PROMOS!=='true'&&sitePresentationPush(pushPaths,changed.filter(isSitePath)))target='site';
  const removed=git('diff','--no-renames','--name-only','--diff-filter=D',state.sha,candidate,'--',...siteInputs).split('\n').filter(Boolean);
  const visible=homepageGameSlugs(git('show',candidate+':public/index.html'));
  const retirementOnly=target==='auto'&&process.env.GITHUB_EVENT_NAME==='push'&&catalogRetirement(changed.filter(isSitePath),visible,removed,process.env.GENERATE_PROMOS==='true')&&pushPaths.filter(p=>/^public\/|^src\//.test(p)).every(p=>changed.filter(isSitePath).includes(p));
  if(retirementOnly)target='site';
  console.log('Effective release target: '+(retirementOnly?'catalog-retirement':target));
  // A completed render callback or test-only edit must not deploy identical site bytes.
  const dashboardOnly=target==='dashboard';
  if(dashboardOnly){
    const allowed=dashboardInput;
    // The reviewed worker-only builder switch does not change production game assets.
    const safeBuilder=p=>p==='scripts/build-pages.mjs'&&git('rev-parse',candidate+':'+p)==='de5bf0fb7807adb307994719cc263b3e0ab2b924';
    // One narrow promotion of the already-verified analytics-only tracker delta.
    const safeTrackerPin=p=>{
      if(p!=='scripts/starbell-production-pin.json')return false;
      const before=JSON.parse(git('show',state.sha+':'+p)),after=JSON.parse(git('show',candidate+':'+p));
      return before.sha==='8524f33595cd9fc13572696a9876bb4a1126626b'&&after.sha==='acefe30839ff24151111d939a448a9a816704690'&&after.previewRun===46319414479&&after.latestAcceptanceRun===46319414474&&after.latestEquivalentSource===after.sha;
    };
    const safeTelemetryCache=p=>p==='scripts/stage-starbell-production.mjs'&&git('rev-parse',candidate+':'+p)==='969a63065ee9afcb0fbd43ab319d5b3bdac3001d';
    // Exact premerge-tested Starbell V9 ledger/manifest and analytics builder. No game assets or routes authorized.
    const verifiedPromoInputs={'public/promo/social-release-status.json':'daf469ec2bae66a10dba1d76707fc3f4b39512a5','public/promo/starbell/review.json':'239b7436ba0fae86aa16c9e58967e61382201793','scripts/build-pages.mjs':'8156bc4d782b5a4a2e61f5b9746db1a4a77dc9b5'};
    const safePromoInput=p=>Object.hasOwn(verifiedPromoInputs,p)&&git('rev-parse',candidate+':'+p)===verifiedPromoInputs[p];
    const unexpected=changed.filter(isSitePath).filter(p=>!allowed(p)&&!safeBuilder(p)&&!safeTrackerPin(p)&&!safeTelemetryCache(p)&&!safePromoInput(p));
    if(unexpected.length)throw Error('Dashboard release refused unrelated site changes: '+unexpected.join(', '));
    if(process.env.GENERATE_PROMOS==='true')throw Error('Dashboard release cannot generate promotions');
  }
  const site=target==='site'||(dashboardOnly&&changed.some(isSitePath))||(target==='auto'&&(changed.some(isSitePath)||process.env.GENERATE_PROMOS==='true'));
  const selected=g=>(target==='auto'||target==='both-games'||target===g)&&diff(state.gameShas[g],candidate,'public/'+g);
  const cat=selected(games[0]),paw=selected(games[1]);
  // These shared controls/audio files form a runtime contract with Cat Bond's
  // hosted SDK. A mixed version is not a valid independently publishable build.
  const catSharedRuntime=['public/studio-audio.js','public/studio-music.js','public/game-settings.js'];
  const sharedRuntimeChanged=cat&&changed.some(p=>catSharedRuntime.includes(p));
  if(sharedRuntimeChanged&&!site)throw Error('Cat Bond shared runtime dependencies changed; use the combined auto release.');
  const coupledRuntime=site&&sharedRuntimeChanged;
  let visualTests=[];
  // Module ownership is explicit. All visual scopes still run headless game
  // invariants and AI, then the union of the affected real-browser render gates.
  const visualCoverage={
    'ward-art.js':['ward-smoke','status-hitfeel-visual-smoke'],
    'ult-vfx.js':['ult-visual-smoke','status-hitfeel-visual-smoke'],
    'moon-fx.js':['ult-visual-smoke','combat-skills-visual-smoke','status-hitfeel-visual-smoke'],
    'magnetic-fx.js':['all-skills-visual-smoke','combat-skills-visual-smoke','status-hitfeel-visual-smoke'],
    'contact-fx.js':['all-skills-visual-smoke','combat-skills-visual-smoke','status-hitfeel-visual-smoke'],
    'skill-fx.js':['all-skills-visual-smoke','combat-skills-visual-smoke','status-hitfeel-visual-smoke','ult-visual-smoke'],
    'trait-fx.js':['all-skills-visual-smoke','status-hitfeel-visual-smoke','ult-visual-smoke'],
    'vfx.js':['all-skills-visual-smoke','combat-skills-visual-smoke','status-hitfeel-visual-smoke','ult-visual-smoke','duo-smoke'],
    'duo-artwork.js':['duo-smoke','single-painting-smoke','locked-duo-review','21x3-visual-qa','native-duo'],
    'duo-premium.js':['duo-smoke','single-painting-smoke','locked-duo-review','21x3-visual-qa','native-duo'],
    'duo-hero.js':['duo-smoke','single-painting-smoke','locked-duo-review','21x3-visual-qa','native-duo'],
    'duo-portraits.js':['duo-smoke','single-painting-smoke','locked-duo-review','21x3-visual-qa','native-duo']
  };
  const scope=g=>{
    const delta=run('git',['diff','--no-renames','--name-status','-z',state.gameShas[g],candidate,'--','public/'+g]).split('\0').filter(Boolean);
    if(delta.length>0&&delta.length%2===0&&delta.every((v,i)=>i%2?/\.(webp|png|jpe?g|avif|gif)$/i.test(v):v==='M'))return 'media';
    // A stylesheet cannot change stealth rules or save progression. Keep the
    // desktop/portrait/landscape hit-testing and real input layout smoke.
    if(delta.length>0&&delta.length%2===0&&delta.every((v,i)=>i%2?/\.css$/i.test(v):v==='M'))return 'layout';
    const modifiedOnly=delta.length>0&&delta.length%2===0&&delta.every((v,i)=>i%2||v==='M');
    if(modifiedOnly&&g==='cat-bond'){
      const paths=delta.filter((_,i)=>i%2===1);
      const scripts=paths.filter(p=>p.startsWith('public/cat-bond/js/')).map(p=>p.slice('public/cat-bond/js/'.length));
      const htmlPath='public/cat-bond/index.html';
      // Map/menu edits can use a focused real-browser gate. Cache query bumps
      // for changed CSS/JS are not HTML structural changes.
      const mapUIFiles=['public/cat-bond/css/style.css','public/cat-bond/js/ui.js','public/cat-bond/js/worldmap.js','public/cat-bond/js/i18n.js',htmlPath];
      if(paths.some(p=>p===mapUIFiles[1]||p===mapUIFiles[2])&&paths.every(p=>mapUIFiles.includes(p))){
        const normalize=source=>source.replace(/((?:src|href)=["'](?:\.\/)?(?:js|css)\/[^?"']+)\?v=[^"']+(["'])/gi,(m,prefix,quote)=>{
          const asset='public/cat-bond/'+prefix.replace(/^(?:src|href)=["'](?:\.\/)?/i,'');
          return paths.includes(asset)?prefix+'?v=SCOPE'+quote:m;
        });
        const htmlOK=!paths.includes(htmlPath)||normalize(run('git',['show',state.gameShas[g]+':'+htmlPath]))===normalize(run('git',['show',candidate+':'+htmlPath]));
        if(htmlOK)return 'map-ui';
      }
      if(scripts.length&&scripts.every(p=>Object.hasOwn(visualCoverage,p))&&paths.every(p=>p===htmlPath||p.startsWith('public/cat-bond/js/')&&scripts.includes(p.slice('public/cat-bond/js/'.length)))){
        let htmlOK=true;
        if(paths.includes(htmlPath)){
          // Only version-query values of modified script tags may differ.
          // Structural, script order, asset, and unrelated URL edits fail closed.
          const normalize=source=>source.replace(/<script\b[^>]*>/gi,tag=>tag.replace(/(\bsrc=["'](?:\.\/)?js\/)([^?"']+)\?v=[^"']+(["'])/i,(m,prefix,name,quote)=>scripts.includes(name)?prefix+name+'?v=VISUAL_SCOPE'+quote:m));
          const before=run('git',['show',state.gameShas[g]+':'+htmlPath]),after=run('git',['show',candidate+':'+htmlPath]);
          htmlOK=normalize(before)===normalize(after);
        }
        if(htmlOK){
          visualTests=[...new Set(scripts.flatMap(name=>visualCoverage[name]))].sort();
          return 'visual';
        }
      }
    }
    if(modifiedOnly&&g==='pawsibly-innocent'&&delta.slice(1).filter((_,i)=>i%2===0).every(p=>p==='public/pawsibly-innocent/cat-music.js'))return 'music';
    if(modifiedOnly&&g==='cat-bond'&&delta.length===2&&delta[1]==='public/cat-bond/js/i18n.js'){
      const file=delta[1],before=run('git',['show',state.gameShas[g]+':'+file]),after=run('git',['show',candidate+':'+file]);
      // A dictionary-only edit must preserve the entire translation engine and
      // every other statement. Compare only single quoted string-pair entries,
      // and only inside the initial literal dictionary (not executable code).
      const start='  var DICT = {',end='\n  };';
      const split=source=>{
        const a=source.indexOf(start),b=source.indexOf(end,a+start.length);
        if(a<0||b<0)return null;
        return {prefix:source.slice(0,a+start.length),suffix:source.slice(b),lines:source.slice(a+start.length,b).split('\n')};
      };
      const pair=/^\s*(?:"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')\s*:\s*(?:"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')\s*,\s*$/;
      const a=split(before),b=split(after);
      if(a&&b&&a.prefix===b.prefix&&a.suffix===b.suffix&&a.lines.length===b.lines.length&&a.lines.every((line,i)=>line===b.lines[i]||(pair.test(line)&&pair.test(b.lines[i]))))return 'translation';
    }
    return 'full';
  };
  if(cat)guardLatest(games[0]);if(paw)guardLatest(games[1]);if(site)guardLatest();
  const builder='scripts/build-pages.mjs',mediaBuilder='scripts/stage-cat-media.mjs';
  const mediaImport="import { stageCatMedia } from './stage-cat-media.mjs';\n";
  const mediaStage="// Static media staging must never change the protected Worker or dynamic routes.\nconst protectedBefore=['_worker.js','_routes.json'].map(name=>fs.readFileSync(path.join(out,name)));\nstageCatMedia(out);\nfor(const [i,name] of ['_worker.js','_routes.json'].entries())if(!protectedBefore[i].equals(fs.readFileSync(path.join(out,name))))throw Error('Media staging changed protected output: '+name);\n";
  const withoutMediaStage=source=>source.replace(mediaImport,'').replace(mediaStage,'');
  const builderBefore=changed.includes(builder)?run('git',['show',state.sha+':'+builder]):'';
  const builderAfter=changed.includes(builder)?run('git',['show',candidate+':'+builder]):'';
  const mediaWiringOnly=builderBefore!==builderAfter&&withoutMediaStage(builderBefore)===withoutMediaStage(builderAfter);
  const staticHeaders=changed.includes(builder)&&(mediaWiringOnly||staticHeadersOnly(builderBefore,builderAfter));
  const mediaBuildChanged=changed.includes(mediaBuilder)||mediaWiringOnly;
  const cdnOnly=(staticHeaders||mediaBuildChanged)&&changed.filter(isSitePath).every(p=>p===mediaBuilder||(p===builder&&staticHeaders))&&process.env.GENERATE_PROMOS!=='true';
  const mediaChanged=mediaBuildChanged||changed.some(p=>/^public\/(?:art\/(?:cat-bond|pawsibly)|audio\/cat-happy-clappy|icons\/(?:cat-bond|pawsibly))/.test(p));
  const analytics=changed.some(p=>['src/analytics.js','src/analytics-checkpoint.js','src/worker.js','public/telemetry.js','cloudflare-pages/wrangler.jsonc'].includes(p)||(p===builder&&!staticHeaders));
  // Stable cache identity depends on actual RPG build inputs, not unrelated site commits.
  const stageCacheKey=sha=>{
    try{return git('rev-parse',sha+':scripts/starbell-production-pin.json')+'-'+git('rev-parse',sha+':scripts/stage-starbell-production.mjs');}
    catch{return sha;}
  };
  const catScope=cat?scope(games[0]):'none',pawScope=paw?scope(games[1]):'none';
  emit({cat_visual_tests:visualTests.join(','),media_changed:mediaChanged,starbell_live_cache_key:stageCacheKey(state.sha),starbell_candidate_cache_key:stageCacheKey(candidate),cdn_only:cdnOnly,coupled_runtime:coupledRuntime,dashboard_only:dashboardOnly,catalog_retirement:retirementOnly,dashboard_provider:changed.some(p=>/^src\/(?:tiktok-native|bluesky-native|youtube-native|instagram-native|social-native|social-schedule)\.js$/.test(p)||p==='promotion/social-metrics-snapshot.json'),dashboard_tracker:dashboardOnly&&changed.some(p=>['scripts/starbell-production-pin.json','scripts/stage-starbell-production.mjs'].includes(p)),site_sha:state.sha,cat_sha:state.gameShas[games[0]],paw_sha:state.gameShas[games[1]],cat,paw,site,cat_scope:catScope,paw_scope:pawScope,analytics});
}
function guardLatest(game=null){
  // Prevent an obsolete in-flight test from publishing a newer candidate's
  // superseded content. Ignore unrelated docs/tests and independent game edits.
  run('git',['fetch','--no-tags','--depth=1','origin','main'],{stdio:'inherit'});
  const latest=git('rev-parse','FETCH_HEAD');
  const paths=game?['public/'+game]:siteInputs;
  const changed=git('diff','--name-only',candidate,latest,'--',...paths).split('\n').filter(Boolean);
  if(game?changed.length:changed.some(isSitePath))throw Error('Superseded release candidate; latest queued runtime must be validated instead of publishing obsolete bytes.');
}
async function stageQA(game){
  if(!games.includes(game))throw Error('Unknown game');
  // A coupled release must test the exact prospective shared runtime. Otherwise
  // independently published games continue testing against the live site pin.
  restore(process.env.COUPLED_RUNTIME==='true'?candidate:process.env.SITE_SHA,'public');
  restore(candidate,'public/'+game);
}
async function stageSite(){
  // A pure static media build can publish already-approved games in the same
  // atomic Pages upload. Shared runtime changes still use independent releases.
  const coalesce=process.env.COALESCE_GAMES==='true';
  if(process.env.COUPLED_RUNTIME==='true'&&process.env.CAT_APPROVED!=='true')throw Error('Refusing partial Cat Bond shared-runtime publication');
  const prepared=coalesce?await preparePublication():null;
  const state=prepared?.state||await live(),pins=prepared?.next.gameShas||state.gameShas;
  for(const game of games)restore(pins[game],'public/'+game);
  const selected=prepared?.selected||[];
  for(const game of selected)guardLatest(game);
  fs.appendFileSync(process.env.GITHUB_ENV,'MW_GAME_SHAS='+JSON.stringify(pins)+'\nMW_SITE_BASE_SHA='+state.sha+'\nMW_COALESCED_GAMES='+JSON.stringify(selected)+'\n');
}
async function assertLive(expected){
  for(const host of [origin,proxy]){
    let ok=false;
    for(let i=0;i<8;i++){
      const state=await live(host);
      if(state.sha===expected.sha&&games.every(g=>state.gameShas[g]===expected.gameShas[g])){ok=true;break;}
      await wait(2500);
    }
    if(!ok)throw Error('Release identity not live on '+host);
  }
}
async function verifyBytes(host,root,rel){
  const file=path.join(root,rel),url=host+'/'+rel.split('/').map(encodeURIComponent).join('/');
  if(!fs.existsSync(file)||!fs.statSync(file).isFile())throw Error('Missing published source: '+rel);
  const tmp=path.join(os.tmpdir(),'mw-scope-check-'+process.pid);
  try{
    for(let i=0;i<5;i++){
      try{
        run('curl',['-fsSL','--max-time','30','-o',tmp,url+'?scope='+candidate+'&attempt='+i]);
        if(equalPublishedAsset(fs.readFileSync(file),fs.readFileSync(tmp),rel))return;
      }catch{}
      await wait(1800);
    }
    throw Error('Stale asset '+url);
  }finally{fs.rmSync(tmp,{force:true});}
}
async function preparePublication(){
  const state=await live();
  if(state.sha!==process.env.SITE_SHA)throw Error('Shared site changed after game QA; do not publish stale composite');
  const approvedBases={'cat-bond':process.env.CAT_SHA,'pawsibly-innocent':process.env.PAW_SHA};
  const approved={'cat-bond':process.env.CAT_APPROVED==='true','pawsibly-innocent':process.env.PAW_APPROVED==='true'};
  const selected=[];
  for(const game of games){
    if(!approved[game])continue;
    const approvedBase=approvedBases[game];
    if(state.gameShas[game]!==approvedBase){
      if(!diff(state.gameShas[game],candidate,'public/'+game)){console.log(game+' already live');continue;}
      throw Error('Game release changed after QA: '+game);
    }
    if(diff(approvedBase,candidate,'public/'+game))selected.push(game);
  }
  ensureRef(state.sha);
  for(const g of games)ensureRef(state.gameShas[g]);
  const next={sha:state.sha,gameShas:{...state.gameShas}};
  for(const game of selected)next.gameShas[game]=candidate;
  return {state,approvedBases,selected,next};
}
async function verifyPublishedGames(out,selected,approvedBases,next){
  const changed=selected.flatMap(game=>run('git',['diff','--name-only','--diff-filter=ACMRT','-z',approvedBases[game],candidate,'--','public/'+game]).split('\0').filter(Boolean).map(p=>p.slice(7)));
  const core=games.flatMap(game=>(game==='cat-bond'?['index.html','js/game.js','js/battle.js','css/style.css']:['index.html','game.js','single-screen.css']).map(p=>game+'/'+p));
  // The content-addressed route is the player-facing media URL. Verify
  // its bytes once, rather than downloading both identical copies.
  const mediaManifest=path.join(out,'_media','manifest.json');
  const aliases=fs.existsSync(mediaManifest)?JSON.parse(fs.readFileSync(mediaManifest,'utf8')):{};
  for(const rel of new Set([...changed,...core])){
    const alias=aliases['/'+rel];
    if(alias){
      if(!/^\/_media\/[0-9a-f]{64}\/[A-Za-z0-9._-]+$/.test(alias))throw Error('Invalid immutable media alias: '+alias);
      if(!fs.readFileSync(path.join(out,rel)).equals(fs.readFileSync(path.join(out,alias.slice(1)))))throw Error('Immutable alias differs from stable media: '+rel);
      await verifyBytes(origin,out,alias.slice(1));
    }else await verifyBytes(origin,out,rel);
  }
  // Check both official entry points; verify each approved game's main code.
  const proxyRoutes=[...games.map(g=>g+'/index.html'),...selected.map(g=>g+'/'+(g==='cat-bond'?'js/game.js':'game.js'))];
  for(const rel of proxyRoutes)await verifyBytes(proxy,out,rel);
  for(const game of selected)console.log('SCOPED PRODUCTION VERIFIED '+game+' '+candidate);
  for(const game of games.filter(g=>!selected.includes(g)))console.log('Preserved '+game+' '+next.gameShas[game]);
}
async function publish(){
  const {state,approvedBases,selected,next}=await preparePublication();
  if(!selected.length){console.log('No approved changed game to publish');return;}
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'mw-game-release-'));
  const work=path.join(root,'source');
  try{
    run('git',['worktree','add','--detach',work,state.sha],{stdio:'inherit'});
    for(const g of games)restore(next.gameShas[g],'public/'+g,work);
    run('npm',['ci'],{cwd:work,stdio:'inherit'});
    run('npm',['install','--no-save','--no-package-lock','sharp@0.34.5'],{cwd:work,stdio:'inherit'});
    run('npm',['run','build:pages'],{cwd:work,stdio:'inherit',env:{...process.env,GITHUB_SHA:state.sha,MW_GAME_SHAS:JSON.stringify(next.gameShas)}});
    const out=path.join(work,'cloudflare-pages','public');
    // Older site commits may not understand MW_GAME_SHAS; normalize the manifest
    // here as well, after the canonical build and before the atomic publish.
    fs.writeFileSync(path.join(out,'release-version.json'),JSON.stringify(next)+'\n');
    const config=JSON.parse(fs.readFileSync(path.join(work,'cloudflare-pages','wrangler.jsonc'),'utf8'));
    if(config.name!=='morrowwish'||(config.d1_databases?.find(x=>x.binding==='DB')?.database_name!=='morrowwish-analytics'||config.d1_databases?.find(x=>x.binding==='DB')?.database_id!=='fbd62f69-1811-4538-a17f-ecc5be8ad7cc'))throw Error('Wrong existing Pages project or database');
    if(!process.env.CLOUDFLARE_API_TOKEN)throw Error('Missing existing Cloudflare credential');
    for(const game of selected)guardLatest(game);
    run('npx',['wrangler','pages','deploy','public','--project-name','morrowwish','--branch','main'],{cwd:path.join(work,'cloudflare-pages'),stdio:'inherit'});
    await assertLive(next);
    await verifyPublishedGames(out,selected,approvedBases,next);
  }finally{
    spawnSync('git',['worktree','remove','--force',work],{stdio:'inherit'});
    fs.rmSync(root,{recursive:true,force:true});
  }
}
const command=process.argv[2];
if(command==='plan')await plan();
else if(command==='stage-qa')await stageQA(process.argv[3]);
else if(command==='stage-site')await stageSite();
else if(command==='publish')await publish();
else if(command==='plan-publish'){const {selected,next}=await preparePublication();emit({selected:JSON.stringify(selected),manifest:JSON.stringify(next)});}
else if(command==='guard-site'){
  guardLatest();
  for(const game of JSON.parse(process.env.MW_COALESCED_GAMES||'[]')){
    if(!games.includes(game))throw Error('Unknown coalesced game');
    guardLatest(game);
  }
}
else if(command==='verify-coalesced-site'){
  const selected=JSON.parse(process.env.MW_COALESCED_GAMES||'[]');
  if(selected.length){
    const next={sha:candidate,gameShas:JSON.parse(process.env.MW_GAME_SHAS)};
    await assertLive(next);
    await verifyPublishedGames(path.join(process.cwd(),'cloudflare-pages','public'),selected,{'cat-bond':process.env.CAT_SHA,'pawsibly-innocent':process.env.PAW_SHA},next);
  }
}
else if(command==='guard-game'){if(!games.includes(process.argv[3]))throw Error('Unknown game');guardLatest(process.argv[3]);}
else throw Error('Unknown scoped release command');
