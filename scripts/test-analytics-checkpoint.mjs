import assert from 'node:assert/strict';
import fs from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {api} from '../src/analytics.js';
import {checkpointState,loadAnalyticsCheckpoint} from '../src/analytics-checkpoint.js';
const sqlite=new DatabaseSync(':memory:');
sqlite.exec("CREATE TABLE events(id INTEGER PRIMARY KEY AUTOINCREMENT,category TEXT NOT NULL,day TEXT NOT NULL,ts INTEGER NOT NULL,game TEXT,visitor TEXT,view_id TEXT,run_id TEXT,event_name TEXT,kind TEXT,payload TEXT NOT NULL)");
sqlite.exec(fs.readFileSync('cloudflare-pages/analytics-indexes.sql','utf8'));
const insert=sqlite.prepare("INSERT INTO events(category,day,ts,game,visitor,view_id,run_id,event_name,kind,payload) VALUES(?,?,?,?,?,?,?,?,?,?)");
const ts=Date.parse('2026-11-25T20:00:00Z');
for(let i=0;i<900;i++){
 const game=i%2?'starbell-preview':'cat-bond',visitor='browser-'+i%97,view='view-'+i;
 const visit=JSON.stringify({source:'direct',trackingVersion:11,metricsVersion:2,previewMode:'landscape'});
 const session=JSON.stringify({seq:0,starts:1,ends:i%3===0?1:0,seconds:30,activeSeconds:300,metricsVersion:2,signals:{bond_enter:1,rpg_new:1,rpg_ending:i%3===0?1:0,bond_battle_end_v2:1}});
 for(const [kind,payload] of [['visit',visit],['session',session],['session',session]])insert.run('arcade','2026-11-25',ts+i,game,visitor,view,'','',kind,payload);
}
for(let i=0;i<25;i++)insert.run('elsewhere','2026-11-25',ts+i,'elsewhere','story-browser-'+i,'story-'+i,'run-'+i,'world_open','',JSON.stringify({edition:'life-v5',scenes:5,world:'paris'}));
const before=JSON.stringify(sqlite.prepare('SELECT * FROM events ORDER BY id').all());
const schema=fs.readFileSync('cloudflare-pages/analytics-checkpoint-v1.sql','utf8');
sqlite.exec(schema);sqlite.exec(schema);
assert.equal(JSON.stringify(sqlite.prepare('SELECT * FROM events ORDER BY id').all()),before,'additive schema never changes source events');
const calls={full:0,delta:0,blocks:0,build:0};
const DB={prepare(sql){
 const stmt=sqlite.prepare(sql);
 const bind=(...v)=>({
  first:async()=>stmt.get(...v),
  all:async()=>{if(sql.includes('FROM events WHERE category=? AND ts>=?'))calls.full++;if(sql.includes('FROM events NOT INDEXED WHERE id>?'))calls.delta++;if(sql.includes('FROM analytics_blocks_v1 WHERE'))calls.blocks++;const results=stmt.all(...v);return {success:true,results,meta:{rows_read:results.length}};},
  run:async()=>{if(sql.startsWith('INSERT INTO analytics_blocks_v1'))calls.build++;const r=stmt.run(...v);return {success:true,meta:{changes:r.changes}};}
 });return {...bind(),bind};
},async batch(stmts){sqlite.exec('BEGIN');try{const out=[];for(const stmt of stmts)out.push(await stmt.run());sqlite.exec('COMMIT');return out;}catch(e){sqlite.exec('ROLLBACK');throw e;}}};
const key='local-key';
const env={DB,ARCADE_ANALYTICS_KEY:key,ANALYTICS_CACHE_MS:'0'};
const req=(route)=>new Request('https://example.com'+route,{headers:{'x-analytics-key':key}});
const report=async(route,options)=>{const res=await api(req(route),options);assert.equal(res.status,200);const j=await res.json();delete j.updated;delete j.socialPulse;return j;};
const now=Date.now;let clock=Date.parse('2026-11-29T20:00:00Z');Date.now=()=>clock;
try{
 let seq=0;
 const cold=()=>({...env,ANALYTICS_CACHE_MS:'300000',ANALYTICS_DURABLE_CHECKPOINT:'1',ANALYTICS_CACHE_KEY:'checkpoint-test-'+ ++seq});
 const expected=await report('/api/summary',env);
 calls.full=0;const actual=await report('/api/summary',cold());assert.deepEqual(actual,expected);
 assert.equal(calls.full,0,'cold checkpoint replaces historical scan');
 const build=calls.build;const blocks=calls.blocks;
 assert.deepEqual(await report('/api/summary',cold()),expected);
 assert.equal(calls.full,0);assert.equal(calls.build,build,'unchanged history is not written again');assert.ok(calls.blocks>blocks);
 const story=await report('/api/elsewhere-summary',env);assert.deepEqual(await report('/api/elsewhere-summary',cold()),story);
 const range='/api/summary?startDate=2026-11-25&endDate=2026-11-25';
 assert.deepEqual(await report(range,cold()),await report(range,env),'arbitrary historical range parity');
 insert.run('arcade','2026-11-22',Date.parse('2026-11-22T12:00:00Z'),'tiny-town','late','late','','','visit','{}');
 assert.deepEqual(await report('/api/summary',cold()),await report('/api/summary',env),'late timestamps included by new ID');
 // A warm isolate must not re-read immutable checkpoint blocks every hour.
 const warm=cold();
 assert.deepEqual(await report('/api/summary',warm),await report('/api/summary',env));
 const packedReads=calls.blocks,sourceReads=calls.delta;
 const tail=sqlite.prepare("SELECT MAX(id) AS id FROM events WHERE category='arcade'").get().id;
 assert.ok(tail>(await checkpointState(DB)).high,'fixture includes mutable tail');
 sqlite.prepare("UPDATE events SET visitor=? WHERE id=?").run('updated-tail',tail);
 clock+=61*60*1000;
 assert.deepEqual(await report('/api/summary',warm),await report('/api/summary',env),'hourly reconciliation preserves exact metrics after tail update');
 assert.equal(calls.blocks,packedReads,'warm reconciliation does not reread unchanged checkpoint blocks');
 assert.ok(calls.delta>sourceReads,'uncheckpointed tail is reconciled from source');
 const old=await checkpointState(DB);assert.ok(old.high>0);
 sqlite.exec("UPDATE events SET payload='{}' WHERE id=1");
 const invalid=await checkpointState(DB);assert.equal(invalid.high,0);assert.equal(invalid.epoch,old.epoch+1);
 assert.deepEqual(await report('/api/summary',cold()),await report('/api/summary',env),'out-of-band update rebuilds exact history');
 sqlite.exec("DELETE FROM events WHERE category IN ('arcade','elsewhere')");
 assert.equal((await checkpointState(DB)).high,0);
 assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM analytics_blocks_v1').get().n,0,'reset removes duplicated reporting blocks');
 assert.equal((await report('/api/summary',cold())).records,0);
 console.log('PASS: durable checkpoint exact full/range/story parity, retry dedup, late historical insert, cold reads, no redundant writes, source update and reset invalidation');
}finally{Date.now=now;sqlite.close();}
