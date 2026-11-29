// Validate changed raster media without starting Chromium or a web server.
// The exact staged preview route is still independently tested in Chromium.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
const [base,head]=process.argv.slice(2);
assert.match(base,/^[a-f0-9]{40}$/);assert.match(head,/^[a-f0-9]{40}$/);
execFileSync('python3',['scripts/check-starbell-scoped-media.py',base,head],{stdio:'inherit'});
