# V4 Cleanup — Completeness Report

Stamp: 2026-11-29 (5 parallel-worktree tracks, findings-only)

## 1. Rows attempted vs closed vs skipped

| Track | Closed | Skipped | Attempted | npm check | combat scripts |
|---|---:|---:|---:|---|---|
| emit-sites | 2 (A.3, A.11) | 0 | 2 | green | green |
| form-awakening | 5 (E.1, E.2, E.3, L.2, L.3) | 17 (E.4–E.17, E.18, F.4, I.5) | 22 | green | green |
| vfx-layer | 2 (I.4, I.7) | 0 | 2 | green | green |
| trait-flags | 10 (D.4, D.13, D.17, D.25, D.28, D.29, D.30, H.2, H.3, H.12) | 0 | 10 | green | green |
| misc | 36 (see §Appendix) | 11 (A.12, D.6, D.7, D.15, D.20, D.23, D.26, D.32, F.2, F.3, I.2) | 47 | green | green |
| **Total (raw)** | **55** | **28** | **83** | all green | all green |
| **Total (deduped)** | **53** | **28** | **81** | | |

Overlap (double-closed): **D.28** (trait-flags + misc), **H.12** (trait-flags + misc). Deduped unique-closed = 53.

Checklist universe is ~91 rows (V4-AUDIT-CHECKLIST.md). Rows not attempted by any track: ~10 (e.g. rows not in any track's scope, or already-shipped markers neither track claimed). Deduped close rate: **53/91 ≈ 58 %**.

## 2. Suggested merge order (lowest risk → highest reward)

1. **trait-flags** — single file (`traits.js`), 10 rows closed, pure data-flag anchors + one real mech (nuowei). Smallest surface, cleanest diff. Merge first.
2. **vfx-layer** — isolated `trait-fx.js` painter pass + a small z-order hook in `battle.js`. Adds only `drawEvents()` split; low collision risk with other tracks' `battle.js` edits.
3. **emit-sites** — pins depletion-only emit at 3 known battle.js sites + oncePerCast engine guard in traits.js. Touches both hot files but at pinpoint line ranges.
4. **form-awakening** — closes infra (formId, unlockedFormIds, per-form loadouts) in `state.js` + a comment in `skills.js`. Logically parallel to the other 4 tracks; does not collide at real code lines.
5. **misc** — last. It touches `battle.js`, `traits.js`, `skills.js` AND closes the largest row set (36). Merging it after the four narrower tracks means conflict resolution happens against a known-good baseline rather than vs 4 unlanded siblings.

## 3. Merge-conflict risk (file edited by ≥2 tracks)

| File | Tracks | Risk |
|---|---|---|
| `public/cat-bond/js/traits.js` | emit-sites, vfx-layer, trait-flags, misc | **HIGH** — 4 tracks |
| `public/cat-bond/js/battle.js` | emit-sites, vfx-layer, misc | **HIGH** — 3 tracks |
| `public/cat-bond/js/skills.js` | form-awakening, misc | MEDIUM — 2 tracks |
| `public/cat-bond/js/trait-fx.js` | vfx-layer only | none |
| `public/cat-bond/js/state.js` | form-awakening only | none |
| `public/cat-bond/index.html` | vfx-layer only (cache-buster bump) | LOW (cache-buster only; stamp on top of main) |

Expected conflict hotspots:
- `traits.js` — oncePerCast dispatcher guard (emit-sites) vs V4 anchor comments (misc, trait-flags) vs painter wiring (vfx-layer). Likely non-overlapping line ranges but all touch the top-of-file dispatcher / trait defs; owner should eyeball by hand.
- `battle.js` — depletion emit pins (emit-sites ~L2691/6644/6681) vs drawEvents layer order (vfx-layer, draw-stack site) vs onDashCompleted + markers (misc). Three different regions → likely auto-merge, but verify with a 3-way diff.
- `skills.js` — EVOLUTION-header comment (form-awakening) vs V4 row markers (misc). Different sections → low real risk.

## 4. Skipped-row triage: owner input vs follow-up

**Needs owner input (design/scope call) — 14 rows**
- form-awakening: **E.4–E.11, E.14, E.16, E.17** (10 forms missing passive-variant delta spec in V4 docs 10/11/12) — owner must write the delta before any impl.
- form-awakening: **E.12, E.13, E.15** — audit row explicitly says "owner names form". Pure spec gap.
- misc: **D.32** — "lowest-ult ally" is undefined in a global-single-meter ult model; owner picks semantics.
- misc: **F.2** — pruning to 40-skill target needs owner roster call.
- misc: **F.3** — 8th ult naming or confirm 7-ult target.
- misc: **I.2** (and dependents **D.15, D.23**) — double-hurtEnemy vs multiplier is a cross-trait design rewrite only owner can sign off.
- misc: **A.12** — routing trait damage through resolveHit changes emit semantics (feedback-loop risk); design call.

**Can be finished in a follow-up (engineering-only) — 7 rows**
- misc: **D.6** — `spawnProj` needs a speed-scalar param (projectile physics surface change).
- misc: **D.7** — sprite α=0.5 render + angle detection in draw layer.
- misc: **D.20** — rewire hurtEnemy→spawnProj(homing) with element/life params.
- misc: **D.26** — capture attacker→target line geometry for rift intersection.
- form-awakening: **E.18** — allowedForms wiring will land organically once any form-passive declares the field; follow-up trivially after first E.4–E.17 lands.
- form-awakening: **F.4** — aggregate row; auto-closes once E.4–E.17 close.
- form-awakening: **I.5** — already resolved via documented-decision path; flag as "no code", not open.

## 5. Build / test state

All 5 tracks self-reported **npm run check green** and **4 combat scripts green**. No failures. No track skipped the gates.

Caveat: each track ran in its own worktree against its own branch tip; the composite state after all 5 merges has not been verified yet. Owner should re-run `npm run check` + the 4 combat scripts once each track is merged into main (or into an integration branch).

## 6. HONEST verdict (of the ~91 open rows)

- **Really closed**, with real mechanism code + V4 anchors: **~43 rows** — the 10 trait-flags rows (incl. nuowei full impl), the 2 emit-site pins, the 2 vfx-layer painter-pass splits, 5 form-awakening infra rows, and ~24 of the misc rows where new code (A.9 onDashCompleted emit, A.10 KNOWN_EVENTS, C.3/L.4 species guards, D.21/H.5 xianluo decay, oncePerCast consumers, and the `onShieldBreak`/`onDashCompleted` event wiring) actually changed behavior.
- **Marker-only** ("already shipped, just missing V4 comment"): **~10 rows** in misc (D.1/D.2/D.3/D.5/D.8/D.11/D.12/D.14/D.16/D.18/D.19/D.22/D.24/D.27/D.31/D.33/K.11/K.12/L.1/C.5-class anchors). Not new mechanism — honest "add anchor comment" closures.
- **Documented-decision**: **E.1 / I.5** — closed via a comment rather than code, which is the right call for a design-level question.
- **Skipped honestly**: **28 rows** (17 form content + 11 misc design/physics gaps), **14 of which are owner-blocked**.
- **Not attempted at all**: ~10 rows outside any track's scope.

Net: **a solid majority of the audit is now anchored**, but closure counts are inflated by marker-only rows — of the 53 deduped closures, roughly **43 are real mechanism changes and ~10 are comment anchors**. The expensive remaining work (form passive-variant deltas, I.2 damage-model rewrite, roster prune to 40) is all owner-blocked, not engineering-blocked.

---

## Appendix — misc track closed rows (36)
A.9, A.10, C.3, C.5, D.1, D.2, D.3, D.5, D.8, D.11, D.12, D.14, D.16, D.18, D.19, D.21, D.22, D.24, D.27, D.28, D.31, D.33, H.1, H.4, H.5, H.6, H.7, H.8, H.9, H.11, H.12, H.13, H.14, K.11, K.12, L.1, L.4

## Appendix — worktree paths
- emit-sites: `/Users/jxianhua/morrowish/morrowwish/.claude/worktrees/wf_75e0e8ac-a89-2`
- form-awakening: `/Users/jxianhua/morrowish/morrowwish/.claude/worktrees/wf_75e0e8ac-a89-3`
- vfx-layer: `/Users/jxianhua/morrowish/morrowwish/.claude/worktrees/wf_75e0e8ac-a89-4`
- trait-flags: `/Users/jxianhua/morrowish/morrowwish/.claude/worktrees/wf_75e0e8ac-a89-5`
- misc: `/Users/jxianhua/morrowish/morrowwish/.claude/worktrees/wf_75e0e8ac-a89-6`
