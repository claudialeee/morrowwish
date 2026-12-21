// Twelve-case PRs that change only case payloads replay just those cases in browser QA; anything else replays all ([]).
const payload=/^src\/casefiles-payload-[0-9]{2}\.js$/;
const caseInput=p=>/^src\/casefiles-(access|content|views|payload-[0-9]{2})\.js$/.test(p)||/^public\/art\/casefiles\/c[0-9]{2}\.webp$/.test(p)||['scripts/test-casefiles-access.mjs','scripts/test-casefiles-image-width.mjs','scripts/casefiles-steady-check.mjs','scripts/casefiles12-pack.mjs','scripts/check-casefiles12-content.mjs'].includes(p);
const exportOf=t=>{const m=/^export const CASEFILES12_PAYLOAD_(C[0-9]{2}) /.exec((t||'').slice(0,200));return m?m[1].toLowerCase():null;};
// read(side,p) returns the file text on side 'base' or 'head', or '' when the file is absent there.
export function casefilesCases(paths,read){
  const cases=paths.filter(caseInput).map(p=>{
    if(!payload.test(p))return null;
    const head=exportOf(read('head',p)),base=exportOf(read('base',p));
    // A payload that moved to another case also changes the case it left, so replay all.
    return head&&(!base||base===head)?head:null;
  });
  return cases.length&&cases.every(Boolean)?[...new Set(cases)]:[];
}
