/* Follow Your Nose (跟着鼻子走): the story. A light arc for someone who has just left the grind.
   Pure functions over the engine's progress (P) and the endDay summary. No DOM, no storage.
   Plain script; also loads in node through vm.runInContext.
   Every line is {en, zh}, one or two sentences. Lines never scold: missing things is part of a free day, though a missed want changes what happens.
     LongWayStory.chapter(dayIndex)      -> {n, name}
     LongWayStory.morning(P)             -> {chapter, lines:[line]}   for the day about to start (P.dayIndex)
     LongWayStory.evening(sum, P)        -> {chapter, lines:[line]}   after endDay (P already advanced)
     LongWayStory.title(P)               -> line | null               the title card's "so far" line
     LongWayStory.outcome(sum)           -> 'lots'|'lantern'|'short'|'late'|'quiet'|'day'
     LongWayStory.all()                  -> every line (tests)
     LongWayStory.questLine(q)           -> line | null               "Ada’s festival loaf: Garden ✓ · Orchard · Beach · by day 3"
     LongWayStory.goal(sum, P)           -> line                      "Moments found 6 / 106 · best day ★ 360 · day 4: the Outer Isles open"
     LongWayStory.residentProgress(P)    -> [{id, name, told, total}] backstory lines told per resident
     LongWayStory.quests()               -> [{id, person, from, due, places}] (LongWayWorld.quests, else the local table)
   Morning and evening also carry the chapter's resident want (quest): the ask on its first morning (a day-1 want on the first evening),
   progress each evening, the payoff or the plain outcome on the due evening, and an echo the next morning. */
var LongWayStoryApi = (function () {
  'use strict';
  function L(en, zh) { return { en: en, zh: zh }; }

  // Chapter starts (dayIndex) follow the zone schedule: isles day 4, hills day 5, river day 7.
  var CHAPTERS = [
    { from: 0, name: L('No alarm', '没有闹钟') },
    { from: 3, name: L('The Outer Isles', '外海小岛') },
    { from: 4, name: L('The Hills Beyond', '隧道后山') },
    { from: 6, name: L('River Bend', '河湾') },
    { from: 9, name: L('Days of your own', '自己的日子') }
  ];

  // One morning line per day for the first two weeks (dayIndex 0..13), then a rotating pool.
  // Day 4 (index 3) has two versions: with Bo's rowboat (MORNING_BOAT) or without it (this list).
  var MORNING = [
    L('Day one. No alarm went off. You woke up anyway, then remembered: there is nowhere you have to be.',
      '第一天。闹钟没响。你还是醒了，愣了一下才想起来：今天哪儿也不用去。'),
    L('Your hand went looking for your phone before your eyes were open. There was nothing on it you needed.',
      '眼睛还没睁开，手就先去摸手机。上面没有一件非看不可的事。'),
    L('You slept until the light woke you. Nobody noticed. Nobody needed to.',
      '一觉睡到天光把你叫醒。没人发现，也没人需要发现。'),
    L('From the pier the Outer Isles look close enough to touch. Bo says the rowboat is waiting; he will ask you again.',
      '站在栈桥上，外海小岛近得像伸手就能摸到。阿波说那条划艇还给你留着，回头还会再叫你。'),
    L('Iris says the tunnel is clear now. Past it, the Hills Beyond: more room than any office ever had.',
      '艾芮说隧道那头已经能走了。穿过去就是后山，比哪间办公室都宽敞。'),
    L('Up in the hills the wind does not care what your job title was.',
      '山上的风才不管你以前是什么职位。'),
    L('The old bridge is mended. River Bend is open: the town goes on further than any to-do list.',
      '老石桥修好了。河湾通了，这小镇比任何待办清单都长。'),
    L('The calendar on your wall still shows the month you left. You keep forgetting to turn it.',
      '墙上的日历还停在你辞职那个月。你总忘了翻，也不太想翻。'),
    L('Tea on the step, gulls over the roofs. You could do this all morning, and you are allowed to.',
      '台阶上一杯茶，屋顶上几只海鸥。你可以这样坐一上午，而且真的可以。'),
    L('You caught yourself planning today like a meeting. You put the plan down and opened the door.',
      '你发现自己又在像排会议一样排今天。算了，把计划一放，推门出去。'),
    L('Someone at the pier asked what you do. You said "I walk." It turned out to be enough.',
      '码头上有人问你是做什么的。你说“我散步”。原来这样回答就够了。'),
    L('You noticed you have forgotten your old work password. You did not try to remember it.',
      '你发现自己把以前的工作密码忘了。你也没打算想起来。'),
    L('The days have their own shape now: bread, sea, light, lanterns.',
      '日子有了自己的形状：面包，海，光，灯笼。'),
    L('Two weeks. Somewhere a desk is gathering dust. You hope it is comfortable.',
      '两个星期了。某个地方有张办公桌在落灰。希望它也歇得舒服。')
  ];
  // tt-story-3 (director live #38): Day 2 after the phone went into the sea on day 1
  var MORNING_NOPHONE = L('Your hand went looking for your phone. Then you remembered: it is at the bottom of the sea.',
    '手先去摸手机，摸了个空。这才想起它在海底。');
  var MORNING_BOAT = L('Bo\'s old rowboat is tied at the pier with your name chalked on the bow. The Outer Isles are a short row away.',
    '阿波那条旧划艇拴在栈桥边，船头用粉笔写着你的名字。外海小岛，划一会儿就到。');
  var MORNING_MORE = [
    L('Another morning that belongs to nobody but you.', '又一个只属于你自己的早晨。'),
    L('You woke before the bread and lay there listening to the sea. No hurry. There never is now.',
      '你比面包醒得还早，躺着听了一会儿海。不急，现在从来都不急。'),
    L('The town is already out. Nobody is late, because nobody is expected.', '小镇已经醒了。没人迟到，因为没人在等谁。'),
    L('You used to dread mornings. This one smells of salt and warm crust.', '你以前最怕早上。今天的早上闻起来是海盐和热面包皮。'),
    L('No plan today. Your nose will tell you.', '今天没计划。鼻子会告诉你往哪走。'),
    L('Somebody\'s radio is playing an old song. You stop on the stairs to hear the end of it.',
      '谁家的收音机在放老歌。你在楼梯上停下来，听到最后一句。'),
    L('Yesterday is in the journal. Today is still blank, which is the best thing about it.',
      '昨天写进手记了。今天还是空白的，这正是它最好的地方。')
  ];
  // Echo of yesterday, added to the morning only when it says something.
  var ECHO = {
    nolantern: [
      L('The lanterns went on without you last night. They will be lit again tonight.', '昨晚灯笼亮的时候你不在。今晚它们照样会亮。'),
      L('Yesterday ended its own way, lanterns or not. Today starts fresh.', '昨天按它自己的样子结束了，有没有灯笼都行。今天重新开始。'),
      L('Nobody counted what time you got in last night.', '昨晚几点到的家，没人数。')
    ],
    full: [
      L('Yesterday was so full you dreamed about it. Today owes you nothing.', '昨天满得你做梦都梦见了。今天什么也不欠你。'),
      L('You woke still smelling of yesterday: bread, salt, lantern smoke.', '醒来身上还有昨天的味道：面包，海盐，灯笼的烟。'),
      L('After a day like yesterday, an easy one would be no shame at all.', '昨天那样过完，今天轻松一点也完全没关系。')
    ],
    quiet: [
      L('Yesterday was a quiet one. Today might be too, and that is fine.', '昨天很安静。今天也许也是，那也挺好。'),
      L('After a slow day your feet feel rested and curious.', '慢了一天，脚歇够了，开始好奇今天往哪走。'),
      L('You did very little yesterday and slept wonderfully.', '昨天几乎什么也没做，睡得特别香。')
    ]
  };

  // One evening line per day for the first two weeks, then a rotating pool.
  var EVENING = [
    L('The first day with nowhere to be. It went slowly, the way days did when you were small.',
      '第一天，哪儿也不用去。日子过得很慢，像小时候那样。'),
    L('You did not check the time once this afternoon. You only noticed just now.',
      '今天下午你一次都没看时间。刚刚才意识到。'),
    L('Somewhere around noon your shoulders came down from around your ears.',
      '大概中午的时候，你耸了好几年的肩膀终于放下来了。'),
    L('Doing nothing turns out to be a skill. You are getting good at it.',
      '原来什么都不做也是门手艺。你越来越熟练了。'),
    L('The hills turned gold, and nobody needed a photo of it for a report.',
      '山坡变成了金色，没人要你拍下来写进汇报。'),
    L('You can tell the time by the smells now: bread, then tar on the pier, then supper.',
      '你现在能靠气味认时间了：先是面包，再是码头的柏油味，然后是晚饭。'),
    L('The river does not hurry either. You get on well.', '河也不着急。你们挺合得来。'),
    L('A month ago you would have called today wasted. Tonight it feels like the best kind of spent.',
      '一个月前，你会说今天白过了。今晚你觉得，这才叫没白过。'),
    L('You walked further than you meant to and came back with nothing to show but the walk.',
      '你走得比打算的远，回来什么成果也没有，只有这一路。'),
    L('You tried to remember your old commute and could not picture it. You laughed out loud.',
      '你试着回想以前的通勤路，竟然想不起来了。你笑出了声。'),
    L('You sat down on a bench without saying sorry to anyone first.', '你在长椅上坐下，没先跟谁说“不好意思”。'),
    L('The town has a place for you now: a step, a bench, a corner of the pier.',
      '小镇里有你的位置了：一级台阶，一张长椅，码头的一个角落。'),
    L('You no longer wake up guilty. You wake up curious.', '你醒来时不再心虚了，只是好奇。'),
    L('Two weeks of days that belonged to you. Nobody has asked for them back.', '两个星期，每一天都是你自己的。没人来要回去。')
  ];
  var EVENING_MORE = [
    L('Another day spent on nothing in particular. It was lovely.', '又一天花在没什么特别的事上。真好。'),
    L('You did not finish anything today, because nothing needed finishing.', '今天你什么也没完成，因为没什么需要完成。'),
    L('The sea was here all day. So were you. That was the whole plan.', '海在这儿待了一整天，你也是。计划就是这样。'),
    L('Nobody will remember today but you, and you will remember it kindly.', '今天除了你没人会记得。而你会温柔地记得它。'),
    L('You followed whatever pulled you and ended up exactly where you are.', '被什么吸引就往哪走，最后刚好走到了这里。'),
    L('Your days are not a ladder any more. They are a lane you wander up and down.', '你的日子不再是一架梯子了，是一条可以来回溜达的小巷。'),
    L('You let the afternoon go by without asking it to be useful.', '你让整个下午就这么过去，没要求它有什么用。')
  ];

  // How the day went: never a scolding, always a shrug or a smile.
  var REACT = {
    lots: [
      L('So many small good things in one day. You did not earn them; you just noticed them.', '一天里这么多小小的好事。不是挣来的，只是你看见了。'),
      L('Your pockets are full of moments and empty of tasks.', '口袋里装满了小时刻，一件差事也没有。'),
      L('A day this full, and not one minute of it was owed to anyone.', '这么满的一天，没有一分钟是欠谁的。')
    ],
    lantern: [
      L('Home under the lanterns, tired in the good way.', '踩着灯笼光到家，是那种舒服的累。'),
      L('The lanterns saw you home. They do that for everyone, and it still feels personal.', '灯笼把你送到了家。它们对谁都这样，可还是觉得是专门为你亮的。'),
      L('You came in with the lanterns and the smell of the sea on your coat.', '你跟着灯笼一起进门，外套上还有海的味道。')
    ],
    short: [
      L('You were home before the town was done with you. It will save the rest for tomorrow.', '小镇还没逛完，你就先回家了。剩下的它会留到明天。'),
      L('An early night. The lanterns lit the lane anyway, just in case.', '早早歇下了。灯笼还是把巷子点亮了，以防万一。'),
      L('Home with the lanterns and an easy heart. Some days are short, and that is allowed.', '灯笼亮着，你心里也轻松。有的日子就是短一点，没关系。')
    ],
    late: [
      L('You missed the lanterns. They will be lit again tomorrow; they are not keeping score.', '没赶上灯笼。明天它们还会亮，它们又不记账。'),
      L('The night caught you somewhere lovely. There are worse places to fall asleep.', '夜色在一个好地方追上了你。在这儿睡着也不坏。'),
      L('No lanterns tonight, just stars. Nobody is waiting up with a clipboard.', '今晚没有灯笼，只有星星。也没人拿着考勤表等你。')
    ],
    quiet: [
      L('Nothing caught your nose today, and nobody asked for an update.', '今天鼻子没被什么勾走，也没人来问进度。'),
      L('A quiet day close to home. Rest is not something you have to justify any more.', '安安静静待在家附近的一天。休息不用再找理由了。'),
      L('Some days the town keeps its secrets. It will still be here tomorrow.', '有些日子小镇不肯露底。没关系，它明天还在。')
    ],
    day: [
      L('A good, ordinary day. You are starting to like ordinary.', '平平常常的一天，挺好。你开始喜欢平常了。'),
      L('You wandered, you lingered, you came back. That is a whole day here.', '走走，停停，回来。在这儿，这就是完整的一天。'),
      L('Not much happened, which is exactly how much you wanted.', '没发生什么大事，刚好是你想要的分量。')
    ]
  };

  // What each resident quit. Revealed one at a time, the more days they share with you.
  var PEOPLE = {
    baker: [
      L('Ada used to run a bakery with a queue round the block and a loan to match. Now she bakes only what she feels like.',
        '阿朵以前的面包店门口天天排长队，欠的贷款也一样长。现在她只烤自己想烤的。'),
      L('Ada once worked nineteen days straight. "The bread tasted of nothing," she says. "Now it tastes of mornings."',
        '阿朵说她以前连着干过十九天。“那时候面包什么味道都没有，”她说，“现在是早晨的味道。”'),
      L('"Nobody pays me," Ada says, brushing flour off your sleeve. "That is how I know I mean it."',
        '“没人付我钱，”阿朵一边拍掉你袖子上的面粉一边说，“所以我知道我是真心的。”')
    ],
    postman: [
      L('Mr. Lu carried bills and final notices for thirty years. Now he only carries letters nobody has to answer.',
        '老陆送了三十年的账单和催款单。现在他只送那些不用回的信。'),
      L('Mr. Lu reads you a postcard that just says "the weather is nice". He thinks it is the best news there is.',
        '老陆给你念了一张明信片，上面只写着“天气很好”。他觉得这是天底下最好的消息。'),
      L('"They used to time me between doors," Mr. Lu says. "Now I stop for every cat."',
        '“以前他们掐着表算我送一户要几分钟，”老陆说，“现在我见猫就停。”')
    ],
    fisherman: [
      L('Old Tam was a trader once, a phone at each ear. Now he holds one rod and catches nothing on purpose.',
        '老谭以前做交易员，两只耳朵各贴一部电话。现在他只握一根鱼竿，故意什么也不钓上来。'),
      L('Tam says the fish are not the point. The point is the hour that goes by while you wait.',
        '老谭说，鱼不是重点。重点是等鱼的那一个钟头。'),
      L('"Forty years I hurried," Tam says. "Turns out the sea was here the whole time."',
        '“我急了四十年，”老谭说，“原来海一直就在这儿。”')
    ],
    painter: [
      L('Iris drew logos for companies that no longer exist. Now she paints the same hill and gives the paintings away.',
        '艾芮以前给公司画标志，那些公司现在都没了。如今她天天画同一座山，画完就送人。'),
      L('Iris has never sold a painting here. "If I priced it, I would start painting the price," she says.',
        '艾芮在这儿一幅画也没卖过。“要是标了价，我就会开始画那个价钱了。”'),
      L('Iris says the hill taught her the only deadline worth keeping: sunset.',
        '艾芮说，这座山教会她唯一值得守的截止时间：日落。')
    ],
    ferry: [
      L('Bo drove a night bus for years, always behind schedule, always blamed. His ferry has no timetable at all.',
        '阿波开了好多年夜班公交，总是晚点，总是挨骂。现在他的渡船根本没有时刻表。'),
      L('"When does the ferry leave?" "When we are ready," says Bo. So far, everyone has been.',
        '“船几点开？”“准备好了就开，”阿波说。到现在为止，大家都准备好了。'),
      L('Bo sings because nobody told him not to. He says that was the whole trick.',
        '阿波唱歌，是因为没人叫他别唱。他说秘诀就这么简单。')
    ],
    keeper: [
      L('Grandma Hale retired years ago. No ship needs her lamp, but she says without it the town forgets the way home.',
        '海奶奶好多年前就退休了，可灯塔她照点不误。早没船需要了，可她说，灯一灭，镇子就不认得回家的路了。'),
      L('"Forty years I answered other people\'s bells," Grandma Hale says. "This lamp answers to me."',
        '“四十年，我都在听别人的铃，”海奶奶说，“这盏灯，听我的。”'),
      L('"Bring nothing, want nothing," Grandma Hale says, pouring you tea. "That is the only rule out here."',
        '“什么都不用带，什么都不用要，”海奶奶给你倒上茶，“这儿就这一条规矩。”')
    ]
  };
  // An invitation you let go. {p} is the resident's name.
  // Only when the player really answered "Maybe not".
  var SKIPPED = [
    L('You told {p} \u201cmaybe not\u201d. Here, that is a whole answer.', '你跟{p}说了\u201c再说吧\u201d。在这儿，这就是个完整的回答。'),
    L('{p} did not mind that you stayed away. Plans here are offers, not orders.', '你没去，{p}一点也不介意。这里的约，是邀请，不是命令。'),
    L('You let {p}\'s invitation drift by. There will be others; there always are.', '{p}的邀请你就让它飘过去了。以后还会有的，一直都会有。')
  ];
  // The player said "I'll try" but the time went by first.
  var MISSED = [
    L('You meant to meet {p}; the day ran out first. {p} saved you a seat for next time.', '你本想去见{p}，可一天先用完了。{p}说下回还给你留个位子。'),
    L('You said you would come, and the hour slipped past. {p} only laughed: there is always tomorrow.', '你说了会去，那个钟点却悄悄溜走了。{p}只是笑笑：反正还有明天。'),
    L('You were on your way to {p}, more or less. Nobody here keeps score of that.', '你差不多算是在去找{p}的路上了。这里没人计较这个。')
  ];
  // The invitation was never answered (the card was closed some other way).
  var UNANSWERED = [
    L('{p}\u2019s invitation came and went. There will be others.', '{p}的邀请来了又走了。以后还会有的。'),
    L('{p} asked, the day answered for you. That is allowed too.', '{p}问了一句，这一天替你回答了。这样也行。')
  ];
  // A district opened tonight.
  // sum.opened uses 'isles' (the map's zone id is 'islands'; both are accepted).
  var OPEN_ISLES = L('Bo pushed his old rowboat into your hands. From tomorrow the Outer Isles are a short row away.',
    '阿波把他那条旧划艇塞给了你。从明天起，外海小岛划一会儿就到。');
  var OPENED = {
    isles: OPEN_ISLES,
    islands: OPEN_ISLES,
    hills: L('Tomorrow the tunnel is clear: the Hills Beyond are open, and the town just got bigger.', '明天隧道就通了：后山开放了，小镇一下子变大了。'),
    river: L('Tomorrow the old bridge reopens. River Bend is waiting, herons and all.', '明天老石桥修好了。河湾在等你，还有那几只鹭鸶。')
  };
  var NAMES = {
    baker: L('Ada', '阿朵'), postman: L('Mr. Lu', '老陆'), fisherman: L('Old Tam', '老谭'),
    painter: L('Iris', '艾芮'), ferry: L('Bo', '阿波'), keeper: L('Grandma Hale', '海奶奶')
  };
  /* ---------- quests: one resident per chapter wants something by a deadline ----------
     Definitions come from LongWayWorld.quests when present (array or map); this table is the fallback.
     from / due are dayIndex (0-based); the text says "day due+1". */
  var QUESTS_LOCAL = [
    { id: 'ada_loaf', person: 'baker', from: 0, due: 2, places: ['garden', 'cafe', 'beach'] },
    { id: 'iris_colours', person: 'painter', from: 3, due: 5, places: ['shell_beach', 'orchard', 'meadow_bench'] },
    { id: 'tam_quiet', person: 'fisherman', from: 6, due: 8, places: ['pier', 'oldbridge', 'heronpool'] }
  ];
  // What a quest wants from a place. A place not listed reads as "something from the <place>".
  var ITEMS = {
    ada_loaf: { garden: L('lavender', '薰衣草'), cafe: L('a pot of cream', '一罐奶油'), orchard: L('honey', '蜂蜜'),
      beach: { en: 'a shell', zh: '一枚贝壳', zhFrom: '沙滩上的一枚贝壳' },
      cove: L('sea salt', '海盐'), mill: L('fresh flour', '新磨的面粉'), spring: L('spring water', '山泉水') },
    iris_colours: { shell_beach: L('shell pink', '贝壳粉'), seal_rocks: L('seal grey', '海豹灰'), isle_chapel: L('chapel white', '教堂白'),
      lighthouse_isle: L('lamp gold', '灯光金'), isle_dock: L('harbour green', '码头绿'), windmill: L('sail white', '风帆白'),
      hilltop: L('sky blue', '天蓝'), orchard: L('apple red', '苹果红'), meadow_bench: L('grass green', '草绿'),
      spring: L('pool green', '泉水绿'), starfield: L('night violet', '夜紫'), tunnel: L('soot black', '煤灰黑') },
    tam_quiet: {}
  };
  // {d} = the due day (1-based), {items} = what is wanted, {left} = what is still to find, {first} = the first place.
  var QTEXT = {
    ada_loaf: {
      unit: L('', '样'), short: L('Ada\u2019s loaf', '阿朵的面包'), title: L('Ada\u2019s festival loaf', '阿朵的节日面包'),
      ask: L('"The festival is on day {d}, at sundown," Ada says. "I would love to bake the big loaf for it."',
        '“第 {d} 天日落时过节，”阿朵说，“我好想为它烤一个大面包。”'),
      need: L('She needs {items}. Only if your nose takes you that way.', '她需要{items}。顺路的话就带来。'),
      // a first-day want is asked on the first evening (the morning card stays short), in Ada's own voice
      // (the ask line, then this one: what is still needed)
      needEve: L('"I need {items}, if you pass that way."', '“要是顺路，帮我带上{items}吧。”'),
      dueOpen: L('Festival day. Ada is still hoping for {left}, if you pass that way.', '今天过节。阿朵还盼着{left}，顺路就好。'),
      dueDone: L('Festival day. The big loaf is rising under a cloth, with everything you brought in it.', '今天过节。大面包盖着布在发，里面有你带来的每一样。'),
      waiting: L('Ada has put everything you brought in a tin marked FESTIVAL. She keeps lifting the lid to look.', '阿朵把你带来的东西都收进一个写着“过节”的铁盒，时不时掀开盖子看一眼。'),
      done: L('Ada has everything now: {items}. She hugged you, flour and all.', '阿朵东西都齐了：{items}。她一把抱住你，蹭了你一身面粉。'),
      held: L('At sundown Ada cut the festival loaf on the square. The whole town got a slice, and you got the first.',
        '日落时，阿朵在广场上切开了节日面包。全镇人都分到一块，第一块给了你。'),
      doneEcho: L('The square still smells of the festival loaf. People keep stopping Ada to ask for the recipe.',
        '广场上还飘着节日面包的香。大家一直拦着阿朵要方子。'),
      missed: L('Sundown came first, so Ada baked a plain loaf. It was still good, and she saved you a slice.',
        '日落先到了，阿朵就烤了个普通面包。也挺好吃，她还给你留了一块。'),
      missedSome: L('Ada was still missing {left} at sundown, so she baked a plain loaf. It was still good, and she saved you a slice.',
        '日落前还差{left}，阿朵就用手头的东西烤了个普通面包。也挺好吃，还给你留了一块。'),
      missedEcho: L('Nobody talks about the plain loaf. Ada says the big one will be back next year, and your name is in her recipe book.',
        '没人提那个普通面包。阿朵说大面包明年再烤，她已经把你的名字写进了方子本。')
    },
    iris_colours: {
      unit: L('', '种'), short: L('Iris\u2019s painting', '艾芮的画'), title: L('Iris\u2019s three colours', '艾芮的三种颜色'),
      ask: L('"Six years of the same hill," Iris laughs. "By day {d} I want to paint something new, in three new colours."',
        '“同一座山画了六年，”艾芮笑着说，“第 {d} 天结束前，我想用三种新颜色画点新的。”'),
      need: L('She wants {items}, whenever you pass.', '她想要{items}，路过时带给她就好。'),
      dueOpen: L('Last day for Iris\u2019s painting. She is still hoping for {left}.', '艾芮的画今天就要画完。她还盼着{left}。'),
      dueDone: L('Iris has her three colours. She has been at the easel since first light.', '艾芮三种颜色都齐了，天一亮就坐到了画架前。'),
      waiting: L('Iris has mixed your colours into little jars on her windowsill. The light keeps changing them.', '艾芮把你找来的颜色调进窗台上的小罐子里。光一变，颜色也跟着变。'),
      done: L('Iris has her colours: {items}. She started painting before you finished saying hello.', '艾芮的颜色齐了：{items}。你还没打完招呼，她已经画起来了。'),
      held: L('Iris finished the new painting at sundown: the isles and the hills together, for the first time.',
        '日落时艾芮画完了新画：小岛和后山第一次画在了一起。'),
      doneEcho: L('Iris\u2019s new painting hangs in the caf\u00e9. People stand in front of it while their coffee goes cold.',
        '艾芮的新画挂进了咖啡馆。大家站在画前看，咖啡都凉了。'),
      missed: L('Iris painted her hill again, with the colours she had. It was lovely, and a little grey.',
        '艾芮又画了那座山，用的是手头的颜色。很好看，只是有点灰。'),
      missedSome: L('Iris painted with the colours you found, but without {left}, half the picture stayed grey. She likes it anyway.',
        '艾芮用你找来的颜色画了，可少了{left}，画面一半还是灰的。她还是挺喜欢。'),
      missedEcho: L('The new painting can wait, Iris says. She has pinned an empty canvas by the door for next time.',
        '艾芮说新画不急。她在门边钉了块空画布，留着下回用。')
    },
    tam_quiet: {
      unit: L('', '处'), short: L('Tam\u2019s quiet places', '老谭的安静地方'), title: L('Three quiet places for Tam', '给老谭找三个安静地方'),
      ask: L('"My daughter comes on the evening train on day {d}, straight from her office," Tam says. "I want to show her quiet."',
        '“第 {d} 天傍晚我女儿坐火车来，刚下班，”老谭说，“我想让她听听安静。”'),
      need: L('He would like three places: {items}. Sit a while at each and tell him what you heard.', '他想要三个地方：{items}。每处坐一会儿，回来告诉他听到了什么。'),
      dueOpen: L('Tam\u2019s daughter comes tonight. He is still hoping to show her {left}.', '老谭的女儿今晚就到。他还想带她去{left}。'),
      dueDone: L('Tam\u2019s daughter comes tonight. He has already walked out to {last} twice, to check it is still quiet.', '老谭的女儿今晚就到。他已经去{last}看了两趟，确认那儿还是那么安静。'),
      waiting: L('Tam has written your three quiet places on a card and propped it by his kettle.', '老谭把你找到的三个安静地方写在卡片上，立在了水壶旁边。'),
      done: L('Tam has his three quiet places: {items}. He wrote them on his hand so he would not forget.', '老谭的三个安静地方齐了：{items}。他写在手心上，怕忘了。'),
      held: L('Tam took his daughter to {last} at sundown. Her phone stayed in her bag the whole time.',
        '日落时老谭带女儿去了{last}。她的手机一直放在包里没拿出来。'),
      doneEcho: L('Tam\u2019s daughter rang her office this morning and asked for another week off. Tam is trying not to grin.',
        '老谭的女儿今早给公司打电话，又请了一周假。老谭憋着不笑出来。'),
      missed: L('Tam had nowhere new to show his daughter, so they sat in his kitchen. She spent the evening on her phone.',
        '老谭没找到新地方带女儿去，两人就坐在他家厨房里。她一晚上都在看手机。'),
      missedSome: L('Tam showed his daughter {got}, but not {leftOr}. She was quiet for a while, then back on her phone.',
        '老谭带女儿去了{got}，没去成{leftOr}。她安静了一会儿，又拿起了手机。'),
      missedEcho: L('A postcard from Tam\u2019s daughter: "Next time, show me more." Tam has started a list, and you are on it.',
        '老谭女儿寄来明信片：“下回多带我看看。”老谭开始列清单了，你也在上面。')
    }
  };
  // Evening progress while a quest is open. {n}/{t} counts, {left} = places still to visit, {when} = time left.
  var QPROGRESS = {
    some: L('{n} of {t} for {q}. Still to find: {left}. {when}', '{q}：{t}{u}里有了{n}{u}，还差{left}。{when}'),
    one: L('{n} of {t} for {q}. {left} is left. {when}', '{q}：{t}{u}里有了{n}{u}，只差{left}了。{when}'),
    none: L('Nothing yet for {q}: {left}. {when}', '{q}还一{u}都没有：{left}。{when}'),
    last: L('Tomorrow is the day.', '明天就到日子了。'),
    more: L('{k} days to go.', '还有 {k} 天。')
  };
  var NUM = { en: ['None', 'One', 'Two', 'Three', 'Four', 'Five'], zh: ['零', '一', '两', '三', '四', '五'] };
  var PLACE_LOCAL = {
    garden: L('Garden', '社区花园'), cafe: L('Caf\u00e9', '咖啡馆'), beach: L('Beach', '沙滩'), pier: L('Pier', '栈桥'),
    shell_beach: L('Shell Beach', '贝壳滩'), orchard: L('Orchard', '果园'), meadow_bench: L('Meadow Bench', '草坡长椅'),
    oldbridge: L('Old Bridge', '老石桥'), heronpool: L('Heron Pool', '鹭鸶潭'), windmill: L('Windmill', '老风车'),
    hilltop: L('Hilltop', '山顶'), reeds: L('Reed Beds', '芦苇荡'), starfield: L('Star Field', '观星坡')
  };

  // UI helper words (goal line, quest line).
  var UIW = {
    moments: L('Moments found {g} / {t}', '已找到小时刻 {g} / {t}'),
    best: L('best day \u2605 {b}', '单日最高 \u2605 {b}'),
    firstBest: L('first day \u2605 {b} (your record)', '第一天 \u2605 {b}（你的纪录）'),
    newBest: L('a new record \u2605 {b}', '新纪录 \u2605 {b}'),
    onDay: L('day {d}: {x}', '第 {d} 天：{x}'),
    tomorrow: L('tomorrow: {x}', '明天：{x}'),
    chapterX: L('Chapter {n}, {c}', '第 {n} 章 · {c}'),
    by: L('by day {d}', '最晚第 {d} 天'),
    allFound: L('all found \u2713', '全齐了 \u2713'),
    cameFirst: L('day {d} came first', '第 {d} 天先到了'),
    boatOffer: L('Bo\u2019s rowboat: the Outer Isles the morning after', '阿波的划艇：第二天一早去外海小岛')
  };
  var ZONE_OPEN = {
    isles: L('the Outer Isles open', '外海小岛开放'), islands: L('the Outer Isles open', '外海小岛开放'),
    hills: L('the Hills Beyond open', '隧道后山开放'), river: L('River Bend opens', '河湾开放')
  };

  var TITLE = L('Day {d} · {c}', '第 {d} 天 · {c}');

  /* ---------- the whole arc (story rev 2, PA 01:36Z 12-24): five chapters, each with a reveal and a cliffhanger, one ending ----------
     ARC_AM[d] joins the morning of dayIndex d, ARC_PM[d] closes its evening (kept when the evening is trimmed).
     TEASE[d] is the title card's "tomorrow" line for the next day to play: the open question the last evening left.
     Day 12 (index 11) evening tells one of four endings, picked from what the player did (ending(P)). */
  var ARC_AM = {
    0: L('At 2 a.m. your boss texted: "On my desk by nine." You wrote back two words: "I quit."',
      '凌晨两点，周总发来：“明早九点前给我。”你只回了三个字：我辞职。'),
    3: L('Grandma Hale keeps the lighthouse on the isle. Bo says she has the tea poured already.',
      '海奶奶守着岛上的灯塔。阿波说，她的茶已经倒好了。'),
    4: L('Bo says Grandma Hale lit the lamp an hour late last night. She has never been late.',
      '阿波说，海奶奶昨晚的灯晚亮了一个钟头。她从来没晚过。'),
    5: L('From the town you look out to sea: a small light flickers on the farthest isle.',
      '你从镇上往海那边看，最远那座岛上，有一点光一闪一闪。'),
    6: L('Your old boss is on the pier, holding a contract at double pay. "Come back."',
      '周总站在栈桥上，手里是双倍工资的合同：“回来吧。”'),
    9: L('Bo tells you: the rowboat is Grandma Hale\u2019s. Her eyes are going, and she needs someone for the lamp.',
      '阿波说了实话：划艇是海奶奶的。她快看不见了，那盏灯需要一个人接。'),
    11: L('The farthest isle has nothing on it but a rock, and from the rock you can see the whole town.',
      '最远的那座岛上什么都没有，只有一块石头。站上去，整个小镇都看得见。')
  };
  // tt-story-3 (director live 12-24 #7/#8): the isle meeting needs the boat and a real visit; until then Bo keeps the offer open
  var ISLE_WAIT_AM = L('Bo says Grandma Hale, who keeps the lamp on the isle, is waiting for you. Whenever you are ready.', '阿波说，守岛上灯塔的海奶奶在等你，等你想去了再说。');
  var ISLE_WAIT_PM = L('Bo waves from the pier: "The isle isn\u2019t going anywhere. Nor is she."', '阿波在栈桥边招手：“小岛跑不了，岛上的人也会等你。”');
  var ARC_PM = {
    0: [L('Mr. Lu hands you an envelope with the company logo on it. You do not open it.',
      '老陆塞给你一个信封，上面印着公司的标志。你没拆。')],
    1: [L('The envelope is still on the table. You walked past it twice today.',
      '信封还在桌上。今天你从它旁边走过两次。')],
    2: [L('You open it at last: "Resignation incomplete." Your boss never signed. To him you still work there.',
      '你终于拆了信：“离职手续未办完。”周总没签字，在他那儿你还没走。'),
      L('Bo calls from the pier: "Tomorrow I\u2019ll row you out. Someone on the isle wants to meet you."',
        '阿波在栈桥那头喊你：“明天我划你去小岛，岛上有人想见你。”')],
    3: [L('Grandma Hale wanted to meet you. On her isle she spills half the tea: "These eyes aren\u2019t what they were."',
      '上了小岛，想见你的是守灯塔的海奶奶。她倒茶洒了一半，笑笑：“眼睛不中用了。”'),
      L('Rowing back, you point at the farthest isle. Bo shakes his head: "That one is Grandma Hale\u2019s to tell."',
        '回程你指着更远的那座岛问阿波。他摇头：“最远那座，得海奶奶自己告诉你。”')],
    4: [L('Old Tam talks about his daughter. "Big firm in the city. Always busy."',
      '老谭说起女儿：“在城里大公司，忙得很，难得回来。”')],
    5: [L('Tam shows you her work badge. She is at your old firm, doing your old job.',
      '老谭给你看女儿的工牌：她就在你原来的公司，接手的正是你的工作。'),
      L('Mr. Lu brings a note from Tam\u2019s daughter: your old boss is coming to town tomorrow, to find you.',
        '老陆捎来老谭女儿的一张字条：周总明天要来镇上，来找你。')],
    6: [L('You did not sign. He says he will stay in town a few days. "I\u2019ll be back tomorrow."',
      '你没签。周总说要在镇上住几天：“我明天还来。”')],
    7: [L('He watched the sea all afternoon. He has not slept a whole night in years either.',
      '他看了一下午的海。他说自己也好多年没睡过整觉了。')],
    8: [L('He tells you the truth: he did not come for the project. He wanted to see the sea once.',
      '周总说了实话：他不是为项目来的，他也想逃，就想看一眼海。'),
      L('Late at night Bo knocks: "About the boat. There\u2019s something I never told you."',
        '深夜阿波来敲门：“船的事，有件事我一直没说。”')],
    9: [L('Grandma Hale, at the lamp: "You don\u2019t have to light it every night. Come if you want. I won\u2019t mind if you don\u2019t."',
      '海奶奶守着灯说：“不用你天天来点。想来就来，不来，我也不怪你。”')],
    10: [L('Bo says he will row you to the farthest isle tomorrow. "Make up your mind before you step in."',
      '阿波说明天划你去最远那座岛：“想好了再上船。”')]
  };
  var ENDINGS = {
    keeper: { name: L('The lamp keeper', '守灯人'),
      after: L('Ending: The lamp keeper. The town is here every morning.', '结局：守灯人。小镇每天早上都在。'),
      line: L('You stay and light the lamp. Every year your old boss comes once, to look at the sea.',
        '你留下来点灯。周总每年来一次，只为看海。') },
    both: { name: L('Your boss stayed too', '周总也留下了'),
      after: L('Ending: Your boss stayed too. The town is here every morning.', '结局：周总也留下了。小镇每天早上都在。'),
      line: L('Your boss quit too. He opened a shop in town with no time clock.',
        '周总也辞职了，在镇上开了一间没有打卡机的店。') },
    city: { name: L('Back, but changed', '回城，但不一样了'),
      after: L('Ending: Back, but changed. The town is here every morning.', '结局：回城，但不一样了。小镇每天早上都在。'),
      line: L('You go back to work, and take the first train out every weekend. Ada keeps you a loaf.',
        '你回去上班了，每个周末坐早班车回来。阿朵给你留着面包。') },
    nobody: { name: L('Belonging nowhere', '哪儿也不属于'),
      after: L('Ending: Belonging nowhere. The town is here every morning.', '结局：哪儿也不属于。小镇每天早上都在。'),
      line: L('You did not settle beside anyone. Still, every morning you wake up by the sea.',
        '你没有留在谁身边。可每天早上，你都醒在海边。') }
  };
  var ENDING_DAY = 11;
  /* rpg-story skill (PA 02:00Z): point 4, places hide a secret for the curious (one per evening, the first place you savoured
     something at today whose secret is still untold); point 5, residents say a new line after a reveal (the first evening you
     share with them in that chapter); point 6, the day-1 phone: thrown into the sea, or kept in the drawer, changes day 7 and the ending. */
  var LORE = {
    bakery: L('A faded IOU is pinned up in the bakery. Ada has half-covered it with a flour sack.', '面包房墙上贴着一张旧欠条，阿朵用面粉袋挡住了一半。'),
    postoffice: L('One post-office box has no name on it. It is full of resignation letters nobody sent.', '邮局有一格没写名字的信箱，里面全是没寄出去的辞职信。'),
    pier: L('Someone carved a line into the last post of the pier: "Bring nothing."', '栈桥最后一根木桩上，有人刻了一行字：什么都不用带。'),
    cove: L('Under a rock in the cove lies an old work badge, its photo bleached white by the sea.', '小海湾的石头底下压着一张旧工牌，照片已经被海水泡白了。'),
    library: L('On Grandma Hale\u2019s library cards, every signature after hers is in Bo\u2019s hand.', '图书馆的借书卡上，海奶奶的名字后面，全是阿波替她签的。'),
    lighthouse_isle: L('Names are carved into the lighthouse door frame. The last is Grandma Hale\u2019s; one space is left.', '灯塔门框上刻着一排名字，最后一个是海奶奶，后面还空着一格。'),
    tunnel: L('Chalk on the tunnel wall: "Day 100. Still not going back."', '隧道墙上有人用粉笔写着：第一百天，还没回去。'),
    bathhouse: L('In a bathhouse locker sits a pair of city shoes nobody has claimed.', '老澡堂的柜子里，有一双没人认领的皮鞋，鞋底还是城里的灰。')
  };
  var LORE_N = L('Town secrets {n} / {t}', '小镇的秘密 {n} / {t}');
  var AFTER = {
    postman: { 2: L('Mr. Lu: "That letter felt wrong when I carried it. Company letters never pick a good day."', '老陆说：“那封信，我送的时候就觉得不对劲。公司的信，从来不挑好日子。”'),
      4: L('Mr. Lu: "Your old boss asked me where you live. I told him the town isn\u2019t mine to hand out."', '老陆说：“周总问我你住哪儿。我说镇上的人，不归我管。”'),
      5: L('Mr. Lu: "All these years I\u2019ve read Grandma Hale her letters. I thought you knew."', '老陆说：“这些年，海奶奶的信都是我念给她听的。我以为你知道。”') },
    ferry: { 3: L('Bo: "Her lamp was late, so I rowed over. She says it\u2019s nothing."', '阿波说：“她的灯晚了，我划过去看了一眼。她说没事。”'),
      4: L('Bo, watching your old boss on the pier: "He looks at the sea the way you did when you came."', '阿波看着栈桥上的周总：“他看海的样子，跟你刚来时一样。”'),
      5: L('Bo: "I kept the boat from you. Sorry. I wanted you to choose for yourself."', '阿波说：“船的事瞒着你，对不住。我是真想让你自己选。”') },
    keeper: { 3: L('Grandma Hale: "Someone was looking out at my isle. That was you. I can\u2019t see, but I know."', '海奶奶说：“有人往我岛上看？是你吧。我看不清，可我知道。”'),
      4: L('Grandma Hale: "That boss of yours sat on the dock for hours today, watching my lamp."', '海奶奶说：“你那个老板，今天在码头坐了好久，一直看我的灯。”'),
      5: L('Grandma Hale: "Don\u2019t say yes to the lamp because you feel sorry for me."', '海奶奶说：“灯的事，别因为可怜我才答应。”') },
    baker: { 4: L('Ada: "Your old boss bought a loaf. He ate it without once looking at his phone."', '阿朵说：“周总来买过面包，吃的时候一眼都没看手机。”') }
  };
  // the day-1 choice, remembered: thrown off the pier (P.phone.gone, no drawer) or kept in the drawer (P.phone.drawer)
  function keptPhone(P) { return !!(P && P.phone && P.phone.drawer); }
  var BOSS_KEPT = L('"Your phone was still on," he says. "That is how I found you."',
    '“你的手机一直开着，”他说，“我就是这么找到你的。”');
  var BOSS_THROWN = L('"Your phone went dead on day one," he says. "I asked the whole coast to find you."',
    '“你的手机第一天就没信号了，”他说，“我问遍了整条海岸才找到你。”');
  function MOM() { try { return typeof LongWayMoments !== 'undefined' ? LongWayMoments : null; } catch (_) { return null; } }
  function placeOf(id) { var M = MOM(), m = M && M.byId ? M.byId(id) : null; return m && m.place; }
  /* tt-story-3 (director live #27-31): the told secrets persist in P.loreTold {place: dayIndex told}, written once per evening by
     arcMark (the UI calls it at the end of the day). Tonight's secret: the one already marked for tonight, else the first untold
     place savoured today, else the first untold place savoured on an earlier day. The isle secret needs the boat (or the isles). */
  function zoneOfId(id) { var M = MOM(); return M && M.zoneOf ? M.zoneOf(id) : null; }
  var LEGACY_D = null;
  function loreTold(P) { return P && P.loreTold && typeof P.loreTold === 'object' ? P.loreTold : LEGACY_D != null ? legacyTold(P, LEGACY_D) : {}; }
  function loreOk(P, pl) { return !!LORE[pl]; } // a savour on the isle is the visit (Bo's boat or Grandma Hale's ride)
  // review 3: a save from before tt-story-3 has no P.loreTold; rebuild what the old rule showed (one per evening, first place not
  // savoured on an earlier day), so its count does not restart and its secrets are not told twice
  function legacyTold(P, d) {
    var told = {}, seen = {};
    arr(P && P.journal).slice().sort(function (a, b) { return (a && a.day) - (b && b.day); }).forEach(function (j) {
      if (!j || !(j.day < d)) return; var hit = null;
      arr(j.caught).forEach(function (id) { var pl = placeOf(id); if (!hit && pl && LORE[pl] && !seen[pl] && told[pl] == null) hit = pl; });
      if (hit) told[hit] = j.day;
      arr(j.caught).forEach(function (id) { var pl = placeOf(id); if (pl && LORE[pl]) seen[pl] = 1; });
    });
    return told;
  }
  function lorePick(d, P, sum) {
    LEGACY_D = d; var told = loreTold(P), hit = null;
    Object.keys(told).forEach(function (k) { if (!hit && told[k] === d && LORE[k]) hit = k; });
    if (hit || !sum) return hit;
    var tryId = function (id) { var pl = placeOf(id); if (!hit && pl && told[pl] == null && loreOk(P, pl)) hit = pl; };
    arr(sum.savoured).forEach(tryId);
    if (!hit) arr(P && P.journal).forEach(function (j) { if (j && j.day < d) arr(j.caught).forEach(tryId); });
    return hit;
  }
  function loreLine(d, P, sum) {
    if (!sum) return null;
    var hit = lorePick(d, P, sum);
    if (!hit) return null;
    LEGACY_D = d; var told = loreTold(P), n = 1;
    Object.keys(told).forEach(function (k) { if (k !== hit && LORE[k] && told[k] <= d) n++; });
    var t = Object.keys(LORE).length, c = sub(LORE_N, 'n', { en: String(n), zh: String(n) });
    c = sub(c, 't', { en: String(t), zh: String(t) });
    // the count rides inside the sentence, before its full stop, so it is never a tap of its own
    return { en: LORE[hit].en.replace(/\.(["\u201d\u2019]?)$/, '$1') + ' (' + c.en + ').', zh: LORE[hit].zh.replace(/。([”」]?)$/, '$1') + '（' + c.zh + '）。' };
  }
  // the isle meeting (director live #7/#8): told on the first evening from day 4 on that you savoured something on the isles
  function isleDay(sum) { return arr(sum && sum.savoured).some(function (id) { return zoneOfId(id) === 'islands'; }); }
  function isleMetDay(P, d) {
    if (P && P.isleMet != null) return P.isleMet;
    if (P && !(P.loreTold && typeof P.loreTold === 'object') && arr(P.journal).some(function (j) { return j && j.day === 3 && (d == null || d > 3); })) return 3;
    var m = null; arr(P && P.journal).forEach(function (j) { if (m == null && j && j.day >= 3 && arr(j.caught).some(function (id) { return zoneOfId(id) === 'islands'; })) m = j.day; });
    return m;
  }
  function isleMeet(d, P, sum) {
    if (d < 3 || d >= ENDING_DAY) return false;
    var m = isleMetDay(P, d);
    return m != null ? m === d : isleDay(sum);
  }
  function arcMark(d, P, sum) {
    if (!P || !sum) return;
    d = nn(d);
    var hit = lorePick(d, P, sum);
    var legacy = !(P.loreTold && typeof P.loreTold === 'object');
    if (P.isleMet == null && (isleMeet(d, P, sum) || legacy && isleMetDay(P, d) != null)) P.isleMet = isleMeet(d, P, sum) ? d : isleMetDay(P, d);
    if (legacy) P.loreTold = legacyTold(P, d);
    if (hit && P.loreTold[hit] == null) P.loreTold[hit] = d;
  }
  function afterLine(d, P, sum) {
    if (!sum) return null;
    var ch = chapter(d).n, inv = sum.invite || {}, met = arr(sum.met).filter(function (id) { return PEOPLE[id]; });
    var who = inv.done && AFTER[inv.person] ? inv.person : met.filter(function (id) { return AFTER[id]; })[0];
    if (!who || !AFTER[who] || !AFTER[who][ch]) return null;
    // only the first evening shared with them in this chapter
    var first = true;
    arr(P && P.journal).forEach(function (j) { if (j && j.day < d && chapter(j.day).n === ch && (j.invite === who || arr(j.met).indexOf(who) >= 0)) first = false; });
    return first ? AFTER[who][ch] : null;
  }
  // Day 11 morning (index 10): how the player sees the ending coming, a plain rule and the way they are leaning now
  var ENDING_RULE = L('Bo: "Two days left. Who you spent your days with will decide where you end up."',
    '阿波说：“还剩两天。你这些天跟谁一起过，会决定你最后留在哪儿。”');
  var LEAN = {
    keeper: L('Grandma Hale has left the lighthouse key where you can find it.', '海奶奶把灯塔的钥匙，放在了你找得到的地方。'),
    both: L('Your old boss asks the whole town about renting a shopfront.', '周总在镇上到处打听，哪儿有铺面出租。'),
    city: L('A train timetable has turned up in your coat pocket.', '你外套口袋里，不知什么时候多了一张火车时刻表。'),
    nobody: L('This morning you woke by the sea again, and nobody was waiting. That felt fine.', '今早又醒在海边，没人在等你，你觉得挺好。')
  };
  var EPILOGUE = L('That is your ending. The days go on; the town is here every morning.',
    '这就是你的结局。日子还会继续，小镇每天早上都在。');
  var TEASE = {
    1: L('Next: what is in the envelope?', '待续：信封里写了什么？'),
    2: L('Next: what is in the envelope?', '待续：信封里写了什么？'),
    3: L('Next: who on the isle wants to meet you?', '待续：岛上是谁想见你？'),
    4: L('Next: what is on the farthest isle?', '待续：最远那座岛上有什么？'),
    5: L('Next: who is Old Tam\u2019s daughter?', '待续：老谭的女儿，和你有什么关系？'),
    6: L('Next: your old boss is coming.', '待续：周总要来了。'),
    7: L('Next: why did your boss really come?', '待续：周总到底为什么来？'),
    8: L('Next: why did your boss really come?', '待续：周总到底为什么来？'),
    9: L('Next: what Bo never told you about the boat.', '待续：阿波没说的那件船的事。'),
    10: L('Next: the lamp. Will you take it?', '待续：那盏灯，你接不接？'),
    11: L('Next: the farthest isle, and your ending.', '待续：最远的岛，和你的结局。')
  };
  // ending(P), checked in this order, all about who you spent your days with (an evening shared with a resident = a day with them):
  // 2+ days with Grandma Hale -> keeper; else the day-1 phone kept in the drawer -> city; else 6+ days with anyone -> both; else under 3 -> city; else nobody
  function ending(P) {
    P = P || {};
    var keep = sharedDays(P, 'keeper'), all = 0;
    Object.keys(PEOPLE).forEach(function (id) { all += sharedDays(P, id); });
    if (keep >= 2) return 'keeper';
    if (keptPhone(P)) return 'city';
    if (all >= 6) return 'both';
    if (all < 3) return 'city';
    return 'nobody';
  }
  function arcEvening(d, P, sum) {
    if (d === ENDING_DAY) { var e = ENDINGS[ending(P)]; return [e.line, EPILOGUE]; }
    var meet = isleMeet(d, P, sum);
    if (d === 3) return meet ? arr(ARC_PM[3]) : [ISLE_WAIT_PM];
    return meet ? arr(ARC_PM[3]).concat(arr(ARC_PM[d])) : arr(ARC_PM[d]);
  }
  function tease(P) {
    if (!P || P.dayIndex == null) return null;
    var d = nn(P.dayIndex);
    if (d > ENDING_DAY) return ENDINGS[ending(P)].after;
    if (d === 4 && isleMetDay(P, d) == null) return TEASE[3];
    return TEASE[d] || null;
  }

  function nn(x) { x = +x; return isFinite(x) && x > 0 ? Math.floor(x) : 0; }
  function arr(x) { return Array.isArray(x) ? x : []; }
  function pick(list, i) { return list[((i % list.length) + list.length) % list.length]; }
  function sub(line, key, val) {
    return { en: line.en.split('{' + key + '}').join(val.en), zh: line.zh.split('{' + key + '}').join(val.zh) };
  }

  /* ---------- quest helpers ---------- */
  var MAPC = null;
  function mapc() {
    if (!MAPC) {
      try { var M = G().LongWayMap; MAPC = M && M.create ? M.create() : null; } catch (_) { MAPC = null; }
    }
    return MAPC;
  }
  function placeName(id) {
    var mc = mapc(), p = mc && mc.places && mc.places[id];
    if (p && p.name && p.name.en) return { en: p.name.en, zh: p.name.zh || p.name.en };
    return PLACE_LOCAL[id] || { en: String(id), zh: String(id) };
  }
  function G() { return typeof window !== 'undefined' ? window : globalThis; }
  function num(x, alt) { return typeof x === 'number' && isFinite(x) ? x : alt; }
  function normQuest(q, id) {
    if (!q) return null;
    var dI = q.dayIndex, days = q.days;
    var from = num(q.from, num(q.start, num(q.dayFrom, Array.isArray(dI) ? dI[0] : dI && typeof dI === 'object' ? dI.from : Array.isArray(days) ? days[0] : undefined)));
    var due = num(q.due, num(q.to, num(q.end, num(q.dayTo, Array.isArray(dI) ? dI[dI.length - 1] : dI && typeof dI === 'object' ? dI.to : Array.isArray(days) ? days[days.length - 1] : undefined))));
    var places = arr(q.places).map(function (p) { return typeof p === 'string' ? p : p && (p.id || p.place); }).filter(Boolean);
    id = q.id || id;
    if (!id || from == null || due == null) return null;
    return { id: id, person: q.person, from: from, due: due, places: places };
  }
  function questDefs() {
    var W = G().LongWayWorld, src = W && W.quests, out = [];
    if (Array.isArray(src)) src.forEach(function (q) { var n = normQuest(q); if (n) out.push(n); });
    else if (src && typeof src === 'object') Object.keys(src).forEach(function (k) { var n = normQuest(src[k], k); if (n) out.push(n); });
    if (!out.length) out = QUESTS_LOCAL.map(function (q) { return normQuest(q); });
    // a definition without text, or text without a definition, is skipped
    return out.filter(function (q) { return QTEXT[q.id] && q.places.length; });
  }
  function questDef(id) { var d = questDefs(); for (var i = 0; i < d.length; i++) if (d[i].id === id) return d[i]; return null; }
  function withThe(p) { return /^(the |a |an )/i.test(p.en) ? p : { en: 'the ' + p.en, zh: p.zh }; }
  function list(parts, or) { // [{en,zh}] -> "a, b and c" (or: "a, b or c") / "a、b和c"
    if (!parts.length) return { en: '', zh: '' };
    var en = parts.map(function (p) { return p.en; }), zh = parts.map(function (p) { return p.zh; });
    var last = parts.length - 1;
    return { en: last ? en.slice(0, last).join(', ') + (or ? ' or ' : ' and ') + en[last] : en[0], zh: last ? zh.slice(0, last).join('、') + '和' + zh[last] : zh[0] };
  }
  // the long form ("lavender from the Garden") for asks and payoffs; the short form for what is left
  function itemLong(qid, pid) {
    var it = (ITEMS[qid] || {})[pid], pl = withThe(placeName(pid));
    if (qid === 'tam_quiet') return pl;
    return it ? { en: it.en + ' from ' + pl.en, zh: it.zhFrom || pl.zh + '的' + it.zh } : { en: 'something from ' + pl.en, zh: pl.zh + '的一样东西' };
  }
  function itemShort(qid, pid) {
    var it = (ITEMS[qid] || {})[pid], pl = withThe(placeName(pid));
    if (qid === 'tam_quiet') return pl;
    return it ? { en: it.en, zh: it.zh } : { en: 'something from ' + pl.en, zh: pl.zh + '的一样东西' };
  }
  function fill(line, vals) {
    var out = { en: line.en, zh: line.zh };
    Object.keys(vals).forEach(function (k) { out = sub(out, k, vals[k]); });
    return out;
  }
  function str(x) { return { en: String(x), zh: String(x) }; }
  function capFirst(l) { return { en: l.en.charAt(0).toUpperCase() + l.en.slice(1), zh: l.zh }; }
  function questVals(def, got) {
    got = arr(got);
    var left = def.places.filter(function (p) { return got.indexOf(p) < 0; });
    return {
      d: str(def.due + 1),
      items: list(def.places.map(function (p) { return itemLong(def.id, p); })),
      done: list(def.places.map(function (p) { return itemShort(def.id, p); })),
      left: list(left.map(function (p) { return itemShort(def.id, p); })),
      leftPlaces: list(left.map(function (p) { return withThe(placeName(p)); })),
      first: withThe(placeName(def.places[0])), last: withThe(placeName(def.places[def.places.length - 1])),
      n: left.length, t: def.places.length
    };
  }
  function questAsk(def) {
    var T = QTEXT[def.id], v = questVals(def, []);
    return [fill(T.ask, { d: v.d }), fill(T.need, { items: v.items })];
  }
  function questProgress(def, got, d) {
    var T = QTEXT[def.id], v = questVals(def, got), have = v.t - v.n, k = def.due - d;
    var when = k <= 1 ? QPROGRESS.last : fill(QPROGRESS.more, { k: str(k) });
    var tpl = have === 0 ? QPROGRESS.none : v.n === 1 ? QPROGRESS.one : QPROGRESS.some;
    var left = have === 0 ? v.leftPlaces : v.n === 1 ? capFirst(v.leftPlaces) : v.leftPlaces;
    return fill(tpl, { q: T.short, u: T.unit, n: { en: NUM.en[have] || String(have), zh: NUM.zh[have] || String(have) },
      t: { en: (NUM.en[v.t] || String(v.t)).toLowerCase(), zh: NUM.zh[v.t] || String(v.t) }, left: left, when: when });
  }
  // Morning quest lines for the day about to start.
  // Was the want told before this morning? stroll.js endDay marks P.quests[id].told on every day of the want's window
  // (the morning ask, or the first evening's ask for a day-1 want, is on that day's card). Older saves have no mark:
  // a want that starts after day 1 was always asked on its first morning; a finished want had its "done" evening.
  function questTold(def, st, d) {
    return !!st.told || st.state === 'done' || (def.from > 0 && d > def.from);
  }
  function questMorning(P) {
    var d = nn(P.dayIndex), Q = (P.quests && typeof P.quests === 'object') ? P.quests : {}, out = [];
    questDefs().forEach(function (def) {
      var st = Q[def.id] || {}, state = st.state || 'open', T = QTEXT[def.id];
      if (state === 'open' && d > def.due) state = 'missed'; // unresolved past its day reads as missed
      // never echo a want whose ask the player did not see: the ask comes once instead (below), and after its day, nothing
      if (!questTold(def, st, d)) return;
      if (d === def.due + 1 && state === 'done') out.push(T.doneEcho);
      else if (d === def.due + 1 && state === 'missed') out.push(T.missedEcho);
      else if (d === def.due && d > def.from && state === 'open') out.push(fill(T.dueOpen, { left: questVals(def, st.got).left }));
      else if (d === def.due && d > def.from && state === 'done') out.push(fill(T.dueDone, { last: questVals(def, st.got).last }));
      else if (d > def.from && d < def.due && state === 'done') out.push(T.waiting);
    });
    questDefs().forEach(function (def) {
      var st = Q[def.id] || {}, state = st.state || 'open';
      if (state !== 'open' || d < def.from || d > def.due) return;
      // a want that starts on day 1 is asked that evening instead (questEvening), so the first morning card stays short
      if (d === def.from) { if (!(def.from === 0 && QTEXT[def.id].needEve)) out = out.concat(questAsk(def)); }
      else if (!questTold(def, st, d)) out = out.concat(questAsk(def)); // its ask was never shown: tell it now, once
    });
    return out;
  }
  // Evening quest lines from sum.quest.
  function questEvening(sum) {
    var q = sum.quest, d = nn(sum.dayIndex != null ? sum.dayIndex : sum.day);
    if (!q || !q.id || !QTEXT[q.id]) return [];
    var def = questDef(q.id) || normQuest(q);
    if (!def || !def.places.length) return [];
    var T = QTEXT[def.id], v = questVals(def, q.got), out = [];
    var missed = q.justMissed || q.state === 'missed' || (q.state !== 'done' && !q.justDone && d >= def.due);
    if (missed) {
      if (q.justMissed || d === def.due) {
        var gotHere = def.places.filter(function (p) { return arr(q.got).indexOf(p) >= 0; });
        out.push(gotHere.length && T.missedSome
          ? fill(T.missedSome, { left: v.left, leftOr: list(def.places.filter(function (p) { return arr(q.got).indexOf(p) < 0; }).map(function (p) { return itemShort(def.id, p); }), true), got: list(gotHere.map(function (p) { return withThe(placeName(p)); })) })
          : T.missed);
      }
      return out;
    }
    if (q.justDone) out.push(fill(T.done, { items: v.done }));
    if (q.state === 'done' && d === def.due) out.push(fill(T.held, { first: v.first, last: v.last }));
    if (q.state !== 'done' && !q.justDone && d === def.from && def.from === 0 && T.needEve) {
      // the first evening ends on the want itself, in her voice (what is still needed, with places and the deadline)
      var leftIds = def.places.filter(function (p) { return arr(q.got).indexOf(p) < 0; });
      out.push(fill(T.ask, { d: v.d }), fill(T.needEve, { items: list(leftIds.map(function (p) { return itemLong(def.id, p); })) }));
    } else if (q.state !== 'done' && !q.justDone && d >= def.from && d < def.due) out.push(questProgress(def, q.got, d));
    return out;
  }

  function chapter(dayIndex) {
    var d = nn(dayIndex), n = 0;
    for (var i = 0; i < CHAPTERS.length; i++) if (d >= CHAPTERS[i].from) n = i;
    return { n: n + 1, name: CHAPTERS[n].name };
  }
  function dayLine(list, more, d) { return d < list.length ? list[d] : pick(more, d - list.length); }

  function outcome(sum) {
    sum = sum || {};
    var sav = arr(sum.savoured).length;
    if (sav >= 5 || sum.postcard) return 'lots';
    if (sum.lanternHome) return 'lantern';
    if (!sav) return 'quiet';
    if (sum.late) return 'late';
    if (sum.homeShort) return 'short';
    return 'day';
  }

  // How many evenings (up to and including `day`) told one of a resident's lines: the same rule the
  // evening uses (the kept invitation's person, else the first resident met).
  function teller(j) {
    if (j.invite && PEOPLE[j.invite]) return j.invite;
    var m = arr(j.met).filter(function (id) { return PEOPLE[id]; });
    return m[0] || null;
  }
  function sharedDays(P, pid, day) {
    var n = 0;
    arr(P && P.journal).forEach(function (j) {
      if (!j || (day != null && j.day > day)) return;
      if (teller(j) === pid) n++;
    });
    return n;
  }

  function hasBoat(P) {
    return arr(P.gear).indexOf('boat') >= 0 || arr(P.zones).indexOf('islands') >= 0 || arr(P.zones).indexOf('isles') >= 0;
  }

  function morning(P) {
    P = P || {};
    var d = nn(P.dayIndex), lines = [d === 3 && hasBoat(P) ? MORNING_BOAT : d === 1 && P.phone && P.phone.gone && !P.phone.drawer ? MORNING_NOPHONE : dayLine(MORNING, MORNING_MORE, d)];
    var j = arr(P.journal), y = j.length ? j[j.length - 1] : null;
    if (y && y.day === d - 1) {
      var c = arr(y.caught).length, key = !c ? 'quiet' : c >= 5 ? 'full' : !y.lanternHome ? 'nolantern' : null;
      if (key) lines.push(pick(ECHO[key], d));
    }
    lines = lines.concat(questMorning(P));
    return { chapter: chapter(d), lines: lines };
  }

  function evening(sum, P) {
    sum = sum || {};
    var d = nn(sum.dayIndex != null ? sum.dayIndex : sum.day), lines = [dayLine(EVENING, EVENING_MORE, d)];
    arr(sum.opened).forEach(function (z) { if (OPENED[z] && lines.indexOf(OPENED[z]) < 0) lines.push(OPENED[z]); });
    var react = pick(REACT[outcome(sum)], d);
    lines.push(react);
    var inv = sum.invite || {}, met = arr(sum.met).filter(function (id) { return PEOPLE[id]; });
    var who = inv.done && PEOPLE[inv.person] ? inv.person : met[0];
    if (who) {
      var k = Math.max(1, sharedDays(P, who, d));
      lines.push(PEOPLE[who][(k - 1) % PEOPLE[who].length]);
    }
    // the line follows what the player actually said to the invitation; a "yes" that was missed is always told,
    // even when someone else was met (the met resident's line no longer hides it)
    if (inv.person && !inv.done && NAMES[inv.person] && (!who || (inv.answer === 'yes' && who !== inv.person))) {
      var pool = inv.answer === 'yes' ? MISSED : inv.answer === 'no' ? SKIPPED : UNANSWERED;
      lines.push(sub(pick(pool, d), 'p', NAMES[inv.person]));
    }
    var ql = questEvening(sum);
    // a long evening (an opening and a quest payoff) drops the how-the-day-went line
    if (lines.length + ql.length > 5) lines.splice(lines.indexOf(react), 1);
    if (lines.length + ql.length > 5) lines.shift();
    lines = lines.concat(ql);
    if (lines.length > 5) lines = lines.slice(lines.length - 5);
    // the arc's reveal and cliffhanger always close the evening; the how-the-day-went and resident lines make room first
    return { chapter: chapter(d), lines: lines };
  }

  /* ---------- UI helpers (pure) ---------- */
  // questLine(q) -> {en, zh} | null   q = sum.quest or view(S,P).quest
  function questLine(q) {
    if (!q || !q.id || !QTEXT[q.id]) return null;
    var def = questDef(q.id), places = arr(q.places).map(function (p) { return typeof p === 'string' ? p : p && (p.id || p.place); }).filter(Boolean);
    if (!places.length && def) places = def.places;
    if (!places.length) return null;
    var due = def ? def.due : nn(q.due), got = arr(q.got), dd = str(due + 1);
    var parts = places.map(function (p) {
      var n = placeName(p), tick = got.indexOf(p) >= 0 || q.state === 'done' ? ' \u2713' : '';
      return { en: n.en + tick, zh: n.zh + tick };
    });
    parts.push(q.state === 'done' ? UIW.allFound : q.state === 'missed' ? fill(UIW.cameFirst, { d: dd }) : fill(UIW.by, { d: dd }));
    var T = QTEXT[q.id].title;
    return { en: T.en + ': ' + parts.map(function (p) { return p.en; }).join(' \u00b7 '),
      zh: T.zh + '\uff1a' + parts.map(function (p) { return p.zh; }).join(' \u00b7 ') };
  }
  function zoneOpen(z) {
    if (ZONE_OPEN[z]) return ZONE_OPEN[z];
    var zs = mapc(), hit = null;
    arr(zs && zs.zones).forEach(function (x) { if (x.id === z) hit = x; });
    return hit ? { en: hit.name.en + ' opens', zh: hit.name.zh + '开放' } : null;
  }
  // goal(sum, P) -> {en, zh}   e.g. "Moments found 6 / 106 · best day ★ 360 · day 4: the Outer Isles open"
  function goal(sum, P) {
    sum = sum || {}; P = P || {};
    var parts = [], d = sum.dayIndex != null ? nn(sum.dayIndex) : Math.max(0, nn(P.dayIndex) - 1);
    var j = sum.journal && typeof sum.journal === 'object' ? sum.journal : null;
    if (j && j.total) parts.push(fill(UIW.moments, { g: str(nn(j.got)), t: str(nn(j.total)) }));
    var pts = nn(sum.points), best = sum.best != null ? nn(sum.best) : null;
    if (best != null) {
      // today's own score is the record: the first day says so, a later day says it is a new record
      if (pts > best && d === 0) parts.push(fill(UIW.firstBest, { b: str(pts) }));
      else if (pts > best) parts.push(fill(UIW.newBest, { b: str(pts) }));
      else if (best > 0) parts.push(fill(UIW.best, { b: str(best) }));
    }
    var tomorrow = d + 2; // 1-based number of the next day
    var no = sum.nextOpen, x = no && no.zone ? zoneOpen(no.zone) : null, on = no ? nn(no.day) : 0;
    // the isles come with Bo's offer (via: 'ferry'): name the offer and its day, not an opening that may not happen
    if (x && no.via && nn(no.inviteDay)) { x = UIW.boatOffer; on = nn(no.inviteDay); }
    if (x && on) {
      parts.push(on === tomorrow ? fill(UIW.tomorrow, { x: x }) : fill(UIW.onDay, { d: str(on), x: x }));
    } else {
      for (var i = 0; i < CHAPTERS.length; i++) {
        if (CHAPTERS[i].from >= d + 1) {
          var cx = fill(UIW.chapterX, { n: str(i + 1), c: CHAPTERS[i].name });
          parts.push(CHAPTERS[i].from + 1 === tomorrow ? fill(UIW.tomorrow, { x: cx }) : fill(UIW.onDay, { d: str(CHAPTERS[i].from + 1), x: cx }));
          break;
        }
      }
    }
    return { en: parts.map(function (p) { return p.en; }).join(' \u00b7 '), zh: parts.map(function (p) { return p.zh; }).join(' \u00b7 ') };
  }
  // residentProgress(P) -> [{id, name:{en,zh}, told, total}]   backstory lines told so far, per resident
  function residentProgress(P) {
    return Object.keys(PEOPLE).map(function (id) {
      var total = PEOPLE[id].length;
      return { id: id, name: { en: NAMES[id].en, zh: NAMES[id].zh }, told: Math.min(total, sharedDays(P, id)), total: total };
    });
  }

  function title(P) {
    if (!P || P.dayIndex == null) return null;
    var d = nn(P.dayIndex), c = chapter(d);
    return sub(sub(TITLE, 'd', { en: String(d + 1), zh: String(d + 1) }), 'c', c.name);
  }

  function all() {
    var out = [];
    var add = function (x) { out.push(x); };
    CHAPTERS.forEach(function (c) { add(c.name); });
    MORNING.concat([MORNING_BOAT, MORNING_NOPHONE, ISLE_WAIT_AM, ISLE_WAIT_PM], MORNING_MORE, EVENING, EVENING_MORE, SKIPPED, MISSED, UNANSWERED, [TITLE]).forEach(add);
    Object.keys(ARC_AM).forEach(function (k) { add(ARC_AM[k]); });
    Object.keys(ARC_PM).forEach(function (k) { ARC_PM[k].forEach(add); });
    Object.keys(ENDINGS).forEach(function (k) { add(ENDINGS[k].name); add(ENDINGS[k].line); });
    var seenT = {};
    Object.keys(TEASE).forEach(function (k) { if (!seenT[TEASE[k].en]) { seenT[TEASE[k].en] = 1; add(TEASE[k]); } });
    Object.keys(ENDINGS).forEach(function (k) { add(ENDINGS[k].after); });
    add(EPILOGUE); add(ENDING_RULE); add(BOSS_KEPT); add(BOSS_THROWN);
    Object.keys(LORE).forEach(function (k) { add(LORE[k]); });
    Object.keys(AFTER).forEach(function (k) { Object.keys(AFTER[k]).forEach(function (c) { add(AFTER[k][c]); }); }); Object.keys(LEAN).forEach(function (k) { add(LEAN[k]); });
    Object.keys(ECHO).forEach(function (k) { ECHO[k].forEach(add); });
    Object.keys(REACT).forEach(function (k) { REACT[k].forEach(add); });
    Object.keys(PEOPLE).forEach(function (k) { PEOPLE[k].forEach(add); });
    Object.keys(OPENED).forEach(function (k) { if (k !== 'islands') add(OPENED[k]); });
    Object.keys(NAMES).forEach(function (k) { add(NAMES[k]); });
    Object.keys(QTEXT).forEach(function (k) { Object.keys(QTEXT[k]).forEach(function (f) { if (f !== 'unit') add(QTEXT[k][f]); }); });
    Object.keys(QPROGRESS).forEach(function (k) { add(QPROGRESS[k]); });
    Object.keys(UIW).forEach(function (k) { add(UIW[k]); });
    Object.keys(ZONE_OPEN).forEach(function (k) { if (k !== 'islands') add(ZONE_OPEN[k]); });
    Object.keys(ITEMS).forEach(function (k) { Object.keys(ITEMS[k]).forEach(function (p) { add(L(ITEMS[k][p].en, ITEMS[k][p].zh)); }); });
    return out;
  }

  return { chapter: chapter, morning: morning, evening: evening, title: title, outcome: outcome, all: all, tease: tease, ending: ending, ENDING_DAY: ENDING_DAY, arcLines: function (d, P, sum) { d = nn(d); var am = d === 3 && !hasBoat(P || {}) ? [ISLE_WAIT_AM] : ARC_AM[d] ? [ARC_AM[d]] : []; if (d === 6) am = am.concat([keptPhone(P) ? BOSS_KEPT : BOSS_THROWN]); if (d === ENDING_DAY - 1) am = am.concat([ENDING_RULE, LEAN[ending(P)]]);
      var pm = arcEvening(d, P, sum), extra = [afterLine(d, P, sum), loreLine(d, P, sum)].filter(Boolean); return { am: am, pm: pm.concat(extra) }; },
    keptPhone: keptPhone, LORE_PLACES: Object.keys(LORE), arcMark: arcMark,
    questTitle: function (q) { var x = q && QTEXT[q.id]; return x && x.title ? { en: x.title.en, zh: x.title.zh } : null; }, // tt-4: evening countdown
    questLine: questLine, goal: goal, residentProgress: residentProgress,
    quests: function () { return questDefs().map(function (q) { return { id: q.id, person: q.person, from: q.from, due: q.due, places: q.places.slice() }; }); },
    PEOPLE_IDS: Object.keys(PEOPLE) };
})();
(typeof window !== 'undefined' ? window : globalThis).LongWayStory = LongWayStoryApi;
