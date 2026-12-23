/* Elsewhere VIP — Life 1: "I Own a Five-Star Hotel on the Moon". One opening night, played by choices and discovery.
 * The truth (never stated until the end): a comet-dust swarm crosses the hotel at 21:00. Crane's satellite saw it and went
 * "into maintenance" so no warning goes out; Clause 7 gives him the hotel if anything goes wrong tonight. Margot's hull
 * sensors close the Dome shutters whenever they hear dust; only the golden key can hold them open.
 * Every twist is set up by clues the player can find first (see DESIGN.md). */
(()=>{"use strict";
const L=(zh,en)=>[zh,en];
const N=null;// narrator
const has=(s,c)=>s.clues.includes(c);
const PEOPLE={margot:L("玛戈（录音）","Margot (recording)"),hale:L("海尔","Hale"),crane:L("克兰","Crane"),ella:L("艾拉","Ella"),juno:L("朱诺","Juno"),bell:L("贝尔太太","Mrs. Bell"),kiki:L("琪琪","Kiki"),you:L("你","You")};
// Round 1: Crane fights back only against the dust-type proof (small print here; dock glass and blueprint have their own rebuttals).
// Evidence: strong ones prove Crane knew; weak ones only prove the dust was real (which everyone knows after 21:00).
const CLUES={
 m1:{t:L("录音的后半句","The rest of Margot's tape"),d:L("「……别让他劝你用那把钥匙。他那种人，出了事从不自己动手。」","“…Don't let him talk you into using that key. A man like that never does the deed himself.”")},
 c1:{t:L("玛戈的字条","Margot's note"),d:L("「替我照顾好客人。——玛戈」","“Look after my guests. — M.”")},
 c2:{p:L("他早知道要躲开玻璃","He knew to hide from the glass"),t:L("九号套房","Suite 9"),d:L("克兰订了全酒店唯一没有窗的房间，在岩层下面。","Crane booked the only room with no window, deep under the rock."),strong:true,
  say:L("没有窗的九号套房，是你自己挑的。","You chose Suite 9. No window. Under the rock."),
  hit:[["crane",L("我……喜欢睡得黑一点。","I… like a dark room.")],[N,L("他的手指在杯沿上停住了。","His finger stops on the rim of his glass.")]]},
 c3:{p:L("他早知道会有尘埃","He knew dust was coming"),t:L("防尘面罩","A dust visor"),d:L("克兰来参加晚宴，行李里却有一副防尘面罩。","Crane came to a gala and packed a dust visor."),strong:true,
  say:L("来参加晚宴，你却带了防尘面罩。","You came to a gala with a dust visor."),
  // If you charmed him at 16:50 he already told you his cover story, so the visor catches him in a lie (counts double).
  hit:s=>s.f.charm?[["crane",L("我说过了，明天要参观矿区。","As I told you: tomorrow's mine tour.")],["hale",L("明天的行程里没有矿区参观，先生。行程是我排的。","There is no mine tour tomorrow, sir. I wrote the schedule.")],[N,L("他自己编的话，他自己踩了上去。","He has just tripped over his own story.")]]:
   [["crane",L("货运航班的标准装备。谁都带。","Standard kit on cargo flights. Everyone packs one.")],[N,L("可没人带着它去参加晚宴。","Nobody packs one for a gala.")]],lie:s=>!!s.f.charm},
 c4:{p:L("卫星六点才开始「维护」","Maintenance began only at six"),r1:L("卫星看见了，不等于我看见了。你得证明我读过。","My satellite saw it. That doesn't mean I did. Prove I read it."),t:L("预报的小字","The forecast's small print"),d:L("轨道监测今晚 18:00–22:00「维护中」。运营方：克兰轨道公司。","Orbital tracking: “in maintenance” 18:00–22:00 tonight. Operator: Crane Orbital."),strong:true,
  say:L("你的卫星，偏偏今晚六点到十点「维护」。","Your satellite went into “maintenance” at six tonight. Until ten."),
  // Whoever is still on your side pulls the satellite's own log: Ella if you kept her trust, otherwise Hale.
  hit:s=>[["crane",L("例行维护而已。","Routine maintenance.")],ellaOn(s)?["ella",L("我从天文台网络调出了你们卫星的原始数据。早上五点半，它就看见了尘埃流。","I pulled your satellite's raw feed from the observatory network. It saw the swarm at 05:30 this morning.")]:
   ["hale",L("我向月球管理局要了贵公司卫星的原始记录，先生。刚发来：早上五点半，它就看见了尘埃流。","I asked the Lunar Authority for your satellite's raw log, sir. It just arrived: it saw the swarm at 05:30 this morning.")]]},
 c6:{p:L("隐瞒危险，合同作废","Hiding danger voids the contract"),t:L("第七条和附则","Clause 7 and its rider"),d:L("开业当晚出任何安全事故，酒店归克兰矿业。附则：明知危险而隐瞒的一方，合同作废，但得有人证明。","Any safety incident on opening night, and the hotel goes to Crane Mining. Rider: a party proven to have hidden a known danger voids the contract."),strong:true,
  say:L("第七条的附则：明知危险还隐瞒，合同作废。","Clause 7 has a rider: hide a known danger and the contract is void."),
  hit:[["crane",L("合同就是合同。","A contract is a contract.")],["hale",L("那附则也算合同，先生。","Then so is the rider, sir.")]]},
 s1:{p:L("他亲手压下了预警","He held the warning himself"),t:L("克兰的平板","Crane's tablet"),d:L("05:30「尘埃流，21:00 经过酒店。」05:31 克兰回复：「压着。不发公告。」","05:30: “SWARM OVER HOTEL 21:00.” 05:31, Crane: “HOLD. NO PUBLIC WARNING.”"),strong:true,
  say:L("你自己的平板，05:31：「压着。不发公告。」","Your own tablet, 05:31: “HOLD. NO PUBLIC WARNING.”"),
  hit:[["crane",L("私人消息，断章取义。","Private messages. Out of context.")],["hale",L("「不发公告」这四个字，没什么上下文可断的，先生。","There isn't much context to “no public warning”, sir.")]]},
 c5:{p:L("尘埃是真的","The dust was real"),t:L("艾拉的望远镜","Ella's telescope"),d:L("星星之间有一小团模糊的东西在移动。预报却说晴朗。","A faint smudge is moving between the stars. The forecast says clear."),
  say:L("艾拉下午就看见那团尘埃了。","Ella saw that dust this afternoon."),
  rebut:[["crane",L("一个讨厌游客的天文学家，看见了一团模糊。我好怕。","An astronomer who hates tourists saw a smudge. I'm terrified.")]]},
 c7:{p:L("五点就有尘埃","Dust hit at five"),t:L("码头的玻璃","The dock glass"),d:L("下午五点，码头玻璃被打出针尖大的白点。声音像冰雹。","At five, something pocked the dock glass with pinpricks. It sounded like hail."),
  say:L("五点钟，码头的玻璃就被打了。","The dock glass was hit at five."),
  rebut:[["crane",L("五点钟尘埃就打到你的码头了。你的酒店五点就知道了。那你做了什么？","Dust hit your dock at five, so your hotel knew at five. And what did you do?")]]},
 c8:{p:L("穹顶听得见尘埃","The dome can hear dust"),t:L("穹顶设计图","The dome blueprint"),d:L("玛戈的笔迹：穹顶一听见尘埃，窗就会自己关上。千万别拦着它。","Margot's handwriting: when the dome hears dust, the windows close themselves. Never stop them."),
  say:L("玛戈的传感器，几个小时前就听见了。","Margot's sensors heard it hours ago."),
  rebut:[["crane",L("玛戈的传感器听见了。玛戈的传感器又不是我的卫星。","Margot's sensors heard it. Margot's sensors aren't my satellite.")]],
  r1rebut:[["crane",L("窗能自己关，不等于这次不是她关的。","Windows that can close themselves. That doesn't mean she didn't.")]]},
 c9:{p:L("是传感器关的，不是人","Sensors shut them, not a hand"),t:L("百叶窗记录","The shutter log"),d:L("17:00 关窗：船体尘埃传感器，自动。16:58 艾拉登录过，只读。","17:00 close: hull dust sensor, automatic. Ella logged in at 16:58, read-only."),
  say:L("记录写着：17:00，是传感器自动关的。","The log says the sensors closed them at 17:00. Automatically."),lie1:true,
  hit:s=>[["crane",L("……系统故障罢了。","…A system fault.")],["hale",L("系统记得很清楚，先生：自动关闭，无人操作。","The system is very clear, sir: automatic close, no hand on the switch.")],ellaOn(s)?["ella",L("我 16:58 是去查传感器的。它们已经听见尘埃了。","At 16:58 I was checking the sensors. They could already hear dust.")]:[N,L("他刚才那句话，当场站不住了。","What he just said falls apart on the spot.")]],
  rebut:[["crane",L("好，是传感器关的。那跟我有什么关系？","Fine, the sensors closed them. What has that got to do with me?")]]},
 b1:{t:L("「老样子」","“The usual”"),d:L("一位 82 岁的前宇航员。预订备注：「老样子。」这家酒店今天才开业。","A retired astronaut, 82. Booking note: “The usual.” The hotel opens today."),bell:true},
 b2:{t:L("墙上的老照片","An old photo"),d:L("年轻的玛戈和另一位女宇航员。背面写着：「B 和我，第一次登月。」","Young Margot with another astronaut. On the back: “B. and me, first landing.”"),bell:true},
 b4:{t:L("墙上的暗板","The hidden panel"),d:L("贝尔太太径直按开一块暗板。百叶窗的手动开关藏在后面。只有当年造穹顶的人才知道它在哪。","Mrs. Bell presses a blank panel and the hidden shutter switch slides out. Only someone who helped build the dome would know it was there."),bell:true},
 b3:{t:L("「泰迪」","“Teddy”"),d:L("贝尔太太一下飞船就叫海尔「泰迪」。海尔脸红了。","Mrs. Bell steps off the shuttle and calls Hale “Teddy”. Hale blushes."),bell:true}
};
const WEAK=[["crane",L("所以真有尘埃。谁能预料？我又不是天文学家。","So there was dust. Who could have known? I'm not an astronomer.")]];
// Round 2 is Crane's bluff, frozen when round 1 ends. Two clues can call each version (see CALL); a call counts double.
const HOLD={t:L("……","…"),res:s=>[["crane",L("说不出话了？真可爱。","Lost for words? Adorable.")],["fx",L("你没拿出线索，这一轮过去了","No clue shown: this round passes.")],tallyOf(s)]};
// With nothing left to say, you can only hold your tongue (offered only then, so it never sits beside a real move).
const withHold=(l,s)=>l.some(c=>!c.if||c.if(s))?l:[HOLD];
// Round 2 is Crane's bluff, fixed when the round begins so the line on screen never changes under your answer.
// It answers what you showed in round 1: A "I knew nothing" (nothing shown), B "sloppy, not criminal" (the small print shown),
// C "I was waiting on confirmation" (his own tablet shown). Each has its own clues that call it.
const bluffOf=s=>s.f.bluff||(s.used.includes("s1")?"C":s.used.includes("c4")?"B":"A");
const BLUFF={A:L("说到底，我的卫星今天一整天都在维护。我什么都不知道。","Anyway, my satellite was in maintenance all day. I knew nothing."),
 B:L("好吧，我的卫星在维护，没发警报。那叫疏忽，不叫犯罪。罚我款就是了。","Fine, my satellite was in maintenance and sent no warning. That's sloppy, not criminal. Fine me."),
 C:L("好吧，我压了几个小时的预警，在等确认。哪个运营商都会这么做。","Fine, I held a warning for a few hours, waiting on confirmation. Any operator would.")};
const CALL={
 A:{c4:{say:L("一整天？小字写着六点才开始维护。早上它一直醒着。","All day? The small print says maintenance started at six. All morning it was awake."),
   hit:s=>[ellaOn(s)?["ella",L("我从天文台网络调出了它的原始数据。早上五点半，它就看见了尘埃流。","I pulled its raw feed from the observatory network. It saw the swarm at 05:30 this morning.")]:
    ["hale",L("我向月球管理局要了贵公司卫星的原始记录，先生。刚发来：早上五点半，它就看见了尘埃流。","I asked the Lunar Authority for your satellite's raw log, sir. It just arrived: it saw the swarm at 05:30 this morning.")],
    has(s,"c3")?["hale",L("五点四十您就到港了，行李里还有一副防尘面罩。","You docked at 05:40, with a dust visor in your bag.")]:
     ["hale",L("五点四十您就到港了，比客人早十四个小时，码头工记下了。","You docked at 05:40, fourteen hours before the guests, and the dock crew logged it.")],[N,L("克兰没有接话。","Crane has nothing to say.")]]},
  s1:{say:L("一无所知？05:31，你在自己的平板上回了一句：「压着。不发公告。」","Knew nothing? At 05:31 you answered on your own tablet: “HOLD. NO PUBLIC WARNING.”"),
   hit:[[N,L("你把平板举起来。几位还没走的客人凑了过来。","You hold up the tablet. A few guests who haven't left lean in.")],["hale",L("九分钟后，五点四十，您就到港了，先生。","Nine minutes later, at 05:40, you docked here, sir.")],[N,L("克兰没有接话。","Crane has nothing to say.")]]}},
 B:{c6:{say:L("附则不管罚款。明知危险而隐瞒，合同作废。","The rider isn't about fines. Hide a known danger and the contract is void."),
   hit:[["hale",L("而您是知道的，先生。五点半就知道了。","And you did know, sir. Since 05:30.")],[N,L("克兰第一次把酒杯放下了。","For the first time, Crane puts his glass down.")]]},
  s1:{say:L("疏忽？05:31，你亲手打了一句：「压着。不发公告。」","Sloppy? At 05:31 you typed it yourself: “HOLD. NO PUBLIC WARNING.”"),
   hit:[[N,L("你把平板举起来。几位还没走的客人凑了过来。","You hold up the tablet. A few guests who haven't left lean in.")],["hale",L("那不叫疏忽，先生。那叫隐瞒。","That isn't sloppy, sir. That's hiding it.")],[N,L("克兰第一次把酒杯放下了。","For the first time, Crane puts his glass down.")]]}},
 C:{c4:{say:L("等确认？六点钟，你把卫星直接切进了「维护」。","Waiting on confirmation? At six you switched your satellite into “maintenance”."),
   hit:s=>[["hale",L("没人会关掉卫星来等确认，先生。","Nobody waits for confirmation by switching the satellite off, sir.")],has(s,"c3")?["hale",L("而五点四十，您已经带着防尘面罩到港了。","And at 05:40 you had already docked, with a dust visor.")]:
    ["hale",L("而五点四十，您已经到港了，码头工记下了。","And at 05:40 you had already docked; the dock crew logged it.")],[N,L("克兰没有接话。","Crane has nothing to say.")]]},
  c6:{say:L("压着预警，附则就叫它明知危险而隐瞒。合同作废。","Holding a warning is what the rider calls hiding a known danger. The contract is void."),
   hit:[["hale",L("您刚才自己承认了，先生。","You just said so yourself, sir.")],[N,L("克兰第一次把酒杯放下了。","For the first time, Crane puts his glass down.")]]}}};
const callOf=(s,c)=>CALL[bluffOf(s)]?.[c];
// Instead of an empty accusation: argue from the windows. It only holds up if you read Margot's blueprint.
const GAMBLE={t:L("窗户早就告诉我了，也告诉过你。","The windows told me. They told you too."),ev:"gamble",if:s=>!s.f.gambled,
 do:s=>{s.f.gambled=true;if(has(s,"c8"))s.hits++;else s.f.flop=true},
 res:s=>has(s,"c8")?[[N,L("你一条条摆出来。五点，船体听见尘埃，百叶窗自己关了。玛戈就是这样设计的。一颗对着那片天空的卫星，天亮时就该看见。","You lay it out. At five the hull heard dust and the shutters closed themselves. Margot designed it that way. A satellite watching that sky would have seen it at dawn.")],
   ["crane",L("窗户又不会作证。","Windows don't testify.")],["hale",L("玛戈女士的会，先生。每一次关窗都有记录。","Ms. Margot's do, sir. Every closing is logged.")]]:
  [["crane",L("会说话的窗户。点评人，记下来。","Talking windows. Write that down, critic.")],[N,L("你身后，有支笔沙沙地响了一下。","Somewhere behind you, a pen scratches.")]]};
const need=s=>2+(s.f.override?1:0);
const val=(v,s)=>typeof v==="function"?v(s):v;
// A weak clue, or one Crane answered, in round 1 gives him his footing back: round 2 runs on a shorter clock.
// Crane's opening claim in round 1: what the first clue has to break.
const claim1=s=>s.f.incident?L("真遗憾。第七条，你懂的。","Such a pity. Clause 7, you understand."):
 s.f.released?L("四十位客人头顶裂了一道缝。我的律师会管这叫安全事故。","A crack over forty guests' heads. My lawyers will call that a safety incident."):
 s.f.evac?L("警报、逃生、一道裂缝。我的律师会管这叫安全事故。","Alarms, an evacuation and a crack. My lawyers will call that a safety incident."):
 s.f.override?L("你空着的穹顶裂了。我的律师会喜欢这个。","Your empty dome cracked. My lawyers will love that."):
 L("运气不错。月球上的事，谁说得准呢。","Lucky night. Who can predict the Moon?");
// Round 1's lie, the same every night: the 17:00 shutters were Ella's doing. The shutter log (handed over at 17:15) breaks it.
const LIE1=L("下午五点那次关窗，是艾拉[[亲手关的]]。","Those five o'clock shutters? Ella [[shut them by hand]].");
const lie1=s=>"c9";
// Each round's claim underlines the phrase a clue has to break.
const BLUFF_U={A:L("说到底，我的卫星今天[[一整天]]都在维护。我什么都不知道。","Anyway, my satellite was in maintenance [[all day]]. I knew nothing."),
 B:L("好吧，我的卫星在维护，没发警报。那叫[[疏忽，不叫犯罪]]。罚我款就是了。","Fine, my satellite was in maintenance and sent no warning. That's [[sloppy, not criminal]]. Fine me."),
 C:L("好吧，我压了几个小时的预警，[[在等确认]]。哪个运营商都会这么做。","Fine, I held a warning for a few hours, [[waiting on confirmation]]. Any operator would.")};
const CLAIM3=L("我的银行午夜就能[[收回贷款]]。","My bank can [[call your loan]] at midnight.");
// Credibility: 3 pips for the whole duel. A clue he answers costs one, at once, and you try again in the same round; at 0 he walks.
const cred=s=>s.f.cred??3;
const pips=s=>"●".repeat(cred(s))+"○".repeat(3-cred(s));
const tallyOf=s=>["fx",[(s.hits>=need(s)?"够了！":"进展 ")+Math.min(s.hits,need(s))+" / "+need(s),(s.hits>=need(s)?"That's enough! ":"Progress ")+Math.min(s.hits,need(s))+" / "+need(s)]];
const lost=s=>cred(s)>0?["fx",["可信度 −1，还剩 "+pips(s)+" · 再试一条","Credibility −1, "+pips(s)+" left · Try another clue"]]:["fx",L("可信度 0：没人再听你的了。他走了。","Credibility 0: nobody is listening now. He walks.")];
const miss=s=>{s.f.cred=Math.max(0,cred(s)-1);s.f.miss=true};
function duel(n){const D={place:"lobbyNight",time:n===3?"22:20":"22:00",act:4,
 // What the clue sheet answers, shown above it in every round.
 claim:s=>["crane",n===1?LIE1:n===2?BLUFF_U[bluffOf(s)]:CLAIM3],
 // Rule H3: the bar says what a wrong clue costs before the tap; round 1's first try says one clue catches the lie outright.
 // Bar B (jxianhua 12-22): one instruction line here, so the first try's ★ hint shares the bar's line.
 meter:s=>[n===1&&!s.f.retry1?L("★ 选对当场拆穿 · 可信度 "+pips(s)+" 拿错 −1","★ Right clue catches him · Credibility "+pips(s)+" · wrong −1"):L("可信度 "+pips(s)+" · 拿错一条 −1","Credibility "+pips(s)+" · wrong clue −1")],
 ring:n<3?".lf-sheet":null,timer:n===3?8:n===2?s=>s.f.shaky?7:12:12,timeout:-1,
 lines:s=>{const out=[];
  if(s.f["retry"+n]){out.push(["crane",n===1?LIE1:n===2?BLUFF_U[bluffOf(s)]:CLAIM3]);return out}
  if(n===1){out.push([N,L("十点。客人散了。克兰端着一杯香槟走过来。","Ten o'clock. The guests drift off. Crane strolls over with a glass of champagne.")]);
   // A crack nobody was hurt by is still something Crane will try to call an incident.
   out.push(["crane",claim1(s)]);
   if(s.f.override&&!s.f.incident)out.push(["hale",L("没人受伤，先生。那叫有惊无险。","Nobody was hurt, sir. That's a near miss.")]);
   if(s.f.override)out.push(["crane",L("顺便一提，是你亲手用金钥匙解除了安全锁。你的经理亲眼看见的。","And it was you who unlocked the safety lock with your golden key. Your own manager watched you do it.")]);
   // The blackout scream comes back: Crane uses it.
   if(s.f.panic)out.push(["crane",L("还有那声尖叫。琪琪全拍下来了。","And that scream. Kiki filmed all of it.")]);
   out.push(["crane",LIE1]);
   out.push([N,s.f.override?L("你得拿出三样他无法解释的东西。当场抓住的谎话，算两样。","You'll need three things he can't explain away. A lie caught on the spot counts as two."):
    L("你得拿出两样他无法解释的东西。或者，当场抓住他一句谎话。","You'll need two things he can't explain away. Or one lie, caught on the spot.")])}
  else if(n===2){if(s.f.shaky)out.push([N,L("他已经缓过劲来，话说得更快了。","He has his footing back, and he's talking faster.")]);out.push(["crane",BLUFF_U[bluffOf(s)]])}
  else out.push(["crane",L("够了。点评人今晚就在这间屋里。再多说一个字，我就让你一点一点把酒店赔进去。","Enough. The critic is in this room tonight. One more word and I'll take this hotel from you piece by piece.")],
   ["crane",CLAIM3],[N,L("他看了一眼表。","He checks his watch.")]);
  return out},
 choices:s=>withHold([...Object.keys(CLUES).filter(c=>CLUES[c].say&&has(s,c)&&!s.used.includes(c)).map(c=>{const call=n===2&&callOf(s,c),C=CLUES[c];
   // Each clue is a card in the sheet with what it proves; what it does shows as a chip (called, landed, or answered) plus the score so far.
   const tag=(res,line)=>s=>{const l=line(s);return [...(val(res,s)||[]),...(l[0]==="fx"?[l]:l),tallyOf(s)]};
   if(call)return {t:call.say,ev:c,card:c,do:s=>{s.used.push(c);s.hits+=2;s.f.called=true},res:tag(call.hit,()=>["fx",L("★ 当场拆穿！这一下算两样","★ Called it! That counts double.")])};
   // Round 1: the shutter log breaks the lie. On the first try it is a call (counts double); after a miss it still lands, once.
   if(n===1&&C.lie1){const first=!s.f.retry1;return {t:C.say,ev:c,card:c,do:s=>{s.used.push(c);s.hits+=first?2:1;if(first){s.f.called=true;s.f.called1=true}},
    res:tag(C.hit,()=>["fx",first?L("★ 当场拆穿！这一下算两样","★ Called it! That counts double."):L("拆穿了他这句话","That breaks what he said.")])}}
   const strong=C.strong&&!C.lie1,lie=strong&&!!C.lie?.(s);
   return {t:C.say,ev:c,card:c,do:s=>{s.used.push(c);if(n===1&&(!strong||C.r1&&!lie))s.f.shaky=true;if(strong){s.hits+=lie?2:1;if(lie)s.f.called=true}else miss(s)},
     res:tag(strong?(n===1&&!lie&&C.r1?s=>[...val(C.hit,s),["crane",C.r1]]:C.hit):(n===1&&C.r1rebut||C.rebut||WEAK),
      s=>strong?["fx",lie?L("当场抓住谎话！算两样","A lie caught! That counts double."):L("这一条他解释不了","He can't explain that one.")]:[["fx",L("这一条他接住了","He has an answer for that one.")],lost(s)])}}),
  // Rule H1: the gamble says at once whether it landed, with the score, like every clue.
  {...GAMBLE,do:s=>{GAMBLE.do(s);if(s.f.flop)miss(s)},res:s=>[...GAMBLE.res(s),...(has(s,"c8")?[["fx",L("这一条他解释不了","He can't explain that one.")]]:[["fx",L("没有证据撑腰，这话不算数","Nothing backs it up, so it doesn't count.")],lost(s)]),tallyOf(s)]}].concat(n===3?[{t:L("……算了，放他走。","…Let it go. He walks."),ev:"drop",do:s=>{s.f.backed=true},go:"walks",res:[["crane",L("明智。","Wise.")]]}]:[]),s),
 next:s=>{if(s.hits>=need(s))return "caught";
  // A clue he answered: try again in the same round while credibility lasts; at 0 he walks.
  if(s.f.miss){s.f.miss=false;if(cred(s)<=0)return "walks";s.f["retry"+n]=true;return "duel"+n}
  if(n===1&&!s.hits)s.f.shaky=true;if(n===1)s.f.bluff=bluffOf(s);if(n===2)s.f.r3=true;return n<3?"duel"+(n+1):"walks"}};return D}

// The search hub is a race: every look costs twenty minutes, and the second place starts later.
const LOOKS=s=>s.visited.length?2:3;
// Entering a place says how many looks it allows, and that not everything hides a clue.
const lookLine=s=>s.visited.length?[N,L("时间不多了，只够看两样。","Time is short now: only two things.")]:[N,L("能看三样，有的只是摆设。","Time for three things: some are just scenery.")];
const clockAt=s=>{const m=17*60+20+s.visited.length*75+s.looked.filter(i=>!s.f["free_"+s.at+i]).length*20;return String(Math.floor(m/60)).padStart(2,"0")+":"+String(m%60).padStart(2,"0")};
// Reversal 2 (STORY-OUTLINE rev 7 §4): Crane's last word at 22:00 is always his "help"; then Hale brings back the 20:00 arrivals board.
const helpLine=s=>s.f.override?["crane",L("别忘了，是你亲手用金钥匙解除了安全锁。","Don't forget: you unlocked the safety yourself, with your golden key.")]:["crane",L("我一直在帮你：坏了什么，我来赔。","I've only tried to help: any damage, I'll pay for it myself.")];
const BOARD=[N,L("海尔调出到港屏：「05:40 货运 V. 克兰」亮了。","Hale pulls up the board: “05:40 cargo, V. Crane” lights up.")];
// The narrator names only the proof this night found: the visor, Suite 9, or neither.
const knewLine=s=>{const v=has(s,"c3"),r=has(s,"c2");return [N,v&&r?L("天亮就到，带着面罩，住进没有窗的九号套房：他一早就知道，却一个字也没说。","In at dawn, with a visor, into windowless Suite 9: he knew all along and said nothing."):
 v?L("天亮就到，还带着防尘面罩：他一早就知道，却一个字也没说。","In at dawn, with a dust visor: he knew all along and said nothing."):
 r?L("天亮就到，住进没有窗的九号套房：他一早就知道，却一个字也没说。","In at dawn, into windowless Suite 9: he knew all along and said nothing."):
 L("比客人早到十四个小时：他一早就知道，却一个字也没说。","Fourteen hours before the guests: he knew all along and said nothing.")]};
const SCENES={
 // The first night opens as a guided tutorial (beats:true): one short line per tap, and each verb once on a ringed target.
 wake:{place:"suite",time:"16:40",act:1,kind:"jump",beats:true,skip:{to:"crane",clue:"c1",if:s=>s.runs>0},
  lines:[[N,L("你的月球酒店，今晚开业。","Your hotel opens tonight.")]],
  jump:L("起床（跳一下）","Get up (jump)"),coach:L("点一下，跳起来","Tap to jump"),ring:'[data-lf="jump"]',
  jumpedLines:[[N,L("咚，重力只有六分之一。","Bonk: one-sixth gravity.")]],next:"tape"},
 tape:{place:"suite",time:"16:44",act:1,kind:"jump",beats:true,clue:"c1",
  lines:[["hale",L("玛戈女士的金钥匙，能解除每一道安全锁。","Margot's golden key overrides every lock.")],
   ["hale",L("她去土星度假了，字条上写：「替我照顾好客人。」","From Saturn, her note: “Look after my guests.”")]],
  jump:L("播放玛戈的录音","Play Margot's recording"),coach:L("点下面的「播放玛戈的录音」","Tap “Play Margot's recording” below"),ring:'[data-lf="jump"]',
  jumpedLines:[["margot",L("今晚会有个人对你笑得特别客气。","A man will smile at you.")],
   ["margot",L("别让他——","Don't let him—")],
   ["hale",L("客人里藏着一位匿名点评人。","One guest is an anonymous critic.")]],next:"crane"},
 // Crane walks in: the scene moves to the lobby, and how you meet him changes how he treats you.
 crane:{place:"lobby",time:"16:50",act:1,beats:true,coach:L("你怎么接他的话？","How do you answer him?"),
  // Director 07:09Z: the opening is on screen by 0:30, in the lobby, not only in words.
  lines:s=>(s.f.skipped?[]:[[N,L("大堂横幅：今晚开业，前台摆着四十张房卡。","Banner: OPENING TONIGHT; forty keys wait.")]]).concat(s.f.skipped?[[N,L("一个男人冲你笑了。笑得特别客气。","A man smiles at you. Very nicely.")],
   ["crane",L("我是维克多·克兰，规矩你知道，今晚出一点安全事故，第七条，酒店归我。","I'm Victor Crane, and you know the terms: one safety incident tonight, Clause 7, and the hotel is mine.")]]:[
   ["crane",L("我是维克多·克兰，第七条，今晚出事故，酒店归我。","I'm Victor Crane: one incident, Clause 7, hotel's mine.")]]),
  choices:[
   {t:L("祝您住得开心。","Enjoy your stay."),do:s=>{s.f.charm=true},
    res:[["crane",L("不用看风景，我住九号套房，明天看矿。","No view needed: Suite 9, mine tour tomorrow.")],["fx",L("克兰记住了","Crane will remember that.")]]},
   {t:L("第七条写了什么？","What's Clause 7?"),do:s=>{s.f.drawer=true},
    res:[["crane",L("律师写的。玛戈的抽屉里有一份。","Lawyer stuff. Margot's drawer has a copy.")],["fx",L("克兰记住了","Crane will remember that.")]]},
   {t:L("我很忙。","I'm busy."),do:s=>{s.f.lobby=true},
    res:[["crane",L("当然。我去拉拢客人。","Of course. I'll go charm the guests.")],["fx",L("克兰记住了","Crane will remember that.")]]}],
  next:"dome"},
 dome:{place:s=>s.res?(s.f.override?"dome":"domeShut"):(s.f.skipped||(s.beat||0)>=1)?"domeShut":"dome",time:"17:00",act:1,beats:true,coach:L("百叶窗关了。你怎么办？","The shutters are down. What do you do?"),
  // A skipped opening keeps Hale naming Ella: the replay needs her before Crane blames "your astronomer".
  // elsewhere-8b: three lines, the same on every night (Hale names Ella before Crane blames her).
  lines:[["hale",L("那位是天文学家艾拉。","That's Ella, our astronomer.")],
   [N,L("哐——穹顶没事，是所有百叶窗砸了下来。","CLANG: shutters slam down, not the dome.")],
   ["crane",L("是你的天文学家干的，用钥匙打开。","Your astronomer did it: use the key.")],
   ["margot",L("「别让他——」","“Don't let him—”")]],
  choices:[
   {t:L("用金钥匙打开百叶窗","Open the shutters with the golden key"),do:s=>{s.f.override=true},
    res:[[N,L("百叶窗滑开，地球回来了，克兰在鼓掌。","The shutters slide open, Earth is back, and Crane applauds.")],
     [N,L("控制台上亮起一行红字。「安全锁已解除 · 须主人手动恢复」","A red line lights the console: “SAFETY OVERRIDE — HOLDS UNTIL OWNER RELEASES.”")],
     ["ella",L("你不该这么做。","You shouldn't have done that.")],["fx",L("克兰记住了","Crane will remember that.")]]},
   {t:L("问艾拉：你看见了什么？","Ask Ella: what did you see?"),clue:"c5",do:s=>{s.f.ella=true},
    res:[["ella",L("预报说今晚晴朗。可你看这里——","The forecast says clear tonight. But look here—")],
     [N,L("望远镜里，一小团模糊的东西正在星星之间慢慢移动。","In the eyepiece, a faint smudge is creeping between the stars.")],
     ["ella",L("没人信我。谢谢你问。","Nobody believes me. Thanks for asking.")],["fx",L("艾拉记住了","Ella will remember that.")]]},
   {t:L("质问艾拉：是你关的？","Confront Ella: did you do this?"),do:s=>{s.f.hurt=true},
    res:[[N,L("「我碰都没碰！」她抱起笔记本走了，门锁上了。","“I didn't touch it!” She grabs her notebook and leaves. The door locks.")],["fx",L("艾拉记住了","Ella will remember that.")]]},
   {t:L("用上线索：玛戈的字条","Use a clue: Margot's note"),use:"c1",do:s=>{s.f.note=true},
    res:[[N,L("字条说照顾好客人：客人还没到，窗户关着碍不着谁。","The note said look after the guests: none are here yet, so shut windows hurt nobody.")],
     ["crane",L("随你。客人八点到。","Suit yourself. Guests land at eight.")],
     [N,L("百叶窗一直关着。克兰的笑僵了一下。","The shutters stay shut. Crane's smile slips.")]]}],
  res_timeout:[[N,L("你还在犹豫。克兰没了兴致。","You hesitate. Crane loses interest.")],
   ["crane",L("随你。客人八点到。","Suit yourself. Guests land at eight.")],[N,L("百叶窗一直关着。","The shutters stay shut.")]],
  next:"plan"},
 plan:{place:"map",time:s=>["17:15","18:35","19:55"][Math.min(s.visited.length,2)],act:2,kind:"hub",clue:"c9",
  lines:s=>s.visited.length>=2?[["hale",L("时间到了，穿梭机正在降落。","That's all the time we have. The shuttle is coming in.")]]:s.visited.length?[["hale",L("还来得及再去一个地方。","There's time for one more place.")]]:
   [["hale",L("开门前，三个地方，您来得及去两个。","Before the doors open: three places, time for two.")]].concat(s.runs?[["hale",L("金钥匙也开得了九号套房。玛戈女士只有一条规矩。没有正当理由，不进客人的房间。","The golden key opens Suite 9 too. Ms. Margot had one rule: no guest's room without good cause.")],["hale",L("客人的安全都押在今晚，我想理由是有了。","With the guests' safety at stake, I'd say there's cause.")]]:[]).concat([
    [N,L("五点那会儿，窗外有一阵细细的沙沙声，然后停了。","At five, a fine pattering hit the glass, then stopped.")],
    ["hale",L("百叶窗记录：17:00 是传感器自己关的，玛戈女士从不拦着它们。","The shutter log, sir: at 17:00 the hull sensors closed them, and Ms. Margot never stopped them.")],
    [N,L("预报说晴，传感器为什么听见了尘埃？","The forecast says clear, so why would the sensors hear dust?")]]),
  // Suite 9 opens only from the second night on.
  spots:s=>s.runs?["dock","screen","office","suite9"]:["dock","screen","office"],max:2,after:"shuttle"},
 suite9:{place:"suite9",time:clockAt,act:2,kind:"search",looks:LOOKS,clue:"c2",title:L("九号套房","Suite 9"),
  lines:s=>[[N,L("九号套房。没有窗，只有岩壁。克兰在晚宴前不会回来。","Suite 9. No window, just rock. Crane won't be back before the gala.")],lookLine(s)],
  spots:[
   {t:L("床头的平板","The bedside tablet"),clue:"s1",res:[[N,L("锁屏上有两条消息。05:30「尘埃流，21:00 经过酒店。」05:31，克兰回复：「压着。不发公告。」","Two messages on the lock screen. 05:30: “SWARM OVER HOTEL 21:00.” 05:31, Crane's reply: “HOLD. NO PUBLIC WARNING.”")]]},
   {t:L("枕头底下","Under the pillow"),res:[[N,L("一份打印好的酒店产权书。业主一栏，你的名字已经被划掉了。","A printed hotel deed. In the owner's box, your name is already crossed out.")]]},
   {t:L("衣柜","The wardrobe"),res:[[N,L("三套晚礼服，和一顶还没拆封的克兰矿业安全帽。","Three dinner suits and a Crane Mining hard hat, still in its wrapper.")]]},
   {t:L("岩壁","The rock wall"),res:[[N,L("有人在岩壁上画了一颗地球。画得很差。","Someone has painted an Earth on the bare rock. Badly.")]]}]},
 dock:{place:"dock",time:clockAt,act:2,kind:"search",looks:LOOKS,title:L("码头","The dock"),
  lines:s=>[[N,L("货运码头。行李堆成小山，玻璃外是灰白色的月面。","The cargo dock. Luggage piled high; beyond the glass, the grey lunar plain.")],
   lookLine(s)],
  spots:[
   {t:L("今晚的乘客名单","Tonight's passenger list"),clue:"c2",res:s=>[[N,L("已入住一位：V. 克兰，九号套房。","One already checked in: V. Crane, Suite 9.")],[N,L("全酒店唯一没有窗的房间，在岩层下面。","The only room with no window, deep in the rock.")]].concat(s.f.charm?[[N,L("原来「不用看风景」不只是客气话。","So “No view needed” wasn't just manners.")]]:[])},
   {t:L("克兰的硬壳箱","Crane's hard case"),clue:"c3",res:[[N,L("标签写着「晚宴用」，里面是西装和一副防尘面罩。","The tag says “GALA”: inside, a suit and a dust visor.")]]},
   {t:L("码头的玻璃","The dock glass"),clue:"c7",res:[["hale",L("码头工说，下午五点听见像冰雹打铁皮的声音。","The dock crew heard something like hail on a tin roof at five.")],[N,L("玻璃上有几个针尖大的白点。","Pinprick white marks dot the glass.")]]},
   {t:L("自动售货机","The vending machine"),res:[[N,L("月球奶酪味薯片，40 元一包。你买了一包。值。","Moon-cheese crisps, 40 a bag. You buy one. Worth it.")]]}]},
 screen:{place:"screen",time:clockAt,act:2,kind:"search",looks:LOOKS,title:L("大堂屏幕","The lobby screen"),
  lines:s=>[[N,L("大堂的巨幕上滚动着欢迎词、天气和客人名单。","The lobby's big screen scrolls through welcomes, weather and the guest list.")],lookLine(s)],
  spots:[
   {t:L("月面天气","Lunar weather"),res:[[N,L("「晴。流星：0。」一个大大的太阳图标。","“CLEAR. METEORS: 0.” A big sunny icon.")]]},
   {t:L("天气下面的小字","The small print under the weather"),clue:"c4",res:[[N,L("凑近看：「轨道监测维护中 18:00–22:00。运营方：克兰轨道公司。」","You lean in: “Orbital tracking in maintenance 18:00–22:00 · Operator: Crane Orbital.”")]]},
   {t:L("贵宾照片墙","The VIP photo wall"),clue:"b1",res:[[N,L("一位 82 岁的前宇航员。预订备注只有三个字：「老样子。」","A retired astronaut, 82. Booking note, two words: “The usual.”")],[N,L("可这家酒店今天才开业。","But the hotel opens today.")]]},
   {t:L("前台的铃","The front-desk bell"),res:[[N,L("你按了一下。铃飘走了。","You ring it. It floats away.")]]}]},
 office:{place:"office",time:clockAt,act:2,kind:"search",looks:LOOKS,title:L("玛戈的办公室","Margot's office"),
  lines:s=>[[N,L("玛戈的办公室。满墙老照片，一盆塑料仙人掌。","Margot's office: old photos and a plastic cactus.")]]
   .concat(s.visited.length?[[N,L("克兰已经在里面了。他笑着走了，抽屉没关严。","Crane is already inside. He leaves, smiling; a drawer is ajar.")]]:[])
   .concat(s.f.drawer?[["hale",L("您要找的合同，在第二个抽屉。","The contract you asked about is in the second drawer.")]]:[]).concat([lookLine(s)]),
  spots:[
   {t:L("第二个抽屉","The second drawer"),clue:"c6",free:s=>s.f.drawer||s.visited.length>0,res:[[N,L("贷款合同。第七条：开业夜出事故，酒店归克兰。","The loan. Clause 7: one incident tonight and the hotel is Crane's.")],[N,L("下面的小字附则：明知危险而隐瞒，合同作废，但得有人证明。","Below, a small-print rider: hide a known danger and the contract is void, if someone proves it.")],[N,L("玛戈在旁边画了个笑脸。","Margot has drawn a smiley beside it.")]]},
   {t:L("穹顶设计图","The dome blueprint"),clue:"c8",res:[[N,L("百叶窗旁边有玛戈的笔迹。「穹顶一听见尘埃，窗就会自己关上。千万别拦着它。」","Margot's handwriting, beside the shutters. “When the dome hears dust, the windows close themselves. Never stop them.”")]]},
   {t:L("墙上的老照片","The old photos"),clue:"b2",res:[[N,L("年轻的玛戈和另一位女宇航员，笑得很傻。背面：「B 和我，第一次登月。」","Young Margot and another astronaut, grinning like fools. On the back: “B. and me, first landing.”")]]},
   {t:L("桌上的录音机","The recorder on the desk"),clue:"m1",res:[[N,L("录音机里还存着凌晨三点那段。这一次，它放完了。","The 3 a.m. file is still on the recorder. This time it plays through.")],
    ["margot",L("……别让他劝你用那把钥匙。他那种人，出了事从不自己动手。","…Don't let him talk you into using that key. A man like that never does the deed himself.")]]},
   {t:L("塑料仙人掌","The plastic cactus"),res:[[N,L("标签：「唯一在月球上养不死的东西。——玛戈」","Label: “The only thing I couldn't kill on the Moon. — M.”")]]}]},
 shuttle:{place:"dock",time:"20:00",act:2,clue:"b3",
  // Director 07:09Z: the 05:40 line sits mid-list, so reversal 2 is found at 22:00, not shown here.
  lines:s=>[[N,L("今天的到港屏：04:10 补给 · 05:15 冰块 ·","Today's arrivals board: 04:10 supplies · 05:15 ice ·")],[N,L("05:30 氧气 · 05:40 货运 V. 克兰 ·","05:30 oxygen · 05:40 cargo, V. Crane ·")],[N,L("06:30 鲜花 · 19:50 客人四十位。","06:30 flowers · 19:50 forty guests.")],
   [N,L("八点，四十位客人飘了进来，网红琪琪在直播。","Eight sharp: forty guests float in, and Kiki the influencer is streaming.")],
   [N,L("白发老太太冲海尔笑：「泰迪！我是贝尔。」","A white-haired woman beams at Hale: “Teddy! I'm Bell.”")]]
   .concat(s.f.override?[]:[[N,L("穹顶的百叶窗，已经自己升起来了。","The Dome's shutters have lifted by themselves, and Earth is back.")]]),
  next:"gala"},
 gala:{place:"lobbyNight",time:"20:15",act:3,clue:"b4",coach:L("晚宴放在哪儿？★5 要安全，也要有风景","Where's the gala? ★5 needs safety and a view"),
  lines:s=>(s.f.sorry?[["juno",L("和好了？那么，晚宴放哪？","Made up? Right, so where's the gala?")]]:[[N,L("贝尔太太顺手按开墙上一块暗板，看了眼开关。","Mrs. Bell presses a blank wall panel and eyes the switch behind it.")],["juno",L("我是舞台总监朱诺，九点开席，晚宴放哪？","I'm Juno, stage director: dinner's at nine, where do we hold it?")]]
   .concat(s.f.override?[[N,L("控制台上，红字还亮着：安全锁已解除。","On the console, the red line still glows: SAFETY OVERRIDE.")]]:[]))
   .concat(has(s,"m1")&&!s.f.override?[["crane",L("百叶窗再卡住，就用你的钥匙。","If the shutters stick, use your key.")],
    [N,L("你想起录音：别让他劝你用那把钥匙。","You hear the tape again: don't let him talk you into the key.")]]:
    has(s,"m1")?[[N,L("录音让你别听他的，可红字说你已经用了钥匙。","The tape said not to listen to him, but the red line says you already used the key.")]]:
    s.f.lobby||s.f.sorry?[]:[["crane",L("晚宴放在地球穹顶吧，香槟我请。","The gala goes in the Earth Dome, surely, champagne on me.")]])
   .concat(s.f.lobby?[["juno",L("克兰跟客人都说了地球穹顶，没地球他们不下去。","Crane promised every guest the Earth Dome. Without Earth, they won't go down.")]]:[]),
  choices:[
   {t:s=>s.f.lobby?L("就按克兰说的，地球穹顶 · 有风景，但在玻璃下","As Crane said: the Earth Dome · a view, but under glass"):L("地球穹顶 · 有风景，但在玻璃下","The Earth Dome · a view, but under glass"),do:s=>{s.f.venue="dome"},
    res:[["juno",L("好嘞，四十把椅子，一整颗地球。","Done: forty chairs, one whole planet.")],[N,L("克兰举起杯子，冲你点点头。","Crane raises his glass to you.")]]},
   {t:L("岩层下的宴会厅 · 安全，但没有风景","The ballroom, under the rock · safe, but no view"),if:s=>!s.f.lobby,do:s=>{s.f.venue="ball"},
    res:[["kiki",L("没有地球？我十万粉丝怎么办？","No Earth? What about my hundred thousand followers?")]]},
   {t:L("宴会厅，请艾拉直播地球 · 安全，也有风景","The ballroom, with Ella streaming Earth · safe, and a view"),if:s=>s.f.ella,do:s=>{s.f.venue="ball";s.f.stream=true},
    res:[["ella",L("直播地球？给我五分钟。","Stream Earth live? Give me five minutes.")],["juno",L("天花板就是穹顶。我喜欢。","The ceiling becomes the dome. I love it.")]]},
   {t:L("先去向艾拉道歉 · 她也许能帮你","First, apologise to Ella · she may help"),if:s=>s.f.hurt&&!s.f.sorry,do:s=>{s.f.sorry=true;s.f.ella=true},clue:"c5",go:"gala",
    res:[["ella",L("……好吧。你来看看这个。","…Fine. Come and look at this.")],[N,L("望远镜里，一小团模糊的东西在星星之间移动。它比下午更近了。","In the eyepiece, a faint smudge creeps between the stars, closer than this afternoon.")],["fx",L("艾拉记住了","Ella will remember that.")]]},
   {t:L("宴会厅，给客人放玛戈的录音 · 安全，但没有风景","The ballroom, playing Margot's tape · safe, but no view"),ev:"tape",if:s=>s.f.lobby&&has(s,"m1"),do:s=>{s.f.venue="ball"},
    res:[[N,L("你放了录音。客人们安静下来，一个个走下楼梯。","You play the tape. The guests go quiet, then head for the stairs.")],["crane",L("……感人。","…Touching.")]]}],
  next:"nine"},
 nine:{place:"ballroom",time:"21:00",act:3,
  lines:s=>[[N,L("九点整，岩层上方闷闷噼啪响，宴会厅的灯晃了晃。","Nine sharp. A muffled pattering through the rock; the ballroom lights flicker.")]]
    .concat(s.f.stream?[[N,L("天花板上，艾拉的直播里，地球正缓缓升起。然后，几百道流星划过地球。","On the ceiling, in Ella's stream, Earth is rising. Then hundreds of shooting stars cross it.")],
      [N,L("全场安静了三秒，然后欢呼起来。","The room goes silent for three seconds, then erupts in cheers.")],["kiki",L("这是我拍过最好的视频。","This is the best thing I've ever filmed.")]]:
     [["kiki",L("外面怎么了？我什么都拍不到！","What's happening out there? I can't film anything!")]])
    .concat(s.f.override?[["hale",L("穹顶报警：玻璃裂了。百叶窗卡在开着的位置，关不下来。还好里面没人。","Dome alarm: the glass has cracked. The shutters are locked open. Thank goodness it's empty.")]]:[])
    .concat([[N,L("克兰看了一眼天花板。他的酒一口没动。","Crane glances at the ceiling. He hasn't touched his drink.")]]),
  next:"duel1"},
 crack:{place:"dome",time:s=>s.f.late?"21:02":"21:00",act:3,timer:10,timeout:-1,
  res_timeout:s=>{s.f.released=true;s.f.bellSaved=true;return [[N,L("你僵住了。","You freeze.")],
   [N,L("贝尔太太穿过人群，按开墙上那块暗板，扳下开关。百叶窗「哐」地落下，裂纹停在半路。","Mrs. Bell crosses the room, presses the blank panel and throws the switch. The shutters CLANG down and the crack stops halfway.")],
   ["bell",L("钥匙是用来开门的，孩子。","Keys are for doors, dear.")]]},
  lines:s=>[s.f.late?[N,L("玻璃上再也没有遮挡。那阵碎石打鼓似的噼啪声，直接砸在了玻璃上。","Nothing covers the glass now. The gravel-on-a-drum pattering beats straight on the glass.")]:[N,L("九点整，头顶噼啪作响，像有人往玻璃上撒米。","Nine sharp: overhead, a pattering, like rice thrown on glass.")],
   [N,L("一道细纹，慢慢爬过穹顶。","A hairline crack creeps across the dome.")],[N,L("克兰悄悄往出口退了一步。","Crane quietly steps toward the exit.")],
   ["bell",L("是尘埃流，孩子，钥匙！","It's a dust swarm, dear: the key!")]],
  choices:[
   {t:L("松开金钥匙，让百叶窗落下","Release the golden key and let the shutters fall"),do:s=>{s.f.override=true;s.f.released=true},
    res:[[N,L("哐——百叶窗落下，裂纹停在半路。没人受伤，可每个人都看见了。","CLANG: the shutters fall and the crack stops halfway. Nobody's hurt, but everyone saw it.")]]},
   {t:L("所有人，去岩层下的宴会厅！","Everyone, down to the ballroom!"),do:s=>{s.f.evac=true},
    res:[[N,L("警报响起。四十位客人在低重力里飘下楼梯。门刚关上，头顶的裂纹就爬满了整块玻璃。","Alarms. Forty guests float down the stairs in low gravity. The door shuts just as the crack spreads across the whole pane.")],
     [N,L("没人受伤。甜点在岩层下照常上桌。","Nobody's hurt. Dessert is served under the rock as planned.")]]},
   {t:L("太美了，让大家看流星","It's beautiful. Let them watch."),do:s=>{s.f.incident=true;s.f.watched=true},
    res:[[N,L("流星一颗颗划过地球。然后，一块玻璃裂开，空气嘶嘶作响……","Meteors streak past the Earth. Then a pane splits and the air begins to hiss…")],
     [N,L("大家逃进了宴会厅。没人受伤，但穹顶毁了。","Everyone makes it to the ballroom. Nobody's hurt, but the dome is wrecked.")]]}],
  next:"duel1"},
 duel1:duel(1),duel2:duel(2),duel3:duel(3),
 caught:{place:"lobbyNight",time:s=>s.f.r3?"22:30":"22:10",act:4,
  // Reversal 2, every night: the 05:40 line from the arrivals board. He knew of the dust since dawn and hid it; the rider needs proof, and now there is some.
  lines:s=>[[N,L("克兰放下了杯子。","Crane sets down his glass.")],["crane",L("……这下面，真的有很多氦-3。","…There really is a lot of helium-3 down there.")],helpLine(s),BOARD,knewLine(s),["hale",L("隐瞒要有证据，先生，现在有了。","Hiding it needs proof, sir. Now there is some.")],["hale",L("月球管理局的人在路上了，先生。","The Lunar Authority is on its way, sir.")]],
  next:s=>bellReady(s)?"bell":"end"},
 walks:{place:"lobbyNight",time:s=>s.f.r3?"22:30":"22:10",act:4,
  // Rule H1: the first line says why he walks, with the true score.
  lines:s=>[(()=>{const h=Math.min(s.hits,need(s)),n=need(s);return ["fx",s.f.backed?[`你放过了他。进展 ${h} / ${n}。`,`You let him go. Progress ${h} / ${n}.`]:[`他走了。进展 ${h} / ${n}：还差 ${n-h} 样。`,`He walks. Progress ${h} / ${n}: ${n-h} short.`]]})(),["crane",L("晚安。明天见——在我的酒店，或者你的。","Good night. See you tomorrow—in my hotel, or yours.")],helpLine(s),BOARD,
   [N,L("他天亮就到了，一早就知道，只是今晚你还证明不了。","He was here by dawn and knew all along; tonight you just can't prove it.")],(has(s,"c2")?[N,L("他飘回九号套房。那间没有窗的房间。","He floats off to Suite 9. The room with no window.")]:[N,L("他飘回自己的套房。","He floats off to his suite.")])],
  next:s=>bellReady(s)?"bell":"end"},
 bell:{place:"lobbyNight",time:s=>s.f.r3?"22:45":"22:30",act:4,
  lines:s=>[[N,L("贝尔太太坐在吧台，点了「老样子」。酒保居然知道是什么。","Mrs. Bell sits at the bar and orders “the usual”. The barman somehow knows what that is.")]]
   .concat(s.runs&&has(s,"s1")?[["bell",L("你今晚进了九号套房。玛戈当年也会这么干。","You went into Suite 9 tonight. Margot would have done the same.")]]:[]),
  choices:[
   {t:L("问她：您到底是谁？","Ask her: who are you, really?"),do:s=>{s.secret=true},
    res:s=>[["bell",L("玛戈的老搭档——这座穹顶是我们俩一起造的。还有，今晚的匿名点评人。","Margot's old crewmate. We built this dome together. And tonight's anonymous critic.")],
     ["hale",L("我是在她们俩的工地上长大的，她们一直叫我泰迪。","I grew up on their building site. They always called me Teddy.")],
     ["hale",L("我答应过玛戈女士，不说点评人是谁。","I promised Ms. Margot I'd never say who the critic was.")],
     ["bell",L("玛戈是故意去坐土星游轮的，就想看你一个人撑过今晚。","Margot took that Saturn cruise on purpose, to see you get through tonight alone.")],
     ["bell",L("她让我来看看，你会不会去拦那些窗户。","She asked me to see whether you'd let the windows be.")],
     has(s,"m1")?["bell",L("录音你听完了？那你知道她怕的是什么。","You heard the whole tape? Then you know what she was afraid of.")]:["bell",L("那段录音？她后半句是：「别让他劝你用那把钥匙。」","That recording? The rest of it was: “Don't let him talk you into that key.”")]].concat(s.f.bellSaved?
     [["bell",L("今晚，开关是我替你扳的。玛戈会知道你僵住了。","Tonight I threw the switch for you. Margot will hear that you froze.")],
      [N,L("她递给你一张土星的明信片：「下次，别拦着窗户。——M」","She hands you a postcard from Saturn: “Next time, let the windows be. — M.”")]]:s.f.override?
     [["bell",L("你拦了，用钥匙把它们撬开了。可最后，你还是让每个人平安回了房间。","You didn't. You forced them open with the key. But in the end you got everyone safely to bed.")],
      [N,L("她递给你一张土星的明信片：「下次，别拦着窗户。——M」","She hands you a postcard from Saturn: “Next time, let the windows be. — M.”")]]:
     s.f.dark||s.f.panic?[["bell",L("你没拦着窗户。可黑下来的时候，你把客人丢给了泰迪。","You let the windows be. But when the dark came, you left the guests to Teddy.")],
      [N,L("她递给你一张土星的明信片：「下次，跟客人说说话。——M」","She hands you a postcard from Saturn: “Next time, talk to your guests. — M.”")]]:
     [["bell",L("你没有。","You did.")],[N,L("她递给你第二把金钥匙，还有一张土星的明信片。「干得好，孩子。——M」","She hands you a second golden key and a postcard from Saturn. “Well done, kid. — M.”")]])},
   {t:L("让她安静地喝完","Let her finish her drink in peace"),res:[["bell",L("好孩子。","Good kid.")]]}],
  next:"end"},
 end:{place:"ballroom",time:"23:00",act:4,kind:"end"}
};
// Two Bell setups reach every player (the shuttle and the lobby panel); the third must be found on the screen or in the office.
const ellaOn=s=>!!s.f.ella;
const bellReady=s=>!s.f.incident&&["b1","b2","b3","b4"].filter(c=>has(s,c)).length>=3;
// After choosing a venue, 21:00 depends on that choice and on whether the key still holds the shutters open.
SCENES.gala.next=s=>s.f.venue==="dome"?(s.f.override?"crack":"hold"):"nine";
SCENES.nine.next="flicker";
// 21:00 in the shut Dome, without the key: the pattering grows, a guest wants to go below, and Crane offers the key once more.
SCENES.hold={place:"domeShut",time:"21:00",act:3,timer:10,timeout:-1,
 lines:s=>[[N,L("九点整，百叶窗「哐」地落下，穹顶一片漆黑。","Nine sharp: CLANG—the shutters drop and the dome goes dark.")],["kiki",L("怎么黑了？！","Why is it dark?!")],
  [N,L("头顶传来密密的噼啪声，像碎石落在鼓面上。声音越来越密。黑暗里，有只杯子倒了。","Overhead, a dense pattering, like gravel on a drum. It keeps growing. Somewhere in the dark, a glass tips over.")],
  [N,L("一位老先生抓住你的袖子：「我们能下楼吗？到岩层下面去？」","An old man grips your sleeve: “Can we go downstairs? Under the rock?”")],
  ["crane",L("用钥匙。四十位客人飞来看地球，你却把他们关在柜子里。","Use the key. Forty guests flew here for Earth and you've put them in a cupboard.")],
  [N,L("字条说：替我照顾好客人。","The note said: look after my guests.")]].concat(has(s,"m1")&&!s.f.override?[[N,L("还有录音的后半句：别让他劝你用那把钥匙。","And the rest of the tape: don't let him talk you into the key.")]]:[]),
 choices:[
  {t:L("稳住。谁也别碰百叶窗。","Hold steady. Nobody touches the shutters."),ev:"hold",do:s=>{s.f.held=true},
   res:[[N,L("你稳住声音，聊起了甜点。噼啪声越来越密，到了顶，又慢慢稀了。","You keep your voice level and talk about dessert. The pattering thickens, peaks, and thins.")],
    [N,L("九点二十，百叶窗自己升了起来。地球挂在那里，最后一点尘埃在它前面闪着光。","At 21:20 the shutters lift by themselves. Earth hangs there, the last of the dust glittering across it.")],
    ["kiki",L("好吧。这个我要发。","Okay. THAT I'm posting.")],[N,L("你看见克兰的脸垮了一下，像刚赌输了一把。","You catch Crane's face fall, like a man who just lost a bet.")]]},
  {t:L("带所有人下到岩层下面去","Take everyone down under the rock"),ev:"below",do:s=>{s.f.below=true},
   res:[[N,L("海尔领着客人两两下楼。没人受伤。","Hale leads the guests down the stairs, two by two. Nobody is hurt.")],
    [N,L("甜点在五十米岩层下上桌。今晚，没人看见地球。","Dessert is served under fifty metres of rock. Nobody sees Earth tonight.")]]},
  {t:L("照克兰说的，用金钥匙打开","Do as Crane says: open them with the key"),ev:"key",do:s=>{s.f.override=true;s.f.late=true},go:"crack",
   res:[[N,L("你转动钥匙。百叶窗嘎嘎升起，外面是满天尘埃。","You turn the key. The shutters grind up into a sky full of dust.")],["crane",L("这就对了。风景有了。","There. Now they have their view.")]]}],
 res_timeout:s=>{s.f.dark=true;return [[N,L("你没出声。客人们在黑暗里摸向楼梯。有人在台阶上绊了一下，海尔一把扶住了她。","You say nothing. Guests feel their way to the stairs in the dark. A woman stumbles on the steps and Hale catches her.")],
  [N,L("九点二十，百叶窗自己升起时，穹顶里已经没人了。","When the shutters lift by themselves at 21:20, the dome is empty.")]]},
 next:"duel1"};
SCENES.flicker={place:"blackout",time:"21:05",act:3,timer:12,timeout:-1,
 lines:[[N,L("岩层闷闷一震，灯全灭了。黑暗里，有人倒抽一口气。","A dull thud through the rock, and every light goes out. In the dark, someone gasps.")],
  [N,L("应急灯亮起时，你看见克兰正悄悄往门口挪。","When the emergency lights come up, you see Crane edging toward the door.")]],
 choices:[
  {t:L("站上椅子，稳住大家 · 护住：客人","Calm the room · protects: the guests"),do:s=>{s.f.calm=true},
   res:[[N,L("你站上椅子：「我们头顶有五十米岩石，很安全。」","You climb onto a chair: “There's fifty metres of rock above us. We're safe.”")],[N,L("四十张脸转向你。有人笑了，有人鼓掌。琪琪把镜头对准了你。","Forty faces turn to you. Someone laughs, someone claps. Kiki turns her camera on you.")]]},
  {t:L("跟上克兰 · 护住：证据（客人会慌）","Follow Crane · protects: evidence (guests panic)"),do:s=>{s.f.panic=true;s.f.left=true},clue:"c3",
   res:s=>[[N,L("走廊里，克兰腋下夹着一副防尘面罩，正往脸上戴。看见你，他停住了。","In the corridor, Crane has a dust visor under his arm. He is pulling it on. He sees you and stops.")],["crane",L("……月球上，小心点总没错。","…One can't be too careful on the Moon.")],
    [N,L("身后的宴会厅里，有人开始尖叫。","Behind you, in the ballroom, someone starts to scream.")]]}],
 res_timeout:s=>{s.f.panic=true;return [[N,L("你还没开口，一位客人就尖叫着冲向门口。琪琪全拍下来了。","Before you can speak, a guest screams and bolts for the door. Kiki films all of it.")]]},
 next:"duel1"};

const ENDINGS=[
 {id:"five",stars:5,t:L("岩层下的五颗星","Five Stars Under the Rock"),hint:L("让艾拉站在你这边，把她的地球直播搬进宴会厅。稳住客人，再当场揭穿克兰的谎话。","Keep Ella on your side and put her Earth stream in the ballroom. Keep the guests calm, then catch Crane in a lie.")},
 {id:"quiet",stars:4,t:L("安静的一夜","A Quiet Night"),hint:L("拆穿克兰，但这一夜还不够完美。","Catch Crane, but the night isn't perfect.")},
 {id:"saved",stars:3,t:L("暂时平安","Saved, For Now"),hint:L("所有人都平安，克兰全身而退。","Everyone's safe. Crane walks.")},
 {id:"reopen",stars:3,t:L("重新开业","Grand Re-opening"),hint:L("穹顶裂了，真相没藏住。","The dome cracks. So does the cover-up.")},
 {id:"mine",stars:1,t:L("氦-3 矿场","The Helium Mine"),hint:L("信错了人。","Trust the wrong man.")}];
const SECRET={id:"bell",t:L("玛戈的老搭档","Margot's Crewmate"),hint:L("贝尔太太好像认识这里的每个人。","Mrs. Bell seems to know everyone here.")};
// Five stars is earned, not handed out: the guests saw the meteors safely and you caught Crane lying, without a flop in front of the critic.
// Rule J1: the first night cannot be lost. A night-1 incident ends in A Quiet Night (the epilogue says why); the Mine opens from night 2.
function ending(s){const inc=!!s.f.incident,ex=!!s.exposed;return inc?(ex?"reopen":s.runs?"mine":"quiet"):ex?(s.f.stream&&s.f.called&&!s.f.flop&&!s.f.panic?"five":"quiet"):"saved"}
function epilogue(s,id){const out=[];
 // Rule J1/H1: why a first-night incident does not cost the hotel, in one line.
 if(id==="quiet"&&s.f.incident&&!s.exposed&&!s.runs)out.push(L("穹顶碎了，按第七条酒店该归克兰。开业第一晚，管理局只记一次警告。下次不会了。","The dome cracked: by Clause 7 the hotel is Crane's. On opening night the Authority logs only a warning. Next time it won't."));
 if(id==="five")out.push(L("克兰被带走时，宴会厅还在为天花板上的流星鼓掌。","Crane is led away. The ballroom is still applauding the shooting stars on the ceiling."),
  s.f.hurt?L("艾拉说：「你冤枉过我，后来又道了歉。这比从来没冤枉过还难。」","Ella says: “You accused me, then you said sorry. That's harder than never accusing.”"):L("艾拉说：「你没怪我。你问了我。」","Ella says: “You didn't blame me. You asked.”"),L("次日点评只有一句：「月球上最安全、最美的一夜。」","Next day's review is one line: “The safest, loveliest night on the Moon.”"));
 // A quiet night reads differently depending on where the guests were and whether the key held the glass open.
 if(id==="quiet"){out.push(L("危险过去了，克兰也完了。","The danger passed, and Crane is finished."));
  if(s.f.stream&&s.f.left)out.push(L("点评只给了四颗星：「流星很美。可灯一灭，老板丢下一屋子客人走了。」","The review gives four stars: “Lovely meteors. But when the lights went out, the owner left a room full of guests.”"));
  else if(s.f.stream&&s.f.panic)out.push(L("点评只给了四颗星：「流星很美。可灯一灭，老板愣住了，有位客人尖叫着跑了出去。」","The review gives four stars: “Lovely meteors. But when the lights went out, the owner froze and a guest ran screaming.”"));
  else if(s.f.stream&&!s.f.called)out.push(L("点评只给了四颗星：「流星很美。可老板没能当场揭穿那个人的谎。」","The review gives four stars: “Lovely meteors. But the owner never caught that man in his lie.”"));
  else if(s.f.stream)out.push(L("点评只给了四颗星：「流星很美。老板却跟一个骗子讲起了会说话的窗户。」","The review gives four stars: “Lovely meteors. But the owner told a liar about talking windows.”"));
  else if(s.f.venue==="dome"&&s.f.evac)out.push(s.f.late?L("客人们隔着尘埃看了两分钟地球。然后警报响起，他们下了楼。甜点是在岩层下吃完的。","The guests got two minutes of Earth through the dust. Then the alarms sounded and they went downstairs. They finished dessert under the rock."):L("客人们看了一小时的地球。然后警报响起，他们下了楼。甜点是在岩层下吃完的。","The guests watched Earth for an hour. Then the alarms sounded and they went downstairs. They finished dessert under the rock."));
  else if(s.f.venue==="dome"&&s.f.released)out.push(s.f.late?L("客人们隔着尘埃看了两分钟地球，然后就是那道裂纹。第二天的点评写着：「风景五星，惊吓也是。」","The guests got two minutes of Earth through the dust, then the crack. Next day's review: “Five-star view. Five-star fright.”"):L("客人们看了一小时的地球，直到那道裂纹。第二天的点评写着：「风景五星，惊吓也是。」","The guests watched Earth for an hour, until the crack. Next day's review: “Five-star view. Five-star fright.”"));
  else if(s.f.held)out.push(L("百叶窗撑住了。九点二十，它们自己升了起来。客人们到底还是看见了地球。","The shutters held. At 21:20 they lifted by themselves, and the guests got their Earth after all."));
  else if(s.f.below)out.push(L("岩层下，所有人都很安全。可客人们只记得一场没看见风景的晚宴。","Everyone was safe under the rock. But the guests only remember a gala with no view."));
  else if(s.f.dark)out.push(L("客人们记得的，是在黑暗里摸着楼梯往下走。老板一句话也没说。","What the guests remember is feeling their way down the stairs in the dark. The owner never said a word."));
  else if(s.f.left)out.push(L("点评只给了四颗星：「没有窗的晚宴。灯一灭，老板丢下一屋子客人走了。」","The review gives four stars: “A gala with no windows. When the lights went out, the owner left a room full of guests.”"));
  else if(s.f.panic)out.push(L("点评只给了四颗星：「没有窗的晚宴。灯一灭，老板愣住了，有位客人尖叫着跑了出去。」","The review gives four stars: “A gala with no windows. When the lights went out, the owner froze and a guest ran screaming.”"));
  else out.push(L("可客人们只记得一场没有窗的晚宴。琪琪在直播里叹了一晚上气。","But the guests only remember a gala with no windows. Kiki sighed on stream all night."));
  if(ellaOn(s)&&!s.f.override)out.push(s.f.left?(s.f.stream?L("艾拉：「你去追克兰的时候，直播是我一个人撑着的。下次，留下来看星星。」","Ella: “When you ran after Crane, I kept the stream going on my own. Next time, stay for the stars.”"):
    L("艾拉：「你去追克兰时，是我在跟客人讲岩层有多厚。下次，留下来。」","Ella: “You ran after Crane. I was the one telling the guests how thick the rock is. Next time, stay.”")):
   s.f.dark||s.f.panic?L("艾拉：「黑下来的时候，客人们需要有人说句话。下次，让那个人是你。」","Ella: “When the dark came, the guests needed someone to speak. Next time, let it be you.”"):
   s.f.hurt?L("艾拉：「你没去拦窗户。下次，别再冤枉我。」","Ella: “You let the windows be. Next time, don't blame me.”"):
   L("艾拉：「你没去拦窗户。你还问了我。」","Ella: “You let the windows be. And you asked me.”"));}
 if(id==="saved"&&s.f.held)out.push(L("百叶窗撑住了。九点二十，它们自己升了起来。客人们到底还是看见了地球。","The shutters held. At 21:20 they lifted by themselves, and the guests got their Earth after all."));
 if(id==="saved"&&s.f.below)out.push(L("你把客人带到了岩层下面。安全，只是今晚没人看见地球。","You took the guests under the rock. Safe, though nobody saw Earth tonight."));
 if(id==="saved"&&s.f.dark)out.push(L("在漆黑的穹顶里，你一句话也没说。是海尔把客人领下了楼。","In the dark dome you said nothing. Hale got the guests down the stairs."));
 if(id!=="quiet"&&s.f.left)out.push(L("灯灭的时候，你丢下一屋子客人去追克兰。琪琪全拍下来了。","In the blackout you left a room full of guests to chase Crane. Kiki filmed all of it."));
 if(id!=="quiet"&&s.f.panic&&!s.f.left)out.push(L("灯灭的时候，你愣住了，有位客人尖叫着跑了出去。琪琪全拍下来了。","When the lights went out, you froze and a guest ran screaming. Kiki filmed all of it."));
 if(id==="saved"&&s.f.called)out.push(L("你当场戳穿了他一句谎，海尔也听见了。可你动过金钥匙，光这一句谎还不够。","You caught him in a lie, and Hale heard it. But after you'd used the key, one lie wasn't enough."));
 if(id==="saved")out.push(L("没人受伤。次日早餐时，克兰隔着桌子冲你举杯：「下个月见。」","Nobody was hurt. Next morning Crane raises his coffee across the breakfast room: “See you next month.”"),
  s.f.override?L("他还拿着那份合同，和一张穹顶裂纹的照片。他的律师说那是事故，你的律师说那是有惊无险。法庭见。","He still holds the contract, and a photo of the crack. His lawyers say incident; yours say near miss. See you in court."):L("他还拿着那份合同。","He still holds the contract."));
 if(id==="reopen")out.push(s.f.watched?L("穹顶碎了，客人吓坏了——可克兰的记录也曝光了。明知危险而隐瞒，合同作废。","The dome shattered and the guests were terrified—but Crane's log came out. Hiding a known danger voids the contract."):
  L("穹顶裂了，客人吓坏了——可克兰的记录也曝光了。明知危险而隐瞒，合同作废。","The dome cracked and the guests were terrified—but Crane's log came out. Hiding a known danger voids the contract."),
  L("一个月后，月球第一家五星级酒店，重新开业。","A month later, the Moon's first five-star hotel opens again."));
 // Margot's unfinished sentence, answered by what you did with the key.
 out.push(s.f.override?L("玛戈怕的，就是那把金钥匙。他劝你用，你用了。","What Margot feared was the golden key. He talked you into using it."):
  L("玛戈怕的，就是那把金钥匙。它在你口袋里待了一整夜，一次也没用。","What Margot feared was the golden key. It stayed in your pocket all night, unused."));
 if(s.f.backed)out.push(L("你在最后一轮松了口。克兰走的时候，冲你眨了眨眼。","You let it go in the last round. Crane winks at you on his way out."));
 if(s.f.bellSaved)out.push(L("那道裂纹停在半路，是因为贝尔太太扳下了开关。不是你。","The crack stopped halfway because Mrs. Bell threw the switch. Not you."));
 if(s.f.watched)out.push(L("你让他们看了流星。那确实很美，直到它不美了。","You let them watch the meteors. It was beautiful, until it wasn't."));
 if(s.runs&&has(s,"s1")&&s.exposed)out.push(L("这一次，你知道该去哪儿找。克兰的平板现在锁在月球管理局的证物柜里。","This time you knew where to look. Crane's tablet now sits in a Lunar Authority evidence locker."));
 if(id==="mine")out.push(L("第七条生效。三个月后，穹顶下传来钻机的声音。","Clause 7 stands. Three months later, drills hum under the dome."),
  L("你现在是矿区礼品店的经理。生意……还行。","You now manage the mine's gift shop. Business is… fine."));
 if(s.f.override&&!s.f.released&&id!=="mine")out.push(L("从那以后，你再也没用金钥匙去解除安全锁。","You never used the golden key on a safety lock again."));
 return out}
// The free version's nine Moon endings live on as the morning-after postcard of the route you played.
function postcard(s,id){const P=(zh,en,lz,le)=>({t:L(zh,en),d:L(lz,le)});
 if(id==="five")return s.f.hurt?P("一本装得下银河的相册","A Photo Album Big Enough for the Galaxy","艾拉送你一本相册，第一页是天花板上的流星。","Ella gives you an album. Page one: the shooting stars on the ceiling."):
  P("月球观星台的第一场约会","The First Date in a Lunar Observatory","艾拉约你明天再去观星台。这次没有尘埃，只有星星。","Ella asks you back to the observatory tomorrow. No dust this time, just stars.");
 if(id==="quiet"&&!s.f.stream&&s.f.venue!=="dome"&&(s.f.left||s.f.panic))return P("月球最不正经的皇家舞会","The Moon's Most Ridiculous Royal Gala",s.f.left?"琪琪的视频里，大半是黑漆漆的宴会厅，和老板钻出门去追人的背影。播放量破了百万。":"琪琪的视频里，大半是黑漆漆的宴会厅，和灯灭后尖叫着往外跑的客人。播放量破了百万。",s.f.left?"Kiki's video is mostly a pitch-dark ballroom and the owner's back slipping out the door after someone. A million views by lunch.":"Kiki's video is mostly a pitch-dark ballroom and a guest running out screaming when the lights died. A million views by lunch.");
 if(id==="quiet"&&s.f.stream)return P("月球最不正经的皇家舞会","The Moon's Most Ridiculous Royal Gala",s.f.left?"琪琪的视频里，一半是天花板上的流星，一半是老板钻出门去追人。播放量破了百万。":s.f.panic?"琪琪的视频里，一半是天花板上的流星，一半是灯灭后尖叫着往外跑的客人。播放量破了百万。":"琪琪的视频里，一半是天花板上的流星，一半是你跟克兰在大堂里的那场对质。播放量破了百万。",s.f.left?"Kiki's video is half shooting stars on the ceiling, half the owner slipping out the door after someone. A million views by lunch.":s.f.panic?"Kiki's video is half shooting stars on the ceiling, half a guest running out screaming when the lights died. A million views by lunch.":"Kiki's video is half shooting stars on the ceiling, half your stand-off with Crane in the lobby. A million views by lunch.");
 if(id==="quiet")return s.f.venue!=="dome"?P("月球最不正经的皇家舞会","The Moon's Most Ridiculous Royal Gala","琪琪把没有窗的晚宴剪成了一支搞笑视频，播放量破了百万。","Kiki cuts the windowless gala into a comedy clip. A million views by lunch."):
  s.f.released?P("银河巡回舞会，从月球启航","The Galaxy's Traveling Gala Begins","那道裂纹成了酒店的标志。客人说这是全宇宙最惊险的舞会。","The crack becomes the hotel's logo. Guests call it the most thrilling gala in the galaxy."):
  P("窗户先知道","The Windows Knew First","第二天，你把玛戈的字条裱在穹顶控制台上方，下面添了一行自己的字：「窗户关上，就让它关着。」","Next morning you frame Margot's note above the Dome console, and add a line of your own beneath it: “If the windows close, let them.”");
 if(id==="saved")return P("地球是你的卧室夜灯","Earth as Your Bedroom Night-Light","第二天早上，你在套房里看了一整场地球日出。走廊对面，九号套房没有窗。","Next morning you watch a whole Earthrise from your suite. Across the hall, Suite 9 has no window.");
 if(id==="reopen")return P("拥有一片永远温暖的月球海滩","A Forever-Warm Beach on the Moon",s.f.watched?"重建时，碎掉的穹顶改成了一片室内海滩。新玻璃，厚了三倍。":"重建时，裂开的穹顶改成了一片室内海滩。新玻璃，厚了三倍。",s.f.watched?"In the rebuild, the shattered dome becomes an indoor beach. New glass, three times thicker.":"In the rebuild, the cracked dome becomes an indoor beach. New glass, three times thicker.");
 return P("全宇宙最轻飘飘的泡泡派对","The Floatiest Bubble Party in the Universe","礼品店卖得最好的是泡泡机。至少，客人们还在笑。","The gift shop's best seller is a bubble machine. At least the guests are still laughing.")}
// One line on the end screen that points at something this run left untouched.
function tease(s){
 if(!s.f.ella&&!s.f.hurt)return L("17:00，艾拉一直在对着望远镜嘀咕。没人问过她看见了什么。","At 17:00 Ella was muttering into her telescope. Nobody asked what she saw.");
 if(s.f.hurt&&!s.f.sorry)return L("艾拉锁上门之前，好像想给你看什么。","Before Ella locked the door, she seemed to want to show you something.");
 if(s.exposed&&!s.f.called)return L("22:00，克兰撒了一个谎。一条线索就能当场戳穿它。","At 22:00 Crane told one lie. A single clue could have broken it on the spot.");
 if(!has(s,"c8"))return L("玛戈在办公室里留下的，不只是一张字条。","Margot left more than a note in her office.");
 if(!has(s,"m1"))return L("玛戈桌上的录音机还在闪。那段录音，也许不止半句。","The recorder on Margot's desk was still blinking. Maybe there was more on that tape.");
 if(s.runs&&!has(s,"s1"))return L("九号套房还在等你。克兰的床头，有东西亮着。","Suite 9 is still waiting. Something glows by Crane's bed.");
 if(s.runs&&!s.secret)return L("贝尔太太好像认识这里的每个人。下次，问问她是谁。","Mrs. Bell seems to know everyone here. Next time, ask her who she is.");
 if(!s.runs)return L("下一次，你也许有理由用金钥匙打开九号套房。","Next time, you may have good cause to use the key on Suite 9.");
 return null}
// Shown after every ending, so a player who never caught Crane still learns the truth, and sees which clues pointed to it.
const TRUTH=[
 [L("一股彗星尘埃流，九点整扫过酒店。玻璃穹顶会裂，岩层下的宴会厅不会。","A comet-dust swarm crossed the hotel at nine. The glass dome could crack; the ballroom under the rock could not."),"c7"],
 [L("克兰的卫星早上五点半就看见了它，却什么都没发布。六点起，它又「维护」到十点。所以预报一直是「晴」。","Crane's satellite saw it at 05:30 a.m. and published nothing; from six it was “in maintenance” until ten. So the forecast stayed “clear”."),"c4"],
 [L("五点半，卫星看见尘埃流。五点四十，克兰带着防尘面罩到港，比客人早了十四个小时。他是最早知道的人。","At 05:30 his satellite saw the swarm. At 05:40 Crane docked with a dust visor in his bag, fourteen hours before the guests. He was the first to know."),"c3"],
 [L("05:31，克兰回了自己卫星一句：「压着。不发公告。」","At 05:31 Crane answered his own satellite: “HOLD. NO PUBLIC WARNING.”"),"s1"],
 [L("第七条：出一次安全事故，酒店就归他。附则说隐瞒危险合同作废，可得有人证明。他以为没人证明得了，只要你亲手打开玻璃，事故就算你的。","Clause 7: one safety incident and the hotel was his. The rider voids it for hiding a danger, but only if proven. He thought nobody could prove it: if you opened the glass yourself, the incident was yours."),"c6"],
 [L("所以他订了唯一没有窗的房间：九号套房。","So he booked the only room with no window: Suite 9."),"c2"],
 [L("下午五点，第一批尘埃落下。玛戈的传感器关上了百叶窗。尘埃过去，窗又自己打开。那不是破坏，是酒店在保护你。九点，主流到了。","At five the first dust fell and Margot's sensors shut the windows. When it passed, they opened again. Not sabotage: the hotel protecting you. At nine the main swarm arrived."),"c8"],
 [s=>s.f.ella?L("克兰说是艾拉干的，劝你用金钥匙打开它们。艾拉一直看着那团尘埃，而你问了她。","Crane blamed Ella and urged you to use the golden key. Ella had been watching the dust all along, and you asked her."):L("克兰说是艾拉干的，劝你用金钥匙打开它们。艾拉一直看着那团尘埃，只是没人问她。","Crane blamed Ella and urged you to use the golden key. Ella had been watching the dust all along; nobody asked her."),"c5"],
 [L("玛戈不知道尘埃流，但她了解克兰的老手段。让新主人自己用钥匙解除安全锁，出了事，责任在你。","Margot didn't know about the swarm, but she knew Crane's habits. He gets the new owner to unlock the safety with the key. Then whatever happens is your doing."),"m1"],
 [L("「替我照顾好客人。」对玛戈来说，这也包括别去拦她的窗户。","“Look after my guests.” To Margot, that included leaving her windows alone."),"c1"],
 [L("艾拉 16:58 登录控制台，是去查船体传感器。她看见了尘埃。两分钟后，百叶窗自己关了。","Ella logged in at 16:58 to check the hull sensors. She had seen the dust. Two minutes later the shutters closed on their own."),"c9"]];
window.ELSEWHERE_LIVES=window.ELSEWHERE_LIVES||{};
window.ELSEWHERE_LIVES.moon={id:"moon",start:"wake",title:L("你是月球第一家五星级酒店的主人。今晚开业。","You own the Moon's first five-star hotel. It opens tonight."),
 kicker:L("平行人生 · 第一段","PARALLEL LIFE · ONE"),ui:{leave:L("离开 · 没看的不能留到下一处","Leave · unused looks don't carry over"),back:L("回大堂 →","Back to the lobby →"),onward:L("穿梭机到了 →","The shuttle is here →"),again:L("再过一次这一夜","Live this night again")},people:PEOPLE,cards:{crane:{at:"crane",d:L("握着你的贷款。","Holds your loan.")}},portraits:{hale:"portrait-hale",crane:"portrait-crane",ella:"portrait-ella"},clues:CLUES,scenes:SCENES,endings:ENDINGS,secret:SECRET,truth:TRUTH,postcard,ending,epilogue,
 places:{dock:L("码头","the dock"),screen:L("大堂屏幕","the lobby screen"),office:L("玛戈的办公室","Margot's office"),suite9:L("九号套房","Suite 9")},
 // Criterion 2: each place says what it holds before you go.
 placeHint:{dock:L("乘客和行李","passengers and luggage"),screen:L("天气和客人名单","weather and guest list"),office:L("玛戈的文件","Margot's papers"),suite9:L("克兰的房间","Crane's room")},placeIf:{suite9:s=>!!s.runs},clueIf:{s1:s=>!!s.runs},
 card:{tease:L("你接手了月球酒店，今晚开业。下午五点，所有百叶窗突然砸下。那个握着你贷款的人，笑着让你用金钥匙打开它们。","You take over a hotel on the Moon. It opens tonight. At five every shutter slams down. The man who holds your loan smiles and tells you to force them open."),
  tag:L("月球 · 悬疑","THE MOON · MYSTERY")},tease,
 lie1,lookCost:true,endNotes:s=>[].concat(s.f.called?[L("★ 当场拆穿","★ Called it")]:[]).concat(s.runs?[]:[L("下一次：九号套房能进了","Next time: Suite 9 opens")]),
 dark:["blackout"],art:{blackout:"moon-ballroom",suite9:"moon-suite9",suite:"moon-suite",dome:"moon-dome",domeShut:"moon-dome-shut",dock:"moon-dock",lobby:"moon-lobby",map:"moon-map",screen:"moon-screen",lobbyNight:"moon-lobby-night",office:"moon-office",ballroom:"moon-ballroom"},need};
})();
