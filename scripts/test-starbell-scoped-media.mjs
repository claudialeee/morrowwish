// Decode changed media in the actual Chromium engine; no production traffic.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import {chromium} from 'playwright';
const [base,head]=process.argv.slice(2);
const changed=execFileSync('git',['diff','--no-renames','--name-only','-z',base,head,'--','public/cat-bond/assets'],{encoding:'utf8'}).split('\0').filter(Boolean);
const browser=await chromium.launch({headless:true});
try{
 const page=await browser.newPage();
 for(const path of changed){
  assert.match(path,/\.(webp|png|jpe?g|avif)$/i);assert.ok(fs.statSync(path).isFile());
  const ext=path.split('.').pop().toLowerCase(),mime=ext==='jpg'?'jpeg':ext;
  const info=await page.evaluate(async uri=>{const im=new Image();im.src=uri;await im.decode();return [im.naturalWidth,im.naturalHeight]},'data:image/'+mime+';base64,'+fs.readFileSync(path).toString('base64'));
  assert.ok(info.every(n=>n>0),path);
  // Map backgrounds and battle plates are coordinate-sensitive. A changed aspect
  // ratio needs a full layout review rather than silent reuse of old evidence.
  if(/\/resonance-world-v2\/|\/combat\/.*arena|\/mobile-portrait\/.*(?:map|chase)/i.test(path)){
    let previous;
    try { previous=execFileSync('git',['show',base+':'+path],{maxBuffer:32*1024*1024}); } catch(e){if(e.status!==128)throw e;}
    if(previous){
      const old=await page.evaluate(async uri=>{const im=new Image();im.src=uri;await im.decode();return [im.naturalWidth,im.naturalHeight]},'data:image/'+mime+';base64,'+previous.toString('base64'));
      assert.equal(info[0]*old[1],info[1]*old[0],'Coordinate-sensitive asset aspect ratio changed: '+path+'; requires full layout acceptance');
    }
  }
  console.log('Decoded changed artwork',path,...info);
 }
}finally{await browser.close()}
