
"use strict";
const cv=document.getElementById("game"),c=cv.getContext("2d"),GAME=document.body.dataset.game;
const W=960,H=540,TAU=Math.PI*2,colors=["#47ddfc","#ffcb68","#fd79a8","#91efae","#ad95ff","#ff965a"];
const rand=(a,b)=>a+Math.random()*(b-a),rnd=n=>Math.floor(Math.random()*n),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const dist=(x,y,X,Y)=>Math.hypot(x-X,y-Y);
function box(x,y,w,h,color,r=12,stroke){c.fillStyle=color;c.beginPath();c.roundRect(x,y,Math.max(0,w),Math.max(0,h),r);c.fill();if(stroke){c.lineWidth=2;c.strokeStyle=stroke;c.stroke();}}
function circ(x,y,r,color){c.beginPath();c.arc(x,y,r,0,TAU);c.fillStyle=color;c.fill();}
function line(x,y,X,Y,color="#fff",wid=3){c.strokeStyle=color;c.lineWidth=wid;c.lineCap="round";c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke();}
// The parcel backdrop (drawn before a mode paints, e.g. the first Classic frame) speaks the page language: no English flash in zh.
const ZH_TXT={"CYAN":"青色","GOLD":"黄色","PINK":"粉色","C":"青","G":"黄","P":"粉","MATCH COLORS · DRAG TO DOCKS":"同色配对 · 送进车位","DRAG PACKAGES INTO MATCHING DOCKS":"把包裹送进同色车位"};
const zhTxt=s=>{if(GAME!=="parcel-panic"||!(document.documentElement.lang||"").toLowerCase().startsWith("zh"))return s;const m=/^DOCK (\d)$/.exec(s);return m?m[1]+" 号车位":ZH_TXT[s]||s;};
function txt(x,y,str,size=20,color="#eff7ff",align="center",weight=800){str=zhTxt(str);c.fillStyle=color;c.textAlign=align;c.textBaseline="middle";c.font=weight+" "+size+"px system-ui,Segoe UI,sans-serif";c.fillText(str,x,y);}
function bg(a="#09172d",b="#112b4d"){const palette=({["flip-dash"]:["#3e3157","#7b4e79"],["parcel-panic"]:["#4d355c","#805565"]})[GAME];if(palette){a=palette[0];b=palette[1];}const stageH=GAME==="parcel-panic"?cv.height:H;const g=c.createLinearGradient(0,0,0,stageH);g.addColorStop(0,a);g.addColorStop(1,b);c.fillStyle=g;c.fillRect(0,0,W,stageH);for(let i=0;i<25;i++){circ((i*167+53)%960,(i*131+27)%540,1+(i%3), "#ffffff12");}}
function glow(x,y,r,color){const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,"transparent");c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);}
let score=0,level=1,running=false,mode=null,last=performance.now(),elapsed=0,portrait=false;
// Match the orientation chosen at fullscreen entry, not device rotation events.
// The immersive controller owns the orientation snapshot for this play session.
function setArcadePortrait(next){
 // Fullscreen controller and renderer must share one canvas orientation.
 // On iOS a stale 960x540 backing canvas displayed as 9:16 clips the right
 // half of both minigames. Check intrinsic pixels as well as the flag.
 const w=next?540:960,h=next?960:(GAME==="parcel-panic"?720:540);
 if(portrait===next&&cv.width===w&&cv.height===h)return;
 portrait=next;cv.width=w;cv.height=h;
}
// Portrait phones get the upright 540x960 board in the page too, not only in fullscreen.
function inlinePortrait(){
 const on=!document.documentElement.classList.contains("mw-mini-fullscreen-on")&&window.innerWidth<=640&&window.innerHeight>window.innerWidth*1.2;
 document.documentElement.classList.toggle("pp-inline-portrait",on);return on;
}
function syncCanvasViewport(){
 const next=document.documentElement.classList.contains("mw-mini-fullscreen-on")&&
  !!document.querySelector(".mw-mini-arcade-frame.mw-mini-portrait");
 setArcadePortrait(next||inlinePortrait());
}
window.MorrowwishArcadeViewport={setPortrait:p=>setArcadePortrait(p||inlinePortrait()),sync:syncCanvasViewport,
 get state(){return {portrait,width:cv.width,height:cv.height}}};
window.addEventListener("morrowwish-mini-viewport-change",syncCanvasViewport);
window.addEventListener("resize",syncCanvasViewport);
const over=document.getElementById("overlay"),overTitle=document.getElementById("overlay-title"),overDesc=document.getElementById("overlay-desc"),goBtn=document.getElementById("play-btn");
function track(name,data){try{const k="arcade-metrics-"+GAME,m=JSON.parse(localStorage.getItem(k)||"{}");m[name]=(m[name]||0)+1;m.last=Date.now();localStorage.setItem(k,JSON.stringify(m));if(!window.MWGamePix&&typeof window.va==="function")window.va("event",{name:"arcade_"+name,game:GAME,...(data||{})});}catch(e){}}
function add(n){score+=n;document.getElementById("score").textContent=Math.floor(score);const k="arcade-high-"+GAME,h=+(localStorage.getItem(k)||0);if(score>h){localStorage.setItem(k,String(Math.floor(score)));document.getElementById("best").textContent=Math.floor(score);}}
function info(s){document.getElementById("status").textContent=s;}
function start(){window.MWGamePix?.start();score=0;level=1;elapsed=0;document.getElementById("score").textContent="0";mode.init(level);running=true;over.hidden=true;track("start");}
function finish(w,msg,next=false){if(!running)return;running=false;track(w?"level_complete":"game_over",{level});over.hidden=false;document.getElementById("overlay-kicker").textContent=w?"LEVEL COMPLETE":"GAME OVER";overTitle.textContent=w?"Nice work!":"One more try?";overDesc.textContent=msg+"  •  Score: "+Math.floor(score);goBtn.textContent=next?"NEXT LEVEL":"PLAY AGAIN";goBtn.onclick=()=>{if(next){level++;elapsed=0;mode.init(level);running=true;over.hidden=true;track("level_start",{level});}else start();};}
function showInfo(){over.hidden=false;document.getElementById("overlay-kicker").textContent="HOW TO PLAY";overTitle.textContent=document.querySelector(".game-title").textContent;overDesc.textContent=document.body.dataset.instructions;goBtn.textContent=running?"RESUME":"PLAY NOW";const was=running;running=false;goBtn.onclick=()=>{if(was){running=true;over.hidden=true;}else start();};}
const G={};
// 01 PARCEL PANIC: drag packages to color-coded chutes.
G["parcel-panic"]=()=>{
let parcels=[],t=0,spawn=0,lives=5,chain=0,sel=null,delivered=0;
const bins=[205,480,755];
return {init(){parcels=[];t=0;spawn=.6;lives=5;chain=0;sel=null;delivered=0;info("Tap the matching colored lane; dragging a parcel also works.");},
tick(dt){t+=dt;spawn-=dt;if(spawn<=0){const color=rnd(3),lane=rnd(3);parcels.push({x:bins[lane],y:45,color,vel:92+Math.min(130,t*1.35),seed:Math.random()});spawn=Math.max(.64,1.85-t*.008);}
for(let i=parcels.length-1;i>=0;i--){let p=parcels[i];p.y+=p.vel*dt;if(p.y>436){const nearest=bins.findIndex(b=>Math.abs(p.x-b)<84);if(nearest===p.color){chain++;delivered++;add(12+Math.min(50,chain*3));}else{chain=0;lives--;if(lives<=0){finish(false,"The delivery docks overflowed. Deliveries: "+delivered);return;}}parcels.splice(i,1);}}info("Lives: "+lives+"  |  Streak: "+chain+"  |  Delivered: "+delivered);},
down(x,y){
 // A lane is a full-size tap target in both orientations. Mobile players
 // should never have to grab a 58px parcel while it is falling.
 let grabbed=null;
 // Touch users always tap the FULL lane; do not accidentally grab a falling
 // parcel on a phone (that made perfectly valid lane taps appear ignored).
 // Mouse/trackpad users retain the optional drag mechanic.
 const touchFirst=portrait||navigator.maxTouchPoints>0||
   window.matchMedia?.('(pointer:coarse)').matches;
 if(!touchFirst){
  for(let i=parcels.length-1;i>=0;i--){
   const p=parcels[i];if(Math.abs(x-p.x)<58&&Math.abs(y-p.y)<53){grabbed=p;break;}
  }
 }
 if(grabbed){sel=grabbed;return;}
 if(!parcels.length)return;
 const lane=bins.reduce((best,b,i)=>Math.abs(x-b)<Math.abs(x-bins[best])?i:best,0);
 // Route the next parcel (the one nearest the docks) on tap.
 const next=parcels.reduce((a,p)=>p.y>a.y?p:a,parcels[0]);
 const idx=parcels.indexOf(next);if(idx<0)return;
 if(next.color===lane){chain++;delivered++;add(12+Math.min(50,chain*3));}
 else{chain=0;lives--;if(lives<=0)finish(false,"The delivery docks overflowed. Deliveries: "+delivered);}
 parcels.splice(idx,1);
 info("Lives: "+lives+"  |  Streak: "+chain+"  |  Delivered: "+delivered);
},move(x,y){if(sel)sel.x=clamp(x,145,815);},up(){sel=null;},key(k){if(['1','2','3'].includes(k))this.down(bins[Number(k)-1],-999);},
draw(){if(portrait){
 // Three tall docks: preserve the original game simulation and hit coordinates.
 const g=c.createLinearGradient(0,0,0,960);g.addColorStop(0,"#4d355c");g.addColorStop(1,"#805565");
 c.fillStyle=g;c.fillRect(0,0,540,960);
 for(let i=0;i<3;i++){
  const x=100+i*170,col=colors[i];
  box(x-66,102,132,690,"#342945",17,"#9a7895");
  for(let y=145;y<784;y+=55)line(x-50,y,x+50,y,"#ffffff14",2);
  box(x-73,793,146,93,col+"48",15,col);
  txt(x,826,["CYAN","GOLD","PINK"][i],21,col);
  txt(x,860,"DOCK "+(i+1),20,"#ffebed");
 }
 for(const p of parcels){
  const x=p.x*170/275-26.7272727,y=120+(p.y-45)*1.7,col=colors[p.color];
  box(x-28,y-33,56,66,col,10,"#ffffffb0");
  box(x-21,y-25,42,48,"#ffffff30",6);
  txt(x,y,["C","G","P"][p.color],23,"#322344");
 }
 box(27,23,486,54,"#352841",18,"#bb91ae");
 txt(270,49,"MATCH COLORS · DRAG TO DOCKS",20,"#fff1f2");
 return;
}
bg("#0b1830","#18264c");for(let i=0;i<3;i++){const x=bins[i];box(x-79,80,158,390,"#142544",15,"#284366");for(let y=96;y<435;y+=45)line(x-68,y,x+68,y,"#ffffff08",2);box(x-84,433,168,76,colors[i]+"33",17,colors[i]);txt(x,465,["CYAN","GOLD","PINK"][i],19,colors[i]);txt(x,490,"DOCK "+(i+1),11,"#a9c0df");}for(let p of parcels){const col=colors[p.color];box(p.x-39,p.y-29,78,58,col,11,"#ffffff99");box(p.x-23,p.y-19,46,38,"#ffffff28",6);txt(p.x,p.y,["C","G","P"][p.color],22,"#10263a");}box(308,12,344,33,"#1d3354",14);txt(480,30,"DRAG PACKAGES INTO MATCHING DOCKS",13,"#d5e4fa");},
hud(){return "Sort accurately to build a score multiplier";}};
};
// 02 FLIP DASH: endless one-button side switch.
G["flip-dash"]=()=>{
let y=420,top=false,obs=[],gems=[],time=0,spawn=0,lastSide=-1,repeats=0;
return {init(){
 y=420;top=false;obs=[];gems=[];time=0;spawn=.30;lastSide=-1;repeats=0;
 info("Tap / Space to flip gravity");
},
tick(dt){
 time+=dt;spawn-=dt;
 const speed=340+Math.min(310,time*10);
 y+=((top?125:415)-y)*Math.min(1,dt*10);
 if(spawn<=0){
  // Favor switches; never repeat a hazard lane more than twice.
  let side=rnd(2);
  if(lastSide!==-1){
   const repeat=Math.random()<(time<6?.35:.18)&&repeats<1;
   side=repeat?lastSide:1-lastSide;
  }
  repeats=side===lastSide?repeats+1:0;lastSide=side;
  // Wider obstacles enter later, so players can learn the core action first.
  const wide=time>10&&Math.random()<Math.min(.45,(time-10)*.025);
  obs.push({x:895,side,w:wide?76:52,hit:false});
  if(Math.random()<.80)gems.push({x:980,y:side?125:415,got:false});
  // Alternating rush periods are challenging but preserve flip time.
  const rush=time>12&&Math.sin(time*.48)>.65;
  spawn=Math.max(.47,1.07-time*.018-(rush?.12:0));
 }
 for(const o of obs){
  o.x-=dt*speed;
  if(!o.hit&&Math.abs(o.x-210)<o.w/2+12&&Math.abs(y-(o.side?125:415))<70){
   o.hit=true;finish(false,"You survived "+Math.floor(time)+" seconds.");return;
  }
 }
 for(const p of gems){
  p.x-=dt*speed;
  if(!p.got&&Math.abs(p.x-210)<31&&Math.abs(y-p.y)<43){p.got=true;add(20);}
 }
 obs=obs.filter(o=>o.x>-75);gems=gems.filter(p=>p.x>-30&&!p.got);
 if(Math.floor(time*2)>Math.floor((time-dt)*2))add(1);
 info(Math.floor(time)+" seconds alive  •  Speed "+Math.floor(speed));
},
down(){top=!top;},key(k){if(k===" "||k==="ArrowUp"||k==="ArrowDown")top=!top;},
draw(){if(portrait){
 // Both lanes are rendered in the SAFE CENTER of a genuine upright
 // 540×960 portrait canvas. Neither half of the game is clipped or rotated.
 const g=c.createLinearGradient(0,0,0,960);
 g.addColorStop(0,"#3e3157");g.addColorStop(1,"#7b4e79");
 c.fillStyle=g;c.fillRect(0,0,540,960);
 glow(270,480,360,"#6640ec22");
 const left=162,right=378,mapLane=v=>left+(v-125)*(right-left)/290;
 box(98,90,10,830,"#56cfff");
 box(432,90,10,830,"#56cfff");
 // Both rails remain visible with generous margins on narrow phones.
 box(left-55,90,110,790,"#48396470",18);
 box(right-55,90,110,790,"#48396470",18);
 for(let i=0;i<18;i++){
  const yy=90+((i*53+time*170)%790+790)%790;
  line(left-44,yy,left+44,yy,"#ffffff12",2);
  line(right-44,yy,right+44,yy,"#ffffff12",2);
 }
 for(const o of obs){
  const lane=o.side?left:right,yy=960-o.x;
  if(yy<80||yy>925)continue;
  box(lane-35,yy-o.w/2,70,o.w,"#fd6486",9);
  txt(lane,yy,"✦",28,"#681e3a");
  glow(lane,yy,52,"#fb2c6922");
 }
 for(const p of gems)if(!p.got){
  const yy=960-p.x;if(yy<80||yy>925)continue;
  const px=mapLane(p.y);circ(px,yy,13,"#ffcf6e");
  txt(px,yy,"✧",25,"#fff");
 }
 const playerX=mapLane(y);
 glow(playerX,750,60,"#53e2ff44");
 circ(playerX,750,21,"#69eaff");
 circ(playerX+9,744,5,"#142b50");
 txt(270,53,"TAP TO SWITCH LANES",21,"#ffffffeb");
 txt(left,905,"LEFT",15,"#d8ecff");
 txt(right,905,"RIGHT",15,"#d8ecff");
 return;
}
bg("#0e1036","#1e2865");glow(480,270,360,"#6640ec22");box(0,80,960,13,"#56cfff");box(0,450,960,13,"#56cfff");for(let i=0;i<20;i++){const x=((i*80-time*150)%1040+1040)%1040;line(x,92,x+30,92,"#7deaff33",5);line(x,454,x+30,454,"#7deaff33",5);}for(let o of obs){const yy=o.side?95:374;box(o.x-o.w/2,yy,o.w,66,"#fd6486",8);txt(o.x,yy+32,"✦",29,"#681e3a");glow(o.x,yy+30,60,"#fb2c6922");}for(let p of gems)if(!p.got){circ(p.x,p.y,13,"#ffcf6e");txt(p.x,p.y,"✧",25,"#fff");}glow(210,y,65,"#53e2ff44");circ(210,y,21,"#69eaff");circ(220,y-5,5,"#142b50");if(!portrait)txt(480,260,"TAP TO FLIP",32,"#ffffff20");},
hud(){return "Every extra second increases the speed";}};
};
// 10 POCKET AQUARIUM: persistent incremental.
G["pocket-aquarium"]=()=>{
let pearls=0,fish=1,filter=0,decor=0,swimmers=[],saveT=0,sec=0,feedFx=[];
function fishCost(){return Math.floor(12*Math.pow(1.32,fish-1));}function filterCost(){return 35*(filter+1)*(filter+1);}function decorCost(){return 28*(decor+1)*2;}
function spawn(){swimmers=[];for(let i=0;i<Math.min(45,fish);i++)swimmers.push({x:rand(100,850),y:rand(120,395),v:rand(.35,1.2)*(Math.random()<.5?-1:1),t:rand(0,TAU),color:colors[i%6],size:rand(12,24)});}
function save(){try{localStorage.setItem("arcade-aquarium",JSON.stringify({pearls,fish,filter,decor}))}catch(e){}}
return{init(){try{const v=JSON.parse(localStorage.getItem("arcade-aquarium")||"{}");pearls=v.pearls||0;fish=v.fish||1;filter=v.filter||0;decor=v.decor||0;}catch(e){pearls=0;fish=1;filter=0;decor=0;}spawn();saveT=0;sec=0;feedFx=[];info("Click the water to earn pearls; buy upgrades below.");},
tick(dt){sec+=dt;saveT+=dt;pearls+=(fish*.22+filter*.65)*dt;for(let f of swimmers){f.x+=f.v*24*dt;f.y+=Math.sin(sec*2+f.t)*.14;if(f.x>890)f.v=-Math.abs(f.v);if(f.x<70)f.v=Math.abs(f.v);}for(let p of feedFx)p.life-=dt;feedFx=feedFx.filter(p=>p.life>0);if(saveT>5){save();saveT=0;}info("Pearls: "+Math.floor(pearls)+"  •  Fish: "+fish+"  •  Income: "+(fish*.22+filter*.65).toFixed(1)+"/s");},
down(x,y){if(y>443){if(x<340&&pearls>=fishCost()){pearls-=fishCost();fish++;spawn();add(30);track("upgrade",{type:"fish"});}else if(x>=340&&x<620&&pearls>=filterCost()){pearls-=filterCost();filter++;add(50);track("upgrade",{type:"filter"});}else if(x>=620&&pearls>=decorCost()){pearls-=decorCost();decor++;add(60);track("upgrade",{type:"coral"});}save();return;}pearls+=1+decor*.5;add(1);feedFx.push({x,y,life:.7});},
draw(){bg("#052a46","#086080");glow(500,140,380,"#15ffe516");for(let i=0;i<20;i++){const x=i*59+22,y=(((i*61-sec*(10+i%4*9))%390)+390)%390+32;circ(x,y,3+i%4,"#b9f9ff33");}box(0,405,960,40,"#225f64");for(let i=0;i<22;i++)circ((i*83+17)%960,420+rnd(0),rand(1,1)+10+i%5,colors[(i+decor)%6]+"77");for(let i=0;i<Math.min(decor,7);i++){const x=85+i*140;line(x,410,x-14,370,"#ffa6c8",7);line(x,410,x+18,359,"#ec7eab",6);}for(let f of swimmers){c.save();c.translate(f.x,f.y);c.scale(Math.sign(f.v),1);c.fillStyle=f.color;c.beginPath();c.ellipse(0,0,f.size*1.5,f.size,0,0,TAU);c.fill();c.beginPath();c.moveTo(-f.size,0);c.lineTo(-f.size*2,-f.size);c.lineTo(-f.size*2,f.size);c.fill();circ(f.size*.65,-f.size*.2,3,"#153958");c.restore();}for(let p of feedFx){glow(p.x,p.y,27*p.life,"#ffee9577");txt(p.x,p.y-p.life*30,"+1",21,"#fbed92");}box(12,450,290,73,"#19465c",14,"#578c99");box(335,450,290,73,"#19465c",14,"#578c99");box(658,450,290,73,"#19465c",14,"#578c99");txt(157,475,"NEW FISH",20,"#acfcf6");txt(157,502,fishCost()+" pearls",14,"#f9ec9b");txt(480,475,"BETTER FILTER",20,"#acfcf6");txt(480,502,filterCost()+" pearls",14,"#f9ec9b");txt(803,475,"GLOWING CORAL",20,"#acfcf6");txt(803,502,decorCost()+" pearls",14,"#f9ec9b");txt(480,33,"CLICK WATER TO FEED • BUILD YOUR REEF",17,"#aff7f6");},
hud(){return "Your aquarium progress is saved in this browser";}};
};
function point(e){syncCanvasViewport();const a=cv.getBoundingClientRect();
 // The sorting hub reads canvas pixels in both orientations.
 if(GAME==="parcel-panic")return{x:clamp((e.clientX-a.left)*cv.width/a.width,0,cv.width),y:clamp((e.clientY-a.top)*cv.height/a.height,0,cv.height)};
 if(portrait&&GAME==="flip-dash"){
  const x=(e.clientX-a.left)*540/a.width,y=(e.clientY-a.top)*960/a.height;
  return{x:clamp(960-y,0,W),y:clamp(x,0,H)};
 }
 return{x:clamp((e.clientX-a.left)*W/a.width,0,W),y:clamp((e.clientY-a.top)*cv.height/a.height,0,cv.height)};
}
let held=false;cv.style.touchAction='none';
cv.addEventListener("pointerdown",e=>{
 if(!running)return;
 e.preventDefault();held=true;
 try{cv.setPointerCapture(e.pointerId)}catch(_){}
 const p=point(e);mode.down?.(p.x,p.y);
});
cv.addEventListener("pointermove",e=>{
 if(!running||!held)return;e.preventDefault();
 const p=point(e);mode.move?.(p.x,p.y);
});
cv.addEventListener("pointerup",e=>{
 if(!held)return;e.preventDefault();held=false;
 const p=point(e);if(running)mode.up?.(p.x,p.y);
 try{cv.releasePointerCapture(e.pointerId)}catch(_){}
});
cv.addEventListener("pointercancel",()=>{held=false;mode.up?.(-1,-1);});
window.addEventListener("keydown",e=>{if(!running)return;if([" ","Enter","ArrowUp","ArrowDown","ArrowLeft","ArrowRight"].includes(e.key))e.preventDefault();mode.key?.(e.key);});
mode=(G[GAME]||G["parcel-panic"])();mode.init(1);
document.getElementById("best").textContent=localStorage.getItem("arcade-high-"+GAME)||"0";
document.getElementById("restart").onclick=()=>{track("restart");start();};
document.getElementById("help").onclick=()=>showInfo();
goBtn.onclick=start;track("page_view");
syncCanvasViewport();
function frame(t){syncCanvasViewport();const dt=clamp((t-last)/1000,0,.033);last=t;
 if(running&&!window.__MW_GAMEPIX_PAUSED__){elapsed+=dt;mode.tick(dt);}
 // Each game paints upright into the exact canvas orientation selected on entry.
 // Do not rotate the drawing context in portrait mode.
 mode.draw();
 requestAnimationFrame(frame);
}requestAnimationFrame(frame);
