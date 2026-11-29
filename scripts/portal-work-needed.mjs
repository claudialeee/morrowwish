import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import {publishedGames} from './discovery.mjs';
const catalogOnly=process.argv.includes('--catalog-only'),games=publishedGames();
const ledger=JSON.parse(fs.readFileSync('promotion/ledger.json','utf8'));
const verified=new Set(ledger.games.filter(g=>g.channels?.itch?.status==='published'&&g.channels.itch.publicUrl).map(g=>g.slug));
const emit=needed=>{console.log('Portal work needed: '+needed);if(process.env.GITHUB_OUTPUT)fs.appendFileSync(process.env.GITHUB_OUTPUT,'needed='+needed+'\n');};
if(!catalogOnly&&!games.some(g=>!verified.has(g.slug))){emit(false);process.exit(0);}
const run=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim();
const response=await fetch('https://morrowwish.pages.dev/release-version.json',{signal:AbortSignal.timeout(15000),cache:'no-store'});
if(!response.ok)throw Error('Cannot prove public catalog release');
const {sha}=await response.json();
if(!/^[a-f0-9]{40}$/.test(sha))throw Error('Invalid live catalog SHA');
run('fetch','--no-tags','--depth=1','origin',sha);
if(run('show',sha+':public/index.html')!==fs.readFileSync('public/index.html','utf8').trim()){console.log('Catalog is not yet live; defer portal work');emit(false);process.exit(0);}
emit(true);
