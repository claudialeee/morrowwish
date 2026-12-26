// The diff-gated game checks: every entry exists, none re-runs a child of `npm run check`, and each diff selects
// exactly the game checks its paths can affect (audio-only edits and other games' files select none).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { CHECKS, selectChecks, matches } from './diff-gated-checks.mjs';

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
// Audio-only VIP edits (music players, tracks, the premium manifest) select no game logic check.
assert.deepEqual(pick(['src/vip-games/cat-bond/js/vip-music.js', 'src/vip-games/tiny-town/audio/a.mp3', 'src/vip-games/pocket-aquarium/premium-manifest.json', 'src/vip-games/flip-dash/js/flip-audio.js']), []);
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
assert.deepEqual(pick(['public/elsewhere/fullscreen.js']), ['test-fullscreen-icon']);
assert.deepEqual(pick(['public/upgrade.js']), ['test-public-seed-banner']);
assert.deepEqual(pick(['src/casefiles-payload-15.js']), ['check-casefiles-option-length']);
assert.deepEqual(pick(['src/analytics.js']), ['check-social-campaign-validation']);
// A check's own script, or a module it imports, selects it.
assert.deepEqual(pick(['scripts/check-flip-dash-level-timing.mjs']), ['check-flip-dash-levels']);
assert.deepEqual(pick(['scripts/social-campaign-validation.mjs']), ['check-social-campaign-validation']);
assert.ok(pick(['scripts/casefiles12-pack.mjs']).includes('check-casefiles-option-length'));
// Docs, tests of other areas and the release tooling select nothing.
assert.deepEqual(pick(['README.md', 'scripts/test-pr-merge-scope.mjs', '.github/workflows/test-release-contracts.yml']), []);
console.log('diff-gated checks: ' + CHECKS.length + ' entries, none a child of npm run check; per-game, audio-only, shared and own-file selection passed.');
