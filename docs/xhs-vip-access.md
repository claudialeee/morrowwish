# Xiaohongshu VIP game collection

The existing public homepage and original game URLs remain unchanged. The gated collection is served from the same Cloudflare Pages project at:

- `/vip/` — extraction-code entry page
- `/vip/content/<game>/` — protected game pages and same-origin resources

The Pages Worker validates a shared extraction code, issues a signed HttpOnly/Secure cookie for 30 days, and checks it on every request under `/vip/content/*`. The game files are served from the existing static asset build through a separate protected URL namespace; the original free URLs are not changed.

## Required production setting

In **morrowwish → Settings → Variables and Secrets → Production**, both gates use two Secret bindings:

| Entry | Verifier | Independent session key |
| --- | --- | --- |
| Games `/vip/` | `VIP_ACCESS_SHA256` | `VIP_SESSION_KEY` |
| Casefiles `/casefiles/` and `/casefiles12/` | `CASEFILES_SHORT_ACCESS_SHA256` | `CASEFILES_SESSION_KEY` |

Verifier values are 64 lowercase hex characters. VIP hashes the exact code; Casefiles hashes the existing `mw-casefiles-short-v2:` prefix followed by the exact eight-character code. Session keys are independently generated 32-byte random values encoded as 64 lowercase hex characters. Never reuse codes or verifiers as session keys. Change each verifier only when rotating that buyer code; changing a session key signs out existing players. Both gates reject login if required configuration is missing. The old casefile long code cannot be used.

No buyer code belongs in Git, client assets, build arguments or public settings. The deploy workflow reads the existing protected GitHub Actions `VIP_SMOKE_CODE` credential only for live checks; it does not set Pages code secrets at deployment.

After deployment, verify:

1. `https://morrowwish.pages.dev/vip/` opens the entry page.
2. `/vip/content/cat-bond/index.html` returns HTTP 401 without a valid session.
3. The correct extraction code unlocks the collection and sets a session cookie.
4. Game HTML, JavaScript, CSS, manifests and media requested through the VIP namespace are checked by the Worker.
5. The original public homepage and original free game URLs remain unchanged.

The shared code is intentionally reusable and is not bound to individual orders or devices. A buyer can share it; this is a lightweight purchase gate, not DRM.

## Development access and Starbell isolation

Deployed builds have no development code: `/vip/auth` accepts only the configured `VIP_ACCESS_SHA256` verifier, and `scripts/test-vip-access.mjs` fails if a 64-hex verifier literal comes back in any Worker source (`src/*.js`). Pages deployments made before this change keep their own Worker (and its built-in code) until they are removed. Local play and audit runs use `scripts/local-vip-server.mjs`, which takes its code at runtime from `MW_VIP_DEV_CODE` (else `VIP_LOCAL_CODE`, else a random value) and never prints it; `scripts/test-vip-local-harness.mjs` covers that path.

Starbell's paid entry is `/vip/content/starbell/?mode=portrait&lang=zh`. The retired `/vip/_starbell/` link redirects (308) there after the same session check; without a session it is refused (401). It is built from its own copy, `src/vip-starbell/game/` (every code and text file), by `scripts/stage-starbell-vip.mjs`; media the copy has not changed come from blobs of the seeded commit listed with sha256 in `src/vip-starbell/media.json`. Public `/starbell/` keeps using `scripts/starbell-production-pin.json`, and no file is shared, so VIP gameplay changes go only into `src/vip-starbell/`. `scripts/starbell-vip-pin.json` records the accepted commit the copy was seeded from. The build stages the VIP bundle into `vipstore/<random 128-bit hex>/`, a new name per build that only `_worker.js` contains; the Worker reads it with `ASSETS.fetch` after the session check. Pages matches `_routes.json` on the raw path but serves the decoded one, so `_routes` sends every spelling that could decode to `/vip` or `/vipstore` (`/v*`, `/V*`, `/%*`, `//*`) to the Worker, which decodes the path and refuses any alias of `/vipstore` or of `/vip` that is not the literal gated form. Nothing but the public login page may sit under static `vip/`, and no public static entry may start with `v`, `V` or `%`; the build fails otherwise. Never edit generated files. VIP Starbell saves use a distinct local namespace; previously saved public playtest progress is left untouched.
