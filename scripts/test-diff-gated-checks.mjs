// The diff-gated game checks: every entry exists, none re-runs a child of `npm run check`, and each diff selects
// exactly the game checks its paths can affect (audio-only edits and other games' files select none).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { CHECKS, selectChecks, matches, ownFiles } from './diff-gated-checks.mjs';
import { spawnSync } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';

const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
const children = new Set(), todo = [...pkg.scripts.check.matchAll(/node\s+scripts\/([\w.-]+\.mjs)/g)].map(m => m[1]);
while (todo.length) {
  const f = todo.pop(); if (children.has(f)) continue; children.add(f);
  let s = ''; try { s = fs.readFileSync('scripts/' + f, 'utf8'); } catch { continue; }
  for (const m of s.matchAll(/(?:import\s*\(\s*|from\s+)['"]\.\/([\w.-]+\.mjs)['"]/g)) todo.push(m[1]);
}
assert.ok(children.size > 50, 'npm run check closure found (' + children.size + ')');
const names = CHECKS.map(c => c.script);
assert.equal(new Set(names).size, names.length, 'no check listed twice');
for (const c of CHECKS) {
  assert.ok(fs.existsSync('scripts/' + c.script + '.mjs'), c.script + ' exists');
  assert.ok(!children.has(c.script + '.mjs'), c.script + ' is a child of npm run check, which already runs it');
  assert.ok(['node', 'browser', 'host'].includes(c.kind), c.script + ' kind');
  if (c.kind === 'browser') assert.match(c.origin, /^[A-Z]+_ORIGIN$/, c.script + ' origin variable');
  assert.match(c.group, /^[a-z-]+$/, c.script + ' group');
  assert.equal(c.group === 'node', c.kind === 'node', c.script + ' node checks share the node group');
}
const pick = (paths, kind) => selectChecks(paths).filter(c => !kind || c.kind === kind).map(c => c.script).sort();

assert.ok(matches('src/vip-games/cat-bond/js/battle.js', ['src/vip-games/cat-bond/**']));
assert.ok(!matches('src/vip-games/cat-bonded/x.js', ['src/vip-games/cat-bond/**']));
assert.ok(matches('src/analytics-checkpoint.js', ['src/analytics*.js']) && !matches('src/x/analytics.js', ['src/analytics*.js']));
assert.ok(matches('public/x/_shared/game-settings.js', ['**/_shared/game-settings.js']) && matches('a.mp3', ['**/*.mp3']));

// A VIP Cat Bond logic edit selects the 13 VIP Cat Bond bars and the save-title guard, nothing public-only.
const cbv = pick(['src/vip-games/cat-bond/js/battle.js']);
assert.equal(cbv.length, 14, cbv.join(' '));
assert.ok(cbv.every(s => s.startsWith('check-cat-bond-vip-') || s === 'check-cat-bond-save-title'), cbv.join(' '));
// Audio-only VIP edits (music players, tracks, the premium manifest) select no node logic check.
assert.deepEqual(pick(['src/vip-games/cat-bond/js/vip-music.js', 'src/vip-games/tiny-town/audio/a.mp3', 'src/vip-games/pocket-aquarium/premium-manifest.json', 'src/vip-games/flip-dash/js/flip-audio.js'], 'node'), []);
// Media files select nothing at all; the audio and music players run in the page, so they select the browser checks.
assert.deepEqual(pick(['src/vip-games/parcel-panic/music/a.mp3', 'src/vip-games/pocket-aquarium/music/b.ogg', 'src/vip-games/pocket-aquarium/premium-manifest.json', 'src/vip-games/tiny-town/music/c.mp3']), []);
assert.deepEqual(pick(['src/vip-games/parcel-panic/_shared/studio-audio.js']), ['check-parcel-panic-vip-day1-card']);
assert.equal(pick(['src/vip-games/pocket-aquarium/_shared/studio-music.js'], 'browser').length, 4);
// Public Cat Bond selects the 8 public locks, save-title and the title guide (it reads public too), never a VIP-only bar.
const cb = pick(['public/cat-bond/js/vfx.js']);
assert.ok(cb.includes('check-cat-bond-ring-collapse') && cb.includes('check-cat-bond-save-title') && cb.includes('check-cat-bond-vip-title-guide'), cb.join(' '));
assert.equal(cb.filter(s => s.startsWith('check-cat-bond-vip-') && s !== 'check-cat-bond-vip-title-guide').length, 0, cb.join(' '));
// Each VIP game selects its own checks only; the Aquarium browser suites are browser kind; Tiny Town art is host kind.
assert.deepEqual(pick(['src/vip-games/pocket-aquarium/game.js'], 'browser'), ['check-pocket-aquarium-vip-day1-card', 'test-pocket-aquarium-vip', 'test-pocket-aquarium-vip-gameplay', 'test-pocket-aquarium-vip-pace']);
assert.deepEqual(pick(['src/vip-games/pocket-aquarium/game.js'], 'node'), []);
assert.deepEqual(pick(['src/vip-games/parcel-panic/game.js']), ['check-parcel-panic-vip-day1-card', 'check-parcel-panic-vip-pace']);
assert.deepEqual(pick(['src/vip-games/flip-dash/levels.js']), ['check-flip-dash-levels']);
assert.deepEqual(pick(['src/vip-games/tiny-town/css/style.css'], 'host'), ['test-tiny-town-vip-nose-art']);
assert.equal(pick(['src/vip-games/tiny-town/css/style.css'], 'node').length, 4);
assert.deepEqual(pick(['src/vip-games/elsewhere/game.js', 'src/vip-games/pawsibly-innocent/game.js', 'src/vip-starbell/game/js/a.js']), [], 'Elsewhere, Pawsibly and Starbell are covered by npm run check');
// Shared guards, the case report and the analytics fixture.
for (const p of ['public/elsewhere/fullscreen.js', 'src/vip-games/elsewhere/fullscreen.js', 'public/pawsibly-innocent/single-screen.css', 'src/vip-games/pawsibly-innocent/classic/single-screen.css', 'src/vip-starbell/game/_shared/mini-frame-fullscreen.css', 'src/vip-games/flip-dash/_shared/mini-frame-fullscreen.js'])
  assert.ok(pick([p]).includes('test-fullscreen-icon'), p);
// Files a check reads by name select it even outside its game folder or inside its skip list.
assert.ok(pick(['public/pocket-aquarium/index.html']).includes('test-pocket-aquarium-vip'));
// ...and the files the public trial page it loads pulls in (P15 compares the settings rows).
for (const p of ['public/game-settings.js', 'public/telemetry.js', 'public/mini-frame-fullscreen.css', 'public/lang.js'])
  assert.ok(pick([p]).includes('test-pocket-aquarium-vip'), p);
// A file a check names is selected even when the diff deletes it (the head has no such file).
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'diff-gated-test-'));
try {
  fs.mkdirSync(tmp + '/scripts');
  fs.copyFileSync('scripts/check-cat-bond-vip-choice-bot.mjs', tmp + '/scripts/check-cat-bond-vip-choice-bot.mjs');
  assert.ok(ownFiles(CHECKS.find(c => c.script === 'check-cat-bond-vip-choice-bot'), tmp).has('scripts/data/cat-bond-enc23-fight-times.json'));
assert.deepEqual(pick(['scripts/data/cat-bond-enc23-fight-times.json']), ['check-cat-bond-vip-choice-bot']);
assert.ok(pick(['src/casefiles-views.js']).includes('check-casefiles-option-length'), 'a ../ import of an imported module selects it');
assert.deepEqual(pick(['public/upgrade.js']), ['test-public-seed-banner']);
assert.deepEqual(pick(['src/casefiles-payload-15.js']), ['check-casefiles-option-length']);
assert.deepEqual(pick(['src/analytics.js']), ['check-social-campaign-validation']);
// A check's own script, or a module it imports, selects it.
assert.deepEqual(pick(['scripts/check-flip-dash-level-timing.mjs']), ['check-flip-dash-levels']);
assert.deepEqual(pick(['scripts/social-campaign-validation.mjs']), ['check-social-campaign-validation']);
assert.ok(pick(['scripts/casefiles12-pack.mjs']).includes('check-casefiles-option-length'));
// Docs, tests of other areas and the release tooling select nothing.
assert.deepEqual(pick(['README.md', 'scripts/test-pr-merge-scope.mjs', '.github/workflows/test-release-contracts.yml']), []);
// Groups: one CI job for node checks and one per game with browser checks.
assert.deepEqual([...new Set(selectChecks(['src/vip-games/pocket-aquarium/game.js', 'src/vip-games/parcel-panic/game.js', 'src/vip-games/tiny-town/game.js']).filter(c => c.kind !== 'host').map(c => c.group))].sort(), ['node', 'parcel-panic', 'pocket-aquarium']);
// merge-gate passes only when contracts and the diff-gated checks pass.
const wf = fs.readFileSync('.github/workflows/test-release-contracts.yml', 'utf8');
const gate = wf.slice(wf.indexOf('\n  merge-gate:'));
assert.ok(/needs: \[contracts, diff-gated-plan, diff-gated-checks\]/.test(gate) && /CONTRACTS" == success && "\$PLAN" == success/.test(gate), 'merge-gate aggregates both');
// --group fails closed: a missing value, an unknown group or a group the diff does not select exits 2 without running.
// --only fails closed the same way.
  fs.writeFileSync(tmp + '/paths', 'README.md\n');
  for (const extra of [['--group'], ['--group', ''], ['--group', 'nosuch'], ['--group', 'node'], ['--only'], ['--only', 'nosuch']]) {
    const r = spawnSync(process.execPath, ['scripts/run-diff-gated-checks.mjs', '--paths-file', tmp + '/paths', ...extra], { encoding: 'utf8' });
    assert.equal(r.status, 2, extra.join(' ') + ': ' + r.stderr);
  }
} finally { fs.rmSync(tmp, { recursive: true, force: true }); }
console.log('diff-gated checks: ' + CHECKS.length + ' entries, none a child of npm run check; per-game, audio-only, shared and own-file selection passed.');
