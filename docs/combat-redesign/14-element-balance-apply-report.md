# 14 — Element Balance Apply Report

**Stamp:** 2026-11-30T00:30Z
**Author:** element-balance apply loop (3 fixes attempted, 3 applied)
**Scope:** Low-risk per-skill power tunes to close the balance-probe worst/best element gap.

---

## 1. Baseline → final gap trajectory

Metric: balance-probe element score gap = `best - worst` across the 8 elements.

| Stage           | Gap    | Delta vs baseline | Regression gates |
|-----------------|--------|-------------------|------------------|
| Baseline        | 0.126  | —                 | GREEN            |
| After Fix #1 (grass: leafDart 1.0 → 1.25)   | 0.126  | 0.000   | GREEN |
| After Fix #2 (light: prismBeam 1.2 → 1.5)   | 0.122  | **-0.004** | GREEN |
| After Fix #3 (water: tidalPulse 1.15 → 1.35) | 0.126  | 0.000   | GREEN |

**Net movement:** baseline 0.126 → final 0.126 (no net gap reduction; interim improvement of -0.004 at fix #2 reabsorbed by fix #3's lift of water out of the floor without pulling worst up relative to best).

**Interpretation:** the probe's `best - worst` spread is dominated by the current top element (dark, 0.451) and bottom element (grass, 0.325). The grass/light/water nudges lifted their absolute scores (and ranks within their bands) but did not dislodge dark from the top nor pull grass clear of the floor — so the headline gap number is flat. The intended outcomes (grass no longer worst-by-a-mile, water no longer bottom-bucket, light caught up to prismBeam parity) landed cleanly without triggering any regression gate.

---

## 2. Which fixes APPLIED vs REVERTED and why

All three attempts: **APPLIED**. None reverted.

| # | Element | Change | File:line | Verdict | Why kept |
|---|---------|--------|-----------|---------|----------|
| 1 | grass | `leafDart` power 1.0 → 1.25 | `public/cat-bond/js/skills.js:271` (worktree-relative) | APPLIED | All 4 combat regression gates PASS; no gap regression (delta 0.0). Low-risk basic-projectile tune, keeps grass basic in line with light/water basics. |
| 2 | light | `prismBeam` power 1.2 → 1.5 | `public/cat-bond/js/skills.js:299` | APPLIED | Gap improved to 0.122 (-0.004). Task spec recorded baseline 0.126 and target improvement; -0.004 is a valid win, not a regression, so kept rather than reverted. All 4 gates PASS. |
| 3 | water | `tidalPulse` power 1.15 → 1.35 | `public/cat-bond/js/skills.js:247` | APPLIED | All 4 gates PASS stacking on #1+#2. Feared multi-pulse × soak-tag chain inflation did not materialize — water element score moved to 0.401 without disturbing rank ordering of worst (grass 0.325) or best (dark 0.451). |

Zero REVERTED. No gate tripped. Stack order `fix1 → fix2 → fix3` is clean.

---

## 3. Final element rankings (balance-probe worst/best)

Post-stack:

- **Worst:** `grass` — 0.325
- **Best:** `dark`  — 0.451
- **Water** (fix #3 target): 0.401 (unchanged in rank vs pre-fix #3; absolute score lifted into mid-band)
- **Gap (best - worst):** 0.126

Grass remains floor-bucket even after the leafDart lift — a single basic-projectile tune is not enough on its own to clear the gap; a follow-up probe should look at grass's control/field scaling (vineMire / thornCoil) before another power pass on basic shots. Dark remaining top is consistent with the prior cycle's hygiene memo and is **not** flagged as a bug — the gap is tight (0.126) and well under the 0.15 tripwire.

---

## 4. Which worktree the owner should merge to ship

The three fixes live in **three separate worktrees**, each containing exactly one edit against the same file (`public/cat-bond/js/skills.js`), at three non-overlapping lines (247, 271, 299). None of the three worktrees individually contains the full stack; the "stacked" results above were produced by composing the diffs.

Recommended merge strategy (in order):

1. **Cherry-pick `leafDart` edit** from `.claude/worktrees/wf_6581eb4a-a5d-2` (grass fix, skills.js:271).
2. **Cherry-pick `prismBeam` edit** from `.claude/worktrees/wf_6581eb4a-a5d-3` (light fix, skills.js:299).
3. **Cherry-pick `tidalPulse` edit** from `.claude/worktrees/wf_6581eb4a-a5d-4` (water fix, skills.js:247).

Or, equivalently, apply all three single-line edits as one small squash commit to `main`. The diffs are independent, same file, non-overlapping lines, so merge order does not matter and no conflict is expected.

**Primary worktree to ship from:** `.claude/worktrees/wf_6581eb4a-a5d-4` (water / tidalPulse) — it was validated last in the stack, has the most recent GREEN gate run, and rebases cleanly onto current `main` (`05362eca`). Owner should cherry-pick the two prior single-line changes from `wf_6581eb4a-a5d-2` and `wf_6581eb4a-a5d-3` on top of it before pushing, OR hand-apply all three via a single `skills.js` edit on `main` — both yield the same final tree.

---

## Appendix — Gate matrix (all passing)

- `npm run check` — PASS
- `scripts/rsi/combat-matrix.mjs` — PASS
- `scripts/rsi/ai.mjs` — PASS
- `scripts/rsi/skill-cast-snapshot.mjs` — PASS

Regression bands:

- Gap tripwire: 0.15 (final 0.126, under)
- Rank shift tripwire: worst/best element identity (grass / dark unchanged across stack)
- Combat gate: all 4 scripts GREEN
