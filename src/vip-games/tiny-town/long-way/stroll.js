/* Follow Your Nose (跟着鼻子走): the real-time stroll engine.
   Pure logic, no DOM. Plain script; also loads in node through vm.runInContext.
   Needs LongWayMap, LongWayMoments and LongWayWorld (looked up when called).

   P (progress) and S (the day) are plain JSON. Given the same P, the same inputs and the
   same sequence of tick(dt) calls, the result is identical (no Math.random, no Date).

   Time: game minutes since midnight. 20 s of real time = 1 game hour. A tile step costs
   stepCost/4 game minutes. Hold Sit and gaze (not while walking) for x6 (x9 with the blanket). */
var LongWayStrollApi = (function () {
  'use strict';

  /* ---------- tuning constants ---------- */
  var REAL_MS_PER_MIN = 20000 / 60;
  var GAZE = 6, GAZE_BLANKET = 9;
  var WALK_RATE = 2.25; // checker 02f3b693 then stranger 6b5a77f0 (zh: "the pace drags"): a step takes 4/9 of the real time (game minutes per step unchanged)
  var DAY_START = 300, NOON = 720;
  var LATE_END = 1380, LATE_END_LANTERN = 1439;
  var LANTERN_MIN = 90, LANTERN_BONUS = 30, LATE_STEP_MUL = 2;
  var STEP_DIV = 4, MIN_STEP = 0.5;
  var MAX_DT = 250, CHUNK = 1;
  // Savour ring length = stay x SAVOUR_MUL + SAVOUR_PAD game minutes; once started, the ring keeps filling past
  // the moment's window. Balance (lw-stroll-test bot, 30 days x 3 seeds): the bare stay gave 12 savours a day.
  // Q1 audit: rings were 95 game min (32 s standing). Now stay + 20: a usual 40-min stay rings for 60 min (about 20 s standing, 3 s gazing).
  var SAVOUR_MUL = 1, SAVOUR_PAD = 20;
  // Combo: the next savour must START within COMBO_GAP game minutes of the END of the last savour (walking time, not ring time)
  // AND be a different sense from the last one (a chain of variety, so a combo is a choice, not automatic).
  // Points grow with the combo up to COMBO_PTS_MAX.
  // tt-7 daily chain goal (director APPROVED with 2 changes): from day 2 one chain goal a day; a hit pays GOAL_PTS,
  // the day's postcard, and tomorrow starts at x2 (a carry: the first moment within COMBO_GAP of waking continues it)
  var GOAL_PTS = 50;
  // tt-7 core loop (director APPROVED Addendum tt-7 with 4 changes): every moment is a choice. Time is spent only by
  // choices: standing still costs nothing; walks and committed holds spend exactly the minutes shown. At a live moment
  // the player picks one priced way (slow / snap / share), holds it, and the release commits it (below EARLY_MIN cancels).
  var CHOICE = true, SNAP_MIN = 10, SNAP_PTS = 10, SHARE_MIN = 30, SHARE_PTS = 5;
  function setChoiceClock(on) { CHOICE = !!on; }
  function goalFor(dayIndex) { return dayIndex < 1 ? 0 : dayIndex < 6 ? 3 : 4; } // first-play fix T4: the hidden goal stays ×3 until the chain is taught (day 6) and on that day; ×4 from day 7. x5 from day 5 was planned; the chain bot missed it on 4 of 87 days, and the goal must always be reachable
  var COMBO_GAP = 90, COMBO_PTS_MAX = 5, PTS_BASE = 10, PTS_NEW_SENSE = 5, FIRST_MUL = 2;
  var CUE_LEAD = 60, CUE_LEAD_Y = 120, CUE_FADE = 0.2, CUE_MIN = 0.2, CUE_Y_BOOST = 0.2;
  // a cue that is still coming (even yesterday's, with its boost) stays below a live one, so the moment you can savour
  // right now leads the cue line (hook: each morning opens on its first-light moment, not on a wait at the bakery)
  var CUE_COMING_MAX = 0.9;
  // A cue counts as seen-but-skipped only if you came within SEEN_R tiles while it was live; tomorrow keeps the nearest TOMORROW_MAX.
  var SEEN_R = 2, SIGHT_R = 7, TOMORROW_MAX = 3;
  // The lantern bonus needs a real day out: home while the lanterns are lit, with LANTERN_MIN_SAVOURS or more moments savoured.
  var LANTERN_MIN_SAVOURS = 2;
  // GAMEPLAY-PLAN (c), director B1: day 1 cannot be lost. Time waits while you walk until you have savoured WAIT_N
  // moments (the first ones wait for you), and the lanterns stay lit until you are home (no late end on day 1).
  // Director build note B3: the race home starts on day 3, so days 1-2 keep the lanterns lit until you are home; day 2
  // still waits for your first 2 moments while you walk (WAIT_BY_DAY), then the clock runs as usual.
  // First-play fix T4 (one new rule a day): day 3 the lanterns go out (the race home), day 4 steps cost double after
  // they go out (LATE_STEP_DAY), day 5 the gold arc and day 6 the chain (stroll-ui.js), day 7 the walk clock stops waiting.
  var WAIT_N = 3, WAIT_BY_DAY = [3, 2, 2, 2, 2, 2], LATE_STEP_DAY = 3, CHAIN_DAY = 5;
  function day1(S) { return !!S && S.dayIndex <= 1; }
  function walkWaits(S) { return !!S && (S.caught || []).length < (WAIT_BY_DAY[S.dayIndex] || 0); }
  var INVITE_STAY = 20, DAY_POSTCARD_MIN = 5;
  // Appeal (progression): something opens every two days. Day 3 (dayIndex 2) Bo offers his old rowboat (the Outer Isles
  // from day 4), the Hills Beyond open on day 5 and River Bend on day 7. The map piece and the mill's boat still open them early.
  var ZONE_BY_DAY = { hills: 4, river: 6 }; // dayIndex 4 = day 5, dayIndex 6 = day 7
  var BOAT_INVITE_DAY = 2; // dayIndex 2 = day 3: Bo's invitation gives the rowboat
  var BOAT_ASK_AGAIN = 2; // Bo asks again on the next 2 days (days 4 and 5) while you have no boat
  // the schedule the evening card looks ahead to (open: the first dayIndex you can walk there)
  var ZONE_PLAN = [{ zone: 'islands', open: BOAT_INVITE_DAY + 1, via: 'ferry' }, { zone: 'hills', open: ZONE_BY_DAY.hills }, { zone: 'river', open: ZONE_BY_DAY.river }];
  var ZONE_HINT = {
    hills: T('Through the rail tunnel. Opens on day 5, sooner with the old map piece', '穿过铁路隧道。第5天开放，找到旧地图残片会更早'),
    river: T('Over the old bridge. It reopens on day 7', '走老石桥过河。第7天修好'),
    islands: T('Across the sea. You need a rowboat; Bo the boatman, at the pier, may lend you his old one from day 3', '在海的那边。要有一条小船，船夫阿波在栈桥边，从第3天起可能把他的旧船借给你')
  };
  function T(en, zh) { return { en: en, zh: zh }; }
  var EVENT_CAP = 40, JOURNAL_CAP = 400;
  var DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

  function G() { return typeof window !== 'undefined' ? window : globalThis; }
  function MP() { return G().LongWayMap; }
  function MO() { return G().LongWayMoments; }
  function WD() { return G().LongWayWorld || { gear: [], people: [], favours: {} }; }
  function has(a, x) { return !!a && a.indexOf(x) >= 0; }
  function clone(x) { return x == null ? x : JSON.parse(JSON.stringify(x)); }
  function fmt(t) { t = Math.floor(t + 1e-6); var h = Math.floor(t / 60), m = t % 60; return h + ':' + (m < 10 ? '0' : '') + m; }
  function manhattan(a, b) { return Math.abs(a.x - b.x) + Math.abs(a.y - b.y); }

  /* ---------- caches (map and moments never change at runtime) ---------- */
  var MC = null;
  function mapc() {
    var Mp = MP();
    if (MC && MC.src === Mp) return MC;
    var m = Mp.create();
    MC = { src: Mp, map: m, home: { x: m.home.x, y: m.home.y } };
    return MC;
  }
  var MM = null;
  function momc() {
    var Mo = MO();
    if (MM && MM.src === Mo) return MM;
    var list = Mo.MOMENTS || Mo.all(), byId = {}, byPlace = {};
    list.forEach(function (m) { byId[m.id] = m; (byPlace[m.place] = byPlace[m.place] || []).push(m); });
    MM = { src: Mo, list: list, byId: byId, byPlace: byPlace };
    return MM;
  }
  function personDef(id) { var p = WD().people || []; for (var i = 0; i < p.length; i++) if (p[i].id === id) return p[i]; return null; }
  function placeAt(x, y) { return MP().placeAt(mapc().map, x, y); }
  function placeXY(id) { return mapc().map.places[id] || null; }

  /* ---------- seeded rng ---------- */
  function rngFor(seed, dayIndex, salt) {
    var Mo = MO();
    var h = (Mo.hashSeed(seed) ^ Math.imul((dayIndex | 0) + 1, 0x9E3779B1) ^ Math.imul(salt | 0, 0x85EBCA6B)) >>> 0;
    h = Math.imul(h ^ (h >>> 16), 0x7FEB352D) >>> 0;
    var r = Mo.mulberry32(h >>> 0); r(); return r;
  }

  /* ---------- progress ---------- */
  // You know your own town: the first morning shows every town tile; the other districts start in mist.
  function townFog(map) {
    var f = MP().fogFresh(map).split('');
    for (var y = 0; y < map.h; y++) for (var x = 0; x < map.w; x++) {
      var tl = MP().tileAt(map, x, y);
      if (tl && tl.zone === 'town') f[y * map.w + x] = '1';
    }
    return f.join('');
  }
  function newGame(seed) {
    var mc = mapc();
    return {
      v: 1, seed: seed == null ? 'nose' : seed, dayIndex: 0, gear: [], zones: ['town'], moments: {}, catches: {},
      people: {}, revealed: [], fog: townFog(mc.map), postcards: [], yesterday: [], journal: [],
      best: 0, days: 0, invites: { last: null, done: {} },
      /* extra fields */ unlocked: [], favours: {}, favourDay: null, pendingGear: [], quests: {}
    };
  }
  function norm(P) {
    P.gear = P.gear || []; P.zones = P.zones || ['town']; P.moments = P.moments || {}; P.catches = P.catches || {};
    P.people = P.people || {}; P.revealed = P.revealed || []; P.postcards = P.postcards || [];
    P.yesterday = P.yesterday || []; P.journal = P.journal || []; P.invites = P.invites || { last: null, done: {} };
    P.invites.done = P.invites.done || {}; P.unlocked = P.unlocked || []; P.favours = P.favours || {};
    P.pendingGear = P.pendingGear || []; P.quests = P.quests || {};
    if (typeof P.fog !== 'string') P.fog = townFog(mapc().map);
    P.best = P.best || 0; P.days = P.days || 0; P.dayIndex = P.dayIndex || 0;
    return P;
  }

  /* ---------- zones ---------- */
  function openZones(P) {
    var z = ['town'], d = P.dayIndex || 0, g = P.gear || [], pz = P.zones || [];
    if (has(pz, 'hills') || has(g, 'mappiece') || d >= ZONE_BY_DAY.hills) z.push('hills');
    if (has(pz, 'river') || d >= ZONE_BY_DAY.river) z.push('river');
    if (has(pz, 'islands') || has(g, 'boat')) z.push('islands');
    return z;
  }
  // Writes newly open zones into P.zones; returns the new ids.
  function syncZones(P) {
    var out = [];
    openZones(P).forEach(function (id) { if (!has(P.zones, id)) { P.zones.push(id); out.push(id); } });
    return out;
  }
  function gearNow(S, P) {
    var g = (P.gear || []).slice();
    (S.tempGear || []).forEach(function (x) { if (!has(g, x)) g.push(x); });
    return g;
  }
  function zonesToday(S, P) {
    var z = openZones(P);
    if (has(gearNow(S, P), 'boat') && !has(z, 'islands')) z.push('islands');
    return z;
  }
  function mapCtx(S, P, t) {
    if (t == null) t = S.t;
    return { gear: new Set(gearNow(S, P)), night: t >= S.ctx.sunset, weather: MO().weatherAt(S.ctx, t),
      openZones: new Set(zonesToday(S, P)), revealed: new Set(P.revealed || []) };
  }
  function progressView(S, P) {
    return { gear: gearNow(S, P), moments: P.moments, people: P.people, unlocked: P.unlocked, zones: zonesToday(S, P), dayIndex: P.dayIndex };
  }
  function stepMinutes(S, P, x, y, t) {
    if (t == null) t = S.t;
    var c = MP().stepCost(mapc().map, x, y, mapCtx(S, P, t));
    if (!(c < Infinity)) return Infinity;
    c = c / STEP_DIV;
    if (t >= S.ctx.sunset + LANTERN_MIN && S.dayIndex >= LATE_STEP_DAY) c *= LATE_STEP_MUL;
    return Math.max(MIN_STEP, c);
  }
  function zoneName(id) {
    var zs = mapc().map.zones;
    for (var i = 0; i < zs.length; i++) if (zs[i].id === id) return zs[i];
    return null;
  }
  function whyBlocked(S, P, x, y) {
    var Mp = MP(), map = mapc().map, tile = Mp.tileAt(map, x, y);
    if (!tile) return T('That is the edge of the map.', '那边是地图的尽头。');
    if (!has(zonesToday(S, P), tile.zone)) {
      var z = zoneName(tile.zone);
      var hn = ZONE_HINT[tile.zone] || (z && z.hint);
      return z ? T(z.name.en + ' is not open yet. ' + hn.en + '.', z.name.zh + '还没开放。' + hn.zh + '。')
        : T('Not open yet.', '还没开放。');
    }
    if (tile.t === 'water') return T('Water. You would need a boat.', '是水面，要有船才行。');
    if (tile.t === 'rock') return T('Rocks. No way through.', '是岩石，过不去。');
    if (tile.t === 'reeds') return T('The reeds are too thick here.', '芦苇太密，钻不过去。');
    return T('You cannot go that way.', '那边走不过去。');
  }

  /* ---------- invitations ---------- */
  // Fallback spots in town when a resident's own schedule is out of reach today.
  var INVITE_SPOTS = {
    baker: { place: 'bakery', from: 360, to: 480 },
    postman: { place: 'postoffice', from: 540, to: 620 },
    fisherman: { place: 'pier', from: 690, to: 810 },
    painter: { place: 'station', from: 900, to: 1020 },
    ferry: { place: 'pier', from: 840, to: 960 },
    keeper: { place: 'lighthouse', from: 1020, to: 1110 }
  };
  var INVITE_TEXT = {
    baker: T('"The first loaves come out at dawn. Come by the bakery?"', '“天一亮第一炉面包就出炉，来面包房坐坐？”'),
    postman: T('"Walk part of my round with me? Meet me at {p} {w}."', '“陪我送一段信？{w}在{p}见。”'),
    fisherman: T('"Sit with me at {p} {w}. Bring nothing."', '“{w}来{p}陪我坐会儿，什么都不用带。”'),
    painter: T('"I\'m sketching at {p} {w}. Want to see what\'s past the tunnel?"', '“{w}我在{p}画画。想看看隧道那头吗？”'),
    painter2: T('"Come and find me at {p} {w}. The light is good."', '“{w}来{p}找我吧，光正好。”'),
    ferry: T('"My boat is at {p} {w}. Come along, I\'ll show you the river."', '“{w}我的船在{p}，一起去河湾看看？”'),
    ferry2: T('"Come down to {p} {w}. I\'ll sing you across."', '“{w}来{p}吧，我唱着歌送你过河。”'),
    ferryboat: T('"My old rowboat is tied at {p}. Come {w} and she is yours. The Outer Isles are a short row away."',
      '“我那条旧划艇拴在{p}。{w}来吧，船就归你了。外海小岛，划一会儿就到。”'),
    keeper: T('"Come find me at {p} {w}. The tea\'s on me."', '“{w}来{p}找我，我请你喝茶。”'),
    keeper2: T('"Come to {p} {w}. I have something to show you."', '“{w}来{p}，我有东西给你看。”')
  };
  function timeWord(t) {
    if (t < 420) return T('at dawn', '清晨');
    if (t < 690) return T('this morning', '上午');
    if (t < 810) return T('around noon', '中午');
    if (t < 1020) return T('this afternoon', '下午');
    return T('toward evening', '傍晚');
  }
  function placeNameT(id) {
    var Mo = MO(), c = Mo.PLACES && Mo.PLACES[id], p = placeXY(id);
    return T(c ? c[1] : (p ? p.name.en : id), p ? p.name.zh : (c ? c[2] : id));
  }
  function scheduleSpot(p, ctx, zones) {
    var out = null;
    (p.schedule || []).forEach(function (e) {
      if (out) return;
      if (e.weekday && !has(e.weekday, ctx.weekday)) return;
      if (e.weather && !has(e.weather, ctx.weather)) return;
      var pl = placeXY(e.place);
      if (!pl || !has(zones, pl.zone)) return;
      if (e.to - e.from < INVITE_STAY + 25) return;
      out = { place: e.place, from: e.from, to: e.to };
    });
    return out;
  }
  function boatOwned(P) { return has(P.gear, 'boat') || has(P.pendingGear, 'boat'); }
  function inviteReward(P, pid, zones) {
    var done = P.invites.done[pid] || 0, rec = P.people[pid], met = rec && rec.met ? rec.met.length : 0;
    var p = personDef(pid), st = p && p.steps && p.steps[met];
    // Bo's rowboat: from day 3 on, until you have a boat (it is yours from the next morning)
    if (pid === 'ferry' && P.dayIndex >= BOAT_INVITE_DAY && !boatOwned(P)) return { gear: 'boat', tomorrow: true };
    if (pid === 'painter' && done === 0 && !has(zones, 'hills')) return { zone: 'hills' };
    if (pid === 'ferry' && done === 0 && !has(zones, 'river')) return { zone: 'river' };
    if (pid === 'keeper' && done === 0) return { favour: 'boat' };
    if (pid === 'keeper' && !has(zones, 'islands')) return { zone: 'islands' };
    if (st && st.grant) return clone(st.grant);
    return { postcard: 'invite-' + pid + '-' + P.dayIndex };
  }
  function makeInvite(P, pid, ctx, zones) {
    var p = personDef(pid), spot = (P.dayIndex === 0 && pid === 'baker') ? null : scheduleSpot(p, ctx, zones);
    if (!spot) spot = clone(INVITE_SPOTS[pid]);
    var reward = inviteReward(P, pid, zones), key = pid;
    // the district-opening line only when the invitation really opens one
    if (INVITE_TEXT[pid + '2'] && !(reward.zone && reward.zone !== 'islands') && reward.favour !== 'boat') key = pid + '2';
    if (pid === 'ferry' && reward.gear === 'boat') key = 'ferryboat';
    var pl = placeXY(spot.place), pn = placeNameT(spot.place), w = timeWord(spot.from), tx = INVITE_TEXT[key];
    var short = p.name;
    var sub = function (s, lang) { return s.replace('{p}', pn[lang]).replace('{w}', w[lang]); };
    var en = sub(tx.en, 'en'), zh = sub(tx.zh, 'zh');
    zh = zh.replace(/^“(上午|中午|下午|傍晚|清晨)/, function (a, b) { return '“' + b; });
    return {
      person: pid, icon: p.icon, name: clone(p.name), place: spot.place, x: pl.x, y: pl.y, from: spot.from, to: spot.to,
      text: T(short.en + ': ' + en, short.zh + '：' + zh), reward: reward, need: INVITE_STAY
    };
  }
  function pickInvite(P, ctx, zones) {
    var people = WD().people || [];
    if (P.dayIndex === 0) return makeInvite(P, 'baker', ctx, zones);
    // day 3: Bo and the rowboat (chapter 1 ends on a new place); so not Bo on day 2. If you said no or missed him,
    // he asks again on days 4 and 5 (the boat is yours the next morning), so Iris's Shell Beach colour (due day 6)
    // stays within reach; after that he is one of the residents who come forward first until you take it
    if (P.dayIndex >= BOAT_INVITE_DAY && P.dayIndex <= BOAT_INVITE_DAY + BOAT_ASK_AGAIN && !boatOwned(P)) return makeInvite(P, 'ferry', ctx, zones);
    // tt-story-4 (director 05:11Z): Grandma Hale is met on her isle on day 4 (the story's chapter 2), so she does not invite before then
    var cands = people.filter(function (p) { return p.id !== P.invites.last && !(p.id === 'ferry' && P.dayIndex === BOAT_INVITE_DAY - 1) && !(p.id === 'keeper' && P.dayIndex <= BOAT_INVITE_DAY + 1); });
    var pref = cands.filter(function (p) {
      var rec = P.people[p.id], met = rec && rec.met ? rec.met.length : 0;
      if (p.id === 'ferry' && P.dayIndex >= BOAT_INVITE_DAY && !boatOwned(P)) return true; // Bo asks again until you take the boat
      return met < (p.steps || []).length && scheduleSpot(p, ctx, zones);
    });
    var pool = pref.length ? pref : cands;
    // residents whose invite opens a new district come forward first
    var weights = pool.map(function (p) {
      var rw = inviteReward(P, p.id, zones);
      return rw.zone || rw.favour === 'boat' || rw.gear === 'boat' ? 3 : 1;
    });
    var tot = weights.reduce(function (a, b) { return a + b; }, 0), r = rngFor(P.seed, P.dayIndex, 7)() * tot, i;
    for (i = 0; i < pool.length; i++) { r -= weights[i]; if (r < 0) break; }
    return makeInvite(P, pool[Math.min(i, pool.length - 1)].id, ctx, zones);
  }

  /* ---------- quests ---------- */
  // A resident with a want and a deadline per chapter (world.js quests). from/due are dayIndex; progress in P.quests[id].
  function questDefs() { return WD().quests || []; }
  function questFor(d) { var q = questDefs(); for (var i = 0; i < q.length; i++) if (d >= q[i].from && d <= q[i].due) return q[i]; return null; }
  function questRec(P, q) {
    P.quests = P.quests || {};
    return P.quests[q.id] || (P.quests[q.id] = { got: [], state: 'open' });
  }
  function questView(S, P) {
    var q = questFor(S.dayIndex);
    if (!q) return null;
    var r = (P.quests || {})[q.id] || { got: [], state: 'open' };
    return { id: q.id, person: q.person, places: q.places.slice(), got: (r.got || []).slice(), state: r.state, from: q.from, due: q.due,
      bonus: q.bonus, justDone: S.questDone === q.id, justMissed: S.questMissed === q.id };
  }
  // a savour at a needed place counts once; the last one finishes the quest and pays its bonus
  function questTick(S, P, m, out) {
    var q = questFor(S.dayIndex);
    if (!q || !has(q.places, m.place)) return;
    var r = questRec(P, q);
    if (r.state !== 'open' || has(r.got, m.place)) return;
    r.got.push(m.place);
    emit(S, out, { kind: 'questStep', id: q.id, person: q.person, place: m.place, got: r.got.slice(), need: q.places.length });
    if (q.places.every(function (pl) { return has(r.got, pl); })) {
      r.state = 'done'; S.questDone = q.id; S.points += q.bonus;
      emit(S, out, { kind: 'quest', id: q.id, person: q.person, state: 'done', bonus: q.bonus });
    }
  }
  // the quest open today still needs a moment at placeId
  function questWants(S, P, placeId) {
    var q = questFor(S.dayIndex);
    if (!q || !has(q.places, placeId)) return false;
    var r = (P.quests || {})[q.id] || { got: [], state: 'open' };
    return r.state === 'open' && !has(r.got, placeId);
  }

  /* ---------- day ---------- */
  function newDay(P) {
    norm(P);
    syncZones(P);
    var mc = mapc(), F = WD().favours || {};
    var ctx = MO().dayContext(P.seed, P.dayIndex);
    var kinds = P.favourDay && P.favourDay.day === P.dayIndex ? P.favourDay.kinds.slice() : [];
    var wake = DAY_START, temp = [];
    kinds.forEach(function (k) {
      var f = F[k] || {};
      if (f.wake) wake = Math.min(wake, f.wake);
      if (f.tempGear && !has(P.gear, f.tempGear) && !has(temp, f.tempGear)) temp.push(f.tempGear);
    });
    var S = {
      dayIndex: P.dayIndex, ctx: ctx, t: wake, pos: { x: mc.home.x, y: mc.home.y }, dir: null, path: [],
      stepLeft: 0, step: null, gazing: false, savour: null, caught: [], combo: 0, bestCombo: 0, lastSense: null, points: 0,
      daySense: daySenseFor(P), lastCatchT: null, seen: {}, focus: null, focusAway: 0, lead: null, lastDists: {}, invite: null, inviteDone: false, lanternHome: false, homeAt: null, ended: false,
      events: [],
      /* extra fields */
      wake: wake, tempGear: temp, favoursToday: kinds, firsts: [], senses: {}, lost: {}, met: [], shown: {},
      inviteGot: 0, inviteStayed: null, inviteGrants: [], started: false, sunsetFired: false, outFired: false, endReason: null,
      blockedKey: null, summary: null, chainGoal: goalFor(P.dayIndex), goalHit: false, carry: false
    };
    if (P.chainCarry && P.chainCarry.day === P.dayIndex) { S.carry = true; S.combo = 1; S.lastCatchT = S.t; S.lastSense = 'carry'; }
    P.chainCarry = null;
    S.invite = pickInvite(P, ctx, zonesToday(S, P));
    var q = questFor(P.dayIndex);
    if (q) questRec(P, q);
    S.questDone = null; S.questMissed = null;
    if (P.dayIndex === 0) S.jset = senseSet(S, P);
    return S;
  }
  /* Rule J, signed NEXT-ROUND-PLAN option C (01:31Z): Day 1's ★3 is a set of 3 senses. Two are the ones the first moments near
     home offer (the guided route), one is a detour: an off-route moment that is reachable, open at least 60 min, at most 8 tiles
     from home, and can still be savoured slowly before sunset. It grades the star only; nothing is held or gated. */
  var JSET_DIST = 8, JSET_WIN = 60;
  function senseSet(S, P) {
    var cs = cues(S, P).filter(function (c) { return c.catchable !== false && c.reachable !== false; });
    var near = cs.filter(function (c) { return c.dist <= JSET_DIST && c.from < S.t + 120; }).sort(function (a, b) { return a.dist - b.dist || a.from - b.from || (a.id < b.id ? -1 : 1); }); // the guide leads to the nearest early moments first
    var route = [];
    for (var i = 0; i < near.length && route.length < 2; i++) if (route.indexOf(near[i].sense) < 0) route.push(near[i].sense);
    // tt-9 lever (signed plan rev 3, j-bot sloppy 60% > 50%; director 02:2xZ): first a detour that costs real time: 5-8 tiles off, a 45-60 min window
    var pickD = function (dist, win, minDist, maxWin) {
      return cs.filter(function (c) { return route.indexOf(c.sense) < 0 && c.dist <= dist && c.dist >= (minDist || 0) && (c.end - c.from) >= win && (c.end - c.from) <= (maxWin || 1e9) && c.to - 45 <= S.ctx.sunset - 30 && c.to > S.t + c.dist; })
        .sort(function (a, b) { return a.dist - b.dist || b.to - a.to || (a.id < b.id ? -1 : 1); })[0] || null; };
    var d = pickD(JSET_DIST, 45, 5, JSET_WIN) || pickD(JSET_DIST, JSET_WIN) || pickD(JSET_DIST + 2, 45) || pickD(99, 30);
    var senses = route.slice(); if (d) senses.push(d.sense);
    return { senses: senses, detour: d ? { sense: d.sense, id: d.id, place: d.place, x: d.x, y: d.y, to: d.to, dist: d.dist, win: d.end - d.from } : null };
  }

  function isHome(S) { var h = mapc().home; return !!S && S.pos.x === h.x && S.pos.y === h.y && !S.step; }
  // days 1-2 cannot be lost: away from home the day does not end (walk home under the lanterns, or they walk you home)
  function canEnd(S) { return !!S && !S.ended && ((isHome(S) && S.t >= NOON) || (S.t >= S.ctx.sunset && !day1(S))); }
  // PA 09:17Z, stranger bfa2e352 "Day 2 repeats": from day 2 each day has a sense of the day; its moments pay x2
  var DAY_SENSE_MUL = 2;
  function daySenseFor(P) {
    if (!P || (P.dayIndex || 0) < 1) return null;
    var ids = (MO().SENSES || []).map(function (x) { return x.id; });
    return ids.length ? ids[Math.floor(rngFor(P.seed, P.dayIndex, 11)() * ids.length)] : null;
  }
  function lanternsLit(S) { return S.t >= S.ctx.sunset && (S.t < S.ctx.sunset + LANTERN_MIN || day1(S)); }

  function emit(S, out, ev) {
    ev.t = Math.round(S.t * 100) / 100;
    out.push(ev);
    S.events.push(ev);
    if (S.events.length > EVENT_CAP) S.events.splice(0, S.events.length - EVENT_CAP);
  }

  var BUMP_GRACE = 2000; // real ms a held move into a wall stops the clock
  function setDir(S, dir) {
    if (dir != null && !DIRS[dir]) dir = null;
    if (dir !== S.dir) { S.blockedKey = null; S.bumpMs = 0; }
    S.dir = dir;
    if (dir) S.path = [];
  }
  function setGaze(S, on) { S.gazing = !!on; }
  function goTo(S, P, x, y) {
    if (S.ended) return { ok: false, reason: T('The day is over.', '今天已经结束了。') };
    var Mp = MP(), map = mapc().map;
    var from = S.step ? { x: S.step.x, y: S.step.y } : S.pos;
    if (!Mp.tileAt(map, x, y)) return { ok: false, reason: T('That is off the map.', '那里不在地图上。') };
    if (from.x === x && from.y === y) { S.path = []; S.dir = null; return { ok: true, steps: 0 }; }
    if (stepMinutes(S, P, x, y) === Infinity) return { ok: false, reason: whyBlocked(S, P, x, y) };
    var p = Mp.path(map, from, { x: x, y: y }, mapCtx(S, P));
    if (!p) return { ok: false, reason: T('No way there from here yet.', '从这里还走不过去。') };
    S.path = p.map(function (s) { return { x: s.x, y: s.y }; });
    S.dir = null; S.blockedKey = null;
    focusAt(S, P, x, y);
    return { ok: true, steps: p.length };
  }

  /* ---------- grants ---------- */
  // Opens one hidden tile; true when it was still closed.
  function revealSpot(S, P, x, y) {
    var k = x + ',' + y;
    if (has(P.revealed, k)) return false;
    P.revealed.push(k);
    P.fog = MP().reveal(mapc().map, P.fog, x, y, 1);
    return true;
  }
  // Appeal (hook): a reveal pays off on screen. One grant event per reveal, carrying every tile it opened
  // (tiles:[{x,y}]) and the place the hidden way leads to; a moment calling at that place becomes the focus,
  // so the cue line points straight down the new path.
  function revealDone(S, P, tiles, placeId, out, list) {
    if (!tiles.length) return;
    if (!placeId) {
      var ps = mapc().map.places;
      Object.keys(ps).sort().forEach(function (id) {
        if (!placeId && tiles.some(function (t) { return manhattan(t, ps[id]) === 1; })) placeId = id;
      });
    }
    var cue = null;
    if (placeId) {
      var at = cues(S, P).filter(function (c) { return c.place === placeId && c.catchable !== false && c.reachable !== false; });
      if (at.length) { cue = at[0].id; S.focus = cue; S.focusAway = 0; }
    }
    var tl = tiles.map(function (t) { return { x: t.x, y: t.y }; });
    var g = { reveal: [tl[0].x, tl[0].y], tiles: tl, place: placeId || null };
    list.push(g);
    emit(S, out, { kind: 'grant', grant: g, tiles: clone(tl), place: placeId || null, cue: cue });
    if (cue) emit(S, out, { kind: 'focus', id: cue, sense: momc().byId[cue].sense, reveal: true });
  }
  function addGear(S, P, id, out, list) {
    if (has(P.gear, id)) return;
    P.gear.push(id);
    var g = { gear: id }; list.push(g); emit(S, out, { kind: 'grant', grant: g });
    if (id === 'mappiece' && !has(P.zones, 'hills')) openZone(S, P, 'hills', out, list);
    if (id === 'boat' && !has(P.zones, 'islands')) openZone(S, P, 'islands', out, list);
    var opened = [];
    mapc().map.hiddenSpots.forEach(function (h) { if (h.revealedBy && h.revealedBy.gear === id && revealSpot(S, P, h.x, h.y)) opened.push({ x: h.x, y: h.y }); });
    revealDone(S, P, opened, null, out, list);
  }
  function openZone(S, P, id, out, list) {
    if (has(P.zones, id)) return;
    P.zones.push(id);
    var g = { zone: id }; list.push(g); emit(S, out, { kind: 'grant', grant: g });
    // the new district's landmarks show through the fog
    var places = mapc().map.places;
    Object.keys(places).forEach(function (pid) { var p = places[pid]; if (p.zone === id) P.fog = MP().reveal(mapc().map, P.fog, p.x, p.y, 0); });
  }
  function applyGrant(S, P, g, out, list, mid) {
    if (!g) return;
    var Mo = MO(), map = mapc().map;
    if (g.gear && g.tomorrow) { // yours from the next morning (endDay moves it into P.gear, so sum.opened names the new zone)
      if (!has(P.gear, g.gear) && !has(P.pendingGear, g.gear)) {
        P.pendingGear.push(g.gear);
        var pg = { gear: g.gear, tomorrow: true }; list.push(pg); emit(S, out, { kind: 'grant', grant: pg });
      }
    } else if (g.gear) addGear(S, P, g.gear, out, list);
    if (g.zone) openZone(S, P, g.zone, out, list);
    if (g.reveal != null) {
      var spots = Mo.revealTargets(map, mid ? Mo.byId(mid) : g);
      if (!mid || !spots.length) spots = spots.concat(Mo.revealTargets(map, g));
      var opened = [];
      spots.forEach(function (s) { if (revealSpot(S, P, s[0], s[1])) opened.push({ x: s[0], y: s[1] }); });
      var pl = typeof g.reveal === 'string' ? placeXY(g.reveal) : null;
      if (pl) P.fog = MP().reveal(map, P.fog, pl.x, pl.y, 1);
      revealDone(S, P, opened, pl ? g.reveal : null, out, list);
    }
    if (g.unlockMoment && !has(P.unlocked, g.unlockMoment)) {
      P.unlocked.push(g.unlockMoment);
      var u = { unlockMoment: g.unlockMoment }; list.push(u); emit(S, out, { kind: 'grant', grant: u });
    }
    // a free ferry day means nothing once the boat is yours
    if (g.favour && !(g.favour === 'ferry' && boatOwned(P))) {
      if (g.favour === 'boat') { // a boat ride today: the isles are open until the evening
        if (!has(S.tempGear, 'boat') && !has(P.gear, 'boat')) S.tempGear.push('boat');
      } else P.favours[g.favour] = (P.favours[g.favour] || 0) + (g.n || 1);
      var f = { favour: g.favour }; list.push(f); emit(S, out, { kind: 'grant', grant: f });
    }
    if (g.postcard) {
      P.postcards.push({ id: g.postcard, day: P.dayIndex, kind: 'invite' });
      var pc = { postcard: g.postcard }; list.push(pc); emit(S, out, { kind: 'grant', grant: pc });
    }
  }

  /* ---------- savouring, meeting, invitation ---------- */
  // Home moments are a coming-home reward: they need one savour out in town first (a day spent gazing at home scores 0).
  // savours that count as a day out: a homeOk moment (Rain on the roof) neither unlocks the other home moments
  // nor counts toward the lantern bonus, so a lazy rainy day at home still earns no bonus (supervisor round 8)
  function outSavours(S) { var by = momc().byId; return (S.caught || []).filter(function (id) { return !(by[id] && by[id].homeOk); }).length; }
  function homeLocked(S, m) { return m.place === 'home' && !m.homeOk && !outSavours(S); }
  function liveAt(S, P, placeId) {
    var list = momc().byPlace[placeId];
    if (!list) return null;
    var Mo = MO(), view = progressView(S, P), best = null, bestEnd = Infinity;
    for (var i = 0; i < list.length; i++) {
      var m = list[i];
      if (has(S.caught, m.id) || S.lost[m.id] || homeLocked(S, m)) continue;
      var av = Mo.available(m, S.ctx, S.t, view, S.caught);
      if (!av || !av.ok) continue;
      var ws = Mo.windows(m, S.ctx), end = Infinity;
      for (var j = 0; j < ws.length; j++) if (S.t >= ws[j][0] && S.t <= ws[j][1]) end = ws[j][1];
      if (end < bestEnd || (end === bestEnd && best && m.id < best.id)) { best = m; bestEnd = end; }
    }
    return best;
  }
  // tt-7b (director 17:25Z): on the choice clock slow costs 30-45 minutes in all, as approved (the +30 trial is rejected)
  var SLOW_MIN = 30, SLOW_MAX = 45;
  function needOf(m) { var n = Math.round((m.stay || 10) * SAVOUR_MUL + SAVOUR_PAD); return CHOICE ? Math.max(SLOW_MIN, Math.min(SLOW_MAX, n)) : n; }
  function catchMoment(S, P, m, out, scale) {
    var first = P.moments[m.id] == null;
    var startT = S.savour && S.savour.startT != null ? S.savour.startT : S.t;
    var inGap = S.lastCatchT != null && startT - S.lastCatchT <= COMBO_GAP, sameSense = !!S.lastSense && S.lastSense === m.sense;
    var brk = S.lastCatchT == null ? null : !inGap ? 'gap' : sameSense ? 'sense' : null;
    S.combo = (inGap && S.lastSense && !sameSense) ? S.combo + 1 : 1;
    S.lastSense = m.sense;
    if (S.focus === m.id) { S.focus = null; S.focusAway = 0; }
    if (S.combo > S.bestCombo) S.bestCombo = S.combo;
    var goalNow = !!(S.chainGoal && !S.goalHit && S.combo >= S.chainGoal);
    var newSense = !S.senses[m.sense];
    var pts = PTS_BASE * Math.min(S.combo, COMBO_PTS_MAX) + (newSense ? PTS_NEW_SENSE : 0);
    if (first) pts *= FIRST_MUL;
    if (scale != null && scale < 1) pts = Math.max(1, Math.round(pts * Math.max(0, scale)));
    var dayBonus = !!(S.daySense && m.sense === S.daySense); if (dayBonus) pts *= DAY_SENSE_MUL;
    S.points += pts;
    S.senses[m.sense] = (S.senses[m.sense] || 0) + 1;
    S.caught.push(m.id);
    if (first) { P.moments[m.id] = P.dayIndex; S.firsts.push(m.id); }
    P.catches[m.id] = (P.catches[m.id] || 0) + 1;
    S.lastCatchT = S.t;
    S.savour = null;
    emit(S, out, { kind: 'savoured', id: m.id, points: pts, daySense: dayBonus, combo: S.combo, comboBreak: brk, first: first, sense: m.sense,
      name: clone(m.name), icon: m.icon, text: clone(m.text) });
    if (goalNow) { S.goalHit = true; S.points += GOAL_PTS; emit(S, out, { kind: 'goalHit', goal: S.chainGoal, points: GOAL_PTS }); }
    if (m.grants) applyGrant(S, P, m.grants, out, [], m.id);
    if (!CHOICE) questTick(S, P, m, out);
    if (S.inviteStayed === m.id) inviteFinish(S, P, out); // the resident waited for this moment: the meeting lands now
    syncZones(P);
  }
  function scheduleHere(p, S, placeId) {
    return (p.schedule || []).some(function (e) {
      if (e.place !== placeId || S.t < e.from || S.t > e.to) return false;
      if (e.weekday && !has(e.weekday, S.ctx.weekday)) return false;
      if (e.weather && !has(e.weather, MO().weatherAt(S.ctx, S.t))) return false;
      return true;
    });
  }
  function meetPerson(S, P, pid, out, list) {
    var p = personDef(pid);
    if (!p || has(S.met, pid)) return;
    S.met.push(pid);
    var rec = P.people[pid] || (P.people[pid] = { met: [] });
    rec.met = rec.met || [];
    var steps = p.steps || [];
    if (rec.met.length < steps.length && !has(rec.met, P.dayIndex)) {
      rec.met.push(P.dayIndex);
      var n = rec.met.length, st = steps[n - 1];
      emit(S, out, { kind: 'meet', person: pid, step: n, text: st ? clone(st.text) : null });
      if (st && st.grant) applyGrant(S, P, st.grant, out, list || []);
    } else emit(S, out, { kind: 'meet', person: pid, step: 0 });
  }
  function meetAt(S, P, placeId, out) {
    (WD().people || []).forEach(function (p) {
      if (has(S.met, p.id)) return;
      if (S.invite && S.invite.person === p.id && !S.inviteDone) return; // the invitation covers this meeting
      if (scheduleHere(p, S, placeId)) meetPerson(S, P, p.id, out);
    });
  }
  function inviteTick(S, P, dm, out) {
    var iv = S.invite;
    if (!iv || S.inviteDone) return;
    // the stay was already made while a savour ran: it counts once the savour is over (caught, or lost by walking off)
    // (the savour it waited for: a new savour that starts right after does not hold it again)
    if (S.inviteStayed) {
      if (!S.savour || S.savour.id !== S.inviteStayed || S.t >= iv.to) inviteFinish(S, P, out);
      return;
    }
    if (S.pos.x !== iv.x || S.pos.y !== iv.y || S.step) { S.inviteGot = 0; return; }
    if (S.t < iv.from || S.t - dm > iv.to) return;
    var a = Math.max(S.t - dm, iv.from), b = Math.min(S.t, iv.to);
    if (b > a) S.inviteGot += b - a;
    if (S.inviteGot + 1e-9 < INVITE_STAY) return;
    // Appeal (hook): while you are savouring a moment at the meeting place, the resident waits for it to finish,
    // so what they give you (Ada's hidden way on day 1) lands the instant the moment is yours, not halfway through.
    // The wait never loses the meeting: the stay is kept (inviteStayed) and finishes when the savour ends or the day does.
    if (S.savour && S.t < iv.to) { S.inviteStayed = S.savour.id; return; }
    inviteFinish(S, P, out);
  }
  function inviteFinish(S, P, out) {
    var iv = S.invite;
    if (!iv || S.inviteDone) return;
    S.inviteDone = true; S.inviteStayed = null;
    var list = [], rw = iv.reward, rec = P.people[iv.person], met = rec && rec.met ? rec.met.length : 0;
    var p = personDef(iv.person), st = p && p.steps && p.steps[met];
    var isStep = st && st.grant && JSON.stringify(st.grant) === JSON.stringify(rw);
    if (!isStep) applyGrant(S, P, rw, out, list);
    meetPerson(S, P, iv.person, out, list);
    P.invites.done[iv.person] = (P.invites.done[iv.person] || 0) + 1;
    S.inviteGrants = list;
    syncZones(P);
    emit(S, out, { kind: 'inviteDone', invite: clone(iv), grants: clone(list) });
  }

  /* ---------- clock ---------- */
  function endLimit(S, P) { return has(gearNow(S, P), 'lantern') ? LATE_END_LANTERN : LATE_END; }
  function finish(S, reason, out) {
    if (S.ended) return;
    S.ended = true; S.endReason = reason; S.dir = null; S.path = []; S.gazing = false;
    if (S.step) { S.step = null; S.stepLeft = 0; }
    emit(S, out, { kind: 'dayEnd', reason: reason });
  }
  function clockEvents(S, P, out) {
    if (!S.sunsetFired && S.t >= S.ctx.sunset) {
      S.sunsetFired = true; emit(S, out, { kind: 'sunset' });
      if (isHome(S) && !S.ended) arriveHome(S, P, out); // already home when the lanterns come on: bonus only after a real day out
    }
    if (!S.outFired && !day1(S) && S.t >= S.ctx.sunset + LANTERN_MIN) { S.outFired = true; emit(S, out, { kind: 'lanternsOut' }); }
    if (!S.ended && !day1(S) && S.t >= endLimit(S, P)) finish(S, 'late', out);
    // days 1-2: at the late hour the lanterns walk you home (the day never runs on without an end, never ends lost)
    if (!S.ended && day1(S) && S.t >= endLimit(S, P)) {
      var hm0 = mapc().home; S.pos = { x: hm0.x, y: hm0.y }; S.path = []; S.dir = null; S.step = null; S.stepLeft = 0; S.savour = null;
      emit(S, out, { kind: 'walkedHome' }); arriveHome(S, P, out); finish(S, 'home', out);
    }
  }
  function arriveHome(S, P, out) {
    if (S.t < NOON) return;
    var lit = lanternsLit(S), award = lit && !S.lanternHome && outSavours(S) >= LANTERN_MIN_SAVOURS;
    S.homeAt = S.t;
    if (award) { S.lanternHome = true; S.points += LANTERN_BONUS; }
    // lantern: true only when the bonus was awarded now; lit: the lanterns are on; short: lit but fewer than the needed savours
    emit(S, out, { kind: 'home', lantern: !!award, lit: lit, short: lit && !award && !S.lanternHome, need: LANTERN_MIN_SAVOURS });
    if (S.t >= S.ctx.sunset) finish(S, 'home', out);
  }
  // tt-5 active savour (director APPROVED WITH CHANGES): letting go inside the peak finishes the savour now (the rest of
  // its minutes are saved) and pays BEST_PTS as its own event; the savoured event, its points and the chain follow the
  // normal rule (startT is unchanged). An early release (taught players, not leaving) slips the ring back by frac.
  var BEST_PTS = 20;
  // stranger 678c5dd7: a release at 90% or more of the ring finishes the savour on the normal rule (no best, no slip)
  function savourFinish(S, P) {
    var out = [];
    if (!S || !S.savour || S.ended) return out;
    var m = momc().byId[S.savour.id]; if (!m) return out;
    S.savour.got = S.savour.need; catchMoment(S, P, m, out);
    return out;
  }
  // tt-7: a release before the peak still savours the moment, for points scaled by the ring (EARLY_MIN or more)
  var EARLY_MIN = 0.15;
  function savourEarly(S, P) {
    var out = [];
    if (!S || !S.savour || S.ended) return out;
    var m = momc().byId[S.savour.id]; if (!m) return out;
    var f = S.savour.need > 0 ? S.savour.got / S.savour.need : 0; if (f < EARLY_MIN) return out;
    catchMoment(S, P, m, out, f);
    return out;
  }
  function savourBest(S, P) {
    var out = [];
    if (!S || !S.savour || S.ended) return out;
    var m = momc().byId[S.savour.id]; if (!m) return out;
    var id = S.savour.id, saved = Math.max(0, S.savour.need - S.savour.got);
    S.savour.got = S.savour.need; catchMoment(S, P, m, out);
    S.points = (+S.points || 0) + BEST_PTS; S.bests = (S.bests || 0) + 1;
    emit(S, out, { kind: 'best', id: id, points: BEST_PTS, saved: saved });
    return out;
  }
  function savourSlip(S, frac) {
    if (!S || !S.savour || S.ended) return 0;
    var lose = Math.min(S.savour.got, Math.max(0, +frac || 0) * S.savour.need); S.savour.got -= lose; return lose;
  }
  // tt-7: the priced ways to spend the live moment here (live numbers; the UI prints every effect on its button)
  function nextCombo(S, m) { var inGap = S.lastCatchT != null && S.t - S.lastCatchT <= COMBO_GAP; return (inGap && S.lastSense && S.lastSense !== m.sense) ? S.combo + 1 : 1; }
  function slowPts(S, P, m, nc) { var pts = PTS_BASE * Math.min(nc, COMBO_PTS_MAX) + (!S.senses[m.sense] ? PTS_NEW_SENSE : 0); if (P.moments[m.id] == null) pts *= FIRST_MUL; if (S.daySense && m.sense === S.daySense) pts *= DAY_SENSE_MUL; return pts; }
  function choices(S, P) {
    if (!S || S.ended || S.step || (S.path && S.path.length)) return [];
    var place = placeAt(S.pos.x, S.pos.y); if (!place) return [];
    var m = S.savour ? momc().byId[S.savour.id] : liveAt(S, P, place.id); if (!m) return [];
    var live = S.lastCatchT != null && S.t - S.lastCatchT <= COMBO_GAP, nc = nextCombo(S, m);
    var list = [{ k: 'slow', id: m.id, sense: m.sense, min: needOf(m), pts: slowPts(S, P, m, nc), best: BEST_PTS, combo: nc, chain: nc > 1 ? 'up' : (live ? 'reset' : 'start') },
      { k: 'snap', id: m.id, sense: m.sense, min: SNAP_MIN, pts: SNAP_PTS, combo: live ? S.combo : 0, chain: live ? 'keep' : 'none' }];
    var q = questFor(S.dayIndex);
    if (q && questWants(S, P, place.id)) list.push({ k: 'share', id: m.id, sense: m.sense, min: SHARE_MIN, pts: SHARE_PTS, best: BEST_PTS, person: q.person, quest: 1, chain: 'reset', combo: 1 });
    return list;
  }
  function pick(S, P, k) {
    var c = choices(S, P).filter(function (o) { return o.k === k; })[0];
    if (!c) return null;
    S.savour = { id: c.id, got: 0, need: c.min, startT: S.t, kind: k, pts: c.pts };
    return c;
  }
  // spend dm minutes where you stand (a committed choice): clock events and the invitation stay run, nothing else starts
  function spend(S, P, dm, out) {
    while (dm > 1e-9 && !S.ended) { var c = Math.min(dm, CHUNK); S.t += c; dm -= c; inviteTick(S, P, c, out); clockEvents(S, P, out); }
  }
  function markCaught(S, P, m, pts, out, how) {
    var first = P.moments[m.id] == null;
    if (S.focus === m.id) { S.focus = null; S.focusAway = 0; }
    S.points += pts; S.senses[m.sense] = (S.senses[m.sense] || 0) + 1; S.caught.push(m.id);
    if (first) { P.moments[m.id] = P.dayIndex; S.firsts.push(m.id); }
    P.catches[m.id] = (P.catches[m.id] || 0) + 1;
    S.savour = null;
    emit(S, out, { kind: 'savoured', how: how, id: m.id, points: pts, combo: S.combo, comboBreak: null, first: first, sense: m.sense, name: clone(m.name), icon: m.icon, text: clone(m.text) });
    if (m.grants) applyGrant(S, P, m.grants, out, [], m.id);
    if (S.inviteStayed === m.id) inviteFinish(S, P, out);
    syncZones(P);
  }
  // grade: 'best' (released in the gold arc), 'early' (before it) or 'late' (after it, or held at full). Returns
  // { cancel, events, kind, points }. Below EARLY_MIN of the ring nothing is spent; otherwise the way's full time is.
  function commit(S, P, grade) {
    var out = [], sv = S && S.savour;
    if (!sv || S.ended || !sv.kind) return { cancel: true, events: out };
    var m = momc().byId[sv.id], f = sv.need > 0 ? Math.min(1, sv.got / sv.need) : 1;
    if (!m || f < EARLY_MIN) { S.savour = null; return { cancel: true, events: out, f: f }; }
    var k = sv.kind, scale = grade === 'early' ? f : 1, p0 = S.points;
    spend(S, P, sv.need, out);
    if (S.ended && S.endReason === 'late') { S.savour = null; return { cancel: false, events: out, kind: k, points: 0 }; }
    S.savour = { id: sv.id, got: sv.need, need: sv.need, startT: sv.startT, kind: k };
    if (k === 'slow') {
      catchMoment(S, P, m, out, scale < 1 ? scale : null);
      // the chain clock runs from the moment you began: a slow savour spends the chain's 90 minutes too; a snap keeps them
      if (S.lastCatchT === S.t) S.lastCatchT = sv.startT;
      if (grade === 'best') { S.points += BEST_PTS; S.bests = (S.bests || 0) + 1; emit(S, out, { kind: 'best', id: m.id, points: BEST_PTS, saved: 0 }); }
    } else if (k === 'snap') {
      if (S.lastCatchT != null && sv.startT - S.lastCatchT <= COMBO_GAP) S.lastCatchT = sv.startT; // the chain is held (its 90 minutes restart from this moment's start), not grown
      markCaught(S, P, m, Math.max(1, Math.round(SNAP_PTS * scale)), out, 'snap');
    } else {
      S.combo = 1; S.lastSense = m.sense; S.lastCatchT = sv.startT;
      markCaught(S, P, m, Math.max(1, Math.round(SHARE_PTS * scale)) + (grade === 'best' ? BEST_PTS : 0), out, 'share');
      questTick(S, P, m, out);
    }
    return { cancel: false, events: out, kind: k, points: S.points - p0, f: f };
  }
  // Advance the clock by dm minutes while standing still.
  function standStill(S, P, dm, out) {
    var place = placeAt(S.pos.x, S.pos.y);
    if (CHOICE && S.savour) { S.savour.got = Math.min(S.savour.need, S.savour.got + dm); return; }
    while (dm > 1e-9 && !S.ended) {
      var c = Math.min(dm, CHUNK);
      if (S.savour && !(S.holdOpen && S.savour.got + 1e-9 >= S.savour.need)) c = Math.min(c, Math.max(1e-6, S.savour.need - S.savour.got));
      S.t += c; dm -= c;
      if (place) {
        if (S.savour) {
          var m = momc().byId[S.savour.id];
          S.savour.got = Math.min(S.savour.need, S.savour.got + c);
          // tt-7 (director): the moment never finishes while the finger is down; at full the ring holds until the release
          if (S.savour.got + 1e-9 >= S.savour.need && !S.holdOpen) catchMoment(S, P, m, out);
        }
        if (!S.savour && !CHOICE) {
          var live = liveAt(S, P, place.id);
          if (live) { S.savour = { id: live.id, got: 0, need: needOf(live), startT: S.t }; emit(S, out, { kind: 'savourStart', id: live.id, need: S.savour.need }); }
        }
        meetAt(S, P, place.id, out);
      }
      inviteTick(S, P, c, out);
      clockEvents(S, P, out);
    }
  }
  function nextStep(S, P, out) {
    var tgt = null;
    if (S.path && S.path.length) tgt = S.path[0];
    else if (S.dir) { var d = DIRS[S.dir]; tgt = { x: S.pos.x + d[0], y: S.pos.y + d[1] }; }
    if (!tgt) return false;
    var cost = Math.abs(tgt.x - S.pos.x) + Math.abs(tgt.y - S.pos.y) === 1 ? stepMinutes(S, P, tgt.x, tgt.y) : Infinity;
    if (!(cost < Infinity)) {
      var key = tgt.x + ',' + tgt.y;
      if (S.blockedKey !== key) { S.blockedKey = key; emit(S, out, { kind: 'blocked', x: tgt.x, y: tgt.y, reason: whyBlocked(S, P, tgt.x, tgt.y) }); }
      S.path = [];
      return false;
    }
    if (S.path && S.path.length) S.path.shift();
    S.blockedKey = null; S.bumpMs = 0;
    if (S.savour) { emit(S, out, { kind: 'savourLost', id: S.savour.id }); S.lost[S.savour.id] = true; S.savour = null; }
    if (S.inviteStayed) inviteFinish(S, P, out); // the resident waited out the savour; walking off does not undo the meeting
    S.inviteGot = 0;
    S.gazing = false;
    S.step = { x: tgt.x, y: tgt.y, cost: cost };
    S.lastDists = cueDists(S, P);
    S.stepLeft = cost;
    return true;
  }
  function completeStep(S, P, out) {
    var st = S.step;
    S.pos = { x: st.x, y: st.y }; S.step = null; S.stepLeft = 0;
    P.fog = MP().reveal(mapc().map, P.fog, st.x, st.y, 1);
    emit(S, out, { kind: 'step', x: st.x, y: st.y });
    updateFocus(S, P, out);
    var h = mapc().home;
    if (CHOICE) { var pl0 = placeAt(st.x, st.y); if (pl0) meetAt(S, P, pl0.id, out); }
    if (st.x === h.x && st.y === h.y) arriveHome(S, P, out);
  }
  // Q1 audit: commit to a cue. Once a step brings you closer to a cue, it stays the focus (first in cues(), shown in the
  // cue line) until you savour it, it fades out, or you walk away from it for FOCUS_AWAY steps in a row.
  var FOCUS_AWAY = 3;
  function cueDists(S, P) { var d = {}; cues(S, P).forEach(function (c) { d[c.id] = c.dist; }); return d; }
  function updateFocus(S, P, out) {
    var list = cues(S, P), byId = {}, prev = S.lastDists || {};
    list.forEach(function (c) { byId[c.id] = c; });
    var f = S.focus ? byId[S.focus] : null;
    if (S.focus && (!f || f.catchable === false)) { S.focus = null; S.focusAway = 0; f = null; }
    if (f && prev[f.id] != null) {
      if (f.dist > prev[f.id]) S.focusAway = (S.focusAway || 0) + 1; else if (f.dist < prev[f.id]) S.focusAway = 0;
      if (S.focusAway >= FOCUS_AWAY) { S.focus = null; S.focusAway = 0; f = null; }
    }
    if (!S.focus && S.lead && byId[S.lead] && byId[S.lead].catchable !== false && prev[S.lead] != null && byId[S.lead].dist < prev[S.lead]) {
      // the cue the player is being shown (S.lead, set by the UI's cue line) wins when the step brought you closer to it
      S.focus = S.lead; S.focusAway = 0; emit(S, out, { kind: 'focus', id: S.lead, sense: byId[S.lead].sense });
    }
    if (!S.focus) {
      var best = null;
      list.forEach(function (c) {
        if (c.catchable === false || prev[c.id] == null || !(c.dist < prev[c.id])) return;
        if (!best || c.strength > best.strength || (c.strength === best.strength && c.dist < best.dist)) best = c;
      });
      if (best) { S.focus = best.id; S.focusAway = 0; emit(S, out, { kind: 'focus', id: best.id, sense: best.sense }); }
    }
  }
  function focusAt(S, P, x, y) {
    var at = cues(S, P).filter(function (c) { return c.x === x && c.y === y && c.catchable !== false; });
    if (at.length) { S.focus = at[0].id; S.focusAway = 0; }
  }
  function cueScan(S, P, out) {
    var list = cues(S, P);
    for (var i = 0; i < list.length; i++) {
      var c = list[i];
      if (!S.shown[c.id] && c.dist <= SIGHT_R) { S.shown[c.id] = true; emit(S, out, { kind: 'cueNew', id: c.id, sense: c.sense, place: c.place, yesterday: c.yesterday }); }
      if (c.phase !== 'coming' && c.dist <= SEEN_R && (!S.seen[c.id] || S.seen[c.id] > c.dist + 1)) S.seen[c.id] = c.dist + 1; // closest approach + 1
    }
  }

  function tick(S, P, dtRealMs) {
    var out = [];
    if (!S || S.ended) return out;
    norm(P);
    var dt = Math.max(0, Math.min(MAX_DT, +dtRealMs || 0));
    if (!S.started) {
      S.started = true;
      if (S.invite) emit(S, out, { kind: 'invite', invite: clone(S.invite) });
      (S.favoursToday || []).forEach(function (k) { emit(S, out, { kind: 'favour', favour: k }); });
      cueScan(S, P, out);
    }
    var wantsMove = !!(S.step || (S.path && S.path.length) || S.dir);
    if (CHOICE && !S.gazing && !S.step && !(S.path && S.path.length)) { if (S.dir) nextStep(S, P, out); if (!S.step) { if (dt > 0) cueScan(S, P, out); return out; } }
    var rate = (S.gazing && !wantsMove) ? (has(gearNow(S, P), 'blanket') ? GAZE_BLANKET : GAZE) : (S.step || (S.path && S.path.length)) ? WALK_RATE : 1;
    var rem = dt / REAL_MS_PER_MIN * rate, guard = 0;
    while (rem > 1e-9 && !S.ended && guard++ < 64) {
      if (!S.step) nextStep(S, P, out);
      // scorer F r3: a held move into a wall answers at once (the blocked event) and spends no game minutes; held on
      // past BUMP_GRACE real ms it counts as standing there (so no one can stop the clock by leaning on a wall)
      if (!S.step && S.dir && CHOICE) { if (!S.gazing) break; standStill(S, P, rem, out); rem = 0; break; }
      if (!S.step && S.dir) {
        var left = BUMP_GRACE - (S.bumpMs || 0);
        if (left > 0) { var use0 = Math.min(left, rem * REAL_MS_PER_MIN / rate); S.bumpMs = (S.bumpMs || 0) + use0; rem -= use0 / REAL_MS_PER_MIN * rate; if (rem <= 1e-9) break; }
        standStill(S, P, rem, out); rem = 0; break;
      }
      if (S.step) {
        var use = Math.min(rem, S.stepLeft), waits = walkWaits(S);
        if (!waits) S.t += use; // day 1: the clock waits while you walk to your first moments
        S.stepLeft -= use; rem -= use;
        inviteTick(S, P, waits ? 0 : use, out);
        clockEvents(S, P, out);
        if (S.ended) break;
        if (S.stepLeft <= 1e-9) completeStep(S, P, out);
      } else {
        standStill(S, P, rem, out); rem = 0;
      }
    }
    if (!S.ended && dt > 0) cueScan(S, P, out);
    return out;
  }

  // Day 1 (scorer F r3): let the afternoon go by. Jumps the clock to toT where you stand (no savour runs meanwhile),
  // firing the clock events on the way; used by the "drift to dusk" card and the bakery scene. Returns the events.
  function drift(S, P, toT) {
    var out = [];
    if (!S || S.ended || !(toT > S.t)) return out;
    norm(P);
    var from = S.t;
    S.dir = null; S.path = []; S.gazing = false; S.savour = null; S.inviteGot = 0;
    if (S.step) { S.step = null; S.stepLeft = 0; } // a half-taken step is dropped: you stay on your tile
    S.t = toT;
    emit(S, out, { kind: 'drift', from: Math.round(from * 100) / 100, to: toT });
    clockEvents(S, P, out);
    if (!S.ended) cueScan(S, P, out);
    return out;
  }

  /* ---------- cues ---------- */
  var SENSE_HINT = {
    taste: T('A warm smell, toward {p}', '一股暖香，从{p}那边飘来'),
    sound: T('A sound on the air, toward {p}', '一阵声音，从{p}那边传来'),
    sight: T('Something catches the light, toward {p}', '{p}那边，有什么在发亮'),
    people: T('Voices and laughter, toward {p}', '{p}那边，有人在说笑'),
    quiet: T('A quiet spot calls, toward {p}', '{p}那边很安静，想去坐坐')
  };
  function compass(from, to) {
    var dx = to.x - from.x, dy = to.y - from.y;
    if (!dx && !dy) return null;
    var a = Math.atan2(-dy, dx) * 180 / Math.PI; // 0 = east, 90 = north
    var names = ['E', 'NE', 'N', 'NW', 'W', 'SW', 'S', 'SE'];
    return names[((Math.round(a / 45) % 8) + 8) % 8];
  }
  function cueHint(m) {
    var h = SENSE_HINT[m.sense] || SENSE_HINT.quiet, pn = placeNameT(m.place);
    return T(h.en.replace('{p}', pn.en), h.zh.replace('{p}', pn.zh));
  }
  // Q1 audit: cue arrows and tile counts follow the walkable path (first step and step count), not the straight line.
  var PATHC = {}, PATHC_N = 0;
  function pathInfo(S, P, to) {
    var here = S.pos;
    var key = [here.x, here.y, to.x, to.y, zonesToday(S, P).join(), gearNow(S, P).join(), (P.revealed || []).length,
      S.t >= S.ctx.sunset ? 1 : 0, MO().weatherAt(S.ctx, S.t)].join('|');
    if (Object.prototype.hasOwnProperty.call(PATHC, key)) return PATHC[key];
    var p = MP().path(mapc().map, here, to, mapCtx(S, P));
    var r = p ? { len: p.length, first: p.length ? { x: p[0].x, y: p[0].y } : null, min: p.reduce(function (a, q) { var c = stepMinutes(S, P, q.x, q.y); return a + (c < Infinity ? c : 0); }, 0) } : null;
    if (++PATHC_N > 2000) { PATHC = {}; PATHC_N = 0; }
    PATHC[key] = r;
    return r;
  }
  function cues(S, P) {
    var Mo = MO(), mm = momc(), zones = zonesToday(S, P), view = progressView(S, P), out = [], t = S.t;
    var here = S.pos, yest = P.yesterday || [];
    for (var i = 0; i < mm.list.length; i++) {
      var m = mm.list[i];
      if (has(S.caught, m.id) || S.lost[m.id]) continue;
      var pl = placeXY(m.place);
      if (!pl || !has(zones, pl.zone)) continue;
      var isY = has(yest, m.id), lead = isY ? CUE_LEAD_Y : CUE_LEAD;
      var ws = Mo.windows(m, S.ctx), w = null;
      for (var j = 0; j < ws.length; j++) if (t >= ws[j][0] - lead && t <= ws[j][1]) { w = ws[j]; break; }
      if (!w) continue;
      if (Mo.waitTime(m, S.ctx, w[0], view, S.caught) < 0) continue; // a condition other than the clock fails
      // APPEAL 0654d558: a cue lives and fades by its real last start (window end less the stay), the time it shows
      var last = Math.max(w[0], w[1] - (m.stay || 10));
      var phase, s, fadeAt = last - CUE_FADE * (last - w[0]);
      if (t < w[0]) { phase = 'coming'; s = CUE_MIN + (1 - CUE_MIN) * (t - (w[0] - lead)) / lead; if (isY) s += CUE_Y_BOOST; s = Math.min(s, CUE_COMING_MAX); }
      else if (t < fadeAt) { phase = 'live'; s = 1; }
      else { phase = 'fading'; s = Math.max(0, (last - t) / Math.max(1, last - fadeAt)); }
      s = Math.max(0, Math.min(1, s));
      var known = P.moments[m.id] != null || isY;
      var c = { id: m.id, place: m.place, x: pl.x, y: pl.y, sense: m.sense, phase: phase, strength: Math.round(s * 1000) / 1000,
        dir: null, dist: 0, hint: cueHint(m), known: known, yesterday: isY, focus: S.focus === m.id,
        from: w[0], to: last, end: w[1], need: needOf(m), catchable: !homeLocked(S, m) && Mo.waitTime(m, S.ctx, t, view, S.caught) >= 0 };
      var pi = (here.x === pl.x && here.y === pl.y) ? { len: 0, first: null } : pathInfo(S, P, pl);
      c.reachable = !!pi; c.dist = pi ? pi.len : manhattan(here, pl);
      // stranger bfa2e352: "X前到" must be true: the walk (free while day 1-2 waits) must land by the shown last start
      c.eta = walkWaits(S) ? 0 : (pi && pi.min) || 0; c.inTime = t + c.eta <= c.to + 1e-9; c.dir = pi && pi.first ? compass(here, pi.first) : compass(here, pl);
      if (known) { c.name = clone(m.name); c.icon = m.icon; }
      // scorer F r3: a cue that can no longer pay says why (too late for its stay, weather, home before a day out)
      if (!c.catchable) c.why = homeLocked(S, m) ? T('Home counts after a moment out in town.', '先在镇上品味一刻，回家才算数。')
        : (Mo.available(m, S.ctx, t, view, S.caught) || {}).reason || null;
      // appeal (choices): what else each way is worth besides the chain. tags: 'new' (never savoured), 'quest' (counts
      // toward the open quest); person: a resident who is there while the moment can be savoured (story value)
      c.tags = [];
      if (P.moments[m.id] == null) c.tags.push('new');
      if (questWants(S, P, m.place)) c.tags.push('quest');
      var who = personAt(S, P, m.place, Math.max(t, w[0]), w[1]);
      if (who) c.person = who;
      out.push(c);
    }
    out.sort(function (a, b) { return (b.focus ? 1 : 0) - (a.focus ? 1 : 0) || b.strength - a.strength || a.dist - b.dist || (a.id < b.id ? -1 : 1); });
    return out;
  }
  // A resident at placeId some time in [a, b] today (schedule, weekday, weather), not yet met today; the open invitation counts.
  function personAt(S, P, placeId, a, b) {
    var iv = S.invite;
    if (iv && !S.inviteDone && iv.place === placeId && iv.from < b && iv.to > a) return iv.person;
    var ps = WD().people || [];
    for (var i = 0; i < ps.length; i++) {
      var p = ps[i];
      if (has(S.met, p.id)) continue;
      var sc = p.schedule || [];
      for (var j = 0; j < sc.length; j++) {
        var e = sc[j];
        if (e.place !== placeId || e.from >= b || e.to <= a) continue;
        if (e.weekday && !has(e.weekday, S.ctx.weekday)) continue;
        if (e.weather && !has(e.weather, MO().weatherAt(S.ctx, Math.max(a, e.from)))) continue;
        return p.id;
      }
    }
    return null;
  }
  var TRAIL = {}, TRAIL_N = 0;
  function trail(S, P, id, n) {
    if (n == null) n = 6;
    var m = momc().byId[id], pl = m && placeXY(m.place);
    if (!pl) return [];
    var key = [id, S.pos.x, S.pos.y, zonesToday(S, P).join(), gearNow(S, P).join(), (P.revealed || []).length, S.t >= S.ctx.sunset ? 1 : 0, n].join('|');
    if (TRAIL[key]) return TRAIL[key].map(function (p) { return { x: p.x, y: p.y }; });
    var p = MP().path(mapc().map, { x: pl.x, y: pl.y }, S.pos, mapCtx(S, P)) || [];
    var res = [];
    for (var i = 0; i < p.length && res.length < n; i++) {
      if (p[i].x === S.pos.x && p[i].y === S.pos.y) break;
      res.push({ x: p[i].x, y: p[i].y });
    }
    if (++TRAIL_N > 300) { TRAIL = {}; TRAIL_N = 0; }
    TRAIL[key] = res;
    return res.map(function (q) { return { x: q.x, y: q.y }; });
  }

  /* ---------- evening ---------- */
  function endDay(S, P) {
    if (S.summary) return S.summary;
    norm(P);
    var out = [];
    if (!S.ended) finish(S, isHome(S) ? 'home' : 'late', out);
    if (S.inviteStayed) inviteFinish(S, P, out); // the day ended while a savour held a finished stay: it still counts
    var tomorrow = Object.keys(S.seen).filter(function (id) { return S.seen[id] && !has(S.caught, id); })
      .sort(function (a, b) { return (S.seen[a] - S.seen[b]) || (a < b ? -1 : a > b ? 1 : 0); }).slice(0, TOMORROW_MAX).sort();
    var senses = {};
    S.caught.forEach(function (id) { var m = momc().byId[id]; if (m) senses[m.sense] = (senses[m.sense] || 0) + 1; });
    var home = isHome(S), postcard = null, bestBefore = P.best || 0;
    var q = questFor(S.dayIndex);
    if (q) {
      var qr = questRec(P, q);
      // today's card told the want (its morning ask, or the first evening's ask): later mornings may echo it (story.js questTold)
      qr.told = true;
      if (qr.state === 'open' && S.dayIndex >= q.due) { qr.state = 'missed'; S.questMissed = q.id; }
    }
    if (S.caught.length >= DAY_POSTCARD_MIN && S.lanternHome) {
      postcard = { id: 'day' + S.dayIndex, day: S.dayIndex, kind: 'lantern', moments: S.caught.slice(), weather: S.ctx.weather, points: S.points };
      P.postcards.push(postcard);
    }
    var goal = S.chainGoal ? { n: S.chainGoal, hit: !!S.goalHit, best: S.bestCombo } : null;
    if (goal && goal.hit) { P.postcards.push({ id: 'goal' + S.dayIndex, day: S.dayIndex, kind: 'goal', title: S.dayIndex < CHAIN_DAY ? T('Day ' + (S.dayIndex + 1) + ': all in one go', '第 ' + (S.dayIndex + 1) + ' 天：一气呵成') : T('Day ' + (S.dayIndex + 1) + ': the ×' + S.chainGoal + ' chain', '第 ' + (S.dayIndex + 1) + ' 天：连击 ×' + S.chainGoal), moments: S.caught.slice(), weather: S.ctx.weather, points: S.points, goal: S.chainGoal }); }
    if (goal) P.chainCarry = { day: S.dayIndex + 1, n: 2 };
    var sum = {
      goal: goal, dayIndex: S.dayIndex, points: S.points, savoured: S.caught.slice(), firsts: S.firsts.slice(), bestCombo: S.bestCombo,
      senses: senses, lanternHome: S.lanternHome, homeAt: S.homeAt, late: !home,
      // home while the lanterns were lit, but too few moments savoured for the bonus
      homeShort: !S.lanternHome && S.homeAt != null && S.homeAt >= S.ctx.sunset && (S.homeAt < S.ctx.sunset + LANTERN_MIN || day1(S)), needSavours: LANTERN_MIN_SAVOURS,
      invite: { done: S.inviteDone, grants: clone(S.inviteGrants || []), person: S.invite ? S.invite.person : null, answer: S.inviteAnswer || null },
      tomorrow: tomorrow, postcard: postcard, met: S.met.slice(), weather: S.ctx.weather,
      journal: { got: Object.keys(P.moments).length, total: momc().list.length },
      quest: questView(S, P), best: bestBefore
    };
    P.yesterday = tomorrow.slice();
    P.journal.push({ day: S.dayIndex, caught: S.caught.slice(), firsts: S.firsts.slice(), points: S.points, bestCombo: S.bestCombo,
      lanternHome: S.lanternHome, weather: S.ctx.weather, met: S.met.slice(), invite: S.inviteDone ? S.invite.person : null });
    if (P.journal.length > JOURNAL_CAP) P.journal.splice(0, P.journal.length - JOURNAL_CAP);
    if (S.invite) P.invites.last = S.invite.person;
    P.best = Math.max(P.best || 0, S.points);
    P.dayIndex = S.dayIndex + 1;
    P.days = (P.days || 0) + 1;
    // favours earned today are used tomorrow
    var kinds = Object.keys(P.favours).sort().filter(function (k) { return P.favours[k] > 0; });
    kinds.forEach(function (k) { P.favours[k]--; });
    P.favourDay = { day: P.dayIndex, kinds: kinds };
    // gear promised for tomorrow (Bo's rowboat) is yours now, so its district opens tonight
    sum.gearTomorrow = P.pendingGear.slice();
    P.pendingGear.forEach(function (id) { if (!has(P.gear, id)) P.gear.push(id); });
    P.pendingGear = [];
    sum.opened = syncZones(P);
    sum.nextOpen = nextOpen(P);
    sum.favoursTomorrow = kinds.slice();
    S.summary = sum;
    return sum;
  }

  // The next district to open by the schedule (day is 1-based: the first day you can walk there), or null.
  // The isles count only while Bo's day-3 offer is still ahead (after that they open with any boat).
  function nextOpen(P) {
    var z = openZones(P);
    for (var i = 0; i < ZONE_PLAN.length; i++) {
      var e = ZONE_PLAN[i];
      if (has(z, e.zone) || has(P.zones, e.zone) || e.open < P.dayIndex) continue;
      if (e.via && P.dayIndex > BOAT_INVITE_DAY) continue;
      var r = { zone: e.zone, day: Math.max(e.open, P.dayIndex) + 1 };
      if (e.via) { r.via = e.via; r.inviteDay = BOAT_INVITE_DAY + 1; }
      return r;
    }
    return null;
  }

  /* ---------- view ---------- */
  function view(S, P) {
    var st = S.step, sav = null;
    if (S.savour) {
      var m = momc().byId[S.savour.id];
      sav = { id: S.savour.id, got: S.savour.got, need: S.savour.need, sense: m && m.sense, place: m && m.place,
        // Q2: does this savour keep the chain (started inside the gap, with a new sense)?
        chain: S.lastCatchT != null && S.savour.startT - S.lastCatchT <= COMBO_GAP && !!m && S.lastSense !== m.sense, kind: S.savour.kind || null };
    }
    var moving = !!st;
    var wantsMove = !!(st || (S.path && S.path.length) || S.dir);
    var gear = gearNow(S, P);
    return {
      t: S.t, clock: fmt(S.t), dayIndex: S.dayIndex, weekday: S.ctx.weekday, weather: MO().weatherAt(S.ctx, S.t),
      pos: { x: S.pos.x, y: S.pos.y }, to: st ? { x: st.x, y: st.y } : null, moving: moving,
      progress: st ? Math.max(0, Math.min(1, 1 - S.stepLeft / st.cost)) : 0, stepMinutes: st ? st.cost : 0,
      gazing: S.gazing && !wantsMove, gazeRate: has(gear, 'blanket') ? GAZE_BLANKET : GAZE,
      savour: sav, combo: S.combo, lastSense: S.lastSense || null, comboLive: S.lastCatchT != null && S.t - S.lastCatchT <= COMBO_GAP,
      comboLeft: S.lastCatchT != null ? Math.max(0, COMBO_GAP - (S.t - S.lastCatchT)) : 0,
      chainGoal: S.chainGoal || 0, goalHit: !!S.goalHit, carry: !!S.carry, choice: CHOICE, choices: CHOICE ? choices(S, P) : [], toDusk: Math.max(0, S.ctx.sunset - S.t),
      points: S.points, sunset: S.ctx.sunset, lanternsOutAt: S.ctx.sunset + LANTERN_MIN,
      lanternsLit: lanternsLit(S), dark: S.t >= S.ctx.sunset, endAt: endLimit(S, P), lanternsWait: day1(S), walkWaits: walkWaits(S), daySense: S.daySense || null,
      place: (function () { var p = placeAt(S.pos.x, S.pos.y); return p ? p.id : null; })(),
      atHome: isHome(S), canEnd: canEnd(S), ended: S.ended, endReason: S.endReason,
      invite: S.invite, inviteDone: S.inviteDone, inviteGot: S.inviteGot, inviteNeed: INVITE_STAY,
      caught: S.caught.length, gear: gear, tempGear: (S.tempGear || []).slice(), zones: zonesToday(S, P),
      pathLeft: S.path ? S.path.length : 0, quest: questView(S, P)
    };
  }

  return {
    REAL_MS_PER_MIN: REAL_MS_PER_MIN, WALK_RATE: WALK_RATE, BEST_PTS: BEST_PTS, GOAL_PTS: GOAL_PTS, goalFor: goalFor, senseSet: senseSet, setChoiceClock: setChoiceClock, choices: choices, pick: pick, commit: commit, SNAP_MIN: SNAP_MIN, SHARE_MIN: SHARE_MIN, SLOW_MIN: SLOW_MIN, SLOW_MAX: SLOW_MAX, savourBest: savourBest, savourFinish: savourFinish, savourEarly: savourEarly, EARLY_MIN: EARLY_MIN, savourSlip: savourSlip, daySenseFor: daySenseFor, GAZE: GAZE, GAZE_BLANKET: GAZE_BLANKET, DAY_START: DAY_START,
    SAVOUR_MUL: SAVOUR_MUL, SAVOUR_PAD: SAVOUR_PAD, LANTERN_MIN: LANTERN_MIN, LANTERN_BONUS: LANTERN_BONUS, COMBO_GAP: COMBO_GAP, COMBO_PTS_MAX: COMBO_PTS_MAX, INVITE_STAY: INVITE_STAY,
    outSavours: outSavours, FOCUS_AWAY: FOCUS_AWAY, SEEN_R: SEEN_R, SIGHT_R: SIGHT_R, TOMORROW_MAX: TOMORROW_MAX, LANTERN_MIN_SAVOURS: LANTERN_MIN_SAVOURS, LATE_END: LATE_END, LATE_END_LANTERN: LATE_END_LANTERN,
    newGame: newGame, newDay: newDay, setDir: setDir, goTo: goTo, setGaze: setGaze, tick: tick, drift: drift,
    cues: cues, trail: trail, endDay: endDay, openZones: openZones, fmt: fmt,
    placeAt: placeAt, isHome: isHome, canEnd: canEnd, view: view,
    /* extras */
    map: function () { return mapc().map; }, home: function () { var h = mapc().home; return { x: h.x, y: h.y }; },
    WAIT_N: WAIT_N, walkWaits: walkWaits, stepMinutes: stepMinutes, zonesToday: zonesToday, gearNow: gearNow, lanternsLit: lanternsLit,
    whyBlocked: whyBlocked, cueHint: cueHint, questFor: questFor
  };
})();
(typeof window !== 'undefined' ? window : globalThis).LongWayStroll = LongWayStrollApi;
