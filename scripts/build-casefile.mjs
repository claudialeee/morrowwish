// Build packaged casefiles (start/a/b pages, hashes, pairing codes, gzip payload)
// from a case spec module, using the published c15 pages as the baseline template.
// Usage: node scripts/build-casefile.mjs <spec.mjs> [...more specs]
// Emits/updates src/casefiles-payload-27.js with one gzip-base64 entry per slug.
import {CASEFILES_CONTENT} from "../src/casefiles-content.js";
import {gunzipSync, gzipSync} from "node:zlib";
import {readFileSync, writeFileSync, existsSync} from "node:fs";
import {pathToFileURL} from "node:url";

const TEMPLATE_SLUG = 'c15';
const TEMPLATE_PREFIX = 'editorial-20261218-v3:mw24-20261218-c15-adapt-v1:';

function fnv(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return(h>>>0).toString(16).padStart(8,'0')}
// Deterministic ids/codes so rebuilds do not churn the payload diff.
function detHex(seed,len){let out='';let i=0;while(out.length<len){out+=fnv(seed+'#'+(i++));}return out.slice(0,len)}
function detCode(seed){const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';const h=detHex(seed,12);let out='';for(let i=0;i<6;i++)out+=alphabet[parseInt(h.slice(i*2,i*2+2),16)%alphabet.length];return out}

function templatePages(){
  const entry=CASEFILES_CONTENT.cases[TEMPLATE_SLUG];
  return JSON.parse(gunzipSync(Buffer.from(entry.gzip,'base64')).toString('utf8'));
}

function buildQuestion(spec,caseId,stageIdx,role){
  if(!spec)return null;
  const mk=(kind,texts,correct)=>{
    const opts=texts.map((text,n)=>({id:detHex(caseId+'|'+stageIdx+'|'+role+'|'+kind+'|'+n+'|'+text,9),text}));
    const check=fnv(caseId+'|'+stageIdx+'|'+role+'|'+kind+'|'+opts[correct].id);
    // Guarantee exactly one option resolves.
    const matches=opts.filter(o=>fnv(caseId+'|'+stageIdx+'|'+role+'|'+kind+'|'+o.id)===check);
    if(matches.length!==1)throw new Error('hash collision for '+caseId+'/'+stageIdx+'/'+role+'/'+kind);
    return {opts,check};
  };
  const a=mk('a',spec.answers,spec.correctA), r=mk('r',spec.reasons,spec.correctR);
  return {prompt:spec.prompt,why:spec.why||'哪项证据最能支持这个判断？',partnerPrompt:spec.partnerPrompt||'',
    hint:spec.hint,checkA:a.check,answers:a.opts,checkR:r.check,reasons:r.opts};
}

function buildRoleData(spec,role){
  const other=role==='A'?'B':'A';
  const caseId=spec.id;
  const sendCode=(r,i)=>detCode(spec.slug+'|'+r+'|'+i+'|send');
  const stages=spec.stages.map((st,i)=>{
    const side=st[role];
    const hasQ=(role==='A'&&i===0)||(role==='B'&&i===1)||i===2;
    const receives=(role==='B'&&i===0)||(role==='A'&&i===1)||i===2;
    const sends=(role==='A'&&i===0)||(role==='B'&&i===1)||i===2;
    return {
      goal:st.goal,
      card:{title:side.cardTitle,body:side.body,kind:'record'},
      question:hasQ?buildQuestion(side.question,caseId,i,role):null,
      send:sends?sendCode(role,i):null,
      receiveHash:receives?fnv(caseId+'|'+i+'|receive|'+sendCode(other,i)):null,
      scene:st.goal
    };
  });
  const reveal=Buffer.from(JSON.stringify({ending:spec.ending,review:spec.review}),'utf8').toString('base64');
  return {id:caseId,title:spec.title,genre:spec.genre,hook:spec.hook,role,
    identity:spec.roles[role].identity,stages,reveal};
}

function validateSpec(spec){
  const need=k=>{if(!spec[k])throw new Error('spec missing '+k)};
  ['slug','id','title','genre','hook','roles','stages','ending','review'].forEach(need);
  if(spec.stages.length!==3)throw new Error('expected 3 stages');
  if(spec.review.length!==4)throw new Error('expected 4 review entries');
  spec.stages.forEach((st,i)=>{
    for(const role of ['A','B']){
      const side=st[role];
      if(!side?.cardTitle||!side?.body)throw new Error('stage '+i+' role '+role+' missing card');
      const hasQ=(role==='A'&&i===0)||(role==='B'&&i===1)||i===2;
      if(hasQ!==!!side.question)throw new Error('stage '+i+' role '+role+' question slot mismatch');
      if(side.question){
        const q=side.question;
        if(q.answers.length<2||q.reasons.length<2)throw new Error('stage '+i+' '+role+' needs options');
        if(q.answers[q.correctA]===undefined||q.reasons[q.correctR]===undefined)throw new Error('stage '+i+' '+role+' bad correct index');
      }
    }
  });
  // Review answers/reasons must quote the winning options verbatim.
  const slots=[[0,'A'],[1,'B'],[2,'A'],[2,'B']];
  slots.forEach(([i,role],ix)=>{
    const q=spec.stages[i][role].question,entry=spec.review[ix];
    const compact=s=>String(s||'').normalize('NFKC').replace(/[\s，。！？、,.!?；;：:]/g,'');
    if(compact(entry.answer)!==compact(q.answers[q.correctA]))throw new Error('review['+ix+'] answer not verbatim');
    if(compact(entry.reason)!==compact(q.reasons[q.correctR]))throw new Error('review['+ix+'] reason not verbatim');
    if(compact(entry.prompt)!==compact(q.prompt))throw new Error('review['+ix+'] prompt not verbatim');
    if(!entry.explain?.trim())throw new Error('review['+ix+'] missing explain');
  });
}

function dataLine(d){
  return 'const DATA='+JSON.stringify(d).replace(/</g,'\\u003c')+';';
}

function buildRolePage(templateHtml,spec,role){
  const d=buildRoleData(spec,role);
  let html=templateHtml;
  html=html.replace(/<title>[^<]*<\/title>/,'<title>'+spec.title+' · '+(role==='A'?'A端':'B端')+'</title>');
  const m=/const DATA\s*=\s*\{[\s\S]*?\};(?=\r?\n)/.exec(html);
  if(!m)throw new Error('template DATA not found');
  html=html.slice(0,m.index)+dataLine(d)+html.slice(m.index+m[0].length);
  html=html.split(TEMPLATE_PREFIX).join('mw28-20261219-'+spec.slug+'-v1:');
  // Replace the template's baked hero palette (c15 art) with this case's own.
  html=html.replace(/<style data-studio-palette>:root\{[^<]*?\}<\/style>/,
    '<style data-studio-palette>:root{--room-glow:'+(spec.roomGlow||'#50343b')+';--case-focus:'+(spec.caseFocus||'50% 50%')+';'+(spec.artUrl?'--case-art:url("'+spec.artUrl+'");':'')+'}</style>');
  html=html.replace(/const RECONSTRUCTIONS=\{[\s\S]*?\};/,'const RECONSTRUCTIONS={};');
  return html;
}

function buildStartPage(templateHtml,spec){
  let html=templateHtml;
  html=html.replace(/<title>[^<]*<\/title>/,'<title>'+spec.title+' · 选角色</title>');
  html=html.replace(/--room-glow:#[0-9a-fA-F]{3,8}/,'--room-glow:'+(spec.roomGlow||'#50343b'));
  html=html.replace(/--case-focus:[^;]*/,'--case-focus:'+(spec.caseFocus||'50% 50%'));
  if(spec.artUrl){
    html=html.replace(/--case-art:url\("[^"]*"\)/,'--case-art:url("'+spec.artUrl+'")');
    html=html.replace(/<body class="[^"]*"/,'<body class="art-present"');
  }else{
    html=html.replace(/--case-art:url\("[^"]*"\);/,'');
    html=html.replace(/<body class="[^"]*"/,'<body class="no-art"');
  }
  html=html.replace(/<div class="index">案卷 \d+<\/div>/,'<div class="index">案卷 '+spec.id+'</div>');
  html=html.replace(/<div class="eyebrow">[^<]*<\/div>/,'<div class="eyebrow">对桌案卷　/　'+spec.genre+'</div>');
  html=html.replace(/<h1>[^<]*<\/h1>/,'<h1>'+spec.title+'</h1>');
  html=html.replace(/<p class="prelude">[^<]*<\/p>/,'<p class="prelude">'+spec.hook+'</p>');
  // Role name leaves.
  html=html.replace(/<span class="index-mini">甲本　A<\/span><b>[^<]*<\/b>/,'<span class="index-mini">甲本　A</span><b>'+spec.roles.A.name+'</b>');
  html=html.replace(/<span class="index-mini">乙本　B<\/span><b>[^<]*<\/b>/,'<span class="index-mini">乙本　B</span><b>'+spec.roles.B.name+'</b>');
  html=html.replace(/<a href="\/casefiles\/library\/">返回[^<]*<\/a>/,'<a href="/casefiles/library/">返回案卷目录</a>');
  return html;
}

export function buildCase(spec){
  validateSpec(spec);
  const tpl=templatePages();
  const pages={
    'start.html':buildStartPage(tpl['start.html'],spec),
    'a.html':buildRolePage(tpl['a.html'],spec,'A'),
    'b.html':buildRolePage(tpl['b.html'],spec,'B')
  };
  return gzipSync(Buffer.from(JSON.stringify(pages),'utf8'),{level:9}).toString('base64');
}

const PAYLOAD_FILE=new URL('../src/casefiles-payload-27.js',import.meta.url).pathname;

async function main(){
  const specPaths=process.argv.slice(2);
  if(!specPaths.length){console.error('usage: node scripts/build-casefile.mjs <spec.mjs> [...]');process.exit(1)}
  let existing={};
  if(existsSync(PAYLOAD_FILE)){
    const m=/CASEFILES_PAYLOAD_27 = (\{[\s\S]*\});/.exec(readFileSync(PAYLOAD_FILE,'utf8'));
    if(m)existing=JSON.parse(m[1]);
  }
  for(const p of specPaths){
    const spec=(await import(pathToFileURL(p).href)).default;
    existing[spec.slug]=buildCase(spec);
    console.log('built',spec.slug,spec.title,(existing[spec.slug].length/1024).toFixed(1)+'KB base64');
  }
  writeFileSync(PAYLOAD_FILE,'export const CASEFILES_PAYLOAD_27 = '+JSON.stringify(existing)+';\n');
  console.log('wrote',PAYLOAD_FILE,'slugs:',Object.keys(existing).join(','));
}
main();
