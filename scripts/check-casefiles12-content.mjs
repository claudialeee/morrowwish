// Content checks over the twelve live /casefiles12/ shards (run by npm run check).
//
//   node scripts/check-casefiles12-content.mjs [--no-baseline]
//
// Fails on:
//   options     a question without exactly 4 options
//   card-run    a correct option sharing a run of 6+ characters with a card of its act
//               (likely the card states the answer); waive per question with
//               "waive": {"card-run": "<reason>"} in the case JSON
//   same-answer two questions in one act with the same answer, or the same lead-in
//               before the first "，" (e.g. three answers all "温东家，…")
//   docs        docs/casefiles12/<slug>/<slug>.json missing or not equal to the decoded shard
//   inline-quote a spoken line (opening a paragraph or after "：") followed by more
//               narration in the same paragraph (cards, scenes, ending)
// Known flags owned by other cases live in check-casefiles12-content.baseline.json; a
// baseline entry that no longer fires also fails, so the list only shrinks.
import {readFileSync,existsSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {isDeepStrictEqual} from 'node:util';
import {CASEFILES12_ORDER,shardFile,readShard,unpackShard} from './casefiles12-pack.mjs';

const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const RUN=6;
// Lead-ins that are verdicts rather than answers; two "不是，…" answers in one act are fine.
const VERDICTS=new Set(['是','不是','对','不对','信','不信','可信','不可信','靠得住','靠不住','真的','假的','有','没有','跳了','没跳','看过','没看过','会','不会']);
const squeeze=s=>String(s||'').replace(/\s/g,'');
const PUNCT=/[\s，。、；：？！…—“”‘’「」『』（）()《》,.;:?!'"|·-]/g;

function longestRun(a,b){
  let best='';
  for(let i=0;i<a.length;i++)for(let j=i+best.length+1;j<=a.length;j++){
    const sub=a.slice(i,j);
    if(b.includes(sub))best=sub;else break;
  }
  return best;
}
const lead=t=>{const i=t.indexOf('，');return i>=2?t.slice(0,i):null;};

// Spoken lines that are followed by narration in the same paragraph.
function inlineQuotes(text){
  const out=[];
  for(const p of String(text||'').split(/\n+/)){
    for(let i=p.indexOf('“');i>=0;i=p.indexOf('“',i+1)){
      if(!(i===0||p[i-1]==='：'))continue;
      const end=p.indexOf('”',i);if(end<0)break;
      const rest=p.slice(end+1).replace(PUNCT,'');
      if(rest)out.push(p.slice(i,end+1).slice(0,24)+' … '+p.slice(end+1).slice(0,16));
      i=end;
    }
  }
  return out;
}

export function checkCase(slug,d,docs){
  const flags=[],flag=(id,check,detail)=>flags.push({key:slug+' '+id+' '+check,detail});
  if(docs===undefined)flag('docs','docs','missing docs/casefiles12/'+slug+'/'+slug+'.json');
  else if(!isDeepStrictEqual(docs,d))flag('docs','docs','docs JSON differs from the shard; regenerate with --unpack');
  d.acts.forEach((a,i)=>{
    const act='act'+(i+1),cards=['A','B'].map(r=>squeeze(a[r].card.title+a[r].card.body));
    const answers=[];
    for(const r of ['A','B'])a[r].questions.forEach((q,k)=>{
      const id=act+'.'+r+'.q'+(k+1),ok=q.options.find(o=>o.correct)?.text||'';
      if(q.options.length!==4)flag(id,'options',q.options.length+' options');
      const run=cards.map(c=>longestRun(squeeze(ok),c)).sort((x,y)=>y.length-x.length)[0];
      const waived=typeof q.waive?.['card-run']==='string'&&q.waive['card-run'].trim();
      if(run.length>=RUN&&!waived)flag(id,'card-run','"'+ok+'" shares "'+run+'" with a card');
      answers.push({id,ok});
    });
    for(let x=0;x<answers.length;x++)for(let y=x+1;y<answers.length;y++){
      const A=answers[x],B=answers[y],la=lead(A.ok);
      if(A.ok===B.ok||(la&&la===lead(B.ok)&&!VERDICTS.has(la)))flag(A.id+'+'+B.id.split('.').slice(1).join('.'),'same-answer','"'+A.ok+'" / "'+B.ok+'"');
    }
    const texts=[[act+'.scene',a.scene],[act+'.A.card',a.A.card.body],[act+'.B.card',a.B.card.body]];
    for(const [id,t] of texts)for(const q of inlineQuotes(t))flag(id,'inline-quote',q);
  });
  for(const q of inlineQuotes(d.reveal.ending))flag('ending','inline-quote',q);
  return flags;
}

// Each check must still fire on a known-bad case.
function selfTest(){
  const side=(body,ok,n=4,extra={})=>({card:{title:'卡',kind:'note',body},questions:[0,1].map(k=>Object.assign({prompt:'问'+k,options:[{text:ok+k,correct:true},...Array.from({length:n-1},(_,j)=>({text:'别的选项'+k+j}))],explain:'',needs:[]},k?{}:extra))});
  const d={acts:[0,1,2].map(i=>({title:'幕',A:side(i?'平常的一段话。':'他说：“走吧。”就走了。','甲乙丙丁戊己庚',i===2?3:4),B:side('他手里攥着甲乙丙丁戊己那张纸。',i===1?'温东家，':'子丑寅卯辰',4,i===2?{waive:{'card-run':'test'}}:{})})),reveal:{ending:'“好。”她说。'}};
  const got=new Set(checkCase('t',d,undefined).map(x=>x.key.split(' ').slice(1).join(' ')));
  for(const k of ['docs docs','act1.A.q1 card-run','act3.A.q1 options','act2.B.q1+B.q2 same-answer','act1.A.card inline-quote','ending inline-quote'])if(!got.has(k))throw Error('self-test: '+k+' did not fire');
  if(got.has('act3.B.q1 card-run'))throw Error('self-test: waive did not silence card-run');
}
function main(argv){
  selfTest();
  const useBaseline=!argv.includes('--no-baseline');
  const baseFile=resolve(root,'scripts/check-casefiles12-content.baseline.json');
  const baseline=useBaseline&&existsSync(baseFile)?JSON.parse(readFileSync(baseFile,'utf8')):{};
  const known=new Set(Object.entries(baseline).filter(([k])=>!k.startsWith('_')).flatMap(([,v])=>v));
  const flags=[];
  for(const slug of CASEFILES12_ORDER){
    const d=unpackShard(readShard(readFileSync(resolve(root,shardFile(slug)),'utf8')));
    const f=resolve(root,'docs/casefiles12',slug,slug+'.json');
    flags.push(...checkCase(slug,d,existsSync(f)?JSON.parse(readFileSync(f,'utf8')):undefined));
  }
  const fired=new Set(flags.map(x=>x.key));
  const fresh=flags.filter(x=>!known.has(x.key));
  const stale=[...known].filter(k=>!fired.has(k));
  for(const x of fresh)console.error('FAIL '+x.key+': '+x.detail);
  for(const k of stale)console.error('FAIL '+k+': fixed; remove it from check-casefiles12-content.baseline.json');
  const held=flags.length-fresh.length;
  if(fresh.length||stale.length){console.error('casefiles12 content: '+fresh.length+' new flags, '+stale.length+' stale baseline entries ('+held+' baselined)');process.exit(1);}
  console.log('casefiles12 content: all 12 shards pass options, card-run, same-answer, docs and inline-quote checks'+(held?' ('+held+' baselined flags owned by their case workers)':''));
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))main(process.argv.slice(2));
