// VIP Starbell Twin-Chime Echo rules, run on the real echo block from the VIP copy with DOM and battle stubs.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {fileURLToPath} from 'node:url';

const file=process.argv[2]||fileURLToPath(new URL('../src/vip-starbell/game/js/resonance/regional-combat.mjs',import.meta.url));
const src=fs.readFileSync(file,'utf8');
const start=src.indexOf(' // Twin-Chime Echo (VIP)'),end=src.indexOf(' // Bell Rating (VIP)');
assert.ok(start>0&&end>start,'echo block markers are missing');
let clock=0;
const api=new Function('env',`const {notice,paintHud,useSupport,cinematicActive,chime,chord,unlockEcho,applyRegionalKeepsake,living,clamp,tr,window,document,performance,localStorage,navigator}=env;
${src.slice(start,end)}
return {echoState,echoClock,echoTick,echoTap};`)({
  notice(){},paintHud(){},cinematicActive:()=>false,chime(){},chord(){},unlockEcho(){},applyRegionalKeepsake(){},
  useSupport(b){const r=b.regionalCombat;if(!r.supportAvailable||r.supportUsed||!r.cast)return false;r.supportUsed=true;r.cast=null;return true;},
  living:b=>b.team,clamp:(v,a,b)=>Math.max(a,Math.min(b,v)),tr:x=>x[1],
  window:{addEventListener(){},State:{S:{}}},document:{getElementById:()=>null},performance:{now:()=>clock},
  localStorage:{getItem:()=>'1',setItem(){}},navigator:{}
});

function battle(){
  const b={t:0,done:false,autoMode:false,game:{battleHelpOpen:false},team:[{x:0,y:0}],ult:0,gainUlt(n){this.ult=Math.min(100,this.ult+n);},
    liveEnemies:()=>[{x:0,y:0,maxhp:100,element:'grass'}],hurtEnemy(){},vfx:{ring(){}},
    regionalCombat:{region:'forest',kit:{period:6},balance:{period:6},cast:null,supportAvailable:false,supportUsed:false}};
  return b;
}
// Plays one cast at 50 fps game time and 20 ms wall frames; `tap` is ms after the second chime (null = no tap).
function cast(b,tap,{cracked=false}={}){
  const r=b.regionalCombat;r.cast={remaining:1.8,max:1.8,echo:{cracked,chime1:0,chime2:0,tap:null,done:false,teach:0}};
  let tapped=tap===null;
  while(r.cast&&r.cast.remaining>0){
    clock+=20;const before=r.cast.remaining;r.cast.remaining-=.02;api.echoClock(r);api.echoTick(b,r,before);
    const x=r.cast?.echo;
    if(!tapped&&x?.chime2&&clock>=x.chime2+tap){tapped=true;api.echoTap(b,x.chime2+tap);}
    if(!tapped&&x?.chime1&&tap<-1000&&clock>=x.chime1+50){tapped=true;api.echoTap(b,clock);}
  }
  r.cast=null;
}
const stats=b=>api.echoState(b);
const failed=[];
function check(name,fn){try{fn();}catch(e){failed.push(name+': '+e.message.split('\n')[0]);}}

check('On time hits; three in a row ring the chord.',()=>{
const b=battle();cast(b,0);cast(b,20);cast(b,-40);
assert.deepEqual([stats(b).hits,stats(b).eligible,stats(b).chords],[3,3,1],'three on-time echoes ring the chord');
});
check('Late taps are misses: they count, reset the chain and widen the window after two.',()=>{
const b=battle();cast(b,250);cast(b,250);
assert.equal(stats(b).misses,2,'late taps count as misses');
assert.equal(stats(b).assist,true,'two misses widen the window');
});
check('Early taps are chances in the rating.',()=>{
const b=battle();cast(b,0);cast(b,0);cast(b,-5000);cast(b,-5000);cast(b,-5000);
assert.equal(stats(b).eligible,5,'early misses count as chances');
assert.equal(stats(b).hits,2);
});
check('An unanswered chime breaks the chain: hit, hit, ignored, hit is not a chord.',()=>{
const b=battle();cast(b,0);cast(b,0);cast(b,null);cast(b,0);
assert.equal(stats(b).chords,0,'an ignored cast breaks the chain');
assert.equal(stats(b).misses,0,'an ignored cast is not a miss');
});
check('Cracked bells cannot be echoed and are not chances.',()=>{
const b=battle();cast(b,0,{cracked:true});
assert.deepEqual([stats(b).hits,stats(b).eligible],[0,0],'cracked bells are not echoes');
});
if(failed.length){console.error('VIP Starbell echo rules failed:\n- '+failed.join('\n- '));process.exit(1);}
console.log('VIP Starbell echo rules pass: on-time chord, late and early misses, ignored casts, cracked bells.');
