/* Parcel Panic VIP: board renderer, input and feedback for the sorting-hub rules in parcel-hub.js. */
(()=>{"use strict";
const HUB=window.MWParcelHub;
const COL=["#47ddfc","#ffcb68","#fd79a8"],INK="#20304a";
const T={
 en:{shift:["MORNING SORT","LOADING BAY","EXPRESS RUSH","MYSTERY BOXES","EVENING PEAK"],ot:"OVERTIME",
  rule:["Tap the dock that matches each parcel. Sort inside the gold zone for PERFECT ×2. Warm-up: mistakes here cannot end your day.",
   kb=>"Full trucks drive off on their own. Tap SEND"+(kb?" (or Q W E)":"")+" to send one sooner: a fuller truck pays far more but is away longer. While a truck is out, park its parcels on the shelf. A green SEND means the road is clear.",
   "Express parcels score triple, but a miss puts two parcels on the returns pile.",
   "Mystery boxes stay grey until they pass under the scanner light.",
   "★ parcels fit any open truck. Use them to fill the truck that is nearly full.",
   "Overtime: points ×2 and the belt keeps speeding up."],
  dock:["CYAN","GOLD","PINK"],shiftOf:(n,m)=>"SHIFT "+n+"/"+m,returns:"RETURNS",flow:"FLOW",perfect:"PERFECT",
  gold:"GOLD ZONE ×2",scan:"SCANNER",shelf:"SHELF",park:"TAP TO PARK",load:"TAP TO LOAD",wait:"TRUCK AWAY",locked:"",
  out:s=>"OUT "+s.toFixed(1)+"s",wrong:"WRONG DOCK",closed:"TRUCK AWAY!",drop:"DROPPED",parked:"PARKED",
  truck:b=>"TRUCK OUT +"+b,clean:b=>"CLEAN TRUCK +"+b,clear:b=>"SHIFT CLEAR +"+b,heal:"RETURNS −1",
  tap:n=>"TAP "+n,express:"EXPRESS",mystery:"?",wild:"ANY",dayDone:"DAY COMPLETE",nextUp:"NEXT",
  otPays:"Overtime pays ×2. Keep the line moving!",ready:"GET READY",waitTruck:"Truck not back yet",
  keys:"Keys 1 2 3 · Space shelf · Q W E send",send:"SEND",needs:"Load 2 first",road:"ROAD CLEAR",early:b=>"SENT EARLY +"+b},
 zh:{shift:["早班分拣","装车时间","加急高峰","盲盒到货","晚高峰"],ot:"加班",
  rule:["点和包裹同色的装货口。在金色区域里分拣，记「完美」，得分翻倍。这是热身班，出错也不会让你提前收工。",
   kb=>"货车装满会自动发车。点「发车」"+(kb?"（或按 Q W E）":"")+"可以提前发车：装得越满赚得越多，但出车也越久。车不在时，先把它的包裹放上暂存架。「发车」变绿，说明路上空了。",
   "加急件得分三倍，但送错或掉落，会有两件进退货堆。",
   "盲盒一开始是灰色的，经过扫描灯才显出颜色。",
   "★ 万能件能装进任何一辆在场的货车，拿它把快装满的那辆补满。",
   "加班时间：得分翻倍，传送带越来越快。"],
  dock:["青色","黄色","粉色"],shiftOf:(n,m)=>"第 "+n+"/"+m+" 班",returns:"退货",flow:"连击",perfect:"完美",
  gold:"金色区域 ×2",scan:"扫描灯",shelf:"暂存架",park:"点这里暂存",load:"点这里装车",wait:"车还没回来",locked:"",
  out:s=>"发车中 "+s.toFixed(1)+" 秒",wrong:"送错了",closed:"车不在！",drop:"掉了",parked:"已暂存",
  truck:b=>"发车 +"+b,clean:b=>"整车完美 +"+b,clear:b=>"本班完成 +"+b,heal:"退货 −1",
  tap:n=>"点 "+n+" 号口",express:"加急",mystery:"?",wild:"万能",dayDone:"今天的活干完了",nextUp:"下一件",
  otPays:"加班得分翻倍，别让传送带停下！",ready:"准备开工",waitTruck:"车还没回来",
  keys:"键盘 1 2 3 · 空格暂存 · Q W E 发车",send:"发车",needs:"先装 2 件",road:"路上空了",early:b=>"提前发车 +"+b}};
function createMode(api){
 let sim=null,pops=[],fly=[],belt=0,lastScore=0,hint=0,card=null,pressed=-1,pressT=0,danger=0;
 const zh=()=>window.MorrowwishI18n?.get?.()==="zh"||document.documentElement.lang.startsWith("zh");
 const t=()=>zh()?T.zh:T.en;
 const P=()=>typeof portrait!=="undefined"&&portrait;
 const kb=()=>!matchMedia?.("(pointer:coarse)")?.matches;
 const rule=n=>{const r=t().rule[n];return typeof r==="function"?r(kb()):r;};
 // SEND strip at the top of each dock (truck shifts only).
 const strip=(g,i)=>[g.docks[i][0]+10,g.dockY+8,g.docks[i][1]-20,P()?58:40];
 // Two layouts, one rule set: portrait 540x960 (phones), landscape 960x720 (desktop).
 const G=()=>P()?{w:540,h:960,bx:300,bw:150,by0:166,by1:553,pw:118,ph:78,shelf:[18,404,158,150],dockY:600,dockH:352,docks:[[10,168],[186,168],[362,168]]}
  :{w:960,h:720,bx:480,bw:180,by0:104,by1:424,pw:136,ph:84,shelf:[160,300,190,140],dockY:474,dockH:236,docks:[[16,298],[331,298],[646,298]]};
 const py=(g,p)=>g.by0+p*(g.by1-g.by0);
 const dockCenter=(g,i)=>[g.docks[i][0]+g.docks[i][1]/2,g.dockY+g.dockH*.42];
 const sfx=k=>{window.MorrowwishAudio?.parcel?window.MorrowwishAudio.parcel(k):api.tone({sort:520,perfect:780,wrong:200,drop:170,hold:430,truck:330,shift:660,day:880,tick:990}[k]||400);};
 function pop(text,x,y,good,size){pops.push({text,x,y,good,life:1,size:size||24});if(pops.length>6)pops.shift();}
 function shape(kind,x,y,r,color){
  c.fillStyle=color;c.beginPath();
  if(kind===0)c.arc(x,y,r,0,Math.PI*2);
  else if(kind===1){c.moveTo(x,y-r*1.1);c.lineTo(x+r*1.05,y+r*.8);c.lineTo(x-r*1.05,y+r*.8);c.closePath();}
  else if(kind===2)c.rect(x-r*.85,y-r*.85,r*1.7,r*1.7);
  else{for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,rr=i%2?r*.45:r;c.lineTo(x+Math.cos(a)*rr,y+Math.sin(a)*rr);}c.closePath();}
  c.fill();
 }
 function bolt(x,y,s,color){c.fillStyle=color;c.beginPath();c.moveTo(x+s*.15,y-s);c.lineTo(x-s*.55,y+s*.15);c.lineTo(x-s*.05,y+s*.15);c.lineTo(x-s*.2,y+s);c.lineTo(x+s*.55,y-s*.2);c.lineTo(x+s*.05,y-s*.2);c.closePath();c.fill();}
 function wrap(str,maxW,size){
  c.font="700 "+size+"px system-ui,Segoe UI,sans-serif";const out=[];let line="";
  const parts=zh()?[...str]:str.split(" ").map((w,i)=>(i?" ":"")+w);
  // Chinese line breaking: closing punctuation never starts a line, an opening bracket never ends one.
  const closeP="，。、；：！？」）》…",openP="「（《";
  for(const part of parts){const next=line+part;
   if(c.measureText(next).width>maxW&&line&&!closeP.includes(part)){let carry="";while(line&&openP.includes(line.at(-1))){carry=line.at(-1)+carry;line=line.slice(0,-1);}
    out.push(line.trim());line=(carry+part).trimStart();}else line=next;}
  if(line)out.push(line.trim());return out;
 }
 function drawParcel(g,p,x,y,scale=1,isFront=false){
  const w=g.pw*scale,h=g.ph*scale,known=p.revealed,col=p.kind==="wild"?"#f4f0ff":known?COL[p.color]:"#9a93a8";
  if(isFront&&p.p>=HUB.DANGER&&Math.floor(performance.now()/110)%2)glow(x,y,w*.9,"#ff4f6b66");
  box(x-w/2,y-h/2,w,h,col,12*scale,isFront?"#ffffff":"#ffffff88");
  if(p.kind==="wild"){for(let i=0;i<3;i++)box(x-w/2+6*scale,y-h/2+8*scale+i*(h-16*scale)/3,w-12*scale,(h-16*scale)/3-3*scale,COL[i]+"cc",4*scale);}
  box(x-w*.09,y-h/2,w*.18,h,"#00000018",0);
  c.fillStyle="#ffffffd9";c.beginPath();c.arc(x,y,h*.3,0,Math.PI*2);c.fill();
  if(p.kind==="wild")shape(3,x,y,h*.24,"#6b4fd6");
  else if(known)shape(p.color,x,y,h*.19,INK);
  else txt(x,y+1,"?",h*.42,INK);
  if(p.kind==="express"){box(x+w/2-30*scale,y-h/2-10*scale,40*scale,26*scale,"#ff5470",8*scale,"#fff");bolt(x+w/2-10*scale,y-h/2+3*scale,10*scale,"#fff");}
 }
 function drawTruck(g,i,s){
  const [x,w]=g.docks[i],y=g.dockY,h=g.dockH,cfg=sim.cfg(),tr=s.trucks[i],away=cfg.trucks&&tr.away>0,col=COL[i],hot=pressed===i&&performance.now()-pressT<160;
  box(x,y,w,h,away?"#3a3346":hot?col+"66":col+"2e",18,away?"#6d6480":col);
  const cx=x+w/2,labelY=y+h-(P()?32:22);
  if(cfg.trucks){
   const [sx,sy,sw,sh]=strip(g,i),ready=!away&&tr.load>=HUB.MIN_SEND,sent=pressed===10+i&&performance.now()-pressT<160;
   const road=ready&&s.shift===1&&sim.clearRoad(i),pulse=.5+.5*Math.sin(performance.now()/180);
   if(!away){
    if(road)glow(sx+sw/2,sy+sh/2,sw*.62,"#7dffb0"+Math.round(40+50*pulse).toString(16));
    box(sx,sy,sw,sh,sent?"#ffffff":ready?(road?"#8dffbf":col):"#ffffff12",12,ready?"#ffffff":"#ffffff40");
    const key=kb()?"QWE"[i]+" · ":"";
    txt(sx+sw/2,sy+sh/2+1,ready?key+t().send+" +"+sim.pay(tr):key+t().send,P()?19:16,ready?INK:"#a79fb8");
   }
   const ty=y+(P()?76:54),th=P()?126:84,tw=w-36;
   if(!away){
    box(x+18,ty,tw,th,"#f4efe7",12,"#ffffffaa");box(x+18,ty,tw,P()?22:16,col,12);
    const cells=tr.cap,cw=(tw-16)/cells;
    for(let k=0;k<cells;k++)box(x+26+k*cw,ty+th-(P()?38:28),cw-5,P()?26:20,k<tr.load?col:"#d8d0c6",6);
    txt(cx,ty+(P()?58:40),tr.load+"/"+tr.cap,P()?28:22,INK);
   }else{
    const left=tr.away/(tr.trip||1);
    c.strokeStyle=col;c.lineWidth=7;c.beginPath();c.arc(cx,ty+th/2-6,P()?40:30,-Math.PI/2,-Math.PI/2+Math.PI*2*left);c.stroke();
    txt(cx,ty+th/2-6,Math.ceil(tr.away*10)/10+"",P()?22:18,"#efe7ff");
    txt(cx,ty+th+(P()?16:8),t().out(tr.away),P()?19:15,"#cfc4e6");
   }
  }else{
   glow(cx,y+h*.36,w*.5,col+"33");
   shape(i,cx,y+h*.36,P()?44:38,col);
  }
  txt(cx,labelY-(P()?34:26),String(i+1),P()?34:28,away?"#8d84a0":"#ffffff");
  txt(cx,labelY,t().dock[i],P()?22:20,away?"#8d84a0":col);
 }
 function drawShelf(g,s){
  const [x,y,w,h]=g.shelf,held=s.shelf,tr=held&&held.kind!=="wild"?s.trucks[held.color]:null,blocked=tr&&tr.away>0,hot=pressed===3&&performance.now()-pressT<160;
  box(x,y,w,h,hot?"#ffffff30":"#ffffff14",16,"#cbb8e6aa");
  txt(x+w/2,y+22,t().shelf,P()?21:17,"#f0e8ff");
  if(held){drawParcel(g,held,x+w/2,y+h*.52,.72);txt(x+w/2,y+h-16,blocked?t().wait:t().load,P()?18:14,blocked?"#ffb3c1":"#b4ffd8");}
  else txt(x+w/2,y+h*.58,t().park,P()?19:15,"#d9cdee");
 }
 function hud(g,s){
  const cfg=sim.cfg(),n=Math.min(s.shift,4),inOT=s.shift>=HUB.SHIFTS.length,name=inOT?t().ot:t().shift[n];
  // Phones: one full-width panel above the belt. Desktop: two panels either side of the belt, which runs to the top.
  const bl=g.bx-g.bw/2-22,br=g.bx+g.bw/2+22;
  if(P())box(12,10,g.w-24,104,"#2d2547e6",16,"#a58fc4aa");
  else{box(12,10,bl-12,78,"#2d2547e6",16,"#a58fc4aa");box(br,10,g.w-12-br,78,"#2d2547e6",16,"#a58fc4aa");}
  const quota=inOT?null:cfg.quota;
  txt(P()?30:28,P()?36:32,(inOT?t().ot:t().shiftOf(n+1,HUB.SHIFTS.length))+(inOT?"":" · "+name),P()?20:19,"#f8f1ff","left");
  const qx=P()?30:28,qy=P()?56:50,qw=P()?300:bl-qx-76;
  const done=s.phase==="play"?s.inShift:0;
  box(qx,qy,qw,12,"#5a4d74",6);if(quota)box(qx,qy,qw*Math.min(1,done/quota),12,"#ffd36e",6);
  txt(qx+qw+12,qy+6,quota?done+"/"+quota:String(s.stats.overtime),P()?17:17,"#ffe7a8","left");
  const rx=P()?30:br+18,ry=P()?90:34;
  txt(rx,ry,t().returns,P()?18:15,"#dccfee","left");
  for(let k=0;k<HUB.MAX_RETURNS;k++)box(rx+(zh()?(P()?50:46):(P()?104:92))+k*24,ry-9,18,18,k<s.returns?"#ff6f8d":"#5a4d74",5);
  const f=sim.flow();
  txt(g.w-(P()?30:32),P()?90:62,t().flow+" ×"+f,P()?18:17,f>1?"#9ff7cf":"#cfc4e6","right");
 }
 function draw(){
  if(!sim)return;
  const g=G(),s=sim.state,cfg=sim.cfg();
  const gr=c.createLinearGradient(0,0,0,g.h);gr.addColorStop(0,"#3f3260");gr.addColorStop(1,"#6a4d70");c.fillStyle=gr;c.fillRect(0,0,g.w,g.h);
  hud(g,s);
  // Belt: rails, moving rollers, gold zone and the scanner light.
  const x0=g.bx-g.bw/2,top=g.by0-g.ph/2-6,bottom=g.by1+g.ph/2;
  box(x0-10,top,g.bw+20,bottom-top,"#2a2238",14,"#8a79a8");
  const gz=py(g,HUB.PERFECT);box(x0,gz-g.ph/2+6,g.bw,bottom-gz+g.ph/2-12,"#ffd36e2e",8,"#ffd36e99");
  txt(g.bx,bottom-12,t().gold,P()?17:14,"#ffe7a8");
  for(let k=0;k<14;k++){const yy=top+((k*44+belt)%(bottom-top));line(x0+8,yy,x0+g.bw-8,yy,"#ffffff12",3);}
  if(cfg.mystery||s.shift>=3){const sy=py(g,HUB.REVEAL);line(x0-14,sy,x0+g.bw+14,sy,"#9ff0ff88",4);txt(x0+g.bw+18,sy,t().scan,P()?18:13,"#9ff0ffcc","left");}
  const f=sim.front();
  for(const p of [...s.parcels].sort((a,b)=>a.p-b.p))drawParcel(g,p,g.bx,py(g,p.p),1,p===f);
  if(cfg.trucks)drawShelf(g,s);
  for(let i=0;i<3;i++)drawTruck(g,i,s);
  for(const a of fly){const k=Math.min(1,a.t/a.dur),x=a.x+(a.tx-a.x)*k,y=a.y+(a.ty-a.y)*k;drawParcel(g,a.p,x,y,1-k*.55);}
  // First-minute coaching: point at the right dock for the first parcels.
  if(s.phase==="play"&&f&&s.shift===0&&hint<3){const [hx,hy]=dockCenter(g,f.color);const b=Math.sin(performance.now()/160)*8;
   txt(hx,g.dockY-28+b,"▼ "+t().tap(f.color+1),P()?22:22,"#fff4c4");}
  else if(s.phase==="play"&&s.shift===0&&s.inShift<7&&f&&f.p>.6)txt(x0-18,py(g,HUB.PERFECT)+g.ph*.2,t().gold+" ▶",P()?17:18,"#ffe7a8","right");
  if(kb()&&!P()&&s.phase==="play")txt(g.w-32,g.dockY-14,t().keys,13,"#d8cbea","right");
  for(const q of pops){c.font="800 "+q.size+"px system-ui,Segoe UI,sans-serif";const hw=c.measureText(q.text).width/2+10,x=Math.max(hw,Math.min(g.w-hw,q.x));
   txt(x,q.y-(1-q.life)*34,q.text,q.size,q.good?"#b4ffd8":"#ffc2cf");}
  if(s.phase!=="play"&&s.phase!=="over")drawCard(g,s);
 }
 function drawCard(g,s){
  const w=g.w-(P()?60:240),x=(g.w-w)/2,y=P()?250:170,next=Math.min(s.shift,HUB.SHIFTS.length),h=P()?330:300;
  box(x,y,w,h,"#251d3cf2",22,"#ffd36e");
  let yy=y+44;
  if(card){txt(g.w/2,yy,card.title,P()?30:30,"#ffe7a8");yy+=40;if(card.sub){txt(g.w/2,yy,card.sub,P()?20:20,"#b4ffd8");yy+=34;}}
  else{txt(g.w/2,yy,t().ready,P()?28:28,"#ffe7a8");yy+=40;}
  const name=next>=HUB.SHIFTS.length?t().ot:t().shiftOf(next+1,HUB.SHIFTS.length)+" · "+t().shift[next];
  txt(g.w/2,yy+6,name,P()?24:24,"#ffffff");yy+=44;
  for(const l of wrap(rule(next),w-48,P()?19:19)){txt(g.w/2,yy,l,P()?19:19,"#e8ddff",undefined,700);yy+=28;}
 }
 function handle(events){
  const g=G(),s=sim.state;
  for(const e of events){
   if(e.type==="sort"){
    const [tx,ty]=dockCenter(g,e.dock),from=e.fromShelf?[g.shelf[0]+g.shelf[2]/2,g.shelf[1]+g.shelf[3]/2]:[g.bx,py(g,.95)];
    fly.push({p:{color:e.color,kind:e.kind,revealed:true},x:from[0],y:from[1],tx,ty,t:0,dur:.18});
    pop((e.perfect?t().perfect+" ":"")+"+"+e.gain,tx,g.dockY-(P()?52:40),true,e.perfect?26:22);
    api.burst(tx,ty,e.perfect?"#ffe58a":COL[e.color],e.perfect?18:10);sfx(e.perfect?"perfect":"sort");api.vibrate(8);hint++;
    window.mwMiniDelivered=s.stats.delivered;
    api.event("parcel_sorted",{input:e.input||"click",color:e.dock,delivered:s.stats.delivered,kind:e.kind,shift:Math.min(s.shift,4)+1});
    if(s.stats.delivered===10)api.event("parcel_ten_sorted");
   }else if(e.type==="miss"){
    const x=e.dock>=0?dockCenter(g,e.dock)[0]:g.bx;
    pop(e.cause==="wrong"?t().wrong:e.cause==="closed"?t().closed:t().drop,x,e.dock>=0?g.dockY-40:py(g,.9),false,24);
    api.burst(x,e.dock>=0?g.dockY:py(g,.98),"#f67f97",14);api.shake(9);api.vibrate(26);sfx(e.cause==="drop"?"drop":"wrong");
    api.event("parcel_missed",{cause:e.cause==="wrong"?"wrong_lane":e.cause==="drop"?"timeout":"truck_away",color:e.color,kind:e.kind});
   }else if(e.type==="truck"){
    const [tx]=dockCenter(g,e.dock);pop(e.early?t().early(e.bonus):e.clean?t().clean(e.bonus):t().truck(e.bonus),tx,g.dockY+g.dockH*.2,true,P()?20:22);sfx("truck");api.burst(tx,g.dockY+40,"#fff3c4",16);
   }else if(e.type==="shiftClear"||e.type==="dayComplete"){
    card=e.type==="dayComplete"?{title:t().dayDone+" "+"★".repeat(e.stars)+"☆".repeat(3-e.stars),sub:"+"+e.bonus+(e.healed?" · "+t().heal:"")}
     :{title:t().clear(e.bonus),sub:e.healed?t().heal:""};
    sfx(e.type==="dayComplete"?"day":"shift");api.flash(.8);api.burst(g.w/2,g.h*.4,"#ffe58a",34);
    api.event("parcel_shift_clear",{shift:e.shift===undefined?5:e.shift+1,restoredLife:e.healed?1:0});
    if(e.type==="dayComplete")saveStars(e.stars);
   }else if(e.type==="shiftStart"){card=null;}
   else if(e.type==="hold")sfx("hold");
   else if(e.type==="sendNo"){if(!e.away)pop(t().needs,dockCenter(g,e.dock)[0],g.dockY-14,false,18);}
   else if(e.type==="shelfWait"){pop(t().waitTruck,g.shelf[0]+g.shelf[2]/2,g.shelf[1]-14,false,18);}
   else if(e.type==="danger"){sfx("tick");danger=.3;}
   else if(e.type==="over"){
    sfx("day");
    const st=s.stats;
    window.mwMiniStats=Object.assign(window.mwMiniStats||{},{delivered:st.delivered,streak:s.streak,maxStreak:st.maxStreak,misses:st.misses,
     express:st.express,gifts:st.wild,shifts:Math.min(s.shift,5),perfects:st.perfects,trucks:st.trucks,holds:st.holds,mystery:st.mystery,wild:st.wild,
     shiftReached:st.shiftReached,dayDone:s.dayDone?1:0,stars:s.stars,overtime:st.overtime,early:st.early});
    window.mwParcelResult={dayDone:s.dayDone,stars:s.stars,shift:st.shiftReached,delivered:st.delivered,perfects:st.perfects,trucks:st.trucks,early:st.early,overtime:st.overtime,seed:api.seed};
    api.finish(s.dayDone);
   }
  }
 }
 function saveStars(n){try{const k="pp-day-stars-"+api.seed,old=+(localStorage.getItem(k)||0);if(n>old)localStorage.setItem(k,String(n));}catch{}}
 function act(i,input){
  if(!sim||sim.state.phase!=="play")return;
  pressed=i;pressT=performance.now();
  const before=sim.state.events.length;
  if(i===3)sim.hold();else if(i>=10)sim.send(i-10);else sim.route(i);
  for(const e of sim.state.events.slice(before))if(e.type==="sort")e.input=input;
 }
 function hit(x,y){
  const g=G(),[sx,sy,sw,sh]=g.shelf;
  if(sim.cfg().trucks&&x>=sx-8&&x<=sx+sw+8&&y>=sy-8&&y<=sy+sh+8)return 3;
  if(sim.cfg().trucks)for(let i=0;i<3;i++){const [px,py0,pw,ph]=strip(g,i);if(x>=px-6&&x<=px+pw+6&&y>=py0-10&&y<=py0+ph+4)return 10+i;}
  const top=sim.cfg().trucks?g.dockY+(P()?70:52):g.dockY-14;
  if(y>=top)for(let i=0;i<3;i++){const [dx,dw]=g.docks[i];if(x>=dx-4&&x<=dx+dw+4)return i;}
  return -1;
 }
 return{
  init(){
   sim=HUB.createSim(api.seed);pops=[];fly=[];card=null;hint=0;lastScore=0;pressed=-1;
   window.mwMiniDelivered=0;
   window.mwMiniStats={delivered:0,streak:0,maxStreak:0,misses:0,clean5:0,clean10:0,express:0,gifts:0,shifts:0,perfects:0,trucks:0,holds:0,mystery:0,wild:0,shiftReached:1,dayDone:0,stars:0,overtime:0,early:0};
   api.info(zh()?"按颜色点装货口，或按 1、2、3":"Tap the matching dock, or press 1, 2, 3");
  },
  tick(dt){
   if(!sim)return;
   const s=sim.state;
   sim.step(dt);
   belt=(belt+dt*sim.speed()*(G().by1-G().by0))%44;
   handle(sim.take());
   if(s.score!==lastScore){api.add(s.score-lastScore);lastScore=s.score;}
   const m=window.mwMiniStats;if(m){m.delivered=s.stats.delivered;m.streak=s.streak;m.maxStreak=s.stats.maxStreak;m.misses=s.stats.misses;
    if(s.stats.delivered>=5&&s.stats.misses===0)m.clean5=1;if(s.stats.delivered>=10&&s.stats.misses===0)m.clean10=1;}
   for(const q of pops)q.life-=dt*1.1;pops=pops.filter(q=>q.life>0);
   for(const a of fly)a.t+=dt;fly=fly.filter(a=>a.t<a.dur);
   danger=Math.max(0,danger-dt);
   const n=Math.min(s.shift,4);
   api.info((zh()?"第 "+(n+1)+" 班 · 已分拣 ":"Shift "+(n+1)+" · sorted ")+s.stats.delivered+(zh()?" 件 · 完美 ":" · perfect ")+s.stats.perfects+(zh()?" · 退货 ":" · returns ")+s.returns+"/"+HUB.MAX_RETURNS);
  },
  draw,
  down(x,y){const i=hit(x,y);if(i>=0)act(i,"click");},
  key(k){
   const map={"1":0,"2":1,"3":2,ArrowLeft:0,ArrowDown:1,ArrowRight:2," ":3,h:3,H:3,q:10,w:11,e:12,Q:10,W:11,E:12};
   if(k in map)act(map[k],"keyboard");
  },
  get sim(){return sim;}
 };
}
function resultText(lang){
 const r=window.mwParcelResult;if(!r)return null;const zh=lang==="zh",stars="★".repeat(r.stars)+"☆".repeat(3-r.stars);
 const pct=r.delivered?Math.round(100*r.perfects/r.delivered):0;
 return zh?{kicker:r.dayDone?"今日完成":"退货堆满了",title:r.dayDone?"干得漂亮 "+stars:"止步第 "+r.shift+" 班",
   desc:"分拣 "+r.delivered+" 件 · 完美 "+pct+"% · 发车 "+r.trucks+" 辆"+(r.early?"（提前 "+r.early+" 辆）":"")+(r.dayDone?" · 加班 "+r.overtime+" 件":"")}
  :{kicker:r.dayDone?"DAY COMPLETE":"RETURNS PILE FULL",title:r.dayDone?"Great shift "+stars:"Stopped in shift "+r.shift+" of 5",
   desc:r.delivered+" sorted · "+pct+"% PERFECT · "+r.trucks+" trucks"+(r.early?" ("+r.early+" early)":"")+(r.dayDone?" · overtime "+r.overtime:"")};
}
HUB.createMode=createMode;HUB.resultText=resultText;HUB.TEXT=T;
})();
