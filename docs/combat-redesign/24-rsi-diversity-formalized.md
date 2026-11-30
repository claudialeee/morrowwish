# 24 — RSI diversity-first mode, formalized (2026-11-29)

Status: **STANDING DIRECTIVE**. Supersedes every prior "beat baseline" / "leaderboard"
framing of the standing RSI cron. Scope: `scripts/rsi/*` + `.claude/crons/rsi-diversity.md`.
No shipped game code changes from this memo.

See also: `18-adversarial-scenarios-sweep.md` (option D — close the strength experiment,
preserve RSI as a diversity tool), `15-rsi-stable-evolution-decision.md`,
`16-rsi-final-decision-2026-11-29.md` (saturation evidence).

---

## 1. What changed and why

**Change.** The RSI loop's job is no longer "produce a candidate that beats baseline".
It is "fill empty cells in the 4-axis MAP-Elites archive (engage × tempo × durability ×
efficiency, 4⁴ = 256 cells)". Strength-winning is *allowed* but not required; niche
coverage is the only mandatory deliverable per cycle.

**Why.** Memo 18 (Adversarial Scenario Pack Sweep) ran 5 RSI paths in parallel
worktrees — band-only, search-v2, chebyshev, rlhf-weighted, target-pick — each on 9
scenarios × 9 candidates × 5 seeds × 1800 frames. Every one of them produced the same
verdict: **baseline wins, stat gate FAIL, control-last PASS, 2σ floor = 0 (identical to
baseline)**. The `rlhf-weighted` path specifically showed `baseline 0.64177 > disciplined-hug
0.64177 (tie)` — i.e. the "strongest" alternative ties baseline to five decimals even
with a wider scenario pack and an RLHF-blended reward head. Memo 18's own §Recommendation:

> **D. Accept RSI as a diversity tool only, retire the strength story.**
> MAP-Elites archive is still filling niches at ~0.3/cycle. Owner can cherry-pick
> archive elites as opt-in flavor bands per role.

This memo is the follow-through. The strength-dead-end is now **the operating
assumption**, not a hypothesis. Code-level changes:

1. `scripts/rsi/archive.mjs` — a `DIVERSITY-FIRST MODE` block of comments above `add()`
   documents that empty cells admit unconditionally and occupied cells still fall back
   to a strict `>` on score (no behavior change — `add()` was already diversity-first;
   the change is making it *loud*).
2. `scripts/rsi/propose.mjs` — mode-note header documents the same contract for
   proposers and makes the 2σ gate explicitly announce-only.
3. `.claude/crons/rsi-diversity.md` — new standing cron prompt, replaces prior
   strength-first prompts. Tells the proposer to target empty cells, name the cell
   before writing the body, and explicitly notes `rank by score` is for the
   leaderboard view only.
4. `scripts/rsi/archive-dump.mjs` — new designer-facing tool. Prints the current
   occupied cells, per-axis occupancy histogram, and an optional empty-cell list for
   proposer-prompt seeding.

## 2. How the standing cron behavior changes

Before (strength-first):
- Each cycle generated N variants of the current champion, ran the blended judge,
  kept the top-K by score, and only "won" if some candidate cleared baseline by 2σ.
- When nothing cleared baseline (20+ consecutive cycles per playtest-log), the cron
  effectively produced zero value.

After (diversity-first):
- Each cycle inspects the archive *first*. It picks 3-5 empty cells it expects it can
  hit, articulates the signal/threshold rationale for each, and writes structurally
  distinct bandBodies (different signal reads, not numeric tunings of the same body).
- Candidate is admitted if it lands in an empty cell *regardless of score*. If it
  lands in an occupied cell it still has to beat the incumbent on score, but that's
  the exception path, not the main path.
- The 2σ noise-floor gate in the leaderboard VERDICT block stays — but it is
  announce-only. It never blocks archival, and the cron must not report "no winner"
  as cycle failure when coverage grew.
- Role-lock (`propose.mjs:roleGuardCheck` lines 189-224) still applies: bodies that
  declare `role: 'tank'` but let the probe sit beyond 100px are rejected before
  archival. Diversity is not a license to produce bodies that violate declared role.

Success metric for a cycle: `Δcoverage ≥ 1` (ideally 2-5) until the archive hits
32/256, then `Δcoverage ≥ 1` until 64/256. After 64/256 the owner reconsiders whether
to shift back to margin-chasing.

## 3. How a designer uses `archive-dump`

```sh
# Current occupancy table, sorted by cell, with bandBody preview (≤80 chars) and
# per-axis bin histogram:
node scripts/rsi/archive-dump.mjs

# Same + a dump of empty cells (useful for feeding a proposer prompt):
node scripts/rsi/archive-dump.mjs --empty
```

What to read it for:

1. **Coverage %**. Top line shows `N / 256 cells occupied (p%)`. The diversity cron
   is working if this trends up; stalled if it plateaus for 3+ cycles.
2. **Per-axis occupancy**. The histogram shows which axes the archive has explored
   and which are collapsed. Example from today's run:
   ```
   engage       [0]=2 [1]=1 [2]=2 [3]=3
   tempo        [0]=2 [1]=1 [2]=2 [3]=3
   durability   [0]=1 [1]=2 [2]=3 [3]=2
   efficiency   [0]=0 [1]=0 [2]=5 [3]=3
   ```
   Efficiency bins 0 and 1 are empty — proposers in the next cycle should target
   multi-role-adaptive bodies (`efficiency = 0/1`) instead of more
   single-role-disciplined ones.
3. **Behavior catalog**. The `label` + `bandBody preview` columns let the designer
   cherry-pick an archived elite as opt-in flavor per role without re-running RSI.
4. **Collisions**. If the dump shows multiple cycles' winners collapsing into the
   same 2-3 cells, that's a proposer problem — the prompt isn't producing
   structurally distinct bodies. Fix the cron, not the archive.

## 4. What a healthy cycle looks like under diversity mode

- `Δcoverage ≥ 1`. Any new cell admitted is a win, even if the body scores below
  baseline. Negative-score niches are still catalog entries for the designer.
- **≥ 1 candidate reads a signal no incumbent reads**, or branches on a threshold
  no incumbent uses. Pure numeric tuning (same body, different constant) is not a
  healthy cycle even if it technically occupies a new cell.
- **Role-lock survives**. No `role: 'tank'` body gets admitted with a probe sitting
  beyond 100px. Role violations are proposer bugs, not archive bugs.
- **Per-axis occupancy strictly improves** on at least one axis per cycle until the
  histogram is roughly rectangular (each bin ≥ 1). Today's efficiency 0/1 gap is the
  current concrete target.
- **Leaderboard reporting is honest**. The cycle log says "no winner on strength,
  +K new cells on coverage"; it does not pretend a cycle with Δcoverage=0 and
  no strength win was a success. The 5-min cron (`.claude/crons/poke-agent.md`) is
  on alert for reports that paper over Δcoverage=0.

## 5. Open follow-ups (not blocking this directive)

- Add new signals to `band(f)` (e.g. `this._lastHit`, enemy telegraph state, team
  peel pressure). Once coverage plateaus, the fix is more axes, not more cycles.
- Consider a per-role archive (`scripts/rsi/rsi-archive-per-role.json` already
  exists) replacing the single archive as the primary MAP once the global archive
  hits 64/256 — role-conditional niches are a richer catalog for the designer.
- Decide whether `.claude/crons/poke-agent.md` should audit against this memo's
  success metric (Δcoverage ≥ 1) directly, so that "cycle produced no shipped
  value" becomes an auto-poke.
