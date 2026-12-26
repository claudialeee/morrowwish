// Diff-gated game checks: scripts that guard one game's live code and run only when the diff touches that code.
// None of them is a child of `npm run check` (that runs every one of its children on every change), so nothing here
// re-runs a check child. Each entry also matches its own script and every ./ module it imports, transitively.
//   kind node:    plain node, no dependencies (PR merge gate, job diff-gated-checks)
//   kind browser: Playwright against a loopback static server of src/vip-games/ that the runner starts (same job)
//   kind host:    needs a local VIP build and harness login (host release runner only; never in CI)
// Left out on purpose: test-pocket-aquarium-vip-grow (19 min, and its glob would be all of the Aquarium copy),
// test-vip-play (the host release runner selects its rows by game and file kind), check-cat-bond-band-fitness
// (a research harness for scripts/rsi, not a pass/fail gate), and the casefiles image-width full matrix (by hand).
import fs from 'node:fs';
import path from 'node:path';

const AUDIO = ['**/*.mp3', '**/*.ogg', '**/*music*.js', '**/*-audio.js', '**/premium-manifest.json'];
const CB = ['public/cat-bond/**'];
const CBV = ['src/vip-games/cat-bond/**'];
const PPV = ['src/vip-games/parcel-panic/**'];
const AQV = ['src/vip-games/pocket-aquarium/**'];
const TTV = ['src/vip-games/tiny-town/**'];
const FDV = ['src/vip-games/flip-dash/**'];
const ANALYTICS = ['src/analytics*.js', 'src/*-native.js', 'src/social-*.js', 'public/telemetry.js', 'public/studio-insights/**',
  'promotion/social-metrics-snapshot.json', 'public/promo/social-release-status.json', 'cloudflare-pages/*.sql', 'scripts/social-campaign-validation.mjs'];
const FULLSCREEN = ['public/game-fullscreen.js', 'public/mini-frame-fullscreen.js', 'public/game-settings.js', 'public/elsewhere/fullscreen.js',
  '**/_shared/game-fullscreen.js', '**/_shared/mini-frame-fullscreen.js', '**/_shared/game-settings.js'];

const node = (script, globs, skip = []) => ({ script, kind: 'node', globs, skip });
const browser = (script, globs, skip, origin) => ({ script, kind: 'browser', globs, skip, origin });
export const CHECKS = [
  // cheap shared guards
  node('test-fullscreen-icon', FULLSCREEN),
  node('test-public-seed-banner', ['public/upgrade.js', 'public/flip-dash/index.html', 'public/parcel-panic/index.html']),
  node('check-social-campaign-validation', ANALYTICS),
  // public Cat Bond regression locks
  ...['check-cat-bond-dark-control', 'check-cat-bond-skill-cast-snapshot', 'check-cat-bond-species-traits', 'check-cat-bond-trait-correctness',
    'check-cat-bond-umbral-barrage', 'check-cat-bond-vfx-compact', 'check-cat-bond-vfx-runtime-completion', 'check-cat-bond-ring-collapse'].map(s => node(s, CB)),
  // the save-title guard covers the public game and the VIP copy
  node('check-cat-bond-save-title', [...CB, ...CBV], AUDIO),
  // VIP Cat Bond plan bars (an audio-only change cannot move them)
  ...['check-cat-bond-vip-b2-guard', 'check-cat-bond-vip-befriend-mood', 'check-cat-bond-vip-choice-bot', 'check-cat-bond-vip-coach-reach',
    'check-cat-bond-vip-fight-feel', 'check-cat-bond-vip-fish-loop', 'check-cat-bond-vip-meteor-reach', 'check-cat-bond-vip-pace',
    'check-cat-bond-vip-result-card', 'check-cat-bond-vip-seek-layout', 'check-cat-bond-vip-story', 'check-cat-bond-vip-umbral-reach'].map(s => node(s, CBV, AUDIO)),
  node('check-cat-bond-vip-title-guide', [...CBV, ...CB], AUDIO),
  // case collection answer-key length report (exit 1 on a leak)
  node('check-casefiles-option-length', ['docs/casefiles12/**', 'src/casefiles-payload-*.js']),
  // VIP Flip Dash level solver (imports check-flip-dash-level-timing)
  node('check-flip-dash-levels', FDV, AUDIO),
  // VIP Parcel Panic
  node('check-parcel-panic-vip-pace', PPV, AUDIO),
  browser('check-parcel-panic-vip-day1-card', PPV, AUDIO, 'PP_ORIGIN'),
  // VIP Pocket Aquarium (grow is left out, see the header)
  ...['check-pocket-aquarium-vip-day1-card', 'test-pocket-aquarium-vip', 'test-pocket-aquarium-vip-gameplay', 'test-pocket-aquarium-vip-pace']
    .map(s => browser(s, AQV, AUDIO, 'PA_ORIGIN')),
  // VIP Tiny Town
  ...['test-tiny-town-vip-tt13-strings', 'test-tiny-town-vip-tt14-strings', 'test-tiny-town-vip-stroll', 'test-tiny-town-vip-story'].map(s => node(s, TTV, AUDIO)),
  { script: 'test-tiny-town-vip-nose-art', kind: 'host', globs: TTV, skip: AUDIO },
];

// Minimal glob: ** spans directories, * stays inside one segment.
const cache = new Map();
export function globRe(g) {
  if (!cache.has(g)) {
    let re = '';
    for (let i = 0; i < g.length; i++) {
      const c = g[i];
      if (c === '*' && g[i + 1] === '*') { i++; if (g[i + 1] === '/') { i++; re += '(?:.*/)?'; } else re += '.*'; }
      else if (c === '*') re += '[^/]*';
      else re += c.replace(/[.+?^${}()|[\]\\]/g, '\\$&');
    }
    cache.set(g, new RegExp('^' + re + '$'));
  }
  return cache.get(g);
}
export const matches = (p, globs) => globs.some(g => globRe(g).test(p));

// scripts/<name>.mjs plus every ./ module it imports, transitively, as repo paths.
export function ownFiles(script, root = '.') {
  const seen = new Set(), todo = ['scripts/' + script + '.mjs'];
  while (todo.length) {
    const f = todo.pop(); if (seen.has(f)) continue; seen.add(f);
    let s = ''; try { s = fs.readFileSync(path.join(root, f), 'utf8'); } catch { continue; }
    for (const m of s.matchAll(/(?:import\s*\(\s*|from\s+)['"]\.\/([\w.\/-]+\.m?js)['"]/g)) todo.push(path.posix.join(path.posix.dirname(f), m[1]));
  }
  return seen;
}

export function selectChecks(paths, { root = '.' } = {}) {
  return CHECKS.filter(c => {
    const own = ownFiles(c.script, root);
    return paths.some(p => own.has(p) || (matches(p, c.globs) && !matches(p, c.skip || [])));
  });
}
