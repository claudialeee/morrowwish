// Diff-gated game checks: scripts that guard one game's live code and run only when the diff touches that code.
// None of them is a child of `npm run check` (that runs every one of its children on every change), so nothing here
// re-runs a check child. Each entry also matches its own script, every relative module it imports (transitively) and
// every repo file those name as a string literal, and every file a page it loads (`pages`) pulls in, whatever its skip list says.
//   kind node:    plain node, no dependencies; CI job group "node"
//   kind browser: Playwright against a loopback static server of src/vip-games/ that the runner starts; one CI job per game
//   kind host:    needs a local VIP build and harness login; listed only, run on the host with --kind host (never in CI)
// Left out on purpose: test-pocket-aquarium-vip-grow (19 min, and its glob would be all of the Aquarium copy),
// test-vip-play (the host release runner selects its rows by game and file kind), check-cat-bond-band-fitness
// (a research harness for scripts/rsi, not a pass/fail gate), and the casefiles image-width full matrix (by hand).
import fs from 'node:fs';
import path from 'node:path';

// Audio-only edits move no game logic a node check reads. Browser checks load the page, and the audio and music players
// run in it, so they skip only the media files and the premium track list.
const AUDIO = ['**/*.mp3', '**/*.ogg', '**/*music*.js', '**/*-audio.js', '**/premium-manifest.json'];
const MEDIA = ['**/*.mp3', '**/*.ogg', '**/premium-manifest.json'];
const CB = ['public/cat-bond/**'];
const CBV = ['src/vip-games/cat-bond/**'];
const PPV = ['src/vip-games/parcel-panic/**'];
const TTV = ['src/vip-games/tiny-town/**'];
const FDV = ['src/vip-games/flip-dash/**'];
const ANALYTICS = ['src/analytics*.js', 'src/*-native.js', 'src/social-*.js', 'public/telemetry.js', 'public/studio-insights/**',
  'promotion/social-metrics-snapshot.json', 'public/promo/social-release-status.json', 'cloudflare-pages/*.sql', 'scripts/social-campaign-validation.mjs'];
// Every fullscreen-button site test-fullscreen-icon reads (its js and css lists), plus any copy of the shared modules.
const FULLSCREEN = ['public/game-fullscreen.js', 'public/mini-frame-fullscreen.js', 'public/game-settings.js', 'public/elsewhere/fullscreen.js',
  'public/pawsibly-innocent/single-screen.css', 'src/vip-games/elsewhere/fullscreen.js', 'src/vip-games/pawsibly-innocent/classic/single-screen.css',
  '**/_shared/game-fullscreen.js', '**/_shared/mini-frame-fullscreen.js', '**/_shared/mini-frame-fullscreen.css', '**/_shared/game-settings.js'];

const node = (script, globs, skip = []) => ({ script, kind: 'node', group: 'node', globs, skip });
const browser = (script, game, origin, pages = []) => ({ script, kind: 'browser', group: game, globs: ['src/vip-games/' + game + '/**'], skip: MEDIA, origin, pages });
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
  browser('check-parcel-panic-vip-day1-card', 'parcel-panic', 'PP_ORIGIN'),
  // VIP Pocket Aquarium (grow is left out, see the header)
  browser('check-pocket-aquarium-vip-day1-card', 'pocket-aquarium', 'PA_ORIGIN'),
  // P15 loads the public trial page and compares its settings row with the VIP one
  browser('test-pocket-aquarium-vip', 'pocket-aquarium', 'PA_ORIGIN', ['public/pocket-aquarium/index.html']),
  browser('test-pocket-aquarium-vip-gameplay', 'pocket-aquarium', 'PA_ORIGIN'),
  browser('test-pocket-aquarium-vip-pace', 'pocket-aquarium', 'PA_ORIGIN'),
  // VIP Tiny Town
  ...['test-tiny-town-vip-tt13-strings', 'test-tiny-town-vip-tt14-strings', 'test-tiny-town-vip-stroll', 'test-tiny-town-vip-story'].map(s => node(s, TTV, AUDIO)),
  { script: 'test-tiny-town-vip-nose-art', kind: 'host', group: 'host', globs: TTV, skip: MEDIA },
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

// scripts/<name>.mjs, every relative module it imports (static, dynamic or side-effect import), transitively, every repo
// file any of them names as a string literal ('src/.../x.js', 'scripts/data/y.json'; kept even when the diff deletes it),
// and each page in `pages` with the files its src/href attributes load (root paths map to public/), as repo paths.
const LITERAL = /['"`]((?:public|src|scripts|docs|promotion|cloudflare-pages)\/[\w.\/-]*\.\w+)['"`]/g;
const IMPORT = /(?:import\s*\(\s*|from\s*|import\s*)['"`](\.\.?\/[\w.\/-]+)[?#'"`]/g;
// Files a public page or script loads through src/href (markup, or script.src='/x.js' at runtime): root paths map to public/.
const LOADS = /\b(?:src|href)\s*=\s*["'`]([^"'`#?]+)/g;
function loads(file, text) {
  const out = [];
  for (const m of text.matchAll(LOADS)) {
    const u = m[1]; if (/^[a-z]+:|^\/\//i.test(u)) continue;
    out.push(u.startsWith('/') ? path.posix.normalize('public' + u) : path.posix.normalize(path.posix.join(path.posix.dirname(file), u)));
  }
  return out;
}
export function pageFiles(page, root = '.') {
  let html = ''; try { html = fs.readFileSync(path.join(root, page), 'utf8'); } catch { return [page]; }
  return [page, ...loads(page, html)];
}
export function ownFiles(check, root = '.') {
  const script = typeof check === 'string' ? check : check.script;
  const seen = new Set(), todo = ['scripts/' + script + '.mjs', ...((check.pages || []).flatMap(p => pageFiles(p, root)))];
  while (todo.length) {
    const f = todo.pop(); if (seen.has(f)) continue; seen.add(f);
    if (!/\.m?js$/.test(f)) continue;
    let s = ''; try { s = fs.readFileSync(path.join(root, f), 'utf8'); } catch { continue; }
    for (const m of s.matchAll(IMPORT)) todo.push(path.posix.normalize(path.posix.join(path.posix.dirname(f), m[1])));
    for (const m of s.matchAll(LITERAL)) todo.push(m[1]);
    if (f.startsWith('public/')) todo.push(...loads(f, s));
  }
  return seen;
}

export function selectChecks(paths, { root = '.' } = {}) {
  return CHECKS.filter(c => {
    const own = ownFiles(c, root);
    return paths.some(p => own.has(p) || (matches(p, c.globs) && !matches(p, c.skip || [])));
  });
}
