// Cat Bond — RLHF replay recorder (owner preference pipeline, 2026-11-29).
//
// Zero game-logic edits: monkey-patches CaptureBattle.prototype.update + finish
// via `window.Battle.CaptureBattle` to snapshot per-cat/enemy state every ~10
// frames, serialize at battle end, and stash to localStorage (newest 20).
//
// Owner workflow: play fights normally → open replay-compare.html → pair two
// replays A/B → click the better one → pref lands in `mw-rlhf-prefs` →
// scripts/rsi/preference-model.mjs trains Bradley-Terry → RSI consumes head.
//
// Fails SILENTLY on any error — never blocks a live fight. Load AFTER battle.js
// so CaptureBattle.prototype exists (see index.html script order).
(function () {
  'use strict';
  const FRAME_STRIDE = 10;                 // snapshot every N update ticks (~6/s at 60fps)
  const INDEX_KEY = 'mw-replay-index';
  const MAX_REPLAYS = 20;
  const NS = 'MorrowwishReplay';

  function readIndex() {
    try { return JSON.parse(localStorage.getItem(INDEX_KEY) || '[]') || []; }
    catch (_) { return []; }
  }
  function writeIndex(arr) {
    try { localStorage.setItem(INDEX_KEY, JSON.stringify(arr)); } catch (_) {}
  }
  function prune() {
    const idx = readIndex();
    if (idx.length <= MAX_REPLAYS) return;
    // Drop oldest; sort by stamp ascending, trim from the front.
    idx.sort((a, b) => (a.stamp || 0) - (b.stamp || 0));
    while (idx.length > MAX_REPLAYS) {
      const dead = idx.shift();
      try { localStorage.removeItem(dead.key); } catch (_) {}
    }
    writeIndex(idx);
  }

  function snapTeam(b) {
    const out = [];
    const team = b.team || [];
    for (const f of team) {
      if (!f) continue;
      out.push({
        id: (f.cat && (f.cat.uid || f.cat.id)) || null,
        x: +(f.x || 0).toFixed(1),
        y: +(f.y || 0).toFixed(1),
        hp: Math.max(0, Math.round(f.hp || 0)),
        max: Math.max(1, Math.round(f.maxhp || 0)),
        alive: !!f.alive,
        elem: (f.element || (f.cat && f.cat.element)) || null,
        cdQ: +((f.cd && f.cd.q) || 0).toFixed(2),
        cdE: +((f.cd && f.cd.e) || 0).toFixed(2),
      });
    }
    return out;
  }

  function snapEnemies(b) {
    const out = [];
    for (const e of (b.enemies || [])) {
      if (!e) continue;
      out.push({
        id: e.id || e.uid || null,
        sp: (e.species && (e.species.key || e.species.id)) || null,
        x: +(e.x || 0).toFixed(1),
        y: +(e.y || 0).toFixed(1),
        hp: Math.max(0, Math.round(e.hp || 0)),
        max: Math.max(1, Math.round(e.maxhp || 0)),
        alive: !!e.alive,
        elem: e.element || null,
      });
    }
    return out;
  }

  function teamMeta(b) {
    return (b.team || []).map(f => ({
      cat_id: (f.cat && (f.cat.uid || f.cat.id)) || null,
      species: (f.cat && (f.cat.species || f.cat.breedKey)) || null,
    }));
  }
  function enemyMeta(b) {
    return (b.enemies || []).map(e => ({
      species: (e.species && (e.species.key || e.species.id)) || null,
    }));
  }

  function install() {
    const Battle = window.Battle || (typeof CaptureBattle !== 'undefined' ? { CaptureBattle } : null);
    const Klass = (Battle && Battle.CaptureBattle) || (typeof window.CaptureBattle === 'function' ? window.CaptureBattle : null);
    if (!Klass || !Klass.prototype) return false;
    if (Klass.prototype._mwReplayPatched) return true;
    Klass.prototype._mwReplayPatched = true;

    const origUpdate = Klass.prototype.update;
    Klass.prototype.update = function (dt) {
      try {
        if (!this._mwReplay) {
          this._mwReplay = {
            stamp: Date.now(),
            team: teamMeta(this),
            enemies: enemyMeta(this),
            frames: [],
            events: [],
            frameCounter: 0,
          };
        }
      } catch (_) {}
      const r = origUpdate.apply(this, arguments);
      try {
        const rp = this._mwReplay;
        if (rp && !this.done) {
          rp.frameCounter = (rp.frameCounter | 0) + 1;
          if ((rp.frameCounter % FRAME_STRIDE) === 0 && rp.frames.length < 1200) {
            rp.frames.push({
              t: +(this.t || 0).toFixed(2),
              team: snapTeam(this),
              enemies: snapEnemies(this),
            });
          }
        }
      } catch (_) {}
      return r;
    };

    const origFinish = Klass.prototype.finish;
    Klass.prototype.finish = function (win) {
      const r = origFinish.apply(this, arguments);
      try {
        const rp = this._mwReplay;
        if (rp && rp.frames.length) {
          // Final snapshot so the end-state is always captured regardless of stride.
          rp.frames.push({
            t: +(this.t || 0).toFixed(2),
            team: snapTeam(this),
            enemies: snapEnemies(this),
          });
          const blob = {
            stamp: rp.stamp,
            result: this.result || (win ? 'win' : 'loss'),
            team: rp.team,
            enemies: rp.enemies,
            frames: rp.frames,
            events: rp.events,
            duration: +(this.t || 0).toFixed(2),
          };
          window[NS] && window[NS].save && window[NS].save(blob);
        }
      } catch (_) {}
      return r;
    };
    return true;
  }

  window[NS] = {
    save(blob) {
      try {
        const key = 'mw-replay-' + blob.stamp + '-' + Math.random().toString(36).slice(2, 7);
        localStorage.setItem(key, JSON.stringify(blob));
        const idx = readIndex();
        idx.push({
          key,
          stamp: blob.stamp,
          result: blob.result,
          duration: blob.duration,
          team: (blob.team || []).map(t => t.species).filter(Boolean),
          enemies: (blob.enemies || []).map(e => e.species).filter(Boolean),
          frames: blob.frames.length,
        });
        writeIndex(idx);
        prune();
        return key;
      } catch (_) { return null; }
    },
    list() { return readIndex(); },
    load(key) {
      try { return JSON.parse(localStorage.getItem(key) || 'null'); }
      catch (_) { return null; }
    },
    FRAME_STRIDE,
  };

  // Install when CaptureBattle is on the window. battle.js runs before this
  // script (see index.html), so a direct call usually succeeds; the retry
  // handles edge cases (deferred eval, worker-shadowed globals).
  if (!install()) {
    let tries = 0;
    const iv = setInterval(() => {
      if (install() || ++tries > 20) clearInterval(iv);
    }, 250);
  }
})();
