// Export exactly what each player sees, from the shared renderer's real pages.
// node docs/casefiles12-handoff/tools/export.mjs <slug> <round>  (reads .casework/cases/<slug>.json) -> .casework/play/<slug>-r<round>/{a/A.txt,b/B.txt,judge/reveal.txt}, key in .casework/qa/keys/
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {buildCase} from '../scripts/casefiles12-pack.mjs';
const [slug,round]=process.argv.slice(2);
const json=JSON.parse(readFileSync('.casework/cases/'+slug+'.json','utf8'));
const {pages}=buildCase(json);
const fnv=s=>{let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return(h>>>0).toString(16).padStart(8,'0')};
const L='ABCD',base='.casework/play/'+slug+'-r'+round,key={};
const strip=h=>h.replace(/<[^>]+>/g,'').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/&#39;/g,"'");
const start=pages['start.html'];
const lead=strip((/<p class="lead"[^>]*>([\s\S]*?)<\/p>/.exec(start)||[])[1]||json.lead);
const rule=strip((/<p class="rule"[^>]*>([\s\S]*?)<\/p>/.exec(start)||[])[1]||'');
const roleCards=[...start.matchAll(/<a class="role-card[^"]*"[^>]*>([\s\S]*?)<\/a>/g)].map(m=>strip(m[1].replace(/<\/(b|span|small|strong)>/g,' $&')).replace(/\s+/g,' ').trim());
let D;
for(const role of ['A','B']){
  const html=pages[role.toLowerCase()+'.html'];
  D=JSON.parse(/const DATA=(\{.*?\});\n/s.exec(html)[1]);
  const out=['【选角页】','《'+json.title+'》 '+json.genre,lead,...roleCards.map(x=>'· '+x),rule,'',
    '【你的书页】你拿的是'+(role==='A'?'甲本':'乙本')+'：'+D.name+'（'+D.tag+'）。搭档是'+D.partner+'。',D.identity,''];
  D.acts.forEach((a,i)=>{
    out.push('==== '+['第一幕','第二幕','第三幕'][i]+'：'+a.title);if(a.scene)out.push(a.scene);
    out.push('【'+a.card.title+'】',a.card.body,'');
    const q=a.question;
    out.push('你要回答：'+q.prompt);q.answers.forEach((x,n)=>out.push('  '+L[n]+'. '+x.text));
    out.push(q.why);q.reasons.forEach((x,n)=>out.push('  '+L[n]+'. '+x.text));
    out.push('（卡住时可点开的提示，一次一条：1）'+q.hints[0]+'  2）'+q.hints[1]+'）','');
    const pre=D.slug+'|'+i+'|'+D.role+'|';
    const ai=q.answers.findIndex(x=>fnv(pre+'a|'+x.id)===q.checkA),ri=q.reasons.findIndex(x=>fnv(pre+'r|'+x.id)===q.checkR);
    if(ai<0||ri<0)throw Error('cannot resolve key '+role+(i+1));
    key[role+(i+1)]={answer:L[ai],reason:L[ri]};
  });
  out.push('（答对一题后，等搭档也答对，两人一起进下一幕；第三幕两人都答对后，一起看结案复盘。）');
  mkdirSync(base+'/'+role.toLowerCase(),{recursive:true});
  writeFileSync(base+'/'+role.toLowerCase()+'/'+role+'.txt',out.join('\n')+'\n');
}
const R=JSON.parse(Buffer.from(D.reveal,'base64').toString('utf8'));
const rv=['【结案复盘】','== 真相',R.ending,'','== 人物关系',...R.relations.map(x=>x.who+'：'+x.text),'','== 真实时间线',...R.timeline.map((x,i)=>(i+1)+'. '+x.when+'：'+x.what),'',
  '== 动机',R.motive,'','== 伏笔回收',...R.foreshadow.map(x=>x.clue+'（'+x.planted+'）：'+x.payoff),'','== 逐幕证据',
  ...R.review.flatMap(x=>[x.label,'  问：'+x.prompt,'  结论：'+x.answer,'  依据：'+x.reason,'  '+x.explain]),R.credit?'\n'+R.credit:''];
mkdirSync(base+'/judge',{recursive:true});writeFileSync(base+'/judge/reveal.txt',rv.join('\n')+'\n');
mkdirSync('.casework/qa/keys',{recursive:true});writeFileSync('.casework/qa/keys/'+slug+'-r'+round+'.json',JSON.stringify(key));
console.log(slug,'r'+round,'exported',JSON.stringify(key));
// Options-only probe file: every question's prompt and options, no cards, no story.
{
  const out=['下面是一部双人推理游戏里六道题的题面和选项，没有任何证物。'];
  for(const role of ['A','B']){
    const Dx=JSON.parse(/const DATA=(\{.*?\});\n/s.exec(pages[role.toLowerCase()+'.html'])[1]);
    Dx.acts.forEach((a,i)=>{const q=a.question;out.push('','['+role+(i+1)+'] '+q.prompt);q.answers.forEach((x,n)=>out.push('  '+L[n]+'. '+x.text));out.push('  '+q.why);q.reasons.forEach((x,n)=>out.push('  '+L[n]+'. '+x.text));});
  }
  mkdirSync(base+'/probe',{recursive:true});writeFileSync(base+'/probe/options.txt',out.join('\n')+'\n');
}
