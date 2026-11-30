# 20 — Enemy AI dead code, dead passives, uniformity, fix map

Scope: `public/cat-bond/js/battle.js` (enemy AI), `public/cat-bond/js/skills.js` (kit wiring), `public/cat-bond/js/traits.js` (species passives). Evidence is from the AI audit + 8 species traces (doudou, lanbao, senlin, baomao, yunduo, duanduan, xingchen, youling). This is a findings memo. **No code changes, no commit.**

---

## 1. Dead code / stub branches in enemy AI

| # | File:line | Status | What SHOULD trigger / what IS triggered |
|---|---|---|---|
| D1 | `battle.js:5343` `updateEnemyAI(dt, e, meIgnored)` | **Misleading signature** (not dead, but the 3rd arg is unused; re-targets internally at :5345–5348). Should either accept the planner-supplied `me` or drop the arg. | — |
| D2 | `battle.js:5343→5598–5627` rotation pick loop | **Stub-grade "smart rotation"**: iterates `e.rotation[]` in index order and casts the **first off-cd** slot. No priority score, no situational re-rank, no "burst window / finisher / peel" dispatch. The 7-field frame-data block (`_castT`,`_lastCastT`, poise, hp, dist, cd) already lives on `e`; no consumer reads it to re-order picks. | A true rotation controller (band × hp × cd × telegraph state) was intended per the frame-data audit (doc 11). |
| D3 | `battle.js:5343→` no wild AOE-dodge path | Enemy **only** reacts to incoming projectiles (`:5372–5391`). There is no "walk out of player's own AOE disc" branch — smash-disc dodging exists but is player-side. Wild cats eat their own planted AOE regions and player smash discs identically. | Should mirror player smash-dodge vs active `smashDisc`/`fieldZone` arrays. |
| D4 | `battle.js:5343→` no pack-peel | `enemyMaybeWard` (`:6006`) only wards **self**. The pack never body-blocks a weaker ally or draws aggro off a threatened packmate. Player team has peel at `:1150–1185`, `:1806`; wild side has no analogue. | Design copy around "wild pack coordination" has no implementation. |
| D5 | `battle.js:5909` `castEnemySkill` | **No `onSkillCast` emit.** Player-side cast at :3018 emits; enemy cast does not. Any species passive keyed on `onSkillCast` is dead on the wild side. | Should emit side-agnostic `onSkillCast` symmetric with :3018. |
| D6 | `battle.js:5695` enemy basic fire | **No `onBasicShot`/`onAttack`/`onHit` emit** at the fire-point. Only resolution-side `onHitResolved` (:6773) fires. Any pre-resolution passive (e.g., "on cast, buff next shot") is dead. | Should emit a side-agnostic fire event. |
| D7 | `battle.js:4694–4697` `CatTraits.emit('onTick', …)` | **Only iterates `this.team`.** `this.enemies` is never emitted to. Every species passive that subscribes **only** to `onTick` is 100% dead for wild cats. See §2 for the species list. | Should emit for both sides (or spawn a one-shot stat apply in `makeEnemy` for passives that just set stat multipliers). |
| D8 | `battle.js:6773` vs `:6779–6794` asymmetric `onHitResolved` emit | The **me→enemy** branch at :6773 emits `onHitResolved` for the attacker. The **enemy→me** branch (:6779–6794) does **not** fire an attacker-side `onHitResolved`. So a wild cat's own damage never reaches the attacker's `onHitResolved` listeners. Kills **lanbao** passive (frost stacks → heavy consume) and any similar "on-hit-build / on-heavy-consume" trait. | Should emit a symmetric attacker-side `onHitResolved` in the enemy→me branch. |
| D9 | `battle.js:2242, :4249` `onHealResolved` emit sites | Both are guarded inside the **player** heal pipeline. Wild cats have no heal resolver path even when they roll a heal into rotation; `castEnemySkill` at :5909 does not route through either site. | Should run heal resolution for wild casts and emit `onHealResolved`. |
| D10 | `traits.js:401–440` `dianHeGuiJi` original implementation | **Dead code** — overridden wholesale by `set('duanduan', {effect})` at `:996–1012` via `Object.assign` on `.effect` (`traits.js:927`). The inline chip `0.08` / shock `0.25` constants never execute. | Delete the stub or fold its comment into the override. |
| D11 | `traits.js:448–459` `jiBanSiXian` (yunduo stub) | **Dead code** — replaced by `set('yunduo',…)` at `:960–966`. The `onTick` stub never runs; the live handler is `onHealResolved`. | Delete the stub. |
| D12 | `battle.js:5597` "quiet opener (rotReady)" | Functional but a stub-of-intent: the `0.4 + rng*0.4` stagger is the only "opener tactics" layer. No opener policy (e.g., "lead with telegraphed smash if player in range band X"). | Opener policy is a documented design surface with no code behind it. |

---

## 2. Passives that DON'T fire for wild enemies (but should by design)

Every row below is a species passive advertised as part of the wild cat's identity (same trait table a player uses), silently zero on the wild side. Root cause column maps back to §1.

| Species | Trait id | Trait file:line | Subscribed events | Fires wild? | Root cause |
|---|---|---|---|---|---|
| lanbao | `bingChuanPoJi` (frost stacks → heavy consume) | `traits.js:197–219`, override `:980–984` | `onHitResolved` (attacker) | **No** | D8 — attacker-side `onHitResolved` only fires in me→enemy branch |
| senlin | `juShouZhiQu` (+25% heavy / +40% poise / −15% speed) | `traits.js:224–238`, patches `:1077, :1108` | `onTick` (stat apply latch) | **No for stat half**; cosmetic fire-mark via `onHitResolved` yes | D7 — `onTick` is player-only |
| yunduo | `yunduo` (link + 25% heal spread) | `traits.js:960–966` (`:448–459` is dead) | `onHealResolved` | **No** | D9 — no enemy heal resolver |
| duanduan | `dianHeGuiJi` (electric trail, chip + shock) | override `traits.js:996–1012` (`:401–440` dead) | `onTick` | **No** | D7 |
| xingchen | `xingJieLieXi` (rift field → +50% follow-up) | `traits.js:729–761`, overlay `:1041` | `onTick` (spawn rifts) + `onHitResolved` (consume) | **No** — rifts never spawn; consume loop is empty | D7 for the spawn half |
| doudou | `linJianFuJi` (+70% backstab, expose 3s) | `traits.js:685–703`, override `:1033–1037` | `onHitResolved` (attacker) | **No (kill path)** | D8 kills it in enemy→me direction |
| baomao | `shouLieBenNeng` (mark → chain post-kill) | `traits.js:705–727`, overlay `:1027–1032` | `onHitResolved` + `onTargetKilled` | **Yes** — both emits are side-agnostic (`:6496`, `:6773`) | — (survives audit gap) |
| youling | `anYingHuiXiang` (ranged → 1.1s echo @40%) | `traits.js:641–666`, override `:1050–1065` | `onHitResolved` (queue) + `onTick` (fire queue) | **Partial** — queues on hits, but `onTick` iterates team only → wild echoes **never fire** | D7 kills the firing half |

Net: **7 of the 8 surveyed species have a silently-broken wild-side passive.** Only baomao is intact. The identity the player feels when using a species is not the identity they fight when the AI uses it.

---

## 3. Species with near-identical AI (uniformity flag)

Dispatch in `battle.js:5343–5627` has **zero `e.species === X` branches** (grep returned 0 hits; the only `e.species` read is the toy-sprite hash at :5689). Every species shares:

- Same reactive dodge radius (34 px, `:5377`) and dodge cd (`0.5 − rIdx*0.07`, `:5378`).
- Same band-engagement envelope (`enemyRangeBand(e)` :5316) parameterized only by the species' primary skill reach.
- Same telegraph decision tree (`:5539–5550`): priority `enemyUlt` > `smash` > `nova` > `pounce` > `lob` > `volley`. Species affects only *which* skill is chosen, not *when* or *why*.
- Same rotation controller (first-off-cd, `:5598–5627`). No species biases toward "weave melee between shots" or "burst on exposed".
- Same aggression ramp (`:5439–5440`) and same `_closing` band collapse (`:5331–5335`).

Effectively, **all 33 species are the same enemy with different skill ids**. Role-tier differentiation (tank/fighter/dps/control/assassin/support) exists only through `enemyKitFor` gating `canReflect` / `canShield` / frontline bias (`skills.js:1298–1372`) — not through AI tactics.

Flag: this is the dominant reason wild combat feels samey after 2–3 encounters. Element and rarity labels promise different fights; the controller delivers the same one.

---

## 4. Proposed fixes (risk tiers)

### Safe (pure additive emits; no tuning change)

| ID | Fix | Where | Risk | Enabler for |
|---|---|---|---|---|
| S1 | Emit `onTick` over `this.enemies` in addition to `this.team` at `battle.js:4694–4697`. | battle.js | Low — passives already role-check and self-latch (`_senlinApplied`, `_xingchenPrev`). | senlin stat half, duanduan trail, xingchen rifts, youling echo firing |
| S2 | Emit attacker-side `onHitResolved` in the enemy→me branch (`battle.js:6779–6794`), symmetric with `:6773`. | battle.js | Low — handlers already use `ctx.cat === actor` gates. | lanbao frost consume, doudou backstab, any future on-hit passive |
| S3 | Emit side-agnostic `onSkillCast` from `castEnemySkill` at `battle.js:5909`, symmetric with player :3018. | battle.js | Low. | Future and dormant cast-time passives; unlocks RSI's `_castT/_lastCastT` as a trait signal, not just a planner one |
| S4 | Delete dead stubs: `traits.js:401–440` (duanduan inline) and `traits.js:448–459` (yunduo stub). | traits.js | Low — overrides replace them whole via `set()`. | Code hygiene; prevents future regressions where someone edits the stub instead of the override |
| S5 | Rename `meIgnored` → `_unused` or drop it from `updateEnemyAI` signature (`battle.js:5343`). | battle.js | Low. | Audit hygiene |

### Medium (routes new code paths; needs tuning pass)

| ID | Fix | Where | Risk | Impact |
|---|---|---|---|---|
| M1 | Route wild heal casts through the shared heal resolver and emit `onHealResolved` for the healer-side actor. | battle.js :5909 + new resolver hook | Medium — need to tune wild heal numbers vs player heal; enemy heal can snowball without a role gate on who gets a heal skill in `enemyKitFor`. | yunduo passive live wild; wild healers become real threats |
| M2 | Add AOE-dodge loop: enemies scan active `smashDisc` / `fieldZone` arrays; kite perpendicular if inside. | battle.js :5372–5391 extend | Medium — risks "unhittable enemies" for low-tier smash cats; cap dodge speed and gate to SR+ or to specific roles. | Removes the "plant disc, enemy stands in it" dumbness; raises floor for SR+ encounters |
| M3 | Priority-scored rotation picker: replace first-off-cd with a weighted score over (reach, hp bucket, player exposed/CC'd, player distance in band, own poise). | battle.js :5598–5627 | Medium — rotation ordering is fragile; wrong weights produce a very different-feeling AI. Needs the 20-seed judge to re-baseline. | True use of the `_castT/_lastCastT/_pressure` fields the RSI knife shipped |
| M4 | Species-biased weights in the telegraph tree (`:5539–5550`): e.g., assassin bias `pounce+nova`, bruiser bias `smash`, control bias `lob+volley`. | battle.js :5539–5550 | Medium — tuning surface, but table-driven keeps blast radius small. | Fixes §3 uniformity without inventing 33 behavior trees |

### Risky (behavior-tree-scale additions)

| ID | Fix | Where | Risk | Impact |
|---|---|---|---|---|
| R1 | Pack-peel: wild cats within 180 px of a packmate under threat re-target to the player cat currently attacking that packmate, body-block for 1.5s. | battle.js new helper + :5398–5433 integration | High — interacts with aggression ramp, `_closing`, dodge cd; can produce impossible stun-lock walls. Role-gate to tank/fighter and cap concurrent peels to 1. | Delivers the implied "pack" promise; biggest single lift to combat variety |
| R2 | Species AI hooks table: `BEHAVIOR_HINTS[speciesId] = { opener, rotationBias, telegraphBias, closingAggression }`, read where the controller currently reads defaults. | battle.js + new table in skills.js | High — surface area for drift; needs a 33-row balance pass and judge re-baseline. But structurally, this is the only path to "species feel different in the fight, not just the fiction". | Fixes §3 at the root |
| R3 | 1-ply search controller (knife C revival) now that `onSkillCast` fires wild-side: use the mini-battle kernel to rollout 2 actions and pick. | scripts/rsi/mini-battle.mjs + plug-in | High — RSI already ran this and found no lift (knife C, doc 17). Only worth retrying after Chebyshev judge (doc 10 §C) and element-apply (doc 13) land. | Potential ceiling lift; blocked on judge reward surface |

---

## 5. Expected gameplay impact

### If only Safe (S1–S5) lands
- **7 of 8 surveyed species gain their advertised passive on the wild side.** Encounter identity actually matches the fiction: a wild senlin hits harder on heavies and survives more poise-breaks; a wild lanbao builds frost and punishes with heavy consumes; a wild xingchen lays rifts you have to leave; a wild youling echoes you.
- **No AI "smarter"; AI *present*.** Players feel the species, not just the skill names.
- Judge baseline will shift (passives that were 0 now contribute). Expect `disciplined-hug` winrate to drift up (enemies become slightly scarier against kiters). RSI pack should re-score after merge.
- Combat variety index (current unofficial measure: distinct telegraph-kind → time-to-kill curves per species) should spread noticeably. Estimate +15–25% variance on same encounter composition before/after.

### If Safe + Medium lands
- AOE-dodge (M2) removes a long-standing floor-level "player wins by planting disc and holding" exploit. Expect player winrate to drop ~5–8% on SR/SSR encounters; low-tier encounters unaffected (gated to SR+).
- Priority-scored rotation (M3) is where the frame-data fields earn their keep. Expect enemies to time ults and heavies into exposed windows rather than firing them the instant meter fills. Combined with M4 species bias, each species' telegraph cadence becomes recognizable.
- Wild healers (M1) create a real "kill the healer first" target-priority fight that currently doesn't exist on the wild side.

### If Risky also lands
- Pack-peel (R1) is the single biggest change to how a 3-wild encounter feels — breaks the current "pick them off one by one while the others plink" pattern. High risk of frustration if peel is over-tuned; must cap concurrent peels and keep peel targets interruptible.
- Species-hooks table (R2) is the structural fix to §3 uniformity. Without it, every other fix is still bolted onto a mono-controller.
- 1-ply search (R3) only pays off after the judge/reward surface changes (doc 15 decision). Not worth re-running today.

### Order recommendation

1. **Ship S1–S5 as one changeset.** Pure additive, re-baseline the judge, update the archive.
2. **Then M4, then M3.** Table-driven bias before full priority rescore; smaller blast radius, catches most of the variety lift.
3. **Then M2.** AOE-dodge after the controller is smarter, so dodging emerges on top of better positioning rather than instead of it.
4. **M1 last in Medium tier.** Wild healers need the rest of the AI in place to be fun rather than annoying.
5. **R2 before R1.** Hooks table gives peel (R1) a clean place to live. R3 only if the judge changes.
