// Syntax-aware ownership projection. Compare everything outside a known
// component boundary, not a filename, commit SHA or textual diff hunk.
// Unknown structure, parser errors and unowned changes fail closed.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const require=createRequire(join(process.env.RUNNER_TEMP||tmpdir(),'starbell-impact-deps','package.json'));
const {parse}=require('acorn'),postcss=require('postcss'),selectors=require('postcss-selector-parser');
const ast=s=>parse(s,{ecmaVersion:'latest',sourceType:'module'});
const serial=x=>JSON.stringify(x,function(k,v){return ['start','end','loc'].includes(k)||(k==='raw'&&this.type==='Literal')?undefined:typeof v==='bigint'?String(v):v;});
const equal=(a,b)=>serial(a)===serial(b);
const empty=()=>({type:'BlockStatement',body:[]});
const fn=(body,name)=>{const found=body.filter(n=>n.type==='FunctionDeclaration'&&n.id?.name===name);assert.equal(found.length,1,name);return found[0];};
const declaration=(n,name)=>n.type==='VariableDeclaration'&&n.kind==='const'&&n.declarations.length===1&&n.declarations[0].id.type==='Identifier'&&n.declarations[0].id.name===name;
const variable=(body,name)=>{const a=body.filter(n=>declaration(n,name));assert.equal(a.length,1,name);return a[0].declarations[0];};
function gardenProjection(source){
 const tree=ast(source),call=tree.body.at(-1)?.expression;
 assert.equal(tree.body.length,1);assert.equal(call?.type,'CallExpression');assert.equal(call.callee.type,'ArrowFunctionExpression');assert.equal(call.arguments.length,0);
 const block=call.callee.body;assert.equal(block.type,'BlockStatement');
 const helpers=block.body.filter(n=>n.type==='FunctionDeclaration'&&n.id?.name==='gardenOverlayVisible');assert.ok(helpers.length<=1);
 if(helpers.length){assert.equal(helpers[0].params.length,0);assert.ok(!helpers[0].async&&!helpers[0].generator);block.body=block.body.filter(n=>n!==helpers[0]);}
 for(const name of ['getTalkMarker','hideTalkMarkers','syncTalkMarker'])fn(block.body,name).body=empty();
 // Opening quest progression is NOT masked: only overlay visibility.
 variable(fn(block.body,'refreshGuide').body.body,'covered').init=null;
 // Only placement inputs, not the shared render loop, actor drawing or input handling.
 const draw=fn(block.body,'draw').body;
 draw.body=draw.body.filter(n=>!declaration(n,'reservedControls'));
 variable(draw.body,'avoid').init=null;
 return tree;
}
const isEq=(n,object,property,value)=>n?.type==='BinaryExpression'&&n.operator==='==='&&n.left?.type==='MemberExpression'&&!n.left.computed&&n.left.object?.name===object&&n.left.property?.name===property&&n.right?.type==='Literal'&&n.right.value===value;
function gardenGuard(n){
 while(n?.type==='LogicalExpression'&&n.operator==='&&')n=n.left;
 return n?.type==='BinaryExpression'&&n.operator==='==='&&n.left?.type==='Identifier'&&n.left.name==='region'&&n.right?.type==='Literal'&&n.right.value==='garden';
}
function npcProjection(source){
 const tree=ast(source),install=fn(tree.body,'install').body.body,talk=fn(install,'talk').body;
 // Remove only branches guaranteed to execute exclusively in the garden.
 // Keep all other regions' dispatch and progression identical.
 talk.body=talk.body.filter(n=>!(n.type==='IfStatement'&&!n.alternate&&gardenGuard(n.test)));
 const adapter=variable(install,'gardenAdapter').init;assert.equal(adapter.type,'ObjectExpression');
 const props=adapter.properties.filter(p=>p.type==='Property'&&!p.computed&&p.key.name==='getHomeNpcs');assert.equal(props.length,1);
 const get=props[0].value;assert.equal(get.type,'ArrowFunctionExpression');get.body=empty();get.expression=false;
 return tree;
}
function spatialProjection(source){
 const tree=ast(source),paint=tree.body.find(n=>n.type==='ExportNamedDeclaration'&&n.declaration?.id?.name==='paintSpatial')?.declaration;
 assert.ok(paint);let count=0;
 function visit(n){if(!n||typeof n!=='object')return;if(n.type==='IfStatement'&&isEq(n.test,'p','kind','stars')){n.consequent=empty();count++;}for(const v of Object.values(n))if(Array.isArray(v))v.forEach(visit);else if(v&&typeof v==='object')visit(v);}
 visit(paint.body);assert.equal(count,1);return tree;
}
const markerClasses=new Set(['sg-npc-talk-marker','sg-guest-marker']);
function expanded(selector){
 const out=[];for(const s of selectors().astSync(selector).nodes){
  const last=s.nodes.at(-1);
  // Expand a terminal :is only when each alternative is a single class,
  // so specificity and the selector's target are unchanged.
  if(last?.type==='pseudo'&&last.value===':is'&&last.nodes?.length&&last.nodes.every(n=>n.nodes.length===1&&n.nodes[0].type==='class')){
   for(const alt of last.nodes){const clone=s.clone();clone.nodes.at(-1).replaceWith(alt.nodes[0].clone());out.push(clone);}
  }else out.push(s);
 }return out;
}
function ownedSelector(s){
 let owned=false;
 for(const n of s.nodes){
  if(n.type==='combinator'&&![' ','>'].includes(n.value.trim()||' '))owned=false;
  if(n.type==='class'&&markerClasses.has(n.value))owned=true;
 }
 return owned;
}
function cssProjection(source){
 const tree=postcss.parse(source);
 function walk(nodes){
  const out=[];
  for(const n of nodes){
   if(n.type==='comment')continue;
   if(n.type==='rule'&&n.nodes.every(x=>x.type==='decl'||x.type==='comment')){
    const declarations=n.nodes.filter(x=>x.type==='decl').map(x=>[x.prop,x.value,!!x.important]);
    for(const sel of expanded(n.selector))if(!ownedSelector(sel))out.push(['rule',sel.toString().trim(),declarations]);
   }else if(n.type==='atrule'&&n.nodes&&['media','supports','container'].includes(n.name.toLowerCase())){
    const children=walk(n.nodes);if(children.length)out.push(['at',n.name,n.params,children]);
   }else out.push(['unknown',n.toString()]);
  }return out;
 }return walk(tree.nodes);
}
const version=s=>s.replace(/([?&]v=)[a-zA-Z0-9_.-]+/g,'$1VERSION');
export function entryVersionOnly(path,before,after){
 if(path.endsWith('/index.html')){
  const norm=s=>s.replace(/<(?:script|link)\b[^>]*>/gi,tag=>tag.replace(/\b(?:src|href)\s*=\s*(["'])(.*?)\1/gi,attr=>version(attr)));
  return norm(before)===norm(after);
 }
 const norm=s=>{const a=ast(s);for(const n of a.body)if(n.type==='ImportDeclaration'&&typeof n.source.value==='string')n.source.value=version(n.source.value);return a;};
 return equal(norm(before),norm(after));
}
function postgameLayoutProjection(source){
 const tree=ast(source),call=tree.body.at(-1)?.expression;
 assert.equal(tree.body.length,1);assert.equal(call?.type,'CallExpression');assert.equal(call.callee.type,'ArrowFunctionExpression');assert.equal(call.arguments.length,0);
 const block=call.callee.body;assert.equal(block.type,'BlockStatement');
 // This function is only called by the ending branch. Do not mask shared
 // hit testing, dialogue dispatch, opening guide, saves or other garden code.
 fn(block.body,'drawPostgameResidents').body=empty();
 return tree;
}
function postcardProjection(source){
 const tree=ast(source),call=tree.body.at(-1)?.expression;
 assert.equal(tree.body.length,1);assert.equal(call?.type,'CallExpression');assert.equal(call.callee.type,'FunctionExpression');assert.equal(call.arguments.length,0);
 const body=call.callee.body.body;
 const interaction=fn(body,'interact').body.body;
 const door=interaction.filter(n=>n.type==='IfStatement'&&!n.alternate&&n.test?.type==='BinaryExpression'&&n.test.operator==='==='&&n.test.left?.name==='id'&&n.test.right?.value==='door');assert.equal(door.length,1);
 // Only the locked-door toast may change; retain the ending gate and reward.
 const locked=door[0].consequent.body[0];assert.equal(locked.type,'IfStatement');
 const toast=locked.consequent.body[0];assert.equal(toast.expression?.callee?.name,'toast');toast.expression.arguments=[];
 const draw=fn(body,'draw').body.body,loop=draw.find(n=>n.type==='ForOfStatement');assert.ok(loop);
 const nodes=loop.body.body;
 const label=nodes.filter(n=>declaration(n,'label'));assert.equal(label.length,1);
 // Marker labels, their DOM text update, and door-only presentation can be
 // moved before measuring the hit rectangle. Preserve all remaining geometry.
 const update=nodes.filter(n=>n.type==='IfStatement'&&n.test?.type==='BinaryExpression'&&n.test.operator==='!=='&&n.test.left?.callee?.property?.name==='getAttribute'&&n.test.left.arguments[0]?.value==='aria-label'&&n.test.right?.name==='label');assert.equal(update.length,1);
 const style=nodes.filter(n=>n.type==='IfStatement'&&!n.alternate&&n.test?.type==='BinaryExpression'&&n.test.operator==='==='&&n.test.left?.name==='id'&&n.test.right?.value==='door');assert.ok(style.length<=1);
 loop.body.body=nodes.filter(n=>!label.includes(n)&&!update.includes(n)&&!style.includes(n));
 return tree;
}
function galleryEntryProjection(source){
 const a=ast(source);
 // Only the side-effect-only archive import is independently scoped. Everything
 // else in this integration entry remains part of the general runtime contract.
 a.body=a.body.filter(n=>!(n.type==='ImportDeclaration'&&!n.specifiers.length&&typeof n.source.value==='string'&&/^\.\/story-gallery\.mjs(?:\?v=[a-zA-Z0-9_.-]+)?$/.test(n.source.value)));
 return a;
}
export function sharedScope(path,before,after){
 try{
  if(path==='public/cat-bond/js/sunlit-garden.js'){
   try{if(equal(postgameLayoutProjection(before),postgameLayoutProjection(after)))return 'garden-layout';}catch{}
  }
  const rules={
   'public/cat-bond/js/sunlit-garden.js':['npc-dialogue',gardenProjection],
   'public/cat-bond/js/resonance/integration-entry.mjs':['story-gallery',galleryEntryProjection],
   'public/cat-bond/js/resonance/npc-world.mjs':['npc-dialogue',npcProjection],
   'public/cat-bond/js/garden-exploration.js':['npc-dialogue',postcardProjection],
   'public/cat-bond/js/resonance/canon22-spatial.mjs':['star-steps',spatialProjection],
   'public/cat-bond/css/rpg-fullbleed.css':['npc-dialogue',cssProjection],
   'public/cat-bond/css/rpg-portrait.css':['npc-dialogue',cssProjection]
  };
  const rule=rules[path];if(!rule)return null;
  return equal(rule[1](before),rule[1](after))?rule[0]:null;
 }catch(e){console.error('Unclassified shared change:',path,e.message);return null;}
}
export function sharedSelfTest(){
 const css='public/cat-bond/css/rpg-portrait.css',npc='public/cat-bond/js/resonance/npc-world.mjs',garden='public/cat-bond/js/sunlit-garden.js',spatial='public/cat-bond/js/resonance/canon22-spatial.mjs';
 const same=(p,a,b,scope)=>assert.equal(sharedScope(p,a,b),scope,p);
 same(css,'@media(max-width:700px){#stage:has(.res-dialogue) :is(.sg-npc-talk-marker,.other){display:none}}','@media(max-width:700px){#stage:has(.res-dialogue) :is(.other){display:none}}','npc-dialogue');
 same(css,'.sg-npc-talk-marker{color:red}.other{color:blue}','.sg-npc-talk-marker{color:green}.other{color:blue}','npc-dialogue');
 same(css,'.sg-npc-talk-marker{color:red}.other{color:blue}','.sg-npc-talk-marker{color:green}.other{color:black}',null);
 same(css,'.sg-npc-talk-marker + .other{color:red}','.sg-npc-talk-marker + .other{color:blue}',null);
 same(css,'.other:has(.sg-npc-talk-marker){color:red}','.other:has(.sg-npc-talk-marker){color:blue}',null);
 same(css,'#stage :is(.sg-npc-talk-marker,#other){color:red}','#stage :is(#other){color:red}',null);
 same(css,'@media(max-width:700px){.other{color:red}}','@media(max-width:600px){.other{color:red}}',null);
 const n='function install(){function talk(id,region){if(region==="garden"&&id)return home();return story()} const gardenAdapter={getHomeNpcs:()=>old(),drawHomeNpc:()=>paint()};}';
 same(npc,n,n.replace('return home()','return special()'),'npc-dialogue');
 same(npc,n,n.replace('return story()','return other()'),null);
 same(npc,n,n.replace('()=>paint()','()=>other()'),null);
 same(npc,n,n.replace('region==="garden"&&id','id||region==="garden"'),null);
 const g='(()=>{function getTalkMarker(){} function hideTalkMarkers(){} function syncTalkMarker(){old()} function refreshGuide(){const covered=old();go()} function draw(){const avoid=[];paint()} function enter(){load()}})();';
 same(garden,g,g.replace('syncTalkMarker(){old()}','syncTalkMarker(){newMarker()}').replace('const covered=old()','const covered=gardenOverlayVisible()').replace('function refreshGuide','function gardenOverlayVisible(){return true} function refreshGuide').replace('const avoid=[]','const reservedControls=[];const avoid=[...reservedControls]'),'npc-dialogue');
 same(garden,g,g.replace('paint()','save()'),null);
 same(garden,g,g.replace('go()','stop()'),null);
 same(garden,g,g.replace('load()','erase()'),null);
 same(garden,g,g.replace('syncTalkMarker(){old()}','syncTalkMarker(){} function surprise(){save()}'),null);
 const p='export function paintSpatial(c,p){if(p.kind==="stars"){light()}else{bridge()}} export function spatialInput(p){return p}';
 same(spatial,p,p.replace('light()','ring()'),'star-steps');
 same(spatial,p,p.replace('bridge()','ring()'),null);
 same(spatial,p,p.replace('return p','return null'),null);
 same(spatial,p+';const x=tag`a\\n`;',p+';const x=tag`a\\x0a`;',null);
 assert.ok(entryVersionOnly('public/cat-bond/index.html','<script src="a.js?v=1"></script>','<script src="a.js?v=2"></script>'));
 assert.ok(!entryVersionOnly('public/cat-bond/index.html','<p>?v=1</p>','<p>?v=2</p>'));
 assert.ok(!entryVersionOnly('public/cat-bond/index.html','<script src="a.js?v=1"></script>','<script src="b.js?v=2"></script>'));
 assert.ok(entryVersionOnly('integration-entry.mjs','import "./a.mjs?v=1";','import "./a.mjs?v=2";'));
 assert.ok(!entryVersionOnly('integration-entry.mjs','const x="?v=1"','const x="?v=2"'));
 const entry='public/cat-bond/js/resonance/integration-entry.mjs';
 same(entry,'import "./npc-world.mjs";','import "./npc-world.mjs"; import "./story-gallery.mjs?v=one";','story-gallery');
 const gl=g.replace('function enter(){load()}','function drawPostgameResidents(){place()} function enter(){load()}');
 same(garden,gl,gl.replace('place()','anchor()'),'garden-layout');
 same(garden,gl,gl.replace('place()','anchor()').replace('load()','erase()'),null);
 same(garden,gl,gl.replace('place()','anchor()').replace('old()','newMarker()'),null);
 same(entry,'import "./npc-world.mjs";','import "./world-runtime.mjs"; import "./story-gallery.mjs?v=one";',null);
 const postcard='public/cat-bond/js/garden-exploration.js';
 const pc='(function(){function interact(id){if(id==="door"){if(!ending){toast("locked","locked");return true;}reward();}save()} function draw(){for(const [id,b] of buttons){const label=old();if(b.getAttribute("aria-label")!==label){labelText()}place();}}})();';
 const pc2=pc.replace('toast("locked","locked")','toast("return later","return later")').replace('const label=old();','const label=newLabel();').replace('place();','if(id==="door"){highlight()}place();');
 same(postcard,pc,pc2,'npc-dialogue');same(postcard,pc,pc2.replace('reward()','erase()'),null);same(postcard,pc,pc2.replace('place()','move()'),null);
 // Keep stdout machine-readable; the calling CLI reports self-test success.
}
