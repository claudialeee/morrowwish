import assert from 'node:assert/strict';
import {selectTarget,dashboardPush,sitePresentationPush} from './release-scope-policy.mjs';
const dashboard='public/studio-insights/index.html';
import {homepageGameSlugs} from './game-catalog.mjs';
const games=[...homepageGameSlugs(),'starbell'];
assert.equal(selectTarget('auto','push',[dashboard]),'dashboard');
assert.equal(selectTarget('auto','push',[dashboard,'AGENTS.md','scripts/test-dashboard-history-browser.mjs','.github/workflows/deploy-cloudflare.yml']),'dashboard');
assert.equal(selectTarget('auto','push',['src/bluesky-native.js','promotion/social-metrics-snapshot.json']),'dashboard');
for(const game of games){
 assert.equal(selectTarget('auto','push',[dashboard,'public/'+game+'/index.html']),'auto',game);
 assert.equal(selectTarget('auto','push',['public/'+game+'/index.html']),'auto',game);
}
for(const path of ['public/index.html','public/studio-audio.js','public/game-settings.js','src/worker.js','scripts/build-pages.mjs','scripts/starbell-production-pin.json','package-lock.json','cloudflare-pages/wrangler.jsonc'])
 assert.equal(dashboardPush([dashboard,path]),false,path);
assert.equal(selectTarget('auto','push',[dashboard],true),'auto');
assert.equal(selectTarget('auto','workflow_dispatch',[dashboard]),'auto');
assert.equal(selectTarget('cat-bond','push',[dashboard]),'cat-bond');
assert.equal(dashboardPush(['AGENTS.md','scripts/test-dashboard-history-browser.mjs']),false);
console.log('Release scope policy: dashboard-only, mixed runtime, all active game routes and explicit targets passed.');

assert.equal(sitePresentationPush(['public/index.html','scripts/test-dashboard-history-browser.mjs'],['public/index.html',dashboard]),true);
assert.equal(sitePresentationPush([dashboard],['public/index.html',dashboard]),true);
assert.equal(sitePresentationPush(['public/index.html','public/cat-bond/js/battle.js'],['public/index.html']),false);
assert.equal(sitePresentationPush(['public/index.html'],['public/index.html','public/studio-audio.js']),false);
assert.equal(sitePresentationPush(['public/index.html'],['public/index.html','src/worker.js']),false);
assert.equal(sitePresentationPush(['scripts/test-dashboard-history-browser.mjs'],['public/index.html']),false);
assert.equal(sitePresentationPush(['public/index.html'],[]),false);

assert.equal(sitePresentationPush([dashboard],[dashboard]),false,'Pure dashboard retains specialized dashboard scope');
