// Homepage is the active catalog; Starbell's production bundle is staged independently.
import fs from 'node:fs';
export function homepageGameSlugs(html=fs.readFileSync('public/index.html','utf8')){
 const slugs=new Set();
 for(const match of html.matchAll(/<a\b[^>]*>/gi)){
  const id=match[0].match(/\bdata-id=["']([a-z0-9-]+)["']/i)?.[1],href=match[0].match(/\bhref=["']([^"']+)["']/i)?.[1];
  if(id&&href==='/'+id+'/')slugs.add(id);
 }
 return [...slugs];
}
export const retiredGames=["color-current","echo-heist","grid-glider","mirror-mosaic","orbit-escape","perfect-pour","tower-tuck","traffic-tangle"];
export const retiredAssetPaths=retiredGames.flatMap(s=>['public/'+s+'/index.html','public/social/'+s+'.png',...(['echo-heist','tower-tuck','traffic-tangle'].includes(s)?['public/icons/'+s+'.svg']:[])]);
export const retirementSharedPaths=['public/game.js','public/upgrade.js','public/mini-frame-fullscreen.js','public/mini-frame-fullscreen.css','public/game-settings.js','public/telemetry.js','public/404.html'];
export function catalogRetirement(paths,visible,deleted,generatePromos=false){
 if(generatePromos||!paths.length)return false;
 const removed=retiredGames.filter(s=>deleted.includes('public/'+s+'/index.html'));
 return removed.length>0&&removed.every(s=>!visible.includes(s))&&paths.every(p=>retirementSharedPaths.includes(p)||retiredAssetPaths.includes(p)&&deleted.includes(p));
}
