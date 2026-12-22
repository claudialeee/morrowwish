/* VIP Cat Bond: while a wild cat hides in the yard, no yard cat stands on its glowing bush.
 * Runs the real YardScene.update from src/vip-games/cat-bond/js/world.js in node:vm with its
 * other systems stubbed, places a cat on the bush, and checks the cat steps aside within a few
 * frames (a narrow 320px yard and a 390px yard, bush near an edge and mid-yard). No browser. */
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';

const deepNop = new Proxy(function () {}, { get: (_t, k) => (k === Symbol.toPrimitive ? () => '' : deepNop), apply: () => deepNop, construct: () => deepNop, set: () => true });
const ctx = vm.createContext({ console, Math, JSON, Date, document: deepNop, Image: class {}, setTimeout });
ctx.window = ctx;
vm.runInContext(fs.readFileSync('src/vip-games/cat-bond/js/world.js', 'utf8') + '\n;globalThis.__Yard=YardScene;', ctx, { filename: 'world.js' });
const Yard = ctx.__Yard;
const REAL = new Set(['constructor', 'update', 'keepClearOfHide']);

function scene(W, spot, cats) {
  const y = Object.create(Yard.prototype);
  for (const k of Object.getOwnPropertyNames(Yard.prototype)) if (!REAL.has(k)) y[k] = deepNop;
  Object.assign(y, { game: { W, H: 844, t: 0, mouse: null }, butterflies: [], petParticles: [], fireflies: [], clouds: [],
    hide: { spot, found: false, peekT: 99, peeking: true },
    entities: cats.map(([x, yy]) => ({ x, y: yy, vx: 0, vy: 0, walkVX: 0,
      // CatEntity.update clamps each cat between these side walls every frame.
      update() { const lo = Math.min(56, W * .22), top = Math.min(844 * .54, 844 - 88), bot = 844 - 72;
        this.x = Math.max(lo, Math.min(W - lo, this.x)); this.y = Math.max(top, Math.min(bot, this.y)); },
      cat: { uid: String(x) } })) });
  return y;
}
const cases = [
  ['390, bush near the left edge, cat above it', 390, { x: 73, y: 706 }, [[86, 608], [188, 608]]],
  ['390, bush mid-yard, cat on it', 390, { x: 195, y: 650 }, [[195, 640]]],
  ['320, bush near the right edge, cat on it', 320, { x: 280, y: 540 }, [[270, 520], [120, 520]]],
  ['320, bush 115 (left wall would trap a cat), cat on it', 320, { x: 115, y: 520 }, [[110, 510]]],
  ['320, bush 200 (right wall would trap a cat), cat on it', 320, { x: 200, y: 520 }, [[205, 510]]],
  ['390, bush 135, cat on it', 390, { x: 135, y: 600 }, [[130, 590]]],
  ['390, bush 255, two cats on it', 390, { x: 255, y: 600 }, [[250, 590], [262, 595]]],
];
for (const [name, W, spot, cats] of cases) {
  const y = scene(W, spot, cats);
  for (let i = 0; i < 40; i++) y.update(1 / 30);
  for (const e of y.entities) {
    const dx = Math.abs(e.x - spot.x), dy = e.y - spot.y;
    const near = dy > -150 && dy < 120;
    assert.ok(!near || dx >= 92, `${name}: cat at (${e.x.toFixed(0)},${e.y}) stands clear of the bush at (${spot.x},${spot.y})`);
    assert.ok(e.x >= 24 && e.x <= W - 24, `${name}: cat stays inside the yard`);
  }
  const es = y.entities;
  for (let i = 0; i < es.length; i++) for (let j = i + 1; j < es.length; j++)
    assert.ok(Math.abs(es[i].x - es[j].x) >= 74 || Math.abs(es[i].y - es[j].y) >= 30, `${name}: yard cats' name tags clear each other`);
}
// Two cats pushed to the same side keep their name tags apart (320px yard, bush left of mid).
const pair = scene(320, { x: 110, y: 560 }, [[150, 520], [170, 530]]);
for (let i = 0; i < 60; i++) pair.update(1 / 30);
const [p1, p2] = pair.entities;
assert.ok(Math.abs(p1.x - p2.x) >= 70 || Math.abs(p1.y - p2.y) >= 30, `320: two yard cats' tags clear each other (${p1.x.toFixed(0)} vs ${p2.x.toFixed(0)})`);
for (const e of pair.entities) assert.ok(Math.abs(e.x - 110) >= 92, '320: both cats still clear of the bush');
// Four wandering cats (the phone cap) crowded on one side of a 320px yard: after settling, no two
// name tags overlap for more than a brief moment over 30 seconds (seeded wander, several bushes).
let seed = 7;
const rand = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
for (const bx of [100, 142, 178, 230]) {
  const crowd = scene(320, { x: bx, y: 600 }, [[236, 620], [240, 640], [232, 660], [250, 600]]);
  for (const e of crowd.entities) {
    const clamp = e.update;
    e.update = function () { this.x += (rand() - .5) * 6; this.y += (rand() - .5) * 4; clamp.call(this); };
  }
  let run = 0, worst = 0;
  for (let f = 0; f < 900; f++) {
    crowd.update(1 / 30);
    if (f < 60) continue;
    const es = crowd.entities;
    let hit = false;
    for (let i = 0; i < es.length; i++) for (let j = i + 1; j < es.length; j++)
      if (Math.abs(es[i].x - es[j].x) < 70 && Math.abs(es[i].y - es[j].y) < 26) hit = true;
    for (const e of es) if (Math.abs(e.x - bx) < 88 && e.y - 600 > -150 && e.y - 600 < 120) hit = true;
    run = hit ? run + 1 : 0; worst = Math.max(worst, run);
  }
  assert.ok(worst <= 10, `320, bush ${bx}, four wandering cats: longest overlap ${worst} frames`);
}
// A found (or absent) wild cat leaves the yard cats where they are.
const still = scene(390, { x: 195, y: 650 }, [[195, 640]]);
still.hide.found = true;
for (let i = 0; i < 40; i++) still.update(1 / 30);
assert.equal(still.entities[0].x, 195, 'a found wild cat does not move the yard cats');
console.log('check-cat-bond-vip-seek-layout: OK (yard cats keep clear of the hiding cat\'s bush)');
