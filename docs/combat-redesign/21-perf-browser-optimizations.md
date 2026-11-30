# 21 — Browser perf audit: `public/cat-bond/js/` hot paths

Date: 2026-11-29
Scope: `battle.js` (7808 LOC), `battle-draw.js` (824), `vfx.js` (367), `traits.js` (1158), `trait-fx.js` (painters).
Method: static read — file:line citations, per-frame call-count estimates from `grep -c` and reading the per-frame `update(dt)` / `draw()` bodies. No profiler trace yet; numbers below are informed estimates, not measurements.

Objective: cut per-frame CPU + allocations enough that Cat Bond runs playably on a 3-year-old low-end phone (~Snapdragon 680 / A12-class) at 30fps in a 5-cat × 5-enemy fight with 2–4 fields and 20+ projectiles active. Today those frames drop below 20fps on that class of hardware per the prior friction audit's reports.

---

## Top 5 per-frame optimizations, ranked by (impact × simplicity)

### #1 — Cache `liveEnemies()` per `update()` tick
**File:line.** `battle.js:802` (definition), 53 call-sites across the file; in `update(dt)` alone (4686–5260) invoked ~9× per frame: 5003, 5123, 5185, 5187, 5194, 5302, plus AI / pending / beams branches.

**Before.**
```js
// battle.js:802
liveEnemies(){ return this.enemies.filter(e => e.alive); }
// …then called 9×/frame inside update()
for (const e of this.liveEnemies()) { … }  // 5123
for (const e of this.liveEnemies()) { … }  // 5185
…
```

**After.**
```js
// top of update(dt):
const live = this._liveEnemiesCache = this.enemies.filter(e => e.alive);
// replace every `this.liveEnemies()` inside update() with `live`
// invalidate on any kill: this._liveEnemiesCache = null  (or just re-filter at death path)
```

**Estimated frame-time saving.** On a 5-cat × 5-enemy fight ~8× fewer N-sized allocations/frame (≈ 40 fewer transient arrays/sec at 60fps becomes ≈ 5). Roughly **0.3–0.8 ms/frame** on low-end mobile from allocator + GC pressure alone; more during death-cluster frames.

**Risk.** None — pure read-side cache within one tick. Gameplay / visuals unchanged.

**Priority.** P0, do first. Trivial to review, mechanical edit.

---

### #2 — In-place compaction for 5 per-frame `.filter()` rebuilds
**File:line.** `battle.js:5169` (projectiles), `5177` (particles), `5182` (floaters), `4753` (skillStrokes), `4754` (_travelFX).

**Before.**
```js
// battle.js:5169
this.projectiles = this.projectiles.filter(p => p.alive && p.t < p.ttl);
this.particles   = this.particles.filter(q => q.life > 0);
this.floaters    = this.floaters.filter(f => f.life > 0);
this.skillStrokes= this.skillStrokes.filter(s => s.life > 0);
this._travelFX   = this._travelFX.filter(v => v.life > 0);
```

**After.** Swap-and-pop in place (no allocation when nothing dies):
```js
function compact(arr, keep){
  let w = 0;
  for (let r = 0; r < arr.length; r++){
    const x = arr[r];
    if (keep(x)) arr[w++] = x;
  }
  arr.length = w;
}
compact(this.projectiles, p => p.alive && p.t < p.ttl);
compact(this.particles,   q => q.life > 0);
// … etc
```

**Estimated frame-time saving.** Removes 5 fresh arrays/frame sized up to several hundred entries each. **~0.2–0.5 ms/frame** steady-state on low-end mobile; much more during particle storms (duo ults can push `particles[]` over 300).

**Risk.** None if semantics preserved (same predicate). Reviewer must verify none of the filters relies on a fresh reference identity elsewhere — a grep for `this.projectiles ===` / `.map(` / `.indexOf(` on those arrays says no.

**Priority.** P0, do with #1 as the first PR.

---

### #3 — Cache field gradients in `drawFields`
**File:line.** `battle-draw.js:162–230`. Every `createLinearGradient` / `createRadialGradient` inside the per-field 3-layer loop (`for(let layer=0;layer<3;layer++)` at 428) + fire-field per-tongue gradients (187–204) allocates a new gradient object **every frame per field** — 2D-canvas GPU cache invalidated each call.

**Before.**
```js
// battle-draw.js:166 (inside per-field draw)
const g = ctx.createRadialGradient(x,y,0, x,y,r);
g.addColorStop(0, '…'); g.addColorStop(1, '…');
ctx.fillStyle = g; ctx.fill();
```

**After.** Key by `(field.id, element, radiusBucket)` → cached gradient on the field instance; invalidate on radius change > 10%:
```js
if (!field._gradCache || Math.abs(field._gradCacheR - r) > r*0.1){
  const g = ctx.createRadialGradient(0,0,0, 0,0,r);
  g.addColorStop(0, c0); g.addColorStop(1, c1);
  field._gradCache = g; field._gradCacheR = r;
}
ctx.setTransform(1,0,0,1,x,y);  // translate instead
ctx.fillStyle = field._gradCache;
ctx.fill();
```

**Estimated frame-time saving.** With 4 fields active and fire-field alone doing `r/9` tongues (≈10 gradients/frame per fire field), today's load is 30–50 gradient allocs/frame. Each is a non-trivial canvas object. **~1.0–2.0 ms/frame** on low-end mobile. Among the largest wins per hour of work.

**Risk.** Very low. Visual: identical as long as cache key includes element + radius bucket. One edge case — if a field changes element mid-fight (not something we do today), invalidate on element change too.

**Priority.** P1 — slightly more surface area than #1/#2 but still local and low-risk.

---

### #4 — Running type-counters in `vfx.js`, kill the full-fx scans
**File:line.** `vfx.js:59` `_noise()` walks full `fx[]`; `vfx.js:100` `fx.filter(e=>e.type==='contact')`; `vfx.js:152` `fx.filter(e=>e.type==='text' && …)`. Every call to `burst/trail/impactType/text` triggers one of these on an array that is routinely 100–150 entries in a big fight.

**Before.**
```js
// vfx.js:59
function _noise(){ let n=0; for (const e of fx) if (e.type==='spark') n++; return n; }
// vfx.js:100
if (fx.filter(e => e.type==='contact').length >= 36) return;
```

**After.** Keep `_counts = { spark:0, contact:0, text:0, … }`, increment on push, decrement during swap-pop prune (see #2's pattern). Then `_noise()` is `_counts.spark`; the filter at 100 becomes `_counts.contact >= 36`.

**Estimated frame-time saving.** Removes ~200 full-array scans/frame in big fights (155 call-sites for `burst` alone, plus muzzles/trails/text). **~0.4–1.0 ms/frame** depending on fight size.

**Risk.** Low — contract preserved. Reviewer must ensure every `fx.push(...)` and every life-based prune updates the counter; a single missed site drifts counts and produces either over- or under-spawn. Encapsulate adds/removes behind `_push(obj)` / `_remove(i)` helpers so no path bypasses.

**Priority.** P1.

---

### #5 — Pre-tessellate `slash` ribbon + cap glyph loop
**File:line.** `vfx.js:170` (spawn), `273–360` (draw). Every frame per slash: 3 ribbon passes × 3 rows × 13 upper + 13 lower vertices = **9 filled ribbons / ~117 vertices per slash per frame**, plus a 5-element glyph loop. Slash is spawned on every melee swing; multi-cat melee frames stack 4–6 slashes.

**Before.** Full ribbon rebuilt in `draw` every frame (273–360), element glyphs iterate 5.

**After.** At spawn (170) pre-compute the ribbon path into a `Path2D` on the slash object, scaled to a unit size; draw() applies `translate + scale + rotate` and fills the cached path 3× (one per color pass). Cap glyph iteration to 3 (visually indistinguishable past 3 at normal play speed).

```js
// at spawn:
s._path = buildSlashPath(len, width, 13);   // Path2D, cached
s._path2 = buildSlashPath(len*0.7, width*0.6, 13);  // inner pass
// in draw:
ctx.setTransform(..., tx, ty); ctx.rotate(s.ang);
ctx.fillStyle = cOuter; ctx.fill(s._path);
ctx.fillStyle = cMid;   ctx.fill(s._path2);
// element glyphs: for (let i=0;i<Math.min(3, s.elems.length);i++)…
```

**Estimated frame-time saving.** 4 concurrent slashes today: ~470 vertex ops/frame → ~0 after (Path2D fills are GPU-friendly). **~0.5–1.0 ms/frame** during melee-heavy frames.

**Risk.** Low-medium. Visual shift possible — the ribbon curvature won't animate per frame; if `slash` relied on per-frame jitter inside its 13-vertex loop (reader check 273–360), freeze that jitter at spawn. Glyph cap 5→3 is a small visual change the owner should sign off on.

**Priority.** P2 — do after #1–#4 land and are validated.

---

## Secondary wins (not in top 5 but worth noting)

- **`vfx.js:187`** — final `fx = fx.filter(e=>e.life>0)` replaces with swap-pop (same pattern as #2). ~0.1–0.3 ms/frame.
- **`traits.js:76` `emit('onTick', …)`** — dispatcher uses dynamic `Object.create(null)` on first touch (90), `indexOf` (86, 98), `typeof` (103, 110) and `try/catch` (prevents V8 inlining). At 5 team cats × 60fps = 300 dispatches/sec touching 6 dynamic lookups. Pre-resolve `onTick` subscribers into a tight `[trait, fn]` array at `reset()` and loop only subscribed traits. ~0.2–0.5 ms/frame.
- **`battle.js:3522` `_travelFX` cap via `.shift()`** — O(n) drain each frame when saturated; use a ring buffer or swap-pop. ~0.05 ms/frame but avoids pathological spikes.
- **`trait-fx.js:49,92,100`** — `waterSpiral`, `sweep`, `shell` create gradients inside per-frame loops. Same fix as #3, keyed by caster id.
- **`vfx.js:71` burst spawn spike** — `_noise()` soft-caps at 150 but a single cast past the threshold still allocates N objects before the early-return path kicks in. Hard-cap at call-site (check `_counts.spark` before building the burst array).
- **`battle.js:5123/5148` projectile↔target collision** — O(P·E) and O(P·T). A spatial grid (16×16 buckets over the arena) would cut big-fight cost by ~5×, but is more code surface than the top 5; land it only if profiler says the inner loop dominates.

---

## Priority order for owner review

- **Round 1 (lowest risk, mechanical edits):** #1 (liveEnemies cache) + #2 (in-place compact). Owner reviews one PR, ships. Expected ~0.5–1.3 ms/frame on low-end mobile.
- **Round 2 (local caches, low risk):** #3 (field gradient cache) + #4 (vfx type counters). Expected ~1.4–3.0 ms/frame more.
- **Round 3 (visual review required):** #5 (slash Path2D + glyph cap 5→3). Owner eyeballs a side-by-side gif of a 4-slash frame; ships if indistinguishable.

Cumulative expected win on low-end mobile: **~2–5 ms/frame off**, which is the difference between a 20fps and 30fps worst-case frame in the target scenario.

---

## Which optimizations make Cat Bond playable on a 3-year-old low-end phone?

**Necessary.** #1 + #2 + #3 + #4 — these are the ones that attack the per-frame allocation treadmill (which triggers major GCs and causes the ~50ms frame hitches that make the game feel unplayable on that class of device), plus the one biggest sustained GPU-side cost (gradient re-allocation). Without #3, fire-field frames remain over-budget regardless of CPU work.

**Nice-to-have.** #5 helps peak melee frames and reduces jitter but is not the floor.

**Still needed beyond this doc.** The real low-end-mobile floor also requires:
1. A hard VFX budget — total simultaneous `fx[]` entries capped (not just per-type), with a priority queue that preserves hit-confirmation effects and drops ambient ones first.
2. A DPR clamp (`ctx` backing store ≤ 2.0 even on 3× Retina) during combat, restored on menus.
3. A trait-painter frame-budget — `trait-fx.js:186–192` runs 33 painters/frame per live team cat; owner should pick a "lite" variant for low-end devices that skips the top-3 heaviest (`jinwu`, `xianluo`, `dundun`/`iceBurst`, `meidu`/`fanmao` field spirals).

Items 1–3 above are not in the top 5 because each is a design decision (what to drop first, what DPR floor, which painters are "lite"), not a mechanical edit. Flagged for owner.

---

## Residual risk / things the audit cannot confirm statically

- No profiler trace yet. All ms estimates above assume the typical `update()` + `draw()` structure and canvas 2D cost model; actual numbers on a Snapdragon 680 may differ by 1.5–2×.
- Line numbers were resolved from the file lengths noted in scope; if the file is edited before the fixes land, re-grep call-sites for `liveEnemies(` / `.filter(` / `createRadialGradient` / `createLinearGradient` / `fx.filter(` before applying.
- The traits dispatcher cost (`traits.js:76`) assumes `onTick` fires for every live team cat every frame per `battle.js:4693`; owner should confirm no change there since this read.

No commit, no push.
