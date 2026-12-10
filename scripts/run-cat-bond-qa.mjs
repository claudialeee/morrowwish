// Execute the planner's deduplicated browser tests. Only known test scripts
// may execute; the same runner is used by PR and production QA.
import {spawnSync} from 'node:child_process';
const allowed=new Set([
  'map-ui-smoke','panel-scroll-smoke','interaction-language-qa','topbar-smoke',
  'touch-smoke','yard-placement-smoke','scale-smoke','language-audit','gold-smoke',
  'adult-smoke','autofight-smoke','balance-smoke','squad-smoke','duo-smoke',
  'ward-smoke','status-hitfeel-visual-smoke','ult-visual-smoke',
  'combat-skills-visual-smoke','all-skills-visual-smoke','single-painting-smoke',
  'locked-duo-review','21x3-visual-qa','native-duo'
]);
const checks=[...new Set((process.env.CAT_CHECKS||'').split(',').filter(Boolean))];
if(!checks.length)throw Error('No Cat Bond browser checks selected');
for(const check of checks){
  if(!allowed.has(check))throw Error('Unknown Cat Bond QA test: '+check);
  const script=check==='native-duo'?'scripts/test-cat-bond-native-duo-renderer.mjs':'scripts/cat-bond-'+check+'.mjs';
  console.log('RUN Cat Bond '+check);
  const r=spawnSync(process.execPath,[script],{stdio:'inherit'});
  if(r.error)throw r.error;
  if(r.status!==0)process.exit(r.status||1);
}
