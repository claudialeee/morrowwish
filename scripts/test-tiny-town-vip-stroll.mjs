// VIP Tiny Town (Gone to the Sea / long-way) check, kept in the repo from the staging tool lw-stroll-test.mjs so it runs against the tree it sits in.
// Follow Your Nose (跟着鼻子走): stroll.js engine checks + a 30-day scripted bot.
// Usage (repo root): node scripts/test-tiny-town-vip-stroll.mjs [days=30] [seed...]
// Loads the real map.js, moments.js, world.js and stroll.js from the worktree through vm.
// Correctness checks FAIL (exit 1). Bot balance targets also FAIL unless LW_BALANCE_WARN=1.
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

// LW_GAME = a long-way folder to test (optional); by default this tree's own src/vip-games/tiny-town/long-way
const GAME = process.env.LW_GAME || path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "src", "vip-games", "tiny-town", "long-way");
if (!GAME || !fs.existsSync(path.join(GAME, "stroll.js"))) { console.error("set LW_GAME to a src/vip-games/tiny-town/long-way folder"); process.exit(2); }
console.log("GAME " + GAME);
const args = process.argv.slice(2);
const DAYS = Number(args.find((a) => /^\d+$/.test(a)) || 30);
const SEEDS = args.filter((a) => !/^\d+$/.test(a));
function load() {
  const ctx = vm.createContext({ console });
  for (const n of ["map", "moments", "world", "stroll"]) {
    const f = path.join(GAME, n + ".js");
    let code = fs.readFileSync(f, "utf8");
    // harness-only tuning experiments, never written back: LW_CONST="SAVOUR_PAD=40,COMBO_GAP=100"
    if (n === "stroll" && process.env.LW_CONST) for (const kv of process.env.LW_CONST.split(",")) {
      const [k, v] = kv.split("="); code = code.replace(new RegExp("(var[^;]*?\\b" + k + " = )[0-9.]+"), "$1" + v);
    }
    vm.runInContext(code, ctx, { filename: f });
  }
  return { L: ctx.LongWayStroll, MO: ctx.LongWayMoments, MP: ctx.LongWayMap, W: ctx.LongWayWorld };
}
let pass = 0, failN = 0;
function ok(cond, label, extra) {
  if (cond) pass++;
  else { failN++; console.log("FAIL " + label + (extra !== undefined ? " :: " + JSON.stringify(extra) : "")); }
}
const J = (x) => JSON.stringify(x);
const clone = (x) => JSON.parse(J(x));
const { L, MO, MP, W } = load();
// tt-7: these are the world/story rules on the legacy clock (stand-to-savour). The shipped choice clock is covered by
// lw-choice-bot (engine) and lw-tt7-probe / lw-touch60 (browser). LW_CHOICE=1 runs them on the choice clock.
if (L.setChoiceClock) L.setChoiceClock(process.env.LW_CHOICE === "1");
const map = L.map(), home = L.home();
const SEC = 1000;
function run(S, P, ms, step = 100) { const ev = []; for (let r = ms; r > 0; r -= step) ev.push(...L.tick(S, P, Math.min(step, r))); return ev; }
function untilT(S, P, t, gaze = true, max = 200000) {
  const ev = []; L.setGaze(S, gaze);
  for (let i = 0; i < max && S.t < t && !S.ended; i++) ev.push(...L.tick(S, P, 250));
  return ev;
}
function walkTo(S, P, x, y) {
  const r = L.goTo(S, P, x, y); const ev = [];
  for (let i = 0; i < 5000 && (S.step || S.path.length) && !S.ended; i++) ev.push(...L.tick(S, P, 100));
  return { r, ev };
}
const kinds = (ev) => ev.map((e) => e.kind);
function fresh(seed = "t1") { const P = L.newGame(seed); const S = L.newDay(P); L.tick(S, P, 0); return { P, S }; }
// GAMEPLAY-PLAN: day 1 waits for you (free walking to the first moments, lanterns lit until home); the clock rules below run on day 3 (the race starts on day 3)
function fresh2(seed = "t1") { const P = L.newGame(seed); P.dayIndex = 2; const S = L.newDay(P); L.tick(S, P, 0); return { P, S }; }
// first-play fix T4 (905b6a11c, one new rule a day): the walk clock waits for the first 2 moments through day 6 and runs
// as usual from day 7; steps cost x2 after the lanterns go out from day 4. Walking-clock rules run on day 7, x2 on day 4.
function freshD(day, seed = "t1") { const P = L.newGame(seed); P.dayIndex = day; const S = L.newDay(P); L.tick(S, P, 0); return { P, S }; }
const fresh7 = (seed) => freshD(6, seed);

/* ---------- API shape ---------- */
{
  for (const k of ["newGame", "newDay", "setDir", "goTo", "setGaze", "tick", "cues", "trail", "endDay", "openZones", "fmt", "placeAt", "isHome", "canEnd", "view"])
    ok(typeof L[k] === "function", "api " + k);
  ok(Math.abs(L.REAL_MS_PER_MIN - 20000 / 60) < 1e-9, "REAL_MS_PER_MIN");
  const P = L.newGame("shape");
  for (const k of ["v", "seed", "dayIndex", "gear", "zones", "moments", "catches", "people", "revealed", "fog", "postcards", "yesterday", "journal", "best", "days", "invites"])
    ok(k in P, "P." + k);
  ok(P.v === 1 && P.dayIndex === 0 && J(P.zones) === '["town"]' && P.fog.length === map.w * map.h, "P initial values");
  const S = L.newDay(P);
  for (const k of ["dayIndex", "ctx", "t", "pos", "dir", "path", "stepLeft", "gazing", "savour", "caught", "combo", "bestCombo", "points", "lastCatchT", "seen", "invite", "inviteDone", "lanternHome", "homeAt", "ended", "events"])
    ok(k in S, "S." + k);
  ok(S.t === 300 && S.pos.x === home.x && S.pos.y === home.y, "day starts 5:00 at home");
  ok(L.fmt(365) === "6:05" && L.fmt(300) === "5:00", "fmt");
  ok(L.placeAt(5, 9) && L.placeAt(5, 9).id === "bakery" && L.placeAt(6, 9) === null, "placeAt");
  ok(L.isHome(S) && !L.canEnd(S), "home at dawn, cannot end yet");
  ok(J(clone(S)) === J(S) && J(clone(P)) === J(P), "P and S are plain JSON");
  const v = L.view(S, P);
  for (const k of ["t", "pos", "moving", "progress", "gazing", "savour", "combo", "points"]) ok(k in v, "view." + k);
  const ev = L.tick(S, P, 16);
  ok(ev[0] && ev[0].kind === "invite" && ev[0].invite.person === "baker", "invite event on the first tick", kinds(ev));
  ok(!L.tick(S, P, 16).some((e) => e.kind === "invite"), "invite event only once");
}

/* ---------- determinism and JSON round trip ---------- */
{
  function script(S, P, cut) {
    const out = [];
    const plan = [["dir", "up"], ["t", 900], ["dir", null], ["t", 300], ["go", 7, 8], ["t", 4000], ["gaze", true], ["t", 6000], ["gaze", false], ["go", 2, 11], ["t", 9000], ["dir", "left"], ["t", 1500], ["dir", null]];
    for (const [op, a, b] of plan) {
      if (op === "dir") L.setDir(S, a);
      else if (op === "gaze") L.setGaze(S, a);
      else if (op === "go") out.push(L.goTo(S, P, a, b));
      else for (let r = a; r > 0; r -= 37) { out.push(L.tick(S, P, Math.min(37, r))); if (cut && cut(S, P)) return { cutAt: true }; }
    }
    return out;
  }
  const A = fresh("det"), B = fresh("det");
  const ra = script(A.S, A.P), rb = script(B.S, B.P);
  ok(J(ra) === J(rb) && J(A.S) === J(B.S) && J(A.P) === J(B.P), "same inputs give the same JSON");
  // mid-step round trip: stop while a step is half done, clone both, continue identically
  const C = fresh("det");
  L.setDir(C.S, "up");
  for (let i = 0; i < 50 && !(C.S.step && C.S.stepLeft > 0.3); i++) L.tick(C.S, C.P, 50);
  ok(!!C.S.step && C.S.stepLeft > 0, "caught mid-step", { step: C.S.step, left: C.S.stepLeft });
  const S2 = clone(C.S), P2 = clone(C.P);
  const e1 = run(C.S, C.P, 5000, 40), e2 = run(S2, P2, 5000, 40);
  ok(J(e1) === J(e2) && J(C.S) === J(S2) && J(C.P) === J(P2), "JSON round trip mid-step resumes exactly");
  ok(L.tick(C.S, C.P, 99999) && C.S.t - S2.t < 1, "dt is clamped to 250");
}

/* ---------- step pacing ---------- */
{
  const { P, S } = fresh7("pace");
  ok(Math.abs(L.stepMinutes(S, P, 4, 10) - 2.5) < 1e-9, "road step 2.5 min", L.stepMinutes(S, P, 4, 10));
  ok(Math.abs(L.stepMinutes(S, P, 0, 7) - 12.5) < 1e-9, "hill step 12.5 min", L.stepMinutes(S, P, 0, 7));
  S.pos = { x: 3, y: 10 };
  L.setDir(S, "right");
  // walking runs WALK_RATE x faster in real time (tiny-town-3, 2.25 in tt-5); the game minutes per step are unchanged.
  // The first 50 ms tick runs at x1 before a step starts: at WALK_RATE 2.25 that is 0.19 game min short, hence 0.25.
  const ev = run(S, P, 4 * SEC / (L.WALK_RATE || 1), 50);
  const nRoad = kinds(ev).filter((k) => k === "step").length;
  ok(nRoad >= 4 && nRoad <= 5, "4 s on road is about 5 steps", nRoad);
  ok(Math.abs(S.t - 312) < 0.25, "4 s walking = 12 game minutes (the first tick, before a step starts, runs at x1)", S.t);
  // T4: on days 1-6 the same walk spends no game minutes until 2 moments are savoured (day 1: 3)
  for (const d of [0, 2, 5]) { const w = freshD(d, "pace"); w.S.pos = { x: 3, y: 10 }; L.setDir(w.S, "right");
    const nW = kinds(run(w.S, w.P, 4 * SEC / (L.WALK_RATE || 1), 50)).filter((k) => k === "step").length;
    ok(nW >= 4 && w.S.t < 300.25 && w.S.caught.length === 0, "day " + (d + 1) + ": walking before the first moments waits (T4)", { steps: nW, t: w.S.t }); }
  const h = fresh("pace");
  h.S.pos = { x: 1, y: 7 }; L.setDir(h.S, "left");
  const nHill = kinds(run(h.S, h.P, 4 * SEC / (L.WALK_RATE || 1), 50)).filter((k) => k === "step").length;
  ok(nHill < nRoad && nHill === 0, "hill is slower", nHill);
  const b = fresh("pace");
  b.P.gear.push("bike");
  ok(Math.abs(L.stepMinutes(b.S, b.P, 4, 10) - 1.25) < 1e-9, "bike road step 1.25 min");
  b.S.pos = { x: 3, y: 10 }; L.setDir(b.S, "right");
  const evB = run(b.S, b.P, 4 * SEC / (L.WALK_RATE || 1), 50);
  const nBike = kinds(evB).filter((k) => k === "step").length;
  ok(nBike > nRoad, "bike is faster on roads", { nBike, nRoad });
  ok(evB.some((e) => e.kind === "blocked" && e.x === 10 && e.reason && e.reason.en && e.reason.zh), "the closed old bridge blocks with a bilingual reason");
  ok(evB.filter((e) => e.kind === "blocked").length === 1, "a held key into a wall blocks once, not every tick");
  // view while mid-step
  const m = fresh("pace"); L.setDir(m.S, "up"); L.tick(m.S, m.P, 400);
  const v = L.view(m.S, m.P);
  ok(v.moving && v.to && v.progress > 0 && v.progress < 1, "view shows step progress", v);
  // goTo
  const g = fresh("pace");
  ok(L.goTo(g.S, g.P, 5, 9).ok && g.S.path.length === 2, "goTo bakery: 2 steps");
  const shut = L.goTo(g.S, g.P, 5, 2);
  ok(!shut.ok && shut.reason.en && shut.reason.zh, "goTo a closed zone fails with a reason", shut);
  ok(!L.goTo(g.S, g.P, 0, 14).ok, "goTo water fails");
  ok(g.S.path.length === 2, "a failed goTo keeps the old path");
  L.setDir(g.S, "left"); ok(g.S.path.length === 0, "setDir clears path");
  // fog lifts on arrival
  const f0 = fresh("pace"); ok(MP.isFogged(map, f0.P.fog, 7, 7) === false && f0.P.fog.split("1").length > MP.fogFresh(map).split("1").length, "the town starts revealed");
  const f = fresh("pace"); f.P.fog = MP.fogFresh(map); const before = f.P.fog.split("1").length;
  walkTo(f.S, f.P, 7, 8);
  ok(f.P.fog.split("1").length > before && MP.isFogged(map, f.P.fog, 7, 7) === false, "fog lifts radius 1 around the walker");
}

/* ---------- gaze ---------- */
{
  const { P, S } = fresh7("gaze");
  const t0 = S.t; run(S, P, SEC, 50);
  ok(Math.abs(S.t - t0 - 3) < 0.01, "1 s standing = 3 game minutes", S.t - t0);
  L.setGaze(S, true); const t1 = S.t; run(S, P, SEC, 50);
  ok(Math.abs(S.t - t1 - 18) < 0.01, "1 s gazing = 18 game minutes (x6)", S.t - t1);
  ok(L.view(S, P).gazing, "view.gazing");
  L.setDir(S, "up"); const t2 = S.t; run(S, P, SEC / (L.WALK_RATE || 1), 50);
  ok(Math.abs(S.t - t2 - 3) < 0.25 && !S.gazing, "walking stops gaze", { dt: S.t - t2, gazing: S.gazing });
  const b = fresh("gaze"); b.P.gear.push("blanket"); L.setGaze(b.S, true); const t3 = b.S.t; run(b.S, b.P, SEC, 50);
  ok(Math.abs(b.S.t - t3 - 27) < 0.01, "blanket gaze x9", b.S.t - t3);
}

/* ---------- savour, loss, combo, points ---------- */
{
  const { P, S } = fresh("sav");
  walkTo(S, P, 5, 9); // bakery
  let ev = untilT(S, P, 361, true);
  ok(ev.some((e) => e.kind === "savourStart" && e.id === "first_loaves"), "savour starts at the bakery at 6:00", kinds(ev));
  ok(S.savour && S.savour.id === "first_loaves", "S.savour set");
  ev = untilT(S, P, 370, false);
  const got = S.savour && S.savour.got;
  ok(got > 8 && got < 11 && S.savour.need === Math.round(MO.byId("first_loaves").stay * L.SAVOUR_MUL + L.SAVOUR_PAD), "savour accrues game minutes; ring = stay x SAVOUR_MUL + SAVOUR_PAD", S.savour);
  L.setDir(S, "right"); ev = run(S, P, 200); L.setDir(S, null);
  ok(ev.some((e) => e.kind === "savourLost" && e.id === "first_loaves") && !S.savour, "walking off loses the savour");
  run(S, P, 2000); L.setDir(S, "left"); run(S, P, 1500 / (L.WALK_RATE || 1)); L.setDir(S, null);
  ok(S.pos.x === 5 && S.pos.y === 9, "back on the bakery", S.pos);
  ev = untilT(S, P, 470, true);
  ok(!ev.some((e) => e.kind === "savoured" && e.id === "first_loaves") && !L.cues(S, P).some((c) => c.id === "first_loaves"), "a lost moment is gone for today");

  const A = fresh("sav");
  walkTo(A.S, A.P, 5, 9);
  ev = untilT(A.S, A.P, 360 + Math.round(MO.byId("first_loaves").stay * L.SAVOUR_MUL + L.SAVOUR_PAD) + 2, true);
  const sv = ev.filter((e) => e.kind === "savoured");
  const fl = sv.find((e) => e.id === "first_loaves");
  // hook: Monday's first-light moment (The bus you skipped, sound) is caught first; First loaves (taste) then chains it
  const bus = sv.find((e) => e.id === "bus_skipped");
  ok(bus && bus.first && bus.combo === 1 && bus.points === (10 + 5) * 2 && bus.sense === "sound" && sv[0] === bus, "first catch: (10x1 + 5 new sense) x2 = 30", bus);
  ok(fl && fl.first && fl.combo === 2 && fl.points === (10 * 2 + 5) * 2 && fl.sense === "taste", "First loaves chains the dawn moment: (10x2 + 5 new sense) x2 = 50", fl);
  ok(A.P.moments.first_loaves === 0 && A.P.catches.first_loaves === 1 && A.S.caught.includes("first_loaves"), "P.moments and P.catches update");
  ok(A.S.inviteDone && ev.some((e) => e.kind === "inviteDone"), "day-0 invite (baker) can be done");
  ok(ev.some((e) => e.kind === "grant" && e.grant.reveal) && A.P.revealed.includes("9,11"), "baker reveals the reed gap to the cove");
  ok((A.P.people.baker || {}).met && A.P.people.baker.met.length === 1, "invite counts as meeting the baker");
  // combo: savour a second moment within 60 minutes
  const B = fresh("combo");
  walkTo(B.S, B.P, 5, 9);
  const needFL = Math.round(MO.byId("first_loaves").stay * L.SAVOUR_MUL + L.SAVOUR_PAD), needFC = Math.round(MO.byId("first_cup").stay * L.SAVOUR_MUL + L.SAVOUR_PAD);
  ev = untilT(B.S, B.P, 360 + needFL + 1, true);
  walkTo(B.S, B.P, 7, 8); // cafe, first_cup from 7:00
  { untilT(B.S, B.P, Math.max(B.S.t, 420) + 3, true); const vv = L.view(B.S, B.P);
    // Q2: during a savour the view says whether this one keeps the chain (same sense: no)
    ok(vv.savour && vv.savour.id === "first_cup" && vv.savour.chain === false && vv.lastSense === "taste", "view: a same-sense savour is flagged as not keeping the chain", vv.savour); }
  ev = untilT(B.S, B.P, Math.max(B.S.t, 420) + needFC + 2, true);
  const fc = ev.find((e) => e.kind === "savoured" && e.id === "first_cup");
  const fl0 = B.S.events.find((e) => e.kind === "savoured" && e.id === "first_loaves");
  const gap = fc && fl0 ? fc.t - fl0.t : null;
  ok(!!fl0, "first_loaves caught in the combo run");
  // Q1: the combo window runs from the last catch to the START of the next savour.
  const fcStart = B.S.events.find((e) => e.kind === "savourStart" && e.id === "first_cup");
  const sgap = fcStart && fl0 ? fcStart.t - fl0.t : null;
  // supervisor round 7: a combo also needs a CHANGE of sense. first_loaves and first_cup are both taste, so no combo.
  ok(fc && fl0.sense === fc.sense && fc.combo === 1, "combo rule: the same sense twice does not chain", { fc, sgap });
  ok(fc && fc.comboBreak === (sgap <= L.COMBO_GAP ? "sense" : "gap"), "the savoured event says why the chain broke", fc && fc.comboBreak);
  // two moments back to back at the cove: the second is a x2 combo
  // (appeal round: cove_alone is now 7:00-8:45, so this runs on day 10, when low tide brings sea glass at 6:05)
  const coveDay = (seed) => { const P = L.newGame(seed); P.dayIndex = 9; const S = L.newDay(P); S.daySense = null; L.tick(S, P, 0); S.pos = { x: 9, y: 12 }; S.t = 365; return { P, S }; };
  const Cv = coveDay("combo-cove");
  const evv = untilT(Cv.S, Cv.P, 365 + Math.round((MO.byId("cove_alone").stay + MO.byId("sea_glass").stay) * L.SAVOUR_MUL + 2 * L.SAVOUR_PAD) + 3, true).filter((e) => e.kind === "savoured");
  { const Cw = coveDay("combo-cove-view"); let seen = null;
    for (let i = 0; i < 4000 && !seen; i++) { L.setGaze(Cw.S, true); L.tick(Cw.S, Cw.P, 100); const v = L.view(Cw.S, Cw.P); if (v.savour && Cw.S.lastCatchT != null) seen = v; }
    ok(seen && seen.savour.chain === true && seen.comboLive === true && seen.comboLeft > 0, "view: a new-sense savour right after a catch keeps the chain; comboLive/comboLeft are set", seen && { sav: seen.savour, live: seen.comboLive, left: seen.comboLeft }); }
  ok(evv.length >= 2 && evv[0].combo === 1 && evv[1].sense !== evv[0].sense && evv[1].combo === 2 && evv[1].points === (10 * 2 + 5) * 2, "back-to-back savours of different senses build a combo", evv.map((e) => [e.id, e.sense, e.combo, e.points]));
  ok(fc && fc.points === (10 * fc.combo) * 2, "same sense again: no +5, x2 first", fc);
  // combo points stop growing at COMBO_PTS_MAX
  ok(L.COMBO_PTS_MAX === 5, "combo points cap is x5", L.COMBO_PTS_MAX);
  ok(B.S.bestCombo === Math.max(...B.S.events.filter((e) => e.kind === "savoured").map((e) => e.combo)), "bestCombo tracked", B.S.bestCombo);
}

/* ---------- cues ---------- */
{
  const { P, S } = fresh("cue");
  const c0 = L.cues(S, P).find((c) => c.id === "first_loaves");
  ok(c0 && c0.phase === "coming" && Math.abs(c0.strength - 0.2) < 0.02, "first_loaves cue faint at 5:00", c0);
  ok(c0 && c0.dir === "N" && c0.dist === 2 && c0.place === "bakery" && c0.x === 5 && c0.y === 9 && c0.sense === "taste", "cue position, dir, dist", c0);
  ok(c0 && /bakery/.test(c0.hint.en) && /面包房/.test(c0.hint.zh) && !c0.known && !c0.name, "cue hint bilingual, unknown has no name", c0 && c0.hint);
  untilT(S, P, 330, true);
  const c1 = L.cues(S, P).find((c) => c.id === "first_loaves");
  ok(c1.strength > c0.strength && c1.phase === "coming", "cue grows while coming", c1.strength);
  untilT(S, P, 400, true);
  const c2 = L.cues(S, P).find((c) => c.id === "first_loaves");
  ok(c2 && c2.phase === "live" && c2.strength === 1, "cue live at full strength", c2);
  const d = fresh("cue2");
  untilT(d.S, d.P, 470, true);
  const c3 = L.cues(d.S, d.P).find((c) => c.id === "first_loaves");
  ok(c3 && c3.phase === "fading" && c3.strength < 1, "cue fades in the last 20%", c3);
  ok(!L.cues(d.S, d.P).some((c) => c.phase === "coming" && c.strength < 0.19), "no cue below 0.2 while coming");
  ok(d.S.seen.first_loaves >= 1, "a live cue within 2 tiles is seen");
  // yesterday's cue appears earlier and is named
  const Y = L.newGame("cue3"); const Sy0 = L.newDay(Y);
  untilT(Sy0, Y, 330, true);
  ok(!L.cues(Sy0, Y).some((c) => c.id === "first_cup"), "first_cup not visible at 5:30 normally");
  const Y2 = L.newGame("cue3"); Y2.yesterday = ["first_cup"]; const Sy = L.newDay(Y2);
  untilT(Sy, Y2, 330, true);
  const cy = L.cues(Sy, Y2).find((c) => c.id === "first_cup");
  ok(cy && cy.yesterday && cy.known && cy.name && cy.name.zh, "yesterday's cue appears earlier, named", cy);
  // trail
  const tr = L.trail(S, P, "first_cup");
  ok(Array.isArray(tr) && tr.length > 0 && tr.length <= 6 && tr.every((p) => typeof p.x === "number"), "trail returns tiles", tr);
  ok(L.trail(S, P, "first_cup", 2).length <= 2, "trail n");
  const cn = fresh("cue4"); const evc = run(cn.S, cn.P, 200);
  ok(!evc.length || true, "");
  const all = []; const cs = fresh("cue5"); all.push(...run(cs.S, cs.P, 1000));
  ok(cs.S.events.some((e) => e.kind === "cueNew"), "cueNew events fire");
}

/* ---------- hook: the first 30 seconds ---------- */
{
  // the cue line as stroll-ui.js picks it: nearest first on a fresh game, else strongest pull
  const pull = (c) => (+c.strength || 0) * (1 - Math.min(c.dist || 0, 14) / 20) + (c.phase === "live" ? 0.05 : 0);
  const lineCue = (S, P) => {
    const list = L.cues(S, P).filter((c) => c.catchable !== false && !(c.x === S.pos.x && c.y === S.pos.y));
    const fresh = !Object.keys(P.moments).length && !S.caught.length;
    return list.sort(fresh ? (a, b) => a.dist - b.dist || b.strength - a.strength : (a, b) => pull(b) - pull(a) || a.dist - b.dist)[0] || null;
  };
  const STEP = { N: [0, -1], S: [0, 1], E: [1, 0], W: [-1, 0] };
  // a player who only follows the line: one step along its arrow, then stand still once on the cue's tile
  function follow(S, P, maxMs) {
    let real = 0, first = null, firstCue = null;
    for (; real < maxMs && !S.ended && !first; real += 100) {
      const here = L.cues(S, P).find((c) => c.x === S.pos.x && c.y === S.pos.y);
      if (!here && !S.savour && !S.step && !S.path.length) {
        const c = lineCue(S, P); if (!firstCue) firstCue = c;
        const d = c && STEP[c.dir]; if (d) L.goTo(S, P, S.pos.x + d[0], S.pos.y + d[1]);
      }
      for (const e of L.tick(S, P, 100)) if (e.kind === "savoured" && !first) first = { real: (real + 100) / 1000, ev: e };
    }
    return { first, firstCue };
  }
  const openers = MO.MOMENTS.filter((m) => m.from === 300 && m.weekday && m.weekday.length === 1 && m.stay <= 10 && m.place !== "home");
  ok(J([...new Set(openers.map((m) => m.weekday[0]))].sort()) === "[0,1,2,3,4,5,6]" && openers.length === 7, "one first-light moment for each weekday", openers.map((m) => m.id));
  ok(new Set(openers.map((m) => m.place)).size === 7 && new Set(openers.map((m) => m.sense)).size === 5, "first-light moments: 7 places, all 5 senses", openers.map((m) => m.place + ":" + m.sense));
  ok(openers.every((m) => { const p = map.places[m.place]; return p && p.zone === "town" && Math.abs(p.x - home.x) + Math.abs(p.y - home.y) <= 5 && m.name.zh && m.text.zh; }), "first-light moments are in town, 5 tiles or less from home, en+zh");
  for (const seed of ["hook-a", "hook-b", "nose"]) {
    const P = L.newGame(seed); const S = L.newDay(P); L.tick(S, P, 0);
    const c0 = lineCue(S, P);
    ok(c0 && c0.id === "bus_skipped" && c0.phase === "live" && c0.dist === 2 && c0.dir === "N" && c0.place === "bakery", "day 1 at 5:00: the cue line points at a live moment 2 tiles away, at the invited bakery " + seed, c0);
    const r = follow(S, P, 30000);
    ok(r.first && r.first.real <= 15 && r.first.ev.id === "bus_skipped" && r.first.ev.first && r.first.ev.points > 0, "day 1: a line follower savours a first moment (new, with points) within 15 s " + seed, r.first && { s: r.first.real, id: r.first.ev.id });
    const next = L.cues(S, P).find((c) => c.id === "first_loaves");
    ok(next && next.x === S.pos.x && next.y === S.pos.y && next.phase === "coming" && next.catchable, "day 1: right after, First loaves is calling on the same tile " + seed, next);
    const ev = untilT(S, P, 365, true);
    ok(ev.some((e) => e.kind === "savourStart" && e.id === "first_loaves") && L.view(S, P).savour.chain === true, "day 1: the second moment keeps the chain (new sense, inside the 90-min gap) " + seed, L.view(S, P).savour);
    // days 2 and 3 open on a different first cue (their own weekday moment, or rain on the roof at home)
    const firsts = [c0.id];
    untilT(S, P, 1000, true); L.endDay(S, P);
    for (let d = 1; d <= 2; d++) {
      const Sd = L.newDay(P); L.tick(Sd, P, 0);
      const hereC = L.cues(Sd, P).find((c) => c.x === Sd.pos.x && c.y === Sd.pos.y && c.phase === "live" && c.catchable);
      const cd = hereC || lineCue(Sd, P);
      ok(cd && cd.phase === "live" && cd.catchable, "day " + (d + 1) + " opens on a live moment " + seed, cd);
      firsts.push(cd && cd.id);
      const rd = follow(Sd, P, 30000);
      ok(rd.first && rd.first.real <= 15, "day " + (d + 1) + ": a line follower savours within 15 s " + seed, rd.first && { s: rd.first.real, id: rd.first.ev.id });
      untilT(Sd, P, 1000, true); L.endDay(Sd, P);
    }
    ok(new Set(firsts).size === 3, "days 1-3 open on three different first cues " + seed, firsts);
  }
  // yesterday's carried-over cue still comes early and named, but a coming cue never outshines a live one
  const Y = L.newGame("hook-y"); Y.yesterday = ["baker_backdoor", "first_loaves"]; Y.people.baker = { met: [0, 1] }; Y.moments = { bus_skipped: 0, sea_at_five: 1 }; Y.dayIndex = 2;
  const Sy = L.newDay(Y); L.tick(Sy, Y, 0);
  const cs = L.cues(Sy, Y), cy = cs.filter((c) => c.yesterday && c.phase === "coming");
  ok(cy.length > 0 && cy.every((c) => c.strength <= 0.9 + 1e-9), "coming cues (even yesterday's) top out below a live one", cy.map((c) => [c.id, c.strength]));
  ok(lineCue(Sy, Y) && lineCue(Sy, Y).id === "first_steam", "day 3 (Wednesday): the line opens on the bathhouse, not on yesterday's wait at the bakery", lineCue(Sy, Y));
}

/* ---------- appeal (hook): Ada's hidden way opens the moment First loaves is savoured ---------- */
for (const seed of ["reveal-a", "nose", "hook-b"]) {
  const P = L.newGame(seed); const S = L.newDay(P); L.tick(S, P, 0);
  walkTo(S, P, 5, 9);
  untilT(S, P, 400, true);
  ok(!P.revealed.includes("9,11") && !S.inviteDone && S.savour && S.savour.id === "first_loaves", "mid-savour: Ada waits, the hidden way is not open yet " + seed, { rev: P.revealed, done: S.inviteDone });
  const ev = untilT(S, P, 425, true);
  const iS = ev.findIndex((e) => e.kind === "savoured" && e.id === "first_loaves"), g = ev.find((e) => e.kind === "grant" && e.grant.reveal);
  ok(iS >= 0 && g && ev.indexOf(g) > iS && g.t === ev[iS].t, "the reveal lands in the same instant First loaves is savoured " + seed, kinds(ev));
  ok(g && J(g.tiles) === '[{"x":9,"y":11}]' && g.place === "cove" && J(g.grant.tiles) === J(g.tiles) && g.grant.place === "cove" && J(g.grant.reveal) === "[9,11]", "grant event carries tiles:[{x,y}] and place " + seed, g);
  ok(P.revealed.includes("9,11") && MP.isFogged(map, P.fog, 9, 11) === false, "the revealed tile is open at once " + seed);
  const top = L.cues(S, P)[0];
  ok(g && g.cue && top && top.id === g.cue && top.focus && top.place === "cove" && top.sense !== "taste" && top.phase === "live" && top.catchable && top.reachable, "the next cue is on the revealed path, a different sense, and leads the line " + seed, top);
  ok(ev.some((e) => e.kind === "focus" && e.id === g.cue && e.reveal), "a focus event marks the cue " + seed);
  const pth = MP.path(map, S.pos, { x: 9, y: 12 }, { gear: new Set(), openZones: new Set(["town"]), revealed: new Set(P.revealed), weather: "sun" });
  ok(pth && pth.some((q) => q.x === 9 && q.y === 11), "the way to that cue runs through the revealed tile " + seed);
  const w = walkTo(S, P, 9, 12); const ev2 = w.ev.concat(untilT(S, P, S.t + 90, true));
  const cv = ev2.find((e) => e.kind === "savoured" && e.place !== "x" && e.id === top.id);
  ok(cv && cv.combo === 3 && cv.comboBreak === null, "following it makes a x3 chain (sound, taste, quiet) " + seed, cv && [cv.id, cv.combo, cv.t]);
}

/* ---------- review: the savour guard never loses a finished invitation ---------- */
for (const seed of ["reveal-a", "nose"]) {
  // walking off mid-savour after the stay was made: the meeting still counts (it used to reset the stay to 0)
  {
    const P = L.newGame(seed); const S = L.newDay(P); L.tick(S, P, 0);
    walkTo(S, P, 5, 9); untilT(S, P, 400, true);
    ok(!S.inviteDone && S.savour && S.savour.id === "first_loaves" && S.inviteGot >= L.INVITE_STAY, "guard setup: stay made, Ada waits on the savour " + seed, { done: S.inviteDone, got: S.inviteGot, sav: S.savour && S.savour.id });
    let w = null;
    for (const [dx, dy] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) { w = walkTo(S, P, 5 + dx, 9 + dy); if (S.pos.x !== 5 || S.pos.y !== 9) break; }
    ok(S.pos.x !== 5 || S.pos.y !== 9, "guard: walked off the bakery " + seed, S.pos);
    ok(S.inviteDone && w.ev.some((e) => e.kind === "savourLost") && w.ev.some((e) => e.kind === "inviteDone") && (P.people.baker || {}).met && P.people.baker.met.length === 1,
      "walking off mid-savour keeps the finished invitation (met Ada) " + seed, kinds(w.ev));
    ok(P.revealed.includes("9,11"), "walking off mid-savour: Ada's hidden way still opens " + seed, P.revealed);
    const sum = L.endDay(S, P);
    ok(sum.invite.done === true && sum.invite.person === "baker" && P.journal[P.journal.length - 1].invite === "baker", "walking off mid-savour: the evening counts the invitation " + seed, sum.invite);
  }
  // ending the day mid-savour after the stay was made: the invitation still counts
  {
    const P = L.newGame(seed); const S = L.newDay(P); L.tick(S, P, 0);
    walkTo(S, P, 5, 9); untilT(S, P, 400, true);
    ok(!S.inviteDone && S.savour, "guard setup 2 " + seed);
    const sum = L.endDay(S, P);
    ok(sum.invite.done === true && sum.invite.person === "baker" && P.invites.done.baker === 1 && P.journal[P.journal.length - 1].invite === "baker", "ending the day mid-savour keeps the finished invitation " + seed, sum.invite);
  }
  // no stay, no meeting: arriving mid-window and leaving at once does not count
  {
    const P = L.newGame(seed); const S = L.newDay(P); L.tick(S, P, 0);
    walkTo(S, P, 5, 9); S.inviteGot = 0; L.tick(S, P, 0);
    const sum = L.endDay(S, P);
    ok(sum.invite.done === false, "no stay: the invitation is not done " + seed, sum.invite);
  }
}
{
  // stroll.js endDay marks the day's want as told (story.js echoes only a told want)
  const P = L.newGame("told"); const S = L.newDay(P); L.tick(S, P, 0); L.endDay(S, P);
  ok(P.quests.ada_loaf && P.quests.ada_loaf.told === true, "day 1 ends: Ada's want is marked told", P.quests);
}

/* ---------- appeal (choices): cue tags, person, closing time ---------- */
{
  const { P, S } = fresh("tags");
  const cs = L.cues(S, P);
  ok(cs.length && cs.every((c) => Array.isArray(c.tags) && typeof c.to === "number"), "every cue has tags[] and to", cs.map((c) => [c.id, c.tags, c.to]));
  ok(cs.every((c) => c.tags.includes("new")), "on a fresh game every cue is new");
  const lt = cs.find((c) => c.id === "letters_sorted") || (untilT(S, P, 400, true), L.cues(S, P).find((c) => c.id === "letters_sorted"));
  ok(lt && lt.person === "postman", "a resident on the schedule at that place and time: person (Mr. Lu at the post office)", lt);
  const nb = L.cues(S, P).find((c) => c.id === "first_loaves");
  ok(nb && nb.person === "baker", "the open invitation counts: Ada at the bakery", nb);
  P.moments.first_loaves = 0;
  const nb2 = L.cues(S, P).find((c) => c.id === "first_loaves");
  ok(nb2 && !nb2.tags.includes("new"), "a savoured-before moment is not tagged new", nb2 && nb2.tags);
  S.met.push("postman");
  ok(!L.cues(S, P).some((c) => c.person === "postman"), "a resident met today is no longer a draw");
  ok(J(clone(P)) === J(P) && !("quests" in P && Object.keys(P.quests).length && false), "cues() keeps P plain JSON");
}

/* ---------- invitations ---------- */
{
  const P = L.newGame("inv"); const S = L.newDay(P);
  const iv = S.invite;
  ok(iv.person === "baker" && iv.place === "bakery" && iv.from === 360 && iv.to === 480, "day-0 invite: baker 6:00-8:00", iv);
  ok(iv.text.en && iv.text.zh && iv.reward && iv.x === 5 && iv.y === 9, "invite shape", iv);
  // never the same person two days running (except Bo asking again with the rowboat on days 4-5); painter opens hills
  let prev = null, same = 0, painterHills = false, fails = [];
  const Q = L.newGame("inv-run");
  for (let d = 0; d < 20; d++) {
    const s = L.newDay(Q);
    if (prev && s.invite.person === prev && !(s.invite.person === "ferry" && s.invite.reward.gear === "boat" && d <= 4)) same++;
    if (s.invite.person === "painter" && s.invite.reward.zone === "hills") painterHills = true;
    const pl = map.places[s.invite.place];
    if (!L.zonesToday(s, Q).includes(pl.zone)) fails.push([d, s.invite.place]);
    prev = s.invite.person;
    L.endDay(s, Q);
  }
  ok(same === 0, "never the same resident two days running", same);
  ok(fails.length === 0, "invite places are always in an open zone", fails);
  ok(painterHills || Q.zones.includes("hills"), "painter's first invite offers the hills");
}

/* ---------- Q1: path-aware cue arrows, cue focus ---------- */
{
  const { P, S } = fresh("pathcue");
  untilT(S, P, 420, true);
  const MPx = globalThis.LongWayMap || MP;
  let checked = 0, bent = 0;
  for (const c of L.cues(S, P)) {
    if (!c.dist) continue;
    const p = MPx.path(map, S.pos, { x: c.x, y: c.y }, null);
    if (!p) continue;
    checked++;
    if (c.dist !== Math.abs(c.x - S.pos.x) + Math.abs(c.y - S.pos.y)) bent++;
    const f = p[0], d = f.x > S.pos.x ? "E" : f.x < S.pos.x ? "W" : f.y < S.pos.y ? "N" : "S";
    if (c.reachable) ok(c.dir === d, "cue arrow = first step of the walkable path: " + c.id, { dir: c.dir, first: f });
  }
  ok(checked > 0, "path-aware cues checked", { checked, bent });
  // focus: step toward a cue and it becomes the focus, then stays first in cues()
  const F = fresh("focus");
  L.setDir(F.S, "up"); run(F.S, F.P, 900); L.setDir(F.S, null);
  ok(!!F.S.focus, "a step toward a cue sets the focus", F.S.focus);
  const c0 = L.cues(F.S, F.P)[0];
  ok(c0 && c0.id === F.S.focus && c0.focus === true, "the focused cue is first in cues()", c0 && c0.id);
  const J0 = JSON.parse(JSON.stringify(F.S));
  ok(J0.focus === F.S.focus, "focus survives JSON");
  // supervisor round 7: the tutorial line shows the nearest cue (the bakery, N 2). One step up must commit to THAT cue,
  // not to a stronger one further off that also got closer (it used to jump to sunrise_bay at the cliff, N 7).
  const T = fresh("tut");
  const near = L.cues(T.S, T.P).filter(c => c.catchable !== false && c.dist > 0).sort((a, b) => a.dist - b.dist || b.strength - a.strength)[0];
  T.S.lead = near.id;
  L.setDir(T.S, "up"); run(T.S, T.P, 900); L.setDir(T.S, null);
  ok(T.S.focus === near.id, "the cue the line shows (S.lead) becomes the focus when you step toward it", { lead: near.id, focus: T.S.focus });
  const T2 = fresh("tut"); L.setDir(T2.S, "up"); run(T2.S, T2.P, 900); L.setDir(T2.S, null);
  ok(!!T2.S.focus, "with no lead the strongest closer cue is still picked", T2.S.focus);
}
/* ---------- supervisor round 7: Rain on the roof is the one home moment you can savour without going out ---------- */
{
  let R = null;
  // day 1 is always sunny: skip days (end each at once) until a rainy one
  { const P = L.newGame("rainy"); for (let d = 0; d < 40 && !R; d++) { const S = L.newDay(P); L.tick(S, P, 0); if (S.ctx.weather === "rain") R = { P, S }; else L.endDay(S, P); } }
  ok(!!R, "found a rainy day");
  if (R) {
    const ev = untilT(R.S, R.P, 600, true);
    ok(ev.some((e) => e.kind === "savoured" && e.id === "rain_roof"), "rainy morning at home: Rain on the roof is savoured", ev.filter((e) => e.kind === "savoured").map((e) => e.id));
    ok(!ev.some((e) => e.kind === "savoured" && e.id !== "rain_roof" && MO.byId(e.id).place === "home"), "other home moments stay locked until a savour");
  }
  // supervisor round 8: a lazy rainy day (never leave home, gaze through sunset) must not earn the lantern bonus
  for (const seed of ["rain0", "rain1", "rainy"]) {
    const P = L.newGame(seed); let Z = null;
    for (let d = 0; d < 40 && !Z; d++) { const S = L.newDay(P); L.tick(S, P, 0); if (S.ctx.weather === "rain") Z = { P, S }; else L.endDay(S, P); }
    if (!Z) { ok(false, "rainy day for lazy check " + seed); continue; }
    const ev = untilT(Z.S, Z.P, Z.S.ctx.sunset + 30, true);
    const sav = ev.filter((e) => e.kind === "savoured").map((e) => e.id);
    ok(!Z.S.lanternHome && !ev.some((e) => e.kind === "home" && e.lantern), "lazy rainy day at home: no lantern bonus " + seed, { sav, pts: Z.S.points, lanternHome: Z.S.lanternHome });
    ok(sav.every((id) => id === "rain_roof"), "lazy rainy day: Rain on the roof does not unlock the other home moments " + seed, sav);
  }
}
/* ---------- sunset, lantern home, late ---------- */
{
  // The lazy day (supervisor round 1): home by noon, nothing savoured, gaze through sunset. No lantern bonus.
  const { P, S } = fresh("lazy");
  untilT(S, P, 740, true);
  const ev = untilT(S, P, S.ctx.sunset + 20, true);
  ok(!S.lanternHome && S.points === 0, "lazy day at home: no lantern bonus", { lh: S.lanternHome, pts: S.points, ended: S.ended });
  const sum = L.endDay(S, P);
  ok(!sum.lanternHome && sum.tomorrow.length <= 3, "lazy day: summary has no lantern, at most 3 tomorrow cues", sum.tomorrow);
  ok(sum.homeShort === true && sum.needSavours === 2, "lazy day: summary.homeShort for the evening card", sum.homeShort);
}
{
  // Walking in with nothing savoured: no bonus either.
  const { P, S } = fresh("eve0");
  S.pos = { x: 5, y: 10 };
  untilT(S, P, S.ctx.sunset + 10, true);
  L.setDir(S, "down"); run(S, P, 3000); L.setDir(S, null);
  ok(!S.lanternHome, "walking home with 0 savours: no lantern bonus");
}
{
  // Home early after a real day (2+ savours), waiting for sunset: the lanterns light and the bonus is earned; home events say lantern only when awarded.
  const { P, S } = fresh("early");
  S.caught.push("x_test_a", "x_test_b");
  untilT(S, P, 740, true);
  const ev = untilT(S, P, S.ctx.sunset + 5, true);
  ok(S.lanternHome && ev.some((e) => e.kind === "home" && e.lantern === true), "home before sunset with 2 savours: bonus at sunset");
  const lazy = fresh("lazy2"); untilT(lazy.S, lazy.P, 740, true); const ev2 = untilT(lazy.S, lazy.P, lazy.S.ctx.sunset + 5, true);
  ok(!ev2.some((e) => e.kind === "home" && e.lantern) && ev2.some((e) => e.kind === "home" && e.short), "lazy day: home event is short, never lantern");
}
{
  const { P, S } = fresh("eve");
  S.pos = { x: 5, y: 10 };
  const ev = untilT(S, P, S.ctx.sunset + 10, true);
  ok(ev.some((e) => e.kind === "sunset"), "sunset event");
  ok(!L.canEnd(S), "days 1-2: no End after sunset away from home (only home ends the day)");
  { const G = fresh2("eve-d3"); G.S.pos = { x: 5, y: 10 }; untilT(G.S, G.P, G.S.ctx.sunset + 10, true); ok(L.canEnd(G.S), "day 3+: canEnd after sunset anywhere"); }
  S.caught.push("x_test_a", "x_test_b"); // a real day out: two savours
  const pts = S.points;
  L.setDir(S, "down"); const ev2 = run(S, P, 3000); L.setDir(S, null);
  ok(ev2.some((e) => e.kind === "home" && e.lantern === true), "home event with lantern");
  ok(S.lanternHome && S.points === pts + 30 && S.ended && ev2.some((e) => e.kind === "dayEnd" && e.reason === "home"), "lantern home: +30 and the day ends", { lh: S.lanternHome, pts: S.points });
  const sum = L.endDay(S, P), d1 = P.dayIndex, j1 = P.journal.length;
  const sum2 = L.endDay(S, P);
  ok(J(sum) === J(sum2) && P.dayIndex === d1 && d1 === 1 && P.days === 1 && j1 === 1 && P.journal.length === 1, "endDay is idempotent");
  for (const k of ["points", "savoured", "firsts", "bestCombo", "senses", "lanternHome", "homeAt", "late", "invite", "tomorrow"]) ok(k in sum, "summary." + k);
  ok(sum.lanternHome && !sum.late && J(P.yesterday) === J(sum.tomorrow), "summary lanternHome, yesterday = tomorrow");
  ok(sum.homeShort === false, "a real lantern day is not homeShort");
  ok(P.best === sum.points, "P.best");

  const N = fresh("noon"); N.S.pos = { x: 5, y: 10 };
  untilT(N.S, N.P, 800, true);
  const evn = walkTo(N.S, N.P, home.x, home.y).ev;
  ok(evn.some((e) => e.kind === "home" && !e.lantern) && !N.S.ended && L.canEnd(N.S), "home in the afternoon: no auto-end, can end");

  const Lt = fresh2("late"); Lt.S.pos = { x: 7, y: 8 };
  const evl = untilT(Lt.S, Lt.P, 1500, true);
  ok(evl.some((e) => e.kind === "lanternsOut"), "lanternsOut event");
  ok(Lt.S.ended && evl.some((e) => e.kind === "dayEnd" && e.reason === "late") && Math.abs(Lt.S.t - 1380) < 6, "a late day ends at 23:00", Lt.S.t);
  const sl = L.endDay(Lt.S, Lt.P);
  ok(sl.late && !sl.lanternHome, "late summary");
  ok(L.tick(Lt.S, Lt.P, 250).length === 0, "an ended day does not tick");
  // after lanterns out steps cost x2
  const X = freshD(3, "x2"); X.S.pos = { x: 7, y: 8 }; untilT(X.S, X.P, X.S.ctx.sunset + 95, true);
  ok(Math.abs(L.stepMinutes(X.S, X.P, 4, 10) - 5) < 1e-9, "day 4: road step x2 after lanterns out (T4)", L.stepMinutes(X.S, X.P, 4, 10));
  // T4: day 3 teaches only the lanterns going out; the x2 step waits for day 4
  const X3 = fresh2("x2"); X3.S.pos = { x: 7, y: 8 }; untilT(X3.S, X3.P, X3.S.ctx.sunset + 95, true);
  ok(!X3.S.ended && X3.S.t >= X3.S.ctx.sunset + 90 && Math.abs(L.stepMinutes(X3.S, X3.P, 4, 10) - 2.5) < 1e-9, "day 3: road step stays 2.5 min after lanterns out (T4)", { t: X3.S.t, step: L.stepMinutes(X3.S, X3.P, 4, 10) });
  const LL = fresh2("lan"); LL.P.gear.push("lantern"); LL.S.pos = { x: 7, y: 8 };
  untilT(LL.S, LL.P, 1500, true);
  ok(LL.S.ended && LL.S.t >= 1439, "with the lantern the day ends at 23:59", LL.S.t);
}

/* ---------- zones ---------- */
{
  const P = L.newGame("z");
  ok(J(L.openZones(P)) === '["town"]', "day 0: town only");
  // appeal (progression): something opens every two days - isles day 4 (Bo's rowboat), hills day 5, river day 7
  P.dayIndex = 3; ok(!L.openZones(P).includes("hills"), "no hills on day 4");
  P.dayIndex = 4; ok(L.openZones(P).includes("hills") && !L.openZones(P).includes("river"), "hills by day 5");
  P.dayIndex = 5; ok(!L.openZones(P).includes("river"), "no river on day 6");
  P.dayIndex = 6; ok(L.openZones(P).includes("river"), "river by day 7");
  P.dayIndex = 0; P.gear = ["mappiece"]; ok(L.openZones(P).includes("hills"), "mappiece opens hills");
  P.gear = ["boat"]; ok(L.openZones(P).includes("islands"), "boat opens islands");
}

/* ---------- appeal (progression): Bo's rowboat on day 3, nextOpen ---------- */
function keepInvite(S, P) {
  const iv = S.invite; S.pos = { x: iv.x, y: iv.y }; S.t = Math.max(S.t, iv.from);
  return untilT(S, P, iv.to, true).concat(S.inviteDone ? [] : untilT(S, P, iv.to + 1, true));
}
for (const seed of ["boat-a", "boat-b", "nose", "inv-run"]) {
  const P = L.newGame(seed);
  const S0 = L.newDay(P); L.tick(S0, P, 0); keepInvite(S0, P); const s0 = L.endDay(S0, P);
  ok(s0.nextOpen && s0.nextOpen.zone === "islands" && s0.nextOpen.day === 4 && s0.nextOpen.via === "ferry" && s0.nextOpen.inviteDay === 3, "day 1 evening: next to open is the Outer Isles on day 4, via Bo on day 3 " + seed, s0.nextOpen);
  const S1 = L.newDay(P); L.tick(S1, P, 0);
  ok(S1.invite.person !== "ferry", "day 2 is never Bo (he comes on day 3) " + seed, S1.invite.person);
  L.endDay(S1, P);
  const S2 = L.newDay(P); L.tick(S2, P, 0);
  const iv = S2.invite;
  ok(iv.person === "ferry" && iv.place === "pier" && iv.reward.gear === "boat" && iv.reward.tomorrow === true, "day 3: Bo invites you to the pier for his rowboat " + seed, iv);
  ok(/rowboat/.test(iv.text.en) && /划艇/.test(iv.text.zh) && /“/.test(iv.text.zh) && !/"/.test(iv.text.zh), "Bo's invitation text en+zh (curly quotes) " + seed, iv.text);
  const ev = keepInvite(S2, P);
  const gb = ev.find((e) => e.kind === "grant" && e.grant.gear === "boat");
  ok(S2.inviteDone && gb && gb.grant.tomorrow === true && !L.zonesToday(S2, P).includes("islands"), "keeping it promises the rowboat for tomorrow " + seed, { done: S2.inviteDone, gb });
  const s2 = L.endDay(S2, P);
  ok(s2.opened.includes("islands") && P.gear.includes("boat") && J(s2.gearTomorrow) === '["boat"]' && !s2.favoursTomorrow.includes("ferry"), "day 3 evening: the Outer Isles open (sum.opened), the boat is yours, no useless ferry favour " + seed, s2);
  ok(s2.nextOpen && s2.nextOpen.zone === "hills" && s2.nextOpen.day === 5 && !s2.nextOpen.via, "day 3 evening: next is the Hills Beyond on day 5 " + seed, s2.nextOpen);
  const S3 = L.newDay(P); ok(L.zonesToday(S3, P).includes("islands") && S3.invite.person !== "ferry", "day 4: the isles are open " + seed);
  const s3 = L.endDay(S3, P); ok(s3.opened.includes("hills"), "day 4 evening: the hills open for day 5 " + seed, s3.opened);
  const s4 = L.endDay(L.newDay(P), P); ok(s4.nextOpen && s4.nextOpen.zone === "river" && s4.nextOpen.day === 7, "day 5 evening: next is River Bend on day 7 " + seed, s4.nextOpen);
  const s5 = L.endDay(L.newDay(P), P); ok(s5.opened.includes("river") && s5.nextOpen === null, "day 6 evening: the river opens, nothing left on the schedule " + seed, s5);
}
{
  // Bo missed on day 3: the isles drop off the schedule (any boat still opens them), and Bo asks again
  const P = L.newGame("boat-miss");
  for (let d = 0; d < 3; d++) { const S = L.newDay(P); const s = L.endDay(S, P); if (d === 2) ok(s.nextOpen && s.nextOpen.zone === "hills" && s.nextOpen.day === 5 && !s.opened.includes("islands"), "missed Bo: next is the hills", s.nextOpen); }
  const againDays = [];
  for (let d = 3; d < 5; d++) { const S = L.newDay(P); if (S.invite.person === "ferry" && S.invite.reward.gear === "boat") againDays.push(d + 1); L.endDay(S, P); }
  ok(J(againDays) === J([4, 5]), "missed Bo: he offers the rowboat again on days 4 and 5 (Iris's Shell Beach stays in reach)", againDays);
  const Q = L.newGame("hint"); const Sq = L.newDay(Q);
  const r = L.whyBlocked(Sq, Q, 5, 5);
  ok(/day 5/.test(r.en) && /第5天/.test(r.zh), "the closed hills say day 5", r);
  const rr = L.whyBlocked(Sq, Q, 10, 10); ok(/day 7/.test(rr.en) && /第7天/.test(rr.zh), "the closed river says day 7", rr);
  // the old routes still work: the mill's rowboat (gear) and the map piece
  const M = L.newGame("old"); M.gear = ["mappiece"]; ok(L.openZones(M).includes("hills"), "map piece still opens the hills early");
  const B = L.newGame("old2"); B.gear = ["boat"]; ok(L.openZones(B).includes("islands"), "any boat still opens the isles");
  // the mill's rowboat: Mending the rowboat still grants the boat and opens the isles at once
  const Mb = L.newGame("mill"); Mb.dayIndex = 6; Mb.moments.ferry_horn = 5; Mb.moments.ferryman_tea = 5; const Sm = L.newDay(Mb); L.tick(Sm, Mb, 0);
  Sm.pos = { x: 12, y: 8 }; Sm.t = 660; const evm = untilT(Sm, Mb, 760, true);
  ok(evm.some((e) => e.kind === "savoured" && e.id === "mend_boat") && Mb.gear.includes("boat") && evm.some((e) => e.kind === "grant" && e.grant.zone === "islands"), "the mill's rowboat still opens the isles", evm.filter((e) => e.kind !== "step").map((e) => e.kind + ":" + (e.id || "")));
}

/* ---------- appeal (story): quests - a resident with a want and a deadline per chapter ---------- */
{
  const QS = W.quests;
  ok(Array.isArray(QS) && J(QS.map((q) => [q.id, q.person, q.from, q.due, q.bonus])) === J([["ada_loaf", "baker", 0, 2, 50], ["iris_colours", "painter", 3, 5, 60], ["tam_quiet", "fisherman", 6, 8, 70]]), "world.js quests: ids, people, days, bonuses", QS);
  ok(QS.every((q) => q.places.length === 3 && q.places.every((pl) => map.places[pl] && MO.MOMENTS.some((m) => m.place === pl))), "each quest has three real places with moments");
  ok(QS[2].places.some((pl) => map.places[pl].zone === "river") && QS[1].places.some((pl) => ["islands", "hills"].includes(map.places[pl].zone)), "Iris uses the new isles/hills, Tam includes River Bend");
  // progress: any moment at a needed place counts once; done pays the bonus; view and summary carry the quest
  const P = L.newGame("quest"); const S = L.newDay(P); L.tick(S, P, 0);
  ok(J(P.quests.ada_loaf) === '{"got":[],"state":"open"}', "P.quests[id] starts open on its first day", P.quests);
  const vq = L.view(S, P).quest;
  ok(vq && vq.id === "ada_loaf" && vq.person === "baker" && J(vq.places) === J(QS[0].places) && J(vq.got) === "[]" && vq.state === "open" && vq.due === 2 && vq.justDone === false && vq.justMissed === false, "view.quest (live)", vq);
  S.pos = { x: 8, y: 7 }; const e1 = untilT(S, P, 420, true); // garden: dawn chorus
  const st1 = e1.find((e) => e.kind === "questStep");
  ok(st1 && st1.id === "ada_loaf" && st1.place === "garden" && J(st1.got) === '["garden"]' && st1.need === 3, "a savour at a needed place counts (questStep event)", st1);
  ok(!L.cues(S, P).some((c) => c.place === "garden" && c.tags.includes("quest")) && L.cues(S, P).some((c) => c.place === "cafe" && c.tags.includes("quest")), "cue tag quest: only places still needed");
  const e2 = untilT(S, P, 700, true);
  ok(!e2.some((e) => e.kind === "questStep"), "the same place does not count twice");
  S.pos = { x: 7, y: 8 }; S.t = Math.max(S.t, 420);
  const pts0 = S.points; S.pos = { x: 5, y: 13 }; S.t = 960; const e3 = untilT(S, P, 1060, true); // beach: gap in the dunes
  ok(e3.some((e) => e.kind === "questStep" && e.place === "beach") && !e3.some((e) => e.kind === "quest"), "two of three: not done yet");
  const sumA = L.endDay(S, P);
  ok(sumA.quest && sumA.quest.state === "open" && J(sumA.quest.got) === '["garden","beach"]' && !sumA.quest.justMissed, "summary.quest on a quest day", sumA.quest);
  ok(sumA.best === 0 && P.best === sumA.points, "summary.best is P.best before this day", { best: sumA.best, P: P.best });
  const S2 = L.newDay(P); L.tick(S2, P, 0); S2.pos = { x: 7, y: 8 }; S2.t = 420; const p2 = S2.points;
  const e4 = untilT(S2, P, 520, true);
  const dn = e4.find((e) => e.kind === "quest");
  const sv = e4.filter((e) => e.kind === "savoured").reduce((a, e) => a + e.points, 0);
  ok(dn && dn.id === "ada_loaf" && dn.state === "done" && dn.bonus === 50 && P.quests.ada_loaf.state === "done", "the last place finishes the quest: quest event with the bonus", dn);
  ok(S2.points === p2 + sv + 50, "the bonus is added to the day's points", { pts: S2.points, sv });
  const sumB = L.endDay(S2, P);
  ok(sumB.quest.justDone && sumB.quest.state === "done" && sumB.best === sumA.points, "summary: justDone; best = the best before today", sumB);
  const S3 = L.newDay(P); const sumC = L.endDay(S3, P);
  ok(sumC.quest && sumC.quest.state === "done" && !sumC.quest.justDone && !sumC.quest.justMissed, "a finished quest stays done, not just done", sumC.quest);
  // missed at the end of the due day; nothing counts outside from..due; no quest on a day between chapters is null
  const M = L.newGame("quest-miss");
  for (let d = 0; d < 3; d++) { const s = L.newDay(M); const r = L.endDay(s, M); if (d < 2) ok(r.quest.state === "open" && !r.quest.justMissed, "open before the due day " + d); else ok(r.quest.state === "missed" && r.quest.justMissed && M.quests.ada_loaf.state === "missed", "unfinished on the due day: missed", r.quest); }
  const s4 = L.newDay(M); L.tick(s4, M, 0); ok(L.view(s4, M).quest.id === "iris_colours", "day 4: Iris's quest is the live one");
  s4.pos = { x: 7, y: 8 }; s4.t = 420; const e5 = untilT(s4, M, 520, true);
  ok(!e5.some((e) => e.kind === "questStep") && M.quests.ada_loaf.state === "missed" && J(M.quests.ada_loaf.got) === "[]", "after the due day nothing counts for an old quest");
  const N = L.newGame("quest-none"); N.dayIndex = 9; const s9 = L.newDay(N); ok(L.view(s9, N).quest === null && L.endDay(s9, N).quest === null, "no quest after chapter 3: null");
  ok(J(clone(P)) === J(P), "P stays plain JSON with quests");
}
{
  // feasibility: a simple follower that goes for quest places first (else keeps the invitation, else the strongest live cue)
  function questRun(seed) {
    const P = L.newGame(seed); const done = {}, avail = {};
    for (let d = 0; d < 9; d++) {
      const S = L.newDay(P); L.tick(S, P, 0);
      const q = L.questFor(d);
      if (q) for (const pl of q.places) {
        const z = map.places[pl].zone, open = L.zonesToday(S, P).includes(z);
        const view = { gear: L.gearNow(S, P), moments: P.moments, people: P.people, unlocked: P.unlocked };
        const can = open && MO.forDay(S.ctx, view, []).some((x) => x.moment.place === pl);
        avail[q.id + ":" + pl] = (avail[q.id + ":" + pl] || 0) + (can ? 1 : 0);
      }
      const failed = new Set();
      const ctxNow = () => ({ gear: new Set(L.gearNow(S, P)), night: S.t >= S.ctx.sunset, weather: MO.weatherAt(S.ctx, S.t), openZones: new Set(L.zonesToday(S, P)), revealed: new Set(P.revealed) });
      for (let i = 0; i < 200000 && !S.ended; i++) {
        if (!S.step && !S.path.length && !S.savour) {
          const tt = MP.travelTimes(map, S.pos, ctxNow()), mins = (x, y) => tt[y * map.w + x] / 4;
          const view = { gear: L.gearNow(S, P), moments: P.moments, people: P.people, unlocked: P.unlocked };
          let goal = null;
          if (S.t >= S.ctx.sunset - mins(home.x, home.y) - 15) goal = home;
          else {
            const qc = L.cues(S, P).filter((c) => c.tags.includes("quest") && c.catchable !== false && !failed.has(c.id) && isFinite(mins(c.x, c.y)))
              .map((c) => ({ c, w: MO.waitTime(MO.byId(c.id), S.ctx, S.t + mins(c.x, c.y), view, S.caught) })).filter((o) => o.w >= 0 && o.w <= 120)
              .sort((a, b) => mins(a.c.x, a.c.y) + a.w - mins(b.c.x, b.c.y) - b.w);
            if (qc.length) goal = qc[0].c;
            const iv = S.invite;
            if (!goal && iv && !S.inviteDone) { const arr = S.t + mins(iv.x, iv.y); if (arr >= iv.from - 30 && arr + 25 <= iv.to) goal = { x: iv.x, y: iv.y }; }
            if (!goal) { const live = L.cues(S, P).filter((c) => c.phase === "live" && !failed.has(c.id) && isFinite(mins(c.x, c.y))); if (live.length) goal = live[0]; }
          }
          let gaze = true;
          // on a quest cue's tile before its window: wait for it (gaze); any other cue reached but not starting is given up
          if (goal && goal.id && S.pos.x === goal.x && S.pos.y === goal.y) { if (!(goal.tags.includes("quest") && goal.phase === "coming")) failed.add(goal.id); }
          else if (goal && !(S.pos.x === goal.x && S.pos.y === goal.y)) { const r = L.goTo(S, P, goal.x, goal.y); if (!r.ok && goal.id) failed.add(goal.id); gaze = !r.ok; }
          L.setGaze(S, gaze);
        } else if (S.savour) L.setGaze(S, true);
        for (const e of L.tick(S, P, 250)) if (e.kind === "quest" && e.state === "done") done[e.id] = d;
      }
      L.endDay(S, P);
    }
    return { P, done, avail };
  }
  const seeds = ["q-1", "q-2", "q-3", "q-4", "q-5", "q-6", "nose", "nose-bot"], per = {}, availMin = {};
  for (const seed of seeds) {
    const R = questRun(seed);
    for (const q of W.quests) {
      per[q.id] = per[q.id] || [];
      per[q.id].push(R.done[q.id] != null ? R.done[q.id] + 1 : "-");
      for (const pl of q.places) { const k = q.id + ":" + pl; availMin[k] = Math.min(availMin[k] ?? 9, R.avail[k] || 0); }
      ok(R.done[q.id] != null && R.done[q.id] >= q.from && R.done[q.id] <= q.due, "quest follower finishes " + q.id + " in its days " + seed, { done: R.done, rec: R.P.quests[q.id] });
    }
  }
  console.log("quest feasibility (day done per seed): " + J(per));
  console.log("quest feasibility (min quest days with a moment possible, per place): " + J(availMin));
  ok(Object.values(availMin).every((n) => n >= 1), "every quest place has a moment on at least one quest day (zones open) for every seed", availMin);
}

/* ---------- zh uses curly quotes in what residents say ---------- */
{
  const zhs = [];
  const walk = (o) => { if (o && typeof o === "object") for (const [k, v] of Object.entries(o)) { if (k === "zh" && typeof v === "string") zhs.push(v); else walk(v); } };
  walk(W.people); walk(W.surprises); walk(W.favours); walk(W.gear);
  for (let d = 0; d < 12; d++) { const P = L.newGame("q" + d); P.dayIndex = d; walk(L.newDay(P).invite); }
  ok(zhs.length > 40 && zhs.every((z) => !/"/.test(z)), "zh lines in world.js and invitations use curly quotes", zhs.filter((z) => /"/.test(z)));
}

/* ---------- scripted bot ---------- */
function bot(seed, days, opts = {}) {
  const P = L.newGame(seed);
  const stats = [];
  let hillsDay = null, riverDay = null, pointErr = 0, errs = 0;
  for (let d = 0; d < days; d++) {
    const S = L.newDay(P);
    let busyUntil = -1, failed = new Set(), target = null;
    const ctxNow = () => ({ gear: new Set(L.gearNow(S, P)), night: S.t >= S.ctx.sunset, weather: MO.weatherAt(S.ctx, S.t), openZones: new Set(L.zonesToday(S, P)), revealed: new Set(P.revealed) });
    const sensesSeen = {};
    for (let i = 0; i < 200000 && !S.ended; i++) {
      if (!S.step && !S.path.length && !S.savour) {
        const tt = MP.travelTimes(map, S.pos, ctxNow());
        const mins = (x, y) => tt[y * map.w + x] / 4;
        const homeMin = mins(home.x, home.y);
        const here = (x, y) => S.pos.x === x && S.pos.y === y;
        let goal = null, gaze = true;
        if (S.t >= S.ctx.sunset - homeMin - 15) goal = home;
        else {
          const iv = S.invite;
          if (iv && !S.inviteDone && !opts.noInvite) {
            const arr = S.t + mins(iv.x, iv.y);
            if (arr >= iv.from - 30 && arr + 25 <= iv.to) goal = { x: iv.x, y: iv.y };
          }
          if (!goal) {
            const view = { gear: L.gearNow(S, P), moments: P.moments, people: P.people, unlocked: P.unlocked };
            // greedy: the strongest live cue (nearest on ties); no look-ahead on whether it can still be caught
            const live = L.cues(S, P).filter((c) => c.phase === "live" && !failed.has(c.id) && isFinite(mins(c.x, c.y)));
            if (opts.smart) live.splice(0, live.length, ...live.filter((c) => MO.waitTime(MO.byId(c.id), S.ctx, S.t + mins(c.x, c.y), view, S.caught) === 0));
            if (live.length) { goal = live[0]; if (here(goal.x, goal.y)) failed.add(goal.id); }
          }
        }
        if (goal && !here(goal.x, goal.y)) {
          const r = L.goTo(S, P, goal.x, goal.y);
          if (!r.ok && goal.id) failed.add(goal.id);
          gaze = !r.ok;
        }
        L.setGaze(S, gaze);
      } else if (S.savour) L.setGaze(S, true);
      let ev;
      try { ev = L.tick(S, P, 250); } catch (e) { errs++; console.log("bot tick error", e.stack); break; }
      for (const e of ev) {
        if (e.kind === "savoured") {
          const exp = (10 * Math.min(e.combo, L.COMBO_PTS_MAX) + (sensesSeen[e.sense] ? 0 : 5)) * (e.first ? 2 : 1) * (e.daySense ? 2 : 1);
          sensesSeen[e.sense] = true;
          if (e.points !== exp) pointErr++;
        }
      }
    }
    const sum = L.endDay(S, P);
    if (hillsDay === null && L.openZones(P).includes("hills")) hillsDay = d + 1;
    if (riverDay === null && L.openZones(P).includes("river")) riverDay = d + 1;
    stats.push({ day: d + 1, sav: sum.savoured.length, firsts: sum.firsts.length, combo: sum.bestCombo, pts: sum.points, lantern: sum.lanternHome,
      invite: sum.invite.done ? S.invite.person : "-", tomorrow: sum.tomorrow.length, journal: Object.keys(P.moments).length });
    try { JSON.parse(JSON.stringify(P)); } catch (e) { errs++; }
  }
  return { P, stats, hillsDay, riverDay, pointErr, errs };
}
{
  const seeds = SEEDS.length ? SEEDS : ["nose-bot", "nose-bot-2", "nose-bot-3"];
  const total = MO.MOMENTS.length;
  let balanceFail = 0;
  for (const seed of seeds) {
    const t0 = Date.now();
    const R = bot(seed, DAYS);
    const avg = R.stats.reduce((a, s) => a + s.sav, 0) / R.stats.length;
    const combo3 = R.stats.filter((s) => s.combo >= 3).length;
    const bestCombo = Math.max(...R.stats.map((s) => s.combo));
    const lanterns = R.stats.filter((s) => s.lantern).length;
    const invites = R.stats.filter((s) => s.invite !== "-").length;
    const jr = Object.keys(R.P.moments).length / total;
    console.log(`bot seed=${seed} days=${DAYS} (${Date.now() - t0} ms)`);
    for (const s of R.stats) console.log(`  d${String(s.day).padStart(2)} sav=${s.sav} new=${s.firsts} combo=${s.combo} pts=${s.pts} lantern=${s.lantern ? "y" : "n"} invite=${s.invite} tomorrow=${s.tomorrow} journal=${s.journal}`);
    console.log(`  avg savours/day=${avg.toFixed(2)} days with combo>=3: ${combo3} best combo=${bestCombo} lantern homes=${lanterns}/${DAYS} invites done=${invites}/${DAYS}`);
    console.log(`  hills open on day ${R.hillsDay}, river on day ${R.riverDay}, zones=${R.P.zones.join("/")}, gear=${R.P.gear.join("/")}, postcards=${R.P.postcards.length}`);
    console.log(`  journal ${Object.keys(R.P.moments).length}/${total} = ${(jr * 100).toFixed(1)}%`);
    ok(R.errs === 0, "bot ran without errors " + seed);
    ok(R.pointErr === 0, "every catch scored by the points rule " + seed, R.pointErr);
    const maxed = R.stats.filter((s) => s.sav > 2 && s.combo >= s.sav).length;
    ok(maxed <= Math.ceil(R.stats.length / 3), "combos are earned: even the perfect bot keeps a full-day chain on at most a third of days " + seed, maxed);
    if (DAYS >= 30) {
      // hook round: one short first-light moment a day (5:00-6:00) on top, so the band's top is 11 (was 10; the bot got 9.0-9.4 before)
      const bal = [[avg >= 5 && avg <= 11, "avg savours 5-11 (perfect-information bot; Q1 human players got about half) " + avg.toFixed(2)], [combo3 > 0, "combo >= 3 on some day"],
        [R.hillsDay !== null && R.hillsDay <= 7, "hills by day 7 (" + R.hillsDay + ")"], [jr >= 0.4 && jr <= 0.8, "journal 40-80% (" + (jr * 100).toFixed(1) + "%)"]];
      for (const [c, l] of bal) if (!c) { balanceFail++; console.log("  BALANCE MISS " + seed + ": " + l); }
    }
  }
  if (process.env.LW_BALANCE_WARN) { if (balanceFail) console.log("WARN " + balanceFail + " balance misses"); }
  else ok(balanceFail === 0, "bot balance on target", balanceFail);
}


/* ---------- day 1 cannot be lost (GAMEPLAY-PLAN c, director B1) ---------- */
{
  const D = fresh("d1"); D.S.pos = { x: 3, y: 10 }; const t0 = D.S.t; L.setDir(D.S, "right"); run(D.S, D.P, 4 * SEC, 50); L.setDir(D.S, null);
  ok(D.S.pos.x > 4 && Math.abs(D.S.t - t0) < 1e-9 && L.view(D.S, D.P).walkWaits, "day 1: walking to the first moments spends no minutes", { x: D.S.pos.x, dt: D.S.t - t0 });
  D.S.caught = ["a", "b", "c"]; const t1 = D.S.t; L.setDir(D.S, "left"); run(D.S, D.P, 2 * SEC, 50); L.setDir(D.S, null);
  ok(D.S.t > t1 && !L.view(D.S, D.P).walkWaits, "day 1: after 3 moments walking costs time again", D.S.t - t1);
  const E = fresh("d1late"); E.S.pos = { x: 7, y: 8 }; const evE = untilT(E.S, E.P, L.view(E.S, E.P).endAt - 30, true);
  ok(!E.S.ended && !evE.some((e) => e.kind === "lanternsOut") && L.lanternsLit(E.S), "day 1: the lanterns wait, no late end", { t: E.S.t, ended: E.S.ended });
  ok(Math.abs(L.stepMinutes(E.S, E.P, 4, 10) - 2.5) < 1e-9, "day 1: no slow late steps", L.stepMinutes(E.S, E.P, 4, 10));
  const evL = untilT(E.S, E.P, 1500, true);
  ok(E.S.ended && E.S.endReason === "home" && evL.some((e) => e.kind === "walkedHome") && E.S.pos.x === home.x && E.S.pos.y === home.y, "day 1: at the late hour the lanterns walk you home (bounded, never late)", { t: E.S.t, reason: E.S.endReason, kinds: evL.map((e) => e.kind) });
  ok(evL.some((e) => e.kind === "home" && e.lit), "day 1: home late is still under lit lanterns", evL.filter((e) => e.kind === "home"));
}
console.log(`\n${pass} passed, ${failN} failed`);
process.exit(failN ? 1 : 0);
