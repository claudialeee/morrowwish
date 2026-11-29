# R1 Task B — mobility design (#75)

## Problem framing
Current state: movement verbs are `basic-walk`, `dash` (space, 0.3s), `pounce` / `leap` / `dash` skills (gap-closers), `dodge` (space, i-frame flash). Owner feedback over V3→V4 iterations: gap-closers should feel **committed** (you land where you aimed, not a vague drift), dodges should feel **gritty** (not a free panic button), and movement during a cast should feel **rooted** (you commit to a cast, not twitch out of it).

## Design pillars
1. **Commit-to-cast (后遗症)** — a non-basic close-range cast leaves the caster on a 1.0s `_castSlow` (50% movespeed) window. See `battle.js:2919` and the `_lastCloseCastT` gate added in e748dd62. Ranged skills stay mobile (band-fitness NEG-C2).
2. **Gap-closer commitment** — a dash/pounce/leap always resolves to its `_dashReach` target with the shared `advanceLunge` animation; no teleport, no mid-animation cancel. Verified by INV-2 (gap-closers commit).
3. **Dodge as resource** — dodge is on a `dodgeCd` with explicit i-frame window (0.3s inv); auto-dodge chance per `autoDodgeChance(f)` scales with HP and frontliner gate.
4. **Movement-lock during windup** — `_castRoot` for a windup skill; `_beamRoot` for a channel. Owner's V3 feedback: "release the lock the instant it ends, no sticky freeze". Guarded by INV-4.

## Open knobs for R2
- `_castSlow` 1.0s hardcoded — surface as per-skill?
- Dodge i-frame length 0.3s — tune per role (tank 0.25, assassin 0.45)?
- `chaseMul` for frontliner pursuit — one-size or per-build?

## Non-goals
- No teleport verbs, no blink-cancels. The committed-movement feel is a core gameplay pillar.
- No changes to the existing `_lastCloseCastT` gate landed in e748dd62 — that's the ship.

## Dependencies
- Depends on: #39 within-fight escalation (already landed), #38 poise/stagger (already landed).
- Blocks: #57 技能树大 spec needs stable mobility contract before adding new mobility-tagged skills.
