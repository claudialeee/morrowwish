// Option-length report over the twelve built /casefiles12/ shards (src/casefiles-payload-*.js).
//
//   node scripts/check-casefiles-option-length.mjs [--md FILE] [--detail]
//
// For every case: how many questions have a unique longest option and a unique shortest
// option, and how often that option is the correct one (L and S). A player who learns that
// the extreme option is never right drops two of four options blind, so:
//   exit 1 when a case's key is NEVER the unique longest or shortest across 5+ questions
//          that have one (the play-test leak), or when the case breaks the per-case rule the
//          content check enforces (LENGTH_RULE in check-casefiles12-content.mjs).
// npm run check already enforces the rule through check-casefiles12-content.mjs; this script
// is the readable report (one row per case, --detail for one row per question).
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {CASEFILES12_ORDER,shardFile,readShard,unpackShard} from './casefiles12-pack.mjs';
import {lengthTell,lengthCounts,lengthRuleBreak,LENGTH_RULE} from './check-casefiles12-content.mjs';

const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const len=t=>[...String(t||'').replace(/\s/g,'')].length;
const MIN_EXTREME=5;

export function optionLengthReport(d){
  const rows=[];let longQ=0,shortQ=0;
  d.acts.forEach((a,i)=>['A','B'].forEach(r=>a[r].questions.forEach((q,k)=>{
    const ls=q.options.map(o=>len(o.text)),alone=v=>ls.filter(x=>x===v).length===1;
    const hasLong=alone(Math.max(...ls)),hasShort=alone(Math.min(...ls));
    if(hasLong)longQ++;if(hasShort)shortQ++;
    const tell=lengthTell(q.options)||'';
    rows.push({id:'act'+(i+1)+'.'+r+'.q'+(k+1),lens:ls,key:ls[q.options.findIndex(o=>o.correct)],hasLong,hasShort,
      tag:tell.startsWith('only the longest')?'longest':tell.startsWith('only the shortest')?'shortest':'-'});
  })));
  const {L,S,n}=lengthCounts(d),extreme=rows.filter(x=>x.hasLong||x.hasShort).length;
  const never=extreme>=MIN_EXTREME&&L+S===0?'key is never the unique longest or shortest across '+extreme+' questions that have one':null;
  const rule=lengthRuleBreak({L,S});
  return {n,longQ,shortQ,L,S,extreme,never,rule,ok:!never&&!rule,rows};
}

function main(argv){
  const md=argv.includes('--md')?argv[argv.indexOf('--md')+1]:null,detail=argv.includes('--detail');
  if(argv.includes('--md')&&(!md||md.startsWith('--'))){console.error('usage: --md FILE [--detail]');process.exit(2);}
  const out=['# Option length, twelve built cases','',
    'L = questions whose correct option is the unique longest; S = the unique shortest. Rule (content check): '+LENGTH_RULE.minL+' <= L <= '+LENGTH_RULE.maxL+', '+LENGTH_RULE.minS+' <= S <= '+LENGTH_RULE.maxS+', L+S <= '+LENGTH_RULE.maxLS+'.','',
    '| case | title | questions | with unique longest | key is it (L) | with unique shortest | key is it (S) | verdict |','|---|---|---|---|---|---|---|---|'];
  const det=[];let bad=0;
  for(const slug of CASEFILES12_ORDER){
    const d=unpackShard(readShard(readFileSync(resolve(root,shardFile(slug)),'utf8')));
    const r=optionLengthReport(d);if(!r.ok)bad++;
    out.push('| '+slug+' | '+d.title+' | '+r.n+' | '+r.longQ+' | '+r.L+' | '+r.shortQ+' | '+r.S+' | '+(r.ok?'pass':'FAIL: '+[r.never,r.rule].filter(Boolean).join('; '))+' |');
    if(detail)for(const x of r.rows)det.push('| '+slug+' | '+x.id+' | '+x.lens.join('/')+' | '+x.key+' | '+x.tag+' |');
  }
  if(detail)out.push('','| case | question | option lengths | key length | key is |','|---|---|---|---|---|',...det);
  out.push('',bad?bad+' of '+CASEFILES12_ORDER.length+' cases fail.':'All '+CASEFILES12_ORDER.length+' cases pass.');
  const text=out.join('\n')+'\n';
  if(md)writeFileSync(md,text);
  process.stdout.write(text);
  process.exit(bad?1:0);
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))main(process.argv.slice(2));
