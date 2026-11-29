import fs from 'node:fs';
import assert from 'node:assert/strict';
const w=fs.readFileSync('.github/workflows/cat-bond-preview.yml','utf8');
const section=(a,b)=>w.slice(w.indexOf(a),w.indexOf(b,w.indexOf(a)+a.length));
const p=section('      - name: Decide whether the verified runtime is already live','      - name: Publish only preview branch');
assert.ok(p.includes('published_sha="$previous"'));
assert.ok(p.includes('required=false'));
assert.ok(!p.includes('inputs.full_live_replay'));
const d=section('      - name: Publish only preview branch','      - name: Verify stable preview alias');
assert.ok(d.includes('deploy_alias cat-bond-preview')&&d.includes('deploy_alias starbell-portrait-preview'));
assert.ok(d.includes('.sha==$sha and .contentSha256==$digest'));
assert.ok(d.includes('return 0')&&d.includes('--commit-hash "$SOURCE_SHA"'));
const s=section('      - name: Smoke-test published preview with selected QA scope','      - uses: actions/upload-artifact');
assert.ok(s.includes('inputs.full_live_replay == true'));
assert.ok(s.includes('SOURCE_SHA: ${{ steps.publish_plan.outputs.published_sha }}'));
assert.ok(s.indexOf('exit 0')<s.indexOf('node scripts/'));
assert.ok(w.includes('node scripts/test-starbell-official-path-browser.mjs /tmp/cat-bond-preview/site'));
assert.ok(w.includes('Verify stable preview alias and API isolation'));
assert.ok(w.includes('Require all exact-runtime and corrected opening acceptance gates'));
console.log('PASS: identical runtime/partial retry reuse; explicit-only online gameplay; exact staged and bounded live gates preserved.');

assert.ok(w.includes('Reserve player capacity before optional online gameplay'));
assert.ok(w.includes('run: node scripts/cloudflare-online-qa-budget.mjs'));

const canonical=fs.readFileSync('.github/workflows/starbell-canon3-acceptance.yml','utf8');
for(const name of ['starbell-canon22-playtest','starbell-locale-purity','cat-bond-canon22-checkpoint']) assert.ok(!/^  push:/m.test(fs.readFileSync('.github/workflows/'+name+'.yml','utf8')),name+' repeats automatic acceptance');
for(const test of ['cat-bond-all-skills-visual-smoke','cat-bond-combat-skills-visual-smoke','cat-bond-starbell-progression-probe','cat-bond-starbell-save-direct-probe','cat-bond-language-audit','cat-bond-interaction-language-qa','test-cat-bond-canon22-locale-purity']) assert.ok(canonical.includes('scripts/'+test+'.mjs'),test+' must remain in Canon 3');
assert.ok(canonical.includes("outputs.plan != 'media' && needs.select-regression.outputs.plan != 'media,telemetry'"));

// Automatic publication is dependent on exact acceptance; no second idle runner.
assert.ok(!/^  push:/m.test(w));
assert.ok(w.includes('  workflow_call:'));
assert.ok(canonical.includes('needs: [select-regression, report-exact-candidate]'));
assert.ok(canonical.includes('uses: ./.github/workflows/cat-bond-preview.yml'));
assert.ok(canonical.includes('test "$state" = success'));
assert.ok(canonical.includes('echo "publish=$publish"'));
const gate=fs.readFileSync('scripts/starbell-release-gate.sh','utf8');
assert.ok(gate.includes('test "$STARBELL_ACCEPTANCE_RUN" = "$GITHUB_RUN_ID"'));
assert.ok(gate.includes('.name=="report-exact-candidate" and .conclusion=="success"'));
assert.ok(!gate.includes('seq 1 270'));
assert.ok(!fs.readFileSync('scripts/test-starbell-scoped-media.mjs','utf8').includes("from 'playwright'"));
assert.ok(canonical.includes('python3 scripts/check-starbell-scoped-media.py --self-test'));
