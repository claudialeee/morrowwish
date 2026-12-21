/* VIP Pawsibly: the one-time "tap to play music" prompt keeps its spot when free, moves to the bottom edge when its spot
   covers the board, title, status/hint text or a control, and hides when both spots cover something. Headless vm run. */
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const source=fs.readFileSync('src/vip-games/pawsibly-innocent/classic/game.js','utf8');
const css=fs.readFileSync('src/vip-games/pawsibly-innocent/classic/single-screen.css','utf8');
function scenario(usual,low,protectedRects){
 const nop=()=>{},nodes=new Map(),saved={};
 const ctx=new Proxy({createLinearGradient:()=>({addColorStop:nop}),measureText:()=>({width:40})},{get(o,k){return o[k]??nop}});
 const rect=r=>({left:r[0],top:r[1],width:r[2],height:r[3],right:r[0]+r[2],bottom:r[1]+r[3]});
 const element=id=>{const cls=new Set();return {id,style:{setProperty:nop},hidden:id==="resetConfirm",appendChild:nop,setAttribute:nop,getAttribute:()=>null,querySelectorAll:()=>[],closest:()=>null,
  classList:{add:c=>cls.add(c),remove:(...c)=>c.forEach(x=>cls.delete(x)),toggle:nop,contains:c=>cls.has(c)},addEventListener:nop,getContext:()=>ctx,focus:nop,
  getBoundingClientRect:()=>id==="musicPermission"?(cls.has("pi-music-off")?rect([0,0,0,0]):rect(cls.has("pi-music-low")?low:usual)):rect([0,0,840,588])}};
 const prot=protectedRects.map((r,i)=>({id:'p'+i,closest:()=>null,getBoundingClientRect:()=>rect(r)}));
 const document={getElementById(id){if(!nodes.has(id))nodes.set(id,element(id));return nodes.get(id)},createElement:element,querySelector:()=>null,
  querySelectorAll:sel=>sel.includes('#board')&&sel.includes('#roomTag')?prot:[],documentElement:element('html')};
 const window={innerWidth:390,innerHeight:844,MorrowwishI18n:{get:()=>'en'},arcadeMetric:nop,addEventListener:nop};
 let frames=0;
 vm.runInNewContext(source,{window,document,performance:{now:()=>1000},navigator:{},Date,Math,console,URLSearchParams,location:{search:''},
  localStorage:{getItem:k=>saved[k]??null,setItem:(k,v)=>saved[k]=v,removeItem:k=>delete saved[k]},
  requestAnimationFrame:fn=>{if(frames++===0)fn(1250);return 1},setInterval:()=>1,clearInterval:nop,setTimeout:()=>1,clearTimeout:nop},{timeout:2500});
 assert.equal(typeof window.__PAWSIBLY_TEST__.placeMusicPrompt,'function','the game places the music prompt itself (placeMusicPrompt)');
 const m=document.getElementById('musicPermission');m.hidden=false;window.__PAWSIBLY_TEST__.placeMusicPrompt();
 return m.classList.contains('pi-music-off')?'off':m.classList.contains('pi-music-low')?'low':'usual';
}
// Measured 320x568 portrait: usual spot 84,4 152x33 overlaps the room title (57,24 113x30); the bottom edge 84,531 overlaps the board (4,110 313x447).
const title=[57,24,113,30],board=[4,110,313,447];
assert.equal(scenario([119,4,152,33],[119,807,152,33],[[57,50,175,13],[2,252,386,551]]),'usual','free usual spot: the prompt stays');
assert.equal(scenario([84,4,152,33],[84,603,152,33],[title,[4,110,313,447]]),'low','usual spot covers the title, bottom edge is free: move to the bottom');
assert.equal(scenario([84,4,152,33],[84,531,152,33],[title,board]),'off','no free spot (320x568): hide, the first tap starts the music');
assert.equal(scenario([410,4,152,33],[410,283,152,33],[[113,1,454,318]]),'off','568x320: both spots cover the board, hide');
assert.match(css,/\.music-permission\.pi-music-low\{top:auto!important;bottom:/,'bottom-edge placement rule exists');
assert.match(css,/\.music-permission\.pi-music-off\{display:none!important\}/,'hidden placement rule exists');
console.log('VIP Pawsibly music prompt test passed: keeps a free spot, moves to the bottom edge, hides when no spot is free (320x568, 568x320).');
