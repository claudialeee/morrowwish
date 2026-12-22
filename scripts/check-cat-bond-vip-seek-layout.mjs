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
    entities: cats.map(([x, yy]) => ({ x, y: yy, vx: 0, vy: 0, update() {}, cat: { uid: String(x) } })) });
  return y;
}
const cases = [
  ['390, bush near the left edge, cat above it', 390, { x: 73, y: 706 }, [[86, 608], [188, 608]]],
  ['390, bush mid-yard, cat on it', 390, { x: 195, y: 650 }, [[195, 640]]],
  ['320, bush near the right edge, cat on it', 320, { x: 280, y: 520 }, [[270, 500], [120, 500]]],
];
for (const [name, W, spot, cats] of cases) {
  const y = scene(W, spot, cats);
  for (let i = 0; i < 40; i++) y.update(1 / 30);
  for (const e of y.entities) {
    const dx = Math.abs(e.x - spot.x), dy = e.y - spot.y;
    const near = dy > -150 && dy < 120;
    assert.ok(!near || dx >= 85, `${name}: cat at (${e.x.toFixed(0)},${e.y}) stands clear of the bush at (${spot.x},${spot.y})`);
    assert.ok(e.x >= 24 && e.x <= W - 24, `${name}: cat stays inside the yard`);
  }
}
// Two cats pushed to the same side keep their name tags apart (320px yard, bush left of mid).
const pair = scene(320, { x: 110, y: 560 }, [[150, 470], [170, 480]]);
for (let i = 0; i < 60; i++) pair.update(1 / 30);
const [p1, p2] = pair.entities;
assert.ok(Math.abs(p1.x - p2.x) >= 70 || Math.abs(p1.y - p2.y) >= 30, `320: two yard cats' tags clear each other (${p1.x.toFixed(0)} vs ${p2.x.toFixed(0)})`);
for (const e of pair.entities) assert.ok(Math.abs(e.x - 110) >= 85, '320: both cats still clear of the bush');
// A found (or absent) wild cat leaves the yard cats where they are.
const still = scene(390, { x: 195, y: 650 }, [[195, 640]]);
still.hide.found = true;
for (let i = 0; i < 40; i++) still.update(1 / 30);
assert.equal(still.entities[0].x, 195, 'a found wild cat does not move the yard cats');
console.log('check-cat-bond-vip-seek-layout: OK (yard cats keep clear of the hiding cat\'s bush)');
