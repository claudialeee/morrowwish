// starbell-14 story (PA 01:36Z, STORY-OUTLINE rev 2 section 4): every chapter ends on screen with its answer, its reveal
// and the next question, plus the six-bell strip (what is still to come) and the Echoes count (the ending you will get).
// The three endings are decided by play: how many of the 8 Echoes of Before you heard (the first one needs the Mockingtongue).
// Text only, existing art only; the lines quote the chapter's own scenes in campaign.mjs where they can.
export const LANDS=Object.freeze([["风铃镇","Windchime"],["眠根林","Rootsleep"],["千灯城","Lantern City"],["云脊群岛","Skyspine"],["月镜书库","Moonmirror"],["星坠原","Starfall"]]);
const P=(who,zh,en)=>Object.freeze({who,line:[zh,en]});
const WHO={yahe:["芽禾","Fern"],muling:["暮铃","Luna"],jinpo:["烬婆","Ember"],baikan:["白笺","Ivy"],player:["你","You"],note:["暮铃留下的笔记","The note Luna left"]};
// The scene that ends each chapter, in story order; lit = bells awake after it.
export const CHAPTERS=Object.freeze([
 Object.freeze({id:"forest",end:"forest:R-04",lit:2,title:["第二章 眠根林 · 第二座古铃醒了","Chapter 2 · Rootsleep · the second bell wakes"],
  answer:P(WHO.yahe,"摇一下，回一声。你的小铃和暮铃的铃坠，一直是这样说话的。","One ring, one answer. Your little bell and Luna's pendant have always talked like that."),
  reveal:P(WHO.muling,"六座古铃以前一呼一应，直到七年前那晚——……没什么。","The six bells used to answer each other, until that night seven years ago… Never mind."),
  question:["说到七年前，暮铃就停住了。她的铃坠，为什么总跟你的小铃一起响？","Luna stops whenever seven years ago comes up. Why does her pendant always ring with your little bell?"]}),
 Object.freeze({id:"forge",end:"forge:E-04",lit:3,title:["第三章 千灯城 · 第三座古铃醒了","Chapter 3 · Lantern City · the third bell wakes"],
  answer:P(WHO.jinpo,"当年有只猫提着一盏灯，灯一晃就叮当响，把影子全叫了回来。我记得那声音，记不得那张脸。","Years ago a cat carried a lantern that chimed when it swung, and it called every shadow home. I remember the sound, not the face."),
  reveal:P(WHO.jinpo,"那只提灯的猫离城前，在月镜书库借过书。借阅簿上该有名字。","Before that lantern cat left, it borrowed a book from the Moonmirror Library. The ledger should have a name."),
  question:["灯一晃就叮当响——跟你爪子里的小铃，是同一个声音。那只提灯的猫，会是你吗？","A lantern that chimed when it swung: the same sound as the little bell in your paw. Could that lantern cat have been you?"]}),
 Object.freeze({id:"sky",end:"sky:S-05",lit:4,title:["第四章 云脊群岛 · 第四座古铃醒了","Chapter 4 · Skyspine · the fourth bell wakes"],
  answer:P(WHO.baikan,"七年前的冬天，两只猫借过同一本封印旧谱。前些天，又有只披斗篷的猫把它借走了。","Seven years ago, in winter, two cats borrowed the same old seal score. A few days ago, a cat in a cloak borrowed it again."),
  reveal:P(WHO.player,"所以这次的黑雾，不是自己冒出来的？","So this mist didn't just rise on its own?"),
  question:["斗篷底下是谁？答案在月镜书库的借阅簿里。","Who is under the cloak? The answer is in the Moonmirror Library's ledger."]}),
 Object.freeze({id:"library",end:"library:M-05",lit:5,title:["第五章 月镜书库 · 第五座古铃醒了","Chapter 5 · Moonmirror · the fifth bell wakes"],
  answer:P(WHO.muling,"七年前，是你拿自己的记忆当锁，把噬忆兽关进了星铃。","Seven years ago, you used your own memories as the lock and shut the Memory Devourer inside the Star Bell."),
  reveal:P(WHO.baikan,"……暮铃？原来是你。斗篷换了，铃坠没换。","…Luna? So it was you. A new cloak, the same pendant."),
  question:["她明明知道封印旧谱有多危险。黑雾重起那天，正是你醒来那天——暮铃到底想做什么？","She knew how dangerous that seal score was. The mist came back the very day you woke. What is Luna trying to do?"]}),
 Object.freeze({id:"starfall",end:"starfall:F-05",lit:6,title:["第六章 星坠原 · 六座古铃都醒了","Chapter 6 · Starfall · all six bells are awake"],
  answer:P(WHO.note,"用六地所有猫的记忆，换回封印里你的那一份。","Trade the memories of every cat in the six lands for yours, locked in the seal."),
  reveal:P(WHO.note,"别来找我。这次换我替你选。——暮铃","Don't come after me. This time I choose for you. (Luna)"),
  question:["暮铃已经去了中央星铃——她要拿所有猫的记忆，换回你的。这一次，谁都不许替你选。","Luna has gone to the central Star Bell to trade every cat's memories for yours. This time, nobody chooses for you."]}),
 Object.freeze({id:"finale",end:"finale:B-04",lit:7,title:["终章 星铃 · 两半铃舌一起响了","Finale · the Star Bell · both halves ring together"],
  answer:P(WHO.muling,"封印是我松开的。我只想把你拉出来。……我们回家。","I loosened the seal. I only wanted to pull you out… Let's go home."),
  reveal:P(WHO.player,"一人一半，走散了也找得到。以后谁都不替谁选。","One half each, so we can always find each other. From now on, nobody chooses for anybody."),
  question:["暮铃把第二把花园钥匙塞进你爪心：「门后那段从前，等你全想起来，我们一起开。」","Luna presses the second garden key into your paw. \"The past behind that door: when you remember it all, we'll open it together.\""]})
]);
export const chapterFor=end=>CHAPTERS.find(c=>c.end===end)||null;
export const chapterById=id=>CHAPTERS.find(c=>c.id===id)||null;
export const ENDING_SCENE="epilogue:E-03";
// The 3 endings, decided by how many of the 8 Echoes of Before the player heard.
export const ENDINGS=Object.freeze({
 dim:Object.freeze({min:0,title:["结局一 · 铃坠的一声","Ending 1 · The pendant's one note"],text:["六地的猫都想起了回家的路。只有你的从前，还是雾蒙蒙的一片。暮铃把钥匙挂回门边，又把多带的一罐罐头推到你面前：「没关系，我替你记着。我们慢慢听。」","Every cat in the six lands remembers the way home. Only your own past is still a fog. Luna hangs the key back by the door and pushes her spare can towards you. \"It's all right. I remember for both of us. We'll listen slowly.\""]}),
 home:Object.freeze({min:4,title:["结局二 · 回家","Ending 2 · Home"],text:["六地的猫都找到了回家的路。你想起了一半的从前：铃房后的碎铜、根桥下的午睡、一千盏灯。剩下的，还在铃谱里等你。第二把钥匙，暮铃先替你收着。","Every cat in the six lands found the way home. You remember half of before: the scrap of bronze, the nap under the root bridge, a thousand lanterns. The rest is still waiting in the Bell Score. Luna keeps the second key for you, for now."]}),
 true:Object.freeze({min:8,title:["真结局 · 花园里的两声","True ending · Two notes in the garden"],text:["第二天一早，你用第二把钥匙打开花园的门。先响的是铃坠。叮。你摇了摇小铃，回了一声。暮铃笑了：「说好的，这回我先摇，你来答。」","Next morning, you open the garden door with the second key. The pendant rings first. Ding. You shake your little bell and answer. Luna smiles. \"Like we promised. This time I ring, and you answer.\""]})
});
export const ECHO_TOTAL=8;
export function endingFor(heard){const n=heard|0;return n>=ENDINGS.true.min?"true":n>=ENDINGS.home.min?"home":"dim";}
// What the player still has to hear, shown on every chapter card, the ending card and the title.
// ready: the next Echo can be heard now (its scene is done), so the line says where instead of when.
export function echoLine(heard,next,isZh,ready=false){const n=Math.max(0,Math.min(ECHO_TOTAL,heard|0)),left=ECHO_TOTAL-n;
 const base=isZh?"旧日回声 "+n+"/"+ECHO_TOTAL:"Echoes of Before "+n+"/"+ECHO_TOTAL;
 if(!left)return base+(isZh?" · 真结局已解锁 · 暮铃每天会想起一件旧事，回花园听她说":" · true ending unlocked · Luna recalls one old day each day: hear it in the garden");
 const tail=isZh?" · 听齐 8 段，结局会不一样":" · hear all 8 and the ending changes";
 const where=ready?(isZh?"现在就能在铃谱里听":"ready in the Bell Score"):null;
 return base+(next?(isZh?" · 下一段：「"+next.title[0]+"」（"+(where||next.hint[0])+"）":" · next: \""+next.title[1]+"\" ("+(where||next.hint[1])+")"):"")+tail;}
// The next Echo to aim for: the first one not heard yet, in story order.
export function nextEcho(vignettes,memories){return (vignettes||[]).find(v=>!(memories||[]).includes(v.id))||null;}
// The chapter-1 choice (Skye: redraw the map together, or trust her alone) is answered at the ending.
export const SKYE_END=Object.freeze({draw:["栖蓝：那张一起画的地图，我还贴在床头。左转三次，看见风铃就到家。","Skye: The map we drew together is still by my bed. Three left turns, then the wind chime, and you're home."],
 go:["栖蓝：我自己画的那条路，阿婆一次都没走错。那天你信我，我一直记着。","Skye: The way I drew alone, Gran never once got lost. You trusted me that day. I haven't forgotten."]});
// Each land's secret (regional-discoveries.mjs) opens when its chapter ends; the card says what is still hidden there.
export function secretLine(name,souvenir,found,isZh){if(!souvenir)return "";const t=isZh?souvenir[0]:souvenir[1],n=isZh?name[0]:name[1];
 return found?(isZh?n+"的秘密：已找到「"+t+"」":n+"'s secret: \""+t+"\" found"):(isZh?n+"还藏着一样东西：「"+t+"」——回地图上找闪光的地方":n+" still hides something: \""+t+"\". Look for the glints on the map");}
