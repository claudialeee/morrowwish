/* Pawsibly Innocent! — original Morrow Wish cat stealth-puzzle game. No dependencies. */
(()=>{"use strict";
const W=10,H=7,T=84,NEED=3,$=id=>document.getElementById(id);
// VIP gameplay modules (tricks, suspicion, nine lives, ...) plug into the core through this hook bus. vipOn(name,fn) registers;
// vipHook(name,...args) calls every handler in order and returns the last non-undefined result. VIPT is exposed to tests.
const VIPX={},VIPT={};function vipOn(k,f){(VIPX[k]||(VIPX[k]=[])).push(f)}function vipHook(k,...a){let r;for(const f of VIPX[k]||[]){const v=f(...a);if(v!==undefined)r=v}return r}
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
/* Interactive props remain visible in every language. All locations are reachable floor tiles. */
const EXTRAS=[
 {yarn:[2,2],relic:[5,5],light:[7,0]},
 {yarn:[4,0],relic:[1,5],milk:[8,5],light:[7,4]},
 {yarn:[1,2],relic:[4,4],light:[0,0],robot:[8,4]},
 {yarn:[5,0],relic:[8,5],light:[8,3],robot:[6,4]},
 {yarn:[1,5],relic:[6,5],light:[8,0],robot:[8,4]},
 {yarn:[4,1],relic:[8,5],milk:[0,3],light:[6,0],robot:[8,3]},
 {yarn:[2,2],relic:[8,4],light:[8,3],robot:[9,3]},
 {yarn:[1,5],relic:[8,4],milk:[0,4],light:[5,0],robot:[8,3]}
];
// Brightly drawn creaky floor tiles, introduced only after the first two rooms.
const MIDNIGHT_COVER=[[1,2],[3,1],[4,3],[5,5],[7,4],[5,6]];
const GARDEN_LEAVES=[[3,3],[2,4],[6,3],[4,6]];
const CREAKY_TILES={4:[2,1],5:[3,3],6:[3,3],7:[6,3]};
const P=a=>a?{x:a[0],y:a[1]}:null;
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
const ROOM_REWARDS={
 en:["The curtain is full of pawprints. A mystery.","The fish disappeared. The chef suspects everyone.","There is fur in every clean sock.","The human napped. You did not.","Several books have moved themselves. Suspicious.","The jungle has chosen its ruler: you.","The midnight snack society has a new leader.","An innocent cat. Eight extraordinarily messy rooms."],
 zh:["窗帘上多了几个爪印，凶手仍然成谜。","小鱼凭空消失，厨师怀疑所有人。","每只干净袜子里都藏着猫毛。","主人在午睡，你可没闲着。","有几本书自己换了位置，好神秘。","绿植王国正式由小猫统治。","午夜零食俱乐部迎来了新会长。","一只无辜小猫，八间被搞乱的房间。"]
};
const DARES=[
 {kind:"vase",en:"Knock over a vase",zh:"打翻一个花瓶"},
 {kind:"allfish",en:"Steal all four fish",zh:"偷走全部四条小鱼"},
 {kind:"relic",en:"Find the secret keepsake",zh:"找到隐藏的纪念品"},
 {kind:"yarn",en:"Distract the human with yarn",zh:"用毛线球引开主人"},
 {kind:"ghost",en:"Escape without being spotted",zh:"全程不被主人发现"},
 {kind:"leaf",en:"Rustle a leaf pile",zh:"踩响一处落叶堆"},
 {kind:"shadow",en:"Use 2 different moon shadows",zh:"利用两处不同的月影掩护"},
 {kind:"relic",en:"Find the secret keepsake",zh:"找到隐藏的纪念品"}];
const RELICS=[
 {glyph:"🎀",en:"Curtain tassel",zh:"窗帘流苏",enDesc:"The only clue left at the crime scene.",zhDesc:"案发现场唯一留下的线索。"},
 {glyph:"🔔",en:"Chef's bell",zh:"大厨的小铃铛",enDesc:"The kitchen will never be quiet again.",zhDesc:"厨房再也别想安静了。"},
 {glyph:"🧦",en:"Polka-dot sock",zh:"圆点袜子",enDesc:"The best treasure in the laundry basket.",zhDesc:"洗衣篮里的镇篮之宝。"},
 {glyph:"🌙",en:"Sleepy ribbon",zh:"晚安丝带",enDesc:"Acquired without waking the human... hopefully.",zhDesc:"希望主人没发现这条丝带不见了。"},
 {glyph:"📚",en:"Golden bookmark",zh:"金色书签",enDesc:"No paws allowed between the pages.",zhDesc:"书页间当然没有猫爪印啦。"},
 {glyph:"🪴",en:"Tiny flowerpot",zh:"迷你花盆",enDesc:"The garden's new ruler has spoken.",zhDesc:"花园的新主人已经登基。"},
 {glyph:"⭐",en:"Midnight star",zh:"午夜星星",enDesc:"A stolen piece of midnight.",zhDesc:"从午夜偷偷摘下的一颗星。"},
 {glyph:"👑",en:"Paper crown",zh:"纸做的皇冠",enDesc:"Official proof of ultimate innocence.",zhDesc:"证明小猫绝对无辜的王冠。"}
];
const BADGES=[
 {id:"first-fish",glyph:"🐟",en:"First snack",zh:"第一口鱼",enDesc:"Steal your first fish",zhDesc:"偷到第一条小鱼",ok:()=>save.stats.fish>=1},
 {id:"first-escape",glyph:"🚪",en:"Clean getaway",zh:"第一次开溜",enDesc:"Escape any room",zhDesc:"首次成功逃脱",ok:()=>save.stats.wins>=1||roomsWon()>=1},
 {id:"yarn-lure",glyph:"🧶",en:"Master of distraction",zh:"毛球诱敌大师",enDesc:"Make the owner investigate your yarn",zhDesc:"成功用毛球引走主人",ok:()=>save.stats.lures>=1},
 {id:"three-vases",glyph:"🏺",en:"Not my vase",zh:"花瓶不是我打的",enDesc:"Knock over 3 vases",zhDesc:"累计打翻三个花瓶",ok:()=>save.stats.vases>=3},
 {id:"near-miss",glyph:"💨",en:"Narrow escape",zh:"侥幸逃脱",enDesc:"Get spotted, then escape the owner without being caught",zhDesc:"被主人发现后成功甩开追逐，没有被抓住",ok:()=>save.stats.nearMisses>=1},
 {id:"three-star",glyph:"🌟",en:"Purrfectionist",zh:"喵喵完美主义",enDesc:"Earn 3 stars in one room",zhDesc:"任一房间获得三星",ok:()=>Object.values(save.best).some(v=>Number(v?.stars)===3)},
 {id:"ghost",glyph:"🌫️",en:"Invisible paws",zh:"隐身猫爪",enDesc:"Escape without being spotted",zhDesc:"全程不被发现并成功逃脱",ok:()=>save.stats.ghostWins>=1},
 {id:"souvenir-one",glyph:"🎁",en:"Little souvenir",zh:"第一次藏宝",enDesc:"Bring home a room souvenir",zhDesc:"成功收藏第一件纪念品",ok:()=>relicCount()>=1},
 {id:"souvenir-four",glyph:"🗃️",en:"Cat's cabinet",zh:"猫猫藏宝柜",enDesc:"Collect 4 different souvenirs",zhDesc:"收藏四件不同纪念品",ok:()=>relicCount()>=4},
 {id:"souvenir-eight",glyph:"🏛️",en:"House of treasures",zh:"满屋藏宝",enDesc:"Collect all 8 Day 1 souvenirs",zhDesc:"集齐第一天的八件纪念品",ok:()=>day1RelicCount()>=8},
 {id:"four-rooms",glyph:"🗝️",en:"House explorer",zh:"半个家都是我的",enDesc:"Clear 4 different rooms",zhDesc:"通关四个不同房间",ok:()=>roomsWon()>=4},
 {id:"all-rooms",glyph:"🏠",en:"The grand alibi",zh:"猫猫绝对无辜",enDesc:"Clear all 8 rooms",zhDesc:"通关全部八个房间",ok:()=>roomsWon()>=8},
 {id:"daily",glyph:"☀️",en:"Daily trouble",zh:"今日捣蛋王",enDesc:"Win a daily challenge",zhDesc:"成功完成每日挑战",ok:()=>save.stats.dailyWins>=1},
 {id:"cat-crew",glyph:"🐈",en:"Cat club",zh:"猫猫小队",enDesc:"Unlock at least 3 cats",zhDesc:"解锁至少三只猫",ok:()=>fur.filter(f=>allStars()>=f[3]).length>=3},
 {id:"cat-team",glyph:"🐾",en:"Full cat crew",zh:"猫猫全家福",enDesc:"Unlock all 5 cats",zhDesc:"解锁全部五只猫",ok:()=>fur.filter(f=>allStars()>=f[3]).length===5},
 {id:"fish-20",glyph:"🍣",en:"Fish enthusiast",zh:"小鱼鉴赏家",enDesc:"Steal 20 fish across runs",zhDesc:"累计偷到二十条鱼",ok:()=>save.stats.fish>=20},
 {id:"perfect-diversion",glyph:"🎭",en:"The perfect distraction",zh:"声东击西",enDesc:"Steal a fish while the human investigates a distraction",zhDesc:"趁主人调查声音时偷走小鱼",ok:()=>save.stats.combos>=1}
];
const TX={
en:{startHint:"Tap a tile to walk",back:"← Morrow Wish",eyebrow:"A LITTLE CAT. A LOT OF TROUBLE.",subtitle:"Steal the snacks. Outsmart the human. Leave a little chaos.",missionLabel:"TODAY'S MISSION",snackLabel:"FISH ACQUIRED",scoreLabel:"SCORE",moveLabel:"STEPS",starLabel:"STARS",roomLabel:"CHOOSE A ROOM",closetLabel:"YOUR LITTLE TROUBLEMAKER",skinHint:"Earn 1–3 stars per room to unlock new cats.",retry:"↻ Retry",soundOn:"🔊 Sound effects: On",soundOff:"🔇 Sound effects: Off",rulesKicker:"HOW TO PLAY · 30 SECOND GUIDE",howTitle:"Three steps to a purrfect escape",howBody:"Stay out of pink sight zones. The owner chases when they see you; hiding in a box breaks the pursuit.",ruleStep1Title:"1 · Tap to move",ruleStep1Text:"Tap the floor or use arrow keys.",ruleStep2Title:"2 · Steal three fish",ruleStep2Text:"Pink is the owner’s sight. Hide when spotted. Three captures end the run.",ruleStep3Title:"3 · Escape through the cat flap",ruleStep3Text:"Collect 3 fish to turn the pink cat flap green, then walk to it to escape.",ruleBonus:"🧶 Toss yarn (Space) and tap a floor tile to lure the owner. ⏳ Wait (.) spends a step to advance patrols without moving; it is unsafe in sight. Tap your cat (or Shift+arrow) to pounce 2 tiles in one turn; each fish recharges it.",tip:"<span><strong>①</strong> Tap floor to walk</span><span><strong>②</strong> Collect 3 fish</span><span><strong>③</strong> Reach the unlocked cat flap</span>",mission:"Collect three fish to unlock the cat flap, then escape. Topple a vase to distract the human.",daily:"☼ Daily",room:"ROOM",dailyRoom:"DAILY CHAOS",closed:"Grab three fish first!",blocked:"Something is blocking the way!",caught:"Caught! −1 heart. Try a different hiding spot.",closeCall:"Narrow escape! +40",bonusDone:"Bonus dare cleared! Escape for +150.",spotted:"SPOTTED! Break line of sight!",last:"Last life! Be sneaky.",fish:"Fish acquired! Delicious.",ready:"The cat flap is green and open. Run for it!",vase:"CRASH! The human heard that.",box:"A cardboard box! The perfect hiding place.",hide:"The human can't see inside the box.",winTitle:"Purrfect escape!",win:"Fish stolen, chaos delivered. The human is absolutely baffled.",loseTitle:"Caught red-pawed!",lose:"A small setback for a very ambitious cat. Try a different route.",tryAgain:"Try again",nextRoom:"Next room →",again:"Play again →",share:"Share your chaos ♡",shared:"Challenge link copied!",shareText:"I escaped in Pawsibly Innocent! Can you steal three fish without getting caught?",locked:"Earn {n} stars to unlock",dailyName:"Daily House Remix",dailySub:"A rotating daily puzzle with a fresh snack stash.",skinNames:["Marmalade","Mochi","Shadow","Peaches","Blueberry"]},
zh:{startHint:"点地板，小猫就会走",back:"← Morrow Wish 首页",eyebrow:"一只小猫，搞出天大的动静。",subtitle:"偷零食、躲主人，顺便把家里闹个天翻地覆。",missionLabel:"本关任务",snackLabel:"偷到的小鱼",scoreLabel:"得分",moveLabel:"步数",starLabel:"星星",roomLabel:"选择房间",closetLabel:"你的捣蛋小猫",skinHint:"每关可得 1–3 星，累计星星解锁新猫。",retry:"↻ 重玩",soundOn:"🔊 音效：开",soundOff:"🔇 音效：关",rulesKicker:"游戏规则 · 30 秒看懂",howTitle:"三步学会猫猫大捣蛋",howBody:"粉色区域是主人的视野。被发现会引来追逐，躲进纸箱就能摆脱视线。",ruleStep1Title:"① 点击地板移动",ruleStep1Text:"点地板或按方向键，让小猫走过去。",ruleStep2Title:"② 偷到三条小鱼",ruleStep2Text:"粉色是主人视野！被发现后及时躲藏。被抓三次，本关失败。",ruleStep3Title:"③ 从猫门逃走",ruleStep3Text:"偷够三条鱼后，粉色猫门会变绿，走到猫门即可逃脱。",ruleBonus:"🧶 按「扔毛球」（空格）后点地板引开主人。⏳ 点「原地等一回合」（电脑按句号）可消耗一步推进巡逻；主人看得见你时等待依然危险。点小猫（或 Shift+方向键）可跳扑，一回合跳 2 格，每偷到一条鱼回满。",tip:"<span><strong>①</strong> 点击地板移动</span><span><strong>②</strong> 收集 3 条小鱼</span><span><strong>③</strong> 走进解锁的猫门</span>",mission:"偷到三条鱼，猫门变绿后即可溜走。经过花瓶就能把它打翻，引开主人。",daily:"☼ 每日挑战",room:"房间",dailyRoom:"每日捣蛋",closed:"先偷够三条鱼！",blocked:"有东西挡住路啦！",caught:"被抓住了！扣一颗心。换条路线试试！",closeCall:"差点被抓！+40 分",bonusDone:"额外挑战完成！逃脱后加 150 分。",spotted:"被发现啦！快躲进纸箱！",last:"只剩一颗心了，轻手轻脚！",fish:"小鱼到手！好吃！",ready:"猫门变绿了！快溜！",vase:"哐当！主人听见了。",box:"纸箱！躲猫猫的好地方。",hide:"主人看不见纸箱里的猫。",winTitle:"完美开溜！",win:"小鱼到手，家里一团乱，主人还没回过神。",loseTitle:"当场抓包！",lose:"捣蛋事业暂时受挫。换条路线再试一次！",tryAgain:"再试一次",nextRoom:"下一间 →",again:"再玩一局 →",share:"分享战绩 ♡",shared:"挑战链接已复制！",shareText:"我在《猫猫绝对无辜！》成功偷鱼逃脱！来看看你能不能骗过主人。",locked:"累计 {n} 星解锁",dailyName:"每日猫猫大捣蛋",dailySub:"每日轮换挑战，小鱼藏在不同的位置。",skinNames:["橘子糖","糯米","小黑","蜜桃","蓝莓"]}
};
const fur=[["#f5b46d","#ce8952","#fff1cc",0],["#f5eeec","#c5a8a6","#fff",3],["#575065","#373347","#b5a9c4",7],["#f1a8ab","#c77590","#ffdfdb",12],["#a8b4df","#7b8ab7","#e5e7fe",18]];
const entryParams=new URLSearchParams(location.search),entryRoomRaw=Number(entryParams.get("room")),entryRoom=entryParams.has("room")&&Number.isInteger(entryRoomRaw)&&entryRoomRaw>=1&&entryRoomRaw<=16?entryRoomRaw-1:0,entryDaily=entryParams.get("daily")==="1",challengeGoal=Math.max(0,Math.min(9999999,Number(entryParams.get("beat"))||0));
const c=$("board"),ctx=c.getContext("2d"),today=new Date().toISOString().slice(0,10),dpr=Math.min(2,window.devicePixelRatio||1);
c.width=840*dpr;c.height=588*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);
let guideFont=16;
// Short landscape phones (pi-squat) drop the wall band so tiles stay >= 44 CSS px.
// The board is the public game's 840×588 canvas; its wall band is drawn over row 0 exactly as there (roomDecor).
const BAND=0;const CH=()=>588+BAND;
// Portrait phones draw the 10×7 room transposed (7 columns × 10 rows) so each tile is >= 44 CSS px.
// TR = transposed layout; MIR = the context is currently mirrored about the diagonal (world space).
let TR=false,MIR=false,tagFont=13,keyBoard=false;
const SW=()=>TR?588:840,SH=()=>TR?840:CH();
// Portal iframes (cg-embedded / cg-play) own their layout and keep the landscape board, and so does a player
// who steers with direction keys (big tap targets do not matter to them and arrows then match the screen).
function wantTall(){if(keyBoard)return false;const w=window.innerWidth||0,h=window.innerHeight||0,cl=document.documentElement?.classList;return w>0&&w<=600&&h>w*1.2&&!cl?.contains("cg-embedded")&&!cl?.contains("cg-play")}
function fitCanvasPixels(){queueMusicPlace();
 const tall=wantTall(),root=document.documentElement;if(tall!==TR){TR=tall;root.classList.toggle("pi-tall",TR);if(s)updateCoach()}
 const land=!!window.matchMedia?.("(orientation:landscape) and (min-width:500px) and (max-height:500px)")?.matches;
 root?.classList?.toggle("pi-touch",TR||land);
 // Short landscape: switch to the band-less compact HUD only when the normal one leaves tiles under 44 px.
 root?.classList?.remove("pi-squat");
 if(!TR&&land&&!root.classList.contains("cg-embedded")&&!root.classList.contains("cg-play")&&c.getBoundingClientRect().width/W<44){root.classList.add("pi-squat")}
 if(TR){
  // Cap the board by the height left under the HUD; use the compact HUD only when the normal one leaves tiles under 44 px;
  // drop the strategy card if the page would still scroll.
  const chrome=()=>Math.ceil((document.querySelector(".in-game-top")?.getBoundingClientRect().height||190)+14);
  root.classList.remove("pi-short");if((window.innerHeight-chrome())/10<44)root.classList.add("pi-short");
  root.style.setProperty("--pi-chrome",chrome()+"px");paintTip(true);
  root.classList.remove("pi-tight");if(root.scrollHeight>window.innerHeight+1)root.classList.add("pi-tight");
 }else{root?.classList?.remove("pi-tight");root?.classList?.remove("pi-short");paintTip(true)}
 const rect=c.getBoundingClientRect();
 const cssWidth=Number(rect?.width)||SW();
 guideFont=Math.min(38,Math.max(16,Math.round(11*SW()/cssWidth)));
 tagFont=Math.min(30,Math.max(13,Math.round(11*SW()/cssWidth)));
 const scale=Math.max(1,Math.min(2.5,cssWidth/SW()*(window.devicePixelRatio||1)));
 const w=Math.round(SW()*scale),h=Math.round(SH()*scale);
 if(c.width!==w||c.height!==h){c.width=w;c.height=h}
 ctx.setTransform(scale,0,0,scale,0,0);
}
const savedLang=()=>{try{return localStorage.getItem("morrowwish.language")}catch{return null}}; // the homepage/in-game choice, if lang.js did not run
let lang=(window.MorrowwishI18n?.get?.()||savedLang())==="en"?"en":"zh"; // bar C: only an explicit en is English; nothing known means zh, as the homepage
const SAVE_KEY="pawsibly-innocent-save-v1";
function freshSave(){return {unlocked:0,best:{},cat:0,souvenirs:{},stats:{fish:0,wins:0,lures:0,vases:0,nearMisses:0,ghostWins:0,dailyWins:0,combos:0},achievements:{},alibi:{},endings:{}}}
let save=freshSave();try{const s=JSON.parse(localStorage.getItem(SAVE_KEY)||"{}");if(s&&typeof s==="object"){save={...save,...s};save.best=s.best||{};save.souvenirs=s.souvenirs||{};}}catch{}
save.unlocked=Math.min(15,Math.max(0,Number(save.unlocked)||0));if(save.unlocked===7&&Number(save.best?.["room-7"]?.stars)>0){save.unlocked=8;if(save.last===7)save.last=8}save.cat=Math.max(0,Math.min(4,Number(save.cat)||0));
save.stats={fish:0,wins:0,lures:0,vases:0,nearMisses:0,ghostWins:0,dailyWins:0,combos:0,...(save.stats&&typeof save.stats==="object"?save.stats:{})};
save.achievements=save.achievements&&typeof save.achievements==="object"?save.achievements:{};
save.alibi=save.alibi&&typeof save.alibi==="object"?save.alibi:{};save.endings=save.endings&&typeof save.endings==="object"?save.endings:{};
const relicCount=()=>Object.keys(save.souvenirs).filter(k=>save.souvenirs[k]).length,day1RelicCount=()=>Object.keys(save.souvenirs).filter(k=>Number(k)<8&&save.souvenirs[k]).length;
const roomsWon=()=>Object.keys(save.best).filter(k=>/^room-[0-7]$/.test(k)&&Number(save.best[k]?.stars)>0).length;
let badgeTimer=null,badgeCollectTimer=null,badgeToastIds=[];
function badgeToast(names,ids=[]){
 const el=$("achievementToast");if(!el||!names.length)return;
 badgeToastIds=ids.slice();
 clearTimeout(badgeTimer);clearTimeout(badgeCollectTimer);
 el.classList.remove("collecting");
 el.style.setProperty("--badge-dx","0px");el.style.setProperty("--badge-dy","0px");
 el.hidden=false;refreshBadgeToast();
 badgeCollectTimer=setTimeout(()=>{
  const pocket=$("menuButton");
  if(!pocket||el.hidden)return;
  const source=el.getBoundingClientRect(),dest=pocket.getBoundingClientRect();
  el.style.setProperty("--badge-dx",(dest.left+dest.width/2-source.left-source.width/2)+"px");
  el.style.setProperty("--badge-dy",(dest.top+dest.height/2-source.top-source.height/2)+"px");
  el.classList.add("collecting");pocket.classList.remove("badge-received");
  void pocket.offsetWidth;pocket.classList.add("badge-received");
 },850);
 badgeTimer=setTimeout(()=>{el.hidden=true;el.classList.remove("collecting");badgeToastIds=[];$("menuButton")?.classList.remove("badge-received")},1470);
}
function refreshBadgeToast(){
 const el=$("achievementToast");if(!el||el.hidden||!badgeToastIds.length)return;
 const badges=badgeToastIds.map(id=>BADGES.find(b=>b.id===id)).filter(Boolean);
 if(badges.length===1){
  const badge=badges[0],zh=lang==="zh";
  // The badge is a real in-game reward, not an advertising subtitle.
  // Keep the original icon, name, and how it was earned together.
  el.textContent='';
  const icon=document.createElement("span");icon.className="award-icon";
  icon.textContent=badge.glyph;
  const info=document.createElement("span");info.className="award-copy";
  const label=document.createElement("span");label.className="award-label";
  label.textContent=zh?"🏅 成就解锁":"🏅 ACHIEVEMENT UNLOCKED";
  const title=document.createElement("strong");title.className="award-title";
  title.textContent=badge[zh?"zh":"en"];
  const desc=document.createElement("small");desc.className="award-desc";
  desc.textContent=badge[zh?"zhDesc":"enDesc"];
  info.appendChild(label);info.appendChild(title);info.appendChild(desc);
  el.appendChild(icon);el.appendChild(info);
 }else{
  el.textContent=lang==="zh"?"🏅 解锁了 "+badges.length+" 个新成就！":"🏅 "+badges.length+" achievements unlocked!";
 }
}
function checkBadges(quiet=false){
 const earned=[],earnedIds=[];
 for(const badge of BADGES)if(!save.achievements[badge.id]&&badge.ok()){
  save.achievements[badge.id]=true;earned.push(badge[lang==="zh"?"zh":"en"]);earnedIds.push(badge.id);
  if(!quiet)metric("cat_achievement_unlocked",{achievement:badge.id,level:s?.index+1||1});
 }
 if(earned.length){saveGame();if(!quiet){
  if(s&&Array.isArray(s.newBadges))s.newBadges.push(...earnedIds);
  if(!s||s.done){badgeToast(earned,earnedIds);audio("badge")}
 }}

}
function addStat(name,n=1){save.stats[name]=(Number(save.stats[name])||0)+n;saveGame();checkBadges()}
const YARN_LEGEND={
en:{ready:"🧶 Tap Toss yarn (or Space), then tap a floor tile to aim. The human walks toward the sound.",empty:"🧶 Walk onto a pink yarn ball to pick it up, then use the purple button above the board.",emptySide:"🧶 Walk onto a pink yarn ball to pick it up, then use the purple button left of the board.",legend:["🐟 Fish = collect 3","🧶 Yarn = lure human","📦 Box = hide","🤖 Vacuum = blocked","🚪 Pink = locked, green = exit"],tool:"🧶 Toss yarn (Space)",need:"🧶 Find yarn first",vision:"Pink = visible · Red = near the human · Avoid the labeled robot vacuum",quickReady:"1. Tap Toss yarn.  2. Tap an open floor tile to throw there.",quickAim:"Tap the destination tile. The human follows the sound.",quickChase:"The owner is walking to the yarn. Sneak past when they stop!",cancel:"✕ Cancel throw",aim:"🧶 Tap an open floor tile to choose the yarn landing spot. Keyboard: arrow keys, then Enter. Esc cancels.",badTarget:"Choose an open tile the human can reach.",quickEmpty:"Pick up the pink yarn ball on the floor to enable this button."},
zh:{ready:"🧶 点击「扔毛球」（电脑可按空格），再点地板决定落点，主人会循声走过去。",empty:"🧶 先让小猫走到地板上的粉色毛线球，捡到后再点击上方的紫色按钮。",emptySide:"🧶 先让小猫走到地板上的粉色毛线球，捡到后再点击棋盘左侧的紫色按钮。",legend:["🐟 小鱼＝收集三条","🧶 毛线＝引开主人","📦 纸箱＝躲藏","🤖 扫地机＝绕开","🚪 粉色猫门＝未开，绿色＝可逃走"],tool:"🧶 扔毛球（空格键）",need:"🧶 先捡毛球",vision:"粉色＝主人视野 · 红色＝距离很近 · 标有「扫地机」的格子不能进入",quickReady:"① 点击「扔毛球」 ② 点地板选择落点，引开主人。",quickAim:"点击想让毛球落下的空地板，主人会循声走过去。",quickChase:"主人正在走向毛球。等他停下，趁机从另一边溜走！",cancel:"✕ 取消投掷",aim:"🧶 点击空地板选择毛球落点。键盘：方向键选点，回车扔出，Esc 取消。",badTarget:"请选择主人能走到的空地板。",quickEmpty:"先走到地板上的粉色毛线球，捡起来才能扔。"}
};
const tr=k=>TX[lang][k]||k;
const EXTRA_WORDS={en:{yarn:"Yarn acquired — lure the human!",souvenir:"A secret keepsake! Finish the room to keep it.",milk:"Milk snack! +25 points.",light:"Lights off! Sneak through the shadows.",robot:"Robot vacuum ahead! Go around it — no heart lost.",noYarn:"Find a yarn ball first.",creak:"CREAK! The owner heard that floorboard.",wake:"The owner woke up! Stay sneaky.",finalAlert:"The owner is onto you! Escape!",routeWarning:"Careful! The owner is nearby. Pick your next step.",lured:"The human heard your yarn! Sneak away.",tool:"◉ Toss yarn",toolEmpty:"◉ Find yarn",bonus:"Secret keepsake",found:"Found",missing:"Not found",album:"Keepsakes",ability:["Starts with a yarn ball","Quieter paws: shorter sight range","Shadow stealth: extra cover in dim light","Vase master: longer distractions","Snack hunter: extra fish points"],finished:"Keepsake saved to your album!",vacuum:"The roaming vacuum is watching!",tip:"Pick up yarn and toss it to distract the human."},zh:{yarn:"拿到毛线球！可以引开主人了。",souvenir:"发现秘密纪念品！通关后就能收藏。",milk:"喝点牛奶！+25 分。",light:"灯关了！趁着昏暗偷偷溜走。",robot:"前面是扫地机器人！请绕路，不会扣生命。",noYarn:"先找到毛线球！",creak:"嘎吱！主人听到了地板的声音！",wake:"主人醒了！快躲起来。",finalAlert:"主人起疑了！快逃走！",routeWarning:"主人就在附近！下一步要小心。",lured:"主人被毛线球吸引了，快溜！",tool:"◉ 扔毛线球",toolEmpty:"◉ 寻找毛线球",bonus:"秘密纪念品",found:"已找到",missing:"未找到",album:"猫咪收藏",ability:["开局自带一个毛线球","脚步轻：主人视野更短","暗影潜行：关灯后更难被发现","花瓶专家：引开主人更久","零食猎手：偷鱼分数更多"],finished:"纪念品已经收入猫咪收藏！",vacuum:"扫地机器人正在巡逻！",tip:"捡起毛线球，投出去引开主人。"}};
const et=k=>EXTRA_WORDS[lang][k]||k;
const equal=(a,b)=>!!a&&!!b&&a.x===b.x&&a.y===b.y;
const key=p=>p.x+","+p.y;
const rnd=seed=>()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^(seed>>>15),1|seed);t=t+Math.imul(t^(t>>>7),61|t)^t;return ((t^(t>>>14))>>>0)/4294967296;};
const allStars=()=>Object.values(save.best).reduce((sum,v)=>sum+Math.min(3,Math.max(0,Number(v.stars)||0)),0);
function saveGame(){try{localStorage.setItem(SAVE_KEY,JSON.stringify(save))}catch{}}
function metric(name,p={}){if(name==='game_start'&&window.PawsiblyGamePixHosted)window.dispatchEvent(new Event('pawsibly-hosted-start'));window.arcadeMetric?.(name,p)}
let yarnCursor=null,stage=0,daily=false,s=null,route=[],movingTimer=null,msgTimer=null,currentToastKey=null,fx=[],entered=false,menuOpen=false,currentMenuTab="rooms",pausedYarn=false,aimingYarn=false,yarnPreview=null,yarnTargets=new Set(),yarnChaseTimer=null,pounceAim=false;
const reduceMotion=!!window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
// Every possible daily board has five independently replayed three-star solutions.
// Daily rotation covers all boards without an unverified procedural fallback.
const DAILY_LAYOUTS=Object.freeze([
 {"id":"r8-v1","room":7,"fish":[[6,6],[7,2],[5,6],[4,4]]},
 {"id":"r5-v1","room":4,"fish":[[7,4],[0,3],[1,4],[7,1]]},
 {"id":"r1-v1","room":0,"fish":[[2,3],[7,3],[7,5],[3,6]]},
 {"id":"r2-v1","room":1,"fish":[[9,2],[2,4],[6,5],[9,5]]},
 {"id":"r3-v1","room":2,"fish":[[8,0],[1,4],[4,5],[3,6]]},
 {"id":"r4-v1","room":3,"fish":[[3,0],[9,1],[5,4],[7,5]]},
 {"id":"r6-v1","room":5,"fish":[[2,0],[7,2],[2,5],[7,6]]},
 {"id":"r7-v1","room":6,"fish":[[4,0],[8,0],[3,5],[5,6]]},
 {"id":"r8-v2","room":7,"fish":[[2,1],[7,2],[5,6],[4,4]]},
 {"id":"r5-v2","room":4,"fish":[[1,2],[0,3],[1,4],[7,1]]},
 {"id":"r1-v2","room":0,"fish":[[3,3],[7,3],[7,5],[3,6]]},
 {"id":"r2-v2","room":1,"fish":[[2,2],[2,4],[6,5],[9,5]]},
 {"id":"r3-v2","room":2,"fish":[[1,3],[1,4],[4,5],[3,6]]},
 {"id":"r4-v2","room":3,"fish":[[2,1],[9,1],[5,4],[7,5]]},
 {"id":"r6-v2","room":5,"fish":[[2,2],[7,2],[2,5],[7,6]]},
 {"id":"r7-v2","room":6,"fish":[[4,0],[1,2],[3,5],[5,6]]},
 {"id":"r8-v3","room":7,"fish":[[3,1],[7,2],[5,6],[4,4]]},
 {"id":"r5-v3","room":4,"fish":[[0,2],[0,3],[1,4],[7,1]]},
 {"id":"r1-v3","room":0,"fish":[[4,3],[7,3],[7,5],[3,6]]},
 {"id":"r2-v3","room":1,"fish":[[2,3],[2,4],[6,5],[9,5]]},
 {"id":"r3-v3","room":2,"fish":[[2,4],[1,4],[4,5],[3,6]]},
 {"id":"r4-v3","room":3,"fish":[[3,1],[9,1],[5,4],[7,5]]},
 {"id":"r6-v3","room":5,"fish":[[2,4],[7,2],[2,5],[7,6]]},
 {"id":"r7-v3","room":6,"fish":[[4,0],[3,2],[3,5],[5,6]]}
]);
function dailyLayoutFor(date=today){
 const elapsed=Math.floor((Date.parse(date+"T00:00:00Z")-Date.UTC(2026,10,28))/86400000);
 const n=DAILY_LAYOUTS.length,cycle=Math.floor(elapsed/n);
 const slot=((elapsed%n)+n)%n,rotation=((cycle*5%n)+n)%n;
 return DAILY_LAYOUTS[(slot+rotation)%n];
}
function toastText(k){
 if(k==="leaf-rustle")return lang==="zh"?"沙沙！主人听见落叶响声，趁他转向改变路线。":"Rustle! The owner heard the leaves. Use the diversion to change routes.";
 if(k==="shadow-cover")return lang==="zh"?"进入月影！远处的主人看不见你。":"Moon shadow! The owner cannot see you from a distance.";
 if(k==="route-danger")return lang==="zh"?"停步保护：被发现了！点安全地板或纸箱躲开。":"Auto-walk paused: spotted! Tap a safe tile or hiding box.";
 if(k==="route-blocked")return lang==="zh"?"路线被挡住了。安全时等待一回合，或重新选路。":"Route blocked. Wait from a safe tile or choose another route.";
 if(k==="guardedFish")return lang==="zh"?"主人站在鱼上！在安全位置等待，或扔毛球引开。":"The human blocks this fish! Wait safely or lure them with yarn.";
 if(k==="vacuumFish")return lang==="zh"?"扫地机挡住鱼啦！点「原地等一回合」让它移动。":"The vacuum blocks this fish! Tap Wait to move it.";
 if(k==="bonus-completed")return lang==="zh"?"★ 额外任务完成！成功逃脱再得 150 分":"★ Bonus complete! Escape to claim +150";
  if(k==="pressure")return lang==="zh"?"主人开始加强巡逻！注意视野变大了。":"The human is on high alert! Watch their wider sight.";
  if(k==="heat")return lang==="zh"?"偷了两条鱼，主人开始留意小猫了！":"Two fish gone — the human is getting suspicious!";
  if(k==="caughtFish")return lang==="zh"?"被抓住了！扣一颗心，掉落最后偷到的一条鱼。":"Caught! −1 heart. You dropped your latest fish. Sneak back and recover it!";
  if(k==="trick-combo")return lang==="zh"?"🎭 声东击西！趁主人分心偷到鱼 +60":"🎭 Perfect distraction! Sneaky fish +60";
  if(k==="relic-named"){
  const relic=RELICS[s.index];return relic.glyph+" "+relic[lang==="zh"?"zh":"en"]+
    (s.relicWasSaved?(lang==="zh"?" · 已收藏，逃脱再得75分":" · Already collected; escape for +75"):(lang==="zh"?" · 逃脱后首次收藏并得75分":" · Escape to add to album and earn +75"));
 }
 return TX[lang][k]||EXTRA_WORDS[lang][k]||k;
}
function popup(k){
 currentToastKey=k;
 const el=$("toast");el.textContent=toastText(k);el.classList.add("on");paintTip();
 clearTimeout(msgTimer);msgTimer=setTimeout(()=>{el.classList.remove("on");el.textContent="";currentToastKey=null;paintTip()},1450);
}
function clearFlash(){if(currentToastKey===null)return;clearTimeout(msgTimer);currentToastKey=null;const el=$("toast");if(el){el.classList.remove("on");el.textContent=""}}
function refreshToasts(){
 if($("toast"))$("toast").textContent=currentToastKey!==null?toastText(currentToastKey):"";
 refreshBadgeToast();
}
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
function audio(type){if(!paw.play(type))window.MorrowwishAudio?.effect(type)}
function stopYarnChase(){
 if(yarnChaseTimer!==null){clearInterval(yarnChaseTimer);yarnChaseTimer=null}
 if(s)s.yarnAnimating=false;
}
function readRoom(){const dailyLayout=daily?dailyLayoutFor():null,index=dailyLayout?dailyLayout.room:stage,room=ROOMS[index],mi=room.mech??index,extras=EXTRAS[index],grid=room.rows.map(r=>r.split("")),fish=[],vases=[],boxes=[];let cat=null,human=null,door=null;
for(let y=0;y<H;y++)for(let x=0;x<W;x++){const t=grid[y][x];if(t==="C"){cat={x,y};grid[y][x]="."}if(t==="H"){human={x,y};grid[y][x]="."}if(t==="F"){fish.push({x,y});grid[y][x]="."}if(t==="V"){vases.push({x,y});grid[y][x]="."}if(t==="B"){boxes.push({x,y});grid[y][x]="."}if(t==="E")door={x,y}}
if(dailyLayout){fish.splice(0,fish.length,...dailyLayout.fish.map(([x,y])=>({x,y})));}
return{pounce:1,room,index,mi,leafTiles:room.leaves||(mi===5?GARDEN_LEAVES:null),coverTiles:room.cover||(mi===6?MIDNIGHT_COVER:null),creakAlways:room.creakAlways??mi===4,finale:room.finale??mi===7,fastVacuum:room.fastVacuum??(mi===2||mi===7),night:room.night??mi===6,extras,dailyLayoutId:dailyLayout?.id??null,routePause:null,routeTarget:null,routeStop:null,gardenRustles:new Set(),shadowVisits:new Set(),relicWasSaved:!!save.souvenirs[index],scene:SCENES[mi],yarnBall:P(extras.yarn),relic:P(extras.relic),light:P(extras.light),milk:P(extras.milk),vacuum:P(extras.robot),vacuumDir:1,itemsTaken:new Set(),yarn:save.cat===0?1:0,lightTurns:(room.night??mi===6)?8:0,hasRelic:false,blockedTarget:null,room,grid,cat:{...cat},start:{...cat},human:{...human},humanStart:{...human},door,fish,vases,boxes,got:0,taken:new Set(),fishHaul:[],broken:new Set(),lives:3,caughtCount:0,steps:0,score:0,patrol:0,noise:null,throwTrail:null,alert:0,lastSeen:null,guardMode:(room.nap??mi===3)?"sleep":"patrol",guardTarget:null,searchTurns:0,curiosityCooldown:0,reaction:"",reactionUntil:0,reactionAt:0,distractionTurns:0,yarnAnimating:false,yarnDestination:null,sleepTurns:(room.nap??mi===3)?(room.napTurns||9):0,creak:P(room.creak||CREAKY_TILES[index]),creakTriggered:false,finalAlert:false,pressure:false,started:false,done:false,winning:false,invincible:0,exposure:0,everSpotted:false,dangerActive:false,nearMisses:0,yarnThrows:0,dareAnnounced:false,outro:null,newBadges:[],newCats:[],spottedCount:0,startedAt:0,catFrom:{...cat},humanFrom:{...human},movedAt:0,humanMovedAt:0};}
function init(index=0,isDaily=false,forceTutorial=false){menuOpen=false;pausedYarn=false;if($("gameMenu"))$("gameMenu").hidden=true;clearTimeout(msgTimer);clearTimeout(badgeTimer);clearTimeout(badgeCollectTimer);if($("achievementToast")){$("achievementToast").hidden=true;$("achievementToast").classList.remove("collecting")}if($("resetConfirm"))$("resetConfirm").hidden=true;badgeToastIds=[];currentToastKey=null;stopYarnChase();if(movingTimer){clearInterval(movingTimer);movingTimer=null}route=[];fx=[];aimingYarn=false;pounceAim=false;yarnPreview=null;yarnTargets.clear();daily=isDaily;stage=index;s=readRoom();if(!daily&&save.last!==index){save.last=index;saveGame()}s.coachForced=!!forceTutorial&&!daily&&index===0;$("stage").classList.remove("yarn-aiming");$("stage").classList.remove("victory");$("stage").classList.remove("outro-active");if($("yarnAimBanner"))$("yarnAimBanner").hidden=true;$("overlay").hidden=true;$("toast").classList.remove("on");vipHook("roomStart");translateUI();syncUI();}
// Landscape phones put the yarn button in a column left of the board; desktop and portrait put it above. Measured, not guessed.
function toolBeside(){const t=$("tool")?.getBoundingClientRect?.(),b=c?.getBoundingClientRect?.();return !!(t&&b&&t.width>0&&t.right<=b.left+1)}
function translateUI(){
$("gameTitle").innerHTML=lang==="zh"?"猫猫绝对无辜！":"PAWSIBLY <span>INNOCENT!</span>";
$("studioByline").textContent=lang==="zh"?"出品 ♡":"presents ♡";
document.title=lang==="zh"?"猫猫绝对无辜！— Morrow Wish":"Pawsibly Innocent! — A Little Cat, A Lot of Trouble | Morrow Wish";localizeMenu();
const ids={back:"back",eyebrow:"eyebrow",subtitle:"subtitle",missionLabel:"missionLabel",snackLabel:"snackLabel",scoreLabel:"scoreLabel",moveLabel:"moveLabel",starLabel:"starLabel",roomLabel:"roomLabel",closetLabel:"closetLabel",skinHint:"skinHint",rulesKicker:"rulesKicker",howTitle:"howTitle",ruleStep1Title:"ruleStep1Title",ruleStep1Text:"ruleStep1Text",ruleStep2Title:"ruleStep2Title",ruleStep2Text:"ruleStep2Text",ruleStep3Title:"ruleStep3Title",ruleStep3Text:"ruleStep3Text",ruleBonus:"ruleBonus",mission:"mission"};for(const [id,k]of Object.entries(ids))$(id).textContent=tr(k);
 $("ruleStep2Text").textContent=lang==="zh"?"粉色是主人视野！连续暴露 "+(detectionLimit()+1)+" 步或碰到主人就会被抓。被抓三次，本关失败。":"Pink is the owner’s sight. "+(detectionLimit()+1)+" consecutive exposed turns or contact costs a heart. Three captures end the run.";
 if($("restartLabel"))$("restartLabel").textContent=lang==="zh"?"重玩":"Replay";
 if($("wait")){const tip=lang==="zh"?"等待一回合：猫不动，主人和扫地机继续巡逻（消耗一步）":"Wait a turn: cat stays still, patrol moves (costs a step)";$("wait").setAttribute("aria-label",tip);$("wait").title=tip}
 if($("waitLabel"))$("waitLabel").textContent=lang==="zh"?"等待 · 巡逻一步":"Wait · patrol moves";
 if($("restart")){const tip=lang==="zh"?"重玩选项：重玩本关或从头重玩游戏":"Replay options: retry this room or restart the whole game";$("restart").setAttribute("aria-label",tip);$("restart").title=tip;}
 if($("resetGameQuick")){const tip=lang==="zh"?"重玩游戏：清空全部游戏进度并从第一关重新开始（需要确认）":"Restart entire game: erase all progress and begin at Room 1 (confirmation required)";$("resetGameQuick").setAttribute("aria-label",tip);$("resetGameQuick").title=tip;}
$("howBody").textContent=tr("howBody");if(s)paintTip(true);else if($("visionTip"))$("visionTip").textContent=YARN_LEGEND[lang].vision;if($("yarnAimBanner"))$("yarnAimBanner").textContent=YARN_LEGEND[lang].aim;c.setAttribute("aria-label",lang==="zh"?"猫猫绝对无辜游戏。点击地板移动，收集三条鱼，猫门变绿后即可逃走。":"Cat stealth adventure. Tap a floor tile to move. Collect three fish to turn the cat flap green and escape.");if($("tool")){$("tool").classList.toggle("aiming",aimingYarn);$("tool").classList.toggle("teach-yarn",firstHeistAction()==="Y"&&!aimingYarn&&!s.yarnAnimating);toolLabel(...(aimingYarn?["✕ ",lang==="zh"?"取消投掷":"Cancel",""]:s.yarn>0?["🧶 ",lang==="zh"?"扔毛球 ":"Toss yarn ",String(s.yarn)]:["🧶 ",lang==="zh"?"无毛球":"No yarn",""]));$("tool").disabled=s.yarn===0||s.yarnAnimating}if($("yarnExplain"))$("yarnExplain").textContent=YARN_LEGEND[lang][s.yarn>0?"ready":toolBeside()?"emptySide":"empty"];if($("yarnQuickHint"))$("yarnQuickHint").textContent=YARN_LEGEND[lang][aimingYarn?"quickAim":s.yarnAnimating?"quickChase":s.yarn>0?"quickReady":"quickEmpty"];if($("collectionHint"))$("collectionHint").textContent=lang==="zh"?"每个房间都藏着一件纪念品，成功逃脱才能收藏。":"Each room hides a souvenir. Escape to add it to your album.";
 if($("starRuleHelp"))$("starRuleHelp").textContent=lang==="zh"?"★ 偷到 3 条鱼逃脱即通关  ·  ★★ 偷齐 4 条鱼或完成额外任务  ·  ★★★ 4 条鱼＋额外任务＋全程未被抓＋步数达标":"★ Escape with 3 fish  ·  ★★ Collect all 4 fish or complete the bonus quest  ·  ★★★ All 4 fish + bonus + no captures + efficient steps";if($("ability"))$("ability").textContent=et("ability")[save.cat];const total=allStars(),nextCat=fur.findIndex((f,i)=>i>0&&total<f[3]);if($("skinHint"))$("skinHint").textContent=nextCat<0?(lang==="zh"?"全部 5 只小猫已解锁！":"All 5 cats unlocked!"):(lang==="zh"?"累计 "+total+" 星 · 再得 "+(fur[nextCat][3]-total)+" 星解锁「"+TX.zh.skinNames[nextCat]+"」":total+" stars · "+(fur[nextCat][3]-total)+" more to unlock "+TX.en.skinNames[nextCat]);if($("tool"))$("tool").setAttribute("aria-label",aimingYarn?YARN_LEGEND[lang].cancel:YARN_LEGEND[lang].tool);$("sound").textContent=tr(window.MorrowwishAudio?.isEnabled?.()?"soundOn":"soundOff");
if($("stageHome")){
 const homeText=lang==="zh"?"返回主页":"Home";
 $("stageHomeLabel").textContent=homeText;
 $("stageHome").setAttribute("aria-label",lang==="zh"?"返回 Morrow Wish 主页":"Back to Morrow Wish home");
 $("stageHome").title=lang==="zh"?"返回主页":"Back to home";
}
$("roomNum").textContent=daily?tr("dailyRoom"):stage>=8?(lang==="zh"?"第二天 · ":"DAY 2 · ")+String(stage-7).padStart(2,"0")+" / 08":tr("room")+" "+String(stage+1).padStart(2,"0")+" / 08";
$("roomTag").textContent=daily?tr("dailyName"):s.room[lang==="zh"?"zh":"en"];
$("chapter").textContent=daily?tr("dailyName"):s.room[lang==="zh"?"zh":"en"];
$("chapterSub").textContent=daily?tr("dailySub"):s.room[lang==="zh"?"zhSub":"enSub"];
const lv=$("levels");lv.innerHTML="";ROOMS.forEach((r,i)=>{if(i===8){const h=document.createElement("span");h.className="act-label";h.textContent=(lang==="zh"?"第二天：主人起疑了":"Day 2: The owner is suspicious")+(day2Won()?(lang==="zh"?" · 线索 ":" · clues ")+alibiTotal():"");lv.appendChild(h)}const b=document.createElement("button");b.className="level-btn"+(i>=8?" day2":"");b.disabled=i>save.unlocked;b.textContent=i>=8?i-7:i+1;b.title=r[lang==="zh"?"zh":"en"];b.setAttribute("aria-current",String(!daily&&stage===i));b.onclick=()=>init(i,false);lv.appendChild(b)});
const dailyB=document.createElement("button");dailyB.className="level-btn daily";dailyB.textContent=tr("daily");dailyB.setAttribute("aria-current",String(daily));dailyB.onclick=()=>init(0,true);lv.appendChild(dailyB);
const shelf=$("souvenirShelf");if(shelf){shelf.innerHTML="";RELICS.forEach((relic,i)=>{const b=document.createElement("button");b.className="souvenir-stamp"+(save.souvenirs[i]?" found":"");b.disabled=i>save.unlocked;b.textContent=save.souvenirs[i]?relic.glyph:"?";b.type="button";b.title=(save.souvenirs[i]?relic[lang==="zh"?"zh":"en"]:"???")+" · "+roomName(i)+" · "+ROOMS[i][lang==="zh"?"zh":"en"];b.onclick=()=>init(i,false);shelf.appendChild(b)})}
const wd=$("wardrobe");wd.innerHTML="";fur.forEach((f,i)=>{const b=document.createElement("button");b.className="skin"+(save.cat===i?" active":"");const starLocked=allStars()<f[3],runLocked=s.started&&!s.done&&save.cat!==i;b.disabled=starLocked||runLocked;b.style.background="#fff5f1";b.style.setProperty("--cat-fur",f[0]);b.style.setProperty("--cat-detail",f[1]);b.innerHTML='<span class="cat-portrait"><b>•ᴗ•</b></span>';b.title=TX[lang].skinNames[i]+(starLocked?" · "+tr("locked").replace("{n}",f[3]):runLocked?(lang==="zh"?" · 完成本局或重玩后换猫":" · Finish or retry to change cats"):"");b.setAttribute("aria-label",b.title);b.onclick=()=>{if(s.started&&!s.done||allStars()<f[3])return;save.cat=i;saveGame();if(!s.started)s.yarn=i===0?1:0;translateUI();syncUI();audio("meow")};if(b.disabled){const span=document.createElement("span");span.className="lock";span.textContent="🔒";b.appendChild(span)}wd.appendChild(b)});
}
let collectionPaintKey="";
function renderCollections(){
 const signature=lang+"|"+RELICS.map((_,i)=>save.souvenirs[i]?"1":"0").join("")+"|"+
  BADGES.map(b=>save.achievements[b.id]?"1":"0").join("")+"|"+(s?.hasRelic?s.index:"none")+"|"+Object.keys(save.endings).sort().join();
 if(signature===collectionPaintKey)return;
 collectionPaintKey=signature;
 const count=relicCount(),earned=BADGES.filter(b=>save.achievements[b.id]).length;
 const gallery=$("relicGallery"),grid=$("achievementsGrid");
 
 if($("relicSummary"))$("relicSummary").textContent=(lang==="zh"?"查看纪念品":"Souvenir album")+" · "+count+"/"+RELICS.length;
 if($("achievementSummary"))$("achievementSummary").textContent=(lang==="zh"?"查看成就徽章":"Achievement badges")+" · "+earned+"/"+BADGES.length;
 if(gallery)gallery.innerHTML=RELICS.map((item,i)=>{
  const unlocked=!!save.souvenirs[i],pending=s?.hasRelic&&s.index===i&&!unlocked;
  return '<div class="relic-card '+(unlocked?'':'locked')+'"><span class="glyph">'+(unlocked||pending?item.glyph:"🔒")+'</span><span><strong>'+(unlocked||pending?item[lang==="zh"?"zh":"en"]:"???")+'</strong><small>'+(unlocked?(item[lang==="zh"?"zhDesc":"enDesc"]+(lang==="zh"?" · 已收藏":" · Collected")):(pending?(lang==="zh"?"本局找到，待逃脱保存":"Found now; escape to save"):roomName(i)+(lang==="zh"?" · 尚未收藏":" · not found")))+'</small></span></div>';
 }).join("")+ENDINGS.map(e=>{const got=!!save.endings[e.id];return '<div class="relic-card ending-card '+(got?'':'locked')+'"><span class="glyph">'+(got?e.glyph:"🔒")+'</span><span><strong>'+(lang==="zh"?"结局 · ":"Ending · ")+(got?e[lang==="zh"?"zh":"en"]:"???")+'</strong><small>'+(got?e[lang==="zh"?"zhDesc":"enDesc"]:(lang==="zh"?"通关第二天解锁":"Finish Day 2 to unlock"))+'</small></span></div>'}).join("");
 const chipbar=$("badgeHighlights");
 if(chipbar){
  const owned=BADGES.filter(b=>save.achievements[b.id]),upcoming=BADGES.filter(b=>!save.achievements[b.id]);
  const preview=owned.slice(-3);while(preview.length<3&&upcoming.length)preview.push(upcoming.shift());
  chipbar.innerHTML=preview.map(b=>'<span class="badge-chip '+(save.achievements[b.id]?'':'locked')+'" title="'+b[lang==="zh"?"zhDesc":"enDesc"]+'">'+(save.achievements[b.id]?b.glyph:"🔒")+' '+b[lang==="zh"?"zh":"en"]+'</span>').join("");
 }
 if(grid)grid.innerHTML=BADGES.map(b=>{
  const got=!!save.achievements[b.id];return '<div class="achievement-card '+(got?'':'locked')+'"><span class="glyph">'+(got?b.glyph:"🔒")+'</span><span><strong>'+b[lang==="zh"?"zh":"en"]+'</strong><small>'+b[lang==="zh"?"zhDesc":"enDesc"]+(got?(lang==="zh"?" · 已获得":" · Unlocked"):"")+'</small></span></div>';
 }).join("");
}
function guardLabel(){
 const mode=s?.guardMode||"patrol",zh=lang==="zh";
 const modes={patrol:zh?"巡逻中 · 没发现猫":"Patrolling · cat unseen",curious:zh?"听到脚步 · 去刚才的位置查看":"Heard footsteps · checking last tile",investigate:zh?"调查响声 · 正走向声源":"Investigating · heading to the noise",chase:zh?"发现小猫！正在追赶":"Cat spotted! Giving chase",search:zh?"找猫中 · 搜索最后出现的位置":"Searching · last seen location",distracted:zh?"被毛球吸引 · 还剩 "+s.distractionTurns+" 步":"Distracted by yarn · "+s.distractionTurns+" moves left",sleep:zh?"睡着了 · 轻轻走":"Asleep · tread softly"};
 const vipMode=vipHook("guardLabel",mode);if(vipMode)modes[mode]=vipMode;
 return (modes[mode]||modes.patrol)+(pounceAllowed()?(zh?" · 可跳扑":" · Pounce ready"):"");
}
function dareDone(){
 if(!s)return false;
 switch(DARES[s.index].kind){
 case "vase":return s.broken.size>0;
 case "allfish":return s.got===s.fish.length;
 case "relic":return s.hasRelic;
 case "yarn":return s.yarnThrows>0;
 case "ghost":return s.winning&&!s.everSpotted;
 case "leaf":return s.gardenRustles.size>0;
 case "shadow":return s.shadowVisits.size>=2;
 default:return false;
 }
}
function dareProgress(){
 if(!s)return {value:0,total:1,label:"0/1"};
 const kind=DARES[s.index].kind;
 if(kind==="allfish")return {value:s.got,total:s.fish.length,label:s.got+"/"+s.fish.length};
 if(kind==="vase")return {value:Math.min(s.broken.size,1),total:1,label:(s.broken.size>0?1:0)+"/1"};
 if(kind==="relic")return {value:Number(s.hasRelic),total:1,label:(s.hasRelic?1:0)+"/1"};
 if(kind==="yarn")return {value:Number(s.yarnThrows>0),total:1,label:(s.yarnThrows>0?1:0)+"/1"};
 if(kind==="leaf")return {value:Math.min(1,s.gardenRustles.size),total:1,label:Math.min(1,s.gardenRustles.size)+"/1"};
 if(kind==="shadow")return {value:Math.min(2,s.shadowVisits.size),total:2,label:Math.min(2,s.shadowVisits.size)+"/2"};
 if(kind==="ghost")return {value:Number(s.winning&&!s.everSpotted),total:1,
  label:s.everSpotted?(lang==="zh"?"本局已暴露":"Spotted"):(s.winning?"1/1":(lang==="zh"?"保持潜行":"Stay unseen"))};
 return {value:0,total:1,label:"0/1"};
}
function updateDare(){
 if(!s)return;
 const done=dareDone(),dare=DARES[s.index],el=$("bonusDare"),quick=$("bonusQuick"),progress=dareProgress();
 const prefix=lang==="zh"?"额外任务":"BONUS QUEST";
 if(el){el.textContent=(done?"✓ ":"☆ ")+prefix+" · "+dare[lang]+" · "+progress.label;el.classList.toggle("complete",done)}
 if(quick){
  quick.classList.toggle("complete",done);
  quick.setAttribute("aria-label",(done?"✓ ":"★ ")+prefix+" · "+dare[lang]+" · "+progress.label);
  quick.title=prefix+" · "+dare[lang]+" · "+progress.label;
  if($("bonusQuickText"))$("bonusQuickText").textContent=(done?"✓ ":lang==="zh"?"额外 · ":"Bonus · ")+dare[lang];
  if($("bonusQuickProgress"))$("bonusQuickProgress").textContent=done?"+150":progress.label;
 }
 if(done&&!s.dareAnnounced){
  s.dareAnnounced=true;
  metric("cat_dare_completed",{level:s.index+1,kind:dare.kind});
  if(!s.done){throwStars(s.cat,"#ffd78a");audio("bonus");popup("bonus-completed")}
 }
}
function renderNewCatUnlocks(){
 const panel=$("catUnlocks");if(!panel)return;
 const newly=s?.winning&&Array.isArray(s.newCats)?s.newCats:[];
 panel.hidden=newly.length===0;
 if(!newly.length){panel.innerHTML="";return}
 const zh=lang==="zh";
 panel.innerHTML='<h3 class="new-cats-title">'+(zh?"新伙伴解锁！":"New cats unlocked!")+'</h3>'+
  newly.map(i=>{
   const name=TX[lang].skinNames[i],f=fur[i],equipped=save.cat===i;
   return '<div class="new-cat-row"><span class="new-cat-face" style="--cat-fur:'+f[0]+';--cat-detail:'+f[1]+'"><span class="cat-portrait"><b>•ᴗ•</b></span></span>'+
    '<span class="new-cat-copy"><strong>'+name+'</strong><small>'+et("ability")[i]+'</small></span>'+
    '<button type="button" class="new-cat-equip" data-equip-cat="'+i+'"'+(equipped?' disabled':'')+'>'+
    (equipped?(zh?"已换上":"Equipped"):(zh?"换上这只猫":"Equip cat"))+'</button></div>';
  }).join("");
}
function resultLoot(){
 if(!s)return "";
 const parts=[];
 if(s.winning&&s.hasRelic)parts.push(RELICS[s.index].glyph+" "+RELICS[s.index][lang==="zh"?"zh":"en"]+(s.relicWasSaved?(lang==="zh"?" · 已收藏，本局 +75":" · Previously collected, +75 this run"):(lang==="zh"?" · 新收藏 +75":" · New album item +75")));
 if(s.newBadges?.length){
  const names=s.newBadges.map(id=>BADGES.find(b=>b.id===id)?.[lang==="zh"?"zh":"en"]).filter(Boolean);
  if(names.length)parts.push("🏅 "+(lang==="zh"?"新成就：":"Achievements: ")+names.join(" / "));
 }
 if(s.winning&&s.ending){const e=ENDINGS.find(x=>x.id===s.ending);parts.push("📜 "+(s.newEnding?(lang==="zh"?"新结局：":"New ending: "):(lang==="zh"?"结局：":"Ending: "))+e[lang==="zh"?"zh":"en"])}
 return parts.join("   ·   ");
}
function resultStarGuide(){
 if(!s.winning)return "";
 const missing=[];
 if(s.got<s.fish.length)missing.push(lang==="zh"?"还差 "+(s.fish.length-s.got)+" 条鱼":"Missing "+(s.fish.length-s.got)+" fish");
 if(!dareDone())missing.push(lang==="zh"?"额外任务未完成":"Bonus quest not completed");
 if(s.caughtCount>0)missing.push(lang==="zh"?"本局被抓过":"Caught during this run");
 if(s.steps>s.room.goal+4)missing.push(lang==="zh"?"步数超出三星标准":"Over the 3-star step target");
 if(s.nearMisses>=2)missing.push(lang==="zh"?"被发现次数过多":"Too many close calls");
 return missing.length?(lang==="zh"?"冲击三星还需：":"For 3 stars: ")+missing.join(" · ")
  :(lang==="zh"?"三星完成：偷齐 4 条鱼、额外任务、未被抓、步数达标！":"Perfect heist: every fish, bonus quest, no captures, efficient steps!");
}
function resultLine(){
 const bonus=s.winning?(dareDone()?(lang==="zh"?" · 额外挑战 ✓ +150":" · BONUS ✓ +150"):(lang==="zh"?" · 额外挑战未完成":" · Bonus missed")):"";
 const target=challengeGoal&&((daily&&entryDaily)||(!daily&&stage===entryRoom))?(lang==="zh"?" · 好友目标 "+challengeGoal+(s.score>challengeGoal?" ✓":""):" · Beat "+challengeGoal+(s.score>challengeGoal?" ✓":"")):"";
 return (lang==="zh"?"得分 ":"Score ")+s.score+" · "+(lang==="zh"?"步数 ":"Steps ")+s.steps+(s.hasRelic?" · "+et("bonus")+" ✓":"")+bonus+target;
}
const STRATEGIES=[
 {en:"Learn by doing",zh:"学会潜行",enText:"Collect 3 fish to turn the pink cat flap green, then walk to it to escape.",zhText:"偷够三条鱼后，粉色猫门会变绿，走到猫门即可逃脱。"},
 {en:"Choose your haul",zh:"选择偷鱼路线",enText:"The fourth fish is optional. Take the shorter escape or risk a bigger haul.",zhText:"第四条鱼可选：稳妥开溜，或冒险偷齐四条。"},
 {en:"Watch the vacuum",zh:"观察扫地机",enText:"The vacuum moves with your turns. Wait safely when it blocks your path.",zhText:"扫地机随回合移动。挡路时在安全处等待。"},
 {en:"Race the nap",zh:"趁主人午睡",enText:"The owner wakes after nine turns or when a loud noise happens.",zhText:"九回合后主人醒来，响声也会提前惊醒主人。"},
 {en:"Quiet library",zh:"安静的图书馆",enText:"Amber floor creaks. Use furniture to break the line of sight.",zhText:"橙色地板会响，利用书架挡住主人视线。"},
 {en:"Garden detour",zh:"花园绕路",enText:"Leaf piles make noise. Rustle one to redirect the owner, or take the quiet outer route.",zhText:"落叶堆会发出响声。踩响一处引开主人，或沿外侧安静路线绕行。"},
 {en:"Midnight cover",zh:"午夜阴影",enText:"Move between two different moon shadows for the bonus. The owner can still see an adjacent cat.",zhText:"利用两处不同的月影掩护可完成额外任务；主人贴近时仍会发现你。"},
 {en:"The final chase",zh:"最后的大追逐",enText:"Three fish raise the alarm. Plan your exit before the third pickup.",zhText:"偷到第三条鱼就会触发警戒。先规划好撤离路线。"}];
/*ACT2*/
// Day 2 rooms combine the mechanics learned on day 1. mech picks the difficulty tier and default mechanics.
const ACT2=[
 {room:{act:2,mech:1,en:"Morning Roll Call",zh:"清晨点名",enSub:"The owner counts the fish every morning. Steal them anyway.",zhSub:"主人每天早上都要数一遍鱼。照偷不误。",goal:33,patrol:[[8,1],[8,2],[5,2],[5,4]],rows:["....F.....",".C...S..H.","...V......","..##..##..",".F......F.","...B..S...","......F..E"]},
  extras:{yarn:[2,5],relic:[9,0],milk:[0,6],robot:[3,6]},dare:{kind:"yarn",en:"Distract the human with yarn",zh:"用毛线球引开主人"},
  relic:{glyph:"📋",en:"Fish checklist",zh:"数鱼清单",enDesc:"Four fish listed. Zero fish found.",zhDesc:"清单上写着四条鱼，现在一条也没有。"},
  reward:{en:"The roll call ended in confusion. Every fish was absent.",zh:"点名结束：所有小鱼都缺席了。"},
  tip:{en:"Day 2 review",zh:"第二天热身",enText:"The owner is wary now. Lure them away with yarn before you sweep the fish.",zhText:"主人已经起疑了。先用毛球把他引开，再把鱼一扫而空。"}},
 {room:{act:2,mech:2,creak:[4,3],en:"Sock Tribunal",zh:"袜子审判庭",enSub:"The vacuum is a witness. A creaky floor is a liar.",zhSub:"扫地机是证人，嘎吱地板是告密者。",goal:32,patrol:[[7,2],[7,5],[9,5],[9,2]],rows:["..F.......",".C...B..F.","...S...H..",".V......##","...##.F...",".F....S...",".........E"]},
  extras:{yarn:[0,4],relic:[8,6],light:[4,0],robot:[5,6]},dare:{kind:"relic",en:"Find the secret keepsake",zh:"找到隐藏的纪念品"},
  relic:{glyph:"🧺",en:"Evidence basket",zh:"证物篮",enDesc:"Contains one sock and plenty of reasonable doubt.",zhDesc:"里面有一只袜子，和许多合理怀疑。"},
  reward:{en:"The sock case was dismissed for lack of evidence.",zh:"袜子案因证据不足被驳回。"},
  tip:{en:"Vacuum and creak",zh:"扫地机加嘎吱板",enText:"The vacuum moves every turn and the amber tile creaks once. Time both.",zhText:"扫地机每回合都动，橙色地板会响一次。两个都要算准时机。"}},
 {room:{act:2,mech:3,leaves:[[3,2],[5,4],[7,4],[2,6]],en:"Garden Siesta",zh:"花园午睡",enSub:"The owner naps among the leaves. One rustle wakes them.",zhSub:"主人在落叶堆边午睡，一声沙沙就会醒。",goal:26,patrol:[[6,2],[8,2],[8,4],[6,4]],rows:["...F......",".C..S...F.","......H...","..B..##...",".F........","...V..S.F.",".........E"]},
  extras:{yarn:[0,3],relic:[9,0],milk:[4,6],light:[9,3]},dare:{kind:"ghost",en:"Escape without being spotted",zh:"全程不被主人发现"},
  relic:{glyph:"🍂",en:"Pressed leaf",zh:"压花书签",enDesc:"Silent proof that the cat walked very, very carefully.",zhDesc:"一片安静的证据：小猫走得非常非常小心。"},
  reward:{en:"The owner woke up refreshed. The fish did not.",zh:"主人睡得很香，小鱼可就没那么幸运了。"},
  tip:{en:"Nap and leaves",zh:"午睡加落叶",enText:"Stepping on leaves makes noise and wakes the owner early. Take the quiet tiles.",zhText:"踩到落叶会发出声音，把主人提前吵醒。走安静的格子。"}},
 {room:{act:2,mech:5,creak:[6,1],creakAlways:true,leaves:[[3,1],[5,3],[1,5],[8,6]],en:"Creaky Greenhouse",zh:"嘎吱温室",enSub:"Leaves rustle and one floorboard never stops creaking.",zhSub:"落叶沙沙响，还有一块地板永远在嘎吱叫。",goal:25,patrol:[[7,2],[9,2],[9,5],[7,5]],rows:[".F........",".C...S....","....F..H..","..#....#..","..#.B..#F.","......F...","...V.....E"]},
  extras:{yarn:[0,6],relic:[9,0],milk:[4,0],robot:[5,5]},dare:{kind:"leaf",en:"Rustle a leaf pile",zh:"踩响一处落叶堆"},
  relic:{glyph:"🌵",en:"Tiny cactus",zh:"迷你仙人掌",enDesc:"Prickly, like the owner's mood today.",zhDesc:"扎手，就像主人今天的心情。"},
  reward:{en:"The greenhouse is quieter now. Suspiciously quiet.",zh:"温室安静下来了，安静得有点可疑。"},
  tip:{en:"Noise on purpose",zh:"故意弄出声音",enText:"Rustle a leaf pile to pull the owner one way, then slip past on the other side.",zhText:"踩响落叶把主人引到一边，再从另一边溜过去。"}},
 {room:{act:2,mech:6,creak:[4,4],creakAlways:true,cover:[[2,2],[4,1],[5,4],[7,4],[4,6]],en:"Moonlit Library",zh:"月光图书馆",enSub:"Moon shadows hide you. The amber floorboard still squeaks.",zhSub:"月影能藏身，可那块橙色地板还是会吱吱叫。",goal:37,patrol:[[6,2],[8,2],[8,5],[6,5]],rows:["...F....F.",".C.#......","...#..H...","...V..##..","..B.......",".F.....S..","......F..E"]},
  extras:{yarn:[0,3],relic:[9,1],light:[9,4]},dare:{kind:"shadow",en:"Use 2 different moon shadows",zh:"利用两处不同的月影掩护"},
  relic:{glyph:"🕯️",en:"Reading candle",zh:"读书蜡烛",enDesc:"Borrowed for research. The research was fish.",zhDesc:"借来做研究的。研究课题是小鱼。"},
  reward:{en:"Someone shelved the cookbook under 'fish, missing'.",zh:"有人把菜谱放进了“小鱼·失踪”那一格。"},
  tip:{en:"Shadow hopping",zh:"月影跳格",enText:"Move between moon shadows. The owner still sees a cat right beside them.",zhText:"在月影之间移动。主人身边的格子照样能看见猫。"}},
 {room:{act:2,mech:4,creak:[5,2],fastVacuum:true,en:"Vacuum Maze",zh:"扫地机迷宫",enSub:"A hyperactive vacuum and a squeaky floor guard the hallway.",zhSub:"一台停不下来的扫地机和一块吱吱地板守着走廊。",goal:30,patrol:[[6,3],[7,2],[7,4],[5,4]],rows:["....F.....",".C..##..F.","...V......",".##...H.#.","....B.....",".F..##..F.",".........E"]},
  extras:{yarn:[2,4],relic:[9,0],milk:[0,6],robot:[5,6]},dare:{kind:"vase",en:"Knock over a vase",zh:"打翻一个花瓶"},
  relic:{glyph:"🔩",en:"Vacuum bolt",zh:"扫地机螺丝",enDesc:"It was loose anyway. Probably.",zhDesc:"它本来就松了。大概吧。"},
  reward:{en:"The vacuum is blamed for everything. Good.",zh:"所有锅都甩给扫地机了。很好。"},
  tip:{en:"Rush hour",zh:"高峰时段",enText:"The vacuum moves every turn here. A broken vase pulls the owner off the corridor.",zhText:"这里的扫地机每回合都动。打翻花瓶能把主人从走廊引开。"}},
 {room:{act:2,mech:6,nap:true,cover:[[1,2],[3,4],[6,1],[7,5],[8,3]],en:"Midnight Snore",zh:"深夜鼾声",enSub:"The owner dozes off at midnight. Keep it that way.",zhSub:"主人半夜打起了瞌睡。别把他吵醒。",goal:37,patrol:[[4,2],[7,2],[7,5],[4,4]],rows:["..F.......",".C...S..F.","....H.....","..##...V..",".F....B...","....S.....","......F..E"]},
  extras:{yarn:[3,0],relic:[9,2],light:[0,6],robot:[9,4]},dare:{kind:"yarn",en:"Distract the human with yarn",zh:"用毛线球引开主人"},
  relic:{glyph:"🎧",en:"Lost earplug",zh:"走丢的耳塞",enDesc:"Explains a lot about last night.",zhDesc:"这下昨晚的事都说得通了。"},
  reward:{en:"The owner dreamt of fish. The cat ate them.",zh:"主人梦见了小鱼，小猫把它们吃掉了。"},
  tip:{en:"Night and nap",zh:"夜晚加午睡",enText:"Shadows hide you while the owner sleeps. Any loud noise wakes them at once.",zhText:"主人睡着时月影能藏身。任何响声都会立刻把他吵醒。"}},
 {room:{act:2,mech:7,leaves:[[3,2],[6,4],[4,6]],cover:[[2,4],[6,1],[7,3],[8,6]],en:"The Final Alibi",zh:"最终不在场证明",enSub:"Last room of day two. Every clue you leave tonight decides the verdict.",zhSub:"第二天的最后一间。今晚留下的每条线索都会影响最后的判决。",goal:34,patrol:[[8,2],[9,2],[9,4],[8,4]],rows:["....F.....",".C...S..F.","..V.....H.",".##..#....","...B...#..",".F....S.F.",".........E"]},
  extras:{yarn:[0,4],relic:[3,0],milk:[0,6],robot:[5,6]},dare:{kind:"relic",en:"Find the secret keepsake",zh:"找到隐藏的纪念品"},
  relic:{glyph:"⚖️",en:"Tiny gavel",zh:"迷你法槌",enDesc:"The cat now runs the court.",zhDesc:"从今天起，法庭由小猫主持。"},
  reward:{en:"Two days of chaos. The verdict is in.",zh:"两天的大捣蛋，判决出来了。"},
  tip:{en:"The final verdict",zh:"最后的判决",enText:"Three fish raise the alarm again. Fewer clues across day two means a better ending.",zhText:"偷到第三条鱼又会拉响警报。第二天留下的线索越少，结局越好。"}}
];
/*/ACT2*/
for(const d of ACT2){ROOMS.push(d.room);EXTRAS.push(d.extras);DARES.push(d.dare);RELICS.push(d.relic);ROOM_REWARDS.en.push(d.reward.en);ROOM_REWARDS.zh.push(d.reward.zh);STRATEGIES.push(d.tip)}
// Day 2 verdict: clues left by the best clear of each Day 2 room (spotted + vases + 2 per capture).
const ENDINGS=[
 {id:"innocent",glyph:"😇",max:4,en:"Absolutely Innocent",zh:"绝对无辜",enDesc:"Two days, sixteen rooms, zero proof. The owner apologises to the cat.",zhDesc:"两天十六间房，一点证据都没有。主人反过来向小猫道歉。"},
 {id:"cute",glyph:"😼",max:12,en:"Suspicious but Cute",zh:"可疑但可爱",enDesc:"Pawprints, fur and a broken vase. Then the cat purred. Case closed.",zhDesc:"爪印、猫毛和碎花瓶都找到了。然后小猫呼噜了一声，此案了结。"},
 {id:"caught",glyph:"🙀",max:Infinity,en:"Caught Red-Pawed",zh:"当场抓获",enDesc:"The evidence wall is full. The cat is grounded... until dinner.",zhDesc:"证据墙贴满了。小猫被禁足……禁到晚饭为止。"}
];
BADGES.push(
 {id:"day2-first",glyph:"🔎",en:"The suspicion begins",zh:"嫌疑开始了",enDesc:"Clear a Day 2 room",zhDesc:"通关任意一间第二天的房间",ok:()=>day2Won()>=1},
 {id:"no-clues",glyph:"🧤",en:"Not a single clue",zh:"一点线索都没留",enDesc:"Clear a Day 2 room without leaving a clue",zhDesc:"通关第二天的房间且没留下任何线索",ok:()=>Object.values(save.alibi).some(v=>v===0)},
 {id:"day2-all",glyph:"📅",en:"Two-day alibi",zh:"两天的不在场证明",enDesc:"Clear all 8 Day 2 rooms",zhDesc:"通关第二天全部八间房",ok:()=>day2Won()>=8},
 {id:"ending-innocent",glyph:"😇",en:"Truly innocent",zh:"真的绝对无辜",enDesc:"Earn the Absolutely Innocent ending",zhDesc:"达成“绝对无辜”结局",ok:()=>!!save.endings.innocent}
);
function day2Won(){return Object.keys(save.best).filter(k=>/^room-(8|9|1[0-5])$/.test(k)&&Number(save.best[k]?.stars)>0).length}
function runClues(){return (s.spottedCount||0)+s.broken.size+2*s.caughtCount}
function alibiTotal(){let t=0;for(let i=8;i<16;i++)if(Number.isFinite(save.alibi[i]))t+=save.alibi[i];return t}
function actEnd(){return !daily&&(s.index===7||s.index===15)}
function roomName(i){return i<8?(lang==="zh"?"第 "+(i+1)+" 关":"Room "+(i+1)):(lang==="zh"?"第二天第 "+(i-7)+" 关":"Day 2 · Room "+(i-7))}
let strategyKey="";
// Portrait hint bars have a fixed height; step the font down (then allow a 4th line) until the current hint fits.
const hintFits=e=>{if(e.scrollHeight>e.clientHeight+1)return false;if(!document.documentElement.classList.contains("pi-squat"))return true;const a=document.querySelector(".in-game-actions")?.getBoundingClientRect(),t=document.querySelector(".in-game-top")?.getBoundingClientRect();return !a||!t||(a.right<=t.right+1&&a.bottom<=t.bottom+1)};
function fitHint(){const e=$("visionTip"),cl=document.documentElement?.classList;if(!e?.style?.removeProperty||!cl)return true;for(const k of ["font-size","line-height","-webkit-line-clamp"])e.style.removeProperty(k);if(!cl.contains("pi-tall")&&!cl.contains("pi-squat"))return true;
 for(const [f,lh,n] of cl.contains("pi-squat")?[[12,1.2,7],[11,1.2,8],[10,1.15,9]]:cl.contains("pi-short")?[[11,1.2,3],[10.5,1.2,3],[10,1.05,4]]:[[13,1.3,3],[12,1.3,3],[11,1.25,4]]){if(hintFits(e))return true;e.style.setProperty("font-size",f+"px","important");e.style.setProperty("line-height",String(lh),"important");e.style.setProperty("-webkit-line-clamp",String(n),"important")}return hintFits(e)}
if(window.MutationObserver&&$("visionTip"))new MutationObserver(fitHint).observe($("visionTip"),{childList:true,characterData:true,subtree:true});
// Yarn button text as icon + word + count; the compact portrait HUD hides the word.
function toolLabel(icon,word,count){const t=$("tool");if(!t)return;if(!t.replaceChildren||!document.createElement){t.textContent=icon+word+count;return}const w=document.createElement("span");w.className="tool-word";w.textContent=word;t.replaceChildren(icon,w,count)}
function updateRoomStrategy(){if(!s)return;queueMusicPlace();{const art=daily?null:ROOM_ART[s.index],el=$("roomArt");if(el){if(!art){el.hidden=true;el.removeAttribute?.("src")}else if(el.getAttribute("src")!==art){el.hidden=true;el.onload=()=>{el.hidden=false};el.onerror=()=>{el.hidden=true};el.src=art}}}if(TR&&strategyKey!==s.index+lang){strategyKey=s.index+lang;setTimeout(fitCanvasPixels,0)}const zh=lang==="zh",tip=STRATEGIES[s.index];if($("strategyTitle"))$("strategyTitle").textContent=(zh?"本关技巧 · ":"Room trick · ")+tip[lang];if($("strategyText"))$("strategyText").textContent=tip[zh?"zhText":"enText"];if($("strategyProgress"))$("strategyProgress").textContent=(zh?"目标：":"Goal: ")+s.got+"/"+NEED+(zh?" 条鱼 · ":" fish · ")+(s.got>=NEED?(zh?"猫门已开":"Exit open"):(zh?"猫门未开":"Exit locked"));}
// Verified through real game turns, including the full moving-owner yarn animation.
// The route also picks up the room souvenir, so the first room shows every reward: 4 fish, the bonus vase and a keepsake.
const FIRST_HEIST_ROUTES=["RURYDRRRRDDLLDLLRRRRRR","RURYDRRRRDDLLDLLRRRRRR"];
const FIRST_HEIST_DELTA={R:[1,0],L:[-1,0],U:[0,-1],D:[0,1]};
const FIRST_HEIST_YARN={x:9,y:0};
function firstHeistActive(){return !!s&&!daily&&s.index===0&&!s.done&&!s.coachSkipped;}
function firstHeistAction(){
 if(!firstHeistActive()||s.coachDeviated||s.caughtCount||s.everSpotted||s.waitTurns)return null;
 return FIRST_HEIST_ROUTES[save.cat===0?0:1][s.steps]||null;
}
// Collapse the verified turn-by-turn witness into meaningful destinations.
function firstHeistLeg(){
 if(!firstHeistActive()||!firstHeistAction()||firstHeistAction()==="Y")return [];
 const actions=FIRST_HEIST_ROUTES[save.cat===0?0:1],leg=[];
 let p={...s.cat};
 for(let i=s.steps;i<actions.length;i++){
  const delta=FIRST_HEIST_DELTA[actions[i]];if(!delta)break;
  p={x:p.x+delta[0],y:p.y+delta[1]};leg.push(p);
  if(equal(p,s.door)||s.fish.some(f=>equal(f,p)&&!s.taken.has(key(f)))||
    (s.yarnBall&&equal(p,s.yarnBall)&&!s.itemsTaken.has("yarn"))||(s.relic&&equal(p,s.relic)&&!s.itemsTaken.has("relic"))||
    s.vases.some(v=>equal(v,p)&&!s.broken.has(key(v))))break;
 }
 return leg;
}
function firstHeistCue(){
 if(!firstHeistActive()||menuOpen||s.yarnAnimating||route.length)return null;
 const action=firstHeistAction();
 if(action==="Y")return aimingYarn&&yarnTarget(FIRST_HEIST_YARN)?{...FIRST_HEIST_YARN}:null;
 if(!action||aimingYarn)return null;
 const leg=firstHeistLeg(),p=leg[leg.length-1];return p&&pass(p)?p:null;
}
function guidedActionText(){
 if(!firstHeistActive())return null;
 const zh=lang==="zh",action=firstHeistAction(),cue=firstHeistCue();
 if(s.yarnAnimating&&!s.coachDeviated)return zh?"主人正在追毛球，等他走到目标处。":"Wait while the owner follows the yarn.";
 if(!action)return null;
 if(route.length&&!s.coachDeviated)return zh?"小猫正自动走向目标，无需逐格点击。":"Your cat is walking to the target. No extra taps needed.";
 if(action==="Y")return aimingYarn
  ?(zh?"点击"+(TR?"左下角":"右上角")+"发光目标，把毛球扔过去！":"Tap the glowing target to throw the yarn!") // target tile 9,0: top-right in landscape, bottom-left on the transposed portrait board
  :(zh?"点击闪动的「扔毛球」按钮，引开主人。":"Tap the glowing Yarn button to distract the owner.");
 if(aimingYarn)return zh?"先取消投掷，再点发光目标。":"Cancel aiming, then tap the glowing target.";
 if(s.got===0)return zh?"点发光的小鱼，小猫会自动走过去。偷够3条鱼，从猫门逃走！":"Tap the glowing fish to auto-walk. Steal 3 fish and escape through the cat flap!";
 if(cue&&s.yarnBall&&equal(cue,s.yarnBall)&&!s.itemsTaken.has("yarn"))return zh?"到手1条！避开粉色视野，点击发光的毛球拾取。":"One fish! Avoid pink sight tiles. Tap the glowing yarn to pick it up.";
 if(cue&&s.vases.some(v=>equal(v,cue)&&!s.broken.has(key(v))))return zh?"毛球已拾取！点发光花瓶，完成三星额外任务。":"Yarn collected! Tap the glowing vase to complete the three-star bonus.";
 if(cue&&s.relic&&equal(cue,s.relic)&&!s.itemsTaken.has("relic")){const r=RELICS[s.index];return s.relicWasSaved?(zh?"点发光的「"+r.zh+"」：已经收藏过，逃脱再得75分。":"Tap the glowing "+r.en+": already in your album, escape for +75."):(zh?"发现秘密纪念品！点发光的「"+r.zh+"」，通关后就能收藏。":"A secret keepsake! Tap the glowing "+r.en+". Finish the room to keep it.")}
 if(cue&&equal(cue,s.door))return zh?"四条鱼齐了！直接点发光猫门，自动安全撤离。":"Four fish collected! Tap the glowing cat flap to escape.";
 if(s.got>=NEED&&s.got<s.fish.length)return zh?"猫门已开！直接点发光的第4条鱼，挑战三星。":"Exit open! Tap the glowing fourth fish for three stars.";
 return zh?"直接点发光的小鱼，小猫会沿安全路线自动走过去。":"Tap the glowing fish. Your cat will follow the safe route automatically.";
}
function contextualHint(){
 if(!s)return "";
 if(s.exposure>0&&visible())return (s.routePause==="danger"?(lang==="zh"?"自动停步！":"Auto-walk paused! "):"")+exposureWarning()+(aimingYarn?(lang==="zh"?" · 点空地板扔毛球。":" · Tap a floor tile to throw."):"");
 const guided=guidedActionText();if(guided)return guided;
 if(pounceAim)return lang==="zh"?"跳扑：点带圈的落点，小猫跳 2 格，主人只走 1 步。再点小猫取消。":"Pounce: tap a ringed tile. Your cat leaps 2 tiles while the owner takes 1 step. Tap your cat to cancel.";
 if(pounceIntro())return lang==="zh"?"新技能·跳扑！点你的小猫，再点隔一格、带圆点的落点：一回合跳 2 格。每偷到一条鱼回满。":"NEW: Pounce! Tap your cat, then a dotted tile: leap 2 tiles in one turn. Each fish recharges it.";
 if(aimingYarn)return lang==="zh"?"点地图上的空地板（或用方向键选、回车扔），主人会走向毛球。":"Tap a floor tile (or arrow keys, then Enter). The owner will walk to your yarn.";
 if(s.yarnAnimating)return lang==="zh"?"主人正走向毛球，别靠近他！可以趁机偷鱼。":"Owner follows the yarn. Keep your distance and sneak for fish.";
 if(s.blockedTarget&&equal(s.blockedTarget,s.human))return lang==="zh"?"主人挡着鱼！在安全处点「原地等一回合」，或扔毛球引开。":"The human blocks a fish. Wait from a safe tile or throw yarn.";
 if(s.blockedTarget&&s.vacuum&&equal(s.blockedTarget,s.vacuum))return lang==="zh"?"扫地机挡着鱼！点「原地等一回合」让它巡逻，或改偷另一条。":"The vacuum blocks a fish. Tap Wait or choose another fish.";
 
 if(s.routePause==="blocked")return lang==="zh"?"路线被挡住，安全时等一回合或重新选路。":"Route blocked. Wait safely or choose another route.";
 if(s.distractionTurns>0)return lang==="zh"?"主人分心 "+s.distractionTurns+" 回合！别靠太近，趁机偷鱼。":"Owner distracted for "+s.distractionTurns+" turns. Keep your distance."
 if(firstHeistActive()){
  if(s.got===0)return lang==="zh"?"① 点发光的小鱼，猫会走过去。偷够3条鱼，从猫门逃走！":"① Tap the glowing fish to move. Steal 3 fish, then escape through the cat flap!";
  // After leaving the verified sequence, never promise a perfect guided route.
  if(s.coachDeviated||s.everSpotted)return lang==="zh"?"已离开三星教学路线。可继续自由玩，或在帮助中重玩教学。":"You left the perfect tutorial route. Play freely or replay the guide from Help.";
  if(s.got===1&&s.yarnThrows===0&&s.yarn>0)return lang==="zh"?(s.waitTurns?"② 主人走了一步！可点毛球引开他，或沿光圈继续。":"② 到手1条！粉色是主人视野。跟光圈走，也可等待或扔毛球。"):(s.waitTurns?"② The owner moved! Tap Yarn or follow the glow.":"② One fish! Avoid pink sight tiles. Follow the glow; Wait or Yarn is optional.");
  if(s.got<NEED)return lang==="zh"?"③ 跟光圈偷鱼；纸箱能藏身，碰花瓶会引开主人。":"③ Follow the glow. Boxes hide you; vases distract the owner.";
  return s.got<s.fish.length
   ?(lang==="zh"?"④ 猫门已开！跟光圈挑战第4条鱼，或点绿色猫门逃走。":"④ Exit open! Follow the glow for fish 4 or tap the green cat flap.")
   :(lang==="zh"?"⑤ 四条鱼到手！跟光圈撤离，三星还需额外任务和无伤。":"⑤ All four fish! Follow the glow to escape; bonus and no captures earn 3 stars.");
 }
 if(!s.started)return lang==="zh"?"点地板移动 · 偷3条鱼 · 从猫门逃走。":"Tap a floor tile · steal 3 fish · reach the cat flap.";
 if(s.finalAlert)return lang==="zh"?"主人发现异样了，快去猫门！":"The owner is suspicious. Make your escape!";
 // Rising time-pressure (警戒升级) is the more urgent state — surface it ahead of the
 // ambient sleep/creak tips so the HUD always explains why the owner's sight widened.
 if(s.pressure)return lang==="zh"?"警戒升级：主人巡逻更仔细！躲视野、用毛球绕路。":"High alert: wider sight! Hide, time your moves and use yarn.";
 if(s.sleepTurns>0)return lang==="zh"?"主人睡着了，轻声行动，别碰响声！":"The owner is sleeping. Stay quiet!";
 if(s.leafTiles&&s.got<NEED)return lang==="zh"?"落叶会引来主人。踩响后换路线，或沿外侧绕行。":"Leaf piles draw the owner. Rustle one and change routes, or take the quiet edge.";
 if(s.coverTiles&&s.got<NEED)return lang==="zh"?"月影可挡远处视线。利用两处不同的月影。":"Moon shadows block distant sight. Use two different shadows.";
 if(s.creak&&!s.creakTriggered)return lang==="zh"?"橙色闪光地板会发出声响，请绕开。":"The amber tile CREAKS. Find a quiet route.";
  if(s.got>=NEED)return s.got<s.fish.length
   ?(lang==="zh"?"三条鱼已经可以通关；想拿三星，还得找第 4 条鱼。":"Three fish open the exit; find the fourth to chase 3 stars.")
   :(lang==="zh"?"四条鱼齐了！记得完成额外任务再撤离。":"All four fish! Complete the bonus quest before escaping.");
  if(s.coverTiles&&s.got<NEED)return lang==="zh"?"月亮地块可躲开远处视线，近身仍有危险。":"Moon tiles hide you at a distance. Stay away from the owner.";
 if(s.mi>=3&&s.got>=2)return lang==="zh"?"鱼少了！主人变警觉，尽快找机会从猫门溜走。":"Missing fish! The human is more watchful. Plan your escape.";
 return YARN_LEGEND[lang].vision;
}
function tipText(){const base=contextualHint();if(currentToastKey===null)return base;const t=currentToastKey==="route-danger"&&s.routePause==="danger"?(lang==="zh"?"点安全地板或纸箱。":"Tap a safe tile or box."):toastText(currentToastKey);return (s.exposure>0&&visible())||guidedActionText()?base+" · "+t:t}
// The full hint goes to the help button's label; if it cannot fit the bar at the smallest font, drop trailing " · " parts.
function placeHint(full,body,force){const tip=$("visionTip");if(!tip)return;if(!force&&tip.dataset&&tip.dataset.full===full&&tip.textContent===tip.dataset.shown)return;if(tip.dataset)tip.dataset.full=full;
 const parts=body.split(" · "),tries=[full];for(let k=parts.length;k>0;k--)tries.push(parts.slice(0,k).join(" · "));
 for(const t of tries){if(tip.textContent!==t)tip.textContent=t;if(fitHint())break}if(tip.dataset)tip.dataset.shown=tip.textContent}
function paintTip(force){if(!$("visionTip")||!s)return "";const body=tipText(),full=(firstHeistActive()?(lang==="zh"?"教学 · ":"TUTORIAL · "):"")+body;placeHint(full,body,force);
 const help=$("guideHelp");if(help){help.setAttribute("aria-label",full+(lang==="zh"?"。打开玩法帮助":" Open gameplay help."))}return full}
function syncUI(){paintTip();const help=$("guideHelp");if(help)help.title=lang==="zh"?"查看玩法与操作":"How to play and controls";
 updateCoach();updateRoomStrategy();
 if($("stage"))$("stage").classList.toggle("owner-following-yarn",!!s.yarnAnimating);
 if($("guardIntent"))$("guardIntent").textContent=guardLabel();
 if($("guardStatus"))$("guardStatus").setAttribute("data-mode",s?.guardMode||"patrol");
 renderCollections();updateDare();updateStealthHUD();const fishProgress=Math.min(NEED,s.got);$("fishCount").textContent=fishProgress+" / "+NEED+(s.got>NEED?(lang==="zh"?" · 额外鱼 ✓":" · bonus fish ✓"):"");$("meterFill").style.width=Math.min(100,100*s.got/NEED)+"%";if($("tool")){$("tool").classList.toggle("aiming",aimingYarn);$("tool").classList.toggle("teach-yarn",firstHeistAction()==="Y"&&!aimingYarn&&!s.yarnAnimating);toolLabel(...(aimingYarn?["✕ ",lang==="zh"?"取消投掷":"Cancel",""]:s.yarn>0?["🧶 ",lang==="zh"?"扔毛球 ":"Toss yarn ",String(s.yarn)]:["🧶 ",lang==="zh"?"无毛球":"No yarn",""]));$("tool").disabled=s.yarn===0||s.yarnAnimating}if($("yarnExplain"))$("yarnExplain").textContent=YARN_LEGEND[lang][s.yarn>0?"ready":toolBeside()?"emptySide":"empty"];if($("yarnQuickHint"))$("yarnQuickHint").textContent=YARN_LEGEND[lang][aimingYarn?"quickAim":s.yarnAnimating?"quickChase":s.yarn>0?"quickReady":"quickEmpty"];if($("wait"))$("wait").disabled=!!s.done||aimingYarn||s.yarnAnimating;$("score").textContent=s.score;$("moves").textContent=s.steps;$("starTotal").textContent=allStars();$("hearts").setAttribute("aria-label",lang==="zh"?"剩余 "+s.lives+" 颗心":s.lives+" hearts left");$("hearts").innerHTML=Array.from({length:3},(_,i)=>'<span class="'+(i>=s.lives?"empty":"")+'">♥</span>').join("");if($("heistStatus"))$("heistStatus").textContent="🐟 "+Math.min(s.got,NEED)+"/"+NEED+(s.got>NEED?" ★":"")+" · "+"♥".repeat(s.lives)+"♡".repeat(3-s.lives);vipHook("ui");}
const MENU_TEXT={
 en:{rooms:"Rooms",album:"Album",badges:"Badges",cats:"Cats",help:"Help",open:"Open game menu",close:"Close game menu",how:"How to play"},
 zh:{rooms:"关卡",album:"图鉴",badges:"成就",cats:"小猫",help:"帮助",open:"打开游戏菜单",close:"关闭菜单",how:"游戏玩法"}
};
function updateCoach(){
 const el=$("coachSpot");if(!el||!s)return;
 const tile=firstHeistCue();
 s.coachTile=tile?{...tile}:null;
 el.classList.toggle("active",!!tile);
 if($("wait"))$("wait").classList.toggle("teach-wait",false);
 if(tile){el.style.left=(TR?(tile.y+.5)/H:(tile.x+.5)/W)*100+"%";el.style.top=(TR?(tile.x+.5)/W:(BAND+(tile.y+.5)*T)/CH())*100+"%";}

}
function setMenuTab(name){
 const tabs=["rooms","album","badges","cats","help","replay"];
 currentMenuTab=tabs.includes(name)?name:"rooms";
 document.querySelectorAll("[data-game-tab]").forEach(button=>{
  const on=button.getAttribute("data-game-tab")===currentMenuTab;
  button.setAttribute("aria-selected",String(on));button.tabIndex=on?0:-1;
 });
 document.querySelectorAll("[data-tab-panel]").forEach(panel=>{panel.hidden=panel.getAttribute("data-tab-panel")!==currentMenuTab});
 const body=document.querySelector(".game-menu-body");if(body)body.scrollTop=0;
}
function localizeMenu(){
 const tx=MENU_TEXT[lang];
 document.querySelectorAll("[data-menu-label]").forEach(el=>{
  const k=el.getAttribute("data-menu-label");el.textContent=tx[k]||k;
 });
 for(const [id,title] of [["menuButton",tx.open],["menuClose",tx.close],["quickHelp",tx.how]]){
  const el=$(id);if(el){el.setAttribute("aria-label",title);el.title=title}
 }
 if($("helpLegend"))$("helpLegend").textContent=lang==="zh"
  ?"🐟 偷3条鱼 · 🧶 引开主人 · 📦 躲藏 · 🚪 从猫门逃脱"
  :"🐟 3 fish · 🧶 distract · 📦 hide · 🚪 escape";
 if($("menuButtonLabel"))$("menuButtonLabel").textContent=lang==="zh"?"菜单":"Menu";
 if($("skipTutorial"))$("skipTutorial").hidden=!firstHeistActive();
 const zh=lang==="zh";
 for(const [id,english,chinese] of [
  ["replayTitle","Choose how to replay","选择重玩方式"],
  ["replayIntro","Retry the room without losing progress, or start the entire game fresh.","重玩本关不会丢失进度；从头重玩游戏会清空所有记录。"],
  ["retryRoomTitle","Retry this room","重玩本关"],
  ["retryRoomDescription","Keep stars, achievements and unlocked rooms.","保留星星、成就和已解锁关卡"],
  ["resetQuickLabel","Restart the whole game","从头重玩游戏"],
  ["resetGameDescription","Erase this game's saved progress and return to Room 1 (confirmation required).","清空本游戏的存档，从第一关开始（需要确认）"],
  ["resetTitle","Restart the entire game?","确定从头重玩整个游戏？"],
  ["resetDescription","This permanently erases unlocked rooms, stars, achievements and collectibles on this device, and restarts from Room 1. To keep your progress, choose Retry room instead.","这将清空本设备保存的关卡、星星、成就和收藏，从第 1 关重新开始，无法撤销。如需保留进度，请选择「重玩本关」。"],
  ["replayTutorial","Replay guided Room 1","重玩第一关教学"],
  ["skipTutorial","Skip tutorial (this run)","本次跳过教学"],
  ["cancelReset","Keep my progress","保留游戏进度"],
  ["confirmReset","Erase progress & restart","清空进度并重玩"]
 ])if($(id))$(id).textContent=zh?chinese:english;

}
function openMenu(tab="rooms"){
 if(!s)return;
 if(movingTimer){clearInterval(movingTimer);movingTimer=null}route=[];
 if(yarnChaseTimer!==null){clearInterval(yarnChaseTimer);yarnChaseTimer=null;pausedYarn=true}
 menuOpen=true;$("gameMenu").hidden=false;
 translateUI();setYarnAim(false);setMenuTab(tab);localizeMenu();updateCoach();
 $("menuClose")?.focus?.();
}
function closeMenu(){
 if(!menuOpen)return;
 if($("resetConfirm"))$("resetConfirm").hidden=true;
 menuOpen=false;$("gameMenu").hidden=true;if(s)paintTip(true);
 if(pausedYarn&&s?.yarnAnimating){yarnChaseTimer=setInterval(advanceYarnChase,470)}
 pausedYarn=false;updateCoach();
 $("menuButton")?.focus?.({preventScroll:true});
}
function showResetConfirm(){
 if(!s||!$("resetConfirm")||!$("resetConfirm").hidden)return;
 // Pause queued movement and yarn by opening the existing game menu.
 if(!menuOpen)openMenu("replay");
 $("resetConfirm").hidden=false;
 $("cancelReset")?.focus?.({preventScroll:true});
}
function cancelResetConfirm(){
 if($("resetConfirm"))$("resetConfirm").hidden=true;
 $("resetGameQuick")?.focus?.({preventScroll:true});
}
function resetAllProgress(){
 if($("resetConfirm")?.hidden)return;
 // Clear ONLY this game's save. Language/audio and other games are untouched.
 save=freshSave();collectionPaintKey="";
 try{localStorage.removeItem(SAVE_KEY)}catch{}
 saveGame();
 try{
  const url=new URL(window.location.href);
  for(const key of ["room","daily","beat"])url.searchParams.delete(key);
  window.history?.replaceState?.(null,"",url.pathname+url.search+url.hash);
 }catch{}
 metric("cat_progress_reset");
 init(0,false);
 $("menuButton")?.focus?.({preventScroll:true});
}
function neighbors(p){return[[1,0],[0,1],[-1,0],[0,-1]].map(([dx,dy])=>({x:p.x+dx,y:p.y+dy})).filter(q=>q.x>=0&&q.x<W&&q.y>=0&&q.y<H);}
function pass(p,human=false){if(!p||p.x<0||p.y<0||p.x>=W||p.y>=H)return false;const t=s.grid[p.y][p.x];if(t==="#"||t==="S")return false;if(human&&(t==="E"||s.boxes.some(b=>equal(b,p))))return false;if(!human&&((s.vacuum&&equal(p,s.vacuum))||equal(p,s.human)))return false;return true}
function pathTo(from,to,human=false,avoidCat=false){if(equal(from,to))return[];const q=[from],seen=new Set([key(from)]),prev=new Map();for(let i=0;i<q.length;i++){const p=q[i];if(equal(p,to)){const result=[];let t=key(p);while(t!==key(from)){const next=prev.get(t);result.unshift({x:Number(t.split(",")[0]),y:Number(t.split(",")[1])});t=next}return result}for(const n of neighbors(p)){if(!pass(n,human)||(avoidCat&&equal(n,s.cat))||seen.has(key(n)))continue;seen.add(key(n));prev.set(key(n),key(p));q.push(n)}}return[]}
// Click-to-move favors hiding and quiet routes. Manual arrows can still choose risky shortcuts.
// A simple costed search is enough for the 10x7 grid and runs only when a target is tapped.
function catPathTo(from,to){
 const frontier=[{p:from,cost:0}],dist=new Map([[key(from),0]]),prev=new Map();
 const risk=p=>{
  let cost=1;if(visible(p))cost+=9;
  const gap=Math.abs(p.x-s.human.x)+Math.abs(p.y-s.human.y);
  if(gap<=2)cost+=5;
  if((s.creak&&(s.creakAlways||!s.creakTriggered)&&equal(p,s.creak))||isGardenLeaf(p))cost+=6;
   if(isMoonShadow(p)&&ownerDistance(p)>1)cost=Math.max(1,cost-1);
  if(s.vacuum&&Math.abs(p.x-s.vacuum.x)+Math.abs(p.y-s.vacuum.y)<=1)cost+=4;
  return cost;
 };
 while(frontier.length){
  frontier.sort((a,b)=>a.cost-b.cost);
  const {p,cost}=frontier.shift(),k=key(p);
  if(cost!==dist.get(k))continue;
  if(equal(p,to)){const found=[];let curr=k;
   while(curr!==key(from)){const [x,y]=curr.split(",").map(Number);found.unshift({x,y});curr=prev.get(curr)}
   return found;
  }
  for(const next of neighbors(p)){
   if(!pass(next))continue;
   const nk=key(next),nc=cost+risk(next);
   if(nc<(dist.get(nk)??Infinity)){dist.set(nk,nc);prev.set(nk,k);frontier.push({p:next,cost:nc})}
  }
 }
 return[];
}

const hidden=p=>s.boxes.some(b=>equal(b,p));
function isMoonShadow(p){return !!s.coverTiles&&s.coverTiles.some(([x,y])=>p.x===x&&p.y===y)}
function isGardenLeaf(p){return !!s.leafTiles&&s.leafTiles.some(([x,y])=>p.x===x&&p.y===y)}
function visible(p=s.cat){if(s.sleepTurns>0||hidden(p))return false;if(vipHook("visible",p)===false)return false;
 if(isMoonShadow(p)&&ownerDistance(p)>1)return false;
 // An investigating OR temporarily distracted owner can still notice a cat
 // right beside them; a thrown yarn ball is a lure, not magical invisibility.
 if((s.yarnAnimating||s.guardMode==="distracted")&&Math.abs(s.human.x-p.x)+Math.abs(s.human.y-p.y)>1)return false;
 let a=s.human,b=p,d=Math.abs(a.x-b.x)+Math.abs(a.y-b.y);const sight=Math.max(1,3+(s.mi>=3?1:0)+((s.mi>=5&&s.got>=2)||s.pressure?1:0)-(save.cat===1?1:0)-(s.lightTurns>0?(save.cat===2?2:1):0)+(s.vipSight||0));if(d>sight)return false;if(d<=1)return true;if(a.x===b.x){for(let y=Math.min(a.y,b.y)+1;y<Math.max(a.y,b.y);y++)if(s.grid[y][a.x]==="#"||s.grid[y][a.x]==="S")return false;return true}if(a.y===b.y){for(let x=Math.min(a.x,b.x)+1;x<Math.max(a.x,b.x);x++)if(s.grid[a.y][x]==="#"||s.grid[a.y][x]==="S")return false;return true}if(d===2&&Math.abs(a.x-b.x)===1&&Math.abs(a.y-b.y)===1){
 // No diagonal sight through the corner of a wall or sofa.
 const blocked=(x,y)=>["#","S"].includes(s.grid[y][x]);
 return !blocked(a.x,b.y)&&!blocked(b.x,a.y);
 }return false}
function throwStars(p,color){for(let i=0;i<9;i++)fx.push({x:(p.x+.5)*T,y:(p.y+.5)*T,dx:(Math.random()-.5)*4,dy:-Math.random()*3-1,life:30,col:color});}
function hurt(){if(s.invincible>0)return;if(vipHook("beforeHurt")===true)return;stopYarnChase();s.caughtCount++;s.lives--;s.score=Math.max(0,s.score-30);
 // A capture costs the most recently stolen fish, rather than merely teleporting
 // the player with the full haul intact. Fish stay on their original reachable tiles.
 const dropped=s.fishHaul.pop();
 if(dropped){s.taken.delete(dropped.tile);s.got=Math.max(0,s.got-1);s.score=Math.max(0,s.score-dropped.points);
  metric("cat_fish_dropped",{level:daily?9:stage+1,remaining:s.got});}
 route=[];if(movingTimer){clearInterval(movingTimer);movingTimer=null;}audio("caught");popup(dropped?"caughtFish":"caught");throwStars(s.cat,"#fb7893");s.invincible=0;s.exposure=0;metric("cat_caught",{level:daily?9:stage+1,score:s.score});if(s.caughtCount>=3||s.lives<=0){s.lives=0;finish(false);return;}s.cat={...s.start};s.human={...s.humanStart};s.noise=null;s.alert=0;s.lastSeen=null;s.distractionTurns=0;s.yarnDestination=null;s.guardMode="patrol";s.guardTarget=null;s.searchTurns=0;s.curiosityCooldown=0;s.reaction="";s.reactionUntil=0;s.reactionAt=0;s.dangerActive=false;s.patrol=0;s.catFrom={...s.cat};s.humanFrom={...s.human};s.movedAt=performance.now();s.humanMovedAt=performance.now();}
function yarnTarget(p){return !!s&&yarnTargets.has(key(p))}
function setYarnAim(on){
 if(on){clearFlash();pounceAim=false}aimingYarn=!!on;yarnPreview=null;yarnCursor=null;yarnTargets.clear();if(aimingYarn)c.focus?.({preventScroll:true});
 if(aimingYarn)for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  const p={x,y};if(pass(p,true)&&!equal(p,s.human)&&!equal(p,s.cat)&&pathTo(s.human,p,true,true).length>0)yarnTargets.add(key(p));
 }
 $("stage").classList.toggle("yarn-aiming",aimingYarn);
 if($("yarnAimBanner"))$("yarnAimBanner").hidden=!aimingYarn;
 syncUI();
}
function throwYarn(){
 if(!s||s.done||s.yarnAnimating||menuOpen)return;
 if(aimingYarn){setYarnAim(false);return}
 if(s.yarn<=0){popup("noYarn");return}
 route=[];if(movingTimer){clearInterval(movingTimer);movingTimer=null}
 setYarnAim(true);
}
function throwYarnTo(p){
 if(!aimingYarn||!s||s.done||s.yarnAnimating||menuOpen)return false;
 if(!yarnTarget(p)){popup(YARN_LEGEND[lang].badTarget);return false}
 if(!s.started){s.started=true;s.startedAt=performance.now();metric("game_start",{level:daily?9:stage+1})}
 if(firstHeistActive()&&(firstHeistAction()!=="Y"||!equal(p,FIRST_HEIST_YARN)))s.coachDeviated=true;
 clearFlash();s.routePause=null;s.blockedTarget=null;s.noise={...p};s.yarnDestination={...p};s.distractionTurns=0;s.yarnThrows++;s.throwTrail={from:{...s.cat},to:{...p},at:performance.now()};
 s.alert=Math.max(7,pathTo(s.human,p,true,true).length+3);s.lastSeen=null;s.yarn--;s.steps++;
 s.decoyAwareness=Math.max(0,(s.yarnThrows||1)-1);
 setYarnAim(false);
 throwStars(s.noise,"#db9fef");audio("toss");startYarnChase();if(s.guardMode!=="chase"&&!s.done)popup("lured");
 metric("cat_yarn_toss",{level:s.index+1,target_x:p.x,target_y:p.y});
 if(equal(s.cat,s.human))hurt();syncUI();return true;
}
// The owner visibly investigates the ball over a short animation.
// Cat movement is paused during the investigation, then the owner lingers four player turns.
function finishYarnInvestigation(){
 stopYarnChase();
 if(!s||s.done)return;
 s.noise=null;s.alert=0;s.lastSeen=null;s.yarnDestination=null;s.searchTurns=0;s.reaction="";
 s.distractionTurns=Math.max(1,5-s.yarnThrows-Math.floor(s.mi/3));s.guardMode="distracted";s.guardTarget={...s.human};
 guardReaction(s.decoyAwareness>0?'yarn-suspicious':'yarn-found',3);
 addStat("lures");
 audio("distracted");syncUI();
 metric("cat_yarn_distracted",{level:s.index+1,turns:s.distractionTurns});
}
function advanceYarnChase(){
 if(window.__PAWSIBLY_HOSTED_PAUSED__)return;
 if(!s||s.done||!s.yarnAnimating)return;
 // Each independent owner step must check the stationary cat, including
 // the final step onto the yarn tile. A nearby cat overrides the decoy.
 if(visible()){resolveDetection();syncUI();return}
 if(!s.noise||equal(s.human,s.noise)){finishYarnInvestigation();return}
 const previous={...s.human};
 guardMove();
 if(equal(s.cat,s.human)){hurt();syncUI();return}
 if(visible()){resolveDetection();syncUI();return}
 if(equal(previous,s.human)||!s.noise||equal(s.human,s.noise)){
  finishYarnInvestigation();return
 }
 syncUI();
}
function startYarnChase(){
 stopYarnChase();
 if(!s?.noise)return;
 s.yarnAnimating=true;s.guardMode="investigate";s.guardTarget={...s.noise};
 guardReaction('yarn-heard',3);
 advanceYarnChase(); // Visible immediate reaction.
 if(s.yarnAnimating)yarnChaseTimer=setInterval(advanceYarnChase,470);
 syncUI();
}
const REACTION_CUE={spotted:"spotted",footsteps:"heard",wake:"wake",fish:"huh","yarn-heard":"huh","yarn-suspicious":"huh"};
function guardReaction(kind,turns=2){
 s.reaction=kind;s.reactionUntil=s.steps+turns;s.reactionAt=performance.now();if(REACTION_CUE[kind])audio(REACTION_CUE[kind]);
}
function ownerDistance(p=s.cat){return Math.abs(s.human.x-p.x)+Math.abs(s.human.y-p.y)}
function soundApproachPoint(target){
 // If the cat made the noise, investigate BESIDE that location, not into the cat.
 // A thrown ball still draws the owner to its exact unoccupied tile.
 if(!equal(target,s.cat))return target;
 const options=neighbors(target).filter(p=>pass(p,true)&&!equal(p,s.cat));
 const reachable=options.map(p=>({p,path:pathTo(s.human,p,true,true)}))
   .filter(v=>v.path.length||equal(v.p,s.human))
   .sort((a,b)=>a.path.length-b.path.length);
 return reachable[0]?.p||target;
}
function guardMove(silent=false){
 const h=s.human;let target=null;
 vipHook("ownerTurn");
 if(s.sleepTurns>0&&!s.noise){
  s.sleepTurns--;s.guardMode="sleep";s.guardTarget=null;
  if(s.sleepTurns===0){popup("wake");guardReaction("wake")}
  return;
 }
 if(s.sleepTurns>0&&s.noise){s.sleepTurns=0;popup("wake");guardReaction("wake")}
 if(s.distractionTurns>0&&!s.noise){
  s.distractionTurns--;s.guardMode="distracted";s.guardTarget={...h};return;
 }
 if(s.curiosityCooldown>0)s.curiosityCooldown--;
 if(s.noise){
  if(!s.yarnAnimating&&visible(s.cat)){s.noise=null;s.alert=0}
  if(s.noise){target=soundApproachPoint(s.noise);s.guardMode="investigate";
  if(equal(h,target)||s.alert<=0){s.noise=null;s.alert=0;target=null}
  else s.alert--;
  }
 }
 // Detection immediately changes the owner's intention toward the real cat.
 // Its first sighting pauses one turn with a visible warning, preventing an instant loss.
 const seesCat=!s.noise&&visible(s.cat);
 if(!target&&seesCat){
  s.lastSeen={...s.cat};s.searchTurns=s.mi>=5?4:s.mi>=2?3:2;s.alert=3;
  s.guardMode="chase";s.guardTarget={...s.cat};
  if(s.exposure===0){guardReaction("spotted");return}
  target={...s.cat};
 }
 if(!target){const post=vipHook("guardTarget");if(post){target=post;s.guardMode="guard"}}
 if(!target&&s.lastSeen&&s.searchTurns>0){
  target={...s.lastSeen};s.guardMode="search";s.searchTurns--;
  if(equal(h,target)){s.searchTurns=0;s.lastSeen=null}
 }
 // Hearing footsteps pulls the owner toward a tile the cat JUST LEFT.
 // A short cooldown gives the player time to hide, rather than a psychic constant chase.
 if(!target&&!silent&&!hidden(s.cat)&&s.steps>=2&&s.curiosityCooldown===0&&ownerDistance()<=(s.mi>=4?6:4)){
  target={...s.catFrom};s.lastSeen={...target};s.searchTurns=1;
  s.curiosityCooldown=s.mi<=1?4:s.mi>=5?1:2;
  s.guardMode="curious";guardReaction("footsteps");
  vipHook("footsteps");
 }
 if(!target){const stop=vipHook("patrolTarget");if(stop){target=stop;s.guardMode="patrol"}}
 if(!target){
  const stops=s.room.patrol;
  if(equal(h,{x:stops[s.patrol][0],y:stops[s.patrol][1]}))s.patrol=(s.patrol+1)%stops.length;
  target={x:stops[s.patrol][0],y:stops[s.patrol][1]};s.guardMode="patrol";
 }
 s.guardTarget={...target};
 const investigate=s.guardMode==="investigate";
 const steps=pathTo(h,target,true,investigate),next=steps[0];
 s.humanFrom={...h};
 if(next){
  if(equal(next,s.cat)&&(investigate||s.guardMode==="curious"||s.guardMode==="search")){
   guardReaction("footsteps");return;
  }
  s.human={...next};s.humanMovedAt=performance.now()+105;if(ownerDistance()<=3)audio("owner");
 }
}
// Tutorial room grants two exposed turns; all others grant one. Contact always catches.
// Daily remix uses the normal stricter rule, even on the tutorial map.
function detectionLimit(){return !daily&&s.index===0?2:1}
function exposureWarning(){const left=detectionLimit()-s.exposure;return left>0?(lang==="zh"?"被发现！连续暴露再 "+(left+1)+" 步会被抓，快躲！":"Spotted! Caught in "+(left+1)+" more exposed moves. Hide!"):(lang==="zh"?"危险！下一步仍暴露会被抓":"DANGER! Hide before next move");}
function updateStealthHUD(){
 const alert=$("pawsAlert");if(alert&&s){const seen=!s.done&&s.exposure>0&&visible();alert.hidden=!seen;alert.textContent=seen?exposureWarning():"";}
 const hud=document.querySelector?.("#cgStealthHUD");if(!hud||!s)return;
 const seen=!s.done&&s.exposure>0&&visible();
 const safeDistraction=s.yarnAnimating||["investigate","distracted","sleep"].includes(s.guardMode);
 hud.textContent=lang==="zh"?(seen?exposureWarning():(safeDistraction?"主人正在分心":"潜行中"))+" · 小鱼 "+s.got+"/"+NEED
  :(seen?exposureWarning():(safeDistraction?"OWNER DISTRACTED":"SNEAK MODE"))+" · FISH "+s.got+"/"+NEED;
 hud.classList.toggle("alert",seen);
 hud.setAttribute("aria-label",lang==="zh"?"警戒状态与小鱼数量":"Detection status and fish collected");
}
function resolveDetection(){
 if(s.done)return;
 vipHook("turnEnd");
 if(hidden(s.cat)||!visible()){
  if(s.dangerActive){s.dangerActive=false;if(s.invincible===0&&s.nearMisses<2){s.nearMisses++;addStat("nearMisses");s.score+=40;throwStars(s.cat,"#8ddbbc");audio("closecall");popup("closeCall");metric("cat_close_call",{level:s.index+1,score:s.score});}}
  // Breaking sight clears the alert, so the next sighting starts fresh.
  s.exposure=0;return
 }
 // A real sighting during the independent yarn walk cancels the lure.
 // The cat gets the same first-sighting warning as on a normal turn.
 if(s.yarnAnimating){
  stopYarnChase();s.noise=null;s.yarnDestination=null;s.distractionTurns=0;
  s.lastSeen={...s.cat};s.searchTurns=s.mi>=5?4:s.mi>=2?3:2;
  s.alert=3;s.guardMode="chase";s.guardTarget={...s.cat};
 }
 s.dangerActive=true;if(s.exposure===0){s.spottedCount=(s.spottedCount||0)+1;guardReaction("spotted");}s.everSpotted=true;
 const limit=detectionLimit(),before=s.exposure;
 s.exposure=Math.min(limit,s.exposure+1);
 vipHook("exposed",before);
 // Give a visible warning at full alert before capture on a later move.
 if(before>=limit&&s.invincible===0){
  hurt();return;
 }
 if(before===0&&limit<99)popup("spotted");
}
// Pounce: one charge per room, refilled by every fish. The cat leaps two tiles in a line while the owner takes one step;
// the tile it flies over triggers nothing. Not offered while the room-1 tutorial route is being followed.
function pounceAllowed(){return !!s&&!s.done&&!menuOpen&&!aimingYarn&&!s.yarnAnimating&&!firstHeistAction()&&s.pounce>0}
function pounceTargets(){if(!pounceAllowed())return [];return [[1,0],[-1,0],[0,1],[0,-1]].filter(([dx,dy])=>pass({x:s.cat.x+dx,y:s.cat.y+dy})&&pass({x:s.cat.x+2*dx,y:s.cat.y+2*dy})).map(([dx,dy])=>({x:s.cat.x+2*dx,y:s.cat.y+2*dy}))}
// Introduced from room 2 on: the tutorial room keeps its own guidance.
function pounceIntro(){return !save.pounceSeen&&pounceAllowed()&&!firstHeistActive()&&s.steps<=4}
function setPounceAim(on){pounceAim=!!on&&pounceTargets().length>0;if(pounceAim)clearFlash();syncUI()}
function pounceTo(p){if(!pounceTargets().some(t=>equal(t,p)))return false;pounceAim=false;stopWalking();clearFlash();s.routePause=null;s.routeStop=null;s.routeTarget=null;moveTo(p,true);return true}
function moveTo(p,leap=false){const dist=Math.abs(p.x-s.cat.x)+Math.abs(p.y-s.cat.y);if(s.done||(firstHeistActive()&&!s.coachDeviated&&s.yarnAnimating)||!pass(p)||dist!==(leap?2:1)||(leap&&p.x!==s.cat.x&&p.y!==s.cat.y))return;pounceAim=false;
if(!s.started){s.started=true;s.startedAt=performance.now();metric("game_start",{level:daily?9:stage+1})}
if(firstHeistActive()){
 const delta=FIRST_HEIST_DELTA[firstHeistAction()];
 if(!delta||p.x-s.cat.x!==delta[0]||p.y-s.cat.y!==delta[1])s.coachDeviated=true;
}
s.routePause=null;s.blockedTarget=null;s.catFrom={...s.cat};s.cat={...p};s.movedAt=performance.now();s.steps+=leap?2:1;audio("step");if(leap){s.pounce--;s.leapAt=s.movedAt;if(!save.pounceSeen){save.pounceSeen=true;saveGame()}}else s.leapAt=0;s.invincible=Math.max(0,s.invincible-1);
const fishIndex=s.fish.findIndex(f=>equal(f,p)&&!s.taken.has(key(f)));if(fishIndex>=0){s.taken.add(key(p));s.got++;vipHook("fish",p);addStat("fish");const fishValue=save.cat===4?135:100; s.score+=fishValue;
 const combo=!!(s.guardMode==="distracted"||s.guardMode==="investigate")&&!visible(p);
 if(combo){
  s.score+=60;addStat("combos");
  throwStars(p,"#ecc1fc");metric("cat_trick_combo",{level:s.index+1,score:s.score});
 }
 s.fishHaul.push({tile:key(p),points:fishValue+(combo?60:0)});s.pounce=1;
 audio(s.got>=NEED?"ready":"fish");throwStars(p,"#ffd16e");popup(s.got>=NEED?"ready":combo?"trick-combo":"fish");
 if(s.mi>=2&&ownerDistance(p)<=5&&s.sleepTurns===0&&!s.yarnAnimating&&!s.noise){
  s.noise={...p};s.alert=4;guardReaction("fish",2);
 }
 metric("cat_fish",{level:daily?9:stage+1,score:s.score});}
if(isGardenLeaf(p)){
 const first=!s.gardenRustles.has(key(p));s.gardenRustles.add(key(p));s.creakTriggered=true;
 guardReaction("footsteps",2);s.noise={...p};s.alert=5;s.lastSeen=null;
 audio("leaf");throwStars(p,"#f0d59b");popup("leaf-rustle");
 if(first)metric("cat_garden_rustle",{level:s.index+1});
}else if(s.creak&&(s.creakAlways||!s.creakTriggered)&&equal(s.creak,p)){
 s.creakTriggered=true;guardReaction("footsteps",2);s.noise={...p};s.alert=5;s.lastSeen=null;
 audio("creak");throwStars(p,"#ffd89e");popup("creak");metric("cat_noisy_floor",{level:s.index+1});
}
if(isMoonShadow(p)&&ownerDistance(p)>1&&!s.shadowVisits.has(key(p))){s.shadowVisits.add(key(p));throwStars(p,"#a6b6ef");popup("shadow-cover");metric("cat_shadow_cover",{level:s.index+1,tiles:s.shadowVisits.size});}
const vase=s.vases.find(v=>equal(v,p));if(vase&&!s.broken.has(key(vase))){s.broken.add(key(vase));vipHook("vase",vase);addStat("vases");s.score+=35;guardReaction("vase",2);s.noise={...p};s.alert=save.cat===3?11:6;s.lastSeen=null;audio("vase");throwStars(p,"#d4a8dc");popup("vase");metric("cat_vase",{level:daily?9:stage+1})}
if(s.yarnBall&&equal(p,s.yarnBall)&&!s.itemsTaken.has("yarn")){s.itemsTaken.add("yarn");s.yarn++;s.score+=25;popup("yarn");audio("pickup");metric("cat_yarn",{level:s.index+1})}
if(s.relic&&equal(p,s.relic)&&!s.itemsTaken.has("relic")){s.itemsTaken.add("relic");s.hasRelic=true;s.score+=90;
 popup("relic-named");audio("souvenir");throwStars(p,"#aeb0ee");metric("cat_souvenir",{level:s.index+1})}
if(s.milk&&equal(p,s.milk)&&!s.itemsTaken.has("milk")){s.itemsTaken.add("milk");s.score+=25;popup("milk");audio("milk");throwStars(p,"#d6f5ef")}
if(s.light&&equal(p,s.light)&&!s.itemsTaken.has("light")){s.itemsTaken.add("light");s.lightTurns=8;s.score+=30;popup("light");audio("light");throwStars(p,"#fbd886")}
if(hidden(p)){popup("hide");audio("hide")}
if(equal(p,s.door)){if(s.got>=NEED){finish(true);return}else popup("closed")}
if(s.mi>=3&&s.got===2&&fishIndex>=0)popup("heat");
 if(s.mi>=2&&s.steps>=s.room.goal&&!s.pressure){s.pressure=true;if(!s.finalAlert)popup("pressure");guardReaction("footsteps",2)}
 if(s.finale&&s.got>=NEED&&!s.finalAlert){s.finalAlert=true;s.alert=4;s.lastSeen={...s.cat};audio("chase");popup("finalAlert");metric("cat_finale_chase",{level:8})}
if(vipHook("holdOwner",p,leap)===true){syncUI();return}
if(!s.yarnAnimating)guardMove();s.lightTurns=Math.max(0,s.lightTurns-1);
if(s.vacuum&&(s.fastVacuum||leap||s.steps%2===0)){const a={x:s.vacuum.x+s.vacuumDir,y:s.vacuum.y};if(!pass(a,true)||equal(a,s.door)||equal(a,s.cat)){s.vacuumDir*=-1}else{s.vacuum=a;if(Math.abs(a.x-s.cat.x)+Math.abs(a.y-s.cat.y)<=3)audio("vacuum")}}
if(equal(s.cat,s.human))hurt();
else resolveDetection();
if(!s.done&&s.vacuum&&equal(s.cat,s.vacuum)){popup("robot");s.vacuumDir*=-1;}
// A second consecutive exposed turn catches the cat in every room.
// Boxes or breaking line-of-sight lower exposure; direct overlap always catches.
syncUI();}
function syncResultActions(){const retry=$("retryResult"),next=$("nextResult"),share=$("shareResult"),body=$("resultBody"),goal=$("resultNextGoal");retry.hidden=!s.winning;next.hidden=false;share.hidden=!s.winning;next.textContent=nextResultLabel();if(body)body.scrollTop=0;if(goal){const remaining=fur.findIndex((f,i)=>i>0&&allStars()<f[3]);goal.textContent=s.winning&&remaining>=0?(lang==="zh"?"再得 "+(fur[remaining][3]-allStars())+" 星解锁「"+TX.zh.skinNames[remaining]+"」":(fur[remaining][3]-allStars())+" more stars unlock "+TX.en.skinNames[remaining]):"";}}
function revealResults(){const el=$("overlay");el.hidden=false;syncResultActions();$("nextResult")?.focus?.({preventScroll:true});}
function finish(win){if(s.done)return;stopYarnChase();s.done=true;s.winning=win;route=[];if(movingTimer){clearInterval(movingTimer);movingTimer=null;}
const bonus=win&&dareDone();
 const cleanRun=s.steps<=s.room.goal+4&&s.nearMisses<2;
 const allFish=s.got===s.fish.length;
 // Three fish open the exit; only all fish + bonus + no captures + a clean
 // route earn three stars. Recovering hearts never erases a capture.
 const stars=win?(allFish&&bonus&&s.caughtCount===0&&cleanRun?3:(allFish||bonus?2:1)):0;
 s.resultStars=stars;s.resultBonus=bonus;
if(win){s.score+=Math.max(80,300-s.steps*3)+s.lives*50+(s.everSpotted?0:125)+(bonus?150:0);if(!actEnd())audio("win");if(!daily&&stage<=save.unlocked)save.unlocked=Math.max(save.unlocked,Math.min(ROOMS.length-1,stage+1));if(s.hasRelic){save.souvenirs[s.index]=true;s.score+=75;metric("cat_relic_saved",{level:s.index+1})}
const starsBefore=allStars();
const id=daily?"daily-"+today:"room-"+stage;const old=save.best[id]||{stars:0,score:0};save.best[id]={stars:Math.max(old.stars,stars),score:Math.max(old.score,s.score)};save.stats.wins=(Number(save.stats.wins)||0)+1;
 if(!daily&&s.index>=8){const clues=runClues(),old=save.alibi[s.index];save.alibi[s.index]=Number.isFinite(old)?Math.min(old,clues):clues;
  if(s.index===15){let all=true;for(let i=8;i<16;i++)if(!Number.isFinite(save.alibi[i]))all=false;if(all){const e=ENDINGS.find(x=>alibiTotal()<=x.max);s.ending=e.id;s.newEnding=!save.endings[e.id];save.endings[e.id]=true}}}
 if(daily)save.stats.dailyWins=(Number(save.stats.dailyWins)||0)+1;
 if(!s.everSpotted)save.stats.ghostWins=(Number(save.stats.ghostWins)||0)+1;
 VIPT.run?.guard?.(); // nine lives: a run room keeps normal unlocks, stars, souvenirs and Day 2 clues/endings unchanged
 s.newCats=fur.map((f,i)=>i>0&&starsBefore<f[3]&&allStars()>=f[3]?i:-1).filter(i=>i>=0);
 saveGame();for(const i of s.newCats)metric("cat_skin_unlocked",{cat:i,stars:allStars()});checkBadges();
 metric("cat_level_won",{level:daily?9:stage+1,score:s.score});}
metric(win?"game_complete":"game_over",{level:daily?9:stage+1,score:s.score,stars,bonus:bonus?1:0,steps:s.steps,duration:s.startedAt?Math.round((performance.now()-s.startedAt)/1000):0});syncUI();translateUI();
$("medal").textContent=win?"😼":"😿";$("stars").textContent=win?"★".repeat(stars)+"☆".repeat(3-stars):"☆☆☆";$("resultTitle").textContent=resultHeading();$("resultDesc").textContent=resultDescription();renderResultBreakdown();
$("resultScore").textContent=resultLine();$("resultStarGuide").textContent=resultStarGuide();if($("resultUnlocks"))$("resultUnlocks").textContent=resultLoot();renderNewCatUnlocks();$("stage").classList.toggle("victory",win);
$("retryResult").textContent=tr("tryAgain");$("nextResult").textContent=nextResultLabel();$("shareResult").textContent=tr("share");$("closeResult").setAttribute("aria-label",lang==="zh"?"关闭结算":"Close results");$("closeResult").title=lang==="zh"?"关闭结算":"Close results";
 if(win&&actEnd()){
  s.outro={startedAt:performance.now(),duration:window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches?1800:4600};
  $("stage").classList.add("outro-active");
  $("overlay").hidden=true;
  audio("escape");
 }else revealResults();
}
function closeResult(){if(!s?.done)return;$("overlay").hidden=true;$("menuButton")?.focus?.({preventScroll:true})}
function resultHeading(){
 if(!s.winning)return tr("loseTitle");
 if(!daily&&s.index===15&&s.ending){const e=ENDINGS.find(x=>x.id===s.ending);return e.glyph+" "+e[lang==="zh"?"zh":"en"]}
 if(!daily&&s.index===7)return lang==="zh"?"猫猫大逃亡成功！":"THE GREAT CAT ESCAPE!";
 const headings=lang==="zh"
  ?{1:"险险开溜！",2:"机灵脱身！",3:"完美开溜！"}
  :{1:"A close escape!",2:"Clever getaway!",3:"Purrfect escape!"};
 return headings[s.resultStars]||headings[1];
}
function resultVerdict(){
 const zh=lang==="zh";
 if(!s.winning)return zh?"被主人逮到了！换条路线，利用纸箱和毛线球再试一次。":"The owner caught on! Try hiding in a box or using yarn to change their route.";
 if(s.resultStars===3)return zh?"四条小鱼全部到手，额外任务完成，路线也够漂亮！":"All four fish, the bonus dare, and a clean getaway. Legendary mischief!";
 if(s.resultStars===2)return zh?"干得漂亮！再挑战第四条鱼、额外任务和无伤潜行，冲击三星。":"Nice work! Go after the fourth fish, the bonus dare, and a clean run for three stars.";
 return zh?"带着小鱼逃出来了！这是一次成功通关，想得高星还可以再冒一点险。":"You got away with the fish! Replay for bonus mischief and a higher rating.";
}
function renderResultBreakdown(){
 const root=$("resultBreakdown");if(!root||!s)return;
 if($("resultVerdict"))$("resultVerdict").textContent=resultVerdict();
 const zh=lang==="zh",items=[
  [zh?"小鱼到手":"Fish stolen",s.got+"/"+s.fish.length],
  [zh?"被发现":"Spotted",String(s.spottedCount||0)+(zh?" 次":"×")],
  [zh?"被抓次数":"Captures",String(s.caughtCount||0)],
  [zh?"剩余爱心":"Hearts left",String(s.lives)+"/3"],
  [zh?"行动步数":"Steps",String(s.steps)],
  [zh?"额外任务":"Bonus dare",s.resultBonus?(zh?"完成 ✓":"Done ✓"):(zh?"未完成":"Missed")]
 ];
 if(!daily&&s.index>=8){items.push([zh?"留下线索":"Clues left",String(runClues())]);if(s.ending)items.push([zh?"第二天线索合计":"Day 2 clues",String(alibiTotal())])}
 root.innerHTML="";
 for(const [name,value] of items){
  const cell=document.createElement("div");cell.className="result-stat";
  const label=document.createElement("span");label.textContent=name;
  const strong=document.createElement("strong");strong.textContent=value;
  cell.appendChild(label);cell.appendChild(strong);root.appendChild(cell);
 }
}
function resultDescription(){
 if(s.winning&&!daily&&s.index===15&&s.ending){const e=ENDINGS.find(x=>x.id===s.ending);return e[lang==="zh"?"zhDesc":"enDesc"]+(lang==="zh"?"第二天线索合计 "+alibiTotal()+" 条。":" Day 2 clues: "+alibiTotal()+".")}
 return s.winning&&!daily&&s.index===7
  ?(lang==="zh"?"八间房被闹得鸡飞狗跳，主人还在后面喊，小猫已经叼着鱼跑远了。第二天已解锁：主人起疑了。"
    :"Eight rooms in chaos. The human is still grumbling; the cat is long gone with the fish. Day 2 is unlocked: the owner is suspicious now.")
  :(s.winning?(daily?tr("win"):ROOM_REWARDS[lang][s.index]):tr("lose"));
}
function nextResultLabel(){
 if(s.winning&&daily)return lang==="zh"?"再挑战每日关":"Replay daily challenge";
 if(s.winning&&!daily&&s.index===7)return lang==="zh"?"第二天 →":"Day 2 →";
 return s.winning&&!daily&&s.index===15
  ?(lang==="zh"?"再挑战最终关":"Replay the finale")
  :tr(s.winning?"nextRoom":"tryAgain");
}
function endOutro(){
 if(!s?.outro)return;
 s.outro=null;
 $("stage").classList.remove("outro-active");
 revealResults();
 audio("win");
}
function drawOutro(time){
 const d2=s.index===15,el=s.outro,elapsed=Math.max(0,Math.min(4600,(time-el.startedAt)*4600/el.duration)),zh=lang==="zh";
 const progress=Math.max(0,Math.min(1,(elapsed-400)/3200));
 ctx.save();
 const sky=ctx.createLinearGradient(0,0,0,588);
 sky.addColorStop(0,"#fff0d8");sky.addColorStop(.72,"#f4d2d1");sky.addColorStop(1,"#eac9bc");
 ctx.fillStyle=sky;ctx.fillRect(0,0,840,588);
 // House and sunlit garden: the same soft outlines and palette as the level art.
 ellipse(698,156,79,72,"#ffdf9b70");
 round(0,180,282,271,15,"#f8dfd1");
 ctx.fillStyle="#ba879b";ctx.beginPath();ctx.moveTo(0,202);ctx.lineTo(140,114);ctx.lineTo(305,202);ctx.closePath();ctx.fill();
 round(174,252,88,192,30,"#855b75");round(187,263,72,180,27,"#cf9e9f");
 label("⌂",224,360,"bold 57px Fredoka,system-ui","#fff1df");
 round(27,258,100,93,14,"#fffaf1");round(37,268,80,74,10,"#b0d2cd");
 stroke(76,267,76,344,"#fffaf1",7);stroke(38,305,114,305,"#fffaf1",7);
 for(let i=0;i<8;i++){round(i*113,375,104,12,3,"#eed7bc");round(i*113+12,342,10,59,4,"#e8cda9")}
 round(0,409,840,179,0,"#e8d4c0");
 for(let i=0;i<11;i++){const x=23+i*83;ellipse(x,469+(i%2)*49,52,13,"#fff0dc70")}
 for(const [x,y] of [[312,400],[384,394],[648,400],[725,398],[802,404]]){
  ellipse(x,y,34,18,"#a9cda7");ellipse(x-17,y-12,25,21,"#afd4ae");ellipse(x+13,y-14,27,22,"#b4d7b1");
  shape(x-7,y-23,5,"#f19aac");shape(x+15,y-8,4,"#f4bc78");
 }
 const catX=218+545*progress,ownerX=82+481*Math.max(0,Math.min(1,(elapsed-135)/3370));
 const catHop=progress>.71?65*Math.sin(Math.PI*Math.min(1,(progress-.71)/.29)):0;
 const catY=435-catHop-Math.abs(Math.sin(elapsed/118))*11;
 const ownerY=444-Math.abs(Math.sin(elapsed/151))*5;
 for(let i=0;i<4;i++)ellipse(catX-45-i*21,476+i%2*11,7+i*2,3+i,"#cfaeab66");
 ctx.save();ctx.translate(ownerX,ownerY);ctx.rotate(-.035+Math.sin(elapsed/140)*.025);
 humanDraw(0,0,time);
 stroke(19,-2,37,-28-Math.sin(elapsed/125)*10,"#f7d5b4",9);
 shape(37,-28-Math.sin(elapsed/125)*10,7,"#f7d5b4");
 ctx.restore();
 ctx.save();ctx.translate(catX,catY);ctx.rotate(-.055+Math.sin(elapsed/110)*.035);
 catDraw(0,0,time);
 ctx.save();ctx.translate(31,-25);ctx.scale(.55,.55);fishDraw(0,0,time);ctx.restore();
 ctx.restore();
 const speeches=elapsed<1350
  ?[zh?"小坏猫！站住！":"HEY! STOP RIGHT THERE!",zh?"那是我的鱼！":"THAT'S MY FISH!"]
  :elapsed<2650
   ?[zh?"把鱼给我放下！":"GIVE THAT BACK!",zh?"听到没有！":"I'M TALKING TO YOU!"]
   :[zh?"下次别让我抓到！":"JUST YOU WAIT!",zh?"……又让它跑了！":"...NOT AGAIN!"];
 const bx=Math.max(146,Math.min(688,ownerX+38));
 round(bx-141,267,282,75,17,"#d5b4ae");round(bx-140,263,280,75,17,"#fffcf4");
 label(speeches[0],bx,296,"bold 21px Nunito,system-ui","#8a526b");
 label(speeches[1],bx,320,"bold 14px Nunito,system-ui","#a47782");
 shape(bx-55,344,7,"#fffcf4");
 round(88,22,664,105,25,"#fffaf3ed");
 label(elapsed<2950?(d2?(s.ending==="caught"?(zh?"第二天：被抓现行！":"DAY TWO: CAUGHT RED-PAWED!"):(zh?"第二天：还是没证据！":"DAY TWO: STILL NO PROOF!")):(zh?"偷完鱼，快跑！":"FISH STOLEN. RUN!")):(d2&&s.ending==="caught"?(zh?"下次一定更小心！":"NEXT TIME, MORE CAREFUL!"):(zh?"抓不到我吧！":"YOU'LL NEVER CATCH ME!")),420,71,"bold 37px Fredoka,system-ui","#a66a8d");
 label(elapsed<2950?(zh?"主人正在后面气急败坏地追……":"The human is not taking this well..."):(d2?(s.ending==="caught"?(zh?"线索太多，主人这回全看见了":"Too many clues. The human saw everything."):(zh?"主人盯了整整两天，还是没抓到现行":"Two days of watching. Still no proof.")):(zh?"八间房都没能困住这只狡猾的小猫":"Eight rooms. One very sneaky cat.")),420,103,"bold 16px Nunito,system-ui","#8b7281");
 if(elapsed>3300){
  ctx.globalAlpha=Math.min(1,(elapsed-3300)/400);
  if(d2)round(130,495,580,55,19,"#fff9f1f2");else round(204,495,432,55,19,"#fff9f1f2");
  label(d2&&s.ending?(()=>{const e=ENDINGS.find(x=>x.id===s.ending);return (zh?"结局：":"VERDICT: ")+e[zh?"zh":"en"]})():(zh?"猫猫完美脱身！":"A PERFECT GETAWAY!"),420,531,(d2?"bold 24px":"bold 27px")+" Fredoka,system-ui","#a15d80");
  ctx.globalAlpha=1;
 }
 label(zh?"点击跳过":"TAP TO SKIP",742,575,"bold 12px Nunito,system-ui","#8a7180");
 ctx.restore();
}
// A tap immediately starts walking, with no confirmation. On the first sighting,
// stop queued steps so the player can react instead of auto-walking into danger.
function stopWalking(){route=[];if(movingTimer!==null){clearInterval(movingTimer);movingTimer=null}}
function advanceCatRoute(){
 if(window.__PAWSIBLY_HOSTED_PAUSED__)return;
 if(!s||s.done||!route.length){stopWalking();return}
 const next=route.shift();
 if(!pass(next)){stopWalking();s.routePause="blocked";s.routeStop={...s.cat};s.blockedTarget={...next};popup("route-blocked");syncUI();return}
 const wasExposed=s.exposure;
 moveTo(next);
 if(!s.done&&(s.exposure>wasExposed||(s.exposure>0&&visible()))){stopWalking();s.routePause="danger";s.routeStop={...s.cat};popup("route-danger");syncUI();return}
 if(s.done||!route.length)stopWalking();
}
function command(x,y){
 if(!s||s.done||menuOpen||aimingYarn)return;
 s.routePause=null;s.routeStop=null;
 if(pounceAim){if(pounceTo({x,y}))return;pounceAim=false;if(x===s.cat.x&&y===s.cat.y){syncUI();return}}
 if(x===s.cat.x&&y===s.cat.y){if(route.length)stopWalking();else if(pounceTargets().length)setPounceAim(true);return}
 const target={x,y};s.routeTarget={...target};
 if(equal(target,s.human)){stopWalking();s.routePause="blocked";s.routeStop={...s.cat};s.blockedTarget={...target};popup(s.fish.some(f=>equal(f,target)&&!s.taken.has(key(f)))?"guardedFish":"blocked");syncUI();return}
 if(s.vacuum&&equal(target,s.vacuum)){stopWalking();s.routePause="blocked";s.routeStop={...s.cat};s.blockedTarget={...target};popup(s.fish.some(f=>equal(f,target)&&!s.taken.has(key(f)))?"vacuumFish":"robot");syncUI();return}
 if(!pass(target)){stopWalking();s.routePause="blocked";s.routeStop={...s.cat};popup("blocked");syncUI();return}
 if(firstHeistActive()&&!s.coachDeviated&&s.yarnAnimating)return;
 if(movingTimer&&equal(route[route.length-1],target))return;
 // Adjacent input is an explicit single turn, never a risk-weighted detour.
 clearFlash();
 if(Math.abs(target.x-s.cat.x)+Math.abs(target.y-s.cat.y)===1){stopWalking();moveTo(target);return}
 const leg=firstHeistLeg();
 route=leg.length&&equal(leg[leg.length-1],target)?leg:catPathTo(s.cat,target);
 if(!route.length){stopWalking();s.routePause="blocked";s.routeStop={...s.cat};popup("blocked");syncUI();return}
 if(movingTimer===null){advanceCatRoute();if(route.length)movingTimer=setInterval(advanceCatRoute,300)}
}
function single(dx,dy){if(!s||s.done||menuOpen)return;pounceAim=false;clearFlash();s.routePause=null;s.routeStop=null;s.routeTarget=null;route=[];if(movingTimer){clearInterval(movingTimer);movingTimer=null}const p={x:s.cat.x+dx,y:s.cat.y+dy};if(s.vacuum&&equal(p,s.vacuum)){popup("robot");return}if(!pass(p)){popup("blocked");return}moveTo(p)}
// Wait consumes a turn, even when the cat stays still. Enemies and sight advance.
function waitTurn(){
 if(!s||s.done||menuOpen||aimingYarn||s.yarnAnimating)return;
 pounceAim=false;s.routePause=null;s.routeStop=null;s.routeTarget=null;stopWalking();
 if(!s.started){s.started=true;s.startedAt=performance.now();metric("game_start",{level:daily?9:stage+1})}
 if(firstHeistActive())s.coachDeviated=true;
 clearFlash();audio("wait");s.waitTurns=(s.waitTurns||0)+1;s.steps++;s.invincible=Math.max(0,s.invincible-1);s.catFrom={...s.cat};s.movedAt=performance.now();
 if(s.mi>=2&&s.steps>=s.room.goal&&!s.pressure){s.pressure=true;if(!s.finalAlert)popup("pressure");guardReaction("footsteps",2)}
 guardMove(true);s.lightTurns=Math.max(0,s.lightTurns-1);
 if(s.vacuum&&(s.fastVacuum||s.steps%2===0)){
  const p={x:s.vacuum.x+s.vacuumDir,y:s.vacuum.y};
  if(!pass(p,true)||equal(p,s.door)||equal(p,s.cat))s.vacuumDir*=-1;else{s.vacuum=p;if(Math.abs(p.x-s.cat.x)+Math.abs(p.y-s.cat.y)<=3)audio("vacuum")}
 }
 if(equal(s.cat,s.human))hurt();else resolveDetection();
 syncUI();
}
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
function boardLabel(txt,x,y,font,color){scr(x,y,(sx,sy,w,h)=>{ctx.font=font;const m=ctx.measureText(txt);const half=m.width/2;const top=m.actualBoundingBoxAscent||parseFloat(font.match(/(\d+)px/)?.[1]||16);const bottom=m.actualBoundingBoxDescent||4;label(txt,Math.max(half+6,Math.min(w-6-half,sx)),Math.max(top+6,Math.min(h-6-bottom,sy)),font,color)})}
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
function relicDraw(x,y,time,idx){
 ellipse(x,y+16,20,6,"#9673ae44");ctx.save();ctx.translate(x,y+Math.sin(time*.004+x)*3);ctx.rotate(-.1);
 round(-21,-22,42,42,12,"#fff1d8");round(-18,-19,36,36,9,"#f8dfed");
 label(RELICS[idx].glyph,0,10,"29px system-ui","#9f6b9c");ctx.restore()
}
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
 const vf=Math.max(12,tagFont-2),vt=lang==="zh"?"扫地机":"VACUUM";ctx.font="bold "+vf+"px system-ui";const vw=vf>12?Math.max(62,(ctx.measureText(vt)?.width||0)+12):62; // public tag at its own 12 px; only an enlarged phone tag grows
 round(x-vw/2,y+25,vw,vf+5,6,"#6c4459");
 label(vt,x,y+26+vf,"bold "+vf+"px system-ui","#ffffff");
}
fishDraw=upright(fishDraw);vaseDraw=upright(vaseDraw);sofaDraw=upright(sofaDraw);boxDraw=upright(boxDraw);catDraw=upright(catDraw);humanDraw=upright(humanDraw);yarnDraw=upright(yarnDraw);relicDraw=upright(relicDraw);lampDraw=upright(lampDraw);milkDraw=upright(milkDraw);vacuumDraw=upright(vacuumDraw);
// The original floor and furniture tile, drawn upright like the sprites so a transposed board shows it unchanged.
const tileArt=upright((cx,cy,x,y)=>{const px=cx-T/2,py=cy-T/2,alt=(x+y)%2;round(px+2,py+2,T-4,T-4,10,s.scene.floor[alt?0:1]);round(px+7,py+7,T-14,T-14,7,s.scene.floor[alt?1:0]);if((x*11+y*13)%9===0){shape(px+15,py+17,2,"#efd9c8");shape(px+22,py+25,1.4,"#efd9c8")}if(s.grid[y][x]==="#"){round(px+4,py+2,T-8,T-8,12,"#9d97b0");round(px+9,py+5,T-18,T-22,10,"#cac1d4");}});
function roomDecor(time){const theme=s.scene,night=s.night||s.lightTurns>0;if(!MIR){round(12,9,816,48,13,theme.wall);for(let i=0;i<8;i++){shape(38+i*106,20+Math.sin(time*.001+i)*3,2.8,"#fff9eeee")}
label(ROOM_MOTIF[theme.type]||"",810,43,"bold 29px system-ui","#fff8f5")}
// Portrait (transposed board): the same wall band, upright along the top of the screen at the public height, inset, colour,
// sparkle size and spacing and motif; only its length follows the narrower board, so it covers the top of the first screen row as in landscape.
else scr(0,0,(sx,sy,w)=>{round(12,9,w-24,48,13,theme.wall);const n=Math.floor((w-98)/106)+1;for(let i=0;i<n;i++){shape(38+i*106,20+Math.sin(time*.001+i)*3,2.8,"#fff9eeee")}label(ROOM_MOTIF[theme.type]||"",w-30,43,"bold 29px system-ui","#fff8f5")});
/* No decorative central rug: it looked like a target despite having no effect. */
if(night){round(0,0,840,588,0,"#6463a319");for(let i=0;i<12;i++){let x=30+i*67,y=110+(i*61)%440;shape(x,y,1.5+Math.sin(time*.002+i), "#fff9d1aa")}}
}
function guideTag(tile,text,offset=34,tint="#674962"){const ring=equal(tile,s.coachTile),cat=ring&&s.cat&&!equal(tile,s.cat)?(MIR?{x:(s.cat.y+.5)*T,y:(s.cat.x+.5)*T}:{x:(s.cat.x+.5)*T,y:(s.cat.y+.5)*T}):null;scr((tile.x+.5)*T,(tile.y+.5)*T,(x,cy,SWd,SHd)=>guideTagAt(x,cy,SWd,SHd,text,offset,tint,ring?coachRingR(SWd):0,cat))}
// Largest outer radius of the #coachSpot ring in board units (screen orientation): its layout box (offsetWidth, border included,
// untouched by the pulse transform) plus the 2px ring shadow, at the pulse's peak scale(1.12) (paws-coach keyframes), plus 1px slack,
// scaled by board units per CSS px. Using the peak keeps the tag still while the ring pulses. Falls back to 0.6 tile before layout.
function coachRingR(SWd){const ow=$("coachSpot")?.offsetWidth,b=c?.getBoundingClientRect?.();return ow>0&&b&&b.width>0?((ow/2+2)*1.12+1)*SWd/b.width:T*.6}
// A tag on the coached tile sits at the public offset unless that puts it under the coach ring (or a corner target clamps it there);
// then it keeps clear of the ring, above or below, preferring the side the public offset points to and a side that is not on the
// cat (the cat is drawn after the tags and would hide the label). Tags on other tiles keep the public placement exactly.
function guideTagAt(x,cy,SWd,SHd,text,offset,tint,R=0,cat=null){const h=guideFont+10;const font="800 "+guideFont+"px Nunito,system-ui";ctx.font=font;const measured=ctx.measureText(text)?.width||[...text].reduce((a,ch)=>a+(/[\u3400-\u9fff]/.test(ch)?guideFont:guideFont*.62),0);const w=Math.min(250,Math.max(56,measured+16));const cx=Math.max(w/2+5,Math.min(SWd-5-w/2,x));
 const fit=yy=>Math.max(8,Math.min(SHd-h-5,yy));let y=fit(cy+offset);
 if(R>0){const gap=yy=>{const nx=Math.max(cx-w/2,Math.min(x,cx+w/2)),ny=Math.max(yy,Math.min(cy,yy+h));return Math.hypot(nx-x,ny-cy)};
  if(gap(y)<R){const below=fit(cy+R+2),above=fit(cy-R-2-h),order=offset>=0?[below,above]:[above,below],free=yy=>!cat||cat.x+T*.42<cx-w/2||cat.x-T*.42>cx+w/2||cat.y+T*.42<yy||cat.y-T*.42>yy+h;
  y=order.find(yy=>gap(yy)>=R&&free(yy))??order.find(yy=>gap(yy)>=R)??y}}
 round(cx-w/2,y,w,h,9,"#fffaf5f5");label(text,cx,y+guideFont+2,font,tint);}
function draw(time){if(!s)return;ctx.save();try{if(TR){ctx.transform(0,1,1,0,0,0);MIR=true}drawFrame(time)}finally{MIR=false;ctx.restore()}}
// The outro is a landscape scene; a transposed board letterboxes it upright.
function outroFrame(time){if(!MIR)return drawOutro(time);ctx.save();ctx.transform(0,1,1,0,0,0);MIR=false;try{ctx.fillStyle="#fff0d8";ctx.fillRect(0,0,588,420);ctx.fillStyle="#eac9bc";ctx.fillRect(0,420,588,420);/* letterbox bands continue the public outro sky's own top and bottom colours */const k=588/840;ctx.translate(0,(840-588*k)/2);ctx.scale(k,k);drawOutro(time)}finally{MIR=true;ctx.restore()}}
// Room picture slots: one per room, shown on the room sticker beside the untouched board. Each slot points at
// art/room-NN.webp; the picture shows only once it has loaded, and a missing file leaves the sticker as it was (no broken image).
// Room stickers: only the rooms listed in ROOM_ART_READY (room numbers 1-16) have a picture in art/, and only those are
// requested; every other room asks for no file (a missing room-NN.webp was an HTTP 404 and a console error, APPEAL.md
// 2026-12-21) and keeps the ROOM_MOTIF mark on the wall band. When room-NN.webp lands in art/, add NN here
// (scripts/test-pawsibly-vip-classic-art.mjs fails until the list and art/ agree).
const ROOM_ART_READY=[];
const ROOM_ART=Array.from({length:16},(_,i)=>ROOM_ART_READY.includes(i+1)?"/pawsibly-innocent/art/room-"+String(i+1).padStart(2,"0")+".webp":null);
const ROOM_MOTIF={lounge:"☀",kitchen:"♡",laundry:"☁",bedroom:"☾",library:"✦",plants:"❀",night:"✧",final:"★"};
function drawFrame(time){if(window.__PAWSIBLY_HOSTED_PAUSED__){requestAnimationFrame(draw);return;}if(s.outro){outroFrame(time);if(time-s.outro.startedAt>=s.outro.duration)endOutro();requestAnimationFrame(draw);return}const g=ctx.createLinearGradient(0,0,840,588);g.addColorStop(0,s.scene.wall);g.addColorStop(1,s.scene.floor[1]);ctx.fillStyle=g;ctx.fillRect(0,0,840,588);
for(let y=0;y<H;y++)for(let x=0;x<W;x++){const px=x*T,py=y*T;tileArt(px+T/2,py+T/2,x,y);if(s.grid[y][x]==="S")sofaDraw(px+T/2,py+T/2)}
roomDecor(time);
 if(s.coverTiles)for(const [x,y] of s.coverTiles){round(x*T+6,y*T+6,T-12,T-12,12,"#7886b65e");label("☾",...off(x*T+42,y*T+42,0,8),"bold 28px system-ui","#5b6388");}
 if(s.leafTiles)for(const [x,y] of s.leafTiles){const px=x*T+8,py=y*T+8;round(px,py,T-16,T-16,13,"#dfb96d70");ctx.save();ctx.strokeStyle="#946e33";ctx.lineWidth=2;ctx.setLineDash([3,5]);ctx.strokeRect(px+4,py+4,T-24,T-24);ctx.restore();label(s.gardenRustles.has(x+","+y)?"✓":"♧",...off(x*T+42,y*T+42,0,8),"bold 29px system-ui","#7c6936");}
 if(s.creak&&!isGardenLeaf(s.creak)&&(s.creakAlways||!s.creakTriggered)){
  const x=s.creak.x*T+8,y=s.creak.y*T+8;
  round(x,y,T-16,T-16,13,"#f7bf7160");
  ctx.save();ctx.strokeStyle="#ba8143";ctx.lineWidth=2;ctx.setLineDash([4,6]);ctx.strokeRect(x+4,y+4,T-24,T-24);ctx.restore();
  label("~",...off(x+T/2-8,y+T/2-8,0,14),"bold 31px Nunito, system-ui","#a66f52");
 }
 // Stealth heatmap uses exactly the same line-of-sight rule as the guard AI.
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  const p={x,y};if(!pass(p)||!visible(p))continue;
  const near=Math.abs(s.human.x-x)+Math.abs(s.human.y-y)<=1;
  round(x*T+8,y*T+8,T-16,T-16,12,near?"#d94b6c86":"#d56caa67");
  if(near){ctx.save();ctx.strokeStyle="#db6478a0";ctx.lineWidth=2;ctx.strokeRect(x*T+9,y*T+9,T-18,T-18);ctx.restore();}
 }
ctx.strokeStyle="#e3caba";ctx.lineWidth=4;ctx.strokeRect(3,3,834,582);
if(s.got>=NEED){round(s.door.x*T+10,s.door.y*T+14,64,66,20,"#8fba9c");round(s.door.x*T+16,s.door.y*T+20,52,54,15,"#e0f5db")}else{round(s.door.x*T+10,s.door.y*T+14,64,66,20,"#d997aa");round(s.door.x*T+16,s.door.y*T+20,52,54,15,"#ffcbda")}
label("⌂",...off(s.door.x*T+42,s.door.y*T+42,0,16),"bold 42px system-ui",s.got>=NEED?"#326a48":"#9a426c");
label(s.got>=NEED?"✓":Math.max(0,NEED-s.got)+"🐟",...off(s.door.x*T+42,s.door.y*T+42,0,33),"bold 14px system-ui",s.got>=NEED?"#2c7753":"#923b60");
for(const p of s.boxes)boxDraw(p.x*T+42,p.y*T+42);
for(const p of s.vases)vaseDraw(p.x*T+42,p.y*T+42,s.broken.has(key(p)),time);
for(const p of s.fish)if(!s.taken.has(key(p)))fishDraw(p.x*T+42,p.y*T+40,time);
// A quiet in-world first action cue, not another blocking explanation panel.
// It disappears as soon as the player takes a step; it does not change difficulty.
if(firstHeistActive()&&s.steps===0&&s.got===0&&!menuOpen&&!aimingYarn){
 const firstFish=s.fish.find(f=>Math.abs(f.x-s.cat.x)+Math.abs(f.y-s.cat.y)===1&&!s.taken.has(key(f)));
 if(firstFish){
  const fx=(firstFish.x+.5)*T,fy=(firstFish.y+.5)*T;
  ctx.save();
  ctx.strokeStyle='#fff4c6';ctx.lineWidth=4;
  ctx.shadowColor='#db8cba';ctx.shadowBlur=15;
  ctx.beginPath();ctx.arc(fx,fy,33+3*Math.sin(time*.006),0,Math.PI*2);ctx.stroke();
  ctx.restore();
  guideTag(firstFish,lang==='zh'?'点这条鱼':'Tap fish',TR?40:-70,'#895679');
 }
}
if(s.yarnBall&&!s.itemsTaken.has("yarn")){yarnDraw((s.yarnBall.x+.5)*T,(s.yarnBall.y+.5)*T,time);if(equal(s.coachTile,s.yarnBall)&&!aimingYarn)guideTag(s.yarnBall,lang==="zh"?"点此捡毛球":"Pick up yarn",30,"#784d91");}
if(s.relic&&!s.itemsTaken.has("relic"))relicDraw((s.relic.x+.5)*T,(s.relic.y+.5)*T,time,s.index);
if(s.light&&!s.itemsTaken.has("light"))lampDraw((s.light.x+.5)*T,(s.light.y+.5)*T,false,time);
if(s.milk&&!s.itemsTaken.has("milk"))milkDraw((s.milk.x+.5)*T,(s.milk.y+.5)*T);
if(s.vacuum){const vx=s.vacuum.x*T,vy=s.vacuum.y*T;round(vx+5,vy+6,T-10,T-12,12,"#eb869d44");vacuumDraw((s.vacuum.x+.5)*T,(s.vacuum.y+.5)*T,time);}
// Pounce landing tiles reuse the public game's own aim marks as they are (no new art). The dot is public game.js:1142's route-step draw,
// shape(..,5,"#c07fa8aa"): a landing tile is the cat's next step, which is what a route dot means. While aiming, the ring is public
// game.js:1141's yarn-preview dashed ring (#ad4ec9, width 4, dash 7/6, radius 30+sin).
{const show=pounceAim||(pounceIntro()&&!route.length);if(show)for(const t of pounceTargets()){const px=(t.x+.5)*T,py=(t.y+.5)*T;if(pounceAim){ctx.save();ctx.strokeStyle="#ad4ec9";ctx.lineWidth=4;ctx.setLineDash([7,6]);ctx.beginPath();ctx.arc(px,py,30+Math.sin(time*.008)*3,0,Math.PI*2);ctx.stroke();ctx.restore()}shape(px,py,5,"#c07fa8aa")}}
if(aimingYarn){for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(yarnTarget({x,y}))shape((x+.5)*T,(y+.5)*T,4,"#a367c999");if(yarnCursor&&!yarnTarget(yarnCursor)){const px=(yarnCursor.x+.5)*T,py=(yarnCursor.y+.5)*T;ctx.save();ctx.strokeStyle="#8a7f93";ctx.lineWidth=3;ctx.setLineDash([5,6]);ctx.beginPath();ctx.arc(px,py,28,0,Math.PI*2);ctx.stroke();ctx.restore();label("×",...off(px,py,0,9),"bold 26px system-ui","#8a7f93")}if(yarnPreview&&yarnTarget(yarnPreview)){const px=(yarnPreview.x+.5)*T,py=(yarnPreview.y+.5)*T;ctx.save();ctx.strokeStyle="#ad4ec9";ctx.lineWidth=4;ctx.setLineDash([7,6]);ctx.beginPath();ctx.arc(px,py,30+Math.sin(time*.008)*3,0,Math.PI*2);ctx.stroke();ctx.restore();yarnDraw(px,py,time)}}
if(route.length){for(const p of route.slice(0,12))shape((p.x+.5)*T,(p.y+.5)*T,5,"#c07fa8aa")}
if((route.length||s.routePause)&&s.routeTarget){const p=s.routeTarget,x=p.x*T+42,y=p.y*T+42;ctx.save();ctx.strokeStyle="#6c507e";ctx.lineWidth=3;ctx.setLineDash([6,4]);ctx.beginPath();ctx.arc(x,y,29,0,Math.PI*2);ctx.stroke();ctx.restore();}
if(s.routePause&&s.routeStop){const p=s.routeStop;round(p.x*T+7,p.y*T+7,T-14,T-14,11,"#d97b7b42");label("Ⅱ",...off(p.x*T+42,p.y*T+42,25,-23),"bold 19px system-ui","#a94358");}if(s.noise){
 yarnDraw((s.noise.x+.5)*T,(s.noise.y+.5)*T,time);
 ctx.save();ctx.strokeStyle="#af6bcb88";ctx.lineWidth=4;ctx.setLineDash([5,9]);ctx.beginPath();ctx.moveTo((s.human.x+.5)*T,(s.human.y+.5)*T);ctx.lineTo((s.noise.x+.5)*T,(s.noise.y+.5)*T);ctx.stroke();ctx.restore();
 boardLabel("?",...off((s.noise.x+.5)*T,(s.noise.y+.5)*T,0,-27),"bold 30px system-ui","#9d5fbc");
}
if(s.throwTrail&&time-s.throwTrail.at<950){const from=s.throwTrail.from,to=s.throwTrail.to,f=Math.max(0,Math.min(1,(time-s.throwTrail.at)/650));
 const sx=(from.x+.5)*T,sy=(from.y+.5)*T,ex=(to.x+.5)*T,ey=(to.y+.5)*T;
 const [x,y]=off(sx+(ex-sx)*f,sy+(ey-sy)*f,0,-65*Math.sin(f*Math.PI)),[qx,qy]=off((sx+ex)/2,(sy+ey)/2,0,-110);
  yarnDraw(x,y,time);ctx.save();ctx.globalAlpha=.28;ctx.strokeStyle="#c785bc";ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(sx,sy);ctx.quadraticCurveTo(qx,qy,ex,ey);ctx.stroke();ctx.restore();
}
if(s.guardTarget&&!equal(s.guardTarget,s.human)&&!["sleep","distracted"].includes(s.guardMode)){
 const pursuit=pathTo(s.human,s.guardTarget,true,s.guardMode==="investigate").slice(0,5);
 const tint=s.guardMode==="investigate"?"#a779d0aa":(s.guardMode==="chase"||s.guardMode==="search"?"#e76c81aa":s.guardMode==="curious"?"#e7aa56cc":"#67b7b1aa");
 pursuit.forEach((p,i)=>{shape((p.x+.5)*T,(p.y+.5)*T,Math.max(4,9-i),tint)});
}
if(s.alert>0||s.finalAlert){
 const listening=s.guardMode==="investigate";
 ellipse(...off((s.human.x+.5)*T,(s.human.y+.5)*T,0,7),MIR?29:37,MIR?37:29,listening?"#b490d944":"#fa999744");
  boardLabel(listening?"?":"!",...off((s.human.x+.5)*T,(s.human.y+.5)*T,25,-33),"bold 26px Fredoka,system-ui",listening?"#9b66b8":"#e76e7a");
}
const hu=s.human,ca=s.cat;
 // Both the owner and cat use the same smooth animation window.
 const leaping=!!s.leapAt&&s.leapAt===s.movedAt,catGlide=Math.min(1,Math.max(0,(time-(s.movedAt||0))/(leaping?230:170)));
 const catEase=catGlide*catGlide*(3-2*catGlide);
 const catX=(s.catFrom.x+(ca.x-s.catFrom.x)*catEase+.5)*T;
 const catY=(s.catFrom.y+(ca.y-s.catFrom.y)*catEase+.5)*T;
 const hop=(catGlide>0&&catGlide<1?Math.sin(catGlide*Math.PI)*(reduceMotion?0:7):0);
 // Brief in-between frames make the owner's reaction and chase readable.
 const glide=Math.min(1,Math.max(0,(time-(s.humanMovedAt||0))/155));
 const easing=glide*glide*(3-2*glide);
 const hx=(s.humanFrom.x+(hu.x-s.humanFrom.x)*easing+.5)*T;
 const hy=(s.humanFrom.y+(hu.y-s.humanFrom.y)*easing+.5)*T;
 if(MIR)humanDraw(Math.max(57,Math.min(804,hx+10)),hy,time);else humanDraw(hx,Math.max(57,Math.min(552,hy+10)),time);
 // Occupied collectibles must remain legible above an owner or vacuum.
 for(const obstacle of [s.human,s.vacuum])if(obstacle&&s.fish.some(f=>equal(f,obstacle)&&!s.taken.has(key(f)))){
  const x=obstacle===s.human?hx:(obstacle.x+.5)*T,y=obstacle===s.human?hy:(obstacle.y+.5)*T;
  scr(x,y,(sx,sy,w)=>{const px=Math.min(w-36,sx+17),py=Math.max(5,sy-46);
   round(px,py,31,28,9,"#fff8ec");label("🐟",px+15,py+21,"19px system-ui","#8c6082");});
 }
 // In-world intent follows the owner, but never overlaps their reaction speech.
 const speaking=s.reaction&&s.steps<=s.reactionUntil&&time-(s.reactionAt||0)<1850;
 if(!speaking&&!s.yarnAnimating&&!s.done){
  const tags={
   patrol:[lang==="zh"?"巡逻":"PATROL","#fffcf4","#685970"],
   curious:[lang==="zh"?"听声":"HEARD","#fff0d6","#855e36"],
   investigate:[lang==="zh"?"调查":"CHECK","#f1e0ff","#7c4e9e"],
   chase:[lang==="zh"?"追猫":"CHASE","#ffe2e2","#ae3e60"],
   guard:[lang==="zh"?"守着":"GUARD","#ffe2e2","#ae3e60"],
   search:[lang==="zh"?"找猫":"SEARCH","#fff0da","#995c43"],
   distracted:[lang==="zh"?"分心":"BUSY","#e4faeb","#417a60"],
   sleep:[lang==="zh"?"睡觉":"ASLEEP","#eef0fa","#65709a"]
  };
  const tag=tags[s.guardMode]||tags.patrol;
  scr(hx,hy,(sx,sy,w)=>{const font="bold "+tagFont+"px Nunito,system-ui";ctx.font=font;
    const tw=Math.max(86,(ctx.measureText(tag[0])?.width||0)+18),th=Math.max(27,tagFont+14);
    const bx=Math.max(tw/2+8,Math.min(w-tw/2-10,sx+42)),by=Math.max(MIR?th/2+6:92,sy-37);
    round(bx-tw/2,by-15,tw,th,12,tag[1]);
    label(tag[0],bx,by+4+(th-27)/2,font,tag[2]);});
 }
 if(speaking){
  const reactions={
   spotted:lang==="zh"?"！发现小猫！":"! KITTY!",
   footsteps:lang==="zh"?"谁在那里？":"WHO'S THERE?",
   fish:lang==="zh"?"我的鱼呢？！":"MY FISH?!",
   vase:lang==="zh"?"花瓶！":"MY VASE!",
   wake:lang==="zh"?"什么声音？":"WHAT WAS THAT?",
    "yarn-heard":lang==="zh"?"咦？毛球的声音！":"WHAT WAS THAT?",
    "yarn-found":lang==="zh"?"好可疑的毛球……":"A YARN BALL?",
    "yarn-suspicious":lang==="zh"?"怎么又是毛球！":"NOT AGAIN!"
  };
  const msg=reactions[s.reaction]||"?";
  scr(hx,hy,(sx,sy,w)=>{const f=Math.max(14,tagFont),font="bold "+f+"px Nunito,system-ui";ctx.font=font;
    const bw=Math.max(172,(ctx.measureText(msg)?.width||0)+24),bh=Math.max(34,f+20);
    const bx=Math.max(bw/2+9,Math.min(w-bw/2-14,sx)),by=Math.max(MIR?27:77,sy-64);
    round(bx-bw/2,by-21,bw,bh,14,"#fffdf3ef");
    label(msg,bx,by+2+(bh-34)/2,font,"#805875");});
 }
 if(s.yarnAnimating){
   if(!speaking)boardLabel(lang==="zh"?"去看看！":"CHECKING!",...off(hx,hy,0,-50),"bold 14px Nunito,system-ui","#9b58b8");
   // Show the investigation movement rather than teleporting at 240ms/step.
   const bx=(s.noise.x+.5)*T,by=(s.noise.y+.5)*T;
   ctx.save();ctx.strokeStyle="#bd7fc9aa";ctx.lineWidth=3;ctx.setLineDash([6,7]);
   ctx.beginPath();ctx.moveTo(hx,hy);ctx.lineTo(bx,by);ctx.stroke();ctx.restore();
 }
 if(s.sleepTurns>0){boardLabel("Z z z",...off(hx,hy,0,-41+Math.sin(time*.004)*3),"bold 18px Nunito, system-ui","#816d9e");}
 {const lo=save.cat===2?64:51,d=hidden(ca)?17-hop:9+Math.sin(time*.007)*2-hop;
 if(MIR)catDraw(Math.max(lo,Math.min(804,catX+d)),catY,time);else catDraw(catX,Math.max(lo,Math.min(552,catY+d)),time);
 if(hidden(ca))scr((ca.x+.5)*T,(ca.y+.5)*T,(sx,sy)=>{round(sx-27,sy+3,54,27,5,"#e2b380");label("♡",sx,sy+25,"19px system-ui","#c18395")})}
if(s.exposure>0&&!s.done){ctx.save();ctx.strokeStyle=s.exposure>=detectionLimit()?"#ed435e":"#f59b45";ctx.lineWidth=5;ctx.beginPath();ctx.arc((ca.x+.5)*T,(ca.y+.5)*T,34+Math.sin(time*.012)*4,0,Math.PI*2);ctx.stroke();ctx.restore()}
if(firstHeistActive()&&!menuOpen&&aimingYarn&&equal(s.coachTile,FIRST_HEIST_YARN))guideTag(FIRST_HEIST_YARN,lang==="zh"?"扔到这里":"Throw here",34,"#784d91");
 if(firstHeistActive()&&!menuOpen&&!aimingYarn&&!s.yarnAnimating){if(!s.started){guideTag(s.cat,lang==="zh"?"你的小猫":"Your cat",TR?-66:38);guideTag(s.human,lang==="zh"?"主人":"Owner",36,"#9b415f");guideTag(s.door,lang==="zh"?"猫门 · 需3条鱼":"Exit · 3 fish",-69);}else if(s.got>=NEED&&s.exposure===0&&equal(s.coachTile,s.door)){guideTag(s.door,lang==="zh"?"从这里逃走！":"Escape here!",-69,"#376a48");}}
if(!s.started&&!s.done&&!firstHeistActive())scr((s.cat.x+.5)*T,(s.cat.y+.5)*T,(sx,sy,w)=>{const f=Math.max(15,tagFont),font="bold "+f+"px Nunito, system-ui";ctx.font=font;const bw=Math.max(225,(ctx.measureText(tr("startHint"))?.width||0)+24),bh=Math.max(38,f+22);const x=Math.min(w-bw-5,Math.max(6,sx-62));let y=Math.max(MIR?8:65,sy-141);if(MIR&&sy-141<8)y=sy+50;round(x,y,bw,bh,14,"#fffdf5ef");label(tr("startHint"),x+Math.floor(bw/2),y+bh/2+6,font,"#8a5773");});
for(let i=fx.length-1;i>=0;i--){const p=fx[i];shape(p.x,p.y,Math.max(1,p.life/8),p.col);p.x+=MIR?p.dy:p.dx;p.y+=MIR?p.dx:p.dy;p.dy+=.07;p.life--;if(p.life<0)fx.splice(i,1)}requestAnimationFrame(draw)}
function canvasTile(e){const rect=c.getBoundingClientRect(),fx=(e.clientX-rect.left)/rect.width,fy=(e.clientY-rect.top)/rect.height;if(TR)return {x:Math.floor(fy*840/T),y:Math.floor(fx*588/T)};return {x:Math.floor(fx*W),y:Math.floor((fy*CH()-BAND)/T)}}
// Arrow keys follow the screen, so a transposed board swaps their axes.
const screenDir=v=>v&&TR?[v[1],v[0]]:v;
function onClick(e){if(s?.outro){endOutro();return}if(s.done||menuOpen)return;const p=canvasTile(e);if(p.x<0||p.x>=W||p.y<0||p.y>=H)return;if(aimingYarn)throwYarnTo(p);else command(p.x,p.y)}
function share(){
 if(window.PawsiblyGamePixHosted)return;
 const d2=!daily&&stage>=8,n=daily?9:d2?stage-7:stage+1,roomZh=(d2?'第二天第 ':'第 ')+n+' 关',roomEn=(d2?'Day 2 room ':'room ')+n;
 const score=Math.max(0,Math.floor(Number(s?.score)||0));
 const isWin=!!s?.winning;
 const message=lang==="zh"
  ?(isWin?'我在《猫猫绝对无辜！》'+roomZh+'成功偷鱼，拿了 '+score+' 分！你能比我更调皮吗？':
           '我在《猫猫绝对无辜！》'+roomZh+'挑战了 '+score+' 分。来试试能不能偷走三条鱼！')
  :(isWin?'I stole the fish in '+roomEn+' of Pawsibly Innocent! and scored '+score+'. Can you beat my escape?':
           'I scored '+score+' in '+roomEn+' of Pawsibly Innocent! Can you sneak out with three fish?');
 const link=new URL("https://morrowwish.vercel.app/pawsibly-innocent/");
 if(daily)link.searchParams.set("daily","1");else if(!d2)link.searchParams.set("room",String(stage+1));
 if(!d2)link.searchParams.set("beat",String(score));
 window.MorrowwishSocialShare.open({
  title:lang==="zh"?'猫猫绝对无辜！':'Pawsibly Innocent!',
  message,score,language:lang,
  url:link.toString(),
  meta:{game:'pawsibly-innocent',level:daily?9:stage+1}
 });
}

// No CrazyGames external links or custom fullscreen; platform supplies its own chrome.
// Explicit ?platform=crazygames also permits QA at the exact developer iframe size.
const cgEmbed=/(?:^|\/\/)(?:[^/]*\.)?crazygames\.com(?:\/|$)/i.test(document.referrer||"")||
 /(?:[?&])platform=crazygames(?:&|$)/.test(window.location?.search||"");
if(cgEmbed) document.documentElement.classList.add("cg-embedded");

// Result controls require a fresh pointer gesture inside the result panel.
// A winning canvas tap can reveal the panel during pointerup, before Chromium
// dispatches the compatibility click. Never let that tap activate a result action.
let resultGesture=false;
window.addEventListener("pointerdown",e=>{resultGesture=$("overlay").contains(e.target)&&!$("overlay").hidden;},true);
$("overlay").addEventListener("click",e=>{if(e.detail>0&&!resultGesture){e.preventDefault();e.stopImmediatePropagation();}},true);
// A tap is one action; dragging a finger over the board is not a tap.
let fingerTap=null;
c.addEventListener("pointerdown",e=>{
 if(e.pointerType==="touch"){
  if(e.isPrimary===false)return;
  fingerTap={id:e.pointerId,x:e.clientX,y:e.clientY};return;
 }
 if(e.button!==undefined&&e.button!==0)return;
 onClick(e);
});
c.addEventListener("pointerup",e=>{
 if(e.pointerType!=="touch"||!fingerTap||e.pointerId!==fingerTap.id)return;
 const dx=e.clientX-fingerTap.x,dy=e.clientY-fingerTap.y;
 fingerTap=null;
 if(dx*dx+dy*dy>196)return;
 onClick(e);
});
c.addEventListener("pointercancel",()=>{fingerTap=null});
c.addEventListener("pointermove",e=>{if(aimingYarn){const p=canvasTile(e);yarnPreview=yarnTarget(p)?p:null;yarnCursor=null}});c.addEventListener("pointerleave",()=>{if(!yarnCursor)yarnPreview=null});window.addEventListener("keydown",e=>{if(e.key==="Escape"&&menuOpen){e.preventDefault();if(!$("resetConfirm").hidden)cancelResetConfirm();else closeMenu();return}
 if(menuOpen)return;
 if(TR&&/^(Arrow(Up|Down|Left|Right)|[wasd])$/.test(e.key)&&!["INPUT","TEXTAREA","SELECT"].includes(e.target?.tagName)){keyBoard=true;fitCanvasPixels()}
 if(s?.outro){if(["Escape","Enter"," "].includes(e.key)){e.preventDefault();endOutro()}return}
 if(e.key==="Escape"&&s?.done&&!$("overlay").hidden){e.preventDefault();closeResult();return}
  if(e.key==="Escape"&&pounceAim){e.preventDefault();setPounceAim(false);return}if(e.key==="Escape"&&aimingYarn){e.preventDefault();setYarnAim(false);return}if(e.key==="."&&!["INPUT","TEXTAREA","SELECT"].includes(e.target?.tagName)){e.preventDefault();waitTurn();return}if(aimingYarn&&!["INPUT","TEXTAREA","SELECT"].includes(e.target?.tagName)){const m=screenDir({ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0],w:[0,-1],s:[0,1],a:[-1,0],d:[1,0]}[e.key]);if(m){e.preventDefault();const b=yarnCursor||s.cat;yarnCursor={x:Math.max(0,Math.min(W-1,b.x+m[0])),y:Math.max(0,Math.min(H-1,b.y+m[1]))};yarnPreview=yarnTarget(yarnCursor)?{...yarnCursor}:null;return}if(yarnCursor&&(e.key==="Enter"||e.code==="Space"||e.key===" ")){e.preventDefault();throwYarnTo({...yarnCursor});return}}if((e.code==="Space"||e.key===" ")&&!["INPUT","TEXTAREA","SELECT","BUTTON"].includes(e.target?.tagName)){e.preventDefault();throwYarn();return}const k=screenDir({ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0],w:[0,-1],s:[0,1],a:[-1,0],d:[1,0]}[e.key.length===1?e.key.toLowerCase():e.key]);if(k&&!["INPUT","TEXTAREA","SELECT"].includes(e.target?.tagName)){e.preventDefault();if(e.shiftKey){if(!e.repeat&&pounceAllowed()&&!pounceTo({x:s.cat.x+2*k[0],y:s.cat.y+2*k[1]}))popup("blocked")}else single(...k)}});

$("menuButton").onclick=()=>openMenu("rooms");
$("resetGameQuick").onclick=showResetConfirm;
$("cancelReset").onclick=cancelResetConfirm;
$("confirmReset").onclick=resetAllProgress;
$("resetConfirm").addEventListener("pointerdown",e=>{if(e.target===$("resetConfirm"))cancelResetConfirm()});
$("bonusQuick").onclick=()=>openMenu("rooms");
$("quickHelp").onclick=()=>openMenu("help");
$("guideHelp").onclick=()=>openMenu("help");
$("menuClose").onclick=closeMenu;
$("gameMenu").addEventListener("pointerdown",e=>{if(e.target===$("gameMenu"))closeMenu()});
document.querySelectorAll("[data-game-tab]").forEach(el=>el.onclick=()=>setMenuTab(el.getAttribute("data-game-tab")));
$("wait").onclick=waitTurn;
$("restart").onclick=()=>openMenu("replay");
window.addEventListener("click",e=>{if(e.target?.id==="mw-fullscreen-toggle"&&menuOpen)closeMenu()});
$("retryRoomAction").onclick=()=>{metric("game_retry");init(stage,daily)};
if($("replayTutorial"))$("replayTutorial").onclick=()=>init(0,false,true);
if($("skipTutorial"))$("skipTutorial").onclick=()=>{if(!firstHeistActive())return;s.coachSkipped=true;closeMenu();syncUI();};
$("retryResult").onclick=()=>{metric("game_retry");init(stage,daily)};
$("nextResult").onclick=()=>{if(!s.winning)metric("game_retry");init(s.winning&&!daily?Math.min(ROOMS.length-1,stage+1):stage,daily)};
$("shareResult").onclick=share;
$("closeResult").onclick=closeResult;
 $("catUnlocks").onclick=e=>{
  const control=e.target.closest?.("[data-equip-cat]");if(!control)return;
  const i=Number(control.dataset.equipCat);
  if(!Number.isInteger(i)||i<0||i>=fur.length||allStars()<fur[i][3])return;
  save.cat=i;saveGame();renderNewCatUnlocks();audio("meow");
 };
$("tool")&&($("tool").onclick=throwYarn);
$("sound").onclick=()=>{window.MorrowwishAudio?.toggle?.();$("sound").textContent=tr(window.MorrowwishAudio?.isEnabled?.()?"soundOn":"soundOff")};
window.addEventListener("morrowwish-language-change",e=>{lang=(e?.detail?.lang||window.MorrowwishI18n?.get?.()||savedLang())==="en"?"en":"zh";translateUI();syncUI();refreshToasts();if(s.done)finishOverlayTranslate()});
function finishOverlayTranslate(){syncResultActions();renderNewCatUnlocks();$("resultTitle").textContent=resultHeading();$("resultDesc").textContent=resultDescription();renderResultBreakdown();$("resultScore").textContent=resultLine();$("resultStarGuide").textContent=resultStarGuide();if($("resultUnlocks"))$("resultUnlocks").textContent=resultLoot();$("retryResult").textContent=tr("tryAgain");$("nextResult").textContent=nextResultLabel();$("shareResult").textContent=tr("share");$("closeResult").setAttribute("aria-label",lang==="zh"?"关闭结算":"Close results");$("closeResult").title=lang==="zh"?"关闭结算":"Close results"}
/* ==== VIP module: tricks (猫猫小把戏) — owner: tricks builder ==== */
// Three once-per-room cat verbs. The player carries two (the loadout, changeable before the first move of a room).
// Innocent face turns one capture into an "aww"; Loaf hides a still cat unless the owner is adjacent; Zoomies fits two single
// steps into one owner turn. Never active in the room-1 tutorial. Unlocks live in save.vip.tricks; a rank module may call unlock(id).
const TRICK_IDS=["face","loaf","zoomies"],TRICK_GLYPH={face:"😇",loaf:"🐈",zoomies:"💨"};
const TRICK_TX={
 en:{face:"Innocent face",loaf:"Loaf",zoomies:"Zoomies",faceDesc:"Automatic: your first capture becomes an aww. No heart lost.",loafDesc:"Stay put 1 turn as a cushion. Unseen unless the owner is right beside you.",zoomiesDesc:"Your next 2 steps take 1 owner turn. Corners allowed.",
  word:"Tricks",title:"Cat tricks · carry 2",swap:"Pick 2 before your first move.",locked:"Loadout locked until the next room.",ready:"Ready",used:"Used",auto:"Auto",notCarried:"Not carried",carry:"Carry",carried:"✓ Carried",close:"Close tricks",
  loafing:"Loafing",zoomLeft:"{n} left",fresh:"NEW",news:"New cat trick: {name}! Tap 🎭 Tricks to see it.",aww:"Owner: …too cute. Fine.",loafOn:"Loaf: a cushion for this turn. Your next step or Wait ends it.",zoomOn:"Zoomies! Your next 2 steps take only 1 owner turn.",zoomOne:"Zoomies: 1 more step, then the owner moves.",aria:"Cat tricks"},
 zh:{face:"无辜脸",loaf:"揣手装抱枕",zoomies:"跑酷",faceDesc:"自动：第一次被抓时卖个萌，不扣心。",loafDesc:"原地揣手一回合；主人不贴到身边就看不见你。",zoomiesDesc:"接下来 2 步只算主人 1 回合，可以拐弯。",
  word:"把戏",title:"猫猫小把戏 · 可带 2 个",swap:"第一步之前可以更换。",locked:"本关已开始，携带的把戏已锁定。",ready:"可用",used:"已用",auto:"自动",notCarried:"未携带",carry:"携带",carried:"✓ 已携带",close:"关闭把戏",
  loafing:"揣手中",zoomLeft:"还剩 {n} 步",fresh:"新",news:"解锁新把戏：{name}！点「🎭 把戏」查看。",aww:"主人：……好可爱，算了",loafOn:"揣手装抱枕：只管这一回合，下一步或等待就露馅。",zoomOn:"跑酷！接下来 2 步，主人只走 1 回合。",zoomOne:"跑酷：再走 1 步，主人才会动。",aria:"猫猫小把戏"}
};
const trickT=(k,l=lang)=>TRICK_TX[l==="zh"?"zh":"en"][k]||k;
function trickSave(){
 if(!save.vip||typeof save.vip!=="object")save.vip={};
 const t=save.vip.tricks&&typeof save.vip.tricks==="object"?save.vip.tricks:(save.vip.tricks={});
 const has=(a,id)=>Array.isArray(a)&&a.includes(id);
 t.unlocked=TRICK_IDS.filter(id=>has(t.unlocked,id));t.seen=TRICK_IDS.filter(id=>has(t.seen,id));
 const lo=(Array.isArray(t.loadout)?t.loadout:[]).filter((id,i,a)=>t.unlocked.includes(id)&&a.indexOf(id)===i).slice(0,2);
 for(const id of t.unlocked)if(lo.length<2&&!lo.includes(id))lo.push(id);
 t.loadout=lo;return t;
}
function trickUnlock(id){if(!TRICK_IDS.includes(id))return false;const t=trickSave();if(!t.unlocked.includes(id)){t.unlocked.push(id);trickSave();saveGame()}return true}
function trickActive(){return !!s&&!!s.tricks&&!(!daily&&s.index===0)&&!firstHeistActive()}
const trickCarried=id=>trickActive()&&trickSave().loadout.includes(id);
const trickReady=id=>trickCarried(id)&&!s.tricks.used[id];
const trickLoafing=()=>!!s?.tricks?.loafAt&&equal(s.cat,s.tricks.loafAt);
function trickState(id){if(!trickCarried(id))return trickT("notCarried");if(id==="zoomies"&&s.tricks.zoom>0)return trickT("zoomLeft").replace("{n}",s.tricks.zoom);if(id==="loaf"&&trickLoafing())return trickT("loafing");if(s.tricks.used[id])return trickT("used");return id==="face"?trickT("auto")+" · "+trickT("ready"):trickT("ready")}
function trickRows(){return trickActive()?trickSave().unlocked.map(id=>TRICK_GLYPH[id]+" "+trickT(id)+" · "+trickState(id)):[]}
const trickSwapOpen=()=>trickActive()&&!s.started&&!s.done&&!Object.keys(s.tricks.used).length&&trickSave().unlocked.length>2;
function trickCarry(id){
 if(!trickSwapOpen()||!trickSave().unlocked.includes(id))return false;
 const t=trickSave();if(!t.loadout.includes(id)){t.loadout=t.loadout.length<2?[...t.loadout,id]:[t.loadout[1],id];saveGame()}
 syncUI();return true;
}
function trickUse(id){
 if(!s||s.done||menuOpen||aimingYarn||s.yarnAnimating||id==="face"||!trickReady(id))return false;
 trickPanelOpen=false;
 if(id==="loaf"){s.tricks.used.loaf=true;s.tricks.zoom=0;s.tricks.loafAt={...s.cat};s.tricks.loafTurns=0;waitTurn();if(!s.done&&s.exposure===0)popup(trickT("loafOn"));syncUI();return true}
 s.tricks.used.zoomies=true;s.tricks.zoom=2;pounceAim=false;stopWalking();clearFlash();audio("pickup");popup(trickT("zoomOn"));syncUI();return true;
}
vipOn("roomStart",()=>{
 s.tricks={used:{},loafAt:null,zoom:0,news:null};trickPanelOpen=false;
 const want={face:save.unlocked>=1||(!daily&&s.index>=1),loaf:save.unlocked>=2,zoomies:save.unlocked>=4};
 for(const id of TRICK_IDS)if(want[id])trickUnlock(id);
 if(!trickActive())return;
 const t=trickSave(),fresh=t.unlocked.filter(id=>!t.seen.includes(id));
 if(fresh.length){t.seen=TRICK_IDS.filter(id=>t.seen.includes(id)||fresh.includes(id));saveGame();s.tricks.news=fresh;popup(trickNews())}
});
const trickNews=()=>trickT("news").replace("{name}",s.tricks.news.map(id=>trickT(id)).join(" / "));
// A still, loafing cat is hidden from everyone farther than one tile.
vipOn("visible",p=>{if(trickLoafing()&&equal(p,s.cat)&&trickActive()&&ownerDistance(p)>1)return false});
// Loaf covers exactly the owner turn it was used on: the next owner turn (a Wait, or anything else that passes a turn) ends it.
vipOn("ownerTurn",()=>{if(!s?.tricks?.loafAt)return;if((s.tricks.loafTurns=(s.tricks.loafTurns||0)+1)>1)s.tricks.loafAt=null});
// Innocent face: the first capture of the room becomes an aww. The owner pauses one turn; nothing is lost.
vipOn("beforeHurt",()=>{
 if(!s?.tricks)return;s.tricks.loafAt=null;
 if(s.done||!trickReady("face"))return;
 s.tricks.used.face=true;stopWalking();stopYarnChase();
 if(equal(s.cat,s.human)){
  if(s.humanFrom&&!equal(s.humanFrom,s.cat)&&pass(s.humanFrom,true))s.human={...s.humanFrom};
  else{const back=[s.catFrom,...neighbors(s.cat)].find(q=>q&&!equal(q,s.cat)&&pass(q));if(back){s.catFrom={...back};s.cat={...back};s.movedAt=performance.now()}}
 }
 s.humanFrom={...s.human};s.humanMovedAt=performance.now();
 s.exposure=0;s.dangerActive=false;s.noise=null;s.yarnDestination=null;s.alert=0;s.lastSeen=null;s.searchTurns=0;s.routePause=null;
 s.distractionTurns=1;s.guardMode="distracted";s.guardTarget={...s.human};s.reaction="";
 audio("meow");throwStars(s.cat,"#ffd78a");popup(trickT("aww"));
 vipHook("suspicion",35);
 return true;
});
// Zoomies: moveTo asks after every step; the first armed single step holds the owner, the second gives the owner its turn.
vipOn("holdOwner",(p,leap)=>{if(!s?.tricks)return;s.tricks.loafAt=null;if(leap||!(s.tricks.zoom>0)||!trickActive())return;s.tricks.zoom--;if(s.tricks.zoom>0)return true});
// UI: one "🎭 Tricks" button in the action row (beside Wait) opens a small chooser over the top of the board.
let trickBtn=null,trickRowEl=null,trickPanel=null,trickPanelOpen=false,trickPanelSteps=0;
function trickEl(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e}
function trickBuild(){
 if(trickBtn)return;
 trickBtn=trickEl("button","trick-button");trickBtn.id="trickButton";trickBtn.type="button";trickBtn.hidden=true;
 trickBtn.onclick=()=>{if(!trickActive()||s.done)return;trickPanelOpen=!trickPanelOpen;trickPanelSteps=s.steps;trickRender()};
 trickPanel=trickEl("div","trick-panel");trickPanel.id="trickPanel";trickPanel.hidden=true;trickPanel.setAttribute("role","group");
 const wait=$("wait");trickRowEl=wait?.parentElement||document.querySelector(".in-game-actions");
 if(trickRowEl?.insertBefore)trickRowEl.insertBefore(trickBtn,wait?.nextSibling||null);
 const field=$("playfield");if(field?.appendChild)field.appendChild(trickPanel);
}
function trickButtonLabel(){
 const live=s.tricks.zoom>0?"zoomies":trickLoafing()?"loaf":null;
 const icon=live?TRICK_GLYPH[live]+" ":"🎭 ",word=live?(live==="loaf"?trickT("loafing"):trickT("zoomies"))+" ":trickT("word")+" ";
 const count=live==="zoomies"?String(s.tricks.zoom):live?"":String(trickSave().loadout.filter(id=>!s.tricks.used[id]).length);
 const fresh=s.tricks.news&&!s.started?" · "+trickT("fresh"):"";
 return [icon,word,count,fresh];
}
function trickRender(){
 trickBuild();
 const on=trickActive()&&trickSave().unlocked.length>0;
 trickBtn.hidden=!on;trickRowEl?.classList?.toggle("has-tricks",on);
 if(!on||s.done||aimingYarn||pounceAim||menuOpen||s.steps!==trickPanelSteps)trickPanelOpen=false;
 if(!on){trickPanel.hidden=true;return}
 const [icon,word,count,fresh]=trickButtonLabel();
 if(trickBtn.replaceChildren)trickBtn.replaceChildren(icon,trickEl("span","trick-word",word),count,trickEl("span","trick-fresh",fresh));else trickBtn.textContent=icon+word+count+fresh;
 trickBtn.disabled=!!s.done;trickBtn.classList.toggle("trick-live",s.tricks.zoom>0||trickLoafing());
 trickBtn.setAttribute("aria-expanded",String(trickPanelOpen));trickBtn.setAttribute("aria-controls","trickPanel");
 trickBtn.setAttribute("aria-label",trickT("aria")+": "+trickRows().join(", "));trickBtn.title=trickT("aria");
 trickPanel.hidden=!trickPanelOpen;
 if(!trickPanelOpen)return;
 trickPanel.setAttribute("aria-label",trickT("aria"));
 if(trickPanel.replaceChildren)trickPanel.replaceChildren();else trickPanel.textContent="";
 const head=trickEl("div","trick-head"),close=trickEl("button","trick-close","✕");
 close.type="button";close.setAttribute("aria-label",trickT("close"));close.title=trickT("close");close.onclick=()=>{trickPanelOpen=false;trickRender()};
 head.appendChild(trickEl("strong","trick-title",trickT("title")));head.appendChild(close);trickPanel.appendChild(head);
 const swap=trickSwapOpen(),note=swap?trickT("swap"):s.started&&trickSave().unlocked.length>2?trickT("locked"):"";
 if(note)trickPanel.appendChild(trickEl("small","trick-note",note));
 const lo=trickSave().loadout;
 for(const id of trickSave().unlocked){
  const row=trickEl("div","trick-row"),use=trickEl("button","trick-use");use.type="button";
  use.appendChild(trickEl("strong","",TRICK_GLYPH[id]+" "+trickT(id)+" · "+trickState(id)));use.appendChild(trickEl("small","",trickT(id+"Desc")));
  use.disabled=id==="face"||!trickReady(id)||!!s.done;use.onclick=()=>trickUse(id);row.appendChild(use);
  if(swap){const on=lo.includes(id),b=trickEl("button","trick-carry",trickT(on?"carried":"carry"));b.type="button";b.setAttribute("aria-pressed",String(on));b.onclick=()=>trickCarry(id);row.appendChild(b)}
  trickPanel.appendChild(row);
 }
}
vipOn("ui",()=>{
 trickRender();if(!trickActive())return;
 const msg=s.tricks.news&&!s.started?trickNews():s.tricks.zoom===2?trickT("zoomOn"):s.tricks.zoom===1?trickT("zoomOne"):trickLoafing()?trickT("loafOn"):null;
 if(msg&&currentToastKey===null&&!(s.exposure>0&&visible()))placeHint(msg,msg,false);
});
trickBuild();
VIPT.tricks={ids:TRICK_IDS,unlock:trickUnlock,unlocked:()=>[...trickSave().unlocked],loadout:()=>[...trickSave().loadout],carry:trickCarry,use:trickUse,recharge:i=>{const id=trickSave().loadout[i];if(id&&s?.tricks?.used?.[id]){delete s.tricks.used[id];syncUI();return true}return false},
 state:()=>({active:trickActive(),used:{face:!!s?.tricks?.used.face,loaf:!!s?.tricks?.used.loaf,zoomies:!!s?.tricks?.used.zoomies},zoom:s?.tricks?.zoom||0,loafing:trickLoafing(),news:s?.tricks?.news?[...s.tricks.news]:null}),
 label:(id,l)=>trickT(id,l),rows:trickRows,visibleNow:()=>visible(),strings:()=>({en:{...TRICK_TX.en},zh:{...TRICK_TX.zh}}),get button(){trickBuild();return trickBtn},get panel(){trickBuild();return trickPanel}};

/* ==== end tricks ==== */
// ----
// ----
/* ==== VIP module: suspicion (主人起疑) — owner: suspicion builder ==== */
// A learning owner. Within a room, sightings, captures, a broken vase and heard footsteps raise a 0-100 suspicion bar that never
// resets. Wary (50+): up to 2 tiles where the cat was seen become extra patrol stops, and the owner sees 1 tile further.
// On guard (100): for 4 owner turns the owner stands guard by the cat flap (cat holds 3+ fish) or on the nearest untaken fish,
// then suspicion drops to 70. Escaping under 30 earns "Not even suspicious" +60. Off in the room-1 tutorial (not daily).
const SUS={WARY:50,GUARD:100,AFTER_GUARD:70,CLEAN:30,BONUS:60,GUARD_TURNS:4,STOPS:2,GAIN:{spotted:20,exposed:10,vase:15,footsteps:5,caught:25}};
const SUS_TX={
 en:{meter:"Suspicion ",door:"Guarding the flap",fish:"Guarding the fish",left:n=>n>0?" · "+n+(n===1?" move left":" moves left"):" · leaving next move",recheck:"Wary · rechecking where you were seen"},
 zh:{meter:"主人起疑 ",door:"守着猫门",fish:"守着小鱼",left:n=>n>0?" · 还剩 "+n+" 步":" · 下一步离开",recheck:"起疑巡逻 · 回去查看你被看到的地方"}};
Object.assign(EXTRA_WORDS.en,{"sus-wary":"The owner is suspicious: they'll recheck where they saw you","sus-guard-door":"The owner guards the cat flap for 4 turns! Hide and wait, or lure them with yarn.","sus-guard-fish":"The owner guards a fish for 4 turns! Grab another fish, or hide and wait.","sus-clean-ready":"Flap open! Not even suspicious: escape now for +60","sus-clean":"Not even suspicious! +60"});
Object.assign(EXTRA_WORDS.zh,{"sus-wary":"主人起疑了：会回去查看你被看到的地方","sus-guard-door":"主人守着猫门 4 回合！躲好等一等，或扔毛球引开。","sus-guard-fish":"主人守着一条小鱼 4 回合！先偷别的鱼，或躲好等一等。","sus-clean-ready":"猫门开了！毫无嫌疑，现在逃走再得 +60","sus-clean":"毫无嫌疑！+60"});
const susTx=()=>SUS_TX[lang==="zh"?"zh":"en"];
function susOn(){return !!s&&!(!daily&&s.index===0)}
function susNew(){return {v:0,peak:0,wary:false,seen:[],stops:[],sight:false,guard:false,guardUsed:0,guards:0,post:null,caught:s.caughtCount||0,pt:null,toast:null,readyShown:false,bonus:false,bonusChecked:false,events:{spotted:0,exposed:0,vase:0,footsteps:0,caught:0,external:0}}}
function susU(){if(!s)return null;if(!s.sus)s.sus=susNew();return s.sus}
// A remembered tile becomes a patrol stop only if the owner can stand there and walk to it (never the flap, a box or furniture).
function susStop(p){const u=susU();if(u.stops.length>=SUS.STOPS||!pass(p,true)||u.stops.some(q=>equal(q,p))||s.room.patrol.some(([x,y])=>x===p.x&&y===p.y))return;
 if(!equal(p,s.humanStart)&&!pathTo(s.humanStart,p,true).length)return;u.stops.push({...p})}
function susAdd(n,kind){const u=susU();if(!u||!susOn()||!Number.isFinite(n))return;if(kind)u.events[kind]++;
 if(u.guard)return; // pinned at 100 while on guard
 u.v=Math.max(0,Math.min(100,u.v+n));u.peak=Math.max(u.peak,u.v);
 if(!u.wary&&u.v>=SUS.WARY){u.wary=true;for(const p of u.seen)susStop(p);if(!u.sight){u.sight=true;s.vipSight=(s.vipSight||0)+1}u.toast="sus-wary"}
 if(u.v>=SUS.GUARD&&!s.done){u.guard=true;u.guardUsed=0;u.guards++;u.post=susPost();u.toast=u.post?.kind==="fish"?"sus-guard-fish":"sus-guard-door"}
}
// Guard post: beside the flap once the cat has 3 fish (the owner cannot stand on the flap), else the untaken fish nearest the owner.
function susPost(){const h=s.human,reach=p=>equal(p,h)?0:(pathTo(h,p,true).length||Infinity);
 if(s.got<NEED){const f=s.fish.filter(f=>!s.taken.has(key(f))).map(f=>({f,d:reach(f)})).filter(v=>v.d<Infinity&&pass(v.f,true)).sort((a,b)=>a.d-b.d)[0];
  if(f)return {tile:{...f.f},mark:{...f.f},kind:"fish"}}
 const cand=[];for(let y=0;y<H;y++)for(let x=0;x<W;x++){const p={x,y};if(pass(p,true)){const d=reach(p);if(d<Infinity)cand.push({p,m:Math.abs(x-s.door.x)+Math.abs(y-s.door.y),d})}}
 cand.sort((a,b)=>a.m-b.m||a.d-b.d);return cand[0]?{tile:{...cand[0].p},mark:{...s.door},kind:"door"}:null}
function susEndGuard(){const u=susU();u.guard=false;u.guardUsed=0;u.post=null;u.v=SUS.AFTER_GUARD;if(s.guardMode==="guard")s.guardMode="patrol"}
vipOn("roomStart",()=>{s.sus=susNew()});
vipOn("exposed",before=>{if(!susOn())return;const u=susU();
 if(!u.seen.some(q=>equal(q,s.cat))){u.seen.push({...s.cat});if(u.seen.length>SUS.STOPS)u.seen.shift()}
 if(u.wary)susStop(s.cat);
 susAdd(before===0?SUS.GAIN.spotted:SUS.GAIN.exposed,before===0?"spotted":"exposed")});
vipOn("vase",()=>susAdd(SUS.GAIN.vase,"vase"));
vipOn("footsteps",()=>susAdd(SUS.GAIN.footsteps,"footsteps"));
vipOn("suspicion",n=>susAdd(Number(n),"external"));
// One owner turn (not the yarn walk, which moves the owner several tiles in one player turn).
vipOn("ownerTurn",()=>{if(!susOn()||s.yarnAnimating)return;const u=susU();if(!u.guard)return;if(u.guardUsed>=SUS.GUARD_TURNS)susEndGuard();else u.guardUsed++});
// The post can move (a capture drops a fish, so a flap guard becomes a fish guard): re-announce it so the hint never goes stale.
vipOn("guardTarget",()=>{if(!susOn())return;const u=susU();if(!u.guard)return;const was=u.post?.kind;u.post=susPost()||u.post;
 if(u.post&&was&&u.post.kind!==was)u.toast=u.post.kind==="fish"?"sus-guard-fish":"sus-guard-door";return u.post?{...u.post.tile}:undefined});
vipOn("patrolTarget",()=>{if(!susOn())return;const u=susU();if(!u.stops.length)return;
 const reg=s.room.patrol.map(([x,y])=>({x,y})),list=[];reg.forEach((p,i)=>{list.push(p);if(u.stops[i])list.push(u.stops[i])});for(let i=reg.length;i<u.stops.length;i++)list.push(u.stops[i]);
 if(!u.pt)u.pt=reg[s.patrol%reg.length];
 if(equal(s.human,u.pt)){const i=list.findIndex(p=>equal(p,u.pt));u.pt=list[(i+1)%list.length]}
 return {...u.pt}});
vipOn("guardLabel",mode=>{if(!susOn())return;const u=susU(),t=susTx();
 if(mode==="guard"&&u.guard)return (u.post?.kind==="fish"?t.fish:t.door)+t.left(SUS.GUARD_TURNS-u.guardUsed);
 if(mode==="patrol"&&u.pt&&u.stops.some(p=>equal(p,u.pt)))return t.recheck});
let susMeterEl=null;
function susMeter(){const host=$("heistStatus");if(!host)return;
 if(!susMeterEl&&document.createElement){susMeterEl=document.createElement("span");susMeterEl.id="suspicionMeter";susMeterEl.className="pi-sus-meter"}
 const m=susMeterEl;if(!m)return;
 if(!susOn()){if(m.parentNode)m.parentNode.removeChild(m);return}
 const u=susU(),cells=Math.min(5,Math.ceil(u.v/20));
 m.textContent=susTx().meter+"▮".repeat(cells)+"▯".repeat(5-cells);
 m.setAttribute("data-level",u.guard?"guard":u.wary?"wary":"calm");
 if(m.parentNode!==host)host.appendChild(m)}
vipOn("ui",()=>{if(!s)return;susMeter();if(!susOn())return;const u=susU();
 if(s.caughtCount>u.caught){const d=s.caughtCount-u.caught;u.caught=s.caughtCount;u.pt=null;for(let i=0;i<d;i++)susAdd(SUS.GAIN.caught,"caught");susMeter()}
 if(s.done&&s.winning&&!u.bonusChecked){u.bonusChecked=true;
  if(u.v<SUS.CLEAN){u.bonus=true;s.score+=SUS.BONUS;const id=daily?"daily-"+today:"room-"+stage;if(save.best[id]&&!s.vipRun){save.best[id].score=Math.max(save.best[id].score||0,s.score);saveGame()}u.toast="sus-clean"}}
 if(!s.done&&!u.readyShown&&s.got>=NEED&&u.v<SUS.CLEAN){u.readyShown=true;u.toast=u.toast||"sus-clean-ready"}
 // Never replace the capture message: show the hint on the next turn instead. The guard hint waits until the owner is
 // actually standing guard (not while asleep or busy with yarn) and is dropped if the guard ends first.
 if(u.toast&&/^sus-guard/.test(u.toast)&&!u.guard)u.toast=null;
 if(u.toast&&currentToastKey!=="caught"&&currentToastKey!=="caughtFish"&&(!/^sus-guard/.test(u.toast)||s.guardMode==="guard")){const k=u.toast;u.toast=null;if(!s.done||k==="sus-clean")popup(k)}});
// Board tag on the guarded tile, drawn over the finished frame in the board's own orientation.
// Result card: the score line names the +60 when the escape earned it.
const susResultLine=resultLine;
resultLine=function(){const l=susResultLine();return s?.sus?.bonus&&s.winning?l+" · "+et("sus-clean"):l};
const susDrawBase=draw;
draw=function(time){susDrawBase(time);susTag()};
function susTag(){if(!susOn()||!s.sus?.guard||!s.sus.post||s.guardMode!=="guard"||s.done||s.outro||menuOpen||window.__PAWSIBLY_HOSTED_PAUSED__)return;
 const u=s.sus,t=susTx();ctx.save();try{if(TR){ctx.transform(0,1,1,0,0,0);MIR=true}
  if(u.post.kind==="door")guideTag(u.post.mark,t.door,-69,"#9b415f");else guideTag(u.post.mark,t.fish,TR?40:-70,"#9b415f")}finally{MIR=false;ctx.restore()}}
VIPT.suspicion={...SUS,
 active:()=>susOn(),value:()=>susOn()?susU().v:0,
 state:()=>{const u=susU();return u?{value:u.v,wary:u.wary,stops:u.stops.map(p=>({...p})),sight:u.sight,guard:u.guard,guardUsed:u.guardUsed,guards:u.guards,post:u.post?{...u.post.tile}:null,postKind:u.post?.kind||null}:null},
 // End-of-room summary for later modules (final once s.done).
 summary:()=>{const u=susU();return u?{room:s.index,daily,value:u.v,peak:u.peak,wary:u.wary,guards:u.guards,stops:u.stops.map(p=>({...p})),bonus:u.bonus,events:{...u.events}}:null},
 // Test seams: restart the bar in the current room, fire a hook-bus event, and ask whether the owner sees a tile.
 reset:()=>{if(s){s.sus=susNew();syncUI()}},emit:(k,...a)=>vipHook(k,...a),sees:p=>visible(p)};

/* ==== end suspicion ==== */
// ----
// ----
/* ==== VIP module: nine lives night (九条命之夜) — owner: run-mode builder ==== */
// Nine Lives Night: a chain of rooms (ROOMS 1-15, never the tutorial) sharing one pool of 9 lives, with a treat draft
// after every cleared room. Run rooms are sandboxed: unlocks, stars, souvenirs, Day 2 clues/endings and save.last stay as they were.
{
const NL_TEXT={
 title:{en:"Nine Lives Night",zh:"九条命之夜"},
 line:{en:"Raid room after room until your nine lives run out",zh:"一晚连闯多间屋子，9 条命用完为止"},
 locked:{en:"🔒 Clear Room 3 to unlock",zh:"🔒 通关第 3 关后解锁"},
 start:{en:"Start the night ♥×9",zh:"开始今晚 ♥×9"},
 resume:{en:"Back to the night",zh:"回到今晚"},
 running:{en:"Tonight: Room {n} · ♥×{h}. Picking a room below ends the night.",zh:"今晚：第{n}间 · ♥×{h}。选下面的房间会结束今晚。"},
 best:{en:"Best night: {f} fish · {r} rooms · clean streak {k}",zh:"最佳纪录：{f} 条鱼 · {r} 间屋子 · 无伤连闯 {k} 间"},
 hud:{en:"Nine Lives · Room {n} · ♥×{h}",zh:"九条命之夜 · 第{n}间 · ♥×{h}"},
 clearedTitle:{en:"Room cleared! Pick a treat",zh:"成功开溜！挑一份小零食"},
 clearedDesc:{en:"♥×{h} left · {f} fish tonight. Treats last all night and stack.",zh:"还剩 ♥×{h} · 今晚已偷 {f} 条鱼。小零食整晚有效，可以叠加。"},
 lostTitle:{en:"Caught! The night goes on",zh:"被抓了！今晚还没结束"},
 lostDesc:{en:"That room cost {c} lives. ♥×{h} left in the pool. Totally innocent, of course.",zh:"这间屋子丢了 {c} 条命，还剩 ♥×{h}。当然，小猫绝对无辜。"},
 overTitle:{en:"Nine lives spent!",zh:"九条命用完啦！"},
 cashTitle:{en:"Cashed out! What a night",zh:"见好就收！好一个夜晚"},
 sumDesc:{en:"The owner still has no idea who did it.",zh:"主人到现在都不知道是谁干的。"},
 newRecord:{en:"New record!",zh:"新纪录！"},
 wasBest:{en:"(was {f} fish)",zh:"（之前 {f} 条鱼）"},
 vsBest:{en:"Best: {f} fish · {r} rooms",zh:"最佳：{f} 条鱼 · {r} 间屋子"},
 sRooms:{en:"Rooms cleared",zh:"闯过房间"},
 sPlayed:{en:"Rooms raided",zh:"闯入房间"},
 sFish:{en:"Fish",zh:"小鱼"},
 sLives:{en:"Lives left",zh:"剩余命数"},
 sStreak:{en:"Clean streak",zh:"无伤连闯"},
 sBest:{en:"Best night",zh:"最佳纪录"},
 pick:{en:"Pick one treat for the rest of the night:",zh:"选一份小零食，今晚剩下的屋子都有效："},
 owned:{en:"Tonight's treats: {l}",zh:"今晚的小零食：{l}"},
 nextRoom:{en:"Next room →",zh:"下一间 →"},
 cashOut:{en:"Cash out",zh:"见好就收"},
 newNight:{en:"New night →",zh:"再来一晚 →"},
 backRooms:{en:"Back to rooms",zh:"回到关卡"}
};
const NL_TREATS=[
 {id:"yarn",glyph:"🧶",en:"Extra yarn",zh:"多一团毛线",enDesc:"+1 yarn ball at the start of every room",zhDesc:"之后每间屋子开局多 1 个毛线球"},
 {id:"sight",glyph:"🌫️",en:"Smudged glasses",zh:"眼镜糊了",enDesc:"The owner sees 1 tile less",zhDesc:"主人的视野少 1 格"},
 {id:"pounce",glyph:"💨",en:"Springy paws",zh:"弹簧猫爪",enDesc:"Start every room with an extra pounce",zhDesc:"之后每间开局多 1 次跳扑"},
 {id:"life",glyph:"♥",en:"Spare life",zh:"备用猫命",enDesc:"+1 life back into the pool (max 9)",zhDesc:"命池 +1（最多 9 条）"},
 {id:"snack",glyph:"🍣",en:"Snack time",zh:"加餐时间",enDesc:"Every fish is worth +50% score",zhDesc:"每条小鱼得分 +50%"},
 {id:"nap",glyph:"🌙",en:"Catnap owner",zh:"主人打盹",enDesc:"The owner starts every room asleep for 3 turns",zhDesc:"之后每间开局主人先睡 3 回合"},
 // Offered only when the tricks module exposes VIPT.tricks.recharge(index).
 {id:"trick",glyph:"🎭",en:"Trick refill",zh:"把戏回满",enDesc:"Your first trick recharges on every fish",zhDesc:"每偷到一条鱼，第一个把戏回满",need:()=>typeof VIPT.tricks?.recharge==="function"}
];
let run=null,sum=null,launching=false,panel=null;
const nlT=(k,v={})=>String(NL_TEXT[k]?.[lang==="zh"?"zh":"en"]||"").replace(/\{(\w)\}/g,(_,x)=>String(v[x]??""));
const nlName=t=>t.glyph+" "+t[lang==="zh"?"zh":"en"];
const nlUnlocked=()=>Number(save.unlocked)>=3;
const nlTreats=()=>NL_TREATS.filter(t=>!t.need||t.need());
function nlRec(){if(!save.vip||typeof save.vip!=="object")save.vip={};const r=save.vip.run;if(!r||typeof r!=="object")save.vip.run={nights:0,best:null,bestStreak:0};return save.vip.run}
function nlShuffle(r,a){for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
// Difficulty ramps: three Day 1 rooms, then the other Day 1 rooms mixed with the first Day 2 rooms, then the hardest Day 2 rooms.
function nlOrder(r){const d1=nlShuffle(r,[1,2,3,4,5,6,7]);return [...d1.slice(0,3),...nlShuffle(r,[...d1.slice(3),8,9,10,11]),...nlShuffle(r,[12,13,14,15])]}
function nlRoomAt(i){while(run.order.length<=i){const a=nlShuffle(run.orng,Array.from({length:15},(_,k)=>k+1));if(a[0]===run.order[run.order.length-1])a.push(a.shift());run.order.push(...a)}return run.order[i]}
function nlLaunch(){run.phase="room";run.settled=false;run.offer=[];launching=true;try{init(nlRoomAt(run.at),false)}finally{launching=false}}
function nlStart(seed){
 if(!nlUnlocked())return false;
 seed=Number.isFinite(seed)?seed|0:(Date.now()^Math.floor(Math.random()*2147483647))|0;
 run={seed,orng:rnd(seed),trng:rnd(seed^0x5bd1e995),order:[],at:0,room:1,pool:9,fish:0,cleared:0,streak:0,bestStreak:0,treats:{},picks:[],offer:[],phase:"room",settled:false,lastCost:0,
  hadLast:Object.prototype.hasOwnProperty.call(save,"last"),lastBefore:save.last};
 run.order=nlOrder(run.orng);sum=null;nlLaunch();return true;
}
function nlDraw(){const pool=nlTreats().filter(t=>!(t.id==="life"&&run.pool>=9)).map(t=>t.id);return nlShuffle(run.trng,pool).slice(0,3)}
function nlEnd(cashed){
 const r=run,rec=nlRec(),prev=rec.best&&typeof rec.best==="object"?{...rec.best}:null;
 const better=r.fish>0&&(!prev||r.fish>Number(prev.fish)||(r.fish===Number(prev.fish)&&r.cleared>Number(prev.rooms)));
 rec.nights=(Number(rec.nights)||0)+1;if(better)rec.best={fish:r.fish,rooms:r.cleared,lives:r.pool,date:today};
 rec.bestStreak=Math.max(Number(rec.bestStreak)||0,r.bestStreak);rec.last={fish:r.fish,rooms:r.cleared,lives:r.pool,date:today};saveGame();
 sum={rooms:r.cleared,played:r.room,fish:r.fish,lives:r.pool,streak:r.bestStreak,newRecord:better,prev,best:rec.best?{...rec.best}:null,cashedOut:!!cashed,treats:{...r.treats}};
 run=null;
}
// Called by finish() before the room is scored: the pool pays for this room's captures.
function nlSettle(win){
 const c=Math.max(0,Number(s.caughtCount)||0);run.pool=Math.max(0,run.pool-c);run.settled=true;run.lastCost=c;
 if(win){run.cleared++;run.fish+=Number(s.got)||0;run.streak=c===0?run.streak+1:0;run.bestStreak=Math.max(run.bestStreak,run.streak);run.phase="draft";run.offer=nlDraw()}
 else{run.streak=0;if(run.pool>0)run.phase="lost";else nlEnd(false)}
}
function nlNext(){if(!run)return false;run.at++;run.room++;nlLaunch();return true}
function nlPick(id){
 if(!run||run.phase!=="draft"||!run.offer.includes(id))return false;
 if(id==="life")run.pool=Math.min(9,run.pool+1);else run.treats[id]=(run.treats[id]||0)+1;
 run.picks.push(id);return nlNext();
}
function nlCashOut(){if(!run||!["draft","lost"].includes(run.phase))return false;nlEnd(true);if(s?.done)revealResults();return true}
function nlBackToRooms(){sum=null;run=null;const last=Number.isInteger(save.last)&&save.last>=0?Math.min(save.last,save.unlocked,ROOMS.length-1):0;init(last,false)}
function nlLives(){return run?Math.max(0,run.pool-(run.settled||!s?.vipRun?0:Number(s.caughtCount)||0)):sum?sum.lives:9}
function nlHudText(){return nlT("hud",{n:run?run.room:sum?sum.played:1,h:nlLives()})}
function nlHud(){if(s?.vipRun&&(run||sum)&&$("roomNum"))$("roomNum").textContent=nlHudText()}
function nlOwned(treats){return NL_TREATS.filter(t=>treats[t.id]).map(t=>nlName(t)+(treats[t.id]>1?" ×"+treats[t.id]:"")).join(" · ")}
function nlEntry(){
 const rec=nlRec(),locked=!nlUnlocked(),b=rec.best;
 return {locked,title:nlT("title"),line:nlT("line"),condition:nlT("locked"),
  status:run?nlT("running",{n:run.room,h:nlLives()}):b?nlT("best",{f:b.fish,r:b.rooms,k:Number(rec.bestStreak)||0}):"",
  button:locked?nlT("locked"):run?nlT("resume"):nlT("start")};
}
function nlEntryRender(){
 const lv=$("levels");if(!lv)return;const m=nlEntry();
 if(run)lv.querySelectorAll?.(".level-btn")?.forEach?.(b=>b.setAttribute("aria-current","false"));
 const add=(tag,cls,text)=>{const e=document.createElement(tag);e.className=cls;e.textContent=text;lv.appendChild(e);return e};
 add("span","act-label nl-label",m.title);add("span","nl-line",m.line);if(m.status)add("span","nl-line nl-status",m.status);
 const b=add("button","level-btn nl-start",m.button);b.type="button";b.disabled=m.locked;b.setAttribute("aria-current",String(!!run));
 b.onclick=()=>{if(run){closeMenu();if(s?.vipRun&&s.done)revealResults();return}nlStart()};
}
function nlPanel(){
 if(!panel){panel=document.createElement("div");panel.id="nlPanel";panel.className="nl-panel";panel.hidden=true;
  const body=$("resultBody"),after=$("resultVerdict");if(body?.insertBefore&&after)body.insertBefore(panel,after);else body?.appendChild?.(panel)}
 return panel;
}
const nlActive=()=>!!(s?.vipRun&&s.done&&(run||sum));
function nlHeading(){return run?nlT(run.phase==="draft"?"clearedTitle":"lostTitle"):nlT(sum.cashedOut?"cashTitle":"overTitle")}
function nlDesc(){
 if(run)return run.phase==="draft"?nlT("clearedDesc",{h:run.pool,f:run.fish}):nlT("lostDesc",{c:run.lastCost,h:run.pool});
 const b=sum.best,tail=sum.newRecord?nlT("newRecord")+(sum.prev?" "+nlT("wasBest",{f:sum.prev.fish}):""):b?nlT("vsBest",{f:b.fish,r:b.rooms}):"";
 return nlT("sumDesc")+(tail?" "+tail:"");
}
// Run result card: the draft, the lost-room card and the night summary reuse the result overlay and its classes.
function nlApply(){
 const o=$("overlay"),on=nlActive(),p=nlPanel();
 o?.classList?.toggle("nl-run",on);o?.classList?.toggle("nl-sum",on&&!run);
 if(!on){p.hidden=true;p.innerHTML="";return}
 $("resultTitle").textContent=nlHeading();$("resultDesc").textContent=nlDesc();$("stars").textContent="♥×"+(run?run.pool:sum.lives);
 const retry=$("retryResult"),next=$("nextResult");$("shareResult").hidden=true;retry.hidden=false;
 if(run){retry.textContent=nlT("cashOut");next.hidden=run.phase==="draft";next.textContent=nlT("nextRoom")}
 else{retry.textContent=nlT("backRooms");next.hidden=false;next.textContent=nlT("newNight")}
 p.hidden=false;p.innerHTML="";
 const add=(parent,tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;parent.appendChild(e);return e};
 let first=null;
 if(run&&run.phase==="draft"){
  add(p,"p","nl-pick",nlT("pick"));const list=add(p,"div","nl-treats");
  for(const id of run.offer){const t=NL_TREATS.find(x=>x.id===id);if(!t)continue;
   const b=add(list,"button","button secondary nl-treat");b.type="button";add(b,"strong","",nlName(t));add(b,"span","",t[lang==="zh"?"zhDesc":"enDesc"]);
   b.setAttribute("aria-label",t[lang==="zh"?"zh":"en"]+": "+t[lang==="zh"?"zhDesc":"enDesc"]);b.onclick=()=>nlPick(id);first=first||b}
 }
 if(!run){
  const grid=add(p,"div","result-breakdown nl-summary"),best=sum.best;
  for(const [k,v] of [["sRooms",sum.rooms],["sPlayed",sum.played],["sFish",sum.fish],["sLives",sum.lives+"/9"],["sStreak",sum.streak],["sBest",best?best.fish+" 🐟":"–"]]){
   const cell=add(grid,"div","result-stat");add(cell,"span","",nlT(k));add(cell,"strong","",String(v))}
  if(sum.newRecord)add(p,"p","result-verdict nl-record",nlT("newRecord"));
 }
 const owned=nlOwned(run?run.treats:sum.treats);if(owned)add(p,"p","nl-owned",nlT("owned",{l:owned}));
 (first||next).focus?.({preventScroll:true});
}
// Snapshot of the progress a run room must not change; restored inside finish() before badges are checked and the save is written.
function nlGuard(){
 if(!s?.vipRun||!s.nlGuard)return;const g=JSON.parse(s.nlGuard);
 save.unlocked=g.unlocked;save.best=g.best;save.souvenirs=g.souvenirs;save.alibi=g.alibi;save.endings=g.endings;
 s.newCats=[];s.ending=null;s.newEnding=false;
}
vipOn("roomStart",()=>{
 if(!run){sum=null;return}
 if(!launching){run=null;sum=null;return} // any other room, the daily, the tutorial or a reset ends the night without a record
 if(run.hadLast)save.last=run.lastBefore;else delete save.last;saveGame();
 s.vipRun=true;s.lives=Math.min(3,run.pool);s.nlSnack=new Set();
 const t=run.treats;
 if(t.yarn)s.yarn+=t.yarn;
 if(t.sight)s.vipSight=(s.vipSight||0)-t.sight;
 if(t.pounce)s.pounce=Math.max(1,s.pounce)+t.pounce;
 if(t.nap){s.sleepTurns+=3*t.nap;s.guardMode="sleep";s.guardTarget=null}
 s.nlGuard=JSON.stringify({unlocked:save.unlocked,best:save.best,souvenirs:save.souvenirs,alibi:save.alibi,endings:save.endings});
});
vipOn("fish",p=>{
 if(!s?.vipRun||!run)return;const k=key(p);
 if(run.treats.snack&&!s.nlSnack.has(k)){s.nlSnack.add(k);s.score+=Math.round((save.cat===4?135:100)*.5*run.treats.snack)}
 if(run.treats.trick&&typeof VIPT.tricks?.recharge==="function")VIPT.tricks.recharge(0);
});
vipOn("ui",nlHud);
// Wrap the result and menu functions this module owns (call sites resolve these bindings at call time).
const nlFinish=finish;
finish=function(win){
 const mine=!!(s&&!s.done&&s.vipRun&&run);if(mine)nlSettle(win);
 nlFinish(win);
 if(mine&&s.outro){s.outro=null;$("stage").classList.remove("outro-active");revealResults()} // no act-end cutscene inside a run
};
const nlSync=syncResultActions;syncResultActions=function(){nlSync();nlApply()};
const nlFOT=finishOverlayTranslate;finishOverlayTranslate=function(){nlFOT();nlApply()};
const nlTUI=translateUI;translateUI=function(){nlTUI();nlEntryRender();nlHud()};
{const next=$("nextResult").onclick,retry=$("retryResult").onclick,room=$("retryRoomAction").onclick;
 $("nextResult").onclick=()=>{if(s?.vipRun&&(run||sum)){if(run){if(run.phase==="lost")nlNext();return}nlStart();return}next()};
 $("retryResult").onclick=()=>{if(s?.vipRun&&(run||sum)){if(run)nlCashOut();else nlBackToRooms();return}retry()};
 // Retrying a run room mid-room pays for its captures so far; after the room it just reopens the result card.
 $("retryRoomAction").onclick=()=>{if(s?.vipRun&&(run||sum)){
  if(run&&!s.done){metric("game_retry");const c=Number(s.caughtCount)||0;run.pool=Math.max(1,run.pool-c);if(c)run.streak=0;nlLaunch();return}
  closeMenu();if(s.done)revealResults();return}room()};}
VIPT.run={unlocked:nlUnlocked,active:()=>!!run,start:nlStart,pick:nlPick,next:()=>run?.phase==="lost"&&nlNext(),cashOut:nlCashOut,abandon:()=>{run=null;sum=null},
 state:()=>run?{phase:run.phase,pool:run.pool,room:run.room,index:run.order[run.at],cleared:run.cleared,fish:run.fish,streak:run.streak,bestStreak:run.bestStreak,offer:run.offer.slice(),treats:{...run.treats}}
  :sum?{phase:sum.cashedOut?"cashed":"over",pool:sum.lives,room:sum.played,cleared:sum.rooms,fish:sum.fish,streak:sum.streak,offer:[],treats:{...sum.treats}}:null,
 summary:()=>sum&&{...sum},record:()=>JSON.parse(JSON.stringify(nlRec())),entry:nlEntry,hud:nlHudText,strings:()=>NL_TEXT,
 treats:()=>nlTreats().map(({need,...t})=>t),peekOrder:n=>{if(!run)return[];nlRoomAt(n-1);return run.order.slice(0,n)},
 guard:nlGuard,
 debug:{hurt:()=>{if(s?.tricks?.used)s.tricks.used.face=true;hurt()},finish:w=>finish(w),offer:ids=>{if(run)run.offer=ids.slice()},setOrder:a=>{if(!run)return;run.order=a.slice();nlLaunch()}}};
}
/* ==== end nine lives ==== */
// ----
// ----
/* ==== VIP module: mischief rank (捣蛋等级) ==== */

/* ==== end mischief rank ==== */
const resumeRoom=!entryParams.has("room")&&!entryDaily&&Number.isInteger(save.last)&&save.last>=0?Math.min(save.last,save.unlocked,ROOMS.length-1):entryRoom;
if(!window.PawsiblyGamePixHosted)window.__PAWSIBLY_TEST__={paw,vip:VIPT,isTall:()=>TR,placeHint:t=>placeHint(t,t.replace(/^(TUTORIAL|教学) · /,""),true),getState:()=>s,move:single,choose:init,throwYarn,throwYarnTo,advanceYarnChase,isChasing:()=>yarnChaseTimer!==null,isAiming:()=>aimingYarn,pounceTargets,isPounceAim:()=>pounceAim,placeMusicPrompt,dailyLayoutFor:date=>{const x=dailyLayoutFor(date);return {id:x.id,room:x.room,fish:x.fish.map(p=>[...p])}},rooms:ROOMS};
window.addEventListener('pawsibly-hosted-resume',e=>{const elapsed=e.detail||0;if(s?.outro)s.outro.startedAt+=elapsed;if(s?.startedAt)s.startedAt+=elapsed;fingerTap=null;});
window.addEventListener('pawsibly-hosted-pause',()=>{fingerTap=null;});
window.addEventListener("resize",fitCanvasPixels);window.addEventListener("orientationchange",fitCanvasPixels);
// The one-time "tap to play music" prompt (cat-music.js) must not cover the board, the room title, status or hint text, or a control.
// Keep its layout spot if that is free, else try the bottom edge, else hide it: any first tap starts the music anyway.
const MUSIC_KEEP_CLEAR="#board,#roomNum,#roomTag,#heistStatus,#visionTip,#guardStatus,#guardIntent,#strategyTitle,#strategyText,#stage button,#stage a[href],#back";
function musicPromptCovers(m){const r=m.getBoundingClientRect();if(!r.width||!r.height)return false;
 return [...document.querySelectorAll(MUSIC_KEEP_CLEAR)].some(e=>{if(e.closest("[hidden]"))return false;const q=e.getBoundingClientRect();return q.width>0&&q.height>0&&Math.min(r.right,q.right)-Math.max(r.left,q.left)>.5&&Math.min(r.bottom,q.bottom)-Math.max(r.top,q.top)>.5})}
function placeMusicPrompt(){const m=$("musicPermission");if(!m||m.hidden||!m.classList)return;m.classList.remove("pi-music-low","pi-music-off");
 if(!musicPromptCovers(m))return;m.classList.add("pi-music-low");if(!musicPromptCovers(m))return;m.classList.remove("pi-music-low");m.classList.add("pi-music-off")}
var musicPlaceFrame=0;function queueMusicPlace(){if(musicPlaceFrame)return;musicPlaceFrame=requestAnimationFrame(()=>{musicPlaceFrame=0;placeMusicPrompt()})}
if(window.MutationObserver&&$("musicPermission")?.nodeType)new MutationObserver(queueMusicPlace).observe($("musicPermission"),{attributes:true,attributeFilter:["hidden"],childList:true,characterData:true,subtree:true});
if(window.ResizeObserver&&$("stage")?.nodeType)new ResizeObserver(queueMusicPlace).observe($("stage"));

if(window.ResizeObserver&&document.querySelector(".in-game-top"))new ResizeObserver(()=>{if(TR)fitCanvasPixels()}).observe(document.querySelector(".in-game-top"));
fitCanvasPixels();checkBadges(true);if(entryParams.get("tutorial")==="1")init(0,false,true);else init(resumeRoom,entryDaily);requestAnimationFrame(draw);window.__PAWSIBLY_READY__=true;
})();