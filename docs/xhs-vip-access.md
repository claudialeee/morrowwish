# Xiaohongshu VIP game collection

The existing public homepage and original game URLs remain unchanged. The gated collection is served from the same Cloudflare Pages project at:

- `/vip/` — extraction-code entry page
- `/vip/content/<game>/` — protected game pages and same-origin resources

The Pages Worker validates a shared extraction code, issues a signed HttpOnly/Secure cookie for 30 days, and checks it on every request under `/vip/content/*`. The game files are served from the existing static asset build through a separate protected URL namespace; the original free URLs are not changed.

## Required production setting

Before selling access, add a Cloudflare Pages production secret:

- Project: `morrowwish`
- Setting: **Settings → Variables and Secrets → Production**
- Name: `VIP_ACCESS_CODE`
- Value: the single extraction code to send to every buyer
- Mark it as a **Secret**, then deploy the reviewed change to production.

Do not put the code in Git, HTML, a public variable, or a build argument. If the secret is missing, the VIP login endpoint fails closed with HTTP 503.

After deployment, verify:

1. `https://morrowwish.pages.dev/vip/` opens the entry page.
2. `/vip/content/cat-bond/index.html` returns HTTP 401 without a valid session.
3. The correct extraction code unlocks the collection and sets a session cookie.
4. Game HTML, JavaScript, CSS, manifests and media requested through the VIP namespace are checked by the Worker.
5. The original public homepage and original free game URLs remain unchanged.

The shared code is intentionally reusable and is not bound to individual orders or devices. A buyer can share it; this is a lightweight purchase gate, not DRM.

## Development access and Starbell isolation

The development extraction code has a separate server-side SHA-256 verifier in `src/vip-access.js`; it grants the same limited VIP session, but is not a signing key and does not change the buyer code. Do not publish the development code or put it in client JavaScript. Rotate the verifier when development access is no longer needed.

Starbell's paid entry is `/vip/content/starbell/?mode=portrait&lang=zh`. The retired `/vip/_starbell/` link redirects (308) there after the same session check; without a session it is refused (401). It is built from its own copy, `src/vip-starbell/game/` (every code and text file), by `scripts/stage-starbell-vip.mjs`; media the copy has not changed come from blobs of the seeded commit listed with sha256 in `src/vip-starbell/media.json`. Public `/starbell/` keeps using `scripts/starbell-production-pin.json`, and no file is shared, so VIP gameplay changes go only into `src/vip-starbell/`. `scripts/starbell-vip-pin.json` records the accepted commit the copy was seeded from. The build stages the VIP bundle into `vipstore/<random 128-bit hex>/`, a new name per build that only `_worker.js` contains; the Worker reads it with `ASSETS.fetch` after the session check. Pages matches `_routes.json` on the raw path but serves the decoded one, so `_routes` sends every spelling that could decode to `/vip` or `/vipstore` (`/v*`, `/V*`, `/%*`, `//*`) to the Worker, which decodes the path and refuses any alias of `/vipstore` or of `/vip` that is not the literal gated form. Nothing but the public login page may sit under static `vip/`, and no public static entry may start with `v`, `V` or `%`; the build fails otherwise. Never edit generated files. VIP Starbell saves use a distinct local namespace; previously saved public playtest progress is left untouched.
