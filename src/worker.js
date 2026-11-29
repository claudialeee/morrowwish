import {api} from "./analytics.js";
export default {async fetch(request,env,ctx){
  const url=new URL(request.url),p=url.pathname;
  // Vercel's existing wildcard proxy reaches this production Worker. Route
  // Starbell explicitly here, without depending on a separate Vercel release.
  if(p==="/starbell")return new Response(null,{status:308,headers:{Location:"/starbell/"+url.search,"Cache-Control":"no-store"}});
  if(p.startsWith("/starbell/")){
    if(request.method!=="GET"&&request.method!=="HEAD")return new Response("Method not allowed",{status:405,headers:{Allow:"GET, HEAD"}});
    const target=new URL(url.searchParams.get("mode")==="portrait"?"https://starbell-portrait-preview.morrowwish.pages.dev":"https://cat-bond-preview.morrowwish.pages.dev");target.pathname=p;target.search=url.search;
    const headers=new Headers();
    for(const k of ["accept","accept-language","range","if-range","if-none-match","if-modified-since"]){const value=request.headers.get(k);if(value)headers.set(k,value);}
    const upstream=await fetch(target,{method:request.method,headers,redirect:"manual"});
    const out=new Headers(upstream.headers);
    if(upstream.status>=300&&upstream.status<400&&out.has("location")){
      const location=new URL(out.get("location"),target);
      if(location.origin!==target.origin||!location.pathname.startsWith("/starbell/"))return new Response("Unexpected Starbell redirect",{status:502});
      out.set("location",location.pathname+location.search+location.hash);
    }
    out.delete("set-cookie");
    // Keep entry HTML and version manifests fresh; cache only successful public media.
    // Short browser caching is safe even for unversioned filenames and cuts reload traffic.
    const media=/\.(?:webp|png|jpe?g|gif|avif|svg|ogg|mp3|wav|woff2?)$/i.test(p);
    out.set("cache-control",media&&upstream.status===200?"public, max-age=300":"no-store");
    return new Response(upstream.body,{status:upstream.status,headers:out});
  }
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