// Twelve-case role pages keep a player's progress across re-packs of the case.
// Runs the real in-page player (from CASEFILES_VIEWS.selectedPage) in a vm with a small
// fake DOM and an in-memory localStorage, then re-packs the case with edits and reloads.
//   node scripts/test-casefiles12-save.mjs
// npm run check (and the PR merge-gate) run it through scripts/test-casefiles-access.mjs.
import vm from 'node:vm';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import * as pack from './casefiles12-pack.mjs';
import {CASEFILES_VIEWS} from '../src/casefiles-views.js';

const fnv=s=>{let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return(h>>>0).toString(16).padStart(8,'0')};

// ---------------------------------------------------------------- fake DOM
class Node{
  constructor(tag){this.tagName=tag.toUpperCase();this.children=[];this.attrs={};this.style={};this.className='';this.id='';this._text='';this.value='';this.checked=false;this.disabled=false;
    this.classList={add:c=>{if(!this.cls().includes(c))this.className=(this.className+' '+c).trim();},remove:c=>{this.className=this.cls().filter(x=>x!==c).join(' ');},
      toggle:(c,on)=>{(on??!this.cls().includes(c))?this.classList.add(c):this.classList.remove(c);},contains:c=>this.cls().includes(c)};}
  cls(){return this.className.split(/\s+/).filter(Boolean);}
  get textContent(){return this._text+this.children.map(c=>c.textContent).join('');}
  set textContent(t){this._text=String(t);this.children=[];}
  append(...n){for(const x of n)this.children.push(typeof x==='string'?text(x):x);}
  prepend(...n){this.children.unshift(...n);}
  replaceChildren(...n){this.children=[];this._text='';this.append(...n);}
  get childElementCount(){return this.children.filter(c=>c instanceof Node).length;}
  setAttribute(k,v){this.attrs[k]=String(v);}
  getAttribute(k){return this.attrs[k]??null;}
  scrollIntoView(){} focus(){}
  getBoundingClientRect(){return {top:0,bottom:0,left:0,right:0,width:0,height:0};}
  get offsetHeight(){return 0;}
  walk(f){for(const c of this.children)if(c instanceof Node){if(f(c))return c;const r=c.walk(f);if(r)return r;}return null;}
  all(f){const out=[];this.walk(c=>{if(f(c))out.push(c);return false;});return out;}
  querySelector(sel){
    const m=/^input\[name="(\w+)"\]:checked$/.exec(sel);
    if(m)return this.walk(c=>c.tagName==='INPUT'&&c.name===m[1]&&c.checked);
    if(sel.startsWith('.'))return this.walk(c=>c.cls().includes(sel.slice(1)));
    throw Error('fake DOM: unsupported selector '+sel);
  }
}
const text=t=>({textContent:String(t)});

// One page load of role `role` of case `d` against storage `ls` (a Map, shared across reloads).
// broken: 'calls' makes every storage call throw; 'access' makes reading localStorage itself throw;
// 'notes' makes only writes of the notes key throw (a full quota hit between the two writes).
// old: extra rows {version: 'qk qk ...'} added to the page's table of earlier live versions.
function load(d,role,ls,broken,old){
  const html=CASEFILES_VIEWS.selectedPage(pack.canonicalCase(d),role==='A'?'a.html':'b.html');
  let src=/<script>\n([\s\S]*?)\n<\/script>/.exec(html)[1];
  if(old)src=src.replace(/^const DATA=(.*);$/m,(m,j)=>{const D=JSON.parse(j);return 'const DATA='+JSON.stringify({...D,old:{...D.old,...old}})+';';});
  const body=new Node('body'),mk=(tag,id,cls='')=>{const n=new Node(tag);n.id=id;n.className=cls;body.append(n);return n;};
  for(const [tag,id,cls] of [['nav','progress'],['section','task'],['section','ask'],['div','desk'],['div','verdict'],['textarea','notes'],['button','reset'],['div','','col-ev']])mk(tag,id,cls);
  const localStorage={getItem:k=>ls.has(k)?ls.get(k):null,setItem:(k,v)=>{ls.set(k,String(v));},removeItem:k=>{ls.delete(k);},key:n=>[...ls.keys()][n]??null,get length(){return ls.size;}};
  const document={getElementById:id=>body.walk(c=>c.id===id),querySelector:s=>body.querySelector(s),createElement:t=>new Node(t),createTextNode:text,documentElement:{scrollHeight:0}};
  const boom=()=>{throw Error('storage disabled');};
  if(broken==='calls')Object.assign(localStorage,{getItem:boom,setItem:boom,removeItem:boom,key:boom});
  if(broken==='notes'){const set=localStorage.setItem;localStorage.setItem=(k,v)=>k.endsWith(':notes')?boom():set(k,v);}
  const ctx={document,matchMedia:()=>({matches:false}),addEventListener(){},scrollY:0,innerHeight:800,scrollTo(){},confirm:()=>true,
    TextDecoder,atob,Uint8Array,URLSearchParams,console};
  Object.defineProperty(ctx,'localStorage',broken==='access'?{get:boom}:{value:localStorage});
  ctx.window=ctx;vm.createContext(ctx);
  vm.runInContext(src,ctx,{filename:d.slug+'/'+role});
  const DATA=vm.runInContext('DATA',ctx),$=id=>document.getElementById(id);
  const pre=(i,k)=>DATA.slug+'|'+i+'|'+DATA.role+'|'+(DATA.fmt===2?'q'+k+'|':'');
  return {DATA,$,
    // Pick the right (or a wrong) option for question k of the current act; v1 k: 0 = answer, 1 = reason.
    pick(i,k,right=true){
      const form=$('quiz'),name=DATA.fmt===2?'q'+k:k?'r':'a',q=DATA.fmt===2?DATA.acts[i].questions[k]:DATA.acts[i].question;
      const opts=form.all(c=>c.tagName==='INPUT'&&c.name===name);
      const good=o=>DATA.fmt===2?fnv(pre(i,k)+o.value)===q.check:fnv(pre(i,k)+name+'|'+o.value)===(k?q.checkR:q.checkA);
      const o=opts.find(x=>good(x)===right);o.checked=true;
    },
    submit(){$('quiz').onsubmit({preventDefault(){}});},
    next(){$('next').onclick();},
    open(){$('openReveal').onclick();},
    tab(i){$('progress').children[i].onclick();},
    reset(){$('reset').onclick();},
    typeNotes(t){$('notes').value=t;$('notes').oninput();},
    notes:()=>$('notes').value,
    locked:()=>$('progress').children.map(b=>b.disabled),
    active:()=>$('progress').children.findIndex(b=>b.cls().includes('active')),
    solved:()=>!!$('solvedLine'),
    // v2: question k of the shown act is answered (its options are gone); v1: the act's form is gone.
    answered:k=>!!$('solvedLine')||(DATA.fmt===2&&$('q'+k).all(c=>c.cls().includes('choice')).length===0),
    misses:()=>($('feedback')||{textContent:''}).textContent,
    reveal:()=>$('verdict').childElementCount>0,
    hintsShown:()=>($('hintText')?$('hintText').children.length:0)
  };
}

// ---------------------------------------------------------------- cases
const v2case=pack.unpackShard(readFileSync(new URL('../'+pack.shardFile('c22'),import.meta.url),'utf8'));
assert.equal(pack.formatOf(v2case),2);
// A v1 case (one answer + one reason per act) built from the same material, for the older format.
function toV1(d){
  const c=structuredClone(d);
  for(const a of c.acts)for(const r of ['A','B']){const [q0,q1]=a[r].questions;delete a[r].questions;
    a[r].question={prompt:q0.prompt,why:q1.prompt,answers:q0.options,reasons:q1.options,hints:['提示甲','提示乙'],explain:q0.explain};}
  c.reveal={ending:c.reveal.ending,relations:[{who:'甲 · 乙',text:'旧识'}],timeline:[{when:'当夜',what:'出事'}],motive:'动机',foreshadow:c.reveal.foreshadow||[]};
  return c;
}
const v1case=toV1(v2case);
assert.equal(pack.formatOf(v1case),1);
const edit=(d,f)=>{const c=structuredClone(d);f(c);return c;};
const unrelated=c=>{c.acts[2].B.card.body+='（补一句）';c.lead+='。';};          // partner's card and the case lead
const q=(i,k)=>c=>{const s=c.acts[i].A;if(s.questions)s.questions[k].prompt+='？';else s.question[k?'why':'prompt']+='？';};

// Play act 1 fully, move to act 2, answer its first question (v1: one wrong try + one hint), write a note.
function play(d){
  const ls=new Map(),p=load(d,'A',ls);
  p.pick(0,0);p.pick(0,1);p.submit();assert.ok(p.solved(),'act 1 solved');p.next();
  if(p.DATA.fmt===2){p.pick(1,0);p.pick(1,1,false);p.submit();assert.ok(p.answered(0)&&!p.answered(1),'act 2: first question locked in');}
  else{p.pick(1,0,false);p.pick(1,1);p.submit();p.$('hintBtn').onclick();assert.equal(p.hintsShown(),1);}
  p.typeNotes('笔记：周嫂的话对不上');
  return ls;
}
export function runSaveCheck(){
const results=[];
const check=(name,f)=>{try{f();results.push(['PASS',name]);}catch(e){results.push(['FAIL',name+'\n      '+String(e.message).split('\n')[0]+(e.actual!==undefined?'  (got '+JSON.stringify(e.actual)+', want '+JSON.stringify(e.expected)+')':'')]);}};

for(const [fmt,base] of [['v2',v2case],['v1',v1case]]){
  check(fmt+': same case, reload keeps everything',()=>{
    const ls=play(base),p=load(base,'A',ls);
    assert.deepEqual(p.locked(),[false,false,true]);assert.equal(p.active(),1);assert.equal(p.notes(),'笔记：周嫂的话对不上');
    if(fmt==='v2')assert.ok(p.answered(0)&&!p.answered(1));else assert.equal(p.hintsShown(),1);
  });
  check(fmt+': unrelated edit (partner card, lead) keeps progress and notes',()=>{
    const ls=play(base),p=load(edit(base,unrelated),'A',ls);
    assert.deepEqual(p.locked(),[false,false,true],'act 2 still unlocked');assert.equal(p.active(),1,'still on act 2');
    assert.equal(p.notes(),'笔记：周嫂的话对不上','notes survive');
    if(fmt==='v2')assert.ok(p.answered(0)&&!p.answered(1),'act 2 first answer kept');else assert.equal(p.hintsShown(),1,'act 2 hint kept');
    p.tab(0);assert.ok(p.solved(),'act 1 still solved');
  });
  check(fmt+': editing one act-2 question resets only that question',()=>{
    const ls=play(base),p=load(edit(base,q(1,0)),'A',ls);
    assert.deepEqual(p.locked(),[false,false,true]);assert.equal(p.active(),1);assert.equal(p.notes(),'笔记：周嫂的话对不上');
    if(fmt==='v2')assert.ok(!p.answered(0),'edited question is open again');else assert.equal(p.hintsShown(),0,'edited question starts over');
    p.tab(0);assert.ok(p.solved(),'act 1 untouched');
  });
  check(fmt+': editing an act-1 question re-locks later acts until it is answered again',()=>{
    const ls=play(base),p=load(edit(base,q(0,0)),'A',ls);
    assert.deepEqual(p.locked(),[false,true,true],'later acts locked while act 1 is open');assert.equal(p.active(),0,'lands on act 1');assert.equal(p.notes(),'笔记：周嫂的话对不上');
    assert.ok(!p.solved(),'act 1 open again');
    if(fmt==='v2'){assert.ok(!p.answered(0)&&p.answered(1),'only the edited question of act 1 is open');p.pick(0,0);}
    else{p.pick(0,0);p.pick(0,1);}
    p.submit();assert.ok(p.solved());p.next();
    if(fmt==='v2')assert.ok(p.answered(0)&&!p.answered(1),'act 2 progress was kept behind the lock');else assert.equal(p.hintsShown(),1);
  });
  check(fmt+': recap closes when an answered question is edited, and comes back the same way',()=>{
    const ls=new Map();let p=load(base,'A',ls);
    for(let i=0;i<3;i++){p.pick(i,0);p.pick(i,1);p.submit();if(i<2)p.next();}
    p.open();assert.ok(p.reveal());
    p=load(base,'A',ls);assert.ok(p.reveal(),'recap survives reload');
    p=load(edit(base,q(2,1)),'A',ls);
    assert.ok(!p.reveal(),'recap hidden while act 3 has an open question');assert.deepEqual(p.locked(),[false,false,false]);assert.equal(p.active(),2);
    p.pick(2,1);if(fmt==='v1')p.pick(2,0);p.submit();assert.ok(p.solved()&&!p.reveal(),'answering it again asks before reopening the recap');
    p.open();assert.ok(p.reveal());
    p=load(edit(edit(base,q(2,1)),q(0,0)),'A',ls);
    assert.ok(!p.reveal());assert.deepEqual(p.locked(),[false,true,true]);assert.equal(p.active(),0);
  });
  check(fmt+': the other book keeps its own progress and notes',()=>{
    const ls=play(base),b=load(base,'B',ls);
    assert.equal(b.notes(),'');assert.deepEqual(b.locked(),[false,true,true]);
  });
  check(fmt+': reset clears progress and notes for good',()=>{
    const ls=play(base);let p=load(base,'A',ls);p.reset();
    p=load(base,'A',ls);assert.equal(p.notes(),'');assert.deepEqual(p.locked(),[false,true,true]);assert.ok(!p.solved());
  });
}

// ---------------------------------------------------------------- migration from the per-version key
const probe=load(v2case,'A',new Map()).DATA;
const oldKey=(v,r='A')=>'mw12:'+probe.id+':'+v+':'+r,newKey='mw12:'+probe.id+':A';
// An old-format save: act 1 solved, act 2 half done (v2: first question right; v1: one hint open).
const oldBlob={v:1,unlocked:1,solved:[true,false,false],hints:[0,1,0],wrong:[0,2,0],parts:[[true,true],[true,false],[false,false]],misses:[[0,0],[0,1],[0,0]],reveal:false,notes:'旧笔记'};
const act2Kept=p=>p.DATA.fmt===2?p.answered(0)&&!p.answered(1):p.hintsShown()===1&&!p.solved();
for(const [fmt,base] of [['v2',v2case],['v1',v1case]]){
  const v=load(base,'A',new Map()).DATA.v;
  check(fmt+' migration: an old save of this exact case carries over, then survives an edit',()=>{
    const ls=new Map([[oldKey(v),JSON.stringify(oldBlob)]]);
    let p=load(base,'A',ls);
    assert.deepEqual(p.locked(),[false,false,true],'old save restored');assert.equal(p.active(),1);assert.ok(act2Kept(p),'act 2 state carried');assert.equal(p.notes(),'旧笔记');
    assert.ok(!ls.has(oldKey(v)),'old key removed once migrated');
    p=load(edit(base,unrelated),'A',ls);
    assert.deepEqual(p.locked(),[false,false,true],'migrated progress survives an unrelated edit');assert.ok(act2Kept(p));assert.equal(p.notes(),'旧笔记','notes kept after an edit');
    p=load(edit(base,q(1,0)),'A',ls);assert.ok(!act2Kept(p),'only the edited question resets');p.tab(0);assert.ok(p.solved());
  });
  check(fmt+' migration: an old save of an earlier version gives its notes, keeps its answers stored, and is never merged again',()=>{
    const ls=new Map([[oldKey('123456'),JSON.stringify(oldBlob)]]);
    const p=load(base,'A',ls);
    assert.equal(p.notes(),'旧笔记','old notes carried over');assert.deepEqual(p.locked(),[false,true,true]);assert.ok(!p.solved());
    assert.ok(ls.has(oldKey('123456')),'an earlier version\'s save is kept, not deleted');p.typeNotes('新笔记');
    const again=load(base,'A',ls);assert.equal(again.notes(),'新笔记','and never merged again');assert.deepEqual(again.locked(),[false,true,true]);
    again.reset();assert.ok(!ls.has(oldKey('123456')),'reset drops it');
  });
}
check('migration: runs once; an old-format key written later (an old open tab) is never merged',()=>{
  const ls=new Map([[oldKey(probe.v),JSON.stringify(oldBlob)]]);
  let p=load(v2case,'A',ls);p.typeNotes('新笔记');
  ls.set(oldKey(probe.v),JSON.stringify({...oldBlob,unlocked:2,parts:[[true,true],[true,true],[true,false]],notes:'旧标签页'}));
  p=load(v2case,'A',ls);assert.equal(p.notes(),'新笔记','no re-merge of notes');assert.deepEqual(p.locked(),[false,false,true],'no re-merge of progress');
  p.reset();assert.ok(!ls.has(oldKey(probe.v)),'reset clears old-format keys too');
  p=load(v2case,'A',ls);assert.equal(p.notes(),'');assert.deepEqual(p.locked(),[false,true,true]);
});
check('migration: book A\'s old save never feeds book B',()=>{
  const ls=new Map([[oldKey(probe.v,'A'),JSON.stringify(oldBlob)],[oldKey('55','A'),JSON.stringify(oldBlob)]]);
  const b=load(v2case,'B',ls);
  assert.equal(b.notes(),'');assert.deepEqual(b.locked(),[false,true,true]);assert.ok(ls.has(oldKey(probe.v,'A')),'A\'s old save left for A');
});
check('reset leaves blank, version-free progress and notes keys',()=>{
  const ls=play(v2case);load(v2case,'A',ls).reset();
  assert.deepEqual([...ls.keys()].sort(),[newKey,newKey+':notes']);assert.equal(ls.get(newKey+':notes'),'');
  const s=JSON.parse(ls.get(newKey));assert.ok(s.unlocked===0&&s.reveal===false&&Object.keys(s.q).length===6&&Object.values(s.q).every(x=>x.s===false&&x.m===0));
});
// Saves of earlier live versions: answers carry wherever that version's question is unchanged.
check('migration: an earlier live version\'s save carries exactly its unchanged questions, the rest kept aside',()=>{
  const page=r=>load(v2case,r,new Map()).DATA,qkOf=D=>D.acts.flatMap(a=>a.questions.map(x=>fnv(JSON.stringify([x.prompt,x.options,x.check]))));
  // Real earlier versions of c22 that share some questions with it, if any; plus two synthetic earlier
  // versions built from the current questions (act 3 changed; act 2's second question changed), so the
  // check never depends on how much of the case a rewrite kept.
  const synth=qk=>({'101':qk.map((h,j)=>j>=4?'0000000'+j:h).join(' '),'102':qk.map((h,j)=>j===3?'00000003':h).join(' ')});
  const pick=[];for(const r of ['A','B']){const D=page(r),qk=qkOf(D),old={...D.old,...synth(qk)};for(const [v,t] of Object.entries(old)){const row=t.split(' '),keep=qk.map((h,j)=>row[j]===h);
    if(v!==D.v&&keep.some(Boolean)&&!keep.every(Boolean))pick.push({r,v,row,qk,keep,extra:synth(qk)});}}
  assert.ok(pick.length>0,'some earlier version of c22 changed only some questions');
  pick.sort((x,y)=>(x.v in x.extra)-(y.v in y.extra));
  for(const {r,v,row,qk,keep,extra} of [...pick.filter(x=>!(x.v in x.extra)).slice(0,3),...pick.filter(x=>x.v in x.extra)]){
    const all={v:1,unlocked:2,solved:[true,true,true],hints:[0,0,0],wrong:[0,0,0],parts:[[true,true],[true,true],[true,true]],misses:[[1,1],[1,1],[1,1]],reveal:true,notes:'旧'+v};
    const blank={v:1,unlocked:0,parts:[[false,false],[false,false],[false,false]],misses:[[0,0],[0,0],[0,0]],notes:'今'};
    const ls=new Map([[oldKey(probe.v,r),JSON.stringify(blank)],[oldKey(v,r),JSON.stringify(all)]]),p=load(v2case,r,ls,undefined,extra),id=r+'@'+v;
    const saved=JSON.parse(ls.get('mw12:'+probe.id+':'+r)).q;
    assert.deepEqual(qk.map(h=>saved[h].s),keep,id+': exactly the unchanged questions are answered');
    assert.ok(row.every((h,j)=>keep[j]||saved[h]&&saved[h].s===true),id+': answers to since-changed questions are kept aside');
    const open=keep.findIndex((x,j)=>!(x&&keep[j^1])),act=open<0?3:open>>1;
    assert.deepEqual(p.locked(),[0,1,2].map(i=>i>Math.min(act,2)),id+': acts open up to the first changed one');assert.equal(p.reveal(),act===3);
    assert.equal(p.notes(),'今\n\n旧'+v,id+': this version\'s notes first');
    assert.ok(!ls.has(oldKey(v,r))&&!ls.has(oldKey(probe.v,r)),id+': both converted saves removed');
  }
});
check('migration: a converted save whose notes did not fit the box is kept',()=>{
  const D=load(v2case,'A',new Map()).DATA,v=Object.keys(D.old).find(x=>x!==D.v);assert.ok(v,'an earlier live version exists');
  const ls=new Map([[oldKey(probe.v),JSON.stringify({...oldBlob,notes:'甲'.repeat(3000)})],[oldKey(v),JSON.stringify({...oldBlob,notes:'乙'.repeat(2000)})]]);
  const p=load(v2case,'A',ls);assert.equal(p.notes().length,4000);
  assert.ok(!ls.has(oldKey(probe.v)),'the save whose notes fit is removed');assert.ok(ls.has(oldKey(v)),'the one cut short stays');
  assert.equal(load(v2case,'A',ls).notes(),p.notes(),'and is not merged again');
});
check('a reverted edit, or an older open tab, keeps answers given on the other version',()=>{
  const ls=play(v2case);
  let p=load(edit(v2case,q(1,0)),'A',ls);assert.ok(!p.answered(0));p.typeNotes('改版时的笔记');
  p=load(v2case,'A',ls);assert.ok(p.answered(0),'answer restored when the edit is reverted');assert.equal(p.notes(),'改版时的笔记');
  const old=load(v2case,'A',ls),fresh=load(edit(v2case,q(1,1)),'A',ls);
  fresh.pick(1,1);fresh.submit();assert.ok(fresh.solved(),'new tab: act 2 solved on the edited question');
  old.typeNotes('旧标签页还开着');
  p=load(edit(v2case,q(1,1)),'A',ls);assert.ok(p.solved(),'the old tab saving did not wipe the new answer');assert.equal(p.notes(),'旧标签页还开着');
});
check('migrated notes: this case first within the box, and a failed notes write retries next visit',()=>{
  const long=c=>({...oldBlob,notes:c.repeat(3000)}),ls=new Map([[oldKey('77'),JSON.stringify(long('乙'))],[oldKey(probe.v),JSON.stringify(long('甲'))]]);
  let p=load(v2case,'A',ls);assert.equal(p.notes(),'甲'.repeat(3000)+'\n\n'+'乙'.repeat(998),'this exact case first, cut at 4000');
  const ls2=new Map([[oldKey(probe.v),JSON.stringify(oldBlob)]]);
  p=load(v2case,'A',ls2,'notes');assert.equal(p.notes(),'旧笔记');assert.ok(ls2.has(oldKey(probe.v)),'notes write failed: old save kept');
  assert.ok(ls2.has('mw12:'+probe.id+':A')&&!ls2.has('mw12:'+probe.id+':A:notes'));
  p=load(v2case,'A',ls2);assert.equal(p.notes(),'旧笔记','notes come back on the next visit');assert.deepEqual(p.locked(),[false,false,true],'progress kept');
  assert.equal(ls2.get('mw12:'+probe.id+':A:notes'),'旧笔记','then migrated');assert.ok(ls2.has(oldKey(probe.v)),'the old save stays: this visit did not use its answers');
});
check('a reverted edit after 60 set-aside answers still restores the newest one',()=>{
  const ls=play(v2case),k='mw12:'+probe.id+':A',s=JSON.parse(ls.get(k));
  const older={};for(let i=0;i<70;i++)older['f'+i.toString(16).padStart(7,'0')]={s:true,m:0}; // set aside earlier, so stored first
  ls.set(k,JSON.stringify({...s,q:{...older,...s.q},o:Object.keys(older).join(' ')}));
  let p=load(edit(v2case,q(1,0)),'A',ls);assert.ok(!p.answered(0));
  p=load(v2case,'A',ls);assert.ok(p.answered(0),'newest set-aside answer kept under the cap');
  assert.ok(Object.keys(JSON.parse(ls.get(k)).q).length<=66,'set-aside entries capped');
});
check('an all-digit key set aside last is still the newest under the cap',()=>{
  // Object.keys lists integer-like keys such as "12345678" first, whatever order they were added in.
  const ls=play(v2case),k='mw12:'+probe.id+':A',s=JSON.parse(ls.get(k)),older={},o=[];
  for(let i=0;i<70;i++){const h='f'+i.toString(16).padStart(7,'0');older[h]={s:true,m:0};o.push(h);}
  older['12345678']={s:true,m:2};o.push('12345678');
  ls.set(k,JSON.stringify({...s,q:{...older,...s.q},o:o.join(' ')}));
  load(v2case,'A',ls);const got=JSON.parse(ls.get(k));
  assert.deepEqual(got.q['12345678'],{s:true,m:2},'newest set-aside entry kept');assert.ok(!got.q.f0000000,'oldest dropped');
  assert.equal(got.o.split(' ').at(-1),'12345678','still listed newest');
});
check('a save from before the order field keeps its newest set-aside answer',()=>{
  const ls=play(v2case),k='mw12:'+probe.id+':A',s=JSON.parse(ls.get(k)),older={};delete s.o;
  for(let i=0;i<70;i++)older['f'+i.toString(16).padStart(7,'0')]={s:true,m:0};
  older.abcdef12={s:true,m:1}; // stored last, no o: Object.keys order is all there is
  ls.set(k,JSON.stringify({...s,q:{...older,...s.q}}));
  load(v2case,'A',ls);const got=JSON.parse(ls.get(k));
  assert.deepEqual(got.q.abcdef12,{s:true,m:1},'newest kept');assert.ok(!got.q.f0000000,'oldest dropped');
});
check('storage that throws, or is missing, never breaks the page',()=>{
  for(const broken of ['calls','access']){
    const p=load(v2case,'A',new Map(),broken);
    assert.deepEqual(p.locked(),[false,true,true]);p.pick(0,0);p.pick(0,1);p.submit();assert.ok(p.solved(),broken+': still playable');p.typeNotes('x');p.reset();
  }
});
check('migration: malformed old or new saves never break the page',()=>{
  const bad=['{bad','null','[]','"text"','7',JSON.stringify({v:1,unlocked:'9',parts:'x',misses:5,solved:{},hints:null,notes:7,reveal:'yes'}),JSON.stringify({v:2,q:[1,2],unlocked:-3}),JSON.stringify({v:2,q:{zz:null},notes:{}}),JSON.stringify({v:2,q:{},o:7}),JSON.stringify({v:2,q:{},o:'__proto__ constructor'})];
  for(const s of bad){
    for(const k of [oldKey(probe.v),oldKey('99'),'mw12:'+probe.id+':A','mw12:'+probe.id+':A:notes']){
      const p=load(v2case,'A',new Map([[k,s]]));
      assert.ok(p.locked()[1]&&p.locked()[2],'nothing unlocked from '+k+' = '+s);assert.equal(typeof p.notes(),'string');
    }
  }
});

for(const [r,n] of results)if(r==='FAIL'||process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))console.log(r+'  '+n);
const failed=results.filter(([r])=>r==='FAIL').length;
console.log(failed?'casefiles12 save: '+failed+' of '+results.length+' checks failed.':'casefiles12 save: all '+results.length+' progress-keeping checks pass (per-question keys, version-free notes, one-time migration, act and recap coherence, reset, broken storage).');
if(failed)process.exit(1);
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))runSaveCheck();
