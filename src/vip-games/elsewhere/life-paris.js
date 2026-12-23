/* Elsewhere VIP — Life: "A New Love Story in Paris". Your last day in Paris; one shy night baker; one locked stair door.
 * The truth (never stated until the end): for three months the player changed the bookshop window every morning at 9:00,
 * and Émile answered each book with one bread in the bakery window the next morning ("not for sale"). Today's last book,
 * Around the World in Eighty Days, and the "Help wanted" sign Martine hung at 8:50 (for a holiday temp, which he took to
 * mean her replacement), told him she is leaving, so he never went to sleep: he spent the day shaping a slow-rising globe
 * dough upstairs and asked his aunt Hélène to keep her off the stairs until it was baked. She keeps that promise, and
 * also wants to hear the player say it first. The airport bus leaves at 18:50. Built on life-engine.js; one story sentence per tap (groupN:1). */
(()=>{"use strict";
const L=(zh,en)=>[zh,en];
const N=null;// narrator
const has=(s,c)=>s.clues.includes(c);
const PEOPLE={emile:L("埃米尔","Émile"),helene:L("伊莲娜姑妈","Aunt Hélène"),martine:L("玛蒂娜太太","Madame Martine"),thomas:L("托马","Thomas"),jacques:L("老雅克","Old Jacques"),anne:L("小安","Anne"),you:L("你","You")};
const CLUES={
 offer:{t:L("聘书","The job offer"),d:L("玛蒂娜太太的聘书：签了，你就能留下当正式店员。","Madame Martine's offer: sign it and you can stay on for good.")},
 martine:{t:L("玛蒂娜看见的","What Martine saw"),d:L("「他每天九点零五分，站在我的橱窗前。」","“Every day at 9:05 he stands at my window.”")},
 sale:{t:L("非卖品","Not for sale"),d:L("鲸鱼面包的标签：「非卖品」。埃米尔每天只烤一个，从来不卖。","The whale's label: “Not for sale.” Émile bakes one a day and never sells it.")},
 wall:{t:L("照片墙","The photo wall"),d:L("狐狸、南瓜马车、长袜子、鲸鱼……三个月，每天一张，都写着日期。","A fox, a pumpkin coach, a long stocking, a whale… one a day for three months, each dated.")},
 nine:{t:L("九点零五分","9:05"),d:L("托马：三个月，他每天九点零五分在你橱窗前站三分钟。","Thomas: for three months, at 9:05, he stands at your window for three minutes.")},
 seat:{t:L("靠窗的位子","The window seat"),d:L("他在咖啡馆常坐的位子，只看得见你的橱窗。","His usual café seat looks onto one thing: your window.")},
 jacques:{t:L("老雅克","Old Jacques"),d:L("「他每天傍晚来问：她今天摆的那本，讲的是什么。」","“Every evening he asks me what her book of the day is about.”")},
 first:{t:L("第一本","The first book"),d:L("雅克的旧账本：你第一天买走《小王子》，摆进了橱窗。","Jacques's ledger: on day one you bought The Little Prince for your window.")}
};
// Who says what when a clue misses (the aunt answers it; it costs one heart).
const MISS={
 offer:L("聘书是你的事，不是他的。","That offer is your business, not his."),
 martine:L("站在橱窗前的人多了。","Plenty of people stop at windows."),
 sale:L("不卖，只说明他爱面包，不说明他认识你。","Not selling them shows he loves bread, not that he knows you."),
 wall:L("一墙照片，说明他勤快。","A wall of photos shows he works hard. That's all."),
 nine:L("九点零五分，他下班路过而已。","At 9:05 he's walking home from work. That's all."),
 seat:L("他爱坐哪儿坐哪儿。","He sits where he likes."),
 jacques:L("他爱读书，又不是只读你的。","He likes books. Not only yours."),
 first:L("一本旧书，说明不了什么。","One old book proves nothing.")};
const HIT={
 offer:L("……你想留下？","…You want to stay?"),martine:L("……三个月，每一天？","…Every day, for three months?"),
 sale:L("……他从来不卖。","…He never sells them."),wall:L("……每天一张，一天也没断。","…One a day. Not one missed."),
 nine:L("……三分钟。我还以为他在看书。","…Three minutes. I thought he was looking at the books."),
 seat:L("……那个位子，只看得见你的橱窗。","…That seat looks at nothing but your window."),
 jacques:L("……他问的，是你的书。","…It's your books he asks about.")};
const SAY={
 offer:L("我口袋里有一份聘书。我可以留下。","I have a job offer in my pocket. I can stay."),
 martine:L("玛蒂娜太太说，他每天九点零五分站在她橱窗前。","Madame Martine says he stands at her window every day at 9:05."),
 sale:L("那只鲸鱼写着「非卖品」。他每天只烤一个。","The whale says “Not for sale.” He bakes one a day."),
 wall:L("三个月，每天一张，一天也没断。","Three months, one a day, not one missed."),
 nine:L("三个月，他每天九点零五分在我橱窗前站三分钟。","For three months he's stood at my window every day at 9:05."),
 seat:L("他在咖啡馆的位子，只看得见我的橱窗。","His café seat looks onto my window and nothing else."),
 jacques:L("他每天傍晚去问老雅克，我摆的书讲什么。","Every evening he asks Old Jacques what my book is about."),
 first:L("我第一天摆的书，是《小王子》。","My first window book was The Little Prince.")};
const ROUNDS={
 1:{claim:L("你根本不认识他。","You don't even know him."),ok:["nine","jacques","seat","martine"]},
 2:{claim:L("那些怪面包是做给游客看的，跟你没关系。","Those odd breads are for the tourists, not for you."),ok:["sale","jacques","wall"]},
 3:{claim:L("你今晚就走了，别让他等一个要走的人。","You leave tonight, so don't make him wait for you."),ok:["offer"]}};
const hearts=s=>3-(s.f.miss||0);
const heartText=s=>"♥".repeat(Math.max(0,hearts(s)))+"♡".repeat(Math.min(3,s.f.miss||0));
const rounds=s=>s.f.kept?3:2;
function duel(n){return {place:"stairs",time:s=>"18:"+String(30+5*(n-1)+(s.f.miss||0)*2).padStart(2,"0")+" · "+heartText(s),act:4,
 coach:n===1?L("挑一条线索，拆穿她的话","Pick the clue that answers her"):null,ring:n===1?".lf-sheet":null,
 claim:["helene",ROUNDS[n].claim],
 lines:s=>{const tried=Object.keys(CLUES).some(c=>s.f["t"+n+c]);if(tried)return [["helene",ROUNDS[n].claim]];
  const out=[];if(n===1)out.push([N,L("18:30，你一关店门就跑到了楼梯门口。","At 18:30 you lock the shop and run to the stair door.")],["helene",L("谁也别想上楼。","Nobody goes up.")],
   ["fx",L("可信度 3 格：拿错一条，少一格","Three hearts: each wrong clue costs one")]);
  out.push(["helene",ROUNDS[n].claim]);return out},
 // Every clue you hold is a card; one wrong card costs a heart and that round asks again.
 choices:s=>Object.keys(CLUES).filter(c=>has(s,c)&&!s.f["t"+n+c]).map(c=>({t:SAY[c],card:c,ev:c,
  do:s=>{if(ROUNDS[n].ok.includes(c)){s.f["r"+n]=true;s.used.push(c)}else{s.f.miss=(s.f.miss||0)+1;s.f.pend=c}},
  res:s=>s.f["r"+n]?[["helene",HIT[c]],["fx",L("说中了","That landed")]]:[["helene",MISS[c]],["fx",hearts(s)>0?L("可信度 −1","One heart lost"):L("可信度用完了","No hearts left")]]})),
 // Rule H1: a wrong card is marked tried only on Continue (as Tokyo's retry), so the miss screen keeps its lines and the
 // first beat after the pick is your card and her answer (the cause), not the bare heart line.
 next:s=>{if(s.f.pend){s.f["t"+n+s.f.pend]=true;s.f.pend=null}return hearts(s)<=0?"lost":!s.f["r"+n]?"duel"+n:n<rounds(s)?"duel"+(n+1):"reveal"}}}

// The lunch hour: each look costs half an hour; two places fit in two hours.
const clockAt=s=>{const m=13*60+s.visited.length*60+s.looked.length*30;return String(Math.floor(m/60)).padStart(2,"0")+":"+String(m%60).padStart(2,"0")};
const LOOKS=2;
const SCENES={
 window:{place:"window",time:"09:00",act:1,kind:"jump",beats:true,
  lines:[[N,L("今天是你在巴黎的最后一天。","Today is your last day in Paris.")],
   [N,L("三个月来，你在这家旧书店打工。","For three months you've worked in this old bookshop.")],
   [N,L("对面的夜班面包师，每天九点零五分路过你的橱窗。","The night baker across the street passes your window at 9:05 each day.")],
   [N,L("他叫埃米尔，三个月了，你们一句话也没说过。","He's called Émile, and in three months you've never spoken.")],
   [N,L("去机场的大巴六点五十开，七点你就不在这条街上了。","The airport bus leaves at 18:50; by seven you're gone.")],
   ["fx",L("七点前，跟埃米尔说上第一句话","Before seven, say your first words to Émile")]],
  jump:L("跳上梯子，换今天的书","Jump up the ladder, change the book"),coach:L("点一下，跳上去","Tap to jump"),ring:'[data-lf="jump"]',
  jumpedLines:[[N,L("你把《白鲸》换成最后一本：《八十天环游地球》。","You swap Moby-Dick for the last one: Around the World in Eighty Days.")],
   [N,L("九点零五分。他停在橱窗前，看了很久。","9:05. He stops at the window and looks for a long time.")],
   [N,L("他头发上有面粉，耳尖冻得通红。","There's flour in his hair, and his ears are red with cold.")],
   [N,L("书店九点半才开门，店里只有你一个人在梯子上。","The shop opens at 9:30; you're alone up the ladder.")],
   [N,L("口袋里那张字条，三个月你写了又撕了十几张。","The note in your pocket: a dozen written and torn up in three months.")],
   [N,L("你攥着它，没敢下去追。","You grip it, and don't dare go after him.")],
   [N,L("走到街角，他回头看了一眼。","At the corner, he looks back once.")]],next:"offer"},
 offer:{place:"window",time:"09:10",act:2,beats:true,coach:L("选一个。她会记住","Choose. She'll remember."),
  lines:[["martine",L("这是聘书。签了，你就能留下。","Here's a job offer. Sign it and you can stay.")]],
  choices:[
   {t:L("收下，说「我再想想」","Take it: “Let me think about it”"),ev:"keep",clue:"offer",do:s=>{s.f.kept=true},
    res:[["fx",L("玛蒂娜太太记住了","Madame Martine will remember that")],[N,L("门上的「招店员」牌子，是她今早挂的。","The “Help wanted” sign on the door went up this morning.")],
     [N,L("招的是圣诞季的临时工，不是接替你的人。","It's for a Christmas temp, not your replacement.")],[N,L("她把聘书的事记进了本子。","She notes the offer in her book.")]]},
   {t:L("还给她：「我今晚就走。」","Hand it back: “I leave tonight.”"),ev:"return",clue:"martine",do:s=>{s.f.returned=true},
    res:[["fx",L("玛蒂娜太太记住了","Madame Martine will remember that")],["martine",L("……可惜了。他每天九点零五分，站在我的橱窗前。","…A pity. Every day at 9:05 he stands at my window.")],
     [N,L("门上的「招店员」牌子，是她今早挂的。","The “Help wanted” sign on the door went up this morning.")],[N,L("招的是圣诞季的临时工，不是接替你的人。","It's for a Christmas temp, not your replacement.")]]}],
  next:"stairdoor"},
 stairdoor:{place:"street",time:"09:15",act:2,beats:true,
  lines:[[N,L("离开门还有一刻钟。你跑过街去。","A quarter of an hour before opening, you run across the street.")],
   [N,L("伊莲娜姑妈坐在楼梯门口。她看了一眼楼上，又看了一眼表。","Aunt Hélène sits by the stair door. She glances upstairs, then at her watch.")],
   ["helene",L("他下夜班在睡觉。谁也别想上楼。","He worked all night and he's asleep. Nobody goes up.")],
   [N,L("字条不行。这次，你想当面说。","Not a note. This time you want to say it to his face.")],
   [N,L("你第一次绕到面包店朝另一条街的橱窗。","For the first time you walk round to the bakery's other window.")],
   [N,L("里面摆着一个鲸鱼形状的大面包。","Inside sits a big whale-shaped loaf.")],
   [N,L("游客排着队跟它拍照。","Tourists queue to take photos with it.")],
   [N,L("咖啡馆里，他常坐的那个位子今天空着。","In the café, his usual seat is empty today.")],
   [N,L("九点半你得回去开门。只有午休两小时去打听他。","You open at 9:30, so only your two-hour lunch is free to ask.")]],next:"plan"},
 plan:{place:"street",time:s=>["13:00","14:00","15:00"][Math.min(2,s.visited.length)],act:3,kind:"hub",coach:L("三处只够去两处","Time for two places of three"),
  lines:s=>s.visited.length>=2?[[N,L("十五点，午休结束了。","Three o'clock. Lunch is over.")]]:s.visited.length?[[N,L("还来得及再去一处。","There's time for one more place.")]]:[[N,L("十三点。午休开始了。","One o'clock. Lunch break.")],[N,L("去哪儿问问他？","Where do you ask about him?")]],
  spots:["bakery","cafe","stall"],max:2,after:"work"},
 bakery:{place:"bakery",time:clockAt,act:3,kind:"search",looks:LOOKS,clue:"sale",title:L("面包店","The bakery"),
  lines:[[N,L("伊莲娜姑妈还坐在楼梯门口。小安看着柜台。","Aunt Hélène still sits by the stair door. Anne minds the counter.")],
   ["anne",L("橱窗里那只鲸鱼？标签写着「非卖品」。","The whale in the window? Its label says “Not for sale.”")],
   ["anne",L("埃米尔每天只烤一个，从来不卖。","Émile bakes one a day and never sells it.")]],
  spots:[{t:L("墙上的照片","The photos on the wall"),clue:"wall",res:[[N,L("狐狸、南瓜马车、长袜子、鲸鱼……","A fox, a pumpkin coach, a long stocking, a whale…")],[N,L("三个月，每天一张，都写着日期。","One a day for three months, each dated.")]]},
   {t:L("收银台的糖罐","The sugar jar"),res:[[N,L("糖罐上贴着一张纸：「别偷吃。——伊莲娜」","A note on the sugar jar: “No nibbling. — Hélène.”")]]},
   {t:L("排队的游客","The queue of tourists"),res:[[N,L("一个游客问小安，鲸鱼多少钱。小安摇头。","A tourist asks Anne how much the whale costs. Anne shakes her head.")]]}]},
 cafe:{place:"cafe",time:clockAt,act:3,kind:"search",looks:LOOKS,clue:"nine",title:L("咖啡馆","The café"),
  lines:[[N,L("街角的咖啡馆。侍者托马在擦杯子。","The corner café. Thomas the waiter is polishing glasses.")],
   ["thomas",L("三个月，他每天九点零五分在你橱窗前站三分钟。","Three minutes at your window, every day at 9:05, for three months.")],
   ["thomas",L("然后来我这儿喝杯咖啡。","Then he comes here for a coffee.")]],
  spots:[{t:L("他常坐的位子","His usual seat"),clue:"seat",res:[[N,L("你坐下来。从这里，只看得见你的橱窗。","You sit down. From here you can see one thing: your window.")]]},
   {t:L("菜单","The menu"),res:[[N,L("今日推荐：可颂。旁边有人用铅笔画了一只鲸鱼。","Today's special: croissants. Someone has pencilled a whale beside it.")]]},
   {t:L("门口的鸽子","The pigeons at the door"),res:[[N,L("一只鸽子在等面包屑。它等错了店。","A pigeon waits for crumbs. Wrong shop.")]]}]},
 stall:{place:"stall",time:clockAt,act:3,kind:"search",looks:LOOKS,clue:"jacques",title:L("河边旧书摊","The riverside book stall"),
  lines:[[N,L("塞纳河边的绿色书摊。你的书，大多是在这儿淘的。","A green stall by the Seine. Most of your window books came from here.")],
   ["jacques",L("那个一身面粉的小伙子？","The lad covered in flour?")],
   ["jacques",L("他每天傍晚来问我：她今天摆的那本，讲的是什么。","Every evening he asks me: what's her book of the day about?")]],
  spots:[{t:L("一箱法文童书","A box of French picture books"),res:[[N,L("最上面一本，封面是一头大象。","The top one has an elephant on the cover.")]]},
   {t:L("雅克的收音机","Jacques's radio"),res:[[N,L("收音机在放一首老香颂。雅克跟着哼，跑调了。","The radio plays an old chanson. Jacques hums along, off-key.")]]},
   {t:L("雅克的旧账本","Jacques's old ledger"),clue:"first",res:[[N,L("三个月前那一页，写着你买的第一本：《小王子》。","The page from three months ago lists your first book: The Little Prince.")]]}]},
 work:{place:"window",time:"15:00",act:3,beats:true,
  lines:[[N,L("十五点，你回到书店，看店到六点半。","At three you're back to mind the shop until half past six.")],[N,L("整个下午，你一直盯着对面那扇楼梯门。","All afternoon you watch the stair door across the street.")],[N,L("它一次也没开过。","It never opens.")]],next:"duel1"},
 duel1:duel(1),duel2:duel(2),duel3:duel(3),
 reveal:{place:"stairs",time:"18:45",act:4,beats:true,
  lines:[["helene",L("……好吧。","…All right.")],["helene",L("他早上求我：烤好之前，别让你上去。","This morning he begged me: don't let her up till it's baked.")],
   ["helene",L("他从早上一直在揉一个面团，等它慢慢发。","Since morning he's been shaping one dough, letting it rise slowly.")],
   [N,L("她朝楼上喊：「好没好，现在就下来！」","She calls upstairs: “Ready or not, come down now!”")],
   [N,L("楼梯上，埃米尔捧着一个烫手的圆面包。","On the stairs stands Émile, holding a round loaf still too hot to hold.")],
   [N,L("是一个地球。巴黎插着一面小旗。","It's a globe, with a little flag stuck in Paris.")],
   [N,L("三个月，你每天换一本书；他每天烤一个面包回答你。","For three months, each day you changed a book and he answered with bread.")]],
  choices:[
   {t:L("说出第一句话：「明天早上，一起吃早饭？」","Say your first words: “Breakfast tomorrow?”"),ev:"ask",do:s=>{s.f.asked=true},
    res:s=>s.f.kept&&!s.f.miss?[["emile",L("……你不是要走吗？","…Aren't you leaving?")],[N,L("你掏出口袋里的聘书。","You take the job offer out of your pocket.")],["emile",L("那……六点。我烤好了等你。","Then… six. It'll be baked and waiting.")]]:
     [["emile",L("你今晚就走了。","You leave tonight.")],["emile",L("那就等你回来。我每天都烤。","Then when you come back. I'll bake every day.")]]},
   {t:L("说出第一句话：「第一个面包是什么？」","Say your first words: “What was the first bread?”"),ev:"first",if:s=>s.f.kept&&!s.f.miss&&has(s,"first"),do:s=>{s.secret=true;s.f.asked=true},
    res:[["emile",L("狐狸。你第一天摆的是《小王子》。","A fox. Your first book was The Little Prince.")],["emile",L("书里说，要每天在同一个时间来。","The book says you must come at the same hour every day.")],[N,L("你约他明天九点零五分，橱窗前见。","You ask him to meet you at the window tomorrow, at 9:05.")]]}],
  next:"end"},
 lost:{place:"stairs",time:"18:50",act:4,beats:true,
  lines:s=>[["helene",L("还没好。再等等。","It's not ready. Wait a little.")],[N,L("你等到十八点四十七，不能再等了。","You wait until 18:47. You can't wait any longer.")],
   [N,L("十八点五十，去机场的大巴开了。","At 18:50 the airport bus pulls away.")],
   [N,L("一分钟后，他捧着一个圆面包跑出楼梯门。","A minute later he runs out of the stair door with a round loaf.")],[N,L("街上已经没有你了。","You are no longer on the street.")]],
  next:"end"},
 end:{place:"end",time:"",act:4,kind:"end"}
};
const ENDINGS=[
 {id:"six",stars:5,t:L("明早六点的橱窗","The Window at Six"),hint:L("收下聘书，一条线索也别拿错。","Keep the offer and never miss with a clue.")},
 {id:"globe",stars:4,t:L("地球面包","The Globe Loaf"),hint:L("让伊莲娜姑妈打开楼梯门。","Get Aunt Hélène to open the stair door.")},
 {id:"street",stars:2,t:L("18:51 的空街","The Empty Street at 18:51"),hint:L("收下聘书，可没能说服她。","Keep the offer, but fail to convince her.")},
 {id:"day91",stars:1,t:L("第九十一天","Day Ninety-One"),hint:L("还了聘书，也没能说服她。","Hand back the offer and fail to convince her.")}];
const SECRET={id:"first",t:L("第一本书","The First Book"),hint:L("河边老雅克的账本里，记着你的第一本橱窗书。","Old Jacques's ledger by the river lists your first window book.")};
function ending(s){if(hearts(s)<=0)return s.f.kept?"street":"day91";return s.f.kept&&!s.f.miss?"six":"globe"}
function epilogue(s,id){
 if(id==="six")return [L("你签了聘书，退了机票。","You sign the offer and cancel the flight."),L("第二天六点，面包店橱窗里是一架小梯子形状的面包。","At six the next morning the bakery window holds a little ladder-shaped bread."),L("标签上第一次写了字：「今天摆什么？」","For the first time the label has words: “What's in your window today?”")].concat(s.secret?[L("九点零五分，他准时站在你的橱窗前。这次，他推门进来了。","At 9:05 sharp he stands at your window. This time he comes in.")]:[]);
 if(id==="globe")return [L("你们换了电话。他把地球面包塞进你怀里。","You swap numbers. He puts the globe loaf in your arms."),L("飞机上你拔下那面小旗。背面写着：「回来的时候，看橱窗。」","On the plane you pull out the little flag. On the back: “When you come back, look at the window.”")].concat(s.f.miss?[L("伊莲娜姑妈犹豫了太久，你跑着才赶上大巴。","Aunt Hélène wavered so long you had to run for the bus.")]:[]);
 if(id==="street")return [L("他追到街角，大巴已经拐弯了。","He reaches the corner as the bus turns away."),L("聘书还在你口袋里。","The job offer is still in your pocket.")];
 return [L("第二天六点，那个地球面包摆进了面包店橱窗。","At six the next morning the globe loaf goes into the bakery window."),L("你在飞机上，没看见。","You're on a plane. You never see it.")]}
const TRUTH=[
 [L("面包店的橱窗朝另一条街。你每天从地铁那头来，三个月没绕过去看过。","The bakery window faces the other street. Coming from the metro, you never walked round to see it."),null],
 [L("你每天九点换一本书。埃米尔每天九点零五分下夜班路过，在橱窗前站三分钟。","You changed a book at nine each day. At 9:05 Émile walked home past it and stood there three minutes."),"nine"],
 [L("他不敢开口，就用面包回答：每天夜里照着你前一天的书烤一个，第二天六点摆出来，从来不卖。","Too shy to speak, he answered in bread: one loaf each night for your book of the day before, on show at six, never sold."),"sale"],
 [L("《小王子》是狐狸，《白鲸》是鲸鱼。照片墙上，一天也没断过。","The Little Prince was a fox; Moby-Dick was a whale. The photo wall never skipped a day."),"wall"],
 [L("他读书慢，每天傍晚去问老雅克，你那本讲的是什么。","He reads slowly, so every evening he asked Old Jacques what your book was about."),"jacques"],
 [L("今早九点零五分，他看见「招店员」的牌子和最后一本书，以为你今天就走。他猜对了一半。","At 9:05 today he saw the “Help wanted” sign and your last book, and guessed you were leaving. Half right."),null],
 [L("他没睡，在楼上揉了一整天的面团，等它慢慢发成一个地球。他求姑妈：烤好之前，别让你上去。","He never slept: all day upstairs he shaped a slow dough into a globe, and begged his aunt to keep you off the stairs till it was baked."),null],
 [L("伊莲娜姑妈答应了，也守住了。她守门，也是想先听你自己说出来。","Aunt Hélène agreed and kept her word. She also wanted to hear it from you first."),null]];
function tease(s){
 // Holding the ledger but missing a clue: what is left is a clean win on the keep route.
 if(!s.secret&&s.f.kept&&has(s,"first"))return s.f.miss?L("账本你看过了。这次，一条线索也别拿错。","You've seen the ledger. This time, don't miss a single clue."):
  L("账本你看过了。下次，问问他第一个面包。","You've seen the ledger. Next time, ask about the first bread.");
 if(!has(s,"jacques"))return L("河边的老雅克，每天傍晚都有一位客人来问同一个问题。","Every evening Old Jacques by the river gets the same question from the same customer.");
 if(!has(s,"sale"))return L("那只鲸鱼面包，你问过它的价钱吗？","That whale loaf: did you ever ask its price?");
 if(!s.f.kept)return L("玛蒂娜太太的聘书，也许值得放进口袋。","Madame Martine's offer might be worth keeping in your pocket.");
 if(!s.secret)return L("老雅克的账本里，记着你的第一本橱窗书。","Old Jacques's ledger records your first window book.");
 return null}
window.ELSEWHERE_LIVES=window.ELSEWHERE_LIVES||{};
window.ELSEWHERE_LIVES.paris={id:"paris",start:"window",groupN:1,oneSentence:true,title:L("巴黎的最后一天。走之前，跟他说上第一句话。","Your last day in Paris. Say your first words to him before you go."),
 kicker:L("平行人生 · 巴黎","PARALLEL LIFE · PARIS"),ui:{back:L("回街上 →","Back to the street →"),onward:L("回书店 →","Back to the shop →"),again:L("再过一次这一天","Live this day again")},
 people:PEOPLE,cards:{emile:{at:"window",d:L("对面面包店的夜班面包师。很害羞。","The night baker across the street. Very shy.")},helene:{at:"stairdoor",d:L("面包店老板，埃米尔的姑妈。守着楼梯门。","Owns the bakery. Émile's aunt. Guards the stair door.")}},
 clues:CLUES,scenes:SCENES,endings:ENDINGS,secret:SECRET,truth:TRUTH,ending,epilogue,tease,
 places:{bakery:L("面包店","the bakery"),cafe:L("咖啡馆","the café"),stall:L("河边旧书摊","the riverside stall")},clueIf:{offer:s=>!!s.f.kept,martine:s=>!!s.f.returned},
 card:{tease:L("巴黎的最后一天。三个月来，对面的面包师每天在你橱窗前站三分钟，却从没开过口。今晚七点之前，你想跟他说上第一句话。","Your last day in Paris. For three months the baker across the street has stopped at your window, never saying a word. Before seven tonight, you want to speak to him."),
  tag:L("巴黎 · 心动","PARIS · ROMANCE")},
 art:{window:"paris-window",street:"../scenes/paris-1",bakery:"../scenes/paris-6",cafe:"../scenes/paris-8",stall:"../scenes/paris-3",stairs:"paris-stairs",end:"../scenes/paris-6"},
 hearts,rounds};
})();
