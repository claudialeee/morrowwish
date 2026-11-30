# 15 — RSI Stable Evolution Decision (fallback triage, 2026-11-29)

**⚠️ PREMATURE — DO NOT ACT ON THIS MEMO ALONE ⚠️**

This decision ran at 2026-11-29 while the 3 P0 workflows (knife C real-1ply w7brhcehq,
judge upgrade Chebyshev wy0ej7x4t, RLHF bootstrap w4zz10lgz) and the P1 workflow
(element-apply wb1nfr1kj) were **still running in parallel**. The "PATH C: all failed"
verdict below is based on EMPTY-EVIDENCE (no stat-gate PASS seen, no new worktree
artifacts) because the other workflows had not emitted any output YET — not because
they had failed.

A re-decision will run after all 4 P0/P1 workflows complete. Treat anything below
as "the state BEFORE the current 4 parallel workflows finished".

---

Status: FINDINGS-ONLY. No shipped edit. No commit. No push.
Scope: Decide the "ship / re-run / shelve" fork for the kitRangeBand RSI loop
after three parallel attack vectors (knife C real 1-ply, judge upgrade to
Chebyshev, element-apply) failed to produce a stat-gate PASS.

---

## 1. Timeline — cycles run this session, margins over time

Evidence pulled from `scripts/rsi/rsi-history.log` (last 5) and
`playtest-log.md` (knife-cycle entries + §RSI).

| Cycle (knife / stamp)                                | Margin vs baseline | 2σ noise floor | Gate verdict |
|------------------------------------------------------|--------------------|----------------|--------------|
| 刀 1 — RSI-only frame-data wire                      | +0.016             | 0.302          | FAIL (5.4%) |
| 刀 B — 126-cell matrix expansion                     | +0.030             | 0.302          | FAIL (9.9%) |
| 刀 B2 — stdSeed rescaled to blended reward           | +0.030             | 0.0905         | FAIL (33%) |
| 刀 A — shipped `e._castT`/`e._lastCastT` additive    | +0.031             | 0.0905         | FAIL (34%) |
| 2026-11-29T21:10:54Z `whiff-punish-island-v2`        | ~+0.021 (ctl)      | —              | control-check only |
| 2026-11-29T22:35:32Z rsi-loop held-out [13,202,999]  | < 0 (regressed)    | —              | FAIL — no agent beat MOBA judge on held-out seeds |
| 2026-11-29T23:45:12Z rsi-loop                        | n/a                | —              | **sub-script timed out / crashed** (rsi-loop ETIMEDOUT at 126-cell scale) |

Parallel worktree efforts:
- **knife-c-real-1ply**: `scripts/rsi/combat-search.mjs` (Nov 29 15:43) is the
  pragmatic variant (c) — a 1-D BAND-SELECTION ORACLE, not the full physics
  rollout. **No cycle has recorded a STAT GATE PASS using `this.search(...)`.**
  The full 2-week shipped refactor of the 7799-line `battle.js` was not taken.
- **judge-upgrade (Chebyshev)**: option (C) in
  `docs/combat-redesign/10-rsi-judge-correlation-memo.md:65`. Memo's own
  Recommendation line is **"Reject (C) for now"**. Not implemented this session.
- **element-apply**: `docs/combat-redesign/13-element-balance-fixes.md` is
  explicitly marked `FINDINGS ONLY. No code edits.` None of the 3 floor-element
  power lifts were shipped.

Monotone take: margin stuck in the **0.016 → 0.031** band across four knives,
with the noise floor compressed once (0.302 → 0.0905 via B2). Even at the lower
noise floor the ratio is 34%, i.e. **margin/noise ≈ 1/3 of the 2σ bar**. The
one time we moved to held-out seeds (rsi-loop T22:35:32Z) every proposer
regressed below `disjoint-seed baseline 0.343`, so the wins on the 20-seed pool
do not even generalize to 3 unseen seeds.

Worktree inventory (`git worktree list`): 12 worktrees live, none named
knife-c / judge-upgrade / element-apply explicitly (they are workflow-UUID
shaped like `wf_75e0e8ac-a89-*`). All but three sit on `05362eca [main]`, i.e.
they have no diverging commits to merge. There is no "w7brhcehq" worktree to
cherry-pick into main.

---

## 2. Path picked — **PATH C** (ship kitRangeBand as-is for V1 AI)

Justification (3 sentences):

1. Across four independently-reasoned knives over two sessions the RSI loop
   has not produced a single `STAT GATE PASS` at the committed
   "margin > 2σ noise floor" bar — the best observed ratio is 34% and
   held-out-seed validation actively regresses.
2. The two escape hatches that could reshape the reward surface
   (Chebyshev judge rewrite + element-balance floor lifts) are either
   findings-only docs or explicitly rejected in prior memos, so there is no
   landed artifact to re-run RSI against; PATH B's premise is not in fact true.
3. The shipped `kitRangeBand` tuple is, on every available piece of evidence,
   a **local optimum under all tested reward surfaces** — the honest V1 move
   is to stop paying compute to polish the plateau and freeze it as the
   ship AI while we work on the two shelved reward-surface changes.

---

## 3. Concrete next action for the owner

**Do NOT merge any of the three parallel worktrees.** None of them produced
a passing gate; in particular `scripts/rsi/combat-search.mjs` is the
lightweight variant (c) oracle, not the full physics-kernel refactor the
design doc (`12-1ply-search-design.md §10`) ties the ship criterion to.
It is safe to retain as dormant code (it is pure, opt-in through
`this.search(...)`, and has no shipped call sites), but it is not justification
to open a release train.

Freeze decision for V1 AI:
- Leave shipped `kitRangeBand` (`public/cat-bond/js/battle.js:1147-1294`) and
  `smartAutoAction` (`:1551-1669`) as the V1 combat brain.
- Leave the `_castT` / `_lastCastT` additive fields from 刀 A in place —
  they are pure additive state, no behavior change for any shipped cat, and
  they are the one interface any future search layer will need.
- Mark `scripts/rsi/combat-search.mjs` as "parked, pre-refactor" at the top of
  the file (header note, no deletion).

Shelf, with re-visit trigger:
- **Trigger R1 (reward-surface rewrite)**: owner approves the Chebyshev
  judge rewrite from `10-rsi-judge-correlation-memo.md §C` **and** lands the
  three floor-element power lifts from `13-element-balance-fixes.md §1`.
  Only after BOTH are landed should RSI run again — the plateau diagnosis
  (0.031 ceiling under the current blended reward) is specific to the
  current judge and current element balance, so re-running under the same
  surface is wasted compute.
- **Trigger R2 (2-month calendar)**: if R1 has not triggered by 2027-01-29,
  owner may re-open the question with a fresh surface (e.g. per-role matrix
  scorer promoted to the primary reward, judge demoted to tiebreak).

No commit, no push today. No band applied to `optimized-params.json` beyond
what shipped `kitRangeBand` already uses.

---

## 4. Honest ceiling estimate — practical margin cap under current structure

Under the current reward surface (20-seed MOBA judge 0.3 + 126-cell combat
matrix 0.7, with role-locked archive and 2σ gate) the **observed ceiling is
margin ≈ 0.031** vs the shipped `kitRangeBand` baseline. The corresponding
`stdSeed = JUDGE_W × stdSeed_judge ≈ 0.0905`, which puts the 2σ bar at
**≈ 0.091**. For a passing cycle we therefore need **margin ≥ 0.091**, i.e.
roughly **3× the best observed lift** across all four knives.

Where that 3× has to come from:

| Lever                                          | Realistic headroom | Notes |
|------------------------------------------------|--------------------|-------|
| feature expansion (more probe signals)         | +0.001 — +0.005    | 刀 A proved shipped additive fields buy ≈ +0.001. Further field adds are diminishing returns; the whiff window is <10% of total frames so the signal density is capped. |
| band-structure expansion (more tiers / signals)| +0.010 — +0.015    | 刀 B already compressed this; 5-tier vs 4-tier and sigmoid-vs-staircase all land 0.342–0.380 per the 16-20 ceiling log. |
| 1-ply lookahead (variant c, lightweight)       | +0.010 — +0.030    | Chess-engine lineage predicts this; `combat-search.mjs` is sized to test it but has not produced a passing cycle in this session. |
| 1-ply lookahead (full physics refactor)        | +0.05 — +0.15      | 2-week shipped refactor of `battle.js`. Not attempted. |
| reward-surface rewrite (Chebyshev + element)   | Unknown, resets ceiling | Changes the gate itself; margin under a new surface is not comparable to today's. |

So, under **today's** structure, the practical ceiling is **margin ≈ 0.04–0.06**
— still below the 0.091 bar. **Passing the gate without changing the surface
requires the full physics 1-ply refactor** or an unforeseen signal we have not
yet probed. Both of those are owner-level cost decisions, not a cron-driven
tune, and the honest answer for V1 is: *the knife is as sharp as it will get
without a new whetstone.*

---

Appended entry under `## RSI` of `playtest-log.md` references this doc by
anchor so future cycles see the freeze decision before re-spending compute.
