/* The Long Way Round (绕远路): clock and moments.
 *
 * Pure data + rules. No DOM, no network, no modules. Loads in the browser after map.js
 * and in node through vm.runInContext.
 *
 * Time is minutes since midnight. A moment is caught when the walker arrives at its
 * place at minute t, every condition holds, and the stay [t, t+stay] fits inside one
 * of its windows (see windows()).
 *
 * Moment fields: {id,name,text,icon,sense,place,from,to,stay,weather,prevWeather,tide,
 *                 weekday,needs,rare,grants}
 *   weather      optional array of allowed weathers at the arrival minute (weatherAt)
 *   prevWeather  optional array: yesterday's weather must be one of these ("after rain")
 *   tide         optional 'low'|'high': the stay must also fit inside a tide window
 *   weekday      optional array of 0-6 (0 = Monday ... 5 = Saturday, 6 = Sunday)
 *   needs        optional {gear:[..], moment:[..], person:{id:n}}
 *   rare         optional {every,offset}: only in weeks where week % every === offset
 *   grants       optional {gear:id} | {reveal:'placeId'} | {reveal:[x,y]} | {zone:id}
 *
 * Reveal grants: {reveal:'cove'} means "reveal the hidden approach to place cove".
 * Use revealTargets(map, momentOrGrant) to turn a grant into tile coordinates: it takes
 * map.hiddenSpots entries whose revealedBy.moment is this moment's id, or whose
 * place / revealedBy.place equals the string, else the hidden spots within 2 steps of
 * that place on the map. Reveal moments: dune_gap and reed_path -> 'cove' (map.js reed
 * gap at 9,11), reed_warbler -> 'heronpool' (map.js reed path at 11,2, which also names
 * this moment in revealedBy).
 *
 * People: needs.person {id:n} is met once progress.people[id].met has n entries, or when
 * a favour {unlockMoment:id} put the id in progress.unlocked / progress.unlockedMoments.
 *
 * A mid-day weather change: ctx.weatherChange = {from, to} or ctx.shower = {from}; see
 * weatherAt().
 */
var LongWayMomentsApi = (function () {
  "use strict";
  var root = typeof window !== "undefined" ? window : globalThis;

  var SENSES = [
    { id: "sight", icon: "👀", name: { en: "Sight", zh: "看见" } },
    { id: "sound", icon: "👂", name: { en: "Sound", zh: "听见" } },
    { id: "taste", icon: "😋", name: { en: "Taste", zh: "尝到" } },
    { id: "people", icon: "🤝", name: { en: "People", zh: "遇见" } },
    { id: "quiet", icon: "🍃", name: { en: "Quiet", zh: "安静" } }
  ];
  var WEATHERS = [
    { id: "sun", icon: "☀️", weight: 35, name: { en: "Sunny", zh: "晴" } },
    { id: "cloud", icon: "☁️", weight: 25, name: { en: "Cloudy", zh: "多云" } },
    { id: "rain", icon: "🌧️", weight: 15, name: { en: "Rain", zh: "下雨" } },
    { id: "fog", icon: "🌫️", weight: 15, name: { en: "Fog", zh: "起雾" } },
    { id: "wind", icon: "🌬️", weight: 10, name: { en: "Windy", zh: "有风" } }
  ];
  var TIDES = {
    low: { icon: "⬇️", name: { en: "Low tide", zh: "退潮" } },
    high: { icon: "⬆️", name: { en: "High tide", zh: "涨潮" } }
  };
  var WEEKDAYS = [
    { en: "Monday", zh: "周一" }, { en: "Tuesday", zh: "周二" }, { en: "Wednesday", zh: "周三" },
    { en: "Thursday", zh: "周四" }, { en: "Friday", zh: "周五" }, { en: "Saturday", zh: "周六" },
    { en: "Sunday", zh: "周日" }
  ];
  /* Canonical places (SPEC). Names are only a fallback for hints; map.js owns the map. */
  var PLACES = {
    home: ["town", "home", "家"], bakery: ["town", "the bakery", "面包房"], pier: ["town", "the pier", "码头"],
    square: ["town", "the square", "广场"], lighthouse: ["town", "the lighthouse", "灯塔"],
    beach: ["town", "the beach", "海滩"], cliff: ["town", "the cliff", "海崖"], cove: ["town", "the cove", "小海湾"],
    postoffice: ["town", "the post office", "邮局"], cafe: ["town", "the café", "咖啡馆"],
    garden: ["town", "the garden", "花园"], station: ["town", "the station", "车站"],
    tunnel: ["hills", "the old tunnel", "旧隧道"], orchard: ["hills", "the orchard", "果园"],
    hilltop: ["hills", "the hilltop", "山顶"], starfield: ["hills", "the star field", "观星坡"],
    meadow_bench: ["hills", "the meadow bench", "草地长椅"], windmill: ["hills", "the windmill", "风车"],
    reeds: ["river", "the reeds", "芦苇荡"], ferry: ["river", "the ferry", "渡口"], mill: ["river", "the mill", "水磨坊"],
    oldbridge: ["river", "the old bridge", "老桥"], heronpool: ["river", "the heron pool", "苍鹭潭"],
    isle_dock: ["islands", "the island dock", "岛码头"], lighthouse_isle: ["islands", "the lighthouse isle", "灯塔岛"],
    seal_rocks: ["islands", "the seal rocks", "海豹礁"], shell_beach: ["islands", "the shell beach", "贝壳滩"],
    isle_chapel: ["islands", "the island chapel", "岛上小教堂"],
    /* extra places map.js adds */
    library: ["town", "the library", "图书馆"], bathhouse: ["town", "the bathhouse", "老澡堂"],
    spring: ["hills", "the spring", "山泉"], boathouse: ["river", "the boathouse", "船屋"]
  };
  var GEAR_NAMES = {
    bike: { en: "a bike", zh: "单车" }, boat: { en: "a boat", zh: "小船" }, lantern: { en: "a lantern", zh: "灯笼" },
    blanket: { en: "a blanket", zh: "毯子" }, hat: { en: "a straw hat", zh: "草帽" },
    mappiece: { en: "the old map", zh: "旧地图" }, boots: { en: "boots", zh: "靴子" }
  };

  var ALL_DAY = [0, 1, 2, 3, 4, 5, 6];
  var NOT_RAIN = ["sun", "cloud", "fog", "wind"];
  var CLEAR = ["sun", "cloud", "wind"];

  var STAY_PAD = 30;

  function mo(id, sense, place, from, to, icon, en, zh, ten, tzh, extra) {
    var m = { id: id, name: { en: en, zh: zh }, text: { en: ten, zh: tzh }, icon: icon, sense: sense,
      place: place, from: from, to: to, stay: 10 };
    if (extra) for (var k in extra) if (Object.prototype.hasOwnProperty.call(extra, k)) m[k] = extra[k];
    /* balance: every moment takes a real half hour more than its base stay, so a day holds 4-7 moments */
    m.stay += (m.pad != null ? m.pad : STAY_PAD); delete m.pad;
    return m;
  }

  /* Hook: one short "first light" moment a day, live the minute you step out (5:00-6:00), a few tiles from home,
     a different place and sense each weekday (day 1 is always a Monday). Ring = 5 + 20 = 25 game min, about 8 s
     standing; it hands over to the regular dawn moments (First loaves from 6:00) inside the 90-min combo gap. */
  function opener(wd) { return { weekday: [wd], stay: 5, pad: 0 }; }

  var MOMENTS = [
    /* ---------------- first light: one a weekday (7) ---------------- */
    mo("bus_skipped", "sound", "bakery", 300, 360, "🚌", "The bus you skipped", "没上的那班车",
      "The first bus sighs past the bakery. You are not on it.", "头班车叹着气开过面包房。你不在车上。", opener(0)),
    mo("sea_at_five", "sight", "beach", 300, 360, "🏖️", "The sea at five", "五点的海",
      "An empty beach, and nobody expecting you anywhere.", "空空的海滩，也没有人在哪儿等你。", opener(1)),
    mo("first_steam", "quiet", "bathhouse", 300, 360, "💨", "First steam from the chimney", "头一缕热气",
      "Someone is warming the water. You sit and watch it rise.", "有人在烧水。你坐下，看热气慢慢升起。", opener(2)),
    mo("sweeper_nod", "people", "square", 300, 360, "🧹", "The sweeper's nod", "扫街人的点头",
      "He leans on his broom: \"Day off?\" \"Every day.\"", "他拄着扫帚：“今天休息？”“天天休息。”", opener(3)),
    mo("boats_out", "sight", "pier", 300, 360, "⛵", "Boats going out", "出港的渔船",
      "The boats slide out past the light. Nobody is waiting on you.", "渔船一条条滑出港口。没有谁在等你。", opener(4)),
    mo("early_train", "sound", "station", 300, 360, "🚉", "The early train", "早班车",
      "The 5:40 pulls out without you. The platform is all yours.", "五点四十那班开走了，站台归你了。", opener(5)),
    mo("cafe_toast", "taste", "cafe", 300, 360, "🧈", "Toast before opening", "开门前的吐司",
      "The café isn't open yet. She slides you a slice anyway.", "咖啡馆还没开门，她还是递给你一片吐司。", opener(6)),

    /* ---------------- town (34) ---------------- */
    mo("first_loaves", "taste", "bakery", 360, 480, "🍞", "First loaves", "第一炉面包",
      "The baker hands you the first warm loaf.", "面包师递来刚出炉的第一个面包。"),
    mo("baker_backdoor", "taste", "bakery", 420, 510, "🥖", "The first tray, round the back", "后门的头一盘",
      "Ada slides you a crust straight off the stone.", "阿朵从炉石上直接递你一块面包皮。", { needs: { person: { baker: 2 } } }),
    mo("cinnamon_buns", "taste", "bakery", 900, 990, "🥐", "Sunday buns", "周日肉桂卷",
      "Sticky fingers, still warm from the tray.", "手指黏黏的，还带着烤盘的温度。", { weekday: [6] }),
    /* tt-9b (director WHY-NO-PASS 05:06Z): Day 1 (a Monday) gets a second off-route sense moment, so the ★3 detour
       can be a planned stop that costs real time (lever: 5-8 tiles off, a 45-60 min window) */
    mo("cove_still", "quiet", "cove", 400, 450, "🪨", "The cove before anyone", "没人来过的小海湾",
      "Flat water, one gull, and your own breathing.", "水面平平的，一只海鸥，还有你自己的呼吸。", { weekday: [0] }),
    mo("sunrise_bay", "sight", "cliff", 320, 390, "🌅", "Sunrise over the bay", "海湾日出",
      "The sea turns gold, one wave at a time.", "海面一浪一浪地变成金色。", { weather: CLEAR }),
    mo("lean_on_wind", "quiet", "cliff", 840, 1020, "🌬️", "Leaning on the wind", "倚风而立",
      "You lean forward and the wind holds you up.", "你往前倾，风稳稳地托住你。", { weather: ["wind"], stay: 20 }),
    mo("puffins", "sight", "cliff", 420, 600, "🐧", "Puffins on the ledge", "崖边的海鹦",
      "Orange beaks, very serious faces.", "橙色的嘴，一本正经的脸。", { rare: { every: 3, offset: 0 } }),
    mo("whale", "sight", "cliff", 480, 660, "🐋", "A whale off the cliff", "崖外的鲸",
      "A slow grey back, then a breath of mist.", "缓缓露出灰色的背，喷出一口雾。", { rare: { every: 4, offset: 1 }, stay: 20 }),
    mo("fogbow", "sight", "cliff", 420, 660, "🌈", "The fog-bow", "雾虹",
      "A pale white rainbow, only after rain.", "一道淡白的彩虹，只在雨后出现。", { weather: ["fog", "sun"], prevWeather: ["rain"] }),
    mo("dawn_chorus", "sound", "garden", 330, 420, "🐦", "Dawn chorus", "清晨鸟鸣",
      "Every bird in town, all at once.", "全镇的鸟一起开口。"),
    mo("neighbour_blanket", "people", "garden", 720, 840, "🧺", "A blanket on the lawn", "草地上的毯子",
      "A neighbour waves: take it, we have three. Now you can nap.", "邻居招手：拿去吧，我家有三条。从此可以打盹了。",
      { weather: ["sun", "cloud"], grants: { gear: "blanket" } }),
    mo("roses_after_rain", "sight", "garden", 480, 780, "🌹", "Roses after rain", "雨后玫瑰",
      "Every petal holds a drop of yesterday.", "每片花瓣都留着昨天的一滴雨。", { prevWeather: ["rain"] }),
    mo("bees_lavender", "sound", "garden", 660, 900, "🐝", "Bees in the lavender", "薰衣草蜜蜂",
      "A low hum you can feel in your chest.", "低低的嗡嗡声，胸口都能感到。", { weather: ["sun"] }),
    mo("postman_bike", "people", "postoffice", 540, 660, "🚲", "The postman's spare bike", "邮差的旧单车",
      "He's been meaning to give it away. Roads take half the time now.", "他早想送人了。从此走大路只要一半时间。",
      { weekday: [1, 2, 3], grants: { gear: "bike" } }),
    mo("letters_sorted", "sound", "postoffice", 450, 570, "📮", "Letters being sorted", "分拣信件",
      "Paper whispers, a stamp thumps, a radio hums.", "纸页沙沙，邮戳咚咚，收音机轻哼。", { weekday: [0, 1, 2, 3, 4] }),
    mo("saturday_market", "people", "square", 480, 660, "🧺", "Saturday market", "周六集市",
      "Everyone you know, and a few you don't yet.", "认识的人都在，还有几位新面孔。", { weekday: [5], stay: 20 }),
    mo("old_map", "sight", "square", 540, 690, "🗺️", "A torn old map", "旧地图残页",
      "A stall sells you half a map for a smile.", "摊主用一个微笑换给你半张地图。", { weekday: [1, 5], grants: { gear: "mappiece" } }),
    mo("noon_bell", "sound", "square", 705, 735, "🔔", "The noon bell", "正午钟声",
      "Twelve slow notes. Nobody checks a watch.", "十二声慢钟。没人看表。", { pad: 0 }),
    mo("chess_players", "people", "square", 840, 1020, "♟️", "Old men at chess", "老人下棋",
      "They argue about a move from last week.", "他们还在争上礼拜的一步棋。", { weekday: [0, 2, 4], stay: 20 }),
    mo("wedding", "people", "square", 780, 900, "💐", "A wedding in the square", "广场上的婚礼",
      "Strangers throw petals. So do you.", "陌生人撒着花瓣，你也撒了一把。", { rare: { every: 3, offset: 2 } }),
    mo("first_cup", "taste", "cafe", 420, 540, "☕", "The first cup", "第一杯咖啡",
      "No hurry. The cup is still too hot.", "不急，杯子还烫着呢。"),
    mo("cafe_rain", "quiet", "cafe", 600, 780, "🌧️", "Rain on the café window", "雨打咖啡窗",
      "You watch the drops race. Nobody wins.", "看雨滴赛跑，没有谁赢。", { weather: ["rain"], stay: 30 }),
    mo("cafe_piano", "sound", "cafe", 960, 1080, "🎹", "Someone at the café piano", "咖啡馆琴声",
      "A song you almost remember.", "一首你差点想起来的歌。", { weekday: [3, 6] }),
    mo("tam_quiet_line", "quiet", "pier", 690, 810, "🎣", "A quiet line with Tam", "陪老谭静钓",
      "Nobody talks. The float bobs. That's all.", "谁也不说话，浮漂一点一点，就这样。", { needs: { person: { fisherman: 1 } }, stay: 30 }),
    mo("fisher_lunch", "people", "pier", 690, 780, "🐟", "The fisherman's lunch", "渔夫的午饭",
      "He shares fried fish and one long story.", "他分你炸鱼，再讲一个长长的故事。", { stay: 20 }),
    mo("gulls", "sound", "pier", 420, 570, "🪶", "Gulls arguing", "海鸥吵架",
      "Loud opinions about one chip.", "为了一根薯条吵翻了天。"),
    mo("pier_lanterns", "sight", "pier", 1140, 1230, "🏮", "Lanterns on the water", "水上灯笼",
      "Paper lights drift out past the boats.", "纸灯笼漂过渔船，越漂越远。", { weather: NOT_RAIN }),
    mo("straw_hat", "people", "beach", 600, 840, "👒", "A straw hat in the sand", "沙里的草帽",
      "Someone leaving calls: keep it, the sun is strong.", "离开的人回头喊：留着吧，太阳大。",
      { weather: ["sun"], grants: { gear: "hat" } }),
    mo("tide_pool", "sight", "beach", 600, 900, "🦀", "The tide pool", "潮水潭",
      "A tiny crab waves at you. You wave back.", "小螃蟹朝你挥钳，你也挥挥手。", { tide: "low" }),
    mo("cold_swim", "quiet", "beach", 720, 1020, "🌊", "A cold swim", "冷水一游",
      "Ears under water, only your heartbeat.", "耳朵沉进水里，只剩心跳。", { weather: ["sun"], tide: "high", stay: 20 }),
    mo("dune_gap", "sight", "beach", 960, 1080, "🌾", "A gap in the dunes", "沙丘的缺口",
      "A sandy path you never noticed, toward the cove.", "一条从没注意过的沙路，通往小海湾。", { grants: { reveal: "cove" } }),
    mo("glowing_waves", "sight", "beach", 1200, 1320, "✨", "Glowing waves", "会发光的浪",
      "Every wave breaks blue light.", "每一道浪都碎成蓝光。", { rare: { every: 3, offset: 1 }, needs: { gear: ["lantern"] } }),
    mo("lamp_lit", "sight", "lighthouse", 1110, 1200, "🗼", "The lamp is lit", "灯塔亮灯",
      "The first sweep of light across the water.", "第一道光扫过海面。"),
    mo("foghorn", "sound", "lighthouse", 300, 660, "📯", "The foghorn", "雾笛",
      "One deep note, felt in your boots.", "一声低鸣，震到脚底。", { weather: ["fog"] }),
    mo("sea_glass", "sight", "cove", 300, 1260, "💎", "Sea glass in the cove", "海玻璃",
      "Green, smooth, older than the town.", "绿色，光滑，比小镇还老。", { tide: "low" }),
    /* appeal (hook): early morning, so on day 1 the hidden way Ada shows you leads straight to a live quiet moment
       (a x3 chain after First loaves); it closes at 8:45, sooner than the nearer First cup, so the chain is a real race */
    mo("cove_alone", "quiet", "cove", 420, 525, "🪨", "The cove to yourself", "独享小海湾",
      "No footprints but yours.", "沙上只有你的脚印。", { stay: 30 }),
    mo("library_seat", "quiet", "library", 600, 780, "📚", "The window seat", "窗边的座位",
      "A book you'll never have to finish.", "一本永远不用读完的书。", { stay: 30 }),
    mo("library_rain", "sound", "library", 780, 960, "📖", "Pages and rain", "翻书听雨",
      "Rain on tall windows, a page turning somewhere.", "雨打高窗，不知哪里有人翻页。", { weather: ["rain", "fog"] }),
    mo("bath_steam", "quiet", "bathhouse", 1020, 1200, "♨️", "Steam at the old bathhouse", "老澡堂的热气",
      "Hot water, tiled walls, and nowhere to be.", "热水，瓷砖墙，哪儿也不用去。", { stay: 30 }),
    mo("bath_milk", "taste", "bathhouse", 1080, 1200, "🥛", "Cold milk after the bath", "澡后冰牛奶",
      "Pink cheeks, one cold bottle, gone in a gulp.", "脸红扑扑，一瓶冰牛奶，一口见底。", { needs: { moment: ["bath_steam"] } }),
    mo("lost_boots", "people", "station", 420, 600, "🥾", "Boots at lost property", "没人领的靴子",
      "Nobody came back for them. Hills feel lighter now.", "一直没人来领。走山路轻快多了。",
      { weather: ["rain", "fog", "cloud"], grants: { gear: "boots" } }),
    mo("last_train", "sound", "station", 1170, 1230, "🚂", "The last train whistle", "末班车汽笛",
      "It leaves without you. That's fine.", "它没等你就开走了。没关系。"),
    mo("supper_step", "taste", "home", 1080, 1200, "🍲", "Supper on the step", "门口吃晚饭",
      "Soup, a spoon, and the street going quiet.", "一碗汤，一把勺，街上慢慢安静。", { stay: 20 }),
    // homeOk: the one home moment you may savour before going out (staying in IS the moment)
    mo("rain_roof", "sound", "home", 300, 600, "☔", "Rain on the roof", "雨打屋顶",
      "You stay in. The day can wait.", "你待在家里，这一天可以等。", { weather: ["rain"], stay: 15, pad: 0, homeOk: true }),

    /* ---------------- hills (16) ---------------- */
    mo("tunnel_echo", "sound", "tunnel", 420, 600, "🗣️", "Echo in the tunnel", "隧道回声",
      "You call hello. The hill answers twice.", "你喊一声你好，山回你两声。"),
    mo("tunnel_light", "sight", "tunnel", 450, 540, "🔦", "Light at the end", "尽头的光",
      "Morning sun shines straight down the tunnel.", "晨光笔直照进隧道。", { weather: ["sun"] }),
    mo("orchard_apple", "taste", "orchard", 600, 780, "🍎", "An apple from the tree", "树上摘苹果",
      "Sour, crisp, and nobody's watching.", "又酸又脆，没人管你。"),
    mo("windfall_pears", "taste", "orchard", 480, 720, "🍐", "Windfall pears", "风吹落的梨",
      "Last night's wind left breakfast in the grass.", "昨夜的风把早饭留在草里。", { weather: ["wind"] }),
    mo("cider_press", "people", "orchard", 840, 1020, "🍺", "Cider at the press", "榨苹果酒",
      "Everyone takes a turn at the handle.", "大家轮流摇把手。", { weekday: [5, 6], stay: 20 }),
    mo("owl", "sound", "orchard", 1200, 1320, "🦉", "An owl calls", "猫头鹰叫",
      "Two hoots, then a long listening silence.", "两声咕咕，然后长长的静。", { needs: { gear: ["lantern"] } }),
    mo("hill_sunset", "sight", "hilltop", 1080, 1170, "🌄", "Sunset from the hill", "山顶看日落",
      "The whole coast goes pink below you.", "整片海岸在脚下变成粉色。", { weather: CLEAR }),
    mo("iris_pink_hour", "sight", "hilltop", 1080, 1170, "🌸", "The pink hour", "粉色时分",
      "For ten minutes the whole hill blushes.", "有十分钟，整座山都红了脸。", { weather: CLEAR, needs: { person: { painter: 1 } } }),
    mo("iris_portrait", "people", "hilltop", 1050, 1170, "🖼️", "You, in a painting", "画里的你",
      "A tiny figure taking the long way. It's you.", "一个绕远路的小人。那是你。", { needs: { person: { painter: 3 } } }),
    mo("hill_picnic", "taste", "hilltop", 690, 840, "🧺", "A hilltop picnic", "山顶野餐",
      "Bread, cheese, and the whole sky.", "面包，奶酪，整片天空。", { needs: { gear: ["blanket"] }, stay: 30 }),
    mo("kites", "people", "hilltop", 600, 1020, "🪁", "Kites in the wind", "风里的风筝",
      "A child lets you hold the string.", "小孩让你拉一下线。", { weather: ["wind"] }),
    mo("watch_clouds", "quiet", "hilltop", 600, 1020, "☁️", "Watching clouds pass", "看云走过",
      "One looks like a boat. Then a dog.", "一朵像船，后来像狗。", { weather: ["cloud"], stay: 30 }),
    mo("painter_dusk", "people", "meadow_bench", 1020, 1140, "🎨", "The painter at dusk", "黄昏的画家",
      "She paints the light, not the hill.", "她画的是光，不是山。"),
    mo("bench_nap", "quiet", "meadow_bench", 780, 900, "💤", "A nap on the bench", "长椅上打个盹",
      "You wake with grass in your hair.", "醒来头发里有草。", { stay: 30 }),
    mo("crickets", "sound", "meadow_bench", 1110, 1230, "🦗", "Crickets at dusk", "黄昏蟋蟀",
      "The meadow tunes up for night.", "草地在为夜晚调音。", { weather: NOT_RAIN }),
    mo("miller_lantern", "people", "windmill", 960, 1110, "🏮", "The miller's spare lantern", "风车主的灯笼",
      "Take it, the stars are better late. Now you can walk after dark.", "拿去吧，星星越晚越好看。从此天黑也能走。",
      { grants: { gear: "lantern" } }),
    mo("spring_drink", "taste", "spring", 600, 780, "💧", "A drink from the spring", "山泉一口",
      "So cold your teeth hum.", "凉得牙齿都嗡嗡响。"),
    mo("spring_ferns", "quiet", "spring", 360, 540, "🌿", "Ferns in the mist", "雾里的蕨",
      "Drops on every frond, and no sound but water.", "每片蕨叶都挂着水珠，只有水声。", { weather: ["fog", "rain", "cloud"], stay: 20 }),
    mo("windmill_sails", "sound", "windmill", 540, 720, "🌀", "Sails turning", "风车转动",
      "Creak, whoosh, creak, whoosh.", "吱呀，呼——吱呀，呼——", { weather: ["wind", "cloud"] }),
    mo("full_sky", "sight", "starfield", 1230, 1380, "🌌", "The whole sky", "满天星",
      "More stars than dark.", "星星比夜还多。", { weather: CLEAR, needs: { gear: ["lantern"] } }),
    mo("shooting_star", "quiet", "starfield", 1260, 1380, "🌠", "A shooting star", "流星",
      "You make a wish and tell no one.", "你许了个愿，谁也不说。", { rare: { every: 2, offset: 1 }, needs: { gear: ["lantern"] }, stay: 20 }),

    /* ---------------- river (15) ---------------- */
    mo("reed_warbler", "sound", "reeds", 330, 480, "🐤", "Warblers in the reeds", "苇莺清唱",
      "Big songs, then a flight upstream along a dry reed path.", "唱完就往上游飞，飞过一条干爽的芦苇小道。",
      { grants: { reveal: "heronpool" } }),
    mo("reeds_whisper", "sound", "reeds", 900, 1080, "🎐", "Reeds whispering", "芦苇沙沙",
      "The wind combs the reeds. They hush.", "风梳过芦苇，它们轻声说嘘。", { weather: ["wind"] }),
    mo("reed_path", "people", "oldbridge", 600, 780, "👦", "A boy shows the reed gap", "男孩指的近路",
      "Through the reeds to the cove: stones, not mud.", "穿过芦苇去小海湾：踩石头，别踩泥。", { grants: { reveal: "cove" } }),
    mo("ferry_horn", "sound", "ferry", 480, 600, "📢", "The ferry horn", "渡船汽笛",
      "Two short toots: the river is open.", "两声短笛：可以过河了。"),
    mo("bo_old_song", "sound", "ferry", 1080, 1170, "🪕", "Bo's old song", "阿波的老歌",
      "He sings it only on the water, at dusk.", "他只在黄昏的水上唱这首。", { needs: { person: { ferry: 3 } }, stay: 20 }),
    mo("ferryman_tea", "people", "ferry", 840, 960, "🫖", "Tea with Bo the boatman", "和阿波喝茶",
      "He says the mill has a boat no one uses.", "他说磨坊有条没人用的船。", { needs: { moment: ["ferry_horn"] }, stay: 20 }),
    mo("mend_boat", "people", "mill", 660, 840, "🛶", "Mending the rowboat", "补好小船",
      "Tar, rope, a little patience. It floats. It's yours.", "沥青，绳子，一点耐心。船浮起来了，归你了。",
      { needs: { moment: ["ferryman_tea"] }, stay: 30, grants: { gear: "boat" } }),
    mo("postman_letter", "sight", "mill", 330, 450, "✉️", "The mill at first light", "晨光里的磨坊",
      "Mr. Lu's letter was right. The mill glows.", "老陆的信说得对，磨坊在发光。", { needs: { person: { postman: 3 } } }),
    mo("flour_sunbeam", "sight", "mill", 480, 660, "🌾", "Flour in the sunbeam", "阳光里的面粉",
      "Dust turns to glitter in the doorway.", "门口的粉尘变成闪光。", { weather: ["sun"] }),
    mo("millwheel", "sound", "mill", 900, 1080, "⚙️", "The millwheel turning", "水车转动",
      "The sluice opens; the whole mill sings.", "水闸一开，整座磨坊都唱起来。"),
    mo("mill_pancakes", "taste", "mill", 900, 990, "🥞", "New-flour pancakes", "新面煎饼",
      "The miller's wife cooks with today's flour.", "磨坊主的妻子用今天的新面做的。", { weekday: [6] }),
    mo("boathouse_paint", "people", "boathouse", 840, 1020, "🖌️", "Painting the boathouse", "帮忙刷船屋",
      "Blue paint on the door, and on you.", "门刷成了蓝色，你身上也是。", { weekday: [1, 4] , stay: 30 }),
    mo("boathouse_rain", "sound", "boathouse", 600, 1080, "🌧️", "Rain on a tin roof", "铁皮顶上的雨",
      "Loud, close, and somehow very calm.", "又响又近，却特别安心。", { weather: ["rain"], stay: 20 }),
    mo("bridge_sticks", "sight", "oldbridge", 780, 960, "🪵", "Racing sticks off the bridge", "桥上丢树枝",
      "Yours wins. You tell nobody, but you know.", "你的赢了。没告诉谁，但你知道。", { weather: CLEAR }),
    mo("bridge_fog", "quiet", "oldbridge", 300, 600, "🌁", "The bridge in fog", "雾中的老桥",
      "Both banks vanish. Only the bridge is left.", "两岸都不见了，只剩一座桥。", { weather: ["fog"], stay: 20 }),
    mo("kingfisher", "sight", "oldbridge", 420, 540, "💙", "A flash of kingfisher", "翠鸟一闪",
      "Blue, there, gone.", "一抹蓝，在那儿，没了。", { rare: { every: 3, offset: 0 } }),
    mo("heron_fishing", "quiet", "heronpool", 360, 480, "🪿", "The heron fishing", "苍鹭捕鱼",
      "You both stand still for twenty minutes.", "你们俩一动不动站了二十分钟。", { stay: 20 }),
    mo("frogs_rain", "sound", "heronpool", 1020, 1200, "🐸", "Frogs in the rain", "雨中蛙鸣",
      "A hundred frogs, one opinion.", "一百只青蛙，一个意见。", { weather: ["rain"] }),
    mo("blackberries", "taste", "heronpool", 720, 900, "🫐", "Blackberries by the water", "水边黑莓",
      "Purple fingers, no regrets.", "手指紫了，一点不后悔。"),
    mo("otters", "sight", "heronpool", 1080, 1170, "🦦", "Otters at play", "水獭嬉戏",
      "Two otters, one fish, a lot of splashing.", "两只水獭，一条鱼，好多水花。", { rare: { every: 4, offset: 2 } }),

    /* ---------------- islands (13) ---------------- */
    mo("seals_asleep", "sight", "seal_rocks", 660, 900, "🦭", "Seals asleep on the rocks", "晒太阳的海豹",
      "Fat, warm, and snoring.", "胖乎乎，暖洋洋，还打呼。", { tide: "low", weather: ["sun", "cloud"] }),
    mo("seal_song", "sound", "seal_rocks", 1020, 1170, "🎶", "Seals singing", "海豹唱歌",
      "A long, wobbly song across the water.", "一支长长的、颤颤的歌飘过海面。"),
    mo("dawn_crossing", "quiet", "isle_dock", 330, 420, "🌫️", "A dawn crossing", "黎明渡海",
      "Oars, breath, and nothing else.", "桨声，呼吸，别无其他。"),
    mo("crab_lines", "people", "isle_dock", 600, 780, "🦀", "Crab lines off the dock", "码头钓螃蟹",
      "The island kids show you the knot.", "岛上的孩子教你打结。"),
    mo("fish_soup", "taste", "isle_dock", 720, 840, "🍜", "Fish soup at the dock", "码头鱼汤",
      "Whatever came in this morning, in a bowl.", "早上捞到什么，碗里就是什么。"),
    mo("dolphins", "sight", "isle_dock", 540, 720, "🐬", "Dolphins in the wake", "船尾的海豚",
      "They race the boat and let you win.", "它们和船赛跑，让你赢了。", { rare: { every: 3, offset: 2 } }),
    mo("perfect_shell", "sight", "shell_beach", 300, 1260, "🐚", "A perfect shell", "完美的贝壳",
      "Not a chip on it. You put it back.", "一点缺口都没有。你又放回去了。", { tide: "low" }),
    mo("shell_lunch", "taste", "shell_beach", 690, 840, "🥪", "Lunch on the shell beach", "贝壳滩午餐",
      "Sand in the sandwich. Still the best one.", "三明治里有沙，还是最好吃的。"),
    mo("sun_sleep", "quiet", "shell_beach", 780, 960, "😴", "Asleep in the sun", "在阳光下睡着",
      "Hat over your face, waves keeping time.", "草帽盖着脸，海浪替你数拍子。", { weather: ["sun"], needs: { gear: ["hat"] }, stay: 40, pad: 0 }),
    mo("keeper_stories", "people", "lighthouse_isle", 840, 1020, "👴", "The last keeper's stories", "最后的守塔人",
      "Storms, ships, and one very brave cat.", "风暴，船，还有一只很勇敢的猫。", { stay: 20 }),
    mo("hale_seventh_beam", "sight", "lighthouse_isle", 1140, 1260, "🌟", "The seventh beam", "第七道光",
      "Count to seven. The sea lights up silver.", "数到七，海面亮成银色。", { needs: { person: { keeper: 2 }, gear: ["lantern"] } }),
    mo("two_lights", "sight", "lighthouse_isle", 1140, 1230, "💡", "Both lighthouses at once", "双塔同亮",
      "Town's light and the island's, nodding to each other.", "小镇的灯和岛上的灯，互相点头。", { needs: { gear: ["lantern"] } }),
    mo("chapel_bell", "sound", "isle_chapel", 705, 750, "🔔", "The chapel bell", "小教堂的钟",
      "Rung by hand, a little off-beat.", "手敲的钟，节拍有点乱。", { pad: 0 }),
    mo("chapel_pew", "quiet", "isle_chapel", 600, 780, "🕯️", "A pew to yourself", "独享一排长椅",
      "Cool stone, warm light, no one asks anything.", "石头凉，光很暖，没人问你什么。", { weather: ["rain", "fog", "cloud"], stay: 30 }),
    mo("choir", "sound", "isle_chapel", 1020, 1110, "🎼", "Choir practice", "唱诗班练习",
      "Six voices, one wrong note, all lovely.", "六个声音，一个跑调，都很好听。", { weekday: [3], rare: { every: 2, offset: 0 } })
  ];

  var BY_ID = {};
  for (var i = 0; i < MOMENTS.length; i++) BY_ID[MOMENTS[i].id] = MOMENTS[i];

  /* ---------------- helpers ---------------- */
  function T(en, zh) { return { en: en, zh: zh }; }
  function arr(x) { return Array.isArray(x) ? x : x == null ? [] : (typeof x.forEach === "function" && typeof x !== "string") ? Array.from(x) : [x]; }
  function has(list, v) { return arr(list).indexOf(v) >= 0; }
  function get(m) { return typeof m === "string" ? BY_ID[m] || null : m || null; }
  function pad(n) { return n < 10 ? "0" + n : "" + n; }
  function fmt(t) { t = Math.round(t); var h = Math.floor(t / 60) % 24; if (h < 0) h += 24; return h + ":" + pad(((t % 60) + 60) % 60); }
  function nameOfWeather(id) { for (var i = 0; i < WEATHERS.length; i++) if (WEATHERS[i].id === id) return WEATHERS[i].name; return T(id, id); }
  function joinT(list, sepEn, sepZh) {
    return T(list.map(function (x) { return x.en; }).join(sepEn), list.map(function (x) { return x.zh; }).join(sepZh));
  }

  /* ---------------- RNG and day context ---------------- */
  function hashSeed(seed) {
    if (typeof seed === "number" && isFinite(seed)) return seed >>> 0;
    var str = String(seed == null ? "" : seed), h = 2166136261;
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function mulberry32(a) {
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = Math.imul(a ^ (a >>> 15), a | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function dayRng(seed, dayIndex, salt) {
    var h = hashSeed(seed) ^ Math.imul((dayIndex | 0) + 1, 0x9E3779B1) ^ Math.imul(salt | 0, 0x85EBCA6B);
    h = Math.imul(h ^ (h >>> 16), 0x7FEB352D); h = Math.imul(h ^ (h >>> 15), 0x846CA68B); h ^= h >>> 16;
    var r = mulberry32(h >>> 0); r(); return r;
  }
  function rawWeather(seed, d) {
    if (d === 0) return "sun";
    if (d < 0) return null;
    var r = dayRng(seed, d, 1)(), tot = 0, i;
    for (i = 0; i < WEATHERS.length; i++) tot += WEATHERS[i].weight;
    r *= tot;
    for (i = 0; i < WEATHERS.length; i++) { r -= WEATHERS[i].weight; if (r < 0) return WEATHERS[i].id; }
    return WEATHERS[WEATHERS.length - 1].id;
  }
  /* Tides: two lows a day, 745 min apart (12 h 25 min), so they arrive about 50 min later
   * each day. Day 0's first daytime low is centred on 12:00, giving 11:00-13:00. Each tide
   * window is 120 min; highs sit halfway between lows. Windows are clipped to the day. */
  var TIDE_PERIOD = 745, TIDE_HALF = 60, TIDE_BASE = 720;
  function tidesFor(dayIndex) {
    var start = dayIndex * 1440, end = start + 1440, out = [];
    var k0 = Math.floor((start - TIDE_BASE - TIDE_PERIOD) / TIDE_PERIOD);
    for (var k = k0; k < k0 + 6; k++) {
      var low = TIDE_BASE + k * TIDE_PERIOD, high = low + TIDE_PERIOD / 2;
      [[low, "low"], [high, "high"]].forEach(function (p) {
        var a = Math.round(p[0] - TIDE_HALF), b = Math.round(p[0] + TIDE_HALF);
        if (b > start && a < end) out.push({ kind: p[1], from: Math.max(0, a - start), to: Math.min(1440, b - start) });
      });
    }
    out.sort(function (x, y) { return x.from - y.from; });
    return out;
  }
  function dayContext(seed, dayIndex) {
    var d = Math.max(0, Math.floor(+dayIndex || 0));
    var r = dayRng(seed, d, 2);
    var phase = 2 * Math.PI * d / 28;
    var sunrise = d === 0 ? 350 : Math.round(352 + 14 * Math.sin(phase) + (r() * 10 - 5));
    var sunset = d === 0 ? 1170 : Math.round(1158 - 22 * Math.sin(phase) + (r() * 10 - 5));
    return {
      dayIndex: d, week: Math.floor(d / 7), weekday: d % 7,
      weather: rawWeather(seed, d), prevWeather: rawWeather(seed, d - 1),
      sunrise: sunrise, sunset: sunset, tides: tidesFor(d)
    };
  }
  /* A surprise may change the weather mid-day: ctx.shower = {from} (rain) or
   * ctx.weatherChange = {from, to}. Mutating ctx.weather directly also works. */
  function weatherAt(ctx, t) {
    if (!ctx) return null;
    var c = ctx.weatherChange;
    if (c && t != null && t >= c.from) return c.to;
    if (ctx.shower && t != null && t >= ctx.shower.from) return ctx.shower.to || "rain";
    return ctx.weather;
  }
  function tideAt(ctx, t) {
    var ts = arr(ctx && ctx.tides);
    for (var i = 0; i < ts.length; i++) if (t >= ts[i].from && t < ts[i].to) return ts[i].kind;
    return null;
  }

  /* ---------------- availability ---------------- */
  /* Effective time windows today: [from,to] intersected with the right tide windows. */
  function windows(m, ctx) {
    m = get(m); if (!m) return [];
    if (!m.tide) return [[m.from, m.to]];
    var out = [];
    arr(ctx && ctx.tides).forEach(function (w) {
      if (w.kind !== m.tide) return;
      var a = Math.max(m.from, w.from), b = Math.min(m.to, w.to);
      if (b - a >= (m.stay || 10)) out.push([a, b]);
    });
    return out;
  }
  function gotMoment(progress, id, today) {
    var ms = progress && progress.moments;
    if (ms && Object.prototype.hasOwnProperty.call(ms, id)) return true;
    return has(today, id);
  }
  function personMet(progress, id) {
    var p = progress && progress.people && progress.people[id];
    return p ? arr(p.met).length : 0;
  }
  function personName(id) {
    var W = root.LongWayWorld, ps = W && W.people;
    for (var i = 0; ps && i < ps.length; i++) if (ps[i].id === id && ps[i].name) return ps[i].name;
    return T("someone", "某人");
  }
  function weekdayList(days) {
    var d = arr(days).slice().sort(function (x, y) { return x - y; });
    /* a run of 3+ days in a row reads as a range: "Monday to Friday" / "周一至周五" */
    if (d.length >= 3 && d[d.length - 1] - d[0] === d.length - 1 && WEEKDAYS[d[0]] && WEEKDAYS[d[d.length - 1]]) {
      var a = WEEKDAYS[d[0]], z = WEEKDAYS[d[d.length - 1]];
      return T(a.en + " to " + z.en, a.zh + "至" + z.zh);
    }
    return joinT(d.map(function (x) { return WEEKDAYS[x] || T(String(x), String(x)); }), ", ", "、");
  }
  /* Conditions that don't depend on the minute (rare week, weekday, needs, yesterday). */
  function dayCheck(m, ctx, progress, today) {
    if (m.rare && (ctx.week % m.rare.every) !== m.rare.offset) return T("Not this week", "这周没有");
    if (m.weekday && !has(m.weekday, ctx.weekday)) return T("Only on " + weekdayList(m.weekday).en, "只在" + weekdayList(m.weekday).zh);
    var n = m.needs || {}, g = arr(progress && progress.gear), i;
    var ng = arr(n.gear);
    for (i = 0; i < ng.length; i++) if (!has(g, ng[i])) { var gn = GEAR_NAMES[ng[i]] || T(ng[i], ng[i]); return T("Needs " + gn.en, "需要" + gn.zh); }
    /* a moment that gives you a piece of gear happens once: not again after you own it */
    var gg = m.grants && m.grants.gear;
    if (gg && has(g, gg)) { var hn = GEAR_NAMES[gg] || T(gg, gg); return T("You already have the " + hn.en.toLowerCase(), "你已经有" + hn.zh + "了"); }
    var nm = arr(n.moment);
    for (i = 0; i < nm.length; i++) if (!gotMoment(progress, nm[i], today)) {
      var pm = BY_ID[nm[i]], pn = pm ? pm.name : T(nm[i], nm[i]);
      return T("First: " + pn.en, "先去：" + pn.zh);
    }
    var unlocked = has(progress && progress.unlocked, m.id) || has(progress && progress.unlockedMoments, m.id);
    if (n.person && !unlocked) for (var pid in n.person) if (Object.prototype.hasOwnProperty.call(n.person, pid)) {
      if (personMet(progress, pid) < n.person[pid]) {
        var who = personName(pid);
        return T("Get to know " + who.en + " first", "先和" + who.zh + "熟悉一些");
      }
    }
    if (m.prevWeather && !has(m.prevWeather, ctx.prevWeather)) {
      return T("Only the day after " + joinT(m.prevWeather.map(nameOfWeather), " or ", "或").en.toLowerCase(),
        "只在" + joinT(m.prevWeather.map(nameOfWeather), " or ", "或").zh + "之后的一天");
    }
    return null;
  }
  function available(m, ctx, t, progress, today) {
    m = get(m);
    if (!m || !ctx) return { ok: false, reason: T("Unknown moment", "没有这个时刻") };
    var why = dayCheck(m, ctx, progress, today);
    if (why) return { ok: false, reason: why };
    if (m.weather && !has(m.weather, weatherAt(ctx, t))) {
      return { ok: false, reason: T("Only when " + joinT(m.weather.map(nameOfWeather), " or ", "或").en.toLowerCase(),
        "只在" + joinT(m.weather.map(nameOfWeather), " or ", "或").zh + "时") };
    }
    var stay = m.stay || 10, ws = windows(m, ctx);
    if (!ws.length) return { ok: false, reason: m.tide ? T("Not at this tide today", "今天潮水不对") : T("Not today", "今天没有") };
    for (var i = 0; i < ws.length; i++) if (t >= ws[i][0] && t + stay <= ws[i][1]) return { ok: true, reason: T("Just in time", "刚好赶上") };
    /* APPEAL 0654d558: inside the window but too late for the stay is not "too late, it ended": say what is short */
    for (i = 0; i < ws.length; i++) if (t >= ws[i][0] && t < ws[i][1]) {
      return { ok: false, reason: T("Not enough time left: it takes " + stay + " min, ends " + fmt(ws[i][1]),
        "时间不够了：要" + stay + "分钟，" + fmt(ws[i][1]) + "就结束") };
    }
    var next = null;
    for (i = 0; i < ws.length; i++) if (ws[i][0] > t && (next === null || ws[i][0] < next[0])) next = ws[i];
    if (next) return { ok: false, reason: T("Too early, from " + fmt(next[0]), "太早了，" + fmt(next[0]) + "开始") };
    var last = ws[ws.length - 1];
    return { ok: false, reason: T("Too late, it ended at " + fmt(last[1]), "来晚了，" + fmt(last[1]) + "就结束了") };
  }
  /* Minutes to wait at the place from arrival t until the moment can be caught, or -1. */
  function waitTime(m, ctx, t, progress, today) {
    m = get(m); if (!m || !ctx || dayCheck(m, ctx, progress, today)) return -1;
    var stay = m.stay || 10, ws = windows(m, ctx);
    for (var i = 0; i < ws.length; i++) {
      var a = Math.max(t, ws[i][0]);
      if (a + stay <= ws[i][1] && (!m.weather || has(m.weather, weatherAt(ctx, a)))) return a - t;
    }
    return -1;
  }
  /* Moments possible today ignoring the clock (weather at the day's start), with windows. */
  function forDay(ctx, progress, today) {
    var out = [];
    MOMENTS.forEach(function (m) {
      if (dayCheck(m, ctx, progress, today)) return;
      if (m.weather && !has(m.weather, ctx.weather)) return;
      var ws = windows(m, ctx);
      if (ws.length) out.push({ id: m.id, moment: m, windows: ws });
    });
    return out;
  }
  function atPlace(placeId) { return MOMENTS.filter(function (m) { return m.place === placeId; }); }
  function zoneOf(m) { m = get(m); var p = m && PLACES[m.place]; return p ? p[0] : null; }

  /* ---------------- score ---------------- */
  /* caught: array of ids or {id, first}. firsts (optional): ids or Set of first-ever catches.
   * points = sum(10, or 20 when first-ever) + 5 per distinct sense + 20 if perfect.
   * perfect = home by sunset with 3+ moments. */
  function scoreDay(caught, ctx, homeBySunset, firsts) {
    var fs = arr(firsts), senses = {}, points = 0, n = 0;
    SENSES.forEach(function (s) { senses[s.id] = 0; });
    arr(caught).forEach(function (c) {
      var id = typeof c === "string" ? c : c && c.id, m = BY_ID[id];
      if (!m) return;
      n++;
      senses[m.sense]++;
      var first = (c && typeof c === "object" && c.first) || has(fs, id);
      points += first ? 20 : 10;
    });
    var distinct = 0, top = null;
    SENSES.forEach(function (s) { if (senses[s.id]) { distinct++; if (!top || senses[s.id] > senses[top]) top = s.id; } });
    points += 5 * distinct;
    var perfect = !!homeBySunset && n >= 3;
    if (perfect) points += 20;
    var title;
    if (!n) title = T("A slow day", "慢悠悠的一天");
    else if (distinct === 5) title = T("A day for every sense", "五感俱全的一天");
    else if (perfect) title = T("A perfect day", "完美的一天");
    else title = {
      sight: T("A day of looking", "看风景的一天"), sound: T("A day of listening", "听声音的一天"),
      taste: T("A tasty day", "好吃的一天"), people: T("A day in good company", "有人作伴的一天"),
      quiet: T("A quiet day", "安安静静的一天")
    }[top];
    return { points: points, senses: senses, perfect: perfect, title: title, count: n, distinct: distinct };
  }

  /* ---------------- hint ---------------- */
  var mapPlaces = null;
  function placeName(id) {
    if (mapPlaces === null) {
      mapPlaces = {};
      try { var LM = root.LongWayMap; if (LM && LM.create) mapPlaces = LM.create().places || {}; } catch (e) { mapPlaces = {}; }
    }
    /* English uses our "the ..." phrasing; Chinese follows the map's tile name when it has one. */
    var p = mapPlaces[id], c = PLACES[id], mn = p && p.name;
    var en = c ? c[1] : mn && mn.en ? mn.en : id;
    var zh = mn && mn.zh ? mn.zh : c ? c[2] : id;
    return T(en, zh);
  }
  function timeWord(t) {
    if (t < 360) return T("Before sunrise", "日出前");
    if (t < 480) return T("At dawn", "清晨");
    if (t < 660) return T("In the morning", "上午");
    if (t < 840) return T("Around noon", "中午前后");
    if (t < 1020) return T("In the afternoon", "午后");
    if (t < 1140) return T("Toward evening", "傍晚");
    if (t < 1230) return T("At dusk", "黄昏");
    return T("At night", "夜里");
  }
  function hint(m) {
    m = get(m); if (!m) return T("", "");
    var tw = m.to - m.from > 600 ? T("Any time", "任何时候") : timeWord(m.from), pn = placeName(m.place);
    var near = pn.en === "home" ? "at home" : "by " + pn.en;
    var en = tw.en + ", " + near, zh = tw.zh + "，" + pn.zh + (m.place === "home" ? "" : "边");
    var extra = [];
    if (m.weather) extra.push(T(joinT(m.weather.map(nameOfWeather), " or ", "或").en.toLowerCase(), joinT(m.weather.map(nameOfWeather), " or ", "或").zh));
    if (m.prevWeather) extra.push(T("after " + joinT(m.prevWeather.map(nameOfWeather), " or ", "或").en.toLowerCase(), joinT(m.prevWeather.map(nameOfWeather), " or ", "或").zh + "后"));
    if (m.tide) extra.push(T(TIDES[m.tide].name.en.toLowerCase(), TIDES[m.tide].name.zh));
    if (m.weekday) extra.push(weekdayList(m.weekday));
    if (m.rare) extra.push(T("some weeks only", "只在某些周"));
    arr(m.needs && m.needs.gear).forEach(function (g) { var gn = GEAR_NAMES[g] || T(g, g); extra.push(T("with " + gn.en, "带上" + gn.zh)); });
    arr(m.needs && m.needs.moment).forEach(function (id) { var pm = BY_ID[id]; if (pm) extra.push(T("after " + pm.name.en, "「" + pm.name.zh + "」之后")); });
    var np = m.needs && m.needs.person;
    if (np) for (var pid in np) if (Object.prototype.hasOwnProperty.call(np, pid)) { var who = personName(pid); extra.push(T("a friend's secret: " + who.en, who.zh + "的小秘密")); }
    if (extra.length) { en += " · " + extra.map(function (x) { return x.en; }).join(", "); zh += "（" + extra.map(function (x) { return x.zh; }).join("，") + "）"; }
    return T(en, zh);
  }

  /* ---------------- reveal ---------------- */
  /* Turn a reveal grant into tile coords [[x,y],...] using map.hiddenSpots. */
  function revealTargets(map, momentOrGrant) {
    var m = get(momentOrGrant), g = m && m.grants ? m.grants : momentOrGrant, mid = m && m.id;
    if (!g || g.reveal == null) return [];
    var r = g.reveal;
    if (Array.isArray(r)) return typeof r[0] === "number" ? [[r[0], r[1]]] : r.map(function (p) { return [p[0], p[1]]; });
    var out = [];
    arr(map && map.hiddenSpots).forEach(function (s) {
      var by = s.revealedBy || {};
      if ((mid && by.moment === mid) || s.place === r || by.place === r || by.reveal === r) out.push([s.x, s.y]);
    });
    var pl = map && map.places && map.places[r];
    if (pl) arr(map.hiddenSpots).forEach(function (s) {
      var d = Math.abs(s.x - pl.x) + Math.abs(s.y - pl.y);
      if (d <= 2 && !out.some(function (o) { return o[0] === s.x && o[1] === s.y; })) out.push([s.x, s.y]);
    });
    return out;
  }

  var GRANTS = {};
  MOMENTS.forEach(function (m) { if (m.grants && m.grants.gear) GRANTS[m.grants.gear] = m.id; });

  return {
    MOMENTS: MOMENTS, SENSES: SENSES, WEATHERS: WEATHERS, TIDES: TIDES, WEEKDAYS: WEEKDAYS,
    PLACES: PLACES, GEAR_NAMES: GEAR_NAMES, GEAR_GRANTS: GRANTS, WAKE: 300,
    byId: function (id) { return BY_ID[id] || null; },
    all: function () { return MOMENTS.slice(); },
    atPlace: atPlace, zoneOf: zoneOf, fmt: fmt,
    hashSeed: hashSeed, mulberry32: mulberry32,
    dayContext: dayContext, weatherAt: weatherAt, tideAt: tideAt, weatherName: nameOfWeather,
    windows: windows, available: available, waitTime: waitTime, forDay: forDay,
    scoreDay: scoreDay, hint: hint, revealTargets: revealTargets
  };
})();
(typeof window !== "undefined" ? window : globalThis).LongWayMoments = LongWayMomentsApi;
