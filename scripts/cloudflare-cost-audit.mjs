// Read Cloudflare control-plane analytics only: never query production D1 data
// or make a request to a game/Worker endpoint. All dates are UTC billing days.
import fs from 'node:fs';
import {createHash} from 'node:crypto';
const token=process.env.CLOUDFLARE_ANALYTICS_TOKEN||process.env.CLOUDFLARE_API_TOKEN;
const account=process.env.CLOUDFLARE_ACCOUNT_ID;
const endpoint='https://api.cloudflare.com/client/v4/graphql';
const limits={workers:100000,rowsRead:5000000,rowsWritten:100000,deployments:500};
const now=new Date(),today=now.toISOString().slice(0,10),yesterday=new Date(Date.parse(today+'T00:00:00Z')-86400000).toISOString().slice(0,10);
const report={asOf:now.toISOString(),notes:'Adaptive analytics are estimates, not the billing ledger; today is incomplete.',days:{},deployment:null,unavailable:[]};
async function call(url,options={},credential=token){
 if(!credential||!account)throw Error('Cloudflare analytics credentials unavailable');
 const res=await fetch(url,{...options,headers:{Authorization:'Bearer '+credential,Accept:'application/json','Content-Type':'application/json'},signal:AbortSignal.timeout(20000)});
 if(!res.ok)throw Error('HTTP '+res.status);
 const json=await res.json();
 if(json.errors?.length||json.success===false)throw Error('Cloudflare denied or rejected the analytics query: '+String(json.errors?.[0]?.message||'unknown').slice(0,240));
 return json;
}
async function gql(query,variables){
 const j=await call(endpoint,{method:'POST',body:JSON.stringify({query,variables:{accountTag:account,...variables}})});
 const a=j.data?.viewer?.accounts?.[0];if(!a)throw Error('Missing account analytics');return a;
}
const workersQuery=`query Usage($accountTag: string!, $start: string!, $end: string!) {
 viewer { accounts(filter:{accountTag:$accountTag}) {
  workersInvocationsAdaptive(limit:1000,filter:{datetime_geq:$start,datetime_leq:$end}){
   dimensions { scriptName } sum { requests errors subrequests }
  }
 }}
}`;
const pagesQuery=workersQuery.replace('workersInvocationsAdaptive','pagesFunctionsInvocationsAdaptiveGroups');
const pagesHourlyQuery=pagesQuery.replace('dimensions { scriptName }','dimensions { scriptName datetimeHour }');
const d1Query=`query Usage($accountTag: string!, $start: Date, $end: Date) {
 viewer { accounts(filter:{accountTag:$accountTag}) {
  d1AnalyticsAdaptiveGroups(limit:1000,filter:{date_geq:$start,date_leq:$end}){
   dimensions { date databaseId } sum { rowsRead rowsWritten readQueries writeQueries }
  }
 }}
}`;
const queryCost=`query QueryCost($accountTag: string!, $start: string!, $end: string!) {
 viewer { accounts(filter:{accountTag:$accountTag}) {
  d1QueriesAdaptiveGroups(limit:1000,filter:{datetime_geq:$start,datetime_leq:$end}){
   count dimensions { query } sum { rowsRead rowsWritten rowsReturned }
  }
 }}
}`;
const number=x=>{if(typeof x!=='number'||!Number.isFinite(x)||x<0)throw Error('Invalid or missing usage count');return x;};
for(const day of [yesterday,today]){
 report.days[day]={workers:null,d1:null};
 try{
  const variables={start:day+'T00:00:00Z',end:day===today?now.toISOString():day+'T23:59:59Z'};
  const [workers,pages]=await Promise.all([gql(workersQuery,variables),gql(pagesQuery,variables)]);
  const a=workers.workersInvocationsAdaptive,b=pages.pagesFunctionsInvocationsAdaptiveGroups;
  if(!Array.isArray(a)||a.length>=1000||!Array.isArray(b)||b.length>=1000)throw Error('Worker or Pages usage result incomplete');
  const byScript=[...a.map(r=>({...r,product:'Workers'})),...b.map(r=>({...r,product:'Pages'}))].map(r=>({product:r.product,script:r.dimensions.scriptName,requests:number(r.sum.requests),errors:number(r.sum.errors)})).sort((a,b)=>b.requests-a.requests);
  report.days[day].workers={requests:byScript.reduce((n,r)=>n+r.requests,0),byScript};
 }catch(e){report.unavailable.push('Workers '+day+': '+e.message);}
}
try{
 const data=await gql(d1Query,{start:yesterday,end:today});const rows=data.d1AnalyticsAdaptiveGroups;
 if(!Array.isArray(rows)||rows.length>=1000)throw Error('D1 usage result incomplete');
 for(const day of [yesterday,today]){
  const selected=rows.filter(r=>r.dimensions.date===day);
  report.days[day].d1={rowsRead:selected.reduce((n,r)=>n+number(r.sum.rowsRead),0),rowsWritten:selected.reduce((n,r)=>n+number(r.sum.rowsWritten),0),byDatabase:selected.map(r=>({database:r.dimensions.databaseId,rowsRead:number(r.sum.rowsRead),rowsWritten:number(r.sum.rowsWritten)}))};
 }
}catch(e){report.unavailable.push('D1: '+e.message);}
try{
 const data=await gql(pagesHourlyQuery,{start:today+'T00:00:00Z',end:now.toISOString()});
 const rows=data.pagesFunctionsInvocationsAdaptiveGroups;
 if(!Array.isArray(rows)||rows.length>=1000)throw Error('Hourly Pages data incomplete');
 report.pagesHourly=rows.map(r=>({hour:r.dimensions.datetimeHour,script:r.dimensions.scriptName,requests:number(r.sum.requests)})).sort((a,b)=>a.hour.localeCompare(b.hour));
}catch(e){report.unavailable.push('Hourly Pages: '+e.message);}
try{
 const data=await gql(queryCost,{start:yesterday+'T00:00:00Z',end:now.toISOString()});
 const rows=data.d1QueriesAdaptiveGroups;
 if(!Array.isArray(rows)||rows.length>=1000)throw Error('D1 query cost data incomplete');
 // Do not persist SQL text or literals from production query telemetry.
 const label=q=>{
  if(/SELECT id,category,day,game,ts,visitor,view_id,run_id,event_name,kind,payload FROM events/i.test(q))return /NOT INDEXED/i.test(q)?'Incremental event read':'Historical event read';
  if(/INSERT INTO events/i.test(q))return 'Analytics event insert';
  if(/MIN\(day\).*MAX\(day\)/i.test(q))return 'Historical visit audit';
  if(/social_native_store/i.test(q))return 'Social metrics '+(q.match(/^\s*(SELECT|INSERT|UPDATE|CREATE)/i)?.[1]||'query');
  if(/MAX\(id\).*FROM events/i.test(q))return 'Event high-water mark';
  if(/DELETE FROM events/i.test(q))return 'Diagnostic or administrative event deletion';
  if(/SELECT kind,payload FROM events/i.test(q))return 'Diagnostic lookup';
  return 'Other SQL '+createHash('sha256').update(String(q)).digest('hex').slice(0,10);
 };
 report.queryCosts=rows.map(r=>({query:label(r.dimensions.query),calls:number(r.count),rowsRead:number(r.sum.rowsRead),rowsWritten:number(r.sum.rowsWritten),rowsReturned:number(r.sum.rowsReturned)})).sort((a,b)=>b.rowsRead-a.rowsRead).slice(0,12);
}catch(e){report.unavailable.push('D1 query cost: '+e.message);}
try{
 const start=today.slice(0,7)+'-01';let count=0,finished=false;const seen=new Set();
 for(let page=1;page<=25;page++){
  const data=await call('https://api.cloudflare.com/client/v4/accounts/'+account+'/pages/projects/morrowwish/deployments?per_page=20&page='+page,{},process.env.CLOUDFLARE_API_TOKEN||token);
  if(!Array.isArray(data.result))throw Error('Missing deployment list');
  const items=data.result;
  for(const item of items){
   if(!item.created_on||!item.id)throw Error('Missing deployment identity');
   if(seen.has(item.id))throw Error('Deployment pagination repeated a record; count unavailable');
   seen.add(item.id);
   if(item.created_on.slice(0,10)>=start)count++;
  }
  if(items.length<20||items.some(x=>x.created_on.slice(0,10)<start)){finished=true;break;}
 }
 report.deployment={project:'morrowwish',month:start.slice(0,7),count,complete:finished};
}catch(e){report.unavailable.push('Pages deployment history: '+e.message);}
const pct=(n,max)=>Math.round(n/max*1000)/10;
const rows=['# Cloudflare resource budget (UTC)','',report.notes,'','| Date | Worker requests / 100k | D1 rows read / 5m | D1 rows written / 100k |','|---|---:|---:|---:|'];
const fmt=(n,max)=>n==null?'Unavailable':n.toLocaleString('en-US')+' ('+pct(n,max)+'%)';
const alerts=[],details=[];
for(const [day,v] of Object.entries(report.days)){
 rows.push('| '+day+' | '+fmt(v.workers?.requests,limits.workers)+' | '+fmt(v.d1?.rowsRead,limits.rowsRead)+' | '+fmt(v.d1?.rowsWritten,limits.rowsWritten)+' |');
 for(const [label,n,max] of [['Worker requests',v.workers?.requests,limits.workers],['D1 reads',v.d1?.rowsRead,limits.rowsRead],['D1 writes',v.d1?.rowsWritten,limits.rowsWritten]]){
  if(n!=null&&n>=max*.5)alerts.push(day+' '+label+' at '+pct(n,max)+'% (investigate before further nonessential online QA)');
 }
 for(const s of v.workers?.byScript||[])details.push(day+' '+s.product+' '+String(s.script||'unknown').replaceAll('|','')+': '+s.requests.toLocaleString('en-US')+' requests');
}
if(details.length)rows.push('',...details);
if(report.deployment){const d=report.deployment;rows.push('', 'Pages project retained deployment records this month: '+d.count+(d.complete?'':' (lower bound)')+' (reference: 500 monthly builds; deployment history is not the billing ledger)');if(d.count>=250)alerts.push('High retained deployment count: consolidate releases; this is not a verified billed build count');}
if(report.pagesHourly?.length)rows.push('','Recent hourly Pages invocations (UTC):',...report.pagesHourly.slice(-12).map(x=>'- '+x.hour+' '+x.script+': '+x.requests.toLocaleString('en-US')));
if(report.queryCosts?.length)rows.push('','Top D1 query costs (last two UTC days):',...report.queryCosts.map(x=>'- '+x.query+': '+x.rowsRead.toLocaleString('en-US')+' read / '+x.rowsWritten.toLocaleString('en-US')+' written / '+x.calls.toLocaleString('en-US')+' calls'));
if(report.unavailable.length)rows.push('','**Unavailable (not zero):**',...report.unavailable.map(x=>'- '+x));
if(alerts.length)rows.push('','**Budget alerts:**',...alerts.map(x=>'- '+x));
const summary=rows.join('\n')+'\n';
console.log(summary);if(process.env.GITHUB_STEP_SUMMARY)fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY,summary);
fs.writeFileSync('cloudflare-cost-report.json',JSON.stringify(report,null,2)+'\n');
if(report.unavailable.length||alerts.length)process.exitCode=1;
