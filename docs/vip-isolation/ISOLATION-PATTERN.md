# Isolating one VIP game from its public version

This is how Cat Bond was isolated (first PR). Every other VIP game follows the same steps in its own PR. The shared
machinery is already on main, so a game's PR adds only its copy and its marker; no shared line is edited, and
parallel PRs stay independently mergeable. Gameplay does not change in the isolation PR.

## 1. Source and shared scripts: copy, never pin
- Run `node scripts/seed-vip-game.mjs <slug>`. It copies `public/<slug>/` into `src/vip-games/<slug>/`, along with
  every root file the game pulls in (lang.js, game.js, game-settings.js, studio-audio.js, studio-music.js,
  telemetry.js and so on). The root files go into `src/vip-games/<slug>/_shared/`.
- Root references are rewritten to `/<slug>/_shared/...`. The Worker serves the copy under `/vip/content/<slug>/`.
- The seed refuses to overwrite an existing copy. From then on the copy is the VIP source: VIP upgrades edit only
  `src/vip-games/<slug>/`, and public edits never reach it. `--reseed` throws away the VIP edits; use it only
  before the first VIP change.
- The seed also applies these rewrites:
  - `location.pathname` slug detection → the fixed slug (except in `_shared/telemetry.js`, which must stay off on /vip/);
  - upgrade "try next" links → `/vip/content/`;
  - `serviceWorker.register` → a no-op;
  - Elsewhere's D1 collector write → stubbed (`tracked()` returns false).
- Never edit `cloudflare-pages/public/` (generated) or `public/<slug>/` in this PR.

## 2. Assets
- Media is copied into the copy and committed (Cat Bond's is 38.8 MB). Generated files such as
  `public/audio/cat-happy-clappy.ogg` (from `scripts/fetch-cat-music.sh`) must exist before seeding; the seed
  checks for them before it touches anything.
- At build time, `stageVipGames` (scripts/stage-vip-games.mjs, called from the VIP store stager `scripts/stage-starbell-vip.mjs`) stages every copied file as an HMAC-keyed blob in the Worker-only
  VIP store (`vipstore/<random>/_b/<hmac><ext>`, with a fresh key every build). There are no slug paths in the
  store. The path → blob manifest exists only inside `_worker.js`.

## 3. Version config and gameShas
- The seed writes `src/vip-games/<slug>/vip-version.json` as `{slug, version:"vip-1", seededFrom:<last public commit>}`.
  Bump `version` with each VIP upgrade.
- `release-version.json` `gameShas` pins the **public** game sources and is written by the deploy workflow. Do not
  touch it, and do not pin VIP to it. VIP versioning lives only in `vip-version.json`.

## 4. Save keys
- The seed injects a storage guard as the first script of every HTML page in the copy. It prefixes every Web Storage
  key with `mwvip:`, except the two language keys `morrowwish.language` and `mw:lang`.
- `lintVipTree` (it runs during the seed and in the test) rejects any storage access that bypasses the guard
  (aliasing, bracket access, other frames, Storage.prototype, indexedDB, cookies, service workers) and any
  same-origin `/api/` collector call. Old VIP saves are not migrated; VIP progress starts fresh.

## 5. Routes and gateway
- Add the marker file `scripts/vip-isolated/<slug>` (one line). The build fails if a marked copy is missing or an
  unmarked copy exists.
- `src/vip-access.js` needs no change. The isolated slug is served only from its blobs, after the existing access
  cookie check (unchanged):
  - a missing file → 404, with no public fallback;
  - a store error → 502;
  - non-canonical spellings → 404 (`%63at-bond`, `//cat-bond`, `Cat-Bond`, `cat-bond.`).
- Do not touch `scripts/build-pages.mjs`, `scripts/pr-merge-scope.mjs` or any public file. A game's isolation PR is
  just `src/vip-games/<slug>/` plus its marker, so the merge gate never pulls other games' public QA into it.
- `_routes.json` and `.github/workflows/` stay untouched. `src/vip-games/**` is already a deploy trigger.

## 6. Public byte hash check
- Build the base (origin/main) and your branch with `node scripts/build-pages.mjs`.
- Then run `node scripts/vip-public-fingerprint.mjs <tree>/cloudflare-pages/public > fp-<name>.txt` for each.
  It hashes every built file except the VIP store and `_worker.js`.
- The two manifests must be byte-identical (`cmp`). Capture both files and the cmp result as evidence.

## 7. Two-way test
- `node scripts/test-vip-isolation.mjs` picks up the marked games automatically. It runs in `npm run check`
  (via test-vip-access) and always in the merge gate. Record it red on main (missing copy) and green on the branch.
- It checks that:
  - the copy is complete and loads nothing public;
  - a public edit changes 0 VIP bytes;
  - a VIP edit changes only its own entries and 0 public bytes;
  - the storage guard comes first and prefixes keys;
  - negative controls are caught: a pinned Worker, a public script reference, unguarded storage, a missing copy.
- Real play (one browser): run `node scripts/local-vip-server.mjs <built-dir> <port>` with a local
  `MW_VIP_DEV_CODE` or `VIP_LOCAL_CODE` (a runtime value; builds from this change on accept only the buyer code), then `PLAY_ORIGIN=... PLAY_GAMES=<slug> node scripts/test-vip-play.mjs`. It plays each
  version deep enough to save, reloads, and checks the save came back. For VIP it also checks that only `mwvip:`
  keys were used and nothing loaded outside `/vip/content/<slug>/`. Play the VIP and the public version once each.
- After merge, check only:
  - deploy-cloudflare succeeded;
  - live `release-version.json` has the merge commit;
  - `curl` shows the public page bytes unchanged;
  - `/vip/content/<slug>/` returns 401 without a code.
