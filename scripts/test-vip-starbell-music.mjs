// VIP Starbell scene music (jxianhua's picks, 2026-12-26): every scene maps to the chosen recording, each new track ships as
// the original MP3 bytes (sha256 and size pinned, under the 25 MiB Pages limit), is level-matched by gainDb in the player
// instead of a re-encode, and is credited in the game menu (zh and en) and on the soundtrack page.
// STARBELL_MUSIC_ROOT=<dir holding src/vip-starbell> runs it against another tree (e.g. an origin/main snapshot).
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';

const root=process.env.STARBELL_MUSIC_ROOT||new URL('..',import.meta.url).pathname;
const game=path.join(root,'src/vip-starbell/game'),audio=path.join(game,'assets/quality-audio');
const manifest=JSON.parse(fs.readFileSync(path.join(audio,'premium-manifest.json'),'utf8'));
const fail=m=>{throw Error('VIP Starbell music: '+m);};
const PICKS={
 title:['Echoes Of Home','premium-echoes-of-home.mp3','b980963ac01d5211'],
 muling:['Moonlight','premium-moonlight.mp3','7feb8c703983dbdf'],
 garden:['Solstice','premium-solstice.mp3','2a8ec70a5d907d13'],
 postgarden:['Simplicity','premium-simplicity.mp3','71cfdd6d81765a06'],
 ending:['Monomyth – The Restoration','premium-monomyth-the-restoration.mp3','00d343a7ac4b94d4'],
 identity:['Memories Of Stone','premium-memories-of-stone.mp3','1ad908e4c0e0c2a3'],
 betrayal:['Phase Shift','premium-phase-shift.mp3','5b05e101737b7ebc'],
};
for(const r of ['harbor','forest','forge','sky','library','starfall'])PICKS['boss-'+r]=['Rites of Passage','premium-rites-of-passage.mp3','b7c05f20329781f9'];
// Source pages from LICENSES.md where the slug differs from the file name.
const SLUG={'Monomyth – The Restoration':'the-restoration'};
// Scenes jxianhua kept: the track they play today.
const KEPT={opening:'childhood',atlas:'concerning-hobbits',harbor:'morning',forest:'enchanted-valley',forge:'an-unexpected-party',sky:'discovery',
 library:'reverie',starfall:'golden-hour',battle:'jubilee',finale1:'into-the-wilds',finale2:'call-to-adventure',finale3:'where-stars-fall'};
const credits=fs.readFileSync(path.join(audio,'music-credits.html'),'utf8'),main=fs.readFileSync(path.join(game,'js/main.js'),'utf8'),player=fs.readFileSync(path.join(game,'js/rpg-audio.js'),'utf8');
for(const [scene,key] of Object.entries(KEPT))if(manifest.scenes[scene]!==key)fail(`${scene} must keep ${key}, has ${manifest.scenes[scene]}`);
for(const [scene,[title,file,sha]] of Object.entries(PICKS)){
 const key=manifest.scenes[scene],t=manifest.tracks[key];
 if(!t||t.title!==title||t.file!==file||t.author!=='Scott Buckley'||t.license!=='CC BY 4.0')fail(`${scene} must play "${title}" by Scott Buckley from ${file} (has ${key}: ${t?.title}/${t?.file})`);
 if(t.source!==`https://www.scottbuckley.com.au/library/${SLUG[title]||file.slice(8,-4)}/`)fail(`${key}.source must be the LICENSES.md page, has ${t.source}`);
 if(!t.scenes.includes(scene))fail(`${key}.scenes must list ${scene}`);
 const bytes=fs.readFileSync(path.join(audio,file)),hash=createHash('sha256').update(bytes).digest('hex');
 if(!hash.startsWith(sha)||hash!==t.sha256||hash!==t.sourceSha256||bytes.length!==t.bytes)fail(`${file} is not the original download (sha256 ${hash.slice(0,16)}, ${bytes.length} bytes)`);
 if(bytes.length>=25*1024*1024)fail(`${file} is over the 25 MiB Pages limit`);
 if(!(Number.isFinite(t.gainDb)&&t.gainDb>=-12&&t.gainDb<=7))fail(`${key} needs a gainDb in [-12, 7]`);
 if(!(t.seconds>=40&&t.seconds<=480))fail(`${key} seconds out of the player's range`);
 if(!t.attribution?.startsWith(`"${title}" by Scott Buckley`)||!t.attribution.includes('https://creativecommons.org/licenses/by/4.0/'))fail(`${key} attribution text missing`);
 const html=t.attribution.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;');
 if(!credits.includes(html)||!credits.includes(`href="${t.source}"`)||!credits.includes(`src="${file}"`))fail(`music-credits.html must credit ${title} and offer ${file}`);
}
for(const [key,t] of Object.entries(manifest.tracks)){
 const used=Object.entries(manifest.scenes).filter(([,k])=>k===key).map(([s])=>s).sort();
 if(JSON.stringify(used)!==JSON.stringify([...t.scenes].sort()))fail(`${key}.scenes ${JSON.stringify(t.scenes)} != scenes map ${JSON.stringify(used)}`);
}
if(!/premiumGain\.set\(id,Number\.isFinite\(e\.gainDb\)/.test(player)||!/const level=premiumGain\.get\(id\)\?\?1/.test(player))fail('the player must apply gainDb to the music gain');
if(!main.includes("'音乐：Scott Buckley（scottbuckley.com.au）与 Kevin MacLeod（incompetech.com）的录音，CC BY 4.0。'")||!main.includes("'Music: recordings by Scott Buckley (scottbuckley.com.au) and Kevin MacLeod (incompetech.com), CC BY 4.0.'"))fail('the menu credits must name Scott Buckley in zh and en');
console.log(`VIP Starbell music passed: ${Object.keys(PICKS).length} picked scenes play original Scott Buckley MP3s (sha256 pinned, gainDb level), ${Object.keys(KEPT).length} kept scenes unchanged, credits in menu (zh/en) and soundtrack page.`);
