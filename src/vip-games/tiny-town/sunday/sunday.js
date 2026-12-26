/* Tiny Town: Forever Sunday. Nobody works any more; a little hillside answers every whim. No goals, no fail state. */
(()=>{"use strict";
const KEY="tiny-town-sunday-v1",DAY_MS=8*60*1000,NS="http://www.w3.org/2000/svg";
const $=s=>document.querySelector(s);
const lang=()=>window.MorrowwishI18n&&window.MorrowwishI18n.get()==="en"?"en":"zh";
const tr=o=>o==null?"":typeof o==="string"?o:(o[lang()]??o.en);
const L=(en,zh)=>({en,zh});
const pick=a=>a[Math.floor(Math.random()*a.length)];
const rnd=(a,b)=>a+Math.random()*(b-a);
const mulberry=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};

// ---------- save (one key; the page guard scopes it to VIP) ----------
const now=new Date(),pad2=n=>String(n).padStart(2,"0");
const T=now.getFullYear()+"-"+pad2(now.getMonth()+1)+"-"+pad2(now.getDate());
const N=Math.floor((now.getTime()-now.getTimezoneOffset()*60000)/86400000);
let S=null;try{S=JSON.parse(localStorage.getItem(KEY)||"null");}catch(_){S=null;}
if(!S||typeof S!=="object")S={};
S.found=S.found&&typeof S.found==="object"?S.found:{};S.days=S.days&&typeof S.days==="object"?S.days:{};
if(typeof S.sound!=="boolean"){let on=true;try{const k=localStorage.getItem("morrowwish-audio-enabled");on=k===null?localStorage.getItem("lab-muted")!=="1":k==="1";}catch(_){}S.sound=on;}
const firstVisit=!S.last,prevDay=S.last&&S.last<T?S.last:null;
S.days[T]=S.days[T]||{taps:0,skips:0,naps:0,found:[]};
const D=S.days[T];
function save(){
  S.last=T;const keep=Object.keys(S.days).sort().slice(-4);for(const k of Object.keys(S.days))if(!keep.includes(k))delete S.days[k];
  try{localStorage.setItem(KEY,JSON.stringify(S));}catch(_){}
}

// ---------- today (date-seeded, never punishing) ----------
const R=mulberry(N*7919+13),month=now.getMonth();
const wr=R();
const WEATHER=(month===11||month<=1)&&wr<.35?"snow":wr<.45?"sun":wr<.63?"wind":wr<.82?"drizzle":"fog";
const VISITOR=((N%8)+8)%8,BLOOM=(((N*5+3)%6)+6)%6,SPOT=(((N*7+1)%6)+6)%6;
const BLOOM_SPOTS=[[322,522],[446,612],[586,532],[48,640],[722,474],[622,708]];
// Firefly positions: the glow is drawn above the night veil; the tap targets sit low in the land layer, under everything else.
const FF=[[0,0],[40,-20],[90,10],[140,-30],[-40,30],[200,0],[250,-26]];

// ---------- text ----------
const TX={
  title:L("Forever Sunday","永远的星期天"),sub:L("Gone to the Sea · nobody works any more","辞职去海边 · 再也不用上班了"),
  journal:L("Little moments","小确幸"),sound:L("Sound","声音"),classic:L("Classic","经典版"),
  intro1:L("Nobody has to work any more.","再也没有人需要上班了。"),
  intro2:L("No jobs, no goals, no hurry. This little hill is yours all day: poke anything, try odd things, lie in the sun. Everything answers.","没有工作，没有目标，也不用赶时间。这座小山坡一整天都是你的：随便戳一戳，试点奇怪的事，躺下晒太阳。它们都会回应你。"),
  go:L("Go outside","出门走走"),morning:L("Good morning","早上好"),
  letterK:L("A LETTER FROM YESTERDAY","来自昨天的信"),
  start:L("Tap anything. Nothing here needs doing.","随便点点什么吧。这里没有任何必须做的事。"),
  jsub:L("Nothing here needs finishing. These are just things that happened.","这里没有什么需要完成。只是记下发生过的小事。"),
  unfound:L("Not yet","还没遇见"),close:L("Close","关闭"),
  pocket:L("In your pocket","口袋里"),tapUse:L("tap to use","点一下使用"),
  sec:{first:L("FIRSTS","第一次"),combo:L("LITTLE TRICKS","小把戏"),night:L("AFTER DARK","天黑以后"),secret:L("SECRETS","秘密"),visitor:L("VISITORS","访客"),weather:L("WEATHER","天气"),bloom:L("RARE BLOOMS","稀有的花")},
  moment:L("LITTLE MOMENT","小确幸"),
  nooks:[L("Lily Pond","莲花池"),L("Hammock Hill","吊床山坡"),L("Pink Shore","粉色海岸")],
  weather:{sun:L("Clear and warm today.","今天晴朗又暖和。"),wind:L("A breezy day today.","今天有点风。"),drizzle:L("A soft drizzle today.","今天下着毛毛雨。"),fog:L("A foggy, dreamy day.","今天雾蒙蒙的，像在做梦。"),snow:L("It snowed overnight!","昨晚下雪啦！")}
};
const an=w=>(/^[aeiou]/i.test(w)?"an ":"a ")+w.toLowerCase(),cap=w=>w[0].toUpperCase()+w.slice(1);
const ITEMS={pebble:L("Pebble","小石子"),petal:L("Cherry petal","樱花瓣"),shell:L("Shell","贝壳"),kite:L("Old kite","旧风筝")};
const M=[ // id, section, title, hint
 ["hello","first",L("Hello, hill","你好呀，小山坡"),L("Poke anything.","随便戳点什么。")],
 ["nap","first",L("Doing nothing, properly","认真地什么都不做"),L("The hammock is free.","吊床空着呢。")],
 ["drift","first",L("Drifting nowhere","漂向哪儿都行"),L("The rowboat has room for one.","小船刚好坐一个人。")],
 ["kite","first",L("Kite in the tree","树上的风筝"),L("Something is stuck in the blossoms.","花丛里好像卡着什么。")],
 ["flykite","first",L("Up, up","飞起来啦"),L("A kite wants the sky.","风筝想去天上。")],
 ["skip","first",L("Skipping stones","打水漂"),L("Pebbles love ponds.","小石子喜欢池塘。")],
 ["six","first",L("Six skips!","六连跳！"),L("Keep skipping.","多打几次水漂。")],
 ["shell","first",L("The sea in a shell","贝壳里的大海"),L("Hold a shell to your ear.","把贝壳贴在耳边。")],
 ["clover","first",L("Lucky nobody","无所事事的幸运"),L("Clover is patient.","三叶草很有耐心。")],
 ["rain","first",L("Made it rain","下雨是我决定的"),L("Clouds like company, all at once.","云朵喜欢被一起拍拍。")],
 ["hurry","first",L("Hurried sunset","催一催太阳"),L("The sun can be rushed, a little.","太阳也可以被催一下。")],
 ["choir","combo",L("Frog choir","青蛙合唱团"),L("Two frogs, taking turns.","两只青蛙，轮流来。")],
 ["parade","combo",L("Duck parade","小鸭排排队"),L("Ducks like order: one, two, three.","鸭子喜欢按顺序：一、二、三。")],
 ["stones","combo",L("Stepping-stone song","踏石小曲"),L("Hop the stones left to right.","从左到右踩一遍石头。")],
 ["chime","combo",L("Wind chime song","风铃小曲"),L("Keep the chime ringing.","让风铃一直响。")],
 ["tea","combo",L("Blossom tea","樱花茶"),L("Something pink for the cup.","给茶杯加点粉色的东西。")],
 ["boat","combo",L("Paper boat","纸船"),L("A kite on a lily pad?","把风筝放到荷叶上？")],
 ["hat","combo",L("Hedgehog in a hat","戴帽子的刺猬"),L("Someone in the log wants a shell.","木头里有谁想要一个贝壳。")],
 ["dolphin","combo",L("Dolphin hello","海豚打招呼"),L("The waves get excited if you keep going.","一直拍浪花，它会兴奋起来。")],
 ["crab","combo",L("Crab heart","螃蟹的爱心"),L("Doodle in the sand.","在沙滩上涂涂画画。")],
 ["buddies","combo",L("Nap buddies","午睡搭子"),L("Lie still and someone joins.","躺着别动，会有谁来。")],
 ["sneeze","combo",L("Bless you","打喷嚏啦"),L("Cats and petals…","猫咪和花瓣……")],
 ["lantern","combo",L("Firefly lantern","萤火虫灯笼"),L("Gather the night lights.","把夜里的小光点聚起来。")],
 ["owl","night",L("Who? Who?","谁？谁呀？"),L("Someone in the willow is awake at night.","柳树里有谁晚上醒着。")],
 ["lotus","night",L("Night lotus","夜开的莲"),L("Lily pads keep a secret after dark.","天黑后荷叶藏着秘密。")],
 ["moonpond","night",L("Moon in the pond","池塘里的月亮"),L("Look down at night.","晚上往池塘里看看。")],
 ["glowtide","night",L("Glowing tide","会发光的浪"),L("The sea after dark.","天黑后的大海。")],
 ["beam","night",L("Rainbow lighthouse","彩虹灯塔"),L("The lighthouse dresses up at night.","灯塔晚上会打扮。")],
 ["wish","night",L("Wished on a star","对着流星许愿"),L("Lie in the hammock at night.","晚上躺进吊床。")],
 ["nightcat","night",L("Night eyes","夜里的猫眼"),L("The cat, after dark.","天黑后的猫咪。")],
 ["startea","night",L("Starlight tea","星光茶"),L("The cup, after dark.","天黑后的茶杯。")],
 ["captain","secret",L("Crab captain","螃蟹船长"),L("Where did the paper boat go?","纸船漂到哪儿去了？")],
 ["teacat","secret",L("Teacup cat","茶杯里的猫"),L("After the tea, the cat is curious.","泡过茶后，猫咪很好奇。")],
 ["lullaby","secret",L("Frog lullaby","青蛙摇篮曲"),L("The choir sings at bedtime too.","合唱团睡前也会唱。")],
 ["searainbow","secret",L("Sea rainbow","海上彩虹"),L("A dolphin in the rain.","雨里的海豚。")],
 ["duet","secret",L("Lighthouse duet","灯塔二重唱"),L("The lighthouse remembers the chime's song.","灯塔记得风铃的曲子。")],
 ["v0","visitor",L("Balloon traveller","热气球旅人"),L("Something big and round floats by on its day.","有些日子，会有又大又圆的东西飘过。")],
 ["v1","visitor",L("Sky whale","天空鲸"),L("Some days the sky sings.","有些日子，天空会唱歌。")],
 ["v2","visitor",L("Postal pigeon","邮差鸽"),L("Some days the mail comes by wing.","有些日子，信是飞着送来的。")],
 ["v3","visitor",L("Accordion fox","拉手风琴的狐狸"),L("Some days music wanders up the hill.","有些日子，音乐会沿着山坡走来。")],
 ["v4","visitor",L("Paper-boat fleet","纸船舰队"),L("Some days the sea gets very busy.","有些日子，海面会特别热闹。")],
 ["v5","visitor",L("Kite kid","放风筝的小孩"),L("Some days the wind brings a friend.","有些日子，风会带来一个朋友。")],
 ["v6","visitor",L("Beach bear","沙滩上的熊"),L("Some days someone sleepy claims the beach.","有些日子，有个瞌睡虫占领沙滩。")],
 ["v7","visitor",L("Lost penguin","迷路的企鹅"),L("Some days a guest arrives from very far away.","有些日子，会有远道而来的客人。")],
 ["w_sun","weather",L("Clear sky","晴空"),L("Some days are just nice.","有些日子就是很好。")],
 ["w_wind","weather",L("Windy day","有风的日子"),L("Comes and goes with the calendar.","随日子来去。")],
 ["w_drizzle","weather",L("Drizzle","毛毛雨"),L("Comes and goes with the calendar.","随日子来去。")],
 ["w_fog","weather",L("Foggy morning","雾蒙蒙的早晨"),L("Comes and goes with the calendar.","随日子来去。")],
 ["w_snow","weather",L("Snow day","下雪天"),L("Only in winter.","只在冬天。")],
 ["b0","bloom",L("Moon poppy","月光罂粟"),L("One rare flower grows somewhere new each day.","每天都有一朵稀有的花开在新的地方。")],
 ["b1","bloom",L("Sugar tulip","糖霜郁金香"),L("One rare flower grows somewhere new each day.","每天都有一朵稀有的花开在新的地方。")],
 ["b2","bloom",L("Cloud rose","云朵玫瑰"),L("One rare flower grows somewhere new each day.","每天都有一朵稀有的花开在新的地方。")],
 ["b3","bloom",L("Bell lily","铃兰"),L("One rare flower grows somewhere new each day.","每天都有一朵稀有的花开在新的地方。")],
 ["b4","bloom",L("Sun daisy","太阳菊"),L("One rare flower grows somewhere new each day.","每天都有一朵稀有的花开在新的地方。")],
 ["b5","bloom",L("Star iris","星星鸢尾"),L("One rare flower grows somewhere new each day.","每天都有一朵稀有的花开在新的地方。")]
];
const MOM=Object.fromEntries(M.map(m=>[m[0],m]));
const TOMORROW=[L("Tomorrow, something big and round might float by.","明天，可能会有又大又圆的东西飘过。"),L("Tomorrow, listen for a song from the sky.","明天，留意天上传来的歌声。"),L("Tomorrow, someone may bring the mail.","明天，可能有谁来送信。"),L("Tomorrow, a little music may wander up the hill.","明天，可能有音乐沿着山坡走来。"),L("Tomorrow, the pond may get busy.","明天，池塘可能会很热闹。"),L("Tomorrow, the wind will have a friend.","明天，风会有个朋友。"),L("Tomorrow, someone sleepy may claim the beach.","明天，可能有个瞌睡虫占领沙滩。"),L("Tomorrow, someone very far from home may visit.","明天，可能有位远道而来的客人。")];
const NAME={sun:L("Sun","太阳"),cloud0:L("Cloud","云朵"),cloud1:L("Cloud","云朵"),cloud2:L("Cloud","云朵"),willow:L("Willow","柳树"),owl:L("Owl","猫头鹰"),pond:L("Pond","池塘"),pad0:L("Lily pad","荷叶"),pad1:L("Lily pad","荷叶"),frog0:L("Frog","青蛙"),frog1:L("Frog","青蛙"),duck0:L("Duck","小鸭"),duck1:L("Duck","小鸭"),duck2:L("Duck","小鸭"),stone0:L("Stepping stone","踏脚石"),stone1:L("Stepping stone","踏脚石"),stone2:L("Stepping stone","踏脚石"),stone3:L("Stepping stone","踏脚石"),stone4:L("Stepping stone","踏脚石"),pebbles:L("Pebbles","小石子"),tree:L("Cherry tree","樱花树"),petals:L("Fallen petals","落下的花瓣"),kite:L("Kite","风筝"),hammock:L("Hammock","吊床"),chime:L("Wind chime","风铃"),cup:L("Teacup","茶杯"),cat:L("Cat","猫咪"),dand0:L("Dandelion","蒲公英"),dand1:L("Dandelion","蒲公英"),dand2:L("Dandelion","蒲公英"),clover:L("Clover","三叶草"),butterflies:L("Butterflies","蝴蝶"),fireflies:L("Fireflies","萤火虫"),waves:L("Waves","浪花"),sand:L("Sand","沙滩"),boat:L("Rowboat","小船"),lighthouse:L("Lighthouse","灯塔"),log:L("Hollow log","空心木头"),shell0:L("Shell","贝壳"),shell1:L("Shell","贝壳"),paperboat:L("Paper boat","纸船"),visitor:L("Today's visitor","今天的访客"),bloom:L("Rare flower","稀有的花"),star:L("Shooting star","流星"),grass:L("Grass","草地"),sky:L("Sky","天空"),lantern:L("Lantern","灯笼")};

// ---------- art ----------
const g=(id,x,y,inner,cls="",anim="")=>`<g data-id="${id}" class="${cls}" transform="translate(${x} ${y})" tabindex="0" role="button"><g class="m"><g class="${anim}"><g class="a">${inner}</g></g></g></g>`;
const cloudShape=k=>[
 `<ellipse cx="0" cy="0" rx="62" ry="22" fill="#fff"/><circle cx="-22" cy="-14" r="22" fill="#fff"/><circle cx="12" cy="-20" r="26" fill="#fff"/><circle cx="38" cy="-6" r="16" fill="#fff"/>`,
 `<ellipse cx="0" cy="0" rx="50" ry="24" fill="#fff"/><circle cx="-18" cy="-16" r="18" fill="#fff"/><circle cx="14" cy="-18" r="20" fill="#fff"/><ellipse cx="58" cy="-6" rx="16" ry="13" fill="#f3e9f2"/><circle cx="63" cy="-9" r="2" fill="#6f5378"/><path d="M-30 20v14M-10 22v14M14 22v14M32 20v14" stroke="#f3e9f2" stroke-width="6" stroke-linecap="round"/>`,
 `<ellipse cx="0" cy="0" rx="44" ry="30" fill="#fff"/><path d="M40 -6 q30 -8 34 -28" stroke="#fff" stroke-width="10" fill="none" stroke-linecap="round"/><path d="M-42 -8 q-24 2 -20 22 q4 10 18 0" stroke="#fff" stroke-width="8" fill="none"/><ellipse cx="0" cy="-30" rx="22" ry="7" fill="#fff"/><circle cx="0" cy="-40" r="6" fill="#fff"/>`,
 `<ellipse cx="0" cy="0" rx="66" ry="24" fill="#fff"/><path d="M60 -4 q22 -22 30 -6 q-12 2 -14 10 q14 8 0 16 q-10 -10 -18 -8z" fill="#fff"/><circle cx="-40" cy="-4" r="3" fill="#8fa9c9"/><path d="M-20 -26 q-4 -14 4 -18 M-20 -26 q8 -12 14 -6" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round"/>`][k%4];
const you=cls=>`<g class="you ${cls}"><ellipse cx="0" cy="0" rx="34" ry="10" fill="#ffb4b5"/><circle cx="-34" cy="-6" r="11" fill="#ffe0c7"/><path d="M-45 -10 q4 -10 14 -8 q6 1 6 6" fill="#7b5a7a"/><path d="M-38 -7 q2 1.5 4 0" stroke="#7b5a7a" stroke-width="1.6" fill="none"/><path d="M30 -2 l14 -6" stroke="#ffe0c7" stroke-width="6" stroke-linecap="round"/></g>`;
const flower=(k)=>{const c=[["#c9b8ff","#fff3b0"],["#ffb4cf","#ffffff"],["#ffffff","#ffd1e3"],["#f7f3ff","#b8e3c6"],["#ffe08a","#ff9f8a"],["#9fb8ff","#fff7c9"]][k];
  return `<path d="M0 0 q-2 -18 0 -34" stroke="#6fae86" stroke-width="3" fill="none"/>${[0,72,144,216,288].map(a=>`<ellipse cx="0" cy="-44" rx="7" ry="11" fill="${c[0]}" transform="rotate(${a} 0 -36)"/>`).join("")}<circle cx="0" cy="-36" r="6" fill="${c[1]}"/><path d="M12 -52 l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2z" fill="#fff6b8"/><rect class="hit" x="-30" y="-66" width="60" height="70"/>`;};
const VISITORS=[
 ()=>g("visitor",640,170,`<path d="M-22 30 L-10 64 M22 30 L10 64" stroke="#a7869c" stroke-width="2"/><rect x="-14" y="62" width="28" height="20" rx="4" fill="#c99477"/><circle cx="0" cy="0" r="42" fill="#ffb4b5"/><path d="M-42 0 a42 42 0 0 0 84 0 M-20 -38 q-10 38 0 76 M20 -38 q10 38 0 76" stroke="#fff3f6" stroke-width="5" fill="none"/><circle cx="0" cy="60" r="7" fill="#ffe0c7"/><rect class="hit" x="-46" y="-46" width="92" height="132"/>`,"","glide"),
 ()=>g("visitor",300,150,`<path d="M-80 0 q10 -40 80 -40 q70 0 90 30 q20 -30 40 -28 q-10 26 -24 34 q14 6 24 30 q-22 0 -40 -26 q-30 40 -100 36 q-70 -2 -70 -36z" fill="#b8c9f2"/><path d="M-64 10 q60 30 140 8" stroke="#dfe7ff" stroke-width="10" fill="none" stroke-linecap="round"/><circle cx="-46" cy="-8" r="4" fill="#4b4f7a"/><path d="M-20 -40 q0 -20 6 -30 M-20 -40 q8 -18 16 -22" stroke="#dfe7ff" stroke-width="4" fill="none" stroke-linecap="round"/><rect class="hit" x="-84" y="-60" width="240" height="110"/>`,"","glide"),
 ()=>g("visitor",720,350,`<ellipse cx="0" cy="0" rx="16" ry="12" fill="#d9d4ea"/><circle cx="12" cy="-10" r="8" fill="#e6e2f2"/><path d="M19 -10 l6 2 -6 2z" fill="#f0b46b"/><circle cx="14" cy="-12" r="1.6" fill="#4b4f7a"/><rect x="-14" y="2" width="16" height="11" rx="2" fill="#fff" stroke="#e7a6bf"/><path d="M-14 2 l8 6 8 -6" stroke="#e7a6bf" fill="none"/><rect class="hit" x="-32" y="-34" width="64" height="60"/>`,"","bob"),
 ()=>g("visitor",712,560,`<path d="M-12 0 q-8 -30 2 -44 q10 -10 20 0 q10 14 2 44z" fill="#f2a46f"/><path d="M-8 -50 l-6 -14 10 6 M12 -50 l6 -14 -10 6" fill="#f2a46f" stroke="#f2a46f" stroke-width="3"/><circle cx="2" cy="-40" r="14" fill="#f2a46f"/><path d="M-4 -36 q6 4 12 0" stroke="#fff" stroke-width="5" fill="none"/><circle cx="-2" cy="-44" r="1.8" fill="#5d4262"/><circle cx="8" cy="-44" r="1.8" fill="#5d4262"/><path d="M14 -4 q24 8 34 -10" stroke="#f2a46f" stroke-width="9" fill="none" stroke-linecap="round"/><rect x="-26" y="-26" width="20" height="22" rx="3" fill="#c9b8ff"/><path d="M-24 -22 h16 M-24 -16 h16 M-24 -10 h16" stroke="#fff"/><rect class="hit" x="-34" y="-70" width="88" height="80"/>`,"","bob"),
 ()=>g("visitor",968,596,[0,48,96].map(x=>`<g transform="translate(${x-48} ${x%3*2})"><path d="M-14 0 h28 l-6 8 h-16z" fill="#fff"/><path d="M0 0 l0 -16 l10 14z" fill="#ffe3ef"/></g>`).join("")+`<rect class="hit" x="-70" y="-24" width="140" height="40"/>`,"","bob"),
 ()=>g("visitor",388,566,`<path d="M0 -30 L50 -230" stroke="#c7b6d3" stroke-width="1.5"/><path d="M50 -250 l18 20 -18 26 -18 -26z" fill="#ffb4b5"/><path d="M50 -204 q-6 12 4 22 q-8 10 0 20" stroke="#ed9bc0" stroke-width="2" fill="none"/><path d="M-10 0 l4 -26 h12 l4 26z" fill="#9fd3ea"/><circle cx="0" cy="-34" r="10" fill="#ffe0c7"/><path d="M-10 -38 q10 -12 20 0" fill="#7b5a7a"/><path d="M6 -22 l18 -10" stroke="#ffe0c7" stroke-width="4" stroke-linecap="round"/><rect class="hit" x="-26" y="-60" width="56" height="66"/><rect class="hit" x="26" y="-262" width="48" height="64"/>`,"","bob"),
 ()=>g("visitor",1026,628,`<ellipse cx="0" cy="0" rx="46" ry="20" fill="#c99477"/><circle cx="-40" cy="-12" r="18" fill="#c99477"/><circle cx="-50" cy="-28" r="6" fill="#c99477"/><circle cx="-30" cy="-28" r="6" fill="#c99477"/><ellipse cx="-48" cy="-8" rx="7" ry="5" fill="#f1d2b8"/><path d="M-44 -16 q3 2 6 0" stroke="#5d4262" stroke-width="1.6" fill="none"/><ellipse cx="10" cy="-4" rx="24" ry="9" fill="#ffd0dc"/><rect class="hit" x="-64" y="-40" width="114" height="64"/>`),
 ()=>g("visitor",940,706,`<ellipse cx="0" cy="-18" rx="15" ry="22" fill="#4b4f7a"/><ellipse cx="0" cy="-14" rx="10" ry="16" fill="#fff"/><circle cx="-4" cy="-30" r="1.8" fill="#4b4f7a"/><circle cx="4" cy="-30" r="1.8" fill="#4b4f7a"/><path d="M-3 -26 l3 4 3 -4z" fill="#f0b46b"/><path d="M-8 2 h6 M2 2 h6" stroke="#f0b46b" stroke-width="3" stroke-linecap="round"/><path d="M-14 -40 q14 -10 28 0" stroke="#ed9bc0" stroke-width="5" fill="none"/><rect class="hit" x="-24" y="-50" width="48" height="58"/>`,"","rock")
];
function sceneSVG(){
  const st=mulberry(99);let stars="";for(let i=0;i<70;i++)stars+=`<circle cx="${(st()*1080).toFixed(0)}" cy="${(st()*360).toFixed(0)}" r="${(st()*1.8+.6).toFixed(1)}" fill="#fffbe6" opacity="${(st()*.6+.4).toFixed(2)}"/>`;
  const strands=[...Array(15)].map((_,i)=>{const x=-56+i*8;return `<path d="M${x} ${-96+Math.abs(i-7)*5} q${(i-7)*1.5} 50 ${(i-7)*2} ${92-Math.abs(i-7)*3}" stroke="${i%2?"#a9d7a1":"#8fc79c"}" stroke-width="7" fill="none" stroke-linecap="round"/>`;}).join("");
  const blossoms=[[-60,-120,46],[-10,-150,52],[48,-128,46],[-36,-80,40],[30,-86,42],[78,-96,30],[-84,-86,28]].map(([x,y,r],i)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${i%2?"#f7c6d9":"#f2aac6"}"/>`).join("");
  const rainLines=[...Array(46)].map(()=>{const x=rnd(0,1080),y=rnd(0,600);return `<line x1="${x.toFixed(0)}" y1="${y.toFixed(0)}" x2="${(x-6).toFixed(0)}" y2="${(y+18).toFixed(0)}" stroke="#bfd9f2" stroke-width="2" opacity=".7" style="animation-delay:${rnd(0,.7).toFixed(2)}s"/>`;}).join("");
  return `<svg id="scene" viewBox="0 0 1080 720" xmlns="${NS}" role="img">
<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop id="sky0" offset="0" stop-color="#90cee7"/><stop id="sky1" offset="1" stop-color="#fbe3c8"/></linearGradient>
<radialGradient id="glow"><stop offset="0" stop-color="#fff6c7" stop-opacity=".9"/><stop offset="1" stop-color="#fff6c7" stop-opacity="0"/></radialGradient>
<radialGradient id="fglow"><stop offset="0" stop-color="#fff9a8"/><stop offset="1" stop-color="#fff9a8" stop-opacity="0"/></radialGradient>
<linearGradient id="beamg" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stop-color="#fff6c7" stop-opacity=".85"/><stop offset="1" stop-color="#fff6c7" stop-opacity="0"/></linearGradient>
<clipPath id="skyclip"><path d="M0 420 Q120 360 260 400 T540 392 T820 398 T1080 380 L1080 0 L0 0Z"/></clipPath>
<filter id="soft" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="4" stdDeviation="4" flood-color="#6a4eaa" flood-opacity=".15"/></filter></defs>
<rect data-id="sky" role="button" tabindex="-1" x="0" y="0" width="1080" height="720" fill="url(#sky)"/>
<g id="land">
<path data-id="grass" role="button" tabindex="-1" d="M0 420 Q120 360 260 400 T540 392 T820 398 T1080 380 L1080 720 L0 720Z" fill="#d9ecd0"/>
<path data-id="grass" role="button" tabindex="-1" d="M0 470 Q160 430 330 462 T640 450 Q700 448 760 470 L760 720 L0 720Z" fill="#b5dcae"/>
<path data-id="waves" role="button" tabindex="0" d="M745 452 Q900 440 1080 446 L1080 720 L760 720 Q722 600 745 452Z" fill="#a8dcea"/>
<path d="M752 470 Q900 462 1080 466" stroke="#c9ecf3" stroke-width="6" fill="none"/>
<path data-id="grass" role="button" tabindex="-1" d="M0 600 Q200 580 400 612 T700 600 L728 720 L0 720Z" fill="#9fd2a0"/>
<g data-id="fireflies" class="night-only" transform="translate(420 520)" tabindex="-1" role="button" aria-hidden="true">${FF.map(([x,y],i)=>`<g class="flit" style="animation-delay:-${i*1.3}s"><circle class="hit" cx="${x}" cy="${y}" r="36"/></g>`).join("")}</g>
${g("lighthouse",1012,440,`<ellipse cx="0" cy="6" rx="58" ry="16" fill="#b9a7b8"/><path d="M-24 0 L-16 -170 H16 L24 0Z" fill="#fffbed"/><path d="M-22 -40 H22 L21 -70 H-21Z M-19 -110 H19 L18 -140 H-18Z" fill="#f2aac6"/><rect x="-20" y="-196" width="40" height="28" rx="6" fill="#fff1b8" stroke="#e7a6bf" stroke-width="3"/><path d="M-26 -196 L0 -222 L26 -196Z" fill="#ed9bc0"/><rect class="hit" x="-40" y="-226" width="80" height="240"/>`)}
${g("waves",900,0,`<rect class="hit" x="-150" y="470" width="330" height="140"/><path d="M-140 505 q20 -12 40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0" stroke="#fff" stroke-width="4" fill="none" opacity=".8"/><path d="M-120 548 q20 -12 40 0 t40 0 t40 0 t40 0 t40 0 t40 0" stroke="#fff" stroke-width="4" fill="none" opacity=".7"/><path d="M-130 590 q20 -12 40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0" stroke="#fff" stroke-width="4" fill="none" opacity=".6"/>`)}
${g("boat",905,528,`<g class="rock"><path d="M-56 -8 H56 Q46 22 0 22 Q-46 22 -56 -8Z" fill="#e8a37f"/><path d="M-56 -8 H56" stroke="#fffbed" stroke-width="4"/><path d="M20 -10 L60 -40" stroke="#c99477" stroke-width="4"/>${you("boat").replace('class="you boat"','class="you boat" transform="translate(-6 -14) scale(.7)"')}</g><rect class="hit" x="-62" y="-40" width="124" height="66"/>`)}
<path data-id="sand" role="button" tabindex="0" d="M700 720 Q740 640 830 650 T1000 630 Q1050 626 1080 640 L1080 720Z" fill="#ffe6c9"/>
${g("log",800,652,`<rect x="-44" y="-22" width="88" height="40" rx="18" fill="#c99477"/><ellipse cx="-40" cy="-2" rx="12" ry="19" fill="#a8775f"/><ellipse cx="-40" cy="-2" rx="7" ry="12" fill="#5d3f4a"/><path d="M-10 -14 q20 -4 40 4" stroke="#e0b393" stroke-width="3" fill="none"/><g id="hog" class="hidden"><ellipse cx="-50" cy="2" rx="12" ry="9" fill="#a7869c"/><circle cx="-58" cy="0" r="1.8" fill="#3b2a4d"/><circle cx="-62" cy="3" r="2" fill="#3b2a4d"/><path id="hogHat" class="hidden" d="M-56 -8 q6 -16 14 -2z" fill="#ffd0dc" stroke="#ed9bc0"/></g><rect class="hit" x="-62" y="-36" width="116" height="62"/>`)}
<g id="crab" class="hidden" transform="translate(900 652)"><ellipse cx="0" cy="0" rx="16" ry="10" fill="#ff9f8a"/><path d="M-14 -4 l-10 -10 M14 -4 l10 -10" stroke="#ff9f8a" stroke-width="5" stroke-linecap="round"/><circle cx="-5" cy="-10" r="2.4" fill="#5d4262"/><circle cx="5" cy="-10" r="2.4" fill="#5d4262"/></g>
<path id="sandHeart" class="hidden" d="M930 690 c-14 -16 -40 -6 -26 14 l26 20 26 -20 c14 -20 -12 -30 -26 -14z" fill="none" stroke="#e8b48f" stroke-width="4"/>
${g("shell0",872,690,`<path d="M-14 6 Q0 -22 14 6Z" fill="#ffd0dc"/><path d="M-6 6 L0 -10 L6 6" stroke="#ed9bc0" fill="none"/><rect class="hit" x="-30" y="-26" width="60" height="44"/>`)}
${g("shell1",1002,684,`<path d="M-12 6 Q0 -20 12 6Z" fill="#fff3b0"/><path d="M-5 6 L0 -9 L5 6" stroke="#f0c96b" fill="none"/><rect class="hit" x="-30" y="-26" width="60" height="44"/>`)}
<g id="paperboat" data-id="paperboat" class="hidden" transform="translate(800 612)" role="button" tabindex="-1"><g class="m"><g class="a bob"><g id="boatCrab" class="hidden"><ellipse cx="-6" cy="-3" rx="8" ry="5" fill="#ff9f8a"/><circle cx="-9" cy="-8" r="1.6" fill="#5d4262"/><circle cx="-3" cy="-8" r="1.6" fill="#5d4262"/><path d="M-12 -4 l-5 -6" stroke="#ff9f8a" stroke-width="3" stroke-linecap="round"/></g><path d="M-16 0 h32 l-7 9 h-18z" fill="#fff"/><path d="M0 0 v-18 l11 16z" fill="#ffe3ef"/><rect class="hit" x="-30" y="-30" width="60" height="44"/></g></g></g>
${g("willow",72,470,`<path d="M-8 0 q-4 -60 6 -110 M6 0 q4 -50 -2 -100" stroke="#a8775f" stroke-width="12" fill="none" stroke-linecap="round"/><ellipse cx="0" cy="-120" rx="64" ry="40" fill="#9fcf9a"/>${strands}<rect class="hit" x="-66" y="-160" width="132" height="166"/>`)}
<ellipse data-id="pond" role="button" tabindex="0" cx="200" cy="572" rx="142" ry="50" fill="#9fd6e6" stroke="#c9ecf3" stroke-width="5"/>
<ellipse cx="170" cy="560" rx="60" ry="10" fill="#c9ecf3" opacity=".6" pointer-events="none"/>
${[0,1,2].map(i=>g("duck"+i,176+i*52,546+i*4,`<ellipse cx="0" cy="0" rx="15" ry="9" fill="#fff6c7"/><circle cx="10" cy="-10" r="7" fill="#fff6c7"/><path d="M16 -10 l7 2 -7 3z" fill="#f0b46b"/><circle cx="11" cy="-12" r="1.4" fill="#5d4262"/><rect class="hit" x="-26" y="-30" width="52" height="44"/>`,"","bob")).join("")}
${[0,1].map(i=>g("pad"+i,[150,262][i],[588,596][i],`<path d="M0 0 m-26 0 a26 10 0 1 0 52 0 a26 10 0 1 0 -52 0" fill="#8fc79c"/><path d="M0 0 l18 -6" stroke="#9fd6e6" stroke-width="4"/><g class="lotus night-only"><path d="M0 -4 q-16 -10 -8 -24 q8 6 8 24 q0 -18 8 -24 q8 14 -8 24" fill="#ffd0dc"/><circle cx="0" cy="-10" r="4" fill="#fff3b0"/></g><rect class="hit" x="-32" y="-32" width="64" height="46"/>`)).join("")}
${[0,1].map(i=>g("frog"+i,[96,328][i],[606,548][i],`<ellipse cx="0" cy="0" rx="17" ry="11" fill="#7fbf8d"/><circle cx="-8" cy="-11" r="6" fill="#7fbf8d"/><circle cx="8" cy="-11" r="6" fill="#7fbf8d"/><circle cx="-8" cy="-12" r="2.4" fill="#3b2a4d"/><circle cx="8" cy="-12" r="2.4" fill="#3b2a4d"/><path d="M-6 0 q6 5 12 0" stroke="#3b2a4d" stroke-width="1.6" fill="none"/><ellipse cx="0" cy="4" rx="9" ry="4" fill="#c9e8c2"/><rect class="hit" x="-30" y="-34" width="60" height="50"/>`)).join("")}
${[0,1,2,3,4].map(i=>g("stone"+i,40+i*64,676-i*3,`<ellipse cx="0" cy="0" rx="27" ry="12" fill="#d8cfd6"/><ellipse cx="-5" cy="-4" rx="13" ry="4" fill="#ece6eb"/><rect class="hit" x="-31" y="-24" width="62" height="40"/>`)).join("")}
${g("pebbles",350,640,`<ellipse cx="-8" cy="0" rx="8" ry="5" fill="#b9a7b8"/><ellipse cx="6" cy="2" rx="6" ry="4" fill="#cfc2ce"/><ellipse cx="0" cy="-6" rx="5" ry="3.4" fill="#a99aa9"/><rect class="hit" x="-30" y="-28" width="60" height="44"/>`)}
${g("tree",470,474,`<path d="M-10 0 q-6 -70 4 -130 M8 0 q8 -60 -2 -126 M0 -100 q-40 -10 -60 -30 M2 -110 q30 -14 46 -36" stroke="#a8775f" stroke-width="14" fill="none" stroke-linecap="round"/>${blossoms}<g id="treekite"><path d="M52 -170 l14 16 -14 20 -14 -20z" fill="#9fd3ea"/><path d="M52 -134 q-4 10 4 16" stroke="#ed9bc0" stroke-width="2" fill="none"/></g><rect class="hit" x="-100" y="-210" width="196" height="214"/>`)}
${g("chime",402,382,`<path d="M0 -24 v18 M-22 -6 h44" stroke="#a8775f" stroke-width="3"/>${[-18,-9,0,9,18].map((x,i)=>`<path d="M${x} -6 v6" stroke="#cbb7cf"/><rect x="${x-3}" y="0" width="6" height="${30+i*5}" rx="3" fill="#e9e1f2" stroke="#c9b8ff"/>`).join("")}<circle cx="0" cy="56" r="6" fill="#ffd0dc"/><rect class="hit" x="-34" y="-28" width="68" height="94"/>`)}
${g("petals",428,488,`<ellipse cx="-10" cy="0" rx="7" ry="4" fill="#f2aac6"/><ellipse cx="6" cy="3" rx="6" ry="3.5" fill="#f7c6d9"/><ellipse cx="0" cy="-5" rx="6" ry="3.5" fill="#ffd0dc"/><rect class="hit" x="-30" y="-26" width="60" height="40"/>`)}
<g id="kiteDown" data-id="kite" class="hidden" transform="translate(456 552)" role="button" tabindex="-1"><g class="m"><g class="a"><path d="M0 -18 l14 16 -14 20 -14 -20z" fill="#9fd3ea"/><path d="M0 18 q-4 10 4 16" stroke="#ed9bc0" stroke-width="2" fill="none"/><rect class="hit" x="-36" y="-36" width="72" height="76"/></g></g></g>
${g("hammock",566,440,`<rect x="80" y="-40" width="9" height="84" rx="3" fill="#a8775f"/><path d="M-84 -26 Q0 46 84 -26" stroke="#ffb4b5" stroke-width="7" fill="none"/><path d="M-84 -26 Q0 30 84 -26" stroke="#ffd0dc" stroke-width="3" fill="none"/><path d="M-60 -4 l10 10 M-30 10 l8 10 M0 16 l2 8 M30 10 l-6 10 M60 -4 l-10 10" stroke="#ffd0dc" stroke-width="2"/>${you("hammock").replace('class="you hammock"','class="you hammock" transform="translate(0 2)"')}<g id="birds" class="hidden"><path d="M-30 -20 q6 -8 12 0 q-6 -3 -12 0z" fill="#7b6aa8"/><path d="M40 -24 q6 -8 12 0 q-6 -3 -12 0z" fill="#7b6aa8"/></g><rect class="hit" x="-90" y="-46" width="182" height="80"/>`)}
<path d="M520 586 L640 586 L660 626 L500 626Z" fill="#ffd0dc" pointer-events="none"/><path d="M540 586 L530 626 M580 586 L580 626 M620 586 L630 626 M512 606 H650" stroke="#fff" stroke-width="7" opacity=".8" pointer-events="none"/>
${g("cup",628,604,`<path d="M-11 -12 h22 l-3 16 h-16z" fill="#fffbed" stroke="#e7a6bf" stroke-width="2"/><path d="M11 -8 q8 2 0 8" stroke="#e7a6bf" stroke-width="2" fill="none"/><ellipse id="teaTop" cx="0" cy="-12" rx="11" ry="3" fill="#e8c4a6"/><rect class="hit" x="-28" y="-40" width="56" height="54"/>`)}
${g("cat",556,598,`<ellipse cx="0" cy="0" rx="24" ry="14" fill="#f6d2b8"/><circle cx="-20" cy="-12" r="12" fill="#f6d2b8"/><path d="M-30 -20 l2 -12 8 8z M-14 -22 l4 -11 4 11z" fill="#f6d2b8"/><path d="M-26 -12 q3 2 6 0 M-18 -12 q3 2 6 0" stroke="#5d4262" stroke-width="1.6" fill="none"/><path d="M22 -2 q18 -6 14 -22" stroke="#f6d2b8" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M-6 -6 q4 4 0 8 M4 -8 q4 4 0 8" stroke="#e8b48f" stroke-width="3"/><rect class="hit" x="-38" y="-38" width="80" height="54"/>`)}
${[0,1,2].map(i=>g("dand"+i,[398,700,488][i],[654,664,700][i],`<path d="M0 0 q-2 -18 0 -30" stroke="#6fae86" stroke-width="3" fill="none"/><g class="puff">${[...Array(10)].map((_,k)=>`<path d="M0 -32 l${(Math.cos(k*.63)*12).toFixed(1)} ${(Math.sin(k*.63)*12).toFixed(1)}" stroke="#fff" stroke-width="1.6"/>`).join("")}<circle cx="0" cy="-32" r="4" fill="#fff6c7"/></g><rect class="hit" x="-28" y="-56" width="56" height="60"/>`)).join("")}
${g("clover",548,672,`${[[0,0],[-14,6],[14,4],[-26,-2],[26,-4],[-6,12],[8,14]].map(([x,y])=>`<g transform="translate(${x} ${y})"><circle cx="-3" cy="-3" r="4" fill="#7fbf8d"/><circle cx="3" cy="-3" r="4" fill="#7fbf8d"/><circle cx="0" cy="2" r="4" fill="#7fbf8d"/></g>`).join("")}<rect class="hit" x="-40" y="-20" width="80" height="44"/>`)}
${g("butterflies",612,388,`<g class="flit"><g transform="translate(0 0)"><g class="flap"><path d="M0 0 q-12 -12 -12 2 q4 8 12 -2 q12 -12 12 2 q-4 8 -12 -2" fill="#ffc4ba"/></g></g><g transform="translate(36 22)"><g class="flap" style="animation-delay:.12s"><path d="M0 0 q-10 -10 -10 2 q3 6 10 -2 q10 -10 10 2 q-3 6 -10 -2" fill="#d6c5ff"/></g></g></g><rect class="hit" x="-30" y="-40" width="100" height="90"/>`,"day-only")}
${g("bloom",BLOOM_SPOTS[SPOT][0],BLOOM_SPOTS[SPOT][1],flower(BLOOM),"","bob")}
${VISITOR>=2?VISITORS[VISITOR]():""}
</g>
<rect id="veil" x="0" y="0" width="1080" height="720" fill="#1b2160" opacity="0" pointer-events="none"/>
<g id="skyl" clip-path="url(#skyclip)">
<g id="stars" opacity="0" pointer-events="none">${stars}</g>
${g("sun",0,0,`<g class="day-only"><circle r="60" fill="url(#glow)"/><circle r="34" fill="#fff1b8" stroke="#ffe08a" stroke-width="4"/><path d="M-14 -2 q5 -5 10 0 M4 -2 q5 -5 10 0 M-6 10 q6 5 12 0" stroke="#e8a37f" stroke-width="2.4" fill="none" stroke-linecap="round"/><ellipse cx="-18" cy="8" rx="5" ry="3" fill="#ffc4ba"/><ellipse cx="18" cy="8" rx="5" ry="3" fill="#ffc4ba"/></g><g class="night-only"><circle r="50" fill="url(#glow)" opacity=".5"/><circle r="28" fill="#fdf6dc"/><circle cx="-8" cy="-8" r="5" fill="#efe4c4"/><circle cx="10" cy="6" r="4" fill="#efe4c4"/><path d="M-10 4 q4 -3 8 0 M4 -6 q4 -3 8 0" stroke="#c9b59a" stroke-width="2" fill="none"/></g><rect class="hit" x="-46" y="-46" width="92" height="92"/>`)}
${[0,1,2].map(i=>`<g data-id="cloud${i}" transform="translate(${[150,560,900][i]} ${[96,140,110][i]})" tabindex="0" role="button"><g class="drift" style="animation-delay:-${i*7}s"><g class="m"><g class="a cloudbody">${cloudShape(0)}</g></g><rect class="hit" x="-72" y="-50" width="150" height="80"/></g></g>`).join("")}
${VISITOR<2?VISITORS[VISITOR]():""}
<g id="flyKite" class="hidden" transform="translate(470 380)"><g id="flyKiteA"><path d="M0 -18 l14 16 -14 20 -14 -20z" fill="#9fd3ea"/><path d="M0 18 q-6 12 4 24 q-8 12 2 24" stroke="#ed9bc0" stroke-width="2" fill="none"/></g></g>
<g id="shoot" class="hidden"></g>
</g>
<g id="glowl">
<g class="night-only" pointer-events="none"><ellipse cx="200" cy="574" rx="26" ry="8" fill="#fdf6dc" opacity=".8"/><path d="M780 506 q40 -10 80 0 t80 0 t80 0 M800 560 q40 -10 80 0 t80 0 t80 0" stroke="#8ff0ff" stroke-width="3" fill="none" opacity=".55"/></g>
<path class="beam" pointer-events="none" d="M1012 262 L700 222 Q690 262 700 302Z" fill="url(#beamg)"/>
${g("owl",74,372,`<ellipse cx="0" cy="0" rx="14" ry="17" fill="#c9a98a"/><circle cx="-5" cy="-4" r="5" fill="#fff6c7"/><circle cx="5" cy="-4" r="5" fill="#fff6c7"/><circle cx="-5" cy="-4" r="2.2" fill="#3b2a4d"/><circle cx="5" cy="-4" r="2.2" fill="#3b2a4d"/><path d="M-2 2 l2 4 2 -4z" fill="#f0b46b"/><rect class="hit" x="-30" y="-30" width="60" height="56"/>`,"night-only")}
<g class="night-only eyes" pointer-events="none"><circle cx="-26" cy="-14" r="2.6" fill="#d6ff8a" transform="translate(556 598)"/><circle cx="-18" cy="-14" r="2.6" fill="#d6ff8a" transform="translate(556 598)"/></g>
${g("fireflies",420,520,`<g pointer-events="none">${FF.map(([x,y],i)=>`<g class="flit" style="animation-delay:-${i*1.3}s"><circle cx="${x}" cy="${y}" r="9" fill="url(#fglow)"/><circle cx="${x}" cy="${y}" r="2.6" fill="#fff9a8"/></g>`).join("")}</g>`,"night-only")}
<g id="lantern" class="hidden" transform="translate(650 392)" pointer-events="none"><circle r="26" fill="url(#fglow)"/><rect x="-9" y="-12" width="18" height="22" rx="6" fill="#fff9a8" stroke="#e8c38a"/></g>
<g id="rainbow" class="hidden" pointer-events="none" fill="none" stroke-width="8" opacity=".7"><path d="M760 520 Q910 330 1070 520" stroke="#ffb4b5"/><path d="M770 520 Q910 344 1060 520" stroke="#ffe08a"/><path d="M780 520 Q910 358 1050 520" stroke="#b8e3c6"/><path d="M790 520 Q910 372 1040 520" stroke="#c9b8ff"/></g>
<g id="pondbow" class="hidden" pointer-events="none" fill="none" stroke-width="6" opacity=".75"><path d="M60 640 Q200 470 340 640" stroke="#ffb4b5"/><path d="M70 640 Q200 484 330 640" stroke="#ffe08a"/><path d="M80 640 Q200 498 320 640" stroke="#b8e3c6"/></g>
<g id="dolphin" class="hidden" transform="translate(860 560)" pointer-events="none"><g id="dolphinA"><path d="M-30 0 q30 -26 60 -6 l10 -10 -2 16 q-30 20 -68 0z" fill="#9fb8ff"/><circle cx="20" cy="-8" r="2" fill="#3b2a4d"/></g></g>
</g>
<g id="fx" pointer-events="none"></g>
<g id="wx" pointer-events="none">
<g id="rain" class="rainfall hidden">${rainLines}</g>
<g id="snow" class="snowfall ${WEATHER==="snow"?"":"hidden"}">${[...Array(40)].map(()=>`<circle cx="${rnd(0,1080).toFixed(0)}" cy="${rnd(0,460).toFixed(0)}" r="${rnd(2,4.5).toFixed(1)}" fill="#fff" opacity=".9" style="animation-delay:-${rnd(0,6).toFixed(1)}s"/>`).join("")}</g>
${WEATHER==="fog"?`<g opacity=".55"><ellipse cx="200" cy="470" rx="300" ry="40" fill="#fff"/><ellipse cx="760" cy="430" rx="360" ry="36" fill="#fff"/><ellipse cx="520" cy="640" rx="420" ry="30" fill="#fff" opacity=".6"/></g>`:""}
</g>
</svg>`;
}

// ---------- sound (synthesized, D major pentatonic) ----------
const PENTA=[293.66,329.63,369.99,440,493.88,587.33,659.25,739.99,880,987.77];
let AC=null,master=null,padG=null,padO=[],NB=null,rainSrc=null;
function audio(){
  if(!S.sound)return null;
  if(!AC){const C=window.AudioContext||window.webkitAudioContext;if(!C)return null;AC=new C();master=AC.createGain();master.gain.value=.7;master.connect(AC.destination);
    padG=AC.createGain();padG.gain.value=0;padG.connect(master);
    const lp=AC.createBiquadFilter();lp.type="lowpass";lp.frequency.value=700;lp.connect(padG);
    for(const f of [146.83,220]){const o=AC.createOscillator();o.type="sine";o.frequency.value=f;o.connect(lp);o.start();padO.push(o);}
    NB=AC.createBuffer(1,AC.sampleRate*2,AC.sampleRate);const d=NB.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;updatePad(state.night?1:0);if(WEATHER==="drizzle")later(()=>setRain(true),0);}
  if(AC.state==="suspended")AC.resume();
  music();
  return AC;
}
// ---------- music: "Life Is" by Scott Buckley (scottbuckley.com.au), CC BY 4.0, the original MP3 self-hosted ----------
// Fetched whole after the first tap with sound on, decoded at 32 kHz (82 MB of PCM, not 123 MB at 48 kHz), and looped
// gapless (mwSeamLoop). The synthesized pad stays silent unless the recording cannot load (then it plays as before).
const MUSIC_URL="/tiny-town/_shared/audio/life-is.mp3?h=1f0387de4216a76a",MUSIC_VOL=.2;
let musG=null,musSrc=null,musLoading=false,musFailed=false;
function mwSeamLoop(buffer){
 if(buffer.mwSeam!==undefined)return buffer.mwSeam;
 const sr=buffer.sampleRate,n=buffer.length,ch=[];for(let c=0;c<buffer.numberOfChannels;c++)ch.push(buffer.getChannelData(c));
 let s=n,e=0;
 for(const a of ch){let i=0;while(i<n&&!(Math.abs(a[i])>=.001))i++;if(i===n)continue;let j=n;while(j>i&&!(Math.abs(a[j-1])>=.001))j--;if(i<s)s=i;if(j>e)e=j;}
 if(e-s<sr*4){buffer.mwSeam=null;return null;}
 if(s+n-e<sr*.1){
  const k=Math.min(Math.round(sr*.008),n>>2);
  for(const a of ch){const mid=(a[0]+a[n-1])/2,d0=mid-a[0],d1=mid-a[n-1];for(let i=0;i<k;i++){const w=.5+.5*Math.cos(Math.PI*i/(k-1));a[i]+=d0*w;a[n-1-i]+=d1*w;}}
  return buffer.mwSeam={start:0,loopStart:0,loopEnd:n/sr};
 }
 const w=Math.round(sr*.05);
 for(;e-w>s+sr*2;e-=w){let m=0;for(const a of ch)for(let k=e-w;k<e;k++){const v=Math.abs(a[k]);if(v>m)m=v;}if(m>=.0056)break;}
 const x=Math.min(sr,Math.floor((e-s)/4));
 for(const a of ch)for(let k=0;k<x;k++){const t=(k+.5)/x*Math.PI/2;a[e-x+k]=a[e-x+k]*Math.cos(t)+a[s+k]*Math.sin(t);}
 return buffer.mwSeam={start:s/sr,loopStart:(s+x)/sr,loopEnd:e/sr};
}
function music(){
  if(!S.sound||!AC||musFailed||musSrc||musLoading)return;
  musLoading=true;
  musG=AC.createGain();musG.gain.value=0;musG.connect(master);
  fetch(MUSIC_URL,{credentials:"same-origin"}).then(r=>{if(!r.ok)throw Error(r.status);return r.arrayBuffer()})
    .then(b=>new Promise((ok,no)=>{const O=window.OfflineAudioContext||window.webkitOfflineAudioContext;let d=AC;try{if(O)d=new O(2,1,32000)}catch(_){}
      const p=d.decodeAudioData(b,ok,no);p?.catch?.(()=>{})}))
    .then(buf=>{
      const seam=mwSeamLoop(buf),source=AC.createBufferSource();source.buffer=buf;source.loop=true;
      if(seam){source.loopStart=seam.loopStart;source.loopEnd=seam.loopEnd;}
      source.connect(musG);source.start(0,seam?seam.start:0);musSrc=source;updatePad(state.night?1:0);
    })
    .catch(()=>{musFailed=true;updatePad(state.night?1:0)})
    .finally(()=>{musLoading=false});
}
window.SundayMusic={status:()=>({file:MUSIC_URL,playing:!!musSrc&&AC?.state==="running"&&!!S.sound,failed:musFailed,loading:musLoading,context:AC?.state||"none",time:AC?.currentTime||0})};
function tone(f,o={}){const ac=audio();if(!ac)return;const {type="sine",vol=.18,a=.006,d=.4,when=0,to=0,dt=.1,lp=0}=o;const t=ac.currentTime+when;
  const os=ac.createOscillator(),gn=ac.createGain();os.type=type;os.frequency.setValueAtTime(f,t);if(to)os.frequency.exponentialRampToValueAtTime(to,t+dt);
  let n=os;if(lp){const fl=ac.createBiquadFilter();fl.type="lowpass";fl.frequency.value=lp;os.connect(fl);n=fl;}
  n.connect(gn);gn.connect(master);gn.gain.setValueAtTime(.0001,t);gn.gain.exponentialRampToValueAtTime(vol,t+a);gn.gain.exponentialRampToValueAtTime(.0001,t+a+d);os.start(t);os.stop(t+a+d+.05);}
function noise(o={}){const ac=audio();if(!ac)return null;const {vol=.12,a=.01,d=.4,when=0,type="bandpass",f=800,to=0,q=1,loop=false}=o;const t=ac.currentTime+when;
  const s=ac.createBufferSource();s.buffer=NB;s.loop=loop;const fl=ac.createBiquadFilter();fl.type=type;fl.frequency.setValueAtTime(f,t);fl.Q.value=q;if(to)fl.frequency.exponentialRampToValueAtTime(to,t+a+d);
  const gn=ac.createGain();s.connect(fl);fl.connect(gn);gn.connect(master);gn.gain.setValueAtTime(.0001,t);gn.gain.exponentialRampToValueAtTime(vol,t+a);
  if(!loop){gn.gain.exponentialRampToValueAtTime(.0001,t+a+d);s.start(t);s.stop(t+a+d+.05);}else s.start(t);return {s,gn};}
const SFX={
  pluck:(i=Math.floor(Math.random()*7))=>tone(PENTA[i%10],{type:"triangle",vol:.16,d:.35}),
  chime:i=>{const f=PENTA[i%10]*1;tone(f,{vol:.11,d:1.6});tone(f*2.76,{vol:.035,d:.9});},
  plop:()=>{tone(620,{to:120,dt:.08,vol:.22,d:.14});noise({f:1800,vol:.04,d:.08});},
  frog:(lo)=>{const b=lo?130:180;tone(b,{type:"square",to:b*.78,dt:.06,vol:.07,d:.1,lp:900});tone(b,{type:"square",to:b*.78,dt:.06,vol:.06,d:.1,lp:900,when:.13});},
  quack:()=>tone(560,{type:"sawtooth",to:380,dt:.12,vol:.06,d:.15,lp:1500}),
  purr:()=>{for(let k=0;k<18;k++)noise({type:"lowpass",f:260,vol:.16,a:.01,d:.03,when:k*.045});},
  wave:()=>noise({type:"bandpass",f:380,to:1300,vol:.22,a:.25,d:1.1,q:.7}),
  chirp:()=>{for(let k=0;k<3;k++)tone(2300+k*300,{to:3500,dt:.05,vol:.04,d:.07,when:k*.11});},
  sparkle:()=>{for(let k=0;k<3;k++)tone(PENTA[5+Math.floor(Math.random()*5)],{vol:.05,d:.5,when:k*.07});},
  gliss:()=>tone(600,{to:2400,dt:1,vol:.07,a:.05,d:1.3}),
  whale:()=>{tone(110,{to:240,dt:1.3,vol:.16,a:.4,d:1.6});tone(165,{to:330,dt:1.3,vol:.06,a:.4,d:1.6,when:.2});},
  thunk:()=>{tone(150,{type:"triangle",vol:.2,d:.2});tone(150,{type:"triangle",vol:.07,d:.2,when:.26});tone(150,{type:"triangle",vol:.03,d:.2,when:.5});},
  swish:()=>noise({type:"highpass",f:1500,vol:.07,a:.05,d:.4}),
  chord:()=>[0,2,4].forEach((i,k)=>tone(PENTA[i],{type:"triangle",vol:.12,d:.9,when:k*.03})),
  moment:()=>[0,2,4,7].forEach((i,k)=>tone(PENTA[i],{vol:.1,d:.8,when:k*.09})),
  sneeze:()=>{noise({type:"bandpass",f:900,to:2500,vol:.12,a:.18,d:.05});noise({type:"highpass",f:2000,vol:.2,a:.01,d:.18,when:.24});},
  tune:(notes,gap=.2,type="triangle")=>notes.forEach((n,k)=>tone(PENTA[n%10],{type,vol:.13,d:.45,when:k*gap}))
};
function setRain(on){if(on&&!rainSrc){rainSrc=noise({type:"highpass",f:2500,vol:.05,a:.8,loop:true});}if(!on&&rainSrc){try{rainSrc.gn.gain.setTargetAtTime(.0001,AC.currentTime,.4);const s=rainSrc.s;setTimeout(()=>{try{s.stop();}catch(_){}},1500);}catch(_){}rainSrc=null;}}
function updatePad(nf){if(!AC||!padG)return;const t=AC.currentTime;padG.gain.setTargetAtTime(S.sound&&musFailed?(state.lying?.012:.022):0,t,.8);
  if(musG)musG.gain.setTargetAtTime(S.sound&&musSrc?MUSIC_VOL:0,t,.5);
  padO[0].frequency.setTargetAtTime(146.83-nf*36.83,t,2);padO[1].frequency.setTargetAtTime(220-nf*55.19,t,2);}

// ---------- state ----------
const state={t:0,night:false,lying:false,boating:false,pocket:null,raining:false,kiteFallen:false,kiteTaken:false,boatMade:!!S.found.boat,boatAtShore:false,crabDone:false};
const C={tree:0,waves:0,sand:0,clover:0,ff:0,alt:0,lastFrog:-1,ducks:[],clouds:[0,0,0],sun:[],chime:[],stones:[],shape:[0,0,0],lieAt:0};
let svg,fx,sayEl,toastEl;

// ---------- helpers ----------
const byId=id=>svg.querySelector(`[data-id="${id}"]`);
const inner=id=>byId(id)?.querySelector(".a");
function restart(el,cls,ms=900){if(!el)return;el.classList.remove(cls);void el.getBoundingClientRect();el.classList.add(cls);clearTimeout(el["_t"+cls]);el["_t"+cls]=setTimeout(()=>el.classList.remove(cls),ms);}
function mk(tag,attrs,parent=fx){const e=document.createElementNS(NS,tag);for(const k in attrs)e.setAttribute(k,attrs[k]);parent.appendChild(e);return e;}
function later(f,ms){return setTimeout(f,ms);}
const PART={petal:(e)=>mk("ellipse",{rx:6,ry:3.5,fill:pick(["#f2aac6","#f7c6d9","#ffd0dc"])},e),spark:e=>mk("path",{d:"M0 -7 L2 -2 7 0 2 2 0 7 -2 2 -7 0 -2 -2Z",fill:pick(["#fff6b8","#ffffff","#ffe08a"])},e),
  note:e=>mk("path",{d:"M0 0 a4 3 0 1 0 0.1 0 M4 -1 V-16 l7 3",stroke:"#9c84c5","stroke-width":2,fill:"#9c84c5"},e),heart:e=>mk("path",{d:"M0 4 c-8 -6 -8 -12 -3 -13 c2 0 3 1 3 3 c0 -2 1 -3 3 -3 c5 1 5 7 -3 13z",fill:"#ff9fb8"},e),
  seed:e=>mk("path",{d:"M0 0 v-8 M-3 -10 l3 2 3 -2",stroke:"#fff",fill:"none","stroke-width":1.4},e),drop:e=>mk("ellipse",{rx:2.5,ry:4,fill:"#bfe3f7"},e),
  leaf:e=>mk("ellipse",{rx:5,ry:2.5,fill:"#9fcf9a"},e),glow:e=>mk("circle",{r:3,fill:"#fff9a8"},e),flower:e=>mk("circle",{r:4,fill:pick(["#ffd0dc","#fff3b0","#d6c5ff","#ffffff"])},e)};
function burst(x,y,kind,n=8,spread=60,up=-60){for(let i=0;i<n;i++){const wrap=mk("g",{transform:`translate(${x} ${y})`});const p=PART[kind](wrap);p.classList.add("pt");
  p.style.setProperty("--dx",rnd(-spread,spread).toFixed(0)+"px");p.style.setProperty("--dy",(up+rnd(-spread*.5,spread*.4)).toFixed(0)+"px");p.style.setProperty("--r",rnd(-200,200).toFixed(0)+"deg");p.style.animationDelay=(i*.03).toFixed(2)+"s";later(()=>wrap.remove(),1500+i*30);}}
function ring(x,y,color="#fff",rx=22){const e=mk("ellipse",{cx:x,cy:y,rx,ry:rx*.36,fill:"none",stroke:color,"stroke-width":3});e.classList.add("ring");later(()=>e.remove(),1450);}
function bubble(x,y,text){const w=Math.max(44,[...text].reduce((s,c)=>s+(c.charCodeAt(0)>255?17:9),0)+20);const o=mk("g",{transform:`translate(${Math.max(w/2+4,Math.min(1076-w/2,x))} ${Math.max(40,y)})`}),b=mk("g",{},o);b.classList.add("bubble");b.style.animationDuration="3.2s";
  mk("rect",{x:-w/2,y:-30,width:w,height:30,rx:14,fill:"#fffdf8",stroke:"#ecd9e6"},b);mk("path",{d:"M-6 0 l6 9 6 -9z",fill:"#fffdf8"},b);const tx=mk("text",{x:0,y:-10,"text-anchor":"middle","font-size":16,"font-weight":800,fill:"#6f5378"},b);tx.textContent=text;later(()=>o.remove(),3200);} /* pace A3: 2.5 s fully visible */
let sayAt=0,sayNeed=0,sayQ=[],sayT=0; /* pace A3 (row 27) */
function sayRead(x){const s=String(x||""),h=(s.match(/[\u4e00-\u9fff]/g)||[]).length,w=s.split(/\s+/).filter(q=>/[A-Za-z0-9]/.test(q)).length;return h?Math.max(2500,1000+h/6*1000):Math.max(2500,1000+w/3*1000);}
function sayShow(o){const tx=tr(o);sayEl.textContent=tx;sayEl.classList.remove("fresh");void sayEl.offsetWidth;sayEl.classList.add("fresh");sayAt=performance.now();sayNeed=sayRead(tx);}
function pumpSay(){clearTimeout(sayT);while(sayQ.length&&sayQ[0].ok&&!sayQ[0].ok())sayQ.shift();if(!sayQ.length)return;const w=sayNeed-(performance.now()-sayAt);if(w>0){sayT=setTimeout(pumpSay,w+20);return}sayShow(sayQ.shift().o);if(sayQ.length)pumpSay();}
function say(o){sayShow(o);pumpSay();} /* the player's own action: at once */
function sayTimed(o,ok,key){if(key)sayQ=sayQ.filter(q=>q.key!==key);sayQ.push({o,ok,key});pumpSay();} /* a timer line: after the current line's reading time; ok() is checked when it shows, a newer line with the same key replaces a queued one */
function find(id){if(S.found[id])return false;S.found[id]=T;D.found.push(id);save();SFX.moment();
  toastEl.innerHTML=`<b>✿ ${tr(TX.moment)}</b><span></span>`;toastEl.querySelector("span").textContent=tr(MOM[id][2]);toastEl.hidden=false;toastEl.classList.remove("toast");void toastEl.offsetWidth;toastEl.classList.add("toast");
  clearTimeout(find.t);{const tx=toastEl.textContent||'',han=(tx.match(/[\u4e00-\u9fff]/g)||[]).length,w=tx.split(/\s+/).filter(q=>/[A-Za-z0-9]/.test(q)).length;const nd=Math.max(2500,han?1000+han/6*1000:1000+w/3*1000),du=Math.max(3700,Math.ceil(nd/0.75));toastEl.style.animationDuration=du+'ms';find.t=later(()=>{toastEl.hidden=true;},du)} /* pace A3: the fade (from 85 %) follows the reading time */updateCount();return true;}
function center(el){const r=el.getBoundingClientRect();return toSvg(r.left+r.width/2,r.top+r.height/2);}
function toSvg(cx,cy){const p=svg.createSVGPoint();p.x=cx;p.y=cy;const q=p.matrixTransform(svg.getScreenCTM().inverse());return {x:q.x,y:q.y};}
function show(id,on){const e=svg.querySelector("#"+id);if(e){e.classList.toggle("hidden",!on);if(e.hasAttribute("data-id"))e.setAttribute("tabindex",on?"0":"-1");}}
const ICON={pebble:"🪨",petal:"🌸",shell:"🐚",kite:"🪁"}; // UI glyphs, no drawn icons
function setPocket(item){state.pocket=item;const p=$("#pocket");p.hidden=!item;if(item){p.querySelector(".g").textContent=ICON[item]||"";p.querySelector(".nm").textContent=tr(ITEMS[item]);p.setAttribute("aria-label",tr(TX.pocket)+": "+tr(ITEMS[item])+" · "+tr(TX.tapUse));restart(p,"pop",450);}}
function take(item,pt){if(state.pocket===item){setPocket(null);say(L("You put it back where it was.","你把它放回了原处。"));SFX.pluck(1);return;}
  const had=state.pocket;if(had==="kite"){show("kiteDown",true);}setPocket(item);SFX.pluck(4);burst(pt.x,pt.y,"spark",4,20,-20);
  say(had?L(`You swap the ${ITEMS[had].en.toLowerCase()} for ${an(ITEMS[item].en)}.`,`你把${ITEMS[had].zh}换成了${ITEMS[item].zh}。`):L(`${cap(an(ITEMS[item].en))} goes in your pocket. Try it on things.`,`${ITEMS[item].zh}放进了口袋。拿它去碰碰别的东西吧。`));}

// ---------- reactions ----------
const night=()=>state.night;
function act(id,pt,el){
  audio();D.taps++;if(D.taps%5===0)save();
  if(!S.found.hello)find("hello");
  if(!S.found["w_"+WEATHER])find("w_"+WEATHER);
  const it=state.pocket,a=el?.querySelector(".a");
  const m=/^([a-z]+)(\d)?$/.exec(id)||[],base=m[1],n=+m[2]||0;
  switch(base){
  case "sun":{SFX.chord();restart(a,"squash",520);burst(pt.x,pt.y,night()?"glow":"spark",8,60,-20);
    const t=performance.now();C.sun=C.sun.filter(x=>t-x<1600);C.sun.push(t);
    if(C.sun.length>=3&&!night()){C.sun=[];jumpTo(.57);find("hurry");say(L("You hurry the sun along. It blushes and sets.","你催了催太阳，它红着脸落山了。"));}
    else{nextPhase();say(night()?pick([L("The moon yawns and nudges the night along.","月亮打了个哈欠，把夜往前推了推。"),L("The moon rolls a little further. Time is very relaxed here.","月亮又滚远了一点。这里的时间很随意。")]):pick([L("The sun giggles and skips ahead.","太阳咯咯笑着往前跳了一格。"),L("Boop. The sun moves on, in no hurry.","啵。太阳慢悠悠地往前走。")]));}
    break;}
  case "cloud":{SFX.swish();C.shape[n]=(C.shape[n]+1)%4;el.querySelector(".cloudbody").innerHTML=cloudShape(C.shape[n]);restart(a,"squash",520);burst(pt.x,pt.y,"drop",4,30,10);
    const t=performance.now();C.clouds[n]=t;
    if(C.clouds.every(x=>t-x<2600)&&!state.raining){startRain();find("rain");say(L("All three clouds at once! They burst into a happy little rain.","三朵云一起拍！它们下起了开心的小雨。"));}
    else say([L("The cloud puffs up and turns into a sheep. Probably.","云朵鼓起来，变成了一只羊。大概吧。"),L("Now it's a teapot. Clouds do what they like here.","现在它是个茶壶了。这里的云想变什么就变什么。"),L("A cloud whale! It waves its tail.","一头云朵鲸！它摇了摇尾巴。"),L("Back to being a cloud. Very fluffy.","又变回一朵云了。很蓬松。")][C.shape[n]===0?3:C.shape[n]-1]);break;}
  case "sky":{SFX.pluck();burst(pt.x,pt.y,night()?"glow":"spark",5,40,0);say(night()?pick([L("You point at a star. It twinkles back.","你指了指一颗星星，它眨眼回应你。"),L("The sky is enormous tonight, and all yours.","今晚的天空好大，全都是你的。")]):pick([L("The sky is very big and has nowhere to be.","天空很大，而且它哪儿也不用去。"),L("A small bird says hi on its way past.","一只小鸟路过时跟你打了个招呼。"),L("You watch the sky. Nobody is waiting for you.","你看着天空。没有人在等你。")]));if(!night()&&Math.random()<.5)SFX.chirp();break;}
  case "grass":{SFX.pluck();const fo=mk("g",{transform:`translate(${pt.x.toFixed(1)} ${pt.y.toFixed(1)})`,"pointer-events":"none"},svg.querySelector("#land")),f=mk("g",{class:"a"},fo);
    mk("path",{d:"M0 0 q-1 -8 0 -14",stroke:"#6fae86","stroke-width":2,fill:"none"},f);const c=pick(["#ffd0dc","#fff3b0","#d6c5ff","#ffffff","#ffc4ba"]);[0,72,144,216,288].forEach(r=>mk("ellipse",{cx:0,cy:-19,rx:3,ry:5,fill:c,transform:`rotate(${r} 0 -14)`},f));mk("circle",{cx:0,cy:-14,r:2.6,fill:"#ffe08a"},f);
    restart(f,"hop",520);
    say(pick([L("A tiny flower pops up where you tapped.","你点过的地方冒出了一朵小花。"),L("The grass tickles. Another flower says hello.","草地痒痒的。又一朵小花跟你打招呼。"),L("You could plant a whole meadow like this. No rush.","照这样能种出一整片花海。不急。")]));break;}
  case "willow":{SFX.swish();restart(a,"sway",1500);burst(pt.x,pt.y,"leaf",6,50,10);say(night()?L("The willow whispers. Someone inside it blinks.","柳树沙沙作响，里面有谁眨了眨眼。"):pick([L("The willow sways like a curtain. Behind it: nothing to do.","柳枝像帘子一样摇。帘子后面：没有要做的事。"),L("Shhh, says the willow, to nobody in particular.","嘘——柳树对谁也没说。")]));break;}
  case "owl":{SFX.tune([3,1],.25,"sine");restart(a,"hop",520);bubble(pt.x,pt.y-30,lang()==="en"?"Who?":"谁呀？");C.owl=(C.owl||0)+1;if(C.owl>=2)find("owl");say(L("The owl asks who you are. Nobody in particular, you say.","猫头鹰问你是谁。你说：一个不用上班的人。"));break;}
  case "pond":{if(it==="pebble"){skip(pt);break;}
    SFX.plop();ring(pt.x,pt.y,"#fff",22);later(()=>ring(pt.x,pt.y,"#e6f7fb",34),180);
    if(night()){find("moonpond");say(L("The moon wobbles in the pond, then settles back.","月亮在池塘里晃了晃，又静了下来。"));}
    else say(pick([L("Plip. The pond ripples and the ducks look over.","噗通。池塘泛起涟漪，小鸭都看了过来。"),L("A fish blows a bubble at you.","一条小鱼朝你吐了个泡泡。"),L("The pond holds the whole sky, upside down.","池塘把整片天空倒着装了进来。")]));break;}
  case "pad":{if(it==="kite"){setPocket(null);state.kiteFallen=false;show("treekite",true);find("boat");state.boatMade=true;SFX.tune([0,2,4,7]);burst(pt.x,pt.y,"spark",10,50,-30);say(L("You fold the old kite into a paper boat. It sails off on a breeze…","你把旧风筝折成了一只纸船。它随风漂走了……"));later(()=>{state.boatAtShore=true;show("paperboat",true);},5000);break;}
    SFX.plop();restart(a,"wob",620);if(night()){find("lotus");SFX.sparkle();burst(pt.x,pt.y-10,"glow",6,30,-30);say(L("A lotus opens on the lily pad, only for the night.","荷叶上开出一朵莲花，只在夜里开。"));}
    else say(pick([L("The lily pad wobbles. A drop of water rolls around on it.","荷叶晃了晃，上面的水珠滚来滚去。"),L("Boing. Lily pads are springier than you'd think.","嘣。荷叶比你想的更有弹性。")]));break;}
  case "frog":{SFX.frog(night());restart(a,"hop",520);bubble(pt.x,pt.y-36,lang()==="en"?"ribbit":"呱");
    C.alt=C.lastFrog!==n&&C.lastFrog>=0?C.alt+1:1;C.lastFrog=n;
    if(C.alt>=6){C.alt=0;frogChoir();find("choir");say(night()?L("The frogs harmonise under the stars.","青蛙们在星空下唱起了和声。"):L("Six turns and the frogs start a whole choir!","轮了六次，青蛙们组成了合唱团！"));}
    else say(pick([L("The frog ribbits back, very seriously.","青蛙很认真地呱了回来。"),L("Ribbit. It is the other frog's turn now.","呱。轮到另一只青蛙了。")]));break;}
  case "duck":{SFX.quack();restart(a,"hop",520);bubble(pt.x,pt.y-30,lang()==="en"?"quack":"嘎");C.ducks.push(n);C.ducks=C.ducks.slice(-3);
    if(C.ducks.join()==="0,1,2"){C.ducks=[];[0,1,2].forEach(i=>later(()=>{restart(byId("duck"+i).querySelector(".m"),"parade",4100);SFX.quack();},i*200));find("parade");say(L("One, two, three! The ducks parade around the pond.","一、二、三！小鸭们绕着池塘排队游行。"));}
    else say(pick([L("Quack. The duck paddles in a little circle.","嘎。小鸭划了个小圈。"),L("The duck looks at you as if you're supposed to go next.","小鸭看着你，好像该你了。")]));break;}
  case "stone":{tone(PENTA[n],{type:"triangle",vol:.16,d:.4});restart(a,"squash",500);burst(pt.x,pt.y,"spark",3,20,-20);C.stones.push(n);C.stones=C.stones.slice(-5);
    if(C.stones.join()==="0,1,2,3,4"){C.stones=[];later(()=>SFX.tune([0,1,2,3,4,5,7],.16),300);show("pondbow",true);later(()=>show("pondbow",false),5000);find("stones");say(L("Left to right, the stones sing a little song. A rainbow agrees.","从左到右，石头唱了一首小曲，彩虹也跟着出现了。"));}
    else say(L("The stone plays a note when you step on it.","踩上去，石头会唱一个音。"));break;}
  case "pebbles":take("pebble",pt);break;
  case "petals":take("petal",pt);break;
  case "shell":take("shell",pt);break;
  case "kite":{show("kiteDown",false);take("kite",pt);break;}
  case "tree":{SFX.swish();restart(a,"shake",520);burst(pt.x,pt.y,"petal",12,90,40);C.tree++;
    if(C.tree>=5&&!state.kiteFallen&&state.pocket!=="kite"){C.tree=0;state.kiteFallen=true;show("treekite",false);show("kiteDown",true);restart(svg.querySelector("#kiteDown .a"),"hop",520);SFX.plop();find("kite");say(L("An old kite tumbles out of the blossoms!","一只旧风筝从花丛里掉了下来！"));}
    else say(night()?L("Petals drift down in the moonlight.","花瓣在月光里慢慢飘落。"):pick([L("A shower of petals. Some land in your hair.","下起了花瓣雨，有几片落在你头发上。"),L("The tree shakes and giggles. Something up there rustles.","樱花树抖了抖，咯咯直笑。上面有什么东西沙沙响。")]));break;}
  case "chime":{const t=performance.now();C.chime=C.chime.filter(x=>t-x<3000);C.chime.push(t);SFX.chime(C.chime.length-1);restart(a,"sway",1500);burst(pt.x,pt.y+20,"note",2,30,-50);
    if(C.chime.length>=5){C.chime=[];later(()=>{SFX.tune([0,2,4,2,7],.24,"sine");beam();},500);find("chime");say(L("The chime plays its little song. Far away, the lighthouse blinks back.","风铃奏完了一首小曲。远处的灯塔眨眼回应。"));}
    else say(L("Ting. The wind chime answers in its own key.","叮。风铃用自己的调子回答你。"));break;}
  case "cup":{if(it==="petal"){setPocket(null);find("tea");state.tea=true;svg.querySelector("#teaTop").setAttribute("fill","#f7b8cf");SFX.tune([4,7,9],.15,"sine");steam(pt,"heart");say(L("Blossom tea! The steam curls into the shape of a cat.","樱花茶！热气卷成了一只猫的形状。"));break;}
    steam(pt,night()?"glow":"spark");SFX.pluck(5);if(night()){find("startea");say(L("Starlight pours into the teacup. It tastes like nothing to do.","星光倒进了茶杯。尝起来像“今天什么都不用做”。"));}
    else say(pick([L("The teacup refills itself. Of course it does.","茶杯自己又满了。理所当然。"),L("Warm tea, nowhere to be.","一杯热茶，哪儿也不用去。")]));break;}
  case "cat":{if(it==="petal"){setPocket(null);SFX.sneeze();restart(a,"squash",520);burst(pt.x,pt.y,"petal",8,40,-30);find("sneeze");say(L("Achoo! The cat sneezes the petal right back at you.","阿嚏！猫咪把花瓣打着喷嚏还给了你。"));break;}
    if(state.tea&&!S.found.teacat){find("teacat");catTo(70,-8,6000);SFX.purr();say(L("The cat climbs into the teacup and curls up. It fits, somehow.","猫咪爬进茶杯，团成一团。居然装得下。"));break;}
    SFX.purr();restart(a,"squash",520);burst(pt.x,pt.y-20,"heart",3,30,-50);
    if(night()){find("nightcat");say(L("Two glowing eyes. The cat walks you around the hill.","两只发光的眼睛。猫咪陪你在山坡上散步。"));}
    else say(pick([L("Purrrr. The cat stretches and lies back down.","呼噜噜。猫咪伸了个懒腰又躺下了。"),L("The cat flops over. It also has nothing to do today.","猫咪翻了个身。它今天也什么都不用做。")]));break;}
  case "hammock":{toggleLie();break;}
  case "dand":{const pf=el.querySelector(".puff");if(pf.style.opacity==="0"){say(L("That one's resting. It'll fluff up again soon.","这朵在休息，过会儿又会蓬起来。"));SFX.pluck(0);break;}
    pf.style.opacity="0";later(()=>{pf.style.opacity="";},9000);SFX.swish();const far=WEATHER==="wind"?160:70;burst(pt.x,pt.y-30,night()?"glow":"seed",12,far,-90);
    say(night()?L("The seeds float off and become fireflies.","种子飘走，变成了萤火虫。"):WEATHER==="wind"?L("The wind takes the seeds all the way to the sea!","风把种子一路吹到了海边！"):L("Puff! Seeds everywhere. Make a wish if you like.","呼！种子飞得到处都是。想许愿就许吧。"));break;}
  case "clover":{SFX.pluck();restart(a,"squash",500);C.clover++;burst(pt.x,pt.y,"leaf",4,30,-30);if(C.clover%25===0){find("clover");SFX.sparkle();burst(pt.x,pt.y,"spark",10,40,-40);say(L("A four-leaf clover! Lucky, for someone with nowhere to be.","一株四叶草！对一个哪儿也不用去的人来说，真幸运。"));}
    else say(pick([L("Three leaves. Still lovely.","三片叶子。也很好。"),L("You look through the clover. Plenty of time.","你在三叶草里慢慢找。时间多的是。")]));break;}
  case "butterflies":{SFX.chirp();restart(a,"hop",520);burst(pt.x,pt.y,"flower",6,60,-40);say(L("The butterflies scatter, then come back to see what you'll do.","蝴蝶飞散开，又飞回来看你要干什么。"));break;}
  case "fireflies":{SFX.sparkle();burst(pt.x,pt.y,"glow",8,50,-30);C.ff++;if(C.ff>=10&&!S.found.lantern){find("lantern");show("lantern",true);say(L("The fireflies gather into a little lantern by the hammock.","萤火虫聚在吊床边，成了一盏小灯笼。"));}
    else say(L("The fireflies swirl around your hand.","萤火虫绕着你的手打转。"));break;}
  case "waves":{if(it==="pebble"){setPocket(null);SFX.plop();ring(pt.x,pt.y,"#fff",20);say(L("The sea keeps your pebble. It says thanks.","大海收下了你的小石子，还说了声谢谢。"));break;}
    SFX.wave();burst(pt.x,pt.y,night()?"glow":"drop",8,50,-40);C.waves++;
    if(C.waves%10===0){dolphin();break;}
    if(night()){find("glowtide");say(L("The waves glow blue where you touch them.","你碰到的浪花发出了蓝光。"));}
    else say(pick([L("Whoosh. The wave runs up and tickles your toes.","哗——浪花冲上来挠你的脚趾。"),L("The sea splashes back. It seems excited.","大海溅了回来，看起来很兴奋。"),L("Foam fizzes on the sand.","泡沫在沙滩上滋滋作响。")]));break;}
  case "sand":{SFX.pluck(2);const f=mk("ellipse",{cx:pt.x,cy:pt.y,rx:6,ry:3,fill:"#e8c4a6"},svg.querySelector("#land"));f.setAttribute("pointer-events","none");later(()=>f.remove(),20000);C.sand++;
    if(C.sand===3&&!state.crabDone){state.crabDone=true;show("sandHeart",true);show("crab",true);later(()=>{SFX.tune([7,4,7],.15);burst(900,640,"heart",6,30,-40);},700);find("crab");say(L("You doodle in the sand. A crab pops out and draws a heart back.","你在沙滩上涂画，一只螃蟹钻出来，回画了一颗爱心。"));later(()=>{show("crab",false);},9000);}
    else say(pick([L("A little doodle in the warm sand.","在暖暖的沙子上画了一笔。"),L("The sand is warm and in no hurry.","沙子暖暖的，一点也不着急。")]));break;}
  case "paperboat":{if(!state.boatAtShore)break;state.boatAtShore=false;show("boatCrab",true);SFX.tune([0,4,7,9],.18);
    restart(svg.querySelector("#paperboat .m"),"away",5100);later(()=>{show("paperboat",false);show("boatCrab",false);},5000);
    find("captain");say(L("A crab hops aboard the paper boat and sails off, saluting.","一只螃蟹跳上纸船，敬了个礼，扬帆远去。"));break;}
  case "boat":{toggleBoat();break;}
  case "lighthouse":{beam();SFX.chime(7);if(night()){find("beam");if(S.found.chime&&!S.found.duet){later(()=>SFX.tune([0,2,4,2,7],.24,"sine"),300);later(()=>SFX.tune([7,4,2,4,0],.24,"triangle"),1600);find("duet");say(L("The lighthouse sings the wind chime's song in rainbow light.","灯塔用彩虹光唱起了风铃的曲子。"));break;}
    say(L("A rainbow beam sweeps the sea.","彩虹光柱扫过海面。"));}else say(pick([L("The lighthouse sweeps its beam, just for you.","灯塔扫了一圈光，只为你。"),L("Blink. Nobody needs guiding today. It does it for fun.","眨眼。今天没人需要指路，它只是觉得好玩。")]));break;}
  case "log":{if(it==="shell"){setPocket(null);show("hog",true);show("hogHat",true);SFX.tune([4,2,7],.16);burst(pt.x-40,pt.y,"heart",5,30,-40);find("hat");say(L("A hedgehog pops out and tries on the shell as a hat. Perfect fit.","一只刺猬钻出来，把贝壳戴成了帽子。刚刚好。"));break;}
    SFX.thunk();restart(a,"wob",620);if(night()){show("hog",true);say(L("A sleepy hedgehog peeks out of the log.","一只迷迷糊糊的刺猬从木头里探出头。"));}else say(L("Knock knock. The log echoes. Someone inside snores softly.","咚咚。木头传来回声，里面有谁在轻轻打呼。"));break;}
  case "visitor":visit(pt,a);break;
  case "bloom":{SFX.sparkle();restart(a,"squash",520);burst(pt.x,pt.y-30,"spark",10,40,-40);find("b"+BLOOM);say(L(`A ${MOM["b"+BLOOM][2].en.toLowerCase()}. It only blooms here today.`,`一朵${MOM["b"+BLOOM][2].zh}。它今天只开在这里。`));break;}
  case "star":{const s=svg.querySelector("#shoot");s.innerHTML="";SFX.gliss();burst(pt.x,pt.y,"spark",14,80,-20);find("wish");say(L("You make a wish. It's a secret, and that's fine.","你许了一个愿。是秘密，那也很好。"));break;}
  default:SFX.pluck();
  }
}
function steam(pt,kind){burst(pt.x,pt.y-16,kind,5,14,-70);}
function skip(pt){setPocket(null);const k=1+Math.floor(Math.pow(Math.random(),.7)*6);D.skips=Math.max(D.skips||0,k);save();SFX.swish();
  for(let i=0;i<k;i++)later(()=>{const x=pt.x-60+i*(120/k)+rnd(-6,6),y=pt.y+rnd(-6,6);ring(x,y,"#fff",16-i);SFX.plop();},250+i*230);
  later(()=>{find("skip");if(k>=6)find("six");sayTimed(L(`The pebble skips ${k} time${k>1?"s":""}!`,`小石子跳了 ${k} 下！`));},300+k*230);}
function frogChoir(){[0,2,4,7,4,9].forEach((nn,k)=>later(()=>{tone(PENTA[nn]/2,{type:"square",vol:.05,d:.25,lp:800});restart(inner("frog"+(k%2)),"hop",520);burst(k%2?328:96,(k%2?548:606)-30,"note",1,20,-40);},k*260));}
function catTo(dx,dy,ms){const mm=byId("cat").querySelector(".m");mm.style.transform=`translate(${dx}px,${dy}px)`;/* Q2: no shrink, the cat stays a 44 px+ target after Nap buddies */clearTimeout(catTo.t);if(ms)catTo.t=later(()=>{mm.style.transform="";},ms);}
function catHome(){clearTimeout(catTo.t);byId("cat").querySelector(".m").style.transform="";}
function beam(){restart(svg.querySelector(".beam"),"on",3100);}
function dolphin(){show("dolphin",true);restart(svg.querySelector("#dolphinA"),"leap",1700);later(()=>show("dolphin",false),1650);SFX.tune([0,4,7],.12,"sine");find("dolphin");
  if(state.raining){show("rainbow",true);later(()=>show("rainbow",false),7000);find("searainbow");say(L("A dolphin leaps through the rain and leaves a rainbow behind.","海豚在雨中跃起，留下一道彩虹。"));}
  else say(L("A dolphin leaps out to say hello!","一只海豚跃出水面跟你打招呼！"));}
function startRain(){state.raining=true;show("rain",true);setRain(true);later(()=>{state.raining=false;if(WEATHER!=="drizzle")show("rain",false);setRain(WEATHER==="drizzle");},16000);}
let lieTimers=[];
function toggleLie(){
  if(state.boating)toggleBoat();
  state.lying=!state.lying;svg.classList.toggle("lying",state.lying);lieTimers.forEach(clearTimeout);lieTimers=[];updatePad(state.night?1:0);
  if(!state.lying){show("birds",false);catHome();svg.querySelector("#shoot").innerHTML="";say(L("You get up, stretch, and wander off. Nothing was waiting.","你起身伸了个懒腰，随便走走。没有什么在等你。"));SFX.pluck(3);return;}
  D.naps=(D.naps||0)+1;save();SFX.tune([4,2,0],.22,"sine");find("nap");
  say(night()?L("You lie in the hammock and look up. So many stars.","你躺进吊床往上看。好多星星。"):L("You flop into the hammock. The world can wait. It isn't even waiting.","你倒进吊床。世界可以等等。其实它根本没在等。"));
  lieTimers.push(later(()=>{if(!state.lying)return;show("birds",true);SFX.chirp();sayTimed(L("Two little birds land on the hammock rope.","两只小鸟落在了吊床绳上。"),()=>state.lying);},4500));
  lieTimers.push(later(()=>{if(!state.lying)return;catTo(18,-166,0);SFX.purr();find("buddies");sayTimed(L("The cat jumps up and naps on your belly.","猫咪跳上来，趴在你肚子上睡着了。"),()=>state.lying);},2600));
  const shoot=()=>{if(!state.lying)return;if(state.night){const s=svg.querySelector("#shoot");s.classList.remove("hidden");s.innerHTML=`<g data-id="star" role="button" tabindex="0" transform="translate(${rnd(640,1000).toFixed(0)} ${rnd(40,120).toFixed(0)})"><g class="streak"><path d="M0 0 l90 -30" stroke="#fffbe6" stroke-width="3" stroke-linecap="round" opacity=".7"/><circle r="6" fill="#fffbe6"/><circle r="22" fill="url(#glow)"/><rect class="hit" x="-56" y="-56" width="112" height="112"/></g></g>`;SFX.gliss();later(()=>{s.innerHTML="";},5600);}
    lieTimers.push(later(shoot,9000));};
  lieTimers.push(later(shoot,state.night?6000:9000));
  if(state.night&&S.found.choir)lieTimers.push(later(()=>{if(!state.lying||!state.night)return;frogChoir();find("lullaby");sayTimed(L("The frogs sing you a lullaby from the pond.","青蛙们在池塘边为你唱起了摇篮曲。"),()=>state.lying&&state.night);},11000));
}
function toggleBoat(){if(state.lying)toggleLie();state.boating=!state.boating;svg.classList.toggle("boating",state.boating);SFX.wave();
  if(state.boating){find("drift");say(L("You sit in the rowboat and drift. No oars needed. No destination either.","你坐进小船，随波漂着。不用划桨，也没有目的地。"));}
  else say(L("You hop back onto the warm sand.","你跳回了暖暖的沙滩。"));}
function visit(pt,a){const id="v"+VISITOR;restart(a,"hop",520);
  const lines=[
   ()=>{SFX.tune([0,2,4,7,9],.16,"sine");burst(pt.x,pt.y+40,"heart",5,30,-30);return L("The balloon traveller waves and drops a postcard: 'Nowhere to be. Wonderful.'","热气球旅人挥挥手，丢下一张明信片：“哪儿也不用去，真好。”");},
   ()=>{SFX.whale();burst(pt.x,pt.y-30,"drop",10,60,-60);return L("The sky whale sings a long, low song and sprays a little sky-rain.","天空鲸唱起悠长低沉的歌，还喷出一点天上的雨。");},
   ()=>{SFX.chirp();openLetter(true);return L("The pigeon hands you a letter.","鸽子递给你一封信。");},
   ()=>{SFX.tune([0,2,4,5,4,2,0],.18,"square");burst(pt.x,pt.y-30,"note",5,40,-50);return L("The fox squeezes out a wobbly little tune on the accordion.","狐狸拉起手风琴，奏了一首摇摇晃晃的小曲。");},
   ()=>{SFX.plop();burst(pt.x,pt.y,"spark",8,60,-20);return L("The paper boats twirl across the waves in a slow dance.","纸船们在浪花间慢慢跳起了舞。");},
   ()=>{SFX.swish();burst(pt.x+50,pt.y-200,"spark",8,40,-20);return L("The kid lets you hold the kite string for a while.","小孩让你拉了一会儿风筝线。");},
   ()=>{SFX.purr();bubble(pt.x,pt.y-40,"Zzz");return L("The bear snores and rolls over. It has also retired.","熊打着呼噜翻了个身。它也退休了。");},
   ()=>{SFX.quack();burst(pt.x,pt.y,"drop",6,40,-20);return L("The penguin waddles, slips, and slides happily into the sea.","企鹅摇摇摆摆，一滑，开心地溜进了海里。");}];
  const line=lines[VISITOR]();find(id);say(line);}

// ---------- day and night ----------
const KF=[[0,"#f4c4d6","#ffd8a1",.22],[.1,"#9fd3ea","#fde7cf",0],[.52,"#90cee7","#fbe3c8",0],[.6,"#c99ad6","#ffb7a8",.12],[.68,"#3a3277","#8a5aa8",.3],[.74,"#1d2563","#6a4eaa",.38],[.95,"#1d2563","#55489a",.38],[1,"#f4c4d6","#ffd8a1",.22]];
const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),mix=(a,b,k)=>"#"+hex(a).map((v,i)=>Math.round(v+(hex(b)[i]-v)*k).toString(16).padStart(2,"0")).join("");
function startT(){const d=new Date();let h=d.getHours()+d.getMinutes()/60;if(h<5.5)h+=24;const P=[[5.5,0],[7,.1],[17,.52],[18.5,.6],[20,.7],[29.5,1]];
  for(let i=1;i<P.length;i++)if(h<=P[i][0])return P[i-1][1]+(P[i][1]-P[i-1][1])*(h-P[i-1][0])/(P[i][0]-P[i-1][0]);return .3;}
let tween=null;
function jumpTo(target){const from=state.t;let to=target;if(to<=from)to+=1;tween={from,to,start:performance.now(),dur:1600};}
function nextPhase(){const ph=[0,.12,.57,.72,1];const t=state.t%1;const nx=ph.find(p=>p>t+.005)??1;jumpTo(nx===1?0:nx);}
const painted={};
function setA(sel,attr,val){const k=sel+attr;if(painted[k]===val)return;painted[k]=val;svg.querySelector(sel).setAttribute(attr,val);}
function paint(){const t=state.t%1;let i=0;while(i<KF.length-2&&KF[i+1][0]<=t)i++;const A=KF[i],B=KF[i+1],k=(t-A[0])/(B[0]-A[0]||1);
  setA("#sky0","stop-color",mix(A[1],B[1],k));setA("#sky1","stop-color",mix(A[2],B[2],k));
  const v=A[3]+(B[3]-A[3])*k;setA("#veil","opacity",v.toFixed(2));setA("#stars","opacity",Math.max(0,(v-.15)/.33).toFixed(2));
  const isN=v>.26;if(isN!==state.night){state.night=isN;svg.classList.toggle("night",isN);updatePad(isN?1:0);
    if(isN){sayTimed(L("The night comes in softly. Things behave differently after dark…","夜轻轻地来了。天黑以后，大家都不太一样……"),()=>state.night,"dn");}else sayTimed(L("Morning! A brand-new day with nothing in it.","早上好！崭新的一天，里面什么安排都没有。"),()=>!state.night,"dn");}
  const day=t<.66,p=day?t/.66:(t-.66)/.34;const x=60+960*p,y=400-330*Math.sin(Math.PI*p);setA('[data-id="sun"]',"transform",`translate(${x.toFixed(0)} ${y.toFixed(0)})`);}
let last=performance.now();
function loop(){const n=performance.now(),dt=Math.min(1000,n-last);last=n;
  if(tween){const k=Math.min(1,(n-tween.start)/tween.dur),e=k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2;state.t=(tween.from+(tween.to-tween.from)*e)%1;if(k>=1)tween=null;}
  else state.t=(state.t+dt/DAY_MS)%1;
  paint();}

// ---------- journal, letter, intro ----------
// No quota: the journal shows how many moments you have met, never how many are left.
function updateCount(){$("#jBtn .n").textContent=String(Object.keys(S.found).filter(k=>MOM[k]).length);}
function openSheet(html){const bg=$("#sheet");bg._at=performance.now(); /* pace A2 */bg.querySelector(".sheet").innerHTML=`<button class="x" type="button" aria-label="${tr(TX.close)}">×</button>`+html;bg.hidden=false;bg.querySelector(".x").onclick=closeSheet;
  // Open at the top (the close button and the heading); focusing a button further down must not scroll the sheet.
  const sh=bg.querySelector(".sheet");sh.scrollTop=0;const f=bg.querySelector("button.big")||bg.querySelector(".x");f.focus({preventScroll:true});}
function closeSheet(){$("#sheet").hidden=true;}
const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
function openJournal(){let h=`<div class="kicker">${esc(tr(TX.sub))}</div><h2>${esc(tr(TX.journal))} · ${Object.keys(S.found).filter(k=>MOM[k]).length}</h2><p>${esc(tr(TX.jsub))}</p>`;
  for(const sec of ["first","combo","night","secret","visitor","weather","bloom"]){h+=`<div class="jsec"><h3>${esc(tr(TX.sec[sec]))}</h3><div class="jgrid">`;
    for(const m of M.filter(x=>x[1]===sec)){const got=S.found[m[0]];h+=`<div class="jit${got?" got":""}"><b>${esc(got?tr(m[2]):tr(TX.unfound))}</b>${esc(got?"":tr(m[3]))}</div>`;}h+=`</div></div>`;}
  h+=`<div class="tomorrow">☀ ${esc(tr(TOMORROW[(VISITOR+1)%8]))}</div><div class="row"><a class="big soft" href="/tiny-town/classic/">${esc(tr(TX.classic))} · ${esc(lang()==="en"?"Gone to the Sea":"辞职去海边")}</a></div>`;openSheet(h);}
function letterText(d){const parts=[];
  if(d.found&&d.found.length)parts.push(L(`you found ${d.found.length} little moment${d.found.length>1?"s":""}`,`你遇见了 ${d.found.length} 件小确幸`));
  if(d.skips)parts.push(L(`skipped a stone ${d.skips} time${d.skips>1?"s":""}`,`打了一个 ${d.skips} 连跳的水漂`));
  if(d.naps)parts.push(L("napped in the hammock","在吊床上睡了个午觉"));
  if(!parts.length)parts.push(L(`poked the hill ${d.taps} times`,`戳了小山坡 ${d.taps} 下`));
  const en="Yesterday "+parts.map(p=>p.en).join(", ")+". The hill kept your spot warm.",zh="昨天"+parts.map(p=>p.zh).join("，")+"。小山坡给你留着位置，还是暖的。";return L(en,zh);}
function openLetter(fromPigeon){const d=prevDay&&S.days[prevDay];const body=d&&d.taps?letterText(d):L("Dear you: there is nothing on your list today. There never will be. Enjoy the hill.","亲爱的你：今天你的清单上什么都没有，以后也不会有。好好享受这座小山坡吧。");
  openSheet(`<div class="kicker">${esc(tr(TX.letterK))}</div><h2>${esc(tr(TX.title))}</h2><div class="letter">${esc(tr(body))}<br>${esc(tr(TX.weather[WEATHER]))}</div><div class="row"><button class="big" type="button">${esc(tr(fromPigeon?TX.close:TX.morning))}</button></div>`);
  $("#sheet .big").onclick=()=>{closeSheet();audio();};}
function openIntro(){openSheet(`<div class="kicker">${esc(tr(TX.sub))}</div><h2>${esc(tr(TX.intro1))}</h2><p>${esc(tr(TX.intro2))}</p><p>${esc(tr(TX.weather[WEATHER]))}</p><div class="row"><button class="big" type="button">${esc(tr(TX.go))}</button><a class="big soft" href="/tiny-town/classic/">${esc(tr(TX.classic))}</a></div>`);
  $("#sheet .big").onclick=()=>{closeSheet();audio();SFX.chord();save();};}

// ---------- page text, nooks, input ----------
function renderText(){document.title=tr(TX.title)+" · "+(lang()==="en"?"Gone to the Sea":"辞职去海边");$("#tTitle").textContent=tr(TX.title);$("#tSub").textContent=tr(TX.sub);
  $("#jBtn .t").textContent=tr(TX.journal);$("#sndBtn .t").textContent=tr(TX.sound);$("#sndBtn").setAttribute("aria-pressed",String(S.sound));$("#sndBtn").setAttribute("aria-label",tr(TX.sound));
  $("#classicLink .t").textContent=tr(TX.classic);$("#prevN").setAttribute("aria-label",lang()==="en"?"Look left":"往左看");$("#nextN").setAttribute("aria-label",lang()==="en"?"Look right":"往右看");
  svg.setAttribute("aria-label",tr(TX.title));for(const e of svg.querySelectorAll("[data-id]")){const id=e.getAttribute("data-id");if(NAME[id])e.setAttribute("aria-label",tr(NAME[id]));}
  if(state.pocket)setPocket(state.pocket);nookLabel();updateCount();if(!sayEl.textContent)say(TX.start);}
let sc;
function nookW(){return sc.scrollWidth/3;}
function curNook(){return Math.max(0,Math.min(2,Math.round((sc.scrollLeft+sc.clientWidth/2-nookW()/2)/nookW())));}
function goNook(i){i=Math.max(0,Math.min(2,i));sc.scrollTo({left:i*nookW()+nookW()/2-sc.clientWidth/2,behavior:"smooth"});}
function nookLabel(){$("#nookLabel").textContent=tr(TX.nooks[curNook()]);}
function layout(){const wide=sc.scrollWidth<=sc.clientWidth+2;$(".world-wrap").classList.toggle("wide",wide);padHits();}
// Every tap target is at least 44 x 44 screen px at the scene's current scale: the invisible hit rects grow around their
// centre (nothing drawn changes). Recomputed on resize from the original rect.
function padHits(){for(const r of svg.querySelectorAll("rect.hit")){const m=r.getScreenCTM();if(!m)continue;
  const k=Math.hypot(m.a,m.b)||1,need=44.5/k,d=r.dataset;
  if(d.ow===undefined){d.ox=r.getAttribute("x");d.oy=r.getAttribute("y");d.ow=r.getAttribute("width");d.oh=r.getAttribute("height");}
  const ow=+d.ow,oh=+d.oh,w=Math.max(ow,need),h=Math.max(oh,need);
  r.setAttribute("x",(+d.ox-(w-ow)/2).toFixed(1));r.setAttribute("y",(+d.oy-(h-oh)/2).toFixed(1));r.setAttribute("width",w.toFixed(1));r.setAttribute("height",h.toFixed(1));}}
function onTap(e){const el=e.target.closest("[data-id]");if(!el||!svg.contains(el))return;if(e.detail>0&&el.blur)el.blur();const id=el.getAttribute("data-id");const pt=e.clientX||e.clientY?toSvg(e.clientX,e.clientY):center(el);act(id,pt,el);}
function boot(){
  const host=$("#world");host.innerHTML=sceneSVG();svg=$("#scene");fx=svg.querySelector("#fx");sayEl=$("#say");toastEl=$("#toast");sc=$(".world-scroll");
  if(WEATHER==="drizzle"){show("rain",true);}
  if(S.found.lantern)show("lantern",true);
  if(S.found.boat&&!S.found.captain){state.boatAtShore=true;show("paperboat",true);}
  state.t=startT();paint();
  svg.addEventListener("click",onTap);
  svg.addEventListener("keydown",e=>{if((e.key==="Enter"||e.key===" ")&&e.target.closest&&e.target.closest("[data-id]")){e.preventDefault();const el=e.target.closest("[data-id]");act(el.getAttribute("data-id"),center(el),el);}});
  $("#pocket").onclick=usePocket;
  $("#jBtn").onclick=openJournal;
  $("#sndBtn").onclick=()=>{S.sound=!S.sound;save();if(!S.sound&&AC){updatePad(0);setRain(false);}else{audio();SFX.chord();updatePad(state.night?1:0);if(state.raining||WEATHER==="drizzle")setRain(true);}renderText();};
  $("#prevN").onclick=()=>goNook(curNook()-1);$("#nextN").onclick=()=>goNook(curNook()+1);
  sc.addEventListener("scroll",()=>{clearTimeout(sc._t);sc._t=setTimeout(nookLabel,80);},{passive:true});
  document.addEventListener("keydown",e=>{if(e.key==="Escape")closeSheet();if($("#sheet").hidden&&(e.key==="ArrowLeft"||e.key==="ArrowRight")&&!(e.target.closest&&e.target.closest("#scene"))){goNook(curNook()+(e.key==="ArrowLeft"?-1:1));}});
  $("#sheet").addEventListener("click",e=>{if(performance.now()-($("#sheet")._at||0)<500){e.stopPropagation();e.preventDefault()}},true); /* pace A2 */
  $("#sheet").addEventListener("click",e=>{if(e.target.id==="sheet")closeSheet();});
  window.addEventListener("morrowwish-language-change",renderText);
  addEventListener("resize",()=>{layout();nookLabel();});
  layout();requestAnimationFrame(()=>{sc.scrollLeft=nookW()*1.5-sc.clientWidth/2;nookLabel();});
  renderText();
  setInterval(()=>{if(!document.hidden)loop();else last=performance.now();},120);
  if(firstVisit)openIntro();else if(prevDay&&S.days[prevDay]&&S.days[prevDay].taps)openLetter(false);
  addEventListener("pagehide",()=>{save();AC?.suspend?.().catch(()=>{});});
  // The music (and pad) pause while the tab is hidden and go on where they were when it comes back.
  document.addEventListener("visibilitychange",()=>{if(document.hidden){save();AC?.suspend?.().catch(()=>{});}else if(AC&&S.sound)AC.resume().catch(()=>{});});
  save();
  window.__SUNDAY__={state:()=>({found:Object.keys(S.found).length,ids:Object.keys(S.found),total:M.length,t:state.t,night:state.night,pocket:state.pocket,weather:WEATHER,visitor:VISITOR,bloom:BLOOM,lying:state.lying,lang:lang()})};
}
function usePocket(){const it=state.pocket;if(!it)return;audio();const k=$("#pocket");restart(k,"pop",450);
  if(it==="shell"){SFX.wave();find("shell");say(L("You hold the shell to your ear. The sea is in there, humming.","你把贝壳贴在耳边。大海在里面轻轻哼着。"));return;}
  if(it==="kite"){show("flyKite",true);restart(svg.querySelector("#flyKiteA"),"kiteup",5100);later(()=>show("flyKite",false),5000);SFX.swish();SFX.tune([0,2,4,7,9],.3,"sine");find("flykite");say(L("Up, up! The old kite flies again, for no reason at all.","飞起来啦！旧风筝又飞上了天，毫无理由。"));return;}
  if(it==="pebble"){setPocket(null);SFX.plop();say(L("You toss the pebble up and catch… no. It rolls away happily.","你把小石子往上一抛，想接住……没接到。它开心地滚走了。"));return;}
  if(it==="petal"){setPocket(null);SFX.swish();say(L("You blow on the petal and it floats away on the breeze.","你对着花瓣吹了口气，它乘着风飘走了。"));}}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",boot);else boot();
})();
