import assert from 'node:assert/strict';
import fs from 'node:fs';
import {bskyPost,bskyOverlay,nativeBlueskySnapshot} from '../src/bluesky-native.js';

const baseline=JSON.parse(fs.readFileSync('promotion/social-metrics-snapshot.json','utf8'));
const did='did:plc:d55banmfpsnzmt35hqmmwha7';
const make=(rkey, likes, reposts)=>({
  author:{did},uri:'at://'+did+'/app.bsky.feed.post/'+rkey,
  embed:{$type:'app.bsky.embed.video#view'}, likeCount:likes,repostCount:reposts,replyCount:0,quoteCount:0
});
const approved=baseline.metricScope.verifiedPosts.filter(p=>p.platform==='bluesky');
assert.ok(approved.length>=3);
const rkey=game=>new URL(approved.find(p=>p.game===game).url).pathname.split('/').at(-1);
const catKey=rkey('cat-bond');
const cat=bskyPost(make(catKey,3,2));
const town=bskyPost(make(rkey('tiny-town'),1,4));
assert.equal(cat.game,'cat-bond');
assert.equal(cat.likes,3);
assert.equal(cat.reposts,2);
assert.ok(cat.url.endsWith('/post/'+catKey));
assert.equal(bskyPost({...make(catKey,3,2),embed:null}),null);
assert.equal(bskyPost({...make(catKey,3,2),author:{did:'did:plc:other'}}),null);
assert.equal(bskyPost(make('3n2notapproved',500,1000)),null);
assert.equal(bskyPost(make('3n2wu5hqa4gl3',900,900)),null,'deleted previous Cat Bond post must never contribute native engagement');
assert.equal(bskyPost(make('3n2wzprxlt63l',900,900)),null,'immediately deleted previous Cat Bond post must be excluded');
const oldCache={platform:'bluesky',game:'cat-bond',url:'https://bsky.app/profile/morrowwishgames.bsky.social/post/3n2rcatbond',publishedAt:'2026-11-22',views:null,likes:999,reposts:999,publicVerified:true,approved:true};
const result=bskyOverlay(baseline,{posts:[cat,town,oldCache],checkedAt:'2026-11-22T20:00:00Z'},'ready');
const bluesky=result.platforms.find(p=>p.id==='bluesky');
assert.equal(bluesky.published,baseline.platforms.find(p=>p.id==='bluesky').published);
assert.equal(bluesky.likes,null);
assert.equal(bluesky.reposts,null);
assert.equal(bluesky.replies,null);
assert.equal(bluesky.quotes,null);
assert.equal(result.nativeBluesky.postMetricsCount,2);
assert.equal(result.nativeBluesky.status,'partial');
assert.equal(result.metricScope.verifiedPosts.find(p=>p.platform==='bluesky'&&p.game==='cat-bond').likes,3);
assert.equal(bluesky.views,null,'Bluesky public likes must not be mislabeled as views');
assert.deepEqual(result.platforms.find(p=>p.id==='tiktok'),baseline.platforms.find(p=>p.id==='tiktok'),'Bluesky must not mutate TikTok totals');
assert.equal(result.metricScope.verifiedPosts.filter(p=>p.platform==='bluesky').length,approved.length);
assert.equal(result.metricScope.verifiedPosts.length,baseline.metricScope.verifiedPosts.length);
assert.equal(bskyOverlay(result,{posts:[cat,town]},'ready').metricScope.verifiedPosts.length,baseline.metricScope.verifiedPosts.length,'refresh replaces, not duplicates, old values');
const failed=await nativeBlueskySnapshot({DB:{prepare(){throw Error('not available')}}},baseline);
assert.equal(failed.nativeBluesky.status,'storage_error');
assert.deepEqual(failed.platforms.find(p=>p.id==='tiktok'),baseline.platforms.find(p=>p.id==='tiktok'),'Bluesky storage failure must not mutate TikTok');
console.log('Bluesky native engagement: identity, campaign matching, accurate public reactions, isolation and fail-safe verified.');
