/* Elsewhere VIP: the thread through all five lives (PA 01:38Z, jxianhua 17:3x PST).
 * 1. The hook: every life card says its surprise in one line.
 * 2. The thread: an unsigned letter. Finishing a life (any ending) reveals that life's line. With all five lines
 *    the letter is signed: the sender is the other you, who stopped one step short of every life and mailed them to you.
 * 3. Tomorrow: each day one life carries the postmark. Finish that life on that day and the letter gains its P.S.
 *    (a hint to that life's hidden ✦ ending). The lobby always shows today's postmark and tomorrow's.
 * Reads each life's own save (found endings); its own save holds only the P.S. it has collected. No art, no telemetry. */
(()=>{"use strict";
const L=(zh,en)=>[zh,en];
// Lobby order of the thread; the postmark goes round it one life a day.
const ORDER=["amalfi","paris","tokyo","moon","maldives"];
const NAME={amalfi:L("阿马尔菲","Amalfi"),paris:L("巴黎","Paris"),tokyo:L("东京","Tokyo"),moon:L("月球","the Moon"),maldives:L("马尔代夫","the Maldives")};
// One line on the card: the surprise each life promises.
const HOOK={
 amalfi:L("门牌上那只歪柠檬，藏着你忘了的事。","The wonky lemon on the house sign holds something you forgot."),
 paris:L("他每天烤一个不卖的面包。给谁的？","Every day he bakes one loaf he won't sell. For whom?"),
 tokyo:L("嗓子一点都不疼，那破音是哪来的？","Your throat doesn't hurt. So where did that crack come from?"),
 moon:L("天像要塌下来了，客人们却会鼓掌。","The sky seems to fall, and the guests will applaud."),
 maldives:L("岛走得这么慢，是因为它拖着一样东西。","The island is slow because it's towing something.")};
// The letter: one line per life, each true from that life's story.
const LINE={
 amalfi:L("我六岁也画过那只歪柠檬，后来再没回去。","I drew that wonky lemon at six, too, and never went back."),
 paris:L("巴黎的最后一天，我一句话也没说。","On my last day in Paris, I never said a word."),
 tokyo:L("巨蛋开场前，我把麦克风还了回去。","Before the Dome show, I handed back the mic."),
 moon:L("月球酒店的钥匙也曾寄到我手上，我没敢去。","The key to the Moon hotel came to me once. I didn't dare go."),
 maldives:L("舅公的信，我锁进了抽屉，一直没拆。","Great-uncle's letter went in a drawer, unopened.")};
const SIGN=[L("这五种人生，我都只差一步。所以，我把它们都寄给了你。","I stopped one step short of all five lives. So I sent them to you."),
 L("——另一个你，那个总在最后一步停下的人","— The other you, who always stopped at the last step")];
// The P.S. a postmark brings: the way to that life's hidden ✦ ending.
const PS={
 amalfi:L("附言：吉诺和露琪亚，各替罗莎收着一样东西。","P.S. Gino and Lucia each kept something for Rosa."),
 paris:L("附言：河边的老雅克，记得你的第一本书。","P.S. Old Jacques by the river remembers your first book."),
 tokyo:L("附言：摇头吧，再翻翻化妆间的抽屉。","P.S. Shake your head, then check the dressing-room drawer."),
 moon:L("附言：贝尔太太认识每个人，问问她是谁。","P.S. Mrs. Bell knows everyone. Ask her who she is."),
 maldives:L("附言：细看1985年照片里掌舵的男孩，再看哈桑的手。","P.S. Study the boy at the helm in the 1985 photo, then Hassan's hand.")};
const UI={
 letter:L("一封没署名的信","An unsigned letter"),
 lines:L("信上已显出 %n / 5 行","Letter: %n / 5 lines"),
 how:L("每活完一种人生，信就多出一行。","Finish a life, and the letter gains a line."),
 blank:L("活完%p后揭晓","Revealed after %p"),
 who:L("谁把这五种人生寄给了你？","Who mailed you these five lives?"),
 today:L("今日邮戳 · %p","TODAY'S POSTMARK · %p"),
 todayDo:L("今天走完%p，信背面会多一句附言。","Finish %p today for a P.S. on the letter."),
 todayDone:L("今天的附言已经收到。","Today's P.S. is in."),
 tomorrow:L("明天：%p","Tomorrow: %p"),
 psHead:L("附言 %n / 5","P.S. %n / 5"),
 psAll:L("附言收齐了：五个你，终于都出发了。","Every P.S. is in. All five of you have set out at last."),
 gained:L("信多了一行（%n / 5）","The letter gains a line (%n / 5)"),
 nextAt:L("下一行，藏在%p。","The next line waits in %p."),
 go:L("去%p","Go to %p"),
 signed:L("信写完了。","The letter is complete."),
 stamped:L("今日邮戳：信背面多了一行附言","Today's postmark: a P.S. on the letter")};
const KEY="elsewhere_thread_v1";
const T=(v,lg)=>Array.isArray(v)?v[lg==="zh"?0:1]:v;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
const U=(k,lg,o={})=>T(UI[k],lg).replace(/%(\w)/g,(m,x)=>x in o?o[x]:m);
const nm=(id,lg)=>lg==="zh"?"【"+T(NAME[id],lg)+"】":T(NAME[id],lg);
const shown=()=>ORDER.filter(id=>window.ElsewhereLife?.has(id));
function load(){try{const d=JSON.parse(localStorage.getItem(KEY)||"null");if(d&&d.v===1&&Array.isArray(d.ps))return d}catch{}return {v:1,ps:[]}}
function save(d){try{localStorage.setItem(KEY,JSON.stringify(d))}catch{}}
// A life counts once any of its endings is in its own save.
const done=id=>!!window.ElsewhereLife?.album(id,"en")?.found;
// The postmark: one life per local calendar day, round the lobby order.
function dayIndex(now){const d=now||new Date();return Math.floor(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/864e5)}
function postmark(now,ahead=0){const ids=shown();return ids.length?ids[(dayIndex(now)+ahead)%ids.length]:null}
// Called by the engine when a life reaches its end: today's life earns its P.S. Returns true when it was new.
function ended(id,now){if(id!==postmark(now))return false;const d=load();if(d.ps.includes(id))return false;d.ps.push(id);save(d);return true}
function state(){const ids=shown(),got=ids.filter(done),ps=load().ps.filter(id=>ids.includes(id));return {ids,got,ps}}
function hook(id,lg){return HOOK[id]?T(HOOK[id],lg):""}
// The lobby panel: the letter so far, today's postmark and tomorrow's.
function lobbyHtml(lg,now){
 const {ids,got,ps}=state();if(!ids.length)return "";
 const today=postmark(now),next=postmark(now,1),all=got.length===ids.length;
 const lines=ids.map(id=>got.includes(id)?'<li class="is-got">'+esc(T(LINE[id],lg))+'</li>':'<li class="is-locked">'+esc(U("blank",lg,{p:nm(id,lg)}))+'</li>').join("");
 return '<section class="ew-thread" id="letter" aria-label="'+esc(U("letter",lg))+'"><div class="ew-thread-head"><h2>'+esc(U("letter",lg))+'</h2><span>'+esc(U("lines",lg,{n:got.length}))+'</span></div>'+
  '<p class="ew-thread-ask">'+esc(all?U("signed",lg):U("who",lg))+'</p>'+(got.length?'':'<p class="ew-thread-how">'+esc(U("how",lg))+'</p>')+'<ol>'+lines+'</ol>'+
  (all?'<p class="ew-thread-sign">'+SIGN.map(x=>esc(T(x,lg))).join('<br>')+'</p>':'')+
  '<div class="ew-postmark"><b>'+esc(U("today",lg,{p:T(NAME[today],lg)}))+'</b><span>'+esc(ps.includes(today)?U("todayDone",lg):U("todayDo",lg,{p:nm(today,lg)}))+'</span><span>'+esc(U("tomorrow",lg,{p:T(NAME[next],lg)}))+'</span>'+
  (ps.includes(today)?'':'<button type="button" class="soft-link" data-world="'+today+'">'+esc(U("go",lg,{p:nm(today,lg)}))+' ↗</button>')+'</div>'+
  (ps.length?'<div class="ew-ps"><strong>'+esc(U("psHead",lg,{n:ps.length}))+'</strong>'+ids.filter(id=>ps.includes(id)).map(id=>'<p>'+esc(T(PS[id],lg))+'</p>').join("")+(ps.length===ids.length?'<p>'+esc(U("psAll",lg))+'</p>':'')+'</div>':'')+'</section>'}
// Short line under the lobby buttons, so the postmark is seen before any scroll.
function todayLine(lg,now){const ids=shown();if(!ids.length)return "";const t=postmark(now),n=postmark(now,1),got=load().ps.includes(t);
 return U("today",lg,{p:T(NAME[t],lg)})+(lg==="zh"?"：":": ")+(got?U("todayDone",lg):U("todayDo",lg,{p:nm(t,lg)}))}
// The end card: this life's line, the P.S. if today's postmark was earned, and the way to the next line.
function endHtml(id,lg,stamped){
 if(!LINE[id])return "";const {ids,got}=state();const left=ids.filter(x=>!got.includes(x)),all=!left.length;
 return '<div class="ew-thread-end"><p class="lf-meta">'+esc(U("gained",lg,{n:got.length}))+'</p><p class="ew-thread-line">「'+esc(T(LINE[id],lg))+'」</p>'+
  (stamped?'<p class="lf-meta">'+esc(U("stamped",lg))+'</p><p class="ew-thread-line">'+esc(T(PS[id],lg))+'</p>':'')+
  (all?'<p class="ew-thread-sign">'+SIGN.map(x=>esc(T(x,lg))).join('<br>')+'</p>':'<p class="ew-thread-next">'+esc(U("nextAt",lg,{p:nm(left[0],lg)}))+'</p><button type="button" class="big-btn ew-go" data-world="'+left[0]+'">'+esc(U("go",lg,{p:nm(left[0],lg)}))+'</button>')+'</div>'}
window.ElsewhereThread={ORDER,HOOK,LINE,PS,SIGN,UI,hook,lobbyHtml,todayLine,endHtml,ended,postmark,state,KEY};
})();
