import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {randomUUID} from 'node:crypto';
import {rewriteOfficialText} from './build-starbell-official-path.mjs';
const script=fs.readFileSync(process.argv[2]||'public/telemetry.js','utf8');
function simulate(host,search='',official=false,opts={}){
 let clock=0,events=[],requests=[],interval,observers=[];
 const hooks=new Map(),docHooks=new Map(),store=opts.store||new Map();
 const on=(map)=>(n,fn)=>{if(!map.has(n))map.set(n,[]);map.get(n).push(fn)};
 const fire=(map,n,arg={})=>{for(const f of map.get(n)||[])f(arg)};
 const puzzleHost={hidden:false,dataset:{regionStep:'region/garden/prologue:P-05/explore'}};
 const stage={querySelector:()=>puzzleHost};
 const makeNode=()=>({dataset:{},style:{},children:[],listeners:{},append(...v){this.children.push(...v)},replaceChildren(...v){this.children=v},addEventListener(k,fn){this.listeners[k]=fn},querySelector(){return this.children.find(x=>x.dataset?.playerFeedback)||null}});
 const doc={createElement:makeNode,createTextNode:s=>s,referrer:'https://morrowwish.vercel.app/',visibilityState:'visible',addEventListener:on(docHooks),getElementById:id=>id==='stage'?stage:null};
 const root={analyticsJourneyId:randomUUID(),resonance:{scene:'prologue:P-05',completed:['prologue:P-01','prologue:P-02','prologue:P-03','prologue:P-04'],evidence:{}}};
 const win={ARCADE_GAME_ID:official?undefined:'starbell-preview',ARCADE_COLLECTOR:official?undefined:'https://morrowwish.pages.dev/api/starbell-preview-session',State:{S:root},addEventListener:on(hooks)};
 const storage={get length(){return store.size},key:i=>[...store.keys()][i]??null,getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)};
 const context={window:win,document:doc,location:{hostname:host,pathname:official?'/starbell/':'/cat-bond/',search},navigator:{},localStorage:storage,sessionStorage:storage,URL,URLSearchParams,Blob,crypto:{randomUUID},performance:{now:()=>clock},setInterval:fn=>{interval=fn},setTimeout:()=>1,matchMedia:()=>({matches:false}),MutationObserver:class{constructor(fn){this.fn=fn;observers.push(this)}observe(){}disconnect(){}},fetch:(url,request)=>{requests.push({url,body:request.body});events.push(JSON.parse(request.body));return Promise.resolve(opts.status?{ok:opts.status===202,status:opts.status}:{ok:true,status:202})},console};
 vm.runInNewContext(official?rewriteOfficialText(script,'_shared/telemetry.js'):script,context);
 return {events,requests,store,win,root,puzzleHost,makeNode,tick:n=>{clock+=n;fire(hooks,'pointerdown')},flush:()=>interval(),story:()=>fire(hooks,'cat-bond-resonance-changed'),puzzle:()=>observers.forEach(o=>o.fn()),hide:()=>{doc.visibilityState='hidden';fire(docHooks,'visibilitychange')},show:()=>{doc.visibilityState='visible';fire(docHooks,'visibilitychange')},leave:()=>fire(hooks,'pagehide')};
}
for(const host of ['cat-bond-preview.morrowwish.pages.dev','starbell-portrait-preview.morrowwish.pages.dev']){
 const x=simulate(host);
 assert.equal(x.events[0].kind,'visit');assert.equal(x.events[0].game,'starbell-preview');assert.equal(x.events[0].metricsVersion,2);
 x.win.arcadeMetric('bond_entered',{mode:'new'});
 assert.ok(x.events.some(e=>e.signals?.rpg_new===1&&e.runId===x.root.analyticsJourneyId&&e.journeyVersion===1));
 assert.ok(x.events.some(e=>e.signals?.rpg_enter_prologue===1));
 assert.ok(!x.events.some(e=>e.signals?.rpg_opening)); // old save state is not credited
 x.puzzleHost.dataset.regionStep='region/garden/prologue:P-05/puzzle:chase';x.puzzle();
 x.root.resonance.evidence['prologue:P-05']=['puzzle:chase'];x.story();
 x.puzzleHost.dataset.regionStep='region/garden/prologue:P-05/explore';x.puzzle();
 assert.ok(x.events.some(e=>e.signals?.rpg_pstart_chase===1));
 assert.ok(x.events.some(e=>e.signals?.rpg_pdone_chase===1));
 assert.ok(!x.events.some(e=>e.signals?.rpg_pleave_chase));
 assert.ok(x.events.some(e=>e.signals?.rpg_ptimed_chase===1));
 x.root.resonance.completed.push('prologue:P-05');x.root.resonance.scene='harbor:H-01';x.story();
 assert.ok(x.events.some(e=>e.signals?.rpg_done_prologue===1&&e.signals?.rpg_enter_harbor===1));
 for(let i=0;i<10;i++)x.tick(30000);x.flush();
 assert.equal(x.events.reduce((n,e)=>n+(e.activeSeconds||0),0),300);
 x.hide();x.tick(300000);x.show();x.flush();
 assert.equal(x.events.reduce((n,e)=>n+(e.activeSeconds||0),0),300);
 for(const q of ['?qa=test','?developer=1','?rpgDev=1','?autodev=1']){const y=simulate(host,q);y.win.arcadeMetric('bond_entered',{mode:'new'});assert.equal(y.events.length,0);}
}
for(const mode of ['portrait','landscape']){
 for(let run=0;run<2;run++){
  const x=simulate('morrowwish.vercel.app','?mode='+mode,true);
  assert.equal(x.events[0].game,'starbell-preview');assert.equal(x.events[0].previewMode,mode);assert.equal(x.requests[0].url,'https://morrowwish.pages.dev/api/starbell-preview-session');
  x.win.arcadeMetric('rpg_title_new');x.win.arcadeMetric('rpg_title_new');
  x.win.arcadeMetric('bond_entered',{mode:'new'});
  x.win.arcadeMetric('game_start',{boss:'harbor',difficulty:'casual',auto:true});x.win.arcadeMetric('game_complete',{duration:45,hp:23,outcome:'win'});
  x.root.resonance.scene='epilogue:E-03';x.root.resonance.completed.push('epilogue:E-03');x.story();x.story();
  assert.equal(x.events.reduce((n,e)=>n+(e.ends||0),0),1);
  assert.equal(x.events.reduce((n,e)=>n+(e.signals?.rpg_b_win_harbor_casual_auto||0),0),1);
  assert.equal(x.events.reduce((n,e)=>n+(e.signals?.rpg_b_hp_harbor||0),0),23);
  assert.equal(x.events.reduce((n,e)=>n+(e.signals?.rpg_scene_done_epilogue_e_03||0),0),1);
  assert.equal(x.events.reduce((n,e)=>n+(e.signals?.rpg_title_new||0),0),1);
  assert.ok(x.events.some(e=>e.rpgScene==='epilogue_e_03'&&e.rpgCompleted===true));
  assert.equal(x.events.reduce((n,e)=>n+(e.signals?.rpg_ending||0),0),1);
 }
 const qa=simulate('morrowwish.vercel.app','?mode='+mode+'&qa=test',true);qa.win.arcadeMetric('bond_entered',{mode:'new'});assert.equal(qa.events.length,0);
}
const rejected=simulate('morrowwish.vercel.app','?mode=portrait',true,{status:503});
rejected.win.arcadeMetric('bond_entered',{mode:'new'});rejected.win.arcadeMetric('game_start',{boss:'harbor'});rejected.win.arcadeMetric('game_complete');
await Promise.resolve();await Promise.resolve();await Promise.resolve();
assert.ok(JSON.parse(rejected.store.get('starbell-metrics-outbox-v2')).some(x=>JSON.parse(x.body).ends===1));
// Model a closed tab: only the durable local outbox remains.
rejected.store.delete('starbell-metrics-outbox-v2');
const resumed=simulate('morrowwish.vercel.app','?mode=portrait',true,{store:rejected.store});
for(let i=0;i<30;i++)await Promise.resolve();
assert.ok(rejected.requests.filter(x=>JSON.parse(x.body).ends===1).every(x=>resumed.requests.some(y=>y.body===x.body)));
assert.ok(!JSON.parse(resumed.store.get('starbell-metrics-outbox-v2')).some(x=>JSON.parse(x.body).ends===1));
console.log('Starbell telemetry: both origins, new/continued progress, puzzle lifecycle, active time, QA exclusion passed');

const survey=simulate('morrowwish.vercel.app','?mode=portrait',true);
survey.win.arcadeMetric('bond_entered',{mode:'new'});
const surveyHost=survey.makeNode();survey.win.arcadeFeedback(surveyHost,'en');
const detail=surveyHost.children[0];detail.open=true;detail.listeners.toggle();
detail.children[1].children[2].listeners.click();
assert.equal(survey.events.reduce((n,e)=>n+(e.signals?.play_feedback_offer||0),0),1);
assert.equal(survey.events.reduce((n,e)=>n+(e.signals?.play_feedback_open||0),0),1);
assert.equal(survey.events.reduce((n,e)=>n+(e.signals?.play_feedback_not_fun||0),0),1);
survey.win.arcadeFeedback(surveyHost,'en');assert.equal(surveyHost.children.length,1);
