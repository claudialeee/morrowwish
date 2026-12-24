/* The Long Way Round (绕远路): UI and journal. Text, layout, flat colour tiles and emoji glyphs only; the one picture
   is the public town scene on postcards. Talks to LongWayMap, LongWayMoments, LongWayWorld, LongWayEngine (rules)
   and LongWayMeta (saves). */
var LongWayUIApi=(()=>{'use strict';
const G=typeof window!=='undefined'?window:globalThis;
if(typeof document==='undefined')return {};
const MAP=G.LongWayMap,MO=G.LongWayMoments,W=G.LongWayWorld||{},E=G.LongWayEngine,META=G.LongWayMeta;
const root=document.getElementById('lwRoot'),modalRoot=document.getElementById('lwModalRoot'),toastRoot=document.getElementById('lwToasts');
if(!root)return {};
if(!MAP||!MO||!E||!META){root.innerHTML='<p class="lw-loading">The Long Way Round could not load. Please reload. / 加载失败，请刷新页面。</p>';return {};}
const SCENE='/tiny-town/_shared/art/tiny-town-scene.svg';
const WAKE=300;
const SENSES=['sight','sound','taste','people','quiet'];
const arr=x=>Array.isArray(x)?x:x&&typeof x[Symbol.iterator]==='function'?[...x]:[];
const idOf=x=>typeof x==='string'?x:x&&(x.id||x.moment||x.person)||'';

/* ---------- language ---------- */
const lang=()=>G.MorrowwishI18n&&G.MorrowwishI18n.get&&G.MorrowwishI18n.get()==='en'?'en':'zh';
const tr=x=>{if(x==null)return '';if(typeof x==='string'||typeof x==='number')return String(x);const l=lang();return x[l]!=null?x[l]:(x.en!=null?x.en:(x.zh||''))};
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const t=key=>tr(T[key])||key;
const fmt=(key,vars)=>t(key).replace(/\{(\w+)\}/g,(_,k)=>vars[k]!=null?vars[k]:'');
const T={
  title:{en:'The Long Way Round',zh:'绕远路'},
  sub:{en:'Nobody needs you anywhere today. Wander.',zh:'今天哪儿也不用去。那就慢慢走吧。'},
  classic:{en:'Classic town',zh:'经典小镇'},sunday:{en:'Forever Sunday',zh:'永远的星期天'},
  heroTitle:{en:'Where shall I wander today?',zh:'今天，去哪儿走走？'},
  heroText:{en:'Nobody in this little seaside town works any more. Every day runs from sunrise to night, and the whole coast is yours. The joy is catching moments: first loaves at dawn, the tide pool at low tide, lanterns at dusk.',zh:'这个海边小镇，已经没人上班了。每天从日出到天黑，整片海岸都归你。乐趣在于撞见那些小时刻：清晨的头炉面包，退潮时的潮池，黄昏的灯笼。'},
  how1:{en:'🗺️ Tap tiles to plan a walk. Every step shows when you’d arrive.',zh:'🗺️ 点地图规划路线，每一步都标着几点到。'},
  how2:{en:'★ Moments happen at one place, at one time. Be there.',zh:'★ 每个小时刻只在某个地方、某个时间发生。'},
  how3:{en:'🏠 Get home by sunset for a perfect day.',zh:'🏠 日落前到家，就是完美的一天。'},
  start:{en:'Start walking',zh:'出门走走'},cont:{en:'Continue · day {d}',zh:'继续 · 第 {d} 天'},
  journal:{en:'📖 Journal',zh:'📖 手记'},menu:{en:'☰',zh:'☰'},menuLabel:{en:'Menu',zh:'菜单'},
  close:{en:'Close',zh:'关闭'},back:{en:'← Back',zh:'← 返回'},cancel:{en:'Cancel',zh:'取消'},gotIt:{en:'Got it',zh:'知道了'},
  restart:{en:'Start over',zh:'从头开始'},restartQ:{en:'Start over?',zh:'从头开始？'},
  restartText:{en:'Your journal, gear and map will be wiped.',zh:'手记、装备和地图都会清空。'},restartYes:{en:'Yes, wipe it',zh:'确定清空'},
  day:{en:'Day {d}',zh:'第 {d} 天'},
  wd:{en:['Mon','Tue','Wed','Thu','Fri','Sat','Sun'],zh:['周一','周二','周三','周四','周五','周六','周日']},
  sunrise:{en:'Sunrise',zh:'日出'},sunset:{en:'Sunset',zh:'日落'},
  lowTide:{en:'Low tide {a}–{b}',zh:'退潮 {a}–{b}'},highTide:{en:'High tide {a}–{b}',zh:'涨潮 {a}–{b}'},
  todayCount:{en:'★ {n} today',zh:'★ 今天 {n} 个'},
  w_sun:{en:'☀️ Sunny',zh:'☀️ 晴'},w_cloud:{en:'☁️ Cloudy',zh:'☁️ 多云'},w_rain:{en:'🌧️ Rain',zh:'🌧️ 下雨'},w_fog:{en:'🌫️ Fog',zh:'🌫️ 有雾'},w_wind:{en:'🍃 Windy',zh:'🍃 有风'},
  s_sight:{en:'👀 Sight',zh:'👀 看见'},s_sound:{en:'👂 Sound',zh:'👂 听见'},s_taste:{en:'😋 Taste',zh:'😋 尝到'},s_people:{en:'🤝 People',zh:'🤝 遇见'},s_quiet:{en:'🕊️ Quiet',zh:'🕊️ 安静'},
  ter_road:{en:'Road',zh:'大路'},ter_path:{en:'Path',zh:'小径'},ter_meadow:{en:'Meadow',zh:'草地'},ter_sand:{en:'Sand',zh:'沙滩'},ter_forest:{en:'Forest',zh:'树林'},
  ter_hill:{en:'Hill',zh:'山坡'},ter_reeds:{en:'Reeds',zh:'芦苇'},ter_water:{en:'Water',zh:'水'},ter_rock:{en:'Rock',zh:'岩石'},ter_place:{en:'Place',zh:'地点'},
  fogged:{en:'Mist. You haven’t been here yet.',zh:'雾。还没来过这里。'},
  min:{en:'{n} min',zh:'{n} 分钟'},noWay:{en:'Can’t walk there.',zh:'这里走不过去。'},
  zoneDay:{en:'Opens on day {d}',zh:'第 {d} 天开放'},zoneGear:{en:'Needs {g}',zh:'需要{g}'},zoneMoment:{en:'Opens after a moment',zh:'撞见某个时刻后开放'},zoneClosed:{en:'Not open yet',zh:'暂未开放'},
  // plan sheet
  planFrom:{en:'You’re at {p}, {t}. Tap a tile to walk there.',zh:'你在{p}，{t}。点一个格子，走过去。'},
  here:{en:'here',zh:'这里'},
  todayTitle:{en:'Today you could catch',zh:'今天能撞见'},todayNone:{en:'Nothing you know of is left today. Explore!',zh:'今天已知的都过了。去没走过的地方看看吧！'},
  more:{en:'+{n} more',zh:'还有 {n} 个'},
  unknown:{en:'❔ {h}',zh:'❔ {h}'},
  routeEnd:{en:'Route ends {t}',zh:'路线终点 {t}'},routeAt:{en:'at {p}',zh:'在{p}'},
  homeOk:{en:'Home at {h}, sunset {s} ✓',zh:'{h} 到家，日落 {s} ✓'},
  homeLate:{en:'Home at {h}, {n} min after sunset',zh:'{h} 到家，比日落晚 {n} 分钟'},
  homeNoWay:{en:'No way home from there!',zh:'从那里回不了家！'},
  catchTitle:{en:'You’ll catch',zh:'能撞见'},catchNone:{en:'No moments on this route yet.',zh:'这条路线上还没有小时刻。'},
  meetTitle:{en:'You’ll meet',zh:'能遇见'},
  missTitle:{en:'Near misses',zh:'差一点'},
  missEarly:{en:'{m} opens at {f}, you’d arrive {a}',zh:'{m} {f} 才开始，你 {a} 就到了'},
  missLate:{en:'{m} is over at {e}, you’d arrive {a}',zh:'{m} {e} 就结束了，你 {a} 才到'},
  missLeave:{en:'tomorrow, leave by {l}',zh:'明天 {l} 前出门'},
  undo:{en:'↶ Undo',zh:'↶ 撤回'},clear:{en:'✕ Clear',zh:'✕ 清空'},goHome:{en:'🏠 Home',zh:'🏠 回家'},walk:{en:'Walk 🚶',zh:'出发 🚶'},
  nap:{en:'💤 Nap 2 h',zh:'💤 午睡 2 小时'},napDone:{en:'You nap in the sun. {t}.',zh:'在太阳底下睡了一觉。{t}。'},
  walking:{en:'Walking… {t}',zh:'走着走着… {t}'},skip:{en:'Skip ⏩',zh:'跳过 ⏩'},
  afterWalk:{en:'It’s {t} at {p}.',zh:'{t}，你在{p}。'},
  lightLeft:{en:'Light until {s}: {h} left.',zh:'天亮到 {s}，还有 {h}。'},
  dark:{en:'It’s getting dark.',zh:'天快黑了。'},
  planMore:{en:'Plan more',zh:'再走走'},walkHome:{en:'🏠 Walk home',zh:'🏠 走回家'},endDay:{en:'End the day',zh:'结束今天'},
  endQ:{en:'End the day now?',zh:'现在就结束今天？'},endQText:{en:'It’s only {t}. Daylight until {s}.',zh:'才 {t}，天亮到 {s}。'},
  keepGoing:{en:'Keep wandering',zh:'再逛逛'},
  hint1:{en:'Tap the 🥖 bakery. Each tile shows when you’d arrive.',zh:'点一下 🥖 面包房。每一格都标着几点到。'},
  hint2:{en:'★ marks a moment you’ll catch. Happy? Tap Walk.',zh:'★ 是能撞见的小时刻。满意就点“出发”。'},
  hint3:{en:'Plan more while it’s light. Home by sunset makes a perfect day.',zh:'天还亮就再走走。日落前到家，就是完美的一天。'},
  // toasts
  tCatch:{en:'★ {m}',zh:'★ {m}'},hudLabel:{en:'Today',zh:'今天'},tWait:{en:'⏳ You wait {n} min for {m}',zh:'⏳ 等了{n}分钟，为了{m}'},tMissed:{en:'Missed: {m}',zh:'错过了：{m}'},tFirst:{en:'new',zh:'新'},tMeet:{en:'🤝 You met {p}',zh:'🤝 遇见了{p}'},
  tGear:{en:'{i} New: {g}',zh:'{i} 获得：{g}'},tZone:{en:'🗺️ {z} is open',zh:'🗺️ {z}开放了'},tReveal:{en:'🗺️ A hidden way opens',zh:'🗺️ 发现了一条隐藏的路'},
  tFavour:{en:'🎁 Tomorrow: {f}',zh:'🎁 明天：{f}'},tZoneTomorrow:{en:'🗺️ {z} opens tomorrow',zh:'🗺️ 明天开放：{z}'},today:{en:'today',zh:'今天'},
  previewNight:{en:'That runs too late to be out.',zh:'这样走就太晚了。'},
  tUnlockMoment:{en:'✨ A new moment is possible',zh:'✨ 有新的小时刻可以去找了'},tPostcard:{en:'💌 A postcard!',zh:'💌 一张明信片！'},
  // evening
  eveTitle:{en:'Evening · day {d}',zh:'傍晚 · 第 {d} 天'},
  eveHome:{en:'Home at {h}, before sunset. A perfect day.',zh:'{h} 到家，赶在日落前。完美的一天。'},
  eveHomeLate:{en:'Home at {h}, after dark. Still, what a day.',zh:'{h} 到家，天已经黑了。不过，今天真不错。'},
  eveAway:{en:'You end the day at {p}, {h}.',zh:'今天在{p}结束，{h}。'},
  points:{en:'points',zh:'分'},
  eveCaught:{en:'Moments today',zh:'今天的小时刻'},eveNone:{en:'No moments today. Tomorrow is another wander.',zh:'今天没撞见什么。明天再去走走。'},
  eveMet:{en:'People',zh:'遇见的人'},eveUnlocks:{en:'New',zh:'新解锁'},evePostcard:{en:'A perfect-day postcard',zh:'完美一天的明信片'},
  nextDay:{en:'Next day ☀️',zh:'第二天 ☀️'},
  // journal
  jTitle:{en:'Journal',zh:'手记'},jMoments:{en:'Moments',zh:'小时刻'},jPeople:{en:'People',zh:'镇上的人'},jGear:{en:'Gear',zh:'装备'},jPostcards:{en:'Postcards',zh:'明信片'},
  jDays:{en:'Days',zh:'天数'},jPerfect:{en:'Perfect',zh:'完美'},jBest:{en:'Best day',zh:'最佳'},jFound:{en:'Moments',zh:'小时刻'},
  jMoreHints:{en:'Show {n} more clues',zh:'再看 {n} 条线索'},jFewer:{en:'Fewer clues',zh:'收起线索'},
  jFirst:{en:'day {d}',zh:'第 {d} 天'},jRare:{en:'rare',zh:'稀有'},
  jMet:{en:'Met {n}/{m}',zh:'见过 {n}/{m} 次'},jUsually:{en:'Usually: {s}',zh:'常在：{s}'},
  jNoGear:{en:'Not found yet',zh:'还没找到'},jGearFrom:{en:'Comes from: {h}',zh:'来自：{h}'},jGearPerson:{en:'A gift from {p}',zh:'{p}送的'},
  jNoPostcards:{en:'Catch 5 moments and get home by sunset to earn a postcard.',zh:'一天撞见 5 个小时刻，并在日落前到家，就能得到一张明信片。'},
  jPostcard:{en:'Day {d} · {n} moments',zh:'第 {d} 天 · {n} 个小时刻'},
  postcardFrom:{en:'A POSTCARD FROM THE LONG WAY ROUND',zh:'来自绕远路的明信片'},
  loadError:{en:'Something went wrong. Reload to continue.',zh:'出了点问题，刷新一下就好。'},
};
const wdName=w=>{const a=T.wd[lang()]||T.wd.en;return a[((w%7)+7)%7]};
const hm=m=>{m=Math.round(+m||0);const d=((m%1440)+1440)%1440;return Math.floor(d/60)+':'+String(d%60).padStart(2,'0')};
const dur=m=>{m=Math.max(0,Math.round(m));const h=Math.floor(m/60),r=m%60;return lang()==='en'?(h?h+' h ':'')+(r||!h?r+' min':''):[h?h+' 小时':'',r||!h?r+' 分钟':''].filter(Boolean).join(' ')};

/* ---------- world data ---------- */
let map=null;try{map=MAP.create()}catch(e){root.innerHTML='<p class="lw-loading">'+esc(t('loadError'))+'</p>';return {}}
const MOMENTS=arr(MO.MOMENTS||MO.moments||(typeof MO.all==='function'?MO.all():MO.all));
const MOM={};MOMENTS.forEach(m=>{if(m&&m.id)MOM[m.id]=m});
const GEAR=arr(W.gear),PEOPLE=arr(W.people);
const gearById=id=>GEAR.find(g=>g.id===id)||null;
const personById=id=>PEOPLE.find(p=>p.id===id)||null;
const placeById=id=>map.places&&map.places[id]||null;
const tileAt=(x,y)=>map.tiles[y*map.w+x]||map.tiles.find(q=>q.x===x&&q.y===y)||null;
const momentsAt=pid=>MOMENTS.filter(m=>m.place===pid);
const zoneById=id=>arr(map.zones).find(z=>z.id===id)||null;
const isHome=p=>p&&map.home&&p.x===map.home.x&&p.y===map.home.y;
const surpriseById=id=>arr(W.surprises).find(x=>x.id===id)||null;
const favourById=id=>W.favours&&W.favours[id]||null;
function gearNow(){try{if(E.gearNow&&S)return arr(E.gearNow(S,P))}catch(_){}return arr(P&&P.gear)}
function nightLimit(){try{if(E.nightLimit)return +E.nightLimit(S,P)}catch(_){}return gearNow().includes('lantern')?1410:(S.ctx.sunset||1200)+60}

/* ---------- state ---------- */
let P=null;          // progress (engine-owned, saved by meta)
let S=null;          // current day state
let view='start';    // start | game | journal
let jTab='moments';
let modal=null;      // {type,...}
let anim=null;       // {steps,i,fog,pos,t,timer}
let parked=null;
const jOpen=new Set();     // the evening summary, while the journal is open from it
let firstScroll=true;
const hintsSeen=new Set();
const reduced=()=>{try{return G.matchMedia&&G.matchMedia('(prefers-reduced-motion: reduce)').matches}catch(_){return false}};

function persist(){if(P)META.save(P);if(S&&S.phase!=='done')META.saveDay(S)}
function sfx(kind){try{G.MorrowwishAudio&&G.MorrowwishAudio.effect&&G.MorrowwishAudio.effect(kind)}catch(_){}}
function boot(){
  P=META.load();
  if(P){S=META.loadDay(P);if(!S){try{S=E.newDay(P)}catch(_){S=null}}view=S?'game':'start';if(S)persist();}
}
function startGame(){
  if(!P){P=E.newGame(META.seed());}
  if(!S)S=E.newDay(P);
  view='game';modal=null;firstScroll=true;persist();render();scrollTop();
}
function wipe(){stopAnim();META.reset();P=null;S=null;modal=null;view='start';render();scrollTop()}
function scrollTop(){try{G.scrollTo({top:0})}catch(_){}}

/* ---------- derived ---------- */
const fogStr=()=>anim?anim.fog:(S&&typeof S.fog==='string'?S.fog:(P&&P.fog)||'');
const seen=(x,y)=>{const f=fogStr();return !f||f[y*map.w+x]==='1'};
const openSet=()=>new Set(arr(P&&P.zones).length?P.zones:['town']);
const curT=()=>anim?anim.t:S?S.t:WAKE;
const curPos=()=>anim?anim.pos:S?S.pos:map.home;
const caughtIds=()=>arr(S&&S.caught).map(idOf);
function avail(m,ti){try{const r=MO.available(m,S.ctx,ti,P);return r&&typeof r==='object'?r:{ok:!!r}}catch(_){return {ok:false}}}
function placeOpen(pl){return pl&&openSet().has(pl.zone||(tileAt(pl.x,pl.y)||{}).zone)}
function hintOf(m){try{return tr(MO.hint(m))}catch(_){return '…'}}
function known(m){return P&&P.moments&&P.moments[m.id]!=null}
function mName(m){return m?(m.icon||'★')+' '+tr(m.name):''}
function mLabel(m){return known(m)?mName(m):fmt('unknown',{h:hintOf(m)})}
function pName(pid){const pl=placeById(pid);return pl?tr(pl.name):''}
function posName(p){const tl=p&&tileAt(p.x,p.y);if(tl&&tl.place)return pName(tl.place);return t('here')}

function preview(){
  if(!S||!arr(S.route).length)return null;
  let r=null;try{r=E.preview(S,P)}catch(_){return null}
  const steps=Array.isArray(r)?r:arr(r&&(r.steps||r.route));
  const sum=r||{};
  const last=steps[steps.length-1];
  let endAt=sum.endAt!=null?sum.endAt:sum.end&&typeof sum.end==='object'?sum.end.t:sum.end!=null?sum.end:last&&(last.leave!=null?last.leave:last.arrive);
  if(endAt==null)endAt=S.t;
  return {steps,endAt,homeAt:sum.homeAt,perfect:sum.perfect,lateBy:+sum.lateBy||0,last,status:sum.status||'ok'};
}
function routeIndex(pv){
  const ix={};
  if(!pv)return ix;
  pv.steps.forEach((st,i)=>{ix[st.x+','+st.y]={n:i+1,st}});
  return ix;
}
// Moments still possible today at open places, ignoring where you are.
function todayList(){
  if(!S)return [];
  const got=new Set(caughtIds()),now=curT(),out=[];
  for(const m of MOMENTS){
    if(got.has(m.id))continue;
    const pl=placeById(m.place);if(!placeOpen(pl))continue;
    const at=Math.max(m.from||0,now);
    if(at+(m.stay||10)>(m.to==null?1440:m.to))continue;
    if(!avail(m,at).ok)continue;
    out.push(m);
  }
  return out.sort((a,b)=>(a.from||0)-(b.from||0));
}
function todayPlaces(){const s=new Set();todayList().forEach(m=>s.add(m.place));return s}
function nearMisses(pv){
  const out=[],seenIds=new Set(caughtIds());
  pv.steps.forEach(st=>arr(st.catches).forEach(c=>seenIds.add(idOf(c))));
  const firstLeg=S.t<=(S.wake||WAKE)+1&&isHome(S.pos);
  pv.steps.forEach(st=>{
    const tl=tileAt(st.x,st.y);if(!tl||!tl.place)return;
    for(const m of momentsAt(tl.place)){
      if(seenIds.has(m.id))continue;
      const a=st.arrive;if(a==null)continue;
      const from=m.from||0,to=m.to==null?1440:m.to,stay=m.stay||10;
      if(a>=from&&a+stay<=to)continue;
      if(a<from-60||a+stay>to+90)continue;
      if(!avail(m,Math.max(from,Math.min(to-stay,a))).ok)continue;
      seenIds.add(m.id);
      if(a<from)out.push(fmt('missEarly',{m:mLabel(m),f:hm(from),a:hm(a)}));
      else{let s=fmt('missLate',{m:mLabel(m),e:hm(to),a:hm(a)});
        const leave=(to-stay)-(a-S.t);if(firstLeg&&leave>=Math.min(WAKE,S.wake||WAKE)&&leave<a)s+=' · '+fmt('missLeave',{l:hm(Math.floor(leave/10)*10)});out.push(s)}
    }
  });
  return out.slice(0,4);
}
function zoneLabel(z){
  const name=tr(z.name)||z.id,u=z.unlock;let how=t('zoneClosed');
  if(z.hint)how=tr(z.hint);
  else if(u&&u.day!=null)how=fmt('zoneDay',{d:(+u.day)+1});
  else if(u&&u.gear){const g=gearById(u.gear);how=fmt('zoneGear',{g:g?(g.icon||'')+' '+tr(g.name):u.gear})}
  else if(u&&u.moment)how=t('zoneMoment');
  return {name,how};
}

/* ---------- small pieces ---------- */
const chip=(txt,cls)=>'<span class="lw-chip'+(cls?' '+cls:'')+'">'+esc(txt)+'</span>';
const btn=(act,label,cls,extra)=>'<button type="button" class="lw-btn'+(cls?' '+cls:'')+'" data-act="'+act+'"'+(extra||'')+'>'+esc(label)+'</button>';
function weatherLabel(w){return T['w_'+w]?t('w_'+w):String(w||'')}
function senseLabel(s){return T['s_'+s]?t('s_'+s):s}
function hud(){
  const c=S.ctx||{},now=curT();
  const dayEnd=(c.sunset||1200)+120;
  const tides=arr(c.tides).filter(x=>x&&x.kind==='low'&&x.to>(S.wake||WAKE)+30&&x.from<dayEnd).map(x=>fmt('lowTide',{a:hm(x.from),b:hm(x.to)}));
  const own=arr(P.gear);
  const gear=gearNow().map(id=>{const g=gearById(id);return chip((g&&g.icon||'•')+' '+(g?tr(g.name):id)+(own.includes(id)?'':' · '+t('today')),'gear')}).join('');
  const fav=arr(S.favoursToday).map(id=>{const f=favourById(id);return f?chip((f.icon||'🎁')+' '+tr(f.name),'fav'):''}).join('');
  const night=now>(c.sunset||1200);
  return '<section class="lw-hud'+(night?' night':'')+'" aria-label="'+esc(t('hudLabel'))+'">'+
    '<div class="lw-hud-main"><span class="lw-clock">'+esc(hm(now))+'</span><span class="lw-dayname">'+esc(fmt('day',{d:(c.dayIndex!=null?c.dayIndex:P.dayIndex)+1})+' · '+wdName(c.weekday!=null?c.weekday:P.dayIndex%7))+'</span>'+
    '<span class="lw-hud-btns">'+btn('journal',t('journal'))+btn('menu',t('menu'),'',' aria-label="'+esc(t('menuLabel'))+'"')+'</span></div>'+
    '<div class="lw-chips">'+chip(fmt('todayCount',{n:anim?anim.count:caughtIds().length}),'today')+chip(weatherLabel(c.weather))+chip(t('sunrise')+' '+hm(c.sunrise))+chip(t('sunset')+' '+hm(c.sunset),'sunset')+tides.map(x=>chip('🌊 '+x)).join('')+gear+fav+'</div></section>';
}
function tileHTML(tl,ix,todayP,here){
  const k=tl.x+','+tl.y,vis=seen(tl.x,tl.y),open=openSet().has(tl.zone),pl=tl.place&&placeById(tl.place);
  const r=!anim&&ix[k];
  let cls='lw-tile t-'+(tl.t||'meadow');let inner='',label;
  if(!open)cls+=' closed';
  if(!vis){cls+=' fog';label=t('fogged');if(pl&&open&&!r)inner+='<span class="q" aria-hidden="true">?</span>'}
  else{
    label=pl?tr(pl.name):t('ter_'+tl.t);
    if(pl){cls+=' place';inner+='<span class="ic" aria-hidden="true">'+esc(pl.icon||'•')+'</span>';if(!r)inner+='<span class="nm">'+esc(tr(pl.name))+'</span>';
      if(open&&todayP.has(tl.place)&&!r)inner+='<span class="mk" aria-hidden="true">✦</span>';}
  }
  if(r){cls+=' route';const st=r.st;const got=arr(st.catches).length,meet=arr(st.meets).length;
    if(got)cls+=' catch';if(st.warn&&st.warn!=='dark')cls+=' warn';
    if(st.warn==='dark')cls+=' dark';
    inner+='<span class="sn">'+r.n+'</span><span class="tm">'+(st.nap?'💤':'')+(got?'★':'')+(meet?'🤝':'')+esc(hm(st.arrive))+'</span>';
    label+=' · '+r.n+' · '+hm(st.arrive);}
  if(here){cls+=' here';inner+='<span class="me" aria-hidden="true">🚶</span>'}
  return '<button type="button" class="'+cls+'" data-act="tile" data-x="'+tl.x+'" data-y="'+tl.y+'" aria-label="'+esc(label)+'">'+inner+'</button>';
}
function mapHTML(pv){
  const ix=routeIndex(pv),todayP=anim?new Set():todayPlaces(),pos=curPos();
  let h='<div class="lw-grid" style="--cols:'+map.w+';--rows:'+map.h+'">';
  for(const tl of map.tiles)h+=tileHTML(tl,ix,todayP,pos&&pos.x===tl.x&&pos.y===tl.y);
  // closed zones: one label over each zone's box (labels ignore taps)
  const open=openSet();
  for(const z of arr(map.zones)){
    if(open.has(z.id))continue;
    const zt=map.tiles.filter(tl=>tl.zone===z.id);if(!zt.length)continue;
    // anchor the label on the zone tile with the most zone tiles around it, so it sits inside the zone
    let best=zt[0],bs=-1;const inZ=new Set(zt.map(tl=>tl.x+','+tl.y));
    for(const tl of zt){let n=0;for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++)if(inZ.has((tl.x+dx)+','+(tl.y+dy)))n++;if(n>bs){bs=n;best=tl}}
    const L=zoneLabel(z);
    h+='<div class="lw-zone" style="--x:'+best.x+';--y:'+best.y+'"><span>🔒 '+esc(L.name)+'<small>'+esc(L.how)+'</small></span></div>';
  }
  return h+'</div>';
}
function hintCard(n){
  if(!P||P.dayIndex!==0||hintsSeen.has(n))return '';
  return '<div class="lw-hint"><p>'+esc(t('hint'+n))+'</p>'+btn('hint',t('gotIt'),'small',' data-n="'+n+'"')+'</div>';
}
function sheet(pv){
  const c=S.ctx||{};
  if(anim)return '<section class="lw-sheet"><div class="lw-row between"><strong class="lw-big">'+esc(fmt('walking',{t:hm(anim.t)}))+'</strong>'+btn('skip',t('skip'))+'</div></section>';
  if(S.phase==='plan'){
    const canNap=gearNow().includes('blanket')&&!S.napUsed&&!arr(S.route).some(st=>st.nap);
    if(!pv){
      const list=todayList(),shown=list.slice(0,6);
      let h='<section class="lw-sheet">'+hintCard(1)+'<p class="lw-lead">'+esc(fmt('planFrom',{p:posName(S.pos),t:hm(S.t)}))+'</p>';
      const walked=S.t>(S.wake||WAKE);
      if(canNap||walked)h+='<div class="lw-actions">'+(walked&&!isHome(S.pos)?btn('home',t('goHome')):'')+(canNap?btn('nap',t('nap')):'')+(walked?btn('end',t('endDay')):'')+'</div>';
      h+='<h3 class="lw-h3">'+esc(t('todayTitle'))+'</h3>';
      if(!shown.length)h+='<p class="lw-muted">'+esc(t('todayNone'))+'</p>';
      else h+='<ul class="lw-list">'+shown.map(m=>{const pl=placeById(m.place),vis=pl&&seen(pl.x,pl.y);
        return '<li><span class="w">'+esc(hm(m.from)+'–'+hm(m.to))+'</span> <span>'+esc(mLabel(m))+'</span>'+(known(m)&&vis?' <span class="lw-muted">· '+esc((pl.icon||'')+' '+tr(pl.name))+'</span>':'')+'</li>'}).join('')+'</ul>';
      if(list.length>shown.length)h+='<p class="lw-muted">'+esc(fmt('more',{n:list.length-shown.length}))+'</p>';
      return h+'</section>';
    }
    const lastPos=pv.last,late=pv.homeAt!=null&&pv.homeAt>(c.sunset||1200);
    let h='<section class="lw-sheet">'+
      '<div class="lw-sum"><strong class="lw-big">'+esc(fmt('routeEnd',{t:hm(pv.endAt)}))+'</strong> <span class="lw-muted">'+esc(fmt('routeAt',{p:posName(lastPos)}))+'</span></div>'+
      '<p class="lw-home'+(late?' late':' ok')+'">'+esc(pv.homeAt==null?t('homeNoWay'):late?fmt('homeLate',{h:hm(pv.homeAt),n:Math.round(pv.lateBy||pv.homeAt-c.sunset)}):fmt('homeOk',{h:hm(pv.homeAt),s:hm(c.sunset)}))+'</p>'+
      '<div class="lw-actions">'+btn('undo',t('undo'))+btn('clear',t('clear'))+(isHome(lastPos)?'':btn('home',t('goHome')))+btn('walk',t('walk'),'primary')+'</div>'+
      (gearNow().includes('blanket')&&!S.napUsed&&!arr(S.route).some(st=>st.nap)?'<div class="lw-row">'+btn('nap',t('nap'))+'</div>':'')+hintCard(2);
    const catches=[],meets=[];
    pv.steps.forEach(st=>{arr(st.catches).forEach(c2=>{const m=MOM[idOf(c2)];if(m)catches.push({m,a:st.arrive})});arr(st.meets).forEach(p=>meets.push({p:personById(idOf(p)),a:st.arrive,x:st.x,y:st.y}))});
    h+='<h3 class="lw-h3">'+esc(t('catchTitle'))+'</h3>';
    h+=catches.length?'<ul class="lw-list catches">'+catches.map(o=>'<li><span class="w">'+esc(hm(o.a))+'</span> <span>'+esc(mName(o.m))+'</span> <span class="lw-muted">'+esc(hm(o.m.from)+'–'+hm(o.m.to))+'</span></li>').join('')+'</ul>':'<p class="lw-muted">'+esc(t('catchNone'))+'</p>';
    if(meets.length)h+='<h3 class="lw-h3">'+esc(t('meetTitle'))+'</h3><ul class="lw-list">'+meets.filter(o=>o.p).map(o=>'<li><span class="w">'+esc(hm(o.a))+'</span> '+esc((o.p.icon||'🙂')+' '+tr(o.p.name))+'</li>').join('')+'</ul>';
    const miss=nearMisses(pv);
    if(miss.length)h+='<h3 class="lw-h3">'+esc(t('missTitle'))+'</h3><ul class="lw-list miss">'+miss.map(s=>'<li>'+esc(s)+'</li>').join('')+'</ul>';
    return h+'</section>';
  }
  // after a walk
  const now=S.t,sunset=c.sunset||1200,lightLeft=sunset-now;
  const canMore=now<nightLimit()-10;
  let h='<section class="lw-sheet"><p class="lw-lead">'+esc(fmt('afterWalk',{t:hm(now),p:posName(S.pos)}))+' '+esc(lightLeft>0?fmt('lightLeft',{s:hm(sunset),h:dur(lightLeft)}):t('dark'))+'</p><div class="lw-actions">';
  if(canMore)h+=btn('more',t('planMore'),'primary');
  if(!isHome(S.pos)&&canMore)h+=btn('walkHome',t('walkHome'));
  h+=btn('end',t('endDay'),canMore?'':'primary')+'</div>'+hintCard(3);
  const got=arr(S.caught);
  if(got.length)h+='<h3 class="lw-h3">'+esc(t('eveCaught'))+'</h3><ul class="lw-list catches">'+got.map(c2=>{const m=MOM[idOf(c2)];return m?'<li>'+(c2.t!=null?'<span class="w">'+esc(hm(c2.t))+'</span> ':'')+esc(mName(m))+'</li>':''}).join('')+'</ul>';
  return h+'</section>';
}
function renderGame(){
  const pv=S.phase==='plan'&&!anim?preview():null;
  return hud()+'<div class="lw-stage"><div class="lw-mapwrap"><div class="lw-scroll" id="lwScroll">'+mapHTML(pv)+'</div></div>'+sheet(pv)+'</div>';
}
function renderStart(){
  return '<section class="lw-panel lw-hero"><img class="lw-backdrop" src="'+SCENE+'" alt="" aria-hidden="true"><div class="lw-hero-in">'+
    '<h2>'+esc(t('heroTitle'))+'</h2><p>'+esc(t('heroText'))+'</p><ul class="lw-how"><li>'+esc(t('how1'))+'</li><li>'+esc(t('how2'))+'</li><li>'+esc(t('how3'))+'</li></ul>'+
    '<div class="lw-actions">'+btn('start',P?fmt('cont',{d:P.dayIndex+1}):t('start'),'primary')+(P?btn('journal',t('journal')):'')+'</div></div></section>';
}

/* ---------- journal ---------- */
function renderJournal(){
  const p=P||{moments:{},people:{},gear:[],postcards:[]};
  const found=Object.keys(p.moments||{}).filter(id=>MOM[id]).length;
  let h='<div class="lw-bar"><span class="lw-bar-title">'+esc(t('jTitle'))+'</span><span class="lw-bar-btns">'+btn('jBack',t('back'))+'</span></div>'+
    '<div class="lw-stats">'+[[t('jDays'),p.days||0],[t('jPerfect'),p.perfectDays||0],[t('jBest'),p.best||0],[t('jFound'),found+'/'+MOMENTS.length]].map(([k,v])=>'<div class="lw-stat"><span class="k">'+esc(k)+'</span><span class="v">'+esc(v)+'</span></div>').join('')+'</div>'+
    '<div class="lw-tabs" role="tablist">'+['moments','people','gear','postcards'].map(id=>'<button type="button" role="tab" class="lw-tab" data-act="jTab" data-id="'+id+'" aria-selected="'+(jTab===id)+'">'+esc(t('j'+id[0].toUpperCase()+id.slice(1)))+'</button>').join('')+'</div>';
  h+='<section class="lw-panel">';
  if(jTab==='moments'){
    for(const s of SENSES){
      const list=MOMENTS.filter(m=>m.sense===s);if(!list.length)continue;
      const got=list.filter(m=>p.moments[m.id]!=null);
      h+='<h3 class="lw-h3">'+esc(senseLabel(s))+' <span class="lw-muted">'+got.length+'/'+list.length+'</span></h3><ul class="lw-jlist">';
      const unk=list.filter(m=>p.moments[m.id]==null).sort((a,b)=>(placeOpen(placeById(b.place))?1:0)-(placeOpen(placeById(a.place))?1:0));
      const showAll=jOpen.has(s),hints=new Set((showAll?unk:unk.slice(0,4)).map(m=>m.id));
      for(const m of list){
        if(p.moments[m.id]==null&&!hints.has(m.id))continue;
        if(p.moments[m.id]!=null){const pl=placeById(m.place);
          h+='<li class="got"><span class="nm">'+esc(mName(m))+(m.rare?' '+chip(t('jRare'),'rare'):'')+'</span><span class="tx">'+esc(tr(m.text))+'</span><span class="lw-muted">'+esc((pl?(pl.icon||'')+' '+tr(pl.name)+' · ':'')+hm(m.from)+'–'+hm(m.to)+' · '+fmt('jFirst',{d:(+p.moments[m.id])+1}))+'</span></li>';}
        else h+='<li class="unk"><span class="tx">'+esc('❔ '+hintOf(m))+(m.rare?' · '+t('jRare'):'')+'</span></li>';
      }
      h+='</ul>';
      if(unk.length>4)h+='<div class="lw-row">'+btn('jMore',showAll?t('jFewer'):fmt('jMoreHints',{n:unk.length-4}),'small',' data-id="'+s+'"')+'</div>';
    }
  }else if(jTab==='people'){
    h+='<ul class="lw-jlist">';
    for(const pe of PEOPLE){
      const rec=(p.people||{})[pe.id]||{},met=arr(rec.met).length,steps=arr(pe.steps);
      const sched=arr(pe.schedule).map(sc=>{const pl=placeById(sc.place);return (pl?(pl.icon||'')+' '+tr(pl.name):sc.place)+' '+hm(sc.from)+'–'+hm(sc.to)}).join(' · ');
      h+='<li class="'+(met?'got':'unk')+'"><span class="nm">'+esc((pe.icon||'🙂')+' '+tr(pe.name))+' <span class="lw-muted">'+esc(fmt('jMet',{n:Math.min(met,steps.length||3),m:steps.length||3}))+'</span></span>'+
        '<span class="tx">'+esc(tr(pe.text))+'</span>'+(sched?'<span class="lw-muted">'+esc(fmt('jUsually',{s:sched}))+'</span>':'')+
        '<ol class="lw-steps">'+steps.map((st,i)=>'<li class="'+(i<met?'done':'')+'">'+(i<met?'✓ '+esc(tr(st.text)):'…')+'</li>').join('')+'</ol></li>';
    }
    h+='</ul>';
  }else if(jTab==='gear'){
    h+='<ul class="lw-jlist">';
    for(const g of GEAR){
      const own=arr(p.gear).includes(g.id);
      if(own)h+='<li class="got"><span class="nm">'+esc((g.icon||'•')+' '+tr(g.name))+'</span><span class="tx">'+esc(tr(g.text))+'</span></li>';
      else{
        const src=MOMENTS.find(m=>m.grants&&m.grants.gear===g.id);
        const giver=!src&&PEOPLE.find(pe=>arr(pe.steps).some(st=>st&&st.grant&&st.grant.gear===g.id));
        h+='<li class="unk"><span class="nm">❔ '+esc(t('jNoGear'))+'</span><span class="tx">'+esc(src?fmt('jGearFrom',{h:hintOf(src)}):giver?fmt('jGearPerson',{p:(giver.icon||'')+' '+tr(giver.name)}):'…')+'</span></li>';
      }
    }
    h+='</ul>';
  }else{
    const pcs=arr(p.postcards);
    if(!pcs.length)h+='<p class="lw-muted">'+esc(t('jNoPostcards'))+'</p>';
    else h+='<div class="lw-cards">'+pcs.slice().reverse().map(pc=>postcardHTML(pc)).join('')+'</div>';
  }
  return h+'</section>';
}
function postcardHTML(pc){
  const o=pc&&typeof pc==='object'?pc:{id:pc};
  const ms=arr(o.moments).map(idOf).map(id=>MOM[id]).filter(Boolean);
  const day=o.day!=null?o.day:o.dayIndex;
  const cap=o.title?tr(o.title):day!=null?fmt('jPostcard',{d:(+day)+1,n:ms.length||o.count||5}):tr(o.name)||String(o.id||'');
  return '<figure class="lw-postcard"><img src="'+SCENE+'" alt="" loading="lazy"><figcaption><small>'+esc(t('postcardFrom'))+'</small><strong>'+esc(cap)+'</strong>'+
    (ms.length?'<span>'+esc(ms.map(m=>m.icon||'★').join(' '))+'</span>':'')+(o.points!=null?'<span class="lw-muted">★ '+esc(o.points)+' '+esc(t('points'))+'</span>':'')+'</figcaption></figure>';
}

/* ---------- modals ---------- */
function dialog(inner,label,cls){return '<div class="lw-modal" role="dialog" aria-modal="true" aria-label="'+esc(label||'')+'"><div class="lw-dialog'+(cls?' '+cls:'')+'">'+inner+'</div></div>'}
function renderModal(){
  if(!modal)return '';
  if(modal.type==='menu')return dialog('<div class="lw-row between"><h2>'+esc(t('title'))+'</h2>'+btn('closeModal',t('close'))+'</div><div class="lw-col">'+
    btn('journal',t('journal'),'block')+btn('restart',t('restart'),'block warn')+'</div>',t('menuLabel'));
  if(modal.type==='restart')return dialog('<h2>'+esc(t('restartQ'))+'</h2><p>'+esc(t('restartText'))+'</p><div class="lw-row end">'+btn('closeModal',t('cancel'))+btn('wipe',t('restartYes'),'warn')+'</div>',t('restartQ'));
  if(modal.type==='endQ')return dialog('<h2>'+esc(t('endQ'))+'</h2><p>'+esc(fmt('endQText',{t:hm(S.t),s:hm(S.ctx.sunset)}))+'</p><div class="lw-row end">'+btn('closeModal',t('keepGoing'))+btn('endForce',t('endDay'),'primary')+'</div>',t('endQ'));
  if(modal.type==='evening')return dialog(eveningHTML(modal),fmt('eveTitle',{d:modal.day+1}),'evening');
  return '';
}
function eveningHTML(m){
  const r=m.res||{},sc=r.score||{},firsts=new Set(arr(r.firsts).map(idOf));
  let line;
  if(m.home&&m.t<=m.sunset)line=fmt('eveHome',{h:hm(m.t)});
  else if(m.home)line=fmt('eveHomeLate',{h:hm(m.t)});
  else line=fmt('eveAway',{p:m.where,h:hm(m.t)});
  let h='<p class="lw-eyebrow">'+esc(fmt('eveTitle',{d:m.day+1}))+'</p><h2>'+esc(tr(sc.title)||t('eveTitle'))+'</h2><p>'+esc(line)+'</p>'+
    '<div class="lw-score"><strong>★ '+esc(sc.points!=null?sc.points:0)+'</strong> '+esc(t('points'))+'</div>';
  const senses=sc.senses||{};
  const sc2=SENSES.filter(s=>+senses[s]>0).map(s=>chip(senseLabel(s)+' '+senses[s],'sense')).join('');
  if(sc2)h+='<div class="lw-chips">'+sc2+'</div>';
  h+='<h3 class="lw-h3">'+esc(t('eveCaught'))+'</h3>';
  h+=m.caught.length?'<ul class="lw-list catches">'+m.caught.map(id=>{const mo=MOM[id];return mo?'<li>'+esc(mName(mo))+(firsts.has(id)?' '+chip(t('tFirst'),'new'):'')+'</li>':''}).join('')+'</ul>':'<p class="lw-muted">'+esc(t('eveNone'))+'</p>';
  if(m.met.length)h+='<h3 class="lw-h3">'+esc(t('eveMet'))+'</h3><p>'+esc(m.met.map(id=>{const p=personById(id);return p?(p.icon||'🙂')+' '+tr(p.name):''}).filter(Boolean).join(' · '))+'</p>';
  const un=arr(r.unlocks).map(grantText).filter(Boolean).concat(m.newGear.map(id=>grantText({gear:id})));
  const uniq=[...new Set(un)];
  if(uniq.length)h+='<h3 class="lw-h3">'+esc(t('eveUnlocks'))+'</h3><ul class="lw-list">'+uniq.map(s=>'<li>'+esc(s)+'</li>').join('')+'</ul>';
  if(r.postcard)h+='<h3 class="lw-h3">'+esc(t('evePostcard'))+'</h3>'+postcardHTML(r.postcard);
  return h+'<div class="lw-row end">'+btn('journal',t('journal'))+btn('next',t('nextDay'),'primary')+'</div>';
}
function grantText(g){
  if(!g)return '';
  if(typeof g==='string'){if(gearById(g))g={gear:g};else if(zoneById(g))g={zone:g};else return ''}
  if(g.kind){const k=g.kind,id=g.id;
    if(k==='gear')g={gear:id};else if(k==='zone')g={zone:id,tomorrow:g.tomorrow};else if(k==='reveal')g={reveal:[g.x,g.y]};
    else if(k==='moment')g={unlockMoment:id};else if(k==='postcard')g={postcard:id};
    else if(k==='favour'){const f=favourById(id);return f?fmt('tFavour',{f:(f.icon||'🎁')+' '+tr(f.name)}):''}}
  if(g.gear){const x=gearById(g.gear);return fmt('tGear',{i:x&&x.icon||'🎁',g:x?tr(x.name):g.gear})}
  if(g.zone){const z=zoneById(g.zone);return fmt(g.tomorrow?'tZoneTomorrow':'tZone',{z:z?tr(z.name):g.zone})}
  if(g.reveal)return t('tReveal');
  if(g.unlockMoment)return t('tUnlockMoment');
  if(g.postcard)return t('tPostcard');
  if(g.text)return tr(g.text);
  return '';
}

/* ---------- toasts ---------- */
function toast(text,cls){
  if(!toastRoot||!text)return;
  const el=document.createElement('div');el.className='lw-toast'+(cls?' '+cls:'');el.textContent=text;
  toastRoot.appendChild(el);
  while(toastRoot.children.length>3)toastRoot.removeChild(toastRoot.firstChild);
  setTimeout(()=>{el.classList.add('out');setTimeout(()=>el.remove(),400)},2600);
}

/* ---------- actions ---------- */
function tapTile(x,y){
  const tl=tileAt(x,y);if(!tl)return;
  if(!openSet().has(tl.zone)){const z=zoneById(tl.zone);if(z){const L=zoneLabel(z);toast('🔒 '+L.name+' · '+L.how)}return}
  if(anim||!S||S.phase!=='plan'){
    const pl=tl.place&&placeById(tl.place);
    toast(seen(x,y)?(pl?(pl.icon||'')+' '+tr(pl.name):t('ter_'+tl.t)):t('fogged'));return;
  }
  let r;try{r=E.planTo(S,P,x,y)}catch(_){r={ok:false}}
  if(r&&r.ok===false){toast(tr(r.reason)||t('noWay'),'warn');return}
  sfx('pop');hintsSeen.add(1);persist();render();
}
function doWalk(){
  if(!S||anim)return;
  const pv=preview();if(!pv)return;
  const before={fog:fogStr(),pos:Object.assign({},S.pos),t:S.t,gear:arr(P.gear).slice(),zones:arr(P.zones).slice(),caught:caughtIds().length,met:arr(S.met).length};
  let res;try{res=E.walk(S,P)}catch(e){toast(t('loadError'),'warn');return}
  hintsSeen.add(2);
  const raw=Array.isArray(res)?res:arr(res&&(res.steps||res.results));
  if(res&&res.ok===false){toast(tr(res.reason)||t('noWay'),'warn');render();return}
  let steps=(raw.length?raw:pv.steps).map(st=>({x:st.x,y:st.y,t:st.t!=null?st.t:st.arrive,catches:arr(st.catches||st.caught).map(idOf),meets:arr(st.meets||st.met).map(idOf),grants:arr(st.grants).concat(st.grant?[st.grant]:[]),surprise:st.surprise||null}))
    .filter(st=>Number.isFinite(st.x)&&Number.isFinite(st.y));
  const surprise=res&&res.surprise||null;
  persist();
  const finish=()=>{
    // anything the steps did not announce: gear, zones, a surprise
    const said=new Set();steps.forEach(st=>st.grants.forEach(g=>said.add(grantText(g))));
    arr(P.gear).filter(g=>!before.gear.includes(g)).forEach(g=>{const s=grantText({gear:g});if(!said.has(s))toast(s,'grant')});
    arr(P.zones).filter(z=>!before.zones.includes(z)).forEach(z=>{const s=grantText({zone:z});if(!said.has(s))toast(s,'grant')});
    if(surprise&&!steps.some(st=>st.surprise))toast(surpriseText(surprise),'surprise');
    anim=null;sfx('success');render();followWalker();
  };
  const announce=st=>{
    if(st.waited){const w=arr(st.catches).map(id=>MOM[id]).filter(Boolean)[0];if(w)toast(fmt('tWait',{n:st.waited,m:mName(w)}))}
    st.catches.forEach(id=>{const m=MOM[id];if(m){toast(fmt('tCatch',{m:mName(m)})+(P.moments[id]===S.ctx.dayIndex&&isFirstToday(id)?' · '+t('tFirst'):''),'catch');sfx('combo')}});
    st.meets.forEach(id=>{const p=personById(id);if(p)toast(fmt('tMeet',{p:(p.icon||'')+' '+tr(p.name)}),'meet')});
    st.grants.forEach(g=>{const s=grantText(g);if(s)toast(s,'grant')});
    if(st.surprise)toast(surpriseText(st.surprise),'surprise');
    arr(st.missed).forEach(id=>{const m=MOM[id];if(m)toast(fmt('tMissed',{m:mName(m)}),'warn')});
  };
  if(reduced()||!steps.length){steps.forEach(announce);finish();return}
  anim={count:before.caught,steps,i:-1,fog:before.fog,pos:before.pos,t:before.t,timer:null,finish,announce,delay:Math.max(120,Math.min(200,Math.round(3000/steps.length)))};
  render();
  const tick=()=>{
    if(!anim)return;
    anim.i++;
    if(anim.i>=anim.steps.length){finish();return}
    const st=anim.steps[anim.i];
    anim.pos={x:st.x,y:st.y};if(st.t!=null)anim.t=st.t;
    try{anim.fog=MAP.reveal(map,anim.fog,st.x,st.y,1)}catch(_){}
    anim.count+=st.catches.length;announce(st);renderMapOnly();followWalker();
    const ch=root.querySelector('.lw-chip.today');if(ch)ch.textContent=fmt('todayCount',{n:anim.count});
    anim.timer=setTimeout(tick,anim.delay);
  };
  anim.timer=setTimeout(tick,120);
}
function surpriseText(x){const d=typeof x==='string'?surpriseById(x):x&&x.id&&!x.text?surpriseById(x.id):x;if(!d)return '';return (d.icon?d.icon+' ':'')+(d.name?tr(d.name)+(lang()==='en'?'. ':'：'):'')+tr(d.text)}
function isFirstToday(id){const c=arr(S.caught).find(x=>idOf(x)===id);return c&&typeof c==='object'&&'first' in c?!!c.first:true}
function skipAnim(){if(!anim)return;clearTimeout(anim.timer);const a=anim;a.steps.slice(a.i+1).forEach(a.announce);a.finish()}
function stopAnim(){if(anim){clearTimeout(anim.timer);anim=null}}
function doEnd(force){
  if(!S)return;
  if(!force&&S.t<(S.ctx.sunset||1200)-60){modal={type:'endQ'};render();return}
  const snap={day:S.ctx.dayIndex!=null?S.ctx.dayIndex:P.dayIndex,t:S.t,sunset:S.ctx.sunset||1200,home:isHome(S.pos),where:posName(S.pos),caught:caughtIds(),met:arr(S.met).map(idOf),gearBefore:arr(P.gear).slice()};
  let res;try{res=E.endDay(S,P)}catch(e){toast(t('loadError'),'warn');return}
  snap.newGear=arr(P.gear).filter(g=>!snap.gearBefore.includes(g));
  if(res&&typeof res.home==='boolean')snap.home=res.home;
  if(res&&res.homeAt!=null)snap.t=res.homeAt;
  META.clearDay();META.save(P);
  modal=Object.assign({type:'evening',res},snap);
  sfx(res&&res.score&&res.score.perfect?'success':'pop');
  render();
}
function nextDay(){
  try{S=E.newDay(P)}catch(e){toast(t('loadError'),'warn');return}
  modal=null;view='game';firstScroll=true;persist();render();scrollTop();
}

/* ---------- map scrolling ---------- */
let savedScroll=null;
function scroller(){return document.getElementById('lwScroll')}
function followWalker(center){
  const sc=scroller();if(!sc)return;
  const p=curPos();if(!p)return;
  const el=sc.querySelector('[data-x="'+p.x+'"][data-y="'+p.y+'"]');if(!el)return;
  const x=el.offsetLeft,y=el.offsetTop,w=el.offsetWidth,h=el.offsetHeight;
  if(center){sc.scrollLeft=x-(sc.clientWidth-w)/2;sc.scrollTop=y-(sc.clientHeight-h)/2;return}
  const m=w*1.5;
  if(x<sc.scrollLeft+m||x+w>sc.scrollLeft+sc.clientWidth-m)sc.scrollLeft=x-(sc.clientWidth-w)/2;
  if(y<sc.scrollTop+m||y+h>sc.scrollTop+sc.clientHeight-m)sc.scrollTop=y-(sc.clientHeight-h)/2;
}
function renderMapOnly(){
  const sc=scroller();if(!sc){render();return}
  const l=sc.scrollLeft,tp=sc.scrollTop;sc.innerHTML=mapHTML(null);sc.scrollLeft=l;sc.scrollTop=tp;
  const clock=root.querySelector('.lw-clock');if(clock)clock.textContent=hm(curT());
  const big=root.querySelector('.lw-sheet .lw-big');if(big)big.textContent=fmt('walking',{t:hm(curT())});
}

/* ---------- render ---------- */
function setChrome(){
  const set=(id,txt)=>{const el=document.getElementById(id);if(el&&el.textContent!==txt)el.textContent=txt};
  set('lwTitle',t('title'));set('lwSub',t('sub'));set('lwClassicLink',t('classic'));set('lwSundayLink',t('sunday'));
  document.title=t('title')+' · '+(lang()==='en'?'Tiny Town':'辞职去海边');
}
function render(){
  const active=document.activeElement,key=active&&active.dataset&&(active.dataset.act+(active.dataset.x!=null?':'+active.dataset.x+','+active.dataset.y:active.dataset.id?':'+active.dataset.id:''));
  const sc=scroller();if(sc)savedScroll={l:sc.scrollLeft,t:sc.scrollTop};
  setChrome();
  let html;
  if(view==='journal')html=renderJournal();
  else if(view==='game'&&S&&P)html=renderGame();
  else html=renderStart();
  root.innerHTML=html;
  const m=renderModal();if(m&&!modalRoot.innerHTML&&toastRoot)toastRoot.innerHTML='';modalRoot.innerHTML=m;
  document.body.classList.toggle('lw-modal-open',!!m);
  document.body.classList.toggle('lw-in-game',view==='game');
  const sc2=scroller();
  if(sc2){if(firstScroll||!savedScroll){followWalker(true);firstScroll=false}else{sc2.scrollLeft=savedScroll.l;sc2.scrollTop=savedScroll.t}}
  // keep focus on the control the player used, or the first control of a new dialog
  let f=null;
  if(m)f=modalRoot.querySelector('.lw-dialog .lw-btn.primary')||modalRoot.querySelector('button');
  else if(key){const [act,rest]=key.split(':');const sel='[data-act="'+act+'"]'+(rest?(rest.includes(',')?'[data-x="'+rest.split(',')[0]+'"][data-y="'+rest.split(',')[1]+'"]':'[data-id="'+rest+'"]'):'');f=root.querySelector(sel)}
  if(f&&f!==document.activeElement)try{f.focus({preventScroll:true})}catch(_){}
}

/* ---------- input ---------- */
function onClick(ev){
  const b=ev.target.closest&&ev.target.closest('[data-act]');
  if(!b||b.disabled)return;
  if(!root.contains(b)&&!modalRoot.contains(b))return;
  const act=b.dataset.act;
  switch(act){
    case 'start':startGame();break;
    case 'tile':tapTile(+b.dataset.x,+b.dataset.y);break;
    case 'undo':try{E.planUndo(S)}catch(_){}persist();render();break;
    case 'clear':try{E.planClear(S)}catch(_){}persist();render();break;
    case 'home':{let r;try{r=E.goHome(S,P)}catch(_){r={ok:false}}if(r&&r.ok===false)toast(tr(r.reason)||t('noWay'),'warn');persist();render();break}
    case 'walk':doWalk();break;
    case 'skip':skipAnim();break;
    case 'nap':{let r;try{r=E.nap(S,P)}catch(_){r={ok:false}}if(r&&r.ok===false)toast(tr(r.reason)||'…','warn');else toast(fmt('napDone',{t:hm(S.t)}));persist();render();break}
    case 'more':{let r;try{r=E.continuePlan(S,P)}catch(_){r={ok:false}}if(r&&r.ok===false){toast(tr(r.reason)||t('dark'),'warn')}else if(S.phase!=='plan')S.phase='plan';hintsSeen.add(3);persist();render();break}
    case 'walkHome':{let r;try{r=E.continuePlan(S,P)}catch(_){r={ok:false}}if(r&&r.ok===false){toast(tr(r.reason)||t('dark'),'warn');break}
      if(S.phase!=='plan')S.phase='plan';try{r=E.goHome(S,P)}catch(_){r={ok:false}}if(r&&r.ok===false){toast(tr(r.reason)||t('noWay'),'warn');persist();render();break}doWalk();break}
    case 'end':doEnd(false);break;
    case 'endForce':modal=null;doEnd(true);break;
    case 'next':nextDay();break;
    case 'journal':parked=modal&&modal.type==='evening'?modal:null;modal=null;view='journal';render();scrollTop();break;
    case 'jBack':view=P&&S?'game':'start';modal=parked;parked=null;render();scrollTop();break;
    case 'jMore':{const k=b.dataset.id;if(jOpen.has(k))jOpen.delete(k);else jOpen.add(k);render();break}
    case 'jTab':jTab=b.dataset.id;render();break;
    case 'menu':modal={type:'menu'};render();break;
    case 'restart':modal={type:'restart'};render();break;
    case 'wipe':wipe();break;
    case 'closeModal':modal=null;render();break;
    case 'hint':hintsSeen.add(+b.dataset.n);render();break;
  }
}
document.addEventListener('click',onClick);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&modal&&modal.type!=='evening'){modal=null;render()}});
G.addEventListener('morrowwish-language-change',()=>render());

/* ---------- boot ---------- */
try{boot()}catch(_){P=null;S=null;view='start'}
render();
return {render,get state(){return S},get progress(){return P},get map(){return map},get view(){return view},get animating(){return !!anim},preview,tapTile};
})();
(typeof window!=="undefined"?window:globalThis).LongWayUI=LongWayUIApi;
