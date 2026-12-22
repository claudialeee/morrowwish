/* The VIP Pawsibly classic copy (src/vip-games/pawsibly-innocent/classic/game.js) requests only picture files that are in
   the tree (APPEAL.md, 2026-12-21: Classic asked for art/room-01.webp, which did not exist: an HTTP 404 and a console error).
   Boots the game in a vm, plays every room (and the daily), and records each URL set on an image's src. Every one must be
   a file under src/vip-games/pawsibly-innocent/; and every room sticker file that is in art/ must be used. */
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const ROOT='src/vip-games/pawsibly-innocent/';
const source=fs.readFileSync(ROOT+'classic/game.js','utf8');
const requested=new Set();
function boot(){
 const nop=()=>{},nodes=new Map(),listeners={},saved={};
 const ctx=new Proxy({createLinearGradient:()=>({addColorStop:nop}),measureText:()=>({width:40})},{get(o,k){return o[k]??nop}});
 function element(id){const attrs={};const e={id,style:{setProperty:nop},classList:{add:nop,remove:nop,toggle:nop,contains:()=>false},hidden:id==="resetConfirm",appendChild:nop,
  setAttribute(k,v){attrs[k]=String(v);if(k==='src')requested.add(String(v))},getAttribute:k=>attrs[k]??null,removeAttribute:k=>{delete attrs[k]},querySelectorAll:()=>[],
  addEventListener(type,callback){listeners[id+':'+type]=callback},getContext:()=>ctx,focus:nop,getBoundingClientRect:()=>({left:0,top:0,width:840,height:588})};
  Object.defineProperty(e,'src',{get:()=>attrs.src??'',set:v=>{attrs.src=String(v);requested.add(String(v))}});return e}
 const document={getElementById(id){if(!nodes.has(id))nodes.set(id,element(id));return nodes.get(id)},createElement:element,querySelector:()=>null,querySelectorAll:()=>[],documentElement:element('html')};
 const window={MorrowwishI18n:{get:()=>'en'},arcadeMetric:nop,addEventListener(name,handler){listeners[name]=handler}};
 class Image{constructor(){return element('img')}}
 let frames=0;
 vm.runInNewContext(source,{window,document,Image,performance:{now:()=>1000},navigator:{},Date,Math,console,URLSearchParams,location:{search:''},
  localStorage:{getItem:key=>saved[key]??null,setItem:(key,value)=>saved[key]=value,removeItem:key=>delete saved[key]},
  requestAnimationFrame:fn=>{if(frames++===0)fn(1250)},setInterval:()=>1,clearInterval:nop,setTimeout:()=>1,clearTimeout:nop},{timeout:2500});
 return window.__PAWSIBLY_TEST__;
}
const t=boot();const n=t.rooms.length;assert.ok(n>=16,'16 rooms: '+n);
for(let i=0;i<n;i++)t.choose(i);t.choose(0,true);
const local=[...requested].filter(u=>u.startsWith('/pawsibly-innocent/'));
const missing=local.filter(u=>!fs.existsSync(ROOT+u.slice('/pawsibly-innocent/'.length).split(/[?#]/)[0]));
assert.deepEqual(missing,[],'classic requests files that are not in the tree (HTTP 404): '+missing.join(', '));
const stickers=fs.existsSync(ROOT+'art')?fs.readdirSync(ROOT+'art').filter(f=>/^room-\d\d\.webp$/.test(f)):[];
const unused=stickers.filter(f=>!local.includes('/pawsibly-innocent/art/'+f));
assert.deepEqual(unused,[],'room sticker files in art/ that classic never shows (add them to ROOM_ART_READY): '+unused.join(', '));
// The act page (act.js) names its own pictures as quoted paths: each must be in the tree too.
const act=fs.readFileSync(ROOT+'act.js','utf8'),actArt=[...act.matchAll(/"\/pawsibly-innocent\/(art\/[^"?#]+\.(?:webp|png|jpe?g|svg|avif))"/g)].map(m=>m[1]);
assert.ok(actArt.length>=2,'act.js pictures found: '+actArt.length);assert.deepEqual(actArt.filter(f=>!fs.existsSync(ROOT+f)),[],'act.js pictures missing from the tree');
console.log(`Pawsibly classic art: ${n} rooms + daily request ${local.length} local picture file(s), all present; ${stickers.length} room sticker file(s) in art/, all used`);
