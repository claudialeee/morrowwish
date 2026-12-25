/* Elsewhere VIP — story engine for the parallel lives. A life is data (window.ELSEWHERE_LIVES[id]): scenes with lines,
 * choices (optionally timed), small searches, a two-of-three hub, a clue notebook, and collectible endings.
 * Choices set flags; later scenes read them, so earlier picks come back as different lines, options and endings. */
(()=>{"use strict";
const LIVES=()=>window.ELSEWHERE_LIVES||{};
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const UI={
 start:["醒来","Wake up"],resume:["继续","Continue"],restart:["从头再来","Start over"],next:["继续 →","Continue →"],
 notes:["线索","Clues"],showClue:["出示哪条线索？","Which clue do you show?"],newest:["最新线索","Newest clue"],lookBack:["刚才的话","Earlier lines"],coachClue:["线索都收在这里","Your clues live here"],you:["你","You"],none:["还没有线索。","No clues yet."],clue:["线索 +1","New clue"],looks:["还能看 %n 样","%n looks left"],look1:["还能看 1 样","1 look left"],free:["（免费，不占次数）","(free: does not use a look)"],clock:["还剩 %n 秒","%n s left"],wait:["限时 %n 秒 · 读完后开始","Timed: %n s · starts after reading"],
 leave:["离开","Leave"],onemore:["还来得及再去一个地方：","Time for one more place:"],back:["回去 →","Go back →"],go:["去","Go to"],onward:["继续 →","Onward →"],
 hurry:["快选！","Quick!"],again1:["再点一次选它","Tap again to choose it"],silent:["你一时说不出话。","You can't find the words."],timeup:["时间到，你没来得及选。","Time's up: you didn't choose."],ending:["结局","ENDING"],secret:["隐藏结局","SECRET"],
 found:["结局 %f / %t","Endings %f / %t"],again:["再过一次这段人生","Live this life again"],lives:["换一段人生","Another life"],
 missed:["这次你没去：%p。","This time you never went to: %p."],clues:["这次找到的线索 %f / %t","Clues found this time: %f / %t"],
 locked:["未解锁","Locked"],postcard:["第二天的明信片","Next-morning postcard"],skip:["跳过开场（这段你看过了）","Skip the opening (you've seen it)"],truth:["看真相（会剧透）","See the truth (spoilers)"],cost:["（20 分钟）"," (20 min)"],more:["↓ 还有选项","↓ More options"],missedClue:["（你没找到：%c）","(a clue you missed: %c)"],home:["← 人生列表","← All lives"]};
let life=null,s=null,root=null,opts={},timer=0,saveData=null,watch=null,clock=null,ticks=[];
const stopTicks=()=>{ticks.forEach(clearTimeout);ticks=[]};
const lang=()=>opts.lang?.()==="zh"?"zh":"en";
const T=v=>typeof v==="function"?T(v(s)):Array.isArray(v)?v[lang()==="zh"?0:1]:v;
const U=(k,o={})=>T(life?.ui?.[k]||UI[k]).replace(/%(\w)/g,(m,x)=>x in o?o[x]:m);
const key=id=>"elsewhere_life_"+id+"_v1";
const val=(v,st)=>typeof v==="function"?v(st):v;
function load(id){try{const d=JSON.parse(localStorage.getItem(key(id))||"null");if(d&&d.v===1&&Array.isArray(d.found))return d}catch{}return {v:1,found:[],secret:false,runs:0,run:null}}
function persist(){if(!life)return;saveData.run=s&&life.scenes[s.at]?.kind!=="end"?s:null;try{localStorage.setItem(key(life.id),JSON.stringify(saveData))}catch{}}
const fx=k=>window.DreamAudio?.fx?.(k);
const track=(e,d)=>{try{opts.track?.(e,d)}catch{}};

// ---------- core (no DOM; the node checker drives this directly) ----------
function fresh(){return {at:life.start,act:1,f:{},clues:[],picks:[],visited:[],used:[],hits:0,exposed:false,secret:false,res:null,go:null,looked:[],jumped:false,ending:null,viewed:[],runs:saveData?saveData.runs:0}}
const scene=()=>life.scenes[s.at];
function addClue(c,out){if(!c||s.clues.includes(c))return;s.clues.push(c);out?.push(["clue",c]);fx("secret")}
function enter(id){
 const sc=life.scenes[id];if(!sc)throw Error("No scene "+id);
 const act=sc.act||s.act;if(act>s.act){for(let a=s.act;a<act;a++)track("chapter_completed",{world:life.id,chapter:a});s.act=act}
 s.at=id;s.res=null;s.go=null;s.looked=[];s.beat=0;clock=null;
 s.viewed=s.viewed||[];if(!s.viewed.includes(s.act)){s.viewed.push(s.act);track("chapter_view",{world:life.id,chapter:s.act})}
 if(id==="caught")s.exposed=true;
 if(sc.clue){const out=[];addClue(sc.clue,out);s.res=null;s.entryClues=out}else s.entryClues=[];
 if(sc.kind==="end"){s.ending=life.ending(s);
  if(!saveData.found.includes(s.ending))saveData.found.push(s.ending);if(s.secret)saveData.secret=true;saveData.runs++;
  track("chapter_completed",{world:life.id,chapter:s.act});
  track("life_completed",{world:life.id,routeVector:s.picks.join("-"),outcome:s.ending});
  track("ending_view",{world:life.id,lifeDirection:life.endings.findIndex(e=>e.id===s.ending),routeVector:s.picks.join("-"),outcome:s.ending});fx("ending")}
 persist();
}
const choicesOf=sc=>(val(sc.choices,s)||[]).map((c,i)=>({c,i})).filter(x=>!x.c.if||x.c.if(s));
function pick(i,timedOut){
 const sc=scene();if(s.res)return;const list=val(sc.choices,s)||[];let out=[];
 if(i<0||!list[i]){out=val(sc.res_timeout,s)||[[null,UI.silent]];s.picks.push(0)}
 else{const c=list[i];if(c.if&&!c.if(s))return;c.do?.(s);out=[...(c.use?[]:[["pick",val(c.t,s)]]),...(val(c.res,s)||[])];addClue(c.clue,out);s.picks.push(i+1);s.go=c.go||null;if(timedOut&&sc.froze)out=[...sc.froze,...out]}
 // Rule H1: a choice the clock made says so first, in one line.
 if(timedOut)out=[["fx",UI.timeup],...out];
 s.res=out;track("choice_made",{world:life.id,chapter:s.act,choice:s.picks[s.picks.length-1],routeVector:s.picks.join("-")});fx("select");persist();
}
function look(i){
 const sc=scene(),sp=sc.spots[i];if(!sp||s.looked.includes(i))return;
 const free=sp.free?.(s);if(!free&&lookLeft()<=0)return;
 s.looked.push(i);if(free)s.f["free_"+s.at+i]=true;
 const out=[...(val(sp.res,s)||[])];addClue(sp.clue,out);s["out_"+i]=out;fx("tap");persist();
}
function lookLeft(){const sc=scene();return val(sc.looks,s)-s.looked.filter(i=>!s.f["free_"+s.at+i]).length}
// A place with nothing left to look at offers the next place straight away (one tap, not back to the hub and out again).
function hops(){const sc=scene();if(sc.kind!=="search"||sc.spots.some((sp,i)=>!s.looked.includes(i)&&(lookLeft()>0||sp.free?.(s))))return [];
 const hub=life.scenes[sc.hub||"plan"];if(s.visited.length+1>=hub.max)return [];return val(hub.spots,s).filter(p=>p!==s.at&&!s.visited.includes(p))}
function hop(p){if(!hops().includes(p))return;s.visited.push(s.at);fx("tap");enter(p)}
function next(){
 const sc=scene();fx("tap");
 // Leaving the last place of the evening goes straight on (the hub would only say the time is up).
 if(sc.kind==="search"){s.visited.push(s.at);const hub=life.scenes[sc.hub||"plan"];return enter(s.visited.length>=hub.max?hub.after:sc.hub||"plan")}
 if(sc.kind==="hub"){return enter(sc.after)}
 const go=s.go||val(sc.next,s);if(go)enter(go);
}
function visit(place){const sc=scene();if(sc.kind!=="hub"||!val(sc.spots,s).includes(place)||s.visited.includes(place)||s.visited.length>=sc.max)return;fx("tap");enter(place)}
function jump(){if(s.at===life.start)s.jumped=true;else s.f["tap_"+s.at]=true;fx("select");persist()}
const tapped=()=>s.at===life.start?s.jumped:!!s.f["tap_"+s.at];
// Tutorial pacing (scenes with beats:true): one line on screen at a time, a tap for the next; results join the same queue.
// Beats: one story line per tap (its clue chip rides along). A long line is split at its sentences,
// so no beat runs past about 24 Han characters or 14 English words.
const beatsOn=sc=>sc.beats!==false&&sc.kind!=="end",beatOn=()=>beatsOn(scene());
const CAP_ZH=24,CAP_EN=14;
function splitLine(l){
 if(!l||l[0]==="clue")return [l];const t0=T(l[1]);if(typeof t0!=="string")return [l];
 const zh=/[\u4e00-\u9fff]/.test(t0),size=x=>zh?x.replace(/\s/g,"").length:x.split(/\s+/).filter(Boolean).length,cap=zh?CAP_ZH:CAP_EN;
 // Titles and a.m./p.m. are not sentence ends.
 const t=zh?t0:t0.replace(/\b(Mr|Mrs|Ms|Dr|St)\./g,"$1\u2024").replace(/\b([ap])\.m\./g,"$1\u2024m\u2024").replace(/\b([A-Z])\.(?=\s[A-Z])/g,"$1\u2024").replace(/(\d):(\d)/g,"$1\u2236$2");
 const cut=(x,re)=>x.match(re)||[x];
 // One sentence per tap (packed into capped lines). Only a sentence over the cap breaks, at commas, then dashes, then evenly; its pieces pack back up to the cap.
 // A short quote stays whole: its inner stops are masked while the line is cut into sentences. A long one splits at its sentences.
 const mask=x=>x.replace(zh?/「[^」]*」/g:/“[^”]*”/g,q=>size(q)>cap?q:q.slice(0,-2).replace(/[。！？.!?]/g,c=>({"。":"\u2402","！":"\u2403","？":"\u2404",".":"\u2405","!":"\u2406","?":"\u2407"}[c]))+q.slice(-2)),
  unmask=x=>x.replace(/[\u2402-\u2407]/g,c=>"。！？.!?"[c.charCodeAt(0)-0x2402]);
 const sentences=cut(mask(t),zh?/[^。！？]+[。！？」”…]*|[^。！？]+$/g:/[^.!?]+[.!?…”"]*\s*|[^.!?]+$/g).map(unmask);
 const levels=zh?[/[^，；：、]+[，；：、」”]*|[^，；：、]+$/g,/[^—·]+[—·]*|[^—·]+$/g]:[/[^,;:]+[,;:]?\s*/g,/[^—]+—?\s*/g];
 // A life may set oneSentence:true so a line holding several sentences becomes one tap per sentence (Moon keeps packing).
 if(life&&life.oneSentence){const parts=[];let open=0;
  // A sentence end inside an open quote 「…」 or “…” does not end the tap.
  for(const x of sentences.map(x=>x.trim()).filter(Boolean)){if(open>0)parts[parts.length-1]+=(zh?"":" ")+x;else parts.push(x);open=Math.max(0,open+(x.match(/[「“]/g)||[]).length-(x.match(/[」”]/g)||[]).length)}
  if(parts.length>1)return parts.flatMap(x=>splitLine([l[0],x.replace(/\u2024/g,".").replace(/\u2236/g,":")]))}
 if(size(t)<=cap&&sentences.filter(x=>x.trim()).length<2)return [[l[0],l[1]]];
 // Taps show groups of lines now, so whole sentences pack back into lines up to the cap.
 const out=[];let line="";const put=x=>{if(line){out.push(line);line=""}line+=x};
 for(const sen of sentences){if(!sen.trim())continue;if(size(sen)<=cap){put(sen);continue}if(line){out.push(line);line=""}
  let pieces=[sen];for(const re of levels)pieces=pieces.flatMap(p=>size(p)<=cap?[p]:cut(p,re));
  pieces=pieces.flatMap(p=>{if(size(p)<=cap)return [p];const n=Math.ceil(size(p)/cap);
   if(!zh){const w=p.trim().split(/\s+/),k=Math.ceil(w.length/n),o=[];for(let i=0;i<w.length;i+=k)o.push(w.slice(i,i+k).join(" ")+" ");return o}
   const c=[...p],k=Math.ceil(c.length/n),o=[];for(let i=0;i<c.length;i+=k)o.push(c.slice(i,i+k).join(""));return o});
  let cur="";for(const p of pieces){if(cur&&size(cur+p)>cap){out.push(cur);cur=""}cur+=p}if(cur)out.push(cur)}
 if(line)out.push(line);
 return out.map(x=>[l[0],x.replace(/\u2024/g,".").replace(/\u2236/g,":").trim()]).filter(x=>x[1])}
// Groups: one tap shows up to 3 capped lines (at most 60 zh characters / 35 en words in all). A group never crosses an
// action (null), and a clue or a name card ends its group. A choice's own lines start a new group.
// Bar B (jxianhua 12-22): one sentence per tap, so a group is one line. A life may still set groupN or perTap.
const GROUP_N=1,GROUP_ZH=60,GROUP_EN=35;
function cardLines(all){const marks=new Map(),cards=life.cards||{};
 for(const k of Object.keys(cards)){if(cards[k].at!==s.at)continue;const nm=T(life.people[k]||k);
  const l=all.find(l=>l&&l[0]!=="clue"&&(l[0]===k||(T(l[1])||"").includes(nm)));if(l&&!marks.has(l))marks.set(l,k)}
 return marks}
// A life may set perTap (Amalfi, Maldives: 1, one story sentence per tap); then only story lines count toward it, so the echo of
// your pick and a short feedback line (fx) ride along with the story line beside them. Unset, every line counts (the Moon).
function beatsOf(all){const out=[],marks=cardLines(all),per=life.perTap||life.groupN||GROUP_N;let cur=null,n=0,size=0,open=false,seg=0;
 for(const l of all){if(l===null){open=false;seg=out.length;continue}
  // A clue joins the first screen of the action that found it (it ends that screen), so a look never feels wasted.
  if(l[0]==="clue"){const g=out[seg];if(seg>0&&g&&seg<out.length-1){g.push(l)}else if(cur)cur.push(l);else{cur=[l];out.push(cur)}open=false;continue}
  const pieces=splitLine(l);pieces.forEach((piece,i)=>{const t=T(piece[1])||"",zh=/[\u4e00-\u9fff]/.test(t),sz=zh?t.replace(/\s/g,"").length:t.split(/\s+/).filter(Boolean).length;
   const counts=!life.perTap||(piece[0]!=="pick"&&piece[0]!=="fx");
   if(!open||counts&&n>=per||size+sz>(zh?GROUP_ZH:GROUP_EN)){cur=[];out.push(cur);n=0;size=0;open=true}
   cur.push(piece);if(counts)n++;size+=sz;
   // A name card goes on the tap that names the person (oneSentence lives); otherwise on the line's last piece.
   const ci=marks.has(l)&&life.oneSentence?pieces.findIndex(p=>(T(p[1])||"").includes(T(life.people[marks.get(l)]||""))):-1;
   if(marks.has(l)&&i===(ci<0?pieces.length-1:ci)){piece.card=marks.get(l);open=false}})}
 return out.length?out:[[[null,""]]]}
function allLines(sc){let a=(val(sc.lines,s)||[]).concat(s.entryClues||[]);
 // null marks where an action's lines begin, so they never share a screen with the lines before them.
 if(sc.kind==="jump"){if(tapped())a=a.concat([null],sc.jumpedLines?val(sc.jumpedLines,s):[[null,sc.jumped]])}
 else if(sc.kind==="search")for(const i of s.looked)a=a.concat([null],s["out_"+i]||[]);
 else if(s.res)a=a.concat([null],s.res);
 return a}
let ring="";

// ---------- view ----------
function lineHtml([who,text]){
 if(who==="fx")return '<p class="lf-line is-fx">'+nb(esc(T(text)))+'</p>';
 if(who==="pick")return '<p class="lf-line is-pick"><b>'+esc(U("you"))+'</b>'+esc(T(text))+'</p>';
 if(who==="clue"){const c=life.clues[text];return '<p class="lf-line is-clue"><b>'+esc(U("clue"))+'</b> '+esc(T(c.t))+'</p>'}
 const face=who&&life.portraits?.[who];
 if(face)return '<p class="lf-line has-face"><img class="lf-face" src="/elsewhere/life/'+face+'.svg" alt="" width="44" height="44"><span><b>'+esc(T(life.people[who]||who))+'</b>'+nb(esc(T(text)))+'</span></p>';
 return '<p class="lf-line'+(who?"":" is-narr")+'">'+(who?'<b>'+esc(T(life.people[who]||who))+'</b>':'')+nb(esc(T(text)))+'</p>'}
const nb=h=>h.replace(/(\S{1,3}——)$/,'<span class="lf-nb">$1</span>').replace(/\[\[(.+?)\]\]/g,'<u>$1</u>');
const plain=t=>String(t||"").replace(/\[\[|\]\]/g,"");
const darkCls=place=>life.dark?.includes(place)?" is-dark":"";
// A life without its own scene art (coverArt:true) shows its home-card picture on every scene instead. Its SVG ids get
// their own prefix (the title screen's too), so url(#...) never resolves into the same picture on the hidden home page.
const coverSvg=()=>String(opts.art?.(life.id)||"").replace(/id="([^"]+)"/g,'id="lf-cover-$1"').replace(/url\(#([^)]+)\)/g,"url(#lf-cover-$1)");
function artHtml(place,you){const f=life.art?.[place],cover=!f&&life.coverArt?coverSvg():"";return f||cover?'<div class="lf-art'+darkCls(place)+'" aria-hidden="true">'+(f?'<img src="/elsewhere/life/'+f+'.svg" alt="" width="900" height="540">':cover)+(you&&f?'<span class="lf-you"></span>':'')+'</div>':""}
let hideClues=0,closeNotes=false,beatPending=false,beatText="",beatCoach=false,beatHold=false;
// Every line shown this run, for the notes' "Earlier lines", and the names the player has already met.
const runLog=new WeakMap(),logOf=()=>{let l=runLog.get(s);if(!l)runLog.set(s,l={seen:new Set(),lines:[],met:new Set()});return l};
// Story screens carry no clue list (the 线索 chip holds it). On a choice screen, one line shows the newest clue.
function shelfHtml(sc){if(!beatsOn(sc)||beatPending||view!=="play"||s.res)return "";const ids=s.clues.slice(0,Math.max(0,s.clues.length-hideClues)).filter(c=>life.clues[c]);
 const id=ids[ids.length-1];if(!id)return "";const c=life.clues[id];
 const all=beatsOf(allLines(sc)),grp=all[Math.min(s.beat||0,all.length-1)]||[];if(grp.some(l=>l[0]==="clue"&&l[1]===id))return "";
 const sh=logOf().shelf||(logOf().shelf={}),key=s.at+"|"+(s.beat||0);if(sh[id]&&sh[id]!==key)return "";sh[id]=key;
 return '<div class="lf-shelf"><p>'+esc(U("newest"))+'</p><ul><li><b>'+esc(T(c.t))+'</b></li></ul></div>'}
function notesHtml(){
 const list=s.clues.slice(0,Math.max(0,s.clues.length-hideClues)).map(c=>life.clues[c]).filter(Boolean),past=logOf().lines.slice(-30);
 const back=past.length?'<p class="lf-meta">'+esc(U("lookBack"))+'</p><ol class="lf-log">'+past.map(([w,t])=>'<li>'+(w?'<b>'+esc(w)+'</b> ':'')+esc(t)+'</li>').join("")+'</ol>':"";
 return '<details class="lf-notes"><summary>'+esc(U("notes"))+' <b>'+list.length+'</b></summary>'+(list.length?'<ul>'+list.map(c=>'<li><b>'+esc(T(c.t))+'</b> '+esc(T(c.d))+'</li>').join("")+'</ul>':'<p>'+esc(U("none"))+'</p>')+back+'</details>'}
function top(sc){return '<div class="lf-top"><button type="button" class="lf-home" data-home>'+esc(U("home"))+'</button><span class="lf-clock">'+esc(val(sc.time,s)||"")+'</span></div>'}
let claimText="";
function sceneHtml(){
 const sc=scene(),place=val(sc.place,s);claimText="";
 let body=(val(sc.lines,s)||[]).concat(s.entryClues||[]).map(lineHtml).join(""),act="";
 if(sc.kind==="jump"){
  if(tapped()){body+=(sc.jumpedLines?val(sc.jumpedLines,s):[[null,sc.jumped]]).map(lineHtml).join("");act=btn("next",U("next"),"big-btn")}
  else act=btn("jump",T(sc.jump),"big-btn")+(sc.skip&&sc.skip.if(s)?btn("skip",U("skip"),"lf-quiet"):"");
 }else if(sc.kind==="hub"){
  const left=val(sc.spots,s).filter(p=>!s.visited.includes(p));
  act=s.visited.length>=sc.max?btn("next",U("onward"),"big-btn"):left.map(p=>btn("visit",U("go")+" "+T(life.places[p])+(life.placeHint?.[p]?" · "+T(life.placeHint[p]):""),"lf-choice",p)).join("");
 }else if(sc.kind==="search"){
  body+=s.looked.map(i=>(s["out_"+i]||[]).map(lineHtml).join("")).join("");
  const left=lookLeft();
  act=(left>0?'<p class="lf-meta">'+esc(left===1?U("look1"):U("looks",{n:left}))+'</p>':'')+sc.spots.map((sp,i)=>s.looked.includes(i)?"":(left>0||sp.free?.(s))?btn("look",T(sp.t)+(sp.free?.(s)?(lang()==="zh"?"":" ")+U("free"):life.lookCost?U("cost"):""),"lf-choice",i):"").join("")+(()=>{const hp=left>0?[]:hops(),hub=life.scenes[sc.hub||"plan"],last=s.visited.length+1>=hub.max;
   return hp.length?'<p class="lf-meta">'+esc(U("onemore"))+'</p>'+hp.map(p=>btn("hop",U("go")+" "+T(life.places[p])+(life.placeHint?.[p]?" · "+T(life.placeHint[p]):""),"lf-choice",p)).join(""):btn("next",left>0?U("leave"):last?U("onward"):U("back"),left>0?"lf-quiet":"big-btn")})();
 }else if(sc.choices&&!s.res){
  const f=life.art?.[place];
  act=(val(sc.timer,s)?(sc.meter?'':'<p class="lf-cue" data-lf-cue aria-live="polite">'+esc(U("wait",{n:val(sc.timer,s)}))+'</p>')+'<div class="lf-timer" role="timer" aria-label="'+esc(U("hurry"))+'"><i data-lf-bar></i></div>':'')+(()=>{const all=choicesOf(sc),cards=all.filter(x=>x.c.card&&life.clues[x.c.card]),rest=all.filter(x=>!cards.includes(x));
   // Clue play: choices backed by a clue show as the clue itself in a small sheet, so the player matches clue to claim.
   const cl=val(sc.claim,s);claimText=cl?plain(T(cl[1])):"";const meter=val(sc.meter,s)||[];
   const chip=({c,i})=>{const k=life.clues[c.card];return '<button type="button" class="lf-choice lf-chip" data-lf="pick" data-v="'+i+'"><b>'+esc(T(k.t))+'</b>'+(k.p?'<small>'+esc(T(k.p))+'</small>':'')+'</button>'};
   return (cards.length||cl?'<div class="lf-sheet">'+(cl?'<p class="lf-claim"><b>'+esc(T(life.people[cl[0]]||cl[0]))+'</b>'+nb(esc(T(cl[1])))+'</p>':'')+meter.map(m=>'<p class="lf-meter">'+esc(T(m))+'</p>').join("")+(cards.length?'<div class="lf-chips" aria-label="'+esc(U("showClue"))+'">'+cards.map(chip).join("")+'</div>':'')+'</div>':'')+
    rest.map(({c,i})=>btn("pick",T(c.t),"lf-choice",i)).join("")})();
 }else{
  if(s.res)body+='<div class="lf-res">'+s.res.map(lineHtml).join("")+'</div>';
  act=btn("next",U("next"),"big-btn");
 }
 ring="";hideClues=0;beatPending=false;let coach="";
 if(beatsOn(sc)){const all=beatsOf(allLines(sc)),b=Math.min(s.beat||0,all.length-1),group=all[b]||[[null,""]],cur=group[group.length-1];
  body=group.map(l=>lineHtml(l)+(l.card&&life.cards[l.card]?'<p class="lf-card"><b>'+esc(T(life.people[l.card]||l.card))+'</b>'+esc(T(life.cards[l.card].d))+'</p>':"")).join("");hideClues=all.slice(b+1).flat().filter(l=>l[0]==="clue").length;
  const first=!s.runs,done=sc.kind==="jump"?tapped():sc.kind==="search"?s.looked.length>0:!!s.res;
  if(b<all.length-1){act=btn("beat",U("next"),"big-btn");beatPending=true;beatText=group.map(l=>l[0]==="clue"?"":T(l[1])||"").join(" ")}
  // Log the line once; a line waits for a tap (no auto-advance) when it opens the scene, carries a clue or a choice,
  // or brings in a name the player has not met yet this run.
  const lg=logOf(),names=Object.values(life.people||{}).map(n=>T(n)).filter(Boolean);let newName=false;
  for(const [who,text] of group){if(who==="clue")continue;const t=plain(T(text)),nm=who==="pick"?U("you"):who?T(life.people[who]||who):"";
   for(const n of names.filter(n=>t.includes(n)||n===nm))if(!lg.met.has(n)){newName=true;lg.met.add(n)}
   const k=s.at+"|"+(s.picks?.length||0)+"|"+(s.looked?.length||0)+"|"+b+"|"+t;if(!lg.seen.has(k)){lg.seen.add(k);lg.lines.push([nm,t])}}
  beatHold=b===0||newName||group.some(l=>l[0]==="clue"||l[0]==="pick");
  const flat=t=>String(t||"").replace(/\s/g,"");
  // One tap holds one piece of Crane's claim; the sheet shows the whole claim, underlined, so the last piece is not said twice.
  const gtxt=flat(group.map(l=>l[0]==="clue"?"":plain(T(l[1]))).join(""));
  if(claimText&&gtxt&&b===all.length-1&&flat(claimText).includes(gtxt)&&/class="lf-claim"/.test(act))body="";
  if(first&&cur[0]==="clue"&&s.clues.length===1){coach=U("coachClue");ring=".lf-notes summary"}
  else if(b<all.length-1){if(first&&b===0&&sc.coachBeat){coach=T(sc.coachBeat);ring='[data-lf="beat"]'}}
  else if(first&&!done&&val(sc.coach,s)){coach=T(val(sc.coach,s));ring=val(sc.ring,s)||".lf-actions"}}
 beatCoach=!!coach;
 const solo=!/lf-choice/.test(act);
 return '<div class="lf'+(beatsOn(sc)?' is-beats':'')+(solo?'':' has-choices')+(val(sc.timer,s)&&sc.choices&&!s.res?' is-timed':'')+'">'+top(sc)+artHtml(place,sc.kind==="jump")+'<div class="lf-body" aria-live="polite">'+body+'</div>'+
  (coach?'<p class="lf-coach" aria-live="polite">'+esc(coach)+'</p>':'')+
  (solo?'<div class="lf-bar">'+notesHtml()+'<div class="lf-actions">'+act+'</div></div>':'<div class="lf-actions">'+act+'</div>'+notesHtml())+shelfHtml(sc)+'</div>'}
const btn=(k,label,cls,v="")=>'<button type="button" class="'+cls+'" data-lf="'+k+'" data-v="'+esc(v)+'">'+esc(label)+'</button>';
function endHtml(){
 const e=life.endings.find(x=>x.id===s.ending),total=life.endings.length;
 const ep=life.epilogue(s,s.ending).map(t=>'<p class="lf-line is-narr">'+esc(T(t))+'</p>').join("");
 const missed=Object.keys(life.places).filter(p=>!s.visited.includes(p)&&(!life.placeIf?.[p]||life.placeIf[p](s))).map(p=>T(life.places[p]));
 const can=c=>!life.clueIf?.[c]||life.clueIf[c](s),clueTotal=Object.keys(life.clues).filter(can).length;
 const gallery=life.endings.map(x=>{const got=saveData.found.includes(x.id);return '<li class="'+(got?"is-got":"is-locked")+(x.id===s.ending?" is-now":"")+'"><b>'+(got?esc(T(x.t)):esc(U("locked")))+'</b><span>'+"★".repeat(x.stars)+'</span>'+(got?"":'<small>'+esc(T(x.hint))+'</small>')+'</li>'}).join("")+
  '<li class="'+(saveData.secret?"is-got":"is-locked")+'"><b>✦ '+(saveData.secret?esc(T(life.secret.t)):esc(U("locked")))+'</b>'+(saveData.secret?"":'<small>'+esc(T(life.secret.hint))+'</small>')+'</li>';
 return '<div class="lf lf-end">'+top(life.scenes[s.at])+artHtml(val(life.scenes[s.at].place,s))+'<div class="lf-body"><span class="kicker">'+esc(U("ending"))+'</span><h2>'+esc(T(e.t))+'</h2><p class="lf-stars" aria-label="'+e.stars+' / 5">'+"★".repeat(e.stars)+"☆".repeat(5-e.stars)+'</p>'+(life.endNotes?life.endNotes(s).map(t=>'<p class="lf-line is-clue lf-note">'+esc(T(t))+'</p>').join(""):'')+ep+
  (life.postcard?(pc=>'<p class="lf-line is-clue"><b>'+esc(U("postcard"))+'</b> '+esc(T(pc.t))+' · '+esc(T(pc.d))+'</p>')(life.postcard(s,s.ending)):'')+
  (s.secret?'<p class="lf-line is-clue"><b>'+esc(U("secret"))+'</b> '+esc(T(life.secret.t))+'</p>':'')+
  (life.tease?(x=>x?'<p class="lf-line is-tease">'+esc(T(x))+'</p>':'')(life.tease(s)):'')+(window.ElsewhereThread?.endHtml?.(life.id,lang(),undefined,{first:saveData.runs<=1})||'')+'</div>'+
  '<div class="lf-gallery"><p class="lf-meta">'+esc(U("found",{f:saveData.found.length,t:total}))+'</p><ul>'+gallery+'</ul>'+
  '<p class="lf-meta">'+esc(U("clues",{f:s.clues.length,t:clueTotal}))+(missed.length?' '+esc(U("missed",{p:missed.join(lang()==="zh"?"、":", ")})):'')+'</p></div>'+
  (life.truth?'<details class="lf-notes lf-truth"><summary>'+esc(U("truth"))+'</summary><ul>'+life.truth.map(([t,c])=>'<li>'+esc(T(t))+(c&&!s.clues.includes(c)&&can(c)?' <em>'+esc(U("missedClue",{c:T(life.clues[c]?.t)||""}))+'</em>':'')+'</li>').join("")+'</ul></details>':'')+
  '<div class="lf-actions">'+btn("again",U("again"),"big-btn")+'<button type="button" class="lf-quiet" data-home>'+esc(U("lives"))+'</button></div></div>'}
function titleHtml(){
 const run=saveData.run;
 return '<div class="lf lf-title">'+top({time:""})+'<div class="lf-art is-title" aria-hidden="true">'+coverSvg()+'</div><div class="lf-body"><span class="kicker">'+esc(T(life.kicker))+'</span><h1>'+esc(T(life.title))+'</h1>'+
  (saveData.found.length?'<p class="lf-meta">'+esc(U("found",{f:saveData.found.length,t:life.endings.length}))+'</p>':'')+'</div><div class="lf-actions">'+
  (run?btn("resume",U("resume"),"big-btn")+btn("start",U("restart"),"lf-quiet"):btn("start",U("start"),"big-btn"))+'</div></div>'}
let artGrow={},readFor={},view="title",painted={key:"",n:0},newEls=[],fadeEnd=0,beatGuard=0,choiceGuard=0,choiceKey="";
const FADE=300;
// Human pace (SPEC-human-pace A2-A5): a tap in the first 0.5 s after new lines never advances, fresh choices wait 0.6 s,
// and a decision clock waits for the A3 reading time of what is on screen: max(2.5 s, 1 s + chars/6 s) in zh,
// max(2.5 s, 1 s + words/3 s) in en, with no cap (the longest, a Moon duel in en, waits about 28 s).
const PACE={beatGuard:500,choiceGuard:600,
 readPause:t=>{const zh=/[一-鿿]/.test(t),n=zh?(t.match(/[一-鿿]/g)||[]).length:t.split(/\s+/).filter(Boolean).length;return Math.ceil(Math.max(2500,1000+(zh?n/6:n/3)*1000))}};
// Short screens (320 px): when choices continue below the fold, a pinned cue says so; a tap scrolls to them, and it goes
// away once the last choice is on screen.
const lastChoice=()=>{const ch=root?[...root.querySelectorAll(".lf-actions .lf-choice")]:[];return ch.length>1?ch[ch.length-1]:null};
const below=el=>el&&el.getBoundingClientRect().top>(window.innerHeight||0)-8;
function moreCue(){if(!root)return;root.querySelector(".lf-more")?.remove();const last=view==="play"&&lastChoice();if(!last||!window.innerHeight||!below(last))return;
 const ch=[...root.querySelectorAll(".lf-actions .lf-choice")],H=window.innerHeight;let k=ch.findIndex(b=>b.getBoundingClientRect().bottom>H);
 while(k>0&&ch[k].getBoundingClientRect().top>H-40)k--;let at=ch[Math.max(0,k)];
 // In the clue grid the cue takes a whole row, before the row of the first hidden card.
 if(at.classList.contains("lf-chip")){const row=[...at.parentElement.children];at=row[row.indexOf(at)-row.indexOf(at)%2]}
 at.insertAdjacentHTML("beforebegin",'<p class="lf-more" aria-live="polite">'+esc(U("more"))+'</p>')}
function render(){
 if(!root||!life)return;clearTimeout(timer);stopTicks();watch?.disconnect();
 const notesOpen=!!root.querySelector(".lf-notes:not(.lf-truth)[open]");
 root.innerHTML=view==="title"?titleHtml():scene().kind==="end"?endHtml():sceneHtml();
 if(notesOpen&&!closeNotes)root.querySelector(".lf-notes:not(.lf-truth)")?.setAttribute("open","");closeNotes=false;
 requestAnimationFrame(moreCue);
 // Only what is new since the last paint fades in: a new scene fades whole; a choice result or a look fades on its own.
 const body=root.querySelector(".lf-body"),kids=body?[...body.children]:[],pkey=view+"|"+(s?.at||"")+"|"+(s?.runs??"")+"|"+(s?.beat||0)+"|"+(s?.picks?.length??"");
 const same=painted.key.split("|").slice(0,4).join("|")===pkey.split("|").slice(0,4).join("|");
 if(ring&&view==="play")root.querySelector(ring)?.classList.add("is-ring");
 newEls=kids.slice(same?Math.min(painted.n,kids.length):0);painted={key:pkey,n:kids.length};
 newEls.forEach(el=>el.classList.add("is-pre"));if(newEls.length)requestAnimationFrame(()=>requestAnimationFrame(()=>newEls.forEach(el=>el.classList.remove("is-pre"))));
 const settled=Date.now()+(newEls.length?FADE+80:0);fadeEnd=newEls.length?Date.now()+FADE:0;beatGuard=newEls.length?Date.now()+PACE.beatGuard:0;
 // Freshly drawn choices do not take a tap in their first 600 ms (see hold() below); any later tap commits.
 const ck=view==="play"&&root.querySelector(".lf-actions .lf-choice")?(s.at+"|"+(s.beat||0)+"|"+(s.picks?.length||0)+"|"+(s.looked?.length||0)):"";
 if(ck&&ck!==choiceKey)choiceGuard=Date.now()+PACE.choiceGuard;choiceKey=ck;
 const sc=view==="play"&&scene();
 if(sc&&val(sc.timer,s)&&sc.choices&&!s.res&&!beatPending){const secs=val(sc.timer,s);
  // The clock starts only once the last choice is fully on screen, so small phones get the same time to decide as desktops.
  const bar=root.querySelector("[data-lf-bar]"),at=s.at;
  // A re-render (language switch, notes) keeps the clock already running instead of restarting it.
  // ...and only after the new lines have finished fading in; a short cue and a tick say the clock has started.
  // The clock counts deciding time, not reading time: it waits first for a reading pause sized to the text on screen
  // (PACE.readPause, the A3 reading time: at least 2.5 s, 1 s plus 1/6 s per zh character or 1/3 s per en word, no cap).
  // Counted: the story text, the claim and the option labels (not the cue or the sheet's heading); kept across re-renders.
  const seen=[".lf-body",".lf-claim",".lf-actions [data-lf]"].map(q=>[...root.querySelectorAll(q)].map(e=>e.textContent).join(" ")).join(" "),zhR=/[一-鿿]/.test(seen);
  const rk=choiceKey+"|"+(s.runs||0);if(readFor.at!==at||readFor.key!==rk)readFor={at,key:rk,until:settled+PACE.readPause(seen)};
  const readUntil=readFor.until;
  const go=()=>{if(!s||s.at!==at||s.res)return;const wait=readUntil-Date.now();if(wait>0&&!(clock&&clock.at===at)){clearTimeout(timer);timer=setTimeout(go,wait);return}
   if(!clock||clock.at!==at){clock={at,end:Date.now()+secs*1000};fx("tick")}
   const left=Math.max(0,clock.end-Date.now());
   // A visible countdown in whole seconds once the clock runs (rule H2: it always agrees with the bar).
   const cue=root.querySelector("[data-lf-cue]"),show=()=>{if(cue&&s&&s.at===at&&!s.res)cue.textContent=U("clock",{n:Math.max(1,Math.ceil((clock.end-Date.now())/1000))})};if(cue){show();cue.classList.add("is-on")}
   if(bar){bar.style.transitionDuration="0s";bar.style.width=(100*left/(secs*1000))+"%";requestAnimationFrame(()=>requestAnimationFrame(()=>{bar.style.transitionDuration=(left/1000)+"s";bar.style.width="0%"}))}
   clearTimeout(timer);stopTicks();timer=setTimeout(()=>{if(s&&s.at===at&&!s.res){
    // Rule H1: the time's-up line shows at once, the same as a tapped choice's result (not one Continue later).
    const n0=beatsOn(sc)?beatsOf(allLines(sc)).length:0;pick(sc.timeout??-1,true);if(beatsOn(sc)&&scene()===sc)s.beat=Math.min(n0,beatsOf(allLines(sc)).length-1);render()}},left);
   for(const k of [3000,2000,1000])if(left>k)ticks.push(setTimeout(()=>{if(s&&s.at===at&&!s.res)fx("tick")},left-k));
   for(let k=Math.ceil(left/1000)-1;k>=1;k--)ticks.push(setTimeout(show,left-k*1000))};
  const last=[...root.querySelectorAll('[data-lf="pick"]')].pop();
  if(clock&&clock.at===at)go();else if(last&&window.IntersectionObserver){watch?.disconnect();watch=new IntersectionObserver(es=>{if(es.some(e=>e.isIntersecting)){watch.disconnect();go()}},{threshold:1});watch.observe(last)}else go();
 }
 // The next line follows on its own after a reading pause (a tap skips ahead), so the player taps to choose, not to page.
 // It waits while a first-night prompt is up, the notes are open or the page is hidden; see beatHold for lines that never auto-advance.
 // Off by default: a life turns it on with autoAdvance:true. Every line then waits for a tap.
 if(sc&&life.autoAdvance===true&&beatPending&&!beatCoach&&!beatHold&&!opts.manual){const at=s.at,b=s.beat||0,zh=/[一-鿿]/.test(beatText),
   wait=1000+(zh?140*beatText.replace(/\s/g,"").length:300*beatText.split(/\s+/).filter(Boolean).length);
  const step=()=>{if(!s||!root||view!=="play"||s.at!==at||(s.beat||0)!==b)return;
   if(document.hidden||root.querySelector(".lf-notes:not(.lf-truth)[open]")){timer=setTimeout(step,800);return}
   s.beat=b+1;persist();render()};
  timer=setTimeout(step,wait+FADE)}
 const art=root.querySelector(".lf-art"),bodyT=root.querySelector(".lf-body")?.textContent||"";
 if(art&&view==="play"&&newEls.length&&/哐|CLANG/.test(bodyT)){art.classList.add("is-flash");fx("tap");
  [["-7px",0],["7px",70],["-5px",140],["4px",210],["",280]].forEach(([x,t])=>setTimeout(()=>{art.style.transform=x?"translateX("+x+")":""},t));
  requestAnimationFrame(()=>requestAnimationFrame(()=>art.classList.remove("is-flash")))}
 // Dust and shooting stars move once across the picture (CSS transitions only; none with reduced motion).
 const calm=window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches,newT=newEls.map(el=>el.textContent).join(" ");
 if(art&&view==="play"&&newEls.length&&!calm&&!root.querySelector(".lf-end")){const kind=/流星(?!：0)|meteors(?!: 0)|shooting stars/i.test(newT)?"star":/细细的沙沙声|噼啪|pattering(?! stopped)/i.test(newT)?"dust":"";
  if(kind){art.insertAdjacentHTML("beforeend",kind==="star"?'<span class="lf-star" aria-hidden="true"><i></i><i></i><i></i></span>':'<span class="lf-dust" aria-hidden="true">'+"<i></i>".repeat(9)+'</span>');
   const box=art.lastElementChild;requestAnimationFrame(()=>requestAnimationFrame(()=>box.classList.add("is-go")));setTimeout(()=>box.remove(),2600)}}
 // Big moments, CSS transitions only (none with reduced motion): the shutters drop over the picture at the slam, the lights
 // stutter and die at the blackout, and a caught lie in the duel pops its chip and flashes the picture gold.
 if(art&&view==="play"&&newEls.length&&!calm&&!root.querySelector(".lf-end")){
  if(/哐|CLANG/.test(newT)){art.insertAdjacentHTML("beforeend",'<span class="lf-shut" aria-hidden="true">'+"<i></i>".repeat(5)+'</span>');const sh=art.lastElementChild;
   requestAnimationFrame(()=>requestAnimationFrame(()=>sh.classList.add("is-go")));setTimeout(()=>sh.classList.add("is-off"),800);setTimeout(()=>sh.remove(),1500)}
  const dark=/灯全灭|一片漆黑|every light goes out|goes dark/i.test(newT),wink=!dark&&/灯晃了晃|lights flicker/i.test(newT);
  if(dark||wink){art.insertAdjacentHTML("beforeend",'<span class="lf-dim" aria-hidden="true"></span>');const dm=art.lastElementChild;
   (dark?[[0,.9],[110,.25],[230,.95],[420,.45],[600,.92],[1500,0]]:[[0,.55],[90,0],[200,.4],[330,0]]).forEach(([t,o])=>setTimeout(()=>{dm.style.opacity=o},t));setTimeout(()=>dm.remove(),dark?1900:600)}
  const won=newEls.filter(el=>el.classList.contains("is-fx")&&/拆穿了|当场拆穿|当场抓住|够了！|Called it|A lie caught|That's enough/.test(el.textContent));
  if(won.some(el=>/★/.test(el.textContent))&&!/哐|CLANG/.test(newT)){art.insertAdjacentHTML("beforeend",'<span class="lf-shut" aria-hidden="true">'+"<i></i>".repeat(5)+'</span>');const sh=art.lastElementChild;
   requestAnimationFrame(()=>requestAnimationFrame(()=>sh.classList.add("is-go")));setTimeout(()=>sh.classList.add("is-off"),800);setTimeout(()=>sh.remove(),1500)}
  if(won.length){won.forEach(el=>el.classList.add("is-pop"));requestAnimationFrame(()=>requestAnimationFrame(()=>won.forEach(el=>el.classList.remove("is-pop"))));
   art.classList.add("is-flash","is-gold");requestAnimationFrame(()=>requestAnimationFrame(()=>art.classList.remove("is-flash")))}}
 // A short screen lets the picture grow into the empty space above the pinned bar (phones), instead of leaving it blank.
 const lfEl=root.querySelector(".lf.is-beats:not(.has-choices)"),pin=root.querySelector(".lf-bar");
 if(art&&lfEl&&pin&&getComputedStyle(pin).position==="fixed"){const hd=document.querySelector(".top"),hb=hd&&getComputedStyle(hd).position==="sticky"?hd.offsetHeight:0;
  const used=Math.max(...[...lfEl.children].filter(c=>c!==pin).map(c=>c.getBoundingClientRect().bottom))-lfEl.getBoundingClientRect().top;
  const gap=(window.innerHeight||0)-hb-pin.offsetHeight-used-24;
  const key=s.at+"|"+(s.runs||0)+"|"+(s.picks?.length||0)+"|"+(s.looked?.length||0)+"|"+(window.innerWidth||0);
  if(artGrow.key!==key){const h=art.offsetHeight;artGrow={key,h:gap>40?Math.round(h+Math.max(0,Math.min(gap,art.offsetWidth*.75-h))):0}}
  if(artGrow.h){art.style.aspectRatio="auto";art.style.maxHeight="none";art.style.height=artGrow.h+"px"}}
 if(sc&&sc.kind==="jump"&&tapped()){const y=root.querySelector(".lf-you");if(y){y.classList.add("is-up");setTimeout(()=>y.classList.remove("is-up"),900)}}
}
// After a tap, bring the new lines and the choices on screen, with the choices at the bottom of the screen
// (so no half-screen of credits): never past the first new line, never above the scene's top.
function settle(){
 const lf=root?.querySelector(".lf"),acts=root?.querySelector(".lf-actions");if(!lf||!acts||!window.scrollTo)return;
 const vh=window.innerHeight||0;
 const body=root.querySelector(".lf-body"),whole=newEls.length&&newEls[0]===body?.firstElementChild;
 const bar=root.querySelector(".lf-bar"),pinned=bar&&getComputedStyle(bar).position==="fixed";
 // A bar pinned to the screen bottom is always in view: aim the story text just above it instead.
 const lfTop=lf.getBoundingClientRect().top,top=(whole?lf:newEls[0]||(pinned?body:acts)).getBoundingClientRect().top,bottom=pinned?body.getBoundingClientRect().bottom+bar.offsetHeight:acts.getBoundingClientRect().bottom;
 // Aim for the choices at the bottom of the screen: scroll down no further than the first new line, and up no further than the scene's top.
 // A sticky site header (during play) covers the top of the screen: aim below it.
 const hd=document.querySelector(".top"),hb=hd&&getComputedStyle(hd).position==="sticky"?Math.max(0,hd.getBoundingClientRect().bottom):0;
 let d=0;if(top<hb)d=top-hb-8;else{d=bottom-(vh-12);d=d>0?Math.min(d,top-hb-8):Math.max(d,Math.min(0,lfTop-hb))}
 // Instant (overriding the page's smooth scrolling), so a quick second tap never races a scroll still in flight.
 if(Math.abs(d)>2)window.scrollTo({top:window.scrollY+d,behavior:"instant"});
 // A ringed (hinted) option is never left below the fold.
 const rg=root.querySelector(".is-ring");if(rg){const r=rg.getBoundingClientRect(),limit=vh-(pinned?bar.offsetHeight:0)-8;if(r.bottom>limit)window.scrollTo({top:window.scrollY+r.bottom-limit,behavior:"instant"})}}
// A tap in the first 350 ms after new choices are drawn was meant for the screen before (often a fast tap on Continue, which
// sits where choice 1 appears on wide screens):
// it never picks, but the touched card pulses and says "tap again to choose it", so the tap is not lost silently.
const hold=e=>{if(Date.now()>=choiceGuard)return false;const b=e.target.closest?.("[data-lf]");
 if(b){b.dataset.again=U("again1");b.classList.add("is-again","is-pulse");setTimeout(()=>b.classList.remove("is-pulse"),160)}return true};
function onClick(e){
 let b=e.target.closest?.("[data-lf]");
 // A tap anywhere on the dialogue (the story text or its picture) continues, the same as the Continue button in the bar
 // below it: no extra confirm, no long-press (SPEC-human-pace C4). A tap on a hint does not: the hint stays until its action (A3).
 if(!b&&view==="play"&&root?.contains(e.target)&&e.target.closest?.(".lf-body,.lf-art"))b=root.querySelector('.lf-bar [data-lf="beat"],.lf-bar [data-lf="next"]');
 if(!b||!root?.contains(b))return;
 const k=b.dataset.lf,v=b.dataset.v;
 // A tap while new lines are still fading in, or in their first 0.5 s, only finishes the fade: the tap that closed one line
 // never skips the next (A2).
 // (Choices, looks and places are exempt: their own guard below already ignores a tap that comes too soon.)
 if(view==="play"&&!["pick","look","visit","hop"].includes(k)&&Date.now()<Math.max(fadeEnd,beatGuard)&&newEls.some(el=>el.isConnected)){fadeEnd=0;newEls.forEach(el=>{el.style.transition="none";el.classList.remove("is-pre");void el.offsetWidth;el.style.transition=""});return}
 if(k==="start"){s=fresh();saveData.run=null;view="play";enter(s.at);render();settle();return}
 if(k==="resume"){s=saveData.run;view="play";render();return}
 if(k==="skip"){skip();render();settle();return}
 if(k==="again"){s=fresh();view="play";track("life_restarted",{world:life.id});enter(s.at);render();(root.closest?.("section")||root).scrollIntoView?.({block:"start",behavior:"instant"});return}
 if(view!=="play")return;
 if(k==="beat"){s.beat=(s.beat||0)+1;closeNotes=true;fx("tap");persist();render();settle();return}
 // In a tutorial scene, the first line an action adds is the next one on screen.
 const sc0=scene(),n0=beatsOn(sc0)?beatsOf(allLines(sc0)).length:0,queue=()=>{if(beatsOn(sc0)&&scene()===sc0)s.beat=Math.min(n0,beatsOf(allLines(sc0)).length-1)};closeNotes=true;
 if(k==="jump"){jump();queue();render();settle();return}
 if(k==="pick"){if(hold(e))return;pick(+v);queue();render();settle();return}
 if(k==="look"){if(hold(e))return;look(+v);queue();render();settle();return}
 if(k==="visit"){if(hold(e))return;visit(v);render();settle();return}
 if(k==="hop"){if(hold(e))return;hop(v);render();settle();return}
 if(k==="next"){next();render();settle();return}
}
let wired=false;
function open(id,el,o={}){
 life=LIVES()[id];if(!life)return false;root=el;opts=o;clock=null;saveData=load(id);
 s=saveData.run&&life.scenes[saveData.run.at]?saveData.run:null;view="title";
 // A night not yet begun opens straight on its first scene, one tap from the lobby; a saved night still offers resume or restart.
 if(!s){s=fresh();view="play";enter(s.at)}
 if(!wired){wired=true;document.addEventListener("click",onClick)}
 render();return true}
function close(){clearTimeout(timer);stopTicks();watch?.disconnect();clock=null;root=null}
// For the home page's ending atlas: what this player has found in a life, read from its own save.
function album(id,lg){const lf=LIVES()[id];if(!lf)return null;const d=load(id),pick=v=>Array.isArray(v)?v[lg==="zh"?0:1]:v;
 return {found:lf.endings.filter(e=>d.found.includes(e.id)).length+(d.secret?1:0),total:lf.endings.length+1,
  items:lf.endings.map(e=>({t:pick(e.t),stars:e.stars,hint:pick(e.hint),got:d.found.includes(e.id)})).concat([{t:pick(lf.secret.t),hint:pick(lf.secret.hint),got:!!d.secret,secret:true}])}}
// After a finished night, the opening (16:40-16:50) can be skipped; Margot's note still goes into the notebook.
function skip(){const sc=scene();if(!sc.skip||!sc.skip.if(s))return;s.jumped=true;s.f.skipped=true;if(sc.skip.clue&&!s.clues.includes(sc.skip.clue))s.clues.push(sc.skip.clue);fx("tap");enter(sc.skip.to)}
window.ElsewhereLife={has:id=>!!LIVES()[id],open,close,render,album,
 _:{pace:PACE,use(id,d,o){life=LIVES()[id];saveData=d||{v:1,found:[],secret:false,runs:0,run:null};opts=o||{};s=fresh();enter(s.at);return s},
  get s(){return s},playView:()=>{view="play"},scene,beats:()=>beatOn()?beatsOf(allLines(scene())):[],choicesOf:()=>choicesOf(scene()),pick,look,next,visit,hop,hops,jump,skip,lookLeft,get save(){return saveData},html:()=>scene().kind==="end"?endHtml():sceneHtml()}};
})();
