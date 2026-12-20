// The VIP access code lives only in the Cloudflare Pages secret: workflows may only reference secrets.VIP_ACCESS_CODE
// or the shell variable it fills, and nothing in workflows or scripts may write that Pages secret.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
const dir=process.argv[2]||'.github/workflows',scriptsDir=process.argv[3]||'scripts';
const allowed=/\$\{\{\s*secrets\.VIP_ACCESS_CODE\s*\}\}|\$\{VIP_ACCESS_CODE(:\+)?|\$VIP_ACCESS_CODE\b/g;
const bad=[];
const scan=(file,lines,workflow)=>lines.forEach((line,i)=>{
  const at=path.basename(file)+':'+(i+1);
  if(/secret\s+(put|delete|bulk)\b[^\n]*VIP_ACCESS_CODE|pages\/projects\/[^\n]*secret|VIP_ACCESS_CODE[^\n]*secret\s+(put|delete|bulk)\b/i.test(line))bad.push(at+' writes the Cloudflare VIP_ACCESS_CODE secret');
  if(!workflow||!line.includes('VIP_ACCESS_CODE'))return;
  const rest=line.replace(allowed,'');
  if(/vars\.VIP_ACCESS_CODE/.test(line))bad.push(at+' reads VIP_ACCESS_CODE from plain-text vars');
  else if(/VIP_ACCESS_CODE\s*["']?\s*[:=]/.test(rest)&&!/VIP_ACCESS_CODE\s*["']?\s*:\s*\$\{\{\s*secrets\.VIP_ACCESS_CODE\s*\}\}\s*[},]?\s*$/.test(line))bad.push(at+' assigns VIP_ACCESS_CODE something other than secrets.VIP_ACCESS_CODE');
  else if(/\$\{VIP_ACCESS_CODE:[-=?]/.test(line))bad.push(at+' gives VIP_ACCESS_CODE a fallback value');
});
for(const f of fs.readdirSync(dir).filter(f=>/\.ya?ml$/.test(f)))scan(f,fs.readFileSync(path.join(dir,f),'utf8').split('\n'),true);
if(fs.existsSync(scriptsDir))for(const f of fs.readdirSync(scriptsDir).filter(f=>/\.(mjs|js|sh|py)$/.test(f)&&f!=='test-workflow-vip-secret.mjs'))scan(f,fs.readFileSync(path.join(scriptsDir,f),'utf8').split('\n'),false);
assert.deepEqual(bad,[],'VIP access code handling (values never printed):\n'+bad.join('\n'));
console.log('workflows only reference secrets.VIP_ACCESS_CODE and nothing writes the Cloudflare secret');
