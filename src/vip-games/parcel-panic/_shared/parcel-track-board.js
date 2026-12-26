/* Parcel Panic VIP, switch-track mode: board renderer, input and feedback for the sim in parcel-track-sim.js.
   Fallback look: belts are the public portrait lane (rounded strip, faint stripes); switches and the siding are the public
   panel box; trucks are the public dock box; parcels are the public parcel box in their own colour. Arrows, numbers and
   words are plain text. Belts and switches draw placeholder tiles from art/ (PROMPTS.md P6-P7, to be replaced by the final
   art); trucks and the siding (P8) stay the public boxes. */
(()=>{"use strict";
const TRACK=window.MWParcelTrack=window.MWParcelTrack||{};
// Belt and switch tiles (art/, placeholders until the final art: PROMPTS.md P6-P7). Until all seven load (or with no
// DOM, as in the node tests) the board draws its plain belts and panel switches instead.
const ART=(()=>{if(typeof Image==="undefined"||typeof document==="undefined"||!document.currentScript||!document.currentScript.src)return null;
 const src=new URL(document.currentScript.src),base=new URL("art/",src).href,ver=src.search||"",names={v:"belt-straight-v",h:"belt-straight-h",corner:"belt-corner",fast:"belt-fast",left:"switch-left",right:"switch-right",down:"switch-down"};
 const A={};let n=0;const all=Object.keys(names).length;for(const [k,f] of Object.entries(names)){const im=new Image();im.onload=()=>{n++;};im.src=base+f+".png"+ver;A[k]=im;}
 A.ok=()=>n===all;return A;})();
const COL=["#47ddfc","#ffcb68","#fd79a8"];
const T={
 en:{colour:["CYAN","GOLD","PINK"],letter:["C","G","P"],day:n=>"DAY "+n,returns:"RETURNS",score:"SCORE",streak:"STREAK",express:"EXPRESS",
  late:"LATE",trucks:"TRUCKS",delivered:"DELIVERED",hud2Done:"Sent",score2:"Score",hud2Left:n=>n+" to go",out:s=>"back in ~"+s+" s",siding:(n,c)=>"SIDING "+n+"/"+c,tap:"TAP",scan:"SCAN",secs:n=>n+"s",
  wrong:"WRONG TRUCK",wrongWay:"WRONG WAY: +1 RETURN",lost:"LOST ON THE LOOP",lateP:"LATE",truckOut:b=>"FULL: TRUCK OUT +"+b,back:"BACK",sendNow:(b,a)=>["Send now +"+b,"back in "+a+" s"],waitFull:(b,a)=>["Wait till full +"+b,"back in about "+a+" s"],sendShort:b=>"SEND +"+b,waitShort:b=>"WAIT +"+b,sendNeed:n=>"send at "+n+"+",choiceName:(b,a,f)=>"Send or wait? Send now: +"+b+", next truck in "+a+" s. Wait till full: +"+f+", the belt backs up.",waitSay:"Waiting: the truck leaves when it is full",ride:n=>n?"Truck away: this box rides round −"+n:"Truck away: this box rides round (streak lost)",lockedBox:"Locked · your tap sets the next box",lockClear:"The box is through: you can flip now",medalAt:n=>"medal at "+n,medalTeach:n=>"Rush medal: score "+n,targetTeach:"RUSH MEDAL: SCORE",gAwayN:(n,c)=>c==null?"Full truck off, back in "+n+"\u00a0s: boxes wait, not a return":"Full truck off, back in "+n+"\u00a0s: its colour rides round"+(c?" −"+c:""),ramp:n=>"Belt +"+n+"%: flip a bit quicker",heldCount:". It counts when it loads",waitCount:"Truck away: a box counts when it loads",star3Lost:"★3 LOST",star2Lost:"★2 LOST",coolN:n=>"NEXT NOW is cooling down: "+n+" s",coolDone:"NEXT NOW is ready again",newTruck:c=>"NEW TRUCK 0/"+c,newTruckS:c=>"NEW 0/"+c,outS:b=>"OUT +"+b,fullOut:b=>"FULL +"+b,sentOut:b=>"SENT · OUT +"+b,gRight:"This one is already right ✓",cool:"NEXT NOW is cooling down: wait a moment",side:{"←":"left","→":"right","↓":"down","↑":"up"},blocked:"EXIT BLOCKED",empty:"EMPTY",shipped:b=>"SENT EARLY +"+b,
  hint:"← TAP THE SWITCH",gFlip:"Tap the switch",gFlip2:"Tap it again for this box",gFlipD2:(c,d)=>"The "+c.toLowerCase()+" one: tap the switch to send it "+d,gNewSw:(c,d)=>"New switch: tap it to send the "+c.toLowerCase()+" one "+d,gCall:"Tap NEXT NOW: a box comes now",gShip:a=>"Tap the truck: +10. Its colour waits "+a+" s",gRelease:"Tap here to release",gPark:"Its truck is away: park it in the siding",gAway:"A full truck drives off. Its colour waits till it is back",gHeld:"This box waits: its truck is away",gWrong:m=>m?"Wrong truck: 1 return. "+m+" returns end the day":"Wrong truck: a return costs the third star",gExpress:"Express: deliver before its timer ends",gMyst:"Mystery box (?): its colour shows at SCAN",gLoop:"The loop: boxes past the last truck ride back",gChutes:"Second chute: boxes now come from both",gRisk:"Truck away: tap again to drop it; it queues",forgiven:"Wrong truck: not a return, but ★3 is gone",away:(w,s)=>w+" TRUCK AWAY · "+s+"s",release:"TAP THE SIDING TO RELEASE",flip:"Switches stay where you set them: set each before its box",
  keys:"KEYS 1–9 SWITCHES · SPACE SIDING · ENTER NEXT NOW",call:"TAP: NEXT NOW",callShort:"NEXT NOW",callQ:"CLICK OR ENTER: NEXT NOW",early:p=>"EARLY +"+p,target:"MEDAL AT",next:"NEXT",nextBox:"NEXT",toCome:n=>n+" MORE TO COME",kindName:{express:"EXPRESS",mystery:"MYSTERY"},chute:["LEFT CHUTE","RIGHT CHUTE"],
  daily:"DAILY ROUTE",overtime:"OVERTIME",just:"JUST IN TIME",peak:n=>"RUSH! LAST "+n+" PARCELS",locked:s=>"LOCKED "+s+"s",belt:"BELT",surge:"BELT +10%",streakLost:n=>"STREAK ×"+n+" LOST",calledSoon:"NEXT NOW TOO SOON",
  toGoS:n=>n+" TO COME",toGo:(n,b)=>n?n+" STILL TO COME":b?"ALL OUT · "+b+" ON THE BELT":"ALL BOXES LANDED",goal:{flip:"Tap the lit switch",flip2:"Set the lit switch",call:"Tap NEXT NOW",ship:"Tap the lit truck",park:"Park it in the siding",release:"Tap the siding to release",bay:n=>"Pink bay opens in "+n,siding:"Truck away? Use the siding",myst:"Mystery boxes show colour at SCAN",loop:"The loop sends a box back past SCAN",express:"Express: beat its timer",chutes:"Watch both chutes",three:"No wrong truck: ★★★",two:n=>n===1?"1 more return loses ★★":n+" more returns lose ★★",fail:n=>n===1?"1 more return fails":n+" more returns fail",finish:(n,b)=>n?"Finish: "+n+" still to come":"All out · "+b+" on the belt",medal:n=>"Rush medal: "+n+" more",medalWon:"Rush medal won!",otStar:n=>"Next star: "+n+" more",same:"Same order as last try"},callPrev:n=>"Call now: +"+n+", belt +10%",endRule:n=>"The day ends when all "+n+" boxes are out and landed",lastOut:"Last box is out: the day ends when it lands",closedMsg:(c,n)=>"The "+c+" bay opens in "+n+(n===1?" box":" boxes"),opensIn:n=>"OPENS IN "+n,opened:c=>"New: the "+c+" bay and its switch are open",time:v=>"TIME "+v,info:(d,x,y,r,m)=>(d?"Day "+d:"Daily route")+" · delivered "+x+"/"+y+" · returns "+r+(m?"/"+m:""),
  infoOT:(x,st)=>"Overtime · delivered "+x+" · "+st+"/3 stars",infoOTLive:(x,r,m)=>"Overtime · delivered "+x+" · returns "+r+"/"+m},
 zh:{colour:["青色","黄色","粉色"],letter:["青","黄","粉"],day:n=>"第 "+n+" 天",returns:"退货",score:"得分",streak:"连击",express:"加急",
  late:"超时",trucks:"货车",delivered:"已送达",hud2Done:"已送达",score2:"得分",hud2Left:n=>"还剩 "+n+" 件",out:s=>"约 "+s+" 秒回",siding:(n,c)=>"暂存 "+n+"/"+c,tap:"点击放行",scan:"扫描",secs:n=>n+"秒",
  wrong:"装错车了",wrongWay:"走错了：退货 +1",lost:"在环线上转丢了",lateP:"超时了",truckOut:b=>"装满发车 +"+b,back:"车回来了",sendNow:(b,a)=>["现在发车 +"+b,a+" 秒回"],waitFull:(b,a)=>["等装满 +"+b,"约 "+a+" 秒回"],sendShort:b=>"发车 +"+b,waitShort:b=>"等装满 +"+b,sendNeed:n=>"满 "+n+" 件可发",choiceName:(b,a,f)=>"发车还是等？现在发 +"+b+"，下一辆 "+a+" 秒后到；等装满 +"+f+"，传送带会堵",waitSay:"在等：装满了自己发车",ride:n=>n?"车不在：这件绕一圈 −"+n:"货车不在：这件绕一圈再来（连击断了）",lockedBox:"这件已锁定 · 拨的是下一件",lockClear:"包裹过去了：现在可以拨",medalAt:n=>"冲刺奖章 "+n,medalTeach:n=>"冲刺奖章：得分到 "+n,targetTeach:"冲刺奖章：得分到",gAwayN:(n,c)=>c==null?"货车装满开走，"+n+"\u00a0秒回来：同色包裹先排队，不算退货":"货车装满开走，"+n+"\u00a0秒回来：同色包裹绕一圈"+(c?" −"+c:""),ramp:n=>"传送带加快 "+n+"%：拨快一点",heldCount:"，装车时才计数",waitCount:"货车不在：装车时才计数",star3Lost:"第三颗星没了",star2Lost:"第二颗星没了",coolN:n=>"「提前放」冷却中，还要 "+n+" 秒",coolDone:"「提前放」又可以按了",newTruck:c=>"新车来了 0/"+c,newTruckS:c=>"新车 0/"+c,outS:b=>"发车 +"+b,fullOut:b=>"装满发车 +"+b,sentOut:b=>"提前发车 +"+b,gRight:"这件已经对了 ✓",cool:"「提前放」冷却中，稍等再按",side:{"←":"左边","→":"右边","↓":"下面","↑":"上面"},blocked:"出口堵住了",empty:"暂存线是空的",shipped:b=>"提前发车 +"+b,
  hint:"← 点道岔切换方向",gFlip:"点道岔",gFlip2:"这件再点一次",gFlipD2:(c,d)=>c+"这件：点道岔让它走"+d,gNewSw:(c,d)=>"新道岔："+c+"这件，点道岔让它走"+d,gCall:"点「提前放」：下一件马上来",gShip:a=>"点货车：+10 分。同色包裹要等 "+a+" 秒",gRelease:"点这里放行",gPark:"它的货车不在：先停进暂存线",gAway:"货车装满就开走，同色包裹等它回来",gHeld:"这件在等：它的货车不在",gWrong:m=>m?"装错车了：退货 1 件。退货 "+m+" 件今天就失败":"装错车了：一次退货就没有第三颗星",gExpress:"加急：倒计时结束前送到",gMyst:"问号包裹：到扫描处才显出颜色",gLoop:"环线：走过最后一辆车的包裹会绕回扫描点",gChutes:"第二个入口：两边都会来包裹",gRisk:"货车不在：再点一次就放，它会排队等车",forgiven:"装错了：不算退货，但丢了第三颗星",away:(w,s)=>w+"货车出车中 · "+s+" 秒",release:"点暂存线放行",flip:"道岔拨到哪边就停在哪边：包裹到之前拨好",
  keys:"键盘 1–9 切换道岔 · 空格放行 · 回车提前放",call:"点这里提前放",callShort:"提前放",callQ:"点这里或按回车：提前放",early:p=>"提前 +"+p,target:"冲刺奖章",next:"下一批",nextBox:"下一件",toCome:n=>"后面还有 "+n+" 件",kindName:{express:"加急",mystery:"问号包裹"},chute:["左入口","右入口"],
  daily:"每日线路",overtime:"加班",just:"刚刚好",peak:n=>"冲刺！最后 "+n+" 件",locked:s=>"锁住 "+s+" 秒",belt:"传送带速度",surge:"传送带加快 10%",streakLost:n=>"连击 ×"+n+" 断了",calledSoon:"提前放得太早了",
  toGoS:n=>"还有 "+n+" 件",toGo:(n,b)=>n?"还有 "+n+" 件要来":b?"全部放出 · 传送带上还有 "+b+" 件":"全部到站",goal:{flip:"点亮着的道岔",flip2:"拨好亮着的道岔",call:"点「提前放」",ship:"点亮着的货车",park:"停进暂存线",release:"点暂存线放行",bay:n=>"粉色车位再过 "+n+" 件",siding:"货车不在就用暂存线",myst:"问号包裹到扫描处显色",loop:"环线会把包裹送回扫描点",express:"加急件赶倒计时",chutes:"两个入口都要看",three:"不送错就是三星",two:n=>"再退 "+n+" 件丢二星",fail:n=>"再退 "+n+" 件就失败",finish:(n,b)=>n?"送完过关：还有 "+n+" 件":"全部放出 · 传送带上还有 "+b+" 件",medal:n=>"冲刺奖章：再得 "+n+" 分",medalWon:"冲刺奖章到手！",otStar:n=>"下一颗星：再送 "+n+" 件",same:"顺序和上次一样"},callPrev:n=>"现在放：+"+n+" 分，传送带加快 10%",endRule:n=>"全部 "+n+" 件放出并到站，今天就结束",lastOut:"最后一件已放出：它到站后今天结束",closedMsg:(c,n)=>c+"车位再过 "+n+" 件开放",opensIn:n=>"再 "+n+" 件开放",opened:c=>"新："+c+"车位和它的道岔开放了",time:v=>"用时 "+v,info:(d,x,y,r,m)=>(d?"第 "+d+" 天":"每日线路")+" · 已送达 "+x+"/"+y+" · 退货 "+r+(m?"/"+m:""),
  infoOT:(x,st)=>"加班 · 已送达 "+x+" 件 · "+st+"/3 星",infoOTLive:(x,r,m)=>"加班 · 已送达 "+x+" 件 · 退货 "+r+"/"+m}};
TRACK.TEXT=T;
// The public palettes: the portrait panel and lane, the desktop header panel. Pops use the lane colours (pink for a miss).
const PAL_P={panel:"#342b56",edge:"#a98eaf",text:"#f6eeff",sub:"#ddcee9",head:"#342b56",headEdge:"#a98eaf",pop:20};
const PAL_D={panel:"#342b56",edge:"#a98eaf",text:"#f2f5ff",sub:"#f6e4b4",head:"#213c63",headEdge:"#557497",pop:22};
const BELT="#342945",BELT_EDGE="#9a7895",STRIPE="#ffffff14",STRIPE_HOT="#ffffff35",INK="#322344",BAD=COL[2];
const font=s=>"800 "+s+"px system-ui,Segoe UI,sans-serif";
const arrowOf=(dx,dy)=>Math.abs(dx)>=Math.abs(dy)?(dx>0?"→":"←"):(dy>0?"↓":"↑");
function createMode(api){
 let chutePrev={},callShown=false,lastRun="",sameOrder=false,guideOff=0,lastGuide=null,guideSince=0,heldFor=0,sim=null,map=null,edges=[],swIds=[],sdIds=[],spIds=[],trIds=[],pops=[],flash={},tapFx=null,chuteLabel={},needNow=null,holdT=0,starWas=3,starFx=0,lastScore=0,infoT=0,hudAt=null,guide=null,gDone={},riskArm=0,ended=false,truckOuts=0,holds=0,mysteryOk=0,maxStreak=0,hintY=930,outWhy={},callBtn=null,callBtns={},callRing={},lockTag=null,lockRect=null,lockMiss=null,hud2=null,lockClears=0,waitSaid=-9;
 const zh=()=>window.MorrowwishI18n?.get?.()==="zh"||String(document.documentElement.lang||"").startsWith("zh");
 const t=()=>zh()?T.zh:T.en;
 const L=o=>o==null?"":typeof o==="string"?o:zh()?o.zh:o.en;
 const sel=()=>TRACK.selected||0;
 // PP4: a day that cannot fail (day 1 noFail, day 2 passAtCap) shows no returns cap. PP2: the Rush medal shows once taught
 // (on the day 1 result card), so the first day 1 never names it.
 const noCap=()=>!!(map&&(map.noFail||map.passAtCap)),medalOn=()=>!!(map&&map.target)&&(sel()>0||map.daily||map.endless||!!(TRACK.store&&TRACK.MAPS&&TRACK.MAPS[1]&&TRACK.store.stars(TRACK.MAPS[1].id)>=1)), // fix 2: day 1 shows the medal only once day 2 taught it
  // fix 2: the medal's first day (day 2, until cleared) labels it with what it is, so the term is taught where it first shows.
  medalTeach=()=>sel()===1&&!map.daily&&!map.endless&&!!(TRACK.store&&TRACK.store.stars(map.id)<1),mAt=()=>medalTeach()?t().medalTeach(map.target):t().medalAt(map.target);
 // The day number shown and reported: 0 on the daily route and in overtime (they sit after the eight days in the list).
 const dayNo=()=>map&&(map.daily||map.endless)?0:sel()+1;
 const dayLabel=()=>map&&map.endless?t().overtime:map&&map.daily?t().daily:t().day(sel()+1);
 // The info line under the board while playing.
 // parcel-9 bar B: while playing, the footer names the day only; the numbers live in the board's HUD, not top and bottom.
 const live=s=>map.endless?L(map.name):dayLabel()+" · "+L(map.baseName||map.name);
 // Delivered so far: of the day's total, or in overtime of the parcels the next star needs.
 // The day clock (elapsed): a day has no time limit, it ends when its last box is done; "n to go" is the countdown.
 const clock=s=>{const v=Math.floor(s.t||0);return Math.floor(v/60)+":"+String(v%60).padStart(2,"0");};
 // Stars as they stand: 3 until a wrong truck or late express, then 2 while returns stay within allow2, else 1 (the sim's rule).
 const liveStars=s=>(s.wrong|0)===0&&(s.expressLate|0)===0?3:(s.returns|0)<=(map.allow2!=null?map.allow2:2)?2:1;
 const starTxt=n=>"★".repeat(n)+"☆".repeat(3-n);
 const count=s=>{if(!map.endless)return (s.delivered|0)+"/"+(s.total|0);const nx=(map.starAt||[]).find(v=>v>(s.delivered|0));return (s.delivered|0)+(nx?"/"+nx:"");};
 const sfx=k=>{window.MorrowwishAudio?.parcel?window.MorrowwishAudio.parcel(k):api.tone({sort:520,perfect:780,wrong:200,drop:170,hold:430,truck:330,shift:660,day:880,tick:990}[k]||400);};
 const node=id=>(sim&&sim.node&&sim.node(id))||map.nodes[id];
 const route=id=>{const r=sim.route?sim.route(id):null;return r!=null?r:node(id).out[sim.state.switches[id]|0];};
 // Geometry, rebuilt from the canvas size every frame (540x960 portrait, 960x720 desktop).
 function G(){
  const w=cv.width,h=cv.height,P=h>w,[cols,rows]=map.grid;
  // Desktop: the header lives in the right column, so the board takes the full height of the centre column.
  // parcel-8: on a choice day (map.choice) the bay strip sits below the belt, so the board gives it the bottom rows.
  const A=P?{x:20,y:160,w:500,h:map.choice?615:745}:{x:210,y:14,w:540,h:map.choice?620:692};
  const cell=Math.min(A.w/cols,A.h/rows),ox=A.x+(A.w-cols*cell)/2,oy=A.y+(A.h-rows*cell)/2;
  const rw=cv.getBoundingClientRect?cv.getBoundingClientRect().width:0,scale=rw>0?rw/w:1;
  // The 14 px bar is for a 390-wide phone and 12 px for a 320 one, by the viewport, not the canvas (at 390 the canvas
  // is briefly about 362 px wide before the board settles, scale 0.67).
  const vw=+(window.innerWidth||0);minTxt=P&&scale<1?Math.ceil(Math.max(12.05/scale,(vw>=350||scale>=0.7)?14.05/scale:0)):0;
  const toPx=(gx,gy)=>[ox+(gx+.5)*cell,oy+(gy+.5)*cell];
  // Tap zones: a square around each switch and siding, half side 1.6 cells, widened so a side is at least 44 CSS px.
  const half=Math.max(1.6*cell,22/scale);
  return{w,h,P,cell,scale,toPx,half,pl:P?PAL_P:PAL_D,area:A};
 }
 const at=(g,id)=>{const n=node(id);return g.toPx(n.x,n.y);};
 // A new pop that would land on a young one nearby moves up a line, so two pops at one truck stay readable.
 // size: an optional larger font (a long streak's pop grows).
 // Messages (not number pops) go to one lane off the board, one at a time: the status line under the board on a phone,
 // the right column on desktop. They never cover a box or a switch.
 // Human pace (SPEC-human-pace A3): every line stays at least its reading time R, in seconds:
 // zh max(2.5, 1 + Han characters / 6), en max(2.5, 1 + words / 3). life counts seconds on screen.
 function readT(text){const x=String(text||"");const han=(x.match(/[\u4e00-\u9fff]/g)||[]).length;
  return han?Math.max(2.5,1+han/6):Math.max(2.5,1+x.trim().split(/\s+/).filter(Boolean).length/3);}
 // The lane holds one line. A new line replaces it only once it has been on screen for its R; until then it waits in a
 // queue of 2 (same text merged, oldest dropped) and comes up 0.6 s after the current line leaves (A5).
 // Human pace (SPEC-human-pace v2): every lane line shows at least its read time R; lines queue in order (at most 2
 // waiting) instead of replacing each other. The day tip is held (C1): once it has had its R it lends the lane to a new
 // line and waits at the front of the queue to come back, until the first box has reached a truck. A full queue drops
 // its oldest line that is not held. Returns the line (shown or queued).
 function say(text,col,life,o){const item=Object.assign({text,col:col||COL[1],lane:true,on:0,min:readT(text)},o||{});item.life=Math.max(item.min,(life||1.6)/1.1)+.2; // +.2: a phone shows the lane from the next drawn frame (and the slot can switch)
  const cur=pops.find(q=>q.lane);if(cur&&(cur.text===text||cur.ck&&item.ck)){cur.text=text;cur.cool=item.cool;cur.min=Math.max(cur.min,item.min);cur.life=Math.max(cur.life,item.min);return cur;}
  const dup=laneQ.findIndex(q=>q.text===text||q.ck&&item.ck);if(dup>=0){laneQ[dup]=item;return item;}
  if(cur&&cur.hold&&cur.hold()&&cur.on>=cur.min+.1&&!laneQ.length){pops=pops.filter(q=>q!==cur);cur.on=0;cur.life=cur.min+.1;cur.back=true;laneQ.unshift(cur);pops.push(item);return item;}
  if(cur&&(cur.on<cur.min+.1||cur.hold&&cur.hold())||laneQ.length){ /* +.1: the screen runs a frame behind this count */laneQ.push(item);
   if(laneQ.length>2){const k=laneQ.findIndex(q=>!q.hold);laneQ.splice(k<0?0:k,1);}if(cur)cur.life=Math.min(cur.life,Math.max(.1,cur.min-cur.on+.2));return item;}
  pops=pops.filter(q=>!q.lane);pops.push(item);return item;}
 function pop(text,x,y,col,size){const dur=readT(text);for(let k=0;k<4&&pops.some(q=>!q.lane&&q.life>.5&&Math.abs(q.x-x)<90&&Math.abs(q.y-(1-q.life/q.dur)*27-y)<24);k++)y-=26;
  pops.push({text,x,y,col,life:dur+.05,dur,size});const fl=pops.filter(q=>!q.lane);if(fl.length>12)pops.splice(pops.indexOf(fl[0]),1);} // 12: a memory guard only, so a callout keeps its read time (A3)
 function fitSize(str,size,maxW){c.font=font(size);const w=c.measureText(str).width;return w>maxW&&w>0?Math.max(9,Math.floor(size*maxW/w)):size;}
 // parcel-9 G13 (D4, plan rev 1): on a phone, board text is drawn at 14 CSS px or more at 390 and 12 or more at 320
 // (minTxt canvas px, set from the layout scale in G()); a line too long for that wraps (fit2) or is shortened.
 // parcel-9 bar B (PLAN.md, jxianhua 21:38 PST): while playing on a phone, at most 2 instruction texts show at once, each at
 // most 20 Han characters (12 English words): the goal line (or the coach box in its place) and ONE "now" line, which is,
 // in order, a lock tag, a lane line, the status line, or the NEXT NOW preview. instr lists this frame's texts (tests).
 let instr=[],nowKind="",laneQ=[],laneGap=0,laneWas=false,endWait=0;const shortOk=str=>!!str&&(/[\u4e00-\u9fff]/.test(str)?(str.match(/[\u4e00-\u9fff]/g)||[]).length<=20:str.trim().split(/\s+/).length<=12);
 let minTxt=0;const txt=(x,y,str,size,...r)=>window.txt(x,y,str,Math.max(size==null?20:+size,minTxt),...r);
 function fit(x,y,str,size,col,maxW,align){txt(x,y,str,fitSize(str,size,maxW),col,align||"center");}
 // A long status line wraps onto two lines at full size instead of shrinking (board text stays >= 14 CSS px at 390).
 function fit2(x,y,str,size,col,maxW){if(fitSize(str,size,maxW)>=size)return fit(x,y,str,size,col,maxW);
  // A Chinese line breaks after its punctuation (or a " · ") when both halves then fit, else between two characters that are
  // not a digit or a space, so a number keeps its unit (390 zh: 「…，5 秒回来」 broke between 5 and 秒). Other lines: at a space.
  const han=/[\u4e00-\u9fff]/.test(str),sp=!han&&str.includes(" ")?" ":"",parts=sp?str.split(" "):[...str];let best=1,bd=Infinity;
  const half=(i,k)=>(k?parts.slice(i):parts.slice(0,i)).join(sp).trim(),glue=ch=>/[\d\s\u00a0.%+\u2212\/-]/.test(ch||"");c.font=font(size);
  const tryAt=i=>{const w0=c.measureText(half(i,0)).width,w1=c.measureText(half(i,1)).width,d=Math.abs(w0-w1);if(d<bd){bd=d;best=i;}};
  if(han)for(let i=1;i<parts.length;i++)if("，。；：！？·".includes(parts[i-1])&&c.measureText(half(i,0)).width<=maxW&&c.measureText(half(i,1)).width<=maxW)tryAt(i);
  if(bd===Infinity)for(let i=1;i<parts.length;i++)if(!han||!glue(parts[i-1])&&!glue(parts[i]))tryAt(i);
  fit(x,y-13,half(best,0),size,col,maxW);fit(x,y+13,half(best,1),size,col,maxW);}
 function wrap(str,maxW,size){
  c.font=font(size);const out=[];let line="";
  const parts=zh()?[...str]:str.split(" ").map((w,i)=>(i?" ":"")+w);
  const closeP="，。、；：！？」）》…",openP="「（《";
  for(const part of parts){const next=line+part;
   if(c.measureText(next).width>maxW&&line&&!closeP.includes(part)&&part!=="\u00a0"&&!line.endsWith("\u00a0")){let carry="";while(line&&openP.includes(line.at(-1))){carry=line.at(-1)+carry;line=line.slice(0,-1);}
    out.push(line.trim());line=(carry+part).trimStart();}else line=next;}
  if(line)out.push(line.trim());
  // A wrapped Chinese line breaks after its punctuation when that takes no more lines (1280 zh: 「…送进同」/「色的货车。」
  // broke 同色 apart). Closing punctuation at a line end may hang past maxW, as above.
  if(zh()&&out.length>1){const ph=str.match(/[^，。；：！？·]+[，。；：！？·]*/g)||[],pw=l=>c.measureText(l.trim().replace(/[，。、；：！？」）》…]+$/,"")).width,pk=[];let pl="";
   for(const p of ph){if(pl&&pw(pl+p)>maxW){pk.push(pl.trim());pl=p;}else pl+=p;}if(pl)pk.push(pl.trim());
   if(ph.join("")===str&&pk.length<=out.length&&pk.every(l=>pw(l)<=maxW))return pk;}
  return out;
 }
 // The public parcel box, scaled (k=1 is 56x66), with its colour letter. An unrevealed mystery parcel is a big "?" only.
 function drawParcel(g,p,x,y,hc){
  const s=sim.state,pl=g.pl;
  if(p.kind==="mystery"&&!p.revealed){txt(x,y,"?",Math.round(hc*1.05),pl.text);return;}
  const k=hc/66,col=COL[p.colour]||COL[0];
  box(x-28*k,y-33*k,56*k,66*k,col,10*k,"#ffffffb0");
  box(x-21*k,y-25*k,42*k,48*k,"#ffffff30",6*k);
  txt(x,y,t().letter[p.colour]||"",Math.max(12,Math.round(hc*.5)),INK);
  if(p.kind==="express"&&p.deadline!=null){const left=Math.max(0,Math.ceil(p.deadline-s.t));
   // On the last belt into its own truck the clock has stopped (the sim), so it is never drawn in the warning colour there.
   const to=sim.node(p.to),safe=to&&to.type==="truck"&&to.colour===p.colour;
   txt(x,y-hc/2-Math.max(10,hc*.28),t().secs(left),Math.max(16,Math.round(hc*.42)),left<=3&&!safe?BAD:pl.text);}
 }
 function seg(g,e){const [x1,y1]=g.toPx(e.x1,e.y1),[x2,y2]=g.toPx(e.x2,e.y2);return{x1,y1,x2,y2,len:Math.hypot(x2-x1,y2-y1)};}
 function beltBox(g,q,stroke){const bw=.56*g.cell,r=bw*.3;
  box(Math.min(q.x1,q.x2)-bw/2,Math.min(q.y1,q.y2)-bw/2,Math.abs(q.x2-q.x1)+bw,Math.abs(q.y2-q.y1)+bw,BELT,r,stroke?BELT_EDGE:undefined);}
 function drawBelts(g){
  const s=sim.state,cell=g.cell,bw=.56*cell,hot=new Set(swIds.map(id=>id+">"+route(id)));
  const qs=edges.map(e=>seg(g,e));
  if(ART&&ART.ok())beltTiles(g,qs);
  // Outlines first, then the fills again, so joined belts read as one strip.
  else{for(const q of qs)beltBox(g,q,true);for(const q of qs)beltBox(g,q,false);}
  edges.forEach((e,i)=>{const q=qs[i];if(!q.len)return;
   const ux=(q.x2-q.x1)/q.len,uy=(q.y2-q.y1)/q.len,step=.5*cell,sp=(map.speed||1)*(e.fast?1.7:1);
   const ph=((s.t||0)*sp*cell)%step,hw=bw/2-4,on=hot.has(e.from+">"+e.to);
   for(let u=ph;u<q.len;u+=step){const x=q.x1+ux*u,y=q.y1+uy*u;line(x-uy*hw,y+ux*hw,x+uy*hw,y-ux*hw,on?STRIPE_HOT:STRIPE,on?3:2);}
   const mx=(q.x1+q.x2)/2,my=(q.y1+q.y2)/2,a=arrowOf(ux,uy);
   if(e.fast)txt(mx,my,a==="→"?"»":a==="←"?"«":a+a,Math.max(18,Math.round(cell*.4)),g.pl.sub);
   else if(q.len>=1.9*cell)txt(mx,my,a,Math.max(14,Math.round(cell*.3)),BELT_EDGE);
  });
 }
 // Belt tiles, one per cell along each belt. Where a level and an upright belt meet (two belt ends, one each way) a corner
 // tile, turned 0/90/180/270 (the tile's own corner joins right and bottom). No tile under a switch (its image covers the
 // cell); the chute's end tile stays as the belt's input cap. A fast belt's tile points the way it runs.
 function beltTiles(g,qs){
  const cell=g.cell,key=(x,y)=>Math.round(x)+","+Math.round(y),ends={},sw=new Set(swIds.map(id=>{const [x,y]=at(g,id);return key(x,y);}));
  qs.forEach(q=>{if(!q.len)return;const dx=Math.sign(Math.round(q.x2-q.x1)),dy=Math.sign(Math.round(q.y2-q.y1));
   (ends[key(q.x1,q.y1)]=ends[key(q.x1,q.y1)]||{x:q.x1,y:q.y1,d:[]}).d.push([dx,dy]);(ends[key(q.x2,q.y2)]=ends[key(q.x2,q.y2)]||{x:q.x2,y:q.y2,d:[]}).d.push([-dx,-dy]);});
  const corner=e=>{const h=e.d.find(d=>d[0]),v=e.d.find(d=>d[1]);return e.d.length===2&&h&&v?(h[0]>0&&v[1]>0?0:h[0]<0&&v[1]>0?90:h[0]<0&&v[1]<0?180:270):null;};
  const tile=(im,x,y,r)=>{c.save();c.translate(x,y);if(r)c.rotate(r);c.drawImage(im,-cell/2,-cell/2,cell,cell);c.restore();};
  qs.forEach((q,i)=>{if(!q.len)return;const n=Math.max(1,Math.round(q.len/cell)),vert=Math.abs(q.x2-q.x1)<1,fast=edges[i].fast;
   for(let k=0;k<=n;k++){const x=q.x1+(q.x2-q.x1)*k/n,y=q.y1+(q.y2-q.y1)*k/n,kk=key(x,y),e=ends[kk];if(sw.has(kk)||(e&&corner(e)!=null))continue;
    const im=fast?ART.fast:vert?ART.v:ART.h,r=fast&&!vert?(q.x2>q.x1?-1:1)*Math.PI/2:fast&&q.y2<q.y1?Math.PI:0;
    // A join of three or more belt ends: a belt that ends there (not on the through line) draws only its own half of
    // the join's tile, up to the through belt's centre, so it neither stops short nor pokes out past the far side.
    if(e&&e.d.length>=3&&e.d.filter(d=>vert?d[1]:d[0]).length<2){const ox=k?q.x1:q.x2,oy=k?q.y1:q.y2,h=cell/2;c.save();c.beginPath();
     if(vert)c.rect(x-h,oy<y?y-h:y,cell,h);else c.rect(ox<x?x-h:x,y-h,h,cell);c.clip();tile(im,x,y,r);c.restore();continue;}
    tile(im,x,y,r);}});
  for(const e of Object.values(ends)){const r=corner(e);if(r!=null&&!sw.has(key(e.x,e.y)))tile(ART.corner,e.x,e.y,r*Math.PI/180);}
 }
 // "Tap: next now" beside each chute while parcels are still to come (text only).
 function drawChutes(g){chutePrev={};
  // The call label shows from the first second at every width (GAME-CRAFT F6); day 1's guide lights it at its first use.
  const s=sim.state;// Failsafe (PA 22:44Z): the Day 1 button also shows from 15 s on if its teach never came.
  if(s.phase!=="play"||toCome()===0||sel()===0&&!map.daily&&!map.endless&&!gDone.call&&!gDone.callSeen&&!(guide&&guide.key==="call")&&s.t<15){callBtns={};callRing={};callBtn=null;return;}
  if(guide&&guide.key==="call")gDone.callSeen=1;
  // At least the HUD text size (20 on the phone board, 15 on desktop): a short label where the long one
  // would not fit at that size, on whichever side of the chute has the room (not across a neighbouring chute).
  const size=Math.max(g.P?20:15,Math.round(g.cell*.22)),xs=spIds.map(id=>node(id).x),L0=g.area.x+4,R0=Math.min(g.w-6,g.area.x+g.area.w);
  for(const id of spIds){const [x,y]=at(g,id),n=node(id),pad=g.cell*.42;
   const nr=xs.filter(v=>v>n.x),nl=xs.filter(v=>v<n.x);
   // Each label may use only its half of the gap to a neighbouring chute.
   const mid=v=>(g.toPx(v,0)[0]+x)/2,roomR=(nr.length?mid(Math.min(...nr))-8:R0)-(x+pad),roomL=(x-pad)-(nl.length?mid(Math.max(...nl))+8:L0);
   c.font=font(size);const pick=g.P?t().callShort:[t().call,t().callShort].find(str=>c.measureText(str).width<=Math.max(roomR,roomL))||t().callShort;
   const w=c.measureText(pick).width,right=roomR>=w||roomR>=roomL;
   // NEXT NOW is a button (director item 5): at least 44 CSS px, dimmed while a call would be refused (its cooldown).
   const lw=Math.min(w,right?Math.max(30,roomR):Math.max(30,roomL)),bh=Math.max(44/(g.scale||1),size*1.5),rw=sim.callIn?bh*.72:0,bw=Math.max(lw+16+rw,bh),bx=right?x+pad-8:x-pad+8-bw;
   const cool=!!sim.callValue&&sim.callValue()<=0;c.save();if(cool)c.globalAlpha=.45;box(bx,y-bh/2,bw,bh,g.pl.panel,12,COL[1]);c.restore();
   // Cooldown ring timer (director 16:55Z fix 3) at the button's far end: the ring fills back as the call reopens.
   if(rw){const left=sim.callIn(),gap=sim.callGap||1,rx=right?bx+bw-rw/2-2:bx+rw/2+2,rr=rw*.3,fr=left>0?1-Math.min(1,left/gap):1;
    // parcel-7c (C 795161c0 #066): in the cooldown the ring is dimmed and fills in grey; only an open call is a solid
    // gold ring with a gold centre, so a filling ring never reads as ready.
    const ready=!cool;c.save();c.lineWidth=Math.max(3,rr*.32);
    if(ready){c.strokeStyle=COL[1];c.fillStyle=COL[1];c.beginPath();c.arc(rx,y,rr,0,Math.PI*2);c.stroke();c.beginPath();c.arc(rx,y,rr*.45,0,Math.PI*2);c.fill();}
    else{c.globalAlpha=.25;c.strokeStyle=g.pl.sub;c.beginPath();c.arc(rx,y,rr,0,Math.PI*2);c.stroke();
     c.globalAlpha=.6;c.beginPath();c.arc(rx,y,rr,-Math.PI/2,-Math.PI/2+Math.PI*2*fr);c.stroke();
     // parcel-8 (C 59140b8e #013): the seconds left, in the ring.
     c.globalAlpha=1;txt(rx,y,String(Math.max(1,Math.ceil(left))),Math.max(12,Math.round(rr*1.25)),g.pl.text,"center");}
    c.restore();callRing[id]={x:rx,y,r:rr,fill:fr,ready,colour:ready?COL[1]:g.pl.sub,alpha:ready?1:.6,secs:ready?0:Math.max(1,Math.ceil(left))};}
   callBtns[id]={x:bx,y:y-bh/2,w:bw,h:bh};callShown=true;if(id===spIds[0])callBtn=callBtns[id];
   if(right)fit(x+pad,y,pick,size,cool?g.pl.sub:g.pl.text,Math.max(30,roomR),"left");else fit(x-pad,y,pick,size,cool?g.pl.sub:g.pl.text,Math.max(30,roomL),"right");
   if(sel()<=2&&!map.daily&&!(s.rushes|0)&&sim.callValue&&(!g.P||nowKind==="prev")){const v=sim.callValue();if(v>0){const ps=Math.max(g.P?18:14,size-4),pv=t().callPrev(v);const py=y+bh/2+ps*.75,room=Math.max(30,right?roomR:roomL),px=right?x+pad:x-pad,al=right?"left":"right";
     // parcel-9 (G13 clamp vs D5): a preview too long for its room at the clamped size wraps at the comma instead of running off the board.
     const cut=pv.search(/，|, /);let pb=py+ps*.7;if(minTxt&&cut>0&&fitSize(pv,ps,room)<minTxt){const sz=Math.max(ps,minTxt);fit(px,py,pv.slice(0,cut+1).replace(/[，,]$/,""),sz,COL[1],room,al);fit(px,py+sz*1.15,pv.slice(cut+1).trim(),sz,COL[1],room,al);pb=py+sz*1.85;}
     else fit(px,py,pv,ps,COL[1],room,al);if(g.P)instr.push(pv);
     c.font=font(ps);const pw=Math.min(room,c.measureText(pv).width);chutePrev[id]=right?[px,py-ps*.7,px+pw,pb]:[px-pw,py-ps*.7,px,pb];}}chuteLabel[id]=right?[x+pad,y-size*.7,x+pad+lw,y+size*.7]:[x-pad-lw,y-size*.7,x-pad,y+size*.7];}
 }
 function drawScans(g){
  const pl=g.pl,cell=g.cell,bw=.56*cell;
  for(const id of Object.keys(map.nodes)){const n=map.nodes[id];if(n.type!=="scan")continue;const [x,y]=g.toPx(n.x,n.y);
   const e=edges.find(q=>q.to===id)||edges.find(q=>q.from===id),vert=e&&e.x1===e.x2;
   if(vert)line(x-bw/2+3,y,x+bw/2-3,y,STRIPE_HOT,4);else line(x,y-bw/2+3,x,y+bw/2-3,STRIPE_HOT,4);
  }
 }
 // SCAN labels sit beside the belt (the side with more room; above a level belt), so a parcel on the scan point never covers them.
 function drawScanLabels(g){
  const size=Math.max(15,Math.round(g.cell*.24)),off=.28*g.cell+6,mid=g.area.x+g.area.w/2;
  for(const id of Object.keys(map.nodes)){if(map.nodes[id].type!=="scan")continue;const [x,y]=g.toPx(map.nodes[id].x,map.nodes[id].y);
   const e=edges.find(q=>q.to===id)||edges.find(q=>q.from===id),vert=e&&e.x1===e.x2;
   if(!vert)txt(x,y-off-size*.4,t().scan,size,g.pl.sub);else if(x>mid)txt(x-off,y,t().scan,size,g.pl.sub,"right");else txt(x+off,y,t().scan,size,g.pl.sub,"left");}
 }
 function drawSwitches(g){
  const pl=g.pl,cell=g.cell,sz=.9*cell;
  swIds.forEach((id,i)=>{const [x,y]=at(g,id),o=node(route(id)),n=node(id),lk=sim.locked?sim.locked(id):0,fl=flash[id]||0;
   // Just in time: a gold rim for a moment. Locked (days 5-8): the switch dims and a bar under it runs down.
   if(fl>0)box(x-sz/2-5,y-sz/2-5,sz+10,sz+10,COL[1],15);
   // Day 1: switch 1 pulses gold while the "tap the switch" hint shows.
   else if(needNow&&needNow.wrong&&needNow.sw===id){const k=.5+.5*Math.sin(performance.now()/160),r=4+5*k;c.save();c.globalAlpha=.45+.4*k;box(x-sz/2-r,y-sz/2-r,sz+2*r,sz+2*r,COL[1],15);c.restore();}
   else if(i===0&&hintOn()){const st=sim.state,a=.35+.35*Math.sin(st.t*6),r=4+3*(.5+.5*Math.sin(st.t*6));c.save();c.globalAlpha=a;box(x-sz/2-r,y-sz/2-r,sz+2*r,sz+2*r,COL[1],15);c.restore();}
   // The switch tile for its way (left, right, down) replaces the panel box and the text arrow; "up" keeps the box.
   const dir=ART&&ART.ok()?{"←":"left","→":"right","↓":"down"}[arrowOf(o.x-n.x,o.y-n.y)]:null,face=()=>dir?c.drawImage(ART[dir],x-sz/2,y-sz/2,sz,sz):box(x-sz/2,y-sz/2,sz,sz,pl.panel,12,pl.edge);
   if(lk>0){c.save();c.globalAlpha=.6;face();c.restore();
    const w=sz*Math.min(1,lk/(map.lock||1));box(x-sz/2,y+sz/2+4,w,7,pl.text,3);}
   else face();
   if(!g.P&&i<9)txt(x-sz/2+Math.max(8,cell*.14),y-sz/2+Math.max(8,cell*.15),String(i+1),Math.max(12,Math.round(cell*.22)),pl.sub);});
 }
 // Switch arrows draw after the parcels, so a parcel crossing a switch never hides which way it is set.
 function drawArrows(g){
  const cell=g.cell;
  const s=sim.state,held=heldSet();
  swIds.forEach(id=>{const [x,y]=at(g,id),o=node(route(id)),n=node(id);
   // A parcel on the switch: a plate in the switch's own panel colour keeps the arrow readable on top of it.
   const on=s.parcels.some(p=>{if(held.has(p.id))return false;const q=sim.pos(p);return q&&Math.abs(q.x-n.x)<.6&&Math.abs(q.y-n.y)<.6;});
   if(on)box(x-cell*.3,y-cell*.3,cell*.6,cell*.6,g.pl.panel,10);
   // The big arrow is drawn on every switch, over the tile too, so the way reads at a glance.
   txt(x,y+1,arrowOf(o.x-n.x,o.y-n.y),Math.round(cell*.66),g.pl.text);});
 }
 // Truck width: up to 1.7 cells, narrower when another truck sits close by or the canvas edge is near.
 function truckW(g,id){const a=node(id);let w=1.7*g.cell;
  for(const o of trIds)if(o!==id){const b=node(o),d=Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y))*g.cell;if(d>0)w=Math.min(w,d-.12*g.cell);}
  // A truck in an edge column stays inside the canvas (day 1's narrow board).
  const [x]=at(g,id);w=Math.min(w,2*(x-6),2*(g.w-6-x));return Math.max(.8*g.cell,w);}
 function drawTrucks(g){
  const s=sim.state,pl=g.pl,cell=g.cell,th=.98*cell;
  for(const id of trIds){const [x,y]=at(g,id),tr=s.trucks[id]||{},ci=tr.colour!=null?tr.colour:node(id).colour,col=COL[ci]||COL[0],w=truckW(g,id),away=tr.away>0;
   box(x-w/2,y-th/2,w,th,col+(away?"1e":"48"),15,col);
   // Days 1-2: the truck the nearest box is heading for glows in its colour (plan addendum (h)).
   if(needNow&&needNow.colour===ci&&!away){const k=.5+.5*Math.sin(performance.now()/200);c.save();c.globalAlpha=.35+.35*k;c.lineWidth=4;c.strokeStyle=col;c.beginPath();c.roundRect(x-w/2-6,y-th/2-6,w+12,th+12,17);c.stroke();c.restore();}}
 }
 // Truck names and counts draw after the parcels, so a parcel arriving at a truck never hides its count.
 function drawTruckLabels(g){
  const s=sim.state,pl=g.pl,cell=g.cell,th=.98*cell;
  for(const id of trIds){const [x,y]=at(g,id),tr=s.trucks[id]||{},ci=tr.colour!=null?tr.colour:node(id).colour,w=truckW(g,id),away=tr.away>0;
   fit(x,y-th*.22,t().colour[ci]||"",Math.max(15,Math.round(cell*.25)),away?pl.sub:pl.text,w-8);
   const cap=tr.cap!=null?tr.cap:node(id).cap,ow=outWhy[id];
   // 390 day 3: three trucks are narrower, and a label that would need a size under the phone minimum takes its short form
   // (「装满发车 +20」 → 「发车 +20」, 「新车来了 0/4」 → 「新车 0/4」) instead of running past the truck.
   const sz=Math.max(18,Math.round(cell*(away?.26:.36))),lab=away?(ow&&ow.b!=null&&(node(id).away||0)-tr.away<1.5?[(ow.shipped?t().sentOut:t().fullOut)(ow.b),t().outS(ow.b)]:[t().out(Math.max(1,Math.ceil(tr.away/(toCome()===0?2:1))))]):ow&&ow.back>s.t&&!(tr.load|0)?[t().newTruck(cap),t().newTruckS(cap)]:[(tr.load|0)+"/"+cap];
   fit(x,y+th*.2,lab.find((l,k)=>k===lab.length-1||fitSize(l,sz,w-8)>=minTxt),sz,away?pl.sub:pl.text,w-8);}
 }
 // The bay strip (director 15:34Z gap 1): per bay, "Send now" (+sendPts, next truck in sendAway s) and "Wait till full"
 // (+20, belt backs up), each at least 44 CSS px, below the belt and never over it. Columns follow the trucks left to right.
 function bayStrip(g){if(!map.choice)return [];const ids=trIds.slice().sort((a,b)=>node(a).x-node(b).x),n=ids.length,x0=g.area.x,W=g.area.w,cw=W/n;
  const bh=g.P?Math.max(Math.ceil(44/(g.scale||1))+1,58):44,top=g.area.y+g.area.h+6,out=[];
  ids.forEach((id,i)=>{const x=x0+i*cw+3,w=cw-6;if(g.P){out.push({kind:"send",id,zone:[x,top,x+w,top+bh]});out.push({kind:"wait",id,zone:[x,top+bh+4,x+w,top+2*bh+4]});}
   else{out.push({kind:"send",id,zone:[x,top,x+w/2-2,top+bh]});out.push({kind:"wait",id,zone:[x+w/2+2,top,x+w,top+bh]});}});
  return out;}
 const sendMin=tr=>map.sendMin!=null?map.sendMin:Math.max(1,(tr.cap|0)-1);
 function drawBayStrip(g){if(!map.choice)return;const s=sim.state;
  for(const z of bayStrip(g)){const tr=s.trucks[z.id]||{},col=COL[tr.colour!=null?tr.colour:node(z.id).colour]||g.pl.text,[x0,y0,x1,y1]=z.zone,w=x1-x0,h=y1-y0,cx=(x0+x1)/2,cy=(y0+y1)/2;
   const away=tr.away>0,can=!away&&(tr.load|0)>=sendMin(tr),on=z.kind==="send"?can:!away;
   c.save();if(!on)c.globalAlpha=.45;box(x0,y0,w,h,g.pl.panel,12,col);c.restore();
   if(g.P){const L2=z.kind==="send"?t().sendNow(map.sendPts,map.sendAway):t().waitFull(20,map.fullAway||node(z.id).away|0),sz=19;
    fit(cx,cy-sz*.6,L2[0],sz,on?g.pl.text:g.pl.sub,w-10);fit(cx,cy+sz*.65,z.kind==="send"&&!away&&!can?t().sendNeed(sendMin(tr)):L2[1],sz-2,on?g.pl.sub:g.pl.sub,w-10);}
   else fit(cx,cy,z.kind==="send"?t().sendShort(map.sendPts):t().waitShort(20),16,on?g.pl.text:g.pl.sub,w-8);}}
 const sidingBox=g=>[Math.max(1.5*g.cell,96),Math.max(1.25*g.cell,74)];
 function drawSidings(g){
  const s=sim.state,pl=g.pl,cell=g.cell,[sw,sh]=sidingBox(g);
  for(const id of sdIds){const [x,y]=at(g,id),sd=s.sidings[id]||{held:[],cap:node(id).cap||2},held=sd.held||[];
   box(x-sw/2,y-sh/2,sw,sh,pl.panel,12,pl.edge);
   fit(x,y-sh/2+13,t().siding(held.length,sd.cap||2),18,pl.text,sw-10);
   const hc=Math.min(sh-40,.5*cell+6);
   held.forEach((pid,i)=>{const p=s.parcels.find(q=>q.id===pid);if(p)drawParcel(g,p,x+(i-(held.length-1)/2)*sw*.4,y+10,hc);});
   fit(x,y+sh/2+13,t().tap,16,held.length?pl.text:pl.sub,Math.max(sw,1.9*cell));}
 }
 const heldSet=()=>{const out=new Set();for(const id of sdIds)for(const pid of (sim.state.sidings[id]?.held||[]))out.add(pid);return out;};
 function drawParcels(g){
  const s=sim.state,held=heldSet(),hc=.62*g.cell,near=new Map(),lanes={};
  // Where each parcel on a truck's last belt is shown, as belt distance from the truck (see below).
  for(const p of s.parcels){const to=node(p.to);if(!to||to.type!=="truck"||!p.len||held.has(p.id))continue;(lanes[p.from+">"+p.to]=lanes[p.from+">"+p.to]||[]).push(p);}
  for(const list of Object.values(lanes)){list.sort((a,b)=>(a.len-a.d)-(b.len-b.d));const len=list[0].len,keep=Math.min(.8,Math.max(0,len-.3)),away=s.trucks[list[0].to]?.away>0;let prev=-1;
   for(const p of list){const rem=Math.max(0,p.len-p.d);let show=Math.max(rem,keep);if(away&&prev>=0)show=Math.max(show,prev+.7);show=Math.min(show,Math.max(rem,len));near.set(p.id,show);prev=show;if(!away)break;}}
  for(const p of s.parcels){if(held.has(p.id)||(p.from===p.to&&node(p.from)?.type==="siding"))continue;
   const q=sim.pos(p);if(!q)continue;let [x,y]=g.toPx(q.x,q.y);
   // Near its truck a parcel stops 0.8 cell short, just above the truck box, so it never covers the truck's name.
   // One sliding into a present truck fades out over that last 0.8 cell; those waiting for an away truck queue up
   // the belt behind it, 0.7 cell apart.
   const to=node(p.to);let alpha=1;
   if(to&&to.type==="truck"&&p.len){const rem=Math.max(0,p.len-p.d),show=near.get(p.id);
    if(show!=null&&show>rem){const a=node(p.from),dx=to.x-a.x,dy=to.y-a.y,l=Math.hypot(dx,dy)||1,back=(show-rem)*g.cell;x-=dx/l*back;y-=dy/l*back;
     if(!(s.trucks[p.to]?.away>0))alpha=rem/show;}}
   if(alpha<=0.02)continue;
   if(alpha<1){c.save();c.globalAlpha=alpha;drawParcel(g,p,x,y,hc);c.restore();}else drawParcel(g,p,x,y,hc);
   // A box held for its away truck wears a pause mark (two bars in a dark disc) at its top right: it waits, it is not stuck.
   if(to&&to.type==="truck"&&s.trucks[p.to]?.away>0&&(p.waiting||p.len-p.d<0.05)){const r=Math.max(9,hc*.26),bx=x+hc/2-r*.3,by=y-hc/2+r*.3;
    c.save();c.fillStyle=INK;c.strokeStyle="#f6eeff";c.lineWidth=2;c.beginPath();c.arc(bx,by,r,0,Math.PI*2);c.fill();c.stroke();
    c.fillStyle="#f6eeff";c.fillRect(bx-r*.42,by-r*.45,r*.28,r*.9);c.fillRect(bx+r*.14,by-r*.45,r*.28,r*.9);c.restore();}}
 }
 // Plan addendum (g): the one next goal, ranked: the guide's verb, today's new rule until it is met, the stars in reach, the
 // day's cap, finishing, then the Rush medal. Each string is capped (about 28 en / 14 zh characters) so it fits one line.
 function findNeed(){needNow=null;if(sel()>1||map.daily||map.endless||guide)return;const s=sim.state;let best=null;
  for(const p of s.parcels){if(p.from===p.to||(p.kind==="mystery"&&!p.revealed))continue;const to=node(p.to);if(!to||to.type!=="switch"||(sim.closed&&sim.closed(p.to)))continue;
   const wrong=endColour(route(p.to))!==p.colour&&endColour(to.out[1-(s.switches[p.to]|0)])===p.colour,rem=p.len-p.d;if(!best||rem<best.rem)best={sw:p.to,colour:p.colour,wrong,rem};}
  if(!best)for(const p of s.parcels){if(p.from===p.to)continue;const to=node(p.to);if(to&&to.type==="truck"){best={sw:null,colour:p.colour,wrong:false,rem:0};break;}}
  needNow=best;}
 function goalText(){const s=sim.state,G=t().goal,left=Math.max(0,toCome());
  if(guide)return ""; // the coach banner says it; the goal banner never stacks under it (C fix 6)
  if(sameOrder&&s.t<6&&!map.endless)return G.same;
  if(map.endless){const nx=(map.starAt||[]).find(v=>v>(s.delivered|0));return nx?G.otStar(nx-(s.delivered|0)):G.medalWon;}
  const id=map.id;
  if(map.closed&&!s.opened)return G.bay(Math.max(1,(map.closed.at|0)-(s.spawned|0)));
  if(id==="m3"&&!s.lessonDone)return G.siding;
  if(id==="m4"&&!mysteryOk)return G.myst;
  if(id==="m5"&&s.t<25)return G.loop;
  if(id==="m6"&&!(s.expressOk|0)&&s.t<40)return G.express;
  if(id==="m7"&&s.t<25)return G.chutes;
  const cap=s.maxReturns||5,r=s.returns|0;
  if(!map.noFail&&!map.passAtCap&&cap-r<=3)return G.fail(cap-r); // Day 2 cannot be failed (B2)
  const st=liveStars(s),a2=map.allow2!=null?map.allow2:2;
  if(st===3)return G.three;
  if(st===2)return G.two(a2-r+1);
  if(medalOn()&&s.score<map.target&&left>3)return G.medal(Math.ceil(map.target-s.score));
  return medalOn()&&s.score>=map.target?G.medalWon:G.finish(left,s.parcels.length);}
 function status(g){
  const s=sim.state,m=map;
  for(const id of trIds){const tr=s.trucks[id];if(tr&&tr.away>0)return t().away(t().colour[tr.colour!=null?tr.colour:node(id).colour],Math.ceil(tr.away));}
  for(const id of sdIds)if((s.sidings[id]?.held||[]).length)return t().release;
  // Desktop key line (PP2): the siding key only on a day with a siding, the NEXT NOW key once its button shows.
  return !g.P?t().keys.split(" · ").filter((k,i)=>i===0||i===1&&sdIds.length||i===2&&callBtn).join(" · "):"";
 }
 // The third star as a race you can see: a bar from 0 to the day's target. The plain part is what sorting has earned,
 // the gold part what early calls have added, so a player sees while the day runs how far calling has taken them.
 function goalBar(g,x,y,w){const s=sim.state;if(!medalOn()||map.endless)return;
  const T0=map.target,sc=Math.max(0,Math.floor(s.score||0)),ep=Math.min(s.earlyPts|0,sc),px=v=>Math.min(1,v/T0)*w,a=px(sc-ep),b=px(sc);
  box(x,y,w,10,"#ffffff30",5);if(a>=10)box(x,y,a,10,g.pl.sub,5);if(b-a>=4)box(x+a,y,b-a,10,COL[1],Math.min(5,(b-a)/2));}
 // Phone: the next three boxes, numbered in the order they come out (e15c1dcc fix 2; the order repeats on every try of
 // the day). Drawn again over a coach frame so the frame never hides a chip.
 function nextRow(g){if(!g.P||map.endless)return;const up=sim.upcoming?sim.upcoming(3):[];if(!up.length)return;
  txt(40,182,t().nextBox,20,g.pl.sub,"left");c.font=font(20);const x0=40+c.measureText(t().nextBox).width+22;
  up.forEach((q,k)=>{const x=x0+k*40;box(x-15,167,30,30,COL[q.colour]||g.pl.sub,7,"#ffffffb0");txt(x,182,q.kind==="mystery"?"?":String(k+1),16,INK);});}
 function hud(g){
  const s=sim.state,pl=g.pl,head=dayLabel()+" · "+L(map.baseName||map.name)+" · "+count(s);
  // The belt's speed-up (streak, early calls, overtime) shows once it is noticeable.
  const bm=s.speedMul||1,belt=bm>=1.05?" · "+t().belt+" ×"+bm.toFixed(2):"",st=s.streak|0;
  // The early-call total is live, so a player sees what their calls are worth while the day runs (scorer A, fix 1).
  const ep=s.earlyPts|0,sub=t().returns+" "+(s.returns|0)+(noCap()?"":"/"+(s.maxReturns||5))+" · "+t().score+" "+Math.floor(s.score||0)+(medalOn()?" · "+mAt():"")+(ep?" · "+t().early(ep):"")+(bm>=1.05?" · ×"+bm.toFixed(2):"");
  if(g.P){
   // Three lines: the day and its clock; delivered and what is still to come (the day ends when that is 0 and all landed);
   // returns against the cap with the stars as they stand, and the score (85dc56f6 stranger fixes 1, 4, 5).
   // Two lines (director item 4, scorer C fix 6): the day, its clock and the returns; then delivered, still to come,
   // the stars as they stand and the score.
   const l1=dayLabel()+" · "+t().time(clock(s))+" · "+t().returns+" "+(s.returns|0)+(noCap()?"":"/"+(s.maxReturns||5));
   // Line 2 stays short enough for 20 px at 390 (C a928e998: it shrank to tiny type): no belt factor, a short "to come".
   // parcel-8 (director 16:55Z fix 2): line 2 is drawn at 12 CSS px or more at 390 and 320 (21 canvas px at 320), in
   // mixed-case short words so it fits 456 px without shrinking. "to go" counts every box not yet delivered (on the belt
   // too), so the two numbers add up to the day's total (C 795161c0: "Sent 3/26 · 20 left" did not).
   // parcel-8b: "medal N" made the line too long for 12 CSS px at 320 with a four-digit score, so when the full line does
   // not fit at that size the "N to go" part drops ("Sent 7/8" already says how many are left; no two numbers to add up).
   const mn=Math.max(21,Math.ceil(12.2/(g.scale||1))),tail=" · "+t().score2+" "+Math.floor(s.score||0)+(medalOn()?" · "+mAt():""),
    l2a=t().hud2Done+" "+count(s)+(map.endless?"":" · "+t().hud2Left(Math.max(0,(s.total|0)-(s.delivered|0)))+" · "+starTxt(liveStars(s)))+tail,
    // parcel-9 G3: the short forms keep "N to go" so the two numbers still add up: first tighter separators, then no stars
    // (the stars are also on the goal line under the bar).
    l2b=l2a.split(" · ").join("·"),l2c=t().hud2Done+" "+count(s)+(map.endless?"":"·"+t().hud2Left(Math.max(0,(s.total|0)-(s.delivered|0))))+tail.split(" · ").join("·"),
    // Round 2 (the score now has its label): last, without "N to go", as parcel-8b did, when even that does not fit.
    l2d=t().hud2Done+" "+count(s)+tail.split(" · ").join("·"),
    // fix 2 (review round 2 N3): the day-2 line that teaches the medal ("Rush medal: score N") is long, so at 320 it drops
    // "Sent" too and keeps the score next to the medal at full size.
    l2e=medalTeach()?tail.slice(3):"",
    l2=fitSize(l2a,mn,456)>=mn?l2a:fitSize(l2b,mn,456)>=mn?l2b:fitSize(l2c,mn,456)>=mn?l2c:fitSize(l2d,mn,456)>=mn||!l2e?l2d:l2e,
    s2=fitSize(l2,mn,456);hud2={text:l2,size:s2,css:s2*(g.scale||1)};
   box(30,16,480,96,pl.head,15,pl.headEdge);fit(270,44,l1,22,starFx>0||(s.returns|0)>=(s.maxReturns||5)-1&&!noCap()?BAD:pl.text,456);txt(270,82,l2,s2,pl.text,"center");goalBar(g,30,116,480);
   const gl=goalText();if(gl){instr.push(gl);c.font=font(20);const gw=c.measureText(gl).width+28;box(270-gw/2,128,gw,30,INK,10,COL[1]);fit(270,143,gl,20,COL[1],500);}
   // The next three boxes, numbered in the order they come out (e15c1dcc fix 2; the order repeats on every try of the day).
   nextRow(g);
   // The hint line keeps at least 8 px clear of the truck labels (director item 4), below the lowest truck (wrapped, never shrunk).
   let tb=0;for(const id of trIds){const [,ty]=at(g,id);tb=Math.max(tb,ty+.49*g.cell);}hintY=Math.max(930,tb+8+12);
   const ln=pops.find(q=>q.lane);if(nowKind==="lane"&&ln){instr.push(ln.text);fit2(270,hintY,ln.text,22,ln.col,500);}else if(nowKind==="status"){const st=status(g);instr.push(st);fit2(270,hintY,st,20,pl.sub,500);}return;}
  // Side columns, public parcel boxes and text only. Left: the next parcels to enter, then returns, streak, express and score.
  // Right: the day header, the truck list, the sidings and the current hint.
  const rx=855;box(764,12,184,128,pl.head,15,pl.headEdge);
  fit(rx,34,dayLabel(),15,pl.sub,168);fit(rx,60,L(map.baseName||map.name),20,pl.text,168);fit(rx,96,count(s),30,pl.text,168);
  fit(rx,124,t().delivered+" · "+t().time(clock(s)),15,pl.sub,168);
  // The goal line may wrap to 2 lines (1280 en 「No wrong truck: ★★★」); the truck list starts below it, never over it.
  let glN=0;{const gl=goalText();if(gl)for(const [k,l] of wrap(gl,176,16).slice(0,2).entries()){txt(rx,158+k*20,l,16,COL[1]);glN=k+1;}}
  let y=34;const lx=105,next=sim.upcoming?sim.upcoming(4):[],more=Math.max(0,toCome()-next.length);
  txt(lx,y,t().next,15,pl.sub);y+=40;
  next.forEach((q,i)=>{drawParcel(g,{id:-1-i,colour:q.colour==null?0:q.colour,kind:q.kind,revealed:false},48,y,46);
   const name=q.kind==="mystery"?t().kindName.mystery:t().colour[q.colour]||"";
   // Second line: express, and on a map with two chutes the chute it drops from.
   const sp=map.spawns||[],xs=sp.map(id=>node(id).x),side=sp.length>1&&q.spawn!=null?(node(q.spawn).x<=Math.min(...xs)?0:1):-1;
   // One line each for express and the chute, at the HUD's 15 px (never squeezed into one line).
   const subs=[q.kind==="express"?t().kindName.express:"",side>=0?t().chute[side]:""].filter(Boolean),top=y-9*subs.length;
   fit(128,top,name,16,q.kind==="mystery"?pl.text:COL[q.colour]||pl.text,124,"center");
   subs.forEach((str,k)=>fit(128,top+19*(k+1),str,15,pl.sub,128,"center"));y+=subs.length>1?66:56;});
  if(!next.length){txt(lx,y,"—",22,pl.sub);y+=40;}
  if(more&&!map.endless)fit(lx,y-12,t().toCome(more),15,pl.sub,196);
  if(next.length&&s.phase==="play"&&callBtn)for(const l of wrap(t().callQ,190,15).slice(0,2)){y+=21;txt(lx,y-10,l,15,pl.text);}
  y=Math.max(y+34,330);
  txt(lx,y,t().returns,15,pl.sub);txt(lx,y+30,(s.returns|0)+(noCap()?"":"/"+(s.maxReturns||5)),30,!noCap()&&(s.returns|0)>=(s.maxReturns||5)-1?BAD:pl.text);if(!map.endless)txt(lx,y+62,starTxt(liveStars(s)),22,COL[1]);y+=96;
  // The streak number grows with the streak (gold from 8 on); the belt speed-up sits under it.
  txt(lx,y,t().streak,15,pl.sub);txt(lx,y+28,"×"+st,26+Math.min(st,12),st>=8?COL[1]:pl.text);if(belt)fit(lx,y+58,t().belt+" ×"+bm.toFixed(2),15,pl.sub,190);y+=92;
  if(map.parcels&&map.parcels.express){txt(lx,y,t().express,15,pl.sub);txt(lx,y+26,(s.expressOk|0)+" · "+t().late+" "+(s.expressLate|0),18,pl.text);y+=70;}
  txt(lx,y,t().score,15,pl.sub);txt(lx,y+30,String(Math.floor(s.score||0)),30,map.target&&s.score>=map.target?COL[1]:pl.text);
  if(medalOn())fit(lx,y+60,(medalTeach()?t().targetTeach:t().target)+" "+map.target+((s.earlyPts|0)?" · "+t().early(s.earlyPts|0):""),15,pl.sub,190);
  goalBar(g,lx-90,y+70,180);hudAt=[lx,y-14];
  y=glN>1?202:178;txt(rx,y,t().trucks,15,pl.sub);y+=32;
  for(const id of trIds){const tr=s.trucks[id]||{},ci=tr.colour!=null?tr.colour:node(id).colour;
   fit(rx,y,t().colour[ci]+" "+(tr.away>0?t().out(Math.ceil(tr.away)):(tr.load|0)+"/"+(tr.cap!=null?tr.cap:node(id).cap)),18,COL[ci]||pl.text,190);y+=30;}
  for(const id of sdIds){const sd=s.sidings[id]||{held:[],cap:2};y+=8;fit(rx,y,t().siding((sd.held||[]).length,sd.cap||2),17,pl.text,190);y+=28;}
  y+=24;const ln=pops.find(q=>q.lane);for(const l of wrap(ln?ln.text:status(g),186,ln?18:15).slice(0,8)){txt(rx,y,l,ln?18:15,ln?ln.col:pl.sub);y+=ln?25:22;}
 }
 const hintOn=()=>false; // the guided first run (drawGuide) replaces the old day 1 hint
 function drawHint(g){
  const s=sim.state;if(!hintOn())return;
  // Beside the switch, above its right belt, so the boxes riding down to it never cross the hint.
  const [x,y]=at(g,swIds[0]),hy=y-g.cell*.75;
  c.font=font(20);const hw=c.measureText(t().hint).width/2+6,hx=Math.max(hw,Math.min(g.w-hw,x+.45*g.cell+8+hw));
  txt(hx,hy,t().hint,20,COL[1]);
 }
 // ---- Guided first run (GAMEPLAY-PLAN b/c): the belt waits while one target is lit; only that target takes the tap.
 // Day 1: flip twice, then call a box early. Day 2: send a truck. Day 3: release the siding. Each once per day played.
 const endColour=id=>{let n=id;for(let i=0;i<40&&n!=null;i++){const v=node(n);if(!v)return null;if(v.type==="truck")return v.colour;if(v.type==="siding")return null;n=route(n);}return null;};
 // Director 15:58Z item 1: the Day 2 coach rings only the nearest box riding into a switch, by colour, while it is still
 // before the switch; when that box's way is already right it asks for no tap and says 「这件已经对了 ✓」.
 let PATHS=null,PMAP=null;
 const reach=(id,col)=>{if(id==null||col==null)return false;const v=node(id);if(!v)return false;if(v.type==="truck")return v.colour===col;
  if(PMAP!==map){PMAP=map;PATHS=TRACK.paths?TRACK.paths(map):null;}return !!(PATHS&&PATHS[id]&&PATHS[id][col]);};
 const nearestIn=id=>{let b=null;for(const q of sim.state.parcels)if(q.to===id&&q.from!==q.to&&(!b||q.len-q.d<b.len-b.d))b=q;return b;};
 const onTile=id=>sim.lockedBy?!!sim.lockedBy(id):sim.state.parcels.some(q=>q.from===id&&q.from!==q.to&&q.d<0.8);
 const sideOf=(sw,to)=>{const a=node(sw),b=node(to);return t().side[arrowOf(b.x-a.x,b.y-a.y)]||"";};
 function guideCheck(){
  const s=sim.state,d=sel();
  // The truck coach never holds the belt; it leaves after its read time + 3 s (so the Day 3 siding coaches can follow),
  // or once a box of its colour is on its way, and is not shown again.
  if(guide&&guide.kind==="truck"){const tr=s.trucks[guide.id];if(!tr||tr.away>0||s.t-guideSince>readT(guide.text)+3||s.parcels.some(p=>p.from!==p.to&&p.colour===tr.colour)){gDone.ship=1;guide=null;}}
  if(map.choice&&!gDone.choice&&!map.endless&&Object.keys(s.trucks).some(id=>{const tr=s.trucks[id];return !(tr.away>0)&&(tr.load|0)>=sendMin(tr);})){gDone.choice=1;say(t().choiceName(map.sendPts,map.sendAway,20),COL[1],5);}
  if(guide||s.phase!=="play"||map.daily||map.endless||s.t<guideOff)return;
  if(d===0&&(gDone.flip|0)<2){for(const p of s.parcels){if(p.from===p.to||node(p.to).type!=="switch")continue;
    if(p.len-p.d<=(s.t<60?1.05:2.4)&&endColour(route(p.to))!==p.colour&&endColour(node(p.to).out[1-(s.switches[p.to]|0)])===p.colour){
     guide={kind:"switch",id:p.to,text:gDone.flip?t().gFlip2:t().gFlip,key:"flip",pid:p.id};return;}}}
  // Day 2 opens like day 1: the belt waits at the first decision on each switch, the new switch on its own.
  // The switch that opens with the pink bay is always taught once, at its first pink box (e15c1dcc fix 4).
  // parcel-10 (C f244cf3c deciding fix 2): the Day 2 switch coach (and its 「这件已经对了」 line) waits for a real mistake,
  // a box at a wrong truck, so the switch decision Day 2 adds stays the player's. Day 1 keeps its full tutorial.
  if(d===1&&(gDone.d2miss|0)>0){const isNew=id=>id===map.newSw||!!(map.closed&&map.closed.nodes.includes(id));for(const p of s.parcels){if(p.from===p.to||node(p.to).type!=="switch"||(gDone["sw:"+p.to]|0)>=(isNew(p.to)?2:1))continue;
    if((gDone.flip2|0)>=2&&!isNew(p.to))continue;
    // The belt keeps running under this coach, so it comes about 2 s before the box reaches its switch, only for the
    // nearest box riding in, and never while another box is on the tile.
    if(p.len-p.d>2.4||p.len-p.d<Math.max(.5,(sim.enterAt||0)+.1)||nearestIn(p.to)!==p||onTile(p.to)||(p.kind==="mystery"&&!p.revealed))continue;
    const cur=route(p.to),alt=node(p.to).out[1-(s.switches[p.to]|0)];
    if(reach(cur,p.colour)){if(!gDone["ok:"+p.to]){gDone["ok:"+p.to]=1;say(t().gRight,COL[1],2);}continue;}
    if(reach(alt,p.colour)){
     guide={kind:"switch",id:p.to,text:(gDone.flip2||isNew(p.to)?t().gNewSw:t().gFlipD2)(t().colour[p.colour]||"",sideOf(p.to,alt)),key:"flip2",sw:p.to,pid:p.id};return;}}}
  // A player who already sorts on their own (three boxes in) still gets the call guide.
  // parcel-8b2: Day 1 has 8 boxes, so "10 s in and 4 still to come" left about a 1 s window and the teach could be
  // missed (the NEXT NOW button stays hidden until it). It now opens after two gaps with 3 still to come.
  // Human pace: the slower Day 1 belt (0.82) has 3 boxes riding at once most of the time, so the window allows 3, and
  // a player who flips before the flip coach shows has 2 boxes delivered (not 3) while 3 are still to come.
  if(d===0&&((gDone.flip|0)>=2||s.delivered>=2)&&!gDone.call&&!(s.rushes|0)&&s.t>=Math.min(10,(map.parcels.first||0)+2*(map.parcels.gap||3))&&toCome()>2&&s.parcels.filter(q=>q.from!==q.to).length<=3
   // parcel-12 (C 9effe874 fix 1): "boxes still to drop" is toCome(), which counts a forgiven box riding round again;
   // s.total does not, so one Day 1 mistake used to close this window for good.
   // The coach holds the belt, so raise it only while a call would be taken (sp11 Day 1 hang at 8d168a6f8).
   &&(!sim.callValue||sim.callValue()>0)
   // and only while every switch is already right, for the boxes on the belt and the box it would drop (director fix 6).
   &&s.parcels.every(q=>q.from===q.to||node(q.to)?.type!=="switch"||endColour(q.to)===q.colour)&&(()=>{const nx=sim.upcoming?sim.upcoming(1)[0]:null;return !nx||nx.colour==null||endColour(spIds[0])===nx.colour;})()){
   guide={kind:"chute",id:spIds[0],text:t().gCall,key:"call"};return;}
  if(d===2&&!map.choice&&!gDone.ship&&(map.id!=="m3"||s.lessonDone)&&s.opened!==false&&(s.spawned|0)>=12&&s.delivered>=8&&!s.parcels.some(p=>p.from!==p.to)){const held=heldSet(),nx2=sim.upcoming?sim.upcoming(2):[];for(const id of trIds){const tr=s.trucks[id];if(tr&&!(tr.away>0)&&tr.load>=1&&!s.parcels.some(p=>!held.has(p.id)&&p.colour===tr.colour)&&!nx2.some(q=>q.colour===tr.colour)){guide={kind:"truck",id,text:t().gShip(node(id).away|0),key:"ship",at:s.t};return;}}}
  // Day 3: the first box whose truck is away, near a switch with a siding, is parked under a guide (85dc56f6 fix 7).
  if(d===2&&!gDone.park){for(const p of s.parcels){if(p.from===p.to||node(p.to).type!=="switch")continue;const outs=node(p.to).out,k=outs.findIndex(o=>node(o).type==="siding");if(k<0)continue;
    const tr=Object.values(s.trucks).find(x=>x.colour===p.colour);if(!tr||!(tr.away>0)||p.len-p.d>2.4)continue;
    if((s.switches[p.to]|0)!==k){guide={kind:"switch",id:p.to,text:t().gPark,key:"park",pid:p.id};return;}}}
  if(d===2&&!gDone.release){for(const id of sdIds){const sd=s.sidings[id];if(!sd||!sd.held.length)continue;const q=s.parcels.find(x=>x.id===sd.held[0]);
    const tr=q&&Object.values(s.trucks).find(x=>x.colour===q.colour);if(tr&&!(tr.away>0)){guide={kind:"siding",id,text:t().gRelease,key:"release"};return;}}}
 }
 // map.closed: a shut bay is dimmed (its switch tile under the boxes, its belt and truck over everything) with when it opens.
 function drawClosed(g,pass){const cs=map.closed;if(!cs||!sim.closed||sim.state.opened)return;const set=new Set(cs.nodes),cell=g.cell,s=sim.state;
  c.save();c.globalAlpha=.78;c.fillStyle=INK;c.strokeStyle=INK;
  if(!pass){for(const id of cs.nodes){if(node(id).type!=="switch")continue;const [x,y]=at(g,id),sz=.9*cell;box(x-sz/2-4,y-sz/2-4,sz+8,sz+8,INK,14);}c.restore();return;}
  c.lineCap="round";c.lineWidth=.62*cell;
  for(const [a,b] of map.edges){if(!(set.has(a)&&node(a).type!=="switch"||set.has(b)&&node(b).type!=="switch"))continue;const [x0,y0]=at(g,a),[x1,y1]=at(g,b);c.beginPath();c.moveTo(x0,y0);c.lineTo(x1,y1);c.stroke();}
  for(const id of cs.nodes){if(node(id).type!=="truck")continue;const [x,y]=at(g,id),w=truckW(g,id),th=.98*cell;box(x-w/2-3,y-th/2-3,w+6,th+6,INK,15);}
  c.restore();
  for(const id of cs.nodes){if(node(id).type!=="truck")continue;const [x,y]=at(g,id),w=truckW(g,id);fit(x,y,t().opensIn(Math.max(1,(cs.at|0)-(s.spawned|0))),g.P?20:16,g.pl.text,w+cell*.6);}
 }
 // Plan (e): every tap answers with a 100 ms light flash over its target (the tick or tone comes from the event).
 function drawTap(){if(!tapFx||tapFx.life<=0)return;const [x0,y0,x1,y1]=tapFx.zone;c.save();c.globalAlpha=Math.min(1,tapFx.life/.1)*.35;box(x0,y0,x1-x0,y1-y0,"#f6eeff",12);c.restore();}
 function guideZone(g){const z=zones(g).find(q=>q.kind===guide.kind&&q.id===guide.id);if(!z)return null;let zn=z.zone.slice();
  for(const lb of guide.kind==="chute"?[chuteLabel[guide.id],chutePrev[guide.id]]:[])if(lb)zn=[Math.min(zn[0],lb[0]),Math.min(zn[1],lb[1]),Math.max(zn[2],lb[2]),Math.max(zn[3],lb[3])];return zn;}
 function drawGuide(g){
  if(!guide)return;const zn=guideZone(g);if(!zn)return;const [x0,y0,x1,y1]=zn,pad=6,a=x0-pad,top0=g.P?Math.max(y0-pad,162):Math.max(y0-pad,4),b=top0,w=x1-x0+2*pad,h=y1+pad-top0;
  // Dim everything but the target, ring it in pulsing gold, and put the prompt beside it (at most 8 words).
  if(holding()){c.save();c.globalAlpha=.55;c.fillStyle=INK;c.fillRect(0,0,g.w,b);c.fillRect(0,b+h,g.w,g.h-b-h);c.fillRect(0,b,a,h);c.fillRect(a+w,b,g.w-a-w,h);c.restore();}
  const k=.5+.5*Math.sin(performance.now()/180);c.save();c.lineWidth=3+3*k;c.strokeStyle=COL[1];c.beginPath();c.roundRect(a,b,w,h,12);c.stroke();c.restore();
  const size=g.P?26:22,lines=wrap(guide.text,g.w-48,size),lh=size*1.25,bh=lines.length*lh+size*.45;c.font=font(size);
  const tw=Math.max(...lines.map(l=>c.measureText(l).width))+28,cx=Math.max(tw/2+4,Math.min(g.w-tw/2-4,a+w/2));
  const top=b+h+12+bh<g.h-50?b+h+12:b-12-bh;
  box(cx-tw/2,top,tw,bh,INK,12,COL[1]);lines.forEach((l,k)=>txt(cx,top+size*.22+lh*(k+.5),l,size,COL[1]));if(g.P)instr.push(guide.text);
 }
 // A coach that holds the belt never waits on an action the sim refused (8d168a6f8 Day 1 hang): it steps aside and
 // no coach comes back until the belt has run 1 s.
 // Only Day 1's first minute holds and dims the belt under a coach; every later coach lets the belt run (director 14:36Z fix 3).
 // The switch commit point (director 14:36Z fix 1): once a box has gone through a switch, a flip no longer steers it,
 // so the tile is ringed in that box's colour while it is still on the first stretch past the switch.
 function drawCommit(g){const s=sim.state;for(const id of swIds){const p=s.parcels.find(q=>q.from===id&&q.from!==q.to&&q.d<.8);if(!p)continue;
  const [x,y]=at(g,id),r=g.cell*.5;c.save();c.lineWidth=Math.max(3,g.cell*.07);c.strokeStyle=p.kind==="mystery"&&!p.revealed?g.pl.text:COL[p.colour]||g.pl.text;
  c.globalAlpha=1-p.d/.8*.6;c.beginPath();c.roundRect(x-r,y-r,2*r,2*r,10);c.stroke();c.restore();}}
 // Director 16:55Z fix 1: the lock line sits beside its switch, on a side free of belts and boxes, and only while that
 // switch is locked (its box is still through it). No free side: it falls back to the hint lane under the board.
 // Human pace (A3, scorer 01:44Z): a lane line already showing keeps the phone's now slot until it has had its read
 // time; the lock tag (state-bound, beside its switch) waits for it.
 function pickNow(g){const st0=g.P?status(g):"";nowKind=!g.P?"":lockTag&&lockTag.life>0&&sim.state.phase==="play"&&!pops.some(q=>q.lane&&q.on>0&&q.on<q.min+.1)?"lock":pops.some(q=>q.lane)?"lane":shortOk(st0)?"status":"prev";}
 function drawLockTag(g){lockRect=null;lockMiss=null;if(!lockTag)return;const s=sim.state,id=lockTag.id;
  if(lockTag.life<=0){lockTag=null;pickNow(g);return;}
  if(!(sim.lockedBy?sim.lockedBy(id):s.parcels.some(q=>q.from===id&&q.from!==q.to&&q.d<.8))){lockTag=null;lockClears++;say(t().lockClear,COL[1],1.3);pickNow(g);return;}
  const size=Math.max(g.pl.pop-4,Math.ceil(13/(g.scale||1))),A=g.area||{x:0,y:0,w:g.w,h:g.h},[sx,sy]=at(g,id),d=.62*g.cell,bw=.56*g.cell,hc=.62*g.cell,m=bw/2+4;
  const obs=edges.map(e=>seg(g,e)).map(q=>[Math.min(q.x1,q.x2)-bw/2,Math.min(q.y1,q.y2)-bw/2,Math.max(q.x1,q.x2)+bw/2,Math.max(q.y1,q.y2)+bw/2]);
  for(const p of s.parcels){const q=sim.pos(p);if(!q)continue;const [x,y]=g.toPx(q.x,q.y);obs.push([x-hc/2,y-hc/2,x+hc/2,y+hc/2]);}
  for(const n of Object.values(map.nodes))if(n.type==="truck"){const [x,y]=g.toPx(n.x,n.y);obs.push([x-g.cell,y-.6*g.cell,x+g.cell,y+.6*g.cell]);}
  const free=(x,y,w,h)=>x>=A.x&&y>=A.y&&x+w<=A.x+A.w&&y+h<=A.y+A.h&&!obs.some(o=>x<o[2]&&x+w>o[0]&&y<o[3]&&y+h>o[1]);
  let pick=null;c.font=font(size);
  // Widest wrap first; each side tries a few slides along the switch (nearest first), clamped to the yard.
  for(const k of [9,6.5,4.5]){if(pick)break;const lines=wrap(t().lockedBox,Math.min(A.w*.46,Math.max(size*k,2*g.cell)),size),
    w=Math.max(...lines.map(l=>c.measureText(l).width))+16,h=lines.length*size*1.25+8,cl=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
   const ys=[sy-h/2,sy-h+m,sy-m,sy-h,sy].map(v=>cl(v,A.y,A.y+A.h-h)),xs=[sx-w/2,sx+m-w*.15,sx-w*.85-m,sx+m,sx-m-w].map(v=>cl(v,A.x,A.x+A.w-w));
   const cands=[...ys.map(y=>[cl(sx+d,sx+m,A.x+A.w-w),y]),...ys.map(y=>[cl(sx-d-w,A.x,sx-m-w),y]),...xs.map(x=>[x,sy-d-h]),...xs.map(x=>[x,sy+d])];
   for(const [x,y] of cands)if(free(x,y,w,h)){pick={x,y,w,h,lines};break;}
   if(!pick)lockMiss={w,h,sx,sy,A,n:obs.length};}
  if(!pick){if(!pops.some(q=>q.lane&&q.text===t().lockedBox))say(t().lockedBox,COL[1],1.4);if(nowKind)nowKind="lane";return;}
  const {x,y,w,h,lines}=pick;lockRect={x,y,w,h,id};if(g.P)instr.push(t().lockedBox);box(x,y,w,h,g.pl.panel,10,COL[1]);lines.forEach((l,i)=>txt(x+w/2,y+4+size*.62+i*size*1.25,l,size,COL[1],"center"));}
 function toCome(){const s=sim.state;return sim.toCome?sim.toCome():Math.max(0,(s.total|0)-(s.spawned|0));}
 // PA 22:44Z failsafe rule: a coach holds the belt for at most HOLD_MAX seconds of real play time. The belt clock stops
 // under a hold, so the sim's own t never runs the hold out; heldFor counts the held frames. Past that the coach stays
 // on screen as a hint and the belt runs, so a player who never taps still finishes Day 1.
 const HOLD_MAX=8;
 function holding(){return !!guide&&guide.kind!=="truck"&&sel()===0&&!map.daily&&!map.endless&&sim.state.t<60&&heldFor<HOLD_MAX;}
 function unhold(key){if(guide&&guide.key===key){guide=null;guideOff=sim.state.t+1;}}
 function guideDone(key){if(guide&&guide.key===key){gDone[key]=(gDone[key]|0)+1;guide=null;}}
 function draw(){
  if(!sim)return;
  const g=G();instr=[];
  pickNow(g);
  bg();
  findNeed();drawBayStrip(g);drawBelts(g);drawScans(g);drawChutes(g);drawSidings(g);drawTrucks(g);drawSwitches(g);drawArrows(g);drawClosed(g,0);drawParcels(g);if(!(g.P&&lockTag&&nowKind==="lane"))drawLockTag(g);drawTruckLabels(g);drawClosed(g,1);drawScanLabels(g);drawTap();hud(g);drawHint(g);drawGuide(g);if(guide)nextRow(g);
  for(const q of pops){if(q.lane)continue;const size=q.size||g.pl.pop;c.font=font(size);const hw=c.measureText(q.text).width/2+8,x=Math.max(hw,Math.min(g.w-hw,q.x));
   txt(x,q.y-(1-q.life/(q.dur||1))*27,q.text,size,q.col);}
 }
 // Rule H1 (director 19:19Z): the star a miss takes is named at once. ★3 goes with the first wrong truck or late
 // express; ★2 with the return past allow2. said3: the line already names ★3 (the forgiven and the starter lines).
 const lostStars=(ret,said3)=>{const s=sim.state;if(map.endless)return [];const out=[];
  if(!said3&&(s.wrong|0)+(s.expressLate|0)===1)out.push(t().star3Lost);
  if(ret&&(s.returns|0)===(map.allow2!=null?map.allow2:2)+1)out.push(t().star2Lost);return out;};
 const TK=k=>k==="express"?"express":k==="mystery"?"mystery":"normal";
 function onEvent(e){
  if(!sim||!e)return;const s=sim.state,g=G(),p=e.p||{};
  switch(e.type){
   case"spawn":if(p.kind==="express"&&!gDone.express){gDone.express=1;say(t().gExpress,COL[1],2.6);if(map.id==="m6")holdT=1;}
    // Plan (c): one line at the first box of the day's new rule (day 4 ? box, day 5 the loop, day 7 second chute).
    // parcel-11: the day 5 switch lock is gone, so day 5's one new thing is the loop and it speaks at the first box.
    else if(map.id==="m5"&&!gDone.loop){gDone.loop=1;holdT=1;say(t().gLoop,COL[1],2.8);}
    else if(map.id==="m4"&&p.kind==="mystery"&&!gDone.myst){gDone.myst=1;say(t().gMyst,COL[1],2.8);}
    else if(map.id==="m7"&&spIds.length>1&&p.from!==spIds[0]&&!gDone.chutes){gDone.chutes=1;say(t().gChutes,COL[1],2.8);}if(!map.endless&&toCome()===0&&!gDone.lastOut){gDone.lastOut=1;say(t().lastOut,COL[1],3);}api.event("parcel_spawned",{kind:TK(p.kind),color:p.colour});break;
   case"flip":{sfx(e.just?"perfect":"tick");api.vibrate?.(8);if(guide&&guide.kind==="switch"&&guide.id===e.id){if(guide.sw)gDone["sw:"+guide.sw]=(gDone["sw:"+guide.sw]|0)+1;guideDone(guide.key);}
    if(e.just){flash[e.id]=.25;say(t().just,COL[1]);}break;}
   case"closed":{const cs=map.closed,tk=cs&&cs.nodes.find(id=>node(id).type==="truck");say(t().closedMsg(t().colour[node(tk)?.colour]||"",Math.max(1,(cs.at|0)-(s.spawned|0))),g.pl.text,2.2);sfx("drop");break;}
   case"open":{const tk=(e.nodes||[]).find(id=>node(id).type==="truck");say(t().opened(t().colour[node(tk)?.colour]||""),COL[1],3);sfx("shift");api.vibrate?.(20);break;}
   case"locked":{if(!pops.concat(laneQ).some(q=>q.lock===e.id&&q.life>1)){sfx("drop");say(t().locked((e.left||0).toFixed(1)),g.pl.text).lock=e.id;}break;}
   case"ramp":{say(t().ramp(Math.round(((e.mul||1)-1)*100)),COL[1],2.4);sfx("shift");break;}
   // parcel-9 G6 (1): the rush line's count is the HUD's "to go" (every box not yet delivered), not boxes still to come.
   case"peak":{say(t().peak(Math.max(0,(s.total|0)-(s.delivered|0))),COL[1],2);sfx("shift");api.vibrate?.(20);break;}
   case"deliver":{const [x,y]=at(g,e.truck),st=e.streak|0,gain=10+2*Math.min(st,10)+(e.express?30:0);
    if(!g.P)pop((e.express?t().express+" ":"")+"+"+gain,x,y-g.cell*.75,COL[p.colour]||COL[0],g.pl.pop+Math.min(st,12));
    api.burst(x,y,COL[p.colour]||COL[0],15);sfx(st>0&&st%4===0?"perfect":"sort");api.vibrate?.(8);
    if(p.kind==="mystery")mysteryOk++;window.mwMiniDelivered=s.delivered|0;
    api.event("parcel_sorted",{input:"click",color:p.colour,delivered:s.delivered,kind:TK(p.kind),shift:Math.min(sel(),4)+1});break;}
   case"wrong":{if(sel()===1&&!map.daily&&!map.endless)gDone.d2miss=(gDone.d2miss|0)+1;if(e.landed){const [lx2,ly2]=at(g,e.truck);api.burst(lx2,ly2,"#f67f97",9);break;}
    const q0=e.truck?null:sim.pos(p),[x,y]=e.truck?at(g,e.truck):q0?g.toPx(q0.x,q0.y):[g.w/2,g.h/2],first=!e.forgiven&&!e.lost&&!gDone.wrong&&sel()<=2,gm=map.noFail||map.passAtCap?0:s.maxReturns||5;
    say([e.forgiven?t().forgiven:e.lost?t().lost:first?t().gWrong(gm):e.early?t().wrongWay:t().wrong,...lostStars(!e.forgiven,e.forgiven||first&&!gm)].join(" · "),BAD,first?3.2:2.4);if(!e.forgiven&&!e.lost)gDone.wrong=1;
    // The return counted at the wrong branch is named on the box itself, in the frame the HUD count goes up (director fix 5).
    if(e.early&&q0)pop(t().wrongWay,x,y-g.cell*.6,BAD,g.pl.pop);
    api.burst(x,y,"#f67f97",13);api.shake(8);api.vibrate?.(26);sfx("wrong");
    // A return that breaks a streak of 3 or more says so, with a low tone; a box that was called early says that too.
    if(!first&&((e.streakLost|0)>=3||p.called)){say([p.called?t().calledSoon:"",(e.streakLost|0)>=3?t().streakLost(e.streakLost|0):""].filter(Boolean).join(" · "),BAD,2.2);sfx("drop");}
    api.event("parcel_missed",{cause:"wrong_lane",color:p.colour,kind:TK(p.kind)});break;}
   case"late":{const q=sim.pos(p),[x,y]=q?g.toPx(q.x,q.y):[g.w/2,g.h/2];say([t().lateP,...lostStars(true,false)].join(" · "),BAD,2.2);sfx("drop");
    api.event("parcel_missed",{cause:"timeout",color:p.colour,kind:"express"});break;}
   case"truckOut":{outWhy[e.id]={b:e.bonus!=null?e.bonus:20,shipped:!!e.shipped};if(!e.shipped)truckOuts++;if(e.shipped)guideDone("ship");else if(sel()<=2&&!gDone.away){gDone.away=1;say(t().gAwayN(Math.round(map.choice&&map.fullAway?map.fullAway:node(e.id).away||0),map.choice?map.rideCost|0:null),g.pl.text,3);}const [x,y]=at(g,e.id);if(!g.P)pop(e.shipped?t().shipped(e.bonus|0):t().truckOut(e.bonus!=null?e.bonus:20),x,y-g.cell*1.1,COL[s.trucks[e.id]?.colour]||g.pl.text);sfx("truck");break;}
   // Phone (director item 4): no pop over boxes or truck labels; the bay label says 「新车来了 0/4」 for 2 s.
   case"truckBack":{outWhy[e.id]={back:s.t+2};if(!g.P){const [x,y]=at(g,e.id);pop(t().back,x,y-g.cell*.75,g.pl.text);}break;}
   case"ride":{say(t().ride(e.cost|0),BAD,2.2);sfx("drop");break;}
   // C a928e998 (en look): the lock line goes in the hint lane, never across the belt over a box.
   case"lockedBox":{lockTag={id:e.id,life:readT(t().lockedBox)};sfx("drop");break;}
   case"park":holds++;sfx("hold");break;
   case"release":if(guide&&guide.kind==="siding")guideDone("release");s.lessonDone=true;break;
   // A call pops its points and the belt surge at the score, off the belt, so it never covers a box (scorer A fix 3, C's 320 nit).
   case"rush":{guideDone("call");say(t().early(e.points|0)+" · "+t().surge,COL[1]);sfx("tick");break;}
  }
 }
 // End of the day (once): results for the page and the badge code, then the store and finish.
 function end(){
  if(ended)return;ended=true;lastRun=map.id+"|"+api.seed;
  const s=sim.state,r=sim.result(),done=s.phase==="done";
  // The page's card also counts boxes sent round (forgiven); sim.result() itself is unchanged.
  window.mwTrackResult=Object.assign({},r,{forgiven:s.forgiven|0,callSeen:callShown?1:0,seed:api.seed});
  // Overtime is not a day of the week (dayDone stays 0); its parcels count for the overtime badge. early: parcels called early.
  const ot=!!map.endless,dayDone=done&&!ot,overtime=ot?r.delivered|0:0,early=s.rushes|0;
  window.mwParcelResult={dayDone,stars:r.stars,shift:dayNo(),delivered:r.delivered,perfects:0,trucks:truckOuts,early,overtime,seed:api.seed};
  window.mwMiniStats=Object.assign(window.mwMiniStats||{},{delivered:r.delivered,streak:s.streak|0,maxStreak,misses:r.returns,express:r.expressOk|0,gifts:0,shifts:0,
   perfects:0,trucks:truckOuts,holds,mystery:mysteryOk,wild:0,shiftReached:dayNo(),dayDone:dayDone?1:0,stars:ot?0:r.stars|0,overtime,early});
  window.mwMiniDelivered=r.delivered;
  api.info(ot?t().infoOT(r.delivered|0,r.stars|0):t().info(dayNo(),r.delivered|0,r.total|0,r.returns|0,noCap()?0:s.maxReturns||5));
  sfx(done?"day":"over");
  try{TRACK.store?.record(r);}catch(err){console.error(err);}
  api.finish(done);
 }
 // Tap zones in canvas px; a tap inside several goes to the nearest centre.
 function zones(g){
  const z=[];
  swIds.forEach((id,i)=>{const [x,y]=at(g,id);const hh=Math.max(g.half,24/(g.scale||1));z.push({kind:"switch",id,key:i+1,x,y,zone:[x-hh,y-hh,x+hh,y+hh]});});
  for(const id of sdIds){const [x,y]=at(g,id),[sw,sh]=sidingBox(g),hx=Math.max(g.half,sw/2),hy=Math.max(g.half,sh/2);z.push({kind:"siding",id,x,y,zone:[x-hx,y-hy,x+hx,y+hy]});}
  // The chutes (and, on desktop, the next-parcel queue) call the next parcel now.
  for(const q of bayStrip(g)){const [x0,y0,x1,y1]=q.zone;z.push({kind:q.kind,id:q.id,x:(x0+x1)/2,y:(y0+y1)/2,zone:q.zone});}
  for(const id of spIds){const [x,y]=at(g,id),h=Math.min(g.half,.9*g.cell+4);const zb=[x-g.half,y-h,x+g.half,y+h],cb=callBtns[id];
   if(cb){zb[0]=Math.min(zb[0],cb.x);zb[1]=Math.min(zb[1],cb.y);zb[2]=Math.max(zb[2],cb.x+cb.w);zb[3]=Math.max(zb[3],cb.y+cb.h);}z.push({kind:"chute",id,x,y,zone:zb});}
  // From day 2 a tap on a truck at its bay sends it off now.
  if(!map.calm&&!map.noShip)for(const id of trIds){const [x,y]=at(g,id),hw=truckW(g,id)/2,hh=.49*g.cell;z.push({kind:"truck",id,x,y,zone:[x-hw,y-hh,x+hw,y+hh]});}
  if(!g.P)z.push({kind:"chute",id:"queue",x:105,y:170,zone:[8,16,204,320]});
  return z;
 }
 const playing=()=>sim&&sim.state.phase==="play";
 function release(id){const g=G(),[x,y]=at(g,id),sd=sim.state.sidings[id];
  if(!sim.release(id)){pop((sd?.held||[]).length?t().blocked:t().empty,x,y-sidingBox(g)[1]/2-22,BAD);unhold("release");}}
 // The first call of a day that would send a box whose truck is away asks first: tap again within 2.5 s to send it.
 function callNext(){if(!sim.rush)return;const s=sim.state,nx=sim.upcoming?sim.upcoming(1)[0]:null;
  const tr=nx&&nx.colour!=null?Object.values(s.trucks).find(x=>x.colour===nx.colour):null;
  if(tr&&tr.away>0&&!gDone.risk&&!guide){if(riskArm>s.t){gDone.risk=1;sim.rush();return;}riskArm=s.t+2.5;say(t().gRisk,COL[1],2.2);sfx("hold");return;}
  // A refused call never leaves the belt held under the NEXT NOW coach.
  if(!sim.rush()){unhold("call");if(s.phase==="play"&&toCome()>0){const ci=sim.callIn?sim.callIn():0;say(ci>0?t().coolN(Math.ceil(ci)):t().cool,COL[1],Math.max(1.6,ci+1),{cool:ci>0,ck:true});}}}
 return{
  init(){
   const MS=TRACK.MAPS||[];
   map=sel()===MS.length&&TRACK.dailyMap?TRACK.dailyMap(api.seed):sel()===MS.length+1&&TRACK.overtimeMap?TRACK.overtimeMap():MS[sel()]||MS[0];
   // parcel-9 G11: the yard picks taken after earlier days change this day's yard (Days 3-8 only).
   if(!map.daily&&!map.endless&&TRACK.applyPicks&&TRACK.picksFor)map=TRACK.applyPicks(map,TRACK.picksFor(sel()));
   sim=TRACK.createSim({map,seed:api.seed});
   // A retry of the same day and seed gets the same boxes in the same order: say so for the first seconds.
   sameOrder=lastRun===map.id+"|"+api.seed;
   edges=sim.edges();
   const ids=Object.keys(map.nodes),ty=k=>ids.filter(id=>map.nodes[id].type===k);
   swIds=ty("switch");sdIds=ty("siding");trIds=ty("truck");spIds=(map.spawns&&map.spawns.length?map.spawns:ty("spawn")).slice();
   pops=[];laneQ=[];laneGap=0;laneWas=false;endWait=0;outWhy={};callShown=false;callBtn=null;callBtns={};callRing={};lockTag=null;lockRect=null;lockClears=0;waitSaid=-9;hintY=930;lastScore=0;infoT=0;hudAt=null;guide=null;guideOff=0;lastGuide=null;guideSince=0;heldFor=0;tapFx=null;needNow=null;holdT=0;starWas=3;starFx=0;gDone={};riskArm=0;ended=false;truckOuts=0;holds=0;mysteryOk=0;maxStreak=0;
   if(sim.on)sim.on(onEvent);
   // Human pace: the day tip opens the lane 0.6 s after the day starts (A5) and stays its reading time (A3).
   // spec v2 C1: the tip is the day's sorting rule, so it also stays until the first box has reached a truck.
   if(map.tip){say(L(map.tip),COL[1],null,{hold:()=>!((sim.state.delivered|0)+(sim.state.wrong|0)+(sim.state.returns|0))});laneQ.push(pops.pop());laneGap=.6;laneWas=false;}
   window.mwMiniDelivered=0;
   window.mwMiniStats={delivered:0,streak:0,maxStreak:0,misses:0,clean5:0,clean10:0,express:0,gifts:0,shifts:0,perfects:0,trucks:0,holds:0,mystery:0,wild:0,shiftReached:dayNo(),dayDone:0,stars:0,overtime:0,early:0};
   const s=sim.state;api.info(live(s));
  },
  tick(dt){
   if(!sim||ended)return;
   const s=sim.state;
   guideCheck();if(guide!==lastGuide){lastGuide=guide;guideSince=s.t;heldFor=0;}
   // Human pace (A3): a coach stays until its action is done. One tied to a box (pid) goes when that box has gone by
   // (below); one with no box falls back to R + 3 s, so a player who reads it has time to act. The next one waits 1 s.
   if(guide&&!holding()&&guide.kind!=="truck"&&guide.pid==null&&s.t-guideSince>readT(guide.text)+3){guide=null;lastGuide=null;guideOff=s.t+1;}
   // A switch coach is for one box: once that box has gone through (or is gone), the coach goes too (review 95c2725e5).
   if(guide&&guide.pid!=null&&!holding()){const gp=s.parcels.find(q=>q.id===guide.pid);if(!gp||gp.to!==guide.id||guide.key==="flip2"&&(gp.len-gp.d<0.3||reach(route(guide.id),gp.colour))){guide=null;lastGuide=null;guideOff=s.t+.5;}}
   if(holding())heldFor+=dt;
   if(holdT>0)holdT-=dt;else if(!holding())sim.step(dt);
   // The HUD stars flash when one is lost (with the wrong-truck shake).
   {const st=map.endless?3:liveStars(s);if(st<starWas)starFx=1;starWas=st;if(starFx>0)starFx-=dt;}
   // The first box that has to wait at an away truck says why (days 1-3).
   {const w=sim.state.parcels.some(p=>{const v=node(p.to);return v&&v.type==="truck"&&sim.state.trucks[p.to]?.away>0&&p.len-p.d<0.05;});
    if(w&&!gDone.held&&sel()<=2){gDone.held=1;waitSaid=s.t;say(t().gHeld+t().heldCount,COL[1],2.8);}
    else if(w&&s.t-waitSaid>6&&!pops.some(q=>q.lane&&q.life>.5)){waitSaid=s.t;say(t().waitCount,G().pl.text,2.2);}}
   if(s.score!==lastScore){api.add(s.score-lastScore);lastScore=s.score;}
   maxStreak=Math.max(maxStreak,s.streak|0);
   const m=window.mwMiniStats;if(m){m.delivered=s.delivered|0;m.streak=s.streak|0;m.maxStreak=maxStreak;m.misses=s.returns|0;
    if(s.delivered>=5&&!s.returns)m.clean5=1;if(s.delivered>=10&&!s.returns)m.clean10=1;}
   {const vis=!G().P||nowKind==="lane";for(const q of pops){if(q.lane){if(!vis)continue;q.on+=dt;if(q.cool){const ci=sim.callIn?sim.callIn():0;q.text=ci>0?t().coolN(Math.ceil(ci)):t().coolDone;}}q.life-=dt;if(q.lane&&q.hold&&q.hold()&&q.life<.1)q.life=.1;}
    pops=pops.filter(q=>q.life>0);if(laneGap>0)laneGap-=dt;
    {const h=pops.find(q=>q.lane&&q.hold&&q.hold()&&q.on>=q.min+.1);if(h&&laneQ.length){pops=pops.filter(q=>q!==h);h.on=0;h.life=h.min+.1;h.back=true;const n=laneQ.shift();laneQ.unshift(h);pops.push(n);}} /* spec v2 C1: the held tip lends the lane to a waiting line */if(!pops.some(q=>q.lane)&&laneQ.length){if(laneWas)laneGap=.6;laneWas=false;if(laneGap<=0){let n=laneQ.shift();while(n&&n.back&&!n.hold())n=laneQ.shift();if(n)pops.push(n);}}else laneWas=pops.some(q=>q.lane);}for(const k in flash)flash[k]-=dt;if(tapFx)tapFx.life-=dt;if(lockTag&&(!G().P||nowKind==="lock"))lockTag.life-=dt; /* a lock tag waiting behind a lane line keeps its time */
   infoT-=dt;if(infoT<=0){infoT=0.1;api.info(live(s));} // the footer keeps step with the board HUD
   // Human pace (A3, scorer 01:44Z): the result card waits (at most 12 s) until the lane line the last box raised,
    // and any line queued behind it, has had its read time, so the card never covers one early.
    if(s.phase==="done"||s.phase==="over"){endWait+=dt;const ln=pops.find(q=>q.lane);if(!((ln&&ln.on<ln.min+.1||laneQ.length||laneGap>0)&&endWait<12))end();}
  },
  draw,
  down(x,y){
   if(!playing())return;
   const g=G();let best=null,bd=Infinity;
   for(const z of zones(g)){const [x0,y0,x1,y1]=z.zone;if(x<x0||x>x1||y<y0||y>y1)continue;const d=Math.hypot(x-z.x,y-z.y);if(d<bd){bd=d;best=z;}}
   // While a guide waits, its target is one cell bigger on every side, but only as a fallback: a tap that lands on another
   // control still acts on that control, so no tap in flight is ever dropped or redirected (parcel-4 stranger file, fix 1).
   if(guide&&!best){const zn=guideZone(g),c=g.cell;if(zn&&x>=zn[0]-c&&x<=zn[2]+c&&y>=zn[1]-c&&y<=zn[3]+c)best=zones(g).find(q=>q.kind===guide.kind&&q.id===guide.id)||null;}
   if(!best)return;
   tapFx={zone:best.zone,life:.1};
   if(best.kind==="switch")sim.flip(best.id);else if(best.kind==="chute")callNext();else if(best.kind==="truck"||best.kind==="send"){if(sim.ship&&!sim.ship(best.id)&&best.kind==="send"){const tr=sim.state.trucks[best.id];if(tr&&!(tr.away>0))say(t().sendNeed(sendMin(tr)),g.pl.text,1.4);}}
   else if(best.kind==="wait")say(t().waitSay,g.pl.text,1.6);else release(best.id);
  },
  up(){},move(){},
  key(k){
   if(!playing())return;
   if(/^[1-9]$/.test(k)){const id=swIds[+k-1];if(id&&(!holding()||(guide.kind==="switch"&&guide.id===id)))sim.flip(id);return;}
   // Keyboard fallback for every guide: Enter, Space or N does what the highlighted target does.
   if(guide&&(holding()||guide.kind==="truck")&&(k==="Enter"||k===" "||k==="n"||k==="N")){const q=guide;if(q.kind==="switch")sim.flip(q.id);else if(q.kind==="chute")callNext();else if(q.kind==="truck"){if(sim.ship)sim.ship(q.id);}else release(q.id);return;}
   if((k===" "||k==="s"||k==="S")&&sdIds.length)release(sdIds[0]);
   if(k==="Enter"||k==="n"||k==="N")callNext();
  },
  get sim(){return sim;},
  get guide(){return guide;},get instr(){return instr;},get nowKind(){return nowKind;},
  __setGuide(q){guide=q;}, // test hook (test-track-board.mjs)
  get __pops(){return pops;},get __laneQ(){return laneQ;}, // test hook (test-track-board.mjs)
  __goal:()=>sim?goalText():"", // test hooks (parcel-7)
  get __callBtn(){return callBtn;},
  get __callRing(){return callRing;},
  get __lockRect(){return lockRect;},get __lockClears(){return lockClears;},get __hud2(){return hud2;},get __lockMiss(){return lockMiss;},
  __lockTagFor(id){lockTag={id,life:2.4};}, // test hook
  get __hintY(){return hintY;},
  // Tap points in canvas px, for the play tests.
  get layout(){
   if(!sim)return null;const g=G(),z=zones(g),s=sim.state;
   return{w:g.w,h:g.h,cell:g.cell,scale:g.scale,
    switches:z.filter(q=>q.kind==="switch").map(q=>({id:q.id,key:q.key,x:q.x,y:q.y,state:s.switches[q.id]|0,zone:q.zone})),
    sidings:z.filter(q=>q.kind==="siding").map(q=>({id:q.id,x:q.x,y:q.y,zone:q.zone})),
    chutes:z.filter(q=>q.kind==="chute").map(q=>({id:q.id,x:q.x,y:q.y,zone:q.zone})),
    bays:z.filter(q=>q.kind==="send"||q.kind==="wait").map(q=>({kind:q.kind,id:q.id,zone:q.zone})),
    trucks:trIds.map(id=>{const [x,y]=at(g,id),tr=s.trucks[id],q=z.find(o=>o.kind==="truck"&&o.id===id);return{id,x,y,colour:tr&&tr.colour!=null?tr.colour:node(id).colour,zone:q?q.zone:null};}),
    toPx:(gx,gy)=>g.toPx(gx,gy)};
  }
 };
}
TRACK.createMode=createMode;
})();
