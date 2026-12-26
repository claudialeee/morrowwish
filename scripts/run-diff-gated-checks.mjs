// Runs the diff-gated game checks (scripts/diff-gated-checks.mjs) that a diff selects.
//   node scripts/run-diff-gated-checks.mjs --base <ref> [--head <ref>] [--kind node|browser|host]... [--group <g>] [--only <script>] [--list|--groups-json]
//   node scripts/run-diff-gated-checks.mjs --paths-file <file of NUL- or newline-separated paths> ...
// --list prints the selection and runs nothing; --groups-json prints the selected CI groups ("node" and one per game with
// browser checks) as a JSON array. --group runs one group. Without --kind it runs node and browser checks (host checks
// need a local VIP harness and are only listed). Browser checks get a static server of src/vip-games/ on 127.0.0.1 at a
// port the OS picks, passed in their *_ORIGIN variable. Each check runs once, from the repo root, in its own process;
// one line per check ("<script> exit=<n> <seconds>s"); the runner exits 1 when any check fails.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { spawn, execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { CHECKS, selectChecks } from './diff-gated-checks.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2), opt = name => { const i = args.indexOf(name); return i < 0 ? null : args[i + 1]; };
const kinds = args.flatMap((a, i) => a === '--kind' ? [args[i + 1]] : []);
const want = kinds.length ? kinds : ['node', 'browser'];
for (const k of want) if (!['node', 'browser', 'host'].includes(k)) { console.error('unknown --kind ' + k); process.exit(2); }

let paths;
if (opt('--paths-file')) paths = fs.readFileSync(opt('--paths-file'), 'utf8').split(/[\0\n]/).filter(Boolean);
else if (opt('--base')) paths = execFileSync('git', ['diff', '--no-renames', '--name-only', '-z', opt('--base'), opt('--head') || 'HEAD'], { cwd: root, encoding: 'utf8', maxBuffer: 64 << 20 }).split('\0').filter(Boolean);
else { console.error('usage: --base <ref> [--head <ref>] | --paths-file <file>'); process.exit(2); }

const selected = selectChecks(paths, { root });
if (args.includes('--groups-json')) { console.log(JSON.stringify([...new Set(selected.filter(c => c.kind !== 'host').map(c => c.group))])); process.exit(0); }
for (const k of ['node', 'browser', 'host']) console.log('diff-gated ' + k + ': ' + (selected.filter(c => c.kind === k).map(c => c.script).join(' ') || '(none)'));
if (args.includes('--list')) process.exit(0);
const group = args.includes('--group') ? opt('--group') : null;
if (group !== null && (!group || !CHECKS.some(c => c.group === group))) { console.error('--group needs one of: ' + [...new Set(CHECKS.map(c => c.group))].join(' ')); process.exit(2); }
const run = selected.filter(c => want.includes(c.kind) && (group === null || c.group === group));
// --only <script> narrows the run to one selected check (re-running a failure by hand).
if (args.includes('--only')) { const only = opt('--only'); const keep = only ? run.filter(c => c.script === only) : []; run.length = 0; run.push(...keep); if (!run.length) { console.error('--only ' + (only || '(no value)') + ' is not selected'); process.exit(2); } }
if (group !== null && !run.length) { console.error('--group ' + group + ' selected no checks for this diff'); process.exit(2); }

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif',
  '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.txt': 'text/plain; charset=utf-8' };
// Loopback-only static server for the VIP game copies (no login: these are the source files the browser checks read).
function serveVipGames() {
  const base = fs.realpathSync(path.join(root, 'src/vip-games'));
  const inside = f => f === base || f.startsWith(base + path.sep);
  const server = http.createServer((req, res) => {
    try {
      const raw = new URL(req.url, 'http://127.0.0.1').pathname, rel = decodeURIComponent(raw);
      if (rel.includes('\0')) { res.writeHead(400).end(); return; }
      let file = path.join(base, rel);
      if (!inside(file)) { res.writeHead(403).end(); return; }
      if (fs.existsSync(file) && fs.statSync(file).isDirectory()) {
        if (!rel.endsWith('/')) { res.writeHead(301, { Location: raw.replace(/^\/+/, '/') + '/' }).end(); return; }
        file = path.join(file, 'index.html');
      }
      if (!fs.existsSync(file)) { res.writeHead(404).end(); return; }
      const real = fs.realpathSync(file);
      if (!inside(real) || !fs.statSync(real).isFile()) { res.writeHead(403).end(); return; }
      res.writeHead(200, { 'Content-Type': TYPES[path.extname(real).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-store' }).end(fs.readFileSync(real));
    } catch { if (!res.headersSent) res.writeHead(400); res.end(); }
  });
  return new Promise(ok => server.listen(0, '127.0.0.1', () => ok(server)));
}

const server = run.some(c => c.kind === 'browser') ? await serveVipGames() : null;
const origin = server ? 'http://127.0.0.1:' + server.address().port : '';
if (server) console.log('static server for src/vip-games/: ' + origin);
let failed = 0;
for (const c of run) {
  const env = { ...process.env };
  if (c.kind === 'browser') env[c.origin] = origin;
  const t0 = Date.now();
  const code = await new Promise(ok => spawn(process.execPath, [...process.execArgv, 'scripts/' + c.script + '.mjs'], { cwd: root, env, stdio: 'inherit' }).on('close', (n, sig) => ok(n ?? sig)));
  if (code !== 0) failed++;
  console.log(c.script + ' exit=' + code + ' ' + ((Date.now() - t0) / 1000).toFixed(1) + 's');
}
server?.close();
const hostOnly = selected.filter(c => c.kind === 'host' && !want.includes('host')).map(c => c.script);
console.log('diff-gated checks: ' + (run.length - failed) + '/' + run.length + ' passed' + (hostOnly.length ? '; NOT RUN here, needs a local VIP harness (--kind host): ' + hostOnly.join(' ') : ''));
process.exit(failed ? 1 : 0);
