// A push with only dashboard/analytics runtime inputs is a dashboard release,
// even when an unrelated game has unpublished changes in main.
// Unknown/mixed runtime paths never qualify; the live-site guard remains authoritative.
export const dashboardInput=p=>/^(public\/(studio-insights\/.*|telemetry\.js)|src\/(analytics(-checkpoint)?|tiktok-native|bluesky-native|youtube-native|instagram-native|social-native|social-schedule)\.js|promotion\/social-metrics-snapshot\.json)$/.test(p);
export const runtimeInput=p=>/^(public\/|src\/|promotion\/social-metrics-snapshot\.json$|scripts\/(build-pages\.mjs|stage-cat-media\.mjs|stage-starbell-production\.mjs|stage-starbell-vip\.mjs|stage-vip-games\.mjs|starbell-(production|vip)-pin\.json|discovery\.mjs|render-social-cards\.mjs|fetch-cat-music\.sh)$|cloudflare-pages\/wrangler\.jsonc$|package(-lock)?\.json$)/.test(p);
export function dashboardPush(paths){
 const changed=paths.filter(runtimeInput);
 return changed.length>0&&changed.every(dashboardInput);
}
export function selectTarget(requested,event,paths,generatePromos=false){
 return requested==='auto'&&event==='push'&&!generatePromos&&dashboardPush(paths)?'dashboard':requested;
}

// Isolate site presentation changes only when both the triggering push and the
// entire unpublished site delta contain no shared runtime or game changes.
const presentationInput=p=>p==='public/index.html'||p==='public/hub.css'||p==='public/studio-insights/index.html';
export function sitePresentationPush(pushPaths,siteDelta){
 const changed=pushPaths.filter(runtimeInput);
 return changed.length>0&&changed.every(presentationInput)&&siteDelta.some(p=>p==='public/index.html'||p==='public/hub.css')&&siteDelta.every(presentationInput);
}
