// VIP Flip Dash gravity core (G["flip-dash-levels"]) original-art pass, run by check-flip-dash-vip-original-art.mjs
// with its sandbox (Proxy canvas, trapped scope and window, coverage of call sites). The levels factory may draw only:
// - the public backdrop, call for call, first and at the same time as the public game (gradient, glow, rails, dashes);
// - public object templates at any position: pink block, gold star, and the runner with its trail in the skin that
//   FDVIP.skin() returned (a skin from FDGRAVITY_SKINS; the default is the public colours), at x=225 (upright y=750)
//   and at the height state.y says;
// - public rail segments box(x,y,w,15,"#79ecff",6) (upright box(x,y,15,h,...)) and rail dashes;
// - the #304 laser pieces (beam/warning box, core, "!", countdown bar) in any rectangle, while a laser is in view;
// - the #304 shield pickup (while a shield is in view) and the held-shield ring at the runner (while shielded);
// - the HUD bar template (track 200x6 "#ffffff26" and its "#ffe38a" fill) and its best-% tick (2x12, the fill colour);
// - the best-run ghost with the public/ghost.js look (body 18 "#d9e6ff" and eye 4 "#192b55" at alpha .33, the 13 px
//   "#b4d1ff" BEST GHOST label at .8) at the place state.ghost says, its label in its slot;
// - text in a reviewed size/colour (LEVELS_TEXT_STYLES), in the run's language, clear of the original labels (status
//   line, BEST GHOST) and of each other.
// Every colour must occur in public/upgrade.js or public/game.js, or be the pinned colour of a #304 piece (V304_COLOURS);
// skin colours must be public. Nothing is drawn under a changed canvas state;
// effects are only burst/winEffect/flash/shake with public colours; every drawing call site in the factory runs.
// A scripted player plays every level (landscape and upright, en and zh): a replay search on the sandboxed engine
// finds flip times that clear the level (or get furthest), using only down(), tick() and state.dead/cleared.
import fs from 'node:fs';

// Reviewed window properties and names for the levels factory, beyond what the public factory and the reviewed
// classic VIP code use. Seeded with the contract names (GRAVITY-SPEC.md, Engine API); grow it after review.
// Boss checkpoint: bh cp cpSave resumeNext hasCheckpoint resumeCheckpoint fromCheckpoint checkpoint canResume (a stored
// clone of the sim state after a boss's halfway gate; a resumed run loses the time star; no drawing). Boss taunts:
// TAUNTS tauntOf tn then (notices through say(), the second chained after CHECKPOINT; no new text style).
// Close call: CLOSE FAR clr cmin (a pure clearance field in step()), clearance (state), closeAt (the 2 s limit on
// the CLOSE! notice and tone, outside step()).
// Reviewed later: tText / timeText (the one rounded level time shown on every surface; text only); TOP NEAR textW
// charCodeAt ch ahead lab Yt (labels stop before the runner, upright pieces culled or shortened at the lane frames' top);
// BOT Ye labels (upright pieces also culled or shortened at the frames' bottom; labels drawn after the pieces); MC MW
// (upright laser core and warning "!" kept inside the drawn part of the beam); GH GHOST_TAPS gBest gOk gSeen ghost
// ghostBest ghostFor ghostNew ghostStore gi gx gy j make profile steps taps (the best-run ghost: the run's tap steps,
// the saved fastest clear in FDVIP.profile().levels.ghost, its own sim GH stepped with the run, its screen place).
// midCp open msg room wide tw font measureText width (a non-boss level stores a checkpoint at half the level from the 3rd death in a row).
// fork railBoost rb (the run used a one-rail boost; the level has one: for the clear card).
// fails assist (after 2 deaths before halfway on one level: shield at the start, pulsing beams dark 15% longer).
// rail (a boost that counts on one rail only: floor "f" or ceiling "c"; its dashes on that rail only).
// locks beats every zoneAt turn RX0 k0 k1 (rule zones: a gravity lock drops taps; an auto-flip beat flips gravity at
// x + k*every*speed; turn is the shared flip physics, RX0 the runner's world x at the start of a step).
export const LEVELS_WINDOW=['mwMiniStats','addEventListener','FDVIP','FD_LEVELS','__flipDashLevels','__fdModeName','__fdStorySeen'];
export const LEVELS_NAMES=`FD_LEVELS unshift qP cH cHon busy cOn wait hw stop doomAt midWay O sp up mid ok b2 stRow st idleEnd mkFrom mkTo quiet lmk lmk0 mark late flipSafeIn crashN guideOn hintOn narW bud fz cut readT lineT tToast qT tBack nt pr crashLab crashT Lf hT tapIn dlg age calm hold holdT h0 dt0 narSeen VMAX_RUN cj Za match replace sh lb z0 lsee lnear lkind lshow stOn lq story nar letter hook sty narOn nz lt tgL q idleW IDLE_T byTap lab steady st FDGRAVITY_SKINS __flipDashLevels __fdStorySeen levelStart skin skins objectsView index id x y vy dir
 cleared stars got total shieldTouched boss speed boost timeLimit length objects plat wall block star laser from w dy
 period y0 y1 on off phase body glow eye trail need starsGot starsTotal time
 ceil tShow __fdModeName
 tText timeText TOP NEAR textW charCodeAt ch ahead lab Yt BOT Ye labels MC MW
 Array BLOCK_H BLOCK_W BOOST_T CEIL DEMO EDGE FLIPK FLOOR GRAV HIT HXe INVULN LHIT MX MY Number PH PXP R RX S
 SHIELD_R STAR_R String T VMAX W X X0 X1 X2 Y Y0 Yb acc all ba bd bl boostT boosts bosses bot0 bot1 break bx
 byX c0 c1 clone demo dist effects ended ev f find flip flipNow fresh fromAbove fromBelow fx gates glowP gp
 ground hg hi hurt hypot idx isArray isFinite join laserPhase lastIdx lastWant levels limit list lo lower lv
 mapX maxW mid nameLine nameOf next num pct pending ph platY plats prep prevY rectGap say sg sim sk slice sort
 stars3 starsOf step sxOf t0 t1 tStr texts toast top0 top1 u view want x0 x1 yc stLine
 bh cp cpSave resumeNext hasCheckpoint resumeCheckpoint fromCheckpoint checkpoint canResume
 TAUNTS tauntOf tn then
 CLOSE FAR clearance closeAt clr cmin GRACE hot lit
 GH GHOST_TAPS gBest gOk gSeen ghost ghostBest ghostFor ghostNew ghostStore gi gx gy j make profile steps taps daily
 fa fieldArt drawImage
 locks beats every zoneAt turn RX0 k0 k1
 rail
 fails assist slow
 fork railBoost rb resetAssist midCp open msg room wide tw font measureText width easy guide guideOn guided helpN helpUntil doomed flipSafe safe shift snaps bgT bgS T S0 D autoK crashN crashX goal ok rescue s0 A J RXn coach RXc rw arcD arcEnd arcJob arcRun arcSeen arcStart arcX1 k2 nx pre q tx
 rewound
 crash crashes wallXs RXd rewind lastStars mark ry crashShow crashY arcT p2 hw hx ownN nowN nowX q2 hl again ownX plan l2 l2st sx sy j q3 hx win teachN teachOK tapWin base gain o1 on slow nowT hadWin RU gOk pOk pace G lvF ok tm T n2 fork forkDone RXf fk teach inW nowOn ya y0 gx gy lvC Set af gold has helped new rule forkTap lane missedForks missed lead teachRep teachWait t0 x0 tw lostG lostT lz RXk RXh left gold preR hitCost pt tOn pen goldGone untap wn cueUp lq timeGone gd fkP airOk air airGone lostA spQ autoR forceIdx API tries tried deathLab AUTO_T restartNow dLine tn tid tgtY tgtT stepSaid stepOff stepHits offSaid step bestP pb newBest bp tx ty u v`;

// Reviewed text styles (size + colour): the #304 / Dash styles already in the classic VIP, plus the teaching line
// "20#e0faff" (GRAVITY-SPEC.md). A new style fails and is printed for review.
// The levels status line, drawn in the public status slot (same place and style as the public status line).
export const STATUS_TEXTS=['TAP TO FLIP GRAVITY','KEEP MOVING','点击翻转重力','继续前进'];
export const LEVELS_TEXT_STYLES=[
 // Story chapter 1 (review 33): the narrator line in the name row, shrunk to fit (11-16 px); bar B (review 34): the boss meter in the top band, upright 15 px.
 '11#f2eaff','12#f2eaff','13#f2eaff','14#f2eaff','15#f2eaff','16#f2eaff','15#ffb6c8',
 // Review 36: sideways a long toast line (a story letter) fits 400 px right of the BEST GHOST tag, shrunk to 11-16 px.
 '11#bff2ff','12#bff2ff','13#bff2ff','14#bff2ff','15#bff2ff','16#bff2ff',
 '20#e0faff','17#f2eaff','18#f2eaff','19#f2eaff','26#ffe38a','26#9ff8ff','26#d8d2f0','20#fff4b8',
 '21#9ff8ff','18#ffd0dc','17#ffb2c4','20#bff2ff','22#bff2ff','19#ffe38a','24#9ff8ff','21#ffb6c8','17#ffe38a','16#ffe38a',
 '17#d8d2f0','16#d8d2f0','17#9ff8ff','16#9ff8ff','20#ffe38a','36#ffffff','30#ffffff','16#cfe9ff','15#ffe38a','17#ffffffcc','22#ffffffa8',
 // Levels HUD (reviewed at merge): boost label, time, boss meter, notices, star count, FINISH.
 '16#e0faff','16#f2eaff','16#ffb6c8','17#bff2ff','17#ffb6c8','18#bff2ff','18#ffb6c8','20#ffce65','22#ffce65','24#e0faff',
 // The guided crash flash "CRASH · REWIND" at the crash spot (flip-dash-5), in the notice pink.
 '24#ffb6c8'];
// Text content: the classic VIP text alphabet plus "/" and the star glyphs ★☆ (stars are text).
// Story lines (director-signed chapter 1): straight quotes, 『』 and the dash ——.
const TEXT=/^[A-Za-z0-9 \u4e00-\u9fff\u3001-\u3003\u300c\u300d\u300e\u300f\u2014"\uff01\uff08\uff09\uff0c\uff1a\uff1f·!?+=\-:.,'()×→「」%\/★☆]+$/;
// The colours of the reviewed #304 pieces (laser, shield, HUD bar, #304 text and bursts), which public does not draw.
// Draw calls and effects may use public colours and these; skins only public colours.
const V304_COLOURS=new Set(['#ff4f74','#fff0f4','#ffe1e8','#ffd0dc','#8fe3ff55','#8fe3ff','#bff2ff','#bff2ffcc','#ffffff26','#ffe38a',
 '#fff4b8','#9ff8ff','#ffb2c4','#d8d2f0','#ffffffcc','#ffffffa8','#cfe9ff']);
const DT=1/60,PUBLIC_SKIN={body:'#70fff0',glow:'#4ce8fd66',eye:'#142c51',trail:'#65d9ff'};
const SOLVE_SIMS=+(process.env.FD_LEVELS_SOLVE_SIMS||500),SOLVE_MS=+(process.env.FD_LEVELS_SOLVE_MS||15000);

// The skins array literal, outside the factories, evaluated in a scope that only offers plain JS built-ins.
function readSkins(src,fail){
 const m=/\bFDGRAVITY_SKINS\s*=\s*\[/.exec(src);if(!m)return null;
 let i=m.index+m[0].length-1,d=0,q=null;
 for(;i<src.length;i++){const ch=src[i];if(q){if(ch==='\\')i++;else if(ch===q)q=null;continue;}
  if(ch==='"'||ch==="'"||ch==='`')q=ch;else if(ch==='[')d++;else if(ch===']'&&--d===0)break;}
 const lit=src.slice(m.index+m[0].length-1,i+1),reads=new Set();
 const scope=new Proxy({},{has:()=>true,get:(o,k)=>{if(k===Symbol.unscopables)return undefined;if(['Object','Array','String','Number','Math','JSON'].includes(k))return globalThis[k];reads.add(String(k));return undefined;}});
 try{const v=new Function('__s','with(__s){return ('+lit+');}')(scope);if(reads.size)fail('FDGRAVITY_SKINS reads '+[...reads].join(' ')+' (it must be plain data)');return v;}
 catch(e){fail('FDGRAVITY_SKINS could not be evaluated as data: '+String(e.message).slice(0,120));return null;}}
const deepFreeze=o=>{if(o&&typeof o==='object'&&!Object.isFrozen(o)){Object.freeze(o);for(const v of Object.values(o))deepFreeze(v);}return o;};

export function runLevelsPass(d){
 const {fail,makeGame,staticDrawSites,T,rel,key,boxOf,near}=d;
 const out={lines:[],unknownStyles:new Set()},T0=Date.now();
 const palette=new Set([...(d.pubUpSrc+'\n'+d.pubGameSrc).matchAll(/#[0-9a-fA-F]{3,8}\b/g)].map(m=>m[0].toLowerCase()));
 const isPub=col=>typeof col==='string'&&/^#[0-9a-fA-F]{3,8}$/.test(col)&&palette.has(col.toLowerCase());
 const isOk=col=>isPub(col)||V304_COLOURS.has(col);
 // The best-run ghost: public/ghost.js must still be this look (its colours are allowed for the ghost pieces only).
 {const gp=fs.readFileSync('public/ghost.js','utf8');
  for(const k of ['c.globalAlpha=.33;','circ(171,y,18,"#d9e6ff");circ(176,y-5,4,"#192b55");c.globalAlpha=.8;',',13,"#b4d1ff");'])
   if(!gp.includes(k))fail('public/ghost.js no longer has the ghost look the levels ghost reuses: '+k);}
 // Where the ghost is on the canvas (state.ghost in world x and landscape y, mapped like the runner), or null.
 const ghostAt=(s,P)=>{const g=s.ghost;if(!g||typeof g.x!=='number'||typeof g.y!=='number'||typeof s.x!=='number')return null;
  const sx=g.x-s.x+(P?210:225);return P?[145+(g.y-126)*250/284,960-sx]:[sx,g.y];};
 // A ghost piece: body or eye at the ghost (alpha .33), or its label (alpha .8) in the run language, in its slot
 // (upright the ghost.js slot 270,105; sideways under the status line, 480,60, as the levels HUD holds 170,37).
 function ghostPiece(c,P,lang,gp){if(!gp)return null;const [x,y]=c.args,A=c.alpha;
  if(c.fn==='circ'&&Math.abs(A-.33)<1e-9){if(c.args[2]===18&&c.args[3]==='#d9e6ff'&&near(x,[gp[0]])&&near(y,[gp[1]]))return 'body';
   if(c.args[2]===4&&c.args[3]==='#192b55'&&near(x,[gp[0]+5])&&near(y,[gp[1]-5]))return 'eye';}
  if(c.fn==='txt'&&Math.abs(A-.8)<1e-9&&c.args[3]===13&&c.args[4]==='#b4d1ff'&&c.args[2]===(lang==='zh'?'最佳纪录残影':'BEST GHOST')&&(P?x===270&&y===105:x===480&&y===60))return 'label';
  return null;}
 if(/\b(fxDraw|fxTick)\s*\(/.test(d.levelsSrc))fail('VIP Flip Dash levels factory calls fxDraw/fxTick itself (effects go through burst/winEffect/flash/shake)');

 // Skins: plain data outside the factories; every colour public; one skin is exactly the public runner.
 let skins=readSkins(d.outsideSrc,fail);
 if(!skins)fail('FDGRAVITY_SKINS (the runner skins) is not defined outside the factories in '+d.file);
 if(!Array.isArray(skins)||!skins.length)skins=[{id:'default',name:{en:'Default',cn:'默认'},...PUBLIC_SKIN,need:0}];
 const ids=new Set();
 for(const s of skins){const tag='skin '+JSON.stringify(s&&s.id);
  if(!s||typeof s.id!=='string'||ids.has(s.id))fail('FDGRAVITY_SKINS: '+tag+' needs a unique string id');ids.add(s&&s.id);
  if(!s?.name||typeof s.name.en!=='string'||typeof s.name.cn!=='string'||!s.name.en||!s.name.cn)fail('FDGRAVITY_SKINS: '+tag+' needs name {en,cn}');
  if(typeof s?.need!=='number'||!(s.need>=0))fail('FDGRAVITY_SKINS: '+tag+' needs a star count need >= 0');
  for(const k of ['body','glow','eye','trail',...(s&&'glowP' in s?['glowP']:[])])if(!isPub(s?.[k]))fail('FDGRAVITY_SKINS: '+tag+' '+k+' colour '+JSON.stringify(s?.[k])+' does not occur in public/upgrade.js or public/game.js');}
 const def=skins.find(s=>s&&Object.keys(PUBLIC_SKIN).every(k=>s[k]===PUBLIC_SKIN[k]));
 if(!def)fail('FDGRAVITY_SKINS has no skin with exactly the public runner colours '+JSON.stringify(PUBLIC_SKIN));

 // Level data, loaded in a sandbox (frozen, so a level is the same on every retry).
 let levels=[];
 try{const w={FDVIP:{L:(en)=>en}};new Function('window','document','globalThis','self',fs.readFileSync(d.levelsFile,'utf8'))(w);levels=Array.isArray(w.FD_LEVELS)?deepFreeze(w.FD_LEVELS):[];}
 catch(e){fail('levels data '+d.levelsFile+' could not be loaded in a sandbox: '+String(e.message).slice(0,120));}

 // Public templates, from a short public run (the same glow leaders and group lengths as the classic pass).
 const lead=(P,c,glows)=>{if(c.fn!=='glow')return null;const [,,r,col]=c.args,t=T[P];
  if(r===t.block[1]&&col===t.block[2])return 'block';if(r===t.star[1]&&col===t.star[2])return 'star';
  if(glows&&r===t.player[1]&&glows.includes(col))return 'runner';if(!glows&&r===t.player[1]&&col===t.player[2])return 'runner';return null;};
 const len=(P,k)=>T[P][k==='runner'?'player':k][3];
 const tpl={};
 for(const P of [false,true]){const g=makeGame('public/upgrade.js',P,'en',false,true);tpl[P]={};
  for(let i=1;i<=1500&&Object.keys(tpl[P]).length<3;i++){g.game.tick(DT);if(i%47===0)g.game.down();if(i%9)continue;const log=g.frame();
   for(let j=0;j<log.length;j++){const k=lead(P,log[j],null);if(!k)continue;const grp=log.slice(j,j+len(P,k));
    tpl[P][k]=tpl[P][k]||grp.map(c=>rel(c,grp[0].args[0],grp[0].args[1]));j+=len(P,k)-1;}}
  for(const k of ['block','star','runner'])if(!tpl[P][k])throw Error('levels pass: no public '+k+' template found (checker bug)');}
 const runnerSig=(P,skin,glowCol)=>{const map={'#70fff0':skin.body,'#142c51':skin.eye,'#65d9ff':skin.trail,[T[P].player[2]]:glowCol};
  return tpl[P].runner.map(s=>{const [fn,a,...r]=JSON.parse(s);return JSON.stringify([fn,a.map(x=>typeof x==='string'&&map[x]?map[x]:x),...r]);}).join('|');};

 // The sandboxed engine: FD_LEVELS and FDVIP in window, FDGRAVITY_SKINS in scope, a seeded Math.random.
 const cur={skin:def||skins[0],level:0},emits=[],hit=new Set(),S=g=>{try{return g.win.__flipDashLevels?.state||{};}catch(e){return {};}};
 // One saved profile for all four engines, so a clear saves the level's best-run ghost and later plays show it.
 const prof={levels:{best:{},skin:'',view:'levels'}};
 // The upright LEVELS field image (A8, src/vip-games/flip-dash/assets/vip/gravity-field-portrait.png): a stand-in object
 // here; check() allows exactly one c.drawImage of it at 0,0,540,960, upright, right after the public gradient and glow.
 const FIELD_ART={asset:'gravity-field-portrait.png'};
 const mk=(P,lang)=>{const M=Object.create(Math);let x=7;M.random=()=>((x=(x*1664525+1013904223)>>>0)/4294967296);
  const fdvip={levelStart:()=>cur.level,skin:()=>cur.skin,emit:(n,data)=>emits.push([n,data]),L:(en,cn)=>lang==='zh'?cn:en,mods:()=>({}),
   profile:()=>(prof.levels.skin=cur.skin.id,prof),save:()=>{},fieldArt:()=>FIELD_ART};
  const g=makeGame(d.file,P,lang,false,true,{name:'flip-dash-levels',src:d.levelsSrc,cover:hit,windowOk:LEVELS_WINDOW,envKey:'levels',
   win:{FD_LEVELS:levels,FDVIP:fdvip,__fdStorySeen:true},ctx:{FDGRAVITY_SKINS:skins,Math:M},level:1,finishStops:true});
  g.reseed=()=>{x=7;};return g;};
 const G0={false:{en:mk(false,'en'),zh:mk(false,'zh')},true:{en:mk(true,'en'),zh:mk(true,'zh')}};
 let count=levels.length;
 if(!count){const g=G0.false.en,seen=[];for(let l=1;l<=15;l++){initL(g,l);const id=S(g).id;if(id==null||seen.includes(id))break;seen.push(id);}
  count=seen.length;out.lines.push('FD_LEVELS is empty: played the engine\'s built-in levels ('+count+': '+seen.join(' ')+').');
  if(!count){fail('levels factory: FD_LEVELS is empty and init(1) reports no level (state.id)');count=1;}}
 const maxTicks=l=>{const lv=levels[l-1];return Math.ceil(((lv&&lv.length/lv.speed)||60)*1.3*60)+180;};

 // One play of level l with the given flip ticks; onTick runs after every tick. Ends on finish(), dead or cleared.
 // Level l is started the way the page starts it: FDVIP.levelStart() = l-1, then init(1) (init(l>1) is NEXT LEVEL).
 function initL(g,l){cur.level=l-1;g.game.init(1);const want=levels[l-1]&&levels[l-1].id,got=S(g).id;
  if(want&&got!==want)fail('levels pass started level '+l+' but the engine reports '+JSON.stringify(got)+' (want '+want+')');}
 // Each scripted try starts unassisted (resetAssist): the search's many deaths are not a player's deaths in a row.
 function play(g,l,flips,onTick){g.ctx.running=true;g.reseed();g.fx.length=0;g.win.__flipDashLevels?.resetAssist?.();initL(g,l);let fi=0;const n=maxTicks(l);
  for(let i=0;i<n;i++){while(fi<flips.length&&flips[fi]===i){g.game.down();fi++;}g.game.tick(DT);if(onTick)onTick(i);
   const s=S(g),fin=g.fx.find(e=>e[0]==='finish');if(s.cleared||fin&&fin[1]===true)return {end:'cleared',tick:i};if(s.dead||fin)return {end:'dead',tick:i};}
  return {end:'timeout',tick:n};}
 // Replay search (greedy depth-first): from a try that dies at tick d, try changes near d one at a time (add a flip
 // shortly before d, add a quick double flip, move or drop a recent flip) and dive into the first that gets further;
 // backtrack when a try has no such change left. Bounded by FD_LEVELS_SOLVE_SIMS tries and FD_LEVELS_SOLVE_MS.
 function* changes(n){const d=n.r.tick,pre=n.flips.filter(x=>x<d),last=pre.length?pre[pre.length-1]:-99;
  for(const k of [20,30,12,40,6,52,64,3,78,92,110])if(d-k>last+2&&d-k>=0)yield [...pre,d-k];
  for(const f of pre.slice(-3).reverse()){for(const s of [-6,6,-12,12,-20,20])yield pre.map(x=>x===f?x+s:x);yield pre.filter(x=>x!==f);}
  for(const k of [30,44,60,80])for(const j of [10,16,24])if(d-k>last+2&&d-k+j<d)yield [...pre,d-k,d-k+j];}
 function solve(g,l){const seen=new Set(['']),t0=Date.now();let sims=1,best={flips:[],r:play(g,l,[])};const stack=[{...best,it:changes(best)}];
  while(stack.length&&best.r.end!=='cleared'&&sims<SOLVE_SIMS&&Date.now()-t0<SOLVE_MS){const top=stack[stack.length-1],nx=top.it.next();
   if(nx.done){stack.pop();continue;}
   const fl=[...new Set(nx.value)].filter(x=>x>=0).sort((a,b)=>a-b),k=fl.join(',');if(seen.has(k))continue;seen.add(k);sims++;
   const node={flips:fl,r:play(g,l,fl)};if(node.r.end==='cleared'||node.r.tick>best.r.tick)best=node;
   if(node.r.end!=='cleared'&&node.r.tick>top.r.tick)stack.push({...node,it:changes(node)});}
  return {...best,sims,ms:Date.now()-t0};}

 // One frame: backdrop first, then only allowed pieces.
 // The original labels a levels text or bar may not overlap: the status line, and upright the BEST GHOST label.
 // Sideways the BEST GHOST slot (170,37) is free in LEVELS: ghost.js wraps the draw() of the classic mode object only
 // (the mode at its load), and FDVIP.ghostOff() is true in LEVELS, so the ghost and its label never show on a level
 // run. The sideways levels HUD uses that top-left slot, because the bottom row (y~496-512) was below the fold on a
 // 1280x860 desktop (Q1 fix list item 4). Upright the levels HUD does not use the slot, so it stays reserved.
 const RESERVED=P=>[{...boxOf({fn:'txt',args:P?[270,46,'TAP TO SWITCH LANES',19]:[480,36,'TAP TO FLIP GRAVITY',20]}),what:'status line'},
  ...(P?[{...boxOf({fn:'txt',args:[270,105,'最佳纪录残影',13]}),what:'BEST GHOST'}]:[])];
 const sum={frames:0,groups:{},pieces:new Set(),fx:{},runnerSkins:new Set(),styles:new Set()};
 const COLOR_ARG={glow:[3],box:[4,6],circ:[3],txt:[4],line:[4]};
 function check(g,pub,P,lang,where){
  const vraw=g.frame(),plog=pub.frame(),s=S(g);sum.frames++;
  // The A8 field image: one reviewed call, upright only, right after the public glow, full board, plain canvas state.
  const fi=[];vraw.forEach((c,i)=>{if(c.fn==='c.drawImage')fi.push(i);});
  for(const i of fi){const c=vraw[i],a=c.args;
   if(!P||fi.length>1||a[0]!==FIELD_ART||a.length!==5||a[1]!==0||a[2]!==0||a[3]!==540||a[4]!==960||c.alpha!==1||c.state||!vraw[i-1]||vraw[i-1].fn!=='glow')
    fail(where+' levels factory draws an image other than the reviewed upright A8 field at 0,0,540,960 after the glow: '+JSON.stringify([a.length,a.slice(1),c.alpha,c.state,vraw[i-1]&&vraw[i-1].fn]));
   else sum.pieces.add('A8 upright field image');}
  const vlog=fi.length?vraw.filter(c=>c.fn!=='c.drawImage'):vraw;
  let first=plog.findIndex(c=>lead(P,c,null));if(first<0)first=plog.length;let end=-1;for(let i=0;i<first;i++)if(plog[i].fn==='line')end=i;
  const bd=plog.slice(0,end+1);
  for(let i=0;i<bd.length;i++)if(i>=vlog.length||key(vlog[i])!==key(bd[i])){fail(where+' levels backdrop call #'+i+' is not the public backdrop at the same time: '+(vlog[i]?key(vlog[i]):'(none)')+'  public '+key(bd[i]));return;}
  // Laser and shield pieces drawn on the canvas need such an object in state.objectsView (when the engine offers it).
  const objs=Array.isArray(s.objectsView)?s.objectsView:null,SW=P?540:960,SH=P?960:540;
  const inView=(t,c)=>!objs||objs.some(o=>o&&o.t===t)||c.args[0]>SW+100||c.args[1]>SH+100||c.args[0]+(c.fn==='box'?c.args[2]:0)<-100||c.args[1]+(c.fn==='box'?c.args[3]:0)<-100;
  const glows=[cur.skin.glow,...(P&&cur.skin===def?[T[true].player[2]]:[]),...(P&&isPub(cur.skin.glowP)?[cur.skin.glowP]:[])],groups=[],inGroup=new Set();
  for(let i=bd.length;i<vlog.length;i++){const k=lead(P,vlog[i],glows);if(!k)continue;const grp=vlog.slice(i,i+len(P,k)),a=[grp[0].args[0],grp[0].args[1]];
   const sig=grp.map(c=>rel(c,a[0],a[1])).join('|'),want=k==='runner'?runnerSig(P,cur.skin,grp[0].args[3]):tpl[P][k].join('|');
   if(sig!==want)fail(where+' levels '+k+' differs from the public template'+(k==='runner'?' in skin '+cur.skin.id:'')+': '+sig.replaceAll('|',' ')+'  vs '+want.replaceAll('|',' '));
   groups.push({kind:k,anchor:a});for(let j=i;j<i+grp.length;j++)inGroup.add(j);i+=grp.length-1;sum.groups[k]=(sum.groups[k]||0)+1;
   if(k==='runner')sum.runnerSkins.add(cur.skin.id);}
  const runners=groups.filter(x=>x.kind==='runner'),rn=runners[0]&&runners[0].anchor;
  if(runners.length>1||g.ctx.running&&!runners.length)fail(where+' levels factory draws '+runners.length+' runners while '+(g.ctx.running?'running':'not running'));
  if(rn){if(P?rn[1]!==750:rn[0]!==225)fail(where+' levels runner drawn at '+(P?'y=':'x=')+(P?rn[1]:rn[0])+', public at '+(P?750:225));
   if(typeof s.y==='number'){const want=P?145+(s.y-126)*250/284:s.y;if(Math.abs((P?rn[0]:rn[1])-want)>1e-3)fail(where+' levels runner drawn at '+rn+' while state.y is '+s.y);}}
  const pick=[],tracks=[],added=[],gp=ghostAt(s,P),gseen={};
  vlog.forEach((c,i)=>{if(i<bd.length||inGroup.has(i))return;
   if(c.state)fail(where+' levels factory draws under a changed canvas state ('+c.state+'): '+c.fn);
   const gk=ghostPiece(c,P,lang,gp);
   if(!gk)for(const j of COLOR_ARG[c.fn]||[])if(c.args[j]!==undefined&&!isOk(c.args[j]))fail(where+' levels factory uses a colour neither in the public art nor a #304 piece colour: '+c.fn+' '+JSON.stringify(c.args[j]));
   if(c.fn.startsWith('c.'))for(const a of c.args)if(typeof a==='string'&&/^(fill|stroke)=/.test(a)){const v=a.slice(a.indexOf('=')+1),cols=v.match(/#[0-9a-fA-F]{3,8}\b/g)||[];
    if(!(isOk(v)||/^(lg|rg)\(/.test(v)&&cols.length&&cols.every(isPub)))fail(where+' levels factory uses a colour neither in the public art nor a #304 piece colour: '+c.fn+' '+a);}
   const [x,y,w,h,col,r]=c.args,A=c.alpha,b=c.fn==='box'&&c.args.length===6;
   const K=[
    ['save/restore/path',()=>['c.save','c.restore','c.beginPath'].includes(c.fn)],
    ['rail segment',()=>b&&col==='#79ecff'&&r===6&&(P?w===15:h===15)&&A===1],
    ['rail dash',()=>c.fn==='line'&&A===1&&(c.args[4]==='#85e9ff35'&&c.args[5]===4&&(P?x===w&&Math.abs(Math.abs(h-y)-40)<1e-6:y===h&&Math.abs(w-x-40)<1e-6)
     ||P&&c.args[4]==='#ffffff1b'&&c.args[5]===2&&y===h&&Math.abs(w-x-84)<1e-6)],
    ['laser beam / warning',()=>b&&col==='#ff4f74'&&r===20&&(Math.abs(A-.88)<1e-9||A>=.22-1e-9&&A<=.42+1e-9)&&inView('laser',c)],
    ['laser core',()=>b&&col==='#fff0f4'&&(r===8||r===9)&&Math.abs(A-.88)<1e-9&&inView('laser',c)],
    ['laser "!"',()=>c.fn==='txt'&&c.args[2]==='!'&&c.args[4]==='#ffe1e8'&&(c.args[3]===34||c.args[3]===36)&&A===1&&inView('laser',c)],
    ['laser countdown bar',()=>b&&col==='#ffd0dc'&&h===6&&r===3&&w>=0&&w<=80&&A===1&&inView('laser',c)],
    ['shield pickup',()=>{if(c.fn==='glow'&&c.args[2]===40&&c.args[3]==='#8fe3ff55'&&A===1&&inView('shield',c)){pick.push(x+','+y);return true;}
     return pick.includes(x+','+y)&&(c.fn==='c.arc'&&c.args[2]===17||c.fn==='circ'&&c.args[2]===9&&c.args[3]==='#8fe3ff');}],
    ['held-shield ring',()=>c.fn==='c.arc'&&c.args[2]===31&&rn&&near(x,[rn[0]])&&near(y,[rn[1]])&&!!(s.shield||s.invuln)],
    ['ring strokes',()=>c.fn==='c.stroke'&&A===1&&['stroke=#bff2ff,lw=4','stroke=#bff2ffcc,lw=3'].includes(c.args.join(','))],
    ['best-run ghost (public ghost.js)',()=>{if(!gk)return false;gseen[gk]=(gseen[gk]||0)+1;if(gk==='label'&&!P)added.push({...boxOf(c),what:'BEST GHOST label'});return true;}],
    ['HUD bar',()=>{if(!(b&&h===6&&r===3&&A===1))return false;if(col==='#ffffff26'&&w===200){tracks.push(x+','+y);added.push({...boxOf(c),what:'HUD bar'});return true;}
     return col==='#ffe38a'&&w>=0&&w<=200&&tracks.includes(x+','+y);}],
    // The best-% tick (director 22:31Z, REFERENCES 6): a 2x12 notch in the fill colour, 3 px above a drawn track, inside it.
    ['HUD best tick',()=>b&&w===2&&h===12&&r===1&&A===1&&col==='#ffe38a'&&tracks.some(t=>{const [tx,ty]=t.split(',').map(Number);return y===ty-3&&x>tx&&x<tx+198;})],
    ['text',()=>{if(c.fn!=='txt'||typeof c.args[2]!=='string'||!TEXT.test(c.args[2])||c.args[2]==='!'||!(A>0&&A<=1))return false;
     const st=c.args[3]+c.args[4];if(!LEVELS_TEXT_STYLES.includes(st)){out.unknownStyles.add(st);fail(where+' levels text style '+st+' is not reviewed (LEVELS_TEXT_STYLES): '+JSON.stringify(c.args[2]));return true;}
     if(lang==='zh'?/[A-Za-z]{3,}/.test(c.args[2]):/[\u3000-\u9fff\uff00-\uffef]/.test(c.args[2]))fail(where+' levels text is not in the run language ('+lang+'): '+JSON.stringify(c.args[2]));
     // The status line itself, in the public status slot and style, with a reviewed text: it is the slot, not an overlap.
     const slot=P?c.args[0]===270&&c.args[1]===46&&st==='19#f2eaff':c.args[0]===480&&c.args[1]===36&&st==='20#e0faff';
     if(slot&&!STATUS_TEXTS.includes(c.args[2]))fail(where+' levels status line text is not reviewed (STATUS_TEXTS): '+JSON.stringify(c.args[2]));
     sum.styles.add(st);if(!slot)added.push(boxOf(c));return true;}]];
   const k=K.find(([,f])=>f());
   if(!k)fail(where+' levels factory draws something that is neither a public template nor an allowed piece: '+JSON.stringify([c.fn,c.args.map(a=>typeof a==='number'?+a.toFixed(1):a),c.alpha]).replace(/-?\d+\.\d+/g,'#'));
   else sum.pieces.add(k[0]);});
  if(Object.values(gseen).some(n=>n>1)||(gseen.eye||gseen.label)&&!gseen.body||gseen.body&&!(gseen.eye&&gseen.label))fail(where+' levels best-run ghost is not one body + eye + label: '+JSON.stringify(gseen));
  if(gseen.body)sum.ghostFrames=(sum.ghostFrames||0)+1;
  for(const at of pick){const [x,y]=at.split(',').map(Number),n=vlog.filter(c=>c.args[0]===x&&c.args[1]===y&&(c.fn==='c.arc'&&c.args[2]===17||c.fn==='circ'&&c.args[2]===9)).length;
   if(n!==2)fail(where+' levels factory draws a shield-pickup glow without its ring and dot at '+at);}
  const res=RESERVED(P);
  for(let i=0;i<added.length;i++){const a=added[i];
   for(const o of [...res,...added.slice(i+1)])if(a.x0<o.x1&&o.x0<a.x1&&a.y0<o.y1&&o.y0<a.y1){fail(where+' levels '+a.what+' overlaps '+(res.includes(o)?'the original label '+o.what:'the levels '+o.what));break;}}}
 function effects(g,tag){const cnt={};
  for(const e of g.fx){const k=e[0];cnt[k]=(cnt[k]||0)+1;
   if(k==='burst'){if(!isOk(e[3])||!(Number.isInteger(e[4])&&e[4]>=1&&e[4]<=30))fail(tag+' levels burst with a colour or count outside the public effects: '+JSON.stringify(e));}
   else if(k==='flash'){if(!(typeof e[1]==='number'&&e[1]>=0&&e[1]<=1))fail(tag+' levels flash '+e[1]+' outside 0..1');}
   else if(k==='shake'){if(!(typeof e[1]==='number'&&e[1]>=0&&e[1]<=12))fail(tag+' levels shake '+e[1]+' outside 0..12');}
   else if(k!=='winEffect'&&k!=='finish')fail(tag+' levels effect '+JSON.stringify(e)+' is not burst/winEffect/flash/shake');}
  for(const [k,n] of Object.entries(cnt))sum.fx[k]=(sum.fx[k]||0)+n;}
 // Each play of a level uses the next skin, so every skin is drawn on every level (FDVIP.skin() returns it).
 let plays=0;
 function record(P,lang,l,flips,every,tag,reduce=false){cur.skin=skins[(l-1+plays++)%skins.length];const g=G0[P][lang],pub=makeGame('public/upgrade.js',P,lang,reduce,true);g.ctx.reduce=reduce;
  const r=play(g,l,flips,i=>{pub.game.tick(DT);if(i%every===0)check(g,pub,P,lang,tag+' t='+((i+1)*DT).toFixed(2));});
  g.ctx.running=false;check(g,pub,P,lang,tag+' after the end');check(g,pub,P,lang,tag+' after the end');effects(g,tag);g.ctx.reduce=false;return r;}

 const report=[];
 for(const P of [false,true]){const O=P?'upright':'landscape';
  // The start screen draws the board before the run (running false, no tick).
  for(const lang of ['en','zh']){const g=G0[P][lang],pub=makeGame('public/upgrade.js',P,lang,false,true);cur.skin=def||skins[0];g.ctx.running=false;g.game.init(1);check(g,pub,P,lang,'levels '+O+'/'+lang+' start screen');}
  // Human pace: the plays below skip the story line before a level's first try (__fdStorySeen); here it is drawn on
  // L01 and the last level with a story line, en+zh: at run time 0 (both backdrops at 0), with its continue cue after 0.6 s (the run
  // still, so the backdrop still matches public at 0), and in the 0.6 s calm after the closing tap.
  for(const lang of ['en','zh'])for(const l of [...new Set([1,Math.max(1,levels.reduce((m,lv,i)=>lv&&lv.story&&lv.story.nar?i+1:m,1))])]){const g=G0[P][lang],pub=makeGame('public/upgrade.js',P,lang,false,true),w='levels '+O+'/'+lang+' L'+l+' story line';
   cur.skin=def||skins[0];g.win.__fdStorySeen=false;g.ctx.running=true;g.reseed();initL(g,l);check(g,pub,P,lang,w+' t=0');
   for(let i=0;i<36;i++)g.game.tick(DT);check(g,pub,P,lang,w+' with its cue');g.game.down();for(let i=0;i<30;i++)g.game.tick(DT);check(g,pub,P,lang,w+' calm');
   g.win.__fdStorySeen=true;g.ctx.running=false;}
  for(let l=1;l<=count;l++){plays=0;const id=(initL(G0[P].en,l),S(G0[P].en).id)||'#'+l,sol=solve(G0[P].en,l);
   report.push(O+' '+id+': '+(sol.r.end==='cleared'?'cleared':'not cleared ('+sol.r.end+' at '+(sol.r.tick*DT).toFixed(1)+' s)')+', '+sol.flips.length+' flips, '+sol.sims+' tries');
   const tag=lang=>'levels '+O+'/'+lang+' '+id;
   // Frames sampled every 4th tick (en), 8th (zh), 12th (reduced motion) and 4th (no input: until the first hit).
   record(P,'en',l,sol.flips,4,tag('en'));record(P,'zh',l,sol.flips,8,tag('zh'));
   record(P,'en',l,sol.flips,12,tag('en')+'/reduced-motion',true);record(P,'en',l,[],4,tag('en')+'/no-input');}}

 // Coverage: every drawing call written anywhere in the levels factory ran in some frame.
 const sites=staticDrawSites(d.file,d.levelsSrc,true),missed=sites.filter(x=>!hit.has(x.key)&&!hit.has(x.alt));
 if(!sites.length||missed.length===sites.length)fail('levels draw coverage could not map any drawing call site (checker bug)');
 else for(const x of missed)fail('VIP levels factory has a drawing call that no sandbox frame ever ran: '+x.name+' at levels factory line '+x.line+' (a piece gated on an unreached state is not checked)');
 for(const k of ['block','star','runner'])if(!sum.groups[k])fail('levels pass never saw a '+k+' drawn');
 for(const s of skins)if(s&&!sum.runnerSkins.has(s.id))fail('levels pass never saw the runner drawn in skin '+s.id+' (FDVIP.skin() returned it)');
 if(levels.length&&levels.some(v=>(v.objects||[]).some(o=>o.t==='laser'))&&!sum.pieces.has('laser beam / warning'))fail('levels pass never saw a laser drawn although FD_LEVELS has lasers');
 if(!sum.ghostFrames)fail('levels pass never saw the best-run ghost drawn (a cleared level saves it; the next play of that level shows it)');
 if(levels.length&&levels.some(v=>(v.objects||[]).some(o=>o.t==='shield'))&&!sum.pieces.has('shield pickup'))fail('levels pass never saw a shield pickup drawn although FD_LEVELS has shields');
 out.lines.push('Levels pass ('+count+' level'+(count===1?'':'s')+', landscape+upright, en+zh, solved/reduced-motion/no-input plays): '+sum.frames+' frames checked; backdrop call-for-call public at the same time.');
 out.lines.push('  Scripted player: '+report.join('; ')+'.');
 out.lines.push('  Templates drawn: '+Object.entries(sum.groups).map(([k,v])=>k+'='+v).join(', ')+'; runner skins drawn: '+[...sum.runnerSkins].join(' ')+' (of '+skins.length+', all colours public).');
 out.lines.push('  Other pieces: '+[...sum.pieces].join(', ')+'; text styles: '+[...sum.styles].join(' ')+'; effects: '+Object.entries(sum.fx).map(([k,v])=>k+' '+v).join(', ')+'; best-run ghost in '+(sum.ghostFrames||0)+' frames.');
 out.lines.push('  Levels draw coverage: '+(missed.length?missed.length+' of '+sites.length+' drawing call sites in the levels factory never ran':'all '+sites.length+' drawing call sites in the levels factory ran')+' ('+hit.size+' distinct sites hit); '+((Date.now()-T0)/1000).toFixed(1)+' s.');
 return out;}
