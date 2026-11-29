import assert from 'node:assert/strict';
import fs from 'node:fs';
const read=n=>fs.readFileSync(n,'utf8');
const d=read('.github/workflows/deploy-cloudflare.yml'),triggers=d.split('  workflow_dispatch:')[0];
assert.ok(triggers.includes("'public/**'")&&triggers.includes("'src/**'"));
assert.ok(triggers.includes("'scripts/starbell-production-pin.json'"));
assert.ok(!/scripts\/(?:test-|check-|scoped-game-release)/.test(triggers));
assert.ok(!triggers.includes('.github/workflows/deploy-cloudflare.yml'));
assert.ok(d.includes("cancel-in-progress: ${{ github.event_name == 'push' }}"));
assert.ok(d.includes("needs.plan.outputs.cat_scope == 'media'")&&d.includes("needs.plan.outputs.paw_scope == 'media'"));
assert.ok(d.includes("(needs.plan.outputs.analytics == 'true' && steps.scope.outputs.scope != 'starbell') || inputs.full_live_d1_probe == true"));
assert.ok(d.indexOf('Refuse superseded site before setup')<d.indexOf('Install dependencies'));
for(const n of ['auto-publish-portals','portal-release-queue']){
 const s=read('.github/workflows/'+n+'.yml');
 assert.ok(!s.includes('  workflow_run:')&&s.includes('  schedule:')&&s.includes('  workflow_dispatch:'));
}
assert.ok(read('.github/workflows/auto-publish-portals.yml').includes("steps.pending.outputs.needed == 'true'"));
assert.ok(read('.github/workflows/portal-release-queue.yml').includes("item.body===body"));
console.log('PASS: studio release cost contract; no production traffic.');
