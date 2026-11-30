// Publication completion and native/public verification are distinct states.
// Pending native reads must remain null and match the exact approved publication ledger.
export function validCampaignPost(p,release,platforms,hosts,from='2026-11-22'){
 if(!p||!platforms.includes(p.platform)||p.approved!==true||p.deleted===true||
    typeof p.publishedAt!=='string'||!/^\d{4}-\d{2}-\d{2}/.test(p.publishedAt)||p.publishedAt.slice(0,10)<from)return false;
 const game=release.games?.find(g=>g.slug===p.game&&g.approved===true);
 if(!game||game.socialUrls?.[p.platform]!==p.url||p.publishedAt.slice(0,10)!==(game.publishedAt||from).slice(0,10))return false;
 const metrics=['views','likes','comments','shares','reposts','replies','quotes'];
 if(metrics.some(k=>p[k]!=null&&(!Number.isSafeInteger(p[k])||p[k]<0)))return false;
 if(p.publicVerified!==true){
  const evidence=game.socialVerification?.[p.platform];
  if(p.publicVerified!==false||p.publisherCompleted!==true||p.pendingNativeRefresh!==true||
     evidence?.publisherCompleted!==true||evidence.publicVerified!==false||
     metrics.some(k=>p[k]!=null)||p.dataSource!=null||p.checkedAt!=null)return false;
 }
 try{const url=new URL(p.url);return url.protocol==='https:'&&hosts[p.platform].some(d=>url.hostname===d||url.hostname.endsWith('.'+d));}catch{return false}
}
