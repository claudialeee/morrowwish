import assert from 'node:assert/strict';
import fs from 'node:fs';
const read=n=>fs.readFileSync(n,'utf8');
const d=read('.github/workflows/deploy-cloudflare.yml'),triggers=d.split('  workflow_dispatch:')[0];
assert.ok(triggers.includes("'public/**'")&&triggers.includes("'src/**'"));
assert.ok(triggers.includes("'scripts/starbell-production-pin.json'"));
assert.ok(!/scripts\/(?:test-|check-|scoped-game-release)/.test(triggers));
assert.ok(!triggers.includes('.github/workflows/deploy-cloudflare.yml'));
assert.ok(d.includes("cancel-in-progress: ${{ github.event_name == 'push' }}"));
assert.ok(d.includes("needs.plan.outputs.cat_media == 'true'")&&d.includes("needs.plan.outputs.paw_scope == 'media'"));
assert.ok(d.includes("(needs.plan.outputs.analytics == 'true' && steps.scope.outputs.scope != 'starbell') || inputs.full_live_d1_probe == true"));
assert.ok(d.indexOf('Refuse superseded site before setup')<d.indexOf('Install dependencies'));
for(const n of ['auto-publish-portals','portal-release-queue']){
 const s=read('.github/workflows/'+n+'.yml');
 assert.ok(!s.includes('  workflow_run:')&&s.includes('  schedule:')&&s.includes('  workflow_dispatch:'));
}
assert.ok(read('.github/workflows/auto-publish-portals.yml').includes("steps.pending.outputs.needed == 'true'"));
assert.ok(read('.github/workflows/portal-release-queue.yml').includes("item.body===body"));
// A simultaneous dashboard and Starbell route change needs only site QA, not every game.
const combined=d.split('\n').find(l=>l.includes('if [ "$scope" != starbell ]')&&l.includes('grep -Ev'));
assert.ok(combined,'Missing mixed site/Starbell scope');
const pattern=combined.match(/grep -Ev '([^']+)'/)[1];
const sitePattern=new RegExp(pattern);
for(const path of ['public/studio-insights/index.html','src/worker.js','scripts/build-pages.mjs','scripts/stage-starbell-production.mjs','scripts/starbell-production-pin.json'])assert.ok(sitePattern.test(path),path);
for(const path of ['public/flip-dash/game.js','public/audio/sound.ogg','scripts/fetch-cat-music.sh'])assert.ok(!sitePattern.test(path),path);
console.log('PASS: studio release cost contract; no production traffic.');

assert.ok(d.includes('run: node scripts/cloudflare-online-qa-budget.mjs'));
assert.ok(d.includes('Restore immutable generated Starbell bundle'));
assert.ok(d.includes('MW_STARBELL_STAGE_CACHE:'));

assert.ok(d.includes('git diff --no-renames --name-only "$base" "$GITHUB_SHA"'));
assert.ok(d.includes('> /tmp/mw-release-paths-all; then'));
assert.ok(!d.includes('git merge-base --is-ancestor "$base" "$GITHUB_SHA"'));

// Runtime pushes have one owner; diagnostics still run when their fixtures change.
for (const n of ['cat-bond-core-regression','cat-bond-all-skills','cat-bond-combat-skills','cat-bond-gold','cat-bond-cinematic-visual-qa','tiktok-native-analytics-check']) {
 const trigger=read('.github/workflows/'+n+'.yml').split('  workflow_dispatch:')[0];
 assert.ok(!/^      - '(?:public|src|promotion)\//m.test(trigger),n+' duplicates release QA');
}
for(const test of ['check-cat-bond-invariants','check-cat-bond-ai','test-promotion-metrics']) assert.ok(d.includes('scripts/'+test+'.mjs'),test);

// Dashboard-only edits cannot enter whole-game source or browser regression.
assert.ok(d.includes('scope=dashboard'));
const dashLine=d.split('\n').find(l=>l.includes('grep -Ev')&&l.includes('promotion/social-metrics-snapshot'));
const dashPattern=new RegExp(dashLine.match(/grep -Ev '([^']+)'/)[1]);
for(const p of ['public/studio-insights/index.html','public/telemetry.js','src/analytics.js','src/social-native.js','promotion/social-metrics-snapshot.json']) assert.ok(dashPattern.test(p),p);
for(const p of ['public/cat-bond/js/ui.js','public/pawsibly-innocent/game.js','public/lang.js','scripts/build-pages.mjs','package-lock.json']) assert.ok(!dashPattern.test(p),p);
assert.ok(d.includes('if [[ "$RELEASE_QA_SCOPE" == full || "$RELEASE_QA_SCOPE" == mini ]]; then\n            npm run check'));
assert.ok(d.includes("if: steps.scope.outputs.scope == 'dashboard'"));
for(const n of ['cat-bond-status-hitfeel','cat-bond-ult-vfx','cat-bond-ward']){
 const trigger=read('.github/workflows/'+n+'.yml').split('  workflow_dispatch:')[0];
 assert.ok(!/^      - 'public\//m.test(trigger),n+' duplicates release QA');
}

// Pawsibly layout and game acceptance must not open five unrelated games.
const paw=read('scripts/browser-test-pawsibly.mjs');
assert.ok(paw.includes("process.env.PAWSIBLY_QA_MODE||'game'"));
assert.ok(paw.includes("if(mode==='shared-audio'||mode==='all')"));
assert.ok(paw.includes("if(mode!=='layout')"));
assert.ok(d.includes('export PAWSIBLY_QA_MODE=layout'));
assert.ok(d.includes('PAWSIBLY_QA_MODE=shared-audio node scripts/browser-test-pawsibly.mjs'));
assert.ok(read('scripts/scoped-game-release.mjs').includes("return 'layout'"));

// Standalone game edits run selected browser routes and compare exact deployed bytes.
assert.ok(d.includes('scope=mini'));
const miniLine=d.split('\n').find(l=>l.includes("grep -Ev '^public/(elsewhere"));
const miniPattern=new RegExp(miniLine.match(/grep -Ev '([^']+)'/)[1]);
for(const p of ['public/flip-dash/game.js','public/tiny-town/game-v4.js','public/pocket-aquarium/index.html'])assert.ok(miniPattern.test(p),p);
for(const p of ['public/cat-bond/js/ui.js','public/pawsibly-innocent/game.js','public/telemetry.js','public/studio-insights/index.html','public/audio/shared.ogg'])assert.ok(!miniPattern.test(p),p);
assert.ok(read('scripts/language-browser-smoke.mjs').includes('LANGUAGE_QA_SLUGS'));
assert.ok(d.includes('Verify changed standalone game bytes and public entries'));

// The only permitted byte difference is the exact Cloudflare HTML beacon.
const {equalPublishedAsset}=await import('./release-asset-integrity.mjs');
const html=Buffer.from('<html><body>current build<script src="/game.js"></script></body></html>\n');
const beacon="<!-- Cloudflare Pages Analytics --><script defer src='https://static.cloudflareinsights.com/beacon.min.js' data-cf-beacon='{\"token\": \""+'a'.repeat(32)+"\"}'></script><!-- Cloudflare Pages Analytics -->";
const edge=(s=html.toString(),b=beacon)=>Buffer.from(s.replace('</body>',b+'</body>'));
assert.ok(equalPublishedAsset(html,html,'index.html'));
assert.ok(equalPublishedAsset(html,edge(),'cat-bond/index.html'));
assert.ok(!equalPublishedAsset(html,edge(html.toString().replace('current','old')),'index.html'));
assert.ok(!equalPublishedAsset(html,edge(html.toString(),beacon+'<script>alert(1)</script>'),'index.html'));
assert.ok(!equalPublishedAsset(html,edge(html.toString(),beacon+beacon),'index.html'));
assert.ok(!equalPublishedAsset(html,edge(html.toString(),beacon.replace('static.cloudflareinsights.com','evil.example')),'index.html'));
assert.ok(!equalPublishedAsset(html,edge(),'game.js'));
assert.ok(!equalPublishedAsset(html,Buffer.from(html.toString().replace('<body>','<body>'+beacon)),'index.html'));
assert.ok(d.includes('node scripts/release-asset-integrity.mjs "cloudflare-pages/public/$route"'));
assert.ok(d.includes('equalPublishedAsset(expected,Buffer.from(await r.arrayBuffer()),rel)'));
assert.ok(read('scripts/scoped-game-release.mjs').includes('equalPublishedAsset(fs.readFileSync(file),fs.readFileSync(tmp),rel)'));
console.log('PASS: exact HTML edge injection, stale/malicious content rejected, binary integrity unchanged.');

// Dashboard routing is behavior-based, not a required commit-message prefix.
const {selectTarget}=await import('./release-scope-policy.mjs');
assert.equal(selectTarget('auto','push',['public/studio-insights/index.html']),'dashboard');
assert.equal(selectTarget('auto','push',['public/studio-insights/index.html','public/cat-bond/js/ui.js']),'auto');
assert.equal(selectTarget('auto','push',['public/studio-insights/index.html','public/audio/shared.ogg']),'auto');
assert.ok(!d.includes("startsWith(github.event.head_commit.message, 'dashboard:')"));
assert.ok(d.includes('run: node scripts/test-release-scope-policy.mjs'));
assert.ok(read('scripts/scoped-game-release.mjs').includes('selectTarget(requested,process.env.GITHUB_EVENT_NAME,pushPaths'));
assert.ok(d.includes("needs.plan.outputs.dashboard_only"));
assert.ok(d.includes("Verify exact Starbell acceptance without replaying the game"));
// Combined website + game releases must also wait for exact acceptance.
// No scope filter may bypass this gate on the production deploy job.
const acceptance=d.slice(d.indexOf('      - name: Verify exact Starbell acceptance without replaying the game'),d.indexOf('      - name: Select release QA scope'));
assert.ok(acceptance.includes('gh api "repos/$GITHUB_REPOSITORY/actions/runs/$id"'));
assert.ok(!/^\s*if:/m.test(acceptance),'The release pin gate must run for every production deploy');
assert.ok(acceptance.includes('.head_sha==$sha and .status=="completed" and .conclusion=="success"'));
assert.ok(acceptance.includes('refusing production publication'));
assert.ok(d.indexOf('Verify exact Starbell acceptance without replaying the game')<d.indexOf('Deploy existing Cloudflare Pages production project'));
assert.ok(d.includes('.path==".github/workflows/starbell-canon3-acceptance.yml"'));
assert.ok(d.includes('if [ "$preview" != null ]; then'));
assert.ok(read('scripts/stage-starbell-production.mjs').includes('pin.previewRun===null||Number.isSafeInteger(pin.previewRun)'));
assert.ok(d.includes('routes="telemetry.js studio-insights/index.html release-version.json"'));
assert.ok(read('scripts/scoped-game-release.mjs').includes("Dashboard release refused unrelated site changes"));

 // CDN-only changes must be scoped and verified without gameplay/D1 traffic.
assert.ok(d.includes('scope=cdn'));
assert.ok(d.includes("if: steps.scope.outputs.scope == 'cdn'"));
assert.ok(d.includes("if: steps.scope.outputs.scope != 'cdn'"));
assert.ok(d.includes("Verify CDN cache policy and exact representative media"));
assert.ok(d.includes('starbell_live_cache_key')&&d.includes('starbell_candidate_cache_key'));
assert.ok(d.includes('sparse-checkout: |'));
assert.ok(read('scripts/scoped-game-release.mjs').includes('staticHeadersOnly'));
assert.ok(read('scripts/build-pages.mjs').includes("['cat-bond','pawsibly-innocent','art','audio','icons']"));
console.log('PASS: CDN-only release is distinct from gameplay and analytics; exact shared bundle cache keys.');

 // Runtime-only PRs are owned by the release scope planner; these diagnostic
 // workflows still run when their test fixtures change or manually requested.
for(const name of ['cat-bond-mobile','cat-bond-work-playtest','browser-test-pawsibly']){
 const y=read('.github/workflows/'+name+'.yml');
 assert.ok(!/^      - 'public\/(cat-bond|pawsibly-innocent)\/\*\*'/m.test(y),name+' duplicates runtime QA');
 assert.ok(y.includes('cancel-in-progress: true'));
}

// Assert the shared classifier is actually wired into both release gates.
const pr=read('.github/workflows/test-release-contracts.yml');
assert.ok(d.includes('CAT_CHECKS:')&&d.includes('node scripts/run-cat-bond-qa.mjs'));
assert.ok(pr.includes('catBondQA(delta')&&pr.includes('node scripts/run-cat-bond-qa.mjs'));
assert.ok(read('scripts/scoped-game-release.mjs').includes('catBondQA(delta'));
assert.ok(!d.includes('for test in topbar adult ult-visual duo single-painting'));
const {catBondQA}=await import('./cat-bond-qa-scope.mjs');
const fixture=(...paths)=>catBondQA(paths.flatMap(p=>['M','public/cat-bond/'+p]),()=>{throw Error('Unexpected content read')});
const mixed=fixture('js/ui.js','js/real-kittens.js','assets/watercolor-cats-v2.webp');
assert.equal(mixed.scope,'targeted');
assert.equal(mixed.media,true);
assert.ok(mixed.checks.includes('map-ui-smoke')&&mixed.checks.includes('adult-smoke'));
assert.ok(!mixed.checks.includes('autofight-smoke')&&!mixed.checks.includes('21x3-visual-qa'));
assert.equal(new Set(mixed.checks).size,mixed.checks.length);
console.log('PASS: composed UI and artwork gates, no unrelated combat or art suite.');
