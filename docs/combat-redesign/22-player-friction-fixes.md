# 22 — Player Friction Fixes (Cat Bond UX Audit)

Date: 2026-11-29
Scope: new-player journey through 8 screens (intro → home-yard → worldmap → pre-battle → in-battle → post-battle → cat-roster → shop). Source traces: `docs/combat-redesign/` journey + per-screen audits.

---

## 1. Top 5 friction points (frequency × impact)

Ranking: **frequency** = how often a new player hits this per session; **impact** = how badly it blocks progress or comprehension. Scores 1-5 each, product is the rank key.

| # | Screen | Friction | Freq | Impact | Score |
|---|---|---|---|---|---|
| 1 | intro + home-yard + worldmap + pre-battle | **Bilingual coverage leaks**: entire intro splash is Chinese-hardcoded, yard FABs/title zh-only, worldmap title+subtitle zh-only, shop error toasts zh-only. English-locale players read Chinese chrome from the first second. | 5 | 5 | 25 |
| 2 | pre-battle + in-battle + post-battle | **Decision overload on first fight**: 4th tap is a casual/hardcore prompt, pre-battle panel exposes team editor + skills + difficulty + matchup before the first tap, in-battle HUD shows 13 controls with no auto-tutorial, post-battle can render 7 CTAs simultaneously. | 5 | 4 | 20 |
| 3 | home-yard | **Unlabeled FAB cluster**: 🏗️🌿🪶🍖 have no `<small>` caption and the tour only teaches 🪶 + map. Players see 5 unexplained emoji columns right after picking a cat. | 5 | 4 | 20 |
| 4 | intro + post-battle + cat-roster | **Dead-end / destructive controls without undo**: intro reset (gold-weight ghost) is prominent to no-save users; post-battle `_chooseRunSquad` has no close button (must send all cats home to cancel); defeat panel has no retry; pre-battle difficulty persists before Start. | 3 | 5 | 15 |
| 5 | across all screens | **Mobile tap-target + hierarchy miss**: standard `.btn` ~36-38px, `.shop-qty-options>.btn` 40px, `backBounds()` 34px, `.tiny-btn` top-bar < 44px, FAB cluster at 47px gap 7px. All below Apple HIG 44px minimum, causing fat-finger mis-taps in 2-thumb play. | 5 | 3 | 15 |

---

## 2. Fix per item (file:line + 1-sentence fix)

1. **Bilingual leaks.**
   - `public/cat-bond/index.html:182-197` — wrap every intro string with `data-i18n` keys and register zh+en in `public/cat-bond/js/i18n.js`.
   - `public/cat-bond/index.html:56, 75-79` — register i18n keys for `🏡 庭院` and the four FAB tooltips.
   - `public/cat-bond/js/worldmap.js:1006, 1008` — wrap title + subtitle in the same `MorrowwishI18n?.get?.()==='zh' ? … : …` pattern already used on `:985/:1002`.
   - `public/cat-bond/js/ui.js:2478, 2483, 2487` — add en branches to the three shop toasts (`'未找到商品'`, `'资源不足…'`, silent-fail → explicit "You're short on coins").
   - `public/cat-bond/js/data.js:3-10` — add `nameEn` to `RARITY` + `speciesName` so cat-roster tiles (`ui.js:1636`) stop showing `普通/稀有/史诗/传说` to EN players.

2. **Decision overload on first fight.**
   - `public/cat-bond/js/ui.js:2759-2824` — when `State.S.catchCount===0` collapse team-edit/skills/difficulty `<details>` and show only the lv/rarity line + one gold `🤖 Start battle` (auto-mode preselected); expose the full panel via a "Customize" toggle.
   - `public/cat-bond/js/battle.js` + `public/cat-bond/index.html:115-120` — auto-open `#battle-help` on `!State.S.firstBattleSeen`, then set the flag.
   - `public/cat-bond/js/ui.js:3254-3265` — collapse the up-to-7-CTA post-battle row into one gold primary (Keep exploring / Back to yard) + a `<details>` "See new unlocks" drawer that houses `cr-ssr-skill/cr-newskill/cr-medal/cr-duo`.

3. **Unlabeled yard FABs.**
   - `public/cat-bond/index.html:76-79` — add `<small>` captions to `#fab-build/#fab-seek/#fab-play/#fab-feed` matching the `#fab-map` pattern and register zh+en strings in `js/i18n.js`.

4. **Dead-end / destructive controls.**
   - `public/cat-bond/index.html:197` — gate `#intro-reset` visibility behind `State.hasSave()` so no-save users see one CTA.
   - `public/cat-bond/js/ui.js:3317` — add `×` close + `?.btn.ghost` cancel to `_chooseRunSquad` so mid-selection backouts don't force "Send all home".
   - `public/cat-bond/js/ui.js:3125-3135` — add `battle-recovery-retry` gold button that calls team-prep or restart; add `battle-recovery-adjust` ghost button to swap starters.
   - `public/cat-bond/js/ui.js:2859` — snapshot `State.difficulty()` on open and restore on `bp-cancel` (`:2870`) so accidental taps in the difficulty `<details>` don't persist.
   - `public/cat-bond/js/battle.js` + `index.html:106` — wrap `#btn-flee` in a confirm toast using the yard's `startHideAndSeek` pattern.

5. **Mobile tap-targets + hierarchy.**
   - `public/cat-bond/css/style.css:191-195` — add `#panel .btn-row .btn{min-height:44px}`.
   - `public/cat-bond/css/style.css:2134` — bump `.shop-qty-options>.btn` to `min-height:44px`.
   - `public/cat-bond/js/worldmap.js:858` — raise `backBounds()` narrow-screen height to ≥44.
   - `public/cat-bond/css/style.css:468-469` — bump mobile FAB gap to ≥12px (currently 7px); consider 2-col grid for the 5-FAB cluster.
   - `public/cat-bond/css/style.css:626, 700, 801` — raise `.tiny-btn` help/auto/flee cluster to 44px tall (keep emoji size, grow padding).

---

## 3. Bilingual gaps found

**Zh-only (EN players see Chinese):**
- `public/cat-bond/index.html:182-197` — intro splash: studio tag, CTA, caption, body, 4 feature chips, guide line, reset button.
- `public/cat-bond/index.html:56` — scene title `🏡 庭院`.
- `public/cat-bond/index.html:75-79` — FAB `title=` attrs (`主动寻找野猫`, `逗猫`, `喂食`, `庭院建造`) and `.cb-home` link `← Morrow Wish 首页`.
- `public/cat-bond/index.html:113` — `#battle-hint` default `WASD 移动 · 鼠标瞄准 · 左键攻击 · 空格键闪避`.
- `public/cat-bond/index.html:118, 120` — `战斗怎么操作？` help title, `知道了，继续战斗` CTA.
- `public/cat-bond/index.html:148` — `当前猫咪的技能` skill-guide title.
- `public/cat-bond/index.html:154-155` — `mv-q` / `mv-e` buttons render literal `技能一 / 技能二` instead of actual skill name.
- `public/cat-bond/js/worldmap.js:1006, 1008` — map title + subtitle.
- `public/cat-bond/js/ui.js:2478, 2483` — shop error toasts; `:2487` silent fail with no EN message either.
- `public/cat-bond/js/data.js:3-10` + `js/ui.js:1636` — `RARITY.name` (`普通/稀有/史诗/传说`) read without locale check; same for `speciesName`.

**En-only:** none found in this audit pass.

**Already OK:** pre-battle (`ui.js:2774-2824`), post-battle (`ui.js:3173-3290`), in-battle `#hp-cap/#poise-cap/#skill-info-toggle` via i18n keys, worldmap region names + back button + `unlockHint()`.

---

## 4. Mobile-specific issues

- **Tap targets below 44px Apple HIG:**
  - `.btn` default ~36-38px (`css/style.css:191-195`).
  - `.shop-qty-options>.btn` 40px (`css:2134`).
  - `backBounds()` 34px on narrow screens (`worldmap.js:858`).
  - `.tiny-btn` help/auto/flee (`css:626, 700, 801`) ~10-11px font, tight padding.
  - Intro `.btn.ghost` reset ~36px (`index.html:197`).
  - `<details>` summary rows in pre-battle (`ui.js:2768, 2808`) default ~32px.
- **Fat-finger clusters:**
  - 5 yard FABs at 47×47 with 7px gap stacked vertically right-edge (`css:468-469`); `#fab-map` 59×59 at ≤520px (`css:1225`) sits adjacent to 🏗️ in thumb path.
  - In-battle move bar 6 buttons compete for ~360px width.
- **Scroll traps / off-fold CTAs:**
  - Pre-battle modal stacks team picker + skills + difficulty + warning + CTA — Start button risks below fold on short viewports; no sticky CTA.
  - Post-battle panel scrolls past viewport on SSR + unlocks + rewards; up to 7 CTAs wrap to 3-4 rows on 375px; no sticky primary.
- **Accessibility:**
  - `<meta viewport maximum-scale=1>` (`index.html:7`) blocks pinch-zoom for low-vision users reading dense zh text.
  - `#battle-hint` overlaps safe-area top (`css:626`).
  - `battle-top-label` span hides on narrow widths leaving unlabeled 🏳️ flee button next to 🤖/?.

---

## 5. Priority ship order

Ship P0 first (same session, blocks EN players), then P1 (same week, cuts first-fight churn), then P2 (polish).

**P0 — bilingual + first-tap sanity (2-4 hr):**
1. Intro splash i18n + hide reset when no save (`index.html:182-197`).
2. Shop error toasts EN + silent-fail message (`ui.js:2478, 2483, 2487`).
3. Worldmap title/subtitle EN (`worldmap.js:1006, 1008`).
4. Yard title `🏡 庭院` + FAB tooltips EN (`index.html:56, 75-79`).
5. RARITY.nameEn + speciesName locale read (`data.js:3-10`, `ui.js:1636`).

**P1 — first-fight friction (half-day):**
6. First-encounter minimal pre-battle mode (`ui.js:2759-2824`).
7. Auto-open battle-help on first fight (`battle.js` + `index.html:115-120`).
8. Post-battle CTA collapse into primary + `<details>` drawer (`ui.js:3254-3265`).
9. Yard FAB `<small>` captions + i18n (`index.html:76-79`, `js/i18n.js`).
10. In-battle move-bar labels from `skills.js` instead of `技能一/二` (`index.html:154-155`, `ui.js:2975` lookup).
11. In-battle hint + help i18n + flee confirm (`index.html:113, 118, 120, 148`, `#btn-flee` handler).

**P2 — dead-end + mobile polish (half-day):**
12. Pre-battle difficulty snapshot/rollback (`ui.js:2859, 2870`).
13. Post-battle run-squad close + defeat retry (`ui.js:3317, 3125-3135`).
14. Mobile tap-target bumps (`.btn` row 44px, `.shop-qty-options` 44px, backBounds, `.tiny-btn`, FAB gap).
15. Roster rarity-filter chips + `×N` / `🏅 S` / `✨` legend (`ui.js:1604-1658`).
16. Shop section headers via `data-shop-group` + per-item `<small>` captions.

**Out of scope for this doc:** `<meta viewport maximum-scale=1>` lift (separate a11y pass); starter picker "recommended" marker (needs design input).
