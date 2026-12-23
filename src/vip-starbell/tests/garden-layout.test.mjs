// VIP Starbell garden layout on phones: the off-screen gate marker and the garden hotspot stay on screen.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {fileURLToPath} from 'node:url';

const read=p=>fs.readFileSync(fileURLToPath(new URL(p,import.meta.url)),'utf8');
const sg=read('../game/js/sunlit-garden.js'),polish=read('../game/css/vip-polish.css');
let checks=0;const ok=(v,m)=>{assert.ok(v,m);checks++;};
{
  // 320x640: the camera follows the cat and the gate falls past the edge. The marker must stay, clamped to the edge.
  const sync=sg.slice(sg.indexOf('  function syncGardenExit('),sg.indexOf('  let guestPage='));
  ok(sync.length>400,'syncGardenExit not found');
  ok(!/if\(x<0\|\|x>r\.width\|\|y<0\|\|y>r\.height\)return;/.test(sync),'an off-screen gate must not hide its marker');
  ok(sync.includes('exitOffscreen=off')&&sync.includes("'←'")&&sync.includes("'↓'"),'the edge marker carries a text arrow toward the gate');
  ok(sync.includes('r.height-4')&&sync.includes('Math.min(r.width-half'),'the edge marker is clamped inside the garden on both axes');
  ok(/const exitReserved='[^']*#map-menu[^']*'/.test(sg)&&sync.includes('[guide,...document.querySelectorAll(exitReserved)]'),'the edge marker avoids the Menu button and the quest bar');
  // starbell-8c item 3 (director 16:36Z): one tap on the marker goes through the gate with no walk, so the camera never pans the sign away.
  ok(/exitMarker\.onclick=tapGardenExit/.test(sg)&&/function tapGardenExit\(e\)\{[\s\S]*?leaveFade\(\);crossGardenExit\(\);\}\},EXIT_TAP_MS\);return true;\}/.test(sg),'one tap on the marker goes through the gate');
  const point=sg.slice(sg.indexOf('  function pointGardenExit('),sg.indexOf('  function pointHomeNpc('));
  ok(point.includes('walkGardenExit()')&&point.includes('crossGardenExit()'),'the quest tap walks the cat to the gate (on or off screen) and through it');
}
{
  // 390x844: the facility hotspot is anchored to the cropped portrait art (~91% x); off-garden it kept a layout box past the edge.
  ok(/#stage \.sg-hotspots:not\(\.is-active\) \.sg-hotspot\{display:none!important\}/.test(polish),'inactive garden hotspots leave layout');
  ok(/@media \(max-width:430px\)\{#stage \.sg-hotspots \.sg-hotspot-facilities\{left:clamp\(60px,var\(--sg-facility-x,29%\),calc\(100% - 60px\)\)!important\}\}/.test(polish),'phone facility hotspot x is clamped');
  ok(/#stage \.sg-hotspots \.sg-hotspot-facilities\{left:clamp\(80px,var\(--sg-facility-x,29%\),calc\(100% - 80px\)\)!important\}/.test(polish),'wide facility hotspot x is clamped');
  ok(!/gradient|box-shadow|filter|url\(|<svg/i.test(polish.slice(polish.indexOf('/* Garden hotspots:'))),'no drawn art in the garden layout rules');
}
console.log('VIP Starbell garden layout: '+checks+' checks passed (edge gate marker at 320, hotspot clamp at 390).');
