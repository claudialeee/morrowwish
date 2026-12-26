// PR-only gate: diff the proposed merge against its base, never against live production.
// Shared runtime/unknown public paths are deliberately conservative.
export const minis=['elsewhere','tiny-town','flip-dash','parcel-panic','pocket-aquarium'];
export function prScope(paths,catQA=null){
 const out={home:false,dashboard:false,analytics:false,cat:'none',paw:'none',mini:[],policy:false,full:false};
 const cat=[],paw=[],mini=new Set();
 for(const p of paths){
  if(p.startsWith('public/cat-bond/')){cat.push(p);continue;}
  if(p.startsWith('public/pawsibly-innocent/')){paw.push(p);continue;}
  const m=minis.find(s=>p.startsWith('public/'+s+'/'));
  if(m){mini.add(m);continue;}
  if(/^(public\/(index\.html|hub\.css)|scripts\/language-browser-smoke\.mjs)$/.test(p)){out.home=true;continue;}
  if(/^(public\/studio-insights\/|scripts\/test-dashboard-)/.test(p)){out.dashboard=true;continue;}
  // Private-route sources outside the analytics handler's imports (VIP game copies, VIP Starbell, the case collection,
  // the VIP gate) never select the dashboard or analytics suites; every other src/ path still does, worker.js included.
  if(/^src\/(vip-games\/|vip-starbell\/|casefiles-[\w-]+\.js$|vip-access\.js$)/.test(p))continue;
  if(/^(src\/|public\/telemetry\.js$|promotion\/social-metrics-snapshot\.json$|scripts\/test-(analytics|promotion-metrics|social-refresh|social-overlay-count|youtube-native|instagram-native|tiktok-native|bluesky-native))/.test(p)){out.dashboard=out.analytics=true;continue;}
  if(/^(public\/|package(-lock)?\.json$|scripts\/(build-pages|stage-cat-media|stage-starbell-production|discovery|fetch-cat-music|render-social-cards)\.|scripts\/starbell-production-pin\.json$|cloudflare-pages\/wrangler\.jsonc$)/.test(p)){out.full=true;continue;}
  if(/^scripts\/(cat-bond-|check-cat-bond|test-cat-bond)/.test(p)){out.policy=true;continue;}
  if(/^scripts\/(browser-test-pawsibly|check-pawsibly|pawsibly-)/.test(p)){paw.push(p);continue;}
  if(/^(scripts\/|\.github\/workflows\/)/.test(p)){out.policy=true;continue;}
 }
 // Media modifications need a real baseline and status check; for now conservatively
 // use the game gate unless the change is stylesheet-only.
 const gameScope=files=>!files.length?'none':files.every(p=>p.endsWith('.css'))?'layout':'full';
 out.cat=catQA?catQA.scope:gameScope(cat);out.paw=gameScope(paw);
 if(out.full){out.home=out.dashboard=out.analytics=out.policy=true;out.cat=out.paw='full';minis.forEach(m=>mini.add(m));}
 // Protected-route releases change private catalogs, not the public games.
 // Keep their premerge gate focused on syntax, the VIP regression, and build routing.
 const vipFiles=new Set(['.github/workflows/test-release-contracts.yml','docs/xhs-vip-access.md','.github/workflows/deploy-cloudflare.yml','package.json','public/vip/index.html','scripts/build-pages.mjs','scripts/stage-starbell-production.mjs','scripts/stage-starbell-vip.mjs','scripts/test-vip-starbell-echo.mjs','scripts/starbell-vip-pin.json','scripts/release-scope-policy.mjs','scripts/scoped-game-release.mjs','scripts/test-vip-live-assets.mjs','scripts/test-vip-browser-render.mjs','scripts/pr-merge-scope.mjs','scripts/test-pr-merge-scope.mjs','scripts/test-vip-access.mjs','src/vip-access.js','src/worker.js','src/casefiles-access.js','src/casefiles-content.js','scripts/test-casefiles-access.mjs','scripts/test-casefiles-image-width.mjs','scripts/casefiles12-pack.mjs','scripts/test-vercel-static-routing.mjs','scripts/test-starbell-site-entry.mjs','scripts/test-attribution-links.mjs']);
 const privateRoute=p=>vipFiles.has(p)||p.startsWith('src/vip-starbell/')||/^public\/art\/casefiles\/c(0[1-9]|1[0-9]|2[0-4])\.webp$/.test(p)||/^src\/casefiles-(views|payload-[0-9]{2})\.js$/.test(p);
 const caseMixed=p=>/^public\/(flip-dash|parcel-panic)\//.test(p)||p==='scripts/browser-test-pawsibly.mjs'||p==='scripts/mobile-playtest.mjs';
 if(paths.length&&paths.every(privateRoute)){
  out.home=out.dashboard=out.analytics=out.policy=out.full=false;
  out.cat=out.paw='none';mini.clear();
 } else if(paths.some(privateRoute)&&paths.every(p=>privateRoute(p)||caseMixed(p))){
  // Explicitly retain the game checks changed by this release, not all games.
  out.home=out.dashboard=out.analytics=out.full=false;out.policy=true;
  out.cat='none';out.paw=paths.includes('scripts/browser-test-pawsibly.mjs')?'full':'none';
  mini.clear();for(const game of ['flip-dash','parcel-panic'])if(paths.some(p=>p.startsWith('public/'+game+'/')))mini.add(game);
 }
 out.mini=[...mini].sort();return out;
}
