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
// The VIP Starbell copy and its stager are private-route changes, not public game or dashboard changes.
s=prScope(['scripts/stage-starbell-vip.mjs','src/vip-starbell/game/js/resonance/regional-combat.mjs','src/vip-starbell/media.json']);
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
// A VIP game copy edit never pulls public game QA into scope.
const vipCopy=prScope(['src/vip-games/cat-bond/js/battle.js']);
assert.ok(!vipCopy.full&&vipCopy.cat==='none'&&vipCopy.paw==='none'&&!vipCopy.mini.length,'a VIP copy edit never widens public game QA');
// VIP game copies, the VIP Starbell copy, the case collection and the VIP gate are private routes that the analytics
// handler never imports (src/analytics.js imports only its checkpoint, social and native modules): they never select the
// dashboard or analytics suites, alone or beside docs. A dashboard, analytics or worker path still selects them.
for(const paths of [['src/vip-games/cat-bond/js/battle.js'],['src/vip-games/pocket-aquarium/game.js','src/vip-games/tiny-town/css/style.css'],['src/vip-games/flip-dash/game.js','README.md','docs/x.md'],['src/vip-starbell/game/js/rpg-audio.js','MUSIC_LICENSES.md'],['src/casefiles-payload-15.js','src/casefiles-access.js','docs/casefiles12/c22/c22.json'],['src/vip-access.js','README.md']]){
 const v=prScope(paths);assert.equal(v.dashboard,false,paths.join(' '));assert.equal(v.analytics,false,paths.join(' '));
}
for(const [paths,analytics] of [[['public/studio-insights/index.html'],false],[['src/analytics.js'],true],[['src/vip-games/cat-bond/js/battle.js','src/analytics.js'],true],[['src/worker.js','README.md'],true],[['src/social-native.js','src/vip-games/tiny-town/game.js'],true],[['src/new-module.js'],true]]){
 const v=prScope(paths);assert.equal(v.dashboard,true,paths.join(' '));assert.equal(v.analytics,analytics,paths.join(' '));
}
console.log('PR scope: VIP, Starbell, casefiles and VIP-gate paths skip the dashboard/analytics suites; dashboard, analytics and worker paths keep them.');
// Always-on: VIP copies stay self-contained and isolated from public on every PR (no dependencies needed).
await import('./test-vip-isolation.mjs');
// Casefiles browser QA narrows to changed twelve-case payloads only; shared files, art, renames and legacy payloads replay all.
const {casefilesCases}=await import('./casefiles-pr-cases.mjs');
const files={'src/casefiles-payload-15.js':{head:'export const CASEFILES12_PAYLOAD_C22 = 1',base:'export const CASEFILES12_PAYLOAD_C22 = 0'},'src/casefiles-payload-26.js':{head:'export const CASEFILES12_PAYLOAD_C25 = 1',base:''},'src/casefiles-payload-16.js':{head:'export const CASEFILES12_PAYLOAD_C05 = 1',base:'export const CASEFILES12_PAYLOAD_C13 = 1'},'src/casefiles-payload-03.js':{head:'export default 1',base:'export default 0'}};
const read=(side,p)=>files[p]?.[side]||'';
assert.deepEqual(casefilesCases(['src/casefiles-payload-15.js','docs/casefiles12/c22/c22.json'],read),['c22']);
assert.deepEqual(casefilesCases(['src/casefiles-payload-15.js','src/casefiles-payload-26.js'],read),['c22','c25']);
for(const extra of ['src/casefiles-views.js','scripts/test-casefiles-image-width.mjs','public/art/casefiles/c13.webp','scripts/casefiles-steady-check.mjs','src/casefiles-payload-16.js','src/casefiles-payload-03.js'])assert.deepEqual(casefilesCases(['src/casefiles-payload-15.js',extra],read),[],extra+' replays every case');
assert.deepEqual(casefilesCases(['README.md'],read),[]);
console.log('Casefiles browser QA case narrowing passed.');
