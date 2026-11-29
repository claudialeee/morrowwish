# RSI SOTA — survey + redesign proposal (#83)

## Current state (2026-11-28)
The Cat Bond RSI loop in `scripts/rsi/` is a **MAP-Elites + FunSearch/AlphaEvolve hybrid**:
- **Evaluator** (`evaluator.mjs`): deterministic combat sandbox, 5 seeds × 5 scenarios × 4 personas × 7 enemies = 700 fights per candidate.
- **Judge** (`propose.mjs mobaGroundTruthJudge`): win 0.30 × survival 0.26 × output 0.18 × efficiency 0.12 × positioning 0.08 × speed 0.06 + passive-kite + timeout-stall penalties.
- **Archive** (`archive.mjs`): 4D descriptor (engage × tempo × durability × efficiency, 4 bins each = 256 cells). Current coverage: **8/256**.
- **Proposer** (agent-candidates.json + hand-authored rules): primary agent proposes 3-5 new bandBody candidates per cycle, aiming to fill empty niches or recombine elites.
- **Parallel execution**: fork pool CONCURRENCY=2, cache keyed on `candidate.bandBody || band.toString()` + EVALUATOR_VERSION.

## SOTA comparison
- **FunSearch (DeepMind 2024)**: LLM mutates program body, deterministic scorer selects. ✅ We match the shape.
- **AlphaEvolve (DeepMind 2025)**: diff-based mutation + multi-objective Pareto. ⚠️ We use scalar judge, no Pareto.
- **Quality-Diversity MAP-Elites (Mouret & Clune 2015)**: explicit behavior-descriptor archive. ✅ We match with a 4D descriptor.
- **Learnable pair-synergy prior**: EMA-updated posterior blended with hand-authored synergy matrix at α-weight saturating at 60% learned. ✅ Novel to our setup.

## Known weaknesses
1. **Single-build evaluator** — tests fighter only, no tank/dps/support/assassin/control cohort. Winners don't generalize; see `_scope_caveat` in archive.
2. **No teammate modeling** — evaluator.mjs builds single-cat team; peel/focus-fire/heal-aim quality is invisible to the judge.
3. **No target-selection scoring** — candidates can't be rewarded for smart focus-fire.
4. **Coverage plateau** — 8/256 means 97% of behavior space is unexplored; proposer needs higher diversity pressure.
5. **Judge brittle** — any change to evaluator semantics invalidates the whole cache (EVALUATOR_VERSION bumps = full recompute).

## Redesign proposal — three phases
### Phase 1 (1 week): multi-build evaluator
- Extend `CAT` fixture to a cohort of 5 role profiles (one per role).
- Score each candidate × each role × each enemy; aggregate via median across roles.
- Outcome: winners generalize to the live game's actual team composition.

### Phase 2 (1 week): teammate modeling
- Build a 2-cat team in evaluator (owner-asked squad size).
- Add teammate-aware judge dimensions: peel (teammate HP preservation), focus-fire (shared target damage), heal-aim quality (support role effectiveness).
- Winners will reflect team-play value, not solo DPS.

### Phase 3 (ongoing): proposer diversity
- Add a novelty bonus to candidate scoring (behavior descriptor Euclidean distance from nearest elite).
- Island evolution: alternate between "exploit around best" and "explore novel niche" cycles.
- Target: 32+ cells covered within 10 cycles after P1+P2 land.

## Not now
- Full neural policy (vs hand-coded bandBody) — overkill for positioning-only; keep interpretable rules.
- Online RL on the live game — too risky, offline evaluator is safer.
