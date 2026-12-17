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
