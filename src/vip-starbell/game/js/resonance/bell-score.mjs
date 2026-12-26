// VIP 铃谱 Bell Score: spend 铃音 on Echoes of Before vignettes and extra bell-talent points.
import {chimeState} from "./vip-chimes.mjs?v=vip-story-45";
import {slotImage} from "./vip-art-slots.mjs?v=vip-letters-1";
import {renderTrials} from "./guardian-trials.mjs?v=vip-letters-1";
const done=(S,id)=>(S?.resonance?.completed||[]).includes(id);
// Names, the Bellkeeper role and anything tying the two cats to the player appear only after library:M-03.
export const revealed=S=>done(S,"library:M-03");
// starbell-9b line 3 (director 16:13Z; default sent 19:15Z): the first Chimes-bought point is the hero's third talent point at the end
// of region 1 and costs 10, a real trade against the 3-Chime memories; the second extra rises to 14.
export const ECHO_COST=3,EXTRA_COSTS=[7,14];
const L=(zh,en,anon)=>anon?{zh,en,anon:{zh:anon[0],en:anon[1]}}:{zh,en};
export const VIGNETTES=[
 {id:"first-bell",scene:"harbor:H-05",gift:true,title:["第一只铃","The first bell"],hint:["打败潮音洞里的仿铃精","Defeat the Mockingtongue in the Tide Cave"],lines:[
  L("那年春天，暮铃在旧铃房后面捡到一块碎铜。","That spring, Luna found a scrap of bronze behind the old bell house.",["那年春天，一只猫在旧铃房后面捡到一块碎铜。","That spring, a cat found a scrap of bronze behind the old bell house."]),
  L("她磨了三个晚上，磨出一只爪子大小的小铃，送给小曦。","She filed it for three nights into a bell no bigger than a paw, and gave it to Sunny.",["那只猫磨了三个晚上，磨出一只爪子大小的铜铃，送给了同伴。","That cat filed it for three nights into a bell no bigger than a paw, and gave it to a friend."]),
  L("小曦摇了一下。屋顶上，暮铃轻轻回了一声。","Sunny gave it a shake. From the roof, Luna rang back, softly.",["铜铃摇了一下。屋顶上，有谁轻轻回了一声。","The bell gave a shake. From the roof, someone rang back, softly."]),
  L("「以后你摇，我就答。」","\"You ring, and I'll answer.\"")]},
 {id:"tide-promise",scene:"harbor:H-05",title:["潮音洞的约定","The Tide Cave promise"],hint:["动身去眠根林时","When you set out for Rootsleep"],lines:[
  L("潮音洞里住着仿铃精，什么声音都学，学铃也学得像，只是总比真的早一点。","A Mockingtongue lived in the Tide Cave. It copied every sound, even bells, though always a beat too early."),
  L("小曦非要进去听。暮铃在洞口急得直甩尾巴。","Sunny insisted on going in to listen. Luna paced the mouth of the cave, tail lashing.",["一只猫非要进去听。另一只在洞口急得直甩尾巴。","One cat insisted on going in to listen. The other paced the mouth of the cave, tail lashing."]),
  L("「它学的是假的。真的那一声，你听得出来吗？」","\"What it makes is fake. Can you tell the real one?\""),
  L("「听得出来。真的那一声，总是你。」","\"I can. The real one is always you.\""),
  L("两只猫说好：以后谁也不许自己进洞。","The two cats made a promise: neither would go into the cave alone again.")]},
 {id:"root-nap",scene:"forest:R-01",title:["根桥下的午睡","A nap under the root bridge"],hint:["走进眠根林后","After entering Rootsleep Forest"],lines:[
  L("眠根林的根桥一天转三回。两只猫偏要睡在桥底下。","The root bridges of Rootsleep turn three times a day. Two cats insisted on napping right under one."),
  L("桥转过来，把太阳挡住；转过去，又把太阳还回来。","The bridge swung over and hid the sun, then swung back and returned it."),
  L("「小曦，醒醒，桥要转了。」「……再睡一圈。」","\"Sunny, wake up. The bridge is turning.\" \"…One more turn.\"",["「醒醒，桥要转了。」「……再睡一圈。」","\"Wake up. The bridge is turning.\" \"…One more turn.\""]),
  L("那天以后，暮铃学会了提前听出根桥要转，好让小曦多睡一会儿。","After that, Luna learned to hear the bridge before it turned, so Sunny could sleep a little longer.",["那天以后，其中一只猫学会了提前听出根桥要转，好让同伴多睡一会儿。","After that, one of them learned to hear the bridge before it turned, so the other could sleep a little longer."])]},
 {id:"lantern-night",scene:"forge:E-01",title:["千灯夜","Night of a Thousand Lanterns"],hint:["走进千灯城后","After entering Lantern City"],lines:[
  L("千灯城的灯火节，全城的灯要一起点亮。","At Lantern City's festival, every lantern is lit at once."),
  L("两只猫只买得起一盏灯。暮铃把小铃系在灯柄上。","The two cats could only afford one lantern. Luna tied the little bell to its handle.",["两只猫只买得起一盏灯。一只把铜铃系在灯柄上。","The two cats could only afford one lantern. One tied a bronze bell to its handle."]),
  L("「这样灯一晃，我就知道你走到哪儿了。」","\"Now whenever it swings, I'll know where you are.\""),
  L("小曦提着叮当响的灯走在前面，暮铃跟在后面数灯。","Sunny went ahead with the chiming lantern. Luna followed, counting lights.",["一只提着叮当响的灯走在前面，另一只跟在后面数灯。","One went ahead with the chiming lantern. The other followed, counting lights."]),
  L("「数到一千盏了吗？」「……还差你手里那盏。」","\"Did you reach a thousand?\" \"…Just the one in your paw left.\"")]},
 {id:"two-cans",scene:"library:M-03",title:["月牙岩上的两罐","Two cans on the crescent rock"],hint:["在月镜书库看过那幅旧画后","After seeing the old painting in the Moonmirror Library"],lines:[
  L("月牙岩上风稳，罐头一打开，香味就慢慢飘进了云里。","The wind was steady on the crescent rock. The smell of an opened can drifted slowly into the clouds."),
  L("小曦把两罐都护在怀里：「一罐现在吃，一罐留着。」","Sunny hugged both cans close. \"One now, one for later.\""),
  L("「留给什么时候？」「留给忙完的那天。」","\"Later when?\" \"The day we're done.\""),
  L("忙完的那天还没到，小曦就先走了。暮铃从此一直多带一罐。","Sunny left before that day came. Ever since, Luna has carried an extra can.")]},
 {id:"ledger-names",scene:"library:M-04",title:["借阅簿上的两个名字","Two names in the ledger"],hint:["查过借阅记录后","After reading the borrowing records"],lines:[
  L("七个冬天前，两只猫来月镜书库借一本封印旧谱。","Seven winters ago, two cats came to the Moonmirror Library for an old seal score."),
  L("借阅簿要签名。小曦没写字，画了一只铃。","The ledger wanted a signature. Sunny wrote no name and drew a bell."),
  L("暮铃在旁边也画了一只，比小曦那只小一点。","Luna drew one beside it, a little smaller."),
  L("白笺只记下日期，什么也没问。","Ivy wrote down the date and asked nothing."),
  L("「两只铃，就是我们两个的名字。」","\"Two bells. That's both our names.\"")]},
 {id:"star-night",scene:"starfall:F-05",title:["坠星那晚","The night the star fell"],hint:["走完星坠原的旅程后","At the end of the road through Starfall"],lines:[
  L("七年前那晚，一颗落星砸在星铃上，铃舌碎成两半。","That night seven years ago, a falling star struck the Star Bell and broke its tongue in two."),
  L("裂缝里钻出一只噬忆兽。六座古铃一下子全哑了。","The Memory Devourer crawled out of the crack. All six bells went quiet at once."),
  L("后来，小曦走进星铃前回头说：「给我留一罐最爱吃的。我会回来。」","Later, before stepping into the Star Bell, Sunny looked back. \"Save me a can of my favourite. I'll be back.\""),
  L("封印合上了。暮铃在星铃下一直坐到天亮。","The seal closed. Luna sat beneath the Star Bell until dawn."),
  L("那以后，她的铃坠七年没响过。","After that, her pendant didn't ring for seven years.")]},
 {id:"bell-tongue",scene:"finale:B-04",title:["铃舌","The bell tongue"],hint:["星铃回应之后","After the Star Bell replies"],lines:[
  L("两半铃舌，一半在小铃里，一半在铃坠里。","Two halves of one tongue: one in the little bell, one in the pendant."),
  L("走散的七年里，它们谁也没响。","Through seven years apart, neither rang."),
  L("直到那天在花园里，小铃摇了一下——铃坠回了一声。","Until that day in the garden, when the little bell shook, and the pendant answered."),
  L("「一人一半，走散了也找得到。」","\"One each, so we can always find each other.\""),
  L("现在暮铃还是多带一罐。不过，那一罐有猫吃了。","Luna still packs an extra can. Only now, someone eats it.")]}
];
export const reached=(v,S)=>done(S,v.scene);
// The lines a player sees now: the anonymous form until M-03.
export function echoLines(v,S){const named=revealed(S);return v.lines.map(l=>named||!l.anon?{zh:l.zh,en:l.en}:l.anon);}
function commit(S,apply,undo){const st=globalThis.State;apply();const r=st?.save?.();if(r&&r.ok===false){undo();return false;}return true;}
export function buyEcho(id,S=globalThis.State?.S){
 const c=chimeState(S),v=VIGNETTES.find(x=>x.id===id);
 if(!c||!v||v.gift||c.memories.includes(id)||!reached(v,S)||c.bal<ECHO_COST)return false;
 return commit(S,()=>{c.bal-=ECHO_COST;c.memories.push(id);},()=>{c.bal+=ECHO_COST;c.memories=c.memories.filter(x=>x!==id);});
}
export const extraCost=(S=globalThis.State?.S)=>{const c=chimeState(S);return c?EXTRA_COSTS[c.extra]??null:null;};
export function buyExtra(S=globalThis.State?.S){
 const c=chimeState(S),cost=extraCost(S);
 if(!c||cost==null||c.bal<cost)return false;
 return commit(S,()=>{c.bal-=cost;c.extra++;},()=>{c.bal+=cost;c.extra--;});
}
// Chimes earned since the player last looked at 铃谱.
export const unseen=(S=globalThis.State?.S)=>{const c=chimeState(S);return c?Math.max(0,c.total-(c.seen|0)):0;};
export function markSeen(S=globalThis.State?.S){const c=chimeState(S);if(c&&(c.seen|0)!==c.total){c.seen=c.total;globalThis.State?.save?.();}}
// Renders the tab into `host` with the book's helpers; `refresh` redraws it after a purchase.
export function renderBellScore(host,{node,button,stat,tr,refresh}){
 const S=globalThis.State?.S,c=chimeState(S),talents=globalThis.StarbellBellTalents;if(!c)return;
 host.append(node("h2","",tr("铃谱","Bell Score")),node("p","rb-rule",tr("和守护古铃的家伙交手时，每多亮一只小星铃，就得到 1 铃音；解谜拿到更好的评价也算。同一处只算进步的部分；守卫试炼每天另算。","Each extra star bell you earn against a guardian gives 1 chime, and so does a better puzzle rating. Only improvements count; Guardian Trials pay again each day.")));
 const wallet=node("div","rb-inventory");wallet.append(stat(tr("铃音","Chimes"),c.bal),stat(tr("累计获得","Earned in total"),c.total));host.append(wallet);
 renderTrials(host,{node,button,stat,tr,refresh});
 host.append(node("h3","",tr("铃纹","Bell talents")));
 const tal=node("div","rb-bell-talents"),pts=talents?.points?.()||0,picks=talents?.state?.()?.picks?.length||0;
 tal.append(stat(tr("可用铃纹点","Talent points to spend"),pts),stat(tr("已选铃纹","Talents chosen"),picks));
 const acts=node("div","rb-bell-actions");
 if(pts&&talents?.offers?.().length)acts.append(button(tr("现在选铃纹","Choose a talent"),()=>talents.open()));
 const cost=extraCost(S);
 if(cost!=null){const third=(c.extra|0)===0,b=button(third?tr("第三天赋点 · "+cost+" 铃音（你有 "+c.bal+"）","Third talent point · "+cost+" Chimes (you have "+c.bal+")"):tr("多一点铃纹 · "+cost+" 铃音（你有 "+c.bal+"）","One more talent point · "+cost+" chimes (you have "+c.bal+")"),()=>{if(buyExtra(S)){globalThis.__game?.toast?.({zh:"铃纹点 +1",en:"+1 talent point"});refresh();}});b.disabled=c.bal<cost;acts.append(b);}
 else acts.append(node("p","rb-note",tr("铃谱能换的铃纹点都换到了。","You've bought every extra talent point.")));
 if(picks){let armed=false;const b=button(tr("重排铃纹","Reset talents"),()=>{if(!armed){armed=true;b.textContent=tr("再点一次，全部重选","Tap again to choose them all anew");return;}if(talents.respec()){refresh();talents.open();}});acts.append(b);}
 tal.append(acts);host.append(tal);
 host.append(node("h3","",tr("旧日回声","Echoes of Before")),node("p","rb-note",tr("每段 3 铃音（你有 "+c.bal+"）。买天赋点会推迟回忆，反过来也一样。","3 chimes each (you have "+c.bal+"). A talent point delays the memories, and the other way round.")));
 const grid=node("div","rb-echoes");
 for(const v of VIGNETTES){
  const owned=c.memories.includes(v.id),open=reached(v,S),card=node("article","rb-echo"+(owned?" is-owned":""));
  // Painted art only: an owned echo shows its slot image once jxianhua adds it (vip-art-slots.mjs).
  const art=owned&&slotImage("echo-"+v.id,"width:100%;max-width:240px;border-radius:8px");if(art)card.append(art);
  if(owned){card.append(node("h4","",tr(...v.title)));const text=node("div","rb-echo-lines");for(const l of echoLines(v,S))text.append(node("p","",tr(l.zh,l.en)));card.append(text);}
  else if(open&&!v.gift){card.append(node("h4","",tr(...v.title)));const b=button(tr("聆听 · "+ECHO_COST+" 铃音","Listen · "+ECHO_COST+" chimes"),()=>{if(buyEcho(v.id,S))refresh();});b.disabled=c.bal<ECHO_COST;card.append(b);}
  else card.append(node("h4","",tr("还没听见","Not heard yet")),node("p","rb-note",tr(...v.hint)));
  grid.append(card);
 }
 host.append(grid);
}
