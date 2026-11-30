// From a fresh checkout of main with this script applied:
// node scripts/package-starbell-itch.mjs /path/to/persistent/release-output
// Requires Node 22+, git, ffmpeg/ffprobe, zip and unzip.
// After independently verifying the public itch release, save its reported
// runtimeSha256 in published-runtime.txt in the output directory. Subsequent
// invocations skip ZIP creation and upload when the runtime is unchanged.
// Upload manually or use itch.io Butler on the existing project's HTML channel.
// This script never deploys the website or starts a GitHub Actions run.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {stageStarbellProduction} from './stage-starbell-production.mjs';

const output = path.resolve(process.argv[2] || 'starbell-itch-release');
const bundle = path.join(output, 'starbell');
fs.mkdirSync(output, {recursive: true});
const pin = JSON.parse(fs.readFileSync(new URL('./starbell-production-pin.json', import.meta.url)));
const response = await fetch('https://morrowwish.vercel.app/starbell/release-version.json', {
  cache: 'no-store', signal: AbortSignal.timeout(15000),
});
assert.ok(response.ok, 'Cannot verify the live Starbell version');
assert.equal((await response.json()).sha, pin.sha, 'Production has not reached this pin');
await stageStarbellProduction(output);

const files = fs.readdirSync(bundle, {recursive: true, withFileTypes: true})
  .filter(entry => entry.isFile())
  .map(entry => path.join(entry.parentPath, entry.name))
  .sort();
assert.ok(files.length < 1000);
let total = 0;
const fingerprint = createHash('sha256');
for (const file of files) {
  const relative = path.relative(bundle, file);
  if (/^(?:adult-preview|cinematic-preview|duo-preview|duo-showcase)\.html$/.test(relative)) {
    fs.unlinkSync(file);
    continue;
  }
  if (/\.(?:html|js|css|webmanifest)$/.test(relative)) {
    let content = fs.readFileSync(file, 'utf8');
    if (relative === 'index.html') {
      content = content.replace(/<script>window\.ARCADE_GAME_ID="starbell-preview";[\s\S]*?<\/script>/, '<script>window.arcadeMetric=()=>{};</script>')
        .replace(/<script src="\/starbell\/_shared\/telemetry\.js[^"]*" defer><\/script>/, '')
        .replace('href="/" id="cb-home"', 'href="https://morrowwish.vercel.app/?utm_source=itch&utm_medium=portal&utm_campaign=starbell-echoes" target="_blank" rel="noopener" id="cb-home"')
        .replace('data-release-environment="production"', 'data-release-environment="itch"');
    }
    content = content.replace(/(^|["'`(=\s])\/starbell\//gm, '$1./');
    fs.writeFileSync(file, content);
  }
  const bytes = fs.readFileSync(file);
  total += bytes.length;
  assert.ok(bytes.length < 25 * 1024 * 1024, relative);
  if (!['release-version.json', 'preview-version.json'].includes(relative)) {
    const runtimeBytes = relative === 'index.html'
      ? bytes.toString().replace(/data-source-sha="[a-f0-9]{40}"/, 'data-source-sha="SOURCE_SHA"')
      : bytes;
    fingerprint.update(relative + '\0' + Buffer.byteLength(runtimeBytes) + '\0');
    fingerprint.update(runtimeBytes);
  }
}
assert.ok(total < 500 * 1024 * 1024);
const runtimeSha256 = fingerprint.digest('hex');
const recorded = path.join(output, 'published-runtime.txt');
if (fs.existsSync(recorded) && fs.readFileSync(recorded, 'utf8').trim() === runtimeSha256) {
  console.log('Runtime unchanged from the verified itch.io upload:', runtimeSha256);
  process.exit(0);
}
const manifest = {sha: pin.sha, runtimeSha256, bundle};
fs.writeFileSync(path.join(output, 'itch-build.json'), JSON.stringify(manifest) + '\n');
if (process.argv.includes('--butler')) {
  console.log(JSON.stringify(manifest));
  process.exit(0);
}
const zip = path.join(output, 'starbell-echoes-' + pin.sha.slice(0, 12) + '.zip');
fs.rmSync(zip, {force: true});
execFileSync('zip', ['-q', '-r', zip, '.'], {cwd: bundle});
execFileSync('unzip', ['-tq', zip]);
console.log(JSON.stringify({sha: pin.sha, runtimeSha256, zip, bytes: fs.statSync(zip).size}));
