# R1 skill design doc — V5 authored VFX roster (#74)

## Purpose
Catalog every skill's authored VFX signature post-V5 merge so Round-2 design work can reason about visual budget per archetype, per element, and per role-gated tier. Previously the VFX inventory lived only in `public/cat-bond/js/skill-fx.js` (code) and `scripts/check-cat-bond.mjs` (count assertion); this doc is the human-readable cross-reference.

## Scope
Live skills in `public/cat-bond/js/skills.js SKILLS[]` after the V5 VFX merge (commits merged into main 2026-11-25 → 2026-11-28). Ult skills (`ultCost > 0`) are listed separately — they have their own ultimate-cinematic layer, not the regular skill-fx registry.

## Baseline regular skills (non-ult)
Enumerated by `public/cat-bond/js/skill-fx.js` LIST (lines 7-41) with styles: `claw` / `ball` / `dash` / `shield` / `heal` / `beam` / `lightning` / `tendrils` / `crescent` / `umbralLob` / `flame`.

Per-element coverage from the `#56` generic templates (one basic per [element × archetype]):
- Fire: emberClaw, fireballMeow, puffHiss, flameSweep, cometClaw (upgrade), meteor.
- Water: frostClaw, waterLash, knockOff, waterJet, bubbleVeil, grooming, tidePool, tidalPulse, tsunamiPaw (ult), tidalBite, frostLance.
- Grass: leafDart, sporeBloom, homingSeed, thornCoil, boxAmbush, quakeStomp, photosynth, knead, vineMire, thornLash.
- Elec: staticPounce, boltArc, thunderStream, lightningOrb, magneticField, voltRush, boltSwarm.
- Light: guardStance, mirrorWall, glareField, prismBeam, prismSwarm, moonfang (ult), crescentFan.
- Dark: shadeLeap, shadowSwipe, arcanePulse, shadowTendrils, apexPounce, veteranStrike.
- Neutral: lickWound, tenderPaw, bulwarkStance, warriorsRoar, triageWave (new Lv8 role-gated from #67).

## Auto-register rule (as of 2e40c6c9 → 6923ca17 → 000ae7e6)
`syncGenerics()` in `skill-fx.js` now auto-registers ANY non-ult skill missing from REG, with kind → style defaults (melee→claw, projectile/aoe/chain→ball, dash/pounce/leap→dash, buff→shield, heal→heal, beam→beam). Hand-authored bespoke signatures keep priority if they exist in the LIST.

## R1 open questions / next-round
1. Element-specific heal variants: `grooming` (water area), `lickWound` (tank self), `tenderPaw` (upgrade of dawnHeal), `triageWave` (neutral support Lv8) all overlap thematically — do we need an element-tagged heal per element, or converge?
2. Lv8 role-specific skills (bulwarkStance / warriorsRoar / triageWave / phaseBlink) currently fall back to auto-registered VFX; R2 should give each a bespoke signature on the authored VFX layer parity with earlier role-advanced skills (magneticField has its own).
3. Dark archetype has 2 distinct bespoke VFX (umbralLob, tendrils, crescent) — expand to all 6 elements?

## Non-goals in R1
- No new skills added here; this is inventory-only.
- No power/cd balance adjustments; those live in RSI + playtest crons.
