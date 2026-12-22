/* The Long Way Round (绕远路): the world map, terrain costs, routing and fog.
 * Plain script, no DOM. Loads in the browser and in node (vm.runInContext).
 * Exposes LongWayMap = {create, stepCost, neighbors, path, reveal, fogFresh, hiddenSpots, ...}.
 *
 * Coordinates: x = column 0..W-1 (west to east), y = row 0..H-1 (north to south).
 * Geography:
 *   rows 0-4   HILLS (west) behind a rock ridge on row 5, reached only by the rail tunnel.
 *   x 10-13    RIVER: the river runs down column 10 into the sea; its east bank is
 *              reached by the old bridge (from town) or the ferry (from the hills).
 *   rows 6-13  TOWN: home sits middle-south, roads link the main places; the best views
 *              (cliff, cove, lighthouse) sit off-road.
 *   rows 14-17 ISLANDS: open sea with two small isles, boat only.
 */
(function () {
  'use strict';

  var W = 14;
  var H = 18;

  // Terrain rows. Places sit on top of these (their tile becomes t:'place', base:<this>).
  //            x: 0123456789ABCD
  var ROWS = [
    ',,,fff,^^^~ff#', // 0  starfield (1,0)
    ',,-fff,^^^~,ff', // 1  spring (4,1), hilltop (8,1) | heronpool (11,1)
    'f,---,,,^,~rff', // 2  meadow_bench (5,2) | hidden reeds (11,2)
    'fff,,-,,,,~-f,', // 3  orchard (2,3), windmill (7,3) | ferry (10,3)
    'fff,,-,,,,~-,,', // 4
    '#####=####~-,f', // 5  ridge; tunnel (5,5)
    '^,,-,=,,ff~-,f', // 6  library (3,6), station (5,6)
    '^^,-,=,,,,~-,,', // 7  garden (8,7)
    '^^=,====-,~-,,', // 8  cliff (0,8), postoffice (2,8), square (4,8), cafe (7,8) | mill (12,8)
    '^-,,==,,-,~-,,', // 9  bakery (5,9)
    '#--=======~=-,', // 10 oldbridge (10,10)
    '~-,,=,,^#r~,,f', // 11 bathhouse (2,11), home (5,11), hidden reeds (9,11)
    '~-::=::^#:~,:#', // 12 lighthouse (1,12), cove (9,12) | reeds (11,12)
    '~~::=:::::~::#', // 13 beach (5,13) | boathouse (11,13)
    '~~~~~~~~~~~~~~', // 14 pier (4,14)
    '~::~~~~~~~::~~', // 15 isle_dock (2,15)
    '~:,:~~~~~:^,~~', // 16 shell_beach (1,16) | lighthouse_isle (10,16), isle_chapel (11,16)
    '~~:~~~~~~~#:~~'  // 17 seal_rocks (11,17)
  ];

  // Zone rows: T town, H hills, R river, I islands (the open sea belongs to the islands).
  var ZONE_ROWS = [
    'HHHHHHHHHHRRRR',
    'HHHHHHHHHHRRRR',
    'HHHHHHHHHHRRRR',
    'HHHHHHHHHHRRRR',
    'HHHHHHHHHHRRRR',
    'HHHHHHHHHHRRRR',
    'TTTTTTTTTTRRRR',
    'TTTTTTTTTTRRRR',
    'TTTTTTTTTTRRRR',
    'TTTTTTTTTTRRRR',
    'TTTTTTTTTTRRRR',
    'ITTTTTTTTTRRRR',
    'ITTTTTTTTTRRRR',
    'IITTTTTTTTRRRR',
    'IIIITIIIIIIIII',
    'IIIIIIIIIIIIII',
    'IIIIIIIIIIIIII',
    'IIIIIIIIIIIIII'
  ];

  var LEGEND = {
    '=': 'road',
    '-': 'path',
    ',': 'meadow',
    ':': 'sand',
    'f': 'forest',
    '^': 'hill',
    'r': 'reeds',
    '~': 'water',
    '#': 'rock'
  };
  var ZONE_LEGEND = { T: 'town', H: 'hills', R: 'river', I: 'islands' };

  // Minutes per step onto a tile (cardinal moves only).
  var COST = {
    road: 10, path: 15, meadow: 20, sand: 25, forest: 35, hill: 50,
    reeds: 40, water: Infinity, rock: Infinity, place: 10
  };
  var BOAT_WATER = 20;

  var TERRAIN = {
    road:   { name: { en: 'Road', zh: '大路' } },
    path:   { name: { en: 'Path', zh: '小径' } },
    meadow: { name: { en: 'Meadow', zh: '草地' } },
    sand:   { name: { en: 'Sand', zh: '沙地' } },
    forest: { name: { en: 'Woods', zh: '树林' } },
    hill:   { name: { en: 'Hill', zh: '山坡' } },
    reeds:  { name: { en: 'Reeds', zh: '芦苇丛' } },
    water:  { name: { en: 'Water', zh: '水面' } },
    rock:   { name: { en: 'Rocks', zh: '岩石' } },
    place:  { name: { en: 'Place', zh: '地点' } }
  };

  var ZONES = [
    { id: 'town', name: { en: 'Seaside Town', zh: '海边小镇' }, unlock: null,
      hint: { en: 'Open from the start', zh: '一开始就能去' } },
    { id: 'hills', name: { en: 'Hills Beyond', zh: '隧道后山' }, unlock: { gear: 'mappiece' },
      hint: { en: 'Through the rail tunnel. Opens on day 5, or sooner with the old map piece', zh: '穿过铁路隧道。第 5 天开放，找到旧地图残片还能更早' } },
    { id: 'river', name: { en: 'River Bend', zh: '河湾' }, unlock: { day: 10 },
      hint: { en: 'Over the old bridge. It reopens on day 7', zh: '走老石桥过河。第 7 天修好' } },
    { id: 'islands', name: { en: 'Outer Isles', zh: '外海小岛' }, unlock: { gear: 'boat' },
      hint: { en: 'Across the sea. You need a rowboat: Bo the boatman, at the pier, may lend his from day 3', zh: '在海的那边。要有一条小船：船夫阿波从第 3 天起也许会在栈桥借你' } }
  ];

  // kind: home | food | people | view | shore | nature | crossing | quiet
  var PLACES = [
    // town
    { id: 'home',       x: 5,  y: 11, zone: 'town', icon: '🏠', kind: 'home',     name: { en: 'Home', zh: '我的小屋' } },
    { id: 'bakery',     x: 5,  y: 9,  zone: 'town', icon: '🥖', kind: 'food',     name: { en: 'Bakery', zh: '面包房' } },
    { id: 'square',     x: 4,  y: 8,  zone: 'town', icon: '⛲', kind: 'people',   name: { en: 'Square', zh: '小广场' } },
    { id: 'postoffice', x: 2,  y: 8,  zone: 'town', icon: '📮', kind: 'people',   name: { en: 'Post Office', zh: '邮局' } },
    { id: 'cafe',       x: 7,  y: 8,  zone: 'town', icon: '☕', kind: 'food',     name: { en: 'Café', zh: '咖啡馆' } },
    { id: 'garden',     x: 8,  y: 7,  zone: 'town', icon: '🌷', kind: 'nature',   name: { en: 'Garden', zh: '社区花园' } },
    { id: 'station',    x: 5,  y: 6,  zone: 'town', icon: '🚉', kind: 'people',   name: { en: 'Station', zh: '小火车站' } },
    { id: 'library',    x: 3,  y: 6,  zone: 'town', icon: '📚', kind: 'quiet',    name: { en: 'Library', zh: '图书馆' } },
    { id: 'bathhouse',  x: 2,  y: 11, zone: 'town', icon: '♨️', kind: 'quiet',    name: { en: 'Bathhouse', zh: '老澡堂' } },
    { id: 'pier',       x: 4,  y: 14, zone: 'town', icon: '🎣', kind: 'shore',    name: { en: 'Pier', zh: '栈桥' } },
    { id: 'beach',      x: 5,  y: 13, zone: 'town', icon: '🏖️', kind: 'shore',    name: { en: 'Beach', zh: '沙滩' } },
    { id: 'lighthouse', x: 1,  y: 12, zone: 'town', icon: '🗼', kind: 'view',     name: { en: 'Lighthouse', zh: '灯塔' } },
    { id: 'cliff',      x: 0,  y: 8,  zone: 'town', icon: '🌄', kind: 'view',     name: { en: 'Cliff Top', zh: '海崖' } },
    { id: 'cove',       x: 9,  y: 12, zone: 'town', icon: '🌊', kind: 'shore',    name: { en: 'Hidden Cove', zh: '小海湾' } },
    // hills
    { id: 'tunnel',       x: 5, y: 5, zone: 'hills', icon: '🚇', kind: 'crossing', name: { en: 'Rail Tunnel', zh: '铁路隧道' } },
    { id: 'meadow_bench', x: 5, y: 2, zone: 'hills', icon: '🪑', kind: 'quiet',    name: { en: 'Meadow Bench', zh: '草坡长椅' } },
    { id: 'windmill',     x: 7, y: 3, zone: 'hills', icon: '🌬️', kind: 'view',     name: { en: 'Windmill', zh: '老风车' } },
    { id: 'orchard',      x: 2, y: 3, zone: 'hills', icon: '🍎', kind: 'food',     name: { en: 'Orchard', zh: '果园' } },
    { id: 'spring',       x: 4, y: 1, zone: 'hills', icon: '💧', kind: 'quiet',    name: { en: 'Woodland Spring', zh: '山泉' } },
    { id: 'hilltop',      x: 8, y: 1, zone: 'hills', icon: '⛰️', kind: 'view',     name: { en: 'Hilltop', zh: '山顶' } },
    { id: 'starfield',    x: 1, y: 0, zone: 'hills', icon: '✨', kind: 'view',     name: { en: 'Star Field', zh: '观星坡' } },
    // river
    { id: 'ferry',     x: 10, y: 3,  zone: 'river', icon: '⛴️', kind: 'crossing', name: { en: 'Ferry', zh: '渡口' } },
    { id: 'heronpool', x: 11, y: 1,  zone: 'river', icon: '🪶', kind: 'nature',   name: { en: 'Heron Pool', zh: '鹭鸶潭' } },
    { id: 'mill',      x: 12, y: 8,  zone: 'river', icon: '⚙️', kind: 'people',   name: { en: 'Water Mill', zh: '水磨坊' } },
    { id: 'oldbridge', x: 10, y: 10, zone: 'river', icon: '🌉', kind: 'crossing', name: { en: 'Old Bridge', zh: '老石桥' } },
    { id: 'reeds',     x: 11, y: 12, zone: 'river', icon: '🌾', kind: 'nature',   name: { en: 'Reed Beds', zh: '芦苇荡' } },
    { id: 'boathouse', x: 11, y: 13, zone: 'river', icon: '🛶', kind: 'shore',    name: { en: 'Boathouse', zh: '船屋' } },
    // islands
    { id: 'isle_dock',       x: 2,  y: 15, zone: 'islands', icon: '⚓', kind: 'crossing', name: { en: 'Island Dock', zh: '小岛码头' } },
    { id: 'shell_beach',     x: 1,  y: 16, zone: 'islands', icon: '🐚', kind: 'shore',    name: { en: 'Shell Beach', zh: '贝壳滩' } },
    { id: 'lighthouse_isle', x: 10, y: 16, zone: 'islands', icon: '🗼', kind: 'view',     name: { en: 'Isle Light', zh: '岛上灯塔' } },
    { id: 'isle_chapel',     x: 11, y: 16, zone: 'islands', icon: '⛪', kind: 'quiet',    name: { en: 'Island Chapel', zh: '小教堂' } },
    { id: 'seal_rocks',      x: 11, y: 17, zone: 'islands', icon: '🦭', kind: 'nature',   name: { en: 'Seal Rocks', zh: '海豹礁' } }
  ];

  // Every reeds tile is hidden until revealed (by gear, a moment grant {reveal:[x,y]}, or a surprise).
  var HIDDEN = [
    // The cove's direct approach from the east road: a reed gap behind the dunes.
    // Without it the cove is only reachable the long way, along the sand from the beach.
    { x: 9, y: 11, zone: 'town', revealedBy: { gear: 'boots' },
      name: { en: 'Reed gap to the cove', zh: '通往海湾的芦苇缝' } },
    // A reed path from the ferry landing straight to the heron pool (otherwise three woods tiles round).
    { x: 11, y: 2, zone: 'river', revealedBy: { moment: 'reed_warbler' },
      name: { en: 'Reed path to the heron pool', zh: '去鹭鸶潭的芦苇小道' } }
  ];

  function idx(map, x, y) { return y * map.w + x; }
  function inBounds(map, x, y) { return x >= 0 && y >= 0 && x < map.w && y < map.h; }

  function toSet(v) {
    if (!v) return null;
    if (typeof v.has === 'function') return v;
    if (Array.isArray(v)) return new Set(v);
    if (typeof v === 'object') return new Set(Object.keys(v).filter(function (k) { return v[k]; }));
    return null;
  }
  function has(setLike, key) {
    var s = toSet(setLike);
    return !!(s && s.has(key));
  }

  function create() {
    var tiles = [];
    var byPos = {};
    var places = {};
    PLACES.forEach(function (p) {
      byPos[p.x + ',' + p.y] = p.id;
      places[p.id] = { id: p.id, x: p.x, y: p.y, zone: p.zone, icon: p.icon, kind: p.kind,
        name: { en: p.name.en, zh: p.name.zh } };
    });
    var hiddenAt = {};
    HIDDEN.forEach(function (h) { hiddenAt[h.x + ',' + h.y] = true; });
    for (var y = 0; y < H; y++) {
      for (var x = 0; x < W; x++) {
        var base = LEGEND[ROWS[y].charAt(x)];
        var zone = ZONE_LEGEND[ZONE_ROWS[y].charAt(x)];
        var pid = byPos[x + ',' + y] || null;
        var tile = { x: x, y: y, t: pid ? 'place' : base, base: base, zone: zone, place: pid };
        if (base === 'reeds' && !pid) tile.hidden = true;
        tiles.push(tile);
      }
    }
    var home = places.home;
    return {
      w: W,
      h: H,
      tiles: tiles,
      places: places,
      home: { x: home.x, y: home.y },
      zones: ZONES.map(function (z) {
        return { id: z.id, name: { en: z.name.en, zh: z.name.zh },
          unlock: z.unlock ? JSON.parse(JSON.stringify(z.unlock)) : null,
          hint: { en: z.hint.en, zh: z.hint.zh } };
      }),
      hiddenSpots: hiddenSpotsCopy()
    };
  }

  function hiddenSpotsCopy() {
    return HIDDEN.map(function (h) {
      return { x: h.x, y: h.y, zone: h.zone, revealedBy: JSON.parse(JSON.stringify(h.revealedBy)),
        name: { en: h.name.en, zh: h.name.zh } };
    });
  }

  function tileAt(map, x, y) {
    if (!inBounds(map, x, y)) return null;
    return map.tiles[idx(map, x, y)];
  }
  function placeAt(map, x, y) {
    var t = tileAt(map, x, y);
    return t && t.place ? map.places[t.place] : null;
  }

  function zoneOpen(ctx, zone) {
    if (!ctx || ctx.openZones == null) return true; // no list given: treat every zone as open
    return has(ctx.openZones, zone);
  }
  function isRevealed(ctx, x, y) {
    if (!ctx || !ctx.revealed) return false;
    return has(ctx.revealed, x + ',' + y);
  }

  // Minutes to step ONTO (x,y), or Infinity.
  // ctx = {gear, night, weather, openZones, revealed}
  //   bike: road x0.5 | boat: water passable at 20 | boots: hill and forest x0.8
  //   rain: forest and hill x1.25 | wind: sand x1.2 (not with the hat)
  //   night without lantern: every non-road tile x1.5
  function stepCost(map, x, y, ctx) {
    ctx = ctx || {};
    var tile = tileAt(map, x, y);
    if (!tile) return Infinity;
    if (!zoneOpen(ctx, tile.zone)) return Infinity;
    var gear = toSet(ctx.gear) || new Set();
    var t = tile.t;
    var base;
    if (t === 'place') base = COST.place;
    else if (t === 'rock') return Infinity;
    else if (t === 'water') {
      if (!gear.has('boat')) return Infinity;
      base = BOAT_WATER;
    } else if (t === 'reeds') {
      if (!isRevealed(ctx, x, y)) return Infinity;
      base = COST.reeds;
    } else {
      base = COST[t];
      if (base == null) return Infinity;
    }
    var mul = 1;
    if (t === 'road' && gear.has('bike')) mul *= 0.5;
    if ((t === 'hill' || t === 'forest') && gear.has('boots')) mul *= 0.8;
    if ((t === 'hill' || t === 'forest') && ctx.weather === 'rain') mul *= 1.25;
    if (t === 'sand' && ctx.weather === 'wind' && !gear.has('hat')) mul *= 1.2;
    if (ctx.night && t !== 'road' && !gear.has('lantern')) mul *= 1.5;
    return Math.round(base * mul);
  }

  // Cardinal neighbours inside the map, in N, E, S, W order.
  function neighbors(map, x, y) {
    var out = [];
    var d = [[0, -1], [1, 0], [0, 1], [-1, 0]];
    for (var i = 0; i < 4; i++) {
      var nx = x + d[i][0], ny = y + d[i][1];
      if (inBounds(map, nx, ny)) out.push({ x: nx, y: ny });
    }
    return out;
  }

  // Dijkstra from `from`. Returns {dist:Float64Array-like array, prev:array} over tile indices.
  function dijkstra(map, from, ctx) {
    var n = map.w * map.h;
    var dist = new Array(n);
    var prev = new Array(n);
    var done = new Array(n);
    var cost = new Array(n);
    for (var i = 0; i < n; i++) {
      dist[i] = Infinity; prev[i] = -1; done[i] = false;
      cost[i] = stepCost(map, i % map.w, Math.floor(i / map.w), ctx);
    }
    if (!inBounds(map, from.x, from.y)) return { dist: dist, prev: prev };
    var s = idx(map, from.x, from.y);
    dist[s] = 0;
    for (;;) {
      var u = -1, best = Infinity;
      for (var j = 0; j < n; j++) {
        if (!done[j] && dist[j] < best) { best = dist[j]; u = j; }
      }
      if (u < 0) break;
      done[u] = true;
      var ns = neighbors(map, u % map.w, Math.floor(u / map.w));
      for (var k = 0; k < ns.length; k++) {
        var v = idx(map, ns[k].x, ns[k].y);
        if (done[v] || cost[v] === Infinity) continue;
        var nd = dist[u] + cost[v];
        if (nd < dist[v]) { dist[v] = nd; prev[v] = u; }
      }
    }
    return { dist: dist, prev: prev };
  }

  // Fastest path from `from` to `to` as [{x,y}] excluding `from`, or null if unreachable.
  function path(map, from, to, ctx) {
    if (!from || !to || !inBounds(map, from.x, from.y) || !inBounds(map, to.x, to.y)) return null;
    if (from.x === to.x && from.y === to.y) return [];
    if (stepCost(map, to.x, to.y, ctx) === Infinity) return null;
    var r = dijkstra(map, from, ctx);
    var t = idx(map, to.x, to.y);
    if (r.dist[t] === Infinity) return null;
    var out = [];
    var s = idx(map, from.x, from.y);
    for (var c = t; c !== s; c = r.prev[c]) out.push({ x: c % map.w, y: Math.floor(c / map.w) });
    out.reverse();
    return out;
  }

  // Total minutes to walk a path (list of steps, excluding the start).
  function pathCost(map, steps, ctx) {
    var total = 0;
    for (var i = 0; i < (steps || []).length; i++) total += stepCost(map, steps[i].x, steps[i].y, ctx);
    return total;
  }

  // Minutes from `from` to every tile: array indexed y*w+x (Infinity if unreachable).
  function travelTimes(map, from, ctx) {
    return dijkstra(map, from, ctx).dist;
  }

  // fog: string of '0'/'1' (1 = seen), length w*h. Reveals a rounded disc of radius r.
  function reveal(map, fog, x, y, r) {
    if (r == null) r = 1;
    var n = map.w * map.h;
    var arr = (typeof fog === 'string' && fog.length === n) ? fog.split('') : new Array(n + 1).join('0').split('');
    for (var dy = -r; dy <= r; dy++) {
      for (var dx = -r; dx <= r; dx++) {
        if (dx * dx + dy * dy > r * r + r) continue;
        var nx = x + dx, ny = y + dy;
        if (inBounds(map, nx, ny)) arr[idx(map, nx, ny)] = '1';
      }
    }
    return arr.join('');
  }

  function fogFresh(map) {
    return reveal(map, new Array(map.w * map.h + 1).join('0'), map.home.x, map.home.y, 2);
  }

  function isFogged(map, fog, x, y) {
    if (typeof fog !== 'string' || !inBounds(map, x, y)) return true;
    return fog.charAt(idx(map, x, y)) !== '1';
  }

  (typeof window !== 'undefined' ? window : globalThis).LongWayMap = {
    W: W,
    H: H,
    ROWS: ROWS.slice(),
    ZONE_ROWS: ZONE_ROWS.slice(),
    LEGEND: LEGEND,
    ZONE_LEGEND: ZONE_LEGEND,
    COST: COST,
    BOAT_WATER: BOAT_WATER,
    TERRAIN: TERRAIN,
    create: create,
    stepCost: stepCost,
    neighbors: neighbors,
    path: path,
    pathCost: pathCost,
    travelTimes: travelTimes,
    reveal: reveal,
    fogFresh: fogFresh,
    isFogged: isFogged,
    tileAt: tileAt,
    placeAt: placeAt,
    hiddenSpots: hiddenSpotsCopy()
  };
})();
