/* Cat Bond VIP: draw the game's own icons wherever an emoji glyph would show (DOM text and canvas text). */
(function(){
'use strict';
const art=window.CBIconArt;if(!art)return;
const wrap=s=>'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">'+s+'</svg>';
const url=s=>'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(wrap(s));
const chars=Object.keys(art.chars);
const index=new Map(chars.map((c,i)=>[c,i]));
const esc=c=>c.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const source=chars.slice().sort((a,b)=>b.length-a.length).map(esc).join('|');
const ANY=new RegExp('(?:'+source+')\\uFE0F?','u');
const SPLIT=()=>new RegExp('((?:'+source+')\\uFE0F?)','gu');
const keyOf=m=>m.replace(/\uFE0F/g,'');
// gold-coins.js already draws 🪙 in the DOM, so DOM runs leave it as text for that script (canvas still draws it).
const DOM_OWNED=new Set(['🪙']);
const domIcon=piece=>{const i=index.get(keyOf(piece));return i===undefined||DOM_OWNED.has(keyOf(piece))?undefined:i;};
const hasDomIcon=text=>{for(const m of text.matchAll(SPLIT()))if(domIcon(m[1])!==undefined)return true;return false;};

// One stylesheet rule per icon keeps the DOM small; the glyph stays in the text for textContent and screen readers.
const css=['.cb-ico{display:inline-block;width:1.15em;height:1.15em;vertical-align:-.2em;background:center/contain no-repeat;',
 'overflow:hidden;text-indent:300%;white-space:nowrap;line-height:1;text-shadow:none!important;font-style:normal}',
 '.cb-ico-named{display:inline-block;width:1.2em;height:1.2em;vertical-align:-.22em}.cb-ico-named svg{width:100%;height:100%;display:block}'];
chars.forEach((c,i)=>css.push('.cb-ico[data-ic="'+i+'"]{background-image:url("'+url(art.chars[c])+'")}'));
// The title chips' pill rule sets a background shorthand with higher specificity; their drawn icons restate theirs.
['🐾','⚔','🧶','🗺'].forEach(c=>{const i=index.get(c);if(i!==undefined)css.push('#intro .intro-features span.cb-ico[data-ic="'+i+'"]{background:center/contain no-repeat url("'+url(art.chars[c])+'")!important}');});
// The title chips style every span inside them as a pill (public CSS, kept equal); the drawn icon and its run are not pills.
css.push('#intro .intro-features span.cb-ico-run{display:inline!important;min-height:0!important;padding:0!important;border:0!important;background:none!important;box-shadow:none!important;border-radius:0!important;font-size:inherit!important}');
css.push('#intro .intro-features span.cb-ico{display:inline-block!important;min-height:0!important;padding:0!important;border:0!important;box-shadow:none!important;border-radius:0!important;width:1.15em!important;height:1.15em!important;margin-right:.35em;flex:none}');
css.push('#intro #intro-start::before{content:""!important;width:1em;height:1em;background:center/contain no-repeat url("'+url(art.chars['🐾'])+'")}');
const style=document.createElement('style');style.id='cb-vip-icons';style.textContent=css.join('\n');
(document.head||document.documentElement).appendChild(style);

const SKIP=new Set(['SCRIPT','STYLE','TEXTAREA','INPUT','OPTION','SELECT','TITLE','NOSCRIPT','CANVAS','svg','SVG']);
function skip(node){
 for(let el=node.parentNode;el&&el.nodeType===1;el=el.parentNode){
  if(SKIP.has(el.nodeName)||el.classList?.contains('cb-ico')||el.classList?.contains('cb-ico-run')||el.isContentEditable)return true;
  // The title page's four gameplay lines now draw their icons too (director rev 157: jxianhua saw blank boxes on a
  // phone, and the first-play audit at 4827075b8 shows 3 of 4 emoji missing at 320 en). The text stays equal to
  // public/cat-bond: the glyph is kept inside the drawn icon for textContent and screen readers.
 }
 return false;
}
// A split text node keeps its full string, in both languages, on the run wrapper. i18n would otherwise
// translate the pieces one by one and lose phrases that start with a pictograph.
const lang=()=>window.MorrowwishI18n?.get?.()==='zh'?'zh':'en';
function fill(run,text){
 const frag=document.createDocumentFragment();
 for(const piece of text.split(SPLIT())){
  if(!piece)continue;
  const i=domIcon(piece);
  if(i===undefined){frag.appendChild(document.createTextNode(piece));continue;}
  const span=document.createElement('span');
  span.className='cb-ico';span.dataset.ic=String(i);
  span.textContent=piece;frag.appendChild(span);
 }
 run.replaceChildren(frag);run.dataset.shown=lang();
}
function swapText(node){
 const text=node.nodeValue;if(!node.parentNode||!text||!ANY.test(text)||skip(node)||!hasDomIcon(text))return;
 const run=document.createElement('span');run.className='cb-ico-run';
 const I=window.CatBondI18n;
 run.dataset.zh=I?.toChinese?I.toChinese(text):text;run.dataset.en=I?.toEnglish?I.toEnglish(text):text;
 fill(run,run.dataset[lang()]||text);
 node.parentNode.replaceChild(run,node);
}
function scan(root){
 if(!root)return;
 if(root.nodeType===3){swapText(root);return;}
 if(root.nodeType!==1&&root.nodeType!==11)return;
 if(root.nodeType===1&&(SKIP.has(root.nodeName)||root.classList.contains('cb-ico')))return;
 const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,{acceptNode:n=>ANY.test(n.nodeValue)?1:2});
 const found=[];while(walker.nextNode())found.push(walker.currentNode);
 found.forEach(swapText);
}
// i18n translates text nodes one by one. When it rewrites a piece of a run, the run is rebuilt from its saved full
// string in the current language; a rebuild that already matches is a no-op, so the two observers settle.
function refill(runs){
 const L=lang();
 // gold-coins swaps 🪙 for an <img> with no text, so it is left out of the comparison.
 const bare=s=>s.replace(/🪙/g,'');
 runs.forEach(run=>{const t=run.dataset[L];if(run.isConnected&&t&&bare(run.textContent)!==bare(t))fill(run,t);});
}
const observer=new MutationObserver(list=>{
 const touched=new Set();
 for(const m of list){
  const host=(m.type==='characterData'?m.target.parentElement:m.target)?.closest?.('.cb-ico-run');
  if(host){touched.add(host);continue;}
  if(m.type==='characterData')swapText(m.target);
  else m.addedNodes.forEach(scan);
 }
 if(touched.size)refill(touched);
});
// Start before i18n mounts (this script loads first), so each run saves the page's own Chinese source string.
function start(){scan(document.body);observer.observe(document.body,{childList:true,subtree:true,characterData:true});}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
// Backstop after a language switch, for runs whose pieces i18n left unchanged.
window.addEventListener('morrowwish-language-change',()=>setTimeout(()=>setTimeout(()=>refill(document.querySelectorAll('.cb-ico-run')),0),0));

// Canvas: draw icon images inline where a string contains a pictograph.
const images=chars.map(c=>{const im=new Image();im.decoding='async';im.src=url(art.chars[c]);return im;});
const named={};
for(const [k,v] of Object.entries(art.named||{})){const im=new Image();im.src=url(v);named[k]=im;}
const P=window.CanvasRenderingContext2D?.prototype;
if(P){
 const fill=P.fillText,stroke=P.strokeText,measure=P.measureText;
 const px=ctx=>{const m=/(\d+(?:\.\d+)?)px/.exec(ctx.font||'');return m?Number(m[1]):10;};
 function layout(ctx,s){
  const size=px(ctx),pieces=[];let total=0;
  for(const piece of s.split(SPLIT())){
   if(!piece)continue;
   const i=index.get(keyOf(piece));
   const w=i===undefined?measure.call(ctx,piece).width:size*1.12;
   pieces.push({piece,i,w});total+=w;
  }
  return {size,pieces,total};
 }
 function draw(ctx,s,x,y,maxW,textFn,icons){
  const L=layout(ctx,s);
  const align=ctx.textAlign,base=ctx.textBaseline,rtl=ctx.direction==='rtl';
  let k=1;if(maxW!==undefined&&maxW>0&&L.total>maxW)k=maxW/L.total;
  const width=L.total*k;
  let left=x;
  if(align==='center')left=x-width/2;
  else if(align==='right'||(align==='end'&&!rtl)||(align==='start'&&rtl))left=x-width;
  const sz=L.size*1.05;
  const top=base==='middle'?y-sz/2:base==='top'||base==='hanging'?y+(L.size-sz)*.5:
   base==='bottom'||base==='ideographic'?y-sz:y-L.size*.84;
  ctx.save();ctx.textAlign='left';
  ctx.translate(left,0);ctx.scale(k,1);
  let cx=0;
  for(const p of L.pieces){
   if(p.i===undefined)textFn.call(ctx,p.piece,cx,y);
   else if(icons){const im=images[p.i];if(im.complete&&im.naturalWidth)ctx.drawImage(im,cx+(p.w-sz)/2,top,sz,sz);}
   cx+=p.w;
  }
  ctx.restore();
 }
 P.fillText=function(text,x,y,maxW){
  const s=String(text);
  if(!ANY.test(s))return fill.apply(this,arguments);
  draw(this,s,x,y,maxW,fill,true);
 };
 P.strokeText=function(text,x,y,maxW){
  const s=String(text);
  if(!ANY.test(s))return stroke.apply(this,arguments);
  draw(this,s,x,y,maxW,stroke,false);
 };
 P.measureText=function(text){
  const s=String(text),m=measure.call(this,s);
  if(!ANY.test(s))return m;
  const out={};for(const key in m)if(typeof m[key]==='number')out[key]=m[key];
  out.width=layout(this,s).total;return out;
 };
}
window.CBIcons={named,image:c=>images[index.get(keyOf(String(c)))]||null,
 svg:name=>art.named?.[name]?wrap(art.named[name]):art.chars[name]?wrap(art.chars[name]):'',
 html:(name,label='')=>'<span class="cb-ico-named" role="img" aria-label="'+label.replace(/"/g,'&quot;')+'">'+
  (art.named?.[name]?wrap(art.named[name]):'')+'</span>',
 count:chars.length};
})();
