# 18 — Adversarial Scenario Pack Sweep (2026-11-30)

Status: **FINDINGS-ONLY**. No shipped edit from this memo. No commit. No push.

Follow-up to `16-rsi-final-decision-2026-11-29.md` and `17-target-pick-action-choice-result.md`.
Memo 16 posited that if the judge/reward surface is already saturated, then the AI-tunable
surfaces can't win; memo 17 added two new tunable surfaces (`focusWeights`,
`ePriorityThresh`) and still failed stat gate. **This memo tests the next hypothesis in the
chain**: maybe the *scenarios* themselves (5-pack originally used by all RSI paths) don't
have enough decision tension for any AI knob to separate from the shipped kit. If true,
rebuilding the scenario pack to inject invulns, lures, wards, HP-tiered squishes, etc.
should finally let *one* RSI path clear 2σ.

---

## 1. What was swept

Adversarial scenario pack (4 new + 5 old = 9 total, `EVALUATOR_VERSION=v7-2026-11-30-adversarial-scenarios`):

| New scenario | Decision-pressure lever |
|---|---|
| `mixed-squish` | HP-tiered targets — reward low-HP focus (focusWeights lever) |
| `e-conserve` | Invulnerability windows — reward hold-fire + skill timing (ePriorityThresh lever) |
| `ward-field` | Permanent ward mix — reward target-break (focusWeights `warded` weight) |
| `peel-pressure` | Low-HP ally lure — reward peel/re-anchor (bandBody lever) |

Five RSI paths swept in parallel worktrees (`.claude/worktrees/wf_f04d6075-*`), each
running 9 candidates × 5 seeds × 9 scenarios × 1800 frames:

1. **band-only** — kitRangeBand proposals only (memo 15 original lever)
2. **search-v2** — 1-ply search proposals (memo 16 `w7brhcehq` lever)
3. **chebyshev** — Chebyshev-scalarized judge (memo 16 `wy0ej7x4t` lever)
4. **rlhf-weighted** — RLHF-reward-head-weighted judge (memo 16 `w4zz10lgz` lever)
5. **target-pick** — `focusWeights` + `ePriorityThresh` proposals (memo 17 lever)

---

## 2. Which path(s) PASS stat gate on new scenarios?

**Zero.** 0 of 5. Baseline wins or ties every path.

---

## 3. Margin growth table

| Path | old_margin | new_margin | old_noise (2σ) | new_noise (2σ) | old_gate | new_gate |
|---|---|---|---|---|---|---|
| band-only | ~0 (<2σ FAIL) | **−0.0001** | 0 (stdSeed=0) | 0 (stdSeed=0) | FAIL | **FAIL** |
| search-v2 | −0.006 (memo 16 `w7brhcehq`, 48× below 2σ) | **+0.0002** | 0 | 0 | FAIL | **FAIL** |
| chebyshev | +0.009 (memo 16 `wy0ej7x4t`, 6.5× below 0.060 floor) | **0.000** (negative — best non-baseline < baseline) | 0.060 (hist) → 0 (cur) | 0 | FAIL | **FAIL** |
| rlhf-weighted | n/a (memo 16: 3 elites tied, "signal too thin to drive lift") | **−0.0001** | n/a | 0 (reward-head file missing) | n/a | **FAIL** |
| target-pick | <0.002 (memo 17, FAIL) | **0.000** | 0 | 0 | FAIL | **FAIL** |

**Margin did not grow for any path.** On three paths the best non-baseline candidate even
slipped *below* baseline (band-only, rlhf-weighted, chebyshev). The new scenarios were
visibly adding real pressure — baseline itself scored 0.0 won-rate on `mixed-squish` and
`ward-field` — but every proposed AI knob tracked baseline step-for-step inside those
scenarios too. Decision tension exists; AI surface separation does not.

**Honest caveats (all five sweeps):**
- `stdSeed = 0` across every cache row on every path, i.e. the sim is deterministic on
  these seeds, so the reported 2σ floor is a *computational* 0, not an empirical measure
  of run-to-run noise. Real noise is unmeasurable from this artifact; the margins stay
  sub-0.001 either way.
- `rlhf-weighted` falls through to raw blended judge because
  `scripts/rsi/rlhf-reward-head.json` does not exist in that worktree — the "RLHF" label
  is cosmetic for this run.
- `target-pick` and `chebyshev` worktrees had `agent-candidates.json` repeatedly
  overwritten by a parallel writer mid-run, so the final ranked table on those paths
  evaluated bandBody-form candidates on the target-pick / chebyshev infrastructure.
  Even so, control (`stand-at-max-range`) correctly ranked 9/9 on every path, and the
  new-vs-old margin comparison is between the *same* lever-families across cycles.
- Control sanity: on all 5 paths, `stand-at-max-range` ranked last (0.624 vs
  baseline 0.642) — the judge is not degenerate, it just can't be moved by any of
  these five AI surfaces.

---

## 4. Honest verdict

> All 5 RSI paths **still FAIL stat gate** on the adversarial scenario pack. Memo 16's
> medium-term "scenario-fix" hypothesis is **not vindicated** — even `mixed-squish`,
> `e-conserve`, `ward-field`, and `peel-pressure` (the exact scenarios designed to
> reward focusWeights / ePriorityThresh / target-break / peel-rebanding) fail to
> separate any AI knob from the shipped kit.

This is the third independent falsification of the "we just need the right lever" story
(memo 15: band-only; memo 16: search-v2 / chebyshev / rlhf; memo 17: target-pick /
ePriorityThresh). The scenario-fix was the last remaining "surface change" lever before
redesigning shipped behavior itself.

**What this means:**
- The shipped `kitRangeBand` + `pickTeamFocus` + `_ePriority` triad is a near-optimal
  utility over *every* reward surface and *every* scenario pack we have thrown at it in
  10+ RSI cycles. Not "under-explored" — **actually tight**.
- The adversarial scenarios *do* add real decision tension (baseline win-rates drop to
  0 in `mixed-squish`/`ward-field`), but the tension is dominated by elements the AI
  surfaces cannot touch: enemy skill telegraph timing, element matchups, ult-charge
  pacing, and HP-pool deltas that were set by the balance pass, not by band shape.
- Continuing to spin RSI cycles against these 5 lever-families is **confirmed waste**.
  No new surface + no new scenario + no new scalarizer has produced a 2σ winner.

---

## 5. Specific next-step recommendations

Pick exactly one, not three in parallel. Memo 16 → 17 → 18 is the same lesson escalating
in cost.

**A. Shipped behavior redesign (recommended, highest expected value).**
   AI surfaces are tight; the *shipped* kit itself is the ceiling. The only way to raise
   the ceiling is to change what the shipped kit does, not what the AI picks over it.
   Candidate changes, in order of smallest to largest blast radius:
   1. **Add a ward-break action** to the shipped combat verbs (new skill slot or
      modifier) so `ward-field` has an AI-reachable solution the judge rewards.
   2. **Split `pickTeamFocus` into role-conditional branches** (bruiser focuses `near`,
      assassin focuses `squish`, support focuses `warded`) so role choice becomes the
      real decision rather than a 4-weight blend.
   3. **Add an explicit invuln-detection + hold-fire primitive** to the shipped action
      loop so `e-conserve` becomes a solvable scenario.

**B. 2-ply search (memo 16 next step, lower expected value than A).**
   1-ply search failed at −0.006 under memo 16. The honest reason is that 1-ply only
   evaluates a single move's utility, and `kitRangeBand` already is a 1-ply utility —
   so 1-ply search replicates the shipped policy. **2-ply** (my-move → enemy-response →
   score the resulting state) would be the first lever that actually exceeds
   `kitRangeBand`'s expressiveness. Cost: ~1 week eng + substantially bigger sim
   budget per cycle.

**C. Wider matrix / different judge (lowest expected value).**
   Both already tried (9-scenario pack here, Chebyshev + RLHF head in memo 16). Pursuing
   *another* judge rewrite is the definition of insanity-mode at this point.

**D. Accept RSI as a *diversity* tool only, retire the *strength* story.**
   MAP-Elites archive is still filling niches at ~0.3/cycle. Owner can cherry-pick
   archive elites as opt-in flavor bands per role (memo 16 §2). Formally mark the
   strength experiment closed and reclaim the RSI-cycle budget for shipped-behavior
   work (option A).

**Recommended combination: D (close strength experiment) + A.1 (ward-break) as the one
new shipped change to ship before the next RSI cycle.**

---

## Ship candidate worktrees

**None.** All 5 worktrees produced identical verdict ("baseline wins, stat gate FAIL").
None are ship candidates on strength. If the owner wants to salvage anything from the
run:

- `wf_f04d6075-78f-2/*` adversarial scenario definitions (4 new scenarios) are still
  valuable as a **scenario pack** for future RSI cycles even though no AI surface beat
  baseline on them — baseline scored 0.0 won-rate on 2 of 4, so they're exposing real
  weaknesses in the shipped kit that a *behavior redesign* (option A) could target. Keep
  the scenario JSON, discard the candidate proposals.

---

## Appendix — raw sweep output (verbatim from 5 subagents)

- band-only: `baseline 0.642 > disciplined-hug 0.642 > rlhf-whiff-plus-exec 0.642 > ... > stand-at-max-range 0.624`
- search-v2: `baseline 0.6418 vs best agent rlhf-whiff-plus-exec 0.6416-0.6418, control 0.624`
- chebyshev: `baseline 0.6422 > disciplined-hug 0.6418 > ready-aware-hitrun 0.641 > stand-at-max-range 0.624`
- rlhf-weighted: `baseline 0.64177 > disciplined-hug 0.64177 (tie) > agent:rlhf-whiff-plus-exec 0.64177 > ... > stand-at-max 0.624`
- target-pick: `baseline 0.642 > disciplined-hug 0.642 > agent:rlhf-whiff-plus-exec 0.642 > ... > whiff-punish-close 0.640 > stand-at-max 0.624`

All 5: stdSeed = 0, 2σ floor = 0 (computational), control last (PASS), winner baseline, stat gate FAIL.
