import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const source=readFileSync(new URL('../public/cat-bond/js/state.js',import.meta.url),'utf8');
const storage=()=>{const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)}};
const localStorage=storage(),a=storage(),b=storage();
function tab(sessionStorage){
 const window={};
 vm.runInNewContext(source,{window,localStorage,sessionStorage,location:{hostname:'test',search:''}});
 return window.State;
}
const A=tab(a), B=tab(b);
assert.equal(A.startNewGame('slot1'),true);
A.S.coins=101;assert.equal(A.save().ok,true);
assert.equal(B.startNewGame('slot2'),true);
B.S.coins=202;assert.equal(B.save().ok,true);
A.S.coins=111;assert.equal(A.save().ok,true);
assert.equal(A.getSaveSlot('slot1').data.state.coins,111);
assert.equal(A.getSaveSlot('slot2').data.state.coins,202);
const A2=tab(a);
assert.equal(A2.activeSlot(),'slot1');
assert.equal(A2.load(),true);
assert.equal(A2.S.coins,111);
console.log('Cross-tab slot isolation PASS');

const C=tab(storage());assert.equal(C.loadSlot('slot1'),true);
A2.S.coins=301;assert.equal(A2.save().ok,true);
C.S.coins=999;assert.equal(C.save().reason,'save_conflict');
assert.equal(C.saveToSlot('slot1',{overwriteConfirmed:true}).reason,'save_conflict');
assert.equal(A2.getSaveSlot('slot1').data.state.coins,301);
assert.equal(B.deleteSaveSlot('slot1',{confirmed:true}).ok,true);
assert.equal(A2.save().reason,'save_conflict');
assert.equal(A2.getSaveSlot('slot1'),null);
assert.equal(B.startNewGame('slot1'),true);
B.S.coins=500;assert.equal(B.save().ok,true);
assert.equal(A2.save().reason,'save_conflict');
assert.equal(A2.getSaveSlot('slot1').data.state.coins,500);
console.log('Stale revision, deletion and replacement protection PASS');
