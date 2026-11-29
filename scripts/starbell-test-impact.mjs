// Deterministic cumulative impact selection. A narrow scope never authorizes shared engine changes.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';
const ci=new Set([
  'AGENTS.md','scripts/starbell-regression-scope.sh','scripts/starbell-release-gate.sh',
  'scripts/cloudflare-online-qa-budget.mjs',
  'scripts/test-starbell-preview-cost-contract.mjs','.github/workflows/verify-starbell-preview-cost.yml',
  'scripts/starbell-test-impact.mjs','scripts/test-starbell-scoped-media.mjs','scripts/check-starbell-scoped-media.py',
  'scripts/starbell-run-scoped.sh','scripts/test-starbell-telemetry.mjs','scripts/test-starbell-postgame-npc.mjs',
  'scripts/test-starbell-official-path.mjs','scripts/test-starbell-official-path-browser.mjs',
  ...['cat-bond-canon22-fresh','cat-bond-canon22-checkpoint','cat-bond-canon22-browser','starbell-canon22-playtest','starbell-locale-purity','starbell-canon3-acceptance','cat-bond-preview'].map(n=>'.github/workflows/'+n+'.yml')
]);
const local=new Map(Object.entries({
  'public/cat-bond/js/resonance/harbor-presentation.mjs':'harbor',
  'public/cat-bond/js/resonance/forge-presentation.mjs':'forge',
  'public/cat-bond/js/resonance/sky-lookout.mjs':'tea',
  'public/cat-bond/js/resonance/portrait-chase.mjs':'harbor',
  'public/cat-bond/js/resonance/sky-flight.mjs':'sky',
  'public/cat-bond/js/resonance/canon22-glide.mjs':'sky',
  'public/cat-bond/js/resonance/library-mechanisms.mjs':'library',
  'public/cat-bond/js/resonance/canon22-mirror.mjs':'library',
  'public/cat-bond/css/rpg-title.css':'title',
  'public/cat-bond/css/rpg-sunlit-title.css':'title',
  'public/cat-bond/css/finale-combat.css':'finale-ui',
  'public/cat-bond/css/regional-combat.css':'regional-ui',
  'public/cat-bond/css/forge-combat.css':'regional-ui'
}));
const order=['npc-dialogue','star-steps','media','boss-art','title','tea','harbor','forge','sky','library','regional-ui','finale-ui','telemetry'];
// Shared files are not blanket-allowlisted. These are the independently
// reviewed before/after blobs of the marker-only patch; unrelated edits fail
// closed. Version-only imports/HTML can be recognized for every future patch.
const npcPatch = new Map(Object.entries({
 'public/cat-bond/css/rpg-fullbleed.css':['f7b6ecfdaffb222fa07e39c15a173a25f6288a1e','f7644ab700d7af10071ad56c2239de0e462ed38e'],
 'public/cat-bond/css/rpg-portrait.css':['c375afbb95b9b4c7bc03b9e3d618db73a73d0ac4','8a3a7d707f153a028f189480bc08aa1ddf5a8d44'],
 'public/cat-bond/js/sunlit-garden.js':['8cc19395ee61351a8c37606f0316b133230ecdc0','967b38ac595898f76678f43fa0438030eff3f940'],
 'public/cat-bond/js/resonance/npc-world.mjs':['6fb0a1a50e345283e5c9153ba02a0777fd2b20f5','8e5235ea67e825260a991238a0527c8d480cfa6d']
}));
const versionOnlyPaths=new Set(['public/cat-bond/index.html','public/cat-bond/js/resonance/integration-entry.mjs']);
const stripVersions=s=>s.replace(/([?&]v=)[a-zA-Z0-9_.-]+/g,'$1VERSION');
export function classify(changes,proof={}) {
  const scopes=new Set();
  for(const {status,path} of changes){
    if(!['A','M'].includes(status))return 'full';
    if(ci.has(path))continue;
    if(status==='M'&&versionOnlyPaths.has(path)&&proof.versionOnly?.(path))continue;
    if(status==='M'&&npcPatch.has(path)&&proof.blobs?.(path)?.join(':')===npcPatch.get(path).join(':')){scopes.add('npc-dialogue');continue;}
    if(status==='M'&&path==='public/cat-bond/js/resonance/canon22-spatial.mjs'&&proof.blobs?.(path)?.join(':')==='7d9ff07522daeaaf5771c2aea8210cc769bb7b34:e782881a97d2215f27d847f51da0ab728be50b6c'){scopes.add('star-steps');continue;}
    if(status==='M'&&path==='public/cat-bond/js/resonance/home-conversations.mjs'){scopes.add('npc-dialogue');continue;}
    if(path==='public/telemetry.js'){scopes.add('telemetry');continue;}
    if(/^public\/cat-bond\/assets\/.+\.(webp|png|jpe?g|avif)$/i.test(path)){scopes.add('media');if(/^public\/cat-bond\/assets\/combat\/memory-devourer-(idle|attack|exposed)\.webp$/.test(path))scopes.add('boss-art');continue;}
    if(status==='M'&&local.has(path)){scopes.add(local.get(path));continue;}
    return 'full';
  }
  // Avoid a large accumulated scoped matrix; one full run refreshes the baseline.
  if([...scopes].filter(x=>!['media','telemetry','boss-art'].includes(x)).length>2)return 'full';
  return !scopes.size||(scopes.size===1&&scopes.has('telemetry'))?'telemetry':order.filter(x=>scopes.has(x)).join(',');
}
export function parseChanges(raw){
  const parts=raw.split('\0');if(parts.pop()!=='')throw Error('Incomplete git diff');
  assert.equal(parts.length%2,0);
  return Array.from({length:parts.length/2},(_,i)=>({status:parts[i*2],path:parts[i*2+1]}));
}
function selfTest(){
  const m=path=>({status:'M',path}), a=path=>({status:'A',path});
  const art='public/cat-bond/assets/combat/example.webp', title='public/cat-bond/css/rpg-title.css';
  assert.equal(classify([]),'telemetry');
  assert.equal(classify([m('public/telemetry.js')]),'telemetry');
  assert.equal(classify([m(art),a('public/cat-bond/assets/story-art/new.jpg')]),'media');
  assert.equal(classify([m(art),m(title),m('public/telemetry.js')]),'media,title,telemetry');
  assert.equal(classify([m('public/cat-bond/js/resonance/harbor-presentation.mjs'),m('public/cat-bond/js/resonance/forge-presentation.mjs')]),'harbor,forge');
  assert.equal(classify([m(art),m('public/cat-bond/js/resonance/engine.mjs')]),'full');
  assert.equal(classify([m('public/cat-bond/css/rpg-portrait.css')]),'full');
  const review={blobs:p=>npcPatch.get(p),versionOnly:()=>true};
  const npcChanges=[...npcPatch.keys(),...versionOnlyPaths].map(m);
  assert.equal(classify(npcChanges,review),'npc-dialogue');
  const spatial='public/cat-bond/js/resonance/canon22-spatial.mjs';
  const mixed={...review,blobs:p=>p===spatial?['7d9ff07522daeaaf5771c2aea8210cc769bb7b34','e782881a97d2215f27d847f51da0ab728be50b6c']:npcPatch.get(p)};
  assert.equal(classify([...npcChanges,m(spatial)],mixed),'npc-dialogue,star-steps');
  assert.equal(classify([m(spatial)]),'full');
  assert.equal(classify(npcChanges,{...review,blobs:()=>['unknown','unknown']}),'full');
  assert.equal(classify([...npcChanges,m('public/cat-bond/js/state.js')],review),'full');
  assert.equal(classify(npcChanges,{...review,versionOnly:()=>false}),'full');
  assert.equal(classify([m('public/cat-bond/js/resonance/home-conversations.mjs')]),'npc-dialogue');
  assert.equal(classify([m('public/cat-bond/js/state.js')]),'full');
  assert.equal(classify([m('public/cat-bond/js/resonance/regional-combat.mjs')]),'full');
  assert.equal(classify([{status:'D',path:art}]),'full');
  assert.equal(classify([a(title)]),'full');
  assert.equal(classify([m('package-lock.json')]),'full');
  assert.equal(classify([m('public/cat-bond/assets/combat/memory-devourer-idle.webp')]),'media,boss-art');
  assert.equal(classify([m('public/cat-bond/js/resonance/canon22-glide.mjs')]),'sky');
  assert.equal(classify([m('public/cat-bond/js/resonance/canon22-mirror.mjs')]),'library');
  assert.equal(classify([m('scripts/starbell-test-impact.mjs')]),'telemetry');
  assert.deepEqual(parseChanges('M\0'+art+'\0A\0'+title+'\0'),[m(art),a(title)]);
  assert.throws(()=>parseChanges('M\0'));
}
if(import.meta.url===pathToFileURL(process.argv[1]).href){
  selfTest();
  if(process.argv.includes('--self-test'))console.log('Starbell impact selector: all cases passed');
  else {
    const [base,head]=process.argv.slice(2);
    assert.match(base,/^[a-f0-9]{40}$/);assert.match(head,/^[a-f0-9]{40}$/);
    const raw=execFileSync('git',['diff','--no-renames','--name-status','-z',base,head],{encoding:'utf8'});
    const git=(...args)=>execFileSync('git',args,{encoding:'utf8'});
    const proof={
      blobs:p=>[base,head].map(s=>git('rev-parse',s+':'+p).trim()),
      versionOnly:p=>stripVersions(git('show',base+':'+p))===stripVersions(git('show',head+':'+p))
    };
    console.log(raw?classify(parseChanges(raw),proof):'telemetry');
  }
}
