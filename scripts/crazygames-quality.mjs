// Pure per-game submission authorization; no browser access or side effects.
export const supportedSlugs=['cat-bond','pawsibly-innocent','tiny-town','elsewhere','flip-dash','parcel-panic','pocket-aquarium'];
export const evidenceFields=['gameplayTest','firstTimePlayers','visualReview','technicalPreview','contentAndRights'];
export function authorizeTargets(gate,raw){
 const slugs=[...new Set(String(raw||'').split(',').map(x=>x.trim()).filter(Boolean))];
 if(!slugs.length||slugs.some(x=>!supportedSlugs.includes(x)))throw Error('Select recognized game slugs.');
 if(gate?.schemaVersion!==2)throw Error('Unsupported CrazyGames QA schema.');
 for(const slug of slugs){
  const approval=gate.approvals?.[slug];
  if(approval?.status!=='approved')throw Error('QA HOLD: '+slug+' is not individually approved.');
  for(const field of evidenceFields)if(typeof approval.evidence?.[field]!=='string'||approval.evidence[field].trim().length<12)throw Error('QA HOLD: '+slug+' missing '+field+' evidence.');
 }
 return slugs;
}
