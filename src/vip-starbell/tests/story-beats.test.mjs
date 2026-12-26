// VIP Starbell story beats: earlier choices and guardian duel bells change what happens later, not only one sentence.
// - M-04 "distance": Luna leaves camp before F-03 (empty bedroll, the can left beside it); "anger" turns F-03 into the apology.
// - S-04 picks come back in F-03 when Luna is at camp.
// - Three bells on a region's guardian: Sunny holds on to that region's cat in F-02 / F-04 / F-05 (and B-01 line 7).
// - E-02 "help" hands over Gran's harbor letter when the story ends; "space" holds it until another region is revisited.
// Every beat keeps the line count and each line's speaker id, so cursors and gates stay valid.
import assert from 'node:assert/strict';
const base=new URL('../game/js/resonance/',import.meta.url).href;
const {campaign}=await import(base+'campaign.mjs?v=vip-letters-1');
const {makeEngine,STORY_BEATS,GRAN_LETTER}=await import(base+'engine.mjs');
const {developerCheckpoint}=await import(base+'developer-preview.mjs');
const {createSlotRuntime}=await import(base+'slot-runtime.mjs');
const byId=Object.fromEntries(campaign.scenes.map(x=>[x.id,x])),order=Object.fromEntries(campaign.scenes.map((x,i)=>[x.id,i]));
const checkpoint={},story=id=>JSON.parse(JSON.stringify(checkpoint[id]??=developerCheckpoint(id).story));
const at=(scene,choices={},guardianBells)=>makeEngine(campaign,{...story(scene),choices:{...story(scene).choices,...choices}}).view(guardianBells?{guardianBells}:undefined).current;
const plain=id=>byId[id].lines;
let n=0;const ok=(c,m)=>{assert.ok(c,m);n++;};

// Shape: every beat names a real later scene and line, keeps speaker and count, and both languages change.
ok(STORY_BEATS.length>=10,'story beats exist');
for(const [scene,key,,lines] of STORY_BEATS){
 assert.ok(byId[scene],scene+' exists');
 const from=key.startsWith('bells:')?null:key.split(':').slice(0,2).join(':');
 if(from){assert.ok(order[from]<order[scene],from+' comes before '+scene);assert.ok(byId[from].choices.some(c=>c.id===key.split(':')[2]),from+' offers '+key);}
 else assert.ok(campaign.regions.includes(key.slice(6)),key+' is a region');
 for(const [i,l] of Object.entries(lines)){
  assert.ok(byId[scene].lines[i],scene+' has line '+i);
  assert.ok(l.text.zh&&l.text.en&&l.text.zh!==byId[scene].lines[i].text.zh&&l.text.en!==byId[scene].lines[i].text.en,scene+' '+key+' line '+i+': both languages differ');
 }
 n++;
}

// M-04 distance: Luna is gone from camp; her absent lines are narration with the same speaker id.
{
 const v=at('starfall:F-03',{'library:M-04':'distance'});
 assert.equal(v.lines.length,plain('starfall:F-03').length,'F-03 keeps its line count');
 v.lines.forEach((l,i)=>assert.equal(l.speaker,plain('starfall:F-03')[i].speaker,'F-03 line '+i+' keeps its speaker'));
 ok(v.lines[2].narration===true&&/铺盖空着/.test(v.lines[2].text.zh)&&/bedroll is empty/.test(v.lines[2].text.en)&&/can/.test(v.lines[2].text.en),'distance: F-03 shows the empty bedroll and the can');
 ok(v.lines[4].narration===true&&v.lines.every((l,i)=>l.text.en!==plain('starfall:F-03')[i].text.en),'distance: none of the "I\'ll keep watch" lines play');
 ok(!/keep watch/.test(v.lines.map(l=>l.text.en).join(' ')),'distance: nobody keeps watch');
 const f5=at('starfall:F-05',{'library:M-04':'distance'});
 ok(/Gone again/.test(f5.lines[5].text.en)&&/又走了/.test(f5.lines[5].text.zh),/* story build (morning letters, final text read by fresh readers): the line moved; same check on its new index */'distance: F-05 remembers she left once already');
}
// M-04 anger: its own beat, the apology at camp.
{
 const v=at('starfall:F-03',{'library:M-04':'anger'});
 ok(/snapped at you/.test(v.lines[1].text.en)&&/不该冲你发火/.test(v.lines[1].text.zh)&&!v.lines.some(l=>l.narration),'anger: F-03 opens with the apology, Luna is there');
 ok(/said sorry/.test(at('starfall:F-05',{'library:M-04':'anger'}).lines[5].text.en),'anger: F-05 remembers the apology');
}
// M-04 understand: the existing F-03 and F-05 play.
{
 const v=at('starfall:F-03',{'library:M-04':'understand','sky:S-04':undefined});
 // With no S-04 pick on record, the whole of F-03 is the default text.
 v.lines.forEach((l,i)=>assert.deepEqual(l.text,plain('starfall:F-03')[i].text,'understand: F-03 line '+i+' is the default'));
 ok(!v.lines.some(l=>l.narration),'understand: no narration lines');
 ok(at('starfall:F-05',{'library:M-04':'understand'}).lines[5].text.en===plain('starfall:F-05')[5].text.en,'understand: F-05 is the default');
 const texts=['anger','distance','understand'].map(p=>at('starfall:F-03',{'library:M-04':p}).lines.map(l=>l.text.en).join('|'));
 ok(new Set(texts).size===3,'each M-04 pick gives a different F-03');
}
// S-04: the shared can comes back at camp, but only when Luna stayed and nothing else is said.
{
 const t=['joke','company','search'].map(p=>at('starfall:F-03',{'library:M-04':'understand','sky:S-04':p}).lines[2].text.en);
 ok(new Set(t).size===3&&t.every(x=>x!==plain('starfall:F-03')[2].text.en),'each S-04 pick changes F-03 line 2');
 ok(at('starfall:F-03',{'library:M-04':'distance','sky:S-04':'company'}).lines[2].narration===true,'the M-04 distance beat wins over S-04');
}
// S-02: Finn lands remembering who led.
{
 const t=['lead','train'].map(p=>at('sky:S-03',{'sky:S-02':p}).lines[0].text.en);
 ok(new Set(t).size===2&&t.every(x=>x!==plain('sky:S-03')[0].text.en),'each S-02 pick changes S-03 line 0');
}
// B-01: each pick gives its own last promise in B-04.
{
 /* story build (morning letters, final text read by fresh readers): the line moved; same check on its new index */
 const t=['stop','challenge'].map(p=>at('finale:B-04',{'finale:B-01':p}).lines[3].text.en);
 ok(new Set(t).size===2&&t.every(x=>x!==plain('finale:B-04')[3].text.en),'each B-01 pick changes B-04 line 3');
}
// Guardian bells: three bells change the memory beats; fewer, or none, keep the default text.
{
 const f2=at('starfall:F-02',{},{forest:3}),f2low=at('starfall:F-02',{},{forest:2}),f2none=at('starfall:F-02');
 ok(/held on to yours/.test(f2.lines[3].text.en)&&/Fern/.test(f2.lines[1].text.en),'forest 3 bells: Sunny keeps Fern\'s name in F-02');
 ok(f2low.lines.every((l,i)=>l.text.en===plain('starfall:F-02')[i].text.en)&&f2none.lines.every((l,i)=>l.text.en===plain('starfall:F-02')[i].text.en),'forest under 3 bells or no record: default F-02');
 const f5=at('starfall:F-05',{},{forge:3});
 ok(/Pip gave it to me/.test(f5.lines[0].text.en)&&/小栗送的/.test(f5.lines[0].text.zh),'forge 3 bells: Sunny keeps Pip\'s name in F-05');
 for(const pick of ['anger','distance','understand']){
  const b1=at('finale:B-01',{'library:M-04':pick},{forge:3}),d=at('finale:B-01',{'library:M-04':pick});
  /* story build: the final text cuts B-01's "Just now, you forgot Pip" (Pip is forgotten in F-05 and remembered in B-04), so no bell count puts Pip into B-01 */
  assert.ok(!/Pip/.test(b1.lines.map(l=>l.text.en).join(' '))&&!/小栗/.test(d.lines.map(l=>l.text.zh).join('')),'B-01 ('+pick+') no longer speaks of Pip');
 }
 n++;
 const f4=at('starfall:F-04',{},{harbor:3,library:3});
 ok(/No "probably"/.test(f4.lines[1].text.en)&&/your name/.test(f4.lines[3].text.en),'harbor and library 3 bells: Skye and Ivy hold on in F-04');
 ok(at('starfall:F-04',{},{harbor:'x',library:null}).lines[1].text.en===plain('starfall:F-04')[1].text.en,'junk bell values read as none');
}
// slot-runtime reads the bells from the root save S.vipDuels and passes them in.
{
 const rt=(bells,resonance=story('starfall:F-02'))=>createSlotRuntime({S:{resonance,vipDuels:bells},activeSlot:()=>0});
 ok(/held on to yours/.test(rt({v:1,won:{},bells:{'guardian:forest':3}}).view().current.lines[3].text.en),'slot-runtime: guardian:forest 3 bells reach F-02');
 ok(rt({v:1,won:{},bells:{'wild:forest:3':3}}).view().current.lines[3].text.en===plain('starfall:F-02')[3].text.en,'slot-runtime: a wild duel does not count as the guardian');
 ok(rt(undefined).view().current.lines[3].text.en===plain('starfall:F-02')[3].text.en,'slot-runtime: no duel record keeps the default');
}
// E-02 changes the postgame.
{
 const last=campaign.scenes.at(-1).id;
 const ended=pick=>{
  const s=story(last);s.choices['epilogue:E-02']=pick;const e=makeEngine(campaign,s),go=x=>assert.ok(x?.ok,x?.reason);
  const late=new Set(['npc:second-garden-key']);
  for(const op of byId[last].requires.filter(op=>!late.has(op)))if(e.view().objective.includes(op))go(e.record(last,op));
  while(e.view().cursor<byId[last].lines.length)go(e.nextLine());
  for(const op of byId[last].requires.filter(op=>late.has(op)))if(e.view().objective.includes(op))go(e.record(last,op));
  go(e.finish());assert.equal(e.view().ending,true,'the story ended');return e;
 };
 const help=ended('help'),listen=ended('listen'),space=ended('space');
 ok(help.snapshot().postgame.includes(GRAN_LETTER),'help: Gran\'s letter is there as soon as the story ends');
 ok(help.postgame('postgame:reunion-harbor','postgame:meet-harbor').ok,'help: the harbor reunion can happen at once');
 const t0=listen.snapshot().trust;ok(help.snapshot().trust.qilan===t0.qilan+1&&help.snapshot().trust.jiedeng===t0.jiedeng+1,'help: the harbor cast gets the letter\'s trust');
 ok(!listen.snapshot().postgame.includes(GRAN_LETTER)&&listen.postgame(GRAN_LETTER,'postgame:repair-harbor').ok,'listen: as before, the harbor repair earns the letter');
 ok(space.view().postgameHeld.includes(GRAN_LETTER)&&space.postgame(GRAN_LETTER,'postgame:repair-harbor').reason==='gran-needs-time','space: Gran\'s letter waits at first');
 ok(space.postgame('postgame:letter-forest','postgame:repair-forest').ok&&space.view().postgameHeld.length===0,'space: one other region revisited');
 ok(space.postgame(GRAN_LETTER,'postgame:repair-harbor').ok,'space: then Gran\'s letter arrives');
 // An ended save from before this change gets the help letter on load, once.
 const old=listen.snapshot();old.choices['epilogue:E-02']='help';
 const loaded=makeEngine(campaign,old).snapshot(),again=makeEngine(campaign,loaded).snapshot();
 ok(loaded.postgame.includes(GRAN_LETTER)&&again.postgame.filter(x=>x===GRAN_LETTER).length===1&&again.trust.qilan===loaded.trust.qilan,'an ended help save gets the letter on load, once');
 // granGift marks a letter the engine granted, so the world bridge pays its reward to exactly these saves, once.
 ok(help.snapshot().granGift===true&&makeEngine(campaign,help.snapshot()).snapshot().postgame.filter(x=>x===GRAN_LETTER).length===1,'help: a new ending marks the granted letter, once');
 const unrepaired=ended('listen').snapshot();unrepaired.choices['epilogue:E-02']='help';
 const marked=makeEngine(campaign,unrepaired).snapshot(),reloaded=makeEngine(campaign,marked).snapshot();
 ok(!unrepaired.postgame.includes(GRAN_LETTER)&&marked.granGift===true&&reloaded.granGift===true&&reloaded.postgame.filter(x=>x===GRAN_LETTER).length===1,'the load-time grant marks it, and a reload keeps one letter and the mark');
 const repaired=listen.snapshot();repaired.choices['epilogue:E-02']='help';
 ok(repaired.postgame.includes(GRAN_LETTER)&&makeEngine(campaign,repaired).snapshot().granGift===undefined,'an ended save that already holds the letter (a released repair) gets no mark');
 ok(listen.snapshot().granGift===undefined&&space.snapshot().granGift===undefined,'listen and space never get the mark');
 // Not ended yet: nothing is granted early.
 const mid=story('epilogue:E-03');mid.choices['epilogue:E-02']='help';
 ok(!makeEngine(campaign,mid).snapshot().postgame.includes(GRAN_LETTER),'help: nothing is granted before the story ends');
}
// Small text fixes from the appeal score.
ok(byId['sky:S-05'].lines[0].text.en.startsWith("My companion's right here, just shy")&&byId['sky:S-05'].lines[0].text.zh.startsWith('我的同伴就在旁边……她有点怕生。'),'S-05: the companion is right here');
ok(byId['finale:B-01'].lines[9].text.en==="Not the can. Never the can.",'B-01 line 9 reads naturally');/* story build (morning letters, final text read by fresh readers): the line moved; same check on its new index */
ok(byId['library:M-04'].lines[13].text.en==='…Okay. And then not one word held back.','M-04 line 13 keeps the zh force');
console.log('VIP Starbell story beats tests passed ('+n+' checks).');
