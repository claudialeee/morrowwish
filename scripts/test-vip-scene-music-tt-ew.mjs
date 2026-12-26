// VIP Tiny Town (with Forever Sunday) and Elsewhere scene music (12-26 picks): every scene names its own self-hosted
// recording, each file is in the repo (under the 25 MiB Pages limit) with the sha256 its h= cache key claims, every
// CC BY track has a credit line, and the Tiny Town scene detector picks the right scene from the game's own state.
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import {createHash} from "node:crypto";

const sha=f=>createHash("sha256").update(fs.readFileSync(f)).digest("hex");
const LIMIT=25*1024*1024;
const TT="src/vip-games/tiny-town/",EW="src/vip-games/elsewhere/";

// Tiny Town: the catalog in its own studio-music.js copy.
const music=fs.readFileSync(TT+"_shared/studio-music.js","utf8");
const want={title:"journeys.mp3",town:null,travel:"wanderlust.mp3",evening:"evening.mp3",boss:"sunday-dub.mp3",
  ending:"the-long-way-home.mp3",freedays:"castles-in-the-sky.mp3",classic:"happiness.mp3"};
for(const [scene,file] of Object.entries(want)){
  if(!file){assert.match(music,/\n  town:track,\n/,"town keeps the town track");continue}
  const m=music.match(new RegExp("\\n  "+scene+":\\{title:'([^']+)',zh:'[^']+',by:'(sb|km)',url:'\\/tiny-town\\/_shared\\/audio\\/"+file.replace(/\./g,"\\.")+"\\?h=([0-9a-f]{16})',volume:(\\.\\d+)\\}"));
  assert.ok(m,"Tiny Town scene "+scene+" plays "+file);
  const f=TT+"_shared/audio/"+file;assert.ok(fs.existsSync(f),f+" is in the repo");
  assert.ok(fs.statSync(f).size<LIMIT,f+" is under 25 MiB");
  assert.equal(sha(f).slice(0,16),m[3],file+": h= is the file's sha256 prefix");
  assert.ok(+m[4]>0&&+m[4]<=.14,scene+": volume at or under the town track's");
}
const town=music.match(/url:'\/tiny-town\/_shared\/audio\/happy-whistling-ukulele-mono\.mp3\?h=([0-9a-f]{16})'/);
assert.equal(sha(TT+"_shared/audio/happy-whistling-ukulele-mono.mp3").slice(0,16),town[1],"town track h=");
// Forever Sunday plays Life Is through its own Web Audio loop.
const sunday=fs.readFileSync(TT+"sunday/sunday.js","utf8"),su=sunday.match(/MUSIC_URL="\/tiny-town\/_shared\/audio\/life-is\.mp3\?h=([0-9a-f]{16})"/);
assert.ok(su,"Forever Sunday plays life-is.mp3");assert.equal(sha(TT+"_shared/audio/life-is.mp3").slice(0,16),su[1],"life-is h=");
for(const page of ["index.html","classic/index.html","sunday/index.html"])
  assert.match(fs.readFileSync(TT+page,"utf8"),/<script src="\/tiny-town\/scene-music\.js\?v=\d+"><\/script>/,page+" loads scene-music.js");

// Elsewhere: one recording per world, each credited in the footer and in the credits panel.
const audio=fs.readFileSync(EW+"dream-audio.js","utf8"),tracks=JSON.parse(audio.match(/const tracks=(\{[^}]+\})/)[1].replace(/(\w+):/g,'"$1":'));
assert.deepEqual(tracks,{home:"carefree.mp3",amalfi:"backbay-lounge.mp3",paris:"zazie.mp3",tokyo:"firefly.mp3",iceland:"borealis.mp3",
  maldives:"moonlight-beach.mp3",swiss:"spy-glass.mp3",moon:"space-jazz.mp3",monday:"the-show-must-be-go.mp3"});
const level=JSON.parse(audio.match(/const LEVEL=(\{[^}]+\})/)[1]);
for(const f of new Set(Object.values(tracks))){
  assert.ok(fs.existsSync(EW+"music/"+f)&&fs.statSync(EW+"music/"+f).size<LIMIT,f+" is in the repo, under 25 MiB");
  assert.ok(level[f]>0,f+" has a level");
}
assert.deepEqual(fs.readdirSync(EW+"music").sort(),[...new Set(Object.values(tracks))].sort(),"no unplayed file is shipped");
const names=["Carefree","Backbay Lounge","Zazie","Firefly","Space Jazz","Moonlight Beach","Borealis","The Show Must Be Go","Spy Glass"];
const dreams=fs.readFileSync(EW+"dreams.js","utf8"),html=fs.readFileSync(EW+"index.html","utf8");
for(const n of names){
  assert.ok(dreams.includes('["'+n+'",'),"credits panel lists "+n);
  assert.ok(html.includes("“"+n+"” by "),"footer credits "+n);
}
assert.ok(html.includes("“Firefly” by <a href=\"https://www.scottbuckley.com.au/library/\"")&&html.includes("“Borealis” by <a href=\"https://www.scottbuckley.com.au/library/\""),"Scott Buckley tracks name him");

// Tiny Town scene detector: run scene-music.js on a model page and step its 300 ms poll.
let now=0,poll=null;const calls=[];
const el=(attrs={})=>({...attrs,classList:{contains:c=>(attrs.cls||[]).includes(c)}});
const doc={readyState:"complete",documentElement:{lang:"en"},body:{appendChild(){},classList:{contains:()=>false}},head:{appendChild(){}},
  createElement:()=>({dataset:{},querySelector:()=>null,set innerHTML(v){this.html=v},get innerHTML(){return this.html}}),
  querySelector:s=>s==="main"?{insertAdjacentElement(){}}:s==="#lwModalRoot .nz-story"?doc.story:null,getElementById:id=>id==="freedomModal"?doc.freedom:null,
  addEventListener(){},story:null,freedom:null};
const zones=["town","islands","hills","river"],map={w:4,tiles:zones.map(zone=>({zone}))};
const U={view:"title",modal:null,progress:{dayIndex:0},map,state:{pos:{x:0,y:0}}};
const win={LongWayStrollUI:U,LongWayFights:{active:()=>false},LongWayStory:{ENDING_DAY:11},MorrowwishMusic:{switchScene:s=>{calls.push(s);return true}},addEventListener(){}};
const ctx={window:win,document:doc,location:{pathname:"/tiny-town/"},performance:{now:()=>now},setInterval:f=>{poll=f;return 1},setTimeout:f=>f(),
  MutationObserver:class{observe(){}}};
vm.createContext(ctx);vm.runInContext(fs.readFileSync(TT+"scene-music.js","utf8"),ctx);
const step=(ms=300)=>{now+=ms;poll()},last=()=>calls.at(-1);
assert.equal(last(),"title","title screen");
U.view="game";U.modal="stake";step();assert.equal(last(),"title","Day 0 quit card");
U.modal="quit";win.LongWayFights.active=()=>true;step();assert.equal(last(),"boss","quit-day boss fight");
win.LongWayFights.active=()=>false;U.modal=null;step();assert.equal(last(),"town","strolling");
U.state.pos.x=1;step();assert.equal(last(),"town","a step into the outer isles waits");
step(2100);assert.equal(last(),"travel","2 s in the outer isles: travel");
U.state.pos.x=0;step();step(500);assert.equal(last(),"travel","a short step back to town keeps travel");
U.state.pos.x=3;step();step(2100);assert.equal(last(),"travel","river bend is travel");
U.modal="invite";doc.story={};step();assert.equal(last(),"title","morning story card");
doc.story=null;U.modal="evening";U.progress.dayIndex=5;step();assert.equal(last(),"evening","evening card");
U.view="journal";U.modal=null;const n=calls.length;step();assert.equal(calls.length,n,"the journal keeps the track");
U.view="game";U.modal="evening";U.progress.dayIndex=12;step();assert.equal(last(),"ending","Day 12 evening is the ending");
// Classic page: the free-day trip.
calls.length=0;win.LongWayStrollUI=undefined;ctx.location.pathname="/tiny-town/classic/";doc.freedom=el({hidden:true,cls:[]});
vm.runInContext(fs.readFileSync(TT+"scene-music.js","utf8"),ctx);assert.equal(last(),"classic","classic town");
doc.freedom=el({hidden:false,cls:["show"]});step();assert.equal(last(),"freedays","free-day trip");
doc.freedom=el({hidden:true,cls:[]});step();assert.equal(last(),"classic","back to the town");

// Tiny Town crossfade state machine (studio-music.js) on model <audio> elements: no scene change ever leaves a gap.
async function rig({apple=false,refuseSecond=false,failSecond=false}={}){
  let t=0;const timers=new Map();let tid=0;const els=[],docL={},winL={};
  const flush=()=>new Promise(f=>setImmediate(f));
  class El{constructor(){this.paused=true;this.volume=1;this.attrs={};this.l={};this.currentTime=0;this.loop=false;this.error=null;this.ended=false;this.dataset={};this.n=els.length;els.push(this)}
    setAttribute(k,v){this.attrs[k]=v}getAttribute(k){return this.attrs[k]??null}removeAttribute(k){delete this.attrs[k]}
    set src(v){if(!this.paused){this.paused=true;this.fire("pause")}this.attrs.src=v}get src(){return this.attrs.src||""}get currentSrc(){return this.attrs.src||""}
    addEventListener(k,f){(this.l[k]||=[]).push(f)}fire(k){for(const f of this.l[k]||[])f()}
    load(){}pause(){if(!this.paused){this.paused=true;this.fire("pause")}}
    play(){if(!this.attrs.src)return Promise.reject(Object.assign(Error("no src"),{name:"NotSupportedError"}));
      if(refuseSecond&&this.n>0)return Promise.reject(Object.assign(Error("refused"),{name:"NotAllowedError"}));
      if(failSecond&&this.n>0){this.error={code:4};this.fire("error");return Promise.reject(Object.assign(Error("bad file"),{name:"NotSupportedError"}))}
      this.paused=false;setImmediate(()=>this.fire("playing"));return Promise.resolve()}}
  const doc={readyState:"complete",hidden:false,documentElement:{lang:"en"},head:{appendChild(){}},body:{appendChild(){}},
    createElement:k=>k==="audio"?new El():{set textContent(v){},classList:{add(){},toggle(){}},addEventListener(){},setAttribute(){},dataset:{},style:{}},
    querySelector:()=>({appendChild(){}}),addEventListener:(k,f)=>(docL[k]||=[]).push(f)};
  const win={addEventListener:(k,f)=>(winL[k]||=[]).push(f),MorrowwishI18n:null};
  let blobs=0;const ctx={window:win,document:doc,navigator:{maxTouchPoints:apple?5:0,platform:apple?"iPhone":"Linux x86_64",userAgent:""},
    location:{href:"https://x.test/tiny-town/",pathname:"/tiny-town/",origin:"https://x.test"},localStorage:{getItem:()=>null,setItem(){}},
    URL:Object.assign(class extends URL{},{createObjectURL:()=>"blob:"+(++blobs),revokeObjectURL(){}}),
    fetch:async u=>({status:200,ok:true,headers:{get:()=>null},blob:async()=>({u}),clone(){return this}}),
    performance:{now:()=>t},setInterval:f=>{timers.set(++tid,f);return tid},clearInterval:i=>timers.delete(i),setTimeout:(f)=>{return 0},clearTimeout(){},
    isSecureContext:false,console};
  vm.createContext(ctx);vm.runInContext(fs.readFileSync(TT+"_shared/studio-music.js","utf8"),ctx);
  const M=ctx.window.MorrowwishMusic,tap=async()=>{for(const f of docL.pointerdown||[])f({type:"pointerdown",target:{closest:()=>null}});for(let i=0;i<6;i++)await flush()};
  const advance=async ms=>{const end=t+ms;while(t<end){t=Math.min(end,t+40);for(const f of [...timers.values()])f();await flush()}};
  const settle=async()=>{for(let i=0;i<8;i++)await flush()};
  const sounding=()=>els.filter(e=>!e.paused&&e.attrs.src);
  return {M,tap,advance,settle,els,sounding,win};
}
{
  const r=await rig();await r.tap();
  assert.equal(r.M.status().scene,"title");assert.equal(r.sounding().length,1,"title plays after the first tap");
  const first=r.sounding()[0];
  r.M.switchScene("town");await r.settle();
  assert.equal(r.sounding().length,2,"the town file starts in the second element while the title still plays");
  assert.ok(!first.paused,"the title track never stops before the crossover");
  await r.advance(800);const mid=r.sounding();assert.equal(mid.length,2,"both sound during the crossover");
  assert.ok(first.volume<.06&&first.volume>0,"title fading out");
  await r.advance(1000);assert.equal(r.sounding().length,1,"crossover done: one element");
  assert.ok(first.paused&&!first.attrs.src,"old element stopped and let its file go");
  assert.ok(Math.abs(r.sounding()[0].volume-.14)<1e-9,"town at its level");
  // a change during the audible crossover waits for it
  r.M.switchScene("travel");await r.settle();await r.advance(400);r.M.switchScene("evening");await r.settle();
  assert.equal(r.sounding().length,2,"travel crossover keeps going");
  await r.advance(1300);await r.settle();assert.equal(r.M.status().scene,"evening","the waiting change runs after the crossover");
  assert.equal(r.sounding().length,2,"evening crosses in from travel");
  await r.advance(1700);assert.equal(r.sounding().length,1);assert.ok(r.M.status().file.includes("evening.mp3"));
  assert.equal(r.els.length,2,"never more than two elements");
  // a change while the new file loads, then straight back: the playing track goes on untouched
  const playing=r.sounding()[0];
  // a mute tap while the next file loads turns the music off (it is sounding)
  r.M.switchScene("ending");assert.equal(r.M.toggle(),false,"mute during a load mutes");await r.settle();
  assert.equal(r.sounding().length,0,"nothing plays after the mute");r.M.toggle();await r.settle();await r.settle();
  r.M.switchScene("evening");await r.settle();await r.advance(1700);
  const now=r.sounding()[0];r.M.switchScene("ending");r.M.switchScene("evening");await r.settle();
  assert.equal(r.sounding().length,1,"back to the playing scene cancels the load");assert.equal(r.sounding()[0],now,"same element");
  assert.equal(r.M.status().crossfading,false);
  r.M.toggle();assert.equal(r.sounding().length,0,"music off stops everything");
}
{
  // A GamePix pause during a crossover with a waiting change: everything stops, and resume plays the waiting scene.
  const r=await rig();await r.tap();r.M.switchScene("town");await r.settle();await r.advance(400);r.M.switchScene("evening");
  r.win.__CAT_BOND_HOSTED_PAUSED__=true;r.M.stop();await r.settle();await r.advance(2000);
  assert.equal(r.sounding().length,0,"GamePix pause: nothing plays");assert.equal(r.M.status().scene,"evening","the waiting change is kept");
  r.win.__CAT_BOND_HOSTED_PAUSED__=false;r.M.start();await r.settle();await r.settle();
  assert.equal(r.sounding().length,1,"resume: one track");assert.ok(r.M.status().file.includes("evening.mp3"),"resume plays the waiting scene");
  assert.ok(Math.abs(r.sounding()[0].volume-.084)<1e-9,"at its level, not left at 0");
  // a GamePix pause while the next file loads: it does not start until resume
  // (as gamepix-hosted.js: it resumes only if status().playing was true when the pause began)
  r.M.switchScene("travel");const was=r.M.status().playing;assert.equal(was,true,"playing while the next file loads");
  r.win.__CAT_BOND_HOSTED_PAUSED__=true;r.M.stop();await r.settle();await r.advance(2000);
  assert.equal(r.sounding().length,0,"GamePix pause during a load: nothing starts");
  r.win.__CAT_BOND_HOSTED_PAUSED__=false;if(was)r.M.start();await r.settle();await r.settle();
  assert.equal(r.sounding().length,1);assert.ok(r.M.status().file.includes("wanderlust.mp3")&&r.sounding()[0].volume>.09,"resume: travel audible");
}
{
  const r=await rig({apple:true});await r.tap();const el=r.sounding()[0];
  r.M.switchScene("town");assert.ok(!el.paused,"Apple: the title keeps playing while the town file loads");
  await r.settle();assert.equal(r.els.length,1,"Apple: one element");assert.ok(r.M.status().file.includes("happy-whistling")&&!el.paused&&el.attrs.src,"Apple: switched to town");
  const src=el.attrs.src;r.M.switchScene("travel");r.M.switchScene("town");await r.settle();
  assert.equal(el.attrs.src,src,"Apple: back to the playing scene before the switch keeps the file (no restart)");
}
{
  const r=await rig({refuseSecond:true});await r.tap();r.M.switchScene("travel");await r.settle();await r.settle();
  assert.equal(r.sounding().length,1,"a refused second element: the first one switches");assert.equal(r.sounding()[0].n,0);
  assert.equal(r.M.status().blocked,false,"not reported as blocked");
}
{
  const r=await rig({failSecond:true});await r.tap();const el=r.sounding()[0];r.M.switchScene("town");await r.settle();await r.settle();
  assert.deepEqual(r.sounding(),[el],"the next file fails: the playing track goes on");
  const st=r.M.status();assert.equal(st.scene,"title","scene back to the one playing");assert.equal(st.blocked,false,"not reported as blocked");assert.equal(st.playing,true);
}
console.log("VIP scene music passed: Tiny Town 8 scenes + Forever Sunday, Elsewhere 9 worlds, files, hashes, credits, scene detector.");
