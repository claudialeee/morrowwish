import assert from 'node:assert/strict';
import {socialOverlay} from '../src/social-native.js';
for(const count of [1,2,8,11,17]){
 const games=Array.from({length:count},(_,i)=>'game-'+i);
 const posts=games.map((game,i)=>({platform:'youtube',game,url:'https://www.youtube.com/shorts/fixture-'+i,publishedAt:'2026-11-22',approved:true,views:null}));
 const base={platforms:[{id:'youtube',published:count,views:null}],metricScope:{verifiedPosts:posts,activeApprovedPosts:posts.length}};
 const config={id:'youtube',name:'nativeYouTube',source:'fixture',metrics:['views','likes','comments'],approvedGames:games,isApproved:p=>posts.some(q=>q.game===p.game&&q.url===p.url)};
 const readings=posts.map((p,i)=>({...p,views:i,likes:0,comments:0}));
 const state={posts:readings,checkedAt:'2026-12-01'};
 const run=(data=base,observations=state)=>socialOverlay(data,observations,'ready',config);
 const full=run();
 assert.equal(full.nativeYouTube.expectedPosts,count);
 assert.equal(full.nativeYouTube.status,'ready');
 assert.equal(full.platforms[0].views,readings.reduce((n,p)=>n+p.views,0));
 assert.equal(full.platforms[0].likes,0);
 assert.equal(run(base,{...state,posts:readings.slice(0,-1)}).platforms[0].views,null);
 assert.equal(run(base,{...state,posts:[...readings,{...readings[0],url:'https://www.youtube.com/shorts/deleted',views:99999}]}).platforms[0].views,full.platforms[0].views);
 const incomplete=structuredClone(base);incomplete.metricScope.verifiedPosts.pop();
 assert.equal(run(incomplete).nativeYouTube.status,'partial');
 assert.equal(run(incomplete).platforms[0].views,null);
 const extra=structuredClone(base);extra.platforms[0].published++;
 assert.equal(run(extra).platforms[0].views,null);
 assert.equal(base.platforms[0].views,null);
}
console.log('PASS variable campaign size, completeness, stale/unknown IDs, missing ledger receipts and zero vs null');
