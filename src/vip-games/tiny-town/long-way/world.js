/* The Long Way Round (绕远路): gear, residents and surprises.
   Pure data, no DOM. Plain script; also loads in node through vm.runInContext.
   Gear comes only from moments (moments.js). People grant reveals, zone shortcuts,
   moment unlocks and small favours (a free ferry day, a borrowed bike, an early start).
   Grant shapes the engine understands:
     {reveal:'placeId'} or {reveal:[x,y]}   lift the fog there and uncover a hidden spot
     {zone:'id'}                            open a zone early
     {unlockMoment:'id'}                    a moment becomes known (and its person need is met)
     {favour:'ferry'|'lift'|'early', n}     used up automatically on the next day(s)
     {gear:'id'}                            (moments only) */
var LongWayWorldApi = (function () {
  'use strict';

  var gear = [
    { id: 'bike', icon: '🚲', name: { en: 'Bicycle', zh: '自行车' },
      text: { en: 'Roads take half the time.', zh: '走大路只要一半时间。' },
      effects: { roadMul: 0.5 } },
    { id: 'boat', icon: '🛶', name: { en: 'Rowboat', zh: '小木船' },
      text: { en: 'Water becomes a way: 20 minutes a stretch.', zh: '水面也能走了，每段20分钟。' },
      effects: { water: 20 } },
    { id: 'lantern', icon: '🏮', name: { en: 'Lantern', zh: '提灯' },
      text: { en: 'Walk on after dark, at day pace.', zh: '天黑也能照常走。' },
      effects: { night: true } },
    { id: 'blanket', icon: '🧺', name: { en: 'Picnic blanket', zh: '野餐毯' },
      text: { en: 'Once a day, nap for two hours wherever you are.', zh: '每天可以就地睡两小时。' },
      effects: { nap: 120 } },
    { id: 'hat', icon: '👒', name: { en: 'Straw hat', zh: '草帽' },
      text: { en: 'Midday sun and wind no longer slow you.', zh: '正午的太阳和风都不再拖慢你。' },
      effects: { sunOk: true, windOk: true } },
    { id: 'mappiece', icon: '🗺️', name: { en: 'Old map piece', zh: '旧地图残片' },
      text: { en: 'Opens the next region and marks its landmarks.', zh: '打开下一片地方，并标出地标。' },
      effects: { opensZone: true } },
    { id: 'boots', icon: '🥾', name: { en: 'Walking boots', zh: '登山靴' },
      text: { en: 'Hills and forest take a fifth less time.', zh: '山路和林子省两成时间。' },
      effects: { hillMul: 0.8, forestMul: 0.8 } }
  ];

  // Schedules: minutes since midnight. weekday is dayIndex % 7 (0..6), weather from dayContext.
  var people = [
    { id: 'baker', icon: '🥖', name: { en: 'Ada the baker', zh: '面包师阿朵' },
      text: { en: 'Up before everyone, flour to the elbows. She hums while the loaves rise and hands out the burnt ends for free.',
              zh: '比谁都起得早，面粉沾到胳膊肘。等面发的时候爱哼歌，烤焦的边角白送。' },
      schedule: [
        { place: 'bakery', from: 330, to: 450 },
        { place: 'cafe', from: 900, to: 960, weekday: [6] }
      ],
      steps: [
        { text: { en: '"Up this early? Take a heel of bread. And mind — there is a path behind the dunes."',
                  zh: '"这么早就出门啦？拿块面包头。对了，沙丘后面有条小路。"' },
          grant: { reveal: 'cove' } },
        { text: { en: '"Come round the back next time. The first tray is the best tray."',
                  zh: '"下回绕到后门来，头一盘最好吃。"' },
          grant: { unlockMoment: 'baker_backdoor' } },
        { text: { en: '"I start at half four tomorrow. Knock, and you can watch the oven wake up."',
                  zh: '"明天我四点半就开工，敲门进来看炉子醒过来吧。"' },
          grant: { favour: 'early', n: 1 } }
      ] },
    { id: 'postman', icon: '✉️', name: { en: 'Mr. Lu, the postman', zh: '邮差老陆' },
      text: { en: 'Nobody has to send letters any more, so he delivers the ones people write for fun. Knows every lane by its cat.',
              zh: '现在没人非寄信不可了，他就送大家写着玩的信。每条巷子他都按里面的猫来记。' },
      schedule: [
        { place: 'postoffice', from: 540, to: 575, weekday: [0, 1, 2, 3, 4, 5] },
        { place: 'square', from: 575, to: 615, weekday: [0, 1, 2, 3, 4, 5] },
        { place: 'cafe', from: 615, to: 645, weekday: [0, 1, 2, 3, 4, 5] },
        { place: 'station', from: 645, to: 690, weekday: [0, 1, 2, 3, 4, 5] }
      ],
      steps: [
        { text: { en: '"Walking with me? Then you should know the garden gate is never locked."',
                  zh: '"跟我一起走？那你得知道，花园那扇门从来不锁。"' },
          grant: { reveal: 'garden' } },
        { text: { en: '"Take my spare bike tomorrow. Bring it back with a story."',
                  zh: '"明天骑我那辆备用车吧，还车的时候讲个故事。"' },
          grant: { favour: 'lift', n: 1 } },
        { text: { en: '"Last letter of the day is for you. It says: go and see the mill at first light."',
                  zh: '"今天最后一封信是给你的，上面写着：天一亮去看看磨坊。"' },
          grant: { unlockMoment: 'postman_letter' } }
      ] },
    { id: 'fisherman', icon: '🎣', name: { en: 'Old Tam', zh: '渔夫老谭' },
      text: { en: 'Fishes for the quiet, not the fish. Throws most of them back and names the ones he keeps seeing.',
              zh: '钓鱼是为了清静，不是为了鱼。大多放回去，常见的几条还起了名字。' },
      schedule: [
        { place: 'pier', from: 690, to: 810, weather: ['sun', 'cloud', 'rain', 'fog'] },
        { place: 'beach', from: 360, to: 420, weather: ['fog'] }
      ],
      steps: [
        { text: { en: '"Sit. Don\'t talk. There — did you see it jump?"',
                  zh: '"坐下，别说话。看见没，刚跳起来那条？"' },
          grant: { unlockMoment: 'tam_quiet_line' } },
        { text: { en: '"Past the reed beds there\'s a boathouse. Fresh paint, old gossip."',
                  zh: '"芦苇荡那头有间船屋，油漆是新的，闲话是旧的。"' },
          grant: { reveal: 'boathouse' } },
        { text: { en: '"Tomorrow I\'ll row you wherever you like — even out to the isles. Just the one day, mind."',
                  zh: '"明天你想去哪我就划你去哪，小岛也行。就一天啊。"' },
          grant: { favour: 'ferry', n: 1 } }
      ] },
    { id: 'painter', icon: '🎨', name: { en: 'Iris, the painter', zh: '画家艾芮' },
      text: { en: 'Paints the same hill every evening and says it is never the same hill. Shares her thermos.',
              zh: '每天傍晚都画同一座山，说它每天都不一样。会把保温壶分给你。' },
      schedule: [
        { place: 'hilltop', from: 1050, to: 1170, weather: ['sun', 'cloud', 'wind'] },
        { place: 'cafe', from: 840, to: 960, weather: ['rain', 'fog'] }
      ],
      steps: [
        { text: { en: '"You\'re looking at the light, not the hill. Good. Come back when it turns pink."',
                  zh: '"你看的是光，不是山。很好。等它变粉的时候再来。"' },
          grant: { unlockMoment: 'iris_pink_hour' } },
        { text: { en: '"Take my sketch of the river bend. It\'s a map, really — the bridge is safe now."',
                  zh: '"拿着我画的河湾速写，其实就是张地图。老桥已经能走了。"' },
          grant: { zone: 'river' } },
        { text: { en: '"I\'ve painted you into this one. Look, there — a little figure taking the long way."',
                  zh: '"这幅里画了你。看，那儿，一个绕远路的小人。"' },
          grant: { unlockMoment: 'iris_portrait' } }
      ] },
    { id: 'ferry', icon: '⛴️', name: { en: 'Bo at the ferry', zh: '摆渡人阿波' },
      text: { en: 'Pulls the river ferry across on a rope, singing the same three songs. Free for anyone with a story.',
              zh: '拉着绳子把渡船拉过河，翻来覆去唱三首歌。讲个故事就能免费坐。' },
      schedule: [
        { place: 'ferry', from: 480, to: 1080, weather: ['sun', 'cloud', 'rain', 'wind'] },
        { place: 'pier', from: 900, to: 960, weekday: [0] }
      ],
      steps: [
        { text: { en: '"Tell me a story and the next crossing\'s on me. Tomorrow, all day."',
                  zh: '"讲个故事，下回过河我请。明天一整天都行。"' },
          grant: { favour: 'ferry', n: 1 } },
        { text: { en: '"Downstream there\'s a pool where the heron stands still as a post."',
                  zh: '"下游有个水塘，鹭鸟站在那儿像根木桩。"' },
          grant: { reveal: 'heronpool' } },
        { text: { en: '"You\'ve earned the old song. I only sing it on the water, at dusk."',
                  zh: '"你配听那首老歌了。我只在傍晚的水上唱。"' },
          grant: { unlockMoment: 'bo_old_song' } }
      ] },
    { id: 'keeper', icon: '🗼', name: { en: 'Grandma Hale', zh: '守塔的海奶奶' },
      text: { en: 'Still lights the island lamp though no ship needs it. Rows to town on market day for oranges and gossip.',
              zh: '早没船需要了，她还天天点岛上的灯。赶集那天划船进城，买橘子，听闲话。' },
      schedule: [
        { place: 'lighthouse_isle', from: 1080, to: 1320 },
        { place: 'square', from: 600, to: 720, weekday: [3] },
        { place: 'lighthouse', from: 1020, to: 1110, weekday: [5] }
      ],
      steps: [
        { text: { en: '"An orange for you. The old lighthouse path is steeper than it looks — take the left fork."',
                  zh: '"给你个橘子。去老灯塔的路比看着陡，走左边那条岔路。"' },
          grant: { reveal: 'lighthouse' } },
        { text: { en: '"When the lamp turns, count to seven. Then look at the water."',
                  zh: '"灯转起来的时候数到七，再看水面。"' },
          grant: { unlockMoment: 'hale_seventh_beam' } },
        { text: { en: '"The chapel on my island has a bell no one rings. You may."',
                  zh: '"我岛上的小教堂有口钟，没人敲。你可以去敲。"' },
          grant: { reveal: 'isle_chapel' } }
      ] }
  ];

  // At most one surprise a day. `when` limits where it can happen; `effect` is bounded.
  //   weather:{to}           the weather changes from that minute to the end of the day
  //   revealHidden:true      the nearest still-hidden spot in an open zone is uncovered
  //   revealAround:r         fog lifts in radius r around you
  //   tempGear:id            you have this gear for the rest of today
  //   fast:{steps,mul}       the next N steps take mul of the time
  //   delay:min              you lose a few minutes
  var surprises = [
    { id: 'shower', icon: '🌧️', weight: 3, when: { weather: ['sun', 'cloud', 'wind'] }, effect: { weather: { to: 'rain' } },
      name: { en: 'A sudden shower', zh: '一阵急雨' },
      text: { en: 'Rain from now on. Forest and hill paths turn slow — and rain moments wake up.', zh: '接下来都在下雨。林子和山路变慢了，雨天的瞬间却醒了。' } },
    { id: 'clearing', icon: '🌤️', weight: 2, when: { weather: ['rain', 'fog'] }, effect: { weather: { to: 'sun' } },
      name: { en: 'The sky clears', zh: '天放晴了' },
      text: { en: 'The clouds tear open. Sun for the rest of the day.', zh: '云撕开了口子，今天剩下的时间都是晴天。' } },
    { id: 'dog', icon: '🐕', weight: 3, when: { hidden: true }, effect: { revealHidden: true },
      name: { en: 'A dog to follow', zh: '跟着一条狗' },
      text: { en: 'A scruffy dog trots off the path. You follow, and find a way you never knew.', zh: '一条毛乱乱的狗跑下小路。你跟上去，发现了一条从不知道的路。' } },
    { id: 'ferryride', icon: '⛵', weight: 2, when: { lacks: 'boat' }, effect: { tempGear: 'boat' },
      name: { en: 'A boat offers a ride', zh: '有船捎你一程' },
      text: { en: 'A neighbour in a dinghy waves you aboard. You can cross water for the rest of today.', zh: '邻居在小艇上招手叫你上来。今天剩下的时间都能过水。' } },
    { id: 'lentbike', icon: '🚲', weight: 2, when: { lacks: 'bike' }, effect: { tempGear: 'bike' },
      name: { en: 'A bike left by a fence', zh: '篱笆边有辆车' },
      text: { en: '"Take it, bring it back tomorrow," says the note. Roads are quick today.', zh: '纸条上写："骑走吧，明天还。"今天走大路很快。' } },
    { id: 'tailwind', icon: '🍃', weight: 2, when: {}, effect: { fast: { steps: 3, mul: 0.5 } },
      name: { en: 'A tailwind', zh: '顺风' },
      text: { en: 'The wind is at your back. The next three steps fly by.', zh: '风在背后推你，接下来三步一晃就过。' } },
    { id: 'cart', icon: '🛒', weight: 1, when: {}, effect: { fast: { steps: 2, mul: 0.25 } },
      name: { en: 'A ride on a hay cart', zh: '搭上干草车' },
      text: { en: 'A farmer slows down. You ride two stretches on the hay.', zh: '农夫放慢了车，你坐在干草上过了两段路。' } },
    { id: 'kite', icon: '🪁', weight: 2, when: {}, effect: { delay: 15 },
      name: { en: 'A runaway kite', zh: '一只跑掉的风筝' },
      text: { en: 'You chase a child\'s kite and give it back. Fifteen happy minutes gone.', zh: '你追上孩子的风筝还给他。开心地耽误了十五分钟。' } },
    { id: 'sheep', icon: '🐑', weight: 2, when: {}, effect: { delay: 20 },
      name: { en: 'Sheep in the lane', zh: '羊堵了路' },
      text: { en: 'A flock takes its time crossing. You wait twenty minutes, and do not mind.', zh: '一群羊慢慢过路。你等了二十分钟，一点也不急。' } },
    { id: 'mist', icon: '🌫️', weight: 2, when: {}, effect: { revealAround: 2 },
      name: { en: 'The mist lifts', zh: '雾散了' },
      text: { en: 'For a moment you can see far around you.', zh: '有那么一会儿，四周都看得很远。' } }
  ];

  var favours = {
    ferry: { icon: '⛴️', name: { en: 'A free ferry day', zh: '免费摆渡一天' },
             text: { en: 'Tomorrow you can cross water as if you had a boat, out to the isles too.', zh: '明天你能像有船一样过水，连小岛也能去。' }, tempGear: 'boat' },
    lift: { icon: '🚲', name: { en: 'A borrowed bike', zh: '借来的自行车' },
            text: { en: 'Tomorrow you ride a borrowed bike.', zh: '明天骑一辆借来的车。' }, tempGear: 'bike' },
    early: { icon: '⏰', name: { en: 'An early start', zh: '早起一点' },
             text: { en: 'Tomorrow you are up at 4:30.', zh: '明天四点半就起。' }, wake: 270 }
  };

  var surpriseChance = 0.4;

  // Quests: one resident per chapter wants something by a deadline (from/due are dayIndex, inclusive).
  // Savouring ANY moment at a needed place during from..due counts that place once; all places = done (+bonus).
  // Unfinished at the end of the due day = missed. Every place has a moment on each quest day once its zone is open:
  //   ada_loaf      days 1-3, town: garden (dawn chorus daily), cafe (first cup daily), beach (gap in the dunes daily)
  //   iris_colours  days 4-6: shell_beach (isles, Bo's rowboat from day 4: shell lunch daily), orchard and
  //                 meadow_bench (hills from day 5: an apple daily; the bench nap and the painter at dusk daily)
  //   tam_quiet     days 7-9: pier (fisherman's lunch daily), oldbridge and heronpool (River Bend from day 7, daily moments)
  var quests = [
    { id: 'ada_loaf', person: 'baker', from: 0, due: 2, places: ['garden', 'cafe', 'beach'], bonus: 50 },
    { id: 'iris_colours', person: 'painter', from: 3, due: 5, places: ['shell_beach', 'orchard', 'meadow_bench'], bonus: 60 },
    { id: 'tam_quiet', person: 'fisherman', from: 6, due: 8, places: ['pier', 'oldbridge', 'heronpool'], bonus: 70 }
  ];

  return { gear: gear, people: people, surprises: surprises, favours: favours, surpriseChance: surpriseChance, quests: quests };
})();
(typeof window !== "undefined" ? window : globalThis).LongWayWorld = LongWayWorldApi;
