/* Parcel Panic VIP: board renderer, input and feedback for the sorting-hub rules in parcel-hub.js.
   The original Parcel Panic art (background, lanes, docks, parcel boxes, header, lives, progress bar, feedback text) is drawn
   exactly as before; only positions and heights move. Everything new (trucks, SEND, the shelf, the PERFECT and reveal signs,
   kind words) is plain text in the original colours; the only shapes drawn are the original ones. Spaces where a real
   picture would help are left as art slots (see the comments at drawTruck and drawShelf). */
(()=>{"use strict";
const HUB=window.MWParcelHub;
const COL=["#47ddfc","#ffcb68","#fd79a8"],GREEN="#91efae";
// Telemetry kind values stay the original four.
const TK=k=>k==="fragile"||k==="heavy"?"normal":k;
const T={
 en:{shift:["MORNING SORT","LOADING BAY","EXPRESS RUSH","MYSTERY BOXES","EVENING PEAK"],ot:"OVERTIME",
  rule:["A parcel left alone lands in the dock under its lane. Tap the dock with the parcel's colour to send it there. Sort below the gold ×2 signs for PERFECT ×2. Warm-up: mistakes here cannot end your day.",
   kb=>"Full trucks drive off on their own. Tap SEND"+(kb?" (or Q W E)":"")+" to send one sooner: a fuller truck pays far more but is away longer. While a truck is out, park its parcels on the shelf. A green SEND means the road is clear. ORDERS on the bottom line pay extra when a truck meets them.",
   "Express parcels score triple, but a miss costs two chances.",
   "Mystery boxes show only a ? until they pass the white ? signs.",
   "WILD parcels fit any open truck. Use them to fill the truck that is nearly full.",
   "Overtime: points ×2 and the parcels keep speeding up."],
  dock:["CYAN","GOLD","PINK"],click:"CLICK",shiftOf:(n,m)=>"SHIFT "+n+"/"+m,returns:"RETURNS",flow:"FLOW",perfect:"PERFECT",
  kind:{normal:"PARCEL",express:"EXPRESS",mystery:"MYSTERY",wild:"WILD",fragile:"FRAGILE",heavy:"HEAVY"},any:"ANY",
  shelf:"SHELF",park:"TAP TO PARK",load:"TAP TO LOAD",wait:"TRUCK AWAY",keyShelf:"SPACE",keyTap:"TAP",keyLoad:"LOAD",keyWait:"WAIT",onlyAway:"Only while its truck is out",
  out:s=>"OUT "+s.toFixed(1)+"s",wrong:"WRONG DOCK",closed:"TRUCK AWAY!",drop:"MISSORTED",broken:"BROKEN",sorted:n=>n+" SORTED",
  truck:b=>"TRUCK OUT +"+b,clean:b=>"CLEAN TRUCK +"+b,clear:b=>"SHIFT CLEAR +"+b,heal:"RETURNS −1",
  tap:(n,kb)=>(kb?"PRESS ":"TAP ")+n+" · "+["CYAN","GOLD","PINK"][n-1],dayDone:"DAY COMPLETE",stars:n=>n+"/3 STARS",
  ready:"GET READY",waitTruck:"Truck not back yet",gold:"Sort below the gold ×2 signs for PERFECT ×2",
  keys:"KEYS 1 2 3 · SPACE SHELF · Q W E SEND",send:"SEND",needs:"Load 2 first",truckLoad:(l,c)=>"TRUCK "+l+"/"+c,truckOut:"TRUCK OUT",sendAt:"SEND AT 2+",mysteryLeft:v=>"? "+v.toFixed(1)+"s",road:"SEND turns green when the road is clear",
  early:b=>"SENT EARLY +"+b},
 zh:{shift:["早班分拣","装车时间","加急高峰","盲盒到货","晚高峰"],ot:"加班",
  rule:["包裹没人管，就会落进它所在通道的装货口。点和包裹同色的装货口，把它送过去。包裹过了两侧金色「×2」标记再分拣，记「完美」，得分翻倍。这是热身班，出错也不会让你提前收工。",
   kb=>"货车装满会自动发车。点「发车」"+(kb?"（或按 Q W E）":"")+"可以提前发车：装得越满赚得越多，但出车也越久。车不在时，先把它的包裹放上暂存架。「发车」变绿，说明路上空了。底部的「订单」：发车时满足条件就有额外奖励。",
   "加急件得分三倍，但送错会扣两次机会。",
   "盲盒一开始只显示一个「?」，经过白色「?」标记才显出颜色。",
   "万能件能装进任何一辆在场的货车，拿它把快装满的那辆补满。",
   "加班时间：得分翻倍，包裹越来越快。"],
  dock:["青色","黄色","粉色"],click:"点击",shiftOf:(n,m)=>"第 "+n+"/"+m+" 班",returns:"退货",flow:"连击",perfect:"完美",
  kind:{normal:"包裹",express:"加急",mystery:"盲盒",wild:"万能",fragile:"易碎",heavy:"重件"},any:"任意",
  shelf:"暂存架",park:"点这里暂存",load:"点这里装车",wait:"车还没回来",keyShelf:"空格",keyTap:"点按",keyLoad:"装车",keyWait:"等车",onlyAway:"车不在时才能暂存",
  out:s=>"发车中 "+s.toFixed(1)+" 秒",wrong:"送错了",closed:"车不在！",drop:"落错口了",broken:"摔坏了",sorted:n=>"已分拣 "+n+" 件",
  truck:b=>"发车 +"+b,clean:b=>"整车完美 +"+b,clear:b=>"本班完成 +"+b,heal:"退货 −1",
  tap:(n,kb)=>(kb?"按 ":"点 ")+n+" 号口 · "+["青色","黄色","粉色"][n-1],dayDone:"今天的活干完了",stars:n=>n+"/3 星",
  ready:"准备开工",waitTruck:"车还没回来",gold:"包裹过了金色「×2」标记再分拣，得分翻倍",
  keys:"键盘 1 2 3 · 空格暂存 · Q W E 发车",send:"发车",needs:"先装 2 件",truckLoad:(l,c)=>"卡车 "+l+"/"+c,truckOut:"卡车出车中",sendAt:"满 2 件可发车",mysteryLeft:v=>"? "+v.toFixed(1)+" 秒",road:"路上空了，「发车」会变绿",
  early:b=>"提前发车 +"+b}};
// Original palettes: phones use the portrait board's, desktop the landscape board's.
const PAL_P={panel:"#342b56",edge:"#a98eaf",text:"#f6eeff",sub:"#ddcee9",dead:"#735c83",track:"#796b86",ink:"#24364c",ink2:"#24364c",
 bottom:"#fff1b9",good:"#b4ffdc",bad:"#ffc4d2",wait:"#f6edff",laneFill:"1e",laneHot:"50",dockFill:"48",glow:"54",pop:22};
const PAL_D={panel:"#213c63",edge:"#557497",text:"#f2f5ff",sub:"#f6e4b4",dead:"#59718d",track:"#54708c",ink:"#223652",ink2:"#243755",
 bottom:"#e8efff",good:"#a6f5c5",bad:"#ff9aad",wait:"#e6f0ff",laneFill:"19",laneHot:"56",dockFill:"46",glow:"4e",pop:26};
function createMode(api){
 let sim=null,pops=[],lastScore=0,played=0,card=null,pressed=-1,pressT=0,choiceRef=null,choiceAt=0;
 // A new perk card ignores input for a moment, so a tap or key meant for the last parcel does not pick a card.
 const choiceReady=()=>{const ch=sim.state.choice;if(ch!==choiceRef){choiceRef=ch;choiceAt=performance.now();}return performance.now()-choiceAt>450;};
 const zh=()=>window.MorrowwishI18n?.get?.()==="zh"||document.documentElement.lang.startsWith("zh");
 const t=()=>zh()?T.zh:T.en;
 const P=()=>typeof portrait!=="undefined"&&portrait;
 const kb=()=>!matchMedia?.("(pointer:coarse)")?.matches;
 const rule=n=>{const r=t().rule[n];return typeof r==="function"?r(kb()):r;};
 const pal=()=>P()?PAL_P:PAL_D;
 // Original geometry (lane centres and widths, dock boxes, parcel boxes); the lanes are shorter to leave room for the truck
 // text.
 const G=()=>P()
  ?{w:540,h:960,lane:i=>100+i*170,lw:144,lr:17,laneTop:194,laneBot:800,dw:146,dh:118,dr:15,cuts:[185,355],marks:[14,185,355,526],
    shelf:[30,108,480,78],sendY:806,sendH:46,truckText:[834,872],bottomY:942,bottomSize:17,
    header:[30,18,480,61,15],line1:[270,43,20],line2:[270,67,13],lives:[36,95,17],bar:[112,84,316,7,4],
    parcel:{w:78,h:68,r:12,inner:[-25,-19,50,35,6],ky:-8,ks:11,wy:15,ws:16,glow:59},num:[46,30],label:[80,17]}
  :{w:960,h:720,lane:i=>190+i*290,lw:216,lr:20,laneTop:98,laneBot:549,dw:198,dh:113,dr:15,cuts:[335,625],marks:[41,335,625,919],
    shelf:[758,4,198,90],sendY:556,sendH:38,truckText:[582,620],bottomY:698,bottomSize:14,
    header:[206,12,548,60,15],line1:[480,35,18],line2:[480,55,14],lives:[34,38,22],bar:[323,81,314,9,5],
    parcel:{w:104,h:78,r:15,inner:[-30,-20,60,40,7],ky:-2,ks:13,wy:18,ws:20,glow:64},num:[35,29],label:[71,20],click:[95,13]};
 const dockTop=g=>g.laneBot-g.dh;
 const py=(g,p)=>{const a=g.laneTop+50,b=dockTop(g)-16;return a+p*(b-a);};
 const dockCenter=(g,i)=>[g.lane(i),dockTop(g)+g.dh/2];
 const sendBox=(g,i)=>[g.lane(i)-g.dw/2,g.sendY,g.dw,g.sendH];
 const sfx=k=>{window.MorrowwishAudio?.parcel?window.MorrowwishAudio.parcel(k):api.tone({sort:520,perfect:780,wrong:200,drop:170,hold:430,truck:330,shift:660,day:880,tick:990}[k]||400);};
 function pop(text,x,y,good){pops.push({text,x,y,good,life:1});if(pops.length>6)pops.shift();}
 // VIP upgrade mods (each in its own file) register in HUB.MODS as {id, sim:(sim,ctx)=>hooks, board:{draw, bottom, handle, hit}}.
 // Board hooks get one context object; L picks the en/zh string from {en,zh} (or returns a plain string).
 const MODS=()=>HUB.MODS||[],L=o=>o==null?"":typeof o==="string"?o:typeof o==="function"?o(zh()):zh()?o.zh:o.en;
 const mctx=()=>({g:G(),s:sim.state,sim,P:P(),pl:pal(),zh:zh(),kb:kb(),txt,wrap,pop,L,COL,api,py:p=>py(G(),p),dockTop:()=>dockTop(G())});
 const modCall=(k,...a)=>{const out=[];for(const m of MODS())if(m.board&&m.board[k]){try{out.push(m.board[k](mctx(),...a));}catch(e){console.error(m.id,k,e);}}return out;};
 function wrap(str,maxW,size){
  c.font="800 "+size+"px system-ui,Segoe UI,sans-serif";const out=[];let line="";
  const parts=zh()?[...str]:str.split(" ").map((w,i)=>(i?" ":"")+w);
  // Chinese line breaking: closing punctuation never starts a line, an opening bracket never ends one.
  const closeP="，。、；：！？」）》…",openP="「（《";
  for(const part of parts){const next=line+part;
   if(c.measureText(next).width>maxW&&line&&!closeP.includes(part)){let carry="";while(line&&openP.includes(line.at(-1))){carry=line.at(-1)+carry;line=line.slice(0,-1);}
    out.push(line.trim());line=(carry+part).trimStart();}else line=next;}
  if(line)out.push(line.trim());return out;
 }
 // The original parcel box, always in its own dock colour as the public game draws it: colour fill, light inner panel,
 // kind label and colour word (a wild parcel says ANY). A mystery parcel has no box until it reveals, because its colour
 // is the secret and the box must not be recoloured: until then it is plain text, its kind word and a large "?".
 function drawParcel(g,p,x,y,front){
  const q=g.parcel,pl=pal();
  // The next parcel to sort is marked by its text, not a glow: a much larger "?" and kind word (size is the cue) in the main text colour;
  // the others stay smaller in the muted secondary colour. (Green already means "road clear" and score pops, gold the kind labels.)
  if(p.kind==="mystery"&&!p.revealed){const c2=front?pl.text:pl.sub,ks=front?Math.round(q.ks*1.45):q.ks;
   txt(x,y-q.h/2+ks*.5,t().kind.mystery,ks,c2);txt(x,y+12,"?",Math.round(q.h*(front?.8:.45)),c2);return;}
  const col=COL[p.color];
  if(front)glow(x,y,q.glow,col+pl.glow);
  box(x-q.w/2,y-q.h/2,q.w,q.h,col,q.r,p.kind==="normal"?(P()?"#ffffffae":"#ffffffa0"):"#fff1ae");
  box(x+q.inner[0],y+q.inner[1],q.inner[2],q.inner[3],P()?"#ffffff44":"#ffffff55",q.inner[4]);
  txt(x,y+q.ky,t().kind[p.kind]||t().kind.normal,q.ks,pl.ink);
  txt(x,y+q.wy,p.kind==="wild"?t().any:t().dock[p.color],q.ws,pl.ink2);
 }
 // Phones only: the parcel's kind as a larger word beside it (text only, no drawn badge or icon), in the original
 // special-parcel gold; the parcel's own small label is left as it was. Above the parcel, or below it near the top of the lane.
 function drawKindLabel(g,p,x,y){
  const q=g.parcel,h=36;
  let cy=y-q.h/2-h/2-6;if(cy-h/2<g.laneTop+2)cy=y+q.h/2+h/2+6;
  txt(x,cy+1,t().kind[p.kind],22,"#fff1ae");
 }
 function drawLane(g,i){
  const x=g.lane(i),col=COL[i],pl=pal(),hot=pressed===i&&performance.now()-pressT<160,dt=dockTop(g);
  box(x-g.lw/2,g.laneTop,g.lw,g.laneBot-g.laneTop,col+(hot?pl.laneHot:pl.laneFill),g.lr,P()?col+"ae":hot?col:col+"79");
  if(P())for(let y=g.laneTop+60;y<dt-10;y+=50)line(x-50,y,x+50,y,col+"23",2);
  else for(let y=g.laneTop+38;y<dt-17;y+=43)line(x-88,y,x+88,y,col+"24",2);
  box(x-g.dw/2,dt,g.dw,g.dh+(P()?-1:0),col+pl.dockFill,g.dr,col);
  txt(x,dt+g.num[0],String(i+1),g.num[1],"#ffffff");
  txt(x,dt+g.label[0],t().dock[i],g.label[1],col);
  if(g.click)txt(x,dt+g.click[0],t().click,g.click[1],"#e8efff");
 }
 // Trucks, as plain text under each dock (no drawn card, bar or cells): "TRUCK 3/6" and "SEND +36", or "TRUCK OUT" and
 // "OUT 1.5s". The text sits in the dock's SEND target. Art slot: a truck picture for this space is written up in the
 // task's image prompts (target src/vip-games/parcel-panic/_shared/art/truck-<cyan|gold|pink>-<idle|away>.png).
 function drawTruck(g,i,s){
  const x=g.lane(i),col=COL[i],pl=pal(),tr=s.trucks[i],away=tr.away>0;
  if(!tr.cap)return; // no truck yet (the break before the first truck shift)
  const ready=!away&&tr.load>=HUB.MIN_SEND,sent=pressed===10+i&&performance.now()-pressT<160;
  const road=ready&&s.shift===1&&sim.clearRoad(i),[y1,y2]=g.truckText;
  txt(x,y1,away?t().truckOut:t().truckLoad(tr.load,tr.cap),P()?20:18,away?pl.sub:col);
  const key=kb()?"QWE"[i]+" · ":"";
  // Not ready yet: say when it can go, in the readable secondary colour (the muted one was too faint on the board).
  txt(x,y2,away?t().out(tr.away):key+(ready?t().send+" +"+sim.pay(tr):t().sendAt),P()?18:16,away||!ready?pl.sub:sent?col:road?GREEN:"#ffffff");
 }
 // The one-slot shelf, as plain text (no drawn panel or empty-slot frame); a parked parcel is the original parcel box.
 // Art slot: a shelf picture for this space is written up in the image prompts (target .../_shared/art/shelf.png).
 function drawShelf(g,s){
  const [x,y,w,h]=g.shelf,pl=pal(),held=s.shelf,tr=held&&held.kind!=="wild"?s.trucks[held.color]:null,blocked=tr&&tr.away>0;
  if(held)drawParcel(g,held,x+w-(P()?50:60),y+h/2,false);
  if(P()){txt(x+22,y+27,t().shelf,20,pl.text,"left");txt(x+22,y+55,held?(blocked?t().wait:t().load):t().park,17,held&&!blocked?pl.good:pl.sub,"left");}
  else{const k=!kb();txt(x+42,y+32,t().shelf,14,pl.text);txt(x+42,y+58,held?(blocked?t().keyWait:t().keyLoad):k?t().keyTap:t().keyShelf,13,held&&!blocked?pl.good:pl.sub);}
 }
 function hud(g,s){
  const cfg=sim.cfg(),pl=pal(),n=Math.min(s.shift,4),inOT=s.shift>=HUB.SHIFTS.length,[hx,hy,hw,hh,hr]=g.header;
  box(hx,hy,hw,hh,pl.panel,hr,pl.edge);
  const done=s.phase==="play"?s.inShift:0;
  const l1=inOT?t().ot+" · "+t().sorted(s.stats.overtime):t().shiftOf(n+1,HUB.SHIFTS.length)+" · "+t().shift[n]+" · "+done+"/"+cfg.quota;
  txt(g.line1[0],g.line1[1],l1,g.line1[2],pl.text);
  txt(g.line2[0],g.line2[1],t().flow+" ×"+sim.flow()+" · "+t().returns+" "+s.returns+"/"+sim.maxReturns(),g.line2[2],pl.sub);
  const [lx,ly,ld]=g.lives;
  // Perks can raise the limit: one original circle per return, moved closer (and a little smaller, size only) when more
  // than fit before the timer bar (phone) or the header panel (desktop), so every miss still empties one circle.
  const mr=sim.maxReturns(),room=(P()?g.bar[0]-8:g.header[0]-10)-lx,sp=mr>1?Math.min(ld,room/(mr-1)):ld,rad=Math.min(7,sp/2-.5);
  for(let k=0;k<mr;k++)circ(lx+k*sp,ly,rad,k<mr-s.returns?"#ff859c":pl.dead);
  const f=sim.front(),[bx,by,bw,bh,br]=g.bar;
  // The original timer bar in the parcel's colour. An unrevealed mystery parcel has no colour to show, so the empty track
  // carries its time left as text instead ("? 1.4s").
  if(f&&s.phase==="play"){box(bx,by,bw,bh,pl.track,br);
   if(f.kind!=="mystery"||f.revealed)box(bx,by,bw*Math.max(0,1-f.p),bh,COL[f.color],br);
   else txt(bx+bw/2,by+bh/2,t().mysteryLeft(Math.max(0,1-f.p)/sim.speed()),P()?12:13,pl.text);}
 }
 // Text signs in the gaps between lanes (no drawn bars): gold "×2" where the PERFECT stretch starts, a white "?" where
 // mystery boxes reveal their colour.
 function marks(g,s,cfg){
  const y0=py(g,sim.tune("perfect",HUB.PERFECT,{kind:"normal",p:0}))-g.parcel.h/2,size=P()?18:16;
  for(const mx of g.marks)txt(mx,y0,"×2",size,COL[1]);
  if(cfg.mystery||s.shift>=3){const ry=py(g,sim.tune("reveal",HUB.REVEAL,{kind:"mystery",p:0}));for(const mx of g.marks)txt(mx,ry,"?",size+2,"#ffffff");}
 }
 function draw(){
  if(!sim)return;
  const g=G(),s=sim.state,cfg=sim.cfg(),pl=pal();
  if(P()){const gr=c.createLinearGradient(0,0,0,960);gr.addColorStop(0,"#4b3967");gr.addColorStop(1,"#795978");c.fillStyle=gr;c.fillRect(0,0,540,960);}
  else bg("#182b49","#283f61");
  for(let i=0;i<3;i++)drawLane(g,i);
  hud(g,s);
  marks(g,s,cfg);
  const f=sim.front();
  for(const p of [...s.parcels].sort((a,b)=>a.p-b.p))drawParcel(g,p,g.lane(p.chute),py(g,p.p),p===f);
  if(P())for(const p of s.parcels)if(p.kind!=="normal")drawKindLabel(g,p,g.lane(p.chute),py(g,p.p));
  if(cfg.trucks){drawShelf(g,s);for(let i=0;i<3;i++)drawTruck(g,i,s);}
  modCall("draw");
  // Bottom line: first-minute coaching, then the key list for keyboard players.
  let tip="";
  if(s.phase==="play"&&f&&s.shift===0&&played<3)tip=t().tap(f.color+1,kb());
  else if(s.phase==="play"&&s.shift===0&&s.inShift<7)tip=t().gold;
  else if(s.phase==="play"&&s.shift===1&&s.inShift<6)tip=t().road;
  else if(s.phase==="play"&&(tip=modCall("bottom").find(Boolean)||""));
  else if(kb()&&!P()&&s.phase==="play")tip=t().keys;
  if(tip)txt(g.w/2,g.bottomY,tip,g.bottomSize,pl.bottom);
  for(const q of pops){c.font="800 "+pl.pop+"px system-ui,Segoe UI,sans-serif";const hw=c.measureText(q.text).width/2+10,x=Math.max(hw,Math.min(g.w-hw,q.x));
   txt(x,q.y-(1-q.life)*27,q.text,pl.pop,q.good?pl.good:pl.bad);}
  if(s.phase!=="play"&&s.phase!=="over")breakText(g,s);
 }
 // Between shifts: the original "next parcel incoming" text style, no panel over the lanes.
 // A mod's break choice (sim.state.choice = {id, title, options:[{title, desc}], pick(i)}): one text row per option, each a
 // tap zone across the board (keys 1, 2, 3). Text only, in the original break-text colours.
 function choiceRows(g){const ch=sim.state.choice,n=ch.options.length,top=g.laneTop+(P()?70:56),h=(dockTop(g)-top-10)/n;
  return ch.options.map((o,i)=>[top+i*h,top+(i+1)*h]);}
 function drawChoice(g,s){
  const pl=pal(),ch=s.choice,rows=choiceRows(g);
  txt(g.w/2,g.laneTop+(P()?28:22),L(ch.title),P()?24:26,pl.good);
  ch.options.forEach((o,i)=>{const [y0,y1]=rows[i],cy=(y0+y1)/2,w=g.w-(P()?70:300);
   if(i)txt(g.w/2,y0,"·  ·  ·",14,pl.dead);
   txt(g.w/2,cy-14,(kb()?(i+1)+" · ":"")+L(o.title),P()?22:22,pl.text);
   wrap(L(o.desc),w,P()?16:17).slice(0,2).forEach((l,j)=>txt(g.w/2,cy+14+j*22,l,P()?16:17,pl.wait));});
 }
 function breakText(g,s){
  if(s.choice&&s.phase==="break")return drawChoice(g,s);
  const pl=pal(),next=Math.min(s.shift,HUB.SHIFTS.length),mid=(g.laneTop+dockTop(g))/2,w=g.w-(P()?80:300);
  const lines=wrap(rule(next),w,P()?17:19);let y=mid-(lines.length*26+90)/2;
  // Built every frame so a language switch during the pause repaints it.
  const title=!card?t().ready:card.day?t().dayDone+" · "+t().stars(card.stars):t().clear(card.bonus);
  const sub=!card?"":card.day?"+"+card.bonus+(card.healed?" · "+t().heal:""):card.healed?t().heal:"";
  txt(g.w/2,y,title,P()?26:30,pl.good);y+=36;
  if(sub){txt(g.w/2,y,sub,P()?17:19,pl.good);y+=30;}
  txt(g.w/2,y,next>=HUB.SHIFTS.length?t().ot:t().shiftOf(next+1,HUB.SHIFTS.length)+" · "+t().shift[next],P()?20:22,pl.text);y+=36;
  for(const l of lines){txt(g.w/2,y,l,P()?17:19,pl.wait);y+=P()?25:27;}
 }
 function handle(events){
  const g=G(),s=sim.state,dt=dockTop(g);
  for(const e of events){
   modCall("handle",e);
   if(e.type==="bonus"){pop((L(e.label)||"+")+" +"+e.amount,e.dock>=0?g.lane(e.dock):g.w/2,e.dock>=0?g.truckText[1]+40:(g.laneTop+dt)/2,true);sfx("shift");continue;}
   if(e.type==="sort"){
    const [tx,ty]=dockCenter(g,e.dock);
    pop((e.perfect?t().perfect+" ":"")+"+"+e.gain,tx,dt-22,true);
    // Only the original effects: the sort burst (15 sparks cycling the original six colours) and the flash every fourth in a row.
    api.burst(tx,ty,colors[e.streak%6],15);if(e.streak%4===0)api.flash(.7);sfx(e.perfect?"perfect":"sort");api.vibrate(8);if(!e.auto)played++;
    window.mwMiniDelivered=s.stats.delivered;
    // Analytics count only parcels the player sorted; self-landed parcels are not player input.
    if(!e.auto){api.event("parcel_sorted",{input:e.input||"click",color:e.dock,delivered:e.delivered,kind:TK(e.kind),shift:Math.min(e.shift,4)+1});
     if(played===10)api.event("parcel_ten_sorted");
     if(e.streak%4===0)api.event("combo",{combo:e.streak});}
   }else if(e.type==="miss"){
    const x=e.dock>=0?g.lane(e.dock):g.w/2;
    pop(e.cause==="wrong"?t().wrong:e.cause==="closed"?t().closed:e.cause==="break"?t().broken:t().drop,x,dt-22,false);
    api.burst(x,dt,"#f67f97",13);api.shake(8);api.vibrate(26);sfx(e.cause==="drop"?"drop":"wrong");
    // Telemetry keeps its existing values: a broken parcel counts as a timeout, and the new kinds report as normal.
    api.event("parcel_missed",{cause:e.cause==="wrong"?"wrong_lane":e.cause==="drop"||e.cause==="break"?"timeout":"truck_away",color:e.color,kind:TK(e.kind)});
   }else if(e.type==="truck"){
    pop(e.early?t().early(e.bonus):e.clean?t().clean(e.bonus):t().truck(e.bonus),g.lane(e.dock),g.truckText[1]+40,true);sfx("truck");
   }else if(e.type==="shiftClear"||e.type==="dayComplete"){
    card={day:e.type==="dayComplete",stars:e.stars,bonus:e.bonus,healed:e.healed};
    sfx(e.type==="dayComplete"?"day":"shift");
    api.event("parcel_shift_clear",{shift:e.shift===undefined?5:e.shift+1,restoredLife:e.healed?1:0});
    if(e.type==="dayComplete")saveStars(e.stars);
   }else if(e.type==="shiftStart"){card=null;}
   else if(e.type==="hold")sfx("hold");
   else if(e.type==="spawn")api.event("parcel_spawned",{kind:TK(e.kind),color:e.color});
   else if(e.type==="shelfNo")pop(t().onlyAway,g.shelf[0]+g.shelf[2]/2,g.shelf[1]+g.shelf[3]+16,false);
   else if(e.type==="sendNo"){if(!e.away)pop(t().needs,g.lane(e.dock),g.truckText[1]+40,false);}
   else if(e.type==="shelfWait"){pop(t().waitTruck,g.shelf[0]+g.shelf[2]/2,g.shelf[1]+g.shelf[3]+16,false);}
   else if(e.type==="danger"){sfx("tick");}
   else if(e.type==="over"){
    sfx("over");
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
 // Tap zones for the shelf and each SEND, in canvas px, sized so each is at least 44 CSS px tall at the board's drawn
 // scale. The shelf: on phones the whole band from the header down to the lanes (174 px); on the landscape board its
 // corner box, reaching down as far as 44 CSS px needs (on a very small board that is the top few pixels of lane 3's
 // column, inside the shelf's own width). SEND: the two truck lines under a dock, from halfway across the gap under the
 // dock (so a tap on the dock box still sorts) down to the board's bottom edge, or further if 44 CSS px needs it.
 function zones(g){
  const [sx,sy,sw,sh]=g.shelf,min=44/((cv.getBoundingClientRect().height||cv.height)/cv.height);
  const s0=P()?18:sy-6,s1=Math.max(P()?g.laneTop-2:sy+sh+6,s0+min);
  return{shelf:[sx-6,s0,sx+sw+6,s1],send:[0,1,2].map(i=>{const [px,py0,pw]=sendBox(g,i),y0=(g.laneBot+py0)/2;return[px-6,y0,px+pw+6,Math.max(g.h,y0+min)];})};
 }
 function hit(x,y){
  const g=G(),trucks=sim.cfg().trucks,z=zones(g),inz=r=>x>=r[0]&&x<=r[2]&&y>=r[1]&&y<=r[3];
  const mh=modCall("hit",x,y).find(v=>v!=null&&v!==false);if(mh!=null)return mh;
  if(trucks&&inz(z.shelf))return 3;
  if(trucks)for(let i=0;i<3;i++)if(inz(z.send[i]))return 10+i;
  // Anywhere else in a lane column (lane or dock box) routes to that dock, as the original lanes did.
  if(y>=g.laneTop-6)return x<g.cuts[0]?0:x<g.cuts[1]?1:2;
  return -1;
 }
 return{
  init(){
   sim=HUB.createSim(api.seed,{mods:MODS().map(m=>m.sim).filter(Boolean),level:HUB.career?.level?.(),seed:api.seed});pops=[];card=null;played=0;lastScore=0;pressed=-1;
   window.mwMiniDelivered=0;
   window.mwMiniStats={delivered:0,streak:0,maxStreak:0,misses:0,clean5:0,clean10:0,express:0,gifts:0,shifts:0,perfects:0,trucks:0,holds:0,mystery:0,wild:0,shiftReached:1,dayDone:0,stars:0,overtime:0,early:0};
   api.info(zh()?"按颜色点装货口，或按 1、2、3":"Tap the matching dock, or press 1, 2, 3");
  },
  tick(dt){
   if(!sim)return;
   const s=sim.state;
   sim.step(dt);
   const ev=sim.take();
   if(s.score!==lastScore){api.add(s.score-lastScore);lastScore=s.score;}
   handle(ev);if(s.choice)choiceReady();
   const m=window.mwMiniStats;if(m){m.delivered=s.stats.delivered;m.streak=s.streak;m.maxStreak=s.stats.maxStreak;m.misses=s.stats.misses;
    if(s.stats.delivered>=5&&s.stats.misses===0)m.clean5=1;if(s.stats.delivered>=10&&s.stats.misses===0)m.clean10=1;}
   for(const q of pops)q.life-=dt*1.1;pops=pops.filter(q=>q.life>0);
   const n=Math.min(s.shift,4);
   api.info((zh()?"第 "+(n+1)+" 班 · 已分拣 ":"Shift "+(n+1)+" · sorted ")+s.stats.delivered+(zh()?" 件 · 完美 ":" · perfect ")+s.stats.perfects+(zh()?" · 退货 ":" · returns ")+s.returns+"/"+sim.maxReturns());
  },
  draw,
  down(x,y){if(sim&&sim.state.choice&&sim.state.phase==="break"){if(!choiceReady())return;const g=G(),i=choiceRows(g).findIndex(([a,b])=>y>=a&&y<b);if(i>=0)sim.choose(i);return;}
   const i=hit(x,y);if(typeof i==="function")i();else if(i>=0)act(i,"click");},
  key(k){
   const map={"1":0,"2":1,"3":2,ArrowLeft:0,ArrowDown:1,ArrowRight:2," ":3,h:3,H:3,q:10,w:11,e:12,Q:10,W:11,E:12};
   if(sim&&sim.state.choice&&sim.state.phase==="break"){if(choiceReady()&&"123".includes(k))sim.choose(+k-1);return;}
   for(const r of modCall("key",k))if(r)return;
   if(k in map)act(map[k],"keyboard");
  },
  get sim(){return sim;},
  // Tap points in canvas pixels, for the play tests.
  get layout(){const g=G();return{w:g.w,h:g.h,dock:[0,1,2].map(i=>dockCenter(g,i)),shelf:[g.shelf[0]+g.shelf[2]/2,g.shelf[1]+g.shelf[3]/2],send:[0,1,2].map(i=>{const b=sendBox(g,i);return[b[0]+b[2]/2,b[1]+b[3]/2];}),zones:zones(g),choice:sim.state.choice&&sim.state.phase==="break"?choiceRows(g).map(([a,b])=>[g.w/2,(a+b)/2]):null};}
 };
}
function resultText(lang){
 const r=window.mwParcelResult;if(!r)return null;const zh=lang==="zh",stars=T[zh?"zh":"en"].stars(r.stars);
 const pct=r.delivered?Math.round(100*r.perfects/r.delivered):0;
 const out=zh?{kicker:r.dayDone?"今日完成":"退货堆满了",title:r.dayDone?"干得漂亮 · "+stars:"止步第 "+r.shift+" 班",
   desc:"分拣 "+r.delivered+" 件 · 完美 "+pct+"% · 发车 "+r.trucks+" 辆"+(r.early?"（提前 "+r.early+" 辆）":"")+(r.dayDone?" · 加班 "+r.overtime+" 件":"")}
  :{kicker:r.dayDone?"DAY COMPLETE":"RETURNS PILE FULL",title:r.dayDone?"Great shift · "+stars:"Stopped in shift "+r.shift+" of 5",
   desc:r.delivered+" sorted · "+pct+"% PERFECT · "+r.trucks+" trucks"+(r.early?" ("+r.early+" early)":"")+(r.dayDone?" · overtime "+r.overtime:"")};
 // Upgrades add short clauses (career XP, orders, perks): HUB.RESULT_EXTRA is a list of (lang, result) -> string.
 const extra=(HUB.RESULT_EXTRA||[]).map(f=>{try{return f(lang,r);}catch{return "";}}).filter(Boolean);
 if(extra.length)out.desc+=" · "+extra.join(" · ");
 return out;

}
HUB.createMode=createMode;HUB.resultText=resultText;HUB.TEXT=T;HUB.RESULT_EXTRA=HUB.RESULT_EXTRA||[];
})();
