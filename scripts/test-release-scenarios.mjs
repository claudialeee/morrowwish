// Execute the real production planner and exact workflow shell selector against
// isolated Git histories, using a fake read-only live manifest. No network or deploy.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {execFileSync,spawnSync} from 'node:child_process';
const project=process.cwd();
const planner=path.join(project,'scripts/scoped-game-release.mjs');
const yaml=fs.readFileSync(path.join(project,'.github/workflows/deploy-cloudflare.yml'),'utf8');
const step=yaml.slice(yaml.indexOf('      - name: Select release QA scope'),yaml.indexOf('      - name: Set up Node.js'));
const root=fs.mkdtempSync(path.join(os.tmpdir(),'mw-release-fixture-'));
const repo=path.join(root,'repo'),bin=path.join(root,'bin'),out=path.join(root,'output');
fs.mkdirSync(repo);fs.mkdirSync(bin);
const put=(p,data)=>{const f=path.join(repo,p);fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,data);};
const run=(cmd,args,opts={})=>execFileSync(cmd,args,{cwd:repo,encoding:'utf8',stdio:['ignore','pipe','pipe'],...opts});
const git=(...args)=>run('git',args).trim();
const output=()=>Object.fromEntries(fs.readFileSync(out,'utf8').trim().split('\n').filter(Boolean).map(l=>l.split('=')));
const initial={
 'README.md':'docs','public/cat-bond/index.html':'<html><script src="js/ward-art.js?v=old"></script><script src="js/vfx.js?v=old"></script><script src="js/worldmap.js?v=old"></script><script src="js/real-kittens.js?v=old"></script><link rel="stylesheet" href="css/style.css?v=old"><body>cat home</body></html>','public/cat-bond/js/ward-art.js':'old ward','public/cat-bond/js/vfx.js':'old vfx','public/cat-bond/js/duo-premium.js':'old duo','public/cat-bond/js/battle.js':'cat battle','public/cat-bond/js/ui.js':'cat UI','public/cat-bond/js/worldmap.js':'cat world','public/cat-bond/js/real-kittens.js':'kitten renderer','public/cat-bond/assets/watercolor-cats-v2.webp':'atlas','public/cat-bond/js/i18n.js':"  var DICT = {\n    '猫':'Cat',\n  };\nfunction translate(){return DICT;}\n",'public/cat-bond/assets/a.webp':'old image','public/cat-bond/css/style.css':'old layout',
 'public/pawsibly-innocent/index.html':'paw home','public/pawsibly-innocent/game.js':'paw rules','public/pawsibly-innocent/cat-music.js':'old music','public/pawsibly-innocent/single-screen.css':'paw style','public/pawsibly-innocent/art/a.png':'old image',
 'public/studio-insights/index.html':'dashboard','public/telemetry.js':'telemetry','public/index.html':'homepage','public/lang.js':'language','public/flip-dash/game.js':'flip','public/tiny-town/game-v4.js':'tiny',
 'src/analytics.js':'analytics','src/worker.js':'router','src/social-native.js':'providers','scripts/starbell-production-pin.json':'pin','scripts/build-pages.mjs':'build\nawait generateSocialCards(out);\n','scripts/stage-starbell-production.mjs':'stage',
 'cloudflare-pages/wrangler.jsonc':'{"name":"fixture","vars":{"ANALYTICS_DURABLE_CHECKPOINT":"0"}}','package-lock.json':'lock'
};
let count=0;
try{
 git('init','-q','-b','main');git('config','user.name','CI fixture');git('config','user.email','fixture@example.invalid');
 for(const [p,v] of Object.entries(initial))put(p,v);
 git('add','.');git('commit','-qm','live baseline');const base=git('rev-parse','HEAD');
 // Fetches are against this local fixture only. A curl shim refuses every
 // endpoint except the production planner's read-only manifest.
 git('remote','add','origin',repo);
 fs.writeFileSync(path.join(bin,'curl'),"#!/bin/sh\ncase \"$*\" in *release-version.json?scope=*) printf '%s' \"$FIXTURE_MANIFEST\";; *) echo 'Forbidden fixture network request' >&2; exit 93;; esac\n",{mode:0o755});
 const state=(site=base,cat=base,paw=base)=>({sha:site,gameShas:{'cat-bond':cat,'pawsibly-innocent':paw}});
 const env=(sha,st=state(),target='auto')=>({...process.env,PATH:bin+path.delimiter+process.env.PATH,GITHUB_SHA:sha,GITHUB_OUTPUT:out,GITHUB_ENV:out,GITHUB_EVENT_NAME:'push',GITHUB_EVENT_PATH:path.join(root,'event.json'),FIXTURE_MANIFEST:JSON.stringify(st),RELEASE_TARGET:target,GENERATE_PROMOS:'false',MW_SITE_BASE_SHA:st.sha,DASHBOARD_ONLY:'false'});
 const commit=(changes,parent=base)=>{git('reset','--hard',parent);git('clean','-fd');for(const [p,v] of Object.entries(changes)){if(v===null)fs.rmSync(path.join(repo,p),{force:true});else put(p,v);}git('add','-A');git('commit','-qm','fixture change');return git('rev-parse','HEAD');};
 function plan(sha,st=state(),target='auto',before=base){
   fs.writeFileSync(out,'');fs.writeFileSync(path.join(root,'event.json'),JSON.stringify({before}));run(process.execPath,[planner,'plan'],{env:env(sha,st,target)});return output();
 }
 function checkPlan(actual,want){for(const [k,v] of Object.entries(want))assert.equal(actual[k],String(v),k);}
 function scope(sha,st=state(),dashboard=false,cdn=false){
   fs.writeFileSync(out,'');
   const shell=step.split('        run: |\n')[1].split('\n').map(l=>l.startsWith('          ')?l.slice(10):l).join('\n').replaceAll('\u0024{{ needs.plan.outputs.dashboard_only }}','\u0024{DASHBOARD_ONLY}').replaceAll('\u0024{{ needs.plan.outputs.cdn_only }}','\u0024{CDN_ONLY}').replaceAll('\u0024{{ needs.plan.outputs.catalog_retirement }}','false').replaceAll('/tmp/mw-release-paths',path.join(root,'scope-paths'));
   run('bash',['-e','-c',shell],{env:{...env(sha,st),DASHBOARD_ONLY:String(dashboard),CDN_ONLY:String(cdn)}});return output();
 }
 function scenario(name,changes,want,siteScope=null){
   const sha=commit(changes),p=plan(sha);checkPlan(p,want);
   if(siteScope!==null)assert.equal(scope(sha,state(),false,p.cdn_only==='true').scope,siteScope,name);
   count++;console.log('PASS scenario:',name);
 }
 const off={cat:false,paw:false,site:false,cat_scope:'none',paw_scope:'none'};
 scenario('docs only',{'README.md':'new docs'},off);
 scenario('CI policy only',{'.github/workflows/example.yml':'policy'},off);
 scenario('dashboard UI only',{'public/studio-insights/index.html':'new dashboard'},{...off,site:true,analytics:false},'dashboard');
 scenario('dashboard telemetry',{'public/telemetry.js':'new telemetry'},{...off,site:true,analytics:true},'dashboard');
 scenario('analytics API',{'src/analytics.js':'new analytics'},{...off,site:true,analytics:true},'dashboard');
 scenario('social provider only',{'src/social-native.js':'new provider'},{...off,site:true,analytics:false},'dashboard');
 scenario('worker routing is not automatically Starbell-only',{'src/worker.js':'new router'},{...off,site:true,analytics:true},'site');
 scenario('Starbell pin only',{'scripts/starbell-production-pin.json':'new pin'},{...off,site:true,analytics:false},'starbell');
 scenario('homepage only',{'public/index.html':'new homepage'},{...off,site:true,analytics:false},'site');
 const productionBuilder=fs.readFileSync(path.join(project,'scripts/build-pages.mjs'),'utf8');
 const headerBlock=productionBuilder.slice(productionBuilder.indexOf('// Stable artwork URLs'),productionBuilder.indexOf('await generateSocialCards(out);'));
 assert.ok(headerBlock.includes('catMediaHeaders'));
 const headerBuilder=initial['scripts/build-pages.mjs'].replace('await generateSocialCards(out);',headerBlock+'await generateSocialCards(out);');
 scenario('static cache rules only, no analytics or game QA',{'scripts/build-pages.mjs':headerBuilder},{...off,site:true,analytics:false,cdn_only:true},'cdn');
 scenario('cache rules plus analytics change',{'scripts/build-pages.mjs':headerBuilder,'src/analytics.js':'new collector'},{...off,site:true,analytics:true,cdn_only:false},'site');
 scenario('unknown builder edit fails closed',{'scripts/build-pages.mjs':headerBuilder.replace('build','unknown')},{...off,site:true,analytics:true,cdn_only:false},'site');
 scenario('tampered media block fails closed',{'scripts/build-pages.mjs':headerBuilder.replace('must-revalidate','immutable')},{...off,site:true,analytics:true,cdn_only:false},'site');
 const oldHeader=commit({'scripts/build-pages.mjs':headerBuilder.replace("['cat-bond','pawsibly-innocent','art','audio','icons']","['cat-bond','pawsibly-innocent']")});
 const newHeader=commit({'scripts/build-pages.mjs':headerBuilder},oldHeader);
 const mediaPlan=plan(newHeader,state(oldHeader));
 checkPlan(mediaPlan,{site:true,analytics:false,cdn_only:true});
 assert.equal(mediaPlan.starbell_live_cache_key,mediaPlan.starbell_candidate_cache_key);
 count++;console.log('PASS: shared media expansion reuses exact stage cache and requires no analytics QA');
 const stageBlock=productionBuilder.slice(productionBuilder.indexOf('// Static media staging must never'),productionBuilder.indexOf('const siteSha='));
 const mediaImport="import { stageCatMedia } from './stage-cat-media.mjs';\n";
 const withMedia=mediaImport+headerBuilder+stageBlock;
 scenario('media build only',{'scripts/build-pages.mjs':withMedia,'scripts/stage-cat-media.mjs':'media builder'},{...off,site:true,analytics:true,cdn_only:false},'site');
 // The actual migration is from a site which already contains the known cache rules.
 const mediaBase=commit({'scripts/build-pages.mjs':headerBuilder});
 const mediaCandidate=commit({'scripts/build-pages.mjs':withMedia,'scripts/stage-cat-media.mjs':'media builder'},mediaBase);
 const stagedMedia=plan(mediaCandidate,state(mediaBase));
 checkPlan(stagedMedia,{site:true,analytics:false,cdn_only:true,media_changed:true});
 assert.equal(scope(mediaCandidate,state(mediaBase),false,true).scope,'cdn');
 count++;console.log('PASS: exact media wiring migration skips gameplay and D1 probes');
 scenario('Cat Bond media replacement',{'public/cat-bond/assets/a.webp':'new image'},{...off,cat:true,cat_scope:'media'});
 scenario('Cat Bond new image requires reference coverage',{'public/cat-bond/assets/b.webp':'new path'},{...off,cat:true,cat_scope:'full'});
 scenario('Cat Bond removed asset fails closed',{'public/cat-bond/assets/a.webp':null},{...off,cat:true,cat_scope:'full'});
 scenario('Cat Bond CSS only',{'public/cat-bond/css/style.css':'new style'},{...off,cat:true,cat_scope:'layout'});
 scenario('Cat Bond CSS plus logic',{'public/cat-bond/css/style.css':'new style','public/cat-bond/js/battle.js':'new rules'},{...off,cat:true,cat_scope:'targeted'});
 scenario('Cat Bond CSS deletion fails closed',{'public/cat-bond/css/style.css':null},{...off,cat:true,cat_scope:'full'});
 const dictionary=initial['public/cat-bond/js/i18n.js'];
 scenario('literal translation only',{'public/cat-bond/js/i18n.js':dictionary.replace("'Cat'","'Kitten'")},{...off,cat:true,cat_scope:'translation'});
 scenario('translation engine change fails closed',{'public/cat-bond/js/i18n.js':dictionary.replace('return DICT','return null')},{...off,cat:true,cat_scope:'full'});
 scenario('executable dictionary entry fails closed',{'public/cat-bond/js/i18n.js':dictionary.replace("'Cat'","alert(1)")},{...off,cat:true,cat_scope:'full'});
 scenario('translation and combat change',{'public/cat-bond/js/i18n.js':dictionary.replace("'Cat'","'Kitten'"),'public/cat-bond/js/battle.js':'new rules'},{...off,cat:true,cat_scope:'targeted'});
 const oldEntry=initial['public/cat-bond/index.html'];
 scenario('ward renderer only',{'public/cat-bond/js/ward-art.js':'new ward'},{...off,cat:true,cat_scope:'visual',cat_visual_tests:'status-hitfeel-visual-smoke,ward-smoke'});
 scenario('ward with script cache bust',{'public/cat-bond/js/ward-art.js':'new ward','public/cat-bond/index.html':oldEntry.replace('ward-art.js?v=old','ward-art.js?v=new')},{...off,cat:true,cat_scope:'visual'});
 scenario('visual and unrelated markup fail closed',{'public/cat-bond/js/ward-art.js':'new ward','public/cat-bond/index.html':oldEntry.replace('cat home','new layout')},{...off,cat:true,cat_scope:'full'});
 scenario('visual and unrelated cache bust fail closed',{'public/cat-bond/js/ward-art.js':'new ward','public/cat-bond/index.html':oldEntry.replace('vfx.js?v=old','vfx.js?v=new')},{...off,cat:true,cat_scope:'full'});
 scenario('visual and battle logic compose',{'public/cat-bond/js/ward-art.js':'new ward','public/cat-bond/js/battle.js':'new logic'},{...off,cat:true,cat_scope:'targeted'});
 scenario('visual module deletion fails closed',{'public/cat-bond/js/ward-art.js':null},{...off,cat:true,cat_scope:'full'});
 scenario('duo renderer specific gates',{'public/cat-bond/js/duo-premium.js':'new duo'},{...off,cat:true,cat_scope:'visual',cat_visual_tests:'21x3-visual-qa,duo-smoke,locked-duo-review,native-duo,single-painting-smoke'});
 scenario('multiple visual modules union',{'public/cat-bond/js/ward-art.js':'new ward','public/cat-bond/js/vfx.js':'new vfx'},{...off,cat:true,cat_scope:'visual',cat_visual_tests:'all-skills-visual-smoke,combat-skills-visual-smoke,duo-smoke,status-hitfeel-visual-smoke,ult-visual-smoke,ward-smoke'});
 scenario('Cat Bond combat',{'public/cat-bond/js/battle.js':'new rules'},{...off,cat:true,cat_scope:'targeted'});
 scenario('Pawsibly media',{'public/pawsibly-innocent/art/a.png':'new image'},{...off,paw:true,paw_scope:'media'});
 scenario('Pawsibly CSS only',{'public/pawsibly-innocent/single-screen.css':'new style'},{...off,paw:true,paw_scope:'layout'});
 scenario('Pawsibly soundtrack only',{'public/pawsibly-innocent/cat-music.js':'new music'},{...off,paw:true,paw_scope:'music'});
 scenario('Pawsibly music plus logic',{'public/pawsibly-innocent/cat-music.js':'new music','public/pawsibly-innocent/game.js':'new rules'},{...off,paw:true,paw_scope:'full'});
 scenario('Pawsibly soundtrack deletion',{'public/pawsibly-innocent/cat-music.js':null},{...off,paw:true,paw_scope:'full'});
 scenario('Pawsibly rules and CSS',{'public/pawsibly-innocent/game.js':'new rules','public/pawsibly-innocent/single-screen.css':'new style'},{...off,paw:true,paw_scope:'full'});
 scenario('Cat Bond focused UI',{'public/cat-bond/js/ui.js':'new UI','public/cat-bond/css/style.css':'new style'},{...off,cat:true,cat_scope:'map-ui'});
 scenario('Cat Bond UI with unrelated markup',{'public/cat-bond/js/ui.js':'new UI','public/cat-bond/index.html':oldEntry.replace('cat home','new layout')},{...off,cat:true,cat_scope:'full'});
 scenario('map and atlas changes compose, no combat suite',{'public/cat-bond/js/ui.js':'new UI','public/cat-bond/js/worldmap.js':'new map','public/cat-bond/js/real-kittens.js':'new sprite','public/cat-bond/assets/watercolor-cats-v2.webp':'new atlas','public/cat-bond/css/style.css':'new style'},{...off,cat:true,cat_scope:'targeted',cat_media:true,cat_core:true,cat_checks:'adult-smoke,interaction-language-qa,map-ui-smoke,panel-scroll-smoke,scale-smoke,topbar-smoke,touch-smoke'});
 scenario('map + atlas + cache-only HTML changes',{'public/cat-bond/js/worldmap.js':'map update','public/cat-bond/js/real-kittens.js':'sprite update','public/cat-bond/assets/watercolor-cats-v2.webp':'new atlas','public/cat-bond/css/style.css':'new style','public/cat-bond/index.html':oldEntry.replace('worldmap.js?v=old','worldmap.js?v=new').replace('real-kittens.js?v=old','real-kittens.js?v=new').replace('style.css?v=old','style.css?v=new')},{...off,cat:true,cat_scope:'targeted',cat_media:true,cat_checks:'adult-smoke,interaction-language-qa,map-ui-smoke,panel-scroll-smoke,scale-smoke,topbar-smoke,touch-smoke'});
 scenario('atlas-only replacement validates both media and renderer',{'public/cat-bond/assets/watercolor-cats-v2.webp':'new atlas'},{...off,cat:true,cat_scope:'targeted',cat_media:true,cat_checks:'adult-smoke,scale-smoke'});
 scenario('mixed UI and unsafe translation code remains broad',{'public/cat-bond/js/ui.js':'new UI','public/cat-bond/js/i18n.js':dictionary.replace('return DICT','return null')},{...off,cat:true,cat_scope:'full'});
 scenario('literal dictionary deletion with UI',{'public/cat-bond/js/ui.js':'new UI','public/cat-bond/js/i18n.js':dictionary.replace("    '猫':'Cat',\n",'')},{...off,cat:true,cat_scope:'map-ui'});
 scenario('both games',{'public/cat-bond/js/ui.js':'new UI','public/pawsibly-innocent/single-screen.css':'new style'},{...off,cat:true,cat_scope:'map-ui',paw:true,paw_scope:'layout'});
 scenario('one standalone game',{'public/flip-dash/game.js':'new flip'},{...off,site:true,analytics:false},'mini');
 let sha=commit({'public/flip-dash/game.js':'new flip','public/tiny-town/game-v4.js':'new town'});
 assert.deepEqual(scope(sha),{mini_slugs:'flip-dash,tiny-town',scope:'mini'});count++;console.log('PASS scenario: two independent mini-games');
 scenario('deleted mini-game file fails closed',{'public/flip-dash/game.js':null},{...off,site:true},'full');
 // Language-only updates intentionally use the site scope and its browser language checks.
 scenario('shared language change',{'public/lang.js':'new language'},{...off,site:true},'site');
 scenario('mixed dashboard and mini-game',{'public/studio-insights/index.html':'new dashboard','public/flip-dash/game.js':'new flip'},{...off,site:true},'full');
 scenario('shared dependency lock',{'package-lock.json':'new lock'},{...off,site:true},'full');
 scenario('checkpoint flag only',{'cloudflare-pages/wrangler.jsonc':'{"name":"fixture","vars":{"ANALYTICS_DURABLE_CHECKPOINT":"1"}}'},{...off,site:true,analytics:true},'site');
 scenario('database binding/config change fails closed',{'cloudflare-pages/wrangler.jsonc':'{"name":"other","vars":{"ANALYTICS_DURABLE_CHECKPOINT":"0"}}'},{...off,site:true,analytics:true},'full');

 // Test the actual coalescing planner against independent QA verdicts.
 sha=commit({'public/cat-bond/js/battle.js':'approved battle','public/pawsibly-innocent/game.js':'approved paw'});
 function publication(cat,paw,st=state()){
   fs.writeFileSync(out,'');
   run(process.execPath,[planner,'plan-publish'],{env:{...env(sha,st),SITE_SHA:st.sha,CAT_SHA:base,PAW_SHA:base,CAT_APPROVED:String(cat),PAW_APPROVED:String(paw)}});
   const data=output();return {selected:JSON.parse(data.selected),manifest:JSON.parse(data.manifest)};
 }
 assert.deepEqual(publication(true,true),{selected:['cat-bond','pawsibly-innocent'],manifest:state(base,sha,sha)});
 assert.deepEqual(publication(true,false),{selected:['cat-bond'],manifest:state(base,sha,base)});
 assert.deepEqual(publication(false,true),{selected:['pawsibly-innocent'],manifest:state(base,base,sha)});
 assert.deepEqual(publication(false,false),{selected:[],manifest:state()});
 assert.deepEqual(publication(true,true,state(base,sha,base)),{selected:['pawsibly-innocent'],manifest:state(base,sha,sha)});
 count+=5;console.log('PASS: atomic publication plans preserve independently approved game versions');
 // Pure CDN site release may reuse both completed QA verdicts in one upload.
 for(const [cat,paw,want] of [[true,true,state(base,sha,sha)],[true,false,state(base,sha,base)],[false,true,state(base,base,sha)],[false,false,state()]]){
   git('reset','--hard',sha);fs.writeFileSync(out,'');
   run(process.execPath,[planner,'stage-site'],{env:{...env(sha),COALESCE_GAMES:'true',SITE_SHA:base,CAT_SHA:base,PAW_SHA:base,CAT_APPROVED:String(cat),PAW_APPROVED:String(paw)}});
   assert.deepEqual(JSON.parse(output().MW_GAME_SHAS),want.gameShas);
   assert.equal(fs.readFileSync(path.join(repo,'public/cat-bond/js/battle.js'),'utf8'),cat?'approved battle':'cat battle');
   assert.equal(fs.readFileSync(path.join(repo,'public/pawsibly-innocent/game.js'),'utf8'),paw?'approved paw':'paw rules');
   count++;
 }
 console.log('PASS: CDN coalescing stages only approved versions');
 // Explicit dashboard release may preserve unshipped independent game versions,
 // but it cannot skip unrelated site changes or force an identical deployment.
 sha=commit({'public/studio-insights/index.html':'new dashboard','public/cat-bond/js/ui.js':'unshipped UI'});
 checkPlan(plan(sha,state(),'dashboard'),{...off,site:true,dashboard_only:true});
 assert.equal(scope(sha,state(),true).scope,'dashboard');
 fs.writeFileSync(out,'');run(process.execPath,[planner,'stage-site'],{env:env(sha)});
 assert.equal(fs.readFileSync(path.join(repo,'public/cat-bond/js/ui.js'),'utf8'),initial['public/cat-bond/js/ui.js']);
 assert.equal(fs.readFileSync(path.join(repo,'public/studio-insights/index.html'),'utf8'),'new dashboard');
 count++;console.log('PASS scenario: dashboard stages approved independent game pins');
 const pendingGame=commit({'public/cat-bond/js/ui.js':'pending UI'});
 const dashboardPush=commit({'public/studio-insights/index.html':'only dashboard push'},pendingGame);
 checkPlan(plan(dashboardPush,state(),'auto',pendingGame),{...off,site:true,dashboard_only:true});
 assert.equal(scope(dashboardPush,state(),true).scope,'dashboard');
 count++;console.log('PASS scenario: automatic dashboard push preserves pending game version');
 const pendingHomepage=commit({'public/index.html':'homepage update'},pendingGame);
 checkPlan(plan(pendingHomepage,state(),'auto',pendingGame),{...off,site:true,dashboard_only:false});
 const combinedPresentation=commit({'public/studio-insights/index.html':'dashboard plus pending homepage'},pendingHomepage);
 checkPlan(plan(combinedPresentation,state(),'auto',pendingHomepage),{...off,site:true,dashboard_only:false});
 count++;console.log('PASS scenario: presentation-only release preserves pending independent game without overriding pure dashboard');
 sha=commit({'public/flip-dash/game.js':'unrelated'});
 assert.throws(()=>plan(sha,state(),'dashboard'),/Dashboard release refused unrelated site changes/);
 assert.throws(()=>plan(sha,state(),'invalid'),/Unknown release target/);
 count++;console.log('PASS scenario: explicit target fail-closed');
 sha=commit({'README.md':'only docs'});checkPlan(plan(sha,state(),'dashboard'),{...off,dashboard_only:true});count++;console.log('PASS scenario: identical dashboard no deployment');
 // A superseded candidate cannot publish; unshipped changes survive as a cumulative live diff.
 const old=commit({'public/cat-bond/js/battle.js':'older rules'});
 const newer=commit({'public/cat-bond/js/battle.js':'newer rules'},old);
 assert.throws(()=>plan(old),/Superseded release candidate/);
 checkPlan(plan(newer),{...off,cat:true,cat_scope:'targeted'});
 count++;console.log('PASS scenario: latest-wins without losing unshipped cumulative changes');
 console.log('PASS:',count,'actual release planner and shell-selector scenarios; zero production traffic.');
}finally{fs.rmSync(root,{recursive:true,force:true});}
