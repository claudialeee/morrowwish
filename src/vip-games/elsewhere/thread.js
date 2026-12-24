/* Elsewhere VIP: the thread through all five lives (PA 01:38Z, jxianhua 17:3x PST).
 * 1. The hook: every life card says its surprise in one line.
 * 2. The thread: an unsigned letter. Finishing a life (any ending) reveals that life's line. With all five lines
 *    the letter is signed: the sender is the other you, who stopped one step short of every life and mailed them to you.
 * 3. Tomorrow: once a life is finished, the people you met there write to you, one letter a day (two per life, ten in all).
 *    The first comes at once; each letter's P.S. names tomorrow's writer. The letters come from the integration worker's
 *    passed draft (STORY-LINE.md 10b9dbf7, /tmp/ew-ret/work/letters.js), with Mrs. Bell's letter rewritten (no cut-life name).
 * Reads each life's own save (found endings); its own save holds only the letters delivered. No art, no telemetry. */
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
 moon:L("天像要塌下来了，客人们却鼓起了掌。","The sky seems to fall, yet the guests applaud."),
 maldives:L("岛为什么只剩一半的速度？","Why is the island sailing at half speed?")};
// The letter: one line per life, each true from that life's story.
const LINE={
 amalfi:L("我六岁也画过那只歪柠檬，后来再没回去。","I drew that wonky lemon at six, too, and never went back."),
 paris:L("巴黎的最后一天，我一句话也没说。","On my last day in Paris, I never said a word."),
 tokyo:L("巨蛋开场前，我把麦克风还了回去。","Before the Dome show, I handed back the mic."),
 moon:L("月球酒店的钥匙也曾寄到我手上，我没敢去。","The key to the Moon hotel came to me once. I didn't dare go."),
 maldives:L("舅公的信，我锁进了抽屉，一直没拆。","My great-uncle's letter went into a drawer, unopened.")};
const SIGN=[L("五种人生，我都走到了门口，又转身走了。所以，我把它们寄给了你。","I walked away at the door of all five lives. So I sent them to you."),
 L("——另一个你，那个每次都在门口转身的人","— The other you, the one who always turned away at the door"),
 L("附：我的第十张字条会告诉你，这一次我有没有出发。","P.S. My tenth note will tell you whether, this time, I set out.")];
// Morning letters: three lines from someone you met, read in half a minute. Never the life's hidden truth.
const LETTERS=[
 {id:"moon-ella",life:"moon",from:L("艾拉","Ella"),about:L("她看见地球上亮了一盏灯。","she saw a light come on down on Earth."),
  lines:[L("酒店的望远镜，我还每天在看。","I still look through the hotel telescope every day."),L("有一晚，地球上你住的那座城亮了一下。","One night, the city where you live lit up for a moment."),L("我猜，是你开了灯。","I guess that was you turning on a light.")]},
 {id:"tokyo-yuki",life:"tokyo",from:L("小雪","Yuki"),about:L("她又路过了涩谷那个路口。","she walked past that Shibuya corner again."),
  lines:[L("昨晚收工后，我在涩谷那个路口站了一会儿。","After work last night I stood at that Shibuya corner for a while."),L("有个小姑娘在那儿唱歌，跑调了。","A girl was singing there, off key."),L("我还是停下来，听完了。","I stopped and listened to the end anyway.")]},
 {id:"amalfi-gino",life:"amalfi",from:L("吉诺","Gino"),about:L("今年的晚宴，他又多搬了一把椅子。","at this year's dinner he carried up one chair too many again."),
  lines:[L("今年的晚宴，我还是多搬了一把小椅子。","For this year's dinner I still carried up one extra little chair."),L("习惯了，改不掉。","Old habit. I can't break it."),L("露琪亚说，这样挺好。","Lucia says that's fine.")]},
 {id:"maldives-aisha",life:"maldives",from:L("艾莎","Aisha"),about:L("她又潜到了岛底。","she dived under the island again."),
  lines:[L("今天我又潜到了岛底。","Today I dived under the island again."),L("绳子上的东西，长得比去年快。","What grows on the ropes is growing faster than last year."),L("舅公要是看见，会笑的。","Your great-uncle would have smiled.")],
  // The warm letter needs kept ropes (home, moonlit). After only cut-rope or wrong-clue nights she writes plainly.
  alt:{when:v=>!v.found.some(e=>e==="home"||e==="moonlit"),
   lines:[L("今天我又潜到了岛底。","Today I dived under the island again."),L("留下的绳子上，东西还在长。","On the ropes that stayed, things are still growing."),L("下次来，我带你下去看。","Next time you come, I'll take you down to see.")]}},
 {id:"paris-thomas",life:"paris",from:L("托马","Thomas"),about:L("咖啡馆靠窗的位子，坐了别人。","someone else took the café's window seat."),
  lines:[L("咖啡馆那个靠窗的位子，今天坐着别人。","Someone else sat in the café's window seat today."),L("我还是给他留了一杯。","I still kept a cup for him."),L("习惯这种东西，比咖啡还难戒。","Habits are harder to quit than coffee.")]},
 {id:"moon-bell",life:"moon",from:L("贝尔太太","Mrs. Bell"),about:L("她想问问你录音的事。","she wants to ask about the recording."),
  lines:[L("那段录音，你听完了吗？","Did you listen to the whole tape?"),L("后半句，才是她真正想说的。","The second half was what she really meant."),L("这是我活到这把年纪才明白的。","It took me this long to learn that.")],
  // After the Moon secret (who she is), the tape is already explained: she writes about the photo instead.
  alt:{when:v=>!!v.secret,about:L("她想跟你说说那张旧照片。","she wants to tell you about the old photo."),
   lines:[L("办公室墙上那张旧照片里，另一个宇航员是我。","In the old photo on the office wall, the other astronaut is me."),L("第一次登月，是我们两个。","The first landing was the two of us."),L("这一次，换你替她照看客人。","This time it's you who looks after her guests.")]}},
 {id:"tokyo-riko",life:"tokyo",from:L("莉子","Riko"),about:L("她要开自己的第一场演出了。","she is about to play her first show of her own."),
  lines:[L("下周，我要开自己的第一场演出了。","Next week I play my first show of my own."),L("只有三百个座位。","Only three hundred seats."),L("我答应自己，一个音都不对口型。","I promised myself not to lip-sync a single note.")]},
 {id:"amalfi-lucia",life:"amalfi",from:L("露琪亚","Lucia"),about:L("她终于写下了一份配方。","she finally wrote a recipe down."),
  lines:[L("罗莎的柠檬蛋糕，配方我一直没写下来。","I never wrote down Rosa's lemon cake recipe."),L("昨晚，我试着写了。","Last night I tried."),L("写到最后一步才想起来，那一步是她教我的。","Only at the last step did I remember she taught me that one.")]},
 {id:"maldives-hassan",life:"maldives",from:L("哈桑","Hassan"),about:L("他改了一张旧海图。","he corrected an old chart."),
  lines:[L("我把那张旧海图收起来了。","I've put the old chart away."),L("上面那个「礁」字，我用铅笔划掉了。","I pencilled out the word “reef” on it."),L("四十年前，我也想这么划一次。","Forty years ago I wanted to do the same.")]},
 {id:"paris-jacques",life:"paris",from:L("老雅克","Old Jacques"),about:L("他要寄一本书给你。","he is sending you a book."),
  lines:[L("我的账本，又翻回了第一页。","My ledger is back on its first page."),L("你买走的那第一本书，我又进了一本。","I've got in another copy of the first book you bought."),L("包好了，今天寄给你。","It's wrapped, and goes to you today.")]}];
// Folded into every morning letter, in the unsigned letter's handwriting: the other you, one step a day, stops turning
// back. They go by how many letters have come, so they always read in order; the tenth ends the arc.
const NOTES=[
 L("你过的那种日子，我也想试一次。","The life you just lived: I'd like to try it once."),
 L("那封一直没拆的信，我拆开了。","That letter I kept sealed: I opened it."),
 L("今天在橱窗前，我跟一个陌生人说了声早。","At a shop window today, I said good morning to a stranger."),
 L("我买了一张去海边的车票，还没上车。","I bought a ticket to the sea. I haven't boarded yet."),
 L("我上车了。","I boarded."),
 L("车开得很慢，我没有下去。","The train was slow. I didn't get off."),
 L("我在一个路口唱了一句，有人停下来听。","I sang one line at a corner, and someone stopped to listen."),
 L("我给一个很久没联系的人写了信。","I wrote to someone I'd lost touch with."),
 L("明天，我要做一件一直没做成的事。","Tomorrow I'll do the one thing I never got done."),
 L("我出发了。这一次，我没有转身。","I set out. This time I didn't turn back.")];
const UI={
 note:L("信里夹着一张字条，和那封没署名的信是同一个笔迹：","A note is folded inside, in the same hand as the unsigned letter:"),
 letter:L("一封没署名的信","An unsigned letter"),
 letterSigned:L("另一个你的信","A letter from the other you"),
 lines:L("信上浮现 %n / 5 行","Letter: %n / 5 lines"),
 how:L("每过完一段人生，信上就浮现一行。","Finish a life, and a line appears on the letter."),
 blank:L("过完%p后浮现","Appears after %p"),
 who:L("谁把这五种人生寄给了你？","Who mailed you these five lives?"),
 signed:L("信写完了。","The letter is complete."),
 mail:L("今日来信 · %w（%p）","TODAY'S LETTER · %w (%p)"),
 mailNone:L("过完一段人生，那里认识的人就会给你写信，每天一封。","Finish a life, and the people you met there write to you: one letter a day."),
 mailCount:L("来信 %n / 10","Letters %n / 10"),
 notesHow:L("每封信里，都夹着另一个你的一张字条。第十张，是另一个你的结局。","Each letter holds a note from the other you. The tenth tells how their story ends."),
 ps:L("附言：明天%w（%p）会来信——%a","P.S. Tomorrow %w (%p) writes: %a"),
 psLife:L("附言：过完%p，那里的人也会给你写信。","P.S. Finish %p, and someone there will write to you too."),
 psDone:L("附言：十封信都到了。","P.S. All ten letters are in."),
 waitLife:L("过完%p，那里的人也会给你写信。","Finish %p, and someone there will write to you too."),
 allIn:L("十封信都到了。","All ten letters are in."),
 gained:L("信多了一行（%n / 5）","The letter gains a line (%n / 5)"),
 left:L("还差 %n 行。","%n lines to go."),
 left1:L("还差最后 1 行。","One line to go."),
 go:L("去%p","Go to %p"),
 begin:L("从%p开始","Start in %p"),
 nextUp:L("下一段人生：%p","Next life: %p"),
 again:L("这一行，早已在信上（%n / 5）","This line is already on the letter (%n / 5)"),
 writes:L("今天的信已经读过了。明天早上，还会有一封。","Today's letter is read. Another comes tomorrow morning."),
 first:L("回到大厅，今天的信已经在等你。","Back in the lobby, today's letter is waiting.")};
const KEY="elsewhere_thread_v1";
const T=(v,lg)=>Array.isArray(v)?v[lg==="zh"?0:1]:v;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
const U=(k,lg,o={})=>T(UI[k],lg).replace(/%(\w)/g,(m,x)=>x in o?o[x]:m);
const nm=(id,lg)=>lg==="zh"?"【"+T(NAME[id],lg)+"】":T(NAME[id],lg);
const shown=()=>ORDER.filter(id=>window.ElsewhereLife?.has(id));
function load(){try{const d=JSON.parse(localStorage.getItem(KEY)||"null");if(d&&d.v===1&&Array.isArray(d.read))return d}catch{}return {v:1,read:[],day:null,today:null}}
function save(d){try{localStorage.setItem(KEY,JSON.stringify(d))}catch{}}
// A life counts once any of its endings is in its own save.
const done=id=>!!window.ElsewhereLife?.album(id,"en")?.found;
function dayIndex(now){const d=now||new Date();return Math.floor(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/864e5)}
const byId=id=>LETTERS.find(x=>x.id===id);
// A letter can vary with what the player found in its life (alt.when reads that life's save).
function lifeSave(id){try{const v=JSON.parse(localStorage.getItem("elsewhere_life_"+id+"_v1")||"null");if(v&&Array.isArray(v.found))return v}catch{}return {found:[],secret:false}}
// The variant is fixed the first time a letter is shown (its P.S. or the letter), so the P.S. and the letter agree.
function pick(x,d){const a=x.alt;let on=false;if(a){d.alts=d.alts||{};if(!(x.id in d.alts)){d.alts[x.id]=!!a.when(lifeSave(x.life));save(d)}on=d.alts[x.id]}return on?{about:a.about||x.about,lines:a.lines}:{about:x.about,lines:x.lines}}
// The next letter not yet delivered from a life the player has finished.
const nextLetter=d=>LETTERS.find(x=>!d.read.includes(x.id)&&shown().includes(x.life)&&done(x.life))||null;
// One letter a day: on the first look of a calendar day with a finished life, the next letter arrives.
// A day with nothing to deliver stays open, so a first life finished later that day brings its letter at once.
// The writer a P.S. named comes next, as promised.
const due=d=>{const p=d.next&&byId(d.next);return p&&!d.read.includes(p.id)&&done(p.life)?p:nextLetter(d)};
function sync(now){const d=load(),k=dayIndex(now);if(d.day!=null&&k<=d.day)return d;const n=due(d);if(!n)return d;d.day=k;d.today=n.id;d.read.push(n.id);d.next=nextLetter(d)?.id||null;save(d);return d}
// Once a P.S. has a writer to name, that writer is pinned, so the name shown is the one who comes.
function state(now){const ids=shown(),got=ids.filter(done),d=sync(now);if(!d.next&&d.read.length){const n=nextLetter(d);if(n){d.next=n.id;save(d)}}return {ids,got,d,today:d.day===dayIndex(now)?byId(d.today):null}}
function hook(id,lg){return HOOK[id]?T(HOOK[id],lg):""}
// The first life not yet lived, in lobby order.
function nextLife(){return shown().find(x=>!done(x))||null}
// The lobby's main button follows the thread: the first unlived life (null once all five are lived).
function startButton(lg){const id=nextLife();if(!id)return null;return {id,label:U(shown().some(done)?"nextUp":"begin",lg,{p:nm(id,lg)})}}
function psLine(d,lg){const n=due(d);if(n)return U("ps",lg,{w:T(n.from,lg),p:T(NAME[n.life],lg),a:T(pick(n,d).about,lg)});
 const l=nextLife();return l?U("psLife",lg,{p:nm(l,lg)}):U("psDone",lg)}
// With no letter today: the promise of one, or (once letters have come) what brings the next.
const quiet=(d,lg)=>!d.read.length?U("mailNone",lg):nextLife()?U("waitLife",lg,{p:nm(nextLife(),lg)}):U("allIn",lg);
function letterHtml(st,lg){const x=st.today;if(!x)return st.d.read.length?'<div class="ew-mail"><p><b>'+esc(U("mailCount",lg,{n:st.d.read.length}))+'</b></p><p class="ew-thread-how">'+esc(quiet(st.d,lg))+'</p></div>':'';
 return '<details class="ew-mail" open><summary><b>'+esc(U("mail",lg,{w:T(x.from,lg),p:T(NAME[x.life],lg)}))+'</b><span>'+esc(U("mailCount",lg,{n:st.d.read.length}))+'</span></summary>'+
  pick(x,st.d).lines.map(l=>'<p>'+esc(T(l,lg))+'</p>').join("")+'<p class="ew-mail-ps">'+esc(psLine(st.d,lg))+'</p>'+
  '<p class="ew-mail-note"><small>'+esc(U("note",lg))+'</small><br>'+esc(T(NOTES[Math.min(st.d.read.length,NOTES.length)-1],lg))+'</p><p class="ew-thread-how">'+esc(U("notesHow",lg))+'</p></details>'}
// The lobby panel: today's letter, then the unsigned letter so far.
function lobbyHtml(lg,now){
 const st=state(now),{ids,got}=st;if(!ids.length)return "";const all=got.length===ids.length;
 const lines=ids.map(id=>got.includes(id)?'<li class="is-got">'+esc(T(LINE[id],lg))+'</li>':'<li class="is-locked">'+esc(U("blank",lg,{p:nm(id,lg)}))+'</li>').join("");
 return '<section class="ew-thread" id="letter" aria-label="'+esc(U(all?"letterSigned":"letter",lg))+'">'+letterHtml(st,lg)+
  '<div class="ew-thread-head"><h2>'+esc(U(all?"letterSigned":"letter",lg))+'</h2><span>'+esc(U("lines",lg,{n:got.length}))+'</span></div>'+
  '<p class="ew-thread-ask">'+esc(all?U("signed",lg):U("who",lg))+'</p>'+(got.length?'':'<p class="ew-thread-how">'+esc(U("how",lg))+'</p>')+'<ol>'+lines+'</ol>'+
  (all?'<p class="ew-thread-sign">'+SIGN.map(x=>esc(T(x,lg))).join('<br>')+'</p>':'')+
  (all?'':'<button type="button" class="soft-link" data-world="'+nextLife()+'">'+esc(U("go",lg,{p:nm(nextLife(),lg)}))+' ↗</button>')+'</section>'}
// Short line under the lobby buttons, so today's letter (or the promise of one) is seen before any scroll.
function todayLine(lg,now){const st=state(now);if(!st.ids.length)return "";const x=st.today;
 return x?U("mail",lg,{w:T(x.from,lg),p:T(NAME[x.life],lg)}):quiet(st.d,lg)}
// The end card: this life's line, who will write, and the way to the next life.
function endHtml(id,lg,now,o={}){
 // Without this life's own save (no storage) the thread cannot count it, so it says nothing.
 if(!LINE[id]||!done(id))return "";const ids=shown(),got=ids.filter(done),d=load();const left=ids.filter(x=>!got.includes(x)),all=!left.length,nx=nextLife();
 // A letter waits in the lobby when none has come today yet and a finished life has one to send.
 const waiting=d.day!==dayIndex(now)&&!!due(d);
 // After today's letter: tomorrow's only if a lived life still has one to send; else what brings the next.
 const after=due(d)?U("writes",lg):nx?U("waitLife",lg,{p:nm(nx,lg)}):U("allIn",lg);
 return '<div class="ew-thread-end"><p class="lf-meta">'+esc(U(o.first===false?"again":"gained",lg,{n:got.length}))+'</p><p class="ew-thread-line">'+(lg==="zh"?"「":"“")+esc(T(LINE[id],lg))+(lg==="zh"?"」":"”")+'</p>'+
  '<p class="lf-meta">'+esc(waiting?U("first",lg):after)+'</p>'+
  (all?'<p class="ew-thread-sign">'+SIGN.map(x=>esc(T(x,lg))).join('<br>')+'</p>':'<p class="ew-thread-next">'+esc(U(left.length===1?"left1":"left",lg,{n:left.length}))+'</p><button type="button" class="big-btn ew-go" data-world="'+nx+'">'+esc(U("go",lg,{p:nm(nx,lg)}))+'</button>')+'</div>'}
window.ElsewhereThread={ORDER,HOOK,LINE,SIGN,LETTERS,NOTES,UI,hook,lobbyHtml,todayLine,endHtml,nextLife,startButton,state,sync,KEY};
})();
