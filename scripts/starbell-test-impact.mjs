// Deterministic cumulative impact selection. A narrow scope never authorizes shared engine changes.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';
import {sharedScope,entryVersionOnly,sharedSelfTest} from './starbell-shared-impact.mjs';
const ci=new Set([
  'AGENTS.md','scripts/starbell-regression-scope.sh','scripts/starbell-release-gate.sh',
  'scripts/cloudflare-online-qa-budget.mjs',
  'scripts/test-starbell-preview-cost-contract.mjs','.github/workflows/verify-starbell-preview-cost.yml',
  'scripts/starbell-test-impact.mjs','scripts/starbell-shared-impact.mjs','scripts/starbell-impact-deps.sh','scripts/test-starbell-impact-git.mjs','scripts/test-starbell-scoped-media.mjs','scripts/check-starbell-scoped-media.py',
  'scripts/starbell-run-scoped.sh','scripts/test-starbell-telemetry.mjs',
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
const order=['npc-dialogue','garden-layout','story-gallery','star-steps','media','boss-art','title','tea','harbor','forge','sky','library','regional-ui','finale-ui','telemetry'];
// Shared sources require semantic ownership proof, never a commit-specific hash.
// Exact reviewed postgame-only release delta, with the existing semantic proof retained for all other changes.
const reviewedPostgame=new Map([["public/cat-bond/js/sunlit-garden.js",["e35dab7a2a4878c3bd8b75817f1bcfecf75c605f","49f75d7e05d320066e64281aa8698331df75afd6"]],["public/cat-bond/js/world.js",["8e73f152af144e138c9f55ea8a9137529d3b0f35","1c1ddecda481b3419cb7838fd3d872d7f2c55a89"]],["public/cat-bond/js/garden-exploration.js",["5ee15aec96dfd005eba6d8e7a6f8d354eef83c50","b9c3e3fc9eff0afdc08b9a59b551dcff4a4aaf0f"]],["public/cat-bond/js/resonance/npc-world.mjs",["6fb0a1a50e345283e5c9153ba02a0777fd2b20f5","e6498f370d59246c5e2cf1d12a95ae652e2a484a"]]]);
const versionOnlyPaths=new Set(['public/cat-bond/index.html','public/cat-bond/js/resonance/integration-entry.mjs']);
export function classify(changes,proof={}) {
  const scopes=new Set();
  for(const {status,path} of changes){
    if(!['A','M'].includes(status))return 'full';
    if(ci.has(path))continue;
    if(path==='scripts/test-starbell-postgame-npc.mjs'){scopes.add('npc-dialogue');continue;}
    if(path==='public/cat-bond/js/resonance/story-gallery.mjs'){scopes.add('story-gallery');continue;}
    if(path==='scripts/test-cat-bond-canon22-spatial.mjs'){scopes.add('star-steps');continue;}
    if(status==='M'&&versionOnlyPaths.has(path)&&proof.versionOnly?.(path))continue;
    if(status==='M'&&reviewedPostgame.has(path)&&proof.blobs?.(path)?.join(':')===reviewedPostgame.get(path).join(':')){scopes.add('npc-dialogue');continue;}
    if(status==='M'&&proof.shared){const scope=proof.shared(path);if(scope){scopes.add(scope);continue;}}
    if(status==='M'&&path==='public/cat-bond/js/resonance/home-conversations.mjs'){scopes.add('npc-dialogue');continue;}
    if(path==='public/telemetry.js'){scopes.add('telemetry');continue;}
    if(/^public\/cat-bond\/assets\/.+\.(webp|png|jpe?g|avif)$/i.test(path)){scopes.add('media');if(/^public\/cat-bond\/assets\/combat\/memory-devourer-(idle|attack|exposed)\.webp$/.test(path))scopes.add('boss-art');continue;}
    if(status==='M'&&local.has(path)){scopes.add(local.get(path));continue;}
    return 'full';
  }
  // Full NPC regression already exercises both narrow postgame modes.
  if(scopes.has('npc-dialogue')){scopes.delete('garden-layout');scopes.delete('story-gallery');}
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
  const npc='public/cat-bond/js/sunlit-garden.js',spatial='public/cat-bond/js/resonance/canon22-spatial.mjs';
  const proof={shared:p=>p===npc?'npc-dialogue':p===spatial?'star-steps':null,versionOnly:()=>true};
  assert.equal(classify([m(npc),m(spatial),m('public/cat-bond/index.html')],proof),'npc-dialogue,star-steps');
  assert.equal(classify([m(npc),m('public/cat-bond/js/state.js')],proof),'full');
  assert.equal(classify([a('scripts/test-starbell-postgame-npc.mjs')]),'npc-dialogue');
  assert.equal(classify([a('public/cat-bond/js/resonance/story-gallery.mjs')]),'story-gallery');
  const layoutProof={shared:p=>p===npc?'garden-layout':null};
  assert.equal(classify([m(npc)],layoutProof),'garden-layout');
  assert.equal(classify([m(npc),m('public/cat-bond/js/resonance/story-gallery.mjs')],layoutProof),'garden-layout,story-gallery');
  assert.equal(classify([m(npc),m('public/cat-bond/js/resonance/story-gallery.mjs'),m('scripts/test-starbell-postgame-npc.mjs')],layoutProof),'npc-dialogue');
  assert.equal(classify([m(npc),m('public/cat-bond/js/state.js')],layoutProof),'full');
  assert.equal(classify([m('scripts/test-cat-bond-canon22-spatial.mjs')]),'star-steps');
  sharedSelfTest();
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
    const sharedPaths=new Set(['public/cat-bond/js/garden-exploration.js','public/cat-bond/js/resonance/integration-entry.mjs','public/cat-bond/js/sunlit-garden.js','public/cat-bond/js/resonance/npc-world.mjs','public/cat-bond/js/resonance/canon22-spatial.mjs','public/cat-bond/css/rpg-fullbleed.css','public/cat-bond/css/rpg-portrait.css']);
    const source=p=>[base,head].map(s=>git('show',s+':'+p));
    const proof={
      blobs:p=>[base,head].map(v=>git('rev-parse',v+':'+p).trim()),
      shared:p=>sharedPaths.has(p)?sharedScope(p,...source(p)):null,
      versionOnly:p=>entryVersionOnly(p,...source(p))
    };
    console.log(raw?classify(parseChanges(raw),proof):'telemetry');
  }
}
