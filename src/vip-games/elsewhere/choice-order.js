/* Elsewhere VIP: the order in which each scene shows its three choices. Values are choice indexes in the
   story data, so routes, endings, saves and telemetry keep their meaning; only the on-screen slot changes. */
(()=>{"use strict";
const ORDER={
 maldives:{intro:[0,2,1],paths:[[[1,0,2],[0,1,2],[2,0,1]],[[2,0,1],[0,2,1],[2,1,0]],[[2,1,0],[0,1,2],[1,0,2]]],finale:[[1,2,0],[1,0,2],[2,0,1]]},
 paris:{intro:[2,1,0],paths:[[[1,0,2],[2,1,0],[1,2,0]],[[0,1,2],[2,1,0],[0,1,2]],[[1,0,2],[0,2,1],[1,0,2]]],finale:[[2,0,1],[2,0,1],[2,0,1]]},
 tokyo:{intro:[1,2,0],paths:[[[0,1,2],[1,0,2],[0,1,2]],[[2,0,1],[0,2,1],[2,0,1]],[[0,2,1],[1,2,0],[0,2,1]]],finale:[[2,1,0],[1,2,0],[2,0,1]]},
 amalfi:{intro:[0,1,2],paths:[[[1,0,2],[2,0,1],[1,0,2]],[[2,1,0],[1,2,0],[0,1,2]],[[2,0,1],[1,0,2],[0,2,1]]],finale:[[2,0,1],[1,2,0],[2,1,0]]},
 iceland:{intro:[0,2,1],paths:[[[2,1,0],[0,2,1],[1,2,0]],[[2,0,1],[0,2,1],[2,0,1]],[[1,0,2],[0,2,1],[2,1,0]]],finale:[[0,1,2],[1,0,2],[0,1,2]]},
 swiss:{intro:[1,0,2],paths:[[[2,0,1],[0,2,1],[2,0,1]],[[0,2,1],[2,0,1],[0,1,2]],[[0,1,2],[1,2,0],[2,0,1]]],finale:[[1,2,0],[2,1,0],[1,2,0]]},
 moon:{intro:[0,1,2],paths:[[[1,0,2],[2,1,0],[1,0,2]],[[2,0,1],[0,2,1],[2,0,1]],[[1,2,0],[0,2,1],[1,0,2]]],finale:[[2,1,0],[1,2,0],[0,2,1]]},
 monday:{intro:[1,0,2],paths:[[[0,2,1],[1,2,0],[2,0,1]],[[2,1,0],[1,2,0],[2,1,0]],[[2,0,1],[0,2,1],[1,0,2]]],finale:[[1,2,0],[0,2,1],[0,1,2]]}
};
const ok=o=>Array.isArray(o)&&o.length===3&&[0,1,2].every(n=>o.includes(n));
const C=window.ELSEWHERE_CASEFILES||{};
for(const [id,t] of Object.entries(ORDER)){
 const c=C[id];if(!c)throw Error("Missing Elsewhere casefile for choice order: "+id);
 if(![t.intro,...t.paths.flat(),...t.finale].every(ok))throw Error("Bad choice order: "+id);
 c.intro.order=t.intro;
 t.paths.forEach((p,r)=>p.forEach((o,k)=>{c.paths[r][k].order=o}));
 c.finale.routeOrder=t.finale;
}
})();
