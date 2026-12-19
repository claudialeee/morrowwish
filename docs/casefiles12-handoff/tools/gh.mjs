// Minimal GitHub REST helper for the ship lane. The token comes from the existing
// git credential helper (git credential fill) and never leaves this process: it is
// not printed, logged or written anywhere. Output is non-secret JSON fields only.
//   node docs/casefiles12-handoff/tools/gh.mjs GET <path>
//   node docs/casefiles12-handoff/tools/gh.mjs POST|PUT|PATCH <path> <json-body>
import {execFileSync} from 'node:child_process';
const [method, path, body] = process.argv.slice(2);
if (!method || !path) { console.error('usage: gh.mjs METHOD /path [json]'); process.exit(2); }
const out = execFileSync('git', ['credential', 'fill'], {input: 'protocol=https\nhost=github.com\n\n', encoding: 'utf8', stdio: ['pipe', 'pipe', 'ignore']});
const token = /^password=(.*)$/m.exec(out)?.[1];
if (!token) { console.error('no credential from git credential fill'); process.exit(1); }
const res = await fetch('https://api.github.com' + path, {
  method,
  headers: {Authorization: 'Bearer ' + token, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', 'User-Agent': 'ship-lane-script', ...(body ? {'Content-Type': 'application/json'} : {})},
  body: body || undefined,
});
const text = await res.text();
let data; try { data = JSON.parse(text); } catch { data = text; }
const redact = s => typeof s === 'string' ? s.split(token).join('<redacted>') : s;
console.log(JSON.stringify({status: res.status, data}, (k, v) => redact(v)));
if (res.status >= 400) process.exit(1);
