// Red-first probe: the fullscreen enter/exit icons must not depend on a font glyph.
// U+26F6 (enter), U+2922 (enter, Flip Dash VIP) and U+2199 (exit) are missing from many
// phone and desktop fonts and drew an empty circle or slot. Every fullscreen-button site must
// draw an SVG: an inline <svg> (JS sites) or a CSS mask with an SVG data URI (pseudo-elements).
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const GLYPH=/[\u26F6\u2922\u2199]/;
const ENTER='M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5',EXIT='M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5';
const V='src/vip-games/',SB='src/vip-starbell/game/_shared/';
const js=['public/game-fullscreen.js','public/mini-frame-fullscreen.js','public/elsewhere/fullscreen.js',
 V+'cat-bond/_shared/game-fullscreen.js',V+'tiny-town/_shared/game-fullscreen.js',
 V+'pocket-aquarium/_shared/mini-frame-fullscreen.js',V+'flip-dash/_shared/mini-frame-fullscreen.js',V+'parcel-panic/_shared/mini-frame-fullscreen.js',
 V+'elsewhere/fullscreen.js',SB+'game-fullscreen.js'];
const css=['public/game-settings.js','public/pawsibly-innocent/single-screen.css',
 V+'cat-bond/_shared/game-settings.js',V+'tiny-town/_shared/game-settings.js',V+'pocket-aquarium/_shared/game-settings.js',
 V+'flip-dash/_shared/game-settings.js',V+'parcel-panic/_shared/game-settings.js',V+'pawsibly-innocent/classic/single-screen.css',SB+'game-settings.js',SB+'mini-frame-fullscreen.css'];
const fails=[];
const code=l=>!/^\s*(\/\/|\/\*|\*)/.test(l);
for(const f of [...js,...css]){
 const text=fs.readFileSync(path.join(ROOT,f),'utf8');
 // Any glyph on a code line of a fullscreen module, or on a fullscreen CSS rule, is the defect.
 text.split('\n').forEach((l,i)=>{if(code(l)&&GLYPH.test(l)&&(js.includes(f)||/fullscreen/.test(l)))fails.push(`${f}:${i+1}: font glyph icon: ${l.trim().slice(0,110)}`)});
 if(js.includes(f)){
  if(!/<svg[^>]*viewBox="0 0 24 24"/.test(text)||!text.includes(ENTER)||!text.includes(EXIT))fails.push(f+': no inline SVG enter+exit icon');
  if(!/aria-label/.test(text)||!/\.title=/.test(text))fails.push(f+': accessible label/title missing');
 }else{
  const pseudo=text.split('\n').filter(l=>/fullscreen-(toggle|button)[^{]*::(before|after)\{/.test(l));
  for(const l of pseudo)if(/content:'[^']/.test(l))fails.push(f+': pseudo-element draws text: '+l.trim().slice(0,110));
  if(!pseudo.some(l=>l.includes('mask:url("data:image/svg+xml')&&l.includes(ENTER)))fails.push(f+': no SVG-mask enter icon');
  if(!pseudo.some(l=>l.includes('mask-image:url("data:image/svg+xml')&&l.includes(EXIT)))fails.push(f+': no SVG-mask exit icon');
 }
}
if(fails.length){console.error('FAIL test-fullscreen-icon ('+fails.length+')\n'+fails.join('\n'));process.exit(1);}
console.log('PASS test-fullscreen-icon: '+(js.length+css.length)+' fullscreen icon sites draw SVG, no font glyphs');
