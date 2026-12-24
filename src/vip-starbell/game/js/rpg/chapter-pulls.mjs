// starbell-14 story (PA 01:36Z, STORY-OUTLINE rev 2 section 4): every chapter ends on screen with its answer, its reveal
// and the next question, plus the six-bell strip (what is still to come) and the Echoes count (the ending you will get).
// The three endings are decided by play: how many of the 8 Echoes of Before you heard (the first one needs the Mockingtongue).
// Text only, existing art only; the lines quote the chapter's own scenes in campaign.mjs where they can.
export const LANDS=Object.freeze([["风铃镇","Windchime"],["眠根林","Rootsleep"],["千灯城","Lantern City"],["云脊群岛","Skyspine"],["月镜书库","Moonmirror"],["星坠原","Starfall"]]);
const P=(who,zh,en)=>Object.freeze({who,line:[zh,en]});
// First time a name appears on a card it carries its role (director 02:09Z: six names land at once).
const WHO={yahe:["芽禾 · 眠根林的小园丁","Fern · Rootsleep's little gardener"],muling:["暮铃","Luna"],jinpo:["烬婆 · 千灯城灯火节的主持","Ember · host of the lantern festival"],jinpo2:["烬婆","Ember"],baikan:["白笺 · 月镜书库的管书猫","Ivy · Moonmirror's librarian"],baikan2:["白笺","Ivy"],player:["你","You"],note:["第二天，她只留下一张笔记","Next day, she left only a note"],lunaNight:["暮铃","Luna"]};
// The scene that ends each chapter, in story order; lit = bells awake after it.
export const CHAPTERS=Object.freeze([
 Object.freeze({id:"forest",end:"forest:R-04",lit:2,title:["第二章 眠根林 · 第二座古铃醒了","Chapter 2 · Rootsleep · the second bell wakes"],
  answer:P(WHO.yahe,"摇一下，回一声。以前，你的小铃和暮铃的铃坠，就是这样说话的。","One ring, one answer. That is how your little bell and Luna's pendant used to talk."),
  reveal:P(WHO.muling,"……我的铃坠？它就爱跟着响。别问了，走吧。","…My pendant? It just likes to ring along. Don't ask. Let's go."),/* director live 04:29Z #8: R-04 already speaks the seven-years line */
  question:["说到七年前，暮铃就停住了。她的铃坠，为什么总跟你的小铃一起响？","Luna stops whenever seven years ago comes up. Why does her pendant always ring with your little bell?"]}),
 Object.freeze({id:"forge",end:"forge:E-04",lit:3,title:["第三章 千灯城 · 第三座古铃醒了","Chapter 3 · Lantern City · the third bell wakes"],
  answer:P(WHO.jinpo,"当年有只猫提着一盏灯，灯一晃就叮当响，把影子全叫了回来。我记得那声音，记不得那张脸。","Years ago a cat carried a lantern that chimed when it swung, and it called every shadow home. I remember the sound, not the face."),
  reveal:P(WHO.jinpo2,"那只提灯的猫离城前，在月镜书库借过书。借阅簿上该有名字。","Before that lantern cat left, it borrowed a book from the Moonmirror Library. The ledger should have a name."),
  question:["灯一晃就叮当响——跟你爪子里的小铃，是同一个声音。那只提灯的猫，会是你吗？","A lantern that chimed when it swung: the same sound as the little bell in your paw. Could that lantern cat have been you?"]}),
 Object.freeze({id:"sky",end:"sky:S-05",lit:4,title:["第四章 云脊群岛 · 第四座古铃醒了","Chapter 4 · Skyspine · the fourth bell wakes"],
  answer:P(WHO.baikan,"七年前的冬天，两只猫借过同一本封印旧谱。前些天，又有只披斗篷的猫把它借走了。","Seven years ago, in winter, two cats borrowed the same old seal score. A few days ago, a cat in a cloak borrowed it again."),
  reveal:P(WHO.player,"所以这次的黑雾，不是自己冒出来的？","So this mist didn't just rise on its own?"),
  question:["斗篷底下是谁？答案在月镜书库的借阅簿里。","Who is under the cloak? The answer is in the Moonmirror Library's ledger."]}),
 Object.freeze({id:"library",end:"library:M-05",lit:5,title:["第五章 月镜书库 · 第五座古铃醒了","Chapter 5 · Moonmirror · the fifth bell wakes"],
  answer:P(WHO.muling,"提着那盏灯的是你，陪你借旧谱的是我。那晚，你拿自己的记忆当锁，把噬忆兽关进了星铃。","The cat with the lantern was you. The one who borrowed the score with you was me. That night you used your own memories as the lock and shut the Memory Devourer inside the Star Bell."),
  reveal:P(WHO.baikan2,"……暮铃？原来是你。斗篷换了，铃坠没换。","…Luna? So it was you. A new cloak, the same pendant."),
  question:["她明明知道封印旧谱有多危险。黑雾重起那天，正是你醒来那天——暮铃到底想做什么？","She knew how dangerous that seal score was. The mist came back the very day you woke. What is Luna trying to do?"]}),
 Object.freeze({id:"starfall",end:"starfall:F-05",lit:6,title:["第六章 星坠原 · 六座古铃都醒了","Chapter 6 · Starfall · all six bells are awake"],
  answer:P(WHO.lunaNight,"这铃坠七年没响过。……直到你回来那天。","This pendant didn't ring for seven years… until the day you came back."),
  reveal:P(WHO.note,"用六地所有猫的记忆，换回封印里你的那一份。别来找我。这次换我替你选。","Trade the memories of every cat in the six lands for yours, locked in the seal. Don't come after me. This time I choose for you."),
  question:["暮铃已经去了中央星铃——她要拿所有猫的记忆，换回你的。赶在星铃响起之前，追上她。","Luna has gone to the central Star Bell to trade every cat's memories for yours. Catch her before the bell rings."]}),
 Object.freeze({id:"finale",end:"finale:B-04",lit:7,title:["终章 星铃 · 两半铃舌一起响了","Finale · the Star Bell · both halves ring together"],
  answer:P(WHO.muling,"封印是我松开的。我只想把你拉出来。……我们回家。","I loosened the seal. I only wanted to pull you out… Let's go home."),
  reveal:P(WHO.player,"一人一半，走散了也找得到。以后谁都不替谁选。","One half each, so we can always find each other. From now on, nobody chooses for anybody."),
  after:Object.freeze([["两半铃舌一起响的那一刻，噬忆兽像雾一样散开，再也没聚起来。","The moment both halves of the tongue rang, the Memory Devourer scattered like mist and never gathered again."],["被它吃掉的记忆，全都回到了六地的猫身上，也回到了你身上。","Every memory it had eaten went back to the cats of the six lands, and back to you."],["暮铃收回了铃坠。交换停在了最后一刻，谁的记忆都没少。","Luna took her pendant back. The trade stopped at the last moment, and nobody lost a single memory."],["暮铃：「对不起。这七年，我一个人守着这个秘密。」","Luna: \"I'm sorry. For seven years I kept this secret alone.\""],["你：「以后，两个人守。」","You: \"From now on, we keep it together.\""]]),
  question:["回到花园，暮铃停在门外，不敢进来：「以后……我还能来这里吗？」","Back at the garden, Luna stops outside the gate, afraid to come in. \"Can I… still come here?\""]})
]);
// Chapter 1 (director live 04:29Z #1): Windchime ends at H-05 on its own card. Alder's twist and Luna's "the wind" are spoken in H-04,
// so the card plays Skye's question, then her answer to the player's pick, then the strip and the hook.
const SKYE_ECHO=Object.freeze({draw:P(["栖蓝","Skye"],"你陪我画的那一遍，我记住了：左转三次，看见风铃就到。","The time you drew it with me, I remembered: three lefts, then the chimes."),
 go:P(["栖蓝","Skye"],"你信我，我就一步都没绕——下回也一样！","You trusted me, and I didn't take one wrong turn. Next time too!")});
export const CH1=Object.freeze({id:"harbor",end:"harbor:H-05",lit:1,title:["第一章 风铃镇 · 第一座古铃醒了","Chapter 1 · Windchime · the first bell wakes"],
 answer:P(["栖蓝","Skye"],"暮铃姐姐，你的铃坠刚才也响了？","Luna, did your pendant just ring too?"),
 question:["镇上的事忙完，就去眠根林找下一座古铃。暮铃的铃坠，为什么会回答你的铃？","Once the town's errands are done, the next bell waits in Rootsleep. Why does Luna's pendant answer your bell?"]});/* first-play fix NEW-1: the card no longer reads as "leave now" while the quest bar still asks for Gran's tassel fights */
export const ch1Card=pick=>Object.freeze({...CH1,reveal:SKYE_ECHO[pick]||null});
export const chapterFor=end=>CHAPTERS.find(c=>c.end===end)||null;
export const chapterById=id=>id==="harbor"?CH1:CHAPTERS.find(c=>c.id===id)||null;
export const ENDING_SCENE="epilogue:E-03";
// The 3 endings, decided by how many of the 8 Echoes of Before the player heard.
export const ENDINGS=Object.freeze({
 dim:Object.freeze({min:0,recap:["暮铃在花园里等你，把旧事慢慢听完。","Luna waits in the garden to hear the old days with you, slowly."],title:["结局一 · 门外的一声","Ending 1 · One note at the gate"],text:["六地的猫都回了家。暮铃攥着你给的钥匙，在门口站了好久，才轻轻走进来。你们之间那七年，还有好多回声没听过。她把多带的一罐罐头推给你：「没关系。我们慢慢听。」","Every cat in the six lands is home. Luna holds the key you gave her and stands at the gate a long while before she steps in. So many Echoes of your seven years are still unheard. She pushes her spare can towards you. \"It's all right. We'll listen slowly.\""]}),
 home:Object.freeze({min:4,recap:["暮铃说：「还没听的旧事，明天接着听。」","Luna says: \"The old days we haven't heard yet: tomorrow.\""],title:["结局二 · 回家","Ending 2 · Home"],text:["六地的猫都回了家。暮铃用你给的钥匙进了花园，和你在铃架下坐了一下午，说起你们听过的那些从前。还没听的几段，她说：「明天接着听。」","Every cat in the six lands is home. Luna lets herself into the garden with the key you gave her and sits with you under the bell frame all afternoon, talking over the Echoes you have heard. The ones still unheard? \"Tomorrow,\" she says."]}),
 true:Object.freeze({min:8,recap:["花园里，你摇小铃，暮铃的铃坠回一声。","In the garden you ring your little bell, and Luna's pendant answers."],title:["真结局 · 花园里的两声","True ending · Two notes in the garden"],text:["八段从前，你们一段不落地听完了。第二天一早，暮铃用你给的钥匙推开花园的门，你摇了一下小铃——叮。她的铃坠，回了一声。她笑了：「说好的，这次你来摇，我来答。」","You two have heard all eight Echoes, every one. Next morning Luna opens the garden gate with the key you gave her. You shake your little bell. Ding. Her pendant answers. She smiles. \"Like we promised. This time you ring, and I answer.\""]})
});
export const ECHO_TOTAL=8;
export function endingFor(heard){const n=heard|0;return n>=ENDINGS.true.min?"true":n>=ENDINGS.home.min?"home":"dim";}
// What the player still has to hear, shown on every chapter card, the ending card and the title.
// ready: the next Echo can be heard now (its scene is done), so the line says where instead of when.
export function echoLine(heard,next,isZh,ready=false,ended=false){const n=Math.max(0,Math.min(ECHO_TOTAL,heard|0)),left=ECHO_TOTAL-n;
 const base=isZh?"你们一起听回了 "+n+"/"+ECHO_TOTAL+" 段旧事":"You two have heard "+n+"/"+ECHO_TOTAL+" old days again";
 const daily=ended?(isZh?" · 回花园，暮铃每天会说起一件你们一起经历的事":" · back in the garden, Luna brings up one day you shared, each day"):"";
 if(!left)return base+(isZh?" · 真结局已解锁":" · true ending unlocked")+daily;
 const tail=isZh?" · 听齐了，结局会不一样":" · hear them all and the ending changes";
 const where=ready?(isZh?"现在就能在铃谱里听":"ready in the Bell Score"):null;
 return base+(next?(isZh?" · 下一段：「"+next.title[0]+"」（"+(where||next.hint[0])+"）":" · next: \""+next.title[1]+"\" ("+(where||next.hint[1])+")"):"")+tail+daily;}
// The next Echo to aim for (director 06:00Z, F1): a story Echo whose scene is done comes first (it can be heard now),
// then the next story Echo in order. A gift Echo (won in an optional fight) is named only when nothing else is left,
// so a skipped Tide Cave fight never hides the Echoes the player can already hear.
export function nextEcho(vignettes,memories,reached){const mem=memories||[],left=(vignettes||[]).filter(v=>!mem.includes(v.id));if(!left.length)return null;
 const story=left.filter(v=>!v.gift);return (typeof reached==="function"&&story.find(v=>reached(v)))||story[0]||left[0];}
// The chapter-1 choice (Skye: redraw the map together, or trust her alone) is answered at the ending.
export const SKYE_END=Object.freeze({draw:["栖蓝：那张一起画的地图，我还贴在床头。左转三次，看见风铃就到家。","Skye: The map we drew together is still by my bed. Three left turns, then the wind chime, and you're home."],
 go:["栖蓝：我自己画的那条路，阿婆一次都没走错。那天你信我，我一直记着。","Skye: The way I drew alone, Gran never once got lost. You trusted me that day. I haven't forgotten."]});
// Each land's secret (regional-discoveries.mjs) opens when its chapter ends; the card says what is still hidden there.
export function secretLine(name,souvenir,found,isZh,later=false){if(!souvenir)return "";const t=isZh?souvenir[0]:souvenir[1],n=isZh?name[0]:name[1];
 return found?(isZh?n+"的秘密：已找到「"+t+"」":n+"'s secret: \""+t+"\" found"):later?(isZh?n+"还藏着一样东西：「"+t+"」——等星铃修好，再回来找":n+" still hides something: \""+t+"\". Come back once the Star Bell is whole"):(isZh?n+"还藏着一样东西：「"+t+"」——回地图上找闪光的地方":n+" still hides something: \""+t+"\". Look for the glints on the map");}
// Card face lines (scorer B 03:01Z, bar B: at most 2 instruction lines, each 10-12 Han); the full Echoes line folds under 详情.
export function echoShort(heard,next,isZh,ready=false){const n=Math.max(0,Math.min(ECHO_TOTAL,heard|0));
 if(n>=ECHO_TOTAL)return isZh?"旧事 8/8 · 真结局已解锁":"Old days 8/8 · true ending open";
 return isZh?"旧事 "+n+"/8 · "+(ready?"下一段在铃谱里":"听齐了，结局会变"):"Old days "+n+"/8 · "+(ready?"next one is in the Bell Score":"hear them all, the ending changes");}
export function secretShort(name,found,isZh,later=false){const n=isZh?name[0]:name[1];
 return found?(isZh?n+"的秘密已找到":n+": secret found"):later?(isZh?n+"：修好星铃再找":n+": secret opens after the Star Bell"):(isZh?n+"还有一处闪光":n+": a glint still waits");}
// director 06:00Z N1: a card page never replays a line the player just heard. A page is dropped when at least
// REPLAY_MIN of its three-character runs appear in one scene of the chapter's own land (zh text, punctuation ignored);
// when both pages go, the card opens on its face. Measured on the shipped lines: replays score 0.56-1.00, kept pages 0.45 or less.
export const REPLAY_MIN=0.5;
const runs3=t=>{const s=String(t||"").replace(/[^\u4e00-\u9fffA-Za-z0-9]/g,""),o=[];for(let i=0;i<s.length-2;i++)o.push(s.slice(i,i+3));return o;};
export function replayShare(line,sceneText){const a=runs3(line),b=new Set(runs3(sceneText));return a.length?a.filter(x=>b.has(x)).length/a.length:0;}
export function freshPages(card,scenes){if(!card)return card;const land=String(card.end||"").split(":")[0];
 const texts=(scenes||[]).filter(s=>String(s?.id||"").split(":")[0]===land).map(s=>(s.lines||[]).map(l=>l?.text?.zh||"").join(""));
 const heard=p=>!!p&&texts.some(t=>replayShare(p.line[0],t)>=REPLAY_MIN);
 return Object.freeze({...card,answer:heard(card.answer)?null:card.answer,reveal:heard(card.reveal)?null:card.reveal});}
// director 06:00Z N3: a guardian won before its land's bell is done speaks about this land; the next-bell hook is for the chapter end.
export const LOCAL_CLIFF=Object.freeze(["这里的古铃还差一点就醒了。","This land's bell is almost awake."]);
export const hanCount=t=>(String(t).match(/[\u4e00-\u9fff]/g)||[]).length;
