// VIP Starbell morning letters (story build, final text read by 17 fresh readers): an unsigned letter, sealed with a little bell,
// waits under the garden bell rack one real morning at a time. L0 is read in the opening (npc-world); L1-L5 come on a later local
// date after their chapter ends, one a day, in order; L6 is opened in the story at F-05; after the ending the letters a fast player
// never got arrive late, one a day, then Luna's first signed letter (L7), then one letter from her each day.
// Letters never gate the story. Text through textContent only; the page turns on a tap (SBPace 0.5 s guard), never on a timer.
import {slotImage} from "./vip-art-slots.mjs?v=vip-letters-1";
const P=(zh,en)=>Object.freeze([zh,en]);
const TOMORROW=P("明天，还有一封。","There's another letter tomorrow.");
export const ENDING_SCENE="epilogue:E-03";
export const LETTERS=Object.freeze({
 L0:Object.freeze({id:"L0",seal:P("（信的末尾没有名字，只画了一只铃，画得大大的。）","(No name at the end. Just a bell, drawn big.)"),intro:P("花园的木铃架下压着一封信，没有署名。封口是一只小铃形状的蜡印，别着一根白羽毛。","Under the garden's wooden bell rack lies a letter with no name. Its seal is a wax bell, with a white feather tucked in."),
  pages:[[P("早上好。你大概什么都不记得了。没关系，我记得。比如你右耳后面那撮毛，一摸就痒。","Good morning. You probably remember nothing. That's all right. I remember. Like the tuft behind your right ear: touch it and it tickles.")],
   [P("别怕。今天会有猫来找你。她要是说自己只是路过，你就先信她吧。","Don't be scared. Someone will come for you today. If she says she's only passing through, believe her for now."),TOMORROW]]}),
 L1:Object.freeze({id:"L1",end:"harbor:H-05",next:"forest:R-04",pages:[[P("眠根林有只小园丁，话很多。你就多听她说一会儿。","In Rootsleep there's a little gardener who talks a lot. Listen to her a while.")],
   [P("到了眠根林，别踩那块苔藓。它叫小苔，心情不好会咬脚。","In Rootsleep, don't step on that moss. Its name is Mossy, and it bites when it's grumpy."),TOMORROW]]}),
 L2:Object.freeze({id:"L2",end:"forest:R-04",next:"forge:E-04",pages:[[P("千灯城的影子会跑。别急，影子总会认路回家。","In Lantern City the shadows run off. Don't worry. A shadow always finds its way home.")],
   [P("替我跟烬婆说一声：那年的灯火节，对不起，也谢谢。","Tell Ember for me: about that festival, I'm sorry, and thank you."),TOMORROW]]}),
 L3:Object.freeze({id:"L3",end:"forge:E-04",next:"sky:S-05",pages:[[P("云脊的风会骗猫。送信的小信差认得路，跟着他飞。","Skyspine's winds fool cats. The little courier knows the way. Fly after him.")],
   [P("他不知道，他送的每一封信，我都写了好久。","He doesn't know how long each letter he carries took me to write."),TOMORROW]]}),
 L4:Object.freeze({id:"L4",end:"sky:S-05",next:"library:M-05",pages:[[P("到了月镜书库，替我跟白笺道声谢。那年，她什么也没问。","At Moonmirror, thank Ivy for me. That year, she asked nothing.")],
   [P("借阅簿上有两个名字，都是画的，不是写的。","There are two names in the ledger. Both are drawn, not written."),TOMORROW]]}),
 L5:Object.freeze({id:"L5",end:"library:M-05",next:"starfall:F-05",pages:[[P("你现在知道是我了。……也就是你。","You know it's me now. …Which is you.")],
   [P("我知道她不会放弃。我拦不住她，就像她拦不住我。要是你醒了，一定是她把你拉出来的。别怪她瞒着你。","I knew she'd never give up. I can't stop her, any more than she can stop me. If you're awake, she's the one who pulled you out. Don't blame her for keeping quiet.")]]}),
 L6:Object.freeze({id:"L6",seal:P("（信的末尾，和每一封一样，只画了一只大大的铃。）","(At the end, like every one, just a big bell.)"),art:"starfall-empty-camp",pages:[[P("她不在你身边，大概是去做傻事了。我太了解她：她会想替你扛下来，就像我要替她扛一样。","If she isn't beside you, she's gone to do something foolish. I know her: she'll want to carry it for you, the way I'm about to carry it for her.")],
   [P("今晚我就要走进封印了。我没有问她，就替她选了。","Tonight I walk into the seal. I didn't ask her. I just chose for her.")],
   [P("我知道这样不对。所以今天，别让她一个人选。去把她带回家。","I know that was wrong. So today, don't let her choose alone. Go and bring her home.")]]}),
 L7:Object.freeze({id:"L7",luna:true,intro:P("铃架下又有一封信。没有羽毛，是有猫自己走来放下的。这一封的末尾，第一次写了名字。","Another letter under the bell rack. No feather: someone walked here and left it. At the bottom, for the first time, a name."),
  pages:[[P("今天写写那年的灯火节。烬婆头一回主持，影子全追着你的灯跑，满城一盏灯都点不着。你提着灯走了一整夜，影子跟着铃声，一只一只回了家。天亮时，烬婆给你端来一碗热汤。你没来得及道歉，也没来得及道谢，就被叫去了星铃。那句对不起和谢谢，你只好写进了信里。","Today, the lantern festival that year. It was Ember's first. Every shadow chased your lantern, and not one light in the city would stay lit. You walked all night with your lantern, and the shadows followed the bell home, one by one. At dawn Ember brought you a bowl of hot soup. Before you could say sorry, or thank her, the star bell called you away. So the sorry and the thank-you went into a letter."),P("烬婆总说，她欠你一句谢谢。其实那碗汤，早就还过了。","Ember always says she owes you a thank-you. That bowl of soup paid it long ago.")],
   [P("以后的信，换我来写。明天还有一封。","From now on, I'll write the letters. Another tomorrow.")]]})
});
export const LATE=P("这封信晚到了。远帆说，那几天你走得太快，他追不上。","This letter is late. Finn says you moved too fast those days; he couldn't catch up.");
// Scorer B: Finn is met in S-01 and shown as the courier in S-03; before S-03 is done (and before the ending) the late line names no one.
export const COURIER_SCENE="sky:S-03";
export const LATE_EARLY=P("这封信晚到了。送信的说，那几天你走得太快，他追不上。","This letter is late. The courier says you moved too fast those days; he couldn't catch up.");
export const SIGN=P("——暮铃","Luna");
// After L7: Luna writes the Echoes the player did not hear (first person), then the days since.
export const ECHO_LETTERS=Object.freeze({
 "first-bell":[[P("今天写写第一只铃。那年春天，我在旧铃房后面捡到一块碎铜，磨了三个晚上，磨成一只爪子大小的小铃。","Today, the first bell. That spring I found a scrap of bronze behind the old bell house and filed it for three nights into a bell no bigger than a paw.")],[P("我把它送给你。你摇了一下，我在屋顶上轻轻回了一声。我说：以后你摇，我就答。","I gave it to you. You shook it, and from the roof I rang back, softly. I said: you ring, and I'll answer.")]],
 "tide-promise":[[P("今天写写潮音洞。洞里的仿铃精什么都学，学铃也像，只是总比真的早一拍。你非要进去听，我在洞口急得直甩尾巴。","Today, the Tide Cave. The Mockingtongue copied everything, bells too, always a beat early. You insisted on going in. I paced the mouth of the cave, tail lashing.")],[P("我问你：真的那一声，你听得出来吗？你说：听得出来，真的那一声，总是你。后来我们说好，谁也不许自己进洞。","I asked if you could tell the real one. You said: I can. The real one is always you. Then we promised: nobody goes in alone.")]],
 "root-nap":[[P("今天写写根桥下的午睡。眠根林的根桥一天转三回，我们偏要睡在桥底下。桥转过来，把太阳挡住；转过去，又把太阳还回来。","Today, the nap under the root bridge. Rootsleep's bridges turn three times a day, and we insisted on sleeping right under one. It swung over and hid the sun, then swung back and gave it back.")],[P("「小曦，醒醒，桥要转了。」你说：「……再睡一圈。」那天以后，我学会了提前听出根桥要转，好让你多睡一会儿。","\"Sunny, wake up, the bridge is turning.\" You said: \"…one more turn.\" After that I learned to hear the bridge before it turned, so you could sleep a little longer.")]],
 "lantern-night":[[P("今天写写千灯夜。我们只买得起一盏灯，我把你的小铃系在灯柄上：灯一晃，我就知道你走到哪儿了。","Today, the night of a thousand lanterns. We could only afford one, so I tied your little bell to its handle: whenever it swung, I knew where you were.")],[P("你提着灯走在前面，我跟在后面数灯。你回头问：数到一千盏了吗？我说：还差你手里那盏。","You went ahead with the lantern, and I followed, counting lights. You looked back: a thousand yet? I said: just the one in your paw.")]],
 "two-cans":[[P("今天写写月牙岩上的两罐。你把两罐都护在怀里：一罐现在吃，一罐留着。我问留给什么时候，你说留给忙完的那天。","Today, the two cans on the crescent rock. You hugged both close: one now, one for later. I asked, later when? You said: the day we're done.")],[P("那天还没到，你就先走了。所以我一直多带一罐。现在不用留了，你吃吧。","You left before that day came. So I always carried an extra. No need to save it now. Eat.")]],
 "ledger-names":[[P("今天写写借阅簿。七个冬天前，我们去月镜书库借封印旧谱。借阅簿要签名，你不写字，画了一只铃。","Today, the ledger. Seven winters ago we went to Moonmirror for the old seal score. The ledger wanted a name; you wrote none and drew a bell.")],[P("我在旁边也画了一只，比你那只小一点。白笺只记下日期，什么也没问。你说：两只铃，就是我们两个的名字。","I drew one beside it, a little smaller. Ivy wrote the date and asked nothing. You said: two bells. That's both our names.")]],
 "star-night":[[P("今天写写坠星那晚。落星砸在星铃上，铃舌碎成两半，噬忆兽钻了出来，六座古铃一下子全哑了。","Today, the night the star fell. It struck the Star Bell, the tongue broke in two, the Devourer crawled out, and all six bells went quiet at once.")],[P("你走进星铃前回头说：给我留一罐最爱吃的，我会回来。封印合上以后，我在星铃下坐到了天亮。","Before you stepped into the Star Bell, you looked back: save me a can of my favourite, I'll be back. When the seal closed, I sat under the bell until dawn.")]],
 "bell-tongue":[[P("今天写写铃舌。两半铃舌，一半在你的小铃里，一半在我的铃坠里。走散的七年里，它们谁也没响。","Today, the bell tongue. Two halves: one in your little bell, one in my pendant. In seven years apart, neither rang.")],[P("直到那天在花园，你摇了一下，我的铃坠回了一声。一人一半，走散了也找得到。","Until that day in the garden: you shook yours, and my pendant answered. One half each, so we can always find each other.")]]
});
export const DAY_LETTERS=Object.freeze([
 [[P("今天去风铃镇看了阿婆的门铃。新铃锤挂得很稳，阿婆说，现在闭着眼睛也认得是她家。","I went to see Gran's doorbell in Windchime today. The new clapper hangs steady. She says she'd know it's her house with her eyes shut.")]],
 [[P("芽禾说小苔最近心情很好，一次脚都没咬。她让我告诉你：下次来，换你讲故事给她听。","Fern says Mossy is in a good mood lately and hasn't bitten anyone. She says: next time, you tell her a story.")]],
 [[P("小栗又做了一盏更歪的灯，说要送给你。我说你会喜欢的。歪的才好认。","Pip made an even more crooked lantern and says it's for you. I said you'd love it. Crooked is easy to spot.")]],
 [[P("远帆今天来花园送了一根新羽毛。他说这条航线他还想飞，就算没有信要送。","Finn brought a new feather to the garden today. He says he wants to keep flying this route, even with no letters to carry.")]],
 [[P("栖蓝把回花园的路画在了新地图上，一个圈都没绕。她说，这回是真的。","Skye drew the way to the garden on her new map, not one loop in it. She says this time it's real.")]],
 [[P("今天什么也没发生。我在铃架下坐了一会儿，听你在屋里打呼。这样的日子，我想要很多很多。","Nothing happened today. I sat under the bell rack a while and listened to you snore. I'd like lots and lots of days like this.")]]
]);
export const REPLIES=Object.freeze([P("再多写一点。","Write me more."),P("等你明天的信。","Waiting for tomorrow's letter."),P("下次一起去。","Let's go together next time.")]);
export const UI=Object.freeze({next:P("翻页","Turn the page"),done:P("收好信","Keep the letter"),title:P("铃架下的信","A letter under the bell rack"),lunaTitle:P("暮铃的信","A letter from Luna"),
 titleToday:P("铃架下有一封新信。","A new letter waits under the bell rack."),titleTomorrow:P("明早，铃架下会有一封新信。","Tomorrow morning, a new letter under the bell rack.")});
const CHAIN=["L1","L2","L3","L4","L5"];
const pad=n=>String(n).padStart(2,"0");
export const dayKey=(d=new Date())=>d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate());/* local date: a letter comes with the player's own morning */
export function letterState(S){if(!S||typeof S!=="object")return null;let st=S.vipLetters;
 if(!st||typeof st!=="object"||Array.isArray(st))st=S.vipLetters={v:1,got:[],day:"",stamp:{},luna:0,told:[]};
 if(!Array.isArray(st.got))st.got=[];if(typeof st.day!=="string")st.day="";if(!st.stamp||typeof st.stamp!=="object")st.stamp={};st.luna=Math.max(0,st.luna|0);if(!Array.isArray(st.told))st.told=[];
 /* a save that met Luna before letters existed starts the thread at L1, the day after its next chapter end */
 const r=S.resonance;if(!st.got.includes("L0")&&r&&(r.openingMet||(Array.isArray(r.completed)&&r.completed.includes("prologue:P-05"))))st.got.push("L0");
 return st;}
// Records the day each letter's chapter first ended; a letter comes on a later local date (the "next morning").
export function stamp(S,today=dayKey()){const st=letterState(S);if(!st)return false;const done=new Set(S.resonance?.completed||[]);let changed=false;
 for(const id of CHAIN){const L=LETTERS[id];if(done.has(L.end)&&!st.stamp[id]){st.stamp[id]=today;changed=true;}}
 if(done.has(ENDING_SCENE)&&!st.stamp.end){st.stamp.end=today;changed=true;}return changed;}
// The letter due now, or null. {id, late} for L1-L5 and L7; {id:"D", n} for Luna's daily letters.
export function due(S,today=dayKey()){const st=letterState(S);if(!st||!st.got.includes("L0")||st.day===today)return null;const done=new Set(S.resonance?.completed||[]),ended=done.has(ENDING_SCENE);
 for(const id of CHAIN){if(st.got.includes(id))continue;const L=LETTERS[id];if(!done.has(L.end))return null;const s=st.stamp[id];if(!s||s>=today)return null;return {id,late:ended||done.has(L.next)};}
 if(!ended)return null;if(!st.stamp.end||st.stamp.end>=today)return null;if(!st.got.includes("L7"))return {id:"L7"};return {id:"D",n:st.luna};}
// Whether a letter will come on some morning from now on (the title says "tomorrow" only when that is true).
export function upcoming(S){const st=letterState(S);if(!st||!st.got.includes("L0"))return false;const done=new Set(S.resonance?.completed||[]);if(done.has(ENDING_SCENE))return true;
 for(const id of CHAIN){if(st.got.includes(id))continue;return done.has(LETTERS[id].end);}return false;}
// Pages of a delivered letter: [{lines:[[zh,en],...]}], plus intro, art, signature and replies.
export function compose(S,d,heardIds=[]){const st=letterState(S);if(!d||!st)return null;
 if(d.id!=="D"){const done=new Set(S.resonance?.completed||[]);return letterOf(d.id,d.late&&(done.has(ENDING_SCENE)||done.has(COURIER_SCENE)?"finn":true),moreAfter(S,d.id));}
 const heard=new Set(heardIds||[]),echo=Object.keys(ECHO_LETTERS).find(k=>!heard.has(k)&&!st.told.includes(k));
 const pages=echo?ECHO_LETTERS[echo]:DAY_LETTERS[Math.max(0,d.n-Object.keys(ECHO_LETTERS).filter(k=>!heard.has(k)).length)%DAY_LETTERS.length];
 return {id:"D",n:d.n,echo:echo||null,luna:true,art:"luna-letter",intro:null,pages:pages.map((pg,i)=>i===pages.length-1?[...pg,P("明天还有一封。","Another tomorrow.")]:pg),seal:null,sign:SIGN,replies:REPLIES};}
// One fixed letter (L0-L7) as composed for the overlay; late adds the "this letter is late" line (late==="finn" names Finn, any other truthy late stays neutral).
// Whether another letter will come on a later morning once this one is read (review r2 #3: a letter says "another tomorrow" only then).
export function moreAfter(S,id){const st=letterState(S);if(!st)return false;const done=new Set(S.resonance?.completed||[]);if(done.has(ENDING_SCENE))return true;const got=new Set([...st.got,id]);
 for(const c of CHAIN){if(got.has(c))continue;return done.has(LETTERS[c].end);}return false;}
export function letterOf(id,late=false,more=true){const L=LETTERS[id];if(!L)return null;const pages=more?L.pages:L.pages.map(pg=>pg.filter(p=>p!==TOMORROW)).filter(pg=>pg.length);return {id,luna:!!L.luna,art:L.art||(L.luna?"luna-letter":"morning-letter"),intro:late?(late==="finn"?LATE:LATE_EARLY):(L.intro||null),pages,seal:L.seal||null,sign:L.luna?SIGN:null};}
// Marks a composed letter opened today.
export function markOpened(S,c,today=dayKey()){const st=letterState(S);if(!st||!c)return;if(c.id==="D"){st.luna++;if(c.echo&&!st.told.includes(c.echo))st.told.push(c.echo);}else if(!st.got.includes(c.id))st.got.push(c.id);
 if(c.id!=="L6"&&c.id!=="L0")st.day=today;}
export const has=(S,id)=>!!letterState(S)?.got.includes(id);
export const LETTER_KEY="sb-vip-letter";
// The title's daily line for a save: today, tomorrow, or none (the existing check-in line stays).
export function titleLine(rec,today=dayKey()){if(!rec||!rec.up)return null;return (rec.from&&rec.from<today)?UI.titleToday:UI.titleTomorrow;}
export function titleRecord(S){const st=letterState(S);if(!st)return null;const up=upcoming(S);if(!up)return {up:false};const done=new Set(S.resonance?.completed||[]);
 let from=st.day||"";if(!done.has(ENDING_SCENE)){for(const id of CHAIN){if(st.got.includes(id))continue;const s=st.stamp[id]||"";if(s>from)from=s;break;}}else{const s=st.stamp.end||"";if(s>from)from=s;}
 return {up:true,from};}
// ---- view ----
// The letter overlay: at most 2 text blocks per screen, a tap (or the button) turns the page after the SBPace 0.5 s guard,
// a close starts the 0.6 s quiet time. A letter that waits for a reply has no way on until a reply is picked.
const zh=()=>globalThis.MorrowwishI18n?.get?.()==="zh";
const tr=p=>zh()?p[0]:p[1];
const CSS="#sb-letter{position:absolute;inset:0;z-index:410;display:flex;align-items:center;justify-content:center;background:rgba(28,22,40,.62);padding:12px;box-sizing:border-box}"
 +"#sb-letter .ml-paper{width:min(94vw,440px);max-height:92%;overflow:auto;box-sizing:border-box;padding:18px 18px 14px;border-radius:14px;background:#fff8ea;border:2px solid #cdbb96;color:#3d3326;display:flex;flex-direction:column;gap:12px;text-align:left;box-shadow:0 10px 28px rgba(28,22,40,.35)}"
 +"#sb-letter .ml-art{border-radius:10px;overflow:hidden}#sb-letter .ml-art img{width:100%;max-height:min(24vh,180px);object-fit:cover}"
 +"#sb-letter p{margin:0;font-size:16px;line-height:1.7;overflow-wrap:anywhere}#sb-letter p.ml-sign{text-align:right;font-weight:700}#sb-letter p.ml-note,#sb-letter p.ml-seal{color:#6b5a45;font-style:italic}"
 +"#sb-letter .ml-acts{display:flex;flex-wrap:wrap;gap:8px;justify-content:center}"
 +"#sb-letter button{min-height:48px;min-width:150px;padding:8px 16px;border-radius:12px;border:0;background:#536b4d;color:#fff;font:inherit;font-size:16px;font-weight:700;cursor:pointer}"
 +"#sb-letter button.ml-reply{background:#7a6a9a}"
 +"@media (max-width:360px){#sb-letter .ml-paper{padding:14px 12px 12px}#sb-letter p{font-size:15px}#sb-letter button{min-width:0;flex:1 1 100%}}";
// Splits a composed letter into screens of at most 2 text blocks; the signature joins the last screen when it fits.
export function screens(c){if(!c)return [];const out=[];if(c.intro)out.push({lines:[{t:c.intro,cls:"ml-note"}]});
 for(const pg of c.pages||[])for(let i=0;i<pg.length;i+=2)out.push({lines:pg.slice(i,i+2).map(t=>({t}))});
 const tail=(t,cls)=>{const last=out[out.length-1];if(last&&last.lines.length<2&&!last.lines.some(l=>l.cls==="ml-note"))last.lines.push({t,cls});else out.push({lines:[{t,cls}]});};
 if(c.seal)tail(c.seal,"ml-seal");
 if(c.sign)tail(c.sign,"ml-sign");
 const first=out.findIndex(s=>!s.lines.some(l=>l.cls==="ml-note"));if(first>=0)out[first].art=c.art;
 return out;}
// Shows a composed letter; onDone(c, replyIndex) runs after it closes (replyIndex is -1 without a reply).
export function showLetter(doc,c,onDone){const list=screens(c);if(!list.length){onDone?.(c,-1);return null;}
 const W=doc.defaultView||globalThis,P=W.SBPace||globalThis.SBPace,now=()=>P?P.now():(W.performance?.now?.()??Date.now());
 if(!doc.getElementById("sb-letter-css")){const s=doc.createElement("style");s.id="sb-letter-css";s.textContent=CSS;doc.head.append(s);}
 doc.getElementById("sb-letter")?.remove();
 const root=doc.createElement("section");root.id="sb-letter";root.className="res-host";root.setAttribute("role","dialog");root.setAttribute("aria-modal","true");
 root.setAttribute("aria-label",tr(c.luna?UI.lunaTitle:UI.title));root.dataset.letter=c.id;
 const paper=doc.createElement("div");paper.className="ml-paper";root.append(paper);(doc.getElementById("stage")||doc.body).append(root);
 let i=0,at=now(),adv=null,closed=false;const early=()=>now()-at<(P?.GUARD??500);
 const close=r=>{if(closed)return;closed=true;root.remove();P?.closed?.();onDone?.(c,r);};
 const draw=()=>{const s=list[i],last=i===list.length-1;paper.replaceChildren();root.dataset.page=String(i);
  if(s.art){const img=slotImage(s.art,"width:100%");if(img){const a=doc.createElement("div");a.className="ml-art";a.append(img);paper.append(a);}}
  for(const l of s.lines){const p=doc.createElement("p");if(l.cls)p.className=l.cls;p.textContent=tr(l.t);paper.append(p);}
  const acts=doc.createElement("div");acts.className="ml-acts";paper.append(acts);adv=null;
  if(last&&c.replies?.length){c.replies.forEach((r,k)=>{const b=doc.createElement("button");b.type="button";b.className="ml-reply";b.textContent=tr(r);b.onclick=()=>{if(!early())close(k);};acts.append(b);});}
  else{const b=doc.createElement("button");b.type="button";b.className="ml-go";b.textContent=tr(last?UI.done:UI.next);b.onclick=()=>{if(early())return;if(last)close(-1);else{i++;at=now();P?.mark?.("sb-letter");draw();}};acts.append(b);adv=b;}
  acts.querySelector("button")?.focus?.({preventScroll:true});};
 /* human pace: a tap, Enter or Space in the first 0.5 s after a page shows does not count; a tap anywhere else on the letter turns the page */
 root.addEventListener("click",e=>{if(early()){e.stopPropagation();e.preventDefault();return;}if(e.target?.closest?.("button"))return;adv?.onclick?.(e);},true);
 root.addEventListener("keydown",e=>{if((e.key==="Enter"||e.key===" ")&&early()){e.stopPropagation();e.preventDefault();}},true);
 P?.mark?.("sb-letter");draw();return root;}
