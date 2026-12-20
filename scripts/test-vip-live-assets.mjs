import fs from "node:fs";

const [originArg, cookieFile] = process.argv.slice(2);
if (!originArg || !cookieFile) throw new Error("Usage: node scripts/test-vip-live-assets.mjs <origin> <curl-cookie-jar>");
const origin = new URL(originArg).origin;
const jar = fs.readFileSync(cookieFile, "utf8").split(/\r?\n/);
const cookieLine = jar.find(line => line && (!line.startsWith("#") || line.startsWith("#HttpOnly_")) && line.split("\t").at(-2) === "mw_vip");
if (!cookieLine) throw new Error("VIP session cookie was not found in the curl cookie jar.");
const cookie = "mw_vip=" + cookieLine.split("\t").at(-1);
const games = ["starbell","cat-bond","pawsibly-innocent","tiny-town","elsewhere","flip-dash","parcel-panic","pocket-aquarium"];
const checked = new Set();
const failures = [];

function resolveResource(raw, pageUrl) {
  const value = raw.trim();
  if (!value || /^(?:data:|blob:|javascript:|mailto:|tel:|#)/i.test(value) || value.startsWith("//")) return null;
  let url;
  try { url = new URL(value, pageUrl); } catch { return null; }
  if (url.origin !== origin) return null;
  if (url.pathname === "/") url.pathname = "/vip/";
  else if (url.pathname.startsWith("/vip/") || url.pathname.startsWith("/api/") || url.pathname.startsWith("/_vercel/")) {}
  else if (url.pathname.startsWith("/")) url.pathname = "/vip/content" + url.pathname;
  return url;
}

async function inspect(url, game, depth = 0) {
  const key = url.href;
  if (checked.has(key)) return;
  checked.add(key);
  let response;
  try {
    response = await fetch(url, { headers: { Cookie: cookie }, signal: AbortSignal.timeout(15000) });
  } catch (error) {
    failures.push(game + " " + url.pathname + " fetch error: " + error.message);
    return;
  }
  if (!response.ok) {
    failures.push(game + " " + url.pathname + " HTTP " + response.status);
    return;
  }
  const type = response.headers.get("content-type") || "";
  if (depth < 1 && /text\/css/i.test(type)) {
    const css = await response.text();
    const refs = [...css.matchAll(/url\(\s*(['"]?)(.*?)\1\s*\)/gi)].map(match => match[2]);
    await Promise.all(refs.map(raw => {
      const nested = resolveResource(raw, url);
      return nested ? inspect(nested, game, depth + 1) : Promise.resolve();
    }));
  }
}

for (const game of games) {
  const pageUrl = new URL("/vip/content/" + game + "/", origin);
  const page = await fetch(pageUrl, { headers: { Cookie: cookie }, signal: AbortSignal.timeout(15000) });
  if (!page.ok) {
    failures.push(game + " page HTTP " + page.status);
    continue;
  }
  const html = await page.text();
  const refs = [...html.matchAll(/\b(?:src|href|poster|data-src)=["']([^"']+)["']/gi)].map(match => match[1]);
  const urls = refs.map(raw => resolveResource(raw, pageUrl)).filter(Boolean);
  await Promise.all(urls.map(url => inspect(url, game)));
  console.log(game + ": page HTTP 200; checked " + urls.length + " referenced resources");
}
if (failures.length) {
  for (const failure of failures) console.error("VIP ASSET FAILURE: " + failure);
  throw new Error(failures.length + " VIP game asset request(s) failed.");
}
console.log("VIP live asset verification passed for all eight games (" + checked.size + " unique resource URLs).");
