import fs from 'node:fs';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {validCampaignPost} from './social-campaign-validation.mjs';
const snap=JSON.parse(fs.readFileSync('promotion/social-metrics-snapshot.json','utf8'));
const release=JSON.parse(fs.readFileSync('public/promo/social-release-status.json','utf8'));
const hosts={youtube:['youtube.com','youtu.be'],tiktok:['tiktok.com'],instagram:['instagram.com'],bluesky:['bsky.app']};
const platforms=Object.keys(hosts);
const allPosts=snap.metricScope.verifiedPosts;
assert.ok(allPosts.length>0,'active snapshot cannot be empty');
assert.equal(snap.metricScope.activeApprovedPosts,allPosts.length);
assert.equal(new Set(allPosts.map(p=>p.url)).size,allPosts.length,'duplicate publication URLs');
for(const p of allPosts)assert.ok(validCampaignPost(p,release,platforms,hosts),'invalid campaign receipt or native metric: '+p.url);
for(const platform of platforms){
 const expected=release.games.filter(g=>g.approved===true&&g.social?.[platform]==='published'&&g.socialUrls?.[platform]).map(g=>g.socialUrls[platform]);
 const actual=allPosts.filter(p=>p.platform===platform);
 assert.deepEqual(actual.map(p=>p.url).sort(),expected.sort(),platform+' snapshot must retain each approved published URL');
 const row=snap.platforms.find(p=>p.id===platform);
 assert.ok(row,platform+' aggregate row missing');
 const evidence=row.publicationEvidence;
 const extraProfileCount=platform==='tiktok'&&evidence?.source==='vidIQ-public-profile'&&Number.isSafeInteger(evidence.videoCount)&&evidence.videoCount>=actual.length;
 assert.equal(row.published,extraProfileCount?evidence.videoCount:actual.length,platform+' published count must reconcile');
 const complete=actual.length>0&&actual.length===row.published&&actual.every(p=>Number.isSafeInteger(p.views));
 assert.equal(row.views,platform!=='bluesky'&&complete?actual.reduce((n,p)=>n+p.views,0):null,platform+' complete verified views or explicitly unknown');
}
assert.equal(snap.accountOverview,undefined,'historical promo summaries must never ship');
assert.equal(snap.metricScope.campaignStart,'2026-11-22','preserve reporting baseline');
const rounds=snap.publicationRounds?.rounds||[];
assert.equal(new Set(rounds.map(r=>r.id)).size,rounds.length,'publication rounds are unique');
const firstRound=rounds.find(x=>x.id==='morning-first');
assert.equal(firstRound?.status,'deleted','morning round must be marked deleted');
assert.equal(firstRound?.posts.length,28,'all 28 deleted first-round posts must remain archived');
assert.deepEqual([
 firstRound.platforms.youtube.views,firstRound.platforms.instagram.views,
 firstRound.platforms.tiktok.views,firstRound.platforms.bluesky.likes,
 firstRound.platforms.bluesky.reposts
],[458,363,94,14,14],'first-round last observed native metrics must be preserved');

assert.ok(allPosts.every(p=>!firstRound.posts.some(old=>old.url===p.url)),'deleted first-round URLs never enter active allowlist');
assert.ok(rounds.some(r=>r.id==='evening-repost'),'retain the original evening campaign evidence');
assert.ok(!JSON.stringify(snap).includes('instagram-historical'),'legacy posts absent from snapshot');
// Existing dashboard presentation contracts remain; no mutable provider IDs,
// view/like counts, or number of current campaigns are pinned here.
const dashboard=fs.readFileSync('public/studio-insights/index.html','utf8');
assert.ok(dashboard.includes('id="video-detail-rows"'),'per-game detail table present');
assert.ok(!dashboard.includes('id="games-total"')&&!dashboard.includes('gamesTrackedTotal')&&!dashboard.includes('gamesTotalNote'),
 'per-game metrics must not render an aggregate row');
assert.ok(dashboard.includes('colVisitStart:"访问开玩率"')&&dashboard.includes('colStartFinish:"开玩结算率"')&&
 dashboard.includes('colVisitFinish:"访问结算率"'),
 'per-game conversion headers must use concise labels without arrows or parentheses');
assert.ok(dashboard.includes("verifiedPlatforms=['youtube','instagram','tiktok','bluesky']")&&dashboard.includes('<th>Bluesky</th>'),
 'Bluesky must be a single column in the same per-game platform table');
assert.ok(!dashboard.includes('id="bluesky-engagement-rows"'),
 'separate Bluesky engagement table must stay removed');
assert.ok(dashboard.includes("platform==='bluesky'?['likes','reposts','replies','quotes']"),
 'Bluesky cells must use interaction counts, never views');
assert.ok(dashboard.includes('id="archived-first-round"')&&dashboard.includes('id="archived-first-round-rows"'),
 'deleted first-round metrics must have their own independent archive frame');
for(const key of ['roundPosts','roundViews','roundLikes','roundComments','roundReposts','roundReplies','roundQuotes','roundCaptured'])
 assert.equal((dashboard.match(new RegExp(key+':"','g'))||[]).length,2,key+' must have zh/en labels');
assert.ok(dashboard.includes('id="archived-first-round-posts"'),
 'all 28 first-round post readings must be inspectable by game and platform');
assert.ok(!dashboard.includes('roundHistoryFirst')&&!dashboard.includes('roundHistorySecond'),
 'the deleted/current comparison table must stay removed');
assert.ok(dashboard.indexOf('metricCard(t("statPv")')<dashboard.indexOf('metricCard(t("statHome")'),
 'homepage views must immediately follow overall pageviews');
const build=fs.readFileSync('scripts/build-pages.mjs','utf8');
assert.ok(build.includes('publicationRounds: metricsSnapshot.publicationRounds'),
 'private dashboard Worker must receive the archived round history');
assert.ok(dashboard.includes("post[timestampKey]&&Number.isSafeInteger(post[key])"),'unknown views blank, not zero');
assert.ok(dashboard.includes('igNativePosts.length'), 'partial Instagram provider totals must show verified coverage');
assert.ok(dashboard.includes("p.checkedAt&&"), 'partial Instagram totals must exclude missing native readings');
assert.ok(dashboard.includes("posts.find(p=>p.platform===platform&&p.game===id)"),'individual game/medium cells');
assert.ok(!dashboard.includes('id="native-account-overview"'),'old and duplicate promo overview hidden permanently');
assert.ok(!dashboard.includes('instagram-historical')&&!dashboard.includes('Nov 20 old Reels'),'no historical promo presentation');
assert.ok(!dashboard.includes('pulse.accountOverview'),'old promo metrics never read by dashboard');
const liveChannels=['itch','youtube','tiktok','instagram','bluesky'];
assert.ok(liveChannels.every(id=>snap.platforms.some(x=>x.id===id)),'retain live social channels');
assert.equal(new Set(snap.platforms.map(x=>x.id)).size,snap.platforms.length,'platform rows must be unique');
const channelMatch=dashboard.match(/const\s+fallbackIds\s*=\s*(\[[^\]]+\])/);
assert.ok(channelMatch,'channel list missing');
const channels=vm.runInNewContext(channelMatch[1]);
assert.ok([...liveChannels,'gamepix'].every(id=>channels.includes(id)),'published attribution channels remain visible');
assert.equal(channels.at(-1),'itch','itch.io ordered last');
assert.equal(new Set(channels).size,channels.length,'channel rows must be unique');
assert.ok(dashboard.includes("reportedPlatforms.filter(p=>platformIds.has(p.id))"), 'only approved live channels can appear in reported channel rows');
// The rendered channel order is covered by test-dashboard-sorting.mjs; do not pin its sort implementation.
assert.ok(dashboard.includes("if(!platforms.some(p=>p.id==='gamepix'))platforms.push({id:'gamepix',priority:'',views:null,published:null});"),'GamePix attribution-only row stays available without inventing native views');
assert.ok(dashboard.includes("gamepix:['gamepix','gamepix.com']"),'GamePix attribution aliases retained');
assert.ok(dashboard.includes("itch:['itch','itch.io','itchio','itch.zone']"),'Cat Bond itch.io old UTM alias cannot disappear');
for(const name of ['crazygames','kongregate','search'])assert.ok(!snap.platforms.some(p=>p.id===name),'future channel not stored: '+name);
for(const keyword of ['id="future-channels"','id="future-channel-list"','channelFuture:', 'Poki:', 'GamePix:', 'GameDistribution:', 'tiktok-native-status', 'nativeTikTokNeedsApp:', 'Connect TikTok account'])assert.ok(!dashboard.includes(keyword),'future work must not appear in dashboard: '+keyword);
const inline=dashboard.match(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/i)?.[1];
assert.doesNotThrow(()=>new vm.Script(inline),'dashboard script parses');
console.log('Direct connected-platform snapshot reconciled dynamically; initial publication coverage preserved and historical video views excluded.');




// The provider-side allowlists are an independent integration boundary: every
// current approved publication must be queried, and deleted IDs must not return.
for(const [platform,constant] of Object.entries({youtube:'YT_APPROVED',instagram:'IG_APPROVED',tiktok:'TK_APPROVED',bluesky:'BSKY_APPROVED'})){
 const source=fs.readFileSync('src/'+platform+'-native.js','utf8');
 const literal=source.match(new RegExp('const\\s+'+constant+'\\s*=\\s*(\\{[^}]+\\})'))?.[1];
 assert.ok(literal,'Missing native allowlist: '+platform);
 const actual=JSON.parse(JSON.stringify(vm.runInNewContext('('+literal+')')));
 const expected=Object.fromEntries(allPosts.filter(p=>p.platform===platform).map(p=>[p.game,new URL(p.url).pathname.split('/').filter(Boolean).at(-1)]));
 assert.deepEqual(actual,expected,platform+' native provider IDs must match current approved publication receipts');
}
