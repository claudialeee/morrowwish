// VIP 六地委托 Six-Land Requests and 来信 Letters.
// Each land's two residents ask a few small things the save can already prove. A finished request pays 铃音 once
// through vipChimes' bonus ledger; all of a land's requests, plus its chapter, bring a letter. After the ending, the
// "六地记得你" page collects them. Claims and read letters live per save in State.S.vipRequests.
import {campaign} from "./campaign.mjs?v=vip-story-18";
import {bonusChimes,chimeState} from "./vip-chimes.mjs?v=vip-story-18";
import {progress as discoveryProgress,discoveries} from "./regional-discoveries.mjs?v=vip-story-18";
import {VIGNETTES,reached as echoReached} from "./bell-score.mjs?v=vip-story-18";
import {slotImage} from "./vip-art-slots.mjs?v=vip-story-18";
import {beaten,trialsFinished} from "./guardian-trials.mjs?v=vip-story-18";
import {REGIONAL_BOSSES} from "./regional-bosses.mjs?v=vip-story-18";

const order=campaign.scenes.map(s=>s.id);
const chapterOf=r=>campaign.scenes.filter(s=>s.chapter===r).map(s=>s.id);
export const LANDS=Object.freeze(["harbor","forest","forge","sky","library","starfall"].map(id=>Object.freeze({
 id,name:{harbor:["风铃镇","Windchime Town"],forest:["眠根林","Rootsleep Forest"],forge:["千灯城","Lantern City"],sky:["云脊群岛","Skyspine Isles"],library:["月镜书库","Moonmirror Library"],starfall:["星坠原","Starfall Expanse"]}[id],
 first:chapterOf(id)[0],last:chapterOf(id).at(-1)
})));
const land=id=>LANDS.find(l=>l.id===id);

// Goal kinds. Each reads one existing save field:
//  guardian  State.S.vipGuardianBells[id]     (vip-chimes recordGuardian; only replayable fights ask for 3 bells)
//  discovery State.S.resonanceExploration.interactions["discovery:<region>:<step>"] (regional-discoveries)
//  ambient   State.S.resonance.ambientDone     (engine.ambient)
//  echo      State.S.vipChimes.memories        (bell-score buyEcho / grantMemory)
//  wild      State.S.vipDuels.wild[region]     (duel-integration recordDuel: won wild-cat duels in that land)
//  duelbells State.S.vipDuels.bells[key]       (best bells of a won duel in that land: wild:<region>:<tier>, guardian:<id>)
//  clean     State.S.vipDuels.clean[key]       (won without ringing a fake note)
//  trial     State.S.vipTrials.best            (guardian-trials recordTrial: any Trial cleared)
// Missing fields (older saves) read as not done; reading never writes.
const R=(id,region,npc,chimes,goal,ask,how)=>Object.freeze({id,region,npc,chimes,goal:Object.freeze(goal),ask,how});
export const REQUESTS=Object.freeze([
 R("harbor-square","harbor","qilan",1,{kind:"wild",need:1},
  ["广场上的野猫最爱敲铃了！你跟一只对一场，赢一回给我看看。我在旁边画地图——画得可认真了。","The wild cats in the square love ringing bells! Duel one and win, just once, so I can watch. I'll draw the map beside you. Very carefully."],
  ["在风铃镇的广场上赢一场野猫对铃。","Win a wild-cat duel in Windchime Town's square."]),
 R("harbor-ring","harbor","qilan",2,{kind:"duelbells",need:3},
  ["我打赌你没法一口气敲得一声不差！你要是在风铃镇拿到三铃，我就把你画进地图里。大概。","Bet you can't ring it all back without a slip! Earn three bells in a Windchime duel and I'll draw you into my map. Probably."],
  ["在风铃镇任意一场对铃拿到三铃：几乎不失误，猫咪的血量过半。","Earn three bells in any Windchime duel: almost no misses, your cat above half health."]),
 R("harbor-chime","harbor","qilan",2,{kind:"discovery"},
  ["阿婆说她家门口挂着铜风铃！帮我找找海边那个旧风铃路标，我好把回家的路画全——这回保证不绕。大概。","Gran says there's a brass chime by her door! Help me find the old chime landmark by the sea so I can finish her map home. No wrong turns this time. Mostly."],
  ["在风铃镇的海边找旧风铃路标。","Find the old chime landmark by the sea in Windchime Town."]),
 R("harbor-tide","harbor","jiedeng",3,{kind:"guardian",id:"tidecave",need:1},
  ["铃不会撒谎，会撒谎的是学铃的。潮音洞里那家伙，你去听听真的那一声。","Bells don't lie. The ones copying them might. Go hear the real ring in the Tide Cave."],
  ["风铃镇的古铃修好后，去潮音洞打败学舌兽。","Once Windchime's bell is mended, defeat the Mockingtongue in the Tide Cave."]),
 R("harbor-bells","harbor","jiedeng",1,{kind:"ambient",id:"jiedeng:maintain-lighthouse"},
  ["每家的门铃声都不一样。陪我挨家听一遍，记下来，谁也不会再找不着家。","Every house has its own doorbell. Walk the street with me and write them down, so no one loses their way home again."]),
 R("harbor-mock","harbor","jiedeng",3,{kind:"clean",key:"guardian:tidecave"},
  ["学舌的那家伙，最会骗人跟着敲。你再去会它一回，一声假音都别答，照样赢它。","That copycat loves tricking you into ringing along. Face it once more and win without answering a single fake note."],
  ["打败学舌兽，整场一个假音都不敲。赢过以后，可以在潮音洞再战。","Defeat the Mockingtongue without ringing a single fake note. After a win, it can be fought again in the Tide Cave."]),
 R("forest-roots","forest","yuchuan",3,{kind:"guardian",id:"forest",need:3},
  ["路会转，根不会。林子深处那团回响，你再会它一回。打出三声好铃，根就睡踏实了。","Paths turn. Roots don't. Face that echo deep in the woods once more. Three clean bells, and the roots will sleep sound."],
  ["守卫战拿到三铃。故事走完以后，林子深处的古根巨兽可以再战。","Earn three bells against the guardian. After the story ends, the Ancient Root Beast deep in the woods can be fought again."]),
 R("forest-herb","forest","yahe",2,{kind:"discovery"},
  ["我想给来访的猫做香囊！帮我找找三片圆叶的香草——别认错尖叶那株，它脾气可坏了。","I want to make sachets for visiting cats! Find me the herb with three round leaves. Not the pointy one, she's got a temper."],
  ["在眠根林循着清甜的香气找。","Follow the sweet scent in Rootsleep Forest."]),
 R("forest-nap","forest","yahe",3,{kind:"echo",id:"root-nap"},
  ["听说很久以前，有两只猫偏要睡在根桥底下！你去打听打听，回来讲给我的花草听。","I heard that long ago two cats insisted on napping under a root bridge! Go find out, then tell my plants."]),
 R("forest-wild","forest","yahe",1,{kind:"wild",need:1},
  ["根桥边的野猫老在敲铃玩。你陪一只对一场，赢了它，它就肯让我去那边采花啦！","The wild cats by the root bridges keep ringing for fun. Duel one and win, and maybe it'll let me pick flowers there!"],
  ["在眠根林赢一场野猫对铃。","Win a wild-cat duel in Rootsleep Forest."]),
 R("forest-trial","forest","yuchuan",2,{kind:"trial"},
  ["打过的对手，换条规矩再会一次，才知道自己稳不稳。走完一场试炼，回来告诉我。","Face a beaten foe again under a new rule, and you'll learn if you're steady. Finish one Trial and come tell me."],
  ["在铃谱的「守卫试炼」里完成任意一场试炼。","Finish any Guardian Trial in Bell Score."]),
 R("forge-lantern","forge","xiaomao",2,{kind:"discovery"},
  ["快看快看！我想做一盏新的小提灯，可彩纸和灯芯都不见啦！帮我找找嘛！","Look, look! I want to make a new little lantern, but my festival paper and wick are gone! Help me find them!"],
  ["在千灯城找到彩纸和灯芯，折成一盏小提灯。","Find festival paper and a wick in Lantern City, then fold them into a lantern."]),
 R("forge-night","forge","jinpo",3,{kind:"echo",id:"lantern-night"},
  ["哼。灯火节的老故事多得很。你要是听说了哪年的千灯夜，讲给我听听。","Hmph. Plenty of old festival stories around. If you hear one about a Night of a Thousand Lanterns, come tell me."]),
 R("forge-frame","forge","xiaomao",1,{kind:"ambient",id:"xiaomao:assemble-part"},
  ["烬婆说新灯架让我自己试！你来当第一个看的，好不好？","Ember says I can test the new lantern frame myself! Will you be the first to see it?"]),
 R("forge-wild","forge","xiaomao",1,{kind:"wild",need:1},
  ["灯街上的野猫敲铃可厉害了！你跟它对一场，赢了我就给你折一只小纸猫！","The wild cats on the lantern street are amazing bell-ringers! Duel one and win, and I'll fold you a little paper cat!"],
  ["在千灯城赢一场野猫对铃。","Win a wild-cat duel in Lantern City."]),
 R("sky-wind","sky","lingyu",3,{kind:"guardian",id:"sky",need:3},
  ["风会变，铃不会。云瀑边那团回响，你打出三声好铃，我才放心让远帆自己挑风。","Wind changes. Bells don't. Get three clean bells against that echo by the cloud waterfall, and I'll let Finn pick his own wind."],
  ["守卫战拿到三铃。故事走完以后，云海上的裂风幻兽可以再战。","Earn three bells against the guardian. After the story ends, the Riftwind Wyrm above the clouds can be fought again."]),
 R("sky-feather","sky","yuanfan",2,{kind:"discovery"},
  ["我的羽毛被风吹跑啦！我能行——就是够不着。帮我追一下嘛！","The wind stole my feather! I can do it, I just can't reach. Help me chase it!"],
  ["在云脊群岛跟着羽毛，一路跳上更高的石台。","In the Skyspine Isles, follow the feather up to the higher ledges."]),
 R("sky-route","sky","yuanfan",1,{kind:"ambient",id:"yuanfan:deliver-cargo"},
  ["这条路线是我自己画的！你听我讲讲嘛，就一小会儿！","I drew this route myself! Let me tell you about it, just for a bit!"]),
 R("sky-wild","sky","yuanfan",1,{kind:"wild",need:1},
  ["云上的野猫敲铃可快了，我老是跟不上！你去赢一场给我看嘛！","The wild cats up here ring so fast I can never keep up! Go win a duel so I can watch!"],
  ["在云脊群岛赢一场野猫对铃。","Win a wild-cat duel in the Skyspine Isles."]),
 R("library-bookmark","library","baikan",2,{kind:"discovery"},
  ["大家忘事那阵子，公共资料散了一地。植物册的书签上有三叶印，帮我找回来。","While everyone was forgetting, the public records got scattered. The plant guide's bookmark has a three-leaf stamp. Help me find it."],
  ["在月镜书库找三叶印，别认错星星图案。看旧画之前，或者故事走完以后，都能找。","Look for the three-leaf stamp in the Moonmirror Library, not the star. You can search before you examine the old painting, or after the story ends."]),
 R("library-ledger","library","baikan",3,{kind:"echo",id:"ledger-names"},
  ["借阅簿里有一行很旧的记录，我只记了日期，没问为什么。你要是听说了那天的事，告诉我。","There's a very old line in the ledger. I wrote the date and never asked why. If you hear what happened that day, tell me."]),
 R("library-catalog","library","moye",1,{kind:"ambient",id:"moye:catalog-record"},
  ["隆重宣布——书库的新查阅规矩定好了！来看看，保证精彩。","Announcing, with great ceremony: the library's new reading rules are ready! Come and see. Riveting, I promise."]),
 R("library-wild","library","moye",1,{kind:"wild",need:1},
  ["郑重提醒——书架间的野猫敲铃太响了。你跟一只对一场，赢了它，它就肯小声点。","A formal notice: the wild cats between the shelves ring far too loudly. Duel one and win, and it may agree to hush."],
  ["在月镜书库赢一场野猫对铃。","Win a wild-cat duel in the Moonmirror Library."]),
 R("starfall-trial","starfall","lichuan",3,{kind:"guardian",id:"mastery",need:1},
  ["路断了就绕，绕不过就搭。星轨上那位大师，你敢去会一会吗？","Road's out? Go around. Can't? Build. Up for facing the master of the star tracks?"],
  ["故事走完以后，在星坠原挑战星轨大师试炼。","After the story ends, take on the Orbital Master Trial in Starfall."]),
 R("starfall-stars","starfall","xingya",1,{kind:"ambient",id:"xingya:align-observatory"},
  ["我桌上堆了好多观测记录，一只猫看不过来……你陪我看看？那颗是鱼干星，旁边是第二块鱼干。","My desk is piled with readings, too many for one cat… look with me? That's Dried Fish Star. Next to it, Second Dried Fish."]),
// Same id as the old global catch-count goal, so a request claimed before stays claimed.
 R("starfall-friends","starfall","lichuan",2,{kind:"wild",need:3},
  ["商队路上要有伴，夜里才不冷。这里的野猫脾气倔，你跟它们对铃赢三回，它们就肯跟着走了。","A caravan needs company, or the nights get cold. The wild cats here are stubborn. Win three duels against them and they'll come along."],
  ["在星坠原赢 3 场野猫对铃。","Win 3 wild-cat duels in Starfall."])
]);

// Letters: what changed in each land, in its people's voices. Facts stop at that land's own chapter and its requests.
const W=(who,zh,en)=>Object.freeze({who,zh,en});
export const LETTERS=Object.freeze({
 harbor:[W("qilan","阿婆现在自己就能走回家啦！左转三次，看见风铃就到——路是我画的，一次都没绕。大概。","Gran walks home by herself now! Three lefts, then look for the chimes. I drew that map, and not one wrong turn. Mostly."),
  W("jiedeng","镇上每家门铃的声音，我都记下了。谁再走丢，听一声就找得回来。","I've written down every doorbell in town. If anyone gets lost again, one ring brings them home."),
  W("jiedeng","潮音洞也静下来了，只剩真的回声。铃不会撒谎。你那一声，我认得。","The Tide Cave has gone quiet too, nothing left but true echoes. Bells don't lie. I'd know your ring anywhere."),
  W("gran","我家门铃，以前会唱歌的。等它再唱起来，你回来听听。","My doorbell used to sing. When it sings again, come back and listen."),
  W("qilan","风铃镇的风一直往北吹。走累了，就顺着风回来歇歇脚！","Windchime's wind always blows north. When you're tired, follow it back and rest a while!")],
 forest:[W("yahe","你找到的那株三片圆叶的香草，我种在水渠边啦。它叫小甜，今天心情特别好！","I planted the three-round-leaf herb you found by the channel. Her name's Sweetie, and she's in a wonderful mood today!"),
  W("yuchuan","根桥稳了。路会转，根不会。现在根也记得往哪儿长了。","The root bridges hold. Paths turn, roots don't. And now the roots remember where to grow."),
  W("yuchuan","林子深处不做坏梦了。夜里巡林，只听见虫叫。……还有蝴蝶飞过。我不太喜欢蝴蝶。","The deep woods have stopped having bad dreams. On night rounds I only hear crickets. …And butterflies go by. I'm not fond of butterflies."),
  W("yahe","根桥底下那段午睡的故事，我讲给花草们听了。它们都嚷着要「再睡一圈」！","I told the plants that story about the nap under the root bridge. Now they all want \"one more turn\"!"),
  W("yuchuan","你从根丛里接出来的那个小家伙，现在自己认得路了。","The little one you pulled out of the roots knows the way by itself now.")],
 forge:[W("xiaomao","快看快看！你帮我折的小提灯挂在窗口啦。歪歪的，一眼就认出来！","Look, look! The little lantern you helped me fold hangs in my window. It's crooked, so I spot it right away!"),
  W("xiaomao","烬婆让我自己试新灯架了！影子猫现在会转圈，一只都没跑丢！","Ember let me test the new frame myself! The shadow cats spin in circles now, and not one ran off!"),
  W("jinpo","哼。灯火节办成了。全城的灯一起亮的时候，我数了一遍，一盏没少。","Hmph. The festival went ahead. When the whole city lit up, I counted. Not one lantern missing."),
  W("jinpo","你讲的那个千灯夜，我想了好几晚。那盏灯的声音我记了七年。这回，你的脸我也记住了。","I thought about that lantern night you told me of for several evenings. I kept that lantern's sound for seven years. This time I'll keep your face too."),
  W("jinpo","下回来，灯给你留着。","Next time you come, there's a lantern saved for you.")],
 sky:[W("yuanfan","羽毛追回来啦！落在你鼻尖上那一下，我笑了好久。","We got the feather back! When it landed on your nose, I laughed for ages."),
  W("yuanfan","那条路线是我自己挑的。姐没拦我，她就在后面飞。","I picked that route myself. Sis didn't stop me. She flew right behind."),
  W("lingyu","云瀑边的回响散了，风路很干净。……今天他挑风，我在后面。","The echo by the cloud waterfall is gone, and the wind lanes are clear. …Today he picks the wind. I'm behind him."),
  W("lingyu","你不是不怕，你是怕着也敢飞。这句话，我也说给自己听。","You weren't fearless. You flew scared anyway. I've been telling myself the same thing."),
  W("yuanfan","下次我带你飞！月牙岩那边风稳。","Next time, I'll lead you! The wind's steady by the crescent rock.")],
 library:[W("baikan","植物册的书签归位了。三叶印，一点不差。","The plant guide's bookmark is back in place. Three-leaf stamp, exactly right."),
  W("baikan","借阅簿上那两只画出来的铃，我又看了一遍。这次我问了为什么，也把答案记下了。","I looked again at the two bells drawn in the ledger. This time I asked why, and I wrote the answer down."),
  W("moye","新目录定好了！公共记录随便看，私人的，先问主人。精彩吧？","The new catalogue is done! Public records, read freely. Private ones, ask the owner first. Splendid, isn't it?"),
  W("moye","镜子不会说谎，但会挑着说。最近它们挑的，都是好事。","Mirrors never lie. They just pick what to say. Lately they've been picking good news."),
  W("baikan","书库规定：先擦爪子。你来的话，擦爪布给你留着。——日期写今天。","Library rule: wipe your paws first. If you come, I'll keep a towel out for you. Dated today.")],
 starfall:[W("xingya","天文台的桌上堆满了六地送来的记录。我不用一只猫守着星星了。","My desk at the observatory is piled with readings from all six lands. I don't have to watch the stars alone anymore."),
  W("xingya","我给一颗新亮的星起了名字，叫「第三块鱼干」。它是你回来那天亮起来的。","I named a newly lit star \"Third Dried Fish.\" It came on the day you came back."),
  W("lichuan","星轨上那位大师，你也会过了。路断了就绕，绕不过就搭——两样你都会。","You've even faced the master of the star tracks. Road's out? Go around. Can't? Build. You can do both."),
  W("lichuan","商队又出发了，路上多了好几个伙伴。下趟去风铃镇，有猫等我的信。","The caravan's on the road again, with plenty of new companions. Next stop, Windchime. Someone's waiting for my letter."),
  W("xingya","天黑了也别怕，抬头找鱼干星。它底下那座古铃，会一直回你。","Don't be scared when it gets dark. Look up for Dried Fish Star. The bell beneath it will always answer you.")]
});
const GRAN=["阿婆","Gran"];
export const speaker=id=>id==="gran"?GRAN:[campaign.cast[id].name.zh,campaign.cast[id].name.en];

// Save record: {v:1,claimed:[ids],read:[regions]}. Old saves start empty.
export function requestState(S=globalThis.State?.S){
 if(!S)return null;const q=S.vipRequests;
 if(!q||typeof q!=="object"||q.v!==1)S.vipRequests={v:1,claimed:[],read:[]};
 else for(const k of ["claimed","read"])if(!Array.isArray(q[k]))q[k]=[];
 return S.vipRequests;
}
const story=S=>S?.resonance&&typeof S.resonance.scene==="string"?S.resonance:null;
export function storyEnded(S=globalThis.State?.S){const p=story(S);return !!p&&Array.isArray(p.completed)&&p.completed.length>=order.length;}
// Same rule as engine regionOpen: the story has reached the land's first scene (Windchime opens at P-05).
export function landReached(region,S=globalThis.State?.S){
 const p=story(S),l=land(region);if(!p||!l)return false;
 if(region==="harbor"&&p.scene==="prologue:P-05")return true;
 const i=order.indexOf(p.scene);return i>=0&&i>=order.indexOf(l.first);
}
export const chapterDone=(region,S=globalThis.State?.S)=>!!story(S)?.completed?.includes(land(region)?.last);
const vignette=id=>VIGNETTES.find(v=>v.id===id);

// Ring Back duel records, read only: an older save without them (or with junk) reads as nothing won yet.
const duels=S=>{const d=S?.vipDuels;return d&&typeof d==="object"&&d.v===1?d:null;};
const field=(S,k)=>{const o=duels(S)?.[k];return o&&typeof o==="object"?o:{};};
const count=n=>Number.isFinite(Number(n))?Math.max(0,Math.floor(Number(n))):0;
// A land's duels: its wild-cat tiers plus its guardians (the land's own, and any optional one fought there).
const landDuelKey=(region,key)=>key.startsWith("wild:"+region+":")||key==="guardian:"+region||Object.entries(REGIONAL_BOSSES).some(([id,b])=>b.region===region&&key==="guardian:"+id);
export const bestDuelBells=(region,S)=>Object.entries(field(S,"bells")).reduce((m,[k,n])=>landDuelKey(region,k)?Math.max(m,Math.min(3,count(n))):m,0);
export function requestProgress(r,S=globalThis.State?.S){
 const g=r.goal;let have=0,need=1;
 if(g.kind==="guardian"){need=g.need;const n=S?.vipGuardianBells?.[g.id];have=Number.isInteger(n)?Math.min(need,Math.max(0,n)):0;
  // A win counts the same way Trials and Tones do, so older saves without a bell record are not stuck.
  if(need===1&&!have&&S&&beaten(S,g.id))have=1;}
 else if(g.kind==="discovery"){const p=discoveryProgress(r.region,S?.resonanceExploration?.interactions||{}),steps=discoveries[r.region].steps.filter(s=>!s.mode);
  need=steps.length;have=steps.filter(s=>p.done.includes(s.id)).length;}
 else if(g.kind==="ambient")have=Array.isArray(story(S)?.ambientDone)&&story(S).ambientDone.includes(g.id)?1:0;
 else if(g.kind==="echo")have=Array.isArray(S?.vipChimes?.memories)&&S.vipChimes.memories.includes(g.id)?1:0;
 else if(g.kind==="wild"){need=g.need;have=Math.min(need,count(field(S,"wild")[r.region]));}
 else if(g.kind==="duelbells"){need=g.need;have=Math.min(need,bestDuelBells(r.region,S));}
 else if(g.kind==="clean")have=field(S,"clean")[g.key]===true?1:0;
 else if(g.kind==="trial")have=S&&trialsFinished(S)>0?1:0;
 return {have,need,done:have>=need};
}

const paid=(id,S)=>(S?.vipChimes?.credited?.["bonus:request:"+id]|0)>0;
export const isClaimed=(id,S=globalThis.State?.S)=>!!S&&(S.vipRequests?.claimed?.includes?.(id)||paid(id,S));
export const canClaim=(r,S=globalThis.State?.S)=>!!S&&landReached(r.region,S)&&!isClaimed(r.id,S)&&requestProgress(r,S).done;
export const claimable=(S=globalThis.State?.S)=>REQUESTS.filter(r=>canClaim(r,S));
// Pays the request's chimes once. bonusChimes saves; if that save fails it rolls back and so does the claim.
export function claimRequest(id,S=globalThis.State?.S){
 const r=REQUESTS.find(x=>x.id===id);if(!r||!S||S!==globalThis.State?.S||!canClaim(r,S))return 0;
 const q=requestState(S);q.claimed.push(id);
 const gain=bonusChimes("request:"+id,r.chimes);
 if(!gain&&!paid(id,S))q.claimed=q.claimed.filter(x=>x!==id);
 return gain;
}
export const landRequests=region=>REQUESTS.filter(r=>r.region===region);
// A letter needs every claim in the land and the land's own chapter finished, so it never runs ahead of the story.
export const letterUnlocked=(region,S=globalThis.State?.S)=>landRequests(region).every(r=>isClaimed(r.id,S))&&chapterDone(region,S);
export const earnedLetters=(S=globalThis.State?.S)=>LANDS.filter(l=>letterUnlocked(l.id,S)).map(l=>l.id);
const unread=S=>earnedLetters(S).filter(id=>!S?.vipRequests?.read?.includes?.(id));
// For the Book tab marker: something to claim, or a letter not yet opened.
export const unseen=(S=globalThis.State?.S)=>claimable(S).length+unread(S).length;
export function markRead(region,S=globalThis.State?.S){
 const q=requestState(S);if(!q||!letterUnlocked(region,S)||q.read.includes(region))return false;
 q.read.push(region);const r=globalThis.State?.save?.();if(r&&r.ok===false){q.read=q.read.filter(x=>x!==region);return false;}return true;
}

// ---- presentation (helpers come from resonance-book: node, button, stat, tr, refresh) ----
// Switches the open Book to a tab (ResonanceBook.select) and scrolls to `selector` there. False if the Book is closed.
export function openBookAt(tab,selector){
 if(!globalThis.ResonanceBook?.select?.(tab))return false;
 const el=typeof document!=="undefined"?document.querySelector?.(selector):null;el?.scrollIntoView?.({block:"start"});return true;
}
export const openRequest=id=>openBookAt("requests",'[data-request="'+id+'"]');
export const openTrials=()=>openBookAt("bellscore","[data-trials-head]");
// Requests that a Guardian Trial finishes, in lands the story has reached (unreached lands stay unnamed).
export const trialRequests=(S=globalThis.State?.S)=>REQUESTS.filter(r=>r.goal.kind==="trial"&&landReached(r.region,S));
let page="requests";
const CSS=".lr-land{margin:18px 0 6px}.lr-land h3{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:baseline;gap:6px;margin:0 0 8px}.lr-land h3 small{font-weight:400;font-size:13px;color:#6b5d48}"+
 ".lr-card .lr-ask{font-size:14px;line-height:1.55;color:#3b3328}.lr-card .lr-progress{font-weight:600;color:#30484b}.lr-card .rb-action{min-height:44px;justify-self:start}.lr-claimed{font-weight:600;color:#4d6b3a}"+
 ".lr-letter{margin-top:10px;border:1px solid #c9ad74;border-radius:8px;background:#fffaf0;padding:0 13px}.lr-letter>summary{min-height:44px;display:flex;align-items:center;cursor:pointer;font-weight:600}"+
 ".lr-lines{display:grid;gap:6px;padding:4px 0 12px}.lr-lines p{margin:0;font-size:13px;line-height:1.6;color:#3b3328}.lr-remember article{margin:12px 0;padding:12px 13px;border:1px solid #c9ad74;border-radius:10px;background:#fffaf0}.lr-remember h3{margin:0 0 8px}";
function style(){if(typeof document==="undefined"||!document.head||document.getElementById("lr-style"))return;const s=document.createElement("style");s.id="lr-style";s.textContent=CSS;document.head.append(s);}
export function readout(r,S,tr){
 const p=requestProgress(r,S),g=r.goal;
 if(g.kind==="guardian")return g.need>1?tr("最佳 "+p.have+"/"+g.need+" 铃","Best "+p.have+"/"+g.need+" bells"):p.done?tr("已击败","Defeated"):tr("还没击败","Not defeated yet");
 if(g.kind==="discovery")return tr("找到 "+p.have+"/"+p.need,"Found "+p.have+"/"+p.need);
 if(g.kind==="ambient")return p.done?tr("已经聊过","Talked it over"):tr("还没去聊","Not talked yet");
 if(g.kind==="echo")return p.done?tr("已经听过","Heard"):tr("还没听见","Not heard yet");
 if(g.kind==="wild")return g.need>1?tr("已赢 "+p.have+"/"+g.need+" 场","Won "+p.have+"/"+g.need):p.done?tr("已经赢过","Won"):tr("还没赢过","Not won yet");
 if(g.kind==="duelbells")return tr("最佳 "+p.have+"/"+g.need+" 铃","Best "+p.have+"/"+g.need+" bells");
 if(g.kind==="clean")return p.done?tr("一个假音都没敲","Won without a fake note"):tr("还没做到","Not yet");
 return p.done?tr("已完成试炼","Trial finished"):tr("还没完成试炼","No Trial finished yet");
}
function howText(r,S,tr){
 const g=r.goal,name=tr(...land(r.region).name),who=tr(...speaker(r.npc));
 if(r.how)return tr(...r.how);
 if(g.kind==="ambient")return tr("这里的故事走完后，在"+name+"找"+who+"聊聊。","When the story here is done, find "+who+" in "+name+" and talk.");
 const v=vignette(g.id);
 return echoReached(v,S)||requestProgress(r,S).done?tr("去铃谱的「旧日回声」里聆听《"+v.title[0]+"》。","Listen to \""+v.title[1]+"\" in Bell Score's Echoes of Before."):tr(v.hint[0]+"，可以在铃谱的「旧日回声」里聆听。",v.hint[1]+", it can be heard in Bell Score's Echoes of Before.");
}
function letterLines(region,{node,tr}){
 const box=node("div","lr-lines");
 const art=slotImage("letter-"+region,"width:100%;max-width:420px;border-radius:8px;margin:0 auto 6px");if(art)box.append(art);
 for(const l of LETTERS[region])box.append(node("p","",tr(speaker(l.who)[0]+"："+l.zh,speaker(l.who)[1]+": "+l.en)));
 return box;
}
const letterTitle=(region,tr)=>tr("来自"+land(region).name[0]+"的信",land(region).name[1]+" writes to you");
export function renderRequests(host,h){
 style();const S=globalThis.State?.S;if(!S)return;requestState(S);
 if(page==="remember"&&storyEnded(S))return renderRemember(host,h,S);
 page="requests";const {node,button,stat,tr,refresh}=h;
 host.append(node("h2","",tr("六地委托","Six-Land Requests")),node("p","rb-rule",tr("六个地方的猫，各有几件小事想拜托你。办完一件，就来领铃音；一地的委托都办完、那里的故事也走完后，当地的猫会给你写信。","The cats of six lands each have a few small favours to ask. Finish one and claim its chimes. Finish all of a land's requests, and once its story is done, its people will write to you.")));
 const done=REQUESTS.filter(r=>isClaimed(r.id,S)).length,wallet=node("div","rb-inventory");
 wallet.append(stat(tr("铃音","Chimes"),chimeState(S)?.bal||0),stat(tr("已完成委托","Requests done"),done+"/"+REQUESTS.length),stat(tr("收到的信","Letters received"),earnedLetters(S).length+"/"+LANDS.length));host.append(wallet);
 if(storyEnded(S)){const a=node("div","rb-actions");a.append(button(tr("翻开「六地记得你」","Open \"What the six lands remember\""),()=>{page="remember";refresh();}));host.append(a);}
 let locked=0;
 for(const l of LANDS){
  if(!landReached(l.id,S)){locked++;continue;}
  const sec=node("section","lr-land"),rs=landRequests(l.id),n=rs.filter(r=>isClaimed(r.id,S)).length,title=node("h3","",tr(...l.name));
  sec.dataset.land=l.id;title.append(node("small","",tr("委托 "+n+"/"+rs.length,"Requests "+n+"/"+rs.length)));sec.append(title);
  const grid=node("div","rb-recipes");
  for(const r of rs){
   const card=node("article","rb-recipe lr-card"),who=speaker(r.npc);card.dataset.request=r.id;
   card.append(node("strong","",tr(who[0],who[1])),node("p","lr-ask",tr("「"+r.ask[0]+"」","\u201c"+r.ask[1]+"\u201d")),node("small","",howText(r,S,tr)),node("p","lr-progress",readout(r,S,tr)));
   if(isClaimed(r.id,S))card.append(node("p","lr-claimed",tr("已领取 · "+r.chimes+" 铃音","Claimed · "+r.chimes+(r.chimes===1?" chime":" chimes"))));
   else{const b=button(tr("领取 · "+r.chimes+" 铃音","Claim · "+r.chimes+(r.chimes===1?" chime":" chimes")),()=>{if(claimRequest(r.id,S))refresh();else{globalThis.__game?.toast?.({zh:"没能领取，铃音没有变化。",en:"Couldn't claim; chimes unchanged."});refresh();}});b.dataset.claim=r.id;b.disabled=!canClaim(r,S);card.append(b);}
   if(r.goal.kind==="trial"){const t=button(tr("打开守卫试炼","Open Guardian Trials"),openTrials);t.dataset.openTrials=r.id;card.append(t);}
   grid.append(card);
  }
  sec.append(grid);
  if(letterUnlocked(l.id,S)){
   const d=node("details","lr-letter"),sum=node("summary","",letterTitle(l.id,tr)+(S.vipRequests.read.includes(l.id)?"":tr(" · 新"," · New")));
   d.dataset.letter=l.id;d.append(sum,letterLines(l.id,h));d.addEventListener("toggle",()=>{if(d.open)markRead(l.id,S);});sec.append(d);
  }else if(n===rs.length)sec.append(node("p","rb-note",tr("都办完了。等这里的故事走完，信就会送到。","All done. The letter will arrive once the story here is finished.")));
  else sec.append(node("p","rb-note",tr("这里的委托都办完，当地的猫会给你写信。","Finish every request here, and the cats here will write to you.")));
  host.append(sec);
 }
 if(locked)host.append(node("p","rb-note",tr("前面还有 "+locked+" 个地方。走到那里，会有新的委托。",locked+(locked===1?" more place lies":" more places lie")+" ahead. New requests wait there.")));
}
function renderRemember(host,h,S){
 const {node,button,tr,refresh}=h,box=node("section","lr-remember");
 box.append(node("h2","",tr("六地记得你","What the six lands remember")),node("p","rb-rule",tr("旅途走完了。这些是六个地方的猫写给你的信。","The journey is over. These are the letters the six lands wrote to you.")));
 for(const l of LANDS){
  const a=node("article");a.dataset.letter=l.id;
  if(letterUnlocked(l.id,S)){a.append(node("h3","",letterTitle(l.id,tr)),letterLines(l.id,h));markRead(l.id,S);}
  else{const rs=landRequests(l.id),left=rs.length-rs.filter(r=>isClaimed(r.id,S)).length;a.dataset.unwritten="true";
   a.append(node("h3","",tr(...l.name)),node("p","rb-note",tr(l.name[0]+"的信还没写完。那里的猫还记着你，还有 "+left+" 件小事等你回去搭把手。",l.name[1]+"'s letter isn't finished yet. They still remember you, and "+left+(left===1?" small favour waits":" small favours wait")+" for your help.")));}
  box.append(a);
 }
 const back=node("div","rb-actions");back.append(button(tr("回到委托","Back to requests"),()=>{page="requests";refresh();}));box.append(back);host.append(box);
}
export const showRemember=()=>{page="remember";};
style();
globalThis.StarbellLandRequests=Object.freeze({REQUESTS,LETTERS,claimable,claimRequest,unseen,earnedLetters});
