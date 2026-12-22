/* The Long Way Round (绕远路): the day engine.
   Owns the whole day (plan -> walk -> evening) and the progression between days.
   Pure logic, no DOM. Plain script; also loads in node through vm.runInContext.
   Needs LongWayMap, LongWayMoments and LongWayWorld (looked up when called).

   Determinism: every random draw goes through mulberry32 kept in day.rng, seeded by
   (progress.seed, dayIndex). The day state and the progress are plain JSON and resume exactly.

   preview() and walk() run the same step simulation; without a surprise they agree step for step.
   Both return an ARRAY of step results that also carries the summary as properties
   (res.steps === res, res.homeAt, res.perfect, res.lateBy, ...), so either style of use works.

   Saving: walk() applies today's gains to the progress at once (gear, fog, people, moments,
   zones). Save BOTH the progress and the day after each walk; endDay() closes the day. */
var LongWayEngineApi = (function () {
  'use strict';

  var WAKE = 300, NIGHT_GRACE = 60, DAY_END = 1440, NAP = 120, MAX_ROUTE = 200, LOG_CAP = 80, JOURNAL_CAP = 400;
  var ZONE_BY_DAY = { hills: 6, river: 13 }; // dayIndex by which the zone opens at the latest (day 7, day 14)
  var SUNNY = { meadow: 1, sand: 1, hill: 1, path: 1 }; // terrains the midday sun slows without a hat
  var DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

  function G() { return typeof window !== 'undefined' ? window : globalThis; }
  function MP() { return G().LongWayMap; }
  function MO() { return G().LongWayMoments; }
  function W() { return G().LongWayWorld || { gear: [], people: [], surprises: [], favours: {} }; }
  function T(en, zh) { return { en: en, zh: zh }; }
  function has(a, x) { return !!a && a.indexOf(x) >= 0; }
  function obj(x) { return x && typeof x === 'object' ? x : {}; }
  function hhmm(t) { t = Math.round(t); var h = Math.floor(t / 60), m = t % 60; return h + ':' + (m < 10 ? '0' : '') + m; }

  /* ---------- rng ---------- */
  function hashSeed(seed) {
    if (typeof seed === 'number' && isFinite(seed)) return seed >>> 0;
    var str = String(seed == null ? 'longway' : seed), h = 2166136261;
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function daySeed(seed, dayIndex) {
    var h = (hashSeed(seed) ^ Math.imul((dayIndex | 0) + 1, 0x9E3779B1)) >>> 0;
    h = Math.imul(h ^ (h >>> 16), 0x85EBCA6B) >>> 0;
    return (h ^ (h >>> 13)) >>> 0;
  }
  function rand(s) {
    var t = (s.rng = (s.rng + 0x6D2B79F5) >>> 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  /* ---------- map cache ---------- */
  var MC = null;
  function placeIdOf(p) { return typeof p === 'string' ? p : (p && p.id) || null; }
  function mapc() {
    var Mp = MP();
    if (MC && MC.src === Mp) return MC;
    var m = Mp.create(), w = m.w, h = m.h, grid = new Array(w * h), tp = new Array(w * h), pos = {};
    (m.tiles || []).forEach(function (t) { grid[t.y * w + t.x] = t; tp[t.y * w + t.x] = placeIdOf(t.place); });
    Object.keys(m.places || {}).forEach(function (id) {
      var p = m.places[id];
      if (p && isFinite(p.x) && isFinite(p.y)) { pos[id] = { x: p.x, y: p.y }; if (!tp[p.y * w + p.x]) tp[p.y * w + p.x] = id; }
    });
    var hs = m.hiddenSpots || (typeof Mp.hiddenSpots === 'function' ? Mp.hiddenSpots(m) : Mp.hiddenSpots) || [];
    var zones = (m.zones || []).map(function (z) { return z; });
    var home = m.home || pos.home;
    MC = { src: Mp, map: m, w: w, h: h, grid: grid, tilePlace: tp, placePos: pos, hidden: hs, zones: zones, home: { x: home.x, y: home.y } };
    probe(MC);
    return MC;
  }
  // Learn which gear effects the map's stepCost already applies, so each effect counts exactly once.
  function probe(mc) {
    var all = new Set(mc.zones.map(function (z) { return z.id; })), rev = new Set();
    mc.hidden.forEach(function (s) { rev.add(s.x + ',' + s.y); });
    function find(tt) { for (var i = 0; i < mc.grid.length; i++) { var t = mc.grid[i]; if (t && t.t === tt && !mc.tilePlace[i]) return t; } return null; }
    function cost(t, gear, weather) { return MP().stepCost(mc.map, t.x, t.y, { gear: new Set(gear), night: false, weather: weather || 'cloud', openZones: all, revealed: rev }); }
    var road = find('road'), hill = find('hill') || find('forest'), water = find('water');
    mc.mapBike = !!road && cost(road, ['bike']) < cost(road, []);
    mc.mapBoots = !!hill && cost(hill, ['boots']) < cost(hill, []);
    mc.mapBoat = !!water && cost(water, ['boat']) < Infinity;
    mc.boatMin = (obj(gearDef('boat')).effects || {}).water || 20;
  }
  function gearDef(id) { var g = W().gear || []; for (var i = 0; i < g.length; i++) if (g[i].id === id) return g[i]; return null; }
  function personDef(id) { var p = W().people || []; for (var i = 0; i < p.length; i++) if (p[i].id === id) return p[i]; return null; }

  /* ---------- moments cache ---------- */
  var MM = null;
  function momc() {
    var Mo = MO();
    if (MM && MM.src === Mo) return MM;
    var list = Mo.MOMENTS || Mo.moments || Mo.list || (typeof Mo.all === 'function' ? Mo.all() : Mo.all) || [];
    if (!Array.isArray(list)) list = Object.keys(list).map(function (k) { return list[k]; });
    var byId = {}, byPlace = {};
    list.forEach(function (m) { byId[m.id] = m; (byPlace[m.place] = byPlace[m.place] || []).push(m); });
    Object.keys(byPlace).forEach(function (k) {
      byPlace[k].sort(function (a, b) { return (a.from - b.from) || (a.to - b.to) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0); });
    });
    MM = { src: Mo, list: list, byId: byId, byPlace: byPlace };
    return MM;
  }
  function stayOf(m) { return isFinite(m.stay) && m.stay >= 0 ? m.stay : 10; }

  /* ---------- progress ---------- */
  function newGame(seed) {
    var mc = mapc();
    var p = { seed: seed == null ? 'longway' : seed, dayIndex: 0, fog: MP().fogFresh(mc.map), gear: [], moments: {}, people: {},
      zones: ['town'], postcards: [], days: 0, perfectDays: 0, best: 0, journal: [],
      revealed: [], unlocked: [], favours: {}, favoursUsed: null, catches: {} };
    openZones(p);
    return p;
  }
  function norm(P) {
    P.gear = P.gear || []; P.moments = P.moments || {}; P.people = P.people || {}; P.zones = P.zones || ['town'];
    P.postcards = P.postcards || []; P.journal = P.journal || []; P.revealed = P.revealed || []; P.unlocked = P.unlocked || [];
    P.favours = P.favours || {}; P.catches = P.catches || {};
    P.days = P.days || 0; P.perfectDays = P.perfectDays || 0; P.best = P.best || 0;
    return P;
  }
  function condMet(c, P) {
    if (!c) return true;
    if (Array.isArray(c)) return c.every(function (x) { return condMet(x, P); });
    if (c.gear && !has(P.gear, c.gear)) return false;
    if (c.moment && P.moments[c.moment] == null) return false;
    if (c.day != null && !(P.dayIndex >= c.day)) return false;
    return !!(c.gear || c.moment || c.day != null);
  }
  function zoneShouldOpen(z, P) {
    if (z.id === 'islands') return has(P.gear, 'boat') || (!!z.unlock && !z.unlock.day && condMet(z.unlock, P));
    if (!z.unlock) return true;
    if (condMet(z.unlock, P)) return true;
    return ZONE_BY_DAY[z.id] != null && P.dayIndex >= ZONE_BY_DAY[z.id];
  }
  // Opens every zone whose unlock is met; returns the newly opened ids.
  function openZones(P) {
    norm(P);
    var out = [];
    mapc().zones.forEach(function (z) {
      if (has(P.zones, z.id)) return;
      if (zoneShouldOpen(z, P)) { P.zones.push(z.id); out.push(z.id); }
    });
    return out;
  }
  function zoneDef(id) { var z = mapc().zones; for (var i = 0; i < z.length; i++) if (z[i].id === id) return z[i]; return null; }

  /* ---------- day ---------- */
  function newDay(P) {
    norm(P);
    var mc = mapc(), F = W().favours || {};
    openZones(P);
    var ctx = MO().dayContext(P.seed, P.dayIndex);
    var kinds;
    if (P.favoursUsed && P.favoursUsed.day === P.dayIndex) kinds = P.favoursUsed.kinds.slice();
    else {
      kinds = [];
      Object.keys(P.favours).sort().forEach(function (k) { if (P.favours[k] > 0) { kinds.push(k); P.favours[k]--; } });
      P.favoursUsed = { day: P.dayIndex, kinds: kinds.slice() };
    }
    var wake = WAKE, temp = [];
    kinds.forEach(function (k) {
      var f = obj(F[k]);
      if (f.wake) wake = Math.min(wake, f.wake);
      if (f.tempGear && !has(P.gear, f.tempGear) && !has(temp, f.tempGear)) temp.push(f.tempGear);
    });
    var s = { phase: 'plan', ctx: ctx, t: wake, pos: { x: mc.home.x, y: mc.home.y }, route: [], legs: [], caught: [], met: [], log: [],
      napUsed: false, rng: daySeed(P.seed, P.dayIndex), wx: [], temp: { gear: temp, fast: 0, fastMul: 1 }, surprise: null,
      homeAt: wake, wake: wake, gained: [], firsts: [], favoursToday: kinds, gearNow: P.gear.concat(temp), result: null };
    kinds.forEach(function (k) { s.log.push({ t: wake, kind: 'favour', id: k }); });
    return s;
  }

  /* ---------- run (shared by preview and walk) ---------- */
  function makeRun(s, P, fogOn) {
    norm(P);
    var R = {
      ctx: s.ctx, t: s.t, pos: { x: s.pos.x, y: s.pos.y }, caught: s.caught.slice(), met: s.met.slice(),
      wx: s.wx.slice(), temp: { gear: s.temp.gear.slice(), fast: s.temp.fast, fastMul: s.temp.fastMul },
      homeAt: s.homeAt, napUsed: s.napUsed, surprise: s.surprise, gained: [], firsts: [], log: [], fogOn: !!fogOn,
      P: { seed: P.seed, dayIndex: P.dayIndex, gear: P.gear.slice(), moments: Object.assign({}, P.moments),
        people: clonePeople(P.people), zones: P.zones.slice(), revealed: P.revealed.slice(), fog: P.fog,
        unlocked: P.unlocked.slice(), favours: Object.assign({}, P.favours), postcards: P.postcards.slice(), catches: Object.assign({}, P.catches) }
    };
    R.caughtSet = new Set(R.caught);
    R.gearSet = new Set(R.P.gear.concat(R.temp.gear));
    R.zoneSet = new Set(R.P.zones);
    if (R.gearSet.has('boat')) R.zoneSet.add('islands'); // a borrowed boat (favour, surprise) allows a day trip to the isles
    R.revSet = new Set(R.P.revealed);
    R.view = { gear: Array.from(R.gearSet), moments: R.P.moments, people: R.P.people, unlocked: R.P.unlocked, zones: R.P.zones,
      dayIndex: R.P.dayIndex, caughtToday: R.caught };
    R.ctxCache = {};
    return R;
  }
  function clonePeople(pp) {
    var o = {};
    Object.keys(pp || {}).forEach(function (k) { var r = pp[k] || {}; o[k] = Object.assign({}, r, { met: (r.met || []).slice() }); });
    return o;
  }
  function commit(R, s, P) {
    if (R.wx.length) { var last = R.wx[R.wx.length - 1]; s.ctx = Object.assign({}, s.ctx, { weatherChange: { from: last.from, to: last.weather } }); }
    s.t = R.t; s.pos = { x: R.pos.x, y: R.pos.y }; s.caught = R.caught.slice(); s.met = R.met.slice(); s.wx = R.wx.slice();
    s.temp = { gear: R.temp.gear.slice(), fast: R.temp.fast, fastMul: R.temp.fastMul };
    s.homeAt = R.homeAt; s.napUsed = R.napUsed; s.surprise = R.surprise;
    s.gained = s.gained.concat(R.gained); s.firsts = s.firsts.concat(R.firsts);
    s.log = s.log.concat(R.log); if (s.log.length > LOG_CAP) s.log.splice(0, s.log.length - LOG_CAP);
    s.gearNow = Array.from(R.gearSet);
    ['gear', 'moments', 'people', 'zones', 'revealed', 'fog', 'unlocked', 'favours', 'postcards', 'catches'].forEach(function (k) { P[k] = R.P[k]; });
  }
  function weatherAt(R, t) {
    var w = R.ctx.weather, c = R.ctx.weatherChange;
    if (c && !R.wx.length && t >= c.from) w = c.to;
    for (var i = 0; i < R.wx.length; i++) if (R.wx[i].from <= t) w = R.wx[i].weather;
    return w;
  }
  function ctxAt(R, t) {
    var w = weatherAt(R, t);
    if (w === R.ctx.weather) return R.ctx;
    return R.ctxCache[w] || (R.ctxCache[w] = Object.assign({}, R.ctx, { weather: w }));
  }
  function gearAdded(R) { R.view.gear = Array.from(R.gearSet); }
  function limitOf(R) { return R.gearSet.has('lantern') ? DAY_END : R.ctx.sunset + NIGHT_GRACE; }

  function stepMin(R, x, y, t) {
    var mc = mapc();
    if (x < 0 || y < 0 || x >= mc.w || y >= mc.h) return Infinity;
    var i = y * mc.w + x, tile = mc.grid[i];
    if (!tile) return Infinity;
    if (tile.zone && !R.zoneSet.has(tile.zone)) return Infinity;
    var wx = weatherAt(R, t), g = R.gearSet, hat = g.has('hat'), tt = tile.t;
    var c = MP().stepCost(mc.map, x, y, { gear: g, night: t >= R.ctx.sunset, weather: hat && wx === 'wind' ? 'cloud' : wx, openZones: R.zoneSet, revealed: R.revSet });
    if (!(c < Infinity)) {
      if (tt === 'water' && g.has('boat') && !mc.mapBoat) c = mc.boatMin; else return Infinity;
    }
    if (tt === 'road' && g.has('bike') && !mc.mapBike) c *= 0.5;
    if ((tt === 'hill' || tt === 'forest') && g.has('boots') && !mc.mapBoots) c *= 0.8;
    if (wx === 'sun' && !hat && t >= 720 && t < 960 && SUNNY[tt] && !mc.tilePlace[i]) c *= 1.25;
    return Math.max(1, Math.round(c));
  }

  function revealFog(R, x, y, r) { if (R.fogOn) R.P.fog = MP().reveal(mapc().map, R.P.fog, x, y, r == null ? 1 : r); }
  function revealSpot(R, sp, res) {
    var k = sp.x + ',' + sp.y;
    if (R.revSet.has(k)) return false;
    R.revSet.add(k); R.P.revealed.push(k); revealFog(R, sp.x, sp.y, 1);
    R.gained.push({ kind: 'reveal', x: sp.x, y: sp.y }); if (res) res.grants.push({ kind: 'reveal', x: sp.x, y: sp.y });
    return true;
  }
  function sameBy(a, b) { a = obj(a); b = obj(b); return (a.gear || null) === (b.gear || null) && (a.moment || null) === (b.moment || null); }
  // Reveal everything around a target: the tile, hidden spots within 2 steps, and the spots that share their trigger.
  function revealAt(R, x, y, res) {
    var mc = mapc(), hit = [];
    revealFog(R, x, y, 1);
    var any = false;
    mc.hidden.forEach(function (sp) { if (Math.abs(sp.x - x) + Math.abs(sp.y - y) <= 2) hit.push(sp); });
    mc.hidden.forEach(function (sp) { if (hit.indexOf(sp) < 0 && hit.some(function (h) { return h.revealedBy && sameBy(h.revealedBy, sp.revealedBy); })) hit.push(sp); });
    hit.forEach(function (sp) { if (revealSpot(R, sp, res)) any = true; });
    // A reveal is only announced (by revealSpot) when a hidden spot newly opens; lifting fog alone shows on the map.
    return any;
  }
  function hiddenCheck(R, res) {
    mapc().hidden.forEach(function (sp) {
      var b = obj(sp.revealedBy);
      if ((b.gear && has(R.P.gear, b.gear)) || (b.moment && R.P.moments[b.moment] != null)) revealSpot(R, sp, res);
    });
  }
  function zonesCheck(R, res) {
    openZones(R.P).forEach(function (id) { R.zoneSet.add(id); R.gained.push({ kind: 'zone', id: id }); if (res) res.grants.push({ kind: 'zone', id: id }); });
  }
  function openZone(R, id, res) {
    if (!id || R.zoneSet.has(id) || !zoneDef(id)) return;
    R.P.zones.push(id); R.zoneSet.add(id); R.gained.push({ kind: 'zone', id: id }); if (res) res.grants.push({ kind: 'zone', id: id });
  }
  function addGear(R, id, res) {
    if (has(R.P.gear, id)) return;
    R.P.gear.push(id); R.gearSet.add(id); gearAdded(R);
    R.gained.push({ kind: 'gear', id: id }); if (res) res.grants.push({ kind: 'gear', id: id });
    if (id === 'mappiece') {
      var mc = mapc(), next = null;
      mc.zones.forEach(function (z) { if (!next && !R.zoneSet.has(z.id) && z.id !== 'islands') next = z.id; });
      if (!next) mc.zones.forEach(function (z) { if (!next && !R.zoneSet.has(z.id)) next = z.id; });
      if (next) {
        openZone(R, next, res);
        Object.keys(mc.placePos).forEach(function (pid) {
          var p = mc.placePos[pid], tile = mc.grid[p.y * mc.w + p.x];
          if (tile && tile.zone === next) revealFog(R, p.x, p.y, 0);
        });
      }
    }
  }
  function applyGrant(R, g, res) {
    if (!g) return;
    if (Array.isArray(g)) { g.forEach(function (x) { applyGrant(R, x, res); }); return; }
    if (g.gear) addGear(R, g.gear, res);
    if (g.reveal != null) {
      var p = typeof g.reveal === 'string' ? mapc().placePos[g.reveal] : (Array.isArray(g.reveal) ? { x: g.reveal[0], y: g.reveal[1] } : g.reveal);
      if (p && isFinite(p.x) && isFinite(p.y)) revealAt(R, p.x, p.y, res);
    }
    if (g.zone) openZone(R, g.zone, res);
    if (g.unlockMoment && !has(R.P.unlocked, g.unlockMoment)) {
      R.P.unlocked.push(g.unlockMoment); R.gained.push({ kind: 'moment', id: g.unlockMoment });
      if (res) res.grants.push({ kind: 'moment', id: g.unlockMoment });
    }
    if (g.favour) {
      R.P.favours[g.favour] = (R.P.favours[g.favour] || 0) + (g.n || 1);
      R.gained.push({ kind: 'favour', id: g.favour }); if (res) res.grants.push({ kind: 'favour', id: g.favour });
    }
    if (g.postcard) {
      R.P.postcards.push({ id: g.postcard, day: R.P.dayIndex, kind: 'moment' });
      R.gained.push({ kind: 'postcard', id: g.postcard }); if (res) res.grants.push({ kind: 'postcard', id: g.postcard });
    }
    hiddenCheck(R, res); zonesCheck(R, res);
  }

  function catchAt(R, place, res) {
    var list = momc().byPlace[place];
    if (!list) return;
    var Mo = MO(), again = true, guard = 0;
    while (again && guard++ < 6) {
      again = false;
      for (var i = 0; i < list.length; i++) {
        var m = list[i];
        if (R.caughtSet.has(m.id)) continue;
        var av = Mo.available(m, ctxAt(R, R.t), R.t, R.view, R.caught);
        if (!av || !av.ok) continue;
        R.caught.push(m.id); R.caughtSet.add(m.id); res.catches.push(m.id);
        if (R.P.moments[m.id] == null) { R.P.moments[m.id] = R.P.dayIndex; R.firsts.push(m.id); }
        R.P.catches[m.id] = (R.P.catches[m.id] || 0) + 1;
        R.log.push({ t: R.t, kind: 'moment', id: m.id });
        R.t += stayOf(m);
        if (m.grants) applyGrant(R, m.grants, res);
        hiddenCheck(R, res); zonesCheck(R, res);
        again = true;
      }
    }
  }
  function scheduleHit(R, e, place, a, b) {
    if (e.place !== place || b < e.from || a > e.to) return false;
    if (e.weekday && !has(e.weekday, R.ctx.weekday)) return false;
    if (e.weather && !has(e.weather, weatherAt(R, Math.max(a, e.from)))) return false;
    return true;
  }
  function meetAt(R, place, a, b, res) {
    var granted = false;
    (W().people || []).forEach(function (p) {
      if (has(R.met, p.id)) return;
      if (!(p.schedule || []).some(function (e) { return scheduleHit(R, e, place, a, b); })) return;
      R.met.push(p.id); res.meets.push(p.id);
      var rec = R.P.people[p.id] || (R.P.people[p.id] = { met: [] });
      rec.met = rec.met || [];
      var steps = p.steps || [];
      if (!has(rec.met, R.P.dayIndex) && rec.met.length < steps.length) {
        rec.met.push(R.P.dayIndex);
        var n = rec.met.length, st = steps[n - 1];
        res.steps.push({ id: p.id, step: n });
        R.log.push({ t: a, kind: 'person', id: p.id, step: n });
        if (st && st.grant) { applyGrant(R, st.grant, res); granted = true; }
      } else R.log.push({ t: a, kind: 'person', id: p.id, step: 0 });
    });
    return granted;
  }
  function hiddenLeft(R) {
    var mc = mapc();
    return mc.hidden.filter(function (sp) {
      var tile = mc.grid[sp.y * mc.w + sp.x];
      return !R.revSet.has(sp.x + ',' + sp.y) && (!tile || !tile.zone || R.zoneSet.has(tile.zone));
    });
  }
  function surpriseOk(R, def) {
    var w = obj(def.when);
    if (w.weather && !has(w.weather, weatherAt(R, R.t))) return false;
    if (w.hidden && !hiddenLeft(R).length) return false;
    if (w.lacks && R.gearSet.has(w.lacks)) return false;
    var e = obj(def.effect);
    if (e.tempGear && R.gearSet.has(e.tempGear)) return false;
    return true;
  }
  function applySurprise(R, def, res) {
    var e = obj(def.effect);
    if (e.weather) R.wx.push({ from: R.t, weather: e.weather.to });
    if (e.revealHidden) {
      var left = hiddenLeft(R).sort(function (a, b) {
        return (Math.abs(a.x - R.pos.x) + Math.abs(a.y - R.pos.y)) - (Math.abs(b.x - R.pos.x) + Math.abs(b.y - R.pos.y)) || a.y - b.y || a.x - b.x;
      });
      if (left.length) revealAt(R, left[0].x, left[0].y, res);
    }
    if (e.revealAround) revealFog(R, R.pos.x, R.pos.y, e.revealAround);
    if (e.tempGear && !R.gearSet.has(e.tempGear)) {
      R.temp.gear.push(e.tempGear); R.gearSet.add(e.tempGear); gearAdded(R);
      if (e.tempGear === 'boat') R.zoneSet.add('islands');
    }
    if (e.fast) { R.temp.fast = e.fast.steps | 0; R.temp.fastMul = e.fast.mul; }
    if (e.delay) R.t += e.delay;
    R.surprise = { id: def.id, t: R.t, x: R.pos.x, y: R.pos.y };
    res.surprise = def.id;
    R.log.push({ t: R.t, kind: 'surprise', id: def.id });
  }

  // Runs planned steps. opts.stop: stop before a step that breaks the night rule (walk); otherwise keep going and warn (preview).
  function runSteps(R, route, opts) {
    var mc = mapc(), out = [], status = 'ok';
    for (var i = 0; i < route.length; i++) {
      var st = route[i], from = R.t, cost;
      var res = { i: i, x: st.x, y: st.y, from: from, arrive: from, leave: from, cost: 0, catches: [], meets: [], steps: [], grants: [], warn: null };
      if (st.nap) { res.nap = true; cost = NAP; }
      else {
        var adj = Math.abs(st.x - R.pos.x) + Math.abs(st.y - R.pos.y) === 1;
        cost = adj ? stepMin(R, st.x, st.y, from) : Infinity;
        if (!(cost < Infinity)) { res.warn = 'blocked'; out.push(res); status = 'blocked'; break; }
        if (R.temp.fast > 0) { cost = Math.max(1, Math.round(cost * R.temp.fastMul)); R.temp.fast--; }
      }
      var arrive = from + cost, lim = limitOf(R);
      if (arrive > lim) {
        res.warn = R.gearSet.has('lantern') ? 'midnight' : 'night';
        if (status === 'ok') status = res.warn;
        if (opts.stop) break;
      } else if (arrive > R.ctx.sunset) res.warn = 'dark';
      res.cost = cost; res.arrive = arrive;
      R.t = arrive;
      if (st.nap) R.napUsed = true;
      R.pos = { x: st.x, y: st.y };
      revealFog(R, st.x, st.y, 1);
      if (opts.surprise && opts.surprise.idx === i && !R.surprise) applySurprise(R, opts.surprise.def, res);
      var place = mc.tilePlace[st.y * mc.w + st.x];
      var promised = opts.promised && opts.promised[i];
      if (place) {
        catchAt(R, place, res);
        if (meetAt(R, place, st.nap ? from : arrive, R.t, res)) { var before = R.t; catchAt(R, place, res); if (R.t > before) meetAt(R, place, before, R.t, res); }
      }
      if (place && promised && promised.length) {
        // A surprise got you here early: wait for the moment the plan promised instead of losing it.
        var Mw = MO(), wait = -1;
        promised.forEach(function (id) {
          if (R.caughtSet.has(id) || !Mw.waitTime) return;
          var w = Mw.waitTime(id, ctxAt(R, R.t), R.t, R.view, R.caught);
          if (w > 0 && (wait < 0 || w < wait)) wait = w;
        });
        if (wait > 0) { R.t += wait; res.waited = wait; R.log.push({ t: R.t, kind: 'wait', min: wait }); catchAt(R, place, res); }
      }
      if (st.x === mc.home.x && st.y === mc.home.y) R.homeAt = R.t;
      if (promised && promised.length) {
        var lost = promised.filter(function (id) { return !R.caughtSet.has(id); });
        if (lost.length) res.missed = lost;
      }
      res.leave = R.t;
      if (res.warn !== 'night' && res.warn !== 'midnight' && R.t > lim) res.warn = R.gearSet.has('lantern') ? 'midnight' : 'night';
      out.push(res);
    }
    return { steps: out, status: status };
  }

  /* ---------- path finding (time-aware Dijkstra on the 4-grid) ---------- */
  function dijkstra(R, sx, sy, t0, tx, ty) {
    var mc = mapc(), w = mc.w, n = w * mc.h, dist = new Float64Array(n), prev = new Int32Array(n), heap = [];
    for (var i = 0; i < n; i++) { dist[i] = Infinity; prev[i] = -1; }
    var s0 = sy * w + sx, goal = tx >= 0 ? ty * w + tx : -1;
    dist[s0] = t0; push(heap, t0, s0);
    while (heap.length) {
      var top = pop(heap), u = top[1];
      if (top[0] > dist[u]) continue;
      if (u === goal) break;
      var ux = u % w, uy = (u - ux) / w;
      for (var d = 0; d < 4; d++) {
        var vx = ux + DIRS[d][0], vy = uy + DIRS[d][1];
        if (vx < 0 || vy < 0 || vx >= w || vy >= mc.h) continue;
        var c = stepMin(R, vx, vy, dist[u]);
        if (!(c < Infinity)) continue;
        var v = vy * w + vx, nd = dist[u] + c;
        if (nd < dist[v] || (nd === dist[v] && prev[v] > u)) { dist[v] = nd; prev[v] = u; push(heap, nd, v); }
      }
    }
    return { dist: dist, prev: prev, w: w };
  }
  function push(h, k, v) {
    h.push([k, v]); var i = h.length - 1;
    while (i > 0) { var p = (i - 1) >> 1; if (less(h[i], h[p])) { var t = h[i]; h[i] = h[p]; h[p] = t; i = p; } else break; }
  }
  function less(a, b) { return a[0] < b[0] || (a[0] === b[0] && a[1] < b[1]); }
  function pop(h) {
    var top = h[0], last = h.pop();
    if (h.length) {
      h[0] = last; var i = 0;
      for (;;) {
        var l = 2 * i + 1, r = l + 1, m = i;
        if (l < h.length && less(h[l], h[m])) m = l;
        if (r < h.length && less(h[r], h[m])) m = r;
        if (m === i) break;
        var t = h[i]; h[i] = h[m]; h[m] = t; i = m;
      }
    }
    return top;
  }
  function pathFrom(D, tx, ty) {
    var w = D.w, v = ty * w + tx, out = [];
    if (!(D.dist[v] < Infinity)) return null;
    while (D.prev[v] >= 0) { out.push({ x: v % w, y: Math.floor(v / w) }); v = D.prev[v]; }
    return out.reverse();
  }

  /* ---------- planning ---------- */
  function endState(s, P) { var R = makeRun(s, P, false); var r = runSteps(R, s.route, { stop: false }); R.status = r.status; R.steps = r.steps; return R; }
  function fail(en, zh, extra) { return Object.assign({ ok: false, reason: T(en, zh) }, extra || {}); }
  function whyBlocked(R, x, y) {
    var mc = mapc();
    if (x < 0 || y < 0 || x >= mc.w || y >= mc.h) return fail('That is off the map.', '那里出了地图。');
    var tile = mc.grid[y * mc.w + x] || {};
    if (tile.zone && !R.zoneSet.has(tile.zone)) {
      var z = zoneDef(tile.zone) || {}, u = obj(z.unlock), why;
      if (tile.zone === 'islands') why = T('The islands need a boat.', '去小岛得有船。');
      else if (u.gear) { var g = gearDef(u.gear); why = T('Opens with the ' + (g ? g.name.en.toLowerCase() : u.gear) + '.', '有了' + (g ? g.name.zh : u.gear) + '就能去。'); }
      else if (u.moment) why = T('Opens after a certain moment.', '遇见某个瞬间之后才开。');
      else why = T('Not open yet.', '还没开放。');
      if (ZONE_BY_DAY[tile.zone] != null && R.P.dayIndex < ZONE_BY_DAY[tile.zone]) why = T(why.en + ' Or wait until day ' + (ZONE_BY_DAY[tile.zone] + 1) + '.', why.zh + '或者等到第' + (ZONE_BY_DAY[tile.zone] + 1) + '天。');
      return fail(why.en, why.zh, { code: 'zone', zone: tile.zone });
    }
    if (tile.t === 'water') return fail('You need a boat to cross water.', '过水得有船。', { code: 'water' });
    if (tile.t === 'rock') return fail('Rocks. No way through.', '是石头，过不去。', { code: 'rock' });
    if (tile.t === 'reeds') return fail('The reeds are too thick — someone may know a path.', '芦苇太密了，也许有人知道小路。', { code: 'hidden' });
    return fail('No way there yet.', '暂时到不了那里。', { code: 'unreachable' });
  }
  function nightFail(R, st) {
    if (st === 'midnight') return fail('Even with a lantern, be home before midnight.', '就算有灯，也要半夜前到家。', { code: 'midnight' });
    var lim = R.ctx.sunset + NIGHT_GRACE;
    return fail('Without a lantern you can\'t be out past ' + hhmm(lim) + '.', '没有提灯，' + hhmm(lim) + '以后就不能在外面了。', { code: 'night', limit: lim });
  }
  function planTo(s, P, x, y) {
    if (s.phase !== 'plan') return fail('The walk is over for now.', '这一段已经走完了。', { code: 'phase' });
    var R = endState(s, P);
    if (R.status === 'blocked') return fail('The plan is blocked; clear it first.', '路线走不通了，先清空吧。', { code: 'blocked' });
    if (R.pos.x === x && R.pos.y === y) return fail('You are already there.', '你已经在这儿了。', { code: 'here' });
    if (s.route.length >= MAX_ROUTE) return fail('That is a long enough plan for one go.', '一次规划这么多就够了。', { code: 'long' });
    var D = dijkstra(R, R.pos.x, R.pos.y, R.t, x, y), path = pathFrom(D, x, y);
    if (!path || !path.length) return whyBlocked(R, x, y);
    var route = s.route.concat(path), R2 = makeRun(s, P, false), r = runSteps(R2, route, { stop: false });
    if (r.status === 'night' || r.status === 'midnight') return nightFail(R2, r.status);
    if (r.status !== 'ok') return whyBlocked(R, x, y);
    s.route = route; s.legs = (s.legs || []).concat([path.length]);
    var last = r.steps[r.steps.length - 1];
    return { ok: true, added: path.length, arrive: last.arrive, leave: last.leave };
  }
  function planUndo(s) {
    if (s.phase !== 'plan' || !s.route.length) return fail('Nothing to undo.', '没有可撤销的。');
    var n = (s.legs && s.legs.length) ? s.legs.pop() : s.route.length;
    s.route.splice(Math.max(0, s.route.length - n), n);
    if (!s.route.length) s.legs = [];
    return { ok: true };
  }
  function planClear(s) { s.route = []; s.legs = []; return { ok: true }; }
  function goHome(s, P) {
    var h = mapc().home;
    var R = endState(s, P);
    if (R.pos.x === h.x && R.pos.y === h.y) return fail('That already ends at home.', '这样走已经到家了。', { code: 'here' });
    return planTo(s, P, h.x, h.y);
  }
  function nap(s, P) {
    if (s.phase !== 'plan') return fail('The walk is over for now.', '这一段已经走完了。', { code: 'phase' });
    if (s.napUsed || s.route.some(function (st) { return st.nap; })) return fail('One nap a day is plenty.', '一天睡一觉就够了。', { code: 'used' });
    var R = P ? endState(s, P) : null;
    var gear = R ? Array.from(R.gearSet) : (s.gearNow || []);
    if (!has(gear, 'blanket')) return fail('You need a picnic blanket to nap.', '得有野餐毯才能睡午觉。', { code: 'gear' });
    var pos = s.route.length ? s.route[s.route.length - 1] : s.pos;
    var route = s.route.concat([{ x: pos.x, y: pos.y, nap: true }]);
    if (P) {
      var R2 = makeRun(s, P, false), r = runSteps(R2, route, { stop: false });
      if (r.status === 'night' || r.status === 'midnight') return nightFail(R2, r.status);
    }
    s.route = route; s.legs = (s.legs || []).concat([1]);
    return { ok: true, added: 1 };
  }

  function summary(steps, R, s, P, status) {
    var mc = mapc(), atHome = R.pos.x === mc.home.x && R.pos.y === mc.home.y, homeAt, est = false;
    if (atHome) homeAt = R.t;
    else {
      var D = dijkstra(R, R.pos.x, R.pos.y, R.t, mc.home.x, mc.home.y), d = D.dist[mc.home.y * mc.w + mc.home.x];
      homeAt = d < Infinity ? d : null; est = true;
    }
    steps.steps = steps;
    steps.ok = status === 'ok';
    steps.status = status;
    steps.homeAt = homeAt;
    steps.homeEstimated = est;
    steps.lateBy = homeAt == null ? null : Math.max(0, homeAt - s.ctx.sunset);
    steps.perfect = status === 'ok' && homeAt != null && homeAt <= s.ctx.sunset && R.caught.length >= 3;
    steps.end = { x: R.pos.x, y: R.pos.y, t: R.t };
    steps.caught = R.caught.slice();
    steps.firsts = R.firsts.slice();
    steps.limit = limitOf(R);
    steps.gear = Array.from(R.gearSet);
    return steps;
  }
  function preview(s, P) {
    var R = makeRun(s, P, false), r = runSteps(R, s.route, { stop: false });
    return summary(r.steps, R, s, P, r.status);
  }
  function rollSurprise(s, P) {
    if (s.surprise || !s.route.length) return null;
    var Wd = W(), list = Wd.surprises || [];
    if (!list.length || rand(s) >= (Wd.surpriseChance == null ? 0.4 : Wd.surpriseChance)) return null;
    var R0 = makeRun(s, P, false), ok = list.filter(function (d) { return surpriseOk(R0, d); });
    if (!ok.length) return null;
    var tot = 0; ok.forEach(function (d) { tot += d.weight || 1; });
    var r = rand(s) * tot, def = ok[ok.length - 1];
    for (var i = 0; i < ok.length; i++) { r -= ok[i].weight || 1; if (r < 0) { def = ok[i]; break; } }
    return { idx: Math.floor(rand(s) * s.route.length), def: def };
  }
  // opts.noSurprise (tests): walk exactly as previewed.
  function walk(s, P, opts) {
    if (s.phase !== 'plan') { var e = []; e.ok = false; e.reason = T('The walk is over for now.', '这一段已经走完了。'); e.steps = e; return e; }
    var sp = opts && opts.noSurprise ? null : rollSurprise(s, P);
    var promised = null;
    if (sp) { // what the no-surprise preview promised at each step, so a surprise never silently costs a planned catch
      var R0 = makeRun(s, P, false), r0 = runSteps(R0, s.route, { stop: true });
      promised = r0.steps.map(function (x) { return x.catches.slice(); });
    }
    var R = makeRun(s, P, true), r = runSteps(R, s.route, { stop: true, surprise: sp, promised: promised });
    var gained = R.gained.slice();
    commit(R, s, P);
    var walked = r.steps.length, planned = s.route.length;
    s.route = []; s.legs = [];
    s.phase = 'evening';
    var out = summary(r.steps, R, s, P, r.status);
    out.ok = true;
    out.stopped = walked < planned || r.status !== 'ok';
    out.surprise = R.surprise && r.steps.some(function (x) { return x.surprise; }) ? R.surprise : null;
    out.gained = gained;
    return out;
  }
  function continuePlan(s, P) {
    if (s.phase === 'plan') return { ok: true };
    if (s.phase !== 'evening') return fail('The day is over.', '今天结束了。', { code: 'done' });
    var gear = s.gearNow || (P ? P.gear : []);
    var lim = has(gear, 'lantern') ? DAY_END - 30 : s.ctx.sunset + NIGHT_GRACE;
    if (s.t >= lim) return fail('It is too late to set out again.', '太晚了，不能再出门了。', { code: 'late' });
    s.phase = 'plan';
    return { ok: true };
  }

  function endDay(s, P) {
    norm(P);
    if (s.result) return s.result;
    var mc = mapc(), ctx = s.ctx, atHome = s.pos.x === mc.home.x && s.pos.y === mc.home.y;
    var homeBySunset = atHome && s.homeAt <= ctx.sunset;
    var perfect = homeBySunset && s.caught.length >= 3;
    var firsts = s.firsts.slice();
    var caughtObjs = s.caught.map(function (id) { return { id: id, first: has(firsts, id) }; });
    var score = MO().scoreDay(s.caught.slice(), ctx, homeBySunset, firsts) || {};
    if (!isFinite(score.points)) score.points = 0;
    var postcard = null;
    if (perfect && s.caught.length >= 5) {
      postcard = { id: 'day' + ctx.dayIndex, day: ctx.dayIndex, kind: 'perfect', moments: s.caught.slice(), weather: ctx.weather, points: score.points };
      P.postcards.push(postcard);
    }
    P.days += 1;
    if (perfect) P.perfectDays += 1;
    P.best = Math.max(P.best || 0, score.points);
    P.journal.push({ day: ctx.dayIndex, caught: s.caught.slice(), firsts: firsts, points: score.points, perfect: perfect, weather: ctx.weather, met: s.met.slice() });
    if (P.journal.length > JOURNAL_CAP) P.journal.splice(0, P.journal.length - JOURNAL_CAP);
    if (P.dayIndex === ctx.dayIndex) P.dayIndex += 1;
    var opened = openZones(P).map(function (id) { return { kind: 'zone', id: id, tomorrow: true }; });
    var unlocks = s.gained.concat(opened);
    var tomorrow = Object.keys(P.favours).filter(function (k) { return P.favours[k] > 0; });
    s.phase = 'done';
    s.result = { score: score, points: score.points, firsts: firsts, caught: caughtObjs, unlocks: unlocks, postcard: postcard,
      perfect: perfect, home: atHome, homeAt: atHome ? s.homeAt : null, favoursTomorrow: tomorrow };
    return s.result;
  }

  /* ---------- helpers for the UI and tests ---------- */
  function stepMinutes(s, P, x, y, t) { var R = makeRun(s, P, false); return stepMin(R, x, y, t == null ? s.t : t); }
  // Fastest arrival minute at every tile from the end of the current plan (null = unreachable); index y*w+x.
  function reachable(s, P) {
    var R = endState(s, P), D = dijkstra(R, R.pos.x, R.pos.y, R.t, -1, -1), mc = mapc(), out = new Array(mc.w * mc.h);
    for (var i = 0; i < out.length; i++) out[i] = D.dist[i] < Infinity ? D.dist[i] : null;
    return { w: mc.w, h: mc.h, from: { x: R.pos.x, y: R.pos.y, t: R.t }, times: out, limit: limitOf(R) };
  }
  function gearNow(s, P) { return P ? Array.from(new Set(P.gear.concat(s.temp.gear))) : (s.gearNow || []); }
  function momentsAt(place) { return (momc().byPlace[place] || []).slice(); }
  function personStep(P, id) { var r = obj(norm(P).people[id]); return (r.met || []).length; }

  return {
    newGame: newGame, newDay: newDay, planTo: planTo, planUndo: planUndo, planClear: planClear, preview: preview, walk: walk,
    continuePlan: continuePlan, goHome: goHome, nap: nap, endDay: endDay, openZones: openZones,
    stepMinutes: stepMinutes, reachable: reachable, gearNow: gearNow, momentsAt: momentsAt, personStep: personStep,
    map: function () { return mapc().map; }, home: function () { var h = mapc().home; return { x: h.x, y: h.y }; },
    placeAt: function (x, y) { var mc = mapc(); return mc.tilePlace[y * mc.w + x] || null; },
    nightLimit: function (s, P) { return has(gearNow(s, P), 'lantern') ? DAY_END : s.ctx.sunset + NIGHT_GRACE; },
    fmt: hhmm, constants: { WAKE: WAKE, NIGHT_GRACE: NIGHT_GRACE, DAY_END: DAY_END, NAP: NAP, ZONE_BY_DAY: ZONE_BY_DAY }
  };
})();
(typeof window !== "undefined" ? window : globalThis).LongWayEngine = LongWayEngineApi;
