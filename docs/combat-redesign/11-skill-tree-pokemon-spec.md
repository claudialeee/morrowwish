# #57 Skill-tree rebuild — Pokémon-feel spec (R1 phase plan)

## Goal
Land the owner's "6系终结技 + 吟唱打断 + 宝可梦机制" ask in deliberate phases rather than one mega-PR. This doc is the **plan**; code lands in 3-5 subsequent PRs.

## Phase breakdown

### P1 (foundation, ~0.5 day) — audit existing roster vs 6-element terminal moves
Each of the six elements already has at least one ult:
- 🔥 fire: `sunflare` (aoe 2.4, cd 0, ultCost 70)
- 💧 water: `tsunamiPaw` (aoe 2.2, cd 0, ultCost 65)
- 🌿 grass: `sunbloom` (aoe 2.2, cd 0, ultCost 70)
- ⚡ elec: `thunderYowl` 雷鸣啸 (aoe 2.3, cd 0, ultCost 70) ✅
- ✨ light: `moonfang` (aoe 2.6, cd 0, ultCost 70) + breed-locked `crescentFan`
- 🌑 dark: `voidMaw` 虚吞 (aoe 2.5, cd 0, ultCost 80, 'curse','rewind') ✅

**Correction (2026-11-29)**: initial doc claimed elec + dark ults were missing.
They were already shipped at skills.js:286 (thunderYowl) and :297 (voidMaw).
P2 is therefore already DONE — this doc's earlier "P2 = author elec + dark
ults" phase is retroactively a no-op. P3 (interrupt) and P4 (type-chart)
remain.

### P2 (content, ~1 day) — author elec + dark ults
- **elec**: 雷劫天牢 — a stationary magnetic-field × 3 that pulses for 1.5s, applying shock. Power 2.3, ultCost 65. Same arena-freeze cinematic layer as existing ults.
- **dark**: 虚蚀吞灭 — a cone of tendrils that sweeps 120°, applying expose + weaken, draining HP over 2s. Power 2.5, ultCost 70.
- Both land as new entries in `skills.js SKILLS[]` with `vfx`, `appliesTag`, authored `ultCost`.

### P3 (mechanic, ~1 day) — 吟唱打断 (cast interrupt)
`windup` already exists as a wind-up duration on heavy casts (meteor, vineMire, glareField). The Pokémon-feel upgrade: during windup the caster is **marked as interruptible**; a HEAVY hit (`hitTier === 'heavy'` or `'crit'`) during the window **cancels the cast and refunds no cd**. Owner's phrasing was "被攻击就被打断".

Code sites touched:
- `castOffensiveSkill` line 2906-2912 — stamp `f._castRoot` with a `_interruptible` flag.
- `hurtMe` / `resolveHit` → add handler: if target has `_castRoot && _interruptible && hitTier in ['heavy','crit','stagger']`, clear the pending cast and refund the slot cd to its full value.
- `pendingCasts` tick in battle.js:3504 — skip resume for interrupted casts.

### P4 (mechanic, ~1 day) — 宝可梦 (type-chart depth)
Current elemental matrix is 2× / 0.5× / 1×. Add a secondary dimension: **status applied BY type** (fire applies burn, water applies soak, grass applies bind, elec applies shock, light applies blind, dark applies expose) now also has a **type multiplier when hit AGAIN by a counter-type**: e.g. a soak-tagged target hit by elec takes **shock amplify ×1.25** (small, read-able). This is essentially already in `elemMult` × `appliesTag` but not surfaced as a readable Pokémon-style type chart.

Code sites touched:
- `Skills.elemMult` — extend to read target's current `status.tag` and apply a reaction multiplier.
- UI: add a mini type-chart panel to the skill editor (show "fire vs water × 0.5, fire vs grass × 2, soak + elec = ×1.25" etc).

### P5 (polish) — gates, i18n, playtest log, supervisor round
Standard checklist.

## Not landed this sprint
This doc is the plan only. Shipping P2-P4 is a full day+ each; tracked as separate follow-up tasks (to be opened by owner when they want each phase to start).

## Dependencies
- Depends on the committed-cast mobility contract (#75) — stable.
- Depends on the current skill-FX auto-register (2e40c6c9) — stable.
- Blocks: #63 four new control/channel skills (will land as part of P2's elec/dark ult + 2 side skills).
