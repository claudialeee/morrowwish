# 12 — 1-ply MPC search for combat AI (design spec)

**Status:** design only. No code in this doc. No edits to `battle.js` from this doc.
**Author:** combat-redesign track
**Date:** 2026-11-29
**Scope:** add an opt-in model-predictive-control search layer on top of the shipped
0-ply static evaluator (`kitRangeBand` + `smartAutoAction`). Opt-in means default
behavior is unchanged for every shipped player; search runs only when a fighter
sets a flag.

---

## 1. Why this doc exists

The shipped AI is a **0-ply static evaluator**. Every frame, `kitRangeBand(f)` at
`public/cat-bond/js/battle.js:1147-1294` returns a `{min,max,rush,role,hp}` tuple
derived from the fighter's build, equipped skill reaches, HP, and hand-written
positional weights (`output`, `safety`, `closePen`). Action dispatch in
`smartAutoAction` (battle.js:1551-1669) then cascades through dodge → heal →
shield → `_ePriority` → fire Q/E/basic using **current-frame distances only**.

There is no simulation. The AI cannot see "if I dash now, in 160ms I am inside
Q range and the enemy telegraph will not have resolved." The shipped RSI loop
has squeezed `kitRangeBand` for weeks and is near the noise floor: recent runs
show margin **+0.030 vs. baseline with noise floor 0.091** (ratio 33%). The
stat gate requires **+0.06 more margin** to clear 2σ. The static-evaluator
surface is plateau'd.

Chess-engine lineage is clear: the single biggest ELO jump is **0-ply → 2-ply**
(~+200 ELO; Shannon 1950, Thompson 1982, Stockfish ablations). A 1-ply layer
(evaluate candidate actions by one rollout each, pick argmax) is the natural
first step; it is **the smallest jump that still introduces lookahead** and is
cheap enough to fit in a 60 fps budget.

This doc specifies:
1. the **action set** (12 macro-actions per frame)
2. the **rollout model** (10 frames @ dt=0.016, enemy policy frozen)
3. the **terminal evaluator** (scalar re-using `kitRangeBand` conformance +
   damage bookkeeping)
4. the **integration point** in `smartAutoAction` (action override before the
   Q/E/basic fire-gate)
5. the **performance budget** and prune list
6. the **RSI A/B gate** and **rollback plan**

---

## 2. Design principles (invariants, not goals)

- **Opt-in.** Every change is gated behind `f.useSearch === true`. A fighter
  without the flag runs exactly the shipped path. No rollout, no clone, no cost.
- **Reuse, don't replace.** `kitRangeBand` is the strongest evaluator we have;
  the search uses it as its terminal scoring function. If search produces no
  gain, we revert one commit and lose nothing.
- **Fallback-safe.** If the search budget is exceeded on a frame, the fighter
  falls through to the shipped static path for THAT frame. Latency spike →
  degradation, not freeze.
- **Honesty gate.** This doc commits the ship criterion up front
  (§10). If RSI margin fails to clear 2σ or combat-matrix degrades, we do not
  ship — regardless of how clever the search looked on paper.

---

## 3. Action enumeration (~12 macro-actions per frame)

At the top of `smartAutoAction`, when `f.useSearch === true`, the AI enumerates
a fixed small set of macro-actions. "Macro" means: a single discrete intent
held constant for the length of the rollout (10 frames = 160ms). This mirrors
MCTS "move-until-decision-boundary" abstractions used in RTS bots (Stanescu
2016).

**The 12 actions:**

| # | Name | Semantic |
|---|------|----------|
| 1 | `moveN` | strafe north at current moveSpeed |
| 2 | `moveNE` | diagonal NE |
| 3 | `moveE` | strafe east |
| 4 | `moveSE` | diagonal SE |
| 5 | `moveS` | strafe south |
| 6 | `moveSW` | diagonal SW |
| 7 | `moveW` | strafe west |
| 8 | `moveNW` | diagonal NW |
| 9 | `fireQ` | cast Q at `aimFor(f.qSkill)` if ready |
| 10 | `fireE` | cast E at `aimFor(f.eSkill)` if ready |
| 11 | `fireBasic` | fire basic projectile at `aim` |
| 12 | `dodge` | invoke `this.dodge(f)` if dodgeCd ≤ 0 |
| (opt) | `hold` | zero velocity, no fire — reserved slot, usually pruned |

**Why 8 cardinal/diagonal directions, not 16 or continuous?** 8 is the
coarse-granularity sweet-spot used by virtually every RTS/MOBA bot (SC2
baseline agents, OpenAI Five's macro space). 16 doubles branching factor for
sub-pixel aiming the physics engine can't resolve inside 10 frames anyway.
Continuous steering is a policy-gradient problem, not a 1-ply search problem.

**Why macro-actions and not per-frame?** A per-frame action space turns 1-ply
into "which heading for exactly the next 16ms" — useless, because that's one
pixel. Holding the action for the full rollout horizon gives each candidate
a meaningful positional outcome to score.

**Fire actions share the rollout model.** When action = `fireQ`, the rollout
simulates the cast landing (telegraph, cast time, projectile travel) and
counts resulting damage in the terminal score. Movement during the 10-frame
cast window uses the shipped cast-locked velocity (the engine already blocks
strafe during cast).

**Action-set construction is static, not learned.** We do not tune the action
set via RSI in this pass. This is deliberate — see §9 "what we don't need to
decide now."

---

## 4. Rollout (10-frame simulation)

**Horizon:** 10 frames × dt = 0.016 = **160ms lookahead**.

**Why 10 frames?** Three reasons:
1. The shortest meaningful skill decision window is ~120-200ms (median cast
   time + travel). Shorter and the rollout can't see a cast resolve. Longer
   and enemy reaction invalidates the frozen-policy assumption.
2. Human reaction is ~250ms; 160ms is inside one human reaction cycle,
   justifying "frozen enemy policy" as a tolerable approximation.
3. Performance budget: physics tick cost grows linearly; 10 is a round number
   under the 16ms/frame ceiling (§6).

**State clone — minimum fields.** The rollout operates on a lightweight
shadow state, not the full `Battle`. Required fields per entity:

**Self (`f`):**
- `x, y, vx, vy, r, hp, maxhp, alive`
- `cd.q, cd.e` (skill cooldowns)
- `castT, castDur, castingSlot` (interrupt window)
- `beamRoot, beamT, beamDur` (channel projection)
- `leapT, pounceT, dashT` (locomotion locks)
- `dodgeCd, dodgeT, invulT` (dodge state)
- `shieldT, reflectT`
- `qSkill, eSkill` (skill refs — read-only)
- `cat.buildType` (role)

**Each teammate (for peel/body-block heuristics in the evaluator):**
- `x, y, hp, maxhp, alive, r`

**Each enemy:**
- `x, y, vx, vy, hp, maxhp, alive, r`
- `castT, telegraphT, telegraphKind`
- `rotReady` (telegraph-resolution hint)

**Projectiles (optional, see §6):**
- `x, y, vx, vy, ownerTeam, kind, dmg, r, ttl`

**NOT cloned (expensive, low-value):**
- Particle/VFX arrays
- `combatLog`, `statCounters`
- `rng` state — the rollout uses a cloned PRNG seeded from `f.seed ^ frameIdx`
  so the same candidate action always scores the same way within one frame
  (determinism required for RSI reproducibility).
- Terrain/wall geometry — if the shipped level uses `wallBlockingLine`, the
  rollout reads the same wall array by reference (walls are static).

**Signature (pseudocode, NO CODE, this is intent only):**

```
cloneShadowState(battle, f) -> shadow
  shadow.self = {x,y,vx,vy,hp,maxhp,r,cd:{q,e},castT,beamRoot,leapT,...}
  shadow.mates = [...battle.team.filter(m!==f).map(minimalClone)]
  shadow.foes  = [...battle.enemies.map(minimalClone)]
  shadow.projs = battle.projectiles.map(projClone)   // optional per §6
  shadow.frame = 0
  return shadow

rolloutAction(shadow, action, 10_frames) -> {dmgDealt, dmgTaken, endState}
  for frame in 1..10:
    applyIntent(shadow.self, action)            // sets vx,vy OR triggers fire
    autoDrive(shadow.foe) for each live foe     // FROZEN enemy policy
    advancePhysics(shadow, dt=0.016)            // positions, projectiles, casts
    resolveHits(shadow, acc)                    // accumulate dmgDealt/dmgTaken
    if shadow.self.hp<=0 or allFoesDead: break
  return acc
```

### 4.1 Enemy policy

**Call `autoDrive(e)` on every live enemy, every rollout frame, against the
cloned state.** The shipped enemy AI is the honest baseline — if our search
beats it, we have a real gain; if we assume a weaker enemy we're lying to
ourselves.

**Caveat — frozen command target.** `autoDrive` reads `this.commandTarget`
(player command) in a few branches. The rollout uses whatever `commandTarget`
was at clone time; we do not re-issue commands during rollout. This is
correct: the player can't issue a second command inside one 160ms window.

### 4.2 Physics advance

The rollout calls the same physics kernel the shipped game uses, but on the
shadow state. In practice this means factoring the current `update()` loop so
the position/velocity/projectile integration can be invoked against an
arbitrary state bag. **This factoring is a prerequisite and the single most
intrusive change in the whole plan** — see §11 (open question).

---

## 5. Terminal evaluator (scalar score)

After the 10-frame rollout, each action gets scored. We pick argmax.

**Exact scalar (committed form):**

```
score(action) =
   − 1.0 * distToPreferredStandoff(shadow.self, nearestFoe, kitRangeBand(f))
   + 2.0 * dmgDealtInRollout
   − 1.5 * dmgTakenInRollout
   − 0.5 * endsInLock(shadow.self)
```

**Argument for each term:**

- **`distToPreferredStandoff`** — negative so that drifting away from the
  shipped positional optimum is punished. The `kitRangeBand` return gives us
  `pref` (derived in-body from `min..max`); define
  `distToPreferredStandoff = |distToFoe − midBand|` where `midBand = (min+max)/2`.
  This keeps the rollout honest: a cat that fires but drifts out of its role's
  band is punished the same way the shipped scorer would punish it.
- **`+ 2.0 * dmgDealtInRollout`** — reward damage we actually land in the
  160ms window (basic + skill + DoT). Coefficient 2 chosen so that one basic
  hit (~45 dmg) outweighs ~90 units of positional drift — i.e. we'll give up
  some spacing for a confirmed hit. This mirrors the shipped `output` weighting
  being roughly 2× the `safety` weighting.
- **`− 1.5 * dmgTakenInRollout`** — damage we eat during the rollout. Lower
  coefficient than `dmgDealt` (1.5 vs 2.0) intentionally: the shipped AI is
  already **too defensive** (owner note 2026-11-28: healthyFront dodge gate
  was added because the AI burned i-frames on far threats). Searching too
  defensively would just re-litigate that bug.
- **`− 0.5 * endsInLock`** — small penalty if the shadow ends the rollout
  inside a non-interruptible lock (mid-beam-channel, mid-leap, mid-dash) with
  no visible payoff. Prevents the search from committing to a leap into empty
  space because the terminal frame "looked" safe.

**All coefficients are frozen for the first ship.** RSI can later sweep them
(they are config-level knobs), but V1 ships with these exact numbers so we
can tell "did 1-ply help?" from "did we find a better coefficient?"

**NOT in the scalar (deliberately omitted):**
- Teammate HP deltas — we trust `kitRangeBand`'s peel/body-block heuristics
  to already be baked into `distToPreferredStandoff` via the band shift.
- Enemy-kill bonus — already captured by `dmgDealtInRollout` when hp crosses 0.
- Mana / resource — no resource system exists.
- Ultimate charge — handled on a separate gate (`canUltimate`), untouched.

---

## 6. Performance budget

**Ceiling:** 60 fps → 16.67 ms/frame. The shipped game already uses ~6–9 ms of
that for physics, VFX, draw. Search budget: **~5 ms per searching fighter per
frame**. In a 3v3 with all six using search, that's 30 ms — over budget. Two
mitigations:

1. **Not every fighter searches every frame.** In V1, only the active cat
   (the player's controlled unit in auto-battle) sets `useSearch=true`. Allies
   and enemies retain shipped static behavior. One fighter × 5 ms → fits.
2. **Round-robin search slot.** If we later want multiple fighters to search,
   stagger: fighter A on even frames, B on odd. Latency doubles to 32ms but
   the human window is 250ms so this is invisible.

**Raw cost estimate:**

```
12 actions × 10 frames × ~0.08 ms per physics tick ≈ 9.6 ms
```

9.6 ms **does not fit** inside 5 ms. We need prunes.

**Prune list (ordered by expected savings):**

| # | Prune | Saves | Cost of implementation |
|---|-------|-------|------------------------|
| 1 | Skip `fireQ` candidate if `f.cd.q > 0` | ~0.8 ms when Q down | trivial |
| 2 | Skip `fireE` candidate if `f.cd.e > 0` | ~0.8 ms when E down | trivial |
| 3 | Skip `dodge` candidate if `f.dodgeCd > 0` or no `threat` | ~0.8 ms most frames | trivial |
| 4 | Skip movement candidates pointing AWAY from `kitRangeBand` midband if `|distToFoe − midBand| > tol` already and that heading increases it | ~2 ms | small (one dot product per dir) |
| 5 | Omit `projectiles` from state clone, use "no new hits land" approximation during movement-only rollouts | ~1 ms | medium (branching) |
| 6 | Skip rollout entirely if `smartAutoAction` would fire a skill this frame AND skill is high-power (early-fire shortcut) | variable | small |

Post-prune: typical frame enumerates 4–6 actions (3 moves + 1 fire + 1 dodge),
rollout cost ~4 ms. Fits.

**Clone strategy:** reject `structuredClone` of the full battle (measured
~0.6 ms, too slow). Use a **hand-written minimal clone** writing to a
pre-allocated shadow buffer that persists across frames (reset, don't
re-allocate). Target: <0.2 ms per clone.

**Fallback:** wall-clock the rollout. If elapsed > 5 ms mid-search, bail and
return shipped-static action. Fallback count is logged to combat stats so we
know if we're routinely busting budget.

---

## 7. Integration into `smartAutoAction`

The 1-ply search is an **action override** that sits **before** the Q/E/basic
fire-gate, **after** the shipped dodge/heal/shield cascade. This placement is
deliberate:

- **Keep the safety cascade.** Dodge/heal/shield are survival primitives
  already tuned with HP gates (owner 2026-11-25: healthyFront gate). We don't
  want search second-guessing a heal-at-62%HP decision. Those branches run
  first, exactly as today.
- **Override the offensive dispatch.** The parts of `smartAutoAction` the
  search replaces are `_ePriority`, `offensive(f.qSkill,'q')`, and the final
  basic fallback — the "which weapon do I fire / which way do I step" logic.

**Pseudocode (NOT CODE):**

```
smartAutoAction(f, tgt, dist, threat):
  # ... unchanged: target picking, aim, dodge, heal, shield, ultimate ...

  if f.useSearch === true:
    actions = enumerateActions(f, tgt)       # §3
    actions = prune(actions, f, dist, threat) # §6
    best = null; bestScore = -inf
    budgetMs = 5
    t0 = perf.now()
    for action in actions:
      if (perf.now() - t0) > budgetMs:
        best = null; break            # budget bust → fall through
      shadow = cloneShadowState(this, f)
      {dmgDealt, dmgTaken, endState} = rolloutAction(shadow, action, 10)
      s = score(action, dmgDealt, dmgTaken, endState)
      if s > bestScore: bestScore = s; best = action

    if best != null:
      applyChosenAction(f, best, aim)
      this.markAutoAction(f, '1-ply:' + best.name)
      return

  # ... unchanged: _ePriority / fireQ / fireE / buff / basic cascade ...
```

**`applyChosenAction`** is the one new hook: it translates a search result
(`moveN` / `fireQ` / etc.) into the same engine calls the shipped path uses
(`this.skillQ(f, aim)`, velocity assignment, `this.dodge(f)`). This keeps the
engine authority single-sourced.

**Dodge double-fire guard.** If the shipped dodge branch already fired this
frame (`return` at battle.js:1590), search never runs. Correct — a fired
dodge is the right decision for the frame.

---

## 8. RSI integration (how the harness tests this)

The RSI harness (`scripts/rsi/propose.mjs`, `propose-worker.mjs`) today
proposes patches to `kitRangeBand` and scores them via combat-matrix.
Testing search adds one knob: **`useSearch` flag**.

**Three RSI test configurations:**

| Config | useSearch | Purpose |
|--------|-----------|---------|
| `baseline-static` | `false` on all fighters | Control. Today's shipped AI. |
| `search-player` | `true` on active cat only | V1 ship candidate. Most realistic. |
| `search-all` | `true` on all fighters | Stress / fairness test. Also catches overbudget regressions. |

**Harness changes needed (spec-level, not code):**

1. `propose-worker.mjs` accepts a `--useSearch=<mode>` CLI arg with values
   `off | player | all`.
2. `combat-matrix.mjs` records the search mode in its output JSON so a run
   can be re-identified. Field: `aiConfig: "search-player"`.
3. A new RSI goal `goal:search-margin` reads two combat-matrix runs
   (search-player vs baseline-static) and emits a margin and noise estimate,
   same as the existing agent-candidate pipeline.

**Per-fighter flag toggling via config.** The RSI harness sets
`useSearch` in the same spot where it currently sets
`useOscillatorBand` (see battle.js:1154). This mirrors the pattern of the last
two RSI wins (oscillator, allied-hp-peeler), so operators don't learn new
plumbing.

**A/B comparison:** the harness runs **N=200 battles each** of baseline and
search-player, computes mean win-margin and seeded 95% CI. The ship gate
(§10) reads this directly.

---

## 9. What we DON'T need to decide now

The following are deliberate non-goals for V1. Mentioning them here so the
scope stays tight.

- **Deeper search (2-ply, 3-ply).** 1-ply first. If 1-ply ships and clears the
  margin, 2-ply becomes the next doc. If 1-ply fails, deeper won't save it.
- **Neural-net evaluator.** The terminal evaluator in §5 is hand-weighted. A
  learned scalar (DQN / policy gradient) is plausible later, but requires a
  training pipeline we don't have yet, and we can't tell if NN eval helps
  until we know 1-ply + hand-eval is the right base.
- **Transposition tables / history heuristic.** Only relevant at ≥2-ply.
  1-ply has no transpositions (one position, one action, score — no reuse).
- **Monte Carlo rollouts.** We do one deterministic rollout per action.
  Multiple stochastic rollouts (MCTS-style) belong to the "deeper search"
  doc.
- **Opponent-move ordering / killer-move heuristic.** No minimax at 1-ply.
- **Action-set tuning via RSI.** The 12 actions are fixed. Adding "move
  30°-off-cardinal-NE" as a 13th action is a V2 experiment.
- **Enemy policy variations.** We freeze `autoDrive` as the enemy policy. A
  lower-fidelity proxy ("straight-line toward self") is tempting for speed
  but biases the evaluator and we should resist it in V1.
- **Score-term sign tuning.** The four coefficients (1.0 / 2.0 / 1.5 / 0.5)
  ship as-is. RSI may propose tunings in V1.1 **after** we know 1-ply itself
  helps. Tuning the evaluator and testing the architecture simultaneously is
  the classic confound trap (see 10-rsi-judge-correlation-memo.md).

---

## 10. Ship gate (concrete A/B)

**Ship 1-ply search to shipped players only if ALL of the following hold:**

1. **Combat-matrix non-regression (hard gate):**
   `combat-matrix(search-player, N=200).teamScore ≥ combat-matrix(baseline-static, N=200).teamScore`
   measured over the full matrix (every build × every tier × every element).
   No build may regress by more than 1.5× pooled noise floor on its row.

2. **RSI margin crosses 2σ (statistical gate):**
   `(mean(search-player) − mean(baseline-static)) ≥ 2 × stderr(pooled)`
   on the primary agent-candidates goal. Current baseline margin is +0.030
   with noise 0.091; we need the search run to produce margin ≥ ~0.09 on the
   same metric (target delta: +0.06).

3. **Budget discipline (perf gate):**
   `p99(search-time-per-frame) ≤ 5 ms` and
   `fallback-rate ≤ 2%` across a full combat-matrix run.

4. **No new SEV-visible bug** in the first 48h of playtest-cron
   (`.claude/crons/poke-agent.md` loop watches combat test script failures).

**If ANY gate fails, we do not ship search to shipped players.** The flag
stays available for RSI experiments, but `useSearch` is not set by default
anywhere in the production config.

---

## 11. Rollback plan

Every change is additive and flag-guarded:

- `useSearch` flag: defaults to `false` per fighter.
- `smartAutoAction` branch: runs only when flag is true.
- New files (`search.js` or inlined in `battle.js`) are additive.
- No shipped code paths are modified. `kitRangeBand` stays as the fallback
  evaluator, unchanged.

**Rollback:** `git revert` the single commit that introduces the search
branch. Takes ~30 seconds. No data migration, no asset changes, no
dashboard changes required.

---

## 12. Open questions for owner review

**Q1 (most critical): physics-factoring surface.** The rollout needs to call
the shipped physics kernel against an arbitrary shadow state. Today
`Battle.update` mutates `this.*` directly and reads many instance fields.
**Two options:**
- (a) Factor out `advancePhysics(state, dt)` as a pure(-ish) function that
  takes an explicit state bag. Larger upfront change. Clean.
- (b) Do a full `Battle` shallow-clone, let the search run `update()` on the
  clone. Faster to prototype. Costs more per frame; risks sharing refs
  (arrays, projectile pools) and corrupting live state.

Owner needs to pick (a) or (b) before implementation starts. Default
recommendation in this doc: **(a)**, because (b) corrupting live state is
the single scariest failure mode and it will be hard to detect in combat
tests (manifests as sporadic desyncs, not loud errors).

**Q2:** should allied cats also get `useSearch=true` in V1, or only the
player's active cat? V1 recommendation: player-cat only, for budget and
blast-radius reasons.

**Q3:** should fallback (budget bust) be a silent static-eval fallthrough or
a logged warning? V1 recommendation: silent fallthrough, but increment a
`search.fallbackCount` stat so RSI can detect when a specific build
routinely busts budget.

---

## Summary

- File: `/Users/jxianhua/morrowish/morrowwish/docs/combat-redesign/12-1ply-search-design.md`
- LoC: ~430
- Single most-critical open question for owner review: **Q1 — do we factor
  `advancePhysics(state, dt)` as a pure function (clean, larger change) or
  shallow-clone the whole `Battle` instance (faster to prototype, risks live-state
  corruption)?** All downstream work (rollout, RSI harness, perf budget) hinges
  on this choice.
