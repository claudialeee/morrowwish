// The VIP access code lives only in the Cloudflare Pages secret: no workflow may hold it as a literal or overwrite that secret.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
const dir=process.argv[2]||'.github/workflows';
const bad=[];
for(const f of fs.readdirSync(dir).filter(f=>/\.ya?ml$/.test(f))){
  fs.readFileSync(path.join(dir,f),'utf8').split('\n').forEach((line,i)=>{
    const at=f+':'+(i+1);
    const m=/(?<![{$])\bVIP_ACCESS_CODE\s*[:=]\s*(\S.*?)\s*$/.exec(line.replace(/\s+#.*$/,''));
    if(m&&m[1]!=='${{ secrets.VIP_ACCESS_CODE }}'&&!/^["']?\$/.test(m[1]))bad.push(at+' assigns VIP_ACCESS_CODE a literal');
    if(/secret\s+put\s+VIP_ACCESS_CODE/.test(line))bad.push(at+' overwrites the Cloudflare VIP_ACCESS_CODE secret');
  });
}
assert.deepEqual(bad,[],'VIP access code in workflows (values never printed):\n'+bad.join('\n'));
console.log('workflows hold no VIP access code literal and never overwrite the Cloudflare secret');
