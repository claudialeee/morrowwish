# Skill balance outliers — per-kind audit synthesis

Source: `public/cat-bond/js/skills.js` (SKILLS array 227–359, generics via TEMPLATES line 388, retiredDash at 1012).
Methodology: effective DPS/sec = power ÷ cd, ranked within kind; outlier bands = 0.5× / 1.5× kind-median. 8 kinds audited: melee, projectile, beam, aoe, dash, pounce, leap, heal. Pounce (n=3) and leap (n=2) passed cleanly with no outliers; all deltas below are drawn from the other 6.

Kind-medians (reference): melee 0.563, projectile 0.347, beam 0.306, aoe 0.1415 (cd>0 slice only), dash 0.400 (live-4), heal 5.00 %/s (defined-healPct slice).

---

## 1. Top 10 most **under-tuned** skills

| # | skill | kind | DPS/s | ratio vs kind-median | note |
|---|---|---|---|---|---|
| 1 | boltSwarm | projectile | 0.068 | **0.20×** | role=[dps,control], severe |
| 2 | prismSwarm | projectile | 0.068 | **0.20×** | mirror of boltSwarm |
| 3 | shadowTendrils | beam | 0.081 | **0.26×** | control-locked, bind beam |
| 4 | crescentFan | projectile | 0.092 | **0.27×** | channel/cone sustain |
| 5 | magneticField | aoe | 0.050 | **0.35×** | control-locked, cd=9 |
| 6 | tidalPulse | projectile | 0.221 | 0.64× | no identity carry |
| 7 | batAround | melee | 0.400 | 0.71× | joke-tier floor, acceptable |
| 8 | phaseBlink | dash | 0.291 | 0.73× | assassin L8 exclusive |
| 9 | lickWound | heal | 3.75 | 0.75× | tank self, castSlow tax |
| 10 | arcanePulse | aoe | 0.120 | 0.85× | dps-locked yet below AoE median |

## 2. Top 10 most **over-tuned** skills

| # | skill | kind | DPS/s | ratio vs kind-median | note |
|---|---|---|---|---|---|
| 1 | frostLance | projectile | 0.886 | **2.55×** | T1 staple runaway |
| 2 | meteor | aoe | 0.343 | **2.42×** | even w/ 1.5s windup = 1.99× |
| 3 | fireballMeow | projectile | 0.660 | **1.90×** | T1 staple |
| 4 | leafDart | projectile | 0.625 | **1.80×** | T1 staple |
| 5 | waterLash | projectile | 0.600 | **1.73×** | T1 staple |
| 6 | tenderPaw (upg) | heal | 8.86 %/s | **1.77×** | base dawnHeal healPct unset — chain unverifiable |
| 7 | gen_elec_melee | melee | 0.919 | **1.63×** | elec cdMul=0.85 breaches gate on filler |
| 8 | gen_light_melee | melee | 0.781 | 1.39× | at gate, watch |
| 9 | cometClaw (upg) | melee | 0.703 | 1.25× | tier-2, acceptable |
| 10 | veteranStrike (upg) | melee | 0.676 | 1.20× | tier-2, acceptable |

Top 5 over-tuned are all "basic single-shot projectiles" — the kind is top-heavy on early staples and has **zero `upgradeOf` chains**, so T1 staples double as de-facto end-game.

---

## 3. Upgrade-chain breakages (upgradeOf with <1.2× base power)

Contract: an upgradeOf skill's `power` should be ≥1.2× its base (gives players a reason to spend the upgrade slot).

| upgrade | base | pow ratio | cd ratio | DPS ratio | verdict |
|---|---|---|---|---|---|
| **thornLash → thornCoil** | | **0.97×** | 0.86× | 1.13× | **FAIL** — upgrade is *weaker in raw power* than base; only cd shave keeps DPS up |
| cometClaw → emberClaw | | 1.73× | 1.14× | 1.51× | ✓ |
| veteranStrike → shadowSwipe | | 1.70× | 1.42× | 1.20× | ✓ |
| apexPounce → shadeLeap | | 1.35× | 1.00× | 1.35× | ✓ |
| voltRush → staticPounce | | 1.24× | 1.05× | 1.18× | ✓ marginal; if voltRush is ever nerfed to 2.10 the ratio drops to 1.135× and fails |
| tenderPaw → dawnHeal | | ? | 0.93× | ? | **UNVERIFIABLE** — dawnHeal `healPct` not set; chain depends on battle.js default |

**Content gap (not a breakage, flagged):** projectile, beam, aoe, leap have **zero upgrade chains**. Players of those kinds have no end-game ceiling lift — the T1 staples become the ceiling, which is the mechanical reason frostLance/fireballMeow look over-tuned.

---

## 4. Role-gate waste — skills locked to roles whose auto-loadout does not reward them

A role-locked skill should earn its exclusivity by sitting ≥ kind-median; locking a sub-median skill wastes a build slot the role cannot refuse.

| skill | role gate | DPS/s | kind-median | verdict |
|---|---|---|---|---|
| **shadowTendrils** | control | 0.081 | 0.306 | 0.26× — control build pays opportunity cost for the worst beam |
| **magneticField** | control | 0.050 | 0.1415 | 0.35× — control-locked AoE is kind floor |
| **boltSwarm** | dps, control | 0.068 | 0.347 | 0.20× — double-locked to roles that want DPS |
| **prismSwarm** | dps, control | 0.068 | 0.347 | 0.20× — same |
| **arcanePulse** | dps | 0.120 | 0.1415 | 0.85× — DPS exclusive at *sub-median* AoE |
| **phaseBlink** | assassin (L8) | 0.291 | 0.400 | 0.73× — assassin's Lv8 payoff is the worst dash; only `expose` tag justifies it (effective 0.349 with amp) |
| **gen_fire_heal / gen_elec_heal / gen_dark_heal** | non-tank (allowRoles exclusion) | undefined | 5.00 %/s | `healPct` unset — role-locked by silence, not by design |

---

## 5. Priority fix list (owner-visible ship candidates)

Ranked by (impact × confidence ÷ regression risk). Each is a one-line change; none require schema work.

**P0 — correctness, not balance**

- `skills.js:~275 thornLash`: **pow 1.50 → 1.90** (cd stays 3.0). Restores the upgradeOf contract (DPS 0.500 → 0.633 = 1.27× base). This is the only hard contract violation in the file.
- `skills.js:~302 dawnHeal`: **add explicit `healPct: 0.30`** and `skills.js:388 TEMPLATES.heal`: **add `healPct: 0.22`** (fixes 3 generic heals + locks the tenderPaw chain at 2.07×). Undefined healPct is a hidden-outlier vector across 6 skills.

**P1 — over-tuned projectile T1s (bundle; probe as a set)**

- `skills.js frostLance`: pow 1.95 → 1.55, cd 2.2 → 2.4 → DPS 0.886 → 0.646.
- `skills.js fireballMeow`: pow 1.65 → 1.45, cd 2.5 → 2.6 → DPS 0.660 → 0.558.
- `skills.js leafDart`: pow 1.00 → 0.85, cd 1.6 → 1.7 → DPS 0.625 → 0.500.
- `skills.js waterLash`: pow 1.20 → 1.05, cd 2.0 → 2.1 → DPS 0.600 → 0.500.

These four are the kind's runaway T1 staples; trim as a cohort so no single element gains relative advantage.

**P1 — AoE headliner**

- `skills.js meteor`: pow 2.4 → 1.8 → DPS 0.343 → 0.257 (still 1.82× median, premium nuke).

**P2 — buff under-tuned role-gated**

- `skills.js shadowTendrils`: pow 0.65 → 1.00, cd 8 → 6 → 0.167 DPS/s (0.55×, still kind-floor).
- `skills.js magneticField`: pow 0.45 → 0.90, cd 9 → 7 → 0.129 DPS/s (0.91×).
- `skills.js boltSwarm / prismSwarm`: pow 0.34 → 0.60, cd 5 → 4.5 → 0.133 each.
- `skills.js phaseBlink`: pow 1.60 → 1.85, cd 5.5 → 5.0 → DPS 0.370 (0.93× dash-median with expose amp ≈1.11×).

**P3 — filler guardrail**

- `skills.js:456 gen_elec_melee`: explicit `cd: 1.60` (drop the elec template cdMul 0.85 override for melee kind only). Collapses stealth S-tier filler to parity with gen_light_melee.

**Content gaps (not ship-now, surface for roster planning)**

- Add projectile `upgradeOf` tier (e.g. `glacierLance`, pow 2.35 cd 2.4) so T1 staples stop acting as end-game.
- Add beam `upgradeOf` tier (fire beam T2 ≈ pow 2.25 cd 6.3).
- Add leap `upgradeOf` chains (tier-2 for quakeStomp and highGround, ≥1.2× pow).
- Add water pounce upgrade `apexKnockOff` (pow ≈2.20, cd 3.5).

**Expected aggregate probe deltas** (if full P0+P1+P2 land as a batch): T1 projectile-staple win-rate −10–15pp, elec/water/fire parity gap tightens ≤3pp, control-role win-rate +4–6pp, assassin-role win-rate +3–5pp against tanks. Regression risk concentrated on medium-level cats whose kits lean on frostLance/fireballMeow — monitor those species in post-patch adversary-probe.
