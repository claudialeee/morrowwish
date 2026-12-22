// Garden trust visits are narrative-only. No loot, stats, quest gates or new art.
export const GARDEN_TRUST_THRESHOLD=2;
export const gardenSecrets=Object.freeze({
 muling:[["其实我试过自己做鱼饼。","I've actually tried making fish cakes myself."],["第一次烤成了炭，第二次连锅都找不到了。","The first batch turned to charcoal. The second time I couldn't even find the pan."],["所以……我们还是吃罐罐吧。你可不许笑。","So… let's stick to canned fish. No laughing."]],
 jiedeng:[["年轻的时候，我每晚都会写一首诗。","When I was young, I wrote a poem every night."],["不过镇上的猫都以为我半夜在修铃。","But the town cats all thought I was up mending bells."],["改天念给你听。先说好，不许笑。","I'll read one to you someday. Promise not to laugh."]],
 qilan:[["你知道吗？我小时候是全镇最容易迷路的猫。","You know what? I used to get lost more than any cat in town."],["后来我干脆把每次迷路的路线都画了下来。","So I started drawing every wrong turn I took."],["没想到最后竟然成了领航员！","And somehow I became a navigator!"]],
 yahe:[["我给每一株药草都起了名字。","I've given every herb a name."],["长得最快的叫小馋鬼，最慢的叫老顽固。","The fastest grower is Little Glutton. The slowest is Old Stubborn."],["有时候我觉得，它们比猫还难伺候。","Sometimes I think they're harder to look after than cats."]],
 yuchuan:[["刚才那只蝴蝶……已经飞走了吧？","That butterfly just now… it's gone, right?"],["别问。我不怕地下的怪物，就怕这种扑棱扑棱、不知道往哪儿飞的小东西。","Don't ask. Underground monsters don't scare me. Little fluttery things that never know where they're going do."],["这件事千万别告诉芽禾。","Please don't tell Fern."]],
 jinpo:[["哼，你以为我这双爪子只会糊灯笼？","Hmph. Think these paws can only make lanterns?"],["冬天工坊里的小猫戴的围巾，都是我织的。","I knitted all the scarves the workshop kittens wear in winter."],["织错一针，可比糊坏一盏灯麻烦多了。","A dropped stitch is more trouble than a torn lantern."]],
 xiaomao:[["我最大的梦想，是造一台能自动打开罐罐的机器！","My biggest dream is to build an automatic fish-can opener!"],["上次试做的时候，它把师傅的午饭弹到了屋顶上。","Last time I tested it, it launched Master's lunch onto the roof."],["不过方向肯定没错！","But I'm definitely on the right track!"]],
 lingyu:[["我第一次飞行时，吓得连眼睛都不敢睁开。","On my first flight I was too scared to open my eyes."],["后来每次害怕，我就偷偷数自己的胡须。","After that, whenever I felt afraid, I'd secretly count my whiskers."],["远帆一直以为我天生就会飞呢。","Finn always thought I was born knowing how to fly."]],
 yuanfan:[["我每到一个新地方，就会捡一块小石头。","Every time I visit a new place, I pick up a little stone."],["飞了那么远，却总喜欢带些不会飞的东西回来。","I fly so far, yet I always bring back things that can't fly."],["你花园里的石头也很漂亮。我能挑一块吗？","The stones in your garden are lovely too. May I pick one?"]],
 moye:[["别看我整天整理古籍。","I may spend all day sorting ancient books."],["其实书架最下面藏着几本爱情小说。","But I hide a few romance novels on the bottom shelf."],["故事里两只猫误会了整整三百页……真是急死我了。","Two cats misunderstand each other for three hundred pages… it drives me mad."]],
 baikan:[["我正在写一本侦探小说。","I'm writing a detective novel."],["主角是一只调查罐罐失窃案的聪明猫。","Its hero is a clever cat investigating stolen canned fish."],["可我写到最后才发现，每只猫都有作案动机。","Then I realized every cat has a motive."]],
 xingya:[["你看，那颗星星像不像一条烤鱼？","Look. Doesn't that star look like a grilled fish?"],["旁边那颗我叫它胖肚皮。","I call the one next to it Round Belly."],["正式星图上当然不能这么写。不过这里只有我们嘛。","I can't put those names on an official chart, of course. But it's just us here."]],
 lichuan:[["我走过那么多地方，每次出门都带着一只布偶小猫。","I've traveled a long way, and I always carry a little stuffed kitten."],["它比我的罗盘还老，耳朵都缝过三次了。","It's older than my compass. I've sewn its ears back on three times."],["旅途太长的时候，总得有个听你说话的家伙。","On a long journey, you need someone to talk to."]]
});
// Explicit speaker turns keep private conversations responsive, including questions.
const gardenTrustReplies=Object.freeze({
 "muling": {
  "2": [
   "我不笑。下次我们一起做鱼饼，锅我来找！",
   "I won't laugh. Let's make fish cakes together next time. I'll find the pan!"
  ]
 },
 "jiedeng": {
  "2": [
   "说定了，我会认真听你念诗。",
   "It's a promise. I'd love to hear your poems."
  ]
 },
 "qilan": {
  "0": [
   "真的？那你后来是怎么学会认路的？",
   "Really? How did you learn to find your way?"
  ],
  "2": [
   "原来每条迷路的路线都帮了你呀。",
   "So every wrong turn helped you find your way!"
  ]
 },
 "yahe": {
  "2": [
   "哈哈，下次让我认识一下小馋鬼和老顽固。",
   "Ha! You'll have to introduce me to Little Glutton and Old Stubborn."
  ]
 },
 "yuchuan": {
  "0": [
   "已经飞走啦，放心吧。",
   "It's flown away. You're safe now."
  ],
  "2": [
   "放心，这件事是我们两个的秘密。",
   "Don't worry. Your secret is safe with me."
  ]
 },
 "jinpo": {
  "0": [
   "不只是打铁？那我可要听听了。",
   "There's more than forging? Tell me about it!"
  ],
  "2": [
   "难怪小猫们的围巾那么暖和。",
   "No wonder the kittens have such warm scarves."
  ]
 },
 "xiaomao": {
  "2": [
   "下次先拿空罐试吧，别再把午饭弄丢啦！",
   "Try an empty can next time, so nobody loses their lunch!"
  ]
 },
 "lingyu": {
  "2": [
   "你不是不怕，你是怕着也敢飞。",
   "You weren't born fearless. You learned to fly even when you were scared."
  ]
 },
 "yuanfan": {
  "2": [
   "当然可以！挑你最喜欢的那一块吧。",
   "Of course! Pick your favorite one."
  ]
 },
 "moye": {
  "2": [
   "三百页也太久啦！下回借我看看。",
   "Three hundred pages is a long time! Lend me one next time."
  ]
 },
 "baikan": {
  "2": [
   "那我猜，真正的凶手是最爱吃罐罐的那个！",
   "Then I bet the culprit is the cat who loves canned fish the most!"
  ]
 },
 "xingya": {
  "0": [
   "像！我都快闻到烤鱼的香味了。",
   "It does! I can almost smell the grilled fish."
  ],
  "2": [
   "好呀，胖肚皮就是我们的小秘密。",
   "Round Belly can be our little secret."
  ]
 },
 "lichuan": {
  "2": [
   "以后走累了，也可以来花园找我们说说话。",
   "Whenever the road gets tiring, come to the garden and talk to us."
  ]
 }
});
export function gardenTrustDialogue(id){return (gardenSecrets[id]||[]).flatMap((text,i)=>[{speaker:id,text},...(gardenTrustReplies[id]?.[i]?[{speaker:"player",text:gardenTrustReplies[id][i]}]:[])]);}
export const gardenSmallTalk=Object.freeze({
 muling:["今天花园的阳光真好。","The sunshine in the garden is lovely today."],jiedeng:["这里的风声很舒服。","The breeze here is pleasant."],qilan:["今天不赶路，在这里歇一会儿吧。","No hurry today. Let's rest a while."],yahe:["花园里的叶子长得真好。","The leaves in your garden are thriving."],yuchuan:["这里很安静。我喜欢。","It's quiet here. I like that."],jinpo:["难得有个不用拿锤子的下午。","It's rare to have an afternoon without a hammer."],xiaomao:["我又有一个新点子了！","I've got another new idea!"],lingyu:["今天的风很温柔。","The wind is gentle today."],yuanfan:["从天上看，这座花园一定很漂亮。","This garden must look beautiful from the sky."],moye:["这里是个读书的好地方。","This is a fine place to read."],baikan:["今天想读点什么？","What would you like to read today?"],xingya:["等天黑了，再一起看星星吧。","Let's watch the stars when it gets dark."],lichuan:["走累了，就在这里坐坐吧。","When the road wears you out, sit here a while."]
});
export function gardenTrustReady(data,s,id){
 if(!Object.hasOwn(gardenSecrets,id)||!(Number(s?.trust?.[id])>=GARDEN_TRUST_THRESHOLD))return false;
 const completed=s.completed||[];
 // No home visit during Luna's unresolved identity/accountability arc.
 if(id==="muling")return completed.includes("epilogue:E-03")||(completed.includes("sky:S-05")&&!completed.includes("library:M-03"));
 return true;
}
export function gardenTrustEligible(data,s){return Object.keys(gardenSecrets).filter(id=>gardenTrustReady(data,s,id));}
export function gardenTrustPending(data,s){return gardenTrustEligible(data,s).filter(id=>!(s.gardenSecrets||[]).includes(id));}
export function gardenFeaturedVisitor(data,s,visitNumber){
 if(!s?.ending&&s?.current?.chapter==="epilogue")return null;
 const pending=gardenTrustPending(data,s),ids=pending.length?pending:gardenTrustEligible(data,s);
 return ids.length?ids[Math.max(0,Math.floor(Number(visitNumber)||1)-1)%ids.length]:null;
}
