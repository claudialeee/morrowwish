/* Deterministic integration smoke test for the third flagship world. */
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const source=fs.readFileSync('public/pawsibly-innocent/game.js','utf8');
new vm.Script(source,{filename:'game.js'});
const nop=()=>{},nodes=new Map(),events=[],listeners={},saved={},pendingIntervals=new Map();let intervalId=0;
const ctx=new Proxy({createLinearGradient:()=>({addColorStop:nop})},{get(o,k){return o[k]??nop}});
function element(id){return{id,style:{setProperty:nop},classList:{add:nop,remove:nop,toggle:nop},hidden:id==="resetConfirm",appendChild:nop,setAttribute:nop,querySelectorAll:()=>[],
addEventListener(type,callback){listeners[id+':'+type]=callback},getContext:()=>ctx,
getBoundingClientRect:()=>({left:0,top:0,width:840,height:588})}}
const document={getElementById(id){if(!nodes.has(id))nodes.set(id,element(id));return nodes.get(id)},createElement:element,querySelector:()=>null,querySelectorAll:()=>[]};
const window={MorrowwishI18n:{get:()=>'en'},arcadeMetric:(name,payload)=>events.push({name,payload}),addEventListener(name,handler){listeners[name]=handler}};
let frames=0;
vm.runInNewContext(source,{window,document,performance:{now:()=>1000},navigator:{},Date,Math,console,
 URLSearchParams,location:{search:''},
 localStorage:{getItem:key=>saved[key]??null,setItem:(key,value)=>saved[key]=value,removeItem:key=>delete saved[key]},
 requestAnimationFrame:fn=>{if(frames++===0)fn(1250)},setInterval:fn=>{pendingIntervals.set(++intervalId,fn);return intervalId},clearInterval:id=>pendingIntervals.delete(id),setTimeout:()=>1,clearTimeout:nop},{timeout:2500});
const test=window.__PAWSIBLY_TEST__;
assert.ok(test.rooms.length>=8,'Previously released rooms must remain');
assert.equal(nodes.get('strategyText').textContent,'Collect 3 fish to turn the pink cat flap green, then walk to it to escape.','First-room strategy explains the locked-to-open color transition');
assert.ok(source.includes('偷够三条鱼后，粉色猫门会变绿，走到猫门即可逃脱。'),'Chinese strategy and help explain the same transition');
assert.match(nodes.get('visionTip').textContent,/Steal 3 fish.*cat flap/,'First screen explains the goal before any input');
test.move(1,0);assert.equal(test.getState().got,1);assert.match(nodes.get('visionTip').textContent,/One fish.*pink sight/,'First pickup advances contextual coaching');
const beforeWait={...test.getState().cat};nodes.get('wait').onclick();assert.equal(test.getState().waitTurns,1);assert.deepEqual({...test.getState().cat},beforeWait);assert.match(nodes.get('visionTip').textContent,/left the perfect tutorial route/i);nodes.get('guideHelp').onclick();assert.equal(nodes.get('gameMenu').hidden,false);nodes.get('menuClose').onclick();assert.equal(nodes.get('gameMenu').hidden,true);
test.choose(0,false);
const key=p=>p.x+','+p.y;
const pass=(s,p)=>p.x>=0&&p.x<10&&p.y>=0&&p.y<7&&!['#','S'].includes(s.grid[p.y][p.x]);
function path(s,a,b){const queue=[a],seen=new Set([key(a)]),prev=new Map();for(let i=0;i<queue.length;i++){
 const p=queue[i],k=key(p);
 if(k===key(b)){const route=[];let at=k;while(at!==key(a)){const[x,y]=at.split(',').map(Number);route.unshift({x,y});at=prev.get(at)}return route}
 for(const[dx,dy]of [[1,0],[0,1],[-1,0],[0,-1]]){const n={x:p.x+dx,y:p.y+dy},v=key(n);if(pass(s,n)&&!seen.has(v)){seen.add(v);prev.set(v,k);queue.push(n)}}
}return null}
for(let i=0;i<test.rooms.length;i++){
 test.choose(i,false);const s=test.getState();
 assert.equal(s.grid.length,7);assert.ok(s.grid.every(r=>r.length===10));
 const floor=[s.cat,s.human,s.door,...s.fish,...s.vases,...s.boxes];
 for(const [name,p] of Object.entries({yarn:s.yarnBall,relic:s.relic,light:s.light,milk:s.milk,vacuum:s.vacuum})){
  if(!p)continue;
  assert.ok(pass(s,p)&&path(s,s.cat,p)!==null,name+' unreachable in room '+(i+1));
  assert.ok(!floor.some(q=>key(q)===key(p)),name+' overlaps an object in room '+(i+1));
 }
 assert.ok(s.fish.length>=3&&s.fish.every(p=>path(s,s.cat,p)!==null));
 assert.ok(path(s,s.cat,s.door)!==null);
}
// Player QA: blocked collectibles must have a real, costly way to advance patrols.
test.choose(4,false);
let w=test.getState(),initialHuman={...test.getState().human};
nodes.get('wait').onclick();
assert.equal(w.steps,1,'Wait spends one turn');
assert.equal(w.started,true,'Wait begins the run');
assert.notDeepEqual(JSON.parse(JSON.stringify(w.human)),initialHuman,'Wait advances human');
test.choose(4,false);w=test.getState();
const guardFish=w.fish[1];w.human={...guardFish};
listeners['board:pointerdown']({pointerType:'mouse',button:0,clientX:(guardFish.x+.5)*84,clientY:(guardFish.y+.5)*84});
assert.match(nodes.get('visionTip').textContent,/human blocks a fish/i,'Blocked human needs actionable help');
test.throwYarn();
assert.match(nodes.get('visionTip').textContent,/Tap a floor tile/i,'Yarn targeting must override the earlier blocked-fish hint');
test.throwYarn();
nodes.get('wait').onclick();
assert.ok(w.human.x!==guardFish.x||w.human.y!==guardFish.y,'Wait frees guard-blocked fish');
test.choose(3,false);const v=test.getState(),robotFish=v.fish[2];v.vacuum={...robotFish};
listeners['board:pointerdown']({pointerType:'mouse',button:0,clientX:(robotFish.x+.5)*84,clientY:(robotFish.y+.5)*84});
assert.match(nodes.get('visionTip').textContent,/vacuum blocks a fish/i,'Blocked robot needs actionable help');
nodes.get('wait').onclick();nodes.get('wait').onclick();
assert.ok(v.vacuum.x!==robotFish.x||v.vacuum.y!==robotFish.y,'Wait frees robot-blocked fish');
test.choose(0,false);w=test.getState();w.cat={x:3,y:3};w.human={x:5,y:3};w.catFrom={...w.cat};
nodes.get('wait').onclick();
assert.ok(w.exposure>0,'Visible waiting must still cause detection');
// Review-gate regressions: distinct room mechanics must be real, not descriptions.
test.choose(3,false);
let special=test.getState(),sleeper={...special.human};
assert.equal(special.sleepTurns,9,'Room 4 must start with a sleeping owner');
test.move(1,0);
special=test.getState();
assert.equal(special.sleepTurns,8,'Owner should wake after meaningful time');
assert.deepEqual(JSON.parse(JSON.stringify(special.human)),sleeper,'Sleeping owner must remain still');
test.choose(4,false);
assert.deepEqual(JSON.parse(JSON.stringify(test.getState().creak)),{x:2,y:1},'Library has a visible squeaky tile');
test.move(1,0);
assert.equal(test.getState().creakTriggered,true,'Stepping on squeaky floor must cause a noise');
assert.ok(events.some(e=>e.name==='cat_noisy_floor'),'Noisy-floor analytics missing');
test.choose(6,false);
assert.equal(test.getState().lightTurns,8,'Midnight room must offer temporary shadows');
test.choose(7,false);
test.getState().got=3;test.move(1,0);
assert.equal(test.getState().finalAlert,true,'Final room should escalate when fish goal is reached');
assert.ok(events.some(e=>e.name==='cat_finale_chase'),'Finale chase analytics missing');
test.choose(0,false);
const startingHuman={...test.getState().human};
const stationaryCat={...test.getState().cat};
const original=test.getState().yarn;
test.throwYarn();
assert.equal(test.isAiming(),true,'Pressing yarn should enter aim mode');
assert.equal(test.getState().yarn,original,'Aiming must not consume yarn');
const target={x:8,y:1};
assert.equal(test.throwYarnTo(target),true,'Yarn should be throwable into reachable open space');
assert.equal(test.getState().yarn,original-1,'The throw costs one yarn');
assert.notDeepEqual(JSON.parse(JSON.stringify(test.getState().human)),startingHuman,'Human must visibly move at once');
assert.equal(test.isChasing(),true,'Human should be actively walking toward distant yarn');
assert.equal(test.getState().guardMode,'investigate','Human should investigate yarn, not silently chase the cat');
assert.deepEqual(JSON.parse(JSON.stringify(test.getState().cat)),stationaryCat,'Throwing yarn must not move the cat');
assert.equal(test.getState().started,true,'A successful yarn throw must start the run, even before any walking');
nodes.get('menuButton').onclick();
assert.equal(test.getState().yarnAnimating,true,'Opening the menu must preserve the active yarn investigation');
assert.equal(test.isChasing(),false,'Opening the menu must pause the moving human');
nodes.get('menuClose').onclick();
assert.equal(test.isChasing(),true,'Closing the menu must resume the same human investigation');
let guardSteps=1;
while(test.isChasing()&&guardSteps++<25){
 for(const [id,fn] of [...pendingIntervals.entries()])if(pendingIntervals.has(id))fn();
}
assert.equal(test.isChasing(),false,'Investigation should finish rather than running forever');
assert.deepEqual(JSON.parse(JSON.stringify(test.getState().human)),target,'Owner must actually reach the yarn target');
assert.equal(test.getState().distractionTurns,4,'Yarn should grant four distracted player steps');
assert.equal(test.getState().guardMode,'distracted','Owner state should explain why they are stationary');
assert.ok(guardSteps>2,'Human must take several visible steps toward yarn');
assert.equal(test.getState().yarnAnimating,false,'Control should return to the cat after investigation');
assert.equal(JSON.parse(saved['pawsibly-innocent-save-v1']||'{}').achievements?.['yarn-lure'],true,
 'Successfully distracting the owner should unlock a real persistent achievement');
test.move(0,-1);
assert.deepEqual(JSON.parse(JSON.stringify(test.getState().human)),target,'Distracted human must stay at the yarn for several player steps');
assert.equal(test.getState().distractionTurns,3,'Lure pause must consume one step at a time');
assert.equal(test.getState().cat.y,2,'The player can sneak past while the guard is distracted');
// A visible cat must draw the owner toward the current cat location. The
// FIRST sighting is a warning; this is not an impossible instant capture.
test.choose(0,false);
let chase=test.getState();
chase.cat={x:3,y:3};chase.catFrom={x:3,y:3};
chase.human={x:6,y:3};chase.humanFrom={x:6,y:3};
chase.noise=null;chase.exposure=0;chase.guardMode="patrol";
test.move(1,0);
assert.equal(test.getState().guardMode,"chase","Owner must recognize the cat on first sight");
assert.deepEqual(JSON.parse(JSON.stringify(test.getState().human)),{x:6,y:3},
 "First sighting must telegraph a warning rather than instantly grab the cat");
assert.deepEqual(JSON.parse(JSON.stringify(test.getState().guardTarget)),{x:4,y:3},
 "Chase waypoint should match where the cat just moved");
assert.equal(chase.exposure,1,"One visible turn gives exactly one warning");
assert.equal(chase.lives,3,"First sighting is not a capture");
test.move(-1,0);
assert.equal(chase.caughtCount,0,"Tutorial allows one additional exposed turn");
assert.equal(chase.exposure,2,"Second tutorial exposure reaches full alert");
assert.deepEqual(JSON.parse(JSON.stringify(chase.human)),{x:5,y:3},"Owner pursues immediately after first warning");
nodes.get('wait').onclick();
assert.equal(chase.caughtCount,1,"Third consecutive exposed turn catches in tutorial");
assert.equal(chase.lives,2,"Capture costs one heart");
// All normal rooms have a strict, predictable exposure threshold, including Wait.
// Daily challenge never inherits the introductory grace turn.
for(const [room,isDaily] of [...Array.from({length:8},(_,i)=>[i,false]),[0,true]]){
 test.choose(room,isDaily);
 const st=test.getState(),threshold=room===0&&!isDaily?3:2;
 st.cat={x:0,y:0};st.catFrom={...st.cat};st.human={x:3,y:0};st.humanFrom={...st.human};
 st.sleepTurns=0;st.lightTurns=0;st.noise=null;st.distractionTurns=0;st.guardMode="patrol";
 assert.match(nodes.get('ruleStep2Text').textContent,new RegExp(threshold+' consecutive exposed turns'),'Help matches room threshold');
 for(let turn=1;turn<=threshold;turn++){
  nodes.get('wait').onclick();
  assert.equal(st.caughtCount,turn===threshold?1:0,'Exact exposure threshold in room '+(room+1)+' daily='+isDaily);
  if(turn<threshold)assert.equal(st.exposure,turn,'Warning counts exposed turns, not arbitrary alert units');
 }
}
test.choose(0,false);
const escapeWarning=test.getState();
escapeWarning.cat={x:4,y:4};escapeWarning.catFrom={...escapeWarning.cat};escapeWarning.human={x:6,y:4};escapeWarning.humanFrom={...escapeWarning.human};
nodes.get('wait').onclick();
assert.equal(escapeWarning.exposure,1,"Visible player receives first warning");
assert.match(nodes.get('pawsAlert').textContent,/Caught in 2 more exposed moves/,"First room shows the actual remaining turns");
test.move(0,1);
assert.equal(escapeWarning.exposure,0,"Hiding in a box clears warning");
assert.equal(escapeWarning.caughtCount,0,"Successful escape costs no hearts");
// Strict capture cap in every room, including the former tutorial grace period.
for(let i=0;i<8;i++){
 test.choose(i,false);const st=test.getState();
 for(let count=1;count<=3;count++){
  st.sleepTurns=0;st.noise=null;st.distractionTurns=0;st.yarnAnimating=false;st.exposure=1;st.guardMode="chase";st.lightTurns=0;
  st.cat={...st.start};st.human={...st.cat};nodes.get('wait').onclick();
  assert.equal(st.caughtCount,count,"Each capture counts exactly once");
  assert.equal(st.lives,3-count,"Capture consumes one of three hearts");
  assert.equal(st.done,count===3,"Exactly the third capture ends the run");
 }
}
// Footsteps are weaker than visual detection: they move toward the previously
// occupied tile and have a cooldown instead of psychic continuous pursuit.
test.choose(0,false);
chase=test.getState();
chase.cat={x:2,y:3};chase.catFrom={x:2,y:3};
chase.human={x:7,y:3};chase.humanFrom={x:7,y:3};
chase.noise=null;chase.steps=2;chase.curiosityCooldown=0;
test.move(1,0);
assert.equal(test.getState().guardMode,"curious","Owner should hear nearby footsteps");
assert.deepEqual(JSON.parse(JSON.stringify(test.getState().guardTarget)),{x:2,y:3},
 "Footstep curiosity must follow the position the cat LEFT, not know the future");
test.choose(0,false);
// Exercise an intentional stealth route, not a nearest-fish bot that walks straight into the guard.
// Players can clear room one without yarn or purchased cat powers, and may topple its vase for a bonus.
const safeRoute=[
 [1,0],[1,0],[0,-1],[-1,0],[0,1],[0,1],[0,1],[0,1],
 [1,0],[1,0],[1,0],[1,0],[1,0],[0,-1],[0,1],[1,0],[1,0]
];
for(const [dx,dy] of safeRoute){
 if(test.getState().done)break;
 test.move(dx,dy);
}
assert.equal(test.getState().got,3,'First room must award three fish on the escape route');
assert.ok(test.getState().dareAnnounced,'The optional vase dare should visibly complete');
assert.equal(nodes.get('bonusQuickProgress').textContent,'+150','On-board bonus pill must visibly show the reward');
assert.ok(nodes.get('bonusQuickText').textContent.includes('Knock over a vase'),
 'The extra task must be readable without opening a sidebar');
assert.ok(test.getState().winning,'First room should be winnable without special tools');
const earned=JSON.parse(saved['pawsibly-innocent-save-v1']||'{}');
assert.equal(earned.best?.['room-0']?.stars,2,'Three fish plus bonus is two stars, NOT three');
assert.equal(nodes.get('stars').textContent,'★★☆','A fourth fish is required for three stars');
assert.ok(nodes.get('resultStarGuide').textContent.includes('Missing 1 fish'),'Scoring explains missing fourth fish');
assert.equal(nodes.get('fishCount').textContent,'3 / 3','Mission meter shows the three fish needed to escape');
assert.ok(earned.unlocked>=1,'Winning a room should unlock the next room');
if(earned.best['room-0'].stars>=3){
 assert.ok(nodes.get('catUnlocks').innerHTML.includes('Mochi'),'New cat head and name must visibly appear on the victory card');
 assert.ok(events.some(e=>e.name==='cat_skin_unlocked'&&e.payload.cat===1),'Unlocking three stars must award a new cat exactly once');
}
const unlockedCatsAtFirstWin=events.filter(e=>e.name==='cat_skin_unlocked').length;
assert.equal(events.filter(e=>e.name==='game_complete').length,1,'Exactly one completion event');
listeners['morrowwish-language-change']({detail:{lang:'zh'}});
assert.ok(nodes.get('subtitle').textContent.includes('偷零食'),'Chinese gameplay copy switches correctly');
assert.equal(nodes.get('menuButtonLabel').textContent,'菜单','The menu button must have a visible localized label');
assert.equal(nodes.get('stageHomeLabel').textContent,'返回主页','Permanent home link must localize in Chinese');
if(earned.best['room-0'].stars>=3)assert.ok(nodes.get('catUnlocks').innerHTML.includes('糯米'),'Cat unlock card must also localize to Chinese');
assert.ok(nodes.get('bonusQuickText').textContent.includes('打翻一个花瓶'),
 'Bonus objective must show its full Chinese name');
assert.ok(frames>=1,'Canvas art rendered');
const reviewStyle=fs.readFileSync('public/pawsibly-innocent/index.html','utf8');
assert.ok(reviewStyle.includes('single-screen.css?v=')&&reviewStyle.includes('heistStatus')&&reviewStyle.includes('id="catUnlocks"'),
 'CrazyGames build should show new board HUD with an uncached script');
const embedStyle=fs.readFileSync('public/pawsibly-innocent/single-screen.css','utf8');
assert.ok(source.includes('classList.add("cg-embedded")')&&!source.includes('classList.add("cg-play")')&&embedStyle.includes('.single-screen-game #stage.stage>.playfield')&&embedStyle.includes('--cg-board:min('),
 'CrazyGames embed must fit the single playfield and its in-frame HUD');
assert.ok(source.includes('fitCanvasPixels')&&source.includes('catPathTo')&&source.includes('before>=limit')&&source.includes('s.exposure>wasExposed'),
 'High-DPI canvas and risk-aware click routing must remain in the review build');
// A new player's simple click sequence must clear the kitchen without being trapped in a repeat-loss loop.
test.choose(1,false);
for(const p of [{x:2,y:4},{x:6,y:5},{x:9,y:5},{x:9,y:6}]){
 const evt={clientX:(p.x+.5)*84,clientY:(p.y+.5)*84};
 listeners['board:pointerdown'](evt);
 for(let tick=0;tick<75&&pendingIntervals.size;tick++){
  for(const [id,fn] of [...pendingIntervals.entries()])if(pendingIntervals.has(id))fn();
 }
}
assert.equal(test.getState().winning,true,'Kitchen must be playable by following a short, intuitive route');
assert.equal(test.getState().lives,3,'Early kitchen should not punish an ordinary path with an unfair capture');
// Collect a REAL room souvenir and verify its name, preview, and permanent album entry.
test.choose(0,false);
for(const c of "RRRDDR"){const d={R:[1,0],L:[-1,0],U:[0,-1],D:[0,1]}[c];test.move(...d);}
assert.equal(test.getState().hasRelic,true,'Touching the souvenir must pick it up');
assert.ok(nodes.get('relicGallery').innerHTML.includes('窗帘流苏'),
 'The collection gallery must identify the acquired item');
const finalRoom=test.getState();
finalRoom.got=3;finalRoom.cat={x:8,y:6};
test.move(1,0);
assert.equal(test.getState().winning,true,'A found souvenir must be banked on a successful escape');
const relicSave=JSON.parse(saved['pawsibly-innocent-save-v1']||'{}');
assert.equal(relicSave.souvenirs[0],true,'The collected object must persist across sessions');
assert.ok(nodes.get('relicGallery').innerHTML.includes('已收藏'),
 'The album must mark an escaped-with souvenir as saved');
assert.ok(source.includes('const RELICS=[')&&source.includes('const BADGES=['),
 'Named souvenirs and persistent achievements must remain wired');
assert.ok(reviewStyle.includes('id="stageHome"')&&reviewStyle.includes('class="stage-left"'),
 'A permanent top-left home link must remain visible outside menu and results');
assert.ok(reviewStyle.includes('id="achievementsGrid"')&&reviewStyle.includes('id="relicGallery"')&&reviewStyle.includes('id="guardIntent"'),
 'The game must show collectible names, earned badges and the owner state');
assert.ok(!reviewStyle.includes('id="collectionPreview"')&&!reviewStyle.includes('class="collection-count"'),'Album summary and recent-item preview must stay removed');
assert.ok(reviewStyle.indexOf('id="restart"')>reviewStyle.indexOf('id="gameMenu"'),'Replay must live inside the game menu');
assert.ok(!reviewStyle.includes('<section class="explainer"'),
 'The duplicate how-to-play section must not reappear below the game');
// Actual differentiated room mechanics and unique bonuses.
test.choose(5,false);
let garden=test.getState();
assert.ok(garden.grid[3][5]==="#"&&garden.grid[4][4]==="#","Garden has a real central obstruction and route choice");
for(const d of [[0,1],[0,1],[0,1],[1,0]])test.move(...d);
assert.equal(garden.gardenRustles.size,1,"Garden leaf piles trigger a distinct noise action");
assert.ok(events.some(e=>e.name==="cat_garden_rustle"),"Garden leaf diversion is tracked");
assert.match(nodes.get("bonusQuickProgress").textContent,/\+150/,"Garden bonus completes through a leaf pile");
test.choose(6,false);
let moon=test.getState();
for(const d of [[1,0],[1,0],[-1,0],[-1,0],[0,1]])test.move(...d);
assert.ok(moon.shadowVisits.size>=2,"Two distinct moon shadows have actual progression");
assert.match(nodes.get("bonusQuickProgress").textContent,/\+150/,"Midnight bonus no longer repeats the fourth-fish goal");
// Final-room regression: the eighth escape deserves a visible, skippable
// illustrated chase BEFORE the ordinary result card, with only one win event.
test.choose(7,false);
const finalChase=test.getState();
finalChase.cat={x:8,y:6};finalChase.catFrom={...finalChase.cat};finalChase.got=3;
const winsBefore=events.filter(e=>e.name==='cat_level_won').length;
test.move(1,0);
assert.equal(finalChase.winning,true,'Final room must finish when the cat reaches the door');
assert.ok(finalChase.outro?.duration>=1800,'Final escape must enter animated outro state');
assert.equal(nodes.get('overlay').hidden,true,'Scores must wait until the final chase has played');
assert.equal(nodes.get('resultTitle').textContent,'猫猫大逃亡成功！','Final victory must have its own title');
assert.equal(events.filter(e=>e.name==='cat_level_won').length,winsBefore+1,'Finale must count once');
listeners['morrowwish-language-change']({detail:{lang:'en'}});
assert.equal(nodes.get('resultTitle').textContent,'THE GREAT CAT ESCAPE!','English finale must be localized');
assert.ok(source.includes('function drawOutro(time)')&&source.includes('catDraw(0,0,time)')&&source.includes('humanDraw(0,0,time)'),
 'Finale must animate the existing character art, not show a static slide');
listeners['board:pointerdown']({clientX:300,clientY:250,pointerType:'mouse',button:0});
assert.equal(finalChase.outro,null,'A click should skip directly to results');
assert.equal(nodes.get('overlay').hidden,false,'Skipping the chase must reveal scores');
assert.equal(events.filter(e=>e.name==='cat_level_won').length,winsBefore+1,'Skipping cannot duplicate a win');
assert.ok(events.filter(e=>e.name==='cat_skin_unlocked').length>=unlockedCatsAtFirstWin,'New cats must be recorded when earned');
test.choose(0,false);
const earlyWin=test.getState();earlyWin.cat={x:8,y:6};earlyWin.catFrom={...earlyWin.cat};earlyWin.got=3;
test.move(1,0);
assert.equal(earlyWin.outro,null,'Earlier rooms should keep their simple results');
assert.equal(nodes.get('overlay').hidden,false,'Non-final room results remain immediate');
assert.equal(nodes.get('nextResult').hidden,false,'Victory exposes the next room action');
assert.equal(nodes.get('retryResult').hidden,false,'A win permits optional replay');

// Closing the score card leaves the completed board visible, with room navigation available.
assert.ok(reviewStyle.includes('id="closeResult"'),'Result card needs an accessible close button');
assert.ok(reviewStyle.includes('class="result-body"')&&reviewStyle.includes('class="buttons result-actions"'),'Result footer must be outside the scrolling body');
nodes.get('closeResult').onclick();
assert.equal(nodes.get('overlay').hidden,true,'Closing results should reveal the board');
nodes.get('menuButton').onclick();
assert.equal(nodes.get('gameMenu').hidden,false,'Menu should remain usable after closing results');
nodes.get('menuClose').onclick();
assert.equal(nodes.get('gameMenu').hidden,true,'Completed board menu should be closable');
// Higher rooms escalate after the published step target, while room one stays instructional.
test.choose(5,false);
const hard=test.getState();
assert.equal(hard.pressure,false,'Later room must start without time-pressure vision');
hard.steps=hard.room.goal-1;
test.move(1,0);
assert.equal(hard.pressure,true,'Spending the room step budget should raise guard alertness');
assert.ok(/High alert|Spotted!|DANGER!/.test(nodes.get('visionTip').textContent),'Rising pressure must be explained in HUD');
assert.ok(source.includes('s.index>=3?1:0')&&source.includes('s.searchTurns=s.index>=5'),
 'Later rooms must widen sight and extend guard search memory');
// Real step-by-step solutions through the post-balance guard AI (no shortcuts,
// no debug teleports, no special-cat abilities and no yarn). Protect against
// future difficulty changes accidentally making any of the 8 rooms unwinnable.
const solvableRoutes=["RDDRDRRRRURRD","RDDRRRDRRRDRUD","DDDRRDDLRRUDRRRRR","RRURDDDDRRRDRRD","RURRRRRDDDLLDDRDRRR","RUDDDLDDRRRRRRDRR","RRURLDDDDDRRDRRRR","RRULDDRDDLRRRRRDRRD"];
const stepDelta={R:[1,0],L:[-1,0],U:[0,-1],D:[0,1]};
for(let room=0;room<solvableRoutes.length;room++){
 test.choose(room,false);
 const state=test.getState();
 for(const letter of solvableRoutes[room]){
  assert.equal(state.done,false,'Room '+(room+1)+' should not finish before its route ends');
  test.move(...stepDelta[letter]);
 }
 assert.equal(state.winning,true,'Room '+(room+1)+' must still be beatable under stronger detection');
 assert.equal(state.got,3,'Room '+(room+1)+' must collect three actual fish');
 assert.equal(state.lives,3,'Room '+(room+1)+' should have a fair no-hit solution');
 assert.equal(state.yarnThrows,0,'Room '+(room+1)+' proof should not depend on unlimited distractions');
}

// Verify a REAL 4-fish, no-hit 3-star route. No teleport, free fish or cheats.
test.choose(0,false);
for(const direction of 'RRUUURRRRDDDDDLLLLDRRRLRRRR'){
 const delta={R:[1,0],L:[-1,0],U:[0,-1],D:[0,1]}[direction];
 assert.equal(test.getState().done,false,'Perfect-route cat cannot finish before exit');
 test.move(...delta);
}
const perfect=test.getState();
assert.equal(perfect.winning,true,'Four fish and escape must still be possible');
assert.equal(perfect.got,4,'Perfect run must collect all four fish');
assert.equal(perfect.caughtCount,0,'Perfect run has zero captures');
assert.equal(perfect.lives,3,'Perfect run retains all hearts');
assert.equal(perfect.broken.size,1,'Perfect run completes bonus vase challenge');
assert.ok(perfect.steps<=perfect.room.goal+4,'Perfect run meets step budget');
assert.equal(nodes.get('stars').textContent,'★★★','Full-fish, no-hit bonus run must award three stars');
assert.ok(nodes.get('resultStarGuide').textContent.includes('Perfect heist'),'Perfect result confirms achievement');
const updated=JSON.parse(saved['pawsibly-innocent-save-v1']||'{}');
assert.equal(updated.best['room-0'].stars,3,'New 3-star run persists');
assert.ok(events.some(e=>e.name==='cat_skin_unlocked'&&e.payload.cat===1),'3-star cat unlock remains attainable');
test.choose(0,false);
const healed=test.getState();healed.cat={x:8,y:6};healed.catFrom={...healed.cat};
healed.got=4;healed.broken.add('3,2');healed.caughtCount=1;healed.lives=3;
test.move(1,0);
assert.equal(nodes.get('stars').textContent,'★★☆','Regained hearts never erase a prior capture');
test.choose(0,false);
const missedBonus=test.getState();missedBonus.cat={x:8,y:6};missedBonus.catFrom={...missedBonus.cat};missedBonus.got=4;
test.move(1,0);
assert.equal(nodes.get('stars').textContent,'★★☆','All fish without bonus cannot award three stars');
// A perfect 3-star result must remain ACHIEVABLE in ALL eight rooms.
// Paths are deterministic under the real heightened guard AI. Room 4 spends
// one real yarn throw before following its perfect 4-fish escape path.
const perfectRoutes=["RRUUURRRRDDDDDLLLLDRRRLRRRR","RDDRRRDUURUDLDDRLUUURRRRDDDD","DDDRRRLLRDDRURRUUUURRUDLLLDRDRRRDDD","RRUDLURRRRRRRDDDLDLLLLUUUDDDRRDRRRD","RURRRRRDDDRDDLLLLLRRRDRRR","RUDDDDDWUUUURRRDRRDDDDRR","DRRUWWURRRRRDDLDDLLLDLDRRRRRR","RDDDRUDUUUURRRRRDDDDLDDRR"];
for(let i=0;i<perfectRoutes.length;i++){
 test.choose(i,false);
 if(i===3){
  test.throwYarn();
  assert.equal(test.throwYarnTo({x:7,y:2}),true,'Room 4 bonus needs a real yarn toss');
  let guardTurns=0;
  while(test.isChasing()&&guardTurns++<24)test.advanceYarnChase();
  assert.equal(test.isChasing(),false,'Room 4 yarn investigation must finish');
 }
 const state=test.getState();
 for(const step of perfectRoutes[i]){
  assert.equal(state.done,false,'Room '+(i+1)+' perfect route exited too soon');
  if(step==="W")nodes.get("wait").onclick();else test.move(...stepDelta[step]);
 }
 assert.equal(state.winning,true,'Room '+(i+1)+' perfect escape must succeed');
 assert.equal(state.got,4,'Room '+(i+1)+' perfect escape must steal all four fish');
 assert.equal(state.caughtCount,0,'Room '+(i+1)+' must allow a perfect no-capture route');
 assert.ok(state.steps<=state.room.goal+4,'Room '+(i+1)+' perfect run must meet the step budget');
 assert.equal(nodes.get('stars').textContent,'★★★','Room '+(i+1)+' must still allow earning 3 stars');
}
// Gameplay-quality regression: a capture must have a meaningful, recoverable
// cost. A stolen fish drops at its original tile; the player can retrieve it.
// This prevents brute-forcing a heist by keeping every fish after being caught.
test.choose(0,false);
const droppedRun=test.getState();
test.move(1,0); // steal the nearby real fish
assert.equal(droppedRun.got,1,'First stolen fish must be in the haul');
assert.equal(droppedRun.fishHaul.length,1,'Stolen fish must be tracked in pickup order');
const pointsBeforeCapture=droppedRun.score;
droppedRun.human={x:2,y:5};droppedRun.exposure=4;droppedRun.guardMode="chase";
test.move(0,1); // owner moves onto the exposed cat; an actual capture
assert.equal(droppedRun.caughtCount,1,'Guard must catch an exposed, nearby cat');
assert.equal(droppedRun.lives,2,'Capture costs exactly one heart');
assert.equal(droppedRun.got,0,'Capture drops the most recently stolen fish');
assert.equal(droppedRun.fishHaul.length,0,'The captured fish leaves the haul');
assert.equal(droppedRun.taken.has('2,3'),false,'Dropped fish reappears at its original tile');
assert.ok(droppedRun.score<pointsBeforeCapture,'Capture must not preserve the full stolen-fish score');
assert.ok(events.some(e=>e.name==='cat_fish_dropped'),'Track recovered-risk captures without synthetic game starts');
assert.ok(nodes.get('toast').textContent.includes('dropped your latest fish'),
 'Capture feedback must teach the player why their fish count went down');
test.move(1,0);
assert.equal(droppedRun.got,1,'Dropped fish must be recoverable by playing the real map');
assert.equal(droppedRun.taken.has('2,3'),true,'Re-collected fish is once again in the haul');

// Gameplay-quality regression: yarn is a lure, not a magical invisibility
// shield. It distracts the guard at a distance, but not from an adjacent cat.
test.choose(0,false);
nodes.get('guideHelp').onclick();nodes.get('skipTutorial').onclick();
const yarnRisk=test.getState();
yarnRisk.human={x:3,y:3};yarnRisk.yarnAnimating=true;
test.move(1,0); // one tile from the owner while they investigate yarn
assert.ok(yarnRisk.exposure>0,
 'Standing directly next to the guard during a lure must still trigger detection');
test.choose(0,false);
nodes.get('guideHelp').onclick();nodes.get('skipTutorial').onclick();
const distantLure=test.getState();
distantLure.human={x:5,y:3};distantLure.yarnAnimating=true;
test.move(1,0);
assert.equal(distantLure.exposure,0,
 'A distracted guard should not magically spot the cat from across the room');
// A real moving owner must detect a stationary cat WITHOUT a player move,
 // even if the detection happens on the last step of the yarn route.
for(const [cat,target] of [[{x:8,y:3},{x:9,y:4}],[{x:9,y:3},{x:9,y:4}]]){
 test.choose(0,false);
 const st=test.getState();
 st.cat={...cat};st.catFrom={...cat};st.human={x:6,y:4};st.humanFrom={...st.human};
 test.throwYarn();
 assert.equal(test.throwYarnTo(target),true);
 assert.equal(st.exposure,0,'Initial distant lure should be safe');
 let ticks=0;
 while(test.isChasing()&&ticks++<12)test.advanceYarnChase();
 assert.ok(ticks>0,'Owner must independently walk toward the cat');
 assert.deepEqual({...st.cat},cat,'Cat must remain stationary throughout');
 assert.equal(st.exposure,1,'Owner approach must expose the stationary cat');
 assert.equal(st.guardMode,'chase','Real cat must override the decoy');
 assert.equal(st.yarnAnimating,false,'Sighting must stop the yarn timer');
 assert.equal(st.noise,null,'Sighting must clear the decoy');
 assert.equal(st.distractionTurns,0,'Interrupted lure must not grant a free pause');
 assert.equal(st.lives,3,'First sighting still gives a fair warning');
 assert.equal(st.steps,1,'Owner animation does not spend extra cat turns');
 nodes.get('wait').onclick();
 assert.ok(st.exposure>1||st.caughtCount>0,'Waiting in sight cannot evade pursuit');
}
test.choose(0,false);
const hiddenLure=test.getState();
hiddenLure.cat={...hiddenLure.boxes[0]};hiddenLure.catFrom={...hiddenLure.cat};
hiddenLure.human={x:5,y:5};hiddenLure.humanFrom={...hiddenLure.human};
test.throwYarn();assert.equal(test.throwYarnTo({x:6,y:5}),true);
while(test.isChasing())test.advanceYarnChase();
assert.equal(hiddenLure.exposure,0,'A stationary cat inside a box remains hidden');
assert.equal(hiddenLure.guardMode,'distracted','Safe lure still grants distraction');
// Guard proximity must remain meaningful AFTER the yarn has been reached.
test.choose(0,false);
const pausedGuard=test.getState();
pausedGuard.human={x:3,y:3};pausedGuard.guardMode="distracted";
pausedGuard.distractionTurns=3;
test.move(1,0);
assert.ok(pausedGuard.exposure>0,
 'A paused, distracted guard must notice a cat standing directly beside them');
test.choose(0,false);
const pausedGuardFar=test.getState();
pausedGuardFar.human={x:5,y:3};pausedGuardFar.guardMode="distracted";
pausedGuardFar.distractionTurns=3;
test.move(1,0);
assert.equal(pausedGuardFar.exposure,0,
 'Yarn distraction must still offer safe distant movement for ordinary players');


 // Complete save reset: cancellation must preserve progress, confirmation must
 // return every collection and gameplay stat to a fresh install, without affecting other games.
 const saveBeforeReset=JSON.parse(saved['pawsibly-innocent-save-v1']);
 assert.ok(saveBeforeReset.stats.wins>=1,'Test must have earned a real win before resetting');
 saved['another-game-preference']='keep';
 const html=fs.readFileSync('public/pawsibly-innocent/index.html','utf8');
 const style=fs.readFileSync('public/pawsibly-innocent/single-screen.css','utf8');
 assert.ok(html.includes('id="restart"'),'Replay trigger must remain in the game menu');
 assert.ok(html.includes('data-tab-panel="replay"'),'The two replay choices must live in the existing menu');
 assert.ok(html.includes('id="retryRoomAction"')&&html.includes('id="resetGameQuick"'),'Both replay choices must be clear and accessible');
 assert.ok(style.includes('#restart.replay-menu-trigger')&&style.includes('.replay-choice-list'),'Both the small trigger and the replay choices need responsive styling');
 assert.ok(!html.includes('class="replay-controls"'),'Never display two oversized replay controls in the gameplay toolbar');
 assert.equal((html.match(/id="resetGameQuick"/g)||[]).length,1,'Restart game should have only one visible button');
 assert.ok(!html.includes('id="resetGame"'),'Menu must not duplicate the Restart game button');
 assert.ok(!html.includes('id="achievementPocket"'),'Achievements must not have a standalone toolbar button');
 assert.ok(html.includes('data-game-tab="badges"'),'Badges remain accessible inside the existing menu');
 assert.ok(source.includes('const pocket=$("menuButton")'),'Achievement collection animation must target the existing menu');
 assert.ok(style.includes('#menuButton.badge-received'),'The existing menu must acknowledge badge collection');
 nodes.get('restart').onclick();
 assert.equal(nodes.get('gameMenu').hidden,false,'Replay trigger opens the existing menu');
 nodes.get('retryRoomAction').onclick();
 assert.equal(test.getState().steps,0,'Retry this room must reset the active room');
 assert.equal(nodes.get('gameMenu').hidden,true,'Retry this room returns to gameplay');
 assert.deepEqual(JSON.parse(saved['pawsibly-innocent-save-v1']),saveBeforeReset,'Retry this room must preserve progress');
 nodes.get('restart').onclick();
 nodes.get('resetGameQuick').onclick();
 assert.equal(nodes.get('resetConfirm').hidden,false,'Restart whole game must require confirmation');
 assert.equal(nodes.get('gameMenu').hidden,false,'Confirmation keeps the existing game menu open');
 nodes.get('cancelReset').onclick();
 assert.equal(nodes.get('resetConfirm').hidden,true,'Cancel dismisses only the destructive confirmation');
 assert.equal(nodes.get('gameMenu').hidden,false,'Cancel returns to the two replay choices');
 assert.deepEqual(JSON.parse(saved['pawsibly-innocent-save-v1']),saveBeforeReset,'Cancel keeps all progress');
 nodes.get('resetGameQuick').onclick();
 assert.equal(nodes.get('resetConfirm').hidden,false,'Restart game still needs confirmation');
 nodes.get('confirmReset').onclick();
 const afterReset=JSON.parse(saved['pawsibly-innocent-save-v1']);
 assert.equal(afterReset.unlocked,0,'Reset must lock later rooms again');
 assert.equal(afterReset.cat,0,'Reset must restore the original cat');
 assert.deepEqual(afterReset.best,{},'Reset must clear star and high-score records');
 assert.deepEqual(afterReset.souvenirs,{},'Reset must clear collectibles');
 assert.deepEqual(afterReset.achievements,{},'Reset must clear earned badges');
 assert.ok(Object.values(afterReset.stats).every(value=>value===0),'Reset must clear every accumulated stat');
 assert.equal(saved['another-game-preference'],'keep','Reset must not touch unrelated game preferences');
 assert.equal(test.getState().index,0,'Reset must return to room one');
 assert.equal(test.getState().steps,0,'Reset must restart the playable board');
 assert.equal(test.getState().got,0,'Reset must remove fish from the active run');
 assert.equal(nodes.get('gameMenu').hidden,true,'Reset closes the menu');
 assert.equal(nodes.get('resetConfirm').hidden,true,'Reset closes the confirmation');
 assert.ok(nodes.get('menuButton').classList,'Badge animation shares the existing menu control');
 assert.ok(events.some(e=>e.name==='cat_progress_reset'),'Full reset must be tracked once');
 
// Follow the actual displayed instructions, with public pointer events and
// a genuine yarn toss, on the unmodified game state.
const coached=test.getState();
let coachTurns=0;
while(!coached.done&&coachTurns++<40){
 if(coached.yarnAnimating){test.advanceYarnChase();continue}
 if(nodes.get('visionTip').textContent.includes('glowing Yarn button')){nodes.get('tool').onclick();continue}
 const next=coached.coachTile;
 assert.ok(next,'First-run guidance must provide a next action until the result');
 const previous=coached.steps;
 listeners['board:pointerdown']({pointerType:'mouse',button:0,clientX:(next.x+.5)*84,clientY:(next.y+.5)*84});
 for(let i=0;i<30&&!coached.done&&!coached.yarnAnimating&&(coached.cat.x!==next.x||coached.cat.y!==next.y);i++){for(const tick of [...pendingIntervals.values()])tick();}
 assert.ok(coached.steps>previous,'One pointer click must move towards the destination');
 assert.ok(coached.done||coached.yarnAnimating||(coached.cat.x===next.x&&coached.cat.y===next.y),'One click reaches its guided destination');
 assert.equal(coached.everSpotted,false,'Guided play must never be detected');
}
assert.equal(coached.winning,true,'Following the complete first-run glow must win');
assert.equal(coached.got,4,'Guided run collects all four real fish');
assert.equal(coached.broken.size,1,'Guided run completes the bonus vase');
assert.equal(coached.yarnThrows,1,'Tutorial must demonstrate a real yarn lure');
assert.ok(coached.itemsTaken.has('yarn'),'Default cat must practice picking up yarn too');
assert.equal(coached.steps,22,'Tutorial must take exactly the verified 22 turns');
assert.equal(coached.spottedCount,0,'Guided run must never be spotted');
assert.equal(coached.caughtCount,0,'Guided run must avoid captures');
assert.equal(coached.resultStars,3,'A fresh player earns three stars following the tutorial');
test.choose(0,false);assert.ok(test.getState().coachTile,'A completed first room still starts with guided mode');
assert.match(nodes.get('visionTip').textContent,/TUTORIAL/);
nodes.get('guideHelp').onclick();nodes.get('skipTutorial').onclick();
assert.equal(test.getState().coachTile,null,'Explicit skip removes the cue for this run');
assert.doesNotMatch(nodes.get('visionTip').textContent,/TUTORIAL/);
test.choose(0,false);assert.ok(test.getState().coachTile,'Retry restores the guide after an explicit skip');
const progressBeforeTutorialReplay=JSON.stringify(JSON.parse(saved['pawsibly-innocent-save-v1']));
nodes.get('guideHelp').onclick();nodes.get('replayTutorial').onclick();
assert.equal(test.getState().coachForced,true,'Explicit replay restores guided mode for returning players');
assert.ok(test.getState().coachTile,'Returning players see the first tutorial tile');
assert.match(nodes.get('visionTip').textContent,/TUTORIAL/);
assert.equal(JSON.stringify(JSON.parse(saved['pawsibly-innocent-save-v1'])),progressBeforeTutorialReplay,'Opening tutorial never clears saved progress');
test.choose(1,false);assert.equal(test.getState().coachTile,null,'Room two must be independent');
test.choose(1,false);const failed=test.getState();failed.cat={x:0,y:0};failed.catFrom={...failed.cat};failed.human={x:2,y:0};failed.lives=1;failed.caughtCount=2;failed.exposure=1;nodes.get('wait').onclick();
assert.equal(failed.winning,false,'Failed run must not count as a victory');
assert.equal(failed.done,true,'Third capture must finish the run');
assert.equal(nodes.get('retryResult').hidden,true,'Failure has no duplicate retry button');
assert.equal(nodes.get('nextResult').hidden,false,'Failure has one primary retry button');

// Exhaustive finite daily pool: run the original browser game source through its
// real input handlers, with isolated saves and UTC dates. No position, fish,
// score, detection or guard-state mutation is permitted in these witnesses.
const dailyWitnesses=JSON.parse(fs.readFileSync('scripts/pawsibly-daily-solutions.json','utf8'));
assert.equal(dailyWitnesses.length,24,'The complete daily rotation must contain 24 boards');
assert.equal(new Set(dailyWitnesses.map(x=>x.id)).size,dailyWitnesses.length);
assert.equal(new Set(dailyWitnesses.map(x=>x.room+':'+x.fish.map(p=>p.join(',')).sort().join(';'))).size,dailyWitnesses.length,'All daily boards must be distinct');
for(let room=0;room<8;room++)assert.equal(dailyWitnesses.filter(x=>x.room===room).length,3,'Each room needs three certified daily boards');
const anchor=Date.UTC(2026,10,28),dayMs=86400000;
const iso=offset=>new Date(anchor+offset*dayMs).toISOString().slice(0,10);
const ids=new Set(dailyWitnesses.map(x=>x.id));
// The runtime selector can only address the certified finite pool. Exercise
// whole rotations on either side of the anchor and verify their permutations.
for(let cycle=-24;cycle<=24;cycle++){
 const cycleIds=new Set();
 for(let slot=0;slot<dailyWitnesses.length;slot++){
  const date=iso(cycle*dailyWitnesses.length+slot),layout=test.dailyLayoutFor(date);
  assert.ok(ids.has(layout.id),'Date must select a certified board: '+date);
  const expected=dailyWitnesses.find(x=>x.id===layout.id);
  assert.equal(layout.room,expected.room);
  assert.equal(JSON.stringify(layout.fish),JSON.stringify(expected.fish));
  cycleIds.add(layout.id);
  assert.notEqual(layout.id,test.dailyLayoutFor(iso(cycle*dailyWitnesses.length+slot+1)).id,'Consecutive dates must never repeat the same layout');
 }
 assert.equal(cycleIds.size,dailyWitnesses.length,'Every full rotation must cover every layout exactly once');
}
let certifiedRuns=0;
for(let i=0;i<dailyWitnesses.length;i++){
 const witness=dailyWitnesses[i],date=iso(i);
 assert.equal(test.dailyLayoutFor(date).id,witness.id,'Witness ordering must match actual date selection');
 assert.equal(witness.routes.length,5);
 for(let skin=0;skin<5;skin++){
  const dailyNodes=new Map(),dailyListeners={},dailyIntervals=new Map(),dailySave={};
  let dailyIntervalId=0;
  function dailyElement(id){return{id,style:{setProperty:nop},classList:{add:nop,remove:nop,toggle:nop},hidden:id==="resetConfirm",appendChild:nop,setAttribute:nop,querySelectorAll:()=>[],
   addEventListener(type,callback){dailyListeners[id+':'+type]=callback},getContext:()=>ctx,
   getBoundingClientRect:()=>({left:0,top:0,width:840,height:588})}}
  const dailyDocument={getElementById(id){if(!dailyNodes.has(id))dailyNodes.set(id,dailyElement(id));return dailyNodes.get(id)},createElement:dailyElement,querySelector:()=>null,querySelectorAll:()=>[]};
  const dailyWindow={MorrowwishI18n:{get:()=>'en'},arcadeMetric:nop,addEventListener:nop};
  const fixedTime=Date.parse(date+'T12:00:00Z');
  class FixedDate extends Date{constructor(...args){super(...(args.length?args:[fixedTime]))}static now(){return fixedTime}}
  dailySave['pawsibly-innocent-save-v1']=JSON.stringify({cat:skin,unlocked:7,best:Object.fromEntries(Array.from({length:8},(_,r)=>['room-'+r,{stars:3,score:1000}]))});
  vm.runInNewContext(source,{window:dailyWindow,document:dailyDocument,performance:{now:()=>1000},navigator:{},Date:FixedDate,Math,console,
   URLSearchParams,location:{search:'?daily=1'},localStorage:{getItem:k=>dailySave[k]??null,setItem:(k,v)=>dailySave[k]=v,removeItem:k=>delete dailySave[k]},
   requestAnimationFrame:nop,setInterval:fn=>{dailyIntervals.set(++dailyIntervalId,fn);return dailyIntervalId},clearInterval:id=>dailyIntervals.delete(id),setTimeout:()=>1,clearTimeout:nop},{timeout:2500});
  const dailyTest=dailyWindow.__PAWSIBLY_TEST__,s=dailyTest.getState(),label=date+' '+witness.id+' cat '+skin;
  assert.equal(s.dailyLayoutId,witness.id,label+' actual daily entry');
  assert.equal(s.index,witness.room,label+' actual room');
  assert.equal(JSON.stringify(s.fish.map(p=>[p.x,p.y])),JSON.stringify(witness.fish),label+' actual fish placement');
  assert.equal(s.fish.length,4);
  assert.equal(s.coachTile,null,label+' daily mode must not reveal the solution');
  const occupied=new Set([s.cat,s.human,s.door,...s.vases,...s.boxes,...Object.values(s.extras).filter(Array.isArray).map(([x,y])=>({x,y}))].map(p=>p.x+','+p.y));
  for(const p of s.fish){assert.ok(!occupied.has(p.x+','+p.y)&&!['#','S'].includes(s.grid[p.y][p.x]),label+' fish must occupy legal unblocked tiles');}
  function click(x,y){dailyListeners['board:pointerdown']({pointerType:'mouse',button:0,clientX:(x+.5)*84,clientY:(y+.5)*84})}
  for(const action of witness.routes[skin].split(' ')){
   assert.equal(s.done,false,label+' cannot finish before all inputs');
   const before=s.steps;
   if(action==='W'){dailyNodes.get('wait').onclick()}
   else if(action.startsWith('Y')){
    dailyNodes.get('tool').onclick();
    assert.ok(dailyTest.isAiming(),label+' actual yarn button');
    click(...action.slice(1).split(',').map(Number));
    let n=0;
    while(s.yarnAnimating&&n++<24){for(const [id,fn] of [...dailyIntervals])if(dailyIntervals.has(id))fn()}
    assert.equal(s.yarnAnimating,false,label+' guard investigation must settle');
   }else{
    const [dx,dy]={R:[1,0],L:[-1,0],U:[0,-1],D:[0,1]}[action];
    click(s.cat.x+dx,s.cat.y+dy);
   }
   assert.equal(s.steps,before+1,label+' every real input executes one turn: '+action);
   assert.equal(s.caughtCount,0,label+' no captures at any turn');
  }
  assert.equal(s.winning,true,label+' legitimate escape');
  assert.equal(s.got,4,label+' four actual fish');
  assert.equal(s.resultBonus,true,label+' room-specific bonus completed');
  assert.equal(s.caughtCount,0,label+' no captures');
  assert.equal(s.resultStars,3,label+' three-star rating');
  assert.equal(s.steps,witness.results[skin].steps,label+' verified step count');
  assert.equal(s.spottedCount,witness.results[skin].spotted,label+' verified detection count');
  assert.equal(dailyNodes.get('stars').textContent,'★★★',label+' displayed rating');
  const savedDaily=JSON.parse(dailySave['pawsibly-innocent-save-v1']);
  assert.equal(savedDaily.best['daily-'+date].stars,3,label+' daily rating persisted under correct date');
  certifiedRuns++;
 }
 console.log('DAILY CERTIFIED',date,witness.id,'all five cats earned three stars');
}
assert.equal(certifiedRuns,120);
console.log('DAILY EXHAUSTIVE PASS: '+dailyWitnesses.length+' distinct boards × 5 cat abilities = '+certifiedRuns+' legitimate three-star runs; all date selections are confined to this pool.');

console.log('Pawsibly Innocent: QA PASS (eight real no-hit wins, eight full-fish 3-star perfect routes, strict ratings, capture consequences and lure-risk regression).');
