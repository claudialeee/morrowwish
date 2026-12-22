/* VIP Pawsibly: tutorial directions must match the board the player sees. The portrait (tall) board is the landscape board
   transposed, so the room-1 yarn target (tile 9,0) sits top-right in landscape and bottom-left in portrait. Headless vm run. */
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const source=fs.readFileSync('src/vip-games/pawsibly-innocent/classic/game.js','utf8');
function run(width,height,lang,rects={},seed=null){
 const nop=()=>{},nodes=new Map(),listeners={},saved=seed?{'pawsibly-innocent-save-v1':JSON.stringify(seed)}:{};
 const ctx=new Proxy({createLinearGradient:()=>({addColorStop:nop}),measureText:()=>({width:40})},{get(o,k){return o[k]??nop}});
 const element=id=>({id,style:{setProperty:nop},classList:{add:nop,remove:nop,toggle:nop,contains:()=>false},hidden:id==="resetConfirm",appendChild:nop,setAttribute:nop,getAttribute:()=>null,querySelectorAll:()=>[],
  addEventListener(type,cb){listeners[id+':'+type]=cb},getContext:()=>ctx,focus:nop,textContent:'',getBoundingClientRect:()=>{const r=rects[id]||[0,0,840,588];return {left:r[0],top:r[1],width:r[2],height:r[3],right:r[0]+r[2],bottom:r[1]+r[3]}}});
 const document={getElementById(id){if(!nodes.has(id))nodes.set(id,element(id));return nodes.get(id)},createElement:element,querySelector:()=>null,querySelectorAll:()=>[],documentElement:element('html')};
 const window={innerWidth:width,innerHeight:height,MorrowwishI18n:{get:()=>lang},arcadeMetric:nop,addEventListener(name,h){listeners[name]=h}};
 let frames=0;
 vm.runInNewContext(source,{window,document,performance:{now:()=>1000},navigator:{},Date,Math,console,URLSearchParams,location:{search:''},
  localStorage:{getItem:k=>saved[k]??null,setItem:(k,v)=>saved[k]=v,removeItem:k=>delete saved[k]},
  requestAnimationFrame:fn=>{if(frames++===0)fn(1250)},setInterval:()=>1,clearInterval:nop,setTimeout:()=>1,clearTimeout:nop},{timeout:2500});
 const test=window.__PAWSIBLY_TEST__;
 // A cat other than the starter begins without yarn, so the help shows the pick-up-first text.
 if(seed){test.choose(1,false);return {yarn:test.getState().yarn,explain:nodes.get('yarnExplain').textContent}}
 test.choose(0,false);
 // Room-1 coached route starts R, U, R, then Y (throw yarn at tile 9,0).
 for(const [dx,dy] of [[1,0],[0,-1],[1,0]])test.move(dx,dy);
 test.throwYarn();
 assert.equal(test.isAiming(),true,'the coached yarn step is reached');
 return {tall:test.isTall(),tip:nodes.get('visionTip').textContent};
}
const portrait=run(390,844,'zh'),landscape=run(1280,860,'zh');
assert.equal(portrait.tall,true,'390x844 uses the transposed portrait board');
assert.equal(landscape.tall,false,'1280x860 uses the landscape board');
assert.match(portrait.tip,/左下角/,`portrait zh yarn hint points bottom-left: ${portrait.tip}`);
assert.doesNotMatch(portrait.tip,/右上角/,'portrait zh yarn hint must not say top-right');
assert.match(landscape.tip,/右上角/,`landscape zh yarn hint keeps the public wording: ${landscape.tip}`);
const en=run(390,844,'en');assert.doesNotMatch(en.tip,/top|right|left|bottom/i,'English hint names no corner');
// The empty-yarn help names where the yarn button is: above the board (desktop, portrait) or left of it (landscape phones,
// measured: 667x375 tool 18,230 92x46 vs board 212,28 444x311).
const side={tool:[18,230,92,46],board:[212,28,444,311]},above={tool:[189,139,248,44],board:[184,188,911,638]};
const noYarn={cat:1};
const zhSide=run(667,375,'zh',side,noYarn),zhAbove=run(1280,860,'zh',above,noYarn),enSide=run(667,375,'en',side,noYarn),enAbove=run(1280,860,'en',above,noYarn);
assert.equal(zhSide.yarn,0,'the help is checked with no yarn in hand');
assert.match(zhSide.explain,/左侧/,`zh landscape-phone help says the button is left of the board: ${zhSide.explain}`);
assert.doesNotMatch(zhSide.explain,/上方/,'zh landscape-phone help must not say above');
assert.match(zhAbove.explain,/上方/,`zh desktop help keeps the public wording: ${zhAbove.explain}`);
assert.match(enSide.explain,/left of the board/,`en landscape-phone help: ${enSide.explain}`);
assert.match(enAbove.explain,/above the board/,`en desktop help keeps the public wording: ${enAbove.explain}`);
console.log('VIP Pawsibly portrait copy test passed: zh yarn hint says 左下角 on the portrait board, 右上角 on landscape; en names no corner; the empty-yarn help says left of the board on landscape phones and above it elsewhere.');
