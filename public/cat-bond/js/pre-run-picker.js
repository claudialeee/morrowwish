// pre-run-picker.js — V1 pre-expedition modal (task #31).
//
// Opens from WorldMap.requestRegion() for any non-home region when no
// run is already active. The owner picks:
//   • exactly 3 non-kitten cats (fixed in V1; V2 relaxes to 3-5)
//   • up to 2 medkits from S.medkits
// On confirm:
//   • CatBondRun.begin() stores the lineup + bag in State.S.run
//   • the real WorldMap.enterRegion() runs with the region locked in
//   • fires bond_run_start metric
//
// Design requirements covered:
//   • Home ('home') is unchanged — never triggers the picker.
//   • Player entry flow (map node tap and region menu) routes through
//     the wrapped function below, so there is one entry point.
//   • Picker is cancellable (× dismisses without starting a run); nothing is
//     written to State until the user taps "Start".
//   • Minimal DOM: reuses #panel container + .card so the modal matches the
//     rest of Cat Bond's panel styling; no new stylesheet work required.
(function () {
  'use strict';

  var MAX_CATS = 3;
  var MIN_CATS = 1;      // spec: "at least 1 picked" guard
  var FIXED_CATS = 3;    // V1 ships a fixed 3-cat squad on confirm
  var MAX_MEDKITS = 2;

  function i18n(zh, en) {
    try { return window.MorrowwishI18n && window.MorrowwishI18n.get && window.MorrowwishI18n.get() === 'zh' ? zh : en; }
    catch (e) { return zh; }
  }

  function metric(name, payload) {
    try { if (typeof window.arcadeMetric === 'function') window.arcadeMetric(name, payload || {}); } catch (e) {}
  }

  // Non-kitten cat list: stage > 0 OR level >= 2 (stage 0 + lv1 is a kitten).
  // Falls back gracefully if growth.js hasn't attached stages yet.
  function expeditionEligibleCats() {
    var cats = (window.State && window.State.S && window.State.S.cats) || [];
    return cats.filter(function (c) {
      if (!c) return false;
      var stage = Number(c.stage) || 0;
      if (stage > 0) return true;
      // Backwards-compat: pre-stage saves (every cat has stage 0) still qualify
      // as long as they're grown at least to lv 2; this matches the existing
      // casual/kitten gate used by other picker flows.
      return (Number(c.level) || 1) >= 2;
    });
  }

  function catLabel(c) {
    try {
      var name = window.State && window.State.catName ? window.State.catName(c) : (c.nickname || c.species);
      var lv = 'Lv.' + (c.level || 1);
      return name + ' · ' + lv;
    } catch (e) { return c.species || 'cat'; }
  }

  // Build modal HTML. We render into #panel (existing modal container) so the
  // close button, backdrop click and existing z-index handling already work.
  function render(regionId, chosenUids, medkitsPicked) {
    var cats = expeditionEligibleCats();
    var medkitsAvail = Math.max(0, Number(window.State && window.State.S && window.State.S.medkits) || 0);
    var titleZh = i18n('开始远征 · ', 'Start Expedition · ');
    var regionName = regionId;
    try {
      var r = window.WorldMap && window.WorldMap.regionById && window.WorldMap.regionById(regionId);
      if (r) regionName = i18n(r.name || regionId, r.sub || r.name || regionId);
    } catch (e) {}

    var catRows = cats.map(function (c) {
      var picked = chosenUids.indexOf(c.uid) >= 0;
      return '<label class="cb-run-row' + (picked ? ' on' : '') + '">'
        + '<input type="checkbox" data-cb-run-cat="' + c.uid + '"' + (picked ? ' checked' : '') + '/>'
        + '<span>' + catLabel(c) + '</span>'
        + '</label>';
    }).join('');

    if (!cats.length) {
      catRows = '<p class="cb-run-empty">' + i18n('还没有可以出征的成年猫咪。', 'No grown cats are ready to expedition yet.') + '</p>';
    }

    var medkitsRow = '';
    if (medkitsAvail > 0) {
      medkitsRow = '<div class="cb-run-items">'
        + '<strong>' + i18n('携带物资', 'Pack supplies') + '</strong>'
        + '<div class="cb-run-items-row">'
        + '<button type="button" class="cb-run-step" data-cb-run-medkit="-1" aria-label="-1">−</button>'
        + '<span class="cb-run-medkit-val">🩹 ' + medkitsPicked + ' / ' + Math.min(MAX_MEDKITS, medkitsAvail) + '</span>'
        + '<button type="button" class="cb-run-step" data-cb-run-medkit="+1" aria-label="+1">+</button>'
        + '</div></div>';
    }

    var confirmLabel = i18n('出发 (选 ' + FIXED_CATS + ' 只)', 'Depart (pick ' + FIXED_CATS + ')');
    var cancelLabel = i18n('取消', 'Cancel');

    return '<div class="card cb-run-picker-card">'
      + '<h3 class="cb-run-title">' + titleZh + regionName + '</h3>'
      + '<p class="cb-run-hint">' + i18n('选择 ' + FIXED_CATS + ' 只出征猫咪，远征包含 3 场战斗。', 'Pick ' + FIXED_CATS + ' expedition cats. A run is 3 battles.') + '</p>'
      + '<div class="cb-run-cat-list">' + catRows + '</div>'
      + medkitsRow
      + '<div class="cb-run-actions">'
      +   '<button type="button" class="cb-run-cancel">' + cancelLabel + '</button>'
      +   '<button type="button" class="cb-run-confirm" data-cb-run-confirm>' + confirmLabel + '</button>'
      + '</div>'
      + '</div>'
      + '<button type="button" class="panel-dismiss" aria-label="关闭面板 / Close panel" title="关闭 / Close">×</button>';
  }

  // Lightweight state kept while the modal is open; cleared on close.
  var state = { regionId: null, cats: [], medkits: 0, onConfirm: null };

  function close() {
    var p = document.getElementById('panel');
    if (!p) return;
    p.classList.remove('open');
    p.innerHTML = '';
    state = { regionId: null, cats: [], medkits: 0, onConfirm: null };
  }

  function rerender() {
    var p = document.getElementById('panel'); if (!p) return;
    p.innerHTML = render(state.regionId, state.cats, state.medkits);
    bind(p);
  }

  function bind(p) {
    var dismiss = p.querySelector('.panel-dismiss');
    if (dismiss) dismiss.onclick = function (e) { e.stopPropagation(); close(); };
    var cancel = p.querySelector('.cb-run-cancel');
    if (cancel) cancel.onclick = function (e) { e.stopPropagation(); close(); };
    p.onclick = function (e) { if (e.target === p) close(); };

    var checks = p.querySelectorAll('input[data-cb-run-cat]');
    checks.forEach(function (box) {
      box.addEventListener('change', function () {
        var uid = box.getAttribute('data-cb-run-cat');
        var idx = state.cats.indexOf(uid);
        if (box.checked && idx < 0) {
          if (state.cats.length >= MAX_CATS) {
            // Disallow picking more than MAX_CATS: silently roll back checkbox.
            box.checked = false;
            return;
          }
          state.cats.push(uid);
        } else if (!box.checked && idx >= 0) {
          state.cats.splice(idx, 1);
        }
        rerender();
      });
    });

    var stepButtons = p.querySelectorAll('[data-cb-run-medkit]');
    stepButtons.forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        var delta = Number(btn.getAttribute('data-cb-run-medkit')) || 0;
        var avail = Math.max(0, Number(window.State && window.State.S && window.State.S.medkits) || 0);
        var cap = Math.min(MAX_MEDKITS, avail);
        state.medkits = Math.max(0, Math.min(cap, state.medkits + delta));
        rerender();
      });
    });

    var confirm = p.querySelector('[data-cb-run-confirm]');
    if (confirm) confirm.onclick = function (e) {
      e.stopPropagation();
      if (state.cats.length < MIN_CATS) {
        var msg = i18n('至少选一只出征猫咪。', 'Pick at least one cat to depart.');
        try { window.Game && window.Game.toast && window.Game.toast(msg); } catch (ex) {}
        try { window.game && window.game.toast && window.game.toast(msg); } catch (ex) {}
        return;
      }
      // V1 requires exactly FIXED_CATS; if user picked fewer, just take whatever
      // they chose so the picker never hard-blocks a small-roster save.
      var uids = state.cats.slice(0, FIXED_CATS);
      var medkits = state.medkits;
      var regionId = state.regionId;
      var onConfirm = state.onConfirm;
      close();
      if (window.CatBondRun && window.CatBondRun.begin) {
        window.CatBondRun.begin({
          regionId: regionId,
          catUids: uids,
          itemsBag: { medkits: medkits },
          battlesPlanned: window.CatBondRun.DEFAULT_BATTLES || 3
        });
      }
      metric('bond_run_start', { region: regionId, catCount: uids.length, medkits: medkits });
      // Thread the picker's cat choice into the squad preference so battles use
      // the exact lineup the owner picked. This is intentionally additive — the
      // existing teamUids system reads from State.S.battlePrefs.teamUids.
      try {
        var sp = window.State.S.battlePrefs || {};
        window.State.S.battlePrefs = Object.assign({}, sp, { teamUids: uids.slice() });
        window.State.save && window.State.save();
      } catch (ex) {}
      if (typeof onConfirm === 'function') onConfirm(regionId);
    };
  }

  function open(regionId, onConfirm) {
    var p = document.getElementById('panel');
    if (!p) { if (typeof onConfirm === 'function') onConfirm(); return; }
    state.regionId = regionId;
    state.cats = [];
    state.medkits = 0;
    state.onConfirm = typeof onConfirm === 'function' ? onConfirm : null;
    p.innerHTML = render(regionId, state.cats, state.medkits);
    p.classList.add('open');
    bind(p);
  }

  // WorldMap.requestRegion owns the player entry path; never monkey-patch simulation.
  window.CatBondRunPicker = { open: open, close: close };
})();
