// VIP Starbell 铃音调式 Bell Tones: ownership, equip rules, every tone and chord effect on battle stubs,
// chord discovery persistence, notice lengths, the guardian prep row, and the hooks in the real echo block.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {fileURLToPath} from 'node:url';

const root=new URL('../game/js/',import.meta.url);
let saves=0,saveOk=true;
globalThis.State={S:null,save(){saves++;return {ok:saveOk};}};
const T=await import(new URL('resonance/bell-tones.mjs',root));
const failed=[];let passed=0;
const DEFAULT_SAY_DELAY=T.toneTiming.sayDelay;T.toneTiming.sayDelay=0; // effect checks read toasts at once
function check(name,fn){try{fn();passed++;}catch(e){failed.push(name+': '+e.message.split('\n')[0]);}}
const save=(bells={},level=1,extra={})=>({cats:[{protagonist:true,level}],vipGuardianBells:bells,...extra});
const ALL={harbor:1,tidecave:1,forest:2,forge:3,sky:1,starfall:1};

check('Ownership comes from guardian bests of 1 or more; missing state is safe.',()=>{
 assert.deepEqual(T.owned(save({})),[]);
 assert.deepEqual(T.owned({cats:[]}),[]);
 assert.deepEqual(T.owned(save({harbor:1,forest:0,library:2})),['tide','star']);
 assert.deepEqual(T.owned(save({mastery:1})),['star'],'the Orbital Master Trial also grants Star');
 assert.deepEqual(T.owned(save(ALL)),['tide','mirror','root','lantern','gale','star']);
 assert.equal(T.toneState(null),null);
});
check('Two slots, three from protagonist level 5; first owned tones fill in until the player chooses.',()=>{
 const a=save(ALL,4);assert.equal(T.slots(a),2);assert.deepEqual(T.equipped(a),['tide','mirror']);
 const b=save(ALL,5);assert.equal(T.slots(b),3);assert.deepEqual(T.equipped(b),['tide','mirror','root']);
 assert.equal(T.slots({}),2,'no protagonist: two slots');
 const old=save({harbor:1},3,{vipTones:{v:0,junk:true}});assert.deepEqual(T.equipped(old),['tide'],'an unknown state version is replaced');
});
check('Toggle: equip, remove, full, locked; a failed save rolls back.',()=>{
 const S=save(ALL,1);State.S=S;
 assert.deepEqual(T.equipped(S),['tide','mirror']);
 assert.deepEqual(T.toggle('root',S),{ok:false,reason:'full'});
 assert.equal(T.toggle('mirror',S).ok,true);assert.deepEqual(T.equipped(S),['tide']);
 assert.equal(T.toggle('root',S).ok,true);assert.deepEqual(T.equipped(S),['tide','root']);
 assert.equal(S.vipTones.touched,true,'a chosen loadout is kept, not refilled');
 const before=saves;saveOk=false;assert.deepEqual(T.toggle('root',S),{ok:false,reason:'save'});saveOk=true;
 assert.equal(saves,before+1);assert.deepEqual(T.equipped(S),['tide','root'],'rolled back');
 const L=save({harbor:1});State.S=L;assert.deepEqual(T.toggle('gale',L),{ok:false,reason:'locked'});assert.deepEqual(T.toggle('nope',L),{ok:false,reason:'locked'});
 const D=save({harbor:1},1,{vipTones:{v:1,equip:['tide','tide','gale','bogus'],chords:['windlit','windlit','zzz'],touched:true}});
 T.toneState(D);assert.deepEqual(D.vipTones.equip,['tide']);assert.deepEqual(D.vipTones.chords,['windlit']);
 const E=save({harbor:1},1,{vipTones:{v:1,equip:[],chords:[],touched:true}});assert.deepEqual(T.equipped(E),[],'an emptied loadout stays empty');
});

// ---- Battle stubs.
class FakeBattle{
 constructor(){this.t=0;this.ult=0;this.toasts=[];this.game={toast:m=>this.toasts.push(m)};
  this.team=[{alive:true,hp:80,maxhp:100,dodgeCd:1.2},{alive:true,hp:80,maxhp:100,dodgeCd:.7}];
  this.enemy={x:0,y:0,hp:1000,maxhp:1000,alive:true,regionalEnemy:'forest'};this.dealt=[];
  this.libraryEncounter={bossId:'forest'};this.regionalCombat={region:'forest',next:6,echo:{eligible:0,hits:0,chain:0}};}
 liveEnemies(){return [this.enemy];}
 healUnit(f,n){f.hp=Math.min(f.maxhp,f.hp+n);}
 gainUlt(n){this.ult+=n;}
 hurtEnemy(e,dmg,fx,fy,isDot){this.dealt.push(Math.round(dmg*100)/100);e.hp-=dmg;return dmg;}
 dodge(f){if(f.dodgeCd>0)return false;f.dodgeCd=1.2;return true;}
}
T.installBellTones(FakeBattle.prototype);
const fight=(equip,bells=ALL,level=5,keep)=>{const S=keep||save(bells,level,{vipTones:{v:1,equip,chords:[],touched:true}});State.S=S;const b=new FakeBattle();T.startFight(b);return {b,S,r:b.regionalCombat};};
// One landed echo the way echoHit runs it: count the hit, reset r.next, then the tone hook.
const echo=(b,perfect=false)=>{const r=b.regionalCombat,s=r.echo;s.eligible++;s.hits++;s.chain++;r.next=6;T.effects.onEcho(b,r,perfect,b.enemy);};
const miss=b=>{const s=b.regionalCombat.echo;s.eligible++;s.chain=0;};

check('Tones only act in guardian fights.',()=>{
 State.S=save(ALL,5);const b=new FakeBattle();b.libraryEncounter=null;assert.equal(T.startFight(b),null);echo(b,true);
 assert.equal(b.team[0].hp,80);assert.equal(b.regionalCombat.next,6);
});
check('Tide: a perfect echo heals both cats 6%; an ordinary one does not.',()=>{
 const {b}=fight(['tide']);echo(b,false);assert.deepEqual(b.team.map(f=>f.hp),[80,80]);echo(b,true);assert.deepEqual(b.team.map(f=>f.hp),[86,86]);
});
check('Root: an echo delays the next cast 0.8 s.',()=>{
 const {b,r}=fight(['root']);echo(b);assert.equal(Math.round(r.next*100)/100,6.8);
});
check('Deep Roots (Tide + Root): delay doubles while both cats are above half HP; found once and remembered.',()=>{
 const {b,r,S}=fight(['tide','root']);b.team[1].hp=40;echo(b);assert.equal(Math.round(r.next*100)/100,6.8,'one cat at or below half: no chord');
 assert.equal(T.discovered('deep-roots',S),false);
 b.team[1].hp=60;echo(b);assert.equal(Math.round(r.next*100)/100,7.6);
 assert.deepEqual(S.vipTones.chords,['deep-roots']);assert.equal(b.toasts.at(-1).en,'New chord: Deep Roots!');
 const n=b.toasts.length;echo(b);assert.equal(b.toasts.length,n,'no second discovery toast');
 const next=fight(['tide','root'],ALL,5,S);assert.equal(T.discovered('deep-roots',next.S),true,'kept across fights');
 b.team[1].alive=false;echo(b);assert.equal(Math.round(r.next*100)/100,6.8,'needs both cats');
});
check('Lantern: the next 3 hits on the guardian deal +25%; DoTs and other enemies do not use it.',()=>{
 const {b}=fight(['lantern']);b.hurtEnemy(b.enemy,100);echo(b);
 b.hurtEnemy(b.enemy,100,0,0,true);b.hurtEnemy({hp:50,maxhp:50},100);
 for(let i=0;i<4;i++)b.hurtEnemy(b.enemy,100);
 assert.deepEqual(b.dealt,[100,100,100,125,125,125,100]);
});
check('Gale: an echo resets the dodge cooldown.',()=>{
 const {b}=fight(['gale']);echo(b);assert.deepEqual(b.team.map(f=>f.dodgeCd),[0,0]);
});
check('Windlit (Lantern + Gale): a dodge during Lantern refreshes it to 3 hits, once per echo.',()=>{
 const {b,S,r}=fight(['lantern','gale']);echo(b);b.hurtEnemy(b.enemy,100);b.hurtEnemy(b.enemy,100);assert.equal(r.tones.lantern,1);
 assert.equal(b.dodge(b.team[0]),true);assert.equal(r.tones.lantern,3);assert.equal(T.discovered('windlit',S),true);
 b.team[0].dodgeCd=0;b.dodge(b.team[0]);b.hurtEnemy(b.enemy,100);b.team[0].dodgeCd=0;b.dodge(b.team[0]);assert.equal(r.tones.lantern,2,'only once per echo');
 echo(b);b.team[0].dodgeCd=0;b.hurtEnemy(b.enemy,100);b.dodge(b.team[0]);assert.equal(r.tones.lantern,3,'a new echo allows a new refresh');
 const g=fight(['lantern']);echo(g.b);g.b.hurtEnemy(g.b.enemy,100);g.b.dodge(g.b.team[0]);assert.equal(g.r.tones.lantern,2,'no chord, no refresh');
});
check('Star: every 3rd echo in a row deals 5% of the guardian HP; an unanswered chime restarts the count.',()=>{
 const {b}=fight(['star']);echo(b);echo(b);assert.deepEqual(b.dealt,[]);echo(b);assert.deepEqual(b.dealt,[50]);
 echo(b);miss(b);echo(b);echo(b);assert.deepEqual(b.dealt,[50],'broken run');echo(b);assert.deepEqual(b.dealt,[50,50]);
});
check('Mirror: answering only the true chime of a decoy cast adds 1 to the chord count and 8 ultimate.',()=>{
 const {b,r}=fight(['mirror']);r.echo.chain=1;r.echo.eligible=1;T.effects.onDecoySkip(b,r);
 assert.equal(r.echo.chain,2);assert.equal(b.ult,8);assert.equal(b.toasts.at(-1).en,'Mirror: you saw through the Fake!');
});
check('Echo Mirror (Mirror + Star): the skipped Fake counts toward Star.',()=>{
 const {b,r,S}=fight(['mirror','star']);echo(b);
 r.echo.eligible++;T.effects.onDecoySkip(b,r);r.echo.hits++;r.echo.chain++;T.effects.onEcho(b,r,false,b.enemy);
 assert.deepEqual(b.dealt,[50],'echo, skipped Fake, echo = Star on the 3rd');
 assert.equal(T.discovered('echo-mirror',S),true);assert.equal(b.toasts.at(-1).en,'New chord: Echo Mirror!','the discovery line wins over the Mirror line');
 const m=fight(['star']);echo(m.b);m.r.echo.eligible++;T.effects.onDecoySkip(m.b,m.r);m.r.echo.hits++;T.effects.onEcho(m.b,m.r,false,m.b.enemy);assert.deepEqual(m.b.dealt,[],'Star alone ignores the Fake');
});
check('Nothing equipped or an old fight object: hooks do nothing.',()=>{
 const {b,r}=fight([]);echo(b,true);T.effects.onDecoySkip(b,r);assert.equal(b.ult,0);
 const x=new FakeBattle();T.effects.onEcho(x,x.regionalCombat,true,x.enemy);T.effects.onDecoySkip(x,x.regionalCombat);assert.equal(x.ult,0);
});
check('Battle notices fit 17 zh / 38 en characters and avoid words the battle toast filter drops.',()=>{
 for(const [k,[zh,en]] of Object.entries(T.NOTICES)){
  assert.ok([...zh].length<=17,k+' zh '+[...zh].length);assert.ok(en.length<=38,k+' en '+en.length);
  assert.ok(!/技能[:：]|[Ss]kill[:：]|连击|[Cc]ombo|连携|[Cc]hain/.test(zh+en),k+' would be filtered');
 }
 assert.equal(Object.keys(T.NOTICES).length,1+T.CHORDS.length);
 for(const x of [...T.TONES,...T.CHORDS])for(const f of ['name','text'])assert.ok(x[f][0]&&x[f][1]&&/[\u4e00-\u9fff]/.test(x[f][0])&&!/[\u4e00-\u9fff]/.test(x[f][1]),x.id+' '+f+' bilingual');
 for(const c of T.CHORDS)assert.ok(c.pair.every(p=>T.TONES.some(t=>t.id===p)),c.id);
});

// ---- Guardian prep row on a tiny DOM.
class El{constructor(tag){this.tagName=tag;this.children=[];this.style={};this.dataset={};this.attrs={};this._text='';this.parent=null;}
 append(...k){for(const c of k){c.parent=this;this.children.push(c);}} replaceChildren(){this.children=[];}
 setAttribute(k,v){this.attrs[k]=String(v);} remove(){this.removed=true;}
 set textContent(v){this._text=String(v);this.children=[];} get textContent(){return this._text+this.children.map(c=>c.textContent).join('');}
 all(){return [this,...this.children.flatMap(c=>c.all())];}
 querySelector(sel){const m=/data-tone="([^"]+)"/.exec(sel);return this.all().find(e=>m&&e.dataset.tone===m[1])||null;} focus(){}}
globalThis.document={createElement:t=>new El(t)};
check('Swap cost: taking a tone off is free, the first wear is free, wearing a dropped tone again costs 1 chime (rolled back on a failed save).',()=>{
 const S=save({harbor:1,forest:1,forge:1},1,{vipChimes:{v:1,bal:1,total:1,credited:{},memories:[],extra:0}});State.S=S;
 assert.deepEqual(T.equipped(S),['tide','root'],'untouched: first owned tones are on (and count as worn)');
 assert.equal(T.toneCost('lantern',S),0,'never worn: free');assert.equal(T.toneCost('tide',S),0,'already on: nothing to pay');
 assert.deepEqual(T.toggle('root',S),{ok:true,cost:0},'off is free');assert.equal(S.vipChimes.bal,1);
 assert.deepEqual(T.toggle('lantern',S),{ok:true,cost:0},'first wear of lantern is free');assert.equal(S.vipChimes.bal,1);
 assert.deepEqual(T.toggle('lantern',S),{ok:true,cost:0});assert.equal(T.toneCost('root',S),T.SWAP_COST);
 saveOk=false;assert.deepEqual(T.toggle('root',S),{ok:false,reason:'save'});saveOk=true;
 assert.equal(S.vipChimes.bal,1,'a failed save refunds');assert.deepEqual(T.equipped(S),['tide']);
 assert.deepEqual(T.toggle('root',S),{ok:true,cost:1});assert.equal(S.vipChimes.bal,0);assert.deepEqual(T.equipped(S),['tide','root']);
 assert.deepEqual(T.toggle('root',S),{ok:true,cost:0});
 assert.deepEqual(T.toggle('root',S),{ok:false,reason:'chimes',cost:1},'no chimes: the dropped tone stays off');assert.deepEqual(T.equipped(S),['tide']);
 assert.deepEqual(T.toggle('lantern',S),{ok:false,reason:'chimes',cost:1});
 const old=save({harbor:1},1,{vipTones:{v:1,equip:['tide'],chords:[],touched:true}});assert.deepEqual(T.toneState(old)?.worn||T.state?.(old)?.worn||old.vipTones.worn,['tide'],'older saves: what is on counts as worn');
});
check('Prep row: toggles are 44 px buttons, locked tones say their guardian, chords hide as ??? until found.',()=>{
 const S=save({harbor:1,forest:1,forge:1},2,{vipTones:{v:1,equip:['tide','root'],chords:['deep-roots'],touched:true}});State.S=S;
 const row=T.prepRow({},true),buttons=row.all().filter(e=>e.tagName==='button');
 assert.equal(buttons.length,6);assert.ok(buttons.every(x=>/min-height:44px/.test(x.style.cssText)&&x.type==='button'));
 const text=row.textContent;
 assert.match(text,/Bell Tones · 2\/2 equipped/);assert.match(text,/3rd slot at protagonist Lv 5/);
 assert.match(text,/Earned by beating the Riftwind Wyrm/);assert.match(text,/Deep Roots \(Tide \+ Root\): .* · ready/);
 assert.equal((text.match(/\?\?\?/g)||[]).length,2);assert.ok(!/Windlit|Echo Mirror/.test(text),'undiscovered chords stay hidden');
 const lantern=buttons.find(x=>x.dataset.tone==='lantern');assert.equal(lantern.disabled,false);lantern.onclick();
 assert.match(row.textContent,/All slots used: remove one first/);
 row.all().find(e=>e.dataset.tone==='root').onclick();row.all().find(e=>e.dataset.tone==='lantern').onclick();
 assert.deepEqual(S.vipTones.equip,['tide','lantern']);assert.equal(row.all().find(e=>e.dataset.tone==='lantern').attrs['aria-pressed'],'true');
 assert.equal(row.all().find(e=>e.dataset.tone==='gale').disabled,true);
 const zh=T.prepRow({},false).textContent;assert.match(zh,/铃音调式 · 已带 2\/2/);assert.match(zh,/深根（潮音 \+ 根音）：/);assert.match(zh,/打赢裂风幻兽后获得/);
 State.S=save({});assert.match(T.prepRow({},true).textContent,/Beat a guardian to earn its land's tone\./);
});

// ---- The hooks in the real regional-combat echo block: a decoy cast answered on the true chime.
check('Real echo block calls the tone hooks on a decoy skip and on every landed echo.',()=>{
 const file=fileURLToPath(new URL('resonance/regional-combat.mjs',root)),src=fs.readFileSync(file,'utf8');
 const start=src.indexOf(' // Twin-Chime Echo (VIP)'),end=src.indexOf(' // Bell Rating (VIP)');assert.ok(start>0&&end>start,'echo block markers');
 assert.match(src,/installBellTones\(BP\);/);assert.match(src,/startBellTones\(b\);/);
 let clock=0;const calls=[];
 const win={addEventListener(){},State:{S:{}},StarbellBellTones:{onEcho:(b,r,p)=>calls.push('echo'),onDecoySkip:()=>calls.push('decoy')}};
 const env={notice(){},paintHud(){},cinematicActive:()=>false,chime(){},chord(){},unlockEcho(){},applyRegionalKeepsake(){},useSupport:()=>false,
  living:b=>b.team,clamp:(v,a,b)=>Math.max(a,Math.min(b,v)),tr:x=>x[1],window:win,document:{getElementById:()=>null},performance:{now:()=>clock},
  localStorage:{getItem:()=>'1',setItem(){}},navigator:{},bellTalents:{echoUlt:()=>0,perfectPct:()=>.03,lateWiden:()=>0,chordAt:()=>3,chordUlt:()=>100,onEcho(){},onChord(){}}};
 // Any other name the block uses resolves to a harmless stub, so other builders' additions do not break this check.
 const noop=()=>{};const scope=new Proxy(env,{has:(o,k)=>typeof k==='string'&&!(k in globalThis&&!(k in o)),get:(o,k)=>k in o?o[k]:k===Symbol.unscopables?undefined:noop});
 const api=new Function('scope',`with(scope){${src.slice(start,end)}
 return {echoState,echoClock,echoTick,echoTap};}`)(scope);
 const e={x:0,y:0,hp:90,maxhp:100,dmg:10};
 const b={t:0,done:false,autoMode:false,game:{battleHelpOpen:false,toast(){}},team:[{x:0,y:0}],gainUlt(){},liveEnemies:()=>[e],hurtEnemy(){},vfx:{ring(){}},libraryEncounter:{bossId:'tidecave'},
  regionalCombat:{region:'harbor',kit:{period:6},balance:{period:6},cast:null,supportAvailable:false,supportUsed:false}};
 const play=(tap,decoy)=>{const r=b.regionalCombat;r.cast={remaining:1.8,max:1.8,echo:{cracked:false,decoy,chime1:0,chime2:0,tap:null,done:false,teach:0}};let tapped=false;
  while(r.cast&&r.cast.remaining>0){clock+=20;const before=r.cast.remaining;r.cast.remaining-=.02;api.echoClock(r);api.echoTick(b,r,before);const x=r.cast?.echo;if(!tapped&&x?.chime2&&clock>=x.chime2+tap){tapped=true;api.echoTap(b,x.chime2+tap);}}r.cast=null;};
 play(0,true);assert.deepEqual(calls,['decoy','echo'],'decoy skip before the echo lands');
 play(0,false);assert.deepEqual(calls,['decoy','echo','echo'],'plain cast: echo hook only');
 play(250,true);assert.deepEqual(calls,['decoy','echo','echo'],'a miss calls nothing');
});

check('older saves without a bell record still own the tones of guardians they beat (story scene or boss flag)',()=>{
 assert.deepEqual(T.owned({resonance:{completed:['harbor:H-04']}}),['tide']);
 assert.deepEqual(T.owned({resonanceExploration:{interactions:{'regional-boss:tidecave':true}}}),['mirror']);
 assert.deepEqual(T.owned({}),[]);
});
check('a lost Guardian Trial pays no consolation XP (no farming by losing on purpose)',()=>{
 const src=fs.readFileSync(fileURLToPath(new URL('resonance/regional-combat.mjs',root)),'utf8');
 assert.match(src,/if\(!b\._voluntaryFlee&&!f\.trial\)f\.growth=window\.State\.awardBattleXp/);
});
check('the 44px menu floor never forces a width wider screens need for the label',()=>{
 const css=fs.readFileSync(fileURLToPath(new URL('../css/vip-polish.css',root)),'utf8');
 assert.ok(!/html body #stage #map-menu\{width:44px/.test(css),'no unscoped width on #map-menu');
 assert.ok(!/#cb-home\{display:[^}]*!important/.test(css),'back link display is left to the platform rules');
});

check('title and battle system menu: the 44px floor outranks rpg-title.css',()=>{
 const css=fs.readFileSync(fileURLToPath(new URL('../css/vip-polish.css',root)),'utf8');
 assert.match(css,/:root body #stage:has\(#intro:not\(\.hide\)\) #cb-system-toggle,:root body #stage:has\(#battle-ui\.on\) #cb-system-toggle/);
});

{ // In the game the tone line waits past the ticker throttle, so the Echo-landed line cannot replace it.
 const got=[];T.toneTiming.sayDelay=DEFAULT_SAY_DELAY;
 check('tone toasts are delayed 1 s in the game (past the 950 ms ticker throttle)',()=>assert.ok(DEFAULT_SAY_DELAY>=1000));
 const S={cats:[{protagonist:true,level:1}],vipGuardianBells:{tidecave:1},vipTones:{v:1,equip:['mirror'],chords:[],touched:true}};globalThis.State={S,save:()=>({ok:true})};
 const b={game:{toast:m=>got.push(m)},regionalCombat:{},team:[],gainUlt(){},liveEnemies:()=>[]};b.game.battle=b;
 const r=b.regionalCombat;r.echo={chain:0};T.startFight?.(b);r.tones=r.tones||{equip:['mirror'],chords:[],save:S};r.tones.save=S;
 T.effects.onDecoySkip(b,r);check('nothing shows in the same frame',()=>assert.equal(got.length,0));
 await new Promise(res=>setTimeout(res,DEFAULT_SAY_DELAY+60));
 check('the Mirror line shows after the delay',()=>assert.equal(got.at(-1)?.en,'Mirror: you saw through the Fake!'));
 T.toneTiming.sayDelay=0;
}

if(failed.length){console.error('FAIL '+failed.length+'\n'+failed.join('\n'));process.exit(1);}
console.log('bell tones: '+passed+' checks passed');
