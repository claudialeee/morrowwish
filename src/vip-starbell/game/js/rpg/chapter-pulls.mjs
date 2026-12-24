// starbell-14 story (PA 01:36Z, STORY-OUTLINE rev 2 section 4): every chapter ends on screen with its answer, its reveal
// and the next question, plus the six-bell strip (what is still to come) and the Echoes count (the ending you will get).
// The three endings are decided by play: how many of the 8 Echoes of Before you heard (the first one needs the Mockingtongue).
// Text only, existing art only; the lines quote the chapter's own scenes in campaign.mjs where they can.
export const LANDS=Object.freeze([["风铃镇","Windchime"],["眠根林","Rootsleep"],["千灯城","Lantern City"],["云脊群岛","Skyspine"],["月镜书库","Moonmirror"],["星坠原","Starfall"]]);
const P=(who,zh,en)=>Object.freeze({who,line:[zh,en]});
const WHO={yahe:["芽禾","Fern"],muling:["暮铃","Luna"],jinpo:["烬婆","Ember"],baikan:["白笺","Ivy"],player:["你","You"]};
// The scene that ends each chapter, in story order; lit = bells awake after it.
export const CHAPTERS=Object.freeze([
 Object.freeze({id:"forest",end:"forest:R-04",lit:2,title:["第二章 眠根林 · 第二座古铃醒了","Chapter 2 · Rootsleep · the second bell wakes"],
  answer:P(WHO.yahe,"摇一下，回一声。你的小铃和暮铃的铃坠，一直是这样说话的。","One ring, one answer. Your little bell and Luna's pendant have always talked like that."),
  reveal:P(WHO.muling,"六座古铃以前一呼一应，直到七年前那晚——……没什么。","The six bells used to answer each other, until that night seven years ago… Never mind."),
  question:["七年前那一晚，到底发生了什么？暮铃不肯说。下一座古铃在千灯城。","What happened that night seven years ago? Luna won't say. The next bell is in Lantern City."]}),
 Object.freeze({id:"forge",end:"forge:E-04",lit:3,title:["第三章 千灯城 · 第三座古铃醒了","Chapter 3 · Lantern City · the third bell wakes"],
  answer:P(WHO.jinpo,"七年前影子也满城乱跑。是一只提着铃铛灯的猫，把它们一只只叫回了家。","Seven years ago the shadows ran wild too. A cat with a chiming lantern called them home, one by one."),
  reveal:P(WHO.jinpo,"那只提灯的猫，后来去月镜书库借过一本书。","That lantern cat went to the Moonmirror Library afterwards and borrowed a book."),
  question:["它借走的是什么书？云脊群岛的风，也许知道。","What book did it borrow? The winds of Skyspine might know."]}),
 Object.freeze({id:"sky",end:"sky:S-05",lit:4,title:["第四章 云脊群岛 · 第四座古铃醒了","Chapter 4 · Skyspine · the fourth bell wakes"],
  answer:P(WHO.baikan,"七个冬天前，两只猫借过同一本封印旧谱。前些天，又有只披斗篷的猫把它借走了。","Seven winters ago, two cats borrowed the same old seal score. A few days ago, a cat in a cloak borrowed it again."),
  reveal:P(WHO.player,"所以这次的黑雾，不是自己冒出来的？","So this mist didn't just rise on its own?"),
  question:["斗篷底下是谁？答案在月镜书库的借阅簿里。","Who is under the cloak? The answer is in the Moonmirror Library's ledger."]}),
 Object.freeze({id:"library",end:"library:M-05",lit:5,title:["第五章 月镜书库 · 第五座古铃醒了","Chapter 5 · Moonmirror · the fifth bell wakes"],
  answer:P(WHO.muling,"七年前，是你拿自己的记忆当锁，把噬忆兽关进了星铃。","Seven years ago, you used your own memories as the lock and shut the Memory Devourer inside the Star Bell."),
  reveal:P(WHO.baikan,"……暮铃？原来是你。斗篷换了，铃坠没换。","…Luna? So it was you. A new cloak, the same pendant."),
  question:["借走封印旧谱的是暮铃。黑雾重起那天，正是你醒来那天——封印怎么会自己松开？","Luna took the seal score. The mist came back the day you woke up. How could the seal come loose by itself?"]}),
 Object.freeze({id:"starfall",end:"starfall:F-05",lit:6,title:["第六章 星坠原 · 六座古铃都醒了","Chapter 6 · Starfall · all six bells are awake"],
  answer:P(WHO.muling,"这铃坠七年没响过。……直到你回来那天。","This pendant didn't ring for seven years… until the day you came back."),
  reveal:P(WHO.player,"她的笔记：『以六地猫的记忆，换回封印里的那一份。别来找我。这次换我替你选。』","Her note: \"Trade the memories of the six lands' cats for the one inside the seal. Don't come after me. This time I choose for you.\""),
  question:["她真要拿大家的记忆换回你？星铃在等你——这次，谁都不许替你选。","Will she really trade everyone's memories for you? The Star Bell is waiting, and this time nobody chooses for you."]}),
 Object.freeze({id:"finale",end:"finale:B-04",lit:7,title:["终章 星铃 · 两半铃舌一起响了","Finale · the Star Bell · both halves ring together"],
  answer:P(WHO.muling,"封印是我松开的。我只想把你拉出来。……我们回家。","I loosened the seal. I only wanted to pull you out… Let's go home."),
  reveal:P(WHO.player,"一人一半，走散了也找得到。以后谁都不替谁选。","One half each, so we can always find each other. From now on, nobody chooses for anybody."),
  question:["回家以后还有最后一件事：暮铃说，花园的门上要挂第二把钥匙。","One last thing at home: Luna says the garden door needs a second key."]})
]);
export const chapterFor=end=>CHAPTERS.find(c=>c.end===end)||null;
export const chapterById=id=>CHAPTERS.find(c=>c.id===id)||null;
export const ENDING_SCENE="epilogue:E-03";
// The 3 endings, decided by how many of the 8 Echoes of Before the player heard.
export const ENDINGS=Object.freeze({
 dim:Object.freeze({min:0,title:["结局一 · 铃坠的一声","Ending 1 · The pendant's one note"],text:["六地的猫都想起了回家的路。只有你的从前，还是雾蒙蒙的一片。暮铃把一直多带的那罐罐头推到你面前：「没关系，我替你记着。我们慢慢听。」","Every cat in the six lands remembers the way home. Only your own past is still a fog. Luna pushes the extra can she always carries towards you. \"It's all right. I remember for both of us. We'll listen slowly.\""]}),
 home:Object.freeze({min:4,title:["结局二 · 回家","Ending 2 · Home"],text:["六地的猫都找到了回家的路。你想起了一半的从前：铃房后的碎铜、根桥下的午睡、一千盏灯。剩下的，还在铃谱里等你。","Every cat in the six lands found the way home. You remember half of before: the scrap of bronze, the nap under the root bridge, a thousand lanterns. The rest is still waiting in the Bell Score."]}),
 true:Object.freeze({min:8,title:["真结局 · 花园里的两声","True ending · Two notes in the garden"],text:["第二天一早，花园里先响的是铃坠。叮。你摇了摇小铃，回了一声。暮铃笑了：「说好的，这回我先摇，你来答。」","Next morning, the pendant rings first in the garden. Ding. You shake your little bell and answer. Luna smiles. \"Like we promised. This time I ring, and you answer.\""]})
});
export const ECHO_TOTAL=8;
export function endingFor(heard){const n=heard|0;return n>=ENDINGS.true.min?"true":n>=ENDINGS.home.min?"home":"dim";}
// What the player still has to hear, shown on every chapter card, the ending card and the title.
// ready: the next Echo can be heard now (its scene is done), so the line says where instead of when.
export function echoLine(heard,next,isZh,ready=false){const n=Math.max(0,Math.min(ECHO_TOTAL,heard|0)),left=ECHO_TOTAL-n;
 const base=isZh?"旧日回声 "+n+"/"+ECHO_TOTAL:"Echoes of Before "+n+"/"+ECHO_TOTAL;
 if(!left)return base+(isZh?" · 真结局已解锁":" · true ending unlocked");
 const tail=isZh?" · 听齐 8 段，结局会不一样":" · hear all 8 and the ending changes";
 const where=ready?(isZh?"现在就能在铃谱里听":"ready in the Bell Score"):null;
 return base+(next?(isZh?" · 下一段：「"+next.title[0]+"」（"+(where||next.hint[0])+"）":" · next: \""+next.title[1]+"\" ("+(where||next.hint[1])+")"):"")+tail;}
// The next Echo to aim for: the first one not heard yet, in story order.
export function nextEcho(vignettes,memories){return (vignettes||[]).find(v=>!(memories||[]).includes(v.id))||null;}
