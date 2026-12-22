#!/usr/bin/env node
// Rebuilds OLD_SAVES in src/casefiles-views.js: for every twelve-case version that was ever live on main
// with per-version saves (mw12:<id>:<v>:<role>), each book's question keys in act order, so the player
// can carry an old save's answers question by question. Run before merging if main's cases changed;
// --check exits 1 when the table is stale.
import {execFileSync} from 'node:child_process';
import {mkdtempSync,readFileSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';

const root=new URL('..',import.meta.url).pathname,ref=process.env.CASEFILES12_MAIN_REF||'origin/main';
if(ref.startsWith('-'))throw Error('CASEFILES12_MAIN_REF must be a ref, not an option: '+ref);
const git=(...a)=>execFileSync('git',a,{cwd:root,encoding:'utf8',maxBuffer:1<<28});
const hash=s=>{let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return(h>>>0).toString(16).padStart(8,'0');};
const OLD_KEY="const KEY='mw12:'+DATA.id+':'+DATA.v+':'+DATA.role";
const keysOf=D=>D.acts.flatMap(a=>a.questions?a.questions.map(q=>hash(JSON.stringify([q.prompt,q.options,q.check])))
  :[hash(JSON.stringify([a.question.prompt,a.question.why,a.question.answers,a.question.reasons,a.question.checkA,a.question.checkR]))]);

const table={};
const commits=git('log','--first-parent','--format=%H',ref,'--','src/casefiles-views.js','scripts/casefiles12-pack.mjs','src/casefiles-payload-*.js').split('\n').filter(Boolean);
for(const c of commits){
  if(!git('show',c+':src/casefiles-views.js').includes(OLD_KEY))continue;
  const dir=mkdtempSync(join(tmpdir(),'cf12-old-saves-'));
  try{
    execFileSync('sh',['-c','git archive "$1" src scripts | tar -x -C "$2"','sh',c,dir],{cwd:root});
    const pack=await import(pathToFileURL(join(dir,'scripts/casefiles12-pack.mjs')).href);
    const {CASEFILES_VIEWS}=await import(pathToFileURL(join(dir,'src/casefiles-views.js')).href);
    for(const slug of pack.CASEFILES12_ORDER){
      let d;try{d=pack.unpackShard(readFileSync(join(dir,pack.shardFile(slug)),'utf8'));}catch(e){if(/empty placeholder/.test(e.message))continue;throw e;} // not packed yet
      for(const role of ['A','B']){
        const D=JSON.parse(/\nconst DATA=(\{.*\});\n/.exec(CASEFILES_VIEWS.selectedPage(pack.canonicalCase(d),role==='A'?'a.html':'b.html'))[1]);
        ((table[D.id]??={})[role]??={})[D.v]=keysOf(D).join(' ');
      }
    }
  }finally{rmSync(dir,{recursive:true,force:true});}
}
const sorted=Object.fromEntries(Object.keys(table).sort().map(id=>[id,Object.fromEntries(['A','B'].map(r=>[r,Object.fromEntries(Object.keys(table[id][r]).sort().map(v=>[v,table[id][r][v]]))]))]));
const line='const OLD_SAVES='+JSON.stringify(sorted)+';';
const file=join(root,'src/casefiles-views.js'),src=readFileSync(file,'utf8'),re=/^const OLD_SAVES=.*;$/m;
if(!re.test(src))throw Error('no OLD_SAVES line in src/casefiles-views.js');
const rows=Object.values(sorted).reduce((n,x)=>n+Object.keys(x.A).length+Object.keys(x.B).length,0);
if(process.argv.includes('--check')){
  const same=src.match(re)[0]===line;
  console.log('casefiles12 old saves: '+(same?'table matches':'table is STALE vs')+' '+ref+' ('+rows+' book versions).');
  process.exit(same?0:1);
}
writeFileSync(file,src.replace(re,()=>line));
console.log('casefiles12 old saves: wrote '+rows+' book versions from '+ref+'.');
