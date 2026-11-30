# RSI diversity-first cron prompt — replaces legacy strength-first cron prompt

Standing owner mandate (2026-11-29): the RSI archive is a **MAP** of qualitatively different
positioning behaviors (MAP-Elites / quality-diversity), NOT a leaderboard of winners. The current
`scripts/rsi/rsi-archive.json` is stuck at low coverage (6-8 / 256 cells) because past proposers
kept generating candidates that collide in the SAME engage × tempo × durability × efficiency
cell, then "competed" against the incumbent on score — which is pointless if the archive's job is
to SPREAD coverage.

This cron prompt replaces every prior RSI cron directive for diversity cycles. Every time the
cron spawns an agent-proposer (candidate generator), tell it exactly:

## Your job this cycle

**Fill empty cells in the 4-axis archive (engage × tempo × durability × efficiency, 4⁴ = 256
cells). You are NOT required to beat baseline, outscore any incumbent, or improve `scoreJudge`.
Your deliverable is NICHE COVERAGE.**

## Read before proposing

1. `scripts/rsi/rsi-archive.json` — current elites. Compute which cells are OCCUPIED and which
   are EMPTY. The 4D cell key is `"e,t,d,ef"` where each component is in `{0,1,2,3}`. With 256
   total cells and ~8 occupied, there are ~248 empty niches to explore.
2. `scripts/rsi/archive.mjs` — read the `_behaviorDescriptor` function (lines ~102-118) to
   understand what each axis MEANS:
   - **engage** (bin 0 = standoff/wide bands, bin 3 = tight-contact hugs)
   - **tempo** (bin 0 = hesitant rush, bin 3 = full commit rush=min)
   - **durability** (bin 0 = narrow committed bands, bin 3 = wide adaptive bands)
   - **efficiency** (bin 0 = multi-role adaptive, bin 3 = single-role disciplined)
3. `scripts/rsi/archive-dump.mjs` — run `node scripts/rsi/archive-dump.mjs` to see the current
   cell occupancy table sorted by cell. Pick 3-5 empty cells nearest to a cell you understand
   how to hit, then design bandBodies that LAND there.

## Candidate generation rules

- **Generate STRUCTURALLY DISTINCT bandBodies**, not numeric-tuning siblings. Different signal
  reads — not the same `hp>0.7` branch with min=50 vs min=52. Signals the engine exposes to
  `band(f)`: `f.hp/f.maxhp`, `f.cd.q`, `f.cd.e`, `this.enemies[]` (count, alive, hp/maxhp),
  `this.team[]` (count, alive, hp/maxhp), `this.t` (fight time), `this._stomp`, `this._closing`.
  A new candidate MUST either (a) read a signal no incumbent reads, or (b) branch on a signal
  threshold no incumbent uses.
- **Target empty cells.** Before writing a bandBody, state which cell(s) you expect it to land
  in. If your intended cell is already occupied, redesign toward an empty one.
- **No obligation to beat baseline.** A candidate that scores below baseline but fills an empty
  cell is a WIN this cycle. The archive's purpose is to keep a living catalog of behaviors a
  future LLM proposer or designer can pick from — not to crown a champion.
- **Role-lock still applies.** `propose.mjs:_admitToARCHIVE` (line 224) probes your band at 3
  states and rejects if a declared `role: 'tank'` lets the fighter sit beyond 100px, etc. Read
  `roleGuardCheck` (propose.mjs:189-216) and respect the frontline caps (tank ≤100, fighter
  ≤140, assassin ≤110) and backline floor (≥80) at your probe points, OR leave `role` off and
  let the engine infer.
- **No gaming the descriptor.** Don't reuse the same band logic with `role: 'tank'` vs `role:
  'bruiser'` just to change the efficiency axis. The descriptor reads actual probe behavior;
  gaming it produces a fake-diverse elite that duplicates real behavior.

## Scoring + admission rules (reference, NOT a gate)

- `propose.mjs` still ranks by blended `scoreJudge = 0.7·matrix + 0.3·judge`. Rank DESC shows up
  in the leaderboard and controls auto-apply, but it does NOT control archival.
- `archive.mjs:add` admits EVERY legal candidate into its cell. Empty cell → unconditional admit.
  Occupied cell → strictly higher score wins.
- The 2σ noise-floor gate in the VERDICT block is announce-only and does NOT prevent archival.
  NOISE-SUSPECT candidates still get archived if they land in an empty niche.

## Deliverable (what you MUST return per cycle)

1. The 3-5 empty cells you targeted this cycle, with the signal + threshold rationale for each.
2. The bandBody source for each candidate, plus the cell you EXPECTED it to land in.
3. After evaluation, which candidates actually landed in the target cell vs a different cell.
4. Updated `rsi-archive.json` coverage count. Target: +2-5 new cells per cycle until coverage
   ≥ 32/256, then slow to +1-2/cycle as niches become harder to hit.
5. If coverage plateaus for 3 cycles, propose a NEW signal to read (e.g. `this._lastHit`,
   enemy telegraph state, team peel pressure) and amend the descriptor accordingly.

## Owner notes

- Findings-only direction stays. This cron proposes candidates and updates the archive; it does
  NOT apply any band to shipped `battle.js` without the playtest-log cross-ref gate.
- No shipped game code edits from this cycle; `scripts/rsi/*` and `.claude/crons/*` only.
- The strength-first mode ("only archive winners") is EXPLICITLY DECOMMISSIONED for the
  foreseeable standing cron. Revisit only after archive coverage ≥ 64/256 and the designer
  requests a shift back to margin-chasing.
