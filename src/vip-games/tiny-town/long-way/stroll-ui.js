/* Follow Your Nose (跟着鼻子走): the real-time strolling UI. Flat colour tiles, borders, emoji and text glyphs only;
   the one picture is the public town scene on the title card and postcards. Talks to LongWayMap, LongWayMoments,
   LongWayWorld, LongWayStroll (rules) and Web Storage via tiny wrappers (keys tt-nose-*). */
var LongWayStrollUIApi=(()=>{'use strict';
const G=typeof window!=='undefined'?window:globalThis;
/* ---------- pure helpers (no DOM; exported for tests) ---------- */
// The fastest walk between two tiles: cost(x,y) = game minutes to step onto (x,y), Infinity when blocked.
// Returns {steps, min} or null. The map is small (14x18), so a plain Dijkstra is cheap.
function walkPlan(w,h,cost,from,to){
  if(!from||!to)return null;if(from.x===to.x&&from.y===to.y)return {steps:0,min:0};
  const n=w*h,dist=new Array(n).fill(Infinity),hops=new Array(n).fill(0),done=new Array(n).fill(false),c=new Array(n);
  for(let i=0;i<n;i++)c[i]=+cost(i%w,Math.floor(i/w));
  const s=from.y*w+from.x,g=to.y*w+to.x;if(s<0||s>=n||g<0||g>=n)return null;dist[s]=0;
  for(;;){let u=-1,b=Infinity;for(let j=0;j<n;j++)if(!done[j]&&dist[j]<b){b=dist[j];u=j}
    if(u<0||u===g)break;done[u]=true;const ux=u%w,uy=Math.floor(u/w);
    for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const x=ux+dx,y=uy+dy;if(x<0||y<0||x>=w||y>=h)continue;const v=y*w+x;
      if(done[v]||!(c[v]<Infinity))continue;const nd=dist[u]+c[v];if(nd<dist[v]){dist[v]=nd;hops[v]=hops[u]+1}}}
  return dist[g]<Infinity?{steps:hops[g],min:dist[g]}:null;
}
// The race home in real units. t: game minute now; out: lanterns-out minute; walkMin: game minutes of walking home;
// msPerMin: real ms per game minute while walking (rate 1, the engine's REAL_MS_PER_MIN).
// left/walk: real seconds; hurry: the walk takes longer than the light that is left.
function homeRace(t,out,walkMin,msPerMin){
  const k=(+msPerMin||1)/1000,leftMin=Math.max(0,out-t);
  return {left:Math.max(0,Math.ceil(leftMin*k)),walk:Math.max(1,Math.ceil((+walkMin||0)*k)),hurry:(+walkMin||0)>=leftMin};
}
// The dusk warning fires once, by distance only (scorer F r3): when the walk home would eat the time left before the
// lanterns go out, less a margin to turn round and react. Near home it stays quiet and the evening is yours.
const DUSK_MARGIN=30; // game minutes: 10 s of real walking at rate 1
function duskDue(t,sunset,out,walkMin,margin){
  if(!(t<out)||t<sunset-240)return false;
  return (+walkMin||0)+(margin==null?DUSK_MARGIN:margin)>=out-t;
}
// What a cue-line way is tagged with (the same tags tag() prints in the line): chain keep/break, closing soon,
// a quest piece, who is there, never seen.
function cueTags(x,o){
  const tg=Array.isArray(x&&x.tags)?x.tags:[],out=[];if(!x)return out;
  if(o.comboLive&&o.lastSense)out.push(x.sense!==o.lastSense?'keep':'same');
  if(x.to!=null&&x.phase!=='coming'&&x.to-o.t<=150)out.push('till');
  if(tg.includes('quest')&&o.quest)out.push('quest');
  if(x.person)out.push('who:'+x.person);
  if(tg.includes('new'))out.push('new');
  return out;
}
// The second way offered next to the main cue: never one that shares the main cue's chain-kept, quest or resident tag, never an untagged twin of the same sense; when the main cue is points only, a quest piece
// or a resident's cue comes first. cands is in preference order; returns the pick or null.
function pickAlt(main,cands,o){
  if(!main)return null;const mt=cueTags(main,o),plain=!mt.some(k=>k==='quest'||k.startsWith('who:'));
  const ok=(cands||[]).filter(x=>{if(!x||x.id===main.id)return false;const xt=cueTags(x,o);
    // scorer F r3: dedupe only on what makes a way worth more (chain kept, a quest piece, a resident); every unseen moment is "new" and many close soon, so those never block the fork
    if(xt.some(k=>(k==='keep'||k==='quest'||k.startsWith('who:'))&&mt.includes(k)))return false;
    if(!xt.length&&!mt.length&&x.sense===main.sense)return false;
    return true});
  if(plain){const p=ok.find(x=>cueTags(x,o).some(k=>k==='quest'||k.startsWith('who:')));if(p)return p}
  return ok[0]||null;
}
// scorer F r3: Ada asks on the first evening, so on day 1 the HUD row and the "for Ada" tags stay hidden until she has asked
const liveQuest=v=>{const q=v&&v.raw&&v.raw.quest;return q&&!(P&&P.dayIndex===0&&(+q.from||1)<=1)?q:null};
const PURE={walkPlan,homeRace,duskDue,cueTags,pickAlt,DUSK_MARGIN};
if(typeof document==='undefined')return PURE;
const MAP=G.LongWayMap,MO=G.LongWayMoments,W=G.LongWayWorld||{},ST=G.LongWayStroll,META=G.LongWayMeta||{};
const root=document.getElementById('lwRoot'),modalRoot=document.getElementById('lwModalRoot'),toastRoot=document.getElementById('lwToasts');
if(!root)return PURE;
if(!MAP||!MO||!ST){root.innerHTML='<p class="lw-loading">Gone to the Sea could not load. Please reload. / 加载失败，请刷新页面。</p>';return {};}
const SCENE='/tiny-town/_shared/art/tiny-town-scene.svg';
const PKEY='tt-nose-progress-v1',SKEY='tt-nose-day-v1',UKEY='tt-nose-ui-v1';
const SENSES=['taste','sound','sight','people','quiet'];
const CUE_GLYPH={taste:'👃',sound:'🎵',sight:'✨',people:'💬',quiet:'🍃'};
/* emoji check: on a device without a colour-emoji font the glyphs fall back to plain text marks */
const TEXT_GLYPH={taste:'≈',sound:'♪',sight:'✦',people:'“',quiet:'~'};
// stranger 6b5a77f0 (en 7): the sense name goes next to its sign (♪ ~ ✦ alone were hard to read)
const sw=s=>EMOJI?t('s_'+s):((CUE_GLYPH[s]||'')+' '+deEmoji(t('s_'+s))).trim();
// stranger 6b5a77f0 (zh 4): the other way on the cue line is a button, not a hint to guess a tile tap
const altBtn=(c,txt,extra)=>'<button type="button" class="nz-alt nz-alt-go" data-act="altGo" data-x="'+c.x+'" data-y="'+c.y+'" data-id="'+esc(c.id)+'">'+esc(txt)+(extra||'')+' ›</button>';
function emojiOk(){try{const c=document.createElement('canvas');c.width=c.height=20;const x=c.getContext('2d');if(!x)return true;
  x.textBaseline='top';x.font='16px sans-serif';x.fillText('\u{1F443}',0,0);const d=x.getImageData(0,0,20,20).data;
  for(let i=0;i<d.length;i+=4){if(d[i+3]>40&&(Math.abs(d[i]-d[i+1])>24||Math.abs(d[i+1]-d[i+2])>24))return true}return false}catch(_){return true}}
let EMOJI=true;
function glyph(e,txt){return EMOJI?e:txt}
const ARROW={N:'↑',NE:'↗',E:'→',SE:'↘',S:'↓',SW:'↙',W:'←',NW:'↖'};
const arr=x=>Array.isArray(x)?x:x&&typeof x[Symbol.iterator]==='function'&&typeof x!=='string'?[...x]:[];
const idOf=x=>typeof x==='string'?x:x&&(x.id||x.moment||x.person)||'';
const reduced=()=>{try{return G.matchMedia&&G.matchMedia('(prefers-reduced-motion: reduce)').matches}catch(_){return false}};
const phoneUI=()=>innerWidth<800||touchy();
const touchy=()=>{try{return G.matchMedia('(pointer: coarse)').matches}catch(_){return false}};

/* ---------- language ---------- */
const lang=()=>G.MorrowwishI18n&&G.MorrowwishI18n.get&&G.MorrowwishI18n.get()==='zh'?'zh':'en';
const tr=x=>{if(x==null)return '';if(typeof x==='string'||typeof x==='number')return String(x);const l=lang();return x[l]!=null?x[l]:(x.en!=null?x.en:(x.zh||''))};
// no colour-emoji font: strip emoji (and their joiners and variation selectors) from every rendered string
const EMO_RE=/(?:[\u{1F000}-\u{1FAFF}]|[\u2600-\u27BF\u2B00-\u2BFF\u2300-\u23FF]\uFE0F|[\u2615\u26F2\u26EA\u26F4\u26F0\u2693\u2728\u23E9\u231B\u23F3\u26A1\u26C4\u26C5\u2614\u2B50\u2705\u274C\u2753\u2754\u2755\u2795])\uFE0F?(?:\u200D(?:[\u{1F000}-\u{1FAFF}]|[\u2600-\u27BF])\uFE0F?)*|\uFE0F|\u200D/gu;
function deEmoji(x){return String(x==null?'':x).replace(EMO_RE,'').replace(/^\s+/,'').replace(/[ \t]{2,}/g,' ')}
const esc=s=>(typeof EMOJI!=='undefined'&&!EMOJI?deEmoji(s):String(s==null?'':s)).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
/* tt-10 fix round (scorer A 08:15Z, bar A): Day 1 teaches walk + hold only. The chain and its warnings start on Day 2,
   the release-timing grade (最佳/早/晚 and the gold arc) on Day 5, and the Day 1 sense set is not shown. DIFFICULTY.md rev 2. */
const dayN=()=>{try{return P?(+P.dayIndex||0):0}catch(_){return 0}},chOff=()=>dayN()<5,wnOff=chOff,tmOff=()=>dayN()<4;
/* scorer A 08:23Z, option (b): the chain is its own day (Day 6): one rule, "change senses to link", with its reset in one line.
   Before Day 6 no chain, chain goal, warning, reset or sense bonus shows at all. */
const WN_OFF=new Set('chainSame goBrkW goLate goBrk pcReset tBreakSense tBreakGap chainL2 duskBrk tHoldCap tChainOver stayBreak'.split(' '));
const CH_OFF=new Set('chainShort chainKeep chainSame goBrkW goLate goKeep goBrk pcUp pcReset pcStart pcKeep pcNone eveCarry tBreakSense tBreakGap chainEye chainH chainL1 chainL2 duskBrk eveGoalHit eveGoalNear eveGoalMiss tHoldCap tChainOver jNext tCombo chain chainOn tComboIntro tSenseTip eveCombo stayBreak tDaySense tDayX2 tagDay eveTomSense goalChip goalDone'.split(' '));
const CH_SUB={gazing:{en:'Watching…',zh:'看着看着…'},cueSoonLate:{en:'{h}.',zh:'{h}。'},actDriftBrk:{en:'🏮 Drift to dusk · skips about {h} h',zh:'🏮 去傍晚 · 跳过约 {h} 小时'},actWaitBrk:{en:'Hold to wait',zh:'按住等待'},actCostBrk:{en:'⏳ +{n} min',zh:'⏳ +{n} 分钟'},actBreak:{en:'Hold to savour',zh:'按住慢慢品'}};
const TM_SUB={relBest:{en:'Savoured',zh:'品好了'},relBest2:{en:'Savoured',zh:'品好了'},actLetGo:{en:'You can let go',zh:'可以松手了'},pkPast:{en:'You can let go',zh:'可以松手了'},relEarly:{en:'Savoured',zh:'品好了'},relLate:{en:'Savoured',zh:'品好了'},pkHold:{en:'Hold to savour',zh:'按住，慢慢品'},actSavourArc:{en:'Hold to savour',zh:'按住，慢慢品'},tSlip:{en:'Hold a little longer',zh:'再按久一点'},stayArc:{en:'',zh:''},coachLetGo:{en:'',zh:''},pcArc:{en:'',zh:''},tBest:{en:'',zh:''}};
const t=key=>{if(chOff()&&CH_OFF.has(key))return '';if(wnOff()){if(WN_OFF.has(key))return '';if(CH_SUB[key])return tr(CH_SUB[key])}if(tmOff()&&TM_SUB[key])return tr(TM_SUB[key]);return tr(T[key])||key};
const fmt=(key,vars)=>t(key).replace(/\{(\w+)\}/g,(_,k)=>vars[k]!=null?vars[k]:'');
const T={
  title:{en:'Gone to the Sea',zh:'辞职去海边'},
  sub:{en:'Nobody needs you anywhere, ever again.',zh:'再也没人需要你去哪儿了。'},
  classic:{en:'Classic town',zh:'经典小镇'},sunday:{en:'Forever Sunday',zh:'永远的星期天'},
  stakeGo:{en:'Head out',zh:'出门走走'},
  /* fights (DESIGN-FIGHTS rev 4): Day 0 · Quit Day before Day 1; old saves get the title line and the Journal entry */
  stakeQuit:{en:'Go hand in the letter',zh:'去交辞职信'},quitNew:{en:'New chapter: on the day you quit, you still had scores to settle.',zh:'新篇：辞职那天，你还有几笔账没算。'},quitJ:{en:'Quit Day',zh:'辞职那天'},
  // first-play fix round 2 (item 5): on days 1-4 the release flash names the moment; on day 1 it also counts toward today's two
  relNamed:{en:'Savoured: {m}',zh:'品好了：{m}'},relNamedN:{en:'Savoured: {m} ({n}/{g} today)',zh:'品好了：{m}（今天 {n}/{g}）'},
  // round 2 (item 7): the day-1 evening says the start card's goal was met
  eveGoalD1:{en:'✓ Today’s goal done: two moments savoured, home under the lanterns.',zh:'✓ 今天的目标完成了：品了两个“小时刻”，踩着灯笼光到家。'},
  heroTitle:{en:'Sick of work? Quit. Move to the sea.',zh:'不想上班？辞职，去海边。'},
  heroH:{en:'How a day goes',zh:'一天怎么过'},heroS1:{en:'Follow a smell, a sound or a glint to a moment in town.',zh:'跟着一股香味、一阵声音或一点闪光，走到镇上的某个时刻。'},heroS2:{en:'Hold the big button to savour it. Switch senses to keep the streak going.',zh:'按住大按钮慢慢品。换一种感觉，连击就不断。'},heroS3:{en:'Be home while the lanterns are lit. Each day brings new moments, people and ways.',zh:'灯笼亮着的时候回到家。每天都有新的时刻、新的人和新的路。'},heroFound:{en:'Moments found so far: {n} of {m}',zh:'目前发现的时刻：{n} / {m}'},
  heroText:{en:'You quit. You took the slow train to the sea, to a little town where nobody works any more. Smell the bread, hear the gulls, follow whatever pulls you, stay as long as you like, and walk home under the lanterns.',zh:'你辞职了，坐慢车来到海边。这个小镇已经没人上班了。闻着面包香，听着海鸥叫，被什么吸引就往哪儿走，想待多久就待多久，再踩着灯笼的光回家。'},
  heroBack:{en:'The town kept your step warm.',zh:'小镇给你留着台阶上那块暖和的地方。'},
  // game-craft F4: one short line before the first move; the rest is taught in play
  heroOne:{en:'Throw your phone in the sea. Live by your own clock.',zh:'把手机扔进海里，去海边小镇过自己的日子。'},
  // first-play fix T1: the day-1 goal the game checks (2 moments savoured, home while the lanterns are lit)
  heroGoal:{en:'Savour two moments, then go home once the lanterns are lit.',zh:'品两个“小时刻”，等灯笼亮了再回家。'},
  // first-play fix T4: one new rule a day from day 3; the morning card names it (key = dayIndex)
  rule2:{en:'From today: the lanterns go out, so be home before they do.',zh:'今天起：灯笼会熄灭，要在熄灭前到家。'},
  rule3:{en:'From today: once the lanterns are out, walking takes twice as long.',zh:'今天起：灯笼灭了，走路要花双倍时间。'},
  rule4:{en:'From today: let go inside the gold arc for the best savour.',zh:'今天起：在金色弧线里松手，品得最好。'},
  rule5:{en:'From today: switch senses to build a chain.',zh:'今天起：换一种感觉接着品，就能连击。'},
  rule6:{en:'From today: walking takes time from your first step.',zh:'今天起：一出门，走路就要花时间。'},
  tInviteDay1:{en:'{p}: {x}',zh:'{p}：{x}'},
  start:{en:'Step outside',zh:'出门走走'},cont:{en:'Continue · day {d}',zh:'继续 · 第 {d} 天'},
  studioHome:{en:'← Morrow Wish',zh:'← Morrow Wish 首页'},chainShort:{en:'Chain ×{n} · {w}',zh:'连击 ×{n} · {w}'},
  journal:{en:'📖',zh:'📖'},journalLabel:{en:'Journal',zh:'手记'},journalBtn:{en:'📖 Journal',zh:'📖 手记'},
  menu:{en:'☰',zh:'☰'},menuLabel:{en:'Menu',zh:'菜单'},
  close:{en:'Close',zh:'关闭'},back:{en:'← Back',zh:'← 返回'},cancel:{en:'Cancel',zh:'取消'},
  restart:{en:'Start over',zh:'从头开始'},restartQ:{en:'Start over?',zh:'从头开始？'},
  restartText:{en:'Your journal, people and map will be wiped.',zh:'手记、认识的人和地图都会清空。'},restartYes:{en:'Yes, wipe it',zh:'确定清空'},
  howTo:{en:'How to play',zh:'怎么玩'},
  day:{en:'Day {d}',zh:'第 {d} 天'},
  wd:{en:['Mon','Tue','Wed','Thu','Fri','Sat','Sun'],zh:['周一','周二','周三','周四','周五','周六','周日']},
  w_sun:{en:'☀️',zh:'☀️'},w_cloud:{en:'☁️',zh:'☁️'},w_rain:{en:'🌧️',zh:'🌧️'},w_fog:{en:'🌫️',zh:'🌫️'},w_wind:{en:'🌬️',zh:'🌬️'},
  wn_sun:{en:'Sunny',zh:'晴'},wn_cloud:{en:'Cloudy',zh:'多云'},wn_rain:{en:'Rain',zh:'下雨'},wn_fog:{en:'Fog',zh:'有雾'},wn_wind:{en:'Windy',zh:'有风'},
  s_sight:{en:'✨ Sight',zh:'✨ 看见'},s_sound:{en:'🎵 Sound',zh:'🎵 听见'},s_taste:{en:'👃 Taste',zh:'👃 尝到'},s_people:{en:'💬 People',zh:'💬 遇见'},s_quiet:{en:'🍃 Quiet',zh:'🍃 安静'},
  ter_road:{en:'Road',zh:'大路'},ter_path:{en:'Path',zh:'小径'},ter_meadow:{en:'Meadow',zh:'草地'},ter_sand:{en:'Sand',zh:'沙地'},ter_forest:{en:'Woods',zh:'树林'},
  ter_hill:{en:'Hill',zh:'山坡'},ter_reeds:{en:'Reeds',zh:'芦苇'},ter_water:{en:'Water',zh:'水面'},ter_rock:{en:'Rocks',zh:'岩石'},
  mapLabel:{en:'Town map. Tap a tile to walk there.',zh:'小镇地图。点一个格子就走过去。'},
  noWay:{en:'Can’t walk there.',zh:'那里走不过去。'},
  z_hills:{en:'Opens on day {d}',zh:'第 {d} 天开放'},z_river:{en:'Opens on day {d}',zh:'第 {d} 天开放'},z_islands:{en:'Day {d}, with Bo’s rowboat from the pier',zh:'第 {d} 天，借阿波在栈桥的划艇'},z_islandsBoat:{en:'Needs a rowboat: ask Bo the boatman at the pier',zh:'要有条划艇：去栈桥找船夫阿波'},z_other:{en:'Not open yet',zh:'暂未开放'},
  // pad and controls
  up:{en:'Walk north',zh:'向北走'},down:{en:'Walk south',zh:'向南走'},left:{en:'Walk west',zh:'向西走'},right:{en:'Walk east',zh:'向东走'},
  gaze:{en:'Sit and gaze',zh:'坐下看看'},gazeSub:{en:'hold · time flows',zh:'按住 · 时间流过'},gazing:{en:'Gazing… ×{n}',zh:'看着看着… ×{n}'},
  endDay:{en:'🏠 End the day',zh:'🏠 结束今天'},endQ:{en:'End the day before sunset?',zh:'太阳还没落山，现在就结束？'},endQText:{en:'Lanterns light at {t}. Come home while they are lit, with two moments savoured, for the lantern bonus. Ending now skips the evening.',zh:'灯笼 {t} 亮起。灯笼亮着时回家、今天品味过两个时刻，才有灯笼奖励。现在结束就错过今晚了。'},endKeep:{en:'Keep strolling',zh:'再逛逛'},endRest:{en:'Rest till the lanterns, then end',zh:'歇到灯笼亮再结束'},endHome:{en:'Walk home first',zh:'先走回家'},endQAway:{en:'End the day away from home?',zh:'还没到家就结束？'},endQAwayText:{en:'The lanterns are lit until {t}. Get home before then, with two moments savoured, for the lantern bonus. Ending here gives it up.',zh:'灯笼一直亮到 {t}。在那之前到家、今天品味过两个时刻，才有灯笼奖励。在这儿结束就没有了。'},endAnyway:{en:'End anyway',zh:'还是结束'},endShort:{en:'End day',zh:'结束'},
  keys:{en:'←↑↓→ / WASD walk · hold Space to sit and gaze · Enter ends the day',zh:'←↑↓→ / WASD 走路 · 按住空格坐下看看 · 回车结束今天'},
  keysC:{en:'←↑↓→ / WASD walk · Space = the big button · hold 1-3 for a way to savour · Enter ends the day',zh:'←↑↓→ / WASD 走路 · 空格 = 大按钮 · 按住 1-3 选一种品法 · 回车结束今天'},
  // first-play fix T3: day 1 has no ways to pick yet (they come on day 2), so its key line leaves 1-3 out
  keysC1:{en:'←↑↓→ / WASD walk · Space = the big button · Enter ends the day',zh:'←↑↓→ / WASD 走路 · 空格 = 大按钮 · 回车结束今天'},
  // cue line
  cueYesterday:{en:'Yesterday’s cue',zh:'昨天的线索'},
  tGearTomorrow:{en:'{i} Tomorrow: {g}',zh:'{i} 明天就有：{g}'},tQuestStep:{en:'One more {u}: {n}/{m}',zh:'又找到一{u}：{n}/{m}'},tQuestDone:{en:'★ All three {u} for {p}! +{b}',zh:'★ {p}要的三{u}都齐了！+{b}'},
  tNudge:{en:'Something is calling: take the arrow {a}, or tap the mark on the map.',zh:'有什么在叫你：往 {a} 走走，或者点一下地图上的记号。'},tNudgeQuiet:{en:'Nothing calls just now. Hold the big button and let the time drift.',zh:'这会儿没什么动静。按住下面的大按钮，让时间慢慢流过去。'},
  jStory:{en:'story {n}/{m}',zh:'故事 {n}/{m}'},
  newWay:{en:'new way',zh:'新的小路'},
  tagTill:{en:'by {h}',zh:'{h}前到'},tagQuest:{en:'for {p}',zh:'带给{p}'},tagWho:{en:'{p} is there',zh:'{p}在那儿'},tagNew:{en:'new',zh:'没见过'},
  steerSoon:{en:'here, soon',zh:'就在这儿，快了'},steerHere:{en:'right here',zh:'就在这儿'},
  cueOr:{en:'or {g} {p} {a}',zh:'或者 {g} {p} {a}'},chainKeep:{en:'keeps the chain ×{n}',zh:'连击 ×{n}'},chainSame:{en:'⚠ same sense ({s}): chain breaks',zh:'⚠ 同一种感觉（{s}）· 连击会断'},
  cueSoon:{en:'{h}. It starts here at {s}: hold the button to wait.',zh:'{h}。{s} 在这儿开始：按住下面的按钮等它。'},cueSoonLate:{en:'{h}. It starts here at {s}, after your chain runs out: too late to keep the chain.',zh:'{h}。{s} 在这儿开始，那时连击已经断了：到了也续不上连击。'},actWaitCome:{en:'Hold to wait for it · → {e}',zh:'按住等它开始 · → {e}'},
  cueHere:{en:'Right here. Stand still to savour it.',zh:'就在这儿。站着别动，慢慢品。'},
  // GAMEPLAY-PLAN (b)(e): one primary action button; a guided first walk and savour, at most 8 words / 12 characters
  actGo:{en:'Go → {p}',zh:'去{p} →'},actWalking:{en:'Walking → {p}',zh:'正走向{p}'},actSpot:{en:'that spot',zh:'那儿'},actSavour:{en:'Hold to savour',zh:'按住，慢慢品'},
  actWait:{en:'Hold to wait · nothing to savour here',zh:'按住等待 · 没有可品的'},actHome:{en:'Go home 🏠',zh:'回家 🏠'},
  coachGo:{en:'Tap Go to walk there',zh:'点「去」，走过去'},coachHold:{en:'Now hold the button to savour',zh:'现在按住按钮，慢慢品'},
  coachWaits:{en:'Day 1: until you have savoured 3 moments, walking takes no time',zh:'第 1 天：品完 3 个“小时刻”前，走路不花时间'},
  homeCueD1:{en:'🏮 Lanterns lit: home is {a} · they wait for you',zh:'🏮 灯笼亮了：家在 {a} · 灯会等你'},
  savouring:{en:'Savouring',zh:'正在品味'},stayStill:{en:'stay still · hold the button to linger',zh:'别走开 · 按住按钮慢慢品'},
  caught:{en:'{m}: yours',zh:'{m}：收下了'},
  // scorer F r3: blocked moves answer at once, followed cues never vanish silently, the day-1 evening is in reach
  bumpRound:{en:'{w}: go round {a}',zh:'{w}过不去，往 {a} 绕'},bumpEdge:{en:'Edge of the map: go round {a}',zh:'地图到头了，往 {a} 绕'},bumpNo:{en:'{w}: no way through here',zh:'{w}过不去'},
  cueGone:{en:'{m}: gone for today',zh:'{m}：今天错过了'},cueLate:{en:'{m}: {w}',zh:'{m}：{w}'},cueLateAt:{en:'{p}: too late for that one today',zh:'{p}那边的来不及了'},actDrift:{en:'🏮 Drift to dusk · skips about {h} h',zh:'🏮 去傍晚 · 跳过约 {h} 小时'},actCost:{en:'⏳ +{n} min',zh:'⏳ +{n} 分钟'},tSenseTip:{en:'♪ ~ ✦ are senses. A different sense next keeps the streak; the same sense restarts it.',zh:'♪ ~ ✦ 是不同的感觉。下一刻换一种，连击继续；同一种，连击重来。'},tSavourBusy:{en:'Savouring… let go of the button first',zh:'正在品味……先松开按钮'},eveTomSense:{en:'Tomorrow’s sense: {s} · its moments pay ×2',zh:'明天的感觉：{s} · 这类时刻 ×2'},eveFound:{en:'Moments found: {n} of {m} · kept across days',zh:'已发现的时刻：{n} / {m} · 跨天保留'},
  cueNoPay:{en:'Nothing to savour here now: {w}',zh:'这儿现在品不到了：{w}'},
  edgeTip:{en:'{g}{a} A cue off the screen: {h} · {n}',zh:'{g}{a} 屏幕外的线索：{h} · {n}'},edgeTip1:{en:'Edge chips point to cues you cannot see yet. Walk that way.',zh:'边上的小标签指向还看不到的线索，往那边走就行。'},
  tComboIntro:{en:'×2: savour a different sense next, starting within an hour and a half, and the combo grows.',zh:'×2：一个半小时内换一种感觉去品味，连击就会涨。'},
  eveIn:{en:'🏮 Evening after {n} more moments',zh:'🏮 再品味 {n} 个时刻，就到傍晚'},eveIn1:{en:'🏮 Evening after one more moment',zh:'🏮 再品味 1 个时刻，就到傍晚'},
  eveReady:{en:'🏮 Evening ready: tap the big button',zh:'🏮 可以去傍晚了：点大按钮'},
  duskEye:{en:'Day {d} · {w}',zh:'第 {d} 天 · {w}'},duskQ:{en:'Laze about till dusk?',zh:'就这么闲到傍晚？'},
  duskText:{en:'You find a warm step on the sea wall. Gulls, a radio somewhere, nobody wants anything from you. Stay out and stroll, or let the afternoon slide by and walk home under the lanterns.',zh:'你在海堤上找到一级晒暖的台阶。海鸥、远处的收音机，没有人找你要任何东西。可以接着逛，也可以让下午慢慢溜走，然后在灯笼下走回家。'},
  duskGo:{en:'🏮 Drift to dusk · skips about {h} h',zh:'🏮 去傍晚 · 跳过约 {h} 小时'},duskStay:{en:'Keep strolling',zh:'接着逛'},driftBtn:{en:'🏮 Drift to dusk · skips about {h} h',zh:'🏮 去傍晚 · 跳过约 {h} 小时'},
  tDrift:{en:'The afternoon slides by. Lanterns light at {t}: home is {a}',zh:'下午慢慢溜走了。灯笼 {t} 亮：家在 {a}'},actRest:{en:'Hold: rest till the lanterns',zh:'按住，歇到灯笼亮'},actLetGo:{en:'Let go!',zh:'松手！'},pkReady:{en:'Ready…',zh:'准备…'},pkPast:{en:'Past its best · let go to finish',zh:'已过最佳 · 松手结算'},pkFull:{en:'Full · let go',zh:'满了 · 松手'},goBrkW:{en:' · chain breaks',zh:' · 连击会断'},tapHold:{en:'Hold it: Hold to savour',zh:'要按住：按住慢慢品'},tapHoldSnap:{en:'Hold it: Hold to snap',zh:'要按住：按住拍一张'},walkBrkEye:{en:'Before you go',zh:'走之前'},walkBrkH:{en:'{n} min walk: the chain breaks',zh:'这段路 {n} 分钟：连击会断'},walkBrkT:{en:'Your ×{c} chain ends on the way to {p}. The next moment there starts at ×1.',zh:'去{p}的路上，×{c} 连击就断了。那边的下一刻从 ×1 开始。'},walkBrkSameH:{en:'{p} is the same feeling: the chain breaks',zh:'{p}是同一种感觉：连击会断'},walkBrkLateH:{en:'By the time you reach {p} the chain has run out',zh:'走到{p}时，连击已经断了'},walkBrkTS:{en:'{p} is the same feeling as the last moment: savouring it there starts your ×{c} chain again at ×1 (a snap keeps it).',zh:'{p}和上一刻是同一种感觉：在那儿慢慢品，×{c} 连击会从 ×1 重来（拍一张不会断）。'},walkBrkGo:{en:'Go anyway',zh:'还是去'},walkBrkNo:{en:'Stay',zh:'不去了'},duskSkip:{en:'This skips {a} → {b} ({h} h {m} min).',zh:'这会跳过 {a} → {b}（{h} 小时 {m} 分）。'},actWaitInv:{en:'Hold: wait for {p} · till {e}',zh:'按住等{p} · 到 {e}'},phoneRowM:{en:'📱 Standup at 9:00 · throw the phone off the pier {a} {n} · {s} min left',zh:'📱 9 点要开会 · 去栈桥把手机扔进海里 {a} {n} · 还剩 {s} 分钟'},phoneShortM:{en:'📱 Throw it in at the Pier {a} {n}: +80 within {s} min, +30 after',zh:'📱 去栈桥 {a} {n} 扔手机：{s} 分钟内 +80，之后 +30'},phoneHurryM:{en:'📱 Standup in {s} min · Pier {a} {n}: too far for +80, still +30 later',zh:'📱 还有 {s} 分钟开会 · 栈桥 {a} {n}：赶不上 +80，之后扔也有 +30'},cueOrPhoneM:{en:'or 📱 Pier {a} {n} · throw the phone in · {s} min',zh:'或者 📱 去栈桥 {a} {n} 扔手机 · {s} 分钟'},cueOrPhoneHurryM:{en:'or 📱 Pier {a} {n} · {s} min to the standup: you will be late',zh:'或者 📱 栈桥 {a} {n} · 离开会 {s} 分钟：赶不上了'},homeCueM:{en:'🏮 Lanterns lit: home is {a} {n} · {s} min left',zh:'🏮 灯笼亮着：家在 {a} {n} · 还剩 {s} 分钟'},homeCueHurryM:{en:'🏮 Hurry! Home is {a} {n}, about {w} min on foot · only {s} min of lantern light left',zh:'🏮 快走！家在 {a} {n}，要走约 {w} 分钟 · 灯笼只剩 {s} 分钟'},tDuskM:{en:'🌇 Head home now: {a} {n}, about {w} min on foot · lanterns out in {s} min',zh:'🌇 该往回走了：家在 {a} {n}，要走约 {w} 分钟 · 灯笼 {s} 分钟后熄灭'},pkSlow:{en:'Hold to savour · +{p}',zh:'按住慢慢品 · +{p}'},pkSnap:{en:'Hold to snap a photo, go · +{p}',zh:'按住拍一张就走 · +{p}'},pkShare:{en:'Hold to bring {n} · +{p} · {n}’s quest +1',zh:'按住叫上{n} · +{p} · {n}任务 +1'},endDusk:{en:' · after dark',zh:' · 天黑了'},pcUp:{en:'chain +1 (×{n})',zh:'连击 +1（×{n}）'},pcReset:{en:'⚠ chain breaks',zh:'⚠ 连击会断'},pcStart:{en:'starts a chain',zh:'开始连击'},pcKeep:{en:'chain held',zh:'连击保持'},pcNone:{en:'no chain',zh:'不算连击'},pcArc:{en:'gold arc +20',zh:'金弧 +20'},pkHold:{en:'Hold… let go in the gold arc',zh:'按住……在金色弧线里松手'},pkHoldSnap:{en:'Hold… let go when full',zh:'按住……满了就松手'},coachPick:{en:'Hold the one you choose · let go to see how it went',zh:'按住选好的那一个 · 松手看结果'},relCancel:{en:'Cancelled · no time spent',zh:'没选 · 没花时间'},relSnap:{en:'Snapped · +{n}',zh:'拍好了 · +{n}'},relBest2:{en:'Best! +20 · +{n} in all',zh:'最佳！+20 · 共 +{n}'},toDusk:{en:'dusk in {h} h {m} min',zh:'离天黑 {h} 小时 {m} 分'},toDuskS:{en:'dusk {h}h{m}m',zh:'离天黑{h}时{m}分'},toDuskM:{en:'dusk in {m} min',zh:'离天黑 {m} 分'},toDuskNo:{en:'after dusk',zh:'天黑了'},goWalk:{en:'Go to {p} · → {e}',zh:'去{p} · → {e}'},goCloses:{en:' · be there by {c}',zh:' · 最晚 {c} 到'},goFree:{en:'Go → {p} · the walk is free',zh:'去{p} · 走路不花时间'},goLate:{en:' · ⚠ too late to keep the chain',zh:' · ⚠ 到了也续不上连击'},altWalk:{en:' · → {e}',zh:' · → {e}'},altFree:{en:' · free walk',zh:' · 走路不花时间'},goKeep:{en:' · ×{n}',zh:' · ×{n}'},goBrk:{en:' · ⚠ chain breaks',zh:' · ⚠ 连击会断'},eveCarry:{en:'Tomorrow starts at ×2',zh:'明天从 ×2 开始'},relBest:{en:'Best! +20',zh:'最佳！+20'},relEarly:{en:'A little early · +{n}',zh:'早了一点 · +{n}'},relLate:{en:'A little late · +{n}',zh:'晚了一点 · +{n}'},tBreakSense:{en:'Chain back to ×1: the same sense as the last moment ({s}). Next time pick another sense.',zh:'连击回到 ×1：和上一刻是同一种感觉（{s}）。下次换一种感觉。'},tBreakGap:{en:'Chain back to ×1: no new moment within 90 minutes of when the last one began.',zh:'连击回到 ×1：从上一刻开始品算起，90 分钟内没有品到新的时刻。'},chainEye:{en:'Chain ×2',zh:'连击 ×2'},chainH:{en:'Switch senses to keep the chain',zh:'换一种感觉，连击就涨'},chainL1:{en:'♪ sound · ✦ sight · ≈ taste · “ people · ~ quiet: the next moment of ANOTHER sense makes ×3.',zh:'♪ 听见 · ✦ 看见 · ≈ 尝到 · “ 遇见 · ~ 安静：下一刻换一种感觉，就是 ×3。'},chainL2:{en:'Same sense, or 90 min with nothing new: back to ×1.',zh:'同一种感觉，或 90 分钟没品到新的，就回到 ×1。'},chainOk:{en:'Got it',zh:'知道了'},eveInviteBy:{en:'Invitation: not opened',zh:'邀请：没打开看'},actSavourArc:{en:'Hold, and let go when the gold arc lights',zh:'按住，等金色弧线亮起再松手'},stayArc:{en:'let go inside the gold arc: best',zh:'在金色弧线里松手：最佳'},duskBrk:{en:'⚠ Chain breaks: going to dusk ends your ×{n}',zh:'⚠ 连击会断：去傍晚，×{n} 就没了'},actDriftBrk:{en:'🏮 Drift to dusk · skips about {h} h · chain breaks',zh:'🏮 去傍晚 · 跳过约 {h} 小时 · 连击会断'},chainTime:{en:'{m} min left',zh:'还剩 {m} 分'},goalChip:{en:'Today: a ×{g} chain · now ×{n}{w} · 🖼🔒',zh:'今天的目标：连击 ×{g} · 现在 ×{n}{w} · 🖼🔒'},goalDone:{en:'Today: ×{g} chain ✓ · 🖼 postcard won · tomorrow starts at ×2',zh:'今天的目标：连击 ×{g} ✓ · 🖼 明信片到手 · 明天从 ×2 开始'},eveGoalHit:{en:'Today’s goal ×{g} ✓ · +{p} and a postcard · tomorrow starts at ×2',zh:'今天的目标 ×{g} ✓ · +{p} 和一张明信片 · 明天从 ×2 开始'},eveGoalNear:{en:'Longest chain ×{b} · 1 short · try again tomorrow',zh:'最长 ×{b} · 差 1 · 明天再来'},eveGoalMiss:{en:'Longest chain ×{b} of ×{g} · try again tomorrow',zh:'最长 ×{b}（目标 ×{g}）· 明天再来'},chainHurry:{en:'only {m} min left',zh:'只剩 {m} 分'},actSavourHome:{en:'Finish it, then home · hold',zh:'品完再回家 · 按住'},stayThenHome:{en:'stand still to finish it, then Go home',zh:'站着别动品完，再回家'},actGoPhone:{en:'Go → Pier: throw the phone in',zh:'去栈桥扔手机 →'},cuePhoneMain:{en:'📱 Next stop: the Pier. Throw the phone in the sea (before 9:00 scores more)',zh:'📱 下一站：栈桥。把手机扔进海里（9 点前扔，分更多）'},actWaitBrk:{en:'Hold to wait · chain breaks at {e}',zh:'按住等待 · {e} 连击会断'},actCostBrk:{en:'⏳ +{n} min · chain breaks in {m} min',zh:'⏳ +{n} 分钟 · 再过 {m} 分钟连击会断'},tHoldCap:{en:'Stopped: in {n} min the chain breaks. Go to a moment now, or hold again to let it break.',zh:'先停一下：再过 {n} 分钟连击会断。现在去品下一刻，或者再按住，让它断。'},actBake:{en:'Hear {p} out',zh:'听{p}说 →'},tBakeAway:{en:'{p} waits for your answer at the bakery {a}',zh:'{p}在面包房等你回话 {a}'},tWaited:{en:'⏳ +{n} min waited · the moment began, now savour it',zh:'⏳ 等了 {n} 分钟 · 这一刻开始了，接着品'},tWaitedM:{en:'⏳ +{n} min waited · the moment began: pick a way',zh:'⏳ 等了 {n} 分钟 · 这一刻开始了：选一种品法'},tChainOver:{en:'The chain ran out: 90 min since the last moment began. The next one starts at ×1.',zh:'连击断了：从上一刻开始品算起已过 90 分钟。下一刻从 ×1 开始。'},ffPlus:{en:'+{n} min',zh:'+{n} 分'},cueInv:{en:'{p}: be there by {c} {a}',zh:'{p}：最晚 {c} 到 {a}'},goInv:{en:' · {p}: be there by {c}',zh:' · {p}：最晚 {c} 到'},jGoal:{en:'★3: three senses by sunset',zh:'★3：日落前收齐 3 种感觉'},jSnap:{en:'Too quick: only a slow savour counts',zh:'太快了：慢慢品才算'},jDone:{en:'All three senses: ★3!',zh:'3 种感觉收齐了：★3！'},jMiss:{en:'★3 still needed: {s}',zh:'还差 {s}'},jDetour:{en:'{g} off the usual way: {p}, by {c}',zh:'{g} 不在顺路上：{p}，{c} 前'},jNext:{en:'Tomorrow is harder: a ×3 chain to aim for',zh:'明天更难：要连起 ×3 的连击'},ffPlusH:{en:'+{h} h',zh:'+{h} 小时'},ffPlusHM:{en:'+{h} h {m} min',zh:'+{h} 小时 {m} 分'},coachTile:{en:'You can also tap a place on the map to walk there',zh:'也可以点地图上的地方走过去'},ffLabel:{en:'time ×{n}',zh:'时间 ×{n}'},coachLetGo:{en:'Let go now: inside the gold arc a moment is at its best',zh:'现在松手：在金色弧线里松手，正是最好的时候'},tBest:{en:'✦ At its best · +{p} best · saved {n} min',zh:'✦ 正是时候 · +{p} 最佳 · 省 {n} 分钟'},tSlip:{en:'Let go before the gold arc: the moment slipped back a little',zh:'还没到金色弧线就松手：这一刻退回去了一点'},actBreak:{en:'Hold to savour · same sense: chain restarts',zh:'按住慢慢品 · 同一种感觉：连击重来'},cueHomeFirst:{en:'🏠 Heading home: tap Go home',zh:'🏠 该回家了：点「回家」'},cueOrFirst:{en:'or first: {p} {a}',zh:'或者先去{p} {a}'},stayHome:{en:'stand still to finish it · Go home leaves it',zh:'站着别动就能品完 · 点「回家」就离开'},stayBreak:{en:'same sense as last: the chain restarts after this',zh:'和上一刻同一种感觉：品完连击重来'},tTileTip:{en:'You can also tap any place on the map to walk there.',zh:'也可以点地图上的地方，直接走过去。'},tWaitTip:{en:'No moment here: holding only lets time pass. On a moment, holding savours it.',zh:'这里没有可品的时刻：按住只是让时间流过。站在时刻上按住，才是慢慢品。'},tCostWait:{en:'⏳ +{n} min passed (nothing to savour here)',zh:'⏳ 过去了 {n} 分钟（这里没有可品的）'},eveFest:{en:'{q}: day {d} · {n}',zh:'{q}：第 {d} 天 · {n}'},eveZone:{en:'{z} opens on day {d} · {n}',zh:'{z}第 {d} 天开放 · {n}'},inDays:{en:'in {n} days',zh:'还有 {n} 天'},inDay1:{en:'tomorrow',zh:'就是明天'},
  bakeEye:{en:'Ada’s first loaves',zh:'阿朵的第一炉面包'},
  bakeL1:{en:'Ada slides a tray out of the oven and the whole shop sighs.',zh:'阿朵把一盘面包从炉里拉出来，整间店都叹了口气。'},
  bakeL2:{en:'“The first one is always ugly,” she says, and hands it to you anyway.',zh:'“第一炉总是丑的，”她说着，还是塞给你一个。'},
  bakeL3:{en:'“Stay and knead the next batch with me? Or take it warm and go and see the sea.”',zh:'“留下来和我揉下一炉？还是趁热拿着，去看海。”'},
  bakeKnead:{en:'🙌 Knead the next batch',zh:'🙌 揉下一炉'},bakeCost:{en:'Kneading: {a} to {b}',zh:'揉一炉：{a} 到 {b}'},bakeLose:{en:'you miss {l}',zh:'会错过{l}'},bakeLoseSome:{en:'you miss a moment',zh:'会错过一个时刻'},bakeSafe:{en:'nothing else closes',zh:'不会错过别的时刻'},bakePhone:{en:'too late for the phone by 9:00',zh:'会赶不上 9 点前扔手机'},bakeTake:{en:'🥖 Take it warm and go',zh:'🥖 趁热拿着就走'},
  tKnead:{en:'Your loaf comes out lopsided. Ada puts it in the window anyway. +30',zh:'你揉的那个歪歪扭扭，阿朵还是把它摆进了橱窗。+30'},
  tTake:{en:'Warm bread in your pocket. The sea is that way. +10',zh:'口袋里揣着热面包，海就在那边。+10'},
  eveKnead:{en:'Your lopsided loaf sits in Ada’s window',zh:'你那个歪面包摆在阿朵的橱窗里'},eveTake:{en:'You ate Ada’s first loaf by the sea',zh:'你在海边吃掉了阿朵的第一炉面包'},
  cueOrPhoneHurry:{en:'or 📱 Pier {a} {n} · {s} s to the standup: you will be late',zh:'或者 📱 栈桥 {a} {n} · 离开会 {s} 秒：赶不上了'},
  quiet:{en:'Quiet for now. Wander, or sit and gaze.',zh:'这会儿很安静。随便走走，或者坐下看看。'},
  homeCue:{en:'🏮 Lanterns lit: home is {a} {n} · about {s} s left',zh:'🏮 灯笼亮着：家在 {a} {n} · 还剩约 {s} 秒'},
  homeCueHurry:{en:'🏮 Hurry! Home is {a} {n}, about {w} s on foot · only {s} s of lantern light left',zh:'🏮 快走！家在 {a} {n}，要走约 {w} 秒 · 灯笼只剩约 {s} 秒'},
  tDusk:{en:'🌇 Head home now: {a} {n}, about {w} s on foot · lanterns out in about {s} s',zh:'🌇 该往回走了：家在 {a} {n}，要走约 {w} 秒 · 灯笼约 {s} 秒后熄灭'},
  homeCueOut:{en:'🌙 Lanterns out. Home is {a} {n}, slow going',zh:'🌙 灯笼灭了。家在 {a} {n}，走得慢'},homeCueOut3:{en:'🌙 Lanterns out. Home is {a} {n}',zh:'🌙 灯笼灭了。家在 {a} {n}'},
  tiles:{en:'{n} tiles',zh:'{n} 格'},tile1:{en:'1 tile',zh:'1 格'},
  // hints
  hint1:{en:'Follow a cue: walk with the arrow keys.',zh:'跟着线索走：用方向键走路。'},
  hint1t:{en:'Follow a cue: tap Go, or tap the map.',zh:'跟着线索走：点「去」，或点地图。'},
  hint2:{en:'Stand still on it to savour. Hold the button to let time pass.',zh:'站在那儿别动就能品味。按住按钮，时间会流过去。'},
  hint3:{en:'Home while the lanterns are lit (about an hour and a half after sunset), with at least two moments savoured.',zh:'趁灯笼亮着回家（日落后约一个半小时），今天至少品味过两个时刻。'},hint3e:{en:'Home under the lanterns, with two moments savoured.',zh:'灯笼下回家，今天品味过两个时刻。'},tHomeShort:{en:'Home under the lanterns, but {k} today: no lantern bonus (savour {need})',zh:'踩着灯笼光到家，可今天只品味了 {n} 个：没有灯笼奖励（要 {need} 个）'},
  eveMore:{en:'The day in full',zh:'今天的细节'},hintClose:{en:'Hide tip',zh:'收起提示'},
  // invite
  inviteTitle:{en:'An invitation',zh:'一份邀请'},inviteYes:{en:'I’ll try',zh:'我去看看'},inviteNo:{en:'Maybe not',zh:'再说吧'},
  inviteWhen:{en:'{p} · {w}',zh:'{p} · {w}'},pod0:{en:'at dawn',zh:'清晨'},pod1:{en:'this morning',zh:'上午'},pod2:{en:'around noon',zh:'中午'},pod3:{en:'this afternoon',zh:'下午'},pod4:{en:'toward evening',zh:'傍晚'},inviteChip:{en:'Invite',zh:'邀请'},inviteDoneChip:{en:'Invitation done',zh:'邀请完成'},
  inviteNote:{en:'Going is optional. Stand there for a while in that time.',zh:'去不去都行。那段时间在那儿待一会儿就好。'},
  inviteGoal:{en:'Be there and stay a little.',zh:'到那里待一会儿。'},
  rw_zone:{en:'Opens {z}',zh:'开放：{z}'},rw_gear:{en:'Gives {g}',zh:'送你：{g}'},rw_postcard:{en:'A postcard',zh:'一张明信片'},rw_favour:{en:'A favour',zh:'一个人情'},rw_reveal:{en:'Shows you a hidden way',zh:'带你发现一条隐藏的路'},rw_secret:{en:'Shares a secret moment',zh:'分享一个秘密时刻'},
  // toasts
  tSavoured:{en:'★ {m} +{p}',zh:'★ {m} +{p}'},tDaySense:{en:'Today’s sense: {s} · its moments pay ×2',zh:'今天的感觉：{s} · 这类时刻 ×2'},tDayX2:{en:'today ×2',zh:'今日 ×2'},tagDay:{en:'×2 today',zh:'今日 ×2'},tWalkedHome:{en:'🏮 Late now. The lanterns light your way home.',zh:'🏮 夜深了，灯笼照你回到家。'},tCombo:{en:'×{n} combo',zh:'连击 ×{n}'},chain:{en:'×{n}: next within {m} min, not {g}',zh:'{m} 分钟内换种感觉 → ×{n}（{g}不算）'},chainOn:{en:'×{n} chain kept',zh:'连击保持 ×{n}'},tComboGap:{en:'Over an hour and a half since your last moment: the combo starts over. Start the next one sooner to chain it.',zh:'离上一个时刻超过一个半小时，连击重新开始。下一个早点开始，才能连起来。'},tComboTip:{en:'Same sense again: the combo starts over. Follow a different sense next to chain it.',zh:'又是同一种感觉，连击重新开始。下一个换一种感觉，才能连起来。'},tNew:{en:'new',zh:'新'},
  tLost:{en:'You walked away from {m}',zh:'你走开了，错过了{m}'},aMoment:{en:'the moment',zh:'那个时刻'},
  tMeet:{en:'🤝 You met {p}',zh:'🤝 遇见了{p}'},tInviteDone:{en:'💬 {p}: so glad you came!',zh:'💬 {p}：你来啦，真好！'},
  tGear:{en:'{i} New: {g}',zh:'{i} 获得：{g}'},tZone:{en:'🗺️ {z} is open',zh:'🗺️ {z}开放了'},tReveal:{en:'🗺️ A hidden way opens',zh:'🗺️ 发现了一条隐藏的路'},
  tFavour:{en:'🎁 {f}',zh:'🎁 {f}'},tPostcard:{en:'💌 A postcard!',zh:'💌 一张明信片！'},
  tSunset:{en:'🏮 Sunset. The lanterns are lit: get home before they go out.',zh:'🏮 日落了，灯笼亮起来了：趁它们还亮着回家吧。'},
  tOut:{en:'🌙 The lanterns are out. Walking is slow now.',zh:'🌙 灯笼灭了，走路慢下来了。'},tOut3:{en:'🌙 The lanterns are out.',zh:'🌙 灯笼灭了。'},
  tHomeLantern:{en:'🏮 Home under the lanterns +30',zh:'🏮 踩着灯笼光到家 +30'},
  tHome:{en:'🏠 Home. Rest, or head out again.',zh:'🏠 到家了。歇会儿，或者再出去走走。'},
  tCue:{en:'{g} {h}',zh:'{g} {h}'},
  loadError:{en:'Something went wrong. Reload to continue.',zh:'出了点问题，刷新一下就好。'},
  // evening
  eveTitle:{en:'Evening · day {d}',zh:'傍晚 · 第 {d} 天'},storyNext:{en:'Tap for the next line',zh:'点一下看下一句'},storyMore:{en:'Continue ▸',zh:'继续 ▸'},storyCh:{en:'Chapter {n} · {c}',zh:'第 {n} 章 · {c}'},storyMorning:{en:'Morning · day {d}',zh:'早晨 · 第 {d} 天'},
  eveHomeL:{en:'Home under the lanterns ✓',zh:'踩着灯笼光到家 ✓'},eveHomeNo:{en:'Not home under the lanterns ✗',zh:'没赶上灯笼光 ✗'},eveHomeShort:{en:'Home under the lanterns, but no bonus: savour {n} moments first',zh:'踩着灯笼光到家，但没有奖励：先品味 {n} 个时刻'},
  eveLate:{en:'The night caught you out. You doze off where you are.',zh:'夜深了，你就地打了个盹。'},
  points:{en:'points',zh:'分'},eveSavoured:{en:'Savoured today',zh:'今天品味到的'},eveNone:{en:'Nothing savoured today. Tomorrow smells different.',zh:'今天什么也没品到。明天的味道会不一样。'},
  // the work phone (PA 01:18, one core-loop change): day 1's felt goal with a clock and a cost
  phoneBuzz:{en:'📱 Bzz. Your old boss: “Quick standup at 9:00?” The pier is {a} {n}.',zh:'📱 嗡——前老板：“9 点开个短会？”栈桥在 {a} {n}。'},
  phoneRow:{en:'📱 Standup at 9:00 · throw the phone off the pier {a} {n} · about {s} s',zh:'📱 9 点要开会 · 去栈桥把手机扔进海里 {a} {n} · 还剩约 {s} 秒'},
  phoneLate:{en:'📱 Still buzzing · the pier is {a} {n}',zh:'📱 手机还在震 · 栈桥在 {a} {n}'},
  phoneShort:{en:'📱 Throw it in at the Pier {a} {n}: +80 within {s} s, +30 after',zh:'📱 去栈桥 {a} {n} 扔手机：{s} 秒内 +80，之后 +30'},phoneHurry:{en:'📱 Standup in {s} s · Pier {a} {n}: too far for +80, still +30 later',zh:'📱 还有 {s} 秒开会 · 栈桥 {a} {n}：赶不上 +80，之后扔也有 +30'},
  cueOrPhone:{en:'or 📱 Pier {a} {n} · throw the phone in · {s} s',zh:'或者 📱 栈桥 {a} {n} · 把手机扔进海里 · {s} 秒'},cueOrPhoneLate:{en:'or 📱 Pier {a} {n} · throw the phone in',zh:'或者 📱 栈桥 {a} {n} · 把手机扔进海里'},
  phoneGone:{en:'📱 Splash. The phone sinks mid-buzz. Nobody can reach you now. +{p}',zh:'📱 扑通。手机还在震就沉下去了。再也没人找得到你。+{p}'},
  phone9:{en:'📱 9:00. The standup started without you. It always could.',zh:'📱 9 点了。会照样开了，没有你也行。一直都行。'},
  phoneAgain:{en:'📱 Bzz… “Are you there?”',zh:'📱 嗡……“在吗？”'},
  evePhoneOk:{en:'Phone: in the sea ✓',zh:'手机：扔进海里了 ✓'},evePhoneNo:{en:'Phone: still buzzing ✗ · from tonight it sleeps in a drawer',zh:'手机：还在震 ✗ · 今晚起它就睡在抽屉里'},
  eveCombo:{en:'Best combo ×{n}',zh:'最佳连击 ×{n}'},eveInviteOk:{en:'Invitation: you went ✓',zh:'邀请：去了 ✓'},eveInviteNo:{en:'Invitation: not today',zh:'邀请：今天没去'},
  eveTomorrow:{en:'Tomorrow’s cues: {n}',zh:'明天的线索：{n} 条'},eveTom3:{en:'Tomorrow, worth getting up for',zh:'明天值得早起的'},tomNew:{en:'❔ something new',zh:'❔ 没见过的'},eveTomorrowSub:{en:'What you saw but skipped will call you back, earlier and stronger.',zh:'看见了却没去的，明天会更早、更浓地召唤你。'},
  evePostcard:{en:'A postcard for the journal',zh:'一张明信片收进手记'},nextDay:{en:'On to Day {d}',zh:'去第 {d} 天'},
  // journal
  jTitle:{en:'Journal',zh:'手记'},jMoments:{en:'Moments',zh:'小时刻'},jPeople:{en:'People',zh:'镇上的人'},jGear:{en:'Gear',zh:'装备'},jPostcards:{en:'Postcards',zh:'明信片'},
  jDays:{en:'Days',zh:'天数'},jBest:{en:'Best day',zh:'最佳'},jFound:{en:'Moments',zh:'小时刻'},jPcs:{en:'Postcards',zh:'明信片'},
  jMoreHints:{en:'Show {n} more clues',zh:'再看 {n} 条线索'},jFewer:{en:'Fewer clues',zh:'收起线索'},
  jFirst:{en:'day {d}',zh:'第 {d} 天'},jRare:{en:'rare',zh:'稀有'},jTimes:{en:'×{n}',zh:'×{n}'},
  jMet:{en:'Met {n}/{m}',zh:'见过 {n}/{m} 次'},jUsually:{en:'Usually: {s}',zh:'常在：{s}'},
  jNoGear:{en:'Not found yet',zh:'还没找到'},jGearFrom:{en:'Comes from: {h}',zh:'来自：{h}'},jGearPerson:{en:'A gift from {p}',zh:'{p}送的'},
  jNoPostcards:{en:'Savour 5 moments in a day and get home under the lanterns to earn a postcard. Some invitations give one too.',zh:'一天品味 5 个时刻，再踩着灯笼光回家，就能得到明信片。有些邀请也会送。'},
  jPostcard:{en:'Day {d} · {n} moments',zh:'第 {d} 天 · {n} 个小时刻'},postcardFrom:{en:'A POSTCARD FROM THE SEASIDE',zh:'来自海边小镇的明信片'},
};
const wdName=w=>{const a=T.wd[lang()]||T.wd.en;return a[((w%7)+7)%7]};
const hm=m=>{m=Math.floor(+m||0);const d=((m%1440)+1440)%1440;return Math.floor(d/60)+':'+String(d%60).padStart(2,'0')};

/* ---------- world data ---------- */
let map=null;try{map=MAP.create()}catch(e){root.innerHTML='<p class="lw-loading">'+esc(t('loadError'))+'</p>';return {}}
const MOMENTS=arr(MO.MOMENTS||(typeof MO.all==='function'?MO.all():[]));
const MOM={};MOMENTS.forEach(m=>{if(m&&m.id)MOM[m.id]=m});
const GEAR=arr(W.gear),PEOPLE=arr(W.people);
const gearById=id=>GEAR.find(g=>g.id===id)||null;
const personById=id=>PEOPLE.find(p=>p.id===id)||null;
// quest pieces: Ada's and Iris's are things (lavender, cream, colours), only Tam's are places
const QUNIT={tam_quiet:{one:{en:'place',zh:'处'},many:{en:'places',zh:'处'}}},QUNIT0={one:{en:'thing',zh:'样'},many:{en:'things',zh:'样'}};
const qUnit=(id,many)=>tr((QUNIT[id]||QUNIT0)[many?'many':'one']);
const SHORT={baker:{en:'Ada',zh:'阿朵'},postman:{en:'Mr. Lu',zh:'老陆'},fisherman:{en:'Old Tam',zh:'老谭'},painter:{en:'Iris',zh:'艾芮'},ferry:{en:'Bo',zh:'阿波'},keeper:{en:'Grandma Hale',zh:'海奶奶'}};
const placeById=id=>map.places&&map.places[id]||null;
// An invitation names a time of day, never a clock window (no timetables).
// Same thresholds as the engine's invitation text (stroll.js timeWord), keyed on the window start.
const partOfDay=m=>m<420?0:m<690?1:m<810?2:m<1020?3:4;
const tileAt=(x,y)=>x>=0&&y>=0&&x<map.w&&y<map.h?map.tiles[y*map.w+x]:null;
const zoneById=id=>arr(map.zones).find(z=>z.id===id)||null;
const favourById=id=>W.favours&&W.favours[id]||null;

/* ---------- storage (own keys; meta.js keeps the old game's keys) ---------- */
const store={
  read(k){try{const r=localStorage.getItem(k);return r?JSON.parse(r):null}catch(_){return null}},
  write(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true}catch(_){return false}},
  remove(k){try{localStorage.removeItem(k)}catch(_){}}
};
const isObj=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
const validP=p=>isObj(p)&&Number.isFinite(p.dayIndex)&&p.dayIndex>=0&&typeof p.fog==='string'&&isObj(p.moments);
const validS=(s,p)=>isObj(s)&&isObj(s.ctx)&&isObj(s.pos)&&Number.isFinite(s.t)&&p&&(s.dayIndex!=null?s.dayIndex:s.ctx.dayIndex)===p.dayIndex;
const seedOf=()=>{try{return META.seed?META.seed():20261221}catch(_){return 20261221}};

/* ---------- state ---------- */
let P=null,S=null,view='title',jTab='moments',modal=null,eve=null;
let U={hints:{},eve:null};
const jOpen=new Set();
let lastSave=0,lastFrame=0,raf=0,dirty=true;
function persist(){if(P)store.write(PKEY,P);if(S&&!S.ended)store.write(SKEY,S);store.write(UKEY,U);lastSave=performance.now()}
/* cue sounds: each sense has its own note, played through the studio audio (no new dependency) */
const SENSE_NOTE={taste:392,sound:523.25,sight:659.25,people:440,quiet:349.23};
let lastTone=0;
function tone(freqs,gap,force){const n=performance.now();if(!force&&n-lastTone<900)return;lastTone=n;const A=G.MorrowwishAudio;if(!A||!A.note)return;
  freqs.forEach((f,i)=>setTimeout(()=>{try{A.note(f)}catch(_){}},i*(gap||120)))}
const senseOf=id=>(MOM[id]&&MOM[id].sense)||'sight';
function sfx(kind){try{G.MorrowwishAudio&&G.MorrowwishAudio.effect&&G.MorrowwishAudio.effect(kind)}catch(_){}}
function boot(){loadSlots();
  EMOJI=emojiOk();if(!EMOJI){Object.assign(CUE_GLYPH,TEXT_GLYPH);document.documentElement.classList.add('nz-noemoji')}
  const u=store.read(UKEY);if(isObj(u))U=Object.assign({hints:{},eve:null},u);if(!isObj(U.hints))U.hints={};
  const p=store.read(PKEY);P=validP(p)?p:null;
  if(P){const s=store.read(SKEY);S=validS(s,P)&&!s.ended?s:null;}
  if(P&&S){view='game';if(quitDue())modal={type:P.quit.started?'quit':'stake'}}
  else if(P&&U.eve&&U.eve.day===P.dayIndex-1){eve=U.eve;modal={type:'evening'}}
}
/* Day 0 · Quit Day (fights.js): P.quit is the real Day 0 (fresh games); P.quitMem is the Journal replay (old saves, or a replay) */
function newQuit(flash){return {won:[],bp:0,loss:{},assist:{},done:false,started:false,flash:!!flash}}
const quitDue=()=>!!(G.LongWayFights&&P&&isObj(P.quit)&&!P.quit.done);
const quitOld=()=>!!(G.LongWayFights&&P&&!isObj(P.quit)&&!(isObj(P.quitMem)&&P.quitMem.done));
function runQuit(){const F=G.LongWayFights;if(!F||F.active()||!modal||modal.type!=='quit'||!P)return;
  const key=modal.mem?'quitMem':'quit';if(!isObj(P[key]))return;
  F.start({lang,readMs,storySteps,esc,state:P[key],save:s=>{P[key]=s;persist()},
    done:()=>{if(key==='quitMem'){modal=null;view='journal';render()}else closeModal()},
    rest:()=>{modal=null;view='title';render()}})}
function startGame(){
  const fresh=!P; // tt-story F1 (scorer A): a fresh day 1 opens on the stake card
  if(!P){P=ST.newGame(seedOf());if(G.LongWayFights)P.quit=newQuit(false)}
  if(!S)S=ST.newDay(P);
  view='game';modal=fresh&&G.LongWayStory&&G.LongWayStory.arcLines?{type:'stake'}:quitDue()?{type:P.quit.started?'quit':'stake'}:null;eve=null;U.eve=null;persist();render();
}
function wipe(){store.remove(PKEY);store.remove(SKEY);U={hints:{},eve:null};store.write(UKEY,U);P=null;S=null;modal=null;eve=null;view='title';render()}

/* ---------- engine helpers (tolerant of small API differences) ---------- */
function vw(){let v=null;try{v=ST.view(S,P)}catch(_){}v=v||{};
  return {t:v.t!=null?v.t:S.t,pos:v.pos||S.pos,moving:v.moving!=null?!!v.moving:!!(S.stepLeft>0),progress:+v.progress||0,next:v.next||v.to||v.stepTo||v.target||S.stepTo||S.next||null,
    gazing:v.gazing!=null?!!v.gazing:!!S.gazing,savour:v.savour!==undefined?v.savour:(S.savour?{id:S.savour.id,got:S.savour.got,need:(MOM[S.savour.id]||{}).stay||40}:null),
    combo:v.combo!=null?v.combo:S.combo||0,comboLive:!!v.comboLive,comboLeft:+v.comboLeft||0,lastSense:v.lastSense||null,points:v.points!=null?v.points:S.points||0,chainGoal:+v.chainGoal||0,goalHit:!!v.goalHit,carry:!!v.carry,raw:v}}
// APPEAL 0654d558 / director line 2: every on-map direction points the true way to its target (the bearing from you,
// never the first step of the path); stepDir keeps the first step for the bump line
function cuesNow(){let l;try{l=arr(ST.cues(S,P))}catch(_){return []}const p=S&&S.pos;if(p)for(const c of l){c.stepDir=c.dir;c.dir=dir8(p,c)||c.dir}return l}
// the true offsets to a target: "← 4 ↓ 1" (columns, then rows)
function way(c){const p=S&&S.pos;if(!p||!c)return '';const dx=c.x-p.x,dy=c.y-p.y,b=[];if(dx)b.push((dx<0?'←':'→')+' '+Math.abs(dx));if(dy)b.push((dy<0?'↑':'↓')+' '+Math.abs(dy));return b.join(' ')}
function trailOf(id){try{return arr(ST.trail(S,P,id,6))}catch(_){return []}}
function openZoneSet(){try{if(S&&ST.zonesToday)return new Set(arr(ST.zonesToday(S,P)));return new Set(arr(ST.openZones(P)))}catch(_){return new Set(arr(P&&P.zones).concat('town'))}}
function canEnd(){try{return !!ST.canEnd(S)}catch(_){return false}}
function isHome(){try{return !!ST.isHome(S)}catch(_){return S&&S.pos.x===map.home.x&&S.pos.y===map.home.y}}
// The walk home from here: {steps, min} in tiles and game minutes (the engine's own step costs, at least as dark as
// sunset so the estimate never flatters). Cached per tile and quarter hour; falls back to the straight-line distance.
let homeWalkK='',homeWalkV=null;
function homeWalk(v){
  const pos=v.pos,ss=(S.ctx||{}).sunset||1170,out=ss+(ST.LANTERN_MIN||90),tc=Math.max(v.t,ss);
  const k=[pos.x,pos.y,Math.floor(v.t/15),v.t>=ss?1:0,v.t>=out?1:0,arr(v.raw&&v.raw.zones).join(),arr(v.raw&&v.raw.gear).join(),arr(P&&P.revealed).length].join('|');
  if(k===homeWalkK&&homeWalkV)return homeWalkV;
  const d=Math.abs(map.home.x-pos.x)+Math.abs(map.home.y-pos.y);let r=null;
  try{if(ST.stepMinutes)r=walkPlan(map.w,map.h,(x,y)=>ST.stepMinutes(S,P,x,y,tc),pos,map.home)}catch(_){r=null}
  if(!r)r={steps:d,min:d*2.5};
  homeWalkK=k;homeWalkV=r;return r;
}
// Locked-district label: the day it opens (the engine's plan: isles day 4 via Bo's day-3 rowboat, hills day 5,
// river day 7; the evening summary's nextOpen wins when it names this district)
const ZONE_DAY={islands:4,hills:5,river:7};
function zoneHow(id){
  const today=(P&&Number.isFinite(P.dayIndex)?P.dayIndex:0)+1,nx=S&&S.summary&&S.summary.nextOpen;
  const d=nx&&nx.zone===id&&nx.day?nx.day:ZONE_DAY[id];
  if(id==='islands'&&today>=(d||4))return t('z_islandsBoat');
  if(d&&today<d)return fmt('z_'+id,{d});
  return t('z_other');
}
const msPerMin=()=>+ST.REAL_MS_PER_MIN||20000/60;
const fogged=(x,y)=>{const f=P&&P.fog;return typeof f==='string'&&f.length===map.w*map.h?f.charAt(y*map.w+x)!=='1':false};
function mName(id){const m=MOM[id];return m?(m.icon||'★')+' '+tr(m.name):''}
function personName(id){const p=personById(id);return p?(p.icon||'🙂')+' '+tr(p.name):id}
function grantText(g){
  if(!g)return '';
  if(typeof g==='string'){if(gearById(g))g={gear:g};else if(zoneById(g))g={zone:g};else return ''}
  if(g.gear){const x=gearById(g.gear);return fmt(g.tomorrow?'tGearTomorrow':'tGear',{i:x&&x.icon||'🎁',g:x?tr(x.name):g.gear})}
  if(g.zone){const z=zoneById(g.zone);return fmt('tZone',{z:z?tr(z.name):g.zone})}
  if(g.reveal)return t('tReveal');
  if(g.postcard)return t('tPostcard');
  if(g.favour){const f=favourById(g.favour);return fmt('tFavour',{f:f?(f.icon||'')+' '+tr(f.name):(g.favour==='boat'?'⛵ '+(lang()==='zh'?'今天坐船去小岛':'A boat ride to the isles today'):tr(g.text)||g.favour)})}
  if(g.unlockMoment)return lang()==='zh'?'✨ 有新的小时刻可以去找了':'✨ A new moment is possible';
  if(g.text)return tr(g.text);
  return '';
}
function rewardText(r){
  if(!r)return '';
  if(r.zone){const z=zoneById(r.zone);return fmt('rw_zone',{z:z?tr(z.name):r.zone})}
  if(r.gear){const g=gearById(r.gear);return fmt('rw_gear',{g:g?(g.icon||'')+' '+tr(g.name):r.gear})}
  if(r.postcard)return t('rw_postcard');
  if(r.favour)return t('rw_favour');
  if(r.reveal)return t('rw_reveal');
  if(r.unlockMoment)return t('rw_secret');
  return '';
}

/* ---------- toasts: a column under the HUD, two at a time, the rest wait ---------- */
const toastQ=[];let toastLive=0;
/* tt-10 bar B (PLAN.md, jxianhua 21:38 PST): while playing, one short line says what to do now: a play text keeps its first
   part, never scoring arithmetic, and at most 20 Han characters (12 English words). The full rules stay on the result card. */
const ARITH=/[+＋]\s?\d|×\s?\d|\d+\s?秒内|within \d+\s?s|\d+ s,|\bgold arc\b|金弧|◑|◔|→\s?\d+:\d\d/;
function hanN(x){return (String(x).match(/[\u4e00-\u9fff]/g)||[]).length}
/* tt-14: a part that is only points ("+30") or an empty gated part ("连击" off) never leaves a bare 「新」 or a dangling 「·」;
   the moment name stays and a trailing 「新」/new tag rides along when it fits. */
const LEAN_PTS=/\s*[+＋]\s?\d+(?!\d|\s?(分|min|小时|h\b|秒|s\b))/g,LEAN_TAG=/^(新|new)$/i,LEAN_SEP=q=>q.replace(/^([·|]\s?)+/,'').replace(/(\s?[·|])+$/,'').trim();
function lean(x){let o=LEAN_SEP(String(x||'').replace(/\s+/g,' ').trim());if(!o)return o;
  const parts=o.split(/\s[·|]\s/).map(LEAN_SEP).filter(Boolean).map(q=>{const q2=q.replace(LEAN_PTS,'').trim();return /[\u4e00-\u9fffA-Za-z]{2}/.test(q2)?q2:q}),keep=parts.filter(q=>!ARITH.test(q)),tag=keep.length>1&&LEAN_TAG.test(keep[keep.length-1])?keep.pop():'';o=(keep[0]||parts[0]||o).trim();{const o2=o.replace(LEAN_PTS,'').replace(/^×\s?\d+\s*[:：]\s*/,'').trim();if(/[\u4e00-\u9fffA-Za-z]{2}/.test(o2))o=o2}if(/\d+\s?秒内|within \d+\s?s/.test(o)){const h=o.split(/[：:，,]/)[0].trim();if(h)o=h}
  if(lang()==='zh'){if(hanN(o)>20){const m=o.match(/^[^。！？]*[。！？]/);if(m&&hanN(m[0])<=20&&hanN(m[0])>=4)o=m[0];else{const c=o.match(/^[^，；：]*[，；：]/);if(c&&hanN(c[0])<=20&&hanN(c[0])>=4)o=c[0].replace(/[，；：]$/,'');else{let n=0,r='';for(const ch of o){if(/[\u4e00-\u9fff]/.test(ch)&&++n>19)break;r+=ch}o=r+'…'}}}}
  else{const wn=x=>x.split(/\s+/).filter(w=>/[A-Za-z]/.test(w)).length;if(wn(o)>12){const m=o.match(/^.*?[.!?](\s|$)/);if(m&&wn(m[0])>=2)o=m[0].trim()}const w=o.split(/\s+/);let n=0,r=[];for(const q of w){if(/[A-Za-z]/.test(q)&&++n>12)break;r.push(q)}if(r.length<w.length)o=r.join(' ')+'…'}
  if(tag&&o!==tag&&!/…$/.test(o)&&(lang()!=='zh'||hanN(o)+hanN(tag)<=20))o+=' · '+tag;
  return o}
function toast(text,cls,fixed,now,ok,fn){if(!toastRoot||!text)return;if(view==='game')text=lean(text);
  // now: an answer to the player's own input (a bump, a chip tap) shows at once, taking the oldest slot
  if(now){toastQ.unshift({text,cls,fixed:!!fixed,now:true});const old=toastRoot.querySelector(phoneUI()?'.lw-toast:not(.out)':'.lw-toast:not(.out):not(.fixed)');if(old&&toastLive>=(innerHeight<700||phoneUI()?1:2)){if((old._seen||0)<(old._need||0)&&old._q)toastQ.splice(1,0,old._q);old._gone=true;old.remove();toastLive=Math.max(0,toastLive-1)}}
  else{if(toastQ.some(q=>q.text===text)||ruleBack.some(q=>q.text===text)||[...toastRoot.querySelectorAll('.lw-toast:not(.out)')].some(e=>e._q&&e._q.text===text))return;toastQ.push({text,cls,fixed:!!fixed,ok,fn})} /* pace: no repeat of a toast already waiting or showing */while(toastQ.length>4){const i=toastQ.findIndex((q,j)=>!(now&&j===0)&&!q.fixed&&!/^(sunset|warn|catch)$/.test(q.cls||'')); /* pace row 7: a result (catch) is never dropped */if(i<0)break;toastQ.splice(i,1)}pumpToasts()}
let lineSteer='';
// pace (SPEC-human-pace A3): text that hides on its own stays max(2.5 s, 1 s + Han/6 s) in zh, max(2.5 s, 1 s + words/3 s) in en;
// a toast's clock only runs while it is on screen (not under a card, not set aside by leanSlot, not in a hidden tab)
function readMs(x){const s=String(x||''),han=(s.match(/[\u4e00-\u9fff]/g)||[]).length;if(han)return Math.max(2500,1000+han/6*1000);const w=s.split(/\s+/).filter(q=>/[A-Za-z0-9]/.test(q)).length;return Math.max(2500,1000+w/3*1000)}
const PACE_GAP=600; // A5: after a card closes, nothing new for 0.6 s
let closedAt=0,gapT=0,actAt=0,ruleBack=[];['pointerdown','touchstart','mousedown','keydown'].forEach(k=>document.addEventListener(k,()=>{actAt=performance.now()},{passive:true,capture:true}));document.addEventListener('click',e=>{if(!e.detail)actAt=performance.now()},{passive:true,capture:true}); /* pace C1 */
const ruleToast=c=>/^(hint|warn|sunset)$/.test(c||'');function inGap(){return performance.now()-closedAt<PACE_GAP}
function afterGap(f){const w=PACE_GAP-(performance.now()-closedAt);if(w>0){setTimeout(f,w+20);return true}return false}
// a toast in the cue-line slot keeps the steering (arrow and tiles, or the savour bar) visible on its right
function steerToast(){if(!toastRoot||!toastRoot.classList.contains('inline'))return;const txt=EMOJI?lineSteer:deEmoji(lineSteer);
  toastRoot.querySelectorAll('.nz-tsteer').forEach(e=>{if(e.textContent!==txt)e.textContent=txt;e.hidden=!txt})}
function toastInline(){return false}
function placeToasts(){
  if(!toastRoot)return;
  // tt-8 (D en 021): a toast that gives directions recomputes them from where you stand now
  // a toast with fixed arrows goes once you have moved (it would point the wrong way)
  toastRoot.querySelectorAll('.nz-ttext').forEach(x=>{if(x._at&&S&&S.pos&&x._at!==S.pos.x+','+S.pos.y){const t0=x.parentNode;if(t0&&!t0.classList.contains('out'))t0.classList.add('out')}});
  toastRoot.querySelectorAll('.nz-ttext').forEach(x=>{if(!x._fn)return;let v='';try{v=x._fn()}catch(_){v=''}if(!EMOJI)v=deEmoji(v);if(v&&x.textContent!==v)x.textContent=v});const cue=null; // scorer F r3: toasts never cover the cue line; they sit at the top of the map
  const vEl=document.getElementById('nzView');
  if(vEl&&vEl.getBoundingClientRect().height>0){const r=vEl.getBoundingClientRect();toastRoot.classList.remove('inline');
    // never over the walker: when it stands in the top part of the map, the toasts move to the bottom (above the tip card)
    const wk=el.walker&&el.walker.getBoundingClientRect(),th=toastRoot.offsetHeight||48,hintEl=document.getElementById('nzHint'),hb=Math.min(hintEl&&!hintEl.hidden?hintEl.getBoundingClientRect().top:r.bottom,...['nzPicks','nzCoach','nzCue'].map(id=>{const e=document.getElementById(id);if(!e||e.hidden)return 1e9;const q=e.getBoundingClientRect();return q.height?q.top:1e9}));
    if(wk&&wk.height&&wk.bottom>hb-th-12&&wk.top>r.top+th+12)toastRoot.style.top=Math.max(8,Math.round(r.top+6))+'px';
    else toastRoot.style.top=Math.round(hb-th-6)+'px';toastRoot.style.left=Math.round(r.left+r.width/2)+'px';toastRoot.style.width=Math.round(Math.min(420,r.width-12))+'px';return}
  if(cue&&cue.getBoundingClientRect().height>0){const r=cue.getBoundingClientRect();
    // leave the End button uncovered
    const eb=cue.querySelector('.nz-end'),er=eb&&eb.getBoundingClientRect(),w=er&&er.width?Math.max(120,er.left-r.left-6):r.width;
    toastRoot.classList.add('inline');toastRoot.style.top=Math.round(r.top)+'px';toastRoot.style.left=Math.round(r.left+w/2)+'px';toastRoot.style.width=Math.round(w)+'px';toastRoot.style.setProperty('--cueh',Math.round(r.height)+'px');return}
  toastRoot.classList.remove('inline');toastRoot.style.left='';toastRoot.style.width='';
  const hud=document.querySelector('.nz-hud');
  let top=8;if(hud){const r=hud.getBoundingClientRect();if(r.bottom>0)top=Math.max(8,Math.round(r.bottom+4))}
  toastRoot.style.top=top+'px';
}
function pumpToasts(){
  if(modal||view!=='game')return;
  if(inGap()){if(!gapT)gapT=setTimeout(()=>{gapT=0;pumpToasts()},PACE_GAP-(performance.now()-closedAt)+20);return}
  // director 20:33Z: one message at a time; nothing covers the map mid-walk (an answer to the player's own input still shows)
  if(S&&toastQ.length&&!toastQ[0].now&&!/^(sunset|warn)$/.test(toastQ[0].cls||'')){const co=document.getElementById('nzCoach');if(arr(S.path).length||S.step||(hintNow&&performance.now()-hintSince<10000)||(co&&!co.hidden&&co.textContent))return} // checker 02f3b693: never over a card's header or Back (tt-8: nor over the Journal)
  placeToasts();
  const cap=1; // tt-10 bar B: one toast at a time on every screen (a hidden second toast would time out unseen)
  // an answer to input gets one slot above the cap when every live toast is a one-shot it may not push out
  while(toastQ.length&&(toastLive<cap||(!phoneUI()&&toastQ[0].now&&toastLive<cap+1))){
    if(S&&!toastQ[0].now&&!/^(sunset|warn)$/.test(toastQ[0].cls||'')){const co=document.getElementById('nzCoach');if(arr(S.path).length||S.step||(hintNow&&performance.now()-hintSince<10000)||(co&&!co.hidden&&co.textContent))break}
    const {text,cls,fixed,ok,fn,now,seen}=toastQ.shift();if(ok&&!ok())continue;toastLive++;
    const el=document.createElement('div');el.className='lw-toast'+(cls?' '+cls:'')+(fixed?' fixed':'');if(now)el.dataset.now='1';el._q={text,cls,fixed,ok,fn}; /* seen is carried by clearToasts */ /* pace A3: an answer covered by a card comes back too */
    const tx=document.createElement('span');tx.className='nz-ttext';tx.textContent=EMOJI?text:deEmoji(text);el.appendChild(tx);if(fn){tx._fn=fn}else if(/[←→↑↓↖↗↘↙]/.test(text)&&S&&S.pos)tx._at=S.pos.x+','+S.pos.y
    // a fixed toast carries its own arrow, so it gets no live steering chip beside it
    if(!fixed){const sv=document.createElement('b');sv.className='nz-tsteer';el.appendChild(sv)}toastRoot.appendChild(el);leanSlot();steerToast();
    el._need=readMs(text);el._seen=Math.min(+seen||0,Math.max(0,readMs(text)-1000)); /* pace A3: time already read counts; at least 1 s more on screen */el._t=performance.now();el._born=el._t;el._rule=ruleToast(cls);
    const tk=()=>{if(el._gone||!el.isConnected)return;const n=performance.now(),on=!modal&&!document.hidden&&!el.classList.contains('nz-lean-off');if(on)el._seen+=n-el._t;el._t=n;
      if(el._seen>=el._need&&(!el._rule||actAt>el._born||pendingModal&&el._q&&(ruleBack.some(q=>q.text===el._q.text)||ruleBack.push(el._q)))){el.classList.add('out');setTimeout(()=>{el.remove();toastLive=Math.max(0,toastLive-1);pumpToasts()},350)}else setTimeout(tk,200)};setTimeout(tk,200);
  }
}

/* ---------- hints (first visit, in context) ---------- */
let hintNow=0,hintSince=0;
function showHint(n){if(U.hints[n]||P&&P.days>0&&n!==0)return;if(afterGap(()=>showHint(n)))return;
  // tt-9 (lw-tt8d T red on abd34fff3): the first tile-tap pointer gets its own moment; a tip card waits for it (it ends on a tile tap or 12 s)
  if(n!==0&&tileCoachDue&&!U.hints.tileTaught&&(performance.now()<tileCoachDue+20000||(tileCoachSince&&performance.now()-tileCoachSince<readMs(t('coachTile'))))){ /* pace A3 (review): a tile coach that is up keeps its reading time */const c0=S?arr(S.caught).length:0;setTimeout(()=>{if(n===2&&S&&arr(S.caught).length>c0)return;showHint(n)},1500);return} /* failsafe: never waits more than 20 s */if((n===1||n===2)&&tutOn())return;if(hintNow===n)return;hintNow=n;hintSince=performance.now();renderHint()}
function doneHint(n){if(!n)return;U.hints[n]=1;if(hintNow===n){hintNow=0;renderHint()}store.write(UKEY,U)}
function hintText(n){return n===1?t(touchy()||innerWidth<800?'hint1t':'hint1'):n===3&&S&&S.dayIndex<=1?t('hint3e'):t('hint'+n)}
function renderHint(){const el=document.getElementById('nzHint');if(!el)return;
  if(!hintNow){el.hidden=true;el.innerHTML='';return}
  // tt-9 (lw-tt8d M red on abd34fff3): one message at a time: a live hint toast goes back to the queue while the tip card shows
  if(toastRoot)[...toastRoot.querySelectorAll('.lw-toast:not(.out):not([data-now])')].reverse().forEach(e=>{if(!e._q||/^(sunset|warn)$/.test(e._q.cls||''))return;e._gone=true;e.remove();toastLive=Math.max(0,toastLive-1);toastQ.unshift(e._q)});
  el.hidden=false;el.innerHTML='<p>'+glyph('💡 ','')+esc(lean(hintText(hintNow)))+'</p><button type="button" class="lw-btn small" data-act="hintClose" aria-label="'+esc(t('hintClose'))+'">✕</button>';}

/* ---------- the map view ---------- */
let camTX=null,camTY=null;
let rowSlack=0,tile=44,camX=0,camY=0,camInit=false,lastNext=null,fogKey='',zoneKey='',cueTimer=0,cueList=[],lastCaught=null,blockedAt=0,lastBlocked='';
const el={};
function layoutTile(){
  const v=el.view;if(!v)return;const w=v.clientWidth||320;
  // Q2: on phones pick the tile so a whole number of columns fills the view (no cut-off right column)
  tile=innerWidth<800?Math.floor(w/Math.max(1,Math.floor(w/52))):Math.max(44,Math.min(72,Math.floor(w/12)));
  v.style.setProperty('--tile',tile+'px');
  if(el.world){el.world.style.width=map.w*tile+'px';el.world.style.height=map.h*tile+'px'}
}
function fitHeight(){
  const g=document.querySelector('.nz-game');if(!g)return;
  const top=g.getBoundingClientRect().top+(G.scrollY||0);
  const h=Math.max(380,Math.floor(innerHeight-top-6));
  g.style.height=h+'px';
}
/* ---------- art: crops of the original Tiny Town scene (no new pictures) ----------
   Each crop is [x,y,w,h] in the scene's 760x440 viewBox. Slots with no original
   picture stay null and fall back to the text glyph; their prompts live in PROMPTS.md. */
const CROPS={house_big:[330,160,140,152],house_l:[118,152,98,104],house_r:[466,150,96,106],
  tree:[624,208,118,168],tree_l:[2,214,98,172],tree_s:[538,222,62,90],flowers:[24,340,114,88],
  bench:[268,308,80,44],cat:[470,312,96,84],sun:[558,30,130,110],flower1:[172,358,30,32],flower2:[158,392,36,36],flower3:[452,342,34,34]};
// What each place shows: c:<crop of tiny-town-scene.svg> or s:<scene from the town's own freedom-scenes.js>
// Q2: every place gets its OWN picture, and only where the original art already has a fitting one:
// c:<crop of tiny-town-scene.svg> or f:<crop of a scene in the public game's freedom-scenes.js>.
// Places not listed have no fitting original picture: they show their glyph and name, and keep a slot (PROMPTS.md).
const ID_PICK={home:'c:house_big',bakery:'c:house_l',cafe:'c:house_r',garden:'c:flowers',meadow_bench:'c:bench',orchard:'c:tree',
  station:'f:train_car',square:'f:festival_houses',beach:'f:sea_view',ferry:'f:sailboat',cove:'f:waves',hilltop:'f:peak',starfield:'f:night_sky'};
// crops of the freedom scenes (900x600 viewBox)
const FCROPS={train_car:['train',230,195,470,190],festival_houses:['festival',0,270,460,180],sea_view:['sea',0,0,900,600],sailboat:['sea',420,170,200,230],
  waves:['sea',0,320,320,200],peak:['mountain',380,80,240,330],night_sky:['stars',0,0,450,300]};
const SCENE_URI={};
function sceneURI(n){if(n in SCENE_URI)return SCENE_URI[n];let u=null;try{const F=G.TownFreedom;if(F&&F.svg&&F.DATA&&F.DATA[n])u='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(F.svg(n))}catch(_){u=null}return SCENE_URI[n]=u}
function placePick(pl){return ID_PICK[pl.id]||null}
const SLOTS={}; // filled slots map a slot key (see PROMPTS.md) to a file under _shared/art; empty = glyph fallback, no request.
// Art drop-in: _shared/art/slots.json maps slot keys to files in that folder, e.g. {"place_library":"place-library.webp"}.
// A listed picture replaces the crop or text mark; one that fails to load is dropped again, so the fallback shows.
const SLOT_BASE='/tiny-town/_shared/art'+'/',SLOT_KEY=/^(?:(?:place|tile|cue)_[a-z_]+|walker|walker_gaze)$/,SLOT_FILE=/^[a-z0-9][a-z0-9_-]*(?:\/[a-z0-9][a-z0-9_-]*)?\.(?:webp|png|jpe?g|svg)$/;
function loadSlots(){try{if(typeof fetch!=='function')return;fetch(SLOT_BASE+'slots.json?v=nose-31',{credentials:'same-origin'}).then(r=>r.ok?r.json():null).then(j=>{
  if(!j||typeof j!=='object'||Array.isArray(j))return;let n=0;
  for(const k of Object.keys(j)){const f=j[k];if(SLOT_KEY.test(k)&&typeof f==='string'&&SLOT_FILE.test(f)){SLOTS[k]=SLOT_BASE+f;n++}}
  if(n)refreshArtNow()}).catch(()=>{})}catch(_){}}
document.addEventListener('error',e=>{const im=e.target;if(!im||im.tagName!=='IMG'||!im.classList||!im.classList.contains('nz-art'))return;
  const src=im.getAttribute('src');let gone=false;for(const k of Object.keys(SLOTS))if(SLOTS[k]===src){delete SLOTS[k];gone=true}if(gone)refreshArtNow()},true);
function refreshArtNow(){fogKey='';if(el.tiles){renderTiles(true);if(el.walkerFig)el.walkerFig.dataset.k='';walkerArt();renderCues()}}
// slot keys: place_<group>, tile_<terrain>, cue_<sense>, walker, walker_gaze. A filled slot wins over a scene crop.
const PLACE_SLOT_ID={lighthouse:'lighthouse',windmill:'windmill',mill:'mill',isle_chapel:'chapel',seal_rocks:'seals'};
const placeSlot=pl=>SLOTS['place_'+pl.id]||SLOTS['place_'+(PLACE_SLOT_ID[pl.id]||pl.kind)]||null;
const slotImg=(src,box,cls)=>'<img class="nz-art'+(cls?' '+cls:'')+'" src="'+esc(src)+'" alt="" aria-hidden="true" width="'+box+'" height="'+box+'" decoding="async">';
function cropBox(src,W,H,c,box,cls){const sc=box/Math.max(c[2],c[3]);
  return '<span class="nz-art'+(cls?' '+cls:'')+'" aria-hidden="true" style="width:'+(c[2]*sc).toFixed(1)+'px;height:'+(c[3]*sc).toFixed(1)+'px;background-image:url(&quot;'+src+'&quot;);background-size:'+(W*sc).toFixed(1)+'px '+(H*sc).toFixed(1)+'px;background-position:'+(-c[0]*sc).toFixed(1)+'px '+(-c[1]*sc).toFixed(1)+'px"></span>'}
function cropHTML(key,box,cls){const c=CROPS[key];return c?cropBox(SCENE,760,440,c,box,cls):''}
function fcropHTML(key,box,cls){const f=FCROPS[key];const u=f&&sceneURI(f[0]);return u?cropBox(u,900,600,f.slice(1),box,cls):''}
function terrainArt(tl){const h=(tl.x*7+tl.y*13)%6;const t=tl.t;
  if(t==='forest')return h%3===0?'tree_l':h%3===1?'tree':'tree_s';
  if(t==='meadow')return h===0?'flowers':h===3?'flower1':h===5?'flower2':null;
  if(t==='hill')return h<2?'tree_s':h===4?'flower3':null;if(t==='path'&&h===2)return 'flower1';return null}
function tileInner(tl,pl){
  if(pl){const pk=placePick(pl)||'',slot=placeSlot(pl),bx=Math.round(tile*.56);
    const art=pk.slice(0,2)==='c:'?cropHTML(pk.slice(2),bx,'pl'):pk.slice(0,2)==='f:'?fcropHTML(pk.slice(2),Math.round(bx*1.15),'pl'):'';
    return (slot?slotImg(slot,bx,'pl'):art?art:(EMOJI?'<span class="ic">'+esc(pl.icon||'•')+'</span>':''))+'<span class="nm">'+esc(tileName(tr(pl.name)))+'</span>'}
  const a=terrainArt(tl);return a?cropHTML(a,Math.round(tile*(a.indexOf('flower')===0&&a!=='flowers'?.4:.78)),'tr'):'';
}
// Q2: on a place tile the walker is drawn smaller in the tile's top part, so the place name below stays readable
let hereTile=null;
function walkerArt(gaze,onPlace,nh){if(!el.walkerFig)return;const g=!!(gaze&&SLOTS.walker_gaze);
  // Q2b: on a place tile the walker fits in the space above the place name (nh = the name's height in px)
  const bx=onPlace?Math.min(Math.round(tile*.56),Math.max(16,Math.round(tile-(nh||0)-4))):Math.round(tile*.92);
  const k='cat'+bx+(g?'g':'')+(onPlace?'p':'')+(SLOTS.walker||'');if(el.walkerFig.dataset.k===k)return;el.walkerFig.dataset.k=k;
  el.walkerFig.innerHTML=g?slotImg(SLOTS.walker_gaze,bx,'walk'):SLOTS.walker?slotImg(SLOTS.walker,bx,'walk'):cropHTML('cat',bx,'walk')}
function tilesHTML(){
  const open=openZoneSet(),b=openBounds();let h='';
  for(const tl of map.tiles){
    const fog=fogged(tl.x,tl.y),isOpen=open.has(tl.zone),pl=tl.place&&placeById(tl.place);
    let cls='nz-tile t-'+(tl.t||'meadow');
    if(!isOpen)cls+=' closed';
    // beyond the one-tile teaser ring round the open land: faint, so the open town carries the screen
    if(tl.x<b.x0||tl.x>b.x1||tl.y<b.y0||tl.y>b.y1)cls+=' far';
    if(pl)cls+=' place';
    // fog no longer hides what is there: the art and the place name show dimmed
    if(fog)cls+=' fog';
    const ts=!pl&&SLOTS['tile_'+tl.t];
    h+='<div class="'+cls+'" style="left:'+(tl.x*tile)+'px;top:'+(tl.y*tile)+'px'+(ts?';background-image:url('+esc(ts)+');background-size:cover':'')+'" data-x="'+tl.x+'" data-y="'+tl.y+'">'+tileInner(tl,pl)+'</div>';
  }
  return h;
}
/* PA residual: every place name fits inside its tile (smaller type first, then two lines, then the picture gives way),
   and the name boxes are kept so cue glyphs, trail dots and edge chips can stay off them */
const tileName=s=>s.replace(/([A-Za-z]{3,})(house|mill|land|light|field|bridge|office|pool)\b/g,'$1\u00AD$2');
let nameTop={},nameBoxes=[],placeBoxes=[];
function scaleArt(a,k){if(a.tagName==='IMG'){for(const p of ['width','height']){const v=+a.getAttribute(p)||a.offsetHeight;a.setAttribute(p,Math.max(8,Math.floor(v*k)))}return}
  if(a.classList.contains('ic')){a.style.fontSize=(parseFloat(getComputedStyle(a).fontSize)*k).toFixed(1)+'px';return}
  const st=a.style,px=v=>v.split(' ').map(x=>(parseFloat(x)*k).toFixed(1)+'px').join(' ');
  st.width=px(st.width);st.height=px(st.height);if(st.backgroundSize)st.backgroundSize=px(st.backgroundSize);if(st.backgroundPosition)st.backgroundPosition=px(st.backgroundPosition)}
function fitNames(){
  nameTop={};nameBoxes=[];placeBoxes=[];if(!el.tiles)return;
  for(const t of el.tiles.querySelectorAll('.nz-tile.place')){
    const nm=t.querySelector('.nm');if(!nm)continue;const W=t.clientWidth,H=t.clientHeight,base=parseFloat(getComputedStyle(nm).fontSize)||10;
    let f=base;nm.style.whiteSpace='nowrap';
    while(nm.scrollWidth>W+0.5&&f>8){f-=0.5;nm.style.fontSize=f+'px'}
    if(nm.scrollWidth>W+0.5){nm.style.whiteSpace='';f=base;nm.style.fontSize='';
      const twoLines=()=>nm.offsetHeight<=2*f*1.05+1.5;
      while((nm.scrollWidth>W+0.5||!twoLines())&&f>7.5){f-=0.5;nm.style.fontSize=f+'px'}
      if(nm.scrollWidth>W+0.5)nm.style.overflowWrap='anywhere'}
    const art=t.firstElementChild!==nm?t.firstElementChild:null;
    if(art){const room=H-nm.offsetHeight-1;if(art.offsetHeight>room)scaleArt(art,Math.max(0.2,room/art.offsetHeight))}
    nameTop[t.dataset.x+','+t.dataset.y]=nm.offsetTop;
    nameBoxes.push({l:t.offsetLeft+t.clientLeft+nm.offsetLeft,t:t.offsetTop+t.clientTop+nm.offsetTop,w:nm.offsetWidth,h:nm.offsetHeight});
    placeBoxes.push({l:t.offsetLeft,t:t.offsetTop,w:t.offsetWidth,h:t.offsetHeight});
  }
}
// a cue glyph or trail dot on a place tile stays in the band above the name (cue box top = tile top; name top = 2 px + offsetTop)
const markCap=(x,y,f)=>{const nt=nameTop[x+','+y];return nt==null?f:Math.max(8,Math.min(f,Math.floor((nt+1)/1.4)))};
function renderTiles(force){
  if(!el.tiles)return;const open=[...openZoneSet()].sort().join(',');const key=(P&&P.fog||'')+'|'+open+'|'+tile+'|'+lang();
  if(!force&&key===fogKey)return;fogKey=key;el.tiles.innerHTML=tilesHTML();fitNames();zoneKey='';walkerArt();
}
function zoneLabels(){
  if(!el.zones)return;const open=openZoneSet();const vwW=el.view.clientWidth,vwH=el.view.clientHeight;
  const out=[];
  for(const z of arr(map.zones)){
    if(open.has(z.id))continue;
    const zt=map.tiles.filter(tl=>tl.zone===z.id&&tl.t!=='water');if(!zt.length)continue;
    let x0=1e9,y0=1e9,x1=-1,y1=-1;zt.forEach(tl=>{x0=Math.min(x0,tl.x);y0=Math.min(y0,tl.y);x1=Math.max(x1,tl.x);y1=Math.max(y1,tl.y)});
    const L=Math.max(x0*tile-camX,4),R=Math.min((x1+1)*tile-camX,vwW-4),Tp=Math.max(y0*tile-camY,4),B=Math.min((y1+1)*tile-camY,vwH-4);
    if(R-L<90||B-Tp<44)continue;
    // tt-8 (D en 002): a locked-zone pill never sits on a place's name; it moves to the free edge of the zone, or is left out
    let zx=Math.round((L+R)/2),zy=Math.round((Tp+B)/2);const zw=Math.min(R-L-8,220),hit=y=>Object.values(map.places||{}).find(q=>{const px=(q.x+.5)*tile-camX,py=(q.y+1)*tile-camY;return Math.abs(px-zx)<zw/2+8&&Math.abs(py-y)<30});
    if(hit(zy)){const q=hit(zy),py=(q.y+1)*tile-camY,ny=py>zy?Tp+16:B-16;if(hit(ny))continue;zy=Math.round(ny)}
    out.push({id:z.id,x:zx,y:zy,w:zw,name:tr(z.name),how:zoneHow(z.id)});
  }
  const key=out.map(o=>o.id+o.x+','+o.y).join('|')+lang();if(key===zoneKey)return;zoneKey=key;
  el.zones.innerHTML=out.map(o=>'<div class="nz-zone" style="left:'+o.x+'px;top:'+o.y+'px;max-width:'+o.w+'px"><b>'+glyph('🔒 ','')+esc(o.name)+'</b><small>'+esc(o.how)+'</small></div>').join('');
}
let pinWas=null;
function pinCheck(){
  // the cue the line pointed at: when it leaves the list or can no longer pay, say so once, with why
  const was=pinWas;pinWas=null;const v=vw();
  if(S&&S.lead){const c=cueList.find(x=>x.id===S.lead);if(c&&c.catchable!==false)pinWas={id:c.id,label:c.known&&c.name?tr(c.name):tr(c.hint),s:S}}
  if(!was||was.s!==S||(pinWas&&pinWas.id===was.id))return; // a new day (a new S) never reports yesterday's pin
  const id=was.id;if(arr(S.caught).includes(id)||(S.lost&&S.lost[id])||(v.savour&&v.savour.id===id)||S.ended)return;
  const c=cueList.find(x=>x.id===id);
  if(c&&c.x===v.pos.x&&c.y===v.pos.y&&c.catchable!==false)return; // you arrived: the line says "right here"
  // checker/stranger 02f3b693: only the cue the player chose reports, in a plain line named by its place (never a red error)
  if(c&&c.catchable===false){if(S.chosen===id)toast(fmt('cueLateAt',{p:placeName(c.place)}),'hint')}
  else if(!c){if(S.chosen===id)toast(fmt('cueGone',{m:was.label}),'hint')}
  else return;
  if(S.lead===id)S.lead=null;
}
function renderCues(){
  if(!el.cues)return;renderTiles();cueList=cuesNow();pinCheck();destBeat();
  const v=vw(),pos=v.pos;let h='';
  const vis=cueList.filter(c=>c.strength>0.01);
  // the dot trail toward you from the strongest cue you are not standing on
  const top=topCue();
  if(top){const tl=trailOf(top.id);tl.forEach((p,i)=>{if(p.x===pos.x&&p.y===pos.y)return;
    const onPl=!!(tileAt(p.x,p.y)||{}).place;
    h+='<span class="nz-dot'+(onPl?' pl':'')+'" style="left:'+(p.x*tile)+'px;top:'+(p.y*tile)+'px;'+(onPl?'font-size:'+markCap(p.x,p.y,Math.round(tile*.3))+'px;':'')+'opacity:'+(0.25+0.6*top.strength*(1-i/(tl.length+1))).toFixed(2)+'">'+(i<2?'•':'·')+'</span>'});}
  const byTile={};
  for(const c of vis){const k=c.x+','+c.y;if(byTile[k])continue;byTile[k]=1;
    const s=Math.max(0,Math.min(1,+c.strength||0)),fs=markCap(c.x,c.y,Math.round(tile*(0.32+0.38*s)));
    h+='<span class="nz-cue '+esc(c.phase||'')+(c.yesterday?' yday':'')+'" data-id="'+esc(c.id)+'" style="left:'+(c.x*tile)+'px;top:'+(c.y*tile)+'px;font-size:'+fs+'px;opacity:'+(0.35+0.65*s).toFixed(2)+'">'+(SLOTS['cue_'+c.sense]?slotImg(SLOTS['cue_'+c.sense],fs,'cue'):(CUE_GLYPH[c.sense]||'✨'))+'</span>';}
  // a way that just opened: a dashed outline and a word, for a few seconds
  if(newWays.length&&performance.now()<newWaysUntil)for(const p of newWays)h+='<span class="nz-target nz-newway" style="left:'+(p.x*tile)+'px;top:'+(p.y*tile)+'px"><span>'+esc(t('newWay'))+'</span></span>';
  else if(newWays.length)newWays=[];
  // target of a tap-to-go walk
  const path=arr(S.path);if(path.length){const p=path[path.length-1];h+='<span class="nz-target" style="left:'+(p.x*tile)+'px;top:'+(p.y*tile)+'px"></span>'}
  el.cues.innerHTML=EMOJI?h:deEmoji(h);
  renderCueLine();
}
function edgeChips(){
  if(!el.edges)return;const W2=el.view.clientWidth,H2=el.view.clientHeight,Hc=H2-rowSlack;let h='';const used=new Set();
  for(const c of cueList){if(c.strength<0.15||c.inTime===false||c.catchable===false)continue;
    const cx=c.x*tile+tile/2-camX,cy=c.y*tile+tile/2-camY;
    if(cx>=0&&cx<=W2&&cy>=0&&cy<=H2)continue;
    let ex=Math.max(26,Math.min(W2-26,cx)),ey=Math.max(24,Math.min(Hc-24,cy));
    // PA residual: an edge chip never sits on a place name; it slides along its edge to a clear spot, or is left out
    const side=ex<=26||ex>=W2-26,CW=56,CH=48;
    // R2: first look for a spot off every place tile (picture and name), then settle for one off the names; never over the cut-row strip
    const hit=(bs,x,y)=>bs.some(b=>x-CW/2<b.l+b.w-camX&&x+CW/2>b.l-camX&&y-CH/2<b.t+b.h-camY&&y+CH/2>b.t-camY);
    const clear=(x,y,bs)=>!hit(bs,x,y)&&y+CH/2<=Hc+1&&![...used].some(q=>Math.abs(q[0]-x)<CW&&Math.abs(q[1]-y)<CH);
    let spot=null;for(const bs of [placeBoxes,nameBoxes]){for(const d of [0,.5,-.5,1,-1,1.5,-1.5,2,-2,2.5,-2.5,3,-3]){const x=side?ex:Math.max(28,Math.min(W2-28,ex+d*tile)),y=side?Math.max(24,Math.min(Hc-24,ey+d*tile)):Math.min(ey,Hc-24);if(clear(x,y,bs)){spot=[x,y];break}}if(spot)break}
    if(!spot)continue;[ex,ey]=spot;used.add(spot);
    h+='<span class="nz-edge'+(c.phase==='live'?' live':'')+'" data-id="'+esc(c.id)+'" role="button" tabindex="-1" style="left:'+Math.round(ex)+'px;top:'+Math.round(ey)+'px;opacity:'+(0.5+0.5*c.strength).toFixed(2)+'">'+(CUE_GLYPH[c.sense]||'✨')+(ARROW[c.dir]||'')+'</span>';
    if(used.size>=4)break;}
  if(el.edges._h!==h){el.edges.innerHTML=EMOJI?h:deEmoji(h);el.edges._h=h}
}
const placeName=id=>{const p=map&&map.places&&map.places[id];return p&&p.name?tr(p.name):String(id)};
function pull(c){return (+c.strength||0)*(1-Math.min(c.dist||0,14)/20)+(c.phase==='live'?0.05:0)}
function topCue(){
  const pos=S&&S.pos;const list=cueList.filter(c=>c.catchable!==false&&c.inTime!==false&&!(pos&&c.x===pos.x&&c.y===pos.y));if(!list.length)return null;
  // Q1: once you head toward a cue the engine keeps it as the focus; the cue line sticks to it (no flipping between targets)
  const lsK=S&&S.lastCatchT!=null&&S.t-S.lastCatchT<=(ST.COMBO_GAP||90)&&(S.combo||0)>=1?S.lastSense:null,anyKeep=!!lsK&&list.some(c=>c.sense!==lsK);
  const foc=list.find(c=>c.focus);if(foc&&!(anyKeep&&foc.sense===lsK&&!S.chosen)){S.lead=foc.id;return foc}
  // scorer F r3: the cue you were pointed at stays pinned until you catch it or it closes (then the line says so)
  const pin=S.lead&&list.find(c=>c.id===S.lead);if(pin&&!(anyKeep&&pin.sense===lsK&&S.chosen!==pin.id))return pin;
  const fresh=P&&!Object.keys(P.moments||{}).length&&!(S.caught||[]).length;
  // tt-8 (director 18:18Z): a new day's first moment is never where yesterday's first one was (D: day 2 repeated the bakery)
  const df=P&&P.dayFirst,yp=!(S.caught||[]).length&&df&&df.day===(P.dayIndex||0)-1?df.place:null,away=x=>yp&&(MOM[x.id]||{}).place!==yp?1:0;
  if(yp&&list.some(x=>away(x))){const top=list.filter(x=>away(x)).sort((a,b)=>(b.phase==='live')-(a.phase==='live')||pull(b)-pull(a)||a.dist-b.dist)[0];S.lead=top.id;return top}
  // stranger 678c5dd7 (en 3): with a chain on, the suggested way is a different sense whenever one is there
  const ls=S&&S.lastCatchT!=null&&S.t-S.lastCatchT<=(ST.COMBO_GAP||90)&&(S.combo||0)>=1?S.lastSense:null,v0=ls?vw():null,keep=x=>ls&&x.sense!==ls&&chainFate(v0,x)!=='late'?1:0;
  const top=list.slice().sort(fresh?(a,b)=>a.dist-b.dist||b.strength-a.strength:(a,b)=>keep(b)-keep(a)||(ls?a.dist-b.dist:0)||pull(b)-pull(a)||a.dist-b.dist)[0];
  // tell the engine which cue the line shows, so the focus it commits to is the one you were pointed at
  S.lead=top.id;return top;
}
// tt-7 daily chain goal (director: inside the one chain line as progress, never its own banner or toast; the postcard a locked frame)
function goalChip(v){const g=v.chainGoal,n=v.comboLive?Math.min(+v.combo||0,99):0;if(v.goalHit)return fmt('goalDone',{g});
  return fmt('goalChip',{g,n,w:v.comboLive?' · '+fmt((+v.comboLeft||0)>30?'chainTime':'chainHurry',{m:Math.max(0,Math.floor(+v.comboLeft||0))}):''})}
function bar(f){const n=8,k=Math.max(0,Math.min(n,Math.floor(f*n+1e-9)));return '▰'.repeat(k)+'▱'.repeat(n-k)}
function renderCueLine(){
  const line=document.getElementById('nzCue');if(!line)return;
  const v=vw(),pos=v.pos;let html='';lineSteer='';
  const ctx=S.ctx||{},sunset=ctx.sunset||1170;
  if(v.savour&&v.savour.id){const need=+v.savour.need||(MOM[v.savour.id]||{}).stay||40,f=Math.min(1,(+v.savour.got||0)/need);lineSteer=bar(f);
    const c=cueList.find(x=>x.id===v.savour.id);const nm=c&&c.known&&c.name?tr(c.name):(c?tr(c.hint):'');
    html='<span class="nz-cue-g">'+(CUE_GLYPH[(MOM[v.savour.id]||{}).sense]||'✨')+'</span><span class="nz-cue-t"><b>'+esc(t('savouring'))+'</b> <span class="nz-bar" aria-label="'+Math.round(f*100)+'%">'+bar(f)+'</span> <small>'+esc(t(v.savour.kind?'coachPick':actM&&(actM.m==='home'||actM.m==='walkHome')?'stayHome':actM&&actM.m==='savour'&&actM.p==='home'?'stayThenHome':v.comboLive&&v.lastSense&&(MOM[v.savour.id]||{}).sense===v.lastSense&&!v.savour.chain?'stayBreak':!U.hints.peakTaught?'stayArc':'stayStill'))+'</small>'+(nm?'<br><small>'+esc(nm)+'</small>':'')+'</span>';}
  else if(lastCaught&&performance.now()-lastCaught.at<4500&&!(lastCaught.t!=null&&v.t-lastCaught.t>20)){
    // the savoured toast keeps steering: where the next moment is, or that it is right here
    const hc=cueList.find(c=>c.x===pos.x&&c.y===pos.y&&c.catchable!==false),tc=hc?null:topCue();
    lineSteer=hc?(CUE_GLYPH[hc.sense]||'')+' '+t(hc.phase==='coming'?'steerSoon':'steerHere'):tc?(CUE_GLYPH[tc.sense]||'')+' '+way(tc):'';
    // the line itself also says what is next, so nobody walks off from a moment about to start on this tile
    const nx=hc?(hc.phase==='coming'?soonText(vw(),hc):t('cueHere')):'';
    html='<span class="nz-cue-g">★</span><span class="nz-cue-t"><b>'+esc(fmt('caught',{m:mName(lastCaught.id)}))+'</b>'+(nx?'<br><small>'+esc(nx)+'</small>':'')+'</span>';}
  else if(v.t>=sunset&&!isHome()){const hw=homeWalk(v),d=hw.steps;const a=ARROW[dir8(pos,map.home)]||'';const nt=d===1?t('tile1'):fmt('tiles',{n:d});lineSteer='🏠 '+a+' '+nt;
    // the race home in real seconds: what is left of the lantern light, and whether the walk is longer than that
    const out=sunset+(ST.LANTERN_MIN||90),rc=homeRace(v.t,out,hw.min,v.raw&&v.raw.choice?1000:msPerMin()),M=v.raw&&v.raw.choice?'M':'';
    html='<span class="nz-cue-t"><b>'+esc(v.raw&&v.raw.lanternsWait?fmt('homeCueD1',{a:way(map.home)}):fmt(v.t>=out?(dayN()<3?'homeCueOut3':'homeCueOut'):(rc.hurry?'homeCueHurry':'homeCue')+M,{a,n:nt,s:rc.left,w:rc.walk}))+'</b></span>';}
  else{
    const onT=cueList.filter(c=>c.x===pos.x&&c.y===pos.y),here0=onT.find(c=>c.catchable!==false)||onT[0],noPay=here0&&here0.catchable===false&&here0.phase!=='coming'?fmt('cueNoPay',{w:tr(here0.why)||t('noWay')}):'';
    const here=noPay?null:here0&&here0.phase==='coming'&&actMode().later?null:here0;
    // the toast chip still steers when the next moment is on this very tile: it says so instead of an arrow
    if(here)lineSteer=(CUE_GLYPH[here.sense]||'')+' '+t(here.phase==='coming'?'steerSoon':'steerHere');
    if(here&&here.phase==='coming')html='<span class="nz-cue-g">'+(CUE_GLYPH[here.sense]||'✨')+'</span><span class="nz-cue-t">'+esc(soonText(v,here))+'</span>';
    else if(here)html='<span class="nz-cue-g">'+(CUE_GLYPH[here.sense]||'✨')+'</span><span class="nz-cue-t">'+esc(t('cueHere'))+'</span>';
    else{const c=topCue();
      if(c)lineSteer=(CUE_GLYPH[c.sense]||'')+' '+way(c);
      // a real choice: the line also names the best other way to go, and while a chain is on, which way keeps it
      const chainTag=x=>{if(!v.comboLive||!v.lastSense)return '';const f=v.raw&&v.raw.choice?chainFate(v,x):(x.sense!==v.lastSense?'keep':'same');return f==='keep'?' <b class="nz-keep">'+esc(fmt('chainKeep',{n:Math.min(v.combo+1,99)}))+'</b>':f==='late'?' <b class="nz-same">'+esc(t('goLate').replace(/^ · /,''))+'</b>':f==='same'?' <b class="nz-same">'+esc(fmt('chainSame',{s:sw(v.lastSense)}))+'</b>':''};
      // appeal (choices): each way says what it is worth besides the chain - when it closes, a new moment, who is there, a quest piece
      const tag=x=>{const tg=arr(x.tags),q=liveQuest(v),bits=[];
        if(x.to!=null&&x.phase!=='coming'&&x.to-v.t<=150)bits.push(fmt('tagTill',{h:hm(x.to)}));
        if(tg.includes('quest')&&q&&SHORT[q.person])bits.push(fmt('tagQuest',{p:tr(SHORT[q.person])}));
        if(x.person&&SHORT[x.person])bits.push(fmt('tagWho',{p:tr(SHORT[x.person])}));
        if(v.raw&&v.raw.daySense&&x.sense===v.raw.daySense)bits.push(t('tagDay'));
        if(tg.includes('new')&&!phoneUI())bits.push(t('tagNew'));
        return chainTag(x)+(bits.length?' <small class="nz-tags">· '+esc(bits.join(' · '))+'</small>':'')};
      // never two ways with the same tag: pickAlt skips any second way that shares a tag with the main cue
      const alt=c?pickAlt(c,cueList.filter(x=>x.id!==c.id&&x.place!==c.place&&x.catchable!==false&&x.inTime!==false&&x.reachable!==false&&x.strength>=0.3&&!(x.x===pos.x&&x.y===pos.y))
        .sort((a,b)=>((b.sense!==c.sense)-(a.sense!==c.sense))||pull(b)-pull(a)||a.dist-b.dist),{t:v.t,comboLive:v.comboLive,lastSense:v.lastSense,quest:!!(liveQuest(v)&&SHORT[liveQuest(v).person])}):null;
      if(c)html='<span class="nz-cue-g">'+(CUE_GLYPH[c.sense]||'✨')+'</span><span class="nz-cue-t">'+(c.yesterday?'<span class="nz-yday">'+esc(t('cueYesterday'))+'</span> ':'')+esc(tr(c.hint))+' <b class="nz-arrow">'+esc(way(c))+'</b>'+tag(c)+(c.known&&c.name?'<br><small>'+esc(tr(c.name))+'</small>':'')+
        (c.place!=='pier'&&phoneLive(v)?(alt&&innerHeight>700&&cueTags(alt,{t:v.t,comboLive:v.comboLive,lastSense:v.lastSense}).includes('keep')?'<br>'+altBtn(alt,fmt('cueOr',{g:sw(alt.sense),p:placeName(alt.place),a:way(alt)})+walkTag(v,alt),tag(alt)):'')+'':alt&&(!phoneUI()||cueTags(alt,{t:v.t,comboLive:v.comboLive,lastSense:v.lastSense}).some(k=>k==='keep'||k==='quest'||k.startsWith('who:')))?'<br>'+altBtn(alt,fmt('cueOr',{g:sw(alt.sense),p:placeName(alt.place),a:way(alt)})+walkTag(v,alt),tag(alt)):'')+'</span>';
      else html='<span class="nz-cue-t">'+esc(t('quiet'))+'</span>';
      if(noPay)html='<span class="nz-cue-t nz-nopay"><b>'+esc(noPay)+'</b></span><br>'+html;}
  }
  renderAct();const end=canEnd();steerToast();
  // stranger 59761948: while the button says Go home the line says so too; a moment is only an option
  if(actM&&(actM.m==='home'||actM.m==='walkHome')&&!(v.savour&&v.savour.id)){const c=cueList.filter(x=>x.catchable!==false&&x.inTime!==false&&x.reachable!==false&&!(x.x===map.home.x&&x.y===map.home.y)&&!(pos&&x.x===pos.x&&x.y===pos.y)).sort((a,b)=>pull(b)-pull(a)||a.dist-b.dist)[0];html='<span class="nz-cue-t"><b>'+esc(t('cueHomeFirst'))+'</b>'+(c&&c.inTime!==false?'<br>'+altBtn(c,fmt('cueOrFirst',{p:placeName(c.place),a:way(c)})+walkTag(v,c)):'')+'</span>'}
  // stranger 6b5a77f0 (en 1, zh 3): on day 1 the phone is the next Go, one goal at a time
  if(actM&&actM.ph&&!(v.savour&&v.savour.id)){const w=phoneTo(v);html='<span class="nz-cue-t"><b>'+esc(phx(fmt('cuePhoneMain',{a:w?w.a:''})))+'</b></span>'}
  {const il=!(v.savour&&v.savour.id)&&!(pos&&S.invite&&pos.x===S.invite.x&&pos.y===S.invite.y)?invLast(v):null;if(il)html+='<br><small class="nz-invdl">'+esc(fmt('cueInv',{p:il.p,c:hm(il.last),a:way({x:il.iv.x,y:il.iv.y})}))+'</small>'}
  // tt-10 bar B: the line keeps its glyph and one short part (no tags, second ways, times or sums); on Day 1 before the first
  // savour it never names Ada's deadline (pacing note, director 05:25Z); after it, a cue line for her is 「阿朵：最晚 7:40 到」
  {const d=document.createElement('div');d.innerHTML=html;const ivl=d.querySelector('.nz-invdl');const ivt=ivl?ivl.textContent:'';d.querySelectorAll('small,br,.nz-tags,.nz-keep,.nz-yday,button,.nz-alt,.nz-invdl').forEach(e=>e.remove());
    const g=d.querySelector('.nz-cue-g'),gt=g?g.textContent:'';const bar0=d.querySelector('.nz-bar');const bt=bar0?bar0.textContent:'';if(bar0)bar0.remove();if(g)g.remove();const ar=d.querySelector('.nz-arrow'),at=ar?ar.textContent.trim():'';if(ar)ar.remove();let tx=lean(d.textContent.replace(/\s+/g,' ').trim());if(at)tx=tx+' '+at;
    if(ivt&&!(v.savour&&v.savour.id)&&actM&&actM.m==='go'&&S.invite&&actM.x===S.invite.x&&actM.y===S.invite.y)tx=lean(ivt);
    html=(gt?'<span class="nz-cue-g">'+esc(gt)+'</span>':'')+'<span class="nz-cue-t">'+esc(tx)+(bt?' <span class="nz-bar">'+esc(bt)+'</span>':'')+'</span>'}
  const key=html+(end?'E':'')+lang();if(line._k===key)return;line._k=key;
  line.innerHTML='<div class="nz-cue-in">'+(EMOJI?html:deEmoji(html))+'</div>'+(end?'<button type="button" class="lw-btn primary nz-end" data-act="end">'+esc(innerWidth<360?t('endShort'):t('endDay'))+'</button>':'');leanSlot();
}
function dir8(a,b){const dx=b.x-a.x,dy=b.y-a.y;if(!dx&&!dy)return '';const ang=Math.atan2(dx,-dy);return ['N','NE','E','SE','S','SW','W','NW'][(Math.round(ang/(Math.PI/4))+8)%8]}
const DV={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]};
function walkerXY(v){
  let x=v.pos.x,y=v.pos.y;
  let nx=v.next;
  if(!nx&&v.moving){const p=arr(S.path);if(p.length&&Math.abs(p[0].x-x)+Math.abs(p[0].y-y)===1)nx=p[0];else if(S.dir&&DV[S.dir])nx={x:x+DV[S.dir][0],y:y+DV[S.dir][1]};else nx=lastNext}
  if(v.moving&&nx&&Math.abs(nx.x-x)+Math.abs(nx.y-y)===1){lastNext={x:nx.x,y:nx.y};const f=Math.max(0,Math.min(1,v.progress));x+=(nx.x-x)*f;y+=(nx.y-y)*f;return {x,y,face:nx.x>v.pos.x?1:nx.x<v.pos.x?-1:0}}
  return {x,y,face:0};
}
let face=-1;
let boundsKey='',boundsVal=null,ringQ=0;
function openBounds(){
  const open=openZoneSet(),key=[...open].sort().join(',');if(key===boundsKey&&boundsVal)return boundsVal;
  let x0=1e9,y0=1e9,x1=-1,y1=-1;
  for(const tl of map.tiles){if(!open.has(tl.zone)||tl.t==='water')continue;x0=Math.min(x0,tl.x);y0=Math.min(y0,tl.y);x1=Math.max(x1,tl.x);y1=Math.max(y1,tl.y)}
  if(x1<0){x0=0;y0=0;x1=map.w-1;y1=map.h-1}
  // one tile of teaser around the open land, kept inside the map
  boundsVal={x0:Math.max(0,x0-1),y0:Math.max(0,y0-1),x1:Math.min(map.w-1,x1+1),y1:Math.min(map.h-1,y1+1)};boundsKey=key;return boundsVal;
}
function frameView(dt){
  if(!el.walker)return;
  const v=vw(),w=walkerXY(v);
  if(w.face)face=w.face;
  const px=w.x*tile,py=w.y*tile;
  el.walker.style.transform='translate3d('+px.toFixed(1)+'px,'+py.toFixed(1)+'px,0)';
  el.walker.classList.toggle('gazing',v.gazing&&!v.moving);
  el.walker.classList.toggle('moving',v.moving);
  const wt=!v.moving&&tileAt(v.pos.x,v.pos.y),onPl=!!(wt&&wt.place);el.walker.classList.toggle('onplace',onPl);
  // Q2b: the tile under a resting walker drops its name to the bottom edge, and the walker sits above the name
  const te=onPl?el.view.querySelector('.nz-tile.place[data-x="'+v.pos.x+'"][data-y="'+v.pos.y+'"]'):null;
  if(te!==hereTile){if(hereTile)hereTile.classList.remove('here');if(te)te.classList.add('here');hereTile=te}
  const nmEl=te&&te.querySelector('.nm'),nh=nmEl?Math.ceil(nmEl.getBoundingClientRect().height):0;
  if(el.walker._nh!==nh){el.walker._nh=nh;el.walker.style.setProperty('--nmh',nh+'px')}
  walkerArt(v.gazing&&!v.moving,onPl,nh);
  el.walkerFig.style.transform=face>0?'scaleX(-1)':'';
  // savour ring: four border quarters light up as it fills
  const sv=v.savour;let q=0;if(sv&&sv.id){const need=+sv.need||(MOM[sv.id]||{}).stay||40;q=Math.min(4,Math.floor(((+sv.got||0)/need)*4+0.001))}
  el.ring.className='nz-ring'+(sv&&sv.id?' on q'+q:'');
  if(sv&&sv.id&&q>ringQ&&q<4){const r=SENSE_NOTE[senseOf(sv.id)]||523.25;try{G.MorrowwishAudio&&G.MorrowwishAudio.note&&G.MorrowwishAudio.note(r*[1,1.25,1.5,1.875][q])}catch(_){}}
  ringQ=sv&&sv.id?q:0;
  peakBeat(sv);
  // camera: centre on the walker, clamp to the map, glide
  // the camera frames the open town: locked districts show only as a one-tile teaser at the edge
  const W2=el.view.clientWidth,H2=el.view.clientHeight,b=openBounds();
  const bx0=b.x0*tile,by0=b.y0*tile,bw=(b.x1-b.x0+1)*tile,bh=(b.y1-b.y0+1)*tile;
  // Q2b: while the tip card covers the bottom of the map, frame the walker in the part above it (the map may scroll past its bottom edge under the card)
  const hintEl=document.getElementById('nzHint'),hb=hintEl&&!hintEl.hidden?Math.ceil(el.view.getBoundingClientRect().bottom-hintEl.getBoundingClientRect().top)+4:0,Hv=Math.max(tile,H2-hb);
  let tx=px+tile/2-W2/2,ty=py+tile/2-Hv/2;
  // scorer F r3: no camera jump on every step. Once framed, the view holds still while the walker stays inside the
  // middle of the map and moves only when it nears an edge (by whole tiles, gliding)
  if(camInit&&camTX!=null){const dz=(L)=>Math.max(Math.round(tile*0.4),Math.min(Math.floor(L*0.22),Math.floor((L-3*tile)/2))),mx=dz(W2),my=dz(Hv); // a box of at least 3 tiles where the view allows
    const outX=px-camTX<mx||px+tile-camTX>W2-mx,outY=py-camTY<my||py+tile-camTY>Hv-my;
    if(!outX)tx=camTX;if(!outY)ty=camTY}
  const mw=map.w*tile,mh=map.h*tile;
  // centre on the open land when it fits, but never show space past the map's own edge
  // (exception, phones: the whole-column snap below may show up to one column's slack, under 8 px, left of column 0)
  const fit=(t0,b0,bs,ms,vs)=>{if(ms<=vs)return (ms-vs)/2;let t1=bs<=vs?b0+(bs-vs)/2:Math.max(b0,Math.min(b0+bs-vs,t0));return Math.max(0,Math.min(ms-vs,t1))};
  tx=fit(tx,bx0,bw,mw,W2);ty=fit(ty,by0,bh,mh,Hv);
  // Q2 (phones): rest on whole columns with the view's right edge on a tile edge, so the right column is never cut;
  // the few px of slack (view width minus whole columns) fall on the left
  if(mw>W2&&innerWidth<800){const sl=W2-Math.floor(W2/tile)*tile,lo=(bw>W2?bx0:0)-sl,hi=bw>W2?bx0+bw-W2:mw-W2;tx=Math.max(lo,Math.min(hi,Math.round((tx+sl)/tile)*tile-sl))}
  // R3: rows too. The top edge rests on a row edge and the few px left under the last whole row are covered by a plain strip, so no row is cut
  rowSlack=0;if(mh>H2){const rows=Math.floor(H2/tile)*tile;rowSlack=H2-rows;if(rowSlack>tile*0.4)rowSlack=0; // scorer F r3: a deep leftover shows the next row instead of an empty strip; only a thin sliver is covered
  ty=Math.max(0,Math.min(mh-Math.min(rows,Math.floor(Hv/tile)*tile),Math.round(ty/tile)*tile))}
  if(el.slack&&el.slack._h!==rowSlack){el.slack.style.height=rowSlack+'px';el.slack.hidden=!rowSlack;el.slack._h=rowSlack}
  camTX=tx;camTY=ty;
  if(!camInit||reduced()){camX=tx;camY=ty;camInit=true}
  else{const k=Math.min(1,dt/180);camX+=(tx-camX)*k;camY+=(ty-camY)*k;if(Math.abs(tx-camX)<0.3)camX=tx;if(Math.abs(ty-camY)<0.3)camY=ty}
  el.world.style.transform='translate3d('+(-camX).toFixed(1)+'px,'+(-camY).toFixed(1)+'px,0)';
  edgeChips();zoneLabels();
}

/* ---------- HUD ---------- */
function clockGlyph(tm){const c=S.ctx||{};if(tm<(c.sunrise||350))return glyph('🌅','◒');if(tm<(c.sunset||1170))return glyph('☀️','☼');if(tm<(c.sunset||1170)+90)return glyph('🏮','✶');return glyph('🌙','☾')}
function updateHUD(){
  const h=document.querySelector('.nz-hud');if(!h)return;const v=vw(),c=S.ctx||{};
  if(el.world)el.world.classList.toggle('nz-dusk',v.t>=(c.sunset||1170)); // checker 02f3b693: the map darkens after dusk
  const set=(sel,txt)=>{if(!EMOJI)txt=deEmoji(txt);const e=h.querySelector(sel);if(e&&e.textContent!==txt)e.textContent=txt};
  set('.nz-clock-g',clockGlyph(v.t));set('.nz-clock-t',hm(v.t));{const td=Math.round(+(v.raw&&v.raw.toDusk)||0);duskBar(h,v,!(v.raw&&v.raw.choice)?'':td<=0?t('toDuskNo'):td<60?fmt('toDuskM',{m:td}):fmt('toDusk',{h:Math.floor(td/60),m:td%60}),td)}
  {const q=liveQuest(v),ql=q&&q.state==='open'?storyCall('questLine',q):null,qe=document.querySelector('.nz-quest');
    if(qe&&qe._w!==innerWidth){qe._w=innerWidth;qe._short=false}
    const pr=phoneLine(v,qe&&qe._short),er=ql?'':eveRow(v),usePh=false;
    set('.nz-quest',(ql?tr(ql):'')||(phoneLive(v)?'':er));void pr;
    if(qe){qe.classList.toggle('phone',usePh);qe.classList.toggle('eve',!ql&&!usePh&&!!er);
      // T5-3: the one-line phone row is measured, not guessed: when the long form is cut, the short form takes over
      if(usePh&&!qe._short&&qe.clientWidth>0&&qe.scrollWidth>qe.clientWidth+1){qe._short=true;set('.nz-quest',phoneLine(v,true))}}}
  // first-play 19:53Z: a hold that passes time shows what it spends on the clock itself (「+40 分」), not only on the button
  const hc=actHeld&&actM&&actM.m!=='savour'&&actM.m!=='go'?Math.round(S.t-actHeld.t0):0;
  set('.nz-ff',hc>0?(hc>=60?fmt(hc%60?'ffPlusHM':'ffPlusH',{h:Math.floor(hc/60),m:hc%60}):fmt('ffPlus',{n:hc})):v.moving&&v.raw&&v.raw.walkWaits?'⏸':v.gazing&&!v.moving?fmt('ffLabel',{n:arr(P.gear).includes('blanket')?(ST.GAZE_BLANKET||9):(ST.GAZE||6)}):'');
  // (b) director tt-4 play: the chain chip never vanishes silently; it warns when low and says when it ran out
  {const ce=h.querySelector('.nz-combo');if(ce)ce.classList.toggle('goal',!!v.chainGoal);if(ce)ce.classList.toggle('low',!!(v.comboLive&&(+v.comboLeft||0)<=15));
    if(S._chainLive&&!v.comboLive&&!S.ended&&!(v.savour&&v.savour.id))toast(t('tChainOver'),'hint',false,true);S._chainLive=!!v.comboLive}
  set('.nz-pts','★ '+Math.round(v.points));{const je=h.querySelector('.nz-jset');if(je){const on=jOn();je.hidden=!on;if(on){const tx=jLine(S.jSet);if(je.textContent!==tx)je.textContent=tx;je.setAttribute('aria-label',jAria())}}}{const sv=v.savour&&v.savour.id?v.savour:null;set('.nz-combo',v.chainGoal?goalChip(v):sv?(sv.chain?fmt('chainOn',{n:Math.min(v.combo,99)}):v.combo>1?'×'+v.combo:''):v.comboLive?fmt(phoneUI()?'chainShort':'chain',{n:Math.min(v.combo,99),m:Math.max(1,Math.ceil(v.comboLeft||0)),w:fmt((+v.comboLeft||0)>30?'chainTime':'chainHurry',{m:Math.max(0,Math.floor(+v.comboLeft||0))}),g:v.lastSense&&CUE_GLYPH[v.lastSense]?t('s_'+v.lastSense):''}):v.combo>1?'×'+v.combo:'')}
  h.classList.toggle('night',v.t>=(c.sunset||1170));
  const ic=h.querySelector('[data-act="invite"]');if(ic){const done=!!(S.inviteDone&&S.inviteSeen);ic.classList.toggle('done',done);let txt=(S.invite?(personById(S.invite.person)||{}).icon||'💬':'💬')+(done?'✓':'');if(!EMOJI)txt=deEmoji(txt)||'“'+(done?'✓':'');if(ic.firstChild&&ic.firstChild.textContent!==txt)ic.firstChild.textContent=txt}
  document.body.classList.toggle('nz-night',v.t>=(c.sunset||1170)+90);
}
function hudHTML(){
  const c=S.ctx||{},inv=S.invite;
  const di=(c.dayIndex!=null?c.dayIndex:P.dayIndex);
  return '<section class="nz-hud" aria-label="HUD"><div class="nz-hud-info">'+
    '<span class="nz-clock" aria-live="off"><span class="nz-clock-g">☀️</span><span class="nz-clock-t">5:00</span><span class="nz-tdusk" role="img"><i class="nz-sunf"></i><b class="nz-sun">☀</b></span><span class="nz-ff"></span></span>'+
    '<span class="nz-day">'+esc(fmt('day',{d:di+1})+' · '+wdName(c.weekday!=null?c.weekday:di%7))+'</span>'+
    '<span class="nz-wx" title="'+esc(t('wn_'+c.weather))+'">'+esc(T['w_'+c.weather]?t('w_'+c.weather):'')+'<span class="nz-wxn"> '+esc(T['wn_'+c.weather]?t('wn_'+c.weather):'')+'</span></span>'+
    '<span class="nz-pts">★ 0</span><span class="nz-jset" hidden></span></div>'+
    '<span class="nz-hud-btns">'+(inv?'<button type="button" class="lw-btn nz-inv" data-act="invite" aria-label="'+esc(t('inviteChip'))+'">'+(EMOJI?'<span>💬</span>':'')+'<span class="nz-inv-t">'+esc(tr((personById(inv.person)||{}).name).split(/,| the | at |，/)[0]+' · '+tr((placeById(inv.place)||{}).name||''))+'</span><span class="nz-inv-s">'+esc(t('inviteChip'))+'</span></button>':'')+
    '<button type="button" class="lw-btn'+(EMOJI?' emo':'')+'" data-act="journal" aria-label="'+esc(t('journalLabel'))+'">'+(EMOJI?esc(t('journal')):'')+'<span class="nz-btn-t"> '+esc(t('journalLabel'))+'</span></button>'+
    '<button type="button" class="lw-btn" data-act="menu" aria-label="'+esc(t('menuLabel'))+'">'+esc(t('menu'))+'</button></span><span class="nz-combo"></span><span class="nz-quest"></span></section>';
}
function controlsHTML(){
  const pad=(d,g)=>'<button type="button" class="lw-btn nz-pad nz-'+d+'" data-hold="'+d+'" aria-label="'+esc(t(d))+'">'+g+'</button>';
  return '<section class="nz-controls">'+
    '<div class="nz-dpad">'+pad('up','▲')+pad('left','◀')+pad('down','▼')+pad('right','▶')+'</div>'+
    '<p class="nz-keys">'+esc(t(choiceOn()?(d1Auto()?'keysC1':'keysC'):'keys'))+'</p>'+
    '<div class="nz-picks" id="nzPicks" hidden>'+[0,1,2].map(i=>'<button type="button" class="lw-btn nz-pick'+(i?'':' primary')+'" data-hold="pick'+i+'" hidden><span class="l"></span></button>').join('')+'</div>'+
    '<button type="button" class="lw-btn primary nz-act" id="nzAct" data-hold="act"><span class="l"></span></button>'+
    '<button type="button" class="lw-btn nz-gaze" data-hold="gaze"><span class="g">'+glyph('🧘','◎')+'</span><span class="l">'+esc(t('gaze'))+'</span><small>'+esc(t('gazeSub'))+'</small></button>'+
    '</section>';
}
function renderGame(){
  return '<div class="nz-game">'+hudHTML()+
    '<div class="nz-view" id="nzView" role="application" aria-label="'+esc(t('mapLabel'))+'">'+
      '<div class="nz-world" id="nzWorld"><div class="nz-tiles" id="nzTiles"></div><div class="nz-cues" id="nzCues"></div>'+
      '<div class="nz-tut" id="nzTut" hidden></div><div class="nz-jdet" id="nzJdet" hidden aria-hidden="true"></div><div class="nz-walker" id="nzWalker"><span class="nz-ring"></span><span class="nz-peak" aria-hidden="true"></span><span class="nz-fig"></span><span class="nz-gz" aria-hidden="true">'+glyph('🧘','◎')+'</span></div></div>'+
      '<div class="nz-zones" id="nzZones"></div><div class="nz-rowslack" id="nzSlack" hidden></div><div class="nz-edges" id="nzEdges"></div>'+
      '<div class="nz-hint" id="nzHint" hidden></div><div class="nz-coach" id="nzCoach" hidden></div>'+
    '</div>'+
    '<div class="nz-cueline" id="nzCue" aria-live="polite"></div>'+controlsHTML()+'</div>';
}
function bindGame(){
  el.view=document.getElementById('nzView');el.world=document.getElementById('nzWorld');el.tiles=document.getElementById('nzTiles');
  el.cues=document.getElementById('nzCues');el.walker=document.getElementById('nzWalker');el.zones=document.getElementById('nzZones');el.edges=document.getElementById('nzEdges');el.slack=document.getElementById('nzSlack');
  el.ring=el.walker.querySelector('.nz-ring');el.peak=el.walker.querySelector('.nz-peak');el.walkerFig=el.walker.querySelector('.nz-fig');walkerArt();
  if(S&&S.daySense&&!S.daySenseShown){S.daySenseShown=true;setTimeout(()=>toast(fmt('tDaySense',{s:t('s_'+S.daySense)}),'hint',true),600)}
  fitHeight();layoutTile();fogKey='';renderTiles(true);camInit=false;frameView(16);renderCues();updateHUD();renderHint();placeToasts();
  el.view.addEventListener('pointerdown',onMapDown);el.view.addEventListener('click',onMapTap);
  el.edges.addEventListener('click',ev=>{ev.stopPropagation()});
  el.edges.addEventListener('pointerdown',ev=>{const b=ev.target.closest&&ev.target.closest('.nz-edge');if(!b||!S)return;
    // stranger 678c5dd7 (en 5): a press on an edge chip that sits over a place tile is a tap on that place (it walks there)
    {const r=el.world.getBoundingClientRect(),tx=Math.floor((ev.clientX-r.left)/tile),ty=Math.floor((ev.clientY-r.top)/tile);if(Object.values(map.places||{}).some(q=>q.x===tx&&q.y===ty)){b.style.pointerEvents='none';setTimeout(()=>{b.style.pointerEvents=''},900);return}}
    ev.stopPropagation();ev.preventDefault();edgeDownAt=performance.now();
    const c=cueList.find(x=>x.id===b.dataset.id);if(!c)return;S.lead=c.id;S.chosen=c.id;S.focus=c.id;S.focusAway=0;
    {const cid=c.id,f=()=>{const q=cueList.find(x=>x.id===cid)||c,d=S&&S.pos?Math.abs(q.x-S.pos.x)+Math.abs(q.y-S.pos.y):q.dist;return fmt('edgeTip',{g:CUE_GLYPH[q.sense]||'✨',a:ARROW[S&&S.pos?dir8(S.pos,q):q.dir]||'',h:q.known&&q.name?tr(q.name):tr(q.hint),n:d===1?t('tile1'):fmt('tiles',{n:d})})};toast(f(),'hint',true,true,null,f)}
    if(!U.hints.edge){U.hints.edge=1;persist();toast(t('edgeTip1'),'hint',true)}
    // stranger d848e482 (zh 3): the arrow takes you there
    if(c.reachable!==false&&!modal){S.chosen=c.id;goConsent({x:c.x,y:c.y,c})}renderCues()});
  document.querySelectorAll('[data-hold]').forEach(b=>{
    const k=b.dataset.hold;
    const on=e=>{e.preventDefault();try{b.setPointerCapture(e.pointerId)}catch(_){}b.classList.add('held');hold(k,true)};
    const off=e=>{if(!b.classList.contains('held'))return;b.classList.remove('held');hold(k,false)};
    b.addEventListener('pointerdown',on);b.addEventListener('pointerup',off);b.addEventListener('pointercancel',off);b.addEventListener('lostpointercapture',off);
    b.addEventListener('contextmenu',e=>e.preventDefault());
  });
}

/* ---------- input ---------- */
const heldDirs=[];let gazeKey=false,gazeBtn=false,spaceAct=false,keyPick=-1;
function applyDir(){const d=heldDirs.length?heldDirs[heldDirs.length-1]:null;if(S&&S.dir!==d&&!(d===null&&S.dir==null))ST.setDir(S,d);else if(S&&d&&arr(S.path).length)ST.setDir(S,d)}
// Q2: when a savour completes, Sit and gaze stops (time ×6 would race through the combo window); press again to keep gazing
let gazeLock=false;
function applyGaze(){if(!S)return;if(!gazeKey&&!gazeBtn)gazeLock=false;const on=(gazeKey||gazeBtn)&&!gazeLock;if(!!S.gazing!==on)ST.setGaze(S,on)}
// tt-10 bar B: of the coach line, the toasts, the tip card and the cue line only one shows at a time (answers to a tap first)
function leanSlot(){if(view!=='game'||modal)return;const vis=e=>!!e&&!e.hidden&&!!e.textContent.trim()&&e.getBoundingClientRect().height>0;
  const co=document.getElementById('nzCoach'),hn=document.getElementById('nzHint'),cu=document.getElementById('nzCue'),ts=toastRoot?[...toastRoot.querySelectorAll('.lw-toast:not(.out)')]:[];
  const order=[...ts.filter(e=>e.dataset.now||/(^|\s)(warn|sunset)(\s|$)/.test(e.className)),co,...ts.filter(e=>!(e.dataset.now||/(^|\s)(warn|sunset)(\s|$)/.test(e.className))),hn,cu];let won=false;
  for(const e of order){if(!e)continue;const ve=e===cu?vis(e.querySelector('.nz-cue-in')):vis(e);if(!won&&ve){won=true;e.classList.remove('nz-lean-off')}else{e.classList.add('nz-lean-off');if(e===co){tileCoachSince=0;if(coachHoldAt)coachHoldAt=performance.now()}}}} /* pace A3: a hidden tile coach starts fresh; time behind an urgent toast does not count for the hold coach */
// tt-10 bar B: the in-play cards (a walk that breaks a chain, the bake, dusk, the chain card, end-of-day) say one short line each;
// the evening result card and the journal keep their full text (scores belong on the result screen)
function leanCard(){if(!modal||!/^(walkBrk|bake|dusk|chain|endConfirm|invite)$/.test(modal.type))return;const d=modalRoot.querySelector('.lw-dialog');if(!d)return;
  for(const e of d.querySelectorAll('p,h2')){if(e.closest('.nz-steps')||e.closest('.nz-inv-when')||e.classList.contains('nz-inv-when')||e.classList.contains('lw-eyebrow')||e.querySelector('button,input,a,b'))continue;if(modal.type==='invite'&&(e.tagName==='H2'||e.classList.contains('nz-inv-text')))continue;const x=e.textContent;let y=lean(x);
    const m=y.match(/^.*?(?:[。！？]+[”"’」]?|(?<!\b(?:Mr|Mrs|Ms|Dr))[.!?]+[”"’]?(?=\s+["“‘A-Z]))/);if(m&&m[0].length<y.length&&/[\u4e00-\u9fffA-Za-z]{2}/.test(m[0]))y=m[0].replace(/^[“"]/,'').replace(/[”"]$/,'');if(y!==x.trim())e.textContent=y}}
let ihT=0;
function d1Auto(){return !!(P&&P.dayIndex===0)}
function hold(k,on){
  if(!S||view!=='game'||modal)return;
  /* tt-12 (scorer A 08:52Z, rule H): during the 1 s release flash (「品好了」) the act button is a label, not a press */
  if(k==='act'&&relFlash&&performance.now()<relFlash.lock)return;
  if(k==='act'&&on&&tileCoachSince&&!U.hints.tileTaught){U.hints.tileTaught=1;persist();tileCoachDue=0} /* pace C1: the tile coach ends when the player acts */
  if(k==='act'&&on&&relFlash){relFlash=null;const b0=document.getElementById('nzAct');if(b0)b0._k=''}
  // tt-10 bar A (DIFFICULTY.md, scorer A 05:41Z): Day 1 teaches one thing, go and hold; the hold is the slow savour, no pick to choose
  if(k==='act'&&d1Auto()){const v0=vw(),ch=arr(v0.raw&&v0.raw.choices),is=ch.findIndex(c=>c.k==='share'),i=is>=0?is:ch.findIndex(c=>c.k==='slow');
    if(on&&i>=0&&!S.savour&&!actHeld&&actMode().m==='savour')return hold('pick'+i,true);
    if(!on&&actHeld&&actHeld.pick!=null)return hold('pick'+actHeld.pick,false)}
  if(k==='gaze'){gazeBtn=on;applyGaze();if(on)noteGaze();return}
  if(/^pick\d$/.test(k)){const i=+k.slice(4);
    if(on){if(actHeld||S.savour)return;const c=arr(vw().raw.choices)[i];if(!c)return;let r=null;try{r=ST.pick(S,P,c.k)}catch(_){r=null}if(!r)return;
      actHeld={at:performance.now(),a:{m:'savour',k:c.k},t0:S.t,pick:i};actM=actHeld.a;tone([880],0,true);gazeBtn=true;applyGaze();renderAct();return}
    const h=actHeld;if(!h||h.pick!==i)return;actHeld=null;if(gazeBtn){gazeBtn=false;applyGaze()}pickRelease(h);return}
  if(k==='act'){
    if(on){const a=actMode();actM=a;tone([880],0,true);actHeld={at:performance.now(),a,t0:S.t};if(a.m==='savour'&&!U.hints.senseTip){U.hints.senseTip=1;persist();toast(t('tSenseTip'),'hint',true)}if(a.m==='wait'&&a.p!=='rest'&&!U.hints.waitTip){U.hints.waitTip=1;persist();toast(t('tWaitTip'),'hint',true)}if(a.m==='savour'||a.m==='wait'){gazeBtn=true;applyGaze();noteGaze()}return}
    const h=actHeld;actHeld=null;if(gazeBtn){gazeBtn=false;applyGaze()}
    if(h&&h.waited>=5&&h.a.m==='savour')toast(fmt(vw().raw.choice&&!d1Auto()?'tWaitedM':'tWaited',{n:Math.round(h.waited)}),'hint',false,true);
    if(peakRelease(h))return;
    // stranger 02f3b693: a hold says what it cost on the clock
    if(h&&S&&S.t-h.t0>=5&&h.a.m!=='savour')toast(fmt(h.a.m==='wait'&&h.a.p!=='rest'&&h.a.p!=='invite'&&!(vw().savour&&vw().savour.id)?'tCostWait':'actCost',{n:Math.round(S.t-h.t0)}),'hint',false,true);
    if(h&&h.a.m==='drift'&&performance.now()-h.at<ACT_TAP_MS*2){openModal({type:'dusk'});return}
    if(h&&h.a.m==='bake'&&performance.now()-h.at<ACT_TAP_MS*2){pendingModal=null;if(P&&!P.bake)openModal({type:'bake'});return}
    // a short tap on Go walks there; a long press was a wait (it let time pass), never a new walk
    if(h&&(h.a.m==='go'||h.a.m==='home')&&(vw().raw.choice||performance.now()-h.at<ACT_TAP_MS))goConsent(h.a);return}
  const i=heldDirs.indexOf(k);if(i>=0)heldDirs.splice(i,1);if(on)heldDirs.push(k);applyDir();if(on){noteWalk();lastCaught=null}
}
function releaseAll(){heldDirs.length=0;actHeld=null;gazeKey=false;gazeBtn=false;gazeLock=false;document.querySelectorAll('[data-hold].held').forEach(b=>b.classList.remove('held'));if(S){try{ST.setDir(S,null)}catch(_){}try{ST.setGaze(S,false)}catch(_){}}}
const KEYDIR={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',w:'up',W:'up',s:'down',S:'down',a:'left',A:'left',d:'right',D:'right'};
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&modal&&modal.type!=='evening'&&modal.type!=='quit'&&!(modal.type==='stake'&&quitDue())){closeModal();return}
  if(view!=='game'||modal||!S||e.ctrlKey||e.metaKey||e.altKey)return;
  const d=KEYDIR[e.key];
  if(d){e.preventDefault();if(!e.repeat)hold(d,true);return}
  if(e.key===' '||e.code==='Space'){if(document.activeElement&&document.activeElement.tagName==='BUTTON'&&!document.activeElement.dataset.hold){return}e.preventDefault();
    // tt-7b: on the choice clock Space is the big button (its label shows the price); with the priced ways up it does nothing
    if(vw().raw.choice){if(!e.repeat&&!spaceAct&&!actHeld&&document.getElementById('nzPicks').hidden){spaceAct=true;hold('act',true)}return}
    if(!gazeKey){gazeKey=true;applyGaze();noteGaze()}return}
  if(/^[1-3]$/.test(e.key)&&vw().raw.choice&&!e.repeat){const b=document.querySelector('[data-hold="pick'+(+e.key-1)+'"]');if(b&&!b.hidden&&!document.getElementById('nzPicks').hidden){e.preventDefault();keyPick=+e.key-1;b.classList.add('held');hold('pick'+keyPick,true)}return}
  if(e.key==='Enter'&&canEnd()&&!(document.activeElement&&document.activeElement.tagName==='BUTTON')){e.preventDefault();doEnd()}
});
document.addEventListener('keyup',e=>{
  const d=KEYDIR[e.key];if(d){const i=heldDirs.indexOf(d);if(i>=0){heldDirs.splice(i,1);applyDir()}return}
  if(e.key===' '||e.code==='Space'){if(spaceAct){spaceAct=false;hold('act',false)}if(gazeKey){gazeKey=false;applyGaze()}}
  if(/^[1-3]$/.test(e.key)&&keyPick===+e.key-1){const b=document.querySelector('[data-hold="pick'+keyPick+'"]');if(b)b.classList.remove('held');const k=keyPick;keyPick=-1;hold('pick'+k,false)}
});
G.addEventListener('blur',()=>releaseAll());
let edgeDownAt=0,mapDown=null;
function onMapDown(ev){if(!el.world)return;const r=el.world.getBoundingClientRect();mapDown={at:performance.now(),cx:ev.clientX,cy:ev.clientY,x:Math.floor((ev.clientX-r.left)/tile),y:Math.floor((ev.clientY-r.top)/tile)}}
function onMapTap(ev){
  if(!S||modal)return;
  if(performance.now()-edgeDownAt<900)return; // the click after an edge-chip press is the chip's, not a walk
  if(ev.target.closest&&ev.target.closest('button'))return;
  const r=el.world.getBoundingClientRect();let x=Math.floor((ev.clientX-r.left)/tile),y=Math.floor((ev.clientY-r.top)/tile);
  if(mapDown&&performance.now()-mapDown.at<800&&Math.abs(ev.clientX-mapDown.cx)<14&&Math.abs(ev.clientY-mapDown.cy)<14){x=mapDown.x;y=mapDown.y}mapDown=null;
  const tl=tileAt(x,y);if(!tl)return;
  if(!openZoneSet().has(tl.zone)){const z=zoneById(tl.zone);toast('🔒 '+(z?tr(z.name):'')+' · '+zoneHow(tl.zone),'warn');return}
  if(S.pos.x===x&&S.pos.y===y)return;
  heldDirs.length=0;
  // tt-7b: a tapped walk that breaks a live chain asks first, like the big button
  {const v=vw(),c=cueList.find(q=>q.x===x&&q.y===y&&q.catchable!==false),f=v.raw&&v.raw.choice&&v.comboLive&&(+v.combo||0)>=1?chainFate(v,c||{x,y}):'';if(f==='late'||f==='same'){goConsent(c?{x,y,c}:{x,y});return}}
  let res;try{res=ST.goTo(S,P,x,y)}catch(_){res={ok:false}}
  if(!res||res.ok===false){toast(tr(res&&res.reason)||t('noWay'),'warn');return}
  tapMark(x,y);if(!U.hints.tileTaught){U.hints.tileTaught=1;tileCoachDue=0;persist()}
  // Q2: tapping a cue on the map makes THAT cue the focus (the one whose glyph is drawn on the tile), so the line shows it
  const tc=cueList.find(c=>c.x===x&&c.y===y&&c.strength>0.01&&c.catchable!==false);
  if(tc){S.focus=tc.id;S.focusAway=0;S.lead=tc.id;S.chosen=tc.id}else S.chosen=null;
  noteWalk();cueList=cuesNow();renderCues();
}
// stranger 59761948 (zh 3): a walk answers at once: the tile ripples, the destination keeps a marker, a soft tick
function tapMark(x,y){if(!el.world||!isFinite(x)||!isFinite(y))return;try{tone([987.77],0,true)}catch(_){}
  const r=document.createElement('div');r.className='nz-ripple';r.style.left=(x*tile)+'px';r.style.top=(y*tile)+'px';r.style.width=r.style.height=tile+'px';el.world.appendChild(r);setTimeout(()=>r.remove(),700);
  let d=el.world.querySelector('.nz-dest');if(!d){d=document.createElement('div');d.className='nz-dest';el.world.appendChild(d)}d.style.left=(x*tile)+'px';d.style.top=(y*tile)+'px';d.style.width=d.style.height=tile+'px';d.hidden=false;d._x=x;d._y=y}
function destBeat(){const d=el.world&&el.world.querySelector('.nz-dest');if(!d||d.hidden||!S)return;const p=arr(S.path),e=p.length?p[p.length-1]:(S.step?{x:S.step.x,y:S.step.y}:null);if(!e||e.x!==d._x||e.y!==d._y)d.hidden=true}
let walkSteps=0;
function noteWalk(){if(hintNow===1&&walkSteps>=2)doneHint(1);tutGo()}
// GAMEPLAY-PLAN (b), director A3: day 1 guides the first walk and the first savour. Step 0: the first moment glows,
// the rest dims, the clock is frozen until you move. Step 1: hold the button to savour. Then the beats teach the rest.
const tutOn=()=>!!(S&&P&&P.dayIndex===0&&!S.ended&&!((U.hints&&U.hints.tut)>=2));
function tutGo(){if(tutOn()&&!(U.hints.tut>0)){U.hints.tut=1;store.write(UKEY,U);toast(t('coachWaits'),'hint',true)}}
function tutSavoured(){if(tutOn()&&U.hints.tut===1){U.hints.tut=2;store.write(UKEY,U)}if(!U.hints.tileTip&&!U.hints.tileTaught){U.hints.tileTip=1;store.write(UKEY,U);tileCoachDue=performance.now()+2500}}
let tileCoachDue=0,tileCoachSince=0;
// J3: the open invitation's real last arrival (she needs her stay before she goes); null once it can no longer be met
function invLast(v,extra){if(P&&P.dayIndex===0&&S&&!S.inviteSeen)return null;const iv=S&&S.invite;if(!iv||S.inviteDone||S.inviteAnswer||iv.to==null)return null;const last=iv.to-((+iv.need||20)-(+S.inviteGot||0));if((+v.t||0)+(+extra||0)>last)return null;return {iv,last,p:(tr((personById(iv.person)||{}).name)||'').split(/,| the | at |，/)[0]}}
// rule J (director 22:41Z, REFERENCES §4 move 1): Day 1's ★3 is the sense set, a 3-slot checklist; only a slow or shared savour ticks.
// It grades the star only: it never holds, gates or blocks anything (PA 22:44Z failsafe rule).
// tt-9 (signed plan option C): the set is the day's own: two senses on the guided route + one detour (engine senseSet)
const JDEF={senses:['sight','sound','taste'],detour:null};
const jDay=()=>(S&&S.jset&&arr(S.jset.senses).length===3)?S.jset:JDEF;
const JSET={includes:k=>jDay().senses.includes(k),get length(){return jDay().senses.length}};
// the start card shows the same set before the day: the seed is fixed, so a preview day is the real Day 1
function jPreview(){if(S&&S.jset)return S.jset;if(P&&(P.dayIndex||0)>0)return null;try{const P0=ST.newGame(seedOf()),S0=ST.newDay(P0);return S0.jset||null}catch(_){return null}}
const jOn=()=>false; // tt-10 fix round: the Day 1 sense set is not shown (bar A)
const jG=k=>CUE_GLYPH[k]||'·'; // glyphs only, one character each: the top bar keeps one row (11a); words go in aria-label
const jW=k=>tr(T['s_'+k]||{en:k,zh:k}).replace(/^\S+\s/,'');
function jLine(got,js){got=arr(got);js=js||jDay();return arr(js.senses).map(k=>jG(k)+(got.includes(k)?'✓':'')).join(' ')}
function jAria(js){js=js||jDay();return t('jGoal')+': '+arr(js.senses).map(jW).join(', ')}
function jDetourText(js){const d=js&&js.detour;return d?fmt('jDetour',{g:jG(d.sense),p:placeName(d.place),c:hm(d.to)}):''}
function jCard(m){if(!m||m.jSet==null)return '';const js=m.jsetDay||JDEF,got=arr(m.jSet),miss=arr(js.senses).filter(k=>!got.includes(k)),sv=arr(m.savoured).length;
  const st=1+(sv>=2?1:0)+(!miss.length?1:0),d=js.detour;
  const ms=miss.map(k=>jG(k)+' '+jW(k)+(d&&d.sense===k?(lang()==='zh'?'（'+placeName(d.place)+'）':' ('+placeName(d.place)+')'):'')).join(' · ');
  return '<p class="nz-goal"><b>'+esc('★'.repeat(st)+'☆'.repeat(3-st))+'</b> '+esc(miss.length?fmt('jMiss',{s:ms}):t('jDone'))+'</p><p class="nz-goal lw-muted">'+esc(t('jNext'))+'</p>'}
const tutFrozen=()=>tutOn()&&!(U.hints.tut>0)&&!S.step&&!arr(S.path).length&&!S.dir;
let actM=null,actHeld=null;const ACT_TAP_MS=450;
// tt-7b (director 17:43Z): a walk that breaks a live chain warns and needs a confirm
function goConsent(a){const v=vw();if(!wnOff()&&v.raw&&v.raw.choice&&a&&a.x!=null&&v.comboLive&&(+v.combo||0)>=1){const c=a.c||{x:a.x,y:a.y},f=chainFate(v,c);if(f==='late'||f==='same'){const pl=Object.values(map.places||{}).find(q=>q.x===a.x&&q.y===a.y),p=a.p||(a.c&&a.c.place?placeName(a.c.place):pl?tr(pl.name):t('actSpot')),n=v.raw.walkWaits?0:(walkMin(v,c)||0);
  openModal({type:'walkBrk',a,h:f==='same'?fmt('walkBrkSameH',{p}):n?fmt('walkBrkH',{n}):fmt('walkBrkLateH',{p}),b:fmt(f==='same'?'walkBrkTS':'walkBrkT',{c:+v.combo||1,p}),c:+v.combo||1,p});return}}actGo(a)}
function actGo(a){let r;try{r=ST.goTo(S,P,a.x,a.y)}catch(_){r={ok:false}}
  if(r&&r.ok!==false){tapMark(a.x,a.y);if(a.c){S.focus=a.c.id;S.focusAway=0;S.lead=a.c.id;S.chosen=a.c.id}lastCaught=null;noteWalk();cueList=cuesNow();renderCues()}
  else toast(tr(r&&r.reason)||t('noWay'),'warn',false,true)}
// while the button is held: a long press on Go lets time pass; arriving on a moment savours it (no re-routing ever)
// stranger 6b5a77f0 (zh 1, en 4): the 90-minute gap rule is said on the wait button and a let-time-pass hold stops
// HOLD_CAP minutes before it would break the chain (once per chain: hold again to let it go)
const HOLD_CAP=15;
function waitBrk(v,a){if(!v||!a||!(a.m==='wait'||a.m==='go')||a.p==='rest'||!v.comboLive||!S||S.lastCatchT==null)return false;const g=(ST.COMBO_GAP||90);return !(a.m==='wait'&&a.c&&a.c.phase==='coming'&&a.c.from!=null&&a.c.from-S.lastCatchT<=g)}
function phoneGoal(v){const pl=map&&map.places&&map.places.pier;return !!(pl&&phoneLive(v)&&!(v.pos.x===pl.x&&v.pos.y===pl.y))}
function actHoldBeat(){if(S)S.holdOpen=!!(actHeld&&gazeBtn&&S.savour);if(!actHeld||!S)return;{const am=actMode();if(am.m==='savour'&&actHeld.a.m!=='savour'){actHeld.waited=S.t-actHeld.t0;actHeld.a=am;
  // tt-7: on the choice clock a wait stops the moment it begins (the priced ways come up; no minute runs on by itself)
  if(actHeld.pick==null&&!S.savour&&vw().raw.choice)actHeld.stopped=true}}const am2=actMode(),m=am2.m;if((m==='wait'||(m==='go'&&performance.now()-actHeld.at>=ACT_TAP_MS))&&!actHeld.stopped){const v=vw();if(m==='wait'&&waitBrk(v,am2)&&v.comboLeft<=HOLD_CAP&&S._capFor!==S.lastCatchT){S._capFor=S.lastCatchT;actHeld.stopped=true;toast(fmt('tHoldCap',{n:Math.max(1,Math.ceil(v.comboLeft))}),'hint',false,true)}}
  const want=!actHeld.stopped&&(m==='savour'||m==='wait'||(m==='go'&&!vw().raw.choice&&performance.now()-actHeld.at>=ACT_TAP_MS));if(want!==gazeBtn){gazeBtn=want;applyGaze()}}
const WAIT_FAR=20;
function actMode(){const v=vw(),pos=v.pos;if(!S||!pos)return {m:'wait'};
  const ssA=(S.ctx||{}).sunset||1170,lateA=S.drifted||((P&&P.dayIndex||0)<=1&&v.t>=ssA-45),pe=arr(S.path).length?S.path[S.path.length-1]:null,elsewhere=!!(pe&&!(pe.x===map.home.x&&pe.y===map.home.y));
  // stranger 6b5a77f0 (zh 5): savouring at dusk, the button says 品完再回家, so Go home never looks like it cuts the moment short
  if(v.savour&&v.savour.id&&!isHome()&&(lateA||v.t>=ssA))return {m:'savour',p:'home'};
  // stranger/checker 02f3b693: near the lanterns (days 1-2) or after drifting, the button is the way home, never another moment
  if(!isHome()&&lateA&&!elsewhere)return {m:arr(S.path).length?'walkHome':'home',x:map.home.x,y:map.home.y};
  if(v.savour&&v.savour.id)return {m:'savour'};
  const h=cueList.find(c=>c.x===pos.x&&c.y===pos.y&&c.catchable!==false);
  // stranger 6b5a77f0 (zh 2): a moment here that starts much later never hides a live one elsewhere behind a wait
  // tt-9b (lw-tt8f careful runs lock at 32 s, 2e592f328): standing on the glowing ★3 detour, its moment is waited for, never redirected elsewhere
  if(h&&h.phase==='coming'&&h.from!=null&&h.from-v.t>WAIT_FAR&&!(jOn()&&S.jset&&S.jset.detour&&S.jset.detour.id===h.id)&&!(S.invite&&!S.inviteDone&&S.invite.x===pos.x&&S.invite.y===pos.y)&&!(pendingModal&&pendingModal.type==='bake')){if(phoneGoal(v)){const pl=map.places.pier;return {m:'go',x:pl.x,y:pl.y,p:placeName('pier'),ph:true,later:h}}const o=topCue();if(o&&o.reachable!==false&&o.phase!=='coming')return {m:'go',c:o,x:o.x,y:o.y,p:placeName(o.place),later:h}}
  // tt-7 (lw-ada-wait, red on 2d0a3f5f6): standing spends nothing now, so at the meeting place short of the stay the
  // button is the priced wait for the resident (a snap at the bakery is 10 of Ada's 20 minutes)
  {const iv=S.invite;if(v.raw&&v.raw.choice&&iv&&!S.inviteDone&&!S.inviteStayed&&pos.x===iv.x&&pos.y===iv.y&&v.t<(iv.to!=null?iv.to:1e9)&&!(h&&h.phase!=='coming')){
    const n=Math.max(1,Math.ceil((ST.INVITE_STAY||20)-(+S.inviteGot||0)+Math.max(0,(iv.from!=null?iv.from:0)-v.t)));return {m:'wait',p:'invite',n,who:(tr((personById(iv.person)||{}).name)||'').split(/,| the | at |，/)[0]}}}
  if(h)return {m:h.phase==='coming'?'wait':'savour',c:h,x:h.x,y:h.y};
  // tt-3 self-play: home after drifting offered Go -> Station; home near the lanterns rests instead
  if(isHome()&&(S.drifted||((P&&P.dayIndex||0)<=1&&v.t>=((S.ctx||{}).sunset||1170)-45)))return {m:'wait',p:'rest'};
  if(v.t>=ssA&&!isHome()&&!elsewhere)return {m:arr(S.path).length?'walkHome':'home',x:map.home.x,y:map.home.y};
  if(arr(S.path).length||S.stepLeft>0){const d=arr(S.path).length?S.path[S.path.length-1]:S.pos,pl=Object.values(map.places||{}).find(q=>q.x===d.x&&q.y===d.y);return {m:'walking',p:pl?tr(pl.name):t('actSpot')}}
  // stranger 6b5a77f0 (en 3): Ada's choice is made at the bakery; (en 1) then the phone is the next Go
  {const iv=S.invite;if(pendingModal&&pendingModal.type==='bake'&&pendingModal.s===S&&iv&&!P.bake){if(pos.x===iv.x&&pos.y===iv.y)return {m:'bake',p:tr((personById('baker')||{}).name)||''};return {m:'go',x:iv.x,y:iv.y,p:placeName(iv.place||'bakery')}}}
  // after five moments the afternoon can slide by first (day 1 must end in one sitting); the phone stays the next Go after that
  if(driftOk(v)&&S.driftAsked)return {m:'drift'};
  if(phoneGoal(v)){const pl=map.places.pier;return {m:'go',x:pl.x,y:pl.y,p:placeName('pier'),ph:true}}
  const c=topCue();if(c&&c.reachable!==false)return {m:'go',c,x:c.x,y:c.y,p:placeName(c.place)};
  return {m:'wait'}}
function renderAct(){const b=document.getElementById('nzAct');if(!b)return;if(relFlash&&S&&(S.step||arr(S.path).length))relFlash=null;/* round 2 (item 5): walking off ends the 「品好了」 flash */actM=actMode();const cost=actHeld&&gazeBtn&&S&&actM.m!=='savour'?Math.round(S.t-actHeld.t0):0;const vb=vw(),brk=!!(actM.c&&vb.comboLive&&vb.lastSense&&actM.c.sense===vb.lastSense&&vb.combo>1);const wb=waitBrk(vb,actM),left=wb?Math.max(0,Math.ceil(vb.comboLeft)):0;const k=actM.m+'|'+(actM.p||'')+(actM.n||'')+(actM.ph?'ph':'')+lang()+'|'+cost+'|'+(actM.m==='go'?goLabel(vb,actM):'')+'|'+brk+'|'+peakTeach+'|'+left+'|'+(U.hints.peakTaught?1:0)+'|'+(actM.m==='drift'&&driftBrk(vb)?1:0)+'|'+(relFlash&&performance.now()<relFlash.until?relFlash.txt:'')+'|'+(actHeld&&vb.savour&&vb.savour.id&&(+vb.savour.got||0)/(+vb.savour.need||40)>=peakOf(vb.savour).p0?1:0);
  if(b._k!==k){b._k=k;const sv0=vb.savour&&vb.savour.id?vb.savour:null,pastArc=!!(actHeld&&actM.m==='savour'&&sv0&&(()=>{const q=peakOf(sv0),f=(+sv0.got||0)/(+sv0.need||40);return f>=q.p0&&f<=q.p1})()),fl=relFlash&&performance.now()<relFlash.until?relFlash.txt:'';
    const L=fl?fl:peakTeach||pastArc?t('actLetGo'):cost>0?(wb?fmt('actCostBrk',{n:cost,m:left}):fmt('actCost',{n:cost})):{go:actM.ph?phoneGoLabel(vb):goLabel(vb,actM),walking:fmt('actWalking',{p:actM.p}),savour:t(actM.p==='home'?'actSavourHome':brk?'actBreak':!U.hints.peakTaught?'actSavourArc':'actSavour'),wait:actM.p==='rest'?t('actRest'):actM.c&&actM.c.phase==='coming'?fmt('actWaitCome',{e:hm(actM.c.from!=null?Math.max(+vb.t||0,+actM.c.from):+vb.t||0)})+(chainFate(vb,actM.c)==='late'?t('goLate'):''):actM.p==='invite'?fmt('actWaitInv',{p:actM.who,e:endAt(vb,actM.n)}):wb?fmt('actWaitBrk',{e:hm((+vb.t||0)+(+left||0))}):t('actWait'),bake:fmt('actBake',{p:actM.p}),home:homeGoLabel(vb),walkHome:t('actHome'),drift:fmt(driftBrk(vb)?'actDriftBrk':'actDrift',{h:driftH()})}[actM.m];
    const l=b.querySelector('.l'),L2=lean(L);if(l)l.textContent=EMOJI?L2:deEmoji(L2);b.dataset.mode=actM.m;b.classList.toggle('nz-act-flash',!!fl);if(fl&&performance.now()<relFlash.lock)b.setAttribute('aria-disabled','true');else b.removeAttribute('aria-disabled')}
  renderPicks();renderCoach()}
let coachHoldAt=0,coachHoldXY=null; /* pace A3/C1 (scorer B item 1): the hold coach stays until the hold is done */
function renderCoach(){const co=document.getElementById('nzCoach'),tg=document.getElementById('nzTut');if(!co||!tg)return;
  // tt-9 option C: the detour moment glows softly on the map (the same glyph as its slot) until it is collected or closes
  {const jd=document.getElementById('nzJdet'),d=jOn()&&S.jset&&S.jset.detour;const on=!!(d&&!arr(S.jSet).includes(d.sense)&&(+S.t||0)<=d.to);if(jd){jd.hidden=!on;if(on){const k=d.x+','+d.y+'|'+tile;if(jd._k!==k){jd._k=k;jd.style.left=(d.x*tile)+'px';jd.style.top=(d.y*tile)+'px';jd.style.width=jd.style.height=tile+'px';jd.textContent=jG(d.sense)}}}}
  let txt='',x=null,y=null;const a=actM||{};
  {const v=vw();if(!modal&&!U.hints.pickTaught&&v.raw&&v.raw.choice&&arr(v.raw.choices).length&&!d1Auto()){txt=t('coachPick')}}
  // director 20:33Z: the first tile tap is taught once, with a pointer on a real tile (gone after a tile tap or 12 s on screen)
  if(!txt&&!modal&&tileCoachDue&&!U.hints.tileTaught&&performance.now()>=tileCoachDue&&S&&!S.ended&&!hintNow){const v=vw();if(!actHeld&&!(v.savour&&v.savour.id)&&!(v.raw&&v.raw.choice&&arr(v.raw.choices).length)&&(tileCoachSince||(!v.moving&&!inGap()&&!(arr(S.path).length||S.step)&&performance.now()-lastDownAt>1000))){ /* tt-9 (lw-tt8d T): once up, it stays while walking, when a tap re-routes; pace A3 (b2 probe): it never starts right after a tap or mid-walk */const hn=document.getElementById('nzHint'),hr=hn&&!hn.hidden?hn.getBoundingClientRect():null,vv=document.getElementById('nzView'),vr=vv&&vv.getBoundingClientRect(),wr=el.world&&el.world.getBoundingClientRect(),inV=q=>!(hr&&hr.height&&wr&&wr.top+(q.y+1)*tile>hr.top-4&&wr.top+q.y*tile<hr.bottom)&&!!(vr&&wr&&vr.height)&&wr.left+q.x*tile>=vr.left+4&&wr.left+(q.x+1)*tile<=vr.right-4&&wr.top+q.y*tile>=vr.top+4&&wr.top+(q.y+1)*tile<=vr.bottom-4;
    // (lw-tt8d T red on ec3421f5f): the lit tile is one you can see and tap; an off-screen target never gets the pointer
    const t0=topCue(),pos=S.pos,c=t0&&inV(t0)?t0:cueList.find(q=>q.catchable!==false&&q.reachable!==false&&q.inTime!==false&&q.strength>=0.3&&!(pos&&q.x===pos.x&&q.y===pos.y)&&inV(q));let c2=c&&c.reachable!==false?c:null;if(!c2&&pos){/* tt-9b (lw-tt8d T, diag 05:08Z): standing in a wait with no lit tile in view, the pointer goes to the glowing detour, else the nearest open place you can see */const d=jOn()&&S.jset&&S.jset.detour,ok=q=>q&&inV(q)&&!(q.x===pos.x&&q.y===pos.y);if(ok(d)&&!arr(S.jSet).includes(d.sense))c2=d;else{const oz=openZoneSet();c2=Object.values(map.places||{}).filter(q=>ok(q)&&oz.has(q.zone)).sort((a,b)=>(Math.abs(a.x-pos.x)+Math.abs(a.y-pos.y))-(Math.abs(b.x-pos.x)+Math.abs(b.y-pos.y)))[0]||null}}if(c2){txt=t('coachTile');x=c2.x;y=c2.y;const n=performance.now();if(!tileCoachSince)tileCoachSince=n;else if(S&&(arr(S.path).length||S.step)){U.hints.tileTaught=1;persist();tileCoachDue=0}}}}
  if(txt!==t('coachTile'))tileCoachSince=0; /* pace A3 (review): once hidden, a re-show starts fresh: the start guard and its reading time apply again */
  if(!txt&&tutOn()&&!modal){const st=U.hints.tut||0;if(st===0&&a.c){txt=t('coachGo');x=a.c.x;y=a.c.y}else if(st===1&&(coachHoldAt?(a.m==='savour'||performance.now()-coachHoldAt<readMs(t('coachHold'))):(a.m==='savour'&&!(arr(S.path).length||S.step)&&!vw().moving&&performance.now()-lastDownAt>1000))){txt=t('coachHold');if(!coachHoldAt)coachHoldAt=performance.now();if(a.m==='savour'&&a.c)coachHoldXY={x:a.c.x,y:a.c.y};if(coachHoldXY){x=coachHoldXY.x;y=coachHoldXY.y}}else{coachHoldAt=0;coachHoldXY=null}}else if(!tutOn()){coachHoldAt=0;coachHoldXY=null}
  // tt-8b (lw-tt8d M red on 8b1bc6e12): one message at a time: the coach line (on the real control) wins; a live hint toast goes back to the queue
  if(txt&&toastRoot)[...toastRoot.querySelectorAll('.lw-toast:not(.out):not([data-now])')].reverse().forEach(e=>{if(!e._q||/^(sunset|warn)$/.test(e._q.cls||''))return;e._gone=true;e.remove();toastLive=Math.max(0,toastLive-1);toastQ.unshift(e._q)});
  txt=lean(txt);const k=txt+'|'+x+','+y+'|'+tile;if(co._k===k)return;co._k=k;co.hidden=!txt;co.textContent=txt;
  tg.hidden=x==null;if(x!=null){tg.style.left=(x*tile)+'px';tg.style.top=(y*tile)+'px';tg.style.width=tg.style.height=tile+'px'}
  const tc=!!txt&&txt===t('coachTile');co.classList.toggle('tile',tc);tg.classList.toggle('tile',tc);
  // (lw-tt8d T red): the line never sits on the tile it points at: a tile in the lower half puts the line at the top
  {const vv=document.getElementById('nzView'),wr=el.world&&el.world.getBoundingClientRect(),vr=vv&&vv.getBoundingClientRect();co.classList.toggle('top',!!(x!=null&&wr&&vr&&vr.height&&wr.top+(y+0.5)*tile>vr.top+vr.height*0.55))}
  const b=document.getElementById('nzAct');if(b)b.classList.toggle('pulse',!!txt&&!tc)}
function noteGaze(){}

/* ---------- game loop ---------- */
// Appeal (feel): the way home is a small race. An hour before sunset you hear how far home is; while the lanterns
// are lit and you are out, the clock turns warm and a soft lantern tick quickens as they burn down.
let lastTick=0,newWays=[],newWaysUntil=0,lastInput=0;
// the per-day nudge count lives in P (P.nudge={day,n}) so a reload mid-day cannot reset the cap
const nudges=()=>P&&isObj(P.nudge)&&P.nudge.day===P.dayIndex&&Number.isFinite(P.nudge.n)?P.nudge.n:0;
// appeal (feel): a player who just watches gets a gentle word after a while (twice a day at most), never a scolding
['keydown','pointerdown','touchstart'].forEach(k=>document.addEventListener(k,()=>{lastInput=performance.now()},{passive:true,capture:true}));
function idleNudge(now){if(P&&P.phone&&!P.phone.gone&&P.dayIndex===0)return; // cut for the phone: on day 1 its buzz is the nudge
  if(!lastInput)lastInput=now;const v=vw();if(v.moving||(v.savour&&v.savour.id)||v.gazing||S.ended){lastInput=Math.max(lastInput,now-6000);return}
  const nn=nudges();if(nn>=2||now-lastInput<(nn?30000:12000))return;if(P){P.nudge={day:P.dayIndex,n:nn+1};persist()}lastInput=now;const c=topCue();
  toast(c?fmt('tNudge',{a:way(c)}):t('tNudgeQuiet'),'hint');try{G.MorrowwishAudio&&G.MorrowwishAudio.note&&G.MorrowwishAudio.note(659.25)}catch(_){}}
// The work phone: on day 1 the old boss wants a 9:00 standup. Throw the phone off the pier before 9:00 (+80) or later (+30);
// until then it buzzes. A real fork from the first second: the bakery chain is right here, the pier is the other way.
const PHONE_DUE=540,PHONE_EARLY=80,PHONE_LATE=30;
// scorer F r3: day 1 must be finishable in one sitting. After EVE_K moments the afternoon can slide by (a card, and
// Menu → Drift to dusk), so a first session reaches the lantern walk home and the evening card
const EVE_K=5,DRIFT_LEAD=25;
// supervisor tt-6: the drift breaks the chain when the jump to dusk outlasts what is left of the gap
const driftBrk=v=>!!(v&&v.comboLive&&S&&(((S.ctx||{}).sunset||1170)-DRIFT_LEAD-v.t)>=(+v.comboLeft||0));
const driftOk=v=>!!(S&&P&&P.dayIndex===0&&!S.ended&&!S.drifted&&arr(S.caught).length>=EVE_K&&v&&v.t<((S.ctx||{}).sunset||1170)-60);
function eveRow(v){if(!S||!P||P.dayIndex!==0||S.ended||S.drifted||v.t>=((S.ctx||{}).sunset||1170)-60)return '';const n=EVE_K-arr(S.caught).length;
  return n>1?fmt('eveIn',{n}):n===1?t('eveIn1'):S.driftAsked?t('eveReady'):''}
// a scene card waits until the toasts on screen have been read (openModal clears them)
let pendingModal=null,comboT=0;
function modalBeat(){if(!pendingModal&&!modal&&ruleBack.length){toastQ.unshift(...ruleBack.splice(0));pumpToasts()} /* pace C1: the card was dropped, the tip comes back */
  if(!pendingModal||modal||actHeld||inGap())return; // supervisor 20:20Z: a queued card never cuts a hold
  if(pendingModal.s!==S||!S||S.ended){pendingModal=null;return}
  if(pendingModal.type==='dusk'&&!driftOk(vw())){pendingModal=null;return}
  {const v=vw();if((v.savour&&v.savour.id)||v.moving||arr(S.path).length||S.stepLeft>0)return}
  if(pendingModal.type==='bake'&&P.bake){pendingModal=null;return}
  if(pendingModal.type==='invite'&&(S.inviteAnswer||S.inviteDone||!S.invite)){pendingModal=null;return}
  if(pendingModal.type==='bake'){const iv=S.invite,v=vw();if(iv&&v.pos&&!(v.pos.x===iv.x&&v.pos.y===iv.y)){if(!S.bakeAway){S.bakeAway=true;{const f=()=>fmt('tBakeAway',{p:personName('baker'),a:way({x:iv.x,y:iv.y})});toast(f(),'meet',false,false,null,f)}}return}}if(toastLive||toastQ.length)return;if(coachReading())return;const m={type:pendingModal.type};pendingModal=null;openModal(m)}
/* pace A3 (review): a coach line that is up keeps its reading time before a queued card covers it (bounded: readMs from when it showed) */
function coachReading(){const n=performance.now();return !!((tileCoachSince&&n-tileCoachSince<readMs(t('coachTile')))||(coachHoldAt&&n-coachHoldAt<readMs(t('coachHold'))))}
function eveBeat(){modalBeat();if(toastQ.length&&!toastLive)pumpToasts();
  if(S&&P&&arr(S.caught).length&&!(P.dayFirst&&P.dayFirst.day===(P.dayIndex||0))){const m=MOM[S.caught[0]];if(m){P.dayFirst={day:P.dayIndex||0,place:m.place};persist()}}
  // director 17:43Z: the postman's invite stays until it is answered (day 1: its card after the first moment)
  if(S&&!modal&&!pendingModal&&S.inviteCardDue&&S.invite&&!S.inviteAnswer&&!S.inviteDone&&arr(S.caught).length>=1){S.inviteCardDue=false;pendingModal={type:'invite',s:S};return}
  if(!S||modal||pendingModal||!driftOk(vw()))return;const v=vw();if(S.driftAsked||v.moving||arr(S.path).length||S.stepLeft>0||(v.savour&&v.savour.id))return;S.driftAsked=true;persist();pendingModal={type:'dusk',s:S}}
function driftH(){if(!S)return 0;const b=((S.ctx||{}).sunset||1170)-DRIFT_LEAD;return Math.max(0,Math.round((b-S.t)/60))}
function doDrift(){if(!S)return;const v=vw();if(!driftOk(v)){closeModal();return}const ss=(S.ctx||{}).sunset||1170;
  let evs=[];try{evs=arr(ST.drift(S,P,ss-DRIFT_LEAD))}catch(_){evs=[]}S.drifted=true;modal=null;renderModal();
  for(const e of evs)onEvent(e);const hw=homeWalk(vw()),d=hw.steps;
  {const f=()=>fmt('tDrift',{t:hm(ss),a:way({x:map.home.x,y:map.home.y})||t('actSpot')});toast(f(),'sunset',true,false,null,f)}void d;
  camInit=false;renderCues();updateHUD();persist()}
function duskHTML(){const v=S?vw():null,br=driftBrk(v);return '<p class="lw-eyebrow">'+esc(fmt('duskEye',{d:((S&&S.dayIndex)||0)+1,w:t('pod'+partOfDay(S?S.t:0))}))+'</p><h2>'+esc(t('duskQ'))+'</h2><p>'+esc(t('duskText'))+'</p>'+(()=>{if(!S)return '';const a=S.t,b=((S.ctx||{}).sunset||1170)-DRIFT_LEAD,d=Math.max(0,Math.floor(b)-Math.floor(a));return '<p class="nz-bake-cost"><b>'+esc(fmt('duskSkip',{a:hm(a),b:hm(b),h:Math.floor(d/60),m:d%60}))+'</b></p>'})()+(()=>{const x=br?fmt('duskBrk',{n:Math.min(v.combo,99)}).trim():'';return x?'<p class="nz-bake-cost"><b>'+esc(x)+'</b></p>':''})()+
  '<div class="lw-row end">'+btn('closeModal',t('duskStay'))+btn('drift',fmt('duskGo',{h:driftH()})+(driftBrk(S?vw():null)?t('goBrkW'):''),'primary')+'</div>'}
// ---------- 6. Ada's invitation gets a scene with a choice: time for points, or the sea sooner ----------
function bakeHTML(){const pe=personById('baker')||{};return '<div class="nz-inv-card"><div class="nz-inv-face" aria-hidden="true">'+esc(pe.icon||'🥖')+'</div><div>'+
  '<p class="lw-eyebrow">'+esc(t('bakeEye'))+'</p><h2>'+esc(tr(pe.name)||'')+'</h2>'+/* tt-12 (bar B): one sentence per tap */storySteps(['bakeL1','bakeL2','bakeL3'].map(k=>t(k)))+bakeCostHTML()+'</div></div>'+
  '<div class="lw-row end">'+btn('bakeTake',t('bakeTake'))+btn('bakeKnead',fmt('bakeKnead',{e:S?endAt(vw(),20):''}),'primary')+'</div>'}
// stranger 59761948 (zh 2): the 20 minutes are shown as clock time and as what they would cost
function bakeCostHTML(){if(!S)return '';const t0=S.t,t1=t0+20,v=vw();let cs=[];try{cs=cuesNow()}catch(_){cs=cueList}
  const lost=[...new Set(cs.filter(c=>c.catchable!==false&&c.inTime!==false&&c.to<t1+(c.eta||0)).map(c=>placeName(c.place)))];
  const ph=phoneLive(v)&&t0<PHONE_DUE&&t1>=PHONE_DUE;
  /* tt-13 (release lead 09:22Z, bar B at 320): the cost box is ONE line of at most 20 Han (12 English words), no points */
  const zh=lang()==='zh',hd=fmt('bakeCost',{a:hm(t0),b:hm(t1)}),cap=x=>zh?hanN(x)<=20:x.split(/\s+/).filter(w=>/[A-Za-z]/.test(w)).length<=12,line=x=>hd+(zh?'，':'; ')+x+(/…$/.test(x)?'':zh?'。':'.');
  let tx=line(t('bakeSafe'));if(lost.length){let n=lost.length;tx=line(fmt('bakeLose',{l:lost.join(zh?'、':', ')}));while(!cap(tx)&&n>1){n--;tx=line(fmt('bakeLose',{l:lost.slice(0,n).join(zh?'、':', ')+(zh?'等':'…')}))}if(!cap(tx))tx=line(t('bakeLoseSome'))}else if(ph)tx=line(t('bakePhone'));
  return '<p class="nz-bake-cost"><b>'+esc(tx)+'</b></p>'}
function doBake(knead){if(!S||!P)return;P.bake={day:P.dayIndex,c:knead?'knead':'take'};let evs=[];
  if(knead){try{evs=arr(ST.drift(S,P,S.t+20))}catch(_){evs=[]}}S.points=(+S.points||0)+(knead?30:10);modal=null;renderModal();
  for(const e of evs)onEvent(e);toast(t(knead?'tKnead':'tTake'),'meet');tone(knead?[523.25,659.25,783.99]:[659.25,783.99],140,true);renderCues();updateHUD();persist()}
let phoneK='',phoneV=null;
function phoneTo(v){const pl=map&&map.places&&map.places.pier;if(!pl||!v.pos)return null;
  const k=[v.pos.x,v.pos.y,Math.floor(v.t/15),arr(v.raw&&v.raw.zones).join(),arr(v.raw&&v.raw.gear).join(),arr(P&&P.revealed).length].join('|');if(k===phoneK&&phoneV)return phoneV;let r=null; // scorer F r5 nit: no walk plan every frame
  try{if(ST.stepMinutes)r=walkPlan(map.w,map.h,(x,y)=>ST.stepMinutes(S,P,x,y,v.t),v.pos,pl)}catch(_){r=null}
  const d=Math.abs(pl.x-v.pos.x)+Math.abs(pl.y-v.pos.y);if(!r)r={steps:d,min:d*2.5};phoneK=k;phoneV={pl,steps:r.steps,min:r.min,a:way(pl)};return phoneV}
// real seconds to 9:00 at the speed time runs now (holding Sit and gaze runs it several times faster)
function phoneSecs(v){if(v.raw&&v.raw.choice)return Math.max(0,Math.ceil(PHONE_DUE-v.t));const rate=v.gazing?(+(v.raw&&v.raw.gazeRate)||6):1;return Math.max(0,Math.ceil((PHONE_DUE-v.t)*msPerMin()/rate/1000))}
const phoneLive=v=>{const ph=P&&P.phone;return !!(ph&&!ph.gone&&S&&!S.ended&&v&&v.pos&&P.dayIndex===0)};
const phx=x=>String(x).replace(/ {2,}/g,' ').replace(/ ([.。:：])/g,'$1');
function phoneLine(v,short){return phx(phoneLine0(v,short))}
function phoneLine0(v,short){if(!phoneLive(v))return '';const w=phoneTo(v);if(!w)return '';const n='',s=phoneSecs(v);
  if(v.t>=PHONE_DUE)return fmt('phoneLate',{a:w.a,n});
  const M=v.raw&&v.raw.choice?'M':'';if(!(v.raw&&v.raw.walkWaits)&&w.min>PHONE_DUE-v.t)return fmt('phoneHurry'+M,{a:w.a,n,s});
  return fmt((short||innerWidth<400?'phoneShort':'phoneRow')+M,{a:w.a,n,s})}
// the phone as the second way on the cue line, so everyone who follows the line meets the choice
function phoneFork(v){if(!phoneLive(v))return '';const w=phoneTo(v);if(!w||!w.steps)return '';const n='';
  const M=v.raw&&v.raw.choice?'M':'',k=v.t>=PHONE_DUE?'cueOrPhoneLate':(!(v.raw&&v.raw.walkWaits)&&w.min>PHONE_DUE-v.t?'cueOrPhoneHurry':'cueOrPhone')+M;
  return '<br><small class="nz-alt nz-phone-alt">'+esc(phx(fmt(k,{a:w.a,n,s:phoneSecs(v)})))+'</small>'}
function phoneBuzz(){try{const A=G.MorrowwishAudio;if(A&&A.note){A.note(196);setTimeout(()=>{try{A.note(196)}catch(_){}},160)}}catch(_){}}
function phoneBeat(){if(!S||!P||S.ended||modal)return;const v=vw();if(!v.pos)return;
  if(!P.phone){if(P.dayIndex!==0||v.t<300||!arr(S.caught).length)return;P.phone={day:null,gone:false,at:P.dayIndex,v:2};const w=phoneTo(v);
    toast(phx(fmt('phoneBuzz',{a:w?w.a:'',n:''})),'hint',true);phoneBuzz();persist();return}
  const ph=P.phone;if(ph.gone)return;const pl=map.places.pier;
  if(pl&&v.pos.x===pl.x&&v.pos.y===pl.y){const pts=P.dayIndex===0&&v.t<PHONE_DUE?PHONE_EARLY:PHONE_LATE;S.points=(+S.points||0)+pts;ph.gone=true;ph.day=P.dayIndex;
    toast(fmt('phoneGone',{p:pts}),'grant',true,true);if(el.walker){el.walker.classList.add('nz-splash');setTimeout(()=>el.walker&&el.walker.classList.remove('nz-splash'),1600)}tone([523.25,659.25,783.99,1046.5],180,true);persist();return}
  if(P.dayIndex!==0)return;
  if(ph.v!==2){ph.v=2;if(v.t>=PHONE_DUE&&ph.nine==null){ph.nine=true;persist();return}}
  if(v.t>=PHONE_DUE&&!ph.nine){ph.nine=true;S.phoneK=Math.floor(v.t/120);toast(t('phone9'),'hint',true);phoneBuzz();persist();return}
  const k=Math.floor(v.t/120);if(v.t>=PHONE_DUE&&S.phoneK!==k&&(S.phoneN||0)<3){if(S.phoneK!=null){S.phoneN=(S.phoneN||0)+1;toast(t('phoneAgain'),'hint',true);phoneBuzz()}S.phoneK=k}}
function duskBeat(now){if(S&&S.dayIndex<=1)return; // days 1-2: the lanterns wait, no race
  const v=vw(),ss=(S.ctx||{}).sunset||1170,out=ss+(ST.LANTERN_MIN||90),pos=v.pos,away=!isHome();
  // warn by distance only: as soon as the walk home (plus DUSK_MARGIN) would use up the time before the lanterns go out
  if(!S.duskWarned&&away&&pos&&v.t<out&&v.t>=ss-240){const hw=homeWalk(v);
    if(duskDue(v.t,ss,out,hw.min)){S.duskWarned=true;const d=hw.steps,rc=homeRace(v.t,out,hw.min,v.raw&&v.raw.choice?1000:msPerMin());
      toast(fmt(v.raw&&v.raw.choice?'tDuskM':'tDusk',{a:ARROW[dir8(pos,map.home)]||'',n:d===1?t('tile1'):fmt('tiles',{n:d}),w:rc.walk,s:rc.left}),'sunset')}}
  const lit=v.t>=ss&&v.t<out&&away&&!S.lanternHome;const ck=document.querySelector('.nz-clock');if(ck)ck.classList.toggle('hurry',lit);
  if(lit){const m=out-v.t,gap=Math.max(450,Math.min(1600,m/90*1600));if(now-lastTick>gap){lastTick=now;try{G.MorrowwishAudio&&G.MorrowwishAudio.note&&G.MorrowwishAudio.note(m<20?987.77:880)}catch(_){}}}}
// tt-5 active savour (director APPROVED WITH CHANGES). Each savour has one seeded peak, drawn as a gold arc from the
// start of the hold; letting go inside it is 'best' (+20, the rest of the minutes saved). Only the first, taught peak
// freezes the ring and says 「松手！」. An early release slips 30% only after that, and never when you are leaving.
let peakFreezeUntil=0,peakTeach=false,peakSeen='',slipAt=null;
function peakOf(sv){const need=+sv.need||40,fill=need/((ST.GAZE)||6)*((ST.REAL_MS_PER_MIN)||333);let h=0;const k=sv.id+'|'+(P?P.dayIndex:0);for(let i=0;i<k.length;i++)h=(h*31+k.charCodeAt(i))>>>0;
  const p0=0.55+0.17*((h%1000)/1000),w=Math.max(0.12,Math.min(0.3,600/Math.max(1,fill)));return {p0,p1:Math.min(0.9,p0+w)}}
function peakBeat(sv){if(!el.peak)return;if(!(sv&&sv.id)){el.peak.className='nz-peak';peakTeach=false;return}
  const pk=peakOf(sv),f=Math.min(1,(+sv.got||0)/(+sv.need||40)),hot=f>=pk.p0&&f<=pk.p1;
  el.peak.style.setProperty('--f',(f*100).toFixed(1)+'%');el.peak.style.setProperty('--p0',(pk.p0*100).toFixed(1)+'%');el.peak.style.setProperty('--p1',(pk.p1*100).toFixed(1)+'%');
  el.peak.className='nz-peak on'+(hot?' hot':'');const key=sv.id+'|'+sv.startT;
  if(hot&&peakSeen!==key){peakSeen=key;try{tone([1318.5,1567.98],70,true)}catch(_){}
    if(!U.hints.peakTaught&&actHeld&&!tmOff()){peakTeach=true;peakFreezeUntil=performance.now()+1500}}
  if(peakTeach&&performance.now()>peakFreezeUntil+50&&!hot){peakTeach=false;U.hints.peakTaught=1;persist()}}
// tt-7 core loop: the release commits the held way. Below 15% it cancels (no time spent); otherwise the way's full time
// is spent and the label says how it went: 最佳 (in the gold arc), 早了一点 (before it, points scale), 晚了一点 (after it)
function pickRelease(h){if(!S)return;S.holdOpen=false;const sv=S.savour;if(!sv||!sv.kind){renderAct();return}
  const f=Math.min(1,(+sv.got||0)/(+sv.need||1)),arc=sv.kind!=='snap',pk=peakOf(sv);
  // a release while 「松手！」 is on the button scores best, whatever frame the ring has reached since (honest cue)
  const grade=arc?(arcShown||(f>=pk.p0&&f<=pk.p1)?'best':f>pk.p1?'late':'early'):(f>=1-1e-6?'late':'early');arcShown=false;arcAt=0;
  // a press shorter than a tap never commits, whatever the ring reached (a snap fills in about half a second)
  let r=null;if(h&&performance.now()-(+h.at||0)<PICK_TAP_MS){S.savour=null;r={cancel:true}}else{try{r=ST.commit(S,P,grade)}catch(_){r=null}}peakTeach=false;peakFreezeUntil=0;
  // a tap is never dead: the button it was on says to hold it (and nothing was spent)
  if(!r||r.cancel){{const tx0=t(sv.kind==='snap'?'tapHoldSnap':'tapHold')+' · '+t('relCancel');tapFlash={i:h.pick,txt:tx0,until:performance.now()+Math.max(1400,readMs(tx0))}}box_k();renderCues();updateHUD();return}
  if(!U.hints.pickTaught){U.hints.pickTaught=1}if(grade==='best'&&!U.hints.peakTaught)U.hints.peakTaught=1;
  const n=Math.round(+r.points||0),nf=sv.kind!=='snap'?savFlash(r.events):null;flashAct(nf||(grade==='best'?fmt('relBest2',{n}):grade==='early'?fmt('relEarly',{n}):sv.kind==='snap'?fmt('relSnap',{n}):fmt('relLate',{n})),nf?1600:0);
  for(const e of arr(r.events))onEvent(e);cueList=cuesNow();renderCues();updateHUD();persist()}
const pkWalk=new Map();
function walkRaw(v,c){if(!c||!v||!v.pos)return null;walkMin(v,c);const k=[v.pos.x,v.pos.y,c.x,c.y,Math.floor(v.t/15)].join('|');return pkWalk.get(k)}
function walkMin(v,c){if(!c||!v.pos)return null;const k=[v.pos.x,v.pos.y,c.x,c.y,Math.floor(v.t/15)].join('|');if(pkWalk.has(k)){const m=pkWalk.get(k);return m==null?null:Math.max(1,Math.round(m))}let r=null;
  try{if(ST.stepMinutes)r=walkPlan(map.w,map.h,(x,y)=>ST.stepMinutes(S,P,x,y,v.t),v.pos,{x:c.x,y:c.y})}catch(_){r=null}if(pkWalk.size>40)pkWalk.clear();pkWalk.set(k,r?r.min:null);return r?Math.max(1,Math.round(r.min)):null}
// tt-7b (director 17:25Z): does going to c keep the chain? Counts the walk (free on days 1-2) and any wait for it to begin
function chainFate(v,c){if(!c||!S||!v.comboLive||!S.lastSense||S.lastCatchT==null)return '';if(S.lastSense!=='carry'&&c.sense&&c.sense===S.lastSense)return 'same';
  const free=!!(v.raw&&v.raw.walkWaits),wr=free?0:walkRaw(v,c);if(wr==null&&!(v.pos&&c.x===v.pos.x&&c.y===v.pos.y))return '';const wm=wr||0,arrive=v.t+wm,start=c.phase==='coming'&&c.from!=null?Math.max(arrive,c.from):arrive;return start-S.lastCatchT<=(ST.COMBO_GAP||90)?'keep':'late'}
// tt-8 (director 18:18Z): time as an end time, not a count of minutes; dusk is said in words
function endAt(v,min){const e=(+v.t||0)+(+min||0);return hm(e)+(e>=((S&&S.ctx||{}).sunset||1170)?t('endDusk'):'')}
const wedge=m=>m<=15?'◔':m<=35?'◑':'◕';
// tt-8: the time to dusk is a sun sliding along a bar (the words stay for screen readers and the title)
function duskBar(h,v,txt,td){const e=h&&h.querySelector('.nz-tdusk');if(!e)return;e.hidden=!txt;if(!txt)return;if(e._k===txt)return;e._k=txt;e.setAttribute('aria-label',txt);e.title=txt;
  const ss=(S&&S.ctx||{}).sunset||1170,f=Math.max(0,Math.min(1,1-(Math.max(0,td)/Math.max(60,ss-300))));e.style.setProperty('--f',(f*100).toFixed(1)+'%');e.classList.toggle('low',td<=60)}
// tt-8 (D t7c-zh-043): at a moment that has not begun, the line says when it begins and whether the chain will still be on
function soonText(v,c){const st=c.from!=null?Math.max(+v.t||0,+c.from):+v.t||0,late=chainFate(v,c)==='late';return fmt(late?'cueSoonLate':'cueSoon',{h:tr(c.hint),s:hm(st)})}
function walkTag(v,c){if(!(v.raw&&v.raw.choice)||!c)return '';if(v.raw.walkWaits)return t('altFree');const n=walkRaw(v,c);return n==null?'':fmt('altWalk',{e:endAt(v,n)})}
function choiceOn(){try{return !!(S&&P&&(vw().raw||{}).choice)}catch(_){return false}}
function homeGoLabel(v){const h=map&&map.home;if(!(v.raw&&v.raw.choice)||!h)return t('actHome');if(v.raw.walkWaits)return t('actHome')+t('altFree');const n=walkRaw(v,{x:h.x,y:h.y});return t('actHome')+(n==null?'':fmt('altWalk',{e:endAt(v,n)}))}
function phoneGoLabel(v){const pl=map&&map.places&&map.places.pier;if(!(v.raw&&v.raw.choice)||!pl)return t('actGoPhone');const c={x:pl.x,y:pl.y},f=chainFate(v,c);return t('actGoPhone')+walkTag(v,c)+(f==='late'?t('goLate'):'')}
function goLabel(v,a){if(!(v.raw&&v.raw.choice))return fmt('actGo',{p:a.p});const free=!!v.raw.walkWaits,wm=free?0:walkMin(v,a);if(!free&&wm==null)return fmt('actGo',{p:a.p});
  const f=chainFate(v,a.c||{x:a.x,y:a.y}),x=f==='same'?t('goBrk'):f==='late'?t('goLate'):f==='keep'?fmt('goKeep',{n:Math.min(99,(+v.combo||0)+1)}):'';
  // first-play 19:53Z: a tight moment says its last arrival time on Go (only when under 30 min of slack, so the label stays short)
  const wr=free?0:(walkRaw(v,a.c||a)||wm||0),cl=a.c&&a.c.to!=null&&a.c.to-(v.t+wr)<30?fmt('goCloses',{c:hm(a.c.to)}):'';
  // rule J3 (director 22:41Z): the first timed request says its deadline where it bites (「阿朵只等到 6:20」)
  const il=invLast(v,wr),ivl=il&&il.iv.x===(a.c?a.c.x:a.x)&&il.iv.y===(a.c?a.c.y:a.y)?fmt('goInv',{p:il.p,c:hm(il.last)}):'';
  // supervisor 22:52Z: the time is the real last arrival (she needs her 20 min before she goes), and it never hides a moment's own closing time
  return (free?fmt('goFree',{p:a.p}):fmt('goWalk',{p:a.p,e:endAt(v,wr)}))+(ivl&&!cl?ivl:cl)+x}
function pickLabel(c){const ch={up:fmt('pcUp',{n:c.combo}),reset:t('pcReset'),start:t('pcStart'),keep:t('pcKeep'),none:t('pcNone')}[c.chain]||'';
  const nm=c.person?(tr((personById(c.person)||{}).name)||'').split(/,| the | at |，/)[0]:'';
  const a=c.k==='slow'?fmt('pkSlow',{m:c.min,p:c.pts}):c.k==='snap'?fmt('pkSnap',{m:c.min,p:c.pts}):fmt('pkShare',{m:c.min,p:c.pts,n:nm});
  return a+' · '+wedge(+c.min||0)+' → '+endAt(vw(),+c.min||0)+' · '+ch+(c.k!=='snap'?' · '+t('pcArc'):'')}
// the hold's fill bar on the button itself, with the gold window drawn on it (director 17:43Z: 10 px or more)
let arcShown=false,arcAt=0,tapFlash=null;const PICK_TAP_MS=250;
function box_k(){document.querySelectorAll('.nz-pick').forEach(b=>{b._k=''})}
function pbar(b,f,pk){let e=b.querySelector('.nz-pbar');if(f==null){if(e)e.hidden=true;return}if(!e){e=document.createElement('span');e.className='nz-pbar';e.innerHTML='<i class="f"></i><i class="w"></i>';b.appendChild(e)}e.hidden=false;
  e.querySelector('.f').style.width=(Math.min(1,f)*100).toFixed(1)+'%';const w=e.querySelector('.w');if(pk){w.hidden=false;w.style.left=(pk.p0*100).toFixed(1)+'%';w.style.width=((pk.p1-pk.p0)*100).toFixed(1)+'%'}else w.hidden=true}
function renderPicks(){const box=document.getElementById('nzPicks'),ctl=document.querySelector('.nz-controls');if(!box)return;const v=vw(),ch=arr(v.raw&&v.raw.choices);
  // the ways come up only where the button would savour (never over Go home at dusk), or while one is held
  const on=!!(v.raw&&v.raw.choice&&ch.length&&!modal&&!d1Auto()&&((!S.savour&&actM&&actM.m==='savour')||(actHeld&&actHeld.pick!=null)));
  box.hidden=!on;if(ctl){ctl.classList.toggle('picking',on);const hpx=on?box.offsetHeight:0;if(ctl._pkh!==hpx){ctl._pkh=hpx;ctl.style.minHeight=on&&hpx?(hpx+6)+'px':''}}if(!on)return;
  const held=actHeld&&actHeld.pick!=null?actHeld.pick:-1,sv=S.savour;
  box.querySelectorAll('.nz-pick').forEach((b,i)=>{const c=ch[i];b.hidden=!c;if(!c)return;let L;
    if(i===held&&sv){const f=(+sv.got||0)/(+sv.need||1),pk=peakOf(sv);if(sv.kind==='snap'){L=f>=1-1e-6?t('pkFull'):t('pkReady');arcShown=false}else{const inArc=f>=pk.p0&&f<=pk.p1;if(inArc)arcAt=performance.now();arcShown=inArc||performance.now()-arcAt<200;if(!inArc&&f>pk.p1&&!arcShown)arcAt=0;L=arcShown?t('actLetGo'):f<pk.p0?t('pkReady'):t('pkPast')}
      pbar(b,f,sv.kind==='snap'?null:pk)}else{L=tapFlash&&tapFlash.i===i&&performance.now()<tapFlash.until?tapFlash.txt:pickLabel(c);pbar(b,null)}
    b.classList.toggle('dim',held>=0&&i!==held);L=lean(L);const k=L+lang();if(b._k!==k){b._k=k;const l=b.querySelector('.l');if(l)l.textContent=EMOJI?L:deEmoji(L)}})}
let relFlash=null;
// round 2 (item 5): while no points show (tmOff) the 「品好了」 flash names the moment; day 1 also counts toward the lantern goal
function savFlash(evs){const se=arr(evs).find(e=>e&&e.kind==='savoured'),mm=se&&MOM[se.id];if(!tmOff()||!mm||!S)return null;const nm=tr(mm.name);if(!nm)return null;
  if(P&&P.dayIndex===0){const n=ST.outSavours?ST.outSavours(S):arr(S.caught).length,g=ST.LANTERN_MIN_SAVOURS||2;if(n<=g)return fmt('relNamedN',{m:nm,n,g})}return fmt('relNamed',{m:nm})}
function flashAct(txt,ms){const n0=performance.now();const u0=n0+(ms||1000);relFlash={txt,lock:u0,until:u0};if(ms>1000)setTimeout(()=>{if(S&&view==='game')toast(txt,'catch')},ms); /* pace A3: a named line gets its reading time as a toast */const b=document.getElementById('nzAct');if(b)b._k='';renderAct()}
function evPts(evs){let n=0;for(const e of evs)if(e&&(e.kind==='savoured'||e.kind==='best'))n+=+e.points||0;return n}
function peakRelease(h){const v=vw(),sv=v.savour;if(S)S.holdOpen=false;if(!S||!sv||!sv.id||!h||h.a.m!=='savour')return false;const pk=peakOf(sv),f=(+sv.got||0)/(+sv.need||40);
  // tt-7 (director): one honest rule. A release always ends the hold and says how it went: in the arc 最佳！, before it 早了一点, after it (or at full) 晚了一点
  {let evs=[],k='';if(f>=pk.p0&&f<=pk.p1){try{evs=arr(ST.savourBest(S,P))}catch(_){evs=[]}k='relBest'}else if(f>pk.p1){try{evs=arr(ST.savourFinish(S,P))}catch(_){evs=[]}k='relLate'}else{try{evs=arr(ST.savourEarly(S,P))}catch(_){evs=[]}k='relEarly'}
   if(f>=pk.p0&&!U.hints.peakTaught){U.hints.peakTaught=1;persist()}peakTeach=false;peakFreezeUntil=0;{const nf=savFlash(evs);flashAct(nf||(k==='relBest'?t('relBest'):fmt(k,{n:evPts(evs)})),nf?1600:0)}for(const e of evs)onEvent(e);renderCues();updateHUD();persist();return true}
  //  (the tt-5/tt-6 rules below are kept for reference only and never reached)

  if(f>=pk.p0&&f<=pk.p1){let evs=[];try{evs=arr(ST.savourBest(S,P))}catch(_){evs=[]}if(peakTeach||!U.hints.peakTaught){U.hints.peakTaught=1;persist()}peakTeach=false;peakFreezeUntil=0;for(const e of evs)onEvent(e);renderCues();updateHUD();persist();return true}
  // stranger 678c5dd7 (zh 5, en 6): a release on an almost full bar finishes it (no second hold)
  if(f>=0.9&&ST.savourFinish){let evs=[];try{evs=arr(ST.savourFinish(S,P))}catch(_){evs=[]}for(const e of evs)onEvent(e);renderCues();updateHUD();persist();return true}
  if(f<pk.p0&&U.hints.peakTaught)slipAt={id:sv.id,at:performance.now()};return false}
// a release is plain leaving when a walk, Go home, the phone or a card follows within 0.7 s: then no ring is lost
function slipBeat(){if(!slipAt||!S)return;if(performance.now()-slipAt.at<700)return;const s=slipAt;slipAt=null;const sv=S.savour;
  if(!sv||sv.id!==s.id||arr(S.path).length||S.step||S.dir||modal||actHeld||S.ended)return;const lost=ST.savourSlip?ST.savourSlip(S,0.3):0;if(lost>0)toast(t('tSlip'),'hint')}
function loop(now){
  raf=0;
  const dt=lastFrame?Math.min(250,Math.max(0,now-lastFrame)):16;lastFrame=now;
  if(view==='game'&&S&&!modal&&!document.hidden&&!S.ended){
    let evs=[];if(!tutFrozen()&&!(performance.now()<peakFreezeUntil))try{evs=arr(ST.tick(S,P,dt))}catch(e){console.error(e)}slipBeat();
    for(const e of evs)onEvent(e);
    if(view==='game'&&el.walker&&document.body.contains(el.walker)){
      frameView(dt);if(relFlash&&!relFlash.open&&performance.now()>=relFlash.lock){relFlash.open=1;const b1=document.getElementById('nzAct');if(b1)b1._k=''}if(relFlash&&performance.now()>=relFlash.until){relFlash=null;const b=document.getElementById('nzAct');if(b)b._k=''}{const hn=document.getElementById('nzHint');if(hn)hn.classList.toggle('nz-under',phoneUI()&&!!(toastRoot&&toastRoot.querySelector('.lw-toast:not(.out)')))}actHoldBeat();updateHUD();duskBeat(now);phoneBeat();eveBeat();idleNudge(now);if(toastLive)placeToasts();leanSlot();{const b=document.body;if(b&&b.classList.contains('nz-tmoff')!==tmOff())b.classList.toggle('nz-tmoff',tmOff())}if(S.inviteHeldEv){if(!ihT)ihT=now;else if(now-ihT>20000){const e2=S.inviteHeldEv;S.inviteHeldEv=null;onEvent(e2)}}
      cueTimer+=dt;if(cueTimer>=250||evs.length){cueTimer=0;renderCues()}else renderCueLine();
      if(hintNow===3&&now-hintSince>14000)doneHint(3);
    }
    if(now-lastSave>5000)persist();
  }else lastFrame=0;
  schedule();
}
function schedule(){if(!raf)raf=requestAnimationFrame(t2=>{if(!lastFrame)lastFrame=t2;loop(t2)})}
// each grant toasts once a day: the invite-done list repeats grants already toasted, and a reveal says
// "A hidden way opens" once, with one fixed arrow to the new way (the map marks it with "new way" for a while)
const grantSeen=new Set();
function grantToast(g,tiles){
  const s=grantText(g);if(!s)return;
  const ts=arr(tiles||(g&&g.tiles)).filter(p=>p&&isFinite(p.x)&&isFinite(p.y));
  const day=S?(S.dayIndex!=null?S.dayIndex:(S.ctx||{}).dayIndex):'';
  const k=day+'|'+(g&&g.reveal!=null?'reveal|'+(ts.length?ts[0].x+','+ts[0].y:String(g.reveal)):s);
  if(grantSeen.has(k))return;grantSeen.add(k);
  if(g&&g.reveal!=null&&ts.length&&S&&S.pos){const p=ts[0],d=Math.abs(p.x-S.pos.x)+Math.abs(p.y-S.pos.y),a=ARROW[dir8(S.pos,p)]||'';
    toast(s+(d?' · '+a+' '+(d===1?t('tile1'):fmt('tiles',{n:d})):''),'grant',true);return}
  toast(s,'grant');
}
// which way round a wall: the shown cue's first step when it is not the blocked way, else the first open side step
function bumpLine(e){
  const pos=S&&S.pos;if(!pos||!isFinite(e.x))return tr(e.reason)||t('noWay');
  const tl=tileAt(e.x,e.y);if(tl&&!openZoneSet().has(tl.zone))return tr(e.reason)||t('noWay'); // a closed district says when it opens
  const bx=e.x-pos.x,by=e.y-pos.y,open=(x,y)=>{try{return ST.stepMinutes(S,P,x,y)<Infinity}catch(_){return false}};
  let a='';const c=topCue();
  if(c&&c.stepDir&&c.reachable!==false){const d=DV8[c.stepDir];if(d&&!(d[0]===bx&&d[1]===by)&&(d[0]===0||d[1]===0)&&open(pos.x+d[0],pos.y+d[1]))a=ARROW[c.stepDir]}
  if(!a)for(const [dx,dy,k] of (bx?[[0,-1,'N'],[0,1,'S'],[-bx,0,bx>0?'W':'E']]:[[-1,0,'W'],[1,0,'E'],[0,-by,by>0?'N':'S']]))if(open(pos.x+dx,pos.y+dy)){a=ARROW[k];break}
  const w=tl?t('ter_'+tl.t):'';
  return !tl?(a?fmt('bumpEdge',{a}):t('noWay')):a?fmt('bumpRound',{w,a}):fmt('bumpNo',{w});
}
const DV8={N:[0,-1],S:[0,1],E:[1,0],W:[-1,0]};
function bump(e){const f=el.walker;if(!f||!S||!S.pos)return;const dx=Math.sign(e.x-S.pos.x),dy=Math.sign(e.y-S.pos.y);
  f.style.setProperty('--bx',(dx*6)+'px');f.style.setProperty('--by',(dy*6)+'px');f.classList.remove('bump');void f.offsetWidth;f.classList.add('bump');
  clearTimeout(bump.t);bump.t=setTimeout(()=>f.classList.remove('bump'),260);try{G.MorrowwishAudio&&G.MorrowwishAudio.note&&G.MorrowwishAudio.note(146.83)}catch(_){}}
function onEvent(e){
  if(!e||!e.kind)return;
  switch(e.kind){
    case 'step':walkSteps++;lastCaught=null;renderTiles();if(hintNow===1&&walkSteps>=2)doneHint(1);
      if(!U.hints[2]&&U.hints[1]!==undefined&&hintNow===0){const c=cueList.find(c2=>c2.x===e.x&&c2.y===e.y);if(c)showHint(2)}
      break;
    case 'blocked':{// scorer F r3: every bump answers at once (the walker bumps; a short line says which way round), no game minutes spent
      bump(e);const n=performance.now(),r=bumpLine(e);if(r!==lastBlocked||n-blockedAt>1200){blockedAt=n;lastBlocked=r;toast(r,'warn',false,true)}break}
    case 'cueNew':{const c=cuesNow().find(x=>x.id===e.id);if(c&&c.strength>=0.2&&!(c.x===S.pos.x&&c.y===S.pos.y)){const r=SENSE_NOTE[c.sense]||523.25;tone([r,r*1.5])}break}
    case 'focus':{const r=SENSE_NOTE[e.sense||senseOf(e.id)]||523.25;tone([r*0.75,r],160);break}
    case 'savourStart':{const r=SENSE_NOTE[senseOf(e.id)]||523.25;tone([r,r*1.25],120,true);ringQ=0}if(!U.hints[2])showHint(2);break;
    case 'goalHit':try{tone([659.25,783.99,987.77,1318.5],110,true)}catch(_){}updateHUD();break;
    case 'best':toast(fmt('tBest',{p:e.points||20,n:Math.max(1,Math.round(+e.saved||0))}),'catch',false,true);try{tone([783.99,1046.5,1318.5],90,true)}catch(_){}break;
    case 'savourLost':toast(fmt('tLost',{m:MOM[e.id]&&P.moments[e.id]!=null?mName(e.id):t('aMoment')}),'hint');break;
    case 'savoured':{lastCaught={id:e.id,at:performance.now(),t:S.t};if(jOn()&&JSET.includes(e.sense)){S.jSet=arr(S.jSet);if(e.how==='snap'){if(!S.jSet.includes(e.sense)&&!U.hints.jSnap){U.hints.jSnap=1;persist();toast(t('jSnap'),'hint',false,true)}}else if(!S.jSet.includes(e.sense)){S.jSet=S.jSet.concat([e.sense]);persist();if(S.jSet.length===JSET.length)toast(t('jDone'),'catch',false,true)}}tutSavoured();if(S.inviteHeldEv&&P&&P.dayIndex===0){const e2=S.inviteHeldEv;S.inviteHeldEv=null;setTimeout(()=>{if(S&&view==='game')onEvent(e2)},1500)}
      if(!U.hints.comboIntro&&!e.comboBreak&&!comboT)comboT=setTimeout(()=>{comboT=0;if(modal||pendingModal||U.hints.comboIntro)return;U.hints.comboIntro=1;persist();toast(t('tComboIntro'),'hint')},2400);sfx('combo');if(gazeKey||gazeBtn){gazeLock=true;applyGaze()}
      if(e.comboBreak&&(S&&S._lastCombo||0)>=2){const k=e.comboBreak==='sense'?'tBreakSense':'tBreakGap';setTimeout(()=>toast(fmt(k,{s:sw(e.sense)}),'hint',true),1800)}
      if(S)S._lastCombo=e.combo;if(e.combo===2&&!chOff()&&!U.hints.chainCard){U.hints.chainCard=1;persist();pendingModal={type:'chain',s:S}}
      toast([fmt('tSavoured',{m:mName(e.id),p:e.points!=null?e.points:''}),e.combo>1?fmt('tCombo',{n:e.combo}):'',e.daySense?t('tDayX2'):'',e.first?t('tNew'):''].filter(q=>q&&q.trim()).join(' · '),'catch');
      if(hintNow===2)doneHint(2);if(hintNow===3&&arr(S&&S.caught).length>=2)doneHint(3);break} /* tt-10 fix round (H2): the go-home tip waits for sunset */
    case 'grant':{grantToast(e.grant,e.tiles);
      // appeal (hook): the opened way shows on the map at once, marked for a few seconds
      const ts=arr(e.tiles).filter(p=>p&&isFinite(p.x)&&isFinite(p.y));if(ts.length){newWays=ts.map(p=>({x:p.x,y:p.y}));newWaysUntil=performance.now()+9000;tone([523.25,659.25,783.99,1046.5],110,true)}
      renderTiles();renderCues();break}
    // appeal (story): a quest piece and a finished quest say so at once
    case 'questStep':{if(!liveQuest(vw())){tone([659.25,783.99],140,true);break}const ql=storyCall('questLine',(vw().raw||{}).quest);toast('✓ '+(ql?tr(ql):fmt('tQuestStep',{u:qUnit(e.id),n:e.got&&e.got.length||e.got||0,m:e.need&&e.need.length||e.need||3})),'grant');tone([659.25,783.99],140,true);break}
    case 'quest':if(e.state==='done'){toast(fmt('tQuestDone',{u:qUnit(e.id,1),p:SHORT[e.person]?tr(SHORT[e.person]):'',b:e.bonus||0}),'catch');tone([523.25,659.25,783.99,1046.5,1318.5],120,true);sfx('success')}break;
    case 'meet':toast(fmt('tMeet',{p:personName(e.person)})+(e.text?' · '+tr(e.text):''),'meet');break;
    case 'favour':grantToast({favour:e.favour});break;
    case 'invite':if(e.invite&&!S.inviteSeen){S.inviteSeen=true;
      // game-craft F4: on day 1 no second card before the first move; the invitation is a line in play (the HUD chip opens the card)
      if(P&&P.dayIndex===0&&!arr(S.caught).length&&!(ihT&&performance.now()-ihT>20000)){S.inviteSeen=false;S.inviteHeldEv=e;if(!ihT)ihT=performance.now();break}
      if(P&&P.dayIndex===0){const inv=e.invite,pe=personById(inv.person)||{};toast(fmt('tInviteDay1',{p:(pe.icon||'💬')+' '+tr(pe.name),x:stripName(tr(inv.text),tr(pe.name))}),'meet',true);S.inviteCardDue=true;if(!U.hints[1])showHint(1)}
      else openModal({type:'invite',first:true})}break; /* pace (review 5): the day's first tick, inside the post-card gap: the tile coach cannot be up */
    case 'inviteDone':{const inv=e.invite||S.invite;
      if(inv&&inv.person==='baker'&&P&&!P.bake&&personById('baker')){arr(e.grants).forEach(g=>grantToast(g));renderTiles();pendingModal={type:'bake',s:S};break}toast(fmt('tInviteDone',{p:personName(inv&&inv.person)}),'meet');arr(e.grants).forEach(g=>grantToast(g));renderTiles();const h=document.querySelector('.nz-hud');if(h)updateHUD();break}
    case 'sunset':toast(t('tSunset'),'sunset');tone([784,659.25,523.25],240,true);if(!U.hints[3])showHint(3);break;
    case 'lanternsOut':toast(t(dayN()<3?'tOut3':'tOut'),'warn');break;
    case 'home':toast(e.lantern?t('tHomeLantern'):e.short?(()=>{const n=ST.outSavours?ST.outSavours(S):S.caught.length;return fmt('tHomeShort',{n,k:n===1?'1 moment':n+' moments',need:e.need||2})})():t('tHome'),e.lantern?'catch':'',false,false,e.lantern?null:()=>{const h=map&&map.home;return !!(S&&h&&S.pos&&S.pos.x===h.x&&S.pos.y===h.y)});if(e.lantern)sfx('success');if(hintNow===3)doneHint(3);break;
    case 'walkedHome':toast(t('tWalkedHome'),'sunset',true);break;
    case 'dayEnd':finishDay();break;
  }
}

/* ---------- day end ---------- */
function doEnd(force){if(!S||!canEnd())return;
  const sunset=(S.ctx&&S.ctx.sunset)||1170;
  const lm=ST.LANTERN_MIN||90,tt=vw().t;
  if(!force&&tt<sunset){openModal({type:'endConfirm'});return}
  // after sunset, away from home, lanterns still lit: ending here forfeits the lantern bonus, so ask too
  if(!force&&!isHome()&&!S.lanternHome&&tt<sunset+lm){openModal({type:'endConfirm',away:true});return}
  modal=null;finishDay()}
function finishDay(){
  if(!S)return;releaseAll();
  const day=S.dayIndex!=null?S.dayIndex:S.ctx.dayIndex;let sum;
  try{sum=ST.endDay(S,P)}catch(e){console.error(e);toast(t('loadError'),'warn');return}
  try{if(G.LongWayStory&&G.LongWayStory.arcMark)G.LongWayStory.arcMark(day,P,sum)}catch(_){} // tt-story-3: tonight's secret and the isle meeting are remembered
  eve=Object.assign({day,inviteP:S.invite&&S.invite.person,inviteSeen:!!S.inviteSeen,jSet:day===0?arr(S.jSet):null,jsetDay:day===0?(S.jset||JDEF):null},sum||{});U.eve=eve;
  store.remove(SKEY);S=null;store.write(PKEY,P);store.write(UKEY,U);
  clearToasts();modal={type:'evening'};modalAt=performance.now();sfx(sum&&sum.lanternHome?'success':'pop');render();
}
function nextDay(){lastInput=0;if(P&&P.phone&&!P.phone.gone){P.phone.gone=true;P.phone.drawer=true;P.phone.day=0} // scorer F r5: the phone ends with day 1
  
  try{S=ST.newDay(P)}catch(e){toast(t('loadError'),'warn');return}
  closedAt=performance.now();ruleBack.length=0;modal=null;eve=null;U.eve=null;view='game';persist();render();
}

/* ---------- journal ---------- */
function renderJournal(){
  const p=P||{moments:{},people:{},gear:[],postcards:[],catches:{}};
  const found=Object.keys(p.moments||{}).filter(id=>MOM[id]).length;
  let h='<div class="lw-bar"><span class="lw-bar-title">'+esc(t('jTitle'))+'</span><span class="lw-bar-btns">'+btn('jBack',t('back'))+'</span></div>'+
    '<div class="lw-stats">'+[[t('jDays'),p.days||0],...(chOff()?[]:[[t('jBest'),p.best||0]]),[t('jFound'),found+'/'+MOMENTS.length],...(chOff()?[]:[[t('jPcs'),arr(p.postcards).length]])].map(([k,v])=>'<div class="lw-stat"><span class="k">'+esc(k)+'</span><span class="v">'+esc(v)+'</span></div>').join('')+'</div>'+
    (G.LongWayFights&&P&&(!isObj(P.quit)||P.quit.done)?'<div class="lw-row nz-quit-j">'+btn('quitMem',t('quitJ'))+'</div>':'')+
    '<div class="lw-tabs" role="tablist">'+['moments','people','gear'].concat(chOff()?[]:['postcards']).map(id=>'<button type="button" role="tab" class="lw-tab" data-act="jTab" data-id="'+id+'" aria-selected="'+(jTab===id)+'">'+esc(t('j'+id[0].toUpperCase()+id.slice(1)))+'</button>').join('')+'</div>';
  h+='<section class="lw-panel">';
  const open=openZoneSet();
  if(jTab==='moments'){
    for(const s of SENSES){
      const list=MOMENTS.filter(m=>m.sense===s);if(!list.length)continue;
      const got=list.filter(m=>p.moments[m.id]!=null);
      h+='<h3 class="lw-h3">'+esc(t('s_'+s))+' <span class="lw-muted">'+got.length+'/'+list.length+'</span></h3><ul class="lw-jlist">';
      const pz=m=>{const pl=placeById(m.place);return pl&&open.has(pl.zone)?1:0};
      const unk=list.filter(m=>p.moments[m.id]==null).sort((a,b)=>pz(b)-pz(a));
      const showAll=jOpen.has(s),hints=new Set((showAll?unk:unk.slice(0,3)).map(m=>m.id));
      for(const m of list){
        if(p.moments[m.id]!=null){const pl=placeById(m.place),n=(p.catches||{})[m.id];
          h+='<li class="got"><span class="nm">'+esc(mName(m.id))+(m.rare?' <span class="lw-chip rare">'+esc(t('jRare'))+'</span>':'')+(n>1?' <span class="lw-muted">'+esc(fmt('jTimes',{n}))+'</span>':'')+'</span><span class="tx">'+esc(tr(m.text))+'</span><span class="lw-muted">'+esc((pl?(pl.icon||'')+' '+tr(pl.name)+' · ':'')+fmt('jFirst',{d:(+p.moments[m.id])+1}))+'</span></li>';}
        else if(hints.has(m.id))h+='<li class="unk"><span class="tx">'+esc((CUE_GLYPH[s]||'❔')+' '+hintOf(m))+(m.rare?' · '+t('jRare'):'')+'</span></li>';
      }
      h+='</ul>';
      if(unk.length>3)h+='<div class="lw-row">'+btn('jMore',showAll?t('jFewer'):fmt('jMoreHints',{n:unk.length-3}),'small',' data-id="'+s+'"')+'</div>';
    }
  }else if(jTab==='people'){
    const told={};arr(storyCall('residentProgress',p)).forEach(r=>{if(r&&r.id)told[r.id]=r});
    h+='<ul class="lw-jlist">';
    for(const pe of PEOPLE){
      const rec=(p.people||{})[pe.id]||{},met=arr(rec.met).length,steps=arr(pe.steps);
      const sched=arr(pe.schedule).slice(0,2).map(sc=>{const pl=placeById(sc.place);return (pl?(pl.icon||'')+' '+tr(pl.name):sc.place)+' '+hm(sc.from)+'–'+hm(sc.to)}).join(' · ');
      h+='<li class="'+(met?'got':'unk')+'"><span class="nm">'+esc((pe.icon||'🙂')+' '+tr(pe.name))+' <span class="lw-muted">'+esc(fmt('jMet',{n:Math.min(met,steps.length||3),m:steps.length||3}))+(told[pe.id]?' · '+esc(fmt('jStory',{n:told[pe.id].told||0,m:told[pe.id].total||3})):'')+'</span></span>'+
        '<span class="tx">'+esc(tr(pe.text))+'</span>'+(met&&sched?'<span class="lw-muted">'+esc(fmt('jUsually',{s:sched}))+'</span>':'')+
        '<ol class="lw-steps">'+steps.map((st,i)=>'<li class="'+(i<met?'done':'')+'">'+(i<met?'✓ '+esc(tr(st.text)):'…')+'</li>').join('')+'</ol></li>';
    }
    h+='</ul>';
  }else if(jTab==='gear'){
    h+='<ul class="lw-jlist">';
    for(const g of GEAR){
      if(arr(p.gear).includes(g.id))h+='<li class="got"><span class="nm">'+esc((g.icon||'•')+' '+tr(g.name))+'</span><span class="tx">'+esc(tr(g.text))+'</span></li>';
      else{const src=MOMENTS.find(m=>m.grants&&m.grants.gear===g.id);
        h+='<li class="unk"><span class="nm">❔ '+esc(t('jNoGear'))+'</span><span class="tx">'+esc(src?fmt('jGearFrom',{h:hintOf(src)}):'…')+'</span></li>';}
    }
    h+='</ul>';
  }else{
    const pcs=arr(p.postcards);
    h+=pcs.length?'<div class="lw-cards">'+pcs.slice().reverse().map(postcardHTML).join('')+'</div>':'<p class="lw-muted">'+esc(t('jNoPostcards'))+'</p>';
  }
  return h+'</section>';
}
function hintOf(m){try{return tr(MO.hint(m))}catch(_){return '…'}}
function postcardHTML(pc){
  const o=pc&&typeof pc==='object'?pc:{id:pc};
  const ms=arr(o.moments||o.savoured).map(idOf).filter(id=>MOM[id]);
  const day=o.day!=null?o.day:o.dayIndex;
  let who=o.person||o.from||(typeof o.id==='string'&&personById(o.id)?o.id:null);
  if(!who&&typeof o.id==='string'){const mm=o.id.match(/^invite-([a-z_]+)-/);if(mm&&personById(mm[1]))who=mm[1]}
  const cap=o.title?tr(o.title):who&&personById(who)?personName(who):day!=null?fmt('jPostcard',{d:(+day)+1,n:ms.length||o.count||5}):tr(o.name)||String(o.id||'');
  return '<figure class="lw-postcard"><img src="'+SCENE+'" alt="" loading="lazy"><figcaption><small>'+esc(t('postcardFrom'))+'</small><strong>'+esc(cap)+'</strong>'+
    (ms.length?'<span>'+esc(ms.map(id=>MOM[id].icon||'★').join(' '))+'</span>':'')+(o.points!=null&&!chOff()?'<span class="lw-muted">★ '+esc(o.points)+' '+esc(t('points'))+'</span>':'')+'</figcaption></figure>';
}

/* ---------- modals ---------- */
const btn=(act,label,cls,extra)=>'<button type="button" class="lw-btn'+(cls?' '+cls:'')+'" data-act="'+act+'"'+(extra||'')+'>'+esc(label)+'</button>';
function dialog(inner,label,cls){return '<div class="lw-modal" role="dialog" aria-modal="true" aria-label="'+esc(label||'')+'"><div class="lw-dialog'+(cls?' '+cls:'')+'">'+inner+'</div></div>'}
function clearToasts(keep){const back=keep&&toastRoot?[...toastRoot.querySelectorAll('.lw-toast:not(.out)')].filter(e=>e._q&&((e._seen||0)<(e._need||0)||e._rule&&actAt<=e._born)).map(e=>Object.assign(e._q,{seen:e._seen||0})):[];
  const wait=keep?toastQ.slice():[];toastQ.length=0;if(!keep)ruleBack.length=0;if(toastRoot)toastRoot.innerHTML='';toastLive=0;if(back.length)toastQ.push(...back);if(wait.length)toastQ.push(...wait)} /* pace A3: a card never drops a waiting toast */
let modalAt=0,lastDownAt=0;
// stranger 678c5dd7 (zh 3, en 2/4): a card acts on the first touch; only a press that began before the card opened is a ghost
['pointerdown','touchstart','mousedown'].forEach(k=>document.addEventListener(k,()=>{lastDownAt=performance.now()},{passive:true,capture:true}));
function openModal(m){releaseAll();clearToasts(true);tileCoachSince=0;modal=m;modalAt=performance.now();renderModal();}
function closeModal(){const was=modal;modal=null;closedAt=performance.now();renderModal();if(ruleBack.length){toastQ.unshift(...ruleBack.splice(0))}pumpToasts();if(was&&was.type==='invite'&&view==='game'&&!U.hints[1]){const h1=()=>{if(view!=='game'||U.hints[1])return;if(modal){setTimeout(h1,800);return}showHint(1)};setTimeout(h1,PACE_GAP)}}
function stripName(txt,name){if(name&&txt.indexOf(name)===0)return txt.slice(name.length).replace(/^\s*[:：]\s*/,'');return txt}
/* story (story.js): a short chapter tag and one to four short lines; text only */
// appeal: story helpers that may or may not be there yet (story.js); every call is guarded
function storyCall(fn,...xs){const Y=G.LongWayStory;if(!Y||typeof Y[fn]!=='function')return null;try{return Y[fn](...xs)}catch(_){return null}}
function storyOf(kind,a,b){const Y=G.LongWayStory;if(!Y)return null;try{const r=kind==='morning'?Y.morning(a):Y.evening(a,b);
  /* story rev 2: the arc's reveal joins the morning after its first line; on an arc evening its reveal and cliffhanger come first (a tap can close the card early), then at most 3 of the day's lines */
  if(r&&Array.isArray(r.lines)&&Y.arcLines){const d=kind==='morning'?((a&&a.dayIndex)||0):(a&&(a.dayIndex!=null?a.dayIndex:a.day))||0,x=kind==='morning'?Y.arcLines(d,a):Y.arcLines(d,b,a);
    if(kind==='morning'&&x.am.length)r.lines.splice(1,0,...x.am);else if(kind!=='morning'&&x.pm.length){const base=r.lines.slice();while(base.length>3)base.splice(1,1);r.lines=x.pm.concat(base)}}
  return r}catch(_){return null}}
function storyHTML(sy){if(!sy||!arr(sy.lines).length)return '';
  return '<div class="nz-story" style="margin:0 0 10px">'+(sy.chapter?'<p class="lw-muted" style="margin:0 0 4px;font-weight:700">'+esc(fmt('storyCh',{n:sy.chapter.n,c:tr(sy.chapter.name)}))+'</p>':'')+
    storySteps(arr(sy.lines).map(l=>tr(l)))+'</div>'}
// tt-10 bar B: story text one sentence at a time; a tap on the card shows the next one (the card's buttons work at any point)
function storySteps(ls){const ss=[];for(const l of ls){const m=String(l||'').match(/.*?(?:[。！？]+[”"’」]?|(?<!\b(?:Mr|Mrs|Ms|Dr))[.!?]+[”"’]?(?=\s+["“‘A-Z]|\s*$))\s*|.+$/g)||[l];for(const q of m){const x=q.trim();if(x)ss.push(x)}}
  if(!ss.length)return '';return '<div class="nz-steps" data-act="storyNext" aria-live="polite">'+ss.map((x,i)=>'<p class="nz-step" style="margin:0 0 4px;line-height:1.4;font-size:16px"'+(i?' hidden':'')+'>'+esc(x)+'</p>').join('')+(ss.length>1?'<button type="button" class="nz-step-more" data-act="storyNext" aria-label="'+esc(t('storyNext'))+'">'+esc(t('storyMore'))+'</button>':'')+'</div>'}
function inviteHTML(){
  const inv=S&&S.invite;if(!inv)return '';
  const am=modal&&modal.first?storyHTML(storyOf('morning',P)):'';
  const pe=personById(inv.person)||{},pl=placeById(inv.place)||{};
  const rw=rewardText(inv.reward);
  const rk='rule'+((S.dayIndex!=null?S.dayIndex:P.dayIndex)||0),rl=modal&&modal.first&&T[rk]?'<p class="nz-inv-rule"><b>'+esc(t(rk))+'</b></p>':'';
  return (am?'<p class="lw-eyebrow">'+esc(fmt('storyMorning',{d:((S.dayIndex!=null?S.dayIndex:P.dayIndex)||0)+1}))+'</p>'+am:'')+rl+'<div class="nz-inv-card"><div class="nz-inv-face" aria-hidden="true">'+esc(pe.icon||'💬')+'</div><div>'+
    '<p class="lw-eyebrow">'+esc(t('inviteTitle'))+'</p><h2>'+esc(tr(pe.name)||'')+'</h2>'+
    '<p class="nz-inv-text">'+esc(stripName(tr(inv.text),tr(pe.name)))+'</p>'+
    '<p class="nz-inv-when"><b>'+esc(fmt('inviteWhen',{p:(pl.icon||'')+' '+tr(pl.name),w:t('pod'+partOfDay(inv.from))}))+'</b>'+(rw?' · '+esc(rw):'')+'</p>'+
    '<p class="lw-muted">'+esc(S.inviteDone?t('inviteDoneChip')+' ✓':t('inviteNote'))+'</p></div></div>'+
    '<div class="lw-row end">'+btn('inviteNo',t('inviteNo'))+btn('inviteYes',t('inviteYes'),'primary')+'</div>';
}
const eveDay=m=>m&&m.dayIndex!=null?+m.dayIndex:+(m&&m.day)||0;
let h0x='';
function eveningHTML(){h0x='';
  const m=eve||{};const firsts=new Set(arr(m.firsts).map(idOf));const sav=arr(m.savoured).map(idOf);
  let h='<p class="lw-eyebrow">'+esc(fmt('eveTitle',{d:(+m.day||0)+1}))+'</p>'+storyHTML(storyOf('evening',Object.assign({dayIndex:+m.day||0},m),P))+
    /* director 08:2xZ (A reading a): before Day 6 no shown number may hang on an untaught rule (chain, ×2, timing): no score */
    ((+m.day||0)<5?'':'<div class="lw-score"><strong>★ '+esc(m.points!=null?Math.round(m.points):0)+'</strong> '+esc(t('points'))+'</div>');
  /* tt-10 fix round (bar B, screen 069): the card shows one goal line for tomorrow; everything else folds under one line */
  const h0=h;h='';{const gl=storyCall('goal',m,P),ql=m.quest?storyCall('questLine',m.quest):null;
    const g1=ql&&(ql.en||ql.zh)?ql:gl&&(gl.en||gl.zh)?gl:null;if(g1)h0x=lean(tr(g1));
    if(ql&&(ql.en||ql.zh)&&g1!==ql)h+='<p class="nz-goal"><b>'+esc(tr(ql))+'</b></p>';if(gl&&(gl.en||gl.zh)&&g1!==gl)h+='<p class="nz-goal lw-muted">'+esc(tr(gl))+'</p>'}
  /* scorer A 08:23Z (H1): no card grades on senses; the sense set is never shown */
  h+='<ul class="nz-eve-facts"><li>'+esc(m.lanternHome?t('eveHomeL'):m.homeShort?fmt('eveHomeShort',{n:m.needSavours||2}):t('eveHomeNo'))+'</li>'+(m.late?'<li>'+esc(t('eveLate'))+'</li>':'')+
    (m.goal?'<li class="nz-eve-carry"><b>'+esc(t('eveCarry'))+'</b></li>':'')+(m.goal?'<li class="nz-eve-goal"><b>'+esc(m.goal.hit?fmt('eveGoalHit',{g:m.goal.n,p:(ST.GOAL_PTS||50)}):m.goal.n-(+m.goal.best||0)===1?fmt('eveGoalNear',{b:+m.goal.best||0}):fmt('eveGoalMiss',{b:+m.goal.best||0,g:m.goal.n}))+'</b></li>':'')+
    '<li>'+esc(fmt('eveCombo',{n:m.bestCombo||0}))+'</li><li>'+esc(m.invite&&m.invite.done?(m.inviteSeen===false?t('eveInviteBy'):t('eveInviteOk')):t('eveInviteNo'))+'</li>'+(P&&P.phone&&eveDay(m)===0&&(P.phone.day===eveDay(m)||!P.phone.gone)?'<li>'+esc(P.phone.gone?t('evePhoneOk'):t('evePhoneNo'))+'</li>':'')+
    (P&&P.bake&&P.bake.day===eveDay(m)?'<li>'+esc(t(P.bake.c==='knead'?'eveKnead':'eveTake'))+'</li>':'')+'</ul>';
  const gr=arr(m.invite&&m.invite.grants).map(grantText).filter(Boolean);if(gr.length)h+='<p>'+esc(gr.join(' · '))+'</p>';
  const sn=m.senses||{};const chips=SENSES.filter(s=>+sn[s]>0).map(s=>'<span class="lw-chip sense">'+esc(t('s_'+s)+' '+sn[s])+'</span>').join('');
  h+='<h3 class="lw-h3">'+esc(t('eveSavoured'))+'</h3>'+(chips?'<div class="lw-chips">'+chips+'</div>':'');
  h+=sav.length?'<ul class="lw-list catches">'+sav.map(id=>'<li>'+esc(mName(id))+(firsts.has(id)?' <span class="lw-chip new">'+esc(t('tNew'))+'</span>':'')+'</li>').join('')+'</ul>':'<p class="lw-muted">'+esc(t('eveNone'))+'</p>';
  // GAMEPLAY-PLAN (a)(f), director C4/E2: every evening names tomorrow's three moments with their times (morning,
  // midday, later; new ones stay a "?" until you savour them) - the reason to play one more day
  // GAMEPLAY-PLAN (a): the evening counts down to the next festival/wish and the next district (a cliffhanger you can see)
  {const tom=P.dayIndex||0,inN=n=>n<=0?t('inDay1'):fmt('inDays',{n:n+1}),cd=[];let qs=[];try{qs=arr(G.LongWayStory&&G.LongWayStory.quests&&G.LongWayStory.quests())}catch(_){}
    const q=qs.filter(x=>x.due>=tom&&x.from<=tom+1).sort((a,b)=>a.due-b.due)[0];
    if(q){let nm='';try{const ql=storyCall('questTitle',q);nm=ql?tr(ql):''}catch(_){}if(!nm)nm=personName(q.person);cd.push(fmt('eveFest',{q:nm,d:q.due+1,n:inN(q.due-tom)}))}
    const open=new Set(arr(ST.openZones(P)));const zn=Object.keys(ZONE_DAY).filter(z=>!open.has(z)&&ZONE_DAY[z]-1>=tom).sort((a,b)=>ZONE_DAY[a]-ZONE_DAY[b])[0];
    if(zn){const z=zoneById(zn);cd.push(fmt('eveZone',{z:z?tr(z.name):zn,d:ZONE_DAY[zn],n:inN(ZONE_DAY[zn]-1-tom)}))}
    if(cd.length)h+='<ul class="lw-list nz-countdown">'+cd.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul>'}
  {const tl=tomorrowList();if(tl.length)h+='<h3 class="lw-h3">'+esc(t('eveTom3'))+'</h3><ul class="lw-list nz-tom">'+tl.map(x=>'<li><b>'+esc(hm(x.from))+'</b> · '+esc(placeName(x.m.place))+' · '+esc(P.moments&&P.moments[x.m.id]!=null?mName(x.m.id):(CUE_GLYPH[x.m.sense]?CUE_GLYPH[x.m.sense]+' ':'')+t('s_'+x.m.sense)+' · '+t('tagNew'))+'</li>').join('')+'</ul>'}
  {let ts=null;try{ts=ST.daySenseFor&&ST.daySenseFor({seed:P.seed,dayIndex:P.dayIndex})}catch(_){}const Mo=G.LongWayMoments,all=Mo&&arr(Mo.MOMENTS).length;
    h+='<p class="nz-eve-pull">'+(ts?esc(fmt('eveTomSense',{s:(CUE_GLYPH[ts]?CUE_GLYPH[ts]+' ':'')+t('s_'+ts)}))+'<br>':'')+(all?esc(fmt('eveFound',{n:Object.keys(P.moments||{}).length,m:all})):'')+'</p>'}
  const tm=arr(m.tomorrow).length;
  h+='<h3 class="lw-h3">'+esc(fmt('eveTomorrow',{n:tm}))+'</h3>'+(tm?'<p class="lw-muted">'+esc(t('eveTomorrowSub'))+'</p>':'');
  if(m.postcard&&(+m.day||0)>=5)h+='<h3 class="lw-h3">'+esc(t('evePostcard'))+'</h3>'+postcardHTML(m.postcard);
  // round 2 (item 7): the day-1 evening says the start card's goal (two moments, home under the lanterns) was met
  h=h0+(eveDay(m)===0&&m.lanternHome?'<p class="nz-goal nz-eve-done"><b>'+esc(t('eveGoalD1'))+'</b></p>':'')+(h0x?'<p class="nz-goal nz-eve-one"><b>'+esc(h0x)+'</b></p>':'')+'<details class="nz-eve-more"><summary>'+esc(t('eveMore'))+'</summary>'+h+'</details>';h0x='';
  return h+'<div class="lw-row end">'+btn('journal',t('journalBtn'))+btn('next',fmt('nextDay',{d:(+m.day||0)+2}),'primary')+'</div>';
}
function tomorrowList(){try{const Mo=G.LongWayMoments;if(!Mo||!P)return [];const ctx=Mo.dayContext(P.seed,P.dayIndex);const zs=new Set(arr(ST.openZones(P)));
  const pv={gear:arr(P.gear),moments:P.moments||{},people:P.people||{},unlocked:arr(P.unlocked),zones:[...zs],dayIndex:P.dayIndex};
  const l=arr(Mo.forDay(ctx,pv,[])).map(x=>({m:x.moment,from:x.windows[0][0]})).filter(x=>{const pl=placeById(x.m.place),tl=pl&&tileAt(pl.x,pl.y);return tl&&zs.has(tl.zone)&&!x.m.homeOk})
    .sort((a,b)=>(P.moments[a.m.id]!=null)-(P.moments[b.m.id]!=null)||a.from-b.from);
  const out=[],used=new Set();for(const [a,b] of [[300,600],[600,900],[900,1300]]){const x=l.find(y=>y.from>=a&&y.from<b&&!used.has(y.m.place));if(x){used.add(x.m.place);out.push(x)}}
  return out.sort((a,b)=>a.from-b.from)}catch(_){return []}}
function menuHTML(){
  return '<div class="lw-row between"><h2>'+esc(t('title'))+'</h2>'+btn('closeModal',t('close'))+'</div><div class="lw-col">'+
    (driftOk(S?vw():null)?btn('driftAsk',fmt(driftBrk(S?vw():null)?'actDriftBrk':'driftBtn',{h:driftH()}),'block primary'):'')+btn('journal',t('journalBtn'),'block')+btn('howto',t('howTo'),'block')+
    '<a class="lw-btn block" href="/tiny-town/classic/">'+esc(t('classic'))+'</a><a class="lw-btn block" href="/tiny-town/sunday/">'+esc(t('sunday'))+'</a>'+
    btn('restart',t('restart'),'block warn')+'<div class="nz-menu-tools" id="nzMenuTools"></div><a class="lw-btn block" href="/">'+esc(t('studioHome'))+'</a></div>';
}
function howHTML(){
  return '<h2>'+esc(t('howTo'))+'</h2><ol class="nz-how"><li>'+esc(hintText(1))+'</li><li>'+esc(t('hint2'))+'</li><li>'+esc(hintText(3))+'</li></ol><p class="lw-muted">'+esc(t(choiceOn()?(d1Auto()?'keysC1':'keysC'):'keys'))+'</p><div class="lw-row end">'+btn('closeModal',t('close'),'primary')+'</div>';
}
// GAMEPLAY-PLAN (e), director A5: during play on a phone the site bar and the studio toolbar are folded away; the toolbar
// (sound, music, language, full screen, share) shows inside the ☰ menu and goes back to the header when the menu closes
function toolsHome(){const tl=document.querySelector('.lw-top-actions'),hd=document.querySelector('.lw-header');if(tl&&hd&&tl.parentNode!==hd)hd.appendChild(tl)}
function toolsToMenu(){const tl=document.querySelector('.lw-top-actions'),slot=document.getElementById('nzMenuTools');if(tl&&slot)slot.appendChild(tl)}
function renderModal(){if(!modal&&renderModal.was)closedAt=performance.now();renderModal.was=!!modal; /* pace A5: every way a card closes */
  toolsHome();let h='';
  if(modal){
    if(modal.type==='menu')h=dialog(menuHTML(),t('menuLabel'));
    else if(modal.type==='howto')h=dialog(howHTML(),t('howTo'));
    else if(modal.type==='restart')h=dialog('<h2>'+esc(t('restartQ'))+'</h2><p>'+esc(t('restartText'))+'</p><div class="lw-row end">'+btn('closeModal',t('cancel'))+btn('wipe',t('restartYes'),'warn')+'</div>',t('restartQ'));
    else if(modal.type==='walkBrk')h=dialog('<p class="lw-eyebrow">'+esc(t('walkBrkEye'))+'</p><h2>'+esc(modal.h)+'</h2><p>'+esc(modal.b)+'</p><div class="lw-row end">'+btn('closeModal',t('walkBrkNo'))+btn('walkBrkGo',t('walkBrkGo'),'primary')+'</div>',modal.h,'walkbrk');
    else if(modal.type==='chain')h=dialog('<p class="lw-eyebrow">'+esc(t('chainEye'))+'</p><h2>'+esc(t('chainH'))+'</h2><div class="lw-chips nz-chain-senses" aria-label="'+esc(t('chainL1'))+'">'+['sound','sight','taste','people','quiet'].map(k=>'<span class="lw-chip sense">'+esc((CUE_GLYPH[k]||'')+' '+jW(k))+'</span>').join('')+'</div><p class="nz-chain-l">'+esc(t('chainL2'))+'</p><div class="lw-row end">'+btn('closeModal',t('chainOk'),'primary')+'</div>',t('chainH'),'chain');
    else if(modal.type==='endConfirm')h=S?dialog('<h2>'+esc(t(modal.away?'endQAway':'endQ'))+'</h2><p>'+esc(modal.away?fmt('endQAwayText',{t:hm(((S.ctx&&S.ctx.sunset)||1170)+(ST.LANTERN_MIN||90))}):fmt('endQText',{t:hm((S.ctx&&S.ctx.sunset)||1170)}))+'</p><div class="lw-row end">'+btn('closeModal',t('endKeep'))+(modal.away?btn('endHome',t('endHome'),'primary'):isHome()?btn('endRest',t('endRest'),'primary'):'')+btn('endAnyway',t('endAnyway'),'warn')+'</div>',t(modal.away?'endQAway':'endQ'),'endq'):'';
    else if(modal.type==='invite')h=S&&S.invite?dialog(inviteHTML(),t('inviteTitle'),'invite'):'';
    else if(modal.type==='dusk')h=S?dialog(duskHTML(),t('duskQ'),'invite'):'';
    else if(modal.type==='stake')h=S&&G.LongWayStory?dialog(storyHTML({chapter:storyCall('chapter',0),lines:G.LongWayStory.arcLines(0,P).am})+'<div class="lw-row end">'+btn(quitDue()?'quitGo':'closeModal',t(quitDue()?'stakeQuit':'stakeGo'),'primary')+'</div>',t('title'),'invite'):'';
    else if(modal.type==='quit'){h='';if(G.LongWayFights&&P){if(!G.LongWayFights.active())setTimeout(runQuit,0)}else modal=null} /* fights.js draws its own layer */
    else if(modal.type==='bake')h=S?dialog(bakeHTML(),t('bakeEye'),'invite'):'';
    else if(modal.type==='evening')h=dialog(eveningHTML(),fmt('eveTitle',{d:((eve&&eve.day)||0)+1}),'evening');
    if(!h&&modal&&modal.type!=='quit')modal=null;
  }
  modalRoot.innerHTML=EMOJI?h:deEmoji(h);leanCard();if(modal&&modal.type==='menu')toolsToMenu();
  document.body.classList.toggle('lw-modal-open',!!h);
  if(h){const f=modalRoot.querySelector('.lw-dialog .lw-btn.primary')||modalRoot.querySelector('button');if(f)try{f.focus({preventScroll:true})}catch(_){}}
}

/* ---------- screens ---------- */
function renderTitle(){
  return '<section class="lw-panel lw-hero nz-hero"><img class="lw-backdrop" src="'+SCENE+'" alt="" aria-hidden="true"><div class="lw-hero-in">'+
    (P&&G.LongWayStory?'<p class="lw-eyebrow">'+esc(tr(G.LongWayStory.title(P)))+'</p>':'')+
    '<h2>'+esc(t('heroTitle'))+'</h2><p>'+esc((()=>{/* story rev 2: a returning player sees tomorrow\'s open question (the last evening\'s cliffhanger) */const q=P&&G.LongWayStory&&G.LongWayStory.tease?G.LongWayStory.tease(P):null;return q?tr(q):t(P?'heroBack':'heroOne')})())+'</p>'+
    (quitOld()?'<p class="nz-quit-new">'+esc(t('quitNew'))+'</p>':'')+
    (P?'':'<p class="nz-hero-goal"><b>'+(lang()==='zh'?esc(t('heroGoal')).split('，').map((q,i,a)=>'<span class="nz-nw">'+q+(i<a.length-1?'，':'')+'</span>').join(''):esc(t('heroGoal')))+'</b></p>')+
    '<div class="lw-actions">'+btn('start',P?fmt('cont',{d:P.dayIndex+1}):t('start'),'primary')+(P?btn('journal',t('journalBtn')):'')+'</div></div></section>'+
    /* tt-10 fix round (bar B, screen 001): the start page keeps one line; the how-a-day box and the sense goal are gone */
    '';
}
function setChrome(){
  const set=(id,txt)=>{if(!EMOJI)txt=deEmoji(txt);const e=document.getElementById(id);if(e&&e.textContent!==txt)e.textContent=txt};
  set('lwTitle',t('title'));set('lwSub',t('sub'));set('lwClassicLink',t('classic'));set('lwSundayLink',t('sunday'));
  // first-play fix T2 (round 2): the two old-version links stay hidden until day 1 is finished (P.dayIndex>=1); the menu keeps them
  {const al=document.querySelector('.lw-alt-links'),d=P&&(+P.dayIndex||0)>=1?'':'none';if(al&&al.style.display!==d)al.style.display=d}
  document.title=t('title');
}
let parked=null;
function render(){
  setChrome();
  document.body.classList.toggle('lw-in-game',view==='game');document.body.classList.toggle('nz-in-game',view==='game');
  const D=x=>EMOJI?x:deEmoji(x);
  if(view==='journal')root.innerHTML=D(renderJournal());
  else if(view==='game'&&S&&P){root.innerHTML=D(renderGame());bindGame();}
  else root.innerHTML=D(renderTitle());
  if(view!=='game'){el.walker=null;el.view=null}
  renderModal();
  schedule();
}
function onClick(ev){
  let b=ev.target.closest&&ev.target.closest('[data-act]');
  if(!b&&modal&&modalRoot&&modalRoot.contains(ev.target)&&!(ev.target.closest&&ev.target.closest('a,button,input,select,textarea,label,summary')))b=modalRoot.querySelector('.nz-step-more'); /* pace C4: tap anywhere on the card */
  if(!b||b.disabled)return;
  if(!root.contains(b)&&!modalRoot.contains(b))return;
  // stranger 6b5a77f0 (en 6): the release of a hold that ended the day must not tap the card that just opened
  if(modalRoot.contains(b)&&(performance.now()-modalAt<500||ev.detail>0&&lastDownAt<modalAt))return; /* pace A2: every card button */
  const act=b.dataset.act;
  switch(act){
    case 'start':if(eve){nextDay();break}startGame();break;
    case 'end':doEnd();break;
    case 'endAnyway':doEnd(true);break;
    // stranger 6b5a77f0 (en 5): the warning offers the way to keep the lantern bonus, not only a way back
    case 'endRest':{closeModal();if(!S||!P||!isHome())break;const ss=(S.ctx&&S.ctx.sunset)||1170;let evs=[];if(vw().t<ss){try{evs=arr(ST.drift(S,P,ss))}catch(_){evs=[]}}for(const e of evs)onEvent(e);if(S&&!S.ended)doEnd(true);break}
    case 'endHome':{closeModal();if(S&&map&&map.home)actGo({x:map.home.x,y:map.home.y});break}
    case 'storyNext':{const box=(b&&b.closest&&b.closest('.nz-steps'))||document.querySelector('#lwModalRoot .nz-steps')||document.querySelector('.nz-steps');if(box&&performance.now()-Math.max(box._at||0,modalAt)<500)break;if(box)box._at=performance.now();if(box&&modal)modal._step=(modal._step||0)+1;if(box){const ps=[...box.querySelectorAll('.nz-step')],i=ps.findIndex(p=>!p.hidden);if(i>=0&&i<ps.length-1){ps[i].hidden=true;ps[i+1].hidden=false;if(i+1===ps.length-1){const m=box.querySelector('.nz-step-more');if(m)m.remove()}}}break}
    case 'next':nextDay();break;
    case 'invite':if(S)S.inviteSeen=true;openModal({type:'invite'});break;
    case 'journal':parked=modal&&modal.type==='evening'?modal:null;releaseAll();modal=null;view='journal';render();try{G.scrollTo({top:0})}catch(_){}break;
    case 'jBack':view=P&&S?'game':'title';modal=parked;parked=null;render();break;
    case 'jMore':{const k=b.dataset.id;if(jOpen.has(k))jOpen.delete(k);else jOpen.add(k);render();break}
    case 'jTab':jTab=b.dataset.id;render();break;
    case 'menu':openModal({type:'menu'});break;
    case 'howto':openModal({type:'howto'});break;
    case 'restart':openModal({type:'restart'});break;
    case 'wipe':wipe();break;
    // the answer to the invitation is kept, so the evening says what the player really chose
    case 'inviteYes':case 'inviteNo':if(S&&!S.inviteDone)S.inviteAnswer=act==='inviteYes'?'yes':'no';if(S)S.inviteCardDue=false;closeModal();break;
    case 'closeModal':closeModal();break;
    case 'quitGo':if(quitDue()){P.quit.started=true;persist();modal={type:'quit'};modalAt=performance.now();render()}else closeModal();break;
    case 'quitMem':if(G.LongWayFights&&P){if(!isObj(P.quitMem)||P.quitMem.done)P.quitMem=newQuit(true);P.quitMem.started=true;persist();modal={type:'quit',mem:true};modalAt=performance.now();render()}break;
    case 'drift':doDrift();break;
    case 'walkBrkGo':{const a=modal&&modal.a;closeModal();if(a)actGo(a);break}
    case 'driftAsk':openModal({type:'dusk'});break;
    case 'bakeKnead':case 'bakeTake':doBake(act==='bakeKnead');break;
    case 'hintClose':doneHint(hintNow);break;
    case 'altGo':{if(!S||!P||view!=='game'||modal)break;const c=cueList.find(x=>x.id===b.dataset.id);if(c)S.chosen=c.id;lastInput=performance.now();goConsent({x:+b.dataset.x,y:+b.dataset.y,c});break}
  }
}
document.addEventListener('click',onClick);
G.addEventListener('morrowwish-language-change',()=>render());
G.addEventListener('resize',()=>{if(view==='game'&&el.view){fitHeight();const old=tile;layoutTile();if(old!==tile)renderTiles(true);camInit=false;frameView(16);renderCues();line0()}placeToasts()});
G.addEventListener('scroll',()=>{if(toastLive)placeToasts()},{passive:true});
function line0(){const l=document.getElementById('nzCue');if(l)l._k=''}
document.addEventListener('visibilitychange',()=>{if(document.hidden){releaseAll();persist()}else{lastFrame=0;schedule()}});
G.addEventListener('pagehide',()=>persist());

/* ---------- boot ---------- */
try{boot()}catch(_){P=null;S=null;view='title'}
render();
return {...PURE,render,str:k=>t(k),get state(){return S},get progress(){return P},get map(){return map},get view(){return view},get modal(){return modal&&modal.type},get tile(){return tile},get cam(){return {x:camX,y:camY}},get hint(){return hintNow},cues:()=>cueList.slice(),topCue:()=>topCue(),persist,
  // art slots (PROMPTS.md): fill one with a file path; tests use it to prove every slot is wired
  slots:SLOTS,refreshArt:refreshArtNow};
})();
(typeof window!=="undefined"?window:globalThis).LongWayStrollUI=LongWayStrollUIApi;
