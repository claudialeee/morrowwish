# Frame-data feature audit — 2026-11-29

Owner: Fighting Game subagent's recommendation — expose frame-data state to AI so `kitRangeBand` (or its successor) can reason about neutral/windup/recovery like a fighting game AI. This is the Chess-Vet-approved path 2 after L1 (matrix-weighted reward) landed: features > tuning.

Audit of what's **already in battle.js** vs what needs plumbing. No shipped-code edits. Findings only.

## The 4 features (from Fighting Game subagent)

| feature | semantics | already in battle.js? | plumbing needed |
|---|---|---|---|
| **myNextSkillReady** | min(cd.q, cd.e) — frames until my next skill fires | **YES** — `f.cd.q`, `f.cd.e` are per-fighter cooldown counters in seconds (read everywhere, e.g. battle.js:1159-1160) | None. Already readable by `kitRangeBand` via `f` arg. `safeThis` wrapper in propose.mjs just needs to expose it (currently it does). |
| **myCastLock** | am I currently locked in a windup (can't move) | **YES** — `f._castRoot` (seconds remaining, stamped in castOffensiveSkill at battle.js:3006, cleared in tickPendingCasts at battle.js:3704). `f._beamRoot` for beams. `f._leapT` for leaps. | None on shipped side. `safeThis` doesn't expose these — need 1-line wire. |
| **enemyCastLock / enemyWindupRemaining** | enemy is winding up a heavy, N seconds left | **PARTIAL** — enemies have `e.telegraph` numeric field (0 when idle; set during telegraphed casts like meteor smash). There's also `e.rotReady` (seconds until next rotation cast), and the sandbox already freezes `telegraph` via `safeThis.enemies` **(not yet — safeThis currently exposes only alive/hp/maxhp/role/species)**. Full windupRemaining per-enemy would need shipped to expose a numeric `e._castT` field; currently enemy windups are modeled as pose='cast' + boolean states, not a numeric timer. | **Needed**: one battle.js change — stamp `e._castT` = windup duration when enemy starts a telegraphed cast, decrement each tick. `safeThis.enemies` adds `_castT` to the frozen projection. **1 day work.** |
| **enemyPostCastSlow / enemyLastCastAgo** | enemy just finished a cast — this is the whiff-punish window | **PARTIAL** — there's `e._postCastSlowT` referenced in enemy-rotation-recovery code (grep around battle.js:5592 `rotReady -= dt`) but no explicit "seconds since last cast" counter. Enemy slows itself after a cast via `e.vx *= 0.7` style, not a numeric field that AI can read. | **Needed**: one battle.js change — when enemy's cast fires, stamp `e._lastCastT = b.t`. AI reads `b.t - e._lastCastT` as "frames since cast". `safeThis.enemies` adds it. **Half day work.** |

## Summary — plumbing cost

| needed | files | LoC | risk |
|---|---|---|---|
| expose `f._castRoot` / `f._beamRoot` / `f._leapT` in bandBody `safeThis` wrapper | scripts/rsi/propose.mjs + propose-worker.mjs | ~6 | zero (RSI-only) |
| stamp `e._castT` numeric countdown in shipped battle.js on telegraph enter + tick decrement | public/cat-bond/js/battle.js | ~8 (one spot in enemy-cast-start + one in enemy-tick) | **shipped game edit** |
| stamp `e._lastCastT = b.t` in shipped battle.js on cast fire | public/cat-bond/js/battle.js | ~2 | **shipped game edit** |
| add `_castT, _lastCastT` to `safeThis.enemies` projection in propose-worker.mjs / combat-matrix-reward.mjs / correlation-probe.mjs | 3 RSI files | ~3 each | zero |

Total shipped-game edit: **~10 LoC in battle.js**. Everything else is RSI harness.

## Owner decision needed

Two things gated on owner:

1. **Do we add 2 small shipped fields (`e._castT`, `e._lastCastT`) to battle.js?** They're:
   - Pure additive state (no behavior change, just stamping values enemies already compute)
   - Read-only from AI perspective — no new AI logic ships, just the data
   - Testable in isolation: `npm run check` + 4 combat scripts must stay green
   - Reversible: a single git revert if they break anything
   
   This is the **smallest possible shipped edit** that unlocks frame-data RSI experiments.

2. **Do we unlock the RSI side without waiting?** Alternative: add the `f._castRoot` / `f._beamRoot` exposure to `safeThis` **first**, and let RSI try to find winning bandBodies that read **my own cast-lock state** (myNextSkillReady is already there). If RSI finds +Δ matrix with just those, we validate the hypothesis before touching shipped.

## Recommendation

**Order**:
1. **This week**: RSI-only wire of `f._castRoot/_beamRoot/_leapT/cd.q/cd.e` into `safeThis`. Zero shipped edit. Try 10 new agent candidates that read cast-lock-state. If any beats baseline (matrix-weighted) with margin > 2σ, we've proven the feature-expansion thesis.
2. **Next week** (gated on step 1 result): add `e._castT`, `e._lastCastT` to shipped battle.js as pure additive state. Then enemy-cast-aware RSI candidates can run.
3. Later (L2B from long-term plan): 1-ply search (12 macro-actions × 10-frame rollout) using these features as eval inputs. That's the Chess Vet "add ply, not weights" move.

No shipped-code edits in this audit. No commit, no push.
