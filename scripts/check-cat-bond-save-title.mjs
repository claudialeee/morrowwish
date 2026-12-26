// Cat Bond, public game (public/cat-bond) and VIP copy (src/vip-games/cat-bond): the title screen must never overwrite the real save. State.S is DEFAULT_STATE() until
// game.start() calls State.load() (开始冒险), so every save path before that (beforeunload, pagehide,
// visibilitychange, the 8 s autosave) must leave localStorage alone. Live bug 12-24: 7/20 cats -> 0.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
// Red-first runs point CB_PUBLIC_DIR or CB_VIP_DIR at an older copy.
const dirs = [['public', process.env.CB_PUBLIC_DIR || path.join(root, 'public/cat-bond/')], ['vip', process.env.CB_VIP_DIR || path.join(root, 'src/vip-games/cat-bond/')]];
let fail = 0;
for (const [label, dir] of dirs) {
  const ok = (c, m) => { if (!c) { fail++; console.error('FAIL ' + label + ': ' + m); } else console.log('ok   ' + label + ': ' + m); };
  // A copy that throws fails its own pass; the other copy is still checked.
  try {
  const store = new Map();
  const localStorage = { getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
  const real = JSON.stringify({ cats: Array.from({ length: 7 }, (_, i) => ({ uid: 'c' + i, species: 'k' + i, learned: [], battlesWon: 0 })), coins: 4321, fish: 9, dex: {} });
  store.set('catbond_save_v1', real);
  const win = {};
  const ctx = { window: win, localStorage, console, Date, Math, JSON, setTimeout() {}, setInterval() {}, document: { addEventListener() {} } };
  ctx.globalThis = ctx;
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(dir, 'js/data.js'), 'utf8'), ctx);
  vm.runInContext(fs.readFileSync(path.join(dir, 'js/state.js'), 'utf8'), ctx);
  const State = win.State || ctx.State;
  ok(!!State, 'state.js exposes State');
  // The title: page events fire before 开始冒险.
  State.save(); State.save();
  ok(store.get('catbond_save_v1') === real, 'saves before State.load() leave the real save untouched');
  // 开始冒险: load, then saving works again.
  ok(State.load() === true && State.S.cats.length === 7 && State.S.coins === 4321, 'State.load() reads the real save (7 cats)');
  State.S.coins = 5555; State.save();
  ok(JSON.parse(store.get('catbond_save_v1')).coins === 5555, 'after load, save() writes');
  // An explicit reset still clears the save.
  State.hardReset();
  ok(JSON.parse(store.get('catbond_save_v1')).cats.length === 0, 'hardReset() still writes the empty save');
  } catch (e) { ok(false, 'the check threw: ' + String(e && e.message || e).slice(0, 200)); }
}
if (fail) { console.error(fail + ' save-title check(s) failed'); process.exit(1); }
console.log('cat-bond save-title: ok (public and vip)');
