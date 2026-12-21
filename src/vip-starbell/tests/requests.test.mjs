// VIP Starbell 六地委托 Six-Land Requests and 来信 Letters: data, progress from real save fields, claim-once, letters, ending page.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {fileURLToPath} from 'node:url';

const game=new URL('../game/',import.meta.url);
const read=p=>fs.readFileSync(fileURLToPath(new URL(p,game)),'utf8');
let saveResult={ok:true},saves=0;
globalThis.State={S:null,save(){saves++;return saveResult;}};
const mod=await import(new URL('js/resonance/land-requests.mjs?v=vip-story-5',game).href);
const {campaign}=await import(new URL('js/resonance/campaign.mjs?v=vip-story-5',game).href);
const {REGIONAL_BOSSES}=await import(new URL('js/resonance/regional-bosses.mjs?v=vip-story-5',game).href);
const {VIGNETTES}=await import(new URL('js/resonance/bell-score.mjs?v=vip-story-5',game).href);
const {discoveries}=await import(new URL('js/resonance/regional-discoveries.mjs?v=vip-story-5',game).href);
const {REQUESTS,LETTERS,LANDS}=mod;
const CJK=/[\u3400-\u9fff]/;
let checks=0;const ok=(c,m)=>{assert.ok(c,m);checks++;};

// 1. Data: 18 requests, 3 per land, givers from that land, bilingual.
const order=["harbor","forest","forge","sky","library","starfall"];
ok(REQUESTS.length===18,'18 requests');
ok(new Set(REQUESTS.map(r=>r.id)).size===18,'request ids unique');
ok(LANDS.map(l=>l.id).join()===order.join()&&LANDS.every(l=>campaign.regions.includes(l.id)),'six lands in campaign order');
for(const l of LANDS){
  ok(mod.landRequests(l.id).length===3,l.id+' has 3 requests');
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
ok(/catchCount: 0/.test(src.state)&&/catchCount/.test(src.battle),'catchCount exists in state.js and battle.js');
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
S.catchCount=5;
ok(P('starfall-friends').have===5&&!P('starfall-friends').done,'catchCount 5/8');
S.catchCount=99;ok(P('starfall-friends').have===8&&P('starfall-friends').done,'catchCount capped at need');

// 6. Lands open with the story, like engine regionOpen.
const reachedAt=scene=>order.filter(r=>mod.landReached(r,{resonance:story(scene)}));
ok(reachedAt('prologue:P-04').length===0,'nothing before P-05');
ok(reachedAt('prologue:P-05').join()==='harbor','Windchime opens at P-05');
ok(reachedAt('forge:E-02').join()==='harbor,forest,forge','three lands by E-02');
ok(reachedAt('epilogue:E-03').length===6,'all six by the epilogue');
ok(!mod.landReached('harbor',{})&&!mod.landReached('harbor',null),'no story: nothing reached');

// 7. Claim pays once, only when reached and done; a failed save rolls everything back.
globalThis.State.S=S;
ok(mod.claimable(S).map(r=>r.id).sort().join()==='forest-nap,harbor-bells,harbor-chime,harbor-tide','claimable: done requests in reached lands only (sky-wind is done but Skyspine is not reached)');
ok(mod.unseen(S)===4,'Book marker counts claimable requests');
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
ok(!mod.letterUnlocked('harbor',S),'harbor letter locked with 2/3');
ok(mod.claimRequest('harbor-chime',S)===2&&S.vipChimes.bal===6,'third harbor claim');
S.resonance=story('harbor:H-05',{ambientDone:['jiedeng:maintain-lighthouse']});
ok(!mod.letterUnlocked('harbor',S),'3/3 but harbor chapter not finished: still locked');
S.resonance=story('forest:R-01',{ambientDone:['jiedeng:maintain-lighthouse']});
ok(mod.letterUnlocked('harbor',S)&&mod.earnedLetters(S).join()==='harbor','harbor letter unlocks after 3/3 and H-05');
ok(!mod.letterUnlocked('forest',S),'forest letter locked');
ok(mod.unseen(S)===2,'marker counts the claimable forest-nap plus the unread harbor letter');
ok(mod.markRead('harbor',S)&&S.vipRequests.read.includes('harbor')&&!mod.markRead('harbor',S)&&mod.unseen(S)===1,'letter marked read once; marker drops');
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
}
let v=render('en');
const btn=id=>flat(v.host).find(e=>e.tag==='button'&&e.dataset.claim===id);
ok(btn('forest-roots').disabled&&!btn('forest-nap').disabled,'claim buttons enabled only when done');
ok(!btn('harbor-tide'),'claimed request shows no button');
const bal=S.vipChimes.bal;btn('forest-nap').onclick();
ok(S.vipChimes.bal===bal+3&&v.refreshed===1&&!btn('forest-nap'),'tapping Claim pays and redraws');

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
ok(t.includes("Rootsleep Forest's letter isn't finished yet")&&t.includes('2 small favours wait'),'gentle note counts what is left');
ok(!t.includes(LETTERS.forest[0].en),'an unearned letter is not shown');
const back=flat(v.host).find(e=>e.tag==='button'&&e.textContent==='Back to requests');back.onclick();
ok(flat(v.host).some(e=>e.dataset.land==='starfall'),'back to the request list, all six lands open');
v=render('zh');t=text(v.host);
ok(t.includes('翻开「六地记得你」'),'zh remember button');

// 11. Wiring, art slot and hard rules.
const book=read('js/resonance/resonance-book.mjs'),own=read('js/resonance/land-requests.mjs');
ok(book.includes('["requests","委托","Requests"]')&&book.indexOf('["requests"')>book.indexOf('["bellscore"'),'Book tab next to Bell Score');
ok(/import \{renderRequests,unseen as requestsUnseen\} from "\.\/land-requests\.mjs\?v=vip-story-5"/.test(book)&&book.includes('renderRequests(host,{node,button,stat,tr,refresh:')&&book.includes('else if(id==="requests")requests();')&&book.includes('requestsUnseen()'),'Book renders the tab and its marker');
ok(own.includes('slotImage("letter-"+region')&&own.includes('import {slotImage} from "./vip-art-slots.mjs?v=vip-story-5"'),'letter art is a vip-art-slots slot (shows nothing until filled)');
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
