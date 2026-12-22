// VIP Pawsibly result questionnaire ("How was that round? Fun / Confusing / Not fun"), paced for portal QA:
// at most once per browser session, only from the 2nd result card of the session on, and never again after
// a choice or after it was shown once. Event names and payloads stay exactly as before.
// Runs the VIP copy of _shared/playtest-pulse.js in a node vm with a fake DOM ('#overlay .modal') and sessionStorage.
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const FILE="src/vip-games/pawsibly-innocent/_shared/playtest-pulse.js";
const source=fs.readFileSync(FILE,"utf8");

function el(tag){
  const node={tagName:tag.toUpperCase(),className:"",hidden:false,dataset:{},children:[],textContent:"",type:"",listeners:{},
    append(...c){node.children.push(...c)},addEventListener(t,f){(node.listeners[t]||=[]).push(f)},
    click(){for(const f of node.listeners.click||[])f()}};
  return node;
}
const walk=n=>[n,...n.children.flatMap(walk)];
function session(){
  const m=new Map();
  return {map:m,getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)};
}
// One page load in a given browser session; returns helpers to play result cards against it.
function page(sessionStorage){
  const modal=el("div"),head=el("head"),events=[];
  const document={body:{dataset:{}},head,documentElement:{lang:"en"},readyState:"complete",
    createElement:el,addEventListener(){},querySelectorAll:()=>[],
    querySelector:s=>s==="#overlay .modal"?modal:null};
  const context={document,sessionStorage,queueMicrotask,addEventListener(){},setTimeout,
    MorrowwishI18n:{get:()=>"en"},
    arcadeMetric:(name,data)=>{events.push([name,JSON.stringify(data),data&&Object.keys(data).length])}};
  context.window=context;
  vm.createContext(context);
  new vm.Script(source,{filename:FILE}).runInContext(context);
  const card=()=>walk(modal).find(n=>n.className==="mw-quick-feedback");
  const visible=()=>{const c=card();return !!c&&!c.hidden};
  async function result(kind="game_over"){
    context.window.arcadeMetric("game_start",{level:1});
    context.window.arcadeMetric(kind,{level:1,score:10,stars:1,bonus:0});
    await new Promise(r=>setImmediate(r));
    return visible();
  }
  function choose(value){const b=walk(card()).find(n=>n.tagName==="BUTTON"&&n.dataset.choice===value);assert.ok(b,"button "+value);b.click();}
  return {result,choose,events,visible};
}
const feedback=events=>events.filter(([n])=>n.startsWith("play_feedback_"));

let failed=0;
async function check(name,fn){try{await fn();console.log("ok   "+name);}catch(e){failed++;console.log("FAIL "+name+": "+e.message.split("\n")[0]);}}

await check("1st result shows no card; 2nd shows it; after a click the 3rd shows none",async()=>{
  const p=page(session());
  assert.equal(await p.result("game_over"),false,"1st result card must not ask");
  assert.equal(await p.result("game_complete"),true,"2nd result card asks");
  p.choose("fun");
  assert.deepEqual(feedback(p.events),[["play_feedback_fun","{}",0]],"one play_feedback_fun with {}");
  assert.equal(await p.result("game_over"),false,"3rd result after a choice must not ask");
  assert.equal(await p.result("game_complete"),false,"4th result after a choice must not ask");
});
await check("shown on the 2nd result and ignored: the 3rd shows no card",async()=>{
  const p=page(session());
  assert.equal(await p.result(),false,"1st");
  assert.equal(await p.result(),true,"2nd");
  assert.equal(await p.result(),false,"3rd after an ignored card");
  assert.deepEqual(feedback(p.events),[],"no feedback event without a click");
});
await check("the session count and the shown flag survive a page reload in the same session",async()=>{
  const s=session();
  assert.equal(await page(s).result(),false,"1st result, page 1");
  const p2=page(s);
  assert.equal(await p2.result(),true,"2nd result of the session, page 2");
  assert.equal(await page(s).result(),false,"page 3 after it was shown");
  assert.equal(await page(session()).result(),false,"a new session starts its count again");
});
await check("event names and payloads are unchanged",async()=>{
  for(const [value,name] of [["fun","play_feedback_fun"],["confusing","play_feedback_confusing"],["not_fun","play_feedback_not_fun"]]){
    const p=page(session());await p.result();
    assert.equal(await p.result(),true,"2nd result asks for "+value);
    p.choose(value);p.choose(value);
    assert.deepEqual(feedback(p.events),[[name,"{}",0]],name+" sent once with {}");
  }
});
assert.equal(failed,0,failed+" VIP Pawsibly feedback pacing check(s) failed");
console.log("VIP Pawsibly result questionnaire pacing checks passed");
