// Twelve-case role pages keep a player's progress across re-packs of the case.
// Runs the real in-page player (from CASEFILES_VIEWS.selectedPage) in a vm with a small
// fake DOM and an in-memory localStorage, then re-packs the case with edits and reloads.
//   node scripts/test-casefiles12-save.mjs
import vm from 'node:vm';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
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
function load(d,role,ls){
  const html=CASEFILES_VIEWS.selectedPage(pack.canonicalCase(d),role==='A'?'a.html':'b.html');
  const src=/<script>\n([\s\S]*?)\n<\/script>/.exec(html)[1];
  const body=new Node('body'),mk=(tag,id,cls='')=>{const n=new Node(tag);n.id=id;n.className=cls;body.append(n);return n;};
  for(const [tag,id,cls] of [['nav','progress'],['section','task'],['section','ask'],['div','desk'],['div','verdict'],['textarea','notes'],['button','reset'],['div','','col-ev']])mk(tag,id,cls);
  const localStorage={getItem:k=>ls.has(k)?ls.get(k):null,setItem:(k,v)=>{ls.set(k,String(v));},removeItem:k=>{ls.delete(k);},key:n=>[...ls.keys()][n]??null,get length(){return ls.size;}};
  const document={getElementById:id=>body.walk(c=>c.id===id),querySelector:s=>body.querySelector(s),createElement:t=>new Node(t),createTextNode:text,documentElement:{scrollHeight:0}};
  const ctx={document,localStorage,matchMedia:()=>({matches:false}),addEventListener(){},scrollY:0,innerHeight:800,scrollTo(){},confirm:()=>true,
    TextDecoder,atob,Uint8Array,URLSearchParams,console};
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
const oldKey=v=>'mw12:'+probe.id+':'+v+':A';
const oldBlob={v:1,unlocked:1,solved:[true,false,false],hints:[0,0,0],wrong:[0,0,0],parts:[[true,true],[true,false],[false,false]],misses:[[0,0],[0,1],[0,0]],reveal:false,notes:'旧笔记'};
check('migration: an old save of this exact case carries over, then survives an edit',()=>{
  const ls=new Map([[oldKey(probe.v),JSON.stringify(oldBlob)]]);
  let p=load(v2case,'A',ls);
  assert.deepEqual(p.locked(),[false,false,true],'old save restored');assert.equal(p.active(),1);assert.ok(p.answered(0)&&!p.answered(1));assert.equal(p.notes(),'旧笔记');
  p=load(edit(v2case,unrelated),'A',ls);
  assert.deepEqual(p.locked(),[false,false,true],'migrated progress survives an unrelated edit');assert.ok(p.answered(0));assert.equal(p.notes(),'旧笔记','notes kept after an edit');
  p=load(edit(v2case,q(1,0)),'A',ls);assert.ok(!p.answered(0),'only the edited question resets');p.tab(0);assert.ok(p.solved());
});
check('migration: an old save of an earlier version keeps its notes but not its answers',()=>{
  const ls=new Map([[oldKey('123456'),JSON.stringify(oldBlob)]]);
  const p=load(v2case,'A',ls);
  assert.equal(p.notes(),'旧笔记','old notes carried over');assert.deepEqual(p.locked(),[false,true,true]);assert.ok(!p.solved());
});
check('migration: runs once (an old key left behind does not override newer progress)',()=>{
  const ls=new Map([[oldKey(probe.v),JSON.stringify(oldBlob)]]);
  let p=load(v2case,'A',ls);p.typeNotes('新笔记');p.reset();
  p=load(v2case,'A',ls);assert.equal(p.notes(),'');assert.deepEqual(p.locked(),[false,true,true]);
});
check('migration: malformed old or new saves never break the page',()=>{
  const bad=['{bad','null','[]','"text"','7',JSON.stringify({v:1,unlocked:'9',parts:'x',misses:5,solved:{},hints:null,notes:7,reveal:'yes'}),JSON.stringify({v:2,q:[1,2],unlocked:-3}),JSON.stringify({v:2,q:{zz:null},notes:{}})];
  for(const s of bad){
    for(const k of [oldKey(probe.v),oldKey('99'),'mw12:'+probe.id+':A','mw12:'+probe.id+':A:notes']){
      const p=load(v2case,'A',new Map([[k,s]]));
      assert.ok(p.locked()[1]&&p.locked()[2],'nothing unlocked from '+k+' = '+s);assert.equal(typeof p.notes(),'string');
    }
  }
});

for(const [r,n] of results)console.log(r+'  '+n);
const failed=results.filter(([r])=>r==='FAIL').length;
console.log(failed?failed+' of '+results.length+' checks failed.':'All '+results.length+' save-keeping checks passed.');
if(failed)process.exit(1);
