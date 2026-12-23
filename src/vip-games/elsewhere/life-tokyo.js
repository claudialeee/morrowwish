/* Elsewhere VIP — Life: "Tonight, I'm Tokyo's Superstar". One concert night at Tokyo Dome, built from OUTLINE-tokyo.md v1.
 * The truth (never stated until the end): Kurosawa sold tonight as the studio album. Hikari never lip-syncs, so he had Ken
 * put a crackle effect, FX-3, on her channel; the earpiece and the house both "heard her voice go". Her throat never hurt.
 * Levels: 1 backstage (tap, jump; cannot be lost), 2 after rehearsal (a choice that is remembered; cannot be lost),
 * 3 the search (each look costs 5 minutes, two of three places; cannot be lost), 4 the face-off at the lift (show the clue
 * that breaks his line; a wrong one costs credibility; only a nod plus credibility 0 loses). */
(()=>{"use strict";
const L=(zh,en)=>[zh,en];
const N=null;// narrator
const has=(s,c)=>s.clues.includes(c);
const PEOPLE={kuro:L("黑泽","Kurosawa"),ken:L("阿健","Ken"),yuki:L("小雪","Yuki"),riko:L("莉子","Riko"),you:L("你","You")};
// Cards for the face-off. say = what you show; p = what it proves (on the card); each round has its own answers.
const CLUES={
 v1:{t:L("嗓子不疼","No sore throat"),d:L("彩排时声音是破的，可嗓子一点都不疼。","Your voice cracked at rehearsal, yet your throat doesn't hurt at all."),p:L("不是嗓子坏了","Not a damaged throat"),
  say:L("指着自己的喉咙：一点都不疼。","Point at your throat: it doesn't hurt at all.")},
 fx3:{t:L("FX-3 旋钮","The FX-3 knob"),d:L("你的声道上，一个叫 FX-3 的旋钮被拧到了底。","On your channel, a knob called FX-3 is turned all the way up."),p:L("有人动了你的声音","Someone changed your sound"),
  say:s=>s.f.shake?L("举起小雪的照片：FX-3 被拧到了底。","Hold up Yuki's photo: FX-3 is turned all the way up."):L("指向音控台：FX-3 被拧到了底。","Point at the desk: FX-3 is turned all the way up.")},
 alb:{t:L("今晚现场专辑","Tonight's live album"),d:L("「光 · 今晚现场专辑」18:00 就在商品摊开卖了。","“HIKARI, LIVE TONIGHT” went on sale at the merch stand at 18:00."),p:L("录音 18:00 就备好","Recording ready by 18:00"),
  say:L("举起 CD：今晚的现场专辑，18:00 就在卖。","Hold up the CD: tonight's live album, on sale since 18:00.")},
 set:{t:L("17:00 开场单","The 17:00 running order"),d:L("17:00 打印的开场单，第一首旁边写着「录音」。","A running order printed at 17:00, with RECORDING beside the first song."),p:L("17:00 就排了录音","Recording set at 17:00"),
  say:L("摊开开场单：17:00 就写着「录音」。","Spread out the running order: RECORDING, printed at 17:00.")},
 ear:{t:L("旧耳返","Your old earpiece"),d:L("你的旧耳返被扔进了垃圾桶，一试，好好的。","Your old earpiece was in the bin, and it works fine."),p:L("耳返没坏","The earpiece works"),
  say:L("拿出旧耳返：它好好的。","Take out your old earpiece: it works fine.")},
 tea:{t:L("莉子的茶壶","Riko's teapot"),d:L("同一壶蜂蜜茶，莉子自己也喝了。","Riko drank from the same pot of honey tea."),p:L("那壶茶没问题","The tea was fine"),
  say:L("指着茶壶：莉子自己也喝了这壶茶。","Point at the teapot: Riko drank this tea too.")},
 star:{t:L("信上的星","The star on the letter"),d:L("十年前涩谷街头的第一封信，没有署名，只画着一颗星。","Your first fan letter, from a Shibuya street ten years ago: no name, just a drawn star.")}
};
// Each round: Kurosawa's line (the underlined phrase is what a clue must break), the clues that break it, and how he
// brushes off every other clue.
const ROUND={
 1:{claim:L("你嗓子坏了，[[大家都听见了]]。","Your voice is gone, and [[everyone heard it]]."),right:["fx3"],
  rebut:{v1:L("不疼才可怕，大家都听见了。","No pain is the scary part, and everyone heard it."),alb:L("专辑是周边，跟你的嗓子没关系。","The album is merch, nothing to do with your voice."),
   set:L("开场单天天改，跟你的嗓子没关系。","Running orders change daily, nothing to do with your voice."),ear:L("耳返是好的，那破的就是你的嗓子。","The earpiece works, so it's your voice that's broken."),
   tea:L("没人说是茶的事。","Nobody said anything about tea.")}},
 2:{claim:L("是[[莉子那杯茶]]伤了你，唱到一半就会哑。","[[Riko's tea]] hurt you, and you'll crack halfway through."),right:["v1","tea"],
  rebut:{alb:L("专辑说明不了那杯茶。","The album says nothing about that tea."),set:L("开场单也说明不了那杯茶。","The running order says nothing about that tea."),
   ear:L("耳返好不好，跟那杯茶无关。","The earpiece has nothing to do with the tea.")}},
 3:{claim:L("录音只是[[临时救场]]。","The recording was only [[a last-minute rescue]]."),right:["alb","set"],
  rebut:{v1:L("不疼又怎样，你刚才连唱都不敢唱。","No pain, and still you were too scared to sing."),ear:L("耳返好好的，也说明不了录音。","A working earpiece says nothing about the recording."),
   tea:L("茶跟录音有什么关系。","The tea has nothing to do with the recording.")}}};
const HIT={
 1:[["ken",L("……是我开的 FX-3。","…I switched on FX-3.")],[N,L("阿健低下头，关掉了 FX-3。","Ken bows his head and turns FX-3 off.")],
  [N,L("你摘下耳返，清唱一句。","You take out your earpiece and sing one line.")],[N,L("声音很亮，你从来没哑。","Your voice rings bright, and it was never gone.")]],
 2:s=>[[N,L("莉子抬起头，眼圈红了。","Riko looks up, her eyes red.")],["riko",L("那壶茶，我也喝了。","I drank that tea too.")]],
 3:[[N,L("录音排在破音之前，赞助商们全看见了。","The recording was booked before your voice cracked, and the sponsors all saw it.")]]};
const cred=s=>s.f.cred??3;
const pips=s=>"●".repeat(cred(s))+"○".repeat(3-cred(s));
const cleanLine=s=>["fx",L("当场拆穿！","Called it!")];
const lostLine=s=>cred(s)>0?["fx",["可信度 −1，还剩 "+pips(s)+"，再试一条","Credibility −1, "+pips(s)+" left, try another clue"]]:["fx",L("可信度归零，没人再听你的了。","Credibility zero, and nobody is listening now.")];
function duel(n){return {place:"lift",time:n===1?"18:50":n===2?"18:54":"18:57",act:4,beats:true,
 claim:["kuro",ROUND[n].claim],
 meter:s=>[L("可信度 "+pips(s)+" · 拿错一条 −1","Credibility "+pips(s)+" · wrong clue −1")],ring:".lf-sheet",
 lines:s=>{if(s.f["retry"+n])return [["kuro",ROUND[n].claim]];
  if(n===1)return [[N,L("18:50，升降台前。","18:50, at the foot of the lift.")],[N,L("黑泽带着赞助商走了过来。","Kurosawa walks over with the sponsors.")],
   [N,s.f.shake?L("你又摇了摇头，把证据一样样摆出来。","You shake your head again and lay out your evidence."):L("这一次，你摇了摇头，把证据一样样摆出来。","This time you shake your head and lay out your evidence.")],
   [N,L("拆穿他的话，你就能真唱。","Break what he says, and you get to sing live.")],["kuro",ROUND[1].claim]];
  if(n===2)return [[N,L("黑泽对全员说过「光病了」，现在他得有个病因。","Kurosawa told everyone you were sick, so now he needs a cause.")],
   [N,L("他转身指向莉子。","He turns and points at Riko.")],["kuro",ROUND[2].claim]];
  return [[N,L("黑泽笑了笑，换了个说法。","Kurosawa smiles and changes his story.")],["kuro",ROUND[3].claim]]},
 choices:s=>Object.keys(CLUES).filter(c=>CLUES[c].say&&has(s,c)&&!s.used.includes(c)&&!(s.f["tried"+n]||[]).includes(c)).map(c=>{const C=CLUES[c];
  if(ROUND[n].right.includes(c))return {t:C.say,ev:c,card:c,do:s=>{s.used.push(c);s.f["won"+n]=true},res:s=>[...(typeof HIT[n]==="function"?HIT[n](s):HIT[n]),cleanLine(s)]};
  return {t:C.say,ev:c,card:c,do:s=>{s.f.cred=Math.max(0,cred(s)-1);s.f.miss=true;s.f.misses=(s.f.misses||0)+1;s.f["tried"+n]=[...(s.f["tried"+n]||[]),c]},
   res:s=>[["kuro",ROUND[n].rebut[c]||L("这说明不了什么。","That proves nothing.")],["fx",L("这一条他接住了。","He has an answer for that one.")],lostLine(s)]}}),
 next:s=>{if(s.f.miss){s.f.miss=false;if(cred(s)<=0)return s.f.shake?"over":"lip";s.f["retry"+n]=true;return "duel"+n}
  return n===1?(s.f.shake?"duel2":"duel3"):n===2?"duel3":"caught"}}}
// The search: every look costs five minutes; the first place allows two looks, the second one.
const LOOKS=s=>s.visited.length?1:2;
const clockAt=s=>{const m=18*60+35+(s.visited.length?10:0)+s.looked.length*5;return "18:"+String(m%60).padStart(2,"0")};
const encoreReady=s=>!!s.f.shake&&has(s,"star");
const SCENES={
 // Level 1: backstage. Nothing to lose: one tap, one jump.
 wake:{place:"stage",time:"18:20",act:1,kind:"jump",beats:true,skip:{to:"break",if:s=>s.runs>0},
  lines:[[N,L("今夜，你是东京超级巨星。","Tonight, you are Tokyo's superstar.")],
   [N,L("东京巨蛋，五万人在喊你的名字。","At Tokyo Dome, fifty thousand people are shouting your name.")],
   [N,L("你是光，十年来从不假唱。","You are Hikari, and in ten years you have never lip-synced.")],
   [N,L("19:00 开场，还有 40 分钟。","The show starts at 19:00, forty minutes from now.")],
   [N,L("化妆间里，暖场新人莉子给你泡了杯蜂蜜茶。","In the dressing room, the opening act, Riko, brings you honey tea.")],
   [N,L("你喝了一口，哼了一句，声音很亮。","You sip it and hum a line, and your voice rings bright.")],
   [N,L("舞台监督小雪递来提词卡，角上画着一颗星。","Yuki, your stage manager, hands you a cue card marked with a star.")],
   ["yuki",L("光，彩排了，快上升降台！","Hikari, it's rehearsal, up on the lift!")]],
  jump:L("跳上升降台","Jump onto the lift"),coach:L("点一下，跳上去","Tap to jump on"),ring:'[data-lf="jump"]',
  jumpedLines:[[N,L("升降台把你托上舞台，灯一下全亮了。","The lift carries you up, and every light comes on at once.")]],next:"break"},
 break:{place:"stage",time:"18:28",act:1,beats:true,clue:"v1",
  lines:[[N,L("18:28，彩排开始。","At 18:28, rehearsal begins.")],
   [N,L("你一开口，耳返里的声音沙哑、破了。","You open your mouth, and your voice cracks in your earpiece.")],
   [N,L("场馆的音箱里，也是破的。","It cracks in the house speakers too.")],
   [N,L("可你的嗓子一点都不疼。","Yet your throat doesn't hurt at all.")]],
  next:"offer"},
 // Level 2: one choice, and it is remembered. Both answers lead to the same clue.
 offer:{place:"stage",time:"18:30",act:2,beats:true,coach:L("点头，还是摇头？","Nod, or shake your head?"),
  lines:[[N,L("你不敢再开口，怕真唱坏。","You don't dare sing again, afraid you'll ruin it for real.")],
   [N,L("制作人黑泽走上台，笑着拍拍你的肩。","Your producer, Kurosawa, walks up and pats your shoulder, smiling.")],
   ["kuro",L("放录音，你对口型，点头就行。","We play the recording and you lip-sync, so just nod.")],
   [N,L("你怕一出声又是破的，只能点头或摇头。","Afraid your voice will crack again, you can only nod or shake your head.")]],
  choices:[
   {t:L("点头","Nod"),do:s=>{s.f.nod=true},
    res:[["fx",L("黑泽记住了。","Kurosawa will remember that.")],["kuro",L("好，我去陪赞助商。","Good, I'll go keep the sponsors happy.")],
     [N,L("录音排进了开场。","The recording goes into the opening.")]]},
   {t:L("摇头","Shake your head"),do:s=>{s.f.shake=true},
    res:[["fx",L("黑泽记住了。","Kurosawa will remember that.")],["kuro",L("大家听好，光病了，开场放录音。","Listen up, everyone, Hikari is sick, so we open on the recording.")],
     [N,L("他锁上音控室的门，走了。","He locks the sound booth and walks off.")]]}],
  next:"desk"},
 desk:{place:"desk",time:"18:33",act:2,beats:true,clue:"fx3",
  lines:s=>s.f.shake?[[N,L("小雪追上你，塞来她的手机。","Yuki catches up and slips you her phone.")],["yuki",L("音控台，我从门缝里拍的。","The sound desk, shot through the door.")],
   [N,L("照片角落里，音控师阿健低着头。","In the corner of the photo, Ken, the sound engineer, hangs his head.")],["yuki",L("我站你这边。","I'm on your side.")],
   [N,L("照片正中，你的声道上 FX-3 被拧到了底。","In the middle, FX-3 on your channel is turned all the way up.")]]:
   [[N,L("黑泽走了，音控台前只剩你。","Kurosawa has gone, and you're alone at the sound desk.")],[N,L("音控师阿健背对着你，假装很忙。","Ken, the sound engineer, keeps his back to you and looks busy.")],
   [N,L("你的声道上，一个 FX-3 旋钮被拧到了底。","On your channel, a knob marked FX-3 is turned all the way up.")]],
  next:"plan"},
 // Level 3: three places, time for two; each look costs five minutes.
 plan:{place:"backstage",time:s=>s.visited.length?"18:45":"18:35",act:3,kind:"hub",
  lines:s=>s.visited.length?[[N,L("还来得及再去一处。","There's time for one more place.")]]:
   [[N,L("没人告诉过你，FX-3 是什么。","Nobody ever told you what FX-3 does.")],[N,L("离开场还有 25 分钟。","Twenty-five minutes to the show.")],
    [N,L("三个地方，你只来得及去两处。","Three places, and time for only two.")]],
  spots:["merch","riko","dress"],max:2,after:"duel1"},
 merch:{place:"merch",time:clockAt,act:3,kind:"search",looks:LOOKS,clue:"alb",
  lines:[[N,L("商品摊前排着长队。","A long line snakes from the merch stand.")],
   [N,L("最上面一摞 CD 写着「光 · 今晚现场专辑」。","The top stack of CDs reads “HIKARI, LIVE TONIGHT”.")],
   [N,L("店员说，18:00 就开卖了。","The clerk says it went on sale at 18:00.")]],
  spots:[
   {t:L("CD 背面","The back of the CD"),res:[[N,L("曲目表最后一行小字：录音棚版。","The last line of small print says studio version.")]]},
   {t:L("排队的粉丝","The fans in line"),res:[[N,L("一个女孩举着牌子：「光，真唱！」","A girl holds up a sign: “HIKARI, SING LIVE!”")]]},
   {t:L("荧光棒","The glow sticks"),res:[[N,L("五万根荧光棒，每根都印着你的名字。","Fifty thousand glow sticks, each printed with your name.")]]}]},
 riko:{place:"riko",time:clockAt,act:3,kind:"search",looks:LOOKS,clue:"set",
  lines:[[N,L("莉子坐在镜子前，手在发抖。","Riko sits at her mirror, her hands shaking.")],
   [N,L("化妆台上压着一张开场单，17:00 打印。","On her table lies a running order, printed at 17:00.")],
   [N,L("第一首歌旁边，写着「录音」。","Beside the first song, it says RECORDING.")]],
  spots:[
   {t:L("问莉子","Ask Riko"),res:[["riko",L("黑泽让我随时准备替你上台。","Kurosawa told me to be ready to replace you.")],["riko",L("可我不想这样站上巨蛋。","But I don't want to reach the Dome like this.")]]},
   {t:L("莉子的茶壶","Riko's teapot"),clue:"tea",res:[[N,L("还是那壶蜂蜜茶，她自己也倒了一杯。","It's the same pot of honey tea, and she poured herself a cup.")]]},
   {t:L("镜子","The mirror"),res:[[N,L("镜子边上，贴满了你的海报。","Your posters line the edge of her mirror.")]]}]},
 dress:{place:"dress",time:clockAt,act:3,kind:"search",looks:LOOKS,
  lines:[[N,L("你回到自己的化妆间。","You go back to your own dressing room.")],[N,L("门口的垃圾桶满了。","The bin by the door is full.")]],
  spots:[
   {t:L("垃圾桶","The bin"),clue:"ear",res:[[N,L("你的旧耳返被扔在里面。","Your old earpiece has been thrown in it.")],[N,L("你戴上一试，好好的。","You try it on, and it works fine.")]]},
   {t:L("梳妆台上的旧信","The old letter on the dresser"),clue:"star",res:[[N,L("这是十年前涩谷街头，你收到的第一封信。","It's your first fan letter, from a Shibuya street ten years ago.")],[N,L("落款没有名字，只画着一颗星。","It has no name, only a drawn star.")]]},
   {t:L("镜子","The mirror"),res:[[N,L("镜子里，你的妆已经画好了。","In the mirror, your makeup is done.")]]}]},
 // Level 4: the face-off. Two rounds after a nod, three after a shake.
 duel1:duel(1),duel2:duel(2),duel3:duel(3),
 caught:{place:"lift",time:s=>s.f.misses?"19:05":"19:00",act:4,beats:true,
  lines:s=>[[N,L("赞助商们看着黑泽，没人说话。","The sponsors look at Kurosawa, and nobody speaks.")],["ken",L("我把你的声道调回来了。","I've put your channel back.")],
   ...(s.f.misses?[[N,L("这一耽搁，开场晚了五分钟。","The delay pushes the show back five minutes.")]]:[]),["yuki",L("光，升降台。","Hikari, the lift.")]],
  next:"show"},
 show:{place:"stage",time:s=>s.f.misses?"19:05":"19:00",act:4,beats:true,
  lines:s=>[[N,L("升降台把你托进五万人的光里。","The lift carries you up into the light of fifty thousand.")],[N,L("你摘下耳返，用自己的声音唱。","You take out your earpiece and sing in your own voice.")],
   s.f.misses?[N,L("第一句一出口，全场都安静了。","At your first line, the whole Dome goes quiet.")]:[N,L("副歌一到，五万人跟你一起唱。","At the chorus, fifty thousand voices sing with you.")]],
  next:s=>encoreReady(s)?"encore":"end"},
 lip:{place:"stage",time:"19:00",act:4,beats:true,
  lines:[[N,L("19:00，录音响起。","At 19:00, the recording starts.")],[N,L("你对着口型，唱完了全场。","You lip-sync the whole show.")],[N,L("散场时，现场专辑卖光了。","By the end, the live album has sold out.")]],
  next:"end"},
 over:{place:"stage",time:"19:00",act:4,beats:true,
  lines:s=>[[N,L("19:00，录音照样响起。","At 19:00, the recording starts anyway.")],
   s.f.won1?[N,L("第二段，小雪拔掉了录音线。","In the second verse, Yuki pulls the recording's cable.")]:[N,L("第二段，小雪拔掉录音线，又把 FX-3 拧回了零。","In the second verse, Yuki pulls the cable and turns FX-3 back to zero.")],
   ...(s.f.won1?[]:[[N,L("你一开口，声音很亮。","You open your mouth, and your voice rings bright.")]]),
   [N,L("你用真声，盖过了它。","You sing over it in your own voice.")]],
  next:s=>encoreReady(s)?"encore":"end"},
 encore:{place:"stage",time:"21:00",act:4,beats:true,
  lines:[[N,L("安可前，小雪在侧台递来提词卡。","Before the encore, Yuki hands you a cue card from the wings.")],
   [N,L("角上那颗星，和十年前那封信上的一模一样。","The star in its corner matches the one on that old letter.")]],
  choices:[
   {t:L("问小雪：这颗星是你画的？","Ask Yuki: did you draw this star?"),do:s=>{s.secret=true},
    res:[["yuki",L("涩谷那晚，我是第一个停下来听你唱的人。","That night in Shibuya, I was the first to stop and listen.")],["yuki",L("那封信，是我写的。","I wrote that letter.")],
     [N,L("安可曲，你唱给她听。","You sing the encore for her.")]]},
   {t:L("先去唱安可","Go sing the encore first"),res:[[N,L("你笑着走回了台上。","You smile and walk back on stage.")]]}],
  next:"end"},
 end:{place:"stage",time:"21:30",act:4,kind:"end"}
};
const ENDINGS=[
 {id:"five",stars:5,t:L("五万人的副歌","Fifty Thousand in the Chorus"),hint:L("每一轮都拿对线索。","Show the right clue in every round.")},
 {id:"late",stars:4,t:L("晚五分钟的真唱","Live, Five Minutes Late"),hint:L("拆穿黑泽，哪怕拿错过一次。","Expose Kurosawa, even after a slip.")},
 {id:"over",stars:3,t:L("盖过录音","Over the Recording"),hint:L("摇头，却输掉了对质。","Shake your head, then lose the face-off.")},
 {id:"lip",stars:1,t:L("完美的对口型","The Perfect Lip-Sync"),hint:L("点头，又输掉了对质。","Nod, then lose the face-off.")}];
const SECRET={id:"letter",t:L("第一封信","The First Letter"),hint:L("摇头，再去化妆间找找那封旧信。","Shake your head, and find the old letter in your dressing room.")};
function ending(s){return s.exposed?(s.f.misses?"late":"five"):s.f.shake?"over":"lip"}
function epilogue(s,id){const out=[];
 if(id==="five")out.push(L("19:00 整，五万人的副歌传遍了巨蛋。","At 19:00 sharp, fifty thousand voices fill the Dome."),L("当晚，黑泽被撤下了制作人。","That night, Kurosawa is removed as producer."),L("阿健说，以后你的声道只开你的声音。","Ken says your channel will carry only your voice from now on."));
 if(id==="late")out.push(L("晚了五分钟，可每一句都是你自己的声音。","Five minutes late, but every line was your own voice."),L("当晚，黑泽被撤下了制作人。","That night, Kurosawa is removed as producer."));
 if(id==="over")out.push(L("录音和真声撞在一起，全场先愣住，然后尖叫。","The recording and your real voice collide, and the Dome freezes, then screams."),L("第二天的热搜第一：「光盖过了录音」。","Next day's top trend: “Hikari sang over the recording”."));
 if(id==="lip")out.push(L("完美的对口型，没人听出来。","A perfect lip-sync, and nobody could tell."),L("只有你知道，今晚没有一句是你唱的。","Only you know that not one line tonight was yours."));
 if(s.used.includes("tea"))out.push(L("莉子说：谢谢你替我说话。","Riko says: thank you for speaking up for me."));
 if(s.secret)out.push(L("那首安可，你只唱给小雪一个人听。","You sang that encore for Yuki alone."));
 return out}
function tease(s){
 if(!s.f.shake)return L("下一次，试试摇头，小雪一直站在你这边。","Next time, try shaking your head; Yuki has been on your side all along.");
 if(!has(s,"star"))return L("你的化妆间里，有一封十年前的信。","There's a ten-year-old letter in your dressing room.");
 if(s.exposed&&s.f.misses)return L("每一轮，都有一条线索能当场拆穿他。","In every round, one clue breaks his line on the spot.");
 if(!has(s,"tea"))return L("莉子的茶壶里，也藏着一条线索。","Riko's teapot hides a clue too.");
 return null}
const TRUTH=[
 [L("黑泽早把今晚做成了录音棚版：现场专辑 18:00 就开卖了。","Kurosawa had made tonight a studio show: the live album went on sale at 18:00."),"alb"],
 [L("17:00 打印的开场单上，第一首就写着「录音」。","The running order printed at 17:00 already said RECORDING for the first song."),"set"],
 [L("光从不假唱，直接开口要她对口型，一定会被拒绝。","Hikari never lip-syncs, so asking her outright was sure to fail."),null],
 [L("所以他让阿健在光的声道上开了破音效果 FX-3。","So he had Ken switch on FX-3, a crackle effect, on her channel."),"fx3"],
 [L("耳返和场内都「听见她哑了」，可她的嗓子从没疼过。","The earpiece and the house both heard her voice go, but her throat never hurt."),"v1"],
 [L("好好的旧耳返被换下扔掉，谁查设备，都只会怪到她的嗓子上。","Her working earpiece was swapped out, so anyone checking the gear would blame her voice."),"ear"],
 [L("莉子的茶没问题，她自己也喝了；黑泽只是需要一个替罪的人。","Riko's tea was fine, and she drank it too; Kurosawa just needed someone to blame."),"tea"],
 [L("小雪是十年前涩谷街头，第一个停下来听光唱歌的人。","Yuki was the first to stop and listen to Hikari on a Shibuya street ten years ago."),"star"]];
window.ELSEWHERE_LIVES=window.ELSEWHERE_LIVES||{};
window.ELSEWHERE_LIVES.tokyo={id:"tokyo",start:"wake",title:L("今夜我是东京超级巨星","Tonight, I'm Tokyo's Superstar"),
 kicker:L("平行人生 · 东京","PARALLEL LIFE · TOKYO"),
 ui:{start:L("登台","Take the stage"),cost:L("（5 分钟）"," (5 min)"),back:L("回后台 →","Back backstage →"),onward:L("去升降台 →","To the lift →"),again:L("再唱一次这一晚","Live this night again")},
 people:PEOPLE,cards:{yuki:{at:"wake",d:L("舞台监督，跟了你十年。","Your stage manager for ten years.")},riko:{at:"wake",d:L("暖场新人，第一次上巨蛋。","The opening act, new to the Dome.")},
  kuro:{at:"offer",d:L("带你出道的制作人。","The producer who made you a star.")},ken:{at:"desk",d:L("音控师，怕丢饭碗。","The sound engineer, afraid for his job.")}},
 clues:CLUES,scenes:SCENES,endings:ENDINGS,secret:SECRET,truth:TRUTH,ending,epilogue,tease,lookCost:true,coverArt:true,
 places:{merch:L("商品摊","the merch stand"),riko:L("莉子的休息室","Riko's room"),dress:L("你的化妆间","your dressing room")},
 card:{tease:L("东京巨蛋，五万人。开场前半小时，你的声音在耳返里破了，制作人笑着让你对口型。","Tokyo Dome, fifty thousand fans. Half an hour before the show your voice cracks, and your producer smiles and says lip-sync."),
  tag:L("东京 · 逆袭","TOKYO · COMEBACK")},rounds:ROUND};
})();
