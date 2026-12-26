// VIP Starbell 六地委托 Six-Land Requests and 来信 Letters: data, progress from real save fields, claim-once, letters, ending page.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {fileURLToPath} from 'node:url';

const game=new URL('../game/',import.meta.url);
const read=p=>fs.readFileSync(fileURLToPath(new URL(p,game)),'utf8');
let saveResult={ok:true},saves=0;
globalThis.State={S:null,save(){saves++;return saveResult;}};
const mod=await import(new URL('js/resonance/land-requests.mjs?v=vip-story-14h',game).href);
const {campaign}=await import(new URL('js/resonance/campaign.mjs?v=vip-letters-1',game).href);
const {REGIONAL_BOSSES}=await import(new URL('js/resonance/regional-bosses.mjs?v=vip-story-45',game).href);
const {VIGNETTES}=await import(new URL('js/resonance/bell-score.mjs?v=vip-story-14h',game).href);
const {discoveries}=await import(new URL('js/resonance/regional-discoveries.mjs?v=vip-story-14h',game).href);
const {REQUESTS,LETTERS,LANDS}=mod;
const CJK=/[\u3400-\u9fff]/;
let checks=0;const ok=(c,m)=>{assert.ok(c,m);checks++;};

// 1. Data: 26 requests (Windchime's six first), givers from that land, bilingual.
const order=["harbor","forest","forge","sky","library","starfall"];
const PER_LAND={harbor:6,forest:5,forge:4,sky:4,library:4,starfall:3};
ok(REQUESTS.length===26,'26 requests');
ok(new Set(REQUESTS.map(r=>r.id)).size===26,'request ids unique');
ok(REQUESTS.slice(0,6).every(r=>r.region==='harbor')&&REQUESTS.slice(0,2).map(r=>r.id).join()==='harbor-square,harbor-ring','Windchime requests come first, minute-10 duel goals at the top');
ok(REQUESTS.map(r=>r.region).every((x,i,a)=>!i||order.indexOf(a[i-1])<=order.indexOf(x)),'requests listed in land order');
ok(REQUESTS.reduce((n,r)=>n+r.chimes,0)===50,'requests pay 50 chimes in total');
ok(!REQUESTS.some(r=>r.goal.kind==='catches'),'no request reads the global catch count');
for(const r of order)ok(REQUESTS.some(q=>q.region===r&&q.goal.kind==='wild'),r+' has a wild-cat duel request scoped to that land');
ok(REQUESTS.some(r=>r.goal.kind==='clean'&&r.goal.key==='guardian:tidecave'),'Mockingtongue without a fake note');
ok(REQUESTS.some(r=>r.goal.kind==='trial'),'Finish a Trial');
ok(LANDS.map(l=>l.id).join()===order.join()&&LANDS.every(l=>campaign.regions.includes(l.id)),'six lands in campaign order');
for(const l of LANDS){
  ok(mod.landRequests(l.id).length===PER_LAND[l.id],l.id+' has '+PER_LAND[l.id]+' requests');
  ok(CJK.test(l.name[0])&&!CJK.test(l.name[1]),l.id+' name bilingual');
  ok(campaign.scenes.find(s=>s.id===l.last)?.chapter===l.id,l.id+' last scene is its own chapter');
}
for(const r of REQUESTS){
  const cast=campaign.cast[r.npc];
  ok(cast&&cast.region===r.region,r.id+': giver '+r.npc+' lives in '+r.region);
  ok(Number.isInteger(r.chimes)&&r.chimes>=1&&r.chimes<=3,r.id+': pays 1-3 chimes');
  ok(CJK.test(r.ask[0])&&r.ask[1].length>10&&!CJK.test(r.ask[1]),r.id+': ask bilingual');
  if(r.how)ok(CJK.test(r.how[0])&&!CJK.test(r.how[1]),r.id+': how bilingual');
  else ok(['ambient','echo'].includes(r.goal.kind),r.id+': generated hint only for ambient/echo');
}
// 2. Letters: one per land, 4-6 lines, written by that land's people (Gran for Windchime).
ok(Object.keys(LETTERS).join()===order.join(),'six letters');
for(const [region,lines] of Object.entries(LETTERS)){
  ok(lines.length>=4&&lines.length<=6,region+' letter has 4-6 lines');
  for(const l of lines){
    ok(l.who==='gran'?region==='harbor':campaign.cast[l.who]?.region===region,region+': '+l.who+' belongs to the land');
    ok(CJK.test(l.zh)&&!CJK.test(l.en)&&l.en.length>8,region+': line bilingual');
  }
}
// 3. No spoilers: a land's requests and letter never name later lands' people, places, or the late reveals.
const textOf=region=>[...mod.landRequests(region).flatMap(r=>[...r.ask,...(r.how||[])]),...LETTERS[region].flatMap(l=>[l.zh,l.en])].join('\n');
const late=['小曦','Sunny','噬忆兽','Devourer','封印','seal','守铃者','Bellkeeper'];
order.forEach((region,i)=>{
  const t=textOf(region);
  for(const w of late)ok(!t.includes(w),region+' text avoids "'+w+'"');
  for(const later of order.slice(i+1)){
    for(const c of Object.values(campaign.cast).filter(c=>c.region===later))ok(!t.includes(c.name.zh)&&!t.includes(c.name.en),region+' text avoids later '+c.name.en);
    const l=LANDS.find(x=>x.id===later);ok(!t.includes(l.name[0])&&!t.includes(l.name[1]),region+' text avoids later land '+l.name[1]);
  }
});

// 4. Every goal reads a field the game really writes (grep-style), with ids that exist.
const src={chimes:read('js/resonance/vip-chimes.mjs'),combat:read('js/resonance/regional-combat.mjs'),engine:read('js/resonance/engine.mjs'),bridge:read('js/resonance/world-bridge.mjs'),disc:read('js/resonance/regional-discoveries.mjs'),state:read('js/state.js'),bell:read('js/resonance/bell-score.mjs'),slot:read('js/resonance/slot-runtime.mjs'),battle:read('js/battle.js')};
ok(/S\.vipGuardianBells/.test(src.chimes)&&/recordGuardian\(/.test(src.combat)&&/bellRating\(b,f\.bossId\|\|f\.region[,)]/.test(src.combat),'vipGuardianBells is written by recordGuardian from regional-combat');
ok(/c\.memories\.push\(id\)/.test(src.chimes)&&/c\.memories\.push\(id\)/.test(src.bell),'vipChimes.memories is written by grantMemory/buyEcho');
ok(/s\.ambientDone\.push\(id\)/.test(src.engine)&&/root\.resonance=clone\(r\.state\)/.test(src.slot),'resonance.ambientDone is written by the engine into State.S.resonance');
ok(/"discovery:"\+region\+":"\+id/.test(src.disc)&&/resonanceExploration/.test(src.bridge)&&/interactions/.test(src.bridge),'discovery keys live in resonanceExploration.interactions');
src.duel=read('js/duel/duel-integration.mjs');src.trials=read('js/resonance/guardian-trials.mjs');
ok(/d\.wild\[plan\.region\]=\(d\.wild\[plan\.region\]\|0\)\+1/.test(src.duel)&&/plan\.kind==="wild"/.test(src.duel),'vipDuels.wild[region] counts won wild-cat duels (duel-integration recordDuel)');
ok(/d\.clean\[plan\.key\]=true/.test(src.duel)&&/fakesHit/.test(src.duel),'vipDuels.clean[key] marks a win without a fake note');
ok(/d\.bells\[plan\.key\]=Math\.max/.test(src.duel)&&src.duel.includes('key:"wild:"+region+":"+tier')&&src.duel.includes('key:"guardian:"+id'),'vipDuels.bells keys are wild:<region>:<tier> and guardian:<id>');
ok(/t\.best\[key\]=n/.test(src.trials),'vipTrials.best is written by recordTrial');
ok(/"bonus:"\+key/.test(src.chimes)&&/export function bonusChimes/.test(src.chimes),'bonusChimes ledger exists');
for(const r of REQUESTS){
  const g=r.goal;
  if(g.kind==='guardian'){
    ok(REGIONAL_BOSSES[g.id]&&REGIONAL_BOSSES[g.id].region===r.region,r.id+': guardian '+g.id+' fights in '+r.region);
    // A story-only guardian can't be refought, so only optional (repeatable) fights may ask for more than a win.
    ok(g.need===1||REGIONAL_BOSSES[g.id].optional===true,r.id+': 3-bell asks only on refightable guardians');
  }
  if(g.kind==='ambient'){const a=campaign.ambient.find(a=>a.id===g.id);ok(a&&a.region===r.region&&a.npc===r.npc,r.id+': ambient '+g.id+' is '+r.npc+' in '+r.region);}
  if(g.kind==='echo'){const v=VIGNETTES.find(v=>v.id===g.id);ok(v&&!v.gift&&campaign.scenes.find(s=>s.id===v.scene)?.chapter===r.region,r.id+': echo '+g.id+' opens in '+r.region);}
  if(g.kind==='discovery')ok(discoveries[r.region]?.steps.some(s=>!s.mode),r.id+': discovery exists in '+r.region);
  if(g.kind==='clean'){const id=g.key.replace('guardian:','');ok(REGIONAL_BOSSES[id]?.region===r.region&&REGIONAL_BOSSES[id].optional===true,r.id+': clean win asked only on a refightable guardian of '+r.region);}
  if(g.kind==='wild'||g.kind==='duelbells')ok(Number.isInteger(g.need)&&g.need>=1&&g.need<=3,r.id+': '+g.kind+' need 1-3');
}

// 5. Progress from a stubbed save.
const all=campaign.scenes.map(s=>s.id);
const story=(scene,extra={})=>({scene,completed:all.slice(0,all.indexOf(scene)),ambientDone:[],...extra});
const fresh=()=>({cats:[{uid:'h',protagonist:true}],vipChimes:{v:1,bal:0,total:0,credited:{},memories:[],extra:0},resonance:story('forest:R-01'),resonanceExploration:{interactions:{}},catchCount:0});
const req=id=>REQUESTS.find(r=>r.id===id);
let S=fresh();
const P=(id)=>mod.requestProgress(req(id),S);
ok(!P('harbor-tide').done&&P('forest-roots').have===0,'empty save: nothing done');
S.vipGuardianBells={tidecave:1,forest:2,sky:3,mastery:1};
ok(P('harbor-tide').done,'Mockingtongue beaten reads vipGuardianBells.tidecave');
ok(P('forest-roots').have===2&&P('forest-roots').need===3&&!P('forest-roots').done,'forest guardian 2/3 bells is not enough');
ok(P('sky-wind').done&&P('starfall-trial').done,'3 bells / mastery win read');
S.resonanceExploration.interactions['discovery:harbor:shell']=true;
ok(P('harbor-chime').have===1&&P('harbor-chime').need===2&&!P('harbor-chime').done,'harbor discovery 1/2');
S.resonanceExploration.interactions['discovery:harbor:crab']=true;
ok(P('harbor-chime').done,'harbor discovery complete');
S.resonanceExploration.interactions['discovery:forest:thorn']=true;
ok(P('forest-herb').have===0,'a decoy step does not count');
S.resonance.ambientDone.push('jiedeng:maintain-lighthouse');
ok(P('harbor-bells').done,'ambientDone read');
S.vipChimes.memories.push('root-nap');
ok(P('forest-nap').done,'vipChimes.memories read');
S.catchCount=99;
ok(!P('starfall-friends').done&&P('starfall-friends').need===3,'global catch count no longer finishes the Starfall request');
ok(!P('harbor-square').done&&!P('harbor-ring').done&&!P('harbor-mock').done&&!P('forest-trial').done,'old save without vipDuels/vipTrials: duel and trial goals not done');
ok(S.vipDuels===undefined&&S.vipTrials===undefined,'reading progress does not write duel or trial records');
S.vipDuels='junk';ok(!P('harbor-square').done&&P('harbor-ring').have===0,'junk vipDuels reads as nothing');
S.vipDuels={v:1,won:{harbor:2,forest:1},bells:{'wild:harbor:1':2,'wild:forest:1':3,'guardian:sky':3,opening:3},wild:{harbor:1,forest:1,starfall:2},clean:{'guardian:harbor':true}};
ok(P('harbor-square').done,'a won wild-cat duel in Windchime reads vipDuels.wild.harbor');
ok(P('forest-wild').done&&!P('forge-wild').done,'wild wins are scoped to their own land');
ok(P('starfall-friends').have===2&&!P('starfall-friends').done,'Starfall wild wins 2/3');
S.vipDuels.wild.starfall=7;ok(P('starfall-friends').have===3&&P('starfall-friends').done,'wild wins capped at need');
ok(P('harbor-ring').have===2&&!P('harbor-ring').done,'harbor best 2/3 bells: the opening and other lands do not count');
S.vipDuels.bells['guardian:tidecave']=3;ok(P('harbor-ring').done,'3 bells against the Mockingtongue count as a Windchime duel');
delete S.vipDuels.bells['guardian:tidecave'];S.vipDuels.bells['wild:harbor:2']=3;ok(P('harbor-ring').done&&mod.bestDuelBells('harbor',S)===3,'3 bells in a Windchime wild duel');
ok(mod.bestDuelBells('sky',S)===3&&mod.bestDuelBells('forge',S)===0,'guardian keys belong to their own land');
ok(!P('harbor-mock').done,'a clean win elsewhere does not count for the Mockingtongue');
S.vipDuels.clean['guardian:tidecave']=true;ok(P('harbor-mock').done,'Mockingtongue won without a fake note reads vipDuels.clean');
S.vipTrials={v:1,best:{'harbor:swift':0},seals:0,sealed:{}};ok(!P('forest-trial').done,'a zero trial best is not a finished Trial');
S.vipTrials.best['harbor:swift']=1;ok(P('forest-trial').done,'any Trial best finishes the Trial request');

// 6. Lands open with the story, like engine regionOpen.
const reachedAt=scene=>order.filter(r=>mod.landReached(r,{resonance:story(scene)}));
ok(reachedAt('prologue:P-04').length===0,'nothing before P-05');
ok(reachedAt('prologue:P-05').join()==='harbor','Windchime opens at P-05');
ok(reachedAt('forge:E-02').join()==='harbor,forest,forge','three lands by E-02');
ok(reachedAt('epilogue:E-03').length===6,'all six by the epilogue');
ok(!mod.landReached('harbor',{})&&!mod.landReached('harbor',null),'no story: nothing reached');

// 7. Claim pays once, only when reached and done; a failed save rolls everything back.
globalThis.State.S=S;
ok(mod.claimable(S).map(r=>r.id).sort().join()==='forest-nap,forest-trial,forest-wild,harbor-bells,harbor-chime,harbor-mock,harbor-ring,harbor-square,harbor-tide','claimable: done requests in reached lands only (sky-wind and starfall-friends are done but not reached)');
ok(mod.unseen(S)===9,'Book marker counts claimable requests');
ok(mod.claimRequest('sky-wind',S)===0&&S.vipChimes.bal===0,'unreached land cannot be claimed');
ok(mod.claimRequest('forest-roots',S)===0,'unfinished request cannot be claimed');
ok(mod.claimRequest('harbor-tide',S)===3&&S.vipChimes.bal===3&&S.vipChimes.total===3,'claim pays 3');
ok(S.vipRequests.v===1&&S.vipRequests.claimed.includes('harbor-tide')&&S.vipChimes.credited['bonus:request:harbor-tide']===3,'claim stored in vipRequests and the chimes ledger');
ok(mod.claimRequest('harbor-tide',S)===0&&S.vipChimes.bal===3,'second claim pays nothing');
S.vipRequests.claimed=[];ok(mod.isClaimed('harbor-tide',S)&&mod.claimRequest('harbor-tide',S)===0,'ledger alone still counts as claimed');
saveResult={ok:false};
ok(mod.claimRequest('harbor-bells',S)===0&&S.vipChimes.bal===3&&!S.vipRequests.claimed.includes('harbor-bells')&&!('bonus:request:harbor-bells' in S.vipChimes.credited),'failed save: no chimes, no claim');
saveResult={ok:true};
ok(mod.claimRequest('harbor-bells',S)===1&&S.vipChimes.bal===4,'retry after the save works');
ok(mod.claimRequest('harbor-chime',{...S})===0,'only the live save can be claimed');

// 8. Letters need all three claims and the land's own chapter.
ok(!mod.letterUnlocked('harbor',S),'harbor letter locked with 2/6');
ok(mod.claimRequest('harbor-chime',S)===2&&S.vipChimes.bal===6,'third harbor claim');
ok(!mod.letterUnlocked('harbor',S),'harbor letter still locked with 3/6');
ok(mod.claimRequest('harbor-square',S)===1&&mod.claimRequest('harbor-ring',S)===2&&mod.claimRequest('harbor-mock',S)===3&&S.vipChimes.bal===12,'the three duel requests pay 1+2+3');
S.resonance=story('harbor:H-05',{ambientDone:['jiedeng:maintain-lighthouse']});
ok(!mod.letterUnlocked('harbor',S),'6/6 but harbor chapter not finished: still locked');
S.resonance=story('forest:R-01',{ambientDone:['jiedeng:maintain-lighthouse']});
ok(mod.letterUnlocked('harbor',S)&&mod.earnedLetters(S).join()==='harbor','harbor letter unlocks after 6/6 and H-05');
ok(!mod.letterUnlocked('forest',S),'forest letter locked');
ok(mod.unseen(S)===4,'marker counts the claimable forest-nap, forest-wild, forest-trial plus the unread harbor letter');
ok(mod.markRead('harbor',S)&&S.vipRequests.read.includes('harbor')&&!mod.markRead('harbor',S)&&mod.unseen(S)===3,'letter marked read once; marker drops');
ok(!mod.markRead('forest',S),'a locked letter cannot be marked read');

// 9. Render with a tiny DOM stand-in, in both languages.
function el(tag,cl,txt){const e={tag,className:cl||'',textContent:txt===undefined?'':String(txt),children:[],dataset:{},listeners:{},disabled:false,open:false,
  append(...k){this.children.push(...k);},setAttribute(){},addEventListener(t,f){this.listeners[t]=f;}};return e;}
const flat=e=>[e,...e.children.flatMap(flat)];
const text=e=>flat(e).map(x=>x.textContent).join('\n');
function render(lang){
  let host=el('section');const tr=(zh,en)=>lang==='zh'?zh:en;let refreshed=0;
  const h={node:el,button:(label,fn)=>{const b=el('button','rb-action',label);b.onclick=fn;return b;},stat:(l,v)=>{const s=el('div','rb-stat');s.append(el('span','',l),el('strong','',String(v)));return s;},tr,
    refresh:()=>{refreshed++;host=el('section');mod.renderRequests(host,h);}};
  mod.renderRequests(host,h);return {get host(){return host;},get refreshed(){return refreshed;}};
}
for(const lang of ['en','zh']){
  const v=render(lang),t=text(v.host);
  ok(!/undefined|NaN|\[object/.test(t),lang+': no broken strings');
  const lands=flat(v.host).filter(e=>e.dataset.land).map(e=>e.dataset.land);
  ok(lands.join()==='harbor,forest','only reached lands are listed ('+lang+')');
  ok(t.includes(lang==='zh'?'前面还有 4 个地方':'4 more places lie ahead'),lang+': locked lands are only counted, not named');
  ok(!t.includes(lang==='zh'?'千灯城':'Lantern City'),lang+': unreached land not named');
  ok(t.includes(lang==='zh'?'来自风铃镇的信':'Windchime Town writes to you')&&t.includes(LETTERS.harbor[0][lang]),lang+': earned letter readable');
  ok(t.includes(lang==='zh'?'栖蓝':'Skye'),lang+': giver names shown');
  ok(t.includes(lang==='zh'?'最佳 2/3 铃':'Best 2/3 bells'),lang+': guardian readout');
  ok(t.includes(lang==='zh'?'根桥下的午睡':'A nap under the root bridge'),lang+': echo hint names the reached vignette');
  ok(t.includes(lang==='zh'?'委托 6/6':'Requests 6/6')&&t.includes(lang==='zh'?'委托 0/5':'Requests 0/5'),lang+': land headers count that land\'s requests');
  ok(t.includes(lang==='zh'?'一个假音都没敲':'Won without a fake note')&&t.includes(lang==='zh'?'已完成试炼':'Trial finished')&&t.includes(lang==='zh'?'在风铃镇的广场上赢一场野猫对战。':"Win a wild-cat battle in Windchime Town's square."),lang+': duel and trial readouts');
}
let v=render('en');
const btn=id=>flat(v.host).find(e=>e.tag==='button'&&e.dataset.claim===id);
ok(btn('forest-roots').disabled&&!btn('forest-nap').disabled,'claim buttons enabled only when done');
ok(!btn('harbor-tide'),'claimed request shows no button');
const bal=S.vipChimes.bal;btn('forest-nap').onclick();
ok(S.vipChimes.bal===bal+3&&v.refreshed===1&&!btn('forest-nap'),'tapping Claim pays and redraws');
{ // Requests -> Trials: the "Finish a Trial" card has a 44px text button that opens Bell Score's Trials.
 const cards=flat(v.host).filter(e=>e.dataset.request);
 const link=flat(v.host).filter(e=>e.tag==='button'&&e.dataset.openTrials);
 ok(link.length===1&&link[0].dataset.openTrials==='forest-trial'&&link[0].className==='rb-action'&&link[0].textContent==='Open Guardian Trials','only the Trial request links to the Trials view, as a Book text button');
 ok(flat(cards.find(c=>c.dataset.request==='forest-trial')).includes(link[0]),'the link sits on the Finish a Trial card');
 const picked=[];globalThis.ResonanceBook={select:id=>(picked.push(id),true)};
 link[0].onclick();ok(picked.join()==='bellscore','tapping it selects the Bell Score tab');
 ok(mod.openRequest('forest-trial')===true&&picked.at(-1)==='requests','openRequest selects the Requests tab');
 delete globalThis.ResonanceBook;ok(mod.openTrials()===false,'no open Book: the link does nothing');
 ok(mod.trialRequests(S).map(r=>r.id).join()==='forest-trial'&&mod.trialRequests({resonance:story('harbor:H-01')}).length===0,'trialRequests lists reached lands only');
 v=render('zh');ok(flat(v.host).some(e=>e.dataset.openTrials&&e.textContent==='打开守卫试炼'),'zh: 打开守卫试炼');v=render('en');
}

// 10. Ending: "What the six lands remember" collects earned letters and notes the rest gently.
S.resonance={...story('epilogue:E-03'),completed:[...all],ambientDone:['jiedeng:maintain-lighthouse']};
ok(mod.storyEnded(S),'story ended');
v=render('en');
const open=flat(v.host).find(e=>e.tag==='button'&&e.textContent.includes('What the six lands remember'));
ok(open,'ending shows the remember button');open.onclick();
let t=text(v.host);
ok(t.includes('What the six lands remember')&&t.includes(LETTERS.harbor[4].en),'remember page shows the harbor letter');
const unwritten=flat(v.host).filter(e=>e.dataset.unwritten==='true').map(e=>e.dataset.letter);
ok(unwritten.join()==='forest,forge,sky,library,starfall','the five unwritten letters are noted');
ok(t.includes("Rootsleep Forest's letter isn't finished yet")&&t.includes('4 small favours wait'),'gentle note counts what is left (forest 1/5 claimed)');
ok(!t.includes(LETTERS.forest[0].en),'an unearned letter is not shown');
const back=flat(v.host).find(e=>e.tag==='button'&&e.textContent==='Back to requests');back.onclick();
ok(flat(v.host).some(e=>e.dataset.land==='starfall'),'back to the request list, all six lands open');
v=render('zh');t=text(v.host);
ok(t.includes('翻开「六地记得你」'),'zh remember button');

// 11. Wiring, art slot and hard rules.
const book=read('js/resonance/resonance-book.mjs'),own=read('js/resonance/land-requests.mjs');
ok(book.includes('select:id=>alive()&&select(id)'),'Book exposes select for the Trials/Requests links');
ok(book.includes('["requests","委托","Requests"]')&&book.indexOf('["requests"')>book.indexOf('["bellscore"'),'Book tab next to Bell Score');
ok(/import \{renderRequests,unseen as requestsUnseen\} from "\.\/land-requests\.mjs\?v=vip-letters-1"/.test(book)/* story build: cache tag bump */&&book.includes('renderRequests(host,{node,button,stat,tr,refresh:')&&book.includes('else if(id==="requests")requests();')&&book.includes('requestsUnseen()'),'Book renders the tab and its marker');
ok(own.includes('slotImage("letter-"+region')&&own.includes('import {slotImage} from "./vip-art-slots.mjs?v=vip-letters-1"'),'letter art is a vip-art-slots slot (shows nothing until filled)');
const slots=read('js/resonance/vip-art-slots.mjs');
for(const r of order)ok(slots.includes('"letter-'+r+'":null')&&slots.includes('assets/vip-art/letter-'+r+'.webp'),'art slot letter-'+r+' is listed and empty');
ok(!/<svg|gradient|getContext|canvas|\.svg/i.test(own),'no drawn art in the module');
ok(!/\p{Extended_Pictographic}/u.test(own),'no emoji in the module');
ok(!/[\u3400-\u9fff]/.test(LETTERS.harbor.map(l=>l.en).join('')),'English letter text is English');

{ // An older save that beat the Mockingtongue (boss flag, no bell record) can still claim the request.
 const r=REQUESTS.find(x=>x.id==='harbor-tide');
 ok(mod.requestProgress(r,{resonanceExploration:{interactions:{'regional-boss:tidecave':true}}}).done,'old save without a bell record: Mockingtongue win counts');
 ok(!mod.requestProgress(r,{}).done,'no win, no claim');
}

console.log('test-vip-starbell-requests: '+checks+' checks passed ('+REQUESTS.length+' requests, '+Object.keys(LETTERS).length+' letters, '+saves+' saves)');
