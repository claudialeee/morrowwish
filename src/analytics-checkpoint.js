// Private materialized reporting checkpoint, never a second source of truth.
// Fixed immutable primary-key intervals avoid re-reading every old event on
// cold isolates. An atomic SQLite batch builds each interval directly from the
// source, and source mutations of an already checkpointed ID invalidate it.
const cpBlock=32, cpAdvance=4096, cpMinAdvance=256;
const cpStateSQL="SELECT high,epoch,(SELECT COALESCE(MAX(id),0) FROM events) AS sourceHigh,(SELECT COALESCE(MIN(id),0) FROM events) AS sourceLow FROM analytics_checkpoint_v1 WHERE id=1";
export async function checkpointState(db){
 const z=await db.prepare(cpStateSQL).first();
 if(!z||![z.high,z.epoch,z.sourceHigh,z.sourceLow].every(x=>Number.isSafeInteger(x)&&x>=0)||z.high%cpBlock)throw Error("Invalid analytics checkpoint state");
 return z;
}
const cpBuildSQL="INSERT INTO analytics_blocks_v1(category,last_id,payload) SELECT category,((id-1)/32+1)*32,json_group_array(json_object('id',id,'category',category,'day',day,'game',game,'ts',ts,'visitor',visitor,'view_id',view_id,'run_id',run_id,'event_name',event_name,'kind',kind,'payload',payload)) FROM events NOT INDEXED WHERE id>? AND id<=? AND category IN ('arcade','elsewhere') AND ts>=? AND EXISTS(SELECT 1 FROM analytics_checkpoint_v1 WHERE id=1 AND high=? AND epoch=?) GROUP BY category,((id-1)/32+1)*32";
const cpAdvanceSQL="UPDATE analytics_checkpoint_v1 SET high=? WHERE id=1 AND high=? AND epoch=?";
const cpReadSQL="SELECT last_id,payload FROM analytics_blocks_v1 WHERE category=? AND last_id>? AND last_id<=? ORDER BY last_id LIMIT 32";
export async function loadAnalyticsCheckpoint(db,category,fromTs,initial,prefix=null){
 let state=initial;
 const target=Math.floor(state.sourceHigh/cpBlock)*cpBlock;
 if(target-state.high>=cpMinAdvance){
  const start=state.high;
  // Skip empty ID gaps after historical recovery without scanning unrelated IDs.
  const end=Math.min(target,Math.max(start,Math.floor(Math.max(0,state.sourceLow-1)/cpBlock)*cpBlock)+cpAdvance);
  // No writes to events. Concurrent builders use a compare-and-swap guard;
  // D1 batch is transactional, so the watermark never outruns its blocks.
  const result=await db.batch([
   db.prepare(cpBuildSQL).bind(start,end,fromTs,start,state.epoch),
   db.prepare(cpAdvanceSQL).bind(end,start,state.epoch)
  ]);
  if(result.some(r=>r.success===false))throw Error("Analytics checkpoint transaction failed");
  state=await checkpointState(db);
 }
 if(!state.high)return null;
 // An unchanged checkpoint epoch proves the previously materialized prefix
 // is immutable. Reuse it across hourly reconciliation; read only new blocks
 // and then reconcile the uncheckpointed tail from source events.
 const reuse=prefix&&prefix.epoch===state.epoch&&prefix.high<=state.high&&prefix.high%cpBlock===0;
 const raw=reuse?prefix.raw.filter(r=>r.id<=prefix.high):[];
 let cursor=reuse?prefix.high:0,readCost=0,bytes=reuse?prefix.bytes:0,pages=0;
 while(cursor<state.high){
  if(++pages>36)throw Error("Analytics checkpoint page budget exceeded");
  const result=await db.prepare(cpReadSQL).bind(category,cursor,state.high).all();
  if(result.success===false)throw Error("Analytics checkpoint read failed");
  const blocks=result.results||[];
  readCost+=Number(result.meta?.rows_read??blocks.length);
  for(const block of blocks){
   if(!Number.isSafeInteger(block.last_id)||block.last_id<=cursor||block.last_id>state.high||block.last_id%cpBlock)throw Error("Invalid checkpoint block boundary");
   bytes+=block.payload.length;
   if(bytes>16000000)throw Error("Analytics checkpoint memory budget exceeded");
   const rows=JSON.parse(block.payload);
   if(!Array.isArray(rows)||rows.length>cpBlock||rows.some(r=>r.category!==category||r.id<=block.last_id-cpBlock||r.id>block.last_id||r.ts<fromTs))throw Error("Invalid checkpoint block");
   raw.push(...rows);cursor=block.last_id;
  }
  if(blocks.length<32)break;
 }
 const after=await checkpointState(db);
 if(after.epoch!==state.epoch||after.high<state.high)throw Error("Analytics checkpoint invalidated while reading");
 return {raw,high:state.high,sourceHigh:after.sourceHigh,epoch:state.epoch,readCost,bytes};
}
