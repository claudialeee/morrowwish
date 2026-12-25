// VIP Tiny Town (Gone to the Sea / long-way) check, kept in the repo from the staging tool lw-story-test.mjs so it runs against the tree it sits in.
// Follow Your Nose (跟着鼻子走): story.js checks.
// Usage (repo root): node scripts/test-tiny-town-vip-story.mjs
// Loads the real map.js, moments.js, world.js, stroll.js and story.js from the worktree through vm.
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

// LW_GAME = a long-way folder to test (optional); by default this tree's own src/vip-games/tiny-town/long-way
const GAME = process.env.LW_GAME || path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "src", "vip-games", "tiny-town", "long-way");
if (!GAME || !fs.existsSync(path.join(GAME, "stroll.js"))) { console.error("set LW_GAME to a src/vip-games/tiny-town/long-way folder"); process.exit(2); }
console.log("GAME " + GAME);
const ctx = vm.createContext({ console });
for (const n of ["map", "moments", "world", "stroll", "story"]) {
  const f = path.join(GAME, n + ".js");
  vm.runInContext(fs.readFileSync(f, "utf8"), ctx, { filename: f });
}
const ST = ctx.LongWayStory, L = ctx.LongWayStroll, W = ctx.LongWayWorld;
let pass = 0, failN = 0;
function ok(cond, label, extra) {
  if (cond) pass++;
  else { failN++; console.log("FAIL " + label + (extra !== undefined ? " :: " + JSON.stringify(extra) : "")); }
}
const CJK = /[\u3400-\u9fff]/;
const key = (l) => l.en + "|" + l.zh;
const isLine = (l) => l && typeof l.en === "string" && typeof l.zh === "string" && l.en.trim() && l.zh.trim();

// 1. every line: en + zh, en has no CJK, zh is Chinese, short (one or two sentences), no placeholders left
const all = ST.all();
ok(all.length > 80, "plenty of lines", all.length);
for (const l of all) {
  ok(isLine(l), "line has en+zh", l);
  if (!isLine(l)) continue;
  ok(!CJK.test(l.en), "en has no CJK", l.en);
  ok(CJK.test(l.zh), "zh is Chinese", l.zh);
  ok(l.en.length <= 125, "en short", l.en.length + " " + l.en);
  ok(l.zh.length <= 60, "zh short", l.zh.length + " " + l.zh);
  const PH = /\{(p|d|c|items|left|leftOr|first|last|got|q|n|t|when|k|u|g|b|x)\}/g;
  ok(!/[{}]/.test(l.en.replace(PH, "")) && !/[{}]/.test(l.zh.replace(PH, "")), "only known placeholders", l);
  ok(!/"/.test(l.zh), "zh has no straight quotes", l.zh);
  ok(!/\b(should|must|failed|lazy|waste of)\b/i.test(l.en), "no guilt words", l.en);
}
// no duplicate lines in the pool
const seen = new Map();
for (const l of all) { const k = key(l); if (seen.has(k) && !/^(Ada|Mr\. Lu|Old Tam|Iris|Bo|Grandma Hale)$/.test(l.en)) ok(false, "duplicate line", l.en); seen.set(k, 1); }

// 2. synthetic outcomes, days 1-14 (and on to 40): every day gives lines, no line on consecutive days repeats
const PIDS = W.people.map((p) => p.id);
function sumFor(d, kind) {
  const s = { dayIndex: d, savoured: [], firsts: [], lanternHome: false, homeShort: false, late: false, postcard: null,
    met: [], invite: { done: false, grants: [], person: PIDS[d % PIDS.length] }, opened: [] };
  if (kind === "lots") { s.savoured = ["a", "b", "c", "d", "e"]; s.lanternHome = true; }
  if (kind === "lantern") { s.savoured = ["a", "b"]; s.lanternHome = true; }
  if (kind === "home") { s.savoured = []; }
  if (kind === "late") { s.savoured = ["a"]; s.late = true; }
  if (kind === "short") { s.savoured = ["a"]; s.homeShort = true; }
  if (kind === "met") { s.savoured = ["a", "b"]; s.met = [PIDS[(d * 5) % PIDS.length]]; }
  if (kind === "invite") { s.savoured = ["a", "b"]; s.invite.done = true; s.met = [s.invite.person]; }
  return s;
}
const KINDS = ["lots", "lantern", "home", "late", "short", "met", "invite"];
const expectOutcome = { lots: "lots", lantern: "lantern", home: "quiet", late: "late", short: "short", met: "day", invite: "day" };
for (const kind of KINDS) {
  let prevE = null, prevM = null;
  const P = { dayIndex: 0, journal: [] };
  for (let d = 0; d < 40; d++) {
    const s = sumFor(d, kind);
    ok(ST.outcome(s) === expectOutcome[kind], "outcome " + kind, ST.outcome(s));
    P.dayIndex = d;
    const m = ST.morning(P);
    ok(m && m.lines.length >= 1 && m.lines.length <= 5 && m.lines.every(isLine), "morning lines day " + (d + 1) + " " + kind, m);
    ok(m.chapter && isLine(m.chapter.name) && m.chapter.n >= 1, "morning chapter", m.chapter);
    P.journal.push({ day: d, caught: s.savoured.slice(), lanternHome: s.lanternHome, met: s.met.slice(), invite: s.invite.done ? s.invite.person : null });
    P.dayIndex = d + 1;
    const e = ST.evening(s, P);
    // as stroll.js endDay does: a day inside a want's window told its ask (P.quests[id].told)
    for (const q of ST.quests()) if (d >= q.from && d <= q.due) ((P.quests ||= {})[q.id] ||= { got: [], state: "open" }).told = true;
    ok(e && e.lines.length >= 2 && e.lines.length <= 4 && e.lines.every(isLine), "evening lines day " + (d + 1) + " " + kind, e);
    if (kind === "met" || kind === "invite") ok(e.lines.length >= 3, "a resident line when met " + kind + " day " + (d + 1));
    if (kind !== "met" && kind !== "invite") ok(e.lines.length === 3 && /maybe not|stayed away|drift by|came and went|answered for you/.test(e.lines[2].en), "skipped-invite line " + kind + " day " + (d + 1), e.lines[2] && e.lines[2].en);
    const ek = e.lines.map(key), mk = m.lines.map(key);
    ok(new Set(ek).size === ek.length, "evening lines distinct within a day", ek);
    if (prevE) ok(!ek.some((k) => prevE.includes(k)), "evening no repeat on consecutive days " + kind + " day " + (d + 1), ek.filter((k) => prevE.includes(k)));
    if (prevM) ok(!mk.some((k) => prevM.includes(k)), "morning no repeat on consecutive days " + kind + " day " + (d + 1), mk.filter((k) => prevM.includes(k)));
    prevE = ek; prevM = mk;
    ok(isLine(ST.title({ dayIndex: d })), "title line day " + (d + 1));
  }
}
// outcomes alternating across days never repeat a line either
{
  let prev = null; const P = { dayIndex: 0, journal: [] };
  for (let d = 0; d < 40; d++) {
    const s = sumFor(d, KINDS[(d * 3) % KINDS.length]);
    P.journal.push({ day: d, caught: s.savoured.slice(), lanternHome: s.lanternHome, met: s.met.slice(), invite: s.invite.done ? s.invite.person : null });
    P.dayIndex = d + 1;
    const ek = ST.evening(s, P).lines.map(key);
    if (prev) ok(!ek.some((k) => prev.includes(k)), "mixed outcomes no repeat day " + (d + 1));
    prev = ek;
  }
}
// first two weeks: each day has its own arc line (morning and evening)
{
  const mo = new Set(), ev = new Set();
  for (let d = 0; d < 14; d++) {
    mo.add(key(ST.morning({ dayIndex: d, journal: [] }).lines[0]));
    ev.add(key(ST.evening({ dayIndex: d, savoured: ["a", "b"], lanternHome: true }, { dayIndex: d + 1, journal: [] }).lines[0]));
  }
  ok(mo.size === 14, "14 distinct morning arc lines", mo.size);
  ok(ev.size === 14, "14 distinct evening arc lines", ev.size);
}
// chapters follow the zone schedule: day 1 No alarm, day 4 Outer Isles, day 5 Hills Beyond, day 7 River Bend, day 10 Days of your own
{
  const want = [[0, 1, /alarm/i], [2, 1, /alarm/i], [3, 2, /Outer Isles/], [4, 3, /Hills Beyond/], [5, 3, /Hills Beyond/],
    [6, 4, /River Bend/], [8, 4, /River Bend/], [9, 5, /Days of your own/], [30, 5, /Days of your own/]];
  for (const [d, n, re] of want) ok(ST.chapter(d).n === n && re.test(ST.chapter(d).name.en), "chapter " + n + " on day " + (d + 1), ST.chapter(d));
}
ok(/Outer Isles/.test(ST.morning({ dayIndex: 3, gear: ["boat"] }).lines[0].en) && /rowboat/.test(ST.morning({ dayIndex: 3, gear: ["boat"] }).lines[0].en), "day 4 morning with the boat names the Outer Isles");
ok(/Outer Isles/.test(ST.morning({ dayIndex: 3, zones: ["town", "islands"] }).lines[0].en), "day 4 morning with the isles zone open");
ok(!/rowboat is tied/.test(ST.morning({ dayIndex: 3 }).lines[0].en), "day 4 morning without the boat does not claim a boat");
ok(/Hills Beyond/.test(ST.morning({ dayIndex: 4 }).lines[0].en), "day 5 morning names the Hills Beyond");
ok(/River Bend/.test(ST.morning({ dayIndex: 6 }).lines[0].en), "day 7 morning names River Bend");
// no arc line names a zone before it opens
for (let d = 0; d < 14; d++) {
  const m = ST.morning({ dayIndex: d }).lines[0].en, e = ST.evening({ dayIndex: d, savoured: ["a", "b"], lanternHome: true }, { journal: [] }).lines[0].en;
  if (d < 4) ok(!/hills|tunnel/i.test(m + " " + e), "no hills before day 5 (day " + (d + 1) + ")", m + " / " + e);
  if (d < 6) ok(!/river|bridge/i.test(m + " " + e), "no river before day 7 (day " + (d + 1) + ")", m + " / " + e);
}
// a resident's story deepens: first, second, third shared day give three different lines
for (const pid of PIDS) {
  const P = { dayIndex: 0, journal: [] }, got = [];
  for (let i = 0; i < 3; i++) {
    P.journal.push({ day: i * 2, met: [pid], caught: ["a"] });
    got.push(key(ST.evening({ dayIndex: i * 2, savoured: ["a"], met: [pid], invite: {} }, P).lines.slice(-1)[0]));
  }
  ok(new Set(got).size === 3, "three backstory lines for " + pid);
}
// zone opened tonight is announced
ok(ST.evening({ dayIndex: 5, savoured: [], opened: ["hills"] }, { journal: [] }).lines.some((l) => /Hills Beyond/.test(l.en)), "hills opening announced");
ok(ST.evening({ dayIndex: 5, savoured: [], opened: ["river"] }, { journal: [] }).lines.some((l) => /River Bend/.test(l.en)), "river opening announced");
for (const z of ["isles", "islands"]) {
  const ev = ST.evening({ dayIndex: 2, savoured: [], opened: [z] }, { journal: [] }).lines;
  ok(ev.filter((l) => /Outer Isles/.test(l.en) && /外海小岛/.test(l.zh)).length === 1, "isles opening announced once (" + z + ")", ev);
}
ok(ST.evening({ dayIndex: 2, savoured: [], opened: ["isles", "islands"] }, { journal: [] }).lines.filter((l) => /Outer Isles/.test(l.en)).length === 1, "isles line not doubled");
// morning echo of yesterday
ok(ST.morning({ dayIndex: 4, journal: [{ day: 3, caught: [] }] }).lines.length === 2, "quiet yesterday echoed");
ok(ST.morning({ dayIndex: 4, journal: [{ day: 3, caught: ["a", "b"], lanternHome: true }] }).lines.length === 1, "plain yesterday not echoed");
// robust to junk
ok(ST.evening(null, null).lines.length >= 2 && ST.morning(null).lines.length >= 1 && ST.title(null) === null, "tolerates missing input");

// 4. quests: ask, progress, payoff and missed outcome, days 1-10 (hand-made sums and P.quests)
const GUILT = /\b(should|must|failed|lazy|waste of|disappoint|let (her|him|them) down|sorry you|too bad|your fault|blame)\b/i;
function checkLine(l, label) {
  ok(isLine(l), label + ": en+zh", l);
  if (!isLine(l)) return;
  ok(!CJK.test(l.en), label + ": en has no CJK", l.en);
  ok(CJK.test(l.zh), label + ": zh is Chinese", l.zh);
  ok(!/"/.test(l.zh), label + ": zh has no straight quotes", l.zh);
  ok(!/[{}]/.test(l.en + l.zh), label + ": no placeholder left", l);
  ok(!GUILT.test(l.en), label + ": no guilt words", l.en);
  ok(l.en.length <= 140, label + ": en length", l.en.length + " " + l.en);
  ok(l.zh.length <= 70, label + ": zh length", l.zh.length + " " + l.zh);
}
const QDEF = { ada_loaf: { person: "baker", from: 0, due: 2 }, iris_colours: { person: "painter", from: 3, due: 5 }, tam_quiet: { person: "fisherman", from: 6, due: 8 } };
// the engine's table (world.js) is the source; the story's fallback must match it
const ENGINE_Q = Object.fromEntries((W.quests || []).map((q) => [q.id, q]));
ok(Array.isArray(W.quests) && W.quests.length === 3, "world.js has the quest table", W.quests);
const qPlaces = (id) => ENGINE_Q[id].places.slice();
const PN = (id) => ctx.LongWayMap.create().places[id].name;
for (const q of ST.quests()) {
  const e = ENGINE_Q[q.id];
  ok(e && e.from === q.from && e.due === q.due && e.person === q.person && e.places.join() === q.places.join(), "story reads the engine quest " + q.id, [q, e]);
}
// plan: per quest, which day (dayIndex) each place is visited; Infinity = never
function runQuests(plan) {
  const P = { dayIndex: 0, journal: [], quests: {} }, days = [];
  for (let d = 0; d < 10; d++) {
    P.dayIndex = d;
    const m = ST.morning(P);
    const active = Object.keys(QDEF).find((id) => d >= QDEF[id].from && d <= QDEF[id].due);
    let quest = null;
    if (active) {
      const pl = qPlaces(active), q = P.quests[active] || (P.quests[active] = { got: [], state: "open" });
      if (q.state === "open") {
        pl.forEach((p, i) => { if (plan[active][i] === d && !q.got.includes(p)) q.got.push(p); });
        let justDone = false, justMissed = false;
        if (q.got.length === pl.length) { q.state = "done"; justDone = true; }
        else if (d === QDEF[active].due) { q.state = "missed"; justMissed = true; }
        quest = { id: active, person: QDEF[active].person, places: pl.slice(), got: q.got.slice(), state: q.state, due: QDEF[active].due, justDone, justMissed };
      } else quest = { id: active, person: QDEF[active].person, places: pl.slice(), got: q.got.slice(), state: q.state, due: QDEF[active].due, justDone: false, justMissed: false };
    }
    const s = { dayIndex: d, savoured: ["a", "b"], lanternHome: true, met: [], invite: {}, opened: d === 2 ? ["isles"] : d === 3 ? ["hills"] : d === 5 ? ["river"] : [], quest };
    P.journal.push({ day: d, caught: ["a", "b"], lanternHome: true, met: [] });
    P.dayIndex = d + 1;
    const e = ST.evening(s, P);
    if (active) P.quests[active].told = true; // stroll.js endDay: today's card told the want
    days.push({ m, e, quest });
  }
  return days;
}
const txt = (ls) => ls.map((l) => l.en).join(" | ");
const ztxt = (ls) => ls.map((l) => l.zh).join(" | ");
// a: Ada done on the festival day, Iris done early (day 5), Tam missed with one of three
{
  const R = runQuests({ ada_loaf: [0, 1, 2], iris_colours: [3, 4, 4], tam_quiet: [6, Infinity, Infinity] });
  R.forEach((r, d) => { r.m.lines.forEach((l) => checkLine(l, "quest morning day " + (d + 1))); r.e.lines.forEach((l) => checkLine(l, "quest evening day " + (d + 1))); });
  R.forEach((r, d) => { ok(r.m.lines.length <= 5 && r.e.lines.length <= 5, "at most 5 lines day " + (d + 1), [r.m.lines.length, r.e.lines.length]); });
  const m = (d) => txt(R[d].m.lines), e = (d) => txt(R[d].e.lines), mz = (d) => ztxt(R[d].m.lines), ez = (d) => ztxt(R[d].e.lines);
  const A = qPlaces("ada_loaf"), I = qPlaces("iris_colours"), Tq = qPlaces("tam_quiet");
  // the day-1 ask moved to the first evening (the first morning card stays short)
  ok(!/festival/.test(m(0)), "day 1 morning: no ask (it is on the evening card)", m(0));
  ok(/festival is on day 3/.test(e(0)) && /"I need a pot of cream from the Café and a shell from the Beach, if you pass that way\."$/.test(e(0)), "day 1 evening: Ada asks, ends on what she still needs", e(0));
  ok(/第 3 天/.test(ez(0)) && /帮我带上咖啡馆的一罐奶油和沙滩上的一枚贝壳吧。”$/.test(ez(0)), "day 1 evening zh ask", ez(0));
  ok(!/something from/.test(m(0) + m(3) + m(6)), "every engine place has a real item", [m(0), m(3), m(6)]);
  ok(e(1).includes("Two of three for Ada’s loaf. The " + PN(A[2]).en + " is left. Tomorrow is the day."), "day 2 evening progress", e(1));
  ok(/Festival day\. Ada is still hoping for a shell/.test(m(2)), "day 3 morning: still hoping for the shell", m(2));
  ok(/Ada has everything now: lavender, a pot of cream and a shell/.test(e(2)) && /cut the festival loaf/.test(e(2)), "day 3 evening: done + the festival", e(2));
  ok(/Outer Isles/.test(e(2)), "day 3 evening: Bo's boat opens the isles (chapter 1 ends)", e(2));
  ok(/smells of the festival loaf/.test(m(3)) && !/plain loaf/.test(m(3)), "day 4 morning echoes the loaf", m(3));
  ok(/Six years of the same hill/.test(m(3)) && /By day 6/.test(m(3)) && /shell pink from the Shell Beach, apple red from the Orchard and grass green from the Meadow Bench/.test(m(3)), "day 4 morning: Iris asks", m(3));
  ok(/第 6 天结束前/.test(mz(3)), "day 4 zh deadline reads 'before day 6 ends'", mz(3));
  ok(/One of three for Iris’s painting/.test(e(3)), "day 4 evening: Iris progress", e(3));
  ok(/Iris has her colours: shell pink, apple red and grass green/.test(e(4)) && !/finished the new painting/.test(e(4)), "day 5 evening: Iris done early, no painting yet", e(4));
  ok(/Iris has her three colours/.test(m(5)), "day 6 morning: Iris at the easel", m(5));
  ok(/finished the new painting/.test(e(5)) && !/of three for/.test(e(5)), "day 6 evening: the painting is finished", e(5));
  ok(/hangs in the caf/.test(m(6)) && /evening train on day 9/.test(m(6)) && m(6).includes("the " + PN(Tq[0]).en + ", the " + PN(Tq[1]).en + " and the " + PN(Tq[2]).en), "day 7 morning: Iris echo + Tam asks", m(6));
  ok(e(6).includes("One of three for Tam’s quiet places. Still to find: the " + PN(Tq[1]).en + " and the " + PN(Tq[2]).en + ". 2 days to go."), "day 7 evening: Tam progress", e(6));
  ok(/老谭的安静地方：三处里有了一处/.test(ez(6)) && /艾芮的画：三种里有了一种/.test(ez(3)), "zh progress counts places and colours with their own unit", [ez(6), ez(3)]);
  ok(/Tomorrow is the day/.test(e(7)) && /明天就到日子了/.test(ez(7)), "day 8 evening: tomorrow", e(7));
  ok(m(8).includes("still hoping to show her the " + PN(Tq[1]).en + " and the " + PN(Tq[2]).en), "day 9 morning: Tam still hoping", m(8));
  ok(e(8).includes("Tam showed his daughter the " + PN(Tq[0]).en + ", but not the " + PN(Tq[1]).en + " or the " + PN(Tq[2]).en + ".") && /back on her phone/.test(e(8)) && /拿起了手机/.test(ez(8)), "day 9 evening: Tam missed with one of three, the partial outcome", e(8));
  ok(/postcard from Tam/.test(m(9)), "day 10 morning: Tam missed echo", m(9));
  ok(!/Ada|Iris|Tam/.test(e(9)), "day 10 evening: no quest line", e(9));
  for (let d = 1; d < 10; d++) {
    const a = R[d - 1].e.lines.map(key), b = R[d].e.lines.map(key), am = R[d - 1].m.lines.map(key), bm = R[d].m.lines.map(key);
    ok(!b.some((k) => a.includes(k)) && !bm.some((k) => am.includes(k)), "quest flow: no line repeats on consecutive days " + (d + 1));
  }
}
// b: everything missed (nothing found)
{
  const R = runQuests({ ada_loaf: [Infinity, Infinity, Infinity], iris_colours: [Infinity, Infinity, Infinity], tam_quiet: [Infinity, Infinity, Infinity] });
  R.forEach((r, d) => { r.m.lines.forEach((l) => checkLine(l, "missed morning day " + (d + 1))); r.e.lines.forEach((l) => checkLine(l, "missed evening day " + (d + 1))); });
  const m = (d) => txt(R[d].m.lines), e = (d) => txt(R[d].e.lines);
  ok(/I need lavender from the Garden, a pot of cream from the Caf\u00e9 and a shell from the Beach/.test(e(0)) && !/Nothing yet/.test(e(0)), "day 1 evening: the ask, not a progress line", e(0));
  ok(/still hoping for lavender, a pot of cream and a shell/.test(m(2)), "festival morning: all three still hoped for", m(2));
  ok(/Ada baked a plain loaf\. It was still good/.test(e(2)) && /普通面包/.test(ztxt(R[2].e.lines)) && !/cut the festival loaf/.test(e(2)), "day 3 evening: plain loaf", e(2));
  ok(/plain loaf/.test(m(3)) && !/smells of the festival loaf/.test(m(3)), "day 4 morning: plain-loaf echo", m(3));
  ok(/little grey/.test(e(5)) && /empty canvas/.test(m(6)), "Iris missed + echo", [e(5), m(6)]);
  ok(/nowhere new to show/.test(e(8)) && /postcard/.test(m(9)), "Tam missed + echo (nothing found)", [e(8), m(9)]);
  ok(/Ada baked a plain loaf\. It was still good/.test(e(2)) && !/still missing/.test(e(2)), "nothing found: the plain-loaf line, not the partial one", e(2));
}
// c: the engine's live quest shape is read straight (state done before the due day, no justDone): no payoff repeats
{
  const e = ST.evening({ dayIndex: 1, savoured: [], quest: { id: "ada_loaf", person: "baker", places: ["garden", "orchard", "beach"], got: ["garden", "orchard", "beach"], state: "done", due: 2, justDone: false } }, { journal: [] });
  ok(!/Ada/.test(txt(e.lines)), "done earlier, not the due day: no quest line", txt(e.lines));
  ok(ST.evening({ dayIndex: 1, savoured: [], quest: { id: "nope" } }, { journal: [] }).lines.length >= 2, "unknown quest ignored");
}

// d: supervisor cases - finishing early, unresolved past due, the 5-line cap, no boat on day 4, W.quests as a map
{
  const R = runQuests({ ada_loaf: [0, 0, 0], iris_colours: [3, 3, 3], tam_quiet: [6, 6, 6] });
  const m = (d) => txt(R[d].m.lines);
  ok(/Ada has everything now/.test(txt(R[0].e.lines)), "Ada done on day 1", txt(R[0].e.lines));
  ok(/tin marked FESTIVAL/.test(m(1)) && /铁盒/.test(ztxt(R[1].m.lines)), "day 2 morning after an early finish is not silent", m(1));
  ok(/rising under a cloth/.test(m(2)) && /cut the festival loaf/.test(txt(R[2].e.lines)), "festival still happens on day 3", [m(2), txt(R[2].e.lines)]);
  ok(/little jars/.test(m(4)) && /propped it by his kettle/.test(m(7)), "waiting lines for Iris and Tam", [m(4), m(7)]);
  // review: Tam's festival-morning line and his sundown line name the same place
  const tLast = PN(qPlaces("tam_quiet")[2]);
  ok(m(8).includes("walked out to the " + tLast.en + " twice") && txt(R[8].e.lines).includes("Tam took his daughter to the " + tLast.en), "Tam's due-day morning and sundown agree on the place", [m(8), txt(R[8].e.lines)]);
  ok(ztxt(R[8].m.lines).includes("去" + tLast.zh + "看了两趟") && ztxt(R[8].e.lines).includes("去了" + tLast.zh), "zh: Tam's lines agree on the place", [ztxt(R[8].m.lines), ztxt(R[8].e.lines)]);
  ok(!/pier/.test(m(8)), "Tam's morning does not name a different place", m(8));
  R.forEach((r, d) => { r.m.lines.forEach((l) => checkLine(l, "early morning day " + (d + 1))); });
}
{
  // the engine left the quest open on the due evening: read as missed, and the next morning echoes the plain loaf
  const e = ST.evening({ dayIndex: 2, savoured: [], quest: { id: "ada_loaf", places: qPlaces("ada_loaf"), got: ["garden"], state: "open", due: 2 } }, { journal: [] });
  ok(/plain loaf/.test(txt(e.lines)), "open on the due evening reads as missed", txt(e.lines));
  const m = ST.morning({ dayIndex: 3, quests: { ada_loaf: { got: ["garden"], state: "open", told: true } } });
  ok(/plain loaf/.test(txt(m.lines)), "open past due next morning reads as missed", txt(m.lines));
}
{
  // review: no echo for a want whose ask was never shown (an old save, or a day-1 evening card that was never seen)
  const m1 = txt(ST.morning({ dayIndex: 1, quests: {} }).lines), m1b = txt(ST.morning({ dayIndex: 1 }).lines);
  ok(/festival is on day 3/.test(m1) && /She needs lavender from the Garden/.test(m1) && m1 === m1b, "untold day-1 want: day 2 morning tells the ask", m1);
  const m2 = ST.morning({ dayIndex: 2, quests: { ada_loaf: { got: ["garden"], state: "open" } } }), t2 = txt(m2.lines);
  ok(/festival is on day 3/.test(t2) && !/Ada is still hoping/.test(t2), "untold want on its day: the ask, not the festival-day echo", t2);
  ok(m2.lines.every((l) => /\S/.test(l.zh) && !/ \u201c| \u201d/.test(l.zh)), "untold ask zh", ztxt(m2.lines));
  ok(/Ada is still hoping for a pot of cream and a shell/.test(txt(ST.morning({ dayIndex: 2, quests: { ada_loaf: { got: ["garden"], state: "open", told: true } } }).lines)), "told want on its day: the festival-day echo", "");
  const m3 = txt(ST.morning({ dayIndex: 3, gear: [], quests: { ada_loaf: { got: [], state: "missed" } } }).lines);
  ok(!/plain loaf|festival/i.test(m3), "untold want past its day: no echo and no late ask", m3);
  ok(/smells of the festival loaf/.test(txt(ST.morning({ dayIndex: 3, gear: [], quests: { ada_loaf: { got: qPlaces("ada_loaf"), state: "done" } } }).lines)), "a finished want had its done evening: its echo stays", "");
  const m4 = txt(ST.morning({ dayIndex: 4, quests: {} }).lines);
  ok(!/Six years of the same hill/.test(m4), "a want that starts after day 1 was asked on its own morning (no repeat)", m4);
}
{
  // two openings, a kept invitation and a payoff on the due day: still at most 5 lines, the quest lines kept
  const e = ST.evening({ dayIndex: 5, savoured: ["a", "b"], lanternHome: true, opened: ["river", "islands"], met: ["ferry"], invite: { done: true, person: "ferry" },
    quest: { id: "iris_colours", places: qPlaces("iris_colours"), got: qPlaces("iris_colours"), state: "done", due: 5, justDone: true } }, { journal: [{ day: 5, met: ["ferry"], invite: "ferry" }] });
  ok(e.lines.length <= 5 && /Iris has her colours/.test(txt(e.lines)) && /finished the new painting/.test(txt(e.lines)), "evening cap of 5 keeps the quest payoff", txt(e.lines));
}
{
  // day 4 without the boat: the arc line says Bo's rowboat is still on offer (Bo asks again)
  const m = ST.morning({ dayIndex: 3, gear: [], zones: ["town"], quests: { ada_loaf: { got: [], state: "missed" } } });
  ok(/he will ask you again/.test(m.lines[0].en) && /回头还会再叫你/.test(m.lines[0].zh) && !/whenever/.test(m.lines[0].en), "no boat on day 4: Bo will ask again (no promise the player can take it)", m.lines[0]);
}
{
  // LongWayWorld.quests as a map with dayIndex ranges and place objects
  const c2 = vm.createContext({ console });
  for (const n of ["map", "story"]) vm.runInContext(fs.readFileSync(path.join(GAME, n + ".js"), "utf8"), c2);
  c2.LongWayWorld = { quests: { ada_loaf: { person: "baker", dayIndex: [0, 2], places: [{ id: "garden" }, { id: "cafe" }, { id: "beach" }] } } };
  const q = c2.LongWayStory.quests();
  ok(q.length === 1 && q[0].from === 0 && q[0].due === 2 && q[0].places.join() === "garden,cafe,beach", "quest map form read", q);
  ok(/lavender from the Garden/.test(c2.LongWayStory.evening({ dayIndex: 0, quest: { id: "ada_loaf", got: [], state: "open" } }).lines.map((l) => l.en).join(" ")), "map form ask");
  // story alone (no map, no world): fallback names, never raw ids
  const c3 = vm.createContext({ console });
  vm.runInContext(fs.readFileSync(path.join(GAME, "story.js"), "utf8"), c3);
  const all3 = c3.LongWayStory.morning({ dayIndex: 6 }).lines.map((l) => l.en + " " + l.zh).join(" ");
  ok(/the Pier, the Old Bridge and the Heron Pool/.test(all3) && !/oldbridge|heronpool/.test(all3), "story alone uses its own place names", all3);
  ok(c3.LongWayStory.quests().map((x) => x.places.join()).join("|") === W.quests.map((x) => x.places.join()).join("|"), "fallback table matches world.js");
}

{
  // partial progress on the due evening: the missed line says what was found and what was not
  const mk = (id, got) => ST.evening({ dayIndex: ENGINE_Q[id].due, savoured: [], quest: { id, places: qPlaces(id), got, state: "missed", due: ENGINE_Q[id].due, justMissed: true } }, { journal: [] });
  const a = mk("ada_loaf", ["garden", "cafe"]), i = mk("iris_colours", ["orchard"]), t = mk("tam_quiet", ["pier", "oldbridge"]);
  ok(/Ada was still missing a shell at sundown, so she baked a plain loaf/.test(txt(a.lines)) && /日落前还差一枚贝壳/.test(ztxt(a.lines)), "Ada partial miss", txt(a.lines));
  ok(/without shell pink and grass green, half the picture stayed grey/.test(txt(i.lines)), "Iris partial miss", txt(i.lines));
  ok(txt(t.lines).includes("Tam showed his daughter the Pier and the Old Bridge, but not the Heron Pool.") && ztxt(t.lines).includes("老谭带女儿去了栈桥和老石桥，没去成鹭鸶潭。"), "Tam partial miss", [txt(t.lines), ztxt(t.lines)]);
  for (const e of [a, i, t]) e.lines.forEach((l) => checkLine(l, "partial miss"));
}

// 5. UI helpers: questLine, goal, residentProgress
{
  const QL = (q) => ST.questLine(q);
  const a = QL({ id: "ada_loaf", person: "baker", places: ["garden", "cafe", "beach"], got: ["garden"], state: "open", due: 2 });
  ok(a && a.en === "Ada\u2019s festival loaf: Garden \u2713 \u00b7 Caf\u00e9 \u00b7 Beach \u00b7 by day 3", "questLine en", a && a.en);
  ok(a && a.zh === "阿朵的节日面包：社区花园 \u2713 \u00b7 咖啡馆 \u00b7 沙滩 \u00b7 最晚第 3 天", "questLine zh", a && a.zh);
  const b = QL({ id: "iris_colours", got: ["shell_beach"], state: "done", due: 5 });
  ok(b && /^Iris\u2019s three colours: Shell Beach \u2713 \u00b7 Orchard \u2713 \u00b7 Meadow Bench \u2713 \u00b7 all found \u2713$/.test(b.en) && /全齐了/.test(b.zh), "questLine done ticks every place (places from the definition)", b);
  const c = QL({ id: "tam_quiet", places: ["pier", "oldbridge", "heronpool"], got: ["pier"], state: "missed", due: 8 });
  ok(c && /day 9 came first$/.test(c.en) && /第 9 天先到了$/.test(c.zh), "questLine missed", c);
  ok(QL(null) === null && QL({ id: "nope" }) === null, "questLine tolerates junk");
  for (const l of [a, b, c]) checkLine(l, "questLine");

  const g1 = ST.goal({ dayIndex: 2, points: 360, best: 280, journal: { got: 6, total: 106 }, nextOpen: { zone: "isles", day: 4 } }, { dayIndex: 3 });
  ok(g1.en === "Moments found 6 / 106 \u00b7 a new record \u2605 360 \u00b7 tomorrow: the Outer Isles open", "goal en (new best, opens tomorrow)", g1.en);
  ok(g1.zh === "已找到小时刻 6 / 106 \u00b7 新纪录 \u2605 360 \u00b7 明天：外海小岛开放", "goal zh", g1.zh);
  const g2 = ST.goal({ dayIndex: 1, points: 200, best: 360, journal: { got: 6, total: 106 }, nextOpen: { zone: "isles", day: 4 } }, { dayIndex: 2 });
  ok(g2.en === "Moments found 6 / 106 \u00b7 best day \u2605 360 \u00b7 day 4: the Outer Isles open", "goal en (best kept, day 4)", g2.en);
  ok(g2.zh === "已找到小时刻 6 / 106 \u00b7 单日最高 \u2605 360 \u00b7 第 4 天：外海小岛开放", "goal zh (day 4)", g2.zh);
  // the engine's isles entry carries Bo's offer: name the offer and its day, not an opening that may not happen
  const gv1 = ST.goal({ dayIndex: 0, points: 120, best: 0, journal: { got: 3, total: 106 }, nextOpen: { zone: "islands", day: 4, via: "ferry", inviteDay: 3 } }, {});
  ok(/day 3: Bo\u2019s rowboat: the Outer Isles the morning after$/.test(gv1.en) && /第 3 天：阿波的划艇：第二天一早去外海小岛$/.test(gv1.zh), "goal names Bo's day-3 offer", gv1);
  // 905b6a11c (one word per concept): the goal line names the day as "Day 1" / "第 1 天", like every other day label
  ok(/Day 1 \u2605 120 \(your record\)/.test(gv1.en) && /第 1 天 \u2605 120（你的纪录）/.test(gv1.zh), "goal day 1: today's score is the record", gv1);
  {
    // an accepted invitation that was missed is told even when another resident was met
    const ev = ST.evening({ dayIndex: 4, savoured: [], met: ["baker"], invite: { person: "ferry", done: false, answer: "yes" } }, { journal: [] });
    ok(ev.lines.some((l) => /Bo/.test(l.en) && /(meant to meet|said you would come|on your way to)/.test(l.en)), "missed yes-invite shows with a met resident", ev.lines.map((l) => l.en));
  }
  const gv2 = ST.goal({ dayIndex: 1, points: 120, best: 200, journal: { got: 3, total: 106 }, nextOpen: { zone: "islands", day: 4, via: "ferry", inviteDay: 3 } }, {});
  ok(/tomorrow: Bo\u2019s rowboat: the Outer Isles the morning after$/.test(gv2.en) && /明天：阿波的划艇/.test(gv2.zh), "goal: Bo's offer is tomorrow", gv2);
  const g3 = ST.goal({ dayIndex: 4, points: 100, best: 0, journal: { got: 20, total: 106 }, nextOpen: { zone: "river", day: 7 } }, {});
  ok(/a new record \u2605 100 \u00b7 day 7: River Bend opens$/.test(g3.en) && /第 7 天：河湾开放$/.test(g3.zh), "goal river, first best", g3);
  const g4 = ST.goal({ dayIndex: 6, points: 0, best: 300, journal: { got: 30, total: 106 }, nextOpen: null }, {});
  ok(/day 10: Chapter 5, Days of your own$/.test(g4.en) && /第 10 天：第 5 章 \u00b7 自己的日子$/.test(g4.zh), "goal falls back to the next chapter", g4);
  const g5 = ST.goal({ dayIndex: 8, points: 0, best: 300, journal: { got: 30, total: 106 } }, {});
  ok(/tomorrow: Chapter 5, Days of your own$/.test(g5.en), "goal: next chapter tomorrow", g5.en);
  const g6 = ST.goal({ dayIndex: 20, points: 50, best: 300, journal: { got: 30, total: 106 } }, {});
  ok(g6.en === "Moments found 30 / 106 \u00b7 best day \u2605 300", "goal after the last chapter", g6.en);
  ok(ST.goal(null, null).en === "day 4: Chapter 2, The Outer Isles" && typeof ST.goal({}, {}).zh === "string", "goal tolerates junk (only the next chapter)", ST.goal(null, null));
  ok(ST.goal({ dayIndex: 2, nextOpen: { zone: "islands", day: 4 } }).en === "tomorrow: the Outer Isles open", "goal accepts the map's zone id", ST.goal({ dayIndex: 2, nextOpen: { zone: "islands", day: 4 } }).en);
  for (const g of [g1, g2, g3, g4, g5, g6]) { ok(!CJK.test(g.en) && CJK.test(g.zh) && !/"/.test(g.zh) && !/[{}]/.test(g.en + g.zh), "goal clean", g); }

  const P = { journal: [
    { day: 0, met: ["baker"], invite: null }, { day: 1, met: ["postman", "baker"], invite: "baker" }, { day: 2, met: ["baker", "ferry"] },
    { day: 3, met: ["baker"] }, { day: 4, met: [] }, { day: 5, met: ["ferry"], invite: "ferry" } ] };
  const rp = ST.residentProgress(P), by = Object.fromEntries(rp.map((r) => [r.id, r]));
  ok(rp.length === PIDS.length && rp.every((r) => isLine(r.name) && r.total === 3), "residentProgress lists every resident with en+zh names", rp);
  ok(by.baker.told === 3 && by.ferry.told === 1 && by.postman.told === 0, "residentProgress counts the evenings that told a line (capped at 3)", rp);
  ok(by.baker.name.en === "Ada" && by.baker.name.zh === "阿朵", "resident name", by.baker.name);
  ok(ST.residentProgress(null).every((r) => r.told === 0), "residentProgress tolerates junk");
  // the evening shows exactly the line residentProgress counts
  {
    const P2 = { journal: [] }, shown = [];
    for (let d = 0; d < 4; d++) {
      const met = d === 1 ? ["postman", "baker"] : ["baker"];
      P2.journal.push({ day: d, met, invite: null });
      const e = ST.evening({ dayIndex: d, savoured: ["a"], met, invite: {} }, P2);
      shown.push(e.lines[e.lines.length - 1].en);
    }
    const r = Object.fromEntries(ST.residentProgress(P2).map((x) => [x.id, x.told]));
    ok(r.baker === 3 && r.postman === 1, "told counts match the evenings", r);
    ok(/Ada used to run/.test(shown[0]) && /Mr\. Lu carried/.test(shown[1]) && /nineteen days/.test(shown[2]) && /Nobody pays me/.test(shown[3]), "Ada's lines come in order even when another resident took an evening", shown);
  }
  // quests(): the definitions the story uses
  const qs = ST.quests();
  ok(qs.length === 3 && qs[0].id === "ada_loaf" && qs[0].from === 0 && qs[0].due === 2 && qs[1].from === 3 && qs[1].due === 5 && qs[2].from === 6 && qs[2].due === 8, "quest definitions", qs);
  ok(qs[0].places.join() === "garden,cafe,beach", "Ada's places", qs[0].places);
}

// 3. real engine: 14 days staying home (gaze until the day ends), story reads the real summaries
{
  const P = L.newGame("story-test");
  let prev = null;
  for (let d = 0; d < 14; d++) {
    const m = ST.morning(P);
    ok(m.lines.every(isLine), "engine morning day " + (d + 1));
    const S = L.newDay(P);
    L.setGaze(S, true);
    for (let i = 0; i < 20000 && !S.ended && S.t < 1440; i++) L.tick(S, P, 1000);
    const sum = L.endDay(S, P);
    const e = ST.evening(sum, P);
    ok(e.lines.length >= 2 && e.lines.every(isLine), "engine evening day " + (d + 1), e);
    const ek = e.lines.map(key);
    if (prev) ok(!ek.some((k) => prev.includes(k)), "engine no repeat day " + (d + 1));
    prev = ek;
    if (sum.opened && sum.opened.length) ok(e.lines.some((l) => /Hills|River|Isles/i.test(l.en)), "engine opening line day " + (d + 1), sum.opened);
  }
}

console.log((failN ? "FAILED" : "OK") + " lw-story-test: " + pass + " passed, " + failN + " failed");
process.exit(failN ? 1 : 0);
