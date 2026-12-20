import fs from 'node:fs';
import path from 'node:path';
import { generateDiscovery } from './discovery.mjs';
import { stageCatMedia } from './stage-cat-media.mjs';
import { generateSocialCards } from './render-social-cards.mjs';
import { execFileSync } from 'node:child_process';
import { planVipGames, embedVipGames, writeVipGames, assertVipGameBlobs } from './stage-vip-games.mjs';
import { stageStarbellProduction, stageStarbellVip, assertPagesAssetBudget, assertVipStaticIsolation, newVipStore, workerRouteIncludes, routeInvokesWorker } from './stage-starbell-production.mjs';

const base = process.cwd(),workerOnly=process.argv.includes('--worker-only');
if (!workerOnly&&!fs.existsSync('public/audio/cat-happy-clappy.ogg'))
  execFileSync('bash',['scripts/fetch-cat-music.sh'],{stdio:'inherit'});
const out = path.join(base, 'cloudflare-pages', workerOnly?'worker-check':'public');
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
if(!workerOnly)fs.cpSync(path.join(base, 'public'), out, { recursive: true });


// Publish a stable, version-independent preview manifest for the private
// creative-review landing page. Only use fully rendered local assets.
const promoRoot = workerOnly?path.join(base,'public','promo'):path.join(out, 'promo');
if(!workerOnly){
const reviewVersions = fs.readdirSync(promoRoot)
  .map(name => ({ name, match: /^v(\d+)-review\.json$/.exec(name) }))
  .filter(v => v.match)
  .sort((a, b) => Number(b.match[1]) - Number(a.match[1]));
let latestReview = null;
for (const item of reviewVersions) {
  const data = JSON.parse(fs.readFileSync(path.join(promoRoot, item.name), 'utf8'));
  if (!Array.isArray(data.trailers) || data.trailers.length !== 7) continue;
  const hasFiles = data.trailers.every(entry =>
    [entry.video, entry.poster].every(url => {
      if (typeof url !== 'string' || !url.startsWith('/promo/') || url.includes('..')) return false;
      const file = path.join(out, url.slice(1));
      return fs.existsSync(file) && fs.statSync(file).size > 0;
    }));
  if (!hasFiles) continue;
  latestReview = { ...data, latestPreviewPath: '/promo/review/', latestVersion: 'V' + item.match[1] };
  fs.writeFileSync(path.join(promoRoot, 'latest-review.json'), JSON.stringify(latestReview, null, 2) + '\n');
  console.log('Latest seven-game trailer preview: ' + latestReview.latestVersion);
  break;
}
if (!latestReview) throw new Error('No fully rendered seven-game trailer review manifest is available');
}


// Use the approved publication ledger for permalinks only. All numbers come
// from native providers at runtime.
const campaignDate = '2026-11-22';
const release = JSON.parse(fs.readFileSync(path.join(promoRoot, 'social-release-status.json'), 'utf8'));
const nativePlatforms = ['youtube', 'tiktok', 'instagram', 'bluesky'];
const approvedGames = release.games.filter(game => game.approved === true);
const approvedPosts = nativePlatforms.flatMap(platform => approvedGames.map(game => ({
  platform, game: game.slug, url: game.socialUrls?.[platform],
  publishedAt: game.publishedAt || campaignDate, approved: true, publisherCompleted: true, publicVerified: game.socialVerification?.[platform]?.publicVerified === true
})));
if (approvedGames.length !== 8 || new Set(approvedGames.map(game => game.slug)).size !== 8 ||
    approvedPosts.some(post => typeof post.url !== 'string' || !post.url.startsWith('https://')) ||
    new Set(approvedPosts.map(post => post.url)).size !== 32) {
  throw Error('Expected 32 unique approved publication links across active campaigns');
}
const metricsSnapshot = JSON.parse(fs.readFileSync(path.join(base, 'promotion', 'social-metrics-snapshot.json'), 'utf8'));
if (!Array.isArray(metricsSnapshot.publicationRounds?.rounds) ||
    metricsSnapshot.publicationRounds.rounds.length !== 3 ||
    metricsSnapshot.publicationRounds.rounds[0].status !== 'deleted' ||
    metricsSnapshot.publicationRounds.rounds[1].status !== 'active') {
  throw Error('The deleted morning round and active evening repost must remain separately recorded');
}
const social = {
  platforms: [{id:'itch'}, ...nativePlatforms.map(id => ({id, published: approvedGames.length}))],
  metricScope: {type:'approved-short-videos-only', campaignStart:campaignDate, historicalExcluded:true,
    activeApprovedPosts:approvedPosts.length, verifiedPosts:approvedPosts},
  publicationRounds: metricsSnapshot.publicationRounds
};
const nativeHelpers = ['social-native.js','social-schedule.js'].map(file=>
  fs.readFileSync(path.join(base,'src',file),'utf8').replace(/^export /gm,'')).join('\n');
const tiktokNative=fs.readFileSync(path.join(base,'src','tiktok-native.js'),'utf8')
  .replace(/^export /gm,'').replace(/^import .*"\.\/social-native\.js";\n/gm,'');
const blueskyNative=fs.readFileSync(path.join(base,'src','bluesky-native.js'),'utf8')
  .replace(/^export /gm,'').replace(/^import .*"\.\/social-native\.js";\n/gm,'');
const youtubeNative=fs.readFileSync(path.join(base,'src','youtube-native.js'),'utf8')
  .replace(/^export /gm,'').replace(/^import .*"\.\/social-native\.js";\n/gm,'');
const instagramNative=fs.readFileSync(path.join(base,'src','instagram-native.js'),'utf8')
  .replace(/^export /gm,'').replace(/^import .*"\.\/social-native\.js";\n/gm,'');
const checkpointHelper=fs.readFileSync(path.join(base,'src','analytics-checkpoint.js'),'utf8').replace(/^export /gm,'');
const analytics = 'const SOCIAL_CAMPAIGN='+JSON.stringify(social)+';\n'
  + checkpointHelper+'\n'
  + nativeHelpers+'\n'
  + tiktokNative+'\n'
  + blueskyNative+'\n'
  + youtubeNative+'\n'
  + instagramNative+'\n'
  + fs.readFileSync(path.join(base, 'src', 'analytics.js'), 'utf8')
    .replace('import {authorizedSocialSchedule} from "./social-schedule.js";','')
    .replace('import {checkpointState,loadAnalyticsCheckpoint} from "./analytics-checkpoint.js";','')
    .replace('import {nativeTikTokRoute,nativeTikTokSnapshot} from "./tiktok-native.js";','')
    .replace('import {nativeBlueskySnapshot} from "./bluesky-native.js";','')
    .replace('import {nativeYouTubeSnapshot,nativeYouTubeRoute} from "./youtube-native.js";','')
    .replace('import {nativeInstagramSnapshot,nativeInstagramRoute} from "./instagram-native.js";','')
    .replace('export async function api', 'async function api');
// Fresh unguessable VIP store per build: only _worker.js knows where the VIP bundle is.
const vipStore = newVipStore();
const vipStorePlaceholder = 'const VIP_STARBELL_STORE = "/vipstore/unbuilt/";';
const vipAccessSource = fs.readFileSync(path.join(base, 'src', 'vip-access.js'), 'utf8').replace(/^export /gm, '');
if (vipAccessSource.split(vipStorePlaceholder).length !== 2) throw new Error('VIP store placeholder must appear exactly once in src/vip-access.js');
// Isolated VIP game copies: keyed blobs in the same store, mapped only inside _worker.js.
const vipGames = planVipGames(path.join(base, 'src', 'vip-games'));
const vipAccess = embedVipGames(vipAccessSource.replace(vipStorePlaceholder, 'const VIP_STARBELL_STORE = ' + JSON.stringify('/' + vipStore + '/') + ';'), vipGames);
const router = fs.readFileSync(path.join(base, 'src', 'worker.js'), 'utf8')
  .replace('import {api} from "./analytics.js";', '')
  .replace('import {handleVipRequest} from "./vip-access.js";', '');
if (!analytics.includes('async function api') || !router.includes('ASSETS.fetch')) {
  throw new Error('Unexpected worker source: check the Pages build script before deploying.');
}
const casefilesDir=path.join(base,'src');
const casefilesPayloads=fs.readdirSync(casefilesDir).filter(file=>/^casefiles-payload-[0-9]{2}\.js$/.test(file)).sort();
if(!casefilesPayloads.length)throw Error('Missing protected casefiles payloads');
const casefilesSources=['casefiles-access.js','casefiles-views.js',...casefilesPayloads,'casefiles-content.js'].map(name=>fs.readFileSync(path.join(casefilesDir,name),'utf8').replace(/^import [^\n]+;\s*$/gm,'').replace(/^export /gm,'')).join('\n');
const casefilesRouter=router.replace('import {handleCasefilesRequest} from "./casefiles-access.js";','').replace('import {CASEFILES_CONTENT} from "./casefiles-content.js";','').replace('import {CASEFILES_VIEWS} from "./casefiles-views.js";','');
fs.writeFileSync(path.join(out, '_worker.js'), analytics + '\n' + vipAccess + '\n' + casefilesSources + '\n' + casefilesRouter);
if(workerOnly){console.log('Built protected Worker only, without game asset staging');process.exit(0);}

// Pages advanced mode otherwise invokes the Worker for static files as well.
// Keep only routes with genuine server-side behavior. Homepage cache policy
// and the empty analytics shim are static; neither needs a Worker.
const workerRoutes = {
  version: 1,
  include: workerRouteIncludes,
  exclude: []
};
fs.writeFileSync(path.join(out, '_routes.json'), JSON.stringify(workerRoutes, null, 2) + '\n');
// Match the old Worker cache policy without executing it for static requests.
const headerPath=path.join(out,'_headers');
const oldHeaders=fs.existsSync(headerPath)?fs.readFileSync(headerPath,'utf8'):'';
fs.writeFileSync(headerPath,oldHeaders.trimEnd()+'\n'+['/','/index.html','/zh-site.js'].map(route=>route+'\n  ! Cache-Control\n  Cache-Control: no-store, max-age=0').join('\n')+'\n');
const shim=path.join(out,'_vercel','insights','script.js');
fs.mkdirSync(path.dirname(shim),{recursive:true});
fs.writeFileSync(shim,'');
const invokes=routeInvokesWorker;
for(const p of ['/','/index.html','/zh-site.js','/_vercel/insights/script.js','/hub.css','/telemetry.js','/cat-bond/assets/a.webp','/pawsibly-innocent/game.js','/starbell/','/starbell/assets/a.webp','/starbell/js/main.js','/starbell/release-version.json','/release-version.json']){
 if(invokes(p))throw Error('Static route triggers Worker: '+p);
}
for(const p of ['/api/session','/api/summary','/go/youtube','/starbell','/starbell/_api/cloud-save','/vip/','/vip/auth','/vip/status','/vip/content/cat-bond/index.html','/vip/content/starbell/','/vip/_starbell/index.html','/%76ip/_starbell/','/vi%70/_starbell/','/vip%2F_starbell/','//vip/_starbell/','/vipstore','/vipstore/0123456789abcdef0123456789abcdef/index.html','/%76ipstore/0123456789abcdef0123456789abcdef/','/v%69pstore/x/','/casefiles','/casefiles/','/casefiles/empty-wedding-boat/','/casefiles/empty-wedding-boat/start.html','/casefiles/empty-wedding-boat/unlock','/casefiles/empty-wedding-boat/a.html','/casefiles/empty-wedding-boat/b.html','/casefiles/unlock','/casefiles/library/','/casefiles/c24/a.html','/casefiles10','/casefiles10/','/casefiles10/library/','/casefiles10/c22/a.html']){
 if(!invokes(p))throw Error('Required dynamic route bypasses Worker: '+p);
}
console.log('Built Cloudflare Pages assets; static routes do not invoke Worker.');

await stageStarbellProduction(out);
await stageStarbellVip(out, vipStore);
writeVipGames(out, vipStore, vipGames);
// Trial remains a public, local-save playtest; media stays CDN-cacheable.
const trialHeaders=['/starbell/*\n  X-Robots-Tag: noindex, nofollow\n  Cache-Control: no-cache',
  ...['webp','png','jpg','jpeg','gif','avif','svg','ogg','mp3','wav','woff2'].map(ext=>'/starbell/*.'+ext+'\n  ! Cache-Control\n  Cache-Control: public, max-age=300'),
  ...['/starbell/','/starbell/index.html','/starbell/release-version.json','/starbell/preview-version.json'].map(route=>route+'\n  ! Cache-Control\n  Cache-Control: no-store')];
fs.appendFileSync(headerPath,'\n'+trialHeaders.join('\n')+'\n');
// Stable artwork URLs can be replaced in-place. Keep a short browser TTL;
// Cloudflare Pages deduplicates uploads by content and serves them at the edge.
// Never mark these mutable filenames immutable.
const catMediaHeaders=['cat-bond','pawsibly-innocent','art','audio','icons'].flatMap(game=>
  ['webp','png','jpg','jpeg','gif','avif','svg','ogg','mp3','wav','woff2'].map(ext=>
    '/'+game+'/*.'+ext+'\n  ! Cache-Control\n  Cache-Control: public, max-age=300, must-revalidate'));
fs.appendFileSync(headerPath,'\n'+catMediaHeaders.join('\n')+'\n');
await generateSocialCards(out);
generateDiscovery(out);
// Static media staging must never change the protected Worker or dynamic routes.
const protectedBefore=['_worker.js','_routes.json'].map(name=>fs.readFileSync(path.join(out,name)));
stageCatMedia(out);
for(const [i,name] of ['_worker.js','_routes.json'].entries())if(!protectedBefore[i].equals(fs.readFileSync(path.join(out,name))))throw Error('Media staging changed protected output: '+name);
const siteSha=process.env.GITHUB_SHA||'local-build';
const gameShas=process.env.MW_GAME_SHAS?JSON.parse(process.env.MW_GAME_SHAS):{'cat-bond':siteSha,'pawsibly-innocent':siteSha};
if(process.env.MW_GAME_SHAS&&['cat-bond','pawsibly-innocent'].some(g=>!(/^[0-9a-f]{40}$/).test(gameShas[g]||'')))throw Error('Invalid independent game source pins');
fs.writeFileSync(path.join(out,'release-version.json'),JSON.stringify({sha:siteSha,gameShas})+'\n');

assertVipStaticIsolation(out, vipStore);
assertVipGameBlobs(out, vipStore, vipGames);
assertPagesAssetBudget(out);

