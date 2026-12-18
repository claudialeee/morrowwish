// VIP access code rotation and Fix regex-safe VIP rewriting and verify all seven games in Chromium: 2026-12-16
import {api} from "./analytics.js";
import {handleVipRequest} from "./vip-access.js";
import {handleCasefilesRequest} from "./casefiles-access.js";
import {CASEFILES_CONTENT} from "./casefiles-content.js";
import {CASEFILES_VIEWS} from "./casefiles-views.js";
export default {async fetch(request,env,ctx){
  const url=new URL(request.url),p=url.pathname;
  // Gate VIP paths before public assets and analytics routing.
  // The VIP handler has dedicated cryptographic and session regression tests.
  // Attribution tests isolate this router from the real analytics API.
  // Production release checks exercise the VIP cookie against all game routes.
  // Keep the production gate ahead of public asset and analytics routing.
  const vip=await handleVipRequest(request,env);
  if(vip)return vip;
  const casefiles=await handleCasefilesRequest(request,env,CASEFILES_CONTENT,CASEFILES_VIEWS);
  if(casefiles)return casefiles;
  // The trial now uses static assets on the production Pages deployment.
  // Only the slash redirect and intentionally disabled trial APIs need a Worker.
  if(p==="/starbell")return new Response(null,{status:308,headers:{Location:"/starbell/"+url.search,"Cache-Control":"no-store"}});
  if(p==="/starbell/_api"||p.startsWith("/starbell/_api/"))return Response.json({error:"Playtest: local saves only."},{status:403,headers:{"Cache-Control":"no-store"}});
  // Stable, short, first-party links for social profiles and individual game posts.
  // Do not record an unverified "click" on the redirect: preview bots may follow
  // redirects. The actual landing-page visit and game events are tracked by
  // telemetry.js, with these UTM parameters preserved across internal navigation.
  if(p.startsWith("/go/")){
    const parts=p.split("/").filter(Boolean);
    const sources=new Set(["youtube","tiktok","instagram","bluesky","reddit","itch","facebook"]);
    const games=new Set(["pawsibly-innocent","cat-bond","tiny-town","elsewhere","flip-dash","parcel-panic","pocket-aquarium"]);
    const source=parts[1],game=parts[2];
    if(parts[0]!=="go"||parts.length>3||!sources.has(source)||(game&&!games.has(game)))
      return new Response("Not found",{status:404,headers:{"cache-control":"no-store"}});
    if(request.method!=="GET"&&request.method!=="HEAD")
      return new Response("Method not allowed",{status:405,headers:{Allow:"GET, HEAD"}});
    const target=new URL(game?"/"+game+"/":"/","https://morrowwish.vercel.app");
    target.searchParams.set("utm_source",source);
    target.searchParams.set("utm_medium",game?"post":"profile");
    target.searchParams.set("utm_campaign",game||"studio");
    return new Response(null,{status:302,headers:{
      Location:target.toString(),"Cache-Control":"no-store, max-age=0",
      "X-Robots-Tag":"noindex, nofollow"
    }});
  }
  if(p.startsWith("/api/"))return api(request,env,ctx);
  if(p==="/_vercel/insights/script.js")return new Response("",{headers:{"content-type":"application/javascript"}});
  const response=await env.ASSETS.fetch(request);
  if(p==="/"||p==="/index.html"||p==="/zh-site.js"){
    const headers=new Headers(response.headers);headers.set("cache-control","no-store, max-age=0");
    return new Response(response.body,{status:response.status,headers});
  }
  return response;
}};
