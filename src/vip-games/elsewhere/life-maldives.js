/* Elsewhere VIP — Life: "My Floating Private Island" (Maldives). One maiden voyage, played by choices and discovery.
 * The truth (never stated until the lagoon): the 3,000 ropes under the island carry coral seedlings Great-uncle Ali raised
 * for three years. The island is slow because it tows a reef. His home lagoon bleached white; he built the island to carry
 * a reef home. Only Aisha knew. The reef gap is 4 m deep at high tide; Ali crossed it 12 times; the chart still says "reef".
 * Built from the signed outline (OUTLINE-maldives.md) with the director's three build fixes: a bleaching hint before the
 * reveal, the 10:00 card names Aisha (the one who changes), and the goal is "by sunset, with every rope".
 * Levels: 1 board (jump; cannot be lost) · 2 cut or not (remembered) · 3 two of three places (each look 30 min) ·
 * 4 bridge showdown (show the clue that breaks the claim; a wrong one costs trust). */
(()=>{"use strict";
const L=(zh,en)=>[zh,en];
const N=null;// narrator
const has=(s,c)=>s.clues.includes(c);
const PEOPLE={vic:L("维克","Vic"),aisha:L("艾莎","Aisha"),hassan:L("哈桑","Hassan"),ali:L("舅公的信","Great-uncle Ali's letter"),you:L("你","You")};
// Which clues break which claim. Round 3 exists only if you kept every rope at 10:00.
const RIGHT={1:["sprout"],2:["route","log","photo"],3:["draft","lamp","floats"]};
const CLUES={
 l1:{t:L("信的最后一行","The letter's last line"),d:L("「别剪岛底的绳子。」","“Don't cut the ropes under the island.”"),
  say:L("舅公的信上写着：别剪岛底的绳子。","Great-uncle Ali's letter says: don't cut the ropes."),
  miss:{1:[["vic",L("信上可没说为什么。","The letter doesn't say why.")]],2:[["hassan",L("阿里也没说走近路。","Ali didn't say to take the short way.")]]}},
 sprout:{t:L("绳上的小芽","Buds on the rope"),d:L("岛底的绳子上，挂满五颜六色的小芽，一棵棵系在绳结上。","The ropes under the island are covered in colourful buds, each tied into a knot."),
  say:L("绳子上挂满了五颜六色的小芽。","These ropes are covered in colourful buds."),
  hit:s=>[["vic",L("……海草吧。","…Seaweed.")],[s.f.cut?"hassan":"aisha",L("海草不会一棵棵系在绳结上。","Seaweed doesn't tie itself into knots.")],[N,L("哈桑按住了维克的剪绳刀。","Hassan puts a hand on Vic's rope knife.")]]},
 route:{t:L("手绘航线","The pencil route"),d:L("海图背面，舅公用铅笔画了一条线，正穿过标着「礁」的缺口。","On the back of the chart, Ali drew a pencil line straight through the gap marked “reef”."),
  say:L("舅公在海图背面画了线，正穿过缺口。","Ali drew a line on the chart, right through the gap."),
  hit:[["hassan",L("……这是阿里的笔迹。","…That's Ali's hand.")],["hassan",L("他画的线，从没错过。","His lines were never wrong.")]]},
 log:{t:L("试航日志","The trial log"),d:L("舅公夜里独自试航，涨潮时走缺口 12 次，一次没碰底，缺口 4 米深。","Ali sailed alone at night: 12 times through the gap at high tide, never touching bottom, 4 m deep."),
  say:L("舅公试航走过 12 次缺口，涨潮时 4 米深。","Ali crossed the gap 12 times on trials, four metres deep at high tide."),
  hit:[["hassan",L("他夜里一个人去了十二次？","He went alone at night, twelve times?")],["hassan",L("那就够深了。","Then it's deep enough.")]]},
 photo:{t:L("1985 年的照片","The 1985 photo"),d:L("小船穿过礁缺口，背后的礁五颜六色，背面写着「家门口，1985」。","A small boat crosses the reef gap before a reef full of colour; on the back, “Home, 1985.”"),
  say:L("1985 年，有条小船穿过了这个缺口。","In 1985 a small boat crossed this very gap."),
  hit:[["hassan",L("……这张照片，我以为早丢了。","…I thought this photo was lost.")],["hassan",L("那时候，那片礁还是彩色的。","Back then, the reef still had its colours.")]]},
 boy:{t:L("掌舵的男孩","The boy at the helm"),d:L("1985 年照片里掌舵的男孩，咧着嘴笑，左手少了半截小指。","The grinning boy at the helm in the 1985 photo is missing half a little finger.")},
 engines:{t:L("柴油机","The diesels"),d:L("两台柴油机转得很卖力，岛慢不是发动机的错。","Both diesels are working hard; the engines aren't why the island is slow."),
  say:L("柴油机好好的，不是发动机的问题。","The diesels are fine; it isn't the engines."),
  miss:{1:[["vic",L("那就更该剪绳子了。","Then all the more reason to cut the ropes.")]],3:[["vic",L("发动机好，不代表船不进水。","Good engines don't mean no leak.")]]}},
 lamp:{t:L("浮力灯","The buoyancy lights"),d:L("海图室的浮力灯全是绿的，舅公写着：绿，就是浮得好好的。","The chart-room buoyancy lights are all green; Ali's note says green means floating fine."),
  say:L("浮力灯一直是绿的。","The buoyancy lights have been green all day."),
  hit:[["hassan",L("绿灯，就是浮得好好的。","Green means she floats fine.")],["vic",L("……那它为什么这么慢？","…Then why is it so slow?")]]},
 draft:{t:L("吃水线","The waterline"),d:L("三年来，吃水线每天都在同一格，岛没有在沉。","The waterline sat on the same mark every day for three years: the island isn't sinking."),
  say:L("吃水线三年没变，岛没在沉。","The waterline hasn't moved in three years, so it isn't sinking."),
  hit:[["vic",L("那它为什么这么慢？","Then why is it so slow?")],["aisha",L("因为它在拖东西。","Because it's towing something.")],[N,L("维克第一次没接话。","For once, Vic has no answer.")]]},
 floats:{t:L("浮岛图纸","The float plans"),d:L("岛底十二个浮箱各自独立，坏一个也沉不了。","Twelve separate floats under the island: lose one and it still won't sink."),
  say:L("岛底十二个浮箱，坏一个也沉不了。","Twelve floats underneath: lose one and it still floats."),
  hit:[["hassan",L("阿里造东西，总会留一手。","Ali always built with something to spare.")],["vic",L("……好吧，不撤。","…Fine, nobody leaves.")]]},
 clip:{t:L("旧剪报","An old clipping"),d:L("2016 年北环礁的珊瑚白了，舅公在旁边写：我的泻湖。","In 2016 the northern atoll's coral turned white; beside it Ali wrote: my lagoon.")}
};
const MISS={1:[["vic",L("这可说明不了绳子有用。","That doesn't prove the ropes matter.")]],2:[["hassan",L("这跟海图有什么关系？","What has that to do with the chart?")]],3:[["vic",L("这能说明岛没在沉？","And that proves it isn't sinking?")]]};
const CLAIM={1:["vic",L("岛底只是旧绳子，剪了就快。","Those are just old ropes; cut them and we're fast.")],2:["hassan",L("海图上那是礁，过不去。","The chart says reef, so we can't get through.")],3:["vic",L("岛在下沉，客人得先撤。","The island is sinking, so the guests must leave first.")]};
const trust=s=>s.f.trust??3;
const dots=n=>"●".repeat(Math.max(0,n))+"○".repeat(Math.max(0,3-n));
const trustLine=s=>["fx",["哈桑的信任 "+dots(trust(s)),"Hassan's trust "+dots(trust(s))]];
const lost=s=>s.f.cut?"lostCut":"lostKeep";
const arrive=s=>"18:"+String(30+10*Math.min(2,s.f.wrongs??(s.f.wrong?1:0)));
function duel(n){return {place:"bridge",time:["15:30","16:30","17:30"][n-1],act:4,
 claim:CLAIM[n],
 lines:s=>s.f["try"+n]?[CLAIM[n]]:
  n===1?[[N,L("15:30，驾驶台，客人们挤在门口。","15:30, on the bridge, with guests crowding the door.")],CLAIM[1],["hassan",L("我只信证据。","I go by evidence.")],[N,L("拿错一样，他就少信你一分。","Show the wrong thing and he trusts you less.")],trustLine(s)]:
  n===2?[[N,L("16:30，客人们开始看表。","At 16:30 the guests start checking their watches.")],["hassan",L("绳子不剪，就只剩近路。","If the ropes stay, only the short way is left.")],CLAIM[2]]:
  [[N,L("17:30，维克冲进驾驶台。","At 17:30 Vic bursts onto the bridge.")],["vic",L("你一根都不肯剪，岛这么慢，肯定在进水！","No rope cut and still this slow: we must be taking water!")],CLAIM[3],[N,L("撤客人要一个钟头，就赶不上涨潮了。","Moving the guests takes an hour, and you'd miss the tide.")]],
 choices:s=>{const held=s.clues.filter(c=>CLUES[c].say&&!s.used.includes(c)&&!s.f["no"+n+c]);
  const wrong=(c,res)=>({do:s=>{s.f.trust=trust(s)-1;s.f.wrong=true;s.f.wrongs=(s.f.wrongs||0)+1;s.f["try"+n]=true;if(c)s.f["no"+n+c]=true;if(trust(s)<=0)s.f.lostAt=n},
   res:s=>[...res,trust(s)<=0?["fx",L("哈桑不再信你了","Hassan no longer believes you")]:["fx",["哈桑的信任 "+dots(trust(s))+"，又耗掉十分钟","Hassan's trust "+dots(trust(s))+", and ten minutes gone"]]]});
  if(!held.length)return [{t:L("……","…"),ev:"silent",...wrong(null,[[N,L("你一时说不出话。","You can't find the words.")]])}];
  return held.map(c=>RIGHT[n].includes(c)?{t:CLUES[c].say,ev:c,card:c,do:s=>{s.used.push(c);s.f["won"+n]=true},
    res:s=>[...(typeof CLUES[c].hit==="function"?CLUES[c].hit(s):CLUES[c].hit),["fx",L("拆穿了！","That breaks it!")]]}:
   {t:CLUES[c].say,ev:c,card:c,...wrong(c,CLUES[c].miss?.[n]||MISS[n])})},
 next:s=>trust(s)<=0?lost(s):!s.f["won"+n]?"duel"+n:n===1?"duel2":n===2&&!s.f.cut?"duel3":n===2?"deal":"gap"}}
// The search: each look costs half an hour; the first place has time for three (four after the cut rope), the second for two.
const LOOKS=s=>s.visited.length?2:s.f.cut?4:3;
const clockAt=s=>{const m=11*60+s.visited.length*120+s.looked.length*30;return String(Math.floor(m/60)).padStart(2,"0")+":"+String(m%60).padStart(2,"0")};
const SCENES={
 // Level 1: tap to jump aboard. No choices, so it cannot be lost.
 plane:{place:"sea",time:"09:00",act:1,kind:"jump",skip:{to:"cut",clue:"l1",if:s=>s.runs>0},
  lines:[[N,L("你是马累的渡轮售票员。","You sell ferry tickets in Malé.")],[N,L("舅公阿里走了，把浮岛「椰影号」留给你。","Great-uncle Ali has died and left you his floating island, the Palm Shadow.")],
   [N,L("遗嘱只有一条：日落前，把岛开进他的泻湖。","His will asks one thing: sail it into his lagoon by sunset.")]],
  jump:L("跳上岛","Jump onto the island"),coach:L("点一下，跳上岛","Tap to jump onto the island"),ring:'[data-lf="jump"]',
  jumpedLines:[[N,L("你从水上飞机跳上岛，沙子是暖的。","You jump from the seaplane onto the warm sand.")],
   [N,L("汽笛一响，整座岛开动了，连泳池和椰树。","The horn sounds and the whole island starts to move, pool and palms too.")]],next:"letter"},
 letter:{place:"deck",time:"09:10",act:1,clue:"l1",
  lines:[["vic",L("我是经理维克，这是阿里先生的信。","I'm Vic, the manager, and Mr. Ali left you this letter.")],
      ["ali",L("「孩子，我长大的那片泻湖，这些年褪了色。」","“Kid, the lagoon I grew up in has lost its colour.”")],
   ["ali",L("「还有，别剪岛底的绳子。」","“And don't cut the ropes under the island.”")]],next:"slow"},
 slow:{place:"deck",time:"09:20",act:1,
  lines:[[N,L("泻湖口只在今天 18:30 涨潮时开，日落就关。","The lagoon mouth opens only at the 18:30 high tide, and shuts at sunset.")],
   [N,L("可岛比说明书慢了一半。","But the island is half as fast as the manual says.")],
   ["vic",L("这速度到不了，得剪掉岛底的旧绳子。","At this speed we won't make it, so the old ropes underneath must go.")],
   ["aisha",L("别剪，原因我答应过阿里不说。","Don't; I promised Ali not to say why.")],
   [N,L("她攥着潜水手套，手套上满是细细的划痕。","She grips her diving gloves, covered in fine scratches.")]],next:"cut"},
 // Level 2: one choice, and the one who changes (Aisha) remembers it.
 cut:{place:"deck",time:"10:00",act:2,coach:L("日落前，带着每根绳子进泻湖","Reach the lagoon by sunset, with every rope"),
  lines:[[N,L("10:00，维克拿来一把剪绳刀。","At 10:00 Vic brings a rope knife.")],["vic",L("先剪一根试试，看快不快。","Cut one to try, and see if it's faster.")],["aisha",L("一根也别剪。","Not one.")]],
  choices:[
   {t:L("剪一根试试：岛快一点，多半小时找证据","Cut one: a little faster, half an hour more to search"),ev:"cut",use:true,clue:"sprout",do:s=>{s.f.cut=true},
    res:[[N,L("你割断一根，浮上来的断绳挂满五颜六色的小东西。","You cut one; it floats up covered in small, colourful things.")],
     ["vic",L("海草而已。","Just seaweed.")],[N,L("艾莎按住你的刀，转身走了。","Aisha pushes your knife down and walks away.")],[N,L("岛快了一点，你多出半小时。","The island is a little faster: half an hour gained.")],["fx",L("艾莎记住了。","Aisha will remember that.")]]},
   {t:L("一根都不剪：慢，但艾莎在看着","Cut none: slower, and Aisha is watching"),ev:"keep",use:true,clue:"sprout",do:s=>{s.f.keep=true},
    res:[[N,L("艾莎掀开甲板小窗：下面的绳子挂满五颜六色的小芽。","Aisha lifts a deck hatch: the ropes below are covered in colourful buds.")],["vic",L("各位，新主人让我们迟到了。","Everyone, the new owner is making us late.")],["aisha",L("谢谢你，往后我帮你。","Thank you, and from now on I'm with you.")],["fx",L("艾莎记住了。","Aisha will remember that.")]]}],
  next:"deck"},
 // Level 3: three places, time for two; every look costs half an hour. Each place hands over one clue at the door.
 deck:{place:"deck",time:s=>["11:00","13:00","15:00"][Math.min(s.visited.length,2)],act:3,kind:"hub",coach:s=>[L("挑两个地方找证据","Pick two places to search"),L("再挑一个地方","Pick one more place"),L("去驾驶台对质","On to the bridge to confront him")][Math.min(s.visited.length,2)],
  lines:s=>s.visited.length>=2?[[N,L("15:00，汽笛响了两声：该去驾驶台了。","At 15:00 the horn sounds twice: time for the bridge.")]]:s.visited.length?[[N,L("13:00，还来得及再去一个地方。","It's 13:00, with time for one more place.")]]:
   [["hassan",L("我是船长哈桑，只照海图开。","I'm Hassan, the captain, and I sail by the chart.")],[N,L("他握舵的左手，少了半截小指。","His left hand on the wheel is missing half a little finger.")],
    ["hassan",L("近路是礁，远路照这速度赶不上。","The short way is reef; the long way, at this speed, is too slow.")],
    ["vic",L("所以要剪绳子，剪了远路也来得及。","So we cut the ropes, and then the long way works.")],
    ["vic",L("15:30 驾驶台见，到时候绳子全剪。","15:30 on the bridge, and then every rope goes.")],
    [N,L("三个地方，时间只够去两个。","Three places, and time for only two.")]].concat(s.f.cut?[[N,L("剪了一根，岛快了点：第一处能多看一样。","One rope cut, a little faster: one more look in the first place.")]]:[]),
  spots:["chart","engine","suite"],max:2,after:"gather"},
 chart:{place:"bridge",time:clockAt,act:3,kind:"search",hub:"deck",looks:LOOKS,clue:"route",
  lines:[[N,L("海图室没人，海图摊在桌上。","The chart room is empty, the chart lying open.")],[N,L("你把海图翻过来。","You turn the chart over.")]],
  spots:[
   {t:L("一排浮力灯","The row of buoyancy lights"),clue:"lamp",res:[[N,L("一排浮力灯，全是绿的。","A row of buoyancy lights, all green.")],[N,L("灯下贴着舅公的字：绿，就是浮得好好的。","Ali's label below: green means floating fine.")]]},
   {t:L("舵轮","The wheel"),res:[[N,L("舵轮上缠着一圈褪色的红绳。","A faded red cord is wound round the wheel.")]]},
   {t:L("望远镜","The telescope"),res:[[N,L("远处有一片浅绿的水，那就是泻湖口。","Far off, a patch of pale green water: the lagoon mouth.")]]},
   {t:L("窗台上的贝壳","Shells on the sill"),res:[[N,L("一排贝壳，按大小排得整整齐齐。","A row of shells, lined up neatly by size.")]]}]},
 engine:{place:"engine",time:clockAt,act:3,kind:"search",hub:"deck",looks:LOOKS,clue:"log",
  lines:[[N,L("机舱很热，两台老柴油机在转。","The engine room is hot, two old diesels running.")],[N,L("墙上挂着舅公的试航日志。","Ali's trial log hangs on the wall.")]],
  spots:[
   {t:L("吃水线记录本","The waterline book"),clue:"draft",res:[[N,L("三年来，吃水线每天都画在同一格上。","For three years the waterline was marked on the same line, every day.")]]},
   {t:L("柴油机","The diesels"),clue:"engines",res:[[N,L("柴油机转得很卖力，一点也不慢。","The diesels are working hard and aren't slow at all.")]]},
   {t:L("工具箱","The toolbox"),res:[[N,L("一把生锈的剪绳刀，刀柄上贴着「别用」。","A rusty rope knife. A label on the handle: “Don't.”")]]},
   {t:L("小冰箱","The little fridge"),res:[[N,L("里面只有一瓶椰子水，贴着「哈桑的」。","Just one coconut water inside, labelled “Hassan's”.")]]}]},
 suite:{place:"suite",time:clockAt,act:3,kind:"search",hub:"deck",looks:LOOKS,clue:"photo",
  lines:[[N,L("舅公的套房很小，床头堆着潜水装备。","Ali's suite is small, with diving gear piled by the bed.")],[N,L("墙上挂着一张旧照片。","An old photo hangs on the wall.")]],
  spots:[
   {t:L("浮岛图纸","The float plans"),clue:"floats",res:[[N,L("图纸上，岛底有十二个浮箱，各自独立。","On the plans: twelve separate floats under the island.")],[N,L("旁边写着：坏一个，也沉不了。","Beside them: lose one and it still won't sink.")]]},
   {t:L("书桌上的剪报","A clipping on the desk"),clue:"clip",res:[[N,L("2016 年的剪报：北环礁的珊瑚白了。","A 2016 clipping: the northern atoll's coral has turned white.")],[N,L("舅公在旁边写：我的泻湖。","Ali wrote beside it: my lagoon.")]]},
   {t:L("床头的手套","Gloves by the bed"),res:[[N,L("一副旧潜水手套，满是细细的划痕。","Old diving gloves, covered in fine scratches.")],[N,L("跟艾莎那副一模一样。","Just like Aisha's.")]]},
   {t:L("衣柜","The wardrobe"),res:[[N,L("三件一模一样的花衬衫，舅公很懂自己。","Three identical flowery shirts: Ali knew himself.")]]},
   {t:L("凑近看那张照片","Look closely at the photo"),clue:"boy",res:[[N,L("掌舵的男孩咧着嘴笑。","The boy at the helm is grinning.")],[N,L("他的左手，少了半截小指。","His left hand is missing half a little finger.")]]}]},
 gather:{place:"deck",time:"15:10",act:3,
  lines:s=>s.f.cut?[[N,L("艾莎一个人坐在船尾，没看你。","Aisha sits alone at the stern and doesn't look at you.")]]:has(s,"draft")?[["aisha",L("吃水线你自己找到了，我就不多说了。","You found the waterline yourself, so I needn't say a word.")]]:[["aisha",L("等一下，有件事我能说。","Wait, there's one thing I can tell you.")]],
  next:s=>s.f.cut||has(s,"draft")?"duel1":"tip"},
 tip:{place:"deck",time:"15:15",act:3,clue:"draft",
  // Only reached without the waterline (gather skips it otherwise).
  lines:[["aisha",L("我每天都量吃水线，三年没变过一格。","I measure the waterline daily, and it hasn't moved in three years.")]],next:"duel1"},
 // Level 4: the showdown. The claim stays on screen; a wrong clue costs one point of Hassan's trust.
 duel1:duel(1),duel2:duel(2),duel3:duel(3),
 // With one rope already cut, Vic has had his way tried once and lets the gap go: no third round.
 deal:{place:"bridge",time:"16:45",act:4,lines:[["vic",L("行，走缺口：你试过我的办法，我也试试你的。","Fine, the gap: you tried my way, so I'll try yours.")]],next:"gap"},
 gap:{place:"bridge",time:"18:00",act:4,
  lines:[[N,L("18:00，礁缺口就在前面。","At 18:00 the reef gap is just ahead.")],["hassan",L("涨潮了，四米。","The tide is in: four metres.")]],
  choices:[
   {t:L("哈桑，开过去吧。","Hassan, take us through."),ev:"steer",res:[["hassan",L("坐稳了。","Hold on.")]]},
   {t:L("哈桑，照片里掌舵的男孩是你吧？","Hassan, the boy at the helm is you, isn't he?"),ev:"photo",if:s=>has(s,"boy"),do:s=>{s.secret=true},
    res:[["hassan",L("……这是我。","…That's me.")],["hassan",L("那年我十二岁，是阿里让我掌的舵。","I was twelve, and Ali let me steer.")],["hassan",L("四十年没走这条路了。","Forty years since I came this way.")],[N,L("他关掉自动舵，亲手握住了舵轮。","He switches off the autopilot and takes the wheel himself.")]]}],
  next:"lagoon"},
 // Each wrong clue cost ten minutes; at most two wrong clues still win, so the latest arrival is 18:50, five minutes before sunset (18:55).
 lagoon:{place:"lagoon",time:arrive,act:4,
  lines:s=>[s.f.wrong?[N,L(arrive(s)+"，岛赶在日落前挤进了泻湖口。","At "+arrive(s)+", the island squeezes in just before sunset.")]:[N,L("18:30，涨潮正点，岛开进了泻湖。","At 18:30, high tide on the dot, the island sails into the lagoon.")],
   [N,L("你低头看玻璃地板。","You look down through the glass floor.")],[N,L("水下是一片白色的死礁。","Below lies a dead white reef.")],
   s.f.cut?[N,L("艾莎没看你，潜下去解开了第一根绳子。","Without a look at you, Aisha dives and unties the first rope.")]:[N,L("艾莎潜下去，解开了第一根绳子。","Aisha dives and unties the first rope.")],
   ["aisha",L("岛底那三千根绳子，挂的是珊瑚苗。","Those three thousand ropes carry coral seedlings.")],
   ["aisha",L("舅公造的不是度假村，是一片会走的礁。","Ali didn't build a resort; he built a reef that walks.")]],
  next:"end"},
 lostCut:{place:"lagoon",time:"18:30",act:4,
  lines:[["vic",L("够了，全剪。","Enough, cut them all.")],[N,L("岛一下子轻了，绕远路也来得及。","The island is suddenly light, fast enough for the long way.")],
   [N,L("18:30，准时进湖，客人们鼓掌。","At 18:30 it enters the lagoon on time, and the guests applaud.")],[N,L("你低头看玻璃地板，湖底白茫茫一片。","Through the glass floor, the lagoon bed is white.")],
   ["aisha",L("那些绳子上，挂的是珊瑚苗。","Those ropes carried coral seedlings.")],["aisha",L("舅公想把一片礁送回家。","Ali wanted to bring a reef home.")]],next:"end"},
 lostKeep:{place:"sea",time:"18:55",act:4,
  lines:s=>[s.f.lostAt===1?["aisha",L("要剪，先剪我。","You'll have to cut me first.")]:s.f.lostAt===3?["vic",L("所有客人先撤，一个都不能留！","Everyone off first, every last guest!")]:["hassan",L("我还是照海图，走远路。","I'm sticking to the chart and the long way.")],
   [N,L("岛慢慢地绕着外礁走。","The island crawls round the outer reef.")],[N,L("日落时，泻湖口在远处合上了。","At sunset, far away, the lagoon mouth closes.")],
   [N,L("夜里，艾莎拉你潜到岛底。","That night Aisha takes you diving under the island.")],
   ["aisha",L("这三千根绳子，挂的是珊瑚苗。","These three thousand ropes carry coral seedlings.")],
   [N,L("月光下，你们把绳子一根根系在外礁上。","By moonlight, you tie the ropes to the outer reef, one by one.")]],next:"end"},
 end:{place:s=>s.f.lostAt&&!s.f.cut?"sea":"lagoon",time:"19:00",act:4,kind:"end"}
};
const ENDINGS=[
 {id:"home",stars:5,t:L("回家的礁","The Reef Comes Home"),hint:L("一根绳子都不剪，每一轮都当场拆穿。","Cut no rope, and break every claim on the first try.")},
 {id:"sunset",stars:4,t:L("擦着落日","With the Last of the Sun"),hint:L("穿过缺口，但剪过一根，或拿错过一次。","Make the gap, after one cut rope or one wrong clue.")},
 {id:"moonlit",stars:3,t:L("月光下的礁","A Reef by Moonlight"),hint:L("绳子都在，可哈桑没信你。","Every rope kept, but Hassan never believed you.")},
 {id:"empty",stars:1,t:L("准时的空岛","On Time, and Empty"),hint:L("剪过绳子，又没说服哈桑。","Cut a rope, and lose Hassan's trust.")}];
const SECRET={id:"boy",t:L("1985 年的男孩","The Boy from 1985"),hint:L("哈桑握舵的左手，少了半截小指。","Hassan's left hand is missing half a little finger.")};
function ending(s){if(s.f.lostAt)return s.f.cut?"empty":"moonlit";return !s.f.cut&&!s.f.wrong?"home":"sunset"}
function epilogue(s,id){const out=[];
 if(id==="home")out.push(L("客人们隔着玻璃地板，看珊瑚苗一棵棵落到白礁上。","Through the glass floor the guests watch the seedlings settle on the white reef."),
  L("维克摘下胸牌：「明年首航，绳子我来系。」","Vic takes off his badge: “Next year's voyage, I'll tie the ropes.”"),L("艾莎说：「阿里说过，你会亲眼看见的。」","Aisha says: “Ali said you'd see it for yourself.”"));
 if(id==="sunset")out.push(s.f.cut?L("你把剪断的绳子系了回去，可艾莎一晚上没跟你说话。","You tie the cut rope back on, but Aisha doesn't speak to you all evening."):L("拿错证据耗了时间，岛差一点就赶不上日落。","Wrong clues cost time: the island almost missed the sunset."),
  L("湖底的白礁上，第一批珊瑚苗落了下去。","The first seedlings settle on the white reef."));
 if(id==="moonlit")out.push(L("你们错过了涨潮，可外礁上多了三千根绳子。","You missed the tide, but the outer reef has three thousand new ropes."),L("一年后，外礁上冒出了第一片彩色。","A year later, the first colour shows on the outer reef."));
 if(id==="empty")out.push(L("掌声很响，五星好评一条接一条。","The applause is loud, and five-star reviews pour in."),L("湖底还是白的，剪断的绳子漂在远路上。","The lagoon stays white, and the cut ropes drift along the long way."));
 if(s.secret)out.push(L("四十年后，哈桑亲手掌舵，又一次穿过了家门口。","Forty years on, Hassan steered by hand through the gap he called home."));
 return out}
function tease(s){
 if(!s.visited.includes("suite"))return L("舅公的套房里，挂着一张 1985 年的照片。","In Ali's suite hangs a photo from 1985.");
 if(s.f.cut)return L("10:00 如果一根都不剪，艾莎会帮你。","Keep every rope at 10:00, and Aisha will help you.");
 if(s.f.wrong)return L("每一轮都当场拆穿，才有第五颗星。","Break every claim on the first try for the fifth star.");
 if(!s.secret)return L("凑近看看那张 1985 年的照片。","Look closely at the 1985 photo.");
 return null}
const TRUTH=[
 [L("岛底三千根绳子，挂着舅公养了三年的珊瑚苗。岛慢，是因为它在拖一片礁。","The 3,000 ropes under the island carried coral seedlings Ali had raised for three years. The island was slow because it was towing a reef."),"sprout"],
 [L("泻湖是舅公长大的地方，那里的礁早已白化。他造岛，是为了把礁送回家。","The lagoon was where Ali grew up, and its reef had bleached. He built the island to bring a reef home."),"clip"],
 [L("他只告诉了艾莎，要她别说：他想让你到了，亲眼看见。","He told only Aisha, and asked her to keep quiet: he wanted you to see it when you arrived."),null],
 [L("维克不是坏人。他以为那些只是旧压舱绳，还以为岛慢是在进水。","Vic was no villain. He thought they were old ballast ropes, and that a slow island must be leaking."),null],
 [L("礁缺口涨潮时 4 米深，舅公夜里独自试航走过 12 次。海图却还标着「礁」。","At high tide the reef gap is 4 m deep; Ali crossed it alone at night 12 times. The chart still said “reef”."),"log"],
 [L("吃水线三年没变：岛不是在沉，是在拖东西。","The waterline never moved: the island wasn't sinking, it was towing."),"draft"],
 [L("1985 年跟舅公穿过缺口的男孩，就是哈桑。","The boy who crossed the gap with Ali in 1985 was Hassan."),"boy"]];
const ART="maldives-cover";
window.ELSEWHERE_LIVES=window.ELSEWHERE_LIVES||{};
window.ELSEWHERE_LIVES.maldives={id:"maldives",start:"plane",perTap:1,
 title:L("你继承了一座会航行的私人海岛。今天首航。","You inherit a private island that sails. Today is its maiden voyage."),
 kicker:L("平行人生 · 马尔代夫","PARALLEL LIFE · MALDIVES"),
 ui:{looks:L("还有时间看 %n 样（每样半小时）","Time for %n more looks (30 min each)"),look1:L("还有时间看 1 样（半小时）","Time for 1 more look (30 min)"),
  back:L("回甲板 →","Back to the deck →"),onward:L("去驾驶台 →","To the bridge →"),again:L("再开一次首航","Sail the maiden voyage again"),truth:L("这一天真正发生了什么","What really happened that day")},
 people:PEOPLE,cards:{vic:{at:"letter",d:L("新来的经理，只想首航准时。","The new manager, who only wants to arrive on time.")},aisha:{at:"slow",d:L("潜水员，跟了舅公三年。","The diver, three years at Ali's side.")},hassan:{at:"deck",d:L("船长，只信海图。","The captain, who trusts the chart.")}},
 clues:CLUES,scenes:SCENES,endings:ENDINGS,secret:SECRET,truth:TRUTH,ending,epilogue,tease,
 places:{chart:L("海图室","the chart room"),engine:L("机舱","the engine room"),suite:L("舅公的套房","Ali's suite")},
 card:{tease:L("舅公留给你一座会航行的浮岛。日落前要开进他的泻湖，可岛慢了一半，经理要剪掉岛底的绳子。","Your great-uncle left you an island that sails. It must reach his lagoon by sunset, but it is half as fast as it should be, and the manager wants to cut the ropes underneath."),
  tag:L("海岛 · 航行解谜","ISLAND · VOYAGE MYSTERY")},
 art:{sea:ART,deck:ART,bridge:ART,engine:ART,suite:ART,lagoon:ART},right:RIGHT};
})();
