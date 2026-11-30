# RSI judge correlation memo — 2026-11-29

Owner-facing single page. Everything below is reproducible via
`node scripts/rsi/correlation-probe.mjs`.

## The number

**Spearman ρ(RSI MOBA judge, combat-matrix ship gate) = −0.300**
(n = 5 archive elites with stored judge scores)

Thresholds pre-registered before the probe ran:
- ρ > 0.7 → judge is a faithful proxy. Keep.
- ρ < 0.4 → judge is a different game. Replace.
- 0.4 ≤ ρ ≤ 0.7 → noisy proxy; findings only; owner decides.

Result: **ρ = −0.300 → REPLACE**. Not noise — actively anti-correlated.

## The table

| judge rank | id                                  | judge | matrix | gap     |
|-----------:|-------------------------------------|------:|-------:|--------:|
| 1          | agent:exec-30-50-full-template      | 0.380 | 0.916  | +0.537  |
| 2          | agent:hp-defensive-nova             | 0.376 | 0.871  | +0.495  |
| 3          | agent:champ-reanchor                | 0.370 | 0.852  | +0.482  |
| 4          | agent:lazy-patient-opener           | 0.303 | 0.908  | +0.604  |
| 5          | agent:closing-polar-opposite-corner | 0.278 | 0.930  | +0.653  |
|            | (shipped baseline — no override)    |   —   | 0.912  |    —    |

Lowest judge scorer is the best on the matrix. Shipped baseline essentially ties
the archive winner on the matrix. The 11% RSI gain (baseline 0.342 → champion
0.380) does not correspond to real combat-matrix improvement.

## What this means

1. **RSI findings are not ship-ready signal.** Applying any of the archive's
   bandBody winners to shipped `kitRangeBand` would likely regress the gate the
   owner actually watches. Owner's 2026-11-28 findings-only directive was correct.
2. **The judge has a Nash equilibrium elsewhere.** The `pass_kiter` post-hoc
   penalty in `evaluator.mjs:80` is a smoking gun — RSI found a loophole, got
   patched, and is now sitting on the patched surface. 35+ cycles of tuning on a
   mis-specified contract.
3. **The framework debate (Intent-first / Utility AI / BT / decomposition) is
   irrelevant** until the judge correlates with ship. All 11 subagent rounds
   argued about the organ while the measurement was wrong.

## Three options

### (A) Replace RSI judge with combat-matrix (Red Team pick)
- Cost: ~2–3 days. Adapt `simCell` to take a candidate bandBody and sweep
  7 kinds × 6 builds × 3 seeds; return the 0.50/0.20/0.30 blend as the reward.
  Delete `mobaGroundTruthJudge`. Wipe archive, start fresh.
- Benefit: every RSI cycle from here on moves the owner-visible gate.
- Risk: matrix was designed as pass/fail invariant; using it as continuous
  reward may Goodhart its own way (e.g., trivial cells over-represented).
  Mitigation: keep the pass-floor assertions as hard gates on winner apply.

### (B) Ship nothing. Keep findings-only. (Owner's current stance)
- Cost: zero code. Keep running the cron for diversity exploration, but mark
  all judge-winner "+11%" claims as **non-applicable to ship**.
- Benefit: no regression risk; evaluator stays stable.
- Downside: RSI continues spending compute optimizing a surface that doesn't
  move the gate. Pure findings archive for later reference only.

### (C) Fix judge in place (Mechanism Designer pick)
- Cost: ~1 week. Replace linear scalarization with Chebyshev; delete
  `output`/`efficiency`; add `priority_hit_rate`, `whiff_punish_rate`,
  `frame-advantage` first-class metrics; add 30 owner-labeled replay pairs/week
  as RLHF head.
- Benefit: judge becomes a better contract; archive re-converges on a
  spec that includes what previous rounds missed.
- Risk: new Goodhart surface; owner labeling pipeline overhead.

## Recommendation

**(A) + (B) in sequence**: ship (B) today (do nothing to game code — status quo
honored). Spend ~2 days on (A) over the next cycle if owner approves — it's
the smallest change that converts RSI from research-grade to ship-signal.
**Reject (C) for now.** Fixing a judge whose correlation to ship is **−0.3** is
putting lipstick on the wrong pig — until the matrix is the north star, every
judge-rubric tweak just invents a new Nash equilibrium.

## Caveats / what I'm NOT claiming

- n = 5 is small. ρ could be anywhere from −0.6 to +0.2 under re-sample noise;
  the sign flip to +0.7 would require 7 of 5 candidates to invert rank, which
  is not possible. The **magnitude** is uncertain, but the "not faithful"
  direction is robust.
- Only fighter build × seed 42 for the matrix side. A full 6-build × 3-seed
  sweep might partially rehabilitate the judge. 2-day follow-up probe.
- This measures positioning fidelity, not target-pick / action-choice quality
  — because the matrix itself doesn't measure those either. The 2nd-order
  Adversary's larger point (shipped target-pick weights are hardcoded) stands
  independent of this probe.

## Next action (gated on owner yes/no)

If you reply "run A" → I start on the matrix-reward swap (2–3 days,
findings-only until it passes a smoke run).
If you reply "stay with B" → I kill all step-2/step-3 shipped-code work,
keep RSI findings-only, and the frame-data audit (#95) continues in parallel.
If you reply "none of the above" → no action.
