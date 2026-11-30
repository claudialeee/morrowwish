// Local end-to-end contract for the D1-bound analytics handler.
// No production events, API secrets or internet access are used.
import assert from 'node:assert/strict';
// Exercise the REAL deployed ESM handler, including its imported native
// routes. Rewriting an ESM module as new Function() breaks on genuine imports
// and does not faithfully test production module loading.
const {api}=await import('../src/analytics.js');
const games=['pawsibly-innocent','tiny-town','elsewhere','flip-dash','parcel-panic','pocket-aquarium','cat-bond'];
const rows=[];
let lastId=0;
const nextId=()=>lastId=Math.max(lastId,...rows.map(r=>r.id||0))+1;
const DB={prepare(sql){
 let args=[];
 return {
  bind(...v){args=v;return this},
  async run(){
   if(sql.startsWith('INSERT INTO events'))rows.push({category:args[0],day:args[1],ts:args[2],game:args[3],visitor:args[4],view_id:args[5],run_id:args[6],event_name:args[7],kind:args[8],payload:args[9],id:nextId()});
   else if(sql.startsWith("DELETE FROM events WHERE category IN")){const before=rows.length;for(let i=rows.length-1;i>=0;i--)if(['arcade','elsewhere','diagnostic'].includes(rows[i].category))rows.splice(i,1);return {success:true,meta:{changes:before-rows.length}}}
   else if(sql.startsWith('DELETE FROM events')){for(let i=rows.length-1;i>=0;i--)if(rows[i].category===args[0]&&rows[i].view_id===args[1])rows.splice(i,1)}
   else throw Error('Unexpected SQL run '+sql);
   return {success:true}
  },
  async first(){
   if(sql==='SELECT MAX(id) AS high FROM events')return {high:Math.max(0,...rows.map(r=>r.id))};
   if(sql.startsWith('SELECT (SELECT MAX(id) FROM events)'))return {high:Math.max(0,...rows.map(r=>r.id)),anchor_exists:rows.some(r=>r.id===args[0])?1:0};
   assert.match(sql,/SELECT id FROM events/);
   return rows.find(r=>r.category===args[0]&&r.view_id===args[1])||null;
  },
  async all(){
   if(sql.includes('FROM events NOT INDEXED WHERE id>?'))return {results:rows.filter(r=>r.id>args[0]&&r.id<=args[1]&&r.category===args[2]&&r.ts>=args[3]).sort((a,b)=>a.id-b.id).slice(0,400)};
   if(sql.startsWith('SELECT id,category,day,game,ts,visitor,view_id,run_id,event_name,kind,payload FROM events WHERE category=? AND ts>=? AND (ts,id)<(?,?)')){
     return {results:rows.filter(r=>r.category===args[0]&&Number(r.ts)>=Number(args[1])&&(Number(r.ts)<Number(args[2])||(Number(r.ts)===Number(args[2])&&Number(r.id)<Number(args[3])))).sort((a,b)=>Number(b.ts)-Number(a.ts)||b.id-a.id).slice(0,400)};
    }
    if(sql.startsWith('SELECT kind,payload FROM events'))return {results:rows.filter(r=>r.category===args[0]&&r.view_id===args[1]).sort((a,b)=>a.id-b.id)};
   if(sql.includes('WITH page_visits AS')){
    const counts=new Map();
    const sessions=rows.filter(r=>r.category==='arcade'&&r.game==='cat-bond'&&r.kind==='session'&&r.day>=args[1]);
    const states=new Map();
    for(const r of sessions){const v=JSON.parse(r.payload||'{}'),z=states.get(r.view_id)||{started:0,finished:0};if(Number(v.starts)>0)z.started=1;if(Number(v.ends)>0)z.finished=1;states.set(r.view_id,z);}
    for(const r of rows.filter(r=>r.category==='arcade'&&r.game==='cat-bond'&&r.kind==='visit'&&r.day>=args[0])){
     const z=counts.get(r.day)||{day:r.day,rawVisits:0,keys:new Set()};
     z.rawVisits++;z.keys.add(r.view_id||'visit-row:'+r.id);counts.set(r.day,z);
    }
    return {results:[...counts.values()].sort((a,b)=>a.day.localeCompare(b.day)).map(x=>({
     day:x.day,rawVisits:x.rawVisits,pageviews:x.keys.size,
     startedViews:[...x.keys].filter(id=>states.get(id)?.started).length,
     finishedViews:[...x.keys].filter(id=>states.get(id)?.started&&states.get(id)?.finished).length
    }))};
   }
   if(sql.startsWith('SELECT MIN(day) AS firstDay')){
    const visits=rows.filter(r=>r.category==='arcade'&&r.game==='cat-bond'&&r.kind==='visit');
    const days=visits.map(r=>r.day).sort();
    return {results:[{firstDay:days[0]||null,lastDay:days.at(-1)||null,rawVisits:visits.length,
     pageviews:visits.length}]};
   }
   assert.match(sql,/SELECT category,day,game/);
   return {results:rows.filter(r=>r.category===args[0]&&r.day>=args[1]).sort((a,b)=>b.id-a.id)};
  }
 }
}};
const env={DB,ARCADE_ANALYTICS_KEY:'local-test-key-not-a-secret',ANALYTICS_CACHE_MS:'0'};
const req=(route,data)=>new Request('https://morrowwish.pages.dev'+route,{
 method:'POST',headers:{'Content-Type':'text/plain'},body:JSON.stringify(data)
});
for(let i=0;i<games.length;i++){
 const g=games[i],viewId='test-view-'+g;
 for(const event of [
  {kind:'visit',game:g,viewId,visitor:'test-visitor',utmSource:g==='cat-bond'?'itchio':'bluesky',source:'external',trackingVersion:g==='cat-bond'?11:undefined},
  {kind:'session',game:g,viewId,visitor:'test-visitor',starts:1,ends:1,completion:1,seconds:42,utmSource:g==='cat-bond'?'itchio':'bluesky',
 seq:g==='cat-bond'?0:undefined,
 signals:g==='cat-bond'?{bond_enter:1,bond_battle_start_v2:1,bond_battle_end_v2:1}:undefined}
 ]){
  const result=await api(req('/api/session',event),env);
  assert.equal(result.status,202,g+' visit or session write');
 }
 const probe='mw-qa-'+['00000000','0000','4000','8000',String(i).padStart(12,'0')].join('-');
 const smoke=await api(req('/api/session',{kind:'visit',game:g,viewId:probe,visitor:'qa',smokeProbe:'mw-qa-v1'}),env);
 assert.equal(smoke.status,202,g+' probe write');
 assert.equal(rows.find(x=>x.view_id===probe).category,'diagnostic',g+' isolated');
 const smokeFinish=await api(req('/api/session',{kind:'session',game:g,viewId:probe,visitor:'qa',smokeProbe:'mw-qa-v1',starts:1,ends:1}),env);
 assert.equal(smokeFinish.status,202,g+' diagnostic start and finish write');
 const checked=await api(new Request('https://morrowwish.pages.dev/api/diagnostic-check?probe='+probe),env);
 assert.deepEqual(await checked.json(),{recorded:true,sessionRecorded:true,startRecorded:true,endRecorded:true,removed:true},g+' completed run read and clean');
 assert.equal(rows.find(x=>x.view_id===probe),undefined,g+' probe cleanup');
}
for(const g of ['flip-dash','parcel-panic']){
 const id='test-abandoned-'+g;
 for(const evt of [
  {kind:'visit',game:g,viewId:id,visitor:'test-visitor',utmSource:'bluesky',source:'external'},
  {kind:'session',game:g,viewId:id,visitor:'test-visitor',starts:1,ends:0,abandons:1,seconds:9,utmSource:'bluesky'}
 ]){
  const response=await api(req('/api/session',evt),env);
  assert.equal(response.status,202,g+' abandoned-run write');
 }
}
// A refresh/reopen can produce another visit row with the same view_id.
const originalBondVisit=rows.find(x=>x.game==='cat-bond'&&x.kind==='visit');
rows.push({...originalBondVisit,id:nextId()});
// Duplicate delivery of the same incremental session must not inflate counts.
const oldSession=rows.find(x=>x.game==='cat-bond'&&x.kind==='session');
rows.push({...oldSession,id:nextId()});
const bad=await api(new Request('https://morrowwish.pages.dev/api/diagnostic-check?probe=bad'),env);
assert.equal(bad.status,400,'invalid diagnostic token must be rejected');
// Simulate a browser event stored under the next UTC date but still on the
// previous Pacific calendar day (Nov 22, 16:30 PT).
const boundaryVisit=rows.find(r=>r.category==='arcade'&&r.game==='cat-bond'&&r.kind==='visit');
assert.ok(boundaryVisit,'boundary visit fixture exists');
boundaryVisit.day='2026-11-23';
boundaryVisit.ts=Date.parse('2026-11-23T00:30:00.000Z');
const auth=await api(new Request('https://morrowwish.pages.dev/api/summary?days=1'),env);
assert.equal(auth.status,401,'real dashboard must remain password protected');
const response=await api(new Request('https://morrowwish.pages.dev/api/summary?days=1',{headers:{'x-analytics-key':env.ARCADE_ANALYTICS_KEY}}),env);
assert.equal(response.status,200);
const summary=await response.json();
assert.equal(summary.byDay.find(r=>r.day==='2026-11-22')?.pageviews,1,
 'UTC Nov 23 event at 16:30 PT must be grouped into Nov 22 Pacific day');
for(const g of games){
 const row=summary.byGame.find(x=>x.game===g);
 const endless=g==='flip-dash'||g==='parcel-panic';
 assert.equal(row?.starts,endless?2:1,g+' all starts counted');
 assert.equal(row?.ends,1,g+' finished run counted');
 assert.equal(row?.abandons,endless?1:0,g+' abandoned runs never count as completions');
 assert.equal(row?.pageviews,g==='cat-bond'?2:endless?2:1,g+' raw page loads counted');
}
assert.equal(summary.byChannel.find(x=>x.source==='bluesky')?.starts,8,'unrelated referral starts');
const bond=summary.byGame.find(x=>x.game==='cat-bond');
assert.deepEqual([bond?.historicalVisitFunnel?.pageviews,bond?.historicalVisitFunnel?.startedViews,bond?.historicalVisitFunnel?.finishedViews],[1,1,1],'Joined all-version visit funnel');
assert.equal(bond?.conversion?.pageviews,1,'V2 denominator is the new cohort only');
assert.equal(bond?.conversion?.startedViews,1,'V2 starts count page entry');
assert.equal(bond?.conversion?.finishedViews,1,'V2 finishes count distinct pages');
assert.equal(bond?.signals.bond_battle_start_v2,1,'duplicate seq cannot inflate battles');
assert.equal(bond?.signals.bond_battle_end_v2,1,'duplicate seq cannot inflate results');
for(const g of summary.byGame.filter(g=>g.game!=='hub')){
 assert.equal(g.conversion.pageviews,g.game==='cat-bond'?1:g.pageviews,
   g.game+' conversion denominator uses distinct page visits, not raw refresh pageviews');
 assert.equal(g.conversion.visitStart,100,g.game+' visit to play');
 // Flip Dash and Parcel Panic include one extra abandoned visit/run, so
 // completion conversion is correctly 1/2, not a fabricated 100%.
 const withAbandoned=g.game==='flip-dash'||g.game==='parcel-panic';
 assert.equal(g.conversion.startFinish,withAbandoned?50:100,g.game+' play to finish');
 assert.equal(g.conversion.visitFinish,withAbandoned?50:100,g.game+' visit to finish');
}
// Legacy rare encounters vs captures: the old 4/57 events must remain in
// historical reporting but never be mistaken for V2 same-funnel conversions.
for(const event of [
 {kind:'visit',game:'cat-bond',viewId:'legacy-bond',visitor:'legacy',source:'direct'},
 {kind:'session',game:'cat-bond',viewId:'legacy-bond',visitor:'legacy',
  starts:4,ends:3,signals:{bond_enter:1,bond_rare_encounter:4,bond_rare_capture:57}}
])assert.equal((await api(req('/api/session',event),env)).status,202,'legacy fixture accepted');
// Same visitor/day, no view_id: count both raw page loads separately.
for(let i=0;i<2;i++)rows.push({id:nextId(),category:'arcade',day:'2026-11-22',
 ts:Date.parse('2026-11-22T18:00:00.000Z')+i,game:'cat-bond',visitor:'legacy-no-view',
 view_id:null,kind:'visit',payload:'{}'});
const mixedResponse=await api(new Request('https://morrowwish.pages.dev/api/summary?days=1',{
 headers:{'x-analytics-key':env.ARCADE_ANALYTICS_KEY}}),env);
const mixed=(await mixedResponse.json()).byGame.find(g=>g.game==='cat-bond');
assert.equal(mixed.pageviews,5,'Every raw page load counts, including refreshes and legacy visits without view IDs');
assert.equal(mixed.starts,5,'Preserve five raw battle starts across two visits');
assert.equal(mixed.ends,4,'Preserve four raw battle finishes across two visits');
assert.deepEqual([mixed.historicalVisitFunnel.pageviews,mixed.historicalVisitFunnel.startedViews,mixed.historicalVisitFunnel.finishedViews],[4,2,2],
  'Conversion columns count distinct page visits; raw pageviews separately include refreshes');
assert.equal(mixed.conversion.pageviews,1,'Legacy PV excluded from V2 funnel');
assert.equal(mixed.conversion.finishedViews,1,'Legacy finish excluded from V2 funnel');
assert.equal(mixed.signals.bond_rare_encounter,4,'Old encounter counts preserved');
assert.equal(mixed.signals.bond_rare_capture,57,'Old capture counts preserved');
const auditDenied=await api(new Request('https://morrowwish.pages.dev/api/cat-bond-traffic-audit?days=1'),env);
assert.equal(auditDenied.status,401,'Owner audit must require authentication');
const auditResponse=await api(new Request('https://morrowwish.pages.dev/api/cat-bond-traffic-audit?days=1',{
 headers:{'x-analytics-key':env.ARCADE_ANALYTICS_KEY}}),env);
assert.equal(auditResponse.status,200,'Owner D1 audit should succeed');
const audit=await auditResponse.json();
assert.equal(audit.source,'full-d1-event-read');
assert.equal(audit.total,5,'Full D1 audit counts every raw page load');
assert.deepEqual(audit.totals,{pageviews:5,startedViews:2,finishedViews:2},
 'Uncapped D1 visit funnel counts each visit at most once');
assert.equal(audit.history.pageviews,5,'Stored lifetime count must include refreshes and legacy page loads');
assert.equal(audit.byDay.reduce((n,r)=>n+r.pageviews,0),5,'Daily raw pageview counts must reconcile');

assert.equal(summary.byChannel.find(x=>x.source==='itch')?.pageviews,2,'itch channel counts both original load and refresh');
assert.equal(summary.byChannel.find(x=>x.source==='itch')?.starts,1,'legacy itchio start must appear in itch channel');
assert.equal(summary.itch?.pageviews,1,'itch game rollup includes historic itchio campaign visit');
assert.equal(summary.itch?.starts,1,'itch game rollup includes historic itchio start');
assert.equal(summary.itch?.games.find(x=>x.game==='cat-bond')?.pageviews,1,'Cat Bond itchio visit mapped back to itch');
assert.equal(rows.some(x=>x.category==='diagnostic'),false,'no persistent smoke events');
// A reset must require authenticated same-origin confirmation and clear all
// reporting categories, while preserving unrelated records and future writes.
const resetUrl='https://morrowwish.pages.dev/api/reset-metrics';
const resetReq=(confirm='RESET_METRICS',extra={})=>new Request(resetUrl,{method:'POST',headers:{
 Origin:'https://morrowwish.vercel.app','Content-Type':'application/json',
 'X-Morrowwish-Reset':'confirmed',...extra
},body:JSON.stringify({confirm})});
const unauth=await api(resetReq(),env);
assert.equal(unauth.status,401,'unauthenticated reset rejected');
assert.equal(rows.length,24,'rejected reset must not affect reporting events');
const wrongOrigin=await api(resetReq('RESET_METRICS',{'Origin':'https://foreign.example','x-analytics-key':env.ARCADE_ANALYTICS_KEY}),env);
assert.equal(wrongOrigin.status,403,'cross-origin reset rejected even with key');
const absentOrigin=await api(resetReq('RESET_METRICS',{'Origin':'','x-analytics-key':env.ARCADE_ANALYTICS_KEY}),env);
assert.equal(absentOrigin.status,403,'originless reset rejected');
const invalidConfirm=await api(resetReq('no',{'x-analytics-key':env.ARCADE_ANALYTICS_KEY}),env);
assert.equal(invalidConfirm.status,400,'unconfirmed reset rejected');
const invalidHeader=await api(resetReq('RESET_METRICS',{'X-Morrowwish-Reset':'','x-analytics-key':env.ARCADE_ANALYTICS_KEY}),env);
assert.equal(invalidHeader.status,400,'missing reset header rejected');
const getReset=await api(new Request(resetUrl),env);
assert.equal(getReset.status,405,'GET may never reset metrics');
const loginResponse=await api(new Request('https://morrowwish.pages.dev/api/auth',{
 method:'POST',headers:{'x-analytics-key':env.ARCADE_ANALYTICS_KEY}
}),env);
assert.equal(loginResponse.status,200);
const cookie=loginResponse.headers.get('set-cookie')?.split(';')[0];
assert.ok(cookie?.startsWith('morrowwish_studio_auth='));
rows.push({category:'other',day:new Date().toISOString().slice(0,10),game:'other',visitor:'control',view_id:'keep-me',payload:'{}',id:999});
const cleared=await api(resetReq('RESET_METRICS',{Cookie:cookie}),env);
assert.equal(cleared.status,200,'signed dashboard session can reset metrics');
assert.deepEqual(await cleared.json(),{ok:true,removed:24},'reset reports removed rows');
assert.deepEqual(rows.map(x=>x.category),['other'],'non-dashboard records remain');
const empty=await api(new Request('https://morrowwish.pages.dev/api/summary?days=1',{headers:{Cookie:cookie}}),env);
assert.equal((await empty.json()).records,0,'dashboard starts empty after reset');
const restarted=await api(req('/api/session',{kind:'visit',game:'cat-bond',viewId:'new-visit',visitor:'test'}),env);
assert.equal(restarted.status,202,'fresh post-reset gameplay events still write normally');
assert.equal(rows.filter(x=>x.category==='arcade').length,1,'tracking restarted');
env.ANALYTICS_CACHE_MS='120000';
const originalPrepare=DB.prepare;let reportReads=0;
DB.prepare=function(sql){if(sql.startsWith('SELECT id,category,day,game,ts'))reportReads++;return originalPrepare.call(this,sql);};
const cachedReq=()=>new Request('https://morrowwish.pages.dev/api/summary',{headers:{'x-analytics-key':env.ARCADE_ANALYTICS_KEY}});
const firstCached=await api(cachedReq(),env);assert.equal(firstCached.status,200);
const firstSnapshot=await firstCached.json(),firstReads=reportReads;
assert.ok(firstReads>0);
const nextCached=await api(cachedReq(),env);assert.equal(nextCached.status,200);
assert.equal(reportReads,firstReads,'repeat reads reuse the complete event snapshot');
assert.equal((await nextCached.json()).updated,firstSnapshot.updated,'snapshot timestamp is not fabricated');
// Isolated headline regression: stable visitors, measured time, real zero,
 // complete next-day cohorts, and no synthetic browser for a legacy visit.
env.ANALYTICS_CACHE_MS='0';
rows.splice(0,rows.length);
const seed=(visitor,day,view,kind='visit',data={})=>rows.push({
 id:nextId(),category:'arcade',day,ts:Date.parse(day+'T18:00:00Z'),
 game:'tiny-town',visitor,view_id:view,kind,payload:JSON.stringify(data)
});
seed('a','2026-11-22','a1');seed('a','2026-11-23','a2');
seed('b','2026-11-22','b1');seed('b','2026-11-24','b2');
seed('','2026-11-22','legacy');
seed('a','2026-11-22','a1','session',{seconds:30,shares:0});
seed('a','2026-11-22','a1','session',{seconds:20,shares:0});
seed('b','2026-11-22','b1','session',{seconds:10,shares:0});
const headlineResponse=await api(cachedReq(),env);
assert.equal(headlineResponse.status,200);
const {d7Eligible:headlineD7Eligible,d7Returned:headlineD7Returned,...headlineLegacy}= (await headlineResponse.json()).rollup.headlineMetrics;
assert.ok(headlineD7Eligible>=0&&headlineD7Returned<=headlineD7Eligible);
assert.deepEqual(headlineLegacy,{
 uniqueBrowsers:2,untrackedBrowserVisits:1,avgSessionSeconds:30,measuredSessionCount:2,
 shareClicks:0,d1Eligible:2,d1Returned:1
},'Headline metrics use stable anonymous visitors and distinct measured sessions');
// A UTC Nov 23 event at 16:30 Pacific still belongs to Nov 22.
seed('boundary','2026-11-23','boundary-view');
rows.at(-1).ts=Date.parse('2026-11-23T00:30:00.000Z');
const rangeEnv={...env,DB:{prepare:DB.prepare.bind(DB)},ANALYTICS_CACHE_MS:'120000'};
const rangeRequest=(start,end,route='summary')=>new Request('https://morrowwish.pages.dev/api/'+route+
 '?from=2026-11-22T08%3A00%3A00.000Z&startDate='+start+'&endDate='+end,
 {headers:{'x-analytics-key':env.ARCADE_ANALYTICS_KEY}});
const firstRange=await api(rangeRequest('2026-11-22','2026-11-22'),rangeEnv);
assert.equal(firstRange.status,200);
const firstDay=await firstRange.json(),rangeReads=reportReads;
assert.deepEqual(firstDay.range,{start:'2026-11-22',end:'2026-11-22',timeZone:'America/Los_Angeles'});
assert.equal(firstDay.days,1);
assert.equal(firstDay.rollup.pageviews,4,'Pacific range includes late UTC boundary visit');
assert.equal(firstDay.rollup.headlineMetrics.d1Eligible,0,'Single day cannot include a full next day');
const secondDay=await (await api(rangeRequest('2026-11-23','2026-11-23'),rangeEnv)).json();
assert.equal(secondDay.rollup.pageviews,1,'Do not count Nov 22 Pacific visits in Nov 23');
assert.equal(secondDay.updated,firstDay.updated,'Date changes preserve snapshot timestamp');
const twoDays=await (await api(rangeRequest('2026-11-22','2026-11-23'),rangeEnv)).json();
assert.equal(twoDays.rollup.pageviews,5);
assert.equal(twoDays.rollup.headlineMetrics.d1Eligible,3);
assert.equal(twoDays.rollup.headlineMetrics.d1Returned,1,'Completed historic end day is eligible');
assert.equal(reportReads,rangeReads,'Switching dates reuses existing D1 snapshot');
for(const [start,end] of [['2026-11-23','2026-11-22'],['2026-11-21','2026-11-22'],['2026-02-30','2026-11-22'],['2026-11-22','2099-01-01']]){
 assert.equal((await api(rangeRequest(start,end),rangeEnv)).status,400,'Invalid range must be rejected');
}
assert.equal(reportReads,rangeReads,'Invalid ranges never read D1');
for(const [day,run] of [['2026-11-22','story-a'],['2026-11-23','story-b']]){
 seed(run,day,run,'event',{edition:'life-v5',scenes:5,event:'world_open',world:'amalfi'});
 Object.assign(rows.at(-1),{category:'elsewhere',game:'elsewhere',run_id:run,event_name:'world_open'});
}
const storyRange=await (await api(rangeRequest('2026-11-22','2026-11-22','elsewhere-summary'),rangeEnv)).json();
assert.equal(storyRange.summary.runs,1,'Elsewhere uses the exact same selected range');
assert.deepEqual(storyRange.range,firstDay.range);
// Verify range-local Elsewhere reads use both Pacific midnight bounds and cache.
const storyQueries=[];
const boundedDB={prepare(sql){const q=DB.prepare(sql),bind=q.bind;
 q.bind=function(...args){if(sql.includes("WHERE category=? AND ts>=? AND (ts,id)<(?,?)"))storyQueries.push(args);return bind.apply(this,args);};return q;
}};
const boundedEnv={...env,DB:boundedDB,ANALYTICS_CACHE_MS:'120000'};
const boundaryStory=(id,ts)=>{
 seed(id,new Date(ts).toISOString().slice(0,10),id,'event',{edition:'life-v5',scenes:5,event:'world_open',world:'amalfi'});
 Object.assign(rows.at(-1),{category:'elsewhere',game:'elsewhere',run_id:id,event_name:'world_open',ts});
};
boundaryStory('before-midnight',Date.parse('2026-11-23T07:59:59.999Z'));
boundaryStory('at-midnight',Date.parse('2026-11-23T08:00:00.000Z'));
const storyReq=rangeRequest('2026-11-22','2026-11-22','elsewhere-summary');
const bounded=await (await api(storyReq,boundedEnv)).json();
assert.equal(bounded.summary.runs,2,'Exclude next Pacific day exactly at midnight');
assert.deepEqual(storyQueries,[['elsewhere',Date.parse('2026-11-22T08:00:00Z'),Date.parse('2026-11-23T08:00:00Z'),0]]);
assert.deepEqual((await (await api(storyReq,boundedEnv)).json()).summary,bounded.summary);
assert.equal(storyQueries.length,1,'Repeated date reads must reuse bounded cached snapshot');
const allStory=await (await api(new Request('https://morrowwish.pages.dev/api/elsewhere-summary',{headers:{'x-analytics-key':env.ARCADE_ANALYTICS_KEY}}),boundedEnv)).json();
assert.equal(allStory.summary.runs,4,'All-time story data must retain both sides of the boundary');
// A browser that plays a different game on the next day is not a same-game return.
rows.splice(0,rows.length);
seed('shared','2026-11-22','town1');seed('shared','2026-11-22','town1','session',{seconds:30,shares:0});
seed('shared','2026-11-23','bond1');rows.at(-1).game='cat-bond';
seed('shared','2026-11-23','bond1','session',{seconds:90,shares:3});rows.at(-1).game='cat-bond';
seed('other','2026-11-22','bond2');rows.at(-1).game='cat-bond';
seed('other','2026-11-23','bond3');rows.at(-1).game='cat-bond';
const scoped=await (await api(rangeRequest('2026-11-22','2026-11-23'),env)).json();
const townMetrics=scoped.byGame.find(g=>g.game==='tiny-town').headlineMetrics;
const bondMetrics=scoped.byGame.find(g=>g.game==='cat-bond').headlineMetrics;
const {d7Eligible:townD7Eligible,d7Returned:townD7Returned,...townLegacy}=townMetrics;
assert.equal(townD7Eligible,0);assert.equal(townD7Returned,0);
assert.deepEqual(townLegacy,{uniqueBrowsers:1,untrackedBrowserVisits:0,avgSessionSeconds:30,measuredSessionCount:1,shareClicks:0,d1Eligible:1,d1Returned:0});
assert.equal(bondMetrics.uniqueBrowsers,2);
assert.equal(bondMetrics.avgSessionSeconds,90);
assert.equal(bondMetrics.shareClicks,3);
assert.equal(bondMetrics.d1Returned,1);
assert.equal(bondMetrics.d1Eligible,1);
const singleGameDay=await (await api(rangeRequest('2026-11-22','2026-11-22'),env)).json();
assert.equal(singleGameDay.byGame.find(g=>g.game==='cat-bond').headlineMetrics.avgSessionSeconds,null);
assert.equal(singleGameDay.byGame.find(g=>g.game==='tiny-town').headlineMetrics.avgSessionSeconds,30);
rows.splice(0,rows.length);
const missingResponse=await api(cachedReq(),env);
assert.deepEqual((await missingResponse.json()).rollup.headlineMetrics,{
 uniqueBrowsers:null,untrackedBrowserVisits:0,avgSessionSeconds:null,measuredSessionCount:0,
 shareClicks:null,d1Eligible:0,d1Returned:0,d7Eligible:0,d7Returned:0
},'No observations must not be misrepresented as zero');
console.log('Seven-game D1 analytics contract: visit, start, end, referral, auth and diagnostic write/read/delete all passed.');
await import('./test-cat-bond-analytics-funnel.mjs');

// Preview collector must never accept legacy game IDs or arbitrary origins.
rows.splice(0,rows.length);
const previewOrigin='https://cat-bond-preview.morrowwish.pages.dev';
const previewReq=(origin,game,extra={})=>new Request('https://morrowwish.pages.dev/api/starbell-preview-session',{method:'POST',headers:{'Content-Type':'text/plain','Origin':origin},body:JSON.stringify({game,kind:'visit',viewId:'starbell-test-view',visitor:'starbell-test-visitor',trackingVersion:11,...extra})});
assert.equal((await api(previewReq('https://other.example','starbell-preview'),env)).status,403);
assert.equal((await api(previewReq(previewOrigin,'cat-bond'),env)).status,400);
assert.equal((await api(req('/api/session',{kind:'visit',game:'starbell-preview'}),env)).status,400);
const previewAccepted=await api(previewReq(previewOrigin,'starbell-preview'),env);
assert.equal(previewAccepted.status,202);
assert.equal(previewAccepted.headers.get('Access-Control-Allow-Origin'),previewOrigin);
assert.equal((await api(previewReq(previewOrigin,'starbell-preview',{kind:'session',starts:1,ends:1,seconds:23,seq:0,signals:{bond_enter:1,bond_battle_end_v2:1,bond_duo_used:1,funnel_first_run:1,funnel_first_finish:1}}),env)).status,202);
assert.equal((await api(req('/api/session',{kind:'visit',game:'cat-bond',viewId:'old-bond-test-view',trackingVersion:11}),env)).status,202);
const portraitOrigin='https://starbell-portrait-preview.morrowwish.pages.dev';
const portraitAccepted=await api(previewReq(portraitOrigin,'starbell-preview',{viewId:'portrait-test-view',previewMode:'landscape'}),env);
assert.equal(portraitAccepted.status,202);
assert.equal(portraitAccepted.headers.get('Access-Control-Allow-Origin'),portraitOrigin);
assert.equal((await api(previewReq(portraitOrigin,'starbell-preview',{viewId:'portrait-test-view',kind:'session',starts:1,ends:1,seconds:12,seq:0,signals:{bond_enter:1,bond_battle_end_v2:1}}),env)).status,202);
assert.equal((await api(previewReq(portraitOrigin,'cat-bond'),env)).status,400);
assert.equal(rows.filter(r=>r.game==='starbell-preview').length,4);
assert.equal(rows.filter(r=>r.game==='cat-bond').length,1);
const separate=await (await api(cachedReq(),env)).json();
assert.equal(separate.byGame.find(g=>g.game==='starbell-preview').pageviews,2);
assert.deepEqual(separate.byGame.find(g=>g.game==='starbell-preview').previewModes,{portrait:1,landscape:1,unknown:0});
assert.equal(separate.byGame.find(g=>g.game==='starbell-preview').conversion.startedViews,2);
assert.equal(separate.byGame.find(g=>g.game==='cat-bond').pageviews,1);
assert.equal(separate.byGame.find(g=>g.game==='cat-bond').conversion.startedViews,0);
console.log('Starbell isolated collector and Cat Bond game-row separation verified.');
rows.splice(0,rows.length);
const officialOrigin='https://morrowwish.vercel.app';
for(const [mode,id] of [['portrait','official-portrait'],['landscape','official-landscape'],['untrusted','official-unknown']]){
 const r=await api(previewReq(officialOrigin,'starbell-preview',{viewId:id,previewMode:mode}),env);
 assert.equal(r.status,202);
 assert.equal(r.headers.get('Access-Control-Allow-Origin'),officialOrigin);
}
assert.equal((await api(previewReq(officialOrigin,'cat-bond'),env)).status,400);
const officialSummary=await (await api(cachedReq(),env)).json();
assert.deepEqual(officialSummary.byGame.find(g=>g.game==='starbell-preview').previewModes,{portrait:1,landscape:1,unknown:1});
console.log('Official Starbell collector orientation and game isolation verified.');

// New engagement metrics are based on versioned real visits; no historical backfill.
rows.splice(0,rows.length);
const origin='https://starbell-portrait-preview.morrowwish.pages.dev';
const metricReq=(id,extra)=>previewReq(origin,'starbell-preview',{viewId:id,metricsVersion:1,...extra});
assert.equal((await api(metricReq('new-metric-view',{kind:'visit'}),env)).status,202);
assert.equal((await api(metricReq('new-metric-view',{kind:'session',seq:0,starts:1,activeSeconds:300,signals:{bond_enter:1,rpg_new:1,rpg_enter_prologue:1,rpg_done_prologue:1,rpg_pstart_chase:1,rpg_pdone_chase:1}}),env)).status,202);
const metric=(await (await api(cachedReq(),env)).json()).byGame.find(g=>g.game==='starbell-preview').engagement;
assert.equal(metric.trackedViews,1);
assert.equal(metric.playedViews,1);
assert.equal(metric.fiveMinuteViews,1);
assert.equal(metric.avgActiveSeconds,300);
assert.equal(metric.signalViews.rpg_done_prologue,1);
assert.equal(metric.signalCounts.rpg_pdone_chase,1);
assert.equal(metric.chapterProgress.prologue.entered,1);
assert.equal(metric.chapterProgress.prologue.finishedFromEntered,1);
assert.equal(metric.sourceMetrics[0].effective,1);
assert.equal(metric.dailyEffective.reduce((n,x)=>n+x.firstObserved,0),1);
assert.equal(metric.mode.portrait.played,1);
console.log('Versioned engagement and RPG progress verified.');
// V2 repeated new games on the same browser, duplicate network delivery, and
// a stranded unfinished browser. No old visit or old save is retroactively credited.
rows.splice(0,rows.length);
const v2=(id,visitor,extra)=>previewReq(officialOrigin,'starbell-preview',{viewId:id,visitor,previewMode:'landscape',metricsVersion:2,...extra});
const clearSignals={bond_enter:1,rpg_ready:1,rpg_title_new:1,rpg_new:1,rpg_opening:1,rpg_enter_prologue:1,rpg_done_prologue:1,rpg_scene_enter_prologue_p_01:1,rpg_scene_done_prologue_p_01:1,rpg_b_start_harbor:1,rpg_b_start_harbor_casual_auto:1,rpg_b_end_harbor:1,rpg_b_win_harbor:1,rpg_b_end_harbor_casual_auto:1,rpg_b_win_harbor_casual_auto:1,rpg_b_timed_harbor:1,rpg_b_sec_harbor:45,rpg_b_hpn_harbor:1,rpg_b_hp_harbor:23,rpg_ending:1};
for(const id of ['v2-clear-1','v2-clear-2']){
 const visit={kind:'visit'},session={kind:'session',seq:0,starts:1,ends:1,activeSeconds:300,signals:clearSignals,rpgScene:'epilogue_e_03',rpgSceneDone:true,rpgCompleted:true};
 for(const body of [visit,session,visit,session])assert.equal((await api(v2(id,'repeat-browser',body),env)).status,202);
}
assert.equal((await api(v2('v2-stalled','stalled-browser',{kind:'visit'}),env)).status,202);
assert.equal((await api(v2('v2-stalled','stalled-browser',{kind:'session',seq:0,starts:1,signals:{bond_enter:1,rpg_new:1,rpg_enter_harbor:1,rpg_scene_enter_harbor_h_03:1,rpg_b_start_harbor:1},rpgScene:'harbor_h_03',rpgSceneDone:false,rpgCompleted:false}),env)).status,202);
for(const row of rows.filter(r=>r.view_id==='v2-stalled'))row.ts-=2*86400000;
const v2report=(await (await api(cachedReq(),env)).json()).byGame.find(g=>g.game==='starbell-preview');
assert.equal(v2report.pageviews,3,'retry duplicates do not inflate visits');
assert.equal(v2report.ends,2,'retry duplicates do not inflate settlements');
const diagnostics=v2report.rpgDiagnostics;
assert.equal(diagnostics.views,3);assert.equal(diagnostics.storyClearViews,2);assert.equal(diagnostics.playedStoryClearViews,2);assert.equal(diagnostics.storyCompletions,2);assert.equal(diagnostics.storyClearBrowsers,1);
assert.equal(diagnostics.newGames,3);assert.equal(diagnostics.inactiveUnfinished,1);
assert.equal(diagnostics.scenes.find(s=>s.id==='harbor_h_03').stalled,1);
assert.equal(diagnostics.combat.find(b=>b.id==='harbor').won,2);
assert.equal(diagnostics.combat.find(b=>b.id==='harbor').withoutResult,1);
assert.equal(diagnostics.combat.find(b=>b.id==='harbor').meanWinHp,23);
assert.equal(diagnostics.combat.find(b=>b.id==='harbor').groups.find(g=>g.control==='auto').won,2);
// A carryover session can finish today without a new visit today.
assert.equal((await api(v2('v2-carryover','carryover-browser',{kind:'visit'}),env)).status,202);
const carryoverVisit=rows.find(r=>r.view_id==='v2-carryover'&&r.kind==='visit');carryoverVisit.ts-=2*86400000;
assert.equal((await api(v2('v2-carryover','carryover-browser',{kind:'session',seq:1,ends:1,signals:{rpg_ending:1},rpgScene:'epilogue_e_03',rpgCompleted:true,rpgSceneDone:true}),env)).status,202);
const todayPT=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Los_Angeles',year:'numeric',month:'2-digit',day:'2-digit'}).format(Date.now());
const dayReq=new Request('https://morrowwish.pages.dev/api/summary?startDate='+todayPT+'&endDate='+todayPT,{headers:{'x-analytics-key':env.ARCADE_ANALYTICS_KEY}});
const daySummary=(await (await api(dayReq,env)).json()).byGame.find(g=>g.game==='starbell-preview').rpgDiagnostics;
assert.equal(daySummary.storyCompletions,3);assert.equal(daySummary.carryoverViews,1);assert.equal(daySummary.views,2);assert.equal(daySummary.storyClearViews,2);assert.equal(daySummary.playedStoryClearViews,2);
assert.equal((await (await api(cachedReq(),env)).json()).byGame.find(g=>g.game==='starbell-preview').storyClears,3);
// Legacy explicit ending events are real completions; duplicate delivery and
// ordinary battle results must not be counted as extra story clears.
for(const id of ['legacy-clear','legacy-battle']){
 const signals=id==='legacy-clear'?{bond_enter:1,rpg_ending:1}:{bond_enter:1,bond_battle_end_v2:1};
 await api(metricReq(id,{kind:'visit'}),env);
 for(let retry=0;retry<2;retry++)await api(metricReq(id,{kind:'session',seq:0,ends:1,signals}),env);
}
const mixedClears=(await (await api(cachedReq(),env)).json()).byGame.find(g=>g.game==='starbell-preview');
assert.equal(mixedClears.storyClears,4,'historical explicit clear is retained exactly once');
assert.equal(mixedClears.rpgDiagnostics.storyCompletions,3,'V2 cohort remains isolated');
assert.deepEqual(mixedClears.storyVisitFunnel,{pageviews:6,startedViews:6,finishedViews:4,scope:'observed-all-version-story-visits'},'All versions share one visit cohort; explicit ending implies entry, battles are not clears');
const dayStory=(await (await api(dayReq,env)).json()).byGame.find(g=>g.game==='starbell-preview');
assert.deepEqual(dayStory.storyVisitFunnel,{pageviews:4,startedViews:4,finishedViews:3,scope:'observed-all-version-story-visits'},'Carryover excluded from the day visit funnel, but retained in story event totals');
assert.equal(dayStory.storyClears,4);
// A successfully delivered entry must count even if its visit beacon is lost.
// Retries and subsequent delivery of the visit cannot inflate observed play.
const beforeOrphan=dayStory.observedPlay.views;
const orphan='entry-without-visit';
const orphanStart={kind:'session',seq:0,starts:1,signals:{bond_enter:1,rpg_new:1}};
for(let retry=0;retry<2;retry++)assert.equal((await api(v2(orphan,'orphan-entry-browser',orphanStart),env)).status,202);
const orphanReport=(await (await api(dayReq,env)).json()).byGame.find(g=>g.game==='starbell-preview');
assert.equal(orphanReport.observedPlay.views,beforeOrphan+1);
assert.equal(orphanReport.observedPlay.unmatched,1);
assert.deepEqual(orphanReport.storyVisitFunnel,dayStory.storyVisitFunnel,'Unmatched entry must not change the matched conversion cohort');
assert.equal((await api(v2(orphan,'orphan-entry-browser',{kind:'visit'}),env)).status,202);
const recoveredVisit=(await (await api(dayReq,env)).json()).byGame.find(g=>g.game==='starbell-preview');
assert.equal(recoveredVisit.observedPlay.views,beforeOrphan+1);
assert.equal(recoveredVisit.observedPlay.unmatched,0);
assert.equal(recoveredVisit.storyVisitFunnel.startedViews,dayStory.storyVisitFunnel.startedViews+1);
console.log('All-version explicit clear aggregation, duplicate delivery and V2 cohort isolation PASS.');


// Explicit D7 maturity and return using a deterministic test clock.
const realNow=Date.now;
try{
 Date.now=()=>Date.parse('2026-12-01T18:00:00Z');
 rows.splice(0,rows.length);
 seed('returning','2026-11-22','return-day0');seed('returning','2026-11-29','return-day7');
 seed('not-returning','2026-11-22','no-return');seed('immature','2026-11-26','immature-day0');
 const ret=(await (await api(cachedReq(),env)).json()).byGame.find(g=>g.game==='tiny-town').headlineMetrics;
 assert.equal(ret.d7Eligible,2);assert.equal(ret.d7Returned,1);
}finally{Date.now=realNow;}


// Cost regression: concurrent readers share a snapshot; a warm refresh reads
// only new physical IDs, including historical events inserted out of order.
rows.splice(0,rows.length);
let clock=Date.parse('2026-12-01T18:00:00Z');
Date.now=()=>clock;
try{
 const cost={full:0,delta:0,watermark:0};
 const costDB={prepare(sql){
  if(sql.includes('FROM events NOT INDEXED WHERE id>?'))cost.delta++;
  else if(sql.startsWith('SELECT id,category,day,game,ts'))cost.full++;
  else if(sql==='SELECT MAX(id) AS high FROM events'||sql.startsWith('SELECT (SELECT MAX(id) FROM events)'))cost.watermark++;
  return originalPrepare.call(DB,sql);
 }};
 const costEnv={...env,DB:costDB,ANALYTICS_CACHE_MS:'120000',ANALYTICS_CACHE_KEY:'isolated-cost-fixture'};
 for(let i=0;i<850;i++)seed('cost-'+i,'2026-11-24','cost-view-'+i);
 const responses=await Promise.all([api(cachedReq(),costEnv),api(cachedReq(),costEnv)]);
 for(const r of responses){assert.equal(r.status,200);assert.equal((await r.json()).records,850);}
 assert.equal(cost.full,3,'concurrent snapshot scans coalesce');
 assert.equal(cost.watermark,1);
 clock+=31000;
 seed('late','2026-11-22','late-history');
 const delta=await api(cachedReq(),{...costEnv,DB:{prepare:costDB.prepare}});assert.equal(delta.status,200);
 assert.equal((await delta.json()).records,851,'late history included');
 assert.equal(cost.full,3);assert.equal(cost.delta,1);
 clock+=301000;
 const unchanged=await api(cachedReq(),costEnv);assert.equal((await unchanged.json()).records,851);
 assert.equal(cost.delta,1,'no new IDs means no event scan');
 clock+=3600000;
 const rebuilt=await api(cachedReq(),costEnv);assert.equal((await rebuilt.json()).records,851);
 assert.equal(cost.full,6,'periodic full reconciliation');
 rows.splice(0,rows.length);seed('after-reset','2026-12-01','new-after-reset');
 clock+=301000;
 const reset=await api(cachedReq(),costEnv);assert.equal((await reset.json()).records,1,'external reset invalidates cached history');
 assert.equal(cost.full,7,'missing anchor forces full refresh');
}finally{Date.now=realNow;}
console.log('Cost guard: concurrent scans, late historical delta, idle refresh and reconciliation PASS.');

 // Two games in one browser; only the first cleared, even after a new page.
 rows.splice(0,rows.length);
 const journeyA='11111111-1111-4111-8111-111111111111',journeyB='22222222-2222-4222-8222-222222222222';
 for(const [id,runId,signals,scene] of [['journey-a',journeyA,{bond_enter:1,rpg_new:1},'harbor_h_01'],['journey-b',journeyB,{bond_enter:1,rpg_new:1},'forest_f_01'],['journey-a-resumed',journeyA,{bond_enter:1,rpg_continue:1,rpg_ending:1},'epilogue_e_03']]){
  assert.equal((await api(v2(id,'one-browser',{kind:'visit'}),env)).status,202);
  const event={kind:'session',seq:0,runId,journeyVersion:1,signals,rpgScene:scene};
  assert.equal((await api(v2(id,'one-browser',event),env)).status,202);
  assert.equal((await api(v2(id,'one-browser',event),env)).status,202);
 }
 const journeys=(await (await api(cachedReq(),env)).json()).byGame.find(g=>g.game==='starbell-preview').journeyMetrics;
 assert.equal(journeys.newJourneys,2);assert.equal(journeys.clearedJourneys,1);assert.equal(journeys.clearedInRange,1);assert.equal(journeys.health.journeySessions,3);assert.equal(journeys.health.missingVisitSessions,0);
 console.log('Distinct save journey, cross-page completion, duplicate delivery and collection health PASS.');

// Collection health counts all session categories and preserves carryover links.
const healthFixture=(await (await api(cachedReq(),env)).json()).collectionHealth;
for(const row of healthFixture)assert.equal(row.sessions,row.matched+row.unmatched+row.unidentified,'Health session counts reconcile for '+row.game);
