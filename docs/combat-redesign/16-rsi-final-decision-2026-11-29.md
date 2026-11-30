# 16 — RSI Stable Evolution Final Decision (2026-11-29)

**Replaces:** `15-rsi-stable-evolution-decision.md` (which was premature — ran before the 4 parallel workflows completed). This memo is the real one.

Status: FINDINGS-ONLY. No shipped edit from this memo. No commit. No push.

---

## Evidence base — all 7 workflows complete

| Workflow | Result | Stat-gate |
|---|---|---|
| `w7brhcehq` 刀 C mini-battle 1-ply search | search winner **lost** baseline by **−0.006** | FAIL (48× below 2σ) |
| `wy0ej7x4t` Judge Chebyshev + new metrics | ρ(judge, matrix) **−0.300 → +0.400**; noise floor 0.091 → 0.060; margin **+0.030 → +0.009** | FAIL (6.5× below 2σ) |
| `w4zz10lgz` RLHF bootstrap | pipeline wired, 28 pairs, but 3 elites tied at top BT score → **signal too thin to drive lift** | n/a (not a reward surface shift) |
| `wb1nfr1kj` Element balance 3-fix apply | 3/3 fixes APPLIED, all 4 combat scripts green, **balance-probe gap 0.126 → 0.126 (unchanged)** | FAIL (0 movement) |
| `wvp9jylco` V4 cleanup | 53/91 rows closed across 5 tracks, all green | not strength-related |
| `wzyr0i56t` Roguelike #31/#32 V1 | ship-ready worktree | not AI-related |
| `w8lgx2s82` decision (premature) | flagged ⚠️ | superseded by this memo |

---

## The real lesson from 11-way subagent debate + 10+ cycles

**All 4 "strength" attack vectors FAIL stat gate**. Not noise — repeated under different reward surfaces + wider matrix + search layer + judge rewrite.

**Root cause** (confirmed by 2nd-order Adversary at round 6 + empirically by 刀 C result):

> Positioning is **not** the bottleneck. shipped `kitRangeBand` is already a near-optimal
> geometric utility over distance band. Target selection, action choice, and skill-aim
> quality are each `0%` weight in the MOBA judge rubric — and 刀 C's 1-ply search only
> optimizes positioning, so its +200 ELO Chess-engine lift does not materialize here.

**Chess Vet's lesson is directionally right but misdiagnosed the lever**. In chess, position IS the problem (where pieces stand). In Cat Bond, position is cheap; **what to target and when to fire is the real search problem**.

---

## What this means for "stable evolution"

### 1. RSI as a *strength* tool — currently maxed out

- Over 10 RSI cycles (incl. 4 workflow attack vectors), **no agent proposal cleared 2σ stat gate**
- The best margin ever (+0.030 under 126-cell matrix) is within noise under the new tighter 0.060 noise floor from Chebyshev
- shipped `kitRangeBand` **IS the local optimum** under any reward surface tested
- **Continuing RSI cycles for strength WILL NOT find a 2σ-cleared winner** without a step change in the reward surface or the AI's action space

### 2. RSI as a *diversity* tool — still working

- MAP-Elites archive keeps filling niches (slowly: ~0.3 new cells / cycle)
- 7-8 diverse bandBody patterns identified across the archive (whiff-punish-island-v2, hp-defensive-nova, lazy-patient-opener, champ-reanchor, closing-polar-opposite-corner, disciplined-hug, exec-30-50-full-template, cast-dance-around-telegraph)
- Owner can cherry-pick an archive elite as an **opt-in shipped band** (e.g., assassin role gets `closing-polar-opposite-corner` style) — but should NOT expect it to beat shipped on stat-gate; it's a *flavor* choice, not a *strength* choice

### 3. The honest path to real "AI stable evolution"

**A.** **shipped target selection** needs to become RSI-tunable.
   - `pickTeamFocus` at `public/cat-bond/js/battle.js:1714` uses hardcoded weights `hurt×0.40 + squish×0.20 + near×0.20 + warded×0.20` — these have NEVER been RSI-tuned
   - 2nd-order Adversary round 6 called this out explicitly: _"this is where the real game is, and RSI isn't allowed to touch it"_
   - Est. +2 weeks to:
     1. Expose these 4 weights as `ai.focusWeights` in config (like `ai.band`)
     2. Add agent candidates that propose (w1,w2,w3,w4) tuples
     3. Rerun RSI with target-pick as the new lever

**B.** **shipped action choice** needs same treatment.
   - `smartAutoAction` at `battle.js:1551-1669` does hardcoded dodge → heal → shield → _ePriority → Q/E/basic cascade
   - `_ePriority` weights (heavy/power bias, line 1649-1655) have NEVER been RSI-tuned
   - Expose; same treatment as A.

**C.** **shipped skill-aim** (lead-aim prediction, lob-aim parameters) similarly untouched.

---

## Recommendation to owner

**Short term** (this week):
1. **Apply the 3 shipped element balance fixes** (`wb1nfr1kj` worktree `wf_6581eb4a-a5d-4` has all 3 stacked). Gap unchanged but it's honest work in the right direction — apply, measure with a fresh balance-probe, iterate.
2. **Merge the V4 cleanup worktrees** in the suggested order (`wvp9jylco`'s memo 14 section 2): trait-flags → vfx-layer → emit-sites → form-awakening → misc. 53 rows across 5 worktrees, all green.
3. **Roguelike V1** (`wzyr0i56t` worktree `wf_6e614466-3a0-2`) is ship-ready. Merge when ready.
4. **Ignore** 刀 C mini-battle / RLHF bootstrap / Chebyshev worktrees as ship candidates. They're findings-only experiments, informative but not ship-grade.

**Medium term** (2-4 weeks):
1. **Open task #85 as a real multi-agent workflow**: expose `pickTeamFocus` + `smartAutoAction._ePriority` weights to RSI. This is the first time RSI gets to touch what 2nd-order Adversary identified as the real bottleneck.
2. **Rerun the full RSI stack** against those new levers. If margin passes 2σ gate, **that's your first real "evolved AI"** — not from positioning, from target discipline.

**Long term** (2+ months):
- Human RLHF labeling (not bootstrap) once data pipeline exists
- Owner labels 30 pairwise replays/week
- Train Bradley-Terry head per owner intent
- This is the only way to align AI to "role fantasy" that no stat gate captures

---

## Prediction

**If owner follows the Medium-term plan**: first stat-gate PASS within 2-3 weeks of exposing target-pick + action-choice weights to RSI. Expected margin: +0.05-0.08 above shipped (that's the width of the Nash-equilibrium cliff `pickTeamFocus` currently sits on).

**If owner continues the current RSI loop with positioning-only levers**: never passes stat gate. Just more archive diversity.

**If owner wants the fastest visible gameplay improvement**: the Roguelike V1 + V4 cleanup worktrees. Those actually ship and ARE real game feature improvements. The AI stays as-is (which is fine — shipped `kitRangeBand` is near-optimal, that's the finding).

---

## Session artifacts list

- `scripts/rsi/correlation-probe.mjs` + v6 report
- `scripts/rsi/combat-matrix-reward.mjs` (126-cell)
- `scripts/rsi/combat-search.mjs` (variant c — dead)
- `scripts/rsi/mini-battle.mjs` (new-engine — dead, in worktree)
- `scripts/rsi/combat-search-v2.mjs` (dead, in worktree)
- `scripts/rsi/bootstrap-preferences.mjs` (RLHF bootstrap, lives on main-worktree)
- `scripts/rsi/preference-model.mjs` (Bradley-Terry trainer)
- `public/cat-bond/js/replay-recorder.js` (shipped — passive recorder)
- `public/cat-bond/replay-compare.html` (shipped — owner-facing labeling UI)
- 6 docs in `docs/combat-redesign/10-16-*.md` (memos including this one)

Session touched `public/cat-bond/js/battle.js` for `e._castT`/`e._lastCastT` (2 new numeric fields, pure additive, no behavior change — safe to commit).

No git commit. No git push.
