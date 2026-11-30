# 13 — Element Balance Fixes (prioritized)

Status: FINDINGS ONLY. No code edits. No commit. No push.
Scope: Synthesis of 6 per-element balance-probe deep-dives (grass, fire, water, elec, light, dark).
Baseline: `dark best=0.45`, `gap=0.126` (per per-element memos). Floor cluster: grass / light / water.

---

## 0. Summary of the 6 per-element proposals

| Element | Tweak (file:line) | Before → After | Est. judge lift | Element gap-rank |
|---|---|---|---|---|
| grass | `leafDart` power — skills.js:271 | 1.00 → 1.25 | +6–8% | floor (worst) |
| fire  | `emberClaw` power — skills.js:229 | 1.30 → 1.45 | +6–8% | mid |
| water | `tidalPulse` power — skills.js:247 | 1.15 → 1.35 | +5–8% | floor |
| elec  | `boltArc` power — skills.js:282    | 1.35 → 1.55 | +6–8% | mid |
| light | `prismBeam` power — skills.js:299  | 1.20 → 1.50 | +5–8% | floor |
| dark  | `hex` power — skills.js:291         | 0.90 → 1.05 | +5–8% | TOP (do not lift) |

Key structural observation: `dark` is already the ceiling (0.45). Lifting dark `hex` would *widen* the gap, so it is excluded from the fix list even though its per-element memo proposes a plausible tweak. Fire mean-power is already top-tier (1.975 mean non-zero), and the fire proposal is a secondary lift. Elec `boltArc` has chain-reaction risk that compounds outside the solo-pinned probe window. The three floor elements (grass, light, water) are the correct targets.

---

## 1. Top 3 highest-leverage tweaks (each expected to cut gap ≥0.03)

### FIX #1 — grass `leafDart` 1.00 → 1.25
- File: `public/cat-bond/js/skills.js:271`
- Rationale: grass is utility-heavy (3 bind-tagged, 3 zero-power); `leafDart` is the only cd≤2s damage skill, so the probe's 50%-weighted dmgDealt term sees every rotation. +25% on the spam floor lifts grass's DPS/sec from 0.625 → 0.78 — matches `sporeBloom` baseline and aligns with `waterLash 1.2`, `prismBeam 1.2` tier.
- Expected balance-probe delta: **gap −0.03 to −0.04** (grass floor lifts ~+0.03–0.04 absolute; dark unchanged).
- Blast radius: innate pool — every grass user and every grass wild cat benefits. No role gate, no cascade (`sporeBloom`, `thornLash`, `homingSeed` independent).

### FIX #2 — light `prismBeam` 1.20 → 1.50
- File: `public/cat-bond/js/skills.js:299`
- Rationale: light has no non-ult single-target skill ≥2.0 and the only ult (`moonlitHalo`, L303) is a *heal* that scores 0 on the probe's 50% dmgDealt term. `prismBeam` is the only reliable basic projectile. Lifting to 1.50 matches `lightningOrb` (L283) and sits below `fireballMeow 1.65` — in-tier, not over-tier.
- Expected balance-probe delta: **gap −0.03 to −0.04** (light floor lifts ~+0.04–0.05 absolute from the dmgDealt bump).
- Blast radius: all light species (nainai, yunduo, yinghua, bosi, yuelian, sanhua) pick `prismBeam` into their auto-loadout; largest single lever because light has no damage ult to fall back on.

### FIX #3 — water `tidalPulse` 1.15 → 1.35
- File: `public/cat-bond/js/skills.js:247`
- Rationale: water carries 4 of 11 skills at power 0 (grooming, bubbleVeil, tidePool 0.6, frostClaw 1.0) — the kit is tank/support-biased and the stat-matrix routes all water species (xiaohui, lanbao, dundun, xuewa, fanmao) into tank/support builds. `tidalPulse` is a 3-pulse homing projectile at cd 5.2 that reps and auto-loadouts of non-fighter water species actually pick. +0.20 × 3 pulses = +0.60 effective damage/rotation.
- Expected balance-probe delta: **gap −0.03** (water floor lifts ~+0.03 absolute; smaller than #1 and #2 because tidalPulse is not in every rotation).
- Blast radius: broad — no role gate at L247; fighters/assassins who happen to pick water bodies also benefit.

---

## 2. Regression risk table

| Fix | Risk | Severity | Mitigation if A/B fails |
|---|---|---|---|
| #1 grass leafDart | PvE wave clear vs water becomes 2.5× effective (2× type bonus × 1.25). Wild grass cats become ~5% deadlier. | **LOW** | Trim cd 1.6 → 1.8 to keep DPS/sec gain but reduce burst. |
| #2 light prismBeam | Applies `blind` tag — raising damage on a control-tagged skill could over-stack blind uptime vs fire (1.5× bonus lane) and warp wild-cat AI targeting phases. | **MEDIUM** | Partial lift to 1.35 (half-step), or strip `appliesTag: blind` scaling on power ≥1.35. |
| #3 water tidalPulse | 3-pulse homing × 1.35 = 4.05 per 5.2s vs `frostLance` 1.95 single-shot — could over-tune water DPS backlines. Also inflates `shock\|water` overload reaction (L527, 1.4×) chains in multi-elec rosters. | **MEDIUM–HIGH** | Gate behind `role: ['dps','control']` like `boltSwarm` (L325), or cap pulseCount to 2 at the higher power. |

**Lowest risk:** #1 grass (base innate, no tag scaling, no chain). **Highest risk:** #3 water (multi-pulse × tag reaction coupling).

---

## 3. Recommended apply order (one at a time, A/B gated)

Use `scripts/rsi/balance-probe.mjs` as the deterministic gate between each step. Owner mandate (CLAUDE.md supervisor loop) means each step must land as its own commit with its own probe delta captured in `scripts/rsi/rsi-archive.json`.

**Step A — Apply FIX #1 (grass leafDart 1.00 → 1.25)**
1. Edit `skills.js:271` power only. No cd change yet.
2. Run `node scripts/rsi/balance-probe.mjs` (baseline vs post).
3. Gate: grass floor must rise ≥0.03 absolute AND dark must not move more than ±0.01. If grass overshoots (grass > dark post-lift), roll back to 1.15 and re-probe.
4. Commit with probe delta in message.

**Step B — Apply FIX #2 (light prismBeam 1.20 → 1.50)**
1. Only proceed if Step A gate passed and gap narrowed.
2. Edit `skills.js:299` power only.
3. Run probe. Gate: light floor rises ≥0.03 AND no element overtakes dark.
4. Blind-stacking regression check: run a 3-round combat matrix vs fire-defender rosters; if blind uptime > 60% of combat window, half-step to 1.35.
5. Commit.

**Step C — Apply FIX #3 (water tidalPulse 1.15 → 1.35)**
1. Only proceed if Steps A and B both passed and gap is still >0.04.
2. Edit `skills.js:247` power only.
3. Run probe AND a multi-target combat-matrix pass (3-wild rotations). Gate: water floor rises ≥0.02 AND water-vs-elec `shock|water` reaction chains do not push water above the post-A/B median.
4. If overshoot: add `role: ['dps','control']` gate per the mitigation table and re-probe.
5. Commit.

**Stop condition:** if after Step A or B the gap is already <0.05, defer Step C — water sits mid-floor after B and the structural risk is not worth a marginal gain.

---

## 4. Expected final gap after all 3 applied

- Current: `best=0.45` (dark), `gap=0.126`, floor ≈ 0.324.
- Each fix lifts one floor element by ≈0.03–0.05 absolute; dark unchanged.
- Floor after 3 lifts: ≈ 0.324 + min-of-three ≈ 0.355 (conservative), ≈ 0.38 (optimistic).
- **Expected final gap: 0.07 – 0.095** (roughly 25–45% reduction from 0.126).
- If only Steps A + B land (Step C deferred by stop condition): **gap ≈ 0.08 – 0.10**.

Residual gap drivers after these fixes:
- Role-map imbalance (water has zero authored fighter/dps; light has only one fighter; grass has no apex heavy). Power lifts do not touch this — a future pass should add role tags or authored species/role bindings in `BREED_ROLES` (L1270–1274).
- Type-chart symmetry: water is doubly punished (grass 0.5× + elec 0.5×) and light loses the mirror vs dark 2×. Neither is addressed by single-skill power lifts.
- Dark ult `voidMaw` is slightly underpriced (2.5 power / 80 cost vs `moonfang` 2.6 / 70) — reducing the ceiling by +5 cost on voidMaw would close another ≈0.01–0.02 but is out of scope for this memo (dark lift was explicitly excluded; this would be a dark *nerf*, not a floor lift).

---

## 5. Files referenced (no edits)
- `/Users/jxianhua/morrowish/morrowwish/public/cat-bond/js/skills.js` (L229, L247, L271, L282, L291, L299 — touch points for the 6 candidate tweaks; only L271/L299/L247 recommended)
- `/Users/jxianhua/morrowish/morrowwish/scripts/rsi/balance-probe.mjs` (A/B gate)
- `/Users/jxianhua/morrowish/morrowwish/scripts/rsi/rsi-archive.json` (delta capture)

End of memo.
