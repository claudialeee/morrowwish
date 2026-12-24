// VIP Starbell keeps its own sound settings (PA, train-22 residual 2): VIP and the public site share one origin, so a VIP
// sound toggle must never write a site-wide key, and a player's earlier choice (made under the shared keys) carries over once.
import assert from 'node:assert/strict';import fs from 'node:fs';import vm from 'node:vm';import {fileURLToPath} from 'node:url';
const game=new URL('../game/',import.meta.url),read=rel=>fs.readFileSync(fileURLToPath(new URL(rel,game)),'utf8');
const PUBLIC=['morrowwish-audio-enabled','lab-muted','morrowwish-music-enabled','morrowwish-universal-fx','morrowwish-universal-music','starbell-web-rpg-audio-v1'];
let n=0;const check=(name,fn)=>{try{fn();n++;}catch(e){console.error('FAIL',name);throw e;}};
const store=init=>{const m=new Map(Object.entries(init||{}));return {m,getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>{m.set(k,String(v))},removeItem:k=>{m.delete(k)}};};
// Run the real VIP studio-audio.js (the sound toggle the Starbell settings dock calls) against a fake page.
function studio(init){const ls=store(init),noop=()=>{};
 const document={readyState:'loading',hidden:false,documentElement:{lang:'zh-CN'},addEventListener:noop,querySelector:()=>null,getElementById:()=>null,createElement:()=>({style:{},classList:{add:noop},append:noop}),head:{appendChild:noop},body:{appendChild:noop}};
 const win={localStorage:ls,document,addEventListener:noop,setTimeout,console};win.window=win;vm.createContext(win);vm.runInContext(read('_shared/studio-audio.js'),win);return {ls,A:win.MorrowwishAudio};}
const pub=ls=>Object.fromEntries(PUBLIC.map(k=>[k,ls.getItem(k)]));

check('a VIP sound toggle writes only VIP keys; every public sound key keeps its value',()=>{
 const before={'morrowwish-audio-enabled':'1','lab-muted':'0'},{ls,A}=studio(before),pubBefore=pub(ls);
 assert.equal(A.isEnabled(),true);A.toggle();assert.equal(A.isEnabled(),false);A.toggle();A.toggle();
 assert.deepEqual(pub(ls),pubBefore,'public sound keys unchanged by VIP toggles');
 assert.ok([...ls.m.keys()].some(k=>/^starbell-vip-/.test(k)),'the choice lives under a starbell-vip- key');
});
check('a player who muted sound before keeps it muted in VIP (one-time carry-over), and a later public change does not reach VIP',()=>{
 const {ls,A}=studio({'morrowwish-audio-enabled':'0'});assert.equal(A.isEnabled(),false,'existing choice kept');
 ls.setItem('morrowwish-audio-enabled','1');ls.setItem('lab-muted','0');
 const again=studio(Object.fromEntries(ls.m));assert.equal(again.A.isEnabled(),false,'VIP reads its own key after the carry-over, not the public one');
 const legacy=studio({'lab-muted':'1'});assert.equal(legacy.A.isEnabled(),false,'the older lab-muted choice is honoured too');
 assert.equal(studio({}).A.isEnabled(),true,'no choice anywhere: sound on');
});
check('no VIP Starbell file writes a public sound key (settings dock fallbacks and the RPG music prefs included)',()=>{
 const files=[];const walk=d=>{for(const e of fs.readdirSync(d,{withFileTypes:true})){const p=d+'/'+e.name;if(e.isDirectory())walk(p);else if(/\.(m?js|html)$/.test(e.name))files.push(p);}};walk(fileURLToPath(game).replace(/\/$/,''));
 const bad=[];for(const f of files){const s=fs.readFileSync(f,'utf8');for(const k of PUBLIC){if(new RegExp("setItem\\(\\s*['\"]"+k+"['\"]").test(s))bad.push(f.split('/game/')[1]+': '+k);}
  for(const m of s.matchAll(/const (KEY|key)\s*=\s*['"]([^'"]+)['"]/g))if(PUBLIC.includes(m[2]))bad.push(f.split('/game/')[1]+': '+m[1]+'='+m[2]);}
 assert.deepEqual(bad,[],'public sound keys written from VIP');
 const rpg=read('js/rpg-audio.js');assert.match(rpg,/const key='starbell-vip-rpg-audio-v1'/,'RPG music prefs under the VIP name the Worker already serves');
 const gs=read('_shared/game-settings.js');assert.match(gs,/starbell-vip-universal-music/);assert.match(gs,/starbell-vip-universal-fx/);
});
check('RPG music prefs pin the carried-over site choice on first load, so a later public toggle never reaches VIP',()=>{
 const lines=read('js/rpg-audio.js').split('\n'),i=lines.findIndex(l=>l.startsWith("const key='starbell-vip-rpg-audio-v1'"));assert.ok(i>=0);
 const boot=lines.slice(i,i+3).join('\n')+'\n;globalThis.out=prefs;';
 const run=st=>{const ls={getItem:k=>k in st?st[k]:null,setItem:(k,v)=>{st[k]=String(v)}};const c={localStorage:ls};vm.runInNewContext(boot,c);return c.out;};
 const st={'morrowwish-music-enabled':'0'};assert.equal(run(st).enabled,false,'site mute carried over');
 assert.ok(st['starbell-vip-rpg-audio-v1'],'VIP key written on first load');
 st['morrowwish-music-enabled']='1';assert.equal(run(st).enabled,false,'a later public change does not reach VIP');
 assert.equal(st['morrowwish-music-enabled'],'1','public key untouched');
});
console.log('sound-keys: '+n+' checks passed');
