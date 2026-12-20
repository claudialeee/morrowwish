// Twelve-case collection (/casefiles12/) content packer.
//
//   node scripts/casefiles12-pack.mjs <slug> [--src DIR] [--out FILE]
//   node scripts/casefiles12-pack.mjs --unpack <slug> [--to FILE] [--shard FILE]
//
// One authoring JSON (DIR/<slug>.json, default .casework/cases; schema in
// .casework/SPEC.md, v2 below) becomes one runtime shard src/casefiles-payload-NN.js:
//   export const CASEFILES12_PAYLOAD_C22 = {"slug":"c22","meta":{title,genre,lead,shelf,difficulty},"gzip":"..."};
// gzip = base64(gzip(case JSON)). No HTML is stored: the Worker renders start.html,
// a.html and b.html from the JSON at serve time with the one shared renderer,
// CASEFILES_VIEWS.selectedPage (src/casefiles-views.js); meta feeds the library card.
// --unpack decodes a shard back to the case JSON (stdout unless --to FILE).
// Deterministic: the same JSON always gives byte-identical shards (gzip mtime 0, fixed OS byte).
import {gzipSync,gunzipSync} from 'node:zlib';
import {readFileSync,writeFileSync,renameSync,rmSync} from 'node:fs';
import {resolve,dirname,relative} from 'node:path';
import {fileURLToPath} from 'node:url';
import {isDeepStrictEqual} from 'node:util';
import {CASEFILES_VIEWS} from '../src/casefiles-views.js';

export const CASEFILES12_ORDER=['c22','c13','c12','c02','c07','c15','c11','c04','c03','c23','c09','c25'];
export const shardFile=slug=>{
  const i=CASEFILES12_ORDER.indexOf(slug);
  if(i<0)throw Error('not a twelve-case slug: '+slug);
  return 'src/casefiles-payload-'+(15+i)+'.js';
};
export const shardExport=slug=>'CASEFILES12_PAYLOAD_'+String(slug).toUpperCase();
export const PAGES=['start.html','a.html','b.html'];

// ---------------------------------------------------------------- validation
// Port of .casework/validate.mjs (same errors and warnings, same messages), plus the
// few type checks the renderer relies on (prefixed "pack:").
// Format v2 (a side carries `questions` instead of `question`): each side answers exactly
// two plain questions per act, {prompt, options:[{text,correct}], explain, needs}, where
// needs lists verbatim snippets of the partner's cards (this act or earlier) the answer
// depends on; the recap is reveal.ending (one story) plus optional foreshadow.
const SHELVES=['诡谲民俗','限时调查','找人与救援','人情旧账','反常谜面'],LEVELS=['入门','进阶','烧脑'];
const KINDS=['record','letter','testimony','note','object','ledger','map','report'];
const HARD=[/提取码|验证码|校验码|口令码|输入.{0,6}(代码|编号给)|扫码|二维码|内容提示|剧透|复述搭档|抄给搭档|念出代码/,/证物台|钉住它的证物|私密证物|本端|[AB]端|就按这个往下查/];
const SOFT=['值得注意的是','不难发现','事实上','毋庸置疑','显而易见','综上所述','总而言之','仿佛在诉说','空气中弥漫','命运的齿轮','五味杂陈','嘴角勾起','闪过一丝','不禁','缓缓地','这一切都','进行了','对此进行','被……所','某种程度上','一丝不易察觉'];
const len=s=>[...String(s||'')].length;
const text=v=>typeof v==='string'&&v.trim()!=='';
const isObj=v=>!!v&&typeof v==='object'&&!Array.isArray(v);
const SCHEMA={
  case:['slug','title','genre','shelf','difficulty','lead','credit','roles','acts','reveal'],roles:['A','B'],role:['name','tag','identity'],
  act:['title','scene','A','B'],side:['card','question'],card:['title','kind','body'],
  question:['prompt','why','answers','reasons','hints','explain'],option:['text','correct'],side2:['card','questions'],question2:['prompt','options','explain','needs','waive'],reveal2:['ending','foreshadow'],
  reveal:['ending','relations','timeline','motive','foreshadow'],relations:['who','text'],timeline:['when','what'],foreshadow:['clue','planted','payoff']
};
export const formatOf=d=>(Array.isArray(d?.acts)?d.acts:[]).some(a=>a?.A?.questions!==undefined||a?.B?.questions!==undefined)?2:1;
function unknownFields(d){
  const out=[],extra=(o,keys,path)=>{if(isObj(o))for(const k of Object.keys(o))if(!keys.includes(k))out.push(path+k);};
  if(formatOf(d)===2){
    extra(d,SCHEMA.case,'');extra(d.roles,SCHEMA.roles,'roles.');
    for(const r of ['A','B'])extra(d.roles?.[r],SCHEMA.role,'roles.'+r+'.');
    (Array.isArray(d.acts)?d.acts:[]).forEach((a,i)=>{
      extra(a,SCHEMA.act,'acts['+i+'].');
      for(const r of ['A','B']){
        const s=a?.[r],p='acts['+i+'].'+r+'.';
        extra(s,SCHEMA.side2,p);extra(s?.card,SCHEMA.card,p+'card.');
        (Array.isArray(s?.questions)?s.questions:[]).forEach((q,k)=>{extra(q,SCHEMA.question2,p+'questions['+k+'].');(Array.isArray(q?.options)?q.options:[]).forEach((o,n)=>extra(o,SCHEMA.option,p+'questions['+k+'].options['+n+'].'));});
      }
    });
    extra(d.reveal,SCHEMA.reveal2,'reveal.');
    (Array.isArray(d.reveal?.foreshadow)?d.reveal.foreshadow:[]).forEach((x,n)=>extra(x,SCHEMA.foreshadow,'reveal.foreshadow['+n+'].'));
    return out;
  }
  extra(d,SCHEMA.case,'');extra(d.roles,SCHEMA.roles,'roles.');
  for(const r of ['A','B'])extra(d.roles?.[r],SCHEMA.role,'roles.'+r+'.');
  (Array.isArray(d.acts)?d.acts:[]).forEach((a,i)=>{
    extra(a,SCHEMA.act,'acts['+i+'].');
    for(const r of ['A','B']){
      const s=a?.[r],p='acts['+i+'].'+r+'.';
      extra(s,SCHEMA.side,p);extra(s?.card,SCHEMA.card,p+'card.');extra(s?.question,SCHEMA.question,p+'question.');
      for(const k of ['answers','reasons'])(Array.isArray(s?.question?.[k])?s.question[k]:[]).forEach((o,n)=>extra(o,SCHEMA.option,p+'question.'+k+'['+n+'].'));
    }
  });
  extra(d.reveal,SCHEMA.reveal,'reveal.');
  for(const k of ['relations','timeline','foreshadow'])(Array.isArray(d.reveal?.[k])?d.reveal[k]:[]).forEach((x,n)=>extra(x,SCHEMA[k],'reveal.'+k+'['+n+'].'));
  return out;
}
function optionChecks(o,id,need,warn){
  need(o.length>=3&&o.length<=4,id+' needs 3-4 options');
  need(o.filter(x=>x?.correct===true).length===1,id+' needs exactly one correct');
  need(new Set(o.map(x=>x?.text)).size===o.length,id+' duplicate option text');
  need(o.every(x=>isObj(x)&&text(x.text)),'pack: '+id+' options need text');
  need(o.every(x=>!isObj(x)||x.correct===undefined||typeof x.correct==='boolean'),'pack: '+id+' correct must be true or false');
  for(const x of o)warn(len(x?.text)>=6&&len(x?.text)<=40,id+' option length '+len(x?.text)+': '+x?.text);
  const c=o.find(x=>x?.correct);
  if(c){const longest=Math.max(...o.map(x=>len(x?.text)));warn(len(c.text)<longest||o.filter(x=>len(x?.text)===longest).length>1,id+': correct option is the single longest (tell)');}
}
// One v2 act: two questions per side, each tied to the partner's cards by `needs`.
function validateAct2(d,a,i,need,warn){
  need(text(a.title)&&len(a.title)<=10,'act'+(i+1)+' title missing or >10 chars');
  need(a.scene==null||typeof a.scene==='string','pack: act'+(i+1)+' scene must be text');
  warn(!a.scene||len(a.scene)<=90,'act'+(i+1)+' scene >90 chars');
  const bodies=r=>d.acts.slice(0,i+1).map(x=>String(x?.[r]?.card?.body||''));
  for(const r of ['A','B']){
    const s=a[r],id='act'+(i+1)+'.'+r,other=r==='A'?'B':'A';
    need(s&&s.card&&s.card.title&&s.card.body,id+' card incomplete');if(!isObj(s))continue;
    need(!(s.card?.title&&s.card?.body)||(text(s.card.title)&&text(s.card.body)),'pack: '+id+' card title/body must be text');
    need(KINDS.includes(s.card?.kind),id+' card.kind invalid');
    const n=len(String(s.card?.body||'').replace(/\s/g,''));warn(n>=180&&n<=450,id+' card body '+n+' chars (180-450)');
    need(s.question===undefined,id+': v2 uses questions, not question');
    need(Array.isArray(s.questions)&&s.questions.length===2,id+' needs exactly 2 questions');
    (Array.isArray(s.questions)?s.questions:[]).forEach((q,k)=>{
      const qid=id+'.q'+(k+1);
      if(!isObj(q)){need(false,'pack: '+qid+' must be an object');return;}
      need(text(q.prompt),qid+' prompt missing');
      optionChecks(Array.isArray(q.options)?q.options:[],qid+' options',need,warn);
      need(text(q.explain),qid+' explain missing');warn(len(q.explain)>=50&&len(q.explain)<=200,qid+' explain length '+len(q.explain));
      const needs=Array.isArray(q.needs)?q.needs:[];
      need(needs.length>=1&&needs.every(x=>text(x)&&len(x)>=4),qid+' needs: list the partner snippets it depends on');
      // waive: {check-id: reason} silences one scripts/check-casefiles12-content.mjs check for this question.
      need(q.waive===undefined||(isObj(q.waive)&&Object.entries(q.waive).every(([k,v])=>['card-run'].includes(k)&&text(v))),qid+' waive must map card-run to a reason');
      for(const x of needs.filter(text)){
        need(bodies(other).some(b=>b.includes(x)),qid+' needs snippet not on the partner\'s cards so far: '+x);
        need(!bodies(r).some(b=>b.includes(x)),qid+' needs snippet is already on its own cards: '+x);
      }
    });
    if(Array.isArray(s.questions)&&s.questions.length===2)need(s.questions[0]?.prompt!==s.questions[1]?.prompt,id+' two questions must differ');
  }
}
export function validateCase(d,slug){
  const E=[],W=[],need=(c,m)=>{if(!c)E.push(m);},warn=(c,m)=>{if(!c)W.push(m);};
  if(!isObj(d))return {errors:['case must be a JSON object'],warnings:[]};
  if(slug===undefined)slug=d.slug;
  need(d.slug===slug,'slug must be '+slug);
  need(/^c\d{2}$/.test(String(d.slug)),'pack: slug must look like c07');
  for(const k of ['title','genre','lead'])need(text(d[k]),'missing '+k);
  need(SHELVES.includes(d.shelf),'shelf must be one of '+SHELVES);need(LEVELS.includes(d.difficulty),'difficulty must be one of '+LEVELS);
  warn(len(d.lead)>=70&&len(d.lead)<=130,'lead length '+len(d.lead)+' (70-130)');
  need(typeof d.credit==='string','credit must be a string (may be empty)');
  // These five carried a source credit on the legacy pages; a packed rewrite must keep one.
  need(!['c02','c04','c12','c13','c22'].includes(d.slug)||text(d.credit),'pack: '+d.slug+' needs its source credit');
  for(const r of ['A','B']){
    const x=d.roles?.[r];need(x&&x.name&&x.tag&&x.identity,'role '+r+' incomplete');
    if(x){need(!(x.name&&x.tag&&x.identity)||['name','tag','identity'].every(k=>text(x[k])),'pack: role '+r+' name/tag/identity must be text');warn(len(x.identity)>=60&&len(x.identity)<=140,'role '+r+' identity length '+len(x.identity));}
  }
  need(d.roles?.A?.name!==d.roles?.B?.name,'roles need different names');
  need(Array.isArray(d.acts)&&d.acts.length===3,'need exactly 3 acts');
  const acts=Array.isArray(d.acts)?d.acts:[];
  const v2=formatOf(d)===2;
  acts.forEach((a,i)=>{
    if(!isObj(a)){E.push('pack: act'+(i+1)+' must be an object');return;}
    if(v2){validateAct2(d,a,i,need,warn);return;}
    need(text(a.title)&&len(a.title)<=10,'act'+(i+1)+' title missing or >10 chars');
    need(a.scene==null||typeof a.scene==='string','pack: act'+(i+1)+' scene must be text');
    warn(!a.scene||len(a.scene)<=90,'act'+(i+1)+' scene >90 chars');
    for(const r of ['A','B']){
      const s=a[r],id='act'+(i+1)+'.'+r;
      need(s&&s.card&&s.card.title&&s.card.body,id+' card incomplete');if(!isObj(s))continue;
      need(!(s.card?.title&&s.card?.body)||(text(s.card.title)&&text(s.card.body)),'pack: '+id+' card title/body must be text');
      need(KINDS.includes(s.card?.kind),id+' card.kind invalid');
      const n=len(String(s.card?.body||'').replace(/\s/g,''));warn(n>=180&&n<=450,id+' card body '+n+' chars (180-450)');
      need(!!s.question,id+' must have its own question');
      const q=s.question;if(!q)continue;
      if(!isObj(q)){E.push('pack: '+id+' question must be an object');continue;}
      need(q.prompt&&q.why,id+' prompt/why missing');
      need(!(q.prompt&&q.why)||(text(q.prompt)&&text(q.why)),'pack: '+id+' prompt/why must be text');
      for(const k of ['answers','reasons']){
        const o=Array.isArray(q[k])?q[k]:[];
        need(o.length>=3&&o.length<=4,id+' '+k+' needs 3-4 options');
        need(o.filter(x=>x?.correct===true).length===1,id+' '+k+' needs exactly one correct');
        need(new Set(o.map(x=>x?.text)).size===o.length,id+' '+k+' duplicate option text');
        need(o.every(x=>isObj(x)&&text(x.text)),'pack: '+id+' '+k+' options need text');
        need(o.every(x=>!isObj(x)||x.correct===undefined||typeof x.correct==='boolean'),'pack: '+id+' '+k+' correct must be true or false');
        for(const x of o)warn(len(x?.text)>=6&&len(x?.text)<=40,id+' option length '+len(x?.text)+': '+x?.text);
        const c=o.find(x=>x?.correct);
        if(c){const longest=Math.max(...o.map(x=>len(x?.text)));warn(len(c.text)<longest||o.filter(x=>len(x?.text)===longest).length>1,id+' '+k+': correct option is the single longest (tell)');}
      }
      need(Array.isArray(q.hints)&&q.hints.length===2&&q.hints.every(h=>text(h)),id+' needs exactly 2 hints');
      need(text(q.explain),id+' explain missing');warn(len(q.explain)>=60&&len(q.explain)<=200,id+' explain length '+len(q.explain));
    }
  });
  acts.forEach((a,i)=>{if(a?.A?.question&&a?.B?.question)need(a.A.question.prompt!==a.B.question.prompt,'act'+(i+1)+' A and B must ask different questions');});
  const R=isObj(d.reveal)?d.reveal:{};
  if(v2){
    const prompts=acts.flatMap(a=>['A','B'].flatMap(r=>Array.isArray(a?.[r]?.questions)?a[r].questions.map(q=>q?.prompt):[]));
    need(new Set(prompts).size===prompts.length,'v2: all twelve questions must be different');
    need(text(R.ending)&&R.ending.includes('\n\n'),'reveal.ending missing or single paragraph');warn(len(R.ending)>=600&&len(R.ending)<=1600,'ending length '+len(R.ending));
    for(const k of ['relations','timeline','motive'])need(R[k]===undefined,'v2: reveal.'+k+' is not used; tell it inside reveal.ending');
    need(R.foreshadow===undefined||(Array.isArray(R.foreshadow)&&R.foreshadow.length<=6&&R.foreshadow.every(x=>text(x?.clue)&&text(x?.planted)&&text(x?.payoff))),'foreshadow 0-6 {clue,planted,payoff}');
  }else{
  need(typeof R.ending==='string'&&R.ending.includes('\n\n'),'reveal.ending missing or single paragraph');warn(len(R.ending)>=600&&len(R.ending)<=1200,'ending length '+len(R.ending));
  need(Array.isArray(R.relations)&&R.relations.length>=3&&R.relations.length<=6&&R.relations.every(x=>text(x?.who)&&text(x?.text)),'relations 3-6 {who,text}');
  need(Array.isArray(R.timeline)&&R.timeline.length>=5&&R.timeline.length<=10&&R.timeline.every(x=>text(x?.when)&&text(x?.what)),'timeline 5-10 {when,what}');
  need(text(R.motive),'motive missing');
  need(Array.isArray(R.foreshadow)&&R.foreshadow.length>=3&&R.foreshadow.length<=6&&R.foreshadow.every(x=>text(x?.clue)&&text(x?.planted)&&text(x?.payoff)),'foreshadow 3-6 {clue,planted,payoff}');
  }
  const all=JSON.stringify(d);
  for(const re of HARD){const m=all.match(re);if(m)E.push('forbidden wording: '+m[0]);}
  for(const p of SOFT)if(all.includes(p))W.push('AI/translation tell: '+p);
  for(const p of unknownFields(d))W.push('pack: unknown field '+p+' is not packed');
  return {errors:E,warnings:W};
}

// The authored shape the shard stores (schema fields only, SPEC key order). It is
// exactly what --unpack returns.
export function canonicalCase(d){
  const opt=o=>typeof o.correct==='boolean'?{text:o.text,correct:o.correct}:{text:o.text};
  if(formatOf(d)===2){
    const q2=q=>Object.assign({prompt:q.prompt,options:q.options.map(opt),explain:q.explain,needs:[...q.needs]},isObj(q.waive)?{waive:{...q.waive}}:{});
    const side2=s=>({card:{title:s.card.title,kind:s.card.kind,body:s.card.body},questions:s.questions.map(q2)});
    const role2=x=>({name:x.name,tag:x.tag,identity:x.identity});
    return {slug:d.slug,title:d.title,genre:d.genre,shelf:d.shelf,difficulty:d.difficulty,lead:d.lead,credit:d.credit,
      roles:{A:role2(d.roles.A),B:role2(d.roles.B)},
      acts:d.acts.map(a=>Object.assign({title:a.title},typeof a.scene==='string'?{scene:a.scene}:{},{A:side2(a.A),B:side2(a.B)})),
      reveal:Object.assign({ending:d.reveal.ending},Array.isArray(d.reveal.foreshadow)?{foreshadow:d.reveal.foreshadow.map(x=>({clue:x.clue,planted:x.planted,payoff:x.payoff}))}:{})};
  }
  const question=q=>({prompt:q.prompt,why:q.why,answers:q.answers.map(opt),reasons:q.reasons.map(opt),hints:[...q.hints],explain:q.explain});
  const side=s=>({card:{title:s.card.title,kind:s.card.kind,body:s.card.body},question:question(s.question)});
  const role=x=>({name:x.name,tag:x.tag,identity:x.identity});
  const R=d.reveal;
  return {slug:d.slug,title:d.title,genre:d.genre,shelf:d.shelf,difficulty:d.difficulty,lead:d.lead,credit:d.credit,
    roles:{A:role(d.roles.A),B:role(d.roles.B)},
    acts:d.acts.map(a=>Object.assign({title:a.title},typeof a.scene==='string'?{scene:a.scene}:{},{A:side(a.A),B:side(a.B)})),
    reveal:{ending:R.ending,relations:R.relations.map(x=>({who:x.who,text:x.text})),timeline:R.timeline.map(x=>({when:x.when,what:x.what})),
      motive:R.motive,foreshadow:R.foreshadow.map(x=>({clue:x.clue,planted:x.planted,payoff:x.payoff}))}};
}
export const metaOf=d=>({title:d.title,genre:d.genre,lead:d.lead,shelf:d.shelf,difficulty:d.difficulty});

// ---------------------------------------------------------------- packing
function invalid(json,errors){
  return Object.assign(Error('case '+(json?.slug??'?')+' cannot be packed:\n  '+errors.join('\n  ')),{errors});
}
// The pages the Worker serves for this case (start.html before the Worker's display-number remap).
export function buildCase(json){
  const {errors}=validateCase(json);
  if(errors.length)throw invalid(json,errors);
  const d=canonicalCase(json),pages={};
  for(const file of PAGES)pages[file]=CASEFILES_VIEWS.selectedPage(d,file);
  return {meta:metaOf(d),pages};
}
function gzipBase64(text){
  const z=gzipSync(Buffer.from(text,'utf8'),{level:9});
  z[4]=z[5]=z[6]=z[7]=0;z[9]=3; // header: mtime 0, OS=unix on every platform
  return z.toString('base64');
}
// Shard JS source for src/casefiles-payload-NN.js.
export function packCase(json){
  const {meta}=buildCase(json); // validates, and proves the shared renderer accepts the case
  const d=canonicalCase(json);
  const shard={slug:d.slug,meta,gzip:gzipBase64(JSON.stringify(d))};
  return 'export const '+shardExport(d.slug)+' = '+JSON.stringify(shard).replace(/\u2028/g,'\\u2028').replace(/\u2029/g,'\\u2029')+';\n';
}

// ---------------------------------------------------------------- unpacking
// Shard object from shard source; null for an empty placeholder.
export function readShard(source){
  const m=/^export const (CASEFILES12_PAYLOAD_C\d{2}) = ([\s\S]*);\s*$/.exec(source);
  if(!m)throw Error('not a casefiles12 shard');
  const shard=JSON.parse(m[2]);
  if(shard!==null&&(!isObj(shard)||shardExport(shard.slug)!==m[1]||typeof shard.gzip!=='string'||!isObj(shard.meta)))throw Error('malformed casefiles12 shard '+m[1]);
  return shard;
}
// Case JSON stored in a shard (source string or shard object).
export function unpackShard(input){
  const shard=typeof input==='string'?readShard(input):input;
  if(!shard)throw Error('shard is an empty placeholder (nothing packed yet)');
  const d=JSON.parse(gunzipSync(Buffer.from(shard.gzip,'base64')).toString('utf8'));
  if(d?.slug!==shard.slug||!isDeepStrictEqual(metaOf(d),shard.meta))throw Error('shard '+shard.slug+' meta does not match its case');
  return d;
}

// ---------------------------------------------------------------- CLI
function atomicWrite(file,body){
  const tmp=file+'.tmp-'+process.pid;
  try{writeFileSync(tmp,body);renameSync(tmp,file);}
  catch(e){rmSync(tmp,{force:true});throw e;}
}
function main(argv){
  const root=resolve(dirname(fileURLToPath(import.meta.url)),'..'),args=[...argv];
  const show=f=>{const r=relative(root,f);return r.startsWith('..')?f:r;};
  const usage=()=>{console.error('usage: node scripts/casefiles12-pack.mjs <slug> [--src DIR] [--out FILE]\n       node scripts/casefiles12-pack.mjs --unpack <slug> [--to FILE] [--shard FILE]');process.exit(2);};
  const take=name=>{const i=args.indexOf(name);if(i<0)return null;const v=args[i+1];if(v===undefined||v.startsWith('--'))usage();args.splice(i,2);return v;};
  const unpack=args.includes('--unpack');if(unpack)args.splice(args.indexOf('--unpack'),1);
  const to=take('--to'),from=take('--shard'),src=take('--src'),out=take('--out');
  if(args.length!==1||args[0].startsWith('--'))usage();
  const slug=args[0];
  if(!CASEFILES12_ORDER.includes(slug)){console.error(slug+' is not one of the twelve: '+CASEFILES12_ORDER.join(' '));process.exit(2);}
  if(unpack){
    if(src||out)usage();
    const file=from?resolve(from):resolve(root,shardFile(slug)),shard=readShard(readFileSync(file,'utf8'));
    if(!shard){console.error(show(file)+' is still an empty placeholder');process.exit(1);}
    if(shard.slug!==slug){console.error(show(file)+' holds '+shard.slug+', not '+slug);process.exit(1);}
    const body=JSON.stringify(unpackShard(shard),null,2)+'\n';
    if(to){atomicWrite(resolve(to),body);console.error('unpacked '+slug+' -> '+to);}else process.stdout.write(body);
    return;
  }
  if(to||from)usage();
  const file=src?resolve(src,slug+'.json'):resolve(root,'.casework/cases',slug+'.json');
  let json;
  try{json=JSON.parse(readFileSync(file,'utf8'));}
  catch(e){console.error(slug+': cannot read '+show(file)+': '+e.message);process.exit(1);}
  const {errors,warnings}=validateCase(json,slug);
  for(const w of warnings)console.error('  warn  '+w);
  if(errors.length){for(const e of errors)console.error('  ERROR '+e);console.error(slug+': not packed ('+errors.length+' errors)');process.exit(1);}
  const shard=packCase(json);
  if(shard!==packCase(json)||!isDeepStrictEqual(unpackShard(shard),canonicalCase(json)))throw Error('internal: '+slug+' does not survive pack -> unpack');
  const dest=out?resolve(out):resolve(root,shardFile(slug));
  atomicWrite(dest,shard);
  console.log('packed '+slug+' -> '+show(dest)+' ('+Buffer.byteLength(shard)+' bytes'+(warnings.length?', '+warnings.length+' warnings':'')+')');
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))main(process.argv.slice(2));
