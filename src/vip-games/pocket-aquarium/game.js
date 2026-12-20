/* Pocket Aquarium (VIP): a twelve-day reef-keeping journey, Open Tank and Daily Tide. */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const tank=$('tank'),canvas=$('sea'),ctx=canvas.getContext('2d');
const q=new URLSearchParams(location.search);
const DEBUG=q.get('pa_debug')==='1',SPEED=DEBUG?Math.min(8,Math.max(1,Number(q.get('pa_speed'))||1)):1;
const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
const SAVE='mw:pocket-aquarium:journey-v1',BEST='mw:pocket-aquarium:best-v2';

// ---------- data ----------
const FOODS=[{id:'shrimp',color:'#ff9a52',dark:'#c4612a'},{id:'algae',color:'#5fcf86',dark:'#2f8f58'},{id:'plankton',color:'#b991ff',dark:'#7b56c9'}];
const ANY=-1;
const SPECIES={
 clown:{food:0,speed:46,size:27,content:[3.5,6.5],peck:6,starve:5,sense:130,pts:10},
 tang:{food:1,speed:32,size:30,content:[5,8.5],peck:6.5,starve:5.5,sense:130,pts:10},
 guppy:{food:2,speed:68,size:21,content:[2.6,4.6],peck:4.5,starve:3.8,sense:140,pts:12},
 puffer:{food:ANY,speed:28,size:29,content:[4.5,7],peck:6,starve:5,sense:120,pts:15},
 seahorse:{food:2,speed:11,size:27,content:[5,8],peck:7,starve:6,sense:72,pts:16},
 grouper:{food:null,speed:26,size:42,snatch:58},
 angel:{food:'two',speed:38,size:30,content:[6,9],peck:7,starve:6,sense:130,pts:10},
 lantern:{food:0,speed:36,size:22,content:[4,6.5],peck:6,starve:5,sense:130,pts:12}
};
const PLACES=['tide','kelp','reef','deep'];
const DAYS=[
 {calm:1.3,place:0,fish:['clown','clown','tang','tang'],goal:10,time:60,third:'nosulk'},
 {calm:1.75,place:0,fish:['clown','tang','guppy','clown','guppy'],goal:12,time:60,third:'quick6'},
 {calm:1.85,place:0,fish:['clown','clown','tang','guppy','guppy','tang'],goal:14,time:60,third:'combo5'},
 {calm:1.4,place:1,fish:['clown','tang','guppy','puffer','tang'],goal:14,time:60,current:28,third:'puffless'},
 {calm:1.55,place:1,fish:['clown','tang','guppy','seahorse','puffer','seahorse'],goal:16,time:65,current:34,snail:true,third:'nosulk'},
 {calm:1.9,place:1,fish:['clown','guppy','guppy','tang','seahorse','puffer','clown'],goal:18,time:65,current:46,snail:true,third:'combo5'},
 {calm:1.35,place:2,fish:['clown','tang','guppy','grouper','clown','tang'],goal:15,time:60,vents:2,snail:true,third:'nosnatch'},
 {calm:1.45,place:2,fish:['angel','clown','tang','guppy','grouper','guppy'],goal:17,time:65,vents:2,snail:true,third:'quick8'},
 {calm:1.45,place:2,fish:['angel','clown','tang','guppy','puffer','grouper','seahorse'],goal:20,time:70,vents:2,snail:true,third:'combo5'},
 {calm:1.3,place:3,fish:['lantern','clown','tang','guppy','lantern'],goal:15,time:60,dark:true,snail:true,third:'nosulk'},
 {calm:1.55,place:3,fish:['lantern','tang','guppy','angel','puffer','lantern'],goal:18,time:65,dark:true,current:26,snail:true,third:'water90'},
 {calm:1.9,place:3,fish:['lantern','clown','tang','guppy','puffer','seahorse','angel','grouper','lantern'],goal:24,time:75,dark:true,vents:2,current:22,snail:true,third:'combo5',festival:true}
];
const NEW_IN={};DAYS.forEach((d,i)=>d.fish.forEach(s=>{if(NEW_IN[s]===undefined)NEW_IN[s]=i;}));
const OPEN_ORDER=['clown','tang','guppy','puffer','clown','seahorse','grouper','guppy','angel','tang','lantern','puffer'];

const T={
en:{title:'Pocket Aquarium',home:'MORROW WISH',goal:'GOAL',score:'SCORE',time:'TIME',hearts:'HEARTS',water:'WATER',best:'Best {n}',food:'Food {n}/{m}',restart:'Restart',pause:'Pause',
 shrimp:'Shrimp',algae:'Algae',plankton:'Plankton',
 places:['Tide Pool','Kelp Garden','Coral Reef','Moonlit Deep'],
 placeRule:['Still, clear water. Learn what every badge means.','A current sways your food sideways. Watch the drifting motes.','Bubble vents puff food back up. Drop beside them, not into them.','Dark water. Fish show only near light; their badges always glow.'],
 menuKicker:'A KEEPER’S JOURNEY · 12 DAYS',menuTitle:'Pocket Aquarium',menuLead:'Fish ask for food with a badge. Pick that food, tap just ahead of the fish, and keep the sand clean.',
 next:'Next: Day {d} · {p}',goalLine:'{g} feeds in {t}s',startDay:'PLAY DAY {d}',replayAll:'PLAY DAY {d} AGAIN',
 open:'Open Tank',daily:'Daily Tide',logbook:'Logbook',locked:'Clear Day 3 to unlock',openLead:'Endless: a new fish joins every 25 seconds and the tank drifts through all four places. How long can you keep them all happy?',dailyLead:'One tide a day, the same for everyone today.',
 day:'Day {d}',starsTotal:'{n} / 36 stars',
 third:{nosulk:'No fish sulks',quick6:'6 Quick feeds',quick8:'8 Quick feeds',combo5:'Reach combo ×5',puffless:'The pufferfish never puffs',nosnatch:'The grouper never steals',water90:'Water 90% or more at the bell'},
 star1:'Feed the fish {g} times',star2:'Water 70% or more at the bell',
 clearTitle:'Day clear!',failWater:'The water turned murky',failHearts:'Too many fish sulked',failTime:'Not enough feeds by the bell',failHint:'Waste less food and feed the fish whose badge is turning red first.',
 openEnd:'Open Tank closes',dailyEnd:'Tide’s out',
 resScore:'SCORE',scoreWord:'Score',resFed:'FED',resCombo:'BEST COMBO',
 btnNext:'NEXT DAY',btnRetry:'TRY AGAIN',btnMap:'Journey map',btnBack:'Back',btnResume:'RESUME',btnRestartYes:'Restart the day',btnNo:'Keep playing',
 confirm:'Restart this day? Progress in this run is lost.',paused:'PAUSED',pausedLead:'The fish wait for you.',
 newBest:'New best!',festivalTitle:'The Moon Festival',festivalText:'Lanterns over the reef, every fish you met swimming together. Your pocket aquarium is complete — Open Tank and Daily Tide are always waiting.',
 coachFirst:'A fish showing {f} is hungry. Pick {f} below, then tap just in front of it.',coachSecond:'Feeding while the badge is fresh is Quick. Food that reaches the sand turns to sludge.',coachRed:'Red ring = about to sulk. Feed it first!',
 newFish:'New: {n}',
 quick:'Quick!',miss:'Sludge',sulk:'Sulking',snatched:'Snatched!',puffed:'Puffed!',course:'Second course!',
 codexTitle:'Logbook',codexUnknown:'Not met yet',bestOpen:'Open Tank best: {n}',bestDaily:'Today’s tide best: {n}',
 fish:{clown:['Clownfish','Steady swimmer. Wants shrimp.'],tang:['Moss tang','Slow grazer with long full spells. Wants algae.'],guppy:['Guppy','Fast and always hungry soon. Wants plankton.'],puffer:['Pufferfish','Eats anything — but food dropped near it while it isn’t asking makes it puff and scatter pellets.'],seahorse:['Seahorse','Clings to the kelp and only notices food dropped very close.'],grouper:['Grouper','Never asks. Steals any pellet that drifts near its mouth.'],angel:['Angelfish','Orders two courses. Serve them in order for a big bonus.'],lantern:['Lanternfish','Its glow lights the dark water. Wants shrimp.']},
 any:'any food',two:'two courses',
 seconds:'{n}s',dayShort:'D{d}',credit:'Music: Connecting Rainbows · FreePD (CC0)'},
zh:{title:'口袋水族馆',home:'MORROW WISH',goal:'目标',score:'得分',time:'时间',hearts:'心情',water:'水质',best:'最高 {n}',food:'鱼食 {n}/{m}',restart:'重开本天',pause:'暂停',
 shrimp:'虾粒',algae:'海藻',plankton:'浮游生物',
 places:['潮池','海藻林','珊瑚礁','月光深海'],
 placeRule:['水很平静，先认清每种气泡的意思。','有水流把鱼食往旁边带，留意漂动的小光点。','气泡口会把鱼食吹回上面，投在旁边，别投进去。','水很暗，鱼只在有光的地方看得见，头顶的气泡一直亮着。'],
 menuKicker:'饲养员的十二天',menuTitle:'口袋水族馆',menuLead:'鱼饿了，头顶会冒出想吃的东西。选对鱼食，点在鱼的前方，别让食物落在沙子上。',
 next:'下一站：第 {d} 天 · {p}',goalLine:'{t} 秒内喂食 {g} 次',startDay:'开始第 {d} 天',replayAll:'再玩第 {d} 天',
 open:'自由鱼缸',daily:'每日潮汐',logbook:'图鉴',locked:'通过第 3 天后解锁',openLead:'没有终点，每 25 秒来一条新鱼，鱼缸还会轮流来到四个地方。你能让大家开心多久？',dailyLead:'每天一片潮水，今天所有人玩的都一样。',
 day:'第 {d} 天',starsTotal:'{n} / 36 颗星',
 third:{nosulk:'没有鱼闹脾气',quick6:'及时投喂 6 次',quick8:'及时投喂 8 次',combo5:'连击达到 ×5',puffless:'河豚一次都没鼓起来',nosnatch:'石斑鱼一粒都没抢到',water90:'收工时水质不低于 90%'},
 star1:'喂食 {g} 次',star2:'收工时水质不低于 70%',
 clearTitle:'今天顺利收工！',failWater:'水变浑了',failHearts:'太多鱼闹脾气了',failTime:'收工时喂食次数不够',failHint:'少浪费鱼食，头顶气泡变红的鱼先喂。',
 openEnd:'自由鱼缸打烊了',dailyEnd:'潮水退了',
 resScore:'得分',scoreWord:'得分',resFed:'喂食',resCombo:'最高连击',
 btnNext:'下一天',btnRetry:'再试一次',btnMap:'旅程地图',btnBack:'返回',btnResume:'继续',btnRestartYes:'重开这一天',btnNo:'继续玩',
 confirm:'要重开这一天吗？这一局的进度会清空。',paused:'已暂停',pausedLead:'鱼儿在等你回来。',
 newBest:'新纪录！',festivalTitle:'月光庆典',festivalText:'灯笼鱼照亮了珊瑚礁，一路认识的鱼都游到了一起。你的口袋水族馆已经圆满了。自由鱼缸和每日潮汐随时等你回来。',
 coachFirst:'头顶冒出{f}的鱼饿了。先在下面选{f}，再点在它前方一点。',coachSecond:'气泡刚冒出来就喂到，算“及时”。落到沙子上的鱼食会变成污泥。',coachRed:'圈变红，说明它快要闹脾气了，先喂它！',
 newFish:'新朋友：{n}',
 quick:'及时！',miss:'污泥',sulk:'闹脾气',snatched:'被抢了！',puffed:'鼓起来了！',course:'第二道菜！',
 codexTitle:'图鉴',codexUnknown:'还没遇见',bestOpen:'自由鱼缸最高：{n}',bestDaily:'今日潮汐最高：{n}',
 fish:{clown:['小丑鱼','游得稳稳当当，爱吃虾粒。'],tang:['青苔倒吊','慢悠悠地啃，吃饱能撑很久，爱吃海藻。'],guppy:['孔雀鱼','游得飞快，饿得也快，爱吃浮游生物。'],puffer:['河豚','什么都吃。可它没要的时候你把鱼食投在旁边，它会鼓成球，把鱼食撞散。'],seahorse:['海马','缠在海藻上不太动，鱼食要投得很近它才发现。'],grouper:['石斑鱼','从来不讨吃的，但游过它嘴边的鱼食都会被抢走。'],angel:['神仙鱼','一次点两道菜，按顺序上齐有大奖励。'],lantern:['灯笼鱼','身上的光能照亮暗处的水，爱吃虾粒。']},
 any:'什么都行',two:'两道菜',
 seconds:'{n} 秒',dayShort:'{d}',credit:'音乐：《Connecting Rainbows》· FreePD（CC0）'}};

// ---------- save ----------
function loadSave(){
 const empty={v:1,days:{},open:0,daily:{date:'',best:0},met:[]};
 try{const s=JSON.parse(localStorage.getItem(SAVE)||'null');if(!s||s.v!==1||!s.days||typeof s.days!=='object'||Array.isArray(s.days))return empty;
  s.met=Array.isArray(s.met)?[...new Set(s.met.filter(x=>typeof x==='string'&&Object.hasOwn(SPECIES,x)))]:[];s.open=Number(s.open)||0;s.daily=s.daily&&typeof s.daily==='object'?{date:String(s.daily.date||''),best:Number(s.daily.best)||0}:{date:'',best:0};return s;}catch(e){return empty;}
}
let save=loadSave(),best=0;
try{best=Number(localStorage.getItem(BEST))||0;}catch(e){}
function persist(){try{localStorage.setItem(SAVE,JSON.stringify(save));localStorage.setItem(BEST,String(best));}catch(e){}}
const dayStars=i=>Math.max(0,Math.min(3,Math.floor(Number(save.days[i+1]?.stars)||0)));
const totalStars=()=>DAYS.reduce((n,_,i)=>n+dayStars(i),0);
const unlockedDay=()=>{let i=0;while(i<DAYS.length-1&&dayStars(i)>0)i++;return i;};
const extrasUnlocked=()=>dayStars(2)>0;

// ---------- language ----------
let lang='zh';
try{lang=q.get('lang')||localStorage.getItem('morrowwish.language')||localStorage.getItem('mw:lang')||'zh';}catch(e){}
if(lang!=='en')lang='zh';
const L=()=>T[lang];
const tr=(s,o={})=>String(s).replace(/\{(\w+)\}/g,(_,k)=>String(o[k]??''));
function setLang(next,silent){
 lang=next==='en'?'en':'zh';document.documentElement.lang=lang==='zh'?'zh-CN':'en';
 document.title=L().title+' | Morrow Wish';
 try{localStorage.setItem('morrowwish.language',lang);localStorage.setItem('mw:lang',lang);const u=new URL(location.href);u.searchParams.set('lang',lang);history.replaceState(history.state,'',u.pathname+u.search+u.hash);}catch(e){}
 staticText();hud();if(screen)screen.render();
 if(!silent)window.dispatchEvent(new CustomEvent('morrowwish-language-change',{detail:{lang}}));
}
window.MorrowwishI18n={get:()=>lang,set:l=>setLang(l)};

// ---------- audio ----------
const sfx=(k,p)=>{try{window.MorrowwishAudio?.effect?.(k,p);}catch(e){}};
function metric(n,d={}){try{window.arcadeMetric?.(n,d);}catch(e){}}

// ---------- rng ----------
function rng(seed){let a=seed>>>0;return()=>{a=a+0x6D2B79F5>>>0;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296;};}
let R=rng(1);
const rr=(a,b)=>a+R()*(b-a),vr=(a,b)=>a+Math.random()*(b-a),cap=(v,a,b)=>Math.min(b,Math.max(a,v));
const today=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');};
const hashStr=s=>{let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;};

// ---------- run state ----------
let W=800,H=440,scale=1,state='menu',run=null,choice=0,elapsed=0,previous=0,coachTimer=0,reticle={x:400,y:200,show:false};
const motes=[],ambient=[];
function size(){
 const r=tank.getBoundingClientRect(),oW=W,oH=H;W=Math.max(240,r.width);H=Math.max(220,r.height);
 const dpr=Math.min(2,window.devicePixelRatio||1);canvas.width=Math.round(W*dpr);canvas.height=Math.round(H*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);
 scale=cap(Math.min(W,H*1.3)/560,.68,1.08);
 if(run&&oW>0&&oH>0){for(const f of run.fish){f.x=cap(f.x*W/oW,30,W-30);f.y=cap(f.y*H/oH,top(),bottom());if(f.anchor)f.anchor*=W/oW;}
  for(const p of run.pellets){p.x*=W/oW;p.y*=H/oH;}for(const s of run.sludge)s.x*=W/oW;if(run.snail)run.snail.x*=W/oW;run.vents=ventXs(run.cfg.open?(run.place===2?2:0):(run.cfg.vents||0));}
 reticle.x=cap(reticle.x,10,W-10);reticle.y=cap(reticle.y,10,H-30);
}
const sandY=()=>H-24,top=()=>34,bottom=()=>H-46;
const ventXs=n=>n?Array.from({length:n},(_,i)=>W*(i+1)/(n+1)+(i?28:-28)):[];
function makeFish(kind,i,enter){
 const sp=SPECIES[kind],left=R()<.5;
 const f={kind,sp,id:i,x:enter?(left?-30:W+30):rr(50,W-50),y:rr(top()+30,bottom()-10),vx:(left?1:-1)*sp.speed*rr(.7,1.1),vy:rr(-8,8),
  content:enter?rr(1.5,3):1.2+i*2*run.calm+rr(0,.8),hunger:-1,want:sp.food,course:0,sulk:0,puff:0,eatFlash:0,blink:rr(0,6),lastWarn:false,anchor:0,face:left?1:-1};
 if(kind==='seahorse'){f.anchor=rr(W*.12,W*.88);f.x=enter?f.anchor:f.anchor;f.y=rr(H*.45,bottom()-6);}
 if(kind==='angel')f.want=[Math.floor(R()*3),0];
 return f;
}
function newRun(mode,index){
 let cfg,seed;
 if(mode==='day'){cfg=DAYS[index];seed=1000+index*97;}
 else if(mode==='open'){cfg={calm:1.6,place:0,fish:['clown','tang','guppy'],goal:0,time:Infinity,open:true,snail:true};seed=Date.now()&0xffffff;}
 else{const d=today(),h=hashStr(d),rg=rng(h),place=Math.floor(rg()*4),pool=['clown','tang','guppy','puffer','seahorse','grouper','angel','lantern'];
  const fish=['clown','tang','guppy'];while(fish.length<6){const k=pool[Math.floor(rg()*pool.length)];if(k==='grouper'&&fish.includes('grouper'))continue;fish.push(k);}
  if(place===3&&!fish.includes('lantern'))fish[5]='lantern';
  cfg={calm:1.6,place,fish,goal:16,time:60,current:place===1?36:0,vents:place===2?2:0,dark:place===3,snail:true,third:'combo5',daily:d};seed=h;}
 R=rng(seed);
 run={mode,index,cfg,calm:cfg.calm||1.5,fish:[],pellets:[],sludge:[],sparks:[],lights:[],score:0,fed:0,quick:0,combo:0,streak:0,maxCombo:1,hearts:3,water:100,
  stock:20,stockClock:2.5,time:cfg.time,t:0,sulks:0,snatches:0,puffs:0,ended:false,reason:'',vents:ventXs(cfg.vents||0),place:cfg.place,
  nextJoin:25,joined:3,coachStep:mode==='day'&&index===0&&!dayStars(0)?1:0,firstFeedSeen:false,newBest:false};
 run.fish=cfg.fish.map((k,i)=>makeFish(k,i,false));
 if(cfg.snail)run.snail={x:W*.2,dir:1};
 for(const k of cfg.fish)if(!save.met.includes(k))save.met.push(k);
 return run;
}

// ---------- simulation ----------
function wantsFood(f,type){if(f.sulk>0||f.hunger<0||f.kind==='grouper')return false;
 if(f.kind==='puffer')return f.puff<=0;if(f.kind==='angel')return f.want[f.course]===type;return f.want===type;}
function sense(f){return f.sp.sense*Math.max(f.kind==='seahorse'?.85:.95,Math.min(1,scale));}
function addPop(x,y,text,cls=''){const e=document.createElement('span');e.className='pop '+cls;e.style.left=x+'px';e.style.top=y+'px';e.textContent=text;tank.appendChild(e);setTimeout(()=>e.remove(),900);}
function spark(x,y,color,n=9){if(reduceMotion)n=3;for(let i=0;i<n;i++)run.sparks.push({x,y,vx:vr(-60,60),vy:vr(-70,30),life:vr(.3,.7),r:vr(2,4.5),color});}
function mult(){return Math.min(5,1+Math.floor(run.streak/3));}
function breakCombo(){run.streak=0;run.combo=0;}
function drop(x,y){
 if(state!=='playing'||!run||run.ended)return;
 if(run.stock<=0){addPop(x,y,'0',' bad');sfx('aq_empty');return;}
 run.stock--;run.pellets.push({x,y:Math.max(y,12),vx:0,vy:20,type:choice,r:5.2*Math.max(.85,scale),age:0});
 run.lights.push({x,y,life:1.2});
 sfx('aq_drop',choice);metric('feed_drop',{food:choice});
}
function feed(f,p){
 const r=run,wasQuick=f.hunger>=0&&f.hunger<2&&f.kind!=='angel';
 r.fed++;r.streak++;r.combo=mult();r.maxCombo=Math.max(r.maxCombo,r.combo);
 let pts=f.sp.pts*r.combo+(wasQuick?5:0),label='+'+pts;
 if(wasQuick){r.quick++;label=L().quick+' +'+pts;}
 if(f.kind==='angel'){
  if(f.course===0){f.course=1;f.hunger=0;f.secondClock=6;f.eatFlash=.3;r.score+=pts;addPop(f.x,f.y-f.sp.size*scale-14,label);spark(f.x,f.y,FOODS[p.type].color);sfx('aq_gulp',r.combo);metric('feed_success',{score:r.score,points:pts,combo:r.combo});return;}
  pts+=40;label=L().course+' +'+pts;sfx('aq_course');
 }
 r.score+=pts;f.hunger=-1;f.course=0;f.content=rr(...f.sp.content)*run.calm;f.eatFlash=.3;f.lastWarn=false;
 if(f.kind==='angel')f.want=[Math.floor(R()*3),Math.floor(R()*3)];
 if(f.kind==='puffer')f.lastFed=r.t;
 addPop(f.x,f.y-f.sp.size*scale-14,label,f.kind==='angel'||wasQuick?'big':'');
 spark(f.x,f.y,FOODS[p.type].color);
 if(wasQuick)sfx('aq_quick');sfx('aq_gulp',r.combo);
 if(r.coachStep===1){r.coachStep=2;coachTimer=6;}
 metric('feed_success',{score:r.score,points:pts,combo:r.combo});
}
function waste(p){
 const r=run;r.sludge.push({x:cap(p.x,10,W-10),age:0,r:rr(7,11)});breakCombo();addPop(p.x,sandY()-18,L().miss,'bad');sfx('aq_sludge');
}
function update(dt){
 const r=run,cfg=r.cfg;r.t+=dt;elapsed+=dt;
 if(isFinite(r.time))r.time=Math.max(0,r.time-dt);
 r.stockClock-=dt;if(r.stockClock<=0){r.stockClock+=2.5;r.stock=Math.min(24,r.stock+1);}
 const murky=r.water<30?1.35:1,openRamp=cfg.open?1+r.t/240:1;
 if(cfg.open){
  const place=Math.floor(r.t/50)%4;if(place!==r.place){r.place=place;r.vents=ventXs(place===2?2:0);}
  if(r.t>=r.nextJoin){
   // A full tank swaps a fed, resting fish for the newcomer so the tank keeps changing.
   const leave=r.fish.length<10?-1:r.fish.findIndex(f=>f.hunger<0&&f.sulk<=0);
   if(r.fish.length<10||leave>=0){if(leave>=0)r.fish.splice(leave,1);const k=OPEN_ORDER[r.joined%OPEN_ORDER.length];r.joined++;r.nextJoin+=25;r.fish.push(makeFish(k,r.joined,true));if(!save.met.includes(k))save.met.push(k);addPop(W/2,top()+16,tr(L().newFish,{n:L().fish[k][0]}),'big');sfx('aq_join');}
   else r.nextJoin+=3;
  }
 }
 const current=(cfg.open?[0,32,0,18][r.place]:cfg.current||0),dark=cfg.open?r.place===3:cfg.dark,ventOn=(r.t%5)<3;
 r.dark=dark;r.current=current;r.ventOn=ventOn;
 // fish
 for(const f of r.fish){
  f.blink+=dt*6;f.eatFlash=Math.max(0,f.eatFlash-dt);f.puff=Math.max(0,f.puff-dt);
  if(f.sulk>0){f.sulk-=dt;if(f.sulk<=0){f.content=rr(2,4);f.hunger=-1;}}
  else if(f.kind!=='grouper'){
   if(f.hunger<0){f.content-=dt;if(f.content<=0){f.hunger=0;f.lastWarn=false;if(f.kind==='angel'){f.course=0;}sfx('aq_hungry');}}
   else{
    f.hunger+=dt*murky*openRamp;
    if(f.kind==='angel'&&f.course===1){f.secondClock-=dt;if(f.secondClock<=0){f.course=0;f.hunger=-1;f.content=rr(...f.sp.content)*run.calm;f.want=[Math.floor(R()*3),Math.floor(R()*3)];}}
    else{
     if(!f.lastWarn&&f.hunger>=f.sp.peck){f.lastWarn=true;sfx('aq_warn');}
     if(f.hunger>=f.sp.peck+f.sp.starve){f.sulk=8;f.hunger=-1;r.hearts=Math.max(0,r.hearts-1);r.sulks++;breakCombo();addPop(f.x,f.y-20,L().sulk,'bad');sfx('aq_sulk');}
    }
   }
  }
  // steering
  let target=null,near=Infinity;
  if(f.kind==='grouper'){for(const p of r.pellets){const d=Math.hypot(p.x-f.x,p.y-f.y);if(d<f.sp.snatch*scale*1.6&&d<near){near=d;target=p;}}}
  else if(f.kind==='puffer'&&f.hunger<0&&f.sulk<=0&&f.puff<=0){for(const p of r.pellets){const d=Math.hypot(p.x-f.x,p.y-f.y);if(d<46*scale&&d<near){near=d;target=p;}}}
  else for(const p of r.pellets){if(!wantsFood(f,p.type))continue;const d=Math.hypot(p.x-f.x,p.y-f.y);if(d<sense(f)&&d<near){near=d;target=p;}}
  const sp=f.sp.speed*(r.water<30?.8:1)*(f.sulk>0?.6:1)*Math.max(.8,scale);
  if(target){const dx=target.x-f.x,dy=target.y-f.y,d=Math.hypot(dx,dy)||1,boost=f.kind==='seahorse'?3.2:f.kind==='grouper'?1.9:2.6;
   f.vx+=(dx/d*sp*boost-f.vx)*Math.min(1,dt*3);f.vy+=(dy/d*sp*boost-f.vy)*Math.min(1,dt*3);}
  else if(f.kind==='seahorse'){f.vx+=((f.anchor-f.x)*.8-f.vx)*Math.min(1,dt*1.5);f.vy=Math.sin(r.t*1.3+f.id)*6;}
  else if(f.sulk>0){const edge=f.x<W/2?20:W-20;f.vx+=((edge-f.x)*.6-f.vx)*Math.min(1,dt*1.5);f.vy+=((bottom()-f.y)*.4-f.vy)*Math.min(1,dt);}
  else{f.vx=cap(f.vx+Math.sin(r.t*.5+f.id*1.7)*dt*10,-sp,sp);if(Math.abs(f.vx)<sp*.35)f.vx=(f.vx<0?-1:1)*sp*.35;f.vy=cap(f.vy+Math.cos(r.t*.6+f.id)*dt*9,-sp*.4,sp*.4);}
  f.x+=f.vx*dt;f.y+=f.vy*dt;
  if(f.x<26){f.x=26;f.vx=Math.abs(f.vx);}if(f.x>W-26){f.x=W-26;f.vx=-Math.abs(f.vx);}
  if(f.y<top()){f.y=top();f.vy=Math.abs(f.vy);}if(f.y>bottom()){f.y=bottom();f.vy=-Math.abs(f.vy);}
  if(Math.abs(f.vx)>4)f.face=f.vx<0?-1:1;
  if(target&&Math.hypot(f.x-target.x,f.y-target.y)<f.sp.size*scale*.75+6){
   r.pellets.splice(r.pellets.indexOf(target),1);
   if(f.kind==='grouper'){r.snatches++;breakCombo();addPop(f.x,f.y-30,L().snatched,'bad');sfx('aq_snatch');f.eatFlash=.3;}
   else if(f.kind==='puffer'&&f.hunger<0){f.puff=4;r.puffs++;breakCombo();addPop(f.x,f.y-34,L().puffed,'bad');sfx('aq_puff');}
   else feed(f,target);
  }
  if(f.puff>0)for(const p of r.pellets){const dx=p.x-f.x,dy=p.y-f.y,d=Math.hypot(dx,dy)||1;if(d<72*scale){p.vx+=dx/d*180*dt;p.vy+=dy/d*120*dt;}}
 }
 // pellets
 for(let i=r.pellets.length-1;i>=0;i--){const p=r.pellets[i];p.age+=dt;
  let tvy=52*Math.max(.85,scale);
  if(r.vents.length&&ventOn)for(const vx of r.vents)if(Math.abs(p.x-vx)<24*scale&&p.y>H*.3)tvy=-34;
  p.vy+=(tvy-p.vy)*Math.min(1,dt*2.4);p.vx+=((current?current*Math.sin(r.t*.35+p.y*.004):0)-p.vx)*Math.min(1,dt*1.6);
  p.x+=p.vx*dt;p.y+=p.vy*dt;
  if(p.x<6||p.x>W-6){p.x=cap(p.x,6,W-6);p.vx*=-.4;}
  if(p.y<8){p.y=8;p.vy=Math.abs(p.vy);}
  if(p.y>=sandY()-3){r.pellets.splice(i,1);waste(p);}
 }
 // sludge, snail, water
 for(let i=r.sludge.length-1;i>=0;i--){r.sludge[i].age+=dt;if(r.sludge[i].age>25)r.sludge.splice(i,1);}
 if(r.snail&&r.sludge.length){const s=r.snail;let t=null,d=Infinity;for(const g of r.sludge){const k=Math.abs(g.x-s.x);if(k<d){d=k;t=g;}}
  s.dir=t.x<s.x?-1:1;s.x+=s.dir*Math.min(d,26*Math.max(.8,scale)*dt);if(d<6){r.sludge.splice(r.sludge.indexOf(t),1);sfx('aq_munch');}}
 const target=Math.max(0,100-7*r.sludge.length);r.water+=target<r.water?Math.max(target-r.water,-4*dt):Math.min(target-r.water,2*dt);
 for(let i=r.sparks.length-1;i>=0;i--){const p=r.sparks[i];p.x+=p.vx*dt;p.y+=p.vy*dt;p.life-=dt;if(p.life<=0)r.sparks.splice(i,1);}
 for(let i=r.lights.length-1;i>=0;i--){r.lights[i].life-=dt;if(r.lights[i].life<=0)r.lights.splice(i,1);}
 if(coachTimer>0){coachTimer-=dt;if(coachTimer<=0&&r.coachStep===2)r.coachStep=0;}
 if(r.hearts<=0)return end('hearts');if(r.water<=.5)return end('water');if(r.time<=0)return end('time');
}

// ---------- drawing ----------
function foodIcon(c,type,x,y,s,alpha=1){
 c.save();c.translate(x,y);c.globalAlpha*=alpha;const F=FOODS[type];c.fillStyle=F.color;c.strokeStyle=F.dark;c.lineWidth=Math.max(1,s*.12);
 if(type===0){c.beginPath();c.arc(0,0,s*.8,Math.PI*.15,Math.PI*1.75);c.arc(s*.1,-s*.05,s*.38,Math.PI*1.75,Math.PI*.15,true);c.closePath();c.fill();c.stroke();
  c.strokeStyle='#fff8';c.lineWidth=Math.max(1,s*.1);for(let a=0;a<3;a++){const t=Math.PI*(.45+a*.4);c.beginPath();c.moveTo(Math.cos(t)*s*.42,Math.sin(t)*s*.42);c.lineTo(Math.cos(t)*s*.76,Math.sin(t)*s*.76);c.stroke();}}
 else if(type===1){c.rotate(-.6);c.beginPath();c.moveTo(0,-s*.95);c.quadraticCurveTo(s*.75,0,0,s*.95);c.quadraticCurveTo(-s*.75,0,0,-s*.95);c.fill();c.stroke();c.strokeStyle='#fff9';c.beginPath();c.moveTo(0,-s*.7);c.lineTo(0,s*.75);c.stroke();}
 else{c.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,rad=i%2?s*.42:s*.95;c.lineTo(Math.cos(a)*rad,Math.sin(a)*rad);}c.closePath();c.fill();c.stroke();}
 c.restore();
}
function paintFish(c,f,x,y,s,opts={}){
 const k=f.kind,dir=f.face||1,grey=opts.grey,wob=Math.sin(f.blink)*.12;
 const col=(a,b)=>grey?b:a;
 c.save();c.translate(x,y);c.scale(dir,1);
 const eye=(ex,ey,er)=>{c.fillStyle='#fff';c.beginPath();c.arc(ex,ey,er,0,7);c.fill();c.fillStyle='#21393c';c.beginPath();c.arc(ex+er*.3,ey,er*.5,0,7);c.fill();};
 const tail=(len,h,color)=>{c.fillStyle=color;c.beginPath();c.moveTo(-s*.6,0);c.lineTo(-s*.6-len,-h*(1+wob));c.quadraticCurveTo(-s*.6-len*.7,0,-s*.6-len,h*(1-wob));c.closePath();c.fill();};
 if(k==='clown'){tail(s*.6,s*.5,col('#e0703f','#8c9893'));const g=c.createLinearGradient(0,-s*.5,0,s*.5);g.addColorStop(0,col('#ffc07a','#c9d0cc'));g.addColorStop(1,col('#ec7a3f','#97a39e'));
  c.fillStyle=g;c.beginPath();c.ellipse(0,0,s*.85,s*.5,0,0,7);c.fill();c.save();c.clip();c.fillStyle='#fffdf6';for(const bx of[-.38,.22]){c.beginPath();c.ellipse(s*bx,0,s*.11,s*.55,0,0,7);c.fill();}c.restore();
  c.strokeStyle='#5a3b2c';c.lineWidth=1.2;c.beginPath();c.ellipse(0,0,s*.85,s*.5,0,0,7);c.stroke();eye(s*.5,-s*.12,s*.13);}
 else if(k==='tang'){tail(s*.5,s*.42,col('#f2cf4c','#a3aba7'));const g=c.createLinearGradient(0,-s*.6,0,s*.6);g.addColorStop(0,col('#9ce0c3','#c9d0cc'));g.addColorStop(1,col('#2f8f86','#8f9b96'));
  c.fillStyle=g;c.beginPath();c.ellipse(0,0,s*.82,s*.6,0,0,7);c.fill();c.fillStyle=col('#2a7a73','#88938e');c.beginPath();c.moveTo(-s*.3,-s*.55);c.quadraticCurveTo(s*.1,-s*.95,s*.4,-s*.5);c.fill();eye(s*.48,-s*.14,s*.13);}
 else if(k==='guppy'){const g=c.createLinearGradient(-s*1.4,0,0,0);g.addColorStop(0,col('#e58cff','#b8bfbb'));g.addColorStop(1,col('#8f6cff','#9aa4a0'));c.fillStyle=g;c.beginPath();c.moveTo(-s*.4,0);c.quadraticCurveTo(-s*1.2,-s*.95*(1+wob),-s*1.55,-s*.1);c.quadraticCurveTo(-s*1.2,s*.95*(1-wob),-s*.4,0);c.fill();
  c.fillStyle=col('#d9d2ff','#c2c8c5');c.beginPath();c.ellipse(0,0,s*.7,s*.36,0,0,7);c.fill();eye(s*.38,-s*.08,s*.12);}
 else if(k==='puffer'){const pr=f.puff>0?1.45:1;tail(s*.35,s*.3,col('#d6a94a','#a3aba7'));c.fillStyle=col('#f6dd8a','#c9d0cc');c.beginPath();c.arc(0,0,s*.62*pr,0,7);c.fill();
  c.fillStyle=col('#b98b3b','#909a96');for(const[a,b]of[[-.2,-.3],[.1,-.38],[-.35,.05],[.05,.12],[-.1,.35]]){c.beginPath();c.arc(s*a*pr,s*b*pr,s*.06,0,7);c.fill();}
  if(f.puff>0){c.strokeStyle=col('#b98b3b','#909a96');c.lineWidth=2;for(let i=0;i<14;i++){const a=i*Math.PI/7;c.beginPath();c.moveTo(Math.cos(a)*s*.88,Math.sin(a)*s*.88);c.lineTo(Math.cos(a)*s*1.05,Math.sin(a)*s*1.05);c.stroke();}}
  eye(s*.34*pr,-s*.16*pr,s*.14);}
 else if(k==='seahorse'){c.scale(dir,1);c.fillStyle=col('#ffb36b','#b3bab6');c.strokeStyle=col('#c8763c','#8d9692');c.lineWidth=2;
  c.beginPath();c.moveTo(s*.1,-s*.85);c.quadraticCurveTo(s*.5,-s*.75,s*.42,-s*.45);c.lineTo(s*.75,-s*.52);c.lineTo(s*.74,-s*.38);c.lineTo(s*.38,-s*.3);c.quadraticCurveTo(s*.35,s*.2,s*.05,s*.45);c.quadraticCurveTo(-s*.15,s*.75,s*.1,s*.95);c.quadraticCurveTo(s*.32,s*1.05,s*.28,s*.82);
  c.quadraticCurveTo(-s*.35,s*.55,-s*.18,s*.05);c.quadraticCurveTo(-s*.3,-s*.6,s*.1,-s*.85);c.fill();c.stroke();eye(s*.22,-s*.6,s*.1);}
 else if(k==='grouper'){tail(s*.45,s*.4,col('#7d6a58','#8d9692'));const g=c.createLinearGradient(0,-s*.55,0,s*.55);g.addColorStop(0,col('#a8927a','#bcc3bf'));g.addColorStop(1,col('#6b5a4b','#8a948f'));
  c.fillStyle=g;c.beginPath();c.ellipse(0,0,s*.9,s*.52,0,0,7);c.fill();c.fillStyle=col('#5a4a3e','#7f8985');for(const[a,b]of[[-.4,-.15],[-.1,.2],[.2,-.2],[-.5,.22],[.1,-.05]]){c.beginPath();c.arc(s*a,s*b,s*.06,0,7);c.fill();}
  c.strokeStyle='#3b2f27';c.lineWidth=2;c.beginPath();c.moveTo(s*.62,s*.12);c.quadraticCurveTo(s*.78,s*.24,s*.9,s*.08);c.stroke();eye(s*.5,-s*.18,s*.1);}
 else if(k==='angel'){c.fillStyle=col('#f5e7a1','#c9d0cc');c.beginPath();c.moveTo(s*.7,0);c.quadraticCurveTo(s*.1,-s*1.25,-s*.45,-s*1.05);c.quadraticCurveTo(-s*.2,0,-s*.45,s*1.05);c.quadraticCurveTo(s*.1,s*1.25,s*.7,0);c.fill();
  c.fillStyle=col('#4d6fa8','#8f9995');for(const bx of[-.15,.18]){c.beginPath();c.ellipse(s*bx,0,s*.07,s*.62,0,0,7);c.fill();}tail(s*.3,s*.3,col('#4d6fa8','#8f9995'));eye(s*.38,-s*.1,s*.11);}
 else if(k==='lantern'){tail(s*.45,s*.38,col('#283e78','#8f9995'));c.fillStyle=col('#33508f','#a8b0ac');c.beginPath();c.ellipse(0,0,s*.8,s*.45,0,0,7);c.fill();c.fillStyle=col('#8fb1ff','#c2c8c5');for(let i=0;i<4;i++){c.beginPath();c.arc(-s*.4+i*s*.25,s*.25,s*.05,0,7);c.fill();}
  c.strokeStyle=col('#33508f','#a8b0ac');c.lineWidth=1.5;c.beginPath();c.moveTo(s*.3,-s*.4);c.quadraticCurveTo(s*.6,-s*1,s*1,-s*.75);c.stroke();c.fillStyle=grey?'#ccd':'#fff6b0';c.shadowColor='#fff3a0';c.shadowBlur=grey?0:14;c.beginPath();c.arc(s*1,-s*.75,s*.14,0,7);c.fill();c.shadowBlur=0;eye(s*.45,-s*.1,s*.11);}
 if(f.eatFlash>0){c.strokeStyle='#ffffffbb';c.lineWidth=3;c.beginPath();c.arc(s*.82,0,s*.25,0,7);c.stroke();}
 c.restore();
}
function badge(f,x,y,s){
 const r=run,h=f.hunger,sp=f.sp;if(f.sulk>0||h<0||f.kind==='grouper')return;
 const two=f.kind==='angel'&&f.course===0,w=two?44:30,bh=26,by=y-s*(f.kind==='seahorse'?1.1:.8)-22;
 let frac,colr;
 if(f.kind==='angel'&&f.course===1){frac=1-f.secondClock/6;colr='#f7c777';}
 else{frac=h/(sp.peck+sp.starve);colr=h<sp.peck?'#7fe0b0':'#ff7a64';}
 const pulse=h>=sp.peck&&!(f.kind==='angel'&&f.course===1)&&!reduceMotion?1+Math.sin(elapsed*12)*.07:1;
 ctx.save();ctx.translate(x,by);ctx.scale(pulse,pulse);
 ctx.fillStyle='#062f37e0';ctx.beginPath();ctx.roundRect(-w/2,-bh/2,w,bh,13);ctx.fill();
 ctx.strokeStyle='#ffffff30';ctx.lineWidth=3;ctx.beginPath();ctx.roundRect(-w/2,-bh/2,w,bh,13);ctx.stroke();
 // hunger ring as a perimeter sweep
 ctx.strokeStyle=colr;ctx.lineWidth=3;ctx.setLineDash([Math.max(.01,(1-frac))*(2*w+2*bh),999]);ctx.beginPath();ctx.roundRect(-w/2,-bh/2,w,bh,13);ctx.stroke();ctx.setLineDash([]);
 if(f.kind==='puffer'){for(let i=0;i<3;i++){ctx.fillStyle=FOODS[i].color;ctx.beginPath();ctx.arc(-8+i*8,0,3.6,0,7);ctx.fill();}}
 else if(two){foodIcon(ctx,f.want[0],-10,0,8);foodIcon(ctx,f.want[1],11,0,7,.75);}
 else{const t=f.kind==='angel'?f.want[f.course]:f.want;foodIcon(ctx,t,0,0,8.5);}
 ctx.restore();
}
const placeSky=[['#2aa3a0','#0f7179','#11535e'],['#3c9a7c','#196a60','#123f45'],['#2f8fc0','#17608f','#103b5c'],['#17345c','#0b1d3a','#060f22']];
function drawScene(){
 const r=run,place=r?r.place:0,t=elapsed,sky=placeSky[place];
 const g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,sky[0]);g.addColorStop(.6,sky[1]);g.addColorStop(1,sky[2]);ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
 if(place===3){const m=ctx.createRadialGradient(W*.78,16,4,W*.78,16,160);m.addColorStop(0,'#fff8d6aa');m.addColorStop(1,'#fff8d600');ctx.fillStyle=m;ctx.fillRect(0,0,W,H);}
 else for(let i=0;i<6;i++){const x=W*(i+.1)/5+(reduceMotion?0:Math.sin(t*.25+i)*15);ctx.fillStyle='#e4fff00b';ctx.beginPath();ctx.moveTo(x-18,0);ctx.lineTo(x+20,0);ctx.lineTo(x+90,H);ctx.lineTo(x-18,H);ctx.closePath();ctx.fill();}
 const sy=sandY();
 if(place===1||place===3){for(let i=0;i<7;i++){const bx=(i+.5)*W/7;ctx.strokeStyle=place===3?'#1d4a46':'#2f7d55';ctx.lineWidth=7;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(bx,sy);
  const sway=reduceMotion?0:Math.sin(t*.8+i)*14+(r?.current||0)*.25;ctx.bezierCurveTo(bx-14,sy-H*.25,bx+sway,sy-H*.45,bx+sway*1.3,sy-H*(.55+(i%3)*.08));ctx.stroke();}}
 if(r)for(const f of r.fish)if(f.kind==='seahorse'){ctx.strokeStyle='#3d8b5c';ctx.lineWidth=6;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(f.anchor,sy);ctx.quadraticCurveTo(f.anchor-12,sy-H*.3,f.anchor+(reduceMotion?0:Math.sin(t+f.id)*8),sy-H*.55);ctx.stroke();}
 if(place===2){const corals=[['#ff8f8f',.1],['#ffb86b',.3],['#c58cf0',.62],['#ff7aa8',.85]];for(const[cl,px]of corals){const bx=W*px;ctx.strokeStyle=cl;ctx.lineWidth=6;ctx.lineCap='round';for(let j=-1;j<=1;j++){ctx.beginPath();ctx.moveTo(bx,sy);ctx.quadraticCurveTo(bx+j*10,sy-30,bx+j*22,sy-50-Math.abs(j)*-8);ctx.stroke();}}
}
 ctx.fillStyle=place===3?'#3b4056':'#d1c08f';ctx.beginPath();ctx.moveTo(0,sy);for(let x=0;x<=W+12;x+=12)ctx.lineTo(x,sy+Math.sin(x*.03)*3);ctx.lineTo(W,H);ctx.lineTo(0,H);ctx.fill();
 for(let i=0;i<8;i++){ctx.fillStyle=place===3?'#505670':i%2?'#a3a998':'#b8b6a0';ctx.beginPath();ctx.ellipse((i+.5)*W/8,sy+11,7+i%3*2,4,0,0,7);ctx.fill();}
 if(!r)return;
 for(const vx of r.vents){ctx.fillStyle='#55626e';ctx.beginPath();ctx.moveTo(vx-22,sy+6);ctx.quadraticCurveTo(vx,sy-22,vx+22,sy+6);ctx.fill();ctx.fillStyle='#2c363f';ctx.beginPath();ctx.ellipse(vx,sy-9,6,3,0,0,7);ctx.fill();
  if(r.ventOn){ctx.fillStyle='#e7fbff2e';ctx.fillRect(vx-24*scale,H*.3,48*scale,sy-9-H*.3);
   for(let k=0;k<6;k++){const by=sy-9-((t*90+k*40)%(sy-9-H*.3));ctx.strokeStyle='#e7fbffbb';ctx.lineWidth=1.4;ctx.beginPath();ctx.arc(vx+Math.sin(by*.05+k)*8,by,3+k%3,0,7);ctx.stroke();}}
  else if(!reduceMotion){const by=sy-14-((t*30)%20);ctx.strokeStyle='#e7fbff66';ctx.lineWidth=1;ctx.beginPath();ctx.arc(vx,by,2.5,0,7);ctx.stroke();}}
 for(const s of r.sludge){ctx.fillStyle='rgba(98,78,52,'+(.85-s.age/25*.5)+')';ctx.beginPath();ctx.ellipse(s.x,sy+1,s.r,s.r*.45,0,0,7);ctx.fill();}
 if(r.snail){const s=r.snail;ctx.save();ctx.translate(s.x,sy-4);ctx.scale(s.dir,1);ctx.fillStyle='#e9d6b0';ctx.beginPath();ctx.ellipse(4,3,13,4,0,0,7);ctx.fill();ctx.fillStyle='#c98f5a';ctx.beginPath();ctx.arc(0,-3,8,0,7);ctx.fill();ctx.strokeStyle='#8f5d34';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(0,-3,4,0,5);ctx.stroke();ctx.strokeStyle='#e9d6b0';ctx.beginPath();ctx.moveTo(14,1);ctx.lineTo(18,-6);ctx.stroke();ctx.restore();}
 if(r.current){for(const m of motes){ctx.fillStyle='#ffffff40';ctx.beginPath();ctx.arc(m.x,m.y,1.6,0,7);ctx.fill();}}
}
function draw(){
 drawScene();
 const r=run;if(!r){drawIdleFish();return;}
 for(const p of r.pellets){ctx.save();ctx.shadowColor=FOODS[p.type].color;ctx.shadowBlur=8;foodIcon(ctx,p.type,p.x,p.y,p.r*1.15);ctx.restore();}
 for(const f of r.fish){const s=f.sp.size*scale*(f.kind==='puffer'&&f.puff>0?1:1);paintFish(ctx,f,f.x,f.y,s,{grey:f.sulk>0});}
 for(const p of r.sparks){ctx.globalAlpha=Math.min(1,p.life*2);ctx.fillStyle=p.color;ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,7);ctx.fill();}ctx.globalAlpha=1;
 if(r.dark)drawDark();
 if(r.water<60){ctx.fillStyle='rgba(110,92,60,'+((60-r.water)/60*.32)+')';ctx.fillRect(0,0,W,H);}
 for(const f of r.fish)badge(f,f.x,f.y,f.sp.size*scale);
 if(reticle.show&&state==='playing'){ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.setLineDash([4,4]);ctx.beginPath();ctx.arc(reticle.x,reticle.y,14,0,7);ctx.stroke();ctx.setLineDash([]);foodIcon(ctx,choice,reticle.x,reticle.y,5,.8);}
}
let darkCanvas=null;
function drawDark(){
 const r=run;darkCanvas??=document.createElement('canvas');const dpr=canvas.width/W;
 if(darkCanvas.width!==canvas.width||darkCanvas.height!==canvas.height){darkCanvas.width=canvas.width;darkCanvas.height=canvas.height;}
 const d=darkCanvas.getContext('2d');d.setTransform(dpr,0,0,dpr,0,0);d.globalCompositeOperation='source-over';d.clearRect(0,0,W,H);d.fillStyle='rgba(2,8,22,.86)';d.fillRect(0,0,W,H);d.globalCompositeOperation='destination-out';
 const hole=(x,y,rad,a=1)=>{const g=d.createRadialGradient(x,y,rad*.2,x,y,rad);g.addColorStop(0,'rgba(0,0,0,'+a+')');g.addColorStop(1,'rgba(0,0,0,0)');d.fillStyle=g;d.beginPath();d.arc(x,y,rad,0,7);d.fill();};
 for(const f of r.fish)if(f.kind==='lantern'&&f.sulk<=0)hole(f.x+f.face*f.sp.size*scale,f.y-f.sp.size*scale*.7,130*scale+40);
 for(const p of r.pellets)hole(p.x,p.y,46);
 for(const l of r.lights)hole(l.x,l.y,90,Math.min(1,l.life));
 hole(W*.78,0,110,.6);
 ctx.drawImage(darkCanvas,0,0,W,H);
}
const idleFish=[];
function drawIdleFish(){if(!idleFish.length)for(const[k,i]of[['clown',0],['tang',1],['guppy',2],['angel',3]])idleFish.push({kind:k,sp:SPECIES[k],id:i,x:(i+.6)*W/4.4,y:H*(.3+.12*(i%3)),vx:(i%2?-1:1)*20,face:i%2?-1:1,blink:i,eatFlash:0,puff:0});
 for(const f of idleFish){f.blink+=.05;f.x+=f.vx*.016;if(f.x<30||f.x>W-30){f.vx*=-1;f.face=f.vx<0?-1:1;}paintFish(ctx,f,f.x,f.y+Math.sin(elapsed+f.id)*6,f.sp.size*scale);}}

// ---------- HUD ----------
const heartSvg='<svg viewBox="0 0 20 18" aria-hidden="true"><path d="M10 17s-8-4.8-8-10.2A4.4 4.4 0 0 1 10 4a4.4 4.4 0 0 1 8 2.8C18 12.2 10 17 10 17z" fill="currentColor"/></svg>';
function hud(){
 const r=run,l=L();
 $('goalLbl').textContent=r&&r.cfg.open?l.score:l.goal;
 if(r&&!r.cfg.open){$('goalTxt').textContent=Math.min(r.fed,r.cfg.goal)+'/'+r.cfg.goal;$('goalFill').style.width=cap(r.fed/r.cfg.goal*100,0,100)+'%';}
 else{$('goalTxt').textContent=r?String(r.score):'—';$('goalFill').style.width='0%';}
 $('scoreLbl').textContent=r&&r.cfg.open?'×':l.scoreWord;$('score').textContent=r?(r.cfg.open?String(r.combo||1):String(r.score)):'0';
 $('timeLbl').textContent=l.time;$('time').textContent=r?(isFinite(r.time)?Math.ceil(r.time):Math.floor(r.t)):'—';
 const hearts=r?r.hearts:3,hk=hearts+lang;if(hud.hk!==hk){hud.hk=hk;$('hearts').innerHTML=heartSvg.repeat(Math.max(0,hearts))+'<span style="opacity:.25">'+heartSvg.repeat(Math.max(0,3-hearts))+'</span>';$('hearts').setAttribute('aria-label',l.hearts+' '+hearts+'/3');}
 $('heartsLbl').textContent=l.hearts;
 const w=r?Math.round(r.water):100;$('waterLbl').textContent=l.water;$('waterTxt').textContent=w+'%';$('waterFill').style.width=w+'%';$('waterFill').classList.toggle('low',w<40);
 $('restart').hidden=!(r&&!r.ended&&(state==='playing'||state==='paused'));
 $('stock').textContent=tr(l.food,{n:r?r.stock:20,m:24})+(r&&r.combo>1?' · ×'+r.combo:'');
 $('best').textContent=String(best);$('bestLbl').textContent=tr(l.best,{n:''}).trim();
 const coach=$('coach');let msg='';
 if(r&&state==='playing'){
  if(r.coachStep===1){const h=r.fish.find(f=>f.hunger>=0&&f.sulk<=0);if(h){const name=l[FOODS[h.want].id];msg=h.hunger>=h.sp.peck?l.coachRed:tr(l.coachFirst,{f:name});}}
  else if(r.coachStep===2)msg=l.coachSecond;
  else if(r.intro>0)msg=r.introText();
 }
 coach.hidden=!msg;if(coach.textContent!==msg)coach.textContent=msg;
}
function staticText(){
 const l=L();$('paTitle').textContent=l.title;$('home').textContent=l.home;$('credit').textContent=l.credit;
 document.querySelectorAll('.food').forEach(b=>{const i=Number(b.dataset.food);b.querySelector('.lbl').textContent=l[FOODS[i].id];b.setAttribute('aria-label',l[FOODS[i].id]+' ('+(i+1)+')');});
 $('restart').textContent=l.restart;$('pause').setAttribute('aria-label',l.pause);$('pause').title=l.pause;
 canvas.setAttribute('aria-label',lang==='zh'?'鱼缸：点击投放鱼食':'Aquarium: tap to drop food');
}
function choose(c){choice=c;document.querySelectorAll('.food').forEach(b=>{const on=Number(b.dataset.food)===c;b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on));});}

// ---------- screens ----------
const overlay=$('overlay');
let screen=null;
function h(tag,attrs={},...kids){const e=document.createElement(tag);for(const[k,v]of Object.entries(attrs)){if(k==='on')e.addEventListener('click',v);else if(k==='class')e.className=v;else if(v!==false&&v!=null)e.setAttribute(k,v===true?'':v);}for(const k of kids.flat())if(k!=null&&k!==false)e.append(k.nodeType?k:document.createTextNode(String(k)));return e;}
const starSvg=on=>{const s=document.createElementNS('http://www.w3.org/2000/svg','svg');s.setAttribute('viewBox','0 0 24 24');s.setAttribute('aria-hidden','true');s.innerHTML='<path d="M12 2.5l2.9 6 6.6.8-4.9 4.6 1.3 6.5L12 17.2 6.1 20.4l1.3-6.5L2.5 9.3l6.6-.8z" fill="'+(on?'#f7c777':'none')+'" stroke="#f7c777" stroke-width="1.6"/>';return s;};
const checkSvg=on=>{const s=document.createElementNS('http://www.w3.org/2000/svg','svg');s.setAttribute('viewBox','0 0 20 20');s.setAttribute('aria-hidden','true');s.innerHTML=on?'<circle cx="10" cy="10" r="9" fill="#5fcf86"/><path d="M5.5 10.3l3 3 6-6.3" stroke="#fff" stroke-width="2.2" fill="none"/>':'<circle cx="10" cy="10" r="8.5" fill="none" stroke="#ffffff88" stroke-width="1.6"/>';return s;};
function fishPortrait(kind,w=84,hgt=56,grey=false){const c=h('canvas',{width:w*2,height:hgt*2,'aria-hidden':'true'});const x=c.getContext('2d');x.scale(2,2);paintFish(x,{kind,sp:SPECIES[kind],face:1,blink:0,eatFlash:0,puff:0,id:0},w/2-(kind==='seahorse'?6:4),hgt/2+(kind==='seahorse'?0:2),kind==='grouper'?hgt*.4:kind==='seahorse'?hgt*.42:hgt*.5,{grey});return c;}
function show(s){screen=s;overlay.hidden=false;s.render();overlay.querySelector('.play,button:not([disabled])')?.focus({preventScroll:true});}
function hide(){overlay.hidden=true;screen=null;}
function stars(n){return h('div',{class:'stars',role:'img','aria-label':n+'/3'},starSvg(n>0),starSvg(n>1),starSvg(n>2));}
const menuScreen={render(){
 const l=L(),u=unlockedDay(),cleared=dayStars(DAYS.length-1)>0,d=DAYS[u],ex=extrasUnlocked();
 overlay.replaceChildren(h('div',{class:'card'},
  h('div',{class:'kicker'},l.menuKicker),h('h2',{},l.menuTitle),h('p',{},l.menuLead),
  h('p',{class:'small'},tr(l.next,{d:u+1,p:l.places[d.place]})+' · '+tr(l.goalLine,{g:d.goal,t:d.time})),
  h('div',{class:'actions'},h('button',{class:'play',id:'start',type:'button',on:()=>startDay(u)},tr(cleared&&u===DAYS.length-1?l.replayAll:l.startDay,{d:u+1}))),
  h('div',{class:'map'},...PLACES.map((_,pi)=>h('div',{class:'place'},h('h3',{},l.places[pi]),...DAYS.map((dd,di)=>dd.place!==pi?null:
   h('button',{class:'day'+(di===u?' next':''),type:'button',disabled:di>u,'aria-label':tr(l.day,{d:di+1})+' · '+dayStars(di)+'/3',on:()=>startDay(di)},h('span',{},tr(l.day,{d:di+1})),h('span',{class:'ds'},'★'.repeat(dayStars(di))+'☆'.repeat(3-dayStars(di)))))))),
  h('p',{class:'small'},tr(l.starsTotal,{n:totalStars()})),
  h('div',{class:'modes'},
   h('button',{class:'ghost',type:'button',id:'openBtn',disabled:!ex,title:ex?l.openLead:l.locked,on:()=>startMode('open')},l.open),
   h('button',{class:'ghost',type:'button',id:'dailyBtn',disabled:!ex,title:ex?l.dailyLead:l.locked,on:()=>startMode('daily')},l.daily),
   h('button',{class:'ghost',type:'button',id:'logBtn',on:()=>show(logScreen)},l.logbook)),
  !ex?h('p',{class:'small'},l.locked+' · '+l.open+' / '+l.daily):null));
}};
const logScreen={render(){
 const l=L();overlay.replaceChildren(h('div',{class:'card'},h('div',{class:'kicker'},tr(l.starsTotal,{n:totalStars()})),h('h2',{},l.codexTitle),
  h('div',{class:'codex'},...Object.keys(SPECIES).map(k=>{const met=save.met.includes(k);return h('div',{class:met?'':'unknown'},fishPortrait(k,60,40,!met),h('div',{},h('b',{},met?l.fish[k][0]:'?'),h('span',{},met?l.fish[k][1]:l.codexUnknown)));})),
  h('p',{class:'small'},tr(l.bestOpen,{n:save.open||0})+' · '+tr(l.bestDaily,{n:save.daily?.date===today()?save.daily.best:0})),
  h('div',{class:'actions'},h('button',{class:'play',type:'button',on:()=>show(menuScreen)},l.btnBack))));
}};
const pauseScreen={render(){const l=L();overlay.replaceChildren(h('div',{class:'card'},h('div',{class:'paused-badge'},l.paused),h('h2',{},runTitle()),h('p',{},l.pausedLead),
 h('div',{class:'actions'},h('button',{class:'play',type:'button',id:'resume',on:resume},l.btnResume),h('button',{class:'ghost',type:'button',on:()=>{state='menu';run=null;show(menuScreen);hud();}},l.btnMap))));}};
const confirmScreen={render(){const l=L();overlay.replaceChildren(h('div',{class:'card'},h('h2',{},runTitle()),h('p',{},l.confirm),
 h('div',{class:'actions'},h('button',{class:'play',type:'button',id:'confirmYes',on:()=>{metric('game_retry');restartRun();}},l.btnRestartYes),h('button',{class:'ghost',type:'button',on:resume},l.btnNo))));}};
let result=null;
const resultScreen={render(){
 const l=L(),r=result,actions=[];
 if(r.mode==='day'){
  if(r.stars>0&&r.index<DAYS.length-1)actions.push(h('button',{class:'play',type:'button',id:'next',on:()=>startDay(r.index+1)},l.btnNext));
  actions.push(h('button',{class:r.stars>0&&r.index<DAYS.length-1?'ghost':'play',type:'button',id:'retry',on:()=>{metric('game_retry');startDay(r.index);}},l.btnRetry));
 }else actions.push(h('button',{class:'play',type:'button',id:'retry',on:()=>{metric('game_retry');startMode(r.mode);}},l.btnRetry));
 actions.push(h('button',{class:'ghost',type:'button',id:'toMap',on:()=>show(menuScreen)},l.btnMap));
 const title=r.mode==='open'?l.openEnd:r.mode==='daily'&&r.reason==='time'?l.dailyEnd:r.reason==='water'?l.failWater:r.reason==='hearts'?l.failHearts:r.mode==='day'&&r.stars===0?l.failTime:r.festival&&r.stars>0?l.festivalTitle:l.clearTitle;
 const checks=r.mode==='open'?[]:[[tr(l.star1,{g:r.goal}),r.c1],[l.star2,r.c2],[l.third[r.third],r.c3]];
 overlay.replaceChildren(h('div',{class:'card'},
  h('div',{class:'kicker'},runTitle(r)),h('h2',{},title),
  h('div',{class:'actions'},...actions),
  r.mode!=='open'?stars(r.stars):null,
  h('div',{class:'stats'},h('div',{},h('small',{},l.resScore),h('b',{},r.score)),h('div',{},h('small',{},l.resFed),h('b',{},r.mode==='open'?r.fed:r.fed+'/'+r.goal)),h('div',{},h('small',{},l.resCombo),h('b',{},'×'+r.maxCombo))),
  r.newBest?h('p',{class:'small'},l.newBest):null,
  checks.length?h('ul',{class:'checks'},...checks.map(([t,ok])=>h('li',{class:ok?'done':''},checkSvg(ok),h('span',{},t)))):null,
  r.reason==='water'||r.reason==='hearts'||r.mode==='day'&&r.stars===0?h('p',{},l.failHint):null,
  r.festival&&r.stars>0?h('p',{},l.festivalText):null));
}};
function runTitle(r=run){const l=L();if(!r)return'';if(r.mode==='open')return l.open;if(r.mode==='daily')return l.daily+' · '+l.places[r.cfg?.place??r.place];return tr(l.day,{d:r.index+1})+' · '+l.places[DAYS[r.index].place];}

// ---------- flow ----------
function begin(){window.MorrowwishAudio?.start?.();state='playing';hide();previous=performance.now();coachTimer=0;
 const r=run,l=L(),fresh=r.cfg.fish.filter(k=>r.mode==='day'&&NEW_IN[k]===r.index&&r.index>0);
 const sameplace=r.mode==='day'&&r.index>0&&DAYS[r.index].place===DAYS[r.index-1].place;
 r.intro=r.coachStep?0:4;r.introText=()=>{const l=L();return fresh.length?[...new Set(fresh)].map(k=>tr(l.newFish,{n:l.fish[k][0]})+' — '+l.fish[k][1]).join(' '):sameplace?tr(l.goalLine,{g:r.cfg.goal,t:r.cfg.time})+' · '+l.third[r.cfg.third]:r.mode==='day'?l.placeRule[DAYS[r.index].place]:r.mode==='open'?l.openLead:l.dailyLead;};
 metric('game_start',{lang});hud();
}
function startDay(i){newRun('day',i);persist();choose(0);begin();}
function startMode(m){if(!extrasUnlocked())return;newRun(m,0);persist();choose(0);begin();}
function restartRun(){const r=run;if(r.mode==='day')startDay(r.index);else startMode(r.mode);}
function pause(){if(state!=='playing')return;state='paused';show(pauseScreen);}
function resume(){if(!run||run.ended){show(menuScreen);return;}state='playing';hide();previous=performance.now();}
function askRestart(){if(state==='playing'){state='paused';show(confirmScreen);}else if(state==='paused'&&run)show(confirmScreen);}
function end(reason){
 const r=run;if(r.ended)return;r.ended=true;r.reason=reason;state='result';
 const goal=r.cfg.goal,alive=reason==='time';
 const c1=alive&&r.fed>=goal,c2=c1&&r.water>=70;
 const thirdOk={nosulk:r.sulks===0,quick6:r.quick>=6,quick8:r.quick>=8,combo5:r.maxCombo>=5,puffless:r.puffs===0,nosnatch:r.snatches===0,water90:r.water>=90}[r.cfg.third];
 const c3=c1&&!!thirdOk,st=r.mode==='open'?0:(c1?1:0)+(c2?1:0)+(c3?1:0);
 if(r.mode==='day'){const prev=Number(save.days[r.index+1]?.best)||0;save.days[r.index+1]={stars:Math.max(dayStars(r.index),st),best:Math.max(prev,r.score)};}
 if(r.mode==='open')save.open=Math.max(save.open||0,r.score);
 if(r.mode==='daily'){if(save.daily?.date!==r.cfg.daily)save.daily={date:r.cfg.daily,best:0};save.daily.best=Math.max(save.daily.best,r.score);}
 if(r.score>best){best=r.score;r.newBest=true;}
 persist();
 result={mode:r.mode,index:r.index,place:r.place,stars:st,c1,c2,c3,goal,third:r.cfg.third,score:r.score,fed:r.fed,maxCombo:r.maxCombo,reason,newBest:r.newBest,festival:!!r.cfg.festival};
 const grade=r.mode==='open'?(r.score>=1500?'S':r.score>=800?'A':r.score>=300?'B':'C'):['D','B','A','S'][st];
 // Same names, keys and value sets as the public trial's game_complete.
 const ending=r.mode!=='day'?'calm':st===0?'rest':r.cfg.festival&&st===3?'festival':st>=2?'clear':'friends';
 metric('game_complete',{score:r.score,best,grade,fed:r.fed,maxCombo:r.maxCombo,quality:Math.round(r.water),duration:Math.round(r.t),reason:reason==='water'?'dirty':'time',ending});
 sfx(st>0||r.mode==='open'&&reason!=='time'?'aq_clear':'aq_fail',st);
 hud();show(resultScreen);
}

// ---------- loop ----------
function animate(now){
 const raw=Math.min(.05,Math.max(0,(now-previous)/1000||0));previous=now;
 if(state==='playing'&&run){let left=raw*SPEED;while(left>1e-6){const dt=Math.min(1/60,left);left-=dt;update(dt);if(state!=='playing')break;}
  if(run&&run.intro>0)run.intro-=raw;}
 else elapsed+=raw;
 if(run&&run.current)for(const m of motes){m.x+=run.current*Math.sin(elapsed*.35+m.y*.004)*raw;m.y+=Math.sin(elapsed+m.x)*raw*3;if(m.x<0)m.x+=W;if(m.x>W)m.x-=W;}
 draw();if(state==='playing')hud();
 requestAnimationFrame(animate);
}
for(let i=0;i<26;i++)motes.push({x:Math.random()*800,y:Math.random()*400});

// ---------- input ----------
canvas.addEventListener('pointerdown',e=>{if(state!=='playing')return;e.preventDefault();const b=canvas.getBoundingClientRect();const x=cap(e.clientX-b.left,8,W-8),y=cap(e.clientY-b.top,8,sandY()-8);reticle.x=x;reticle.y=y;if(e.pointerType==='mouse')reticle.show=false;drop(x,y);});
canvas.addEventListener('pointermove',e=>{if(e.pointerType!=='mouse')return;const b=canvas.getBoundingClientRect();reticle.x=e.clientX-b.left;reticle.y=e.clientY-b.top;});
document.querySelectorAll('.food').forEach(b=>b.addEventListener('click',()=>{choose(Number(b.dataset.food));sfx('aq_pick',Number(b.dataset.food));}));
$('pause').addEventListener('click',()=>state==='playing'?pause():state==='paused'?resume():null);
$('restart').addEventListener('click',askRestart);
window.addEventListener('keydown',e=>{
 if(e.target.closest?.('input,textarea'))return;
 if(['1','2','3'].includes(e.key)){choose(Number(e.key)-1);return;}
 if(e.key==='p'||e.key==='P'||e.key==='Escape'){if(state==='playing')pause();else if(state==='paused'&&screen===pauseScreen)resume();return;}
 if(state!=='playing')return;
 const step=e.shiftKey?40:16,k={ArrowLeft:[-step,0],ArrowRight:[step,0],ArrowUp:[0,-step],ArrowDown:[0,step]}[e.key];
 if(k){e.preventDefault();reticle.show=true;reticle.x=cap(reticle.x+k[0],8,W-8);reticle.y=cap(reticle.y+k[1],8,sandY()-8);return;}
 if((e.key===' '||e.key==='Enter')&&!e.target.closest?.('button,a')&&(document.activeElement===canvas||document.activeElement===document.body)){e.preventDefault();reticle.show=true;drop(reticle.x,reticle.y);}
});
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();previous=performance.now();});
window.addEventListener('blur',pause);
window.addEventListener('resize',size);
window.addEventListener('morrowwish-language-change',e=>{const n=e.detail?.lang==='en'?'en':'zh';if(n!==lang)setLang(n,true);});
if(DEBUG)window.__PA_DEBUG__={peek:()=>run&&({state,mode:run.mode,index:run.index,place:run.place,t:run.t,W,H,score:run.score,fed:run.fed,goal:run.cfg.goal,water:run.water,hearts:run.hearts,stock:run.stock,time:run.time,choice,dark:!!run.dark,
 fish:run.fish.map(f=>({kind:f.kind,x:f.x,y:f.y,vx:f.vx,vy:f.vy,hunger:f.hunger,sulk:f.sulk,puff:f.puff,want:f.kind==='angel'?f.want[f.course]:f.want,peck:f.sp.peck,sense:sense(f)})),
 pellets:run.pellets.map(p=>({x:p.x,y:p.y,type:p.type})),vents:run.vents,current:run.current,ventOn:run.ventOn}),state:()=>state,save:()=>JSON.parse(JSON.stringify(save))};

size();setLang(lang,true);choose(0);show(menuScreen);hud();previous=performance.now();requestAnimationFrame(animate);
})();
