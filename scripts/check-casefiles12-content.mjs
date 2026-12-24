// Content checks over the twelve live /casefiles12/ shards. npm run check (and the PR
// merge-gate) runs them through scripts/test-casefiles-access.mjs.
//
//   node scripts/check-casefiles12-content.mjs
//
// Fails on:
//   options     a question without exactly 4 options
//   card-run    a correct option sharing a run of 6+ characters with a card of its act
//               (likely the card states the answer); the only exceptions are the exact
//               entries in WAIVERS below
//   same-answer two questions in one act with the same answer, or the same lead-in
//               before the first "，" (e.g. three answers all "温东家，…")
//   form        the correct option is the only one carrying a negation (不/没/未/非), or
//               the only one whose lead-in (first 2 characters; 是… and 不是… count as one
//               form each) is not shared by another option
//   length      per case, over all its questions: L = questions whose correct option is the
//               only longest of the four, S = the only shortest (characters, punctuation
//               included, whitespace ignored). Required: 1 <= L <= 3, 1 <= S <= 3, L+S <= 5.
//               A case whose keys are never the extreme teaches players to drop the extremes;
//               one whose keys are often the extreme teaches them to pick them.
//   docs        docs/casefiles12/<slug>/<slug>.json missing or not equal to the decoded shard
//   inline-quote a spoken line (opening a paragraph or after "：") followed by more
//               narration in the same paragraph (cards, scenes, ending)
// Nothing is grandfathered: every flag fails until the case is fixed.
import {readFileSync,existsSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {isDeepStrictEqual} from 'node:util';
import {CASEFILES12_ORDER,shardFile,readShard,unpackShard} from './casefiles12-pack.mjs';

const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const RUN=6;
// card-run exceptions, kept in view for review. Each entry is one exact question and must
// quote the overlapping run; an entry that no longer matches a flag fails the check.
// {slug:'c00', id:'act1.A.q1', run:'<the shared text>', reason:'<why the overlap is not the card stating the answer>'}
export const WAIVERS=[];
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
const NEG=/[不没未非]/;
const opening=t=>t.startsWith('不是')?'不是':t.startsWith('是')?'是':[...squeeze(t)].slice(0,2).join('');
// Why a question's correct option stands out by form alone, or null.
export function formTell(options){
  const ok=options.find(o=>o.correct)?.text||'',wrong=options.filter(o=>!o.correct).map(o=>o.text);
  if(NEG.test(ok)&&!wrong.some(w=>NEG.test(w)))return 'only the correct option carries a negation';
  const heads=options.map(o=>opening(o.text)),count=h=>heads.filter(x=>x===h).length,mine=opening(ok);
  if(count(mine)===1&&wrong.every(w=>count(opening(w))>1))return 'only the correct option opens with "'+mine+'"';
  return null;
}
// Why the correct option stands out by length alone, or null.
export function lengthTell(options){
  const len=t=>[...squeeze(t)].length,lens=options.map(o=>len(o.text)),mine=len(options.find(o=>o.correct)?.text);
  const alone=v=>lens.filter(x=>x===v).length===1;
  if(mine===Math.min(...lens)&&alone(mine))return 'only the shortest option ('+mine+' vs '+lens.join('/')+')';
  if(mine===Math.max(...lens)&&alone(mine))return 'only the longest option ('+mine+' vs '+lens.join('/')+')';
  return null;
}
// Per-case option-length balance (see the header): counts and the rule's verdict.
export const LENGTH_RULE={minL:1,maxL:3,minS:1,maxS:3,maxLS:5};
export function lengthCounts(d){
  let L=0,S=0,n=0;
  for(const a of d.acts)for(const r of ['A','B'])for(const q of a[r].questions){
    n++;const t=lengthTell(q.options)||'';
    if(t.startsWith('only the longest'))L++;else if(t.startsWith('only the shortest'))S++;
  }
  return {L,S,n};
}
export function lengthRuleBreak({L,S}){
  const R=LENGTH_RULE,why=[];
  if(L<R.minL)why.push('key is never the only longest option');
  if(S<R.minS)why.push('key is never the only shortest option');
  if(L>R.maxL)why.push('key is the only longest option '+L+' times (max '+R.maxL+')');
  if(S>R.maxS)why.push('key is the only shortest option '+S+' times (max '+R.maxS+')');
  if(L+S>R.maxLS)why.push('key is an extreme '+(L+S)+' times (max '+R.maxLS+')');
  return why.length?why.join('; '):null;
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
  const flags=[],flag=(id,check,detail,run)=>flags.push({slug,id,check,run,key:slug+' '+id+' '+check,detail});
  if(docs===undefined)flag('docs','docs','missing docs/casefiles12/'+slug+'/'+slug+'.json');
  else if(!isDeepStrictEqual(docs,d))flag('docs','docs','docs JSON differs from the shard; regenerate with --unpack');
  d.acts.forEach((a,i)=>{
    const act='act'+(i+1),cards=['A','B'].map(r=>squeeze(a[r].card.title+a[r].card.body));
    const answers=[];
    for(const r of ['A','B'])a[r].questions.forEach((q,k)=>{
      const id=act+'.'+r+'.q'+(k+1),ok=q.options.find(o=>o.correct)?.text||'';
      if(q.options.length!==4)flag(id,'options',q.options.length+' options');
      const tell=formTell(q.options);if(tell)flag(id,'form',tell+': "'+ok+'"');
      const run=cards.map(c=>longestRun(squeeze(ok),c)).sort((x,y)=>y.length-x.length)[0];
      if(run.length>=RUN)flag(id,'card-run','"'+ok+'" shares "'+run+'" with a card',run);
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
  const counts=lengthCounts(d),broken=lengthRuleBreak(counts);
  if(broken)flag('case','length',broken+' (L='+counts.L+', S='+counts.S+' of '+counts.n+' questions; need 1-3 each, L+S<=5)');
  return flags;
}

// Each check must still fire on a known-bad case.
function selfTest(){
  const side=(body,ok,n=4,extra={})=>({card:{title:'卡',kind:'note',body},questions:[0,1].map(k=>Object.assign({prompt:'问'+k,options:[{text:ok+k,correct:true},...Array.from({length:n-1},(_,j)=>({text:'别的选项'+k+j}))],explain:'',needs:[]},k?{}:extra))});
  const d={acts:[0,1,2].map(i=>({title:'幕',A:side(i?'平常的一段话。':'他说：“走吧。”就走了。','甲乙丙丁戊己庚',i===2?3:4),B:side('他手里攥着甲乙丙丁戊己那张纸。',i===1?'温东家，':'子丑寅卯辰',4,{})})),reveal:{ending:'“好。”她说。'}};
  const got=new Set(checkCase('t',d,undefined).map(x=>x.key.split(' ').slice(1).join(' ')));
  if(!formTell([{text:'不是，有人喂的',correct:true},{text:'是，他自己喝的'},{text:'是，他睡着喝的'},{text:'是，他醒着喝的'}]))throw Error('self-test: form (是/不是) did not fire');
  if(!formTell([{text:'他没去过',correct:true},{text:'他去过一回'},{text:'他去过两回'},{text:'他天天去'}]))throw Error('self-test: form (negation) did not fire');
  if(formTell([{text:'二铃那根',correct:true},{text:'三铃那根'},{text:'头铃那根'},{text:'西沟标杆'}]))throw Error('self-test: form fired on distinct openings');
  if(!lengthTell([{text:'没出大门，一直待在楼里',correct:true},{text:'出过大门，后半夜才回来了'},{text:'出过大门，天亮前溜回来了'},{text:'出过大门，从后门翻进来了'}]))throw Error('self-test: length (shortest) did not fire');
  if(!lengthTell([{text:'他一个人从后门走的',correct:true},{text:'他从前门走的'},{text:'她从前门走的'},{text:'他们一起走的'}]))throw Error('self-test: length (longest) did not fire');
  if(lengthTell([{text:'二铃那根',correct:true},{text:'三铃那根'},{text:'西沟的标杆'},{text:'头铃'}]))throw Error('self-test: length fired on a tied length');
  // Per-case rule: a case whose keys are never the extreme fails; one with L=2, S=1 passes;
  // one with L=4 fails.
  const lq=(kind)=>({prompt:'问',explain:'',needs:[],options:kind==='L'?[{text:'甲乙丙丁戊',correct:true},{text:'甲乙丙'},{text:'甲乙丁'},{text:'乙丙丁'}]:kind==='S'?[{text:'甲乙',correct:true},{text:'甲乙丙'},{text:'甲乙丁'},{text:'乙丙丁'}]:[{text:'甲乙丙',correct:true},{text:'甲乙丁'},{text:'乙丙丁'},{text:'丙丁戊'}]});
  const lc=kinds=>({acts:[0,1,2].map(i=>({A:{questions:[lq(kinds[i*4]),lq(kinds[i*4+1])]},B:{questions:[lq(kinds[i*4+2]),lq(kinds[i*4+3])]}}))});
  if(!lengthRuleBreak(lengthCounts(lc('NNNNNNNNNNNN'))))throw Error('self-test: length rule passed a case whose keys are never the extreme');
  if(lengthRuleBreak(lengthCounts(lc('LNNNSNNNLNNN'))))throw Error('self-test: length rule failed a balanced case (L=2, S=1)');
  if(!lengthRuleBreak(lengthCounts(lc('LLLLSNNNNNNN'))))throw Error('self-test: length rule passed L=4');
  if(!lengthRuleBreak(lengthCounts(lc('LLLSSSNNNNNN'))))throw Error('self-test: length rule passed L+S=6');
  for(const k of ['docs docs','act1.A.q1 card-run','act3.A.q1 options','act2.B.q1+B.q2 same-answer','act1.A.card inline-quote','ending inline-quote','case length'])if(!got.has(k))throw Error('self-test: '+k+' did not fire');
}
export function runContentCheck(){
  selfTest();
  const flags=[];
  for(const slug of CASEFILES12_ORDER){
    const d=unpackShard(readShard(readFileSync(resolve(root,shardFile(slug)),'utf8')));
    const f=resolve(root,'docs/casefiles12',slug,slug+'.json');
    flags.push(...checkCase(slug,d,existsSync(f)?JSON.parse(readFileSync(f,'utf8')):undefined));
  }
  const bad=[];
  for(const w of WAIVERS)if(!(w.reason||'').trim()||!flags.some(x=>x.check==='card-run'&&x.slug===w.slug&&x.id===w.id&&x.run===w.run))bad.push('FAIL waiver '+w.slug+' '+w.id+': matches no current card-run flag (or has no reason); remove or correct it');
  const fails=flags.filter(x=>!(x.check==='card-run'&&WAIVERS.some(w=>w.slug===x.slug&&w.id===x.id&&w.run===x.run&&(w.reason||'').trim())));
  for(const x of fails)console.error('FAIL '+x.key+': '+x.detail);
  for(const m of bad)console.error(m);
  if(fails.length||bad.length){console.error('casefiles12 content: '+fails.length+' flags, '+bad.length+' bad waivers');process.exit(1);}
  console.log('casefiles12 content: all 12 shards pass options, form, per-case length, card-run, same-answer, docs and inline-quote checks ('+WAIVERS.length+' card-run waivers)');
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))runContentCheck();
