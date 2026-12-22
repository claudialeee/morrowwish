// VIP Starbell book tabs on phones: every tab of the Book's tab bar is a 44px touch target at 320, 360 and 390 wide
// (portrait) and on landscape phones (844x390, 568x320). Reads the real CSS: for each phone size, the last matching rule that sets .rb-tab min-height/height wins.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {fileURLToPath} from 'node:url';

const css=f=>fs.readFileSync(fileURLToPath(new URL('../game/css/'+f,import.meta.url)),'utf8').replace(/\/\*[\s\S]*?\*\//g,'');
// Flatten a stylesheet into [{media, selector, decls}] (one level of @media, which is all these files use).
function rules(text){
 const out=[];
 const flat=(src,media)=>{let k=0;while(k<src.length){const o=src.indexOf('{',k);if(o<0)break;const head=src.slice(k,o).trim();
   let d=0,e=o;for(;e<src.length;e++){if(src[e]==='{')d++;else if(src[e]==='}'&&--d===0)break;}
   const body=src.slice(o+1,e);
   if(head.startsWith('@media'))flat(body,head.slice(6).trim());else if(!head.startsWith('@'))out.push({media,selector:head,decls:body});
   k=e+1;}};
 flat(text,null);return out;
}
// Enough of a media evaluator for these files: width/height bounds, orientation, pointer, and/or-lists.
function matches(media,v){
 if(!media)return true;
 return media.split(',').some(part=>part.split(/\band\b/).every(c=>{c=c.trim().replace(/^\(|\)$/g,'').trim();if(!c)return true;
  let m;
  if((m=/^max-width:\s*(\d+)px$/.exec(c)))return v.w<=+m[1];
  if((m=/^min-width:\s*(\d+)px$/.exec(c)))return v.w>=+m[1];
  if((m=/^max-height:\s*(\d+)px$/.exec(c)))return v.h<=+m[1];
  if((m=/^min-height:\s*(\d+)px$/.exec(c)))return v.h>=+m[1];
  if((m=/^orientation:\s*(portrait|landscape)$/.exec(c)))return (v.h>=v.w?'portrait':'landscape')===m[1];
  if((m=/^pointer:\s*(coarse|fine)$/.exec(c)))return m[1]==='coarse';
  if(c==='screen')return true;
  throw new Error('unknown media condition: '+c);}));
}
// A selector that targets the tab itself (not .rb-tabs, not a state like :active or [aria-current]).
const tabRule=sel=>sel.split(',').some(s=>/(^|[\s>])\.rb-tab$/.test(s.trim()));
const px=(decls,prop)=>{const m=new RegExp('(?:^|;|\\s)'+prop+'\\s*:\\s*(\\d+(?:\\.\\d+)?)px').exec(decls);return m?+m[1]:null;};

const files=['resonance-book.css','rpg-visual-polish.css','rpg-warm-interface.css','vip-polish.css','style.css'].filter(f=>fs.existsSync(fileURLToPath(new URL('../game/css/'+f,import.meta.url))));
const all=files.flatMap(f=>rules(css(f)).map(r=>({...r,file:f})));
const views=[{name:'320x640',w:320,h:640},{name:'360x740',w:360,h:740},{name:'390x844',w:390,h:844},{name:'844x390 landscape',w:844,h:390},{name:'568x320 landscape',w:568,h:320}];
let checks=0;const failed=[];
for(const v of views){
 let min=null,from='';
 for(const r of all){if(!tabRule(r.selector)||!matches(r.media,v))continue;const mh=px(r.decls,'min-height');if(mh!=null){min=mh;from=r.file+' '+(r.media||'(all)');}
  const h=px(r.decls,'height'),mx=px(r.decls,'max-height');
  try{assert.ok(h==null||h>=44,v.name+': a .rb-tab height of '+h+'px ('+r.file+')');assert.ok(mx==null||mx>=44,v.name+': a .rb-tab max-height of '+mx+'px ('+r.file+')');checks+=2;}catch(e){failed.push(e.message);}}
 try{assert.ok(min!=null&&min>=44,v.name+': book tabs are '+min+'px tall (from '+from+'), under the 44px touch target');checks++;}catch(e){failed.push(e.message);}
}
// The tab bar must scroll with the page on these phones (relative or static), never sit over the content.
const nav=all.filter(r=>/\.rb-navigation/.test(r.selector)&&/position\s*:/.test(r.decls));
for(const v of views){const last=nav.filter(r=>matches(r.media,v)).pop();
 try{assert.ok(last&&/position\s*:\s*(relative|static)/.test(last.decls),v.name+': the book tab bar is not sticky on this phone');checks++;}catch(e){failed.push(e.message);}}
if(failed.length){console.error('VIP Starbell book tabs: '+failed.length+' failed\n - '+failed.join('\n - '));process.exit(1);}
console.log('VIP Starbell book tabs: '+checks+' checks passed (44px tabs at 320, 360 and 390 portrait and 844x390, 568x320 landscape; the tab bar scrolls with the page).');
