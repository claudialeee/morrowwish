// run-state.js — V1 roguelike expedition "run" lifecycle.
//
// Tasks #31 + #32: a run is a bounded, player-chosen expedition into one map
// region: pick 3 cats + up to 2 medkits, play `battlesPlanned` battles, then
// forced-return to the courtyard. The run is persisted inside State.S.run so a
// browser refresh mid-run keeps the same locked lineup; V1 does NOT support
// resume-run after close (the spec explicitly defers that to V2) — the run just
// sits as "in progress" and the next region tap resumes it as expected.
//
// Scope separation (per spec §2):
//   • State.S.run    — expedition-wide persistence (uids, bag, battlesDone)
//   • battle.this    — per-encounter state in game.js (untouched)
//   • State.S.run === null  <=> not currently on a run
//
// Public surface, all on window.CatBondRun:
//   active()                     -> boolean
//   get()                        -> State.S.run | null
//   begin({regionId,catUids,itemsBag,battlesPlanned})
//   recordBattle({win, team})    -> {done, planned, outcome}
//   end(outcome)                 -> refunds bag → S.medkits; clears S.run
//   isWipe()                     -> every picked cat is at ~0 hp fraction
//   HEAL_FRACTION = 0.25         -> attrition-heal of LOST hp per battle
//
// This file never touches DOM and never calls arcadeMetric directly — the
// caller (game.js hook at endBattle, pre-run-picker on begin) fires metrics so
// the module stays test-friendly.
(function () {
  'use strict';

  var HEAL_FRACTION = 0.25;
  var DEFAULT_BATTLES = 3;

  function S() { return window.State && window.State.S; }

  function active() {
    var s = S(); return !!(s && s.run && s.run.catUids && s.run.catUids.length);
  }
  function get() { var s = S(); return (s && s.run) || null; }

  function begin(opts) {
    var s = S(); if (!s) return null;
    var regionId = String(opts && opts.regionId || 'home');
    var catUids = Array.isArray(opts && opts.catUids) ? opts.catUids.slice(0, 3) : [];
    var medkits = Math.max(0, Math.min(2, Number(opts && opts.itemsBag && opts.itemsBag.medkits) || 0));
    var planned = Math.max(1, Number(opts && opts.battlesPlanned) || DEFAULT_BATTLES);
    // Reserve the medkits from the global pool for the duration of the run so
    // they can't double-spend at the yard and in the picker. end() refunds any
    // that weren't consumed.
    var available = Math.max(0, Number(s.medkits) || 0);
    var reserved = Math.min(medkits, available);
    s.medkits = available - reserved;
    s.run = {
      id: Date.now(),
      regionId: regionId,
      catUids: catUids,
      itemsBag: { medkits: reserved },
      battlesPlanned: planned,
      battlesDone: 0,
      startedAt: Date.now(),
      resultLog: []
    };
    try { window.State.save(); } catch (e) {}
    return s.run;
  }

  // Called from game.js endBattle hook once the battle result is final.
  // Returns a small summary the caller uses to decide whether to auto-end.
  function recordBattle(info) {
    var run = get(); if (!run) return null;
    var win = !!(info && info.win);
    var hpAfter = Array.isArray(info && info.hpAfter) ? info.hpAfter.slice() : [];
    run.battlesDone = (run.battlesDone || 0) + 1;
    run.resultLog.push({ win: win, hpAfter: hpAfter });
    try { window.State.save(); } catch (e) {}
    var wipe = isWipe();
    var complete = run.battlesDone >= run.battlesPlanned;
    return {
      done: run.battlesDone,
      planned: run.battlesPlanned,
      wipe: wipe,
      complete: complete,
      shouldEnd: wipe || complete
    };
  }

  // Compute whether every picked cat is at ~0 hp fraction. Uses live hp from
  // State.catHpFraction, so it is accurate whether the player is casual or
  // hardcore. Casual hp always returns 1 → wipe only fires in hardcore.
  function isWipe() {
    var run = get(); if (!run) return false;
    var s = S(); if (!s) return false;
    var cats = (s.cats || []).filter(function (c) { return run.catUids.indexOf(c.uid) >= 0; });
    if (!cats.length) return true;
    for (var i = 0; i < cats.length; i++) {
      var hp = window.State.catHpFraction ? window.State.catHpFraction(cats[i]) : 1;
      if (hp > 0.15) return false; // hp is floored at 0.15 in state.js
    }
    // All floored → treat as wipe.
    return true;
  }

  function end(outcome) {
    var s = S(); if (!s || !s.run) return null;
    var run = s.run;
    var reserved = Math.max(0, Number(run.itemsBag && run.itemsBag.medkits) || 0);
    // Return UNCONSUMED medkits to the global pool. V1 has no mid-battle medkit
    // spend path from the run bag (battle.js still spends from S.medkits), so
    // all reserved kits refund. Keeping this as "refund remaining" so V2 can
    // thread spending through run.itemsBag.medkits without changing this API.
    s.medkits = (Number(s.medkits) || 0) + reserved;
    var summary = {
      outcome: String(outcome || 'complete'),
      battlesDone: run.battlesDone || 0,
      battlesPlanned: run.battlesPlanned || DEFAULT_BATTLES,
      medkitsLeft: reserved,
      regionId: run.regionId
    };
    s.run = null;
    try { window.State.save(); } catch (e) {}
    return summary;
  }

  window.CatBondRun = {
    HEAL_FRACTION: HEAL_FRACTION,
    DEFAULT_BATTLES: DEFAULT_BATTLES,
    active: active,
    get: get,
    begin: begin,
    recordBattle: recordBattle,
    isWipe: isWipe,
    end: end
  };
})();
