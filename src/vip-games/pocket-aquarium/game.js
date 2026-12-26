/* Pocket Aquarium (VIP): a twelve-day keeper's journey, Open Tank and Daily Tide.
   All drawing is the public trial's own paintFish()/draw(), copied unchanged; only play, layout and behaviour differ. */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const tank=$('tank'),canvas=$('sea');
let ctx=canvas.getContext('2d');
const ctxSwap=c=>{ctx=c;};
const q=new URLSearchParams(location.search);
const DEBUG=q.get('pa_debug')==='1',SPEED=DEBUG?Math.min(8,Math.max(1,Number(q.get('pa_speed'))||1)):1;
const SAVE='mw:pocket-aquarium:journey-v1',BEST='mw:pocket-aquarium:best-v2';

// ---------- data ----------
const palette=['#ffaf76','#91ddae','#ff9dbd'];
const KINDS=['orange','green','pink'];
// Each colour of fish eats the food of its colour and has its own pace.
const TYPES=[
 {speed:46,content:[3.5,6.5],peck:6,starve:5,sense:130,pts:10},
 {speed:32,content:[5,8.5],peck:6.5,starve:5.5,sense:130,pts:10},
 {speed:62,content:[2.6,4.6],peck:4.5,starve:3.8,sense:140,pts:12}
];
const DAYS=[
 {calm:1.3,place:0,fish:[0,0,1,1],goal:10,time:60,third:'nosulk'},
 {calm:1.75,place:0,fish:[0,1,2,0,2],goal:12,time:60,third:'quick6'},
 {calm:1.85,place:0,fish:[0,0,1,2,2,1],goal:14,time:60,third:'combo5'},
 {calm:1.4,place:1,fish:[0,1,2,1,0],goal:14,time:60,current:28,third:'water90'},
 {calm:1.55,place:1,fish:[0,1,2,2,1,0],goal:16,time:65,current:34,third:'nosulk'},
 {calm:1.9,place:1,fish:[0,2,2,1,0,1,2],goal:18,time:65,current:46,third:'combo5'},
 {calm:1.35,place:2,fish:[0,1,2,0,1,2],goal:15,time:60,shy:true,third:'quick6'},
 {calm:1.45,place:2,fish:[0,1,2,2,0,1],goal:17,time:65,shy:true,third:'nowaste'},
 {calm:1.45,place:2,fish:[0,1,2,0,1,2,2],goal:20,time:70,shy:true,current:22,third:'combo5'},
 {calm:1.3,place:3,fish:[0,1,2,0,1],goal:15,time:60,waves:true,third:'nosulk'},
 {calm:1.55,place:3,fish:[0,1,2,1,2,0],goal:18,time:65,waves:true,current:26,third:'water90'},
 {calm:1.9,place:3,fish:[0,0,1,1,2,2,0,1,2],goal:24,time:75,waves:true,current:22,third:'combo5',festival:true}
];
const NEW_IN=[0,0,1];
const placeRules=p=>({current:p===1?32:0,shy:p===2,waves:p===3});
// Picture slots for jxianhua's commissioned art (PROMPTS.md). Agents draw no pictures: an empty slot shows nothing.
// Set a key to its file to fill it, e.g. calm:'/pocket-aquarium/art/ending-calm.webp'.
const ENDING_ART={menu:'',calm:'',friends:'',clear:'',festival:'',rest:''};
// Food tokens (shrimp, algae, plankton): when set, shown on the food buttons and beside each hunger bubble in place of the number.
const FOOD_ART=['','',''];
const foodImg=FOOD_ART.map(src=>{if(!src)return null;const i=new Image();i.src=src;return i;});
function endingPicture(kind){return ENDING_ART[kind]?h('div',{class:'fish-icon','aria-hidden':'true'},h('img',{class:'end-art',src:ENDING_ART[kind],alt:'',width:192,height:108})):null;}
// Colour-blind cue: the food's own key number (as on its food button) is written beside each hunger bubble.
// Labels of fish that swim over each other never stack: the same number is written once, a different one moves a line up (down near the top of the tank).
function drawKeys(){if(typeof document!=='undefined'&&document.body.classList.contains('grow-ui'))return;/* E f38b1837 #3: no key numbers in Grow & Show */ctx.save();ctx.font='900 16px ui-rounded,system-ui,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineJoin='round';
 const placed=[];
 for(const f of fish){if(f.wait>0)continue;const side=f.x>W-52?-1:1,x=f.x+side*28,key=f.type;let by=f.y-f.size-18,same=false;const step=by>80?-20:20;
  for(let n=0;n<4;n++){const hit=placed.find(p=>Math.abs(p.x-x)<18&&Math.abs(p.y-by)<18);if(!hit)break;if(hit.key===key){same=true;break;}by+=step;}
  if(same)continue;placed.push({x,y:by,key});
  const img=foodImg[f.type];if(img&&img.complete&&img.naturalWidth){ctx.drawImage(img,x-11,by-11,22,22);continue;}
  ctx.lineWidth=4;ctx.strokeStyle='#073b45';ctx.strokeText(String(f.type+1),x,by);ctx.fillStyle='#fff';ctx.fillText(String(f.type+1),x,by);}
 ctx.restore();}
// Reduced motion: the original art is drawn exactly as is, frozen on one frame (light rays, seagrass, tails, bubbles).
const motionQuery=matchMedia('(prefers-reduced-motion: reduce)');let still=motionQuery.matches;motionQuery.addEventListener?.('change',e=>{still=e.matches;});
function stillBubbles(){if(bubbles.length<12)for(let i=0;i<24;i++)bubbles.push({x:rand(15,W-15),y:rand(10,H-36),r:rand(1,4),v:rand(9,26)});}

const T={
en:{title:'Pocket Aquarium',home:'MORROW WISH',goal:'GOAL',score:'SCORE',scoreWord:'Score',time:'TIME',hearts:'HEARTS',water:'WATER',best:'Best',food:'Food {n}/{m}',restart:'Restart',pause:'Pause',
 foods:['Shrimp','Algae','Plankton'],colorA:['an orange','a green','a pink'],
 places:['Tide Pool','Kelp Current','Shy Shallows','Spring Tide'],
 placeRule:['still water. Learn each bubble.','a current pulls food sideways. Drop it upstream.','shy fish. Drop food close to them.','fish get hungry in waves. Keep food in hand.'],
 menuKicker:'A KEEPER’S JOURNEY · 12 DAYS',menuTitle:'Pocket Aquarium',menuLead:'A fish with a coloured bubble is hungry. Pick the food of that colour and tap just ahead of the fish. Food that reaches the sand is wasted.',
 next:'Next: Day {d} · {p}',goalLine:'{g} feeds in {t}s',startDay:'PLAY DAY {d}',replayAll:'PLAY DAY {d} AGAIN',
 open:'Open Tank',daily:'Daily Tide',logbook:'Logbook',locked:'Clear Day 3 to unlock',openLead:'Endless: a new fish joins every 25 seconds and the water changes every 30. How long can you keep them all happy?',dailyLead:'One tide a day, the same for everyone today.',
 day:'Day {d}',starsTotal:'{n} / 36 stars',
 third:{nosulk:'No fish sulks',quick6:'6 Quick feeds',combo5:'Reach combo ×5',water90:'Water 90% or more at the bell',nowaste:'No food wasted'},
 star1:'Feed the fish {g} times',starsOf:'{n} / 3 stars',done:'Done',notYet:'Not yet',star2:'Water 70% or more at the bell',
 clearTitle:'Day clear!',failWater:'The water turned murky',failHearts:'Too many fish sulked',failTime:'Not enough feeds by the bell',failHint:'Waste less food, and feed the fish shouting “Hungry!” first.',failHintSulk:'Feed the fish shouting “Hungry!” first, before they sulk.',resume:'Resume',metaDesc:'A twelve-day reef-keeping journey: read each fish’s hunger bubble, drop the right food in its path and keep the water clear.',
 openEnd:'Open Tank closes',dailyEnd:'Tide’s out',
 resScore:'SCORE',resFed:'FED',resCombo:'BEST COMBO',
 btnNext:'NEXT DAY',btnRetry:'TRY AGAIN',btnMap:'Journey map',btnBack:'Back',btnResume:'RESUME',btnRestartYes:'Restart the day',btnNo:'Keep playing',
 confirm:'Restart this day? Progress in this run is lost.',paused:'PAUSED',pausedLead:'Paused · the fish and the clock wait for you.',
 newBest:'New best!',festivalTitle:'The Reef Is Celebrating!',festivalText:'Every fish in the tank is fed and happy. Your pocket aquarium is complete — Open Tank and Daily Tide are always waiting.',
 coachFirst:'Hungry: {c} bubble with {m}. Pick {f}, tap just ahead',coachSecond:'Feed right as the bubble appears for Quick; sand food clouds water',
 hint:'Pick a food, find its bubble, tap just ahead of that fish',
 shellsWon:'+{n} shells',shellsHave:'Shells: {n}',hungry:'Hungry!',quick:'Quick!',miss:'Wasted',sulk:'Sulking',wave:'Feeding time!',newFish:'A new fish joins!',hungryFood:'Hungry! {f}!',saveFood:'Food is short today: feed the fish shouting “Hungry!” first.',combo:'Combo',emptyPop:'Out of food!',coachUrgent:'A fish wants {f} now. Feed it before it sulks!',gSpareHungry:'A fish with no order is hungry: no need to feed it',gSpareNoFood:'Food only covers the order: skip the fish with no order',coachLow:'Food is running low and refills slowly. Make each drop count.',placeNow:'{p}: ',currentBack:'The current is back.',failHintFood:'The tray ran empty, so hungry fish went without. Food refills slowly: save it for the fish shouting “Hungry!”.',journeyTitle:'Journey complete!',journeyText:'You looked after the tank for all twelve days. Three stars on Day 12 brings the reef festival. Open Tank and Daily Tide are always waiting.',foodGroup:'Food',
 codexTitle:'Logbook',codexUnknown:'Not met yet',bestOpen:'Open Tank best: {n}',bestDaily:'Today’s tide best: {n}',
 fish:[['Orange fish','Steady swimmer. Eats shrimp.'],['Green fish','Slow grazer that stays full longer. Eats algae.'],['Pink fish','Quick, and soon hungry again. Eats plankton.']],
 credit:'Music: Connecting Rainbows · FreePD (CC0)\n"Enchanted Journey" Kevin MacLeod (incompetech.com) Licensed under Creative Commons: By Attribution 4.0 License http://creativecommons.org/licenses/by/4.0/\n"Aquarium" Kevin MacLeod (incompetech.com) Licensed under Creative Commons: By Attribution 4.0 License http://creativecommons.org/licenses/by/4.0/\n"Cicadas" by Scott Buckley (scottbuckley.com.au), licensed under CC BY 4.0 https://creativecommons.org/licenses/by/4.0/\n"Luminance" by Scott Buckley (scottbuckley.com.au), licensed under CC BY 4.0 https://creativecommons.org/licenses/by/4.0/',tankLabel:'Aquarium: tap to drop food'},
zh:{title:'口袋水族箱',home:'MORROW WISH',goal:'目标',score:'得分',scoreWord:'得分',time:'时间',hearts:'心情',water:'水质',best:'最高',food:'鱼食 {n}/{m}',restart:'重开本天',pause:'暂停',
 foods:['虾粒','海藻','浮游生物'],colorA:['橙色','绿色','粉色'],
 places:['潮池','海藻流','浅滩','大潮'],
 placeRule:['水很平静，先认清每种气泡。','水流带偏鱼食，要投在鱼的上游。','鱼胆子小，鱼食要投在它身边。','鱼会一阵阵一起饿，手里留点鱼食。'],
 menuKicker:'饲养员的十二天',menuTitle:'口袋水族箱',menuLead:'鱼头顶冒出彩色气泡，就是饿了。选同色的鱼食，点在鱼的前方。落到沙子上的鱼食就浪费了。',
 next:'下一站：第 {d} 天 · {p}',goalLine:'{t} 秒内喂食 {g} 次',startDay:'开始第 {d} 天',replayAll:'再玩第 {d} 天',
 open:'自由鱼缸',daily:'每日潮汐',logbook:'图鉴',locked:'通过第 3 天后解锁',openLead:'没有终点，每 25 秒来一条新鱼，每 30 秒换一种水况。你能让大家开心多久？',dailyLead:'每天一片潮水，今天所有人玩的都一样。',
 day:'第 {d} 天',starsTotal:'{n} / 36 颗星',
 third:{nosulk:'没有鱼闹脾气',quick6:'及时投喂 6 次',combo5:'连击达到 ×5',water90:'收工时水质不低于 90%',nowaste:'一粒鱼食都没浪费'},
 star1:'喂食 {g} 次',starsOf:'{n}/3 颗星',done:'完成',notYet:'未完成',star2:'收工时水质不低于 70%',
 clearTitle:'今天顺利收工！',failWater:'水变浑了',failHearts:'太多鱼闹脾气了',failTime:'收工时喂食次数不够',failHint:'少浪费鱼食，喊“饿坏了”的鱼先喂。',failHintSulk:'喊“饿坏了”的鱼要先喂，别等它闹脾气。',resume:'继续',metaDesc:'饲养员的十二天：看懂每条鱼头顶的饥饿气泡，把对的鱼食投到它前方，保持水质清澈。',
 openEnd:'自由鱼缸打烊了',dailyEnd:'潮水退了',
 resScore:'得分',resFed:'喂食',resCombo:'最高连击',
 btnNext:'下一天',btnRetry:'再试一次',btnMap:'旅程地图',btnBack:'返回',btnResume:'继续',btnRestartYes:'重开这一天',btnNo:'继续玩',
 confirm:'要重开这一天吗？这一局的进度会清空。',paused:'已暂停',pausedLead:'已暂停 · 鱼和时间都停了',
 newBest:'新纪录！',festivalTitle:'海底庆典！',festivalText:'鱼缸里每条鱼都吃得饱饱的，开开心心。你的口袋水族箱已经圆满了。自由鱼缸和每日潮汐随时等你回来。',
 coachFirst:'{c}气泡、标着 {m} 的鱼饿了：选{f}，点在它前方',coachSecond:'气泡刚冒出就喂到算“及时”；落沙的鱼食弄浑水',
 hint:'选鱼食 → 找同色气泡 → 点在那条鱼前方',
 shellsWon:'+{n} 枚贝壳',shellsHave:'贝壳：{n}',hungry:'饿坏了！',quick:'及时！',miss:'浪费了',sulk:'闹脾气',wave:'开饭啦！',newFish:'来了一条新鱼！',hungryFood:'饿坏了！要{f}',saveFood:'今天鱼食紧张：先喂喊“饿坏了”的鱼。',combo:'连击',emptyPop:'鱼食用完了！',coachUrgent:'有条鱼急着要{f}，快喂，不然要闹脾气了！',gSpareHungry:'没点单的鱼饿了：不喂也行',gSpareNoFood:'鱼食只够订单了：没点单的鱼先别喂',coachLow:'鱼食快没了，补得很慢，每一颗都要投准。',placeNow:'{p}：',currentBack:'水流又来了。',failHintFood:'鱼食用光了，饿着的鱼没得吃。鱼食补得很慢，先留给喊“饿坏了”的鱼。',journeyTitle:'十二天旅程完成！',journeyText:'这十二天你都把鱼缸照顾好了。第 12 天拿到三颗星，还能看到海底庆典。自由鱼缸和每日潮汐随时等你。',foodGroup:'鱼食',
 codexTitle:'图鉴',codexUnknown:'还没遇见',bestOpen:'自由鱼缸最高：{n}',bestDaily:'今日潮汐最高：{n}',
 fish:[['橙色小鱼','游得稳稳当当，爱吃虾粒。'],['绿色小鱼','慢悠悠的，吃饱能撑很久，爱吃海藻。'],['粉色小鱼','游得快，饿得也快，爱吃浮游生物。']],
 credit:'音乐：《Connecting Rainbows》· FreePD（CC0）\n"Enchanted Journey" Kevin MacLeod (incompetech.com) Licensed under Creative Commons: By Attribution 4.0 License http://creativecommons.org/licenses/by/4.0/\n"Aquarium" Kevin MacLeod (incompetech.com) Licensed under Creative Commons: By Attribution 4.0 License http://creativecommons.org/licenses/by/4.0/\n"Cicadas" by Scott Buckley (scottbuckley.com.au), licensed under CC BY 4.0 https://creativecommons.org/licenses/by/4.0/\n"Luminance" by Scott Buckley (scottbuckley.com.au), licensed under CC BY 4.0 https://creativecommons.org/licenses/by/4.0/',tankLabel:'鱼缸：点击投放鱼食'}};

// ---------- save ----------
function fin(v){v=typeof v==='number'||typeof v==='string'?Number(v):0;return Number.isFinite(v)&&v>0?Math.floor(v):0;}
function loadSave(){
 const empty={v:1,days:{},open:0,daily:{date:'',best:0},met:[],shells:0,x:{}};
 try{const s=JSON.parse(localStorage.getItem(SAVE)||'null');if(!s||s.v!==1||!s.days||typeof s.days!=='object'||Array.isArray(s.days))return empty;
  s.met=Array.isArray(s.met)?[...new Set(s.met.filter(x=>KINDS.includes(x)))]:[];s.open=fin(s.open);s.shells=fin(s.shells);
  // Each gameplay feature keeps its own saved data under s.x.<feature> and checks it itself (see the feature blocks).
  s.x=s.x&&typeof s.x==='object'&&!Array.isArray(s.x)?s.x:{};
  s.daily=s.daily&&typeof s.daily==='object'?{date:typeof s.daily.date==='string'?s.daily.date:'',best:fin(s.daily.best)}:{date:'',best:0};return s;}catch(e){return empty;}
}
let save=loadSave(),best=0;
try{best=fin(localStorage.getItem(BEST));}catch(e){}
function persist(){try{localStorage.setItem(SAVE,JSON.stringify(save));localStorage.setItem(BEST,String(best));}catch(e){}}
const dayStars=i=>Math.min(3,fin(save.days[i+1]?.stars));
const totalStars=()=>DAYS.reduce((n,_,i)=>n+dayStars(i),0);
const unlockedDay=()=>{let i=0;while(i<DAYS.length-1&&dayStars(i)>0)i++;return i;};
const extrasUnlocked=()=>dayStars(2)>0;
function meet(t){const k=KINDS[t];if(!save.met.includes(k))save.met.push(k);}

// ---------- gameplay feature hooks ----------
// Each gameplay upgrade lives in its own block near the end of this file and plugs in through these hooks.
//  newRun(run)            after a run is set up (tune run.* fields, add fish, set run.ext.<feature>)
//  update(dt,run)         every simulated step, before the end checks
//  eat(fish,pellet)       a fish reached a pellet it wants; return false to keep it hungry (pellet is still used)
//  fed(fish,pellet,pts,quick) after a feed is scored
//  waste(pellet)          a pellet reached the sand
//  sulk(fish)             a fish is about to sulk; return false to stop it
//  pick(food)             a food button or key 1/2/3; return false to take the press (the food is not re-chosen)
//  drop(x,y)              a tap or Space/Enter drops food at x,y; return false to take the drop (no stock used)
//  end(run,stars,reason)  the run ended, before the save is written (add shells here)
//  draw(ctx)              after the tank art and number labels: text only, no drawn shapes
//  hud(run)               after the HUD is refreshed
//  menu() / result(result) return extra elements for the map card / result card; logbook() for the logbook card
const HOOKS={newRun:[],update:[],eat:[],fed:[],waste:[],sulk:[],pick:[],drop:[],end:[],draw:[],hud:[],menu:[],result:[],logbook:[]};
const hook=(k,fn)=>{HOOKS[k].push(fn);};
const fireHooks=(k,...a)=>{for(const fn of HOOKS[k])fn(...a);};
const vetoed=(k,...a)=>{let no=false;for(const fn of HOOKS[k])if(fn(...a)===false)no=true;return no;};
const collectHooks=(k,...a)=>HOOKS[k].flatMap(fn=>[].concat(fn(...a)??[])).filter(Boolean);
// Shells: the keeper's currency. Earned during a run (run.shells) and banked into save.shells when it ends.
function addShells(n){n=Math.floor(n);if(!run||!(n>0))return;run.shells+=n;}

// ---------- grow mode contract (Grow & Show, the VIP core) ----------
// Mode 'grow': feeding grows fish. Stage 0 fry, 1 juvenile, 2 adult, 3 rare. f.growth counts the feeds a fish has eaten;
// f.stage = the highest stage whose GROW_AT is reached. Size comes from GROW_SIZE (the public paintFish at other sizes).
// The grow blocks below fill these in: growDay(i) returns a day config {place,fish:[{type,stage}],time,order,...},
// growEnd(run,reason) ends a grow run (save, result card), growHome() returns the Grow & Show map screen.
const GROW_AT=[0,2,5,9],GROW_SIZE=[17,23,30,37],GROW_DAYS_N=12;
const stageOf=g=>g>=GROW_AT[3]?3:g>=GROW_AT[2]?2:g>=GROW_AT[1]?1:0;
// Drawn size: the stage's size plus up to 60% of the step to the next one, so every bite visibly grows the fish.
const growSize=f=>{const s=f.stage||0;if(s>=3)return GROW_SIZE[3];const a=GROW_AT[s],b=GROW_AT[s+1];return GROW_SIZE[s]+(GROW_SIZE[s+1]-GROW_SIZE[s])*.6*Math.min(1,Math.max(0,((f.growth||0)-a)/(b-a)));};
// growRoles(run) returns, per fish (same order as run.fish), its part in the visitor's order: {kind:'need'|'ready'|'spare',target}.
let gSpareDay=null,gJ3Open=null,gLevel=null,growDay=null,growEnd=null,growHome=null,growRoles=null,growFixture=null,growQuiet=null,growPopFish=null,growPopAt=null,gMud=null,growSnap=null;// growFixture: debug-only test tank (?pa_grow=fixture)
const homeFor=mode=>mode==='grow'&&growHome?growHome():menuScreen;

// ---------- language ----------
let lang='zh';
try{lang=q.get('lang')||localStorage.getItem('morrowwish.language')||localStorage.getItem('mw:lang')||'zh';}catch(e){}
if(lang!=='en')lang='zh';
const L=()=>T[lang];
const tr=(s,o={})=>{const t=String(s).replace(/\{(\w+)\}/g,(_,k)=>String(o[k]??''));return lang==='en'?t.replace(/(^|[^\d., ]|[^+] )1 (scoop|shell|sulk|feed|pellet)s\b/g,(_,a,w)=>a+'1 '+w):t;};/* aquarium-12: en singular after 1 ('1 scoop') */
function setLang(next,silent){
 lang=next==='en'?'en':'zh';document.documentElement.lang=lang==='zh'?'zh-CN':'en';
 document.title=L().title+' | Morrow Wish';
 try{localStorage.setItem('morrowwish.language',lang);localStorage.setItem('mw:lang',lang);const u=new URL(location.href);u.searchParams.set('lang',lang);history.replaceState(history.state,'',u.pathname+u.search+u.hash);}catch(e){}
 staticText();hud();if(screen)screen.render();
 if(!silent)window.dispatchEvent(new CustomEvent('morrowwish-language-change',{detail:{lang}}));
}
window.MorrowwishI18n={get:()=>lang,set:l=>setLang(l)};

// ---------- audio and metrics ----------
const sfx=(k,p)=>{try{window.MorrowwishAudio?.effect?.(k,p);}catch(e){}};
function metric(n,d={}){try{window.arcadeMetric?.(n,d);}catch(e){}}

// ---------- rng ----------
function rng(seed){let a=seed>>>0;return()=>{a=a+0x6D2B79F5>>>0;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296;};}
let R=rng(1);
const rr=(a,b)=>a+R()*(b-a),rand=(a,b)=>a+Math.random()*(b-a),cap=(v,a,b)=>Math.min(b,Math.max(a,v));
const today=()=>{const o=DEBUG?q.get('pa_date')||'':'';if(/^\d{4}-\d{2}-\d{2}$/.test(o))return o;const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');};
const hashStr=s=>{let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;};

// ---------- state ----------
let W=800,H=440,scale=1,state='menu',run=null,choice=0,elapsed=0,previous=0,coachTimer=0;
const reticle={x:400,y:200,show:false};
// Names the copied public drawing code reads.
let fish=[],pellets=[],sparks=[],quality=100;
const bubbles=[];
const sandY=()=>H-27,top=()=>66,bottom=()=>H-52;
function size(){
 const r=tank.getBoundingClientRect(),oW=W,oH=H;W=Math.max(240,r.width);H=Math.max(220,r.height);
 const dpr=Math.min(2,window.devicePixelRatio||1);canvas.width=Math.round(W*dpr);canvas.height=Math.round(H*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);
 scale=cap(Math.min(W,H*1.3)/560,.68,1.08);
 if(oW>0&&oH>0){
  for(const f of [...(run?run.fish:[]),...idleFish]){f.x=cap(f.x*W/oW,30,W-30);f.y=cap(f.y*H/oH,top(),bottom());}
  if(run)for(const p of [...run.pellets,...run.sparks]){p.x=cap(p.x*W/oW,0,W);p.y=cap(p.y*H/oH,0,H);}
  for(const b of bubbles){b.x=cap(b.x*W/oW,0,W);b.y=cap(b.y*H/oH,0,H);}
 }
 reticle.x=cap(reticle.x,10,W-10);reticle.y=cap(reticle.y,10,sandY()-8);
}
function makeFish(type,i,enter){
 const sp=TYPES[type],left=R()<.5;
 return {type,sp,id:i,x:enter?(left?30:W-30):rr(50,W-50),y:rr(top()+30,bottom()-10),vx:(left?1:-1)*sp.speed*rr(.7,1.1),vy:rr(-8,8),
  size:rr(24,33),content:enter?rr(1.5,3):1.2+i*2*run.calm+rr(0,.8),hunger:-1,sulk:0,blink:rr(0,6),eatFlash:0,warned:false,wait:1};
}
function newRun(mode,index){
 let cfg,seed;
 if(mode==='day'){cfg=DAYS[index];seed=1000+index*97;}
 else if(mode==='grow'){cfg=growDay(index);seed=5000+index*131;}
 else if(mode==='open'){cfg={calm:1.6,place:0,fish:[0,1,2],goal:0,time:Infinity,open:true};seed=Date.now()&0xffffff;}
 else{const d=today(),h=hashStr(d),rg=rng(h),place=Math.floor(rg()*4),fishList=[0,1,2];while(fishList.length<6)fishList.push(Math.floor(rg()*3));
  cfg={calm:1.6,place,fish:fishList,goal:16,time:60,...placeRules(place),third:'combo5',daily:d};seed=h;}
 R=rng(seed);
 run={mode,index,cfg,calm:cfg.calm||1.5,fish:[],pellets:[],sludge:[],sparks:[],score:0,fed:0,quick:0,wasted:0,combo:0,streak:0,maxCombo:1,hearts:3,water:100,
  stock:20,stockClock:2.5,time:cfg.time,t:0,sulks:0,ended:false,reason:'',place:cfg.place,rules:cfg.open?placeRules(0):{current:cfg.current||0,shy:!!cfg.shy,waves:!!cfg.waves},
  nextJoin:25,nextWave:6,joined:3,coachStep:mode==='day'&&index===0&&!dayStars(0)?1:0,newBest:false,
  // Tuning fields features may change in their newRun hook.
  stockMax:24,refill:2.5,sink:1,settle:25,hungerMul:[1,1,1],ptsMul:[1,1,1],shells:0,ext:{}};
 run.fish=cfg.fish.map((k,i)=>{const t=typeof k==='object'?k.type:k,f=makeFish(t,i,false);
  if(mode==='grow'){f.stage=k.stage||0;if(k.stray)f.stray=true;f.growth=Number.isFinite(k.growth)?cap(k.growth|0,GROW_AT[f.stage],f.stage>=3?GROW_AT[3]:GROW_AT[f.stage+1]-1):GROW_AT[f.stage];f.size=growSize(f);}return f;});
 for(const k of cfg.fish)meet(typeof k==='object'?k.type:k);
 fireHooks('newRun',run);
 return run;
}

// ---------- simulation ----------
const wants=(f,type)=>f.sulk<=0&&f.hunger>=0&&f.type===type;
// A crowded small tank (phones) gives a hungry fish more patience before it sulks: up to 60% more when each fish has
// under 12000 px² of water. Set when a run starts (and when an Open Tank fish joins), so resizing mid-run never jumps it.
// Daily Tide keeps 1: the tide is the same for everyone. Full-size desktop tanks are roomy enough and get 1 anyway.
const patienceFor=()=>cap(12000/(Math.max(1,(W-84)*(bottom()-top()))/Math.max(1,run.fish.length)),1,1.6);
const sense=f=>f.sp.sense*Math.max(.95,Math.min(1,scale))*(run.rules.shy?.5:1);
// Human pace (SPEC-human-pace A3/A5/A6): every pop is one callout on one channel. It stays readS(text) at full strength, then fades
// in POP_FADE; the next one waits for it (at most 2 wait: a danger or cause pop goes ahead of praise, a repeat replaces its own), and
// nothing pops in the 0.6 s after a card closes (gQuietUntil, set by hide()). A fish's pop (Grow & Show) is drawn with the tags.
// pa_pace=0 (debug only) turns the holds off, for the older logic suites that tap faster than a person reads.
const PACE=!(DEBUG&&q.get('pa_pace')==='0');
const readS=t=>{t=String(t??'').trim();if(!t||!PACE)return t?.9:0;return lang==='zh'?Math.max(2.5,1+[...t.replace(/\s/g,'')].length/6):Math.max(2.5,1+t.split(/\s+/).filter(Boolean).length/3);};
const POP_FADE=400;
let gPlacedNow=[],gWideAt=-1e9,gWideLive=-1e9;/* gPlacedNow: the fish tags and pop drawn this frame (the teach labels keep off them); gWideAt/gWideLive: the old 1 s wide-pop spacing, pa_pace=0 only */
let gCallEnd=0,gCallQ=[],gCallTm=0,gQuietUntil=0,gCoachShift=null,gRuleShown=null,gPlaceMsg='',gPlaceShown=false,gDrawAt=0;
/* aquarium-12: a cause pop says why a scoop was wasted or a fish sulked. A danger pop (bad), a cause pop and a tank-wide event go ahead of praise in the queue */
function causePop(t){const l=L();return [l.gWasteFull,l.gWasteSpare,l.gStrayFed,l.gSulkCause,l.overfed].includes(t)||!!l.gMissPop&&String(t).startsWith(l.gMissPop.split('{')[0]);}
function addPop(x,y,text,bad,wide){text=String(text??'');if(!text)return;
 const f=!wide&&run&&run.noRefill&&growPopFish?growPopFish(x,y):null,it={x,y,text,bad:!!bad,wide:!!wide,f,r0:run,hi:!!bad||!!wide||causePop(text)},now=performance.now();
 if(!PACE){if(wide&&run&&run.noRefill){const at=Math.max(now,gWideAt+1000),r0=run;gWideAt=at;if(at>now){const go=()=>{if(run!==r0||r0.ended)return;if(state==='paused'){setTimeout(go,250);return;}popShow(it);};setTimeout(go,at-now);return;}}popShow(it);return;}/* pa_pace=0: the old timing */
 if(!gCallQ.length&&now>=gCallEnd&&now>=gQuietUntil&&state==='playing'){popShow(it);return;}/* off play (a card is up) a pop waits for the card to go */
 gCallQ=gCallQ.filter(o=>o.text!==text);const at=it.hi?gCallQ.findIndex(o=>!o.hi):-1;if(at>=0)gCallQ.splice(at,0,it);else gCallQ.push(it);
 /* at most 2 wait: drop the newest praise, else the oldest danger (a newer one says more) */
 if(gCallQ.length>2){let k=-1;for(let i=gCallQ.length-1;i>=0;i--)if(!gCallQ[i].hi){k=i;break;}gCallQ.splice(k>=0?k:0,1);}popDrain();}
function popDrain(){clearTimeout(gCallTm);gCallTm=0;if(!gCallQ.length)return;const now=performance.now(),at=Math.max(gCallEnd,gQuietUntil);
 if(now<at||state!=='playing'){gCallTm=setTimeout(popDrain,Math.max(at-now,250)+5);return;}
 const it=gCallQ.shift();if(it.r0===run&&!(run&&run.ended))popShow(it);popDrain();}
function popShow(it){const now=performance.now(),life=PACE?readS(it.text)*1000:it.bad&&causePop(it.text)&&(it.f||it.wide&&run&&run.mode==='grow')?2200:900;/* pa_pace=0: the old 0.9 s, cause pops 2.2 s */gCallEnd=now+life+(PACE?POP_FADE:0);
 if(it.f&&growPopAt&&growPopAt(it.f,it.text,it.bad,life))return;
 if(it.wide)gWideLive=now;
 const e=document.createElement('span');e.className='pop hold'+(it.bad?' bad':'');e.style.top=it.y+'px';e.textContent=it.text;
 tank.appendChild(e);
 // Keep the whole label inside the tank, whatever its length in either language.
 const hw=e.offsetWidth/2+8;e.style.left=cap(it.x,Math.min(W/2,hw),Math.max(W/2,W-hw))+'px';e._out=now+life;e._end=now+life+(PACE?POP_FADE:0);popTimers(e);}
// An HTML pop's timers; a pause stops them (paceResume moves every pop, the channel and the quiet window on by the paused time).
function popTimers(e){clearTimeout(e._t1);clearTimeout(e._t2);const now=performance.now();e._t1=setTimeout(()=>e.classList.add('out'),Math.max(0,e._out-now));e._t2=setTimeout(()=>e.remove(),Math.max(0,e._end-now));}
let gPausedAt=0;
function pacePause(){gPausedAt=performance.now();tank.querySelectorAll('.pop').forEach(e=>{clearTimeout(e._t1);clearTimeout(e._t2);});}
function paceResume(){if(!gPausedAt)return;const d=performance.now()-gPausedAt;gPausedAt=0;gCallEnd+=d;if(gCoachShift)gCoachShift(d);if(gQuietUntil)gQuietUntil+=d;tank.querySelectorAll('.pop').forEach(e=>{if(e._end){e._out+=d;e._end+=d;popTimers(e);}});}/* fish pops stand still in the draw hook while not playing */
const mult=()=>Math.min(5,1+Math.floor(run.streak/3));
function breakCombo(){run.streak=0;run.combo=0;}
let dropTold=false;
function drop(x,y){
 if(state!=='playing'||!run||run.ended)return;
 if(vetoed('drop',x,y))return;
 let snap=null;if(growSnap){const s=growSnap(x,y);if(s){x=s.x;y=s.y;snap=s;}}
 if(run.stock<=0){run.dryAt=run.t;addPop(x,y,L().emptyPop,true);sfx('aq_empty');return;}
 run.stock--;if(run.stock<=0)run.dryAt=run.t;run.pellets.push({x,y:Math.max(y,12),vx:0,vy:20,type:choice,r:5,...(snap&&snap.stray?{toStray:snap.stray}:{}),...(snap&&snap.fish?{to:snap.fish}:{})});
 if(run.mode!=='grow'&&!dropTold){dropTold=true;addPop(x,Math.max(top()+10,y-18),L().fallsHere);}// first-play audit: where food falls is said once
 sfx('aq_drop',choice);metric('feed_drop',{food:choice});
}
function feed(f,p){
 if(vetoed('eat',f,p))return;
 const r=run,quick=f.hunger<2;
 r.fed++;r.streak++;r.combo=mult();r.maxCombo=Math.max(r.maxCombo,r.combo);
 const pts=Math.round(f.sp.pts*r.combo*r.ptsMul[f.type])+(quick?5:0);
 if(quick)r.quick++;
 r.score+=pts;f.hunger=-1;f.content=rr(...f.sp.content)*r.calm;f.eatFlash=.28;f.warned=false;
 if(!r.noRefill)addPop(f.x,f.y-f.size-12,(quick?L().quick+' ':'')+'+'+pts);// Grow & Show has no score: the tag's n/m and the stage pop are the feedback
 for(let i=0;i<9;i++)r.sparks.push({x:f.x,y:f.y,vx:rand(-60,60),vy:rand(-80,30),life:rand(.3,.75),r:rand(2,5),color:palette[p.type]});
 if(quick)sfx('aq_quick');sfx('aq_gulp',r.combo);
 if(r.coachStep===1){r.coachStep=r.noRefill?0:2;coachTimer=6;}
 metric('feed_success',{score:r.score,points:pts,combo:r.combo});
 addShells(quick?2:1);
 fireHooks('fed',f,p,pts,quick);
}
function waste(p){
 // Feast food is a gift: what no fish catches dissolves on the sand without clouding the water or breaking the combo.
 if(p.feast)return;
 const r=run;r.wasted++;r.sludge.push(0);const had=(r.combo|0)>1;breakCombo();if(r.mode==='grow'&&r.noRefill)addPop(p.x,sandY()-18,tr(L().gMissPop,{w:String(r.sludgeW||7)}),true,true);else addPop(p.x,sandY()-18,r.wasted===1?tr(L().missFirst,{c:had?L().missCombo:''}):L().miss,true);/* first-play audit: the first miss says its cause and cost; 8c (c1): every Grow miss says it with its scoop and water cost */sfx('aq_sludge');if(gMud)gMud(r);
 for(let i=0;i<7;i++)r.sparks.push({x:p.x,y:p.y,vx:rand(-38,38),vy:rand(-25,15),life:rand(.3,.65),r:rand(2,5),color:'#a5c3b3'});
 fireHooks('waste',p);
}
function update(dt){
 const r=run,cfg=r.cfg;r.t+=dt;elapsed+=dt;
 if(isFinite(r.time))r.time=Math.max(0,r.time-dt);
 r.stockClock-=dt;if(r.stockClock<=0){r.stockClock+=r.refill;r.stock=Math.min(r.stockMax,r.stock+1);}
 const murky=r.water<30?1.35:1,openRamp=cfg.open?1+r.t/240:1;
 if(cfg.open){
  const place=Math.floor(r.t/30)%4;if(place!==r.place){r.place=place;r.rules=placeRules(place);r.nextWave=r.t+6;r.placeNote=5;addPop(W/2,top()+24,L().places[place]);sfx('aq_join');}
  if(r.t>=r.nextJoin){
   // A full tank swaps a fed, resting fish for the newcomer so the tank keeps changing.
   const leave=r.fish.length<10?-1:r.fish.findIndex(f=>f.hunger<0&&f.sulk<=0);
   if(r.fish.length<10||leave>=0){if(leave>=0)r.fish.splice(leave,1);const k=r.joined%3;r.joined++;r.nextJoin+=25;r.fish.push(makeFish(k,r.joined,true));r.patience=patienceFor();addPop(W/2,top(),L().newFish);sfx('aq_join');}
   else r.nextJoin+=3;
  }
 }
 if(r.rules.waves&&r.t>=r.nextWave){r.nextWave+=12;let n=0;for(const f of r.fish)if(n<3&&f.hunger<0&&f.sulk<=0&&f.content>1.5&&!f.sleepy){f.content=rr(.2,1.4);n++;}if(n)addPop(W/2,top(),L().wave);}
 const current=r.rules.current;
 if(r.mode==='grow'&&r.noRefill)for(const p of r.pellets)if(p.to&&(!r.fish.includes(p.to)||!wants(p.to,p.type)))p.to=null;/* (c1) a pellet whose fish no longer wants it just sinks */
 for(const f of r.fish){
  f.blink+=dt*7;f.eatFlash=Math.max(0,f.eatFlash-dt);
  if(f.sulk>0){f.sulk-=dt;if(f.sulk<=0){f.content=r.mode==='grow'?.3:rr(2,4);f.hunger=-1;}}
  else if(f.hunger<0){f.content-=dt;if(f.content<=0){f.hunger=0;f.warned=false;sfx('aq_hungry');}}
  else{
   f.hunger+=dt*murky*openRamp*r.hungerMul[f.type];
   if(!f.warned&&f.hunger>=f.sp.peck){f.warned=true;addPop(f.x,f.y-f.size-12,tr(L().hungryFood,{f:L().foods[f.type]}),true);sfx('aq_warn');}
   if(f.hunger>=f.sp.peck+f.sp.starve*r.patience&&!vetoed('sulk',f)){f.sulk=8;f.hunger=-1;r.hearts=Math.max(0,r.hearts-(r.sulkHeart??1));for(let k=0;k<(r.sulkMud|0);k++)r.sludge.push(Math.max(0,r.settle-(r.sulkMudFor??r.settle)));r.sulks++;if(r.stock<=0||r.t-(r.dryAt??-99)<4)r.drySulks=(r.drySulks||0)+1;breakCombo();addPop(f.x,f.y-20,r.mode==='grow'&&r.ext.growDays&&!r.cfg.tut?L().gSulkCause:L().sulk,true);sfx('aq_sulk');}
  }
  let target=null,near=Infinity;const gr=r.mode==='grow'&&r.noRefill;
  for(const p of r.pellets){if(p.dead||!wants(f,p.type))continue;if(gr&&!p.feast&&p.to!==f)continue;/* 8c (c1, director 21:49Z): no fish turns toward a pellet no tap gave it */const d=Math.hypot(p.x-f.x,p.y-f.y);if(d<sense(f)*(p.feast?2:1)&&d<near){near=d;target=p;}}
  const sp=f.sp.speed*(r.water<30?.8:1)*(f.sulk>0?.6:1)*Math.max(.8,scale);
  if(target){const dx=target.x-f.x,dy=target.y-f.y,d=Math.hypot(dx,dy)||1;f.vx+=(dx/d*sp*2.6-f.vx)*Math.min(1,dt*3);f.vy+=(dy/d*sp*2.6-f.vy)*Math.min(1,dt*3);}
  else if(f.sulk>0){const edge=f.x<W/2?40:W-40;f.vx+=((edge-f.x)*.6-f.vx)*Math.min(1,dt*1.5);f.vy+=((bottom()-f.y)*.4-f.vy)*Math.min(1,dt);}
  else{f.vx=cap(f.vx+Math.sin(r.t*.5+f.id*1.7)*dt*10,-sp,sp);if(Math.abs(f.vx)<sp*.35)f.vx=(f.vx<0?-1:1)*sp*.35;f.vy=cap(f.vy+Math.cos(r.t*.6+f.id)*dt*9,-sp*.4,sp*.4);}
  f.x+=f.vx*dt;f.y+=f.vy*dt;
  if(f.x<42){f.x=42;f.vx=Math.abs(f.vx);}if(f.x>W-42){f.x=W-42;f.vx=-Math.abs(f.vx);}
  if(f.y<top()){f.y=top();f.vy=Math.abs(f.vy);}if(f.y>bottom()){f.y=bottom();f.vy=-Math.abs(f.vy);}
  if(target&&Math.hypot(f.x-target.x,f.y-target.y)<f.size*.85+7){r.pellets.splice(r.pellets.indexOf(target),1);feed(f,target);}
  else if(gr&&!target){const p=r.pellets.find(p=>!p.dead&&!p.feast&&!p.to&&!p.toStray&&wants(f,p.type)&&Math.hypot(f.x-p.x,f.y-p.y)<f.size*.85+7);if(p){r.pellets.splice(r.pellets.indexOf(p),1);feed(f,p);}}
 }
 for(let i=r.pellets.length-1;i>=0;i--){const p=r.pellets[i];
  if(p.dead){p.rest-=dt;p.r=Math.max(1,5*p.rest);if(p.rest<=0)r.pellets.splice(i,1);continue;}/* 8d (director 22:31Z, REFERENCES 8): a Grow miss rests about 1 s on the sand, shrinking away */
  p.vy+=(52*r.sink*Math.max(.85,scale)-p.vy)*Math.min(1,dt*2.4);p.vx+=((current?current*Math.sin(r.t*.35+p.y*.004):0)-p.vx)*Math.min(1,dt*1.6);
  p.x+=p.vx*dt;p.y+=p.vy*dt;
  if(p.x<6||p.x>W-6){p.x=cap(p.x,6,W-6);p.vx*=-.4;}
  if(p.y>=sandY()){if(r.mode==='grow'&&r.noRefill&&!p.feast){p.dead=true;p.rest=1;p.y=sandY();p.vx=0;p.vy=0;p.to=null;p.toStray=null;}else r.pellets.splice(i,1);waste(p);}
 }
 // Wasted food clouds the water until it settles (run.settle, 25 s each by default).
 for(let i=r.sludge.length-1;i>=0;i--){r.sludge[i]+=dt;if(r.sludge[i]>r.settle)r.sludge.splice(i,1);}
 const target=Math.max(0,100-(r.sludgeW||7)*r.sludge.length-(r.cloud||0));r.water+=target<r.water?Math.max(target-r.water,-4*dt):Math.min(target-r.water,2*dt);
 for(let i=r.sparks.length-1;i>=0;i--){const p=r.sparks[i];p.x+=p.vx*dt;p.y+=p.vy*dt;p.life-=dt;if(p.life<=0)r.sparks.splice(i,1);}
 if(r.placeNote>0&&(!PACE||gPlaceShown))r.placeNote-=dt;/* human pace C1: the place rule counts down once it is on screen */
 if(coachTimer>0){coachTimer-=dt;if(coachTimer<=0&&r.coachStep===2)r.coachStep=0;}
 fireHooks('update',dt,r);
 if(r.hearts<=0)return end('hearts');if(r.water<=.5)return end('water');if(r.time<=0)return end('time');
}
function ambient(dt){
 // The public trial's rising bubbles; a current carries them sideways too.
 const drift=run&&state==='playing'?run.rules.current*.6:0;
 if(still){stillBubbles();return;}
 if(Math.random()<dt*3)bubbles.push({x:rand(15,W-15),y:H+6,r:rand(1,4),v:rand(9,26)});
 for(let i=bubbles.length-1;i>=0;i--){const b=bubbles[i];b.y-=b.v*dt;b.x+=drift*Math.sin(elapsed*.35+b.y*.004)*dt;if(b.y<-8)bubbles.splice(i,1);}
}

// ---------- drawing (public trial art, unchanged) ----------
function paintFish(f){const x=f.x,y=f.y,s=f.size,dir=f.vx<0?-1:1,cols=[['#ffcb8f','#df856e'],['#a6e3c9','#3d9493'],['#ffc3d7','#c574a4']][f.type];ctx.save();ctx.translate(x,y);ctx.scale(dir,1);
ctx.fillStyle=cols[1];ctx.beginPath();ctx.moveTo(-s*.65,0);ctx.lineTo(-s*1.4,-s*.57*(1+Math.sin(f.blink)*.14));ctx.lineTo(-s*1.4,s*.57);ctx.closePath();ctx.fill();ctx.beginPath();ctx.moveTo(-s*.18,-s*.47);ctx.lineTo(0,-s*.78);ctx.lineTo(s*.28,-s*.46);ctx.fill();
const g=ctx.createLinearGradient(0,-s*.55,0,s*.55);g.addColorStop(0,cols[0]);g.addColorStop(1,cols[1]);ctx.fillStyle=g;ctx.beginPath();ctx.ellipse(0,0,s*.9,s*.52,0,0,Math.PI*2);ctx.fill();
ctx.fillStyle='#fff8';ctx.beginPath();ctx.ellipse(s*.12,s*.22,s*.52,s*.15,0,0,Math.PI);ctx.fill();ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(s*.48,-s*.12,s*.15,0,Math.PI*2);ctx.fill();ctx.fillStyle='#285357';ctx.beginPath();ctx.arc(s*.53,-s*.12,s*.07,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#915b5b';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(s*.76,s*.15,s*.055,0,Math.PI);ctx.stroke();if(f.eatFlash>0){ctx.strokeStyle='#ffffffbb';ctx.lineWidth=3;ctx.beginPath();ctx.arc(s*.87,0,s*.24,0,Math.PI*2);ctx.stroke();}ctx.restore();
if(f.wait<=0){const by=y-s-18;ctx.shadowBlur=8;ctx.shadowColor=palette[f.type];ctx.fillStyle='#073b45cd';ctx.beginPath();ctx.roundRect(x-19,by-14,38,28,13);ctx.fill();ctx.shadowBlur=0;ctx.fillStyle=palette[f.type];ctx.beginPath();ctx.arc(x,by,8,0,Math.PI*2);ctx.fill();ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(x-2.5,by-2,2.5,0,Math.PI*2);ctx.fill();}}
function draw(){const grad=ctx.createLinearGradient(0,0,0,H);grad.addColorStop(0,'#238d8b');grad.addColorStop(.65,'#0c6670');grad.addColorStop(1,'#104e5a');ctx.fillStyle=grad;ctx.fillRect(0,0,W,H);
for(let i=0;i<7;i++){const x=W*(i+.1)/6+Math.sin(elapsed*.25+i)*17;ctx.fillStyle='#e4fff00a';ctx.beginPath();ctx.moveTo(x-20,0);ctx.lineTo(x+22,0);ctx.lineTo(x+100,H);ctx.lineTo(x-20,H);ctx.closePath();ctx.fill();}
ctx.fillStyle='#c9ba89';ctx.beginPath();ctx.moveTo(0,H-30);for(let x=0;x<=W+14;x+=13)ctx.lineTo(x,H-31+Math.sin(x*.03)*4);ctx.lineTo(W,H);ctx.lineTo(0,H);ctx.fill();
for(let i=0;i<6;i++){const bx=(i+.4)*W/6,by=H-30;ctx.strokeStyle=i%2?'#418b7a':'#397e78';ctx.lineWidth=6;ctx.lineCap='round';for(let j=0;j<3;j++){ctx.beginPath();ctx.moveTo(bx+j*6,by);ctx.quadraticCurveTo(bx+j*5-15,by-30,bx+j*5+Math.sin(elapsed+j+i)*12,by-68+(j%3)*9);ctx.stroke();}}
for(let i=0;i<9;i++){ctx.fillStyle=i%2?'#80a1a0':'#9eada1';ctx.beginPath();ctx.ellipse((i+.5)*W/9,H-18,8+i%3*2,5,0,0,Math.PI*2);ctx.fill();}
for(const b of bubbles){ctx.strokeStyle='#d7fff16f';ctx.lineWidth=1;ctx.beginPath();ctx.arc(b.x,b.y,b.r,0,Math.PI*2);ctx.stroke();}
for(const p of pellets){ctx.fillStyle=palette[p.type];ctx.shadowBlur=9;ctx.shadowColor=palette[p.type];ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0;}
for(const f of fish)paintFish(f);
for(const p of sparks){ctx.globalAlpha=Math.min(1,p.life*2);ctx.fillStyle=p.color;ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,Math.PI*2);ctx.fill();}ctx.globalAlpha=1;
if(quality<55){ctx.fillStyle='rgba(117,101,70,'+((55-quality)/55*.16)+')';ctx.fillRect(0,0,W,H);}ctx.fillStyle='#ffffff0c';ctx.fillRect(0,0,12,H);ctx.fillStyle='#00000017';ctx.fillRect(W-9,0,9,H);}
const idleFish=[];
function render(){
 if(!run&&!idleFish.length)for(let i=0;i<5;i++)idleFish.push({type:i%3,x:rand(58,W-58),y:rand(90,H-65),vx:rand(25,58)*(Math.random()<.5?-1:1),vy:rand(-14,14),size:rand(24,33),wait:1,blink:rand(0,7),eatFlash:0});
 if(run){const quiet=growQuiet?growQuiet(run):null;for(const [k,f] of run.fish.entries())f.wait=f.hunger>=0&&f.sulk<=0&&!(quiet&&quiet.has(k))?0:1;fish=run.fish;pellets=run.pellets;sparks=run.sparks;quality=run.water;}
 else{fish=idleFish;pellets=[];sparks=[];quality=100;}
 if(still){const keep=elapsed;elapsed=0;fish=fish.map(f=>({...f,blink:0}));try{draw();}finally{elapsed=keep;}}else draw();
 drawKeys();
 if(run&&state!=='menu')fireHooks('draw',ctx);
 // Keyboard aim: a plain text "+" at the drop point (no drawn shape).
 if(reticle.show&&state==='playing'){ctx.save();ctx.font='900 26px ui-rounded,system-ui,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineJoin='round';ctx.lineWidth=4;ctx.strokeStyle='#073b45';ctx.strokeText('+',reticle.x,reticle.y);ctx.fillStyle='#fff';ctx.fillText('+',reticle.x,reticle.y);ctx.restore();}
}
function idle(dt){for(const f of idleFish){f.blink+=dt*7;f.x=cap(f.x+f.vx*dt,42,W-42);f.y=cap(f.y+f.vy*dt,83,H-52);if(f.x<=42)f.vx=Math.abs(f.vx);if(f.x>=W-42)f.vx=-Math.abs(f.vx);if(f.y<=83)f.vy=Math.abs(f.vy);if(f.y>=H-52)f.vy=-Math.abs(f.vy);}}

// ---------- HUD ----------
function hud(){
 const r=run,l=L();
 $('goalLbl').textContent=r&&r.cfg.open?l.score:l.goal;
 if(r&&!r.cfg.open){$('goalTxt').textContent=Math.min(r.fed,r.cfg.goal)+'/'+r.cfg.goal;$('goalFill').style.width=cap(r.fed/r.cfg.goal*100,0,100)+'%';}
 else{$('goalTxt').textContent=r?String(r.score):'—';$('goalFill').style.width='0%';}
 $('scoreLbl').textContent=r&&r.cfg.open?l.combo:l.scoreWord;$('score').textContent=r?(r.cfg.open?'×'+(r.combo||1):String(r.score)):'0';
 $('timeLbl').textContent=l.time;$('time').textContent=r?(isFinite(r.time)?Math.ceil(r.time):Math.floor(r.t)):'—';
 const hearts=r?r.hearts:3,hk=hearts+lang;
 if(hud.hk!==hk){hud.hk=hk;$('hearts').textContent=hearts+'/3';$('heartsLbl').textContent=l.hearts;}
 const w=r?Math.round(r.water):100;$('waterLbl').textContent=l.water;$('waterTxt').textContent=w+'%';$('waterFill').style.width=w+'%';$('waterFill').classList.toggle('warning',w<40);$('waterFill').classList.toggle('murky',!!r&&!!r.noRefill&&state==='playing'&&w<70);
 $('restart').hidden=!(r&&!r.ended&&(state==='playing'||state==='paused'));
 $('stock').textContent=tr(l.food,{n:r?r.stock:20,m:r?r.stockMax:24})+(r&&r.combo>1&&!r.cfg.open&&!r.noRefill?' · ×'+r.combo:'');$('stock').classList.toggle('low',!!r&&r.stock<=3);
 $('best').textContent=String(!r?best:r.mode==='day'?fin(save.days[r.index+1]?.best):r.mode==='open'?fin(save.open):save.daily?.date===r.cfg.daily?fin(save.daily.best):0);$('bestLbl').textContent=l.best;
 let msg=(r&&r.noRefill)||(!r&&document.body.classList.contains('grow-ui'))?(r&&r.noRefill&&gLevel&&gLevel(r)?l.gHintLevel:l.gHint):l.hint,urgent=false;
 if(r&&state==='playing'){
  /* rule H2 (scorer A aquarium-9 item 1): on the days where feeding a fish with no order is waste (gSpareDay: Days 1-3, costs ★3) only an
   order fish (need, bonus, promise) is urged or named; a hungry spare gets a no-need line *//* first-play NEW: from Day 4 too, once the food left only covers the order, a spare is not urged (feeding it would lose the order) */const sd=r.mode==='grow'&&!!gSpareDay&&gSpareDay(r),ro=r.mode==='grow'&&growRoles&&gSpareDay&&r.cfg.order?.fish?.length&&(sd||gSpare(r)<=0)?growRoles(r):null,isOrd=k=>!ro||['need','bonus','promise'].includes(ro[k]?.kind);
  if(r.coachStep===1&&!(r.noRefill&&r.stock<=3)){const f=r.fish.find((f,k)=>f.hunger>=0&&f.sulk<=0&&isOrd(k));if(f){urgent=f.hunger>=f.sp.peck;msg=urgent?tr(l.coachUrgent,{f:l.foods[f.type]}):tr(l.coachFirst,{c:l.colorA[f.type],m:String(f.type+1),f:l.foods[f.type]});}}
  else if(r.coachStep===2)msg=l.coachSecond;
  else if(r.intro>0&&!(PACE&&r.placeNote>0&&!gPlaceShown&&gRuleShown&&gRuleShown(r.introText())))msg=r.introText();/* human pace C1: a shown rule line gives the place rule its turn */
  else if(r.placeNote>0)msg=gPlaceMsg=tr(l.placeNow,{p:l.places[r.place]})+(r.mode==='grow'&&l.gPlaceRule?.[r.place]||l.placeRule[r.place]);/* aquarium-12: in Grow & Show the Kelp Current line is the same rule as its current hint *//* bar B: one line, at most 20 Han / 12 words */
  else{let u=null,sp=false;r.fish.forEach((f,k)=>{if(!(f.sulk<=0&&f.hunger>=f.sp.peck))return;if(!isOrd(k)){if(ro[k]?.kind==='spare')sp=true;return;}if(!u||f.hunger-f.sp.peck>u.hunger-u.sp.peck)u=f;});
   if(u&&!(r.noRefill&&r.stock<=0)){msg=tr(l.coachUrgent,{f:l.foods[u.type]});urgent=true;}else if(sp&&r.stock>3)msg=sd?l.gSpareHungry:l.gSpareNoFood;else if(r.stock<=3)msg=r.noRefill?(r.stock<=0?l.gFoodOut:l.gFoodLow):l.coachLow;}
 }
 const coach=$('coach');if(coach.textContent!==msg)coach.textContent=msg;coach.classList.toggle('urgent',urgent);
 fireHooks('hud',r);
}
function staticText(){
 const l=L();$('paTitle').textContent=l.title;$('home').textContent=l.home;$('credit').textContent=l.credit;
 document.querySelectorAll('.food').forEach(b=>{const i=Number(b.dataset.food);if(FOOD_ART[i]&&!b.querySelector('.food-art'))b.prepend(h('img',{class:'food-art',src:FOOD_ART[i],alt:'',width:22,height:22}));b.querySelector('.food-label').textContent=l.foods[i];b.setAttribute('aria-label',l.foods[i]+' ('+(i+1)+')');});
 $('restart').textContent=l.restart;$('pause').removeAttribute('aria-label');pauseLabel();document.querySelector('meta[name="description"]')?.setAttribute('content',l.metaDesc);
 canvas.setAttribute('aria-label',l.tankLabel);document.querySelector('.shell').setAttribute('aria-label',l.title);document.querySelector('.tray').setAttribute('aria-label',l.foodGroup);
}
function choose(c){choice=c;document.querySelectorAll('.food').forEach(b=>{const on=Number(b.dataset.food)===c;b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on));});}

// ---------- screens ----------
const overlay=$('overlay');
let screen=null;
function h(tag,attrs={},...kids){const e=document.createElement(tag);for(const[k,v]of Object.entries(attrs)){if(k==='on')e.addEventListener('click',v);else if(k==='class')e.className=v;else if(v!==false&&v!=null)e.setAttribute(k,v===true?'':v);}for(const k of kids.flat())if(k!=null&&k!==false)e.append(k.nodeType?k:document.createTextNode(String(k)));return e;}
function fishPortrait(type,met){
 if(!met)return h('div',{class:'who','aria-hidden':'true'},'?');
 // The tank's own paintFish() at its usual size, into a small canvas.
 const c=h('canvas',{width:160,height:92,'aria-hidden':'true'}),x=c.getContext('2d');x.scale(2,2);
 const keep=ctx;try{ctxSwap(x);paintFish({type,x:46,y:24,vx:1,size:28,wait:1,blink:0,eatFlash:0});}finally{ctxSwap(keep);}
 return c;
}
// The result card takes focus on its title, so a Space still held from play can't press Next or Try again unseen.
// Misclick guard: a screen with guard:true (result cards) shows while the player may still be tapping the tank, so its
// buttons stay disabled (dimmed) for GUARD_MS, also across re-renders (language switch), then take taps and keys.
const GUARD_MS=700;let guardUntil=0,guardTimer=0;
function guardCard(){const g=!!screen?.guard,on=g&&performance.now()<guardUntil;overlay.classList.toggle('res',g);
 overlay.querySelectorAll('button').forEach(b=>{if(on&&!b.disabled){b.disabled=true;b.dataset.guard='1';b.classList.add('guarded');}else if(!on&&b.dataset.guard){b.disabled=false;delete b.dataset.guard;b.classList.remove('guarded');}});}
function guardTick(){const left=guardUntil-performance.now();if(left>0){guardTimer=setTimeout(guardTick,left+5);return;}guardCard();}
new MutationObserver(()=>{if(screen?.guard&&performance.now()<guardUntil)guardCard();}).observe(overlay,{childList:true,subtree:true});
// Scene music (studio-music.js switchScene): the classic journey's festival ending and a cleared Grow & Show Day 12 =
// festival; Mina's story cards and Grow & Show showcase results = story; the tank by its place while a day runs (still
// water = tank, current / shy shallows / big tide = currents); everything else (maps, album, the classic journey, Open
// Tank and Daily Tide result cards) = the journey map track.
// Screens defined further down may not exist yet while the page boots, hence the try.
function musicScene(){try{
 const s=screen;
 if(s&&s===resultScreen)return result?.ending==='festival'?'festival':'menu';
 if(s&&s===growResultScreen)return run?.cfg?.finale&&result?.stars>0?'festival':'story';
 if(s&&s===growTaleScreen)return 'story';
 if(run&&!run.ended&&(state==='playing'||s===pauseScreen||s===confirmScreen))return run.place>0?'currents':'tank';
}catch(e){}return 'menu';}
function musicFollow(){try{window.MorrowwishMusic?.switchScene?.(musicScene());}catch(e){}}
function show(s){screen=s;overlay.hidden=false;growUi(!!s.grow||(!!run&&run.mode==='grow'&&!run.ended));if(s.guard&&!s.noGuard?.()){guardUntil=performance.now()+GUARD_MS;clearTimeout(guardTimer);guardTimer=setTimeout(guardTick,GUARD_MS+5);}
 s.render();guardCard();overlay.scrollTop=0;overlay.querySelector(s.guard||s===resultScreen?'h2':'.play,button:not([disabled])')?.focus({preventScroll:true});musicFollow();}
function hide(){if(screen&&PACE)gQuietUntil=Math.max(gQuietUntil,performance.now()+600);/* human pace A5 */overlay.hidden=true;screen=null;growUi(!!run&&run.mode==='grow');musicFollow();}
// Grow & Show screens and runs hide the classic-only HUD bits (mood, score/best) and relabel the rest (see the days hud hook).
function growUi(on){if(document.body.classList.contains('grow-ui')===on)return;document.body.classList.toggle('grow-ui',on);hud();}
const starText=n=>tr(L().starsOf,{n});
const menuScreen={render(){
 const l=L(),u=unlockedDay(),cleared=dayStars(DAYS.length-1)>0,d=DAYS[u],ex=extrasUnlocked();
 overlay.replaceChildren(h('div',{class:'card'},
  endingPicture('menu'),
  h('div',{class:'kicker'},l.menuKicker),h('h2',{},l.menuTitle),h('p',{},l.menuLead),
  h('p',{class:'small'},tr(l.next,{d:u+1,p:l.places[d.place]})+' · '+tr(l.goalLine,{g:d.goal,t:d.time})),
  h('div',{class:'actions'},h('button',{class:'play',id:'start',type:'button',on:()=>startDay(u)},tr(cleared&&u===DAYS.length-1?l.replayAll:l.startDay,{d:u+1}))),
  h('div',{class:'map'},...[0,1,2,3].map(pi=>h('div',{class:'place'},h('h3',{},l.places[pi]),...DAYS.map((dd,di)=>dd.place!==pi?null:
   h('button',{class:'day'+(di===u?' next':''),type:'button',disabled:di>u,'aria-label':tr(l.day,{d:di+1})+' · '+dayStars(di)+'/3',on:()=>startDay(di)},h('span',{},tr(l.day,{d:di+1})),h('span',{class:'ds'},dayStars(di)+'/3')))))),
  h('p',{class:'small'},tr(l.starsTotal,{n:totalStars()})+' · '+tr(l.shellsHave,{n:save.shells})),
  ...collectHooks('menu'),
  h('div',{class:'modes'},
   h('button',{class:'ghost',type:'button',id:'openBtn',disabled:!ex,title:ex?l.openLead:l.locked,on:()=>startMode('open')},l.open),
   h('button',{class:'ghost',type:'button',id:'dailyBtn',disabled:!ex,title:ex?l.dailyLead:l.locked,on:()=>startMode('daily')},l.daily),
   h('button',{class:'ghost',type:'button',id:'logBtn',on:()=>show(logScreen)},l.logbook)),
  !ex?h('p',{class:'small'},l.locked+' · '+l.open+' / '+l.daily):null));
}};
const logScreen={render(){
 const l=L();overlay.replaceChildren(h('div',{class:'card'},h('div',{class:'kicker'},tr(l.starsTotal,{n:totalStars()})),h('h2',{},l.codexTitle),
  h('div',{class:'codex'},...KINDS.map((k,t)=>{const met=save.met.includes(k);return h('div',{class:met?'':'unknown'},fishPortrait(t,met),h('div',{},h('b',{},met?l.fish[t][0]:'?'),h('span',{},met?l.fish[t][1]:l.codexUnknown)));})),
  h('ul',{class:'checks'},...l.places.map((p,i)=>h('li',{},h('b',{},p+' · '),h('span',{},l.placeRule[i])))),
  ...collectHooks('logbook'),
  h('p',{class:'small'},tr(l.bestOpen,{n:save.open||0})+' · '+tr(l.bestDaily,{n:save.daily?.date===today()?save.daily.best:0})),
  h('div',{class:'actions'},h('button',{class:'play',type:'button',on:()=>show(menuScreen)},l.btnBack))));
}};
const pauseScreen={render(){const l=L();overlay.replaceChildren(h('div',{class:'card pause-card'},h('div',{class:'kicker'},l.paused),h('h2',{},runTitle()),h('p',{},l.pausedLead),
 h('div',{class:'actions'},h('button',{class:'play',type:'button',id:'resume',on:resume},l.btnResume),h('button',{class:'ghost',type:'button',on:()=>{const m=run?.mode;state='menu';run=null;show(homeFor(m));hud();pauseLabel();}},l.btnMap))));}};
const confirmScreen={render(){const l=L();overlay.replaceChildren(h('div',{class:'card'},h('h2',{},runTitle()),h('p',{},l.confirm),
 h('div',{class:'actions'},h('button',{class:'play',type:'button',id:'confirmYes',on:()=>{metric('game_retry');restartRun();}},l.btnRestartYes),h('button',{class:'ghost',type:'button',on:()=>confirmFromPause?show(pauseScreen):resume()},l.btnNo))));}};
let result=null;
const resultScreen={render(){
 const l=L(),r=result,actions=[],last=r.index>=DAYS.length-1;
 if(r.mode==='day'){
  if(r.stars>0&&!last)actions.push(h('button',{class:'play',type:'button',id:'next',on:()=>startDay(r.index+1)},l.btnNext));
  actions.push(h('button',{class:r.stars>0&&!last?'ghost':'play',type:'button',id:'retry',on:()=>{metric('game_retry');startDay(r.index);}},l.btnRetry));
 }else actions.push(h('button',{class:'play',type:'button',id:'retry',on:()=>{metric('game_retry');startMode(r.mode);}},l.btnRetry));
 actions.push(h('button',{class:'ghost',type:'button',id:'toMap',on:()=>show(menuScreen)},l.btnMap));
 const failed=r.mode==='day'&&r.stars===0;
 const title=r.mode==='open'?l.openEnd:r.mode==='daily'&&r.reason==='time'?l.dailyEnd:r.reason==='water'?l.failWater:r.reason==='hearts'?l.failHearts:failed?l.failTime:r.festival&&r.stars===3?l.festivalTitle:last&&r.stars>0?l.journeyTitle:l.clearTitle;
 const checks=r.mode==='open'?[]:[[tr(l.star1,{g:r.goal}),r.c1],[l.star2,r.c2],[l.third[r.third],r.c3]];
 overlay.replaceChildren(h('div',{class:'card'},
  endingPicture(r.ending),
  h('div',{class:'kicker'},runTitle(r)),h('h2',{tabindex:'-1'},title),
  h('div',{class:'actions'},...actions),
  r.mode!=='open'?h('div',{class:'stars'},starText(r.stars)):null,
  h('div',{class:'stats'},h('div',{},h('small',{},l.resScore),h('b',{},r.score)),h('div',{},h('small',{},l.resFed),h('b',{},r.mode==='open'?r.fed:r.fed+'/'+r.goal)),h('div',{},h('small',{},l.resCombo),h('b',{},'×'+r.maxCombo))),
  h('p',{class:'small shells-won'},tr(l.shellsWon,{n:r.shells})+' · '+tr(l.shellsHave,{n:save.shells})),
  ...collectHooks('result',r),
  r.newBest?h('p',{class:'small'},l.newBest):null,
  checks.length?h('ul',{class:'checks'},...checks.map(([t,ok])=>h('li',{class:ok?'done':''},h('span',{class:'mark'},ok?L().done:L().notYet),h('span',{},t)))):null,
  r.reason!=='time'||failed?h('p',{},r.drySulks>0&&r.reason==='hearts'?l.failHintFood:r.wasted===0?l.failHintSulk:l.failHint):null,
  r.festival&&r.stars===3?h('p',{},l.festivalText):last&&r.stars>0?h('p',{},l.journeyText):null));
}};
resultScreen.guard=true;
function runTitle(r=run){const l=L();if(!r)return'';if(r.mode==='open')return l.open+' · '+l.places[r.place];if(r.mode==='daily')return l.daily+' · '+l.places[r.place];return tr(l.day,{d:r.index+1})+' · '+l.places[DAYS[r.index].place];}

// ---------- flow ----------
function begin(){window.MorrowwishAudio?.start?.();state='playing';pauseLabel();reticle.x=W/2;reticle.y=H/2;reticle.show=false;hide();canvas.focus({preventScroll:true});previous=performance.now();coachTimer=0;
 const r=run,fresh=r.mode==='day'&&r.index>0&&r.cfg.fish.some(k=>NEW_IN[k]===r.index),sameplace=r.mode==='day'&&r.index>0&&DAYS[r.index].place===DAYS[r.index-1].place;
 r.intro=r.coachStep?0:4;r.patience=(r.mode==='daily'?1:patienceFor())*(r.cfg.patience||1);if(r.cfg.settle)r.settle=Math.min(r.settle,r.cfg.settle);// cfg.patience/settle: a crowded Grow & Show day sulks later and clears sooner
 r.introText=()=>{const l=L();return fresh?l.fish[2][0]+' — '+l.fish[2][1]:sameplace?(r.cfg.current&&!DAYS[r.index-1].current?l.currentBack+' ':'')+tr(l.goalLine,{g:r.cfg.goal,t:r.cfg.time})+' · '+l.third[r.cfg.third]+(r.cfg.festival?' · '+l.saveFood:''):r.mode==='day'?l.placeRule[DAYS[r.index].place]:r.mode==='open'?l.openLead:l.dailyLead;};
 metric('game_start',{lang});hud();
}
function startDay(i){newRun('day',i);persist();choose(0);begin();}
function startMode(m){if(!extrasUnlocked())return;newRun(m,0);persist();choose(0);begin();}
function startGrow(i){newRun('grow',i);persist();choose(0);begin();}
function restartRun(){const r=run;if(r.mode==='day')startDay(r.index);else if(r.mode==='grow')startGrow(r.index);else startMode(r.mode);}
function pauseLabel(){const l=L(),t=state==='paused'?l.resume:l.pause,b=$('pause');if(b.textContent!==t){b.textContent=t;b.title=t;}}
function pause(){if(state!=='playing')return;state='paused';pacePause();show(pauseScreen);pauseLabel();}
function resume(){if(!run||run.ended){show(homeFor(run?.mode));return;}state='playing';paceResume();pauseLabel();hide();canvas.focus({preventScroll:true});previous=performance.now();}
let confirmFromPause=false;
function askRestart(){if(state==='playing'){confirmFromPause=false;state='paused';pacePause();show(confirmScreen);pauseLabel();}else if(state==='paused'&&run&&screen!==confirmScreen){confirmFromPause=screen===pauseScreen;show(confirmScreen);}}
function end(reason){
 const r=run;if(r.ended)return;
 if(r.mode==='grow'&&growEnd){r.ended=true;r.reason=reason;state='result';growEnd(r,reason);return;}
 r.ended=true;r.reason=reason;state='result';
 const goal=r.cfg.goal,c1=reason==='time'&&r.fed>=goal,c2=c1&&r.water>=70;
 const thirdOk={nosulk:r.sulks===0,quick6:r.quick>=6,combo5:r.maxCombo>=5,water90:r.water>=90,nowaste:r.wasted===0}[r.cfg.third];
 const c3=c1&&!!thirdOk,st=r.mode==='open'?0:(c1?1:0)+(c2?1:0)+(c3?1:0);
 const ctxBest=r.mode==='day'?fin(save.days[r.index+1]?.best):r.mode==='open'?fin(save.open):save.daily?.date===r.cfg.daily?fin(save.daily.best):0;// A failed Day or Daily Tide run is neither recorded nor called a best; Open Tank always ends, so every run counts.
 const failedRun=r.mode==='day'?st===0:r.mode==='daily'&&reason!=='time',record=!failedRun&&r.score>0;
 r.newBest=record&&r.score>ctxBest;
 if(r.mode==='day'){const prev=fin(save.days[r.index+1]?.best);save.days[r.index+1]={stars:Math.max(dayStars(r.index),st),best:record?Math.max(prev,r.score):prev};}
 if(r.mode==='open')save.open=Math.max(save.open||0,r.score);
 if(r.mode==='daily'){if(save.daily?.date!==r.cfg.daily)save.daily={date:r.cfg.daily,best:0};if(record)save.daily.best=Math.max(fin(save.daily.best),r.score);}
 if(record&&r.score>best)best=r.score;
 // Stars pay a shell bonus; earned shells are kept even when the day fails.
 addShells(st*5);fireHooks('end',r,st,reason);save.shells+=r.shells;
 persist();
 // Same event names, keys and value sets as the public trial's game_complete.
 const ending=r.mode!=='day'?'calm':st===0?'rest':r.cfg.festival&&st===3?'festival':st>=2?'clear':'friends';
 const grade=r.mode==='open'?(r.score>=1500?'S':r.score>=800?'A':r.score>=300?'B':'C'):['D','B','A','S'][st];
 result={shells:r.shells,drySulks:r.drySulks||0,wasted:r.wasted,mode:r.mode,index:r.index,place:r.place,stars:st,c1,c2,c3,goal,third:r.cfg.third,score:r.score,fed:r.fed,maxCombo:r.maxCombo,reason,newBest:r.newBest,festival:!!r.cfg.festival,ending};
 metric('game_complete',{score:r.score,best,grade,fed:r.fed,maxCombo:r.maxCombo,quality:Math.round(r.water),duration:Math.round(r.t),reason:reason==='water'?'dirty':'time',ending});
 sfx(st>0||r.mode!=='day'&&reason==='time'?'aq_clear':'aq_fail',st);
 hud();show(resultScreen);
}

// ---------- loop ----------
function animate(now){
 const raw=Math.min(.05,Math.max(0,(now-previous)/1000||0));previous=now;
 if(state==='playing'&&run){let left=raw*SPEED;while(left>1e-6){const dt=Math.min(1/60,left);left-=dt;update(dt);if(state!=='playing')break;}
  if(run&&run.intro>0)run.intro-=raw;}
 else{elapsed+=Math.min(raw,.015);if(!run)idle(raw);}
 ambient(raw);render();if(state==='playing')hud();
 requestAnimationFrame(animate);
}

// ---------- input ----------
canvas.addEventListener('pointerdown',e=>{if(state!=='playing')return;e.preventDefault();const b=canvas.getBoundingClientRect();const x=cap(e.clientX-b.left,8,W-8),y=cap(e.clientY-b.top,8,sandY()-8);reticle.x=x;reticle.y=y;reticle.show=false;drop(x,y);});
document.querySelectorAll('.food').forEach(b=>b.addEventListener('click',()=>{const i=Number(b.dataset.food);if(vetoed('pick',i))return;choose(i);sfx('aq_pick',i);}));
$('pause').addEventListener('click',()=>state==='playing'?pause():state==='paused'?resume():null);
$('restart').addEventListener('click',askRestart);
window.addEventListener('keydown',e=>{
 if(e.target.closest?.('input,textarea,select,[contenteditable],[role="dialog"],.mw-mini-aqua-top'))return;
 // Game keys act from the tank, the page or a food button; other links and buttons keep their keys. P/Esc also work on the overlay cards.
 const game=e.target===document.body||e.target===canvas||!!e.target.closest?.('.food');
 if((e.key==='p'||e.key==='P'||e.key==='Escape')&&(game||e.target.closest?.('#overlay'))){if(state==='playing')pause();else if(state==='paused'&&screen===pauseScreen)resume();return;}
 if(!game)return;
 if(['1','2','3'].includes(e.key)){const i=Number(e.key)-1;if(!vetoed('pick',i))choose(i);return;}
 if(state!=='playing')return;
 if(e.key==='f'||e.key==='F'){feastToggle();return;}
 const step=e.shiftKey?40:16,k={ArrowLeft:[-step,0],ArrowRight:[step,0],ArrowUp:[0,-step],ArrowDown:[0,step]}[e.key];
 if(k){e.preventDefault();reticle.show=true;reticle.x=cap(reticle.x+k[0],8,W-8);reticle.y=cap(reticle.y+k[1],8,sandY()-8);return;}
 // Space/Enter drop at the aim; on a food button they keep the button's own action.
 if((e.key===' '||e.key==='Enter')&&!e.target.closest?.('button')){e.preventDefault();reticle.show=true;drop(reticle.x,reticle.y);}
});
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();previous=performance.now();});
window.addEventListener('blur',pause);
window.addEventListener('resize',size);
window.addEventListener('morrowwish-language-change',e=>{const n=e.detail?.lang==='en'?'en':'zh';if(n!==lang)setLang(n,true);});
// ======== grow: core (growth, overfeeding, trades) ========
// Grow runs only (run.mode==='grow'); classic Days, Open Tank and Daily Tide never see any of this.
//  Growth: every feed a fish eats is +1 growth; stage = stageOf(growth): Fry 0, Young at 2, Adult at 5, Rare at 9 feeds.
//   Its size eases to GROW_SIZE[stage] over about half a second (the public paintFish at another size).
//  Overfeeding: a full fish (not hungry, not sulking) that its own food lands on eats it anyway: no growth, the water is
//   fouled like wasted food (one sludge entry), the combo breaks. Wrong food is still ignored and sinks as waste.
//  Trades: run.cfg.trades a day (default 2). Trade arms, the next tank tap (or Space/Enter at the aim) on a fish within
//   ~40 px sends it away and a fry of the held food's colour swims in from the side. No food is used. T toggles.
// Saved nothing; run.ext.grow={trades,traded,armed,overfed,ups:[{type,stage,t}],log:[{out:{type,stage},in}]}.
Object.assign(T.en,{growTags:['Fry','Young','Adult','Rare'],growTagFmt:'{s} {n}/{m}',growRole:{need:' → {t}',ready:' · ready',spare:' · spare',bonus:' +shells → {t}',promise:' · ♥ keep happy for 3★'},growUp:['','Young!','Adult!','Rare!'],overfed:'Not hungry yet',
 tradeBtn:'Trade ({n})',tradeNone:'No trades left',tradeCancel:'Cancel trade',tradeAria:'Trade a fish for a fry ({n} left, key T)',
 tradeHow:'Tap a fish to trade it for {c} fry; Trade cancels',tradeMiss:'Tap a fish',tradeBye:'Bye!',tradeHi:'New fry!'});
Object.assign(T.zh,{growTags:['鱼苗','小鱼','成年','稀有'],growTagFmt:'{s} {n}/{m}',growRole:{need:' → {t}',ready:' · 够了',spare:' · 备用',bonus:' +贝壳 → {t}',promise:' · ♥ 闹了就没有第 3 星'},growUp:['','长大了！','成年了！','稀有！'],overfed:'还不饿',
 tradeBtn:'换鱼（{n}）',tradeNone:'换鱼次数用完了',tradeCancel:'取消换鱼',tradeAria:'把一条鱼换成鱼苗（还剩 {n} 次，T 键）',
 tradeHow:'点一条鱼，换成{c}鱼苗；再点“换鱼”取消',tradeMiss:'点在鱼身上',tradeBye:'再见！',tradeHi:'新鱼苗！'});
{
 const GC={trades:2,reach:40};
 const G=()=>run&&run.mode==='grow'&&run.ext.grow||null;
 const tradesLeft=g=>Math.max(0,g.trades-g.traded);
 if(DEBUG)growFixture=i=>({place:0,calm:1.3,fish:[{type:0,stage:0},{type:0,stage:1},{type:1,stage:0},{type:2,stage:2}],time:90,trades:2,visitor:0,bonus:'nosulk',goal:0,order:{fish:[],water:0}});
 hook('newRun',r=>{if(r.mode!=='grow')return;const n=Number(r.cfg.trades);
  r.ext.grow={trades:Number.isFinite(n)&&n>=0?Math.floor(n):GC.trades,traded:0,armed:false,overfed:0,ups:[],log:[]};});
 // Growth: one step per feed eaten.
 hook('fed',f=>{const g=G();if(!g)return;const was=f.stage||0;f.growth=(f.growth||0)+1;f.stage=stageOf(f.growth);
  if(f.stage>was){g.ups.push({type:f.type,stage:f.stage,t:run.t});addPop(f.x,f.y-f.size-38,L().growUp[f.stage]);sfx('aq_join');}});
 function overfeed(f,p){const r=run,g=r.ext.grow;g.overfed++;r.sludge.push(0);breakCombo();f.eatFlash=.28;if(gMud)gMud(r);
  addPop(f.x,f.y-f.size-12,r.ext.growDays&&r.index<=2?L().gWasteFull:L().overfed,true);sfx('aq_sludge');if(r.ext.growDays&&r.index<=2)hud();/* R1 H1: the cause at once, the ★3 HUD flips on this scoop */
  for(let i=0;i<7;i++)r.sparks.push({x:p.x,y:p.y,vx:rand(-38,38),vy:rand(-25,15),life:rand(.3,.65),r:rand(2,5),color:'#a5c3b3'});}
 hook('update',(dt,r)=>{const g=r.mode==='grow'&&r.ext.grow;if(!g||r.ended)return;
  for(const f of r.fish){const t=growSize(f);if(f.size!==t){f.size+=(t-f.size)*Math.min(1,dt*6);if(Math.abs(t-f.size)<.05)f.size=t;}}
  // A pellet still falling that lands on a full fish of its colour is eaten anyway (it never reaches the sand).
  for(let i=r.pellets.length-1;i>=0;i--){const p=r.pellets[i];if(p.feast||p.dead)continue;
   const f=r.fish.find(f=>!f.stray&&f.type===p.type&&f.hunger<0&&f.sulk<=0&&Math.hypot(f.x-p.x,f.y-p.y)<f.size*.85+7);
   if(f){r.pellets.splice(i,1);overfeed(f,p);}}
  // A full fish swims aside from a pellet of its colour sinking toward it (within 40 px of its mouth), so only a pellet
  // dropped right on it overfeeds it; one dropped beside it goes on to the hungry fish it was aimed at.
  for(const f of r.fish){if(f.hunger>=0||f.sulk>0||f.stray)continue;const reach=f.size*.85+7;let p=null,pd=reach+40;
   for(const q of r.pellets){if(q.feast||q.dead||q.type!==f.type||q.y>f.y+f.size*.5)continue;const d=Math.hypot(q.x-f.x,q.y-f.y);if(d<pd){pd=d;p=q;}}
   if(!p)continue;const ax=f.x>=p.x?1:-1;if((ax<0&&f.x<=44)||(ax>0&&f.x>=W-44))continue;
   f.x=cap(f.x+ax*Math.max(70,f.sp.speed*2)*dt,42,W-42);f.vx=ax*Math.max(Math.abs(f.vx),f.sp.speed*.5);}});
 // Trades.
 function tradeToggle(){const g=G();if(state!=='playing'||!g||run.ended)return false;
  if(g.armed)g.armed=false;else if(tradesLeft(g)>0)g.armed=true;else return false;
  sfx('aq_pick',choice);hud();return true;}
 function tradeFish(i){const r=run,g=r.ext.grow,old=r.fish[i];
  const nf=makeFish(choice,100+g.traded*10+i,true);nf.stage=0;nf.growth=0;nf.size=GROW_SIZE[0];
  nf.promise=!!old.promise;// a traded ♥ fish passes the promise (and its food) to the new fry
  r.fish[i]=nf;g.traded++;g.armed=false;g.log.push({out:{type:old.type,stage:old.stage||0},in:choice});meet(choice);
  addPop(old.x,old.y-old.size-12,L().tradeBye);addPop(nf.x,nf.y-34,L().tradeHi);sfx('aq_join');hud();}
 hook('drop',(x,y)=>{const g=G();if(!g||!g.armed)return;let best=-1,bd=Infinity;
  run.fish.forEach((f,i)=>{const d=Math.hypot(f.x-x,f.y-y);if(d<Math.max(GC.reach,f.size+8)&&d<bd){bd=d;best=i;}});
  if(best<0)addPop(x,y,L().tradeMiss,true);else tradeFish(best);return false;});
 const tradeBtn=h('button',{class:'trade-btn',id:'tradeBtn',type:'button',hidden:true,'aria-pressed':'false'});
 tradeBtn.addEventListener('click',()=>{if(tradeToggle())canvas.focus({preventScroll:true});});
 $('restart').before(tradeBtn);
 window.addEventListener('keydown',e=>{if(e.key!=='t'&&e.key!=='T')return;
  if(e.target.closest?.('input,textarea,select,[contenteditable],[role="dialog"],.mw-mini-aqua-top'))return;
  if(!(e.target===document.body||e.target===canvas||e.target.closest?.('.food,#tradeBtn')))return;
  if(tradeToggle())e.preventDefault();});
 // In grow runs the Trade button takes the place of the "Score · Best" text in the row under the tray.
 hook('hud',r=>{const g=G(),l=L(),on=!!g&&!r.ended&&(state==='playing'||state==='paused');
  const sc=$('score').parentElement;if(sc.hidden!==!!g)sc.hidden=!!g;if(tradeBtn.hidden!==!on)tradeBtn.hidden=!on;if(!on)return;
  const left=tradesLeft(g),t=g.armed?l.tradeCancel:left>0?tr(l.tradeBtn,{n:left}):l.tradeNone;
  if(tradeBtn.textContent!==t)tradeBtn.textContent=t;tradeBtn.disabled=!g.armed&&left<=0;
  tradeBtn.setAttribute('aria-pressed',String(g.armed));const al=tr(l.tradeAria,{n:left});if(tradeBtn.getAttribute('aria-label')!==al)tradeBtn.setAttribute('aria-label',al);
  if(g.armed&&state==='playing'){const coach=$('coach'),m=tr(l.tradeHow,{c:l.colorA[choice]});if(coach.textContent!==m)coach.textContent=m;coach.classList.remove('urgent');}});
 // Stage tags under each fish (the number label sits above it). Labels of fish over each other move a line apart.
 let lastTags=[],lastPlaced=[];
 const tagText=f=>{const l=L(),s=f.stage||0;return s>=3?l.growTags[3]:tr(l.growTagFmt,{s:l.growTags[s],n:f.growth||0,m:GROW_AT[s+1]});};
 // Each tag sits right under (or over) its own fish and nearer to it than to any other fish, so it can't be read as another
 // fish's. Order fish are placed first, then ready, then spare; when there is no clear spot a tag shortens ("3/5 → Adult"),
 // and a spare's tag is left out rather than pushed onto a neighbour. Text only: nothing new is drawn.
 hook('draw',c=>{lastTags=[];if(!G())return;c.save();c.font='800 12px ui-rounded,system-ui,sans-serif';c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';c.lineWidth=3;c.strokeStyle='#073b45';
  const placed=[],cols=['#cfe3ff','#ffffff','#ffe08a','#ffd1f0'],fs=run.fish;
  const roles=growRoles&&run.cfg.order?.fish?.length?growRoles(run):null,rc={need:'#ffd86b',ready:'#a8f0c0',spare:'#9db5b8',bonus:'#ffc2ec',promise:'#ff9fb8'},l=L(),pri={need:0,bonus:1,promise:1,ready:1,spare:2};
  const nearest=(x,y,k)=>{const d=Math.hypot(fs[k].x-x,fs[k].y-y);return fs.every((g,j)=>j===k||Math.hypot(g.x-x,g.y-y)>d);};
  // free: clear of every tag/pop already placed and off every other fish's body (so a tag never sits on a neighbour)
  const onBody=(x,y,hw,k)=>fs.some((g,j)=>j!==k&&Math.abs(g.x-x)<hw+g.size*.8&&Math.abs(g.y-y)<g.size*.45+6);
  // and off every hunger bubble on show (drawn by the shared fish art about size+10 px above the fish, its number to the right)
  const bub=fs.map(f=>f.wait===0?{x:f.x+8,y:f.y-f.size-10,hw:28}:null).filter(Boolean);
  const free=(x,y,hw,k)=>!placed.some(q=>Math.abs(q.x-x)<q.hw+hw&&Math.abs(q.y-y)<13)&&!bub.some(b=>Math.abs(b.x-x)<b.hw+hw&&Math.abs(b.y-y)<20)&&(k==null||!onBody(x,y,hw,k));
  const gCd=gOneCd(run,fs,roles),gTk=gTeachK(run);
  // A fish's pop ("Hungry! Algae!", "Young!", "Sulking") follows its fish: full strength for readS(text), then a POP_FADE fade (human pace).
  // It is placed before the tags, so it always shows: the first spot clear of hunger bubbles and other fish (above the fish, higher, then
  // beside), else the first one inside the tank; the tags then keep off it.
  const now=performance.now();if(state==='paused'&&gDrawAt)for(const q of gPops)q.t0+=now-gDrawAt;gDrawAt=now;/* paused: a fish's pop keeps its time */
  gPops=gPops.filter(q=>now-q.t0<q.life+(PACE?POP_FADE:0)&&fs.includes(q.f));lastPops=[];c.font='900 14px ui-rounded,system-ui,sans-serif';
  for(const q of gPops){const f=q.f,k=fs.indexOf(f),el=now-q.t0,hw=c.measureText(q.text).width/2+4,cx=cap(f.x,hw,W-hw),up=Math.min(1,el/(q.life+POP_FADE))*12;
   const spots=[[cx,f.y-f.size*.75-28-up],[cx,f.y-f.size*.75-44-up],[cx,f.y+f.size*.6+28],[cap(f.x+f.size+hw,hw,W-hw),f.y-14],[cap(f.x-f.size-hw,hw,W-hw),f.y-14]].map(([x,y])=>[x,cap(y,10,H-9)]);
   const band=([x,y])=>!PACE&&now-gWideLive<900&&y<top()+4,offBub=([x,y])=>!bub.some(b=>Math.abs(b.x-x)<b.hw+hw&&Math.abs(b.y-y)<20),[x,y]=spots.find(p=>free(p[0],p[1],hw,k)&&!band(p))||spots.find(p=>offBub(p)&&!band(p))||spots[0];/* never over a hunger bubble when another spot is off it */
   placed.push({x,y,hw,k,pop:true});c.globalAlpha=el<q.life?1:Math.max(0,1-(el-q.life)/POP_FADE);c.strokeText(q.text,x,y);c.fillStyle=q.bad?'#ffc4af':'#ffdfa1';c.fillText(q.text,x,y);c.globalAlpha=1;
   lastPops.push({t:q.text,k,x:Math.round(x),y:Math.round(y),hw:Math.round(hw),t0:q.t0,life:q.life,id:f.id});}/* t0/life/id: the pop's own timer and its fish, for the pace test (debug state only) */
  c.font='800 12px ui-rounded,system-ui,sans-serif';
  for(const k of fs.map((_,k)=>k).sort((a,b)=>(roles?pri[roles[a].kind]:1)-(roles?pri[roles[b].kind]:1))){if(k===gTk)continue;/* the taught fish's label sits on it */const f=fs[k],ro=roles&&roles[k];
   const role=ro?tr(l.growRole[ro.kind],{t:l.growTags[ro.target]}):'',s0=f.stage||0,nm=tr(l.growTagFmt,{s:'',n:f.growth||0,m:GROW_AT[ro&&ro.target>0?ro.target:Math.min(3,s0+1)]}).trim();
   // r4 #3: short tags on the fish that matter (order, ★, ♥, ready); a spare has none unless it is rare
   // E f38b1837 #2: a fish with no bubble says when it comes (a sulking one, how long it sulks), without a tap
   // aquarium-8 #1/#2/#6 (E e66cf41e): a tag's countdown is the fish's real timer, an event fish says what it waits for, one countdown on screen
   const wait=run.ext.growDays&&ro&&ro.kind!=='ready'&&ro.kind!=='spare'?(gBubN(run,f)===-1?'':/* director 12:18Z: 订单备齐后冒泡 is a rule, said by the coach; the tag keeps +贝壳 0/2 */gCd&&gCd.k===k?' · '+(gCd.kind==='pre'?tr(l.gPreSulk,{n:gCd.n}):tr(l.gBubIn,{n:gCd.n})):f.sulk>0?' · '+l.gSulking:''):'';
   const full=f.stray&&run.ext.growDays?(run.t<(run.ext.growDays.strayTold??1e9)?l.gStrayTag:l.gStrayShort):(!ro?tagText(f):ro.kind==='need'?nm+role+gWhoTag(run,f)+gPairTag(run,f,roles):ro.kind==='bonus'?l.gBonusTag+' '+nm:ro.kind==='promise'?'♥ '+nm:gSpareDay&&gSpareDay(run)&&ro.kind==='spare'?l.gNoOrderTag:s0>=3&&ro.kind!=='ready'?l.growTags[3]:'')+wait+(gSpareDay&&gSpareDay(run)&&ro&&ro.kind==='need'&&f.hunger<0&&f.sulk<=0&&!(gCd&&gCd.k===k)?' · '+l.gFullTag:'');
   const short=full;
   lastTags[k]=full;let done=false;
   for(const t of [full,short]){if(!t)continue;const hw=c.measureText(t).width/2+4,cx=cap(f.x,hw,W-hw),side=f.size*.9+hw;
    for(const [x,y] of [[cx,cap(f.y+f.size*.6+12,10,H-9)],[cx,cap(f.y-f.size*.75-12,10,H-9)],[cap(f.x+side,hw,W-hw),f.y],[cap(f.x-side,hw,W-hw),f.y]]){
     if(!free(x,y,hw,k)||!nearest(x,y,k))continue;placed.push({x,y,hw,k});c.strokeText(t,x,y);c.fillStyle=ro?rc[ro.kind]:cols[s0];c.fillText(t,x,y);done=true;break;}
    if(done)break;}
   // An order fish always keeps its tag: with no clear spot it goes on the fish itself, which no neighbour is nearer to.
   // Stacked a line (14 px) at a time off its fish until it clears every tag already placed (and a hunger bubble if it can).
   if(!done&&ro&&(ro.kind==='need'||ro.kind==='promise'||ro.kind==='bonus'||f.stray)&&short){const t=short,hw=c.measureText(t).width/2+4,x=cap(f.x,hw,W-hw),ys=[0,-14,14,-28,28,-42,42,-56,56].map(d=>cap(f.y+d,10,H-9));
    const clear=y=>!placed.some(q=>Math.abs(q.x-x)<q.hw+hw&&Math.abs(q.y-y)<13);const y=ys.find(y=>free(x,y,hw))??ys.find(clear)??f.y;placed.push({x,y,hw,k});c.strokeText(t,x,y);c.fillStyle=rc[ro.kind];c.fillText(t,x,y);}}
  lastPlaced=placed.filter(q=>!q.pop).map(q=>({k:q.k,x:Math.round(q.x),y:Math.round(q.y),hw:Math.round(q.hw)}));gPlacedNow=placed.map(q=>({k:q.k,x:Math.round(q.x),y:Math.round(q.y),hw:Math.round(q.hw)}));lastBub=bub.map(b=>({x:Math.round(b.x),y:Math.round(b.y),hw:b.hw}));
  c.restore();});
 // addPop's fish pops in a grow run: tie the pop to the fish it was raised over (within 70 px), else leave it to the tank.
 let gPops=[],lastPops=[],lastBub=[];
 growPopFish=(x,y)=>{const fs=run.fish;let k=-1,d=70;fs.forEach((f,i)=>{const e=Math.hypot(f.x-x,f.y-f.size-y);if(e<d){d=e;k=i;}});return k<0?null:fs[k];};
 growPopAt=(f,text,bad,life)=>{if(!run||!run.fish.includes(f))return false;gPops=gPops.filter(q=>q.f!==f);gPops.push({f,text,bad,t0:performance.now(),life});return true;};
 hook('newRun',()=>{gPops=[];lastPops=[];gCallQ=[];gCallEnd=0;gPausedAt=0;gPlaceShown=false;tank.querySelectorAll('.pop').forEach(e=>{clearTimeout(e._t1);clearTimeout(e._t2);e.remove();});});/* pops frozen by a pause then Restart or Map go */// scorer C 06a9cb01: the Day 2 'Adult!' pop was still up on Day 3's first frame; a new day drops queued pops
 if(DEBUG)window.__PA_FEAT__=Object.assign(window.__PA_FEAT__||{},{growCore:{
  start:i=>{startGrow(i||0);return true;},
  hungry:i=>{const f=run?.fish[i];if(!f)return false;f.content=0;f.hunger=0;f.sulk=0;f.warned=false;return true;},
  full:i=>{const f=run?.fish[i];if(!f)return false;f.hunger=-1;f.content=999;f.sulk=0;return true;},
  setStage:(i,s)=>{const f=run?.fish[i];if(!f||!G())return false;s=cap(Math.floor(s),0,3);f.stage=s;f.growth=GROW_AT[s];f.size=GROW_SIZE[s];return true;},
  moveTo:(i,x,y)=>{const f=run?.fish[i];if(!f)return false;f.x=x;f.y=y;f.vx=0;f.vy=0;return true;},
  feedFish:i=>{const f=run?.fish[i];if(!f||state!=='playing')return false;feed(f,{x:f.x,y:f.y,type:f.type});return true;},
  trade:()=>tradeToggle(),
  state:()=>{const g=G();return {armed:!!g&&g.armed,trades:g?g.trades:0,traded:g?g.traded:0,left:g?tradesLeft(g):0,overfed:g?g.overfed:0,
   streak:run?run.streak:0,combo:run?run.combo:0,sludge:run?run.sludge.length:0,tags:[...lastTags],placed:lastPlaced.map(q=>({...q})),pops:lastPops.map(q=>({...q})),fish:run?run.fish.map(f=>f.id):[],bubbles:lastBub.map(q=>({...q})),teach:typeof lastTeach==='undefined'?null:lastTeach};}}});
}
// ======== end grow: core ========
// ======== grow: days (visitors, orders, stars, map, album, unlocks) ========
// Grow & Show days. 12 days, 4 places x 3, each with a visitor and an order: {fish:[{type,stage,n}],water}. At the bell:
// 1 star = order filled (fish at the stage or higher, by colour; water mark if any); 2 = and water >= 70%; 3 = and a clean
// clear (no food swap, no broken promise). From Day 3 the day's bonus pays G_BONUS_SHELLS more, never a star. Hearts 0 or water 0 = 0 stars. Saved as save.x.grow={days:[12 x 0-3 best stars],album:['type-stage-place']},
// checked on every read. Unlocks: Day n+1 needs Day n cleared; Kelp Current needs 2 album entries, Shy Shallows 5, Spring
// Tide 9. Pink fish appear from Day 4. Grow runs bank their shells (plus 5 per star) here; classic end() never sees them.
const G_GATE=[0,2,5,9],G_SPARE=15,G_ALBUM=[];for(let p=0;p<4;p++)for(let t=0;t<3;t++)for(const s of [2,3])G_ALBUM.push(t+'-'+s+'-'+p);
const fy=(type,stage=0,growth)=>growth==null?{type,stage}:{type,stage,growth},ord=(...a)=>a.map(([n,type,stage])=>({n,type,stage}));
// time: 70 s a day (75 on the Day 12 finale): at 80-90 s a good player showed at half the clock and never met the rush.
// visitor: 0 Mina, 1 Mr Hale, 2 Granny Pearl, 3 Teo, 4 Lin, 5 Ivy. bonus: nosulk | spare (filled with 15 s left) | water90 | rare.
const G_DAYS=[
 {visitor:0,fish:[fy(0,1,4),fy(0),fy(1),fy(1,1)],order:{fish:ord([2,0,2])},time:70,calm:1.4,trades:2,bonus:null,food:14},// food 18; one orange starts at Young 4/5, so the first bite gives Adult! and a feed-everyone player still fills the order (1 star)
 {visitor:1,fish:[fy(1,1),fy(0,0,1),fy(1)],order:{fish:ord([1,1,2],[1,0,2])},time:90,calm:1.35,trades:2,bonus:null,food:12},// Day 2 (B2/B3): the clock is the one new thing; 6 bites fill the order, the ★ fry needs 2 more late in the day
 {visitor:2,fish:[fy(0,1),fy(1,1),fy(2),fy(0)],order:{fish:ord([1,0,2],[1,1,2])},time:90,calm:1.35,trades:2,bonus:'grow',food:10},// Day 3: the ★ bonus is the one new thing (a plankton fry that grows late for +10 shells)
 {visitor:3,fish:[fy(1,1),fy(1),fy(0,1,3),fy(0),fy(2)],order:{fish:ord([2,1,2],[1,2,2])},time:90,calm:1.4,trades:2,bonus:'grow'},// first-play A4: Day 4's one new rule is the Kelp Current; 90 s as Days 2-3, the Day 3 +shells bonus (board picks drop it), no rare (first on Day 6's order, Day 7's bonus), no helper shop (Day 5+)
 {visitor:4,fish:[fy(2),fy(0,1),fy(1,1),fy(1),fy(0),fy(2,1)],order:{fish:ord([2,2,2],[1,0,2]),water:75},time:70,calm:1.45,trades:2,bonus:'grow',food:24},// food 24; bonus 'spare': with six fish on a budget no player kept them all from sulking
 {visitor:5,fish:[fy(1,1),fy(0),fy(2),fy(2),fy(0,1),fy(0,1)],order:{fish:ord([1,1,3],[2,2,2])},time:70,calm:1.45,patience:1.3,trades:3,bonus:'grow',current:20,food:40},// food 40, patience 1.3, current 20, bonus water-90, one green swapped for an orange fry: with the 15-s-spare bonus and twin greens, never feeding spares out-scored attentive play
 {visitor:0,fish:[fy(0,1),fy(0),fy(2),fy(2,1),fy(1,2,7),fy(1)],order:{fish:ord([2,0,2],[2,2,2])},time:70,calm:1.35,patience:1.6,settle:16,trades:2,bonus:'rare',food:25,twist:{kind:'delivery',at:35,food:8}},// food 25 = 17 now + 8 delivered at 35 s; settle 16 and patience 1.6 (shy fish miss pellets, which cloud the water): ration the start, then spend on spares and the rare bonus
 {visitor:2,fish:[fy(2,1),fy(2),fy(1,1),fy(0,1),fy(0)],order:{fish:ord([1,2,3],[1,1,2])},time:70,calm:1.4,patience:1.4,trades:2,bonus:'grow',twist:{kind:'extra',at:35,line:[1,0,2],food:5}},// twist: at 35 s a friend adds 1 adult orange
 {visitor:1,fish:[fy(1,1),fy(1),fy(1),fy(0,1),fy(0),fy(2,1),fy(2)],order:{fish:ord([3,1,2],[1,0,3])},time:70,calm:1.45,patience:1.6,settle:16,trades:3,bonus:'grow',current:14,food:35,twist:{kind:'extra',at:40,line:[1,2,2],food:2}},// bonus time-to-spare (at most 1 sulk): water 90 paid bots that never fed spares (85% vs 73%)
 // food 38 (was 42: coached play ended with 6+ left once full fish swim aside), patience 1.6, settle 16, current 14
 {visitor:3,fish:[fy(2,1),fy(2),fy(0,1),fy(0),fy(1,1)],order:{fish:ord([1,2,3],[2,0,2])},time:70,calm:1.3,settle:16,trades:2,bonus:'grow',food:24,twist:{kind:'extra',at:30,line:[1,1,2],food:4}},// twist: at 30 s a friend adds 1 adult green; food 24+5, no-sulk bonus (the 15-s-to-spare bonus paid for ignoring spares), settle 16
 {visitor:4,fish:[fy(0,1),fy(0,1),fy(0),fy(2,1),fy(1,1),fy(1)],order:{fish:ord([3,0,2],[1,2,3])},time:70,calm:1.45,patience:1.6,settle:16,trades:3,bonus:'grow',current:18,food:28,twist:{kind:'extra',at:40,line:[1,1,2],food:2}},// food 31 (29 ran coached play dry), patience 1.6, settle 16, current 18
 {visitor:5,fish:[fy(0,1),fy(2,1),fy(1,1),fy(1),fy(0),fy(2),fy(1,1)],order:{fish:ord([1,0,3],[1,2,3],[2,1,2]),water:65},time:75,calm:1.5,patience:1.6,settle:16,trades:3,bonus:'grow',current:22,food:31,finale:true}];// Day 12 bonus no-sulk: water 90 gave a never-feed-spares bot 3 stars against coached 2 (95% vs 84%)
// water 65, food 34 (39 left coached play 9-11 spare), patience 1.6, settle 16; finale: a high-tide wave with 15 s left
// Guided first Day 1 (GAMEPLAY-PLAN b/c): one orange Young (3 bites to Adult) and one green, order 1 adult orange, the clock frozen,
// no sulks and no clouding; the player feeds, grows, picks a food and Shows once each. Replays (Day 1 cleared) use G_DAYS[0].
const G_WAIT=DEBUG&&q.get('pa_wait')?Number(q.get('pa_wait')):6;// addendum aquarium-8: Days 3-4, seconds from a feed to that order fish's next bubble (the bot sweeps it)
const G_TRADE_FROM=8,G_RUSH_FROM=5,G_HELP_FREE_DAY=7;// 0-based: Trade from Day 9, the hungry rush from Day 6, the free helper on Day 8 (water order on Day 5)
const G_TUT={visitor:0,fish:[fy(0,1,2),fy(1,1),fy(1)],order:{fish:ord([1,0,2])},time:70,calm:1.4,trades:0,bonus:null,food:30,tut:true};
const gTutOn=()=>!(DEBUG&&q.get('pa_tut')==='0')&&!(growData().days[0]>0);
growDay=i=>{const d=i===0&&gTutOn()?G_TUT:G_DAYS[i],place=Math.floor(i/3),pr=placeRules(place);
 return {...d,trades:i<G_TRADE_FROM?0:d.trades,place,fish:d.fish.map(f=>({...f})),order:{fish:d.order.fish.map(o=>({...o})),water:d.order.water||0},
  goal:d.order.fish.reduce((n,o)=>n+o.n,0),current:place===1?d.current||pr.current:d.current||0,shy:pr.shy,waves:pr.waves};};
if(DEBUG&&q.get('pa_grow')==='fixture'&&growFixture)growDay=growFixture;
// a7 (director 15:26Z, split 15:36Z): the morning order board. Day 2: take 1 of 2, both can be filled (B2). Day 4: take 2 of 3 on a
// fixed budget (the cheapest two cards + 2), so the big pair cannot be covered. Each card shows its need, food, time and reward.
// With no pick (replays from the day list, tests) a day keeps its old order.
const G_BOARD={1:{take:1,food:7,cards:[{lines:[[1,1,2]],reward:15,secs:20},{lines:[[1,1,2],[1,0,2]],reward:35,secs:40}]},// Day 2: the dearer card needs 6 of 7 scoops
 3:{take:2,budget:true,food:11,cards:[{lines:[[2,1,2]],reward:40,secs:35},{lines:[[1,2,2]],reward:25,secs:25},{lines:[[1,0,2]],reward:20,secs:20}]}};/* first-play A4: card C is a plain adult orange (was a rare, a second new rule) */
// E f38b1837 #1: one unit everywhere: a card's need is the scoops its order takes (bites from the day's fish), so need = spent
const gCardFood=(n,k)=>{const b=G_BOARD[n],c=b&&b.cards[k];if(!c)return 0;const base=G_DAYS[n];return gLineNeed({fish:ord(...c.lines)},base.fish).reduce((a,b)=>a+b,0);};
const gBoardPick={};
const G_CARRY_MAX=3;// director 20:24Z: carry-over starts from Day 3's result (every 2 scoops left = +1 on Day 4, at most +3)
const gCarry=()=>growData().carry||0,gBoardFood=b=>b.food+(b===G_BOARD[3]?gCarry():0);
{const base=growDay;growDay=i=>{const d=base(i),b=G_BOARD[i],pick=gBoardPick[i];if(!b||!pick||pick.length!==b.take)return d;
 const fish=[],cards=[];for(const k of pick){const c=b.cards[k],from=fish.length;fish.push(...ord(...c.lines));cards.push({k,reward:c.reward,from,to:fish.length});}
 return {...d,order:{fish,water:0},goal:fish.reduce((n,o)=>n+o.n,0),food:gBoardFood(b),bonus:i===3?null:d.bonus,board:cards};};}
// test tank for the grow core checks
Object.assign(T.en,{gBoardTitle:'Pick {k} of {n} orders',gBoardFood:'needs {f} scoops',gBoardPrize:'+{s} shells',gBoardSecs:'full pay within {t} s',gBoardRare:'album rare',gBoardStart:'Pick {k} to start',gBoardTomorrow:'Preview: pick here tomorrow (tap {b} first)',gBoardWon:'Orders paid: +{s} shells',gBoardMiss:'Order not filled: {o} (no +{s})',gBoardToday:'Food today: {d} scoops',gBoardLate:'Late: the {c} took over {t} s, paid half (+{s})',gBoardNb:'Neighbour\'s scoops: the {c} paid half (+{s})',gBoardStake:'An order you don\'t fill pays nothing and costs ★ Order.',gBoardTeach:'Orders pay shells: full pay within the time, half when late.',gBetOk:'picked {s} scoops · food {d} · {n} spare',gBetTight:'Take it: only {n} scoop to spare (run out: {p} and no ★3)',gBetNone:'Take it: no spare scoop (run out: {p} and no ★3)',gPayHalf:'half pay',gPayOnly:'pays {s}',gBetShort:'picked {s} scoops · food {d} · {n} short · the {c} may not fill · −{r} shells',gBetStar:'and ★ Order'});
Object.assign(T.zh,{gBoardTitle:'选 {k} 张订单（共 {n} 张）',gBoardFood:'要 {f} 勺',gBoardPrize:'+{s} 贝壳',gBoardSecs:'{t} 秒内满额',gBoardRare:'鱼册稀有',gBoardStart:'先选 {k} 张订单',gBoardTomorrow:'预览：明天在这里选（先点「{b}」）',gBoardWon:'订单报酬：+{s} 贝壳',gBoardMiss:'没备齐：{o}（少拿 +{s}）',gBoardToday:'今天鱼食 {d} 勺',gBoardLate:'超时：{c}超过 {t} 秒，只付一半（+{s}）',gBoardNb:'用了邻居的鱼食：{c}只付一半（+{s}）',gBoardStake:'没做完的单：拿不到它的贝壳，也没有 ★订单。',gBoardTeach:'贝壳报酬：限时内备齐算满额，超时减半',gBetOk:'已选 {s} 勺 · 今天 {d} · 余 {n}',gBetTight:'选它：只剩 {n} 勺余量（用完{p}，也没有\u00a0★3）',gBetNone:'选它：没有余量（用完{p}，也没有\u00a0★3）',gPayHalf:'只付一半',gPayOnly:'只付 {s}',gBetShort:'已选 {s} 勺 · 今天 {d} · 差 {n} · {c}可能做不完 · 少 {r} 贝壳',gBetStar:'还丢 ★订单'});
const gCardText=c=>ord(...c.lines).map(o=>gLineText(o)).join(' + ');
// a8 (director 16:53Z line 4, E fix 1): the day's food is said once above the cards, each card shows only its own need, and a
// running line under the picks names the bet before Play: which card falls short at today's food and what it costs.
const gCardName=c=>{const l=L(),t=new Set(c.lines.map(x=>x[1]));return t.size===1?tr(l.gChipCard,{c:l.gNoun[c.lines[0][1]]}):l.gChipMix;};
const gRerender=()=>{const t=overlay.scrollTop;screen?.render();overlay.scrollTop=t;};// E fix 5: a pick never jumps the panel
const gBoardBet=n=>{const b=G_BOARD[n],l=L(),pick=gBoardPick[n]||[];if(!b||!pick.length)return null;const d=gBoardFood(b),cs=pick.map(k=>b.cards[k]),sum=pick.reduce((a,k)=>a+gCardFood(n,k),0);
 if(sum<=d){const p=gRunOutPay(n,pick);return {short:0,text:d===sum?tr(l.gBetNone,{p}):d-sum<=1?tr(l.gBetTight,{n:d-sum,p}):tr(l.gBetOk,{s:sum,d,n:d-sum})};}/* director 20:12Z #3: B needs 7 of 7 */
 const at=cs.slice().sort((x,y)=>x.reward-y.reward)[0];
 return {short:sum-d,card:b.cards.indexOf(at),text:tr(l.gBetShort,{s:sum,d,n:sum-d,c:gCardName(at),r:at.reward})+(n>=2?' · '+l.gBetStar:'')};};
const gBoardUi=(n,grey)=>{const b=G_BOARD[n];if(!b)return null;const l=L(),pick=gBoardPick[n]||[],picked=k=>pick.includes(k),bet=grey?null:gBoardBet(n);// bet: marks the short card
 return h('div',{class:'g-board'+(grey?' grey':''),'aria-disabled':grey?'true':null},
  h('p',{class:'small g-board-title'},grey?tr(l.gBoardTomorrow,{b:l.btnNext}):tr(l.gBoardTitle,{k:b.take,n:b.cards.length})),
  !grey&&n===1?h('p',{class:'small g-board-teach'},l.gBoardTeach):null,
  grey?null:h('p',{class:'g-board-food'},n===3&&gCarry()>0?tr(l.gBoardTodayCarry,{d:b.food,k:gCarry()}):tr(l.gBoardToday,{d:gBoardFood(b)})),
  !grey&&n>=2?h('p',{class:'small g-board-stake'},l.gBoardStake):null,
  ...b.cards.map((c,k)=>h(grey?'div':'button',{class:'g-card'+(picked(k)?' on':'')+(bet&&bet.card===k?' short':''),type:grey?null:'button','aria-pressed':grey?null:picked(k)?'true':'false','data-card':String(k),
   on:grey?null:()=>{const cur=(gBoardPick[n]||[]).slice(),j=cur.indexOf(k);if(j>=0)cur.splice(j,1);else{if(cur.length>=b.take)cur.shift();cur.push(k);}gBoardPick[n]=cur;gRerender();}},
   h('span',{class:'g-card-need'},h('span',{class:'g-card-name'},gCardName(c)+(lang==='en'?': ':'：')),gCardText(c)),h('span',{class:'g-card-meta'},tr(l.gBoardFood,{f:gCardFood(n,k)})+' · '+tr(l.gBoardSecs,{t:c.secs})+(c.rare?' · '+l.gBoardRare:'')),
   h('span',{class:'g-card-prize'},tr(l.gBoardPrize,{s:c.reward})),G_CLEAN_PAY[n]?.k===k?h('span',{class:'g-card-clean'},tr(l.gCardClean,{s:G_CLEAN_PAY[n].pay})):null)));};
// the bet line rides in the pinned Play bar, so it is in view whenever Play is (probe8: under the bar it was hidden)
const gBetUi=n=>{const bet=gBoardBet(n);return bet?h('p',{class:'small g-board-bet'+(bet.short?' short':'')},bet.text):null;};
Object.assign(T.en,{gMissPop:'Missed: no fish caught it · −1 scoop · water −{w}%',fallsHere:'Food falls from where you tap',missFirst:'Missed: no fish caught it{c} · water −7% for a while',missCombo:' · combo broken'});Object.assign(T.zh,{gMissPop:'没喂到：没有鱼接住 · −1 勺 · 水 −{w}%',fallsHere:'鱼食从你点的地方落下',missFirst:'没喂到：没有鱼接住{c} · 水 −7%（一会儿就清）',missCombo:' · 连击断了'});
Object.assign(T.en,{gTitle:'Pocket Aquarium',gKicker:'Raise fish for 12 visitors',gLead:'Every feed grows a fish: fry, young, adult, rare. Food is short: grow the fish marked →, keep the rest from sulking, then Show.',gHint:'Feed the fish closest to Adult first.',gHintLevel:'Tap a bubble to feed its fish.',
 gNext:'Next: Day {d} · {p}',gWants:'{v} would like {o}.',gWantsTop:'{v} has an order: see the top bar.',gFoodDay:'Food today: {n} scoops, no refills.',gFoodLow:'Food is nearly gone: feed the fish marked → first.',gPlay:'Play Day {d}',gStarsTotal:'{n} / 36 stars',gAlbumBtn:'Album',gClassic:'Classic journey',gGrowBtn:'Raise fish for visitors',
 gLockPrev:'Clear Day {d} first.',gLockAlbum:'Needs {n} album entries ({h}/{n}).',gLocked:'Locked',
 gStage:['fry','young','adult','rare'],gNoun:['orange','green','pink'],gNouns:['oranges','greens','pinks'],gLine:'{n} {s} {c}',gWater:'water {w}% or more',gAnd:' and ',gComma:', ',
 gOrder:'ORDER',gOrderOf:'FOR {v}',gReady:'Ready!',gWhyFood:'Food ran out at {t}, short by {n}: {a} went to spare or ready fish, {w} missed, {o} fed to fish that were not hungry.',
 gWhyWaterOrd:'The fish were ready, but the order asks for water {n}%.',gTwist:{extra:'Twist: at {t} s, or as soon as the order is ready, a friend of {v}’s asks for one more fish.',delivery:'Twist: {n} more scoops arrive at {t} s. Make the first food count.'},gTwistNow:{extra:'{v}’s friend asks for {o} too! +{n} scoops.',delivery:'Food delivery: +{n} scoops!'},gTwistPop:{extra:'One more fish!',delivery:'+Food!'},gWhyTime:'The bell rang before the fish marked → were grown (short by {n}).',gWhyMud:'Water {w}%: hungry fish waited {s} s · −{h}%, {k} sulks, {o} feeds to full fish and {m} missed pellets clouded it.',
 gWhyBonus:{grow:'Bonus shells missed: the +shells fish did not grow. Feed it later in the day, then Show.',nosulk:'Bonus missed: {k} sulks. Feed a hungry spare before it sulks.',spare:'Bonus missed: filled with {t} s left (needs 15).',water90:'Bonus missed: water {w}% (needs 90%).',rare:'Bonus shells missed: no rare fish. Feed the fish marked (bonus) until it turns Rare.'},gShow:'Show {v} now',gShowHow:'Ready! Show now, or grow the +shells fish: +10',gShowHowTip:'Ready! Show now: +5, or grow the +shells fish: +10',gShowHowNo:'Order ready! Show {v} now.',gHudLine:'{h}/{n} {s} {c}',gHudWater:'Water {h}/{w}%',gMore:'+{n} more',
 gBonus:{nosulk:'Bonus: no fish sulks',spare:'Bonus: order filled with 15 s to spare, at most 1 sulk',water90:'Bonus: water 90% or more at the bell',rare:'Bonus +10 shells: a rare fish of any colour',grow:'Bonus +10 shells: grow the +shells fish one stage too'},
 gStar2:'Water 70% or more at the bell',gStar3:'No food swap, no neighbour scoops, no broken promise',gFilled:'Order filled!',gNotFilled:'The order wasn’t ready',gStarsOf:'{n} / 3 stars',
 gNew:'New in the album: {e}',gNextLock:'Day {d} is still locked: {r}',gShells:'+{n} shells · Shells: {m}',
 gAlbumTitle:'Album',gAlbumCount:'{n} / 24 entries',gAlbumLead:'Every adult or rare fish in your tank at the end of a day goes in, by colour and place.',gAlbumPink:'Pink fish join at the Kelp Current (2 entries).',gEntry:'{s} {c}',gStageCap:['Fry','Young','Adult','Rare'],gBack:'Back',
 gVisitors:[['Mina','a schoolkid','Mina claps: “My class will love them!”','Mina sighs: “Can I come back tomorrow?”'],
  ['Mr Hale','the lighthouse keeper','Mr Hale nods: “Fine fish. They’ll keep me company.”','Mr Hale shrugs: “No rush. The light can wait.”'],
  ['Granny Pearl','the shell collector','Granny Pearl smiles: “Prettier than any shell.”','Granny Pearl pats your hand: “Next tide, dear.”'],
  ['Teo','the ferry captain','Teo grins: “The passengers will crowd round!”','Teo tips his cap: “I’ll sail by again.”'],
  ['Lin','the café owner','Lin beams: “Just right for the café window.”','Lin smiles: “I’ll keep the window free.”'],
  ['Ivy','the harbour painter','Ivy reaches for her brush: “Hold still, everyone!”','Ivy closes her sketchbook: “Another day, then.”']]});
Object.assign(T.zh,{gTitle:'口袋水族箱',gKicker:'为 12 位客人养鱼',gLead:'鱼每吃一口就长大一点：鱼苗、小鱼、成年、稀有。鱼食有限：先养标着 → 的鱼，别让其他鱼闹脾气，再给客人看。',gHint:'先喂快成年的鱼。',gHintLevel:'点气泡，喂那条鱼。',
 gNext:'下一位：第 {d} 天 · {p}',gWants:'{v}想要{o}。',gWantsTop:'{v}下了订单：看顶部。',gFoodDay:'今天的鱼食：{n} 勺，不补给。',gFoodLow:'鱼食快用完了：先喂标着 → 的鱼。',gPlay:'开始第 {d} 天',gStarsTotal:'{n} / 36 颗星',gAlbumBtn:'鱼册',gClassic:'经典旅程',gGrowBtn:'为客人养鱼',
 gLockPrev:'先通过第 {d} 天。',gLockAlbum:'鱼册需要 {n} 条记录（{h}/{n}）。',gLocked:'未解锁',
 gStage:['鱼苗','小','成年','稀有'],gNoun:['橙鱼','绿鱼','粉鱼'],gNouns:['橙鱼','绿鱼','粉鱼'],gLine:'{n} 条{s}{c}',gWater:'水质不低于 {w}%',gAnd:'和',gComma:'、',
 gOrder:'订单',gOrderOf:'给{v}',gReady:'备齐了！',gWhyFood:'{t} 鱼食用完了，还差 {n} 勺：{a} 勺喂给了备用或已够的鱼，{w} 勺没喂中，{o} 勺喂给了还不饿的鱼。',
 gWhyWaterOrd:'鱼都养好了，但订单要水质 {n}%。',gTwist:{extra:'变化：第 {t} 秒（订单提前备齐就在备齐时），{v}的朋友还会再要一条鱼。',delivery:'变化：第 {t} 秒会再送来 {n} 勺鱼食，开头省着点喂。'},gTwistNow:{extra:'{v}的朋友也想要{o}！鱼食 +{n}。',delivery:'鱼食送到了：+{n} 勺！'},gTwistPop:{extra:'再要一条！',delivery:'鱼食 +'},gWhyTime:'收工铃响时，标着 → 的鱼还差 {n} 勺。',gWhyMud:'水质 {w}%：饿着等了 {s} 秒 · −{h}%、{k} 次闹脾气、{o} 勺喂给了还不饿的鱼、{m} 勺没喂中，把水弄浑了。',
 gWhyBonus:{grow:'奖励贝壳没拿到：+贝壳鱼没长大。后半天喂喂它，再给客人看。',nosulk:'奖励贝壳没拿到：闹了 {k} 次脾气。备用的鱼饿了，在它闹脾气前喂。',spare:'奖励贝壳没拿到：备齐时只剩 {t} 秒（要 15 秒）。',water90:'奖励贝壳没拿到：水质 {w}%（要 90%）。',rare:'奖励贝壳没拿到：没有稀有鱼。把标着（奖励）的鱼喂到稀有。'},gShow:'现在给{v}看',gShowHow:'订单备齐了！现在给{v}看，或养大 +贝壳鱼拿 +10。',gShowHowTip:'备齐了！现在给{v}看 +5，或养大 +贝壳鱼拿 +10',gShowHowNo:'订单备齐了！现在给{v}看吧。',gHudLine:'{s}{c} {h}/{n}',gHudWater:'水质 {h}/{w}%',gMore:'另 {n} 项',
 gBonus:{nosulk:'加分：没有鱼闹脾气',spare:'加分：离收工还有 15 秒就备齐，最多闹 1 次脾气',water90:'加分：收工时水质不低于 90%',rare:'奖励 +10 贝壳：缸里有一条稀有色的鱼',grow:'奖励 +10 贝壳：把 +贝壳鱼也养大一级'},
 gStar2:'收工时水质不低于 70%',gStar3:'没换鱼食，没用邻居的鱼食，没失约',gFilled:'订单备齐了！',gNotFilled:'订单还没备齐',gStarsOf:'{n} / 3 颗星',
 gNew:'鱼册新记录：{e}',gNextLock:'第 {d} 天还没解锁：{r}',gShells:'+{n} 枚贝壳 · 贝壳：{m}',
 gAlbumTitle:'鱼册',gAlbumCount:'{n} / 24 条记录',gAlbumLead:'每天结束时，缸里成年或稀有色的鱼都会按颜色和地点记进鱼册。',gAlbumPink:'粉鱼在海藻流登场（需要 2 条记录）。',gEntry:'{s}{c}',gStageCap:['鱼苗','小','成年','稀有'],gBack:'返回',
 gVisitors:[['小米','小学生','小米拍手：“同学们一定会喜欢！”','小米叹了口气：“我明天还能来吗？”'],
  ['海叔','灯塔看守人','海叔点点头：“好鱼，能陪我守夜了。”','海叔摆摆手：“不急，灯塔等得起。”'],
  ['珍珠奶奶','拾贝壳的老人','珍珠奶奶笑了：“比贝壳还好看。”','珍珠奶奶拍拍你的手：“下次涨潮再来。”'],
  ['阿涛','渡船船长','阿涛咧嘴笑：“乘客们要围着看了！”','阿涛压了压帽檐：“我下趟船再来。”'],
  ['林姐','咖啡馆老板','林姐眉开眼笑：“放在店里窗边正合适。”','林姐笑着说：“窗边的位置给你留着。”'],
  ['艾薇','港口画家','艾薇拿起画笔：“大家别动哦！”','艾薇合上画本：“那改天吧。”']]});
Object.assign(T.en,{growPromiseShort:'♥ or no 3rd ★',gWaitBubble:'Wait for a bubble, then tap it',gTapBubble:'Tap a bubble: its food is picked for you',gMudWhy:'Uneaten food sinks to the sand and clouds the water.',gComing:'{v} comes in 20 s: Show now, or grow +shells fish',gPromiseBrokeStay:'The ♥ fish sulked: the promise is broken: no third star today.',gFreeHelp:'Day 2 gift: one helper is free. Pick one.',gFree:'free',gCappedPromise:'Sulked',gPromisePop:'Swam off!',gPromiseOrder:'The ♥ fish joined the order: promise kept.',gPromiseBroke:'The ♥ fish swam off: promise broken, no third star today.',gWhyPromise:'The ♥ fish promised to a friend sulked and swam off: no third star. Feed it when it shouts Hungry!',gCapped:'Swap',gBestScoop:'Best: {n} scoops left (the helper\'s {s} not counted)',gWhySpareSulk:'Bonus missed: {k} sulks (at most 1). Feed a hungry spare before it sulks.',gWhySwap:'Rescued with a food swap: no third star. Save food for the fish marked → to earn more.',gSwapNow:'Out of food! Tap a spare fish: {n} scoops, no ★3',gSwapTag:'Swap: +{n} scoops?',gSwapDone:'Swapped: +{n} scoops. Feed the fish marked →.',gSwapPop:'+{n} scoops'});
Object.assign(T.zh,{growPromiseShort:'♥ 否则没第 3 星',gWaitBubble:'等鱼冒气泡，再点气泡',gTapBubble:'点气泡：自动选对鱼食',gMudWhy:'鱼不吃的鱼食会沉到沙上，把水弄浑。',gComing:'{v}20 秒后到：现在就给客人看，或养大 +贝壳鱼',gPromiseBrokeStay:'♥ 鱼闹了脾气：约定落空，今天拿不到第 3 颗星。',gFreeHelp:'第 2 天的礼物：免费请一位帮手，选一个。',gFree:'免费',gCappedPromise:'闹过脾气',gPromisePop:'游走了！',gPromiseOrder:'♥ 鱼进了订单：朋友跟订单一起带走它，约定算数。',gPromiseBroke:'♥ 鱼闹脾气游走了：约定落空，今天拿不到第 3 颗星。',gWhyPromise:'答应送朋友的 ♥ 鱼闹脾气游走了：拿不到第 3 颗星。它喊饿时就喂。',gCapped:'已换鱼',gBestScoop:'最好成绩：剩 {n} 勺（多一勺的 {s} 勺不算）',gWhySpareSulk:'奖励贝壳没拿到：闹了 {k} 次脾气（最多 1 次）。备用的鱼饿了，在它闹脾气前喂。',gWhySwap:'靠换鱼食救了场：拿不到第 3 颗星。把鱼食留给标着 → 的鱼，才能拿更多星。',gSwapNow:'鱼食用完了！点一条备用鱼换 {n} 勺（没有★3）',gSwapTag:'换 {n} 勺鱼食？',gSwapDone:'换好了：鱼食 +{n}。先喂标着 → 的鱼。',gSwapPop:'鱼食 +{n}'});
Object.assign(T.en,{gRush:'Last 20 s: the fish get hungry faster!',gRushPop:'Hungry rush!',gFinale:'High tide! Every fish is hungry at once!',gFinalePop:'High tide!'});
Object.assign(T.zh,{gRush:'最后 20 秒：鱼饿得更快了！',gRushPop:'饿得更快了！',gFinale:'大潮来了！所有鱼一下子都饿了！',gFinalePop:'大潮！'});
Object.assign(T.en,{gBudget:'{s} spare',gBudgetShort:'needs {k} · short {n}',gBudgetN:'{s} spare',gBudgetShortN:'short {n}'});
Object.assign(T.zh,{gBudget:'富余 {s}',gBudgetShort:'还要 {k} 勺 · 差 {n}',gBudgetN:'富余 {s}',gBudgetShortN:'差 {n}'});
// Story (light): why each day's visitor wants these fish (map card, one line per day), a second-visit reaction (result card,
// per visitor: [win, lose]) and the food-0 hint. Kept apart from the string tables above so it merges cleanly.
Object.assign(T.en,{gStory:[
  'Mina’s class is starting a fish corner and needs two oranges.',
  'Mr Hale wants some company on the long night watch.',
  'Granny Pearl saw a rare orange once as a girl, and never forgot it.',
  'Teo’s ferry tank cracked, and the passengers miss their fish.',
  'Lin’s café window needs fish, and water clear enough to show them.',
  'Ivy is painting the harbour and needs a rare green to finish it.',
  'Mina’s class loved the last ones. Now every desk wants a fish.',
  'Granny Pearl’s grandson is visiting; she wants a rare pink for him.',
  'A storm is coming. Mr Hale wants a full tank before the long nights.',
  'Teo has a new ferry tank, and a wedding party on board tomorrow.',
  'Lin is opening a second café and needs a whole window of fish.',
  'Ivy’s harbour painting goes on show tonight. The fish are the stars.'],
 gVisitors2:[['Mina hugs the tank: “Now everyone gets a fish!”','Mina nods bravely: “My class can wait one more day.”'],
  ['Mr Hale lights the lamp: “They’ll keep me company all winter.”','Mr Hale pulls on his coat: “Bring them before the storm, then.”'],
  ['Granny Pearl laughs: “Wait till my grandson sees this!”','Granny Pearl winks: “He’s staying all week. Try again.”'],
  ['Teo rings the ship’s bell: “Best tank on the water!”','Teo checks his watch: “The wedding sails at noon. One more try?”'],
  ['Lin claps: “Two cafés, two windows, both full!”','Lin shrugs: “The new café can open a little later.”'],
  ['Ivy signs the painting: “Now it’s finished.”','Ivy sets down her brush: “The show can wait for the right fish.”']],
 gFoodOut:'Out of food.'});
Object.assign(T.zh,{gStory:[
  '小米班上要办个鱼角，还缺两条橙鱼。',
  '海叔守夜的时间长，想有几条鱼作伴。',
  '珍珠奶奶小时候见过一条稀有橙鱼，一直记着。',
  '阿涛船上的鱼缸裂了，乘客们都想念那些鱼。',
  '林姐的咖啡馆橱窗要摆鱼，水还得够清。',
  '艾薇在画港口，就差一条稀有绿鱼。',
  '上次的鱼大受欢迎，这回每张课桌都想要一条。',
  '珍珠奶奶的孙子要来，她想给他看稀有粉鱼。',
  '风暴要来了，海叔想在长夜前把鱼缸养满。',
  '阿涛换了新鱼缸，明天船上还有一场婚礼。',
  '林姐要开第二家咖啡馆，整面橱窗都要摆鱼。',
  '艾薇的港口画今晚展出，鱼才是主角。'],
 gVisitors2:[['小米抱着鱼缸：“这下每个人都有鱼了！”','小米用力点头：“同学们可以再等一天。”'],
  ['海叔点亮了灯：“这个冬天有它们陪着了。”','海叔披上外套：“那就赶在风暴前送来吧。”'],
  ['珍珠奶奶笑出了声：“等我孙子看到就好了！”','珍珠奶奶眨眨眼：“他要住一整周呢，再试试。”'],
  ['阿涛敲响船钟：“整片海上最好的鱼缸！”','阿涛看了看表：“婚船中午才开，再试一次？”'],
  ['林姐拍手：“两家店的橱窗都满了！”','林姐耸耸肩：“新店晚几天开也行。”'],
  ['艾薇在画上签了名：“这下画完了。”','艾薇放下画笔：“画展可以等对的鱼。”']],
 gFoodOut:'鱼食用完了。'});
// A visitor's second visit (days 7-12) gets its own reaction.
const gReact=(cfg,index,won)=>{const l=L(),again=G_DAYS.findIndex(d=>d.visitor===cfg.visitor)<index,v=again?l.gVisitors2[cfg.visitor]:null,v1=gVisitor(cfg);
 return won?(v?v[0]:v1[2]):(v?v[1]:v1[3]);};
// aquarium-8c line 6 (director 16:53Z line 6, a7 lines 2-3): from Day 6 a cleared day ends with keep or sell for each spare
// Young-or-older fish (sell: shells now; keep: +4 scoops tomorrow and a home-tank slot, 4 in all); from Day 7 one upgrade from 2,
// priced in shells, with its food effect in scoops on the button. Saved as g.fry {day,k}, g.home ['type-stage'], g.ups [id].
const G_KEEP_FROM=5,G_UP_FROM=6,G_HOME=4,G_FRY_FOOD=4,G_SELL=[6,6,12,24],G_UPS=[{id:'feeder',cost:30,food:3},{id:'filter',cost:30,food:0}];
function growData(){
 let g=save.x.grow;if(!g||typeof g!=='object'||Array.isArray(g))g={};
 const d=Array.isArray(g.days)?g.days:[],days=Array.from({length:GROW_DAYS_N},(_,i)=>Math.min(3,fin(d[i])));
 const album=Array.isArray(g.album)?[...new Set(g.album.filter(k=>typeof k==='string'&&G_ALBUM.includes(k)))]:[];
 const b=Array.isArray(g.best)?g.best:[],best=Array.from({length:GROW_DAYS_N},(_,i)=>Number.isFinite(b[i])&&b[i]>=0?Math.min(999,Math.floor(b[i])):-1);// best: food left on the day's best 3-star finish (-1: none yet)
 // tried: a day has been played (the map shows its full text); freeHelp: the free Day 2 helper was used
 const daily=g.daily&&typeof g.daily.date==='string'&&/^\d{4}-\d\d-\d\d$/.test(g.daily.date)?{date:g.daily.date}:null;
 const carry=Number.isFinite(g.carry)&&g.carry>0?Math.min(G_CARRY_MAX,Math.floor(g.carry)):0;// line 5: scoops Day 3 carried to Day 4
 const fry=g.fry&&Number.isFinite(g.fry.day)&&Number.isFinite(g.fry.k)&&g.fry.k>0?{day:Math.floor(g.fry.day),k:Math.min(G_HOME,Math.floor(g.fry.k))}:null;
 const home=Array.isArray(g.home)?g.home.filter(x=>typeof x==='string'&&/^[0-2]-[1-3]$/.test(x)).slice(0,G_HOME):[],ups=Array.isArray(g.ups)?[...new Set(g.ups.filter(x=>G_UPS.some(u=>u.id===x)))].slice(0,1):[];
 return save.x.grow={days,album,best,...(carry?{carry}:{}),...(fry?{fry}:{}),...(home.length?{home}:{}),...(ups.length?{ups}:{}),...(g.tried?{tried:true}:{}),...(g.freeHelp?{freeHelp:true}:{}),...(daily?{daily}:{})};
}
const gPlace=i=>Math.floor(i/3);
// Why day i is locked ('' when open).
function gLock(i,g=growData()){const l=L();if(i>0&&g.days[i-1]<1)return tr(l.gLockPrev,{d:i});const n=G_GATE[gPlace(i)];return g.album.length<n?tr(l.gLockAlbum,{n,h:g.album.length}):'';}
function gNextDay(g=growData()){for(let i=0;i<GROW_DAYS_N;i++)if(!gLock(i,g)&&g.days[i]<1)return i;let k=0;for(let i=0;i<GROW_DAYS_N;i++)if(!gLock(i,g))k=i;return k;}
const gLineText=o=>{const l=L();return tr(l.gLine,{n:o.n,s:l.gStage[o.stage],c:(o.n>1?l.gNouns:l.gNoun)[o.type]});};
function gTwistText(cfg){const tw=cfg.twist,l=L();return tr(l.gTwist[tw.kind],{t:tw.at,n:tw.food,v:gVisitor(cfg)[0]});}
function gOrderText(cfg){const l=L(),parts=cfg.order.fish.map(gLineText);let s=parts.length>1?parts.slice(0,-1).join(l.gComma)+l.gAnd+parts[parts.length-1]:parts[0];
 if(cfg.order.water)s+=l.gComma+tr(l.gWater,{w:cfg.order.water});return s;}
const gVisitor=cfg=>L().gVisitors[cfg.visitor];
/* bar B: a play line over 20 Han (zh) or 12 words (en) gives way to its short form */
const gFits=t=>lang==='zh'?(t.match(/[\u4e00-\u9fff]/g)||[]).length<=20:t.trim().split(/\s+/).length<=12;
const gWantsLine=cfg=>{const v=gVisitor(cfg)[0],t=tr(L().gWants,{v,o:gOrderText(cfg)});return gFits(t)?t:tr(L().gWantsTop,{v});};
const gWaterNow=r=>Math.round(r.water);
// How far the tank is towards the order: fish are matched greedily, highest stage first, within each colour.
function gOrderState(r){
 const o=r.cfg.order,got=o.fish.map(()=>0);
 for(let t=0;t<3;t++){const pool=r.fish.filter(f=>f.type===t).map(f=>f.stage|0).sort((a,b)=>b-a);let k=0;
  for(const i of o.fish.map((_,i)=>i).filter(i=>o.fish[i].type===t).sort((a,b)=>o.fish[b].stage-o.fish[a].stage))
   while(got[i]<o.fish[i].n&&k<pool.length&&pool[k]>=o.fish[i].stage){got[i]++;k++;}}
 const fishOk=got.every((n,i)=>n>=o.fish[i].n),waterOk=!o.water||gWaterNow(r)>=o.water;
 return {got,fishOk,waterOk,filled:fishOk&&waterOk,have:got.reduce((a,b)=>a+b,0),need:r.cfg.goal};
}
// Each fish's part in the order, so every feed is a visible choice: the fish of an ordered colour closest to the order's
// stage are picked for each line (highest stage first); picked and at the stage = ready, picked and below = need, others = spare.
growRoles=r=>{const o=r.cfg.order,roles=r.fish.map(()=>({kind:'spare',target:-1})),used=new Set();
 if(r.cfg.bonus==='grow'&&!r.ext.bonusPicked){r.ext.bonusPicked=true;let b=null;for(const f of r.fish)if(!f.promise&&(f.stage|0)<2&&!o.fish.some(l=>l.type===f.type&&(f.stage|0)>=l.stage)&&(!b||(f.stage|0)<(b.stage|0)))b=f;if(b)b.bonusTo=(b.stage|0)+1;}
 for(const i of o.fish.map((_,i)=>i).sort((a,b)=>o.fish[b].stage-o.fish[a].stage)){const line=o.fish[i];
  const pool=r.fish.map((f,k)=>k).filter(k=>!used.has(k)&&!r.fish[k].stray&&r.fish[k].type===line.type).sort((a,b)=>(r.fish[b].growth|0)-(r.fish[a].growth|0)).slice(0,line.n);
  for(const k of pool){used.add(k);roles[k]={kind:(r.fish[k].stage|0)>=line.stage?'ready':'need',target:line.stage};}}
 // A rare-bonus day: the most grown spare (adult or more) is marked as the bonus fish until some fish is rare.
 if(r.cfg.bonus==='rare'&&!r.fish.some(f=>(f.stage|0)>=3)){let b=-1;roles.forEach((ro,i)=>{if(ro.kind==='spare'&&!r.fish[i].promise&&(r.fish[i].stage|0)>=2&&(b<0||(r.fish[i].growth|0)>(r.fish[b].growth|0)))b=i;});
 if(b>=0)roles[b]={kind:'bonus',target:3};}
 if(r.cfg.bonus==='grow')roles.forEach((ro,i)=>{const f=r.fish[i];if(ro.kind==='spare'&&f.bonusTo&&(f.stage|0)<f.bonusTo)roles[i]={kind:'bonus',target:f.bonusTo};});
 // From Day 6 one spare is promised to a friend (f.promise, tagged ♥): its role is 'promise' while it is not an order fish.
 roles.forEach((ro,i)=>{if(ro.kind==='spare'&&r.fish[i].promise)roles[i]={kind:'promise',target:-1};});
 return roles;};
// Food short (no more left than the order fish still need): a ready fish's hunger bubble is not shown, so it doesn't
// invite a feed the order can't spare. It still gets hungry and can sulk; its tag still says ready.
growQuiet=r=>{if(r.mode!=='grow'||!r.cfg.order?.fish?.length)return null;const roles=growRoles(r);let need=0;
 roles.forEach((ro,i)=>{if(ro.kind==='need')need+=Math.max(0,GROW_AT[ro.target]-(r.fish[i].growth|0));});
 if(!need)return null;return new Set(roles.map((ro,i)=>ro.kind==='ready'||ro.kind==='spare'&&r.fish[i].hunger<r.fish[i].sp.peck?i:-1).filter(i=>i>=0));};
// Every feed is a choice: a grow day has a fixed food budget (no refills): the feeds the order still needs, what a rare bonus needs (from the most grown adult;
// Days 4 and 7 start one adult at 7/9) plus 2 for aim, plus G_SLACK and G_PER_SPARE per spare fish (one more on a no-sulk or water-order day). Feeding a spare spends the order's food; leaving it hungry makes it
// sulk: no heart lost in a grow run, but the sulking fish stirs the sand (G_SULK_MUD sludge, clouding the water until it
// settles) and breaks a no-sulk bonus. cfg.food overrides the budget.
const G_SLACK=6,G_PER_SPARE=1,G_SULK_MUD=1,G_SULK_MUD_S=25;// slack 6: a player's misses and pellets snapped up by full fish cost 5-8 a day;
// a sulk stirs sludge for the full settle time (25 s, or the day's settle), like wasted food, so never feeding spares costs the water star
const gFoodFor=r=>{if(Number.isFinite(r.cfg.food))return r.cfg.food;const roles=growRoles(r);let need=0,spare=0;
 roles.forEach((ro,i)=>{if(ro.kind==='need')need+=Math.max(0,GROW_AT[ro.target]-(r.fish[i].growth|0));if(ro.kind==='spare'||ro.kind==='bonus')spare++;});
 const per=r.cfg.bonus==='nosulk'||r.cfg.order.water?G_PER_SPARE+1:G_PER_SPARE;// calm spares keep the water clear
 const rare=r.cfg.bonus!=='rare'?0:Math.min(GROW_AT[3]-GROW_AT[2],...r.fish.filter(f=>(f.stage|0)>=2).map(f=>GROW_AT[3]-(f.growth|0)))+2;
 // A current carries pellets past their fish onto full ones: one more food per 11 of current.
 return need+rare+G_SLACK+per*spare+Math.ceil((r.cfg.current||0)/11);};
hook('newRun',r=>{if(r.mode!=='grow')return;r.ext.growDays={filledLeft:-1,intro:false};gWideAt=-1e9;
 // Day 1 until it has a star: the coach teaches the bubble rule (classic's first tip) until the first good feed
 if(r.index===0&&r.cfg.order?.fish?.length&&!(growData().days[0]>0))r.coachStep=1;if(r.index%3===0&&r.index>0)r.placeNote=11;
 if(!r.cfg.order?.fish?.length)return;r.sulkHeart=0;r.sulkMud=G_SULK_MUD;r.sulkMudFor=G_SULK_MUD_S;r.noRefill=true;r.refill=Infinity;r.stockClock=Infinity;r.stock=r.stockMax=gFoodFor(r);
 // A delivery day starts with part of the food held back; the twist hook below brings it in.
 const tw=r.cfg.twist;if(tw&&tw.kind==='delivery'){r.stock-=tw.food;r.stockMax-=tw.food;}});
hook('update',(dt,r)=>{const e=r.ext.growDays;if(!e||r.ended)return;
 // Where the food went, for the result card's "why": the role each fish had a frame before it ate, and when the tray ran dry.
 if(r.cfg.order?.fish?.length){e.roleNow=growRoles(r).map(ro=>ro.kind);if(r.stock<=0&&e.dryT==null)e.dryT=r.cfg.time-r.time;}
 {const fl=gOrderState(r).filled;if(e.filledLeft<0&&fl)e.filledLeft=r.time;else if(e.filledLeft>=0&&!fl&&!e.shown)e.filledLeft=-1;}// an order that unfills (trade, a fish leaves) loses its early wake and fill-time credit
 // Out of food with the order short and no food still to come: a passer-by swaps food for a spare fish (tap a spare: it
 // leaves, +G_SWAP_FOOD food), a real choice (that spare's album entry or bonus goes with it). With no spare to swap, or
 // 8 s without a swap, the day can't be won, so it ends now with the why-card, not after a long wait for the bell.
 if(r.cfg.order?.fish?.length&&r.stock<=0&&!r.pellets.some(p=>!p.dead)&&!gOrderState(r).filled&&(!r.cfg.twist||e.twisted)){
  if(r.index<=1&&!r.cfg.tut){const need=gLineNeed(r.cfg.order,r.fish).reduce((a,b)=>a+b,0);// E f38b1837 / director 18:28Z: B2 holds, the margin costs ★3; next round J1: it comes again after more waste, so Days 1-2 stay unlosable
   if(need>0){e.rescued=(e.rescued|0)+need;r.stock+=need;e.outAt=null;e.twistMsg=tr(L().gRescue,{n:need,p:gRunOutPay(r.index,(r.cfg.board||[]).map(c=>c.k))});e.twistUntil=r.t+6;r.intro=Math.max(r.intro||0,6);sfx('aq_join');hud();return;}}
  const sw=gSwappable(r),l=L();
  if(e.outAt==null){e.outAt=r.t;if(sw.length){e.swapOffer=true;e.twistMsg=tr(l.gSwapNow,{n:G_SWAP_FOOD});e.twistUntil=r.t+8;r.intro=Math.max(r.intro||0,8);
    for(const i of sw)addPop(r.fish[i].x,r.fish[i].y-r.fish[i].size-12,tr(l.gSwapTag,{n:G_SWAP_FOOD}));sfx('aq_empty');hud();}}
  else if(r.t-e.outAt>=(sw.length?8:PACE?readS(l.gFoodOut):1.5)){/* human pace: the day ends once Out of food. could be read */e.foodOut=true;e.swapOffer=false;r.time=Math.min(r.time,.001);}}
 else{e.outAt=null;e.swapOffer=false;}
 // Late pressure: in the last 20 s, or once the order can be shown, full fish get hungry half again as fast; on the finale (cfg.finale) a last high-tide
 // wave makes every fish hungry with 15 s left. Both are told on the coach line and with a tank-wide pop.
 if(!e.shown&&!r.cfg.tut&&r.cfg.order?.fish?.length){const l=L();
  const ready=e.filledLeft>=0&&(!r.cfg.twist||e.twisted);// the order can be shown: from here on a good player feels the clock
  // ...and the visitor is on the way: at most 20 s left once the order is ready (Show now, or grow the bonus before the bell)
  if(r.index>=G_RUSH_FROM&&(r.time<=20||ready)){for(const f of r.fish)if(f.hunger<0&&f.sulk<=0)f.content-=dt*.5;
   if(!e.rush){e.rush=true;if(!ready||!(e.twistUntil>r.t)){e.twistMsg=l.gRush;e.twistUntil=r.t+4;r.intro=Math.max(r.intro||0,4);}addPop(W/2,top()-30,l.gRushPop,false,true);sfx('aq_hungry');}}
  if(r.cfg.finale&&(r.time<=15||ready)&&!e.finale){e.finale=true;for(const f of r.fish)if(f.sulk<=0&&f.hunger<0)f.content=Math.min(f.content,rr(.2,1.2));
   e.twistMsg=l.gFinale;e.twistUntil=r.t+4;r.intro=Math.max(r.intro||0,4);addPop(W/2,top()-30,l.gFinalePop,false,true);sfx('aq_hungry');}}
 // A day's twist ("extra": a friend adds an order line and food; "delivery": held-back food arrives) at its time;
 // an extra line also comes the moment the order is first filled, so it is always played.
 const tw=r.cfg.twist;if(tw&&!e.twisted&&(r.cfg.time-r.time>=tw.at||tw.kind==='extra'&&e.filledLeft>=0)&&!e.shown){e.twisted=true;const l=L(),v=gVisitor(r.cfg)[0];
  if(tw.kind==='extra'){const line=ord(tw.line)[0];r.cfg.order.fish.push(line);r.cfg.goal+=line.n;r.stock+=tw.food;r.stockMax+=tw.food;e.filledLeft=-1;
   e.twistMsg=tr(l.gTwistNow.extra,{v,o:gLineText(line),n:tw.food});}
  else{r.stock+=tw.food;r.stockMax+=tw.food;e.twistMsg=tr(l.gTwistNow.delivery,{n:tw.food});}
  e.twistUntil=r.t+6;r.intro=Math.max(r.intro||0,6);addPop(W/2,top()-30,tw.kind==='extra'?l.gTwistPop.extra:l.gTwistPop.delivery,false,true);sfx('aq_join');hud();}});
// The promise (every day from Day 1): a friend is promised the least grown spare (tagged ♥, +G_PROMISE_FOOD food). If it
// sulks before Show it swims off (it leaves the tank), the promise breaks and the day earns 1 star at most, so neglect
// costs something you can see from the first day. Told on the coach line at the start and with a pop where it leaves.
const G_BONUS_SHELLS=10,G_PROMISE_FROM=6,G_PROMISE_RULE_S=6,G_PROMISE_FOOD=4;
hook('newRun',r=>{const e=r.ext.growDays;if(!e||!r.noRefill||r.index<G_PROMISE_FROM||r.mode!=='grow'||r.cfg.tut)return;let b=-1;
 growRoles(r).forEach((ro,i)=>{if(ro.kind==='spare'&&(b<0||(r.fish[i].growth|0)<(r.fish[b].growth|0)))b=i;});if(b<0)return;
 r.fish[b].promise=true;e.promise=true;r.stock+=G_PROMISE_FOOD;r.stockMax+=G_PROMISE_FOOD;
 // the rule is said once, as the day opens (the tag stays short: ♥ n/m)
 e.twistMsg=L().gPromiseRule;e.twistUntil=G_PROMISE_RULE_S;
 // the first place (Days 1-3): the ♥ fish starts fed, so a new player meets the stake after learning to aim, not in the first 25 s
 if(r.index<3)r.fish[b].content=Math.max(r.fish[b].content,14);});
hook('update',(dt,r)=>{const e=r.ext.growDays;if(e&&e.promise&&!e.promiseTold){e.promiseTold=true;r.intro=Math.max(r.intro||0,7);}
 // A fish whose order line is met ("· ready") stays fed and keeps clear of the food, so the pellets go to the fish still
 // growing: a full fish no longer steals the fry's food. Days 1-3: the ♥ fish gets hungry at 60% of the usual rate.
 if(e&&r.cfg.order?.fish?.length&&!e.shown){const roles=growRoles(r);for(const [k,f] of r.fish.entries()){
  if(roles[k].kind==='ready'&&f.sulk<=0){if(f.hunger>=0){f.hunger=-1;f.warned=false;}f.content=Math.max(f.content,3);}// topped up every frame: it never runs out (no phantom hungry sound)
  else if(r.index<3&&f.promise&&f.hunger>0)f.hunger-=dt*.4;}
  // Days 1-2: while no growing fish is hungry, the one closest to hungry gets there three times as fast (less waiting); from Day 3 (a7 gap 1) bubbles come on their own clocks, so several stand at once
  if(r.index<2&&!r.fish.some((f,k)=>roles[k].kind==='need'&&f.hunger>=0&&f.sulk<=0)){let m=null;
   r.fish.forEach((f,k)=>{if(roles[k].kind==='need'&&f.sulk<=0&&f.hunger<0&&(!m||f.content<m.content))m=f;});if(m)m.content-=dt*2;}}
 // the broken promise's fish leaves the tank (after the fish loop, so no fish is skipped this frame); roles are read again
 if(e&&e.leaving){const f=e.leaving,k=r.fish.indexOf(f);e.leaving=null;if(k>=0){addPop(f.x,Math.max(top()+10,f.y-f.size-12),L().gPromisePop,true,true);r.fish.splice(k,1);e.roleNow=growRoles(r).map(ro=>ro.kind);hud();}}
 // a twist line that takes the ♥ fish into the order keeps the promise: the friend gets it with the order, so it is no longer at stake
 if(e&&e.promise&&!e.broke&&!e.kept&&r.cfg.order?.fish?.length){const k=r.fish.findIndex(f=>f.promise);
  if(k>=0&&e.twisted&&r.cfg.twist?.kind==='extra'&&!(r.t<(e.twistUntil||0))){const kind=growRoles(r)[k].kind;if(kind==='need'||kind==='ready'){r.fish[k].promise=false;e.kept=true;e.twistMsg=L().gPromiseOrder;e.twistUntil=r.t+5;r.intro=Math.max(r.intro||0,5);hud();}}}});
hook('sulk',f=>{const r=run,e=r&&r.mode==='grow'&&r.ext.growDays;if(!e||!f.promise||e.broke||e.shown||f.sleepy)return;const l=L();
 const k=r.fish.indexOf(f),kind=k<0?'':growRoles(r)[k].kind;if(kind!=='promise'&&kind!=='need')return;// a ready fish never sulks; a twist-taken one is released
 // a promised spare swims off; a ♥ fish that became an order fish another way (a trade, a feed past) breaks it and stays
 e.broke=true;f.promise=false;if(kind==='promise')e.leaving=f;e.twistMsg=kind==='promise'?l.gPromiseBroke:l.gPromiseBrokeStay;e.twistUntil=r.t+5;r.intro=Math.max(r.intro||0,5);sfx('aq_warn');hud();});
// Food that sinks clouds the water: the coach says why for 4 s, at most every 12 s (Grow & Show days).
gMud=r=>{const e=r.ext&&r.ext.growDays;if(!e||!r.noRefill)return;if(!(e.mudNext>r.t)){e.mudUntil=r.t+4;e.mudNext=r.t+12;hud();}};
// A tap lands on the hungry fish nearest it: within its body (+30 px) for the food picked, or on its bubble, which also
// picks that fish's food. The pellet drops just in front of the fish, so a crowd or a tag over it no longer eats the tap.
growSnap=(x,y)=>{const r=run;if(!r||!r.noRefill||!r.cfg.order?.fish?.length||!r.ext.growDays)return null;const e=r.ext.growDays,g=r.ext.grow;
 if(e.swapOffer||g&&g.armed)return null;let best=null,bd=Infinity,bub=false;
 for(const f of r.fish){if(f.hunger<0||f.sulk>0)continue;const db=gBubD(f,x,y),df=Math.hypot(x-f.x,y-f.y);
  if(db<=28&&db<bd){bd=db;best=f;bub=true;}else if(df<=f.size+30&&df<bd&&!(gTutStep(r)===3)){bd=df;best=f;bub=false;}}
 for(const f of r.fish){if(!f.stray)continue;const df=Math.hypot(x-f.x,y-f.y);if(df<=f.size+30&&df<bd)return {x:f.x,y:Math.max(12,f.y-f.size*.5),stray:f};}/* 21:20Z change 1: nearer wins, a tie goes to the order fish */
 if(!best)return null;if(best.type!==choice&&!(gTutStep(r)===3)){choose(best.type);/* bar B: no canvas tip; the coach line (gTapBubble) says it */}
 return {x:cap(best.x+cap((best.vx||0)*.3,-24,24),12,W-12),y:Math.max(12,best.y-10),fish:best};};
// aquarium-8c (director 21:08Z, option a): Day 2 has one fish that ordered nothing (f.stray, the shared green fry art). It is never
// hungry (no bubble, no sulk, no countdown), swims the normal paths, and eats any pellet that lands on it: a wasted scoop under
// both cards, said at once. Only a pellet a tap snapped to it is eaten (director 21:20Z change 1): one passing by is not. Its tag says so the first 8 s of the day, then stays short.
const G_STRAY_TOLD=8;
Object.assign(T.en,{gStrayTag:'No order: don\u2019t feed it',gStrayShort:'no order',gStrayFed:'Wrong fish: it ordered nothing (\u22121 scoop)'});
Object.assign(T.zh,{gStrayTag:'它没点单，别喂它',gStrayShort:'没点单',gStrayFed:'喂错了：它没点单（\u22121 勺）'});
hook('update',(dt,r)=>{const e=r.mode==='grow'&&r.ext.growDays;if(!e||r.ended)return;
 for(const f of r.fish){if(!f.stray)continue;if(e.strayTold==null)e.strayTold=r.t+G_STRAY_TOLD;f.hunger=-1;f.content=99;f.sulk=0;f.warned=true;
  for(let i=r.pellets.length-1;i>=0;i--){const p=r.pellets[i];if(p.feast||p.toStray!==f||Math.hypot(f.x-p.x,f.y-p.y)>=f.size*.85+20)continue;/* 21:20Z change 1: only a tap that snapped to it costs */
   r.pellets.splice(i,1);e.strayFed=(e.strayFed||0)+1;f.eatFlash=.28;breakCombo();
   addPop(f.x,f.y-f.size-12,L().gStrayFed,true);sfx('aq_warn');hud();}}});
// line 6 UI. Keep/sell and the upgrade are sheets on the result card with 44 px buttons; each says its effect before the tap (H3),
// and what it did after (H1). The food they add shows on the day's map line and in the day's scoop total (H2).
Object.assign(T.en,{gKeepHead:'Tonight: keep or sell? · home tank {n}/{m}',gSellBtn:'Sell +{n} shells',gKeepBtn:'Keep · food +{k} scoops tomorrow only · its home slot stays taken',gHomeFull:'Home tank full',
 gSold:'sold +{n} shells · {t} shells now',gKept:'kept · food +{k} scoops tomorrow',gUpHead:'Only one upgrade, ever (it lasts) · you have {t} shells',
 gUp:{feeder:'Auto-feeder · food +{f} scoops every day · {c} shells',filter:'Filter · water clouds half as fast · food ±0 scoops · {c} shells'},gUpName:{feeder:'Auto-feeder',filter:'Filter'},
 gUpOwned:'{u}: yours',gUpBought:'Bought {u}: −{c} shells · {t} left',gUpShort:'{n} shells short',gUpLater:'Upgrade: {c} shells · you have {t}',gExtraFood:'Today +{k} scoops: {why}',gFryWhy:'kept fish +{n}',gFeederWhy:'auto-feeder +{n}'});
Object.assign(T.zh,{gKeepHead:'今晚：留下还是卖掉？· 家里鱼缸 {n}/{m}',gSellBtn:'卖掉 +{n} 贝壳',gKeepBtn:'留下 · 只有明天鱼食 +{k} 勺 · 鱼缸位一直占着',gHomeFull:'家里鱼缸满了',
 gSold:'已卖 +{n} 贝壳 · 现有 {t} 贝壳',gKept:'已留下 · 明天鱼食 +{k} 勺',gUpHead:'只能选一个升级（一直有效）· 你有 {t} 贝壳',
 gUp:{feeder:'自动投食器 · 每天鱼食 +{f} 勺 · {c} 贝壳',filter:'过滤器 · 水变浑慢一半 · 鱼食 ±0 勺 · {c} 贝壳'},gUpName:{feeder:'自动投食器',filter:'过滤器'},
 gUpOwned:'{u}：已拥有',gUpBought:'已买{u}：−{c} 贝壳 · 剩 {t}',gUpShort:'还差 {n} 贝壳',gUpLater:'升级：{c} 贝壳 · 你有 {t}',gExtraFood:'今天多 {k} 勺：{why}',gFryWhy:'留下的鱼 +{n}',gFeederWhy:'自动投食器 +{n}'});
const gExtraFor=i=>{const g=growData(),fry=g.fry&&g.fry.day===i?g.fry.k*G_FRY_FOOD:0,feed=i>G_UP_FROM&&(g.ups||[]).includes('feeder')?G_UPS[0].food:0;return {fry,feed,k:fry+feed};};
function gExtraUi(i){const l=L(),x=gExtraFor(i);if(!x.k)return null;
 return h('p',{class:'small g-extra-food'},tr(l.gExtraFood,{k:x.k,why:[x.fry?tr(l.gFryWhy,{n:x.fry}):'',x.feed?tr(l.gFeederWhy,{n:x.feed}):''].filter(Boolean).join(' · ')}));}
function gKeepUi(r){const box=h('div',{class:'g-sheet g-keep',role:'group'});
 const draw=()=>{const l=L(),g=growData(),room=G_HOME-(g.home||[]).length;
  box.replaceChildren(h('p',{class:'g-sheet-h'},tr(l.gKeepHead,{n:(g.home||[]).length,m:G_HOME})),...r.keep.map((x,i)=>{const nm=gLineText({n:1,type:x.type,stage:x.stage});
   if(x.done)return h('p',{class:'small g-keep-done','data-keep':i},nm+' · '+(x.done==='sell'?tr(l.gSold,{n:x.price,t:save.shells}):tr(l.gKept,{k:G_FRY_FOOD})));
   return h('div',{class:'g-keep-row','data-keep':i},h('span',{class:'g-keep-name'},nm),
    h('button',{class:'ghost g-sell',type:'button',on:()=>{if(x.done)return;save.shells+=x.price;x.done='sell';persist();sfx('aq_pick');draw();overlay.querySelector('.g-up')?._draw?.();hud();}},tr(l.gSellBtn,{n:x.price})),
    h('button',{class:'ghost g-keepb',type:'button',disabled:room<=0,on:()=>{const g=growData();if(x.done||(g.home||[]).length>=G_HOME)return;g.home=[...(g.home||[]),x.type+'-'+x.stage];
     g.fry={day:r.index+1,k:(g.fry&&g.fry.day===r.index+1?g.fry.k:0)+1};x.done='keep';persist();sfx('aq_join');draw();}},room>0?tr(l.gKeepBtn,{k:G_FRY_FOOD}):l.gHomeFull));}));};
 draw();return box;}
function gUpUi(r){const box=h('div',{class:'g-sheet g-up',role:'group'});
 const draw=()=>{const l=L(),g=growData(),own=g.ups||[],low=Math.min(...G_UPS.map(u=>u.cost));
  /* Day 12 fit bar (37c49ecb1): the finale's card is the tallest, and at 320x568 two greyed upgrade buttons pushed its result rows
     under the buttons. On the finale, while no upgrade is affordable, the sheet is one line (price and shells); Days 7-11 keep
     the full sheet with each upgrade's effect and shortfall (a8c line6 H3). */
  box.classList.toggle('g-up-later',!!r.cfg.finale&&!r.up.picked&&!own.length&&save.shells<low);
  if(box.classList.contains('g-up-later')){box.replaceChildren(h('p',{class:'small g-up-line'},tr(l.gUpLater,{c:low,t:save.shells})));return;}/* a sale on this card redraws it (box._draw) */
  box.replaceChildren(h('p',{class:'g-sheet-h'},tr(l.gUpHead,{t:save.shells})),...G_UPS.map(u=>{const name=l.gUpName[u.id];
   if(r.up.picked===u.id)return h('p',{class:'small g-up-done','data-up':u.id},tr(l.gUpBought,{u:name,c:u.cost,t:save.shells}));
   if(own.includes(u.id))return h('p',{class:'small g-up-done','data-up':u.id},tr(l.gUpOwned,{u:name}));
   const short=Math.max(0,u.cost-save.shells);
   return h('button',{class:'ghost g-upb',type:'button','data-up':u.id,disabled:!!r.up.picked||short>0,on:()=>{const g=growData();if(r.up.picked||save.shells<u.cost||(g.ups||[]).includes(u.id))return;
    save.shells-=u.cost;g.ups=[...(g.ups||[]),u.id];r.up.picked=u.id;persist();sfx('aq_join');draw();hud();}},tr(l.gUp[u.id],{c:u.cost,f:u.food})+(short>0&&!r.up.picked?' · '+tr(l.gUpShort,{n:short}):''));}));};
 box._draw=draw;draw();return box;}
hook('newRun',r=>{const e=r.ext.growDays;if(!e||r.mode!=='grow'||!r.noRefill||r.cfg.tut)return;const g=growData(),x=gExtraFor(r.index);
 if(x.k){r.stock+=x.k;r.stockMax+=x.k;e.extraFood=x;}r.sludgeW=r.index>G_UP_FROM&&(g.ups||[]).includes('filter')?3.5:7;});
// The out-of-food swap: while it is offered, a tap on a spare (or bonus) fish gives it to the passer-by for food.
// the order is ready but the bonus is not: the coach says what Show now gives up (stranger 35db6edc point 3)
const gBonusMet=r=>r.cfg.bonus==='grow'?r.fish.some(f=>f.bonusTo&&(f.stage|0)>=f.bonusTo):r.cfg.bonus==='rare'?r.fish.some(f=>f.stage>=3):true;
const G_STAR_AFTER=4,gStarWakeAt=r=>{const e=r.ext.growDays||{};return Math.max(r.cfg.time*.5,e.filledLeft>=0?e.filledLeft-G_STAR_AFTER:-1);};
Object.assign(T.en,{gBonusTag:'+shells',gAutoPop:'Tap a bubble: food picks itself'});Object.assign(T.zh,{gBonusTag:'+贝壳',gAutoPop:'点气泡就会自动换鱼食'});
// Day 2's one new thing (stranger 2e7507e5: "no tension"): the visitor tips +5 shells if the order is shown within 40 s of play.
// Stars are unchanged (frozen line 1); the idle hold still holds this clock, so Day 2 cannot be lost by waiting.
const G_TIP_DAY=1,G_TIP_LAST=3,G_TIP_S=20,G_TIP_SHELLS=5;// Days 3-4: tip (Show by 20 s) or bonus (wakes 5 s after the order is ready), rarely both: a priced either/or
Object.assign(T.en,{gTipRule:'{v} tips +5 shells if you Show within {n} s',gTipLeft:'Tip\u00a0{n}s',gTipWon:'Quick-show tip: +5 shells!'});
Object.assign(T.zh,{gTipRule:'{v}说：{n} 秒内给我看，打赏 5 贝壳',gTipLeft:'打赏\u00a0{n}秒',gTipWon:'及时给客人看：打赏 +5 贝壳！'});
const gTipLeft=r=>{const e=r.ext.growDays||{};return Math.max(0,Math.ceil(G_TIP_S-(e.played??(r.cfg.time-r.time))));};
hook('update',(dt,r)=>{const e=r.mode==='grow'&&r.ext.growDays;if(e&&e.tip&&!e.shown&&!r.ended)e.played=r.cfg.time-r.time;});
hook('newRun',r=>{const e=r.ext.growDays;if(!e||r.mode!=='grow'||r.index<G_TIP_DAY||r.index>G_TIP_LAST||r.cfg.tut)return;e.tip=true;});
// fish with a bubble up are kept apart, so a bubble never sits on another fish's nose
hook('update',(dt,r)=>{if(r.mode!=='grow'||!r.ext.growDays)return;const fs=r.fish;for(let i=0;i<fs.length;i++)for(let j=i+1;j<fs.length;j++){const a=fs[i],b=fs[j];if(a.stray||b.stray||a._bud===b||b._bud===a)continue;/* next round: a spare and the order fish it swims beside *//* 8c (a): the stray swims the normal paths, not kept away from bubbles */
 const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)||1,need=(a.size+b.size)*1.1;if(d>=need)continue;
 const k=Math.min(120*dt,(need-d)/2),ux=dx/d,uy=dy/d;a.x=cap(a.x-ux*k,24,W-24);b.x=cap(b.x+ux*k,24,W-24);a.y=cap(a.y-uy*k,top()+40,H-40);b.y=cap(b.y+uy*k,top()+40,H-40);}});
// Days 1-2 have no dead wait (director 10:21Z): after a feed, if no order fish is hungry, the next one is hungry within about 1.5 s.
hook('fed',f=>{const r=run;if(!r||r.mode!=='grow'||r.index>1||!r.ext.growDays||!r.cfg.order?.fish?.length)return;const roles=growRoles(r);
 if(r.fish.some((x,k)=>roles[k].kind==='need'&&x.hunger>=0&&x.sulk<=0))return;let m=null;
 r.fish.forEach((x,k)=>{if(roles[k].kind==='need'&&x.sulk<=0&&x.hunger<0&&(!m||(m===f&&x!==f)||x.content<m.content&&x!==f))m=x;});if(m)m.content=Math.min(m.content,1.5);});
Object.assign(T.en,{gWakeAt:'after order'});Object.assign(T.zh,{gWakeAt:'备齐后饿'});
// A5 (director 12:27Z): Day 2 "Who first?" and the clouded water; Day 3 keeps the pairing (busy order, see GAMEPLAY-PLAN A5).
const G_PAIR_DAY=1,G_PAIR_LAST=2,G_PAIR_HUNGER=2.6,G_PAIR_MUD=3;// Day 3: a sulk = 3 sludge (-21% water for 25 s)
const G_CLOUD_START=5,G_CLOUD_RATE=2,G_CLOUD_CLEAR=.3,G_WHO_SHELLS=10,G_WHO_SULK=15;// director 12:40Z: -15%, so a fast N-first player can still keep 70%
Object.assign(T.en,{gCloudRule:'Hungry fish cloud the water: feed fast to keep 70%',gWhoRule:'One eats first: {a} +10, {b} sulks, water −15%',
 gWhoN:' · first: +10',gWhoU:' · second: sulks, water −15%',gWhoWon:'+10 shells!',gWhoLost:'Bonus lost'});
Object.assign(T.zh,{gCloudRule:'饿着的鱼会弄浑水：快喂，保持 70%',gWhoRule:'只能先喂一条：先喂{a} +10，{b}会闹脾气，水 −15%',
 gWhoN:' · 先喂 +10',gWhoU:' · 后喂会闹 · 水 −15%',gWhoWon:'+10 贝壳！',gWhoLost:'奖励没了'});
const gWhoTag=(r,f)=>'';/* bar B: the who-first rule is said once, in the coach line (gWhoRule), not again on the tags */
hook('fed',f=>{const r=run;if(!r||r.mode!=='grow'||r.index<G_PAIR_DAY||r.index>G_PAIR_LAST||!r.ext.growDays||r.cfg.tut)return;const e=r.ext.growDays,roles=growRoles(r),k=r.fish.indexOf(f);
 /* bar B: the Day 2 canvas tip is dropped (the coach line says it) */
 if(r.index===G_PAIR_DAY){const w=e.who;
  if(w&&!w.done&&(f===w.n||f===w.u)){w.done=true;w.pick=f===w.n?'n':'u';
   if(f===w.n){r.shells+=G_WHO_SHELLS;addPop(f.x,Math.max(top()+10,f.y-f.size-30),L().gWhoWon);if(w.u.sulk<=0&&w.u.hunger>=0){w.u.hunger=999;w.u.whoSulk=true;}}
   else addPop(w.n.x,Math.max(top()+10,w.n.y-w.n.size-30),L().gWhoLost,true);hud();return;}
  // the round: this feed leaves the fish one bite from Adult, and the other order fish is still growing
  if(!w&&k>=0&&roles[k].kind==='need'&&(f.growth|0)===GROW_AT[roles[k].target]-1){const j=r.fish.findIndex((x,i)=>i!==k&&roles[i].kind==='need'&&x.sulk<=0);
   if(j>=0){const u=r.fish[j];e.who={n:f,u,done:false};f.content=Math.min(f.content,1.5);u.content=Math.min(u.content,1.5);if(u.hunger>=0)u.content=1.5,u.hunger=-1;
    e.twistMsg=tr(L().gWhoRule,{a:L().gNoun[f.type],b:L().gNoun[u.type]});e.twistUntil=r.t+7;r.intro=Math.max(r.intro||0,7);hud();}}
  return;}
 // Day 3: the fed order fish comes back with the other one (two bubbles), so filling the order stays busy
 if(k>=0&&roles[k].kind==='bonus')f.content=Math.min(f.content,1.2);// the priced wait: its 2nd feed comes right after the 1st
 if(k>=0&&roles[k].kind==='need')f.content=G_WAIT;});/* addendum aquarium-8 (19:02Z): from Day 3 a fed order fish waits G_WAIT s for its next bubble */
hook('fed',f=>{const r=run;if(!r||r.mode!=='grow'||r.index!==3||!r.ext.growDays||r.cfg.tut)return;const roles=growRoles(r),k=r.fish.indexOf(f);if(k>=0&&roles[k].kind==='need')f.content=G_WAIT;});
hook('newRun',r=>{const e=r.ext.growDays;if(!e||r.mode!=='grow'||r.cfg.tut||r.index<G_PAIR_DAY||r.index>G_PAIR_LAST)return;r.cloud=r.index===G_PAIR_DAY?G_CLOUD_START:0;r.water=100-r.cloud;
 if(r.index===G_PAIR_DAY){r.sulkMud=0;e.twistMsg=L().gCloudRule;e.twistUntil=5;e.tipLater=true;}else r.sulkMud=G_PAIR_MUD;});
// Day 2: a sulk's water cost is held to Show (in the cloud, not a 25 s sludge)
// scorer F r2 #2: the Day 4 current, said with its direction before it moves a bubble
Object.assign(T.en,{gCurrentR:'The current → carries bubbles right: tap when the fish swims upstream',gCurrentL:'The current ← carries bubbles left: tap when the fish swims upstream',gPlaceRule:{1:'the current drifts bubbles: tap when the fish swims upstream'}});Object.assign(T.zh,{gCurrentR:'水流 → 会把气泡往右带：等鱼游到上游再点',gCurrentL:'水流 ← 会把气泡往左带：等鱼游到上游再点',gPlaceRule:{1:'水流会带偏气泡：等鱼游到上游再点'}});
hook('newRun',r=>{const e=r.ext.growDays;if(!e||r.mode!=='grow'||r.index!==3||!r.cfg.current)return;e.twistMsg=r.cfg.current>0?L().gCurrentR:L().gCurrentL;e.twistUntil=7;});
hook('sulk',f=>{const r=run;if(r&&r.mode==='grow'&&r.index===G_PAIR_DAY&&r.ext.growDays&&!r.cfg.tut)r.cloud=(r.cloud||0)+G_WHO_SULK;});
hook('update',(dt,r)=>{const e=r.mode==='grow'&&r.index>=G_PAIR_DAY&&r.index<=G_PAIR_LAST&&r.ext.growDays;if(!e||e.shown||r.cfg.tut)return;
 if(e.tipLater&&r.t>=5){e.tipLater=false;if(!(e.who&&!e.who.done&&e.twistUntil>r.t))e.twistMsg=tr(L().gTipRule,{v:gVisitor(r.cfg)[0],n:G_TIP_S}),e.twistUntil=r.t+5;}
 if(e.idle)return;const roles=growRoles(r);let n=0;
 // Who first?: the two come back hungry together (one hungry pulls the other), so the pick is always offered
 const w=e.who;if(w&&!w.done&&w.n.sulk<=0&&w.u.sulk<=0&&(w.n.hunger>=0)!==(w.u.hunger>=0)){const z=w.n.hunger>=0?w.u:w.n;z.content=0;z.hunger=0;z.warned=false;}r.fish.forEach((f,k)=>{if(roles[k].kind==='need'&&f.hunger>=0&&f.sulk<=0)n++;});
 r.cloud=Math.max(0,Math.min(70,(r.cloud||0)+dt*(n*G_CLOUD_RATE-(n?0:G_CLOUD_CLEAR))));if(n&&r.cloud<70){e.hungerCloud=(e.hungerCloud||0)+dt*n*G_CLOUD_RATE;e.hungerSecs=(e.hungerSecs||0)+dt*n;}});
// Day 3 only: while the player taps, order fish get hungry faster (an idle player never sulks: line 3)
hook('update',(dt,r)=>{const e=r.mode==='grow'&&r.index===G_PAIR_LAST&&r.ext.growDays;if(!e||e.idle||e.shown||r.cfg.tut||r.ext.lastIn==null||r.t-r.ext.lastIn>=3)return;const roles=growRoles(r);
 r.fish.forEach((f,k)=>{if(roles[k].kind==='need'&&f.hunger>=0&&f.sulk<=0)f.hunger+=dt*(G_PAIR_HUNGER-1);});});
// scorer F 2fe5d0df / director 15:1xZ (aquarium-7): rules before they bite.
// the hungry-fish share of the water loss, for the card; level order fish (same growth) get the plain hint
const gHungerPts=r=>Math.round(Math.min(r.ext.growDays?.hungerCloud||0,100-gWaterNow(r)));
gLevel=r=>{const ro=growRoles(r),g=r.fish.filter((f,k)=>ro[k].kind==='need').map(f=>f.growth|0);return g.length>1&&g.every(x=>x===g[0]);};
// below 70%: the meter turns red and pulses (CSS .murky) and one loud line, once per day
Object.assign(T.en,{gMurky:'Water is clouding! Feed the hungry fish first',gPreSulk:'sulks soon: clouds the water'});Object.assign(T.zh,{gMurky:'水变浑了！先喂饿着的鱼',gPreSulk:'要闹脾气了：水会变浑'});
hook('update',(dt,r)=>{const e=r.mode==='grow'&&r.ext.growDays;if(!e||e.shown||r.cfg.tut||gWaterNow(r)>=70)return;
 if(!e.murkPop){e.murkPop=true;addPop(W/2,top()+24,L().gMurky,true,true);sfx('aq_warn');}// the toast at once
 if(e.murkTold||e.twistUntil>r.t||e.sulkN>0)return;e.murkTold=true;e.twistMsg=L().gMurky;e.twistUntil=r.t+4;r.intro=Math.max(r.intro||0,4);hud();});// the coach line when no other line is up
// before a sulk bites: once its bubble has waited about 3 s, an order fish counts down to the sulk on its tag
const gPreSulkN=(r,f)=>{if(!r||r.mode!=='grow'||r.cfg.tut||f.sulk>0||f.hunger<0)return 0;const left=f.sp.peck+f.sp.starve*r.patience-f.hunger;return left>0&&f.hunger>=3?Math.ceil(left):0;};// once a bubble has waited about 3 s
Object.assign(T.en,{gSulkWater:'A sulk clouds the water: under 70% costs the 2nd star',gSulkLeft:'sulks {n}s',gSulkWait:'It is sulking: feed it again soon'});Object.assign(T.zh,{gSulkWater:'闹脾气会弄浑水：低于 70% 就少 1 颗星',gSulkLeft:'闹 {n} 秒',gSulkWait:'它在闹脾气：等会儿再喂它'});
// scorer C 06a9cb01 #1: a sulk with nothing else to feed reads as a stall; its seconds count down on the fish and in the coach
const gSulkOnly=r=>{const ro=growRoles(r);let m=0,hungry=false;r.fish.forEach((f,k)=>{if(ro[k].kind!=='need')return;if(f.sulk>0)m=Math.max(m,f.sulk);else if(f.hunger>=0)hungry=true;});return hungry?0:Math.ceil(m);};
hook('update',(dt,r)=>{const e=r.mode==='grow'&&r.ext.growDays;if(!e||e.shown||r.cfg.tut||!r.cfg.order?.fish?.length)return;const n=gSulkOnly(r);if(n!==(e.sulkN|0)){e.sulkN=n;hud();}});
hook('sulk',f=>{const r=run,e=r&&r.mode==='grow'&&r.ext.growDays;if(!e||r.index>3||e.sulkTold)return;e.sulkTold=true;e.twistMsg=L().gSulkWater;e.twistUntil=r.t+5;r.intro=Math.max(r.intro||0,5);});
const G_SWAP_FOOD=2,gSwappable=r=>growRoles(r).map((ro,i)=>ro.kind==='spare'||ro.kind==='bonus'||ro.kind==='promise'?i:-1).filter(i=>i>=0);
hook('drop',(x,y)=>{const r=run,e=r&&r.mode==='grow'&&r.ext.growDays;if(!e||!e.swapOffer||r.stock>0)return;
 let best=-1,bd=Infinity;for(const i of gSwappable(r)){const f=r.fish[i],d=Math.hypot(f.x-x,f.y-y);if(d<f.size+16&&d<bd){bd=d;best=i;}}
 if(best<0)return;const f=r.fish[best],l=L();r.fish.splice(best,1);r.stock+=G_SWAP_FOOD;e.swaps=(e.swaps||0)+1;e.outAt=null;e.swapOffer=false;
 e.twistMsg=tr(l.gSwapDone,{n:G_SWAP_FOOD});e.twistUntil=r.t+4;r.intro=Math.max(r.intro||0,4);
 addPop(f.x,f.y-f.size-12,tr(l.gSwapPop,{n:G_SWAP_FOOD}),false,true);sfx('aq_join');hud();return false;});
hook('fed',f=>{const r=run,e=r&&r.mode==='grow'&&r.ext.growDays;if(!e||!e.roleNow)return;const k=r.fish.indexOf(f),kind=e.roleNow[k]||'spare';
 e.fedBy=e.fedBy||{need:0,ready:0,spare:0,promise:0};e.fedBy[kind]=(e.fedBy[kind]||0)+1;});
// Show: once the order is filled, a Show button (in the Trade button's place) ends the day now, so the water and sulks are
// judged as they are. Keep feeding for a rare fish or the bonus, or show while the tank is clean: the player's call.
const showBtn=h('button',{class:'trade-btn show-btn',id:'showBtn',type:'button',hidden:true});
showBtn.addEventListener('click',()=>{const r=run;if(!r||r.mode!=='grow'||r.ended||state!=='playing'||!r.cfg.order?.fish?.length||!gOrderState(r).filled)return;
 r.ext.growDays.shown=true;r.time=Math.min(r.time,.001);});
$('tradeBtn').after(showBtn);
hook('hud',r=>{
 // F1: on Grow & Show screens with no day running, Start is the one action: the food tray is inactive and the coach is quiet.
 const pre=document.body.classList.contains('grow-ui')&&!(r&&r.mode==='grow'&&(state==='playing'||state==='paused'));
 if(document.body.classList.contains('pre-play')!==pre){document.body.classList.toggle('pre-play',pre);document.querySelectorAll('.food').forEach(b=>{b.disabled=pre;});}
 if(pre&&$('coach').textContent)$('coach').textContent='';
 const grow=!!r&&r.mode==='grow'&&!!r.ext.growDays&&!(r.ended&&screen===growMapScreen),gt=$('goalTxt');/* a8 touch play: the map after a day showed the ended run */gt.classList.toggle('g-order',grow);if(!grow){showBtn.hidden=true;
  // On the Grow & Show map (no run): the HUD shows the next day's order and length, not the classic goal and tray.
  if((!r||r.ended)&&document.body.classList.contains('grow-ui')){const l=L(),g=growData(),cfg=growDay(gNextDay(g));$('goalLbl').textContent=tr(l.gOrderOf,{v:gVisitor(cfg)[0]});gt.textContent=gOrderText(cfg);
   gt.classList.add('g-order');$('goalFill').style.width='0%';$('time').textContent=String(cfg.time);$('stock').textContent='';}
  return;}
 const l=L(),e=r.ext.growDays,s=gOrderState(r),o=r.cfg.order;
 // F6: a first Day 1 opens on the how-to-feed tip (the goal is already on the map card and the HUD order line)
 if(!e.intro){e.intro=true;r.intro=r.coachStep===1?0:6;}
 // The live budget: bites the order still needs against the food left, so every spare feed is a visible spend (short form at 360 px and below).
 if(o.fish.length&&!s.filled&&r.index>1){let need=0;growRoles(r).forEach((ro,i)=>{if(ro.kind==='need')need+=Math.max(0,GROW_AT[ro.target]-(r.fish[i].growth|0));});
  const sp=r.stock-need,nar=innerWidth<=360,t=$('stock').textContent+' · '+tr(sp>=0?(nar?l.gBudgetN:l.gBudget):(nar?l.gBudgetShortN:l.gBudgetShort),{k:need,s:sp,n:-sp});if($('stock').textContent!==t)$('stock').textContent=t;}
 r.introText=()=>{const v=gVisitor(r.cfg);return e.twistMsg&&r.t<e.twistUntil?e.twistMsg:e.told?(r.cfg.bonus&&!gBonusMet(r)?tr(e.tip&&gTipLeft(r)>0?L().gShowHowTip:L().gShowHow,{v:v[0],n:Math.max(1,Math.ceil(Math.max(0,r.time-gStarWakeAt(r))+4))}):tr(L().gShowHowNo,{v:v[0]})):gWantsLine(r.cfg);};/* bar B: one sentence; the food count is on the chip */
 // first tip with no bubble showing yet: say to wait for one (a fish eats only while it shows its food bubble); the
 // intro, twist and swap lines and an urgent food warning all win over it
 if(state==='playing'&&r.coachStep===1&&r.stock>3){const c=$('coach'),ro=gSpareDay(r)&&r.cfg.order?.fish?.length?growRoles(r):null,up=k=>r.fish[k].hunger>=0&&r.fish[k].sulk<=0,ord=k=>!ro||['need','bonus','promise'].includes(ro[k]?.kind),m=r.fish.some((f,k)=>up(k)&&ord(k))?l.gTapBubble:r.fish.some((f,k)=>f.sulk<=0&&f.hunger>=f.sp.peck&&ro?.[k]?.kind==='spare')?l.gSpareHungry:l.gWaitBubble;/* rule H2: only an order fish's bubble is the one to tap; a spare's bubble alone is left */if(!c.classList.contains('urgent')&&c.textContent!==m)c.textContent=m;}
 // food that clouds the water: say why, once in a while (the intro, twist and swap lines win over it)
 if(state==='playing'&&e.mudUntil>r.t&&r.stock>3){const c=$('coach'),m=l.gMudWhy;if(!c.classList.contains('urgent')&&c.textContent!==m)c.textContent=m;}
 if(state==='playing'&&r.intro>0){const c=$('coach'),m=r.introText();if(c.textContent!==m)c.textContent=m;c.classList.remove('urgent');}
 // The out-of-food swap offer wins over every other coach line (a hungry-fish alert or a first-day tip would hide it).
 if(state==='playing'&&e.swapOffer){const c=$('coach'),m=tr(l.gSwapNow,{n:G_SWAP_FOOD});if(c.textContent!==m)c.textContent=m;c.classList.add('urgent');}
 const can=!r.ended&&(state==='playing'||state==='paused')&&o.fish.length>0&&s.filled;if(showBtn.hidden!==!can)showBtn.hidden=!can;
 if(can){$('tradeBtn').hidden=true;const t=tr(l.gShow,{v:gVisitor(r.cfg)[0]});if(showBtn.textContent!==t)showBtn.textContent=t;
  if(!e.told&&state==='playing'){e.told=true;r.intro=6;}}
 {const t=tr(l.gOrderOf,{v:gVisitor(r.cfg)[0]});if($('goalLbl').textContent!==t)$('goalLbl').textContent=t;}
 // Every unfilled line of the order, and its water mark while unmet: all of them where the chip is wide, else the first
 // one and "+n more" (the start card and the coach line give the whole order).
 const todo=o.fish.map((x,k)=>s.got[k]<x.n?tr(l.gHudLine,{h:s.got[k],n:x.n,s:l.gStage[x.stage],c:l.gNoun[x.type]}):'').filter(Boolean);
 if(o.water&&!s.waterOk)todo.push(tr(l.gHudWater,{h:gWaterNow(r),w:o.water}));
 const wide=gt.parentElement.clientWidth>=360,txt=!todo.length?l.gReady:todo.join(' · ');gt.classList.toggle('two',!wide&&todo.length>1);
 if(gt.textContent!==txt)gt.textContent=txt;
 $('goalFill').style.width=cap(s.have/Math.max(1,s.need)*100,0,100)+'%';
});
const gEntryName=k=>{const [t,s]=k.split('-').map(Number),l=L();return tr(l.gEntry,{s:l.gStageCap[s],c:l.gNoun[t]})+' · '+l.places[Number(k.split('-')[2])];};
// One plain line on why a day missed a star: where the food went, what clouded the water, or what the bonus lacked.
// en singular: '1 sulks' -> '1 sulk' (also overfeeds, missed pellets); zh counts take no plural
const gOne=t=>lang==='en'?t.replace(/\b1 (sulk|overfeed|missed pellet)s\b/g,'1 $1'):t;
function gWhy(r,{c1,c2,c3,bell,e}){const l=L(),fb=e.fedBy||{need:0,ready:0,spare:0},g=r.ext.grow||{overfed:0},mmss=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
 if(!c1){if(!bell)return r.water<=.5?tr(l.gWhyMud,{w:0,h:gHungerPts(r),s:Math.round(r.ext.growDays?.hungerSecs||0),k:r.sulks,o:g.overfed,m:r.wasted}):'';let left=0;growRoles(r).forEach((ro,i)=>{if(ro.kind==='need')left+=Math.max(0,GROW_AT[ro.target]-(r.fish[i].growth|0));});
  const away=fb.spare+fb.ready+(fb.promise||0);
  if(!left&&r.cfg.order.water&&!gOrderState(r).waterOk)return tr(l.gWhyWaterOrd,{w:gWaterNow(r),n:r.cfg.order.water})+' '+tr(l.gWhyMud,{w:gWaterNow(r),h:gHungerPts(r),s:Math.round(r.ext.growDays?.hungerSecs||0),k:r.sulks,o:g.overfed,m:r.wasted});
  if(e.dryT!=null)return tr(l.gWhyFood,{t:mmss(e.dryT),a:away,w:r.wasted,o:g.overfed,n:left});
  if(r.cfg.order.water&&!gOrderState(r).waterOk&&!left)return tr(l.gWhyMud,{w:gWaterNow(r),h:gHungerPts(r),s:Math.round(r.ext.growDays?.hungerSecs||0),k:r.sulks,o:g.overfed,m:r.wasted});
  return tr(l.gWhyTime,{n:left});}
 if(!c2)return tr(l.gWhyMud,{w:gWaterNow(r),h:gHungerPts(r),s:Math.round(r.ext.growDays?.hungerSecs||0),k:r.sulks,o:g.overfed,m:r.wasted});
 if(!c3&&e.swaps)return l.gWhySwap;
 if(!c3&&e.broke)return l.gWhyPromise;
 if(r.cfg.bonus&&!e.bonusOkNow)return tr(l.gWhyBonus[r.cfg.bonus],{k:r.sulks,t:Math.max(0,Math.floor(e.filledLeft)),w:gWaterNow(r)});
 return '';}
growEnd=(r,reason)=>{
 if(r.index===0&&gJ3Drop)gJ3Drop(r,false);
 const g=growData();g.tried=true;const s=gOrderState(r),e=r.ext.growDays||{filledLeft:-1},bell=reason==='time';
 const c1=bell&&s.filled,c2=c1&&gWaterNow(r)>=70;
 const bonusOk={nosulk:r.sulks===0,spare:e.filledLeft>=G_SPARE&&r.sulks<=1,water90:gWaterNow(r)>=90,rare:r.fish.some(f=>f.stage>=3),grow:r.fish.some(f=>f.bonusTo&&(f.stage|0)>=f.bonusTo)}[r.cfg.bonus];
 const sh0=r.shells;/* first-play R2: shells from feeding (and a who-first bonus) before the day's paid rows */let boardPaid=0;const boardMiss=[],boardLate=[];if(r.cfg.board)for(const c of r.cfg.board){const ok=s.got.slice(c.from,c.to).every((n,j)=>n>=r.cfg.order.fish[c.from+j].n);const secs=G_BOARD[r.index]?.cards[c.k]?.secs,at=e.cardAt?.[c.k];
  // a8 line 3: a card filled after its time pays half, so time (and the coax that buys it) is worth food
  if(ok&&bell){const late=(secs&&!(at<=secs))||!!e.rescued,cp=G_CLEAN_PAY[r.index],wn=cp&&cp.k===c.k&&!(c2&&!e.swaps&&!e.broke&&!e.rescued&&!(r.index<=2&&gWaste(r)>0))?1:0;/* R2: no ★3 */let pay=late?Math.round(c.reward/2):c.reward;const wcut=wn>0&&pay>cp.pay;if(wcut)pay=cp.pay;boardPaid+=pay;if(wcut)boardLate.push({k:c.k,pay,waste:wn});else if(late)boardLate.push({k:c.k,pay,secs,nb:!!e.rescued});}/* R2: B's clean-play pay *//* 8b bot: the neighbour's scoops also cost half the pay */else boardMiss.push(c);}r.shells+=boardPaid;
 const c3=c2&&!e.swaps&&!e.broke&&!e.rescued&&!(r.index<=2&&gWaste(r)>0),st=(c1?1:0)+(c2?1:0)+(c3?1:0),bonusWon=c1&&!!r.cfg.bonus&&!!bonusOk;if(bonusWon)r.shells+=G_BONUS_SHELLS;// a clean clear is 3 stars; the bonus pays shells
 const dl=gDaily(g),dailyWon=!!dl&&!dl.done&&dl.day===r.index&&st===3;if(dailyWon){r.shells+=G_DAILY_SHELLS;g.daily={date:dl.date};}
 const tipWon=!!e.tip&&c1&&gTipLeft(r)>0;if(tipWon)r.shells+=G_TIP_SHELLS;
 const tale=r.index===0&&st>0&&!g.days[0];/* story ch1: the first Day 1 clear opens the silhouette page and shows the door notice */
 g.days[r.index]=Math.max(g.days[r.index],st);
 if(st>0&&g.fry&&g.fry.day===r.index)delete g.fry;
 let keep=null;if(r.index>=G_KEEP_FROM&&st>0&&!r.cfg.tut){const ro=growRoles(r);keep=r.fish.map((f,k)=>({f,k})).filter(({f,k})=>ro[k].kind!=='ready'&&ro[k].kind!=='need'&&!f.stray&&(f.stage|0)>=1).slice(0,3).map(({f})=>({type:f.type,stage:f.stage|0,price:G_SELL[f.stage|0],done:null}));if(!keep.length)keep=null;}
 const up=r.index>=G_UP_FROM&&st>0&&!r.cfg.tut&&!(g.ups||[]).length?{picked:null}:null;// one upgrade ever (21:20Z change 4)
 let carry=null;if(r.index===2&&st>0){const left=Math.max(0,Math.floor(r.stock)),k=Math.min(G_CARRY_MAX,Math.floor(left/2));g.carry=k;carry={left,k};}
 const bst=gBestRecord(r,g,st);
 const fresh=[];for(const f of r.fish)if(f.stage>=2)for(const sg of f.stage>=3?[2,3]:[2]){const k=f.type+'-'+sg+'-'+r.cfg.place;if(!g.album.includes(k)){g.album.push(k);fresh.push(k);}}
 const shRest=r.shells>sh0?{f:sh0,n:st,s:st*5}:null;/* first-play R2: with a paid row on the card, the rest of the total gets its own row, so the rows add up */
 addShells(st*5);save.shells+=r.shells;persist();
 result={shRest,carry,keep,up,trade:gTradeLine(r,e,boardPaid,boardMiss),boardLate:boardLate.map(c=>({...c,o:gCardName(G_BOARD[r.index].cards[c.k])})),boardPaid,boardMiss:boardMiss.map(c=>({k:c.k,reward:c.reward,o:r.cfg.order.fish.slice(c.from,c.to).map(o=>gLineText(o)).join(' + ')})),mode:'grow',index:r.index,place:r.cfg.place,stars:st,tale,wall:g.days.filter(x=>x>0).length,c1,c2,c3,reason,order:s,water:gWaterNow(r),fresh,shells:r.shells,cfg:r.cfg,bestLeft:bst.left,newBest:bst.fresh,swapped:!!e.swaps,broke:!!e.broke,rescued:e.rescued||0,shown:!!e.shown,dailyWon,tipWon,scoop:(r.ext.helpers||[]).includes('scoop'),
  waterNow:gWaterNow(r),bonusOk:!!bonusOk,bonusWon,why:gOne(gWhy(r,{c1,c2,c3,bell,e:Object.assign(e,{bonusOkNow:!!bonusOk})}))};
 sfx(st>0?'aq_clear':'aq_fail',st);
 hud();show(growResultScreen);overlay.querySelector('h2')?.focus({preventScroll:true});
};
// ---------- guided first Day 1 (tutorial) ----------
// Steps: 1 feed (tap the bubble), 2 grow (two more bites to Adult), 3 pick (green food, then tap), 4 show. One short coach line per
// step; only the control the step needs is live and outlined (.tut-hi); the clock is frozen and nothing can be lost.
Object.assign(T.en,{tut:{1:'Tap the bubble: food picks itself',2:'Tap the next bubble',3:'Lesson: pick green, feed the green fish',4:'Order done! Tap Show',5:'One more order: 1 adult green (+3\u00a0scoops)',pick:'Green food first'}});
Object.assign(T.zh,{tut:{1:'点气泡就行 · 鱼食会自己换',2:'再点下一个气泡',3:'教学：选绿色鱼食，喂绿鱼',4:'订单完成！点“现在给小米看”',5:'又来一单：1 条成年绿鱼（+3\u00a0勺）',pick:'先选绿色鱼食'}});
const gTutStep=r=>r&&r.mode==='grow'&&r.cfg.tut&&r.ext.tut?r.ext.tut.step:0;
hook('newRun',r=>{if(r.mode!=='grow'||!r.cfg.tut)return;r.coachStep=0;r.ext.tut={step:1,o:0,g:1,g0:r.fish[0].growth|0,gg:r.fish[1].growth|0,wait:0,pickAt:-9};});
hook('update',(dt,r)=>{const t=r.mode==='grow'&&r.cfg.tut&&r.ext.tut;if(!t||r.ended)return;
 if(!r.ext.growDays?.shown)r.time=r.cfg.time;r.water=100;r.sulks=0;const o=r.fish[t.o],g=r.fish[t.g];if(!o||!g)return;
 if(t.step<=2&&(o.growth|0)>t.g0&&t.step===1){t.step=2;hud();}
 if(t.step<=2&&o.stage>=2){if(!r.ext.growDays?.j3&&gJ3Open)gJ3Open(r);t.step=r.ext.growDays?.j3?5:4;t.wait=r.t+.8;hud();}/* rule J3 (director 22:09Z): the second order waits until the lesson's taught steps are done */
 if(t.step===5&&g.stage>=2){t.step=4;t.wait=r.t+.8;hud();}
 if(t.step===5&&r.t-(r.ext.growDays?.j3At??r.t)>G_J3_LIFT&&gJ3Drop&&gJ3Drop(r,true)){t.step=4;t.wait=r.t+.8;hud();}
 if(t.step===3&&(g.growth|0)>t.gg){t.step=4;hud();}
 const target=t.step<=2?o:t.step===3||t.step===5?g:null;
 const ro=t.step>=2?growRoles(r):null;
 for(const [k,f] of r.fish.entries()){f.sulk=0;if(f!==target){if(ro&&ro[k]?.kind==='spare'&&!f.stray)continue;/* next round R1: from step 2 a fish with no order bubbles too (tagged), so a scoop to it is a choice */f.hunger=-1;f.content=Math.max(f.content,5);continue;}
  // the target shows its bubble again shortly after each bite, and never gets urgent or sulks
  if(f.hunger<0){if(t.wait==null)t.wait=r.t+.6;else if(r.t>=t.wait){f.content=0;f.hunger=0;f.warned=false;t.wait=null;}}else{f.hunger=Math.min(f.hunger,.5);t.wait=null;}}});
// step 3: a tank tap with the wrong food only nudges toward the green button (the bubble tap does not pick the food here)
hook('drop',()=>{const r=run;if(gTutStep(r)===3&&choice!==1){r.ext.tut.pickAt=r.t;hud();return false;}});
hook('hud',r=>{const st=gTutStep(r),play=state==='playing'||state==='paused';
 document.querySelectorAll('.tut-hi').forEach(b=>b.classList.remove('tut-hi'));
 if(!st||!play)return;const l=L(),c=$('coach'),m=st===3&&r.t-r.ext.tut.pickAt<1.5?l.tut.pick:l.tut[st];
 if(c.textContent!==m)c.textContent=m;c.classList.remove('urgent');c.classList.add('tut');
 document.querySelectorAll('.food').forEach(b=>{const i=Number(b.dataset.food);b.disabled=st!==3||i!==1;});
 if(st===3)document.querySelector('.food[data-food="1"]')?.classList.add('tut-hi');document.body.classList.toggle('tut-food',st===3);
 $('stock').textContent='';$('tradeBtn').hidden=true;showBtn.hidden=st!==4;if(st===4)showBtn.classList.add('tut-hi');});
hook('hud',r=>{if(!r||r.mode==='grow'||state!=='playing')return;const f=!(r.fed>0)&&r.fish.find(x=>x.hunger>=0&&x.sulk<=0);
 document.querySelectorAll('.food.first-ring').forEach(b=>{if(!f||Number(b.dataset.food)!==f.type)b.classList.remove('first-ring','tut-hi');});if(f)document.querySelector(`.food[data-food="${f.type}"]`)?.classList.add('first-ring','tut-hi');});
hook('hud',r=>{if(!gTutStep(r)){$('coach').classList.remove('tut');document.body.classList.remove('tut-food');}});
// B2 (frozen line 3): Days 1-2 cannot be lost by idling; from Day 3 the hold covers only the reading time before the day's first tap (director 13:4xZ). After G_IDLE_S s with no tap in the tank the clock and the hunger
// hold (no sulk can come) and the coach re-prompts; the next tap lets the day run again.
const G_IDLE_S=6;Object.assign(T.en,{gIdle:'Clock paused: tap a bubble to feed'});Object.assign(T.zh,{gIdle:'时钟停了：点气泡喂鱼'});
hook('drop',()=>{const r=run;if(r&&r.mode==='grow')r.ext.lastIn=r.t;});
// Stranger 35db6edc: a tap that no hungry fish can take costs nothing (no food, no water) and says what to tap instead:
// with a bubble up, an arrow over each hungry fish; with none, "Wait for a bubble".
Object.assign(T.en,{gWaitPop:'Wait for a bubble',gTapPop:'Tap a bubble'});Object.assign(T.zh,{gWaitPop:'等气泡',gTapPop:'点气泡'});
const gFreeTap=!(DEBUG&&q.get('pa_freetap')==='0');
// director 15:11Z #7: a bubble's touch target is 56 px across and trails its fish (where it was 0.3 s ago counts too)
const gBubD=(f,x,y)=>{const bx=f.x+8,by=f.y-f.size-10;return Math.min(Math.hypot(x-bx,y-by),Math.hypot(x-(bx-(f.vx||0)*.3),y-(by-(f.vy||0)*.3)));};
// director 15:11Z #5: a missed tap shows a ripple where it landed (a CSS ring on a DOM span, not canvas art)
const gRipple=(x,y)=>{const e=document.createElement('span');e.className='aq-ripple';e.style.left=x+'px';e.style.top=y+'px';tank.appendChild(e);setTimeout(()=>e.remove(),600);};
hook('drop',(x,y)=>{const r=run,e=r&&r.mode==='grow'&&r.noRefill&&r.ext.growDays;if(!gFreeTap||!e||!r.cfg.order?.fish?.length||e.swapOffer||r.stock<=0||e.shown)return;
 const g=r.ext.grow;if(g&&g.armed)return;
 const hungry=r.fish.filter(f=>f.hunger>=0&&f.sulk<=0);
 if(hungry.some(f=>gBubD(f,x,y)<=28||Math.hypot(x-f.x,y-f.y)<=f.size+30))return;
 if(gCoax(r,x,y))return false;// a8 line 3 / E fix 4: a fish with no bubble says when it comes (and from Day 3 can be coaxed)
 gRipple(x,y);if(hungry.length){addPop(x,y,L().gTapPop,true);for(const f of hungry)addPop(f.x,Math.max(top()+10,f.y-f.size-30),'↓');}else addPop(x,y,L().gWaitPop,true);
 sfx('aq_empty');return false;});
// The ★ rule is said as its day opens (before the player can Show), not only on the result card.
Object.assign(T.en,{gStarRule:'+shells fish wakes once the order is ready (+10 shells)'});Object.assign(T.zh,{gStarRule:'+贝壳鱼在订单备齐后才饿：喂大它 +10 贝壳'});
const gClock=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
hook('newRun',r=>{const e=r.ext.growDays;if(!e||r.mode!=='grow'||r.cfg.bonus!=='grow'||e.twistMsg)return;e.twistMsg=e.starRule=tr(L().gStarRule,{t:String(Math.round(r.cfg.time*.5))});e.twistUntil=6;});
const gIdleOn=!(DEBUG&&q.get('pa_idle')==='0');// pa_idle=0: tests that wait out a clock
hook('update',(dt,r)=>{const e=r.mode==='grow'&&!r.cfg.tut&&!r.ended&&r.ext.growDays;if(!e||e.shown||!gIdleOn)return;
 const idle=r.index<=1?r.t-(r.ext.lastIn??0)>G_IDLE_S:r.ext.lastIn==null;/* from Day 3 the clock starts at the first tap */if(idle!==!!e.idle){e.idle=idle;hud();}if(!idle)return;
 if(isFinite(r.time))r.time=Math.min(r.cfg.time,r.time+dt);
 for(const f of r.fish)if(f.hunger>=0)f.hunger=Math.min(f.hunger,f.sp.peck+f.sp.starve*r.patience*.5);});
hook('hud',r=>{const e=r&&r.mode==='grow'&&r.ext.growDays;if(!e||!e.idle||state!=='playing'||(!r.fish.some(f=>f.hunger>=0&&f.sulk<=0)&&!gOrderState(r).filled)||(r.ext.lastIn==null&&(e.twistUntil>r.t||r.t<=G_IDLE_S)))return;const c=$('coach'),m=gOrderState(r).filled?tr(L().gShowHowNo,{v:gVisitor(r.cfg)[0]}):L().gIdle;if(c.textContent!==m)c.textContent=m;c.classList.remove('urgent');});
hook('hud',r=>{const e=r&&r.mode==='grow'&&r.ext.growDays;if(!e||!(e.sulkN>0)||state!=='playing'||e.twistUntil>r.t||e.swapOffer||r.stock<=0)return;const c=$('coach'),m=tr(L().gSulkWait,{n:e.sulkN});if(c.textContent!==m)c.textContent=m;c.classList.remove('urgent');});
// each bubble points at its own fish: a "▼" in the fish's food colour under the bubble (a text glyph, like the keyboard "+")
hook('draw',c=>{const r=run;if(!r||r.mode!=='grow'||state!=='playing')return;c.save();c.font='900 13px ui-rounded,system-ui,sans-serif';c.textAlign='center';c.textBaseline='top';c.lineJoin='round';c.lineWidth=3;c.strokeStyle='#073b45';
 for(const f of r.fish){if(f.wait>0)continue;const y=f.y-f.size-4;c.fillStyle=palette[f.type];c.strokeText('▼',f.x,y);c.fillText('▼',f.x,y);}c.restore();});
// the tip countdown rode on the order chip; bar B (one timer on screen): the TIME chip is the only clock, the day's first line says the tip's 20 s
const G_ONE_TIMER=true;
hook('hud',r=>{const e=r&&r.mode==='grow'&&r.ext.growDays;if(!e||!e.tip||e.shown||state!=='playing'||G_ONE_TIMER)return;const gt=$('goalTxt');if(!gt)return;const n=gTipLeft(r);
 const m=n>0?' · '+tr(L().gTipLeft,{n}):'';if(m&&!gt.textContent.includes(m))gt.textContent=gt.textContent.replace(/ · (Tip|打赏)[\s\u00a0]?\d+(s|秒)$/,'')+m;});
// no Trade before Day 8 (one new thing per day): the button is not shown at all on a no-trade day
hook('hud',r=>{if(r&&r.mode==='grow'&&r.ext.grow&&r.ext.grow.trades===0&&!$('tradeBtn').hidden)$('tradeBtn').hidden=true;});
// ★ bonus fish (bonus 'grow'): it stays full for the first half of the day, so growing it needs the later clock and Show-now
// gives up the bonus star (and its shells). When it wakes the coach says so once.
Object.assign(T.en,{gPromiseRule:'The ♥ fish is promised: if it sulks, no third star.',gStarWake:'+shells fish is hungry: grow it for bonus shells!'});Object.assign(T.zh,{gPromiseRule:'♥ 鱼答应送朋友了：它闹脾气就没有第 3 颗星。',gStarWake:'+贝壳鱼饿了：喂大它拿奖励贝壳！'});
hook('update',(dt,r)=>{if(r.mode!=='grow'||r.cfg.bonus!=='grow'||r.cfg.tut||r.ended)return;const e=r.ext.growDays;if(!e)return;
 for(const f of r.fish){if(!f.bonusTo||(f.stage|0)>=f.bonusTo)continue;
  if(r.time>gStarWakeAt(r)){f.hunger=-1;f.content=Math.max(f.content,3);f.sulk=0;if(e.filledLeft>=0&&e.twistMsg===e.starRule&&e.twistUntil>r.t)e.twistUntil=0;}
  else if(!e.starWoke){e.starWoke=true;f.content=0;if(!(e.twistUntil>r.t)||e.twistMsg===e.starRule){e.twistMsg=L().gStarWake;e.twistUntil=r.t+4;r.intro=Math.max(r.intro||0,4);}}}});// a twist line already up keeps the coach
const growResultScreen={guard:true,grow:true,noGuard:()=>!!result?.shown,render(){
 const l=L(),r=result,cfg=r.cfg,v=gVisitor(cfg),last=r.index>=GROW_DAYS_N-1,lock=last?'':gLock(r.index+1),canNext=r.stars>0&&!last&&!lock;
 const title=r.reason==='water'?l.failWater:r.reason==='hearts'?l.failHearts:r.c1?l.gFilled:l.gNotFilled;
 // one row per star (director 13:4xZ: 2 done rows on a 1-star card read wrong): ★ the order, ★ water 70%, ★ a clean clear
 const ord=cfg.order.fish.map(o=>gLineText(o));if(cfg.order.water)ord.push(tr(l.gWater,{w:cfg.order.water}));
 const lines=[['★ '+ord.join(' · '),!!r.c1,1],['★ '+l.gStar2,!!r.c2,1],['★ '+(r.index<=2?l.gStar3W:l.gStar3),!!r.c3,1]]/* first-play R2: Days 1-3 name ★3 by the HUD's rule only (a lost row's mark says why: swap, sulk or ran out) */;let cleanAt=!r.c3&&(r.swapped||r.broke||r.rescued)?2:-1;if(cfg.bonus)lines.push([l.gBonus[cfg.bonus],r.bonusOk]);
 const go=()=>G_BOARD[r.index+1]?show(growMapScreen):startGrow(r.index+1),tale=r.tale&&!(DEBUG&&q.get('pa_tale')==='0');/* pa_tale=0: tests that go straight on */
 const acts=[];if(canNext)acts.push(h('button',{class:'play',type:'button',id:'growNext',on:()=>{if(tale){growTaleScreen.step=0;growTaleScreen.then=go;show(growTaleScreen);}else go();}},l.btnNext));
 const tutR=!!cfg.tut&&canNext;// the guided Day 1 card: one button
 // first-play fix 2 (verify HOLD 14:27Z): every Day 1 card is the title, the stars and ONE line (tomorrow, or why it ended).
 // The wall, the order-card preview, the album entry and the shells first show on Day 2, each taught where it first shows.
 // Once Day 2 is cleared (every term taught), a Day 1 replay gets the full card again.
 const d1=r.index===0&&!((growData().days||[])[1]>0);
 if(!tutR)acts.push(h('button',{class:canNext?'ghost':'play',type:'button',id:'growRetry',on:()=>startGrow(r.index)},l.btnRetry),h('button',{class:'ghost',type:'button',id:'growToMap',on:()=>show(growMapScreen)},l.btnMap));
 overlay.replaceChildren(h('div',{class:'card g-result'},
  h('div',{class:'kicker'},l.gTitle+' · '+tr(l.day,{d:r.index+1})+' · '+l.places[cfg.place]),h('h2',{tabindex:'-1'},title),
  d1?null:h('p',{class:'g-react'},gReact(cfg,r.index,r.stars>0)),
  h('div',{class:'stars'},tr(l.gStarsOf,{n:r.stars})),
  !d1&&r.trade?h('p',{class:'small g-trade'},r.trade):null,
  !d1&&r.carry?h('p',{class:'small g-carry'},tr(L().gCarryLine,{n:r.carry.left,k:r.carry.k})):null,// line 5 (H1): what carries to tomorrow// a8 line 7: the trade made, in one line
  !d1&&r.keep?gKeepUi(r):null,!d1&&r.up?gUpUi(r):null,
  r.why&&!(d1&&canNext)?h('p',{class:'small g-why'},r.why):null,
  !d1&&!tutR&&r.stars===3&&r.bestLeft>=0?h('p',{class:'small g-best'},(r.newBest?l.gNewBest+' ':'')+tr(r.scoop?l.gBestScoop:l.gBest,{n:r.bestLeft,s:G_HELP[0].food})):null,
  h('div',{class:'actions'},...acts),
  !tutR&&canNext&&gFreeFor(r.index+1)?gHelpUi(r.index+1):null,
  tutR||d1?null:h('ul',{class:'checks'},...lines.map(([t,met,star],i)=>{const cap=!met&&i===cleanAt,ok=met;// the water and bonus rows after a swap or a broken promise
   return h('li',{class:(ok?'done':cap?'capped':'')+(star?' star':'')},h('span',{class:'mark'},ok?l.done:cap?(r.rescued?l.gCappedRescue:r.swapped?l.gCapped:l.gCappedPromise):l.notYet),h('span',{},t));})),
  !d1&&r.dailyWon?h('p',{class:'small g-daily'},tr(l.gDailyWon,{n:G_DAILY_SHELLS})):null,
  !d1&&r.tipWon?h('p',{class:'small g-tip'},l.gTipWon):null,
  !d1&&r.boardPaid?h('p',{class:'small g-board-won'},tr(l.gBoardWon,{s:r.boardPaid})):null,
  ...(r.boardLate||[]).map(m=>h('p',{class:'small g-board-miss'},m.waste?tr(l.gBoardWaste,{c:m.o,s:m.pay}):tr(m.nb?l.gBoardNb:l.gBoardLate,{c:m.o,t:m.secs,s:m.pay}))),
  ...(r.boardMiss||[]).map(m=>h('p',{class:'small g-board-miss'},tr(l.gBoardMiss,{o:m.o,s:m.reward}))),
  r.index>=1&&r.index<=2&&r.stars>0?gWallUi(r.wall,r.index===1):null,
  d1&&canNext?h('p',{class:'small g-tomorrow'},l.gTomorrow):null,
  !d1&&r.fresh.length?h('p',{class:'small g-new'},tr(l.gNew,{e:r.fresh.map(gEntryName).join(l.gComma)})):null,
  !d1&&r.stars>0&&lock?h('p',{class:'small'},tr(l.gNextLock,{d:r.index+2,r:lock})):null,
  !d1&&r.shRest&&(r.shRest.f>0||r.shRest.s>0)?h('p',{class:'small g-sh-rest'},[r.shRest.f>0?tr(l.gShFeed,{f:r.shRest.f}):null,r.shRest.s>0?tr(r.shRest.n===1?l.gShStar1:l.gShStars,{n:r.shRest.n,s:r.shRest.s}):null].filter(Boolean).join(' · ')):null,
  d1?null:h('p',{class:'small shells-won'},tr(l.gShells,{n:r.shells,m:save.shells}))));
}};
Object.assign(T.en,{gShFeed:'Feeding +{f}',gShStars:'{n} stars +{s}',gShStar1:'1 star +{s}'});Object.assign(T.zh,{gShFeed:'喂鱼 +{f}',gShStars:'{n} 颗星 +{s}',gShStar1:'1 颗星 +{s}'});
const growAlbumScreen={grow:true,render(){
 const l=L(),g=growData();
 overlay.replaceChildren(h('div',{class:'card'},h('div',{class:'kicker'},l.gTitle),h('h2',{},l.gAlbumTitle),
  h('p',{class:'small'},tr(l.gAlbumCount,{n:g.album.length})),h('p',{class:'small'},l.gAlbumLead),
  h('div',{class:'map galbum'},...[0,1,2,3].map(p=>h('div',{class:'place'},h('h3',{},l.places[p]),h('ul',{},...G_ALBUM.filter(k=>k.endsWith('-'+p)).map(k=>{const met=g.album.includes(k),[t,s]=k.split('-').map(Number);
   return h('li',{class:met?'met':''},met?tr(l.gEntry,{s:l.gStageCap[s],c:l.gNoun[t]}):'?');}))))),
  h('p',{class:'small'},l.gAlbumPink),
  g.days?.[0]>0?gSilUi('g-sil g-sil-page'):null,
  h('div',{class:'actions'},h('button',{class:'play',type:'button',id:'growAlbumBack',on:()=>show(growMapScreen)},l.gBack))));
}};
// Daily tide (E3): each date picks one cleared day; 3 stars on it that date pay G_DAILY_SHELLS once. Local date, no server.
const G_DAILY_SHELLS=20,gToday=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');};
function gDaily(g=growData()){const c=g.days.map((n,i)=>n>0?i:-1).filter(i=>i>=0);if(!c.length)return null;const t=gToday();let h=0;for(const ch of t)h=(h*31+ch.charCodeAt(0))>>>0;
 return {day:c[h%c.length],done:g.daily?.date===t,date:t};}
Object.assign(T.en,{gNewRule4:'New: the current carries bubbles'});Object.assign(T.zh,{gNewRule4:'新玩法：水流会把气泡带偏'});
Object.assign(T.en,{gDaily:'Daily tide: 3★ on Day {d} today for +{n} shells',gDailyDone:'Daily tide done. A new one tomorrow.',gDailyWon:'Daily tide: +{n} shells!'});
Object.assign(T.zh,{gDaily:'今日潮汐：今天第 {d} 天拿 3 星，+{n} 贝壳',gDailyDone:'今日潮汐已完成，明天再来。',gDailyWon:'今日潮汐：+{n} 贝壳！'});
const growMapScreen={grow:true,render(){
 const l=L(),g=growData(),n=gNextDay(g),cfg=growDay(n),v=gVisitor(cfg),total=g.days.reduce((a,b)=>a+b,0);
 // F4: a first-timer sees one short line (who wants what) and Start; the rules are taught in play
 const fresh=!(DEBUG&&q.get('pa_fresh')==='0')&&!total&&!g.album.length&&!g.tried;// pa_fresh=0: tests that need the full map
 const firstLock=g.days.findIndex((_,i)=>!!gLock(i,g)),bd=!fresh&&!!G_BOARD[n];
 const daily=(()=>{const dl=fresh?null:gDaily(g);return dl?h('p',{class:'small g-daily'},dl.done?l.gDailyDone:tr(l.gDaily,{d:dl.day+1,n:G_DAILY_SHELLS})):null;})();
 overlay.replaceChildren(h('div',{class:'card g-map'+(bd?' board':'')},
  fresh?null:h('div',{class:'kicker'},l.gKicker),// F1 + first-play A1: the big title is the game's one name (phones hide the header title); the kicker is a small description, not on the first card
h('h2',{},l.title),fresh||bd?null:h('p',{class:'g-lead'},l.gLead),
  // a8 touch play: on a board day the cards come right after the day line (the cards are the order), so they and Play fit
  // the panel at 390 and no card sits under the pinned Play bar; the lead, story and daily tide follow Play
  h('p',{class:'small g-next'+(fresh?' g-first':'')},bd?tr(l.gNext,{d:n+1,p:l.places[cfg.place]})+' · '+v[0]:(fresh?'':tr(l.gNext,{d:n+1,p:l.places[cfg.place]})+' · ')+(fresh&&n===0?'':tr(l.gWants,{v:v[0]+(lang==='en'?', '+v[1]+',':'（'+v[1]+'）'),o:gOrderText(cfg)})),!bd&&fresh&&n===0?[l.gMinaAsk.split('{o}')[0],h('span',{class:'g-nw'},gOrderText(cfg)),l.gMinaAsk.split('{o}')[1]]:null),/* first-play R2: the order ({o}) never splits across lines */
  fresh||bd?null:h('p',{class:'small g-story'},l.gStory[n]),
  !fresh&&n<=2?h('p',{class:'small g-star3'},l.gStar3Rule):null,/* first-play A2: never on the first card (scoops and → tags are not seen yet) */
  !fresh&&n===3?h('p',{class:'small g-newrule'},l.gNewRule4):null,/* first-play A4: Day 4's one new rule, in one line */
  cfg.twist?h('p',{class:'small g-twist'},gTwistText(cfg)):null,
  bd?null:daily,
  fresh?null:gBoardUi(n),
  // a8 fix 6: a day with no board says its food against the order's bites before Play (from Day 3, where coax spends it)
  (()=>{if(fresh||G_BOARD[n]||n<G_COAX_FROM||!Number.isFinite(cfg.food)||!cfg.order?.fish?.length)return null;const f=gLineNeed(cfg.order,cfg.fish).reduce((a,b)=>a+b,0);
   const x=gExtraFor(n).k;return h('p',{class:'small g-day-budget'},tr(l.gDayBudget,{d:cfg.food+x,f,n:Math.max(0,cfg.food+x-f)}),n===2?h('br'):null,n===2?l.gCarryRule:null);})(),
  fresh?null:gExtraUi(n),
  bd&&innerHeight<=640?null:gHelpUi(n),
  // E fix 2: Play is pinned to the bottom of the panel (sticky), so it is in view at 390 and 320 with no scroll
  (()=>{const bo=G_BOARD[n],ready=!bo||(gBoardPick[n]||[]).length===bo.take;return h('div',{class:'actions g-start'},fresh?null:gBetUi(n),h('button',{class:'play',id:'growStart',type:'button',disabled:ready?null:'',on:()=>{if(ready)startGrow(n);}},ready?tr(l.gPlay,{d:n+1}):tr(l.gBoardStart,{k:bo.take})));})(),
  /* aquarium-12: at 640 px or less a board day's helpers come after the pinned Play and its bet line, never under them */bd&&innerHeight<=640?gHelpUi(n):null,
  /* A3 (first-play audit 23:39Z): Day 2's card keeps one rule line (★3); the lead, story and tide wait for Day 4's board */bd&&n>2?h('p',{class:'g-lead'},l.gLead):null,bd&&n>2?h('p',{class:'small g-story'},l.gStory[n]):null,bd&&n>2?daily:null,
  fresh?null:h('div',{class:'map'},...[0,1,2,3].map(p=>{const gate=G_GATE[p],short=g.album.length<gate;return h('div',{class:'place'},h('h3',{},l.places[p]),
   ...[0,1,2].map(j=>{const i=p*3+j,why=gLock(i,g);return h('button',{class:'day gday'+(i===n?' next':''),type:'button','data-i':i,disabled:!!why,title:why||null,
    'aria-label':tr(l.day,{d:i+1})+' · '+g.days[i]+'/3'+(g.best[i]>=0?' · '+tr(l.gBest,{n:g.best[i]}):'')+(why?' · '+why:''),on:()=>{if(!gLock(i))startGrow(i);}},h('span',{},tr(l.day,{d:i+1})),h('span',{class:'ds'},why?l.gLocked:g.days[i]+'/3'));}),
   short?h('p',{class:'g-lock'},tr(l.gLockAlbum,{n:gate,h:g.album.length})):null);})),
  gBestLine(g),
  !fresh&&firstLock>=0?h('p',{class:'small g-lock-note'},tr(l.day,{d:firstLock+1})+': '+gLock(firstLock,g)):null,
  fresh?null:h('p',{class:'small'},tr(l.gStarsTotal,{n:total})+' · '+tr(l.gAlbumCount,{n:g.album.length})+' · '+tr(l.shellsHave,{n:save.shells})),
  h('div',{class:'modes'},h('button',{class:'ghost',type:'button',id:'growAlbumBtn',on:()=>show(growAlbumScreen)},l.gAlbumBtn),
   h('button',{class:'ghost',type:'button',id:'classicBtn',on:()=>show(menuScreen)},l.gClassic))));
 hud();// the HUD shows the next day, not the run just ended
}};
// ======== a8 core loop: food is the one decision, spent by hand (director 16:53Z) ========
// Line 1: the food is a scoop count the hand spends: each feed tap (and each coax) takes 1 🥄, with a −1 by the count, and the
// count's bar drops. Line 2: one chip per order card (or one for the day's order) with its bites done of its bites needed;
// when the scoops left can't cover every unfilled chip, the chips pulse and the coach asks which order first (e.oneOrder).
// Line 3 (from Day 3): a tap on a fish with no bubble says when its bubble comes; a second tap within 2.5 s coaxes it
// (+1 🥄, the bubble now). Days 1-2 show the countdown only. Text and CSS only: nothing new is drawn on the canvas.
const G_COAX_FROM=2,G_COAX_ARM=2.5;
const gSpare=r=>{const n=r.cfg.order?.fish?.length?gLineNeed(r.cfg.order,r.fish).reduce((a,b)=>a+b,0):0;return Math.max(0,r.stock-n);};
// seconds until a fish's bubble (Days 1-2 pull the next one in about 3x as fast); 0 = it has one, sulks, or is far off
// aquarium-8 #1 (E e66cf41e rule H): seconds to a fish's bubble from its measured timer (f._br, scoops of content per second, set
// every frame by the hook below after every hold), so the number is the real wait; -1 = it waits on an event (the +shells fish
// wakes once the order is ready); 0 = no honest number (held, just fed, or not timed)
function gBubN(r,f){if(!r||f.hunger>=0)return 0;if(r.cfg&&r.cfg.bonus==='grow'&&f.bonusTo&&(f.stage|0)<f.bonusTo&&r.time>gStarWakeAt(r))return -1;
 if(f.sulk>0)return Math.max(1,Math.ceil(f.sulk+.3));if(!(f.content<15))return 0;const v=f._br;if(v==null||v<.2)return 0;return Math.max(1,Math.ceil(f.content/v));}
// the one countdown on screen: the fish closest to a sulk (with its cost), else the next bubble;
/* director 10:45Z (bar B, one clock): no seconds on a tag, and the soon-line shows only in a fish's last G_SOON s */
const G_SOON=3;
function gCountdownPick(r,fs,roles){if(r&&r.ext&&r.ext.growDays&&r.ext.growDays.idle)return null;{const T=r&&r.ext&&r.ext.growDays&&r.ext.growDays.coachTeach;if(T&&!T.go&&!r.ext.growDays.coaxTaught)return null;}/* the Day 3 teach pause holds the fish's timer, so no soon-line *//* auditor 23:39Z rule H2: while the idle hold stops the clock no countdown shows (it could not come true) */let pre=null,bub=null;fs.forEach((f,k)=>{const ro=roles[k];if(!ro||ro.kind==='ready'||ro.kind==='spare')return;
  const p=f.hunger>=0?gPreSulkN(r,f):0;if(p>0&&p<=G_SOON&&(!pre||p<pre.n))pre={k,n:p,kind:'pre'};const b=gBubN(r,f);if(b>0&&b<=G_SOON&&(!bub||b<bub.n))bub={k,n:b,kind:'bub'};});return pre||bub;}
/* bar B: one instruction tag at a time: the soon-line gives way to a 先喂 tag on another fish */
function gOneCd(r,fs,roles){if(!(r&&r.mode==='grow'&&r.ext.growDays&&roles))return null;const cd=gCountdownPick(r,fs,roles);/* on the ★3 days (1-3) only the urgent 要闹脾气了 shows, so the ★3 line is not pushed off for a mere bubble */if(cd&&cd.kind!=='pre'&&r.index<=2)return null;return cd&&fs.some((g,j)=>j!==cd.k&&gPairTag(r,g,roles))?null:cd;}
const gTeachK=r=>{const e=r&&r.mode==='grow'&&r.ext.growDays,T=e&&e.coachTeach;return T&&!T.go&&!e.coaxTaught&&state==='playing'?T.k:-1;};
// aquarium-8 #2: every hungry pair of order fish is labelled: the one that sulks sooner first (the Who-first round keeps its own labels)
function gPairTag(r,f,roles){const e=r&&r.ext.growDays;if(!e||!roles||r.cfg.tut||f.hunger<0||f.sulk>0||(e.who&&!e.who.done))return '';/* v2 C1: need text stays while a pop shows */
 const h=r.fish.filter((x,i)=>roles[i]&&roles[i].kind==='need'&&x.hunger>=0&&x.sulk<=0);if(h.length<2||!h.includes(f))return '';
 const left=x=>x.sp.peck+x.sp.starve*r.patience-x.hunger,first=h.reduce((a,b)=>left(b)<left(a)?b:a);return f===first?L().gPairFirst:'';}/* bar B: one tag (先喂) on the fish to feed; 再喂 is implied, so the tag is one text */
hook('update',(dt,r)=>{if(r.mode!=='grow'||!(dt>0))return;for(const f of r.fish){if(f.hunger>=0||f.sulk>0){f._pc=null;f._br=null;continue;}
 if(f._pc!=null&&f.content<=f._pc+1e-6){const v=(f._pc-f.content)/dt;f._br=f._br==null?v:f._br*.85+v*.15;}else f._br=null;f._pc=f.content;}});
Object.assign(T.en,{gRescue:'Neighbour brings {n} scoops: {p}, no ★3',gCappedRescue:'Lost (ran out)',gScoop:'Food {n} scoops',gMinus:'−{n} scoop',gChipCard:'{c} order',gChipMix:'mixed order',gChipOrder:'order',gChipDone:'{c} ✓',gChipOf:'{c} {d}/{t}',gChipShort:'{n} scoops short',
 gOneOrder:'Food covers one order: which first?',gBubIn:'bubble soon',gBubLater:'not hungry yet',gPaused:'Paused · ',gCarryRule:'Food left today carries to tomorrow: +1 per 2 scoops (up to +3)',gCarryLine:'{n} scoops left → +{k} tomorrow',gBoardTodayCarry:'Food today: {d} + {k} scoops',gChipPay:'full pay {n} s',gChipHalf:'half pay now',gCoaxTeach:'Its bubble is coming: wait, or tap twice for 1 scoop',gBubEvent:'bubbles once the order is ready',gSulkCause:'Sulked: it waited too long · water clouds',gSulking:'sulking',gPairFirst:' · feed first',gPairThen:' · then this one',gCoaxHow:'Tap it again: 1 scoop, bubble now (or just wait)',gCoaxed:'Coaxed! −1 scoop',gCoaxRule:'New: no bubble? Tap the fish twice to coax it (+1 scoop)',
 gDayBudget:'Food today {d} scoops · the order needs {f} · {n} spare for coaxing or spares',
 gTradeBoard:'You took the {a}{b}: {res}',gTradeSkip:' over the {c}',gTradePaid:'+{s} shells',gTradeMissed:'the {c} not filled, −{s} shells',gTradeCoax:'Coaxed {n}×: {t} s sooner · {n} scoops spent',gTradeWait:'You waited for every bubble: {n} scoops saved'});
Object.assign(T.zh,{gRescue:'鱼食用完：邻居送来 {n} 勺，{p}，没有 ★3',gCappedRescue:'没了（用完了）',gScoop:'鱼食 {n} 勺',gMinus:'−{n} 勺',gChipCard:'{c}单',gChipMix:'混合单',gChipOrder:'订单',gChipDone:'{c} ✓',gChipOf:'{c} {d}/{t}',gChipShort:'差 {n} 勺',
 gOneOrder:'鱼食只够一单了：先喂哪单？',gBubIn:'快冒泡了',gBubLater:'还不饿',gPaused:'已暂停 · ',gCarryRule:'今天剩的鱼食明天还能用：每 2 勺 +1（最多 +3）',gCarryLine:'剩 {n} 勺 → 明天 +{k} 勺',gBoardTodayCarry:'今天鱼食 {d} + {k} 勺',gChipPay:'满额还剩 {n} 秒',gChipHalf:'现在只付一半',gCoaxTeach:'这条鱼快冒泡了：等，或点两下多花 1 勺',gBubEvent:'订单备齐后冒泡',gSulkCause:'闹脾气了：等太久了 · 水变浑',gSulking:'在闹',gPairFirst:' · 先喂',gPairThen:' · 再喂',gCoaxHow:'等它冒泡，或再点它一下多花 1 勺马上冒泡',gCoaxed:'催好了！−1 勺',gCoaxRule:'今天新玩法：鱼没冒泡？点它两下就能催它（多花 1 勺）',
 gDayBudget:'今天鱼食 {d} 勺 · 订单要 {f} 勺 · 余 {n} 可以催鱼或喂备用鱼',
 gTradeBoard:'你选了{a}{b}：{res}',gTradeSkip:'，没选{c}',gTradePaid:'+{s} 贝壳',gTradeMissed:'{c}没做完，少 {s} 贝壳',gTradeCoax:'催了 {n} 次：快了 {t} 秒 · 多花 {n} 勺',gTradeWait:'每个气泡都等了：省下 {n} 勺'});
// bites each order line still needs, with the same fish-to-line pick as growRoles (highest stage first, most grown fish first)
const gLineNeed=(o,fish)=>{const need=o.fish.map(()=>0),used=new Set();
 for(const i of o.fish.map((_,i)=>i).sort((a,b)=>o.fish[b].stage-o.fish[a].stage)){const line=o.fish[i];
  const pool=fish.map((f,k)=>k).filter(k=>!used.has(k)&&!fish[k].stray&&fish[k].type===line.type).sort((a,b)=>(fish[b].growth??GROW_AT[fish[b].stage|0])-(fish[a].growth??GROW_AT[fish[a].stage|0])).slice(0,line.n);
  for(const k of pool){used.add(k);need[i]+=Math.max(0,GROW_AT[line.stage]-(fish[k].growth??GROW_AT[fish[k].stage|0]));}
  need[i]+=Math.max(0,line.n-pool.length)*GROW_AT[line.stage];}
 return need;};
const gChips=r=>{if(!r||r.mode!=='grow'||!r.ext.growDays||!r.cfg.order?.fish?.length)return null;const e=r.ext.growDays,o=r.cfg.order,need=gLineNeed(o,r.fish),l=L();
 const cards=r.cfg.board?r.cfg.board.map(c=>({...c})).sort((a,b)=>a.k-b.k):[{from:0,to:o.fish.length,whole:true}];{const mx=Math.max(...cards.map(c=>c.to));if(r.cfg.board&&o.fish.length>mx)cards.push({from:mx,to:o.fish.length,whole:true});}
 e.chipTot=e.chipTot||[];
 return cards.map((c,j)=>{const lines=o.fish.slice(c.from,c.to),left=need.slice(c.from,c.to).reduce((a,b)=>a+b,0);e.chipTot[j]=Math.max(e.chipTot[j]||0,left);
  const t=new Set(lines.map(x=>x.type)),name=c.whole?l.gChipOrder:t.size===1?tr(l.gChipCard,{c:l.gNoun[lines[0].type]}):l.gChipMix;
  return {name,left,tot:e.chipTot[j],reward:c.reward||0,k:c.k};});};
hook('update',(dt,r)=>{const e=r.mode==='grow'&&r.cfg.board&&!r.ended&&r.ext.growDays;if(!e||e.shown)return;const got=gOrderState(r).got;e.cardAt=e.cardAt||{};
 for(const c of r.cfg.board)if(e.cardAt[c.k]==null&&got.slice(c.from,c.to).every((n,j)=>n>=r.cfg.order.fish[c.from+j].n))e.cardAt[c.k]=r.cfg.time-r.time;});
// e.oneOrder: true while two or more chips are unfilled and their bites left exceed the scoops left (e.oneOrderAt: when it first fired)
hook('update',(dt,r)=>{const e=r.mode==='grow'&&!r.cfg.tut&&!r.ended&&r.ext.growDays;if(!e||e.shown)return;const ch=gChips(r);if(!ch)return;
 const open=ch.filter(c=>c.left>0),need=open.reduce((a,c)=>a+c.left,0),on=open.length>=2&&need>r.stock;e.oneOrder=on;
 if(on&&e.oneOrderAt==null){e.oneOrderAt=r.t;e.oneOrderStock=r.stock;e.oneOrderNeed=need;e.oneOrderTold=false;}
 if(on&&!e.oneOrderTold&&!(e.twistUntil>r.t&&e.twistMsg!==L().gOneOrder)){e.oneOrderTold=true;e.twistMsg=L().gOneOrder;e.twistUntil=r.t+5;r.intro=Math.max(r.intro||0,5);sfx('aq_warn');}});
const gFoodScale=DEBUG?Math.min(2,Math.max(.5,Number(q.get('pa_food'))||1)):1;// debug only: the choice bot's ±30% food check
hook('newRun',r=>{const e=r.ext.growDays;if(!e||r.mode!=='grow')return;if(gFoodScale!==1&&r.noRefill&&!r.cfg.tut){r.stock=r.stockMax=Math.max(1,Math.round(r.stockMax*gFoodScale));}e.coaxN=0;e.coaxSaved=0;e.coaxArm=null;e.coaxChances=0;e.lastStock=null;
 if(r.index===G_COAX_FROM&&!r.cfg.tut&&r.noRefill&&!e.twistMsg){e.twistMsg=L().gCoaxRule;e.twistUntil=6;}});
let gMinusEl=null,gMinusN=0,gMinusTm=0;/* the food line's one scoop marker */
hook('hud',r=>{const ch=r&&!r.ended&&(state==='playing'||state==='paused')?gChips(r):null,st=$('stock'),l=L();if(!ch){if(st.classList.contains('g-scoops'))st.textContent='';st.classList.remove('g-scoops','one-order');st.style.removeProperty('--scoop');return;}const e=r.ext.growDays;
 const open=ch.filter(c=>c.left>0),need=open.reduce((a,c)=>a+c.left,0),short=need-r.stock;
 const t=tr(l.gScoop,{n:Math.max(0,r.stock)})+' · '+ch.map(c=>{if(c.left<=0)return tr(l.gChipDone,{c:c.name});const sc=c.k!=null&&G_BOARD[r.index]?.cards[c.k]?.secs,n=sc?Math.ceil(sc-(r.cfg.time-r.time)):0;/* addendum: the card's full-pay clock on its chip */return tr(l.gChipOf,{c:c.name,d:c.tot-c.left,t:c.tot})+(sc&&n<=0?' · '+l.gChipHalf:'');/* bar B: seconds only in the top bar */}).join(' · ')+(short>0?' · '+tr(l.gChipShort,{n:short}):'');
 if(st.textContent!==t)st.textContent=t;st.classList.add('g-scoops');st.classList.toggle('one-order',!!e.oneOrder);st.style.setProperty('--scoop',Math.round(cap(r.stock/Math.max(1,r.stockMax),0,1)*100)+'%');
 // the −1 by the count, once per scoop spent (a feed tap or a coax)
 if(e.lastStock!=null&&r.stock<e.lastStock&&state==='playing'){const live=gMinusEl?.isConnected,n=(live?gMinusN:0)+e.lastStock-r.stock,m=live?gMinusEl:document.createElement('span');gMinusN=n;gMinusEl=m;m.className='scoop-minus';m.textContent=tr(l.gMinus,{n});if(!live)st.parentElement.appendChild(m);m.style.animation='none';void m.offsetWidth;m.style.animation='';clearTimeout(gMinusTm);gMinusTm=setTimeout(()=>m.remove(),PACE?2900:800);}/* human pace A3/A6: one marker, held 2.5 s; a quick second scoop adds to it */
 e.lastStock=r.stock;
 if(e.coaxArm&&r.t-e.coaxArm.t<=G_COAX_ARM&&state==='playing'&&!e.swapOffer){const c=$('coach'),m=tr(l.gCoaxHow,{n:Math.max(1,gBubN(r,e.coaxArm.f)),m:gSpare(r)});if(c.textContent!==m)c.textContent=m;c.classList.remove('urgent');}
 // 19:02Z change 2: the first coax is taught as a verb: the fish rings, the day pauses until a tap, and the line stays until the first coax or a waited bubble is fed
 else if(e.coachTeach&&!e.coaxTaught&&state==='playing'&&!e.swapOffer){const f=r.fish[e.coachTeach.k],c=$('coach');if(f){const T=e.coachTeach,m=T.go?tr(l.gCoaxTeach,{n:gBubN(r,f)||T.n,m:gSpare(r)}):'';/* bar B: while paused the two choices on their controls are the only lines *//* 22:05Z rule (i): the two choices sit on their controls */if(c.textContent!==m)c.textContent=m;c.classList.remove('urgent');}}});
hook('update',(dt,r)=>{const e=r.mode==='grow'&&!r.cfg.tut&&!r.ended&&r.ext.growDays;if(!e||e.shown||r.index!==G_COAX_FROM||e.coaxTaught)return;const roles=growRoles(r);
 if(!e.coachTeach){if(r.ext.lastIn==null||r.fish.some((f,k)=>roles[k].kind==='need'&&f.hunger>=0&&f.sulk<=0)||gSpare(r)<2)return;
  const k=r.fish.findIndex((f,k)=>roles[k].kind==='need'&&f.sulk<=0&&gBubN(r,f)>=2);if(k<0)return;const tf=r.fish[k];e.coachTeach={k,at:r.t,tap:r.ext.lastIn,ring:0,n:gBubN(r,tf),c:tf.content,br:tf._br};hud();}
 const T=e.coachTeach,f=r.fish[T.k];if(!f)return;if(!T.go&&r.ext.lastIn!==T.tap)T.go=true;if(!T.go&&r.t-T.at>G_HOLD_MAX){T.go=true;addPop(W/2,top()-30,L().gAutoWait,false,true);hud();}/* PA 22:44Z: every hold has a failsafe: the pause lifts itself after 12 s */
 if(e.coaxN>0||(T.go&&roles[T.k]&&f.hunger>=0)){e.coaxTaught=true;hud();return;}
 if(!T.go){if(isFinite(r.time))r.time=Math.min(r.cfg.time,r.time+dt);for(const x of r.fish){if(x.hunger<0&&x.sulk<=0)x.content+=dt;else if(x.hunger>=0)x.hunger=Math.max(0,x.hunger-dt);}
  f.content=T.c;f._pc=T.c;f._br=T.br;/* E c257dc35 rule H: the paused fish's timer is held exactly, so after the pause it bubbles at the n shown */
  if(r.t>=T.ring){T.ring=r.t+.7;gRipple(f.x,f.y);}}});
// E c257dc35: while the teach is paused, a tap on the water just goes on (no pellet, no scoop): the fish then bubbles in the n shown
Object.assign(T.en,{gPausedHead:'Paused · {m} spare',gTeachWater:'Tap water: wait, no food',gTeachFish:'Tap twice: 1 scoop, bubble now'});
Object.assign(T.zh,{gPausedHead:'已暂停 · 余 {m} 勺',gTeachWater:'点水面：再等等，不花鱼食',gTeachFish:'点两下：多花 1 勺，马上冒泡'});
hook('draw',c=>{const r=run,e=r&&r.mode==='grow'&&r.ext.growDays,T=e&&e.coachTeach;if(!T||T.go||e.coaxTaught||state!=='playing')return;const f=r.fish[T.k];if(!f)return;const l=L();
 c.save();c.font='900 14px ui-rounded,system-ui,sans-serif';c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';c.lineWidth=4;c.strokeStyle='#073b45';
 const put=(t,x,y,col)=>{const hw=c.measureText(t).width/2+6;x=cap(x,hw,W-hw);c.strokeText(t,x,y);c.fillStyle=col;c.fillText(t,x,y);return {x,y,hw};};
 /* the fish label takes the first spot (above, below, higher) off every fish tag drawn this frame */const hwF=c.measureText(l.gTeachFish).width/2+6,fxF=cap(f.x,hwF,W-hwF),offTags=y=>!gPlacedNow.some(q=>Math.abs(q.y-y)<16&&Math.abs(q.x-fxF)<q.hw+hwF),fys=[f.y-f.size-34,f.y+f.size+22,f.y-f.size-56].map(y=>cap(y,top()+14,H-30)),ft=put(l.gTeachFish,f.x,fys.find(offTags)??fys[0],'#ffd86b');
 /* the water label goes where it is farthest from the fish label and every fish and its tag (320 px tanks are short) */const ys=[ft.y].concat(...r.fish.map(g=>[g.y,g.y-g.size-12]),gPlacedNow.map(q=>q.y)),cs=[.08,.3,.55,.8,.95].map(q=>cap(top()+q*(H-top()),top()+14,H-24)),d=y=>Math.min(...ys.map(v=>Math.abs(v-y))),wy=cs.reduce((a,b)=>d(b)>d(a)?b:a),wt=put(l.gTeachWater,W/2,wy,'#cfe3ff');
 lastTeach={fish:l.gTeachFish,water:l.gTeachWater,fx:Math.round(ft.x),fhw:Math.round(ft.hw),fy:Math.round(ft.y),wy:Math.round(wt.y),wx:Math.round(wt.x),whw:Math.round(wt.hw)};c.restore();});
let lastTeach=null;
hook('drop',(x,y)=>{const r=run,e=r&&r.mode==='grow'&&r.ext.growDays,T=e&&e.coachTeach;if(!T||T.go||e.coaxTaught)return;
 if(r.fish.some(f=>f.sulk<=0&&Math.min(Math.hypot(x-f.x,y-f.y)-f.size,gBubD(f,x,y))<31))return;T.go=true;hud();return false;});
// Rule J (director 22:03Z/22:09Z, addendum aquarium-8d). J2: on Days 1-3 the third star needs no wasted scoop (no sunk pellet, no
// overfeed), said before the day and on the HUD, and flipped at the first waste. J3: on Day 1 a second order opens by 60 s (the
// lesson: once its taught steps are done; a replay: at 20 s of play, or at once when the first is filled). J4: the first result
// card says what tomorrow adds (Day 2 has a clock: its cards' full-pay timers).
const G_J3_AT=20,G_J3_FOOD=3,G_J3_LIFT=25,G_HOLD_MAX=12,gWaste=r=>(r.wasted|0)+(r.ext.grow?.overfed|0)+(r.ext.growDays?.spareFed|0);
Object.assign(T.en,{gStar3W:'Only feed fish marked →',gStar3Rule:'★3: only feed → fish',gFullPayIn:'{n} s full pay: {c}',gMixNoun:'mixed',gStar3Lost:'★3 gone: {n} scoops wasted',gMoreOrder:'One more order: 1 adult green (+'+G_J3_FOOD+'\u00a0scoops)',gTomorrow:'Tomorrow: pick 1 of 2 orders, with a clock'});
/* story chapter 1 (STORY-OUTLINE rev 1, director signed after 05:28Z): text and DOM cards on the existing days, visitors and art */
Object.assign(T.en,{gMinaAsk:'Feed fish to grow them, then show Mina: {o}',gWall:'Keep-the-shop wall: {n} / 12 shells',gWallTeach:'Keep-the-shop wall: each day you pass, a visitor leaves a shell ({n} / 12)',gSilKick:'Album · last page',gTaleGo:'CONTINUE',gSil:'??? · a fish you have not met',gNoticeKick:'On the door, as you close up:',gNotice:'After the spring tide this shop comes down · Harbour Board'});
Object.assign(T.en,{gJ3Later:'That order left',gAutoWait:'Waiting on (no food spent)'});Object.assign(T.zh,{gJ3Later:'这单走了',gAutoWait:'自动继续等（不花鱼食）'});
// failsafes (PA 22:44Z): the second order never holds Day 1: in the lesson it is withdrawn 25 s after it opens if still open; at the
// bell (or Show) an unfilled second order is withdrawn before the stars, so Day 1 stays unlosable (J1)
const gJ3Drop=(r,pop)=>{const e=r.ext.growDays;if(!e||!e.j3Line)return false;const i=r.cfg.order.fish.indexOf(e.j3Line);if(i<0)return false;
 const s=gOrderState(r);if((s.got?.[i]|0)>=e.j3Line.n)return false;r.cfg.order.fish.splice(i,1);r.cfg.goal-=e.j3Line.n;e.j3Line=null;e.j3Dropped=true;if(pop)addPop(W/2,top()-30,L().gJ3Later,false,true);hud();return true;};
Object.assign(T.zh,{gStar3W:'只喂标着 → 的鱼',gStar3Rule:'★3：只喂标着 → 的鱼',gFullPayIn:'{c}单满额还剩 {n} 秒',gMixNoun:'混合',gStar3Lost:'★3 没了：浪费了 {n} 勺',gMoreOrder:'又来一单：1 条成年绿鱼（+'+G_J3_FOOD+'\u00a0勺）',gTomorrow:'明天：两张单子选一张，还有时钟'});
Object.assign(T.zh,{gMinaAsk:'喂鱼让它长大，再给小米看：{o}',gWall:'留店墙：{n} / 12 枚心意贝壳',gWallTeach:'留店墙：每过一天，客人留下一枚心意贝壳（{n} / 12）',gSilKick:'鱼册 · 最后一页',gTaleGo:'继续',gSil:'？？？ · 一条还没见过的鱼',gNoticeKick:'关店门时，门上贴着：',gNotice:'大潮后本店拆除 · 港务会'});
/* the album's last page: an existing fish drawn by paintFish, blacked out by CSS (.g-sil canvas); the real silhouette fish is a later art slot (PROMPTS.md) */
const gSilUi=(cls)=>h('div',{class:cls},h('span',{class:'small g-sil-kick'},L().gSilKick),fishPortrait(0,true),h('span',{class:'g-sil-cap'},L().gSil));
/* bar B (PLAN.md, jxianhua 21:38 PST): story text comes one sentence per tap. After the first Day 1 clear, Next opens two story cards,
   the album's silhouette page, then the door notice, each with one Continue button (id growNext, so a touch player's Next keeps working) */
const growTaleScreen={grow:true,step:0,then:null,render(){const l=L(),st=this.step;/* a double tap can't skip a card: the button is visibly disabled for its first 250 ms
   (first-play R2: it used to ignore taps for 400 ms while looking live, so a quick first tap did nothing) */
 overlay.replaceChildren(h('div',{class:'card g-tale-card'},h('div',{class:'kicker'},l.gTitle+' · '+tr(l.day,{d:1})),
  st===0?gSilUi('g-sil'):h('p',{class:'g-door'},h('span',{class:'small g-notice-kick'},l.gNoticeKick),h('span',{class:'g-notice'},l.gNotice)),
  h('div',{class:'actions'},h('button',{class:'play guarded',type:'button',id:'growNext',disabled:true,on:()=>{if(this.step<1){this.step++;this.render();}else this.then?.();}},l.gTaleGo))));
 const b=overlay.querySelector('#growNext');setTimeout(()=>{if(!b?.isConnected)return;b.disabled=false;b.classList.remove('guarded');b.focus?.({preventScroll:true});},500);}};/* human pace A2: no tap in a card's first 0.5 s */
/* human pace C4: a tap anywhere on a story card advances it, like its Continue button (and with the same 0.5 s guard) */
overlay.addEventListener('click',ev=>{if(screen!==growTaleScreen||ev.target.closest('button'))return;const b=overlay.querySelector('#growNext');if(b&&!b.disabled)b.click();});
const gWallUi=(n,teach)=>h('p',{class:'small g-wall-line'},tr(teach?L().gWallTeach:L().gWall,{n}),h('span',{class:'g-wall','aria-hidden':'true'},...Array.from({length:12},(_,i)=>h('i',{class:i<n?'on':null}))));
gJ3Open=r=>{const e=r.ext.growDays;if(!e||e.j3)return;const line={n:1,type:1,stage:2};r.cfg.order.fish.push(line);e.j3Line=line;r.cfg.goal+=1;r.stock+=G_J3_FOOD;r.stockMax+=G_J3_FOOD;e.filledLeft=-1;
 e.j3=true;e.j3At=r.t;const l=L();if(!r.cfg.tut){e.twistMsg=l.gMoreOrder;e.twistUntil=r.t+5;r.intro=Math.max(r.intro||0,5);}sfx('aq_join');hud();};/* bar B: said in the coach line only, no pop */
// next round R1 (director 23:53Z): on Days 1-3 a scoop to a full fish or to a fish with no order is waste (the snap is unchanged).
// H3: before the tap a fish with no order says so and a full order fish says it is full; H1: each wasted scoop pops its cause.
// A spare on these days bubbles but never sulks or calls for food (it has nothing to ask for).
Object.assign(T.en,{gWasteFull:'Wasted: it was full',gWasteSpare:'Wasted: it has no order',gFullTag:'full',gNoOrderTag:'no order'});
Object.assign(T.zh,{gWasteFull:'这勺浪费了：它吃饱了',gWasteSpare:'这勺浪费了：它没点单',gFullTag:'吃饱了',gNoOrderTag:'没点单'});
gSpareDay=r=>!!(r&&r.mode==='grow'&&r.ext.growDays&&r.index<=2);
// Tune for R1 (C2): on Days 1-3 a spare swims beside an order fish of its colour (a look-alike, 36 px to one side), so its bubble
// sits next to the order fish's bubble: a careful tap takes the right one (the snap picks the nearer bubble), a hasty one may not.
hook('update',(dt,r)=>{for(const f of r.fish)f._bud=null;if(!gSpareDay(r)||r.ended||(r.cfg.tut&&(r.ext.tut?.step|0)<2))return;const ro=growRoles(r),used=new Set();
 r.fish.forEach((f,k)=>{if(f.stray||ro[k]?.kind!=='spare')return;let b=null;r.fish.forEach((o,j)=>{if(ro[j]?.kind!=='need'||used.has(o)||o.sulk>0)return;if(!b||(o.type===f.type)>(b.type===f.type)||((o.type===f.type)===(b.type===f.type)&&Math.hypot(o.x-f.x,o.y-f.y)<Math.hypot(b.x-f.x,b.y-f.y)))b=o;});
  if(!b)return;used.add(b);f._bud=b;const side=f.x<b.x?-1:1,tx=cap(b.x+side*36,24,W-24),ty=cap(b.y,top()+40,H-40),a=Math.min(1,dt*4);f.x+=(tx-f.x)*a;f.y+=(ty-f.y)*a;f.vx=b.vx;f.vy=b.vy;});});
hook('update',(dt,r)=>{if(!gSpareDay(r)||r.ended)return;const ro=growRoles(r);r.fish.forEach((f,k)=>{if(f.stray||ro[k]?.kind!=='spare')return;f.warned=true;if(f.sulk>0){f.sulk=0;f.hunger=-1;f.content=1;}if(f.hunger<0)f.content=Math.min(f.content,1.2);
 if(f.hunger>=0)f.hunger=Math.min(f.hunger,Math.max(0,f.sp.peck+f.sp.starve*r.patience-.5));});});
hook('fed',f=>{const r=run,e=gSpareDay(r)&&r.ext.growDays;if(!e||!e.roleNow)return;const k=r.fish.indexOf(f);if(e.roleNow[k]!=='spare'||f.stray)return;
 e.spareFed=(e.spareFed|0)+1;addPop(f.x,f.y-f.size-12,L().gWasteSpare,true);sfx('aq_warn');hud();});
// next round R2 (director 23:53Z): Day 2's card B pays in full only with ★3; with any wasted scoop it pays card A's pay − 2 (a tune inside C9)
const G_CLEAN_PAY={1:{k:1,pay:0}};
// first-play NEW: what running out pays, said the same way as the card's own 'Without ★3: pays 0' (Day 2's B pays 0, else half)
const gRunOutPay=(n,ks)=>{const cp=G_CLEAN_PAY[n],l=L();return cp&&ks.includes(cp.k)?tr(l.gPayOnly,{s:cp.pay}):l.gPayHalf;};/* C9 tune: A − 2 = 13 left sloppy B ahead (B adds an album entry), so the no-★3 pay is 0 */
Object.assign(T.en,{gCardClean:'Without ★3: pays {s}',gBoardWaste:'No ★3: the {c} paid {s}'});Object.assign(T.zh,{gCardClean:'没拿到 ★3：只付 {s}',gBoardWaste:'没拿到 ★3：{c}只付 {s}'});
hook('update',(dt,r)=>{const e=r.mode==='grow'&&!r.ended&&r.ext.growDays;if(!e)return;
 if(r.index===0&&!r.cfg.tut&&!e.j3&&!e.shown&&r.cfg.order?.fish?.length&&(r.t>=G_J3_AT||e.filledLeft>=0))gJ3Open(r);
 if(r.index<=2&&gWaste(r)!==(e.wasteSeen|0)){e.wasteSeen=gWaste(r);hud();}});
hook('hud',r=>{let el=$('gStar3Hud');if(!el){el=h('small',{id:'gStar3Hud',class:'g-star3-hud'});document.querySelector('.hud .chip.goal')?.appendChild(el);}
 const T=r?.ext?.growDays?.coachTeach,teach=!!T&&!T.go&&!r.ext.growDays.coaxTaught;/* bar B: steps aside (keeps its row) during the Day 3 teach pause */
 /* aquarium-12: from Day 4 the same top-bar line counts down the picked order whose full pay ends soonest (Day 4's rare card has 12 s) */
 const cd=(()=>{if(!r||r.mode!=='grow'||!r.ext.growDays||r.index<=2||!r.cfg.board||r.ended||!(state==='playing'||state==='paused'))return null;const e=r.ext.growDays,gone=r.cfg.time-r.time;let b=null;
  for(const c of r.cfg.board){const k=G_BOARD[r.index]?.cards[c.k],secs=k?.secs;if(!secs||e.shown||e.cardAt?.[c.k]!=null)continue;const left=Math.ceil(secs-gone);if(left>0&&(!b||left<b.left))b={left,k};}return b;})();
 if(cd){const l=L(),ty=new Set(cd.k.lines.map(x=>x[1])),t=tr(l.gFullPayIn,{c:ty.size===1?l.gNoun[cd.k.lines[0][1]]:l.gMixNoun,n:cd.left});el.hidden=false;el.dataset.cd='1';el.classList.remove('aside','lost');if(el.textContent!==t)el.textContent=t;return;}delete el.dataset.cd;/* the full-pay line is the day's money clock: bar B's aside (bubble countdown, pair tag) never hides it */
 const on=!!r&&r.mode==='grow'&&!!r.ext.growDays&&r.index<=2&&!r.ended&&(state==='playing'||state==='paused');el.hidden=!on;el.classList.toggle('aside',on&&teach);if(!on)return;
 const n=gWaste(r),l=L(),t=n?tr(l.gStar3Lost,{n}):l.gStar3Rule;if(el.textContent!==t)el.textContent=t;el.classList.toggle('lost',n>0);});
// 8d (director 22:31Z, REFERENCES 8): the fish kept at home swim in the next day's tank for its first 8 s (shared paintFish art,
// not part of the day: no bubble, no food), with one line 「你的鱼缸：n 条鱼」.
Object.assign(T.en,{gHomeLine:'Your tank: {n} fish'});Object.assign(T.zh,{gHomeLine:'你的鱼缸：{n} 条鱼'});
const G_HOME_SHOW=8;
hook('newRun',r=>{const e=r.ext.growDays;if(!e||r.mode!=='grow'||r.cfg.tut)return;const home=growData().home||[];if(!home.length){e.home=null;return;}
 e.homeFish=home.map((k,i)=>{const [t,st]=k.split('-').map(Number);return {type:t,stage:st,size:GROW_SIZE[st]||30,x:60+i*((W-120)/Math.max(1,home.length-1||1)),y:top()+40+(i%2)*40,vx:(i%2?-1:1)*30,vy:0,wait:1,blink:i,eatFlash:0};});
 e.home=home.length;e.homeUntil=G_HOME_SHOW;addPop(W/2,top()+8,tr(L().gHomeLine,{n:home.length}),false,true);});
hook('update',(dt,r)=>{const e=r.mode==='grow'&&r.ext.growDays;if(!e||!e.homeFish)return;const out=r.t>e.homeUntil;
 for(const f of e.homeFish){f.blink+=dt*7;if(out)f.vx=(f.vx<0?-1:1)*140;f.x+=f.vx*dt;if(!out){if(f.x<42){f.x=42;f.vx=Math.abs(f.vx);}if(f.x>W-42){f.x=W-42;f.vx=-Math.abs(f.vx);}}}
 if(out)e.homeFish=e.homeFish.filter(f=>f.x>-60&&f.x<W+60);if(!e.homeFish.length)e.homeFish=null;});
hook('draw',c=>{const e=run&&run.mode==='grow'&&run.ext.growDays;if(!e||!e.homeFish)return;for(const f of e.homeFish)paintFish(f);});
// the first tap on a fish with no bubble: its countdown (and, from Day 3, the coax offer); a second tap on it coaxes
const gCoax=(r,x,y)=>{const e=r.ext.growDays,l=L();let best=null,bd=31;
 for(const f of r.fish){if(f.sulk>0||f.hunger>=0)continue;const d=Math.min(Math.hypot(x-f.x,y-f.y)-f.size,gBubD(f,x,y));if(d<bd){bd=d;best=f;}}
 if(!best)return false;const k=r.fish.indexOf(best),kind=r.cfg.order?.fish?.length?growRoles(r)[k].kind:'spare';if(kind==='ready')return false;
 const bn=gBubN(r,best);if(bn===-1){addPop(best.x,Math.max(top()+10,best.y-best.size-12),l.gBubLater,true);sfx('aq_empty');hud();return true;}
 const n=bn||Math.max(1,Math.ceil(best.content)),can=r.index>=G_COAX_FROM&&!r.cfg.tut&&r.stock>=2;
 if(can&&e.coaxArm&&e.coaxArm.f===best&&r.t-e.coaxArm.t<=G_COAX_ARM){r.stock--;if(r.stock<=0)r.dryAt=r.t;e.coaxN++;e.coaxSaved+=n;e.coaxArm=null;best.content=0;
  addPop(best.x,Math.max(top()+10,best.y-best.size-12),l.gCoaxed);sfx('aq_pick',best.type);hud();return true;}
 if(can){e.coaxArm={f:best,t:r.t};e.coaxChances++;}
 addPop(best.x,Math.max(top()+10,best.y-best.size-12),n<=G_SOON?l.gBubIn:l.gBubLater,true);sfx('aq_empty');hud();return true;};
// line 7: the result card names the trade made: the cards taken (over the ones left) and what came of it; the coaxes or the waits
const gTradeLine=(r,e,paid,miss)=>{const l=L(),out=[],b=G_BOARD[r.index];
 if(r.cfg.board&&b){const took=r.cfg.board.map(c=>gCardName(b.cards[c.k])),left=b.cards.filter((_,k)=>!r.cfg.board.some(c=>c.k===k)).map(gCardName);
  const res=miss.length?miss.map(m=>tr(l.gTradeMissed,{c:gCardName(b.cards[m.k]),s:m.reward})).join(l.gComma):tr(l.gTradePaid,{s:paid});
  out.push(tr(l.gTradeBoard,{a:took.join(' + '),b:left.length?tr(l.gTradeSkip,{c:left.join(' + ')}):'',res}));}
 if(e.coaxN>0)out.push(tr(l.gTradeCoax,{n:e.coaxN,t:e.coaxSaved}));else if(e.coaxChances>0)out.push(tr(l.gTradeWait,{n:e.coaxChances}));
 return out.join(' · ')||null;};
if(DEBUG)window.__PA_FEAT__=Object.assign(window.__PA_FEAT__||{},{growLoop:{
 chips:()=>gChips(run),state:()=>{const e=run?.ext.growDays||{};return {stock:run?.stock,oneOrder:!!e.oneOrder,oneOrderAt:e.oneOrderAt??null,oneOrderStock:e.oneOrderStock??null,oneOrderNeed:e.oneOrderNeed??null,coaxN:e.coaxN||0,coaxSaved:e.coaxSaved||0,coaxArmed:!!e.coaxArm,chips:gChips(run)};},
 bet:n=>gBoardBet(n),pick:(n,ks)=>{gBoardPick[n]=ks.slice();return true;},
 // the choice bot's clock: the real update(dt) (every hook and rule), stepped without waiting for frames
 step:(sec,dt=1/30)=>{let t=0;while(t<sec&&state==='playing'&&run&&!run.ended){update(dt);t+=dt;}if(state==='playing')hud();return {t:run?.t,ended:!!run?.ended,state};},
 tap:(x,y)=>{drop(x,y);return true;}}});
// ---- Shell helpers and per-day best (Grow & Show) ----
// Shells (banked by every run) buy one-day helpers on the map, picked before Play and paid when the day starts:
//  scoop +2 food, trade +1 Trade, calm patience x1.25 (sulks come later). Picks reset when any day starts.
// A 3-star finish records the food left (the scoop's 2 not counted) in save.x.grow.best[i]; beating it says "New best!".
// One helper a day, each priced at about a whole day's shells (a coached day earns 35-70), so a helper is a choice against
// the others, against the next day and against Tank Care gear, not a set bought every day (312 shells by Day 7 at 30/45/60).
const G_HELP=[{id:'scoop',cost:40,food:2},{id:'trade',cost:55},{id:'calm',cost:70,patience:1.25}];
let gHelpPick=new Set(),gHelpFor=-1;// gHelpFor: the day index the picks were made for
// The first helper pick is free when Day 2 is next (something new by Day 2); g.freeHelp records it was used.
const gFreeFor=i=>i===G_HELP_FREE_DAY&&!growData().freeHelp,gCostOf=(x,i)=>gFreeFor(i)?0:x.cost;
// Registered after the days newRun hook, so the budget (stock) and trades are already set; begin() reads cfg.patience.
hook('newRun',r=>{const pick=gHelpPick,pickFor=gHelpFor;gHelpPick=new Set();gHelpFor=-1;if(r.mode!=='grow'||!r.noRefill||!r.ext.growDays)return;const used=[],free=gFreeFor(r.index);
 if(gFreeFor(pickFor)&&pickFor!==r.index)pick.clear();// picked as free for another day (e.g. Retry): not charged, not applied
 for(const x of G_HELP)if(pick.has(x.id)&&save.shells>=gCostOf(x,r.index)){save.shells-=gCostOf(x,r.index);used.push(x.id);if(free)growData().freeHelp=true;
  if(x.food){r.stock+=x.food;r.stockMax+=x.food;}else if(x.patience)r.cfg.patience=(r.cfg.patience||1)*x.patience;else if(r.ext.grow)r.ext.grow.trades+=1;}
 r.ext.helpers=used;});
function gBestRecord(r,g,st){if(st!==3)return {left:-1,fresh:false};const prev=g.best[r.index],sc=(r.ext.helpers||[]).includes('scoop')?G_HELP[0].food:0;
 const left=Math.max(0,Math.floor(r.stock)-sc);if(left>prev)g.best[r.index]=left;return {left:g.best[r.index],fresh:prev>=0&&left>prev};}
const G_HELP_FROM=4;// first-play A4: the helper shop opens on Day 5 (0-based 4); Days 2-4 each keep one new thing (Day 1 has no shells before its first clear)
function gHelpUi(i){if(i>0&&i<G_HELP_FROM){gHelpPick.clear();gHelpFor=i;return null;}const l=L(),free=gFreeFor(i);gHelpFor=i;if(!free&&save.shells<G_HELP[0].cost&&!gHelpPick.size)return null;
 return h('div',{class:'g-helpers'+(free?' g-free':''),role:'group','aria-label':free?l.gFreeHelp:l.gHelpLead},h('p',{class:'small g-help-lead'},free?l.gFreeHelp:l.gHelpLead),
  ...G_HELP.map(x=>{const on=gHelpPick.has(x.id),c=gCostOf(x,i),poor=!on&&save.shells<c;
   return h('button',{class:'ghost g-help',type:'button',id:'gHelp-'+x.id,'aria-pressed':on?'true':'false',disabled:poor,title:poor?tr(l.gHelpPoor,{n:c}):null,
    on:()=>{if(gHelpPick.has(x.id))gHelpPick.delete(x.id);else if(save.shells>=c){gHelpPick.clear();gHelpPick.add(x.id);}gRerender();document.getElementById('gHelp-'+x.id)?.focus({preventScroll:true});}},(on?'✓ '+l.gBought+' · ':'')+(free?l.gHelp[x.id].split(' · ')[0]+' · '+l.gFree:l.gHelp[x.id]));}),
  // E fix 5: a pick says it is bought and what the shells come to (paid as the day starts)
  (()=>{const x=G_HELP.find(x=>gHelpPick.has(x.id));if(!x)return null;const c=free?0:gCostOf(x,i);return h('p',{class:'small g-bought',role:'status'},tr(l.gBoughtLine,{h:l.gHelp[x.id].split(' · ')[0],a:save.shells,b:save.shells-c}));})());}
function gBestLine(g){const l=L(),b=g.best.map((n,i)=>[n,i]).filter(([n])=>n>=0);
 return b.length?h('p',{class:'small g-best'},tr(l.gBestMap,{list:b.map(([n,i])=>tr(l.gBestDay,{d:i+1,n})).join(l.gComma)})):null;}
Object.assign(T.en,{gHelpLead:'Shells buy one helper for your next day:',gHelp:{scoop:'Scoop: +2 scoops · 40 shells',trade:'+1 trade · 55 shells',calm:'Calm: slower sulks · 70 shells'},
 gHelpPoor:'Not enough shells: this costs {n}.',gBought:'bought',gBoughtLine:'Bought ✓ {h} · shells {a} → {b}',gBest:'Best: {n} scoops left',gNewBest:'New best!',gBestMap:'Most scoops left on a 3-star day: {list}',gBestDay:'Day {d} · {n}'});
Object.assign(T.zh,{gHelpLead:'花贝壳，为下一天请一位帮手（只选一个）：',gHelp:{scoop:'多一勺：+2 勺 · 40 枚贝壳',trade:'多换 1 次 · 55 枚贝壳',calm:'静水：晚点闹脾气 · 70 枚贝壳'},
 gHelpPoor:'贝壳不够：要 {n} 枚。',gBought:'已买',gBoughtLine:'已买 ✓ {h} · 贝壳 {a} → {b}',gBest:'最好成绩：剩 {n} 勺',gNewBest:'新纪录！',gBestMap:'三星时剩下最多的鱼食：{list}',gBestDay:'第 {d} 天 · {n} 勺'});
// ?pa_mode=classic boots once into the classic map (the classic checks use it); afterwards grow runs return to this map.
let gBootClassic=q.get('pa_mode')==='classic';
growHome=()=>{if(gBootClassic){gBootClassic=false;return menuScreen;}return growMapScreen;};
hook('menu',()=>h('div',{class:'modes g-back'},h('button',{class:'ghost',type:'button',id:'growBtn',on:()=>show(growMapScreen)},L().gGrowBtn)));
if(DEBUG)window.__PA_FEAT__=Object.assign(window.__PA_FEAT__||{},{growDays:{
 setStage:(i,s)=>{const f=run&&run.fish[i];if(!f)return false;s=cap(s|0,0,3);f.stage=s;f.growth=GROW_AT[s];f.size=GROW_SIZE[s];hud();return true;},
 setShells:n=>{if(!/^(127\.0\.0\.1|localhost)$/.test(location.hostname))return null;/* test-only (director 21:39Z): inert off a local test server, on top of the pa_debug gate */save.shells=Math.max(0,n|0);persist();if(screen===growResultScreen)show(growResultScreen);return save.shells;},
 setRun:o=>{if(!run)return false;for(const k of ['water','sulks','hearts','time','stock'])if(typeof o[k]==='number')run[k]=o[k];if(o.bell)run.time=Math.min(run.time,.001);hud();return true;},
 bell:()=>{if(run&&!run.ended)run.time=Math.min(run.time,.001);},
 sulkNow:i=>{const f=run&&run.fish[i];if(!f)return false;f.hunger=999;f.sulk=0;f.sleepy=false;return true;},
 cfg:i=>JSON.parse(JSON.stringify(growDay(i))),days:()=>G_DAYS.map((_,i)=>JSON.parse(JSON.stringify(growDay(i)))),
 order:()=>run&&run.mode==='grow'?gOrderState(run):null,roles:()=>run&&run.mode==='grow'&&growRoles?growRoles(run):null,guard:()=>growResultScreen.guard===true,
 missing:()=>{const out=[];for(const k of Object.keys(T.en))if(k[0]==='g'&&/^g[A-Z]/.test(k)&&!(k in T.zh))out.push(k);for(const k of Object.keys(T.zh))if(/^g[A-Z]/.test(k)&&!(k in T.en))out.push('zh-only:'+k);return out;}}});
// ======== end grow: days ========
// ======== feature: gear (Shells and Tank Care) ========
// Tank Care: spend shells on gear for the tank, then upgrade it to Level 2 and 3 (2.5x and 5x the price) for a lasting
// shell sink. 2 gear slots, 3 once Day 6 is cleared. Gear works in Days and Open Tank; Daily Tide ignores it (the tide is
// the same for everyone). Saved as save.x.gear={own:[id],on:[id],lv:{id:1-3}}, checked on every read.
Object.assign(T.en,{gearBtn:'Tank Care',gearTitle:'Tank Care',gearSummary:'Gear: {g}',gearNone:'none',gearJoin:', ',
 gearLead:'Spend shells on gear for your tank. Gear helps in Days and Open Tank. Daily Tide ignores it: the tide is the same for everyone.',
 gearSlots:'Slots used: {n}/{m}.',gearSlot3:'Clear Day 6 for a third slot.',gearPrice:'{n} shells',gearOwned:'Owned',gearOn:'Equipped',
 gearBuy:'Buy',gearEquip:'Equip',gearUnequip:'Unequip',gearAria:'{v}: {g}',gearLv:'Level {n}/3',gearUp:'Upgrade · {n} shells',gearUpAria:'Upgrade {g} to Level {n}',gearDidUp:'{g} is now Level {n}.',gearMax:'Top level',
 gearPoor:'Not enough shells: {g} costs {n}.',gearFull:'All {m} slots are in use. Unequip something first.',
 gearBought:'Bought {g}.',gearBoughtOn:'Bought and equipped {g}.',gearDidOn:'{g} equipped.',gearDidOff:'{g} unequipped.',gearAutoPop:'Auto-feeder',
 gearItems:{tray:['Bigger tray','Holds {v} food instead of 24 and starts with {w} more.'],refill:['Faster refill','Food comes back every {v} s instead of 2.5 s.'],
  filter:['Filter','Wasted food clouds the water for {v} s instead of 25 s.'],sink:['Slow-sink food','Food sinks {v}% slower, so fish have longer to reach it.'],
  auto:['Auto-feeder','Every {v} s it drops the food you hold for the hungriest fish that wants it. Uses 1 food.']}});
Object.assign(T.zh,{gearBtn:'鱼缸养护',gearTitle:'鱼缸养护',gearSummary:'装备：{g}',gearNone:'无',gearJoin:'、',
 gearLead:'用贝壳给鱼缸添置装备。装备在旅程和自由鱼缸里生效；每日潮汐对大家都一样，不用装备。',
 gearSlots:'已用槽位：{n}/{m}。',gearSlot3:'通关第 6 天可解锁第三个槽位。',gearPrice:'{n} 枚贝壳',gearOwned:'已拥有',gearOn:'已装备',
 gearBuy:'购买',gearEquip:'装上',gearUnequip:'卸下',gearAria:'{v}：{g}',gearLv:'等级 {n}/3',gearUp:'升级 · {n} 枚贝壳',gearUpAria:'把{g}升到 {n} 级',gearDidUp:'{g}升到了 {n} 级。',gearMax:'已满级',
 gearPoor:'贝壳不够：{g}要 {n} 枚。',gearFull:'{m} 个槽位都满了，先卸下一件。',
 gearBought:'买下了{g}。',gearBoughtOn:'买下并装上了{g}。',gearDidOn:'装上了{g}。',gearDidOff:'卸下了{g}。',gearAutoPop:'自动喂食',
 gearItems:{tray:['大号食盘','能装 {v} 颗鱼食（原来 24 颗），开局多 {w} 颗。'],refill:['快速补给','每 {v} 秒补一颗鱼食（原来 2.5 秒）。'],
  filter:['过滤器','浪费的鱼食只让水浑 {v} 秒（原来 25 秒）。'],sink:['缓沉鱼食','鱼食下沉慢 {v}%，鱼有更多时间吃到。'],
  auto:['自动喂食器','每 {v} 秒把你手上的鱼食投给最饿、想吃它的鱼，每次用 1 颗。']}});
// Per level (1-3): the value shown in the effect text ({v}, {w}) and applied to the run. Upgrades cost 2.5x and 5x the price.
const GEAR=[
 {id:'tray',price:30,v:[30,34,38],w:[4,6,8],apply:(r,n)=>{r.stockMax=[30,34,38][n-1];r.stock=Math.min(r.stockMax,r.stock+[4,6,8][n-1]);}},
 {id:'refill',price:45,v:[1.9,1.6,1.35],apply:(r,n)=>{r.refill=[1.9,1.6,1.35][n-1];}},
 {id:'filter',price:40,v:[12,8,5],apply:(r,n)=>{r.settle=[12,8,5][n-1];}},
 {id:'sink',price:50,v:[30,40,50],apply:(r,n)=>{r.sink=[.7,.6,.5][n-1];}},
 {id:'auto',price:80,v:[8,6,4.5],apply:()=>{}}];
const GEAR_UP=[0,2.5,5],gearCost=(it,n)=>Math.round(it.price*GEAR_UP[n-1]);// cost of reaching level n (n=2,3)
const gearEffect=(id,n)=>{const it=gearItem(id);return tr(L().gearItems[id][1],{v:it.v[n-1],w:it.w?it.w[n-1]:''});};
const GEAR_IDS=GEAR.map(g=>g.id),gearItem=id=>GEAR.find(g=>g.id===id),gearName=id=>L().gearItems[id][0];
const gearSlots=()=>dayStars(5)>0?3:2;
// Whatever is saved: only known ids, no repeats, equipped gear must be owned and fit the slots.
function gearData(){
 const raw=save.x.gear,o=raw&&typeof raw==='object'&&!Array.isArray(raw)?raw:{};
 const ids=a=>Array.isArray(a)?[...new Set(a.filter(x=>typeof x==='string'&&GEAR_IDS.includes(x)))]:[];
 const own=ids(o.own),on=ids(o.on).filter(x=>own.includes(x)).slice(0,gearSlots());
 const raw2=o.lv&&typeof o.lv==='object'&&!Array.isArray(o.lv)?o.lv:{},lv={};for(const id of own)lv[id]=Math.max(1,Math.min(3,fin(raw2[id])||1));
 return save.x.gear={own,on,lv};
}
gearData();
// Picture slots for jxianhua's commissioned gear art (PROMPTS.md). Agents draw no pictures: an empty slot shows the name only.
const GEAR_ART={tray:'',refill:'',filter:'',sink:'',auto:''};
const gearPicture=id=>GEAR_ART[id]?h('img',{class:'gear-art',src:GEAR_ART[id],alt:'',width:40,height:40}):null;
let gearNote='';
function gearAct(id){
 const l=L(),g=gearData(),it=gearItem(id),name=gearName(id);
 if(!g.own.includes(id)){
  if(save.shells<it.price)gearNote=tr(l.gearPoor,{g:name,n:it.price});
  else{save.shells-=it.price;g.own.push(id);const fits=g.on.length<gearSlots();if(fits)g.on.push(id);gearNote=tr(fits?l.gearBoughtOn:l.gearBought,{g:name});}
 }else if(g.on.includes(id)){g.on.splice(g.on.indexOf(id),1);gearNote=tr(l.gearDidOff,{g:name});}
 else if(g.on.length>=gearSlots())gearNote=tr(l.gearFull,{m:gearSlots()});
 else{g.on.push(id);gearNote=tr(l.gearDidOn,{g:name});}
 persist();gearScreen.render();$('gear-'+id)?.focus({preventScroll:true});
}
function gearUpgrade(id){
 const l=L(),g=gearData(),it=gearItem(id),n=(g.lv[id]||1)+1;if(!g.own.includes(id)||n>3)return;
 const cost=gearCost(it,n);if(save.shells<cost)gearNote=tr(l.gearPoor,{g:gearName(id),n:cost});
 else{save.shells-=cost;g.lv[id]=n;gearNote=tr(l.gearDidUp,{g:gearName(id),n});}
 persist();gearScreen.render();($('gearup-'+id)||$('gear-'+id))?.focus({preventScroll:true});
}
const gearScreen={render(){
 const l=L(),g=gearData(),slots=gearSlots();
 overlay.replaceChildren(h('div',{class:'card'},
  h('div',{class:'kicker'},tr(l.shellsHave,{n:save.shells})),h('h2',{},l.gearTitle),h('p',{},l.gearLead),
  h('p',{class:'small'},tr(l.gearSlots,{n:g.on.length,m:slots})+(slots<3?' '+l.gearSlot3:'')),
  h('ul',{class:'checks gear-list'},...GEAR.map(it=>{const own=g.own.includes(it.id),on=g.on.includes(it.id),name=l.gearItems[it.id][0],n=g.lv[it.id]||1,verb=on?l.gearUnequip:own?l.gearEquip:l.gearBuy;
   return h('li',{class:on?'done':''},h('span',{class:'mark'},on?l.gearOn:own?l.gearOwned:tr(l.gearPrice,{n:it.price})),
    h('span',{class:'gear-text'},gearPicture(it.id),h('b',{},name),own?' · '+tr(l.gearLv,{n}):'',' ',gearEffect(it.id,n)),
    h('span',{class:'gear-btns'},h('button',{class:'ghost',type:'button',id:'gear-'+it.id,'aria-label':tr(l.gearAria,{v:verb,g:name}),on:()=>gearAct(it.id)},verb),
     own?n<3?h('button',{class:'ghost',type:'button',id:'gearup-'+it.id,'aria-label':tr(l.gearUpAria,{g:name,n:n+1}),on:()=>gearUpgrade(it.id)},tr(l.gearUp,{n:gearCost(it,n+1)})):h('span',{class:'small'},l.gearMax):null));})),
  h('p',{class:'small gear-msg',id:'gearMsg',role:'status','aria-live':'polite'},gearNote),
  h('div',{class:'actions'},h('button',{class:'play',type:'button',id:'gearBack',on:()=>{gearNote='';show(menuScreen);}},l.btnBack))));
}};
hook('menu',()=>{const l=L(),on=gearData().on;return[
 h('p',{class:'small',id:'gearSummary'},tr(l.gearSummary,{g:on.length?on.map(gearName).join(l.gearJoin):l.gearNone})),
 h('div',{class:'actions'},h('button',{class:'ghost',type:'button',id:'gearBtn',on:()=>{gearNote='';show(gearScreen);}},l.gearBtn))];});
hook('newRun',r=>{const g=gearData(),on=r.mode==='daily'||r.mode==='grow'?[]:g.on,lv={};for(const id of on)lv[id]=g.lv[id]||1;
 r.ext.gear={on:[...on],lv,clock:8,drops:0,every:on.includes('auto')?gearItem('auto').v[lv.auto-1]:8};r.ext.gear.clock=r.ext.gear.every;for(const id of on)gearItem(id).apply(r,lv[id]);});
// Auto-feeder: every 8 s of play (6 s at Level 2, 4.5 s at Level 3), one pellet of the held food just above the hungriest fish that wants it (1 food).
// Nobody wants it, or the tray is empty: it looks again a second later instead of waiting another 8 s.
hook('update',(dt,r)=>{const g=r.ext.gear;if(!g||!g.on.includes('auto')||r.ended)return;g.clock-=dt;if(g.clock>0)return;
 let f=null;for(const x of r.fish)if(wants(x,choice)&&(!f||x.hunger>f.hunger))f=x;
 if(!f||r.stock<=0){g.clock=1;return;}
 g.clock=g.every;g.drops++;r.stock--;if(r.stock<=0)r.dryAt=r.t;
 const x=cap(f.x,8,W-8),y=cap(f.y-f.size-10,12,sandY()-8);
 r.pellets.push({x,y,vx:0,vy:20,type:choice,r:5});addPop(x,y-16,L().gearAutoPop);sfx('aq_drop',choice);});
// ======== end feature: gear ========
// ======== feature: feast (Feast ability) ========
// Feeding fills a Feast meter (0-100): +12 a feed, +8 more for a Quick feed, times run.feastRate (set by other features).
// When it is full, pressing the food you hold again (button, its number key, or F) arms Feast; the next drop is a fan of
// 5 pellets of that food that costs no stock. Feast pellets that reach the sand are wasted as usual. Text only, no art.
Object.assign(T.en,{feastWord:'Feast!',feastMeter:'Feast {n}%',feastReadyLine:'Feast ready',feastArmedLine:'Feast: tap the tank',
 feastHow:'Feast ready! Tap the food you hold again, then tap the tank.',feastArmed:'Feast: tap the tank for 5 free pellets. Tap food to cancel',feastPop:'Feast ready!',feastGo:'Feast!'});
Object.assign(T.zh,{feastWord:'盛宴！',feastMeter:'盛宴 {n}%',feastReadyLine:'盛宴就绪',feastArmedLine:'盛宴：点鱼缸',
 feastHow:'盛宴就绪！再点一次手里的鱼食，然后点鱼缸。',feastArmed:'盛宴备好：点鱼缸撒 5 粒免费鱼食；再点鱼食取消',feastPop:'盛宴就绪！',feastGo:'盛宴！'});
const FEAST={max:100,feed:12,quick:8,fan:[-48,-24,0,24,48],tell:6};
const feastState=()=>run&&run.ext.feast;
const feastReady=()=>{const s=feastState();return !!s&&s.meter>=FEAST.max;};
function feastFill(n){const s=feastState();if(!s)return;const was=s.meter>=FEAST.max;s.meter=cap(s.meter+n,0,FEAST.max);
 if(!was&&s.meter>=FEAST.max){sfx('aq_quick');addPop(W/2,top()+24,L().feastPop);if(!s.told){s.told=true;s.tell=FEAST.tell;}}}
// Arm (or cancel) Feast. Returns true when the press was taken.
function feastToggle(){const s=feastState();if(state!=='playing'||!s||run.ended||!feastReady())return false;s.armed=!s.armed;sfx('aq_pick',choice);hud();return true;}
hook('newRun',r=>{if(r.mode==='grow')return;r.ext.feast={meter:0,armed:false,told:false,tell:0,shown:false,used:0};});
hook('fed',(f,p,pts,quick)=>{if(p&&p.feast)return;feastFill((FEAST.feed+(quick?FEAST.quick:0))*(run.feastRate||1));});
hook('pick',i=>{if(i===choice&&feastToggle())return false;});
hook('drop',(x,y)=>{const s=feastState();if(!s||!s.armed||!feastReady())return;
 s.armed=false;s.meter=0;s.used++;y=Math.max(y,12);
 for(const dx of FEAST.fan)run.pellets.push({x:cap(x+dx,6,W-6),y,vx:0,vy:20,type:choice,r:5,feast:true});
 addPop(x,y,L().feastGo);sfx('aq_drop',choice);return false;});
// The how-to line counts down only while it is actually on the coach line (an urgent fish takes the line first).
hook('update',dt=>{const s=feastState();if(s&&s.tell>0&&s.shown)s.tell-=dt;});
// The meter is plain text in the tank's top-right corner (above where fish swim), so the food tray and stock line keep
// their size at 320 px wide. Same outlined-text style as the keyboard aim's "+".
const feastLine=()=>{const s=feastState(),l=L();if(!s)return'';return s.armed?l.feastArmedLine:s.meter>=FEAST.max?l.feastReadyLine:tr(l.feastMeter,{n:Math.floor(s.meter)});};
hook('draw',c=>{const s=feastState();if(!s||state==='menu')return;const t=feastLine();
 c.save();c.font='900 14px ui-rounded,system-ui,sans-serif';c.textAlign='right';c.textBaseline='top';c.lineJoin='round';c.lineWidth=4;c.strokeStyle='#073b45';c.strokeText(t,W-14,8);
 c.fillStyle=s.armed?'#ffd1f0':s.meter>=FEAST.max?'#ffe08a':'#fff';c.fillText(t,W-14,8);c.restore();});
hook('hud',r=>{const l=L(),s=r&&r.ext.feast,on=!!s&&state==='playing'&&!r.ended,ready=on&&s.meter>=FEAST.max;
 document.querySelectorAll('.food').forEach(b=>{let w=b.querySelector('.feast-word');if(!w){w=h('span',{class:'feast-word'});b.querySelector('.food-label').after(w);}
  const mine=ready&&Number(b.dataset.food)===choice;if(w.textContent!==l.feastWord)w.textContent=l.feastWord;
  b.classList.toggle('feast-ready',mine);b.classList.toggle('feast-armed',mine&&s.armed);
  const al=l.foods[Number(b.dataset.food)]+' ('+(Number(b.dataset.food)+1)+')'+(mine?' · '+l.feastWord:'');if(b.getAttribute('aria-label')!==al)b.setAttribute('aria-label',al);});
 if(!on)return;
 const coach=$('coach');s.shown=false;if(coach.classList.contains('urgent')||r.coachStep)return;
 const msg=s.armed?l.feastArmed:ready&&s.tell>0?l.feastHow:'';s.shown=!!msg&&!s.armed;if(msg&&coach.textContent!==msg)coach.textContent=msg;});
if(DEBUG)window.__PA_FEAT__=Object.assign(window.__PA_FEAT__||{},{feast:{fill:()=>{const s=feastState();if(s){s.meter=0;feastFill(FEAST.max);}hud();},state:()=>feastState()&&{...feastState()},text:feastLine}});
// ======== end feature: feast ========
// ======== feature: specials (special fish) ========
// Special fish give each day its peaks. All three are text labels on the existing fish art (Big eater only reuses paintFish at a bigger size).
//  Big eater (Day 3 on, Open Tank, Daily Tide): one fish, needs 2 pellets for one feed; that feed pays 3x points and +3 shells.
//   From Day 9 it needs 3 pellets and pays 4x points and +5 shells.
//  Treat! (Day 2 on, Open Tank, Daily Tide): about every 20 s (16 s from Day 7, 12 s from Day 10) a content fish turns hungry;
//   fed within 4 s: 3x points and +5 shells. Missed, it is simply hungry like the others (and can sulk).
//  Sleepy (Day 7 on, Open Tank): one fish, never sulks, gets hungry half as often and eats only in its first 3 s; 2x points, +3 shells.
{
 const SP={bigSize:40,bigMul:3,bigShells:3,treatEvery:20,treatFirst:[10,16],treatSecs:4,treatMul:3,treatShells:5,sleepyWindow:3,sleepyMul:2,sleepyShells:3};
 Object.assign(T.en,{spBig:'Big eater ×{n}',spOneMore:'One more!',spBigPop:'Big eater! +{n}',spTreat:'Treat! {n}',spTreatPop:'Treat! +{n}',spSleepy:'Sleepy',spZzz:'Zzz',spSleepyPop:'Caught awake! +{n}',
  spLogTitle:'Special fish',spLog:[['Treat!','From Day 2, more often from Day 7 and Day 10. A full fish suddenly wants a snack. Feed it within 4 s: 3× points, +5 shells. Missed, it is just hungry like the others.'],['Big eater','From Day 3. A bigger fish that needs two pellets for one feed: 3× points, +3 shells. From Day 9 it needs three: 4× points, +5 shells.'],['Sleepy','From Day 7. Never sulks and is rarely hungry, but eats only in its first 3 s before dozing off: 2× points, +3 shells.']]});
 Object.assign(T.zh,{spBig:'大胃王 ×{n}',spOneMore:'再来一口！',spBigPop:'大胃王！+{n}',spTreat:'加餐！{n}',spTreatPop:'加餐！+{n}',spSleepy:'瞌睡',spZzz:'呼噜噜',spSleepyPop:'趁醒喂到！+{n}',
  spLogTitle:'特别的鱼',spLog:[['加餐！','第 2 天起，第 7 天和第 10 天起更频繁。吃饱的鱼突然嘴馋，4 秒内喂到：得分 ×3，另加 5 枚贝壳。没赶上，它就和别的饿鱼一样。'],['大胃王','第 3 天起。个头大，要吃两颗才算喂饱一次：得分 ×3，另加 3 枚贝壳。第 9 天起要吃三颗：得分 ×4，另加 5 枚贝壳。'],['瞌睡','第 7 天起。从不闹脾气，也不常饿，可饿了 3 秒内不喂就又睡着：得分 ×2，另加 3 枚贝壳。']]});
 const makeBig=f=>{f.big=true;f.bite=0;f.size=SP.bigSize;};
 const on=(r,from,modes)=>r.mode==='day'?r.index>=from:modes.includes(r.mode);
 hook('newRun',r=>{
  const big=on(r,2,['open','daily']),treat=on(r,1,['open','daily']),sleepy=on(r,6,['open']),n=r.fish.length;
  const day=r.mode==='day'?r.index:-1;
  const s={need:day>=8?3:2,every:day>=9?12:day>=6?16:SP.treatEvery,big:-1,sleepy:-1,treatOn:treat,next:treat?rr(...SP.treatFirst):Infinity,treats:0,treatsFed:0,bites:0,last:null};
  s.hasBig=big;s.hasSleepy=sleepy&&n>1;
  if(big){s.big=Math.floor(R()*n);makeBig(r.fish[s.big]);}
  if(s.hasSleepy){let i=Math.floor(R()*(n-1));if(i>=s.big&&s.big>=0)i++;s.sleepy=i;r.fish[i].sleepy=true;r.fish[i].awake=0;}
  r.ext.specials=s;
 });
 const S=()=>run&&run.ext.specials;
 function startTreat(f,r){f.treat=SP.treatSecs;f.hunger=0;f.content=0;f.warned=false;S().treats++;sfx('aq_hungry');}
 const treatable=f=>f.hunger<0&&f.sulk<=0&&!f.big&&!f.sleepy&&!(f.treat>0);
 hook('update',(dt,r)=>{
  const s=r.ext.specials;if(!s)return;
  s.big=r.fish.findIndex(f=>f.big);s.sleepy=r.fish.findIndex(f=>f.sleepy);
  // A full Open Tank can swap a special fish out: the next plain newcomer takes over its role.
  if(s.hasBig&&s.big<0){const f=[...r.fish].reverse().find(f=>!f.sleepy&&!(f.treat>0));if(f){makeBig(f);s.big=r.fish.indexOf(f);}}
  if(s.hasSleepy&&s.sleepy<0){const f=[...r.fish].reverse().find(f=>!f.big&&!(f.treat>0));if(f){f.sleepy=true;f.awake=0;s.sleepy=r.fish.indexOf(f);}}
  for(const f of r.fish){
   if(f.big&&(f.sulk>0||f.hunger<0))f.bite=0;
   if(f.treat>0){if(f.hunger<0||f.sulk>0)f.treat=0;else f.treat=Math.max(0,f.treat-dt);}
   if(f.sleepy&&f.sulk<=0){
    if(f.hunger<0){f.awake=0;f.content+=dt*.5;}// half as often: its fullness runs down at half speed
    else if((f.awake=(f.awake||0)+dt)>=SP.sleepyWindow){f.awake=0;f.hunger=-1;f.content=rr(...f.sp.content)*r.calm;f.warned=false;addPop(f.x,f.y-f.size-12,L().spZzz);}
   }
  }
  s.bites=s.big>=0?r.fish[s.big].bite:0;
  // A Treat waits for a calm moment: never while a fish is shouting Hungry! or sulking, or on the last heart.
  const calm=r.hearts>1&&!r.fish.some(f=>f.sulk>0||f.hunger>=f.sp.peck);
  if(s.treatOn&&r.t>=s.next&&!calm)s.next=r.t+1;
  if(s.treatOn&&r.t>=s.next){
   const c=r.fish.filter(f=>treatable(f)&&f.content>1);
   if(c.length){startTreat(c[Math.floor(R()*c.length)],r);s.next=r.t+s.every+rr(-3,3);}else s.next=r.t+2;
  }
 });
 hook('eat',f=>{
  const need=S()?.need||2;if(!f.big||f.bite>=need-1)return;
  // Each bite before the last also restarts its hunger clock (still hungry), so the next pellet gets a fair window.
  f.bite=(f.bite||0)+1;S().bites=f.bite;f.hunger=Math.min(f.hunger,.5);f.warned=false;f.eatFlash=.28;addPop(f.x,f.y-f.size-12,L().spOneMore);sfx('aq_gulp',1);return false;
 });
 hook('fed',(f,p,pts)=>{
  const s=S();if(!s)return;let kind=null,m=1,sh=0,txt='';
  if(f.big){kind='big';m=s.need>2?SP.bigMul+1:SP.bigMul;sh=s.need>2?SP.bigShells+2:SP.bigShells;txt=L().spBigPop;f.bite=0;s.bites=0;}
  else if(f.treat>0){kind='treat';m=SP.treatMul;sh=SP.treatShells;txt=L().spTreatPop;f.treat=0;s.treatsFed++;}
  else if(f.sleepy){kind='sleepy';m=SP.sleepyMul;sh=SP.sleepyShells;txt=L().spSleepyPop;}
  if(!kind)return;
  const bonus=pts*(m-1);run.score+=bonus;addShells(sh);
  s.last={kind,pts,bonus,shells:sh,t:run.t};
  addPop(f.x,f.y-f.size-36,tr(txt,{n:pts+bonus}));
 });
 hook('sulk',f=>f.sleepy?false:undefined);
 // Labels sit under the fish (the number label is above it), kept inside the tank.
 hook('draw',c=>{
  if(!run)return;c.save();c.font='800 12px ui-rounded,system-ui,sans-serif';c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';c.lineWidth=3;c.strokeStyle='#073b45';
  const l=L(),placed=[];
  for(const f of run.fish){
   let t='',col='#fff';
   if(f.treat>0){t=tr(l.spTreat,{n:Math.ceil(f.treat)});col='#ffe27a';}
   else if(f.big){t=tr(l.spBig,{n:(S()?.need||2)-(f.bite||0)});}
   else if(f.sleepy){t=l.spSleepy;col='#cfe3ff';}
   if(!t)continue;
   const hw=c.measureText(t).width/2+4,x=cap(f.x,hw,W-hw);let y=cap(f.y+f.size*.6+12,10,H-9);const step=y>H-40?-14:14;
   // Labels of fish that swim over each other move a line apart instead of stacking.
   for(let n=0;n<4;n++){if(!placed.some(q=>Math.abs(q.x-x)<q.hw+hw&&Math.abs(q.y-y)<13))break;y=cap(y+step,10,H-9);}
   placed.push({x,y,hw});
   c.strokeText(t,x,y);c.fillStyle=col;c.fillText(t,x,y);
  }
  c.restore();
 });
 hook('logbook',()=>{const l=L();return[h('h3',{class:'specials-title'},l.spLogTitle),h('ul',{class:'checks specials-log'},...l.spLog.map(([a,b])=>h('li',{},h('b',{},a+' · '),h('span',{},b))))];});
 if(DEBUG)window.__PA_FEAT__=Object.assign(window.__PA_FEAT__||{},{specials:{
  list:()=>run?run.fish.map((f,i)=>({i,big:!!f.big,bite:f.bite||0,treat:f.treat||0,sleepy:!!f.sleepy})):null,
  // Make fish i hungry now (hunger h, default 0).
  hungry:(i,hv=0)=>{const f=run?.fish[i];if(!f)return false;f.content=0;f.hunger=hv;f.warned=false;return true;},
  // Take fish i out of the tank, as a full Open Tank does when it swaps a fish for a newcomer.
  remove:i=>run&&run.fish[i]?run.fish.splice(i,1).length:0,
  // Start a Treat on fish i, or on a content fish if i is left out; returns its index or -1.
  treat:i=>{if(!run||run.ended||!S())return -1;const f=i==null?run.fish.find(treatable):run.fish[i];if(!f||!treatable(f))return -1;startTreat(f,run);return run.fish.indexOf(f);}
 }});
}
// ======== end feature: specials ========
// ======== feature: tide (Daily Tide rules and Keeper's requests) ========
// Daily Tide rules: each date picks 1-2 rules, seeded by the date (the same for everyone), used only in Daily Tide runs.
// Keeper's requests: 3 a date (one feeding, one skill, one goal), counted across every run that date; each pays shells once.
// Streak: consecutive dates with a request done; the first request done on a date also pays +5 per streak day (up to +25).
const TIDE_RULES={
 murky:r=>{r.water=70;r.sludge.push(0,0,0,0);},// murky until the usual settle time has passed
 pink:r=>{r.hungerMul[2]=1.3;r.ptsMul[2]=2;},
 low:r=>{r.stockMax=12;r.stock=12;},
 frenzy:r=>{r.feastRate=2;},// read by the Feast meter
 slow:r=>{r.sink=.8;},
 green:r=>{r.ptsMul[1]=2;}};
const TIDE_REQ={g0:{n:20,pay:20},g1:{n:20,pay:20},g2:{n:15,pay:20},quick:{n:10,pay:20},combo:{n:3,pay:30},nowaste:{n:1,pay:30},stars3:{n:1,pay:30},daily:{n:1,pay:20}};
const TIDE_SLOTS=[['g0','g1','g2'],['quick','combo'],['nowaste','stars3','daily']];
const tideOwn=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const tideIsDate=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s);
const tidePrev=d=>{const t=new Date(d+'T00:00:00Z');if(!isFinite(t))return '';t.setUTCDate(t.getUTCDate()-1);return t.toISOString().slice(0,10);};
function tidePlan(d){
 const rg=rng(hashStr('tide:'+d)),pool=Object.keys(TIDE_RULES),rules=[];
 for(let n=rg()<.5?1:2;n>0;n--)rules.push(pool.splice(Math.floor(rg()*pool.length),1)[0]);
 const reqs=TIDE_SLOTS.map(s=>s[Math.floor(rg()*s.length)]);
 // A request nobody can do yet is swapped: pinks before the first pink fish, Daily Tide before it opens.
 if(reqs[0]==='g2'&&!save.met.includes('pink'))reqs[0]='g0';
 if(reqs[2]==='daily'&&!extrasUnlocked())reqs[2]='stars3';
 return {rules,reqs};
}
// Cleans save.x.tide; a new date gets new requests (fixed for the rest of that date) and fresh progress.
function tideLoad(){
 const x=save.x.tide,s=x&&typeof x==='object'&&!Array.isArray(x)?x:{},d=today(),same=s.date===d;
 const t={date:d,ids:[],prog:{},done:[],streak:Math.min(9999,fin(s.streak)),last:tideIsDate(s.last)?s.last:'',owed:Math.min(1e6,fin(s.owed))};
 const ids=same&&Array.isArray(s.ids)?s.ids.filter((k,i,a)=>typeof k==='string'&&tideOwn(TIDE_REQ,k)&&a.indexOf(k)===i):[];
 t.ids=ids.length===3?ids:tidePlan(d).reqs;
 const prog=same&&s.prog&&typeof s.prog==='object'?s.prog:{},done=same&&Array.isArray(s.done)?s.done:[];
 for(const k of t.ids){const n=TIDE_REQ[k].n;if(done.includes(k)){t.done.push(k);t.prog[k]=n;}else t.prog[k]=Math.min(n-1,fin(tideOwn(prog,k)?prog[k]:0));}
 save.x.tide=t;return t;
}
const tideS=()=>save.x.tide&&save.x.tide.date===today()&&Array.isArray(save.x.tide.ids)?save.x.tide:tideLoad();
const tideStreakNow=t=>t.last===t.date||t.last===tidePrev(t.date)?t.streak:0;
const tideStreakText=n=>{const l=L();return n>0?tr(n===1?l.tideStreak1:l.tideStreak,{n}):l.tideStreak0;};
const tideReqText=k=>tr(L().tideReq[k],{n:TIDE_REQ[k].n});
// Shells from a request are paid into the run (banked when it ends) and noted as owed until then,
// so a run left early or a closed tab still banks them next time.
function tideSettle(){const t=tideS();if(t.owed>0){save.shells+=t.owed;t.owed=0;persist();return true;}return false;}
function tideBump(k){
 const t=tideS();if(!t.ids.includes(k)||t.done.includes(k))return false;
 const q=TIDE_REQ[k];t.prog[k]=Math.min(q.n,t.prog[k]+1);if(t.prog[k]<q.n)return true;
 t.done.push(k);let bonus=0;
 if(t.done.length===1){t.streak=t.last===tidePrev(t.date)?Math.min(9999,t.streak+1):1;t.last=t.date;bonus=Math.min(25,5*t.streak);}
 const all=q.pay+bonus,e=run?.ext?.tide;
 if(run&&e){addShells(all);t.owed+=all;e.paid+=all;e.doneNow.push({k,pay:q.pay,bonus,streak:t.streak});
  if(!run.ended){addPop(W/2,top()+30,tr(L().tideReqDone,{n:q.pay}));if(bonus)addPop(W/2,top()+58,tideStreakText(t.streak)+' · '+tr(L().shellsWon,{n:bonus}));sfx('aq_clear',1);}}
 else save.shells+=all;
 return true;
}
hook('newRun',r=>{
 tideSettle();
 const e=r.ext.tide={rules:[],paid:0,doneNow:[],fedType:[0,0,0],at5:false,told:false};
 if(r.mode==='daily'){e.rules=tidePlan(r.cfg.daily||today()).rules;for(const k of e.rules)TIDE_RULES[k](r);}
});
// The Daily Tide's opening coach line names today's rules.
hook('update',(dt,r)=>{const e=r.ext.tide;if(!e||e.told||r.mode!=='daily'||!e.rules.length)return;e.told=true;r.intro=Math.max(r.intro||0,6);
 r.introText=()=>{const l=L();return tr(l.tideToday,{r:e.rules.map(k=>tr(l.tideRuleFmt,{n:l.tideRule[k][0],d:l.tideRule[k][1]})).join(' · ')});};});
hook('fed',(f,p,pts,quick)=>{if(run&&run.mode==='grow')return;// Keeper's requests belong to the classic journey.
 const e=run?.ext?.tide;if(e&&e.fedType[f.type]!=null)e.fedType[f.type]++;
 let ch=tideOwn(TIDE_REQ,'g'+f.type)&&tideBump('g'+f.type);if(quick)ch=tideBump('quick')||ch;
 if(run.combo>=5){if(e&&!e.at5){e.at5=true;ch=tideBump('combo')||ch;}}else if(e)e.at5=false;
 if(ch)persist();
});
hook('end',(r,st,reason)=>{
 if(r.mode==='day'&&st>0&&r.wasted===0)tideBump('nowaste');
 if(r.mode==='day'&&st===3)tideBump('stars3');
 if(r.mode==='daily'&&reason==='time')tideBump('daily');
 tideS().owed=0;// the run's shells, requests included, are banked by end() right after this
});
hook('menu',()=>{
 const t=tideS(),l=L(),sk=tideStreakNow(t);
 // A run left early: bank its request shells and redraw the shells line once.
 if((!run||run.ended)&&tideSettle())queueMicrotask(()=>{if(screen!==menuScreen)return;const f=document.activeElement?.id;menuScreen.render();if(f)$(f)?.focus({preventScroll:true});});
 return h('div',{class:'tide',id:'tideCard'},
  h('p',{class:'small tide-head'},l.tideHead+' · '+tideStreakText(sk)),
  h('ul',{class:'checks tide-reqs'},...t.ids.map(k=>{const dn=t.done.includes(k);return h('li',{class:dn?'done':''},h('span',{class:'mark'},dn?l.done:t.prog[k]+'/'+TIDE_REQ[k].n),h('span',{title:tr(l.shellsWon,{n:TIDE_REQ[k].pay})},tideReqText(k)));})),
  h('p',{class:'small tide-rules'},tr(l.tideToday,{r:tidePlan(t.date).rules.map(k=>l.tideRule[k][0]).join(' · ')})));
});
hook('result',res=>{
 const e=run&&run.mode===res.mode?run.ext.tide:null;if(!e)return null;const l=L(),out=[];
 if(res.mode==='daily'&&e.rules.length)out.push(h('p',{class:'small tide-rules'},tr(l.tideToday,{r:e.rules.map(k=>tr(l.tideRuleFmt,{n:l.tideRule[k][0],d:l.tideRule[k][1]})).join(' · ')})));
 for(const d of e.doneNow)out.push(h('p',{class:'small tide-done'},tr(l.tideResDone,{t:tideReqText(d.k),n:d.pay})+(d.bonus?' · '+tideStreakText(d.streak)+' · '+tr(l.shellsWon,{n:d.bonus}):'')));
 return out;
});
Object.assign(T.en,{tideHead:'Keeper’s requests',tideRuleFmt:'{n} ({d})',tideStreak:'Streak: {n} days',tideStreak1:'Streak: 1 day',tideStreak0:'No streak yet',
 tideToday:'Daily Tide today: {r}',tideReqDone:'Request done! +{n} shells',tideResDone:'Request done: {t} · +{n} shells',
 tideReq:{g0:'Feed {n} oranges',g1:'Feed {n} greens',g2:'Feed {n} pinks',quick:'Make {n} Quick feeds',combo:'Reach combo ×5 {n} times',nowaste:'Clear a Day with no food wasted',stars3:'Get 3 stars on a Day',daily:'Finish today’s Daily Tide'},
 tideRule:{murky:['Murky morning','water starts at 70%'],pink:['Pink rush','pinks lose patience sooner and score double'],low:['Low tide','the tray holds only 12 food'],frenzy:['Feeding frenzy','the Feast meter fills twice as fast'],slow:['Slow water','food sinks more slowly'],green:['Green feast','greens score double']}});
Object.assign(T.zh,{tideHead:'饲养员的委托',tideRuleFmt:'{n}（{d}）',tideStreak:'连续 {n} 天',tideStreak1:'连续 1 天',tideStreak0:'还没有连续天数',
 tideToday:'今日潮汐：{r}',tideReqDone:'委托完成！+{n} 枚贝壳',tideResDone:'委托完成：{t} · +{n} 枚贝壳',
 tideReq:{g0:'喂橙色小鱼 {n} 次',g1:'喂绿色小鱼 {n} 次',g2:'喂粉色小鱼 {n} 次',quick:'及时投喂 {n} 次',combo:'连击达到 ×5 共 {n} 次',nowaste:'不浪费鱼食通过任意一天',stars3:'任意一天拿到 3 颗星',daily:'完成今天的每日潮汐'},
 tideRule:{murky:['浑水早晨','水质从 70% 开始'],pink:['粉鱼抢食','粉色小鱼更没耐心，得分翻倍'],low:['退潮','鱼食最多只有 12 颗'],frenzy:['开饭狂潮','盛宴槽涨得快一倍'],slow:['缓水','鱼食沉得更慢'],green:['绿鱼盛宴','绿色小鱼得分翻倍']}});
tideLoad();tideSettle();persist();
if(DEBUG)window.__PA_FEAT__=Object.assign(window.__PA_FEAT__||{},{tide:{
 plan:d=>{const p=tidePlan(String(d));return {...p,need:Object.fromEntries(p.reqs.map(k=>[k,TIDE_REQ[k].n]))};},
 state:()=>JSON.parse(JSON.stringify(tideS())),
 run:()=>run&&{hungerMul:[...run.hungerMul],ptsMul:[...run.ptsMul],feastRate:run.feastRate,rules:[...(run.ext.tide?.rules||[])],paid:run.ext.tide?.paid||0,fedType:[...(run.ext.tide?.fedType||[0,0,0])],done:[...tideS().done]}}});
// ======== end feature: tide ========

if(DEBUG)window.__PA_DEBUG__={peek:()=>run&&({state,mode:run.mode,shells:run.shells,stockMax:run.stockMax,sink:run.sink,settle:run.settle,refill:run.refill,ext:JSON.parse(JSON.stringify(run.ext)),index:run.index,place:run.place,t:run.t,W,H,score:run.score,fed:run.fed,wasted:run.wasted,goal:run.cfg.goal,water:run.water,hearts:run.hearts,stock:run.stock,time:run.time,choice,
 patience:run.patience,sulks:run.sulks|0,fish:run.fish.map(f=>({kind:KINDS[f.type],stray:!!f.stray,type:f.type,stage:f.stage,growth:f.growth,x:f.x,y:f.y,size:f.size,wait:f.wait,vx:f.vx,vy:f.vy,hunger:f.hunger,content:f.content,sulk:f.sulk,puff:0,want:f.type,peck:f.sp.peck,sense:sense(f)})),
 pellets:run.pellets.map(p=>({x:p.x,y:p.y,type:p.type})),vents:[],current:run.rules.current,ventOn:false}),state:()=>state,save:()=>JSON.parse(JSON.stringify(save))};

/* aquarium-13 (scorer A R1): at 640 px or less a taller top bar (two-line goal, the Day 4 full-pay line) or a two-line food line pushed the food
   line or Trade below the screen; in Grow play the tank gives up just that height. It never goes taller than CSS or under 200 px (CSS's floor),
   and within a day it only shrinks (the tank never jumps under a finger, 8d); a new day, the end of the day or a resize resets it. Re-measured
   only when the layout key changes (bar, food line, the row under the tank, the hint). */
let gFitKey='',gFitSize='';
hook('hud',()=>{const play=document.body.classList.contains('grow-ui')&&(state==='playing'||state==='paused')&&innerHeight<=640;
 if(!play){if(gFitKey||tank.style.height){gFitKey='';gFitSize='';tank.style.height='';size();}return;}
 const sz=innerWidth+'x'+innerHeight;if(sz!==gFitSize){gFitSize=sz;gFitKey='';if(tank.style.height){tank.style.height='';size();}}
 const st=$('stock'),tb=$('tradeBtn'),hb=document.querySelector('.hud'),un=document.querySelector('.under'),hi=document.querySelector('.hint'),key=[hb?.offsetHeight,st.offsetHeight,un?.offsetHeight,hi?.offsetHeight,tb.hidden?0:1].join();if(key===gFitKey)return;gFitKey=key;
 const was=tank.style.height,h0=tank.getBoundingClientRect().height,bot=Math.max(st.getBoundingClientRect().bottom,tb.hidden?0:tb.getBoundingClientRect().bottom)+scrollY,over=Math.ceil(bot-innerHeight+2);
 if(over<=0)return;const want=Math.max(200,Math.min(h0,Math.floor(h0-over)))+'px';if(want!==was){tank.style.height=want;size();}});
/* aquarium-12: at 640 px or less the pinned Show button sat on the food count; it now sits just above the food line. Registered after every hook that shows or hides it (code review) */
hook('hud',()=>{const u=document.querySelector('.under');if(showBtn.hidden||innerHeight>640||!u){showBtn.style.bottom='';return;}const b=Math.max(10,Math.round(innerHeight-u.getBoundingClientRect().top+6))+'px';if(showBtn.style.bottom!==b)showBtn.style.bottom=b;});
/* bar B (PLAN.md): an instruction tag (先喂 on the fish to feed first, or one fish's 快冒泡了 / 要闹脾气了) is one text; while it shows the ★3 line
   hides (Days 1-3), so with the coach line at most 2 show. A tank-wide pop (900 ms) holds the tag (gPairTag). Registered last, so it runs after every other hud hook */
hook('hud',r=>{const e=r&&r.mode==='grow'&&r.ext.growDays;if(!e||state!=='playing'||!r.cfg.order?.fish?.length)return;const ro=growRoles(r);if(!r.fish.some(f=>gPairTag(r,f,ro))&&!gOneCd(r,r.fish,ro))return;
 const s3=$('gStar3Hud');if(s3&&!s3.dataset.cd)s3.classList.add('aside');});
/* human pace (SPEC A3, v2 C1/C2): every write to #coach passes here. Only the last write of a task counts (hud() writes a base line and its
   hooks overwrite it in the same frame), committed in a microtask. Off play (cards, menus) it goes straight in. In play a shown line stays
   readS(text) before a line of the same rank replaces it; a number ticking in the same line updates at once; a blank line has nothing to read.
   Ranks: 3 the out-of-food offer (its 8 s start when it shows), 2 a rule line (a twist, e.twistMsg, or the place rule), 1 an urgent line (a fish about
   to sulk), 0 a hint. No line is cut short: each waits its turn (the fish's bubble and countdown tag warn at once). A rule line also stays until the player has tapped or pressed a key since it showed; while a rule line waits, its twist is
   kept alive so it is not lost. */
{const el=$('coach'),d=Object.getOwnPropertyDescriptor(Node.prototype,'textContent'),norm=t=>String(t).replace(/\d+/g,'#');let at=0,rank=0,want=null,queued=false,tm=0,act=0;
 const acted=ev=>{if(state==='playing'&&(ev.type==='keydown'?!overlay.contains(ev.target):ev.target?.closest?.('#tank,.food,#tradeBtn,#showBtn')))act=performance.now();};addEventListener('pointerdown',acted,true);addEventListener('keydown',acted,true);/* a tap or key in play, not on a card */
 let urg=false,wantU=null,ruleReq=null;const shownRules=new Set();gRuleShown=t=>shownRules.has(t);gCoachShift=d2=>{at+=d2;};
 const G2=()=>run&&run.mode==='grow'&&run.ext.growDays;
 const rankOf=v=>{const e=G2(),u=wantU??el.classList.contains('urgent');if(v&&e&&e.swapOffer&&u)return 3;if(v&&(e&&v===e.twistMsg&&run.t<e.twistUntil||v===gPlaceMsg&&run.placeNote>0))return 2;return v&&u?1:0;};
 const put=(v,rk)=>{d.set.call(el,v);at=performance.now();rank=rk;if(rk===2)shownRules.add(v);urg=wantU??el.classList.contains('urgent');el.classList.toggle('urgent',urg);if(v&&run&&v===gPlaceMsg){gPlaceShown=true;run.placeNote=Math.max(run.placeNote,readS(v));}{const e=G2();if(e&&e.outAt!=null&&(rk===3||v===L().gFoodOut))e.outAt=run.t;}/* the offer's 8 s (or Out of food.'s read time) start when it shows */const e=G2();if(rk===2&&e&&v===e.twistMsg){const s=readS(v);e.twistUntil=Math.max(e.twistUntil,run.t+s);run.intro=Math.max(run.intro||0,s);}};
 const commit=fromTimer=>{try{commit0(fromTimer);}finally{if(want===null)wantU=null;}};/* wantU: the waiting line's colour, kept while it waits */
 const commit0=fromTimer=>{queued=false;if(want===null){ruleReq=null;return;}if(ruleReq&&ruleReq!==want&&state==='playing'&&(rankOf(want)<2||shownRules.has(want)))want=ruleReq;/* a rule line not yet shown beats a hint a later hook wrote over it */ruleReq=null;const v=want,cur=d.get.call(el);
  if(state!=='playing'){want=null;if(!fromTimer)put(v,0);return;}/* a stale held line is not put under a card */
  if(v===cur){want=null;return;}
  const rk=rankOf(v);if(!cur){want=null;put(v,rk);wantU=null;return;}
  if(norm(v)===norm(cur)){want=null;d.set.call(el,v);rank=Math.max(rank,rk);return;}
  const now=performance.now(),left=at+readS(cur)*1000-now;
  if(left<=0&&(!v||!(rank===2&&act<at&&rk<2))){want=null;wantU=null;put(v,rk);return;}/* no line is cut short; a blank waits readS only */
  if(rk===2&&v&&v===gPlaceMsg)run.placeNote=Math.max(run.placeNote,.5);
  const e=G2();if(rk>=2&&e&&v===e.twistMsg){const s2=Math.max(0,left)/1000+readS(v);e.twistUntil=Math.max(e.twistUntil,run.t+s2);run.intro=Math.max(run.intro||0,s2);}/* a rule waiting behind another stays alive until it has shown */
  if(!tm)tm=setTimeout(()=>{tm=0;commit(true);},Math.max(left,250)+5);};
 if(PACE)Object.defineProperty(el,'textContent',{configurable:true,get(){return want!==null?want:d.get.call(el);},set(v){want=String(v??'');if(want&&state==='playing'&&rankOf(want)===2&&!shownRules.has(want))ruleReq=want;if(!queued){queued=true;queueMicrotask(()=>commit(false));}}});
 hook('newRun',()=>{want=null;wantU=null;ruleReq=null;shownRules.clear();clearTimeout(tm);tm=0;at=0;rank=0;});
 /* registered last of the hud hooks: the colour hud() gave the waiting line is kept for it, the shown line keeps its own */
 if(PACE)hook('hud',()=>{if(state!=='playing')return;if(want!==null){wantU=el.classList.contains('urgent');el.classList.toggle('urgent',urg);}});
 if(DEBUG)window.__PA_FEAT__=Object.assign(window.__PA_FEAT__||{},{pace:{readS,pace:PACE,coach:()=>({shown:d.get.call(el),want,rank,at,act}),calls:()=>({q:gCallQ.map(o=>o.text),end:gCallEnd,quiet:gQuietUntil})}});}
size();setLang(lang,true);choose(0);show(homeFor('grow'));hud();previous=performance.now();requestAnimationFrame(animate);
})();
