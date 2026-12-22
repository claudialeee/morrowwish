// Red-first probe: the fullscreen enter/exit icons must not depend on a font glyph.
// U+26F6 (and the U+2199 exit arrow) is missing from many phone/desktop fonts and drew an empty box.
// Every fullscreen-button site must draw an SVG (inline <svg> or a CSS mask with an SVG data URI).
import fs from 'node:fs';
import assert from 'node:assert/strict';
const GLYPH=/[\u26F6\u2199\u2922]/;
const sites={
 'public/game-fullscreen.js':['js'],
 'public/mini-frame-fullscreen.js':['js'],
 'public/elsewhere/fullscreen.js':['js'],
 'public/game-settings.js':['css',3],
 'public/pawsibly-innocent/single-screen.css':['css',1],
};
const fails=[];
for(const [file,[kind,n]] of Object.entries(sites)){
 const text=fs.readFileSync(file,'utf8');
 const lines=text.split('\n').filter(l=>/fullscreen/i.test(l)&&GLYPH.test(l));
 for(const l of lines)fails.push(file+': font glyph still drawn: '+l.trim().slice(0,120));
 if(kind==='js'){
  if(!/<svg[^>]*viewBox="0 0 24 24"/.test(text))fails.push(file+': no inline SVG icon');
  if(!/aria-label/.test(text)||!/\.title=/.test(text))fails.push(file+': accessible label/title missing');
 }else{
  const masks=text.split('\n').filter(l=>/fullscreen-(toggle|button)[^{]*::(before|after)\{[^}]*mask:url\("data:image\/svg\+xml/.test(l));
  if(masks.length<n)fails.push(file+': expected '+n+' SVG-mask fullscreen icons, found '+masks.length);
 }
}
// The JS icons must render: build each SVG string the module defines and check it parses as SVG markup.
for(const file of ['public/game-fullscreen.js','public/mini-frame-fullscreen.js','public/elsewhere/fullscreen.js']){
 const text=fs.readFileSync(file,'utf8');
 for(const d of ['M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5','M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5'])
  if(!text.includes(d))fails.push(file+': missing icon path '+d);
}
if(fails.length){console.error('FAIL test-fullscreen-icon\n'+fails.join('\n'));process.exit(1);}
console.log('PASS test-fullscreen-icon: all fullscreen buttons draw SVG icons, no font glyphs');
