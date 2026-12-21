/* Follow Your Nose (跟着鼻子走): the story. A light arc for someone who has just left the grind.
   Pure functions over the engine's progress (P) and the endDay summary. No DOM, no storage.
   Plain script; also loads in node through vm.runInContext.
   Every line is {en, zh}, one or two sentences. Lines never scold: missing things is part of a free day.
     LongWayStory.chapter(dayIndex)      -> {n, name}
     LongWayStory.morning(P)             -> {chapter, lines:[line]}   for the day about to start (P.dayIndex)
     LongWayStory.evening(sum, P)        -> {chapter, lines:[line]}   after endDay (P already advanced)
     LongWayStory.title(P)               -> line | null               the title card's "so far" line
     LongWayStory.outcome(sum)           -> 'lots'|'lantern'|'short'|'late'|'quiet'|'day'
     LongWayStory.all()                  -> every line (tests) */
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
    L('From the pier the Outer Isles look close enough to touch. Bo says they are not going anywhere.',
      '站在栈桥上，外海小岛近得像伸手就能摸到。阿波说，它们又不会跑。'),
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
      L('Grandma Hale retired from the lighthouse years ago and kept lighting it anyway. No ship needs it. She likes it lit.',
        '海奶奶好多年前就退休了，可灯塔她照点不误。早没船需要了，她就是喜欢它亮着。'),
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
  var TITLE = L('Day {d} · {c}', '第 {d} 天 · {c}');

  function nn(x) { x = +x; return isFinite(x) && x > 0 ? Math.floor(x) : 0; }
  function arr(x) { return Array.isArray(x) ? x : []; }
  function pick(list, i) { return list[((i % list.length) + list.length) % list.length]; }
  function sub(line, key, val) {
    return { en: line.en.split('{' + key + '}').join(val.en), zh: line.zh.split('{' + key + '}').join(val.zh) };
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

  // How many journal days (up to and including `day`) a resident shared with you.
  function sharedDays(P, pid, day) {
    var n = 0;
    arr(P && P.journal).forEach(function (j) {
      if (!j || j.day > day) return;
      if (arr(j.met).indexOf(pid) >= 0 || j.invite === pid) n++;
    });
    return n;
  }

  function hasBoat(P) {
    return arr(P.gear).indexOf('boat') >= 0 || arr(P.zones).indexOf('islands') >= 0 || arr(P.zones).indexOf('isles') >= 0;
  }

  function morning(P) {
    P = P || {};
    var d = nn(P.dayIndex), lines = [d === 3 && hasBoat(P) ? MORNING_BOAT : dayLine(MORNING, MORNING_MORE, d)];
    var j = arr(P.journal), y = j.length ? j[j.length - 1] : null;
    if (y && y.day === d - 1) {
      var c = arr(y.caught).length, key = !c ? 'quiet' : c >= 5 ? 'full' : !y.lanternHome ? 'nolantern' : null;
      if (key) lines.push(pick(ECHO[key], d));
    }
    return { chapter: chapter(d), lines: lines };
  }

  function evening(sum, P) {
    sum = sum || {};
    var d = nn(sum.dayIndex != null ? sum.dayIndex : sum.day), lines = [dayLine(EVENING, EVENING_MORE, d)];
    arr(sum.opened).forEach(function (z) { if (OPENED[z] && lines.indexOf(OPENED[z]) < 0) lines.push(OPENED[z]); });
    lines.push(pick(REACT[outcome(sum)], d));
    var inv = sum.invite || {}, met = arr(sum.met).filter(function (id) { return PEOPLE[id]; });
    var who = inv.done && PEOPLE[inv.person] ? inv.person : met[0];
    if (who) {
      var k = Math.max(1, sharedDays(P, who, d));
      lines.push(PEOPLE[who][(k - 1) % PEOPLE[who].length]);
    } else if (inv.person && !inv.done && NAMES[inv.person]) {
      // the line follows what the player actually said to the invitation
      var pool = inv.answer === 'yes' ? MISSED : inv.answer === 'no' ? SKIPPED : UNANSWERED;
      lines.push(sub(pick(pool, d), 'p', NAMES[inv.person]));
    }
    return { chapter: chapter(d), lines: lines };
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
    MORNING.concat([MORNING_BOAT], MORNING_MORE, EVENING, EVENING_MORE, SKIPPED, MISSED, UNANSWERED, [TITLE]).forEach(add);
    Object.keys(ECHO).forEach(function (k) { ECHO[k].forEach(add); });
    Object.keys(REACT).forEach(function (k) { REACT[k].forEach(add); });
    Object.keys(PEOPLE).forEach(function (k) { PEOPLE[k].forEach(add); });
    Object.keys(OPENED).forEach(function (k) { if (k !== 'islands') add(OPENED[k]); });
    Object.keys(NAMES).forEach(function (k) { add(NAMES[k]); });
    return out;
  }

  return { chapter: chapter, morning: morning, evening: evening, title: title, outcome: outcome, all: all,
    PEOPLE_IDS: Object.keys(PEOPLE) };
})();
(typeof window !== 'undefined' ? window : globalThis).LongWayStory = LongWayStoryApi;
