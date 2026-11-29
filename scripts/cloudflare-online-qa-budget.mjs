// Optional online QA must never compete with real players for Free quotas.
// Only Cloudflare control-plane requests; never visit a game or query D1 rows.
import assert from 'node:assert/strict';
export function evaluate(workers,pages,d1){
 const counts=(rows,key)=>{
  assert.ok(Array.isArray(rows)&&rows.length<1000,'Incomplete usage');
  return rows.reduce((sum,row)=>{const n=row.sum?.[key];assert.ok(Number.isFinite(n)&&n>=0,'Invalid usage');return sum+n},0);
 };
 const requests=counts(workers,'requests')+counts(pages,'requests');
 const rowsRead=counts(d1,'rowsRead'),rowsWritten=counts(d1,'rowsWritten');
 const allowed=requests<50000&&rowsRead<2500000&&rowsWritten<50000;
 return {allowed,requests,rowsRead,rowsWritten};
}
function selfTest(){
 const w=n=>[{sum:{requests:n}}],d=(r,w)=>[{sum:{rowsRead:r,rowsWritten:w}}];
 assert.equal(evaluate(w(1000),w(1000),d(1,1)).allowed,true);
 assert.equal(evaluate(w(1000),w(49000),d(1,1)).allowed,false);
 assert.equal(evaluate(w(0),w(0),d(2500000,0)).allowed,false);
 assert.equal(evaluate(w(0),w(0),d(0,50000)).allowed,false);
 assert.throws(()=>evaluate(null,w(0),d(0,0)));
 assert.throws(()=>evaluate(w(-1),w(0),d(0,0)));
}
selfTest();
if(process.argv.includes('--self-test'))console.log('Cloudflare online QA budget self-test passed');
else{
 const token=process.env.CLOUDFLARE_ANALYTICS_TOKEN||process.env.CLOUDFLARE_API_TOKEN;
 const account=process.env.CLOUDFLARE_ACCOUNT_ID;
 if(!token||!account)throw Error('Optional online QA blocked: usage credentials unavailable');
 const now=new Date(),day=now.toISOString().slice(0,10);
 const query=`query Budget($accountTag:String!,$start:String!,$end:String!,$day:Date!){
 viewer { accounts(filter:{accountTag:$accountTag}){
 workersInvocationsAdaptive(limit:1000,filter:{datetime_geq:$start,datetime_leq:$end}){sum{requests} dimensions{scriptName}}
 pagesFunctionsInvocationsAdaptiveGroups(limit:1000,filter:{datetime_geq:$start,datetime_leq:$end}){sum{requests} dimensions{scriptName}}
 d1AnalyticsAdaptiveGroups(limit:1000,filter:{date_geq:$day,date_leq:$day}){sum{rowsRead rowsWritten} dimensions{databaseId date}}
 }}}`;
 const res=await fetch('https://api.cloudflare.com/client/v4/graphql',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({query,variables:{accountTag:account,start:day+'T00:00:00Z',end:now.toISOString(),day}}),signal:AbortSignal.timeout(15000)});
 if(!res.ok)throw Error('Optional online QA blocked: usage HTTP '+res.status);
 const j=await res.json(),a=j.data?.viewer?.accounts?.[0];
 if(j.errors?.length||!a)throw Error('Optional online QA blocked: incomplete account usage');
 const v=evaluate(a.workersInvocationsAdaptive,a.pagesFunctionsInvocationsAdaptiveGroups,a.d1AnalyticsAdaptiveGroups);
 console.log(JSON.stringify(v));
 if(!v.allowed)throw Error('Optional online QA blocked: 50% of at least one daily resource budget already consumed. Use local QA.');
}
