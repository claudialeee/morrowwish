# 23 — UX Ship Batch (Memo #22 residual UX)

Date: 2026-11-29 (owner-mandated stand-up: ship A + B + C from memo #22 UX residual list).

Worktree: `.claude/worktrees/wf_45bcac9f-d63-2`.

Scope: three concrete UX items that came out of the combat-redesign review; all three ship, nothing deferred in this batch. One-shot batch, no commit per owner instruction.

---

## A — Battle-loss recovery: retry / adjust-and-retry buttons

**Shipped.** The "wild cat got away" recovery panel now offers three actions instead of a single OK:

- `#battle-recovery-retry` — gold CTA, `Retry battle` / `再战一次`, rerolls the same wild encounter with the same team by re-calling `openBattleModePrompt(lastTeam, lastWildSp)`. Only rendered when `canRetry = !!lastWildSp`.
- `#battle-recovery-adjust` — ghost CTA, `Swap starter` / `换首发`, reopens the prompt and `requestAnimationFrame`s open on the team-details fold (`#battle-team-details` with `open=true` + `scrollIntoView({block:'center',behavior:'smooth'})`) so the player lands directly on the roster swap UI.
- `#battle-recovery-ok` — `Continue exploring` / `继续探索` when on the map, otherwise `Back to yard` / `回庭院`. Demoted from gold to ghost when `exploring||!canRetry` is false (i.e. when retry is the better default).

Refs:
- `public/cat-bond/js/ui.js:3130` — `openBattleRecoveryResult(recovery,battle)` entrypoint, snapshots `lastTeam`/`lastWildSp` off `battle`.
- `public/cat-bond/js/ui.js:3138-3143` — button rendering.
- `public/cat-bond/js/ui.js:3145-3161` — retry + adjust wiring.

Both buttons are gated on `canRetry` so recovery panels that come from paths without a replayable wild (e.g. post-capture success) don't render stale controls.

---

## B — 44px tap-target floor (4 selectors)

**Shipped.** Four tap-surfaces widened to meet the WCAG 2.5.5-ish 44×44 floor:

| Selector | File:line | Before → After |
|---|---|---|
| `#panel .btn-row .btn` | `public/cat-bond/css/style.css:201` | (none) → `min-height:44px` |
| `#panel .shop-qty-options>.btn` | `public/cat-bond/css/style.css:2135` | `min-height:40px` → `44px`, min-width 58px retained |
| map `backBounds()` narrow | `public/cat-bond/js/worldmap.js:858` | `w:76,h:34` → `w:88,h:44` on W≤360 |
| `#yard-actions` gap | `public/cat-bond/css/style.css:469` | `gap:7px` → `gap:12px` (desktop/large); narrow mobile still 7px at `style.css:611` for density |

Rationale per item:
- `.btn-row .btn` is the generic action-row inside every panel (prebattle Start/Cancel, shop confirm, etc.) — previously could render at ~36px on dense panels.
- Shop quantity options get hit on mobile during tight shopping loops; 40→44 removes the thumb-slip.
- `backBounds()` is the invisible top-left in-scene "back to yard" tap zone on the worldmap; 34px tall was below the floor on narrow phones. The `narrow=game.W<=360` branch now returns 88×44.
- `#yard-actions` FAB column: gap 7 → 12px reduces mis-taps between adjacent round FABs at desktop sizes; narrow-mobile media query (`style.css:611`) keeps the denser 7px to not overflow the safe area.

No zh-leak: no new strings; purely layout.

---

## C — Difficulty rollback on prebattle cancel

**Shipped.** `openBattleModePrompt` snapshots `State.difficulty()` into a local `_diffSnapshot` immediately before rendering the difficulty radio, and `#bp-cancel` restores it before `closeAll()`.

Why it mattered: the difficulty radios commit on tap (`State.setDifficulty(button.dataset.diff)` fires on each click so a subsequent Start will use the chosen value without a separate confirm). Without the snapshot, a player who tapped Hardcore in the prebattle dialog "just to see" and then tapped Cancel would silently persist Hardcore into the next encounter. Snapshot+restore closes that leak.

Refs:
- `public/cat-bond/js/ui.js:2857` — `const _diffSnapshot=State.difficulty();`
- `public/cat-bond/js/ui.js:2860-2871` — radio commits on tap (unchanged).
- `public/cat-bond/js/ui.js:2872-2876` — `#bp-cancel` handler: `State.setDifficulty(_diffSnapshot); this.closeAll();`.

---

## Verification

All four combat gate scripts + source gate pass green (exit 0):

- `npm run check` — PASS
- `node scripts/check-cat-bond-combat-matrix.mjs` — 48 cells + negative controls PASS
- `node scripts/check-cat-bond-ai.mjs` — kite/close/support bands + 10s auto-battle PASS
- `node scripts/check-cat-bond-skill-cast-snapshot.mjs` — arcanePulse 3-cast moving-target drift PASS

## Deferred

None in this batch. Memo #22 residual UX list is cleared with this ship.
