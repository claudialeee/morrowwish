# 17 — Target-Pick + Action-Choice RSI Result (2026-11-29)

Status: **FINDINGS-ONLY**. No shipped edit from this memo. No commit. No push.

Follow-up to `16-rsi-final-decision-2026-11-29.md`. Memo 16's 2nd-order Adversary thesis
was: *positioning isn't the bottleneck, target-selection + action-choice are*. This memo
tests that thesis by wiring two new tunable surfaces (`pickTeamFocus.focusWeights`,
`_ePriority.ePriorityThresh`) and running one RSI cycle on them.

---

## 1. What was spec'd + wired

Spec: tunable-surface spec (inlined in session memo, not a standalone file).

### Surface 1 — `pickTeamFocus` focus weights
- Anchor: `public/cat-bond/js/battle.js:1714-1738` (`pickTeamFocus(prev)` scorer).
- Shipped change (worktree `.claude/worktrees/wf_13532d6c-034-2`):
  - Constructor default `this.focusWeights = { hurt:0.40, squish:0.20, near:0.20, warded:0.20 }`
    at `battle.js:251-254`.
  - Scorer line at `battle.js:1733` now reads `const w=this.focusWeights; return
    hurt*w.hurt + squish*w.squish + near*w.near + warded*w.warded;` (previously inline
    literals `0.40/0.20/0.20/0.20`).
  - Validation (loader): sum ∈ [0.999, 1.001]; each weight ∈ [0, 0.6].

### Surface 2 — `_ePriority` thresholds
- Anchor: `public/cat-bond/js/battle.js:1649-1655`.
- Shipped change:
  - Constructor default `this.ePriorityThresh = { powerMult: 1.15, heavyKinds:
    ['leap','pounce','dash','aoe','beam'] }`.
  - `_eHeavy`/`_ePowerful` at `battle.js:1656` now read `this.ePriorityThresh`
    (previously inline literals).
  - Validation (loader): `powerMult ∈ [1.00, 2.00]`; `heavyKinds` ⊆
    `{leap,pounce,dash,aoe,beam,projectile,melee}`, length 1–7, deduped.

### Evaluator plumbing
- `scripts/rsi/evaluator.mjs` (after `b.kitRangeBand = bandFn` at line 594): merges
  `ai.focusWeights` and `ai.ePriorityThresh` onto `b.*` with spread so partial overrides
  work and defaults survive.
- `scripts/rsi/propose.mjs` loader: validates weight sums / bounds / heavyKinds
  membership; skips `bandBody` probe when candidate is focus/action-only.
- `scripts/rsi/propose-worker.mjs`: mirrors loader + extends cache key with `fw/ep`
  fingerprints.

## 2. Shipped behavior preserved?

**Yes.** The new defaults match the previous hardcoded literals exactly
(0.40/0.20/0.20/0.20 and 1.15 + the 5-kind heavy set). With no override present, the
realized trajectory is byte-identical to pre-change behavior. `npm run check` and all 4
combat scripts (autofight, balance, squad, combat-matrix, combat-skills-visual) pass in
the worktree.

## 3. RSI cycle result

- 5 candidates proposed, ranked alongside baseline:
  - **Winner: `agent:focus-weights-squish-max`** — `focusWeights =
    {hurt:0.25, squish:0.40, near:0.15, warded:0.20}`. Picks soft targets first.
  - 2nd: `ePriority-no-wait` (tie).
  - Rest: `focus-weights-hurt-heavy`, `focus-weights-near-high`,
    `ePriority-save-for-execute`.
  - Control (`stand-at-max-range`): last, as expected.
- **Margin vs baseline:** +0.0004 (winner 0.357 vs baseline 0.357).
- **2σ noise floor:** 0.2683.
- **Stat gate:** **FAIL** — NOISE-SUSPECT. Margin is **0.15% of 2σ**. Do NOT apply.
- All three agent-focus / agent-action "winners" posted *identical per-scenario numbers*
  to baseline (hp%, ttk, dealt match to the decimal across every scenario), which means
  the new surfaces did not change the realized rollout at these operating points.

## 4. Honest verdict — did the 2nd-order Adversary thesis hold?

**REFUTED (at least on the current scenario pack).**

Memo 16's thesis was that target-pick + action-choice are the real bottleneck because
positioning is already near-optimal via `kitRangeBand`. Shipping those as tunable knobs
and sweeping them produced a margin **56× smaller** than the pure-band knives (band
layer best was 刀 A at +0.031, 34% of 2σ; this run is +0.0004, 0.15% of 2σ).

The *mechanism* fits: these knobs can't show daylight unless (a) multiple viable targets
coexist with different soft/hurt/near profiles and (b) E vs Q timing is actually
contested. The current 10-point × 5-seed × 5-scenario sweep doesn't force either
condition, so every variant collapses onto the baseline trajectory.

Combined with Memo 16's four FAIL verdicts (刀 C search, Chebyshev judge, RLHF, element
balance), this is the **fifth strength-axis attack to come in below the stat gate**.

## 5. If stat gate PASSED — ship path

N/A — gate FAILED. Worktree `.claude/worktrees/wf_13532d6c-034-2` preserved for later
inspection; **nothing merges to main from this cycle**.

## 6. FAILED — next hypothesis to try

The surfaces are wired correctly; the scenario pack is the limit. Before re-running
these knobs, the pack needs adversarial fixtures:

1. **3+ enemy mixed-squish scenarios.** Current pack mostly has 1 clear target; soft-vs-
   hurt preference never gets exercised.
2. **Forced E-conservation windows.** Enemy cadence that punishes burning E early vs
   saving it — current pack lets any E policy coast.
3. **Warded/reflect-mixed enemy sets.** The `warded` weight never fires if no enemy ever
   wards.

Only after that scenario upgrade should `focusWeights` / `ePriorityThresh` be re-swept.
Until then, this result joins the "below 2σ" pile.

## 7. Session-level update — did memo #16's medium-term path work?

**No — not on first attempt, for a mechanical reason, not a conceptual one.** Memo 16's
"next thing to try" was target-pick + action-choice. This memo wired and tested exactly
that. The result is the smallest margin observed in the entire RSI history
(0.15% of 2σ vs the 34% band-layer ceiling). The thesis isn't *disproven* — the knobs
simply have no decision surface to move on under the current scenario pack. Memo 16's
stance ("strength axis is maxed out on current reward surface") stands: we have now
exhausted 5 strength-axis vectors (positioning band, search, Chebyshev reward, RLHF,
target/action) at the gate.

**Recommended next move:** stop adding knobs. Build the adversarial scenario pack
(items 1–3 above) first. Re-sweep only after the reward surface has a reason to
discriminate.
