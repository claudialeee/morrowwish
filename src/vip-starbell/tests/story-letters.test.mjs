// VIP Starbell story build: letter-aware lines (LETTER_BEATS), the narrativeRevision 6 migration, letter delivery in the garden,
// L6 before the chapter 6 card, the courier-bundle card, the opening letter steps and the title's letter line.
import assert from 'node:assert/strict';import fs from 'node:fs';
const base=new URL('../game/js/resonance/',import.meta.url).href;
const read=rel=>fs.readFileSync(new URL(rel,import.meta.url),'utf8');
const {campaign}=await import(base+'campaign.mjs?v=vip-letters-1');
const {makeEngine,LETTER_BEATS}=await import(base+'engine.mjs');
const {developerCheckpoint}=await import(base+'developer-preview.mjs');
const LP=await import(base+'letter-post.mjs');
const M=await import(base+'morning-letters.mjs');
let n=0;const bad=[];const check=(name,fn)=>{try{fn();n++;}catch(e){bad.push(name+': '+String(e.message).split('\n')[0]);}};
const byId=Object.fromEntries(campaign.scenes.map(x=>[x.id,x]));
const story=id=>JSON.parse(JSON.stringify(developerCheckpoint(id).story));
const view=(id,letters)=>makeEngine(campaign,story(id)).view(letters?{letters}:undefined).current;

check('each letter-aware line keeps its speaker and line count, and reads the letter only when it was opened',()=>{
 const owner={'forest:R-01':'L1','forge:E-04':'L2','library:M-04':'L4','finale:B-02':'L3'};
 for(const [scene,id,lines] of LETTER_BEATS){assert.equal(owner[scene],id,scene);const plain=byId[scene].lines,with_=view(scene,[id]),without=view(scene,[]);
  assert.equal(with_.lines.length,without.lines.length,scene);
  for(const i of Object.keys(lines)){assert.equal(without.lines[i].speaker,plain[i].speaker,scene+' '+i);assert.notEqual(without.lines[i].text.zh,with_.lines[i].text.zh,scene+' '+i+' differs');assert.equal(without.lines[i].text.zh,lines[i].zh);}
  for(const [i,l] of with_.lines.entries())if(!(i in lines))assert.equal(l.text.zh,without.lines[i].text.zh,scene+' only the listed lines change');}});
check('a missing letter list means none opened (the fallback text shows)',()=>{for(const [scene,,lines] of LETTER_BEATS){const v=makeEngine(campaign,story(scene)).view().current;for(const i of Object.keys(lines))assert.equal(v.lines[i].text.zh,lines[i].zh,scene);}});
check('narrativeRevision 6: a save inside a rewritten scene restarts that scene; other scenes keep their place',()=>{
 assert.equal(campaign.narrativeRevision,6);assert.ok(campaign.narrativeRevisedScenes6.includes('finale:B-01'));
 const s=story('finale:B-01');s.narrativeRevision=5;s.cursor=3;assert.equal(makeEngine(campaign,s).snapshot().cursor,0);
 const t=story('sky:S-04');t.narrativeRevision=5;t.cursor=2;assert.equal(makeEngine(campaign,t).snapshot().cursor,2);
 const u=story('finale:B-01');u.narrativeRevision=6;u.cursor=3;assert.equal(makeEngine(campaign,u).snapshot().cursor,3,'a v6 save is left alone');});
check('the v5 list is unchanged (v5 saves still migrate as before)',()=>{assert.ok(Array.isArray(campaign.narrativeRevisedScenes)&&campaign.narrativeRevisedScenes.length>0);assert.notDeepEqual(campaign.narrativeRevisedScenes,campaign.narrativeRevisedScenes6);});
const save=(done=[],extra={})=>({resonance:{openingMet:true,completed:['prologue:P-05',...done]},...extra});
check('the garden hands over L6 after F-05 if the story moved on without it, never after the finale starts',()=>{
 const S=save(['harbor:H-05','starfall:F-05']);assert.deepEqual(LP.pending(S,'2026-12-25'),{id:'L6'});
 M.markOpened(S,M.letterOf('L6'),'2026-12-25');assert.notEqual(LP.pending(S,'2026-12-25')?.id,'L6');
 const T=save(['starfall:F-05','finale:B-01']);assert.notEqual(LP.pending(T,'2026-12-25')?.id,'L6');});
check('L6 does not use up the day (the morning letter can still come)',()=>{const S=save(['harbor:H-05']);M.stamp(S,'2026-12-24');M.markOpened(S,M.letterOf('L6'),'2026-12-25');assert.equal(M.due(S,'2026-12-25')?.id,'L1');});
check('the title line: today once the letter is due, tomorrow before, none when nothing is coming',()=>{
 const store={};globalThis.localStorage={getItem:k=>store[k]??null,setItem:(k,v)=>{store[k]=String(v);}};
 const S=save(['harbor:H-05'],{gameStarted:true});M.stamp(S,'2026-12-25');LP.record(S);
 assert.equal(LP.titleText(true,'2026-12-25'),M.UI.titleTomorrow[1]);assert.equal(LP.titleText(true,'2026-12-26'),M.UI.titleToday[1]);assert.equal(LP.titleText(false,'2026-12-26'),M.UI.titleToday[0],'zh');
 const N={resonance:{openingMet:false,completed:[]}};LP.record(N);assert.equal(LP.titleText(true,'2026-12-26'),M.UI.titleToday[1],'the title screen default state does not overwrite the record (review r1 #1)');
 LP.record({});assert.equal(LP.titleText(true,'2026-12-26'),M.UI.titleToday[1]);LP.record({gameStarted:true,resonance:{completed:[]}});assert.equal(LP.titleText(true,'2026-12-26'),null,'a new started save with no story clears it (review r2 #6)');LP.record(S);
 M.markOpened(S,M.compose(S,M.due(S,'2026-12-26')),'2026-12-26');LP.record(S);assert.equal(LP.titleText(true,'2026-12-27'),null,'nothing coming until chapter 2 ends');delete globalThis.localStorage;});
check('the B-02 mist quotes only what was forgotten: three forest bells keep Fern, three forge bells keep Pip\'s name',()=>{
 const v=b=>makeEngine(campaign,story('finale:B-02')).view({guardianBells:b}).current.lines[13];
 assert.match(v({}).text.zh,/芽……芽什么来着.*歪耳灯/);assert.equal(v({}).narration,true);
 assert.doesNotMatch(v({forest:3}).text.zh,/芽/);assert.match(v({forest:3}).text.zh,/歪耳灯/);
 assert.doesNotMatch(v({forge:3}).text.zh,/歪耳灯/);assert.match(v({forge:3}).text.zh,/芽.*小栗……他长什么样/);
 const both=v({forest:3,forge:3});assert.doesNotMatch(both.text.zh,/芽|歪耳灯/);assert.equal(both.narration,true);});
check('E-02 "space": Luna leaves a letter and the door stays shut (E-03 then says she left Gran a letter)',()=>{const r=byId['epilogue:E-02'].choiceResponses;
 assert.doesNotMatch(r.space.map(l=>l.text.zh).join(''),/敲门|门铃又响/);for(const k of ['listen','help'])assert.match(r[k].map(l=>l.text.zh).join(''),/门铃又响/);});
check('chapter cards head a narration line with the scene title, never "You"; B-02 release art follows the pendant line',()=>{
 assert.match(read('../game/js/resonance/chapter-cinematics.mjs'),/const name=line\.narration\?\{zh:s\.title\.zh,en:s\.title\.en\}/);
 assert.match(read('../game/js/resonance/narrative-host.mjs'),/phase=cursor>=releaseAt\?"release":"paw"/);assert.equal(byId['finale:B-02'].lines.findIndex(l=>/松开了按着铃坠/.test(l.text.zh)),7);});
check('encounter Skip obeys the 0.5 s guard before it moves the step',()=>{assert.match(read('../game/js/resonance/npc-world.mjs'),/skip\.onclick=\(\)=>\{if\(window\.SBPace&&!window\.SBPace\.ready\("cb-encounter"\)\)return;[^}]*step=lines\.length-1;render\(\);\}/);});
check('L6 then the chapter 6 card survives a reload: l6Card is kept until the card shows and resumes on load',()=>{const s=read('../game/js/rpg/win-card.mjs');
 assert.match(s,/R\.l6Card=1/);assert.match(s,/if\(c\?\.id==="starfall"&&S\.vipRpg\?\.l6Card\)\{delete S\.vipRpg\.l6Card;try\{win\.State\?\.save\?\.\(\);\}catch\{\}\}\/\* review r2 #5: cleared as the chapter 6 card shows \*\/showLandCard\(/);assert.match(s,/rpg\(S\)\.l6Card&&done\.includes\("starfall:F-05"\)&&!done\.includes\("finale:B-01"\)/);
 const S={resonance:{openingMet:true,completed:['prologue:P-05','starfall:F-05']},vipRpg:{l6Card:1}};assert.notEqual(LP.pending(S,'2026-12-25')?.id,'L6','win-card owns L6 while l6Card is set');});
check('delivery: garden only, waits for a quiet screen, marks read on close, re-checks on save change',()=>{const s=read('../game/js/resonance/letter-post.mjs');
 assert.match(s,/scene!=="yard"/);assert.match(s,/cat-bond-garden-entered/);assert.match(s,/cat-bond-active-save-changed/);assert.match(s,/showLetter\(document,c,\(\)=>\{if\(W\.State\?\.S!==S\)return;markOpened\(S,c\)/);assert.match(s,/SBPace\?\.wait/);
 assert.match(read('../game/js/resonance/integration-entry.mjs'),/import "\.\/letter-post\.mjs/);});
check('F-05: the L6 letter opens before the chapter 6 card, and the card waits while a letter is up',()=>{const s=read('../game/js/rpg/win-card.mjs');
 assert.match(s,/c\?\.id==="starfall"&&!hasLetter\(S,"L6"\)/);assert.match(s,/talkOpen=\(\)=>!!doc\.querySelector\("#sb-letter,/);});
check('S-03: the courier-bundle card shows once at line 5 (Finn\'s bundle), behind the 0.5 s tap guard',()=>{const s=read('../game/js/resonance/narrative-host.mjs');
 assert.match(byId['sky:S-03'].lines[5].text.zh,/寄存了一捆/);assert.match(s,/openedScene==="sky:S-03"&&view\.cursor===5&&!root\.dataset\.bundleArt/);assert.match(s,/function showSceneArt[\s\S]{0,1600}SBPace\?\.GUARD/);});
check('opening: the letter steps come before Luna, each page holds at most 2 texts, and the warning is last',()=>{const s=read('../game/js/resonance/npc-world.mjs');
 assert.match(s,/const lines=\[\.\.\.letterRows,/);assert.match(s,/SBPace\.ready\("cb-encounter"\)/);for(const sc of M.screens(M.letterOf('L0')))assert.ok(sc.lines.length<=2);
 assert.match(s,/\["暮铃","Luna","不是我写的。"[^\n]*\n \["暮铃","Luna","喵——小心/);});
check('the title shows the letter line in place of the check-in line, in the same pill',()=>{const s=read('../game/js/main.js');assert.match(s,/lt=window\.SBLetterTitle\?\.\(en\)/);assert.match(s,/addEventListener\('sb-letter-title',renderIntroLocale\)/);});
check('no new art slot points at a missing file',()=>{const s=read('../game/js/resonance/vip-art-slots.mjs');for(const id of ['morning-letter','luna-letter','courier-bundle','starfall-empty-camp']){const m=s.match(new RegExp('"'+id+'":"([^"]+)"'));assert.ok(m,id);assert.ok(fs.existsSync(new URL('../game/'+m[1],import.meta.url)),m[1]);}});
check('a letter says "another tomorrow" only when the next one will come (review r2 #3)',()=>{const T=M.LETTERS.L0.pages.at(-1).at(-1);
 const fresh=save([]);assert.equal(M.moreAfter(fresh,'L0'),false);assert.ok(!M.letterOf('L0',false,false).pages.flat().includes(T));assert.ok(M.letterOf('L0').pages.flat().includes(T));
 assert.ok(!read('../game/js/resonance/npc-world.mjs').includes('letterOf("L0"))'),'the opening passes moreAfter');
 const S=save(['harbor:H-05','forest:R-04']);M.stamp(S,'2026-12-24');assert.equal(M.moreAfter(S,'L1'),true,'chapter 2 already done: L2 will come');
 assert.ok(M.compose(S,M.due(S,'2026-12-25')).pages.flat().some(p=>/明天，还有一封/.test(p[0])));
 const U=save(['harbor:H-05']);M.stamp(U,'2026-12-24');assert.ok(!M.compose(U,M.due(U,'2026-12-25')).pages.flat().some(p=>/明天/.test(p[0])),'chapter 2 not done: no promise');
 const E=save(['epilogue:E-03']);assert.equal(M.moreAfter(E,'L5'),true,'after the ending a letter always comes');});
check('every module this build changed is imported under one cache tag (review r1 #9, r2 #4)',()=>{const seen={};const walk=d=>{for(const e of fs.readdirSync(d,{withFileTypes:true})){const f=d+'/'+e.name;if(e.isDirectory())walk(f);else if(/\.(mjs|js|html)$/.test(e.name))for(const m of fs.readFileSync(f,'utf8').matchAll(/([A-Za-z0-9_-]+\.mjs)\?v=([A-Za-z0-9._-]+)/g))(seen[m[1]]??=new Set()).add(m[2]);}};
 walk(new URL('../game',import.meta.url).pathname);for(const [mod,tags] of Object.entries(seen))if(tags.has('vip-letters-1'))assert.equal(tags.size,1,mod+' under '+[...tags].join(','));
 for(const mod of ['morning-letters.mjs','letter-post.mjs','campaign.mjs','engine.mjs','win-card.mjs','title-entry.mjs','world-bridge.mjs','bell-score.mjs'])assert.ok(seen[mod]?.has('vip-letters-1'),mod);});
check('the bundle card holds Auto dialogue and re-renders it on close (review r2 #1)',()=>{const s=read('../game/js/resonance/narrative-host.mjs');assert.match(s,/canAdvance:\(\)=>reconciliationReady\(\)&&!root\?\.querySelector\("\.res-scene-art"\)/);assert.match(s,/showSceneArt\(root,"courier-bundle",\(\)=>\{window\.SBPace\?\.mark\?\.\("dialogue"\);dialogue\?\.render\(\);\}/);});
if(bad.length){console.error(bad.join('\n'));console.error(`story-letters: ${bad.length} failed, ${n} passed`);process.exit(1);}console.log(`story-letters: ${n} checks pass`);
