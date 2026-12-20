import assert from 'node:assert/strict';
import {prScope} from './pr-merge-scope.mjs';
let s=prScope(['README.md']);assert.equal(s.cat,'none');assert.equal(s.home,false);assert.equal(s.policy,false);
s=prScope(['public/index.html']);assert.equal(s.home,true);assert.equal(s.cat,'none');assert.equal(s.dashboard,false);
s=prScope(['public/studio-insights/index.html']);assert.equal(s.dashboard,true);assert.equal(s.home,false);assert.equal(s.cat,'none');
s=prScope(['public/cat-bond/js/battle.js']);assert.equal(s.cat,'full');assert.equal(s.paw,'none');assert.equal(s.dashboard,false);
s=prScope(['public/cat-bond/css/style.css']);assert.equal(s.cat,'layout');
s=prScope(['public/pawsibly-innocent/game.js','public/flip-dash/index.html']);assert.equal(s.paw,'full');assert.deepEqual(s.mini,['flip-dash']);assert.equal(s.cat,'none');
s=prScope(['public/studio-audio.js']);assert.equal(s.full,true);assert.equal(s.cat,'full');assert.equal(s.paw,'full');assert.equal(s.mini.length,5);
s=prScope(['scripts/test-release-scope-policy.mjs']);assert.equal(s.policy,true);assert.equal(s.cat,'none');
console.log('PR scope: independent game/site/dashboard/docs and shared runtime scenarios passed.');
// VIP-only changes protect the separate /vip namespace; unrelated game suites stay skipped.
s=prScope(['.github/workflows/test-release-contracts.yml','docs/xhs-vip-access.md','package.json','public/vip/index.html','scripts/build-pages.mjs','scripts/test-vip-access.mjs','src/vip-access.js','src/worker.js']);
assert.equal(s.full,false);assert.equal(s.cat,'none');assert.equal(s.paw,'none');assert.deepEqual(s.mini,[]);assert.equal(s.home,false);assert.equal(s.dashboard,false);assert.equal(s.policy,false);


const {catBondQA}=await import('./cat-bond-qa-scope.mjs');
const changed=['public/cat-bond/js/ui.js','public/cat-bond/js/worldmap.js','public/cat-bond/js/real-kittens.js','public/cat-bond/assets/watercolor-cats-v2.webp'];
const qa=catBondQA(changed.flatMap(p=>['M',p]),()=>{throw Error('Unexpected content read')});
s=prScope(changed,qa);assert.equal(s.cat,'targeted');assert.equal(s.paw,'none');
s=prScope(['scripts/cat-bond-qa-scope.mjs']);assert.equal(s.cat,'none');assert.equal(s.policy,true);
s=prScope(['public/studio-audio.js',...changed],qa);assert.equal(s.full,true);assert.equal(s.cat,'full');

const casefilesScope=prScope(['src/worker.js','src/casefiles-access.js','src/casefiles-content.js','scripts/test-casefiles-access.mjs','scripts/build-pages.mjs','package.json','.github/workflows/test-release-contracts.yml','.github/workflows/deploy-cloudflare.yml','scripts/pr-merge-scope.mjs','scripts/test-pr-merge-scope.mjs']);
assert.equal(casefilesScope.full,false,'casefiles-only launch uses targeted route tests');
assert.equal(prScope(['src/casefiles-access.js','public/game-settings.js']).full,true,'shared public runtime continues to require broad regression');
const bundled=prScope(['src/worker.js','src/casefiles-views.js','src/casefiles-payload-14.js','scripts/build-pages.mjs']);
assert.equal(bundled.full,false,'worker-only case payloads follow the protected route gate');
const mixedCatalog=['src/worker.js','src/casefiles-views.js','src/casefiles-payload-14.js','scripts/build-pages.mjs','scripts/browser-test-pawsibly.mjs','scripts/mobile-playtest.mjs','public/flip-dash/index.html','public/parcel-panic/index.html'];
s=prScope(mixedCatalog);assert.equal(s.full,false);assert.equal(s.policy,true);assert.equal(s.paw,'full');assert.deepEqual(s.mini,['flip-dash','parcel-panic']);
assert.equal(prScope([...mixedCatalog,'public/audio-dock.js']).full,true,'a shared audio runtime edit always requires broad QA');

for(let i=1;i<=24;i++){
 const plate='public/art/casefiles/c'+String(i).padStart(2,'0')+'.webp';
 for(const paths of [[plate],[plate,'src/casefiles-views.js','.github/workflows/deploy-cloudflare.yml','.github/workflows/test-release-contracts.yml','scripts/pr-merge-scope.mjs','scripts/test-pr-merge-scope.mjs']]){
  const scope=prScope(paths);
  assert.equal(scope.full,false,plate);
  assert.equal(scope.home,false,plate);
  assert.equal(scope.cat,'none',plate);
  assert.equal(scope.paw,'none',plate);
 }
}
for(const p of ['public/art/casefiles/c00.webp','public/art/casefiles/c25.webp','public/art/casefiles/c1.webp','public/art/casefiles/c13.png','public/art/casefiles/c13.webp.js','public/art/casefiles/sub/c13.webp','public/art/casefiles/c13.WEBP','public/art/other/c13.webp']){
 assert.equal(prScope([p,'src/casefiles-views.js']).full,true,p);
}
console.log('Exact 24 casebook cover slots remain on the protected-route PR gate.');
const vipCopy=prScope(['src/vip-games/cat-bond/js/battle.js']);
assert.ok(!vipCopy.full&&!vipCopy.dashboard&&vipCopy.cat==='none'&&!vipCopy.mini.length,'a VIP copy edit never widens public game QA');
const vipIsolationPr=prScope(['scripts/build-pages.mjs','src/vip-access.js','scripts/seed-vip-game.mjs','scripts/stage-vip-games.mjs','scripts/vip-isolated/cat-bond','src/vip-games/cat-bond/index.html','docs/vip-isolation/ISOLATION-PATTERN.md']);
assert.ok(!vipIsolationPr.full&&!vipIsolationPr.home&&vipIsolationPr.cat==='none'&&!vipIsolationPr.mini.length,'a VIP isolation release is a protected-route release');
const vipWithPublic=prScope(['scripts/stage-vip-games.mjs','public/tiny-town/game-v4.js']);
assert.ok(vipWithPublic.full||vipWithPublic.mini.includes('tiny-town'),'a public edit inside a VIP isolation PR still runs its game QA');
// Always-on: VIP copies stay self-contained and isolated from public on every PR (no dependencies needed).
await import('./test-vip-isolation.mjs');
