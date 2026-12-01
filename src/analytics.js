import {authorizedSocialSchedule} from "./social-schedule.js";
import {checkpointState,loadAnalyticsCheckpoint} from "./analytics-checkpoint.js";

import {nativeTikTokRoute,nativeTikTokSnapshot} from "./tiktok-native.js";
import {nativeBlueskySnapshot} from "./bluesky-native.js";
import {nativeYouTubeSnapshot,nativeYouTubeRoute} from "./youtube-native.js";
import {nativeInstagramSnapshot,nativeInstagramRoute} from "./instagram-native.js";
const json=(x,status=200)=>new Response(JSON.stringify(x),{status,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store","x-content-type-options":"nosniff"}});
const pct=(a,b)=>b?Math.round(a*1000/b)/10:null;
const tidy=(s,max=100)=>typeof s==="string"?s.slice(0,max):"";
const uniq=(a)=>new Set(a.filter(Boolean)).size;
const pageVisitKey=(r)=>r.view_id||("visit-row:"+String(r.id));
const REPORT_FROM="2026-11-22T08:00:00.000Z"; // Nov 22, 00:00 Pacific
const REPORT_FROM_MS=Date.parse(REPORT_FROM);
const pacificDate=new Intl.DateTimeFormat("en-CA",{timeZone:"America/Los_Angeles",year:"numeric",month:"2-digit",day:"2-digit"});
function localDay(ts){
 const p=Object.fromEntries(pacificDate.formatToParts(new Date(ts)).map(x=>[x.type,x.value]));
 return p.year+"-"+p.month+"-"+p.day;
}
function reportDates(fromTs,toTs=Date.now()){
 const first=localDay(fromTs),last=localDay(toTs);
 const cursor=new Date(first+"T12:00:00.000Z"),end=new Date(last+"T12:00:00.000Z"),out=[];
 while(cursor<=end){out.push(cursor.toISOString().slice(0,10));cursor.setUTCDate(cursor.getUTCDate()+1);}
 return out;
}
// Cache only completed private event snapshots, never public CDN content.
const analyticsStates=new WeakMap();
const analyticsNamedStates=new Map();
const analyticsTTL=300000;
const arcadeAnalyticsTTL=30000; // Manual dashboard refresh; warm reads use indexed deltas only.
const analyticsReconcileMs=60*60*1000;
function analyticsState(env){
 // A deployment's stable non-secret binding label avoids cache misses when
 // the runtime hands a request a different wrapper for the same D1 binding.
 const key=env.ANALYTICS_CACHE_KEY||env.DB;
 const states=typeof key==="string"?analyticsNamedStates:analyticsStates;
 let z=states.get(key);
 if(!z){z={snapshots:new Map(),inFlight:new Map(),until:0,quota:false};states.set(key,z);}
 return z;
}
function analyticsUnavailable(z){
 const r=json({error:z.quota?"D1 daily read limit reached; stored records are not changed.":"Analytics temporarily unavailable; no partial counts returned."},503);
 r.headers.set("Retry-After",String(Math.max(1,Math.ceil((z.until-Date.now())/1000))));
 return r;
}
function analyticsFailure(error,z){
 z.quota=/quota|daily.{0,30}limit|row.{0,30}read.{0,30}limit|exceeded.{0,40}limit/i.test(String(error?.message||error));
 const now=Date.now();
 z.until=z.quota?Math.floor(now/86400000)*86400000+86400000:now+60000;
 return analyticsUnavailable(z);
}
// Use the existing (category, ts, id) keyset index and Pacific calendar
// boundaries for range-local reports. Pacific midnight may be UTC+7 or +8.
function pacificMidnight(day){
 const utc=Date.parse(day+"T00:00:00Z");
 for(const h of [7,8]){
  const ts=utc+h*3600000;
  if(localDay(ts)===day&&localDay(ts-1)!==day)return ts;
 }
 throw Error("Invalid Pacific midnight");
}
function followingDay(day){const d=new Date(day+"T12:00:00Z");d.setUTCDate(d.getUTCDate()+1);return d.toISOString().slice(0,10);}
async function read(req,env,category,scope=null){
 const requested=Date.parse(new URL(req.url).searchParams.get("from")||REPORT_FROM);
 const baseline=Number.isFinite(requested)?Math.max(REPORT_FROM_MS,requested):REPORT_FROM_MS;
 const fromTs=scope?Math.max(baseline,pacificMidnight(scope.start)):baseline;
 const beforeEnd=scope?pacificMidnight(followingDay(scope.end)):Number.MAX_SAFE_INTEGER;
 const dates=reportDates(baseline),raw=[];
 const z=analyticsState(env),fullCacheKey=!scope&&fromTs===REPORT_FROM_MS&&env.ANALYTICS_CACHE_MS!=="0"?category:null;
 const cacheKey=scope&&env.ANALYTICS_CACHE_MS!=="0"?category+"|"+scope.start+"|"+scope.end:fullCacheKey;
 // A fresh complete snapshot already contains every row needed for this range.
 const full=scope?z.snapshots.get(category):null;
 if(scope&&env.ANALYTICS_CACHE_MS!=="0"&&full&&Date.now()-full.at<analyticsTTL)return {...full.value,dates,days:dates.length};
 const previous=cacheKey?z.snapshots.get(cacheKey):null;
 if(previous&&Date.now()-previous.at<(category==="arcade"?arcadeAnalyticsTTL:analyticsTTL))return {...previous.value,dates,days:dates.length};
 if(cacheKey&&z.inFlight.has(cacheKey))return z.inFlight.get(cacheKey);
 const load=async()=>{
 let readCost=0,base=previous,checkpoint=null,cpEpoch=null,checkpointHigh=0,checkpointBytes=0;
 const durable=fullCacheKey&&env.ANALYTICS_DURABLE_CHECKPOINT==="1"&&typeof env.DB.batch==="function";
 if(durable){
  try{checkpoint=await checkpointState(env.DB);cpEpoch=checkpoint.epoch;if(previous?.cpEpoch===cpEpoch&&previous.checkpointHigh<=checkpoint.high){checkpointHigh=previous.checkpointHigh||0;checkpointBytes=previous.checkpointBytes||0;}}
  catch(error){console.warn("Analytics checkpoint unavailable; using original indexed path",String(error?.message||error).slice(0,100));}
 }
 // A global primary-key watermark includes late historical inserts as well as new visits.
 // The hourly full reconciliation bounds staleness after out-of-band recovery/deletion.
 const canIncrement=!!(fullCacheKey&&previous?.raw&&Date.now()-previous.fullAt<analyticsReconcileMs&&(!checkpoint||previous.cpEpoch===checkpoint.epoch));
 const anchor=canIncrement&&previous.raw.length?previous.raw[0].id:null;
 const mark=fullCacheKey?(anchor==null?
  await env.DB.prepare("SELECT MAX(id) AS high FROM events").first():
  await env.DB.prepare("SELECT (SELECT MAX(id) FROM events) AS high, EXISTS(SELECT 1 FROM events WHERE id=?) AS anchor_exists").bind(anchor).first()):null;
 let high=Number(mark?.high)||0;
 // An out-of-isolate administrative reset removes the cached anchor. Rebuild
 // immediately rather than adding new visits to deleted historical rows.
 let incremental=canIncrement&&high>=previous.high&&(anchor==null||Number(mark.anchor_exists)===1);
 if(!incremental&&checkpoint){
  try{
   const packed=await loadAnalyticsCheckpoint(env.DB,category,fromTs,checkpoint,checkpointHigh?{high:checkpointHigh,epoch:cpEpoch,bytes:checkpointBytes,raw:previous.raw}:null);
   if(packed){base={raw:packed.raw,high:packed.high,fullAt:Date.now()};high=Math.max(high,packed.high,packed.sourceHigh);cpEpoch=packed.epoch;checkpointHigh=packed.high;checkpointBytes=packed.bytes;readCost+=packed.readCost;incremental=true;}
  }catch(error){console.warn("Analytics checkpoint fallback",String(error?.message||error).slice(0,100));cpEpoch=null;checkpointHigh=checkpointBytes=0;}
 }
 if(incremental){
  for(const row of base.raw)raw.push(row);
  let cursor=base.high;
  while(cursor<high){
   const result=await env.DB.prepare("SELECT id,category,day,game,ts,visitor,view_id,run_id,event_name,kind,payload FROM events NOT INDEXED WHERE id>? AND id<=? AND category=? AND ts>=? ORDER BY id ASC LIMIT 400").bind(cursor,high,category,fromTs).all();
   if(result.success===false)throw Error(result.error||"D1 analytics delta failed");
   const batch=result.results||[];
   readCost+=Number(result.meta?.rows_read??batch.length);
   if(readCost>100000)throw Error("Analytics scan budget exceeded");
   raw.push(...batch);
   if(batch.length<400)break;
   const next=Number(batch.at(-1).id);
   if(!Number.isSafeInteger(next)||next<=cursor)throw Error("Analytics delta pagination did not advance");
   cursor=next;
  }
 }else{
 // Keyset pagination avoids the former 10,000-row truncation and remains stable
 // while new visits arrive during a dashboard refresh.
 let beforeTs=beforeEnd,beforeId=scope?0:Number.MAX_SAFE_INTEGER;
 for(;;){
  const result=await env.DB.prepare("SELECT id,category,day,game,ts,visitor,view_id,run_id,event_name,kind,payload FROM events WHERE category=? AND ts>=? AND (ts,id)<(?,?) ORDER BY ts DESC,id DESC LIMIT 400").bind(category,fromTs,beforeTs,beforeId).all();
  if(result.success===false)throw Error(result.error||"D1 analytics query failed");
  const batch=result.results||[];
  readCost+=Number(result.meta?.rows_read??batch.length);
  // Never present truncated reports as totals.
  if(readCost>100000)throw Error("Analytics scan budget exceeded");
  raw.push(...batch);
  if(batch.length<400)break;
  const tail=batch[batch.length-1],nextTs=Number(tail.ts),nextId=Number(tail.id);
  if(!Number.isSafeInteger(nextTs)||!Number.isSafeInteger(nextId)||nextTs>beforeTs||(nextTs===beforeTs&&nextId>=beforeId))throw Error("Analytics pagination did not advance");
  beforeTs=nextTs;beforeId=nextId;
 }
 }
 if(cpEpoch!==null){const current=await checkpointState(env.DB);if(current.epoch!==cpEpoch)throw Error("Analytics changed during report; retry");}
 // A concurrent insert during a cold scan can also appear in the next delta.
 // Deduplicate physical IDs before applying the existing session-sequence rule.
 const seenRows=new Set();
 // Keep the previous highest-ID-wins behavior for repeated session sequences,
 // including historical events inserted after newer events during recovery.
 raw.sort((a,b)=>Number(b.id)-Number(a.id));
 const seenSequence=new Set();
 const parsed=raw.map(r=>({...r,data:JSON.parse(r.payload||"{}")}));
 const retryKey=r=>category==="arcade"&&r.game==="starbell-preview"&&Number(r.data.metricsVersion)>=2&&r.view_id?(r.kind==="visit"?"v|"+r.view_id:r.kind==="session"&&Number.isInteger(r.data.seq)&&r.data.seq>=0?"s|"+r.view_id+"|"+r.data.seq:null):null;
 const firstAccepted=new Map();for(const r of parsed){const k=retryKey(r);if(k)firstAccepted.set(k,Math.min(firstAccepted.get(k)??Infinity,Number(r.id)));}
 const rows=parsed.filter(r=>{
  // Browser network retry + fallback beacon can repeat an incremental seq.
  // Preserve unsequenced history; do NOT mutate the production D1 rows.
  if(seenRows.has(r.id))return false;seenRows.add(r.id);
  const key=retryKey(r);if(key&&Number(r.id)!==firstAccepted.get(key))return false;
  const seq=r.data.seq;
  if(category!=="arcade"||r.kind!=="session"||!r.view_id||
     !Number.isInteger(seq)||seq<0)return true;
  const id=r.game+"|"+r.view_id+"|"+seq;
  if(seenSequence.has(id))return false;
  seenSequence.add(id);return true;
 });
 if(readCost>10000)console.info('analytics scan',JSON.stringify({category,incremental,rowsRead:readCost,rowsReturned:rows.length}));
 const value={days:dates.length,dates,from:new Date(baseline).toISOString(),rows,partial:false,snapshotAt:Date.now()};
 if(fullCacheKey)z.snapshots.set(fullCacheKey,{at:Date.now(),value,raw:[...new Map(raw.map(r=>[r.id,r])).values()],high,cpEpoch,checkpointHigh,checkpointBytes,fullAt:incremental?base.fullAt:Date.now()});
 else if(cacheKey){
  // At most eight bounded date snapshots; no unbounded memory per date filter.
  z.snapshots.delete(cacheKey);z.snapshots.set(cacheKey,{at:Date.now(),value});
  const keys=[...z.snapshots.keys()].filter(k=>k.startsWith(category+"|"));
  while(keys.length>8)z.snapshots.delete(keys.shift());
 }
 return value;
 };
 const promise=load();
 if(cacheKey)z.inFlight.set(cacheKey,promise);
 try{return await promise;}finally{if(cacheKey&&z.inFlight.get(cacheKey)===promise)z.inFlight.delete(cacheKey);}
}
// Arcade dates select the full cached report to preserve cross-day dedupe,
// cohort retention and carryover. Elsewhere is strictly range-local.
function requestedRange(req){
 const params=new URL(req.url).searchParams,first=localDay(REPORT_FROM_MS),today=localDay(Date.now());
 const start=params.get("startDate"),end=params.get("endDate");
 if(start===null&&end===null)return null;
 const valid=d=>typeof d==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&
  Number.isFinite(Date.parse(d+"T12:00:00Z"))&&new Date(d+"T12:00:00Z").toISOString().slice(0,10)===d;
 if(!valid(start)||!valid(end)||start<first||end>today||start>end)return false;
 return {start,end};
}
function selectRange(x,range){
 const dates=range?x.dates.filter(d=>d>=range.start&&d<=range.end):x.dates;
 const rows=range?x.rows.filter(r=>{
  const d=localDay(Number(r.ts)||Date.parse(r.day+"T00:00:00Z"));
  return d>=range.start&&d<=range.end;
 }):x.rows;
 return {...x,rows,dates,days:dates.length,range:{start:dates[0]??null,end:dates.at(-1)??null,timeZone:"America/Los_Angeles"}};
}
function visitors(rows){return uniq(rows.map(r=>r.visitor||r.view_id));}
// Version 2 RPG diagnostics are computed from the already-loaded analytics snapshot.
// No extra database scans, raw player trails, new tables or historical backfill.
function starbellDiagnostics(g,x){
 const views=new Map(),people=new Map(),sceneRows=new Map(),chapterRows=new Map(),totals=Object.create(null);
 const chapters=["prologue","harbor","forest","forge","sky","library","starfall","finale","epilogue"];
 const validScene=k=>typeof k==="string"&&/^(prologue|harbor|forest|forge|sky|library|starfall|finale|epilogue)_[a-z]+_\d+$/.test(k);
 const number=n=>Math.max(0,Math.min(10000,Number(n)||0));
 const median=a=>{if(!a.length)return null;const b=[...a].sort((x,y)=>x-y),i=Math.floor(b.length/2);return Math.round(b.length%2?b[i]:(b[i-1]+b[i])/2);};
 const row=(map,k)=>{if(!map.has(k))map.set(k,{entered:new Set(),done:new Set(),stalled:0,times:[]});return map.get(k);};
 const cap=Number(x.snapshotAt)||Date.now(),endDay=x.dates?.at(-1)||localDay(cap);
 let cutoff=cap;if(endDay<localDay(cap)){const next=new Date(endDay+"T12:00:00Z");next.setUTCDate(next.getUTCDate()+1);const day=next.toISOString().slice(0,10),utc=Date.parse(day+"T00:00:00Z");for(let offset=7;offset<=8;offset++){const instant=utc+offset*3600000;if(localDay(instant)===day&&localDay(instant-1)!==day){cutoff=instant;break;}}}
 for(const r of g)if(r.kind==="visit"&&r.view_id&&Number(r.data.metricsVersion)>=2)views.set(r.view_id,{r,inRange:true,s:Object.create(null),active:0,last:0,scene:null,completed:false,sceneDone:false});
 // A page opened before the selected dates can still clear a boss or story today.
 // Include its V2 session events without inventing a visit inside the range.
 for(const r of g)if(r.kind==="session"&&r.view_id&&Number(r.data.metricsVersion)>=2&&!views.has(r.view_id))views.set(r.view_id,{r,inRange:false,s:Object.create(null),active:0,last:0,scene:null,completed:false,sceneDone:false});
 if(!views.size)return null;
 const ordered=g.filter(r=>r.kind==="session"&&views.has(r.view_id)).sort((a,b)=>Number(a.ts)-Number(b.ts)||Number(a.id)-Number(b.id));
 for(const r of ordered){
  const v=views.get(r.view_id),d=r.data;v.active+=Math.max(0,Math.min(3600,Number(d.activeSeconds)||0));
  for(const [k,n] of Object.entries(d.signals||{}))if(/^(?:rpg_[a-z0-9_-]{1,35}|bond_enter)$/.test(k)&&number(n)>0){v.s[k]=(v.s[k]||0)+number(n);totals[k]=(totals[k]||0)+number(n);}
  if(validScene(d.rpgScene)){v.scene=d.rpgScene;v.sceneDone=d.rpgSceneDone===true;v.completed=d.rpgCompleted===true;v.last=Number(r.ts)||0;}
 }
 const observed=[...views.values()],all=observed.filter(v=>v.inRange),played=all.filter(v=>v.s.bond_enter>0),fresh=played.filter(v=>v.s.rpg_new>0),count=(a,k)=>a.filter(v=>v.s[k]>0).length;
 const modeRows=[];
 for(const mode of ["portrait","landscape","unknown"]){const a=observed.filter(v=>(v.r.data.previewMode||"unknown")===mode),visits=a.filter(v=>v.inRange),p=visits.filter(v=>v.s.bond_enter>0);if(a.length)modeRows.push({mode,views:visits.length,played:p.length,newGames:a.reduce((n,v)=>n+(v.s.rpg_new||0),0),storyCompletions:a.reduce((n,v)=>n+(v.s.rpg_ending||0),0),medianActiveSeconds:median(a.filter(v=>v.active>0).map(v=>v.active))});}
 for(const v of observed.filter(v=>v.s.bond_enter>0||v.scene||v.s.rpg_ending>0)){
  const identity=v.r.visitor;if(!identity)continue;
  let p=people.get(identity);if(!p){p={days:new Set(),last:0,scene:null,sceneDone:false,everFinished:false,clearedInRange:false};people.set(identity,p);}
  if(v.s.bond_enter>0)p.days.add(localDay(Number(v.r.ts)||cutoff));p.everFinished=p.everFinished||v.completed||v.s.rpg_ending>0;p.clearedInRange=p.clearedInRange||v.s.rpg_ending>0;
  if(v.last>=p.last&&v.scene){p.last=v.last;p.scene=v.scene;p.sceneDone=v.sceneDone;}
  for(const [k,n] of Object.entries(v.s)){
   let m=/^rpg_scene_(enter|done|time)_(.+)$/.exec(k);if(m&&validScene(m[2])){const z=row(sceneRows,m[2]);if(m[1]==="enter")z.entered.add(identity);else if(m[1]==="done")z.done.add(identity);else z.times.push(n);continue;}
   m=/^rpg_(enter|done|time)_([a-z]+)$/.exec(k);if(m&&chapters.includes(m[2])){const z=row(chapterRows,m[2]);if(m[1]==="enter")z.entered.add(identity);else if(m[1]==="done")z.done.add(identity);else z.times.push(n);}
  }
 }
 let inactiveUnfinished=0,withStableProgress=0;
 for(const p of people.values()){
  if(!p.scene)continue;withStableProgress++;
  if(!p.everFinished&&!p.sceneDone&&p.last>0&&cutoff-p.last>=86400000){inactiveUnfinished++;row(sceneRows,p.scene).stalled++;row(chapterRows,p.scene.split("_")[0]).stalled++;}
 }
 const materialize=(id,z)=>({id,entered:z.entered.size,finished:z.done.size,finishedFromEntered:[...z.done].filter(p=>z.entered.has(p)).length,stalled:z.stalled,medianActiveSeconds:median(z.times)});
 const scenes=[...sceneRows].map(([id,z])=>materialize(id,z)).sort((a,b)=>b.stalled-a.stalled||chapters.indexOf(a.id.split("_")[0])-chapters.indexOf(b.id.split("_")[0])||a.id.localeCompare(b.id));
 const chapterProgress=chapters.filter(k=>chapterRows.has(k)).map(k=>materialize(k,chapterRows.get(k)));
 const c=k=>totals[k]||0,ratio=(a,b)=>b?Math.round(a/b*1000)/10:null;
 const bosses=["harbor","forest","forge","sky","library","starfall","finale_b01","finale_b02","finale_b03","mastery","wild"];
 const battle=(id)=>({id,started:c("rpg_b_start_"+id),ended:c("rpg_b_end_"+id),won:c("rpg_b_win_"+id),loss:c("rpg_b_loss_"+id),retreat:c("rpg_b_retreat_"+id),timeout:c("rpg_b_timeout_"+id),saveFailed:c("rpg_b_savefail_"+id)});
 const combat=bosses.map(id=>{const z=battle(id);return {...z,withoutResult:Math.max(0,z.started-z.ended),meanDuration:c("rpg_b_timed_"+id)?Math.round(c("rpg_b_sec_"+id)/c("rpg_b_timed_"+id)):null,meanWinHp:ratio(c("rpg_b_hp_"+id),c("rpg_b_hpn_"+id))==null?null:Math.round(c("rpg_b_hp_"+id)/c("rpg_b_hpn_"+id)),groups:["casual","normal","hardcore","unknown"].flatMap(d=>["auto","manual","unknown"].map(m=>({...battle(id+"_"+d+"_"+m),difficulty:d,control:m}))).filter(z=>z.started||z.ended)};}).filter(z=>z.started||z.ended);
 const puzzles=[...new Set(Object.keys(totals).filter(k=>/^rpg_p(?:start|done|leave)_/.test(k)).map(k=>k.replace(/^rpg_p(?:start|done|leave)_/,"")))].sort().map(id=>({id,started:c("rpg_pstart_"+id),completed:c("rpg_pdone_"+id),left:c("rpg_pleave_"+id),reopened:c("rpg_pretry_"+id),timed:c("rpg_ptimed_"+id),meanActiveSeconds:c("rpg_ptimed_"+id)?Math.round(c("rpg_psec_"+id)/c("rpg_ptimed_"+id)):null}));
 const today=localDay(cutoff===cap?cap:cutoff-1),retention={};
 for(const offset of [1,7]){let eligible=0,returned=0;for(const p of people.values()){const first=[...p.days].sort()[0];if(!first)continue;const d=new Date(first+"T12:00:00Z");d.setUTCDate(d.getUTCDate()+offset);const target=d.toISOString().slice(0,10);if(target<today){eligible++;if(p.days.has(target))returned++;}}retention["d"+offset]={eligible,returned};}
 return {version:2,views:all.length,readyViews:count(all,"rpg_ready"),titleNewViews:count(all,"rpg_title_new"),titleContinueViews:count(all,"rpg_title_continue"),failedStartViews:count(all,"rpg_start_failed"),playedViews:played.length,newGames:c("rpg_new"),continuedGames:c("rpg_continue"),newGameViews:fresh.length,newOpeningViews:count(fresh,"rpg_opening"),newFirstBattleViews:count(fresh,"rpg_b_start_harbor"),newFirstBossWinViews:count(fresh,"rpg_b_win_harbor"),firstVisitStoryClearViews:count(fresh,"rpg_ending"),storyClearViews:count(all,"rpg_ending"),playedStoryClearViews:count(played,"rpg_ending"),storyCompletions:c("rpg_ending"),storyClearBrowsers:[...people.values()].filter(p=>p.clearedInRange).length,trackedBrowsers:people.size,medianActiveSeconds:median(observed.filter(v=>v.active>0).map(v=>v.active)),carryoverViews:observed.length-all.length,withStableProgress,inactiveUnfinished,modeRows,chapterProgress,scenes,combat,puzzles,retention,cutoff};
}
// Additive save-scoped reporting using the cached full snapshot, not additional SQL.
function starbellJourneyMetrics(snapshot,x){
 const end=x.dates.at(-1),start=x.dates[0],cap=snapshot.snapshotAt||Date.now();
 if(!start||!end)return null;
 const inRange=r=>{const day=localDay(Number(r.ts));return day>=start&&day<=end;};
 const ordered=snapshot.rows.filter(r=>r.game==="starbell-preview"&&Number(r.ts)<=cap&&localDay(Number(r.ts))<=end).sort((a,b)=>Number(a.ts)-Number(b.ts)||Number(a.id)-Number(b.id));
 const visits=new Set(),sessionViews=new Set(),players=new Map(),journeys=new Map(),health={visits:0,sessions:0,missingVisitSessions:0,latestVisitAt:null,latestSessionAt:null,readyMeasured:0,readyMs:0,resourceErrors:0,runtimeErrors:0,startFailures:0,journeySessions:0,techVersionSessions:0,readyHistogram:{},deliveryRetries:0,deliveryDrops:0};
 for(const r of ordered)if(r.kind==="visit"&&r.view_id)visits.add(r.view_id);
 const val=(s,k)=>Math.max(0,Math.min(10000,Number(s[k])||0));
 for(const r of ordered){
  const ts=Number(r.ts),day=localDay(ts),d=r.data||{},s=d.signals||{},inside=inRange(r);
  if(r.kind==="visit"){if(inside){health.visits++;health.latestVisitAt=ts;}continue;}
  if(r.kind!=="session")continue;
  if(inside){health.sessions++;health.latestSessionAt=ts;if(r.view_id&&!visits.has(r.view_id))health.missingVisitSessions++;if(r.view_id)sessionViews.add(r.view_id);
   if(Number(d.techVersion)===1)health.techVersionSessions++;health.readyMeasured+=val(s,"rpg_ready_measured");health.readyMs+=val(s,"rpg_ready_ms")+100*val(s,"rpg_ready_100ms");health.deliveryRetries+=val(s,"rpg_delivery_retry");health.deliveryDrops+=val(s,"rpg_delivery_drop");for(const k of Object.keys(s)){const m=/^rpg_ready_bucket_(250|500|1000|2000|4000|8000|16000|30000|60000|over)$/.exec(k);if(m)health.readyHistogram[m[1]]=(health.readyHistogram[m[1]]||0)+val(s,k);}health.runtimeErrors+=val(s,"rpg_runtime_error");health.startFailures+=val(s,"rpg_start_failed");
   for(const k of Object.keys(s))if(/^rpg_resource_error_/.test(k))health.resourceErrors+=val(s,k);}
  if(r.visitor&&(val(s,"bond_enter")||Number(d.activeSeconds)>0)){
   if(!players.has(r.visitor))players.set(r.visitor,new Set());players.get(r.visitor).add(day);
  }
  if(Number(d.journeyVersion)!==1||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(r.run_id||""))continue;
  if(inside)health.journeySessions++;
  let j=journeys.get(r.run_id);if(!j){j={started:null,cleared:null,last:0,scene:null,mode:d.previewMode||"unknown"};journeys.set(r.run_id,j);}
  if(val(s,"rpg_new")&&j.started===null){j.started=ts;j.mode=d.previewMode||"unknown";}
  if(val(s,"rpg_ending")&&j.cleared===null)j.cleared=ts;
  if(val(s,"bond_enter")||Number(d.activeSeconds)>0||Object.keys(s).some(k=>/^rpg_(?:scene_|enter_|done_|ending|b_|p)/.test(k)&&val(s,k)>0)){j.last=ts;if(typeof d.rpgScene==="string"&&/^[a-z]+_[a-z]+_\d+$/.test(d.rpgScene))j.scene=d.rpgScene;}
 }
 let cutoff=cap;if(end<localDay(cap)){const next=new Date(end+"T12:00:00Z");next.setUTCDate(next.getUTCDate()+1);const day=next.toISOString().slice(0,10);for(const h of [7,8]){const t=Date.parse(day+"T00:00:00Z")+h*3600000;if(localDay(t)===day&&localDay(t-1)!==day){cutoff=t;break;}}}
 const cohort=[...journeys.values()].filter(j=>j.started!==null&&localDay(j.started)>=start&&localDay(j.started)<=end),mature=cohort.filter(j=>j.started<=cutoff-86400000),stalled=new Map();
 for(const j of cohort)if(j.cleared===null&&j.last>0&&j.last<=cutoff-86400000){const k=j.scene||"unknown";stalled.set(k,(stalled.get(k)||0)+1);}
 const retention={};
 for(const offset of [1,7]){let eligible=0,returned=0;for(const days of players.values()){const first=[...days].sort()[0];if(first<start||first>end)continue;const d=new Date(first+"T12:00:00Z");d.setUTCDate(d.getUTCDate()+offset);const target=d.toISOString().slice(0,10);if(target<=end&&target<localDay(cap)){eligible++;if(days.has(target))returned++;}}retention["d"+offset]={eligible,returned};}
 const modes=["portrait","landscape","unknown"].map(mode=>{const c=cohort.filter(j=>j.mode===mode);return {mode,newJourneys:c.length,cleared:c.filter(j=>j.cleared!==null).length};});
 const histogramTotal=Object.values(health.readyHistogram).reduce((n,v)=>n+v,0);const percentile=p=>{if(!histogramTotal)return null;let n=0;for(const k of [250,500,1000,2000,4000,8000,16000,30000,60000,"over"]){n+=health.readyHistogram[k]||0;if(n>=Math.ceil(histogramTotal*p))return k; }return null;};
 return {version:1,newJourneys:cohort.length,clearedJourneys:cohort.filter(j=>j.cleared!==null).length,matureJourneys:mature.length,matureCleared:mature.filter(j=>j.cleared!==null).length,clearedInRange:[...journeys.values()].filter(j=>j.cleared!==null&&localDay(j.cleared)>=start&&localDay(j.cleared)<=end).length,stalled:[...stalled].map(([scene,count])=>({scene,count})).sort((a,b)=>b.count-a.count),retention,modes,health:{...health,sessionViews:sessionViews.size,meanReadyMs:health.readyMeasured?Math.round(health.readyMs/health.readyMeasured):null,readyP50Upper:percentile(.5),readyP95Upper:percentile(.95),histogramSamples:histogramTotal},covered:health.journeySessions>0||cohort.length>0};
}
// Per-game connection audit from the existing snapshot, never an additional D1 query.
// Actual entry is independent of delivery of its separate page-visit beacon.
function observedPlay(snapshot,x){
 const key=r=>r.game+"|"+r.view_id;
 const known=new Set(snapshot.rows.filter(r=>r.kind==="visit"&&r.view_id&&localDay(Number(r.ts))<=x.range.end).map(key));
 const current=new Set(x.rows.filter(r=>r.kind==="visit"&&r.view_id).map(key));
 const byGame=new Map();
 for(const r of x.rows){
  if(r.kind!=="session"||!r.game||r.game==="hub"||!r.view_id)continue;
  const d=r.data,s=d.signals||{},id=key(r);
  const entered=r.game==="starbell-preview"?Number(s.bond_enter)>0||Number(s.rpg_new)>0||Number(s.rpg_continue)>0:
   r.game==="cat-bond"?Number(s.bond_enter)>0:Number(s.funnel_first_run)>0||Number(d.starts)>0;
  // A story clear proves play for its matched visit, but a carryover clear
  // alone is not evidence of a new entry today.
  if(!entered&&!(r.game==="starbell-preview"&&current.has(id)&&Number(s.rpg_ending)>0))continue;
  if(!byGame.has(r.game))byGame.set(r.game,new Set());
  byGame.get(r.game).add(id);
 }
 return Object.fromEntries([...byGame].map(([game,ids])=>{
  let matched=0,carryover=0,unmatched=0;
  for(const id of ids){if(current.has(id))matched++;else if(known.has(id))carryover++;else unmatched++;}
  return [game,{views:ids.size,matched,carryover,unmatched}];
 }));
}
function collectionHealth(snapshot,x){
 const visits=new Set(snapshot.rows.filter(r=>r.kind==="visit"&&r.view_id&&localDay(Number(r.ts))<=x.range.end).map(r=>r.game+"|"+r.view_id)),games=new Map();
 for(const r of x.rows){if(!r.game||!["visit","session"].includes(r.kind))continue;let g=games.get(r.game);if(!g){g={game:r.game,visits:0,sessions:0,matched:0,unmatched:0,unidentified:0,latestVisitAt:null,latestSessionAt:null,viewsWithSession:new Set()};games.set(r.game,g);}
 const ts=Number(r.ts);if(r.kind==="visit"){g.visits++;g.latestVisitAt=Math.max(g.latestVisitAt||0,ts);}else{g.sessions++;g.latestSessionAt=Math.max(g.latestSessionAt||0,ts);if(!r.view_id)g.unidentified++;else if(visits.has(r.game+"|"+r.view_id)){g.matched++;g.viewsWithSession.add(r.view_id);}else g.unmatched++;}}
 return [...games.values()].map(({viewsWithSession,...g})=>({...g,viewsWithSession:viewsWithSession.size}));
}
function mainStats(x){
  const {rows,dates}=x,visits=rows.filter(r=>r.kind==="visit"),sessions=rows.filter(r=>r.kind==="session");
  const sum=(r,k)=>r.reduce((a,b)=>a+Math.max(0,Number(b.data[k])||0),0);
  // Reuse the loaded snapshot. A missing browser ID is not a new browser.
  // D1 is the next Pacific calendar day after first observed visit within this
  // report window; exclude cohorts whose next day has not finished.
  const scopedMetrics=(visits,sessions)=>{
  const browserDays=new Map(),dayIndexes=new Map(dates.map((day,i)=>[day,i]));
  for(const v of visits){
    if(!v.visitor)continue;
    const day=localDay(Number(v.ts)||Date.parse(v.day+"T00:00:00Z"));
    const index=dayIndexes.get(day);
    if(index==null)continue;
    if(!browserDays.has(v.visitor))browserDays.set(v.visitor,new Set());
    browserDays.get(v.visitor).add(index);
  }
  let d1Eligible=0,d1Returned=0,d7Eligible=0,d7Returned=0;
  for(const daysOf of browserDays.values()){
    const first=Math.min(...daysOf);
    if(first+7<dates.length&&dates[first+7]<localDay(x.snapshotAt||Date.now())){d7Eligible++;if(daysOf.has(first+7))d7Returned++;}
    if(first+1>=dates.length||dates[first+1]>=localDay(x.snapshotAt||Date.now()))continue;
    d1Eligible++;
    if(daysOf.has(first+1))d1Returned++;
  }
  const measuredSessions=sessions.filter(v=>v.view_id&&v.data.seconds!=null&&Number.isFinite(Number(v.data.seconds))&&Number(v.data.seconds)>=0);
  const measuredSessionCount=uniq(measuredSessions.map(v=>v.view_id));
  return {
    uniqueBrowsers:browserDays.size||null,
    untrackedBrowserVisits:visits.filter(v=>!v.visitor).length,
    avgSessionSeconds:measuredSessionCount?Math.round(sum(measuredSessions,"seconds")/measuredSessionCount):null,
    measuredSessionCount,
    shareClicks:sessions.some(v=>v.data.shares!=null&&Number.isFinite(Number(v.data.shares))&&Number(v.data.shares)>=0)?sum(sessions,"shares"):null,
    d1Eligible,d1Returned,d7Eligible,d7Returned
  };
  };
  const score=(part)=>{
    const visitsOf=part.filter(r=>r.kind==="visit"),sessionsOf=part.filter(r=>r.kind==="session");
    const pageviews=visitsOf.length,distinctPageVisits=uniq(visitsOf.map(pageVisitKey));
    const times=sum(sessionsOf,"seconds"),signals={};
    const visitIds=new Set(visitsOf.map(r=>r.view_id).filter(Boolean));
    const viewsWith=(predicate)=>new Set(sessionsOf.filter(r=>predicate(r.data))
      .map(r=>r.view_id).filter(id=>visitIds.has(id)));
    // First-run/first-finish signals are the canonical page-load funnel.
    // Legacy rows fall back to real counters; each page load contributes once.
    const bondIds=new Set(["cat-bond","starbell-preview"]);
    const isBond=part.every(r=>bondIds.has(r.game)||!r.game)&&part.some(r=>bondIds.has(r.game));
    // Cat Bond "play" means entering the game world (bond_entered), not
    // starting an individual battle. Other games use their first-run signal.
    const startedIds=viewsWith(d=>isBond?Number(d.signals?.bond_enter)>0:
      Number(d.signals?.funnel_first_run)>0||Number(d.starts)>0);
    const finishedIds=viewsWith(d=>Number(d.signals?.funnel_first_finish)>0||Number(d.ends)>0);
    const finishedStarted=[...finishedIds].filter(id=>startedIds.has(id));
    const funnelAvailable=sessionsOf.some(r=>r.view_id&&visitIds.has(r.view_id)&&
      ((isBond&&Number(r.data.signals?.bond_enter)>0)||Number(r.data.signals?.funnel_first_run)>0||Number(r.data.signals?.funnel_first_finish)>0||
       Number(r.data.starts)>0||Number(r.data.ends)>0));
    const visitFunnel=funnelAvailable?{pageviews:distinctPageVisits,startedViews:startedIds.size,
      finishedViews:finishedStarted.length,scope:"page-load-funnel"}:null;
    // Funnel denominators always count unique page visits, never battle-count
    // / visit. Cat Bond's old starts mixed game entry and fighting, so only
    // visits explicitly tagged with v11 tracking can enter its new funnel.
    const v2Ids=new Set(visitsOf.filter(r=>bondIds.has(r.game)&&
      Number(r.data.trackingVersion)>=11&&r.view_id).map(r=>r.view_id));
    const v2Entered=new Set(sessionsOf.filter(r=>v2Ids.has(r.view_id)&&
      Number(r.data.signals?.bond_enter)>0).map(r=>r.view_id));
    const v2Finished=new Set(sessionsOf.filter(r=>v2Entered.has(r.view_id)&&
      Number(r.data.signals?.bond_battle_end_v2)>0).map(r=>r.view_id));
    const pv=isBond?v2Ids.size:distinctPageVisits;
    const entered=isBond?v2Entered.size:startedIds.size;
    const finished=isBond?v2Finished.size:finishedStarted.length;
    const conversion=funnelAvailable||isBond?{pageviews:pv,startedViews:entered,finishedViews:finished,
      visitStart:pct(entered,pv),startFinish:pct(finished,entered),
      visitFinish:pct(finished,pv),version:isBond?11:null}:null;
    const historicalVisitFunnel=isBond?visitFunnel:null;
    for(const r of sessionsOf)for(const [k,v] of Object.entries(r.data.signals||{})){
      if(/^[a-z0-9_-]{2,40}$/.test(k)&&Number.isFinite(Number(v))&&Number(v)>0)signals[k]=(signals[k]||0)+Math.min(10000,Number(v));
    }
    return {pageviews,headlineMetrics:scopedMetrics(visitsOf,sessionsOf),visitors:visitors(visitsOf),sessions:uniq([...visitsOf,...sessionsOf].map(r=>r.view_id)),startedViews:startedIds.size,startRate:funnelAvailable?pct(startedIds.size,distinctPageVisits):null,visitFunnel,starts:sum(sessionsOf,"starts"),ends:sum(sessionsOf,"ends"),abandons:sum(sessionsOf,"abandons"),retries:sum(sessionsOf,"retries"),shares:sum(sessionsOf,"shares"),clicks:sum(sessionsOf,"clicks"),completion:sum(sessionsOf,"completion"),avgSeconds:sessionsOf.length?Math.round(times/Math.max(1,uniq(sessionsOf.map(r=>r.view_id)))):0,signals,conversion,historicalVisitFunnel};
  };
  const breakdown=(key)=>{let m=new Map();for(let r of visits){let v=tidy(r.data[key],100);if(!v)v=key==="referrer"&&r.data.source==="direct"?"direct_no_referrer":"unknown";m.set(v,(m.get(v)||0)+1)}return [...m].map(([name,value])=>({name,value})).sort((a,b)=>b.value-a.value).slice(0,16)};
  const engagement=(g)=>{
    const v=g.filter(r=>r.kind==="visit"&&Number(r.data.metricsVersion)>=1&&r.view_id),ids=new Map(v.map(r=>[r.view_id,r]));
    if(!ids.size)return null;
    const events=new Map();for(const r of g)if(r.kind==="session"&&ids.has(r.view_id)){if(!events.has(r.view_id))events.set(r.view_id,[]);events.get(r.view_id).push(r.data);}
    const played=new Set(),active=new Map(),knownBrowsers=new Set(),effectiveBrowsers=new Set(),reached=new Map(),counts=new Map();
    for(const [id,es] of events){const bond=["cat-bond","starbell-preview"].includes(ids.get(id).game);if(es.some(e=>bond?Number(e.signals?.bond_enter)>0:Number(e.signals?.funnel_first_run)>0||Number(e.starts)>0))played.add(id);active.set(id,es.reduce((n,e)=>n+Math.max(0,Math.min(3600,Number(e.activeSeconds)||0)),0));for(const e of es)for(const [k,n] of Object.entries(e.signals||{})){if(!/^rpg_[a-z0-9_-]{1,35}$/.test(k)||!(Number(n)>0))continue;if(!reached.has(k))reached.set(k,new Set());reached.get(k).add(id);counts.set(k,(counts.get(k)||0)+Math.min(10000,Number(n)));}}
    for(const id of played){const visitor=ids.get(id).visitor;if(visitor){knownBrowsers.add(visitor);if(active.get(id)>=300)effectiveBrowsers.add(visitor);}}
    const mature=[...played].filter(id=>Number(ids.get(id).ts)<=Number(x.snapshotAt||Date.now())-300000||active.get(id)>=300),five=mature.filter(id=>active.get(id)>=300).length;
    const mode={};for(const name of ["portrait","landscape","unknown"]){const cohort=[...ids].filter(([,r])=>(r.data.previewMode||"unknown")===name);mode[name]={views:cohort.length,played:cohort.filter(([id])=>played.has(id)).length,effective:cohort.filter(([id])=>active.get(id)>=300).length};}
    const signalViews=Object.fromEntries([...reached].map(([k,set])=>[k,set.size]));
    const identities=k=>new Set([...(reached.get(k)||[])].map(id=>ids.get(id)?.visitor).filter(Boolean));
    const chapterProgress={};
    for(const key of ["prologue","harbor","forest","forge","sky","library","starfall","finale","epilogue"]){
      const entered=identities("rpg_enter_"+key),finished=identities("rpg_done_"+key);
      chapterProgress[key]={entered:entered.size,finished:finished.size,finishedFromEntered:[...finished].filter(id=>entered.has(id)).length};
    }
    const bySource=new Map(),daily=new Map(),firstEffective=new Map();
    for(const [id,r] of ids){
      const d=r.data,s=String(d.utmSource||(d.source==="external"?d.referrer:d.source==="internal"?"internal":"direct")||"unknown").toLowerCase().slice(0,60);
      const channel=s==="gamepix"||/(^|\.)gamepix\.com$/.test(s)?"gamepix":/(^|\.)bsky\.(app|social)$/.test(s)?"bluesky":s==="itchio"||/(^|\.)itch\.(io|zone)$/.test(s)?"itch":s;
      if(!bySource.has(channel))bySource.set(channel,{source:channel,views:0,played:0,effective:0});
      const z=bySource.get(channel);z.views++;if(played.has(id))z.played++;if(active.get(id)>=300)z.effective++;
      if(r.visitor&&played.has(id)&&active.get(id)>=300){
        const day=localDay(Number(r.ts)||Date.parse(r.day+"T00:00:00Z"));
        if(!daily.has(day))daily.set(day,new Set());daily.get(day).add(r.visitor);
        if(!firstEffective.has(r.visitor)||day<firstEffective.get(r.visitor))firstEffective.set(r.visitor,day);
      }
    }
    const dailyEffective=dates.map(day=>({day,effective:daily.get(day)?.size||0,firstObserved:[...firstEffective.values()].filter(x=>x===day).length}));
    const sourceMetrics=[...bySource.values()].sort((a,b)=>b.views-a.views);
    return {trackedViews:ids.size,playedViews:played.size,playedBrowsers:knownBrowsers.size,effectiveBrowsers:effectiveBrowsers.size,fiveMinuteEligible:mature.length,fiveMinuteViews:five,avgActiveSeconds:played.size?Math.round([...played].reduce((n,id)=>n+(active.get(id)||0),0)/played.size):null,mode,sourceMetrics,dailyEffective,chapterProgress,signalViews,signalCounts:Object.fromEntries(counts)};
  };
  // All-version story funnel: one page load is one unit at every stage.
  // An explicit ending proves play even when the entry beacon was lost.
  // Carryover/orphan ending events remain in storyClears, not in a visit cohort.
  const storyVisitFunnel=(g,storyClears)=>{
    const visits=g.filter(r=>r.kind==="visit"),ids=new Set(visits.map(r=>r.view_id).filter(Boolean));
    const played=new Set(),cleared=new Set();
    for(const r of g){
      if(r.kind!=="session"||!ids.has(r.view_id))continue;
      const s=r.data.signals||{},ending=Number(s.rpg_ending)>0;
      if(ending||Number(s.bond_enter)>0||Number(s.rpg_new)>0||Number(s.rpg_continue)>0)played.add(r.view_id);
      if(ending)cleared.add(r.view_id);
    }
    const pageviews=uniq(visits.map(pageVisitKey));
    return {pageviews,startedViews:played.size,finishedViews:storyClears==null?null:cleared.size,scope:"observed-all-version-story-visits"};
  };
  const byGame=[...new Set(rows.map(r=>r.game).filter(Boolean))].map(game=>{let g=rows.filter(r=>r.game===game);let z=score(g);const sources={direct:0,internal:0,external:0};for(let r of g.filter(r=>r.kind==="visit")){if(r.data.source in sources)sources[r.data.source]++}const previewModes=game==="starbell-preview"?Object.fromEntries(["portrait","landscape","unknown"].map(mode=>[mode,g.filter(r=>r.kind==="visit"&&(r.data.previewMode||"unknown")===mode).length])):undefined;const rpgDiagnostics=previewModes?starbellDiagnostics(g,x):null;const observedClears=previewModes?g.filter(r=>r.kind==="session").reduce((n,r)=>n+Math.min(10000,Math.max(0,Math.floor(Number(r.data.signals?.rpg_ending)||0))),0):0;const storyClears=previewModes?(observedClears>0||rpgDiagnostics?observedClears:null):null;return {game,...z,sources,engagement:engagement(g),...(previewModes?{previewModes,storyClears,storyVisitFunnel:storyVisitFunnel(g,storyClears),rpgDiagnostics}:{})}}).sort((a,b)=>b.pageviews-a.pageviews);
  const byDay=dates.map(day=>{let r=rows.filter(x=>localDay(Number(x.ts)||Date.parse(x.day+"T00:00:00Z"))===day),v=r.filter(x=>x.kind==="visit"),s=r.filter(x=>x.kind==="session");return {day,pageviews:v.length,visitors:visitors(v),starts:sum(s,"starts"),retries:sum(s,"retries"),shares:sum(s,"shares")}});
  // Acquisition view: one compact channel row across all visible games.
  // Only real game-page visits count towards start rate; homepage and internal hops
  // are excluded. Joining by view_id avoids double-counting incremental beacons.
  const eligible=new Set(["pawsibly-innocent","cat-bond","elsewhere","tiny-town","flip-dash","parcel-panic","pocket-aquarium","starbell-preview"]);
  // itch.io embeds use both utm_source=itch and utm_source=itchio (Cat Bond).
  // Canonicalize at report time so previously stored visits are re-attributed
  // without fabricating any new player events or altering the original logs.
  const normalizeSource=s=>{
    const v=String(s||"").toLowerCase();
    if(/(^|\.)bsky\.(app|social)$/.test(v))return "bluesky";
    if(v==="gamepix"||/(^|\.)gamepix\.com$/.test(v))return "gamepix";
    if(["itch","itch.io","itchio"].includes(v)||/(^|\.)itch\.(io|zone)$/.test(v))return "itch";
    return s;
  };
  const sessionsByView=new Map();
  for(const r of sessions){
    if(!r.view_id||!eligible.has(r.game))continue;
    if(!sessionsByView.has(r.view_id))sessionsByView.set(r.view_id,[]);
    sessionsByView.get(r.view_id).push(r);
  }
  const channels=new Map(),seenVisits=new Set();
  for(const r of visits){
    if(!eligible.has(r.game))continue;
    const id=pageVisitKey(r);
    const d=r.data||{};
    const source=normalizeSource(tidy(d.utmSource,45)||(d.source==="external"&&d.referrer?tidy(d.referrer,60):d.source==="internal"?"internal":"direct"));
    // Internal navigation is not an acquisition channel; new visits inherit
    // their first-party landing source through telemetry.js.
    if(source==="internal")continue;
    if(!channels.has(source))channels.set(source,{source,pageviews:0,views:0,startedViews:0,starts:0,ends:0,abandons:0,seconds:0});
    const z=channels.get(source);
    z.pageviews++; // raw page-load count; refreshes/reopens are real pageviews
    if(seenVisits.has(id))continue;
    seenVisits.add(id);
    z.views++; // distinct page visit, only for conversion denominators
    const events=sessionsByView.get(r.view_id)||[];
    if(events.some(s=>Number(s.data.signals?.funnel_first_run)>0||Number(s.data.starts)>0))z.startedViews++;
    z.starts+=events.reduce((n,s)=>n+Math.max(0,Number(s.data.starts)||0),0);
    z.ends+=events.reduce((n,s)=>n+Math.max(0,Number(s.data.ends)||0),0);
    z.abandons+=events.reduce((n,s)=>n+Math.max(0,Number(s.data.abandons)||0),0);
    z.seconds+=events.reduce((n,s)=>n+Math.max(0,Number(s.data.seconds)||0),0);
  }
  const byChannel=[...channels.values()].map(z=>({
    source:z.source,pageviews:z.pageviews,startedViews:z.startedViews,starts:z.starts,ends:z.ends,abandons:z.abandons,
    startRate:pct(z.startedViews,z.views),
    seconds:z.seconds,avgSeconds:z.views?Math.round(z.seconds/z.views):0
  })).sort((a,b)=>b.pageviews-a.pageviews);
  // Click-attribution is opt-in by telemetry version, so historical visits do
  // not distort this new conversion baseline (no invented 0-click sessions).
  const featuredIds=["pawsibly-innocent","tiny-town","cat-bond","elsewhere","starbell-preview"];
  const homeSessions=new Map();
  for(const s of sessions.filter(s=>s.game==="hub"&&s.view_id)){
    if(!homeSessions.has(s.view_id))homeSessions.set(s.view_id,[]);
    homeSessions.get(s.view_id).push(s);
  }
  const homeBySource=new Map(),homeClickCounts=Object.fromEntries(featuredIds.map(id=>[id,0])),seenHomeViews=new Set();
  for(const v of visits.filter(v=>v.game==="hub"&&v.data.hubClickVersion===1)){
    const id=pageVisitKey(v);
    if(seenHomeViews.has(id))continue;seenHomeViews.add(id);
    const d=v.data||{};
    const source=normalizeSource(tidy(d.utmSource,45)||(d.source==="external"&&d.referrer?tidy(d.referrer,60):d.source==="internal"?"internal":"direct"));
    if(source==="internal")continue;
    if(!homeBySource.has(source))homeBySource.set(source,{source,visits:0,clickedViews:0,clicks:0});
    const z=homeBySource.get(source);z.visits++;
    const signals={};
    for(const s of homeSessions.get(v.view_id)||[]){
      for(const [key,value] of Object.entries(s.data.signals||{})){
        if(!key.startsWith("hub_card_")||!Number.isFinite(Number(value))||Number(value)<=0)continue;
        signals[key]=(signals[key]||0)+Math.min(100,Number(value));
      }
    }
    const clicks=Object.values(signals).reduce((n,x)=>n+x,0);
    if(clicks>0)z.clickedViews++;z.clicks+=clicks;
    for(const gameId of featuredIds)homeClickCounts[gameId]+=(signals["hub_card_"+gameId.replaceAll("-","_")]||0);
  }
  const homeSources=[...homeBySource.values()].map(z=>({...z,clickRate:pct(z.clickedViews,z.visits)})).sort((a,b)=>b.visits-a.visits);
  const homeViews=homeSources.reduce((n,z)=>n+z.visits,0),homeClickedViews=homeSources.reduce((n,z)=>n+z.clickedViews,0);
  const homeFunnel={visits:homeViews,clickedViews:homeClickedViews,clickRate:pct(homeClickedViews,homeViews),byGame:homeClickCounts,bySource:homeSources};
  // These events are first-party gameplay from itch.io-attributed game loads,
  // not itch.io's own Browser Plays or creator project-page views.
  const itchByGame=new Map(),itchSeen=new Set();
  for(const v of visits){
    if(!eligible.has(v.game))continue;
    const d=v.data||{},ref=String(d.referrer||"").toLowerCase(),utm=String(d.utmSource||"").toLowerCase();
    if(!["itch","itch.io","itchio"].includes(utm)&&!/(^|\.)itch\.(io|zone)$/.test(ref))continue;
    const id=v.game+":"+pageVisitKey(v);
    if(itchSeen.has(id))continue;itchSeen.add(id);
    if(!itchByGame.has(v.game))itchByGame.set(v.game,{game:v.game,pageviews:0,startedViews:0,starts:0,ends:0,completions:0,seconds:0});
    const z=itchByGame.get(v.game),events=sessionsByView.get(v.view_id)||[];
    z.pageviews++;
    if(events.some(s=>Number(s.data.starts)>0))z.startedViews++;
    z.starts+=events.reduce((n,s)=>n+Math.max(0,Number(s.data.starts)||0),0);
    z.ends+=events.reduce((n,s)=>n+Math.max(0,Number(s.data.ends)||0),0);
    z.completions+=events.reduce((n,s)=>n+Math.max(0,Number(s.data.completion)||0),0);
    z.seconds+=events.reduce((n,s)=>n+Math.max(0,Number(s.data.seconds)||0),0);
  }
  const itchGames=[...itchByGame.values()].map(z=>({
    ...z,startRate:pct(z.startedViews,z.pageviews),avgSeconds:z.pageviews?Math.round(z.seconds/z.pageviews):0
  })).sort((a,b)=>b.pageviews-a.pageviews);
  const itch={source:"first-party-game-events",pageviews:itchGames.reduce((n,z)=>n+z.pageviews,0),
    starts:itchGames.reduce((n,z)=>n+z.starts,0),games:itchGames};
  const total=score(rows.filter(r=>r.game!=="hub"));
  const all=score(rows);
  const headlineMetrics=scopedMetrics(visits,sessions);
  return {days:x.days,from:x.from,updated:new Date().toISOString(),lastEventAt:rows.length&&rows.some(z=>Number(z.ts)>0)?new Date(Math.max(...rows.map(z=>Number(z.ts)||0))).toISOString():null,partial:x.partial,records:rows.length,itch,rollup:{...all,headlineMetrics,gameStarts:total.starts,gameAvgSeconds:total.avgSeconds,completions:total.completion,unknownPastVisits:0},byGame,byDay,byChannel,homeFunnel,sources:breakdown("source"),referrers:breakdown("referrer"),devices:breakdown("_device"),countries:breakdown("_country"),sites:breakdown("site")};
}
function elsewhereStats(x){
 // Track only the current eight-world dream-life edition, keeping older story editions separate.
 const rows=x.rows.filter(r=>r.data.edition==="life-v5"&&Number(r.data.scenes)===5),runsById=new Map(),worlds=["amalfi","paris","tokyo","moon","monday","iceland","maldives","swiss"];
 for(const r of rows){
   const id=r.run_id||r.data.runId||r.visitor+"-"+(r.data.session||"na");
   if(!runsById.has(id))runsById.set(id,{world:r.data.world||"no-work",visitor:r.visitor||id,opened:false,views:new Set(),completed:new Set(),finished:false,restarted:0});
   const z=runsById.get(id),ev=r.event_name||r.data.event||"",ch=Number(r.data.chapter);
   z.world=r.data.world||z.world;
   if(ev==="world_open")z.opened=true;
   if(ev==="chapter_view"&&ch>=1&&ch<=5)z.views.add(ch);
   if(ev==="chapter_completed"&&ch>=1&&ch<=5)z.completed.add(ch);
   if(ev==="life_completed")z.finished=true;
   if(ev==="life_restarted")z.restarted++;
 }
 const runs=[...runsById.values()],opened=runs.filter(r=>r.opened),has=(k,phase)=>runs.filter(r=>r[phase].has(k)).length;
 const finished=opened.filter(r=>r.finished).length;
 const visitorGroups=new Map();
 for(const r of opened){if(!visitorGroups.has(r.visitor))visitorGroups.set(r.visitor,[]);visitorGroups.get(r.visitor).push(r);}
 const replayVisitors=[...visitorGroups.values()].filter(a=>a.length>=2||a.some(r=>r.restarted>0)).length;
 const continueRates=Array.from({length:4},(_,i)=>{const from=i+1,eligible=has(from,"completed"),continued=runs.filter(r=>r.completed.has(from)&&r.views.has(from+1)).length;return {from,to:from+1,eligible,continued,rate:pct(continued,eligible)};});
 const dropoff=continueRates.filter(r=>r.eligible>0).sort((a,b)=>(b.eligible-b.continued)-(a.eligible-a.continued)||a.from-b.from)[0];
 const worldSummary=worlds.map(world=>{const a=opened.filter(r=>r.world===world),done=a.filter(r=>r.finished).length;return {world,starts:a.length,ends:done,fullRate:pct(done,a.length)};});
 return {updated:new Date().toISOString(),days:x.days,from:x.from,records:rows.length,partial:x.partial,trackingVersion:10,summary:{runs:opened.length,completed:finished,fullRate:pct(finished,opened.length),replayVisitors,replayRate:pct(replayVisitors,visitorGroups.size),dropoffChapter:dropoff?.from||null,dropoffRate:dropoff?.rate??null,dropoffLost:dropoff?dropoff.eligible-dropoff.continued:0},funnel:Array.from({length:5},(_,i)=>[{step:(i+1)+"-view",value:has(i+1,"views")},{step:(i+1)+"-complete",value:has(i+1,"completed")}]).flat(),continueRates,worlds:worldSummary};
}
const cookieName="morrowwish_studio_auth", ttl=30*24*60*60;
async function signSession(exp,keyText){
 const key=await crypto.subtle.importKey("raw",new TextEncoder().encode(keyText),{name:"HMAC",hash:"SHA-256"},false,["sign"]);
 const bytes=await crypto.subtle.sign("HMAC",key,new TextEncoder().encode(String(exp)));
 return Array.from(new Uint8Array(bytes)).map(x=>x.toString(16).padStart(2,"0")).join("");
}
async function hasSession(req,env){
 const raw=(req.headers.get("cookie")||"").split(";").map(s=>s.trim()).find(x=>x.startsWith(cookieName+"="));
 if(!raw)return false;
 const match=/^(\d{10})\.([a-f0-9]{64})$/.exec(raw.slice(cookieName.length+1));
 if(!match)return false;
 const exp=Number(match[1]),now=Math.floor(Date.now()/1000);
 if(exp<=now||exp>now+ttl)return false;
 const expected=await signSession(exp,env.ARCADE_ANALYTICS_KEY);
 let diff=0;for(let i=0;i<64;i++)diff|=match[2].charCodeAt(i)^expected.charCodeAt(i);
 return diff===0;
}
async function socialPulseFor(env, base) {
 const entries = await Promise.all([
   nativeYouTubeSnapshot(env,base).then(result=>["youtube","nativeYouTube",result]),
   nativeInstagramSnapshot(env,base).then(result=>["instagram","nativeInstagram",result]),
   nativeTikTokSnapshot(env,base).then(result=>["tiktok","nativeTikTok",result]),
   nativeBlueskySnapshot(env,base).then(result=>["bluesky","nativeBluesky",result])
 ]);
 const result=structuredClone(base??{});
 for(const [id,key,patch] of entries){
   result[key]=patch[key];
   if(result.platforms)result.platforms=result.platforms.map(row=>row.id===id?patch.platforms.find(x=>x.id===id):row);
 }
 if(result.metricScope){
   result.metricScope.verifiedPosts=entries.flatMap(([id,,patch])=>patch.metricScope.verifiedPosts.filter(post=>post.platform===id));
   result.metricScope.activeApprovedPosts=result.metricScope.verifiedPosts.length;
 }
 return result;
}
export async function api(req,env){
 const p=new URL(req.url).pathname;
 if(p==="/api/auth"){
   if(req.method!=="POST")return json({error:"POST required"},405);
   if(!env.ARCADE_ANALYTICS_KEY)return json({error:"Access not configured"},503);
   if(req.headers.get("x-analytics-key")!==env.ARCADE_ANALYTICS_KEY)return json({error:"Access denied"},401);
   const exp=Math.floor(Date.now()/1000)+ttl;
   const signed=await signSession(exp,env.ARCADE_ANALYTICS_KEY);
   const response=json({ok:true,expiresInDays:30},200);
   response.headers.set("Set-Cookie",cookieName+"="+exp+"."+signed+"; Max-Age="+ttl+"; Path=/api; HttpOnly; Secure; SameSite=Strict");
   return response;
 }
 if(p==="/api/logout"){
   if(req.method!=="POST")return json({error:"POST required"},405);
   const response=json({ok:true},200);
   response.headers.set("Set-Cookie",cookieName+"=; Max-Age=0; Path=/api; HttpOnly; Secure; SameSite=Strict");
   return response;
 }
 if(!env.DB)return json({error:"Database not configured"},503);
 if(p==="/api/social/refresh"){
  if(req.method!=="POST")return json({error:"POST required"},405);
  if(!await authorizedSocialSchedule(req))return json({error:"Not authorized"},401);
  const result=await socialPulseFor(env,null);
  return json({youtube:result.nativeYouTube,instagram:result.nativeInstagram,tiktok:result.nativeTikTok,bluesky:result.nativeBluesky});
 }
 if(p.startsWith("/api/tiktok/"))return nativeTikTokRoute(req,env,
   async()=>!!env.ARCADE_ANALYTICS_KEY&&(req.headers.get("x-analytics-key")===env.ARCADE_ANALYTICS_KEY||await hasSession(req,env)),json);
 if(p.startsWith("/api/instagram/"))return nativeInstagramRoute(req,env,
   async()=>!!env.ARCADE_ANALYTICS_KEY&&(req.headers.get("x-analytics-key")===env.ARCADE_ANALYTICS_KEY||await hasSession(req,env)),json);
 if(p.startsWith("/api/youtube/"))return nativeYouTubeRoute(req,env,
   async()=>!!env.ARCADE_ANALYTICS_KEY&&(req.headers.get("x-analytics-key")===env.ARCADE_ANALYTICS_KEY||await hasSession(req,env)),json);
 if(p==="/api/session"||p==="/api/elsewhere-collect"||p==="/api/starbell-preview-session"){
  if(req.method!=="POST")return json({error:"POST required"},405);
  const preview=p==="/api/starbell-preview-session",origin=req.headers.get("Origin");
  const previewMode=origin==="https://cat-bond-preview.morrowwish.pages.dev"?"landscape":origin==="https://starbell-portrait-preview.morrowwish.pages.dev"?"portrait":origin==="https://morrowwish.vercel.app"?"responsive":null;
  if(preview&&!previewMode)return json({error:"Origin not allowed"},403);
  if(!preview&&origin){try{if(!new Set([new URL(req.url).origin,"https://morrowwish.vercel.app"]).has(new URL(origin).origin))return json({error:"Origin not allowed"},403)}catch{return json({error:"Invalid origin"},403)}}
  const raw=await req.text();if(raw.length>4000)return json({error:"Payload too large"},413);
  let data;try{data=JSON.parse(raw)}catch{return json({error:"Invalid JSON"},400)}
  if(!data||typeof data!=="object")return json({error:"Invalid event"},400);
  const category=p==="/api/elsewhere-collect"?"elsewhere":"arcade";
  if(preview&&data.game!=="starbell-preview"||!preview&&data.game==="starbell-preview")return json({error:"Invalid game for collector"},400);
  if(category==="arcade"&&!["visit","session"].includes(data.kind))return json({error:"Invalid kind"},400);
  if(category==="elsewhere"&&!["world_open","chapter_view","choice_made","chapter_completed","life_completed","life_restarted","ending_view","share_clicked","ending_feedback"].includes(data.event))return json({error:"Invalid event"},400);
  if(preview)data.previewMode=previewMode==="responsive"?(["portrait","landscape"].includes(data.previewMode)?data.previewMode:"unknown"):previewMode;
  data._device=/mobile|android|iphone/i.test(req.headers.get("User-Agent")||"")?"mobile":"desktop";data._country=req.cf?.country||"unknown";
  const now=Date.now(),day=new Date(now).toISOString().slice(0,10),game=category==="elsewhere"?"elsewhere":tidy(data.game||"hub",40),visitor=tidy(data.visitor,80),viewId=tidy(data.viewId,90)||tidy(data.session,90)||crypto.randomUUID(),runId=tidy(data.runId,90);
  // Real gameplay and isolated deployment probes share the same D1 INSERT.
  // Probe rows live outside the arcade and story reporting categories.
  const qaGames=new Set(["pawsibly-innocent","tiny-town","elsewhere","flip-dash","parcel-panic","pocket-aquarium","cat-bond","starbell-preview"]);
  const smoke=category==="arcade"&&(data.kind==="visit"||data.kind==="session")&&data.smokeProbe==="mw-qa-v1"&&/^mw-qa-[0-9a-f-]{36}$/.test(viewId)&&qaGames.has(game);
  const storageCategory=smoke?"diagnostic":category;
  await env.DB.prepare("INSERT INTO events(category,day,ts,game,visitor,view_id,run_id,event_name,kind,payload) VALUES(?,?,?,?,?,?,?,?,?,?)").bind(storageCategory,day,now,game,visitor,viewId,runId,tidy(data.event,48),tidy(data.kind,48),JSON.stringify(data)).run();
  const accepted=json({ok:true},202);if(preview){accepted.headers.set("Access-Control-Allow-Origin",origin);accepted.headers.set("Vary","Origin");}return accepted;
 }
 // Only isolated diagnostic tokens may be queried; this endpoint never
 // exposes real user events. Delete the matching probe immediately on read.
 if(p==="/api/diagnostic-check"){
  if(req.method!=="GET")return json({error:"GET required"},405);
  const probe=new URL(req.url).searchParams.get("probe")||"";
  if(!/^mw-qa-[0-9a-f-]{36}$/.test(probe))return json({error:"Invalid diagnostic probe"},400);
  const query=await env.DB.prepare("SELECT kind,payload FROM events WHERE category=? AND view_id=? ORDER BY id ASC LIMIT 4").bind("diagnostic",probe).all();
  const results=query.results||[],visits=results.filter(r=>r.kind==="visit"),sessions=results.filter(r=>r.kind==="session");
  const sawStart=sessions.some(r=>Number(JSON.parse(r.payload||"{}").starts)>=1);
  const sawEnd=sessions.some(r=>Number(JSON.parse(r.payload||"{}").ends)>=1);
  if(results.length)await env.DB.prepare("DELETE FROM events WHERE category=? AND view_id=?").bind("diagnostic",probe).run();
  return json({recorded:visits.length>0,sessionRecorded:sessions.length>0,startRecorded:sawStart,endRecorded:sawEnd,removed:results.length>0});
 }
 if(p==="/api/reset-metrics"){
  if(req.method!=="POST")return json({error:"POST required"},405);
  if(!env.ARCADE_ANALYTICS_KEY)return json({error:"Dashboard key not configured"},503);
  // Require a first-party browser request, not just an authenticated cross-site form.
  const caller=req.headers.get("Origin")||req.headers.get("Referer");
  let callerOrigin;try{callerOrigin=new URL(caller).origin}catch{return json({error:"Origin required"},403)}
  if(!new Set([new URL(req.url).origin,"https://morrowwish.vercel.app"]).has(callerOrigin))return json({error:"Origin not allowed"},403);
  if((req.headers.get("Content-Type")||"").split(";")[0].trim().toLowerCase()!=="application/json")return json({error:"JSON required"},415);
  if(req.headers.get("X-Morrowwish-Reset")!=="confirmed")return json({error:"Confirmation header required"},400);
  if(req.headers.get("x-analytics-key")!==env.ARCADE_ANALYTICS_KEY && !(await hasSession(req,env)))return json({error:"Access denied"},401);
  let data;try{data=await req.json()}catch{return json({error:"Invalid JSON"},400)}
  if(data?.confirm!=="RESET_METRICS")return json({error:"Confirmation required"},400);
  // Clear only anonymous dashboard events. Never destroy the D1 table, schema,
  // player saves, campaign schedules or static provider status snapshots.
  const result=await env.DB.prepare("DELETE FROM events WHERE category IN ('arcade','elsewhere','diagnostic')").run();
  analyticsStates.delete(env.DB);
  if(env.ANALYTICS_CACHE_KEY)analyticsNamedStates.delete(env.ANALYTICS_CACHE_KEY);
  return json({ok:true,removed:result.meta?.changes??null});
 }
  // Keep an authenticated verification endpoint, but use the same complete
  // Pacific-time event read as the dashboard instead of a separate UTC aggregate.
  if(p==="/api/cat-bond-traffic-audit"){
    if(req.method!=="GET")return json({error:"GET required"},405);
    if(!env.ARCADE_ANALYTICS_KEY)return json({error:"Dashboard key not configured"},503);
    if(req.headers.get("x-analytics-key")!==env.ARCADE_ANALYTICS_KEY && !(await hasSession(req,env)))return json({error:"Access denied"},401);
    const state=analyticsState(env);
    if(Date.now()<state.until)return analyticsUnavailable(state);
    try{
    const x=await read(req,env,"arcade"),stats=mainStats(x);
    const row=stats.byGame.find(g=>g.game==="cat-bond"),f=row?.historicalVisitFunnel||{};
    const byDay=x.dates.map(day=>{
      const visits=x.rows.filter(r=>r.game==="cat-bond"&&r.kind==="visit"&&
        localDay(Number(r.ts)||Date.parse(r.day+"T00:00:00Z"))===day);
      const pageviews=visits.length;
      return {day,pageviews,rawVisits:visits.length};
    });
    let history=env.ANALYTICS_CACHE_MS!=="0"&&state.history&&Date.now()-state.history.at<analyticsTTL?state.history.value:null;
    if(!history){
      const h=await env.DB.prepare("SELECT MIN(day) AS firstDay,MAX(day) AS lastDay,COUNT(*) AS rawVisits,COUNT(*) AS pageviews FROM events WHERE category='arcade' AND game='cat-bond' AND kind='visit'").all();
      if(h.success===false)throw Error(h.error||"D1 analytics query failed");
      history=(h.results||[])[0]||{};
      state.history={at:Date.now(),value:history};
    }
    return json({game:"cat-bond",from:x.from,source:"full-d1-event-read",
      total:Number(row?.pageviews)||0,
      totals:{pageviews:Number(row?.pageviews)||0,startedViews:Number(f.startedViews)||0,finishedViews:Number(f.finishedViews)||0},
      byDay,
      history:{firstDay:history.firstDay||null,lastDay:history.lastDay||null,
        pageviews:Number(history.pageviews)||0,rawVisits:Number(history.rawVisits)||0}});
    }catch(error){return analyticsFailure(error,state);}
  }
if(p==="/api/summary"||p==="/api/elsewhere-summary"){
  if(req.method!=="GET")return json({error:"GET required"},405);
  if(!env.ARCADE_ANALYTICS_KEY)return json({error:"Dashboard key not configured"},503);
  if(req.headers.get("x-analytics-key")!==env.ARCADE_ANALYTICS_KEY && !(await hasSession(req,env)))return json({error:"Access denied"},401);
  const state=analyticsState(env);
  if(Date.now()<state.until)return analyticsUnavailable(state);
  try{
    const category=p==="/api/summary"?"arcade":"elsewhere";
    const range=requestedRange(req);
    if(range===false)return json({error:"Invalid Pacific date range"},400);
    // Arcade requires baseline history for cross-day view/sequence/journey matching.
    // Elsewhere only uses selected rows: bound its indexed read on both dates.
    const snapshotReq=range?new Request(new URL(p+"?from="+encodeURIComponent(REPORT_FROM),req.url),req):req;
    const snapshot=await read(snapshotReq,env,category,category==="elsewhere"?range:null),x=selectRange(snapshot,range);
    const result=category==="arcade"?mainStats(x):elsewhereStats(x);
    result.range=x.range;
    if(category==="arcade"){
      result.collectionHealth=collectionHealth(snapshot,x);
      const played=observedPlay(snapshot,x);
      for(const g of result.byGame)if(Object.hasOwn(played,g.game))g.observedPlay=played[g.game];
      const r=result.byGame.find(g=>g.game==="starbell-preview");if(r)r.journeyMetrics=starbellJourneyMetrics(snapshot,x);
     }
    
    result.updated=new Date(snapshot.snapshotAt).toISOString();
    if(category==="arcade")result.socialPulse=await socialPulseFor(env,typeof SOCIAL_CAMPAIGN==="undefined"?null:SOCIAL_CAMPAIGN);
    return json(result);
  }catch(error){return analyticsFailure(error,state);}
 }
 return json({error:"Not found"},404);
}
