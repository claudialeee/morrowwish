// VIP Starbell story: what the player chose in the library and at the start of the finale comes back in later scenes.
// Each echo swaps the text of one line (same speaker, same line count), so save cursors and line gates stay valid.
import assert from 'node:assert/strict';
const base=new URL('../game/js/resonance/',import.meta.url).href;
const {campaign}=await import(base+'campaign.mjs');
const {makeEngine,CHOICE_ECHOES}=await import(base+'engine.mjs');
const {developerCheckpoint}=await import(base+'developer-preview.mjs');
const byId=Object.fromEntries(campaign.scenes.map(x=>[x.id,x])),order=Object.fromEntries(campaign.scenes.map((x,i)=>[x.id,i]));
const at=(scene,choices)=>{const {story}=developerCheckpoint(scene);return makeEngine(campaign,{...story,choices:{...story.choices,...choices}}).view().current;};
let n=0;
assert.ok(CHOICE_ECHOES.length>=7,'echoes exist');
for(const [scene,line,from,pick,text] of CHOICE_ECHOES){
 assert.ok(byId[scene]&&byId[from],scene+' and '+from+' exist');
 assert.ok(order[from]<order[scene],from+' comes before '+scene);
 assert.ok(byId[from].choices.some(c=>c.id===pick),from+' offers '+pick);
 assert.ok(byId[scene].lines[line],scene+' has line '+line);
 assert.ok(text.zh&&text.en&&text.zh!==byId[scene].lines[line].text.zh&&text.en!==byId[scene].lines[line].text.en,scene+' '+pick+': both languages differ from the default');
 const v=at(scene,{[from]:pick});
 assert.deepEqual(v.lines[line].text,text,scene+': line '+line+' echoes '+from+'='+pick);
 assert.equal(v.lines[line].speaker,byId[scene].lines[line].speaker,scene+': same speaker');
 assert.equal(v.lines.length,byId[scene].lines.length,scene+': same line count');
 n++;
}
// Every choice in M-03, M-04 and B-01 changes something later or keeps the default on purpose; different picks give different lines.
for(const [scene,line,from] of [['finale:B-01',9,'library:M-04'],['finale:B-02',6,'finale:B-01'],['finale:B-04',7,'library:M-03']]){/* story build (morning letters, final text read by fresh readers): the line moved; same check on its new index */
 const texts=byId[from].choices.map(c=>at(scene,{[from]:c.id}).lines[line].text.en);
 assert.equal(new Set(texts).size,texts.length,scene+': each '+from+' choice reads differently');n++;
}
const plain=at('finale:B-04',{'library:M-03':'details'});
assert.deepEqual(plain.lines[7].text,byId['finale:B-04'].lines[7].text,'the details choice keeps the default line');n++;
console.log('VIP Starbell choice echo tests passed ('+n+' checks).');
