import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';
const path='public/cat-bond/js/vfx.js',context={window:{},Math};vm.runInNewContext(fs.readFileSync(path,'utf8'),context);
const FX=context.window.VFX;
let depth=0,arcs=0;const ctx={save(){depth++},restore(){depth--},beginPath(){},stroke(){},arc(x,y,r){assert(Number.isFinite(r)&&r>0,'illegal arc radius');arcs++}};
const fx=new FX();
for(const [r0,vr,life] of [[4,-120,.4],[40,-140,.4],[6,360,.45],[24,-240,.42],[8,-120,.4]]){
 fx.ring(0,0,{r0,vr,life});
}
for(let i=0;i<60;i++){fx.update(1/60);fx.draw(ctx);assert.equal(depth,0)}
assert.equal(fx.fx.length,0);assert(arcs>0);
fx.fx.push({type:'ring',r:-1,life:1,max:1,width:4});fx.draw(ctx);assert.equal(depth,0);
console.log('PASS inward/outward ring lifetime, nonnegative geometry, balanced canvas state',arcs);
