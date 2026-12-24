/* Elsewhere VIP — Life: "An Amalfi Villa Is Yours". One afternoon, 15:00 to sunset, played on life-engine.js.
 * The truth (said only at the end): at six you came here once with your mum and drew a wonky lemon on a postcard, signed
 * "Little Lemon". Rosa had it fired into the house tile, and every year she set out one child's chair for Little Lemon.
 * Rosa only ever called you Little Lemon, so Marta never knew the heir was that child. She saw the unopened letter from a
 * hotel company addressed "To the heir", took you for a seller and cancelled the dinner. Nobody is a villain.
 * Levels (one new thing each): 1 a reply Marta remembers; 2 two houses of three, every look costs twenty minutes;
 * 3 one timed choice (the clock starts once you have read it); 4 show a clue to answer each of Marta's two lines.
 * Nothing is lost anywhere: every route lights the lamp; the stars say how cleanly. Signed outline: OUTLINE-amalfi.md. */
(()=>{"use strict";
const L=(zh,en)=>[zh,en];
const N=null;// narrator
const has=(s,c)=>s.clues.includes(c);
const PEOPLE={marta:L("玛尔塔","Marta"),gino:L("吉诺","Gino"),lucia:L("露琪亚","Lucia"),cafe:L("咖啡馆老板","The café owner"),
 rosa:L("罗莎（信）","Rosa (letter)"),mom:L("妈妈（短信）","Mum (text)"),you:L("你","You")};
// Every clue answers, or fails to answer, each of Marta's two lines. r1/r2 is her reply when it does not.
const CLUES={
 rosa:{t:L("罗莎的信","Rosa's letter"),d:L("「日落时点亮露台的灯，请全村来吃饭。」","“Light the terrace lamp at sunset, and ask the whole village to dinner.”"),
  say:L("罗莎让我点灯，请全村吃饭。","Rosa asked me to light the lamp and feed the village."),
  r1:L("信谁都能念，卖房的人也能。","Anyone can read a letter, sellers too."),r2:L("她也给我写过信，这不说明你来过。","She wrote to me too; that doesn't mean you came.")},
 letter:{t:L("没拆的信","The unopened letter"),d:L("酒店公司的收购信，写着「致继承人」。你一直没拆。","A hotel company's offer, addressed “To the heir”. You never opened it."),
  say:L("这封收购信，我连拆都没拆。","I never even opened this offer to buy."),
  r2:L("你没拆信，可你也没来过。","You didn't open it, but you never came either.")},
 mom:{t:L("妈妈的短信","Mum's text"),d:L("「替我问罗莎姨好，你小时候去过的。」","“Say hi to Aunt Rosa for me, you visited her as a kid.”"),
  say:L("我妈说，我小时候来过这儿。","Mum says I came here as a kid."),
  r1:L("来过一次，也一样会卖。","Coming here once never stopped anyone selling.")},
 list:{t:L("宾客名单","The guest list"),d:L("罗莎的字：吉诺带鱼，露琪亚带蛋糕，广场咖啡馆带酒。","Rosa's hand: Gino brings fish, Lucia the cake, the square's café the wine."),
  say:L("你把罗莎的宾客名单给了我。","You gave me Rosa's guest list."),
  r1:L("名单是我给的，这不说明你不卖。","I gave you that; it doesn't mean you won't sell."),r2:L("名单上没有你的名字。","Your name isn't on that list.")},
 chair:{t:L("罗莎的小椅子","Rosa's little chair"),d:L("罗莎每年让吉诺多搬一把儿童椅上山，说是给一个会回来的孩子。","Every year Rosa had Gino carry up one extra child's chair, for a child who would come back."),
  say:L("罗莎每年都多摆一把小椅子。","Every year Rosa set out one extra little chair."),
  r1:L("那把椅子，不是给卖房子的人的。","That chair was never meant for a seller."),r2:L("那是给小柠檬的，不是给你的。","That chair was for Little Lemon, not for you.")},
 card:{t:L("墙上的明信片","The postcard on the wall"),d:L("露琪亚墙上的旧明信片，画着一只歪柠檬，署名「小柠檬」。","An old postcard on Lucia's wall: a wonky lemon, signed “Little Lemon”."),
  say:L("露琪亚那儿有张「小柠檬」的明信片。","Lucia has a postcard from “Little Lemon”."),
  r1:L("小柠檬跟卖房子有什么关系？","What has Little Lemon got to do with selling?"),r2:L("那是小柠檬画的，罗莎每年都在等她。","Little Lemon drew that; Rosa waited for her every year.")},
 notice:{t:L("取消的告示","The cancellation notice"),d:L("广场上玛尔塔的字：「罗莎的晚宴今年取消。」","Marta's notice in the square: “Rosa's dinner is cancelled this year.”"),
  say:L("广场上那张告示，是你贴的。","You put up that notice in the square."),
  r1:L("是我贴的，因为你要卖房子。","I did, because you're selling."),r2:L("对，是我取消的，她等的人不会来了。","Yes, I cancelled it; the one she waited for won't come.")}};
// The clue that answers each line (the outline: both are free in level 1, so anyone can win).
const ANSWER={1:"letter",2:"mom"};
const route=s=>s.f.route==="chase"?"chase":"stay";
// Dishes: each house you reach brings one, some looks find one more, and staying to cook adds one.
const HOUSES=["harbor","bakery","square"],EXTRA=["prawn","tart","flower"];
const dishes=s=>HOUSES.filter(p=>s.visited.includes(p)||s.at===p).length+EXTRA.filter(k=>s.f["x_"+k]).length+(s.f.route==="stay"?1:0);
const dishLine=(s,name)=>["fx",L("菜 +1："+name[0]+"（共 "+dishes(s)+" 道）","Dish +1: "+name[1]+" ("+dishes(s)+" so far)")];
const val=(v,s)=>typeof v==="function"?v(s):v;
// The afternoon clock: the walk to each house is ten minutes, and every look costs twenty.
const clockAt=s=>{const m=15*60+15+10*(s.visited.length+(SCENES[s.at]?.kind==="search"?1:0))+(s.f.mins||0);return String(Math.floor(m/60)).padStart(2,"0")+":"+String(m%60).padStart(2,"0")};
const spot=(t,res,extra={})=>({t,...extra,res:s=>{s.f.mins=(s.f.mins||0)+20;return val(res,s)}});
const lookLine=[N,L("还有时间看两样，有的只是摆设。","Time for two looks; some things are just scenery.")];
// Who rings at six to say Marta is coming back (two houses of three are always visited, so one of these is always met).
const caller=s=>s.visited.includes("bakery")?"lucia":s.visited.includes("harbor")?"gino":"cafe";
// Marta's level-1 memory of your reply, said back to you before her first line.
const memory=s=>s.f.reply==="no"?["marta",L("你说过不卖，可谁都会这么说。","You said you wouldn't sell, but anyone would say that.")]:
 s.f.reply==="cake"?["marta",L("你一来就只想着蛋糕。","All you wanted when you came was cake.")]:["marta",L("你说你还没想好。","You said you hadn't decided.")];
// A round of level 4: every clue you hold is a card; the right one moves on, a wrong one makes her less sure.
// Three wrong cards in all, and she goes to look at the house tile herself, so the round can never be lost.
function round(n){
 const tried=s=>s.f["tried"+n]||[];
 return {place:s=>route(s)==="chase"?"pier":"terraceNight",time:s=>route(s)==="chase"?(n===1?"17:20":"17:25"):(n===1?"20:25":"20:30"),act:4,
  coach:n===1?L("挑一条线索，回答她的话","Pick the clue that answers her"):L("她换了说法，哪条能回答？","She tries again. Which clue answers this?"),ring:".lf-sheet",
  claim:["marta",n===1?L("你是来卖房子的。","You came here to sell the house."):L("可你根本没来过这儿。","But you've never even been here.")],
  lines:s=>{const again=tried(s).length>0;
   if(n===1&&!again)return route(s)==="chase"?[[N,L("码头上，玛尔塔坐在箱子上，攥着船票。","On the pier, Marta sits on her case, gripping her ticket.")],["marta",L("你追来干什么？","Why did you follow me?")],memory(s),["marta",L("你是来卖房子的。","You came here to sell the house.")]]:
    [[N,L("玛尔塔走上露台，看见了满桌的菜。","Marta climbs to the terrace and sees the crowded table.")],["marta",L("……谁让你做的？","…Who told you to cook?")],memory(s),["marta",L("你是来卖房子的。","You came here to sell the house.")]];
   if(n===2&&!again)return [["marta",L("罗莎的家里人，我一个都没见过。","I never met a single one of Rosa's family.")],["marta",L("可你根本没来过这儿。","But you've never even been here.")]];
   return [[N,route(s)==="chase"?L("玛尔塔把箱子往身边拉了拉。","Marta pulls her case closer."):L("玛尔塔又看了一眼门口的箱子。","Marta glances at the case by the door again.")],
    ["marta",n===1?L("你就是来卖房子的。","You came to sell, that's all."):L("你没来过，就是没来过。","You never came, and that's that.")]]},
  choices:s=>Object.keys(CLUES).filter(c=>has(s,c)&&!tried(s).includes(c)).map(c=>{const right=c===ANSWER[n],miss=(s.f.miss||0)+1;
   return right?{card:c,ev:c,t:CLUES[c].say,do:s=>{s.f["first"+n]=!tried(s).length},
     res:n===1?[["marta",L("……你连拆都没拆？","…You never even opened it?")],[N,L("她把信封翻过来，封口还粘得好好的。","She turns it over; the flap is still sealed.")],["fx",L("说中了！她信了一半","That answered her! She half believes you")]]:
      [["marta",L("……你来过？","…You've been here?")],["marta",L("罗莎说过，小柠檬来的那年，六岁。","Rosa said Little Lemon was six the year she came.")],["fx",L("说中了！她愣住了","That answered her! She goes very still")]],go:n===1?"r2":"reveal"}:
    {card:c,ev:c,t:CLUES[c].say,do:s=>{s.f.miss=miss;s.f["tried"+n]=[...tried(s),c]},
     res:[["marta",CLUES[c]["r"+n]],["fx",miss>=3?L("她不想再听了","She has stopped listening"):L("她更犹豫了","She is even less sure")]],go:miss>=3?"tile":"r"+n}})};
}
const SCENES={
 // Level 1 (15:00-15:15): one line per tap, one reply to choose; every reply goes on.
 gate:{place:"gate",time:"15:00",act:1,kind:"jump",skip:{to:"marta",clue:"rosa",if:s=>s.runs>0},
  lines:[[N,L("姨婆罗莎把海边的柠檬别墅留给了你。","Great-aunt Rosa has left you her lemon villa by the sea.")]],
  jump:L("推开铁门","Push the iron gate"),coach:L("点下面的按钮","Tap the button below"),ring:'[data-lf="jump"]',
  jumpedLines:[[N,L("门牌上画着一只歪歪扭扭的柠檬。","The house tile shows a wonky, lopsided lemon.")]],next:"terrace"},
 terrace:{place:"terrace",time:"15:02",act:1,clue:"rosa",
  lines:[[N,L("露台上一张长桌，中间夹着一把儿童椅。","A long table on the terrace, with one tiny child's chair among the rest.")],
   [N,L("现在三点，太阳八点半落山。","It's three now, and the sun sets at half past eight.")],
   ["rosa",L("日落时点亮露台的灯，请全村来吃饭。","Light the terrace lamp at sunset, and ask the whole village to dinner.")]],next:"marta"},
 marta:{place:"terrace",time:"15:05",act:1,clue:"letter",coach:L("你怎么回她？","How do you answer her?"),
  lines:[[N,L("管家玛尔塔放下一封没拆的信。","Marta, the housekeeper, puts down an unopened letter.")],
   ["marta",L("晚宴我取消了。","I've cancelled the dinner.")],
   ["marta",L("你是来卖房子的吧？","You're here to sell the house, aren't you?")]],
  choices:[
   {t:L("不卖。","I'm not selling."),clue:"list",do:s=>{s.f.reply="no"},
    res:[["marta",L("……那这个给你。","…Then you'd better have this.")],["fx",L("玛尔塔记住了：你说不卖","Marta will remember: you said you wouldn't sell")],
     ["marta",L("可五点半的船，我还是要走。","But I'm still taking the half-five boat.")]]},
   {t:L("我还没想好。","I haven't decided yet."),do:s=>{s.f.reply="maybe"},
    res:[["marta",L("至少你说了实话。","At least that's honest.")],["fx",L("玛尔塔记住了：你说了实话","Marta will remember: you were honest")],
     ["marta",L("可五点半的船，我还是要走。","But I'm still taking the half-five boat.")]]},
   {t:L("先吃块蛋糕？","Cake first?"),do:s=>{s.f.reply="cake"},
    res:[["marta",L("蛋糕在露琪亚的面包房。","The cake is at Lucia's bakery.")],["fx",L("玛尔塔记住了：你想先吃蛋糕","Marta will remember: you asked for cake")],
     ["marta",L("可五点半的船，我还是要走。","But I'm still taking the half-five boat.")]]}],
  next:"phone"},
 phone:{place:"terrace",time:"15:10",act:1,clue:"mom",
  lines:[[N,L("她提着箱子回屋了，你的手机一震。","She takes her case indoors, and your phone buzzes.")],
   ["mom",L("替我问罗莎姨好，你小时候去过的。","Say hi to Aunt Rosa for me, you visited her as a kid.")]],next:"plan"},
 // Level 2 (15:15-17:00): two houses of three, every look twenty minutes; any two bring food.
 plan:{place:"map",time:clockAt,act:2,kind:"hub",coach:s=>s.visited.length<2?L("日落前，请两家帮手来。","Before sunset, bring two helpers to dinner."):null,
  lines:s=>s.visited.length>=2?[[N,L("两家都答应了，你回到别墅。","Both houses said yes, and you head back to the villa.")]]:s.visited.length?[[N,L("还来得及再去一家。","There's time for one more house.")]]:
   [[N,L("玛尔塔把订好的菜全退了。","Marta has cancelled every bit of the food.")],[N,L("三家帮手，只来得及去两家。","Three helpers, and time to visit only two.")]].concat(has(s,"list")?[[N,L("名单上写着，每家会带什么菜。","The guest list says what each house brings.")]]:[]),
  spots:HOUSES,max:2,after:"five"},
 harbor:{place:"harbor",time:clockAt,act:2,kind:"search",looks:2,title:L("渔港","The harbour"),
  lines:s=>[[N,L("渔港边，吉诺在补渔网。","At the harbour, Gino is mending a net.")],["gino",L("罗莎的晚宴，从来没取消过。","Rosa's dinner has never once been cancelled.")],
   ["gino",L("我去，带一桶烤鱼。","I'll come, with a bucket of grilled fish.")],dishLine(s,L("烤鱼","grilled fish")),lookLine],
  spots:[
   spot(L("墙上的旧照片","The old photos on the wall"),[[N,L("每年晚宴的合影里，都有一把空着的儿童椅。","Every year's dinner photo has one empty child's chair.")],
    ["gino",L("罗莎每年让我多搬一把小椅子上山。","Every year Rosa had me carry one extra little chair up.")],["gino",L("说是给一个会回来的孩子。","For a child who would come back, she said.")]],{clue:"chair"}),
   spot(L("吉诺的冰柜","Gino's cool box"),s=>{s.f.x_prawn=true;return [[N,L("冰柜里是今早的红虾。","Inside are this morning's red prawns.")],["gino",L("都拿去，罗莎最爱这个。","Take them all; Rosa loved these.")],dishLine(s,L("红虾","red prawns"))]}),
   spot(L("船头的名字","The name on the bow"),[[N,L("船头漆着「罗莎号」，漆掉了一半。","The bow says ROSA, the paint half gone.")]]),
   spot(L("渔网里的猫","The cat in the net"),[[N,L("一只橘猫睡在渔网里，冲你打了个哈欠。","A ginger cat asleep in the net yawns at you.")]])]},
 bakery:{place:"bakery",time:clockAt,act:2,kind:"search",looks:2,title:L("面包房","The bakery"),
  lines:s=>[[N,L("面包房里全是柠檬的香味。","The bakery smells of lemons.")],["lucia",L("说取消，我才不信。","I never believed it was cancelled.")],
   ["lucia",L("罗莎的柠檬蛋糕，我早上就烤好了。","I baked Rosa's lemon cake this morning.")],dishLine(s,L("柠檬蛋糕","lemon cake")),lookLine],
  spots:[
   spot(L("墙上的旧明信片","The old postcard on the wall"),[[N,L("墙上钉着一张旧明信片，画着一只歪柠檬。","An old postcard is pinned up, with a wonky lemon on it.")],
    [N,L("署名：「小柠檬」。","It is signed “Little Lemon”.")],["lucia",L("罗莎每年都拿来给我看。","Rosa brought it to show me every year.")]],{clue:"card"}),
   spot(L("烤炉","The oven"),s=>{s.f.x_tart=true;return [[N,L("烤炉里还有一盘柠檬挞。","There's a tray of lemon tarts in the oven.")],["lucia",L("这些也一起带上山。","Those come up the hill too.")],dishLine(s,L("柠檬挞","lemon tarts"))]}),
   spot(L("柜台上的电话本","The phone book on the counter"),[[N,L("电话本翻开着，停在「玛尔塔」那一页。","The phone book lies open at Marta's page.")]]),
   spot(L("面粉袋","The flour sacks"),[[N,L("你靠了一下面粉袋，袖子白了一半。","You lean on a flour sack, and half your sleeve turns white.")]])]},
 square:{place:"square",time:clockAt,act:2,kind:"search",looks:2,title:L("广场","The square"),
  lines:s=>[[N,L("广场的咖啡馆门口，老板在搬椅子。","Outside the café on the square, the owner is stacking chairs.")],["cafe",L("取消了，那这箱酒给谁喝？","If it's cancelled, who drinks this case of wine?")],
   ["cafe",L("我带番茄沙拉和酒上山。","I'll bring tomato salad and the wine up.")],dishLine(s,L("番茄沙拉","tomato salad")),lookLine],
  spots:[
   spot(L("告示栏","The noticeboard"),[[N,L("告示是玛尔塔的字：「罗莎的晚宴今年取消。」","A notice in Marta's hand: “Rosa's dinner is cancelled this year.”")],[N,L("你把它揭了下来。","You take it down.")]],{clue:"notice"}),
   spot(L("咖啡馆的后厨","The café kitchen"),s=>{s.f.x_flower=true;return [[N,L("后厨刚炸好一盘西葫芦花。","A plate of fried courgette flowers has just come out.")],["cafe",L("拿去！","Take it!")],dishLine(s,L("炸西葫芦花","fried courgette flowers"))]}),
   spot(L("喷泉","The fountain"),[[N,L("你往喷泉里扔了一枚硬币：千万别搞砸。","You toss a coin in the fountain and wish: don't mess this up.")]]),
   spot(L("教堂的钟","The church bell"),[[N,L("钟敲了一下，离日落又近了一点。","The bell strikes once, and sunset is a little closer.")]])]},
 // Level 3 (17:00): the one timed choice. Running after Marta is the only road to five stars; staying cooks one more dish.
 five:{place:"kitchen",time:"17:00",act:3,timer:10,timeout:-1,coach:L("追她，还是留下备菜？","Run after her, or stay and cook?"),
  lines:[[N,L("五点整，山下的船拉响了汽笛。","At five sharp, the boat below sounds its horn.")],
   [N,L("玛尔塔提着箱子，往码头走去。","Marta is carrying her case down to the pier.")],
   [N,L("船五点半开，灶上的水也开了。","The boat leaves at half five, and the pot is boiling.")]],
  choices:[
   {t:L("追去码头","Run after her to the pier"),ev:"chase",do:s=>{s.f.route="chase"},
    res:[[N,L("你关了火，一路跑下山。","You turn off the stove and run down the hill.")],["fx",L("那锅番茄炖菜，没做成","The tomato stew never gets made")]]},
   {t:L("留下备菜","Stay and cook"),ev:"stay",do:s=>{s.f.route="stay"},
    res:s=>[[N,L("你系上罗莎的围裙。","You tie on Rosa's apron.")],[N,L("汽笛又响了一声，船开走了。","The horn sounds again, and the boat pulls away.")],dishLine(s,L("罗莎的番茄炖菜","Rosa's tomato stew"))]}],
  res_timeout:s=>{s.f.route="stay";s.f.froze=true;return [[N,L("你还没拿定主意，船就开走了。","Before you can decide, the boat pulls away.")],
   [N,L("你回到锅前，系上了罗莎的围裙。","You go back to the pot and tie on Rosa's apron.")],dishLine(s,L("罗莎的番茄炖菜","Rosa's tomato stew"))]},
  next:s=>route(s)==="chase"?"r1":"call"},
 // Level 4: the two lines, at the pier (17:20) or on the terrace after the last boat (20:00).
 call:{place:"kitchen",time:"18:00",act:4,
  lines:s=>{const c=caller(s),who=PEOPLE[c];return [[N,L("锅里咕嘟咕嘟，"+who[0]+"打来电话。","The pot is bubbling when "+(c==="cafe"?"the café owner":who[1])+" phones.")],
   [c,L("我跟玛尔塔说了，你在做罗莎的菜。","I told Marta you're cooking Rosa's dinner.")],[c,L("她坐八点的末班船回来。","She's coming back on the eight o'clock boat.")],
   [N,L("灯，你想等她回来一起点。","You want to wait and light the lamp with her.")]]},
  next:"boat"},
 boat:{place:"terraceNight",time:"20:00",act:4,lines:[[N,L("八点，末班船靠岸了。","At eight, the last boat comes in.")],[N,L("你站在露台上，看着她一步一步爬上山。","From the terrace you watch her climb the hill, step by step.")]],next:"r1"},
 r1:round(1),r2:round(2),
 // Three wrong cards: she reads the text herself and goes to the tile. Still a good night, just a slower one.
 tile:{place:s=>route(s)==="chase"?"gate":"terraceNight",time:s=>route(s)==="chase"?"18:10":"20:50",act:4,
  lines:s=>[[N,L("玛尔塔没再说话，拿过了你的手机。","Marta says nothing more and takes your phone.")],[N,L("她看见了妈妈那条短信。","She reads your mum's text.")],
   [N,route(s)==="chase"?L("她跟你走山路回去，在门牌前站了很久。","She walks back up with you and stands at the tile a long time."):L("她走到门牌前，站了很久。","She goes to the house tile and stands there a long time.")],
   ["marta",L("罗莎说过，小柠檬来的那年，六岁。","Rosa said Little Lemon was six the year she came.")]],next:"reveal"},
 // The reveal plays where you are: at the pier after a clean or near-clean answer, at the tile when she walked up to it herself.
 reveal:{place:s=>(s.f.miss||0)>=3?"gate":route(s)==="chase"?"pier":"terraceNight",time:s=>route(s)==="chase"?((s.f.miss||0)>=3?"18:15":"17:30"):((s.f.miss||0)>=3?"20:55":"20:40"),act:4,
  lines:s=>[[N,L("「门牌上的歪柠檬，是你六岁画的。」","“The wonky lemon on the tile is the one you drew at six.”")],
   [N,L("「那把小椅子，一直是你的。」","“That little chair was always yours.”")]]
   .concat(has(s,"card")&&has(s,"chair")?[[N,L("露琪亚的明信片、吉诺搬的椅子，都是你的。","Lucia's postcard and Gino's chair were both yours.")]]:
    has(s,"card")?[[N,L("露琪亚墙上那张明信片，也是你画的。","The postcard on Lucia's wall was yours too.")]]:
    has(s,"chair")?[[N,L("吉诺每年多搬上山的，就是这一把。","The chair Gino carried up every year was this one.")]]:[])
   .concat([["marta",L("你就是小柠檬。","You're Little Lemon.")]]),next:"end"},
 end:{place:"terraceNight",time:s=>({home:"20:30",crates:"21:00",lastboat:"20:45",tile:"21:10"})[s.ending]||"20:30",act:4,kind:"end"}};
const ENDINGS=[
 {id:"home",stars:5,t:L("小柠檬回家了","Little Lemon Comes Home"),hint:L("追去码头，两句话都一次说中。","Run to the pier, and answer both of her lines first time.")},
 {id:"crates",stars:4,t:L("码头上的箱子","The Case on the Pier"),hint:L("追去码头，但拿错过一条线索。","Run to the pier, but show a wrong clue once.")},
 {id:"lastboat",stars:4,t:L("末班船","The Last Boat"),hint:L("留下备菜，两句话都一次说中。","Stay and cook, and answer both of her lines first time.")},
 {id:"tile",stars:3,t:L("门牌下的人","Under the House Tile"),hint:L("留下备菜，但拿错过一条线索。","Stay and cook, but show a wrong clue once.")}];
const SECRET={id:"postcard",t:L("给小柠檬的最后一张明信片","The Last Postcard for Little Lemon"),hint:L("吉诺和露琪亚，各替罗莎收着一样东西。","Gino and Lucia each kept something for Rosa.")};
// The secret: you found both things Rosa left with her neighbours (the chair and the postcard). Set here, where the engine reads it.
function ending(s){s.secret=has(s,"chair")&&has(s,"card");const clean=!s.f.miss;return route(s)==="chase"?(clean?"home":"crates"):(clean?"lastboat":"tile")}
function epilogue(s,id){const out=[];
 if(id==="home")out.push(L("你们赶上了上山的最后一班车。","You catch the last bus up the hill together."),L("八点半，太阳落进海里，你点亮了露台的灯。","At half past eight the sun drops into the sea, and you light the lamp."),
  L("玛尔塔系上围裙，做了罗莎的柠檬面。","Marta ties on her apron and makes Rosa's lemon pasta."));
 if(id==="crates")out.push((s.f.miss||0)>=3?L("你们一起走山路回来时，上山的末班车早就开走了。","You walked up together; the last bus had long gone."):L("你们在码头多说了半小时，错过了上山的末班车。","Half an hour more on the pier, and you missed the last bus up."),L("等菜做好时，太阳已经落山了。","By the time dinner is ready, the sun has set."),L("九点，灯亮了。","At nine, the lamp comes on."),
  L("满桌照样热闹。","The table is just as loud and happy."));
 if(id==="lastboat")out.push(L("玛尔塔把箱子放回了屋里。","Marta carries her case back inside."),L("八点四十五，你们一起点亮了灯，比日落晚一点。","At a quarter to nine you light the lamp together, just after sunset."));
 if(id==="tile")out.push(L("她在门牌下站了很久，才进屋系上围裙。","She stands under the house tile a long time before she ties on her apron."),L("九点多灯才亮起来，晚宴很安静。","The lamp only comes on after nine, and the dinner is quiet."),L("玛尔塔一直坐在你旁边，没说几句话，但很暖。","Marta sits beside you all evening, saying little, but it is warm."));
 out.push(L("村民们举着灯笼上山来了。","The village comes up the hill with lanterns."),L("桌上一共 "+dishes(s)+" 道菜。","There are "+dishes(s)+" dishes on the table."));
 if(s.visited.includes("harbor"))out.push(L("吉诺坐回了露台上他的老位子。","Gino sits back down in his old seat on the terrace."));
 if(s.f.reply==="cake"&&!s.visited.includes("bakery"))out.push(L("露琪亚听说了，还是把柠檬蛋糕送上了山。","Lucia heard, and sent her lemon cake up the hill anyway."));
 out.push(s.f.reply==="no"?L("玛尔塔说：「你说不卖的时候，我差点就信了。」","Marta says: “When you said you wouldn't sell, I nearly believed you.”"):
  s.f.reply==="cake"?L("玛尔塔切下第一块蛋糕给你：「你不是想先吃蛋糕吗？」","Marta cuts you the first slice of cake: “You wanted cake first, didn't you?”"):
  L("玛尔塔说：「你说你还没想好。现在想好了吧？」","Marta says: “You said you hadn't decided. Have you now?”"));
 if(s.f.froze)out.push(L("五点那声汽笛响的时候，你没能拿定主意。","When the five o'clock horn sounded, you couldn't make up your mind."));
 if(id!=="tile")out.push(L("她把露台上那把小椅子，推到你面前。","She pushes the little chair on the terrace towards you."));
 else out.push(L("那把小椅子，她搬到了你身边。","She sets the little chair down beside you."));
 if(s.secret)out.push(L("她从围裙口袋里掏出一张明信片：「给小柠檬。欢迎回家。——罗莎」","From her apron pocket she takes a postcard: “For Little Lemon. Welcome home. — Rosa”"));
 return out}
function tease(s){
 if(!s.visited.includes("harbor"))return L("渔港的吉诺，每年替罗莎搬一样东西。","Every year, Gino carried something up for Rosa.");
 if(!s.visited.includes("bakery"))return L("露琪亚面包房的墙上，钉着一张旧明信片。","An old postcard hangs on Lucia's bakery wall.");
 if(!has(s,"chair")||!has(s,"card"))return L("吉诺和露琪亚那里，还有你没看的东西。","Gino and Lucia still have something you missed.");
 if(route(s)==="stay")return L("五点汽笛响时，你也可以追下山去。","At the five o'clock horn, you could run after her.");
 if(s.f.miss)return L("她的两句话，各有一条线索能答上。","One clue answers each of her two lines.");
 return null}
// Shown after every ending: the whole truth, with the clue that pointed to each part.
const TRUTH=[
 [L("你六岁那年跟妈妈来过一次，在明信片上画了一只歪柠檬，署名「小柠檬」。","At six you came here once with your mum, and drew a wonky lemon on a postcard, signed “Little Lemon”."),"card"],
 [L("罗莎把那只柠檬烧成了门牌。","Rosa had that lemon fired into the house tile."),null],
 [L("每年晚宴，她都让吉诺多搬一把儿童椅，等小柠檬回来。","Every year she had Gino bring one extra child's chair, waiting for Little Lemon."),"chair"],
 [L("酒店公司的收购信写着「致继承人」。你没拆，玛尔塔只看了信封。","The hotel company's letter said “To the heir”. You never opened it; Marta only saw the envelope."),"letter"],
 [L("罗莎只叫你「小柠檬」，玛尔塔不知道继承人就是那个孩子。","Rosa only ever called you Little Lemon, so Marta never knew the heir was that child."),"mom"],
 [L("所以她退了菜，贴了告示，买了五点半的船票。没有坏人。","So she cancelled the food, put up the notice and bought a ticket for the half-five boat. Nobody was a villain."),"notice"]];
window.ELSEWHERE_LIVES=window.ELSEWHERE_LIVES||{};
window.ELSEWHERE_LIVES.amalfi={id:"amalfi",start:"gate",perTap:1,title:L("继承阿马尔菲海岸的豪宅","An Amalfi Villa Is Yours"),kicker:L("平行人生 · 阿马尔菲","PARALLEL LIFE · AMALFI"),
 ui:{start:L("推开铁门","Open the gate"),back:L("回去 →","Back →"),onward:L("等到五点 →","Wait for five o'clock →"),again:L("再过一次这个下午","Live this afternoon again"),truth:L("那天下午真正发生了什么","What really happened that afternoon")},
 people:PEOPLE,cards:{marta:{at:"marta",d:L("罗莎的管家，在这栋房子里住了三十年。","Rosa's housekeeper. Thirty years in this house.")},gino:{at:"harbor",d:L("渔夫，罗莎的老邻居。","A fisherman, and Rosa's old neighbour.")},lucia:{at:"bakery",d:L("面包师，罗莎的柠檬蛋糕都是她烤的。","The baker who always made Rosa's lemon cake.")}},
 clues:CLUES,scenes:SCENES,endings:ENDINGS,secret:SECRET,truth:TRUTH,ending,epilogue,tease,
 places:{harbor:s=>has(s,"list")?L("渔港（吉诺：鱼）","the harbour (Gino: fish)"):L("渔港","the harbour"),bakery:s=>has(s,"list")?L("面包房（露琪亚：蛋糕）","the bakery (Lucia: cake)"):L("面包房","the bakery"),square:s=>has(s,"list")?L("广场（咖啡馆：酒）","the square (café: wine)"):L("广场","the square")},
 card:{tease:L("姨婆把海边的柠檬别墅留给了你。管家却以为你来卖房，取消了今晚全村的晚宴。日落前，你能把灯点亮吗？","Your great-aunt left you her lemon villa by the sea. The housekeeper thinks you came to sell and has cancelled tonight's village dinner. Can you light the lamp by sunset?"),
  tag:L("阿马尔菲 · 温情","AMALFI · HEARTWARMING")},
 // No Amalfi scene art exists yet (the free life has none): every scene shows the home-card picture (coverArt), as the title does.
 coverArt:true,art:{}};
})();
