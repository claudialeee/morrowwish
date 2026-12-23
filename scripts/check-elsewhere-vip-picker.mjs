// Elsewhere VIP 10 integration: the life picker lists exactly the five shipped lives (Moon, Tokyo, Amalfi, Maldives,
// Paris), each rebuilt life leads with its own card, and the cut lives (Iceland, Switzerland, Monday) and the
// cross-life crescent stay hidden. Node only: it loads every life the page loads, in page order, into one context,
// so a life that overwrote another's registration would fail here, then runs dreams.js's own lobby code on them.
import fs from 'node:fs';
import vm from 'node:vm';
const dir='src/vip-games/elsewhere/';
const fail=m=>{throw Error('Elsewhere VIP picker: '+m)};
const WANT=['moon','tokyo','amalfi','maldives','paris'],CUT=['iceland','swiss','monday'];
const page=fs.readFileSync(dir+'index.html','utf8'),dreams=fs.readFileSync(dir+'dreams.js','utf8');
// The page loads each shipped life (cache-busted) before the engine and dreams.js, and no other life file.
// Any script tag form counts (defer or not, other attributes), so an extra life cannot slip in another way.
const srcs=[...page.matchAll(/<script\b[^>]*\bsrc="\/elsewhere\/([^"?]+)(\?v=[^"]+)?"/g)].map(m=>({f:m[1],v:m[2]}));
const lifeFiles=srcs.filter(x=>/^life-(?!engine)/.test(x.f));
const pos=f=>srcs.findIndex(x=>x.f===f);
if(lifeFiles.map(x=>x.f.slice(5,-3)).sort().join()!==[...WANT].sort().join())fail('index.html must load exactly the five life files, got '+lifeFiles.map(x=>x.f).join(','));
for(const x of lifeFiles){if(!x.v)fail(x.f+' needs a cache buster');if(pos(x.f)>pos('life-engine.js'))fail(x.f+' must load before life-engine.js')}
if(pos('life-engine.js')<0||pos('dreams.js')<pos('life-engine.js'))fail('dreams.js must load after life-engine.js');
// Every life registered side by side in one window, as on the page.
const ctx={console,setTimeout,clearTimeout,requestAnimationFrame:f=>f(),document:{addEventListener(){}},window:null};
ctx.window=ctx;vm.createContext(ctx);
for(const x of lifeFiles.concat([{f:'life-engine.js'}]))vm.runInContext(fs.readFileSync(dir+x.f,'utf8'),ctx,{filename:x.f});
for(const id of WANT){if(!ctx.ELSEWHERE_LIVES?.[id])fail('life '+id+' is not registered');if(!ctx.ElsewhereLife?.has(id))fail('the engine cannot open '+id);
 const c=ctx.ELSEWHERE_LIVES[id].card;if(!c?.tease||!c?.tag)fail(id+' must sell its own story on the card (tease and tag)')}
// dreams.js's own lobby code (META, NEW_TITLES, SHOWN filter, cardOrder), run as written.
const a=dreams.indexOf('const META=['),b=dreams.indexOf('const cardOrder=');
if(a<0||b<0)fail('dreams.js lobby code moved');
const lobby=dreams.slice(a,dreams.indexOf('\n',b));
const out=vm.runInContext('(()=>{const L=(zh,en)=>[zh,en];'+lobby+';return {ids:cardOrder().map(m=>m.id),shown:SHOWN,meta:META.map(m=>m.id),names:cardOrder().map(m=>m.name)}})()',ctx);
if([...out.shown].sort().join()!==[...WANT].sort().join())fail('SHOWN must be exactly '+WANT.join(',')+', got '+out.shown.join(','));
if(out.ids.length!==5||[...out.ids].sort().join()!==[...WANT].sort().join())fail('the picker must list exactly the five lives, got '+out.ids.join(','));
for(const id of CUT)if(out.ids.includes(id)||out.meta.includes(id))fail(id+' is cut and must stay hidden');
for(const n of out.names)if(!Array.isArray(n)||!n[0]||!n[1]||/[\u4e00-\u9fff]/.test(n[1]))fail('every card needs a zh and an en title');
// A hidden life must not open by URL either.
if(!/if\(!SHOWN\.includes\(id\)\)\{renderHome\(\);return\}/.test(dreams))fail('a hidden life must not open by URL');
// The cross-life crescent line is cut from every shipped life, the engine and the lobby.
for(const f of lifeFiles.map(x=>x.f).concat(['life-engine.js','dreams.js']))if(/☾/.test(fs.readFileSync(dir+f,'utf8')))fail('the cross-life ☾ line is cut, found in '+f);
// Every shipped life's own check runs in npm run check.
const cs=fs.readFileSync('scripts/check-source.mjs','utf8');
for(const id of WANT)if(!cs.includes("await import('./check-elsewhere-vip-"+id+".mjs');"))fail('check-source.mjs must run check-elsewhere-vip-'+id+'.mjs');
if(!cs.includes("await import('./check-elsewhere-vip-picker.mjs');"))fail('check-source.mjs must run this picker check');
console.log('Elsewhere VIP picker: '+out.ids.join(', ')+' (exactly 5); cut lives and the crescent stay hidden');
