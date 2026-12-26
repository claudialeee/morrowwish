/* Pawsibly Innocent! VIP: "Act innocent", the real-time core (GAMEPLAY.md; portal-QA verdict VERDICT-0745-b section 1).
   Free drag movement, an owner on a visible chore route with a sweeping view cone, let go within 0.4 s to act innocent,
   suspicion that fills only while seen, shelf items that tumble and break, fish theft, noise that lures the owner, a combo
   for an undetected streak and the cat flap for x1.5. Every sprite, palette, room and sound cue below is copied verbatim
   from classic/game.js (marked "verbatim"); only the loop, the readouts (cone, chore-route dots and dashed path, noise ring, suspicion bar, "!")
   and the HUD are new. The previous VIP build stays playable at ./classic/. No dependencies. */
(()=>{"use strict";
const W=10,H=7,T=84,$=id=>document.getElementById(id);
// ---- verbatim from classic/game.js: rooms, scenes, cat palettes -------------------------------------------------------
const ROOMS=[
{en:"The Sunny Lounge",zh:"阳光客厅",enSub:"Take the nearby fish. The human chases only when they spot you.",zhSub:"先偷旁边的小鱼。主人看见猫才会追过来。",goal:29,patrol:[[7,2],[8,2],[8,1],[7,1]],rows:["..........",".....S....","...V......",".CF....F..","...S..H...","....B..F..","...F.....E"]},
{en:"Kitchen Caper",zh:"厨房偷吃计划",enSub:"Four fish in the kitchen. Can you steal every last one?",zhSub:"厨房里有四条鱼。你敢全部偷走吗？",goal:30,patrol:[[7,1],[9,1],[9,2],[7,2]],rows:["..........","..S...H...",".C...V...F","...##.....","..F...S...","..B...F..F",".........E"]},
{en:"The Laundry Incident",zh:"洗衣房事件",enSub:"The vacuum patrols the laundry. Watch its next move.",zhSub:"扫地机在洗衣房巡逻，留意它的移动方向。",goal:32,patrol:[[7,2],[9,2],[9,5],[7,5]],rows:["....V...F.",".C..S.....",".....B.H..","..###.....",".F.....S..","....F.....","...F.....E"]},
{en:"A Very Loud Nap",zh:"午睡大骚动",enSub:"The owner is asleep. Keep the room quiet.",zhSub:"主人正在睡觉。轻手轻脚，别把人吵醒了。",goal:32,patrol:[[5,2],[7,2],[7,5],[5,5]],rows:["...F......",".C...S...F","..S..H....",".....##...","..B..F....","...V...F..",".........E"]},
{en:"Library of Secrets",zh:"图书馆秘密",enSub:"Creaky floorboards alert the owner. Find a silent route.",zhSub:"嘎吱作响的地板会惊动主人。找条安静路线。",goal:35,patrol:[[6,3],[8,3],[8,1],[6,1]],rows:["....F.....",".C.#......","...#...F..","..V...H...","...#..S...","...F...B..","......F..E"]},
{en:"The Great Plant Plot",zh:"盆栽大阴谋",enSub:"The garden rustles when you step on fallen leaves.",zhSub:"花园里的落叶沙沙响，踩上去可要小心。",goal:36,patrol:[[7,1],[9,1],[9,4],[7,4]],rows:["..F.......",".C.....H..","...SS..F..","..V..#....","....##....","..F..B....",".......F.E"]},
{en:"Midnight Snack Club",zh:"午夜零食俱乐部",enSub:"Use the midnight shadows to stay out of sight.",zhSub:"午夜的阴影是你的掩护，趁黑行动吧。",goal:37,patrol:[[6,4],[8,4],[8,1],[6,1]],rows:["....F...F.",".C..##....","......V...","..S...S...","....B.H...","...F......",".....F...E"]},
{en:"The Grand Alibi",zh:"终极喵喵大暴走",enSub:"One last heist. The owner grows suspicious after three fish.",zhSub:"最后一次行动！偷够三条鱼后主人会提高警惕。",goal:39,patrol:[[8,2],[9,2],[9,5],[8,5]],rows:["...F....F.",".C..S.....","...V....H.","....##....","..F....B..","...S...F..",".........E"]}
];
const SCENES=[
 {floor:["#fff0db","#fbe5d0"],rug:"#e4c8e8",wall:"#f5cdb9",type:"lounge"},
 {floor:["#fff2df","#f8e6db"],rug:"#efd8ac",wall:"#f4d6aa",type:"kitchen"},
 {floor:["#e8f4f0","#ddefe9"],rug:"#b6d6d8",wall:"#c5e4db",type:"laundry"},
 {floor:["#f6edfa","#eee6f5"],rug:"#d7c3ea",wall:"#ddc6e8",type:"bedroom"},
 {floor:["#f3e8d9","#f0e2cc"],rug:"#d6bd99",wall:"#ddbd97",type:"library"},
 {floor:["#e9f1d9","#dfedcf"],rug:"#bfd9a9",wall:"#c7dfb1",type:"plants"},
 {floor:["#dfe6f4","#e7eaf7"],rug:"#aebde0",wall:"#aebfe3",type:"night"},
 {floor:["#fff0e4","#fce0d8"],rug:"#edbdca",wall:"#d9adc7",type:"final"}
];
const fur=[["#f5b46d","#ce8952","#fff1cc",0],["#f5eeec","#c5a8a6","#fff",3],["#575065","#373347","#b5a9c4",7],["#f1a8ab","#c77590","#ffdfdb",12],["#a8b4df","#7b8ab7","#e5e7fe",18]];
// ---- the act-innocent rooms --------------------------------------------------------------------------------------------
// Four classic layouts (ROOMS), each with its own chore route, extra shelf/floor items (existing vaseDraw) and one twist:
//   Kitchen Caper: none (the first room).   The Laundry Incident: on Day 1 the noise lesson (d1twist); on Day 2 a robot
//   vacuum patrols (classic patrol); bumping it is heard, but its hum covers a crash next to it.   A Very Loud Nap: the owner naps on the route; a crash or brushing past
//   wakes them.   Library of Secrets: creaky floorboards (the classic amber tiles) are heard every time.
// Day 2 replays the four with a warier owner (DAY2) running the route backwards, and each room adds a twist of its own (d2,
// Q3 appeal: not a remix): Kitchen "dark" (the owner sees only CFG.darkRange until the lamp clicks on for CFG.lampOn s every
// CFG.lampEvery s), Laundry "basket" (arms full: the basket blocks one half of the cone), Bedroom "dog" (a second pet on
// patrol, see stepDog) and Library "glance" (at each stop the owner glances back over their shoulder every CFG.glanceEvery s);
// Day 2 Library also walls off its right side with a locked door that a vase on its frame opens (door2, see openGate).
// "lastseen" (every sighting, however short, sends the owner back to check that spot) was Day 2 Bedroom's twist; it is
// still in the daily room's pool. dog = a patrol loop of tile centres, straight wall-free legs, per layout (the daily room
// can put the dog in any layout). Faces are degrees (0 = +x, 90 = +y).
const LAYOUTS=[
 {room:1,twist:"",placeEn:"kitchen",placeZh:"厨房",intro2:"evidence",easy:{riseSit:0,evidenceMul:1,grace:.9,noFail:true,fishOnly:true,noGuard:true,stars:[1500,2000,2600]},chores:[{x:7,y:1,dwell:2.5,face:180},{x:8,y:3,dwell:2,face:90},{x:7,y:5,dwell:2,face:180},{x:4,y:4,dwell:2.5,face:180},{x:1,y:1,dwell:2,face:90}],
  shelf:[[3,3],[4,3],[6,4],[2,1]],floor:[[8,0],[4,6]],more:[[0,6],[9,0],[5,3],[0,4]],d2:"dark",dog:[[4,5],[8,5]]},
 {room:2,twist:"vacuum",d1twist:"noise",intro:"noise",intro2:"vacuum",d2:"basket",placeEn:"laundry",placeZh:"洗衣房",easy:{riseSit:0,evidenceMul:1,grace:.9,noFail:true,stars:[1800,3000,4400]},chores:[{x:6,y:5,dwell:2.5,face:180},{x:8,y:3,dwell:2,face:180},{x:6,y:0,dwell:2.5,face:180},{x:1,y:2,dwell:2,face:90},{x:2,y:5,dwell:2,face:0}],
  shelf:[[2,3],[4,3],[4,1],[7,4]],floor:[[9,0],[0,4]],more:[[0,0],[9,3],[6,6],[2,2]],dog:[[2,5],[6,5]]},
 {room:3,twist:"nap",placeEn:"bedroom",placeZh:"卧室",easy:{riseSit:0,evidenceMul:1,grace:.9,noFail:true,stars:[1800,3000,4400]},nap0:3.5,chores:[{x:8,y:2,dwell:2,face:180},{x:7,y:6,dwell:2,face:180},{x:1,y:5,dwell:2,face:270},{x:4,y:0,dwell:2,face:0},{x:5,y:2,dwell:8,face:270,nap:true}],
  shelf:[[5,1],[2,2],[5,3],[6,3]],floor:[[0,0],[9,4]],more:[[0,6],[9,0],[0,3],[8,6]],d2:"dog",dog:[[5,5],[8,5]]},
 {room:4,twist:"creak",intro:"caught",placeEn:"library",placeZh:"图书馆",soft:{riseSit:0,evidenceMul:1,grace:.9,noClock:true},chores:[{x:8,y:1,dwell:2.5,face:180},{x:4,y:2,dwell:2,face:90},{x:1,y:4,dwell:2,face:0},{x:5,y:6,dwell:2,face:0},{x:8,y:5,dwell:2,face:270}],
  shelf:[[3,1],[3,2],[3,4],[6,4]],floor:[[0,6],[9,0]],creak:[[2,1],[4,3],[5,5],[8,2]],more:[[0,0],[9,3],[4,6],[1,2]],d2:"glance",dog:[[1,5],[6,5]],
  door2:{at:[8,4],walls:[[7,4],[9,4]],key:[9,4]}}
];
const DAY2={ownerSpeed:2.3,hurry:3.3,cone:76,range:4,doubt:1.4,wary:.25,time:85};
// Day 2's route: the same stops backwards, starting from the stop farthest from the cat (a nap stays the last stop).
function backwards(l){const r=ROOMS[l.room].rows,cy=r.findIndex(row=>row.includes("C")),cx=r[cy].indexOf("C"),rest=l.chores.filter(c=>!c.nap).reverse();
 let k=0;rest.forEach((c,i)=>{if(Math.hypot(c.x-cx,c.y-cy)>Math.hypot(rest[k].x-cx,rest[k].y-cy))k=i});return [...rest.slice(k),...rest.slice(0,k),...l.chores.filter(c=>c.nap)]}
// Per-room Day 2 tuning, so difficulty ramps up across the days. Day 2 Laundry, with the vacuum, the warier owner and the
// reversed route, was the hardest room of the run (planning bots escaped 6 of 63 runs, against 29 on Day 1 and 7 in the
// finale). There the owner, busy with the vacuum, stares a little less (doubt 1.3, not 1.4): 14 of 63, level with Day 2 Kitchen.
// Q3: with the basket (half a cone) Day 2 Laundry no longer needs it; the doubt easing is gone.
const DAY2_TUNE={};
// Day 1 (DIFFICULTY.md, director 06:37Z): each of rooms 1-3 teaches one thing and cannot be lost. Room 1 (Kitchen) is sneaking
// only: the guide is walk, stop when watched, take a fish; the flap opens on fish alone (fishOnly) and there is no x6 fish
// (noGuard: it needs a lure). Room 2 (Laundry) teaches making a noise (a crash sends the owner to look; the x6 fish is its
// payoff); its vacuum waits for Day 2 Laundry. Room 3 (Bedroom) adds the nap. In all three sitting seen raises nothing,
// breakage is no evidence and the cat has 0.9 s to stop. Room 4 (Library) is softened: being caught is its one new rule (its
// intro says so), with 6 fish and creaks (named in place); no clock (noClock) until room 5; the rest as room 3. The sitting rise, the evidence rule (taught at Day 2 Kitchen's first move) and 0.6 s start on Day 2.
// Rooms 3-8 are longer (Q2: a careful clear took 15-21 s): fish come out WAVE.out (2) at a time, and each one taken brings
// the next out at the queued spot farthest from the cat, so the room is crossed several times; 6 of the 8 open the flap.
// More crossings mean more sightings, so these rooms drain suspicion faster (9/s, was 6.5) and the owner's wariness grows
// less per sighting (0.05, capped at 1.3x); without that the sim's planners lost most runs. Time and star bars match the
// longer run (1 star = the flap bar, 3000 after x1.5; 3 stars about the top fifth of sim escapes). Rooms 1-3 keep 3 fish.
// Q3 appeal (feel): the clock was 150 s (Day 2: 140 s) while a careful player was out in 30-39 s, so time never pressed.
// It is 90 s on both days now: the twist-aware sim bot still escapes 6/11 in rooms 3, 4, Day 2 Laundry and the Day 2 finale
// (q3-clock90.txt; up to 5 of 11 slow planners time out). Rooms 1-3 have no clock (noFail).
const WAVE={need:6,out:2,time:90,drain:9,wary:.05,waryMax:1.3,stars:[3000,5600,8400]},WAVE2={...WAVE};
// Per-twist tuning on top of WAVE2 (Day 2 and the daily room): last seen searches on any sighting; the dog and the locked
// door rooms get their own (D49, D50), tuned so a careful player clears most runs while the bold route stays the fast one.
const DOG_TUNE={time:110,doubt:1.2},DOOR_TUNE={time:110,cone:70,range:3.6,doubt:1.2};
function twistTune(d2,l){return {...(d2==="lastseen"?{search:0}:{}),...(d2==="dog"?DOG_TUNE:{}),...(l.door2?DOOR_TUNE:{})}}
const STAGES=[...LAYOUTS.map((l,i)=>({...l,day:1,twist:"d1twist" in l?l.d1twist:l.twist,tune:l.easy||{...WAVE,...(l.soft||{})}})),...LAYOUTS.map(l=>({...l,day:2,chores:backwards(l),tune:{...WAVE2,...(DAY2_TUNE[l.twist]||{}),...twistTune(l.d2,l)}}))];
// Daily room (Q3 appeal, replay: something after stage 8): the finale unlocks a 9th stage that changes every UTC day. The date
// seeds it: one of the four layouts, a Day 2 twist other than that layout's own, and the route in Day 1 or Day 2 order (both
// known to start the owner away from the cat). Its best is kept per date ("daily-YYYYMMDD").
const DAILY=(()=>{const d=new Date();return d.getUTCFullYear()*10000+(d.getUTCMonth()+1)*100+d.getUTCDate()})();
function seeded(n){let a=n>>>0;return()=>{a=a+0x6D2B79F5>>>0;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}}
function dailyStage(key){const r=seeded(key),l=LAYOUTS[Math.floor(r()*4)],tw=["dark","basket","lastseen","glance","dog"].filter(t=>t!==l.d2)[Math.floor(r()*4)];
 return {...l,day:2,daily:key,d2:tw,chores:r()<.5?l.chores:backwards(l),tune:{...WAVE2,...twistTune(tw,l)}}}
STAGES.push(dailyStage(DAILY));
const stageId=i=>STAGES[i].daily?"daily-"+STAGES[i].daily:(STAGES[i].day===2?"day2-room-":"room-")+STAGES[i].room;
let STAGE=0,ROOM=1,CHORES=STAGES[0].chores,SHELF=STAGES[0].shelf,FLOOR_ITEMS=STAGES[0].floor,LEVEL=2;
// Tuning (all of it wants a real playtest; see the report).
// Human pace (SPEC-human-pace.md B, jxianhua: "玩家是人，不是机器"): the whole sim runs at PACE. Every speed or rate in PACE_RATE is
// multiplied by it and every duration in PACE_DUR divided by it when a room's rules are built (setStage), so routes and puzzles keep
// their shape and only get slower. Change PACE here to change it everywhere. The warning before suspicion (windup + grace) and
// the lamp/turn tells never go under 1.2 s whatever PACE is. Test harnesses may pin PACE with globalThis.PAWSIBLY_PACE.
const PACE=typeof globalThis.PAWSIBLY_PACE==="number"&&globalThis.PAWSIBLY_PACE>0?globalThis.PAWSIBLY_PACE:.7,WARN=1.2;
// PEN_WARN: the least time from a "!" to its penalty (checker F). Logic suites set PAWSIBLY_PEN_WARN=0 to keep their old-timing scenarios; the pace test runs the shipped 1.2 s.
const PEN_WARN=typeof globalThis.PAWSIBLY_PEN_WARN==="number"?globalThis.PAWSIBLY_PEN_WARN:WARN;
const PACE_RATE=["speed","ownerSpeed","hurry","track","turn","riseSit","riseMove","drain","vacSpeed","dogSpeed","dogRun","timeBonus"],
 PACE_DUR=["sweepPeriod","look","glanceEvery","glanceFor","lampEvery","lampOn","lampFirst","windup","grace","rearm","doubt","dogSniff","dogCool","bumpCool","creakCool","time","tutLook"];
function pace(c){for(const k of PACE_RATE)if(typeof c[k]==="number")c[k]*=PACE;for(const k of PACE_DUR)if(typeof c[k]==="number")c[k]/=PACE;
 c.grace=Math.max(c.grace,WARN-c.windup);c.lampWarn=Math.max(WARN,.8/PACE);return c}
const paceT=t=>t/PACE;
// Scorer C (f86f9e269): a round SEP of 0.8 still let the owner's head cover the cat's chin (the sprites are taller than wide).
// sepG is the screen-box gap between the cat's and the owner's centres: below 1 their drawn bodies overlap. SEP_X is across the
// screen (cat tail 47 px + owner 25 px of an 84 px tile), SEP_Y down it (cat 36 px under + owner head 48 px over its centre).
// The sight rule is unchanged: CFG.near (.75) is inside both, so a cat pressed against the owner's back is unseen, as before.
const SEP_X=.87,SEP_Y=1,sepG=(a,b)=>{const dx=Math.abs(a.x-b.x),dy=Math.abs(a.y-b.y);return TR?Math.max(dy/SEP_X,dx/SEP_Y):Math.max(dx/SEP_X,dy/SEP_Y)}; // owner stop and nap times from the room layouts
const CFG={speed:2.8,turn:5,catR:.32,ownerSpeed:2,hurry:3,rearm:.5,track:4,cone:70,range:3.6,sweep:30,sweepPeriod:2.4,grace:.6,sitHold:.3,windup:.6,riseSit:15,riseMove:45,drain:6.5,
 time:90,flap:1.5,look:2,lookSweep:70,comboMax:5,decoyMul:2,knock:100,fish:150,stars:[2400,3600,5000],near:.75,gravity:9,coach:8,need:3,search:25,doubt:1.2,wary:.2,waryMax:2,evidence:1.3,evidenceMul:2,flapCalm:40,
 timeBonus:10,star3Susp:25,guardMul:3,darkRange:2.6,lampEvery:9,lampOn:4,lampFirst:7,glanceEvery:4,glanceFor:1.3,lift:44,vacSpeed:1.1,vacR:.62,hum:2.2,bumpCool:1.5,creakCool:1.2,wakeNear:1.1,
 dogSpeed:1.2,dogRun:3.4,dogNose:1.3,dogSniffNose:2.1,dogSniff:3.5,dogCool:3,dogR:.42,
 // Tap to move (GAMEPLAY-PLAN.md): the path shows for `preview` s before the cat sets off; a press within freezePx CSS px of a
 // walking cat freezes it; a press that moves more than dragPx is a drag. noFail: rooms 1-3 (see closeCall). tutLook: the
 // tutorial owner looks at the crash this long, so the lure fish can be reached.
 preview:.12,freezePx:36,dragPx:12,noFail:false,tutLook:6};
const BASE_CFG={...CFG};
const STEP=1/60,DEG=Math.PI/180;
const TX={
en:{coach:"Tap to walk · Stop to act innocent",tut_walk:"Steal 3 fish → cat flap\nTap the glowing spot",tut_going:"It walks there by itself…",tutWaits:"No rush: it waits",boxWait:"Hidden: wait here",boxGo:"Not watched: go now",tut_next:"Now tap the next glowing spot",tut_miss:"Only the glowing ring works now",tut_freeze:"Owner turning! Tap the cat or Freeze",tut_fish:"Tap the fish to steal it",tut_knock:"Tap the pot to knock it over",tut_lure:"They went to look. Grab that fish!",tut_fish3:"One more fish!",tut_flap:"Tap the cat flap to escape",flapHere:"Out this way!",tutFroze:"Cat froze for you",tutSkipped:"Skipped this step",phew:"Phew! Stopped = innocent",
 goalLine:"Fish {n}/{need} · then the cat flap",goalPtsLine:"Knock things over: {n} more points",goalFlapLine:"Tap the cat flap to escape",starLine:"Keep still when watched · {pts} pts = ★3",star3Room1:"★3: don't get seen moving",star3Kept:"Star 3 kept",star3Missed:"Star 3 not earned",star3Chip:"Star 3: still yours",sr1:"★2 out the cat flap",srA:"★1 {n} pts",srB:"★2 {n} pts",sr3room1:"★3 not seen moving",sr3still:"★3 {n} pts, still when watched",sr3calm:"★3 {n} pts, suspicion under {lim}%",turnSee:"↻ Owner turning: stop first",nextRoom2:"Next room: one new trick to learn",fishCount:"Fish {n}/{need}",star3Lost:"Seen moving: star 3 lost",star3Susp:"Too suspicious: star 3 lost",closeAgain:"Close call! Stop when seen",tipClose:"★3 was lost because the owner saw you move: stop the moment they show !",tipClose1:"Stop when ! shows to keep ★3",freeze:"Freeze",replayTut:"Replay the tutorial",goalBoth:"Fish {n}/{need} · points {p}/{pts} · then the cat flap",goalBothOk:"Fish {n}/{need} · points ✓ · then the cat flap",goalChip:"Fish {n}/{need} · {p}/{pts} pts",goalFish:"Fish {n}/{need}",goalChipOk:"Fish {n}/{need} · pts ✓",suspNote1:"Suspicion: if it fills, you lose a star",suspNote3:"Suspicion: if it fills, you're caught",open:"in the open",
 recapEscape0:"Room time {t} · out the cat flap: {base} × 1.5. Time bonus: take and break everything first.",recapEscape1:"Room time {t} · out the cat flap: {base} × 1.5",
 c_dark:"Lights out: the owner sees only close by",c_basket:"Arms full: the basket blocks half their view",c_lastseen:"Last seen: they come back to check that spot",c_glance:"Over the shoulder: they glance back at each stop",c_dog:"A dog: it barks if you move near it",c_door:"Knock the vase on the locked door to open it",
goal:"{n} fish + {pts} points open the cat flap",
 hint_noise:"New: crash a pot. The owner goes to look: grab a fish!",intro_noise:"New: crash a pot. The owner goes to look: grab a fish!",hint_vacuum:"The vacuum's hum hides a crash next to it. Don't bump it!",intro_vacuum:"New: the vacuum's hum hides a crash. Don't bump it!",hint_nap:"The owner is napping. A crash, or brushing past, wakes them.",
 hint_creak:"Creaky boards (~): the owner hears every step",intro_caught:"New: from this room on you can get caught. Stop when seen!",d2_dark:"Lights out: the owner sees only close by, until the lamp lights.",d2_basket:"Arms full: the laundry basket blocks half the owner's view.",d2_lastseen:"Last seen: the owner returns to where they last saw you.",d2_glance:"Over the shoulder: at each stop the owner glances back.",d2n_dark:"Lights out",d2n_basket:"Arms full",d2n_lastseen:"Last seen",d2n_glance:"Over the shoulder",d2_dog:"A dog on patrol: it barks if you move near it.",d2n_dog:"Dog on patrol",woof:"Woof!",dogTag:"DOG",
 hint_door:"Knock the vase off the locked door to open it. It's loud.",doorOpen:"The door swung open!",door2:"locked door",lampOn:"Lamp on!",daily:"Daily room",innocent:"innocent",holdStill:"Hold still…",letGo:"Stop!",inTheAct:"Caught in the act!",evidence:"Right next to the mess!",decoy:"Decoy! ×2",cat0:"Marmalade",cat1:"Mochi",cat2:"Shadow",cat3:"Peaches",cat4:"Blueberry",trait0:"all-rounder",trait1:"sits fast: 0.15 s still clears a sighting",trait2:"quiet: silent creaks, harder to see",trait3:"keeps the combo: a sighting halves it",trait4:"quick paws: 15% faster",catLocked:"{n} more badges",catNew:"New cat: {name} ({trait}). Pick it in the menu.",catNext:"Next cat: {name}, {n} more badges to go.",catNext1:"Next cat: {name}, 1 more badge to go!",catsAll:"All five cats are yours.",dailyOpen:"Today's daily room is open.",dailyLocked:"Clear room 8 to get a new room every day.",dailyAgain:"A new daily room comes tomorrow.",dailyGo:"Daily room",cats:"Cat",guardGot:"Guarded fish! ×6",guardLocked:"The owner guards this fish: crash a pot to lure them",guardLure:"Lure the owner first",lured:"Lured!",guardSee:"The ×6 fish by the owner: crash a pot to lure them first",boxSee:"Box: step in to hide from the owner",potSee:"Pot: tap to knock",riskyTap:"You'd be seen: tap again to go",hatchSee:"Stripes: the owner looks here soon",stopped:"Stopped",lureHint:"They went to check the crash. Grab a fish now: ×2!",badge_unseen:"Unseen",badge_decoy:"Decoy",badge_sweep:"Clean sweep",badgeNew:"new",badgeCount:"{n}/3 badges",badgeOne:"Badge: {b}",badgesAll:"All three badges. Try for 3 stars!",next_unseen:"Next badge: escape without being seen once.",next_decoy:"Next badge: crash something, then take a fish while they check it.",next_sweep:"Next badge: take every fish, break everything, then escape.",intro_evidence:"New: sitting next to something you just broke looks twice as guilty.",score:"Score",suspicion:"Suspicion",time:"Time",
 menu:"Menu",resume:"Resume",restart:"Restart room",classic:"Classic version",retry:"Retry",back:"← Morrow Wish",soundOn:"Sound: On",soundOff:"Sound: Off",
 rule1:"Tap the floor to walk there. Tap the cat or Freeze to stop.",rule2:"When the owner shows !, stop at once: still means innocent.",rule3:"Steal the fish, then slip out the cat flap. From room 4 you can get caught.",
 titleEscape:"Clean getaway!",titleSlip:"Out the cat flap!",flapLocked:"{need} fish open the cat flap",flapWatched:"Too suspicious: hide and wait for it to drop",flapSeen:"Watched: wait till the owner looks away",flapScore:"Not enough mischief: {n} more points",goalFish:"Fish {n}/{need}",goalPts:"Need {n}",goalOpen:"Flap open",goalAria:"Cat flap: {t}",goalAriaPts:"Cat flap: {n} more points needed",titleCaught:"Caught red-pawed!",titleTime:"The owner is back",flap:"×1.5",tipMoving:"Tip: stop the moment the owner shows !. Still moving {g} s after being seen is out.",tipSitting:"Tip: sitting in view still adds suspicion. Hide in the box, or wait out of the cone.",tipEvidence:"Tip: don't freeze next to something you just broke. Knock it, then slip away.",tipTime:"Tip: the clock starts at your first move. Leave by the flap before it runs out.",tipStar3:"★3: {pts} points and suspicion kept under {lim}% (this run peaked at {n}%).",tipSuspFull:"★3 was lost when suspicion filled up: freeze sooner so it drains.",tipPts3:"★3 needs {pts} points: knock more things over before the flap.",roomNo:"Room {n}",next:"Next room",locked:"Locked",wake:"The owner woke up!",bump:"Bump! The vacuum",hummed:"The vacuum covered that",creak:"CREAK!",
 board:"{room}. Tap a spot to walk the cat there; tap the cat to stop and act innocent.",stars:"{n} of 3 stars",
 recapCaught:"Spotted {place} at {t} {state}",recapEscape:"Room time {t} · out the cat flap: ({base} + {bonus} time bonus) × 1.5",recapTime:"Out of time: the owner is back. {broken} broken, {fish} fish taken. Leave by the flap before the clock runs out.",
 moving:"while moving",sitting:"while sitting still",middle:"in the middle of the {room}",nextTo:"next to the {n}",
 brokenVase:"broken vase",vase:"vase",fishN:"fish",box:"box",sofa:"sofa",counter:"counter",door:"cat flap"},
zh:{coach:"点地板走过去 · 停下就是装无辜",tut_walk:"偷 3 条鱼，从猫门溜走\n先点发光的地方",tut_going:"小猫会自己走过去…",tutWaits:"不急，等你点",boxWait:"藏好了：先别出来",boxGo:"没在看你：可以出来",tut_next:"再点下一个发光的地方",tut_miss:"现在只能点发光的圆圈",tut_freeze:"主人回头了！点小猫或「定住」",tut_fish:"点小鱼，偷走它",tut_knock:"点花盆，把它碰倒",tut_lure:"主人去查看了，快偷鱼！",tut_fish3:"再偷一条鱼！",tut_flap:"点猫门溜走",flapHere:"从这里溜！",tutFroze:"小猫自己定住了",tutSkipped:"这一步先跳过",phew:"好险！停下就是装无辜",
 goalLine:"鱼 {n}/{need} · 然后去猫门",goalPtsLine:"再碰倒点东西：还差 {n} 分",goalFlapLine:"点猫门溜走",starLine:"被看着就别动 · {pts} 分 = ★3",star3Room1:"★3：动的时候别被看见",star3Kept:"第三颗星保住了",star3Missed:"第三颗星没拿到",star3Chip:"第三颗星还在",sr1:"★2 溜出猫门",srA:"★1 {n} 分",srB:"★2 {n} 分",sr3room1:"★3 移动时没被看见",sr3still:"★3 {n} 分，被看时不动",sr3calm:"★3 {n} 分，怀疑低于 {lim}%",turnSee:"↻ 主人要转身了：先停下",nextRoom2:"下一间：再学一招新本事",fishCount:"鱼 {n}/{need}",star3Lost:"动的时候被看见 · 第三颗星没了",star3Susp:"太可疑 · 第三颗星没了",closeAgain:"好险！被看见就停下",tipClose:"第三颗星因为被看见没了：主人头上一出现！就马上停下。",tipClose1:"主人头上出现！就停，留住★3",freeze:"定住",replayTut:"重玩教学",goalBoth:"鱼 {n}/{need} · 分 {p}/{pts} · 然后去猫门",goalBothOk:"鱼 {n}/{need} · 分 ✓ · 然后去猫门",goalChip:"鱼 {n}/{need} · 分 {p}/{pts}",goalFish:"鱼 {n}/{need}",goalChipOk:"鱼 {n}/{need} · 分 ✓",suspNote1:"怀疑值：涨满就丢一颗星",suspNote3:"怀疑值：涨满就被抓",open:"在空地上",
 recapEscape0:"本房用时 {t} · 从猫门溜走：{base} × 1.5。时间奖励要先偷光、打碎所有东西。",recapEscape1:"本房用时 {t} · 从猫门溜走：{base} × 1.5",
 c_dark:"熄灯：主人只看得见近处",c_basket:"抱满衣服：洗衣篮挡住一半视线",c_lastseen:"回来再查：主人会回来查看",c_glance:"回头看：主人每到一处会回头",c_dog:"狗狗：在它旁边走动会汪汪叫",c_door:"碰倒门框上的花瓶，门就开了",
goal:"{n} 条鱼 + {pts} 分打开猫门",
 hint_noise:"新：碰倒花盆，主人去查看时快偷鱼",intro_noise:"新：碰倒花盆，主人去查看时快偷鱼",hint_vacuum:"扫地机的嗡嗡声能盖住旁边的摔碎声。别撞到它！",intro_vacuum:"新：扫地机的嗡嗡声能盖住摔碎声，别撞它",hint_nap:"主人在打盹：摔碎声或擦身而过会吵醒主人",
 hint_creak:"嘎吱地板（~）：踩上去主人会听见",intro_caught:"新：从这间起会被抓！被看见就停下",d2_dark:"熄灯：主人只看得见近处，直到台灯啪地亮起。",d2_basket:"抱满衣服：洗衣篮挡住了主人一半的视线。",d2_lastseen:"回来再查：主人会回到最后看见你的地方",d2_glance:"回头看：主人每到一处都会回头张望。",d2n_dark:"熄灯",d2n_basket:"抱满衣服",d2n_lastseen:"回来再查",d2n_glance:"回头看",d2_dog:"狗狗巡逻：坐着它不理，一动它就叫，主人会来",d2n_dog:"狗狗巡逻",woof:"汪！",dogTag:"狗狗",
 hint_door:"门框上有花瓶：碰下来门就开，但响声会被听见",doorOpen:"门开了！",door2:"上锁的门",lampOn:"台灯亮了！",daily:"每日房间",innocent:"无辜",holdStill:"别动…",letGo:"快停下！",inTheAct:"当场被抓！",evidence:"就在案发现场旁边！",decoy:"声东击西！×2",cat0:"橘子糖",cat1:"糯米",cat2:"小黑",cat3:"蜜桃",cat4:"蓝莓",trait0:"全能型",trait1:"坐得快：被看见时只需静止 0.15 秒",trait2:"轻手轻脚：地板不响，更难被看见",trait3:"连击不断：被看见时连击只减半",trait4:"跑得快：快 15%",catLocked:"还差 {n} 枚徽章",catNew:"新猫咪：{name}（{trait}）。在菜单里选它。",catNext:"下一只猫：{name}，还差 {n} 枚徽章。",catNext1:"下一只猫：{name}，只差 1 枚徽章！",catsAll:"五只猫咪都是你的了。",dailyOpen:"今天的每日房间开着。",dailyLocked:"通关第 8 间，就能每天玩一间新房间。",dailyAgain:"明天会有新的每日房间。",dailyGo:"每日房间",cats:"猫咪",guardGot:"看守的鱼！×6",guardLocked:"主人盯着这条鱼：先碰倒花盆引开他",guardLure:"先引开主人",lured:"引开了！",guardSee:"主人身边的 ×6 鱼：先碰倒花盆引开他",boxSee:"箱子：走进去就藏好，主人看不见",potSee:"花盆：点它碰倒",riskyTap:"会被看见：真要走就再点一次",hatchSee:"斜纹 = 主人马上会看这里",stopped:"已停下",lureHint:"主人去看动静了，快偷鱼：双倍分！",badge_unseen:"隐身",badge_decoy:"声东击西",badge_sweep:"一扫而空",badgeNew:"新",badgeCount:"徽章 {n}/3",badgeOne:"徽章：{b}",badgesAll:"三枚徽章都拿到了，再冲三星！",next_unseen:"下一枚徽章：一次都不被看见就溜走。",next_decoy:"下一枚徽章：打碎东西引开主人，趁机偷鱼。",next_sweep:"下一枚徽章：偷光所有鱼、打碎所有东西再溜走。",intro_evidence:"新规则：在刚打碎的东西旁装乖，会更可疑",score:"得分",suspicion:"怀疑",time:"时间",
 menu:"菜单",resume:"继续",restart:"重新开始",classic:"经典版",retry:"再来一次",back:"← Morrow Wish 首页",soundOn:"音效：开",soundOff:"音效：关",
 rule1:"点地板，小猫就走过去；点小猫或「定住」就停下。",rule2:"主人头上一冒出「！」，就马上停下装无辜。",rule3:"偷够鱼，再从猫门溜走。从第 4 间起会被抓。",
 titleEscape:"完美开溜！",titleSlip:"从猫门溜走！",flapLocked:"偷到 {need} 条鱼才能开猫门",flapWatched:"太可疑了：躲好等怀疑值降下来",flapSeen:"主人在看：等他转开视线再走",flapScore:"捣乱还不够：还差 {n} 分",goalFish:"鱼 {n}/{need}",goalPts:"差 {n} 分",goalOpen:"猫门开了",goalAria:"猫门：{t}",goalAriaPts:"猫门：还差 {n} 分",titleCaught:"被抓个正着！",titleTime:"主人回来了",flap:"×1.5",tipMoving:"提示：主人头上一出现！就停下。被看见后 {g} 秒还在走动就出局。",tipSitting:"提示：在视野里坐着也会慢慢加怀疑。躲进纸箱，或在视野外等一等。",tipEvidence:"提示：别在刚打碎的东西旁边装乖。扒下去就赶紧溜。",tipTime:"提示：第一次移动时开始计时。在倒计时结束前从猫门离开。",tipStar3:"★3：{pts} 分，且怀疑值始终低于 {lim}%（这次最高 {n}%）。",tipSuspFull:"怀疑值满了，第三颗星没了：早点停下，让它降下来。",tipPts3:"★3 需要 {pts} 分：出猫门前多碰倒点东西。",roomNo:"第 {n} 间",next:"下一间",locked:"未解锁",wake:"主人醒了！",bump:"砰！撞到扫地机",hummed:"扫地机的声音盖过去了",creak:"嘎吱！",
 board:"{room}。点地板让小猫走过去，点小猫停下装无辜。",stars:"{n} / 3 星",
 recapCaught:"{t} {place}被看见（{state}）",recapEscape:"本房用时 {t} · 从猫门溜走：（{base} + 时间奖励 {bonus}）× 1.5",recapTime:"时间到，主人回来了。打碎 {broken} 件，偷走 {fish} 条鱼。要在倒计时结束前从猫门离开。",
 moving:"正在走动",sitting:"正在装乖",middle:"在{room}中间",nextTo:"在{n}旁",
 brokenVase:"打碎的花瓶",vase:"花瓶",fishN:"小鱼",box:"纸箱",sofa:"沙发",counter:"台面",door:"猫门"}
};
// First visit is Chinese, as the homepage is (bar C): the VIP _shared/lang.js decides (no saved site-wide key is written here).
const savedLang=()=>{try{return localStorage.getItem("morrowwish.language")}catch{return null}}; // the homepage/in-game choice, if lang.js did not run
let lang=(window.MorrowwishI18n?.get?.()||savedLang())==="en"?"en":"zh"; // only an explicit en is English; nothing known means zh, as the homepage
const tr=(k,v={})=>String(TX[lang][k]??TX.en[k]).replace(/\{(\w+)\}/g,(m,n)=>v[n]??m);
// ---- save (shared with classic; every other field is kept) ------------------------------------------------------------
const SAVE_KEY="pawsibly-innocent-save-v1";const BADGES=["unseen","decoy","sweep"];
function readSave(){try{const v=JSON.parse(localStorage.getItem(SAVE_KEY)||"{}");return v&&typeof v==="object"?v:{}}catch{return {}}}
let save=readSave();save.cat=Math.max(0,Math.min(4,Number(save.cat)||0));
const actSave=()=>{const a=save.act&&typeof save.act==="object"?save.act:{};a.best=a.best&&typeof a.best==="object"?a.best:{};save.act=a;return a};
function saveGame(){const cur=readSave();cur.act=actSave();try{localStorage.setItem(SAVE_KEY,JSON.stringify(cur))}catch{}}
function metric(name,p={}){if(name==='game_start'&&window.PawsiblyGamePixHosted)window.dispatchEvent(new Event('pawsibly-hosted-start'));window.arcadeMetric?.(name,p)}
// The stage: its layout and, on Day 2, the warier owner. The telemetry level stays the classic room number + 1.
function setStage(i){STAGE=Math.max(0,Math.min(STAGES.length-1,Math.floor(Number(i))||0));const st=STAGES[STAGE];{const b=typeof document!=="undefined"&&document.body;if(b&&b.dataset)b.dataset.day=String(st.day)}/* cat-music.js plays the Day 1 or Day 2 track */ROOM=st.room;CHORES=st.chores;SHELF=st.shelf;FLOOR_ITEMS=st.floor;LEVEL=ROOM+1;
 for(const k of Object.keys(CFG))delete CFG[k];Object.assign(CFG,BASE_CFG,st.day===2?DAY2:{},st.tune||{});CAT_TRAITS[actCat()](CFG);pace(CFG);needBase=CFG.need}
var needBase=3;
// Cats (Q3 appeal, replay): the classic's five cats, each with a trait that changes play, unlocked by badges earned
// (CAT_AT). Marmalade: the all-rounder, the base rules (the sim and checks are tuned to it). Mochi: sits fast (a sighting clears after
// 0.15 s still, not 0.3). Shadow: quiet (creaky boards stay silent, the owner sees 0.6 tile less). Peaches: keeps the combo
// (a sighting halves it instead of resetting it). Blueberry: quick paws (15% faster).
const CAT_AT=[0,3,6,10,15],CAT_TRAITS=[c=>{},c=>{c.sitHold=.15},c=>{c.quietCreaks=true;c.range-=.6;c.darkRange-=.4},c=>{c.comboKeep=.5},c=>{c.speed*=1.15}];
function badgeTotal(){const b=actSave().best;let n=0;for(const k of Object.keys(b))n+=Array.isArray(b[k]?.badges)?b[k].badges.filter(x=>BADGES.includes(x)).length:0;return n}
const catsOpen=()=>CAT_AT.filter(v=>badgeTotal()>=v).length;
function actCat(){const k=Math.floor(Number(actSave().cat));return k>=0&&k<catsOpen()?k:0}
// A finale cleared before the daily room existed (a best under day2-room-4) opens it too.
const unlocked=()=>{const a=actSave(),n=Math.max(0,Math.min(STAGES.length-1,Math.floor(Number(a.unlocked))||0));return Number(a.best["day2-room-4"]?.stars)>0?STAGES.length-1:n};
setStage(Math.min(Math.floor(Number(actSave().stage))||0,unlocked()));
// ---- canvas, orientation -----------------------------------------------------------------------------------------------
const c=$("board");let ctx=c.getContext("2d");
let TR=false,MIR=false,tagFont=13,guideFont=16,dotK=1;
const SW=()=>TR?588:840,SH=()=>TR?840:588;
const reduceMotion=!!window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
let keyBoard=false;
// Portrait phones draw the 10x7 room transposed (7 wide x 10 tall), as classic does; a keyboard player keeps landscape.
function wantTall(){if(keyBoard)return false;const w=window.innerWidth||0,h=window.innerHeight||0,cl=document.documentElement?.classList;return w>0&&w<=600&&h>w*1.2&&!cl?.contains?.("cg-embedded")&&!cl?.contains?.("cg-play")}
function fit(){const tall=wantTall();if(tall!==TR){TR=tall;document.documentElement?.classList?.toggle?.("pi-tall",TR)}
 const rect=c.getBoundingClientRect?.()||{width:SW()},cssWidth=Number(rect.width)||SW();
 dotK=SW()/cssWidth;
 guideFont=Math.min(38,Math.max(16,Math.round(14*SW()/cssWidth)));tagFont=Math.min(30,Math.max(13,Math.round(14*SW()/cssWidth)));
 const scale=Math.max(1,Math.min(2.5,cssWidth/SW()*(window.devicePixelRatio||1))),w=Math.round(SW()*scale),h=Math.round(SH()*scale);
 if(c.width!==w||c.height!==h){c.width=w;c.height=h}ctx.setTransform(scale,0,0,scale,0,0)}
// ---- verbatim from classic/game.js: foley (follows the studio sound toggle) ----------------------------------------------
// Pawsibly foley, synthesized in-game with Web Audio (no files). It follows the studio sound toggle;
// unknown cue names fall back to the shared studio effects.
const paw=(()=>{
 let ac=null,out=null,alt=0,live=false;const last={},count={};
 const on=()=>window.MorrowwishAudio?.isEnabled?.()===true&&!window.__PAWSIBLY_HOSTED_PAUSED__&&!document.hidden;
 // Effects bus at .4 (was .16): measured offline, the warning cues sat 5-13 dB under the music bed (music file RMS -23 dBFS at volume .16, about -39 dBFS); +8 dB puts "spotted" about 3 dB over the music, every peak stays under the -18 dB compressor threshold.
 function bus(a){const g=a.createGain();g.gain.value=.4;const k=a.createDynamicsCompressor();k.threshold.value=-18;k.ratio.value=3;k.attack.value=.004;k.release.value=.12;g.connect(k);k.connect(a.destination);return g}
 function ensure(){if(ac)return true;const A=window.AudioContext||window.webkitAudioContext;if(!A)return false;try{ac=new A();out=bus(ac)}catch{ac=null;return false}return true}
 const noises=new WeakMap();
 function noise(a){let buf=noises.get(a);if(!buf){buf=a.createBuffer(1,a.sampleRate,a.sampleRate);const d=buf.getChannelData(0);let r=7;for(let i=0;i<d.length;i++){r=(r*16807)%2147483647;d[i]=r/1073741823.5-1}noises.set(a,buf)}return buf}
 function env(a,t,v,att,dur){const g=a.createGain();g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+att);g.gain.exponentialRampToValueAtTime(.0001,t+dur);return g}
 function tone(a,o,t,f,dur,{type="sine",v=.2,to=null,att=.005,lp=0}={}){const s1=a.createOscillator(),g=env(a,t,v,att,dur);s1.type=type;s1.frequency.setValueAtTime(f,t);if(to)s1.frequency.exponentialRampToValueAtTime(to,t+dur);let n=s1;if(lp){const fl=a.createBiquadFilter();fl.type="lowpass";fl.frequency.value=lp;s1.connect(fl);n=fl}n.connect(g);g.connect(o);s1.start(t);s1.stop(t+dur+.03)}
 function hiss(a,o,t,dur,{f=1200,type="bandpass",q=1,v=.2,to=null,att=.004}={}){const sr=a.createBufferSource(),fl=a.createBiquadFilter(),g=env(a,t,v,att,dur);sr.buffer=noise(a);fl.type=type;fl.frequency.setValueAtTime(f,t);if(to)fl.frequency.exponentialRampToValueAtTime(to,t+dur);fl.Q.value=q;sr.connect(fl);fl.connect(g);g.connect(o);sr.start(t,(t*7.13)%.6);sr.stop(t+dur+.03)}
 const notes=(a,o,t,fs,step,opt)=>fs.forEach((f,i)=>tone(a,o,t+i*step,f,opt.dur||.18,opt));
 const cues={
  // Movement and stealth
  step:(a,o,t)=>{const k=(alt^=1)?1:1.14;hiss(a,o,t,.06,{f:520*k,type:"lowpass",v:.22});tone(a,o,t,170*k,.05,{v:.12,to:110})},
  wait:(a,o,t)=>{tone(a,o,t,880,.05,{v:.06});tone(a,o,t+.09,660,.06,{v:.05})},
  owner:(a,o,t)=>{tone(a,o,t,92,.13,{v:.2,to:58,lp:300});hiss(a,o,t,.09,{f:240,type:"lowpass",v:.12})},
  vacuum:(a,o,t)=>{tone(a,o,t,118,.32,{type:"sawtooth",v:.05,to:132,lp:700,att:.04});hiss(a,o,t,.32,{f:2400,q:3,v:.05,att:.05})},
  hide:(a,o,t)=>{hiss(a,o,t,.12,{f:700,type:"lowpass",v:.22});tone(a,o,t,210,.1,{type:"triangle",v:.1,to:150});tone(a,o,t+.1,520,.12,{v:.05})},
  // The owner's attention
  spotted:(a,o,t)=>{tone(a,o,t,622,.1,{type:"triangle",v:.2});tone(a,o,t+.09,932,.22,{type:"triangle",v:.2});tone(a,o,t+.09,1865,.14,{v:.05});hiss(a,o,t,.14,{f:3200,q:.8,v:.05})},
  heard:(a,o,t)=>{tone(a,o,t,880,.06,{v:.13,to:988});tone(a,o,t+.08,1175,.07,{v:.11,to:1047})},
  bark:(a,o,t)=>{tone(a,o,t,370,.08,{type:"square",v:.07,to:240,lp:900});tone(a,o,t+.15,392,.09,{type:"square",v:.07,to:250,lp:900})},
  huh:(a,o,t)=>{tone(a,o,t,330,.22,{type:"triangle",v:.13,to:495,lp:1500})},
  wake:(a,o,t)=>{tone(a,o,t,196,.5,{type:"sawtooth",v:.06,to:330,lp:700,att:.08});tone(a,o,t+.42,262,.3,{type:"triangle",v:.07,to:220})},
  chase:(a,o,t)=>{notes(a,o,t,[523,622,784,622,784,932],.07,{type:"square",v:.05,dur:.07,lp:1800})},
  caught:(a,o,t)=>{tone(a,o,t,440,.55,{type:"sawtooth",v:.08,to:196,lp:1100});tone(a,o,t+.02,330,.55,{type:"triangle",v:.08,to:147});hiss(a,o,t,.2,{f:500,type:"lowpass",v:.12})},
  closecall:(a,o,t)=>{hiss(a,o,t,.24,{f:500,to:3500,q:2,v:.12,att:.06});tone(a,o,t+.18,1047,.16,{v:.07})},
  // Mischief and loot
  fish:(a,o,t)=>{notes(a,o,t,[784,988,1319],.06,{type:"triangle",v:.13,dur:.16})},
  ready:(a,o,t)=>{notes(a,o,t,[784,988,1175,1568],.07,{type:"triangle",v:.13,dur:.22});tone(a,o,t+.28,2093,.4,{v:.04})},
  vase:(a,o,t)=>{hiss(a,o,t,.28,{f:3800,type:"highpass",v:.2});hiss(a,o,t,.14,{f:900,v:.18});[2637,3136,2349,3520].forEach((f,i)=>tone(a,o,t+.05+i*.045,f,.12,{v:.05}))},
  creak:(a,o,t)=>{tone(a,o,t,146,.34,{type:"sawtooth",v:.09,to:118,lp:900,att:.03});tone(a,o,t+.04,152,.3,{type:"sawtooth",v:.06,to:173,lp:650,att:.03})},
  leaf:(a,o,t)=>{hiss(a,o,t,.18,{f:2600,q:.7,v:.13,att:.02});hiss(a,o,t+.09,.16,{f:4200,q:.9,v:.09,att:.02})},
  toss:(a,o,t)=>{hiss(a,o,t,.3,{f:600,to:2600,q:1.6,v:.12,att:.05});tone(a,o,t+.3,330,.1,{type:"triangle",v:.12,to:220});tone(a,o,t+.42,294,.08,{type:"triangle",v:.07,to:200})},
  distracted:(a,o,t)=>{notes(a,o,t,[659,587,523],.09,{type:"triangle",v:.09,dur:.16})},
  pickup:(a,o,t)=>{tone(a,o,t,523,.1,{type:"triangle",v:.12,to:784})},
  souvenir:(a,o,t)=>{notes(a,o,t,[523,659,784,1047],.11,{v:.1,dur:.3});tone(a,o,t+.44,784,.6,{v:.07})},
  milk:(a,o,t)=>{for(let i=0;i<3;i++)tone(a,o,t+i*.11,700+i*60,.06,{v:.1,to:420})},
  light:(a,o,t)=>{hiss(a,o,t,.02,{f:2000,v:.25,att:.001});tone(a,o,t+.03,1400,.03,{type:"square",v:.04});tone(a,o,t+.06,175,.7,{v:.08,att:.1})},
  lured:(a,o,t)=>{notes(a,o,t,[784,988,1319],.07,{type:"triangle",v:.09,dur:.14})},
  tick:(a,o,t)=>{notes(a,o,t,[1568,2093],.05,{type:"triangle",v:.07,dur:.12})},
  bonus:(a,o,t)=>{notes(a,o,t,[1175,1568],.08,{type:"triangle",v:.12,dur:.25})},
  // Endings and menus
  escape:(a,o,t)=>{notes(a,o,t,[392,523,659,784,659,784,1047],.085,{type:"triangle",v:.11,dur:.16})},
  win:(a,o,t)=>{notes(a,o,t,[523,659,784,1047],.1,{type:"triangle",v:.12,dur:.3});notes(a,o,t,[262,330,392,523],.1,{v:.06,dur:.35})},
  badge:(a,o,t)=>{notes(a,o,t,[1319,1760],.07,{v:.08,dur:.3})},
  meow:(a,o,t)=>{tone(a,o,t,620,.32,{type:"sawtooth",v:.06,to:900,lp:1700,att:.04});tone(a,o,t+.2,880,.22,{type:"sawtooth",v:.05,to:560,lp:1400})}
 };
 const gap={step:.06,owner:.12,vacuum:.25,leaf:.1};
 function play(type){if(!(type in cues))return false;if(!on()||!ensure())return true;const now=ac.currentTime;if(now-(last[type]??-9)<(gap[type]||.03))return true;last[type]=now;
  try{if(ac.state==="suspended")ac.resume?.()?.catch?.(()=>{});cues[type](ac,out,now+.01);live=true;count[type]=(count[type]||0)+1}catch{}return true}
 // Offline render for tests: peak, RMS and audible length of one cue.
 async function render(type){const O=window.OfflineAudioContext||window.webkitOfflineAudioContext;if(!O)return null;const a=new O(1,44100*2,44100);cues[type](a,bus(a),.01);const d=(await a.startRendering()).getChannelData(0);let pk=0,e=0,lastLoud=0,zc=0;for(let i=0;i<d.length;i++){const v=Math.abs(d[i]);pk=Math.max(pk,v);e+=d[i]*d[i];if(v>.003)lastLoud=i;if(i&&(d[i-1]<0)!==(d[i]<0))zc++}return {peak:+pk.toFixed(3),rms:+Math.sqrt(e/Math.max(1,lastLoud)).toFixed(4),ms:Math.round(lastLoud/44.1),zcr:Math.round(zc/Math.max(1e-3,lastLoud/44100))}}
 function unlock(){if(on()&&ensure()&&ac.state==="suspended")ac.resume?.()?.catch?.(()=>{})}
 window.addEventListener?.("pointerdown",unlock,true);window.addEventListener?.("keydown",unlock,true);
 // Cues schedule ahead; swapping the bus drops their tails so they cannot play after the mute.
 const hush=()=>{if(!ac)return;if(live){try{out.disconnect();out=bus(ac)}catch{}live=false}if(ac.state==="running")ac.suspend?.()?.catch?.(()=>{})};
 document.addEventListener?.("visibilitychange",()=>{if(!ac)return;if(document.hidden)hush();else if(on())ac.resume?.()?.catch?.(()=>{})});
 window.addEventListener?.("pagehide",hush);window.addEventListener?.("pawsibly-hosted-pause",hush);
 // The studio sound toggle has no event; check right after any click so muting cuts cues already playing.
 document.addEventListener?.("click",()=>setTimeout(()=>{if(!on())hush()},0),true);
 return {play,render,count,cues:()=>Object.keys(cues),state:()=>ac?.state||"none"};
})();
// The warning cues (spotted, caught in the act, caught) duck the music bed to 35% for 1.2 s, then its own volume comes back.
// This writes HTMLMediaElement.volume, so it works where JS can set volume (desktop browsers, Android Chrome). iOS Safari
// ignores JS volume writes (reads always return 1), so on iPhone there is no duck and the bed plays at full volume, as in
// the public game (cat-music.js sets .16 the same way). Not verified on a real iPhone; see FINDINGS.md.
let duckT=null,duckBase=null;
function duck(){if(globalThis.MorrowwishCatMusic?.duck){globalThis.MorrowwishCatMusic.duck(.35,1200);return}/* scene music ducks whichever deck plays */const m=$("catRecordedMusic");if(!m||m.paused!==false)return;if(duckBase===null)duckBase=m.volume;m.volume=duckBase*.35;clearTimeout(duckT);duckT=setTimeout(()=>{if(duckBase!==null)m.volume=duckBase;duckBase=null},1200)}
const asked={};
function audio(type){asked[type]=(asked[type]||0)+1;if(type==="spotted"||type==="huh"||type==="caught")duck();if(!paw.play(type))window.MorrowwishAudio?.effect(type)}
// ---- verbatim from classic/game.js: draw helpers and sprites ------------------------------------------------------------
let s=null;
function shape(x,y,r,color){ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill()}
function round(x,y,w,h,r,color){ctx.fillStyle=color;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill()}
function ellipse(x,y,rx,ry,color){ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fill()}
function stroke(x1,y1,x2,y2,color,width=2){ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineCap="round";ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke()}
function labelRaw(txt,x,y,font,color){ctx.fillStyle=color;ctx.font=font;ctx.textAlign="center";ctx.fillText(txt,x,y)}
let label=labelRaw;
// Run fn in screen space at world point (x,y): fn(screenX,screenY,screenW,screenH). Identity unless mirrored.
function scr(x,y,fn){if(!MIR)return fn(x,y,840,588);ctx.save();ctx.transform(0,1,1,0,0,0);MIR=false;try{return fn(y,x,588,840)}finally{MIR=true;ctx.restore()}}
// World point offset by a screen-space (dx,dy).
const off=(x,y,dx,dy)=>MIR?[x+dy,y+dx]:[x+dx,y+dy];
// Re-mirror a sprite about its anchor so it stays upright on a transposed board.
function upright(fn){return function(x,y,...a){if(!MIR)return fn(x,y,...a);ctx.save();ctx.translate(x,y);ctx.transform(0,1,1,0,0,0);ctx.translate(-x,-y);MIR=false;try{return fn(x,y,...a)}finally{MIR=true;ctx.restore()}}}
{const up=upright((x,y,txt,font,color)=>labelRaw(txt,x,y,font,color));label=(txt,x,y,font,color)=>up(x,y,txt,font,color)}
// World-coordinate labels must remain wholly inside the visible board.
// A board label's screen box (shrunk to fit, clamped to the board edge), so a caller can keep it off a fish.
function labelBox(txt,x,y,font){return scr(x,y,(sx,sy,w,h)=>{ctx.font=font;let m=ctx.measureText(txt);const px=parseFloat(font.match(/(\d+)px/)?.[1]||16);if(m.width>w-28){font=font.replace(/\d+px/,Math.max(11,Math.floor(px*(w-28)/m.width))+"px");ctx.font=font;m=ctx.measureText(txt)}const half=m.width/2+4;const top=m.actualBoundingBoxAscent||parseFloat(font.match(/(\d+)px/)?.[1]||16);const bottom=m.actualBoundingBoxDescent||4;const cx=Math.max(half+8,Math.min(w-8-half,sx)),cy=Math.max(top+8,Math.min(h-8-bottom,sy));return {cx,cy,sx,sy,font,x0:cx-half-6,x1:cx+half+6,y0:cy-top-6,y1:cy+bottom+6}})}
function boardLabel(txt,x,y,font,color){const b=labelBox(txt,x,y,font);scr(x,y,()=>label(txt,b.cx,b.cy,b.font,color));return b}
function fishDraw(x,y,t){ctx.save();ctx.translate(x,y+Math.sin(t*.003+x)*3);ctx.rotate(-.2);ctx.scale(1.12,1.12);ellipse(0,0,21,11,"#ffb965");ctx.fillStyle="#f8c77e";ctx.beginPath();ctx.moveTo(14,0);ctx.lineTo(35,-16);ctx.lineTo(33,16);ctx.closePath();ctx.fill();shape(-9,-3,2.5,"#664550");stroke(-2,0,4,0,"#fff0d2",2);ctx.restore()}
function vaseDraw(x,y,broken,t){if(broken){ellipse(x,y+17,21,6,"#dbb4c7");shape(x-11,y+10,6,"#df9bcb");shape(x+11,y+12,5,"#edbcd4");return}
ellipse(x,y+18,19,6,"#ca9bc0");ctx.fillStyle="#b987b9";ctx.beginPath();ctx.moveTo(x-14,y-15);ctx.lineTo(x+14,y-15);ctx.lineTo(x+20,y+11);ctx.quadraticCurveTo(x,y+26,x-20,y+11);ctx.closePath();ctx.fill();round(x-17,y-17,34,6,3,"#e4b5d5");stroke(x,y-14,x-4,y-34,"#7caa85",3);stroke(x,y-22,x+15,y-38,"#7caa85",3);ellipse(x-14,y-33,9,5,"#81b885");ellipse(x+17,y-40,10,5,"#81b885")}
function sofaDraw(x,y){round(x-39,y-27,78,59,17,"#bea7d9");round(x-30,y-19,60,43,12,"#dfcef0");round(x-39,y-27,16,53,9,"#ac93cc");round(x+23,y-27,16,53,9,"#ac93cc");stroke(x-25,y+18,x+25,y+18,"#b8a6d3",3)}
function boxDraw(x,y){ellipse(x,y+23,29,8,"#ceb4aa");round(x-26,y-19,52,42,4,"#daab71");round(x-22,y-24,44,10,2,"#edc48c");stroke(x-3,y-19,x-3,y+23,"#c28f59",2);label("⌣",x+12,y+11,"19px system-ui","#9b744e")}
function catDraw(x,y,t){const f=fur[save.cat],tail=Math.sin(t*.006)*5;ctx.save();ctx.translate(x,y);ellipse(0,23,29,8,"#846b7e37");ctx.strokeStyle=f[1];ctx.lineWidth=12;ctx.lineCap="round";ctx.beginPath();ctx.moveTo(21,7);ctx.bezierCurveTo(41,6,41,-16,28,-22+tail);ctx.stroke();ctx.fillStyle=f[0];ctx.strokeStyle=f[1];ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-28,-18);ctx.lineTo(-28,-44);ctx.quadraticCurveTo(-25,-49,-20,-43);ctx.lineTo(-8,-28);ctx.lineTo(8,-28);ctx.lineTo(22,-44);ctx.quadraticCurveTo(26,-47,28,-40);ctx.lineTo(28,-18);ctx.closePath();ctx.fill();ctx.stroke();ctx.fillStyle="#f7c4bb";ctx.beginPath();ctx.moveTo(-22,-29);ctx.lineTo(-22,-38);ctx.lineTo(-13,-30);ctx.closePath();ctx.fill();ctx.beginPath();ctx.moveTo(16,-30);ctx.lineTo(23,-39);ctx.lineTo(23,-29);ctx.closePath();ctx.fill();ellipse(0,-4,33,31,f[0]);ellipse(0,15,17,8,f[2]);if(Math.floor(t/2800)%9===0){stroke(-15,-8,-5,-8,"#574759",3);stroke(8,-8,18,-8,"#574759",3)}else{ellipse(-13,-10,3.5,5.2,"#473c51");ellipse(13,-10,3.5,5.2,"#473c51");shape(-14,-12,1.3,"white");shape(12,-12,1.3,"white")}ellipse(-23,3,6,4,"#f49b9e");ellipse(23,3,6,4,"#f49b9e");ctx.fillStyle="#aa6973";ctx.beginPath();ctx.moveTo(-4,1);ctx.lineTo(4,1);ctx.lineTo(0,6);ctx.closePath();ctx.fill();stroke(0,6,-7,10,"#886270",1.5);stroke(0,6,7,10,"#886270",1.5);for(const side of[-1,1]){stroke(side*17,6,side*36,3,"#936f73",1.4);stroke(side*17,10,side*35,15,"#936f73",1.4)}
if(save.cat===0){for(const dx of[-8,0,8])stroke(dx,-27,dx-3,-21,f[1],3)}if(save.cat===1){shape(-25,-27,5,"#d3bfc4");shape(23,-28,5,"#d3bfc4")}
if(save.cat===2){ctx.fillStyle="#685a8b";ctx.beginPath();ctx.moveTo(-26,-40);ctx.lineTo(0,-62);ctx.lineTo(26,-40);ctx.fill();round(-30,-44,60,8,4,"#685a8b")}
if(save.cat===3){ellipse(0,-44,12,7,"#f6d2e3");shape(0,-46,5,"#e58ca4")}
if(save.cat===4){ellipse(0,-45,11,7,"#fff2ac");label("★",0,-43,"bold 13px system-ui","#ae8acc")}
ctx.restore()}
function humanDraw(x,y,t){ctx.save();ctx.translate(x,y);ellipse(0,28,24,8,"#a4798755");const leg=Math.sin(t*.008)*2;round(-18,5,14,20+leg,5,"#6d6488");round(5,5,14,20-leg,5,"#6d6488");ellipse(0,0,25,28,"#86b2a0");ellipse(0,-32,19,20,"#f7d5b4");ctx.fillStyle="#71536b";ctx.beginPath();ctx.arc(0,-38,20,Math.PI,Math.PI*2);ctx.lineTo(20,-30);ctx.lineTo(-20,-30);ctx.fill();ellipse(-6,-31,2.4,3,"#453b4c");ellipse(6,-31,2.4,3,"#453b4c");stroke(-4,-22,4,-22,"#ae7778",2);ctx.restore()}
function yarnDraw(x,y,time){const r=12+Math.sin(time*.007)*1.2;ellipse(x,y+13,20,6,"#b4879b44");shape(x,y,r,"#dc93ba");stroke(x-9,y-6,x+9,y+8,"#fff0f4",2);stroke(x+3,y-11,x-4,y+10,"#fff0f4",2);ctx.strokeStyle="#ba6b99";ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(x+11,y+5);ctx.bezierCurveTo(x+30,y+4,x+29,y+24,x+38,y+21);ctx.stroke()}
function lampDraw(x,y,on,time){round(x-18,y-24,36,51,8,on?"#8d90a0":"#f9d7a6");round(x-13,y-21,26,34,7,on?"#c9c7df":"#ffedb8");ellipse(x,y+30,25,7,"#ac8a9255");label(on?"☾":"☀",x,y+11,"bold 22px system-ui",on?"#81749d":"#edb778")}
function milkDraw(x,y){ellipse(x,y+16,25,9,"#9da2b955");ellipse(x,y+5,26,15,"#9db8cb");ellipse(x,y+2,22,10,"#fffaf2");label("♡",x,y+7,"bold 16px system-ui","#dd9dad")}
function vacuumDraw(x,y,time){
 // A clearly labeled robot vacuum, with a red caution rim rather than a bun-shaped prop.
 ellipse(x,y+20,31,9,"#584c6844");
 ellipse(x,y+1,34,28,"#e98087");ellipse(x,y,29,23,"#554d69");
 ellipse(x,y-2,23,17,"#d1e1ec");
 round(x-15,y-9,30,12,5,"#8394a6");
 round(x-12,y-6,24,6,3,"#e6f3f6");
 shape(x-18,y+12,3,"#f5be70");shape(x+18,y+12,3,"#f5be70");
 label("!",x+24,y-17,"bold 18px system-ui","#fff4c8");
}
// The VACUUM tag is drawn after the owner (Q2 nit: the owner standing by the vacuum covered it, "VAC◻UM").
function vacuumTagDraw(x,y){
 const vf=Math.max(12,tagFont-2),vt=lang==="zh"?"扫地机":"VACUUM";ctx.font="bold "+vf+"px system-ui";const vw=vf>12?Math.max(62,(ctx.measureText(vt)?.width||0)+12):62; // public tag at its own 12 px; only an enlarged phone tag grows
 round(x-vw/2,y+25,vw,vf+5,6,"#6c4459");
 label(vt,x,y+26+vf,"bold "+vf+"px system-ui","#ffffff");
}
// New for the VIP (no public counterpart): the dog and the locked door. Each has a placeholder picture in art/ (act-dog.webp,
// act-door.webp, 168 x 168, drawn on one tile; prompts in PROMPTS.md, so a final picture can replace the file as is); until it
// loads, or if it is missing, the same flat pastel shapes are drawn here.
const ART_SRC={dog:"/pawsibly-innocent/art/act-dog.webp",door:"/pawsibly-innocent/art/act-door.webp"},ART={};
function artImg(k){if(!(k in ART)){ART[k]=null;try{if(typeof Image==="function"){const im=new Image();im.onload=()=>{ART[k]=im};im.src=ART_SRC[k]}}catch{}}return ART[k]}
function dogDraw(x,y,t,left){const im=artImg("dog");ctx.save();ctx.translate(x,y);if(left)ctx.scale(-1,1);const b=Math.abs(Math.sin(t*.012))*3;
 if(im){ctx.drawImage(im,-T/2,-T/2-6-b,T,T);ctx.restore();return}
 ellipse(0,24,27,8,"#846b7e37");round(-24,-6-b,40,28,13,"#e3b583");round(-20,16-b,9,10,4,"#c99a6b");round(6,16-b,9,10,4,"#c99a6b");
 ctx.strokeStyle="#c99a6b";ctx.lineWidth=7;ctx.lineCap="round";ctx.beginPath();ctx.moveTo(-22,0-b);ctx.quadraticCurveTo(-34,-8-b,-30,-20-b);ctx.stroke();
 ellipse(18,-12-b,17,16,"#e3b583");ellipse(29,-7-b,9,7,"#fff1dc");shape(36,-9-b,3.2,"#574759");ellipse(8,-16-b,6,12,"#b4815a");ellipse(20,-16-b,2.6,3.4,"#473c51");ellipse(22,-3-b,4,2.6,"#f49b9e");
 round(-2,-4-b,20,5,2,"#8fb7d9");ctx.restore()}
function doorDraw(x,y){const im=artImg("door");if(im){ctx.drawImage(im,x-T/2,y-T/2,T,T);return}
 ellipse(x,y+36,30,6,"#846b7e30");round(x-30,y-38,60,76,10,"#c99a78");round(x-24,y-32,48,30,7,"#ddb48f");round(x-24,y+3,48,29,7,"#ddb48f");shape(x+18,y+6,4.5,"#f5be70");round(x-6,y-1,12,8,3,"#9a7a5c")}
function petTagDraw(x,y,text,col){const vf=Math.max(12,tagFont-2);ctx.font="bold "+vf+"px system-ui";const vw=Math.max(46,(ctx.measureText(text)?.width||0)+14);round(x-vw/2,y+25,vw,vf+5,6,col);label(text,x,y+26+vf,"bold "+vf+"px system-ui","#ffffff")}
dogDraw=upright(dogDraw);doorDraw=upright(doorDraw);petTagDraw=upright(petTagDraw);
fishDraw=upright(fishDraw);vaseDraw=upright(vaseDraw);sofaDraw=upright(sofaDraw);boxDraw=upright(boxDraw);catDraw=upright(catDraw);humanDraw=upright(humanDraw);yarnDraw=upright(yarnDraw);lampDraw=upright(lampDraw);milkDraw=upright(milkDraw);vacuumDraw=upright(vacuumDraw);vacuumTagDraw=upright(vacuumTagDraw);{const draw0=catDraw;catDraw=(x,y,t)=>{const k=save.cat;save.cat=actCat();try{draw0(x,y,t)}finally{save.cat=k}}}
// The original floor and furniture tile, drawn upright like the sprites so a transposed board shows it unchanged.
const tileArt=upright((cx,cy,x,y)=>{const px=cx-T/2,py=cy-T/2,alt=(x+y)%2;round(px+2,py+2,T-4,T-4,10,s.scene.floor[alt?0:1]);round(px+7,py+7,T-14,T-14,7,s.scene.floor[alt?1:0]);if((x*11+y*13)%9===0){shape(px+15,py+17,2,"#efd9c8");shape(px+22,py+25,1.4,"#efd9c8")}if(s.grid[y][x]==="#"){round(px+4,py+2,T-8,T-8,12,"#9d97b0");round(px+9,py+5,T-18,T-22,10,"#cac1d4");}});
// Bug 2 (jxianhua IMG_4459): the wall motif sits on one board tile ((9,0) landscape, (0,6) portrait); a fish, pot, box, cat,
// owner, pet or door on that tile was drawn over it, so the motif is left out while anything stands there.
function motifFree(){const tx=MIR?0:9,ty=MIR?6:0,on=p=>!!p&&Math.floor(p.x)===tx&&Math.floor(p.y)===ty;
 return !(s.items.some(on)||s.fish.some(f=>!f.taken&&on(f))||s.guard&&!s.guard.taken&&on(s.guard)||s.boxes.some(on)||on(s.door)||on(s.cat)||on(s.owner)||on(s.dog)||on(s.vacuum))}
function roomDecor(time){const theme=s.scene,night=s.night||s.lightTurns>0,motif=motifFree()?ROOM_MOTIF[theme.type]||"":"";if(!MIR){round(12,9,816,48,13,theme.wall);for(let i=0;i<8;i++){shape(38+i*106,20+Math.sin(time*.001+i)*3,2.8,"#fff9eeee")}
label(motif,810,43,"bold 29px system-ui","#fff8f5")}
// Portrait (transposed board): the same wall band, upright along the top of the screen at the public height, inset, colour,
// sparkle size and spacing and motif; only its length follows the narrower board, so it covers the top of the first screen row as in landscape.
else scr(0,0,(sx,sy,w)=>{round(12,9,w-24,48,13,theme.wall);const n=Math.floor((w-98)/106)+1;for(let i=0;i<n;i++){shape(38+i*106,20+Math.sin(time*.001+i)*3,2.8,"#fff9eeee")}label(motif,w-30,43,"bold 29px system-ui","#fff8f5")});
/* No decorative central rug: it looked like a target despite having no effect. */
if(night){round(0,0,840,588,0,"#6463a319");for(let i=0;i<12;i++){let x=30+i*67,y=110+(i*61)%440;shape(x,y,1.5+Math.sin(time*.002+i), "#fff9d1aa")}}
}
// Scorer C (f86f9e269): labels were kept off the owner only, so a tag or pop could sit on a pot, the sofa, a fish or the
// wall band. sceneBoxes() is every drawn sprite's screen box (scr space, the drawn extent round its anchor, upright) plus the
// wall band (the on-board HUD); every board text label (cat tag, pops, x6 and flap lines) is placed on the first clear spot.
/* TR, not MIR: inside scr() (the cat tag) MIR is off while the screen is still the transposed one */
function sceneBoxes(){const B=[],o=s.owner,ow=TR?588:840,add=(who,bx,by,x0,y0,x1,y1)=>{const [sx,sy]=TR?[by,bx]:[bx,by];B.push({who,x0:sx+x0,y0:sy+y0,x1:sx+x1,y1:sy+y1})};
 B.push({who:"wall",x0:0,y0:0,x1:ow,y1:57});
 for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(s.grid[y][x]==="S")add("sofa",(x+.5)*T,(y+.5)*T,-39,-27,39,32);
 for(const b of s.boxes)add("box",(b.x+.5)*T,(b.y+.5)*T,-29,-24,29,31);
 if(s.door)add("door",(s.door.x+.5)*T,(s.door.y+.5)*T,-32,-28,32,38);if(s.gate&&!s.gate.open)add("gate",(s.gate.x+.5)*T,(s.gate.y+.5)*T,-38,-38,38,38);
 for(const it of s.items)add(it,it.x*T,it.y*T,-22,it.state==="shelf"?-48:-14,22,it.state==="shelf"?18:24);
 for(const f of [...s.fish,...(s.guard?[s.guard]:[])])if(!f.taken)add(f,f.x*T,f.y*T,-26,-24,42,18);
 if(s.dog)add("dog",s.dog.x*T,s.dog.y*T,-34,-34,34,34);if(s.vacuum)add("vacuum",s.vacuum.x*T,s.vacuum.y*T,-34,-34,34,34);
 add("owner",o.x*T,o.y*T,-26,-50,26,38);add("cat",s.cat.x*T,s.cat.y*T,-38,-42,48,42);for(const r of s.placedL||[])B.push({who:"label",...r});return B}
// Overlap area (px^2) of a screen rect with the scene boxes, skipping the label's own sprite (skip).
function sceneHit(r,skip,B=sceneBoxes()){let a=0;for(const b of B){if(skip&&skip.includes(b.who))continue;const w=Math.min(r.x1,b.x1)-Math.max(r.x0,b.x0),h=Math.min(r.y1,b.y1)-Math.max(r.y0,b.y0);if(w>0&&h>0)a+=w*h}return a}
// A text label's drawn box (labelBox less its 6 px pad); the first candidate anchor with none of it on a sprite, else the least covered.
// A text label's drawn box (labelBox less its 6 px pad) on the first candidate anchor with none of it on a sprite; none clear:
// the nearest clear spot on a 30 x 24 px grid round the first candidate (anywhere on the board), else the least covered.
const LGRID=(()=>{const G=[];for(let dx=-840;dx<=840;dx+=30)for(let dy=-588;dy<=588;dy+=24)G.push([dx,dy]);return G.sort((a,b)=>Math.hypot(...a)-Math.hypot(...b))})();
function placeLabel(txt,font,cands,skip){const B=sceneBoxes();let best=null;const tryAt=(at,i)=>{const b=labelBox(txt,...at,font),r={x0:b.x0+6,y0:b.y0+6,x1:b.x1-6,y1:b.y1-6},a=sceneHit(r,skip,B);if(!best||a<best.a)best={at,i,a,r};return !a};
 const done=()=>{s.placedL?.push(best.r);return best};
 for(let i=0;i<cands.length;i++)if(tryAt(cands[i],i))return done();
 const [ax,ay]=cands[0];for(const [dx,dy] of LGRID)if(tryAt(off(ax,ay,dx,dy),cands.length))return done();return done()}
// Scorer C round 3: a label more than 30 px from the sprite it names gets a short pointer toward it (dotted line and dot).
// r: the label box, scr space; who: the scene box it names (an object or "cat"/"owner"/"dog"/"door"), else the anchor point.
function tieLabel(r,who,bx,by){if(!r)return;const B=sceneBoxes(),t=B.find(b=>b.who===who),[px,py]=TR?[by,bx]:[bx,by],tb=t||{x0:px,y0:py,x1:px,y1:py};
 const gx=Math.max(0,tb.x0-r.x1,r.x0-tb.x1),gy=Math.max(0,tb.y0-r.y1,r.y0-tb.y1);if(Math.hypot(gx,gy)<=30)return;
 const ax=Math.max(r.x0,Math.min((tb.x0+tb.x1)/2,r.x1)),ay=Math.max(r.y0,Math.min((tb.y0+tb.y1)/2,r.y1)),ex=Math.max(tb.x0,Math.min(ax,tb.x1)),ey=Math.max(tb.y0,Math.min(ay,tb.y1)),d=Math.hypot(ex-ax,ey-ay)||1,
  sx=ax+(ex-ax)*4/d,sy=ay+(ey-ay)*4/d,tx=ex-(ex-ax)*8/d,ty=ey-(ey-ay)*8/d;s.ties?.push({x0:sx,y0:sy,x1:tx,y1:ty,who:typeof who==="string"?who:"item"});
 scr(0,0,()=>{ctx.save();ctx.strokeStyle="#7a4b8ccc";ctx.lineWidth=2.5;ctx.setLineDash?.([4,4]);ctx.beginPath();ctx.moveTo(sx,sy);ctx.lineTo(tx,ty);ctx.stroke();ctx.setLineDash?.([]);ctx.fillStyle="#7a4b8c";ctx.beginPath();ctx.arc(tx,ty,4,0,Math.PI*2);ctx.fill();ctx.restore()})}
function guideTagAt(x,cy,SWd,SHd,text,offset,tint,R=0,cat=null){const h=guideFont+10;const font="800 "+guideFont+"px Nunito,system-ui";ctx.font=font;const measured=ctx.measureText(text)?.width||[...text].reduce((a,ch)=>a+(/[\u3400-\u9fff]/.test(ch)?guideFont:guideFont*.62),0);const w=Math.min(250,Math.max(56,measured+16));
 const fit=yy=>Math.max(8,Math.min(SHd-h-5,yy)),fitX=xx=>Math.max(w/2+5,Math.min(SWd-5-w/2,xx));
 const gap=(cx,yy)=>{const nx=Math.max(cx-w/2,Math.min(x,cx+w/2)),ny=Math.max(yy,Math.min(cy,yy+h));return Math.hypot(nx-x,ny-cy)};
 // Candidates: the asked side, the other side, then left and right of the anchor; the first clear of the glow ring (R) and of every
 // sprite and the wall band wins, else the least covered (scorer C: the tag sat on the pot on the sofa).
 const C=[[fitX(x),fit(cy+offset)],[fitX(x),fit(offset>=0?cy-96:cy+46)],[fitX(x-w/2-52),fit(cy-h/2)],[fitX(x+w/2+56),fit(cy-h/2)]],B=sceneBoxes();
 let pick=null;const test=([cx,yy])=>{const a=sceneHit({x0:cx-w/2,y0:yy,x1:cx+w/2,y1:yy+h},null,B),ok=!(R>0)||gap(cx,yy)>=R,c={cx,y:yy,a:a+(ok?0:1e7)};if(!pick||c.a<pick.a)pick=c;return !c.a};
 /* none of the four clear: the nearest clear spot on the board (review: the grid is only walked then) */
 if(!C.some(test))LGRID.some(([dx,dy])=>test([fitX(C[0][0]+dx),fit(C[0][1]+dy)]));
 const cx=pick.cx,y=pick.y;s.tagBox={x0:cx-w/2,y0:y,x1:cx+w/2,y1:y+h};s.placedL?.push(s.tagBox);
 round(cx-w/2,y,w,h,9,"#fffaf5f5");label(text,cx,y+guideFont+2,font,tint);}
const ROOM_MOTIF={lounge:"☀",kitchen:"♡",laundry:"☁",bedroom:"☾",library:"✦",plants:"❀",night:"✧",final:"★"};
let fx=[];
function throwStars(p,color){for(let i=0;i<9;i++)fx.push({x:(p.x+.5)*T,y:(p.y+.5)*T,dx:(Math.random()-.5)*4,dy:-Math.random()*3-1,life:30,col:color});}
// ---- state ---------------------------------------------------------------------------------------------------------------
const input={drag:null,keys:new Set(),path:null,dest:null,wait:0,stuck:0,was:null,hold:false};
const KEYDIR={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1],a:[-1,0],d:[1,0],w:[0,-1],s:[0,1],A:[-1,0],D:[1,0],W:[0,-1],S:[0,1]};
// The queued fish spot farthest from p (the next fish of a wave comes out across the room).
function farthest(pool,p){let k=0;pool.forEach((f,i)=>{if(Math.hypot(f.x-p.x,f.y-p.y)>Math.hypot(pool[k].x-p.x,pool[k].y-p.y))k=i});return k}
function fresh(){
 const room=ROOMS[ROOM],grid=room.rows.map(r=>r.split("")),fish=[],items=[],boxes=[];let cat=null,human=null,door=null;
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){const t=grid[y][x];
  if(t==="C"){cat={x:x+.5,y:y+.5};grid[y][x]="."}if(t==="H"){human={x:x+.5,y:y+.5};grid[y][x]="."}
  if(t==="F"){fish.push({x:x+.5,y:y+.5,taken:false});grid[y][x]="."}if(t==="V"){items.push(item(x,y,false));grid[y][x]="."}
  if(t==="B"){boxes.push({x,y});grid[y][x]="."}if(t==="E")door={x,y}}
 for(const [x,y] of SHELF)items.push(item(x,y,true));
 for(const [x,y] of FLOOR_ITEMS)items.push(item(x,y,false));
 const st0=STAGES[STAGE];let gate=null;if(st0.day===2&&st0.door2){const g=st0.door2;for(const [x,y] of g.walls)grid[y][x]="#";grid[g.at[1]][g.at[0]]="D";
  const key=item(g.key[0],g.key[1],true);key.key=true;items.push(key);gate={x:g.at[0],y:g.at[1],open:false,key}}
 if(CFG.out&&STAGES[STAGE].more){const pool=[...fish,...STAGES[STAGE].more.map(([x,y])=>({x:x+.5,y:y+.5,taken:false}))];fish.length=0;
  for(let i=0;i<CFG.out&&pool.length;i++)fish.push(pool.splice(farthest(pool,cat),1)[0]);var queue=pool}else var queue=[];
 const st=STAGES[STAGE],o={...human,ang:CHORES[0].face*DEG,mode:"walk",stop:0,path:[],t:0,phase:0,base:0,noise:null};
 const pat=ROOMS[ROOM].patrol.map(([x,y])=>({x:x+.5,y:y+.5}));
 s={room,index:ROOM,stage:STAGE,day:st.day,twist:st.twist,scene:SCENES[ROOM],grid,vacuum:st.twist==="vacuum"?{x:pat[0].x,y:pat[0].y,leg:0,pts:pat}:null,bumpT:-9,gate,
  dog:st.day===2&&st.d2==="dog"&&st.dog?(()=>{const pts=st.dog.map(([x,y])=>({x:x+.5,y:y+.5}));return {x:pts[0].x,y:pts[0].y,leg:0,pts,mode:"patrol",path:[],t:0,barkT:-9,ang:0}})():null,barks:0,
  creaks:(st.creak||[]).map(([x,y])=>({x,y,t:-9})),onCreak:null,creakSaid:false,d2:st.day===2?st.d2||"":"",night:st.day===2&&st.d2==="dark",lamp:false,lampClock:0,lightTurns:0,cat:{...cat,vx:0,vy:0},start:{...cat},owner:o,items,fish,queue,boxes,door,
  susp:0,seen:false,pending:null,unseenT:9,jumped:false,bang:-9,combo:1,clean:true,score:0,time:0,started:false,done:false,result:null,
  noises:[],pops:[],spot:null,doubt:0,sightings:0,strikes:0,sitT:0,eye:0,decoys:0,peak:0,readySaid:false,guard:guardSpot(),guardSaid:-9,evidenceSaid:false,searched:false,broken:0,got:0,walked:0,stepT:0,innocentSince:0,wasInnocent:true,events:[],
  tut:STAGE===0&&st.day===1&&(replayTut||actSave().tut==null&&!(Number(actSave().unlocked)>0)&&!Object.keys(actSave().best).length)?{i:0,t:0,wait:false,turned:false,away:false,after:0,flash:0,nudges:0,nudgeT:9,item:null,done:false}:null,star3Lost:false,star3Why:"",closeCalls:0,closeSaid:-9,note:null,vacSaid:false,suspSaid:false,arrowT:-9,played:0,guardSeen:false,boxSaid:false,potSaid:false,tellNow:false,flapT:-9,flapWant:false,tutEndT:-9};CFG.need=needBase/* the guided room 1 needs 3 too: 1 fish under guidance, 2 live (it was 4 when the guide also took the lure fish) */;
 o.path=bfs(tileOf(o),CHORES[0]);
 if(st.nap0){o.stop=CHORES.findIndex(c=>c.nap);o.mode="nap";o.t=paceT(st.nap0);o.path=[];o.ang=CHORES[o.stop].face*DEG}
 replayTut=false;if(s.tut){o.mode="hold";o.base=0;o.ang=0;o.path=[]}
 input.drag=null;input.keys.clear();stopWalk();input.was=null;fx=[];
 return s;
}
// The guarded fish (Q3 appeal, choices): one per room, on the owner's longest chore stop. It can be taken only while the
// owner is off checking a crash (a decoy), and scores CFG.guardMul x. Touched at any other time, a hint says how.
function guardSpot(){if(CFG.noGuard)return null;let best=null;for(const c of CHORES)if(!c.nap&&(!best||c.dwell>best.dwell))best=c;return best?{x:best.x+.5,y:best.y+.5,taken:false}:null}
function item(x,y,shelf){return {x:x+.5,y:y+.5,shelf,state:"shelf",z:0,vx:0,vy:0,vz:0,rot:0,spin:0,bounces:0,combo:1,land:null}}
const tileOf=p=>({x:Math.floor(p.x),y:Math.floor(p.y)});
function solid(x,y){if(x<0||y<0||x>=W||y>=H)return true;const t=s.grid[y][x];return t==="#"||t==="S"||t==="D"}
const isBox=(x,y)=>s.boxes.some(b=>b.x===x&&b.y===y);
const hidden=p=>{const t=tileOf(p);return isBox(t.x,t.y)};
function ownerPass(x,y){return !solid(x,y)&&s.grid[y][x]!=="E"&&!isBox(x,y)}
function bfs(from,to,avoid){const k=(x,y)=>y*W+x,prev=new Map([[k(from.x,from.y),-1]]),q=[from];
 while(q.length){const p=q.shift();if(p.x===to.x&&p.y===to.y)break;for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const n={x:p.x+dx,y:p.y+dy};if(!ownerPass(n.x,n.y)||avoid&&n.x===avoid.x&&n.y===avoid.y||prev.has(k(n.x,n.y)))continue;prev.set(k(n.x,n.y),k(p.x,p.y));q.push(n)}}
 if(!prev.has(k(to.x,to.y)))return [];const path=[];let cur=k(to.x,to.y);while(cur!==-1){path.unshift({x:cur%W+.5,y:Math.floor(cur/W)+.5});cur=prev.get(cur)}return path}
// What the route readout shows: while walking, the owner's own path to the current stop; while dwelling, the path from here to the
// stop after (cached per dwell, so the marked stop is never the tile under the owner); while investigating, the path to the noise.
let ahead={key:null,path:[]};
function routeView(){const o=s.owner;let next=null,path=o.path;
 if(o.mode==="dwell"||o.mode==="nap"){next=CHORES[(o.stop+1)%CHORES.length];const key=o.stop+":"+Math.floor(o.x)+","+Math.floor(o.y);if(ahead.key!==key)ahead={key,path:bfs(tileOf(o),next)};path=ahead.path}
 else if(o.mode==="walk")next=CHORES[o.stop];
 // Dot and line sizes hold a minimum on screen (CSS px), so the route stays readable on a 320 px phone.
 return {r:{stop:Math.max(4,3.5*dotK),next:Math.max(7,5.5*dotK),line:Math.max(3,2*dotK)},k:dotK,stops:CHORES.map(c=>({x:c.x,y:c.y})),next:next&&{x:next.x,y:next.y},line:[{x:o.x,y:o.y},...path.map(p=>({x:p.x,y:p.y}))]}}
const angDiff=(a,b)=>{let d=(a-b)%(2*Math.PI);if(d>Math.PI)d-=2*Math.PI;if(d<-Math.PI)d+=2*Math.PI;return d};
function clearLine(ax,ay,bx,by){const d=Math.hypot(bx-ax,by-ay),n=Math.max(1,Math.ceil(d/.08));for(let i=1;i<n;i++){const x=ax+(bx-ax)*i/n,y=ay+(by-ay)*i/n;if(solid(Math.floor(x),Math.floor(y)))return false}return true}
// The cone the owner sees, as rays (also what is drawn): blocked by walls, counters and sofas.
const sightRange=()=>s.d2==="dark"&&!s.lamp?CFG.darkRange:CFG.range;
function rayLen(a){const o=s.owner,R=sightRange();let d=0;while(d<R){d=Math.min(R,d+.06);if(solid(Math.floor(o.x+Math.cos(a)*d),Math.floor(o.y+Math.sin(a)*d)))return d}return R}
function sees(ign){const o=s.owner,p=s.cat;if(o.mode==="nap"||!ign&&hidden(p))return false;const dx=p.x-o.x,dy=p.y-o.y,d=Math.hypot(dx,dy);if(d<CFG.near)return true;if(d>sightRange())return false;
 const da=angDiff(Math.atan2(dy,dx),o.ang);if(Math.abs(da)>CFG.cone/2*DEG||(s.d2==="basket"&&da>0))return false;return clearLine(o.x,o.y,p.x,p.y)}
const walking=()=>!!input.path&&input.wait<=0;
const innocent=()=>!input.drag&&!walking()&&![...input.keys].some(k=>KEYDIR[k]);
// ---- input ---------------------------------------------------------------------------------------------------------------
function begin(){if(s.started||s.done)return;s.started=true;const st=STAGES[STAGE];if(st.day===1&&st.intro)note("intro_"+st.intro);else if(st.day===2&&!st.daily&&st.intro2){note("intro_"+st.intro2);if(st.intro2==="vacuum")s.vacSaid=true}else if(st.day===2&&st.door2)note("c_door");metric("game_start",{level:LEVEL})}
const act={
 drag(x,y,lx=x,ly=y){if(s.done||menuOpen)return;const cx=v=>Math.max(0,Math.min(W,v)),cy=v=>Math.max(0,Math.min(H,v));stopWalk();input.drag={x:cx(x),y:cy(y),lx:cx(lx),ly:cy(ly)};begin()},
 release(){input.drag=null},
 tap(x,y){return tapTo(x,y)},
 freeze(){return freezeCat()},
 state:()=>({drag:input.drag,path:input.path,dest:input.dest,wait:input.wait,was:input.was}),
 key(k,down){if(k===" "||k==="Space"||k==="Spacebar"){if(down){input.drag=null;input.keys.clear();stopWalk()}return}
  if(!KEYDIR[k])return;if(down){if(s.done||menuOpen)return;stopWalk();input.keys.add(k);begin()}else input.keys.delete(k)}
};
// ---- tap to move (GAMEPLAY-PLAN.md; director change 4) ---------------------------------------------------------------------
// A tap routes the cat along tiles it can walk (not counters, sofas or a locked door). The route keeps off tiles holding a
// fish or a floor vase unless that tile is the destination, so walking somewhere never takes or breaks something by accident.
// A tap on a counter or sofa vase walks to its nearest free side, then pushes into it (the bump knocks it off).
function stopWalk(){input.path=null;input.dest=null;input.tapAt=null;input.wait=0;input.stuck=0;input.hold=false;input.auto=false}
function catPath(from,to,avoid){const k=(x,y)=>y*W+x,goal=k(to.x,to.y),prev=new Map([[k(from.x,from.y),-1]]),q=[from];
 while(q.length){const p=q.shift();if(k(p.x,p.y)===goal)break;for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const n={x:p.x+dx,y:p.y+dy},nk=k(n.x,n.y);if(solid(n.x,n.y)||prev.has(nk)||(avoid&&nk!==goal&&avoid.has(nk)))continue;prev.set(nk,k(p.x,p.y));q.push(n)}}
 if(!prev.has(goal))return null;const path=[];let cur=goal;while(cur!==-1){path.unshift({x:cur%W+.5,y:Math.floor(cur/W)+.5});cur=prev.get(cur)}path.shift();return path}
function keepOff(){const k=new Set(),add=(x,y)=>k.add(Math.floor(y)*W+Math.floor(x));for(const f of s.fish)if(!f.taken)add(f.x,f.y);if(s.guard&&!s.guard.taken)add(s.guard.x,s.guard.y);
 for(const it of s.items)if(it.state==="shelf"&&!it.shelf)add(it.x,it.y);add(s.door.x,s.door.y);return k}
// Bug 2 (code review): a walk goes round the owner's tile when it can, since the cat can no longer pass through the owner.
// It keeps the A2 rule: the way round is taken only when it is no riskier and at most 2 tiles longer than the plain route.
const routeTo=(from,to)=>{const ko=keepOff(),ot=tileOf(s.owner),ok=ot.y*W+ot.x,plain=safePath(from,to,ko)||safePath(from,to,null);
 if(!plain||!plain.some(p=>Math.floor(p.x)===ot.x&&Math.floor(p.y)===ot.y))return plain;/* only a route through the owner changes */
 const round=safePath(from,to,new Set([...ko,ok]))||safePath(from,to,new Set([ok])),n=p=>riskOf(p).filter(Boolean).length;
 return round&&(!plain||round.length<=plain.length+2&&n(round)<=n(plain))?round:plain};
function planTo(wx,wy){const t={x:Math.floor(wx),y:Math.floor(wy)};if(t.x<0||t.y<0||t.x>=W||t.y>=H)return null;const from=tileOf(s.cat);
 if(!solid(t.x,t.y)){const path=routeTo(from,t);if(!path)return null;if(!path.length&&Math.hypot(s.cat.x-t.x-.5,s.cat.y-t.y-.5)<.25)return null;
  return {path:path.length?path:[{x:t.x+.5,y:t.y+.5}],dest:{x:t.x+.5,y:t.y+.5}}}
 let best=null;for(const [a,b] of [[0,1],[0,-1],[1,0],[-1,0]]){const n={x:t.x+a,y:t.y+b};if(n.x<0||n.y<0||n.x>=W||n.y>=H||solid(n.x,n.y))continue;const p=routeTo(from,n);if(p&&(!best||p.length<best.p.length))best={n,p}}
 if(!best)return null;const vase=s.items.some(i=>i.state==="shelf"&&i.shelf&&Math.floor(i.x)===t.x&&Math.floor(i.y)===t.y),path=[...best.p];
 if(!path.length)path.push({x:best.n.x+.5,y:best.n.y+.5});if(vase)path.push({x:t.x+.5,y:t.y+.5,poke:true});return {path,dest:vase?{x:t.x+.5,y:t.y+.5}:{x:best.n.x+.5,y:best.n.y+.5}}}
// The path shows its cost before the cat moves (director change 3): a cell the owner's cone covers now (with the sweep at a
// stop), or will cover from the next stop on the route (its facing plus the dwell sweep), is risky and drawn pink.
function inView(px,py,ox,oy,ang,half){const dx=px-ox,dy=py-oy,d=Math.hypot(dx,dy);if(d>sightRange())return false;if(d>1e-6&&Math.abs(angDiff(Math.atan2(dy,dx),ang))>half)return false;return clearLine(ox,oy,px,py)}
function riskCellFn(){const o=s.owner;if(o.mode==="nap")return p=>Math.hypot(p.x-o.x,p.y-o.y)<CFG.wakeNear+.35;const half=CFG.cone/2*DEG,sw=(o.mode==="look"?CFG.lookSweep:o.mode==="dwell"?CFG.sweep:0)*DEG,nx=routeView().next,st=nx&&CHORES.find(c=>c.x===nx.x&&c.y===nx.y);
 return p=>Math.hypot(p.x-o.x,p.y-o.y)<CFG.near||inView(p.x,p.y,o.x,o.y,o.ang,half+sw)||!!st&&inView(p.x,p.y,st.x+.5,st.y+.5,st.face*DEG,half+CFG.sweep*DEG)}
function riskOf(path){if(!path)return [];if(tutOn())return path.map(()=>false);const f=riskCellFn();return path.map(p=>!p.poke&&f(p))}
// Addendum pawsibly-10 (2): among paths at most 2 tiles longer than the shortest, the one with the fewest risky cells (ties: shorter).
function safePath(from,to,avoid){const base=catPath(from,to,avoid);if(!base||tutOn()||!base.length)return base;const k=(x,y)=>y*W+x,goal=k(to.x,to.y),f=riskCellFn(),rc=new Map(),risk=c=>{if(!rc.has(c))rc.set(c,f({x:c%W+.5,y:Math.floor(c/W)+.5})?1:0);return rc.get(c)};
 const layers=[new Map([[k(from.x,from.y),{r:0,prev:-1}]])];let best=null;
 for(let len=1;len<=base.length+2;len++){const next=new Map();for(const [c,v] of layers[len-1]){const x=c%W,y=Math.floor(c/W);for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const nx=x+dx,ny=y+dy;if(nx<0||ny<0||nx>=W||ny>=H||solid(nx,ny))continue;const nc=k(nx,ny);if(avoid&&nc!==goal&&avoid.has(nc))continue;const r=v.r+risk(nc),cur=next.get(nc);if(!cur||r<cur.r)next.set(nc,{r,prev:c})}}
  layers.push(next);const g=next.get(goal);if(g&&(!best||g.r<best.r))best={r:g.r,len}}
 if(!best)return base;const path=[];let c=goal;for(let len=best.len;len>0;len--){path.unshift({x:c%W+.5,y:Math.floor(c/W)+.5});c=layers[len].get(c).prev}return path}
// Only the glowing target reacts during the tutorial; a tap elsewhere pulses the ring (nudge) and does nothing else.
// Bug 1 (jxianhua IMG_4458): that refusal was silent, so a tap on the fish (the stated goal) looked broken; coachText now says why.
function tapTo(x,y){if(!s||s.done||menuOpen)return false;const t=tutOn()?TUT[s.tut.i]:null;
 if(t&&(s.tut.wait||t.k==="freeze"&&s.tut.turned||Math.floor(x)!==t.at[0]||Math.floor(y)!==t.at[1])){s.tut.nudges++;s.tut.nudgeT=0;s.tut.cause=null;/* scorer C: a new refusal replaces an older notice ("Skipped this step"), so it is never silent */audio("wait");if(!s.tut.wait&&!(t.k==="freeze"&&s.tut.turned)&&(s.tut.sn=(s.tut.sn||0)+1)>=4){s.events.push({type:"tutSkipAuto",step:t.k});if(t.k==="freeze")s.tut.force=true;else{tutNext(true);if(t.k==="knock"&&tutOn()&&TUT[s.tut.i].k==="lure")tutNext(true);s.tut.cause={k:"tutSkipped",t:s.tut.ck||0};begin()}}return false}
 if(t)s.tut.nudgeT=9;/* a tap the guide takes ends the "only the glowing ring" line at once */
 if(s.guard&&!s.guard.taken&&!tutOn()&&Math.floor(x)===Math.floor(s.guard.x)&&Math.floor(y)===Math.floor(s.guard.y)&&!decoyOn()){/* every tap (a repeat too) on the locked fish says why at once; review N5: on Day 1 the room starts first, so its intro note never overwrites the reason on a first tap; review R2-1: a Day-2 room that has not started yet keeps its intro note (its only rule lesson), and the reason shows from the next tap */if(s.started||STAGES[STAGE].day!==2){begin();s.guardSaid=s.time;s.guardSeen=true;note("guardLocked");s.arrowT=s.time}}
 const cur=input.path&&input.dest,ta=input.tapAt,same=!!input.path&&(ta&&ta.x===Math.floor(x)&&ta.y===Math.floor(y)||cur&&Math.floor(cur.x)===Math.floor(x)&&Math.floor(cur.y)===Math.floor(y));if(same){if(input.hold){input.hold=false;input.auto=false;input.wait=0;s.events.push({type:"riskyGo",t:s.time})}return true}
 const plan=planTo(x,y);if(!plan)return false;const od=input.path&&input.dest;if(od&&(Math.floor(od.x)!==Math.floor(plan.dest.x)||Math.floor(od.y)!==Math.floor(plan.dest.y)))input.was={x:od.x,y:od.y,t:0};
  input.drag=null;input.path=plan.path;input.dest=plan.dest;input.tapAt={x:Math.floor(x),y:Math.floor(y)};input.wait=CFG.preview;input.stuck=0;input.hold=false;input.auto=false;
 // R7-5: the room starts (its intro note) before the risk note, so "tap again to go" is never overwritten on a first tap.
 begin();if(!tutOn()&&riskOf(plan.path).some(Boolean)){input.hold=true;input.wait=1e9;s.events.push({type:"riskyHold",t:s.time})}return true}
function freezeCat(){if(!s||s.done)return false;
 // Bug 1: in the guide a press on the still cat was a silent no-op too; it now pulses the ring and gets the same coach line.
 if(!input.path&&!input.drag){const t=tutOn()?TUT[s.tut.i]:null;if(t&&!s.tut.wait&&!(t.k==="freeze"&&s.tut.turned)){s.tut.nudges++;s.tut.nudgeT=0;s.tut.cause=null;audio("wait")}return false}stopWalk();input.drag=null;audio("hide");return true}
// Follows the tapped path: the next waypoint until it is reached; a poke into a counter ends when the cat stops moving.
function stepPath(dt){if(input.was&&(input.was.t+=dt)>.8)input.was=null;const P=input.path;if(!P)return;if(input.hold){if(s.seen||s.eye>0||s.pending!==null||sees()||turnSoon()!==null||riskOf(P).some(Boolean)||!ghostClear([{x:s.cat.x,y:s.cat.y},...P.slice(0,2)],.8))return;input.hold=false;input.auto=true;input.wait=CFG.preview;s.events.push({type:"riskyClear",t:s.time})}
 // Review round 10 (B1) and the director 22:25Z: the player did not confirm an auto-released walk, so the game never walks
 // it into view: it stops at the edge, held again ("?" and all), before its next cell turns risky or the cat is in sight.
 if(input.auto&&(s.seen||s.eye>0||s.pending!==null||sees()||riskOf(P.slice(0,2)).some(Boolean))){input.hold=true;input.auto=false;input.wait=1e9;s.events.push({type:"riskyReHold",t:s.time});return}if(input.wait>0){input.wait-=dt;return}
 while(P.length){const p=P[0];if(p.poke)break;if(Math.hypot(p.x-s.cat.x,p.y-s.cat.y)<(P.length>1?.2:.06))P.shift();else break}if(!P.length)stopWalk()}
// ---- the guided first minute (room 1 on a fresh save; GAMEPLAY-PLAN.md section b) ------------------------------------------
// Walk, freeze, steal (sneaking only; knock and lure are room 2's lesson): one glowing target each (Kitchen tiles), one prompt at a time. The clock is frozen, the
// owner holds still facing away until a step needs them, and only the step's own fish or vase can be taken or knocked.
const TUT=[{k:"walk",at:[1,5]},{k:"freeze",at:[4,2]},{k:"fish",at:[2,4]}];
const tutOn=()=>!!s&&!!s.tut&&!s.tut.done;
const tutTarget=()=>tutOn()?{x:TUT[s.tut.i].at[0],y:TUT[s.tut.i].at[1]}:null;
const tutLets=(p,k)=>!tutOn()||TUT[s.tut.i].k===k&&Math.floor(p.x)===TUT[s.tut.i].at[0]&&Math.floor(p.y)===TUT[s.tut.i].at[1];
// The owner sees nothing during the tutorial, except in the freeze step once the cat has frozen (the taught sighting).
const tutBlind=()=>tutOn()&&!(TUT[s.tut.i].k==="freeze"&&s.tut.turned&&!s.tut.wait&&!s.tut.away);
function tutNext(quiet){const T0=s.tut,t=TUT[T0.i];if(!quiet){throwStars({x:t.at[0],y:t.at[1]},"#ffd89e");audio("bonus")}T0.i++;T0.t=0;T0.wait=false;T0.sn=0;
 if(T0.i>=TUT.length){T0.done=true;actSave().tut=1;saveGame();s.events.push({type:"tutorialDone",t:s.time});s.tutEndT=s.played;const o=s.owner;if(o.mode==="look")o.t=Math.min(o.t,1);else if(o.mode==="hold"){o.mode="dwell";o.t=.8}}}/* the guide ends on the fish now: the owner goes back to the route */
// Returns true while the world holds (the freeze step waiting for the player's tap).
function tutStep(dt){const T0=s.tut;if(!tutOn())return false;T0.t+=dt;T0.nudgeT+=dt;const t=TUT[T0.i],o=s.owner,at={x:t.at[0]+.5,y:t.at[1]+.5},onIt=Math.hypot(s.cat.x-at.x,s.cat.y-at.y)<.25;
 if(t.k==="walk"){if(onIt&&innocent())tutNext();return false}
 if(t.k==="freeze"){
  if(!T0.turned){if(!innocent()&&Math.hypot(s.cat.x-o.x,s.cat.y-o.y)<3.3||onIt&&innocent()||(T0.force||T0.t>25)&&innocent()){if(!(onIt&&innocent())&&!(!innocent()&&Math.hypot(s.cat.x-o.x,s.cat.y-o.y)<3.3)){T0.cause={k:"tutFroze",t:s.tut.ck||0};T0.auto=true;stopWalk();input.drag=null}T0.turned=true;T0.combo=s.combo;T0.wait=!innocent();T0.flash=0;T0.n0=T0.nudges;o.base=Math.atan2(s.cat.y-o.y,s.cat.x-o.x);audio("huh")}}
  if(T0.wait){T0.flash+=dt;const turn=angDiff(o.base,o.ang),max=CFG.turn*dt;o.ang+=Math.max(-max,Math.min(max,turn));s.cat.vx=0;s.cat.vy=0;if(!innocent()){if(T0.nudges-(T0.n0||0)<3&&T0.flash<25)return true;stopWalk();input.drag=null;input.keys.clear();s.events.push({type:"tutFreezeAuto",t:s.time});T0.cause={k:"tutFroze",t:s.tut.ck||0};T0.auto=true}T0.wait=false}
  if(T0.turned){T0.after+=dt;if(!T0.away&&(s.sightings>0&&s.pending===null&&s.doubt>=CFG.doubt||T0.after>4)){T0.away=true;o.base=0}
   if(T0.away&&!s.seen&&!s.eye&&s.pending===null){s.bang=-9;s.sightings=0;s.peak=0;s.susp=0;s.strikes=0;s.note=null;s.suspSaid=false;s.clean=true;s.combo=Math.max(s.combo,T0.combo||1);s.spot=null;s.lastSeen=null;s.searched=false;o.mode="hold";o.path=[];addPop(s.cat.x,s.cat.y-.8,tr("phew"),"#2c7753","cat");tutNext(!!T0.auto)}}
  return false}
 if(t.k==="fish"||t.k==="lure"){const f=s.fish.find(f=>Math.floor(f.x)===t.at[0]&&Math.floor(f.y)===t.at[1]);if(!f||f.taken)tutNext();return false}
 if(t.k==="knock"){if(!T0.item)T0.item=s.items.find(i=>Math.floor(i.x)===t.at[0]&&Math.floor(i.y)===t.at[1])||{state:"gone"};if(T0.item.state!=="shelf")tutNext();return false}
 return false}
// Rooms 1-3 cannot be lost (B2): a close call (caught in the act, or full suspicion) stops the cat, drops suspicion to 50 and
// takes star 3 for this run, saying so once (director change 1); the run goes on.
function closeCall(why="move"){s.pending=null;s.susp=Math.min(s.susp,50);stopWalk();if(tutOn())return;s.closeCalls++;lose3(why);s.events.push({type:"closeCall",t:s.time})}
function lose3(why){if(tutOn())return;const first=!s.star3Lost;s.star3Lost=true;if(first){s.star3Why=why;s.star3T=s.played;s.star3At=s.time}if(s.time-s.closeSaid>1.5){s.closeSaid=s.time;addPop(s.cat.x,s.cat.y-.6,tr(!first?"closeAgain":why==="susp"?"star3Susp":"star3Lost"),"#ae3e60","cat")}}
// ---- simulation ----------------------------------------------------------------------------------------------------------
function wantVel(){let dx=0,dy=0;
 if(walking()){const p=input.path[0];dx=p.x-s.cat.x;dy=p.y-s.cat.y;const d=Math.hypot(dx,dy);if(d<1e-6)return [0,0];const sp=CFG.speed*(input.path.length===1&&!p.poke?Math.min(1,d/.35):1);return [dx/d*sp,dy/d*sp]}
 // Touch: the target is lifted above the finger while the cat is far (so the finger does not cover it) and slides down to
 // the finger as the cat comes within 2 tiles, so holding on a fish or the flap brings the cat right onto it.
 if(input.drag){const g=input.drag,k=Math.max(0,Math.min(1,(Math.hypot(g.x-s.cat.x,g.y-s.cat.y)-.6)/1.4)),tx=g.x+(g.lx-g.x)*k,ty=g.y+(g.ly-g.y)*k;dx=tx-s.cat.x;dy=ty-s.cat.y;const d=Math.hypot(dx,dy);if(d<.06)return [0,0];const sp=CFG.speed*Math.min(1,d/.35);return [dx/d*sp,dy/d*sp]}
 for(const k of input.keys){const v=KEYDIR[k];if(v){const w=TR?[v[1],v[0]]:v;dx+=w[0];dy+=w[1]}}
 const d=Math.hypot(dx,dy);return d?[dx/d*CFG.speed,dy/d*CFG.speed]:[0,0]}
// Bug 2: the cat is pushed out of the owner's body to the sepG edge; a wall can push it back in (sliding along a wall into the
// owner): then it keeps (px,py), the last spot that was no closer. Run after every move of the cat (its walk and a dog's bump).
function offOwner(px,py){const o=s.owner,dx=s.cat.x-o.x,dy=s.cat.y-o.y,g=sepG(s.cat,o);if(g<1){const k=g>1e-6?1/g-1:0;s.cat.x+=dx*k;s.cat.y+=dy*k;collide(s.cat,CFG.catR);
  if(sepG(s.cat,o)<Math.min(1,sepG({x:px,y:py},o))-1e-9){s.cat.x=px;s.cat.y=py}}}
function collide(p,r){const hits=[];for(let it=0;it<3;it++){const x0=Math.floor(p.x-r),x1=Math.floor(p.x+r),y0=Math.floor(p.y-r),y1=Math.floor(p.y+r);
 for(let ty=y0;ty<=y1;ty++)for(let tx=x0;tx<=x1;tx++){if(!solid(tx,ty))continue;const cx=Math.max(tx,Math.min(p.x,tx+1)),cy=Math.max(ty,Math.min(p.y,ty+1)),dx=p.x-cx,dy=p.y-cy,d=Math.hypot(dx,dy);
  if(d>=r)continue;if(!hits.some(h=>h.x===tx&&h.y===ty))hits.push({x:tx,y:ty});
  if(d<1e-6){const l=p.x-tx,rr=tx+1-p.x,u=p.y-ty,b=ty+1-p.y,m=Math.min(l,rr,u,b);if(m===l)p.x=tx-r;else if(m===rr)p.x=tx+1+r;else if(m===u)p.y=ty-r;else p.y=ty+1+r}
  else{p.x+=dx/d*(r-d);p.y+=dy/d*(r-d)}}}return hits}
// Pops never sit on each other or on a fish (change 11): a pop near a live pop or an untaken fish takes the next free row
// above it, counted in screen rows (k), so the stacking holds on the transposed portrait board too.
// Pops rise from 46 px above their anchor (clear of the cat) in rows one font height + 6 apart, picked by current height.
const popStep=()=>Math.max(28,Math.round(Math.max(22,14*dotK))+6),popLift=p=>46+p.t*30+(p.k||0)*popStep();
// F5 (plan rev 3): one pop floats at a time; the rest wait their turn (the front one runs faster while others wait, at
// most 4 kept). A pop by a fish or the x6 fish rises one step, clear of its label.
// When full, the oldest routine pop behind the front goes; a routine pop is not added over a queue of warnings.
// actor: "cat", "owner" or "dog" when the pop is about that actor; it is then drawn beside the actor (scorer C round 3).
function addPop(x,y,text,col="#805875",actor=null){const near=a=>Math.hypot(a.x-x,a.y-y)<1.4;const k=s.fish.some(f=>!f.taken&&near(f))||s.guard&&!s.guard.taken&&near(s.guard)?1:0;const keep=col==="#ae3e60"||text===tr("lured"),p={x,y,text,col,t:0,k,keep,life:readT(text),actor};if(s.pops.length>=4){const j=s.pops.findIndex((q,i)=>i>0&&!q.keep);if(j>0)s.pops.splice(j,1);else if(!keep)return;else s.pops.splice(1,1)}
 // A warning (red: caught in the act, star 3 lost, evidence) never waits: it goes to the front (H1, the cause at once).
 if(col==="#ae3e60"){const f=s.pops[0];/* A3: a pop already on screen is never cut; the warning goes next (its cause is on the coach row at once) */if(f&&f.t>0&&f.t<f.life)s.pops.splice(1,0,p);else s.pops.unshift(p)}else s.pops.push(p)}
// A hint line (in the coach row under the board, never on the room) for 4 s.
// Reading time (SPEC A3): text that hides by itself stays max(2.5 s, 1 s + Han/6) in zh, max(2.5 s, 1 s + words/3) in en.
// A bare score number ("+150 ×2") is feedback, not a line to read: 1.1 s.
function readT(t){t=String(t??"");if(/^[\s+\-\d×x.,%]*$/.test(t))return 1.1;const h=(t.match(/[\u4e00-\u9fff]/g)||[]).length,w=(t.match(/[A-Za-z0-9']+/g)||[]).length;return Math.max(2.5,lang==="zh"&&h?1+h/6:1+w/3)}
// Coach-row notes: each shows for at least 6 s. A newer note (most answer a tap or an approach, so they show at once) that
// cuts one short puts the cut one back in line: it shows again 0.6 s after the new one is done (A5), unless its decision is made. A note that teaches an action stays until the action is done (A3).
// C1 (spec v2): a rule or hint needed for the next decision stays until the player has made it (or walked away from it).
const dCat=(x,y)=>Math.hypot(x-s.cat.x,y-s.cat.y),guardDone=()=>!s.guard||s.guard.taken||decoyOn()||dCat(s.guard.x,s.guard.y)>4;
const NOTE_UNTIL={intro_noise:()=>s.broken>0,hint_noise:()=>s.broken>0,guardSee:guardDone,guardLocked:guardDone,lureHint:()=>!decoyOn(),
 boxSee:()=>hidden(s.cat)||!s.boxes.some(b=>dCat(b.x+.5,b.y+.5)<2.5),hatchSee:()=>!input.hold,hint_creak:()=>!s.creaks.some(k=>dCat(k.x+.5,k.y+.5)<2.5),
 hint_vacuum:()=>!s.vacuum||dCat(s.vacuum.x,s.vacuum.y)>3,intro_vacuum:()=>!s.vacuum||dCat(s.vacuum.x,s.vacuum.y)>3,intro_evidence:()=>!nearEvidence(),
 c_door:()=>!s.gate||s.gate.open,turnSee:()=>!s.tellNow,intro_caught:()=>s.sightings>0||s.strikes>0};
const noteText=n=>tr(n.k,n.v||{}),noteRead=n=>readT(noteText(n));
function noteLive(n=s.note){if(!n)return false;if(s.time-n.t<Math.max(6,noteRead(n)))return true;const u=NOTE_UNTIL[n.k];if(!u||n.done)return false;if(u()){n.done=true;return false}return true}
function note(k,v){const n=s.note;/* a note cut short (unread, or its decision still open) comes back after the new one */if(n&&n.k!==k&&noteLive(n)&&(s.time-n.t<noteRead(n)||NOTE_UNTIL[n.k]&&!n.done)&&!(s.noteQ&&s.noteQ.k===n.k))s.noteQ={k:n.k,v:n.v};if(s.noteQ&&s.noteQ.k===k)s.noteQ=null;s.note={k,v,t:s.time}}
const noteBusy=()=>!!s.note&&s.time-s.note.t<Math.max(6,noteRead(s.note))||!!s.noteQ; // one-time tips wait for a note in its reading window or in line; a note past it that waits on its decision may be cut (it comes back)
function noteFlush(){const n=s.note,q=s.noteQ;if(!q||n&&noteLive(n))return;if(n&&!n.end)n.end=s.time;if(n&&s.time-n.end<.6)return;/* A5: 0.6 s gap */s.noteQ=null;const u=NOTE_UNTIL[q.k];if(u&&u())return;s.note={k:q.k,v:q.v,t:s.time}}
function action(){if(CFG.fishOnly)return;/* room 1 (table rev 4 row 1): no chain, the score is the fish alone */if(s.clean)s.combo=Math.min(CFG.comboMax,s.combo+1);s.clean=true}
function landingFor(it,dx,dy){const t=tileOf(it),ok=(x,y)=>x>=0&&y>=0&&x<W&&y<H&&ownerPass(x,y);
 const far={x:Math.floor(it.x+dx*.95),y:Math.floor(it.y+dy*.95)};if((far.x!==t.x||far.y!==t.y)&&ok(far.x,far.y))return {x:far.x+.5,y:far.y+.5};
 const n=[[1,0],[-1,0],[0,1],[0,-1]].filter(([a,b])=>ok(t.x+a,t.y+b)).sort((A,B)=>(B[0]*dx+B[1]*dy)-(A[0]*dx+A[1]*dy))[0];
 if(n)return {x:t.x+n[0]+.5,y:t.y+n[1]+.5};return ok(t.x,t.y)?{x:t.x+.5,y:t.y+.5}:{x:s.cat.x,y:s.cat.y}}
function knock(it){const dx=it.x-s.cat.x,dy=it.y-s.cat.y,d=Math.hypot(dx,dy)||1;it.state="fall";it.combo=s.combo;it.land=landingFor(it,dx/d,dy/d);
 it.z=it.shelf?.55:.25;it.vz=1.4;const g=CFG.gravity,tf=(it.vz+Math.sqrt(it.vz*it.vz+2*g*it.z))/g;it.vx=(it.land.x-it.x)/tf;it.vy=(it.land.y-it.y)/tf;it.spin=(dx+dy>=0?1:-1)*8;
 if(!CFG.fishOnly)action();/* rev 4 row 1: no combo from a room 1 knock */audio("pickup");s.events.push({type:"knock",t:s.time})}
// Decoy (a real choice, Q3): a crash the owner hears sends them to check it; while they are on the way there or looking
// around it, every fish the cat takes scores CFG.decoyMul (2x). A sighting search is not a decoy, and the vacuum's hum
// (no noise) is not either. The first time ever, a one-line hint says so.
const decoyOn=()=>!!s&&!CFG.fishOnly&&s.owner.lure===true&&(s.owner.mode==="investigate"||s.owner.mode==="look");
function shatter(it){it.state="broken";it.x=it.land.x;it.y=it.land.y;it.z=0;it.rot=0;const pts=CFG.fishOnly?0:CFG.knock*it.combo;s.score+=pts;s.broken++;/* table rev 4 row 1: a room 1 crash is scenery, no points */
 if(pts)addPop(it.x,it.y,"+"+pts+(it.combo>1?" ×"+it.combo:""));audio("vase");throwStars({x:it.x-.5,y:it.y-.5},"#d4a8dc");metric("cat_vase",{level:LEVEL});s.events.push({type:"break",t:s.time,points:pts});if(it.key)openGate();
 if(hum(it.x,it.y)){addPop(it.x,it.y-.6,tr("hummed"),"#5d7f9b");s.events.push({type:"hummed",t:s.time})}else noise(it.x,it.y,true)}
// The path to a noise: to its tile, or else to the nearest open tile beside it.
function reach(from,x,y){const to=tileOf({x,y});let path=bfs(from,to);
 if(!path.length){let best=null;for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){const p=bfs(from,{x:to.x+a,y:to.y+b});if(p.length&&(!best||p.length<best.length))best=p}path=best||[]}return path}
function noise(x,y,crash=false){s.noises.push({x,y,t:0});if(crash&&!CFG.fishOnly&&!actSave().lureHint){actSave().lureHint=1;saveGame();if(!tutOn())note("lureHint")}const o=s.owner,path=reach(tileOf(o),x,y),wasLure=decoyOn(),again=wasLure||!crash;if(crash&&!CFG.fishOnly&&s.note&&/^guard/.test(s.note.k))s.note=null;/* "lure first" is done */
 // Only a crash starts the decoy; a creak or bump during one keeps it (review 16).
 if(o.mode==="nap")wake();o.mode="investigate";o.wait=0;o.noise={x,y};o.lure=crash||wasLure;if(!again&&!CFG.fishOnly){addPop(o.x,o.y-.9,tr("lured"),"#2c7753","owner");audio("lured")}/* room 1: a crash is scenery, no lure lesson (review 19) */o.path=[{x:Math.floor(o.x)+.5,y:Math.floor(o.y)+.5},...path.slice(1)];audio("heard");s.events.push({type:"noise",t:s.time,x,y});dogHear(x,y)}
// The dog (Day 2 Bedroom; the daily room may pick it), a second pet that plays differently from the owner. It walks a short
// patrol loop the cat can't pass. It has no view cone and doesn't care about a cat sitting still, but a cat MOVING within
// its nose (CFG.dogNose tiles, all round, walls block it; a box hides the cat) makes it bark (once per CFG.dogCool s). A
// bark is not a decoy: it wakes a napping owner and sends them to where the cat was, and taking a fish then scores no x2.
// Any other noise (a crash, a creak, a bump) brings the dog running (CFG.dogRun, faster than the owner hurries); it sniffs
// there for CFG.dogSniff s with a wider nose (CFG.dogSniffNose), then trots back to its loop. So a crash pulls the dog off
// its beat too, but sneaking past the crash while it sniffs is riskier than sneaking past the owner.
function dogHear(x,y){const g=s.dog;if(!g)return;const p=reach(tileOf(g),x,y);if(!p.length&&Math.hypot(g.x-x,g.y-y)>1.2)return;g.mode="run";g.path=p.slice(1);g.t=0}
function bark(){const g=s.dog,c=s.cat,o=s.owner;g.barkT=s.time;s.barks++;s.noises.push({x:c.x,y:c.y,t:0});addPop(g.x,g.y-.8,tr("woof"),"#a66f52","dog");audio("bark");
 if(o.mode==="nap")wake();const path=reach(tileOf(o),c.x,c.y);if(path.length){o.mode="investigate";o.wait=0;o.noise={x:c.x,y:c.y};o.lure=false;o.path=[{x:Math.floor(o.x)+.5,y:Math.floor(o.y)+.5},...path.slice(1)]}
 s.events.push({type:"bark",t:s.time,x:c.x,y:c.y})}
function dogMove(g,tx,ty,left){const dx=tx-g.x,dy=ty-g.y,d=Math.hypot(dx,dy);if(d<1e-4)return {left,at:true};const m=Math.min(d,left);g.x+=dx/d*m;g.y+=dy/d*m;g.ang=Math.atan2(dy,dx);return {left:left-m,at:m>=d}}
function stepDog(dt){const g=s.dog;if(!g)return;
 if(g.mode==="patrol"){let left=CFG.dogSpeed*dt;for(let i=0;i<8&&left>0;i++){const n=g.pts[(g.leg+1)%g.pts.length],r=dogMove(g,n.x,n.y,left);left=r.left;if(r.at)g.leg=(g.leg+1)%g.pts.length}}
 else if(g.mode==="run"||g.mode==="back"){let left=(g.mode==="run"?CFG.dogRun:CFG.dogSpeed)*dt;while(left>0&&g.path.length){const r=dogMove(g,g.path[0].x,g.path[0].y,left);left=r.left;if(r.at)g.path.shift()}
  if(!g.path.length){if(g.mode==="run"){g.mode="sniff";g.t=CFG.dogSniff}else g.mode="patrol"}}
 else if(g.mode==="sniff"){g.t-=dt;g.ang+=dt*2.4;if(g.t<=0){let k=0;g.pts.forEach((p,i)=>{if(Math.hypot(p.x-g.x,p.y-g.y)<Math.hypot(g.pts[k].x-g.x,g.pts[k].y-g.y))k=i});
  g.leg=(k+g.pts.length-1)%g.pts.length;const p=bfs(tileOf(g),tileOf(g.pts[k]));g.path=p.slice(1);if(!p.length)g.path=[g.pts[k]];g.mode="back"}}
 const c=s.cat,dx=c.x-g.x,dy=c.y-g.y,d=Math.hypot(dx,dy),r=CFG.dogR+CFG.catR*.5;
 if(d<r){const k=d>1e-6?(r-d)/d:0,qx=c.x,qy=c.y;c.x+=dx*k;c.y+=dy*k;collide(c,CFG.catR);/* scorer C: a dog's bump never pushes the cat into the owner */offOwner(qx,qy)}
 if(Math.hypot(c.vx,c.vy)>.2&&!hidden(c)&&Math.hypot(c.x-g.x,c.y-g.y)<dogNose()&&s.time-g.barkT>CFG.dogCool&&clearLine(g.x,g.y,c.x,c.y))bark()}
const dogNose=()=>s.dog?.mode==="sniff"?CFG.dogSniffNose:CFG.dogNose;
// The locked door (Day 2 Library): solid for the cat, the owner and the owner's view, until the vase on its frame (gate.key)
// breaks. Then it swings open for good: a shortcut to the flap, paid for with the crash the owner hears right there.
function openGate(){const g=s.gate;if(!g||g.open)return;g.open=true;s.grid[g.y][g.x]=".";addPop(g.x+.5,g.y-.2,tr("doorOpen"),"#2c7753");audio("creak");s.events.push({type:"door",t:s.time})}
function wake(){const o=s.owner;o.stop=(o.stop+1)%CHORES.length;addPop(o.x,o.y-.9,tr("wake"),"#816d9e","owner");audio("wake");s.events.push({type:"wake",t:s.time})}
// The smarter owner: a sighting that ends with suspicion at 40+ sends them to where the cat was last seen (no noise ring).
function search(x,y){const o=s.owner;if(tutOn()||o.mode==="investigate"||o.mode==="nap")return;const to=tileOf({x,y});let path=bfs(tileOf(o),to);
 if(!path.length)return;o.mode="investigate";o.wait=0;o.noise={x,y};o.lure=false;o.path=[{x:Math.floor(o.x)+.5,y:Math.floor(o.y)+.5},...path.slice(1)];s.events.push({type:"search",t:s.time,x,y})}
// The robot vacuum loops its classic patrol. The cat can't pass it; bumping it is heard (once per CFG.bumpCool s).
function stepVacuum(dt){const v=s.vacuum;if(!v)return;let left=CFG.vacSpeed*dt;
 while(left>0){const n=v.pts[(v.leg+1)%v.pts.length],dx=n.x-v.x,dy=n.y-v.y,d=Math.hypot(dx,dy);if(d<1e-4){v.leg=(v.leg+1)%v.pts.length;continue}const m=Math.min(d,left);v.x+=dx/d*m;v.y+=dy/d*m;left-=m;if(m>=d)v.leg=(v.leg+1)%v.pts.length}
 const c=s.cat,dx=c.x-v.x,dy=c.y-v.y,d=Math.hypot(dx,dy),r=CFG.vacR+CFG.catR*.5;
 if(d<r){const k=d>1e-6?(r-d)/d:0,qx=c.x,qy=c.y;c.x+=dx*k;c.y+=dy*k;collide(c,CFG.catR);offOwner(qx,qy);if(s.time-s.bumpT>CFG.bumpCool){s.bumpT=s.time;addPop(c.x,c.y-.6,tr("bump"),"#923b60","cat");noise(c.x,c.y);s.events.push({type:"bump",t:s.time})}}}
// Lights out (Day 2 Kitchen): the lamp clicks on for CFG.lampOn s every CFG.lampEvery s (first at CFG.lampFirst s), with a
// soft tick 0.8 s before; while it is on the owner sees the full range and the room is lit (the public night tint is off).
function stepLamp(dt){if(s.d2!=="dark"||!s.started)return;s.lampClock+=dt;const t=s.lampClock-CFG.lampFirst,cyc=t>=0?Math.floor(t/CFG.lampEvery):-1,
  now=t>=0&&t-cyc*CFG.lampEvery<CFG.lampOn,next=CFG.lampFirst+(cyc+1)*CFG.lampEvery;
 s.lampSoon=!now&&t>-CFG.lampWarn-1&&next-s.lampClock<=CFG.lampWarn;if(s.lampSoon&&s.lampWarned!==cyc+1){s.lampWarned=cyc+1;audio("wait");s.events.push({type:"lampWarn",t:s.time})}
 if(now&&!s.lamp){addPop(s.owner.x,s.owner.y-1,tr("lampOn"),"#a66f52","owner");audio("light");s.events.push({type:"lamp",t:s.time})}s.lamp=now;s.night=!now}
const hum=(x,y)=>!!s.vacuum&&Math.hypot(x-s.vacuum.x,y-s.vacuum.y)<CFG.hum;
// Creaky floorboards: stepping onto one is heard, every time (CFG.creakCool s apart per board).
function stepCreaks(){if(!s.creaks.length||CFG.quietCreaks)return;const t=tileOf(s.cat),b=s.creaks.find(k=>k.x===t.x&&k.y===t.y)||null;
 // The boards are named in place, once a run: near one (when no fresh note is up), or at once on the first creak.
 if(!s.creakSaid&&!tutOn()&&!noteBusy()&&s.creaks.some(k=>Math.hypot(k.x+.5-s.cat.x,k.y+.5-s.cat.y)<1.6)){s.creakSaid=true;note("hint_creak")}
 if(b&&b!==s.onCreak&&s.time-b.t>CFG.creakCool){b.t=s.time;if(!s.creakSaid){s.creakSaid=true;note("hint_creak")}addPop(b.x+.5,b.y,tr("creak"),"#a66f52");audio("creak");noise(b.x+.5,b.y+.5);s.events.push({type:"creak",t:s.time})}s.onCreak=b}
function stepItems(dt){const g=CFG.gravity;for(const it of s.items){if(it.state!=="fall")continue;it.vz-=g*dt;it.x+=it.vx*dt;it.y+=it.vy*dt;it.z+=it.vz*dt;it.rot+=it.spin*dt;
 if(it.z<=0){it.z=0;if(it.bounces<1&&Math.abs(it.vz)>1.2){it.bounces++;it.vz=-it.vz*.35;it.vx=(it.land.x-it.x)*2;it.vy=(it.land.y-it.y)*2;it.spin*=.5}else shatter(it)}}}
function stepOwner(dt,o=s.owner,ghost=false){const say=k=>{if(!ghost)audio(k)};
 // Seen moving, the owner stops and stares (the cone follows the cat); acting innocent or slipping out of sight ends it.
 // Seen sitting, they stop and stare for CFG.doubt seconds per sighting (the doubt), then shrug and go back to the chore.
 // B3: a stare that ends still leaves the 1.2 s turn tell: at a stop the owner stays at least that long, on a walk they stand that long.
 if(!ghost){const w0=o.watch;o.watch=s.seen&&(!innocent()||s.doubt<CFG.doubt);if(w0&&!o.watch){if(o.mode==="dwell"||o.mode==="look")o.t=Math.max(o.t,WARN);else if(o.mode==="walk"||o.mode==="investigate")o.wait=WARN}}if(o.watch&&!ghost){if(innocent())s.doubt+=dt;const turn=angDiff(Math.atan2(s.cat.y-o.y,s.cat.x-o.x),o.ang),max=CFG.track*dt;o.ang+=Math.max(-max,Math.min(max,turn));return}
 o.phase+=dt;
 if(o.mode==="hold"){const turn=angDiff(o.base,o.ang),max=CFG.turn*dt;o.ang+=Math.max(-max,Math.min(max,turn));return}
 // Napping: no sight; wakes when the nap is over, at a crash (noise), or when the cat brushes past moving.
 if(o.mode==="nap"){o.t-=dt;const near=!ghost&&Math.hypot(s.cat.x-o.x,s.cat.y-o.y)<CFG.wakeNear&&!innocent();
  if(o.t<=0||near){if(near)wake();else o.stop=(o.stop+1)%CHORES.length;o.mode=near?"look":"walk";o.t=CFG.look;o.base=near?Math.atan2(s.cat.y-o.y,s.cat.x-o.x):o.ang;o.ang=near?o.base:o.ang;o.phase=0;
   if(!near){o.path=bfs(tileOf(o),CHORES[o.stop]);if(o.path.length)o.path[0]={x:Math.floor(o.x)+.5,y:Math.floor(o.y)+.5}}say("owner")}return}
 if(o.mode==="walk"||o.mode==="investigate"){
  if(o.wait>0){o.wait-=dt;return}
  let left=(o.mode==="investigate"?CFG.hurry:CFG.ownerSpeed)*dt,blocked=false;while(left>0&&o.path.length){const n=o.path[0],dx=n.x-o.x,dy=n.y-o.y,d=Math.hypot(dx,dy);
   if(d<1e-4){o.path.shift();continue}const want=Math.atan2(dy,dx),turn=angDiff(want,o.ang),max=7*PACE*dt;o.ang+=Math.max(-max,Math.min(max,turn));
   const m=Math.min(d,left),nx=o.x+dx/d*m,ny=o.y+dy/d*m,c=s.cat;
   // Bug 2 (jxianhua IMG_4459): the owner never walks into the cat's body (the cat was drawn over them, the head peeking out).
   // They stop; after 1 s they try once to step round the cat's tile; still blocked at 2.5 s (a one-tile lane), a walk goes on
   // to the next chore it can reach round the cat (else it keeps waiting) and a check ends where they stand, so a cat in the lane never freezes the owner, nor the owner the cat.
   if(!ghost&&sepG({x:nx,y:ny},c)<1&&sepG({x:nx,y:ny},c)<sepG(o,c)){/* the ghost lookahead runs with no cat, as before */blocked=true;o.block=(o.block||0)+dt;const end=o.path[o.path.length-1],ct=tileOf(c);
    if(o.block>1&&!o.rep){o.rep=1;const p2=bfs(tileOf(o),tileOf(end),ct);if(p2.length>1)o.path=p2.slice(1)}
    else if(o.block>2.5){o.block=0;o.rep=0;if(o.mode==="walk"){for(let i=1;i<CHORES.length;i++){const k=(o.stop+i)%CHORES.length,p3=bfs(tileOf(o),CHORES[k],ct);if(p3.length>1){o.stop=k;o.path=p3.slice(1);break}}}else o.path=[]}break}
   o.x=nx;o.y=ny;left-=m;if(m>=d)o.path.shift()}
  if(!blocked){o.block=0;o.rep=0}
  if(!o.path.length){if(o.mode==="walk"){const st=CHORES[o.stop];o.mode=st.nap?"nap":"dwell";o.t=paceT(st.dwell);o.base=st.face*DEG;o.phase=0}
   else{o.mode="look";o.t=tutOn()?CFG.tutLook:CFG.look;o.base=o.ang;o.phase=0}}
 }else if(o.mode==="dwell"||o.mode==="look"){
  const amp=(o.mode==="look"?CFG.lookSweep:CFG.sweep)*DEG,back=s.d2==="glance"&&o.mode==="dwell"&&o.phase%CFG.glanceEvery>CFG.glanceEvery-CFG.glanceFor,want=back?o.base+Math.PI:o.base+amp*Math.sin(o.phase*2*Math.PI/(o.mode==="look"?CFG.look:CFG.sweepPeriod)),turn=angDiff(want,o.ang),max=CFG.turn*dt;
  o.ang+=Math.max(-max,Math.min(max,turn));o.t-=dt;
  if(o.t<=0){if(o.mode==="dwell")o.stop=(o.stop+1)%CHORES.length;else{o.noise=null;o.lure=false}o.mode="walk";o.path=bfs(tileOf(o),CHORES[o.stop]);if(o.path.length)o.path[0]={x:Math.floor(o.x)+.5,y:Math.floor(o.y)+.5};say("owner")}
 }}
function landmark(p){let best=null,bd=1.6;const consider=(x,y,key)=>{const d=Math.hypot(x-p.x,y-p.y);if(d<bd){bd=d;best=key}};
 for(const it of s.items)consider(it.x,it.y,it.state==="broken"?"brokenVase":"vase");for(const f of s.fish)if(!f.taken)consider(f.x,f.y,"fishN");
 for(const b of s.boxes)consider(b.x+.5,b.y+.5,"box");consider(s.door.x+.5,s.door.y+.5,"door");if(s.gate&&!s.gate.open)consider(s.gate.x+.5,s.gate.y+.5,"door2");
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){if(s.grid[y][x]==="S")consider(x+.5,y+.5,"sofa");if(s.grid[y][x]==="#")consider(x+.5,y+.5,"counter")}return best}
function nearEvidence(){return s.items.some(it=>(it.state==="broken"||it.state==="fall")&&Math.hypot(it.x-s.cat.x,it.y-s.cat.y)<CFG.evidence)}
// Every sighting is a new doubt, and the owner grows warier: each sighting raises the sitting rise by CFG.wary (up to CFG.waryMax x).
function spotted(){s.sightings++;s.doubt=0;s.searched=false;s.evidenceSaid=false;s.combo=CFG.comboKeep?Math.max(1,Math.floor(s.combo*CFG.comboKeep)):1;s.clean=false;s.bang=s.time;s.pending=0;s.sitT=0;s.jumped=false;s.spot={t:s.time,place:landmark(s.cat),moving:!innocent()};s.moveLost=false;audio("spotted");s.events.push({type:"spotted",t:s.time})}
function update(dt){if(!s)return;const held0=input.hold;/* R11-3: a hold released this frame still counts, so the turn line never lands on the risky line's frame */if(s.todo)s.todo.ck+=dt;if(s.done)return;if(s.started)s.played+=dt;if(s.tut)s.tut.ck=(s.tut.ck||0)+dt;
 for(const n of s.noises)n.t+=dt;s.noises=s.noises.filter(n=>n.t<1);if(s.pops.length){const p=s.pops[0];if(p.vis)p.t+=dt;else p.w=(p.w||0)+dt}s.pops=s.pops.filter(p=>p.t<p.life&&(p.w||0)<(p.life<2?1.5:6));noteFlush();
 if(s.tut&&!s.started)s.tut.nudgeT+=dt;/* a refused tap before the first move still fades (ring pulse, coach line) */
 if(!s.started)return;
 stepPath(dt);
 // F3 (plan rev 3): the first route ever drawn with stripes gets one line on what they mean (saved, once); it waits for
 // a fresh note to run out, so no one-time note is overwritten.
 if(!tutOn()&&input.path&&!actSave().hatchSeen&&!noteBusy()&&riskOf(input.path).some(Boolean)){actSave().hatchSeen=1;saveGame();note("hatchSee")}
 if(tutStep(dt))return;
 if(!tutOn())s.time+=dt;
 const sit=innocent();
 if(sit){s.cat.vx=0;s.cat.vy=0}else{const [tx,ty]=wantVel(),k=Math.min(1,dt*12*PACE);/* B2: eases in more gently at the slower pace; a stop is still instant */s.cat.vx+=(tx-s.cat.vx)*k;s.cat.vy+=(ty-s.cat.vy)*k}
 const px=s.cat.x,py=s.cat.y;s.cat.x+=s.cat.vx*dt;s.cat.y+=s.cat.vy*dt;const hits=collide(s.cat,CFG.catR);
 // Bug 2: the cat cannot walk into the owner's body either; it stops at the sepG edge and cannot pass through them (a walk is planned round the owner's tile when that is no riskier; one held up by their body stops, as against a wall).
 offOwner(px,py);
 const moved=Math.hypot(s.cat.x-px,s.cat.y-py);if(walking()){input.stuck=moved<CFG.speed*dt*.15?input.stuck+dt:0;if(input.stuck>.3)stopWalk()}s.walked+=moved;s.stepT+=dt;if(moved>.01&&s.stepT>.3){s.stepT=0;audio("step")}
 // Mischief: bump a shelf item (its counter or sofa tile) or walk into a floor item; touch a fish.
 // On a tap walk only the tapped vase can fall (supervisor 15: a route retargeted mid-step cut a counter corner and
 // knocked its vase, a lure the player never chose). Drag, keys and pushes with no route knock as before,
  // except in room 1 (table rev 4 row 1: only a tapped pot falls there; walking never knocks one).
 for(const it of s.items){if(it.state!=="shelf"||!tutLets(it,"knock"))continue;const t=tileOf(it);if((input.path||CFG.fishOnly)&&!(input.path&&input.tapAt&&input.tapAt.x===t.x&&input.tapAt.y===t.y))continue;
  if(it.shelf?hits.some(h=>h.x===t.x&&h.y===t.y):Math.hypot(it.x-s.cat.x,it.y-s.cat.y)<CFG.catR+.3)knock(it)}
 for(const f of s.fish){if(f.taken||Math.hypot(f.x-s.cat.x,f.y-s.cat.y)>=CFG.catR+.3||!tutLets(f,TUT[s.tut?.i]?.k==="lure"?"lure":"fish"))continue;f.taken=true;const dec=decoyOn(),pts=CFG.fish*s.combo*(dec?CFG.decoyMul:1);s.score+=pts;s.got++;action();
  if(dec){s.decoys++;addPop(f.x,f.y,tr("decoy"),"#2c7753");audio("bonus");s.events.push({type:"decoy",t:s.time})}addPop(f.x,f.y,"+"+pts+" · "+tr("fishCount",{n:Math.min(s.got,CFG.need),need:CFG.need}));audio("fish");throwStars({x:f.x-.5,y:f.y-.5},"#ffd89e");metric("cat_fish",{level:LEVEL,score:s.score});s.events.push({type:"fish",t:s.time,points:pts});
  if(s.queue.length&&s.fish.filter(q=>!q.taken).length<CFG.out){const n=s.queue.splice(farthest(s.queue,s.cat),1)[0];s.fish.push(n);throwStars({x:n.x-.5,y:n.y-.5},"#ffd89e");s.events.push({type:"fishOut",t:s.time})}}
 {const g=s.guard;if(g&&!g.taken&&!tutOn()&&Math.hypot(g.x-s.cat.x,g.y-s.cat.y)<CFG.catR+.3){if(decoyOn()){g.taken=true;if(s.note&&/^guard/.test(s.note.k))s.note=null;const pts=CFG.fish*CFG.guardMul*CFG.decoyMul*s.combo;s.score+=pts;s.got++;s.decoys++;action();
   addPop(g.x,g.y,tr("guardGot"),"#2c7753");addPop(g.x,g.y,"+"+pts);audio("fish");audio("bonus");throwStars({x:g.x-.5,y:g.y-.5},"#ffd89e");metric("cat_fish",{level:LEVEL,score:s.score});s.events.push({type:"guard",t:s.time,points:pts})}
  else if(s.time-s.guardSaid>4){s.guardSaid=s.time;s.guardSeen=true;note("guardLocked");s.arrowT=s.time;s.events.push({type:"guardLocked",t:s.time})}}}
 stepItems(dt);stepVacuum(dt);if(s.vacuum&&!s.vacSaid&&Math.hypot(s.cat.x-s.vacuum.x,s.cat.y-s.vacuum.y)<2.2){s.vacSaid=true;note("hint_vacuum")}if(!tutOn()&&!s.boxSaid&&!input.hold&&s.time-s.flapT>4&&s.played-s.tutEndT>3&&!(s.got>=CFG.need&&!shortBy())&&!noteBusy()&&!actSave().boxSeen&&s.boxes.some(b=>Math.hypot(b.x+.5-s.cat.x,b.y+.5-s.cat.y)<1.6)){s.boxSaid=true;actSave().boxSeen=1;saveGame();note("boxSee")}if(s.guard&&!s.guard.taken&&!s.guardSeen&&!tutOn()&&!decoyOn()&&!input.hold&&s.time-s.flapT>4&&Math.hypot(s.cat.x-s.guard.x,s.cat.y-s.guard.y)<3.2){s.guardSeen=true;note("guardSee");s.arrowT=s.time}stepDog(dt);stepCreaks();stepLamp(dt);stepOwner(dt);if(!actSave().turnSeen&&!tutOn()&&!input.hold&&!held0&&s.started&&s.played>6&&!hidden(s.cat)&&s.played-s.tutEndT>1.5&&!noteBusy()&&s.time-s.flapT>4&&turnSoon()!==null){actSave().turnSeen=1;saveGame();note("turnSee");s.events.push({type:"turnSee",t:s.played})}if(!s.readySaid&&s.got>=CFG.need&&!shortBy()){s.readySaid=true;audio("ready");if(s.tut&&!actSave().flapSeen){actSave().flapSeen=1;saveGame();s.flapWant=true}}if(s.flapWant&&!noteBusy()){s.flapWant=false;s.flapT=s.time}
 // Suspicion: only while seen. A sighting (seen again after 0.5 s out of view) resets the combo and gives 0.4 s to act
 // innocent; still not innocent then, even if already out of the cone, costs a one-time +30. Seen and innocent rises
 // slowly; seen and moving (after that 0.4 s) rises fast; unseen drains.
 // Wind-up (Q2): the cone must stay on the cat for CFG.windup (0.25 s) before it is a sighting, so a cone that flicks over
 // the cat for a frame or two cannot catch it unseen-by-the-player; the cone deepens and a "?" shows over the cat meanwhile.
 // Walking into the owner now stops at the sepG edge (outside CFG.near); walks go round the owner's tile, so no one passes through them.
 // Director change 2 (the honest tell): the wind-up is the tell, 0.6 s with "!" over the owner, and it applies to every
 // sighting, walking into the owner too; a freeze at any frame of it is safe. Nothing is seen during the tutorial except
 // the taught sighting (tutBlind).
 // Checker F (PA 01:36Z): every penalty (suspicion rise, star loss, strike) comes >= WARN (1.2 s) after its "!" first shows.
 const raw=!tutBlind()&&sees();if(raw&&!s.eye&&!s.seen)s.warnAt=s.time;s.eye=raw?s.eye+dt:0;const warned=s.time-(s.warnAt??-1e9)>=PEN_WARN-1e-9;
 const seen=raw&&s.eye>=CFG.windup-1e-9;if(seen&&!s.seen&&s.unseenT>CFG.rearm)spotted();
 if(!seen&&s.seen&&s.susp>=CFG.search&&s.lastSeen&&!s.searched){s.searched=true;search(s.lastSeen.x,s.lastSeen.y)}if(seen)s.lastSeen={x:s.cat.x,y:s.cat.y};s.unseenT=seen?0:s.unseenT+dt;s.seen=seen;
 // A sighting clears only after the cat has sat still for CFG.sitHold (0.3 s): a quick lift-and-go "flick" does not count
 // (Q1 supervisor round 2). Moving once the grace is over, before that, is a strike; sitting past the grace is fine.
 if(s.pending!==null){s.pending+=dt;s.sitT=sit?s.sitT+dt:0;if(CFG.noFail&&!sit&&!s.moveLost&&warned&&s.sitT<CFG.sitHold-1e-9){s.moveLost=true;lose3("move")}if(s.sitT>=CFG.sitHold-1e-9){s.pending=null;audio("closecall")}else if(!sit&&s.pending>=CFG.grace-1e-9){s.pending=null;s.jumped=true;s.strikes++;if(!CFG.noFail)addPop(s.cat.x,s.cat.y-.6,tr("inTheAct"),"#ae3e60","cat");audio("huh");s.events.push({type:"inTheAct",t:s.time});
   // Caught in the act ends the run. The grace is 0.6 s (was 0.4): at 0.4 a freeze-on-sight player reacting in 0.38-0.45 s
   // (human reaction plus display and touch lag) was struck out almost every run. One strike (was two): with two,
   // lift-and-go and sit-on-the-flap lines escaped after one strike (Q1 supervisor round 2), and freeze-on-sight bots take
   // no strike at reaction 0.45-0.55 s, so one costs careful play nothing. (Q2: the two-strike warning, the "barely" title
   // and the trust-again flap message could never show, so they and their code are gone.)
   if(CFG.noFail)closeCall();else{s.susp=100;finish("caught");return}}}
 // Sitting innocently next to a broken (or falling) item is not very convincing: suspicion rises CFG.evidenceMul times faster.
 // Sitting seen: suspicion rises during the doubt (CFG.evidenceMul times faster next to a broken item), then the owner
 // believes the cat until the next sighting. The evidence line shows only while that faster rise applies.
 if(seen){if(sit){const ev=nearEvidence(),wary=Math.min(CFG.waryMax,1+CFG.wary*Math.max(0,s.sightings-1));
  const doubting=s.doubt<CFG.doubt,s0=s.susp;if(doubting&&warned)s.susp+=CFG.riseSit*wary*(ev?CFG.evidenceMul:1)*dt;if(CFG.noFail&&s.susp>95)s.susp=Math.max(95,s0);if(ev&&CFG.evidenceMul>1&&doubting&&!s.evidenceSaid){s.evidenceSaid=true;addPop(s.cat.x,s.cat.y-.6,tr("evidence"),"#ae3e60","cat");s.events.push({type:"evidence",t:s.time})}if(!s.wasInnocent)audio("meow")}else if(s.pending===null&&warned)s.susp+=CFG.riseMove*dt}
 else s.susp=Math.max(0,s.susp-CFG.drain*dt);
 s.wasInnocent=sit;if(seen&&s.spot)s.spot.moving=!sit;
 if(s.susp>=100){if(CFG.noFail)closeCall("susp");else{s.susp=100;finish("caught");return}}
 const ct=tileOf(s.cat);if(ct.x===s.door.x&&ct.y===s.door.y){// Calm: low suspicion, out of sight, and no sighting still in its grace (a cat spotted moving cannot dash through the
   // flap before the owner reacts; sitting still clears it). After a strike, the owner must believe the cat once more
   // (seen sitting through a doubt) before the flap opens: a caught-in-the-act cat cannot just wait out the suspicion.
   const calm=s.susp<CFG.flapCalm&&!seen&&s.pending===null,short=tutOn()?0:shortBy();if(s.got>=CFG.need&&!short&&calm){finish("escape");return}if(!s.lockedSaid){s.lockedSaid=true;note(s.got<CFG.need?"flapLocked":short?"flapScore":s.susp>=CFG.flapCalm?"flapWatched":"flapSeen",{n:short,need:CFG.need})}}else s.lockedSaid=false;
 if(s.susp>.5&&!s.suspSaid){s.suspSaid=true;note(CFG.noFail?"suspNote1":"suspNote3")}
 s.peak=Math.max(s.peak,s.susp);if(!CFG.noFail&&s.peak>=CFG.star3Susp&&!s.star3Lost)lose3("susp");if(s.time>=CFG.time&&!CFG.noFail&&!CFG.noClock){s.time=CFG.time;finish("time")}
}
const clock=t=>{const n=Math.max(0,Math.floor(t));return Math.floor(n/60)+":"+String(n%60).padStart(2,"0")};
// Three challenge badges per room (replay pull, Q3): never seen; at least one decoy fish; everything taken and broken.

// Q3 re-score (replay): every card, caught or out of time too, ends with the next cat and how many badges it still needs
// (or the cat just unlocked); earned badges read "✓ name" in green, the rest "○ name" in grey (act-badge got / todo).
function catLine(r){if(r.newCat!=null)return tr("catNew",{name:tr("cat"+r.newCat),trait:tr("trait"+r.newCat)});const k=catsOpen();if(k>=CAT_AT.length)return tr("catsAll");
 const n=CAT_AT[k]-badgeTotal();return tr(n===1?"catNext1":"catNext",{name:tr("cat"+k),n,trait:tr("trait"+k)})}
// The daily room on every card: open (with a button to it), locked (what opens it), or, on the daily itself, tomorrow's.
const DAILY_AT=()=>STAGES.length-1,dailyLine=()=>STAGES[STAGE].daily?tr("dailyAgain"):unlocked()>=DAILY_AT()?tr("dailyOpen"):unlocked()>=4?tr("dailyLocked"):""; // a new player (rooms 1-4) is not told about room 8 yet
function badgeLine(r){const cat=[catLine(r),dailyLine()].filter(Boolean).join("\n");if(r.kind!=="escape")return cat;const all=r.allBadges||[],got=BADGES.map(b=>(all.includes(b)?"✓ ":"○ ")+tr("badge_"+b)+(r.newBadges?.includes(b)?" ("+tr("badgeNew")+")":"")).join("   ");
 const next=BADGES.find(b=>!all.includes(b));if(CFG.fishOnly)return tr("badgeOne",{b:tr("badge_unseen")})+(all.includes("unseen")?" ✓":" ○")/* room 1: the first badge says it is one */+(all.includes("unseen")?"":"\n"+tr("next_unseen"))+"\n"+cat;/* room 1 names no crash badge (review 19) */return got+"\n"+(next?tr("next_"+next):tr("badgesAll"))+"\n"+cat}
function starsFor(score){return CFG.stars.filter(v=>score>=v).length}
function recapText(r){if(!r)return "";
 if(r.kind==="caught"){const st=STAGES[STAGE],place=r.place?tr("nextTo",{n:tr(r.place)}):tr("open");return tr("recapCaught",{place,t:clock(r.t),state:tr(r.moving?"moving":"sitting")})}
 if(r.kind==="escape")return tr(r.bonus?"recapEscape":CFG.noFail||CFG.noClock?"recapEscape1":"recapEscape0",{t:clock(r.t),base:r.base,bonus:r.bonus||0});return tr("recapTime",{t:clock(r.t),broken:r.broken,fish:r.fish})}
// Escape: score x the flap's 1.5; a full sweep (every fish taken and every item broken) first adds CFG.timeBonus per whole
// second left. Caught, or out of time (the owner is back): no stars.
const swept=()=>s.fish.every(f=>f.taken)&&!s.queue.length&&(!s.guard||s.guard.taken)&&s.items.every(i=>i.state==="broken");
// The flap opens only for a run that clears the room: leaving now must earn at least one star (room 1, sneak only: fish alone). Mindless rushes (3 fish and
// out) never reach it (Q1 supervisor), so every escape is a clear. shortBy() is how many base points are still missing.
const clearBase=()=>Math.ceil(CFG.stars[0]/CFG.flap),timeBonusNow=()=>!CFG.fishOnly&&!CFG.noClock&&swept()?CFG.timeBonus*Math.max(0,Math.floor(CFG.time-s.time)):0,
 shortBy=()=>CFG.fishOnly?0:!(CFG.noFail||CFG.noClock)||s.items.some(it=>it.state==="shelf"||it.state==="fall")?Math.max(0,clearBase()-s.score-timeBonusNow()):0; // failsafe (rooms 1-4 have no clock): nothing left to knock over, no points gate
function finish(kind){if(tutOn()){s.tut.done=true;actSave().tut=1;saveGame();s.events.push({type:"tutorialDone",t:s.time})}s.done=true;input.drag=null;input.keys.clear();const base=s.score,bonus=kind==="escape"?timeBonusNow():0,
 final=kind==="escape"?Math.round((base+bonus)*CFG.flap):base,stars=kind==="escape"?(STAGE===0&&CFG.noFail?(s.star3Lost?2:3):Math.max(CFG.noFail||CFG.noClock?1:0,Math.min(starsFor(final),(CFG.noFail||s.peak<CFG.star3Susp)&&!s.star3Lost?3:2))):0;
 const spot=s.spot||{t:s.time,place:landmark(s.cat),moving:false};
 s.result={kind,base,score:final,stars,star3Lost:!!s.star3Lost,star3Why:s.star3Why||"",peak:Math.round(s.peak),sightings:s.sightings,strikes:s.strikes,evidence:nearEvidence(),bonus,recap:kind==="caught"?{kind,t:spot.t,place:spot.place,moving:spot.moving}:{kind,t:kind==="escape"?s.played:s.time,base,bonus,broken:s.broken,fish:s.got}};
 const a=actSave(),id=stageId(STAGE),prev=a.best[id];if(kind==="escape")a.unlocked=Math.max(unlocked(),Math.min(STAGES.length-1,STAGE+1));s.result.best=Math.max(final,Number(prev?.score)||0);
  const had=Array.isArray(prev?.badges)?prev.badges.filter(b=>BADGES.includes(b)):[],won=kind==="escape"?BADGES.filter(b=>CFG.fishOnly&&b!=="unseen"?false:b==="unseen"?!s.sightings:b==="decoy"?s.decoys>0:swept()):[];
  const catsBefore=catsOpen();s.result.badges=won;s.result.newBadges=won.filter(b=>!had.includes(b));s.result.allBadges=BADGES.filter(b=>had.includes(b)||won.includes(b));
 if(!prev||final>(Number(prev.score)||0)||stars>(Number(prev.stars)||0))a.best[id]={score:Math.max(final,Number(prev?.score)||0),stars:Math.max(stars,Number(prev?.stars)||0),badges:s.result.allBadges};
  else if(s.result.newBadges.length)a.best[id]={...prev,badges:s.result.allBadges};saveGame();s.result.newCat=catsOpen()>catsBefore?catsOpen()-1:null;
 const duration=Math.round(s.time);
 if(kind==="caught"){audio("caught");metric("cat_caught",{level:LEVEL,score:final})}else if(kind==="escape"){audio("escape");if(s.result.newBadges.length)setTimeout(()=>audio("badge"),700);metric("cat_level_won",{level:LEVEL,score:final})}else audio("win");
 metric(kind==="escape"?"game_complete":"game_over",{level:LEVEL,score:final,stars,bonus,steps:Math.round(s.walked),duration});
 showResult()}
// ---- drawing -------------------------------------------------------------------------------------------------------------
function cone(){const o=s.owner,n=28,half=CFG.cone/2*DEG,k=tutOn()&&s.tut.wait?.5+.5*Math.sin(s.tut.flash*14):windupK();ctx.fillStyle=k>0?"rgba(213,108,170,"+(.4+.3*k).toFixed(3)+")":"#d56caa67";ctx.beginPath();ctx.moveTo(o.x*T,o.y*T);
 const span=s.d2==="basket"?half:2*half;for(let i=0;i<=n;i++){const a=o.ang-half+span*i/n,d=rayLen(a);ctx.lineTo((o.x+Math.cos(a)*d)*T,(o.y+Math.sin(a)*d)*T)}ctx.closePath();ctx.fill();ctx.save();ctx.strokeStyle="#8d2f63";ctx.lineWidth=Math.max(3,2.4*dotK);ctx.stroke();ctx.restore()}
// Item 5: before every turn (leaving a stop, a corner, arriving at a stop, a glance back) the owner shows a turn arrow and a dashed
// ghost cone where they will face, for at least CFG.windup s.
// Item 5 (pw9 zh5): the tell is a look ahead, not a guess. A copy of the owner runs the owner's own rules (stepOwner, ghost:
// no sound, no cat) for windup + 0.7 s; if their heading (the facing at a stop, without the drawn sweep; the travel direction
// on the move) will swing more than 35 degrees, the turn is coming and the new facing is returned. Reactions to the cat
// (the stare) and to a crash have their own cues (the windup "!" and the crash itself), so they are not predicted here.
function turnSoon(){if(!s)return null;const o=s.owner;if(!s.started||s.done||tutOn()||o.mode==="nap"||o.mode==="hold"||o.watch)return null;
 const head=g=>g.mode==="dwell"||g.mode==="look"?(s.d2==="glance"&&g.mode==="dwell"&&g.phase%CFG.glanceEvery>CFG.glanceEvery-CFG.glanceFor?g.base+Math.PI:g.base):g.ang,h0=head(o),g={...o,path:o.path.map(p=>({...p}))};
 for(let t=0;t<Math.max(WARN,CFG.windup+.7);t+=STEP){stepOwner(STEP,g,true);if(g.mode==="nap")return null;const h=head(g);if(Math.abs(angDiff(h,h0))>35*DEG)return h}return null}
function turnTell(){lampTell();const a=turnSoon();s.tellNow=a!==null;if(a===null)return;const o=s.owner,half=CFG.cone/2*DEG,R0=Math.min(sightRange(),3.2);ctx.save();ctx.setLineDash?.([8,7]);ctx.strokeStyle="#8d2f63";ctx.lineWidth=Math.max(3,2.4*dotK);ctx.beginPath();ctx.moveTo(o.x*T,o.y*T);ctx.arc(o.x*T,o.y*T,R0*T,a-half,a+half);ctx.closePath();ctx.stroke();ctx.restore()}
// B3: the Day 2 Kitchen lamp shows where the owner will see, a dashed full-range cone, for CFG.lampWarn (>= 1.2 s) before it clicks on.
function lampTell(){if(!s.lampSoon||s.lamp||s.owner.mode==="nap")return;const o=s.owner,half=CFG.cone/2*DEG;ctx.save();ctx.setLineDash?.([4,6]);ctx.strokeStyle="#a66f52";ctx.lineWidth=Math.max(3,2.4*dotK);ctx.beginPath();ctx.moveTo(o.x*T,o.y*T);ctx.arc(o.x*T,o.y*T,CFG.range*T,o.ang-half,o.ang+half);ctx.closePath();ctx.stroke();ctx.restore()}
// Bar B (PLAN.md): while playing, at most 2 instruction texts show at once, the coach row's lines counted first. Board
// texts are queued with a priority (1 = most urgent) and only the top ones that fit are drawn, at the end of the frame.
let TQ=null;
// A text whose words are already in the coach row is not drawn again (review 18: the star-3 cause line twice).
function teach(p,fn,drop,txt){if(TQ)TQ.push([p,fn,drop,txt]);else fn()}
function teachFlush(){let q=TQ||[];TQ=null;const ct=s.done?"":coachText(),L=ct?ct.split("\n").filter(x=>x.trim()):[],n=L.length,room=Math.max(0,2-n);
 q=q.filter(e=>!(e[3]&&L.some(l=>l.includes(e[3])))||(e[2]?.(),false));
 q.sort((a,b)=>a[0]-b[0]);q.forEach((e,i)=>i<room?e[1]():e[2]?.());s.texts=n+Math.min(room,q.length)}
function frame(time){TQ=[];if(s){s.placedL=[];s.ties=[]}/* review: labels placed this frame, so no label lands on another */
 // Background, floor tiles, sofas, wall band, border and door: classic drawFrame's own calls.
 const g=ctx.createLinearGradient(0,0,840,588);g.addColorStop(0,s.scene.wall);g.addColorStop(1,s.scene.floor[1]);ctx.fillStyle=g;ctx.fillRect(0,0,840,588);
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){const px=x*T,py=y*T;tileArt(px+T/2,py+T/2,x,y);if(s.grid[y][x]==="S")sofaDraw(px+T/2,py+T/2)}
 roomDecor(time);
 // Creaky boards: the public game's amber dashed tile and "~", verbatim.
 for(const b of s.creaks){const x=b.x*T+8,y=b.y*T+8;round(x,y,T-16,T-16,13,"#f7bf7160");ctx.save();ctx.strokeStyle="#ba8143";ctx.lineWidth=2;ctx.setLineDash([4,6]);ctx.strokeRect(x+4,y+4,T-24,T-24);ctx.restore();label("~",...off(x+T/2-8,y+T/2+6,0,0),"bold 31px Nunito, system-ui","#a66f52")}
 if(s.owner.mode!=="nap")cone();else{const o=s.owner;ctx.save();ctx.setLineDash?.([10,8]);ctx.strokeStyle="#7a1f45";ctx.lineWidth=Math.max(3,2.4*dotK);ctx.beginPath();ctx.arc(o.x*T,o.y*T,(CFG.wakeNear+.35)*T,0,Math.PI*2);ctx.stroke();ctx.restore()}turnTell();
 ctx.strokeStyle="#e3caba";ctx.lineWidth=4;ctx.strokeRect(3,3,834,582);
 // Classic's door, verbatim colours: pink and locked until 3 fish, then green and open.
 const open=s.got>=CFG.need&&!shortBy();
 if(open){round(s.door.x*T+10,s.door.y*T+14,64,66,20,"#8fba9c");round(s.door.x*T+16,s.door.y*T+20,52,54,15,"#e0f5db")}else{round(s.door.x*T+10,s.door.y*T+14,64,66,20,"#d997aa");round(s.door.x*T+16,s.door.y*T+20,52,54,15,"#ffcbda")}
 label("⌂",...off(s.door.x*T+42,s.door.y*T+42,0,16),"bold 42px system-ui",open?"#326a48":"#9a426c");
 if(open)teach(3,()=>{const f=`bold ${Math.round(Math.max(14,14*dotK))}px system-ui`,pl=placeLabel(tr("flap"),f,[[0,33],[0,-50],[-100,0],[100,0]].map(([a,b])=>off(s.door.x*T+42,s.door.y*T+42,a,b)));s.flapBox2=boardLabel(tr("flap"),...pl.at,f,"#2c7753");tieLabel(pl.r,"door",s.door.x*T+42,s.door.y*T+42)});
 // The chore route readout: every stop as a small dot, the next stop larger, and a dashed line from the owner along the path.
 const o=s.owner,rv=routeView();for(const p of rv.stops)shape((p.x+.5)*T,(p.y+.5)*T,rv.r.stop,"#c07fa899");
 if(rv.line.length>1){ctx.save();ctx.setLineDash([6,8]);ctx.strokeStyle="#c07fa877";ctx.lineWidth=rv.r.line;ctx.lineCap="round";ctx.beginPath();ctx.moveTo(rv.line[0].x*T,rv.line[0].y*T);for(const p of rv.line.slice(1))ctx.lineTo(p.x*T,p.y*T);ctx.stroke();ctx.restore()}
 if(rv.next)shape((rv.next.x+.5)*T,(rv.next.y+.5)*T,rv.r.next,"#c07fa8cc");
 // The tapped walk: a dotted path and a pulsing destination ring, gold where it is out of sight and pink where the owner's
 // cone covers it now or after their next turn (change 3).
 if(input.path&&input.path.length&&!s.done){const risk=riskOf(input.path),r=Math.max(5,4*dotK);input.path.forEach((p,i)=>{if(p.poke)return;if(risk[i]){const x=Math.floor(p.x)*T,y=Math.floor(p.y)*T;ctx.save();ctx.beginPath();ctx.rect(x+5,y+5,T-10,T-10);ctx.clip();ctx.strokeStyle="#7a1f45aa";ctx.lineWidth=3;ctx.beginPath();for(let q=-T;q<T;q+=14){ctx.moveTo(x+q,y+T);ctx.lineTo(x+q+T,y)}ctx.stroke();ctx.restore();ctx.save();ctx.strokeStyle="#7a1f45";ctx.lineWidth=Math.max(3,2.4*dotK);ctx.strokeRect(x+5,y+5,T-10,T-10);ctx.restore()}shape(p.x*T,p.y*T,r,risk[i]?"#7a1f45":"#eea23add")});
  if(input.hold){const pl=.5+.5*Math.sin(time*.01);ctx.save();ctx.strokeStyle="#7a1f45";ctx.globalAlpha=.5+.5*pl;ctx.lineWidth=Math.max(4,3*dotK);ctx.beginPath();ctx.arc(s.cat.x*T,s.cat.y*T,T*(.5+.08*pl),0,Math.PI*2);ctx.stroke();ctx.restore();boardLabel("？",...off(s.cat.x*T,s.cat.y*T,0,-62),`bold ${Math.round(Math.max(34,20*dotK))}px Fredoka,system-ui`,"#7a1f45")}
  const d=input.dest;if(d){const pl=1+.1*Math.sin(time*.012);ctx.save();ctx.strokeStyle=risk[risk.length-1]?"#e0567a":"#eea23a";ctx.lineWidth=Math.max(4,3*dotK);ctx.beginPath();ctx.arc(d.x*T,d.y*T,T*.36*pl,0,Math.PI*2);ctx.stroke();ctx.restore()}}
 if(input.was&&!s.done){const w=input.was,a=1-w.t/.8,r=T*.3;ctx.save();ctx.globalAlpha=Math.max(0,a);ctx.strokeStyle="#7d7a86";ctx.lineWidth=Math.max(4,3*dotK);ctx.beginPath();ctx.arc(w.x*T,w.y*T,r,0,Math.PI*2);ctx.moveTo(w.x*T-r*.6,w.y*T-r*.6);ctx.lineTo(w.x*T+r*.6,w.y*T+r*.6);ctx.moveTo(w.x*T+r*.6,w.y*T-r*.6);ctx.lineTo(w.x*T-r*.6,w.y*T+r*.6);ctx.stroke();ctx.restore()}
 for(const p of s.boxes)boxDraw(p.x*T+42,p.y*T+42);
 // The locked door, with a dotted line to the vase on its frame that opens it; open, it shows as a thin panel swung aside.
 if(s.gate){const g=s.gate,px=g.x*T,py=g.y*T;if(!g.open){doorDraw(px+T/2,py+T/2);const k=g.key;if(k.state==="shelf"){ctx.save();ctx.setLineDash([3,7]);ctx.strokeStyle="#ba8143aa";ctx.lineWidth=3;ctx.lineCap="round";ctx.beginPath();ctx.moveTo(k.x*T,k.y*T);ctx.lineTo(px+T/2,py+T/2);ctx.stroke();ctx.restore()}}
  else{const [ax,ay]=off(px+10,py+8,0,0);MIR?round(ax-8,ay-8,T-16,12,5,"#c99a78"):round(ax-4,ay-4,12,T-16,5,"#c99a78")}}
 // The public game's vacuum: its tile tint and vacuumDraw, here at the vacuum's moving position.
 if(s.vacuum){const v=s.vacuum;round((v.x-.5)*T+5,(v.y-.5)*T+6,T-10,T-12,12,"#eb869d44");vacuumDraw(v.x*T,v.y*T,time)}
 // The dog, with its nose as a dashed amber ring: moving inside it (walls block it) makes the dog bark.
 if(s.dog){const g=s.dog,R=dogNose()*T;ctx.save();ctx.setLineDash([5,7]);ctx.strokeStyle=g.mode==="sniff"?"#ba8143cc":"#ba814388";ctx.lineWidth=3;ctx.beginPath();ctx.arc(g.x*T,g.y*T,R,0,Math.PI*2);ctx.stroke();ctx.fillStyle="#f7bf7118";ctx.fill();ctx.restore();
  dogDraw(g.x*T,g.y*T,g.mode==="sniff"||reduceMotion?0:time,(MIR?Math.sin(g.ang):Math.cos(g.ang))<-.1)}
 for(const n of s.noises){ctx.save();ctx.globalAlpha=Math.max(0,1-n.t);ctx.strokeStyle="#af6bcb88";ctx.lineWidth=4;ctx.beginPath();ctx.arc(n.x*T,n.y*T,8+n.t*2.2*T,0,Math.PI*2);ctx.stroke();ctx.restore()}
 for(const it of s.items){const px=it.x*T,py=it.y*T;
  if(it.state==="broken")vaseDraw(px,py,true,time);
  else if(it.state==="shelf"){ctx.save();ctx.strokeStyle="#e09a3acc";ctx.lineWidth=Math.max(2.5,2*dotK);ctx.setLineDash([5,5]);ctx.beginPath();ctx.ellipse(px,py+(it.shelf?10:18),24,8,0,0,Math.PI*2);ctx.stroke();ctx.restore();vaseDraw(px,py-(it.shelf?8:0),false,time)}
  else{const [ax,ay]=off(px,py,0,-it.z*T);ctx.save();ctx.translate(ax,ay);ctx.rotate(it.rot);vaseDraw(0,0,false,time);ctx.restore()}}
 for(const f of s.fish)if(!f.taken)fishDraw(f.x*T,f.y*T-2,time);if(s.guard&&!s.guard.taken)fishDraw(s.guard.x*T,s.guard.y*T-2,time);
 // Bug 2: owner and cat are depth-sorted on screen when close (the lower one is in front), so a cat standing behind the owner
 // is not drawn over their head; the cat's tag goes below the cat while the owner stands just above it on screen.
 const hx=o.x*T,hy=o.y*T,scrY=p=>MIR?p.x:p.y,scrX=p=>MIR?p.y:p.x,near2=Math.abs(scrX(o)-scrX(s.cat))<1.1&&Math.abs(scrY(o)-scrY(s.cat))<1.6,ownerFront=near2&&scrY(o)>scrY(s.cat),
  tagBelow=near2&&scrY(o)<scrY(s.cat),drawOwner=()=>{if(MIR)humanDraw(Math.max(57,Math.min(804,hx+10)),hy,time);else humanDraw(hx,Math.max(57,Math.min(552,hy+10)),time)};if(!ownerFront)drawOwner();if(s.vacuum)vacuumTagDraw(s.vacuum.x*T,s.vacuum.y*T);if(s.dog)petTagDraw(s.dog.x*T,s.dog.y*T,tr("dogTag"),"#8a5a3c");
 if(s.guard&&!s.guard.taken){boardLabel("×"+CFG.guardMul*CFG.decoyMul,...off(s.guard.x*T,s.guard.y*T,10,-30),`bold ${Math.round(Math.max(15,14*dotK))}px Nunito, system-ui`,decoyOn()?"#2c7753":"#923b60");
  scr(...off(s.guard.x*T,s.guard.y*T,-16,-35),(sx,sy)=>{ellipse(sx,sy,10,6,"#fff");ctx.strokeStyle=decoyOn()?"#2c7753":"#923b60";ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(sx,sy,10,6,0,0,Math.PI*2);ctx.stroke();shape(sx,sy,3.2,decoyOn()?"#2c7753":"#923b60");if(decoyOn())stroke(sx-11,sy+7,sx+11,sy-7,"#2c7753",2.5)})}
 if(o.mode==="nap")boardLabel("Z z z",...off(hx,hy,0,-41+Math.sin(time*.004)*3),"bold 18px Nunito, system-ui","#816d9e");
 if(o.mode==="investigate"||o.mode==="look")boardLabel("?",...off(hx,hy,25,-33),"bold 26px Fredoka,system-ui","#9b66b8");
 const ca=s.cat,sit=innocent()||s.done,catX=ca.x*T,catY=ca.y*T,hop=!sit&&Math.hypot(ca.vx,ca.vy)>.3&&!reduceMotion?Math.abs(Math.sin(time*.018))*6:0,ct=sit?0:time;
 {const lo=actCat()===2?64:51,d=hidden(ca)?17-hop:9+(sit?0:Math.sin(time*.007)*2)-hop;
 if(MIR)catDraw(Math.max(lo,Math.min(804,catX+d)),catY,ct);else catDraw(catX,Math.max(lo,Math.min(552,catY+d)),ct);
 if(hidden(ca)){const t=tileOf(ca);scr((t.x+.5)*T,(t.y+.5)*T,(sx,sy)=>{round(sx-27,sy+3,54,27,5,"#e2b380");label("♡",sx,sy+25,"19px system-ui","#c18395")})}}
 if(ownerFront)drawOwner();
 if(!s.done&&s.seen&&!sit||(!s.done&&s.time-s.bang<.5))boardLabel("!",...off(catX,catY,0,-62),"bold 38px Fredoka,system-ui","#e76e7a");
 if(!s.done&&(windupK()>0||tutOn()&&s.tut.wait))boardLabel("!",...off(hx,hy,0,-64),"bold 40px Fredoka,system-ui","#e76e7a");
 // The turn tell is its own mark (a turn arrow over the dashed cone it is turning to); "!" stays the sighting warning only,
 // so "stop the moment they show !" never fires on a mere turn (rule H2).
 else if(!s.done&&s.tellNow)boardLabel("↻",...off(hx,hy,0,-64),"bold 36px Fredoka,system-ui","#8d2f63");
 // "Crash first" (change 9): an arrow from the cat to the nearest vase still standing, for 3 s.
 if(!s.done&&s.time-s.arrowT<6){let best=null,bd=1e9;for(const it of s.items)if(it.state==="shelf"){const d=Math.hypot(it.x-ca.x,it.y-ca.y);if(d<bd){bd=d;best=it}}
  if(best&&bd>.6){const ax=ca.x*T,ay=ca.y*T,bx=best.x*T,by=best.y*T,d=Math.hypot(bx-ax,by-ay),ux=(bx-ax)/d,uy=(by-ay)/d,ex=bx-ux*34,ey=by-uy*34;stroke(ax+ux*30,ay+uy*30,ex,ey,"#e09a3a",6);ctx.fillStyle="#e09a3a";ctx.beginPath();ctx.moveTo(ex+ux*14,ey+uy*14);ctx.lineTo(ex-uy*11,ey+ux*11);ctx.lineTo(ex+uy*11,ey-ux*11);ctx.closePath();ctx.fill()}}
 // Pot labels (item 11, pw9 en guess 4): every standing pot is named for the first 6 s, again while the fish are in but
 // the points are short. In the tutorial only the knock step's own pot (the only one a tap can knock there). Never on or
 // right next to the cat (labels stay off the cat).
 const potOk=it=>!tutOn()||TUT[s.tut.i].k==="knock"&&Math.floor(it.x)===TUT[s.tut.i].at[0]&&Math.floor(it.y)===TUT[s.tut.i].at[1];
 const flapLine=!s.done&&s.flapT>=0&&s.time>=s.flapT;/* C1: "Out this way!" stays until the cat is out */if(flapLine)teach(2,()=>{const f=`bold ${Math.round(Math.max(15,14*dotK))}px Nunito, system-ui`,dx0=(s.door.x+.5)*T,dy0=(s.door.y+.5)*T,pl=placeLabel(tr("flapHere"),f,[[0,-50],[0,52],[-110,0],[110,0],[0,-96]].map(([a,b])=>off(dx0,dy0,a,b)));s.flapBox=boardLabel(tr("flapHere"),...pl.at,f,"#2c7753");tieLabel(pl.r,"door",dx0,dy0)});
 if(!s.done&&!flapLine&&!CFG.fishOnly&&(tutOn()?TUT[s.tut.i].k==="knock":(s.played||0)<6||s.got>=CFG.need&&shortBy()>0)){s.potLabels=0;
  // One label at most (director 21:40Z rule (i): one teaching line at a time): the standing pot the cat's path passes
  // (within 1.5 tiles of a path cell), else the nearest standing pot.
  const cand=s.items.filter(it=>it.state==="shelf"&&potOk(it)&&Math.hypot(it.x-ca.x,it.y-ca.y)>1&&!(Math.abs(it.x-ca.x)*T<80&&Math.abs((it.y-ca.y)*T-44)<56)),P=input.path||[],dd=it=>Math.hypot(it.x-ca.x,it.y-ca.y),
   onPath=cand.filter(it=>P.some(q=>Math.hypot(q.x-it.x,q.y-it.y)<1.5)).sort((a,b)=>dd(a)-dd(b)),pick=onPath[0]||cand.sort((a,b)=>dd(a)-dd(b))[0];
  s.potPick=pick?{x:pick.x,y:pick.y}:null;s.potLabelAt=null;if(pick){s.potLabels=1;
   // Above the pot, unless a fish sits there: then the clearest of below, left, right (supervisor 13: off the x6 fish at 320).
   const px=pick.x*T,py=pick.y*T,F=[...s.fish.filter(f=>!f.taken),...(s.guard&&!s.guard.taken?[s.guard]:[])],font=`bold ${Math.round(Math.max(14,14*dotK))}px Nunito, system-ui`,
    // Keep-out circles (screen px): whole fish sprites and the cat 40, other pots 34, its own pot 30 (supervisor 13b).
    A=[...F.map(f=>[f,40]),[ca,40],...s.items.filter(it=>it.state==="shelf").map(it=>[it,it===pick?30:34])],
    bad=b=>Math.hypot(b.cx-b.sx,b.cy-b.sy)>40||sceneHit({x0:b.x0+6,y0:b.y0+6,x1:b.x1-6,y1:b.y1-6},[pick])>0||A.some(([f,r])=>{const [fx,fy]=MIR?[f.y*T,f.x*T]:[f.x*T,f.y*T];return Math.hypot(Math.max(b.x0-fx,0,fx-b.x1),Math.max(b.y0-fy,0,fy-b.y1))<r});
   // The first clear spot (above, below, left, right, then two tiles out); none clear: no label this frame.
   const at=[off(px,py,0,-44),off(px,py,0,48),off(px,py,-96,0),off(px,py,96,0),off(px,py,0,-92),off(px,py,0,96)].find(p=>!bad(labelBox(tr("potSee"),...p,font)));
   if(at){s.potLabelAt=at;teach(5,()=>{s.potLabelBox=boardLabel(tr("potSee"),...at,font,"#7a4b8c");const b=s.potLabelBox;tieLabel({x0:b.x0+6,y0:b.y0+6,x1:b.x1-6,y1:b.y1-6},pick,pick.x*T,pick.y*T)},()=>{s.potLabels=0;s.potLabelAt=null;s.potPick=null})}else{s.potLabels=0;s.potPick=null}}}else s.potLabels=0;
 // F1 (plan rev 3): near the x6 fish, before a lure, the fish says what opens it, under the fish (its x6 sits above).
 // Not with a pot label or the flap line up (one teaching line at a time).
 if(s.guard&&!s.guard.taken&&!s.done&&!tutOn()&&!decoyOn()&&!s.potLabels&&!flapLine&&!(noteLive()&&(s.note.k==="guardLocked"||s.note.k==="guardSee"))&&Math.hypot(s.guard.x-ca.x,s.guard.y-ca.y)<3)teach(4,()=>{const f=`bold ${Math.round(Math.max(14,14*dotK))}px Nunito, system-ui`,g=s.guard,pl=placeLabel(tr("guardLure"),f,[[0,40],[0,74],[-120,0],[120,0],[0,-70]].map(([dx,dy])=>off(g.x*T,g.y*T,dx,dy)));s.lureBox=boardLabel(tr("guardLure"),...pl.at,f,"#923b60");tieLabel(pl.r,g,g.x*T,g.y*T)});
 {const k=catTag(sit),cp=s.pops[0],catPop=!!cp&&cp.actor==="cat"&&cp.t<cp.life;/* scorer C round 3: one label per actor: a pop about the cat stands in for its tag until the pop's read time ends */if(k&&!catPop)teach(calmTag(k)?1.3:1,()=>scr(catX,catY,(sx,sy,w,h)=>{guideTagAt(sx,sy,w,h,tr(k),tagBelow?46:-96,calmTag(k)?"#674962":"#c4475a");tieLabel(s.tagBox,"cat",catX,catY)}))}
 if(tutOn()&&!s.done){const t=TUT[s.tut.i],w=s.tut.wait,cx=(w?ca.x:t.at[0]+.5)*T,cy=(w?ca.y:t.at[1]+.5)*T,R=T*.62,pl=1+.12*Math.sin(time*.01)+(s.tut.nudgeT<.4?.3*(1-s.tut.nudgeT/.4):0);
  ctx.save();ctx.fillStyle=w?"#3b2a4026":"#3b2a4052";ctx.beginPath();ctx.rect(0,0,840,588);ctx.moveTo(cx+R,cy);ctx.arc(cx,cy,R,0,Math.PI*2,true);if(w){ctx.moveTo(o.x*T+R,o.y*T);ctx.arc(o.x*T,o.y*T,R,0,Math.PI*2,true)}ctx.fill("evenodd");
  ctx.strokeStyle="#ffcf4d";ctx.lineWidth=6;ctx.shadowColor="#ffcf4d";ctx.shadowBlur=14;ctx.beginPath();ctx.arc(cx,cy,R*.8*pl,0,Math.PI*2);ctx.stroke();ctx.restore()}
 // Pops share the budget too (review 18 / supervisor 14 must-fix: "Close call! Stop when seen" made a third text): a red
 // warning comes right after the cat tag, any other pop is the first to give way.
 {const p=s.pops[0];if(p){p.vis=false;const A=p.actor==="cat"?s.cat:p.actor==="owner"?s.owner:p.actor==="dog"?s.dog:null;teach(A&&p.actor==="cat"?1:p.t>0?1.2:p.col==="#ae3e60"?1.5:1.8,()=>{p.vis=true;const L=popLift(p),font=`bold ${Math.round(Math.max(22,14*dotK))}px Fredoka,Nunito,system-ui`,bx=p.x*T,by=p.y*T;
   /* scorer C round 3: a pop about an actor is drawn beside that actor where it is now (the near spots the cat tag uses), not
      rising from where it began; far from it, a pointer ties it back */
   if(A){const ax=A.x*T,ay=A.y*T,C=[[0,-66],[0,62],[-130,0],[130,0],[-120,-60],[120,-60],[-120,60],[120,60]].map(([dx,dy])=>off(ax,ay,dx,dy)),keep=p.side!=null&&C[p.side]&&placeLabel(p.text,font,[C[p.side]]),pl=keep&&!keep.a&&keep.i===0?keep:(keep&&s.placedL?.pop(),placeLabel(p.text,font,C));p.side=keep&&pl===keep?p.side:pl.i<C.length?pl.i:null;p.box=boardLabel(p.text,...pl.at,font,p.col);tieLabel(pl.r,p.actor,ax,ay);return}
   const 
   /* scorer C: a pop rose over a pot on the sofa; it keeps its side while clear, else the first clear of: above, above-left/right, below, wider */
   C=[[0,-L],[-110,-L],[110,-L],[0,L-6],[-180,-L],[180,-L],[0,-L-60]].map(([dx,dy])=>off(bx,by,dx,dy)),keep=p.side!=null&&C[p.side]&&placeLabel(p.text,font,[C[p.side]]),pl=keep&&!keep.a&&keep.i===0?keep:(keep&&s.placedL?.pop(),placeLabel(p.text,font,C));p.side=keep&&pl===keep?p.side:pl.i<C.length?pl.i:null;p.box=boardLabel(p.text,...pl.at,font,p.col);tieLabel(pl.r,null,bx,by)},null,p.text)}}
 teachFlush();
 for(let i=fx.length-1;i>=0;i--){const p=fx[i];shape(p.x,p.y,Math.max(1,p.life/8),p.col);p.x+=MIR?p.dy:p.dx;p.y+=MIR?p.dx:p.dy;p.dy+=.07;p.life--;if(p.life<0)fx.splice(i,1)}
}
function draw(time){if(!s)return;fit();ctx.save();try{if(TR){ctx.transform(0,1,1,0,0,0);MIR=true}frame(time)}finally{MIR=false;ctx.restore()}}
// ---- DOM: HUD, coach line, menu, result card ------------------------------------------------------------------------------
let menuOpen=false,hudCache={};var replayTut=false;
function setText(id,v){if(hudCache[id]===v)return;hudCache[id]=v;const el=$(id);if(el)el.textContent=v}
// The exit condition, always in the HUD: fish until 3, then the points still missing, then "Flap open" (green).
// Change 8: one goal with both counts from the start, never swapping its wording. Points count the time bonus a sweep would add.
const ptsNow=()=>Math.min(clearBase(),s.score+timeBonusNow());
function goalText(){if(CFG.fishOnly)return tr("goalFish",{n:Math.min(s.got,CFG.need),need:CFG.need});return tr(ptsNow()>=clearBase()?"goalChipOk":"goalChip",{n:Math.min(s.got,CFG.need),need:CFG.need,p:ptsNow(),pts:clearBase()})}
function goalLine(){if(CFG.fishOnly)return tr("goalLine",{n:Math.min(s.got,CFG.need),need:CFG.need});return tr(ptsNow()>=clearBase()?"goalBothOk":"goalBoth",{n:Math.min(s.got,CFG.need),need:CFG.need,p:ptsNow(),pts:clearBase()})}
// The tag over the cat. While a sighting is pending it says what clears it: "Let go!" while moving, then "Hold still…" for the
// sitHold seconds the cat must stay put; once cleared (and still watched) it reads "innocent".
// 0 when the cone is off the cat or the sighting is on; 0-1 while the cone winds up on the cat.
const windupK=()=>!s||s.done||s.seen||!s.eye?0:Math.min(1,s.eye/CFG.windup);
// Calm tags (guess points pw9): the freeze step waits ("no rush"), a hidden cat is told when it is safe to leave, and a still
// cat near the owner is told it reads innocent. A risky hold already shows its own ? on the cat, so it gets no tag.
function catTag(sit){if(!s||s.done)return null;if(s.pending!==null)return sit?"holdStill":"letGo";if(s.seen)return sit?"innocent":"letGo";
 if(tutOn()&&s.tut.wait)return "tutWaits";if(input.hold||!sit)return null;
 if(hidden(s.cat)){if(noteLive()&&s.note.k==="turnSee")return null;return sees(true)||s.tellNow||turnSoon()!==null||!exitsClear()?"boxWait":"boxGo"}
 return !tutOn()&&s.owner.mode!=="nap"&&!(CFG.evidenceMul>1&&nearEvidence())&&Math.hypot(s.cat.x-s.owner.x,s.cat.y-s.owner.y)<3?"innocent":null}
// R7-2: the box tile and its free neighbours, checked against a ghost owner run 1.2 s ahead (own rules, cone plus the
// sweep at a stop, the close zone): "go now" only if none of them is seen in that time.
function exitsClear(){const t=tileOf(s.cat);return ghostClear([[0,0],[1,0],[-1,0],[0,1],[0,-1]].map(([a,b])=>({x:t.x+a,y:t.y+b})).filter(c=>c.x>=0&&c.y>=0&&c.x<W&&c.y<H&&!solid(c.x,c.y)).map(c=>({x:c.x+.5,y:c.y+.5})),1.2)}
// True when a ghost owner run hz s ahead never has any of these points in view (round-11: a hold lets go only then).
function ghostClear(cells,hz){const o=s.owner;
 const half=CFG.cone/2*DEG,g={...o,path:o.path.map(p=>({...p}))},hit=g=>{if(g.mode==="nap")return false;const sw=(g.mode==="look"?CFG.lookSweep:g.mode==="dwell"?CFG.sweep:0)*DEG,a=g.mode==="dwell"||g.mode==="look"?g.base:g.ang;
  return cells.some(c=>Math.hypot(c.x-g.x,c.y-g.y)<CFG.near+.5||inView(c.x,c.y,g.x,g.y,a,half+sw)||inView(c.x,c.y,g.x,g.y,g.ang,half))};
 if(hit(o))return false;for(let k=0;k<hz;k+=STEP*4){for(let j=0;j<4;j++)stepOwner(STEP,g,true);if(hit(g))return false}return true}
const calmTag=k=>k==="innocent"||k==="tutWaits"||k==="boxGo"||k==="boxWait";
// To-do strip (plan rev 3 s1): in play the coach row is the room's to-do list drawn with the board's own sprites (fish, pot,
// flap; no new art), Untitled Goose Game style: each fish the flap needs, then the pot (it ticks at the first knock; its bar fills
// with the points the flap still needs), then the flap (green once open). Fish still to come out of a wave are outlines (F4).
// Each tick chimes and squashes. A hint, a guide prompt or a risky hold takes the row for its few seconds.
const todoC=$("todo");let todoX=null;
function todoItems(){const need=CFG.need,got=Math.min(s.got,need),left=s.fish.filter(f=>!f.taken).length+(s.guard&&!s.guard.taken?1:0),live=Math.min(need-got,left),out=[];
 for(let i=0;i<need;i++)out.push({k:"fish",st:i<got?"done":i<got+live?"live":"queued"});
 const sb=shortBy();if(!CFG.fishOnly)out.push({k:"pot",st:s.broken>0||s.items.some(i=>i.state==="broken")?"done":"live",p:sb?ptsNow():clearBase(),pts:clearBase()});
 out.push({k:"flap",st:s.done&&s.result&&s.result.kind==="escape"?"done":s.got>=need&&!sb?"open":"shut"});return out}
const sqK=i=>{const T2=s.todo,t0=T2&&T2.sq[i];return t0===undefined?0:Math.max(0,1-(T2.ck-t0)/.35)};
function todoSync(items){const T2=s.todo||(s.todo={st:[],sq:[],ck:0});items.forEach((it,i)=>{const was=T2.st[i],up=it.st==="done"||it.st==="open";
 if(up&&was!==undefined&&was!==it.st&&was!=="done"){T2.sq[i]=T2.ck;if(!(it.k==="flap"&&was==="open"))audio("tick")}T2.st[i]=it.st})}
function todoDraw(items){const el=todoC;if(!el||!el.getContext)return;const r=el.getBoundingClientRect?.()||{width:240,height:44},cw=r.width||240,ch=r.height||44,dpr=Math.min(3,window.devicePixelRatio||1),W=Math.round(cw*dpr),H=Math.round(ch*dpr);
 if(el.width!==W)el.width=W;if(el.height!==H)el.height=H;const x2=todoX||(todoX=el.getContext("2d"));if(!x2)return;const keep=ctx;ctx=x2;
 try{ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,cw,ch);const n=items.length,slot=Math.min(44,(cw-8)/n),cy=ch/2,x0=(cw-slot*n)/2;
  items.forEach((it,i)=>{const cx=x0+slot*(i+.5),q=sqK(i);ctx.save();ctx.translate(cx,cy);ctx.scale(1+.3*q,1-.25*q);
   if(it.k==="fish"){const k=Math.min(slot-3,32)/63;ctx.scale(k,k);ctx.translate(-8,0);
    if(it.st==="queued"){ctx.rotate(-.2);ctx.scale(1.12,1.12);ctx.strokeStyle="#cdb8d8";ctx.lineWidth=2.4/k;ctx.setLineDash?.([4/k,3/k]);ctx.beginPath();ctx.ellipse(0,0,21,11,0,0,Math.PI*2);ctx.moveTo(14,0);ctx.lineTo(35,-16);ctx.lineTo(33,16);ctx.closePath();ctx.stroke()}
    else fishDraw(0,0,0)}
   else if(it.k==="pot"){const k=Math.min(slot-6,ch-10)/66;ctx.save();ctx.scale(k,k);ctx.translate(0,4);vaseDraw(0,0,false,0);ctx.restore();
    if(it.p<it.pts){const w=slot-10,f=Math.max(0,Math.min(1,it.p/it.pts));round(-w/2,ch/2-8,w,5,2.5,"#a08aa8");if(f>0)round(-w/2,ch/2-8,w*f,5,2.5,"#ffcf4d")}}
   else{const open=it.st!=="shut",k=Math.min(slot-4,ch-8)/66;ctx.scale(k,k);round(-32,-33,64,66,20,open?"#8fba9c":"#d997aa");round(-26,-27,52,54,15,open?"#e0f5db":"#ffcbda");
    ctx.fillStyle=open?"#326a48":"#9a426c";ctx.font="bold 42px system-ui";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText("⌂",0,2)}
   ctx.restore();if(it.st==="done"){const bx=cx+slot*.3,by=cy+ch*.24;shape(bx,by,7,"#3f9a62");ctx.strokeStyle="#fff";ctx.lineWidth=2.2;ctx.lineCap="round";ctx.setLineDash?.([]);ctx.beginPath();ctx.moveTo(bx-3.4,by);ctx.lineTo(bx-.8,by+2.6);ctx.lineTo(bx+3.6,by-2.6);ctx.stroke()}})}
 finally{ctx=keep}}
function hud(){if(!s)return;setText("hudScore",String(s.score));{const g=goalText();if(hudCache.goal!==g){hudCache.goal=g;setText("hudGoal",g);$("hudGoal")?.setAttribute?.("aria-label",s.got>=CFG.need&&shortBy()?tr("goalAriaPts",{n:shortBy()}):tr("goalAria",{t:g}));$("hudGoal")?.classList?.toggle?.("open",s.got>=CFG.need&&!shortBy())}}{const k=s.done&&s.result?(s.result.stars>=3?"✓":"✗"):s.star3Lost?"✗":"○";if(hudCache.st3!==k+STAGE+lang){hudCache.st3=k+STAGE+lang;setText("hudStar","★3 "+k);$("hudStar")?.setAttribute?.("aria-label",k==="✗"?tr(s.star3Lost?(s.star3Why==="susp"?"star3Susp":"star3Lost"):"star3Missed"):k==="✓"?tr("star3Kept"):STAGE===0?tr("star3Room1"):tr("star3Chip"))}}setText("hudTime",CFG.noFail||CFG.noClock?"":clock(CFG.time-s.time));{const b=$("hudTime")?.parentElement,nc=!!(CFG.noFail||CFG.noClock);if(b&&b.hidden!==nc)b.hidden=nc}/* rooms 1-4 have no time limit, so no clock (supervisor 14; room 4: one new rule) */;
 // First play: the star 3 chip shows once stars are taught (a result card, or star 3 lost in play, which says so); the
 // suspicion bar shows once it can rise (after the guide); its first rise names it (suspNote1/3).
 {const hs=$("hudStar"),on=Object.keys(actSave().best).length>0||s.star3Lost||s.done,v=on?"":"hidden";if(hs&&hudCache.stv!==v){hudCache.stv=v;if(hs.style)hs.style.visibility=v;hs.setAttribute?.("aria-hidden",String(!on))}}
 {const sp=$("susp"),v=tutOn()?"hidden":"";if(sp&&hudCache.spv!==v){hudCache.spv=v;if(sp.style)sp.style.visibility=v;sp.setAttribute?.("aria-hidden",String(!!v))}}
 const f=$("suspFill"),w=Math.round(s.susp)+"%";if(f&&hudCache.susp!==w){hudCache.susp=w;f.style.width=w;$("susp")?.setAttribute?.("aria-valuenow",String(Math.round(s.susp)));setText("suspLabel",tr("suspicion")+" "+w)}
 const hot=s.seen?"1":"0";if(hudCache.hot!==hot){hudCache.hot=hot;$("susp")?.classList?.toggle?.("seen",s.seen)}
 // Coach, until the first move only (then it fades, so it never covers the room in play): the goal, and the controls
 // in the first room, or the room's twist (Day 2: the warier owner) elsewhere.
 {const fb=$("freezeBtn");if(fb){const on=!!(input.path||input.drag)&&!s.done,mv=!s.done&&!innocent(),glow=tutOn()&&s.tut.wait,tu=tutOn()&&!s.done,fz=on+"/"+tu;
 /* Scorer C: in the guide the greyed "Stopped" button stays pressable (greyed by .idle), so a press reaches freezeCat and gets the "only the glowing ring" reason instead of nothing */
 if(hudCache.fz!==fz){hudCache.fz=fz;fb.disabled=!on&&!tu;fb.classList?.toggle?.("idle",!on);fb.setAttribute?.("aria-disabled",on?"false":"true")}if(hudCache.fzm!==mv){hudCache.fzm=mv;setText("freezeLabel",tr(mv?"freeze":"stopped"))}if(hudCache.fzg!==glow){hudCache.fzg=glow;fb.classList?.toggle?.("glow",glow)}}}
 const coach=$("coach");if(coach){{const pr=tutOn();if(hudCache.pr!==pr){hudCache.pr=pr;coach.classList?.toggle?.("prompt",pr)}}const txt=s.done?"":coachText();if(txt)setText("coach",txt);const strip=!!todoC&&!tutOn()&&!txt;if(hudCache.strip!==strip){hudCache.strip=strip;coach.hidden=strip;if(todoC)todoC.hidden=!strip}{const items=todoItems();todoSync(items);if(strip)todoDraw(items);const gl=goalLine();if(todoC&&hudCache.todoA!==gl){hudCache.todoA=gl;todoC.setAttribute?.("aria-label",gl)}if(strip&&hudCache.todoL!==gl){hudCache.todoL=gl;const lv=$("todoLive");if(lv)lv.textContent=gl}}const off=!txt&&!strip;if(hudCache.coachOff!==off){hudCache.coachOff=off;coach.classList?.toggle?.("off",off);coach.setAttribute?.("aria-hidden",String(off))}}}
// The coach row under the board (never over the room): the tutorial prompt, else a 4 s hint, else the room's opening line
// before the first move, else the goal line; rooms 1-3 add the star rule (change 1).
// While held, any fresh note (a rule, a guard, the flap, an intro) shows above the risky line, so no one-time note is lost
// to a hold (review round 9); the box and guard first-sight notes already wait for the hold to end.
function coachText(){const st=STAGES[STAGE];if(input.hold&&!s.done){const n=s.note;if(n&&n.k==="hatchSee"&&noteLive(n))return tr("hatchSee")+"\n"+tr("riskyTap");/* fresh player: the hint shows on the first refused tap */return (noteLive(n)&&n.k!=="lureHint"&&n.k!=="turnSee"&&n.k!=="hatchSee"?tr(n.k,n.v||{})+"\n":"")+tr("riskyTap")}
 if(s.tut&&s.tut.cause&&(s.tut.ck||0)-s.tut.cause.t<readT(tr(s.tut.cause.k))&&(s.tut.cause.k!=="tutFroze"||innocent()))return tr(s.tut.cause.k);
 if(tutOn()){const t=TUT[s.tut.i],miss=s.tut.nudgeT<readT(tr("tut_miss"))&&!s.tut.wait&&!(t.k==="freeze"&&s.tut.turned);
  if(miss)return (s.started?"":tr("tut_walk").split("\n")[0]+"\n")+tr("tut_miss");if(!s.started)return tr("tut_walk");return tr(t.k==="walk"&&input.path?"tut_going":t.k==="fish"&&s.tut.i>2?"tut_fish3":t.k!=="freeze"?"tut_"+t.k:s.tut.wait?"tut_freeze":s.tut.turned?"holdStill":"tut_next")}
 // At most one hint line (a 4 s note, or before the first move the room's twist in short), then the goal line, always;
 // rooms 1-3 add the star rule when no hint shows. It fits the row at 320x568 (change 7).
 const hint=noteLive()?tr(s.note.k,s.note.v||{}):!s.started&&!s.tut?(st.day===2?dayTag(STAGE)+" · "+tr("c_"+st.d2):tr(st.intro?"intro_"+st.intro:st.twist&&st.twist!=="vacuum"?"hint_"+st.twist:"coach")):"";
 // Star 3 lost: its cause holds the row for 8 s (H1), then the HUD chip keeps the ✗.
 // The cause takes the row at once and holds it 3 s against any note (supervisor 13/13b: the suspicion note fires
 // ~0.1 s after a seen-moving loss); after that a note newer than the loss may show, and the cause returns until 8 s.
 // A flap note (why the flap the cat is on stays shut) is the cause of that tap, so it always shows.
 const cause=s.star3Lost&&s.star3T!==undefined&&s.played-s.star3T<8?tr(s.star3Why==="susp"?"star3Susp":"star3Lost"):"",newer=s.note&&s.note.t>s.star3At&&hint;
 return cause&&!(newer&&/^flap/.test(s.note.k))&&(s.played-s.star3T<3||!newer)?cause:hint||cause}
function translateUI(){hudCache={};document.documentElement.lang=lang==="zh"?"zh-CN":"en";
 const set=(id,k)=>{const el=$(id);if(el)el.textContent=tr(k)};
 set("menuButtonLabel","menu");set("menuResume","resume");set("menuRestart","restart");set("menuClassic","classic");set("resultClassic","classic");
 set("retryResult","retry");set("back","back");set("rule1","rule1");set("rule2","rule2");set("rule3","rule3");set("catsTitle","cats");{const el=$("roomTag");if(el)el.textContent=stageName(STAGE)}set("hudScoreLabel","score");set("freezeLabel",s&&!s.done&&!innocent()?"freeze":"stopped");set("menuTutorial","replayTut");$("freezeBtn")?.setAttribute?.("aria-label",tr("freeze"));{const el=$("suspLabel");if(el)el.textContent=tr("suspicion")+" "+Math.round(s?s.susp:0)+"%"}set("hudTimeLabel","time");
 $("board")?.setAttribute?.("aria-label",tr("board",{room:roomName(STAGE)}));renderRooms();renderCats();set("nextResult","next");$("susp")?.setAttribute?.("aria-label",tr("suspicion"));
 const snd=$("sound");if(snd)snd.textContent=tr(window.MorrowwishAudio?.isEnabled?.()===false?"soundOff":"soundOn");
 if(s?.result)fillResult()}
const roomName=i=>{const r=ROOMS[STAGES[i].room];return lang==="zh"?r.zh:r.en};
const dayTag=i=>STAGES[i].daily?tr("daily"):tr("roomNo",{n:i+1}),stageName=i=>dayTag(i)+" · "+roomName(i)+(STAGES[i].day===2&&STAGES[i].d2?" · "+tr("d2n_"+STAGES[i].d2):"");
// Menu room list: every stage, locked ones disabled, with the best stars.
// Room list (plan rev 3 s1, Hitman GO's replay pull): each open room's three star conditions, ticked from its best run.
function roomRules(i){if(i>unlocked())return null;const st=STAGES[i],C=Object.assign({},BASE_CFG,st.day===2?DAY2:{},st.tune||{}),n=Math.max(0,Math.min(3,Number(actSave().best[stageId(i)]?.stars)||0)),m=k=>n>=k?" ✓":" ○";
 if(i===0&&C.noFail)return tr("sr1")+m(2)+" · "+tr("sr3room1")+m(3);
 return [tr("srA",{n:C.stars[0]})+m(1),tr("srB",{n:C.stars[1]})+m(2),tr(C.noFail?"sr3still":"sr3calm",{n:C.stars[2],lim:C.star3Susp})+m(3)].join(" · ")}
function renderRooms(){const box=$("roomList");if(!box||!document.createElement)return;box.textContent="";const a=actSave(),open=unlocked();
 STAGES.forEach((st,i)=>{const b=document.createElement("button");b.type="button";b.className="act-room-btn"+(i===STAGE?" current":"");const best=a.best[stageId(i)],n=Math.max(0,Math.min(3,Number(best?.stars)||0));
  const nb=Array.isArray(best?.badges)?best.badges.filter(x=>BADGES.includes(x)).length:0;const rr=roomRules(i);b.textContent=stageName(i)+(i>open?" · "+tr("locked"):" "+"★".repeat(n)+"☆".repeat(3-n)+" · "+tr("badgeCount",{n:nb}))+(rr?"\n"+rr:"");if(i>open)b.disabled=true;b.onclick=()=>goStage(i);box.appendChild(b)})}
function renderCats(){const box=$("catList");if(!box||!document.createElement)return;box.textContent="";const open=catsOpen(),cur=actCat(),tot=badgeTotal();
 CAT_AT.forEach((at,i)=>{const b=document.createElement("button");b.type="button";b.className="act-room-btn"+(i===cur?" current":"");b.setAttribute("aria-pressed",String(i===cur));
  b.textContent=tr("cat"+i)+" · "+(i<open?tr("trait"+i):tr("catLocked",{n:at-tot}));if(i>=open)b.disabled=true;b.onclick=()=>{actSave().cat=i;saveGame();setStage(STAGE);reset();renderCats()};box.appendChild(b)})}
function goStage(i){if(i>unlocked())return;setStage(i);const a=actSave();a.stage=STAGE;saveGame();reset()}
function fillResult(){const r=s.result;
 // "Clean" only when never seen; an escape after a caught-in-the-act strike is "barely".
 setText("resultTitle",tr(r.kind==="escape"?(r.sightings?"titleSlip":"titleEscape"):r.kind==="caught"?"titleCaught":"titleTime"));setText("resultScore",String(r.score));
 const st=$("resultStars");if(st){st.textContent="★".repeat(r.stars)+"☆".repeat(3-r.stars);st.setAttribute?.("aria-label",tr("stars",{n:r.stars}))}
 setText("resultRecap",recapText(r.recap));{const bl=$("resultBadges"),t=badgeLine(r);if(bl){bl.hidden=!t;const esc=r.kind==="escape",[items,...nexts]=t?t.split("\n"):[""],next=nexts.join("\n");if(!bl.replaceChildren||!document.createTextNode)setText("resultBadges",t);
  else bl.replaceChildren(...(!t?[]:!esc?[document.createTextNode(t)]:[...items.split("   ").flatMap((x,i)=>{const e=document.createElement("span");e.className="act-badge "+(x.startsWith("✓")?"got":"todo");e.textContent=x;return i?[document.createTextNode("   "),e]:[e]}),document.createTextNode("\n"+next)]))}}
 // A caught or out-of-time run gets one tip for next time.
 const tip=r.kind==="time"?"tipTime":r.kind==="escape"?(r.star3Lost?(r.star3Why==="susp"?(CFG.noFail?"tipSuspFull":"tipStar3"):"tipClose"):r.stars<3?(CFG.noFail?"tipPts3":"tipStar3"):""):r.recap.moving||r.strikes?"tipMoving":r.evidence&&CFG.evidenceMul>1?"tipEvidence":"tipSitting";
 // Director 22:24Z (references): the card lists the room's three star conditions and which were earned (replay for star 3);
 // the generic "star 3 needs" tip is then redundant and dropped; a tip naming the cause stays (room 1: a one-line form, so the card fits 320x568). Room 1 adds what comes next.
 const th=$("resultHint");if(th){const nx1=STAGE===0&&r.kind==="escape"?tr("nextRoom2"):"",gen=tip==="tipPts3"||tip==="tipStar3",tt=tip&&!gen?tr(STAGE===0&&CFG.noFail&&tip==="tipClose"?"tipClose1":tip,{g:CFG.grace,pts:CFG.stars[2],n:r.peak,lim:CFG.star3Susp}):"";th.hidden=false;setText("resultHint",[starRules(r),tt,nx1].filter(Boolean).join("\n"))}
 const nx=$("nextResult");if(nx)nx.hidden=!(r.kind==="escape"&&STAGE+1<STAGES.length);$("retryResult")?.classList?.toggle?.("secondary",!!nx&&!nx.hidden);
 const dy=$("dailyResult");if(dy){dy.hidden=!(unlocked()>=DAILY_AT()&&!STAGES[STAGE].daily&&!(nx&&!nx.hidden&&STAGE+1===DAILY_AT()));dy.textContent=tr("dailyGo")}}
function starRules(r){const m=k=>r.stars>=k&&(k>1||r.score>=CFG.stars[0])?" ✓":" ○";if(STAGE===0&&CFG.noFail)return tr("sr1")+(r.kind==="escape"?" ✓":" ○")+" · "+tr("sr3room1")+m(3);
 return [tr("srA",{n:CFG.stars[0]})+m(1),tr("srB",{n:CFG.stars[1]})+m(2),tr(CFG.noFail?"sr3still":"sr3calm",{n:CFG.stars[2],lim:CFG.star3Susp})+m(3)].join(" · ")}
function showResult(){fillResult();const ov=$("overlay");if(ov)ov.hidden=false;/* A2: a press in the first 0.6 s (the tap that ended the room) cannot skip the card */for(const id of ["nextResult","retryResult","dailyResult"]){const b=$(id);if(b){b.disabled=true;setTimeout(()=>{b.disabled=false},600)}}setTimeout(()=>{const m=document.querySelector?.("#overlay .modal");if(m)m.scrollTop=0},0);setTimeout(()=>{if(!$("overlay")?.hidden)$("retryResult")?.focus?.({preventScroll:true})},620)}
function setMenu(open){menuOpen=open;const m=$("gameMenu");if(m)m.hidden=!open;$("menuButton")?.setAttribute?.("aria-expanded",String(open));if(open){input.drag=null;input.keys.clear();stopWalk();renderRooms();renderCats()}}
function reset(){const ov=$("overlay");if(ov)ov.hidden=true;setMenu(false);fresh();translateUI()}
function restart(){metric("game_retry");reset()}
$("retryResult")&&($("retryResult").onclick=restart);
$("nextResult")&&($("nextResult").onclick=()=>goStage(STAGE+1));$("dailyResult")&&($("dailyResult").onclick=()=>goStage(DAILY_AT()));
$("menuRestart")&&($("menuRestart").onclick=restart);
$("menuResume")&&($("menuResume").onclick=()=>setMenu(false));
$("freezeBtn")&&($("freezeBtn").onclick=()=>{freezeCat()});
$("menuTutorial")&&($("menuTutorial").onclick=()=>{replayTut=true;goStage(0)});
$("menuButton")&&($("menuButton").onclick=()=>setMenu(!menuOpen));
$("sound")&&($("sound").onclick=()=>{window.MorrowwishAudio?.toggle?.();$("sound").textContent=tr(window.MorrowwishAudio?.isEnabled?.()?"soundOn":"soundOff")});
// On touch the lifted target sits CFG.lift CSS px above the finger (less near the board's bottom edge); worldAt returns the
// finger point (x,y) and the lifted one (lx,ly), and the cat's step blends them by distance (see dir()).
function worldAt(e){const r=c.getBoundingClientRect(),lift=e.pointerType==="touch"?CFG.lift*Math.max(0,Math.min(1,(r.top+r.height-e.clientY)/(CFG.lift*1.5))):0;
 const fx=(e.clientX-r.left)/r.width,fy=(e.clientY-r.top)/r.height,ly=(e.clientY-lift-r.top)/r.height;
 return TR?{x:fy*840/T,y:fx*588/T,lx:ly*840/T,ly:fx*588/T}:{x:fx*840/T,y:fy*588/T,lx:fx*840/T,ly:ly*588/T}}
// Tap to move: a press that moves less than CFG.dragPx CSS px before it lifts is a tap (route the cat there); one that moves
// more is a drag (the earlier control, the cat follows the finger). A press within CFG.freezePx of the cat's centre is about
// the cat: it freezes a walking cat at once and never starts a walk.
let pointer=null;
function nearCat(e){const r=c.getBoundingClientRect(),k=(Number(r.width)||SW())/SW(),cx=r.left+(TR?s.cat.y:s.cat.x)*T*k,cy=r.top+(TR?s.cat.x:s.cat.y)*T*k;return Math.hypot(e.clientX-cx,e.clientY-cy)<=CFG.freezePx}
c.addEventListener?.("pointerdown",e=>{if(menuOpen||s.done)return;if(pointer&&pointer.id!==e.pointerId)return;try{c.setPointerCapture?.(e.pointerId)}catch{}const w0=worldAt(e),catTile=!!w0&&Math.floor(w0.x)===Math.floor(s.cat.x)&&Math.floor(w0.y)===Math.floor(s.cat.y),onFish=!!w0&&!catTile&&[...s.fish,...(s.guard?[s.guard]:[])].some(f=>f&&!f.taken&&Math.floor(f.x)===Math.floor(w0.x)&&Math.floor(f.y)===Math.floor(w0.y)&&Math.hypot(w0.x-f.x,w0.y-f.y)<Math.hypot(w0.x-s.cat.x,w0.y-s.cat.y)),onCat=nearCat(e)&&!onFish&&(!!input.path||!!input.drag||catTile);/* scorer C: on a phone a fish next to the cat is inside the 36 px circle; a press on its tile, nearer the fish than the cat, is about the fish (a press on the cat itself still freezes it) */if(onCat)freezeCat();pointer={id:e.pointerId,x:e.clientX,y:e.clientY,p:worldAt(e),drag:false,onCat};e.preventDefault?.()});
c.addEventListener?.("pointermove",e=>{const P=pointer;if(!P||P.id!==e.pointerId)return;if(!P.drag&&Math.hypot(e.clientX-P.x,e.clientY-P.y)>CFG.dragPx)P.drag=true;if(P.drag){const p=worldAt(e);act.drag(p.x,p.y,p.lx,p.ly)}});
const up=e=>{const P=pointer;if(!P||P.id!==e.pointerId)return;pointer=null;if(P.drag)act.release();else if(!P.onCat&&e.type!=="pointercancel"&&e.type!=="lostpointercapture")act.tap(P.p.x,P.p.y)};
c.addEventListener?.("pointerup",up);c.addEventListener?.("pointercancel",up);c.addEventListener?.("lostpointercapture",up);
window.addEventListener?.("keydown",e=>{if(e.key==="Escape"){setMenu(!menuOpen);return}if(KEYDIR[e.key]||e.key===" "){if(e.target?.closest?.("button,a,input")&&!e.target?.closest?.("#freezeBtn"))return;e.preventDefault?.();if(KEYDIR[e.key]&&!keyBoard){keyBoard=true}act.key(e.key,true)}});
window.addEventListener?.("keyup",e=>{if(KEYDIR[e.key])act.key(e.key,false);if(e.key.length===1)for(const k of [e.key.toLowerCase(),e.key.toUpperCase()])input.keys.delete(k)});
window.addEventListener?.("blur",()=>{input.drag=null;input.keys.clear();pointer=null;stopWalk()});window.addEventListener?.("pawsibly-hosted-pause",()=>{pointer=null;stopWalk()});
window.addEventListener?.("morrowwish-language-change",e=>{lang=(e?.detail?.lang||window.MorrowwishI18n?.get?.()||savedLang())==="en"?"en":"zh";translateUI()});
// ---- loop ----------------------------------------------------------------------------------------------------------------
let acc=0,lastT=null;
const paused=()=>menuOpen||!!window.__PAWSIBLY_HOSTED_PAUSED__||!!document.hidden;
function tick(now){if(lastT===null)lastT=now;const dt=Math.min(.1,Math.max(0,(now-lastT)/1000));lastT=now;
 if(!paused()){acc+=dt;while(acc>=STEP){update(STEP);acc-=STEP}}else acc=0;draw(now);hud();requestAnimationFrame(tick)}
fresh();translateUI();
// Deterministic test seam: step(dt) advances in fixed 1/60 s steps, exactly like the live loop.
window.__PAWSIBLY_TEST__={note:(k,v)=>note(k,v),noteLive:()=>noteLive(),walk:()=>input.path?{path:input.path.map(p=>({x:p.x,y:p.y})),dest:input.dest&&{...input.dest},wait:input.wait,risky:riskOf(input.path)}:null,innocent:()=>innocent(),shortBy:()=>shortBy(),coach:()=>coachText(),
 todo:()=>s?{items:todoItems().map((it,i)=>({...it,squash:sqK(i)}))}:null,tutorial:()=>s.tut?{step:s.tut.done?"done":TUT[s.tut.i].k,i:s.tut.i,done:s.tut.done,wait:s.tut.wait,turned:s.tut.turned,target:tutTarget(),nudges:s.tut.nudges}:null,skipTutorial(){actSave().tut=1;saveGame();fresh();return s},
 pop:(x,y,t,c,a)=>addPop(x,y,t,c,a),potLabels:()=>s.potLabels||0,potPick:()=>s.potPick||null,routes:(tx,ty)=>{const from=tileOf(s.cat),to={x:tx,y:ty};return {short:catPath(from,to,keepOff()),safe:routeTo(from,to)}},riskOf:p=>riskOf(p),turnSoon:()=>turnSoon(),hold:()=>input.hold,getState:()=>s,step(dt){const n=Math.round(dt/STEP);for(let i=0;i<n;i++)update(STEP);hud();return s},catTag:()=>catTag(innocent()||!!(s&&s.done)),windupK:()=>windupK(),input:act,rooms:ROOMS,
 get room(){return ROOM},get chores(){return CHORES},get stage(){return STAGE},stages:STAGES,goStage,unlocked,cfg:CFG,strings:TX,reset:()=>{fresh();return s},sees,roomRules:i=>roomRules(i),recap:()=>recapText(s.result?.recap),noise,bark:()=>bark(),dogNose:()=>dogNose(),path:(a,b)=>bfs(a,b),draw:t=>draw(t),route:()=>routeView(),cues:()=>paw.cues(),dailyStage,
 audio:{asked:()=>({...asked}),state:()=>paw.state(),count:()=>({...paw.count}),render:type=>paw.render(type)}};
requestAnimationFrame(tick);
})();
