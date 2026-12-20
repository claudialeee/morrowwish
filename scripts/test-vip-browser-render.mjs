import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";

const origin = "https://morrowwish.pages.dev";
const accessCode = process.env.VIP_ACCESS_CODE;
if (!accessCode) throw new Error("VIP_ACCESS_CODE is required for the live browser verification.");
const games = ["starbell","cat-bond","pawsibly-innocent","tiny-town","elsewhere","flip-dash","parcel-panic","pocket-aquarium"];
const auth = await fetch(origin + "/vip/auth", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ code: accessCode })
});
if (!auth.ok) throw new Error("VIP browser test login failed: HTTP " + auth.status);
const setCookie = auth.headers.getSetCookie?.()[0] || auth.headers.get("set-cookie") || "";
const cookiePair = setCookie.split(";")[0];
if (!cookiePair.startsWith("mw_vip=")) throw new Error("VIP browser test did not receive its session cookie.");
const browser = await chromium.launch({ headless: true });
const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1 });
const [cookieName, ...cookieParts] = cookiePair.split("=");
await context.addCookies([{ name: cookieName, value: cookieParts.join("="), domain: "morrowwish.pages.dev", path: "/vip/", httpOnly: true, secure: true, sameSite: "Lax" }]);
const failures = [], results = [];
fs.mkdirSync("test-results", { recursive: true });
try {
  for (const game of games) {
    const page = await context.newPage(), pageErrors = [], failedRequests = [];
    page.on("pageerror", error => pageErrors.push(error.stack || error.message));
    page.on("request", request => { if(game==="starbell" && new URL(request.url()).pathname.startsWith("/starbell/")) failedRequests.push("Escaped VIP: "+request.url()); });
    page.on("requestfailed", request => {
      try { const url = new URL(request.url()); if (url.origin === origin && url.pathname.startsWith("/vip/content/")) failedRequests.push(url.pathname + " (" + (request.failure()?.errorText || "request failed") + ")"); } catch {}
    });
    page.on("response", response => {
      try { const url = new URL(response.url()); if (url.origin === origin && url.pathname.startsWith("/vip/content/") && !url.pathname.startsWith("/vip/content/starbell/_api/") && response.status() >= 400) failedRequests.push(url.pathname + " (HTTP " + response.status() + ")"); } catch {}
    });
    let navigationStatus = 0;
    try { const response = await page.goto(origin + "/vip/content/" + game + "/" + (game==="starbell"?"?mode=portrait&qa=1":""), { waitUntil: "domcontentloaded", timeout: 30000 }); navigationStatus = response?.status() || 0; await page.waitForTimeout(3000); }
    catch (error) { pageErrors.push("Navigation: " + error.message); }
    const state = await page.evaluate(() => {
      const visible = element => { const rect = element.getBoundingClientRect(), style = getComputedStyle(element); return rect.width > 0 && rect.height > 0 && style.display !== "none" && style.visibility !== "hidden"; };
      const bodyText = document.body?.innerText?.trim() || "";
      return { title: document.title, bodyTextLength: bodyText.length, visibleMain: [...document.querySelectorAll("main")].some(visible), visibleCanvasCount: [...document.querySelectorAll("canvas")].filter(visible).length, viewport: { width: innerWidth, height: innerHeight }, bodySize: { width: document.body?.scrollWidth || 0, height: document.body?.scrollHeight || 0 } };
    });
    const result = { game, navigationStatus, ...state, pageErrors, failedRequests };
    results.push(result); console.log(JSON.stringify(result));
    const needsCanvas = ["flip-dash","parcel-panic","pocket-aquarium"].includes(game);
    if (navigationStatus !== 200 || !state.title || state.bodyTextLength < 20 || (!state.visibleMain && state.visibleCanvasCount === 0) || (needsCanvas && state.visibleCanvasCount === 0) || pageErrors.length || failedRequests.length) {
      failures.push(game); await page.screenshot({ path: path.join("test-results", "vip-" + game + ".png"), fullPage: true }).catch(() => {});
    }
    await page.close();
  }
} finally { await browser.close(); }
fs.writeFileSync("test-results/vip-browser-render.json", JSON.stringify(results, null, 2));
if (failures.length) throw new Error("VIP browser render failures: " + failures.join(", "));
console.log("All eight VIP games rendered in Chromium with no page errors or failed protected assets.");
