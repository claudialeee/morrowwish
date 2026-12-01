import assert from 'node:assert/strict';
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import {homepageGameSlugs,retiredGames,retiredAssetPaths,catalogRetirement} from './game-catalog.mjs';
const visible=homepageGameSlugs(), nonGames=new Set(['privacy','promo','studio-insights','studio-youtube-upload']);
assert.ok(visible.length>0);
const playable=fs.readdirSync('public',{withFileTypes:true}).filter(e=>e.isDirectory()&&!nonGames.has(e.name)&&fs.existsSync('public/'+e.name+'/index.html')).map(e=>e.name);
assert.deepEqual([...visible].sort(),playable.sort(),'Only homepage games may have source entry pages');
assert.ok(fs.readFileSync('public/index.html','utf8').includes('data-id="starbell-preview"'),'Preserve independently staged Starbell entry');
for(const p of retiredAssetPaths)assert.ok(!fs.existsSync(p),'Retired asset remains: '+p);
for(const p of ['public/game.js','public/upgrade.js','public/mini-frame-fullscreen.js','public/mini-frame-fullscreen.css','public/game-settings.js','public/telemetry.js']){
 const source=fs.readFileSync(p,'utf8');
 for(const slug of retiredGames)assert.ok(!source.includes(slug),'Retired runtime reference: '+p+' '+slug);
 if(p.endsWith('.js'))execFileSync(process.execPath,['--check',p],{stdio:'inherit'});
}
assert.ok(catalogRetirement(retiredAssetPaths,visible,retiredAssetPaths));
assert.ok(!catalogRetirement([...retiredAssetPaths,'public/cat-bond/js/ui.js'],visible,retiredAssetPaths));
assert.ok(!catalogRetirement(retiredAssetPaths,[...visible,retiredGames[0]],retiredAssetPaths));
assert.ok(!catalogRetirement(retiredAssetPaths,visible,[]));
console.log('Active game catalog verified: '+visible.join(', ')+' + Starbell; retired routes and shared references absent.');
