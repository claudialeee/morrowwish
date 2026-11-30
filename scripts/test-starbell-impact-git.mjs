// Exercise the real CLI against synthetic Git histories, with no browser,
// deployment, production access, or dependency on historical commit IDs.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtempSync,mkdirSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
const script=fileURLToPath(new URL('./starbell-test-impact.mjs',import.meta.url)),root=mkdtempSync(join(tmpdir(),'impact-git-'));
const git=(...a)=>execFileSync('git',a,{cwd:root,encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim();
const put=(p,s)=>{const f=join(root,p);mkdirSync(dirname(f),{recursive:true});writeFileSync(f,s);};
const css='public/cat-bond/css/rpg-portrait.css',entry='public/cat-bond/index.html',spatial='public/cat-bond/js/resonance/canon22-spatial.mjs';
const p='export function paintSpatial(c,p){if(p.kind==="stars"){light()}else{bridge()}} export function spatialInput(p){return p}';
const garden='public/cat-bond/js/sunlit-garden.js',gallery='public/cat-bond/js/resonance/story-gallery.mjs';
const gardenCode='(()=>{function drawPostgameResidents(){place()} function enter(){load()}})();';
try{
 git('init','-q');git('config','user.name','CI');git('config','user.email','ci@example.invalid');
 put(css,'@media(max-width:700px){#stage :is(.sg-npc-talk-marker,.other){display:none}}');
 put(entry,'<script src="a.js?v=1"></script>');put(spatial,p);put(garden,gardenCode);put(gallery,'export const x=1;');
 put('public/cat-bond/js/state.js','const x=1;');git('add','.');git('commit','-qm','baseline');const base=git('rev-parse','HEAD');
 function scenario(name,changes,want){
  git('reset','--hard',base);git('clean','-fd');
  for(const [path,s] of Object.entries(changes))put(path,s);
  git('add','.');git('commit','-qm',name);const head=git('rev-parse','HEAD');
  const out=execFileSync(process.execPath,[script,base,head],{cwd:root,encoding:'utf8'}).trim();
  assert.equal(out,want,name);console.log('PASS real Git impact:',name,out);
 }
 scenario('new unrelated hash, marker style only',{[css]:'@media(max-width:700px){#stage :is(.other){display:none} .sg-npc-talk-marker{color:red}}'},'npc-dialogue');
 scenario('two independent shared scopes',{[css]:'.other{display:none}',[spatial]:p.replace('light()','ring()')},'full');
 scenario('mixed valid scoped changes',{[css]:'@media(max-width:700px){#stage :is(.other){display:none}}',[spatial]:p.replace('light()','ring()'),[entry]:'<script src="a.js?v=2"></script>'},'npc-dialogue,star-steps');
 scenario('other CSS target changed',{[css]:'@media(max-width:700px){#stage :is(.sg-npc-talk-marker,.other){display:block}}'},'full');
 scenario('engine changed',{[spatial]:p.replace('return p','return null')},'full');
 scenario('entry script identity changed',{[entry]:'<script src="b.js?v=2"></script>'},'full');
 scenario('layout only',{[garden]:gardenCode.replace('place()','anchor()')},'garden-layout');
 scenario('gallery only',{[gallery]:'export const x=2;'},'story-gallery');
 scenario('layout plus gallery shares one pass',{[garden]:gardenCode.replace('place()','anchor()'),[gallery]:'export const x=2;'},'garden-layout,story-gallery');
 scenario('unknown shared garden behavior',{[garden]:gardenCode.replace('load()','erase()')},'full');
 scenario('full dialogue supersedes narrow scopes',{[garden]:gardenCode.replace('place()','anchor()'),[gallery]:'export const x=2;','scripts/test-starbell-postgame-npc.mjs':'// test'},'npc-dialogue');
 scenario('test-only NPC changes',{'scripts/test-starbell-postgame-npc.mjs':'// test'},'npc-dialogue');
 scenario('shared state changed',{'public/cat-bond/js/state.js':'const x=2;'},'full');
 scenario('cache-busting only',{[entry]:'<script src="a.js?v=2"></script>'},'telemetry');
 scenario('CI-only follow-up',{'scripts/test-starbell-impact-git.mjs':'// policy fixture'},'telemetry');
 git('reset','--hard',base);git('clean','-fd');
 put(css,'@media(max-width:700px){#stage :is(.other){display:none}}');
 git('add','.');git('commit','-qm','accepted NPC change');const accepted=git('rev-parse','HEAD');
 put(spatial,p.replace('light()','ring()'));git('add','.');git('commit','-qm','subsequent spatial change');const next=git('rev-parse','HEAD');
 const select=(from,to)=>execFileSync(process.execPath,[script,from,to],{cwd:root,encoding:'utf8'}).trim();
 assert.equal(select(base,next),'npc-dialogue,star-steps');
 assert.equal(select(accepted,next),'star-steps');
 console.log('PASS accepted baseline eliminates already validated NPC scope');
}finally{rmSync(root,{recursive:true,force:true});}
